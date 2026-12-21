// The "🎯 My grade" box on the Manufacturing Lab page (students only). A copy of sailcar-mygrade.js that also counts the
// Manufacturing Summary Module, worked out the same way as the teacher's 🎯 Module grade tab (mfg-modgrade.js, which must
// load first). It reads only: the student's own enrollments, their class's rule (mfg_modgrade/{classId}), a grade the
// teacher typed for them (mfg_mygrade/{classId}_{uid}) and their own Summary Module (mfg_final/{uid}).
//   SailMyGrade.box(get, override) -> an element (or null), drawn again by itself when the data arrives.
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
    var fin = soft(db.collection('mfg_final').doc(u.uid).get());
    db.collection('enrollments').where('uid', '==', u.uid).get().then(function (snap) {
      var ids = [];
      snap.docs.forEach(function (d) { var c = String(d.data().classId || ''); if (c && ids.indexOf(c) < 0) ids.push(c); });
      ids = ids.slice(0, 4);
      return Promise.all(ids.map(function (id) {
        return Promise.all([soft(db.collection('mfg_modgrade').doc(id).get()), soft(db.collection('mfg_mygrade').doc(id + '_' + u.uid).get())])
          .then(function (r) { return { id: id, set: r[0] && r[0].exists ? r[0].data() : null, own: r[1] && r[1].exists ? MG.cleanGrade(r[1].data().grade) : null }; });
      }));
    }).then(function (list) {
      // the class whose teacher set a rule (or typed a grade) first; otherwise the first class, with the default rule
      var pick = list.filter(function (c) { return c.set || c.own != null; })[0] || list[0] || null;
      return fin.then(function (f) {
        var fd = f && f.exists ? f.data() : null;
        info = pick ? { settings: MG.cleanSettings(pick.set), own: pick.own, fin: fd && fd.classId === pick.id ? fd : null } : { none: true };
        loading = false;
        redraw();
      });
    }, function () { loading = false; });
  }

  function fill(box, get, override) {
    box.textContent = '';
    if (!info) { box.appendChild(el('div', 'sl-mg-sub', 'Loading your grade…')); return; }
    if (info.none) { if (box.parentNode) box.parentNode.removeChild(box); return; }   // in no class yet: no grade to show
    var s = info.settings, prog = { modules: {}, overrides: {} };
    s.modules.forEach(function (id) { prog.modules[id] = get(id) || null; if (override(id)) prog.overrides[id] = true; });
    var g = MG.gradeOf(prog, s, info.fin), grade = info.own != null ? info.own : g.grade;
    var top = el('div', 'sl-mg-top');
    top.appendChild(el('span', 'sl-mg-label', '🎯 My grade'));
    top.appendChild(el('span', 'sl-mg-num', String(grade)));
    box.appendChild(top);
    var nums = s.modules.map(function (id) { return MG.IDS.indexOf(id) + 1; });
    var share = Math.round((100 - s.final) * 10 / s.modules.length) / 10, part = Math.round(share * s.partial / 10) / 10;
    if (info.own != null) { box.appendChild(el('div', 'sl-mg-sub', 'Your teacher set this grade.')); return; }
    box.appendChild(el('div', 'sl-mg-sub', 'Modules ' + (nums.length > 2 && nums[nums.length - 1] - nums[0] === nums.length - 1 ? nums[0] + ' to ' + nums[nums.length - 1] : listText(nums)) + ' count. 5/5 = ' + share + ' points each. 4/5 = ' + part + '.' +
      (s.final ? ' Summary Module = ' + s.final + ' points.' : '')));
    var need = s.modules.filter(function (id) { return g.cells[id] !== 'perfect' && g.cells[id] !== 'marked'; });
    var tips = [];
    if (need.length) tips.push('get 5/5 on ' + (need.length === 1 ? 'Module ' : 'Modules ') + listText(need.map(function (id) { return MG.IDS.indexOf(id) + 1; })));
    if (s.final && g.final == null) tips.push('take the Summary Module when your teacher opens it');
    box.appendChild(el('div', 'sl-mg-tip', tips.length ? 'To raise it: ' + tips.join(', and ') + '.'
      : s.final ? 'You got 5/5 on every module and took the Summary Module (' + Math.max(info.fin.score, Number(info.fin.firstScore) || 0) + '/20). Great job! 🎉' : 'You got 5/5 on every module. Great job! 🎉'));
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
