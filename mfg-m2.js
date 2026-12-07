// Manufacturing Lab — Module 2: What Is Manufacturing?
// Terms from Mr. Capellini's "Manufacturing" slides (and textbook Chapter 8, pp. 138–141):
//   manufacturing = changing materials into usable products (wood → furniture, steel → cars, aluminum → bikes, cotton → clothing)
//   raw materials = materials as they are found in nature (iron ore, wood, copper, cotton)
//   industrial materials = materials that are used to make products (a tree is cut down and processed into pieces of
//   wood; those pieces are used to build a home)
(function () {
  'use strict';
  const h = SailLab.h;
  function wordFirst(api, el, term, meaning) { const b = api.ui.word(el, term, meaning); el.insertBefore(b, el.firstChild); return b; }

  SailLab.register({
    id: 'materials',
    num: 2,
    title: 'What Is Manufacturing?',
    icon: '🏭',
    blurb: 'How do materials become the things you use every day?',
    minutes: 10,
    closed: window.MFG_LOCKED === true,        // locked for students (teachers can still open it): see manufacturing-lab.html
    steps: [
      {
        title: 'Manufacturing makes products',
        challenge: 'Match each material to the product it can become.',
        todo: ['Tap a material.', 'Tap the product it becomes.', 'Match all 4.'],
        html: '<p><strong>Manufacturing</strong> is changing materials into usable products.</p>' +
              '<p>Your desk, your bike and your shirt were all made by manufacturing.</p>' +
              '<p>Fun fact: the word <em>manufacture</em> comes from Latin words that mean “made by hand.” Today, most products are made in factories.</p>',
        render: function (el, api) {
          wordFirst(api, el, 'manufacturing', 'changing materials into usable products.');
          MfgUI.sort(el, api, {
            prompt: 'Tap a material. Then tap the product it becomes.',
            bins: [{ id: 'furn', label: 'Furniture', icon: '🪑' }, { id: 'car', label: 'Cars', icon: '🚗' },
                   { id: 'bike', label: 'Bikes', icon: '🚲' }, { id: 'cloth', label: 'Clothing', icon: '👕' }],
            cards: [{ text: 'Wood', icon: '🪵', bin: 'furn', why: 'Wood is made into furniture like chairs and tables.' },
                    { text: 'Steel', icon: '🔩', bin: 'car', why: 'Steel is strong. It is made into car bodies.' },
                    { text: 'Aluminum', icon: '🥫', bin: 'bike', why: 'Aluminum is light and strong. It is made into bike frames.' },
                    { text: 'Cotton', icon: '☁️', bin: 'cloth', why: 'Cotton is soft. It is made into clothing.' }],
            doneText: 'You matched every material to its product!'
          });
        }
      },
      {
        title: 'Raw materials and industrial materials',
        job: 'Learn the two kinds of materials. Follow the tree!',
        html: '<p>Materials start in nature. Then people change them so they can be used.</p>',
        render: function (el, api) {
          MfgUI.terms(el, [
            { icon: '🌳', word: 'Raw materials', meaning: 'Materials as they are found in nature.', example: 'a tree, iron ore, copper, cotton' },
            { icon: '🪵', word: 'Industrial materials', meaning: 'Materials that are used to make products.', example: 'lumber (boards), steel, wire' }
          ]);
          const flow = h('div', { class: 'mf-flow', role: 'img', 'aria-label': 'A tree is a raw material. It is cut into lumber, an industrial material. The lumber is used to build a house, a product.' });
          [['🌳', 'Tree', 'raw material'], ['🪵', 'Lumber', 'industrial material'], ['🏠', 'House', 'product']].forEach(function (x, i) {
            if (i) flow.appendChild(h('span', { class: 'mf-flow-arrow', 'aria-hidden': 'true', text: '➜' }));
            flow.appendChild(h('div', { class: 'mf-flow-box' }, [h('div', { class: 'mf-flow-ico', text: x[0] }), h('strong', { text: x[1] }), h('span', { text: x[2] })]));
          });
          el.appendChild(flow);
          api.ui.note(el, 'tip', 'A tree is cut down and cut into pieces of wood. Those pieces of wood are used to build a home.');
        }
      },
      {
        title: 'Sort the materials',
        challenge: 'Sort all 8 materials: raw or industrial?',
        todo: ['Tap a card.', 'Tap RAW or INDUSTRIAL.', 'Sort all 8.'],
        html: '<p>Ask yourself: <strong>Is it the way nature made it?</strong> Then it is raw. <strong>Did people already change it, so it is ready to make things?</strong> Then it is industrial.</p>',
        render: function (el, api) {
          MfgUI.sort(el, api, {
            bins: [{ id: 'raw', label: 'Raw material', icon: '🌳', sub: 'as found in nature' },
                   { id: 'ind', label: 'Industrial material', icon: '🏗️', sub: 'ready to make products' }],
            cards: [{ text: 'A tree', icon: '🌳', bin: 'raw', why: 'A tree grows in nature. It is a raw material.' },
                    { text: 'Iron ore (rock)', icon: '🪨', bin: 'raw', why: 'Iron ore is dug out of the ground. It is a raw material.' },
                    { text: 'Cotton plant', icon: '🌱', bin: 'raw', why: 'Cotton grows on a plant. It is a raw material.' },
                    { text: 'Copper in rock', icon: '⛰️', bin: 'raw', why: 'Copper is found in rock in nature. It is a raw material.' },
                    { text: 'Lumber (boards)', icon: '🪵', bin: 'ind', why: 'Lumber was cut from a tree. It is ready to make products.' },
                    { text: 'Steel', icon: '🔩', bin: 'ind', why: 'Steel is made from iron ore. It is ready to make products.' },
                    { text: 'Wooden dowel', icon: '🥢', bin: 'ind', why: 'A dowel was made from wood. It is ready to make products.' },
                    { text: 'Copper wire', icon: '🧵', bin: 'ind', why: 'Wire was made from copper. It is ready to make products.' }],
            doneText: 'All 8 sorted!'
          });
        }
      },
      {
        title: 'Your basketball game',
        job: 'Think about the materials in your own game.',
        html: '<p>Your game is made from wood: the base, the backboard and the dowel.</p>' +
              '<p>That wood <strong>started</strong> as a raw material: a tree. ' +
              'By the time it gets to our class, it is lumber. That makes it an <strong>industrial material</strong>.</p>' +
              '<p>You will change those industrial materials into a <strong>product</strong>: your basketball game!</p>',
        render: function (el, api) {
          const flow = h('div', { class: 'mf-flow', role: 'img', 'aria-label': 'Tree, then lumber, then your basketball game.' });
          [['🌳', 'Tree', 'raw material'], ['🪵', 'Lumber', 'industrial material'], ['🏀', 'Your game', 'product']].forEach(function (x, i) {
            if (i) flow.appendChild(h('span', { class: 'mf-flow-arrow', 'aria-hidden': 'true', text: '➜' }));
            flow.appendChild(h('div', { class: 'mf-flow-box' }, [h('div', { class: 'mf-flow-ico', text: x[0] }), h('strong', { text: x[1] }), h('span', { text: x[2] })]));
          });
          el.appendChild(flow);
        }
      }
    ],
    quiz: [
      { q: 'What is manufacturing?', options: ['Changing materials into products', 'Selling things in a store', 'Growing trees in a forest', 'Drawing a plan on paper'], answer: 0, step: 0,
        why: 'Manufacturing is changing materials into usable products.',
        whyNot: ['', 'Selling comes after. Manufacturing is making the product.', 'Growing trees makes raw materials, not products.', 'A plan comes first. Manufacturing is making the product.'],
        hint: 'Look at the Word to know on the first step.' },
      { q: 'What is a raw material?', options: ['A material used to make products', 'A material as it is found in nature', 'A product sold in a store', 'A material that is cooked'], answer: 1, step: 1,
        why: 'Raw materials are materials as they are found in nature.',
        whyNot: ['That is an industrial material.', '', 'A product is the finished thing, not a raw material.', 'Raw does not mean “not cooked” here. It means as found in nature.'],
        hint: 'Think about the tree in the forest.' },
      { q: 'What is an industrial material?', options: ['A material as found in nature', 'A finished product you buy', 'A material used to make products', 'A machine in a factory'], answer: 2, step: 1,
        why: 'Industrial materials are materials that are used to make products, like lumber or steel.',
        whyNot: ['That is a raw material.', 'A finished product is made FROM industrial materials.', '', 'A machine is a tool, not a material.'],
        hint: 'Lumber and steel are examples.' },
      { q: 'Which one is a RAW material?', options: ['Lumber', 'Iron ore', 'Steel', 'Copper wire'], answer: 1, step: 2,
        why: 'Iron ore is a rock dug from the ground, just as nature made it.',
        whyNot: ['Lumber was cut from a tree. It is industrial.', '', 'Steel was made from iron ore. It is industrial.', 'Wire was made from copper. It is industrial.'],
        hint: 'Which one is the way nature made it?' },
      { q: 'Which one is an INDUSTRIAL material?', options: ['A tree', 'Cotton on the plant', 'Lumber', 'Copper in rock'], answer: 2, step: 2,
        why: 'Lumber was cut from a tree. It is ready to make products.',
        whyNot: ['A tree is a raw material.', 'Cotton on the plant is a raw material.', '', 'Copper in rock is a raw material.'],
        hint: 'Which one did people already change?' },
      { q: 'A tree is cut into boards. The boards are used to build a home. What are the boards?', options: ['A raw material', 'An industrial material', 'A finished product', 'A machine'], answer: 1, step: 1,
        why: 'The boards are lumber, an industrial material. They are used to make a product: the home.',
        whyNot: ['The tree was the raw material. The boards were already changed.', '', 'The home is the finished product. The boards are used to make it.', 'Boards are a material, not a machine.'],
        hint: 'Follow the tree: tree ➜ lumber ➜ house.' },
      { q: 'Which material is made into clothing?', options: ['Steel', 'Cotton', 'Iron ore', 'Aluminum'], answer: 1, step: 0,
        why: 'Cotton is made into clothing.',
        whyNot: ['Steel is made into cars.', '', 'Iron ore is made into steel.', 'Aluminum is made into bikes.'],
        hint: 'Look at your shirt!' },
      { q: 'Steel is changed into a usable product. What is one example?', options: ['A tree', 'A car', 'A cotton shirt', 'Iron ore'], answer: 1, step: 0,
        why: 'Steel is made into cars.',
        whyNot: ['A tree grows in nature. It is not made from steel.', '', 'A shirt is made from cotton.', 'Iron ore is what steel is made FROM.'],
        hint: 'Look at the matching on the first step.' },
      { q: 'The wood for your basketball game started as what?', options: ['A raw material: a tree', 'A product from a store', 'Plastic from a factory', 'Steel from iron ore'], answer: 0, step: 3,
        why: 'The wood started as a tree, a raw material. Then it was cut into lumber.',
        whyNot: ['', 'It came to class as lumber, but it started as a tree.', 'Wood is not plastic. It comes from trees.', 'Wood comes from trees, not iron ore.'],
        hint: 'Follow the arrows on the last step.' },
      { q: 'You turn lumber into a basketball game. What is the game?', options: ['A raw material', 'An industrial material', 'A product', 'A tree'], answer: 2, step: 3,
        why: 'You changed materials into something usable. Your game is a product!',
        whyNot: ['Raw materials are found in nature. Your game was made by you.', 'The lumber is the industrial material. The game is what you made from it.', '', 'The tree was where the wood started.'],
        hint: 'Manufacturing changes materials into usable…' }
    ]
  });
})();
