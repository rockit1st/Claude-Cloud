// Coding Basics — Module 3: loops (goes with CodeAI Express lessons 12 to 15)
(function () {
  'use strict';
  const C = CodeUI, Q = C.q;
  SailLab.register({
    id: 'loops', num: 3, title: 'Loops', icon: '🔁', minutes: 12, closed: window.CODE_LOCKED === true,
    blurb: 'Do the same thing many times with just a few blocks.',
    steps: [
      { title: 'Say it once, do it many times', challenge: 'Reach the star with only 2 blocks.', todo: ['Tap 🔁 repeat.', 'Tap the block that goes inside it.', 'Use + to change how many times. Then press Run.'],
        html: '<p>The star is 6 squares away. You could use 6 move blocks. A <strong>loop</strong> does it with 2.</p>',
        render: function (el, api) {
          C.first(api, el, 'loop', 'code that repeats.');
          C.robot(el, api, { maps: [{ rows: ['S.....G'], dir: 'R' }], blocks: ['move', 'repeat'], max: 2, win: '2 blocks did the work of 6.', doneText: 'You used a loop!' });
        } },
      { title: 'Find the pattern', challenge: 'Climb the stairs with 6 blocks or fewer.', todo: ['Trace the path with your finger. What repeats?', 'Put one stair inside the repeat.', 'Pick how many stairs there are.'],
        html: '<p>One stair is a few steps. Every stair is the same. That is a <strong>pattern</strong>, and patterns are great for loops.</p>',
        render: function (el, api) {
          C.robot(el, api, { maps: [{ rows: ['##.G', '#..#', '..##', 'S###'], dir: 'U' }], blocks: ['move', 'left', 'right', 'repeat'], max: 6, win: 'You found the pattern and looped it.', doneText: 'Stairs climbed with a loop!' });
        } },
      { title: 'Is a loop a good idea?', challenge: 'Sort the 6 jobs.', todo: ['Tap a job.', 'Does it do the same thing again and again? Then it is good for a loop.'],
        html: '<p>A loop helps when the <strong>same steps</strong> happen again and again.</p>',
        render: function (el, api) {
          MfgUI.sort(el, api, { bins: [{ id: 'y', label: 'Good for a loop', icon: '🔁', sub: 'the same again and again' }, { id: 'n', label: 'No loop needed', icon: '1️⃣', sub: 'it happens once' }], cards: [
            { text: 'Clap 20 times', icon: '👏', bin: 'y', why: 'The same clap happens 20 times.' },
            { text: 'Draw 8 petals that match', icon: '🌸', bin: 'y', why: 'The same petal is drawn 8 times.' },
            { text: 'Walk up 15 stairs', icon: '🪜', bin: 'y', why: 'Every stair is the same step.' },
            { text: 'Say your name once', icon: '🗣️', bin: 'n', why: 'It happens one time, so there is nothing to repeat.' },
            { text: 'Show “Game over”', icon: '🏁', bin: 'n', why: 'It happens one time, at the end.' },
            { text: 'Pick a background', icon: '🖼️', bin: 'n', why: 'You pick it one time.' }], doneText: 'You know when to loop!' });
        } },
      { title: 'A loop inside a loop', job: 'Count the squares. Then read how the code did it.',
        html: '<p>A loop can go <strong>inside</strong> another loop. Coders call these <strong>nested loops</strong>.</p><p style="font-size:1.5rem;line-height:1.3;text-align:center">🟦🟦🟦🟦<br>🟦🟦🟦🟦<br>🟦🟦🟦🟦</p><p>repeat <strong>3</strong> times (make a row)<br>&nbsp;&nbsp;&nbsp;&nbsp;repeat <strong>4</strong> times (make a square)</p><p>The inside loop makes 4 squares. The outside loop does that 3 times. 3 × 4 = <strong>12 squares</strong>.</p>' }
    ],
    quiz: [
      Q(0, 'What is a loop?', 'Code that repeats', ['Code with a mistake', 'Code that stops a game', 'Code that only runs once'], 'A loop repeats the code inside it.', 'Look at the 🔁.'),
      Q(0, 'Why do coders use loops?', 'To repeat steps with fewer blocks', ['To make the program longer', 'To make the screen bigger', 'To hide their mistakes'], 'A loop does the same work with fewer blocks.', 'You used 2 blocks. How many would it take without a loop?'),
      Q(0, 'The code says “repeat 5 times: move.” How many squares does the robot move?', '5', ['1', '6', '10'], 'The move inside the loop runs 5 times.', 'One move, 5 times.'),
      Q(0, 'The star is 8 squares away in a straight line. Which code gets there?', 'repeat 8 times: move', ['repeat 4 times: move', 'repeat 8 times: turn left', 'move, then repeat 8 times: move'], '8 moves reach a star 8 squares away.', 'How many moves do you need in all?'),
      Q(1, 'What should you look for before you make a loop?', 'A part that repeats', ['The longest word', 'The color of the blocks', 'The last block only'], 'Find the pattern first. The part that repeats goes inside the loop.', 'What was the same on every stair?'),
      Q(1, 'The code says “repeat 3 times: clap, stomp.” What do you hear?', 'clap stomp clap stomp clap stomp', ['clap clap clap stomp stomp stomp', 'clap stomp stomp stomp', 'clap clap clap stomp'], 'The whole inside runs, then it runs again: clap, stomp, 3 times.', 'Do everything inside the loop, then start again.'),
      Q(1, 'The robot climbs only 2 of the 3 stairs. What should you change?', 'The number of times it repeats', ['The color of the star', 'The first turn block', 'Nothing, it is finished'], 'The pattern works. It just needs to run 3 times.', 'The stairs it did climb were right. What is missing?'),
      Q(2, 'Which job is best for a loop?', 'Draw 50 stars that match', ['Show the title once', 'Pick one song', 'Say goodbye at the end'], 'Drawing the same star 50 times is a job for a loop.', 'Which one does the same thing again and again?'),
      Q(3, 'What are nested loops?', 'A loop inside another loop', ['Two loops with a bug', 'A loop that never runs', 'A loop made of birds'], 'Nested means one is inside the other.', 'Read the last step again.'),
      Q(3, 'The code says “repeat 2 times: (repeat 5 times: draw a dot).” How many dots?', '10', ['7', '5', '2'], 'The inside loop draws 5 dots. The outside loop does that twice: 2 × 5 = 10.', 'Multiply the two numbers.')
    ]
  });
})();
