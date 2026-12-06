// Sail Car Final Quiz, the student side: the "🏁 Final Quiz" card on the Sail Car Lab hub (window.SailFinal.hubCard, called
// by sailcar-core.js) and the quiz itself on sailcar-final.html (window.SailFinal.startPage).
//
// 20 questions on one page, in 3 parts (multiple choice, scenarios, true or false). ONE try: the teacher opens the quiz
// for a class (sailcar_finalopen/{classId}) and can give one student another try (allowRetake on the student's result).
// The result is sailcar_final/{uid} = {uid, classId, answers: [20 option numbers], score, total, tries, takenAt,
// firstScore, firstAt, ver}. The database works the score out again from the answers (finalScore() in firestore.rules,
// the same answer key as QUIZ below; a test checks they agree), so a made-up score is refused.
// Tech Bucks: 1 for each right answer of the FIRST try (techbucks key 'sailfinal', amount = firstScore). Another try
// never pays again.
// Picks are kept on this device while the student works (localStorage 'sailcar-final-<uid>'), so a reload or the Back
// button keeps them (the same idea as the module quiz drafts in sailcar-core.js).
// Old rules (not published yet): every read is refused, so the card and the page say "not ready yet". Nothing is saved.
(function () {
  'use strict';
  if (window.SailFinal) return;

  // The questions, word for word as the teacher approved them. answer = the number of the right option (0 = the first).
  var QUIZ = { ver: 1, title: 'Sail Car Final Quiz', questions: [
    {"n": 1, "type": "mc", "module": 1, "q": "What is a force?", "options": ["How fast something moves", "A push or a pull", "How heavy something is", "How big something is"], "answer": 1, "why": "A force is any push or pull."},
    {"n": 2, "type": "mc", "module": 1, "q": "In the lab's force pictures, what does a longer arrow show?", "options": ["A faster car", "A heavier car", "How long the push lasts", "A bigger force"], "answer": 3, "why": "The length of an arrow shows how big the force is, so a longer arrow means a bigger force."},
    {"n": 3, "type": "mc", "module": 2, "q": "On a sail car, what is thrust?", "options": ["The wind's push on the sail", "The rubbing at the wheels", "Air pushing back on the car", "Gravity pulling the car down"], "answer": 0, "why": "Thrust is the push from the fans' wind on the sail that moves the car forward."},
    {"n": 4, "type": "mc", "module": 2, "q": "Sail area is width × height. A sail is 5 inches wide and 4 inches tall. What is its sail area?", "options": ["9 square inches", "18 square inches", "20 square inches", "1 square inch"], "answer": 2, "why": "5 × 4 = 20, so the sail area is 20 square inches."},
    {"n": 5, "type": "mc", "module": 3, "q": "What is drag?", "options": ["The fans pushing the car ahead", "Air pushing back on a moving car", "Wheels rubbing on the axles", "Gravity pulling the car down to the floor"], "answer": 1, "why": "Drag is the air pushing back on something that moves through it."},
    {"n": 6, "type": "mc", "module": 3, "q": "The fans are off. Three car bodies are the same size and roll at the same speed. Which front has the most drag?", "options": ["A rounded front", "A pointed front", "They all have the same drag", "A flat box front"], "answer": 3, "why": "A flat front slams into the air, while rounded and pointed fronts let the air slide around."},
    {"n": 7, "type": "mc", "module": 4, "q": "What does friction do to a rolling car?", "options": ["It makes the car go faster", "It pulls the car down to the floor", "It slows the car down", "It makes the sail catch more wind"], "answer": 2, "why": "Friction is rubbing that holds the car back and slows it down."},
    {"n": 8, "type": "mc", "module": 4, "q": "Which axle lets the wheels spin most easily?", "options": ["A skewer spinning inside a straw", "A skewer in a tight cardstock hole", "A skewer glued down to the car", "A skewer with wheels rubbing the car"], "answer": 0, "why": "A skewer spinning in a straw turns easily, so it has the least friction."},
    {"n": 9, "type": "mc", "module": 5, "q": "What is mass?", "options": ["How fast an object moves", "How much space the object takes up", "How hard the wind pushes it", "How much stuff is in an object"], "answer": 3, "why": "Mass is how much stuff is in an object, and we measure it in grams."},
    {"n": 10, "type": "mc", "module": 6, "q": "What is a car's balance point?", "options": ["Where the wind hits the sail", "Where it balances on a finger", "The spot at the very top of the mast", "The front end of the car"], "answer": 1, "why": "The balance point is the spot where the car balances on one finger."},
    {"n": 11, "type": "scenario", "module": 1, "scenario": "Your car is rolling down the hall. Then the fans turn off, so there is no push from the wind. Friction still pushes back at the wheels.", "q": "What does your car do next?", "options": ["It slows down, then stops", "It speeds up", "It keeps the same speed", "It rolls back toward the fans"], "answer": 0, "why": "With no push, friction wins, so the forces are unbalanced and the car slows down until it stops."},
    {"n": 12, "type": "scenario", "module": 2, "scenario": "Your car sits at the start line with the fans on. Its sail faces the fans straight on. Then you turn the sail so only its thin edge points at the fans.", "q": "How much push does the sail get now?", "options": ["More push than before", "The same push as before", "Almost no push", "It pulls the car toward the fans"], "answer": 2, "why": "The fans only see the thin edge, so the sail catches almost no wind."},
    {"n": 13, "type": "scenario", "module": 5, "scenario": "You and a friend build cars with the same sail. Your car has a mass of 50 grams. Your friend's car has a mass of 100 grams. The fans give both cars the same push.", "q": "Which car speeds up faster?", "options": ["Your 50 gram car", "Your friend's 100 gram car", "Both speed up the same", "Neither car moves"], "answer": 0, "why": "The same push speeds up a car with less mass faster."},
    {"n": 14, "type": "scenario", "module": 6, "scenario": "The fans turn on. Your car's back wheels lift off the floor, and the car starts to tip forward onto its nose.", "q": "Which change will help keep your car on its wheels?", "options": ["Make the sail bigger", "Use a taller mast", "Put the sail low", "Make the fans blow harder"], "answer": 2, "why": "A low sail has less turning power, so it tips the car less."},
    {"n": 15, "type": "scenario", "module": 4, "scenario": "Your car's wheels rub on the car when they turn. You fix them so they spin freely. The sail, the fans, and the car's mass stay the same.", "q": "How far does your car roll now?", "options": ["Less far than before", "The same as before", "It will not roll at all", "Farther than before"], "answer": 3, "why": "Wheels that spin freely have less friction, so the car rolls farther."},
    {"n": 16, "type": "tf", "module": 1, "q": "If the forces on a still car are balanced, the car starts to roll.", "options": ["True", "False"], "answer": 1, "why": "Balanced forces cancel out, so a still car stays still."},
    {"n": 17, "type": "tf", "module": 3, "q": "The fans are off. The faster your car rolls, the more drag it has.", "options": ["True", "False"], "answer": 0, "why": "The faster a car moves through the air, the harder the air pushes back."},
    {"n": 18, "type": "tf", "module": 4, "q": "Taping coins on your car gives it less friction.", "options": ["True", "False"], "answer": 1, "why": "A heavier car presses down harder on its wheels and axles, so it has more friction."},
    {"n": 19, "type": "tf", "module": 5, "q": "An object with more mass has more inertia.", "options": ["True", "False"], "answer": 0, "why": "More mass means more inertia, so the object is harder to speed up and harder to stop."},
    {"n": 20, "type": "tf", "module": 6, "q": "You tape coins to the back of your car. The balance point moves toward the back.", "options": ["True", "False"], "answer": 0, "why": "The balance point moves toward the heavy part of the car."}
  ] };
  var QS = QUIZ.questions, TOTAL = QS.length;
  var KEY = QS.map(function (q) { return q.answer; });
  var PARTS = [
    { title: 'Part 1: Multiple choice', help: 'Pick the best answer.', type: 'mc' },
    { title: 'Part 2: Scenarios', help: 'Read the story first. Then pick the best answer.', type: 'scenario' },
    { title: 'Part 3: True or false', help: 'Is it true or false?', type: 'tf' }
  ];
  var LETTERS = ['A', 'B', 'C', 'D'];
  var DRAFT_MAX_AGE = 7 * 24 * 3600 * 1000;

  function scoreOf(answers) {
    var n = 0;
    for (var i = 0; i < TOTAL; i++) if (answers && answers[i] === KEY[i]) n++;
    return n;
  }
  // a fingerprint of the questions: a saved draft is thrown away if the questions ever change
  var QHASH = (function () {
    var str = JSON.stringify(QS.map(function (q) { return [q.q, q.scenario || '', q.options, q.answer]; })), x = 5381;
    for (var k = 0; k < str.length; k++) x = ((x * 33) ^ str.charCodeAt(k)) >>> 0;
    return x.toString(36);
  })();

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'text') e.textContent = v;
      else if (k === 'class') e.className = v;
      else if (k === 'onclick') e.addEventListener('click', v);
      else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function fs() { return firebase.firestore(); }
  function ts() { return firebase.firestore.FieldValue.serverTimestamp(); }
  function dateText(t) {
    try { var d = t && t.toDate ? t.toDate() : null; return d ? d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : ''; } catch (e) { return ''; }
  }
  function withTimeout(p, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject({ code: 'timeout' }); }, ms);
      p.then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
    });
  }

  // ── where this student stands ──
  // Resolves { state, result, classId } with state one of:
  //   'notready' (the rules are not published yet), 'error' (could not reach the database), 'noclass',
  //   'closed' (no class of theirs is open), 'open' (classId: the open class), 'taken' (result: their result),
  //   'retake' (the teacher gave another try and the class is open), 'retakeWait' (another try, but the class is closed).
  function loadStatus(user) {
    var db = fs();
    var res = db.collection('sailcar_final').doc(user.uid).get();
    var cls = typeof window.loadMyClasses === 'function' ? window.loadMyClasses(user.uid) : Promise.resolve([]);
    return Promise.all([res, cls]).then(function (r) {
      var result = r[0].exists ? r[0].data() : null, classes = r[1] || [];
      return Promise.all(classes.map(function (c) {
        return db.collection('sailcar_finalopen').doc(String(c.classId)).get().then(function (d) {
          return { id: String(c.classId), open: !!(d.exists && d.data().open === true) };
        });
      })).then(function (opens) {
        var isOpen = function (id) { return opens.some(function (o) { return o.id === id && o.open; }); };
        if (result && result.allowRetake === true) return { state: isOpen(result.classId) ? 'retake' : 'retakeWait', result: result, classId: result.classId };
        if (result) return { state: 'taken', result: result, classId: result.classId };
        if (!classes.length) return { state: 'noclass' };
        var first = opens.filter(function (o) { return o.open; })[0];
        return first ? { state: 'open', classId: first.id } : { state: 'closed' };
      });
    }).catch(function (err) {
      var denied = err && err.code === 'permission-denied';
      try { console.warn('Final quiz: ' + (denied ? 'not ready yet (the new rules are not published).' : 'could not load (' + ((err && err.code) || err) + ').')); } catch (e) {}
      return { state: denied ? 'notready' : 'error' };
    });
  }

  // Tech Bucks for the first try (does nothing for a score of 0, for a teacher, or if the award is already in the ledger)
  function claimBucks(st) {
    var r = st && st.result, n = r && r.firstScore;
    if (!(n >= 1 && n <= TOTAL) || !window.TechBucks || typeof window.TechBucks.award !== 'function') return;
    try { window.TechBucks.award('sailfinal', 'Sail Car Final Quiz: ' + n + ' of ' + TOTAL, { amount: n, classId: r.classId }); } catch (e) {}
  }

  // ── the card on the Sail Car Lab hub ──
  var hub = { st: null, loading: false, el: null };
  function hubLoad(user) {
    hub.loading = true;
    loadStatus(user).then(function (st) { hub.st = st; hub.loading = false; paint(); claimBucks(st); });
  }
  function paint() {
    var card = hub.el;
    if (!card) return;
    var teacher = !!(window.SailLab && window.SailLab.isTeacher && window.SailLab.isTeacher());
    var st = teacher ? { state: 'teacher' } : hub.st || { state: 'loading' }, r = st.result;
    var lockedStates = { loading: 1, notready: 1, noclass: 1, closed: 1 };
    var status = {
      teacher: 'Preview the quiz',
      loading: 'Checking…',
      notready: 'Not ready yet',
      error: 'Could not check. Tap to try again.',
      noclass: 'Join a class first',
      closed: 'Your teacher will open the final quiz.',
      open: 'Open now! Tap to start',
      taken: r ? 'Your score: ' + r.score + ' of ' + TOTAL : '',
      retakeWait: r ? 'Your score: ' + r.score + ' of ' + TOTAL : '',
      retake: 'Your teacher gave you another try'
    }[st.state] || '';
    var locked = !!lockedStates[st.state];
    card.className = 'sl-card sl-final-card' + (locked ? ' locked' : '') + (st.state === 'taken' || st.state === 'retakeWait' ? ' passed' : '');
    card.disabled = locked;
    card.setAttribute('data-state', st.state);
    card.setAttribute('aria-label', 'Final Quiz: ' + status);
    card.textContent = '';
    card.appendChild(el('div', { class: 'sl-card-num', text: 'FINAL QUIZ' }));
    card.appendChild(el('div', { class: 'sl-card-icon', text: st.state === 'closed' ? '🔒' : '🏁' }));
    card.appendChild(el('div', { class: 'sl-card-title', text: 'Final Quiz' }));
    card.appendChild(el('div', { class: 'sl-card-blurb', text: '20 questions about all 6 modules.' }));
    card.appendChild(el('div', { class: 'sl-card-status sl-final-status', text: status }));
    if (teacher) card.appendChild(el('div', { class: 'sl-card-teacher', text: 'Open or close it on the Sail Car Teacher page' }));
  }
  function hubCard() {
    var card = el('button', { type: 'button', class: 'sl-card sl-final-card' });
    card.addEventListener('click', function () {
      var st = hub.st;
      if (st && st.state === 'error') { var u = firebase.auth().currentUser; hub.st = null; paint(); if (u) hubLoad(u); return; }
      location.href = 'sailcar-final.html';
    });
    hub.el = card;
    var teacher = !!(window.SailLab && window.SailLab.isTeacher && window.SailLab.isTeacher());
    var user = typeof firebase !== 'undefined' && firebase.auth ? firebase.auth().currentUser : null;
    if (!teacher && user && !hub.st && !hub.loading) hubLoad(user);
    paint();
    return card;
  }

  // ── the draft (this device) ──
  function draftKey(uid) { return 'sailcar-final-' + uid; }
  function readDraft(uid, tryNo) {
    try {
      var d = JSON.parse(localStorage.getItem(draftKey(uid)) || 'null');
      if (d && d.v === 1 && d.h === QHASH && d.n === tryNo && typeof d.t === 'number' && Date.now() - d.t < DRAFT_MAX_AGE && Date.now() - d.t > -60000
          && Array.isArray(d.p) && d.p.length === TOTAL
          && d.p.every(function (x, i) { return x === null || (x === Math.floor(x) && x >= 0 && x < QS[i].options.length); })) return d.p.slice();
    } catch (e) {}
    return null;
  }
  function saveDraft(uid, tryNo, picks) { try { localStorage.setItem(draftKey(uid), JSON.stringify({ v: 1, t: Date.now(), h: QHASH, n: tryNo, p: picks })); } catch (e) {} }
  function clearDraft(uid) { try { localStorage.removeItem(draftKey(uid)); } catch (e) {} }

  function toast(text) {
    try {
      var old = document.getElementById('fq-toast'); if (old) old.remove();
      var t = el('div', { id: 'fq-toast', class: 'fq-toast', role: 'status', 'aria-live': 'polite', text: text });
      document.body.appendChild(t);
      setTimeout(function () { try { t.remove(); } catch (e) {} }, 5000);
    } catch (e) {}
  }

  // ── the quiz page (sailcar-final.html) ──
  // one question: number, the story (scenario), the question, and big tap-to-pick options (real radio buttons)
  function questionEl(q, i, picked, onPick, disabled) {
    var box = el('div', { class: 'fq-q', id: 'fq-q' + q.n, role: 'radiogroup', 'aria-labelledby': 'fq-t' + q.n });
    box.appendChild(el('div', { class: 'fq-num', text: 'Question ' + q.n }));
    if (q.scenario) box.appendChild(el('p', { class: 'fq-scen' }, [el('b', { text: 'Story: ' }), q.scenario]));
    box.appendChild(el('p', { class: 'fq-text', id: 'fq-t' + q.n, text: q.q }));
    var opts = el('div', { class: 'fq-opts' + (q.type === 'tf' ? ' fq-tf' : '') });
    q.options.forEach(function (o, k) {
      var id = 'fq-' + q.n + '-' + k;
      var input = el('input', { type: 'radio', name: 'fq-' + q.n, id: id, value: String(k), disabled: !!disabled });
      if (picked === k) input.checked = true;
      input.addEventListener('change', function () { if (input.checked) onPick(i, k); });
      opts.appendChild(el('label', { class: 'fq-opt', for: id }, [input, el('span', { class: 'fq-letter', 'aria-hidden': 'true', text: q.type === 'tf' ? '' : LETTERS[k] }), el('span', { class: 'fq-otext', text: o })]));
    });
    box.appendChild(opts);
    return box;
  }

  function startPage(root, user, role) {
    var page = { root: root, user: user, teacher: !!(role && role.isTeacher) };
    if (page.teacher) { renderPreview(page); return; }
    root.textContent = '';
    root.appendChild(el('div', { class: 'fq-state', role: 'status', text: 'Loading the final quiz…' }));
    loadStatus(user).then(function (st) { show(page, st); });
  }
  function reload(page) {
    page.root.textContent = '';
    page.root.appendChild(el('div', { class: 'fq-state', role: 'status', text: 'Loading…' }));
    loadStatus(page.user).then(function (st) { show(page, st); });
  }
  function backLink() { return el('a', { class: 'fq-btn', href: 'sail-car-lab.html', text: '← Back to the Sail Car Lab' }); }
  function stateBox(page, kind, title, text, again) {
    var b = el('div', { class: 'fq-state' + (kind ? ' ' + kind : ''), role: 'status' }, [el('p', { class: 'fq-state-title', text: title })]);
    if (text) b.appendChild(el('p', { text: text }));
    var row = el('div', { class: 'fq-row' });
    if (again) row.appendChild(el('button', { type: 'button', class: 'fq-btn fq-go', text: '↻ Try again', onclick: function () { reload(page); } }));
    row.appendChild(backLink());
    b.appendChild(row);
    return b;
  }
  function show(page, st) {
    var root = page.root;
    page.st = st;
    root.textContent = '';
    if (st.state === 'notready') root.appendChild(stateBox(page, 'bad', 'The final quiz is not ready yet.', 'Ask your teacher. Nothing is lost.'));
    else if (st.state === 'error') root.appendChild(stateBox(page, 'bad', 'We could not load the quiz.', 'Check the Wi-Fi. Then try again.', true));
    else if (st.state === 'noclass') root.appendChild(stateBox(page, '', '🔒 Join a class first.', 'Your teacher will open the final quiz for your class.'));
    else if (st.state === 'closed') root.appendChild(stateBox(page, '', '🔒 Your teacher will open the final quiz.', 'Come back when your teacher says so.'));
    else if (st.state === 'open') renderForm(page, 1);
    else if (st.state === 'retake') {
      var tryNo = (st.result.tries || 1) + 1, d = readDraft(page.user.uid, tryNo);
      if (d && d.some(function (x) { return x !== null; })) { renderForm(page, tryNo); return; }   // already started again
      var box = el('div', { class: 'fq-state good', role: 'status' }, [
        el('p', { class: 'fq-state-title', text: 'Your teacher gave you another try.' }),
        el('p', { text: 'Your last score was ' + st.result.score + ' of ' + TOTAL + '. You get one more try. Your new score takes its place.' })]);
      var row = el('div', { class: 'fq-row' });
      row.appendChild(el('button', { type: 'button', class: 'fq-btn fq-go', id: 'fq-again', text: 'Start again', onclick: function () { renderForm(page, tryNo); } }));
      row.appendChild(backLink());
      box.appendChild(row);
      root.appendChild(box);
    } else renderResults(page, st.result, false);
    if (st.result) claimBucks(st);
  }

  // the 20 questions, the "12 of 20 answered" bar and Submit
  function renderForm(page, tryNo) {
    var root = page.root, uid = page.user.uid, st = page.st;
    var saved = readDraft(uid, tryNo), picks = saved || QS.map(function () { return null; });
    root.textContent = '';
    root.appendChild(el('div', { class: 'fq-intro' }, [
      el('p', { class: 'fq-intro-big', text: tryNo > 1 ? 'Your new try: 20 questions.' : '20 questions. You get one try.' }),
      el('p', { text: 'Take your time. Your answers are saved on this device as you go. When all 20 are answered, press Submit.' })]));
    var count = el('span', { class: 'fq-count', id: 'fq-count', 'aria-live': 'polite' });
    var next = el('button', { type: 'button', class: 'fq-link', id: 'fq-next', text: 'Go to the next one' });
    var submit = el('button', { type: 'button', class: 'fq-btn fq-go', id: 'fq-submit', text: 'Submit' });
    var msg = el('p', { class: 'fq-msg', id: 'fq-msg', role: 'alert' });
    function firstOpen() { for (var i = 0; i < TOTAL; i++) if (picks[i] === null) return i; return -1; }
    function update() {
      var n = picks.filter(function (x) { return x !== null; }).length;
      count.textContent = n + ' of ' + TOTAL + ' answered';
      submit.disabled = n < TOTAL || page.sending;
      next.hidden = n >= TOTAL;
    }
    function onPick(i, k) {
      picks[i] = k; saveDraft(uid, tryNo, picks); msg.textContent = '';
      var box = document.getElementById('fq-q' + QS[i].n); if (box) box.classList.add('done');
      update();
    }
    PARTS.forEach(function (part) {
      var sec = el('section', { class: 'fq-part', 'aria-labelledby': 'fq-h-' + part.type });
      sec.appendChild(el('h2', { class: 'fq-part-title', id: 'fq-h-' + part.type, text: part.title }));
      sec.appendChild(el('p', { class: 'fq-part-help', text: part.help }));
      QS.forEach(function (q, i) {
        if (q.type !== part.type) return;
        var qe = questionEl(q, i, picks[i], onPick, false);
        if (picks[i] !== null) qe.classList.add('done');
        sec.appendChild(qe);
      });
      root.appendChild(sec);
    });
    next.addEventListener('click', function () {
      var i = firstOpen(); if (i < 0) return;
      var box = document.getElementById('fq-q' + QS[i].n);
      if (box) { box.scrollIntoView({ behavior: 'smooth', block: 'center' }); var inp = box.querySelector('input'); if (inp) setTimeout(function () { try { inp.focus({ preventScroll: true }); } catch (e) {} }, 300); }
    });
    var bar = el('div', { class: 'fq-bar' }, [el('div', { class: 'fq-bar-left' }, [count, next]), submit]);
    root.appendChild(msg);
    root.appendChild(bar);
    update();
    if (saved && saved.some(function (x) { return x !== null; })) toast('Welcome back. Your answers are saved.');
    submit.addEventListener('click', function () {
      if (firstOpen() >= 0 || page.sending) return;
      if (!window.confirm('You get one try. Ready?')) return;
      page.sending = true; update();
      submit.textContent = 'Sending…'; msg.textContent = '';
      var answers = picks.slice(), sc = scoreOf(answers), ref = fs().collection('sailcar_final').doc(uid);
      var w = tryNo > 1
        ? ref.update({ answers: answers, score: sc, takenAt: ts(), tries: tryNo, allowRetake: false })
        : ref.set({ uid: uid, classId: st.classId, answers: answers, score: sc, total: TOTAL, tries: 1, takenAt: ts(), firstScore: sc, firstAt: ts(), ver: QUIZ.ver });
      withTimeout(w, 15000).then(function () {
        clearDraft(uid);
        return fs().collection('sailcar_final').doc(uid).get().then(function (d) { return d.exists ? d.data() : null; }, function () { return null; });
      }).then(function (r) {
        page.sending = false;
        var result = r || { answers: answers, score: sc, total: TOTAL, tries: tryNo, firstScore: tryNo > 1 && st.result ? st.result.firstScore : sc, classId: st.classId };
        page.st = { state: 'taken', result: result, classId: result.classId };
        renderResults(page, result, true);
        claimBucks(page.st);
        window.scrollTo(0, 0);
      }, function (err) {
        page.sending = false; submit.textContent = 'Submit';
        try { console.warn('Final quiz: not sent (' + (err && err.code === 'permission-denied' ? 'refused' : ((err && err.code) || err)) + ')'); } catch (e) {}
        // what happened? (closed meanwhile, already taken in another tab, or the Wi-Fi)
        loadStatus(page.user).then(function (now) {
          if (now.state === 'taken' || now.state === 'retakeWait' || (now.state === 'retake' && tryNo === 1)) { clearDraft(uid); show(page, now); return; }
          if (now.state === 'closed' || now.state === 'noclass' || (tryNo > 1 && now.state !== 'retake')) msg.textContent = 'Your teacher closed the quiz. Your answers are saved on this device. Ask your teacher.';
          else msg.textContent = 'We could not send it. Check the Wi-Fi. Then press Submit again.';
          update();
        });
      });
    });
  }

  // the score, the Tech Bucks, and every question with the right answer and why
  function renderResults(page, r, justNow) {
    var root = page.root;
    root.textContent = '';
    var answers = Array.isArray(r.answers) ? r.answers : [];
    var top = el('div', { class: 'fq-result', role: 'status' });
    if (page.teacher) {
      top.appendChild(el('p', { class: 'fq-score', text: 'The answers' }));
      top.appendChild(el('div', { class: 'fq-row' }, [el('button', { type: 'button', class: 'fq-btn', text: 'Back to the preview', onclick: function () { renderPreview(page); } })]));
      root.appendChild(top);
    } else {
    top.appendChild(el('p', { class: 'fq-score' }, ['Your score: ', el('b', { id: 'fq-score', text: r.score + ' of ' + TOTAL })]));
    var first = !(r.tries > 1);
    if (r.firstScore >= 1) top.appendChild(el('p', { class: 'fq-bucks', id: 'fq-bucks', text: first ? '🪙 +' + r.firstScore + ' Tech Bucks' : '🪙 Tech Bucks come from your first try only (+' + r.firstScore + ').' }));
    var when = dateText(r.takenAt);
    top.appendChild(el('p', { class: 'fq-sub', text: (r.tries > 1 ? 'Try ' + r.tries : 'Your one try') + (when ? ' · ' + when : '') + (justNow ? ' · Sent to your teacher ✓' : '') }));
    if (page.st && page.st.state === 'retakeWait') top.appendChild(el('p', { class: 'fq-note', text: 'Your teacher gave you another try. It starts when your teacher opens the quiz.' }));
    var row = el('div', { class: 'fq-row' }); row.appendChild(backLink()); top.appendChild(row);
    root.appendChild(top);
    }
    root.appendChild(el('h2', { class: 'fq-part-title', text: 'Look at each question' }));
    QS.forEach(function (q, i) {
      var a = answers[i], right = a === q.answer;
      var box = el('div', { class: 'fq-q fq-review ' + (right ? 'right' : 'wrong'), id: 'fq-r' + q.n });
      box.appendChild(el('div', { class: 'fq-num', text: 'Question ' + q.n + (page.teacher ? '' : right ? ' ✓ Right' : ' ✗ Not right') }));
      if (q.scenario) box.appendChild(el('p', { class: 'fq-scen' }, [el('b', { text: 'Story: ' }), q.scenario]));
      box.appendChild(el('p', { class: 'fq-text', text: q.q }));
      box.appendChild(el('p', { class: 'fq-line' }, [el('b', { text: page.teacher ? 'Answer: ' : 'Your answer: ' }), a != null && q.options[a] != null ? q.options[a] : '(none)']));
      if (!right) box.appendChild(el('p', { class: 'fq-line fq-right' }, [el('b', { text: 'Right answer: ' }), q.options[q.answer]]));
      box.appendChild(el('p', { class: 'fq-why' }, [el('b', { text: 'Why: ' }), q.why]));
      root.appendChild(box);
    });
    root.appendChild(el('div', { class: 'fq-row' }, [backLink()]));
  }

  // a teacher sees the quiz as students do (Submit is off), and can show every answer
  function renderPreview(page) {
    var root = page.root;
    root.textContent = '';
    root.appendChild(el('div', { class: 'fq-state good' }, [
      el('p', { class: 'fq-state-title', text: 'Teacher preview' }),
      el('p', { text: 'This is what students see. Teachers cannot submit. Open or close the quiz, see the scores and give another try on the Sail Car Teacher page.' }),
      el('div', { class: 'fq-row' }, [
        el('a', { class: 'fq-btn fq-go', href: 'sailcar-grades.html#final', text: '📝 Final quiz tab →' }),
        el('button', { type: 'button', class: 'fq-btn', id: 'fq-show', text: 'Show the answers', onclick: function () { renderResults(page, { answers: KEY.slice(), score: TOTAL, tries: 1, firstScore: 0 }, false); window.scrollTo(0, 0); } })])]));
    PARTS.forEach(function (part) {
      var sec = el('section', { class: 'fq-part' });
      sec.appendChild(el('h2', { class: 'fq-part-title', text: part.title }));
      sec.appendChild(el('p', { class: 'fq-part-help', text: part.help }));
      QS.forEach(function (q, i) { if (q.type === part.type) sec.appendChild(questionEl(q, i, null, function () {}, false)); });
      root.appendChild(sec);
    });
    root.appendChild(el('div', { class: 'fq-bar' }, [el('span', { class: 'fq-count', text: 'Preview only' }), el('button', { type: 'button', class: 'fq-btn fq-go', disabled: true, text: 'Submit' })]));
  }

  window.SailFinal = { QUIZ: QUIZ, KEY: KEY, TOTAL: TOTAL, scoreOf: scoreOf, hubCard: hubCard, startPage: startPage, loadStatus: loadStatus };
})();
