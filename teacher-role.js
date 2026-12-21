// Who is a teacher on this site?
//   - the owner (hard-coded below), or
//   - anyone the owner added on the Classes page (a teachers/{email} record).
// Pages load this after the Firebase scripts and call TeacherRole.check(...).
// Any failed or denied read counts as "not a teacher" (students see the student view).
//
// "View as student": a teacher can turn on the student view from the name menu (nav.js). It is kept in this browser
// (localStorage "tt-view-student" = that teacher's email) until they turn it off, and only counts for that same
// account. While it is on, check() answers "student" so every page shows exactly what a student sees.
// realCheck() always gives the real answer (nav.js uses it to decide who gets the toggle).
(function () {
  var OWNER = 'ncapellini@hhh.k12.ny.us';

  if (!window.TTStudentView) {   // the same helper is in nav.js; whichever file loads first defines it
    window.TTStudentView = {
      KEY: 'tt-view-student',
      active: function (email) {
        var e = String(email || '').toLowerCase();
        try { return !!e && localStorage.getItem('tt-view-student') === e; } catch (x) { return false; }
      },
      set: function (email, on) {
        try { if (on) localStorage.setItem('tt-view-student', String(email || '').toLowerCase()); else localStorage.removeItem('tt-view-student'); } catch (x) {}
      }
    };
  }

  // Several scripts on one page ask the same question, so one teachers/{email} read is shared per email for the life
  // of the page. A failed read is not kept (the next call reads again). Each caller gets its own copy of the answer.
  var cache = {};
  function realCheck(db, user) {
    var email = String((user && user.email) || '').toLowerCase();
    if (!email) return Promise.resolve({ isOwner: false, isTeacher: false, email: '' });
    if (email === OWNER) return Promise.resolve({ isOwner: true, isTeacher: true, email: email });
    if (!cache[email]) {
      cache[email] = db.collection('teachers').doc(email).get().then(function (s) { return !!(s && s.exists); });
      cache[email].catch(function () { delete cache[email]; });
    }
    return cache[email].then(function (isTeacher) {
      return { isOwner: false, isTeacher: isTeacher, email: email };
    }, function () {
      return { isOwner: false, isTeacher: false, email: email };
    });
  }
  function check(db, user) {
    var email = String((user && user.email) || '').toLowerCase();
    if (email && window.TTStudentView.active(email)) {
      return Promise.resolve({ isOwner: false, isTeacher: false, email: email, viewingAsStudent: true });
    }
    return realCheck(db, user);
  }

  window.TeacherRole = { OWNER: OWNER, check: check, realCheck: realCheck };
})();
