// Tech Club "Meet the micro:bit" track: ALL the mission data and the block pictures (window.MB).
//
// Two pages read this ONE file, so they can never disagree:
//   techclub-microbit.html   the student missions (screens, goals, steps, "Check it works")
//   techclub-facilitator.html   the owner's guide (the answer key shows the finished blocks and JavaScript of each mission)
//
// Every block name below was checked against the official MakeCode micro:bit source (github.com/microsoft/pxt-microbit and
// github.com/microsoft/pxt). The list of links is on the facilitator page ("Sources"). Block pictures use [square brackets] for the
// white value pills, like the Code the robot page. All text goes in with textContent. No HTML strings.
(function () {
  'use strict';

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, text) {
    var e = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }

  // ── block pictures ──
  // c = colour class (c-basic, c-input, ...), t = text with [pills], kids = blocks inside (a C-shaped block), els = blocks in the else part
  function blk(c, t, kids, els) { return { c: c, t: t, kids: kids || null, els: els || null }; }
  function headOf(b, extra) {
    var head = el('div', 'blk ' + (b.kids ? 'hat ' : '') + 'c-' + b.c + (extra ? ' ' + extra : ''));
    b.t.split(/\[([^\]]+)\]/).forEach(function (part, i) {
      if (!part) return;
      head.appendChild(i % 2 ? el('span', 'pl', part) : document.createTextNode(part));
    });
    return head;
  }
  function renderBlock(b) {
    var head = headOf(b);
    if (!b.kids) return head;
    var wrap = el('div', 'cwrap');
    wrap.appendChild(head);
    var inner = el('div', 'cin c-' + b.c);
    b.kids.forEach(function (k) { inner.appendChild(renderBlock(k)); });
    wrap.appendChild(inner);
    if (b.els) {
      var eh = el('div', 'blk c-' + b.c, 'else');
      wrap.appendChild(eh);
      var in2 = el('div', 'cin c-' + b.c);
      b.els.forEach(function (k) { in2.appendChild(renderBlock(k)); });
      wrap.appendChild(in2);
    }
    wrap.appendChild(el('div', 'cbot c-' + b.c));
    return wrap;
  }
  function renderStack(s) { var d = el('div', 'stack'); d.appendChild(renderBlock(s)); return d; }
  function renderBlocks(list) {
    var w = el('div', 'tut-pic'); w.appendChild(el('div', 'tag pic', 'Your blocks so far'));
    var bx = el('div', 'blocks'); list.forEach(function (b) { bx.appendChild(renderStack(b)); }); w.appendChild(bx);
    return w;
  }
  function renderMenu(items) {
    var d = el('div', 'menu-pic');
    items.forEach(function (it, i) {
      if (i) d.appendChild(el('span', null, '→'));
      d.appendChild(el('span', 'mp' + (it[1] ? ' pick' : ''), it[0]));
    });
    return d;
  }
  function renderJs(js, open) {
    var d = el('details', 'tut-code'); if (open || js.split('\n').length <= 4) d.open = true;
    d.appendChild(el('summary', null, '📜 Show the code (JavaScript)'));
    var pre = el('pre', 'js'); pre.appendChild(el('code', null, js)); d.appendChild(pre);
    return d;
  }
  // the text of a block stack, for tests: "on start { show icon heart }"
  function stackText(b) {
    var t = b.t.replace(/[\[\]]/g, '');
    if (!b.kids) return t;
    return t + ' { ' + b.kids.map(stackText).join(' ; ') + (b.els ? ' } else { ' + b.els.map(stackText).join(' ; ') : '') + ' }';
  }

  // ── JavaScript helpers ──
  var I = '    ';
  function indent(a) { return a.map(function (x) { return x.split('\n').map(function (l) { return I + l; }).join('\n'); }).join('\n'); }
  function btnJS(b, body) { return 'input.onButtonPressed(Button.' + b + ', function () {\n' + indent(body) + '\n})'; }
  function fn(head, body) { return head + ' {\n' + indent(body) + '\n})'; }
  var FOREVER_JS = 'basic.forever(function () {\n\n})';

  // ── blocks used again and again ──
  var OSB = blk('basic', 'on start', []), FOR = blk('basic', 'forever', []);
  function A(k) { return blk('input', 'on button [A] pressed', k); }
  function B(k) { return blk('input', 'on button [B] pressed', k); }
  function AB(k) { return blk('input', 'on button [A+B] pressed', k); }
  function icon(name) { return blk('basic', 'show icon [' + name + ']'); }

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  // THE MISSIONS
  // step: { i icon, h title, t what to do, tip, pic (blocks so far), js (code so far), menu, x(body, ctx, st) extra content }
  // pic, menu and js stay on screen until a later step gives new ones, so the picture grows one step at a time.
  // ans.mistakes = the common mistakes (facilitator answer key). ans.note = a line for the answer key.
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  var M2_ICON = blk('basic', 'on start', [icon('happy')]);
  var NAME_JS = 'basic.showIcon(IconNames.Happy)\nbasic.forever(function () {\n' + I + 'basic.showString("Your name")\n})';

  var M6_SEND = A([blk('radio', 'radio send string [hi]')]);
  var M6_GET = blk('radio', 'on radio received [receivedString]', [blk('basic', 'show string [receivedString]')]);
  var M6_SETGROUP = blk('basic', 'on start', [blk('radio', 'radio set group [1]')]);

  var M5_IF = blk('logic', 'if [button A is pressed] then', [blk('basic', 'show number [temperature (°C)]')], [blk('basic', 'show number [light level]')]);

  var M7_SET = blk('basic', 'on start', [blk('vars', 'set [start] to [0]')]);
  var M7_A = A([blk('basic', 'clear screen'), blk('basic', 'pause (ms) [pick random 1000 to 4000]'), icon('target'), blk('vars', 'set [start] to [running time (ms)]')]);
  var M7_B = B([blk('logic', 'if [start > 0] then', [blk('basic', 'show number [running time (ms) - start]'), blk('vars', 'set [start] to [0]')])]);

  var MISSIONS = [
    // ───────────── M0 ─────────────
    { n: 0, title: 'Meet your micro:bit', icon: '🧩',
      learn: ['The parts of the micro:bit.', 'How to tell if yours is a V1 or a V2.', 'Which features your board has.'],
      steps: [
        { i: '🔍', h: 'The parts of the board', t: 'Look at your micro:bit. Find each part in the picture. Point to it with your finger.', x: 'board' },
        { i: '🧐', h: 'Which micro:bit do I have?', t: 'There are two kinds: V1 and V2. Look at your board. Tick what you see.', x: 'which' },
        { i: '✨', h: 'Which features can I use?', t: 'Some blocks only work on a V2 board.', x: 'features' }
      ],
      check: ['I can point to the lights, button A, button B, the gold edge pins, the USB end and the battery connector.', 'My pair knows if our board is V1 or V2.', 'We swapped Driver and Coach once.'],
      tryit: 'Look at the back of your board. Find the reset button. Find the battery connector. Find the version name printed in small letters near the edge. Does it match what you ticked?',
      challenge: 'Make a poster for your table: draw the micro:bit and label six parts in your own words.',
      stuck: ['Look at the picture again. Turn your board over to see the back.', 'Not sure about V1 or V2? Look for the notches in the gold edge, and the colour of the logo.', 'Still not sure? Tick "I am not sure" and tell a club member. You can still do the missions.'],
      ans: { note: 'No program in this mission. The finished work is a pair that can name the parts, and knows if its board is V1 or V2.',
        mistakes: ['Mixing up the front and the back. The battery connector, the reset button and the speaker are on the BACK.', 'Thinking the grid has more than 25 lights. It is 5 by 5.', 'Saying a V1 has a speaker or a touch logo. Only V2 has them.', 'Ticking one V2 clue and calling it V2. A V2 has all of them. Look again.'] } },
    // ───────────── M1 ─────────────
    { n: 1, title: 'Set up MakeCode and send your first program', icon: '🚀',
      learn: ['How to open MakeCode and start a project.', 'How to send a program to the micro:bit on a Chromebook.', 'What to do if it did not download.'],
      steps: [
        { i: '🌐', h: 'Open MakeCode', t: 'Open Chrome. Go to makecode.microbit.org. Click New Project. Type a name, like "first". Click Create.',
          tip: 'On the left is the simulator. It is a pretend micro:bit. In the middle are your blocks. Blocks you start with: "on start" and "forever".', pic: [OSB, FOR], js: FOREVER_JS },
        { i: '❤️', h: 'Show a heart', t: 'Open the Basic group. Drag "show icon" into "on start". It shows a heart. Look at the pretend micro:bit. Do you see the heart?',
          pic: [blk('basic', 'on start', [icon('heart')]), FOR], js: 'basic.showIcon(IconNames.Heart)\n' + FOREVER_JS },
        { i: '🔌', h: 'Send it to your micro:bit', t: 'Plug the USB cable into your micro:bit and your Chromebook. Click Download at the bottom of the screen. The first time, boxes show up. Do what each box says.', x: 'pairing' },
        { i: '🛟', h: 'It did not download?', t: 'No problem. Try these, one at a time. Then try Download again.', x: 'nodownload' }
      ],
      check: ['The heart shows on the pretend micro:bit.', 'The heart shows on my real micro:bit lights.', 'We swapped Driver and Coach once.'],
      tryit: 'Change the heart to a different picture. Download again. Does the new picture show on the board?',
      challenge: 'Add a "show string" block into "forever". Type your name. Download again.',
      stuck: ['Read the step again. Is "show icon" inside "on start"?', 'Is the USB cable in at both ends? Some cables only give power. Try another cable or another USB port.', 'Click Download again. Click the three dots next to Download for more choices.'],
      ans: { note: 'Success looks like a heart on the real board lights after Download. The first time on each Chromebook the pairing boxes appear.',
        mistakes: ['The USB cable only gives power (no data). Try a different cable.', 'Clicking Download but not finishing the boxes (Next, then Pair, then picking the micro:bit and Connect).', 'Choosing the wrong thing in the pairing list. It is called BBC micro:bit CMSIS-DAP or DAPLink CMSIS-DAP.', 'Putting "show icon" outside "on start" so it shows nothing in the right place.', 'Forgetting to Download again after changing the blocks.'] } },
    // ───────────── M2 ─────────────
    { n: 2, title: 'Name tag', icon: '🏷️',
      learn: ['"show string" shows words.', '"on start" runs one time. "forever" runs again and again.', 'How to make a program yours.'],
      steps: [
        { i: '💬', h: 'Show your name', t: 'Start a new project. Open Basic. Drag "show string" into "forever". Click the box. Type your name.',
          pic: [OSB, blk('basic', 'forever', [blk('basic', 'show string [Your name]')])], js: 'basic.forever(function () {\n' + I + 'basic.showString("Your name")\n})' },
        { i: '1️⃣', h: 'On start or forever?', t: 'Drag "show icon" into "on start". Pick a happy face. Look at the pretend micro:bit. The face shows ONE time. Your name shows again and again.',
          pic: [M2_ICON, blk('basic', 'forever', [blk('basic', 'show string [Your name]')])], js: NAME_JS },
        { i: '🎨', h: 'Make it yours', t: 'Pick your own picture for "show icon". Add a second "show string" with a word you like, such as your favourite game.',
          pic: [M2_ICON, blk('basic', 'forever', [blk('basic', 'show string [Your name]'), blk('basic', 'show string [My favourite]')])],
          js: 'basic.showIcon(IconNames.Happy)\nbasic.forever(function () {\n' + I + 'basic.showString("Your name")\n' + I + 'basic.showString("My favourite")\n})' }
      ],
      check: ['My name scrolls across the real micro:bit.', 'I can say what "on start" does and what "forever" does.', 'We swapped Driver and Coach once.'],
      tryit: 'Click JavaScript. Find basic.showString("Your name"). Add a comma and a number after the name, like basic.showString("Sam", 80). A small number is fast. A big number is slow. Stay in JavaScript for this one. The block has no box for speed.',
      challenge: 'Make a name tag for a friend. Add a heart, then their name, then a favourite thing.',
      stuck: ['Read the step again. Is "show string" inside "forever"?', 'Compare your blocks to the picture.', 'The name did not change on the board? Click Download again after every change.'],
      ans: { note: 'The icon shows once, the name repeats. In JavaScript you can add a number after the text to change the scroll speed: a smaller number is faster, a bigger number is slower (the default is 150). The speed number has no box on the block.',
        mistakes: ['Putting "show string" in "on start" and thinking it does not repeat. It runs once.', 'Typing the name outside the white box.', 'Changing the blocks but not downloading again.', 'Trying to find a speed box on the block. The speed is a JavaScript number only.'] } },
    // ───────────── M3 ─────────────
    { n: 3, title: 'Buttons: a mood badge', icon: '🔘',
      learn: ['"on button A pressed" runs when you press A.', 'Button B is the same. A+B means both buttons together.', 'How to make a mood badge.'],
      steps: [
        { i: '🅰️', h: 'Button A: happy', t: 'Open Input. Drag "on button A pressed" out. Open Basic. Put "show icon" inside. Pick a happy face.',
          pic: [A([icon('happy')])], js: btnJS('A', ['basic.showIcon(IconNames.Happy)']) },
        { i: '🅱️', h: 'Button B: sad', t: 'Drag out a second "on button A pressed". Click the A. Pick B. Put "show icon" inside. Pick a sad face.',
          pic: [A([icon('happy')]), B([icon('sad')])], js: btnJS('A', ['basic.showIcon(IconNames.Happy)']) + '\n' + btnJS('B', ['basic.showIcon(IconNames.Sad)']) },
        { i: '🤝', h: 'A and B together', t: 'Drag out a third "on button A pressed". Click the A. Pick A+B. Put "show icon" inside. Pick another face, like asleep.',
          pic: [A([icon('happy')]), B([icon('sad')]), AB([icon('asleep')])],
          js: btnJS('A', ['basic.showIcon(IconNames.Happy)']) + '\n' + btnJS('B', ['basic.showIcon(IconNames.Sad)']) + '\n' + btnJS('AB', ['basic.showIcon(IconNames.Asleep)']) },
        { i: '⬇️', h: 'Try it on the board', t: 'Download to the micro:bit. Press A. Press B. Press A and B at the same time. Pick faces that show how you feel today.' }
      ],
      check: ['Button A shows a face on the real micro:bit.', 'Button B shows a different face.', 'A and B together show a third face.', 'We swapped Driver and Coach once.'],
      tryit: 'Make your mood badge for the whole club. Pick three moods. Wear it to the next meeting.',
      challenge: 'Add a "show string" that says the mood in words, like "Happy", after the face.',
      stuck: ['Read the step again. Is the picture inside the right button block?', 'MakeCode wants only one block for each button. Drag any extra one to the trash.', 'Press A and B at the same time, not one after the other.'],
      ans: { note: 'Three button blocks, one for A, one for B and one for A+B. Each has a "show icon".',
        mistakes: ['Two "on button A pressed" blocks. MakeCode shows an error. Change one to B.', 'Pressing A and B one after the other instead of together.', 'A "show icon" outside any button block.', 'Forgetting to Download again.'] } },
    // ───────────── M4 ─────────────
    { n: 4, title: 'Dice', icon: '🎲',
      learn: ['The micro:bit can feel when you shake it.', '"pick random" picks a number for you.', 'How to test on the real board.'],
      steps: [
        { i: '👋', h: 'Shake it', t: 'Open Input. Drag out "on shake". Open Basic. Put "show number" inside.',
          pic: [blk('input', 'on [shake]', [blk('basic', 'show number [0]')])], js: 'input.onGesture(Gesture.Shake, function () {\n' + I + 'basic.showNumber(0)\n})' },
        { i: '🎯', h: 'Pick a random number', t: 'Open Math. Drag "pick random" onto the 0 in "show number". Change it to pick random 1 to 6.',
          pic: [blk('input', 'on [shake]', [blk('basic', 'show number [pick random 1 to 6]')])], js: 'input.onGesture(Gesture.Shake, function () {\n' + I + 'basic.showNumber(randint(1, 6))\n})' },
        { i: '🖱️', h: 'Test on the screen', t: 'Look at the pretend micro:bit. Press the SHAKE button on it. Do you get a number from 1 to 6? Press it a few more times.' },
        { i: '⬇️', h: 'Roll on the real board', t: 'Download. Shake your micro:bit. Both V1 and V2 can feel shaking. Roll ten times. Do you ever get 7? You should not.' }
      ],
      check: ['The pretend micro:bit shows a number from 1 to 6 when I press SHAKE.', 'The real micro:bit shows a number when I shake it.', 'We swapped Driver and Coach once.'],
      tryit: 'Roll your dice 10 times. Write each number on paper. Which number came up the most?',
      challenge: 'Make a coin flip. Use "pick random 0 to 1". Show a yes icon for 1 and a no icon for 0. You need an "if" block with an "else". Click the plus (+) on the "if" to add the else.',
      stuck: ['Read the step again. Is "show number" inside "on shake"?', 'The number is always 0? Is "pick random" inside the white box of "show number"?', 'Nothing on the board? Download again, then shake hard and quick.'],
      ans: { note: 'Shake gives a number from 1 to 6 (both ends are included).',
        mistakes: ['Leaving "pick random" at 0 to 10. Change it to 1 and 6.', 'Putting "show number" outside "on shake".', 'Shaking too slowly. Shake hard and quick.', 'Testing the real board before downloading again.'] } },
    // ───────────── M5 ─────────────
    { n: 5, title: 'Sensors', icon: '🌡️',
      learn: ['The micro:bit has a temperature sensor.', 'It can sense light with its LEDs.', 'How to switch between two things with "if" and "else".'],
      steps: [
        { i: '🌡️', h: 'Show the temperature', t: 'Start a new project. Drag "show number" into "forever". Open Input. Drag "temperature (°C)" onto the 0.',
          pic: [blk('basic', 'forever', [blk('basic', 'show number [temperature (°C)]')])], js: 'basic.forever(function () {\n' + I + 'basic.showNumber(input.temperature())\n})' },
        { i: '🔀', h: 'Add a switch', t: 'Open Logic. Drag an "if then" block into "forever". Put the "show number" block inside it. Open Input. Drag "button A is pressed" onto the "if".',
          pic: [blk('basic', 'forever', [blk('logic', 'if [button A is pressed] then', [blk('basic', 'show number [temperature (°C)]')])])],
          js: 'basic.forever(function () {\n' + I + 'if (input.buttonIsPressed(Button.A)) {\n' + I + I + 'basic.showNumber(input.temperature())\n' + I + '}\n})' },
        { i: '💡', h: 'Show the light level', t: 'Click the plus (+) on the "if" block. Click it again to get "else". Drag a "show number" into "else". Put "light level" from Input on the 0.',
          pic: [blk('basic', 'forever', [M5_IF])],
          js: 'basic.forever(function () {\n' + I + 'if (input.buttonIsPressed(Button.A)) {\n' + I + I + 'basic.showNumber(input.temperature())\n' + I + '} else {\n' + I + I + 'basic.showNumber(input.lightLevel())\n' + I + '}\n})' },
        { i: '⬇️', h: 'Try it on the board', t: 'Download. Let go of the buttons: you see the light level. Hold A: you see the temperature. Cover the board with your hand. Does the light number get smaller?',
          tip: 'The first light number is 0. After that it shows the real number. 0 is dark. 255 is bright. The temperature is from the chip on the board, so it is close to the room.' }
      ],
      check: ['The real micro:bit shows a light number when I let go of the buttons.', 'The light number goes down when I cover the board.', 'The real micro:bit shows the temperature when I hold A.', 'We swapped Driver and Coach once.'],
      tryit: 'Warm the board with your hands for a moment. Hold A. Did the temperature change?',
      challenge: 'Add the compass. Use "compass heading (°)" for A+B. A message may ask you to tilt the board to fill the lights. Follow it. Which way is the board facing?',
      stuck: ['Read the step again. Is "show number" for temperature inside the "if", and the light one inside "else"?', 'No "else"? Click the plus (+) on the "if" block.', 'Numbers move slowly? That is normal. Longer numbers scroll across.'],
      ans: { note: 'Light level goes from 0 (dark) to 255 (bright). The first light reading is 0. The temperature is read from the board chip, so it is close to the room temperature (it can read a little higher if the board has been working hard).',
        mistakes: ['No "else", so nothing shows when A is not held. Click the plus (+) to add it.', 'Putting both "show number" blocks in the same part.', 'Expecting a big light number on the first reading. The first one is 0.', 'Holding the board with a finger over the lights and wondering why the light number is low. The lights are the light sensor.'] } },
    // ───────────── M6 ─────────────
    { n: 6, title: 'Radio: talk to another micro:bit', icon: '📡',
      need: 'You need TWO micro:bits for this mission. Work with another pair, so each pair has one board. Or use a second board from your club.',
      learn: ['A micro:bit can send a message by radio to another micro:bit.', 'Both boards must use the SAME group number.', 'How to test with two boards.'],
      steps: [
        { i: '🔢', h: 'Pick a group number', t: 'Open Radio. Drag "radio set group" into "on start". Your table picks a number from 0 to 255. Both boards must use the same number. Use 1 if your table has no number.',
          pic: [M6_SETGROUP], js: 'radio.setGroup(1)', tip: 'If you do not set a group, the board uses group 0.' },
        { i: '📤', h: 'Send a message', t: 'Open Input. Drag out "on button A pressed". Open Radio. Put "radio send string" inside. Type hi.',
          pic: [M6_SETGROUP, M6_SEND], js: 'radio.setGroup(1)\n' + btnJS('A', ['radio.sendString("hi")']) },
        { i: '📥', h: 'Get a message', t: 'Open Radio. Drag out "on radio received". Open Basic. Put "show string" inside. Drag "receivedString" onto the "show string" box.',
          pic: [M6_SETGROUP, M6_SEND, M6_GET],
          js: 'radio.setGroup(1)\n' + btnJS('A', ['radio.sendString("hi")']) + '\nradio.onReceivedString(function (receivedString) {\n' + I + 'basic.showString(receivedString)\n})' },
        { i: '🤝', h: 'Two boards', t: 'You need two micro:bits. Work with another pair, or use a second board. Both boards get the SAME program. Download it to your board. The other pair downloads it to theirs. Press A on one board.',
          tip: 'MakeCode says "radio set group" works on the micro:bit, not in the browser. Test radio on real boards.' }
      ],
      check: ['Both boards use the same group number.', 'I pressed A on one board and the other board showed "hi".', 'We swapped Driver and Coach once.'],
      tryit: 'Change the message to something else. Download to both boards. Does the other board show the new message? Use short messages. The longest string is 19 characters.',
      challenge: 'Make Button B send a number with "radio send number". Show it with "on radio received receivedNumber".',
      stuck: ['Read the step again. Do both boards have the SAME group number?', 'Does each board have the program? Download to both boards.', 'Is the other board close by? Try about one metre apart.'],
      ans: { note: 'Needs two boards. Two pairs can each download the same program, or the teacher can bring a second board. A board only listens to one group at a time. Radio strings can be up to 19 characters.',
        mistakes: ['The two boards have different group numbers.', 'Only one board has the program.', 'Two tables use the same group number and hear each other. Give each table its own number.', 'Typing a message longer than 19 characters.', 'Testing radio in the simulator only. Use real boards.'] } },
    // ───────────── M7 ─────────────
    { n: 7, title: 'Reaction game', icon: '⚡',
      learn: ['A variable is a box with a name that remembers a number.', 'The micro:bit has a clock: "running time (ms)".', 'How to build a game with two buttons.'],
      steps: [
        { i: '📦', h: 'Make a variable', t: 'Open Variables. Click Make a Variable. Name it start. Drag "set start to 0" into "on start".',
          pic: [M7_SET], js: 'let start = 0\nstart = 0', tip: 'The variable start will remember the time when the target shows.' },
        { i: '🎯', h: 'Wait, then show the target', t: 'Make "on button A pressed". Put in "clear screen", then "pause (ms)". Put "pick random 1000 to 4000" in the pause. Then "show icon" target. Last, "set start to running time (ms)".',
          pic: [M7_SET, M7_A],
          js: 'let start = 0\nstart = 0\n' + btnJS('A', ['basic.clearScreen()', 'basic.pause(randint(1000, 4000))', 'basic.showIcon(IconNames.Target)', 'start = input.runningTime()']) },
        { i: '⏱️', h: 'Stop the clock', t: 'Make "on button B pressed". Put in an "if start > 0 then". Inside: "show number" with running time (ms) minus start. Then set start to 0.',
          pic: [M7_SET, M7_A, M7_B],
          js: 'let start = 0\nstart = 0\n' + btnJS('A', ['basic.clearScreen()', 'basic.pause(randint(1000, 4000))', 'basic.showIcon(IconNames.Target)', 'start = input.runningTime()']) + '\n' + btnJS('B', ['if (start > 0) {\n' + I + 'basic.showNumber(input.runningTime() - start)\n' + I + 'start = 0\n}']) },
        { i: '🏁', h: 'Play it', t: 'Download. Press A. Wait. When the target shows, press B as fast as you can. Your time in thousandths of a second scrolls across. Take turns. Smaller is faster.' }
      ],
      check: ['Pressing A clears the screen, waits, then shows a target.', 'Pressing B shows my time.', 'Pressing B early does nothing.', 'We swapped Driver and Coach once.'],
      tryit: 'Play five rounds each. Whose best time is the smallest? Write it down.',
      challenge: 'Keep the best time. Make a second variable called best. If your time is less than best, set best to your time.',
      stuck: ['Read the step again. Is "set start to running time (ms)" the LAST block in button A?', 'The time is huge? "set start to 0" must be in "on start".', 'Click Make a Variable to make start. Use the same variable name in every block.'],
      ans: { note: 'The variable start holds the clock time when the target shows. B shows the time since then. start is 0 when no round is running, so an early B press does nothing.',
        mistakes: ['Using two different variables (start and Start) by mistake.', 'Putting "set start to running time" before the pause, so the time is too big.', 'Forgetting "if start > 0", so pressing B early shows a huge number.', 'Leaving the minus out: showing running time (ms) alone.'] } },
    // ───────────── M8 ─────────────
    { n: 8, title: 'Capstone: your own program', icon: '🏆',
      learn: ['How to plan a program before you build it.', 'How to build in small steps and test each one.', 'How to show your work to a club member.'],
      steps: [
        { i: '📝', h: 'Plan it', t: 'Fill in your plan. A good program has a goal, one input, one output and a name.', x: 'plan' },
        { i: '💡', h: 'Pick your ideas', t: 'Use the lists to pick one input and one output. Keep it small. A small program that works is better than a big one that does not.', x: 'ideas' },
        { i: '🧱', h: 'Build it', t: 'Build it in small steps. Add one block. Look at the pretend micro:bit. Add the next block. Save your project with a name.' },
        { i: '🧪', h: 'Test it', t: 'Test on the pretend micro:bit first. Then Download and test on the real board. Test it twice. Change one thing. Test again.' }
      ],
      check: ['My plan has a goal, one input, one output and a name.', 'My program works on the pretend micro:bit.', 'My program works on the real micro:bit.', 'We swapped Driver and Coach once.'],
      tryit: 'Show a club member. Press the button, shake the board or do what your program waits for. Tell them your goal.',
      challenge: 'Add a second input or a second output. Does it still work? Optional: the Share button (top right in MakeCode) makes a link to your project. Use only your project title, not your full name.',
      stuck: ['Look at your plan. Which part does not work yet?', 'Build and test one block at a time.', 'Look back at the mission with the blocks you need.'],
      ans: { note: 'Each pair builds its own program. Check it against the pair\'s plan: a goal, one input, one output and a name. It runs on the real board. The share button is optional: a MakeCode share link can be opened and copied by anyone who has the link.',
        mistakes: ['A plan that is too big. Cut it down to one input and one output.', 'Building everything before testing anything.', 'Forgetting to Download after the last change.', 'Using a V2-only block on a V1 board (the board shows a sad face and a number).'] } }
  ];

  // ── the side screen "When something goes wrong" (also used by the facilitator page) ──
  var TROUBLE = [
    ['It did not download', 'Is the USB cable in at both ends? Some cables only give power and do not carry data. Try another cable. Try another USB port. Then click Download again.'],
    ['A box says "Failed to connect"', 'Click Try Again. Still not working? Click Download as File and use the file way below.'],
    ['I do not see my micro:bit in the pairing list', 'Unplug the USB cable. Plug it in again. Click Pair again. The name in the list is BBC micro:bit CMSIS-DAP or DAPLink CMSIS-DAP. Still not there? Use the file way below.'],
    ['The file way (no pairing)', 'Click the three dots next to Download. Click Download as File. A file ending in .hex goes to your Downloads. Open the Files app. Drag the .hex file onto the drive called MICROBIT. Check on your screen: the drive shows in the Files app when the micro:bit is plugged in.'],
    ['It downloaded but nothing happens', 'Press the reset button on the back of the board. That starts your program again. Did you click Download after your last change? Are your blocks inside the right block?'],
    ['I see a drive called MAINTENANCE, not MICROBIT', 'Unplug the USB cable. Plug it in again. Do not press the reset button while you plug it in.'],
    ['A sad face, then a number', 'The board could not run your program. Write down the number. Press reset. If it says 927, you used a block that only works on a V2 board, and your board is a V1.'],
    ['The pretend micro:bit works, but my board does not', 'The pretend micro:bit is a guide. The real board is the truth. Check that you downloaded your newest program. Radio only works on real boards.'],
    ['The two boards do not talk', 'Both boards need the SAME group number and the same radio program. Download to both boards. Move them close together.'],
    ['My project is gone', 'MakeCode keeps your project in this browser on this Chromebook. On another Chromebook it is not there. Give each project a name so you can find it.']
  ];

  // The three checks for V1 and V2 (official MakeCode micro:bit "micro:bit v2" page)
  var V2_CLUES = [
    'The gold edge has notches (little bumps in the edge at the bottom).',
    'The logo at the top is gold. On a V1 it is not gold.',
    'On the back there is a big black speaker, and a tiny hole near the top right of the lights for the microphone.'
  ];

  // ── the board drawing (inline SVG, labelled) ──
  var FRONT_LEGEND = [
    ['1', 'USB end', 'Plug the USB cable in here. It gives power. It also sends your program.'],
    ['2', 'LED grid', '25 red lights, 5 across and 5 down. Your program draws pictures and words here.'],
    ['3', 'Button A', 'Your program can do something when you press A.'],
    ['4', 'Button B', 'The same for B. A and B together is a third button.'],
    ['5', 'Edge pins', 'The gold edge. The big holes are 0, 1, 2, 3V and GND. 3V gives power. GND is ground.'],
    ['6', 'V2 only: touch logo', 'Touch the gold logo like a button.'],
    ['7', 'V2 only: microphone', 'A tiny hole and a light. The board can hear sounds.']
  ];
  var BACK_LEGEND = [
    ['8', 'Battery connector', 'Plug a battery pack in here. Then the board needs no USB cable.'],
    ['9', 'Reset button', 'Press it to start your program again. On a V2 it is also the power button.'],
    ['10', 'V2 only: speaker', 'The big black square makes sound.']
  ];
  var INSIDE = 'Inside, you cannot see them: an accelerometer (feels shaking and tilting), a compass, a temperature sensor, and a radio. The lights also work as a light sensor.';

  function badge(g, n, x, y) {
    g.appendChild(sv('circle', { cx: x, cy: y, r: 11, fill: '#ffe58a', stroke: '#8a6a00', 'stroke-width': 1.5 }));
    g.appendChild(sv('text', { x: x, y: y + 4.5, 'text-anchor': 'middle', 'font-size': n.length > 1 ? 11 : 13, 'font-weight': 700, fill: '#2a2000' }, n));
  }
  function boardSvg(side) {
    var svg = sv('svg', { viewBox: '0 0 300 ' + (side === 'front' ? 276 : 250), role: 'img', class: 'board-svg', focusable: 'false' });
    svg.setAttribute('aria-label', side === 'front' ? 'Front of the micro:bit with numbers 1 to 7' : 'Back of the micro:bit with numbers 8 to 10');
    svg.appendChild(sv('title', {}, side === 'front' ? 'The front of the micro:bit' : 'The back of the micro:bit'));
    var g = sv('g', {});
    svg.appendChild(g);
    // the board and its gold edge
    g.appendChild(sv('rect', { x: 20, y: 26, width: 260, height: 238, rx: 14, fill: '#1d2b4a', stroke: '#0e1630', 'stroke-width': 2 }));
    g.appendChild(sv('rect', { x: 20, y: 234, width: 260, height: 30, rx: 8, fill: '#d9b44a' }));
    [['0', 52], ['1', 101], ['2', 150], ['3V', 199], ['GND', 248]].forEach(function (p) {
      g.appendChild(sv('circle', { cx: p[1], cy: 249, r: 12, fill: '#1d2b4a', stroke: '#fff3c4', 'stroke-width': 2 }));
      if (side === 'front') g.appendChild(sv('text', { x: p[1], y: 253, 'text-anchor': 'middle', 'font-size': p[0].length > 2 ? 9 : 11, 'font-weight': 700, fill: '#fff3c4' }, p[0]));
    });
    // the USB socket at the top
    g.appendChild(sv('rect', { x: 118, y: 6, width: 64, height: 26, rx: 5, fill: '#c9ced9', stroke: '#6a7188', 'stroke-width': 2 }));
    if (side === 'front') {
      for (var r = 0; r < 5; r++) for (var c = 0; c < 5; c++) {
        var heart = ['01010', '11111', '11111', '01110', '00100'][r].charAt(c) === '1';
        g.appendChild(sv('circle', { cx: 100 + c * 25, cy: 94 + r * 25, r: 8, fill: heart ? '#ff3d3d' : '#4a2a38' }));
      }
      g.appendChild(sv('circle', { cx: 56, cy: 160, r: 17, fill: '#e9ecf5', stroke: '#0e1630', 'stroke-width': 2 }));
      g.appendChild(sv('text', { x: 56, y: 166, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, fill: '#1d2b4a' }, 'A'));
      g.appendChild(sv('circle', { cx: 244, cy: 160, r: 17, fill: '#e9ecf5', stroke: '#0e1630', 'stroke-width': 2 }));
      g.appendChild(sv('text', { x: 244, y: 166, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, fill: '#1d2b4a' }, 'B'));
      g.appendChild(sv('rect', { x: 126, y: 40, width: 48, height: 22, rx: 11, fill: 'none', stroke: '#d9b44a', 'stroke-width': 4, 'stroke-dasharray': '1 0' }));
      g.appendChild(sv('circle', { cx: 232, cy: 56, r: 4, fill: '#ff9ad5' }));
      badge(g, '1', 198, 14); badge(g, '2', 78, 70); badge(g, '3', 56, 192); badge(g, '4', 244, 192); badge(g, '5', 150, 222 - 2);
      badge(g, '6', 100, 51); badge(g, '7', 254, 44);
    } else {
      g.appendChild(sv('circle', { cx: 196, cy: 66, r: 15, fill: '#e9ecf5', stroke: '#0e1630', 'stroke-width': 2 }));
      g.appendChild(sv('rect', { x: 236, y: 52, width: 34, height: 28, rx: 3, fill: '#f6f4ea', stroke: '#6a7188', 'stroke-width': 2 }));
      g.appendChild(sv('rect', { x: 128, y: 128, width: 44, height: 44, rx: 4, fill: '#111', stroke: '#7a7a8a', 'stroke-width': 2, transform: 'rotate(45 150 150)', 'stroke-dasharray': '5 3' }));
      g.appendChild(sv('text', { x: 150, y: 198, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#fff' }, 'micro:bit'));
      badge(g, '8', 253, 100); badge(g, '9', 196, 100); badge(g, '10', 150, 112);
    }
    return svg;
  }
  function legend(rows) {
    var ul = el('ul', 'board-legend');
    rows.forEach(function (r) {
      var li = el('li'); li.setAttribute('data-n', r[0]);
      li.appendChild(el('span', 'bn', r[0]));
      var s = el('span', 'bt'); s.appendChild(el('b', null, r[1])); s.appendChild(document.createTextNode(' ' + r[2]));
      li.appendChild(s); ul.appendChild(li);
    });
    return ul;
  }
  function boardFigure(side) {
    var f = el('figure', 'board-fig'); f.setAttribute('data-side', side);
    var box = el('div', 'board-box'); box.appendChild(boardSvg(side)); f.appendChild(box);
    f.appendChild(el('figcaption', null, side === 'front' ? 'Front' : 'Back'));
    f.appendChild(legend(side === 'front' ? FRONT_LEGEND : BACK_LEGEND));
    return f;
  }

  // ── helpers the pages use ──
  function ids(M) {
    var out = ['m' + M.n];
    M.steps.forEach(function (s, k) { out.push('m' + M.n + '-s' + (k + 1)); });
    out.push('m' + M.n + '-check', 'm' + M.n + '-try');
    return out;
  }
  function screenIds() {
    var out = ['mb-welcome', 'mb-missions'];
    MISSIONS.forEach(function (M) { out = out.concat(ids(M)); });
    out.push('trouble', 'mb-done');
    return out;
  }
  function finalOf(M, key) {
    var v = null;
    M.steps.forEach(function (s) { if (s[key]) v = s[key]; });
    return v;
  }
  function finalPic(M) { return finalOf(M, 'pic'); }
  function finalJs(M) { return finalOf(M, 'js'); }

  // progress (the same saved data the tutorial player keeps; see techclub-tutorial.js)
  function isDone(st, n) { return !!st.done['m' + n] && (n === 0 || isDone(st, n - 1)); }

  window.MB = {
    MISSIONS: MISSIONS, TROUBLE: TROUBLE, V2_CLUES: V2_CLUES, FRONT_LEGEND: FRONT_LEGEND, BACK_LEGEND: BACK_LEGEND, INSIDE: INSIDE,
    blk: blk, renderBlock: renderBlock, renderStack: renderStack, renderBlocks: renderBlocks, renderMenu: renderMenu, renderJs: renderJs,
    stackText: stackText, boardFigure: boardFigure, legend: legend, ids: ids, screenIds: screenIds, finalPic: finalPic, finalJs: finalJs,
    isDone: isDone, total: MISSIONS.length, uid: 'anon'
  };
})();
