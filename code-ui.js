// Coding Basics and AI Basics — shared activities for the modules (code-m1.js …, ai-m1.js …).
// Load after sailcar-core.js and mfg-ui.js (the sort / order / terms cards come from MfgUI).
//   CodeUI.robot(el, api, o)   a robot on a grid. Students tap blocks to build a program, then press Run.
//       o = { maps: [{ rows: ['S..G', …], dir: 'R' }], blocks: ['move','left','right','repeat','call'], max, start: [blocks],
//             repeat: 4 (first number of a new repeat block), func: { name, body }, doneText }
//       rows: S = start, G = goal (the star), # = wall, . = floor. dir = the way the robot faces first: U R D L.
//       More than one map = the same program must work on every map.
//   CodeUI.rule(el, api, o)    an if/else rule: pick one action for each answer, then the robot follows it until it gets there.
//   CodeUI.events(el, api, o)  match events to actions, then press the buttons and watch the sprite.
//   CodeUI.trace(el, api, o)   run a program one line at a time and say what the variable holds.
//   CodeUI.train(el, api, o)   a REAL (tiny) classifier: pick the examples it learns from, train it, then test it.
//   CodeUI.nextWord(el, api, o) pick the next word the way a chatbot does, and see how likely each word is.
//   CodeUI.spot(el, api, o)    tap the sentences that are wrong.
(function () {
  'use strict';
  const h = SailLab.h, svg = SailLab.svg;
  const reduced = function () { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  // ── blocks ──
  const LABEL = { move: '⬆️ move forward', left: '↩️ turn left', right: '↪️ turn right' };
  const DIRS = { U: [0, -1], R: [1, 0], D: [0, 1], L: [-1, 0] }, ORDER = ['U', 'R', 'D', 'L'];
  function typeOf(b) { return typeof b === 'string' ? b : 'repeat'; }
  function count(list) { return list.reduce(function (n, b) { return n + 1 + (b.body ? count(b.body) : 0); }, 0); }
  function copy(list) { return list.map(function (b) { return typeof b === 'string' ? b : { n: b.n, body: copy(b.body) }; }); }
  // the program as a flat list of { act, src }: src = the block to light up
  function flatten(list, func, out, path) {
    out = out || []; path = path || [];
    list.forEach(function (b, i) {
      const p = path.concat(i);
      if (typeOf(b) === 'repeat') { for (let k = 0; k < b.n; k++) flatten(b.body, func, out, p); }
      else if (b === 'call') (func ? func.body : []).forEach(function (a) { out.push({ act: a, src: p.join('-') }); });
      else out.push({ act: b, src: p.join('-') });
    });
    return out;
  }

  // ── the grid ──
  function makeMap(m) {
    const rows = m.rows, W = rows[0].length, H = rows.length, C = 56;
    let start = null, goal = null;
    rows.forEach(function (r, y) { r.split('').forEach(function (c, x) { if (c === 'S') start = [x, y]; if (c === 'G') goal = [x, y]; }); });
    const root = svg('svg', { viewBox: '0 0 ' + W * C + ' ' + H * C, class: 'cb-map', role: 'img',
      'aria-label': 'A grid ' + W + ' squares wide and ' + H + ' squares tall. The robot starts in column ' + (start[0] + 1) + ', row ' + (start[1] + 1) +
        ', and the star is in column ' + (goal[0] + 1) + ', row ' + (goal[1] + 1) + '.' });
    root.style.maxWidth = Math.min(460, W * 64) + 'px';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const wall = rows[y][x] === '#';
      svg('rect', { x: x * C + 2, y: y * C + 2, width: C - 4, height: C - 4, rx: 8, fill: wall ? '#5a4a7a' : '#1b0f38', stroke: wall ? '#8a76b4' : '#3d2a66', 'stroke-width': 2 }, root);
      if (wall) svg('path', { d: 'M' + (x * C + 4) + ' ' + (y * C + C / 2) + 'h' + (C - 8) + 'M' + (x * C + C / 2) + ' ' + (y * C + 4) + 'v' + (C / 2 - 4), stroke: '#3d2a66', 'stroke-width': 3, fill: 'none' }, root);
    }
    svg('text', { x: goal[0] * C + C / 2, y: goal[1] * C + C / 2 + 11, 'text-anchor': 'middle', 'font-size': 32 }, root, '⭐');
    const bot = svg('g', { class: 'cb-bot' }, root);
    svg('rect', { x: -17, y: -15, width: 34, height: 32, rx: 9, fill: '#00d5e0', stroke: '#e6fcff', 'stroke-width': 2 }, bot);
    svg('path', { d: 'M0 -25 L10 -12 L-10 -12 Z', fill: '#f0c040', stroke: '#fff3c4', 'stroke-width': 1.5 }, bot);   // the nose: the way it faces
    svg('circle', { cx: -7, cy: -3, r: 4, fill: '#0a000f' }, bot);
    svg('circle', { cx: 7, cy: -3, r: 4, fill: '#0a000f' }, bot);
    const s = { x: 0, y: 0, d: 1, turn: 90 };
    function place() { bot.style.transform = 'translate(' + (s.x * C + C / 2) + 'px,' + (s.y * C + C / 2) + 'px) rotate(' + s.turn + 'deg)'; }
    function reset() { s.x = start[0]; s.y = start[1]; s.d = ORDER.indexOf(m.dir || 'R'); s.turn = s.d * 90; bot.classList.remove('bump'); place(); }
    function ahead() {
      const v = DIRS[ORDER[s.d]], x = s.x + v[0], y = s.y + v[1];
      return x < 0 || y < 0 || x >= W || y >= H || rows[y][x] === '#' ? null : [x, y];
    }
    function act(a) {                                        // true = fine, false = bumped into something
      if (a === 'left') { s.d = (s.d + 3) % 4; s.turn -= 90; }
      else if (a === 'right') { s.d = (s.d + 1) % 4; s.turn += 90; }
      else { const n = ahead(); if (!n) { bot.classList.add('bump'); return false; } s.x = n[0]; s.y = n[1]; }
      place();
      return true;
    }
    reset();
    return { el: root, reset: reset, act: act, ahead: ahead, atGoal: function () { return s.x === goal[0] && s.y === goal[1]; } };
  }

  // runs "next" again and again on one timer; stops when the student leaves the step
  function ticker(api) {
    let t = null;
    function stop() { if (t) clearTimeout(t); t = null; }
    api.onLeave(stop);
    return { stop: stop, go: function (fn, ms) { stop(); t = setTimeout(fn, ms); } };
  }
  function button(text, cls, fn) { const b = h('button', { type: 'button', class: 'sl-btn ' + (cls || ''), text: text }); b.addEventListener('click', fn); return b; }
  function sayBox(text) { return h('p', { class: 'mf-say', 'aria-live': 'polite', text: text }); }
  function tell(box, kind, text) { box.className = 'mf-say' + (kind ? ' ' + kind : ''); box.textContent = text; }

  function robot(el, api, o) {
    const maps = o.maps.map(makeMap), tick = ticker(api), speed = reduced() ? 250 : 420;
    let prog = copy(o.start || []), into = null, running = false;       // into = the repeat block new blocks go inside (or null)
    const first = copy(prog);
    const say = sayBox(o.say || 'Tap blocks to build your program. Then press Run.');
    const list = h('div', { class: 'cb-prog', role: 'group', 'aria-label': 'Your program' });
    const size = h('p', { class: 'mf-found' });
    const pal = h('div', { class: 'cb-pal', role: 'group', 'aria-label': 'Blocks to tap' });

    function add(type) {
      if (running) return;
      if (o.max && count(prog) >= o.max) { tell(say, 'bad', '🧱 Your program is full (' + o.max + ' blocks). Remove a block first.'); return; }
      const b = type === 'repeat' ? { n: o.repeat || 2, body: [] } : type;
      if (into && type !== 'repeat') into.body.push(b); else prog.push(b);
      if (type === 'repeat') { into = b; tell(say, '', 'Now tap the blocks that go INSIDE the repeat.'); }
      draw();
    }
    (o.blocks || ['move', 'left', 'right']).forEach(function (t) {
      pal.appendChild(button(t === 'repeat' ? '🔁 repeat' : t === 'call' ? '📦 ' + o.func.name : LABEL[t], 'cb-block cb-' + t, function () { add(t); }));
    });

    function drawList(items, parent, path) {
      items.forEach(function (b, i) {
        const p = path.concat(i).join('-'), isRep = typeOf(b) === 'repeat';
        const name = isRep ? 'repeat' : b === 'call' ? o.func.name : LABEL[b].slice(LABEL[b].indexOf(' ') + 1);
        const x = h('button', { type: 'button', class: 'cb-x', 'aria-label': 'Remove block ' + (i + 1) + ': ' + name, text: '✕' });
        x.addEventListener('click', function () { if (running) return; if (into === b) into = null; items.splice(i, 1); draw(); });
        if (!isRep) { parent.appendChild(h('div', { class: 'cb-row cb-' + b, 'data-p': p }, [h('span', { text: b === 'call' ? '📦 ' + o.func.name : LABEL[b] }), x])); return; }
        const less = button('−', 'cb-num', function () { if (!running && b.n > 2) { b.n--; draw(); } });
        const more = button('+', 'cb-num', function () { if (!running && b.n < 9) { b.n++; draw(); } });
        less.setAttribute('aria-label', 'Repeat fewer times'); more.setAttribute('aria-label', 'Repeat more times');
        const body = h('div', { class: 'cb-body' });
        drawList(b.body, body, path.concat(i));
        if (!b.body.length) body.appendChild(h('div', { class: 'cb-empty', text: 'nothing inside yet' }));
        const open = into === b;
        const pick = button(open ? '✓ Adding inside. Tap when finished' : '+ Add blocks inside', 'cb-into' + (open ? ' on' : ''), function () { if (running) return; into = open ? null : b; draw(); });
        parent.appendChild(h('div', { class: 'cb-rep', 'data-p': p }, [
          h('div', { class: 'cb-row cb-repeat' }, [h('span', { text: '🔁 repeat' }), less, h('strong', { class: 'cb-n', text: String(b.n) }), more, h('span', { text: 'times' }), x]), body, pick]));
      });
    }
    function draw() {
      list.textContent = '';
      if (!prog.length) list.appendChild(h('div', { class: 'cb-empty', text: 'Your program is empty. Tap a block to start.' }));
      drawList(prog, list, []);
      size.textContent = 'Blocks used: ' + count(prog) + (o.max ? ' of ' + o.max : '');
    }
    function light(p) { list.querySelectorAll('.now').forEach(function (e) { e.classList.remove('now'); }); if (p != null) { const e = list.querySelector('[data-p="' + p + '"]'); if (e) e.classList.add('now'); } }
    function finish(kind, text, keep) { running = false; runB.disabled = false; if (!keep) light(null); tell(say, kind, text); }
    function run() {
      if (running) return;
      const acts = flatten(prog, o.func);
      if (!acts.length) { tell(say, 'bad', 'Add some blocks first. Then press Run.'); return; }
      running = true; runB.disabled = true; into = null; draw();
      maps.forEach(function (m) { m.reset(); });
      let mi = 0, i = 0;
      tell(say, '', maps.length > 1 ? '▶️ Running on map 1…' : '▶️ Running…');
      (function next() {
        const m = maps[mi];
        if (i >= acts.length) {
          if (!m.atGoal()) return finish('bad', '🤔 The program ended, but the robot is not on the star. Which block should change?');
          mi++; i = 0;
          if (mi < maps.length) { tell(say, 'good', '✅ Map ' + mi + ' works! Now map ' + (mi + 1) + '…'); return tick.go(next, 700); }
          if (o.needs && !o.needs(prog)) return finish('bad', o.needsText || 'It works! Now try it the way the challenge says.');
          finish('good', '⭐ You did it! ' + (o.win || 'The robot followed your steps, one at a time.'));
          return api.done(o.doneText || 'Your program works!');
        }
        light(acts[i].src);
        if (!m.act(acts[i].act)) return finish('bad', '💥 Bump! The robot hit a wall at the lit block. That is a bug: change something and run it again.', true);
        i++;
        tick.go(next, speed);
      })();
    }
    const runB = button('▶️ Run', 'sl-btn-go', run);
    const resetB = button('↺ Start over', '', function () { tick.stop(); running = false; runB.disabled = false; into = null; prog = copy(first); maps.forEach(function (m) { m.reset(); }); draw(); tell(say, '', 'Ready. Tap blocks, then press Run.'); });
    const mapsBox = h('div', { class: 'cb-maps' });
    maps.forEach(function (m, i) { mapsBox.appendChild(h('div', { class: 'cb-mapbox' }, [maps.length > 1 ? h('div', { class: 'cb-maplbl', text: 'Map ' + (i + 1) }) : null, m.el])); });
    el.appendChild(h('div', { class: 'cb-wrap' }, [
      h('div', { class: 'cb-left' }, [mapsBox, h('p', { class: 'cb-legend', text: 'The yellow point shows which way the robot faces.' })]),
      h('div', { class: 'cb-right' }, [o.func ? h('div', { class: 'cb-func' }, [h('strong', { text: '📦 ' + o.func.name + ' means:' }), h('div', { text: o.func.body.map(function (a) { return LABEL[a]; }).join('  ➜  ') })]) : null,
        h('div', { class: 'cb-lbl', text: '1. Tap blocks' }), pal, h('div', { class: 'cb-lbl', text: '2. Your program' }), list, size, h('div', { class: 'cb-btns' }, [runB, resetB])])]));
    el.appendChild(say);
    draw();
  }

  function rule(el, api, o) {
    const maps = o.maps.map(makeMap), tick = ticker(api), speed = reduced() ? 200 : 330, pick = { yes: null, no: null };
    const say = sayBox('Pick one action for IF and one for ELSE. Then press Run.');
    function slot(key, title) {
      const row = h('div', { class: 'sl-chips', role: 'group', 'aria-label': title });
      Object.keys(LABEL).forEach(function (a) {
        const b = h('button', { type: 'button', class: 'sl-chip cb-chip', 'aria-pressed': 'false', text: LABEL[a] });
        b.addEventListener('click', function () { if (runB.disabled) return; pick[key] = a; row.querySelectorAll('button').forEach(function (x) { const on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-pressed', String(on)); }); });
        row.appendChild(b);
      });
      return h('div', { class: 'cb-slot' }, [h('strong', { text: title }), row]);
    }
    const runB = button('▶️ Run', 'sl-btn-go', function () {
      if (!pick.yes || !pick.no) { tell(say, 'bad', 'Pick an action for IF and an action for ELSE first.'); return; }
      runB.disabled = true;
      maps.forEach(function (m) { m.reset(); });
      let mi = 0, n = 0;
      function end(kind, text) { runB.disabled = false; tell(say, kind, text); }
      (function next() {
        const m = maps[mi];
        if (m.atGoal()) {
          mi++; n = 0;
          if (mi < maps.length) { tell(say, 'good', '✅ Map ' + mi + ' works! Now the same rule on map ' + (mi + 1) + '…'); return tick.go(next, 700); }
          end('good', '⭐ One rule solved every map! The robot made its own choice at every square.');
          return api.done(o.doneText);
        }
        if (++n > 40) return end('bad', '😵 The robot is stuck doing the same thing. What should it do when a wall is ahead?');
        const wall = !m.ahead(), a = wall ? pick.yes : pick.no;
        tell(say, '', (wall ? '🧱 Wall ahead? YES, so: ' : '🧱 Wall ahead? NO, so: ') + LABEL[a]);
        if (!m.act(a)) return end('bad', '💥 Bump! There was a wall ahead and the rule said to move.');
        tick.go(next, speed);
      })();
    });
    const mapsBox = h('div', { class: 'cb-maps' });
    maps.forEach(function (m, i) { mapsBox.appendChild(h('div', { class: 'cb-mapbox' }, [h('div', { class: 'cb-maplbl', text: 'Map ' + (i + 1) }), m.el])); });
    el.appendChild(h('div', { class: 'cb-rule' }, [h('div', { class: 'cb-row cb-repeat' }, [h('span', { text: '🔁 repeat until the robot is on the star' })]),
      h('div', { class: 'cb-body' }, [slot('yes', 'IF there is a wall ahead'), slot('no', 'ELSE (no wall ahead)')])]));
    el.appendChild(h('div', { class: 'cb-btns' }, [runB]));
    el.appendChild(say);
    el.appendChild(mapsBox);
  }

  function events(el, api, o) {
    const st = { x: 0, big: false, color: 0 }, seen = {};
    const sprite = h('div', { class: 'cb-sprite', text: '🐢' });
    const stage = h('div', { class: 'cb-stage', role: 'img', 'aria-label': 'A turtle sprite on a stage' }, [sprite]);
    const ACTS = {
      right: { text: 'the turtle moves right', run: function () { st.x = (st.x + 1) % 5; } },
      grow: { text: 'the turtle changes size', run: function () { st.big = !st.big; } },
      night: { text: 'the background changes', run: function () { st.color = (st.color + 1) % 3; } }
    };
    const rules = {}, say = sayBox('Pick an action for each event.');
    const count = h('p', { class: 'mf-found', 'aria-live': 'polite' });
    function paint() { sprite.style.left = (8 + st.x * 19) + '%'; sprite.style.transform = 'translateX(-20%) scale(' + (st.big ? 1.7 : 1) + ')'; stage.className = 'cb-stage cb-sky' + st.color; }
    function fire(ev) {
      if (!rules[ev.id]) { tell(say, 'bad', 'Nothing happens. This event has no action yet, so pick one above.'); return; }
      ACTS[rules[ev.id]].run(); paint();
      seen[ev.id] = true;
      tell(say, 'good', '⚡ Event: ' + ev.name + '. Action: ' + ACTS[rules[ev.id]].text + '.');
      tally();
    }
    function tally() { const n = Object.keys(seen).length; count.textContent = 'Events tested: ' + n + ' of ' + o.events.length; if (n === o.events.length) api.done(o.doneText); }
    o.events.forEach(function (ev) {
      const sel = h('select', { class: 'cb-sel', 'aria-label': 'Action when ' + ev.name }, [h('option', { value: '', text: 'pick an action…' })]);
      Object.keys(ACTS).forEach(function (a) { sel.appendChild(h('option', { value: a, text: ACTS[a].text })); });
      sel.addEventListener('change', function () { rules[ev.id] = sel.value; delete seen[ev.id]; tally(); });
      el.appendChild(h('div', { class: 'cb-evt' }, [h('strong', { text: '⚡ when ' + ev.name }), sel]));
    });
    el.appendChild(stage);
    const row = h('div', { class: 'cb-btns' });
    o.events.forEach(function (ev) { row.appendChild(button(ev.button, 'sl-btn-go', function () { fire(ev); })); });
    el.appendChild(row); el.appendChild(say); el.appendChild(count);
    paint(); tally();
  }

  function trace(el, api, o) {
    let i = 0;
    const lines = o.lines.map(function (l) { return h('li', { class: 'cb-line', text: l.code }); });
    const box = h('div', { class: 'cb-var' }, [h('span', { text: o.name }), h('strong', { text: '?' })]);
    const say = sayBox('Read the lit line. What is in the box after it runs?');
    const row = h('div', { class: 'cb-btns' });
    function show() {
      lines.forEach(function (l, k) { l.classList.toggle('now', k === i); l.classList.toggle('ran', k < i); });
      row.textContent = '';
      if (i >= o.lines.length) { api.done(o.doneText); return; }
      o.lines[i].choices.forEach(function (c) {
        row.appendChild(button(String(c), 'cb-choice', function () {
          const l = o.lines[i];
          if (c !== l.value) { tell(say, 'bad', '🤔 Not yet. ' + l.hint); return; }
          box.lastChild.textContent = String(l.value);
          tell(say, 'good', '✅ Yes! ' + l.why);
          i++; show();
        }));
      });
    }
    el.appendChild(h('div', { class: 'cb-trace' }, [h('ol', { class: 'cb-code' }, lines), box]));
    el.appendChild(row); el.appendChild(say);
    show();
  }

  // ── AI: a real nearest-example classifier on two features (color 0 = yellow … 1 = red, shape 0 = round … 1 = long) ──
  const SHADE = function (c) { return c < 0.25 ? '#f5d030' : c < 0.45 ? '#8fcf3c' : c < 0.7 ? '#e08a30' : '#e0362f'; };
  const SHADE_NAME = function (c) { return c < 0.25 ? 'yellow' : c < 0.45 ? 'green' : c < 0.7 ? 'orange' : 'red'; };
  function fruit(f) {
    const s = svg('svg', { viewBox: '0 0 64 64', class: 'cb-fruit', 'aria-hidden': 'true' });
    if (f.shape > 0.5) svg('path', { d: 'M12 14 C10 40 28 56 54 50 C57 48 55 44 52 44 C36 46 24 34 20 13 C18 9 12 10 12 14 Z', fill: SHADE(f.color), stroke: '#fff', 'stroke-width': 1.5 }, s);
    else {
      svg('path', { d: 'M32 20 C22 10 8 18 10 36 C12 52 24 60 32 55 C40 60 52 52 54 36 C56 18 42 10 32 20 Z', fill: SHADE(f.color), stroke: '#fff', 'stroke-width': 1.5 }, s);
      svg('path', { d: 'M32 20 C32 13 34 9 38 6', stroke: '#c09060', 'stroke-width': 3.5, fill: 'none', 'stroke-linecap': 'round' }, s);
    }
    return s;
  }
  function fruitName(f) { return SHADE_NAME(f.color) + ' ' + f.label; }
  // it looks mostly at color, as a simple camera would: that is why one-color training fools it
  function guess(train, f) {
    let best = null, bd = Infinity;
    train.forEach(function (t) { const dc = t.color - f.color, ds = (t.shape - f.shape) * 0.3, d = dc * dc + ds * ds; if (d < bd) { bd = d; best = t; } });
    return best ? best.label : null;
  }
  function train(el, api, o) {
    const chosen = {}, say = sayBox(o.say || 'Tap the examples you want the computer to learn from.');
    const pool = h('div', { class: 'cb-fruits', role: 'group', 'aria-label': 'Training examples' });
    const out = h('div', { class: 'cb-fruits', 'aria-live': 'polite' });
    const picked = function () { return o.pool.filter(function (f, i) { return chosen[i]; }); };
    const n = h('p', { class: 'mf-found' });
    function tally() { n.textContent = 'Training examples picked: ' + picked().length; }
    o.pool.forEach(function (f, i) {
      const on = !!(o.preset && o.preset.indexOf(i) >= 0);
      chosen[i] = on;
      const b = h('button', { type: 'button', class: 'cb-ex' + (on ? ' on' : ''), 'aria-pressed': String(on), 'aria-label': fruitName(f) }, [fruit(f), h('span', { text: f.label })]);
      b.addEventListener('click', function () { chosen[i] = !chosen[i]; b.classList.toggle('on', chosen[i]); b.setAttribute('aria-pressed', String(chosen[i])); out.textContent = ''; tally(); });
      pool.appendChild(b);
    });
    let tries = 0;
    const go = button('🧠 Train and test', 'sl-btn-go', function () {
      const t = picked(), kinds = {};
      t.forEach(function (f) { kinds[f.label] = true; });
      if (Object.keys(kinds).length < 2) { tell(say, 'bad', 'It needs at least one apple AND one banana to learn from.'); return; }
      tries++;
      out.textContent = '';
      let right = 0;
      o.test.forEach(function (f) {
        const g = guess(t, f), ok = g === f.label;
        if (ok) right++;
        out.appendChild(h('div', { class: 'cb-res ' + (ok ? 'ok' : 'no') }, [fruit(f), h('span', { text: (ok ? '✅ ' : '❌ ') + 'It says: ' + g }), ok ? null : h('small', { text: 'It is a ' + fruitName(f) })]));
      });
      const all = right === o.test.length;
      tell(say, all ? 'good' : 'bad', 'It got ' + right + ' of ' + o.test.length + ' right. ' + (all ? o.win : o.miss));
      if (all || (o.doneAfterTry && tries >= 1)) api.done(o.doneText);
    });
    el.appendChild(h('div', { class: 'cb-lbl', text: '1. Training examples (tap to add or remove)' })); el.appendChild(pool); el.appendChild(n);
    el.appendChild(h('div', { class: 'cb-btns' }, [go])); el.appendChild(say);
    el.appendChild(h('div', { class: 'cb-lbl', text: '2. Test: new fruit it has never seen' })); el.appendChild(out);
    tally();
  }

  function nextWord(el, api, o) {
    let r = 0;
    const line = h('p', { class: 'cb-sentence', 'aria-live': 'polite' }), row = h('div', { class: 'cb-btns' }), bars = h('div', { class: 'cb-bars' });
    const say = sayBox('Which word probably comes next?');
    function show() {
      const q = o.rounds[r];
      line.textContent = q.text + ' ____';
      row.textContent = ''; bars.textContent = '';
      q.words.forEach(function (w) {
        row.appendChild(button(w[0], 'cb-choice', function () {
          line.textContent = q.text + ' ' + w[0];
          row.textContent = ''; bars.textContent = '';
          q.words.forEach(function (x) { bars.appendChild(h('div', { class: 'cb-bar' }, [h('span', { text: x[0] }), h('i', { style: 'width:' + Math.max(4, x[1] * 0.6) + '%' }), h('em', { text: x[2] })])); });
          tell(say, 'good', q.why);
          r++;
          if (r >= o.rounds.length) api.done(o.doneText); else row.appendChild(button('Next sentence →', 'sl-btn-go', function () { tell(say, '', 'Which word probably comes next?'); show(); }));
        }));
      });
    }
    el.appendChild(line); el.appendChild(row); el.appendChild(bars); el.appendChild(say);
    show();
  }

  function spot(el, api, o) {
    let found = 0;
    const total = o.lines.filter(function (l) { return l.wrong; }).length;
    const say = sayBox('Tap each sentence you think is wrong.'), n = h('p', { class: 'mf-found', 'aria-live': 'polite', text: 'Mistakes found: 0 of ' + total });
    const chat = h('div', { class: 'cb-chat' }, [h('div', { class: 'cb-ask', text: '🧑 ' + o.ask })]);
    o.lines.forEach(function (l) {
      const b = h('button', { type: 'button', class: 'cb-say' }, [h('span', { text: l.text })]);
      b.addEventListener('click', function () {
        if (b.classList.contains('hit')) return;
        if (!l.wrong) { b.classList.add('fine'); tell(say, '', '👍 This one is true. ' + l.why); return; }
        b.classList.add('hit'); found++;
        b.appendChild(h('small', { text: 'The truth: ' + l.why }));
        tell(say, 'good', '🔎 You caught one! ' + l.why);
        n.textContent = 'Mistakes found: ' + found + ' of ' + total;
        if (found === total) api.done(o.doneText);
      });
      chat.appendChild(b);
    });
    el.appendChild(chat); el.appendChild(n); el.appendChild(say);
  }

  // one quiz question: the lesson step that teaches it, the question, the right answer, the wrong ones, why, a hint.
  // (The lab shuffles the options for every student, so the right answer is simply listed first here.)
  function q(step, text, right, wrong, why, hint) { return { q: text, options: [right].concat(wrong), answer: 0, step: step, why: why, hint: hint }; }

  window.CodeUI = { q: q, robot: robot, rule: rule, events: events, trace: trace, train: train, nextWord: nextWord, spot: spot,
    first: function (api, el, term, meaning) { const b = api.ui.word(el, term, meaning); el.insertBefore(b, el.firstChild); return b; },
    _test: { flatten: flatten, count: count, makeMap: makeMap, guess: guess } };
})();
