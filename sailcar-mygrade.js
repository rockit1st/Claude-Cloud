// The "🎯 My quiz grade" box on the Sail Car Lab page (students only). It shows the student's own module quiz grade, worked
// out the same way as the teacher's 🎯 Module grade tab (sailcar-modgrade.js, which must load first), and what to do to
// raise it. It reads only: the student's own enrollments (to know their class), their class's rule
// (sailcar_modgrade/{classId}; the teacher's tab defaults when the teacher never changed it), and a grade the teacher
// typed for them (sailcar_mygrade/{classId}_{uid}), which takes the place of the worked-out one.
//   SailMyGrade.box(get, override) -> an element (or null), drawn again by itself when the data arrives.
//     get(moduleId) -> the student's quiz record { attempts, best, total, passed } (or null)
//     override(moduleId) -> true when the teacher marked the module complete
(function () {
  var MG = window.SailModGrade, info = null, loading = false, last = null, lastArgs = null;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function soft(p) { return p.then(function (x) { return x; }, function () { return null; }); }

  function load() {
    if (loading || info) return;
    var u = window.firebase && firebase.auth && firebase.auth().currentUser;
    if (!u) return;
    loading = true;
    var db = firebase.firestore();
    db.collection('enrollments').where('uid', '==', u.uid).get().then(function (snap) {
      var ids = [];
      snap.docs.forEach(function (d) { var c = String(d.data().classId || ''); if (c && ids.indexOf(c) < 0) ids.push(c); });
      ids = ids.slice(0, 4);
      return Promise.all(ids.map(function (id) {
        return Promise.all([soft(db.collection('sailcar_modgrade').doc(id).get()), soft(db.collection('sailcar_mygrade').doc(id + '_' + u.uid).get())])
          .then(function (r) { return { id: id, set: r[0] && r[0].exists ? r[0].data() : null, own: r[1] && r[1].exists ? MG.cleanGrade(r[1].data().grade) : null }; });
      }));
    }).then(function (list) {
      // the class whose teacher set a rule (or typed a grade) first; otherwise the first class, with the default rule
      var pick = list.filter(function (c) { return c.set || c.own != null; })[0] || list[0] || null;
      info = pick ? { settings: MG.cleanSettings(pick.set), own: pick.own } : { none: true };
      loading = false;
      redraw();
    }, function () { loading = false; });
  }

  function fill(box, get, override) {
    box.textContent = '';
    if (!info) { box.appendChild(el('div', 'sl-mg-sub', 'Loading your quiz grade…')); return; }
    if (info.none) { if (box.parentNode) box.parentNode.removeChild(box); return; }   // in no class yet: no grade to show
    var s = info.settings, prog = { modules: {}, overrides: {} };
    s.modules.forEach(function (id) { prog.modules[id] = get(id) || null; if (override(id)) prog.overrides[id] = true; });
    var g = MG.gradeOf(prog, s), grade = info.own != null ? info.own : g.grade;
    var top = el('div', 'sl-mg-top');
    top.appendChild(el('span', 'sl-mg-label', '🎯 My quiz grade'));
    top.appendChild(el('span', 'sl-mg-num', String(grade)));
    box.appendChild(top);
    var nums = s.modules.map(function (id) { return MG.IDS.indexOf(id) + 1; });
    var share = Math.round(1000 / s.modules.length) / 10, part = Math.round(share * s.partial / 10) / 10;
    if (info.own != null) { box.appendChild(el('div', 'sl-mg-sub', 'Your teacher set this grade.')); return; }
    box.appendChild(el('div', 'sl-mg-sub', 'Modules ' + (nums.length > 2 && nums[nums.length - 1] - nums[0] === nums.length - 1 ? nums[0] + ' to ' + nums[nums.length - 1] : listText(nums)) + ' count. 5/5 = ' + share + ' points each. 4/5 = ' + part + '.'));
    var need = s.modules.filter(function (id) { return g.cells[id] !== 'perfect' && g.cells[id] !== 'marked'; });
    box.appendChild(el('div', 'sl-mg-tip', need.length ? 'To raise it: get 5/5 on ' + (need.length === 1 ? 'Module ' : 'Modules ') + listText(need.map(function (id) { return MG.IDS.indexOf(id) + 1; })) + '.'
      : 'You got 5/5 on every module. Great job! 🎉'));
  }
  function listText(a) { return a.length < 2 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function redraw() { if (last && lastArgs && document.body.contains(last)) fill(last, lastArgs[0], lastArgs[1]); }

  function box(get, override) {
    if (!MG) return null;
    if (info && info.none) return null;
    var b = el('div', 'sl-mg'); b.setAttribute('role', 'status');
    last = b; lastArgs = [get, override];
    fill(b, get, override);
    load();
    return b;
  }
  window.SailMyGrade = { box: box, _set: function (x) { info = x; } };
})();
