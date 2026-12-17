// Mars Mission: the page. Built from moon-ui.js (Moon Mission's page), which it leaves untouched. The lock screen (Moon Mission
// level 10 must be done), the level list, the HUD, the pause menu, the fact card, the summary, the mission log, the keyboard and
// touch controls, the sound, the game loop, and the server records that guard the Tech Bucks.
// Three kinds of level (mars-levels.js): 'fly' (mars-fly.js + mars-fly-render.js), 'land' and 'walk' (moon-game.js + moon-render.js,
// with Mars gravity). All text goes in with textContent.
(function () {
  'use strict';
  var MG = window.MoonGame, MF = window.MarsFly, ML = window.MarsLand, LEVELS = window.MARS_LEVELS || [], TOPICS = window.MARS_TOPICS || [];
  var Q = MG.createQuestions(window.MARS_FACTS || []);
  var DT = MG.DT, VW = MG.VIEW_W, VH = MG.VIEW_H;
  var $ = function (id) { return document.getElementById(id); };
  function show(el, on) { el.hidden = !on; }
  function txt(el, s) { el.textContent = s; }
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
  function fmtTime(s) { var m = Math.floor(s / 60), r = Math.floor(s % 60); return m + ':' + (r < 10 ? '0' : '') + r; }
  function kindOf(lv) { return (lv && lv.kind) || 'walk'; }

  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var U = {
    user: null, uid: null, preview: false, opened: false, store: null, screen: 'gate',     // gate | menu | log | play
    equipped: null, avatarLoaded: false, hasPet: false, kind: '',
    levelIndex: -1, sim: null, cam: MG.createCamera(), pet: null, paused: false, overlay: null,
    gate: 'checking', actTap: false, muted: false, questionId: null, answered: false, lastResult: null
  };
  // keys: what the keyboard holds. touch: the four screen buttons (a b on the left, c d on the right); what they mean depends on the level kind.
  var keys = { left: false, right: false, up: false, down: false, jump: false, act: false }, touch = { a: 0, b: 0, c: 0, d: 0 };
  var input = { left: false, right: false, up: false, down: false, jump: false, act: false };
  function resetInput() { for (var k in keys) keys[k] = false; for (var t in touch) touch[t] = 0; U.actTap = false; clearTouchUi(); }
  var canvas = $('game'), raf = 0, last = 0, acc = 0, clock = 0, hudSeen = {};
  var renderers = {}, renderer = null, avatarParts = null;

  // ── live region: short sentences for screen readers ──
  var liveT = 0;
  function say(s) { var l = $('live'); l.textContent = ''; clearTimeout(liveT); liveT = setTimeout(function () { l.textContent = s; }, 30); }

  // ── sound: tiny blips, made only after the first key or tap; nothing breaks if the browser blocks it ──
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
    jump: function () { blip(300, 620, 0.16, 'square', 0.035); }, rock: function () { blip(900, 1500, 0.09, 'triangle', 0.05); },
    stomp: function () { blip(240, 90, 0.16, 'sawtooth', 0.06); }, hurt: function () { blip(220, 70, 0.3, 'sawtooth', 0.07); },
    fact: function () { blip(520, 780, 0.12, 'triangle', 0.06); setTimeout(function () { blip(780, 1040, 0.16, 'triangle', 0.06); }, 110); },
    oxygen: function () { blip(500, 900, 0.18, 'sine', 0.07); }, spring: function () { blip(200, 900, 0.25, 'sine', 0.06); },
    check: function () { blip(660, 880, 0.12, 'triangle', 0.05); }, pick: function () { blip(420, 640, 0.1, 'triangle', 0.05); }, door: function () { blip(300, 900, 0.3, 'sawtooth', 0.04); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { blip(f, f, 0.18, 'triangle', 0.06); }, i * 130); }); }
  };
  function applyMuteUi() {
    var m = U.muted;
    [$('btn-mute-menu'), $('p-mute')].forEach(function (b) { txt(b, (m ? '🔇 Sound: off' : '🔊 Sound: on')); b.setAttribute('aria-pressed', m ? 'true' : 'false'); });
    var hb = $('btn-mute'); txt(hb, m ? '🔇' : '🔊'); hb.setAttribute('aria-pressed', m ? 'true' : 'false'); hb.setAttribute('aria-label', m ? 'Sound off. Press to turn it on.' : 'Sound on. Press to mute.');
  }
  function toggleMute() { U.muted = !U.muted; if (U.store) U.store.setMute(U.muted); applyMuteUi(); if (!U.muted) { unlockAudio(); blip(660, 880, 0.1, 'triangle', 0.05); } }

  // ═══════════════ the gate ═══════════════
  // Mars Mission opens when the student's server record moon_runs/{uid}_l10 has "done" (Moon Mission's anti-cheating record for
  // level 10; see firestore.rules). Nothing in this browser can open it. Teachers and the owner always get in (a preview).
  function setGate(view) {
    U.gate = view;
    var title = $('gate-title'), text = $('gate-text'), text2 = $('gate-text2'), link = $('gate-link'), retry = $('gate-retry'), icon = $('gate-icon');
    show(link, false); show(retry, false); show(text2, false);
    if (view === 'checking') { txt(icon, '🛰️'); txt(title, 'Checking your Moon Mission...'); txt(text, ''); }
    else if (view === 'error') { txt(icon, '⏳'); txt(title, 'We can not check your Moon Mission right now.'); txt(text, 'Try again in a minute.'); show(retry, true); }
    else if (view === 'locked') {
      txt(icon, '🔒'); txt(title, 'Mars Mission opens after Moon Mission');
      txt(text, 'Finish Moon Mission level 10 to fly to Mars.');
      txt(text2, 'Did you finish it before? Play Moon Mission levels 6 to 10 again. Then Mars opens.'); show(text2, true);
      show(link, true);
    }
  }
  function startGate(user) {
    setGate('checking');
    var p = (window.TeacherRole && firebase.firestore) ? window.TeacherRole.check(firebase.firestore(), user) : Promise.resolve({ isTeacher: false });
    p.then(function (r) { if (r && r.isTeacher) openApp(true); else checkPass(); }, checkPass);
  }
  // a student with a teacher's "All games" pass (game-milestones.js passFor) gets every level, and still earns Tech Bucks
  function checkPass() {
    if (!GM || !GM.passFor) { checkMoon(); return; }
    GM.passFor(U.uid).then(function (on) { if (on) { U.pass = true; openApp(false); } else checkMoon(); });
  }
  function checkMoon() {
    var t = setTimeout(function () { if (!U.opened && U.gate === 'checking') setGate('error'); }, 15000);
    try {
      firebase.firestore().collection('moon_runs').doc(U.uid + '_l10').get().then(function (snap) {
        clearTimeout(t);
        var d = snap && snap.exists ? snap.data() : null;
        if (d && d.done) openApp(false); else setGate('locked');
      }, function () { clearTimeout(t); setGate('error'); });
    } catch (e) { clearTimeout(t); setGate('error'); }
  }

  // ═══════════════ opening the game ═══════════════
  function openApp(preview) {
    if (U.opened) return;
    U.opened = true; U.preview = !!preview;
    U.store = MG.createStore(U.uid, undefined, 'marsgame-');
    // later levels open at schoolwork milestones (game-milestones.js); a change re-draws the level list
    if (!U.preview && GM) GM.watch(function (w) { U.tb = w.st; if (U.screen === 'menu' && !U.overlay) showMenu(); });
    U.muted = U.store.getMute();
    applyMuteUi();
    show($('gate'), false);
    show($('preview-note'), U.preview); show($('pass-note'), !!U.pass && !U.preview);
    loadAvatar();
    showMenu();
  }
  function rendererFor(kind) {
    var k = kind === 'fly' || kind === 'land' ? kind : 'walk';
    if (!renderers[k]) {
      var maker = k === 'fly' ? window.MarsFlyRender : k === 'land' ? window.MarsLandRender : window.MoonRender;
      renderers[k] = maker.create(canvas, { reduced: reduced });
      if (avatarParts) renderers[k].setAvatar(avatarParts);
    }
    return renderers[k];
  }

  // ── the student's avatar: the same read the shop uses (avatars/{uid}); none or a failed read = the default one ──
  var SUIT = { 'outfit-shirt': '#3a8fe8', 'outfit-hoodie': '#7a5bd8', 'outfit-jersey': '#e8402a', 'outfit-labcoat': '#9fd0ff', 'outfit-overalls': '#2a6fd0', 'outfit-party': '#a64bd6', 'outfit-spacesuit': '#f2a81f', 'outfit-hero': '#d7263d', 'outfit-armor': '#f2c230' };
  function coverFor(n) { var id = n && n.hat; return id && window.MoonRender && window.MoonRender.hasCover(id) ? id : null; }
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
      U.equipped = n; U.hasPet = !!n.pet; U.avatarLoaded = true;
      var got = { head: null, pet: null }, left = n.pet ? 2 : 1;
      function done() {
        if (--left > 0) return;
        avatarParts = { head: got.head, pet: got.pet, suit: SUIT[n.outfit] || '#3a8fe8', cover: coverFor(n) };
        for (var k in renderers) renderers[k].setAvatar(avatarParts);
        U.spritesReady = true;
      }
      svgImage(AV.headSvg(n), function (img) { got.head = img; done(); });
      if (n.pet) svgImage(AV.petSvg(n.pet), function (img) { got.pet = img; done(); });
      if (U.sim && U.kind === 'walk' && U.hasPet && !U.pet) U.pet = MG.createPet(U.sim);
    }
    if (!AV || !AV.headSvg) { U.avatarLoaded = true; return; }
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

  // ═══════════════ screens ═══════════════
  function setScreen(name) {
    U.screen = name;
    show($('gate'), false); show($('menu'), name === 'menu'); show($('logview'), name === 'log'); show($('play'), name === 'play');
    document.body.classList.toggle('playing', name === 'play'); document.documentElement.classList.toggle('playing', name === 'play');
    if (name !== 'play') { window.scrollTo(0, 0); $('main').style.paddingTop = ''; }
  }
  var PART = { fly: 'Fly to Mars', land: 'Land on Mars', walk: 'Explore Mars' };
  // ── schoolwork milestones (game-milestones.js): a level needs the one before it AND enough schoolwork Tech Bucks ──
  var GM = window.GameMilestones;
  function work() { return GM ? GM.fromState(U.tb) : null; }
  function finishedBefore(i) { return !!U.store.getBest(LEVELS[i].id) || (!!GM && GM.hasKey(U.tb, 'mars_level_' + (i + 1))); }
  function workOk(i) { return !GM || finishedBefore(i) || GM.meets('mars', i, work()); }
  function levelOpen(i) { return U.preview || U.pass || (U.store.isUnlocked(LEVELS, i) && workOk(i)); }
  function showMenu() {
    stopLoop(); closeOverlay(); U.sim = null; U.pet = null;
    setScreen('menu');
    var box = $('levels'); box.textContent = '';
    var lastPart = '';
    LEVELS.forEach(function (lv, i) {
      var part = PART[kindOf(lv)];
      if (part !== lastPart) { lastPart = part; box.appendChild(mk('h3', 'section-label', part)); }
      var open = levelOpen(i), best = U.store.getBest(lv.id), byWork = !open && U.store.isUnlocked(LEVELS, i);
      var b = mk('button', 'lvl'); b.type = 'button';
      if (!open) b.setAttribute('aria-disabled', 'true');
      b.appendChild(mk('span', 'lvl-num', open ? String(i + 1) : '🔒'));
      var main = mk('span', 'lvl-main');
      main.appendChild(mk('span', 'lvl-name', lv.name)); main.appendChild(document.createElement('br'));
      main.appendChild(mk('span', 'lvl-blurb', open ? lv.blurb : byWork ? 'Locked. ' + GM.lockText('mars', i, work()) : 'Locked. Finish ' + LEVELS[i - 1].name + ' first.'));
      if (open) {
        main.appendChild(document.createElement('br'));
        var total = (lv.crates || []).length;
        main.appendChild(mk('span', 'lvl-best', best ? 'Best score ' + best.score + '  ·  Best time ' + fmtTime(best.time) + '  ·  Facts ' + best.facts + ' of ' + total : 'No score yet'));
      }
      b.appendChild(main);
      if (open) b.appendChild(mk('span', 'lvl-go', best ? 'Play again ▶' : 'Play ▶'));
      b.addEventListener('click', function () { if (open) { unlockAudio(); startLevel(i); } else say(byWork ? 'This mission is locked. ' + GM.lockText('mars', i, work()) : 'This mission is locked. Finish the one before it first.'); });
      box.appendChild(b);
    });
    show($('soon'), LEVELS.length < 10); show($('done-row'), U.store.isComplete() && LEVELS.length >= 10);
    var f = box.querySelector('.lvl:not([aria-disabled])'); if (f) safe(function () { f.focus({ preventScroll: true }); });
  }
  function renderChips(box) {
    box.textContent = '';
    MG.topicCounts(Q.all(), TOPICS, U.store.facts()).forEach(function (t) {
      var c = mk('span', 'chip' + (t.found === t.total && t.total ? ' full' : ''), t.topic + ' ' + t.found + ' of ' + t.total);
      c.setAttribute('data-topic', t.topic);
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
  // the screen buttons: [a] [b] on the left, [c] [d] on the right
  var TOUCH = {
    fly:  { a: ['▲', 'Up'], b: ['▼', 'Down'], c: null, d: ['BOOST', 'Boost'] },
    land: { a: ['◀', 'Side jet: move left'], b: ['▶', 'Side jet: move right'], c: null, d: ['THRUST', 'Main engine thrust'] },
    walk: { a: ['◀', 'Move left'], b: ['▶', 'Move right'], c: ['ACTION', 'Action'], d: ['JUMP', 'Jump'] }
  };
  function setupTouch(kind) {
    var t = TOUCH[kind] || TOUCH.walk;
    ['a', 'b', 'd'].forEach(function (k) { var b = $('t-' + k); txt(b, t[k][0]); b.setAttribute('aria-label', t[k][1]); });
    show($('t-c'), false);
  }
  function camUpdate(snap) { if (U.kind === 'fly') MF.updateCamera(U.sim, U.cam); else if (U.kind === 'land') ML.updateCamera(U.sim, U.cam); else MG.updateCamera(U.sim, U.cam, DT, snap); }
  function startLevel(i) {
    var lv = LEVELS[i]; if (!lv) return;
    closeOverlay();
    runStart(lv.id);
    U.levelIndex = i; U.kind = kindOf(lv); U.paused = false; U.answered = false;
    var known = function (id) { return !!(U.store && U.store.facts()[id]); };
    U.sim = U.kind === 'fly' ? MF.createSim(lv, { known: known }) : U.kind === 'land' ? ML.createSim(lv, { known: known }) : MG.createSim(lv, { known: known });
    U.pet = U.kind === 'walk' && U.hasPet ? MG.createPet(U.sim) : null;
    renderer = rendererFor(U.kind);
    camUpdate(true);
    hudSeen = {};
    setScreen('play');
    txt($('h-name'), (i + 1) + ': ' + lv.name); $('h-name').setAttribute('aria-label', 'Mission ' + (i + 1) + ': ' + lv.name); $('h-name').setAttribute('title', 'Mission ' + (i + 1) + ': ' + lv.name);
    var fuel = U.kind === 'fly' || U.kind === 'land';
    txt($('h-oxy-label'), fuel ? 'Fuel' : 'Oxygen'); $('h-bar').classList.toggle('fuel', fuel);
    setupTouch(U.kind); setupHud2(); fit(); renderer.setLevel(U.sim);
    updateHud(true);
    resetInput();
    acc = 0; last = 0;
    startLoop(); focusGame();
    say('Mission ' + (i + 1) + ', ' + lv.name + '. ' + (U.kind === 'fly' ? 'Steer with the up and down arrows. Go!' : U.kind === 'land' ? 'Hold the up arrow for thrust. Land softly on the pad.' : 'Go!'));
  }
  // the second HUD row: only the things this level has
  var hud2 = {};
  function setupHud2() {
    var s = U.sim, any = false, fly = U.kind !== 'walk', land = U.kind === 'land';
    function on(id, v) { show($(id), v); if (v) any = true; }
    hud2 = { sim: s, body: '', mass: 0, carry: null, cargo: -1, kind: '#', label: '', sh: -1, sp: '', wd: '' };
    on('h-grav', !fly && s.pads > 0); on('h-jump', !fly && s.pads > 0); on('h-weight', !fly && s.pads > 0); on('h-massnote', !fly && s.pads > 0);
    on('h-mass', false); on('h-case', !fly && !!s.sample); on('h-cargo', !fly && s.cargoTotal > 0);
    on('h-shields', fly); on('h-speed', fly); $('h-speed').classList.remove('bad'); on('h-wind', (land && !!s.level.wind) || (!fly && !!s.level.storm));
    show($('hud2'), any);
    show($('t-c'), !fly && !!(s.sample || s.rover || s.carvings.length));
    show($('msg'), false); show($('prompt'), false);
    clearTimeout(msgTimer);
  }
  var msgTimer = 0;
  function flash(text, ms) {
    var m = $('msg'); txt(m, text); show(m, true); say(text);
    clearTimeout(msgTimer); msgTimer = setTimeout(function () { show(m, false); }, ms || 2600);
  }
  function touchy() { return document.body.classList.contains('has-touch') || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); }
  function updateHud2() {
    var s = U.sim;
    if (U.kind === 'land') {
      var ph = s.phys, v = s.p.vy / ph.PX, ht = 'Height ' + Math.round(s.height()) + ' m';
      if (hud2.sh !== ht) { hud2.sh = ht; txt($('h-shields'), ht); $('h-shields').removeAttribute('aria-label'); }
      var safe = v <= ph.SAFE_VY / ph.PX, st = v < 0 ? 'Going up' : 'Down speed ' + v.toFixed(1) + ' m/s ' + (safe ? '✓ safe' : '✗ too fast');
      if (hud2.sp !== st) { hud2.sp = st; txt($('h-speed'), st); $('h-speed').classList.toggle('bad', !safe); }
      if (s.level.wind) {
        var w = s.wind / ph.PX, wt = 'Wind ' + (Math.abs(w) < 0.15 ? 'calm' : (w < 0 ? '← ' : '→ ') + (Math.abs(w) > 1 ? 'strong' : 'light'));
        if (hud2.wd !== wt) { hud2.wd = wt; txt($('h-wind'), wt); }
      }
      return;
    }
    if (U.kind === 'fly') {
      if (hud2.sh !== s.shields) {
        hud2.sh = s.shields; var full = s.phys.SHIELDS, t = 'Shields ';
        for (var i = 0; i < full; i++) t += i < s.shields ? '■' : '□';
        txt($('h-shields'), t); $('h-shields').setAttribute('aria-label', 'Shields: ' + s.shields + ' of ' + full);
      }
      var sp = s.boosting ? 'Speed: BOOST 🔥' : s.slowing ? 'Speed: slow' : 'Speed: cruise';
      if (hud2.sp !== sp) { hud2.sp = sp; txt($('h-speed'), sp); }
      return;
    }
    if (s.level.storm) {
      var stt = s.stormPhase === 'storm' ? '🌪 Dust storm!' : s.stormPhase === 'warn' ? '🌪 Storm coming' : 'Sky clear';
      if (hud2.wd !== stt) { hud2.wd = stt; txt($('h-wind'), stt); $('h-wind').classList.toggle('bad', s.stormPhase !== 'calm'); }
    }
    var k = s.mode === 'play' ? s.ctx.kind : '';
    if (hud2.kind !== k) {
      hud2.kind = k;
      var pr = $('prompt');
      if (k) { txt(pr, (touchy() ? 'Tap ACTION: ' : 'Press E: ') + s.ctx.label); show(pr, true); } else show(pr, false);
      var tb = $('t-c'); tb.setAttribute('data-on', k ? '1' : '0'); txt(tb, k ? s.ctx.label.toUpperCase() : 'ACTION'); tb.setAttribute('aria-label', k ? s.ctx.label : 'Action');
    }
  }
  function focusGame() { safe(function () { if (document.activeElement && document.activeElement !== canvas) document.activeElement.blur(); canvas.focus({ preventScroll: true }); }); }
  function startLoop() { if (!raf) raf = requestAnimationFrame(frame); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function running() { return U.screen === 'play' && !U.paused && !U.overlay && U.sim && (U.sim.mode === 'play' || U.sim.mode === 'crash') && document.visibilityState !== 'hidden'; }

  function frame(ts) {
    raf = requestAnimationFrame(frame);
    var now = ts / 1000, dt = last ? Math.min(0.25, now - last) : 0;
    last = now; clock = now;
    if (running()) {
      acc += dt;
      var n = 0;
      while (acc >= DT && n < 6) { tick(); acc -= DT; n++; if (!running()) { acc = 0; break; } }
      if (n === 6) acc = 0;
    } else acc = 0;
    if (U.sim) {
      if (U.pet) { renderer.pet = renderer.pet || { x: 0, y: 0, dir: 1 }; var pt = U.pet, hop = pt.hop > 0 ? Math.sin(pt.hop / 0.35 * Math.PI) * 10 : 0; renderer.pet.x = pt.x; renderer.pet.y = pt.y - hop; renderer.pet.dir = pt.dir; } else renderer.pet = null;
      renderer.draw(U.sim, U.cam, now);
    }
  }
  function readInput() {
    if (U.kind === 'fly') {
      input.up = keys.up || touch.a > 0; input.down = keys.down || touch.b > 0;
      input.right = keys.right || keys.jump || touch.d > 0; input.left = keys.left;
      input.jump = input.act = false;
    } else if (U.kind === 'land') {
      input.up = keys.up || keys.jump || touch.d > 0; input.left = keys.left || touch.a > 0; input.right = keys.right || touch.b > 0;
      input.down = input.jump = input.act = false;
    } else {
      input.left = keys.left || touch.a > 0; input.right = keys.right || touch.b > 0;
      input.jump = keys.jump || keys.up || touch.d > 0; input.act = keys.act || keys.down || touch.c > 0 || U.actTap;
      input.up = input.down = false;
    }
    U.actTap = false;
  }
  function tick() {
    var sim = U.sim;
    readInput();
    sim.step(input);
    var p = sim.p, fly = U.kind === 'fly';
    if (U.kind === 'walk') renderer.stride += Math.abs(p.vx) * DT / 11;
    if (U.pet) MG.updatePet(U.pet, sim, DT);
    var snap = false;
    for (var i = 0; i < sim.events.length; i++) {
      var e = sim.events[i];
      if (e.type === 'jump') { SFX.jump(); renderer.burst(p.x + p.w / 2, p.y + p.h, 'dust', 4); if (U.pet) MG.petHop(U.pet); }
      else if (e.type === 'rock') { SFX.rock(); renderer.burst(e.x, e.y, 'rock', 5); }
      else if (e.type === 'fuel') { SFX.oxygen(); renderer.burst(e.x, e.y, 'fuel', 8); say('Fuel can. Your fuel went up.'); }
      else if (e.type === 'fuel-low') flash('Fuel is low! Grab an orange FUEL can. Do not boost.', 3000);
      else if (e.type === 'oxygen') { SFX.oxygen(); renderer.burst(e.x, e.y, 'oxygen', 8); say('Oxygen tank. Your oxygen went up.'); }
      else if (e.type === 'stomp') { SFX.stomp(); renderer.burst(e.x + 12, e.y + 10, 'stomp', 8); renderer.shake(0.1); }
      else if (e.type === 'hurt') {
        SFX.hurt(); renderer.shake(0.22);
        if (fly) { renderer.burst(e.x, e.y, 'dust', 10); if (sim.shields > 0) say('Hit! ' + sim.shields + (sim.shields === 1 ? ' shield' : ' shields') + ' left.'); }
        else renderer.burst(p.x + p.w / 2, p.y + 10, 'hurt', 8);
      }
      else if (e.type === 'spring') { SFX.spring(); renderer.burst(p.x + p.w / 2, p.y + p.h, 'dust', 6); if (U.pet) MG.petHop(U.pet); }
      else if (e.type === 'checkpoint') { SFX.check(); if (fly) flash('Beacon reached! You come back here if you crash.', 2400); else say('Checkpoint saved.'); }
      else if (e.type === 'oxygen-low') say('Oxygen is low. Find a blue tank.');
      else if (e.type === 'respawn') {
        snap = true;
        if (U.kind === 'land') say('Try again. Your fuel tank is full.');
        else if (fly) flash(e.why === 'fuel' ? 'Out of fuel! Back to the last beacon with more fuel.' : 'Shields down! Back to the last beacon. Shields are full again.', 3200);
        else say(e.why === 'oxygen' ? 'You ran out of oxygen. Back at the last flag with a new tank.' : 'Back at the last flag.');
      }
      else if (e.type === 'crash') {
        SFX.hurt(); renderer.shake(0.5); renderer.burst(e.x, e.y, 'fire', 24); renderer.burst(e.x, e.y, 'smoke', 14);
        flash(e.why === 'missed' ? 'Crash! You missed the pad. Use ◀ ▶ to get right over it first.'
          : e.why === 'sideways' ? 'Crash! You were sliding sideways. Stop sliding before you touch down.'
          : 'Crash! You hit at ' + e.vy.toFixed(1) + ' m/s. Land at 3 m/s or less: hold THRUST to slow down.', 4200);
      }
      else if (e.type === 'crate') SFX.rock();
      else if (e.type === 'goal') SFX.win();
      else if (e.type === 'storm-warn') flash('A dust storm is coming! Find a safe spot and wait, or keep going slowly.', 3000);
      else if (e.type === 'storm') { flash('Dust storm! The wind pushes you. Do not jump over gaps now: wait for it to pass.', 4000); renderer.shake(0.2); }
      else if (e.type === 'storm-end') say('The storm is over. Go!');
      else if (e.type === 'carving') { SFX.check(); renderer.burst(p.x + p.w / 2, p.y, 'rock', 8); flash(e.text, 6500); }
      else if (e.type === 'rover') { SFX.door(); renderer.burst(p.x + p.w / 2, p.y + p.h, 'dust', 10); flash('You are driving the rover! It is fast. The closed cabin saves oxygen.', 4200); }
    }
    sim.events.length = 0;
    camUpdate(snap);
    if (snap && U.pet) MG.petSnap(U.pet, sim);
    updateHud(false);
    if (sim.mode === 'question') openQuestion(sim.pending);
    else if (sim.mode === 'done') openSummary();
  }
  function updateHud(force) {
    var s = U.sim; if (!s) return;
    var fly = U.kind !== 'walk', land = U.kind === 'land', max = land ? s.fuelMax : fly ? s.phys.FUEL_MAX : s.phys.OXY_MAX, low = land ? 20 : fly ? s.phys.FUEL_LOW : s.phys.OXY_LOW;
    var ox = Math.max(0, Math.round(fly ? s.fuel : s.oxygen)), v;
    if (force || hudSeen.ox !== ox) {
      hudSeen.ox = ox; $('h-fill').style.transform = 'scaleX(' + (ox / max).toFixed(3) + ')';
      $('h-bar').setAttribute('aria-valuenow', String(ox)); $('h-bar').classList.toggle('low', ox < low);
    }
    v = fly ? 'Stars ' + s.starsGot + ' of ' + s.starsTotal : 'Rocks ' + s.rocksGot + ' of ' + s.rocksTotal; if (force || hudSeen.r !== v) { hudSeen.r = v; txt($('h-rocks'), v); }
    v = 'Facts ' + s.factsFound + ' of ' + s.cratesTotal; if (force || hudSeen.f !== v) { hudSeen.f = v; txt($('h-facts'), v); }
    v = 'Score ' + s.score; if (force || hudSeen.s !== v) { hudSeen.s = v; txt($('h-score'), v); }
    if (force) { hud2.kind = '#'; hud2.sh = -1; hud2.sp = ''; hud2.wd = ''; }
    updateHud2();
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
      var h2 = $('hud2'), h2h = h2.hidden ? 0 : h2.offsetHeight, availH = vh - top - hud.offsetHeight - h2h - touchH - hintH - 18;
      var s = Math.min(availW / VW, availH / VH);
      if (!(s > 0.3)) s = 0.3;
      if (s >= 2) s = Math.floor(s * 2) / 2;
      w = Math.floor(VW * s); h = Math.floor(VH * s);
      hud.style.width = w + 2 + 'px'; h2.style.width = w + 2 + 'px';
    }
    renderer.resize(w, h, window.devicePixelRatio || 1);
    box.style.width = w + 'px';
  }
  window.addEventListener('resize', function () { fit(); });
  window.addEventListener('orientationchange', function () { setTimeout(fit, 150); });

  // ═══════════════ overlays ═══════════════
  function openOverlay(name, firstBtn) {
    U.overlay = name;
    resetInput();
    show($('ov-' + name), true);
    if (firstBtn) safe(function () { firstBtn.focus(); });
  }
  function closeOverlay() {
    ['pause', 'question', 'summary', 'mission', 'ending'].forEach(function (n) { show($('ov-' + n), false); });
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

  // ── pause ──
  function pauseGame() {
    if (U.screen !== 'play' || U.overlay || !U.sim || U.sim.mode !== 'play') return;
    U.paused = true; openOverlay('pause', $('p-resume'));
    say('Paused.');
  }
  function resumeGame() { U.paused = false; closeOverlay(); say('Go!'); }

  // ── the fact card ──
  function openQuestion(id) {
    var q = Q.get(id);
    if (!q) { U.sim.resume(); return; }
    U.questionId = id; U.answered = false;
    txt($('q-tag'), q.topic); txt($('q-fact'), q.fact); txt($('q-text'), q.q);
    var box = $('q-opts'); box.textContent = '';
    q.options.forEach(function (o, i) {
      var b = mk('button', 'opt'); b.type = 'button'; b.setAttribute('data-i', String(i));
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
      if (k === q.answer) { b.classList.add('ok'); b.firstChild.nextSibling.textContent = q.options[k] + '  ✓'; }
      else if (k === i) { b.classList.add('bad'); }
    });
    var fly = U.kind !== 'walk', gift = U.kind === 'land' ? '20 fuel' : fly ? U.sim.phys.FUEL_CORRECT + ' fuel' : U.sim.phys.OXY_CORRECT + ' oxygen';
    var r = $('q-result'); r.textContent = '';
    if (res.right) { r.appendChild(mk('b', null, 'Yes! ')); r.appendChild(document.createTextNode('+' + gift + '. This fact is in your Mission Log.')); }
    else {
      r.appendChild(mk('b', null, 'Not quite. ')); r.appendChild(document.createTextNode('The answer is: ' + q.options[q.answer] + '. ' + q.why + ' It is saved in your Mission Log.'));
    }
    var nx = $('q-next'); show(nx, true); safe(function () { nx.focus(); });
    renderer.burst(U.sim.p.x + 10, U.sim.p.y, res.right ? 'spark' : 'dust', res.right ? 12 : 4);
    U.sim.events.length = 0;
    updateHud(true);
  }
  function endQuestion() { if (!U.answered) return; U.questionId = null; closeOverlay(); }

  // ── level complete ──
  // Tech Bucks: 5 the first time a student finishes each Mars level (keys mars_level_1 .. mars_level_10, amountFor in firestore.rules
  // and techbucks.js). techbucks.js pays each key once per student, skips teachers, shows its own "+5 Tech Bucks!" note, and keeps a
  // refused write to try again later.
  // Anti-cheating, the same as Moon Mission levels 6-10 (see awardLevel in moon-ui.js and "Mars Mission runs" in firestore.rules):
  // starting a level writes a server start time to mars_runs/{uid}_l{k}; finishing adds "done", which the rules accept only after a
  // minimum play time and only once the level before is done (for level 1: Moon Mission level 10). The award is claimed after that
  // write, and the rules pay it only when "done" is there. A teacher preview writes nothing. Every failure is quiet.
  function runRef(k) {
    if (U.preview || !U.uid || typeof firebase === 'undefined' || !firebase.firestore) return null;
    try { return firebase.firestore().collection('mars_runs').doc(U.uid + '_l' + k); } catch (e) { return null; }
  }
  function levelNum(id) { var n = /^l([1-9]|10)$/.exec(String(id || '')); return n ? +n[1] : 0; }
  function runStart(id) {
    var k = levelNum(id), ref = k && runRef(k);
    if (!ref) return;
    try {
      ref.set({ uid: U.uid, level: k, start: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true })
        .catch(function (e) { console.warn('Mars Mission: start not saved (' + ((e && e.code) || e) + ')'); });
    } catch (e) { /* never get in the way */ }
  }
  function awardLevel(id) {
    var k = levelNum(id);
    if (!k || U.preview) return;
    function claim() {
      if (!window.TechBucks || typeof window.TechBucks.award !== 'function') return;
      try { window.TechBucks.award('mars_level_' + k, 'Finished Mars Mission level ' + k, { retryNow: true }).catch(function () {}); } catch (e) { /* never get in the way */ }
    }
    var ref = runRef(k);
    if (!ref) { claim(); return; }
    try {
      ref.update({ done: firebase.firestore.FieldValue.serverTimestamp() }).then(claim, function (e) {
        console.warn('Mars Mission: finish not saved (' + ((e && e.code) || e) + ')'); claim();
      });
    } catch (e) { claim(); }
  }
  var DONE_LINE = { l1: 'You left the Moon behind!', l2: 'You made it through the junk!', l3: 'Mars is right in front of you!',
                    l4: 'Soft landing! You are on Mars!', l5: 'Right in the crater. Nice flying!', l6: 'You beat the wind and landed on the cliff!',
                    l7: 'You made it to the Mars base!', l8: 'You found the radio tower. The strange signal is coming from far away...', l9: 'The signal is close. There are old stones everywhere...',
                    l10: 'You found the gate of an ancient city on Mars!' };
  function openSummary() {
    var sim = U.sim, r = sim.result, lv = LEVELS[U.levelIndex], next = LEVELS[U.levelIndex + 1], fly = U.kind !== 'walk';
    var m = U.store.recordResult(lv.id, r, next ? next.id : null);
    U.lastResult = { result: r, best: m.best, isNew: m.isNew };
    var rows = $('s-rows'); rows.textContent = '';
    var lines = [['Time', fmtTime(r.time)]];
    if (U.kind === 'land') lines.push(['Landing speed', r.landSpeed.toFixed(1) + ' m/s'], ['Tries', String(r.tries)]);
    lines.push([fly ? 'Stars' : 'Rocks', r.rocks + ' of ' + r.rocksTotal], ['Facts found', r.facts + ' of ' + r.factsTotal]);
    if (r.carvingsTotal) lines.push(['Carvings read', r.carvings + ' of ' + r.carvingsTotal]);
    lines.push([fly ? 'Fuel left' : 'Oxygen left', r.oxygen + '%'], ['Score', String(r.score)]);
    lines.forEach(function (row) {
      var tr = document.createElement('tr'); tr.appendChild(mk('td', null, row[0])); tr.appendChild(mk('td', null, row[1])); rows.appendChild(tr);
    });
    txt($('s-sub'), DONE_LINE[lv.id] || (lv.name + ' is done!'));
    var nb = [];
    if (m.isNew.first) nb.push('First time done! This is your personal best.'); else {
      if (m.isNew.score) nb.push('New best score!'); if (m.isNew.time) nb.push('New best time!'); if (m.isNew.facts) nb.push('More facts than ever!');
    }
    txt($('s-best'), nb.join(' '));
    awardLevel(lv.id);
    var last = !next;
    if (last && U.store && LEVELS.length >= 10) U.store.markComplete();
    var nextShut = !!next && !levelOpen(U.levelIndex + 1);
    if (nextShut) txt($('s-best'), (nb.join(' ') + ' The next mission opens at ' + GM.need('mars', U.levelIndex + 1) + ' Tech Bucks from schoolwork.').trim());
    txt($('s-next'), last ? 'What happens next? ▶' : nextShut ? 'See what opens next ▶' : 'Next mission ▶');
    show($('s-next'), !!next || (last && LEVELS.length >= 10));
    openOverlay('summary', (next || (last && LEVELS.length >= 10)) ? $('s-next') : $('s-again'));
    say('Mission complete. Score ' + r.score + '. ' + nb.join(' '));
  }

  // ── the ending (after level 10): the ruins, and "to be continued" ──
  function openEnding() {
    closeOverlay();
    openOverlay('ending', $('e-next'));
    say('To be continued. You found an ancient city on Mars. Who built it? Your next mission is coming soon.');
  }
  $('e-next').addEventListener('click', function () { openMission(); });
  $('e-levels').addEventListener('click', function () { closeOverlay(); showMenu(); });

  // ── the mission report: every mission done ──
  function openMission() {
    closeOverlay();
    renderChips($('m-topics'));
    var rows = $('m-rows'); rows.textContent = '';
    var total = 0;
    LEVELS.forEach(function (lv, i) {
      var b = U.store.getBest(lv.id), tr = document.createElement('tr');
      tr.appendChild(mk('td', null, 'Mission ' + (i + 1) + ': ' + lv.name));
      tr.appendChild(mk('td', null, b ? 'Score ' + b.score + ' · ' + fmtTime(b.time) + ' · Facts ' + b.facts + ' of ' + (lv.crates || []).length : 'Not played'));
      if (b) total += b.score;
      rows.appendChild(tr);
    });
    var tr2 = document.createElement('tr'); tr2.appendChild(mk('td', null, 'All missions')); tr2.appendChild(mk('td', null, 'Score ' + total)); rows.appendChild(tr2);
    openOverlay('mission', $('m-again'));
    say('Mission complete. You finished every mission.');
  }
  $('m-again').addEventListener('click', function () { closeOverlay(); startLevel(0); });
  $('m-levels').addEventListener('click', function () { closeOverlay(); showMenu(); });
  $('btn-report').addEventListener('click', function () { openMission(); });

  // ═══════════════ controls ═══════════════
  var KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'jump', KeyE: 'act' };
  var SCROLLERS = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, Space: 1 };
  window.addEventListener('keydown', function (e) {
    unlockAudio();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var code = e.code;
    if (U.overlay === 'ending') { if (code === 'Escape') { e.preventDefault(); closeOverlay(); showMenu(); } else if (code === 'Tab') trapTab(e, $('ov-ending')); return; }
    if (U.overlay === 'mission') { if (code === 'Escape') { e.preventDefault(); closeOverlay(); if (U.screen === 'play') showMenu(); } else if (code === 'Tab') trapTab(e, $('ov-mission')); return; }
    if (U.screen === 'play') {
      if (U.overlay === 'question') { questionKey(e); return; }
      if (U.overlay === 'pause') {
        if (code === 'Escape' || code === 'KeyP') { e.preventDefault(); resumeGame(); } else if (code === 'Tab') trapTab(e, $('ov-pause'));
        return;
      }
      if (U.overlay === 'summary') { if (code === 'Tab') trapTab(e, $('ov-summary')); return; }
      if (SCROLLERS[code]) e.preventDefault();
      var k = KEYMAP[code];
      if (k) { keys[k] = true; if (k === 'act' || k === 'down') U.actTap = true; if (document.activeElement !== canvas && document.activeElement && document.activeElement.tagName === 'BUTTON') focusGame(); }
      else if ((code === 'KeyP' || code === 'Escape') && !e.repeat) { e.preventDefault(); pauseGame(); }
    }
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
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') autoPause(); });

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
  $('btn-pause').addEventListener('click', function () { unlockAudio(); pauseGame(); });
  $('btn-mute').addEventListener('click', toggleMute); $('btn-mute-menu').addEventListener('click', toggleMute); $('p-mute').addEventListener('click', toggleMute);
  $('p-resume').addEventListener('click', resumeGame);
  $('p-restart').addEventListener('click', function () { U.paused = false; startLevel(U.levelIndex); });
  $('p-quit').addEventListener('click', function () { U.paused = false; showMenu(); });
  $('q-next').addEventListener('click', endQuestion);
  $('s-next').addEventListener('click', function () { if (LEVELS[U.levelIndex + 1]) { if (levelOpen(U.levelIndex + 1)) startLevel(U.levelIndex + 1); else showMenu(); } else openEnding(); });
  $('s-again').addEventListener('click', function () { startLevel(U.levelIndex); });
  $('s-levels').addEventListener('click', function () { showMenu(); });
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
  window.MarsUI = {
    state: function () {
      var s = U.sim;
      return { screen: U.screen, overlay: U.overlay, gate: U.gate, preview: U.preview, opened: U.opened, paused: U.paused, kind: U.kind,
               levelIndex: U.levelIndex, muted: U.muted, questionId: U.questionId, last: U.lastResult,
               sim: s ? { mode: s.mode, x: s.p.x, y: s.p.y, score: s.score, time: s.time, facts: s.factsFound, fuel: s.fuel, shields: s.shields } : null };
    },
    sim: function () { return U.sim; }
  };
})();
