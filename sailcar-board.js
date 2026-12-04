// The "🏁 Race Results" box at the bottom of the Sail Car Lab hub (sail-car-lab.html, #sl-board).
//
// Shows, for each class the student is in that the teacher has published, the race results: group name, class and best
// distance in feet; plus a Top 10 across the published boards. It reads only sailcar_board (the public copy the teacher
// publishes): never the private grades, so there are no points, runs, member lists or student names here.
// A student who is in a class always sees the box: "Results come after race day." when nothing is published yet, and
// "Race Results can't load right now." when the read fails. A student in no class sees no box (the My group box tells
// them to join their class first). Teachers see the box for the classes they teach, opened on the class they last picked
// (localStorage 'sailClass'). SailBoard.card(boards, opts) draws the card; the Sail Car Teacher page reuses it for its preview.
// window.SailBoard.race tells the hub's summary line what it knows: 'up' (one of my classes is published with results),
// 'notyet', or null (unknown / no class). It fires a 'sl-board-change' event on document when that changes.
// A student's own group is marked "Your group": the row whose name is the name of a group they are in (sailcar_teams,
// read with where('members', 'array-contains', me)) in the same class. The teacher page keeps each group's Race
// Results name the same as the student group's name, so the names match; a failed read just shows no mark.
// All text goes in with textContent. Needs firebase, student-classes.js (loadMyClasses) and sailcar-grades-logic.js.
(function () {
  var api = window.SailBoard = { race: null, shown: false };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  // The card itself (title, "Show" menu, ranked list), built from boards = [{ classId, className, entries, mine }].
  // The Sail Car Teacher page (sailcar-grades.html) draws its "what students see" preview with this same function.
  // opts: { teacher: true adds the "how to make one appear" tip; idPrefix: element ids (default 'sl-lb'); pick: the class to show first;
  //         myGroups: { classId: [group names, lower case] } marks those rows "Your group" }
  function card(boards, opts) {
    opts = opts || {};
    var G = window.SailGrades, ids = opts.idPrefix || 'sl-lb';
    var c = el('section', 'sl-lb'); c.setAttribute('aria-labelledby', ids + '-title');
    var h = el('h2', 'sl-lb-title', '🏁 Race Results'); h.id = ids + '-title'; c.appendChild(h);
    var mine = (boards || []).filter(function (b) { return b.mine; });
    if (!boards || !boards.length) {
      c.appendChild(el('p', 'sl-lb-empty', 'Results come after race day.'));
      if (opts.teacher) {                                    // teachers only: how to make one appear
        var tip = el('p', 'sl-lb-empty sl-lb-tip', 'Students see this after you post the results on the '), a = el('a', null, 'Sail Car Teacher page');
        a.href = 'sailcar-grades.html#results'; tip.appendChild(a); tip.appendChild(document.createTextNode('.'));
        c.appendChild(tip);
      }
      return c;
    }
    var row = el('div', 'sl-lb-bar'), lbl = el('label', null, 'Show'), sel = document.createElement('select');
    lbl.setAttribute('for', ids + '-sel'); sel.id = ids + '-sel';
    sel.appendChild(new Option('Top 10 across classes', '__top'));
    mine.forEach(function (b) { sel.appendChild(new Option(b.className, b.classId)); });
    if (opts.pick && mine.some(function (b) { return b.classId === opts.pick; })) sel.value = opts.pick;
    row.appendChild(lbl); row.appendChild(sel); c.appendChild(row);
    var list = el('div', 'sl-lb-list'); list.setAttribute('aria-live', 'polite'); c.appendChild(list);
    function draw() {
      list.textContent = '';
      var b = mine.filter(function (x) { return x.classId === sel.value; })[0] || {};
      var rows = sel.value === '__top' ? G.studentTop(boards) : G.studentRank(b.entries, b.className);
      if (!rows.length) { list.appendChild(el('p', 'sl-lb-empty', 'Results come after race day.')); return; }
      var ol = el('ol', 'sl-lb-ol'), counts = {};
      var key = function (n) { return String(n).replace(/\s+/g, ' ').trim().toLowerCase(); };
      // how many rows of that class's whole board have this name: names need not be unique, and the badge goes on a
      // row only when exactly one row of the class has the student's group name (no badge beats a wrong one)
      function sameName(cid, n) {
        if (!counts[cid]) {
          var m = counts[cid] = {}, bb = boards.filter(function (x) { return x.classId === cid; })[0];
          if (bb) G.studentRank(bb.entries, bb.className).forEach(function (x) { m[key(x.name)] = (m[key(x.name)] || 0) + 1; });
        }
        return counts[cid][key(n)] || 0;
      }
      rows.forEach(function (r) {
        var cid = sel.value === '__top' ? r.classId : b.classId, my = opts.myGroups && cid && opts.myGroups[cid];
        var yours = !!my && my.indexOf(key(r.name)) >= 0 && sameName(cid, r.name) === 1;
        var li = el('li', 'sl-lb-row' + (r.rank === 1 ? ' first' : '') + (yours ? ' mine' : ''));
        li.appendChild(el('span', 'sl-lb-rank', String(r.rank)));
        var mid = el('span', 'sl-lb-who'), nm = el('b', null, r.name); mid.appendChild(nm);
        if (yours) { nm.appendChild(document.createTextNode(' ')); nm.appendChild(el('span', 'sl-lb-you', 'Your group')); }
        mid.appendChild(el('span', 'sl-lb-class', r.className));
        li.appendChild(mid);
        li.appendChild(el('span', 'sl-lb-ft', G.ftText(r.ft) + ' ft'));
        ol.appendChild(li);
      });
      list.appendChild(ol);
    }
    sel.addEventListener('change', function () { draw(); if (opts.onPick) opts.onPick(sel.value); });
    draw();
    return c;
  }
  api.card = card;

  var box = document.getElementById('sl-board');
  if (!box || typeof firebase === 'undefined' || !window.SailGrades) return;
  var G = window.SailGrades, started = false, isTeacher = false, myGroups = {};

  function tell(race, shown) {
    api.race = race; api.shown = shown;
    try { document.dispatchEvent(new CustomEvent('sl-board-change')); } catch (e) {}
  }
  function frame() {
    box.textContent = '';
    var c = el('section', 'sl-lb'); c.setAttribute('aria-labelledby', 'sl-lb-title');
    var h = el('h2', 'sl-lb-title', '🏁 Race Results'); h.id = 'sl-lb-title'; c.appendChild(h);
    return c;
  }
  function put(c) { box.textContent = ''; box.appendChild(c); box.style.display = 'block'; }
  // the class a teacher last picked (shared with the Sail Car Teacher page, the progress panel and the Groups box)
  function savedClass() { try { return localStorage.getItem('sailClass') || ''; } catch (e) { return ''; } }

  function show(boards) {
    // boards: [{ classId, className, entries, mine }]; the select lists my classes with a published board
    var mine = boards.filter(function (b) { return b.mine; });
    put(card(boards, { teacher: isTeacher, pick: isTeacher ? savedClass() : '', myGroups: isTeacher ? null : myGroups,
      onPick: isTeacher ? function (v) { if (v !== '__top') { try { localStorage.setItem('sailClass', v); } catch (e) {} } } : null }));
    if (!boards.length) { tell(isTeacher ? null : 'notyet', true); return; }
    // 'up' only when one of my published boards has a run to show (a board published before race day is empty)
    tell(isTeacher ? null : (mine.some(function (b) { return G.cleanEntries(b.entries).length; }) ? 'up' : 'notyet'), true);
  }
  function cannotLoad(why) {
    console.warn('Race Results could not load (' + why + ')');
    var card = frame();
    card.appendChild(el('p', 'sl-lb-empty', 'Race Results can’t load right now.'));
    put(card); tell(null, true);
  }
  function hide(why) {
    if (why) console.warn('Race Results hidden (' + why + ')');
    box.textContent = ''; box.style.display = 'none'; tell(null, false);
  }

  // Teachers have not joined their own classes, so they get the classes they teach instead of their enrollments.
  function myClasses(db, user) {
    var role = window.TeacherRole ? window.TeacherRole.check(db, user) : Promise.resolve({ isTeacher: false });
    return role.then(function (r) {
      if (!r.isTeacher) {
        if (typeof window.loadMyClasses !== 'function') return { classes: [], teacher: false };
        return window.loadMyClasses(user.uid).then(function (c) { return { classes: c || [], teacher: false }; });
      }
      return db.collection('classes').where('teacherEmail', '==', r.email).get().then(function (s) {
        return { teacher: true, email: r.email, classes: s.docs.map(function (d) { return { classId: d.id, className: (d.data() || {}).name || 'Class' }; }) };
      });
    });
  }

  function run(user) {
    var db = firebase.firestore();
    myClasses(db, user).then(function (me) {
      var classes = me.classes;
      isTeacher = me.teacher;
      if (!classes.length) return hide();                     // no class: no box (My group says "Join your class first")
      var mineIds = {}; classes.forEach(function (c) { mineIds[c.classId] = c; });
      // the teachers of my classes (class names are readable by any signed-in account); a failure just narrows the Top 10 to my own classes' teachers
      var teachers = {};
      if (me.teacher) teachers[me.email] = true;
      var tp = me.teacher ? Promise.resolve() : Promise.all(classes.map(function (c) {
        return db.collection('classes').doc(c.classId).get().then(function (d) { var t = d.exists && d.data().teacherEmail; if (t) teachers[String(t).toLowerCase()] = true; }, function () {});
      }));
      // my own groups (students only): their names mark "Your group"; a failed read (old rules) marks nothing
      var gp = me.teacher ? Promise.resolve() : db.collection('sailcar_teams').where('members', 'array-contains', user.uid).get().then(function (s) {
        s.forEach(function (d) {
          var x = d.data() || {}, cid = String(x.classId || ''), n = String(x.name || '').replace(/\s+/g, ' ').trim().toLowerCase();
          if (cid && n && mineIds[cid]) (myGroups[cid] = myGroups[cid] || []).push(n);
        });
      }, function (e) { console.warn('Race Results: my group not read (' + ((e && e.code) || e) + ')'); });
      return Promise.all([db.collection('sailcar_board').where('published', '==', true).get(), tp, gp]).then(function (r) {
        var boards = [];
        r[0].forEach(function (d) {
          var x = d.data() || {};
          if (x.published !== true) return;
          var isMine = !!mineIds[d.id], t = String(x.teacherEmail || '').toLowerCase();
          if (!isMine && !teachers[t]) return;                // only the teachers of my classes
          boards.push({ classId: d.id, className: String(x.className || (isMine ? mineIds[d.id].className : '') || 'Class'), entries: x.entries, mine: isMine });
        });
        boards.sort(function (a, b) { return a.className.localeCompare(b.className); });
        show(boards);
      }, function (e) { cannotLoad((e && e.code) || e); });
    }).catch(function (e) {
      // the class list itself failed: we cannot tell whether this student is in a class, so say so rather than vanish
      cannotLoad((e && e.code) || e);
    });
  }

  firebase.auth().onAuthStateChanged(function (user) {
    if (!user || started) return;
    started = true; run(user);
  });
})();
