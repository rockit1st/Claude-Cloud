// AI Basics — Module 3: bias and fair data
(function () {
  'use strict';
  const C = CodeUI, Q = C.q;
  const A = function (c) { return { label: 'apple', color: c, shape: 0.1 }; }, B = function (c) { return { label: 'banana', color: c, shape: 0.9 }; };
  SailLab.register({
    id: 'fairness', num: 3, title: 'Is It Fair?', icon: '⚖️', minutes: 12, closed: window.AI_LOCKED === true,
    blurb: 'See why an AI makes unfair mistakes, and how to fix it.',
    steps: [
      { title: 'The fruit finder has a problem', challenge: 'Fix the training examples so it gets all 4 right.', todo: ['Press “Train and test” first. Which fruit does it miss?', 'Look at the examples. What is missing?', 'Tap more examples to add them. Then train again.'],
        html: '<p>Someone else trained this one. They used only <strong>red</strong> apples and yellow bananas.</p>',
        render: function (el, api) {
          C.train(el, api, { pool: [A(0.95), A(0.88), A(0.98), B(0.12), B(0.18), B(0.08), A(0.4), A(0.14)], preset: [0, 1, 2, 3, 4, 5], test: [A(0.92), B(0.15), A(0.38), A(0.12)],
            say: 'The first 6 examples are already picked. Press “Train and test.”', win: 'Now it has seen apples of every color.', miss: 'Which fruit did it get wrong? Has it ever seen one like that?', doneText: 'You made the training data fair!' });
        } },
      { title: 'What is bias?', job: 'Learn the word. It is a big one for AI.',
        html: '<p>The first fruit finder was not being mean to green apples. It had just <strong>never seen one</strong>.</p><p>When the examples leave something out, the AI makes more mistakes about that thing.</p>',
        render: function (el, api) {
          C.first(api, el, 'bias', 'when an AI works better for some people or things than for others, so it is unfair.');
          api.ui.note(el, 'warn', 'With fruit, this is a small problem. With <strong>people</strong>, it is serious. Some face programs have made more mistakes on people with darker skin, because their training pictures had fewer of them.');
        } },
      { title: 'Fair data or unfair data?', challenge: 'Sort the 6 training sets.', todo: ['Tap a card.', 'Is anyone or anything left out?'],
        html: '<p>Ask: <strong>who or what is missing?</strong></p>',
        render: function (el, api) {
          MfgUI.sort(el, api, { bins: [{ id: 'y', label: 'Fairer', icon: '⚖️', sub: 'many kinds' }, { id: 'n', label: 'Unfair', icon: '⚠️', sub: 'someone is left out' }], cards: [
            { text: 'Voices of kids, adults and seniors', icon: '🗣️', bin: 'y', why: 'It has people of many ages.' },
            { text: 'Voices of adults only', icon: '👔', bin: 'n', why: 'Kids are left out. It may not understand them.' },
            { text: 'Dogs of many sizes and colors', icon: '🐕', bin: 'y', why: 'It has many kinds of dogs.' },
            { text: 'Only big brown dogs', icon: '🐻', bin: 'n', why: 'Small dogs and other colors are left out.' },
            { text: 'Handwriting from left and right hands', icon: '✍️', bin: 'y', why: 'Both kinds of writers are included.' },
            { text: 'Street photos taken only on sunny days', icon: '☀️', bin: 'n', why: 'Rain, snow and night are left out.' }], doneText: 'You asked who was missing. Great thinking!' });
        } },
      { title: 'How people make AI fairer', job: 'Learn 3 ways to help.',
        html: '<ol><li><strong>Use many kinds of examples.</strong> Ask who or what is missing.</li><li><strong>Test it for everyone.</strong> Not just for most people.</li><li><strong>Keep a person in charge.</strong> A person should check big choices, like who gets a job.</li></ol><p>If you see an AI being unfair, tell an adult. Noticing it is the first step to fixing it.</p>' }
    ],
    quiz: [
      Q(0, 'Why did the first fruit finder miss the green apple?', 'It had only seen red apples', ['Green apples are not apples', 'It did not like green', 'The computer was too slow'], 'It had no green apples in its training examples.', 'What color were its apples?'),
      Q(0, 'How did you fix the fruit finder?', 'By adding apples of more colors', ['By taking away the bananas', 'By running it faster', 'By using one apple only'], 'More kinds of examples helped it learn what apples can look like.', 'What did you add?'),
      Q(1, 'What is bias in AI?', 'It works better for some than for others', ['It runs out of power', 'It answers too slowly', 'It is right every time'], 'Bias makes an AI unfair, because it works better for some people or things.', 'Look at the Word to know.'),
      Q(1, 'Where does AI bias often come from?', 'Examples that leave something out', ['A screen that is too bright', 'Too many kinds of examples', 'A slow internet'], 'If something is missing from the examples, the AI makes more mistakes about it.', 'What was wrong with the fruit examples?'),
      Q(1, 'Why is bias more serious when AI is used on people?', 'It can treat real people unfairly', ['People are harder to draw', 'People do not use computers', 'It is not serious'], 'A mistake about a person can hurt them or treat them unfairly.', 'Fruit does not mind. People do.'),
      Q(2, 'An AI learned from adult voices only. Who may it have trouble with?', 'Kids', ['Adults', 'Everyone the same', 'Nobody'], 'Kids’ voices were left out of its examples.', 'Who is missing?'),
      Q(2, 'Which training set is fairest for finding dogs?', 'Many sizes, colors and kinds of dogs', ['100 pictures of the same dog', 'Only puppies', 'Only big brown dogs'], 'Many kinds of examples help it work for every dog.', 'Which one leaves nothing out?'),
      Q(2, 'What is a good question to ask about training data?', 'Who or what is missing?', ['How much does it weigh?', 'What color is the computer?', 'Is it the longest list?'], 'Looking for what is missing helps you find bias.', 'You asked this to sort the cards.'),
      Q(3, 'What is one way to make AI fairer?', 'Test it for many kinds of people', ['Test it on one person', 'Never test it', 'Hide its mistakes'], 'Testing for everyone shows who it does not work for.', 'Read the 3 ways on the last step.'),
      Q(3, 'AI is helping to choose who gets a job. What should happen?', 'A person should check the choice', ['The AI should decide alone', 'The fastest answer should win', 'Nobody should look at it'], 'People should stay in charge of big choices.', 'Who should be in charge?')
    ]
  });
})();
