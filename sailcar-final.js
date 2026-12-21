// Sail Car Summary Module, the student side: the "🏁 Summary Module" card on the Sail Car Lab hub (window.SailFinal.hubCard, called
// by sailcar-core.js) and the quiz itself on sailcar-final.html (window.SailFinal.startPage).
//
// 20 questions on one page, in 3 parts (multiple choice, scenarios, true or false). ONE try: the teacher opens the quiz
// for a class (sailcar_finalopen/{classId}) and can give one student another try (allowRetake on the student's result).
// The result is sailcar_final/{uid} = {uid, classId, answers: [20 option numbers], score, total, tries, takenAt,
// firstScore, firstAt, ver}. The database works the score out again from the answers (finalScore() in firestore.rules),
// so a made-up score is refused. THIS PAGE HAS NO ANSWER KEY (so a student cannot read it in the page's code): to learn
// the score it sends the try once for each possible score and the rules keep only the true one (sendTry below).
// The right answers and the reasons are in sailcar_finalkey/v1 (written by a teacher page from sailcar-final-key.js).
// A student can read that doc only after their try, once the teacher has closed their class and no other try waits,
// so the review after a try shows the right answers only then. Until then it shows the score only.
// Tech Bucks: 1 for each right answer of the FIRST try (techbucks key 'sailfinal', amount = firstScore). Another try
// never pays again.
// Picks are kept on this device while the student works (localStorage 'sailcar-final-<uid>'), so a reload or the Back
// button keeps them (the same idea as the module quiz drafts in sailcar-core.js).
// Old rules (not published yet): every read is refused, so the card and the page say "not ready yet". Nothing is saved.
(function () {
  'use strict';
  if (window.SailFinal) return;

  // The questions, word for word as the teacher approved them (the right answers are NOT here: see sailcar-final-key.js).
  var QUIZ = { ver: 1, title: 'Sail Car Summary Module', questions: [
    {"n": 1, "type": "mc", "module": 1, "q": "What is a force?", "options": ["How fast something moves", "A push or a pull", "How heavy something is", "How big something is"]},
    {"n": 2, "type": "mc", "module": 1, "q": "In the lab's force pictures, what does a longer arrow show?", "options": ["A faster car", "A heavier car", "How long the push lasts", "A bigger force"]},
    {"n": 3, "type": "mc", "module": 2, "q": "On a sail car, what is thrust?", "options": ["The wind's push on the sail", "The rubbing at the wheels", "Air pushing back on the car", "Gravity pulling the car down"]},
    {"n": 4, "type": "mc", "module": 2, "q": "Sail area is width × height. A sail is 5 inches wide and 4 inches tall. What is its sail area?", "options": ["9 square inches", "18 square inches", "20 square inches", "1 square inch"]},
    {"n": 5, "type": "mc", "module": 3, "q": "What is drag?", "options": ["The fans pushing the car ahead", "Air pushing back on a moving car", "Wheels rubbing on the axles", "Gravity pulling the car down to the floor"]},
    {"n": 6, "type": "mc", "module": 3, "q": "The fans are off. Three car bodies are the same size and roll at the same speed. Which front has the most drag?", "options": ["A rounded front", "A pointed front", "They all have the same drag", "A flat box front"]},
    {"n": 7, "type": "mc", "module": 4, "q": "What does friction do to a rolling car?", "options": ["It makes the car go faster", "It pulls the car down to the floor", "It slows the car down", "It makes the sail catch more wind"]},
    {"n": 8, "type": "mc", "module": 4, "q": "Which axle lets the wheels spin most easily?", "options": ["A skewer spinning inside a straw", "A skewer in a tight cardstock hole", "A skewer glued down to the car", "A skewer with wheels rubbing the car"]},
    {"n": 9, "type": "mc", "module": 5, "q": "What is mass?", "options": ["How fast an object moves", "How much space the object takes up", "How hard the wind pushes it", "How much stuff is in an object"]},
    {"n": 10, "type": "mc", "module": 6, "q": "What is a car's balance point?", "options": ["Where the wind hits the sail", "Where it balances on a finger", "The spot at the very top of the mast", "The front end of the car"]},
    {"n": 11, "type": "scenario", "module": 1, "scenario": "Your car is rolling down the hall. Then the fans turn off, so there is no push from the wind. Friction still pushes back at the wheels.", "q": "What does your car do next?", "options": ["It slows down, then stops", "It speeds up", "It keeps the same speed", "It rolls back toward the fans"]},
    {"n": 12, "type": "scenario", "module": 2, "scenario": "Your car sits at the start line with the fans on. Its sail faces the fans straight on. Then you turn the sail so only its thin edge points at the fans.", "q": "How much push does the sail get now?", "options": ["More push than before", "The same push as before", "Almost no push", "It pulls the car toward the fans"]},
    {"n": 13, "type": "scenario", "module": 5, "scenario": "You and a friend build cars with the same sail. Your car has a mass of 50 grams. Your friend's car has a mass of 100 grams. The fans give both cars the same push.", "q": "Which car speeds up faster?", "options": ["Your 50 gram car", "Your friend's 100 gram car", "Both speed up the same", "Neither car moves"]},
    {"n": 14, "type": "scenario", "module": 6, "scenario": "The fans turn on. Your car's back wheels lift off the floor, and the car starts to tip forward onto its nose.", "q": "Which change will help keep your car on its wheels?", "options": ["Make the sail bigger", "Use a taller mast", "Put the sail low", "Make the fans blow harder"]},
    {"n": 15, "type": "scenario", "module": 4, "scenario": "Your car's wheels rub on the car when they turn. You fix them so they spin freely. The sail, the fans, and the car's mass stay the same.", "q": "How far does your car roll now?", "options": ["Less far than before", "The same as before", "It will not roll at all", "Farther than before"]},
    {"n": 16, "type": "tf", "module": 1, "q": "If the forces on a still car are balanced, the car starts to roll.", "options": ["True", "False"]},
    {"n": 17, "type": "tf", "module": 3, "q": "The fans are off. The faster your car rolls, the more drag it has.", "options": ["True", "False"]},
    {"n": 18, "type": "tf", "module": 4, "q": "Taping coins on your car gives it less friction.", "options": ["True", "False"]},
    {"n": 19, "type": "tf", "module": 5, "q": "An object with more mass has more inertia.", "options": ["True", "False"]},
    {"n": 20, "type": "tf", "module": 6, "q": "You tape coins to the back of your car. The balance point moves toward the back.", "options": ["True", "False"]}
  ] };
  var QS = QUIZ.questions, TOTAL = QS.length;
  var PARTS = [
    { title: 'Part 1: Multiple choice', help: 'Pick the best answer.', type: 'mc' },
    { title: 'Part 2: Scenarios', help: 'Read the story first. Then pick the best answer.', type: 'scenario' },
    { title: 'Part 3: True or false', help: 'Is it true or false?', type: 'tf' }
  ];
  var LETTERS = ['A', 'B', 'C', 'D'];
  var DRAFT_MAX_AGE = 7 * 24 * 3600 * 1000;

  // a fingerprint of the questions: a saved draft is thrown away if the questions ever change
  var QHASH = (function () {
    var str = JSON.stringify(QS.map(function (q) { return [q.q, q.scenario || '', q.options]; })), x = 5381;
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
        // every student gets a second try (tries == 1); more only when the teacher allows it
        if (result && (result.allowRetake === true || (result.tries || 1) < 2)) return { state: isOpen(result.classId) ? 'retake' : 'retakeWait', result: result, classId: result.classId };
        if (result) return { state: 'taken', result: result, classId: result.classId };
        if (!classes.length) return { state: 'noclass' };
        var first = opens.filter(function (o) { return o.open; })[0];
        return first ? { state: 'open', classId: first.id } : { state: 'closed' };
      });
    }).catch(function (err) {
      var denied = err && err.code === 'permission-denied';
      try { console.warn('Summary Module: ' + (denied ? 'not ready yet (the new rules are not published).' : 'could not load (' + ((err && err.code) || err) + ').')); } catch (e) {}
      return { state: denied ? 'notready' : 'error' };
    });
  }

  // Tech Bucks for the first try (does nothing for a score of 0, for a teacher, or if the award is already in the ledger)
  function claimBucks(st) {
    var r = st && st.result, n = r && r.firstScore;
    if (!(n >= 1 && n <= TOTAL) || !window.TechBucks || typeof window.TechBucks.award !== 'function') return;
    try { window.TechBucks.award('sailfinal', 'Sail Car Summary Module: ' + n + ' of ' + TOTAL, { amount: n, classId: r.classId }); } catch (e) {}
  }

  // ── the card on the Sail Car Lab hub ──
  var hub = { st: null, loading: false, el: null, checked: false };
  // go: the student tapped the card to check again; if the quiz is open for them now, go straight to it
  function hubLoad(user, go) {
    hub.loading = true;
    loadStatus(user).then(function (st) {
      hub.st = st; hub.loading = false;
      if (go && (st.state === 'open' || st.state === 'retake')) { location.href = 'sailcar-final.html'; return; }
      paint(); claimBucks(st);
    });
  }
  function paint() {
    var card = hub.el;
    if (!card) return;
    var teacher = !!(window.SailLab && window.SailLab.isTeacher && window.SailLab.isTeacher());
    var st = teacher ? { state: 'teacher' } : hub.st || { state: 'loading' }, r = st.result;
    var lockLook = { loading: 1, notready: 1, noclass: 1, closed: 1 }, cannotTap = { loading: 1, notready: 1 };
    var status = {
      teacher: 'Preview the Summary Module',
      loading: 'Checking…',
      notready: 'Not ready yet',
      error: 'Could not check. Tap to try again.',
      noclass: hub.checked ? 'Not yet. Join a class first. Tap to check again.' : 'Join a class first. Tap to check.',
      closed: hub.checked ? 'Not open yet. Tap to check again.' : 'Your teacher will open the Summary Module. Tap to check.',
      open: 'Open now! Tap to start',
      taken: r ? ((r.tries || 1) > 1 ? 'Your best score: ' + Math.max(r.score, Number(r.firstScore) || 0) : 'Your score: ' + r.score) + ' of ' + TOTAL : '',
      retakeWait: r ? 'Your score: ' + r.score + ' of ' + TOTAL + '. 1 more try when your teacher opens it.' : '',
      retake: !r ? '' : r.allowRetake === true ? 'Your teacher gave you another try' : 'Score: ' + r.score + ' of ' + TOTAL + '. You have 1 more try. Tap to start'
    }[st.state] || '';
    // closed / noclass look locked, but a tap checks again (the teacher may have just opened it)
    card.className = 'sl-card sl-final-card' + (lockLook[st.state] ? ' locked' : '') + (st.state === 'taken' || st.state === 'retakeWait' ? ' passed' : '');
    card.disabled = !!cannotTap[st.state];
    card.setAttribute('data-state', st.state);
    card.setAttribute('aria-label', 'Summary Module: ' + status);
    card.textContent = '';
    card.appendChild(el('div', { class: 'sl-card-num', text: 'SUMMARY MODULE' }));
    card.appendChild(el('div', { class: 'sl-card-icon', text: st.state === 'closed' ? '🔒' : '🏁' }));
    card.appendChild(el('div', { class: 'sl-card-title', text: 'Summary Module' }));
    card.appendChild(el('div', { class: 'sl-card-blurb', text: '20 questions about all 6 modules.' }));
    card.appendChild(el('div', { class: 'sl-card-status sl-final-status', text: status }));
    if (teacher) card.appendChild(el('div', { class: 'sl-card-teacher', text: 'Open or close it on the Sail Car Teacher page' }));
  }
  function hubCard() {
    var card = el('button', { type: 'button', class: 'sl-card sl-final-card' });
    card.addEventListener('click', function () {
      var st = hub.st;
      if (st && (st.state === 'error' || st.state === 'closed' || st.state === 'noclass')) {
        var u = firebase.auth().currentUser;
        hub.checked = st.state !== 'error'; hub.st = null; paint();
        if (u) hubLoad(u, true);
        return;
      }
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
    root.appendChild(el('div', { class: 'fq-state', role: 'status', text: 'Loading the Summary Module…' }));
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
    if (st.state === 'notready') root.appendChild(stateBox(page, 'bad', 'The Summary Module is not ready yet.', 'Ask your teacher. Nothing is lost.'));
    else if (st.state === 'error') root.appendChild(stateBox(page, 'bad', 'We could not load the Summary Module.', 'Check the Wi-Fi. Then try again.', true));
    else if (st.state === 'noclass') root.appendChild(stateBox(page, '', '🔒 Join a class first.', 'Your teacher will open the Summary Module for your class.', true));
    else if (st.state === 'closed') root.appendChild(stateBox(page, '', '🔒 Your teacher will open the Summary Module.', 'When your teacher says so, press Try again.', true));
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

  // Send a try. The page has no answer key, so it cannot work out the score. It sends the try once for each possible
  // score (0 to 20), all at once; the rules keep only the one whose score matches the answers (finalScore) and refuse
  // the rest (after one is kept, the others are refused too: a first try is never made twice, and another try is used
  // up). Waits for all of them, then resolves the score that was kept, or rejects (closed, already taken, or Wi-Fi).
  function sendTry(ref, tryNo, answers, st, uid) {
    var ws = [];
    for (var n = 0; n <= TOTAL; n++) {
      ws.push((tryNo > 1
        ? ref.update({ answers: answers, score: n, takenAt: ts(), tries: tryNo, allowRetake: false })
        : ref.set({ uid: uid, classId: st.classId, answers: answers, score: n, total: TOTAL, tries: 1, takenAt: ts(), firstScore: n, firstAt: ts(), ver: QUIZ.ver })
      ).then((function (k) { return function () { return { ok: true, score: k }; }; })(n), function (e) { return { ok: false, err: e }; }));
    }
    return Promise.all(ws).then(function (out) {
      var kept = out.filter(function (o) { return o.ok; })[0];
      if (kept) return kept.score;
      var errs = out.map(function (o) { return o.err; });
      throw errs.filter(function (e) { return e && e.code !== 'permission-denied'; })[0] || errs[0];
    });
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
      var answers = picks.slice(), ref = fs().collection('sailcar_final').doc(uid), sc = null;
      withTimeout(sendTry(ref, tryNo, answers, st, uid), 15000).then(function (kept) {
        sc = kept;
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
        try { console.warn('Summary Module: not sent (' + (err && err.code === 'permission-denied' ? 'refused' : ((err && err.code) || err)) + ')'); } catch (e) {}
        // what happened? (closed meanwhile, already taken in another tab, or the Wi-Fi)
        loadStatus(page.user).then(function (now) {
          if (now.state === 'taken' || now.state === 'retakeWait' || (now.state === 'retake' && tryNo === 1)) { clearDraft(uid); show(page, now); return; }
          if (now.state === 'closed' || now.state === 'noclass' || (tryNo > 1 && now.state !== 'retake')) msg.textContent = 'Your teacher closed the Summary Module. Your answers are saved on this device. Ask your teacher.';
          else msg.textContent = 'We could not send it. Check the Wi-Fi. Then press Submit again.';
          update();
        });
      });
    });
  }

  // the answer key and the reasons (sailcar_finalkey/v1), or null when this student may not see them yet
  function validKey(k) {
    return k && Array.isArray(k.answers) && k.answers.length === TOTAL && Array.isArray(k.why) && k.why.length === TOTAL ? k : null;
  }
  function loadKey() {
    return fs().collection('sailcar_finalkey').doc('v1').get().then(function (d) { return d.exists ? validKey(d.data()) : null; }, function () { return null; });
  }
  // a teacher's page: the key file (sailcar-final-key.js), added only now, so students never load it
  function teacherKey() {
    if (window.SailFinalKey) return Promise.resolve(window.SailFinalKey);
    return new Promise(function (resolve) {
      var sc = document.createElement('script');
      sc.src = 'sailcar-final-key.js';
      sc.onload = function () { resolve(window.SailFinalKey || null); };
      sc.onerror = function () { resolve(null); };
      document.head.appendChild(sc);
    }).then(function (k) {
      if (k) { k.ensure(fs()); return k; }
      return loadKey();
    });
  }

  // the score and the Tech Bucks; then every question with the right answer and why, once the student may see them
  // (key: given for the teacher's preview; for a student it is read from the database)
  function renderResults(page, r, justNow, key) {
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
    if (r.tries > 1 && r.firstScore > r.score) top.appendChild(el('p', { class: 'fq-sub', text: 'Your best score counts: ' + r.firstScore + ' of ' + TOTAL + ' (try 1).' }));
    var first = !(r.tries > 1);
    if (r.firstScore >= 1) top.appendChild(el('p', { class: 'fq-bucks', id: 'fq-bucks', text: first ? '🪙 +' + r.firstScore + ' Tech Bucks' : '🪙 Tech Bucks come from your first try only (+' + r.firstScore + ').' }));
    var when = dateText(r.takenAt);
    top.appendChild(el('p', { class: 'fq-sub', text: 'Try ' + (r.tries || 1) + (when ? ' · ' + when : '') + (justNow ? ' · Sent to your teacher ✓' : '') }));
    if (page.st && page.st.state === 'retakeWait') top.appendChild(el('p', { class: 'fq-note', text: 'You have 1 more try. It starts when your teacher opens the Summary Module. Your best score counts.' }));
    if (page.st && page.st.state === 'retake') top.appendChild(el('div', { class: 'fq-row' }, [el('button', { type: 'button', class: 'fq-btn fq-go', text: 'Try again (best score counts) →', onclick: function () { location.reload(); } })]));
    var row = el('div', { class: 'fq-row' }); row.appendChild(backLink()); top.appendChild(row);
    root.appendChild(top);
    }
    var rest = el('div', { id: 'fq-review' });
    root.appendChild(rest);
    if (key || page.teacher) { drawReview(page, rest, answers, validKey(key)); return; }
    rest.appendChild(el('p', { class: 'fq-sub', text: 'Loading…' }));
    loadKey().then(function (k) { if (rest.isConnected) drawReview(page, rest, answers, k); });
  }
  function drawReview(page, rest, answers, key) {
    rest.textContent = '';
    if (!key) {
      var waiting = page.st && page.st.state === 'retakeWait';
      var box = el('div', { class: 'fq-state', id: 'fq-later' }, [
        el('p', { class: 'fq-state-title', text: waiting || (page.st && page.st.state === 'retake') ? 'You will see the right answers after your other try.' : 'You will see the right answers after your teacher closes the Summary Module.' })]);
      var row = el('div', { class: 'fq-row' });
      if (!page.teacher) row.appendChild(el('button', { type: 'button', class: 'fq-btn', id: 'fq-check', text: '↻ Check again', onclick: function () { reload(page); } }));
      if (page.teacher) box.appendChild(el('p', { text: 'Could not load the answers. Open the 📝 Summary Module tab on the Sail Car Teacher page once, then try again.' }));
      box.appendChild(row);
      rest.appendChild(box);
      return;
    }
    rest.appendChild(el('h2', { class: 'fq-part-title', text: 'Look at each question' }));
    QS.forEach(function (q, i) {
      var a = answers[i], ok = key.answers[i], right = a === ok;
      var box = el('div', { class: 'fq-q fq-review ' + (right ? 'right' : 'wrong'), id: 'fq-r' + q.n });
      box.appendChild(el('div', { class: 'fq-num', text: 'Question ' + q.n + (page.teacher ? '' : right ? ' ✓ Right' : ' ✗ Not right') }));
      if (q.scenario) box.appendChild(el('p', { class: 'fq-scen' }, [el('b', { text: 'Story: ' }), q.scenario]));
      box.appendChild(el('p', { class: 'fq-text', text: q.q }));
      box.appendChild(el('p', { class: 'fq-line' }, [el('b', { text: page.teacher ? 'Answer: ' : 'Your answer: ' }), a != null && q.options[a] != null ? q.options[a] : '(none)']));
      if (!right) box.appendChild(el('p', { class: 'fq-line fq-right' }, [el('b', { text: 'Right answer: ' }), q.options[ok]]));
      box.appendChild(el('p', { class: 'fq-why' }, [el('b', { text: 'Why: ' }), String(key.why[i] || '')]));
      rest.appendChild(box);
    });
    rest.appendChild(el('div', { class: 'fq-row' }, [backLink()]));
  }

  // a teacher sees the quiz as students do (Submit is off), and can show every answer
  function renderPreview(page) {
    var root = page.root;
    root.textContent = '';
    var show = el('button', { type: 'button', class: 'fq-btn', id: 'fq-show', text: 'Show the answers', onclick: function () {
      show.disabled = true; show.textContent = 'Loading…';
      teacherKey().then(function (k) {
        k = validKey(k);
        renderResults(page, { answers: k ? k.answers.slice() : [], score: TOTAL, tries: 1, firstScore: 0 }, false, k);
        window.scrollTo(0, 0);
      });
    } });
    root.appendChild(el('div', { class: 'fq-state good' }, [
      el('p', { class: 'fq-state-title', text: 'Teacher preview' }),
      el('p', { text: 'This is what students see. Teachers cannot submit. Open or close the Summary Module, see the scores and give another try on the Sail Car Teacher page.' }),
      el('div', { class: 'fq-row' }, [
        el('a', { class: 'fq-btn fq-go', href: 'sailcar-grades.html#final', text: '📝 Summary Module tab →' }), show])]));
    PARTS.forEach(function (part) {
      var sec = el('section', { class: 'fq-part' });
      sec.appendChild(el('h2', { class: 'fq-part-title', text: part.title }));
      sec.appendChild(el('p', { class: 'fq-part-help', text: part.help }));
      QS.forEach(function (q, i) { if (q.type === part.type) sec.appendChild(questionEl(q, i, null, function () {}, false)); });
      root.appendChild(sec);
    });
    root.appendChild(el('div', { class: 'fq-bar' }, [el('span', { class: 'fq-count', text: 'Preview only' }), el('button', { type: 'button', class: 'fq-btn fq-go', disabled: true, text: 'Submit' })]));
  }

  window.SailFinal = { QUIZ: QUIZ, TOTAL: TOTAL, hubCard: hubCard, startPage: startPage, loadStatus: loadStatus };
})();
