// Coding Basics — Module 2: sprites and events (goes with CodeAI Express lessons 4, 5, 8 and 9)
(function () {
  'use strict';
  const C = CodeUI, Q = C.q;
  SailLab.register({
    id: 'events', num: 2, title: 'Events and Sprites', icon: '⚡', minutes: 10, closed: window.CODE_LOCKED === true,
    blurb: 'Make things happen when someone taps or presses a key.',
    steps: [
      { title: 'Meet the sprite', job: 'Learn the 3 words. You will see them in CodeAI.',
        html: '<p>Games are full of characters and things that move. Coders call each one a <strong>sprite</strong>.</p>',
        render: function (el) {
          MfgUI.terms(el, [
            { icon: '🐢', word: 'Sprite', meaning: 'A character or thing on the screen that code can control.', example: 'a fish, a ball, a hero' },
            { icon: '⚡', word: 'Event', meaning: 'Something that happens and tells the program to do something.', example: 'a tap, a key press' },
            { icon: '🎬', word: 'Action', meaning: 'What the program does when the event happens.', example: 'jump, move, change size' }]);
        } },
      { title: 'Connect events to actions', challenge: 'Give each event an action. Then test all 3.', todo: ['Pick an action for each event.', 'Press all 3 buttons.', 'Watch what the turtle does.'],
        html: '<p>The program <strong>waits</strong>. When an event happens, its action runs.</p>',
        render: function (el, api) {
          C.events(el, api, { events: [{ id: 'a', name: 'the green button is pressed', button: '🟢 Green button' }, { id: 'b', name: 'the turtle is tapped', button: '🐢 Tap the turtle' }, { id: 'c', name: 'the space key is pressed', button: '⌨️ Space key' }],
            doneText: 'You connected 3 events to 3 actions!' });
        } },
      { title: 'Event or action?', challenge: 'Sort all 8 cards.', todo: ['Tap a card.', 'Tap EVENT or ACTION.'],
        html: '<p>Ask yourself: is this the thing that <strong>starts</strong> it, or the thing that <strong>happens next</strong>?</p>',
        render: function (el, api) {
          MfgUI.sort(el, api, { bins: [{ id: 'e', label: 'Event', icon: '⚡', sub: 'it starts something' }, { id: 'a', label: 'Action', icon: '🎬', sub: 'it happens next' }], cards: [
            { text: 'You press the space key', icon: '⌨️', bin: 'e', why: 'A key press starts something. It is an event.' },
            { text: 'The hero jumps', icon: '🦸', bin: 'a', why: 'The jump is what the program does. It is an action.' },
            { text: 'You tap the fish', icon: '🐟', bin: 'e', why: 'A tap starts something. It is an event.' },
            { text: 'The fish swims away', icon: '💨', bin: 'a', why: 'Swimming away is what the program does. It is an action.' },
            { text: 'The ball touches the wall', icon: '🏐', bin: 'e', why: 'Two things touching can start something. It is an event.' },
            { text: 'The ball bounces back', icon: '↩️', bin: 'a', why: 'Bouncing is what the program does. It is an action.' },
            { text: 'You click Start', icon: '▶️', bin: 'e', why: 'A click starts something. It is an event.' },
            { text: 'Music begins to play', icon: '🎵', bin: 'a', why: 'Playing music is what the program does. It is an action.' }], doneText: 'All 8 sorted!' });
        } },
      { title: 'Events are everywhere', job: 'Think of an event you used today.',
        html: '<p>You use events all day long:</p><ul><li>You press a doorbell. It rings.</li><li>You tap an app. It opens.</li><li>You walk up to a store. The doors open.</li></ul><p>One event can also run <strong>more than one</strong> action. Tap a button, and a game can play a sound, add a point and show a star.</p>' }
    ],
    quiz: [
      Q(0, 'What is a sprite?', 'A thing on the screen that code controls', ['A mistake in the code', 'A very fast computer', 'The end of a game'], 'A sprite is a character or thing on the screen that your code can control.', 'The turtle is one.'),
      Q(0, 'What is an event?', 'Something that tells the program to do something', ['A list of every block', 'A picture that never moves', 'The name of the coder'], 'An event, like a tap or a key press, tells the program to run an action.', 'Look for the ⚡ card.'),
      Q(0, 'Which one is a sprite in a fish game?', 'The fish', ['The space key', 'The mouse click', 'The keyboard'], 'The fish is on the screen and code controls it, so it is a sprite.', 'Which one is a character on the screen?'),
      Q(1, 'What does a program do before an event happens?', 'It waits', ['It turns off', 'It runs every action', 'It deletes the sprite'], 'The program waits for the event. Then it runs the action.', 'What did the turtle do before you pressed a button?'),
      Q(1, 'The code says “when space is pressed, turtle grows.” You press space. What happens?', 'The turtle gets bigger', ['The turtle moves right', 'Nothing at all', 'The game ends'], 'Pressing space is the event. Growing is its action.', 'Read the code again. What comes after “when”?'),
      Q(1, 'An event has no action. What happens when you press its button?', 'Nothing', ['The screen turns off', 'A random action runs', 'Every sprite moves'], 'With no action, the program has nothing to do.', 'What did the page say when an event had no action yet?'),
      Q(2, 'Which one is an event?', 'You tap the screen', ['The hero jumps', 'The score goes up', 'A song plays'], 'The tap starts something, so it is the event. The others are actions.', 'Which one starts things?'),
      Q(2, 'Which one is an action?', 'The cat says “meow”', ['You press a key', 'You click the mouse', 'You tap the cat'], 'Saying “meow” is what the program does after the event.', 'Which one does the program do?'),
      Q(2, '“When the ball touches the wall, it bounces.” What is the event?', 'The ball touches the wall', ['The ball bounces', 'The ball is round', 'The wall is tall'], 'Touching the wall starts it. Bouncing is the action.', 'Look at the words right after “when.”'),
      Q(3, 'Can one event run more than one action?', 'Yes, like a sound and a point', ['No, only one ever', 'Only on a phone', 'Only when there is a bug'], 'One event can run many actions.', 'Read the last part of the lesson.')
    ]
  });
})();
