// Moon Mission: the page. The lock screen (the Tech Bucks gate), the level list, the HUD, the pause menu, the fact card, the
// summary, the mission log, the keyboard and touch controls, the sound, and the game loop. The rules live in moon-game.js and
// the drawing in moon-render.js. All text goes in with textContent.
(function () {
  'use strict';
  var MG = window.MoonGame, LEVELS = window.MOON_LEVELS || [], TOPICS = window.MOON_TOPICS || [];
  var Q = MG.createQuestions(window.MOON_FACTS || []);
  var DT = MG.DT, VW = MG.VIEW_W, VH = MG.VIEW_H;
  var $ = function (id) { return document.getElementById(id); };
  function show(el, on) { el.hidden = !on; }
  function txt(el, s) { el.textContent = s; }
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
  function fmtTime(s) { var m = Math.floor(s / 60), r = Math.floor(s % 60); return m + ':' + (r < 10 ? '0' : '') + r; }

  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var U = {                                          // everything the page knows (also read by the tests through MoonUI.state())
    user: null, uid: null, preview: false, opened: false, store: null, screen: 'gate',     // gate | menu | log | play
    equipped: null, avatarLoaded: false, hasPet: false,
    levelIndex: -1, sim: null, cam: MG.createCamera(), pet: null, paused: false, overlay: null,           // overlay: null | pause | question | summary
    gate: 'counting', waited: false, actTap: false, tb: null, muted: false, questionId: null, answered: false, lastResult: null
  };
  var keys = { left: false, right: false, jump: false, act: false }, touch = { left: 0, right: 0, jump: 0, act: 0 }, input = { left: false, right: false, jump: false, act: false };
  function resetInput() { keys.left = keys.right = keys.jump = keys.act = false; touch.left = touch.right = touch.jump = touch.act = 0; clearTouchUi(); }
  var renderer = null, canvas = $('game'), raf = 0, last = 0, acc = 0, clock = 0, hudSeen = {};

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
    if (U.muted || !AC) return;
    try {
      var t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'square'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* no sound: fine */ }
  }
  var SFX = {
    jump: function () { blip(300, 620, 0.16, 'square', 0.035); }, rock: function () { blip(900, 1500, 0.09, 'triangle', 0.05); },
    stomp: function () { blip(240, 90, 0.16, 'sawtooth', 0.06); }, hurt: function () { blip(220, 70, 0.3, 'sawtooth', 0.07); },
    fact: function () { blip(520, 780, 0.12, 'triangle', 0.06); setTimeout(function () { blip(780, 1040, 0.16, 'triangle', 0.06); }, 110); },
    oxygen: function () { blip(500, 900, 0.18, 'sine', 0.07); }, spring: function () { blip(200, 900, 0.25, 'sine', 0.06); },
    check: function () { blip(660, 880, 0.12, 'triangle', 0.05); }, grav: function () { blip(180, 520, 0.28, 'sine', 0.06); }, pick: function () { blip(420, 640, 0.1, 'triangle', 0.05); }, door: function () { blip(300, 900, 0.3, 'sawtooth', 0.04); },
    launch: function () { blip(120, 700, 1.6, 'sawtooth', 0.05); }, win: function () { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { blip(f, f, 0.18, 'triangle', 0.06); }, i * 130); }); }
  };
  function applyMuteUi() {
    var m = U.muted;
    [$('btn-mute-menu'), $('p-mute')].forEach(function (b) { txt(b, (m ? '🔇 Sound: off' : '🔊 Sound: on')); b.setAttribute('aria-pressed', m ? 'true' : 'false'); });
    txt($('btn-mute'), m ? '🔇' : '🔊'); $('btn-mute').setAttribute('aria-pressed', m ? 'true' : 'false'); $('btn-mute').setAttribute('aria-label', m ? 'Sound is off. Press to turn it on.' : 'Sound is on. Press to mute.');
  }
  function toggleMute() { U.muted = !U.muted; if (U.store) U.store.setMute(U.muted); applyMuteUi(); if (!U.muted) { unlockAudio(); blip(660, 880, 0.1, 'triangle', 0.05); } }

  // ═══════════════ the gate ═══════════════
  var tbUnsub = null, waitTimer = 0;
  function setGate(view, earned) {
    U.gate = view;
    var title = $('gate-title'), text = $('gate-text'), meter = $('gate-meter'), link = $('gate-link'), retry = $('gate-retry'), icon = $('gate-icon');
    show(meter, false); show(link, false); show(retry, false);
    if (view === 'counting') { txt(icon, '🪙'); txt(title, 'Counting your Tech Bucks...'); txt(text, ''); }
    else if (view === 'error') { txt(icon, '⏳'); txt(title, 'We can not check your Tech Bucks right now.'); txt(text, 'Try again in a minute.'); show(retry, true); }
    else if (view === 'locked') {
      var n = Math.max(0, Math.floor(earned || 0)), pct = Math.min(100, Math.round(n / MG.MOON_GATE * 100));
      txt(icon, '🔒'); txt(title, 'Moon Mission unlocks at ' + MG.MOON_GATE + ' Tech Bucks from schoolwork');
      txt(text, 'Earn Tech Bucks with your schoolwork: quizzes, labs, launches, races and teacher bonuses. Tech Bucks from the games do not count. Tech Bucks you spend in the Avatar Shop still count.');
      txt($('gate-label'), 'You have earned ' + n + ' of ' + MG.MOON_GATE);
      $('gate-fill').style.width = pct + '%'; $('gate-bar').setAttribute('aria-valuenow', String(pct)); $('gate-bar').setAttribute('aria-valuetext', n + ' of ' + MG.MOON_GATE + ' Tech Bucks');
      show(meter, true); show(link, true);
    }
  }
  function refreshGate() {
    if (U.opened) return;
    var st = U.tb || {};
    var work = window.GameMilestones ? window.GameMilestones.fromState(st) : st.earned;   // schoolwork only (game-milestones.js)
    var v = MG.gateView({ preview: false, ok: st.ok, failed: st.failed, cached: st.cached, earned: work, waited: U.waited });
    if (v === 'open') { openApp(false); return; }
    setGate(v, work);
  }
  function startGate(user) {
    setGate('counting');
    function watch() {
      if (!window.TechBucks) { U.waited = true; refreshGate(); return; }
      waitTimer = setTimeout(function () { U.waited = true; refreshGate(); }, 12000);
      if (tbUnsub) tbUnsub();
      // kept on after the game opens: later levels open at schoolwork milestones (game-milestones.js)
      tbUnsub = window.TechBucks.subscribe(function (st) { U.tb = st; if (U.opened) workChanged(); else refreshGate(); });
    }
    // the owner and every teacher always get in (a preview). Any failed check counts as "not a teacher".
    var p = (window.TeacherRole && firebase.firestore) ? window.TeacherRole.check(firebase.firestore(), user) : Promise.resolve({ isTeacher: false });
    // a student with a teacher's "All games" pass (game-milestones.js passFor) gets every level, and still earns Tech Bucks
    function passOrWatch() {
      if (!window.GameMilestones || !window.GameMilestones.passFor) { watch(); return; }
      window.GameMilestones.passFor(U.uid).then(function (on) { if (on) { U.pass = true; openApp(false); } else watch(); });
    }
    p.then(function (r) { if (r && r.isTeacher) openApp(true); else passOrWatch(); }, passOrWatch);
  }

  // ═══════════════ opening the game ═══════════════
  function openApp(preview) {
    if (U.opened) return;
    U.opened = true; U.preview = !!preview;
    clearTimeout(waitTimer);
    U.store = MG.createStore(U.uid);
    U.muted = U.store.getMute();
    applyMuteUi();
    show($('gate'), false);
    show($('preview-note'), U.preview); show($('pass-note'), !!U.pass && !U.preview);
    renderer = MoonRender.create(canvas, { reduced: reduced });
    loadAvatar();
    showMenu();
  }

  // ── the student's avatar: the same read the shop uses (avatars/{uid}); none = the default one; a failed read = the default one ──
  var SUIT = { 'outfit-shirt': '#3a8fe8', 'outfit-hoodie': '#7a5bd8', 'outfit-jersey': '#e8402a', 'outfit-labcoat': '#9fd0ff', 'outfit-overalls': '#2a6fd0', 'outfit-party': '#a64bd6', 'outfit-spacesuit': '#f2a81f', 'outfit-hero': '#d7263d', 'outfit-armor': '#f2c230' };
  // Hijabs need no cover: n.hat reaches AV.headSvg(n) below, which draws the scarf and no hair. A head covering drawn INSIDE the helmet visor (for any other kind): return the id of the equipped
  // covering here (for example n.hat when it names a covering) and register how to paint it with MoonRender.addCover(id, fn).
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
        renderer.setAvatar({ head: got.head, pet: got.pet, suit: SUIT[n.outfit] || '#3a8fe8', cover: coverFor(n) });
        U.spritesReady = true;
      }
      svgImage(AV.headSvg(n), function (img) { got.head = img; done(); });
      if (n.pet) svgImage(AV.petSvg(n.pet), function (img) { got.pet = img; done(); });
      if (U.sim && U.hasPet && !U.pet) U.pet = MG.createPet(U.sim);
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
    setTimeout(function () { once(null); }, 6000);       // a slow read: start with the default, quietly
  }

  // ═══════════════ screens ═══════════════
  function setScreen(name) {
    U.screen = name;
    show($('gate'), false); show($('menu'), name === 'menu'); show($('logview'), name === 'log'); show($('play'), name === 'play');
    document.body.classList.toggle('playing', name === 'play'); document.documentElement.classList.toggle('playing', name === 'play');
    if (name !== 'play') { window.scrollTo(0, 0); $('main').style.paddingTop = ''; }
  }
  // ── schoolwork milestones (game-milestones.js): a level needs the one before it AND enough schoolwork Tech Bucks ──
  var GM = window.GameMilestones;
  function work() { return GM ? GM.fromState(U.tb) : null; }
  function finishedBefore(i) { return !!U.store.getBest(LEVELS[i].id) || (!!GM && GM.hasKey(U.tb, 'moon_level_' + (i + 1))); }
  function workOk(i) { return !GM || finishedBefore(i) || GM.meets('moon', i, work()); }
  function levelOpen(i) { return U.preview || U.pass || (U.store.isUnlocked(LEVELS, i) && workOk(i)); }
  function workChanged() { if (U.screen === 'menu' && !U.overlay) showMenu(); }
  function showMenu() {
    stopLoop(); closeOverlay(); U.sim = null; U.pet = null;
    setScreen('menu');
    var box = $('levels'); box.textContent = '';
    LEVELS.forEach(function (lv, i) {
      var open = levelOpen(i), best = U.store.getBest(lv.id), byWork = !open && U.store.isUnlocked(LEVELS, i);
      var b = mk('button', 'lvl'); b.type = 'button';
      if (!open) b.setAttribute('aria-disabled', 'true');
      b.appendChild(mk('span', 'lvl-num', open ? String(i + 1) : '🔒'));
      var main = mk('span', 'lvl-main');
      main.appendChild(mk('span', 'lvl-name', lv.name)); main.appendChild(document.createElement('br'));
      main.appendChild(mk('span', 'lvl-blurb', open ? lv.blurb : byWork ? 'Locked. ' + GM.lockText('moon', i, work()) : 'Locked. Finish ' + LEVELS[i - 1].name + ' first.'));
      if (open) {
        main.appendChild(document.createElement('br'));
        var total = (lv.crates || []).length;
        main.appendChild(mk('span', 'lvl-best', best ? 'Best score ' + best.score + '  ·  Best time ' + fmtTime(best.time) + '  ·  Facts ' + best.facts + ' of ' + total : 'No score yet'));
      }
      b.appendChild(main);
      if (open) b.appendChild(mk('span', 'lvl-go', best ? 'Play again ▶' : 'Play ▶'));
      b.addEventListener('click', function () { if (open) { unlockAudio(); startLevel(i); } else say(byWork ? 'This mission is locked. ' + GM.lockText('moon', i, work()) : 'This mission is locked. Finish the one before it first.'); });
      box.appendChild(b);
    });
    show($('soon'), LEVELS.length < 4); show($('done-row'), U.store.isComplete());
    var f = box.querySelector('.lvl:not([aria-disabled])'); if (f) safe(function () { f.focus({ preventScroll: true }); });
  }
  // 'Forces 3 of 6': the facts found so far, by topic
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
    if (!found) list.appendChild(mk('div', 'empty', 'No facts yet. Hit the teal fact crates (with the white i) from below to find facts.'));
    safe(function () { $('log-back').focus({ preventScroll: true }); });
  }

  // ═══════════════ playing ═══════════════
  function startLevel(i) {
    var lv = LEVELS[i]; if (!lv) return;
    closeOverlay();
    runStart(lv.id);
    U.levelIndex = i; U.sim = MG.createSim(lv, { known: function (id) { return !!(U.store && U.store.facts()[id]); } }); U.paused = false; U.answered = false;
    U.pet = U.hasPet ? MG.createPet(U.sim) : null;
    MG.updateCamera(U.sim, U.cam, DT, true);
    hudSeen = {};
    setScreen('play');
    txt($('h-name'), (i + 1) + ': ' + lv.name); $('h-name').setAttribute('aria-label', 'Mission ' + (i + 1) + ': ' + lv.name); $('h-name').setAttribute('title', 'Mission ' + (i + 1) + ': ' + lv.name);
    setupHud2(); fit(); renderer.setLevel(U.sim);
    updateHud(true);
    resetInput();
    acc = 0; last = 0;
    startLoop(); focusGame();
    say('Mission ' + (i + 1) + ', ' + lv.name + '. Go!');
  }
  // the second HUD row: only the things this level has (gravity, mass, case, cargo)
  var hud2 = { sim: null, body: '', mass: 0, carry: null, cargo: -1, kind: '', label: '', msgT: 0 };
  function setupHud2() {
    var s = U.sim, any = false;
    function on(id, v) { show($(id), v); if (v) any = true; }
    hud2 = { sim: s, body: '', mass: 0, carry: null, cargo: -1, kind: '#', label: '', msgT: 0 };
    on('h-grav', s.pads > 0); on('h-jump', s.pads > 0); on('h-weight', s.pads > 0); on('h-massnote', s.pads > 0);
    on('h-mass', false); on('h-case', !!s.sample); on('h-cargo', s.cargoTotal > 0);
    show($('hud2'), any || !!s.sample);
    show($('t-act'), !!s.sample || s.launchLevel);
    show($('msg'), false); show($('prompt'), false);
    clearTimeout(msgTimer);
  }
  var msgTimer = 0;
  function flash(text, ms) {
    var m = $('msg'); txt(m, text); show(m, true); say(text);
    clearTimeout(msgTimer); msgTimer = setTimeout(function () { show(m, false); }, ms || 2600);
  }
  function touchy() { return document.body.classList.contains('has-touch') || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); }
  var BODY_NAME = { moon: 'Moon', mars: 'Mars', earth: 'Earth' };
  function updateHud2() {
    var s = U.sim, ph = s.phys;
    if (s.pads > 0 && hud2.body !== s.body) {
      hud2.body = s.body;
      txt($('h-grav-txt'), 'Gravity: ' + BODY_NAME[s.body] + ' ' + MG.GRAVITY_MS2[s.body] + ' m/s²');
      var jf = MG.jumpStats(ph, s.body, 1).height / MG.jumpStats(ph, 'moon', 1).height, wf = MG.GRAVITY_MS2[s.body] / MG.GRAVITY_MS2.earth;
      $('h-jump-fill').style.transform = 'scaleX(' + Math.min(1, jf).toFixed(3) + ')'; $('h-jump-bar').setAttribute('aria-valuenow', String(Math.round(jf * 100)));
      $('h-weight-fill').style.transform = 'scaleX(' + wf.toFixed(3) + ')'; $('h-weight-bar').setAttribute('aria-valuenow', String(Math.round(wf * 100)));
    }
    if (s.sample && hud2.carry !== s.carrying) { hud2.carry = s.carrying; show($('h-mass'), s.carrying); $('h-mass').setAttribute('aria-label', 'Mass plus. You are carrying the case.'); txt($('h-mass'), 'Mass +'); }
    if (s.sample) {
      var ct = s.delivered ? 'Sample case: in the bin ✓' : (s.carrying ? 'Sample case: carrying it' : 'Sample case: find it');
      if (hud2.cs !== ct) { hud2.cs = ct; txt($('h-case'), ct); }
    }
    if (s.cargoTotal > 0 && hud2.cargo !== s.cargoGot) { hud2.cargo = s.cargoGot; txt($('h-cargo'), 'Cargo ' + s.cargoGot + ' of ' + s.cargoTotal); }
    // what the Action button would do
    var k = s.mode === 'play' ? s.ctx.kind : '';
    if (hud2.kind !== k) {
      hud2.kind = k;
      var pr = $('prompt');
      if (k) { txt(pr, (touchy() ? 'Tap ACTION: ' : 'Press E: ') + s.ctx.label); show(pr, true); } else show(pr, false);
      var tb = $('t-act'); tb.setAttribute('data-on', k ? '1' : '0'); txt(tb, k ? s.ctx.label.toUpperCase() : 'ACTION'); tb.setAttribute('aria-label', k ? s.ctx.label : 'Action');
    }
  }
  function focusGame() { safe(function () { if (document.activeElement && document.activeElement !== canvas) document.activeElement.blur(); canvas.focus({ preventScroll: true }); }); }
  function startLoop() { if (!raf) raf = requestAnimationFrame(frame); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function running() { return U.screen === 'play' && !U.paused && !U.overlay && U.sim && (U.sim.mode === 'play' || U.sim.mode === 'launch') && document.visibilityState !== 'hidden'; }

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
  function tick() {
    var sim = U.sim;
    input.left = keys.left || touch.left > 0; input.right = keys.right || touch.right > 0; input.jump = keys.jump || touch.jump > 0; input.act = keys.act || touch.act > 0 || U.actTap; U.actTap = false;      // a quick tap of the Action key still counts for one step
    sim.step(input);
    var p = sim.p;
    renderer.stride += Math.abs(p.vx) * DT / 11;
    if (U.pet) MG.updatePet(U.pet, sim, DT);
    var snap = false;
    for (var i = 0; i < sim.events.length; i++) {
      var e = sim.events[i];
      if (e.type === 'jump') { SFX.jump(); renderer.burst(p.x + p.w / 2, p.y + p.h, 'dust', 4); if (U.pet) MG.petHop(U.pet); }
      else if (e.type === 'rock') { SFX.rock(); renderer.burst(e.x, e.y, 'rock', 5); }
      else if (e.type === 'oxygen') { SFX.oxygen(); renderer.burst(e.x, e.y, 'oxygen', 8); say('Oxygen tank. Your oxygen went up.'); }
      else if (e.type === 'stomp') { SFX.stomp(); renderer.burst(e.x + 12, e.y + 10, 'stomp', 8); renderer.shake(0.1); }
      else if (e.type === 'hurt') { SFX.hurt(); renderer.shake(0.22); renderer.burst(p.x + p.w / 2, p.y + 10, 'hurt', 8); }
      else if (e.type === 'spring') { SFX.spring(); renderer.burst(p.x + p.w / 2, p.y + p.h, 'dust', 6); if (U.pet) MG.petHop(U.pet); }
      else if (e.type === 'checkpoint') { SFX.check(); say('Checkpoint saved.'); }
      else if (e.type === 'oxygen-low') say('Oxygen is low. Find a blue tank.');
      else if (e.type === 'respawn') { snap = true; say(e.why === 'oxygen' ? 'You ran out of oxygen. Back at the last flag with a new tank.' : 'Back at the last flag.'); }
      else if (e.type === 'crate') SFX.rock();
      else if (e.type === 'goal') SFX.win();
      else if (e.type === 'gravity') {
        SFX.grav(); if (!reduced) renderer.flash(0.15); renderer.burst(p.x + p.w / 2, p.y + p.h, 'spark', 10);
        flash(e.reset ? 'Back to Moon gravity.' : 'Gravity: ' + BODY_NAME[e.body] + '. Your jump is ' + (e.body === 'moon' ? 'big' : e.body === 'mars' ? 'smaller' : 'tiny') + '.', 2400);
      }
      else if (e.type === 'plate-light') flash(e.need === 'earth' ? 'Too light! This plate needs Earth gravity. Weight is mass times gravity.' : 'Too light! This plate needs Mars or Earth gravity.', 3600);
      else if (e.type === 'door') { SFX.door(); renderer.shake(0.15); flash('The plate clicked. A door is open!', 2600); }
      else if (e.type === 'pickup') { SFX.pick(); flash('You picked up the sample case. Your mass is bigger now.', 2800); }
      else if (e.type === 'drop') { SFX.pick(); flash('You put the case down. Your mass is back to normal.', 2400); }
      else if (e.type === 'deliver') { SFX.fact(); renderer.burst(p.x + 10, p.y, 'spark', 14); flash('Sample delivered! +' + sim.phys.PTS_SAMPLE + ' points.', 2800); }
      else if (e.type === 'rover') { SFX.door(); renderer.burst(p.x + p.w / 2, p.y + p.h, 'dust', 10); flash('You are driving the lunar rover! It is fast. Its wheels roll over crystals and small bumps. The closed cabin saves oxygen.', 4200); }
      else if (e.type === 'need-sample') flash('The lander needs the sample case first. Put it in the bin.', 3200);
      else if (e.type === 'cargo') { SFX.rock(); renderer.burst(e.x, e.y, 'stomp', 6); say('Cargo crate ' + sim.cargoGot + ' of ' + sim.cargoTotal + '.'); }
      else if (e.type === 'launch') { SFX.launch(); renderer.shake(2.4); say('Three, two, one. Lift off!'); }
    }
    sim.events.length = 0;
    MG.updateCamera(sim, U.cam, DT, snap);
    if (snap && U.pet) MG.petSnap(U.pet, sim);
    updateHud(false);
    if (sim.mode === 'question') openQuestion(sim.pending);
    else if (sim.mode === 'console') openConsole();
    else if (sim.mode === 'done') openSummary();
  }
  function updateHud(force) {
    var s = U.sim; if (!s) return;
    var ox = Math.max(0, Math.round(s.oxygen)), v;
    if (force || hudSeen.ox !== ox) {
      hudSeen.ox = ox; $('h-fill').style.transform = 'scaleX(' + (ox / s.phys.OXY_MAX).toFixed(3) + ')';
      $('h-bar').setAttribute('aria-valuenow', String(ox)); $('h-bar').classList.toggle('low', ox < s.phys.OXY_LOW);
    }
    v = 'Rocks ' + s.rocksGot + ' of ' + s.rocksTotal; if (force || hudSeen.r !== v) { hudSeen.r = v; txt($('h-rocks'), v); }
    v = 'Facts ' + s.factsFound + ' of ' + s.cratesTotal; if (force || hudSeen.f !== v) { hudSeen.f = v; txt($('h-facts'), v); }
    v = 'Score ' + s.score; if (force || hudSeen.s !== v) { hudSeen.s = v; txt($('h-score'), v); }
    if (force) { hud2.body = ''; hud2.cargo = -1; hud2.carry = null; hud2.cs = ''; hud2.kind = '#'; }
    updateHud2();
  }

  // ── fitting the stage to the window: 16:9, a whole-ish scale, device pixel ratio capped at 2 ──
  function fit() {
    if (!renderer || U.screen !== 'play') return;
    var box = $('stage-box'), hud = $('hud'), vw = window.innerWidth, vh = window.innerHeight;
    var portrait = vh > vw, w = 0, h = 0, nav = document.querySelector('.topnav');
    $('main').style.paddingTop = (nav && window.getComputedStyle(nav).display !== 'none' ? nav.offsetHeight + 6 : 6) + 'px';
    var top = $('play').getBoundingClientRect().top + window.scrollY;
    var touchH = (window.getComputedStyle($('touch')).display !== 'none' && portrait) ? 120 : 0;
    var hintH = portrait ? 34 : 0;
    var availW = Math.min(vw - 16, 1400);
    for (var pass = 0; pass < 2; pass++) {                  // the HUD bar wraps when it is narrow, so measure it again after sizing it
      var h2 = $('hud2'), h2h = h2.hidden ? 0 : h2.offsetHeight, availH = vh - top - hud.offsetHeight - h2h - touchH - hintH - 12;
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
  var lastFocus = null;
  function openOverlay(name, firstBtn) {
    U.overlay = name; lastFocus = document.activeElement;
    resetInput();
    var el = $('ov-' + name); show(el, true);
    if (firstBtn) safe(function () { firstBtn.focus(); });
  }
  function closeOverlay() {
    ['pause', 'question', 'summary', 'console', 'mission'].forEach(function (n) { show($('ov-' + n), false); });
    U.overlay = null;
    acc = 0; last = 0;
    if (U.screen === 'play') focusGame();
  }
  // keep Tab inside whatever dialog is open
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
    var r = $('q-result'); r.textContent = '';
    if (res.right) { r.appendChild(mk('b', null, 'Yes! ')); r.appendChild(document.createTextNode('+' + U.sim.phys.OXY_CORRECT + ' oxygen. This fact is in your Mission Log.')); }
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
  // Tech Bucks: 5 the first time a student finishes level 7, 8, 9 or 10 (keys moon_level_7 .. moon_level_10, amountFor in
  // firestore.rules). techbucks.js pays each key once per student (a replay answers 'have'), skips teachers, shows its own
  // "+5 Tech Bucks!" note when the award is saved, and keeps a refused write (old rules) quietly to try again later.
  // Anti-cheating: levels 6-10 keep a server record in moon_runs/{uid}_l{k} (see firestore.rules). Starting a level writes the
  // server start time; finishing it adds "done", which the rules accept only after a minimum play time and only once the level
  // before is done. The award is claimed after that write, and the rules pay it only when "done" is there. Every failure here is
  // quiet (old rules, offline, no account): the game never waits for it.
  function moonRunRef(k) {
    if (U.preview || !U.uid || typeof firebase === 'undefined' || !firebase.firestore) return null;
    try { return firebase.firestore().collection('moon_runs').doc(U.uid + '_l' + k); } catch (e) { return null; }
  }
  function levelNum(id) { var n = /^l(6|7|8|9|10)$/.exec(String(id || '')); return n ? +n[1] : 0; }
  function runStart(id) {
    var k = levelNum(id), ref = k && moonRunRef(k);
    if (!ref) return;
    try {
      ref.set({ uid: U.uid, level: k, start: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true })
        .catch(function (e) { console.warn('Moon Mission: start not saved (' + ((e && e.code) || e) + ')'); });
    } catch (e) { /* never get in the way */ }
  }
  function awardLevel(id) {
    var k = levelNum(id);
    if (!k || U.preview) return;
    function claim() {
      if (k < 7 || !window.TechBucks || typeof window.TechBucks.award !== 'function') return;
      try { window.TechBucks.award('moon_level_' + k, 'Finished Moon Mission level ' + k, { retryNow: true }).catch(function () {}); } catch (e) { /* never get in the way */ }
    }
    var ref = moonRunRef(k);
    if (!ref) { claim(); return; }
    try {
      // a replay of a level that is already done is refused here (done is added only once); the award is tried either way
      ref.update({ done: firebase.firestore.FieldValue.serverTimestamp() }).then(claim, function (e) {
        console.warn('Moon Mission: finish not saved (' + ((e && e.code) || e) + ')'); claim();
      });
    } catch (e) { claim(); }
  }
  function openSummary() {
    var sim = U.sim, r = sim.result, lv = LEVELS[U.levelIndex], next = LEVELS[U.levelIndex + 1];
    var m = U.store.recordResult(lv.id, r, next ? next.id : null);
    U.lastResult = { result: r, best: m.best, isNew: m.isNew };
    var rows = $('s-rows'); rows.textContent = '';
    var lines = [['Time', fmtTime(r.time)], ['Moon rocks', r.rocks + ' of ' + r.rocksTotal], ['Facts found', r.facts + ' of ' + r.factsTotal]];
    if (r.sample !== null && r.sample !== undefined) lines.push(['Sample case', r.sample ? 'In the bin' : 'Not delivered']);
    if (r.cargoTotal) lines.push(['Cargo launched', r.cargo + ' of ' + r.cargoTotal]);
    lines.push(['Oxygen left', r.oxygen + '%'], ['Score', String(r.score)]);
    lines.forEach(function (row) {
      var tr = document.createElement('tr'); tr.appendChild(mk('td', null, row[0])); tr.appendChild(mk('td', null, row[1])); rows.appendChild(tr);
    });
    txt($('s-sub'), lv.id === 'l4' ? 'Lift off! The rocket is on its way.' : lv.id === 'l10' ? 'You drove the rover all the way to the lander!' : lv.name + ' is done. The lander is ready!');
    var nb = [];
    if (m.isNew.first) nb.push('First time done! This is your personal best.'); else {
      if (m.isNew.score) nb.push('New best score!'); if (m.isNew.time) nb.push('New best time!'); if (m.isNew.facts) nb.push('More facts than ever!');
    }
    txt($('s-best'), nb.join(' '));
    awardLevel(lv.id);
    var last = !next;
    if (last && U.store) U.store.markComplete();
    var nextShut = !!next && !levelOpen(U.levelIndex + 1);
    if (nextShut) txt($('s-best'), (nb.join(' ') + ' The next mission opens at ' + GM.need('moon', U.levelIndex + 1) + ' Tech Bucks from schoolwork.').trim());
    txt($('s-next'), last ? 'Mission report ▶' : nextShut ? 'See what opens next ▶' : 'Next mission ▶');
    show($('s-next'), !!next || (last && LEVELS.length > 1));
    openOverlay('summary', (next || (last && LEVELS.length > 1)) ? $('s-next') : $('s-again'));
    say('Mission complete. Score ' + r.score + '. ' + nb.join(' '));
  }

  // ── the launch console ──
  var CON = { n: 0, setting: 3, scale: 1 };
  function openConsole() {
    var s = U.sim, ph = s.phys;
    CON.n = s.cargoGot; CON.setting = Math.min(3, ph.THRUST_SETTINGS);
    CON.scale = Math.max(ph.THRUST_STEP * ph.THRUST_SETTINGS, ph.ROCKET_WEIGHT + s.cargoTotal * ph.CRATE_WEIGHT) * 1.04;
    txt($('c-status'), ''); $('c-status').classList.remove('go');
    txt($('c-crates-label'), 'Cargo crates to load (you have ' + s.cargoGot + ')');
    updateConsole(); consoleSay(consoleResult(), false);
    openOverlay('console', $('c-go'));
    say('Launch console. Thrust has to be bigger than weight to lift off.');
  }
  function consoleResult() { return MG.launchCheck(CON.n, CON.setting, U.sim.phys); }
  function updateConsole() {
    var s = U.sim, ph = s.phys, r = consoleResult();
    txt($('c-crates-n'), String(CON.n)); txt($('c-thr-n'), String(CON.setting));
    $('c-thrust-fill').style.transform = 'scaleX(' + Math.min(1, r.thrust / CON.scale).toFixed(3) + ')'; $('c-weight-fill').style.transform = 'scaleX(' + Math.min(1, r.weight / CON.scale).toFixed(3) + ')';
    $('c-thrust').setAttribute('aria-valuenow', String(CON.setting)); $('c-thrust').setAttribute('aria-valuemax', String(ph.THRUST_SETTINGS)); $('c-thrust').setAttribute('aria-valuetext', 'Thrust setting ' + CON.setting + ' of ' + ph.THRUST_SETTINGS);
    $('c-weight').setAttribute('aria-valuenow', String(CON.n)); $('c-weight').setAttribute('aria-valuemax', String(s.cargoTotal)); $('c-weight').setAttribute('aria-valuetext', 'Weight: the rocket and ' + CON.n + ' crates. ' + (r.state === 'lift' ? 'Thrust is bigger.' : 'Weight is as big or bigger.'));
    $('c-crates-minus').disabled = CON.n <= 0; $('c-crates-plus').disabled = CON.n >= s.cargoGot;
    $('c-thr-minus').disabled = CON.setting <= 1; $('c-thr-plus').disabled = CON.setting >= ph.THRUST_SETTINGS;
  }
  function consoleSay(r, tried) {
    var el = $('c-status'), msg;
    if (r.state === 'lift') msg = 'Thrust is bigger than weight. Ready for lift off!';
    else if (r.state === 'balanced') msg = 'Thrust and weight are the same size. The forces are balanced, so nothing changes and the rocket stays on the pad. Take out a crate or add thrust.';
    else msg = 'Weight is bigger than thrust. The rocket stays on the pad. Take out a crate, or add thrust.';
    txt(el, (tried && r.state !== 'lift' ? 'Not yet. ' : '') + msg); el.classList.toggle('go', r.state === 'lift');
  }
  function consoleChange(what, d) {
    var ph = U.sim.phys;
    if (what === 'n') CON.n = Math.max(0, Math.min(U.sim.cargoGot, CON.n + d)); else CON.setting = Math.max(1, Math.min(ph.THRUST_SETTINGS, CON.setting + d));
    updateConsole(); consoleSay(consoleResult(), false);
  }
  function consoleLaunch() {
    var r = U.sim.launch(CON.n, CON.setting);
    U.sim.events.length = 0;
    consoleSay(r, true);
    if (r.started) { SFX.launch(); closeOverlay(); say('Three, two, one. Lift off!'); }
  }
  function consoleBack() { U.sim.resume(); closeOverlay(); }
  $('c-crates-minus').addEventListener('click', function () { consoleChange('n', -1); });
  $('c-crates-plus').addEventListener('click', function () { consoleChange('n', 1); });
  $('c-thr-minus').addEventListener('click', function () { consoleChange('t', -1); });
  $('c-thr-plus').addEventListener('click', function () { consoleChange('t', 1); });
  $('c-go').addEventListener('click', consoleLaunch);
  $('c-back').addEventListener('click', consoleBack);

  // ── the mission report: all four missions done ──
  function openMission() {
    closeOverlay();
    renderChips($('m-topics'));
    var rows = $('m-rows'); rows.textContent = '';
    var total = 0;
    LEVELS.forEach(function (lv, i) {
      var b = U.store.getBest(lv.id), tr = document.createElement('tr');
      tr.appendChild(mk('td', null, 'Mission ' + (i + 1) + ': ' + lv.name));
      tr.appendChild(mk('td', null, b ? 'Score ' + b.score + ' · ' + fmtTime(b.time) + ' · Facts ' + b.facts + ' of ' + countCrates(lv) : 'Not played'));
      if (b) total += b.score;
      rows.appendChild(tr);
    });
    var tr2 = document.createElement('tr'); tr2.appendChild(mk('td', null, 'All missions')); tr2.appendChild(mk('td', null, 'Score ' + total)); rows.appendChild(tr2);
    openOverlay('mission', $('m-again'));
    say('Mission complete. You finished all four missions.');
  }
  function countCrates(lv) { return (lv.crates || []).length; }
  $('m-again').addEventListener('click', function () { closeOverlay(); startLevel(0); });
  $('m-levels').addEventListener('click', function () { closeOverlay(); showMenu(); });
  $('btn-report').addEventListener('click', function () { openMission(); });

  // ═══════════════ controls ═══════════════
  var KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', KeyW: 'jump', ArrowUp: 'jump', KeyE: 'act', ArrowDown: 'act', KeyS: 'act' };
  var SCROLLERS = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, Space: 1 };
  window.addEventListener('keydown', function (e) {
    unlockAudio();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var code = e.code;
    if (U.overlay === 'mission') { if (code === 'Escape') { e.preventDefault(); closeOverlay(); if (U.screen === 'play') showMenu(); } else if (code === 'Tab') trapTab(e, $('ov-mission')); return; }
    if (U.screen === 'play') {
      if (U.overlay === 'question') { questionKey(e); return; }
      if (U.overlay === 'pause') {
        if (code === 'Escape' || code === 'KeyP') { e.preventDefault(); resumeGame(); } else if (code === 'Tab') trapTab(e, $('ov-pause'));
        return;
      }
      if (U.overlay === 'summary') { if (code === 'Tab') trapTab(e, $('ov-summary')); return; }
      if (U.overlay === 'mission') { if (code === 'Tab') trapTab(e, $('ov-mission')); return; }
      if (U.overlay === 'console') { if (code === 'Escape') { e.preventDefault(); consoleBack(); } else if (code === 'Tab') trapTab(e, $('ov-console')); return; }
      if (SCROLLERS[code]) e.preventDefault();
      var k = KEYMAP[code];
      if (k) { keys[k] = true; if (k === 'act') U.actTap = true; if (document.activeElement !== canvas && document.activeElement && document.activeElement.tagName === 'BUTTON') focusGame(); }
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
  // leaving the tab or window pauses the game (the page keeps nothing running)
  function autoPause() { resetInput(); if (U.screen === 'play' && !U.overlay) pauseGame(); }
  window.addEventListener('blur', autoPause);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') autoPause(); });

  // touch buttons: pointer events, so two fingers work at once (hold right and jump)
  function clearTouchUi() { ['t-left', 't-right', 't-jump', 't-act'].forEach(function (id) { $(id).classList.remove('on'); }); }
  function bindTouch(id, name) {
    var b = $(id), ids = {};
    function down(e) { unlockAudio(); document.body.classList.add('has-touch'); e.preventDefault(); if (!ids[e.pointerId]) { ids[e.pointerId] = 1; touch[name]++; b.classList.add('on'); if (name === 'act') U.actTap = true; } safe(function () { b.setPointerCapture(e.pointerId); }); }
    function up(e) { if (ids[e.pointerId]) { delete ids[e.pointerId]; touch[name] = Math.max(0, touch[name] - 1); if (!touch[name]) b.classList.remove('on'); } }
    b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    b.addEventListener('keydown', function (e) { if (e.code === 'Space' || e.code === 'Enter') e.preventDefault(); });   // never "click" the jump button with Space
  }
  bindTouch('t-left', 'left'); bindTouch('t-right', 'right'); bindTouch('t-jump', 'jump'); bindTouch('t-act', 'act');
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
  $('s-next').addEventListener('click', function () { if (LEVELS[U.levelIndex + 1]) { if (levelOpen(U.levelIndex + 1)) startLevel(U.levelIndex + 1); else showMenu(); } else openMission(); });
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

  // a small window for the tests (reads only, plus a way to see what the page shows)
  window.MoonUI = {
    state: function () {
      var s = U.sim;
      return { screen: U.screen, overlay: U.overlay, gate: U.gate, preview: U.preview, opened: U.opened, paused: U.paused, hasPet: !!U.pet, wantsPet: U.hasPet, avatarLoaded: U.avatarLoaded, spritesReady: !!U.spritesReady,
               equipped: U.equipped, reduced: reduced, levelIndex: U.levelIndex, muted: U.muted, questionId: U.questionId, last: U.lastResult,
               sim: s ? { mode: s.mode, x: s.p.x, y: s.p.y, vx: s.p.vx, vy: s.p.vy, onGround: s.p.onGround, oxygen: s.oxygen, score: s.score, time: s.time, rocks: s.rocksGot, facts: s.factsFound, goalX: s.goalRect && s.goalRect.x, respawns: s.respawns } : null };
    },
    sim: function () { return U.sim; },
    cam: function () { return U.cam; },
    hud2: function () { return hud2; }
  };
})();
