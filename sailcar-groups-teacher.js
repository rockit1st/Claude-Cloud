// The teacher's group editor: the ONE place where a teacher changes the sail car groups. It lives in the Groups tab of
// the Sail Car Teacher page (sailcar-grades.html); students keep their own "My group" box on the Sail Car Lab
// (sailcar-teams.js). For one class it shows every student group (sailcar_teams, see firestore.rules "STUDENT GROUPS")
// live, and lets the teacher rename, delete, lock or unlock, take a student out, add a student from the roster (moving
// them out of another group in the same batch) and make a new group (0 to 3 students). Two groups with the same name
// are flagged, so the Race Results students see can be told apart. Nothing here shows runs or points.
//
// The page drives it (there is no class menu here; the page has the one class picker):
//   var ed = SailGroupsTeacher.mount(box, { db, uid, classes: [{id, name}], onTeams: function (classId, teams) {} });
//   ed.setClass(classId, roster)     roster = [{uid, name}] (sorted); starts the live list for that class
//   ed.makeGroup(name, [uid])        -> Promise of the new code (moves those students out of their old groups)
// onTeams(classId, teams, fromCache) is called on every change: teams is null (loading), 'denied' (the rules are not
// published), 'error', or [{code, name, members, memberNames, locked}] sorted by name; fromCache is true when the list
// came from the browser's memory and may be out of date (the server's list follows).
// New page, old rules: a denied read says "not ready yet"; a denied action says so; the rest of the page is untouched.
// All text goes in with textContent. Needs firebase and sailcar-teams.js (SailTeams.makeCode).
(function () {
  var MAX = 3, NAME_MAX = 30;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(cls, text, fn) { var b = el('button', 'btn ' + (cls || ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function firstName(n) { return (String(n || '').trim().split(/\s+/)[0] || 'Student').slice(0, 40); }
  function cleanName(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function ts() { return firebase.firestore.FieldValue.serverTimestamp(); }
  // the names used by more than one group (compared without case or extra spaces): [{ name, count }]
  function duplicates(teams) {
    var seen = {}, out = [];
    (Array.isArray(teams) ? teams : []).forEach(function (t) {
      var k = cleanName(t.name).toLowerCase();
      if (!seen[k]) seen[k] = { name: t.name, count: 0 };
      seen[k].count++;
    });
    Object.keys(seen).forEach(function (k) { if (seen[k].count > 1) out.push(seen[k]); });
    return out;
  }

  function mount(box, opts) {
    var db = opts.db, uid = opts.uid, classes = opts.classes || [], onTeams = opts.onTeams || function () {};
    var cur = '', roster = [], teams = null, unsub = null, pendingDraw = false, refocus = null, note = { kind: '', text: '' };
    function $(id) { return document.getElementById(id); }
    function nameOf(u) { var s = roster.filter(function (r) { return r.uid === u; })[0]; return s ? s.name : ''; }
    function groupOf(u) { return (Array.isArray(teams) ? teams : []).filter(function (t) { return t.members.indexOf(u) >= 0; })[0]; }
    function ref(code) { return db.collection('sailcar_teams').doc(code); }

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

    // ── the frame: tools, the new-group form, the message line, the name warnings; the list is drawn separately ──
    function frame() {
      box.textContent = '';
      var card = el('div', 'sl-tg');
      var bar = el('div', 'sl-tg-bar no-print');
      var nb = btn('go', '+ New group', function () { var f = $('sl-tg-new'); f.hidden = !f.hidden; if (!f.hidden) { drawNewForm(); $('sl-tg-newname').focus(); } });
      nb.id = 'sl-tg-newbtn';
      var lk = btn('', 'Lock all', lockAll); lk.id = 'sl-tg-lock';
      bar.appendChild(nb); bar.appendChild(lk);
      card.appendChild(bar);
      var form = el('form', 'sl-tg-new no-print'); form.id = 'sl-tg-new'; form.hidden = true; form.noValidate = true;
      card.appendChild(form);
      var n = el('div', 'sl-team-msg'); n.id = 'sl-tg-note'; n.setAttribute('role', 'status'); n.setAttribute('aria-live', 'polite'); card.appendChild(n);
      var dup = el('div', 'sl-tg-dups'); dup.id = 'sl-tg-dups'; dup.setAttribute('role', 'status'); card.appendChild(dup);
      var list = el('div', 'sl-tg-list'); list.id = 'sl-tg-list'; card.appendChild(list);
      box.appendChild(card);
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
      var row = el('div', 'sl-team-row'), go = el('button', 'btn go', 'Make group'); go.type = 'submit';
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
    // a box or menu the teacher is using is not redrawn under them. One the page itself put the keyboard on after a redraw
    // (placed) does not count until the teacher presses a key or clicks in the list, so the list still keeps up meanwhile.
    var placed = null;
    ['keydown', 'mousedown', 'input', 'change'].forEach(function (ev) { box.addEventListener(ev, function (e) { if (e.target === placed) placed = null; }, true); });
    function busyTyping() { var a = document.activeElement; return !!(a && a !== placed && $('sl-tg-list') && $('sl-tg-list').contains(a) && /^(INPUT|SELECT)$/.test(a.tagName)); }
    function drawDups() {
      var d = $('sl-tg-dups'); if (!d) return;
      d.textContent = '';
      duplicates(teams).forEach(function (x) {
        d.appendChild(el('p', 'sl-tg-dup', (x.count === 2 ? 'Two' : x.count) + ' groups are named “' + x.name + '”. Rename one so students can tell them apart.'));
      });
    }
    function draw() {
      var list = $('sl-tg-list'); if (!list) return;
      drawDups();
      if (busyTyping()) { pendingDraw = true; return; }       // do not wipe what the teacher is typing; draw when they leave the box
      pendingDraw = false;
      // after take out / add / delete (refocus = that card's code), the control pressed is gone in the rebuilt list: the
      // keyboard goes to the same card's "Add a student" menu (or its name box when the card is full), or to "+ New group"
      // when the card was deleted. Any other redraw keeps the keyboard on the same kind of control in the same card.
      var act = refocus, a = document.activeElement, back = '', kind = '', nth = 0; refocus = null;
      var inList = a && list.contains(a), idle = !a || a === document.body;
      if (act && (inList || idle)) back = act;
      else if (inList && a.closest('.sl-tg-group')) {
        var c0 = a.closest('.sl-tg-group'); back = c0.getAttribute('data-code'); kind = a.className;
        nth = Array.prototype.indexOf.call(c0.querySelectorAll('[class="' + kind + '"]'), a);
      }
      list.textContent = '';
      var ok = Array.isArray(teams);
      $('sl-tg-newbtn').disabled = !ok; $('sl-tg-lock').disabled = !ok || !teams.length;
      var allLocked = ok && teams.length > 0 && teams.every(function (t) { return t.locked; });
      $('sl-tg-lock').textContent = allLocked ? 'Unlock all' : 'Lock all';
      if (teams === null) { list.appendChild(el('p', 'sl-team-help', 'Loading groups…')); return; }
      if (teams === 'denied') { list.appendChild(el('p', 'sl-team-help', 'Groups are not ready yet (the new Firestore rules are not published).')); return; }
      if (teams === 'error') { list.appendChild(el('p', 'sl-team-help', 'Could not load the groups. Check the Wi-Fi.')); return; }
      var loose = roster.filter(function (s) { return !groupOf(s.uid); });
      list.appendChild(el('p', 'sl-tg-count', teams.length + (teams.length === 1 ? ' group' : ' groups') + (allLocked ? ' · 🔒 locked' : '') +
        (roster.length ? ' · ' + (loose.length ? loose.length + ' not in a group: ' + loose.map(function (s) { return s.name; }).join(', ') : 'everyone is in a group') : '')));
      if (!teams.length) { list.appendChild(el('p', 'sl-team-help', 'No groups yet in this class. Students make them on the Sail Car Lab page, or press “+ New group”.')); if (back) $('sl-tg-newbtn').focus(); return; }
      var dupNames = {}; duplicates(teams).forEach(function (x) { dupNames[cleanName(x.name).toLowerCase()] = true; });
      teams.forEach(function (t) { list.appendChild(groupCard(t, !!dupNames[cleanName(t.name).toLowerCase()])); });
      if (back) {
        var card = list.querySelector('.sl-tg-group[data-code="' + back + '"]');
        var same = card && kind ? card.querySelectorAll('[class="' + kind + '"]') : [];
        var f = card && (same[nth] || card.querySelector('select.sl-tg-add') || card.querySelector('input.sl-tg-name'));
        if (f) { f.focus(); placed = f; } else if (!card) $('sl-tg-newbtn').focus();
      }
    }

    function groupCard(t, dup) {
      var w = el('div', 'sl-tg-group' + (dup ? ' dup' : '')); w.setAttribute('data-code', t.code);
      var top = el('div', 'sl-tg-top');
      var inp = el('input', 'sl-tg-name'); inp.type = 'text'; inp.maxLength = NAME_MAX; inp.value = t.name; inp.setAttribute('aria-label', 'Group name');
      if (dup) inp.setAttribute('aria-invalid', 'true');
      var save = btn('sl-tg-rename', 'Rename', function () {
        var n = cleanName(inp.value);
        if (!n) { say('bad', 'Type a group name.'); inp.focus(); return; }
        if (n === t.name) return;
        save.disabled = true;                                // on again when the write is done (the redraw waits while the box has focus)
        ref(t.code).update({ name: n, updatedAt: ts() }).then(function () { save.disabled = false; t.name = n; say('good', 'Renamed to “' + n + '”.'); },
          function (e) { save.disabled = false; failed('rename it')(e); });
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
        x.addEventListener('click', function () { refocus = t.code; removeMember(t, u); });
        li.appendChild(x); ul.appendChild(li);
      });
      if (!t.members.length) ul.appendChild(el('li', 'sl-tg-empty', 'No students'));
      w.appendChild(ul);
      var row = el('div', 'sl-team-row');
      if (t.members.length < MAX) {
        var sel = document.createElement('select'); sel.className = 'sl-tg-add'; sel.setAttribute('aria-label', 'Add a student to ' + t.name);
        sel.appendChild(new Option('+ Add a student', ''));
        studentOptions(sel, t.code);
        sel.addEventListener('change', function () { if (sel.value) { var u = sel.value; refocus = t.code; sel.blur(); addMember(t, u); } });
        sel.addEventListener('blur', function () { setTimeout(function () { if (pendingDraw) draw(); }, 200); });
        row.appendChild(sel);
      } else row.appendChild(el('span', 'sl-tg-full', 'Full (3 of 3)'));
      row.appendChild(btn('danger sl-team-leave', 'Delete group', function () {
        if (!window.confirm('Delete the group “' + t.name + '” (' + t.code + ')? Its students can make or join another group. Runs you typed for it stay (under Older groups on Race day).')) return;
        refocus = t.code;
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
    // a new group with a fresh code (never over an existing one), moving the chosen students out of their old groups;
    // resolves the new code
    function makeGroup(name, chosen) {
      var id = cur, cls = classes.filter(function (c) { return c.id === id; })[0], tries = 0;
      chosen = (chosen || []).slice(0, MAX);
      function attempt() {
        var code = window.SailTeams.makeCode(), r = ref(code);
        return db.runTransaction(function (tx) {
          return tx.get(r).then(function (s) {
            if (s.exists) return false;
            var olds = {};
            chosen.forEach(function (u) { var g = groupOf(u); if (g) { olds[g.code] = without(olds[g.code] || { members: g.members.slice(), memberNames: g.memberNames.slice() }, u); } });
            Object.keys(olds).forEach(function (c) { tx.update(ref(c), { members: olds[c].members, memberNames: olds[c].memberNames, updatedAt: ts() }); });
            tx.set(r, { code: code, classId: id, className: String(cls ? cls.name : 'Class').slice(0, 60), name: cleanName(name).slice(0, NAME_MAX) || 'Group', members: chosen,
              memberNames: chosen.map(function (u) { return firstName(nameOf(u)); }), createdBy: uid, createdAt: ts(), updatedAt: ts(), locked: false });
            return true;
          });
        }).then(function (made) { if (made) return code; if (++tries >= 6) throw new Error('no free code'); return attempt(); });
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
    function setTeams(id, t, cached) { teams = t; draw(); try { onTeams(id, t, !!cached); } catch (e) { console.warn('Groups: ' + e); } }
    function setClass(id, list) {
      if (cur === id && unsub) { roster = list || roster; draw(); return; }
      cur = id; roster = list || []; note = { kind: '', text: '' }; refocus = null;
      if (unsub) { try { unsub(); } catch (e) {} unsub = null; }
      frame(); setTeams(id, null);
      // metadata changes too, so the page learns when a list from the browser's memory is confirmed by the server
      // (only then may the grades page remove an empty row); a change of metadata alone does not redraw the list
      unsub = db.collection('sailcar_teams').where('classId', '==', id).onSnapshot({ includeMetadataChanges: true }, function (snap) {
        if (cur !== id) return;
        if (Array.isArray(teams) && !snap.docChanges().length) { try { onTeams(id, teams, snap.metadata && snap.metadata.fromCache); } catch (e) { console.warn('Groups: ' + e); } return; }
        setTeams(id, snap.docs.map(clean).sort(function (a, b) { return a.name.localeCompare(b.name) || (a.code < b.code ? -1 : 1); }), snap.metadata && snap.metadata.fromCache);
      }, function (e) {
        console.warn('Groups not loaded (' + ((e && e.code) || e) + ')');
        if (cur !== id) return;
        setTeams(id, e && e.code === 'permission-denied' ? 'denied' : 'error');
      });
    }
    return { setClass: setClass, makeGroup: makeGroup, teams: function () { return teams; } };
  }

  window.SailGroupsTeacher = { mount: mount, duplicates: duplicates };
})();
