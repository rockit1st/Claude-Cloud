// AI Basics — Module 4: chatbots, and why AI can be wrong
(function () {
  'use strict';
  const C = CodeUI, Q = C.q;
  const L = 'very likely', M = 'could be', N = 'not likely';
  SailLab.register({
    id: 'checkit', num: 4, title: 'AI Can Be Wrong', icon: '🔎', minutes: 12, closed: window.AI_LOCKED === true,
    blurb: 'Learn how a chatbot writes, then catch its mistakes.',
    steps: [
      { title: 'Be the chatbot', challenge: 'Pick the next word in 3 sentences.', todo: ['Read the sentence.', 'Tap the word that probably comes next.', 'See how likely each word is.'],
        html: '<p>A chatbot writes by guessing what comes next, <strong>a small piece at a time</strong>. It learned which words go together from lots and lots of writing.</p>',
        render: function (el, api) {
          C.first(api, el, 'chatbot', 'an AI that writes answers by guessing likely words.');
          C.nextWord(el, api, { rounds: [
            { text: 'Peanut butter and', words: [['jelly', 90, L], ['bananas', 40, M], ['Tuesday', 3, N]], why: '“Jelly” comes next very often, so a chatbot would probably pick it.' },
            { text: 'The dog ran after the', words: [['ball', 75, L], ['cat', 65, L], ['spoon', 6, N]], why: 'Two words fit well here. A chatbot may pick a different one each time you ask.' },
            { text: 'The best pizza in the world is made in', words: [['Italy', 70, L], ['New York', 65, L], ['the ocean', 3, N]], why: 'This one has no right answer! The chatbot still gives one, because its job is to pick likely words, not to check if they are true.' }], doneText: 'You think like a chatbot now!' });
        } },
      { title: 'Likely is not the same as true', job: 'Learn why a chatbot can be wrong and still sound sure.',
        html: '<p>A chatbot picks words that <strong>sound right</strong>. Most of the time they are right. Sometimes they are not.</p><p>When it is wrong, it does not say “um” or look nervous. It sounds just as sure as when it is right. That is what makes it tricky.</p>',
        render: function (el, api) {
          C.first(api, el, 'hallucination', 'when an AI makes something up and says it as if it were true.');
          api.ui.note(el, 'warn', 'A chatbot can make up facts, dates, quotes and even books that do not exist.');
        } },
      { title: 'Catch the mistakes', challenge: 'This chatbot made 3 mistakes. Find them all.', todo: ['Read each sentence.', 'Tap the ones you think are wrong.'],
        html: '<p>We wrote this chat to practice. Be the fact checker!</p>',
        render: function (el, api) {
          C.spot(el, api, { ask: 'Tell me about the Moon.', doneText: 'You caught all 3 mistakes!', lines: [
            { text: 'The Moon goes around Earth.', why: 'The Moon orbits Earth about once a month.' },
            { text: 'It is bigger than Earth.', wrong: true, why: 'The Moon is much smaller. Earth is almost 4 times as wide.' },
            { text: 'The Moon makes its own light, like the Sun.', wrong: true, why: 'The Moon does not make light. We see sunlight bouncing off it.' },
            { text: 'People have walked on the Moon.', why: 'Astronauts have walked on the Moon.' },
            { text: 'The first Moon landing with people was in 1999.', wrong: true, why: 'It was in 1969.' },
            { text: 'The Moon has craters.', why: 'Craters are holes made by rocks that hit the Moon.' }] });
        } },
      { title: 'How to check an answer', challenge: 'Put the 4 checking steps in order.', todo: ['Tap the step that comes first.'],
        html: '<p>You do not have to check everything AI says about a silly poem. But check <strong>facts</strong>, and always check anything about <strong>health or safety</strong> with an adult.</p>',
        render: function (el, api) {
          MfgUI.order(el, api, { items: [
            { text: 'Stop. Do not just believe it', icon: '✋', hint: 'What do you do before anything else?' },
            { text: 'Pick out the facts to check', icon: '📌', hint: 'You stopped. Now what needs checking?' },
            { text: 'Look in 2 places you can trust', icon: '📚', hint: 'You know what to check. Where can you look?' },
            { text: 'Use it only if they agree', icon: '✅', hint: 'This is the last step.' }], doneText: 'Stop, pick, look, agree. You’ve got it!' });
          api.ui.note(el, 'tip', 'Good places to check: your textbook, a library book, an encyclopedia, or your teacher. Asking the <strong>same chatbot</strong> again does not count.');
        } }
    ],
    quiz: [
      Q(0, 'How does a chatbot write an answer?', 'It guesses what probably comes next', ['It asks a person each time', 'It copies one website', 'It knows everything'], 'A chatbot builds its answer from likely words, a small piece at a time.', 'You did this in the first step.'),
      Q(0, 'You ask a chatbot the same question twice and get different answers. Why?', 'More than one word can be likely', ['It is angry with you', 'It forgot how to read', 'That can never happen'], 'When several words fit, it may pick a different one each time.', 'Ball or cat?'),
      Q(1, 'What is an AI hallucination?', 'When AI makes something up as if it were true', ['When AI turns itself off', 'When AI sees a ghost', 'When AI works perfectly'], 'The AI says something false, and it sounds sure.', 'Look at the Word to know.'),
      Q(1, 'A chatbot sounds very sure. What does that tell you?', 'Nothing. It can sound sure and be wrong', ['It must be right', 'A teacher checked it', 'It looked it up twice'], 'It sounds the same when it is right and when it is wrong.', 'Does it ever say “um”?'),
      Q(1, 'Which one can a chatbot make up?', 'All of these: dates, quotes and books', ['Only jokes', 'Only numbers', 'Nothing, it cannot make things up'], 'A chatbot can make up facts, dates, quotes and even books.', 'Read the warning on the second step.'),
      Q(2, 'A chatbot says the Moon makes its own light. What should you do?', 'Check it, because it may be wrong', ['Write it in your report', 'Believe it, because AI said so', 'Ask it to say it louder'], 'The Moon reflects sunlight. Checking would catch this mistake.', 'You caught this one!'),
      Q(2, 'Some sentences in the chat were right and some were wrong. What does that teach you?', 'One true fact does not make the rest true', ['If the first line is true, all are true', 'Chatbots are always wrong', 'Long answers are always right'], 'True and false can be mixed together, so check each fact.', 'Look back at the Moon chat.'),
      Q(3, 'What is the best way to check a fact from AI?', 'Look in 2 places you can trust', ['Ask the same chatbot again', 'See if it sounds smart', 'Count how many words it has'], 'Two trusted places that agree is a good sign that it is true.', 'The same chatbot does not count.'),
      Q(3, 'Which one is a good place to check a fact?', 'Your textbook', ['The same chatbot', 'A random comment online', 'A commercial'], 'Textbooks, library books, encyclopedias and teachers are good places to check.', 'Read the tip on the last step.'),
      Q(3, 'AI gives you advice about medicine. What should you do?', 'Talk to an adult you trust', ['Follow it right away', 'Share it with friends', 'Ask a different chatbot'], 'Always check health and safety with an adult.', 'Health and safety are special.')
    ]
  });
})();
