// Coding Basics — Module 1: sequences and debugging (goes with CodeAI Express lessons 1 and 2)
(function () {
  'use strict';
  const C = CodeUI, Q = C.q;
  SailLab.register({
    id: 'sequence', num: 1, title: 'Step by Step', icon: '🪜', minutes: 12, closed: window.CODE_LOCKED === true,
    blurb: 'Give a robot clear steps. Then find and fix a bug.',
    steps: [
      { title: 'Computers follow steps', challenge: 'Put the toast steps in order.', todo: ['Tap the step that comes first.', 'Keep going until all 5 are in order.'],
        html: '<p>A computer does <strong>exactly</strong> what you tell it, one step at a time. It cannot guess what you meant.</p><p>So the <strong>order</strong> of the steps matters.</p>',
        render: function (el, api) {
          C.first(api, el, 'algorithm', 'a list of steps, in order, that gets a job done.');
          MfgUI.order(el, api, { items: [
            { text: 'Take a slice of bread', icon: '🍞', hint: 'What do you need before anything else?' },
            { text: 'Put the bread in the toaster', icon: '📥', hint: 'You have the bread. Where does it go?' },
            { text: 'Push the lever down', icon: '⬇️', hint: 'The bread is in. How do you start the toaster?' },
            { text: 'Wait for it to pop up', icon: '⏱️', hint: 'The toaster is on. Now what?' },
            { text: 'Put butter on the toast', icon: '🧈', hint: 'This is the last step.' }], doneText: 'You wrote an algorithm for toast!' });
        } },
      { title: 'Program the robot', challenge: 'Get the robot to the star.', todo: ['Tap blocks to add them to your program.', 'Press Run and watch.', 'If it does not work, change a block and run it again.'],
        html: '<p>Each block is one step. The robot runs them from <strong>top to bottom</strong>.</p><p>“Turn” blocks only turn the robot. It stays on the same square.</p>',
        render: function (el, api) {
          C.first(api, el, 'sequence', 'steps that run in order, one after another.');
          C.robot(el, api, { maps: [{ rows: ['S..', '..#', '..G'], dir: 'R' }], max: 10, doneText: 'Your first program works!' });
        } },
      { title: 'Find the bug', challenge: 'Fix the program so the robot reaches the star.', todo: ['Press Run first. Watch where it goes wrong.', 'Remove the blocks from the mistake down.', 'Add the right blocks and run it again.'],
        html: '<p>Someone else wrote this program. It has <strong>one mistake</strong>.</p>',
        render: function (el, api) {
          C.first(api, el, 'bug', 'a mistake in a program. Finding and fixing it is called <strong>debugging</strong>.');
          C.robot(el, api, { maps: [{ rows: ['S...', '.#..', '..G.'], dir: 'D' }], start: ['move', 'move', 'right', 'move', 'move'], max: 10,
            say: 'Press Run to see what goes wrong.', win: 'You found the bug and fixed it.', doneText: 'Bug fixed! You are a debugger.' });
        } },
      { title: 'How coders debug', job: 'Learn these 4 steps. You will use them every day.',
        html: '<ol><li><strong>Run it.</strong> Watch what happens.</li><li><strong>Find the spot.</strong> Which block was running when it went wrong?</li><li><strong>Change one thing.</strong> Only one, so you know what fixed it.</li><li><strong>Run it again.</strong></li></ol><p>Every coder writes bugs, even the best ones. A bug does not mean you are bad at coding. It means you are not finished yet.</p>',
        render: function (el, api) { api.ui.note(el, 'tip', 'Stuck in CodeAI? Use the <strong>Step</strong> button when you see it. It runs your program one block at a time.'); } }
    ],
    quiz: [
      Q(0, 'What is an algorithm?', 'A list of steps that gets a job done', ['A mistake in a program', 'A kind of computer screen', 'A robot that can think'], 'An algorithm is a list of steps, in order, that gets a job done.', 'You made one for toast.'),
      Q(0, 'Why does the order of the steps matter?', 'The computer does them in that order', ['The computer skips the long steps', 'The computer picks the best order', 'Shorter programs need no order'], 'A computer follows the steps in the order you give them. It does not fix the order for you.', 'What if you buttered the bread before toasting it?'),
      Q(1, 'What is a sequence?', 'Steps that run one after another', ['Steps that run all at once', 'Steps that never run', 'Steps that run by surprise'], 'In a sequence, each step runs after the one before it.', 'Think about how the robot ran your blocks.'),
      Q(1, 'The robot runs a “turn right” block. What happens?', 'It turns but stays on its square', ['It moves one square to the right', 'It turns and moves forward', 'It goes back to the start'], 'A turn block only changes the way the robot faces.', 'Look at the robot’s yellow point.'),
      Q(1, 'The robot faces right. It runs: move, move, turn right, move. Where does it end?', '2 squares right and 1 down', ['3 squares right', '1 square right and 2 down', '2 squares right and 1 up'], 'It moves 2 to the right. Then it turns to face down and moves 1.', 'Trace it with your finger, one block at a time.'),
      Q(2, 'What is a bug?', 'A mistake in a program', ['A fast computer', 'A block that turns', 'A prize at the end'], 'A bug is a mistake that makes a program do the wrong thing.', 'You fixed one!'),
      Q(2, 'What does debugging mean?', 'Finding and fixing mistakes', ['Deleting the whole program', 'Adding more blocks', 'Turning the computer off'], 'Debugging is finding a mistake in a program and fixing it.', 'It starts with the word “bug”… and takes it away.'),
      Q(2, 'The robot hits a wall on block 4. Where should you look first?', 'At block 4 and just before it', ['At the very last block', 'At the color of the robot', 'At a different program'], 'The problem is usually at the block that was running, or just before it.', 'Which block was lit?'),
      Q(3, 'Why should you change only one thing at a time?', 'So you know what fixed it', ['So the program gets longer', 'So the computer can rest', 'So you never have to run it'], 'If you change many things at once, you cannot tell which one helped.', 'Read step 3 of the list.'),
      Q(3, 'Your program does not work. What should you do?', 'Run it and watch where it goes wrong', ['Start a new class', 'Give up, because you are bad at it', 'Add blocks until something changes'], 'Everyone writes bugs. Run it, find the spot, change one thing and run it again.', 'What is the first debugging step?')
    ]
  });
})();
