// Manufacturing Lab — Module 6: Quality Control & Finishing
//   quality control = checking parts against the plan · tolerance = how close to the plan is close enough (our class: 1/16 inch)
//   inspect → measure → pass, fix it (too long: trim it) or make a new one (too short: you can't add wood back)
//   sanding: with the grain, coarse to fine (a bigger grit number = finer paper) · a finish (a coat) protects the wood and
//   looks good (kept generic: only the finish Mr. Cap gives you, his directions) · test the finished game, fix one thing, test again
//   (the build guide's "Test it and check quality" step).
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
  function flow(el, label, boxes) {
    const f = h('div', { class: 'mf-flow', role: 'img', 'aria-label': label });
    boxes.forEach(function (x, i) {
      if (i) f.appendChild(h('span', { class: 'mf-flow-arrow', 'aria-hidden': 'true', text: '➜' }));
      f.appendChild(h('div', { class: 'mf-flow-box' }, [h('div', { class: 'mf-flow-ico', text: x[0] }), h('strong', { text: x[1] }), h('span', { text: x[2] })]));
    });
    el.appendChild(f);
  }
  // a row of picks, one box per item (like Module 4's "mass production or custom-made?")
  //   items: [{ t, icon, sub, ans, why }], choices: [[value, label]], wrong(item, value) → the line for a wrong tap
  function picks(el, api, items, choices, wrong, doneText) {
    const say = h('p', { class: 'mf-say', 'aria-live': 'polite', text: 'Tap your answer for each one.' });
    let right = 0;
    items.forEach(function (it) {
      const box = h('div', { class: 'mf-pick', role: 'group', 'aria-label': it.t });
      box.appendChild(h('p', { class: 'mf-pick-q' }, [h('span', { class: 'mf-card-ico', 'aria-hidden': 'true', text: it.icon }), h('span', { text: it.t })]));
      if (it.sub) box.appendChild(h('p', { class: 'mf-pick-sub', text: it.sub }));
      const row = h('div', { class: 'mf-zone-row' });
      let solved = false;
      choices.forEach(function (o) {
        const b = h('button', { type: 'button', class: 'mf-chip', text: o[1] });
        b.addEventListener('click', function () {
          if (solved) return;
          if (o[0] === it.ans) {
            solved = true; right++;
            b.classList.add('placed');
            box.classList.add('mf-pick-done');
            say.className = 'mf-say good';
            say.textContent = '✅ ' + it.why;
            if (right === items.length) api.done(doneText);
          } else {
            b.classList.add('shake');
            setTimeout(function () { b.classList.remove('shake'); }, 450);
            say.className = 'mf-say bad';
            say.textContent = '🤔 ' + wrong(it, o[0]);
          }
        });
        row.appendChild(b);
      });
      box.appendChild(row);
      el.appendChild(box);
    });
    el.appendChild(say);
  }

  // a board seen from above with its grain, an arrow along it (✅) and one across it (❌)
  function grainSvg() {
    const v = s('svg', { viewBox: '0 0 640 172', class: 'mf-scene', role: 'img', 'aria-label': 'A board with grain lines running along it. Sand along the grain lines, not across them.' });
    s('rect', { x: 0, y: 0, width: 640, height: 172, fill: '#1c1233' }, v);
    s('rect', { x: 40, y: 16, width: 560, height: 124, rx: 4, fill: '#e0b97a', stroke: '#8a5a2b', 'stroke-width': 2 }, v);
    [34, 50, 98, 112, 124, 134].forEach(function (y, i) {
      s('path', { d: 'M46 ' + y + ' q140 ' + (i % 2 ? 8 : -8) + ' 280 0 t270 0', fill: 'none', stroke: '#b9884a', 'stroke-width': 2 }, v);
    });
    s('line', { x1: 150, y1: 84, x2: 420, y2: 84, stroke: '#2d8a4e', 'stroke-width': 7, 'stroke-linecap': 'round' }, v);
    s('path', { d: 'M436 84 l-22 -14 v28 z', fill: '#2d8a4e' }, v);
    s('path', { d: 'M134 84 l22 -14 v28 z', fill: '#2d8a4e' }, v);
    s('text', { x: 285, y: 70, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 900, fill: '#14532d' }, v, '✅ With the grain');
    s('line', { x1: 520, y1: 28, x2: 520, y2: 130, stroke: '#c0392b', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-dasharray': '10 8' }, v);
    s('text', { x: 520, y: 165, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 800, fill: '#ff9a9a' }, v, '❌ Across');
    return v;
  }

  SailLab.register({
    id: 'quality',
    num: 6,
    title: 'Quality Control & Finishing',
    icon: '🔍',
    blurb: 'Check your parts against the plan, sand and finish them, then test your game.',
    minutes: 20,
    closed: window.MFG_LOCKED === true,        // locked for students (teachers can still open it): see manufacturing-lab.html
    steps: [
      {
        title: 'Quality control',
        job: 'Learn how to check a part against the plan.',
        html: '<p>Every factory checks its parts. A part that is the wrong size may not fit, and the product may not work.</p>',
        render: function (el, api) {
          wordFirst(api, el, 'quality control', 'checking parts against the plan to make sure they are right.');
          MfgUI.terms(el, [
            { icon: '🔍', word: 'Inspect', meaning: 'Look closely and measure a part to check it.', example: 'measure your base with a ruler' },
            { icon: '🎯', word: 'Tolerance', meaning: 'How close to the plan is close enough.', example: 'in our class, within 1/16 inch' }
          ]);
          el.appendChild(h('p', { style: 'font-weight:700;margin-top:10px', text: 'Example: the plan says the base is 9 inches. The tolerance is 1/16 inch.' }));
          flow(el, 'A base from 8 15/16 inches to 9 1/16 inches passes. Shorter or longer does not.', [
            ['⬅️', '8 15/16 in', 'shortest OK'], ['🎯', '9 in', 'the plan'], ['➡️', '9 1/16 in', 'longest OK']]);
          el.appendChild(h('p', { text: 'After you inspect a part, there are 3 choices:' }));
          el.appendChild(h('ul', { class: 'mf-rules' }, [['✅', 'Pass: it is within the tolerance.'], ['🔧', 'Fix it: too long? Trim a little off.'],
            ['🔁', 'Make a new one: too short? You can’t add wood back.']].map(function (x) {
            return h('li', {}, [h('span', { class: 'mf-ico', 'aria-hidden': 'true', text: x[0] }), h('span', { text: x[1] })]);
          })));
        }
      },
      {
        title: 'Pass or fix?',
        challenge: 'Inspect all 6 parts. Pass, fix it, or make a new one?',
        todo: ['Compare the plan size and the measured size.', 'Within 1/16 inch? Pass.', 'Too long? Fix it. Too short? Make a new one.'],
        html: '<p>You are the quality inspector. The tolerance is <strong>1/16 inch</strong>.</p>',
        render: function (el, api) {
          picks(el, api, [
            { t: 'Base', icon: '🟫', sub: 'Plan: 9 in · Measured: 9 in', ans: 'p', why: 'It matches the plan exactly. Pass!' },
            { t: 'Dowel', icon: '🥢', sub: 'Plan: 9 in · Measured: 8 3/4 in', ans: 'n', why: '1/4 inch too short. You can’t add wood back, so make a new dowel.' },
            { t: 'Backboard', icon: '🟧', sub: 'Plan: 4 in · Measured: 4 3/8 in', ans: 'f', why: '3/8 inch too long. Trim it to 4 inches, then measure again.' },
            { t: 'Shooting position', icon: '📐', sub: 'Plan: 7 in · Measured: 6 15/16 in', ans: 'p', why: 'Only 1/16 inch short. That is within the tolerance. Pass!' },
            { t: 'Second base', icon: '🟫', sub: 'Plan: 9 in · Measured: 9 1/16 in', ans: 'p', why: 'Only 1/16 inch long. That is within the tolerance. Pass!' },
            { t: 'Second backboard', icon: '🟧', sub: 'Plan: 4 in · Measured: 4 1/8 in', ans: 'f', why: '1/8 inch is more than 1/16 inch. It is too long, so trim it.' }
          ], [['p', '✅ Pass'], ['f', '🔧 Fix it'], ['n', '🔁 Make a new one']], function (it, v) {
            if (v === 'p') return 'Not within 1/16 inch. Find the difference between the plan and the measured size.';
            if (it.ans === 'p') return 'Look again: the difference is 1/16 inch or less. That is close enough.';
            if (v === 'f') return 'It is too short. Can you add wood back on?';
            return 'It is too long. You don’t need a new one: you can trim it.';
          }, 'You inspected all 6 parts!');
        }
      },
      {
        title: 'Sanding',
        challenge: 'Put the sandpaper in order, first to last.',
        todo: ['Tap the sandpaper you use FIRST.', 'Keep tapping the next one.', 'Get all 4 in order.'],
        html: '<p>Sanding makes the wood smooth. Each sandpaper has a <strong>grit</strong> number. ' +
              'A <strong>small</strong> number is <strong>coarse</strong> (rough, big bumps). A <strong>bigger</strong> number is <strong>finer</strong> (smoother).</p>' +
              '<p>Start with coarse paper. Then use finer and finer paper.</p>',
        render: function (el, api) {
          wordFirst(api, el, 'grain', 'the lines in wood. They run along the board. Always sand with the grain, not across it.');
          el.appendChild(grainSvg());
          MfgUI.order(el, api, {
            items: [{ text: '60 grit: coarse', icon: '🪨', hint: 'Start with the roughest paper: the smallest number.' },
                    { text: '100 grit: medium', icon: '🧱', hint: 'Coarse is done. Which number is next?' },
                    { text: '150 grit: fine', icon: '📄', hint: 'Keep going: the next bigger number.' },
                    { text: '220 grit: very fine', icon: '🧈', hint: 'The biggest number is the smoothest. It is last.' }],
            doneText: 'Coarse to fine: all in order!'
          });
          api.ui.note(el, 'warn', 'Sanding across the grain leaves scratches. Sand with the grain, and wear safety glasses at the sander.');
        }
      },
      {
        title: 'Finishing',
        job: 'Learn why a finish goes on the wood, and plan yours.',
        html: '<p>A <strong>finish</strong> is a coat on the wood, like paint or a clear coat. In our class, you pick a <strong>theme</strong> and color your game with <strong>paint markers</strong>.</p>',
        render: function (el, api) {
          wordFirst(api, el, 'finish', 'a coat on the wood that protects it and makes it look good.');
          MfgUI.terms(el, [
            { icon: '🛡️', word: 'Protects', meaning: 'It keeps dirt, water and scratches off the wood.', example: 'a coat on a wood table' },
            { icon: '✨', word: 'Looks good', meaning: 'It makes the wood look nice and shows your style.', example: 'a backboard colored with paint markers' }
          ]);
          el.appendChild(h('p', { style: 'font-weight:700;margin-top:10px', text: 'The order:' }));
          flow(el, 'Sand, then wipe off the dust, then plan your theme, then color with paint markers, then let it dry.', [
            ['🧽', 'Sand', 'coarse to fine'], ['🧻', 'Wipe', 'the dust off'], ['💡', 'Plan', 'pick a theme'], ['🖍️', 'Color', 'paint markers'], ['⏳', 'Dry', 'don’t touch']]);
          api.ui.note(el, 'tip', '<strong>Pick a theme:</strong> your favorite team, an animal, space, your name… Sketch it on paper first, then color the wood.');
          api.ui.note(el, 'warn', 'Shake and test a paint marker on scrap paper first. Color in thin layers and let each one dry. Cap the marker when you are done.');
          api.ui.note(el, 'tip', 'Remember Module 3? Painting a coat on wood is a kind of <strong>combining</strong>.');
        }
      },
      {
        title: 'Test your game',
        challenge: 'Your game has 3 problems. Pick the best fix for each one.',
        todo: ['Read the problem.', 'Tap the best fix.', 'Fix all 3.'],
        html: '<p>A factory tests its products before it sells them. You test your game too:</p>' +
              '<ul><li>Does the spoon launch the ball?</li><li>Does the ball reach the hoop?</li><li>Is every joint glued tight?</li></ul>' +
              '<p>Found a problem? <strong>Fix one thing, then test again.</strong></p>',
        render: function (el, api) {
          picks(el, api, [
            { t: 'The backboard wobbles when the ball hits it.', icon: '🟧', ans: 'g', why: 'Glue it again and clamp it until the glue dries. Then test again.' },
            { t: 'The hoop is bent and not round.', icon: '⭕', ans: 'b', why: 'Bend it round again on the hoop bender. Then test again.' },
            { t: 'The spoon comes loose from the wedge.', icon: '🥄', ans: 'g', why: 'Glue the spoon on again and let it dry. Then test again.' }
          ], [['g', '🧴 Glue and clamp it'], ['b', '⭕ Bend it on the hoop bender'], ['x', '🙈 Hand it in anyway']], function (it, v) {
            if (v === 'x') return 'A product with a problem is not ready. Fix it first, then test again.';
            return 'That fix is for a different problem. What is wrong with this part?';
          }, 'You fixed all 3 problems!');
          api.ui.note(el, 'build', '🏀 Last, take 10 shots and count how many go in. Then show Mr. Cap your finished game!');
        }
      }
    ],
    quiz: [
      { q: 'What is quality control?', options: ['Making parts as fast as you can', 'Checking parts against the plan', 'Buying new tools for the shop', 'Painting every part the same color'], answer: 1, step: 0,
        why: 'Quality control is checking parts against the plan to make sure they are right.',
        whyNot: ['Fast is good, but quality control is about being right.', '', 'Tools help, but quality control means checking parts.', 'Paint is a finish. Quality control means checking parts.'],
        hint: 'Look at the Word to know on the first step.' },
      { q: 'What is a tolerance?', options: ['How long the glue takes to dry', 'How many parts are in the game', 'How close is close enough', 'How heavy the finished game is'], answer: 2, step: 0,
        why: 'A tolerance is how close to the plan is close enough. In our class it is 1/16 inch.',
        whyNot: ['That is the drying time.', 'That is the parts list.', '', 'That is the weight.'],
        hint: 'In our class it is 1/16 inch.' },
      { q: 'The plan says 9 in. The tolerance is 1/16 in. Which base passes?', options: ['A base that is 9 1/4 in', 'A base that is 8 3/4 in', 'A base that is 9 1/2 in', 'A base that is 9 1/16 in'], answer: 3, step: 1,
        why: '9 1/16 in is only 1/16 inch longer than the plan. That is within the tolerance.',
        whyNot: ['9 1/4 in is 1/4 inch too long.', '8 3/4 in is 1/4 inch too short.', '9 1/2 in is 1/2 inch too long.', ''],
        hint: 'Which one is no more than 1/16 inch from 9 inches?' },
      { q: 'Your dowel should be 9 in. It is 8 1/2 in. What should you do?', options: ['Make a new dowel', 'Trim a little off the end', 'Pass it, it is close', 'Sand the end smooth'], answer: 0, step: 1,
        why: 'It is too short, and you can’t add wood back. Make a new one.',
        whyNot: ['', 'Trimming makes it even shorter.', '1/2 inch is much more than the 1/16 inch tolerance.', 'Sanding makes it a little shorter, not longer.'],
        hint: 'Is it too long or too short?' },
      { q: 'Your backboard should be 4 in. It is 4 1/4 in. What should you do?', options: ['Make it longer', 'Trim it to 4 in', 'Pass it as it is', 'Throw the game away'], answer: 1, step: 1,
        why: 'It is too long, so you can fix it. Trim it to 4 inches, then measure again.',
        whyNot: ['It is already too long.', '', '1/4 inch is more than the 1/16 inch tolerance.', 'You can fix this part. Just trim it.'],
        hint: 'Too long? You can fix it.' },
      { q: 'Which way should you sand wood?', options: ['Across the grain', 'In small circles', 'With the grain', 'Any way is fine'], answer: 2, step: 2,
        why: 'Sand with the grain, along the lines in the wood. Then you don’t leave scratches.',
        whyNot: ['Sanding across the grain leaves scratches.', 'Circles leave swirl scratches. Sand with the grain.', '', 'The way you sand matters. Go with the grain.'],
        hint: 'Look at the board picture on the Sanding step.' },
      { q: 'Which sandpaper should you use FIRST?', options: ['220 grit (very fine)', '150 grit (fine)', '100 grit (medium)', '60 grit (coarse)'], answer: 3, step: 2,
        why: 'Start with coarse paper, the smallest number. Then use finer and finer paper.',
        whyNot: ['220 is the smoothest. It is used last.', '150 comes after 100.', '100 comes after 60.', ''],
        hint: 'Start rough, end smooth.' },
      { q: 'On sandpaper, what does a bigger grit number mean?', options: ['Finer, smoother paper', 'Coarser, rougher paper', 'A bigger sheet of paper', 'An older piece of paper'], answer: 0, step: 2,
        why: 'A bigger grit number means finer, smoother sandpaper.',
        whyNot: ['', 'A small number is coarse. A big number is fine.', 'The number is about the grit, not the size of the sheet.', 'The number is about the grit, not the age.'],
        hint: '220 grit is used last, to make it smooth.' },
      { q: 'Why do you put a finish (a coat) on wood?', options: ['It makes the parts fit the plan', 'It protects the wood and looks good', 'It makes the glue dry much faster', 'It turns wood into a raw material'], answer: 1, step: 3,
        why: 'A finish keeps dirt, water and scratches off the wood, and it makes the wood look good.',
        whyNot: ['A finish does not change the size. Quality control checks the size.', '', 'A finish does not dry the glue.', 'Wood stays wood. A raw material is found in nature.'],
        hint: 'Look at the two cards on the Finishing step.' },
      { q: 'You test your game. The backboard wobbles. What do you do next?', options: ['Hand it in without a fix', 'Change five things at once', 'Give up and start a new game', 'Fix one thing, then test again'], answer: 3, step: 4,
        why: 'Fix one thing, like gluing and clamping the backboard. Then test again to see if it worked.',
        whyNot: ['A product with a problem is not ready.', 'Then you can’t tell which change fixed it.', 'One problem does not mean a new game. Fix it.', ''],
        hint: 'Look at the Test your game step.' }
    ]
  });
})();
