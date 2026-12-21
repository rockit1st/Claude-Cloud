// The "🎯 Module grade" tab of the Manufacturing Teacher page (mfg-teacher.html): a grade out of 100 from the
// Manufacturing Lab module quizzes and the Manufacturing Summary Module. (A copy of sailcar-modgrade.js with these names.)
//
// THE RULE (the teacher sets it for each class; saved in mfg_modgrade/{classId}):
//   final: the percent of the grade the Summary Module is worth (default 25; 0 = the Summary Module does not count). The final
//   quiz earns final × score ÷ 20 (its latest try, so a retake the teacher allowed counts). Not taken = 0.
//   modules: the modules that count (default all 6). They share the rest of the 100 equally (6 modules, final 25 =
//   12.5 each). A module quiz with 5/5 (the best try counts) earns its whole share. A 4/5 earns `partial` percent of it
//   (default 75). Less than 4/5, or not done, earns 0. A module the teacher marked complete counts as 5/5.
//   The grade is rounded to a whole number.
//   A grade the teacher types for one student is kept apart, in mfg_mygrade/{classId}_{uid} = { classId, uid, grade,
//   teacherEmail, updatedAt }, so that student (and only that student) can read it. It takes the place of the worked-out one.
//   Students see their own grade in the "My grade" box on the Manufacturing Lab page (mfg-mygrade.js).
//
// The students' records are read from mfg_progress/{uid} (one read each) and mfg_final (where classId == the class).
//   var mg = SailModGrade.mount(box, { db, me, classes: [{id, name}], rosterOf: function (classId) -> [{uid, name}] });
//   mg.setClass(classId)   the page's class picker changed
//   mg.draw()              redraw (the tab was opened)
(function (root) {
  var MODULES = [
    { id: 'safety', n: 1, title: 'Safety Recap' }, { id: 'materials', n: 2, title: 'What Is Manufacturing?' },
    { id: 'processes', n: 3, title: 'Primary & Secondary Processes' }, { id: 'production', n: 4, title: 'Making Products' },
    { id: 'measuring', n: 5, title: 'Measuring & Layout' }, { id: 'quality', n: 6, title: 'Quality Control & Finishing' }
  ];
  var IDS = MODULES.map(function (m) { return m.id; });
  var DEFAULTS = { modules: ['safety', 'materials', 'processes', 'production', 'measuring', 'quality'], partial: 75, final: 25 };
  var MAX_GRADES = 60;

  // ── the pure logic (node can run it too) ──
  function cleanSettings(d) {
    d = d || {};
    var mods = Array.isArray(d.modules) ? IDS.filter(function (id) { return d.modules.indexOf(id) >= 0; }) : DEFAULTS.modules.slice();
    if (!mods.length) mods = DEFAULTS.modules.slice();
    var p = typeof d.partial === 'number' && isFinite(d.partial) ? Math.max(0, Math.min(100, Math.round(d.partial))) : DEFAULTS.partial;
    var f = typeof d.final === 'number' && isFinite(d.final) ? Math.max(0, Math.min(90, Math.round(d.final))) : DEFAULTS.final;
    var g = {};
    if (d.grades && typeof d.grades === 'object') Object.keys(d.grades).forEach(function (u) { var v = cleanGrade(d.grades[u]); if (v != null) g[u] = v; });
    return { modules: mods, partial: p, final: f, grades: g };
  }
  function cleanGrade(v) { return typeof v === 'number' && isFinite(v) && v >= 0 && v <= 100 ? Math.round(v * 10) / 10 : null; }
  // what a teacher typed in a grade box: { blank } | { grade } | { bad }
  function parseGrade(text) {
    var t = String(text == null ? '' : text).trim().replace(',', '.');
    if (t === '') return { blank: true };
    if (!/^(\d+(\.\d*)?|\.\d+)$/.test(t)) return { bad: true };
    var v = cleanGrade(parseFloat(t));
    return v == null ? { bad: true } : { grade: v };
  }
  // one module quiz: 'perfect' (5/5 or marked complete) | 'four' (4/5) | 'low' (tried, under 4/5) | 'none'
  function status(rec, marked) {
    if (marked && rec && rec.passed) return 'marked';
    if (!rec || !(rec.attempts > 0)) return 'none';
    var best = Number(rec.best) || 0, total = Number(rec.total) || 5;
    if (best >= total && total >= 5) return 'perfect';
    if (best * 5 >= total * 4) return 'four';
    return 'low';
  }
  function worth(st, partial) { return st === 'perfect' || st === 'marked' ? 1 : st === 'four' ? partial / 100 : 0; }
  // the Summary Module's part of 100: null (not taken) or 0..1
  function finalPart(fin) {
    if (!fin || typeof fin.score !== 'number') return null;
    var t = Number(fin.total) || 20, b = Math.max(fin.score, Number(fin.firstScore) || 0);   // the better of the first and latest try
    return Math.max(0, Math.min(1, b / t));
  }
  // progress: the mfg_progress doc's data (or null); fin: the student's mfg_final doc (or null).
  //   -> { cells: {id: status}, grade, perfect: count, final: null | 0..1 }
  function gradeOf(progress, settings, fin) {
    var mods = (progress && progress.modules) || {}, ov = (progress && progress.overrides) || {}, cells = {}, sum = 0, perfect = 0;
    settings.modules.forEach(function (id) {
      var st = status(mods[id], !!ov[id]); cells[id] = st; sum += worth(st, settings.partial);
      if (st === 'perfect' || st === 'marked') perfect++;
    });
    var F = settings.final || 0, fp = finalPart(fin);
    return { cells: cells, perfect: perfect, final: fp, grade: Math.round(sum * (100 - F) / settings.modules.length + F * (fp || 0)) };
  }
  function share(settings) { return (100 - (settings.final || 0)) / settings.modules.length; }
  function shareText(x) { return String(Math.round(x * 10) / 10); }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(cls, text, fn) { var b = el('button', 'btn ' + (cls || ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; }

  function mount(box, opts) {
    var db = opts.db, me = opts.me, rosterOf = opts.rosterOf || function () { return []; };
    var E = {}, showChanged = false;   // E[classId]: { grades: {uid: number}, at: Date } | null: the 'I entered these grades' checkpoint
    var cur = '', S = {}, P = {}, FQ = {}, loadedSet = {}, deniedSet = {}, progLoaded = {}, saveTimer = null, saving = false, again = false, note = { kind: '', text: '' };
    var drafts = {};      // uid -> text in a grade box that is not a valid grade yet

    function setClass(id) {
      if (id === cur) return;
      cur = id; drafts = {};
      if (!loadedSet[id]) loadClass(id);
      if (!progLoaded[id]) loadProgress(id);
      draw();
    }
    function ownRef(id, uid) { return db.collection('mfg_mygrade').doc(id + '_' + uid); }
    function ownDoc(id, uid, g) { return { classId: id, uid: uid, grade: g, teacherEmail: me, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }; }
    function loadClass(id) {
      loadedSet[id] = 'loading';
      var raw = null;
      Promise.all([
        db.collection('mfg_modgrade').doc(id).get().then(function (d) { raw = d.exists ? d.data() : null; }),
        db.collection('mfg_mygrade').where('classId', '==', id).get(),
        db.collection('mfg_entered').doc(id).get().then(function (d) {
          var x = d.exists ? d.data() : null;
          E[id] = x && x.grades ? { grades: x.grades, at: x.updatedAt && x.updatedAt.toDate ? x.updatedAt.toDate() : null } : null;
        }, function (err) { E[id] = null; console.warn('Entered grades not loaded (' + ((err && err.code) || err) + ')'); })   // old rules: no checkpoint, the tab still works
      ]).then(function (res) {
        var st = cleanSettings(raw), old = st.grades, own = {};
        res[1].docs.forEach(function (d) { var x = d.data(), v = cleanGrade(x.grade); if (v != null && x.uid) own[x.uid] = v; });
        st.grades = own; S[id] = st; loadedSet[id] = true;
        // move grades an older version kept in the class doc into each student's own doc, then take them out of the class doc
        var moving = Object.keys(old).filter(function (u) { return !(u in own); });
        if (raw && raw.grades && Object.keys(raw.grades).length) {
          var b = db.batch();
          moving.forEach(function (u) { own[u] = old[u]; b.set(ownRef(id, u), ownDoc(id, u, old[u])); });
          b.commit().then(function () { saveSettings(id); }, function (err) { console.warn('Old grades not moved (' + ((err && err.code) || err) + ')'); });
        }
        if (id === cur) draw();
      }, function (err) {
        console.warn('Module grade settings not loaded (' + ((err && err.code) || err) + ')');
        loadedSet[id] = false; if (err && err.code === 'permission-denied') deniedSet[id] = true; if (id === cur) draw();
      });
    }
    // every student's progress, one read each (a student who has not started has no doc: that is not an error)
    function loadProgress(id) {
      progLoaded[id] = 'loading';
      var list = rosterOf(id) || [];
      var fins = db.collection('mfg_final').where('classId', '==', id).get().then(function (snap) {
        snap.docs.forEach(function (d) { FQ[d.id] = d.data(); });
      }, function (err) { console.warn('Summary Module scores not loaded (' + ((err && err.code) || err) + ')'); });
      Promise.all(list.map(function (s) {
        return db.collection('mfg_progress').doc(s.uid).get().then(function (d) { P[s.uid] = d.exists ? d.data() : null; },
          function () { if (!(s.uid in P)) P[s.uid] = null; });
      }).concat([fins])).then(function () { progLoaded[id] = true; if (id === cur) draw(); });
    }

    function tell(kind, text) { note = { kind: kind, text: text }; var n = box.querySelector('#mg-note'); if (n) { n.className = 'mg-note' + (kind ? ' ' + kind : ''); n.textContent = text; } }
    function changed() { tell('', 'Saving…'); clearTimeout(saveTimer); saveTimer = setTimeout(save, 600); }
    function saveSettings(id) {
      var s = S[id];
      return db.collection('mfg_modgrade').doc(id).set({ classId: id, teacherEmail: me, updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        modules: s.modules.slice(), partial: s.partial, final: s.final });
    }
    function failed(err, retry) {
      console.warn('Module grade not saved (' + ((err && err.code) || err) + ')');
      tell('bad', err && err.code === 'permission-denied' ? 'Could not save (the new rules may not be published yet).' : 'Could not save. Check the Wi-Fi.');
      var n = box.querySelector('#mg-note'); if (n) n.appendChild(btn('', 'Try again', retry));
    }
    // one student's typed grade (null = take it away): saved at once, in that student's own doc
    function setOwn(uid, v) {
      var id = cur, s = S[id];
      if (v == null) delete s.grades[uid]; else s.grades[uid] = v;
      tell('', 'Saving…'); draw();
      (v == null ? ownRef(id, uid).delete() : ownRef(id, uid).set(ownDoc(id, uid, v))).then(function () { tell('good', 'Saved'); },
        function (err) { failed(err, function () { setOwn(uid, v); }); });
    }
    function save() {
      if (saving) { again = true; return; }
      var id = cur; if (!S[id]) return;
      saving = true;
      saveSettings(id).then(function () {
        saving = false; if (again) { again = false; save(); } else tell('good', 'Saved');
      }, function (err) {
        saving = false; again = false; failed(err, save);
      });
    }

    // "I entered these grades": keep every student's grade now, to show what changes after
    function markEntered() {
      var id = cur, g = {};
      rows().forEach(function (r) { g[r.uid] = r.grade; });
      tell('', 'Saving…');
      db.collection('mfg_entered').doc(id).set({ classId: id, teacherEmail: me, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), grades: g })
        .then(function () { E[id] = { grades: g, at: new Date() }; showChanged = false; tell('good', 'Saved. Changes from now on will show here.'); draw(); },
          function (err) { failed(err, markEntered); });
    }
    function rows() {
      var s = S[cur];
      return (rosterOf(cur) || []).map(function (k) {
        var g = gradeOf(P[k.uid], s, FQ[k.uid]), own = s.grades[k.uid];
        var grade = own != null ? own : g.grade, e = E[cur], was = e && e.grades && typeof e.grades[k.uid] === 'number' ? e.grades[k.uid] : null;
        return { uid: k.uid, name: k.name || 'Student', cells: g.cells, fin: g.final, auto: g.grade, own: own, grade: grade,
                 was: was, isNew: !!(e && was == null), changed: !!(e && (was == null || was !== grade)) };
      });
    }
    function gradebook() { return rows().map(function (r) { return r.name + '\t' + r.grade; }).join('\n'); }

    var CELL = { perfect: ['5/5', 'mg-c5', 'full points'], marked: ['✓', 'mg-c5', 'marked complete: full points'], four: ['4/5', 'mg-c4', 'part points'], low: ['0/5', 'mg-c0', 'under 4/5: no points'], none: ['–', 'mg-c0', 'not done'] };

    function draw() {
      var act = document.activeElement, actK = act && box.contains(act) ? act.getAttribute('data-k') : '';
      box.textContent = '';
      var head = el('div', 'sechead'); head.appendChild(el('h2', null, 'Module grade')); head.appendChild(el('span', 'lock', '🔒 Each student sees only their own grade')); box.appendChild(head);
      if (!cur) return;
      if (deniedSet[cur]) {
        var d = el('div', 'state bad', 'Module grades are not ready yet. The new Firestore rules have not been published. Publish the rules from the firestore.rules file, then reload this page. Nothing else is affected.');
        d.appendChild(el('br')); d.appendChild(btn('', '↻ Try again', function () { location.reload(); })); box.appendChild(d); return;
      }
      if (loadedSet[cur] === false) { var e = el('div', 'state bad', 'Could not load. Check the Wi-Fi. '); e.appendChild(btn('', '↻ Try again', function () { loadClass(cur); draw(); })); box.appendChild(e); return; }
      if (loadedSet[cur] !== true || progLoaded[cur] !== true) { box.appendChild(el('div', 'state', 'Loading the quizzes…')); return; }
      var s = S[cur], sh = share(s);

      // ── the settings ──
      var set = el('div', 'mg-set no-print');
      set.appendChild(el('b', null, 'Modules that count'));
      var picks = el('div', 'mg-picks'); picks.setAttribute('role', 'group'); picks.setAttribute('aria-label', 'Modules that count');
      MODULES.forEach(function (m) {
        var lab = el('label', 'mg-pick'), cb = el('input'); cb.type = 'checkbox'; cb.checked = s.modules.indexOf(m.id) >= 0; cb.setAttribute('data-k', 'm-' + m.id);
        cb.addEventListener('change', function () {
          var next = IDS.filter(function (id) { return id === m.id ? cb.checked : s.modules.indexOf(id) >= 0; });
          if (!next.length) { cb.checked = true; tell('bad', 'At least one module has to count.'); return; }
          s.modules = next; changed(); draw();
        });
        lab.appendChild(cb); lab.appendChild(document.createTextNode(' ' + m.n + '. ' + m.title)); picks.appendChild(lab);
      });
      set.appendChild(picks);
      var fr = el('div', 'mg-row');
      fr.appendChild(el('span', null, 'The Summary Module is worth '));
      var fin = el('input', 'mg-num'); fin.type = 'number'; fin.min = '0'; fin.max = '90'; fin.step = '5'; fin.value = String(s.final); fin.setAttribute('data-k', 'final');
      fin.setAttribute('aria-label', 'Percent of the grade the Summary Module is worth');
      fin.addEventListener('change', function () {
        var v = Number(fin.value);
        if (fin.value === '' || !isFinite(v) || v < 0 || v > 90) { fin.setAttribute('aria-invalid', 'true'); tell('bad', 'Type a number from 0 to 90.'); return; }
        s.final = Math.round(v); changed(); draw();
      });
      fr.appendChild(fin);
      fr.appendChild(el('span', null, s.final ? ' points of the 100 (0 = it does not count).' : ' points: the Summary Module does not count.'));
      set.appendChild(fr);
      var pr = el('div', 'mg-row');
      pr.appendChild(el('span', null, 'A 4 out of 5 earns '));
      var pin = el('input', 'mg-num'); pin.type = 'number'; pin.min = '0'; pin.max = '100'; pin.step = '5'; pin.value = String(s.partial); pin.setAttribute('data-k', 'partial');
      pin.setAttribute('aria-label', 'Percent of a module\'s points for 4 out of 5');
      pin.addEventListener('change', function () {
        var v = Number(pin.value);
        if (pin.value === '' || !isFinite(v) || v < 0 || v > 100) { pin.setAttribute('aria-invalid', 'true'); tell('bad', 'Type a number from 0 to 100.'); return; }
        s.partial = Math.round(v); changed(); draw();
      });
      pr.appendChild(pin);
      pr.appendChild(el('span', null, '% of a module\'s points (' + shareText(sh * s.partial / 100) + ' of ' + shareText(sh) + ').'));
      set.appendChild(pr);
      set.appendChild(el('p', 'muted mg-rule', (s.final ? 'Summary Module: ' + s.final + ' × score ÷ 20 (not taken = 0). ' : '') +
        'Each module is worth ' + shareText(sh) + ' points (' + (100 - s.final) + ' ÷ ' + s.modules.length + '). 5/5 on the best try = all ' + shareText(sh) +
        '. 4/5 = ' + shareText(sh * s.partial / 100) + '. Under 4/5 or not done = 0. A module you marked complete counts as 5/5.'));
      var nt = el('div', 'mg-note' + (note.kind ? ' ' + note.kind : ''), note.text); nt.id = 'mg-note'; nt.setAttribute('role', 'status'); nt.setAttribute('aria-live', 'polite');
      set.appendChild(nt);
      box.appendChild(set);
      // print shows the rule in one line
      box.appendChild(el('p', 'mg-printrule', 'Modules ' + s.modules.map(function (id) { return IDS.indexOf(id) + 1; }).join(', ') + ': 5/5 = ' + shareText(sh) + ' points each, 4/5 = ' + shareText(sh * s.partial / 100) + '.' +
        (s.final ? ' Summary Module: ' + s.final + ' points.' : '')));

      // ── changes since the grades were entered in the gradebook ──
      var all = rows(), ch = all.filter(function (r) { return r.changed; }), e = E[cur];
      var ent = el('div', 'mg-entered no-print' + (e && ch.length ? ' has' : ''));
      ent.setAttribute('role', 'status');
      if (!e) ent.appendChild(el('p', null, 'After you put these grades in your gradebook, press “I entered these grades”. Then any grade that changes later shows up here.'));
      else {
        var when = e.at ? e.at.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'last time';
        ent.appendChild(el('p', 'mg-ent-title', ch.length ? '🔔 ' + ch.length + (ch.length === 1 ? ' grade changed' : ' grades changed') + ' since you entered them (' + when + ').'
          : '✓ No changes since you entered the grades (' + when + ').'));
      }
      var eb = el('div', 'mg-ent-btns');
      eb.appendChild(btn('mg-ent-btn', '✓ I entered these grades', function () {
        if (e && !confirm('Save today\'s grades as the ones in your gradebook? The changed list starts over.')) return;
        markEntered();
      }));
      if (e && ch.length) {
        var sw = el('label', 'mg-pick'), cb2 = el('input'); cb2.type = 'checkbox'; cb2.checked = showChanged; cb2.setAttribute('data-k', 'only-changed');
        cb2.addEventListener('change', function () { showChanged = cb2.checked; draw(); });
        sw.appendChild(cb2); sw.appendChild(document.createTextNode(' Show only changed')); eb.appendChild(sw);
        eb.appendChild(btn('', 'Copy changed for gradebook', function () {
          var txt = ch.map(function (r) { return r.name + '\t' + r.grade; }).join('\n');
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { tell('good', 'Copied ' + ch.length + ' changed ' + (ch.length === 1 ? 'grade' : 'grades') + '.'); }, function () { tell('bad', 'Could not copy. Use Copy for gradebook.'); });
          else tell('bad', 'Could not copy. Use Copy for gradebook.');
        }));
      }
      ent.appendChild(eb);
      box.appendChild(ent);

      var tb = el('div', 'toolbar no-print');
      var copyBox = el('div', 'copybox'), ta = el('textarea'); ta.readOnly = true; ta.setAttribute('aria-label', 'Grades to copy');
      tb.appendChild(btn('', 'Copy for gradebook', function () {
        ta.value = gradebook();
        function fallback() { copyBox.style.display = 'block'; ta.focus(); ta.select(); tell('', 'Press Ctrl+C to copy.'); }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(function () { copyBox.style.display = 'none'; tell('good', 'Copied. Paste it into your gradebook.'); }, fallback);
        else fallback();
      }));
      tb.appendChild(btn('', 'Print', function () { window.print(); }));
      box.appendChild(tb);
      copyBox.appendChild(el('p', 'muted', 'Press Ctrl+C (or Cmd+C) to copy this, then paste it into your gradebook.')); copyBox.appendChild(ta); box.appendChild(copyBox);

      var list = rows();
      if (showChanged && E[cur]) list = list.filter(function (r) { return r.changed; });
      if (!list.length && showChanged) { showChanged = false; list = rows(); }
      if (!list.length) { box.appendChild(el('div', 'state', 'No students have joined this class yet.')); return; }
      var t = el('table', 'mg-table'), th = el('thead'), hr = el('tr');
      hr.appendChild(el('th', null, 'Student'));
      s.modules.forEach(function (id) { var m = MODULES[IDS.indexOf(id)], c = el('th', 'mg-mod', 'M' + m.n); c.title = m.title; c.setAttribute('aria-label', 'Module ' + m.n + ': ' + m.title); hr.appendChild(c); });
      if (s.final) { var fh = el('th', 'mg-mod', 'Summary'); fh.title = 'Summary Module (out of 20)'; hr.appendChild(fh); }
      hr.appendChild(el('th', null, 'Grade')); var yh = el('th', 'no-print', 'Change grade'); hr.appendChild(yh);
      th.appendChild(hr); t.appendChild(th);
      var tbody = el('tbody');
      list.forEach(function (r) {
        var tr = el('tr'); tr.appendChild(el('td', 'mg-name', r.name));
        s.modules.forEach(function (id) {
          var c = CELL[r.cells[id]], m = MODULES[IDS.indexOf(id)], rec = r.cells[id] === 'low' ? ((P[r.uid] || {}).modules || {})[id] : null;
          var td = el('td', 'mg-cell ' + c[1], rec ? (Number(rec.best) || 0) + '/' + (Number(rec.total) || 5) : c[0]);
          td.title = 'Module ' + m.n + ': ' + c[2]; td.setAttribute('data-label', 'M' + m.n); tr.appendChild(td);
        });
        if (s.final) {
          var fq = FQ[r.uid], ftd = el('td', 'mg-cell ' + (r.fin == null ? 'mg-c0' : r.fin >= 0.8 ? 'mg-c5' : 'mg-c4'), r.fin == null ? '–' : Math.max(fq.score, Number(fq.firstScore) || 0) + '/' + (Number(fq.total) || 20));
          ftd.title = r.fin == null ? 'Summary Module: not taken' : 'Summary Module: ' + Math.round(s.final * r.fin * 10) / 10 + ' of ' + s.final + ' points'; ftd.setAttribute('data-label', 'Summary'); tr.appendChild(ftd);
        }
        var gt = el('td', 'mg-grade' + (r.own != null ? ' mg-own' : ''), String(r.grade)); gt.setAttribute('data-label', 'Grade');
        if (r.own != null) { gt.appendChild(el('span', 'mg-was', ' (you changed it; worked out: ' + r.auto + ')')); }
        if (r.changed) {
          tr.className = 'mg-changed';
          gt.appendChild(el('span', 'mg-chg', r.isNew ? ' 🔔 new: not in your gradebook yet' : ' 🔔 was ' + r.was + (r.grade > r.was ? ' ▲' : ' ▼')));
        }
        tr.appendChild(gt);
        var yt = el('td', 'no-print mg-edit'), inp = el('input', 'mg-num'); inp.inputMode = 'decimal'; inp.setAttribute('data-k', 'g-' + r.uid);
        inp.placeholder = 'auto'; inp.value = r.uid in drafts ? drafts[r.uid] : r.own != null ? String(r.own) : '';
        inp.setAttribute('aria-label', 'Change the grade for ' + r.name + ' (leave empty for ' + r.auto + ')');
        if (r.uid in drafts) inp.setAttribute('aria-invalid', 'true');
        inp.addEventListener('change', function () {
          var v = parseGrade(inp.value);
          if (v.bad) { drafts[r.uid] = inp.value; inp.setAttribute('aria-invalid', 'true'); tell('bad', 'Type a grade from 0 to 100, or leave it empty.'); return; }
          delete drafts[r.uid]; inp.removeAttribute('aria-invalid');
          if (v.blank) { if (r.uid in s.grades) setOwn(r.uid, null); }
          else if (s.grades[r.uid] !== v.grade) setOwn(r.uid, v.grade);
        });
        yt.appendChild(inp);
        if (r.own != null) { var ub = btn('mg-undo', '↺', function () { setOwn(r.uid, null); }); ub.title = 'Go back to ' + r.auto; ub.setAttribute('aria-label', 'Go back to the worked-out grade for ' + r.name); yt.appendChild(ub); }
        tr.appendChild(yt);
        tbody.appendChild(tr);
      });
      t.appendChild(tbody); box.appendChild(t);
      box.appendChild(el('p', 'foot', 'Grades are worked out from each student\'s best try on each module quiz and their Summary Module score. Type in “Change grade” to set a grade yourself; leave it empty to go back. Each student sees only their own grade, in the “My grade” box on the Manufacturing Lab page.'));
      if (actK) { var f = box.querySelector('[data-k="' + actK + '"]'); if (f) f.focus(); }
    }
    return { setClass: setClass, draw: draw, reload: function () { if (cur) { progLoaded[cur] = false; loadProgress(cur); draw(); } } };
  }

  var api = { mount: mount, cleanGrade: cleanGrade, IDS: IDS, MODULES: MODULES, DEFAULTS: DEFAULTS, cleanSettings: cleanSettings, parseGrade: parseGrade, status: status, gradeOf: gradeOf, finalPart: finalPart };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.SailModGrade = api;
})(typeof window !== 'undefined' ? window : globalThis);
