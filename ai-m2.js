// AI Basics — Module 2: how AI learns (training data, patterns, testing)
(function () {
  'use strict';
  const C = CodeUI, Q = C.q;
  const A = function (c) { return { label: 'apple', color: c, shape: 0.1 }; }, B = function (c) { return { label: 'banana', color: c, shape: 0.9 }; };
  SailLab.register({
    id: 'training', num: 2, title: 'How AI Learns', icon: '🎓', minutes: 12, closed: window.AI_LOCKED === true,
    blurb: 'Train your own fruit finder with examples.',
    steps: [
      { title: 'Learning from examples', job: 'Think about how YOU learned what a dog is.',
        html: '<p>Nobody gave you a list of rules for “dog.” You saw lots of dogs, and people told you “that’s a dog!” After a while, you just knew.</p><p>AI learns in a way that is a little like that. People show it <strong>many examples</strong>, and it looks for <strong>patterns</strong>.</p>',
        render: function (el, api) {
          C.first(api, el, 'training data', 'the examples an AI learns from.');
          MfgUI.terms(el, [{ icon: '🖼️', word: 'Example', meaning: 'One thing to learn from, like one picture.' }, { icon: '🏷️', word: 'Label', meaning: 'The right answer for that example.', example: '“dog” or “not a dog”' }, { icon: '🔍', word: 'Pattern', meaning: 'Something that shows up again and again.', example: 'bananas are often yellow' }]);
        } },
      { title: 'Train a fruit finder', challenge: 'Train it until it gets all 4 test fruits right.', todo: ['Tap some apples AND some bananas.', 'Press “Train and test.”', 'Look at what it says about the new fruit.'],
        html: '<p>This little computer brain knows <strong>nothing</strong> about fruit yet. You pick what it learns from.</p>',
        render: function (el, api) {
          C.train(el, api, { pool: [A(0.95), B(0.12), A(0.88), B(0.18), A(0.98), B(0.08)], test: [A(0.92), B(0.15), B(0.1), A(0.85)],
            win: 'It learned the pattern from your examples.', miss: 'Try different examples.', doneText: 'You trained a real classifier!' });
          api.ui.note(el, 'tip', 'Your fruit finder really did learn. It compares each new fruit to your examples and picks the closest match.');
        } },
      { title: 'The steps to train an AI', challenge: 'Put the 5 steps in order.', todo: ['Tap the step that comes first.'],
        html: '<p>Real AI is trained the same way, just with <strong>millions</strong> of examples.</p>',
        render: function (el, api) {
          MfgUI.order(el, api, { items: [
            { text: 'Pick a job for the AI', icon: '🎯', hint: 'You need to know what you want it to do.' },
            { text: 'Collect lots of examples', icon: '🗂️', hint: 'It needs something to learn from.' },
            { text: 'Train it to find patterns', icon: '🧠', hint: 'You have the examples. Now it has to learn.' },
            { text: 'Test it with new things', icon: '🧪', hint: 'It has learned. How will you know if it works?' },
            { text: 'Fix it and train again', icon: '🔧', hint: 'This comes after you see the test results.' }], doneText: 'That is how AI is made!' });
        } },
      { title: 'Why test with new things?', job: 'Find out why the test fruit was new.',
        html: '<p>Think about a math test. If the test had the <strong>exact same problems</strong> as your homework, you could just remember the answers. Your teacher would not know if you really learned.</p><p>AI is the same. We test it with things it has <strong>never seen</strong>, to find out if it learned the pattern or just memorized.</p>' }
    ],
    quiz: [
      Q(0, 'What is training data?', 'The examples an AI learns from', ['The price of a computer', 'A list of passwords', 'The time it takes to run'], 'Training data is all the examples people give an AI.', 'What did you tap to teach the fruit finder?'),
      Q(0, 'What is a label?', 'The right answer for an example', ['A kind of robot', 'The color of the screen', 'A mistake in the data'], 'A label tells the AI what the example is, like “apple.”', 'Look at the word under each fruit.'),
      Q(0, 'What does AI look for in its examples?', 'Patterns', ['Feelings', 'Secrets', 'Batteries'], 'AI finds things that show up again and again.', 'It is something that repeats.'),
      Q(1, 'What did the fruit finder know before you trained it?', 'Nothing about fruit', ['Every fruit in the world', 'Only apples', 'Only bananas'], 'It only knows what it learns from its examples.', 'What did the page say about the little computer brain?'),
      Q(1, 'You train with only apples. What is the problem?', 'It never learned what a banana is', ['It will learn too fast', 'The apples will go bad', 'There is no problem'], 'It needs examples of everything you want it to know.', 'What did it ask for before it would train?'),
      Q(1, 'How does the fruit finder decide what a new fruit is?', 'It finds the closest match in its examples', ['It tastes the fruit', 'It asks a person', 'It always says apple'], 'It compares the new fruit to the examples you gave it.', 'Read the tip under the fruit.'),
      Q(2, 'What comes right after you collect the examples?', 'Train the AI', ['Sell the AI', 'Throw the examples away', 'Pick a new job'], 'First you collect examples, then the AI learns from them.', 'You have the examples. Now what?'),
      Q(2, 'The AI gets many test questions wrong. What should people do?', 'Fix it and train it again', ['Use it anyway', 'Test it with easier questions only', 'Say it is right'], 'A test shows what to fix. Better examples and more training can help.', 'What is the last step?'),
      Q(3, 'Why do we test AI with things it has never seen?', 'To see if it really learned the pattern', ['To make it confused', 'To save electricity', 'Because old pictures are boring'], 'If it only saw the same examples again, it could just remember them.', 'Think about a math test.'),
      Q(3, 'An AI gets its training pictures right but new pictures wrong. What happened?', 'It memorized and did not learn the pattern', ['It learned perfectly', 'It got tired', 'The new pictures are wrong'], 'Doing well only on things it has seen means it did not learn the real pattern.', 'Did it learn, or just remember?')
    ]
  });
})();
