// Mars Mission: drawing the landing levels (4-6). Canvas 2D only. The same calls as moon-render.js and mars-fly-render.js:
//   var r = MarsLandRender.create(canvas, { reduced });  r.resize(w, h, dpr)  r.setLevel(sim)  r.setAvatar({ head, suit })
//   r.draw(sim, cam, clock)  r.burst(x, y, kind, n)  r.shake(s)  r.flash(s)
// Next to the lander: a red WEIGHT arrow (down, always) and a green THRUST arrow (up, while the engine fires; it is longer,
// because thrust is bigger than weight). On the left: the down-speed meter with its green "safe" part.
(function (root) {
  'use strict';
  var L = root.MarsLand, VW = L.VIEW_W, VH = L.VIEW_H, PI2 = Math.PI * 2;
  function rnd(n) { var x = Math.sin(n * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); }

  function create(canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d', { alpha: false });
    var R = { reduced: !!opts.reduced, scale: 1, dpr: 1, pet: null, stride: 0 };
    var head = null, suit = '#3a8fe8', shakeT = 0, flashT = 0, lastT = 0;
    var P = [], PN = 90, pi = 0, i;
    for (i = 0; i < PN; i++) P.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, col: '#fff', size: 2, g: 0 });
    var dust = []; for (i = 0; i < 40; i++) dust.push({ x: rnd(i) * VW, y: rnd(i + 40) * VH, l: 6 + rnd(i + 80) * 14 });
    var colors = { rock: '#ffe27a', spark: '#7ff0ff', dust: '#d9a27a', fire: '#ffb43a', smoke: '#9b8478', hurt: '#ff6b6b', fuel: '#ffb43a' };

    R.resize = function (cssW, cssH, dpr) {
      dpr = Math.min(2, Math.max(1, dpr || 1));
      R.dpr = dpr; canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
      canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr); R.scale = cssW / VW;
    };
    R.setAvatar = function (a) { head = (a && a.head) || null; suit = (a && a.suit) || '#3a8fe8'; };
    R.setLevel = function () {};
    R.burst = function (x, y, kind, n) {
      var col = colors[kind] || '#fff'; n = n || 6;
      for (var i = 0; i < n; i++) {
        var p = P[pi]; pi = (pi + 1) % PN;
        var a = Math.random() * PI2, sp = 30 + Math.random() * (kind === 'fire' ? 160 : 80);
        p.x = x; p.y = y; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - (kind === 'fire' || kind === 'smoke' ? 60 : 0);
        p.life = p.max = 0.4 + Math.random() * (kind === 'smoke' ? 1.2 : 0.5); p.col = col; p.size = 2 + Math.random() * (kind === 'smoke' ? 5 : 2.5); p.g = kind === 'dust' ? 40 : 0;
      }
    };
    R.shake = function (s) { if (!R.reduced) shakeT = Math.max(shakeT, s); };
    R.flash = function (s) { flashT = s; };

    function sky(sim, cam) {
      var g = ctx.createLinearGradient(0, 0, 0, VH);
      g.addColorStop(0, '#2a1430'); g.addColorStop(0.55, '#8a4535'); g.addColorStop(1, '#d9925f');
      ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
      ctx.fillStyle = 'rgba(255,240,210,0.85)'; ctx.beginPath(); ctx.arc(VW - 80 - cam.x * 0.02, 50, 9, 0, PI2); ctx.fill();   // the small far Sun
      ctx.fillStyle = 'rgba(255,240,210,0.15)'; ctx.beginPath(); ctx.arc(VW - 80 - cam.x * 0.02, 50, 18, 0, PI2); ctx.fill();
      // two rows of far hills
      var depth = sim.hpx - VH, k = depth > 0 ? cam.y / depth : 1;
      [[0.15, '#7a3a2e', 150, 30], [0.3, '#5e2a22', 190, 24]].forEach(function (h, n) {
        var base = h[2] + (1 - k) * 120, off = -cam.x * h[0];
        ctx.fillStyle = h[1]; ctx.beginPath(); ctx.moveTo(0, VH);
        for (var x = -20; x <= VW + 20; x += 16) ctx.lineTo(x, base - h[3] * (0.5 + 0.5 * Math.sin((x - off) / (60 + n * 25))) - 10 * rnd(Math.floor((x - off) / 16) + n * 99));
        ctx.lineTo(VW, VH); ctx.fill();
      });
    }
    function groundShape(sim, cam) {
      var g = sim.ground;
      var grd = ctx.createLinearGradient(0, sim.padY - 140, 0, sim.hpx);
      grd.addColorStop(0, '#b4532f'); grd.addColorStop(1, '#5e2416');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.moveTo(g[0][0], sim.hpx + 10);
      for (var i = 0; i < g.length; i++) ctx.lineTo(g[i][0], g[i][1]);
      ctx.lineTo(g[g.length - 1][0], sim.hpx + 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e8875a'; ctx.lineWidth = 2; ctx.beginPath();
      for (i = 0; i < g.length; i++) ctx[i ? 'lineTo' : 'moveTo'](g[i][0], g[i][1]);
      ctx.stroke();
      // pebbles
      ctx.fillStyle = 'rgba(60,20,10,0.35)';
      for (var x = Math.floor(cam.x / 24) * 24; x < cam.x + VW; x += 24) { var r = rnd(x); var y = sim.groundY(x + 8) + 6 + r * 30; ctx.beginPath(); ctx.ellipse(x + 8, y, 3 + r * 4, 2 + r * 2, 0, 0, PI2); ctx.fill(); }
    }
    function pad(sim, t) {
      var p = sim.pad, y = sim.padY;
      ctx.fillStyle = '#5b6274'; ctx.fillRect(p.x, y - 4, p.w, 8);
      ctx.fillStyle = '#9aa3b5'; ctx.fillRect(p.x, y - 4, p.w, 3);
      for (var x = p.x + 6; x < p.x + p.w - 8; x += 16) { ctx.fillStyle = '#ffd25a'; ctx.fillRect(x, y - 1, 8, 3); }
      var on = R.reduced || Math.sin(t * 5) > 0;
      ctx.fillStyle = on ? '#5ee08a' : '#2a6a40';
      ctx.beginPath(); ctx.arc(p.x + 3, y - 7, 3, 0, PI2); ctx.arc(p.x + p.w - 3, y - 7, 3, 0, PI2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = '900 9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText('LAND HERE', p.x + p.w / 2, y - 9);
    }
    function star(s, t) {
      var k = R.reduced ? 1 : 0.85 + 0.25 * Math.sin(t * 5 + s.x);
      ctx.save(); ctx.translate(s.x, s.y); ctx.scale(k, k); ctx.fillStyle = '#ffe27a'; ctx.beginPath();
      for (var i = 0; i < 8; i++) { var a = i / 8 * PI2 - Math.PI / 2, rr = i % 2 ? 3 : 9; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    function crate(k, t) {
      var pulse = R.reduced ? 0.4 : 0.3 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.6));
      ctx.save(); ctx.translate(k.x, k.y);
      ctx.globalAlpha = pulse; ctx.fillStyle = '#5ef0e0'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, PI2); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#119c9c'; ctx.fillRect(-12, -12, 24, 24); ctx.strokeStyle = '#7ff7ea'; ctx.lineWidth = 2; ctx.strokeRect(-11, -11, 22, 22);
      ctx.fillStyle = '#fff'; ctx.font = '900 16px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('i', 0, 1);
      ctx.restore();
    }
    function arrow(x, y0, y1, col, label, left) {
      var dir = y1 > y0 ? 1 : -1;
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1 - dir * 5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 5, y1 - dir * 6); ctx.lineTo(x + 5, y1 - dir * 6); ctx.lineTo(x, y1); ctx.fill();
      ctx.font = '800 7px sans-serif'; ctx.textAlign = left ? 'right' : 'left'; ctx.textBaseline = 'middle'; ctx.fillText(label, left ? x - 6 : x + 6, (y0 + y1) / 2);
    }
    function lander(sim, t) {
      var p = sim.p, cx = p.x + p.w / 2, top = p.y, ph = sim.phys;
      // the forces (the arrows are in scale: thrust is about 2.4 x weight)
      var wl = 16;
      arrow(p.x + p.w + 8, top + 8, top + 8 + wl, '#ff6b6b', 'WEIGHT');
      if (sim.thrusting) arrow(p.x - 10, top + p.h, top + p.h - wl * ph.THRUST / ph.GRAVITY, '#5ee08a', 'THRUST', true);
      // flames
      if (sim.thrusting) {
        var fl = 12 + (R.reduced ? 0 : Math.random() * 6);
        ctx.fillStyle = '#ffb43a'; ctx.beginPath(); ctx.moveTo(cx - 5, top + 18); ctx.lineTo(cx, top + 18 + fl); ctx.lineTo(cx + 5, top + 18); ctx.fill();
        ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.moveTo(cx - 2.5, top + 18); ctx.lineTo(cx, top + 18 + fl * 0.6); ctx.lineTo(cx + 2.5, top + 18); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      if (sim.sideR) { ctx.beginPath(); ctx.arc(p.x - 3, top + 10, 3 + Math.random() * 1.5, 0, PI2); ctx.fill(); }
      if (sim.sideL) { ctx.beginPath(); ctx.arc(p.x + p.w + 3, top + 10, 3 + Math.random() * 1.5, 0, PI2); ctx.fill(); }
      // legs
      ctx.strokeStyle = '#c9ccd6'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.x + 6, top + 16); ctx.lineTo(p.x + 1, top + p.h - 1); ctx.moveTo(p.x + p.w - 6, top + 16); ctx.lineTo(p.x + p.w - 1, top + p.h - 1); ctx.stroke();
      ctx.fillStyle = '#c9ccd6'; ctx.fillRect(p.x - 2, top + p.h - 2, 7, 2); ctx.fillRect(p.x + p.w - 5, top + p.h - 2, 7, 2);
      // the body: gold foil, the window with the student's head, a stripe in the suit colour
      ctx.fillStyle = '#d9a441'; ctx.fillRect(p.x + 3, top + 8, p.w - 6, 11);
      ctx.fillStyle = '#f2c766'; ctx.fillRect(p.x + 3, top + 8, p.w - 6, 2);
      ctx.fillStyle = suit; ctx.fillRect(p.x + 3, top + 16, p.w - 6, 3);
      ctx.fillStyle = '#e8ecf4'; ctx.beginPath(); ctx.arc(cx, top + 6, 8, Math.PI, 0); ctx.lineTo(cx + 8, top + 9); ctx.lineTo(cx - 8, top + 9); ctx.fill();
      ctx.fillStyle = '#1b2a4a'; ctx.beginPath(); ctx.arc(cx, top + 5, 5.5, 0, PI2); ctx.fill();
      if (head) { ctx.save(); ctx.beginPath(); ctx.arc(cx, top + 5, 5, 0, PI2); ctx.clip(); ctx.drawImage(head, cx - 6, top - 1, 12, 12); ctx.restore(); }
      ctx.strokeStyle = '#9aa3b5'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, top + 5, 5.5, 0, PI2); ctx.stroke();
      ctx.fillStyle = '#5b6274'; ctx.fillRect(cx - 4, top + 19, 8, 3);
    }
    // the down-speed meter (left side): 0 at the top, faster further down; the green part is the soft-landing zone
    function speedMeter(sim) {
      var ph = sim.phys, x = 14, y = 40, h = 150, maxV = 12, v = Math.max(0, sim.p.vy / ph.PX), safe = ph.SAFE_VY / ph.PX;
      ctx.fillStyle = 'rgba(11,8,32,0.7)'; ctx.fillRect(x - 8, y - 26, 64, h + 50);
      ctx.fillStyle = '#ff5a5a'; ctx.fillRect(x, y, 12, h);
      ctx.fillStyle = '#5ee08a'; ctx.fillRect(x, y, 12, h * safe / maxV);
      var ny = y + h * Math.min(1, v / maxV);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(x + 14, ny); ctx.lineTo(x + 22, ny - 5); ctx.lineTo(x + 22, ny + 5); ctx.fill();
      ctx.font = '800 8px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('DOWN', x - 4, y - 18); ctx.fillText('SPEED', x - 4, y - 9);
      ctx.fillStyle = v <= safe ? '#5ee08a' : '#ff8a8a'; ctx.font = '900 9px sans-serif';
      ctx.fillText((sim.p.vy < 0 ? 'up' : v.toFixed(1)), x + 22, y + h + 12);
      ctx.fillStyle = '#ffffff'; ctx.font = '700 7px sans-serif'; ctx.fillText('m/s', x - 4, y + h + 12);
      ctx.fillStyle = '#5ee08a'; ctx.fillText('SAFE', x + 25, y + 8);
    }
    // an arrow at the screen edge that points at the pad when it is off screen
    function padPointer(sim, cam) {
      var px = sim.pad.x + sim.pad.w / 2, py = sim.padY, sx = px - cam.x, sy = py - cam.y;
      if (sx > 0 && sx < VW && sy > 0 && sy < VH) return;
      var cx = Math.max(70, Math.min(VW - 20, sx)), cy = Math.max(20, Math.min(VH - 20, sy)), a = Math.atan2(sy - VH / 2, sx - VW / 2);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      ctx.fillStyle = '#5ee08a'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-6, 8); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#ffffff'; ctx.font = '800 8px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('PAD', cx - Math.cos(a) * 20, cy - Math.sin(a) * 18);
    }
    function windStreaks(sim, dt) {
      if (!sim.level.wind) return;
      var w = sim.wind;                                                                        // pixels/s^2: also the streak speed
      ctx.strokeStyle = 'rgba(255,220,190,0.35)'; ctx.lineWidth = 1;
      for (var i = 0; i < dust.length; i++) {
        var d = dust[i]; d.x += w * dt * (R.reduced ? 2 : 6); if (d.x < -20) d.x += VW + 40; if (d.x > VW + 20) d.x -= VW + 40;
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - Math.sign(w || 1) * d.l, d.y); ctx.stroke();
      }
    }

    R.draw = function (sim, cam, clock) {
      var dt = Math.min(0.1, Math.max(0, clock - lastT)); lastT = clock;
      var k = canvas.width / VW, sx = 0, sy = 0;
      if (shakeT > 0) { shakeT -= dt; sx = (Math.random() - 0.5) * 7; sy = (Math.random() - 0.5) * 7; }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      sky(sim, cam);
      ctx.translate(-cam.x + sx, -cam.y + sy);
      groundShape(sim, cam);
      pad(sim, clock);
      for (var i = 0; i < sim.stars.length; i++) if (!sim.stars[i].taken) star(sim.stars[i], clock);
      for (i = 0; i < sim.crates.length; i++) if (!sim.crates[i].used) crate(sim.crates[i], clock);
      if (sim.mode !== 'crash') lander(sim, clock);
      if (sim.thrusting && !R.reduced) {                                                       // dust kicked up near the ground
        var gy = sim.groundY(sim.p.x + sim.p.w / 2), hgt = gy - (sim.p.y + sim.p.h);
        if (hgt < 60 && Math.random() < 0.5) R.burst(sim.p.x + sim.p.w / 2 + (Math.random() - 0.5) * 30, gy - 2, 'dust', 1);
      }
      for (i = 0; i < PN; i++) {
        var p = P[i]; if (p.life <= 0) continue;
        p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.col; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      windStreaks(sim, dt);
      speedMeter(sim);
      padPointer(sim, cam);
      if (flashT > 0) { flashT -= dt; ctx.globalAlpha = Math.min(0.5, flashT * 2); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1; }
    };
    return R;
  }
  root.MarsLandRender = { create: create };
})(typeof window !== 'undefined' ? window : globalThis);
