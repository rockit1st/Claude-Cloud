// 🏆 Sail car Race Bracket: the shared logic and drawing (window.SailBracket), plus the students' live box on the Sail Car
// Lab hub (#sl-bracket, below Race Results).
//
// A bracket is { size: 2|4|8|16|32, slots: [entry or null (a bye)] by round-1 place, wins: [0|1|2 per match], live }.
// An entry is { name } (a group of one class) or { name, cls, cid } (Champions: a class winner, with its class).
// Only group names are stored: never codes, uids, runs or points.
// Matches are numbered round by round: round 1 is matches 0 .. size/2-1 (match i races places 2i and 2i+1), then
// round 2, and so on; the final is match size-2. wins[m] = 1 (the top name won), 2 (the bottom name won), 0 (not
// raced yet). A name with a bye moves on by itself (nothing stored). Undo clears a result and every later result
// that came from it.
// Documents: sailcar_bracket/{classId} (a class) and sailcar_champ/{teacher email, lower case} (the teacher's class
// winners), see firestore.rules. The Sail Car Teacher page (sailcar-bracket-teacher.js) makes and runs them.
// All text goes in with textContent.
(function () {
  var SIZES = [2, 4, 8, 16, 32], MAX = 32, NAME_MAX = 40, CLS_MAX = 60;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function clean(n, max) { return String(n == null ? '' : n).replace(/\s+/g, ' ').trim().slice(0, max || NAME_MAX); }
  function key(n) { return clean(n).toLowerCase(); }

  // ── logic ──
  function sizeFor(n) { var s = 2; while (s < n && s < MAX) s *= 2; return s; }
  function zeros(n) { var a = []; for (var i = 0; i < n; i++) a.push(0); return a; }
  // the seed in each round-1 place: 1 races N, 2 races N-1 ..., and 1 and 2 can only meet in the final
  function seedOrder(size) {
    var o = [1];
    while (o.length < size) { var n = o.length * 2 + 1, nx = []; o.forEach(function (s) { nx.push(s, n - s); }); o = nx; }
    return o;
  }
  function entry(e) {
    if (!e || typeof e !== 'object') return null;
    var name = clean(e.name); if (!name) return null;
    var out = { name: name };
    if (e.cid != null && /^[A-Za-z0-9]{1,40}$/.test(String(e.cid))) { out.cid = String(e.cid); out.cls = clean(e.cls, CLS_MAX) || 'Class'; }
    return out;
  }
  function same(a, b) { return !!a && !!b && a.name === b.name && (a.cid || '') === (b.cid || ''); }
  // best distance first (ties by name), then the ones with no distance in a random order
  function seedList(items, rnd) {
    rnd = rnd || Math.random;
    var has = function (x) { return typeof x.ft === 'number' && isFinite(x.ft); };
    var known = items.filter(has).sort(function (a, b) { return b.ft - a.ft || String(a.name).localeCompare(String(b.name)); });
    var unk = items.filter(function (x) { return !has(x); });
    for (var i = unk.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = unk[i]; unk[i] = unk[j]; unk[j] = t; }
    return known.concat(unk);
  }
  // a new bracket from a list in seed order (best first); the top seeds get the byes
  function seeded(list, size) {
    list = list.map(entry).filter(Boolean).slice(0, MAX);
    size = size || sizeFor(list.length);
    return { size: size, slots: seedOrder(size).map(function (s) { return list[s - 1] || null; }), wins: zeros(size - 1), live: true };
  }
  function auto(items, rnd) { return seeded(seedList(items, rnd)); }
  function blank(size) { size = SIZES.indexOf(size) >= 0 ? size : 8; var s = []; for (var i = 0; i < size; i++) s.push(null); return { size: size, slots: s, wins: zeros(size - 1), live: true }; }
  // a bracket from the database, cleaned (null when it is not one)
  function norm(raw) {
    if (!raw || typeof raw !== 'object' || SIZES.indexOf(raw.size) < 0) return null;
    var size = raw.size, sl = Array.isArray(raw.slots) ? raw.slots : [], w = Array.isArray(raw.wins) ? raw.wins : [], slots = [], wins = [];
    for (var i = 0; i < size; i++) slots.push(entry(sl[i]));
    for (var j = 0; j < size - 1; j++) wins.push(w[j] === 1 || w[j] === 2 ? w[j] : 0);
    return { size: size, slots: slots, wins: wins, live: raw.live === true };
  }
  function copy(b) { return { size: b.size, slots: b.slots.map(function (e) { return e ? entry(e) : null; }), wins: b.wins.slice(), live: !!b.live }; }
  function rounds(size) { var r = 0; while ((1 << r) < size) r++; return r; }
  // where match m is: round r (0 = round 1), number i in that round
  function where(size, m) { var r = 0, off = 0, cnt = size / 2; while (m >= off + cnt) { off += cnt; cnt /= 2; r++; } return { r: r, i: m - off, off: off, cnt: cnt }; }
  function parent(size, m) { var w = where(size, m); return w.cnt <= 1 ? -1 : w.off + w.cnt + Math.floor(w.i / 2); }
  function laterOf(size, m) { var out = [], p = parent(size, m); while (p >= 0) { out.push(p); p = parent(size, p); } return out; }

  // every match: its two sides ({t: 'team', e} | {t: 'bye'} | {t: 'wait'}), whether it can be raced, who won
  function solve(b) {
    var size = b.size, R = rounds(size), out = [], res = [];
    for (var r = 0, off = 0, prev = 0; r < R; r++) {
      var cnt = size >> (r + 1), round = [];
      for (var i = 0; i < cnt; i++) {
        var m = off + i, sides = [0, 1].map(function (s) {
          if (r === 0) { var e = b.slots[2 * i + s]; return e ? { t: 'team', e: e, place: 2 * i + s } : { t: 'bye' }; }
          return res[prev + 2 * i + s];
        });
        var a = sides[0], c = sides[1], w = b.wins[m] || 0, ready = a.t === 'team' && c.t === 'team', win, auto = false;
        if (a.t === 'wait' || c.t === 'wait') win = { t: 'wait' };
        else if (a.t === 'bye' && c.t === 'bye') win = { t: 'bye' };
        else if (a.t === 'bye') { win = c; auto = true; }
        else if (c.t === 'bye') { win = a; auto = true; }
        else win = w === 1 ? a : w === 2 ? c : { t: 'wait' };
        res[m] = win;
        round.push({ m: m, r: r, i: i, sides: sides, ready: ready, decided: ready && (w === 1 || w === 2), w: ready ? w : 0, auto: auto, win: win });
      }
      out.push(round); prev = off; off += cnt;
    }
    // no champion until at least 2 groups are in the bracket (one group alone has raced no one)
    var f = res[size - 2];
    return { rounds: out, champ: f && f.t === 'team' && filled(b) >= 2 ? f.e : null };
  }
  function champion(b) { return b ? solve(b).champ : null; }
  // how many later results an undo of match m would clear
  function laterDecided(b, m) { return laterOf(b.size, m).filter(function (p) { return b.wins[p]; }).length; }
  function undo(b, m) { b.wins[m] = 0; laterOf(b.size, m).forEach(function (p) { b.wins[p] = 0; }); return b; }
  function pick(b, m, side) { b.wins[m] = side === 1 ? 2 : 1; return b; }
  // putting an entry (or null: a bye) in round-1 place k; an entry already in another place swaps with it.
  // The results that came from either place are cleared. Returns the places touched.
  function placeOf(b, e) { for (var j = 0; j < b.slots.length; j++) if (same(b.slots[j], e)) return j; return -1; }
  function setSlotImpact(b, k, e) {
    var j = e ? placeOf(b, e) : -1, ms = [Math.floor(k / 2)];
    if (j >= 0 && j !== k) ms.push(Math.floor(j / 2));
    var seen = {}, n = 0;
    ms.forEach(function (m) { [m].concat(laterOf(b.size, m)).forEach(function (p) { if (!seen[p]) { seen[p] = 1; if (b.wins[p]) n++; } }); });
    return n;
  }
  function setSlot(b, k, e) {
    e = e ? entry(e) : null;
    var j = e ? placeOf(b, e) : -1;
    if (j === k) return b;
    if (j >= 0) { b.slots[j] = b.slots[k]; undo(b, Math.floor(j / 2)); }
    b.slots[k] = e; undo(b, Math.floor(k / 2));
    return b;
  }
  function reset(b) { b.wins = zeros(b.size - 1); return b; }
  function filled(b) { return b.slots.filter(Boolean).length; }
  function anyWins(b) { return b.wins.some(function (w) { return w; }); }
  function roundName(r, R) { return r === R - 1 ? 'Final' : r === R - 2 ? 'Semi-final' : 'Round ' + (r + 1); }

  // ── drawing ──
  var CSS = '.sb-wrap{overflow-x:auto;max-width:100%;padding:4px 2px 12px;-webkit-overflow-scrolling:touch}' +
    '.sb-wrap:focus-visible{outline:3px solid #00f5ff;outline-offset:2px}' +
    '.sb-tree{display:flex;align-items:stretch;gap:0 20px;width:max-content;min-width:100%}' +
    '.sb-round{display:flex;flex-direction:column;width:190px;flex:none}' +
    '.sb-big .sb-round{width:240px}' +
    '.sb-rh{font-family:Orbitron,sans-serif;font-size:.8rem;letter-spacing:1px;color:var(--sb-head,#00f5ff);text-align:center;margin:0 0 8px;text-transform:uppercase}' +
    '.sb-col{list-style:none;margin:0;padding:0;flex:1 1 auto;display:flex;flex-direction:column;justify-content:space-around;gap:10px}' +
    '.sb-match{display:flex;flex-direction:column;gap:4px;padding:6px;border-radius:12px;border:1px solid var(--sb-line,rgba(180,79,255,.45));background:var(--sb-bg,rgba(255,255,255,.04))}' +
    '.sb-side{display:flex;flex-direction:column;justify-content:center;min-height:44px;width:100%;padding:6px 10px;border-radius:8px;border:2px solid transparent;background:var(--sb-side,rgba(255,255,255,.07));color:var(--sb-fg,#f0e6ff);font-family:inherit;font-weight:800;font-size:1.02rem;line-height:1.25;text-align:left;overflow-wrap:anywhere}' +
    '.sb-big .sb-side{font-size:1.22rem;min-height:52px}' +
    'button.sb-side{cursor:pointer;border-color:var(--sb-pick,rgba(0,245,255,.55))}' +
    'button.sb-side:hover{background:rgba(0,245,255,.16)}' +
    'button.sb-side:focus-visible,.sb-undo:focus-visible,.sb-slot:focus-visible{outline:3px solid #00f5ff;outline-offset:2px}' +
    '.sb-side.win{background:var(--sb-winbg,rgba(64,224,128,.2));border-color:#40e080}' +
    '.sb-side.win::after{content:"\\2713  moves on";font-size:.72rem;font-weight:700;color:var(--sb-wintx,#80f0b0)}' +
    '.sb-side.lose{opacity:.5}' +
    '.sb-side.bye,.sb-side.wait{font-weight:600;font-style:italic;color:var(--sb-muted,#a898c8);background:transparent;border:1px dashed var(--sb-line,rgba(180,79,255,.45))}' +
    '.sb-side.mine{box-shadow:inset 0 0 0 3px #00f5ff}' +
    '.sb-you{display:inline-block;align-self:flex-start;margin-top:3px;padding:1px 10px;border-radius:99px;background:#00f5ff;color:#0a000f;font-size:.78rem;font-weight:800;font-style:normal}' +
    '.sb-cls{display:block;font-size:.8rem;font-weight:600;color:var(--sb-muted,#a898c8)}' +
    '.sb-undo{align-self:flex-end;min-height:36px;padding:4px 12px;border-radius:8px;border:1px solid var(--sb-line,rgba(180,79,255,.45));background:transparent;color:var(--sb-fg,#f0e6ff);font-family:inherit;font-weight:700;font-size:.85rem;cursor:pointer}' +
    '.sb-slot{width:100%;min-height:44px;padding:6px 8px;border-radius:8px;border:1px solid rgba(0,245,255,.55);background:var(--sb-field,rgba(255,255,255,.08));color:var(--sb-fg,#f0e6ff);font-family:inherit;font-size:.95rem;font-weight:700}' +
    '.sb-slot option,.sb-slot optgroup{background:#1a0035;color:#f0e6ff}' +
    '.sb-champ{padding:14px 12px;border-radius:14px;border:2px solid #f0c040;background:rgba(240,192,64,.16);text-align:center;font-weight:900;font-size:1.2rem;color:var(--sb-gold,#ffe9a8);overflow-wrap:anywhere}' +
    '.sb-big .sb-champ{font-size:1.45rem}' +
    '.sb-champ.none{border-style:dashed;font-weight:600;font-style:italic;font-size:1rem;color:var(--sb-muted,#a898c8);background:transparent}' +
    '.sb-champ .sb-cls{color:inherit;opacity:.85}';
  function css() {
    if (document.getElementById('sb-css')) return;
    var st = document.createElement('style'); st.id = 'sb-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  function nameBits(box, e, withCls) {
    box.appendChild(el('span', 'sb-nm', e.name));
    if (withCls && e.cls) box.appendChild(el('span', 'sb-cls', e.cls));
  }
  // opts: { label, big, editable (tap names, Undo), edit (round 1 as menus), slotSelect(k) -> <select>,
  //         onPick(m, side), onUndo(m), mine(entry) -> true for the student's own group }
  function render(b, opts) {
    css(); opts = opts || {};
    var s = solve(b), R = s.rounds.length, champ = s.champ, withCls = b.slots.some(function (e) { return e && e.cid; });
    var wrap = el('div', 'sb-wrap'); wrap.tabIndex = 0; wrap.setAttribute('role', 'region'); wrap.setAttribute('aria-label', opts.label || 'Race bracket');
    var tree = el('div', 'sb-tree' + (opts.big ? ' sb-big' : ''));
    s.rounds.forEach(function (round, r) {
      var col = el('div', 'sb-round'), list = el('ol', 'sb-col');
      col.appendChild(el('h4', 'sb-rh', roundName(r, R)));
      list.setAttribute('aria-label', roundName(r, R));
      round.forEach(function (mt) {
        var li = el('li', 'sb-match'); li.setAttribute('data-m', mt.m);
        li.setAttribute('aria-label', 'Race ' + (mt.m + 1));
        mt.sides.forEach(function (p, side) {
          var other = mt.sides[1 - side], d;
          if (r === 0 && opts.edit && opts.slotSelect) {
            d = el('div', 'sb-side sb-edit'); d.appendChild(opts.slotSelect(2 * mt.i + side)); li.appendChild(d); return;
          }
          if (p.t === 'team') {
            var can = opts.editable && mt.ready && !mt.decided;
            d = el(can ? 'button' : 'div', 'sb-side');
            nameBits(d, p.e, withCls);
            if (can) {
              d.type = 'button'; d.setAttribute('data-k', 'pick-' + mt.m + '-' + side);
              d.setAttribute('aria-label', p.e.name + (withCls && p.e.cls ? ' (' + p.e.cls + ')' : '') + ' won this race against ' + other.e.name);
              d.addEventListener('click', function () { opts.onPick(mt.m, side); });
            }
            if (mt.decided || mt.auto) d.classList.add(mt.win === p ? 'win' : 'lose');
            if (mt.auto && mt.win === p) d.setAttribute('title', 'Moves on with a bye');
            if (opts.mine && opts.mine(p.e)) { d.classList.add('mine'); d.appendChild(el('span', 'sb-you', 'Your group')); }
          } else {
            d = el('div', 'sb-side ' + p.t, p.t === 'bye' ? 'Bye' : '?');
            if (p.t === 'wait') d.setAttribute('aria-label', 'Not raced yet');
          }
          li.appendChild(d);
        });
        if (opts.editable && mt.decided) {
          var u = el('button', 'sb-undo', '↶ Undo'); u.type = 'button'; u.setAttribute('data-k', 'undo-' + mt.m);
          u.setAttribute('aria-label', 'Undo: ' + mt.win.e.name + ' won race ' + (mt.m + 1));
          u.addEventListener('click', function () { opts.onUndo(mt.m); });
          li.appendChild(u);
        }
        list.appendChild(li);
      });
      col.appendChild(list); tree.appendChild(col);
    });
    var cc = el('div', 'sb-round'), cl = el('div', 'sb-col');
    cc.appendChild(el('h4', 'sb-rh', '🏆 Winner'));
    var box = el('div', 'sb-champ' + (champ ? '' : ' none'));
    if (champ) { box.appendChild(el('span', null, '🏆 ')); nameBits(box, champ, withCls); if (opts.mine && opts.mine(champ)) box.appendChild(el('span', 'sb-you', 'Your group')); }
    else box.textContent = 'Not yet';
    cl.appendChild(box); cc.appendChild(cl); tree.appendChild(cc);
    wrap.appendChild(tree);
    return wrap;
  }

  var api = window.SailBracket = {
    SIZES: SIZES, MAX: MAX, sizeFor: sizeFor, seedOrder: seedOrder, seedList: seedList, seeded: seeded, auto: auto, blank: blank,
    norm: norm, copy: copy, entry: entry, same: same, solve: solve, champion: champion, laterDecided: laterDecided, undo: undo,
    pick: pick, setSlot: setSlot, setSlotImpact: setSlotImpact, placeOf: placeOf, reset: reset, filled: filled, anyWins: anyWins,
    render: render, css: css, key: key, clean: clean
  };

  // ── the students' live box on the Sail Car Lab hub (#sl-bracket) ──
  // Students: the bracket of each class they are in, and the Champions bracket of each of their teachers, when the
  // teacher has it shown (live). Teachers: their own classes' brackets and their Champions bracket, one at a time.
  // Each one is watched (onSnapshot), so a win shows up without a reload. Nothing to show (none made, none shown, old
  // rules, no class, fewer than 2 groups in it): no box at all.
  var box = document.getElementById('sl-bracket');
  if (!box || typeof firebase === 'undefined') return;
  var started = false, items = {}, order = [], isTeacher = false, myGroups = {}, pickKey = '', scrolls = {};
  function hide() { box.textContent = ''; box.style.display = 'none'; api.shown = false; }
  function savedClass() { try { return localStorage.getItem('sailClass') || ''; } catch (e) { return ''; } }
  // my group in this bracket: same class, same name, and only one place in the bracket has that name
  function mineFn(b, cid) {
    if (isTeacher) return null;
    return function (e) {
      var c = e.cid || cid, my = myGroups[c]; if (!my || my.indexOf(key(e.name)) < 0) return false;
      return b.slots.filter(function (x) { return x && (x.cid || cid) === c && key(x.name) === key(e.name); }).length === 1;
    };
  }
  function draw() {
    // a bracket is shown once it has at least 2 groups (not while the teacher is putting in the first one)
    var live = order.filter(function (k) { return items[k] && items[k].b && items[k].b.live && api.filled(items[k].b) >= 2; });
    // keep where each bracket was scrolled to
    Array.prototype.forEach.call(box.querySelectorAll('.sb-wrap[data-key]'), function (w) { scrolls[w.getAttribute('data-key')] = w.scrollLeft; });
    if (!live.length) { hide(); return; }
    var hadFocus = box.contains(document.activeElement) && document.activeElement.id === 'sl-br-sel';
    box.textContent = '';
    var c = el('section', 'sl-lb sl-br'); c.setAttribute('aria-labelledby', 'sl-br-title');
    var h = el('h2', 'sl-lb-title', '🏆 Race Bracket'); h.id = 'sl-br-title'; c.appendChild(h);
    c.appendChild(el('p', 'sl-br-help', 'The winner of each race moves on. This changes live on race day.'));
    c.appendChild(el('p', 'sl-br-swipe', 'Slide the bracket sideways to see the next races. →'));
    var show = live;
    if (isTeacher && live.length > 1) {
      var row = el('div', 'sl-lb-bar'), lbl = el('label', null, 'Show'), sel = document.createElement('select');
      lbl.setAttribute('for', 'sl-br-sel'); sel.id = 'sl-br-sel';
      live.forEach(function (k) { sel.appendChild(new Option(items[k].title, k)); });
      if (live.indexOf(pickKey) < 0) pickKey = live.indexOf('c:' + savedClass()) >= 0 ? 'c:' + savedClass() : live[0];
      sel.value = pickKey;
      sel.addEventListener('change', function () { pickKey = sel.value; draw(); var s2 = document.getElementById('sl-br-sel'); if (s2) s2.focus(); });
      row.appendChild(lbl); row.appendChild(sel); c.appendChild(row);
      show = [pickKey];
    }
    show.forEach(function (k) {
      var it = items[k];
      c.appendChild(el('h3', 'sl-br-sub', it.title));
      var champ = api.champion(it.b);
      if (champ) c.appendChild(el('p', 'sl-br-win', '🏆 Winner: ' + champ.name + (champ.cls ? ' (' + champ.cls + ')' : '')));
      var w = render(it.b, { label: it.title + ' race bracket', mine: mineFn(it.b, it.cid) });
      w.setAttribute('data-key', k);
      c.appendChild(w);
      if (scrolls[k]) w.scrollLeft = scrolls[k];
    });
    if (isTeacher) {
      var tip = el('p', 'sl-lb-tip', 'Make and run brackets on the '), a = el('a', null, 'Sail Car Teacher page');
      a.href = 'sailcar-grades.html#bracket'; tip.appendChild(a); tip.appendChild(document.createTextNode('.')); c.appendChild(tip);
    }
    box.appendChild(c); box.style.display = 'block'; api.shown = true;
    if (hadFocus) { var s3 = document.getElementById('sl-br-sel'); if (s3) s3.focus(); }
    // scrollLeft only sticks once the box is in the page
    show.forEach(function (k) { var w2 = box.querySelector('.sb-wrap[data-key="' + k + '"]'); if (w2 && scrolls[k]) w2.scrollLeft = scrolls[k]; });
  }
  function watch(k, ref, title, cid) {
    order.push(k); items[k] = { title: title, cid: cid, b: null };
    ref.onSnapshot(function (d) {
      items[k].b = d.exists ? api.norm(d.data()) : null; draw();
    }, function (e) {
      console.warn('Race Bracket not shown (' + ((e && e.code) || e) + ')');
      items[k].b = null; draw();
    });
  }
  function run(user) {
    var db = firebase.firestore();
    var role = window.TeacherRole ? window.TeacherRole.check(db, user) : Promise.resolve({ isTeacher: false });
    role.then(function (r) {
      isTeacher = !!(r && r.isTeacher);
      if (isTeacher) {
        return db.collection('classes').where('teacherEmail', '==', r.email).get().then(function (s) {
          var cl = s.docs.map(function (d) { return { classId: d.id, className: String((d.data() || {}).name || 'Class') }; })
            .sort(function (a, b) { return a.className.localeCompare(b.className); });
          cl.forEach(function (c) { watch('c:' + c.classId, db.collection('sailcar_bracket').doc(c.classId), c.className, c.classId); });
          if (cl.length) watch('t:' + r.email, db.collection('sailcar_champ').doc(r.email), 'Champions: class winners face off', '');
        });
      }
      if (typeof window.loadMyClasses !== 'function') return;
      return window.loadMyClasses(user.uid).then(function (cl) {
        cl = cl || [];
        if (!cl.length) return hide();
        var ids = {}; cl.forEach(function (c) { ids[c.classId] = true; });
        var gp = db.collection('sailcar_teams').where('members', 'array-contains', user.uid).get().then(function (s) {
          s.forEach(function (d) { var x = d.data() || {}, cid = String(x.classId || ''), n = key(x.name); if (cid && n && ids[cid]) (myGroups[cid] = myGroups[cid] || []).push(n); });
        }, function (e) { console.warn('Race Bracket: my group not read (' + ((e && e.code) || e) + ')'); });
        var teachers = [];
        var tp = Promise.all(cl.map(function (c) {
          return db.collection('classes').doc(c.classId).get().then(function (d) {
            var t = d.exists && String(d.data().teacherEmail || '').toLowerCase();
            if (t && teachers.indexOf(t) < 0) teachers.push(t);
          }, function () {});
        }));
        return Promise.all([gp, tp]).then(function () {
          cl.forEach(function (c) { watch('c:' + c.classId, db.collection('sailcar_bracket').doc(c.classId), c.className || 'My class', c.classId); });
          teachers.sort().forEach(function (t) { watch('t:' + t, db.collection('sailcar_champ').doc(t), 'Champions: class winners face off', ''); });
        });
      });
    }).catch(function (e) { console.warn('Race Bracket not shown (' + ((e && e.code) || e) + ')'); hide(); });
  }
  firebase.auth().onAuthStateChanged(function (user) {
    if (!user || started) return;
    started = true; run(user);
  });
})();
