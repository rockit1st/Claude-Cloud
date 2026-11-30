// Moon Mission: drawing. Everything is drawn with Canvas 2D primitives (no pictures, no libraries). Sprites and the tiles are
// painted ONCE into small offscreen canvases; each frame only copies them (drawImage), so the hot loop makes no new objects.
// The player is a canvas-drawn astronaut; the student's own avatar head (from avatar.js, as an SVG picture) sits inside the visor,
// and their pet (also from avatar.js) follows a few steps behind.
//
//   var r = MoonRender.create(canvas, { reduced: boolean });
//   r.resize(cssWidth, cssHeight, devicePixelRatio)    r.setLevel(sim)    r.setAvatar({ head: Image|null, pet: Image|null, suit: '#hex' })
//   r.draw(sim, cam, clockSeconds)      r.burst(x, y, kind)      r.shake(seconds)
(function (root) {
  'use strict';
  var G = root.MoonGame, T = G.T, TILE = G.TILE, VW = G.VIEW_W, VH = G.VIEW_H;
  var PI2 = Math.PI * 2;

  function canvasOf(w, h) { var c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
  // paint a sprite of logical size w x h at RES pixels per unit
  function sprite(w, h, res, fn) {
    var c = canvasOf(w * res, h * res), x = c.getContext('2d');
    x.scale(res, res);
    fn(x);
    c.lw = w; c.lh = h;
    return c;
  }
  function rr(x, px, py, w, h, r) {
    x.beginPath();
    x.moveTo(px + r, py); x.lineTo(px + w - r, py); x.quadraticCurveTo(px + w, py, px + w, py + r);
    x.lineTo(px + w, py + h - r); x.quadraticCurveTo(px + w, py + h, px + w - r, py + h);
    x.lineTo(px + r, py + h); x.quadraticCurveTo(px, py + h, px, py + h - r);
    x.lineTo(px, py + r); x.quadraticCurveTo(px, py, px + r, py); x.closePath();
  }
  function hash(c, r) { var h = (c * 73856093) ^ (r * 19349663); h = (h ^ (h >>> 13)) * 1274126177; return (h ^ (h >>> 16)) >>> 0; }

  // ── tiles ──
  function makeTiles(res) {
    var S = {};
    var rockCol = '#8d8a9c', rockDark = '#6f6c80', rockLight = '#bdbacb', crust = '#d6d3e2';
    function groundTile(top, variant) {
      return sprite(TILE, TILE, res, function (x) {
        x.fillStyle = rockCol; x.fillRect(0, 0, TILE, TILE);
        x.fillStyle = rockDark;                                  // speckles and small craters, a few different looks
        var spots = [[[6, 12, 3], [22, 20, 2.4], [14, 27, 1.6]], [[20, 10, 2], [8, 22, 3.4], [26, 28, 1.4]], [[10, 8, 1.6], [24, 16, 3], [6, 28, 2]]][variant % 3];
        spots.forEach(function (s) { x.beginPath(); x.arc(s[0], s[1], s[2], 0, PI2); x.fill(); });
        x.fillStyle = rockLight;
        spots.forEach(function (s) { x.beginPath(); x.arc(s[0] - 0.6, s[1] - 0.8, s[2] * 0.45, 0, PI2); x.fill(); });
        x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, TILE - 2, TILE, 2);
        if (top) { x.fillStyle = crust; x.fillRect(0, 0, TILE, 5); x.fillStyle = rockLight; x.fillRect(0, 5, TILE, 2); }
      });
    }
    for (var v = 0; v < 3; v++) { S['g' + v] = groundTile(false, v); S['t' + v] = groundTile(true, v); }
    S.oneway = sprite(TILE, TILE, res, function (x) {
      x.fillStyle = '#4b6a8f'; rr(x, 0, 2, TILE, 10, 3); x.fill();
      x.fillStyle = '#7fb0e0'; x.fillRect(2, 2, TILE - 4, 3);
      x.fillStyle = '#2c4260'; x.fillRect(4, 12, 4, 6); x.fillRect(TILE - 8, 12, 4, 6);
      x.fillStyle = '#ffd25a'; for (var i = 0; i < 4; i++) x.fillRect(4 + i * 8, 7, 4, 2);
    });
    S.hazard = sprite(TILE, TILE, res, function (x) {
      [[1, 12, 8], [10, 4, 12], [20, 14, 8]].forEach(function (c) {
        x.beginPath(); x.moveTo(c[0], TILE); x.lineTo(c[0] + c[2] / 2, TILE - c[1] - 12); x.lineTo(c[0] + c[2], TILE); x.closePath();
        x.fillStyle = '#d7436b'; x.fill(); x.strokeStyle = '#7a1a3a'; x.lineWidth = 1.2; x.stroke();
        x.beginPath(); x.moveTo(c[0] + c[2] / 2, TILE - c[1] - 12); x.lineTo(c[0] + c[2] * 0.62, TILE - 4); x.lineTo(c[0] + c[2] / 2 - 1, TILE - 4); x.closePath(); x.fillStyle = 'rgba(255,255,255,.35)'; x.fill();
      });
    });
    S.crate = sprite(TILE, TILE, res, function (x) {
      x.fillStyle = '#f2a81f'; rr(x, 1, 1, TILE - 2, TILE - 2, 4); x.fill();
      x.strokeStyle = '#8a5a00'; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#ffd96a'; x.fillRect(4, 4, TILE - 8, 3);
      x.fillStyle = '#7a4a00'; x.font = 'bold 20px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', TILE / 2, TILE / 2 + 2);
      x.fillStyle = '#8a5a00'; [[4, 4], [TILE - 4, 4], [4, TILE - 4], [TILE - 4, TILE - 4]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 1.1, 0, PI2); x.fill(); });
    });
    S.used = sprite(TILE, TILE, res, function (x) {
      x.fillStyle = '#6a6577'; rr(x, 1, 1, TILE - 2, TILE - 2, 4); x.fill();
      x.strokeStyle = '#47435a'; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#857f97'; x.fillRect(4, 4, TILE - 8, 3);
    });
    S.spring = sprite(TILE, TILE, res, function (x) {
      x.fillStyle = '#5b5870'; rr(x, 4, TILE - 8, TILE - 8, 8, 2); x.fill();
      x.strokeStyle = '#c8ccd6'; x.lineWidth = 3;
      for (var i = 0; i < 3; i++) { x.beginPath(); x.moveTo(8, TILE - 9 - i * 3); x.lineTo(TILE - 8, TILE - 11 - i * 3); x.stroke(); }
      x.fillStyle = '#3fd0a0'; rr(x, 3, TILE - 22, TILE - 6, 5, 2.5); x.fill(); x.strokeStyle = '#17745a'; x.lineWidth = 1.4; x.stroke();
    });
    function flag(on) {
      return sprite(TILE, TILE, res, function (x) {
        x.fillStyle = '#c9ccd8'; x.fillRect(14, 2, 3, TILE - 2);
        x.fillStyle = on ? '#5ee08a' : '#7b7894';
        x.beginPath(); x.moveTo(17, 3); x.lineTo(30, 8); x.lineTo(17, 14); x.closePath(); x.fill();
        x.fillStyle = '#e8ecf5'; x.beginPath(); x.arc(15.5, 2.5, 2.4, 0, PI2); x.fill();
        x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(15.5, TILE - 1, 8, 2, 0, 0, PI2); x.fill();
      });
    }
    S.flag0 = flag(false); S.flag1 = flag(true);
    S.rock = sprite(20, 20, res, function (x) {
      x.beginPath(); x.moveTo(10, 1); x.lineTo(18, 8); x.lineTo(14, 18); x.lineTo(6, 18); x.lineTo(2, 8); x.closePath();
      x.fillStyle = '#9ee7ff'; x.fill(); x.strokeStyle = '#2b7a9a'; x.lineWidth = 1.4; x.stroke();
      x.beginPath(); x.moveTo(10, 1); x.lineTo(10, 18); x.moveTo(2, 8); x.lineTo(18, 8); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; x.stroke();
    });
    S.canister = sprite(20, 26, res, function (x) {
      x.fillStyle = '#3a8fe8'; rr(x, 3, 5, 14, 19, 5); x.fill(); x.strokeStyle = '#17487f'; x.lineWidth = 1.5; x.stroke();
      x.fillStyle = '#d9dee9'; rr(x, 7, 1, 6, 6, 2); x.fill(); x.strokeStyle = '#7a8296'; x.lineWidth = 1; x.stroke();
      x.fillStyle = '#fff'; x.font = 'bold 9px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('O2', 10, 16);
      x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(5, 8, 2, 11);
    });
    S.lander = sprite(64, 96, res, function (x) {
      x.fillStyle = '#9aa3b4'; x.fillRect(8, 78, 4, 18); x.fillRect(52, 78, 4, 18);              // legs
      x.strokeStyle = '#6a7388'; x.lineWidth = 3; x.beginPath(); x.moveTo(10, 70); x.lineTo(10, 90); x.moveTo(54, 70); x.lineTo(54, 90); x.stroke();
      x.fillStyle = '#6a7388'; x.fillRect(2, 92, 14, 4); x.fillRect(48, 92, 14, 4);              // feet
      x.fillStyle = '#e9edf5'; rr(x, 10, 38, 44, 42, 8); x.fill(); x.strokeStyle = '#9aa3b4'; x.lineWidth = 2; x.stroke();   // body
      x.fillStyle = '#d6dbe8'; x.beginPath(); x.moveTo(14, 38); x.lineTo(32, 6); x.lineTo(50, 38); x.closePath(); x.fill(); x.stroke();   // roof
      x.fillStyle = '#ff6b3d'; x.fillRect(10, 62, 44, 6);
      x.fillStyle = '#233b66'; x.beginPath(); x.arc(32, 50, 8, 0, PI2); x.fill(); x.strokeStyle = '#9aa3b4'; x.lineWidth = 2; x.stroke();
      x.fillStyle = 'rgba(160,220,255,.7)'; x.beginPath(); x.arc(29, 47, 3, 0, PI2); x.fill();
      x.fillStyle = '#c9ccd8'; x.fillRect(31, 0, 2, 10); x.fillStyle = '#ff2d78'; x.fillRect(33, 0, 8, 5);
      x.fillStyle = '#9aa3b4'; x.fillRect(22, 80, 20, 6);
    });
    S.bot = [0, 1].map(function (f) {
      return sprite(24, 20, res, function (x) {
        x.fillStyle = '#34495e'; rr(x, 1, 13, 22, 7, 3.5); x.fill();                                 // treads
        x.fillStyle = '#9fb1c4'; for (var i = 0; i < 4; i++) { x.beginPath(); x.arc(5 + i * 5 + (f ? 2 : 0), 16.5, 1.4, 0, PI2); x.fill(); }
        x.fillStyle = '#e86a3c'; x.beginPath(); x.moveTo(2, 14); x.quadraticCurveTo(12, -3, 22, 14); x.closePath(); x.fill(); x.strokeStyle = '#7a2e12'; x.lineWidth = 1.3; x.stroke();
        x.fillStyle = '#ffe9a8'; x.fillRect(6, 7, 12, 4); x.fillStyle = '#d4262a'; x.beginPath(); x.arc(f ? 10 : 14, 9, 1.6, 0, PI2); x.fill();
        x.strokeStyle = '#7a2e12'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(12, 3); x.lineTo(12, -0.5); x.stroke();
      });
    });
    S.botFlat = sprite(24, 8, res, function (x) { x.fillStyle = '#e86a3c'; rr(x, 1, 2, 22, 6, 3); x.fill(); x.fillStyle = '#34495e'; x.fillRect(2, 6, 20, 2); });
    S.devil = sprite(24, 24, res, function (x) {
      [[12, 4, 10], [12, 10, 8], [12, 16, 6], [12, 21, 3.4]].forEach(function (e, i) {
        x.beginPath(); x.ellipse(e[0], e[1], e[2], 2.8, 0, 0, PI2); x.fillStyle = ['#b9a7ff', '#9a85f0', '#7d68d8', '#5f4cb8'][i]; x.fill();
      });
      x.fillStyle = '#fff'; x.beginPath(); x.arc(9, 9, 1.8, 0, PI2); x.arc(15, 9, 1.8, 0, PI2); x.fill();
      x.fillStyle = '#2a1a5e'; x.beginPath(); x.arc(9.5, 9.3, 0.9, 0, PI2); x.arc(15.5, 9.3, 0.9, 0, PI2); x.fill();
    });
    return S;
  }

  // ── the astronaut: a few frames, painted once ──
  // frame names: stand, run0..run3, jump, fall. 34 x 40 logical pixels, feet at the bottom, facing right.
  var FW = 34, FH = 40;
  function suitFrame(res, name, head, suit) {
    return sprite(FW, FH, res, function (x) {
      var run = /^run/.test(name) ? Number(name.slice(3)) : -1, air = name === 'jump' || name === 'fall';
      var ph = run >= 0 ? run * Math.PI / 2 : 0, swing = run >= 0 ? Math.sin(ph) : 0, swing2 = run >= 0 ? Math.cos(ph) : 0;
      x.lineJoin = 'round'; x.lineCap = 'round';
      // life-support backpack
      x.fillStyle = '#aab3c4'; rr(x, 5, 22, 9, 14, 3); x.fill(); x.strokeStyle = '#6a7388'; x.lineWidth = 1.2; x.stroke();
      x.fillStyle = suit; x.fillRect(7, 25, 5, 3);
      // legs
      function leg(ox, lift, fwd) {
        x.fillStyle = '#e9edf5'; rr(x, 12 + ox + fwd, 33 - lift, 6, 7 + lift, 2.5); x.fill(); x.strokeStyle = '#8c95a8'; x.lineWidth = 1; x.stroke();
        x.fillStyle = '#5a6176'; rr(x, 11.5 + ox + fwd, 37.5, 7.5, 2.5, 1.2); x.fill();
      }
      if (air) { leg(0, name === 'jump' ? 3 : 0, name === 'jump' ? -1 : 1); leg(6, name === 'jump' ? 1 : 2, name === 'jump' ? 2 : -1); }
      else { leg(0, run >= 0 ? Math.max(0, swing) * 3 : 0, run >= 0 ? swing * 2.5 : 0); leg(6, run >= 0 ? Math.max(0, -swing) * 3 : 0, run >= 0 ? -swing * 2.5 : 0); }
      // torso
      x.fillStyle = '#f1f4fa'; rr(x, 9, 24, 17, 13, 4); x.fill(); x.strokeStyle = '#8c95a8'; x.lineWidth = 1.2; x.stroke();
      x.fillStyle = suit; rr(x, 14, 27, 8, 5, 1.5); x.fill();                                         // chest panel: the colour of the student's outfit
      x.fillStyle = '#fff'; x.fillRect(15.5, 28.5, 2, 1.4); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(19, 28.5, 1.6, 1.6);
      // front arm
      var ay = air ? (name === 'jump' ? 22 : 27) : 27 + (run >= 0 ? swing2 * 1.5 : 0), ax = air ? 24 : 22 + (run >= 0 ? swing * 3 : 0);
      x.strokeStyle = '#e9edf5'; x.lineWidth = 5; x.beginPath(); x.moveTo(21, 27); x.lineTo(ax + 2, ay + 3); x.stroke();
      x.strokeStyle = '#8c95a8'; x.lineWidth = 1; x.beginPath(); x.moveTo(21, 27); x.lineTo(ax + 2, ay + 3); x.stroke();
      x.fillStyle = '#5a6176'; x.beginPath(); x.arc(ax + 2, ay + 4, 2.6, 0, PI2); x.fill();
      // helmet: shell, dark visor, the student's head, shine
      var hx = 17, hy = 14;
      x.fillStyle = '#f4f6fb'; x.beginPath(); x.arc(hx, hy, 13.4, 0, PI2); x.fill(); x.strokeStyle = '#8c95a8'; x.lineWidth = 1.3; x.stroke();
      var gr = x.createLinearGradient(0, hy - 11, 0, hy + 11); gr.addColorStop(0, '#32507f'); gr.addColorStop(1, '#13203b');
      x.fillStyle = gr; x.beginPath(); x.arc(hx + 1, hy + 0.5, 10.8, 0, PI2); x.fill();
      x.save(); x.beginPath(); x.arc(hx + 1, hy + 0.5, 10.4, 0, PI2); x.clip();
      if (head) { var k = 0.37, hw = 72 * k, hh = 68 * k; x.drawImage(head, hx + 1 - (50 - 14) * k, hy + 0.5 - (50 - 12) * k, hw, hh); }
      else { x.fillStyle = '#f5c9a0'; x.beginPath(); x.arc(hx + 1, hy + 1, 8, 0, PI2); x.fill(); x.fillStyle = '#241a14'; x.beginPath(); x.arc(hx - 2, hy, 1.2, 0, PI2); x.arc(hx + 4, hy, 1.2, 0, PI2); x.fill(); }
      x.restore();
      x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.6; x.beginPath(); x.arc(hx + 1, hy + 0.5, 8.6, Math.PI * 1.1, Math.PI * 1.45); x.stroke();     // glass shine
      x.fillStyle = 'rgba(160,210,255,.14)'; x.beginPath(); x.arc(hx + 1, hy + 0.5, 10.4, 0, PI2); x.fill();
      x.fillStyle = '#d6dbe8'; rr(x, 10, 24, 14, 3.4, 1.7); x.fill(); x.strokeStyle = '#8c95a8'; x.lineWidth = 0.8; x.stroke();                                       // neck ring
    });
  }

  // ── far backgrounds, painted once ──
  function makeBackdrop() {
    var B = {};
    B.sky = sprite(VW, VH, 1, function (x) {
      var g = x.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#05030f'); g.addColorStop(0.6, '#10163a'); g.addColorStop(1, '#1d2a55');
      x.fillStyle = g; x.fillRect(0, 0, VW, VH);
    });
    function stars(n, seed, big) {
      return sprite(VW * 2, VH, 1, function (x) {
        var s = seed;
        function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
        for (var i = 0; i < n; i++) {
          var a = 0.35 + rnd() * 0.65, r = big ? 0.8 + rnd() * 1.1 : 0.5 + rnd() * 0.6;
          x.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
          x.beginPath(); x.arc(rnd() * VW * 2, rnd() * VH * 0.92, r, 0, PI2); x.fill();
        }
      });
    }
    B.far = stars(110, 12345, false); B.near = stars(46, 777, true);
    B.earth = sprite(120, 120, 2, function (x) {
      var g = x.createRadialGradient(46, 42, 6, 60, 60, 58); g.addColorStop(0, '#6fc0ff'); g.addColorStop(0.7, '#2a6fd0'); g.addColorStop(1, '#14357a');
      x.fillStyle = g; x.beginPath(); x.arc(60, 60, 54, 0, PI2); x.fill();
      x.save(); x.beginPath(); x.arc(60, 60, 54, 0, PI2); x.clip();
      x.fillStyle = '#4fae5c';
      [[[30, 30], [50, 24], [58, 40], [46, 52], [28, 46]], [[70, 66], [92, 60], [100, 80], [84, 96], [68, 86]], [[44, 84], [58, 90], [52, 106], [40, 98]]].forEach(function (poly) {
        x.beginPath(); x.moveTo(poly[0][0], poly[0][1]); for (var i = 1; i < poly.length; i++) x.lineTo(poly[i][0], poly[i][1]); x.closePath(); x.fill();
      });
      x.fillStyle = 'rgba(255,255,255,.75)';
      [[34, 66, 22, 6], [76, 36, 20, 5], [60, 100, 24, 5], [90, 82, 14, 4]].forEach(function (c) { x.beginPath(); x.ellipse(c[0], c[1], c[2], c[3], -0.2, 0, PI2); x.fill(); });
      var sh = x.createRadialGradient(44, 40, 20, 70, 70, 74); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,20,.55)');
      x.fillStyle = sh; x.fillRect(0, 0, 120, 120);
      x.restore();
      x.strokeStyle = 'rgba(160,210,255,.5)'; x.lineWidth = 1.5; x.beginPath(); x.arc(60, 60, 54.5, 0, PI2); x.stroke();
    });
    B.hills = sprite(1024, 200, 1, function (x) {
      x.fillStyle = '#2a2d4d'; x.beginPath(); x.moveTo(0, 200); x.lineTo(0, 120);
      var s = 99; function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
      for (var px = 0; px <= 1024; px += 64) x.lineTo(px, 70 + rnd() * 80 - (px % 256 === 0 ? 30 : 0));
      x.lineTo(1024, 120); x.lineTo(1024, 200); x.closePath(); x.fill();
      x.fillStyle = '#353965'; x.beginPath(); x.moveTo(0, 200); x.lineTo(0, 150);
      for (var qx = 0; qx <= 1024; qx += 48) x.lineTo(qx, 120 + rnd() * 50);
      x.lineTo(1024, 150); x.lineTo(1024, 200); x.closePath(); x.fill();
    });
    B.vig = sprite(VW, VH, 1, function (x) {
      var g = x.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VW * 0.62); g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(1, 'rgba(255,40,60,.5)');
      x.fillStyle = g; x.fillRect(0, 0, VW, VH);
    });
    return B;
  }

  function create(canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d', { alpha: false });
    var R = { reduced: !!opts.reduced, scale: 1, res: 2 };
    var tiles = null, backdrop = null, frames = null, avatar = { head: null, pet: null, suit: '#3a8fe8' }, petSprite = null;
    var shakeT = 0, flashT = 0;
    // particles: a fixed pool, nothing is created while playing
    var P = [], PN = 48, pi = 0;
    for (var i = 0; i < PN; i++) P.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, col: '#fff', size: 2, g: 200 });
    var colors = { dust: '#c9c5d6', rock: '#9ee7ff', oxygen: '#7fd0ff', stomp: '#ffd25a', spark: '#ffe27a', hurt: '#ff6b6b' };

    function ensure() {
      var want = R.scale * (R.dpr || 1) >= 2.6 ? 3 : 2;
      if (!tiles || R.res !== want) { R.res = want; tiles = makeTiles(want); frames = null; }
      if (!backdrop) backdrop = makeBackdrop();
      if (!frames) buildFrames();
    }
    function buildFrames() {
      frames = {};
      ['stand', 'run0', 'run1', 'run2', 'run3', 'jump', 'fall'].forEach(function (n) { frames[n] = suitFrame(R.res, n, avatar.head, avatar.suit); });
      petSprite = null;
      if (avatar.pet) petSprite = sprite(26, 26, R.res, function (x) { x.drawImage(avatar.pet, 0, 0, 26, 26); });
    }
    R.resize = function (cssW, cssH, dpr) {
      dpr = Math.min(2, Math.max(1, dpr || 1));
      R.dpr = dpr; R.cssW = cssW; R.cssH = cssH;
      canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
      canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
      R.scale = cssW / VW;
      ctx.imageSmoothingEnabled = true;
      ensure();
    };
    R.setAvatar = function (a) { avatar = { head: a.head || null, pet: a.pet || null, suit: a.suit || '#3a8fe8' }; frames = null; if (tiles) buildFrames(); };
    R.setLevel = function () { ensure(); };
    R.burst = function (x, y, kind, n) {
      var col = colors[kind] || '#fff';
      n = n || 6;
      for (var i = 0; i < n; i++) {
        var p = P[pi]; pi = (pi + 1) % PN;
        var a = Math.random() * PI2, sp = 30 + Math.random() * 70;
        p.x = x; p.y = y; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - 40; p.life = p.max = 0.35 + Math.random() * 0.3; p.col = col; p.size = 2 + Math.random() * 1.5; p.g = kind === 'dust' ? 60 : 220;
      }
    };
    R.shake = function (s) { if (!R.reduced) shakeT = Math.max(shakeT, s); };
    R.flash = function (s) { flashT = s; };

    var lastT = 0;
    R.draw = function (sim, cam, clock) {
      ensure();
      var dt = Math.min(0.1, Math.max(0, clock - lastT)); lastT = clock;
      var k = canvas.width / VW;
      var sx = 0, sy = 0;
      if (shakeT > 0) { shakeT -= dt; sx = (Math.random() - 0.5) * 6; sy = (Math.random() - 0.5) * 6; }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      var cx = Math.round(cam.x * R.scale * R.dpr) / (R.scale * R.dpr), cy = Math.round(cam.y * R.scale * R.dpr) / (R.scale * R.dpr);   // snap to device pixels: no shimmer
      cx += sx; cy += sy;
      // sky and far things (slower when motion is reduced)
      var pm = R.reduced ? 0.5 : 1;
      ctx.drawImage(backdrop.sky, 0, 0);
      var o1 = -((cx * 0.04 * pm) % (VW * 2)), o2 = -((cx * 0.1 * pm) % (VW * 2));
      ctx.drawImage(backdrop.far, o1, 0); ctx.drawImage(backdrop.far, o1 + VW * 2, 0);
      ctx.drawImage(backdrop.near, o2, 0); ctx.drawImage(backdrop.near, o2 + VW * 2, 0);
      ctx.drawImage(backdrop.earth, VW * 0.7 - cx * 0.015 * pm, 24 - cy * 0.02 * pm, 120, 120);
      var hy = sim.hpx - 3 * TILE - 190 - cy * 0.6, ho = -((cx * 0.28 * pm) % 1024);
      ctx.drawImage(backdrop.hills, ho, hy); ctx.drawImage(backdrop.hills, ho + 1024, hy); ctx.drawImage(backdrop.hills, ho + 2048, hy);
      ctx.translate(-cx, -cy);

      // tiles (only the ones on screen)
      var c0 = Math.max(0, Math.floor(cx / TILE)), c1 = Math.min(sim.w - 1, Math.floor((cx + VW) / TILE)), r0 = Math.max(0, Math.floor(cy / TILE)), r1 = Math.min(sim.h - 1, Math.floor((cy + VH) / TILE));
      var r, c, kd, img;
      for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) {
        kd = sim.grid[r * sim.w + c];
        if (kd === T.AIR || kd === T.FLAG) continue;
        if (kd === T.SOLID) img = (r > 0 && sim.grid[(r - 1) * sim.w + c] === T.SOLID ? tiles['g' + (hash(c, r) % 3)] : tiles['t' + (hash(c, r) % 3)]);
        else if (kd === T.ONEWAY) img = tiles.oneway;
        else if (kd === T.HAZARD) img = tiles.hazard;
        else if (kd === T.CRATE) img = tiles.crate;
        else if (kd === T.USED) img = tiles.used;
        else if (kd === T.SPRING) img = tiles.spring;
        else continue;
        ctx.drawImage(img, c * TILE, r * TILE, TILE, TILE);
      }
      for (var fi = 0; fi < sim.flags.length; fi++) { var f = sim.flags[fi]; ctx.drawImage(f.on ? tiles.flag1 : tiles.flag0, f.c * TILE, f.r * TILE, TILE, TILE); }
      for (var mi = 0; mi < sim.movers.length; mi++) { var m = sim.movers[mi], n = Math.round(m.w / TILE); for (var q = 0; q < n; q++) ctx.drawImage(tiles.oneway, m.x + q * TILE, m.y - 2, TILE, TILE); }
      if (sim.goalRect) ctx.drawImage(tiles.lander, sim.goalRect.x, sim.goalRect.y, 64, 96);

      // things to collect
      var bob = R.reduced ? 0 : Math.sin(clock * 3.2) * 2, i, it;
      for (i = 0; i < sim.rocks.length; i++) {
        it = sim.rocks[i];
        if (it.taken || it.x < cx - 20 || it.x > cx + VW + 20) continue;
        ctx.drawImage(tiles.rock, it.x - 10, it.y - 10 + bob * (i % 2 ? 1 : -1), 20, 20);
      }
      for (i = 0; i < sim.canisters.length; i++) {
        it = sim.canisters[i];
        if (it.taken || it.x < cx - 20 || it.x > cx + VW + 20) continue;
        ctx.drawImage(tiles.canister, it.x - 10, it.y - 13 + bob, 20, 26);
      }
      // enemies
      for (i = 0; i < sim.enemies.length; i++) {
        var e = sim.enemies[i];
        if (e.x < cx - 40 || e.x > cx + VW + 40) continue;
        if (e.type === 'bot') {
          if (e.alive) { ctx.save(); if (e.dir > 0) { ctx.translate(e.x + e.w, e.y); ctx.scale(-1, 1); } else ctx.translate(e.x, e.y); ctx.drawImage(tiles.bot[Math.floor(clock * 6) % 2], 0, 0, 24, 20); ctx.restore(); }
          else if (e.deadT > 0) ctx.drawImage(tiles.botFlat, e.x, e.y + 12, 24, 8);
        } else if (e.alive) {
          ctx.save(); ctx.translate(e.x + 12, e.y + 12); if (!R.reduced) ctx.rotate(Math.sin(clock * 5) * 0.12); ctx.drawImage(tiles.devil, -12, -12, 24, 24); ctx.restore();
        }
      }
      // the pet, then the astronaut
      var p = sim.p;
      if (petSprite && R.pet) {
        var pt = R.pet;
        ctx.save(); ctx.translate(pt.x, pt.y);
        if (pt.dir > 0) ctx.scale(-1, 1);
        ctx.drawImage(petSprite, -13, -23.4, 26, 26);
        ctx.restore();
      }
      var show = !(p.invuln > 0 && sim.mode === 'play' && Math.floor(p.invuln * 12) % 2 === 0 && p.invuln < 1.1);
      if (show) {
        var fn = !p.onGround ? (p.vy < 0 ? 'jump' : 'fall') : (Math.abs(p.vx) > 12 ? 'run' + (Math.floor(R.stride || 0) % 4) : 'stand');
        var fr = frames[fn], bobY = (p.onGround && fn === 'stand' && !R.reduced) ? Math.sin(clock * 2.4) * 0.6 : 0;
        ctx.save(); ctx.translate(p.x + p.w / 2, p.y + p.h + bobY);
        if (p.facing < 0) ctx.scale(-1, 1);
        ctx.drawImage(fr, -FW / 2, -FH, FW, FH);
        ctx.restore();
      }
      // particles
      for (i = 0; i < PN; i++) {
        var pa = P[i];
        if (pa.life <= 0) continue;
        pa.life -= dt; pa.vy += pa.g * dt; pa.x += pa.vx * dt; pa.y += pa.vy * dt;
        ctx.globalAlpha = Math.max(0, pa.life / pa.max); ctx.fillStyle = pa.col; ctx.fillRect(pa.x - pa.size / 2, pa.y - pa.size / 2, pa.size, pa.size);
      }
      ctx.globalAlpha = 1;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      // low oxygen: a red edge that breathes
      if (sim.oxygen < sim.phys.OXY_LOW && sim.mode === 'play') {
        ctx.globalAlpha = R.reduced ? 0.35 : 0.2 + 0.2 * (0.5 + 0.5 * Math.sin(clock * 5));
        ctx.drawImage(backdrop.vig, 0, 0); ctx.globalAlpha = 1;
      }
      if (flashT > 0) { flashT -= dt; ctx.globalAlpha = Math.min(0.5, flashT * 2); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1; }
    };
    R.pet = null; R.stride = 0;
    return R;
  }

  root.MoonRender = { create: create, FRAME_W: FW, FRAME_H: FH };
})(typeof window !== 'undefined' ? window : globalThis);
