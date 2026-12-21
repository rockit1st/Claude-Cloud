// The "📝 Summary Module" tab of the Sail Car Teacher page (sailcar-grades.html): open or close the Sail Car Summary Module for
// the class on screen (sailcar_finalopen/{classId}) or for all the teacher's classes at once, see each student's score
// (sailcar_final/{uid}, where classId == the class), give one student another try (allowRetake) or take it back while
// it is not used, the class average, and "Copy for gradebook" (name TAB score, one student a line).
//   var ft = SailFinalTeacher.mount(box, { db, me, classes: [{id, name}], rosterOf: function (classId) -> [{uid, name}] });
//   ft.setClass(classId)   the page's class picker changed (watches that class's switch and results)
//   ft.draw()              redraw (the tab was opened, or the roster loaded)
// The database works each score out from the answers (firestore.rules finalScore), so the score shown is the real one.
// If the rules are not published yet, the tab says "not ready yet" and nothing is written.
// The tab watches the class's roster itself (enrollments where classId == the class), so a student who joins after the
// page loaded is counted; until that list loads it uses the page's roster (rosterOf). It also copies the answer key
// (sailcar-final-key.js, loaded only by this teacher page) into sailcar_finalkey/v1 for the students' review.
(function () {
  var TOTAL = 20;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(cls, text, fn, k) { var b = el('button', 'btn ' + (cls || ''), text); b.type = 'button'; b.addEventListener('click', fn); if (k) b.setAttribute('data-k', k); return b; }
  function ts() { return firebase.firestore.FieldValue.serverTimestamp(); }
  function dateText(t) { try { var d = t && t.toDate ? t.toDate() : null; return d ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''; } catch (e) { return ''; } }

  function mount(box, opts) {
    var db = opts.db, me = opts.me, classes = opts.classes || [], rosterOf = opts.rosterOf || function () { return []; };
    var cur = '', unsub = { open: null, res: null, roster: null };
    if (window.SailFinalKey && typeof window.SailFinalKey.ensure === 'function') window.SailFinalKey.ensure(db);
    // s: { openLoaded, open, resLoaded, results: {uid: data}, denied, err }
    var s = {}, note = { kind: '', text: '' }, busy = false;
    function className(id) { var c = classes.filter(function (x) { return x.id === id; })[0]; return c ? c.name : 'Class'; }

    function stop() { ['open', 'res', 'roster'].forEach(function (k) { if (unsub[k]) { try { unsub[k](); } catch (e) {} unsub[k] = null; } }); }
    function failed(err) {
      try { console.warn('Summary Module tab: ' + (err && err.code === 'permission-denied' ? 'not ready yet (the new rules are not published).' : 'could not load (' + ((err && err.code) || err) + ').')); } catch (e) {}
      if (err && err.code === 'permission-denied') s.denied = true; else s.err = true;
      draw();
    }
    function watch() {
      stop();
      s = { openLoaded: false, open: false, resLoaded: false, results: {} };
      if (!cur) return;
      var id = cur;
      unsub.open = db.collection('sailcar_finalopen').doc(id).onSnapshot(function (d) {
        if (id !== cur) return;
        s.openLoaded = true; s.open = !!(d.exists && d.data().open === true); draw();
      }, function (err) { if (id === cur) failed(err); });
      unsub.res = db.collection('sailcar_final').where('classId', '==', id).onSnapshot(function (snap) {
        if (id !== cur) return;
        var r = {}; snap.docs.forEach(function (d) { r[d.id] = d.data(); });
        s.resLoaded = true; s.results = r; draw();
      }, function (err) { if (id === cur) failed(err); });
      // the live roster (if it cannot be read, the page's roster is used)
      unsub.roster = db.collection('enrollments').where('classId', '==', id).onSnapshot(function (snap) {
        if (id !== cur) return;
        var seen = {};
        s.roster = snap.docs.map(function (d) { var x = d.data(); return { uid: String(x.uid || ''), name: String(x.name || x.email || 'Student') }; })
          .filter(function (k) { if (!k.uid || seen[k.uid]) return false; seen[k.uid] = true; return true; })
          .sort(function (a, b) { return a.name.localeCompare(b.name); });
        draw();
      }, function () { if (id === cur) { s.roster = null; draw(); } });
    }

    function tell(kind, text) { note = { kind: kind, text: text }; var n = box.querySelector('#fqt-note'); if (n) { n.className = 'sl-team-msg' + (kind ? ' ' + kind : ''); n.textContent = text; } }
    function why(err) { return err && err.code === 'permission-denied' ? 'The database said no (the new rules may not be published yet).' : 'Check the Wi-Fi and try again.'; }
    function setOpen(ids, open) {
      var b = db.batch();
      ids.forEach(function (id) { b.set(db.collection('sailcar_finalopen').doc(id), { classId: id, teacherEmail: me, open: open, updatedAt: ts() }); });
      return b.commit();
    }
    function switchOne(open) {
      var id = cur; busy = true; tell('', open ? 'Opening…' : 'Closing…');
      setOpen([id], open).then(function () {
        busy = false; tell('good', open ? 'Open: students in ' + className(id) + ' can take the Summary Module now.' : 'Closed: students in ' + className(id) + ' cannot start or send it.');
        draw();
      }, function (err) { busy = false; tell('bad', 'Could not change it. ' + why(err)); draw(); });
    }
    function switchAll(open) {
      var ids = classes.map(function (c) { return c.id; });
      if (!ids.length) return;
      var n = ids.length + (ids.length === 1 ? ' class' : ' classes');
      if (!window.confirm(open ? 'Open the Summary Module for all ' + n + '?\n\nEvery student in your classes can take it (one try each).' : 'Close the Summary Module for all ' + n + '?\n\nNobody can start or send it until you open it again.')) return;
      busy = true; tell('', open ? 'Opening…' : 'Closing…'); draw();
      setOpen(ids, open).then(function () {
        busy = false; tell('good', (open ? 'Open for all ' : 'Closed for all ') + n + '.'); draw();
      }, function (err) { busy = false; tell('bad', 'Could not change it. ' + why(err)); draw(); });
    }
    function retake(uid, name, allow) {
      var r = s.results[uid];
      if (!r) return;
      if (allow && !window.confirm('Give ' + name + ' one more try?\n\nTheir new score will take the place of their latest one (' + r.score + '/' + TOTAL + '). Tech Bucks stay from the first try.'
          + (s.open ? '' : '\n\nThe Summary Module is closed now, so ' + name + ' may have seen the right answers.'))) return;
      busy = true; tell('', 'Saving…');
      db.collection('sailcar_final').doc(uid).update({ allowRetake: allow, grantedBy: me, grantedAt: ts() }).then(function () {
        busy = false; tell('good', allow ? name + ' can take the Summary Module again (once).' : name + ': the other try is taken back.'); draw();
        var f = box.querySelector('[data-k="' + (allow ? 'undo-' : 'allow-') + uid + '"]'); if (f) f.focus();
      }, function (err) { busy = false; tell('bad', 'Could not save. ' + why(err)); draw(); });
    }

    // rows: the roster (by name), then any result of this class whose student is not on the roster now
    function rows() {
      var roster = s.roster || rosterOf(cur) || [], seen = {}, out = [];
      roster.forEach(function (k) { seen[k.uid] = true; out.push({ uid: k.uid, name: k.name || 'Student', r: s.results[k.uid] || null }); });
      Object.keys(s.results).sort().forEach(function (uid) { if (!seen[uid]) out.push({ uid: uid, name: 'Student (not in this class now)', r: s.results[uid], gone: true }); });
      return out;
    }
    function best(r) { return Math.max(Number(r.score) || 0, Number(r.firstScore) || 0); }   // 2 tries each: the better one counts
    function gradebook() { return rows().filter(function (x) { return !x.gone; }).map(function (x) { return x.name + '\t' + (x.r ? best(x.r) : ''); }).join('\n'); }

    function draw() {
      var act = document.activeElement, actK = act && box.contains(act) ? act.getAttribute('data-k') || act.id : '';
      box.textContent = '';
      var head = el('div', 'sechead'); head.appendChild(el('h2', null, 'Summary Module')); head.appendChild(el('span', 'lock', '🔒 Only you can see the scores')); box.appendChild(head);
      if (s.denied) {
        var d = el('div', 'state bad', 'The Summary Module is not ready yet. The new Firestore rules have not been published. Publish the rules from the firestore.rules file, then reload this page. Nothing else is affected.');
        var rb = btn('', '↻ Try again', function () { location.reload(); }); d.appendChild(el('br')); d.appendChild(rb); box.appendChild(d); return;
      }
      if (s.err) { var e = el('div', 'state bad', 'Could not load the Summary Module. Check the Wi-Fi. '); e.appendChild(btn('', '↻ Try again', function () { watch(); draw(); })); box.appendChild(e); return; }
      if (!s.openLoaded || !s.resLoaded) { box.appendChild(el('div', 'state', 'Loading the Summary Module…')); return; }

      // the switch for this class
      var pub = el('div', 'fqt-pub');
      var sw = el('span', 'switch'), inp = el('input'); inp.type = 'checkbox'; inp.id = 'fqt-open'; inp.setAttribute('role', 'switch');
      inp.setAttribute('aria-labelledby', 'fqt-open-lbl'); inp.setAttribute('aria-describedby', 'fqt-open-help'); inp.checked = s.open; inp.disabled = busy;
      inp.addEventListener('change', function () { switchOne(inp.checked); });
      sw.appendChild(inp); sw.appendChild(el('i')); sw.lastChild.setAttribute('aria-hidden', 'true'); pub.appendChild(sw);
      var txt = el('div'); txt.appendChild(el('b', null, 'Students in ' + className(cur) + ' can take the Summary Module')); txt.lastChild.id = 'fqt-open-lbl';
      var help = el('span', 'muted', 'Two tries each: the better score counts. You can give a student one more try in the table below. Tech Bucks: 1 for each right answer, first try only. Students see the right answers after both tries, once you close the Summary Module for their class.'); help.id = 'fqt-open-help'; txt.appendChild(help);
      txt.appendChild(el('div', 'muted', s.open ? 'Open now.' : 'Closed. Students see “Your teacher will open the Summary Module.”')); txt.lastChild.id = 'fqt-open-state';
      pub.appendChild(txt); box.appendChild(pub);

      var bar = el('div', 'toolbar no-print');
      var oa = btn('', 'Open for all my classes', function () { switchAll(true); }, 'open-all'), ca = btn('', 'Close for all', function () { switchAll(false); }, 'close-all');
      oa.disabled = ca.disabled = busy;
      bar.appendChild(oa); bar.appendChild(ca);
      var pv = el('a', 'btn', '👀 Preview the Summary Module'); pv.href = 'sailcar-final.html'; bar.appendChild(pv);
      box.appendChild(bar);
      var n = el('p', 'sl-team-msg' + (note.kind ? ' ' + note.kind : ''), note.text); n.id = 'fqt-note'; n.setAttribute('role', 'status'); n.setAttribute('aria-live', 'polite'); box.appendChild(n);

      var list = rows(), took = list.filter(function (x) { return x.r && !x.gone; }), kids = list.filter(function (x) { return !x.gone; });
      var avg = took.length ? took.reduce(function (t, x) { return t + best(x.r); }, 0) / took.length : null;
      var sum = el('p', 'formula', avg == null ? 'Nobody in ' + className(cur) + ' has taken it yet.' : 'Class average: ' + (Math.round(avg * 10) / 10) + ' of ' + TOTAL + ' · ' + took.length + ' of ' + kids.length + ' students took it.');
      sum.id = 'fqt-avg'; box.appendChild(sum);

      if (!list.length) { box.appendChild(el('div', 'state', 'No students have joined this class yet.')); return; }
      var tools = el('div', 'toolbar no-print');
      var copyBox = el('div', 'copybox'), ta = el('textarea'); ta.readOnly = true; ta.setAttribute('aria-label', 'Summary Module scores to copy');
      copyBox.appendChild(el('p', 'muted', 'Press Ctrl+C (or Cmd+C) to copy this, then paste it into your gradebook.')); copyBox.appendChild(ta);
      tools.appendChild(btn('', 'Copy for gradebook', function () {
        var text = gradebook(); ta.value = text;
        function fallback() { copyBox.style.display = 'block'; ta.focus(); ta.select(); tell('', 'Press Ctrl+C to copy.'); }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { copyBox.style.display = 'none'; tell('good', 'Copied for your gradebook (name, then score out of 20).'); }, fallback);
        else fallback();
      }, 'copy'));
      box.appendChild(tools); box.appendChild(copyBox);

      var t = el('table'); t.id = 'fqt-table'; t.setAttribute('aria-label', 'Summary Module scores');
      var hd = el('thead'), hr = el('tr');
      [['Student'], ['Score', 'num'], ['Date'], ['Tries', 'num'], ['Another try']].forEach(function (c) { var h = el('th', c[1] || '', c[0]); h.scope = 'col'; hr.appendChild(h); });
      hd.appendChild(hr); t.appendChild(hd);
      var tb = el('tbody');
      list.forEach(function (x) {
        var tr = el('tr'); tr.setAttribute('data-uid', x.uid);
        function cell(cls, text, label) { var td = el('td', cls, text); if (label) td.setAttribute('data-label', label); tr.appendChild(td); return td; }
        cell('', x.name, 'Student');
        var r = x.r;
        var sc = cell('num big', r ? best(r) + '/' + TOTAL : '–', 'Score');
        if (r && (r.tries || 1) > 1) { sc.title = 'Best of: try 1 = ' + r.firstScore + ', latest try = ' + r.score; sc.appendChild(el('div', 'small', '(best)')); }
        cell('', r ? dateText(r.takenAt) : '', 'Date');
        cell('num', r ? String(r.tries || 1) : '', 'Tries');
        var a = cell('act', '', 'Another try');
        if (!r) a.appendChild(el('span', 'none', 'Not taken'));
        else if (x.gone && r.allowRetake !== true) a.appendChild(el('span', 'small', 'Not in this class now'));
        else if ((r.tries || 1) < 2 && r.allowRetake !== true) a.appendChild(el('span', 'small', 'Has 1 more try'));
        else if (r.allowRetake === true) {
          a.appendChild(el('span', 'small', 'Another try allowed (not used yet)'));
          var u = btn('', 'Undo', function () { retake(x.uid, x.name, false); }, 'undo-' + x.uid); u.disabled = busy; a.appendChild(u);
        } else { var g = btn('', 'Allow another try', function () { retake(x.uid, x.name, true); }, 'allow-' + x.uid); g.disabled = busy; a.appendChild(g); }
        tb.appendChild(tr);
      });
      t.appendChild(tb); box.appendChild(t);
      box.appendChild(el('p', 'foot', 'The score is worked out by the database from the student’s answers. A student can take it only while their class is open. Each student gets 2 tries and the better score counts; Tech Bucks come from the first try only.'));
      if (actK) { var f = box.querySelector('[data-k="' + actK + '"]') || document.getElementById(actK); if (f) try { f.focus(); } catch (e) {} }
    }

    return {
      setClass: function (id) { if (id === cur) return; cur = id; note = { kind: '', text: '' }; watch(); draw(); },
      draw: draw
    };
  }
  window.SailFinalTeacher = { mount: mount };
})();
