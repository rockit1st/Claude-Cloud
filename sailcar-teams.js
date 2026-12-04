// The "My group" box on the Sail Car Lab hub (students only).
//
// Students make their own sail car group (up to 3) and their partners join it with a 4-character code.
// Data: sailcar_teams/{code} (see firestore.rules, "STUDENT GROUPS"). The teacher changes the groups in the Groups tab of
// the Sail Car Teacher page (sailcar-grades.html), and Race day there follows them; nothing here ever shows runs or points.
// One group per student per class is kept here (the rules cannot check it).
// A student in no class sees "Join your class first" with a link to the Classes page.
// Any failed read (rules not published yet, offline) hides the box quietly: the hub works as before.
// window.SailTeams.group tells the hub's summary line what it knows: null (unknown), { inClass: false }, or
// { inClass: true, names: [my group names] }; a 'sl-teams-change' event on document says it changed.
// All text goes in with textContent. Needs firebase, teacher-role.js and student-classes.js (loadMyClasses).
(function () {
  var ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';     // no 0 O 1 I L: easy to read off a screen
  var CODE_RE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$/;
  var MAX_MEMBERS = 3, NAME_MAX = 30;
  // a small list of words a group name may not contain (checked without spaces, dots or look-alike numbers)
  // (parts are found anywhere, even inside a longer word; words only on their own, so "Grass" or "Peacock Racers" are fine)
  var BAD_PARTS = ['fuck', 'shit', 'bitch', 'cunt', 'pussy', 'nigg', 'faggot', 'slut', 'whore', 'porn', 'penis', 'vagina',
    'boob', 'bastard', 'nazi', 'hitler', 'retard', 'sexy', 'butthole', 'asshole', 'dumbass', 'jackass', 'stfu'];
  var BAD_WORDS = ['ass', 'sex', 'hoe', 'hoes', 'tits', 'dick', 'cock', 'rape', 'fag', 'wtf', 'kys', 'damn', 'hell', 'crap', 'poop', 'pee',
    'butt', 'die', 'kill', 'gay', 'fart', 'stupid', 'idiot', 'dumb', 'loser', 'ugly', 'fat', 'kkk'];

  function normCode(s) { return String(s == null ? '' : s).replace(/\s+/g, '').toUpperCase(); }
  function makeCode() {
    var out = '', buf = new Uint32Array(4);
    try { window.crypto.getRandomValues(buf); } catch (e) { for (var j = 0; j < 4; j++) buf[j] = Math.floor(Math.random() * 1e9); }
    for (var i = 0; i < 4; i++) out += ALPHA[buf[i] % ALPHA.length];
    return out;
  }
  function cleanName(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function isBadName(s) {
    var low = String(s).toLowerCase(), map = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', '$': 's', '!': 'i' };
    var plain = low.replace(/[0134578@$!]/g, function (c) { return map[c]; });
    var squashed = plain.replace(/[^a-z]/g, '');
    if (BAD_PARTS.some(function (w) { return squashed.indexOf(w) >= 0; })) return true;
    var words = plain.split(/[^a-z]+/).filter(Boolean);
    return words.some(function (w) { return BAD_WORDS.indexOf(w) >= 0; });
  }
  // what is wrong with a group name, or '' when it is fine
  function nameProblem(s) {
    var n = cleanName(s);
    if (!n) return 'Type a group name.';
    if (n.length > NAME_MAX) return 'Use ' + NAME_MAX + ' letters or less.';
    if (isBadName(n)) return 'Pick a different name.';
    return '';
  }
  var api = window.SailTeams = { normCode: normCode, makeCode: makeCode, isBadName: isBadName, nameProblem: nameProblem, CODE_RE: CODE_RE, ALPHA: ALPHA, group: null };
  function tell(g) {
    api.group = g;
    try { document.dispatchEvent(new CustomEvent('sl-teams-change')); } catch (e) {}
  }

  var box = document.getElementById('sl-teams');
  if (!box || typeof firebase === 'undefined') return;

  var db, user, myName = 'Student', classes = [], teams = [], view = 'home', msg = null, busy = false, justMade = '', started = false, unsub = null;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(cls, text, fn) { var b = el('button', 'sl-btn ' + (cls || ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function hide(why) { if (why) console.warn('My group box hidden (' + why + ')'); box.textContent = ''; box.style.display = 'none'; if (unsub) { try { unsub(); } catch (e) {} unsub = null; } tell(null); }
  // not in any class yet: groups belong to a class, so the first step is joining one
  function noClass() {
    box.textContent = '';
    var card = el('section', 'sl-team'); card.setAttribute('aria-labelledby', 'sl-team-title');
    var h = el('h2', 'sl-team-title', '👥 My group'); h.id = 'sl-team-title'; card.appendChild(h);
    card.appendChild(el('p', 'sl-team-help', 'Join your class first. Then you can make or join a group.'));
    var a = el('a', 'sl-btn sl-btn-go sl-team-join', 'Join your class →'); a.href = 'classes.html';
    var row = el('div', 'sl-team-row'); row.appendChild(a); card.appendChild(row);
    box.appendChild(card); box.style.display = 'block';
    tell({ inClass: false, names: [] });
  }
  function classById(id) { return classes.filter(function (c) { return c.classId === id; })[0]; }
  function teamIn(classId) { return teams.filter(function (t) { return t.classId === classId; })[0]; }
  function freeClasses() { return classes.filter(function (c) { return !teamIn(c.classId); }); }
  function say(kind, text) { msg = text ? { kind: kind, text: text } : null; }
  function errText(e) {
    if (e && e.msg) return e.msg;
    if (e && e.code === 'permission-denied') return 'That did not work. Try again.';
    return 'Something went wrong. Check the Wi-Fi and try again.';
  }

  function render() {
    box.textContent = '';
    var card = el('section', 'sl-team'); card.setAttribute('aria-labelledby', 'sl-team-title');
    var h = el('h2', 'sl-team-title', '👥 My group'); h.id = 'sl-team-title'; card.appendChild(h);
    var live = el('div', 'sl-team-msg'); live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
    if (msg) { live.className = 'sl-team-msg ' + msg.kind; live.textContent = msg.text; }

    if (view === 'make') renderMake(card, live);
    else if (view === 'join') renderJoin(card, live);
    else {
      teams.forEach(function (t) { card.appendChild(teamView(t)); });
      card.appendChild(live);
      if (freeClasses().length) {
        if (!teams.length) card.appendChild(el('p', 'sl-team-help', 'Work with a partner or a group? One of you makes a group. The others join it with the code.'));
        else card.appendChild(el('p', 'sl-team-help', 'You are not in a group in ' + freeClasses().map(function (c) { return c.className || 'Class'; }).join(', ') + '.'));
        var row = el('div', 'sl-team-row');
        row.appendChild(btn('sl-btn-go', 'Make a group', function () { view = 'make'; say(); render(); focus('#sl-team-name'); }));
        row.appendChild(btn('', 'Join a group', function () { view = 'join'; say(); render(); focus('#sl-team-code'); }));
        card.appendChild(row);
      }
    }
    box.appendChild(card); box.style.display = 'block';
    tell({ inClass: true, names: teams.map(function (t) { return t.name; }) });
  }
  function focus(sel) { var e = box.querySelector(sel); if (e) e.focus(); }

  function teamView(t) {
    var wrap = el('div', 'sl-team-box' + (t.code === justMade ? ' new' : '')); wrap.setAttribute('data-code', t.code);
    if (classes.length > 1) wrap.appendChild(el('div', 'sl-team-class', classById(t.classId) ? classById(t.classId).className : t.className));
    wrap.appendChild(el('div', 'sl-team-name', t.name));
    var codeRow = el('div', 'sl-team-coderow');
    codeRow.appendChild(el('span', 'sl-team-codelbl', 'Group code'));
    var code = el('span', 'sl-team-code', t.code); code.setAttribute('aria-label', 'Group code ' + t.code.split('').join(' '));
    codeRow.appendChild(code); wrap.appendChild(codeRow);
    if (!t.locked && t.members.length < MAX_MEMBERS) wrap.appendChild(el('p', 'sl-team-help', 'Show this code to your partners.'));
    var who = el('div', 'sl-team-who'); who.appendChild(el('span', 'sl-team-wholbl', 'In this group (' + t.members.length + ' of ' + MAX_MEMBERS + '):'));
    var ul = el('ul', 'sl-team-members');
    t.members.forEach(function (u, i) { ul.appendChild(el('li', null, (t.memberNames[i] || 'Student') + (u === user.uid ? ' (you)' : ''))); });
    who.appendChild(ul); wrap.appendChild(who);
    if (t.locked) wrap.appendChild(el('p', 'sl-team-lock', '🔒 Groups are locked.'));
    else wrap.appendChild(btn('sl-team-leave', 'Leave group', function () { leave(t); }));
    return wrap;
  }

  function renderMake(card, live) {
    var free = freeClasses();
    var f = el('form', 'sl-team-form'); f.noValidate = true;
    f.appendChild(el('h3', 'sl-team-sub', 'Make a group'));
    var sel = null;
    if (free.length > 1) {
      var l1 = el('label', null, 'Class'); l1.setAttribute('for', 'sl-team-class');
      sel = document.createElement('select'); sel.id = 'sl-team-class';
      free.forEach(function (c) { sel.appendChild(new Option(c.className || 'Class', c.classId)); });
      f.appendChild(l1); f.appendChild(sel);
    }
    var l2 = el('label', null, 'Group name'); l2.setAttribute('for', 'sl-team-name');
    var inp = el('input'); inp.type = 'text'; inp.id = 'sl-team-name'; inp.maxLength = NAME_MAX; inp.autocomplete = 'off'; inp.placeholder = 'Like: Wind Riders';
    f.appendChild(l2); f.appendChild(inp);
    f.appendChild(live);
    var row = el('div', 'sl-team-row'), go = el('button', 'sl-btn sl-btn-go', busy ? 'Making…' : 'Make it'); go.type = 'submit'; go.disabled = busy;
    row.appendChild(go); row.appendChild(btn('', 'Back', function () { view = 'home'; say(); render(); }));
    f.appendChild(row);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (busy) return;
      var p = nameProblem(inp.value);
      if (p) { live.className = 'sl-team-msg bad'; live.textContent = p; inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; }
      var c = sel ? classById(sel.value) : free[0];
      make(c, cleanName(inp.value));
    });
    card.appendChild(f);
  }

  function renderJoin(card, live) {
    var f = el('form', 'sl-team-form'); f.noValidate = true;
    f.appendChild(el('h3', 'sl-team-sub', 'Join a group'));
    var l = el('label', null, 'Group code'); l.setAttribute('for', 'sl-team-code');
    var inp = el('input', 'sl-team-codein'); inp.type = 'text'; inp.id = 'sl-team-code'; inp.maxLength = 12; inp.autocomplete = 'off'; inp.spellcheck = false; inp.placeholder = 'ABCD';
    inp.setAttribute('autocapitalize', 'characters');
    f.appendChild(l); f.appendChild(inp); f.appendChild(live);
    var row = el('div', 'sl-team-row'), go = el('button', 'sl-btn sl-btn-go', busy ? 'Joining…' : 'Join'); go.type = 'submit'; go.disabled = busy;
    row.appendChild(go); row.appendChild(btn('', 'Back', function () { view = 'home'; say(); render(); }));
    f.appendChild(row);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (busy) return;
      var code = normCode(inp.value);
      if (!CODE_RE.test(code)) { live.className = 'sl-team-msg bad'; live.textContent = code ? 'No group has that code.' : 'Type the code.'; inp.focus(); return; }
      join(code);
    });
    card.appendChild(f);
  }

  function setBusy(b) { busy = b; Array.prototype.forEach.call(box.querySelectorAll('button[type=submit]'), function (x) { x.disabled = b; }); }
  function fail(e, stay) { console.warn('My group: ' + ((e && (e.code || e.msg)) || e)); setBusy(false); say('bad', errText(e)); render(); if (stay) focus(stay); }
  function stop(text) { var e = new Error(text); e.msg = text; return e; }

  function make(c, name) {
    if (!c) return;
    if (teamIn(c.classId)) { say('bad', 'You are already in a group in that class.'); view = 'home'; render(); return; }
    setBusy(true);
    var tries = 0;
    function attempt() {
      var code = makeCode(), ref = db.collection('sailcar_teams').doc(code), ts = firebase.firestore.FieldValue.serverTimestamp();
      return db.runTransaction(function (tx) {
        return tx.get(ref).then(function (s) {
          if (s.exists) return false;                     // the code is taken: try another one
          tx.set(ref, { code: code, classId: c.classId, className: String(c.className || 'Class').slice(0, 60), name: name, members: [user.uid], memberNames: [myName],
            createdBy: user.uid, createdAt: ts, updatedAt: ts, locked: false });
          return code;
        });
      }).then(function (r) {
        if (r) return r;
        if (++tries >= 6) throw stop('Something went wrong. Try again.');
        return attempt();
      });
    }
    attempt().then(function (code) {
      justMade = code; setBusy(false); view = 'home'; say('good', 'Your group is ready!');
      return refresh();
    }).catch(function (e) { fail(e, '#sl-team-name'); });
  }

  function join(code) {
    setBusy(true);
    var ref = db.collection('sailcar_teams').doc(code);
    db.runTransaction(function (tx) {
      return tx.get(ref).then(function (s) {
        if (!s.exists) throw stop('No group has that code.');
        var t = s.data() || {}, members = Array.isArray(t.members) ? t.members : [], names = Array.isArray(t.memberNames) ? t.memberNames : [];
        if (members.indexOf(user.uid) >= 0) return 'already';
        if (!classById(t.classId)) throw stop('That group is not in your class.');
        var mine = teamIn(t.classId);
        if (mine) throw stop('You are already in a group. Leave it first.');
        if (t.locked) throw stop('Your teacher locked the groups.');
        if (members.length >= MAX_MEMBERS) throw stop('That group is full.');
        tx.update(ref, { members: members.concat([user.uid]), memberNames: names.concat([myName]), updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
        return 'joined';
      });
    }).then(function () {
      setBusy(false); view = 'home'; justMade = ''; say('good', 'You joined the group!');
      return refresh();
    }).catch(function (e) { fail(e, '#sl-team-code'); });
  }

  function leave(t) {
    if (busy) return;
    if (!window.confirm('Leave the group "' + t.name + '"?')) return;
    setBusy(true);
    var ref = db.collection('sailcar_teams').doc(t.code);
    db.runTransaction(function (tx) {
      return tx.get(ref).then(function (s) {
        if (!s.exists) return;
        var d = s.data() || {}, members = Array.isArray(d.members) ? d.members : [], names = Array.isArray(d.memberNames) ? d.memberNames : [];
        var i = members.indexOf(user.uid);
        if (i < 0) return;
        if (d.locked) throw stop('Groups are locked.');
        if (members.length === 1) { tx.delete(ref); return; }      // the last one out removes the group
        tx.update(ref, { members: members.filter(function (u) { return u !== user.uid; }), memberNames: names.slice(0, i).concat(names.slice(i + 1)),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
      });
    }).then(function () {
      setBusy(false); justMade = ''; say('good', 'You left the group.');
      return refresh();
    }).catch(function (e) { fail(e); });
  }

  // my groups: a query for the groups I am in (the only list a student may run)
  function cleanTeam(d) {
    var x = d.data() || {};
    return { code: d.id, classId: String(x.classId || ''), className: String(x.className || ''), name: String(x.name || 'Group').slice(0, NAME_MAX),
      members: Array.isArray(x.members) ? x.members.map(String).slice(0, MAX_MEMBERS) : [],
      memberNames: Array.isArray(x.memberNames) ? x.memberNames.map(function (n) { return String(n).slice(0, 40); }) : [], locked: x.locked === true };
  }
  function apply(snap) {
    var seen = {};
    teams = snap.docs.map(cleanTeam).filter(function (t) {
      if (!classById(t.classId) || seen[t.classId]) return false;   // one group per class (and only classes I am in)
      seen[t.classId] = true; return true;
    }).sort(function (a, b) { return String((classById(a.classId) || {}).className).localeCompare(String((classById(b.classId) || {}).className)); });
  }
  function query() { return db.collection('sailcar_teams').where('members', 'array-contains', user.uid); }
  function refresh() { return query().get().then(function (s) { apply(s); render(); }, function (e) { hide(e && e.code); }); }
  function watch() {
    var first = true;
    return new Promise(function (resolve, reject) {
      unsub = query().onSnapshot(function (s) {
        apply(s);
        if (first) { first = false; resolve(); return; }
        if (view === 'home' && !busy) render();
      }, function (e) { if (first) { first = false; reject(e); } else hide(e && e.code); });
    });
  }

  function run(u) {
    user = u; db = firebase.firestore();
    var first = String(u.displayName || '').trim().split(/\s+/)[0];
    myName = (first || 'Student').slice(0, 40);
    var role = window.TeacherRole ? window.TeacherRole.check(db, u) : Promise.resolve({ isTeacher: false });
    role.then(function (r) {
      if (r && r.isTeacher) return hide();                              // teachers manage groups on the grades page
      if (typeof window.loadMyClasses !== 'function') return hide('no class helper');
      return window.loadMyClasses(u.uid).then(function (c) {
        classes = c || [];
        if (!classes.length) return noClass();                          // no class yet: say how to join one
        return watch().then(render);
      });
    }).catch(function (e) { hide((e && e.code) || e); });
  }

  firebase.auth().onAuthStateChanged(function (u) {
    if (!u || started) return;
    started = true; run(u);
  });
})();
