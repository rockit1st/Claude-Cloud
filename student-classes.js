// Shared helper: swap a game's Period picker for a Class picker based on the
// classes the signed-in student has joined.
//
// Usage on a game page (after firebase + auth.js are loaded):
//   setupClassPicker('player-class', 'player-period');
// and at save time:
//   var g = getGroupSelection('player-class', 'player-period');
//   // g = { classId, className, period }  (period only set in the fallback)
//
// Behaviour:
//  - If the student has joined >=1 class, the class <select> is populated and
//    shown, and the period <select> is hidden. Scores are tagged with the class.
//  - If the student has joined none, OR the enrollments read fails (e.g. the
//    Firestore rule isn't set yet), the original Period picker stays visible so
//    gameplay and posting are never broken. Those scores keep a period, no class.

(function () {
  window.getGroupSelection = function (classSelId, periodSelId) {
    var cs = document.getElementById(classSelId);
    if (cs && cs.style.display !== 'none' && cs.value) {
      var opt = cs.options[cs.selectedIndex];
      return { classId: cs.value, className: opt ? opt.textContent : '', period: '' };
    }
    var ps = document.getElementById(periodSelId);
    return { classId: '', className: '', period: (ps && ps.value) || '—' };
  };

  // The classes this signed-in student has joined (whoever the teacher is),
  // read from their own enrollments: Promise -> [{ classId, className }], sorted
  // by name. A denied or failed read rejects, so callers can fall back quietly.
  // Several scripts on one page ask for the same list (the Sail Car Lab asks twice), so one read is shared per uid for
  // the life of the page. A failed read is not kept, so the next call tries again. Each caller gets its own copy.
  var classCache = {};
  window.loadMyClasses = function (uid) {
    var key = String(uid || '');
    if (!classCache[key]) {
      classCache[key] = firebase.firestore().collection('enrollments').where('uid', '==', uid).get()
        .then(function (snap) {
          var seen = {};
          return snap.docs.map(function (d) { var x = d.data(); return { classId: x.classId, className: x.className }; })
            .filter(function (c) { if (!c.classId || seen[c.classId]) return false; seen[c.classId] = true; return true; })
            .sort(function (a, b) { return String(a.className || '').localeCompare(String(b.className || '')); });
        });
      classCache[key].catch(function () { delete classCache[key]; });
    }
    return classCache[key].then(function (list) { return list.map(function (c) { return { classId: c.classId, className: c.className }; }); });
  };

  window.setupClassPicker = function (classSelId, periodSelId) {
    if (typeof firebase === 'undefined') return;
    firebase.auth().onAuthStateChanged(function (user) {
      if (!user) return;
      var cs = document.getElementById(classSelId);
      var ps = document.getElementById(periodSelId);
      window.loadMyClasses(user.uid)
        .then(function (classes) {
          if (classes.length && cs) {
            cs.innerHTML = '';
            classes.forEach(function (c) {
              var o = document.createElement('option');
              o.value = c.classId;
              o.textContent = c.className || 'Class';
              cs.appendChild(o);
            });
            cs.style.display = '';
            if (ps) ps.style.display = 'none';
          } else {
            if (cs) cs.style.display = 'none';
            if (ps) ps.style.display = '';
          }
        })
        .catch(function (e) {
          console.warn('Could not read your classes:', e && e.code);
          if (cs) cs.style.display = 'none';
          if (ps) ps.style.display = '';
        });
    });
  };
})();
