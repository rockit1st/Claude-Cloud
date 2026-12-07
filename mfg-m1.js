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

  // ── a simple person for the drawings ── x = feet centre, y = floor line
  function person(g, x, y, o) {
    o = o || {};
    const skin = o.skin || '#f1c27d', shirt = o.shirt || '#5b7cfa', dir = o.face || 1;
    s('rect', { x: x - 9, y: y - 30, width: 7, height: 30, rx: 3, fill: '#2d3557' }, g);            // legs
    s('rect', { x: x + 2, y: y - 30, width: 7, height: 30, rx: 3, fill: '#2d3557' }, g);
    s('rect', { x: x - 13, y: y - 70, width: 26, height: 42, rx: 9, fill: shirt }, g);              // body
    if (o.hair === 'long') s('path', { d: 'M' + (x - 13) + ' ' + (y - 88) + ' q13 -22 26 0 l3 30 q-16 8 -32 0 z', fill: '#6b3e1e' }, g);
    s('circle', { cx: x, cy: y - 84, r: 13, fill: skin }, g);                                        // head
    if (o.hair !== 'long') s('path', { d: 'M' + (x - 13) + ' ' + (y - 86) + ' q13 -20 26 0 q-13 -8 -26 0 z', fill: o.hairColor || '#3a2a1a' }, g);
    if (o.goggles) {
      s('rect', { x: x - 13, y: y - 89, width: 26, height: 8, rx: 4, fill: '#7ad7ff', stroke: '#1b6fa0', 'stroke-width': 2 }, g);
    } else {
      s('circle', { cx: x + 5 * dir, cy: y - 85, r: 1.8, fill: '#222' }, g);                         // an eye: no glasses
    }
    return g;
  }

  // ── step 2: spot the danger ─────────────────────────────────────────────
  // 5 dangers and 3 safe things. Each is a tappable group; its words say why.
  const SPOTS = [
    { id: 'goggles', bad: true, label: 'The student at the drill press',
      say: 'No safety glasses! Always wear them when you use a machine.' },
    { id: 'talk', bad: true, label: 'The student talking to the drill press user',
      say: 'Too close, and talking to a machine user! Stand 4 feet away and wait until they are done.' },
    { id: 'saw', bad: true, label: 'The student carrying a saw',
      say: 'The saw blade points up! Carry sharp tools pointing down.' },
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

  function drawScene(svgEl, hot) {
    const W = 640, H = 400, FL = 300;
    s('rect', { x: 0, y: 0, width: W, height: H, fill: '#1c1233' }, svgEl);
    s('rect', { x: 0, y: 0, width: W, height: 230, fill: '#2a1d4a' }, svgEl);                       // back wall
    s('rect', { x: 0, y: 230, width: W, height: H - 230, fill: '#3b2f55' }, svgEl);                  // floor
    for (let i = 0; i < 12; i++) s('line', { x1: i * 60 - 40, y1: H, x2: i * 60 + 10, y2: 230, stroke: '#463a63', 'stroke-width': 2 }, svgEl);

    // tool rack (safe)
    let g = hot('rack');
    s('rect', { x: 230, y: 28, width: 170, height: 86, rx: 6, fill: '#a0763c', stroke: '#6e4f22', 'stroke-width': 3 }, g);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) s('circle', { cx: 242 + c * 16, cy: 40 + r * 20, r: 2, fill: '#6e4f22' }, g);
    s('rect', { x: 250, y: 46, width: 8, height: 50, rx: 2, fill: '#c9ced6' }, g);                  // hung tools
    s('rect', { x: 246, y: 40, width: 16, height: 10, rx: 2, fill: '#e8b93b' }, g);
    s('path', { d: 'M285 44 h40 v10 h-40 z', fill: '#c9ced6' }, g);
    s('rect', { x: 318, y: 44, width: 14, height: 30, rx: 3, fill: '#d24b4b' }, g);
    s('path', { d: 'M350 44 q16 0 16 16 v22 h-8 v-22 q0 -8 -8 -8 z', fill: '#4b5563' }, g);
    s('rect', { x: 375, y: 44, width: 8, height: 46, rx: 2, fill: '#e8b93b' }, g);

    // first aid kit (safe)
    g = hot('aid');
    s('rect', { x: 560, y: 60, width: 54, height: 42, rx: 6, fill: '#f4f4f4', stroke: '#2d8a4e', 'stroke-width': 3 }, g);
    s('rect', { x: 581, y: 68, width: 12, height: 26, fill: '#2d8a4e' }, g);
    s('rect', { x: 574, y: 75, width: 26, height: 12, fill: '#2d8a4e' }, g);

    // drill press + its user with no glasses (danger)
    g = hot('goggles');
    s('rect', { x: 52, y: FL - 8, width: 70, height: 10, rx: 3, fill: '#4b5563' }, g);               // base
    s('rect', { x: 64, y: 110, width: 10, height: FL - 112, fill: '#6b7280' }, g);                    // column
    s('rect', { x: 56, y: 104, width: 64, height: 40, rx: 8, fill: '#d24b4b' }, g);                   // head
    s('rect', { x: 100, y: 144, width: 6, height: 26, fill: '#9ca3af' }, g);                          // chuck + bit
    s('rect', { x: 102, y: 170, width: 2, height: 16, fill: '#e5e7eb' }, g);
    s('rect', { x: 80, y: 196, width: 50, height: 7, rx: 2, fill: '#6b7280' }, g);                    // table
    s('rect', { x: 88, y: 188, width: 34, height: 8, fill: '#e0b97a' }, g);                           // wood
    person(g, 152, FL, { face: -1, shirt: '#22a06b' });
    s('line', { x1: 140, y1: FL - 60, x2: 122, y2: FL - 140, stroke: '#f1c27d', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);   // hand on the handle

    // a friend right next to the user, talking (danger)
    g = hot('talk');
    person(g, 196, FL, { face: -1, shirt: '#e0629a', hairColor: '#111' });
    s('path', { d: 'M196 168 h86 a8 8 0 0 1 8 8 v24 a8 8 0 0 1 -8 8 h-56 l-12 12 v-12 h-18 a8 8 0 0 1 -8 -8 v-24 a8 8 0 0 1 8 -8 z', fill: '#fff' }, g);
    s('text', { x: 238, y: 190, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#222' }, g, 'Hey! Look at');
    s('text', { x: 238, y: 204, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#222' }, g, 'this!');

    // bench + miter box student with glasses (safe)
    g = hot('miter');
    s('rect', { x: 300, y: 228, width: 130, height: 12, fill: '#a0763c' }, g);
    s('rect', { x: 306, y: 240, width: 8, height: FL - 240, fill: '#6e4f22' }, g);
    s('rect', { x: 416, y: 240, width: 8, height: FL - 240, fill: '#6e4f22' }, g);
    s('rect', { x: 318, y: 214, width: 70, height: 14, rx: 2, fill: '#f5c400' }, g);                  // miter box
    s('rect', { x: 310, y: 208, width: 90, height: 7, fill: '#e0b97a' }, g);                          // wood strip
    s('path', { d: 'M318 196 v34 h14 v-6 h-6 v-28 z', fill: '#374151' }, g);                          // clamp
    s('rect', { x: 352, y: 176, width: 6, height: 36, fill: '#c9ced6', transform: 'rotate(-20 355 194)' }, g);   // saw
    person(g, 370, FL, { goggles: true, shirt: '#f59e0b' });

    // spill + scraps on the floor (danger)
    g = hot('floor');
    s('path', { d: 'M235 352 q30 -22 70 -6 q30 10 10 24 q-40 18 -80 -2 z', fill: '#f8f6e8', opacity: 0.9 }, g);
    s('rect', { x: 320, y: 348, width: 30, height: 8, rx: 1, fill: '#e0b97a', transform: 'rotate(18 335 352)' }, g);
    s('rect', { x: 200, y: 360, width: 22, height: 7, rx: 1, fill: '#e0b97a', transform: 'rotate(-25 211 363)' }, g);
    s('rect', { x: 352, y: 372, width: 18, height: 6, rx: 1, fill: '#e0b97a' }, g);

    // student carrying a saw, blade up (danger)
    g = hot('saw');
    person(g, 470, FL + 10, { shirt: '#8b5cf6' });
    s('line', { x1: 478, y1: FL - 46, x2: 490, y2: FL - 64, stroke: '#f1c27d', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
    s('rect', { x: 484, y: FL - 70, width: 14, height: 10, rx: 3, fill: '#8b4513' }, g);              // handle
    s('path', { d: 'M486 ' + (FL - 70) + ' l6 -60 l8 0 l-2 60 z', fill: '#c9ced6', stroke: '#6b7280', 'stroke-width': 1 }, g);   // blade, pointing UP

    // two students throwing a ball (danger)
    g = hot('throw');
    person(g, 548, FL + 30, { shirt: '#0ea5e9', face: 1 });
    person(g, 612, FL + 30, { shirt: '#ef4444', face: -1, hairColor: '#7a4a1a' });
    s('path', { d: 'M556 ' + (FL - 40) + ' q28 -70 50 -10', fill: 'none', stroke: '#ffd27a', 'stroke-width': 2, 'stroke-dasharray': '5 5' }, g);
    s('circle', { cx: 586, cy: FL - 86, r: 8, fill: '#f97316' }, g);
    s('path', { d: 'M580 ' + (FL - 86) + ' h12 M586 ' + (FL - 92) + ' v12', stroke: '#7c2d12', 'stroke-width': 1.5 }, g);
  }
  // the box around each spot (for its tap area and the ring), in the drawing's units
  const BOX = { rack: [224, 22, 182, 98], aid: [552, 52, 70, 58], goggles: [46, 96, 124, 214], talk: [178, 160, 118, 150],
                miter: [296, 170, 138, 136], floor: [192, 330, 186, 56], saw: [448, 124, 60, 196], throw: [526, 196, 112, 144] };

  function spotStep(el, api) {
    wordFirst(api, el, 'hazard', 'something that could hurt someone.');
    const found = {};
    const svgEl = s('svg', { viewBox: '0 0 640 400', class: 'mf-scene', role: 'group', 'aria-label': 'A busy tech room. Tap each person or thing to check it.' });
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
        challenge: 'Find all 5 hazards in this tech room.',
        todo: ['Tap a person or a thing to check it.', 'A red box means you found a hazard.', 'Keep going until you find all 5.'],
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
