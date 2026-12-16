// Manufacturing Lab — Module 4: Making Products (production systems and prototypes)
// Terms from Mr. Capellini's slides (textbook Chapter 8, pp. 148–149):
//   job-lot production    = a specific quantity of product is made (a company is hired to make 100 key chains for a car dealership)
//   custom production     = products are made to order (a baker makes a cake for a customer)
//   continuous production = mass produced, usually on an assembly line (200 million iPhones are made on assembly lines each year)
//   prototype             = a full size model of a product; it looks and works like the actual product but it is not finalized
// Added steps (teacher approved): assembly lines, interchangeable parts (Henry Ford's moving assembly line, 1913, Model T:
// one car went from about 12 hours to about 1½ hours), mass production vs. custom-made, robots and automation,
// natural vs. synthetic materials (rubber is left out on purpose: it can be either one).
(function () {
  'use strict';
  const h = SailLab.h;
  function wordFirst(api, el, term, meaning) { const b = api.ui.word(el, term, meaning); el.insertBefore(b, el.firstChild); return b; }

  SailLab.register({
    id: 'production',
    num: 4,
    title: 'Making Products',
    icon: '📦',
    blurb: 'One cake or millions of phones? Assembly lines, robots, and what products are made of.',
    minutes: 25,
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
      },
      {
        title: 'Assembly lines',
        challenge: 'Put the assembly line stations in order.',
        todo: ['Tap the FIRST step.', 'Keep tapping the next step.', 'Get all 5 in order.'],
        html: '<p>On an <strong>assembly line</strong>, each worker or machine is a <strong>station</strong>. Each station does <strong>one job</strong>, again and again.</p>' +
              '<p>Pretend our class makes basketball games on an assembly line. Each table is one station. ' +
              'The game moves from table to table. Which station comes first?</p>',
        render: function (el, api) {
          wordFirst(api, el, 'assembly line', 'the product moves from one worker or machine to the next. Each one does one job.');
          MfgUI.order(el, api, {
            items: [{ text: 'Cut the wood parts to size', icon: '🪚', hint: 'Before anything else, the parts have to be cut from the wood.' },
                    { text: 'Drill the holes', icon: '🔩', hint: 'The parts are cut. The holes go in before anything is glued.' },
                    { text: 'Glue the parts together', icon: '🧴', hint: 'The parts are cut and drilled. Now put them together.' },
                    { text: 'Add the spoon and the ball', icon: '🥄', hint: 'The game is glued together. What small parts go on next?' },
                    { text: 'Test it and check quality', icon: '✅', hint: 'Last, make sure the game works.' }],
            doneText: 'Your assembly line is in order!'
          });
          api.ui.note(el, 'tip', 'Each worker does the same job all day, so they get fast and good at it. That is why assembly lines can make so many products.');
        }
      },
      {
        title: 'Interchangeable parts',
        job: 'Learn why every part must be the same size, and how Henry Ford used it.',
        html: '<p>On an assembly line, any part has to fit any product. So every part is made <strong>exactly the same size</strong>.</p>' +
              '<p>Example: a AA battery from any store fits any TV remote that takes AA batteries.</p>' +
              '<p>Factories use <strong>jigs</strong> and <strong>fixtures</strong> to make parts exactly the same. A jig or fixture holds the material or guides the tool to the same spot every time, so no one has to measure each part again.</p>' +
              '<p>That makes workers <strong>faster</strong> (more efficient), makes <strong>fewer mistakes</strong>, and lets a factory make <strong>more products</strong> in the same time (better productivity).</p>',
        render: function (el, api) {
          wordFirst(api, el, 'interchangeable parts', 'parts made exactly the same, so any part fits any product.');
          el.appendChild(h('p', { style: 'font-weight:700;margin-top:10px', text: '🚗 Henry Ford and the Model T' }));
          el.appendChild(h('p', { text: 'In 1913, Henry Ford’s car factory started a moving assembly line to make the Model T car. ' +
            'The car moved past the workers. Each worker did one job. Every part was the same, so every part fit.' }));
          el.appendChild(h('p', { style: 'font-weight:700', text: 'Time to build one Model T:' }));
          const flow = h('div', { class: 'mf-flow', role: 'img', 'aria-label': 'Before the moving line, one Model T took about 12 hours to build. With the moving line, it took about 1 and a half hours.' });
          [['🛠️', 'Before', 'about 12 hours'], ['🚗', 'Moving line', 'about 1½ hours']].forEach(function (x, i) {
            if (i) flow.appendChild(h('span', { class: 'mf-flow-arrow', 'aria-hidden': 'true', text: '➜' }));
            flow.appendChild(h('div', { class: 'mf-flow-box' }, [h('div', { class: 'mf-flow-ico', text: x[0] }), h('strong', { text: x[1] }), h('span', { text: x[2] })]));
          });
          el.appendChild(flow);
          api.ui.note(el, 'tip', 'Faster building made the Model T cost less. Many more families could buy a car.');
        }
      },
      {
        title: 'Mass production or custom-made?',
        challenge: 'Pick the better way for all 4 products.',
        todo: ['Read the product.', 'Tap Mass production or Custom-made.', 'Do all 4.'],
        html: '<p><strong>Mass production</strong> is another name for continuous production. <strong>Custom-made</strong> means made to order, like custom production.</p>',
        render: function (el, api) {
          const tbl = h('table', { class: 'mf-compare' }, [
            h('thead', {}, [h('tr', {}, [h('th', { text: '' }), h('th', { scope: 'col', text: '📱 Mass production' }), h('th', { scope: 'col', text: '🎂 Custom-made' })])]),
            h('tbody', {}, [['⏱️ Speed', 'Fast', 'Slow'], ['💲 Cost for each one', 'Low', 'High'], ['🧩 All the same?', 'Yes, every one is the same', 'No, made just for you']].map(function (r) {
              return h('tr', {}, [h('th', { scope: 'row', text: r[0] }), h('td', { text: r[1] }), h('td', { text: r[2] })]);
            }))]);
          el.appendChild(tbl);
          el.appendChild(h('p', { style: 'font-weight:700;margin-top:14px', text: 'Which is better for each product?' }));
          const items = [
            { t: 'Crayons for every store in the country', icon: '🖍️', ans: 'm', why: 'Millions of crayons, all the same, at a low cost. Mass production!' },
            { t: 'Braces made to fit one kid’s teeth', icon: '😁', ans: 'c', why: 'Braces must fit one person’s teeth. Custom-made!' },
            { t: 'A car that lots of families can afford', icon: '🚗', ans: 'm', why: 'Mass production makes each car cost less. That is what Henry Ford did.' },
            { t: 'A costume made to fit one actor in a movie', icon: '🦸', ans: 'c', why: 'It is made for one person. Custom-made!' }
          ];
          const say = h('p', { class: 'mf-say', 'aria-live': 'polite', text: 'Tap your answer for each product.' });
          let right = 0;
          items.forEach(function (it) {
            const box = h('div', { class: 'mf-pick', role: 'group', 'aria-label': it.t });
            box.appendChild(h('p', { class: 'mf-pick-q' }, [h('span', { class: 'mf-card-ico', 'aria-hidden': 'true', text: it.icon }), h('span', { text: it.t })]));
            const row = h('div', { class: 'mf-zone-row' });
            let solved = false;
            [['m', '📱 Mass production'], ['c', '🎂 Custom-made']].forEach(function (o) {
              const b = h('button', { type: 'button', class: 'mf-chip', text: o[1] });
              b.addEventListener('click', function () {
                if (solved) return;
                if (o[0] === it.ans) {
                  solved = true; right++;
                  b.classList.add('placed');
                  say.className = 'mf-say good';
                  say.textContent = '✅ ' + it.why;
                  if (right === items.length) api.done('You picked the right way for all 4!');
                } else {
                  b.classList.add('shake');
                  setTimeout(function () { b.classList.remove('shake'); }, 450);
                  say.className = 'mf-say bad';
                  say.textContent = '🤔 Not this one. Ask: is it made for one person, or for millions of people?';
                }
              });
              row.appendChild(b);
            });
            box.appendChild(row);
            el.appendChild(box);
          });
          el.appendChild(say);
        }
      },
      {
        title: 'Robots in factories',
        job: 'Learn what robots do in a factory, and what people still do.',
        html: '<p>Many factories use <strong>robots</strong>. A factory robot is a machine run by a computer. It does the same job over and over.</p>',
        render: function (el, api) {
          wordFirst(api, el, 'automation', 'machines run by computers doing a job by themselves.');
          el.appendChild(h('p', { style: 'font-weight:700;margin-top:10px', text: '🤖 Robots are good at:' }));
          MfgUI.terms(el, [
            { icon: '🔁', word: 'Same job', meaning: 'Doing the same job again and again, the same way every time.', example: 'welding the same spot on every car' },
            { icon: '🏋️', word: 'Heavy jobs', meaning: 'Lifting things that are too heavy for people.', example: 'lifting a whole car door' },
            { icon: '⚠️', word: 'Dangerous jobs', meaning: 'Jobs that could hurt a person.', example: 'spray painting, very hot metal' }
          ]);
          el.appendChild(h('p', { style: 'font-weight:700;margin-top:10px', text: '🧑‍🔧 People still:' }));
          el.appendChild(h('ul', { class: 'mf-rules' }, [['✏️', 'Design the products'], ['💻', 'Program the robots'], ['🔧', 'Fix robots when they break'], ['🔍', 'Check the quality']].map(function (x) {
            return h('li', {}, [h('span', { class: 'mf-ico', 'aria-hidden': 'true', text: x[0] }), h('span', { text: x[1] })]);
          })));
          api.ui.note(el, 'tip', 'Robots do not get tired or bored. But a robot only does what a person programs it to do.');
        }
      },
      {
        title: 'Natural or synthetic?',
        challenge: 'Sort all 9 materials: natural or synthetic?',
        todo: ['Tap a card.', 'Tap NATURAL or SYNTHETIC.', 'Sort all 9.'],
        html: '<p>Products are made from two kinds of materials.</p>',
        render: function (el, api) {
          MfgUI.terms(el, [
            { icon: '🌿', word: 'Natural', meaning: 'Comes from plants, animals or the ground.', example: 'wood, cotton, wool, leather, stone' },
            { icon: '🧪', word: 'Synthetic', meaning: 'Made by people from chemicals, often from oil.', example: 'plastic, nylon, polyester' }
          ]);
          el.appendChild(h('p', { html: 'Ask: <strong>Did it come from a plant, an animal or the ground?</strong> Natural. <strong>Was it made from chemicals?</strong> Synthetic.' }));
          MfgUI.sort(el, api, {
            bins: [{ id: 'n', label: 'Natural', icon: '🌿', sub: 'plants, animals, the ground' },
                   { id: 's', label: 'Synthetic', icon: '🧪', sub: 'made from chemicals' }],
            cards: [{ text: 'Wood', icon: '🪵', bin: 'n', why: 'Wood comes from trees, a plant. It is natural.' },
                    { text: 'Cotton', icon: '☁️', bin: 'n', why: 'Cotton grows on a plant. It is natural.' },
                    { text: 'Wool', icon: '🐑', bin: 'n', why: 'Wool comes from sheep, an animal. It is natural.' },
                    { text: 'Leather', icon: '👞', bin: 'n', why: 'Leather is made from animal skin. It is natural.' },
                    { text: 'Stone', icon: '🪨', bin: 'n', why: 'Stone comes from the ground. It is natural.' },
                    { text: 'Plastic water bottle', icon: '🧴', bin: 's', why: 'Plastic is made from chemicals, often from oil. It is synthetic.' },
                    { text: 'Nylon backpack', icon: '🎒', bin: 's', why: 'Nylon is made from chemicals. It is synthetic.' },
                    { text: 'Polyester sports shirt', icon: '🎽', bin: 's', why: 'Polyester is made from chemicals, often from oil. It is synthetic.' },
                    { text: 'Plastic toy bricks', icon: '🧱', bin: 's', why: 'Plastic is made from chemicals, often from oil. It is synthetic.' }],
            doneText: 'All 9 sorted!'
          });
          api.ui.note(el, 'tip', '<strong>Your basketball game:</strong> the base, backboard and dowel are wood, so they are <strong>natural</strong>. ' +
            'The wood was cut into lumber, but it is still wood from a tree.');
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
        hint: 'Look at the tip on the first step.' },
      { q: 'On an assembly line, what does each station do?', options: ['One job, again and again', 'Every job to make the whole product', 'Sells the product to customers', 'Draws the plan for the product'], answer: 0, step: 3,
        why: 'Each station does one job, again and again. Then the product moves to the next station.',
        whyNot: ['', 'One station does one job. The whole line makes the whole product.', 'Selling happens after the product is made.', 'The plan is made before the assembly line starts.'],
        hint: 'Each table did one thing to the basketball game.' },
      { q: 'On the basketball game assembly line, which station comes LAST?', options: ['Test it and check quality', 'Cut the wood parts to size', 'Drill the holes', 'Glue the parts together'], answer: 0, step: 3,
        why: 'Last, you test the game and check its quality. You can only test it when it is all done.',
        whyNot: ['', 'Cutting the parts is the first station.', 'Drilling comes before gluing.', 'Gluing comes before the spoon, the ball and the test.'],
        hint: 'Look at the order you made on the Assembly lines step.' },
      { q: 'What are interchangeable parts?', options: ['Parts made the same, so any one fits', 'Parts cut to a different size for each product', 'Parts filed by hand to fit just one product', 'Parts that change color'], answer: 0, step: 4,
        why: 'Interchangeable parts are made exactly the same, so any part fits any product.',
        whyNot: ['', 'Then a part would fit only one product. Interchangeable parts are all the same.', 'Interchangeable parts fit any product, not just one.', 'Interchange means swap, not change color.'],
        hint: 'Think of the AA battery that fits any remote.' },
      { q: 'In 1913, what did Henry Ford’s factory start using to make the Model T?', options: ['A moving assembly line', 'Robots run by computers', 'Custom production for each buyer', '3D printers'], answer: 0, step: 4,
        why: 'In 1913, Ford’s factory started a moving assembly line. The car moved past the workers.',
        whyNot: ['', 'Factory robots came many years later, in the 1960s.', 'Ford made millions of Model Ts, all the same. That is mass production.', '3D printers were invented much later, in the 1980s.'],
        hint: 'The car moved past the workers.' },
      { q: 'You need 1 million pencils that each cost very little. Which way of making them is better?', options: ['Mass production', 'Custom-made', 'A prototype', 'Made by hand, one at a time'], answer: 0, step: 5,
        why: 'Mass production makes lots of the same product fast, and each one costs less.',
        whyNot: ['', 'Custom-made is slow and costs more for each one.', 'A prototype is one test model, not a million pencils.', 'Making them one at a time by hand is too slow and costs more.'],
        hint: 'A million, all the same, low cost.' },
      { q: 'What is one good thing about a custom-made product?', options: ['It is made just for you', 'It always costs less', 'It is made faster', 'It comes off an assembly line'], answer: 0, step: 5,
        why: 'A custom-made product is made to order, just for you.',
        whyNot: ['', 'Custom-made products usually cost more for each one.', 'Custom-made is slower than mass production.', 'Mass-produced products come off an assembly line.'],
        hint: 'Think of the braces made for one kid’s teeth.' },
      { q: 'A factory job is heavy, dangerous and the same every time. What do many factories use for it?', options: ['A robot', 'A new worker', 'The customer', 'A prototype'], answer: 0, step: 6,
        why: 'Robots do the same job again and again. They can do heavy and dangerous jobs so people stay safe.',
        whyNot: ['', 'A heavy, dangerous job could hurt a worker. A robot can do it.', 'Customers buy the product. They do not work in the factory.', 'A prototype is a test model, not a worker.'],
        hint: 'Look at the Robots in factories step.' },
      { q: 'In a factory, who programs the robots and fixes them when they break?', options: ['People', 'The robots fix themselves', 'The products on the line', 'The store that sells them'], answer: 0, step: 6,
        why: 'People program the robots and fix them. People also design products and check the quality.',
        whyNot: ['', 'A robot only does what a person programs it to do.', 'Products are what the factory makes. They cannot fix anything.', 'The store sells products. It does not work in the factory.'],
        hint: 'A robot only does what a person programs it to do.' },
      { q: 'Which material is SYNTHETIC?', options: ['Nylon', 'Wool', 'Cotton', 'Leather'], answer: 0, step: 7,
        why: 'Nylon is made by people from chemicals. It is synthetic.',
        whyNot: ['', 'Wool comes from sheep. It is natural.', 'Cotton grows on a plant. It is natural.', 'Leather is made from animal skin. It is natural.'],
        hint: 'Which one was made from chemicals?' },
      { q: 'Is the wood in your basketball game natural or synthetic?', options: ['Natural', 'Synthetic', 'Both at once', 'Neither one'], answer: 0, step: 7,
        why: 'Wood comes from trees, so it is natural. It was cut into lumber, but it is still wood.',
        whyNot: ['', 'Synthetic materials are made from chemicals. Wood grows on trees.', 'Wood is only natural. It comes from a tree.', 'Wood is a material from a plant. That makes it natural.'],
        hint: 'Where does wood come from?' }
    ]
  });
})();
