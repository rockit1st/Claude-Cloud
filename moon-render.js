// Moon Mission: drawing. Everything is drawn with Canvas 2D primitives (no pictures, no libraries). Sprites and the tiles are
// painted ONCE into small offscreen canvases; each frame only copies them (drawImage), so the hot loop makes no new objects.
// The player is a canvas-drawn astronaut; the student's own avatar head (from avatar.js, as an SVG picture) sits inside the visor,
// and their pet (also from avatar.js) follows a few steps behind.
//
//   var r = MoonRender.create(canvas, { reduced: boolean });
//   r.resize(cssWidth, cssHeight, devicePixelRatio)    r.setLevel(sim)    r.setAvatar({ head: Image|null, pet: Image|null, suit: '#hex' })
//   r.draw(sim, cam, clockSeconds)      r.burst(x, y, kind)      r.shake(seconds)
//
// HIJABS: the head picture itself carries them (Avatar.headSvg draws the shop's scarf in the chosen colour and no hair when the equipped hat is a
// hijab), so the visor shows it with no cover registered. The hook below stays for other coverings later; nothing is registered, so nothing is drawn twice.
// HEAD COVERINGS (a hook for later): setAvatar({ cover: 'some-id' }) names a covering that is drawn INSIDE the helmet visor, on top of the
// student's head picture. Add one with MoonRender.addCover('some-id', function (x, hx, hy, r) { ... }) (x = the 2D context of the sprite, hx, hy = the
// middle of the visor, r = its radius; the context is already clipped to the visor circle). 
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
  // theme: 'moon' (grey rock) or 'mars' (red rock, a dusty sky, the Mars goals and the ruins). A level picks it with theme: 'mars'.
  function makeTiles(res, theme) {
    var S = {}, mars = theme === 'mars', city = theme === 'city';
    var rockCol = mars ? '#a4583a' : '#8d8a9c', rockDark = mars ? '#7d3f28' : '#6f6c80', rockLight = mars ? '#cf8a5e' : '#bdbacb', crust = mars ? '#e2a77a' : '#d6d3e2';
    if (city) { rockCol = '#3f4c60'; rockDark = '#2b3546'; rockLight = '#62748c'; crust = '#8395ad'; }   // the Lost City: old blue-grey stone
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
        if (city) {                                              // cut stone blocks with a thin glowing line on top
          x.strokeStyle = 'rgba(15,20,30,.55)'; x.lineWidth = 1; x.strokeRect(0.5, 0.5, TILE - 1, TILE - 1);
          if (variant === 1) { x.beginPath(); x.moveTo(16, 0); x.lineTo(16, TILE); x.stroke(); }
          if (top) { x.fillStyle = 'rgba(127,247,224,.55)'; x.fillRect(0, 5, TILE, 1); }
        }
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
    // The fact crate: a teal supply crate with a white "i" (information) badge. It pulses softly until it is used, then goes dull.
    function crateBody(x, body, edge, band, bolt) {
      x.fillStyle = body; rr(x, 1, 1, TILE - 2, TILE - 2, 5); x.fill();
      x.strokeStyle = edge; x.lineWidth = 2; x.stroke();
      x.fillStyle = band; rr(x, 3, 3, TILE - 6, 5, 2); x.fill();                  // lid
      x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(3, TILE - 8, TILE - 6, 4);     // lower strap
      x.fillStyle = bolt; [[5, 5.5], [TILE - 5, 5.5], [5, TILE - 5], [TILE - 5, TILE - 5]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 1.2, 0, PI2); x.fill(); });
    }
    S.crate = sprite(TILE, TILE, res, function (x) {
      crateBody(x, '#17a99c', '#07524e', '#5fe3d3', '#d9fffa');
      x.fillStyle = '#fff'; x.beginPath(); x.arc(TILE / 2, TILE / 2 + 2, 9, 0, PI2); x.fill();          // the badge
      x.strokeStyle = '#7ff0e2'; x.lineWidth = 1.4; x.stroke();
      x.fillStyle = '#0b6f68'; x.font = 'bold 15px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('i', TILE / 2, TILE / 2 + 3);
    });
    S.crateGlow = sprite(48, 48, res, function (x) {
      var g = x.createRadialGradient(24, 26, 4, 24, 26, 24); g.addColorStop(0, 'rgba(160,255,245,.85)'); g.addColorStop(0.5, 'rgba(90,230,215,.35)'); g.addColorStop(1, 'rgba(90,230,215,0)');
      x.fillStyle = g; x.fillRect(0, 0, 48, 48);
    });
    S.used = sprite(TILE, TILE, res, function (x) {
      crateBody(x, '#4d6670', '#2b3b42', '#6f8791', '#8aa1aa');
      x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.arc(TILE / 2, TILE / 2 + 2, 9, 0, PI2); x.fill();
      x.fillStyle = 'rgba(30,45,52,.7)'; x.font = 'bold 15px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('i', TILE / 2, TILE / 2 + 3);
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
    // ── level 2: dust slick, sample case, bin, rock roller ──
    S.dust = sprite(TILE, TILE, res, function (x) {
      x.fillStyle = '#7f8099'; x.fillRect(0, 0, TILE, TILE);
      x.fillStyle = '#c8cde6'; x.fillRect(0, 0, TILE, 8);
      x.fillStyle = '#e6e9fb'; x.fillRect(0, 0, TILE, 3);
      x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1.2;                                 // smooth ripples: it looks slippery
      for (var i = 0; i < 3; i++) { x.beginPath(); x.moveTo(1, 5 + i * 0.1); x.quadraticCurveTo(8 + i * 3, 1.5 + i, 16, 5); x.quadraticCurveTo(24, 8.5 - i, 31, 5); x.stroke(); }
      x.fillStyle = 'rgba(255,255,255,.9)'; [[6, 14], [20, 18], [27, 12], [12, 24]].forEach(function (p) { x.fillRect(p[0], p[1], 1.6, 1.6); });
      x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, TILE - 2, TILE, 2);
    });
    S.sample = sprite(22, 18, res, function (x) {
      x.fillStyle = '#d99a1c'; rr(x, 1, 4, 20, 13, 3); x.fill(); x.strokeStyle = '#6b4a05'; x.lineWidth = 1.5; x.stroke();
      x.fillStyle = '#2b2f3a'; x.fillRect(1.5, 9, 19, 2.6);
      x.strokeStyle = '#6b4a05'; x.lineWidth = 2; x.beginPath(); x.moveTo(7, 4); x.lineTo(7, 1.5); x.lineTo(15, 1.5); x.lineTo(15, 4); x.stroke();
      x.fillStyle = '#ffe9a8'; x.fillRect(9.5, 8.2, 3, 4.2);
      x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(3, 5.5, 14, 1.6);
    });
    S.bin = sprite(TILE, TILE, res, function (x) {
      x.fillStyle = '#1d6f86'; x.beginPath(); x.moveTo(3, 10); x.lineTo(29, 10); x.lineTo(26, 31); x.lineTo(6, 31); x.closePath(); x.fill();
      x.strokeStyle = '#0d3f4f'; x.lineWidth = 1.6; x.stroke();
      x.fillStyle = '#0d3f4f'; x.fillRect(5, 10, 22, 4);
      x.fillStyle = '#7ee0ff'; x.fillRect(11, 17, 10, 8); x.fillStyle = '#0d3f4f'; x.fillRect(13, 19, 6, 4);
      x.fillStyle = '#ffd25a'; x.beginPath(); x.moveTo(16, 1); x.lineTo(22, 8); x.lineTo(10, 8); x.closePath(); x.fill();         // arrow pointing in
    });
    S.roller = sprite(24, 24, res, function (x) {
      x.beginPath(); x.arc(12, 12, 11, 0, PI2); x.fillStyle = '#a2704a'; x.fill(); x.strokeStyle = '#4e2f19'; x.lineWidth = 1.6; x.stroke();
      x.strokeStyle = '#6a4326'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(4, 9); x.lineTo(10, 12); x.lineTo(8, 19); x.moveTo(14, 4); x.lineTo(15, 11); x.lineTo(21, 13); x.stroke();
      x.fillStyle = '#d19467'; x.beginPath(); x.arc(8, 8, 3, 0, PI2); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(15, 11, 2.2, 0, PI2); x.arc(9, 14, 2.2, 0, PI2); x.fill();
      x.fillStyle = '#2a1a0e'; x.beginPath(); x.arc(15.4, 11.2, 1, 0, PI2); x.arc(9.4, 14.2, 1, 0, PI2); x.fill();
    });
    // ── level 3: gravity pads, weight plates and doors ──
    function pad(col, glow) {
      return sprite(TILE, TILE, res, function (x) {
        x.fillStyle = '#39405a'; rr(x, 1, TILE - 7, TILE - 2, 7, 2); x.fill();
        x.fillStyle = col; rr(x, 3, TILE - 6, TILE - 6, 4, 2); x.fill();
        x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(5, TILE - 5.5, TILE - 10, 1.4);
        x.fillStyle = glow; for (var i = 0; i < 3; i++) { x.beginPath(); x.moveTo(6 + i * 8, TILE - 8); x.lineTo(10 + i * 8, TILE - 16); x.lineTo(14 + i * 8, TILE - 8); x.closePath(); x.fill(); }
      });
    }
    S.padM = pad('#d6dcf5', 'rgba(214,220,245,.7)'); S.padA = pad('#ff7a45', 'rgba(255,122,69,.75)'); S.padE = pad('#3fa0ff', 'rgba(63,160,255,.75)');
    function beam(col) {
      return sprite(TILE, 72, res, function (x) {
        var g = x.createLinearGradient(0, 72, 0, 0); g.addColorStop(0, col.replace('A', '0.55')); g.addColorStop(1, col.replace('A', '0'));
        x.fillStyle = g; x.fillRect(3, 0, TILE - 6, 72);
      });
    }
    S.beamM = beam('rgba(214,220,245,A)'); S.beamA = beam('rgba(255,122,69,A)'); S.beamE = beam('rgba(63,160,255,A)');
    function plate(heavy, on) {
      return sprite(TILE, TILE, res, function (x) {
        var top = on ? 25 : 21;
        x.fillStyle = '#3a3f55'; rr(x, 0, TILE - 7, TILE, 7, 2); x.fill();
        x.fillStyle = on ? '#4fe08a' : (heavy ? '#ff9d2e' : '#f4d03f'); rr(x, 3, top, TILE - 6, TILE - 7 - top + 5, 2); x.fill();
        x.strokeStyle = '#2a2030'; x.lineWidth = 1.2; x.stroke();
        x.fillStyle = '#2a2030';                                                                     // down arrows: it is pressed by weight
        for (var i = 0; i < (heavy ? 2 : 1); i++) { var ax = heavy ? 11 + i * 10 : 16; x.beginPath(); x.moveTo(ax - 3.5, top + 0.5); x.lineTo(ax + 3.5, top + 0.5); x.lineTo(ax, top + 5); x.closePath(); x.fill(); }
      });
    }
    S.plate = [plate(false, false), plate(false, true), plate(true, false), plate(true, true)];
    S.door = sprite(TILE, TILE, res, function (x) {
      x.fillStyle = 'rgba(255,60,160,.22)'; x.fillRect(4, 0, TILE - 8, TILE);
      x.strokeStyle = 'rgba(255,120,200,.95)'; x.lineWidth = 2; x.strokeRect(4, -1, TILE - 8, TILE + 2);
      x.strokeStyle = 'rgba(255,200,235,.7)'; x.lineWidth = 1; for (var i = 0; i < 4; i++) { x.beginPath(); x.moveTo(7 + i * 6, 0); x.lineTo(7 + i * 6, TILE); x.stroke(); }
    });
    // ── level 4: console, cargo crate, rocket ──
    S.console = sprite(TILE, TILE, res, function (x) {
      x.fillStyle = '#39405a'; rr(x, 3, 12, 26, 20, 3); x.fill(); x.strokeStyle = '#1c2133'; x.lineWidth = 1.5; x.stroke();
      x.fillStyle = '#0c2a24'; rr(x, 6, 14, 20, 9, 2); x.fill(); x.fillStyle = '#5affc0'; x.fillRect(8, 16, 10, 1.6); x.fillRect(8, 19, 14, 1.6);
      x.fillStyle = '#ff5a5a'; x.beginPath(); x.arc(9, 27, 2.2, 0, PI2); x.fill(); x.fillStyle = '#ffd25a'; x.beginPath(); x.arc(16, 27, 2.2, 0, PI2); x.fill(); x.fillStyle = '#5ee08a'; x.beginPath(); x.arc(23, 27, 2.2, 0, PI2); x.fill();
      x.strokeStyle = '#9aa3b4'; x.lineWidth = 2; x.beginPath(); x.moveTo(16, 12); x.lineTo(16, 4); x.stroke(); x.fillStyle = '#ff2d78'; x.beginPath(); x.arc(16, 3.5, 2.6, 0, PI2); x.fill();
    });
    S.cargo = sprite(22, 22, res, function (x) {
      x.fillStyle = '#b97a3c'; rr(x, 1, 1, 20, 20, 2.5); x.fill(); x.strokeStyle = '#5a3515'; x.lineWidth = 1.5; x.stroke();
      x.fillStyle = '#d99a58'; x.fillRect(3, 3, 16, 2.4);
      x.strokeStyle = '#5a3515'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(1.5, 1.5); x.lineTo(20.5, 20.5); x.moveTo(20.5, 1.5); x.lineTo(1.5, 20.5); x.stroke();
      x.fillStyle = '#f2e6c8'; x.fillRect(7.5, 9, 7, 4.2);
    });
    S.rocket = sprite(64, 96, res, function (x) {
      x.fillStyle = '#6a7388'; x.fillRect(8, 90, 48, 6); x.fillStyle = '#9aa3b4'; x.fillRect(12, 86, 40, 4);               // launch pad
      x.fillStyle = '#e04a4a'; x.beginPath(); x.moveTo(15, 70); x.lineTo(15, 52); x.lineTo(6, 82); x.lineTo(20, 82); x.closePath(); x.fill();   // fins
      x.beginPath(); x.moveTo(49, 70); x.lineTo(49, 52); x.lineTo(58, 82); x.lineTo(44, 82); x.closePath(); x.fill();
      x.fillStyle = '#f1f4fa'; rr(x, 19, 24, 26, 62, 8); x.fill(); x.strokeStyle = '#8c95a8'; x.lineWidth = 2; x.stroke();       // body
      x.fillStyle = '#e04a4a'; x.beginPath(); x.moveTo(19, 30); x.quadraticCurveTo(32, -6, 45, 30); x.closePath(); x.fill(); x.stroke();   // nose cone
      x.fillStyle = '#233b66'; x.beginPath(); x.arc(32, 46, 7.5, 0, PI2); x.fill(); x.strokeStyle = '#9aa3b4'; x.lineWidth = 2; x.stroke();
      x.fillStyle = 'rgba(160,220,255,.7)'; x.beginPath(); x.arc(29.5, 43.5, 2.6, 0, PI2); x.fill();
      x.fillStyle = '#e04a4a'; x.fillRect(19, 66, 26, 4);
      x.fillStyle = '#6a7388'; x.fillRect(26, 86, 12, 4);
    });
    S.flame = sprite(24, 40, res, function (x) {
      var g = x.createLinearGradient(0, 0, 0, 40); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.4, '#ffb43a'); g.addColorStop(1, 'rgba(255,80,40,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(3, 0); x.lineTo(21, 0); x.quadraticCurveTo(14, 18, 12, 40); x.quadraticCurveTo(10, 18, 3, 0); x.closePath(); x.fill();
    });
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
        x.beginPath(); x.ellipse(e[0], e[1], e[2], 2.8, 0, 0, PI2); x.fillStyle = (mars ? ['#f1c9a0', '#d9a27a', '#c08560', '#9a6448'] : ['#b9a7ff', '#9a85f0', '#7d68d8', '#5f4cb8'])[i]; x.fill();
      });
      x.fillStyle = '#fff'; x.beginPath(); x.arc(9, 9, 1.8, 0, PI2); x.arc(15, 9, 1.8, 0, PI2); x.fill();
      x.fillStyle = '#2a1a5e'; x.beginPath(); x.arc(9.5, 9.3, 0.9, 0, PI2); x.arc(15.5, 9.3, 0.9, 0, PI2); x.fill();
    });
    if (mars || city) marsSprites(S, res);
    citySprites(S, res, rockCol, rockDark, rockLight);
    return S;
  }

  // ── Mars Mission goals and the ruins (the goal box is 64 x 96, feet at the bottom) ──
  // goal 'base': the Mars base (a dome with a door). 'beacon': a radio tower with a blinking light (where the strange signal comes from).
  // 'ruins': an old alien stone gate with glowing carvings. Decor: 'pillar', 'broken' (a fallen pillar), 'arch'. A carving: a stone tablet.
  function glyphs(x, cx, y, n, s, col) {      // strange carved shapes: circles, lines and a spiral (they mean nothing yet: to be continued)
    x.strokeStyle = col; x.lineWidth = 1.4;
    for (var i = 0; i < n; i++) {
      var gy = y + i * s * 1.5, k = i % 4;
      x.beginPath();
      if (k === 0) { x.arc(cx, gy, s * 0.45, 0, PI2); x.moveTo(cx, gy - s * 0.45); x.lineTo(cx, gy + s * 0.45); }
      else if (k === 1) { x.moveTo(cx - s * 0.5, gy + s * 0.4); x.lineTo(cx, gy - s * 0.45); x.lineTo(cx + s * 0.5, gy + s * 0.4); x.moveTo(cx - s * 0.25, gy + s * 0.05); x.lineTo(cx + s * 0.25, gy + s * 0.05); }
      else if (k === 2) { for (var a = 0; a < 9; a++) { var rr2 = s * 0.06 * a, an = a * 0.9; if (a) x.lineTo(cx + Math.cos(an) * rr2, gy + Math.sin(an) * rr2); else x.moveTo(cx, gy); } }
      else { x.moveTo(cx - s * 0.5, gy); x.lineTo(cx + s * 0.5, gy); x.moveTo(cx - s * 0.3, gy - s * 0.35); x.lineTo(cx - s * 0.3, gy + s * 0.35); x.moveTo(cx + s * 0.3, gy - s * 0.35); x.lineTo(cx + s * 0.3, gy + s * 0.35); }
      x.stroke();
    }
  }
  function marsSprites(S, res) {
    var stone = '#8a6f63', stoneDark = '#5e4a42', stoneLight = '#b2988a', glow = '#7ff7e0';
    S.base = sprite(64, 96, res, function (x) {
      x.fillStyle = '#c9ccd6'; x.fillRect(4, 84, 56, 12);
      x.fillStyle = '#eef1f7'; x.beginPath(); x.arc(32, 84, 28, Math.PI, 0); x.closePath(); x.fill(); x.strokeStyle = '#9aa3b4'; x.lineWidth = 2; x.stroke();
      x.strokeStyle = '#b9c0cf'; x.lineWidth = 1; for (var i = 1; i < 4; i++) { x.beginPath(); x.arc(32, 84, 28 * i / 4, Math.PI, 0); x.stroke(); }
      x.fillStyle = '#2f6fb3'; rr(x, 24, 66, 16, 20, 3); x.fill(); x.fillStyle = '#ffd25a'; x.fillRect(36, 75, 2, 3);
      x.fillStyle = '#9fd6ff'; x.beginPath(); x.arc(14, 74, 4, 0, PI2); x.arc(50, 74, 4, 0, PI2); x.fill();
      x.fillStyle = '#c9ccd8'; x.fillRect(31, 34, 2, 22); x.fillStyle = '#5ee08a'; x.fillRect(33, 34, 10, 6);
      x.fillStyle = '#2a3550'; x.fillRect(2, 60, 8, 3); x.fillRect(54, 60, 8, 3);
    });
    S.beacon = sprite(64, 96, res, function (x) {
      x.strokeStyle = '#c9ccd8'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(20, 96); x.lineTo(32, 18); x.lineTo(44, 96); x.stroke();
      for (var i = 0; i < 5; i++) { var y = 30 + i * 14, w = 3 + i * 2.2; x.beginPath(); x.moveTo(32 - w, y); x.lineTo(32 + w, y + 10); x.moveTo(32 + w, y); x.lineTo(32 - w, y + 10); x.stroke(); }
      x.fillStyle = '#e8ecf4'; x.beginPath(); x.ellipse(32, 18, 14, 5, -0.2, 0, PI2); x.fill(); x.strokeStyle = '#7d8699'; x.lineWidth = 1; x.stroke();
      x.fillStyle = '#9aa3b4'; x.fillRect(14, 88, 36, 8);
    });
    S.gate = sprite(64, 96, res, function (x) {
      x.fillStyle = stoneDark; x.fillRect(0, 10, 64, 86);
      x.fillStyle = stone; x.fillRect(2, 12, 16, 84); x.fillRect(46, 12, 16, 84); x.fillRect(0, 4, 64, 14);
      x.fillStyle = stoneLight; x.fillRect(0, 4, 64, 3); x.fillRect(2, 18, 3, 78); x.fillRect(46, 18, 3, 78);
      x.fillStyle = '#120a14'; x.beginPath(); x.moveTo(18, 96); x.lineTo(18, 40); x.quadraticCurveTo(32, 20, 46, 40); x.lineTo(46, 96); x.closePath(); x.fill();
      var g = x.createRadialGradient(32, 64, 2, 32, 64, 26); g.addColorStop(0, 'rgba(127,247,224,.55)'); g.addColorStop(1, 'rgba(127,247,224,0)'); x.fillStyle = g; x.fillRect(18, 30, 28, 66);
      glyphs(x, 10, 28, 5, 9, glow); glyphs(x, 54, 34, 5, 9, glow);
      x.strokeStyle = glow; x.lineWidth = 1.4; x.beginPath(); x.arc(32, 11, 4, 0, PI2); x.stroke();
      x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(18, 4, 2, 6); x.fillRect(40, 7, 3, 4);
    });
    S.pillar = sprite(32, 96, res, function (x) {
      x.fillStyle = stone; x.fillRect(6, 8, 20, 88); x.fillStyle = stoneLight; x.fillRect(6, 8, 4, 88);
      x.fillStyle = stoneDark; x.fillRect(2, 0, 28, 9); x.fillRect(2, 88, 28, 8); x.fillRect(20, 8, 6, 88);
      x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(10, 30, 10, 2); x.fillRect(12, 60, 8, 2);
      glyphs(x, 15, 40, 2, 7, 'rgba(127,247,224,.55)');
    });
    S.broken = sprite(64, 32, res, function (x) {
      x.save(); x.translate(32, 22); x.rotate(-0.08);
      x.fillStyle = stone; x.fillRect(-30, -9, 52, 18); x.fillStyle = stoneLight; x.fillRect(-30, -9, 52, 4); x.fillStyle = stoneDark; x.fillRect(22, -11, 8, 22);
      x.restore();
      x.fillStyle = stoneDark; x.beginPath(); x.arc(56, 30, 4, 0, PI2); x.arc(8, 30, 3, 0, PI2); x.fill();
    });
    S.arch = sprite(128, 128, res, function (x) {
      x.fillStyle = stone; x.fillRect(4, 24, 22, 104); x.fillRect(102, 24, 22, 104);
      x.beginPath(); x.moveTo(4, 30); x.quadraticCurveTo(64, -14, 124, 30); x.lineTo(102, 34); x.quadraticCurveTo(64, 6, 26, 34); x.closePath(); x.fill();
      x.fillStyle = stoneLight; x.fillRect(4, 30, 4, 98); x.fillRect(102, 34, 4, 94);
      x.fillStyle = stoneDark; x.fillRect(20, 34, 6, 94); x.fillRect(118, 30, 6, 98);
      glyphs(x, 15, 50, 3, 8, 'rgba(127,247,224,.5)'); glyphs(x, 113, 56, 3, 8, 'rgba(127,247,224,.5)');
    });
    S.tablet = sprite(32, 40, res, function (x) {
      x.fillStyle = stoneDark; rr(x, 3, 2, 26, 38, 6); x.fill();
      x.fillStyle = stone; rr(x, 4, 3, 24, 34, 5); x.fill();
      x.fillStyle = stoneLight; x.fillRect(6, 5, 20, 2);
      glyphs(x, 16, 13, 3, 7, glow);
    });
  }

  // ── the Lost City (Mars Mission 2): squares a tool changes, the charging pad, the tools, and the way out ──
  function citySprites(S, res, rockCol, rockDark, rockLight) {
    S.crack = sprite(TILE, TILE, res, function (x) {          // cracked rock: the Rock Drill breaks it
      x.fillStyle = '#6b5a4a'; x.fillRect(0, 0, TILE, TILE);
      x.fillStyle = '#8c7760'; x.fillRect(2, 2, 12, 12); x.fillRect(17, 4, 12, 10); x.fillRect(4, 17, 10, 12); x.fillRect(17, 17, 13, 12);
      x.strokeStyle = '#1c140e'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(4, 2); x.lineTo(12, 12); x.lineTo(9, 20); x.lineTo(16, 30); x.moveTo(12, 12); x.lineTo(26, 9); x.moveTo(9, 20); x.lineTo(24, 24); x.lineTo(30, 18); x.stroke();
      x.fillStyle = '#ffb03a'; x.fillRect(13, 11, 2, 2); x.fillRect(23, 23, 2, 2);
    });
    S.brokenBridge = sprite(TILE, TILE, res, function (x) {   // a broken bridge: gaps you fall through (the Welder joins it)
      x.fillStyle = '#566173'; x.fillRect(0, 2, 9, 8); x.fillRect(22, 2, 10, 8);
      x.fillStyle = '#8f9bb0'; x.fillRect(0, 2, 9, 2); x.fillRect(22, 2, 10, 2);
      x.strokeStyle = '#ff8a3a'; x.lineWidth = 1.2; x.setLineDash([2, 2]); x.beginPath(); x.moveTo(9, 6); x.lineTo(22, 6); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#566173'; x.beginPath(); x.moveTo(9, 10); x.lineTo(12, 16); x.lineTo(7, 14); x.closePath(); x.fill();
    });
    S.ice = sprite(TILE, TILE, res, function (x) {            // a block of ice: the Heat Beam melts it
      x.fillStyle = '#9fdcff'; x.fillRect(0, 0, TILE, TILE);
      x.fillStyle = '#c9eeff'; x.fillRect(0, 0, TILE, 4); x.fillRect(0, 0, 4, TILE);
      x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.moveTo(6, 22); x.lineTo(14, 8); x.lineTo(17, 9); x.lineTo(9, 23); x.closePath(); x.fill();
      x.fillStyle = 'rgba(40,110,170,.35)'; x.fillRect(18, 18, 10, 10);
      x.strokeStyle = 'rgba(30,90,150,.6)'; x.lineWidth = 1; x.strokeRect(0.5, 0.5, TILE - 1, TILE - 1);
    });
    S.bent = sprite(TILE, TILE, res, function (x) {           // a bent metal gate: the Shaper bends it open
      x.fillStyle = '#2a2f3a'; x.fillRect(0, 0, TILE, TILE);
      x.strokeStyle = '#a6b0c0'; x.lineWidth = 4; x.lineCap = 'round';
      x.beginPath(); x.moveTo(7, 0); x.quadraticCurveTo(13, 16, 6, TILE); x.moveTo(16, 0); x.quadraticCurveTo(10, 16, 17, TILE); x.moveTo(25, 0); x.quadraticCurveTo(30, 18, 24, TILE); x.stroke();
      x.strokeStyle = '#6c7586'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 15); x.lineTo(TILE, 17); x.stroke();
      x.fillStyle = '#ffd25a'; x.fillRect(14, 14, 4, 4);
    });
    function chargePad(on) {
      return sprite(TILE, TILE, res, function (x) {
        x.fillStyle = '#2b3546'; rr(x, 1, TILE - 8, TILE - 2, 8, 2); x.fill();
        x.fillStyle = on ? '#5ee08a' : '#3b8f9a'; x.fillRect(4, TILE - 6, TILE - 8, 3);
        var g = x.createLinearGradient(0, 0, 0, TILE - 8); g.addColorStop(0, 'rgba(127,247,224,0)'); g.addColorStop(1, on ? 'rgba(94,224,138,.55)' : 'rgba(127,247,224,.4)');
        x.fillStyle = g; x.fillRect(5, 4, TILE - 10, TILE - 12);
        x.fillStyle = on ? '#eafff1' : '#bff7ee'; x.beginPath(); x.moveTo(18, 6); x.lineTo(11, 17); x.lineTo(16, 17); x.lineTo(13, 24); x.lineTo(21, 13); x.lineTo(16, 13); x.closePath(); x.fill();
      });
    }
    S.pad0 = chargePad(false); S.pad1 = chargePad(true);
    S.portal = sprite(64, 96, res, function (x) {             // the way out: a round door full of light
      x.fillStyle = rockDark; x.fillRect(0, 8, 64, 88); x.fillStyle = rockCol; x.fillRect(3, 10, 58, 86);
      x.fillStyle = '#0a0e18'; x.beginPath(); x.arc(32, 54, 24, 0, PI2); x.fill();
      var g = x.createRadialGradient(32, 54, 2, 32, 54, 24); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.35, 'rgba(127,247,224,.8)'); g.addColorStop(1, 'rgba(60,120,200,.1)');
      x.fillStyle = g; x.beginPath(); x.arc(32, 54, 22, 0, PI2); x.fill();
      x.strokeStyle = '#7ff7e0'; x.lineWidth = 2; x.beginPath(); x.arc(32, 54, 26, 0, PI2); x.stroke();
      glyphs(x, 8, 22, 4, 7, 'rgba(127,247,224,.7)'); glyphs(x, 56, 22, 4, 7, 'rgba(127,247,224,.7)');
      x.fillStyle = rockLight; x.fillRect(0, 8, 64, 3);
    });
    // the five tools: each one a picture of what it does
    var T5 = {};
    T5.jets = function (x) {                                  // boots with small rocket jets
      x.fillStyle = '#e0e6f0'; rr(x, 6, 6, 9, 14, 2); x.fill(); rr(x, 17, 6, 9, 14, 2); x.fill();
      x.fillStyle = '#3a8fe8'; x.fillRect(4, 18, 12, 5); x.fillRect(16, 18, 12, 5);
      x.fillStyle = '#ffb43a'; x.beginPath(); x.moveTo(6, 23); x.lineTo(10, 30); x.lineTo(14, 23); x.moveTo(18, 23); x.lineTo(22, 30); x.lineTo(26, 23); x.fill();
    };
    T5.drill = function (x) {                                 // a drill with a pointed bit
      x.fillStyle = '#f2a81f'; rr(x, 3, 11, 14, 10, 3); x.fill(); x.fillStyle = '#7a5410'; x.fillRect(6, 20, 6, 8);
      x.fillStyle = '#c9ccd6'; x.beginPath(); x.moveTo(17, 12); x.lineTo(30, 16); x.lineTo(17, 20); x.closePath(); x.fill();
      x.strokeStyle = '#6c7586'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(20, 13); x.lineTo(22, 19); x.moveTo(24, 14); x.lineTo(26, 18); x.stroke();
    };
    T5.welder = function (x) {                                // a welding torch with a bright spark
      x.fillStyle = '#5b6374'; rr(x, 3, 16, 16, 6, 2); x.fill(); x.fillStyle = '#d7263d'; x.fillRect(6, 22, 5, 7);
      x.fillStyle = '#c9ccd6'; x.fillRect(19, 17, 6, 4);
      x.fillStyle = '#fff6b0'; x.beginPath(); x.arc(27, 19, 3, 0, PI2); x.fill();
      x.strokeStyle = '#ffd25a'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(27, 12); x.lineTo(27, 15); x.moveTo(31, 15); x.lineTo(29, 17); x.moveTo(31, 23); x.lineTo(29, 21); x.stroke();
    };
    T5.heat = function (x) {                                  // a heat lamp with a red-hot beam
      x.fillStyle = '#5b6374'; x.beginPath(); x.moveTo(3, 10); x.lineTo(14, 13); x.lineTo(14, 21); x.lineTo(3, 24); x.closePath(); x.fill();
      x.fillStyle = '#ff6a3a'; x.beginPath(); x.moveTo(14, 13); x.lineTo(30, 9); x.lineTo(30, 25); x.lineTo(14, 21); x.closePath(); x.globalAlpha = 0.7; x.fill(); x.globalAlpha = 1;
      x.fillStyle = '#ffd25a'; x.fillRect(13, 14, 3, 6);
    };
    T5.shaper = function (x) {                                // a press that bends metal
      x.fillStyle = '#6c7586'; x.fillRect(5, 4, 22, 5); x.fillRect(5, 4, 4, 24); x.fillRect(5, 24, 22, 4);
      x.fillStyle = '#a64bd6'; x.fillRect(12, 9, 12, 6);
      x.strokeStyle = '#e0e6f0'; x.lineWidth = 3; x.beginPath(); x.moveTo(12, 22); x.quadraticCurveTo(18, 15, 25, 22); x.stroke();
    };
    S.tools = {};
    Object.keys(T5).forEach(function (k) { S.tools[k] = sprite(TILE, TILE, res, T5[k]); });
    S.toolGlow = sprite(64, 64, res, function (x) {
      var g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,170,.9)'); g.addColorStop(0.45, 'rgba(255,210,90,.35)'); g.addColorStop(1, 'rgba(255,210,90,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    });
    S.booster = sprite(TILE, TILE, res, function (x) {        // the Booster Pack: a back pack with two small rockets
      x.fillStyle = '#5b6374'; rr(x, 6, 3, 20, 20, 4); x.fill();
      x.fillStyle = '#ff8a2a'; rr(x, 9, 6, 14, 8, 2); x.fill();
      x.fillStyle = '#e0e6f0'; rr(x, 4, 9, 6, 15, 2); x.fill(); rr(x, 22, 9, 6, 15, 2); x.fill();
      x.fillStyle = '#3a8fe8'; x.fillRect(4, 22, 6, 3); x.fillRect(22, 22, 6, 3);
      x.fillStyle = '#ffd25a'; x.beginPath(); x.moveTo(5, 25); x.lineTo(7, 31); x.lineTo(9, 25); x.moveTo(23, 25); x.lineTo(25, 31); x.lineTo(27, 25); x.fill();
    });
    S.pedestal = sprite(TILE, 12, res, function (x) { x.fillStyle = rockLight; x.fillRect(4, 0, TILE - 8, 4); x.fillStyle = rockCol; x.fillRect(7, 4, TILE - 14, 8); });
  }
  function toolIcons(res) { var S = {}; citySprites(S, res || 2, '#3f4c60', '#2b3546', '#62748c'); return S.tools; }   // the tool pictures, for the page (the map and the tool list)

  // ── the astronaut: a few frames, painted once ──
  // frame names: stand, run0..run3, jump, fall. 34 x 40 logical pixels, feet at the bottom, facing right.
  var FW = 34, FH = 40;
  var COVERS = {};                                   // head coverings, by id (see the note at the top): none yet (hijabs are part of the head picture)
  function suitFrame(res, name, head, suit, cover) {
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
      if (cover && COVERS[cover]) COVERS[cover](x, hx + 1, hy + 0.5, 10.4);       // the hook for a head covering: it sits inside the visor, over the head
      x.restore();
      x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.6; x.beginPath(); x.arc(hx + 1, hy + 0.5, 8.6, Math.PI * 1.1, Math.PI * 1.45); x.stroke();     // glass shine
      x.fillStyle = 'rgba(160,210,255,.14)'; x.beginPath(); x.arc(hx + 1, hy + 0.5, 10.4, 0, PI2); x.fill();
      x.fillStyle = '#d6dbe8'; rr(x, 10, 24, 14, 3.4, 1.7); x.fill(); x.strokeStyle = '#8c95a8'; x.lineWidth = 0.8; x.stroke();                                       // neck ring
    });
  }

  // ── far backgrounds, painted once ──
  function makeBackdrop(theme) {
    var B = {}, mars = theme === 'mars';
    if (theme === 'city') return cityBackdrop();
    B.sky = sprite(VW, VH, 1, function (x) {
      var g = x.createLinearGradient(0, 0, 0, VH);
      if (mars) { g.addColorStop(0, '#2a1220'); g.addColorStop(0.55, '#7a3a2e'); g.addColorStop(1, '#c98450'); }   // a dusty butterscotch sky
      else { g.addColorStop(0, '#05030f'); g.addColorStop(0.6, '#10163a'); g.addColorStop(1, '#1d2a55'); }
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
    B.far = stars(mars ? 30 : 110, 12345, false); B.near = stars(mars ? 8 : 46, 777, true);
    // on Mars: a small pale Sun and Phobos (the bigger of Mars's two small moons) instead of the Earth
    B.sun = sprite(120, 120, 2, function (x) {
      var g = x.createRadialGradient(60, 60, 4, 60, 60, 40); g.addColorStop(0, 'rgba(255,250,235,1)'); g.addColorStop(0.3, 'rgba(255,236,200,.8)'); g.addColorStop(1, 'rgba(255,220,180,0)');
      x.fillStyle = g; x.fillRect(0, 0, 120, 120);
      x.fillStyle = '#b8a493'; x.beginPath(); x.ellipse(98, 22, 7, 5, 0.4, 0, PI2); x.fill(); x.fillStyle = '#8a7666'; x.beginPath(); x.arc(100, 23, 1.6, 0, PI2); x.fill();
    });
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
      x.fillStyle = mars ? '#8a4a34' : '#2a2d4d'; x.beginPath(); x.moveTo(0, 200); x.lineTo(0, 120);
      var s = 99; function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
      for (var px = 0; px <= 1024; px += 64) x.lineTo(px, 70 + rnd() * 80 - (px % 256 === 0 ? 30 : 0));
      x.lineTo(1024, 120); x.lineTo(1024, 200); x.closePath(); x.fill();
      x.fillStyle = mars ? '#6e3526' : '#353965'; x.beginPath(); x.moveTo(0, 200); x.lineTo(0, 150);
      for (var qx = 0; qx <= 1024; qx += 48) x.lineTo(qx, 120 + rnd() * 50);
      x.lineTo(1024, 150); x.lineTo(1024, 200); x.closePath(); x.fill();
    });
    B.vig = sprite(VW, VH, 1, function (x) {
      var g = x.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VW * 0.62); g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(1, 'rgba(255,40,60,.5)');
      x.fillStyle = g; x.fillRect(0, 0, VW, VH);
    });
    return B;
  }

  // the Lost City is under the ground: a dark cave, far towers with glowing windows, and closer pillars (they move slower than you: depth)
  function cityBackdrop() {
    var B = {};
    B.sky = sprite(VW, VH, 1, function (x) {
      var g = x.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#05070d'); g.addColorStop(0.6, '#0d1422'); g.addColorStop(1, '#152034');
      x.fillStyle = g; x.fillRect(0, 0, VW, VH);
    });
    B.far = sprite(1024, 400, 1, function (x) {
      var s = 4242; function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
      for (var px = 0; px < 1024;) {
        var w = 30 + rnd() * 50, h = 120 + rnd() * 230;
        x.fillStyle = '#1a2436'; x.fillRect(px, 400 - h, w, h);
        if (rnd() < 0.5) { x.beginPath(); x.moveTo(px, 400 - h); x.lineTo(px + w / 2, 400 - h - 24); x.lineTo(px + w, 400 - h); x.fill(); }
        x.fillStyle = 'rgba(127,247,224,.35)';
        for (var wy = 400 - h + 14; wy < 390; wy += 22) for (var wx = px + 6; wx < px + w - 8; wx += 12) if (rnd() < 0.3) x.fillRect(wx, wy, 4, 6);
        px += w + 6 + rnd() * 20;
      }
    });
    B.near = sprite(1024, 400, 1, function (x) {
      for (var px = 40; px < 1024; px += 256) {
        x.fillStyle = '#121a28'; x.fillRect(px, 0, 34, 400); x.fillRect(px - 8, 0, 50, 18);
        x.fillStyle = 'rgba(127,247,224,.18)'; x.fillRect(px + 15, 40, 4, 320);
      }
    });
    B.vig = sprite(VW, VH, 1, function (x) {
      var g = x.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VW * 0.62); g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(1, 'rgba(255,40,60,.5)');
      x.fillStyle = g; x.fillRect(0, 0, VW, VH);
    });
    B.city = true;
    return B;
  }

  function create(canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d', { alpha: false });
    var R = { reduced: !!opts.reduced, scale: 1, res: 2 };
    var theme = 'moon', tiles = null, backdrop = null, frames = null, avatar = { head: null, pet: null, suit: '#3a8fe8', cover: null }, petSprite = null;
    var shakeT = 0, flashT = 0;
    // particles: a fixed pool, nothing is created while playing
    var P = [], PN = 48, pi = 0;
    for (var i = 0; i < PN; i++) P.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, col: '#fff', size: 2, g: 200 });
    var colors = { smoke: '#d9dbe8', flame: '#ffb43a', dust: '#c9c5d6', marsdust: '#d9a27a', rock: '#9ee7ff', oxygen: '#7fd0ff', stomp: '#ffd25a', spark: '#ffe27a', hurt: '#ff6b6b' };

    function ensure() {
      var want = R.scale * (R.dpr || 1) >= 2.6 ? 3 : 2;
      if (!tiles || R.res !== want || tiles.theme !== theme) { R.res = want; tiles = makeTiles(want, theme); tiles.theme = theme; frames = null; }
      if (!backdrop || backdrop.theme !== theme) { backdrop = makeBackdrop(theme); backdrop.theme = theme; }
      if (!frames) buildFrames();
    }
    function buildFrames() {
      frames = {};
      ['stand', 'run0', 'run1', 'run2', 'run3', 'jump', 'fall'].forEach(function (n) { frames[n] = suitFrame(R.res, n, avatar.head, avatar.suit, avatar.cover); });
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
    R.setAvatar = function (a) { avatar = { head: a.head || null, pet: a.pet || null, suit: a.suit || '#3a8fe8', cover: a.cover || null }; frames = null; if (tiles) buildFrames(); };
    R.setLevel = function (sim) { var t = sim && sim.level && sim.level.theme; theme = t === 'mars' || t === 'city' ? t : 'moon'; ensure(); };
    R.burst = function (x, y, kind, n) {
      var col = (kind === 'dust' && theme === 'mars' ? colors.marsdust : colors[kind]) || '#fff';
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
      var dt = Math.min(0.1, Math.max(0, clock - lastT)); lastT = clock; R.clock = clock;
      var k = canvas.width / VW;
      var sx = 0, sy = 0;
      if (shakeT > 0) { shakeT -= dt; sx = (Math.random() - 0.5) * 6; sy = (Math.random() - 0.5) * 6; }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      var cx = Math.round(cam.x * R.scale * R.dpr) / (R.scale * R.dpr), cy = Math.round(cam.y * R.scale * R.dpr) / (R.scale * R.dpr);   // snap to device pixels: no shimmer
      cx += sx; cy += sy;
      // sky and far things (slower when motion is reduced)
      var pm = R.reduced ? 0.5 : 1;
      ctx.drawImage(backdrop.sky, 0, 0);
      if (backdrop.city) {
        var f1 = -((cx * 0.15 * pm) % 1024), f2 = -((cx * 0.35 * pm) % 1024), fy = -100 - (cy * 0.08 * pm) % 120, ny = -40 - (cy * 0.2 * pm) % 100;
        ctx.drawImage(backdrop.far, f1, fy); ctx.drawImage(backdrop.far, f1 + 1024, fy);
        ctx.drawImage(backdrop.near, f2, ny); ctx.drawImage(backdrop.near, f2 + 1024, ny);
      } else {
      var o1 = -((cx * 0.04 * pm) % (VW * 2)), o2 = -((cx * 0.1 * pm) % (VW * 2));
      ctx.drawImage(backdrop.far, o1, 0); ctx.drawImage(backdrop.far, o1 + VW * 2, 0);
      ctx.drawImage(backdrop.near, o2, 0); ctx.drawImage(backdrop.near, o2 + VW * 2, 0);
      ctx.drawImage(theme === 'mars' ? backdrop.sun : backdrop.earth, VW * 0.7 - cx * 0.015 * pm, 24 - cy * 0.02 * pm, 120, 120);
      var hy = sim.hpx - 3 * TILE - 190 - cy * 0.6, ho = -((cx * 0.28 * pm) % 1024);
      ctx.drawImage(backdrop.hills, ho, hy); ctx.drawImage(backdrop.hills, ho + 1024, hy); ctx.drawImage(backdrop.hills, ho + 2048, hy);
      }
      ctx.translate(-cx, -cy);

      // Mars ruins (decor) and the carvings, behind the tiles; x is the left column, y the row the thing stands on (its bottom)
      var dec = sim.level.decor, di;
      if (dec && (theme === 'mars' || theme === 'city')) for (di = 0; di < dec.length; di++) {
        var dd = dec[di], dimg = tiles[dd.type];
        if (!dimg || dd.x * TILE > cx + VW + 140 || dd.x * TILE + dimg.lw < cx - 20) continue;
        ctx.drawImage(dimg, dd.x * TILE, (dd.y + 1) * TILE - dimg.lh, dimg.lw, dimg.lh);
      }
      if (sim.carvings) for (di = 0; di < sim.carvings.length; di++) {
        var cv = sim.carvings[di];
        if (!tiles.tablet) break;
        ctx.drawImage(tiles.tablet, cv.c * TILE, (cv.r + 1) * TILE - 40, 32, 40);
        if (!cv.seen) { ctx.globalAlpha = 0.25 + 0.5 * (R.reduced ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 3)); ctx.drawImage(tiles.crateGlow, cv.c * TILE - 8, (cv.r + 1) * TILE - 52, 48, 48); ctx.globalAlpha = 1; }
      }
      // tiles (only the ones on screen)
      var c0 = Math.max(0, Math.floor(cx / TILE)), c1 = Math.min(sim.w - 1, Math.floor((cx + VW) / TILE)), r0 = Math.max(0, Math.floor(cy / TILE)), r1 = Math.min(sim.h - 1, Math.floor((cy + VH) / TILE));
      var r, c, kd, img, pulse = R.reduced ? 0.4 : 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(clock * 2.6));
      for (r = r0; r <= r1; r++) for (c = c0; c <= c1; c++) {
        kd = sim.grid[r * sim.w + c];
        if (kd === T.AIR || kd === T.FLAG) continue;
        if (kd === T.SOLID) img = (r > 0 && sim.grid[(r - 1) * sim.w + c] === T.SOLID ? tiles['g' + (hash(c, r) % 3)] : tiles['t' + (hash(c, r) % 3)]);
        else if (kd === T.ONEWAY) img = tiles.oneway;
        else if (kd === T.HAZARD) img = tiles.hazard;
        else if (kd === T.CRATE) { ctx.drawImage(tiles.crate, c * TILE, r * TILE, TILE, TILE); ctx.globalAlpha = pulse; ctx.drawImage(tiles.crateGlow, c * TILE - 8, r * TILE - 8, 48, 48); ctx.globalAlpha = 1; continue; }
        else if (kd === T.USED) img = tiles.used;
        else if (kd === T.SPRING) img = tiles.spring;
        else if (kd === T.DUST) img = tiles.dust;
        else if (kd === T.DOOR) { ctx.globalAlpha = 0.65 + 0.35 * pulse; ctx.drawImage(tiles.door, c * TILE, r * TILE, TILE, TILE); ctx.globalAlpha = 1; continue; }
        else if (kd === T.PADM || kd === T.PADA || kd === T.PADE) {
          ctx.globalAlpha = 0.35 + 0.65 * pulse; ctx.drawImage(kd === T.PADM ? tiles.beamM : kd === T.PADA ? tiles.beamA : tiles.beamE, c * TILE, (r - 1) * TILE - 8, TILE, 72); ctx.globalAlpha = 1;
          img = kd === T.PADM ? tiles.padM : kd === T.PADA ? tiles.padA : tiles.padE;
        }
        else if (kd === T.PLATEM || kd === T.PLATEE) {
          var pon = 0; for (var qi = 0; qi < sim.plates.length; qi++) if (sim.plates[qi].c === c && sim.plates[qi].r === r && sim.plates[qi].on) pon = 1;
          img = tiles.plate[(kd === T.PLATEE ? 2 : 0) + pon];
        }
        else if (kd === T.BIN) img = tiles.bin;
        else if (kd === T.CONSOLE) img = tiles.console;
        else if (kd === T.CRACK) img = tiles.crack;
        else if (kd === T.BROKEN) img = tiles.brokenBridge;
        else if (kd === T.ICE) img = tiles.ice;
        else if (kd === T.BENT) img = tiles.bent;
        else continue;
        ctx.drawImage(img, c * TILE, r * TILE, TILE, TILE);
      }
      var padLook = !!sim.level.chargePads;
      for (var fi = 0; fi < sim.flags.length; fi++) { var f = sim.flags[fi]; ctx.drawImage(padLook ? (f.on ? tiles.pad1 : tiles.pad0) : (f.on ? tiles.flag1 : tiles.flag0), f.c * TILE, f.r * TILE, TILE, TILE); }
      // the Lost City's tools, waiting on a stone stand with a golden glow
      if (sim.toolItems) for (var ti = 0; ti < sim.toolItems.length; ti++) {
        var tl = sim.toolItems[ti];
        if (tl.taken || (sim.tools && sim.tools[tl.tool])) continue;
        ctx.drawImage(tiles.pedestal, tl.x - 16, tl.y + 4, TILE, 12);
        ctx.globalAlpha = 0.5 + 0.5 * pulse; ctx.drawImage(tiles.toolGlow, tl.x - 32, tl.y - 40, 64, 64); ctx.globalAlpha = 1;
        ctx.drawImage(tiles.tools[tl.tool], tl.x - 16, tl.y - 24 + (R.reduced ? 0 : Math.sin(clock * 2.5) * 2), TILE, TILE);
      }
      for (var mi = 0; mi < sim.movers.length; mi++) { var m = sim.movers[mi], n = Math.round(m.w / TILE); for (var q = 0; q < n; q++) ctx.drawImage(tiles.oneway, m.x + q * TILE, m.y - 2, TILE, TILE); }
      // seesaws: a plank that tips about its middle, on a post, with a marker at the balance point
      for (var si = 0; si < sim.seesaws.length; si++) {
        var ss = sim.seesaws[si], ang = Math.atan2(ss.tilt * sim.phys.SEESAW_DROP, ss.half);
        ctx.fillStyle = '#4a5270'; ctx.beginPath(); ctx.moveTo(ss.cx - 9, ss.y + 7); ctx.lineTo(ss.cx + 9, ss.y + 7); ctx.lineTo(ss.cx + 22, sim.hpx); ctx.lineTo(ss.cx - 22, sim.hpx); ctx.closePath(); ctx.fill();
        ctx.save(); ctx.translate(ss.cx, ss.y); ctx.rotate(ang);
        ctx.fillStyle = '#7fb0e0'; ctx.fillRect(-ss.half, 0, ss.w, 4); ctx.fillStyle = '#4b6a8f'; ctx.fillRect(-ss.half, 4, ss.w, 5);
        ctx.fillStyle = '#ffd25a'; ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(-6, -8); ctx.lineTo(6, -8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#2c4260'; ctx.fillRect(-ss.half, 0, 3, 9); ctx.fillRect(ss.half - 3, 0, 3, 9);
        ctx.restore();
      }
      if (sim.goalRect) {
        if (sim.launchLevel) {
          var lt = sim.mode === 'launch' || sim.mode === 'done' ? sim.launchT : 0, ry = sim.goalRect.y - 0.5 * 190 * lt * lt;
          if (lt > 0 && ry > -140) { ctx.globalAlpha = R.reduced ? 0.9 : 0.75 + 0.25 * Math.sin(clock * 40); ctx.drawImage(tiles.flame, sim.goalRect.x + 20, ry + 84, 24, 40 + Math.min(30, lt * 20)); ctx.globalAlpha = 1; }
          if (ry > -140) ctx.drawImage(tiles.rocket, sim.goalRect.x, ry, 64, 96);
          if (lt > 0 && lt < 2.4 && ((clock * 30) | 0) % 2 === 0) R.burst(sim.goalRect.x + 32 + (Math.random() - 0.5) * 20, sim.goalRect.y + 92, 'smoke', 2);
        } else {
          var gk = sim.level.goal, gimg = (gk && tiles[gk === 'ruins' ? 'gate' : gk]) || tiles.lander;   // goal 'portal': the Lost City's way out
          ctx.drawImage(gimg, sim.goalRect.x, sim.goalRect.y, 64, 96);
          if (gk === 'beacon' && (R.reduced || Math.floor(clock * 2) % 2 === 0)) { ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(sim.goalRect.x + 32, sim.goalRect.y + 12, 3.5, 0, PI2); ctx.fill(); }
        }
      }
      // the sample case lying on the ground
      if (sim.sample && sim.sample.state === 'ground') { ctx.drawImage(tiles.sample, sim.sample.x - 11, sim.sample.y - 9 + (R.reduced ? 0 : Math.sin(clock * 3) * 0.8), 22, 18); }
      if (sim.sample && sim.sample.state === 'bin' && sim.bins.length) { ctx.drawImage(tiles.sample, sim.bins[0].c * TILE + 5, sim.bins[0].r * TILE + 2, 22, 18); }

      // things to collect
      var bob = R.reduced ? 0 : Math.sin(clock * 3.2) * 2, i, it;
      for (i = 0; i < sim.rocks.length; i++) {
        it = sim.rocks[i];
        if (it.taken || it.x < cx - 20 || it.x > cx + VW + 20) continue;
        ctx.drawImage(tiles.rock, it.x - 10, it.y - 10 + bob * (i % 2 ? 1 : -1), 20, 20);
      }
      for (i = 0; i < sim.cargo.length; i++) {
        it = sim.cargo[i];
        if (it.taken || it.x < cx - 20 || it.x > cx + VW + 20) continue;
        ctx.drawImage(tiles.cargo, it.x - 11, it.y - 11 + bob, 22, 22);
      }
      for (i = 0; i < sim.canisters.length; i++) {
        it = sim.canisters[i];
        if (it.taken || it.x < cx - 20 || it.x > cx + VW + 20) continue;
        ctx.drawImage(tiles.canister, it.x - 10, it.y - 13 + bob, 20, 26);
      }
      // Booster Packs (the Lost City): always there, glowing, so you can come back to fill up
      if (sim.boosters && tiles.booster) for (i = 0; i < sim.boosters.length; i++) {
        it = sim.boosters[i];
        if (it.x < cx - 40 || it.x > cx + VW + 40) continue;
        ctx.drawImage(tiles.pedestal, it.x - 16, it.y + 4, TILE, 12);
        ctx.globalAlpha = 0.35 + 0.35 * pulse; ctx.drawImage(tiles.toolGlow, it.x - 28, it.y - 34, 56, 56); ctx.globalAlpha = 1;
        ctx.drawImage(tiles.booster, it.x - 16, it.y - 22 + bob, TILE, TILE);
      }
      // the Star Vault's stars (the Keeper bonus level): three gold stars; together they make the Star Sword
      if (sim.stars) for (i = 0; i < sim.stars.length; i++) {
        it = sim.stars[i];
        if (it.taken || it.x < cx - 40 || it.x > cx + VW + 40) continue;
        ctx.globalAlpha = 0.3 + 0.4 * pulse; ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(it.x, it.y + bob, 20, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        starPath(it.x, it.y + bob, 13, 6, R.reduced ? 0 : clock * 0.8); ctx.fillStyle = '#facc15'; ctx.fill(); ctx.strokeStyle = '#a16207'; ctx.lineWidth = 2; ctx.stroke();
      }
      // enemies
      for (i = 0; i < sim.enemies.length; i++) {
        var e = sim.enemies[i];
        if (e.x < cx - 40 || e.x > cx + VW + 40) continue;
        if (e.type === 'bot') {
          if (e.alive) { ctx.save(); if (e.dir > 0) { ctx.translate(e.x + e.w, e.y); ctx.scale(-1, 1); } else ctx.translate(e.x, e.y); ctx.drawImage(tiles.bot[Math.floor(clock * 6) % 2], 0, 0, 24, 20); ctx.restore(); }
          else if (e.deadT > 0) ctx.drawImage(tiles.botFlat, e.x, e.y + 12, 24, 8);
        } else if (e.type === 'roller') {
          if (e.alive) { ctx.save(); ctx.translate(e.x + 12, e.y + 12); ctx.rotate(e.spin); ctx.drawImage(tiles.roller, -12, -12, 24, 24); ctx.restore(); }
          else if (e.deadT > 0) ctx.drawImage(tiles.botFlat, e.x, e.y + 16, 24, 8);
        } else if (e.alive) {
          ctx.save(); ctx.translate(e.x + 12, e.y + 12); if (!R.reduced) ctx.rotate(Math.sin(clock * 5) * 0.12); ctx.drawImage(tiles.devil, -12, -12, 24, 24); ctx.restore();
        }
      }
      // guardians (the Lost City): big stone robots; a switched-off one lies tipped over, its eye dark
      for (i = 0; i < sim.guardians.length; i++) {
        var gd = sim.guardians[i];
        if (gd.x < cx - 80 || gd.x > cx + VW + 80) continue;
        drawGuardian(gd);
      }
      if (sim.boss) drawKeeper(sim.boss, sim);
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
      if (sim.rover && !sim.inRover) drawRover(sim.rover.x, sim.rover.y, sim.phys.ROVER_W, sim.phys.ROVER_H, sim.rover.facing, sim.rover.spin, false);
      if (sim.inRover) { if (show) drawRover(p.x, p.y, p.w, p.h, p.facing, sim.rover.spin, true); }
      else if (show) {
        var fn = !p.onGround ? (p.vy < 0 ? 'jump' : 'fall') : (Math.abs(p.vx) > 12 ? 'run' + (Math.floor(R.stride || 0) % 4) : 'stand');
        var fr = frames[fn], bobY = (p.onGround && fn === 'stand' && !R.reduced) ? Math.sin(clock * 2.4) * 0.6 : 0;
        ctx.save(); ctx.translate(p.x + p.w / 2, p.y + p.h + bobY);
        if (p.facing < 0) ctx.scale(-1, 1);
        if (p.boosting) {                              // the Booster Pack firing: two flames from the back
          ctx.globalAlpha = R.reduced ? 0.9 : 0.7 + 0.3 * Math.sin(clock * 40);
          ctx.drawImage(tiles.flame, -15, -12, 13, 26 + (R.reduced ? 0 : Math.sin(clock * 31) * 4)); ctx.drawImage(tiles.flame, -4, -12, 13, 26 + (R.reduced ? 0 : Math.cos(clock * 29) * 4));
          ctx.globalAlpha = 1;
        }
        ctx.drawImage(fr, -FW / 2, -FH, FW, FH);
        ctx.restore();
        if (sim.tools && sim.tools.sword) drawSword(p, sim.swing / sim.phys.SWORD_TIME);
        if (sim.carrying) ctx.drawImage(tiles.sample, p.x + p.w / 2 - 11, p.y - 22 + (R.reduced ? 0 : Math.sin(R.stride * 2) * 0.6), 22, 18);   // the heavy case, held over the head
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
      // a Mars dust storm: the air turns brown and thick, and dust streaks blow past
      if (sim.storm > 0) {
        var sk = sim.storm, wdir = sim.level.storm && sim.level.storm.wind < 0 ? -1 : 1;
        ctx.globalAlpha = 0.42 * sk; ctx.fillStyle = '#8a4a26'; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(240,190,140,' + (0.55 * sk).toFixed(3) + ')'; ctx.lineWidth = 1.2; ctx.beginPath();
        for (var di2 = 0; di2 < 40; di2++) {
          var spd = 260 + (di2 * 37) % 180, sy2 = (di2 * 53.7) % VH, len = 10 + (di2 * 13) % 22;
          var sx2 = ((di2 * 97.3 + (R.reduced ? 0 : clock * spd) * wdir) % (VW + 60) + VW + 60) % (VW + 60) - 30;
          ctx.moveTo(sx2, sy2); ctx.lineTo(sx2 - len * wdir, sy2 + 1.5);
        }
        ctx.stroke();
      }
      if (sim.boss && sim.boss.state !== 'sleep') drawKeeperBar(sim.boss);
      if (flashT > 0) { flashT -= dt; ctx.globalAlpha = Math.min(0.5, flashT * 2); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1; }
    };
    function starPath(x, y, ro, ri, a) {
      ctx.beginPath();
      for (var k2 = 0; k2 < 10; k2++) { var rr = k2 % 2 ? ri : ro, an = a - Math.PI / 2 + k2 * Math.PI / 5; ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
      ctx.closePath();
    }
    // The Star Sword, in the astronaut's hand. sw: 1 just swung .. 0 resting. A swing sweeps it down in front, with a gold arc.
    function drawSword(p, sw) {
      var dir = p.facing < 0 ? -1 : 1, hx = p.x + p.w / 2 + dir * 8, hy = p.y + p.h - 14;
      var ang = sw > 0 ? (-1.9 + (1 - sw) * 2.6) : -0.9;      // up and back, then down in front
      ctx.save(); ctx.translate(hx, hy); ctx.scale(dir, 1); ctx.rotate(ang);
      ctx.fillStyle = '#e5e7eb'; ctx.fillRect(4, -2.5, 24, 5);                 // blade
      ctx.fillStyle = '#fde047'; ctx.fillRect(4, -1, 24, 2);
      ctx.beginPath(); ctx.moveTo(28, -2.5); ctx.lineTo(34, 0); ctx.lineTo(28, 2.5); ctx.fillStyle = '#e5e7eb'; ctx.fill();
      ctx.fillStyle = '#a16207'; ctx.fillRect(1, -6, 4, 12); ctx.fillStyle = '#7c2d12'; ctx.fillRect(-5, -2, 7, 4);   // guard and grip
      starPath(-6, 0, 4, 2, 0); ctx.fillStyle = '#facc15'; ctx.fill();
      ctx.restore();
      if (sw > 0.15) {
        ctx.save(); ctx.globalAlpha = 0.55 * sw; ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(hx, hy, 32, dir > 0 ? -1.4 : Math.PI - 1.0, dir > 0 ? 1.0 : Math.PI + 1.4); ctx.stroke(); ctx.restore();
      }
    }
    // The Keeper (from a student's drawing): a big square head with two tall eyes and a wide smile, a neck, a wide body,
    // two arms with claws, and ten legs. 112 x 150. Its weak spots glow in the colour of the tool that fixes them.
    var SPOT_COL = { drill: '#fb923c', welder: '#facc15', heat: '#67e8f9', shaper: '#c084fc' };
    function drawKeeper(b, sim) {
      var t = R.reduced ? 0 : b.anim, x = b.x, y = b.y, w = b.w, h = b.h, ph = sim.phys, pulse = R.reduced ? 0.4 : 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(R.clock * 2.6));
      var asleep = b.state === 'sleep', down = b.state === 'down', core = b.round >= b.cfg.rounds.length;
      var walk = b.state === 'walk' && !R.reduced, lift = b.state === 'stomp' && b.t < ph.KEEPER_WINDUP ? Math.min(1, b.t / ph.KEEPER_WINDUP) * 10 : 0;
      ctx.save();
      if (down) { ctx.translate(x + w / 2, y + h); ctx.rotate(Math.min(1, b.t * 1.5) * 0.18); ctx.translate(-(x + w / 2), -(y + h)); }
      var metal = asleep || down ? '#3b3f4a' : '#64748b', dark = asleep || down ? '#262a33' : '#334155', trim = asleep || down ? '#4b5563' : '#94a3b8';
      var bodyY = y + 70 - lift, legTop = y + 112 - lift;
      // ten legs: five pairs, thin, bent at the knee
      ctx.strokeStyle = dark; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (var L = 0; L < 10; L++) {
        var lx = x + 8 + L * 10.6, ph2 = walk ? Math.sin(t * 9 + L * 1.3) * 4 : 0, kx = lx + (L < 5 ? -5 : 5);
        ctx.beginPath(); ctx.moveTo(lx, legTop); ctx.lineTo(kx, legTop + 16 - Math.max(0, ph2)); ctx.lineTo(lx + (L < 5 ? -2 : 2), y + h - Math.max(0, ph2)); ctx.stroke();
      }
      ctx.fillStyle = trim; for (L = 0; L < 10; L++) ctx.fillRect(x + 4 + L * 10.6 + (L < 5 ? -5 : 5), legTop + 12, 7, 7);   // knee joints
      // body
      ctx.fillStyle = metal; ctx.fillRect(x, bodyY, w, 44);
      ctx.fillStyle = dark; ctx.fillRect(x, bodyY + 38, w, 6); ctx.fillRect(x + 10, bodyY + 8, w - 20, 3);
      // its core: dark until the last part, then open and glowing
      var cg = core && !down ? 0.6 + 0.4 * Math.sin(t * 6) : 0.15;
      ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(x + w / 2, bodyY + 24, 11, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = cg; ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(x + w / 2, bodyY + 24, 8, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      // arms with claws, out to the sides
      var sway = walk ? Math.sin(t * 4.5) * 3 : 0;
      [-1, 1].forEach(function (sd) {
        var ax = sd < 0 ? x - 14 : x + w + 2, ay = bodyY + 4 + (sd < 0 ? sway : -sway);
        ctx.fillStyle = metal; ctx.fillRect(sd < 0 ? x - 8 : x + w, bodyY + 6, 8, 8); ctx.fillRect(ax, ay, 12, 40);
        ctx.strokeStyle = trim; ctx.lineWidth = 3;                  // the claw: two hooks
        ctx.beginPath(); ctx.moveTo(ax + 2, ay + 40); ctx.quadraticCurveTo(ax - 4, ay + 50, ax + 4, ay + 56); ctx.moveTo(ax + 10, ay + 40); ctx.quadraticCurveTo(ax + 16, ay + 50, ax + 8, ay + 56); ctx.stroke();
      });
      // neck (wider at the bottom) and the big square head
      ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(x + 40, y + 56 - lift); ctx.lineTo(x + 72, y + 56 - lift); ctx.lineTo(x + 80, bodyY); ctx.lineTo(x + 32, bodyY); ctx.closePath(); ctx.fill();
      var hx0 = x + 22, hy0 = y + 2 - lift;
      ctx.fillStyle = metal; ctx.fillRect(hx0, hy0, 68, 56); ctx.strokeStyle = trim; ctx.lineWidth = 2; ctx.strokeRect(hx0 + 1, hy0 + 1, 66, 54);
      var aiming = b.laser && (b.laser.state === 'aim' || b.laser.state === 'fire');
      var eye = down ? '#1f2937' : asleep ? '#1f2937' : (b.flash > 0 ? '#ffffff' : (aiming ? (b.laser.state === 'fire' || Math.floor(R.clock * 12) % 2 ? '#ff2d55' : '#fda4af') : b.state === 'stomp' ? '#ef4444' : '#22d3ee'));
      ctx.fillStyle = '#0f172a'; ctx.fillRect(hx0 + 12, hy0 + 8, 16, 22); ctx.fillRect(hx0 + 40, hy0 + 8, 16, 22);
      if (!asleep && !down) { ctx.fillStyle = eye; ctx.fillRect(hx0 + 14, hy0 + 10, 12, 18); ctx.fillRect(hx0 + 42, hy0 + 10, 12, 18); }
      if (down) { ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2; [12, 40].forEach(function (ex) { ctx.beginPath(); ctx.moveTo(hx0 + ex + 2, hy0 + 10); ctx.lineTo(hx0 + ex + 14, hy0 + 28); ctx.moveTo(hx0 + ex + 14, hy0 + 10); ctx.lineTo(hx0 + ex + 2, hy0 + 28); ctx.stroke(); }); }
      ctx.strokeStyle = asleep || down ? '#6b7280' : '#e2e8f0'; ctx.lineWidth = 3;   // the wide smile
      ctx.beginPath(); ctx.moveTo(hx0 + 10, hy0 + 38); ctx.quadraticCurveTo(hx0 + 34, hy0 + (down ? 40 : 54), hx0 + 58, hy0 + 38); ctx.stroke();
      // its weak spots this round
      for (var si = 0; si < b.spots.length; si++) {
        var sp = b.spots[si]; if (sp.fixed) continue;
        var tool = b.cfg.rounds[b.round].tool, col = SPOT_COL[tool], sx = x + sp.dx, sy = y + sp.dy - (sp.dy < 100 ? lift : 0);
        ctx.globalAlpha = 0.35 + 0.35 * pulse; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sx, sy, 13, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath();
        if (tool === 'drill') { ctx.moveTo(sx - 7, sy - 6); ctx.lineTo(sx - 1, sy); ctx.lineTo(sx - 4, sy + 6); ctx.moveTo(sx - 1, sy); ctx.lineTo(sx + 7, sy - 3); }   // cracks
        else if (tool === 'welder') { ctx.moveTo(sx - 8, sy); ctx.lineTo(sx - 2, sy); ctx.moveTo(sx + 2, sy + 1); ctx.lineTo(sx + 8, sy + 1); }               // a cut cable
        else if (tool === 'heat') { ctx.rect(sx - 6, sy - 6, 12, 12); }                                                                             // an ice block
        else { ctx.moveTo(sx - 8, sy - 2); ctx.lineTo(sx - 2, sy + 4); ctx.lineTo(sx + 2, sy - 3); ctx.lineTo(sx + 8, sy + 2); }                      // a dent
        ctx.stroke();
      }
      ctx.restore();
      // its eye lasers: a thin blinking line while it aims, then a thick beam from both eyes
      if (b.laser && (b.laser.state === 'aim' || b.laser.state === 'fire')) {
        var L = b.laser, len = ph.LASER_LEN, fire = L.state === 'fire';
        [x + 42, x + 70].forEach(function (ex) {
          var ey = y + 21 - lift;
          ctx.save();
          if (fire) {
            ctx.strokeStyle = 'rgba(255,45,85,0.85)'; ctx.lineWidth = ph.LASER_W; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + L.dx * len, ey + L.dy * len); ctx.stroke();
            ctx.strokeStyle = '#fff1f2'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + L.dx * len, ey + L.dy * len); ctx.stroke();
          } else {
            ctx.globalAlpha = R.reduced ? 0.6 : 0.35 + 0.35 * (Math.floor(R.clock * 10) % 2);
            ctx.strokeStyle = '#ff2d55'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 5]);
            ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + L.dx * len, ey + L.dy * len); ctx.stroke();
          }
          ctx.restore();
        });
      }
      // its stomp waves
      for (var wi = 0; wi < b.shocks.length; wi++) {
        var wv = b.shocks[wi];
        ctx.fillStyle = '#f97316'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(wv.x, wv.y + wv.h); ctx.lineTo(wv.x + wv.w / 2, wv.y); ctx.lineTo(wv.x + wv.w, wv.y + wv.h); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.moveTo(wv.x + 5, wv.y + wv.h); ctx.lineTo(wv.x + wv.w / 2, wv.y + 6); ctx.lineTo(wv.x + wv.w - 5, wv.y + wv.h); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
      }
      // asleep: Zzz; it hit you: "hehe ez"
      ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
      if (asleep) { ctx.fillStyle = '#cbd5e1'; ctx.globalAlpha = 0.6 + 0.4 * pulse; ctx.fillText('Z z z', x + w / 2 + 30, y - 6 - (R.reduced ? 0 : (R.clock * 6) % 8)); ctx.globalAlpha = 1; }
      if (b.taunt > 0 && !down) {
        var bx = x + w / 2, by = y - 26;
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.rect(bx - 34, by - 14, 68, 22); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx - 6, by + 8); ctx.lineTo(bx, by + 18); ctx.lineTo(bx + 6, by + 8); ctx.fill();
        ctx.fillStyle = '#0f172a'; ctx.fillText('hehe ez', bx, by + 2);
      }
      ctx.textAlign = 'left';
    }
    // its health bar, at the top of the screen
    function drawKeeperBar(b) {
      var bw = 220, bx = (VW - bw) / 2, by = 52, f = Math.max(0, b.hp / b.maxHp);   // below the message box
      ctx.fillStyle = 'rgba(15,23,42,0.8)'; ctx.fillRect(bx - 4, by - 14, bw + 8, 28);
      ctx.font = 'bold 10px system-ui, sans-serif'; ctx.fillStyle = '#fca5a5'; ctx.textAlign = 'left'; ctx.fillText('THE KEEPER', bx, by - 3);
      ctx.textAlign = 'right'; ctx.fillStyle = '#e2e8f0'; ctx.fillText(Math.ceil(b.hp) + ' / ' + b.maxHp, bx + bw, by - 3); ctx.textAlign = 'left';
      ctx.fillStyle = '#334155'; ctx.fillRect(bx, by + 1, bw, 8);
      ctx.fillStyle = f > 0.2 ? '#ef4444' : '#f97316'; ctx.fillRect(bx, by + 1, bw * f, 8);
      ctx.fillStyle = 'rgba(15,23,42,0.6)'; for (var q = 1; q < 5; q++) ctx.fillRect(bx + bw * q / 5 - 1, by + 1, 2, 8);   // the 5 parts of the fight
    }
    // A guardian: 52 x 56. Legs, a wide body with a carved glyph, a head with one big eye. g.state: 'on' | 'falling' | 'off'.
    function drawGuardian(g) {
      var on = g.state !== 'off', t = R.reduced ? 0 : g.t, step = on && g.state === 'on' ? Math.sin(t * 7) * 3 : 0;
      ctx.save();
      ctx.translate(g.x + g.w / 2, g.y + g.h);
      if (!on) { ctx.rotate(-0.22); ctx.translate(0, -2); }
      if (g.dir > 0) ctx.scale(-1, 1);
      ctx.fillStyle = on ? '#33405a' : '#262c38';              // legs
      ctx.fillRect(-18, -14 + Math.max(0, step), 12, 14 - Math.max(0, step));
      ctx.fillRect(6, -14 + Math.max(0, -step), 12, 14 - Math.max(0, -step));
      ctx.fillStyle = on ? '#5b6b8c' : '#3a4150';              // body
      ctx.fillRect(-26, -42, 52, 30);
      ctx.fillStyle = on ? '#4a5878' : '#30353f';
      ctx.fillRect(-26, -16, 52, 4); ctx.fillRect(-30, -38, 6, 18); ctx.fillRect(24, -38, 6, 18);   // belt and arms
      ctx.strokeStyle = on ? '#5eead4' : '#4b5563'; ctx.lineWidth = 2;   // a carved glyph on the chest
      ctx.beginPath(); ctx.arc(0, -28, 7, 0, Math.PI * 2); ctx.moveTo(0, -35); ctx.lineTo(0, -21); ctx.stroke();
      ctx.fillStyle = on ? '#6d7fa3' : '#404757';              // head
      ctx.fillRect(-16, -56, 32, 15);
      var glow = on ? (g.state === 'falling' ? (Math.floor(t * 12) % 2 ? '#fde047' : '#ef4444') : '#f97316') : '#1f2937';
      ctx.fillStyle = '#111827'; ctx.fillRect(-12, -53, 16, 9);
      ctx.fillStyle = glow; ctx.fillRect(-10 + (on ? Math.round(Math.sin(t * 2) * 2) : 0), -51, 8, 5);   // the eye looks around
      if (on && !R.reduced) { ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 4); ctx.fillRect(-14, -55, 20, 13); ctx.globalAlpha = 1; }
      ctx.restore();
    }
    // the lunar rover: three big wire wheels, a gold-foil body, a dish antenna; the astronaut sits in it when driving
    function drawRover(x, y, w, h, facing, spin, driver) {
      ctx.save(); ctx.translate(x + w / 2, y + h);
      if (facing < 0) ctx.scale(-1, 1);
      var hw = w / 2;
      // the antenna mast and dish (at the back)
      ctx.strokeStyle = '#9aa3b5'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-hw + 8, -20); ctx.lineTo(-hw + 8, -40); ctx.stroke();
      ctx.fillStyle = '#e8ecf4'; ctx.beginPath(); ctx.ellipse(-hw + 8, -42, 8, 3.5, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7d8699'; ctx.lineWidth = 1; ctx.stroke();
      if (driver && frames && frames.stand) ctx.drawImage(frames.stand, -FW * 0.42 + 4, -h - FH * 0.62 + 12, FW * 0.84, FH * 0.84);   // the driver, sitting
      // the body: a frame with gold foil, a front console
      ctx.fillStyle = '#5b6274'; ctx.fillRect(-hw + 2, -19, w - 4, 4);
      ctx.fillStyle = '#d9a441'; ctx.fillRect(-hw + 4, -16, w - 8, 7);
      ctx.fillStyle = '#f2c766'; ctx.fillRect(-hw + 4, -16, w - 8, 2);
      ctx.fillStyle = '#c9ccd6'; ctx.fillRect(hw - 14, -27, 10, 9);
      ctx.fillStyle = '#5be0ff'; ctx.fillRect(hw - 12, -25, 6, 3);
      // fenders and three wheels (the spokes turn as it drives)
      var wx = [-hw + 10, 0, hw - 10];
      for (var wi = 0; wi < 3; wi++) {
        ctx.fillStyle = '#8e97aa'; ctx.beginPath(); ctx.arc(wx[wi], -8, 9.5, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#262a35'; ctx.beginPath(); ctx.arc(wx[wi], -7, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#8a93a6'; ctx.lineWidth = 1.2;
        for (var sp = 0; sp < 3; sp++) { var a = spin + sp * Math.PI / 3; ctx.beginPath(); ctx.moveTo(wx[wi] - Math.cos(a) * 6, -7 - Math.sin(a) * 6); ctx.lineTo(wx[wi] + Math.cos(a) * 6, -7 + Math.sin(a) * 6); ctx.stroke(); }
        ctx.fillStyle = '#c9ccd6'; ctx.beginPath(); ctx.arc(wx[wi], -7, 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    R.pet = null; R.stride = 0;
    return R;
  }

  root.MoonRender = { create: create, FRAME_W: FW, FRAME_H: FH, addCover: function (id, fn) { COVERS[id] = fn; }, hasCover: function (id) { return !!COVERS[id]; }, toolIcons: toolIcons };
})(typeof window !== 'undefined' ? window : globalThis);
