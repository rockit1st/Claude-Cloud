// Mars Mission 2: The Lost City. The page: the lock screen (Mars Mission level 10 must be done), the start screen, the HUD, the
// room camera, the map, saving at charging pads, the new-tool card, the pause menu, the fact card, the mission log, the keyboard
// and touch controls, the sound and the game loop. Built from mars-ui.js, which it leaves untouched.
// One big world (city-world.js) played with the Moon Mission engine (moon-game.js + moon-render.js, theme 'city', Mars gravity).
// All text goes in with textContent.
(function () {
  'use strict';
  var MG = window.MoonGame, MR = window.MoonRender, WORLD = window.CITY_WORLD, TOPICS = window.CITY_TOPICS || window.MARS_TOPICS || [];
  var Q = MG.createQuestions(window.CITY_FACTS || window.MARS_FACTS || []);   // the fact bank: city-facts.js (Manufacturing processes)
  var DT = MG.DT, VW = MG.VIEW_W, VH = MG.VIEW_H, TILE = MG.TILE;
  var $ = function (id) { return document.getElementById(id); };
  function show(el, on) { el.hidden = !on; }
  function txt(el, s) { el.textContent = s; }
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
  function fmtTime(s) { var m = Math.floor(s / 60), r = Math.floor(s % 60); return m + ':' + (r < 10 ? '0' : '') + r; }

  // the five tools, in order. Each is a manufacturing process (the first one is just a helper).
  var TOOLS = [
    { id: 'jets', name: 'Jump Jets', process: '', icon: '👟', does: 'Jump again in the air! Press JUMP a second time to go higher.', use: 'Press JUMP again while you are in the air.' },
    { id: 'drill', name: 'Rock Drill', process: 'Separating', icon: '🪨', does: 'It breaks cracked rock. Drilling is a separating process: it takes material away.', use: 'Stand next to cracked rock and press ACTION (E).' },
    { id: 'welder', name: 'Welder', process: 'Combining', icon: '🔥', does: 'It joins broken metal into a bridge. Welding is a combining process: it joins parts together.', use: 'Stand at a broken bridge and press ACTION (E).' },
    { id: 'heat', name: 'Heat Beam', process: 'Conditioning', icon: '♨️', does: 'It melts ice. Heating is a conditioning process: it changes what a material is like inside.', use: 'Stand next to ice and press ACTION (E).' },
    { id: 'shaper', name: 'Shaper', process: 'Forming', icon: '🔧', does: 'It bends metal gates open. Bending is a forming process: it changes the shape, without cutting.', use: 'Stand next to a bent gate and press ACTION (E).' }
  ];
  var TOOL_BY = {}; TOOLS.forEach(function (t) { TOOL_BY[t.id] = t; });

  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var U = {
    user: null, uid: null, preview: false, opened: false, store: null, screen: 'gate',     // gate | menu | log | play
    sim: null, cam: MG.createCamera(), pet: null, paused: false, overlay: null, hasPet: false,
    gate: 'checking', actTap: false, muted: false, questionId: null, answered: false,
    room: null, visited: {}, saveKey: '', zoneStarted: {}
  };
  var keys = { left: false, right: false, up: false, down: false, jump: false, act: false }, touch = { a: 0, b: 0, c: 0, d: 0 };
  var input = { left: false, right: false, jump: false, act: false };
  function resetInput() { for (var k in keys) keys[k] = false; for (var t in touch) touch[t] = 0; U.actTap = false; clearTouchUi(); }
  var canvas = $('game'), raf = 0, last = 0, acc = 0, hudSeen = {};
  var renderer = null, avatarParts = null, icons = null;

  // ── live region: short sentences for screen readers ──
  var liveT = 0;
  function say(s) { var l = $('live'); l.textContent = ''; clearTimeout(liveT); liveT = setTimeout(function () { l.textContent = s; }, 30); }

  // ── sound: tiny blips, made only after the first key or tap ──
  var AC = null;
  function unlockAudio() {
    if (AC !== null) { if (AC && AC.state === 'suspended') safe(function () { AC.resume(); }); return; }
    try { var C = window.AudioContext || window.webkitAudioContext; AC = C ? new C() : false; if (AC && AC.state === 'suspended') AC.resume().catch(function () {}); } catch (e) { AC = false; }
  }
  function blip(f0, f1, dur, type, vol) {
    if (!AC || U.muted) return;
    try {
      var t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'square'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      g.gain.setValueAtTime(vol || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* no sound */ }
  }
  var SFX = {
    jump: function () { blip(300, 620, 0.16, 'square', 0.035); }, jets: function () { blip(200, 900, 0.22, 'sawtooth', 0.04); },
    boost: function () { blip(90, 260, 0.5, 'sawtooth', 0.035); },
    rock: function () { blip(900, 1500, 0.09, 'triangle', 0.05); }, stomp: function () { blip(240, 90, 0.16, 'sawtooth', 0.06); },
    hurt: function () { blip(220, 70, 0.3, 'sawtooth', 0.07); }, fact: function () { blip(520, 780, 0.12, 'triangle', 0.06); setTimeout(function () { blip(780, 1040, 0.16, 'triangle', 0.06); }, 110); },
    charge: function () { blip(400, 1200, 0.3, 'sine', 0.06); }, spring: function () { blip(200, 900, 0.25, 'sine', 0.06); },
    tool: function () { [392, 523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { blip(f, f, 0.2, 'triangle', 0.06); }, i * 120); }); },
    use: function () { blip(120, 60, 0.35, 'sawtooth', 0.07); setTimeout(function () { blip(800, 300, 0.2, 'square', 0.03); }, 120); },
    nope: function () { blip(180, 140, 0.15, 'square', 0.04); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { blip(f, f, 0.18, 'triangle', 0.06); }, i * 130); }); }
  };
  function applyMuteUi() {
    var m = U.muted;
    [$('btn-mute-menu'), $('p-mute')].forEach(function (b) { txt(b, (m ? '🔇 Sound: off' : '🔊 Sound: on')); b.setAttribute('aria-pressed', m ? 'true' : 'false'); });
    var hb = $('btn-mute'); txt(hb, m ? '🔇' : '🔊'); hb.setAttribute('aria-pressed', m ? 'true' : 'false'); hb.setAttribute('aria-label', m ? 'Sound off. Press to turn it on.' : 'Sound on. Press to mute.');
  }
  function toggleMute() { U.muted = !U.muted; if (U.store) U.store.setMute(U.muted); applyMuteUi(); if (!U.muted) { unlockAudio(); blip(660, 880, 0.1, 'triangle', 0.05); } }

  // ═══════════════ the gate ═══════════════
  // The Lost City opens when the student's server record mars_runs/{uid}_l10 has "done" (Mars Mission's anti-cheating record for
  // level 10; see firestore.rules). Nothing in this browser can open it. Teachers and the owner always get in (a preview).
  function setGate(view) {
    U.gate = view;
    var title = $('gate-title'), text = $('gate-text'), text2 = $('gate-text2'), link = $('gate-link'), retry = $('gate-retry'), icon = $('gate-icon');
    show(link, false); show(retry, false); show(text2, false);
    if (view === 'checking') { txt(icon, '🛰️'); txt(title, 'Checking your Mars Mission...'); txt(text, ''); }
    else if (view === 'error') { txt(icon, '⏳'); txt(title, 'We can not check your Mars Mission right now.'); txt(text, 'Try again in a minute.'); show(retry, true); }
    else if (view === 'locked') {
      txt(icon, '🔒'); txt(title, 'The Lost City opens after Mars Mission');
      txt(text, 'Finish Mars Mission level 10 to open the gate.');
      show(link, true);
    }
    else if (view === 'work') {
      var GM = window.GameMilestones;
      txt(icon, '🔒'); txt(title, 'The Lost City opens at ' + GM.need('city') + ' Tech Bucks from schoolwork');
      txt(text, GM.lockText('city', 0, U.work));
      txt(text2, 'Earn Tech Bucks with your schoolwork: quizzes, labs, launches, races and teacher bonuses. Tech Bucks from the games do not count.'); show(text2, true);
    }
  }
  function startGate(user) {
    setGate('checking');
    var p = (window.TeacherRole && firebase.firestore) ? window.TeacherRole.check(firebase.firestore(), user) : Promise.resolve({ isTeacher: false });
    p.then(function (r) { if (r && r.isTeacher) openApp(true); else checkPass(); }, checkPass);
  }
  // a student with a teacher's "All games" pass (game-milestones.js passFor) skips Mars Mission and the milestone, and still
  // earns Tech Bucks (the zones themselves still open in order: each needs the tool from the one before)
  function checkPass() {
    var GM = window.GameMilestones;
    if (!GM || !GM.passFor) { checkMars(); return; }
    GM.passFor(U.uid).then(function (on) { if (on) { U.pass = true; openApp(false); } else checkMars(); });
  }
  function checkMars() {
    var t = setTimeout(function () { if (!U.opened && U.gate === 'checking') setGate('error'); }, 15000);
    try {
      firebase.firestore().collection('mars_runs').doc(U.uid + '_l10').get().then(function (snap) {
        clearTimeout(t);
        var d = snap && snap.exists ? snap.data() : null;
        if (d && d.done) checkWork(); else setGate('locked');
      }, function () { clearTimeout(t); setGate('error'); });
    } catch (e) { clearTimeout(t); setGate('error'); }
  }
  // Then the schoolwork milestone (game-milestones.js). A student who already started the city (a save or a zone award)
  // keeps it open.
  function startedBefore(st) {
    var GM = window.GameMilestones;
    try { if (window.localStorage.getItem('citygame-save-' + U.uid) || window.localStorage.getItem('citygame-done-' + U.uid) === '1') return true; } catch (e) { /* no storage */ }
    return !!(st && st.entries && st.entries.some(function (e) { return e && GM.isGameKey(e.key) && /^city_zone_/.test(e.key); }));
  }
  function checkWork() {
    var GM = window.GameMilestones;
    if (!GM) { openApp(false); return; }
    if (startedBefore(null)) { openApp(false); return; }
    var stop = null, t = setTimeout(function () { if (!U.opened && U.gate === 'checking') setGate('error'); }, 15000);
    stop = GM.watch(function (w) {
      if (U.opened) return;
      U.work = w.n;
      if (w.failed && w.n === null) { clearTimeout(t); setGate('error'); return; }
      if (w.n === null) return;                                    // still counting
      if (GM.meets('city', 0, w.n) || startedBefore(w.st)) { clearTimeout(t); if (stop) stop(); openApp(false); return; }
      if (!(w.st && w.st.cached)) { clearTimeout(t); setGate('work'); }  // a real "not yet" (a small number from this browser's memory could be missing awards)
    });
    if (U.opened && stop) stop();                                  // it opened on the first answer, before stop was known
  }

  // ═══════════════ opening the game ═══════════════
  function openApp(preview) {
    if (U.opened) return;
    U.opened = true; U.preview = !!preview;
    U.store = MG.createStore(U.uid, undefined, 'citygame-');
    U.saveKey = 'citygame-save-' + (U.preview ? 'preview-' : '') + U.uid;
    U.muted = U.store.getMute();
    applyMuteUi();
    show($('gate'), false);
    show($('preview-note'), U.preview); show($('pass-note'), !!U.pass && !U.preview);
    renderer = MR.create(canvas, { reduced: reduced });
    icons = safe(function () { return MR.toolIcons(2); }) || {};
    loadAvatar();
    showMenu();
  }

  // ── the student's avatar: the same read the shop uses (avatars/{uid}); none or a failed read = the default one ──
  var SUIT = { 'outfit-shirt': '#3a8fe8', 'outfit-hoodie': '#7a5bd8', 'outfit-jersey': '#e8402a', 'outfit-labcoat': '#9fd0ff', 'outfit-overalls': '#2a6fd0', 'outfit-party': '#a64bd6', 'outfit-spacesuit': '#f2a81f', 'outfit-hero': '#d7263d', 'outfit-armor': '#f2c230' };
  function coverFor(n) { var id = n && n.hat; return id && MR.hasCover(id) ? id : null; }
  function svgImage(svg, cb) {
    var img = new Image();
    img.onload = function () { cb(img); };
    img.onerror = function () { cb(null); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function loadAvatar() {
    var AV = window.Avatar;
    function apply(eq) {
      var n = AV.normalize(eq);
      U.hasPet = !!n.pet;
      var got = { head: null, pet: null }, left = n.pet ? 2 : 1;
      function done() {
        if (--left > 0) return;
        avatarParts = { head: got.head, pet: got.pet, suit: SUIT[n.outfit] || '#3a8fe8', cover: coverFor(n) };
        renderer.setAvatar(avatarParts);
      }
      svgImage(AV.headSvg(n), function (img) { got.head = img; done(); });
      if (n.pet) svgImage(AV.petSvg(n.pet), function (img) { got.pet = img; done(); });
      if (U.sim && U.hasPet && !U.pet) U.pet = MG.createPet(U.sim);
    }
    if (!AV || !AV.headSvg) return;
    var got = false;
    function once(eq) { if (got) return; got = true; safe(function () { apply(eq); }); }
    try {
      firebase.firestore().collection('avatars').doc(U.uid).get().then(function (snap) {
        var x = snap && snap.exists ? snap.data() : null;
        once(x && x.equipped ? x.equipped : null);
      }, function () { once(null); });
    } catch (e) { once(null); }
    setTimeout(function () { once(null); }, 6000);
  }

  // ═══════════════ saving ═══════════════
  // The game saves in this browser: at every charging pad, when you get a tool, use a tool, answer a fact, or find a new room.
  // You always come back at the last charging pad you touched.
  function readSave() {
    try { var raw = window.localStorage.getItem(U.saveKey), s = raw ? JSON.parse(raw) : null; return s && s.state && s.state.v === 1 ? s : null; } catch (e) { return null; }
  }
  function writeSave() {
    if (!U.sim || U.bonus) return;                 // the bonus level is short: it does not save
    var s = { world: WORLD.id, state: U.sim.saveState(), visited: Object.keys(U.visited), zones: Object.keys(U.zoneStarted), at: Date.now() };
    try { window.localStorage.setItem(U.saveKey, JSON.stringify(s)); } catch (e) { /* blocked: play on without saving */ }
  }
  function finished() { try { return window.localStorage.getItem(U.saveKey.replace('-save-', '-done-')) === '1'; } catch (e) { return false; } }
  function clearSave() { try { window.localStorage.removeItem(U.saveKey); } catch (e) { /* nothing */ } }

  // ═══════════════ screens ═══════════════
  function setScreen(name) {
    U.screen = name;
    show($('gate'), false); show($('menu'), name === 'menu'); show($('logview'), name === 'log'); show($('play'), name === 'play');
    document.body.classList.toggle('playing', name === 'play'); document.documentElement.classList.toggle('playing', name === 'play');
    if (name !== 'play') { window.scrollTo(0, 0); $('main').style.paddingTop = ''; }
  }
  function toolImg(id, cls) {
    var im = mk('img', cls); im.alt = ''; im.width = 32; im.height = 32;
    var c = icons && icons[id]; if (c) safe(function () { im.src = c.toDataURL(); });
    return im;
  }
  // the bonus level (the Keeper) opens once the Lost City is finished (or for a teacher preview or the All games switch)
  function bonusOpen() { return finished() || U.preview || !!U.pass; }
  function showMenu() {
    stopLoop(); closeOverlay(); U.sim = null; U.pet = null; U.bonus = false; WORLD = window.CITY_WORLD;
    show($('bonus-card'), bonusOpen() && !!window.CITY_KEEPER);
    var z5 = !bonusOpen() && window.CITY_KEEPER && runRef(5);       // finished on another computer: the server knows
    if (z5) safe(function () { z5.get().then(function (d) { if (d.exists && d.data().done && U.screen === 'menu') show($('bonus-card'), true); }, function () {}); });
    setScreen('menu');
    var sv = readSave(), st = sv && sv.state, have = {};
    (st && st.tools || []).forEach(function (t) { have[t] = true; });
    var box = $('tools-list'); box.textContent = '';
    TOOLS.forEach(function (t) {
      var got = !!have[t.id], li = mk('li', 'tool' + (got ? ' got' : ''));
      li.appendChild(toolImg(t.id, 'ticon'));
      var m = mk('span', 'tmain');
      m.appendChild(mk('span', 'tname', got ? t.name : '???'));
      if (got && t.process) m.appendChild(mk('span', 'tproc', t.process));
      li.appendChild(m);
      li.setAttribute('aria-label', got ? t.name + (t.process ? ', ' + t.process : '') + ': found' : 'A tool you have not found yet');
      box.appendChild(li);
    });
    var nTools = Object.keys(have).length, nRooms = sv ? (sv.visited || []).length : 0;
    show($('soon'), !!WORLD.partial);
    txt($('progress'), sv ? 'Tools ' + nTools + ' of ' + TOOLS.length + '  ·  Rooms ' + nRooms + ' of ' + WORLD.rooms.length + '  ·  Facts ' + (st.facts || 0) + '  ·  Time ' + fmtTime(st.time || 0)
      : (finished() ? '🏆 You finished the Lost City! Play again to find every rock and fact.' : 'A new adventure. Find the five tools!'));
    txt($('btn-play'), sv ? '▶ Continue' : '▶ Start');
    show($('btn-new'), !!sv);
    safe(function () { $('btn-play').focus({ preventScroll: true }); });
  }
  function renderChips(box) {
    box.textContent = '';
    MG.topicCounts(Q.all(), TOPICS, U.store.facts()).forEach(function (t) {
      var c = mk('span', 'chip' + (t.found === t.total && t.total ? ' full' : ''), t.topic + ' ' + t.found + ' of ' + t.total);
      box.appendChild(c);
    });
  }
  function showLog() {
    setScreen('log');
    var list = $('log-list'); list.textContent = '';
    var facts = U.store.facts(), found = 0;
    TOPICS.forEach(function (topic) {
      var items = Q.all().filter(function (q) { return q.topic === topic && Object.prototype.hasOwnProperty.call(facts, q.id); });
      if (!items.length) return;
      list.appendChild(mk('h3', 'log-topic', topic));
      items.forEach(function (q) {
        found++;
        var it = mk('div', 'log-item');
        it.appendChild(mk('p', null, q.fact));
        it.appendChild(mk('p', 'log-a', q.q + '  ' + q.options[q.answer]));
        it.appendChild(mk('p', 'log-mark', facts[q.id].right ? '✓ You got this one right' : 'You learned this one'));
        list.appendChild(it);
      });
    });
    txt($('log-count'), 'Facts found: ' + found + ' of ' + Q.all().length);
    renderChips($('log-topics'));
    if (!found) list.appendChild(mk('div', 'empty', 'No facts yet. Find the teal fact crates (with the white i) to collect facts.'));
    safe(function () { $('log-back').focus({ preventScroll: true }); });
  }

  // ═══════════════ playing ═══════════════
  function roomAt(sim) {
    var p = sim.p, c = Math.floor((p.x + p.w / 2) / TILE), r = Math.floor((p.y + p.h / 2) / TILE);
    for (var i = 0; i < WORLD.rooms.length; i++) { var m = WORLD.rooms[i]; if (c >= m.x && c < m.x + m.w && r >= m.y && r < m.y + m.h) return m; }
    return null;
  }
  function enterRoom(m, snap) {
    U.room = m;
    U.cam.bounds = { x: m.x * TILE, y: m.y * TILE, w: m.w * TILE, h: m.h * TILE };
    txt($('h-name'), m.name); $('h-name').setAttribute('title', m.name);
    if (!U.visited[m.id]) { U.visited[m.id] = true; if (!snap) { say('New room: ' + m.name + '.'); writeSave(); } }
    var z = zoneInfo(m.zone);                      // the first time in a zone: the server starts its clock (for the Tech Bucks)
    if (z && !U.zoneStarted[z.n] && !(U.sim && U.sim.tools[z.tool])) { U.zoneStarted[z.n] = true; runStart(z.n); writeSave(); if (!snap && z.n > 1) flash('Zone ' + z.n + ': ' + z.name + '!', 3000); }
    drawMap($('minimap'), false);
  }
  function startGame(fresh) {
    closeOverlay(); U.bonus = false; WORLD = window.CITY_WORLD;
    if (fresh) clearSave();
    var sv = fresh ? null : readSave();
    var known = function (id) { return !!(U.store && U.store.facts()[id]); };
    U.sim = MG.createSim(WORLD, { known: known });
    U.visited = {}; U.zoneStarted = {};
    if (sv) { U.sim.restore(sv.state); (sv.visited || []).forEach(function (id) { U.visited[id] = true; }); (sv.zones || []).forEach(function (n) { U.zoneStarted[n] = true; }); }
    U.pet = U.hasPet ? MG.createPet(U.sim) : null;
    U.paused = false; U.answered = false; U.room = null;
    setScreen('play');
    renderer.setLevel(U.sim);
    var m = roomAt(U.sim) || WORLD.rooms[0];
    enterRoom(m, true);
    if (!sv) writeSave();
    MG.updateCamera(U.sim, U.cam, DT, true);
    hudSeen = {}; fit(); updateHud(true);
    resetInput(); acc = 0; last = 0;
    startLoop(); focusGame();
    say(sv ? 'Welcome back. You are at your last charging pad.' : 'The Lost City. Find the five tools. Go!');
    if (!sv) flash('You are inside the Lost City! Look around. Find the tools to open new ways.', 3800);
  }
  // the bonus level: the Star Vault and the Keeper. You come in with all five tools.
  function startBonus() {
    closeOverlay(); U.bonus = true; WORLD = window.CITY_KEEPER;
    runStart(6);                                    // the server starts the fight's clock (for the 20 Tech Bucks)
    var known = function (id) { return !!(U.store && U.store.facts()[id]); };
    U.sim = MG.createSim(WORLD, { known: known });
    TOOLS.forEach(function (t) { U.sim.tools[t.id] = true; });
    U.visited = {}; U.zoneStarted = {};
    U.pet = U.hasPet ? MG.createPet(U.sim) : null;
    U.paused = false; U.answered = false; U.room = null;
    setScreen('play');
    renderer.setLevel(U.sim);
    enterRoom(roomAt(U.sim) || WORLD.rooms[0], true);
    MG.updateCamera(U.sim, U.cam, DT, true);
    hudSeen = {}; fit(); updateHud(true);
    resetInput(); acc = 0; last = 0;
    startLoop(); focusGame();
    flash('The Star Vault. Find 3 stars to make the Star Sword. Tip: press JUMP again in the air to use your Jump Jets!', 6000);
  }
  var msgTimer = 0;
  function flash(text, ms) {
    var m = $('msg'); txt(m, text); show(m, true); say(text);
    clearTimeout(msgTimer); msgTimer = setTimeout(function () { show(m, false); }, ms || 2600);
  }
  function touchy() { return document.body.classList.contains('has-touch') || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); }
  function focusGame() { safe(function () { if (document.activeElement && document.activeElement !== canvas) document.activeElement.blur(); canvas.focus({ preventScroll: true }); }); }
  function startLoop() { if (!raf) raf = requestAnimationFrame(frame); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function running() { return U.screen === 'play' && !U.paused && !U.overlay && U.sim && U.sim.mode === 'play' && document.visibilityState !== 'hidden'; }

  function frame(ts) {
    raf = requestAnimationFrame(frame);
    var now = ts / 1000, dt = last ? Math.min(0.25, now - last) : 0;
    last = now;
    if (running()) {
      acc += dt;
      var n = 0;
      while (acc >= DT && n < 6) { tick(); acc -= DT; n++; if (!running()) { acc = 0; break; } }
      if (n === 6) acc = 0;
    } else acc = 0;
    if (U.sim) {
      if (U.pet) { renderer.pet = renderer.pet || { x: 0, y: 0, dir: 1 }; var pt = U.pet, hop = pt.hop > 0 ? Math.sin(pt.hop / 0.35 * Math.PI) * 10 : 0; renderer.pet.x = pt.x; renderer.pet.y = pt.y - hop; renderer.pet.dir = pt.dir; } else renderer.pet = null;
      renderer.draw(U.sim, U.cam, now);
      drawMiniPlayer();
    }
  }
  function readInput() {
    input.left = keys.left || touch.a > 0; input.right = keys.right || touch.b > 0;
    input.jump = keys.jump || keys.up || touch.d > 0; input.act = keys.act || keys.down || touch.c > 0 || U.actTap;
    U.actTap = false;
  }
  var needSaid = '';
  function tick() {
    var sim = U.sim;
    readInput();
    var wasCtx = sim.ctx.kind;
    sim.step(input);
    var p = sim.p;
    renderer.stride += Math.abs(p.vx) * DT / 11;
    if (U.pet) MG.updatePet(U.pet, sim, DT);
    if (p.boosting && Math.round(sim.time / DT) % 4 === 0) renderer.burst(p.x + p.w / 2, p.y + p.h + 4, 'flame', 1);   // a little smoke trail from the Booster Pack
    if (input.act && wasCtx === 'need' && needSaid !== sim.ctx.label) { needSaid = sim.ctx.label; SFX.nope(); flash(sim.ctx.label + '. Keep exploring to find it!', 2600); }
    if (sim.ctx.kind !== 'need' && needSaid.indexOf('clang') !== 0) needSaid = '';
    var snap = false;
    for (var i = 0; i < sim.events.length; i++) {
      var e = sim.events[i];
      if (e.type === 'jump') { SFX.jump(); renderer.burst(p.x + p.w / 2, p.y + p.h, 'dust', 4); if (U.pet) MG.petHop(U.pet); }
      else if (e.type === 'jets') { SFX.jets(); renderer.burst(p.x + p.w / 2, p.y + p.h, 'flame', 8); }
      else if (e.type === 'boost') { SFX.boost(); renderer.burst(p.x + p.w / 2, p.y + p.h, 'flame', 6); }
      else if (e.type === 'boost-empty') { SFX.nope(); say('The Booster Pack is empty. Touch it or a charging pad to fill it.'); }
      else if (e.type === 'boost-fill') { if (!e.pad) { SFX.charge(); renderer.burst(e.x, e.y, 'flame', 10); } if (e.first) flash('Booster Pack! Jump, then keep holding JUMP to fly up for a few seconds.', 5000); else if (!e.pad) say('Booster Pack full.'); }
      else if (e.type === 'rock') { SFX.rock(); renderer.burst(e.x, e.y, 'rock', 5); }
      else if (e.type === 'oxygen') { SFX.charge(); renderer.burst(e.x, e.y, 'oxygen', 8); say('Energy cell. Your energy went up.'); }
      else if (e.type === 'stomp') { SFX.stomp(); renderer.burst(e.x + 12, e.y + 10, 'stomp', 8); renderer.shake(0.1); }
      else if (e.type === 'hurt') { SFX.hurt(); renderer.shake(0.22); renderer.burst(p.x + p.w / 2, p.y + 10, 'hurt', 8); }
      else if (e.type === 'spring') { SFX.spring(); renderer.burst(p.x + p.w / 2, p.y + p.h, 'dust', 6); }
      else if (e.type === 'charge') { SFX.charge(); renderer.burst(p.x + p.w / 2, p.y + p.h - 6, 'oxygen', 10); flash('Energy full! Game saved.', 2000); }
      else if (e.type === 'checkpoint') { writeSave(); say('Game saved.'); }
      else if (e.type === 'oxygen-low') say('Energy is low. Find a charging pad.');
      else if (e.type === 'respawn') { snap = true; say(e.why === 'oxygen' ? 'Out of energy. Back at the last charging pad.' : 'Back at the last charging pad.'); }
      else if (e.type === 'crate') SFX.rock();
      else if (e.type === 'carving') { SFX.charge(); renderer.burst(p.x + p.w / 2, p.y, 'rock', 8); flash(e.text, 6500); writeSave(); }
      else if (e.type === 'tool') { SFX.tool(); renderer.burst(e.x, e.y, 'spark', 16); renderer.flash(0.3); writeSave(); var zd = zoneOfTool(e.tool); if (zd && zd.end) zd = null; if (zd) awardZone(zd.n); openTool(e.tool, zd); }
      else if (e.type === 'guardian-fall') { renderer.shake(0.3); say('The guardian is falling!'); }
      else if (e.type === 'guardian') { SFX.stomp(); renderer.shake(0.5); renderer.burst(e.x, e.y, 'rock', 18); flash('You switched off the guardian! The way is open.', 3500); writeSave(); }
      else if (e.type === 'tool-use') { SFX.use(); renderer.shake(0.25); renderer.burst(e.x, e.y, e.tool === 'heat' ? 'oxygen' : e.tool === 'welder' ? 'spark' : 'dust', 16); writeSave(); say(TOOL_BY[e.tool].name + ': a new way is open!'); }
      else if (e.type === 'star') { SFX.tool(); renderer.burst(e.x, e.y, 'spark', 14); flash('Star ' + e.n + ' of ' + e.of + '!', 2000); }
      else if (e.type === 'sword') { SFX.win(); renderer.flash(0.5); renderer.burst(p.x + p.w / 2, p.y, 'spark', 24); flash('The 3 stars became the STAR SWORD! The gate is open. Press ACT to swing it.', 5000); }
      else if (e.type === 'keeper-wake') { SFX.stomp(); renderer.shake(0.5); flash('The Keeper wakes up! Its armor glows where it is weak. Use the right tool there. No recharging in this fight!', 5500); }
      else if (e.type === 'keeper-round') { if (!e.again) { var kt = TOOL_BY[e.tool]; flash('Round ' + e.n + ': use the ' + kt.name + ' on the glowing spots!' + (kt.process ? ' (' + kt.process + ')' : ''), 4500); } else say('Round ' + e.n + ' starts again.'); }
      else if (e.type === 'keeper-windup') say('It lifts its legs. Get ready to jump!');
      else if (e.type === 'keeper-aim') { SFX.nope(); if (e.first) flash('Its eyes glow red! A laser is coming. Get out of the red line!', 3500); }
      else if (e.type === 'keeper-laser') { SFX.jets(); renderer.shake(0.15); }
      else if (e.type === 'keeper-stomp') { SFX.stomp(); renderer.shake(0.35); renderer.burst(e.x, e.y, 'dust', 14); }
      else if (e.type === 'keeper-smash') { renderer.shake(0.4); if (!e.again) flash('It smashed the walkway! Weld its cables from a ledge or with a big jump.', 4000); }
      else if (e.type === 'keeper-fix') { SFX.use(); renderer.shake(0.2); renderer.burst(e.x, e.y, e.tool === 'heat' ? 'oxygen' : e.tool === 'welder' ? 'spark' : 'rock', 14); say(e.left ? e.left + ' more to go.' : 'Round done!'); }
      else if (e.type === 'keeper-cleared') { SFX.charge(); renderer.flash(0.3); }
      else if (e.type === 'keeper-core') { if (!e.again) flash('Its armor is gone and its core is open! Hit it with the Star Sword!', 4500); }
      else if (e.type === 'sword-swing') { /* drawn by the renderer */ }
      else if (e.type === 'sword-hit') { SFX.stomp(); renderer.burst(e.x, e.y, 'spark', 6); }
      else if (e.type === 'sword-clang') { SFX.nope(); renderer.burst(e.x, e.y, 'spark', 3); if (needSaid !== 'clang' + e.tool) { needSaid = 'clang' + e.tool; flash('Clang! The sword cannot break this armor. Use the ' + TOOL_BY[e.tool].name + '!', 3000); } }
      else if (e.type === 'keeper-down') { SFX.win(); renderer.shake(0.8); renderer.burst(e.x, e.y, 'rock', 24); flash('The Keeper is falling!', 3000); }
      else if (e.type === 'goal' && U.bonus) { SFX.win(); awardZone(6); }
      else if (e.type === 'goal') { SFX.win(); (WORLD.zones || []).forEach(function (z) { if (z.end) awardZone(z.n); }); }
    }
    sim.events.length = 0;
    var m = roomAt(sim);
    if (m && m !== U.room) enterRoom(m, false);
    MG.updateCamera(sim, U.cam, DT, snap);
    if (snap && U.pet) MG.petSnap(U.pet, sim);
    updateHud(false);
    if (sim.mode === 'question') openQuestion(sim.pending);
    else if (sim.mode === 'done') openEnd();
  }
  function updateHud(force) {
    var s = U.sim; if (!s) return;
    var max = s.phys.OXY_MAX, low = s.phys.OXY_LOW, ox = Math.max(0, Math.round(s.oxygen)), v;
    if (force || hudSeen.ox !== ox) {
      hudSeen.ox = ox; $('h-fill').style.transform = 'scaleX(' + (ox / max).toFixed(3) + ')';
      $('h-bar').setAttribute('aria-valuenow', String(ox)); $('h-bar').classList.toggle('low', ox < low);
    }
    var bst = s.boostOwned ? Math.round(s.boost / s.phys.BOOST_TIME * 100) : -1;   // the Booster Pack's fuel, once you have one
    if (force || hudSeen.b !== bst) {
      hudSeen.b = bst; show($('h-boost'), bst >= 0);
      if (bst >= 0) { $('h-bfill').style.transform = 'scaleX(' + (bst / 100).toFixed(3) + ')'; $('h-bbar').setAttribute('aria-valuenow', String(bst)); $('h-bbar').classList.toggle('low', bst < 25); }
    }
    if (force) { show($('h-rocks'), !U.bonus); show($('h-facts'), !U.bonus); }   // the bonus level has no rocks or fact crates
    v = 'Rocks ' + s.rocksGot + ' of ' + s.rocksTotal; if (force || hudSeen.r !== v) { hudSeen.r = v; txt($('h-rocks'), v); }
    v = 'Facts ' + s.factsFound + ' of ' + s.cratesTotal; if (force || hudSeen.f !== v) { hudSeen.f = v; txt($('h-facts'), v); }
    v = TOOLS.map(function (t) { return s.tools[t.id] ? 1 : 0; }).join('');
    if (force || hudSeen.t !== v) {
      hudSeen.t = v; var box = $('h-tools'); box.textContent = '';
      var names = [];
      TOOLS.forEach(function (t) { var im = toolImg(t.id, 'hticon' + (s.tools[t.id] ? '' : ' off')); box.appendChild(im); if (s.tools[t.id]) names.push(t.name); });
      box.setAttribute('aria-label', names.length ? 'Tools: ' + names.join(', ') : 'No tools yet');
    }
    var k = s.mode === 'play' ? s.ctx.kind : '';
    var lbl = k ? s.ctx.label : '';
    if (force || hudSeen.k !== k + lbl) {
      hudSeen.k = k + lbl;
      var pr = $('prompt');
      if (k) { txt(pr, k === 'need' ? '🔒 ' + lbl : (touchy() ? 'Tap ACTION: ' : 'Press E: ') + lbl); pr.classList.toggle('need', k === 'need'); show(pr, true); } else show(pr, false);
      var tb = $('t-c'); tb.setAttribute('data-on', k && k !== 'need' ? '1' : '0'); txt(tb, k && k !== 'need' ? lbl.toUpperCase() : 'ACTION'); tb.setAttribute('aria-label', k ? lbl : 'Action');
    }
  }

  // ── the map: the rooms you have found (a small one on the game, a big one in the pause menu) ──
  function drawMap(cv, big) {
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'), W = cv.width, H = cv.height, ww = WORLD.map[0].length, wh = WORLD.map.length;
    var k = Math.min((W - 8) / ww, (H - 8) / wh), ox = (W - ww * k) / 2, oy = (H - wh * k) / 2;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(5,8,16,.82)'; ctx.fillRect(0, 0, W, H);
    WORLD.rooms.forEach(function (m) {
      if (!U.visited[m.id]) return;
      var here = U.room && U.room.id === m.id;
      ctx.fillStyle = here ? 'rgba(127,247,224,.55)' : 'rgba(80,140,170,.45)';
      ctx.fillRect(ox + m.x * k + 1, oy + m.y * k + 1, m.w * k - 2, m.h * k - 2);
      ctx.strokeStyle = here ? '#7ff7e0' : '#8fb7d0'; ctx.lineWidth = big ? 2 : 1;
      ctx.strokeRect(ox + m.x * k + 1, oy + m.y * k + 1, m.w * k - 2, m.h * k - 2);
      if (big) {
        ctx.fillStyle = '#e8f6ff'; ctx.font = '600 ' + Math.max(10, Math.round(k * 1.6)) + 'px "Exo 2", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(m.name, ox + (m.x + m.w / 2) * k, oy + (m.y + m.h / 2) * k);
      }
    });
    if (U.sim) U.sim.flags.forEach(function (f) {          // charging pads in rooms you have found
      var m = null; WORLD.rooms.forEach(function (r) { if (f.c >= r.x && f.c < r.x + r.w && f.r >= r.y && f.r < r.y + r.h) m = r; });
      if (!m || !U.visited[m.id]) return;
      ctx.fillStyle = f.on ? '#5ee08a' : '#3fb0a0'; ctx.beginPath(); ctx.arc(ox + (f.c + 0.5) * k, oy + (f.r + 0.5) * k, big ? 4 : 2, 0, Math.PI * 2); ctx.fill();
    });
    cv._map = { k: k, ox: ox, oy: oy };
  }
  var miniT = 0;
  function drawMiniPlayer() {
    var cv = $('minimap'); if (!cv || !U.sim || !cv._map) return;
    miniT++; if (miniT % 6) return;
    drawMap(cv, false);
    var g = cv._map, ctx = cv.getContext('2d'), p = U.sim.p;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(g.ox + (p.x + p.w / 2) / TILE * g.k, g.oy + (p.y + p.h / 2) / TILE * g.k, 2.5, 0, Math.PI * 2); ctx.fill();
  }

  // ── fitting the stage to the window: 16:9, device pixel ratio capped at 2 ──
  function fit() {
    if (!renderer || U.screen !== 'play') return;
    var box = $('stage-box'), hud = $('hud'), vw = window.innerWidth, vh = window.innerHeight;
    var portrait = vh > vw, w = 0, h = 0, nav = document.querySelector('.topnav');
    $('main').style.paddingTop = (nav && window.getComputedStyle(nav).display !== 'none' ? nav.offsetHeight + 6 : 6) + 'px';
    var top = $('play').getBoundingClientRect().top + window.scrollY;
    var touchH = (window.getComputedStyle($('touch')).display !== 'none' && portrait) ? 120 : 0;
    var hintH = portrait ? 34 : 0;
    var availW = Math.min(vw - 16, 1400);
    for (var pass = 0; pass < 2; pass++) {
      var availH = vh - top - hud.offsetHeight - touchH - hintH - 18;
      var s = Math.min(availW / VW, availH / VH);
      if (!(s > 0.3)) s = 0.3;
      if (s >= 2) s = Math.floor(s * 2) / 2;
      w = Math.floor(VW * s); h = Math.floor(VH * s);
      hud.style.width = w + 2 + 'px';
    }
    renderer.resize(w, h, window.devicePixelRatio || 1);
    box.style.width = w + 'px';
  }
  window.addEventListener('resize', function () { fit(); });
  window.addEventListener('orientationchange', function () { setTimeout(fit, 150); });

  // ═══════════════ overlays ═══════════════
  var OVERLAYS = ['pause', 'question', 'tool', 'map', 'end', 'new', 'bend'];
  function openOverlay(name, firstBtn) {
    U.overlay = name;
    resetInput();
    show($('ov-' + name), true);
    if (firstBtn) safe(function () { firstBtn.focus(); });
  }
  function closeOverlay() {
    OVERLAYS.forEach(function (n) { show($('ov-' + n), false); });
    U.overlay = null;
    acc = 0; last = 0;
    if (U.screen === 'play') focusGame();
  }
  function trapTab(e, root) {
    var f = Array.prototype.slice.call(root.querySelectorAll('button:not([hidden]):not(:disabled)')).filter(function (b) { return b.offsetParent !== null; });
    if (!f.length) return;
    var i = f.indexOf(document.activeElement);
    if (e.shiftKey) { if (i <= 0) { f[f.length - 1].focus(); e.preventDefault(); } }
    else if (i === f.length - 1 || i < 0) { f[0].focus(); e.preventDefault(); }
  }

  function pauseGame() {
    if (U.screen !== 'play' || U.overlay || !U.sim || U.sim.mode !== 'play') return;
    U.paused = true; openOverlay('pause', $('p-resume'));
    say('Paused.');
  }
  function resumeGame() { U.paused = false; closeOverlay(); say('Go!'); }
  function openMap() {
    if (U.screen !== 'play' || !U.sim) return;
    U.paused = true;
    show($('ov-pause'), false);
    var n = Object.keys(U.visited).length;
    txt($('map-sub'), 'Rooms found: ' + n + ' of ' + WORLD.rooms.length + '. You are in: ' + (U.room ? U.room.name : '?') + '. Green dots are charging pads.');
    openOverlay('map', $('map-close'));
    drawMap($('bigmap'), true);
    var g = $('bigmap')._map, ctx = $('bigmap').getContext('2d'), p = U.sim.p;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(g.ox + (p.x + p.w / 2) / TILE * g.k, g.oy + (p.y + p.h / 2) / TILE * g.k, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1a0030'; ctx.lineWidth = 1.5; ctx.stroke();
    say('Map. ' + $('map-sub').textContent);
  }

  // ── zones: each zone ends when you find its tool ──
  // Tech Bucks: 10 the first time a student finds each zone's tool (keys city_zone_1 .. city_zone_5; amountFor in firestore.rules
  // and techbucks.js). Anti-cheating, the same as Mars Mission (see awardLevel in mars-ui.js and "The Lost City runs" in
  // firestore.rules): coming into a zone for the first time writes a server start time to city_runs/{uid}_z{k}; finding the tool
  // adds "done", which the rules accept only after a minimum time and only once the zone before is done (for zone 1: Mars
  // Mission level 10). The award is claimed after that write, and the rules pay it only when "done" is there. A teacher preview
  // writes nothing. Every failure is quiet.
  function zoneInfo(n) { var z = null; (WORLD.zones || []).forEach(function (x) { if (x.n === n) z = x; }); return z; }
  function zoneOfTool(t) { var z = null; (WORLD.zones || []).forEach(function (x) { if (x.tool === t) z = x; }); return z; }
  function runRef(k) {
    if (U.preview || !U.uid || typeof firebase === 'undefined' || !firebase.firestore) return null;
    try { return firebase.firestore().collection('city_runs').doc(U.uid + '_z' + k); } catch (e) { return null; }
  }
  function runStart(k) {
    var ref = runRef(k);
    if (!ref) return;
    try {
      ref.set({ uid: U.uid, zone: k, start: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true })
        .catch(function (e) { console.warn('Lost City: zone start not saved (' + ((e && e.code) || e) + ')'); });
    } catch (e) { /* never get in the way */ }
  }
  function awardZone(k) {
    if (U.preview) return;
    function claim() {
      if (!window.TechBucks || typeof window.TechBucks.award !== 'function') return;
      try { window.TechBucks.award('city_zone_' + k, k === 6 ? 'Beat the Keeper (Lost City bonus)' : 'Finished Lost City zone ' + k, { retryNow: true }).catch(function () {}); } catch (e) { /* never get in the way */ }
    }
    var ref = runRef(k);
    if (!ref) { claim(); return; }
    try {
      ref.update({ done: firebase.firestore.FieldValue.serverTimestamp() }).then(claim, function (e) {
        console.warn('Lost City: zone finish not saved (' + ((e && e.code) || e) + ')'); claim();
      });
    } catch (e) { claim(); }
  }

  // ── a new tool! ──
  function openTool(id, zone) {
    var t = TOOL_BY[id]; if (!t) return;
    var ic = $('t-icon'); ic.textContent = ''; ic.appendChild(toolImg(id, 'bigicon'));
    txt($('t-name'), t.name);
    show($('t-proc'), !!t.process); txt($('t-proc'), t.process ? 'Manufacturing: ' + t.process : '');
    txt($('t-does'), t.does); txt($('t-use'), t.use);
    var last = zone && WORLD.partial && !zoneInfo(zone.n + 1);
    show($('t-zone'), !!zone);
    if (zone) txt($('t-zone'), '🏆 Zone ' + zone.n + ' done: ' + zone.name + '!' + (last ? ' Zone ' + (zone.n + 1) + ' is coming soon.' : ''));
    openOverlay('tool', $('t-ok'));
    say('New tool! ' + t.name + '. ' + t.does + ' ' + t.use + (zone ? ' ' + $('t-zone').textContent : ''));
  }

  // ── the fact card ──
  function openQuestion(id) {
    var q = Q.get(id);
    if (!q) { U.sim.resume(); return; }
    U.questionId = id; U.answered = false;
    txt($('q-tag'), q.topic); txt($('q-fact'), q.fact); txt($('q-text'), q.q);
    var box = $('q-opts'); box.textContent = '';
    q.options.forEach(function (o, i) {
      var b = mk('button', 'opt'); b.type = 'button';
      b.appendChild(mk('span', 'n', String(i + 1))); b.appendChild(mk('span', 't', o));
      b.addEventListener('click', function () { answer(i); });
      box.appendChild(b);
    });
    txt($('q-result'), ''); show($('q-next'), false);
    openOverlay('question', box.firstChild);
    say('Fact crate. ' + q.topic + '. ' + q.fact + ' Question: ' + q.q);
  }
  function answer(i) {
    if (U.answered || !U.sim || !U.questionId) return;
    var q = Q.get(U.questionId); if (!q) return;
    U.answered = true;
    var res = U.sim.answer(q, i);
    U.store.addFact(q.id, res.right);
    SFX.fact();
    var btns = $('q-opts').querySelectorAll('.opt');
    Array.prototype.forEach.call(btns, function (b, k) {
      b.disabled = true;
      if (k === q.answer) { b.classList.add('ok'); b.lastChild.textContent = q.options[k] + '  ✓'; }
      else if (k === i) b.classList.add('bad');
    });
    var r = $('q-result'); r.textContent = '';
    if (res.right) { r.appendChild(mk('b', null, 'Yes! ')); r.appendChild(document.createTextNode(U.bonus ? 'Right! This fact is in your Mission Log.' : '+' + U.sim.phys.OXY_CORRECT + ' energy. This fact is in your Mission Log.')); }
    else { r.appendChild(mk('b', null, 'Not quite. ')); r.appendChild(document.createTextNode('The answer is: ' + q.options[q.answer] + '. ' + q.why + ' It is saved in your Mission Log.')); }
    var nx = $('q-next'); show(nx, true); safe(function () { nx.focus(); });
    renderer.burst(U.sim.p.x + 10, U.sim.p.y, res.right ? 'spark' : 'dust', res.right ? 12 : 4);
    U.sim.events.length = 0;
    writeSave();
    updateHud(true);
  }
  function endQuestion() { if (!U.answered) return; U.questionId = null; closeOverlay(); }

  // ── the way out: the Builders' Hall, the end of the story (for now) ──
  function openEnd() {
    if (U.bonus) { openBonusEnd(); return; }
    var r = U.sim.result, rows = $('end-rows'); rows.textContent = '';
    [['Time', fmtTime(r.time)], ['Tools', TOOLS.filter(function (t) { return U.sim.tools[t.id]; }).length + ' of ' + TOOLS.length],
     ['Rooms', Object.keys(U.visited).length + ' of ' + WORLD.rooms.length], ['Rocks', r.rocks + ' of ' + r.rocksTotal],
     ['Facts found', r.facts + ' of ' + r.factsTotal], ['Score', String(r.score)]].forEach(function (row) {
      var tr = document.createElement('tr'); tr.appendChild(mk('td', null, row[0])); tr.appendChild(mk('td', null, row[1])); rows.appendChild(tr);
    });
    clearSave();
    try { window.localStorage.setItem(U.saveKey.replace('-save-', '-done-'), '1'); } catch (e) { /* nothing */ }
    openOverlay('end', $('end-menu'));
    say($('end-h').textContent + ' ' + Array.prototype.map.call($('ov-end').querySelectorAll('p'), function (x) { return x.textContent; }).join(' ') + ' Score ' + r.score + '.');
  }

  function openBonusEnd() {
    var r = U.sim.result, rows = $('bend-rows'); rows.textContent = '';
    [['Time', fmtTime(r.time)], ['Energy left', r.oxygen + ' of 100'], ['Questions right', U.sim.factsRight + ' of ' + U.sim.factsFound], ['Score', String(r.score)]].forEach(function (row) {
      var tr = document.createElement('tr'); tr.appendChild(mk('td', null, row[0])); tr.appendChild(mk('td', null, row[1])); rows.appendChild(tr);
    });
    openOverlay('bend', $('bend-menu'));
    say($('bend-h').textContent + ' ' + Array.prototype.map.call($('ov-bend').querySelectorAll('p'), function (x) { return x.textContent; }).join(' '));
  }

  // ═══════════════ controls ═══════════════
  var KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'jump', KeyE: 'act' };
  var SCROLLERS = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, Space: 1 };
  window.addEventListener('keydown', function (e) {
    unlockAudio();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var code = e.code;
    if (U.overlay === 'new') { if (code === 'Escape') { e.preventDefault(); closeOverlay(); } else if (code === 'Tab') trapTab(e, $('ov-new')); return; }
    if (U.screen !== 'play') return;
    if (U.overlay === 'question') { questionKey(e); return; }
    if (U.overlay === 'pause') { if (code === 'Escape' || code === 'KeyP') { e.preventDefault(); resumeGame(); } else if (code === 'KeyM') { e.preventDefault(); openMap(); } else if (code === 'Tab') trapTab(e, $('ov-pause')); return; }
    if (U.overlay === 'map') { if (code === 'Escape' || code === 'KeyM' || code === 'KeyP') { e.preventDefault(); resumeGame(); } else if (code === 'Tab') trapTab(e, $('ov-map')); return; }
    if (U.overlay === 'tool') { if (code === 'Escape' || code === 'Enter' || code === 'Space') { e.preventDefault(); closeOverlay(); } else if (code === 'Tab') trapTab(e, $('ov-tool')); return; }
    if (U.overlay === 'end') { if (code === 'Tab') trapTab(e, $('ov-end')); return; }
    if (U.overlay === 'bend') { if (code === 'Tab') trapTab(e, $('ov-bend')); return; }
    if (SCROLLERS[code]) e.preventDefault();
    var k = KEYMAP[code];
    if (k) { keys[k] = true; if (k === 'act' || k === 'down') U.actTap = true; if (document.activeElement !== canvas && document.activeElement && document.activeElement.tagName === 'BUTTON') focusGame(); }
    else if ((code === 'KeyP' || code === 'Escape') && !e.repeat) { e.preventDefault(); pauseGame(); }
    else if (code === 'KeyM' && !e.repeat) { e.preventDefault(); openMap(); }
  }, { passive: false });
  window.addEventListener('keyup', function (e) {
    var k = KEYMAP[e.code];
    if (k) { keys[k] = false; if (U.screen === 'play' && SCROLLERS[e.code]) e.preventDefault(); }
  }, { passive: false });
  function questionKey(e) {
    var code = e.code, btns = Array.prototype.slice.call($('q-opts').querySelectorAll('.opt'));
    if (code === 'Tab') { trapTab(e, $('ov-question')); return; }
    if (!U.answered) {
      var d = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[code];
      if (d !== undefined) { e.preventDefault(); answer(d); return; }
      var i = btns.indexOf(document.activeElement);
      if (code === 'ArrowDown' || code === 'ArrowRight') { e.preventDefault(); btns[(i + 1 + btns.length) % btns.length].focus(); }
      else if (code === 'ArrowUp' || code === 'ArrowLeft') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
      else if (code === 'Enter' && i < 0) { e.preventDefault(); btns[0].focus(); }
    } else if (code === 'Escape') { e.preventDefault(); endQuestion(); }
  }
  function autoPause() { resetInput(); if (U.screen === 'play' && !U.overlay) pauseGame(); }
  window.addEventListener('blur', autoPause);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { autoPause(); if (U.sim) writeSave(); } });

  // touch buttons: pointer events, so two fingers work at once
  function clearTouchUi() { ['t-a', 't-b', 't-c', 't-d'].forEach(function (id) { $(id).classList.remove('on'); }); }
  function bindTouch(name) {
    var b = $('t-' + name), ids = {};
    function down(e) { unlockAudio(); document.body.classList.add('has-touch'); e.preventDefault(); if (!ids[e.pointerId]) { ids[e.pointerId] = 1; touch[name]++; b.classList.add('on'); if (name === 'c') U.actTap = true; } safe(function () { b.setPointerCapture(e.pointerId); }); }
    function up(e) { if (ids[e.pointerId]) { delete ids[e.pointerId]; touch[name] = Math.max(0, touch[name] - 1); if (!touch[name]) b.classList.remove('on'); } }
    b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    b.addEventListener('keydown', function (e) { if (e.code === 'Space' || e.code === 'Enter') e.preventDefault(); });
  }
  ['a', 'b', 'c', 'd'].forEach(bindTouch);
  canvas.addEventListener('touchstart', function (e) { document.body.classList.add('has-touch'); e.preventDefault(); }, { passive: false });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('pointerdown', function () { unlockAudio(); focusGame(); });

  // buttons
  $('btn-play').addEventListener('click', function () { unlockAudio(); startGame(false); });
  $('btn-new').addEventListener('click', function () { openOverlay('new', $('new-no')); });
  $('new-yes').addEventListener('click', function () { closeOverlay(); unlockAudio(); startGame(true); });
  $('new-no').addEventListener('click', function () { closeOverlay(); safe(function () { $('btn-play').focus(); }); });
  $('btn-pause').addEventListener('click', function () { unlockAudio(); pauseGame(); });
  $('btn-map').addEventListener('click', function () { unlockAudio(); if (!U.overlay) openMap(); });
  $('btn-mute').addEventListener('click', toggleMute); $('btn-mute-menu').addEventListener('click', toggleMute); $('p-mute').addEventListener('click', toggleMute);
  $('p-resume').addEventListener('click', resumeGame);
  $('p-map').addEventListener('click', openMap);
  $('p-quit').addEventListener('click', function () { U.paused = false; writeSave(); showMenu(); });
  $('map-close').addEventListener('click', resumeGame);
  $('t-ok').addEventListener('click', function () { closeOverlay(); });
  $('q-next').addEventListener('click', endQuestion);
  $('end-menu').addEventListener('click', function () { showMenu(); });
  $('end-bonus').addEventListener('click', function () { unlockAudio(); startBonus(); });
  $('bend-menu').addEventListener('click', function () { showMenu(); });
  $('btn-bonus').addEventListener('click', function () { unlockAudio(); startBonus(); });
  $('btn-log').addEventListener('click', showLog);
  $('log-back').addEventListener('click', showMenu);
  $('gate-retry').addEventListener('click', function () { window.location.reload(); });

  // ═══════════════ start ═══════════════
  firebase.auth().onAuthStateChanged(function (user) {
    if (!user || U.uid === user.uid) return;
    U.user = user; U.uid = user.uid;
    startGate(user);
  });

  // a small window for checks (reads only)
  window.CityUI = {
    state: function () {
      var s = U.sim;
      return { screen: U.screen, overlay: U.overlay, gate: U.gate, preview: U.preview, opened: U.opened, paused: U.paused, room: U.room && U.room.id,
               visited: Object.keys(U.visited), muted: U.muted, questionId: U.questionId,
               sim: s ? { mode: s.mode, x: s.p.x, y: s.p.y, score: s.score, time: s.time, facts: s.factsFound, oxygen: s.oxygen, tools: Object.keys(s.tools) } : null };
    },
    sim: function () { return U.sim; }
  };
})();
