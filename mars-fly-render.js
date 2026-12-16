// Mars Mission: drawing the flying levels (1-3). Canvas 2D only (no pictures, no libraries). The same calls as moon-render.js, so
// mars-ui.js can use either one:
//   var r = MarsFlyRender.create(canvas, { reduced: boolean });
//   r.resize(cssWidth, cssHeight, devicePixelRatio)   r.setLevel(sim)   r.setAvatar({ head: Image|null, suit: '#hex' })
//   r.draw(sim, cam, clockSeconds)   r.burst(x, y, kind, n)   r.shake(seconds)   r.flash(seconds)
// The student's avatar head sits in the ship's round window.
(function (root) {
  'use strict';
  var F = root.MarsFly, VW = F.VIEW_W, VH = F.VIEW_H, PI2 = Math.PI * 2;

  function rnd(n) { var x = Math.sin(n * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); }

  function create(canvas, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d', { alpha: false });
    var R = { reduced: !!opts.reduced, scale: 1, dpr: 1, pet: null, stride: 0 };
    var head = null, suit = '#3a8fe8', shakeT = 0, flashT = 0, lastT = 0;
    // three layers of stars (far ones move slowly)
    var stars = [];
    for (var i = 0; i < 150; i++) stars.push({ x: rnd(i) * VW * 2, y: rnd(i + 500) * VH, layer: i % 3, tw: rnd(i + 900) * 6 });
    var P = [], PN = 60, pi = 0;
    for (i = 0; i < PN; i++) P.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, col: '#fff', size: 2 });
    var colors = { rock: '#ffe27a', fuel: '#ffb43a', hurt: '#ff6b6b', spark: '#7ff0ff', dust: '#b9a99a', flame: '#ffb43a', oxygen: '#ffb43a', stomp: '#ffd25a' };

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
        var a = Math.random() * PI2, sp = 30 + Math.random() * 90;
        p.x = x; p.y = y; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; p.life = p.max = 0.35 + Math.random() * 0.35; p.col = col; p.size = 2 + Math.random() * 2;
      }
    };
    R.shake = function (s) { if (!R.reduced) shakeT = Math.max(shakeT, s); };
    R.flash = function (s) { flashT = s; };

    // ── planets in the background ──
    function planet(x, y, r, base, dark, kind) {
      if (r < 1) return;
      var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, base); g.addColorStop(1, dark);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, PI2); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, PI2); ctx.clip();
      if (kind === 'moon') {
        ctx.fillStyle = 'rgba(90,92,110,0.45)';
        [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.16], [-0.05, 0.4, 0.12], [0.4, -0.35, 0.1], [-0.45, 0.25, 0.09]].forEach(function (c) { ctx.beginPath(); ctx.arc(x + c[0] * r, y + c[1] * r, c[2] * r, 0, PI2); ctx.fill(); });
      } else {
        ctx.fillStyle = 'rgba(120,40,20,0.35)';
        ctx.beginPath(); ctx.ellipse(x - r * 0.1, y + r * 0.05, r * 0.7, r * 0.12, -0.2, 0, PI2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + r * 0.25, y - r * 0.35, r * 0.35, r * 0.1, 0.1, 0, PI2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';                                     // the ice cap at the top
        ctx.beginPath(); ctx.ellipse(x, y - r * 0.93, r * 0.32, r * 0.12, 0, 0, PI2); ctx.fill();
      }
      ctx.restore();
      // a soft shadow on the night side
      var s = ctx.createLinearGradient(x - r, y, x + r, y); s.addColorStop(0.55, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,10,0.55)');
      ctx.fillStyle = s; ctx.beginPath(); ctx.arc(x, y, r, 0, PI2); ctx.fill();
    }
    function sky(sim, cx) {
      var g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#04020e'); g.addColorStop(1, '#100828');
      ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
      var pm = R.reduced ? 0.4 : 1, t = lastT;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i], sp = (0.04 + s.layer * 0.08) * pm, x = ((s.x - cx * sp) % (VW * 2) + VW * 2) % (VW * 2);
        if (x > VW) continue;
        ctx.globalAlpha = R.reduced ? 0.8 : 0.55 + 0.45 * Math.sin(t * 1.5 + s.tw);
        ctx.fillStyle = s.layer === 2 ? '#ffffff' : s.layer === 1 ? '#cfd8ff' : '#8f95c8';
        ctx.fillRect(x, s.y, s.layer === 2 ? 2 : 1.3, s.layer === 2 ? 2 : 1.3);
      }
      ctx.globalAlpha = 1;
      var prog = sim.progress(), skyK = sim.level.sky || 'between';
      if (skyK === 'moon') planet(90 - prog * 260, 150, 150 - prog * 60, '#e4e4ee', '#7b7d92', 'moon');
      if (skyK === 'moon') planet(VW - 40, 60, 4 + prog * 3, '#ff8a5a', '#8a2a10', 'mars');
      if (skyK === 'between') { planet(VW - 70, 70, 9 + prog * 9, '#ff8a5a', '#8a2a10', 'mars'); planet(30, VH - 40, 10 - prog * 6, '#e4e4ee', '#7b7d92', 'moon'); }
      if (skyK === 'mars') planet(VW - 60 + (1 - prog) * 30, 150, 30 + prog * 170, '#ff8a5a', '#8a2a10', 'mars');
    }

    // ── things ──
    function rock(rk) {
      var r = rk.r, sh = rk.shape;
      ctx.save(); ctx.translate(rk.x, rk.y); ctx.rotate(rk.spin);
      ctx.fillStyle = rk.type === 'v' ? '#a0533a' : '#7c6f68';
      ctx.beginPath();
      for (var i = 0; i < sh.length; i++) { var a = i / sh.length * PI2; ctx.lineTo(Math.cos(a) * r * sh[i], Math.sin(a) * r * sh[i]); }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = rk.type === 'v' ? '#ffb08a' : '#bfb3aa'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.2, r * 0.22, 0, PI2); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.3, r * 0.25, r * 0.15, 0, PI2); ctx.fill();
      ctx.restore();
      if (rk.type === 'v' && rk.awake && !R.reduced) {                  // a fast rock leaves a hot trail
        ctx.globalAlpha = 0.35; ctx.fillStyle = '#ff9a5a';
        ctx.beginPath(); ctx.moveTo(rk.x + r * 0.6, rk.y - r * 0.6); ctx.lineTo(rk.x + r * 3.2, rk.y); ctx.lineTo(rk.x + r * 0.6, rk.y + r * 0.6); ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    function junk(rk) {
      ctx.save(); ctx.translate(rk.x, rk.y); ctx.rotate(rk.spin);
      ctx.fillStyle = '#3b5aa8'; ctx.fillRect(-16, -5, 11, 10); ctx.fillRect(5, -5, 11, 10);       // broken solar panels
      ctx.strokeStyle = '#9fb6ff'; ctx.lineWidth = 0.8;
      for (var k = -14; k < 16; k += 4) { if (k > -5 && k < 5) continue; ctx.beginPath(); ctx.moveTo(k, -5); ctx.lineTo(k, 5); ctx.stroke(); }
      ctx.fillStyle = '#c9ccd6'; ctx.fillRect(-5, -7, 10, 14);
      ctx.fillStyle = '#d9a441'; ctx.fillRect(-4, -6, 8, 5);
      ctx.strokeStyle = '#e8ecf4'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(0, -13); ctx.stroke();
      ctx.restore();
    }
    function fuelCan(f, t) {
      var bob = R.reduced ? 0 : Math.sin(t * 3 + f.x) * 2;
      ctx.save(); ctx.translate(f.x, f.y + bob);
      ctx.fillStyle = 'rgba(255,180,58,0.25)'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, PI2); ctx.fill();
      ctx.fillStyle = '#ff8a1a'; ctx.fillRect(-8, -10, 16, 20);
      ctx.fillStyle = '#ffd25a'; ctx.fillRect(-8, -3, 16, 6);
      ctx.fillStyle = '#5b6274'; ctx.fillRect(-3, -14, 6, 4);
      ctx.fillStyle = '#1a0030'; ctx.font = '900 6px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('FUEL', 0, 0.5);
      ctx.restore();
    }
    function star(s, t) {
      var k = R.reduced ? 1 : 0.85 + 0.25 * Math.sin(t * 5 + s.x);
      ctx.save(); ctx.translate(s.x, s.y); ctx.scale(k, k);
      ctx.fillStyle = '#ffe27a'; ctx.beginPath();
      for (var i = 0; i < 8; i++) { var a = i / 8 * PI2 - Math.PI / 2, rr = i % 2 ? 3 : 9; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    function crate(k, t) {
      var pulse = R.reduced ? 0.4 : 0.3 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.6));
      ctx.save(); ctx.translate(k.x, k.y);
      ctx.globalAlpha = pulse; ctx.fillStyle = '#5ef0e0'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, PI2); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#119c9c'; ctx.fillRect(-12, -12, 24, 24);
      ctx.strokeStyle = '#7ff7ea'; ctx.lineWidth = 2; ctx.strokeRect(-11, -11, 22, 22);
      ctx.fillStyle = '#fff'; ctx.font = '900 16px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('i', 0, 1);
      ctx.restore();
    }
    function beacon(b, t) {
      var on = b.on, blink = R.reduced ? 1 : (Math.sin(t * 4) > 0 ? 1 : 0.4);
      ctx.strokeStyle = on ? 'rgba(94,224,138,0.35)' : 'rgba(180,180,220,0.25)'; ctx.setLineDash([4, 6]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(b.x, 0); ctx.lineTo(b.x, VH); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#c9ccd6'; ctx.fillRect(b.x - 5, 10, 10, 12);
      ctx.globalAlpha = blink; ctx.fillStyle = on ? '#5ee08a' : '#ffd25a'; ctx.beginPath(); ctx.arc(b.x, 8, 4, 0, PI2); ctx.fill(); ctx.globalAlpha = 1;
    }
    function finishGate(x, t) {
      for (var y = 0; y < VH; y += 16) { ctx.fillStyle = ((y / 16) % 2) ? '#ffffff' : '#ff5a3a'; ctx.fillRect(x - 4, y, 8, 16); }
      ctx.globalAlpha = R.reduced ? 0.25 : 0.18 + 0.1 * Math.sin(t * 3); ctx.fillStyle = '#ff8a5a'; ctx.fillRect(x + 4, 0, 26, VH); ctx.globalAlpha = 1;
    }
    function ship(sim, t) {
      var p = sim.p;
      if (p.invuln > 0 && !R.reduced && Math.floor(t * 12) % 2) return;
      ctx.save(); ctx.translate(p.x + p.w / 2, p.y + p.h / 2); ctx.rotate(p.tilt * 0.25);
      // the flame (longer with boost)
      var fl = sim.boosting ? 22 : sim.slowing ? 6 : 12;
      if (!R.reduced) fl += Math.random() * 4;
      ctx.fillStyle = '#ffb43a'; ctx.beginPath(); ctx.moveTo(-15, -5); ctx.lineTo(-15 - fl, 0); ctx.lineTo(-15, 5); ctx.fill();
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.moveTo(-15, -2.5); ctx.lineTo(-15 - fl * 0.55, 0); ctx.lineTo(-15, 2.5); ctx.fill();
      // fins, body, nose
      ctx.fillStyle = '#d7263d';
      ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-20, -13); ctx.lineTo(-8, -6); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-14, 6); ctx.lineTo(-20, 13); ctx.lineTo(-8, 6); ctx.fill();
      ctx.fillStyle = '#eef1f8'; ctx.beginPath(); ctx.moveTo(-16, -8); ctx.lineTo(8, -8); ctx.quadraticCurveTo(22, -6, 24, 0); ctx.quadraticCurveTo(22, 6, 8, 8); ctx.lineTo(-16, 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8e97aa'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#d7263d'; ctx.beginPath(); ctx.moveTo(14, -6.5); ctx.quadraticCurveTo(22, -5, 24, 0); ctx.quadraticCurveTo(22, 5, 14, 6.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = suit; ctx.fillRect(-12, -8, 3, 16);
      // the window, with the student's head
      ctx.fillStyle = '#1b2a4a'; ctx.beginPath(); ctx.arc(3, 0, 6.5, 0, PI2); ctx.fill();
      if (head) { ctx.save(); ctx.beginPath(); ctx.arc(3, 0, 6, 0, PI2); ctx.clip(); ctx.drawImage(head, -3.5, -6.5, 13, 13); ctx.restore(); }
      ctx.strokeStyle = '#c9ccd6'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(3, 0, 6.5, 0, PI2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(1, -2.5, 2, 0, PI2); ctx.fill();
      ctx.restore();
    }

    R.draw = function (sim, cam, clock) {
      var dt = Math.min(0.1, Math.max(0, clock - lastT)); lastT = clock;
      var k = canvas.width / VW, sx = 0, sy = 0;
      if (shakeT > 0) { shakeT -= dt; sx = (Math.random() - 0.5) * 6; sy = (Math.random() - 0.5) * 6; }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      sky(sim, cam.x);
      ctx.translate(-cam.x + sx, sy);
      var x0 = cam.x - 40, x1 = cam.x + VW + 60, i;
      if (sim.finishX > x0 && sim.finishX < x1 + 40) finishGate(sim.finishX, clock);
      for (i = 0; i < sim.beacons.length; i++) if (sim.beacons[i].x > x0 && sim.beacons[i].x < x1) beacon(sim.beacons[i], clock);
      for (i = 0; i < sim.stars.length; i++) { var s = sim.stars[i]; if (!s.taken && s.x > x0 && s.x < x1) star(s, clock); }
      for (i = 0; i < sim.cans.length; i++) { var f = sim.cans[i]; if (!f.taken && f.x > x0 && f.x < x1) fuelCan(f, clock); }
      for (i = 0; i < sim.crates.length; i++) { var c = sim.crates[i]; if (!c.used && c.x > x0 && c.x < x1) crate(c, clock); }
      for (i = 0; i < sim.rocks.length; i++) { var rk = sim.rocks[i]; if (rk.broken || rk.x < x0 || rk.x > x1 + 60) continue; if (rk.type === 'j') junk(rk); else rock(rk); }
      ship(sim, clock);
      // particles
      for (i = 0; i < PN; i++) {
        var p = P[i]; if (p.life <= 0) continue;
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.col; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      // how far to Mars: a thin bar along the top
      var prog = sim.progress();
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(140, 6, 232, 5);
      ctx.fillStyle = '#ff8a5a'; ctx.fillRect(140, 6, 232 * prog, 5);
      ctx.fillStyle = '#ffffff'; ctx.font = '700 9px sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'right'; ctx.fillText('Start', 136, 9); ctx.textAlign = 'left'; ctx.fillText('Finish', 376, 9);
      if (flashT > 0) { flashT -= dt; ctx.globalAlpha = Math.min(0.5, flashT * 2); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1; }
    };
    return R;
  }
  root.MarsFlyRender = { create: create };
})(typeof window !== 'undefined' ? window : globalThis);
