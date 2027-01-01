// AI Basics — Module 1: what AI is (and is not)
(function () {
  'use strict';
  const C = CodeUI, Q = C.q;
  SailLab.register({
    id: 'whatisai', num: 1, title: 'What Is AI?', icon: '🤖', minutes: 10, closed: window.AI_LOCKED === true,
    blurb: 'Find the AI hiding in things you use every day.',
    steps: [
      { title: 'What does AI mean?', job: 'Compare the two kinds of programs.',
        html: '<p>AI stands for <strong>artificial intelligence</strong>. Artificial means made by people.</p>',
        render: function (el, api) {
          C.first(api, el, 'AI', 'a computer program that does jobs that usually need human thinking, like knowing a face or writing a sentence.');
          MfgUI.terms(el, [
            { icon: '📏', word: 'Fixed rules', meaning: 'A person wrote every rule. It does the same thing every time.', example: 'a calculator: 2 + 2 is always 4' },
            { icon: '🧠', word: 'AI', meaning: 'It found patterns in lots of examples. Then it makes a best guess.', example: 'a phone that knows your face, even with a hat on' }]);
        } },
      { title: 'AI or fixed rules?', challenge: 'Sort all 8 cards.', todo: ['Tap a card.', 'Does it make a best guess from patterns? Then it is AI.'],
        html: '<p>Not every machine is AI. Lots of smart-looking things just follow fixed rules.</p>',
        render: function (el, api) {
          MfgUI.sort(el, api, { bins: [{ id: 'a', label: 'Uses AI', icon: '🧠', sub: 'guesses from patterns' }, { id: 'r', label: 'Fixed rules', icon: '📏', sub: 'same thing every time' }], cards: [
            { text: 'Phone that unlocks with your face', icon: '📱', bin: 'a', why: 'It learned patterns in faces, so it uses AI.' },
            { text: 'App that picks videos you may like', icon: '📺', bin: 'a', why: 'It guesses from patterns in what people watch.' },
            { text: 'Speaker that understands your voice', icon: '🔊', bin: 'a', why: 'It learned patterns in how people talk.' },
            { text: 'Chatbot that writes answers', icon: '💬', bin: 'a', why: 'It learned patterns from lots of writing.' },
            { text: 'Basic calculator', icon: '🧮', bin: 'r', why: 'It follows the same math rules every time.' },
            { text: 'Kitchen timer', icon: '⏲️', bin: 'r', why: 'It just counts down. There is nothing to guess.' },
            { text: 'Light switch', icon: '💡', bin: 'r', why: 'On or off. It follows one simple rule.' },
            { text: 'Digital clock', icon: '🕒', bin: 'r', why: 'It counts time the same way every day.' }], doneText: 'You can spot AI!' });
        } },
      { title: 'AI is not a person', challenge: 'Sort the 6 cards: AI or a person?', todo: ['Tap a card.', 'Who does it better fit?'],
        html: '<p>A chatbot can <strong>sound</strong> like a person. It is still a program. It does not have feelings, and it does not care about you the way a person does.</p>',
        render: function (el, api) {
          MfgUI.sort(el, api, { bins: [{ id: 'a', label: 'AI', icon: '🤖' }, { id: 'p', label: 'A person', icon: '🧑' }], cards: [
            { text: 'Finds patterns in millions of pictures', icon: '🖼️', bin: 'a', why: 'Finding patterns in huge piles of data is what AI does.' },
            { text: 'Answers fast and never gets tired', icon: '⚡', bin: 'a', why: 'Programs do not get tired.' },
            { text: 'Guesses the next word in a sentence', icon: '💬', bin: 'a', why: 'This is how chatbots write.' },
            { text: 'Feels happy for a friend', icon: '😊', bin: 'p', why: 'People have feelings. AI does not.' },
            { text: 'Is responsible for a choice', icon: '⚖️', bin: 'p', why: 'People are responsible for what they do, even with AI’s help.' },
            { text: 'Really cares how your day went', icon: '💛', bin: 'p', why: 'A chatbot can write kind words, but only people truly care.' }], doneText: 'AI is a tool. People are people.' });
        } },
      { title: 'People make AI', job: 'Remember: people are behind every AI.',
        html: '<p>People decide what an AI is for. People pick the examples it learns from. People test it, fix it and decide how to use it.</p><p>So when an AI does something good <strong>or</strong> bad, people are part of the reason.</p><p>And you get to decide too: when to use it, and when to use your own brain.</p>' }
    ],
    quiz: [
      Q(0, 'What does AI stand for?', 'Artificial intelligence', ['Automatic internet', 'Amazing ideas', 'Actual information'], 'AI stands for artificial intelligence. Artificial means made by people.', 'Artificial means made by people.'),
      Q(0, 'How is AI different from a basic calculator?', 'AI makes a best guess from patterns', ['AI is always right', 'AI does not use a computer', 'AI only works with numbers'], 'A calculator follows fixed rules. AI finds patterns in examples and makes a best guess.', 'Look at the two cards on the first step.'),
      Q(0, 'What does “fixed rules” mean?', 'It does the same thing every time', ['It learns from examples', 'It changes its mind', 'It was broken and repaired'], 'A program with fixed rules does just what a person wrote, every time.', 'Think about 2 + 2 on a calculator.'),
      Q(1, 'Which one uses AI?', 'A speaker that understands your voice', ['A light switch', 'A kitchen timer', 'A basic calculator'], 'It learned patterns in how people talk. The others follow fixed rules.', 'Which one has to make a guess?'),
      Q(1, 'Which one does NOT need AI?', 'A digital clock', ['A phone that knows your face', 'A chatbot', 'An app that picks videos for you'], 'A clock counts time with fixed rules.', 'Which one never has to guess?'),
      Q(1, 'How does a video app pick what to show you?', 'It guesses from patterns in what people watch', ['It reads your mind', 'It shows videos in ABC order', 'A person picks each one for you'], 'The AI looks at patterns in what you and others watch, then guesses.', 'AI looks for patterns.'),
      Q(2, 'A chatbot writes “I’m so happy for you!” What is true?', 'It is a program and has no feelings', ['It is truly happy', 'A person is typing it', 'It is your best friend'], 'A chatbot can write kind words, but it does not feel them.', 'What did the lesson say about feelings?'),
      Q(2, 'Which one can only a person do?', 'Really care about a friend', ['Answer a question fast', 'Look at many pictures', 'Find a pattern'], 'People have feelings and care. AI does not.', 'Which one needs feelings?'),
      Q(2, 'You use AI to help with a choice. Who is responsible for the choice?', 'You are', ['The AI is', 'The computer screen is', 'Nobody is'], 'People are responsible for what they do, even when AI helps.', 'Can a program be responsible?'),
      Q(3, 'Who decides what examples an AI learns from?', 'People', ['The AI picks by itself', 'Nobody', 'The phone battery'], 'People make AI. They pick the examples, test it and fix it.', 'Who is behind every AI?')
    ]
  });
})();
