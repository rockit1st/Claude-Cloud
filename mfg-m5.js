// Manufacturing Lab — Module 5: Measuring & Layout
// Layout = measuring and marking the wood before you cut (the build guide's "Measure and mark the base" step).
//   reading a ruler to 1/16 inch: whole inch, 1/2, 1/4, 1/8 and 1/16 inch marks (the longer the line, the bigger the part)
//   measure twice, cut once · a thin pencil mark and a square for a straight cut line · saw on the scrap side of the line
//   template = a pattern you trace, so every part has the same shape
//   template = the wedge template students trace onto their wood (then cut it in the yellow miter box)
//   jig / fixture = a tool that holds your work in the same spot every time (the fixture on the drill press table: every base hole
//   and backboard hole is drilled in exactly the same spot)
// Inches and fractions only (no metric). The Ruler Reading Game (ruler-game.html) is linked as extra practice.
(function () {
  'use strict';
  const h = SailLab.h;
  const NS = 'http://www.w3.org/2000/svg';
  function s(tag, attrs, parent, text) {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function wordFirst(api, el, term, meaning) { const b = api.ui.word(el, term, meaning); el.insertBefore(b, el.firstChild); return b; }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  // n sixteenths of an inch → '2 3/8 in' (fractions in lowest terms)
  function frac(n) {
    const w = Math.floor(n / 16), r = n % 16;
    if (!r) return w + ' in';
    const g = gcd(r, 16), f = (r / g) + '/' + (16 / g);
    return (w ? w + ' ' : '') + f + ' in';
  }
  // the size of the smallest mark that lands on n: 16 = whole inch, 8 = 1/2, 4 = 1/4, 2 = 1/8, 1 = 1/16
  function unit(n) { return n % 16 === 0 ? 16 : n % 8 === 0 ? 8 : n % 4 === 0 ? 4 : n % 2 === 0 ? 2 : 1; }
  const KIND = { 16: 'whole inch', 8: '1/2 inch', 4: '1/4 inch', 2: '1/8 inch', 1: '1/16 inch' };
  const TICK = { 16: 1, 8: 0.72, 4: 0.54, 2: 0.4, 1: 0.27 };   // line length, as a part of the ruler's height
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ── step 0: one inch, up close ──────────────────────────────────────────
  function marksStep(el, api) {
    wordFirst(api, el, 'layout', 'measuring and marking the wood before you cut it.');
    const X0 = 40, IN = 560, RY = 72, RH = 120;
    const v = s('svg', { viewBox: '0 0 640 204', class: 'mf-scene mf-ruler', role: 'img', 'aria-label': 'One inch of a ruler, up close.' });
    el.appendChild(v);
    const say = h('p', { class: 'mf-say', 'aria-live': 'polite', text: 'Tap a button to light up those marks.' });
    const row = h('div', { class: 'mf-zone-row', role: 'group', 'aria-label': 'Kinds of marks' });
    const seen = {};
    const BTN = [
      [16, 'Whole inch', 'The longest lines are the whole inches. They have numbers: 0, 1, 2…'],
      [8, '1/2 inch', 'The next longest line is in the middle. It is 1/2 inch. 2 halves make 1 inch.'],
      [4, '1/4 inch', 'These lines cut the inch into 4 parts: 1/4, 1/2 (2/4), 3/4.'],
      [2, '1/8 inch', 'These lines cut the inch into 8 parts. Count by eighths: 1/8, 1/4, 3/8, 1/2…'],
      [1, '1/16 inch', 'The shortest lines cut the inch into 16 parts. Count them: 1, 2, 3 … 16 sixteenths make 1 inch.']
    ];
    function draw(u) {
      v.textContent = '';
      s('rect', { x: 0, y: 0, width: 640, height: 204, fill: '#1c1233' }, v);
      s('rect', { x: X0 - 22, y: RY, width: IN + 44, height: RH, rx: 6, fill: '#f5d27a', stroke: '#b38f00', 'stroke-width': 2 }, v);
      for (let n = 0; n <= 16; n++) {
        const x = X0 + n * IN / 16, k = unit(n), lit = u && n % u === 0;
        s('line', { x1: x, y1: RY, x2: x, y2: RY + RH * TICK[k] * 0.86, stroke: lit ? '#d6336c' : '#2a1d0a', 'stroke-width': lit ? 6 : (k === 16 ? 4 : 2.5) }, v);
        if (k === 16) s('text', { x: x, y: RY + RH - 8, 'text-anchor': 'middle', 'font-size': 28, 'font-weight': 900, fill: '#2a1d0a' }, v, String(n / 16));
        if (lit && n > 0 && n < 16) {
          const t = u === 1 ? String(n) : frac(n).replace(' in', '');
          s('text', { x: x, y: u === 1 && n % 2 ? 34 : 60, 'text-anchor': 'middle', 'font-size': u === 1 ? 24 : 26, 'font-weight': 800, fill: '#ffd27a' }, v, t);
        }
      }
      if (u === 16) {
        s('text', { x: X0, y: 60, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 800, fill: '#ffd27a' }, v, '0');
        s('text', { x: X0 + IN - 20, y: 60, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 800, fill: '#ffd27a' }, v, '1 inch');
      }
    }
    BTN.forEach(function (b) {
      const btn = h('button', { type: 'button', class: 'mf-chip', 'aria-pressed': 'false', text: b[1] });
      btn.addEventListener('click', function () {
        row.querySelectorAll('.mf-chip').forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
        btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true');
        draw(b[0]);
        v.setAttribute('aria-label', 'One inch of a ruler, up close. The ' + b[1] + ' marks are lit up.');
        say.className = 'mf-say good';
        say.textContent = b[2];
        seen[b[0]] = true;
        if (Object.keys(seen).length === BTN.length) api.done('You saw all 5 kinds of marks!');
      });
      row.appendChild(btn);
    });
    draw(0);
    el.appendChild(row);
    el.appendChild(say);
    api.ui.note(el, 'tip', '<strong>The longer the line, the bigger the part.</strong> Whole inch ➜ 1/2 ➜ 1/4 ➜ 1/8 ➜ 1/16 (the shortest).');
  }

  // ── step 1: the ruler challenge (4 readings to pick, then 1 pencil mark to make) ──
  function rulerStep(el, api) {
    const X0 = 34, IN = 280, RY = 60, RH = 96, MAXN = 32;           // a 2-inch ruler (big enough to read on a phone); 280 px = 1 inch
    const xOf = function (n) { return X0 + n * IN / 16; };
    // round kinds: a half, a quarter, an eighth, a sixteenth (pick), then a mark to make (an eighth or a sixteenth)
    function target(u) {
      const all = [];
      for (let n = 1; n < MAXN; n++) if (unit(n) === u) all.push(n);
      return pick(all);
    }
    const rounds = [{ u: 8 }, { u: 4 }, { u: 2 }, { u: 1 }, { u: pick([2, 1]), mark: true }].map(function (r) { r.n = target(r.u); return r; });
    let at = 0, markN = 0, solved = false;
    const v = s('svg', { viewBox: '0 0 640 176', class: 'mf-scene mf-ruler', role: 'img' });
    const head = h('p', { class: 'mf-found', 'aria-live': 'polite' });
    const q = h('p', { class: 'mf-ruler-q' });
    const choices = h('div', { class: 'mf-zone-row', role: 'group', 'aria-label': 'Pick the reading' });
    const markRow = h('div', { class: 'mf-zone-row mf-mark-row', hidden: '' });
    const readout = h('span', { class: 'mf-readout', 'aria-live': 'polite' });
    const less = h('button', { type: 'button', class: 'mf-chip', 'aria-label': 'Move the mark left 1/16 inch', text: '◀ 1/16' });
    const more = h('button', { type: 'button', class: 'mf-chip', 'aria-label': 'Move the mark right 1/16 inch', text: '1/16 ▶' });
    const check = h('button', { type: 'button', class: 'sl-btn sl-btn-go', text: 'Check my mark' });
    markRow.appendChild(less); markRow.appendChild(readout); markRow.appendChild(more); markRow.appendChild(check);
    const say = h('p', { class: 'mf-say', 'aria-live': 'polite' });
    const next = h('button', { type: 'button', class: 'sl-btn sl-btn-go', text: 'Next ruler →', hidden: '' });
    [head, q, v, choices, markRow, say, next].forEach(function (x) { el.appendChild(x); });

    function draw(n, color, pencil) {
      v.textContent = '';
      s('rect', { x: 0, y: 0, width: 640, height: 176, fill: '#1c1233' }, v);
      s('rect', { x: X0 - 14, y: RY, width: MAXN * IN / 16 + 28, height: RH, rx: 5, fill: '#f5d27a', stroke: '#b38f00', 'stroke-width': 2 }, v);
      for (let k = 0; k <= MAXN; k++) {
        const u = unit(k), x = xOf(k);
        s('line', { x1: x, y1: RY, x2: x, y2: RY + RH * TICK[u] * 0.82, stroke: '#2a1d0a', 'stroke-width': u === 16 ? 3.5 : u === 8 ? 2.6 : 1.8 }, v);
        if (u === 16) s('text', { x: x + (k === 0 ? 8 : k === MAXN ? -8 : 0), y: RY + RH - 6, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 900, fill: '#2a1d0a' }, v, String(k / 16));
      }
      if (n == null) return;
      const x = xOf(n);
      if (pencil) {                                                    // the student's pencil mark
        s('line', { x1: x, y1: RY - 4, x2: x, y2: RY + RH + 4, stroke: color, 'stroke-width': 3 }, v);
        s('path', { d: 'M' + (x - 9) + ' ' + (RY - 26) + ' l9 18 l9 -18 z', fill: color }, v);
        s('text', { x: x, y: RY - 32, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 800, fill: color }, v, '✏️');
      } else {                                                         // the arrow to read
        s('line', { x1: x, y1: 8, x2: x, y2: RY - 16, stroke: color, 'stroke-width': 4, 'stroke-linecap': 'round' }, v);
        s('path', { d: 'M' + x + ' ' + (RY - 1) + ' l-11 -19 h22 z', fill: color }, v);
      }
    }
    function options(n, u) {
      const c = [n + u, n - u, n + 16, n - 16, n + 1, n - 1, n + 2, n - 2].filter(function (x, i, a) { return x > 0 && x < MAXN && x !== n && a.indexOf(x) === i; });
      return shuffle([n].concat(c.slice(0, 2).concat(shuffle(c.slice(2)).slice(0, 1))));
    }
    function hintFor(n) {
      const w = Math.floor(n / 16), r = n % 16;
      return 'Find the number to the LEFT of the arrow: ' + w + '. Then count the small spaces after it. Each one is 1/16 inch. ' +
        'Here it is ' + r + ' sixteenths.';
    }
    function show() {
      const r = rounds[at];
      solved = false;
      next.hidden = true;
      head.textContent = '📏 Ruler ' + (at + 1) + ' of ' + rounds.length;
      choices.textContent = '';
      say.className = 'mf-say';
      if (!r.mark) {
        markRow.hidden = true; choices.hidden = false;
        q.textContent = 'Where does the arrow point? Pick the reading.';
        draw(r.n, '#d6336c');
        v.setAttribute('aria-label', 'A ruler from 0 to 2 inches with an arrow pointing at one mark.');
        say.textContent = 'Tip: this one lands on a ' + KIND[r.u] + ' mark.';
        options(r.n, r.u).forEach(function (n) {
          const b = h('button', { type: 'button', class: 'mf-chip', text: frac(n) });
          b.addEventListener('click', function () {
            if (solved) return;
            if (n === r.n) { solved = true; b.classList.add('placed'); win('✅ Yes! The arrow points to ' + frac(r.n) + '.'); }
            else {
              b.classList.add('shake'); setTimeout(function () { b.classList.remove('shake'); }, 450);
              say.className = 'mf-say bad';
              say.textContent = '🤔 Not ' + frac(n) + '. ' + hintFor(r.n);
            }
          });
          choices.appendChild(b);
        });
      } else {
        choices.hidden = true; markRow.hidden = false;
        markN = 16;
        q.textContent = 'Make a pencil mark at ' + frac(r.n) + '. Tap the ruler, or use the ◀ ▶ buttons.';
        say.textContent = 'You are marking a cut line. Get it exactly right!';
        v.setAttribute('aria-label', 'A ruler from 0 to 2 inches. Tap it to move your pencil mark.');
        moveMark(markN);
      }
    }
    function moveMark(n) {
      markN = Math.max(1, Math.min(MAXN - 1, n));
      draw(markN, '#2563eb', true);
      readout.textContent = 'Your mark: ' + frac(markN);
    }
    v.addEventListener('click', function (e) {
      const r = rounds[at];
      if (!r || !r.mark || solved) return;
      const box = v.getBoundingClientRect();
      const vx = (e.clientX - box.left) / box.width * 640;
      moveMark(Math.round((vx - X0) / IN * 16));
    });
    less.addEventListener('click', function () { if (!solved) moveMark(markN - 1); });
    more.addEventListener('click', function () { if (!solved) moveMark(markN + 1); });
    check.addEventListener('click', function () {
      const r = rounds[at];
      if (solved) return;
      if (markN === r.n) { solved = true; draw(markN, '#2d8a4e', true); win('✅ Perfect! Your mark is right on ' + frac(r.n) + '.'); }
      else {
        say.className = 'mf-say bad';
        say.textContent = '🤔 Your mark is at ' + frac(markN) + '. You need ' + frac(r.n) + '. Move it ' + (markN < r.n ? 'right ▶' : 'left ◀') + ' ' + Math.abs(r.n - markN) + ' sixteenths.';
      }
    });
    function win(t) {
      say.className = 'mf-say good';
      say.textContent = t;
      if (at === rounds.length - 1) { head.textContent = '📏 All 5 rulers read!'; api.done('You read all 5 rulers!'); }
      else next.hidden = false;
    }
    next.addEventListener('click', function () { at++; show(); });
    show();
    api.ui.note(el, 'tip', '🎮 Want more practice? Play the <a href="ruler-game.html" style="color:#00f5ff">Ruler Reading Game</a>.');
  }

  // ── step 4: templates, and drilling by hand or with the drill press fixture ──
  function fixtureStep(el, api) {
    MfgUI.terms(el, [
      { icon: '📄', word: 'Template', meaning: 'A pattern you trace, so every part has the same shape.', example: 'trace the wedge template onto your wood, then cut it in the yellow miter box' },
      { icon: '🧱', word: 'Jig or fixture', meaning: 'A tool that holds your work in the same spot every time.', example: 'the fixture on the drill press table: every hole is drilled in the same spot' }
    ]);
    // Mr. Cap's real drill press fixture (his photos)
    const fig = h('figure', { style: 'margin:12px 0' });
    fig.appendChild(h('img', { src: 'images/mfg/drill-fixture-2.jpg', alt: 'Photo: the drill press fixture. A board with a fence and a side stop is clamped to the drill press table. A base sits in its corner under the drill bit.', loading: 'lazy',
      style: 'width:100%;max-height:420px;object-fit:contain;border-radius:12px;background:#000;display:block' }));
    fig.appendChild(h('figcaption', { class: 'muted', style: 'font-size:0.9rem;margin-top:6px', text: 'Our fixture: a board clamped to the drill press table, with a fence at the back and a stop at the side. Push your piece into the corner, then drill. Every hole lands in the same spot.' }));
    el.appendChild(fig);
    el.appendChild(h('p', { style: 'font-weight:700;margin-top:10px', text: 'Drill the hole in 5 bases two ways. Which way puts every hole in the same spot?' }));
    const v = s('svg', { viewBox: '0 0 640 140', class: 'mf-scene', role: 'img', 'aria-label': 'Five bases.' });
    const cap = h('p', { class: 'mf-found', text: 'The dashed circles show where the plan says to drill.' });
    el.appendChild(cap);
    el.appendChild(v);
    // each base seen from above: a board with the plan's hole spot (dashed) and where the hole really went (offsets in px)
    function draw(offs, label) {
      v.textContent = '';
      s('rect', { x: 0, y: 0, width: 640, height: 140, fill: '#1c1233' }, v);
      cap.textContent = label;
      for (let i = 0; i < 5; i++) {
        const x = 14 + i * 126, y = 20, cx = x + 52, cy = y + 50;
        s('rect', { x: x, y: y, width: 104, height: 100, rx: 4, fill: '#e0b97a', stroke: '#8a5a2b', 'stroke-width': 2 }, v);
        s('circle', { cx: cx, cy: cy, r: 13, fill: 'none', stroke: '#ffffff', 'stroke-width': 3, 'stroke-dasharray': '6 5' }, v);
        if (offs[i]) s('circle', { cx: cx + offs[i][0], cy: cy + offs[i][1], r: 11, fill: '#3a2410' }, v);
      }
    }
    draw([], 'The dashed circles show where the plan says to drill.');
    const say = h('p', { class: 'mf-say', 'aria-live': 'polite', text: 'Tap both buttons.' });
    const row = h('div', { class: 'mf-zone-row' });
    const tried = {};
    [['hand', '✋ Measure and mark each one by hand', [[-12, 6], [9, -10], [0, 0], [14, 9], [-7, -13]], 'By hand: the holes are all in different spots!',
      '🤔 Each hole came out a little off. A tiny mistake on each one adds up. Some dowels will lean, and some parts will not line up.'],
     ['jig', '🧱 Use the drill press fixture', [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], 'Fixture: every hole is in the same spot!',
      '✅ Each base is pushed into the fixture’s corner, so it sits in the same spot every time. Every hole lands right where the plan says, with no measuring.']].forEach(function (o) {
      const b = h('button', { type: 'button', class: 'mf-chip', text: o[1] });
      b.addEventListener('click', function () {
        draw(o[2], o[3]);
        v.setAttribute('aria-label', o[3]);
        say.className = 'mf-say ' + (o[0] === 'jig' ? 'good' : 'bad');
        say.textContent = o[4];
        tried[o[0]] = true;
        if (tried.hand && tried.jig) api.done('You saw why factories use fixtures!');
      });
      row.appendChild(b);
    });
    el.appendChild(row);
    el.appendChild(say);
    api.ui.note(el, 'tip', 'Remember <strong>interchangeable parts</strong> from Module 4? Jigs, fixtures and templates are how factories make every part the same.');
  }

  SailLab.register({
    id: 'measuring',
    num: 5,
    title: 'Measuring & Layout',
    icon: '📏',
    blurb: 'Read a ruler to 1/16 inch, mark a straight cut line, and make every part match.',
    minutes: 20,
    closed: window.MFG_LOCKED === true,        // locked for students (teachers can still open it): see manufacturing-lab.html
    steps: [
      {
        title: 'The marks on a ruler',
        challenge: 'Tap all 5 buttons to see each kind of mark.',
        todo: ['Tap a button.', 'Look at the lines that light up.', 'Tap all 5.'],
        html: '<p>Before you cut, you measure. Our rulers show <strong>inches</strong>. Each inch has lines of different lengths.</p>',
        render: marksStep
      },
      {
        title: 'Ruler challenge',
        challenge: 'Read 5 rulers. On the last one, make a pencil mark.',
        todo: ['Find the number to the left of the arrow.', 'Count the small spaces after it.', 'Pick the reading.'],
        html: '<p>How to read a ruler: find the <strong>whole inch</strong> to the left. Then count the <strong>small spaces</strong> after it. ' +
              'Each small space is <strong>1/16 inch</strong>.</p>',
        render: rulerStep
      },
      {
        title: 'Measure twice, cut once',
        challenge: 'Help Maya decide what to do.',
        html: '<p>You can’t put wood back after you cut it. So <strong>measure twice, cut once</strong>: measure, then measure again to check. ' +
              'Cut only when both numbers match.</p>',
        render: function (el, api) {
          el.appendChild(h('ul', { class: 'mf-rules' }, [['0️⃣', 'Line up the end of the board with the 0 end of the ruler.'], ['➖', 'Hold the ruler flat and tight on the wood.'],
            ['👀', 'Look straight down at the mark, not from the side.']].map(function (x) {
            return h('li', {}, [h('span', { class: 'mf-ico', 'aria-hidden': 'true', text: x[0] }), h('span', { text: x[1] })]);
          })));
          el.appendChild(h('p', { style: 'font-weight:700;margin-top:10px', text: 'Maya measures her base: 9 in. She measures again: 8 7/8 in. What should she do?' }));
          const opts = [
            { t: 'Cut at 8 7/8 in. That was the last number.', ok: false, why: 'The two numbers don’t match, so one of them is wrong. Don’t cut yet.' },
            { t: 'Measure again, carefully, until the numbers match.', ok: true, why: 'Yes! Two numbers that don’t match mean a mistake. Find it before you cut.' },
            { t: 'Cut halfway between the two marks.', ok: false, why: 'Then the base could be wrong either way. Measure again first.' },
            { t: 'Cut at 9 in and hope it fits.', ok: false, why: 'Hoping is not measuring! Measure again until both numbers match.' }
          ];
          const row = h('div', { class: 'mf-choices' });
          const say = h('p', { class: 'mf-say', 'aria-live': 'polite', text: 'Tap your answer.' });
          opts.forEach(function (o) {
            const b = h('button', { type: 'button', class: 'mf-chip', text: o.t });
            b.addEventListener('click', function () {
              say.className = 'mf-say ' + (o.ok ? 'good' : 'bad');
              say.textContent = (o.ok ? '✅ ' : '🤔 ') + o.why;
              if (o.ok) { b.classList.add('placed'); api.done('Measure twice, cut once!'); }
            });
            row.appendChild(b);
          });
          el.appendChild(row);
          el.appendChild(say);
        }
      },
      {
        title: 'Mark your cut line',
        challenge: 'Put the steps for marking the base in order.',
        todo: ['Tap the FIRST step.', 'Keep tapping the next step.', 'Get all 5 in order.'],
        html: '<p>Your base is 9 inches long. Before you cut, you draw a <strong>cut line</strong> on the wood.</p>' +
              '<p>Use a <strong>sharp pencil</strong>. A thin line is more exact than a thick one. Use a <strong>square</strong> so the line goes straight across.</p>',
        render: function (el, api) {
          wordFirst(api, el, 'square', 'a tool with a 90° corner. Hold it against the edge of the board to draw a straight line across.');
          MfgUI.order(el, api, {
            items: [{ text: 'Measure 9 inches from the end of the board', icon: '📏', hint: 'Before you can mark, you need to measure.' },
                    { text: 'Make a small, thin pencil mark at 9 inches', icon: '✏️', hint: 'You measured. Now mark the spot.' },
                    { text: 'Hold the square tight against the edge', icon: '📐', hint: 'The square has to be in place before you draw the line.' },
                    { text: 'Draw the line across, along the square', icon: '➖', hint: 'The square is in place. Now draw.' },
                    { text: 'Measure again to check the line', icon: '🔁', hint: 'Measure twice, cut once! What is last?' }],
            doneText: 'Your cut line is ready!'
          });
          api.ui.note(el, 'tip', '🪚 The saw turns a little wood into sawdust. So saw <strong>next to</strong> the line, on the scrap side. Then your base stays 9 inches.');
        }
      },
      {
        title: 'Templates and fixtures',
        challenge: 'Drill 5 bases by hand, then with the drill press fixture.',
        todo: ['Tap “Measure and mark each one by hand.”', 'Tap “Use the drill press fixture.”', 'Compare the holes.'],
        html: '<p>Measuring and marking every part takes time, and small mistakes creep in. Factories use tools that make every part match.</p>',
        render: fixtureStep
      }
    ],
    quiz: [
      { q: 'Inside one inch on a ruler, which mark has the longest line?', options: ['The 1/4 inch mark', 'The 1/2 inch mark', 'The 1/8 inch mark', 'The 1/16 inch mark'], answer: 1, step: 0,
        why: 'The 1/2 inch mark is the longest line inside an inch. The longer the line, the bigger the part.',
        whyNot: ['The 1/4 inch mark is shorter than the 1/2 inch mark.', '', 'The 1/8 inch mark is shorter still.', 'The 1/16 inch mark is the shortest line of all.'],
        hint: 'The longer the line, the bigger the part.' },
      { q: 'How many sixteenths make one inch?', options: ['8', '4', '16', '12'], answer: 2, step: 0,
        why: '16 sixteenths make 1 inch. The shortest lines cut the inch into 16 parts.',
        whyNot: ['8 eighths make an inch. Sixteenths are smaller, so there are more.', '4 quarters make an inch. Sixteenths are much smaller.', '', 'Count the small spaces in one inch: there are 16.'],
        hint: 'Six-TEEN-ths.' },
      { q: 'Which length is the same as 2/16 inch?', options: ['1/4 inch', '1/2 inch', '2 inches', '1/8 inch'], answer: 3, step: 0,
        why: '2 sixteenths make 1 eighth. So 2/16 inch is 1/8 inch.',
        whyNot: ['1/4 inch is 4 sixteenths.', '1/2 inch is 8 sixteenths.', '2 inches is 32 sixteenths.', ''],
        hint: 'Light up the 1/8 marks on the first step. Each one is 2 small spaces.' },
      { q: 'An arrow points 4 sixteenths past the 2 inch mark. What is the reading?', options: ['2 1/4 in', '2 1/2 in', '4 1/2 in', '2 1/8 in'], answer: 0, step: 1,
        why: '4 sixteenths is 1/4 inch. The whole inch to the left is 2. So it is 2 1/4 in.',
        whyNot: ['', '2 1/2 in would be 8 sixteenths past the 2.', 'The whole inch to the left is 2, not 4.', '2 1/8 in would be only 2 sixteenths past the 2.'],
        hint: 'Start with the whole inch. Then 4 sixteenths is how many quarters?' },
      { q: 'What does “measure twice, cut once” mean?', options: ['Cut each board two times to be sure', 'Check your measurement before you cut', 'Measure once, then cut twice as fast', 'Use two rulers at the very same time'], answer: 1, step: 2,
        why: 'Measure, then measure again to check. Cut only when both numbers match.',
        whyNot: ['Cutting twice wastes wood. Measure twice, then cut once.', '', 'You measure twice, not once.', 'One ruler is enough. You use it two times.'],
        hint: 'You can’t put wood back after you cut it.' },
      { q: 'You measure your base and get 9 in. You measure again and get 8 7/8 in. What do you do?', options: ['Cut at 8 7/8 in, the last number', 'Cut halfway between the two marks', 'Measure again until the numbers match', 'Cut at 9 in and hope it fits the game'], answer: 2, step: 2,
        why: 'The numbers don’t match, so one is wrong. Measure again until they match. Then cut.',
        whyNot: ['The last number could be the wrong one.', 'Then the base could be wrong either way.', '', 'Hoping is not measuring. Find the mistake first.'],
        hint: 'Think about Maya on the Measure twice step.' },
      { q: 'What tool helps you draw a straight cut line across a board?', options: ['A C-clamp', 'A square', 'A drill press', 'Sandpaper'], answer: 1, step: 3,
        why: 'A square has a 90° corner. Hold it against the edge and draw along it.',
        whyNot: ['A C-clamp holds wood still. It does not draw lines.', '', 'A drill press makes holes.', 'Sandpaper makes wood smooth.'],
        hint: 'Look at the Word to know on the Mark your cut line step.' },
      { q: 'Why should you mark your cut line with a sharp pencil?', options: ['A thin line is more exact', 'A sharp pencil is faster', 'The line will be easy to erase', 'The line will shine'], answer: 0, step: 3,
        why: 'A thin line shows exactly where to cut. A thick line could be off by 1/16 inch or more.',
        whyNot: ['', 'Speed is not the reason. Being exact is.', 'You want the line to stay until you cut.', 'Pencil lines don’t shine. A thin line is more exact.'],
        hint: 'Which line is easier to cut right on: thin or thick?' },
      { q: 'Why is there a fixture on the drill press table?', options: ['So the drill spins much faster', 'So nobody needs safety glasses', 'So the wood looks shiny', 'So every hole is in the same spot'], answer: 3, step: 4,
        why: 'The fixture holds each base or backboard in the same spot. Every hole is drilled in the exact same place.',
        whyNot: ['The drill is the same speed. The fixture makes the holes match.', 'You always wear safety glasses with machines.', 'A fixture does not change how the wood looks.', ''],
        hint: 'Think about the 5 bases you drilled two ways.' },
      { q: 'What is a template?', options: ['A tool that drills big round holes', 'A pattern you trace to copy a shape', 'A list of all the parts you need', 'A kind of glue that dries fast'], answer: 1, step: 4,
        why: 'A template is a pattern you trace, so every part has the same shape.',
        whyNot: ['A drill press with a spade bit makes big holes.', '', 'That is a materials list.', 'A template is a pattern, not a glue.'],
        hint: 'Think of the wedge you traced onto your wood.' }
    ]
  });
})();
