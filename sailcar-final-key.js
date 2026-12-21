// The Sail Car Summary Module ANSWER KEY. Loaded ONLY by teacher pages: the "📝 Summary Module" tab of sailcar-grades.html, and
// the teacher preview on sailcar-final.html (it adds this file only after TeacherRole says the user is a teacher).
// The student pages never load it: sailcar-final.js has the questions only.
// SailFinalKey.ensure(db) copies it into Firestore, sailcar_finalkey/v1 = {ver, answers, why}, if it is not there yet.
// The rules let a teacher write that doc only with exactly this key (the same as finalScore in firestore.rules), and let
// a student read it only after their own try, while their class is closed and no other try is waiting. That is when the
// quiz page shows each right answer and why. A test checks this key against finalScore() and the approved questions.
(function () {
  'use strict';
  if (window.SailFinalKey) return;
  // answers[i] = the number of the right option of question i + 1 (0 = the first); why[i] = the reason, word for word.
  var KEY = /*KEY*/{
    "ver": 1,
    "answers": [1,3,0,2,1,3,2,0,3,1,0,2,0,2,3,1,0,1,0,0],
    "why": [
      "A force is any push or pull.",
      "The length of an arrow shows how big the force is, so a longer arrow means a bigger force.",
      "Thrust is the push from the fans' wind on the sail that moves the car forward.",
      "5 × 4 = 20, so the sail area is 20 square inches.",
      "Drag is the air pushing back on something that moves through it.",
      "A flat front slams into the air, while rounded and pointed fronts let the air slide around.",
      "Friction is rubbing that holds the car back and slows it down.",
      "A skewer spinning in a straw turns easily, so it has the least friction.",
      "Mass is how much stuff is in an object, and we measure it in grams.",
      "The balance point is the spot where the car balances on one finger.",
      "With no push, friction wins, so the forces are unbalanced and the car slows down until it stops.",
      "The fans only see the thin edge, so the sail catches almost no wind.",
      "The same push speeds up a car with less mass faster.",
      "A low sail has less turning power, so it tips the car less.",
      "Wheels that spin freely have less friction, so the car rolls farther.",
      "Balanced forces cancel out, so a still car stays still.",
      "The faster a car moves through the air, the harder the air pushes back.",
      "A heavier car presses down harder on its wheels and axles, so it has more friction.",
      "More mass means more inertia, so the object is harder to speed up and harder to stop.",
      "The balance point moves toward the heavy part of the car."
    ]
  }/*END*/;
  function same(d) {
    return !!d && d.ver === KEY.ver && JSON.stringify(d.answers) === JSON.stringify(KEY.answers) && JSON.stringify(d.why) === JSON.stringify(KEY.why);
  }
  // make sure sailcar_finalkey/v1 holds this key (does nothing if it already does). Resolves true or false; never throws.
  function ensure(db) {
    var ref = db.collection('sailcar_finalkey').doc('v1');
    return ref.get().then(function (d) {
      if (d.exists && same(d.data())) return true;
      return ref.set({ ver: KEY.ver, answers: KEY.answers.slice(), why: KEY.why.slice() }).then(function () { return true; });
    }).catch(function (err) {
      try { console.warn('Summary Module key: not saved (' + (err && err.code === 'permission-denied' ? 'refused' : ((err && err.code) || err)) + ').'); } catch (e) {}
      return false;
    });
  }
  window.SailFinalKey = { ver: KEY.ver, answers: KEY.answers.slice(), why: KEY.why.slice(), ensure: ensure };
})();
