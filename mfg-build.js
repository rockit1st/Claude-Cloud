// Manufacturing Lab — Build Guide: the tabletop basketball game, one step per screen.
// Sizes come from Mr. Capellini's materials list and his ½-scale parts drawing:
//   base 9 × 3 in · backboard 4 × 3 in (top corners cut at 45°, 2 in flat left on top) · dowel 9 in ·
//   shooting position 7 × 1 in · wedge traced from a template and cut in the yellow miter box · holes drilled with a fixture on the drill press table ·
//   spoon glued to the wedge · hoop from 6 in of wire on the hoop bender · bead ball on a 12 in string · wood glue.
// Each student builds and is graded on their own game; the table group helps.
// A step with `teacher: true` is a stop: the student shows Mr. Cap before going on.
// `photo`: the file name of Mr. Cap's photo for the step (images/mfg/…); until it is there a "Photo coming" box shows.
// Check marks are saved on this device (localStorage 'mfg-build-<uid>').
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  function h(tag, attrs, kids) {
    const e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      const v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k === 'class') e.className = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function s(tag, attrs, parent, text) {
    const e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  // ── a part drawing: a board seen from above, with its sizes ──────────────
  // w, hgt in inches. o.clip = inches cut off each top corner at 45° (backboard). o.cut = x (in) of a cut line to show.
  // o.wedge = draw a 45° wedge instead. o.round = a dowel (a long thin rod).
  function partSvg(label, w, hgt, o) {
    o = o || {};
    const PX = 34, pad = 44, W = Math.max(260, w * PX + pad * 2), H = hgt * PX + pad * 2;
    const v = s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'mb-part', role: 'img', 'aria-label': label });
    const x0 = (W - w * PX) / 2, y0 = pad, x1 = x0 + w * PX, y1 = y0 + hgt * PX;
    const wood = '#e0b97a', edge = '#8a5a2b';
    if (o.round) {
      s('rect', { x: x0, y: y0, width: w * PX, height: hgt * PX, rx: hgt * PX / 2, fill: wood, stroke: edge, 'stroke-width': 2 }, v);
    } else if (o.wedge) {
      s('path', { d: 'M' + x0 + ' ' + y1 + ' L' + x1 + ' ' + y1 + ' L' + x0 + ' ' + y0 + ' Z', fill: wood, stroke: edge, 'stroke-width': 2 }, v);
      s('path', { d: 'M' + (x1 - 30) + ' ' + y1 + ' A30 30 0 0 0 ' + (x1 - 21) + ' ' + (y1 - 21), fill: 'none', stroke: '#ffd27a', 'stroke-width': 2 }, v);
      s('text', { x: x1 + 8, y: y1 - 12, 'font-size': 16, 'font-weight': 800, fill: '#ffd27a' }, v, '45°');
    } else if (o.clip) {
      const c = o.clip * PX;
      s('path', { d: 'M' + x0 + ' ' + y1 + ' L' + x0 + ' ' + (y0 + c) + ' L' + (x0 + c) + ' ' + y0 + ' L' + (x1 - c) + ' ' + y0 + ' L' + x1 + ' ' + (y0 + c) + ' L' + x1 + ' ' + y1 + ' Z', fill: wood, stroke: edge, 'stroke-width': 2 }, v);
      s('path', { d: 'M' + x0 + ' ' + (y0 + c) + ' L' + x0 + ' ' + y0 + ' L' + (x0 + c) + ' ' + y0 + ' Z M' + x1 + ' ' + (y0 + c) + ' L' + x1 + ' ' + y0 + ' L' + (x1 - c) + ' ' + y0 + ' Z', fill: 'rgba(255,80,80,0.25)', stroke: '#ff8080', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }, v);
      s('text', { x: x0 + 4, y: y0 - 6, 'font-size': 12, fill: '#ff9a9a' }, v, 'cut off');
      // the 2 in flat top
      s('line', { x1: x0 + c, y1: y0 - 18, x2: x1 - c, y2: y0 - 18, stroke: '#c8b8ea', 'stroke-width': 1.5 }, v);
      s('text', { x: (x0 + x1) / 2, y: y0 - 24, 'font-size': 14, 'font-weight': 800, fill: '#fff', 'text-anchor': 'middle' }, v, (w - 2 * o.clip) + ' in');
    } else {
      s('rect', { x: x0, y: y0, width: w * PX, height: hgt * PX, fill: wood, stroke: edge, 'stroke-width': 2 }, v);
      for (let i = 1; i < 4; i++) s('line', { x1: x0 + 6, y1: y0 + i * hgt * PX / 4, x2: x1 - 6, y2: y0 + i * hgt * PX / 4 + 3, stroke: '#c99a5a', 'stroke-width': 1 }, v);   // grain
    }
    if (o.noSize) return v;
    // size lines: width under, height on the right
    s('line', { x1: x0, y1: y1 + 18, x2: x1, y2: y1 + 18, stroke: '#c8b8ea', 'stroke-width': 1.5 }, v);
    s('line', { x1: x0, y1: y1 + 12, x2: x0, y2: y1 + 24, stroke: '#c8b8ea', 'stroke-width': 1.5 }, v);
    s('line', { x1: x1, y1: y1 + 12, x2: x1, y2: y1 + 24, stroke: '#c8b8ea', 'stroke-width': 1.5 }, v);
    s('text', { x: (x0 + x1) / 2, y: y1 + 38, 'font-size': 15, 'font-weight': 800, fill: '#fff', 'text-anchor': 'middle' }, v, w + ' in');
    if (!o.round && hgt >= 1) {
      s('line', { x1: x1 + 18, y1: y0, x2: x1 + 18, y2: y1, stroke: '#c8b8ea', 'stroke-width': 1.5 }, v);
      s('text', { x: x1 + 24, y: (y0 + y1) / 2 + 5, 'font-size': 15, 'font-weight': 800, fill: '#fff' }, v, hgt + ' in');
    }
    return v;
  }

  // ── the steps ────────────────────────────────────────────────────────────
  const TABLE_TIP = 'Stuck? Ask your table first. Then ask Mr. Cap.';
  const STEPS = [
    { title: 'Get ready', icon: '📋',
      text: ['You will build your own tabletop basketball game.', 'Your table can help you. But you build your own game, and it is graded on its own.'],
      parts: true,
      tools: [],
      safety: ['Safety glasses on.', 'Hair tied back.'] },
    { title: 'Measure and mark the base', icon: '📏', photo: 'base-mark.jpg',
      text: ['Measure 9 inches on the 3-inch-wide board.', 'Draw a straight line across with a square.', 'Measure twice. Then check with your table.'],
      draw: function () { return partSvg('The base: 9 inches long and 3 inches wide.', 9, 3); },
      tools: ['Ruler', 'Square', 'Pencil'] },
    { title: 'Cut the base', icon: '🪚', photo: 'base-cut.jpg',
      text: ['Put the board in the miter box. Use the 90° slot.', 'Clamp it down.', 'Line up the saw with your line, then cut with slow, gentle strokes.'],
      tools: ['Miter box and saw', 'C-clamp'],
      safety: ['Keep your fingers away from the saw teeth.', 'Carry the saw with the blade pointing down.'] },
    { title: 'Cut the backboard', icon: '🟫', photo: 'backboard.jpg',
      text: ['Measure and cut a 4-inch piece from the 3-inch-wide board.', 'Mark the two top corners. Leave 2 inches flat across the top.', 'Cut off each corner at 45° in the miter box.'],
      draw: function () { return partSvg('The backboard: 4 inches wide and 3 inches tall. The two top corners are cut off at 45 degrees, leaving 2 inches flat on top.', 4, 3, { clip: 1 }); },
      tools: ['Ruler', 'Pencil', 'Miter box and saw', 'C-clamp'],
      safety: ['Clamp the wood. Small pieces move!'] },
    { title: 'Cut the dowel', icon: '🥢', photo: 'dowel.jpg',
      text: ['Measure 9 inches on the wooden dowel and mark it.', 'Cut it in the miter box.'],
      draw: function () { return partSvg('The dowel: 9 inches long.', 9, 0.5, { round: true }); },
      tools: ['Ruler', 'Pencil', 'Miter box and saw'] },
    { title: 'Cut the shooting position', icon: '📐', photo: 'shooter.jpg',
      text: ['Measure 7 inches on the 1-inch-wide strip.', 'Mark it and cut it in the miter box.'],
      draw: function () { return partSvg('The shooting position: 7 inches long and 1 inch wide.', 7, 1); },
      tools: ['Ruler', 'Pencil', 'Miter box and saw'] },
    { title: 'Cut the wedge with the template', icon: '🔺', photo: 'Triangle.jpeg', photoReady: true,
      text: ['Trace the wedge template onto your piece of wood.', 'Line up your line in the yellow miter box.', 'Cut on the line. The template makes every wedge the same shape!'],
      draw: function () { return partSvg('The wedge: a triangle cut at 45 degrees.', 2, 2, { wedge: true, noSize: true }); },
      tools: ['Wedge template', 'Pencil', 'Yellow miter box and saw'],
      word: ['template', 'a pattern you trace, so every part has the same shape.'] },
    { title: 'Teacher check: your parts', icon: '🧑‍🏫', teacher: true,
      text: ['Lay out all your parts: base, backboard, dowel, shooting position and wedge.', 'Show them to Mr. Cap before you drill or glue.'] },
    { title: 'Drill the holes', icon: '🔩', photo: 'drill-fixture-1.jpg', photoReady: true,
      text: ['Mr. Cap will show you where to drill.', 'The fixture is clamped to the drill press table. Push your base (or backboard) into its corner, against the back fence and the side stop. Now every hole lands in the exact same spot.', 'A spade bit makes a big, flat-bottom hole.', 'A twist bit makes a small, round hole.'],
      tools: ['Drill press', 'Drill press fixture', 'Spade bit', 'Twist bit', 'C-clamp'],
      safety: ['Safety glasses on. Hair tied back. No loose sleeves.', 'Clamp the wood. Never hold it with your hand.', 'Everyone else stands 4 feet away.'],
      todoTeacher: 'Where each hole goes and which bit makes it: waiting for Mr. Cap’s photos.' },
    { title: 'Bend the hoop', icon: '⭕', photo: 'hoop.jpg',
      text: ['Take a 6-inch piece of wire.', 'Bend it around the hoop bender to make a circle.', 'Leave a tail to attach it to the backboard.'],
      tools: ['Hoop bender', 'Wire (6 in)'],
      safety: ['Keep your fingers out of the pinch spot.', 'Wire ends are sharp. Point them away from people.'] },
    { title: 'Glue it together', icon: '🧴', photo: 'glue.jpg',
      text: ['Use a small line of wood glue on each joint.', 'Press the parts together. Clamp them if you can.', 'Let the glue dry before you move on.'],
      tools: ['Wood glue', 'C-clamp', 'Paper towel'],
      safety: ['Wipe up drips right away.', 'Wash your hands after.'],
      todoTeacher: 'The order the parts are glued, and how the dowel, backboard and hoop attach: waiting for Mr. Cap’s photos.' },
    { title: 'Add the spoon and the ball', icon: '🥄', photo: 'spoon.jpg',
      text: ['Glue the spoon to the wedge.', 'Tie the bead to a 12-inch string.', 'Tie the other end of the string to your game.'],
      tools: ['Wood glue', 'Spoon', 'Bead', 'String (12 in)'] },
    { title: 'Test it and check quality', icon: '🏀', photo: 'finished.jpg',
      text: ['Take 10 shots. Count how many go in.', 'Check: Is it glued tight? Does the ball reach the hoop?', 'Fix one thing, then test again.'],
      check: ['Every joint is glued tight', 'The hoop is round and level', 'The spoon launches the ball', 'The string is not tangled'] },
    { title: 'Teacher check: finished game', icon: '🏆', teacher: true,
      text: ['Show Mr. Cap your finished game.', 'Show him your best shot!'] }
  ];
  const PARTS = [['Base', '9 × 3 in'], ['Backboard', '4 × 3 in'], ['Wooden dowel', '9 in'], ['Shooting position', '7 × 1 in'], ['Wedge', 'cut at 45°'],
                 ['Spoon', 'glues to the wedge'], ['Hoop', '6 in of wire'], ['Ball (bead)', 'on the string'], ['String', '12 in']];

  // ── saved check marks ────────────────────────────────────────────────────
  let uid = 'anon', done = {}, at = 0;
  function key() { return 'mfg-build-' + uid; }
  function load() { try { done = JSON.parse(localStorage.getItem(key()) || '{}') || {}; } catch (e) { done = {}; } }
  function save() { try { localStorage.setItem(key(), JSON.stringify(done)); } catch (e) {} }
  const isDone = function (i) { return !!done['s' + i]; };

  // ── drawing ──────────────────────────────────────────────────────────────
  const root = document.getElementById('mb-root');
  function bar() {
    const n = STEPS.filter(function (x, i) { return isDone(i); }).length;
    return h('div', { class: 'mb-progress' }, [
      h('div', { class: 'mb-progress-txt', text: n + ' of ' + STEPS.length + ' steps done' }),
      h('div', { class: 'mb-progress-bar' }, [h('div', { class: 'mb-progress-fill', style: 'width:' + (n / STEPS.length * 100) + '%' })])]);
  }
  function stepList() {
    const ol = h('ol', { class: 'mb-steps', 'aria-label': 'All steps' });
    STEPS.forEach(function (st, i) {
      const b = h('button', { type: 'button', class: 'mb-pill' + (i === at ? ' on' : '') + (isDone(i) ? ' done' : '') + (st.teacher ? ' teach' : ''),
        'aria-current': i === at ? 'step' : null, title: st.title, text: isDone(i) ? '✓' : String(i + 1) });
      b.setAttribute('aria-label', 'Step ' + (i + 1) + ': ' + st.title + (isDone(i) ? ' (done)' : ''));
      b.addEventListener('click', function () { go(i); });
      ol.appendChild(h('li', {}, [b]));
    });
    return ol;
  }
  function list(title, items, cls) {
    if (!items || !items.length) return null;
    const ul = h('ul');
    items.forEach(function (t) { ul.appendChild(h('li', { text: t })); });
    return h('div', { class: 'mb-box ' + cls }, [h('div', { class: 'mb-box-title', text: title }), ul]);
  }
  function render() {
    const st = STEPS[at];
    root.textContent = '';
    root.appendChild(bar());
    root.appendChild(stepList());
    const card = h('section', { class: 'mb-card' + (st.teacher ? ' mb-teacher' : '') });
    const title = h('h2', { class: 'mb-title', tabindex: '-1' }, [h('span', { class: 'mb-num', text: 'Step ' + (at + 1) + ' of ' + STEPS.length }), h('span', { class: 'mb-icon', 'aria-hidden': 'true', text: st.icon }), st.title]);
    card.appendChild(title);
    if (st.word) card.appendChild(h('div', { class: 'mb-word' }, [h('span', { class: 'mb-word-tag', text: '📘 Word to know' }), h('strong', { text: st.word[0] }), ' ' + st.word[1]]));
    const cols = h('div', { class: 'mb-cols' });
    const left = h('div', { class: 'mb-left' });
    const ol = h('ol', { class: 'mb-do' });
    st.text.forEach(function (t) { ol.appendChild(h('li', { text: t })); });
    left.appendChild(ol);
    if (st.parts) {
      const tb = h('table', { class: 'mb-parts' }, [h('thead', {}, [h('tr', {}, [h('th', { text: 'Part' }), h('th', { text: 'Size' })])])]);
      const body = h('tbody');
      PARTS.forEach(function (p) { body.appendChild(h('tr', {}, [h('td', { text: p[0] }), h('td', { text: p[1] })])); });
      tb.appendChild(body);
      left.appendChild(tb);
    }
    const tl = list('🧰 Tools', st.tools, 'mb-tools'); if (tl) left.appendChild(tl);
    const sf = list('🥽 Safety', st.safety, 'mb-safety'); if (sf) left.appendChild(sf);
    if (st.check) {
      const box = h('div', { class: 'mb-box mb-qc' }, [h('div', { class: 'mb-box-title', text: '🔍 Quality check' })]);
      st.check.forEach(function (c, k) {
        const id = 'mb-qc-' + k, cb = h('input', { type: 'checkbox', id: id });
        cb.checked = !!done['q' + k];
        cb.addEventListener('change', function () { done['q' + k] = cb.checked; save(); });
        box.appendChild(h('label', { class: 'mb-qc-row', for: id }, [cb, ' ' + c]));
      });
      left.appendChild(box);
    }
    cols.appendChild(left);
    const right = h('div', { class: 'mb-right' });
    if (st.draw) right.appendChild(st.draw());
    if (st.photo && st.photoReady) right.appendChild(h('img', { class: 'mb-photo', src: 'images/mfg/' + st.photo, alt: 'Photo: ' + st.title }));
    else if (st.photo) right.appendChild(h('div', { class: 'mb-photo-coming', text: '📷 Photo coming' }));
    if (st.teacher) right.appendChild(h('div', { class: 'mb-stop', html: '🛑<br><strong>STOP</strong><br>Show Mr. Cap' }));
    if (right.childNodes.length) cols.appendChild(right);
    card.appendChild(cols);
    if (st.todoTeacher && window.MB_TEACHER) card.appendChild(h('p', { class: 'mb-todo', text: '✏️ Teacher note (students don’t see this): ' + st.todoTeacher }));
    if (!st.teacher) card.appendChild(h('p', { class: 'mb-tip', text: '🤝 ' + TABLE_TIP }));
    // the "I did it" box
    const cbId = 'mb-done-' + at, cb = h('input', { type: 'checkbox', id: cbId });
    cb.checked = isDone(at);
    cb.addEventListener('change', function () { done['s' + at] = cb.checked; save(); render(); focusTitle(false); });
    card.appendChild(h('label', { class: 'mb-done' + (cb.checked ? ' on' : ''), for: cbId }, [cb, st.teacher ? ' Mr. Cap checked my work' : ' I finished this step']));
    root.appendChild(card);
    const nav = h('div', { class: 'mb-nav' });
    if (at > 0) nav.appendChild(h('button', { type: 'button', class: 'mb-btn', text: '← Back', onclick: function () { go(at - 1); } }));
    if (at < STEPS.length - 1) nav.appendChild(h('button', { type: 'button', class: 'mb-btn mb-go', text: 'Next step →', onclick: function () { go(at + 1); } }));
    else nav.appendChild(h('a', { class: 'mb-btn mb-go', href: 'manufacturing-lab.html', text: '← Back to the lab' }));
    root.appendChild(nav);
  }
  function focusTitle(scroll) {
    const t = root.querySelector('.mb-title');
    if (t) { try { t.focus({ preventScroll: !scroll }); } catch (e) {} }
  }
  function go(i) {
    at = Math.max(0, Math.min(STEPS.length - 1, i));
    try { history.replaceState(null, '', '#' + (at + 1)); } catch (e) {}
    render();
    window.scrollTo({ top: root.offsetTop - 80, behavior: 'smooth' });
    focusTitle(false);
  }

  window.MfgBuild = {
    steps: STEPS,
    start: function (user, isTeacher) {
      uid = (user && user.uid) || 'anon';
      window.MB_TEACHER = !!isTeacher;
      load();
      const n = parseInt((location.hash || '').slice(1), 10);
      at = n >= 1 && n <= STEPS.length ? n - 1 : 0;
      document.getElementById('mb-loading').style.display = 'none';
      render();
    }
  };
})();
