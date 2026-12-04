// The "🏆 Bracket" tab of the Sail Car Teacher page (sailcar-grades.html): make and run the Race Bracket of the class
// on screen (sailcar_bracket/{classId}) and the Champions bracket of the teacher's class winners
// (sailcar_champ/{teacher email}). Uses window.SailBracket (sailcar-bracket.js) for the logic and the drawing.
//   var bt = SailBracketTeacher.mount(box, { db, me, classes: [{id, name}], groupsOf: function (classId) -> [{name, ft}] });
//   bt.setClass(classId)   the page's class picker changed (starts watching that class's bracket)
//   bt.refresh()           the groups changed (redraws the menus)
// Both brackets are watched live, so a second tab (or the projector) stays in step. Each change writes the whole
// small document (set). If the rules refuse (not published yet), the tab says "not ready yet".
(function () {
  var B = window.SailBracket;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(cls, text, fn, k) { var b = el('button', 'btn ' + (cls || ''), text); b.type = 'button'; b.addEventListener('click', fn); if (k) b.setAttribute('data-k', k); return b; }
  function ts() { return firebase.firestore.FieldValue.serverTimestamp(); }
  var CHAMP_TITLE = 'Champions: class winners face off';

  function mount(box, opts) {
    var db = opts.db, me = opts.me, classes = opts.classes || [], groupsOf = opts.groupsOf;
    var cur = '', view = 'class', edit = { class: false, champ: false }, note = { kind: '', text: '' }, status = { kind: '', text: '' };
    // st.class / st.champ: { loaded, denied, err, b (the bracket or null) }
    var st = { class: { loaded: false }, champ: { loaded: false } }, unsub = { class: null, champ: null }, scroll = {};
    try { if (localStorage.getItem('sailBrView') === 'champ') view = 'champ'; } catch (e) {}
    function className(id) { var c = classes.filter(function (x) { return x.id === id; })[0]; return c ? c.name : 'Class'; }
    function ref(kind) { return kind === 'champ' ? db.collection('sailcar_champ').doc(me) : db.collection('sailcar_bracket').doc(cur); }

    function watch(kind) {
      if (unsub[kind]) { try { unsub[kind](); } catch (e) {} unsub[kind] = null; }
      if (kind === 'class' && !cur) return;
      var s = st[kind] = { loaded: false }, id = cur;
      unsub[kind] = ref(kind).onSnapshot(function (d) {
        if (kind === 'class' && id !== cur) return;
        s.loaded = true; s.denied = false; s.err = false;
        s.b = d.exists ? B.norm(d.data()) : null;
        if (!s.b) edit[kind] = false;
        draw();
      }, function (err) {
        console.warn('Bracket not loaded (' + ((err && err.code) || err) + ')');
        s.loaded = true; s.b = null; s.denied = !!(err && err.code === 'permission-denied'); s.err = !s.denied;
        draw();
      });
    }

    // ── saving: the whole bracket in one write ──
    function docFor(kind, b) {
      var d = { teacherEmail: me, size: b.size, wins: b.wins.slice(), live: !!b.live, updatedAt: ts(),
        slots: b.slots.map(function (e) { if (!e) return null; var o = { name: e.name }; if (e.cid) { o.cls = e.cls; o.cid = e.cid; } return o; }) };
      if (kind === 'class') { d.classId = cur; d.className = String(className(cur)).slice(0, 60); }
      return d;
    }
    function say(kind, text) { status = { kind: kind, text: text }; var s = box.querySelector('#br-status'); if (s) { s.className = 'status' + (kind ? ' ' + kind : ''); s.textContent = text; } }
    function tell(kind, text) { note = { kind: kind, text: text }; var n = box.querySelector('#br-note'); if (n) { n.className = 'sl-team-msg' + (kind ? ' ' + kind : ''); n.textContent = text; } }
    function save(kind, b, done) {
      var s = st[kind]; s.b = b; draw();             // shows the change at once (the live copy follows)
      say('', 'Saving…');
      return ref(kind).set(docFor(kind, b)).then(function () { say('saved', 'Saved'); if (done) done(); }, function (err) {
        console.warn('Bracket not saved (' + ((err && err.code) || err) + ')');
        say('bad', err && err.code === 'permission-denied' ? 'Could not save (the new rules may not be published yet).' : 'Could not save. Check the Wi-Fi.');
      });
    }
    function remove(kind) {
      say('', 'Deleting…');
      return ref(kind).delete().then(function () { say('saved', 'Deleted'); }, function (err) {
        console.warn('Bracket not deleted (' + ((err && err.code) || err) + ')');
        say('bad', 'Could not delete. Check the Wi-Fi.');
      });
    }

    // ── what can go in a round-1 place ──
    // class: the groups of the class on screen; champ: every group of every class, the class winners first
    // (a name two groups share is offered once: rename one on the Groups tab, see dupNote)
    function choices(kind) {
      var out = [], seen = {}, b = st[kind] && st[kind].b;
      (kind === 'class' ? classes.filter(function (c) { return c.id === cur; }) : classes).forEach(function (c) {
        (groupsOf(c.id) || []).forEach(function (g) {
          var e = B.entry(kind === 'class' ? { name: g.name } : { name: g.name, cls: c.name, cid: c.id }), k = c.id + '|' + (e ? B.key(e.name) : '');
          if (!e) return;
          // the one already in the bracket wins (same name, other upper/lower case)
          if (seen[k] == null) { seen[k] = out.length; out.push(e); } else if (b && B.placeOf(b, e) >= 0) out[seen[k]] = e;
        });
      });
      return out;
    }
    // the names two (or more) groups share: in the class on screen, or (champ) in any of my classes
    function dupNames(kind) {
      var out = [];
      (kind === 'class' ? classes.filter(function (c) { return c.id === cur; }) : classes).forEach(function (c) {
        (groupsOf(c.id) || []).forEach(function (g) {
          var n = g.name + (kind === 'class' ? '' : ' (' + c.name + ')');
          if (g.dup && !out.some(function (x) { return B.key(x) === B.key(n); })) out.push(n);
        });
      });
      return out;
    }
    function dupText(names) {
      return (names.length === 1 ? 'Two groups are named “' + names[0] + '”.' : 'Some groups have the same name: ' + names.map(function (n) { return '“' + n + '”'; }).join(', ') + '.') +
        ' A bracket can only tell groups apart by name. Rename one on the Groups tab first.';
    }
    function dupNote(kind, body) { var d = dupNames(kind); if (d.length) body.appendChild(el('p', 'sl-team-msg bad br-dup', dupText(d))); }
    function slotSelect(kind, b, k) {
      var sel = document.createElement('select'), list = choices(kind), at = b.slots[k];
      sel.className = 'sb-slot'; sel.setAttribute('data-k', 'slot-' + k); sel.setAttribute('aria-label', 'Place ' + (k + 1) + ' in round 1');
      sel.appendChild(new Option('— Bye —', ''));
      var found = false, groups = {};
      list.forEach(function (e, i) {
        var o = new Option(e.name + (B.placeOf(b, e) >= 0 && !B.same(e, at) ? ' (in place ' + (B.placeOf(b, e) + 1) + ')' : ''), String(i));
        if (B.same(e, at) && !found) { o.selected = true; found = true; }
        if (kind === 'champ') { var g = groups[e.cid]; if (!g) { g = groups[e.cid] = document.createElement('optgroup'); g.label = e.cls; sel.appendChild(g); } g.appendChild(o); }
        else sel.appendChild(o);
      });
      if (at && !found) { var o2 = new Option(at.name + (at.cls ? ' (' + at.cls + ')' : '') + ' (not a group now)', 'keep'); o2.selected = true; sel.appendChild(o2); }
      sel.addEventListener('change', function () {
        if (sel.value === 'keep') return;
        var e = sel.value === '' ? null : list[+sel.value], s = st[kind], nb = B.copy(s.b);
        var n = B.setSlotImpact(nb, k, e);
        if (n && !window.confirm('This change clears ' + n + (n === 1 ? ' race result' : ' race results') + ' that came from this place. Go ahead?')) { draw(); return; }
        save(kind, B.setSlot(nb, k, e));
      });
      return sel;
    }

    // ── actions ──
    function autoClass() {
      var gs = (groupsOf(cur) || []).filter(function (g) { return g.real !== false; });
      if (gs.length < 2) { tell('bad', 'You need at least 2 groups. Make groups on the Groups tab.'); return; }
      var dn = dupNames('class');
      if (dn.length) { tell('bad', 'No bracket made. First rename one of the groups with the same name, on the Groups tab.'); return; }
      if (st.class.b && !window.confirm('Make a new bracket? The bracket now on screen and its winners are replaced.')) return;
      var b = B.auto(gs), cut = gs.length > B.MAX;
      edit.class = false;
      save('class', b, function () {
        var byes = b.size - B.filled(b);
        tell('good', 'Bracket made: ' + B.filled(b) + ' groups, best Race day run first' + (byes ? ', ' + byes + (byes === 1 ? ' bye' : ' byes') + ' for the top groups' : '') + '.' + (cut ? ' Only the top ' + B.MAX + ' groups fit.' : ''));
      });
    }
    function fillClass(size) {
      if (st.class.b && !window.confirm('Make a new bracket? The bracket now on screen and its winners are replaced.')) return;
      edit.class = true;
      save('class', B.blank(size), function () { tell('good', 'Pick a group (or Bye) for each place in round 1.'); });
    }
    // the champion of each of my class brackets (finished ones only)
    function classWinners() {
      return Promise.all(classes.map(function (c) {
        return db.collection('sailcar_bracket').doc(c.id).get().then(function (d) {
          var b = d.exists ? B.norm(d.data()) : null, w = B.champion(b);
          return { c: c, has: !!b, w: w };
        }, function (err) { return { c: c, has: false, w: null, err: err }; });
      }));
    }
    function autoChamp() {
      tell('', 'Finding the class winners…');
      classWinners().then(function (r) {
        var winners = r.filter(function (x) { return x.w; }), missing = r.filter(function (x) { return !x.w; });
        var miss = missing.length ? ' No winner yet: ' + missing.map(function (x) { return x.c.name + (x.has ? ' (not finished)' : ' (no bracket)'); }).join(', ') + '.' : '';
        if (winners.length < 2) { tell('bad', 'You need at least 2 class winners. Finish the class brackets first.' + miss); return; }
        if (st.champ.b && !window.confirm('Make a new Champions bracket? The one now on screen and its winners are replaced.')) { tell('', ''); return; }
        var items = winners.map(function (x) {
          var g = (groupsOf(x.c.id) || []).filter(function (y) { return y.name === x.w.name; })[0];
          return { name: x.w.name, cls: x.c.name, cid: x.c.id, ft: g ? g.ft : null };
        });
        var b = B.auto(items);
        edit.champ = false;
        save('champ', b, function () { tell('good', 'Champions bracket made with ' + winners.length + ' class winners.' + miss); });
      }, function () { tell('bad', 'Could not read the class brackets. Check the Wi-Fi.'); });
    }
    function fillChamp(size) {
      if (st.champ.b && !window.confirm('Make a new Champions bracket? The one now on screen and its winners are replaced.')) return;
      edit.champ = true;
      save('champ', B.blank(size), function () { tell('good', 'Pick a group (or Bye) for each place in round 1.'); });
    }
    // the picked button is gone after a pick (the race is decided), so the keyboard goes to that race's Undo
    function onPick(kind, m, side) { save(kind, B.pick(B.copy(st[kind].b), m, side)); focusK('undo-' + m); }
    function onUndo(kind, m) {
      var b = B.copy(st[kind].b), n = B.laterDecided(b, m);
      if (n && !window.confirm('Undo this win? It also clears ' + n + (n === 1 ? ' later result' : ' later results') + ' that came from it.')) { focusK('undo-' + m); return; }
      save(kind, B.undo(b, m));
      tell('', '');
      focusK('pick-' + m + '-0');                      // the Undo button is gone; back to the race's first name
    }

    // ── drawing ──
    function focusFirst(sel) { var e = box.querySelector(sel); if (e && !e.disabled) { e.focus(); return true; } return false; }
    function focusK(k) { return focusFirst('[data-k="' + k + '"]'); }
    function sizeSelect(id, n) {
      var sel = document.createElement('select'); sel.id = id;
      B.SIZES.forEach(function (s) { sel.appendChild(new Option(s + ' places', String(s))); });
      sel.value = String(B.sizeFor(Math.max(2, n)));
      return sel;
    }
    function setup(kind, body) {
      var isC = kind === 'class', n = isC ? (groupsOf(cur) || []).filter(function (g) { return g.real !== false; }).length : classes.length;
      body.appendChild(el('h3', 'br-h3', isC ? 'No bracket for ' + className(cur) + ' yet' : 'No Champions bracket yet'));
      body.appendChild(el('p', 'muted', isC
        ? 'Auto-generate puts the groups in order by their best Race day run: the best group races the last one. Groups with no runs go last, in a random order. If the groups do not make 2, 4, 8, 16 or 32, the top groups get a bye (they move on without racing). ' + n + (n === 1 ? ' group' : ' groups') + ' in this class.'
        : 'The winner of each class bracket races the winners of your other classes. Finish the class brackets first. Best Race day run first; a winner with no run goes last.'));
      var row = el('div', 'toolbar');
      row.appendChild(btn('go', isC ? '⚡ Auto-generate' : '🏆 Make from class winners', isC ? autoClass : autoChamp, isC ? 'auto' : 'autochamp'));
      var lbl = el('label', null, 'or'), sel = sizeSelect('br-size-' + kind, isC ? n : classes.length);
      lbl.setAttribute('for', sel.id); lbl.textContent = 'Or a blank bracket with'; sel.setAttribute('data-k', 'size');
      row.appendChild(lbl); row.appendChild(sel);
      row.appendChild(btn('', '✏️ Fill in myself', function () { (isC ? fillClass : fillChamp)(+sel.value); }, 'fill'));
      body.appendChild(row);
      dupNote(kind, body);
    }
    function bracket(kind, body) {
      var s = st[kind], b = s.b, isC = kind === 'class', title = isC ? className(cur) : CHAMP_TITLE;
      // the switch: students see it live
      var pub = el('div', 'publish'), sw = el('span', 'switch'), inp = document.createElement('input'), i = el('i');
      inp.type = 'checkbox'; inp.id = 'br-live'; inp.setAttribute('role', 'switch'); inp.checked = !!b.live; inp.setAttribute('aria-labelledby', 'br-live-lbl'); inp.setAttribute('aria-describedby', 'br-live-help'); inp.setAttribute('data-k', 'live');
      i.setAttribute('aria-hidden', 'true'); sw.appendChild(inp); sw.appendChild(i); pub.appendChild(sw);
      var txt = el('div'), lb = el('b', null, 'Students can see this bracket live'); lb.id = 'br-live-lbl'; txt.appendChild(lb);
      var help = el('span', 'muted', b.live ? 'On: students see it on the Sail Car Lab page, and each win shows up right away. They see group names only.' : 'Off: students do not see this bracket.'); help.id = 'br-live-help'; txt.appendChild(help);
      pub.appendChild(txt); body.appendChild(pub);
      inp.addEventListener('change', function () { var nb = B.copy(b); nb.live = inp.checked; save(kind, nb); });
      var champ = B.champion(b);
      var ch = el('div', 'br-champ' + (champ ? '' : ' none'));
      ch.setAttribute('role', 'status');
      ch.textContent = champ ? '🏆 ' + (isC ? className(cur) + ' champion: ' : 'Champion of all classes: ') + champ.name + (champ.cls ? ' (' + champ.cls + ')' : '')
        : B.filled(b) < 2 ? 'Put at least 2 groups in round 1.' : 'Tap the name of the group that won each race. The winner moves on.';
      body.appendChild(ch);
      var row = el('div', 'toolbar no-print');
      row.appendChild(btn(edit[kind] ? 'go' : '', edit[kind] ? '✓ Done changing round 1' : '✏️ Change round 1', function () { edit[kind] = !edit[kind]; draw(); focusK('edit'); }, 'edit'));
      var rs = btn('', '↺ Reset winners', function () {
        if (!window.confirm('Clear all the winners? The groups stay where they are.')) { focusK('reset'); return; }
        save(kind, B.reset(B.copy(b))); tell('good', 'Winners cleared.');
        if (!focusFirst('#br-tree [data-k^="pick-"]')) focusK('edit');   // Reset is disabled now
      }, 'reset');
      rs.disabled = !B.anyWins(b); row.appendChild(rs);
      row.appendChild(btn('', isC ? '⚡ Make a new one' : '🏆 Make a new one', isC ? autoClass : autoChamp, isC ? 'auto' : 'autochamp'));
      row.appendChild(btn('danger', '🗑 Delete bracket', function () {
        if (!window.confirm('Delete this bracket? Students stop seeing it. This cannot be undone.')) { focusK('delete'); return; }
        edit[kind] = false; remove(kind); tell('good', 'Bracket deleted.');
      }, 'delete'));
      body.appendChild(row);
      dupNote(kind, body);
      if (edit[kind]) body.appendChild(el('p', 'muted br-edithelp', 'Pick a group or Bye for each place in round 1. Picking a group that is already in the bracket swaps the two. Byes go next to the best groups.'));
      var w = B.render(b, { label: title + ' race bracket', big: true, editable: true, edit: edit[kind],
        slotSelect: function (k) { return slotSelect(kind, b, k); },
        onPick: function (m, side) { onPick(kind, m, side); }, onUndo: function (m) { onUndo(kind, m); } });
      w.id = 'br-tree';
      body.appendChild(w);
      if (scroll[kind + cur]) w.scrollLeft = scroll[kind + cur];
    }
    function draw() {
      // keep the keyboard and the sideways scroll where they were
      var a = document.activeElement, k = a && box.contains(a) ? a.getAttribute('data-k') || a.id : '', old = box.querySelector('#br-tree');
      if (old) scroll[view + cur] = old.scrollLeft;
      box.textContent = '';
      var head = el('div', 'sechead'); head.appendChild(el('h2', null, 'Race bracket')); box.appendChild(head);
      var tg = el('div', 'br-views'); tg.setAttribute('role', 'group'); tg.setAttribute('aria-label', 'Which bracket');
      [['class', '🏁 ' + className(cur)], ['champ', '🏆 ' + CHAMP_TITLE]].forEach(function (v) {
        var b = btn('br-view', v[1], function () { view = v[0]; try { localStorage.setItem('sailBrView', view); } catch (e) {} tell('', ''); draw(); focusK('view-' + view); }, 'view-' + v[0]);
        b.setAttribute('aria-pressed', view === v[0] ? 'true' : 'false'); tg.appendChild(b);
      });
      box.appendChild(tg);
      var bar = el('div', 'br-bar'), stt = el('span', 'status' + (status.kind ? ' ' + status.kind : ''), status.text); stt.id = 'br-status'; stt.setAttribute('role', 'status'); stt.setAttribute('aria-live', 'polite');
      bar.appendChild(stt); box.appendChild(bar);
      var n = el('div', 'sl-team-msg' + (note.kind ? ' ' + note.kind : ''), note.text); n.id = 'br-note'; n.setAttribute('role', 'status'); n.setAttribute('aria-live', 'polite'); box.appendChild(n);
      var body = el('div', 'br-body'); body.id = 'br-body'; box.appendChild(body);
      var s = st[view];
      if (!s.loaded) body.appendChild(el('div', 'state', 'Loading the bracket…'));
      else if (s.denied) {
        var d = el('div', 'state bad', 'The Race Bracket is not ready yet. The new Firestore rules have not been published. Publish the rules from the firestore.rules file, then reload this page. Nothing else is affected.');
        d.appendChild(el('br')); d.appendChild(btn('', '↻ Try again', function () { watch(view); draw(); }, 'retry')); body.appendChild(d);
      } else if (s.err) {
        var d2 = el('div', 'state bad', 'Could not load the bracket. Check the Wi-Fi.');
        d2.appendChild(el('br')); d2.appendChild(btn('', '↻ Try again', function () { watch(view); draw(); }, 'retry')); body.appendChild(d2);
      } else if (!s.b) setup(view, body);
      else bracket(view, body);
      if (k) {
        var f = box.querySelector('[data-k="' + k + '"]') || document.getElementById(k);
        if (f && box.contains(f) && !f.disabled) f.focus();
        // what had the keyboard is gone (or off): keep it in the tab rather than on the page body
        else ['#br-tree', '[data-k=auto]', '[data-k=autochamp]', '[data-k="view-' + view + '"]'].some(focusFirst);
      }
    }

    watch('champ');
    return {
      setClass: function (id) { if (id === cur) return; cur = id; edit.class = false; tell('', ''); say('', ''); watch('class'); draw(); },
      refresh: function () { if (!box.closest('[hidden]')) draw(); },
      draw: draw
    };
  }
  window.SailBracketTeacher = { mount: mount };
})();
