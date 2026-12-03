// The "🏁 Race Results" box at the bottom of the Sail Car Lab hub (sail-car-lab.html, #sl-board).
//
// Shows, for each class the student is in that the teacher has published, the race results: group name, class and best
// distance in feet; plus a Top 10 across the published boards. It reads only sailcar_board (the public copy the teacher
// publishes): never the private grades, so there are no points, runs, member lists or student names here.
// A student who is in a class always sees the box: "Results come after race day." when nothing is published yet, and
// "Race Results can't load right now." when the read fails. A student in no class sees no box (the My group box tells
// them to join their class first). Teachers see the box for the classes they teach.
// window.SailBoard.race tells the hub's summary line what it knows: 'up' (one of my classes is published with results),
// 'notyet', or null (unknown / no class). It fires a 'sl-board-change' event on document when that changes.
// All text goes in with textContent. Needs firebase, student-classes.js (loadMyClasses) and sailcar-grades-logic.js.
(function () {
  var api = window.SailBoard = { race: null, shown: false };
  var box = document.getElementById('sl-board');
  if (!box || typeof firebase === 'undefined' || !window.SailGrades) return;
  var G = window.SailGrades, started = false, isTeacher = false;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function tell(race, shown) {
    api.race = race; api.shown = shown;
    try { document.dispatchEvent(new CustomEvent('sl-board-change')); } catch (e) {}
  }
  function frame() {
    box.textContent = '';
    var card = el('section', 'sl-lb'); card.setAttribute('aria-labelledby', 'sl-lb-title');
    var h = el('h2', 'sl-lb-title', '🏁 Race Results'); h.id = 'sl-lb-title'; card.appendChild(h);
    return card;
  }
  function put(card) { box.appendChild(card); box.style.display = 'block'; }

  function show(boards) {
    // boards: [{ classId, className, entries, mine }]; the select lists my classes with a published board
    var card = frame();
    var mine = boards.filter(function (b) { return b.mine; });
    if (!boards.length) {
      card.appendChild(el('p', 'sl-lb-empty', 'Results come after race day.'));
      if (isTeacher) {                                       // teachers only: how to make one appear
        var tip = el('p', 'sl-lb-empty sl-lb-tip', 'Students see this after you publish a class on the '), a = el('a', null, 'Performance grades page');
        a.href = 'sailcar-grades.html'; tip.appendChild(a); tip.appendChild(document.createTextNode('.'));
        card.appendChild(tip);
      }
      put(card); tell(isTeacher ? null : 'notyet', true); return;
    }
    var row = el('div', 'sl-lb-bar'), lbl = el('label', null, 'Show'), sel = document.createElement('select');
    lbl.setAttribute('for', 'sl-lb-sel'); sel.id = 'sl-lb-sel';
    sel.appendChild(new Option('Top 10 across classes', '__top'));
    mine.forEach(function (b) { sel.appendChild(new Option(b.className, b.classId)); });
    row.appendChild(lbl); row.appendChild(sel); card.appendChild(row);
    var list = el('div', 'sl-lb-list'); list.setAttribute('aria-live', 'polite'); card.appendChild(list);
    function draw() {
      list.textContent = '';
      var b = mine.filter(function (x) { return x.classId === sel.value; })[0] || {};
      var rows = sel.value === '__top' ? G.studentTop(boards) : G.studentRank(b.entries, b.className);
      if (!rows.length) { list.appendChild(el('p', 'sl-lb-empty', 'Results come after race day.')); return; }
      var ol = el('ol', 'sl-lb-ol');
      rows.forEach(function (r) {
        var li = el('li', 'sl-lb-row' + (r.rank === 1 ? ' first' : ''));
        li.appendChild(el('span', 'sl-lb-rank', String(r.rank)));
        var mid = el('span', 'sl-lb-who'); mid.appendChild(el('b', null, r.name)); mid.appendChild(el('span', 'sl-lb-class', r.className));
        li.appendChild(mid);
        li.appendChild(el('span', 'sl-lb-ft', G.ftText(r.ft) + ' ft'));
        ol.appendChild(li);
      });
      list.appendChild(ol);
    }
    sel.addEventListener('change', draw);
    draw();
    // 'up' only when one of my published boards has a run to show (a board published before race day is empty)
    put(card); tell(isTeacher ? null : (mine.some(function (b) { return G.cleanEntries(b.entries).length; }) ? 'up' : 'notyet'), true);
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
      return Promise.all([db.collection('sailcar_board').where('published', '==', true).get(), tp]).then(function (r) {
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
