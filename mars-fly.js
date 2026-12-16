// Mars Mission: the flying levels (1-3). The game core for steering a ship from the Moon to Mars. No page code here (no document):
// mars-fly-render.js draws it, mars-ui.js runs the page. Loads in a browser (window.MarsFly) and in node (the checks in scratch tests).
//
// A flying level (mars-levels.js, kind: 'fly'):
//   map    9 rows of text, every row the same length. One character per 32 px square (the screen is 16 x 9 squares):
//            .  empty space          P  where the ship starts (exactly one)        F  the finish gate (exactly one column)
//            a  small asteroid       A  big asteroid (its middle is the corner below and right of the A)
//            j  space junk (an old satellite part; it bobs up and down)           m  a drifting asteroid (moves up and down a lot)
//            v  a fast rock (flies toward you once it is on screen)              f  fuel can        *  star (points)
//            ?  fact crate (fly through it)                                       C  checkpoint beacon (you come back here)
//   crates  question ids (mars-facts.js) for each '?', left to right; a crate can hold a short list (a pool): it gives the first one not found yet
//   fuelDrain (optional) fuel used per second when cruising (default PHYS.FUEL_CRUISE)
//   sky     (optional) what is in the background: 'moon' (the Moon behind you), 'between', 'mars' (Mars ahead, growing)
//
// The ship flies right by itself. Up and down steer. Boost (right) is faster but burns fuel faster. Slow (left) saves fuel.
// A hit breaks the rock and costs one shield. No shields, or no fuel: back to the last beacon with full shields and some fuel.
(function (root) {
  'use strict';
  var TILE = 32, VIEW_W = 512, VIEW_H = 288, ROWS = 9, DT = 1 / 60;

  var PHYS = {
    CRUISE: 135, BOOST: 225, SLOW: 85,      // forward speeds (pixels per second)
    FWD_ACCEL: 260,                         // how fast the forward speed changes
    V_ACCEL: 900, V_MAX: 200, V_DAMP: 7,    // up and down
    SHIP_W: 34, SHIP_H: 16,
    FUEL_MAX: 100, FUEL_CRUISE: 1.3, FUEL_BOOST: 4.2, FUEL_SLOW: 0.8,
    FUEL_CAN: 30, FUEL_CORRECT: 30, FUEL_RESPAWN: 60, FUEL_LOW: 25,
    SHIELDS: 3, INVULN: 1.4, KNOCK_V: 160,
    R_SMALL: 11, R_BIG: 23, R_JUNK: 14, R_DRIFT: 13, R_FAST: 11,
    JUNK_AMP: 18, DRIFT_AMP: 52, FAST_SPEED: 150, FAST_WAKE: 560,
    PTS_STAR: 10, PTS_FACT_RIGHT: 100, PTS_FACT_WRONG: 25, PTS_FINISH: 200, PTS_FUEL: 2
  };
  var KNOWN = '.PFaAjmvf*?C';

  function parse(level) {
    var rows = level.map, w = rows[0].length, out = { w: w, things: [], spawn: null, finishC: -1, crates: [] };
    if (rows.length !== ROWS) throw new Error(level.id + ': a flying map has ' + ROWS + ' rows');
    for (var r = 0; r < ROWS; r++) {
      if (rows[r].length !== w) throw new Error(level.id + ': row ' + r + ' is not the same length');
      for (var c = 0; c < w; c++) {
        var ch = rows[r][c];
        if (KNOWN.indexOf(ch) < 0) throw new Error(level.id + ': unknown map character ' + ch);
        if (ch === '.') continue;
        if (ch === 'P') out.spawn = { c: c, r: r };
        else if (ch === 'F') { if (out.finishC < 0 || c === out.finishC) out.finishC = c; else throw new Error(level.id + ': the finish F must be one column'); }
        else if (ch === '?') out.crates.push({ c: c, r: r });
        else out.things.push({ ch: ch, c: c, r: r });
      }
    }
    if (!out.spawn) throw new Error(level.id + ': no start P');
    if (out.finishC < 0) throw new Error(level.id + ': no finish F');
    return out;
  }
  function seeded(n) { var x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); }
  // a lumpy outline for a rock: n points, each a part of the radius (drawn by the renderer)
  function lumps(seed) { var a = []; for (var i = 0; i < 9; i++) a.push(0.78 + seeded(seed * 7 + i) * 0.32); return a; }

  function createSim(level, opts) {
    opts = opts || {};
    var ph = opts.phys || PHYS, pl = parse(level);
    var sim = {
      kind: 'fly', level: level, phys: ph, w: pl.w, wpx: pl.w * TILE, hpx: ROWS * TILE,
      known: opts.known || null,
      time: 0, mode: 'play', events: [], pending: null, result: null,
      fuel: ph.FUEL_MAX, shields: ph.SHIELDS, score: 0, lowWarned: false, respawns: 0, hits: 0,
      fuelDrain: typeof level.fuelDrain === 'number' && level.fuelDrain > 0 ? level.fuelDrain : ph.FUEL_CRUISE,
      rocks: [], cans: [], stars: [], beacons: [], crates: [],
      starsTotal: 0, starsGot: 0, factsFound: 0, factsRight: 0, cratesTotal: pl.crates.length,
      finishX: pl.finishC * TILE + TILE / 2, boosting: false, slowing: false
    };
    var lists = level.crates || [];
    pl.crates.sort(function (a, b) { return a.c - b.c || a.r - b.r; }).forEach(function (k, i) {
      var ids = lists[i]; sim.crates.push({ x: k.c * TILE + TILE / 2, y: k.r * TILE + TILE / 2, ids: Array.isArray(ids) ? ids : [ids], used: false });
    });
    pl.things.forEach(function (t, i) {
      var x = t.c * TILE + TILE / 2, y = t.r * TILE + TILE / 2;
      if (t.ch === 'f') sim.cans.push({ x: x, y: y, taken: false });
      else if (t.ch === '*') sim.stars.push({ x: x, y: y, taken: false });
      else if (t.ch === 'C') sim.beacons.push({ x: x, y: y, on: false });
      else {
        var big = t.ch === 'A';
        var rk = { type: t.ch, x: big ? x + TILE / 2 : x, y: big ? y + TILE / 2 : y, r: 0, broken: false, t: seeded(i + 1) * 6, spin: seeded(i + 3) * 6, shape: lumps(i + 1) };
        rk.r = t.ch === 'a' ? ph.R_SMALL : big ? ph.R_BIG : t.ch === 'j' ? ph.R_JUNK : t.ch === 'm' ? ph.R_DRIFT : ph.R_FAST;
        rk.hx = rk.x; rk.hy = rk.y; rk.awake = false;
        sim.rocks.push(rk);
      }
    });
    sim.starsTotal = sim.stars.length;
    sim.beacons.sort(function (a, b) { return a.x - b.x; });
    sim.p = { x: pl.spawn.c * TILE, y: pl.spawn.r * TILE + (TILE - ph.SHIP_H) / 2, w: ph.SHIP_W, h: ph.SHIP_H, vx: ph.CRUISE, vy: 0, invuln: 0, tilt: 0 };
    sim.checkpoint = { x: sim.p.x, y: sim.p.y };
    sim.step = function (input) { step(sim, input); };
    sim.answer = function (q, choice) { return answer(sim, q, choice); };
    sim.resume = function () { sim.pending = null; if (sim.mode === 'question') sim.mode = 'play'; };
    sim.progress = function () { return Math.max(0, Math.min(1, sim.p.x / sim.finishX)); };
    return sim;
  }
  function ev(sim, type, extra) { var e = extra || {}; e.type = type; sim.events.push(e); }
  // the ship's box against a circle (the box is a little smaller than the drawing: fair near misses)
  function hits(p, cx, cy, r) {
    var bx = p.x + 4, by = p.y + 2, bw = p.w - 8, bh = p.h - 4;
    var nx = Math.max(bx, Math.min(cx, bx + bw)), ny = Math.max(by, Math.min(cy, by + bh));
    var dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy < r * r;
  }
  function near(p, x, y, d) { var cx = p.x + p.w / 2, cy = p.y + p.h / 2; return Math.abs(cx - x) < d + p.w / 2 && Math.abs(cy - y) < d + p.h / 2; }

  function respawn(sim, why) {
    var ph = sim.phys, p = sim.p;
    p.x = sim.checkpoint.x; p.y = sim.checkpoint.y; p.vx = ph.CRUISE; p.vy = 0; p.invuln = ph.INVULN;
    sim.shields = ph.SHIELDS; sim.fuel = Math.max(sim.fuel, ph.FUEL_RESPAWN); sim.lowWarned = false; sim.respawns++;
    // rocks ahead of the beacon come back, so the way is the same as before
    sim.rocks.forEach(function (rk) { if (rk.hx > p.x + 40) { rk.broken = false; rk.awake = false; rk.x = rk.hx; rk.y = rk.hy; } });
    ev(sim, 'respawn', { why: why });
  }

  function step(sim, input) {
    if (sim.mode !== 'play') return;
    var ph = sim.phys, p = sim.p, dt = DT, i;
    sim.time += dt;
    // forward speed
    sim.boosting = !!input.right && sim.fuel > 0; sim.slowing = !!input.left && !sim.boosting;
    var want = sim.boosting ? ph.BOOST : sim.slowing ? ph.SLOW : ph.CRUISE;
    if (p.vx < want) p.vx = Math.min(want, p.vx + ph.FWD_ACCEL * dt); else p.vx = Math.max(want, p.vx - ph.FWD_ACCEL * dt);
    // up and down
    var up = !!input.up, down = !!input.down;
    if (up && !down) p.vy -= ph.V_ACCEL * dt; else if (down && !up) p.vy += ph.V_ACCEL * dt;
    else p.vy *= Math.exp(-ph.V_DAMP * dt);
    p.vy = Math.max(-ph.V_MAX, Math.min(ph.V_MAX, p.vy));
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.y < 4) { p.y = 4; if (p.vy < 0) p.vy = 0; }
    if (p.y > sim.hpx - 4 - p.h) { p.y = sim.hpx - 4 - p.h; if (p.vy > 0) p.vy = 0; }
    p.tilt = p.vy / ph.V_MAX;
    if (p.invuln > 0) p.invuln -= dt;
    // fuel
    sim.fuel -= (sim.boosting ? ph.FUEL_BOOST : sim.slowing ? ph.FUEL_SLOW : sim.fuelDrain) * dt;
    if (sim.fuel < ph.FUEL_LOW && !sim.lowWarned) { sim.lowWarned = true; ev(sim, 'fuel-low'); }
    if (sim.fuel > ph.FUEL_LOW + 5) sim.lowWarned = false;
    // the rocks move
    for (i = 0; i < sim.rocks.length; i++) {
      var rk = sim.rocks[i];
      rk.t += dt; rk.spin += dt * (rk.type === 'j' ? 1.2 : 0.5);
      if (rk.broken) continue;
      if (rk.type === 'j') rk.y = rk.hy + Math.sin(rk.t * 1.3) * ph.JUNK_AMP;
      else if (rk.type === 'm') rk.y = rk.hy + Math.sin(rk.t * 0.9) * ph.DRIFT_AMP;
      else if (rk.type === 'v') { if (!rk.awake && rk.x - p.x < ph.FAST_WAKE) rk.awake = true; if (rk.awake) { rk.x -= ph.FAST_SPEED * dt; rk.spin += dt * 3; } }
      if (rk.y < rk.r) rk.y = rk.r; if (rk.y > sim.hpx - rk.r) rk.y = sim.hpx - rk.r;
      if (p.invuln <= 0 && hits(p, rk.x, rk.y, rk.r)) {
        rk.broken = true; sim.shields--; sim.hits++; p.invuln = ph.INVULN;
        p.vy = (p.y + p.h / 2 < rk.y ? -1 : 1) * ph.KNOCK_V;
        ev(sim, 'hurt', { x: rk.x, y: rk.y });
        if (sim.shields <= 0) { respawn(sim, 'shields'); return; }
      }
    }
    // things to pick up
    for (i = 0; i < sim.stars.length; i++) { var s = sim.stars[i]; if (!s.taken && near(p, s.x, s.y, 10)) { s.taken = true; sim.starsGot++; sim.score += ph.PTS_STAR; ev(sim, 'rock', { x: s.x, y: s.y }); } }
    for (i = 0; i < sim.cans.length; i++) { var f = sim.cans[i]; if (!f.taken && near(p, f.x, f.y, 11)) { f.taken = true; sim.fuel = Math.min(ph.FUEL_MAX, sim.fuel + ph.FUEL_CAN); ev(sim, 'fuel', { x: f.x, y: f.y }); } }
    for (i = 0; i < sim.beacons.length; i++) {
      var b = sim.beacons[i];
      if (!b.on && p.x + p.w / 2 >= b.x) { b.on = true; sim.checkpoint = { x: b.x - p.w / 2, y: Math.max(4, Math.min(sim.hpx - 4 - p.h, p.y)) }; ev(sim, 'checkpoint'); }
    }
    for (i = 0; i < sim.crates.length; i++) {
      var k = sim.crates[i];
      if (!k.used && near(p, k.x, k.y, 13)) {
        k.used = true;
        var pick = k.ids[0];
        if (sim.known) for (var j = 0; j < k.ids.length; j++) if (!sim.known(k.ids[j])) { pick = k.ids[j]; break; }
        sim.pending = pick; sim.mode = 'question'; ev(sim, 'crate', { x: k.x, y: k.y });
        return;
      }
    }
    if (sim.fuel <= 0) { sim.fuel = 0; respawn(sim, 'fuel'); return; }
    if (p.x + p.w >= sim.finishX) finish(sim);
  }
  function answer(sim, q, choice) {
    var ph = sim.phys, right = choice === q.answer;
    sim.factsFound++;
    if (right) { sim.factsRight++; sim.fuel = Math.min(ph.FUEL_MAX, sim.fuel + ph.FUEL_CORRECT); sim.score += ph.PTS_FACT_RIGHT; } else sim.score += ph.PTS_FACT_WRONG;
    sim.pending = null; sim.mode = 'play';
    ev(sim, right ? 'fact-right' : 'fact-wrong', { id: q.id });
    return { right: right, correct: q.answer };
  }
  function finish(sim) {
    var ph = sim.phys, fuel = Math.max(0, Math.round(sim.fuel));
    sim.mode = 'done';
    sim.result = { levelId: sim.level.id, time: Math.round(sim.time * 10) / 10, rocks: sim.starsGot, rocksTotal: sim.starsTotal,
      facts: sim.factsFound, factsTotal: sim.cratesTotal, factsRight: sim.factsRight, oxygen: fuel, fuel: fuel, hits: sim.hits,
      score: sim.score + ph.PTS_FINISH + fuel * ph.PTS_FUEL };
    ev(sim, 'goal');
  }
  // the camera: the ship sits near the left third of the screen; nothing moves up or down
  function updateCamera(sim, cam) { cam.x = Math.max(0, Math.min(sim.wpx - VIEW_W, sim.p.x - 120)); cam.y = 0; }
  // The quickest a level can be finished (boost the whole way), in seconds: used for the minimum play time in firestore.rules.
  function fastest(level, ph) { ph = ph || PHYS; var pl = parse(level); return (pl.finishC * TILE + TILE / 2 - PHYS.SHIP_W - pl.spawn.c * TILE) / ph.BOOST; }

  // The level checker: returns a list of problems (empty = fine). Every crate has ids, and a safe lane exists from the start to the
  // finish past the rocks that stay still (the ship can move about one square up or down for each square it flies forward).
  function validate(level, questions) {
    var bad = [], pl;
    try { pl = parse(level); } catch (e) { return [e.message]; }
    var ids = level.crates || [];
    if (ids.length !== pl.crates.length) bad.push(level.id + ': ' + pl.crates.length + ' crates but ' + ids.length + ' entries in crates');
    ids.forEach(function (x) { (Array.isArray(x) ? x : [x]).forEach(function (id) { if (questions && !questions.get(id)) bad.push(level.id + ': unknown question ' + id); }); });
    // blocked squares: still rocks, with a margin of one square around a big one
    var block = [], c, r;
    for (r = 0; r < ROWS; r++) { block.push([]); for (c = 0; c < pl.w; c++) block[r].push(false); }
    pl.things.forEach(function (t) {
      if (t.ch === 'a' || t.ch === 'v') block[t.r][t.c] = true;
      if (t.ch === 'A') for (var dr = 0; dr <= 1; dr++) for (var dc = 0; dc <= 1; dc++) if (t.r + dr < ROWS && t.c + dc < pl.w) block[t.r + dr][t.c + dc] = true;
      if (t.ch === 'j') for (var d2 = -1; d2 <= 1; d2++) if (t.r + d2 >= 0 && t.r + d2 < ROWS) block[t.r + d2][t.c] = true;
    });
    var reach = []; for (r = 0; r < ROWS; r++) reach.push(false);
    reach[pl.spawn.r] = true;
    for (c = pl.spawn.c + 1; c <= pl.finishC; c++) {
      var nx = [];
      for (r = 0; r < ROWS; r++) nx.push(!block[r][c] && (reach[r] || (r > 0 && reach[r - 1]) || (r < ROWS - 1 && reach[r + 1])));
      reach = nx;
      if (!reach.some(Boolean)) { bad.push(level.id + ': no safe way past column ' + c); break; }
    }
    return bad;
  }

  root.MarsFly = { TILE: TILE, VIEW_W: VIEW_W, VIEW_H: VIEW_H, DT: DT, PHYS: PHYS, createSim: createSim, updateCamera: updateCamera, validate: validate, fastest: fastest, parse: parse };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MarsFly;
})(typeof window !== 'undefined' ? window : globalThis);
