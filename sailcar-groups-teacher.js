// The teacher's "Groups" box on the Sail Car Lab hub (teachers and the owner only; students get "My group",
// sailcar-teams.js). For one of the teacher's classes it shows every student group (sailcar_teams, see
// firestore.rules "STUDENT GROUPS") live, and lets the teacher rename, delete, lock or unlock, take a student out,
// add a student from the roster (moving them out of another group in the same batch) and make a new group.
// The Sail Car Teacher page (sailcar-grades.html) imports these groups; nothing here shows runs or points.
// The class shown is the one the teacher last picked anywhere (localStorage 'sailClass', shared with the Sail Car Teacher
// page, the progress panel and Race Results); the first time, the old per-tab memory 'slGroupsClass' is used once.
// New page, old rules: a denied read says "not ready yet"; a denied action says so; the rest of the hub is untouched.
// All text goes in with textContent. Needs firebase, teacher-role.js and sailcar-teams.js (SailTeams.makeCode).
(function () {
  var box = document.getElementById('sl-tgroups');
  if (!box || typeof firebase === 'undefined') return;
  var MAX = 3, NAME_MAX = 30;
  var db, me = '', uid = '', classes = [], cur = '', roster = [], teams = null, unsub = null, started = false;
  var pendingDraw = false, note = { kind: '', text: '' };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(cls, text, fn) { var b = el('button', 'sl-btn ' + (cls || ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function $(id) { return document.getElementById(id); }
  function firstName(n) { return (String(n || '').trim().split(/\s+/)[0] || 'Student').slice(0, 40); }
  function nameOf(u) { var s = roster.filter(function (r) { return r.uid === u; })[0]; return s ? s.name : ''; }
  function groupOf(u) { return (teams || []).filter(function (t) { return t.members.indexOf(u) >= 0; })[0]; }
  function ts() { return firebase.firestore.FieldValue.serverTimestamp(); }
  function ref(code) { return db.collection('sailcar_teams').doc(code); }
  function cleanName(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function say(kind, text) {
    note = { kind: kind || '', text: text || '' };
    var n = $('sl-tg-note'); if (!n) return;
    n.className = 'sl-team-msg' + (kind ? ' ' + kind : ''); n.textContent = text || '';
  }
  function failed(what) {
    return function (e) {
      console.warn('Groups: ' + what + ' failed (' + ((e && e.code) || e) + ')');
      say('bad', e && e.code === 'permission-denied' ? 'Could not ' + what + '. This is not ready yet (the new rules are not published).' : 'Could not ' + what + '. Check the Wi-Fi and try again.');
      draw();
    };
  }

  // ── the frame: title, class menu, tools, the new-group form; the list is drawn separately ──
  function frame() {
    box.textContent = '';
    var card = el('section', 'sl-team sl-tg'); card.setAttribute('aria-labelledby', 'sl-tg-title');
    var h = el('h2', 'sl-team-title', '👥 Groups'); h.id = 'sl-tg-title'; card.appendChild(h);
    card.appendChild(el('p', 'sl-team-help', 'Students make groups and join them with a code. You can change them here. Groups have 3 students at most.'));
    var bar = el('div', 'sl-team-row sl-tg-bar');
    if (classes.length > 1) {
      var lbl = el('label', 'sl-tg-lbl', 'Class'); lbl.setAttribute('for', 'sl-tg-class');
      var sel = document.createElement('select'); sel.id = 'sl-tg-class'; sel.className = 'sl-tg-select';
      classes.forEach(function (c) { sel.appendChild(new Option(c.name, c.id)); });
      sel.value = cur; sel.addEventListener('change', function () { pick(sel.value); });
      bar.appendChild(lbl); bar.appendChild(sel);
    } else bar.appendChild(el('span', 'sl-tg-lbl', classes[0].name));
    var nb = btn('sl-btn-go', '+ New group', function () { var f = $('sl-tg-new'); f.hidden = !f.hidden; if (!f.hidden) { drawNewForm(); $('sl-tg-newname').focus(); } });
    nb.id = 'sl-tg-newbtn';
    var lk = btn('', 'Lock all', lockAll); lk.id = 'sl-tg-lock';
    bar.appendChild(nb); bar.appendChild(lk);
    card.appendChild(bar);
    var form = el('form', 'sl-team-form sl-tg-new'); form.id = 'sl-tg-new'; form.hidden = true; form.noValidate = true;
    card.appendChild(form);
    var n = el('div', 'sl-team-msg'); n.id = 'sl-tg-note'; n.setAttribute('role', 'status'); n.setAttribute('aria-live', 'polite'); card.appendChild(n);
    var list = el('div', 'sl-tg-list'); list.id = 'sl-tg-list'; card.appendChild(list);
    box.appendChild(card); box.style.display = 'block';
    say(note.kind, note.text);
  }

  // a student menu: students in no group first, then the ones who would move
  function studentOptions(sel, skipCode) {
    var free = el('optgroup'), taken = el('optgroup');
    free.label = 'Not in a group'; taken.label = 'In another group (moves)';
    roster.forEach(function (s) {
      var g = groupOf(s.uid);
      if (g && g.code === skipCode) return;
      if (!g) free.appendChild(new Option(s.name, s.uid));
      else taken.appendChild(new Option(s.name + ' (from ' + g.name + ')', s.uid));
    });
    if (free.children.length) sel.appendChild(free);
    if (taken.children.length) sel.appendChild(taken);
  }

  function drawNewForm() {
    var f = $('sl-tg-new'); f.textContent = '';
    f.appendChild(el('h3', 'sl-team-sub', 'New group'));
    var l = el('label', null, 'Group name'); l.setAttribute('for', 'sl-tg-newname');
    var inp = el('input'); inp.type = 'text'; inp.id = 'sl-tg-newname'; inp.maxLength = NAME_MAX; inp.autocomplete = 'off';
    f.appendChild(l); f.appendChild(inp);
    var picks = [];
    for (var i = 0; i < MAX; i++) {
      var sl = document.createElement('select'); sl.className = 'sl-tg-pick'; sl.setAttribute('aria-label', 'Student ' + (i + 1) + ' (optional)');
      sl.appendChild(new Option('Student ' + (i + 1) + ' (optional)', ''));
      studentOptions(sl, null);
      f.appendChild(sl); picks.push(sl);
    }
    var row = el('div', 'sl-team-row'), go = el('button', 'sl-btn sl-btn-go', 'Make group'); go.type = 'submit';
    row.appendChild(go); row.appendChild(btn('', 'Cancel', function () { f.hidden = true; $('sl-tg-newbtn').focus(); }));
    f.appendChild(row);
    f.onsubmit = function (e) {
      e.preventDefault();
      var name = cleanName(inp.value);
      if (!name) { say('bad', 'Type a group name.'); inp.focus(); return; }
      var chosen = []; picks.forEach(function (p) { if (p.value && chosen.indexOf(p.value) < 0) chosen.push(p.value); });
      go.disabled = true;
      makeGroup(name, chosen).then(function () { f.hidden = true; say('good', 'Group “' + name + '” made.'); }, function (e2) { go.disabled = false; failed('make the group')(e2); });
    };
  }

  // ── the list ──
  function busyTyping() { var a = document.activeElement; return !!(a && $('sl-tg-list') && $('sl-tg-list').contains(a) && /^(INPUT|SELECT)$/.test(a.tagName)); }
  function draw() {
    var list = $('sl-tg-list'); if (!list) return;
    if (busyTyping()) { pendingDraw = true; return; }       // do not wipe what the teacher is typing; draw when they leave the box
    pendingDraw = false;
    list.textContent = '';
    var ok = Array.isArray(teams);
    $('sl-tg-newbtn').disabled = !ok; $('sl-tg-lock').disabled = !ok || !teams.length;
    var allLocked = ok && teams.length > 0 && teams.every(function (t) { return t.locked; });
    $('sl-tg-lock').textContent = allLocked ? 'Unlock all' : 'Lock all';
    if (teams === null) { list.appendChild(el('p', 'sl-team-help', 'Loading groups…')); return; }
    if (teams === 'denied') { list.appendChild(el('p', 'sl-team-help', 'Groups are not ready yet.')); return; }
    if (teams === 'error') { list.appendChild(el('p', 'sl-team-help', 'Could not load the groups. Check the Wi-Fi.')); return; }
    var loose = roster.filter(function (s) { return !groupOf(s.uid); });
    list.appendChild(el('p', 'sl-tg-count', teams.length + (teams.length === 1 ? ' group' : ' groups') + (allLocked ? ' · 🔒 locked' : '') +
      (roster.length ? ' · ' + (loose.length ? loose.length + ' not in a group: ' + loose.map(function (s) { return s.name; }).join(', ') : 'everyone is in a group') : '')));
    if (!teams.length) { list.appendChild(el('p', 'sl-team-help', 'No groups yet in this class.')); return; }
    teams.forEach(function (t) { list.appendChild(groupCard(t)); });
  }

  function groupCard(t) {
    var w = el('div', 'sl-team-box sl-tg-group'); w.setAttribute('data-code', t.code);
    var top = el('div', 'sl-tg-top');
    var inp = el('input', 'sl-tg-name'); inp.type = 'text'; inp.maxLength = NAME_MAX; inp.value = t.name; inp.setAttribute('aria-label', 'Group name');
    var save = btn('sl-tg-rename', 'Rename', function () {
      var n = cleanName(inp.value);
      if (!n) { say('bad', 'Type a group name.'); inp.focus(); return; }
      if (n === t.name) return;
      save.disabled = true;
      ref(t.code).update({ name: n, updatedAt: ts() }).then(function () { say('good', 'Renamed to “' + n + '”.'); }, failed('rename it'));
    });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); save.click(); } });
    inp.addEventListener('blur', function () { setTimeout(function () { if (pendingDraw) draw(); }, 200); });
    top.appendChild(inp); top.appendChild(save);
    top.appendChild(el('span', 'sl-tg-code', t.code)).setAttribute('aria-label', 'Code ' + t.code.split('').join(' '));
    if (t.locked) top.appendChild(el('span', 'sl-tg-locked', '🔒 Locked'));
    w.appendChild(top);
    var ul = el('ul', 'sl-team-members');
    t.members.forEach(function (u, i) {
      var li = el('li', 'sl-tg-chip'); li.appendChild(el('span', null, nameOf(u) || t.memberNames[i] || 'Student'));
      var x = el('button', 'sl-tg-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Take ' + (nameOf(u) || t.memberNames[i] || 'student') + ' out of ' + t.name);
      x.addEventListener('click', function () { removeMember(t, u); });
      li.appendChild(x); ul.appendChild(li);
    });
    if (!t.members.length) ul.appendChild(el('li', 'sl-tg-empty', 'No students'));
    w.appendChild(ul);
    var row = el('div', 'sl-team-row');
    if (t.members.length < MAX) {
      var sel = document.createElement('select'); sel.className = 'sl-tg-add'; sel.setAttribute('aria-label', 'Add a student to ' + t.name);
      sel.appendChild(new Option('+ Add a student', ''));
      studentOptions(sel, t.code);
      sel.addEventListener('change', function () { if (sel.value) { var u = sel.value; sel.blur(); addMember(t, u); } });
      sel.addEventListener('blur', function () { setTimeout(function () { if (pendingDraw) draw(); }, 200); });
      row.appendChild(sel);
    } else row.appendChild(el('span', 'sl-tg-full', 'Full (3 of 3)'));
    row.appendChild(btn('sl-team-leave', 'Delete group', function () {
      if (!window.confirm('Delete the group “' + t.name + '” (' + t.code + ')? Its students can make or join another group.')) return;
      ref(t.code).delete().then(function () { say('good', 'Deleted “' + t.name + '”.'); }, failed('delete it'));
    }));
    w.appendChild(row);
    return w;
  }

  // ── actions (the live list redraws itself when they land) ──
  function without(t, u) {
    var i = t.members.indexOf(u);
    return { members: t.members.filter(function (x) { return x !== u; }), memberNames: t.memberNames.slice(0, i).concat(t.memberNames.slice(i + 1)) };
  }
  function removeMember(t, u) {
    var w = without(t, u);
    ref(t.code).update({ members: w.members, memberNames: w.memberNames, updatedAt: ts() })
      .then(function () { say('good', (nameOf(u) || 'The student') + ' is out of “' + t.name + '”.'); }, failed('take the student out'));
  }
  function addMember(t, u) {
    if (t.members.length >= MAX) { say('bad', 'That group is full.'); return; }
    var b = db.batch(), old = groupOf(u);
    if (old && old.code !== t.code) { var w = without(old, u); b.update(ref(old.code), { members: w.members, memberNames: w.memberNames, updatedAt: ts() }); }
    b.update(ref(t.code), { members: t.members.concat([u]), memberNames: t.memberNames.concat([firstName(nameOf(u))]), updatedAt: ts() });
    b.commit().then(function () { say('good', (nameOf(u) || 'The student') + ' is in “' + t.name + '”' + (old && old.code !== t.code ? ' (moved from “' + old.name + '”).' : '.')); }, failed('add the student'));
  }
  // a new group with a fresh code (never over an existing one), moving the chosen students out of their old groups
  function makeGroup(name, chosen) {
    var cls = classes.filter(function (c) { return c.id === cur; })[0], tries = 0;
    function attempt() {
      var code = window.SailTeams.makeCode(), r = ref(code);
      return db.runTransaction(function (tx) {
        return tx.get(r).then(function (s) {
          if (s.exists) return false;
          var olds = {};
          chosen.forEach(function (u) { var g = groupOf(u); if (g) { olds[g.code] = olds[g.code] || { members: g.members.slice(), memberNames: g.memberNames.slice() }; var w = without(olds[g.code], u); olds[g.code] = w; } });
          Object.keys(olds).forEach(function (c) { tx.update(ref(c), { members: olds[c].members, memberNames: olds[c].memberNames, updatedAt: ts() }); });
          tx.set(r, { code: code, classId: cur, className: String(cls ? cls.name : 'Class').slice(0, 60), name: name.slice(0, NAME_MAX), members: chosen,
            memberNames: chosen.map(function (u) { return firstName(nameOf(u)); }), createdBy: uid, createdAt: ts(), updatedAt: ts(), locked: false });
          return true;
        });
      }).then(function (made) { if (made) return; if (++tries >= 6) throw new Error('no free code'); return attempt(); });
    }
    return attempt();
  }
  function lockAll() {
    if (!Array.isArray(teams) || !teams.length) return;
    var want = !teams.every(function (t) { return t.locked; }), b = db.batch();
    teams.forEach(function (t) { b.update(ref(t.code), { locked: want, updatedAt: ts() }); });
    $('sl-tg-lock').disabled = true;
    b.commit().then(function () { say('good', want ? 'Locked. Students cannot join or leave.' : 'Unlocked. Students can join and leave.'); draw(); }, failed(want ? 'lock the groups' : 'unlock the groups'));
  }

  // ── loading ──
  function clean(d) {
    var x = d.data() || {};
    return { code: d.id, name: cleanName(x.name).slice(0, NAME_MAX) || 'Group', members: (Array.isArray(x.members) ? x.members : []).filter(function (u) { return typeof u === 'string' && u; }).slice(0, MAX),
      memberNames: (Array.isArray(x.memberNames) ? x.memberNames : []).map(function (n) { return String(n).slice(0, 40); }), locked: x.locked === true };
  }
  function pick(id) {
    cur = id; teams = null; roster = []; note = { kind: '', text: '' };
    try { localStorage.setItem('sailClass', id); } catch (e) {}
    if (unsub) { try { unsub(); } catch (e) {} unsub = null; }
    frame(); draw();
    db.collection('enrollments').where('classId', '==', id).get().then(function (snap) {
      if (cur !== id) return;
      var seen = {};
      roster = snap.docs.map(function (d) { var x = d.data() || {}; return { uid: String(x.uid || ''), name: String(x.name || x.email || 'Student') }; })
        .filter(function (s) { if (!s.uid || seen[s.uid]) return false; seen[s.uid] = true; return true; })
        .sort(function (a, b) { return a.name.localeCompare(b.name); });
      draw();
    }, function (e) { console.warn('Groups: roster not loaded (' + ((e && e.code) || e) + ')'); });
    unsub = db.collection('sailcar_teams').where('classId', '==', id).onSnapshot(function (snap) {
      if (cur !== id) return;
      teams = snap.docs.map(clean).sort(function (a, b) { return a.name.localeCompare(b.name) || (a.code < b.code ? -1 : 1); });
      draw();
    }, function (e) {
      console.warn('Groups not loaded (' + ((e && e.code) || e) + ')');
      if (cur !== id) return;
      teams = e && e.code === 'permission-denied' ? 'denied' : 'error'; draw();
    });
  }

  function run(user) {
    db = firebase.firestore(); uid = user.uid;
    var role = window.TeacherRole ? window.TeacherRole.check(db, user) : Promise.resolve({ isTeacher: false });
    role.then(function (r) {
      if (!r || !r.isTeacher || !window.SailTeams) return;               // students: nothing here (they have "My group")
      me = String(r.email || user.email || '').toLowerCase();
      return db.collection('classes').where('teacherEmail', '==', me).get().then(function (snap) {
        classes = snap.docs.map(function (d) { return { id: d.id, name: String((d.data() || {}).name || 'Class') }; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
        if (!classes.length) return;                                      // no class yet: no box
        var want = ''; try { want = localStorage.getItem('sailClass') || ''; } catch (e) {}
        if (!want) { try { want = sessionStorage.getItem('slGroupsClass') || ''; sessionStorage.removeItem('slGroupsClass'); } catch (e) {} }   // once: the old memory
        pick(classes.some(function (c) { return c.id === want; }) ? want : classes[0].id);
      });
    }).catch(function (e) { console.warn('Groups box hidden (' + ((e && e.code) || e) + ')'); box.textContent = ''; box.style.display = 'none'; });
  }

  firebase.auth().onAuthStateChanged(function (user) {
    if (!user || started) return;
    started = true; run(user);
  });
})();
