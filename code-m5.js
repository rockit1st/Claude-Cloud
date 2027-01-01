// Coding Basics — Module 5: variables and functions (goes with CodeAI Express lessons 23 to 27)
(function () {
  'use strict';
  const C = CodeUI, Q = C.q;
  SailLab.register({
    id: 'variables', num: 5, title: 'Variables and Functions', icon: '📦', minutes: 12, closed: window.CODE_LOCKED === true,
    blurb: 'Keep score, and make your own blocks.',
    steps: [
      { title: 'A box with a name', challenge: 'Run the code and say what is in the box after each line.', todo: ['Read the lit line.', 'Tap the number that is in the box now.'],
        html: '<p>A game has to remember your score. It keeps the score in a <strong>variable</strong>: a box with a name on it. The value in the box can change.</p>',
        render: function (el, api) {
          C.first(api, el, 'variable', 'a named place where a program keeps a value that can change.');
          C.trace(el, api, { name: 'score', doneText: 'You followed the score all the way!', lines: [
            { code: 'set score to 0', value: 0, choices: [0, 1, 10], hint: '“Set” puts that exact number in the box.', why: '“Set score to 0” puts 0 in the box.' },
            { code: 'change score by 10', value: 10, choices: [0, 10, 20], hint: 'Start with 0. Then add 10.', why: '0 + 10 = 10.' },
            { code: 'change score by 10', value: 20, choices: [10, 20, 100], hint: 'The box had 10. Add 10 more.', why: '10 + 10 = 20. It remembered the 10!' },
            { code: 'change score by -5', value: 15, choices: [25, 15, 5], hint: 'Changing by -5 takes 5 away.', why: '20 - 5 = 15.' },
            { code: 'set score to 3', value: 3, choices: [18, 12, 3], hint: 'This line says “set,” not “change.”', why: '“Set” throws away the old number and puts in 3.' }] });
        } },
      { title: 'Make your own block', challenge: 'Use the “stair” block to reach the star with 5 blocks or fewer.', todo: ['Read what “stair” does.', 'Tap 📦 stair to use it.', 'Add any other block you need. Press Run.'],
        html: '<p>A <strong>function</strong> is a set of steps with a name. You build it once. Then you use the name, and all its steps run.</p>',
        render: function (el, api) {
          C.first(api, el, 'function', 'a named set of steps you can use again and again.');
          C.robot(el, api, { maps: [{ rows: ['##..G', '#..##', '..###', 'S####'], dir: 'U' }], blocks: ['move', 'left', 'right', 'call'], func: { name: 'stair', body: ['move', 'right', 'move', 'left'] }, max: 5, win: 'Each “stair” ran 4 steps for you.', doneText: 'You used a function!' });
        } },
      { title: 'Set or change?', job: 'Learn the difference. Mixing these up is a very common bug.',
        html: '',
        render: function (el, api) {
          MfgUI.terms(el, [
            { icon: '📥', word: 'Set', meaning: 'Throw out the old value. Put in this new one.', example: 'set lives to 3 (when a game starts)' },
            { icon: '➕', word: 'Change by', meaning: 'Keep the old value. Add to it, or take away.', example: 'change lives by -1 (when you get hit)' }]);
          api.ui.note(el, 'tip', 'Is your score stuck at 1? You may have used <strong>set score to 1</strong> where you needed <strong>change score by 1</strong>.');
        } },
      { title: 'Pick the right tool', challenge: 'Match all 8 jobs to the right coding tool.', todo: ['Tap a job.', 'Tap the tool that does it.'],
        html: '<p>You have learned all the big ideas. Which one would you use?</p>',
        render: function (el, api) {
          MfgUI.sort(el, api, { bins: [{ id: 'l', label: 'Loop', icon: '🔁', sub: 'repeat it' }, { id: 'c', label: 'Conditional', icon: '🔀', sub: 'choose' }, { id: 'v', label: 'Variable', icon: '📦', sub: 'remember it' }, { id: 'e', label: 'Event', icon: '⚡', sub: 'start it' }], cards: [
            { text: 'Draw 100 raindrops', icon: '🌧️', bin: 'l', why: 'The same thing 100 times is a loop.' },
            { text: 'Spin 4 times', icon: '🌀', bin: 'l', why: 'Repeating a spin is a loop.' },
            { text: 'If time is up, end the game', icon: '⏰', bin: 'c', why: 'It checks something, then chooses. That is a conditional.' },
            { text: 'If you have the key, open the door', icon: '🗝️', bin: 'c', why: '“If” tells you it is a conditional.' },
            { text: 'Keep track of points', icon: '🏆', bin: 'v', why: 'A value that changes goes in a variable.' },
            { text: 'Remember the player’s name', icon: '📛', bin: 'v', why: 'A variable can hold words too.' },
            { text: 'Start when the flag is clicked', icon: '🚩', bin: 'e', why: 'The click starts it, so it is an event.' },
            { text: 'Jump when space is pressed', icon: '⌨️', bin: 'e', why: 'The key press starts it, so it is an event.' }], doneText: 'You know the coder’s toolbox. Now use it in CodeAI!' });
        } }
    ],
    quiz: [
      Q(0, 'What is a variable?', 'A named place that holds a value', ['A block that repeats', 'A bug you cannot fix', 'A sprite that moves'], 'A variable is like a box with a name. The value inside can change.', 'Think about the score box.'),
      Q(0, 'Which one would a game keep in a variable?', 'How many lives are left', ['The shape of the keyboard', 'The plug on the wall', 'The day the game was sold'], 'Lives change while you play, so a variable keeps track of them.', 'Which one changes during the game?'),
      Q(0, 'set score to 5, then change score by 2. What is the score?', '7', ['2', '5', '52'], 'It starts at 5. Then 2 is added: 5 + 2 = 7.', 'Do one line at a time.'),
      Q(0, 'set lives to 3, then change lives by -1. What is lives?', '2', ['4', '3', '-1'], 'Changing by -1 takes 1 away: 3 - 1 = 2.', 'A minus sign takes away.'),
      Q(1, 'What is a function?', 'A named set of steps you can reuse', ['A number that changes', 'A key on the keyboard', 'A true or false question'], 'You build a function once and use it by its name.', 'What did the “stair” block do?'),
      Q(1, 'The function “square” has 8 steps. You use “square” 3 times. How many steps run?', '24', ['3', '8', '11'], 'Each time you use it, all 8 steps run: 3 × 8 = 24.', 'Every use runs all the steps.'),
      Q(1, 'Why do coders make functions?', 'To use the same steps without building them again', ['To make the program harder to read', 'To keep the score', 'To stop the program'], 'Build it once, then use the name.', 'How many blocks did “stair” save you?'),
      Q(2, 'The score is 20. Then the code runs “set score to 1.” What is the score now?', '1', ['21', '20', '19'], '“Set” throws out the old value and puts in the new one.', 'Set or change?'),
      Q(2, 'You want to ADD 1 point each time. Which block do you need?', 'change score by 1', ['set score to 1', 'repeat 1 time', 'set score to 0'], '“Change by 1” keeps the old score and adds 1.', 'Which one keeps the old score?'),
      Q(3, 'Which tool helps a program make a choice?', 'A conditional', ['A loop', 'A variable', 'A sprite'], 'A conditional checks if something is true, then chooses.', 'IF… ELSE…')
    ]
  });
})();
