// The "Hallway Leaderboard" card on the Sail Car Lab hub (students).
//
// Shows, for each class the student is in that the teacher has published, a leaderboard of group name, class and best
// distance in feet; plus a Top 10 across the published boards. It reads only sailcar_board (the public copy the teacher
// publishes): never the private grades, so there are no points, runs, member lists or student names here.
// Any failure (rules not published yet, offline, no classes) hides the card quietly: the hub works exactly as before.
// All text goes in with textContent. Needs firebase, student-classes.js (loadMyClasses) and sailcar-grades-logic.js.
(function () {
  var box = document.getElementById('sl-board');
  if (!box || typeof firebase === 'undefined' || !window.SailGrades) return;
  var G = window.SailGrades, started = false, isTeacher = false;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function show(boards) {
    // boards: [{ classId, className, entries, mine }]; the select lists my classes with a published board
    box.textContent = '';
    var card = el('section', 'sl-lb'); card.setAttribute('aria-labelledby', 'sl-lb-title');
    card.appendChild(el('h2', 'sl-lb-title', '🏁 Hallway Leaderboard')); card.firstChild.id = 'sl-lb-title';
    var mine = boards.filter(function (b) { return b.mine; });
    if (!boards.length) {
      card.appendChild(el('p', 'sl-lb-empty', 'No leaderboard yet.'));
      if (isTeacher) {                                       // teachers only: how to make one appear
        var tip = el('p', 'sl-lb-empty', 'Students see this after you publish a class on the '), a = el('a', null, 'Performance grades page');
        a.href = 'sailcar-grades.html'; a.style.color = '#00f5ff'; tip.appendChild(a); tip.appendChild(document.createTextNode('.'));
        card.appendChild(tip);
      }
      box.appendChild(card); box.style.display = 'block'; return;
    }
    var row = el('div', 'sl-lb-bar'), lbl = el('label', null, 'Show'), sel = document.createElement('select');
    lbl.setAttribute('for', 'sl-lb-sel'); sel.id = 'sl-lb-sel';
    sel.appendChild(new Option('Top 10 across classes', '__top'));
    mine.forEach(function (b) { sel.appendChild(new Option(b.className, b.classId)); });
    row.appendChild(lbl); row.appendChild(sel); card.appendChild(row);
    var list = el('div', 'sl-lb-list'); list.setAttribute('aria-live', 'polite'); card.appendChild(list);
    function draw() {
      list.textContent = '';
      var rows = sel.value === '__top' ? G.studentTop(boards)
        : G.studentRank((mine.filter(function (b) { return b.classId === sel.value; })[0] || {}).entries, (mine.filter(function (b) { return b.classId === sel.value; })[0] || {}).className);
      if (!rows.length) { list.appendChild(el('p', 'sl-lb-empty', 'No leaderboard yet.')); return; }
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
    box.appendChild(card); box.style.display = 'block';
  }

  // Teachers have not joined their own classes, so they get the classes they teach instead of their enrollments.
  function myClasses(db, user) {
    var role = window.TeacherRole ? window.TeacherRole.check(db, user) : Promise.resolve({ isTeacher: false });
    return role.then(function (r) {
      if (!r.isTeacher) {
        if (typeof window.loadMyClasses !== 'function') return { classes: [], teacher: false };
        return window.loadMyClasses(user.uid).then(function (c) { return { classes: c, teacher: false }; });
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
      if (!classes.length) return;                            // no class: nothing to show, no card
      isTeacher = me.teacher;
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
      });
    }).catch(function (e) {
      console.warn('Hallway Leaderboard hidden (' + ((e && e.code) || e) + ')');
      box.textContent = ''; box.style.display = 'none';
    });
  }

  firebase.auth().onAuthStateChanged(function (user) {
    if (!user || started) return;
    started = true; run(user);
  });
})();
