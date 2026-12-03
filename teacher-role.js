// Who is a teacher on this site?
//   - the owner (hard-coded below), or
//   - anyone the owner added on the Classes page (a teachers/{email} record).
// Pages load this after the Firebase scripts and call TeacherRole.check(...).
// Any failed or denied read counts as "not a teacher" (students see the student view).
(function () {
  var OWNER = 'ncapellini@hhh.k12.ny.us';

  // Several scripts on one page ask the same question, so one teachers/{email} read is shared per email for the life
  // of the page. A failed read is not kept (the next call reads again). Each caller gets its own copy of the answer.
  var cache = {};
  function check(db, user) {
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

  window.TeacherRole = { OWNER: OWNER, check: check };
})();
