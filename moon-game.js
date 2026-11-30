// Moon Mission: the game core. No page code here (no document, no canvas): the physics, the levels, the oxygen and score
// rules, the questions, the personal-best storage and the level checker. moon-render.js draws it, moon-ui.js runs the page.
// It loads in a browser (window.MoonGame) and in node (the unit tests use a stub window).
//
// THE GATE. The game opens at MOON_GATE Tech Bucks EARNED IN TOTAL (lifetime earned, not the balance: buying things in the
// avatar shop must never lock a student out again). This is a SOFT gate: it is a check in the student's own browser, like
// the other "nice to have" checks on this site. It is there to reward work, not to keep a determined student out; there is
// nothing secret behind it and nothing in the database depends on it. Do not rely on it for anything that matters.
(function (root) {
  'use strict';

  var MOON_GATE = 100;                           // lifetime EARNED Tech Bucks needed to open Moon Mission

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
    PLAYER_W: 20, PLAYER_H: 28,
    OXY_MAX: 100,
    OXY_DRAIN: 1.0,            // oxygen lost every second (slow: a full tank lasts a bit under two minutes)
    OXY_CANISTER: 25,
    OXY_CORRECT: 30,           // a right answer
    OXY_HURT: 15,              // an enemy or crystal
    OXY_FALL: 10,              // falling in a crater (then you restart at the checkpoint)
    OXY_RESPAWN: 60,           // the tank you get back after running out
    OXY_LOW: 25,               // the "oxygen low" warning
    BOT_SPEED: 38,
    DEVIL_AMP: 34,
    PTS_ROCK: 10, PTS_STOMP: 25, PTS_FACT_RIGHT: 100, PTS_FACT_WRONG: 25, PTS_FINISH: 200, PTS_OXY: 2   // finish bonus = PTS_FINISH + oxygen x PTS_OXY
  };
  var ENEMY_RANGE = 4;           // tiles a dust bot walks each side of where it starts

  // ── tiles ──
  var T = { AIR: 0, SOLID: 1, ONEWAY: 2, HAZARD: 3, CRATE: 4, USED: 5, SPRING: 6, FLAG: 7 };
  var CHAR_TILE = { '#': T.SOLID, '-': T.ONEWAY, '^': T.HAZARD, '?': T.CRATE, 'S': T.SPRING, 'C': T.FLAG };
  var OTHER_CHARS = '.PG*obd';                   // spawn, goal, rock, canister, bot, devil (they become things, not tiles)
  var EPS = 0.001;
  var MAXSTEP = 12;                              // the most a box moves in one go (stops fast things passing through walls)

  function parseLevel(level) {
    var rows = level.map, h = rows.length, w = h ? rows[0].length : 0;
    var p = { w: w, h: h, grid: new Uint8Array(w * h), rocks: [], canisters: [], bots: [], devils: [], crates: [], flags: [], spawn: null, goal: null, springs: 0 };
    for (var r = 0; r < h; r++) {
      for (var c = 0; c < w; c++) {
        var ch = rows[r].charAt(c), k = CHAR_TILE[ch] || 0;
        if (k) p.grid[r * w + c] = k;
        if (ch === '*') p.rocks.push({ c: c, r: r });
        else if (ch === 'o') p.canisters.push({ c: c, r: r });
        else if (ch === 'b') p.bots.push({ c: c, r: r });
        else if (ch === 'd') p.devils.push({ c: c, r: r });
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
    p.crates = cr.map(function (x, i) { return { c: x.c, r: x.r, id: ids[i] || null, used: false }; });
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
      gravity: gravityFor(level.body) * (phys.GRAVITY / MOON_GRAVITY),
      time: 0, mode: 'play',                       // 'play' | 'question' | 'done'
      events: [], oxygen: phys.OXY_MAX, score: 0, lowWarned: false,
      rocks: [], canisters: [], crates: pl.crates, flags: pl.flags.map(function (f) { return { c: f.c, r: f.r, on: false }; }),
      rocksTotal: pl.rocks.length, rocksGot: 0, factsFound: 0, factsRight: 0, cratesTotal: pl.crates.length,
      enemies: [], movers: [], pending: null, result: null, falls: 0, respawns: 0,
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
    (level.movers || []).forEach(function (m) {
      sim.movers.push({ x: m.x * TILE, y: m.y * TILE, bx: m.x * TILE, by: m.y * TILE, w: m.w * TILE, h: 10, axis: m.axis === 'y' ? 'y' : 'x', range: m.range * TILE, speed: m.speed || 40, off: 0, dx: 0, dy: 0, t: 0 });
    });
    if (!pl.spawn) throw new Error('level has no start (P)');
    sim.spawnPos = { x: pl.spawn.c * TILE + (TILE - phys.PLAYER_W) / 2, y: (pl.spawn.r + 1) * TILE - phys.PLAYER_H };
    sim.checkpoint = { x: sim.spawnPos.x, y: sim.spawnPos.y };
    if (pl.goal) sim.goalRect = { x: pl.goal.c * TILE - 16, y: (pl.goal.r + 1) * TILE - 96, w: 64, h: 96 };
    sim.p = { x: sim.spawnPos.x, y: sim.spawnPos.y, w: phys.PLAYER_W, h: phys.PLAYER_H, vx: 0, vy: 0, facing: 1, onGround: false, coyote: 0, buffer: 0, jumpPrev: false, invuln: 0, rider: null, jumping: false };
    sim.step = function (input) { stepSim(sim, input); };
    sim.answer = function (question, choice) { return answerQuestion(sim, question, choice); };
    sim.resume = function () { sim.pending = null; if (sim.mode === 'question') sim.mode = 'play'; };
    sim.snapshot = function () { return snapshotOf(sim); };
    return sim;
  }

  function kindAt(sim, c, r) {
    if (c < 0 || c >= sim.w) return T.SOLID;       // the level's two sides are walls
    if (r < 0 || r >= sim.h) return T.AIR;         // above the top and below the bottom are open
    return sim.grid[r * sim.w + c];
  }
  function isSolidKind(k) { return k === T.SOLID || k === T.CRATE || k === T.USED; }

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
    p.x = sim.checkpoint.x; p.y = sim.checkpoint.y; p.vx = 0; p.vy = 0; p.onGround = false; p.rider = null; p.invuln = ph.INVULN; p.buffer = 0; p.coyote = 0;
    if (why === 'oxygen') sim.oxygen = ph.OXY_RESPAWN;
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
      if (e.type === 'bot') {
        e.vx = e.dir * ph.BOT_SPEED;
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

  function stepSim(sim, input) {
    if (sim.mode !== 'play') return;
    var ph = sim.phys, p = sim.p, dt = DT;
    sim.time += dt;
    updateMovers(sim, dt);
    // ride a moving platform
    if (p.rider) { moveX(sim, p, p.rider.dx); if (p.rider.dy) moveY(sim, p, p.rider.dy); }
    p.rider = null;

    // ── input -> speed ──
    var dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (input.jump && !p.jumpPrev) p.buffer = ph.JUMP_BUFFER; else if (p.buffer > 0) p.buffer -= dt;
    p.jumpPrev = !!input.jump;
    var grounded = p.onGround;
    if (dir !== 0) {
      var turning = p.vx !== 0 && (p.vx > 0) !== (dir > 0);
      var acc = grounded ? (turning ? ph.TURN_ACCEL : ph.ACCEL) : (turning ? ph.AIR_TURN : ph.AIR_ACCEL);
      p.vx += dir * acc * dt;
      if (p.vx > ph.MAX_RUN) p.vx = ph.MAX_RUN; else if (p.vx < -ph.MAX_RUN) p.vx = -ph.MAX_RUN;
      p.facing = dir;
    } else {
      var fr = (grounded ? ph.FRICTION : ph.AIR_FRICTION) * dt;
      if (p.vx > fr) p.vx -= fr; else if (p.vx < -fr) p.vx += fr; else p.vx = 0;
    }
    // ── jump (with coyote time and a buffered press) ──
    if (grounded) p.coyote = ph.COYOTE; else if (p.coyote > 0) p.coyote -= dt;
    if (p.buffer > 0 && p.coyote > 0) {
      p.vy = -ph.JUMP_V; p.onGround = false; p.coyote = 0; p.buffer = 0; p.jumping = true;
      ev(sim, 'jump');
    }
    var g = sim.gravity * ((p.jumping && p.vy < 0 && !input.jump) ? ph.JUMP_CUT : 1);   // letting go cuts a jump short (springs and stomp bounces are not cut)
    p.vy += g * dt;
    if (p.vy >= 0) p.jumping = false;
    if (p.vy > ph.MAX_FALL) p.vy = ph.MAX_FALL;

    // ── move ──
    if (moveX(sim, p, p.vx * dt)) p.vx = 0;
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
    if (p.vy >= 0) {                                // land on a moving platform
      for (var mi = 0; mi < sim.movers.length; mi++) {
        var m = sim.movers[mi];
        if (p.x + p.w > m.x && p.x < m.x + m.w && prevBottom <= m.y + 6 + Math.max(0, m.dy) && p.y + p.h >= m.y) {
          p.y = m.y - p.h; p.vy = 0; p.onGround = true; p.rider = m; break;
        }
      }
    }
    if (p.invuln > 0) p.invuln -= dt;
    if (sim.mode !== 'play') return;               // a crate was bumped: the question is open

    // ── springs, checkpoints, hazards, items ──
    var cx = Math.floor((p.x + p.w / 2) / TILE), by = Math.floor((p.y + p.h - 1) / TILE), tk = kindAt(sim, cx, by);
    if (tk === T.SPRING && p.vy >= 0 && p.y + p.h > by * TILE + TILE - 14) {
      p.vy = -ph.SPRING_V; p.onGround = false; p.coyote = 0; p.jumping = false;
      ev(sim, 'spring');
    } else if (tk === T.FLAG) {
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
    var hx0 = Math.floor((p.x + 2) / TILE), hx1 = Math.floor((p.x + p.w - 3) / TILE), hy0 = Math.floor((p.y + 4) / TILE), hy1 = Math.floor((p.y + p.h - 1) / TILE);
    for (var hy = hy0; hy <= hy1; hy++) for (var hx = hx0; hx <= hx1; hx++) {
      if (kindAt(sim, hx, hy) === T.HAZARD && p.y + p.h > hy * TILE + TILE - 18) hurt(sim, ph.OXY_HURT, hx * TILE + TILE / 2);
    }
    var i, it;
    for (i = 0; i < sim.rocks.length; i++) {
      it = sim.rocks[i];
      if (!it.taken && Math.abs(it.x - (p.x + p.w / 2)) < 16 && Math.abs(it.y - (p.y + p.h / 2)) < 20) { it.taken = true; sim.rocksGot++; sim.score += ph.PTS_ROCK; ev(sim, 'rock', { x: it.x, y: it.y }); }
    }
    for (i = 0; i < sim.canisters.length; i++) {
      it = sim.canisters[i];
      if (!it.taken && Math.abs(it.x - (p.x + p.w / 2)) < 18 && Math.abs(it.y - (p.y + p.h / 2)) < 22) {
        it.taken = true; sim.oxygen = Math.min(ph.OXY_MAX, sim.oxygen + ph.OXY_CANISTER); ev(sim, 'oxygen', { x: it.x, y: it.y });
      }
    }

    // ── enemies ──
    updateEnemies(sim, dt);
    for (i = 0; i < sim.enemies.length; i++) {
      var e = sim.enemies[i];
      if (!e.alive || !overlap(p, e)) continue;
      if (e.stompable && p.vy > 0 && prevBottom <= e.y + 10) {
        e.alive = false; e.deadT = 0.35;
        p.vy = input.jump ? -ph.STOMP_V_HOLD : -ph.STOMP_V; p.onGround = false; p.jumping = false;
        sim.score += ph.PTS_STOMP; ev(sim, 'stomp', { x: e.x, y: e.y });
      } else hurt(sim, ph.OXY_HURT, e.x + e.w / 2);
    }

    // ── oxygen, falling, the goal ──
    sim.oxygen -= ph.OXY_DRAIN * dt;
    if (sim.oxygen > ph.OXY_LOW) sim.lowWarned = false;
    else if (!sim.lowWarned && sim.oxygen > 0) { sim.lowWarned = true; ev(sim, 'oxygen-low'); }
    if (p.y > sim.hpx + 48) { sim.falls++; sim.oxygen = Math.max(5, sim.oxygen - ph.OXY_FALL); ev(sim, 'fall'); respawn(sim, 'fall'); }
    else if (sim.oxygen <= 0) respawn(sim, 'oxygen');
    if (sim.goalRect && overlap(p, sim.goalRect)) finish(sim);
  }

  function bumpTile(sim, b) {
    var k = kindAt(sim, b.c, b.r);
    if (k !== T.CRATE) return;
    sim.grid[b.r * sim.w + b.c] = T.USED;
    var crate = null;
    for (var i = 0; i < sim.crates.length; i++) if (sim.crates[i].c === b.c && sim.crates[i].r === b.r) crate = sim.crates[i];
    if (crate) crate.used = true;
    sim.pending = crate ? crate.id : null;
    ev(sim, 'crate', { id: sim.pending, c: b.c, r: b.r });
    if (sim.pending) sim.mode = 'question';
  }
  // The student answered. question = { id, answer }. Never costs oxygen. Returns { right, correct }.
  function answerQuestion(sim, question, choice) {
    var ph = sim.phys, right = choice === question.answer;
    sim.factsFound++;
    if (right) { sim.factsRight++; sim.oxygen = Math.min(ph.OXY_MAX, sim.oxygen + ph.OXY_CORRECT); sim.score += ph.PTS_FACT_RIGHT; }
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
      score: sim.score + ph.PTS_FINISH + oxy * ph.PTS_OXY
    };
    ev(sim, 'goal');
  }
  function snapshotOf(sim) { return { x: sim.p.x, y: sim.p.y, vx: sim.p.vx, vy: sim.p.vy, onGround: sim.p.onGround, oxygen: sim.oxygen, score: sim.score, mode: sim.mode }; }

  // ── camera: follows with smoothing, clamped to the level ──
  function createCamera() { return { x: 0, y: 0 }; }
  function cameraTarget(sim, cam, out) {
    var p = sim.p, tx = p.x + p.w / 2 + p.facing * 36 - VIEW_W / 2, ty = p.y + p.h / 2 - VIEW_H * 0.58;
    out.x = Math.max(0, Math.min(sim.wpx - VIEW_W, tx)); out.y = Math.max(0, Math.min(sim.hpx - VIEW_H, ty));
    return out;
  }
  var _ct = { x: 0, y: 0 };
  function updateCamera(sim, cam, dt, snap) {
    cameraTarget(sim, cam, _ct);
    var k = snap ? 1 : 1 - Math.exp(-dt * 6);
    cam.x += (_ct.x - cam.x) * k; cam.y += (_ct.y - cam.y) * k;
    cam.x = Math.max(0, Math.min(Math.max(0, sim.wpx - VIEW_W), cam.x)); cam.y = Math.max(0, Math.min(Math.max(0, sim.hpx - VIEW_H), cam.y));
  }

  // ── how far can the astronaut jump? (used by the level checker, the tests and any level builder) ──
  function jumpStats(phys, body) {
    phys = phys || PHYS;
    var g = gravityFor(body || 'moon') * (phys.GRAVITY / MOON_GRAVITY);
    return { gravity: g, height: phys.JUMP_V * phys.JUMP_V / (2 * g), airtime: 2 * phys.JUMP_V / g, distance: phys.MAX_RUN * 2 * phys.JUMP_V / g,
             springHeight: phys.SPRING_V * phys.SPRING_V / (2 * g) };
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
  function createStore(uid, storage) {
    var key = 'moongame-' + String(uid || 'guest'), mem = null;
    function ls() { try { return storage !== undefined ? storage : root.localStorage; } catch (e) { return null; } }
    var data = { v: 1, best: {}, unlocked: [], facts: {}, mute: false };
    try {
      var s = ls(), raw = s ? s.getItem(key) : null, got = raw ? JSON.parse(raw) : null;
      if (got && typeof got === 'object') {
        if (got.best && typeof got.best === 'object') data.best = got.best;
        if (Array.isArray(got.unlocked)) data.unlocked = got.unlocked.filter(function (x) { return typeof x === 'string'; });
        if (got.facts && typeof got.facts === 'object') data.facts = got.facts;
        data.mute = got.mute === true;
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
  function createQuestions(list) {
    var by = {};
    (list || []).forEach(function (q) { if (q && typeof q.id === 'string') by[q.id] = q; });
    return { get: function (id) { return Object.prototype.hasOwnProperty.call(by, id) ? by[id] : null; }, all: function () { return list || []; } };
  }

  // ── the level checker ──
  // Returns a list of problems (empty = fine). Checks the map is rectangular, has one start and one goal, uses only known
  // characters, has a crate id for every '?', and that everything a student is meant to collect can be reached by the
  // "maximum jump rule": the jump height and distance worked out from the physics numbers above, with a safety margin.
  function validateLevel(level, questions, phys, debug) {
    var bad = [], rows = level.map;
    phys = phys || PHYS;
    if (!Array.isArray(rows) || !rows.length) return ['no map'];
    var w = rows[0].length, allowed = '#-^?SC' + OTHER_CHARS;
    rows.forEach(function (r, i) { if (r.length !== w) bad.push('row ' + i + ' has ' + r.length + ' characters, expected ' + w); });
    if (bad.length) return bad;
    var cnt = {};
    rows.forEach(function (r, i) { for (var c = 0; c < r.length; c++) { var ch = r.charAt(c); cnt[ch] = (cnt[ch] || 0) + 1; if (allowed.indexOf(ch) < 0) bad.push('unknown character "' + ch + '" at ' + c + ',' + i); } });
    if (cnt.P !== 1) bad.push('needs exactly one start P (has ' + (cnt.P || 0) + ')');
    if (cnt.G !== 1) bad.push('needs exactly one goal G (has ' + (cnt.G || 0) + ')');
    var crates = level.crates || [];
    if ((cnt['?'] || 0) !== crates.length) bad.push('the map has ' + (cnt['?'] || 0) + ' crates but crates lists ' + crates.length);
    crates.forEach(function (id) { if (questions && !questions.get(id)) bad.push('unknown question id ' + id); else if (questions) { var qb = validateQuestion(questions.get(id)); if (qb.length) bad.push('question ' + id + ': ' + qb.join(', ')); } });
    if (!GRAVITY_MS2[level.body]) bad.push('unknown body ' + level.body);
    if (bad.length) return bad;

    var pl = parseLevel(level), H = pl.h, W = pl.w, grid = pl.grid;
    var js = jumpStats(phys, level.body), up = Math.floor((js.height - 10) / TILE * 10) / 10;       // tiles one jump can rise, with a margin
    function k(c, r) { if (c < 0 || c >= W) return T.SOLID; if (r < 0) return T.AIR; if (r >= H) return T.AIR; return grid[r * W + c]; }
    function solid(c, r) { return isSolidKind(k(c, r)); }
    function standable(c, r) { return r >= 0 && r < H && !solid(c, r) && (solid(c, r + 1) || k(c, r + 1) === T.ONEWAY) && k(c, r) !== T.HAZARD; }
    // the farthest sideways (pixels, edge to edge) a jump from v can cover while rising `rise` pixels (negative = dropping)
    function reachX(v, g, rise, speedKeep) {
      var disc = v * v - 2 * g * rise;
      if (disc < 0) return -1;
      return phys.MAX_RUN * speedKeep * (v + Math.sqrt(disc)) / g;
    }
    function canHop(a, b) {                          // can the astronaut get from standable cell a to standable cell b?
      var launch = k(a.c, a.r) === T.SPRING, v = launch ? phys.SPRING_V : phys.JUMP_V, g = js.gravity;
      var rise = (a.r - b.r) * TILE, gap = (Math.abs(a.c - b.c) - 1) * TILE;
      if (rise > (launch ? js.springHeight : js.height) - 10) return false;
      var rx = reachX(v, g, rise - 6, 0.8);
      if (rx < 0 || gap > rx) return false;
      // head room: nothing solid on the row above the higher of the two, between them
      var top = Math.min(a.r, b.r) - 1, lo = Math.min(a.c, b.c), hi = Math.max(a.c, b.c);
      for (var c = lo; c <= hi; c++) if (solid(c, top)) return false;
      return true;
    }
    var cells = [];
    for (var r = 0; r < H; r++) for (var c = 0; c < W; c++) if (standable(c, r)) cells.push({ c: c, r: r, seen: false });
    var at = {};
    cells.forEach(function (x) { at[x.c + ',' + x.r] = x; });
    var start = at[pl.spawn.c + ',' + pl.spawn.r];
    if (!start) { bad.push('the start P is not standing on something'); return bad; }
    start.seen = true;
    var queue = [start], reach = [start];
    while (queue.length) {
      var a = queue.shift();
      for (var j = 0; j < cells.length; j++) {
        var b = cells[j];
        if (b.seen) continue;
        if ((a.r === b.r && Math.abs(a.c - b.c) === 1 && !solid(b.c, b.r)) || canHop(a, b)) { b.seen = true; queue.push(b); reach.push(b); }
      }
    }
    if (debug) debug.reach = reach.map(function (a) { return [a.c, a.r]; });
    function touchable(c, r) {                       // some reachable standing cell lets the player touch a thing in cell (c, r)
      return reach.some(function (a) {
        var rise = (a.r - r) * TILE;
        if (Math.abs(a.c - c) <= 1 && rise >= -TILE && rise <= (k(a.c, a.r) === T.SPRING ? js.springHeight : js.height) - 4) return true;
        if (rise < 0 || rise > js.height - 4) return false;
        var rx = reachX(phys.JUMP_V, js.gravity, rise, 0.8);
        return rx >= 0 && (Math.abs(a.c - c) - 1) * TILE <= rx + 8 && canSee(a, c, r);
      });
    }
    function canSee(a, c, r) { var lo = Math.min(a.c, c), hi = Math.max(a.c, c); for (var x = lo; x <= hi; x++) if (solid(x, r)) return false; return true; }
    pl.rocks.forEach(function (x) { if (solid(x.c, x.r)) bad.push('rock inside the ground at ' + x.c + ',' + x.r); else if (!touchable(x.c, x.r)) bad.push('rock at ' + x.c + ',' + x.r + ' cannot be reached'); });
    pl.canisters.forEach(function (x) { if (!touchable(x.c, x.r)) bad.push('oxygen canister at ' + x.c + ',' + x.r + ' cannot be reached'); });
    pl.crates.forEach(function (x) {
      // from below: some reachable cell in the crate's column (or the one next to it) with room to rise up to the crate
      var ok = reach.some(function (a) {
        if (Math.abs(a.c - x.c) > 1 || a.r <= x.r) return false;
        var need = (a.r - x.r) * TILE - phys.PLAYER_H;                                // how far the head must rise
        return need <= js.height - 6 && !solid(x.c, x.r + 1);
      });
      if (!ok) bad.push('crate at ' + x.c + ',' + x.r + ' cannot be bumped from below');
    });
    if (!touchable(pl.goal.c, pl.goal.r)) bad.push('the goal cannot be reached');
    var enemyOk = pl.bots.every(function (b) { return solid(b.c, b.r + 1) || k(b.c, b.r + 1) === T.ONEWAY; });
    if (!enemyOk) bad.push('a dust bot is not standing on the ground');
    return bad;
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
    gateView: gateView, createPet: createPet, updatePet: updatePet, petHop: petHop, petSnap: petSnap, PET_DELAY: PET_DELAY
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
