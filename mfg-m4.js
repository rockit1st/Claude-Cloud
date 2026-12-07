// Manufacturing Lab — Module 4: Making Products (production systems and prototypes)
// Terms from Mr. Capellini's slides (textbook Chapter 8, pp. 148–149):
//   job-lot production    = a specific quantity of product is made (a company is hired to make 100 key chains for a car dealership)
//   custom production     = products are made to order (a baker makes a cake for a customer)
//   continuous production = mass produced, usually on an assembly line (200 million iPhones are made on assembly lines each year)
//   prototype             = a full size model of a product; it looks and works like the actual product but it is not finalized
(function () {
  'use strict';
  const h = SailLab.h;
  function wordFirst(api, el, term, meaning) { const b = api.ui.word(el, term, meaning); el.insertBefore(b, el.firstChild); return b; }

  SailLab.register({
    id: 'production',
    num: 4,
    title: 'Making Products',
    icon: '📦',
    blurb: 'One cake, 100 key chains or millions of phones? Three ways to make products.',
    minutes: 12,
    closed: window.MFG_LOCKED === true,        // locked for students (teachers can still open it): see manufacturing-lab.html
    steps: [
      {
        title: 'Three ways to make products',
        job: 'Learn the 3 production systems.',
        html: '<p>Factories make products in 3 different ways. The way depends on <strong>how many</strong> products are needed.</p>',
        render: function (el, api) {
          wordFirst(api, el, 'production', 'making products.');
          MfgUI.terms(el, [
            { icon: '🎂', word: 'Custom production', meaning: 'Products are made to order, for one customer.', example: 'A baker makes a birthday cake for a customer.' },
            { icon: '🔑', word: 'Job-lot production', meaning: 'A set number of products is made.', example: 'A company is hired to make 100 key chains for a car dealer.' },
            { icon: '📱', word: 'Continuous production', meaning: 'Mass produced, usually on an assembly line.', example: 'About 200 million iPhones are made on assembly lines every year.' }
          ]);
          api.ui.note(el, 'tip', '<strong>Assembly line:</strong> the product moves from one worker or machine to the next. Each one does one job.');
        }
      },
      {
        title: 'Which system?',
        challenge: 'Sort all 9 products: custom, job-lot or continuous?',
        todo: ['Tap a card.', 'Tap the system it uses.', 'Sort all 9.'],
        html: '<p>Ask: <strong>Made for one customer?</strong> Custom. <strong>A set number?</strong> Job-lot. <strong>Millions, nonstop?</strong> Continuous.</p>',
        render: function (el, api) {
          MfgUI.sort(el, api, {
            bins: [{ id: 'c', label: 'Custom', icon: '🎂', sub: 'made to order' }, { id: 'j', label: 'Job-lot', icon: '🔑', sub: 'a set number' },
                   { id: 'm', label: 'Continuous', icon: '📱', sub: 'assembly line' }],
            cards: [{ text: 'A wedding cake for one couple', icon: '🎂', bin: 'c', why: 'It is made to order for one customer. That is custom.' },
                    { text: 'A dress made to fit one person', icon: '👗', bin: 'c', why: 'It is made to order for one person. That is custom.' },
                    { text: 'A cruise ship built for one company', icon: '🚢', bin: 'c', why: 'A big product can be custom too. It is made to order.' },
                    { text: '100 key chains for a car dealer', icon: '🔑', bin: 'j', why: 'A set number for one order. That is job-lot.' },
                    { text: '50 team shirts for our school', icon: '👕', bin: 'j', why: 'A set number for one order. That is job-lot.' },
                    { text: '10,000 skateboards for one store', icon: '🛹', bin: 'j', why: 'Even a big order is job-lot when it is a set number.' },
                    { text: 'Millions of phones every year', icon: '📱', bin: 'm', why: 'Nonstop, on an assembly line. That is continuous.' },
                    { text: 'Cars on an assembly line', icon: '🚗', bin: 'm', why: 'An assembly line makes cars nonstop. That is continuous.' },
                    { text: 'Boxes of cereal, all day long', icon: '🥣', bin: 'm', why: 'The same product, made nonstop. That is continuous.' }],
            doneText: 'All 9 sorted!'
          });
        }
      },
      {
        title: 'Prototypes',
        challenge: 'Pick the prototype.',
        html: '<p>Before a company makes thousands of a new product, it makes a <strong>prototype</strong>. ' +
              'Engineers test the prototype. Then they fix problems <strong>before</strong> making the real thing.</p>',
        render: function (el, api) {
          wordFirst(api, el, 'prototype', 'a full-size model of a product. It looks and works like the real product, but it is not finished yet.');
          const q = h('p', { style: 'font-weight:700;margin-top:10px', text: 'A company is making a new bike. Which one is a prototype?' });
          el.appendChild(q);
          const opts = [
            { t: 'A tiny toy bike, as big as your hand', ok: false, why: 'Too small. A prototype is full size.' },
            { t: 'A full-size bike that rides, made to test before the factory starts', ok: true, why: 'Yes! It is full size, it works, and it is for testing.' },
            { t: 'A drawing of the bike on paper', ok: false, why: 'A drawing is a plan. A prototype is a full-size model that works.' },
            { t: 'One of the million bikes sold in stores', ok: false, why: 'That bike is finished. A prototype is not finished yet.' }
          ];
          const row = h('div', { class: 'mf-choices' });
          const say = h('p', { class: 'mf-say', 'aria-live': 'polite', text: 'Tap your answer.' });
          opts.forEach(function (o) {
            const b = h('button', { type: 'button', class: 'mf-chip', text: o.t });
            b.addEventListener('click', function () {
              say.className = 'mf-say ' + (o.ok ? 'good' : 'bad');
              say.textContent = (o.ok ? '✅ ' : '🤔 ') + o.why;
              if (o.ok) { b.classList.add('placed'); api.done('You found the prototype!'); }
            });
            row.appendChild(b);
          });
          el.appendChild(row);
          el.appendChild(say);
        }
      }
    ],
    quiz: [
      { q: 'A baker makes a cake for one customer. Which production system is this?', options: ['Custom production', 'Job-lot production', 'Continuous production', 'Primary process'], answer: 0, step: 0,
        why: 'It is made to order for one customer. That is custom production.',
        whyNot: ['', 'Job-lot makes a set number of the same product.', 'Continuous makes products nonstop on an assembly line.', 'A primary process makes industrial materials.'],
        hint: 'Made to order, for one person.' },
      { q: 'A company is hired to make 100 key chains. Which production system is this?', options: ['Custom production', 'Job-lot production', 'Continuous production', 'A prototype'], answer: 1, step: 0,
        why: 'A set number of products is made. That is job-lot production.',
        whyNot: ['Custom is one product made to order.', '', 'Continuous runs nonstop. This order stops at 100.', 'A prototype is a test model.'],
        hint: 'Is it a set number?' },
      { q: 'Millions of phones are made on an assembly line. Which system is this?', options: ['Custom production', 'Job-lot production', 'Continuous production', 'Conditioning'], answer: 2, step: 0,
        why: 'Mass produced on an assembly line. That is continuous production.',
        whyNot: ['Custom makes one product for one customer.', 'Job-lot makes a set number, then stops.', '', 'Conditioning changes the inside of a material.'],
        hint: 'Millions, nonstop, on an assembly line.' },
      { q: 'What is custom production?', options: ['Products made to order', 'A set number of products', 'Products made nonstop', 'Products made from trees'], answer: 0, step: 0,
        why: 'In custom production, products are made to order.',
        whyNot: ['', 'That is job-lot production.', 'That is continuous production.', 'Any system can use wood.'],
        hint: 'Think of the baker and the cake.' },
      { q: 'What is job-lot production?', options: ['Products made to order', 'A set number of products', 'Products made nonstop', 'A test model'], answer: 1, step: 0,
        why: 'In job-lot production, a set number of products is made.',
        whyNot: ['That is custom production.', '', 'That is continuous production.', 'That is a prototype.'],
        hint: 'Think of the 100 key chains.' },
      { q: 'What is another name for continuous production?', options: ['Mass production', 'Custom work', 'A prototype', 'Raw material'], answer: 0, step: 0,
        why: 'Continuous production is also called mass production.',
        whyNot: ['', 'Custom work is made to order.', 'A prototype is a test model.', 'A raw material is found in nature.'],
        hint: 'It makes a MASS of products.' },
      { q: 'Your school orders 50 team shirts. Which system is this?', options: ['Custom production', 'Job-lot production', 'Continuous production', 'Primary process'], answer: 1, step: 1,
        why: 'It is a set number of shirts for one order. That is job-lot.',
        whyNot: ['Custom is one product for one customer.', '', 'Continuous runs nonstop, not just 50.', 'A primary process makes industrial materials.'],
        hint: 'Is there a set number?' },
      { q: 'What is a prototype?', options: ['A full-size model that works, made to test', 'A small toy copy of a product', 'A drawing of a product', 'The millionth product made'], answer: 0, step: 2,
        why: 'A prototype is a full-size model. It looks and works like the real product, but it is not finished.',
        whyNot: ['', 'A prototype is full size, not a small toy.', 'A drawing is a plan, not a model.', 'That product is finished. A prototype is not.'],
        hint: 'Look at the Word to know on the prototype step.' },
      { q: 'Why do companies make a prototype?', options: ['To test it and fix problems first', 'To sell it in a store', 'Because it is cheaper', 'To skip the design step'], answer: 0, step: 2,
        why: 'Engineers test the prototype and fix problems before they make the real thing.',
        whyNot: ['', 'A prototype is not finished, so it is not sold.', 'Making a prototype costs extra. It saves money later.', 'A prototype is part of design.'],
        hint: 'What do engineers do with it?' },
      { q: 'What is an assembly line?', options: ['A product moves from job to job', 'A line of people buying', 'A list of materials', 'A line drawn on wood'], answer: 0, step: 0,
        why: 'On an assembly line, the product moves from one worker or machine to the next.',
        whyNot: ['', 'That is a line at a store.', 'That is a materials list.', 'That is a cut line.'],
        hint: 'Look at the tip on the first step.' }
    ]
  });
})();
