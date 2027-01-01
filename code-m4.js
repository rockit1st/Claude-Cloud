// Coding Basics — Module 4: conditionals (goes with CodeAI Express lessons 17 and 20)
(function () {
  'use strict';
  const C = CodeUI, Q = C.q;
  SailLab.register({
    id: 'choices', num: 4, title: 'If This, Then That', icon: '🔀', minutes: 12, closed: window.CODE_LOCKED === true,
    blurb: 'Teach a program to make its own choices.',
    steps: [
      { title: 'True or false?', challenge: 'You have 8 coins and 1 life. Sort the 6 cards.', todo: ['Look at your coins and lives.', 'Is the card true right now? Or false?'],
        html: '<p style="font-size:1.4rem;text-align:center">🪙 8 coins &nbsp;&nbsp; ❤️ 1 life</p><p>A program makes a choice by asking a question that is <strong>true or false</strong>. Coders call the question a <strong>condition</strong>.</p>',
        render: function (el, api) {
          C.first(api, el, 'condition', 'something that is true or false.');
          MfgUI.sort(el, api, { bins: [{ id: 't', label: 'True', icon: '✅' }, { id: 'f', label: 'False', icon: '❌' }], cards: [
            { text: 'You have more than 5 coins', icon: '🪙', bin: 't', why: '8 is more than 5.' },
            { text: 'You have exactly 10 coins', icon: '🪙', bin: 'f', why: 'You have 8 coins, not 10.' },
            { text: 'You have less than 3 lives', icon: '❤️', bin: 't', why: '1 is less than 3.' },
            { text: 'You have 0 lives', icon: '💔', bin: 'f', why: 'You still have 1 life.' },
            { text: 'You have less than 8 coins', icon: '🪙', bin: 'f', why: 'You have 8. That is not less than 8.' },
            { text: 'You have at least 1 life', icon: '❤️', bin: 't', why: 'At least 1 means 1 or more. You have 1.' }], doneText: 'You can test conditions like a computer!' });
        } },
      { title: 'If and else', job: 'Read each rule. Say what happens out loud.',
        html: '<p><strong>IF</strong> the condition is true, do one thing. <strong>ELSE</strong> (if it is false), do the other thing.</p>',
        render: function (el, api) {
          C.first(api, el, 'conditional', 'code that picks what to do by checking if something is true.');
          MfgUI.terms(el, [
            { icon: '☔', word: 'IF it is raining', meaning: 'take an umbrella', example: 'ELSE wear sunglasses' },
            { icon: '🔑', word: 'IF the password is right', meaning: 'open the phone', example: 'ELSE say “try again”' },
            { icon: '🎮', word: 'IF you have 0 lives', meaning: 'show “Game over”', example: 'ELSE keep playing' }]);
          api.ui.note(el, 'tip', 'Only <strong>one</strong> of the two runs. Never both.');
        } },
      { title: 'One rule, two maps', challenge: 'Write one rule that solves both maps.', todo: ['Pick what to do if there is a wall ahead.', 'Pick what to do if there is no wall.', 'Press Run.'],
        html: '<p>You will not tell the robot every step this time. You will give it a <strong>rule</strong>. It checks the rule at every square and chooses for itself.</p>',
        render: function (el, api) { C.rule(el, api, { maps: [{ rows: ['S..#', '##.#', '##G#'], dir: 'R' }, { rows: ['S....', '.###.', 'G....'], dir: 'R' }], doneText: 'One smart rule solved both maps!' }); } },
      { title: 'Repeat until', job: 'See how a loop and a condition work together.',
        html: '<p>Your robot used two ideas at once:</p><ul><li>A <strong>loop</strong> that kept going <strong>until</strong> the robot was on the star</li><li>A <strong>conditional</strong> that chose what to do at each square</li></ul><p>A “repeat until” loop is great when you do not know how many times to repeat. You only know when to <strong>stop</strong>.</p><p>Example: repeat until the glass is full: pour a little water.</p>' }
    ],
    quiz: [
      Q(0, 'What is a condition?', 'Something that is true or false', ['A loop that runs 10 times', 'A sprite that can talk', 'The name of a program'], 'A condition is always either true or false.', 'You sorted cards into two boxes.'),
      Q(0, 'You have 12 points. Which one is true?', 'You have more than 10 points', ['You have less than 5 points', 'You have exactly 20 points', 'You have 0 points'], '12 is more than 10.', 'Check each one with the number 12.'),
      Q(1, 'What does a conditional do?', 'It picks what to do by checking something', ['It repeats the same step', 'It fixes every bug', 'It draws a picture'], 'A conditional checks if something is true, then chooses.', 'IF… ELSE…'),
      Q(1, 'When does the ELSE part run?', 'When the condition is false', ['When the condition is true', 'Every single time', 'Never'], 'IF runs when it is true. ELSE runs when it is false.', 'ELSE is the other choice.'),
      Q(1, '“IF it is raining, take an umbrella. ELSE wear sunglasses.” It is sunny. What do you do?', 'Wear sunglasses', ['Take an umbrella', 'Do both', 'Do nothing'], 'It is not raining, so the ELSE part runs.', 'Is “it is raining” true or false?'),
      Q(1, 'Can the IF part and the ELSE part both run at the same time?', 'No, only one of them runs', ['Yes, always both', 'Yes, but only in games', 'Only if there is a bug'], 'The condition is true or false, so only one part runs.', 'Read the tip on the second step.'),
      Q(2, 'Why did one rule solve two different maps?', 'The robot checked for walls at each square', ['The maps were the same', 'The robot remembered the first map', 'The robot could jump over walls'], 'It made a fresh choice at every square, so it worked on both maps.', 'What did the robot check again and again?'),
      Q(2, '“IF wall ahead, turn right. ELSE move forward.” There is no wall ahead. What does the robot do?', 'It moves forward', ['It turns right', 'It stops', 'It turns left'], 'No wall means the condition is false, so the ELSE part runs.', 'Is “wall ahead” true or false?'),
      Q(3, 'What does “repeat until the robot is on the star” mean?', 'Keep going, and stop at the star', ['Run one time only', 'Repeat 10 times', 'Start when it is on the star'], 'The loop stops when the robot is on the star.', 'Until tells you when to stop.'),
      Q(3, 'When is a “repeat until” loop most helpful?', 'When you do not know how many times to repeat', ['When you want to repeat just once', 'When there is nothing to check', 'When you want the program to have a bug'], 'You only need to know when to stop.', 'Do you know how many pours will fill a glass?')
    ]
  });
})();
