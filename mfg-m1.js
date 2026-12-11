// Manufacturing Lab — Module 1: Safety Recap
// A short review before the basketball-game build (safety is taught in full at the start of the year).
// The rules are Mr. Capellini's own Technology Department Safety Rules, in short plain words.
// His favorite rule (the portfolio asks for it): stand 4 feet away when someone is using a power tool.
// Same shape as the Sail Car modules (sailcar-m1.js): steps, then a 5-question check drawn from the quiz pool (4 right to pass).
(function () {
  'use strict';
  const L = SailLab, h = L.h;
  const NS = 'http://www.w3.org/2000/svg';
  function s(tag, attrs, parent, text) {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function wordFirst(api, el, term, meaningHtml) { const b = api.ui.word(el, term, meaningHtml); el.insertBefore(b, el.firstChild); return b; }

  // ── the rules (step 0) ── icon, words; star = Mr. Cap's favorite
  const RULES = [
    ['🙂', 'Act right. Goofing around causes accidents.'],
    ['🪑', 'Work at your own table.'],
    ['🔧', 'Use each tool only for its own job.'],
    ['🥽', 'Wear safety glasses when you use a machine.'],
    ['🎀', 'Tie back long hair. No loose sleeves, strings or jewelry near machines.'],
    ['🤫', 'Never talk to someone who is using a machine.'],
    ['📏', 'Stand 4 feet away when someone is using a power tool.', true],
    ['🚫', 'Never turn on a machine for someone else.'],
    ['🙋', 'Not sure? Ask Mr. Cap first.'],
    ['🗡️', 'Cut away from yourself and others. Carry sharp tools pointing down.'],
    ['🧹', 'Clean up your area before you go.'],
    ['🩹', 'Hurt, even a little? Tell Mr. Cap right away.']
  ];

  // ── a person for the drawings ── x = feet centre, y = floor line
  // o: face (1 right, -1 left), shirt, skin, hairColor, hair ('short' | 'long' | 'loose': long hair flying forward),
  //    goggles, mouth ('smile' | 'open'), hoodie (strings hang loose), arms: [[dx, dy], [dx, dy]] where the back and front
  //    hands go, from the shoulders (default: hanging down)
  function person(g, x, y, o) {
    o = o || {};
    const skin = o.skin || '#f1c27d', shirt = o.shirt || '#5b7cfa', dir = o.face || 1, hairC = o.hairColor || '#3a2a1a';
    const sy = y - 64;                                                                                  // shoulder height
    s('ellipse', { cx: x, cy: y + 1, rx: 20, ry: 4, fill: 'rgba(0,0,0,0.25)' }, g);                    // shadow
    s('rect', { x: x - 9, y: y - 30, width: 7, height: 28, rx: 3, fill: '#5a7fc0', stroke: '#1e2a4a', 'stroke-width': 1.2 }, g);   // legs (jeans blue: dark legs vanished on the dark floor)
    s('rect', { x: x + 2, y: y - 30, width: 7, height: 28, rx: 3, fill: '#5a7fc0', stroke: '#1e2a4a', 'stroke-width': 1.2 }, g);
    s('path', { d: 'M' + (x - 11) + ' ' + y + ' v-5 h10 q' + (dir > 0 ? 4 : 0) + ' 0 4 5 z', fill: '#1f2937' }, g);    // shoes
    s('path', { d: 'M' + (x + 1) + ' ' + y + ' v-5 h10 q' + (dir > 0 ? 4 : 0) + ' 0 4 5 z', fill: '#1f2937' }, g);
    if (o.hair === 'long' || o.hair === 'loose') {                                                      // hair behind the head
      const fly = o.hair === 'loose' ? dir * 16 : 0;
      s('path', { d: 'M' + (x - 14) + ' ' + (y - 90) + ' q14 -24 28 0 l' + (4 + Math.max(fly, 0)) + ' 34 q-18 8 ' + (-36 - Math.abs(fly)) + ' 0 z', fill: hairC }, g);
    }
    const arms = o.arms || [[-4, 30], [4, 30]];
    arms.forEach(function (a, i) {                                                                      // arms: sleeve, then hand
      const ax = x + (i === 0 ? -10 : 10) * dir, ex = ax + a[0] * dir, ey = sy + a[1];
      s('line', { x1: ax, y1: sy, x2: ex, y2: ey, stroke: shirt, 'stroke-width': 8, 'stroke-linecap': 'round' }, g);
      s('line', { x1: ax, y1: sy, x2: ex, y2: ey, stroke: 'rgba(0,0,0,0.15)', 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-dasharray': '0 ' + Math.hypot(ex - ax, ey - sy) * 0.6 + ' 100' }, g);
      s('circle', { cx: ex, cy: ey, r: 4.5, fill: skin }, g);
    });
    s('rect', { x: x - 13, y: y - 70, width: 26, height: 42, rx: 9, fill: shirt }, g);                 // body
    s('path', { d: 'M' + (x - 13) + ' ' + (y - 40) + ' h26 v6 q0 6 -6 6 h-14 q-6 0 -6 -6 z', fill: 'rgba(0,0,0,0.18)' }, g);   // shirt hem
    s('path', { d: 'M' + (x - 6) + ' ' + (y - 70) + ' l6 7 l6 -7 z', fill: 'rgba(255,255,255,0.35)' }, g);   // collar
    if (o.hoodie) {                                                                                     // loose hoodie strings
      s('path', { d: 'M' + (x - 4 + dir * 4) + ' ' + (y - 66) + ' q' + dir * 8 + ' 14 ' + dir * 14 + ' 22', fill: 'none', stroke: '#fff', 'stroke-width': 2 }, g);
      s('path', { d: 'M' + (x + 4 + dir * 4) + ' ' + (y - 66) + ' q' + dir * 10 + ' 12 ' + dir * 18 + ' 18', fill: 'none', stroke: '#fff', 'stroke-width': 2 }, g);
    }
    s('rect', { x: x - 4, y: y - 74, width: 8, height: 6, fill: skin }, g);                            // neck
    s('circle', { cx: x - 12 * dir, cy: y - 84, r: 3.5, fill: skin }, g);                               // ear
    s('circle', { cx: x, cy: y - 84, r: 13, fill: skin }, g);                                           // head
    if (o.hair === 'long' || o.hair === 'loose') s('path', { d: 'M' + (x - 14) + ' ' + (y - 84) + ' q2 -18 14 -15 q12 -3 14 15 q-6 -9 -14 -9 q-8 0 -14 9 z', fill: hairC }, g);
    else s('path', { d: 'M' + (x - 13) + ' ' + (y - 86) + ' q13 -22 26 0 q-6 -5 -13 -5 q-7 0 -13 5 z', fill: hairC }, g);
    if (o.goggles) {
      s('rect', { x: x - 14, y: y - 90, width: 28, height: 9, rx: 4.5, fill: '#7ad7ff', stroke: '#1b6fa0', 'stroke-width': 2 }, g);
      s('line', { x1: x - 8, y1: y - 88, x2: x - 4, y2: y - 88, stroke: '#fff', 'stroke-width': 1.5 }, g);
    } else {
      s('circle', { cx: x + 5 * dir, cy: y - 85, r: 1.9, fill: '#222' }, g);                           // an eye: no glasses
      s('path', { d: 'M' + (x + 2 * dir) + ' ' + (y - 90) + ' h' + 6 * dir, stroke: hairC, 'stroke-width': 1.5 }, g);   // eyebrow
    }
    if (o.mouth === 'open') s('ellipse', { cx: x + 6 * dir, cy: y - 77, rx: 3, ry: 2.5, fill: '#7a2a2a' }, g);
    else s('path', { d: 'M' + (x + 2 * dir) + ' ' + (y - 78) + ' q' + 3 * dir + ' 3 ' + 7 * dir + ' 0', fill: 'none', stroke: '#7a2a2a', 'stroke-width': 1.5 }, g);
    return g;
  }

  // ── step 2: spot the danger ─────────────────────────────────────────────
  // 7 dangers and 3 safe things. Each is a tappable group; its words say why.
  const SPOTS = [
    { id: 'goggles', bad: true, label: 'The student at the drill press',
      say: 'No safety glasses! Always wear them when you use a machine.' },
    { id: 'talk', bad: true, label: 'The student talking to the drill press user',
      say: 'Too close, and talking to a machine user! Stand 4 feet away and wait until they are done.' },
    { id: 'hair', bad: true, label: 'The student at the belt sander',
      say: 'Long hair and hoodie strings near the sander! They can get pulled in. Tie back hair. Tuck in strings.' },
    { id: 'saw', bad: true, label: 'The student carrying a saw',
      say: 'The saw blade points up! Carry sharp tools pointing down.' },
    { id: 'knife', bad: true, label: 'The student cutting cardboard',
      say: 'The knife cuts toward the student’s own body! Always cut away from yourself and others.' },
    { id: 'floor', bad: true, label: 'The floor in the middle of the room',
      say: 'Glue and wood scraps on the floor. Someone could slip! Clean up your area.' },
    { id: 'throw', bad: true, label: 'The two students on the right',
      say: 'Throwing things in the shop! Goofing around causes accidents.' },
    { id: 'miter', bad: false, label: 'The student cutting at the miter box',
      say: 'This one is safe. Safety glasses on, and the wood is clamped down.' },
    { id: 'rack', bad: false, label: 'The tool rack on the wall',
      say: 'This one is safe. The tools are put away where they belong.' },
    { id: 'aid', bad: false, label: 'The first aid kit',
      say: 'This one is safe. That is the first aid kit. Tell Mr. Cap if you get hurt.' }
  ];
  const BAD_N = SPOTS.filter(function (x) { return x.bad; }).length;
  const SCENE_W = 800, SCENE_H = 440;

  function drawScene(svgEl, hot) {
    const W = SCENE_W, H = SCENE_H, FL = 300, WALL = 238;
    // ── the room ──
    s('rect', { x: 0, y: 0, width: W, height: H, fill: '#1c1233' }, svgEl);
    s('rect', { x: 0, y: 0, width: W, height: WALL, fill: '#2a1d4a' }, svgEl);                       // back wall
    for (let i = 0; i < 9; i++) s('line', { x1: 0, y1: 26 + i * 26, x2: W, y2: 26 + i * 26, stroke: '#30224f', 'stroke-width': 1 }, svgEl);   // block wall
    s('rect', { x: 0, y: WALL, width: W, height: H - WALL, fill: '#3b2f55' }, svgEl);                  // floor
    for (let i = 0; i < 16; i++) s('line', { x1: i * 60 - 60, y1: H, x2: i * 60, y2: WALL, stroke: '#463a63', 'stroke-width': 2 }, svgEl);
    s('rect', { x: 0, y: WALL - 6, width: W, height: 8, fill: '#1f1538' }, svgEl);                     // baseboard
    // window
    s('rect', { x: 22, y: 10, width: 132, height: 62, rx: 4, fill: '#5b4a80' }, svgEl);
    s('rect', { x: 28, y: 16, width: 120, height: 50, fill: '#8fd0f5' }, svgEl);
    s('rect', { x: 28, y: 50, width: 120, height: 16, fill: '#7cc47c' }, svgEl);
    s('circle', { cx: 128, cy: 28, r: 8, fill: '#ffe27a' }, svgEl);
    s('path', { d: 'M40 38 q10 -10 20 0 q8 -6 14 2 h-34 z', fill: '#fff', opacity: 0.85 }, svgEl);
    s('rect', { x: 86, y: 16, width: 4, height: 50, fill: '#5b4a80' }, svgEl);
    s('rect', { x: 28, y: 39, width: 120, height: 3, fill: '#5b4a80' }, svgEl);
    s('rect', { x: 18, y: 70, width: 140, height: 6, rx: 2, fill: '#6b5a8e' }, svgEl);
    // safety poster
    s('rect', { x: 178, y: 28, width: 92, height: 88, rx: 4, fill: '#f5c400', stroke: '#b38f00', 'stroke-width': 2 }, svgEl);
    s('text', { x: 224, y: 52, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 900, fill: '#1c1233' }, svgEl, 'SAFETY');
    s('text', { x: 224, y: 70, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 900, fill: '#1c1233' }, svgEl, 'FIRST');
    s('rect', { x: 200, y: 82, width: 48, height: 16, rx: 8, fill: '#7ad7ff', stroke: '#1b6fa0', 'stroke-width': 2.5 }, svgEl);
    s('line', { x1: 224, y1: 82, x2: 224, y2: 98, stroke: '#1b6fa0', 'stroke-width': 2.5 }, svgEl);
    // clock
    s('circle', { cx: 512, cy: 58, r: 22, fill: '#f4f4f4', stroke: '#4b5563', 'stroke-width': 4 }, svgEl);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; s('line', { x1: 512 + Math.cos(a) * 16, y1: 58 + Math.sin(a) * 16, x2: 512 + Math.cos(a) * 19, y2: 58 + Math.sin(a) * 19, stroke: '#4b5563', 'stroke-width': 1.5 }, svgEl); }
    s('line', { x1: 512, y1: 58, x2: 512, y2: 44, stroke: '#111', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, svgEl);
    s('line', { x1: 512, y1: 58, x2: 522, y2: 64, stroke: '#111', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, svgEl);
    // goggles station (a shelf of safety glasses)
    s('rect', { x: 560, y: 80, width: 110, height: 8, rx: 2, fill: '#a0763c' }, svgEl);
    for (let i = 0; i < 4; i++) s('rect', { x: 566 + i * 26, y: 68, width: 22, height: 10, rx: 5, fill: '#7ad7ff', stroke: '#1b6fa0', 'stroke-width': 2 }, svgEl);
    s('text', { x: 615, y: 102, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 800, fill: '#c8b8ea' }, svgEl, 'SAFETY GLASSES');
    // outlet + the drill press cord
    s('rect', { x: 18, y: 196, width: 12, height: 18, rx: 2, fill: '#e5e7eb' }, svgEl);
    s('path', { d: 'M30 206 q12 4 14 30 q2 30 20 50', fill: 'none', stroke: '#111827', 'stroke-width': 3 }, svgEl);

    // ── tool rack (safe) ──
    let g = hot('rack');
    s('rect', { x: 298, y: 26, width: 176, height: 92, rx: 6, fill: '#a0763c', stroke: '#6e4f22', 'stroke-width': 3 }, g);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) s('circle', { cx: 310 + c * 17, cy: 38 + r * 21, r: 2, fill: '#6e4f22' }, g);
    // hammer
    s('rect', { x: 318, y: 46, width: 6, height: 54, rx: 2, fill: '#8b5a2b' }, g); s('rect', { x: 308, y: 40, width: 26, height: 10, rx: 2, fill: '#6b7280' }, g);
    // screwdrivers
    s('rect', { x: 344, y: 40, width: 8, height: 24, rx: 3, fill: '#d24b4b' }, g); s('rect', { x: 347, y: 64, width: 2, height: 30, fill: '#c9ced6' }, g);
    s('rect', { x: 358, y: 40, width: 8, height: 24, rx: 3, fill: '#e8b93b' }, g); s('rect', { x: 361, y: 64, width: 2, height: 24, fill: '#c9ced6' }, g);
    // wrench
    s('path', { d: 'M380 44 a8 8 0 1 1 8 0 v48 a4 4 0 0 1 -8 0 z', fill: '#9ca3af' }, g); s('circle', { cx: 384, cy: 40, r: 3.5, fill: '#a0763c' }, g);
    // pliers
    s('path', { d: 'M404 40 l6 26 l-4 28 M418 40 l-6 26 l4 28', fill: 'none', stroke: '#4b5563', 'stroke-width': 4, 'stroke-linecap': 'round' }, g);
    s('path', { d: 'M406 70 l-2 26 M416 70 l2 26', stroke: '#2563eb', 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
    // tape measure + square
    s('rect', { x: 430, y: 42, width: 26, height: 24, rx: 6, fill: '#f5c400', stroke: '#b38f00', 'stroke-width': 2 }, g); s('circle', { cx: 443, cy: 54, r: 5, fill: '#1f2937' }, g);
    s('path', { d: 'M430 76 h32 v6 h-26 v20 h-6 z', fill: '#c9ced6' }, g);

    // ── first aid kit (safe) ──
    g = hot('aid');
    s('rect', { x: 706, y: 40, width: 66, height: 52, rx: 7, fill: '#f4f4f4', stroke: '#2d8a4e', 'stroke-width': 3 }, g);
    s('rect', { x: 731, y: 50, width: 16, height: 32, fill: '#2d8a4e' }, g);
    s('rect', { x: 723, y: 58, width: 32, height: 16, fill: '#2d8a4e' }, g);
    s('rect', { x: 726, y: 34, width: 26, height: 7, rx: 3, fill: '#2d8a4e' }, g);
    s('text', { x: 739, y: 108, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 800, fill: '#c8b8ea' }, g, 'FIRST AID');

    // ── drill press + its user with no glasses (danger) ──
    g = hot('goggles');
    s('rect', { x: 46, y: FL - 10, width: 84, height: 12, rx: 3, fill: '#4b5563' }, g);               // base
    s('rect', { x: 64, y: 108, width: 11, height: FL - 118, fill: '#6b7280' }, g);                    // column
    s('rect', { x: 66, y: 108, width: 3, height: FL - 118, fill: '#9ca3af' }, g);
    s('rect', { x: 50, y: 82, width: 40, height: 26, rx: 10, fill: '#9ca3af' }, g);                  // motor
    s('rect', { x: 56, y: 100, width: 76, height: 44, rx: 9, fill: '#d24b4b' }, g);                  // belt cover + head
    s('rect', { x: 56, y: 100, width: 76, height: 10, rx: 5, fill: '#e26a6a' }, g);
    s('circle', { cx: 70, cy: 128, r: 5, fill: '#22c55e', stroke: '#14532d', 'stroke-width': 1.5 }, g);   // the switch is on
    s('rect', { x: 104, y: 144, width: 8, height: 14, fill: '#9ca3af' }, g);                          // chuck
    s('path', { d: 'M104 158 h8 l-3 6 h-2 z', fill: '#6b7280' }, g);
    s('rect', { x: 107, y: 164, width: 2, height: 18, fill: '#e5e7eb' }, g);                          // bit
    [[24, -10], [18, 16], [-4, 20]].forEach(function (d) { s('line', { x1: 124, y1: 150, x2: 124 + d[0], y2: 150 + d[1], stroke: '#374151', 'stroke-width': 3, 'stroke-linecap': 'round' }, g); s('circle', { cx: 124 + d[0], cy: 150 + d[1], r: 3.5, fill: '#111827' }, g); });   // feed handle
    s('rect', { x: 75, y: 198, width: 10, height: 6, fill: '#6b7280' }, g);                           // table arm
    s('rect', { x: 82, y: 196, width: 56, height: 8, rx: 2, fill: '#6b7280' }, g);                    // table
    s('rect', { x: 90, y: 186, width: 40, height: 10, fill: '#e0b97a' }, g);                          // wood
    s('path', { d: 'M90 182 h-6 v20 h6', fill: 'none', stroke: '#2563eb', 'stroke-width': 3 }, g);    // clamp
    for (let i = 0; i < 6; i++) s('circle', { cx: 100 + i * 5 + (i % 2) * 3, cy: 182 - (i % 3) * 3, r: 1.3, fill: '#f5deb3' }, g);   // chips flying
    person(g, 160, FL, { face: -1, shirt: '#22a06b', arms: [[26, -36], [18, 20]] });

    // ── a friend right next to the user, talking (danger) ──
    g = hot('talk');
    person(g, 210, FL, { face: -1, shirt: '#e0629a', hairColor: '#111', mouth: 'open', arms: [[14, -4], [6, 30]] });
    s('path', { d: 'M206 146 h96 a9 9 0 0 1 9 9 v26 a9 9 0 0 1 -9 9 h-62 l-14 14 v-14 h-20 a9 9 0 0 1 -9 -9 v-26 a9 9 0 0 1 9 -9 z', fill: '#fff' }, g);
    s('text', { x: 254, y: 166, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#222' }, g, 'Hey! Look at');
    s('text', { x: 254, y: 181, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#222' }, g, 'this!');

    // ── bench + miter box student with glasses (safe) ──
    g = hot('miter');
    s('rect', { x: 318, y: 228, width: 142, height: 12, fill: '#a0763c' }, g);
    s('rect', { x: 318, y: 228, width: 142, height: 3, fill: '#c08a48' }, g);
    s('rect', { x: 324, y: 240, width: 8, height: FL - 240, fill: '#6e4f22' }, g);
    s('rect', { x: 446, y: 240, width: 8, height: FL - 240, fill: '#6e4f22' }, g);
    s('rect', { x: 324, y: 270, width: 130, height: 5, fill: '#6e4f22' }, g);                         // shelf rail
    s('rect', { x: 336, y: 212, width: 74, height: 16, rx: 2, fill: '#f5c400' }, g);                  // miter box
    s('rect', { x: 366, y: 212, width: 4, height: 16, fill: '#b38f00' }, g);                          // the slot
    s('rect', { x: 326, y: 206, width: 98, height: 7, fill: '#e0b97a' }, g);                          // wood strip
    s('path', { d: 'M336 192 v36 h16 v-6 h-8 v-30 z', fill: '#374151' }, g);                          // clamp
    s('rect', { x: 330, y: 190, width: 26, height: 5, rx: 2, fill: '#2563eb' }, g);
    s('path', { d: 'M360 170 l10 42 l6 -2 l-10 -42 z', fill: '#c9ced6', stroke: '#6b7280', 'stroke-width': 1 }, g);   // saw blade in the slot
    s('rect', { x: 354, y: 160, width: 16, height: 12, rx: 3, fill: '#8b4513', transform: 'rotate(-15 362 166)' }, g);
    s('path', { d: 'M380 226 q8 -4 14 2', fill: 'none', stroke: '#f5deb3', 'stroke-width': 3, 'stroke-linecap': 'round' }, g);   // sawdust
    person(g, 400, FL, { goggles: true, shirt: '#f59e0b', face: -1, arms: [[30, -40], [26, -20]] });

    // ── belt sander + long loose hair and hoodie strings (danger) ──
    g = hot('hair');
    s('rect', { x: 476, y: 236, width: 74, height: 10, fill: '#a0763c' }, g);                        // small bench
    s('rect', { x: 482, y: 246, width: 7, height: FL - 246, fill: '#6e4f22' }, g);
    s('rect', { x: 537, y: 246, width: 7, height: FL - 246, fill: '#6e4f22' }, g);
    s('rect', { x: 482, y: 222, width: 52, height: 14, rx: 3, fill: '#1d4ed8' }, g);                  // sander body
    s('rect', { x: 484, y: 206, width: 48, height: 16, rx: 8, fill: '#374151' }, g);                  // the belt
    s('rect', { x: 488, y: 209, width: 40, height: 10, rx: 5, fill: '#9a7b52' }, g);
    s('circle', { cx: 492, cy: 214, r: 3, fill: '#111' }, g); s('circle', { cx: 524, cy: 214, r: 3, fill: '#111' }, g);
    s('path', { d: 'M486 206 q-8 -6 -2 -12 q4 4 10 0', fill: 'none', stroke: '#f5deb3', 'stroke-width': 2, opacity: 0.8 }, g);   // dust
    person(g, 552, FL, { face: -1, shirt: '#14b8a6', hair: 'loose', hairColor: '#6b3e1e', hoodie: true, arms: [[30, -14], [24, -18]] });

    // ── student carrying a saw, blade up (danger) ──
    g = hot('saw');
    person(g, 606, FL + 12, { shirt: '#8b5cf6', arms: [[-2, 30], [12, -6]] });
    s('rect', { x: 612, y: FL - 62, width: 14, height: 11, rx: 3, fill: '#8b4513' }, g);             // handle
    s('path', { d: 'M614 ' + (FL - 62) + ' l6 -62 l9 0 l-2 62 z', fill: '#c9ced6', stroke: '#6b7280', 'stroke-width': 1 }, g);   // blade, pointing UP
    for (let i = 0; i < 9; i++) s('path', { d: 'M' + (620 - i * 0.1 + i * 0.68) + ' ' + (FL - 122 + i * 6.6) + ' l-3 3 l3 3', fill: 'none', stroke: '#6b7280', 'stroke-width': 1 }, g);   // teeth

    // ── two students throwing a ball (danger) ──
    g = hot('throw');
    person(g, 670, FL + 34, { shirt: '#0ea5e9', face: 1, mouth: 'open', arms: [[-6, 30], [6, -34]] });
    person(g, 762, FL + 34, { shirt: '#ef4444', face: -1, hairColor: '#7a4a1a', mouth: 'open', arms: [[-2, -30], [8, -34]] });
    s('path', { d: 'M682 ' + (FL - 70) + ' q38 -70 72 -6', fill: 'none', stroke: '#ffd27a', 'stroke-width': 2, 'stroke-dasharray': '5 5' }, g);
    s('circle', { cx: 718, cy: FL - 104, r: 9, fill: '#f97316' }, g);
    s('path', { d: 'M709 ' + (FL - 104) + ' h18 M718 ' + (FL - 113) + ' v18', stroke: '#7c2d12', 'stroke-width': 1.5 }, g);

    // ── spill + scraps on the floor (danger) ──
    g = hot('floor');
    s('path', { d: 'M258 382 q34 -24 80 -6 q34 12 12 26 q-46 20 -92 -2 q-14 -8 0 -18 z', fill: '#f8f6e8', opacity: 0.92 }, g);
    s('ellipse', { cx: 300, cy: 380, rx: 22, ry: 5, fill: '#fff', opacity: 0.7 }, g);               // shine
    s('path', { d: 'M352 364 l-6 -18 h20 l-6 18 z', fill: '#f4f4f4', stroke: '#9ca3af', 'stroke-width': 1.5, transform: 'rotate(70 356 360)' }, g);   // tipped glue bottle
    s('rect', { x: 360, y: 350, width: 8, height: 6, fill: '#f97316', transform: 'rotate(70 356 360)' }, g);
    s('rect', { x: 372, y: 392, width: 34, height: 8, rx: 1, fill: '#e0b97a', transform: 'rotate(18 389 396)' }, g);
    s('rect', { x: 232, y: 398, width: 24, height: 7, rx: 1, fill: '#e0b97a', transform: 'rotate(-25 244 401)' }, g);
    s('rect', { x: 330, y: 414, width: 20, height: 6, rx: 1, fill: '#e0b97a' }, g);

    // ── cutting cardboard toward a hand (danger) ──
    g = hot('knife');
    s('rect', { x: 34, y: 362, width: 150, height: 10, fill: '#a0763c' }, g);                        // low table
    s('rect', { x: 40, y: 372, width: 8, height: 60, fill: '#6e4f22' }, g);
    s('rect', { x: 170, y: 372, width: 8, height: 60, fill: '#6e4f22' }, g);
    s('rect', { x: 44, y: 350, width: 84, height: 12, fill: '#c49a6c', stroke: '#8b6a3e', 'stroke-width': 1 }, g);   // cardboard
    s('path', { d: 'M52 356 h52', stroke: '#8b6a3e', 'stroke-width': 1, 'stroke-dasharray': '4 3' }, g);
    s('rect', { x: 92, y: 342, width: 20, height: 7, rx: 3, fill: '#f5c400' }, g);                   // knife handle
    s('path', { d: 'M92 343 l-14 3 l14 3 z', fill: '#e5e7eb', stroke: '#6b7280', 'stroke-width': 1 }, g);   // blade, pulled toward the body
    person(g, 146, 438, { face: -1, shirt: '#f43f5e', hairColor: '#111', arms: [[24, -10], [32, -28]] });
    s('path', { d: 'M70 330 H120', fill: 'none', stroke: '#ff6b6b', 'stroke-width': 3 }, g);           // the cut goes toward the student
    s('path', { d: 'M112 323 l9 7 l-9 7', fill: 'none', stroke: '#ff6b6b', 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
  }
  // the box around each spot (for its tap area and the ring), in the drawing's units
  const BOX = { rack: [292, 20, 188, 104], aid: [700, 28, 78, 88], goggles: [40, 76, 136, 228], talk: [184, 140, 134, 166],
                miter: [312, 156, 156, 150], hair: [468, 168, 104, 138], saw: [584, 114, 52, 204], throw: [646, 180, 148, 160],
                floor: [222, 340, 194, 86], knife: [28, 314, 160, 122] };

  function spotStep(el, api) {
    wordFirst(api, el, 'hazard', 'something that could hurt someone.');
    const found = {};
    const svgEl = s('svg', { viewBox: '0 0 ' + SCENE_W + ' ' + SCENE_H, class: 'mf-scene', role: 'group', 'aria-label': 'A busy tech room. Tap each person or thing to check it.' });
    el.appendChild(svgEl);
    const rings = {};
    function hot(id) {
      const spot = SPOTS.find(function (x) { return x.id === id; }), b = BOX[id];
      const g = s('g', { class: 'mf-hot', tabindex: 0, role: 'button', 'aria-label': spot.label }, svgEl);
      s('rect', { x: b[0], y: b[1], width: b[2], height: b[3], fill: 'transparent' }, g);
      const inner = s('g', {}, g);
      rings[id] = s('rect', { class: 'mf-ring', x: b[0], y: b[1], width: b[2], height: b[3], rx: 12, fill: 'none', stroke: 'transparent', 'stroke-width': 4 }, g);
      function pick() { check(spot); }
      g.addEventListener('click', pick);
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      return inner;
    }
    drawScene(svgEl, hot);
    const count = h('p', { class: 'mf-found', 'aria-live': 'polite' });
    const say = h('p', { class: 'mf-say', 'aria-live': 'polite', text: 'Tap a person or a thing in the picture to check it.' });
    el.appendChild(count);
    el.appendChild(say);
    function update() {
      const n = Object.keys(found).length;
      count.textContent = '⚠️ Hazards found: ' + n + ' of ' + BAD_N;
      if (n === BAD_N) api.done('You found all ' + BAD_N + ' hazards!');
    }
    function check(spot) {
      say.textContent = (spot.bad ? '⚠️ Hazard! ' : '✅ ') + spot.say;
      say.className = 'mf-say ' + (spot.bad ? 'bad' : 'good');
      if (spot.bad) {
        found[spot.id] = true;
        rings[spot.id].setAttribute('stroke', '#ff5050');
      } else {
        rings[spot.id].setAttribute('stroke', '#40e080');
        rings[spot.id].setAttribute('stroke-dasharray', '8 6');
      }
      update();
    }
    update();
  }

  // ── step 1: the 4-foot safety zone ──────────────────────────────────────
  function zoneStep(el, api) {
    wordFirst(api, el, 'safety zone', 'the space around a machine user. Stay out of it while they work.');
    const MAX = 8;
    const svgEl = s('svg', { viewBox: '0 0 640 230', class: 'mf-scene', role: 'img', 'aria-label': 'A student uses the drill press. You stand some feet away.' });
    el.appendChild(svgEl);
    const X0 = 150, PX = 52, FL = 190;                                  // the drill press user stands at X0; 52 px = 1 ft
    function paint(ft) {
      svgEl.textContent = '';
      s('rect', { x: 0, y: 0, width: 640, height: 230, fill: '#1c1233' }, svgEl);
      s('rect', { x: X0, y: FL - 150, width: 4 * PX, height: 150, fill: ft < 4 ? 'rgba(255,80,80,0.22)' : 'rgba(255,80,80,0.12)' }, svgEl);
      s('text', { x: X0 + 2 * PX, y: FL - 132, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800, fill: '#ff8080' }, svgEl, 'SAFETY ZONE: 4 FEET');
      s('line', { x1: 20, y1: FL, x2: 620, y2: FL, stroke: '#4a3a6a', 'stroke-width': 3 }, svgEl);
      // drill press
      s('rect', { x: 50, y: FL - 8, width: 70, height: 10, rx: 3, fill: '#4b5563' }, svgEl);
      s('rect', { x: 62, y: FL - 140, width: 10, height: 132, fill: '#6b7280' }, svgEl);
      s('rect', { x: 54, y: FL - 146, width: 64, height: 34, rx: 8, fill: '#d24b4b' }, svgEl);
      s('rect', { x: 78, y: FL - 70, width: 48, height: 7, rx: 2, fill: '#6b7280' }, svgEl);
      person(svgEl, X0, FL, { face: -1, goggles: true, shirt: '#22a06b' });
      // you
      const youX = X0 + ft * PX;
      const g = s('g', {}, svgEl);
      person(g, youX, FL, { face: -1, shirt: ft < 4 ? '#ef4444' : '#5b7cfa' });
      s('text', { x: youX, y: FL - 104, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: '#ffffff' }, svgEl, 'YOU');
      // the feet ruler
      for (let i = 0; i <= MAX; i++) {
        const x = X0 + i * PX;
        s('line', { x1: x, y1: FL + 6, x2: x, y2: FL + 16, stroke: '#c8b8ea', 'stroke-width': 2 }, svgEl);
        s('text', { x: x, y: FL + 32, 'text-anchor': 'middle', 'font-size': 13, fill: '#c8b8ea' }, svgEl, i + ' ft');
      }
    }
    const row = h('div', { class: 'mf-zone-row' });
    const lab = h('label', { for: 'mf-zone', text: 'How far away do you stand? ', style: 'font-weight:700' });
    const input = h('input', { type: 'range', id: 'mf-zone', min: 1, max: MAX, step: 1, value: 1, style: 'flex:1;min-width:180px' });
    const val = h('span', { class: 'sl-val', style: 'font-weight:800' });
    row.appendChild(lab); row.appendChild(input); row.appendChild(val);
    el.appendChild(row);
    const say = h('p', { class: 'mf-say', 'aria-live': 'polite' });
    el.appendChild(say);
    function show() {
      const ft = +input.value;
      val.textContent = ft + (ft === 1 ? ' foot' : ' feet');
      input.setAttribute('aria-valuetext', val.textContent);
      paint(ft);
      if (ft < 4) { say.className = 'mf-say bad'; say.textContent = '🚫 Too close! You are inside the safety zone. Move back.'; }
      else { say.className = 'mf-say good'; say.textContent = '✅ Good! ' + ft + ' feet is outside the safety zone. Wait here until they are done.'; api.done('You stayed out of the safety zone!'); }
    }
    input.addEventListener('input', show);
    show();
  }

  // ── step 3: the tools in this project ───────────────────────────────────
  const TOOLS = [
    { name: 'Miter box and saw', icon: 'miter', rules: ['Clamp the wood so it can’t move.', 'Keep your fingers away from the saw teeth.', 'Carry the saw with the blade pointing down.'] },
    { name: 'Drill press', icon: 'drill', rules: ['Safety glasses on. Hair tied back. No loose sleeves.', 'Clamp the wood. Never hold it with your hand.', 'Wait for the bit to stop before you touch it.', 'Everyone else stands 4 feet away.'] },
    { name: 'Hoop bender', icon: 'hoop', rules: ['Keep your fingers out of the pinch spot when you bend.', 'Wire ends are sharp. Point them away from people.'] },
    { name: 'Wood glue', icon: 'glue', rules: ['Use a small amount. Wipe up drips right away.', 'Keep it away from your eyes. Wash your hands after.'] },
    { name: 'C-clamp', icon: 'clamp', rules: ['Tighten it until the wood can’t move.', 'Take it off and put it away when you are done.'] }
  ];
  function toolIcon(kind) {
    const v = s('svg', { viewBox: '0 0 40 40', width: 40, height: 40, 'aria-hidden': 'true' });
    if (kind === 'miter') { s('rect', { x: 4, y: 24, width: 32, height: 10, rx: 2, fill: '#f5c400' }, v); s('rect', { x: 18, y: 4, width: 4, height: 26, fill: '#c9ced6', transform: 'rotate(-15 20 17)' }, v); }
    if (kind === 'drill') { s('rect', { x: 8, y: 34, width: 24, height: 4, fill: '#4b5563' }, v); s('rect', { x: 11, y: 6, width: 4, height: 28, fill: '#6b7280' }, v); s('rect', { x: 8, y: 4, width: 24, height: 12, rx: 3, fill: '#d24b4b' }, v); s('rect', { x: 26, y: 16, width: 2, height: 10, fill: '#e5e7eb' }, v); }
    if (kind === 'hoop') { s('circle', { cx: 20, cy: 20, r: 12, fill: 'none', stroke: '#f97316', 'stroke-width': 4 }, v); s('line', { x1: 32, y1: 20, x2: 38, y2: 20, stroke: '#f97316', 'stroke-width': 4 }, v); }
    if (kind === 'glue') { s('rect', { x: 12, y: 12, width: 16, height: 24, rx: 4, fill: '#f4f4f4' }, v); s('path', { d: 'M16 12 l4 -9 l4 9 z', fill: '#f59e0b' }, v); s('rect', { x: 14, y: 20, width: 12, height: 8, fill: '#f59e0b' }, v); }
    if (kind === 'clamp') { s('path', { d: 'M8 6 h18 v6 h-12 v16 h12 v6 h-18 z', fill: '#374151' }, v); s('rect', { x: 26, y: 8, width: 4, height: 24, fill: '#9ca3af' }, v); }
    return v;
  }
  function toolsStep(el, api) {
    const grid = h('div', { class: 'mf-tools' });
    const opened = {};
    TOOLS.forEach(function (t, i) {
      const list = h('ul', { hidden: '' });
      t.rules.forEach(function (r) { list.appendChild(h('li', { text: r })); });
      const tap = h('span', { class: 'mf-tool-tap', text: 'Tap to see rules' });
      const head = h('div', { class: 'mf-tool-head' }, [toolIcon(t.icon), h('span', { text: t.name }), tap]);
      const card = h('button', { type: 'button', class: 'mf-tool', 'aria-expanded': 'false' }, [head, list]);
      card.addEventListener('click', function () {
        const open = list.hidden;
        list.hidden = !open;
        card.setAttribute('aria-expanded', String(open));
        card.classList.toggle('open', open);
        tap.textContent = open ? '✓' : 'Tap to see rules';
        if (open) opened[i] = true;
        if (Object.keys(opened).length === TOOLS.length) api.done('You checked the rules for every tool!');
      });
      grid.appendChild(card);
    });
    el.appendChild(grid);
    api.ui.note(el, 'tip', '📝 Your portfolio asks for <strong>two safety rules for each tool</strong>. These cards are a great place to find them.');
  }

  SailLab.register({
    id: 'safety',
    num: 1,
    title: 'Safety Recap',
    icon: '🥽',
    blurb: 'You will use real tools to build your game. Let’s review how to stay safe.',
    minutes: 10,
    closed: window.MFG_LOCKED === true,        // locked for students (teachers can still open it): see manufacturing-lab.html
    steps: [
      {
        title: 'Our shop safety rules',
        job: 'Read the safety rules. The gold one is Mr. Cap’s favorite!',
        html: '<p>You learned these rules at the start of the year. Now you will use real tools, so let’s review them.</p>',
        render: function (el) {
          const ul = h('ul', { class: 'mf-rules' });
          RULES.forEach(function (r) {
            ul.appendChild(h('li', { class: r[2] ? 'mf-star' : '' }, [h('span', { class: 'mf-ico', 'aria-hidden': 'true', text: r[0] }),
              h('span', {}, [r[2] ? h('strong', { text: '⭐ Mr. Cap’s favorite: ' }) : '', r[1]])]));
          });
          el.appendChild(ul);
        }
      },
      {
        title: 'Mr. Cap’s favorite rule: 4 feet',
        challenge: 'Your friend is using the drill press. Find a safe place to stand.',
        todo: ['Move the slider to step back.', 'Stop when you are out of the red zone.'],
        html: '<p>When someone uses a power tool, <strong>stand 4 feet away</strong>. Don’t talk to them until they are done. ' +
              'If you bump or distract them, they could get hurt.</p>',
        render: zoneStep
      },
      {
        title: 'Spot the hazards',
        challenge: 'Find all 7 hazards in this tech room.',
        todo: ['Tap a person or a thing to check it.', 'A red box means you found a hazard.', 'Keep going until you find all 7.'],
        render: spotStep
      },
      {
        title: 'Tools for this project',
        challenge: 'Tap each tool to see its safety rules.',
        todo: ['Tap a tool card.', 'Read its rules.', 'Do this for all 5 tools.'],
        html: '<p>You will use these tools to build your basketball game. Each tool has its own rules.</p>',
        render: toolsStep
      }
    ],
    // Options in each question are about the same length, so the longest one is no clue.
    quiz: [
      { q: 'Someone is using the drill press. How far away should you stand?', options: ['1 foot', '2 feet', '4 feet', 'Right next to them'], answer: 2, step: 1,
        why: 'Stand 4 feet away. That is the safety zone. It is Mr. Cap’s favorite rule!',
        whyNot: ['1 foot is inside the safety zone. Stand 4 feet away.', '2 feet is still too close. Stand 4 feet away.', '', 'Right next to them is the most dangerous spot. Stand 4 feet away.'],
        hint: 'Think about Mr. Cap’s favorite rule.' },
      { q: 'When must you wear safety glasses?', options: ['Only when the teacher says so', 'When you use a machine', 'Only on the first day', 'Never in this class'], answer: 1, step: 0,
        why: 'Wear safety glasses any time you use a machine, or do anything that could hurt your eyes.',
        whyNot: ['Don’t wait to be told. Wear them every time you use a machine.', '', 'Safety glasses are for every day you use machines.', 'You must wear them when you use machines.'],
        hint: 'Look at the 🥽 rule.' },
      { q: 'Your friend is using a machine. You have a question. What should you do?', options: ['Wait until they are done', 'Tap them on the shoulder', 'Yell so they can hear you', 'Turn off the machine'], answer: 0, step: 1,
        why: 'Never talk to someone using a machine. Wait until they are done.',
        whyNot: ['', 'Tapping them could make them slip and get hurt.', 'Yelling can startle them. Wait until they are done.', 'Never touch a machine someone else is using.'],
        hint: 'A machine user needs to pay attention. When is it safe to talk?' },
      { q: 'How should you carry a saw?', options: ['Blade pointing up', 'Blade pointing down', 'Swinging at your side', 'Over your head'], answer: 1, step: 2,
        why: 'Carry sharp tools pointing down, so the blade can’t poke anyone.',
        whyNot: ['Pointing up could poke someone’s face.', '', 'Swinging could hit someone walking by.', 'Over your head is risky if you trip.'],
        hint: 'Remember the student with the saw in the hazard picture.' },
      { q: 'You have long hair. You are going to use the drill press. What do you do first?', options: ['Nothing, it is fine', 'Tie it back', 'Put on a hat backwards', 'Hold it with one hand'], answer: 1, step: 3,
        why: 'Tie back long hair so it can’t get caught in the machine.',
        whyNot: ['Long hair can get caught in a spinning drill. Tie it back.', '', 'A hat can fall off. Tie your hair back.', 'You need both hands on the job. Tie your hair back.'],
        hint: 'Look at the drill press rules in the tool cards.' },
      { q: 'A friend asks you to turn on the drill press for them. What do you say?', options: ['Sure, I will do it', 'No, only the user turns it on', 'Only if they are in a hurry', 'Yes, if the teacher is gone'], answer: 1, step: 0,
        why: 'Never turn on a machine for someone else. The person using it turns it on.',
        whyNot: ['Never turn on a machine for someone else.', '', 'Being in a hurry is never a reason to break a safety rule.', 'With no teacher, nobody should use the machine.'],
        hint: 'Look at the 🚫 rule.' },
      { q: 'You drilled a hole. When can you touch the drill bit?', options: ['Right away', 'While it is still spinning', 'After it stops', 'Only with wet hands'], answer: 2, step: 3,
        why: 'Wait for the bit to stop before you touch it.',
        whyNot: ['It may still be spinning or hot. Wait for it to stop.', 'A spinning bit can cut or grab your fingers.', '', 'Wet hands don’t make it safe. Wait for it to stop.'],
        hint: 'Look at the drill press rules in the tool cards.' },
      { q: 'You spilled glue on the floor. What should you do?', options: ['Leave it for later', 'Clean it up right away', 'Cover it with paper', 'Tell a friend to step over it'], answer: 1, step: 2,
        why: 'Clean it up right away so nobody slips.',
        whyNot: ['Someone could slip before later comes.', '', 'Paper on glue is still slippery.', 'Someone else might not see it. Clean it up.'],
        hint: 'Think about the floor in the hazard picture.' },
      { q: 'What causes most accidents in a tech room?', options: ['Broken tools', 'Goofing around', 'Too much light', 'Big tables'], answer: 1, step: 0,
        why: 'Goofing around causes accidents. Act right in the shop.',
        whyNot: ['Broken tools can be a problem, but goofing around causes more accidents.', '', 'Good light helps you work safely.', 'Tables are not the problem. Behavior is.'],
        hint: 'Look at the first rule, and the students throwing the ball.' },
      { q: 'You get a small cut. What do you do?', options: ['Keep working', 'Hide it', 'Tell Mr. Cap right away', 'Wait until class ends'], answer: 2, step: 0,
        why: 'Tell Mr. Cap about any injury, even a small one, so you can get first aid.',
        whyNot: ['Even small cuts need first aid.', 'Never hide an injury. Tell the teacher.', '', 'Don’t wait. Tell Mr. Cap right away.'],
        hint: 'Look at the 🩹 rule.' }
    ]
  });
})();
