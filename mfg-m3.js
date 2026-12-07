// Manufacturing Lab — Module 3: Primary & Secondary Processes
// Terms from Mr. Capellini's slides (textbook Chapter 8, pp. 140–146):
//   primary process   = changes raw materials into industrial materials (tree → lumber, iron ore → steel)
//   secondary process = turns industrial materials into finished products: forming, separating, combining, conditioning
// Tree to lumber (p. 141, portfolio question 2): logs go to a sawmill, the bark is removed, the logs are sawed into lumber,
// the lumber is dried (outdoors or in a kiln). Painting (coating) is a kind of combining in the textbook.
(function () {
  'use strict';
  const h = SailLab.h;
  function wordFirst(api, el, term, meaning) { const b = api.ui.word(el, term, meaning); el.insertBefore(b, el.firstChild); return b; }

  SailLab.register({
    id: 'processes',
    num: 3,
    title: 'Primary & Secondary Processes',
    icon: '⚙️',
    blurb: 'From tree to lumber to basketball game: the two kinds of processes.',
    minutes: 15,
    closed: window.MFG_LOCKED === true,        // locked for students (teachers can still open it): see manufacturing-lab.html
    steps: [
      {
        title: 'Primary process: tree to lumber',
        challenge: 'Put the steps from tree to lumber in order.',
        todo: ['Tap the FIRST step.', 'Keep tapping the next step.', 'Get all 4 in order.'],
        html: '<p>A <strong>primary process</strong> changes a raw material into an industrial material.</p>' +
              '<p>Examples: a <strong>tree ➜ lumber</strong>. <strong>Iron ore ➜ steel</strong>.</p>' +
              '<p>A tree becomes lumber at a <strong>sawmill</strong>. Your textbook shows it on page 141.</p>',
        render: function (el, api) {
          wordFirst(api, el, 'primary process', 'a process that changes raw materials into industrial materials.');
          MfgUI.order(el, api, {
            items: [{ text: 'Cut down the tree and take the logs to the sawmill', icon: '🚛', hint: 'Before anything else, the tree has to get to the sawmill.' },
                    { text: 'Take the bark off the logs', icon: '🪓', hint: 'Before sawing, the outside of the log comes off.' },
                    { text: 'Saw the logs into lumber', icon: '🪚', hint: 'The bark is off. What makes the boards?' },
                    { text: 'Dry the lumber outside or in a kiln (oven)', icon: '🔥', hint: 'The boards are wet. What is last?' }],
            doneText: 'Tree to lumber: all in order!'
          });
        }
      },
      {
        title: 'Secondary process: making products',
        job: 'Learn the 4 kinds of secondary processes.',
        html: '<p>A <strong>secondary process</strong> turns industrial materials into finished products.</p>' +
              '<p>There are 4 kinds:</p>',
        render: function (el, api) {
          wordFirst(api, el, 'secondary process', 'a process that turns industrial materials into finished products.');
          MfgUI.terms(el, [
            { icon: '〰️', word: 'Forming', meaning: 'Changing the shape. Nothing is added or taken away.', example: 'bending wire into your hoop' },
            { icon: '🪚', word: 'Separating', meaning: 'Cutting material to size and shape. A little is lost, like sawdust.', example: 'sawing the base, drilling a hole' },
            { icon: '🧴', word: 'Combining', meaning: 'Putting materials together. Painting counts too!', example: 'gluing parts of your game together' },
            { icon: '🔥', word: 'Conditioning', meaning: 'Changing the inside of a material, often with heat.', example: 'heating steel to make it harder' }
          ]);
        }
      },
      {
        title: 'Primary or secondary?',
        challenge: 'Sort all 8 jobs: primary or secondary process?',
        todo: ['Tap a card.', 'Tap PRIMARY or SECONDARY.', 'Sort all 8.'],
        html: '<p>Ask: <strong>Does it make an industrial material?</strong> Primary. <strong>Does it make a finished product?</strong> Secondary.</p>',
        render: function (el, api) {
          MfgUI.sort(el, api, {
            bins: [{ id: 'p', label: 'Primary process', icon: '🌳', sub: 'raw ➜ industrial' },
                   { id: 's', label: 'Secondary process', icon: '🏀', sub: 'industrial ➜ finished product' }],
            cards: [{ text: 'A sawmill cuts logs into boards', icon: '🪚', bin: 'p', why: 'Logs (raw) become boards (industrial). That is primary.' },
                    { text: 'Iron ore is made into steel', icon: '🪨', bin: 'p', why: 'Iron ore (raw) becomes steel (industrial). That is primary.' },
                    { text: 'Lumber is dried in a kiln', icon: '🔥', bin: 'p', why: 'Drying is part of making lumber from a tree. That is primary.' },
                    { text: 'Cotton is spun into thread', icon: '🧵', bin: 'p', why: 'Cotton (raw) becomes thread (industrial). That is primary.' },
                    { text: 'You cut your base in the miter box', icon: '📏', bin: 's', why: 'Lumber (industrial) becomes part of your game. That is secondary.' },
                    { text: 'You bend wire into a hoop', icon: '⭕', bin: 's', why: 'Wire (industrial) becomes your hoop. That is secondary.' },
                    { text: 'You glue your game together', icon: '🧴', bin: 's', why: 'Putting your game together is secondary.' },
                    { text: 'A factory paints a new car', icon: '🚗', bin: 's', why: 'Painting finishes a product. That is secondary.' }],
            doneText: 'All 8 sorted!'
          });
        }
      },
      {
        title: 'Which secondary process?',
        challenge: 'Sort each job into forming, separating, combining or conditioning.',
        todo: ['Tap a card.', 'Tap the kind of process.', 'Sort all 8.'],
        html: '<p>Making your basketball game uses secondary processes. Which kind is each job?</p>',
        render: function (el, api) {
          MfgUI.sort(el, api, {
            bins: [{ id: 'f', label: 'Forming', icon: '〰️', sub: 'change the shape' }, { id: 's', label: 'Separating', icon: '🪚', sub: 'cut it' },
                   { id: 'c', label: 'Combining', icon: '🧴', sub: 'put together' }, { id: 'k', label: 'Conditioning', icon: '🔥', sub: 'change the inside' }],
            cards: [{ text: 'Bend wire into a hoop', icon: '⭕', bin: 'f', why: 'Bending changes the shape. Nothing is cut off. That is forming.' },
                    { text: 'Roll metal into flat sheets', icon: '🧻', bin: 'f', why: 'Rolling squeezes metal into a new shape. That is forming.' },
                    { text: 'Saw the base to 9 inches', icon: '🪚', bin: 's', why: 'Sawing cuts material, and sawdust is lost. That is separating.' },
                    { text: 'Drill a hole', icon: '🔩', bin: 's', why: 'Drilling cuts away material. That is separating.' },
                    { text: 'Glue the spoon to the wedge', icon: '🥄', bin: 'c', why: 'Glue puts parts together. That is combining.' },
                    { text: 'Paint the backboard', icon: '🎨', bin: 'c', why: 'Paint covers the wood. Coating is a kind of combining.' },
                    { text: 'Heat steel to make it harder', icon: '🔥', bin: 'k', why: 'Heat changes the inside of the steel. That is conditioning.' },
                    { text: 'Heat rubber to make it last longer', icon: '🛞', bin: 'k', why: 'Heat changes the inside of the rubber. That is conditioning.' }],
            doneText: 'All 8 sorted!'
          });
        }
      }
    ],
    quiz: [
      { q: 'What does a primary process do?', options: ['Turns raw materials into industrial materials', 'Turns industrial materials into products', 'Sells products to people', 'Packs products in boxes'], answer: 0, step: 0,
        why: 'A primary process changes raw materials into industrial materials, like a tree into lumber.',
        whyNot: ['', 'That is a secondary process.', 'Selling is not a process that changes materials.', 'Packing is not a process that changes materials.'],
        hint: 'Primary comes first: it starts with the raw material.' },
      { q: 'What does a secondary process do?', options: ['Turns raw materials into industrial materials', 'Turns industrial materials into products', 'Grows new trees', 'Digs iron ore'], answer: 1, step: 1,
        why: 'A secondary process turns industrial materials into finished products.',
        whyNot: ['That is a primary process.', '', 'Growing trees makes raw materials.', 'Digging gets raw materials.'],
        hint: 'Secondary comes second: it makes the finished product.' },
      { q: 'A sawmill cuts logs into lumber. What kind of process is this?', options: ['Primary', 'Secondary', 'Forming', 'Combining'], answer: 0, step: 2,
        why: 'Logs are raw. Lumber is industrial. Raw to industrial is a primary process.',
        whyNot: ['', 'Secondary makes finished products. Lumber is not finished yet.', 'Forming is a kind of secondary process.', 'Combining is a kind of secondary process.'],
        hint: 'Is the log raw or industrial? Is the lumber?' },
      { q: 'Making the basketball game in class: primary or secondary process?', options: ['Primary', 'Secondary', 'Neither one', 'Both at once'], answer: 1, step: 2,
        why: 'We turn lumber and wire (industrial materials) into a finished product. That is secondary.',
        whyNot: ['We start with lumber, not trees. Lumber to game is secondary.', '', 'We do change materials into a product. That is a process.', 'We never make lumber from trees in class.'],
        hint: 'What do we start with: trees or lumber?' },
      { q: 'What is the LAST step from tree to lumber?', options: ['Take off the bark', 'Saw the logs', 'Dry the lumber', 'Cut down the tree'], answer: 2, step: 0,
        why: 'Last, the lumber is dried outside or in a kiln.',
        whyNot: ['Taking off the bark comes before sawing.', 'Sawing comes before drying.', '', 'Cutting down the tree is the first step.'],
        hint: 'Look at the order you made on the first step.' },
      { q: 'You bend wire into a hoop. Which secondary process is it?', options: ['Forming', 'Separating', 'Combining', 'Conditioning'], answer: 0, step: 3,
        why: 'Bending changes the shape without cutting anything off. That is forming.',
        whyNot: ['', 'Separating cuts material. Bending does not.', 'Combining puts parts together.', 'Conditioning changes the inside, often with heat.'],
        hint: 'You changed only the shape.' },
      { q: 'You saw your base to 9 inches. Which secondary process is it?', options: ['Forming', 'Separating', 'Combining', 'Conditioning'], answer: 1, step: 3,
        why: 'Sawing cuts material to size, and some is lost as sawdust. That is separating.',
        whyNot: ['Forming only changes the shape. Sawing cuts some away.', '', 'Combining puts parts together.', 'Conditioning changes the inside of the material.'],
        hint: 'What happens to the sawdust?' },
      { q: 'You glue two parts of your game together. Which secondary process is it?', options: ['Forming', 'Separating', 'Combining', 'Conditioning'], answer: 2, step: 3,
        why: 'Glue puts parts together. That is combining.',
        whyNot: ['Forming changes the shape of one part.', 'Separating cuts material.', '', 'Conditioning changes the inside, often with heat.'],
        hint: 'You are putting two parts together.' },
      { q: 'Steel is heated to make it harder. Which secondary process is it?', options: ['Forming', 'Separating', 'Combining', 'Conditioning'], answer: 3, step: 3,
        why: 'Heat changes the inside of the steel. That is conditioning.',
        whyNot: ['The shape does not change here.', 'Nothing is cut off.', 'Nothing is put together.', ''],
        hint: 'The inside of the material changes.' },
      { q: 'Painting a car is a kind of which process?', options: ['Combining', 'Separating', 'Forming', 'Primary'], answer: 0, step: 3,
        why: 'Paint covers the car. Coating is a kind of combining.',
        whyNot: ['', 'Nothing is cut off when you paint.', 'Paint does not change the car’s shape.', 'The car is a product, so it is a secondary process.'],
        hint: 'Paint is a new material put onto the car.' }
    ]
  });
})();
