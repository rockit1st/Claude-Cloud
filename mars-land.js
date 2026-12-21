// Mars Mission: the landing levels (4-6). The game core for bringing a lander down onto the pad against Mars gravity. No page code
// here: mars-land-render.js draws it, mars-ui.js runs the page. Loads in a browser (window.MarsLand) and in node.
//
// Real units, so the numbers on the screen are true: 8 game pixels = 1 meter. Mars gravity is 3.71 m/s^2. The main engine
// pushes up harder than gravity pulls down (thrust > weight), so holding it slows the fall. A soft landing is 3 m/s or less.
//
// A landing level (mars-levels.js, kind: 'land'):
//   w, h      the size of the world in pixels (the screen is 512 x 288; the camera follows the lander)
//   start     [x, y] where the lander starts (its middle)
//   ground    the ground line: points [x, y] from left (x = 0) to right (x = w). y grows downward.
//   pad       { x, w }: the landing pad. The ground must be flat under it.
//   stars     (optional) [[x, y], ...] points to collect
//   cratePos  [[x, y], ...] fact crates (fly through them); crates: question ids for each, in the same order (a list = a pool)
//   fuel      (optional) the tank, 0-100 (default 100)
//   wind      (optional) { base, gust, period }: a sideways push in m/s^2 (minus = to the left) that rises and falls
(function (root) {
  'use strict';
  var VIEW_W = 512, VIEW_H = 288, DT = 1 / 60, PX = 8;              // PX pixels = 1 meter
  var PHYS = {
    PX: PX,
    GRAVITY: 3.71 * PX,          // Mars, in pixels/s^2
    THRUST: 8.9 * PX,            // the main engine: about 2.4 x Mars gravity, so thrust beats weight
    SIDE: 3.0 * PX,              // the side jets
    MAX_V: 40 * PX,
    SAFE_VY: 3.0 * PX,           // softest landing that still counts as soft: 3 m/s down
    SAFE_VX: 2.0 * PX,           // and 2 m/s sideways
    W: 26, H: 26,                // the lander's box (its feet are the bottom)
    FUEL_MAIN: 7, FUEL_SIDE: 2.2,// fuel used per second
    CRASH_TIME: 1.6,             // seconds of crash before trying again
    PTS_STAR: 10, PTS_FACT_RIGHT: 100, PTS_FACT_WRONG: 25, PTS_FINISH: 200, PTS_FUEL: 2, PTS_SOFT: 150   // soft bonus: the slower, the more
  };

  function groundY(sim, x) {
    var g = sim.ground;
    if (x <= g[0][0]) return g[0][1];
    for (var i = 1; i < g.length; i++) {
      if (x <= g[i][0]) { var a = g[i - 1], b = g[i], t = (x - a[0]) / (b[0] - a[0] || 1); return a[1] + (b[1] - a[1]) * t; }
    }
    return g[g.length - 1][1];
  }

  function createSim(level, opts) {
    opts = opts || {};
    var ph = opts.phys || PHYS;
    var sim = {
      kind: 'land', level: level, phys: ph, wpx: level.w, hpx: level.h, ground: level.ground, pad: level.pad,
      padY: 0, known: opts.known || null, time: 0, mode: 'play', events: [], pending: null, result: null,
      fuelMax: typeof level.fuel === 'number' ? level.fuel : 100, fuel: 0, score: 0, tries: 1, crashT: 0, crashWhy: '',
      stars: (level.stars || []).map(function (s) { return { x: s[0], y: s[1], taken: false }; }),
      crates: (level.cratePos || []).map(function (c, i) { var ids = (level.crates || [])[i]; return { x: c[0], y: c[1], ids: Array.isArray(ids) ? ids : [ids], used: false }; }),
      starsTotal: 0, starsGot: 0, factsFound: 0, factsRight: 0, cratesTotal: 0,
      thrusting: false, sideL: false, sideR: false, wind: 0, lowWarned: false, respawns: 0, landV: 0
    };
    sim.starsTotal = sim.stars.length; sim.cratesTotal = sim.crates.length;
    sim.padY = groundY(sim, level.pad.x + level.pad.w / 2);
    sim.fuel = sim.fuelMax;
    sim.p = { x: 0, y: 0, w: ph.W, h: ph.H, vx: 0, vy: 0 };
    place(sim);
    sim.step = function (input) { step(sim, input); };
    sim.answer = function (q, choice) { return answer(sim, q, choice); };
    sim.resume = function () { sim.pending = null; if (sim.mode === 'question') sim.mode = 'play'; };
    sim.groundY = function (x) { return groundY(sim, x); };
    sim.height = function () { return Math.max(0, (sim.padY - (sim.p.y + sim.p.h)) / ph.PX); };       // meters above the pad
    return sim;
  }
  function place(sim) {
    var p = sim.p, s = sim.level.start;
    p.x = s[0] - p.w / 2; p.y = s[1] - p.h / 2; p.vx = 0; p.vy = 0;
    sim.fuel = sim.fuelMax; sim.lowWarned = false;
  }
  function ev(sim, type, extra) { var e = extra || {}; e.type = type; sim.events.push(e); }
  function near(p, x, y, d) { return Math.abs(p.x + p.w / 2 - x) < d + p.w / 2 && Math.abs(p.y + p.h / 2 - y) < d + p.h / 2; }
  function windAt(sim) {
    var w = sim.level.wind; if (!w) return 0;
    return (w.base + w.gust * Math.sin(sim.time * 2 * Math.PI / (w.period || 6))) * sim.phys.PX;
  }

  function step(sim, input) {
    var ph = sim.phys, p = sim.p, dt = DT, i;
    if (sim.mode === 'crash') {
      sim.crashT -= dt;
      if (sim.crashT <= 0) { sim.mode = 'play'; sim.tries++; sim.respawns++; place(sim); ev(sim, 'respawn', { why: sim.crashWhy }); }
      return;
    }
    if (sim.mode !== 'play') return;
    sim.time += dt;
    var hasFuel = sim.fuel > 0;
    sim.thrusting = !!input.up && hasFuel;
    sim.sideL = !!input.left && hasFuel; sim.sideR = !!input.right && hasFuel && !sim.sideL;
    sim.wind = windAt(sim);
    var ay = ph.GRAVITY - (sim.thrusting ? ph.THRUST : 0);
    var ax = (sim.sideR ? ph.SIDE : 0) - (sim.sideL ? ph.SIDE : 0) + sim.wind;
    p.vy = Math.max(-ph.MAX_V, Math.min(ph.MAX_V, p.vy + ay * dt));
    p.vx = Math.max(-ph.MAX_V, Math.min(ph.MAX_V, p.vx + ax * dt));
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.x < 0) { p.x = 0; p.vx = 0; } if (p.x > sim.wpx - p.w) { p.x = sim.wpx - p.w; p.vx = 0; }
    if (p.y < 0) { p.y = 0; if (p.vy < 0) p.vy = 0; }
    sim.fuel = Math.max(0, sim.fuel - ((sim.thrusting ? ph.FUEL_MAIN : 0) + (sim.sideL || sim.sideR ? ph.FUEL_SIDE : 0)) * dt);
    if (sim.fuel < 20 && !sim.lowWarned) { sim.lowWarned = true; ev(sim, 'fuel-low'); }
    // things in the air
    for (i = 0; i < sim.stars.length; i++) { var s = sim.stars[i]; if (!s.taken && near(p, s.x, s.y, 9)) { s.taken = true; sim.starsGot++; sim.score += ph.PTS_STAR; ev(sim, 'rock', { x: s.x, y: s.y }); } }
    for (i = 0; i < sim.crates.length; i++) {
      var k = sim.crates[i];
      if (!k.used && near(p, k.x, k.y, 12)) {
        k.used = true;
        var pick = k.ids[0];
        if (sim.known) for (var j = 0; j < k.ids.length; j++) if (!sim.known(k.ids[j])) { pick = k.ids[j]; break; }
        sim.pending = pick; sim.mode = 'question'; ev(sim, 'crate', { x: k.x, y: k.y });
        return;
      }
    }
    // touching the ground? Check under the feet and along the bottom.
    var bottom = p.y + p.h, touch = false;
    for (i = 0; i <= 4; i++) { var sx = p.x + 2 + (p.w - 4) * i / 4; if (bottom >= groundY(sim, sx)) { touch = true; break; } }
    if (!touch) return;
    var footL = p.x + 2, footR = p.x + p.w - 2, onPad = footL >= sim.pad.x && footR <= sim.pad.x + sim.pad.w;
    var vy = p.vy, vx = Math.abs(p.vx);
    if (onPad && vy <= ph.SAFE_VY && vx <= ph.SAFE_VX) { p.y = sim.padY - p.h; landed(sim, vy); return; }
    crash(sim, !onPad ? 'missed' : vy > ph.SAFE_VY ? 'fast' : 'sideways', vy, vx);
  }
  function crash(sim, why, vy, vx) {
    sim.mode = 'crash'; sim.crashT = sim.phys.CRASH_TIME; sim.crashWhy = why;
    ev(sim, 'crash', { why: why, vy: vy / sim.phys.PX, vx: vx / sim.phys.PX, x: sim.p.x + sim.p.w / 2, y: sim.p.y + sim.p.h });
  }
  function landed(sim, vy) {
    var ph = sim.phys, fuel = Math.max(0, Math.round(sim.fuel / sim.fuelMax * 100)), soft = Math.round(ph.PTS_SOFT * (1 - Math.max(0, vy) / ph.SAFE_VY));
    sim.mode = 'done'; sim.landV = Math.max(0, vy) / ph.PX;
    sim.result = { levelId: sim.level.id, time: Math.round(sim.time * 10) / 10, rocks: sim.starsGot, rocksTotal: sim.starsTotal,
      facts: sim.factsFound, factsTotal: sim.cratesTotal, factsRight: sim.factsRight, oxygen: fuel, fuel: fuel, tries: sim.tries,
      landSpeed: Math.round(sim.landV * 10) / 10, score: sim.score + ph.PTS_FINISH + fuel * ph.PTS_FUEL + soft };
    ev(sim, 'goal');
  }
  function answer(sim, q, choice) {
    var ph = sim.phys, right = choice === q.answer;
    sim.factsFound++;
    if (right) { sim.factsRight++; sim.fuel = Math.min(sim.fuelMax, sim.fuel + 20); sim.score += ph.PTS_FACT_RIGHT; } else sim.score += ph.PTS_FACT_WRONG;
    sim.pending = null; sim.mode = 'play';
    ev(sim, right ? 'fact-right' : 'fact-wrong', { id: q.id });
    return { right: right, correct: q.answer };
  }
  function updateCamera(sim, cam) {
    var p = sim.p;
    cam.x = Math.max(0, Math.min(sim.wpx - VIEW_W, p.x + p.w / 2 - VIEW_W / 2));
    cam.y = Math.max(0, Math.min(sim.hpx - VIEW_H, p.y + p.h / 2 - VIEW_H * 0.42));
  }

  // The level checker: returns a list of problems (empty = fine).
  function validate(level, questions) {
    var bad = [], g = level.ground || [];
    if (!(level.w >= VIEW_W && level.h >= VIEW_H)) bad.push(level.id + ': w and h must be at least the screen');
    if (g.length < 2 || g[0][0] !== 0 || g[g.length - 1][0] !== level.w) bad.push(level.id + ': ground must run from x 0 to x w');
    for (var i = 1; i < g.length; i++) if (g[i][0] <= g[i - 1][0]) bad.push(level.id + ': ground x must go up');
    var pd = level.pad; if (!pd) bad.push(level.id + ': no pad');
    else {
      var sim = { ground: g }, y0 = groundY(sim, pd.x), y1 = groundY(sim, pd.x + pd.w), ym = groundY(sim, pd.x + pd.w / 2);
      if (Math.abs(y0 - y1) > 0.5 || Math.abs(y0 - ym) > 0.5) bad.push(level.id + ': the ground under the pad must be flat');
      if (pd.w < PHYS.W + 20) bad.push(level.id + ': the pad is too small');
    }
    var cp = level.cratePos || [], ids = level.crates || [];
    if (cp.length !== ids.length) bad.push(level.id + ': cratePos and crates differ in length');
    ids.forEach(function (x) { (Array.isArray(x) ? x : [x]).forEach(function (id) { if (questions && !questions.get(id)) bad.push(level.id + ': unknown question ' + id); }); });
    return bad;
  }

  root.MarsLand = { VIEW_W: VIEW_W, VIEW_H: VIEW_H, DT: DT, PHYS: PHYS, createSim: createSim, updateCamera: updateCamera, validate: validate };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MarsLand;
})(typeof window !== 'undefined' ? window : globalThis);
