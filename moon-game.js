// Moon Mission: the game core. No page code here (no document, no canvas): the physics, the levels, the oxygen and score
// rules, the questions, the personal-best storage and the level checker. moon-render.js draws it, moon-ui.js runs the page.
// It loads in a browser (window.MoonGame) and in node (the unit tests use a stub window).
//
// THE GATE. The game opens at MOON_GATE Tech Bucks EARNED FROM SCHOOLWORK (lifetime earned, not the balance: buying things in
// the avatar shop must never lock a student out again; Tech Bucks the games pay do not count, see game-milestones.js, which
// also holds the later level milestones). Keep MOON_GATE equal to GameMilestones.NEED.moon[0]. This is a SOFT gate: it is a check in the student's own browser, like
// the other "nice to have" checks on this site. It is there to reward work, not to keep a determined student out; there is
// nothing secret behind it and nothing in the database depends on it. Do not rely on it for anything that matters.
(function (root) {
  'use strict';

  var MOON_GATE = 100;                           // lifetime SCHOOLWORK Tech Bucks needed to open Moon Mission

  // ── sizes ──
  var TILE = 32;                                 // pixels per map square
  var VIEW_W = 512, VIEW_H = 288;                // what the player sees (16 x 9 tiles); the page scales it to the window
  var DT = 1 / 60;                               // the fixed step of the simulation, in seconds

  // ── gravity ──
  // Real surface gravity in m/s^2. Level data says body: 'moon' | 'earth' | 'mars'.
  var GRAVITY_MS2 = { earth: 9.81, moon: 1.62, mars: 3.71 };
  var MOON_GRAVITY = 950;                        // the game's gravity ON THE MOON, in pixels/s^2 (chosen so the jump feels floaty and big)
  // A body's gravity in game pixels/s^2: the Moon's number scaled by the real ratio (Earth = 6.06 x the Moon's, Mars = 2.29 x).
  function gravityFor(body) {
    var g = GRAVITY_MS2[body];
    return MOON_GRAVITY * ((g ? g : GRAVITY_MS2.moon) / GRAVITY_MS2.moon);
  }
  function gravityRatio(body) { return gravityFor(body) / MOON_GRAVITY; }   // 1 on the Moon

  // ── every tunable number lives here (pixels, seconds, pixels/second) ──
  var PHYS = {
    GRAVITY: MOON_GRAVITY,     // down, on the Moon
    JUMP_V: 525,               // jump launch speed: with GRAVITY gives a jump about 4.5 tiles high, about 1.1 s in the air
    JUMP_CUT: 3.0,             // gravity x this while going up with the jump button let go: a tap is a short hop, a hold is the full jump
    MAX_FALL: 600,             // fastest fall
    MAX_RUN: 175,              // top running speed
    ACCEL: 850,                // speeding up on the ground
    TURN_ACCEL: 1700,          // turning round on the ground (a quick skid)
    FRICTION: 1000,            // slowing down on the ground with no button held
    AIR_ACCEL: 620,            // steering in the air
    AIR_TURN: 900,
    AIR_FRICTION: 120,         // slowing in the air with no button held
    COYOTE: 0.10,              // seconds after walking off a ledge that a jump still works
    JUMP_BUFFER: 0.10,         // seconds a jump press is remembered before landing
    SPRING_V: 640,             // launch speed from a spring
    STOMP_V: 360,              // bounce off a stomped enemy
    STOMP_V_HOLD: 500,         // ... with the jump button held
    KNOCK_X: 150, KNOCK_Y: 230,// the bump when an enemy hits you from the side
    INVULN: 1.3,               // seconds you cannot be hurt again
    GUARD_W: 52, GUARD_H: 56, GUARD_SPEED: 60, GUARD_HURT: 25, PTS_GUARD: 500,   // the Lost City guardians
    // the Keeper (the Lost City's bonus fight): its size, how close you must be to a weak spot to fix it, what a touch and a
    // stomp wave cost, how long it stomps (wind-up, then a rest you can use), the wave's size, and the points
    KEEPER_W: 112, KEEPER_H: 150, KEEPER_REACH: 46, KEEPER_HURT: 15, SHOCK_HURT: 15, KEEPER_WINDUP: 0.6, KEEPER_REST: 1.4,
    SHOCK_W: 22, SHOCK_H: 16, KEEPER_FLINCH: 0.7, KEEPER_WAKE: 2.2, KEEPER_BETWEEN: 1.6, KEEPER_DOWN: 3.2, PTS_KEEPER_SPOT: 200, PTS_KEEPER: 2000,
    // its health (a student's design: the boss has 1000, each sword swing does 10, its attacks do 15). Each round is 200 of it:
    // the round's weak spots take 150, and the sword can chip only 50 more, so the right tool is always needed. The last 200
    // (its open core) is the sword's alone. TAUNT: how long its "hehe ez" bubble shows after it hits you.
    // its eye lasers: the eyes glow and a thin red line shows where it aims (LASER_AIM s, aimed at where you were), then the
    // beam fires along that line for LASER_FIRE s. Step out of the line. LASER_HURT like its other attacks.
    LASER_AIM: 0.9, LASER_FIRE: 0.35, LASER_HURT: 15, LASER_W: 10, LASER_LEN: 640,
    KEEPER_HP: 1000, KEEPER_ROUND_HP: 200, SWORD_HIT: 10, SWORD_CHIP: 50, SWORD_REACH: 40, SWORD_TIME: 0.3, TAUNT: 1.6, PTS_STAR: 300,
    PLAYER_W: 20, PLAYER_H: 28,
    OXY_MAX: 100,
    OXY_DRAIN: 1.5,            // oxygen lost every second (a full tank lasts about a minute); a level can set its own (oxyDrain)
    OXY_CANISTER: 25,
    OXY_CORRECT: 30,           // a right answer
    OXY_HURT: 15,              // an enemy or crystal
    OXY_FALL: 10,              // falling in a crater (then you restart at the checkpoint)
    OXY_RESPAWN: 60,           // the tank you get back after running out
    OXY_LOW: 25,               // the "oxygen low" warning
    BOT_SPEED: 38,
    ROLLER_SPEED: 66,          // the rock roller rolls faster than a dust bot
    DEVIL_AMP: 34,
    DUST_GRIP: 0.2,            // level 2: how much grip a dust slick gives (1 = normal ground). Speeding up, turning and braking all use it.
    CARGO_MASS: 0.7,           // level 2: the sample case adds this much to the astronaut's mass (1 = the astronaut alone)
    SEESAW_DROP: 22,           // level 4: how far (pixels) the end of a seesaw goes down when you stand at the very end
    SEESAW_RATE: 1.4,          // how fast a seesaw tips (a full tip per second would be 1)
    SEESAW_DEAD: 0.12,         // standing this close to the middle (a fraction of half the plank) keeps it level
    PLATE_MARS: 3.0, PLATE_EARTH: 8.0,   // level 3: a weight plate needs your mass x gravity (m/s^2) to be at least this. Moon 1.62 no, Mars 3.71 yes for the first, Earth 9.81 yes for both
    ROCKET_WEIGHT: 30, CRATE_WEIGHT: 6, THRUST_STEP: 12, THRUST_SETTINGS: 6,   // level 4's launch console (weight units, thrust units: just numbers to compare)
    LAUNCH_TIME: 3.0,          // seconds of launch animation
    // Mars Mission dust storms (a level with storm: { every, len, wind }): the wind slows you when you go against it,
    // and pushes you in the air. It never moves you while you stand still on the ground.
    STORM_SLOW: 0.3,           // running or driving into the wind: top speed x (1 - this)
    STORM_AIR: 260,            // the push in the air, pixels/s^2
    STORM_RAMP: 1.2,           // seconds for a storm to build up or die down
    STORM_WARN: 3,             // the warning comes this many seconds before a storm
    JETS_V: 525,               // the Lost City's Jump Jets: the second jump, in the air
    BOOST_TIME: 4,             // the Lost City's Booster Pack: seconds of flying in a full pack
    BOOST_V: 190,              // how fast it lifts you (pixels/s) while you hold JUMP in the air
    BOOST_ACCEL: 1400,         // how quickly it gets you up to that speed
    PTS_CARGO: 60, PTS_SAMPLE: 150,
    // the lunar rover (level 10): get in with the Action button; you stay in it to the end of the level
    ROVER_W: 58, ROVER_H: 30,  // its box (wider than the astronaut: its wheels roll over a crack one square wide)
    ROVER_RUN: 300,            // top speed (the astronaut runs 175)
    ROVER_ACCEL: 520, ROVER_TURN: 1000, ROVER_FRICTION: 260, ROVER_AIR: 260,   // heavier: speeds up slower and coasts further
    ROVER_JUMP_V: 400,         // a small hop (about 2.6 squares high) but a long one at top speed
    ROVER_OXY: 0.35,           // the closed cabin: oxygen drains at this part of the normal rate
    PTS_ROVER: 50,
    PTS_ROCK: 10, PTS_STOMP: 25, PTS_FACT_RIGHT: 100, PTS_FACT_WRONG: 25, PTS_FINISH: 200, PTS_OXY: 2   // finish bonus = PTS_FINISH + oxygen x PTS_OXY
  };
  var ENEMY_RANGE = 4;           // tiles a dust bot walks each side of where it starts

  // ── tiles ──
  var T = { AIR: 0, SOLID: 1, ONEWAY: 2, HAZARD: 3, CRATE: 4, USED: 5, SPRING: 6, FLAG: 7, DUST: 8, DOOR: 9, PADM: 10, PADA: 11, PADE: 12, PLATEM: 13, PLATEE: 14, BIN: 15, CONSOLE: 16, CRACK: 17, BROKEN: 18, ICE: 19, BENT: 20 };
  var CHAR_TILE = { '#': T.SOLID, '-': T.ONEWAY, '^': T.HAZARD, '?': T.CRATE, 'S': T.SPRING, 'C': T.FLAG, '~': T.DUST, 'D': T.DOOR, '1': T.PADM, '2': T.PADA, '3': T.PADE, 'w': T.PLATEM, 'W': T.PLATEE, 'B': T.BIN, 'L': T.CONSOLE, 'K': T.CRACK, '=': T.BROKEN, 'I': T.ICE, 'H': T.BENT };
  // The Lost City (Mars Mission 2): squares that a tool changes. K cracked rock (the Rock Drill breaks it), = a broken bridge (you fall
  // through; the Welder joins it into a bridge you can stand on), I ice (the Heat Beam melts it), H a bent metal gate (the Shaper bends it open).
  // A level lists the tools to find: tools: [{ x, y, tool }]; tool: 'jets' (a second jump in the air) | 'drill' | 'welder' | 'heat' | 'shaper'.
  var TOOL_FOR = {}; TOOL_FOR[T.CRACK] = 'drill'; TOOL_FOR[T.BROKEN] = 'welder'; TOOL_FOR[T.ICE] = 'heat'; TOOL_FOR[T.BENT] = 'shaper';
  var TOOL_TURNS = {}; TOOL_TURNS[T.CRACK] = T.AIR; TOOL_TURNS[T.BROKEN] = T.ONEWAY; TOOL_TURNS[T.ICE] = T.AIR; TOOL_TURNS[T.BENT] = T.AIR;
  var TOOL_NAME = { jets: 'Jump Jets', drill: 'Rock Drill', welder: 'Welder', heat: 'Heat Beam', shaper: 'Shaper' };
  var TOOL_VERB = { drill: 'Drill the rock', welder: 'Weld the bridge', heat: 'Melt the ice', shaper: 'Bend the metal' };
  var PAD_BODY = {}; PAD_BODY[T.PADM] = 'moon'; PAD_BODY[T.PADA] = 'mars'; PAD_BODY[T.PADE] = 'earth';
  var OTHER_CHARS = '.PG*obdrkxRMUY';            // spawn, goal, rock, canister, bot, devil, rock roller, sample case, cargo crate, rover, guardian, booster pack, star (they become things, not tiles)
  var EPS = 0.001;
  var MAXSTEP = 12;                              // the most a box moves in one go (stops fast things passing through walls)

  function parseLevel(level) {
    var rows = level.map, h = rows.length, w = h ? rows[0].length : 0;
    var p = { w: w, h: h, grid: new Uint8Array(w * h), rocks: [], canisters: [], bots: [], devils: [], rollers: [], cargo: [], cases: [], rovers: [], boosters: [], plates: [], doorCells: [], bins: [], consoles: [], crates: [], flags: [], guardians: [], stars: [], spawn: null, goal: null, springs: 0 };
    for (var r = 0; r < h; r++) {
      for (var c = 0; c < w; c++) {
        var ch = rows[r].charAt(c), k = CHAR_TILE[ch] || 0;
        if (k) p.grid[r * w + c] = k;
        if (ch === '*') p.rocks.push({ c: c, r: r });
        else if (ch === 'o') p.canisters.push({ c: c, r: r });
        else if (ch === 'b') p.bots.push({ c: c, r: r });
        else if (ch === 'd') p.devils.push({ c: c, r: r });
        else if (ch === 'r') p.rollers.push({ c: c, r: r });
        else if (ch === 'k') p.cases.push({ c: c, r: r });
        else if (ch === 'x') p.cargo.push({ c: c, r: r });
        else if (ch === 'R') p.rovers.push({ c: c, r: r });
        else if (ch === 'M') p.guardians.push({ c: c, r: r });
        else if (ch === 'U') p.boosters.push({ c: c, r: r });
        else if (ch === 'Y') p.stars.push({ c: c, r: r });
        else if (ch === 'w' || ch === 'W') p.plates.push({ c: c, r: r, need: ch === 'W' ? 'earth' : 'mars' });
        else if (ch === 'D') p.doorCells.push({ c: c, r: r });
        else if (ch === 'B') p.bins.push({ c: c, r: r });
        else if (ch === 'L') p.consoles.push({ c: c, r: r });
        else if (ch === 'P') p.spawn = { c: c, r: r };
        else if (ch === 'G') p.goal = { c: c, r: r };
        else if (ch === 'C') p.flags.push({ c: c, r: r });
        else if (ch === 'S') p.springs++;
      }
    }
    // crates: matched to level.crates by position, left to right then top to bottom
    var cr = [];
    for (var c2 = 0; c2 < w; c2++) for (var r2 = 0; r2 < h; r2++) if (p.grid[r2 * w + c2] === T.CRATE) cr.push({ c: c2, r: r2 });
    var ids = level.crates || [];
    p.crates = cr.map(function (x, i) { var e = ids[i], pool = Array.isArray(e) ? e.slice() : (e ? [e] : []); return { c: x.c, r: x.r, id: pool[0] || null, pool: pool, used: false }; });
    // doors: groups of door squares that touch each other sideways; plates and door groups pair up left to right (the first plate opens the first door...)
    var groups = [];
    p.doorCells.sort(function (a, b) { return a.c - b.c || a.r - b.r; });
    p.doorCells.forEach(function (d) {
      var g = null;
      for (var i = 0; i < groups.length && !g; i++) if (groups[i].cells.some(function (x) { return Math.abs(x.c - d.c) <= 1 && Math.abs(x.r - d.r) <= 1; })) g = groups[i];
      if (!g) { g = { cells: [], open: false }; groups.push(g); }
      g.cells.push(d);
    });
    groups.sort(function (a, b) { return a.cells[0].c - b.cells[0].c; });
    p.doorGroups = groups;
    p.plates.sort(function (a, b) { return a.c - b.c || a.r - b.r; });
    p.plates.forEach(function (pl, i) { pl.group = i; });
    return p;
  }

  // ── the simulation ──
  // createSim(level) -> sim. Drive it with sim.step(input) at DT, input = { left, right, jump } (booleans, jump = held).
  // Things that happen are pushed on sim.events as { type, ... } (the page plays sounds and announces); the page empties it.
  function createSim(level, opts) {
    opts = opts || {};
    var phys = opts.phys || PHYS, pl = parseLevel(level), W = pl.w, H = pl.h;
    var sim = {
      level: level, phys: phys, w: W, h: H, wpx: W * TILE, hpx: H * TILE, grid: pl.grid,
      body: level.body, gravity: gravityFor(level.body) * (phys.GRAVITY / MOON_GRAVITY),
      known: opts.known || null,                   // known(id) -> true when the student has already found that fact (a crate then picks one they have not)
      mass: 1, carrying: false, sample: null, delivered: false, doors: [], plates: [], seesaws: [], cargo: [], cargoGot: 0, cargoTotal: 0,
      rover: null, inRover: false,
      // the Lost City's Booster Pack (U on the map): touch one to fill it, then hold JUMP in the air to fly up for a few seconds.
      // The pack stays where it is (touch it again for a refill), and once you have one a charging pad fills it too.
      boosters: pl.boosters.map(function (b) { return { x: b.c * TILE + TILE / 2, y: b.r * TILE + TILE / 2 }; }), boost: 0, boostOwned: false,
      tools: {}, toolItems: (level.tools || []).map(function (t) { return { x: t.x * TILE + TILE / 2, y: t.y * TILE + TILE / 2, tool: t.tool, taken: false }; }), changed: [],
      storm: 0, stormPhase: 'calm', carvings: (level.carvings || []).map(function (k) { return { c: k.x, r: k.y, text: k.text, seen: false }; }), carvingsSeen: 0,
      ctx: { kind: '', label: '' }, launchLevel: false, launchT: 0, loaded: 0, pads: 0, grip: 1,
      time: 0, mode: 'play',                       // 'play' | 'question' | 'console' | 'launch' | 'done'
      events: [], oxygen: phys.OXY_MAX, score: 0, lowWarned: false,
      oxyDrain: typeof level.oxyDrain === 'number' && level.oxyDrain >= 0 ? level.oxyDrain : phys.OXY_DRAIN,   // 0: no drain (the Lost City: only hits cost energy)
      rocks: [], canisters: [], crates: pl.crates, flags: pl.flags.map(function (f) { return { c: f.c, r: f.r, on: false }; }),
      rocksTotal: pl.rocks.length, rocksGot: 0, factsFound: 0, factsRight: 0, cratesTotal: pl.crates.length,
      enemies: [], movers: [], pending: null, result: null, falls: 0, respawns: 0, guardians: [], swing: 0,
      stars: pl.stars.map(function (x) { return { x: x.c * TILE + TILE / 2, y: x.r * TILE + TILE / 2, taken: false }; }), starsGot: 0,
      goalRect: null, checkpoint: null, p: null
    };
    pl.rocks.forEach(function (x) { sim.rocks.push({ x: x.c * TILE + TILE / 2, y: x.r * TILE + TILE / 2, taken: false }); });
    pl.canisters.forEach(function (x) { sim.canisters.push({ x: x.c * TILE + TILE / 2, y: x.r * TILE + TILE / 2, taken: false }); });
    pl.bots.forEach(function (b) {
      sim.enemies.push({ type: 'bot', x: b.c * TILE + 4, y: (b.r + 1) * TILE - 20, w: 24, h: 20, vx: -phys.BOT_SPEED, vy: 0, dir: -1, alive: true, deadT: 0, homeX: b.c * TILE + 16, range: ENEMY_RANGE * TILE, stompable: true });
    });
    pl.devils.forEach(function (d) {
      sim.enemies.push({ type: 'devil', x: d.c * TILE + 4, y: d.r * TILE + 4, w: 24, h: 24, vx: 0, vy: 0, dir: 1, alive: true, deadT: 0, homeX: d.c * TILE + 16, homeY: d.r * TILE + 4, t: d.c * 0.7, stompable: false });
    });
    pl.rollers.forEach(function (d) {
      sim.enemies.push({ type: 'roller', x: d.c * TILE + 4, y: (d.r + 1) * TILE - 24, w: 24, h: 24, vx: 0, vy: 0, dir: -1, speed: phys.ROLLER_SPEED, alive: true, deadT: 0, homeX: d.c * TILE + 16, range: 6 * TILE, stompable: true, spin: 0 });
    });
    sim.enemies.forEach(function (e) { if (e.type === 'bot') e.speed = phys.BOT_SPEED; });
    pl.cargo.forEach(function (x) { sim.cargo.push({ x: x.c * TILE + TILE / 2, y: x.r * TILE + TILE / 2, taken: false }); });
    sim.cargoTotal = sim.cargo.length;
    if (pl.cases.length) { var cs = pl.cases[0]; sim.sample = { x: cs.c * TILE + TILE / 2, y: (cs.r + 1) * TILE - 11, state: 'ground', homeX: cs.c * TILE + TILE / 2, homeY: (cs.r + 1) * TILE - 11 }; }
    if (pl.rovers.length) { var rv = pl.rovers[0]; sim.rover = { x: rv.c * TILE + (TILE - phys.ROVER_W) / 2, y: (rv.r + 1) * TILE - phys.ROVER_H, facing: 1, spin: 0 }; }
    sim.hasBin = pl.bins.length > 0;
    sim.bins = pl.bins; sim.consoles = pl.consoles;
    sim.launchLevel = pl.consoles.length > 0;
    sim.doors = pl.doorGroups.map(function (g) { return g; });
    sim.plates = pl.plates.map(function (x) { return { c: x.c, r: x.r, need: x.need, group: x.group, on: false, hinted: false }; });
    for (var gi = 0; gi < pl.grid.length; gi++) if (PAD_BODY[pl.grid[gi]]) sim.pads++;
    (level.seesaws || []).forEach(function (s) {
      sim.seesaws.push({ x: s.x * TILE, y: s.y * TILE, w: s.w * TILE, cx: (s.x + s.w / 2) * TILE, half: s.w * TILE / 2, tilt: 0, target: 0 });
    });
    (level.movers || []).forEach(function (m) {
      sim.movers.push({ x: m.x * TILE, y: m.y * TILE, bx: m.x * TILE, by: m.y * TILE, w: m.w * TILE, h: 10, axis: m.axis === 'y' ? 'y' : 'x', range: m.range * TILE, speed: m.speed || 40, off: 0, dx: 0, dy: 0, t: 0 });
    });
    // Guardians (the Lost City): a big robot that walks to and fro on a floor of one kind (cracked rock, ice, bent metal).
    // It cannot be jumped on or run past. The trick: change its floor with a tool, so it falls and switches off.
    // 'M' is its left foot; it is 2 squares wide and 2 tall. It is not reset when you go back to a charging pad.
    pl.guardians.forEach(function (gd) {
      var x = gd.c * TILE + (2 * TILE - phys.GUARD_W) / 2;
      sim.guardians.push({ x: x, y: (gd.r + 1) * TILE - phys.GUARD_H, w: phys.GUARD_W, h: phys.GUARD_H, vy: 0, dir: -1, state: 'on', floor: pl.grid[(gd.r + 1) * W + gd.c], fell: 0, t: gd.c });
    });
    sim.boss = level.boss ? makeKeeper(sim, level.boss, phys) : null;
    if (!pl.spawn) throw new Error('level has no start (P)');
    sim.spawnPos = { x: pl.spawn.c * TILE + (TILE - phys.PLAYER_W) / 2, y: (pl.spawn.r + 1) * TILE - phys.PLAYER_H };
    sim.checkpoint = { x: sim.spawnPos.x, y: sim.spawnPos.y };
    if (pl.goal) sim.goalRect = { x: pl.goal.c * TILE - 16, y: (pl.goal.r + 1) * TILE - 96, w: 64, h: 96 };
    sim.p = { x: sim.spawnPos.x, y: sim.spawnPos.y, w: phys.PLAYER_W, h: phys.PLAYER_H, vx: 0, vy: 0, facing: 1, onGround: false, coyote: 0, buffer: 0, jumpPrev: false, actPrev: false, invuln: 0, rider: null, seesaw: null, jumping: false, boosting: false };
    sim.step = function (input) { stepSim(sim, input); };
    sim.answer = function (question, choice) { return answerQuestion(sim, question, choice); };
    sim.resume = function () { sim.pending = null; if (sim.mode === 'question' || sim.mode === 'console') sim.mode = 'play'; };
    sim.setBody = function (b) { setBody(sim, b); };
    sim.launch = function (n, setting) { return launchNow(sim, n, setting); };
    sim.snapshot = function () { return snapshotOf(sim); };
    sim.saveState = function () { return saveStateOf(sim); };
    sim.restore = function (st) { restoreState(sim, st); };
    return sim;
  }

  function kindAt(sim, c, r) {
    if (c < 0 || c >= sim.w) return T.SOLID;       // the level's two sides are walls
    if (r < 0 || r >= sim.h) return T.AIR;         // above the top and below the bottom are open
    return sim.grid[r * sim.w + c];
  }
  function isSolidKind(k) { return k === T.SOLID || k === T.CRATE || k === T.USED || k === T.DUST || k === T.DOOR || k === T.CRACK || k === T.ICE || k === T.BENT; }

  // Move a box by dx (solid tiles stop it). Returns true if it hit something. Moves in small pieces: no tunnelling.
  function moveX(sim, b, dx) {
    if (dx === 0) return false;
    var n = Math.ceil(Math.abs(dx) / MAXSTEP), s = dx / n;
    for (var i = 0; i < n; i++) {
      b.x += s;
      var c = s > 0 ? Math.floor((b.x + b.w - EPS) / TILE) : Math.floor(b.x / TILE);          // the column the box is moving into
      var r0 = Math.floor(b.y / TILE), r1 = Math.floor((b.y + b.h - EPS) / TILE);
      for (var r = r0; r <= r1; r++) {
        if (isSolidKind(kindAt(sim, c, r))) {
          b.x = s > 0 ? c * TILE - b.w : (c + 1) * TILE;
          return true;
        }
      }
    }
    return false;
  }
  function boxHitsSolid(sim, b) {
    var c0 = Math.floor(b.x / TILE), c1 = Math.floor((b.x + b.w - EPS) / TILE), r0 = Math.floor(b.y / TILE), r1 = Math.floor((b.y + b.h - EPS) / TILE);
    for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) if (isSolidKind(kindAt(sim, c, r))) return true;
    return false;
  }
  // Move down or up. Sets b.bump = { c, r } when its head hits a tile from below. Returns true if stopped.
  function moveY(sim, b, dy) {
    b.bump = null;
    if (dy === 0) return false;
    var n = Math.ceil(Math.abs(dy) / MAXSTEP), s = dy / n;
    for (var i = 0; i < n; i++) {
      var prevBottom = b.y + b.h;
      b.y += s;
      var c0 = Math.floor(b.x / TILE), c1 = Math.floor((b.x + b.w - EPS) / TILE), r0 = Math.floor(b.y / TILE), r1 = Math.floor((b.y + b.h - EPS) / TILE);
      if (s > 0) {
        for (var c = c0; c <= c1; c++) {
          var k = kindAt(sim, c, r1);
          if (isSolidKind(k) || (k === T.ONEWAY && prevBottom <= r1 * TILE + EPS)) { b.y = r1 * TILE - b.h; return true; }
        }
      } else {
        var best = -1, bestD = 1e9;
        for (var c2 = c0; c2 <= c1; c2++) {
          if (isSolidKind(kindAt(sim, c2, r0))) { var d = Math.abs((c2 * TILE + TILE / 2) - (b.x + b.w / 2)); if (d < bestD) { bestD = d; best = c2; } }
        }
        if (best >= 0) { b.y = (r0 + 1) * TILE; b.bump = { c: best, r: r0 }; return true; }
      }
    }
    return false;
  }

  function ev(sim, type, extra) { var e = extra || {}; e.type = type; sim.events.push(e); }
  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

  function respawn(sim, why) {
    var p = sim.p, ph = sim.phys;
    p.x = sim.checkpoint.x; p.y = sim.checkpoint.y; p.vx = 0; p.vy = 0; p.onGround = false; p.rider = null; p.seesaw = null;
    if (sim.body !== sim.level.body) { setBody(sim, sim.level.body); ev(sim, 'gravity', { body: sim.body, reset: true }); }   // coming back to a flag always means the level's own gravity
    p.invuln = ph.INVULN; p.buffer = 0; p.coyote = 0;
    if (sim.inRover) { p.x = sim.checkpoint.x + (ph.PLAYER_W - ph.ROVER_W) / 2; p.y = sim.checkpoint.y + ph.PLAYER_H - ph.ROVER_H; }   // the rover comes back with you
    if (why === 'oxygen') sim.oxygen = keeperAwake(sim) ? ph.OXY_MAX : ph.OXY_RESPAWN;   // the Keeper fight: the round starts over, with full energy
    if (sim.boss && sim.boss.state !== 'down' && sim.boss.state !== 'between' && sim.boss.state !== 'sleep') startKeeperRound(sim, sim.boss, true);   // the Keeper: that round starts again
    sim.respawns++;
    ev(sim, 'respawn', { why: why });
  }
  function hurt(sim, amount, fromX) {
    var p = sim.p, ph = sim.phys;
    if (p.invuln > 0) return;
    sim.oxygen -= amount;
    p.invuln = ph.INVULN;
    p.vx = (p.x + p.w / 2 < fromX) ? -ph.KNOCK_X : ph.KNOCK_X;
    p.vy = -ph.KNOCK_Y; p.onGround = false; p.coyote = 0; p.rider = null; p.jumping = false;
    ev(sim, 'hurt');
  }

  function updateMovers(sim, dt) {
    for (var i = 0; i < sim.movers.length; i++) {
      var m = sim.movers[i], was = m.off;
      m.t += dt;
      // a smooth back-and-forth: speed is the fastest the platform moves, in pixels/s
      m.off = m.range * (0.5 - 0.5 * Math.cos(m.t * m.speed / m.range * 2));
      var d = m.off - was;
      if (m.axis === 'x') { m.x = m.bx + m.off; m.dx = d; m.dy = 0; } else { m.y = m.by + m.off; m.dy = d; m.dx = 0; }
    }
  }
  function updateEnemies(sim, dt) {
    var ph = sim.phys;
    for (var i = 0; i < sim.enemies.length; i++) {
      var e = sim.enemies[i];
      if (!e.alive) { if (e.deadT > 0) e.deadT -= dt; continue; }
      if (e.type === 'bot' || e.type === 'roller') {
        e.vx = e.dir * e.speed;
        if (e.type === 'roller') e.spin += e.vx * dt / 12;
        var hitW = moveX(sim, e, e.vx * dt);
        e.vy = Math.min(e.vy + sim.gravity * dt, ph.MAX_FALL);
        var landed = moveY(sim, e, e.vy * dt);
        if (landed && e.vy > 0) e.vy = 0;
        if (landed) {
          var ahead = e.dir > 0 ? e.x + e.w + 2 : e.x - 2, below = kindAt(sim, Math.floor(ahead / TILE), Math.floor((e.y + e.h + 2) / TILE));
          if (!isSolidKind(below) && below !== T.ONEWAY) { e.dir = -e.dir; e.x += e.dir * 2; }
        }
        if (hitW) e.dir = -e.dir;
        if (e.x < e.homeX - e.range) e.dir = 1; else if (e.x > e.homeX + e.range) e.dir = -1;
        if (e.y > sim.hpx + 64) e.alive = false;
      } else {                                     // dust devil: hovers up and down
        e.t += dt;
        e.y = e.homeY + Math.sin(e.t * 1.7) * ph.DEVIL_AMP;
        e.x = e.homeX - e.w / 2 + Math.sin(e.t * 0.85) * 16;
      }
    }
  }

  // A guardian walks to and fro while its floor is under it; it turns at walls and where its floor ends.
  // When the floor is gone it falls; when it lands it switches off (harmless, for good). Touching one that is on hurts and pushes you back.
  function guardFloorAhead(sim, g) {
    var ahead = g.dir > 0 ? g.x + g.w + 2 : g.x - 2;
    return kindAt(sim, Math.floor(ahead / TILE), Math.floor((g.y + g.h + 2) / TILE)) === g.floor;
  }
  function settleGuardian(sim, g) {               // drop straight down to the ground, with no events (used when a saved game is loaded)
    for (var i = 0; i < 400 && !moveY(sim, g, 8); i++) { /* fall */ }
    g.state = 'off'; g.vy = 0;
  }
  function updateGuardians(sim, dt) {
    var ph = sim.phys, p = sim.p;
    for (var i = 0; i < sim.guardians.length; i++) {
      var g = sim.guardians[i];
      g.t += dt;
      if (g.state === 'off') continue;
      g.vy = Math.min(g.vy + sim.gravity * dt, ph.MAX_FALL);
      var startY = g.y, landed = moveY(sim, g, g.vy * dt);
      if (landed) {
        if (g.vy > 0) g.vy = 0;
        if (g.state === 'falling') { g.state = 'off'; sim.score += ph.PTS_GUARD; ev(sim, 'guardian', { x: g.x + g.w / 2, y: g.y + g.h / 2 }); continue; }
      } else if (g.state === 'on' && g.y > startY + 0.5) { g.state = 'falling'; ev(sim, 'guardian-fall', { x: g.x + g.w / 2, y: g.y }); }
      if (g.state !== 'on') continue;
      if (!guardFloorAhead(sim, g)) g.dir = -g.dir;
      else if (moveX(sim, g, g.dir * ph.GUARD_SPEED * dt)) g.dir = -g.dir;
      if (overlap(p, g)) {                          // you cannot get past it: it pushes you back out the side you came from
        var left = p.x + p.w / 2 < g.x + g.w / 2;
        moveX(sim, p, left ? (g.x - p.w - 0.5) - p.x : (g.x + g.w + 0.5) - p.x);
        if (overlap(p, g)) g.dir = left ? 1 : -1;  // pinned to a wall: the guardian turns round
        p.vx = left ? -sim.phys.KNOCK_X : sim.phys.KNOCK_X;
        hurt(sim, ph.GUARD_HURT, g.x + g.w / 2);
      }
    }
  }

  // ── The Keeper (the Lost City's bonus fight) ──
  // A big old robot the Builders left to guard their star map. It is broken, so it attacks. Each round needs one tool on its
  // glowing weak spots (round.tool, round.spots); fix them all and you get a question (round.q), then the next round.
  // level.boss = { x, minX, maxX (squares: where it starts, and how far it walks), floor (the row its feet stand on, from the top
  // of that row), rounds: [{ tool, spots: [[dx, dy], ...] (pixels from its top-left), speed, every (seconds between stomps),
  // shock (wave speed), smash: [[c, r], ...] (squares it breaks when the round starts), q (a fact id) }] }.
  // state: 'wake' -> 'walk' <-> 'stomp' (wind-up, then the wave, then a rest) / 'flinch' -> 'between' (the question) -> ... -> 'down'.
  function keeperAwake(sim) { var b = sim.boss; return !!b && b.state !== 'sleep' && b.state !== 'down'; }
  // the eye lasers (rounds with r.laser = seconds between shots): aim, then fire along the line
  function keeperEyes(b) { return { x: b.x + 56, y: b.y + 21 }; }
  function updateLaser(sim, b, r, dt) {
    var ph = sim.phys, p = sim.p, L = b.laser;
    if (!r.laser) { L.state = 'idle'; return; }
    if (b.state !== 'walk' && b.state !== 'stomp' && b.state !== 'flinch') { if (L.state !== 'idle') { L.state = 'idle'; L.wait = r.laser; } return; }
    L.t += dt;
    if (L.state === 'idle') {
      L.wait -= dt;
      if (L.wait <= 0) {
        var e = keeperEyes(b), tx = p.x + p.w / 2 - e.x, ty = p.y + p.h / 2 - e.y, d = Math.hypot(tx, ty) || 1;
        L.state = 'aim'; L.t = 0; L.dx = tx / d; L.dy = ty / d; L.hit = false;
        ev(sim, 'keeper-aim', { first: !L.seen }); L.seen = true;
      }
    } else if (L.state === 'aim') {
      if (L.t >= ph.LASER_AIM) { L.state = 'fire'; L.t = 0; ev(sim, 'keeper-laser'); }
    } else if (L.state === 'fire') {
      if (!L.hit && p.invuln <= 0) {                            // the beam: a line from its eyes; are you on it?
        var o = keeperEyes(b), cx = p.x + p.w / 2 - o.x, cy = p.y + p.h / 2 - o.y, along = cx * L.dx + cy * L.dy;
        var off = Math.abs(cx * L.dy - cy * L.dx);
        if (along > 0 && along < ph.LASER_LEN && off < ph.LASER_W / 2 + Math.min(p.w, p.h) / 2) {
          L.hit = true; hurt(sim, ph.LASER_HURT, o.x); b.taunt = ph.TAUNT; ev(sim, 'keeper-taunt');
        }
      }
      if (L.t >= ph.LASER_FIRE) { L.state = 'idle'; L.t = 0; L.wait = r.laser; }
    }
  }
  var KEEPER_VERB = { drill: 'Drill off the cracked armor', welder: 'Weld the cable', heat: 'Melt the ice', shaper: 'Bend the hatch straight' };
  function makeKeeper(sim, cfg, ph) {
    var b = { cfg: cfg, w: ph.KEEPER_W, h: ph.KEEPER_H, x: cfg.x * TILE, y: cfg.floor * TILE - ph.KEEPER_H, minX: cfg.minX * TILE, maxX: cfg.maxX * TILE - ph.KEEPER_W,
              dir: -1, round: 0, spots: [], shocks: [], state: 'sleep', t: 0, stompT: 0, anim: 0, fixed: 0, total: 0,
              hp: ph.KEEPER_HP, maxHp: ph.KEEPER_HP, roundHp: ph.KEEPER_HP, chipped: 0, taunt: 0, flash: 0,
              laser: { state: 'idle', t: 0, wait: 0, dx: 1, dy: 0, hit: false, seen: false } };
    cfg.rounds.forEach(function (r) { b.total += r.spots.length; });
    startKeeperRound(sim, b, false, true);
    b.state = 'sleep';                                          // it sleeps until you come into its hall (cfg.wakeX)
    return b;
  }
  function keeperLine(b, ph) { return b.maxHp - ph.KEEPER_ROUND_HP * (b.round + 1); }   // the health this round ends at (0 for the core)
  function startKeeperRound(sim, b, again, quiet) {
    var ph = sim.phys;
    if (again) b.hp = b.roundHp; else b.roundHp = b.hp;        // falling down starts the round over, at the health it started with
    b.chipped = 0; b.shocks = []; b.x = b.cfg.x * TILE; b.dir = -1; b.t = 0;
    var lr = b.round < b.cfg.rounds.length ? b.cfg.rounds[b.round] : b.cfg.core;
    b.laser.state = 'idle'; b.laser.wait = (lr && lr.laser) ? lr.laser + 1.5 : 0;   // a short calm start before the first shot
    if (b.round >= b.cfg.rounds.length) {                       // the last part: its core is open, and only the Star Sword hurts it now
      b.spots = []; b.state = 'walk'; b.stompT = b.cfg.core.every;
      if (!quiet) ev(sim, 'keeper-core', { again: !!again });
      return;
    }
    var r = b.cfg.rounds[b.round];
    b.spots = r.spots.map(function (s) { return { dx: s[0], dy: s[1], fixed: false }; });
    b.stompT = r.every; b.state = 'walk';
    if (quiet) return;
    (r.smash || []).forEach(function (q) { var i = q[1] * sim.w + q[0]; if (sim.grid[i] === T.ONEWAY || sim.grid[i] === T.BROKEN) sim.grid[i] = T.BROKEN; });
    if (r.smash && r.smash.length) ev(sim, 'keeper-smash', { x: b.x + b.w / 2, y: b.y, again: !!again });
    ev(sim, 'keeper-round', { n: b.round + 1, tool: r.tool, again: !!again });
  }
  function keeperSpotNear(sim) {
    var b = sim.boss, p = sim.p, ph = sim.phys;
    if (!b || (b.state !== 'walk' && b.state !== 'stomp' && b.state !== 'flinch') || !b.spots.length) return null;
    var cx = p.x + p.w / 2, cy = p.y + p.h / 2, best = null, bd = ph.KEEPER_REACH;
    for (var i = 0; i < b.spots.length; i++) {
      var s = b.spots[i]; if (s.fixed) continue;
      var d = Math.hypot(b.x + s.dx - cx, b.y + s.dy - cy);
      if (d <= bd) { bd = d; best = s; }
    }
    return best;
  }
  function fixKeeperSpot(sim, s) {
    var b = sim.boss, ph = sim.phys, r = b.cfg.rounds[b.round];
    if (!s || s.fixed) return;
    s.fixed = true; b.fixed++; sim.score += ph.PTS_KEEPER_SPOT; b.flash = 0.3;
    var left0 = b.spots.filter(function (q) { return !q.fixed; }).length, line = keeperLine(b, ph);
    b.hp = left0 ? Math.max(line, b.hp - Math.round((ph.KEEPER_ROUND_HP - ph.SWORD_CHIP) / r.spots.length)) : line;
    ev(sim, 'keeper-fix', { tool: r.tool, x: b.x + s.dx, y: b.y + s.dy, left: b.spots.filter(function (q) { return !q.fixed; }).length });
    if (b.spots.every(function (q) { return q.fixed; })) {       // the round is done: a question, then the next round (or the end)
      b.state = 'between'; b.t = 0; b.shocks = [];
      ev(sim, 'keeper-cleared', { n: b.round + 1, last: b.round === b.cfg.rounds.length - 1 });
      if (r.q) { sim.pending = r.q; sim.mode = 'question'; }
    } else { b.state = 'flinch'; b.t = 0; }
  }
  // The Star Sword (from the Star Vault's 3 stars): a swing hits what is just in front of you. On the Keeper it does SWORD_HIT,
  // but its armor lets only SWORD_CHIP through in each round: then you hear a clang and need the round's tool. Its open core
  // (after round 4) takes every hit.
  function swingSword(sim) {
    var p = sim.p, ph = sim.phys, b = sim.boss;
    if (sim.swing > 0) return;
    sim.swing = ph.SWORD_TIME;
    var hx = p.facing < 0 ? p.x - ph.SWORD_REACH : p.x + p.w, box = { x: hx, y: p.y - 6, w: ph.SWORD_REACH, h: p.h + 12 };
    ev(sim, 'sword-swing', { x: p.x + p.w / 2, y: p.y + p.h / 2, dir: p.facing < 0 ? -1 : 1 });
    if (!b || (b.state !== 'walk' && b.state !== 'stomp' && b.state !== 'flinch') || !overlap(box, b)) return;
    var core = b.round >= b.cfg.rounds.length;
    if (!core && b.chipped >= ph.SWORD_CHIP) { ev(sim, 'sword-clang', { x: hx + ph.SWORD_REACH / 2, y: p.y, tool: b.cfg.rounds[b.round].tool }); return; }
    b.hp = Math.max(core ? 0 : keeperLine(b, ph), b.hp - ph.SWORD_HIT); b.flash = 0.2;
    if (!core) b.chipped += ph.SWORD_HIT;
    sim.score += 20;
    ev(sim, 'sword-hit', { x: hx + ph.SWORD_REACH / 2, y: p.y + p.h / 2, hp: b.hp });
    if (core && b.hp <= 0) { b.state = 'down'; b.t = 0; b.shocks = []; ev(sim, 'keeper-down', { x: b.x + b.w / 2, y: b.y + b.h / 2 }); }
  }
  function updateKeeper(sim, dt) {
    var b = sim.boss, ph = sim.phys, p = sim.p, r = b.round < b.cfg.rounds.length ? b.cfg.rounds[b.round] : b.cfg.core;
    b.t += dt; b.anim += dt;
    if (b.taunt > 0) b.taunt -= dt;
    if (b.flash > 0) b.flash -= dt;
    if (b.state === 'sleep') { if (p.x > b.cfg.wakeX * TILE) { b.state = 'wake'; b.t = 0; ev(sim, 'keeper-wake', { x: b.x + b.w / 2, y: b.y }); } return; }
    if (b.state === 'down') { if (b.t >= ph.KEEPER_DOWN) { sim.score += ph.PTS_KEEPER; finish(sim); } return; }
    if (b.state === 'between') {
      if (b.t >= ph.KEEPER_BETWEEN) {
        b.round++; startKeeperRound(sim, b, false);             // the next round, or after round 4 its open core
      }
      return;
    }
    if (b.state === 'wake') { if (b.t >= ph.KEEPER_WAKE) { b.state = 'walk'; b.t = 0; } }
    else if (b.state === 'flinch') { if (b.t >= ph.KEEPER_FLINCH) { b.state = 'walk'; b.t = 0; } }
    else if (b.state === 'walk') {
      b.x += b.dir * r.speed * dt;
      if (b.x <= b.minX) { b.x = b.minX; b.dir = 1; } else if (b.x >= b.maxX) { b.x = b.maxX; b.dir = -1; }
      b.stompT -= dt;
      if (b.stompT <= 0) { b.state = 'stomp'; b.t = 0; b.hit = false; ev(sim, 'keeper-windup', { x: b.x + b.w / 2, y: b.y }); }
    } else if (b.state === 'stomp') {
      if (!b.hit && b.t >= ph.KEEPER_WINDUP) {                  // the foot comes down: a wave runs along the floor both ways
        b.hit = true;
        var fy = b.y + b.h - ph.SHOCK_H;
        b.shocks.push({ x: b.x - ph.SHOCK_W, y: fy, w: ph.SHOCK_W, h: ph.SHOCK_H, dir: -1 }, { x: b.x + b.w, y: fy, w: ph.SHOCK_W, h: ph.SHOCK_H, dir: 1 });
        ev(sim, 'keeper-stomp', { x: b.x + b.w / 2, y: b.y + b.h });
      }
      if (b.t >= ph.KEEPER_WINDUP + ph.KEEPER_REST) { b.state = 'walk'; b.t = 0; b.stompT = r.every; }
    }
    for (var i = b.shocks.length - 1; i >= 0; i--) {              // the waves: jump over them
      var w = b.shocks[i];
      w.x += w.dir * r.shock * dt;
      if (w.x + w.w < 0 || w.x > sim.wpx) { b.shocks.splice(i, 1); continue; }
      if (overlap(p, w) && p.invuln <= 0) { hurt(sim, ph.SHOCK_HURT, w.x + w.w / 2); b.taunt = ph.TAUNT; ev(sim, 'keeper-taunt'); }
    }
    updateLaser(sim, b, r, dt);
    if (b.state !== 'wake' && overlap(p, b)) {                    // touching it hurts and pushes you out to the side you are on
      var left = p.x + p.w / 2 < b.x + b.w / 2;
      moveX(sim, p, left ? (b.x - p.w - 0.5) - p.x : (b.x + b.w + 0.5) - p.x);
      if (overlap(p, b)) moveY(sim, p, b.y - p.h - p.y);         // pinned to a wall: up on top of it instead
      if (p.invuln <= 0) { hurt(sim, ph.KEEPER_HURT, b.x + b.w / 2); b.taunt = ph.TAUNT; ev(sim, 'keeper-taunt'); }
    }
  }

  // Dust storms (Mars Mission): level.storm = { every: seconds from one storm to the next, len: how long one lasts, wind: -1 (blows left) or 1 }.
  // sim.storm goes 0 -> 1 -> 0 (it builds up and dies down); the return value is the wind now (-1..1, 0 when calm).
  function updateStorm(sim, dt) {
    var st = sim.level.storm, ph = sim.phys;
    if (!st) return 0;
    var t = (sim.time + (st.offset || 0)) % st.every, on = t >= st.every - st.len, phase = on ? 'storm' : (t >= st.every - st.len - ph.STORM_WARN ? 'warn' : 'calm');
    if (phase !== sim.stormPhase) { if (phase === 'warn') ev(sim, 'storm-warn'); else if (phase === 'storm') ev(sim, 'storm'); else if (sim.stormPhase === 'storm') ev(sim, 'storm-end'); sim.stormPhase = phase; }
    var d = dt / ph.STORM_RAMP;
    sim.storm = on ? Math.min(1, sim.storm + d) : Math.max(0, sim.storm - d);
    return sim.storm * (st.wind < 0 ? -1 : 1);
  }

  function setBody(sim, body) { sim.body = body; sim.gravity = gravityFor(body) * (sim.phys.GRAVITY / MOON_GRAVITY); }

  // The surface height of a seesaw (pixels) at a sideways position: tilt > 0 means the right end is down.
  function seesawY(sim, ss, px) { return ss.y + ss.tilt * sim.phys.SEESAW_DROP * Math.max(-1, Math.min(1, (px - ss.cx) / ss.half)); }
  function updateSeesaws(sim, dt) {
    var ph = sim.phys, p = sim.p;
    for (var i = 0; i < sim.seesaws.length; i++) {
      var ss = sim.seesaws[i], target = 0;
      if (p.seesaw === ss) {                         // you tip it toward the end you stand near; the middle (the balance point) keeps it level
        var off = ((p.x + p.w / 2) - ss.cx) / ss.half, a = Math.abs(off);
        target = a < ph.SEESAW_DEAD ? 0 : (off < 0 ? -1 : 1) * Math.min(1, (a - ph.SEESAW_DEAD) / (1 - ph.SEESAW_DEAD));
      }
      ss.target = target;
      var d = target - ss.tilt, mx = ph.SEESAW_RATE * dt;
      ss.tilt = Math.abs(d) <= mx ? target : ss.tilt + (d < 0 ? -mx : mx);
    }
  }

  // What the Action button would do right now (kept in sim.ctx; no new objects): '' | 'pickup' | 'drop' | 'bin' | 'console'
  function updateContext(sim) {
    var p = sim.p, c = sim.ctx, kind = '', label = '', cx = p.x + p.w / 2, cy = p.y + p.h / 2, i, b;
    if (sim.carrying) {
      kind = 'drop'; label = 'Drop case';
      for (i = 0; i < sim.bins.length; i++) { b = sim.bins[i]; if (Math.abs(cx - (b.c * TILE + TILE / 2)) < 44 && Math.abs(cy - (b.r * TILE + TILE / 2)) < 40) { kind = 'bin'; label = 'Put in bin'; } }
      if (kind === 'drop' && !p.onGround) { kind = ''; label = ''; }
    } else if (sim.sample && sim.sample.state === 'ground' && Math.abs(cx - sim.sample.x) < 30 && Math.abs(cy - sim.sample.y) < 34) { kind = 'pickup'; label = 'Pick up case'; }
    if (!kind && sim.rover && !sim.inRover && Math.abs(cx - (sim.rover.x + p.w / 2 + (sim.phys.ROVER_W - p.w) / 2)) < 40 && Math.abs((p.y + p.h) - (sim.rover.y + sim.phys.ROVER_H)) < 24) { kind = 'rover'; label = 'Get in the rover'; }
    if (!kind && sim.boss) {                         // the Keeper: a weak spot of this round, close enough to fix
      var ks = keeperSpotNear(sim);
      if (ks) {
        var kt = sim.boss.cfg.rounds[sim.boss.round].tool;
        if (sim.tools[kt]) { kind = 'keeper'; label = KEEPER_VERB[kt]; c.spot = ks; } else { kind = 'need'; label = 'You need the ' + TOOL_NAME[kt]; }
      }
    }
    if (!kind && (sim.toolItems.length || sim.boss)) {   // the Lost City (and its bonus level, where you start with every tool): a tool square next to you (in front, under your feet or over your head)
      var fc = p.facing > 0 ? Math.floor((p.x + p.w + 22) / TILE) : Math.floor((p.x - 22) / TILE), r0 = Math.floor(p.y / TILE), r1 = Math.floor((p.y + p.h - 1) / TILE), fr = Math.floor((p.y + p.h + 4) / TILE);
      var spots = [[fc, r0], [fc, r1], [fc, fr], [Math.floor(cx / TILE), fr], [Math.floor(cx / TILE), Math.floor((p.y - 6) / TILE)]];   // in front, under your feet, over your head
      for (i = 0; i < spots.length && !kind; i++) {
        var tk2 = kindAt(sim, spots[i][0], spots[i][1]), need = TOOL_FOR[tk2];
        if (!need || spots[i][0] < 0 || spots[i][0] >= sim.w) continue;
        if (sim.tools[need]) { kind = 'tool'; label = TOOL_VERB[need]; c.tc = spots[i][0]; c.tr = spots[i][1]; }
        else { kind = 'need'; label = 'You need the ' + TOOL_NAME[need]; }
      }
    }
    if (!kind) for (i = 0; i < sim.carvings.length; i++) { b = sim.carvings[i]; if (Math.abs(cx - (b.c * TILE + TILE / 2)) < 40 && Math.abs((p.y + p.h) - (b.r + 1) * TILE) < 20) { kind = 'carving'; label = 'Look at the carving'; sim.ctx.index = i; } }
    if (!kind) for (i = 0; i < sim.consoles.length; i++) { b = sim.consoles[i]; if (Math.abs(cx - (b.c * TILE + TILE / 2)) < 44 && Math.abs(cy - (b.r * TILE + TILE / 2)) < 40) { kind = 'console'; label = 'Launch console'; } }
    if (!kind && sim.tools.sword) { kind = 'sword'; label = 'Swing the Star Sword'; }   // nothing else here: the ACT button swings it
    c.kind = kind; c.label = label;
  }
  function doAction(sim) {
    var p = sim.p, k = sim.ctx.kind;
    if (k === 'pickup') { sim.sample.state = 'carried'; sim.carrying = true; sim.mass = 1 + sim.phys.CARGO_MASS; ev(sim, 'pickup'); }
    else if (k === 'drop') { sim.sample.state = 'ground'; sim.sample.x = p.x + p.w / 2; sim.sample.y = p.y + p.h - 11; sim.carrying = false; sim.mass = 1; ev(sim, 'drop'); }
    else if (k === 'bin') { sim.sample.state = 'bin'; sim.carrying = false; sim.mass = 1; sim.delivered = true; sim.score += sim.phys.PTS_SAMPLE; ev(sim, 'deliver'); }
    else if (k === 'console') { sim.mode = 'console'; ev(sim, 'console'); }
    else if (k === 'rover') boardRover(sim);
    else if (k === 'tool') useTool(sim, sim.ctx.tc, sim.ctx.tr);
    else if (k === 'keeper') fixKeeperSpot(sim, sim.ctx.spot);
    else if (k === 'sword') swingSword(sim);
    else if (k === 'carving') { var cv = sim.carvings[sim.ctx.index]; if (!cv.seen) { cv.seen = true; sim.carvingsSeen++; sim.score += sim.phys.PTS_ROCK * 4; } ev(sim, 'carving', { index: sim.ctx.index, text: cv.text }); }
  }
  // Use a tool on the square (c, r): it and every square of the same kind joined to it change (a whole crack, bridge, ice wall or gate).
  function useTool(sim, c, r) {
    var from = kindAt(sim, c, r), to = TOOL_TURNS[from];
    if (to === undefined) return;
    var stack = [[c, r]], n = 0;
    while (stack.length) {
      var q = stack.pop(), qc = q[0], qr = q[1];
      if (qc < 0 || qc >= sim.w || qr < 0 || qr >= sim.h || sim.grid[qr * sim.w + qc] !== from) continue;
      sim.grid[qr * sim.w + qc] = to; sim.changed.push(qc + ',' + qr); n++;
      stack.push([qc + 1, qr], [qc - 1, qr], [qc, qr + 1], [qc, qr - 1]);
    }
    ev(sim, 'tool-use', { tool: TOOL_FOR[from], n: n, x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 });
  }
  // Get in the rover: the player's box becomes the rover's box, standing where the rover is parked.
  function boardRover(sim) {
    var p = sim.p, ph = sim.phys, rv = sim.rover;
    sim.inRover = true;
    p.x = rv.x; p.y = rv.y; p.w = ph.ROVER_W; p.h = ph.ROVER_H; p.vx = 0; p.vy = 0; p.facing = 1; p.seesaw = null; p.rider = null;
    sim.score += ph.PTS_ROVER;
    ev(sim, 'rover');
  }

  // ── the launch console (level 4): thrust (up) must be bigger than weight (down) ──
  // n crates loaded, setting = the thrust dial (1..THRUST_SETTINGS). Returns { thrust, weight, state: 'lift' | 'balanced' | 'heavy' }.
  function launchCheck(n, setting, phys) {
    phys = phys || PHYS;
    var weight = phys.ROCKET_WEIGHT + n * phys.CRATE_WEIGHT, thrust = setting * phys.THRUST_STEP;
    return { n: n, setting: setting, thrust: thrust, weight: weight, state: thrust > weight ? 'lift' : (thrust === weight ? 'balanced' : 'heavy') };
  }
  function launchNow(sim, n, setting) {
    var ph = sim.phys;
    n = Math.max(0, Math.min(sim.cargoGot, Math.floor(n) || 0)); setting = Math.max(1, Math.min(ph.THRUST_SETTINGS, Math.floor(setting) || 1));
    var r = launchCheck(n, setting, ph);
    if (sim.mode !== 'console') { r.started = false; return r; }
    if (r.state === 'lift') { sim.mode = 'launch'; sim.launchT = 0; sim.loaded = n; sim.score += n * ph.PTS_CARGO; ev(sim, 'launch', { n: n }); r.started = true; }
    else { r.started = false; ev(sim, 'launch-stay', { state: r.state }); }
    return r;
  }

  function stepSim(sim, input) {
    var ph = sim.phys, p = sim.p, dt = DT;
    if (sim.mode === 'launch') { sim.launchT += dt; if (sim.launchT >= ph.LAUNCH_TIME) finish(sim); return; }
    if (sim.mode !== 'play') return;
    sim.time += dt;
    updateMovers(sim, dt);
    updateSeesaws(sim, dt);
    // ride a moving platform
    if (p.rider) { moveX(sim, p, p.rider.dx); if (p.rider.dy) moveY(sim, p, p.rider.dy); }
    p.rider = null;
    if (p.seesaw) { var sw = p.seesaw; p.y = seesawY(sim, sw, p.x + p.w / 2) - p.h; }

    // ── input -> speed ──
    var dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var pressed = !!input.jump && !p.jumpPrev;
    if (pressed) p.buffer = ph.JUMP_BUFFER; else if (p.buffer > 0) p.buffer -= dt;
    p.jumpPrev = !!input.jump;
    var grounded = p.onGround, grip = 1, mass = sim.mass, inR = sim.inRover;
    var wind = updateStorm(sim, dt);              // Mars dust storms: 0 on every Moon level
    var RUN = inR ? ph.ROVER_RUN : ph.MAX_RUN, ACC = inR ? ph.ROVER_ACCEL : ph.ACCEL, TURN = inR ? ph.ROVER_TURN : ph.TURN_ACCEL, FRIC = inR ? ph.ROVER_FRICTION : ph.FRICTION;
    if (grounded && p.seesaw === null) { var gk = kindAt(sim, Math.floor((p.x + p.w / 2) / TILE), Math.floor((p.y + p.h + 1) / TILE)); if (gk === T.DUST) grip = ph.DUST_GRIP; }
    sim.grip = grip;
    if (dir !== 0) {
      var turning = p.vx !== 0 && (p.vx > 0) !== (dir > 0);
      // the same push on more mass gives less speed-up (acceleration = push / mass); a slick gives little grip, so little push too
      var acc = grounded ? (turning ? TURN : ACC) * grip / mass : (inR ? ph.ROVER_AIR : (turning ? ph.AIR_TURN : ph.AIR_ACCEL));
      p.vx += dir * acc * dt;
      var runCap = wind && (dir > 0) !== (wind > 0) ? RUN * (1 - ph.STORM_SLOW * Math.abs(wind)) : RUN;   // into the wind: slower
      if (runCap === RUN) { if (p.vx > RUN) p.vx = RUN; else if (p.vx < -RUN) p.vx = -RUN; }
      else if (p.vx > runCap) p.vx = Math.max(runCap, p.vx - acc * dt * 2); else if (p.vx < -runCap) p.vx = Math.min(-runCap, p.vx + acc * dt * 2);   // slow down to it smoothly
      p.facing = dir;
    } else {
      var fr = (grounded ? FRIC * grip : ph.AIR_FRICTION) * dt;
      if (p.vx > fr) p.vx -= fr; else if (p.vx < -fr) p.vx += fr; else p.vx = 0;
    }
    if (wind && !grounded) { p.vx += wind * ph.STORM_AIR * dt; if (p.vx > RUN) p.vx = RUN; else if (p.vx < -RUN) p.vx = -RUN; }   // the storm pushes you in the air
    // ── jump (with coyote time and a buffered press) ──
    if (grounded) p.coyote = ph.COYOTE; else if (p.coyote > 0) p.coyote -= dt;
    if (p.buffer > 0 && p.coyote > 0) {
      p.vy = -(inR ? ph.ROVER_JUMP_V : ph.JUMP_V) / Math.sqrt(mass); p.onGround = false; p.coyote = 0; p.buffer = 0; p.jumping = true; p.seesaw = null;   // the same leg push lifts more mass less high
      ev(sim, 'jump');
    } else if (pressed && sim.tools.jets && !grounded && p.coyote <= 0 && !p.airJumped && !inR) {   // Jump Jets: one more jump in the air
      p.vy = -ph.JETS_V / Math.sqrt(mass); p.airJumped = true; p.jumping = true; p.buffer = 0; p.seesaw = null;
      ev(sim, 'jets');
    }
    if (grounded) p.airJumped = false;
    var g = sim.gravity * ((p.jumping && p.vy < 0 && !input.jump) ? ph.JUMP_CUT : 1);   // letting go cuts a jump short (springs and stomp bounces are not cut)
    // the Booster Pack: holding JUMP in the air, once the jump has slowed down, flies you up while there is fuel
    var boosting = !grounded && !inR && !!input.jump && sim.boost > 0 && (p.boosting || p.vy > -ph.BOOST_V);   // (once going, it keeps going)
    if (boosting) {
      if (!p.boosting) ev(sim, 'boost');
      p.vy = Math.max(-ph.BOOST_V, p.vy - ph.BOOST_ACCEL * dt); p.jumping = false; p.seesaw = null;
      sim.boost = Math.max(0, sim.boost - dt);
      if (sim.boost <= 0) ev(sim, 'boost-empty');
    } else p.vy += g * dt;
    p.boosting = boosting;
    if (p.vy >= 0) p.jumping = false;
    if (p.vy > ph.MAX_FALL) p.vy = ph.MAX_FALL;

    // ── move ──
    if (moveX(sim, p, p.vx * dt)) {
      // the rover climbs a step up to one square high by itself (its big wheels); the astronaut has to jump
      var climbed = false;
      if (inR && grounded && p.vx !== 0) {
        var sy = p.y, sdir = p.vx > 0 ? 1 : -1;
        for (var lift = 4; lift <= TILE + 4 && !climbed; lift += 4) {
          p.y = sy - lift;
          if (boxHitsSolid(sim, p)) break;              // a ceiling: no room to climb
          p.x += sdir * 3;
          if (!boxHitsSolid(sim, p)) climbed = true; else p.x -= sdir * 3;
        }
        if (!climbed) p.y = sy;
      }
      if (!climbed) p.vx = 0;
    }
    var prevBottom = p.y + p.h;
    var stopped = moveY(sim, p, p.vy * dt);
    p.onGround = false;
    if (stopped) {
      if (p.vy > 0) { p.onGround = true; p.vy = 0; }
      else {
        p.vy = 0;
        if (p.bump) bumpTile(sim, p.bump);
      }
    }
    if (p.vy >= 0 && sim.seesaws.length) {          // land on (or keep standing on) a seesaw
      var cxp = p.x + p.w / 2, was = p.seesaw;
      p.seesaw = null;
      for (var si = 0; si < sim.seesaws.length; si++) {
        var s2 = sim.seesaws[si];
        if (cxp > s2.x && cxp < s2.x + s2.w) {
          var sy = seesawY(sim, s2, cxp);
          if (p.y + p.h >= sy - 1 && (prevBottom <= sy + 8 || was === s2)) { p.y = sy - p.h; p.vy = 0; p.onGround = true; p.seesaw = s2; break; }
        }
      }
    } else if (p.vy < 0) p.seesaw = null;
    if (p.vy >= 0) {                                // land on a moving platform
      for (var mi = 0; mi < sim.movers.length; mi++) {
        var m = sim.movers[mi];
        if (p.x + p.w > m.x && p.x < m.x + m.w && prevBottom <= m.y + 6 + Math.max(0, m.dy) && p.y + p.h >= m.y) {
          p.y = m.y - p.h; p.vy = 0; p.onGround = true; p.rider = m; break;
        }
      }
    }
    if (p.invuln > 0) p.invuln -= dt;
    if (sim.swing > 0) sim.swing = Math.max(0, sim.swing - dt);
    if (inR) { sim.rover.x = p.x; sim.rover.y = p.y; sim.rover.facing = p.facing; sim.rover.spin += p.vx * dt / 9; }
    if (sim.mode !== 'play') return;               // a crate was bumped: the question is open

    // ── springs, checkpoints, hazards, items ──
    var cx = Math.floor((p.x + p.w / 2) / TILE), by = Math.floor((p.y + p.h - 1) / TILE), tk = kindAt(sim, cx, by);
    if (tk === T.SPRING && p.vy >= 0 && p.y + p.h > by * TILE + TILE - 14) {
      p.vy = -ph.SPRING_V / Math.sqrt(mass); p.onGround = false; p.coyote = 0; p.jumping = false;
      ev(sim, 'spring');
    } else if (tk === T.FLAG) {
      // a charging pad fills your energy, but not while the Keeper is fighting you: then it only saves your place
      if (sim.level.chargePads && sim.oxygen < ph.OXY_MAX && !keeperAwake(sim)) { sim.oxygen = ph.OXY_MAX; sim.lowWarned = false; ev(sim, 'charge'); }
      if (sim.boostOwned && sim.boost < ph.BOOST_TIME) { sim.boost = ph.BOOST_TIME; ev(sim, 'boost-fill', { pad: true }); }   // a charging pad fills the Booster Pack too   // the Lost City: a charging pad fills your energy
      for (var fi = 0; fi < sim.flags.length; fi++) {
        var f = sim.flags[fi];
        if (f.c === cx && f.r === by && !f.on) {
          for (var fj = 0; fj < sim.flags.length; fj++) sim.flags[fj].on = false;
          f.on = true;
          sim.checkpoint = { x: f.c * TILE + (TILE - p.w) / 2, y: (f.r + 1) * TILE - p.h };
          ev(sim, 'checkpoint');
        }
      }
    }
    // gravity pads (level 3), weight plates and doors
    if (sim.pads && (tk === T.PADM || tk === T.PADA || tk === T.PADE)) {
      var nb = PAD_BODY[tk];
      if (nb !== sim.body) { var from = sim.body; setBody(sim, nb); ev(sim, 'gravity', { body: nb, from: from }); }
    }
    if (sim.plates.length && p.onGround && (tk === T.PLATEM || tk === T.PLATEE)) {
      for (var qi = 0; qi < sim.plates.length; qi++) {
        var pq = sim.plates[qi];
        if (pq.c !== cx || pq.r !== by || pq.on) continue;
        var weight = GRAVITY_MS2[sim.body] * sim.mass;                    // weight = mass x gravity: on the Moon you are too light to press it
        if (weight >= (pq.need === 'earth' ? ph.PLATE_EARTH : ph.PLATE_MARS)) {
          pq.on = true; var dg = sim.doors[pq.group];
          if (dg) { dg.open = true; dg.cells.forEach(function (d) { sim.grid[d.r * sim.w + d.c] = T.AIR; }); }
          ev(sim, 'door', { group: pq.group });
        } else if (!pq.hinted) { pq.hinted = true; ev(sim, 'plate-light', { need: pq.need }); }
      }
    } else if (sim.plates.length) { for (var qj = 0; qj < sim.plates.length; qj++) sim.plates[qj].hinted = sim.plates[qj].hinted && (sim.plates[qj].c === cx && sim.plates[qj].r === by); }
    // the Action button: pick up, drop, put in the bin, open the console
    updateContext(sim);
    if (input.act && !p.actPrev && sim.ctx.kind) doAction(sim);
    p.actPrev = !!input.act;
    if (sim.mode !== 'play') return;
    var hx0 = Math.floor((p.x + 2) / TILE), hx1 = Math.floor((p.x + p.w - 3) / TILE), hy0 = Math.floor((p.y + 4) / TILE), hy1 = Math.floor((p.y + p.h - 1) / TILE);
    for (var hy = hy0; hy <= hy1; hy++) for (var hx = hx0; hx <= hx1; hx++) {
      if (!inR && kindAt(sim, hx, hy) === T.HAZARD && p.y + p.h > hy * TILE + TILE - 18) hurt(sim, ph.OXY_HURT, hx * TILE + TILE / 2);   // the rover's tyres roll over crystals
    }
    var i, it, wx = (p.w - ph.PLAYER_W) / 2;           // in the rover, things are picked up along its whole width
    for (i = 0; i < sim.rocks.length; i++) {
      it = sim.rocks[i];
      if (!it.taken && Math.abs(it.x - (p.x + p.w / 2)) < 16 + wx && Math.abs(it.y - (p.y + p.h / 2)) < 20) { it.taken = true; sim.rocksGot++; sim.score += ph.PTS_ROCK; ev(sim, 'rock', { x: it.x, y: it.y }); }
    }
    for (i = 0; i < sim.cargo.length; i++) {
      it = sim.cargo[i];
      if (!it.taken && Math.abs(it.x - (p.x + p.w / 2)) < 18 + wx && Math.abs(it.y - (p.y + p.h / 2)) < 22) { it.taken = true; sim.cargoGot++; sim.score += 20; ev(sim, 'cargo', { x: it.x, y: it.y }); }
    }
    for (i = 0; i < sim.toolItems.length; i++) {
      it = sim.toolItems[i];
      if (!it.taken && !sim.tools[it.tool] && Math.abs(it.x - (p.x + p.w / 2)) < 18 + wx && Math.abs(it.y - (p.y + p.h / 2)) < 24) { it.taken = true; sim.tools[it.tool] = true; sim.score += 100; ev(sim, 'tool', { tool: it.tool, name: TOOL_NAME[it.tool], x: it.x, y: it.y }); }
    }
    for (i = 0; i < sim.stars.length; i++) {             // the Keeper's Star Vault: 3 stars merge into the Star Sword and open the gate
      it = sim.stars[i];
      if (!it.taken && Math.abs(it.x - (p.x + p.w / 2)) < 18 && Math.abs(it.y - (p.y + p.h / 2)) < 22) {
        it.taken = true; sim.starsGot++; sim.score += ph.PTS_STAR; ev(sim, 'star', { x: it.x, y: it.y, n: sim.starsGot, of: sim.stars.length });
        if (sim.starsGot === sim.stars.length) {
          sim.tools.sword = true;
          sim.doors.forEach(function (d) { d.open = true; d.cells.forEach(function (q) { sim.grid[q.r * sim.w + q.c] = T.AIR; }); });
          ev(sim, 'sword', { x: it.x, y: it.y });
        }
      }
    }
    for (i = 0; i < sim.boosters.length; i++) {          // a Booster Pack: never used up, so you can always come back to fill it
      it = sim.boosters[i];
      if (!inR && sim.boost < ph.BOOST_TIME - 0.01 && Math.abs(it.x - (p.x + p.w / 2)) < 18 && Math.abs(it.y - (p.y + p.h / 2)) < 22) {
        var first = !sim.boostOwned; sim.boostOwned = true; sim.boost = ph.BOOST_TIME; ev(sim, 'boost-fill', { first: first, x: it.x, y: it.y });
      }
    }
    for (i = 0; i < sim.canisters.length; i++) {
      it = sim.canisters[i];
      if (!it.taken && Math.abs(it.x - (p.x + p.w / 2)) < 18 + wx && Math.abs(it.y - (p.y + p.h / 2)) < 22) {
        it.taken = true; sim.oxygen = Math.min(ph.OXY_MAX, sim.oxygen + ph.OXY_CANISTER); ev(sim, 'oxygen', { x: it.x, y: it.y });
      }
    }

    // ── enemies ──
    updateEnemies(sim, dt);
    for (i = 0; i < sim.enemies.length; i++) {
      var e = sim.enemies[i];
      if (!e.alive || !overlap(p, e)) continue;
      if (inR && e.stompable) {                      // the rover flattens a bot or a roller it drives into
        e.alive = false; e.deadT = 0.35; sim.score += ph.PTS_STOMP; ev(sim, 'stomp', { x: e.x, y: e.y });
      } else if (e.stompable && p.vy > 0 && prevBottom <= e.y + 10) {
        e.alive = false; e.deadT = 0.35;
        p.vy = input.jump ? -ph.STOMP_V_HOLD : -ph.STOMP_V; p.onGround = false; p.jumping = false;
        sim.score += ph.PTS_STOMP; ev(sim, 'stomp', { x: e.x, y: e.y });
      } else hurt(sim, ph.OXY_HURT, e.x + e.w / 2);
    }

    if (sim.guardians.length) updateGuardians(sim, dt);
    if (sim.boss) { updateKeeper(sim, dt); if (sim.mode !== 'play') return; }

    // ── oxygen, falling, the goal ──
    sim.oxygen -= sim.oxyDrain * (inR ? ph.ROVER_OXY : 1) * dt;      // the rover's closed cabin saves oxygen
    if (sim.oxygen > ph.OXY_LOW) sim.lowWarned = false;
    else if (!sim.lowWarned && sim.oxygen > 0) { sim.lowWarned = true; ev(sim, 'oxygen-low'); }
    if (p.y > sim.hpx + 48) { sim.falls++; sim.oxygen = Math.max(5, sim.oxygen - ph.OXY_FALL); ev(sim, 'fall'); respawn(sim, 'fall'); }
    else if (sim.oxygen <= 0) respawn(sim, 'oxygen');
    if (sim.goalRect && !sim.launchLevel && overlap(p, sim.goalRect)) {
      if (sim.hasBin && !sim.delivered) { if (!sim.needHint) { sim.needHint = true; ev(sim, 'need-sample'); } }
      else finish(sim);
    } else sim.needHint = false;
  }

  function bumpTile(sim, b) {
    var k = kindAt(sim, b.c, b.r);
    if (k !== T.CRATE) return;
    sim.grid[b.r * sim.w + b.c] = T.USED;
    var crate = null;
    for (var i = 0; i < sim.crates.length; i++) if (sim.crates[i].c === b.c && sim.crates[i].r === b.r) crate = sim.crates[i];
    if (crate) crate.used = true;
    if (crate && crate.pool.length > 1) {          // a crate holds a few facts; it gives the first one this student has not found yet
      var pick = crate.pool[0];
      for (var pi = 0; pi < crate.pool.length; pi++) if (!(sim.known && sim.known(crate.pool[pi]))) { pick = crate.pool[pi]; break; }
      crate.id = pick;
    }
    sim.pending = crate ? crate.id : null;
    ev(sim, 'crate', { id: sim.pending, c: b.c, r: b.r });
    if (sim.pending) sim.mode = 'question';
  }
  // The student answered. question = { id, answer }. Never costs oxygen. Returns { right, correct }.
  function answerQuestion(sim, question, choice) {
    var ph = sim.phys, right = choice === question.answer;
    sim.factsFound++;
    if (right) { sim.factsRight++; if (!sim.boss) sim.oxygen = Math.min(ph.OXY_MAX, sim.oxygen + ph.OXY_CORRECT); sim.score += ph.PTS_FACT_RIGHT; }   // the Keeper fight: points, but no energy
    else sim.score += ph.PTS_FACT_WRONG;
    sim.pending = null;
    sim.mode = 'play';
    ev(sim, right ? 'fact-right' : 'fact-wrong', { id: question.id });
    return { right: right, correct: question.answer };
  }
  function finish(sim) {
    var ph = sim.phys, oxy = Math.max(0, Math.round(sim.oxygen));
    sim.mode = 'done';
    sim.result = {
      levelId: sim.level.id, time: Math.round(sim.time * 10) / 10, rocks: sim.rocksGot, rocksTotal: sim.rocksTotal,
      facts: sim.factsFound, factsTotal: sim.cratesTotal, factsRight: sim.factsRight, oxygen: oxy,
      score: sim.score + ph.PTS_FINISH + oxy * ph.PTS_OXY,
      cargo: sim.loaded, cargoTotal: sim.cargoTotal, sample: sim.hasBin ? sim.delivered : null,
      carvings: sim.carvingsSeen, carvingsTotal: sim.carvings.length
    };
    ev(sim, 'goal');
  }
  // ── saving a big world (the Lost City): what you have done, so the next class can go on from the last charging pad ──
  function saveStateOf(sim) {
    var on = -1, i;
    for (i = 0; i < sim.flags.length; i++) if (sim.flags[i].on) on = i;
    function idx(list, f) { var out = []; for (var j = 0; j < list.length; j++) if (f(list[j])) out.push(j); return out; }
    return { v: 1, tools: Object.keys(sim.tools).filter(function (k) { return sim.tools[k]; }), changed: sim.changed.slice(),
             crates: idx(sim.crates, function (c) { return c.used; }), rocks: idx(sim.rocks, function (r) { return r.taken; }),
             cans: idx(sim.canisters, function (r) { return r.taken; }), carvings: idx(sim.carvings, function (r) { return r.seen; }),
             flag: on, score: sim.score, time: Math.round(sim.time * 10) / 10, facts: sim.factsFound, right: sim.factsRight,
             guards: idx(sim.guardians, function (g) { return g.state !== 'on'; }), booster: sim.boostOwned };
  }
  function restoreState(sim, st) {
    if (!st || st.v !== 1) return;
    function each(list, f) { if (Array.isArray(list)) list.forEach(function (n) { if (typeof n === 'number' && n >= 0) f(n); }); }
    (st.tools || []).forEach(function (t) { if (TOOL_NAME[t]) sim.tools[t] = true; });
    sim.toolItems.forEach(function (t) { if (sim.tools[t.tool]) t.taken = true; });
    each(st.crates, function (n) { var c = sim.crates[n]; if (c) { c.used = true; sim.grid[c.r * sim.w + c.c] = T.USED; } });
    each(st.rocks, function (n) { var r = sim.rocks[n]; if (r && !r.taken) { r.taken = true; sim.rocksGot++; } });
    each(st.cans, function (n) { if (sim.canisters[n]) sim.canisters[n].taken = true; });
    each(st.carvings, function (n) { var k = sim.carvings[n]; if (k && !k.seen) { k.seen = true; sim.carvingsSeen++; } });
    (st.changed || []).forEach(function (key) {                     // a square a tool changed: change it again
      var m = /^(\d+),(\d+)$/.exec(String(key)); if (!m) return;
      var c = +m[1], r = +m[2], k = kindAt(sim, c, r), to = TOOL_TURNS[k];
      if (to !== undefined && c < sim.w && r < sim.h) { sim.grid[r * sim.w + c] = to; sim.changed.push(c + ',' + r); }
    });
    each(st.guards, function (n) { var g = sim.guardians[n]; if (g) settleGuardian(sim, g); });
    var f = sim.flags[st.flag];
    if (f) {
      f.on = true; sim.checkpoint = { x: f.c * TILE + (TILE - sim.p.w) / 2, y: (f.r + 1) * TILE - sim.p.h };
      sim.p.x = sim.checkpoint.x; sim.p.y = sim.checkpoint.y; sim.p.vx = sim.p.vy = 0;
    }
    if (typeof st.score === 'number') sim.score = st.score;
    if (typeof st.time === 'number') sim.time = st.time;
    if (typeof st.facts === 'number') sim.factsFound = st.facts;
    if (typeof st.right === 'number') sim.factsRight = st.right;
    if (st.booster === true && sim.boosters.length) { sim.boostOwned = true; sim.boost = sim.phys.BOOST_TIME; }   // you come back at a charging pad, so the pack is full
  }
  function snapshotOf(sim) { return { x: sim.p.x, y: sim.p.y, vx: sim.p.vx, vy: sim.p.vy, onGround: sim.p.onGround, oxygen: sim.oxygen, score: sim.score, mode: sim.mode, inRover: sim.inRover }; }

  // ── camera: follows with smoothing, clamped to the level ──
  function createCamera() { return { x: 0, y: 0 }; }
  function cameraTarget(sim, cam, out) {
    var p = sim.p, tx = p.x + p.w / 2 + p.facing * 36 - VIEW_W / 2, ty = p.y + p.h / 2 - VIEW_H * 0.58;
    var b = cam.bounds;                            // the Lost City: the camera stays inside the room you are in (a small room sits in the middle)
    if (b) {
      out.x = b.w <= VIEW_W ? b.x + (b.w - VIEW_W) / 2 : Math.max(b.x, Math.min(b.x + b.w - VIEW_W, tx));
      out.y = b.h <= VIEW_H ? b.y + (b.h - VIEW_H) / 2 : Math.max(b.y, Math.min(b.y + b.h - VIEW_H, ty));
      return out;
    }
    out.x = Math.max(0, Math.min(sim.wpx - VIEW_W, tx)); out.y = Math.max(0, Math.min(sim.hpx - VIEW_H, ty));
    return out;
  }
  var _ct = { x: 0, y: 0 };
  function updateCamera(sim, cam, dt, snap) {
    cameraTarget(sim, cam, _ct);
    var k = snap ? 1 : 1 - Math.exp(-dt * 6);
    if (cam.bounds && !snap) k = 1 - Math.exp(-dt * 10);
    cam.x += (_ct.x - cam.x) * k; cam.y += (_ct.y - cam.y) * k;
    if (cam.bounds) return;
    cam.x = Math.max(0, Math.min(Math.max(0, sim.wpx - VIEW_W), cam.x)); cam.y = Math.max(0, Math.min(Math.max(0, sim.hpx - VIEW_H), cam.y));
  }

  // ── how far can the astronaut jump? (used by the level checker, the tests and any level builder) ──
  function jumpStats(phys, body, mass) {
    phys = phys || PHYS;
    var g = gravityFor(body || 'moon') * (phys.GRAVITY / MOON_GRAVITY), m = mass || 1, v = phys.JUMP_V / Math.sqrt(m), sv = phys.SPRING_V / Math.sqrt(m);
    return { gravity: g, height: v * v / (2 * g), airtime: 2 * v / g, distance: phys.MAX_RUN * 2 * v / g,
             springHeight: sv * sv / (2 * g), jumpV: v };
  }

  // ── personal bests, unlocking, the mission log: saved in localStorage under 'moongame-<uid>' ──
  // Any storage failure (private mode, blocked) is swallowed: the game keeps everything in memory.
  function mergeBest(prev, res) {
    var b = prev ? { score: prev.score || 0, time: prev.time || 0, facts: prev.facts || 0, rocks: prev.rocks || 0 } : null, isNew = { score: false, time: false, facts: false, rocks: false, first: !b };
    if (!b) b = { score: 0, time: 0, facts: 0, rocks: 0 };
    if (res.score > b.score) { b.score = res.score; isNew.score = true; }
    if (!b.time || res.time < b.time) { if (b.time) isNew.time = true; b.time = res.time; }
    if (res.facts > b.facts) { b.facts = res.facts; isNew.facts = true; }
    if (res.rocks > b.rocks) { b.rocks = res.rocks; isNew.rocks = true; }
    return { best: b, isNew: isNew };
  }
  // prefix (optional): the start of the storage key; Mars Mission passes 'marsgame-' so its bests are kept apart.
  function createStore(uid, storage, prefix) {
    var key = (prefix || 'moongame-') + String(uid || 'guest'), mem = null;
    function ls() { try { return storage !== undefined ? storage : root.localStorage; } catch (e) { return null; } }
    var data = { v: 1, best: {}, unlocked: [], facts: {}, mute: false, done: false };
    try {
      var s = ls(), raw = s ? s.getItem(key) : null, got = raw ? JSON.parse(raw) : null;
      if (got && typeof got === 'object') {
        if (got.best && typeof got.best === 'object') data.best = got.best;
        if (Array.isArray(got.unlocked)) data.unlocked = got.unlocked.filter(function (x) { return typeof x === 'string'; });
        if (got.facts && typeof got.facts === 'object') data.facts = got.facts;
        data.mute = got.mute === true; data.done = got.done === true;
      }
    } catch (e) { /* unreadable or blocked: start fresh, in memory */ }
    function save() { try { var s2 = ls(); if (s2) s2.setItem(key, JSON.stringify(data)); } catch (e) { mem = data; } }
    return {
      key: key,
      data: data,
      getBest: function (id) { return Object.prototype.hasOwnProperty.call(data.best, id) ? data.best[id] : null; },
      // record a finished level; opens the next one; returns { best, isNew }
      recordResult: function (id, res, nextId) {
        var m = mergeBest(this.getBest(id), res);
        data.best[id] = m.best;
        if (nextId && data.unlocked.indexOf(nextId) < 0) data.unlocked.push(nextId);
        save();
        return m;
      },
      // level i is open when it is the first, the one before it has been finished, or it was unlocked before
      isUnlocked: function (levels, i) {
        if (i <= 0) return true;
        return !!this.getBest(levels[i - 1].id) || data.unlocked.indexOf(levels[i].id) >= 0;
      },
      addFact: function (id, right) { if (typeof id !== 'string') return; var o = data.facts[id]; data.facts[id] = { right: !!(right || (o && o.right)), at: (o && o.at) || Date.now() }; save(); },
      facts: function () { return data.facts; },
      markComplete: function () { data.done = true; save(); },          // the last mission finished
      isComplete: function () { return data.done === true; },
      getMute: function () { return data.mute === true; },
      setMute: function (m) { data.mute = !!m; save(); }
    };
  }

  // ── the questions ──
  function validateQuestion(q, topics) {
    var bad = [];
    if (!q || typeof q !== 'object') return ['not an object'];
    if (typeof q.id !== 'string' || !/^[a-z0-9-]{3,40}$/.test(q.id)) bad.push('bad id');
    if ((topics || root.MOON_TOPICS || []).indexOf(q.topic) < 0) bad.push('unknown topic ' + q.topic);
    if (typeof q.fact !== 'string' || q.fact.length < 10 || q.fact.length > 300) bad.push('fact length');
    if (typeof q.q !== 'string' || q.q.length < 5) bad.push('question missing');
    if (!Array.isArray(q.options) || q.options.length !== 3 || q.options.some(function (o) { return typeof o !== 'string' || !o; })) bad.push('needs exactly 3 options');
    if (q.answer !== 0 && q.answer !== 1 && q.answer !== 2) bad.push('answer must be 0, 1 or 2');
    if (typeof q.why !== 'string' || q.why.length < 5) bad.push('why missing');
    return bad;
  }
  // how many facts of each topic this student has found: [{ topic, found, total }]
  function topicCounts(list, topics, found) {
    return topics.map(function (t) {
      var all = list.filter(function (q) { return q.topic === t; });
      return { topic: t, total: all.length, found: all.filter(function (q) { return found && Object.prototype.hasOwnProperty.call(found, q.id); }).length };
    });
  }
  function createQuestions(list) {
    var by = {};
    (list || []).forEach(function (q) { if (q && typeof q.id === 'string') by[q.id] = q; });
    return { get: function (id) { return Object.prototype.hasOwnProperty.call(by, id) ? by[id] : null; }, all: function () { return list || []; } };
  }

  // ── the level checker ──
  // Returns a list of problems (empty = fine). Checks: the map is rectangular, one start, one goal, only known characters, a fact for
  // every crate, the pieces of each mechanic match up (case and bin, plates and doors, the launch console), and that everything a student
  // is meant to reach CAN be reached by the "maximum jump rule" (the jump worked out from the physics numbers, with a safety margin)
  // in every gravity the level can put you in. Then the no-softlock rules: from the start and from EVERY checkpoint flag (where you
  // come back with the level's own gravity) the goal can be reached, and from every place you can get to the goal can still be reached.
  function validateLevel(level, questions, phys, debug) {
    var bad = [], rows = level.map;
    phys = phys || PHYS;
    if (!Array.isArray(rows) || !rows.length) return ['no map'];
    var w = rows[0].length, allowed = '#-^?SC~D123wWBLK=IH' + OTHER_CHARS;
    rows.forEach(function (r, i) { if (r.length !== w) bad.push('row ' + i + ' has ' + r.length + ' characters, expected ' + w); });
    if (bad.length) return bad;
    var cnt = {};
    rows.forEach(function (r, i) { for (var c = 0; c < r.length; c++) { var ch = r.charAt(c); cnt[ch] = (cnt[ch] || 0) + 1; if (allowed.indexOf(ch) < 0) bad.push('unknown character "' + ch + '" at ' + c + ',' + i); } });
    if (cnt.P !== 1) bad.push('needs exactly one start P (has ' + (cnt.P || 0) + ')');
    if (cnt.G !== 1) bad.push('needs exactly one goal G (has ' + (cnt.G || 0) + ')');
    var crates = level.crates || [];
    if ((cnt['?'] || 0) !== crates.length) bad.push('the map has ' + (cnt['?'] || 0) + ' crates but crates lists ' + crates.length);
    crates.forEach(function (e) {
      (Array.isArray(e) ? e : [e]).forEach(function (id) {
        if (questions && !questions.get(id)) bad.push('unknown question id ' + id);
        else if (questions) { var qb = validateQuestion(questions.get(id)); if (qb.length) bad.push('question ' + id + ': ' + qb.join(', ')); }
      });
      if (Array.isArray(e) && (e.length < 1 || e.length > 4)) bad.push('a crate pool needs 1 to 4 questions');
    });
    if (!GRAVITY_MS2[level.body]) bad.push('unknown body ' + level.body);
    if ((cnt.k || 0) > 1) bad.push('at most one sample case k');
    if ((cnt.k || 0) !== (cnt.B || 0)) bad.push('the sample case k and the bin B must come as a pair (' + (cnt.k || 0) + ' k, ' + (cnt.B || 0) + ' B)');
    if ((cnt.L || 0) > 1) bad.push('at most one launch console L');
    if (cnt.L && !(cnt.x > 0)) bad.push('a launch console needs cargo crates x to load');
    if ((cnt.R || 0) > 1) bad.push('at most one rover R');
    if (cnt.R && (cnt.w || cnt.W || cnt.k || cnt.L || (level.seesaws || []).length)) bad.push('a rover level cannot have weight plates, the sample case, the launch console or seesaws');
    if (bad.length) return bad;

    var pl = parseLevel(level), H = pl.h, W = pl.w;
    if (pl.plates.length !== pl.doorGroups.length) bad.push('weight plates (' + pl.plates.length + ') and doors (' + pl.doorGroups.length + ') must match');
    if (bad.length) return bad;
    var launchLevel = pl.consoles.length === 1;
    var bodies = [level.body];
    for (var gi = 0; gi < pl.grid.length; gi++) { var pb = PAD_BODY[pl.grid[gi]]; if (pb && bodies.indexOf(pb) < 0) bodies.push(pb); }
    var STATS = {}; bodies.forEach(function (b) { STATS[b] = jumpStats(phys, b, 1); });

    // the map as the checker sees it: moving platforms and seesaws count as one-way platforms where they can be (their ends)
    function baseGrid(doorsOpen) {
      var g = new Uint8Array(pl.grid);
      pl.doorGroups.forEach(function (d, di) { if (doorsOpen === true || di < doorsOpen) d.cells.forEach(function (x) { g[x.r * W + x.c] = T.AIR; }); });   // true = all open; a number = that many doors (from the left) are open
      function put(c, r) { if (c >= 0 && c < W && r >= 0 && r < H && g[r * W + c] === T.AIR) g[r * W + c] = T.ONEWAY; }
      (level.movers || []).forEach(function (m) {
        var n = Math.round(m.w), ax = m.axis === 'y';
        for (var q = 0; q < n; q++) { put(m.x + q, m.y); if (ax) put(m.x + q, m.y + m.range); else put(m.x + m.range + q, m.y); }
      });
      (level.seesaws || []).forEach(function (s) { for (var q = 0; q < s.w; q++) put(s.x + q, s.y); });
      return g;
    }
    function model(doorsOpen, massFactor, bodyList, ph) {
      ph = ph || phys;                                  // the rover checks the same map with its own numbers
      var grid = baseGrid(doorsOpen);
      function k(c, r) { if (c < 0 || c >= W) return T.SOLID; if (r < 0 || r >= H) return T.AIR; return grid[r * W + c]; }
      function solid(c, r) { return isSolidKind(k(c, r)); }
      function standable(c, r) { return r >= 0 && r < H && !solid(c, r) && (solid(c, r + 1) || k(c, r + 1) === T.ONEWAY) && (ph.HAZARD_OK || k(c, r) !== T.HAZARD); }   // crystals do not hurt the rover
      var cells = [], at = {};
      for (var r = 0; r < H; r++) for (var c = 0; c < W; c++) if (standable(c, r)) { var cell = { c: c, r: r, i: cells.length }; cells.push(cell); at[c + ',' + r] = cell; }
      var M = { grid: grid, k: k, solid: solid, cells: cells, at: at, bodies: bodyList, massFactor: massFactor, edges: {}, ph: ph };
      function reachX(v, g, rise, keep) { var disc = v * v - 2 * g * rise; if (disc < 0) return -1; return ph.MAX_RUN * keep * (v + Math.sqrt(disc)) / g; }
      function canHop(a, b, st) {
        var launch = k(a.c, a.r) === T.SPRING, v = launch ? ph.SPRING_V / Math.sqrt(massFactor) : st.jumpV, g = st.gravity;
        var rise = (a.r - b.r) * TILE, gap = (Math.abs(a.c - b.c) - 1) * TILE;
        if (rise > (launch ? st.springHeight : st.height) - 10) return false;
        var rx = reachX(v, g, rise - 6, 0.8);
        if (rx < 0 || gap > rx) return false;
        var top = Math.min(a.r, b.r) - 1, lo = Math.min(a.c, b.c), hi = Math.max(a.c, b.c);
        for (var cc = lo; cc <= hi; cc++) if (solid(cc, top)) return false;
        return ph.OPEN_PATH ? openPath(a, b) : true;
      }
      // with OPEN_PATH (the Lost City, where thick walls and floors are common): a jump or a fall needs one open column between the
      // two places to go up or down in, and open rows to get to it and away from it (so you can not fall through a solid block,
      // or down through a one-way platform)
      function openPath(a, b) {
        var rt = Math.min(a.r, b.r), rb = Math.max(a.r, b.r), lo = Math.min(a.c, b.c), hi = Math.max(a.c, b.c), cc, r, c, ok;
        for (cc = lo; cc <= hi; cc++) {
          ok = true;
          for (r = rt; r <= rb && ok; r++) if (solid(cc, r)) ok = false;
          for (r = a.r + 1; r <= b.r && ok; r++) if (k(cc, r) === T.ONEWAY) ok = false;   // you can jump up through a one-way platform, never fall down through one
          for (c = Math.min(a.c, cc); c <= Math.max(a.c, cc) && ok; c++) if (solid(c, a.r)) ok = false;
          for (c = Math.min(b.c, cc); c <= Math.max(b.c, cc) && ok; c++) if (solid(c, b.r)) ok = false;
          if (ok) return true;
        }
        return false;
      }
      bodyList.forEach(function (bd) {
        var st = jumpStats(ph, bd, massFactor), e = [];
        for (var i = 0; i < cells.length; i++) {
          var a = cells[i], list = [];
          for (var j = 0; j < cells.length; j++) {
            if (i === j) continue;
            var b = cells[j];
            if (Math.abs(a.c - b.c) > 12) continue;
            if ((a.r === b.r && Math.abs(a.c - b.c) === 1) || (ph.STEP_CLIMB && a.r - b.r === 1 && Math.abs(a.c - b.c) === 1 && !solid(a.c, a.r - 1)) || canHop(a, b, st)) list.push(j);   // the rover drives up a one-square step by itself
          }
          e.push(list);
        }
        M.edges[bd] = e;
      });
      // a node is a cell number x a body number; arriving on a gravity pad sets the body
      M.nb = bodyList.length;
      M.padAt = function (cell) { return PAD_BODY[grid[cell.r * W + cell.c]] || null; };
      M.next = function (node) {
        var ci = Math.floor(node / M.nb), bi = node % M.nb, bd = bodyList[bi], out = [], list = M.edges[bd][ci];
        for (var q = 0; q < list.length; q++) {
          var to = cells[list[q]], pb = M.padAt(to), nbi = pb ? bodyList.indexOf(pb) : bi;
          if (nbi >= 0) out.push(list[q] * M.nb + nbi);
        }
        return out;
      };
      M.nodeOf = function (c, r, bd) { var cell = at[c + ',' + r]; return cell ? cell.i * M.nb + bodyList.indexOf(bd) : -1; };
      M.reach = function (starts) {
        var seen = {}, q = [];
        starts.forEach(function (s) { if (s >= 0 && !seen[s]) { seen[s] = true; q.push(s); } });
        for (var h = 0; h < q.length; h++) M.next(q[h]).forEach(function (t) { if (!seen[t]) { seen[t] = true; q.push(t); } });
        return seen;
      };
      return M;
    }
    function touches(M, a, c, r, st) {                 // standing on cell a, can the astronaut touch a thing in cell (c, r)?
      var rise = (a.r - r) * TILE;
      if (Math.abs(a.c - c) <= 1 && rise >= -TILE && rise <= (M.k(a.c, a.r) === T.SPRING ? st.springHeight : st.height) - 4) return true;
      if (rise < 0 || rise > st.height - 4) return false;
      var disc = st.jumpV * st.jumpV - 2 * st.gravity * rise;
      if (disc < 0) return false;
      var rx = M.ph.MAX_RUN * 0.8 * (st.jumpV + Math.sqrt(disc)) / st.gravity;
      if ((Math.abs(a.c - c) - 1) * TILE > rx + 8) return false;
      var lo = Math.min(a.c, c), hi = Math.max(a.c, c);
      for (var x = lo; x <= hi; x++) if (M.solid(x, r)) return false;
      return true;
    }
    function inSet(seen, M, cellsList) { return cellsList.some(function (a) { for (var q = 0; q < M.nb; q++) if (seen[a.i * M.nb + q]) return true; return false; }); }
    function canFinish(M, startNode, goal) { var seen = M.reach([startNode]); for (var key in seen) if (goal[key]) return true; return false; }

    if (pl.rovers.length) return checkRoverLevel();
    var open = model(true, 1, bodies), shut = pl.plates.map(function (pq, i) { return model(i, 1, bodies); });   // shut[i]: doors 0..i-1 open, door i and the ones after it shut
    var spawnCell = open.at[pl.spawn.c + ',' + pl.spawn.r];
    if (!spawnCell) { bad.push('the start P is not standing on something'); return bad; }
    var startOpen = open.nodeOf(pl.spawn.c, pl.spawn.r, level.body);
    var fromSpawn = open.reach([startOpen]), fromShut = shut.map(function (M) { return M.reach([M.nodeOf(pl.spawn.c, pl.spawn.r, level.body)]); });
    var reachCells = open.cells.filter(function (a) { return inSet(fromSpawn, open, [a]); });
    if (debug) debug.reach = reachCells.map(function (a) { return [a.c, a.r]; });

    function plateTargets(M, pq) {
      var need = pq.need === 'earth' ? phys.PLATE_EARTH : phys.PLATE_MARS, t = {};
      bodies.forEach(function (bd) { if (GRAVITY_MS2[bd] >= need) { var nd = M.nodeOf(pq.c, pq.r, bd); if (nd >= 0) t[nd] = true; } });
      return t;
    }
    pl.plates.forEach(function (pq, i) {
      var t = plateTargets(shut[i], pq), ok = false;
      for (var key in t) if (fromShut[i][key]) ok = true;
      if (!ok) bad.push('weight plate ' + (i + 1) + ' at ' + pq.c + ',' + pq.r + ' cannot be pressed (not reachable in a heavy enough gravity)');
      var dg = pl.doorGroups[i];
      if (dg && dg.cells[0].c <= pq.c) bad.push('door ' + (i + 1) + ' must be to the right of its plate');
    });
    // things to collect (reachable in at least one gravity the player can be in, with every door open)
    function touchable(c, r) {
      return reachCells.some(function (a) { return bodies.some(function (bd) { return fromSpawn[a.i * open.nb + bodies.indexOf(bd)] && touches(open, a, c, r, STATS[bd]); }); });
    }
    pl.rocks.forEach(function (x) { if (open.solid(x.c, x.r)) bad.push('rock inside the ground at ' + x.c + ',' + x.r); else if (!touchable(x.c, x.r)) bad.push('rock at ' + x.c + ',' + x.r + ' cannot be reached'); });
    pl.canisters.forEach(function (x) { if (!touchable(x.c, x.r)) bad.push('oxygen canister at ' + x.c + ',' + x.r + ' cannot be reached'); });
    pl.cargo.forEach(function (x) { if (!touchable(x.c, x.r)) bad.push('cargo crate at ' + x.c + ',' + x.r + ' cannot be reached'); });
    pl.crates.forEach(function (x) {
      var ok = reachCells.some(function (a) {
        if (Math.abs(a.c - x.c) > 1 || a.r <= x.r) return false;
        var need = (a.r - x.r) * TILE - phys.PLAYER_H;
        return bodies.some(function (bd) { return fromSpawn[a.i * open.nb + bodies.indexOf(bd)] && need <= STATS[bd].height - 6; }) && !open.solid(x.c, x.r + 1);
      });
      if (!ok) bad.push('crate at ' + x.c + ',' + x.r + ' cannot be bumped from below');
    });
    pl.bots.concat(pl.rollers).forEach(function (b) { if (!(open.solid(b.c, b.r + 1) || open.k(b.c, b.r + 1) === T.ONEWAY)) bad.push('an enemy at ' + b.c + ',' + b.r + ' is not standing on the ground'); });

    // the goal: the lander (touch it) or, in a launch level, the console
    var goalCells, goalSet = {};
    if (launchLevel) { var cn = pl.consoles[0]; goalCells = open.cells.filter(function (a) { return Math.abs(a.c - cn.c) <= 1 && a.r === cn.r; }); }
    else goalCells = open.cells.filter(function (a) { return bodies.some(function (bd) { return touches(open, a, pl.goal.c, pl.goal.r, STATS[bd]); }); });
    goalCells.forEach(function (a) { for (var q = 0; q < open.nb; q++) goalSet[a.i * open.nb + q] = true; });
    if (!inSet(fromSpawn, open, goalCells)) bad.push(launchLevel ? 'the launch console cannot be reached' : 'the goal cannot be reached');
    if (bad.length) return bad;

    // ── no softlocks: from every place you can get to, the goal can still be reached ──
    var stuck = 0, firstStuck = null, key;
    for (key in fromSpawn) { if (!canFinish(open, Number(key), goalSet)) { stuck++; if (!firstStuck) firstStuck = open.cells[Math.floor(Number(key) / open.nb)]; } }
    if (stuck) bad.push('softlock: ' + stuck + ' places cannot reach the goal (for example ' + firstStuck.c + ',' + firstStuck.r + ')');
    // while a door is still shut, every place before it must still be able to get back to its plate
    pl.plates.forEach(function (pq, i) {
      var dg = pl.doorGroups[i]; if (!dg) return;
      var targets = plateTargets(shut[i], pq), lost = 0, ex = null;
      for (var kk in fromShut[i]) {
        var cl = shut[i].cells[Math.floor(Number(kk) / shut[i].nb)];
        if (cl.c >= dg.cells[0].c) continue;
        if (!canFinish(shut[i], Number(kk), targets)) { lost++; if (!ex) ex = cl; }
      }
      if (lost) bad.push('softlock: ' + lost + ' places before door ' + (i + 1) + ' cannot get to its plate (for example ' + ex.c + ',' + ex.r + ')');
    });
    // every checkpoint flag: coming back there (with the level's own gravity) must be enough to finish
    pl.flags.forEach(function (f) {
      var nd = open.nodeOf(f.c, f.r, level.body);
      if (nd < 0) { bad.push('the checkpoint flag at ' + f.c + ',' + f.r + ' is not standing on something'); return; }
      if (!fromSpawn[nd]) bad.push('the checkpoint flag at ' + f.c + ',' + f.r + ' cannot be reached');
      if (!canFinish(open, nd, goalSet)) bad.push('softlock: from the checkpoint at ' + f.c + ',' + f.r + ' the goal cannot be reached');
      pl.plates.forEach(function (pq, i) {
        var dg = pl.doorGroups[i];
        if (!dg || dg.cells[0].c <= f.c) return;
        var nc = shut[i].nodeOf(f.c, f.r, level.body);
        if (nc < 0 || !canFinish(shut[i], nc, plateTargets(shut[i], pq))) bad.push('softlock: from the checkpoint at ' + f.c + ',' + f.r + ' plate ' + (i + 1) + ' cannot be reached to open door ' + (i + 1));
      });
    });

    // ── the sample case (level 2): it must be possible to carry it to the bin, and carrying it must never trap you ──
    if (pl.cases.length && pl.bins.length) {
      var cs = pl.cases[0], bn = pl.bins[0], single = [level.body];
      var base = model(true, 1, single), carry = model(true, 1 + phys.CARGO_MASS, single);
      var binCells = carry.cells.filter(function (a) { return Math.abs(a.c - bn.c) <= 1 && a.r === bn.r; });
      if (!base.at[cs.c + ',' + cs.r]) bad.push('the sample case is not standing on something');
      else if (!binCells.length) bad.push('the bin is not standing on something');
      else {
        var R = carry.reach([carry.nodeOf(cs.c, cs.r, level.body)]), okBin = false, key2;
        binCells.forEach(function (a) { if (R[a.i]) okBin = true; });
        if (!okBin) bad.push('carrying the sample case (heavier: lower jumps) you cannot get from the case to the bin');
        var binSet = {}; binCells.forEach(function (a) { binSet[a.i] = true; });
        var lostCarry = 0;
        for (key2 in R) { if (!canFinish(carry, Number(key2), binSet)) lostCarry++; }
        if (lostCarry) bad.push('softlock: carrying the case, ' + lostCarry + ' places cannot get to the bin');
        // anywhere the case can be put down, you (not carrying) can come back for it from the start and from every flag
        var starts = [base.nodeOf(pl.spawn.c, pl.spawn.r, level.body)];
        pl.flags.forEach(function (f) { starts.push(base.nodeOf(f.c, f.r, level.body)); });
        starts.forEach(function (st2) {
          var rb = base.reach([st2]), missing = 0;
          for (key2 in R) if (!rb[key2]) missing++;
          if (st2 >= 0 && missing) bad.push('softlock: from ' + base.cells[Math.floor(st2 / base.nb)].c + ',' + base.cells[Math.floor(st2 / base.nb)].r + ' you cannot get back to ' + missing + ' places where the case can be put down');
        });
      }
    }
    return bad;

    // ── a rover level: walk to the rover, then drive (you stay in the rover to the end) ──
    // On foot (the astronaut's numbers) the rover must be reachable, and every place you can walk to must lead back to it.
    // In the rover (its own speed and hop) the goal must be reachable, and from every place it can get to, still reachable.
    // Things to collect count if either the astronaut or the rover can touch them. A checkpoint flag you can reach must let the
    // rover finish from it (after you get in, falling sends you back to the last flag, in the rover).
    function checkRoverLevel() {
      var rph = {}; Object.keys(phys).forEach(function (kk) { rph[kk] = phys[kk]; });
      rph.MAX_RUN = phys.ROVER_RUN; rph.JUMP_V = phys.ROVER_JUMP_V; rph.PLAYER_H = phys.ROVER_H; rph.HAZARD_OK = true; rph.STEP_CLIMB = true;
      var foot = model(true, 1, bodies), rov = model(true, 1, bodies, rph), RST = {};
      bodies.forEach(function (b) { RST[b] = jumpStats(rph, b, 1); });
      var sc = foot.at[pl.spawn.c + ',' + pl.spawn.r];
      if (!sc) { bad.push('the start P is not standing on something'); return bad; }
      var rc = pl.rovers[0];
      if (!foot.at[rc.c + ',' + rc.r] || !rov.at[rc.c + ',' + rc.r]) { bad.push('the rover is not standing on something'); return bad; }
      var fromSpawnF = foot.reach([foot.nodeOf(pl.spawn.c, pl.spawn.r, level.body)]);
      var boardSet = {};
      foot.cells.forEach(function (a) { if (a.r === rc.r && Math.abs(a.c - rc.c) <= 1) for (var q = 0; q < foot.nb; q++) boardSet[a.i * foot.nb + q] = true; });
      var canBoard = false, kk2;
      for (kk2 in fromSpawnF) if (boardSet[kk2]) canBoard = true;
      if (!canBoard) bad.push('the rover cannot be reached on foot');
      var fromRover = rov.reach([rov.nodeOf(rc.c, rc.r, level.body)]);
      var footCells = foot.cells.filter(function (a) { return inSet(fromSpawnF, foot, [a]); }), rovCells = rov.cells.filter(function (a) { return inSet(fromRover, rov, [a]); });
      function touchBoth(c, r) {
        return footCells.some(function (a) { return touches(foot, a, c, r, STATS[level.body]); }) || rovCells.some(function (a) { return touches(rov, a, c, r, RST[level.body]); });
      }
      pl.rocks.forEach(function (x) { if (foot.solid(x.c, x.r)) bad.push('rock inside the ground at ' + x.c + ',' + x.r); else if (!touchBoth(x.c, x.r)) bad.push('rock at ' + x.c + ',' + x.r + ' cannot be reached'); });
      pl.canisters.forEach(function (x) { if (!touchBoth(x.c, x.r)) bad.push('oxygen canister at ' + x.c + ',' + x.r + ' cannot be reached'); });
      pl.cargo.forEach(function (x) { if (!touchBoth(x.c, x.r)) bad.push('cargo crate at ' + x.c + ',' + x.r + ' cannot be reached'); });
      pl.crates.forEach(function (x) {
        function under(cells, h, st) { return cells.some(function (a) { return Math.abs(a.c - x.c) <= 1 && a.r > x.r && (a.r - x.r) * TILE - h <= st.height - 6; }); }
        if (foot.solid(x.c, x.r + 1) || !(under(footCells, phys.PLAYER_H, STATS[level.body]) || under(rovCells, phys.ROVER_H, RST[level.body]))) bad.push('crate at ' + x.c + ',' + x.r + ' cannot be bumped from below');
      });
      pl.bots.concat(pl.rollers).forEach(function (b) { if (!(foot.solid(b.c, b.r + 1) || foot.k(b.c, b.r + 1) === T.ONEWAY)) bad.push('an enemy at ' + b.c + ',' + b.r + ' is not standing on the ground'); });
      var goalSet = {}, goalCells = rov.cells.filter(function (a) { return touches(rov, a, pl.goal.c, pl.goal.r, RST[level.body]); });
      goalCells.forEach(function (a) { for (var q = 0; q < rov.nb; q++) goalSet[a.i * rov.nb + q] = true; });
      if (!inSet(fromRover, rov, goalCells)) bad.push('the goal cannot be reached in the rover');
      if (bad.length) return bad;
      var lostF = 0, exF = null, lostR = 0, exR = null, kk3;
      for (kk3 in fromSpawnF) if (!canFinish(foot, Number(kk3), boardSet)) { lostF++; if (!exF) exF = foot.cells[Math.floor(Number(kk3) / foot.nb)]; }
      if (lostF) bad.push('softlock: ' + lostF + ' places on foot cannot get back to the rover (for example ' + exF.c + ',' + exF.r + ')');
      for (kk3 in fromRover) if (!canFinish(rov, Number(kk3), goalSet)) { lostR++; if (!exR) exR = rov.cells[Math.floor(Number(kk3) / rov.nb)]; }
      if (lostR) bad.push('softlock: ' + lostR + ' places in the rover cannot reach the goal (for example ' + exR.c + ',' + exR.r + ')');
      pl.flags.forEach(function (f) {
        var nf = foot.nodeOf(f.c, f.r, level.body), nr = rov.nodeOf(f.c, f.r, level.body), byFoot = nf >= 0 && fromSpawnF[nf], byRover = nr >= 0 && fromRover[nr];
        if (!byFoot && !byRover) { bad.push('the checkpoint flag at ' + f.c + ',' + f.r + ' cannot be reached'); return; }
        if (nr < 0 || !canFinish(rov, nr, goalSet)) bad.push('softlock: in the rover, from the checkpoint at ' + f.c + ',' + f.r + ' the goal cannot be reached');
        if (byFoot && !canFinish(foot, nf, boardSet)) bad.push('softlock: on foot, from the checkpoint at ' + f.c + ',' + f.r + ' the rover cannot be reached');
      });
      return bad;
    }
  }

  // ── the pet that follows the player ──
  // It copies where the player was a moment ago (a ring of recent positions), stays a little behind, hops when the player jumps
  // and turns to face the way it is travelling. No pet equipped = no follower (the page just never makes one).
  var PET_DELAY = 20, PET_RING = 48;                // steps behind (20 / 60 s = a third of a second)
  function createPet(sim) {
    var p = sim.p, ring = [];
    for (var i = 0; i < PET_RING; i++) ring.push({ x: p.x + p.w / 2, y: p.y + p.h, f: p.facing });
    return { ring: ring, head: 0, x: p.x + p.w / 2 - 22, y: p.y + p.h, dir: 1, hop: 0, lastX: p.x };
  }
  function updatePet(pet, sim, dt) {
    var p = sim.p, h = pet.ring[pet.head];
    h.x = p.x + p.w / 2; h.y = p.y + p.h; h.f = p.facing;
    var t = pet.ring[(pet.head - PET_DELAY + PET_RING * 2) % PET_RING];
    pet.head = (pet.head + 1) % PET_RING;
    var tx = t.x - t.f * 24, k = Math.min(1, dt * 9), before = pet.x;
    pet.x += (tx - pet.x) * k;
    pet.y = t.y;
    if (pet.x - before > 0.15) pet.dir = 1; else if (pet.x - before < -0.15) pet.dir = -1;
    if (pet.hop > 0) pet.hop -= dt;
    return pet;
  }
  function petHop(pet) { pet.hop = 0.35; }
  function petSnap(pet, sim) {
    var p = sim.p;
    for (var i = 0; i < pet.ring.length; i++) { pet.ring[i].x = p.x + p.w / 2; pet.ring[i].y = p.y + p.h; pet.ring[i].f = p.facing; }
    pet.x = p.x + p.w / 2 - p.facing * 24; pet.y = p.y + p.h; pet.hop = 0;
  }

  var api = {
    MOON_GATE: MOON_GATE, TILE: TILE, VIEW_W: VIEW_W, VIEW_H: VIEW_H, DT: DT,
    GRAVITY_MS2: GRAVITY_MS2, MOON_GRAVITY: MOON_GRAVITY, gravityFor: gravityFor, gravityRatio: gravityRatio,
    PHYS: PHYS, ENEMY_RANGE: ENEMY_RANGE, T: T, parseLevel: parseLevel, createSim: createSim, moveX: moveX, moveY: moveY, boxHitsSolid: boxHitsSolid,
    createCamera: createCamera, updateCamera: updateCamera, jumpStats: jumpStats,
    mergeBest: mergeBest, createStore: createStore, validateQuestion: validateQuestion, createQuestions: createQuestions, validateLevel: validateLevel,
    TOOL_NAME: TOOL_NAME, TOOL_FOR: TOOL_FOR, TOOL_TURNS: TOOL_TURNS,
    launchCheck: launchCheck, topicCounts: topicCounts, gateView: gateView, createPet: createPet, updatePet: updatePet, petHop: petHop, petSnap: petSnap, PET_DELAY: PET_DELAY
  };

  // What the lock screen should show. in: { preview, ok, failed, cached, earned, waited } -> 'preview' | 'counting' | 'error' | 'locked' | 'open'
  //   preview: the owner or a teacher    waited: true once we have been counting for a long time (never unlocks on that)
  function gateView(s) {
    if (s.preview) return 'preview';
    if (s.failed) return 'error';
    if (s.ok && typeof s.earned === 'number' && isFinite(s.earned)) {
      if (s.earned >= MOON_GATE) return 'open';
      if (!s.cached) return 'locked';                       // the database said so: a real "not yet"
    }                                                       // (an answer from this browser's memory with a small number could just be missing awards)
    return s.waited ? 'error' : 'counting';
  }

  root.MoonGame = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
