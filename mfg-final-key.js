// The Manufacturing Final Quiz ANSWER KEY. Loaded ONLY by teacher pages: the "📝 Final quiz" tab of mfg-teacher.html, and
// the teacher preview on mfg-final.html (it adds this file only after TeacherRole says the user is a teacher).
// The student pages never load it: mfg-final.js has the questions only.
// SailFinalKey.ensure(db) copies it into Firestore, mfg_finalkey/v1 = {ver, answers, why}, if it is not there yet.
// The rules let a teacher write that doc only with exactly this key (the same as finalScore in firestore.rules), and let
// a student read it only after their own try, while their class is closed and no other try is waiting. That is when the
// quiz page shows each right answer and why. A test checks this key against finalScore() and the approved questions.
(function () {
  'use strict';
  if (window.SailFinalKey) return;
  // answers[i] = the number of the right option of question i + 1 (0 = the first); why[i] = the reason, word for word.
  var KEY = /*KEY*/{
    "ver": 1,
    "answers": [
      1,
      2,
      2,
      1,
      3,
      2,
      1,
      0,
      2,
      3,
      2,
      1,
      3,
      0,
      2,
      0,
      0,
      1,
      0,
      1
    ],
    "why": [
      "Stand 4 feet away when someone uses a power tool. It is Mr. Cap’s favorite rule!",
      "Carry sharp tools with the blade pointing down. The other three can hurt someone.",
      "A tree is found in nature, so it is a raw material. Lumber and steel are industrial materials.",
      "Manufacturing changes materials into products people use.",
      "Cutting logs into lumber turns a raw material into an industrial material. That is a primary process.",
      "Gluing joins parts together. That is combining.",
      "A set number of products for one customer is job-lot production.",
      "A prototype is a full-size working model. You test it and fix problems first.",
      "One inch has 16 sixteenths.",
      "A tolerance tells how close to the plan is close enough.",
      "Measure twice, cut once. If the numbers do not match, measure again.",
      "4 1/2 in is more than 1/16 in too long. Trim it to 4 in.",
      "Each station does one job, and the product moves on. That is an assembly line.",
      "Bending changes the shape without cutting. That is forming.",
      "Tell Mr. Cap right away when you get hurt, even a little.",
      "Lumber is made from trees and used to make products, so it is an industrial material.",
      "The fixture holds each part in the same place, so every hole lines up.",
      "Sand with the grain. Sanding across the grain leaves scratches.",
      "Interchangeable parts are made the same, so any one fits any product.",
      "Never talk to someone who is using a machine. Wait until they are done."
    ]
  }/*END*/;
  function same(d) {
    return !!d && d.ver === KEY.ver && JSON.stringify(d.answers) === JSON.stringify(KEY.answers) && JSON.stringify(d.why) === JSON.stringify(KEY.why);
  }
  // make sure mfg_finalkey/v1 holds this key (does nothing if it already does). Resolves true or false; never throws.
  function ensure(db) {
    var ref = db.collection('mfg_finalkey').doc('v1');
    return ref.get().then(function (d) {
      if (d.exists && same(d.data())) return true;
      return ref.set({ ver: KEY.ver, answers: KEY.answers.slice(), why: KEY.why.slice() }).then(function () { return true; });
    }).catch(function (err) {
      try { console.warn('Final quiz key: not saved (' + (err && err.code === 'permission-denied' ? 'refused' : ((err && err.code) || err)) + ').'); } catch (e) {}
      return false;
    });
  }
  window.SailFinalKey = { ver: KEY.ver, answers: KEY.answers.slice(), why: KEY.why.slice(), ensure: ensure };
})();
