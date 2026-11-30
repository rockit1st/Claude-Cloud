// Moon Mission: the question bank (data only). Each fact crate in moon-levels.js holds a short list of these ids and gives the first one the
// student has not found yet, so playing a level again shows new facts. Written for 6th graders: plain short words, one idea each.
//
// One entry:
//   id       a short unique word-string, e.g. 'moon-gravity'
//   topic    one of MOON_TOPICS below (the tag on the card, and the counters in the Mission Log)
//   fact     1 to 3 short sentences. It is shown BEFORE the question, so a student can learn it and then answer.
//   q        the question (one tap, never a trick, never a calculation)
//   options  exactly 3 answers
//   answer   the index (0, 1 or 2) of the right option
//   why      one sentence: why that answer is right (shown after a wrong answer)
// Only well-known facts, and ideas the Sail Car lessons and the Rocket pages teach. Do not add a precise number you can not check.
(function (root) {
  'use strict';
  root.MOON_TOPICS = ['Forces', 'Thrust', 'Drag', 'Friction', 'Mass', 'Balance', 'Rocket', 'Moon'];
  root.MOON_FACTS = [
    // ───────── Moon ─────────
    {
      id: 'moon-gravity', topic: 'Moon',
      fact: 'The Moon pulls things down about 6 times less than Earth does. That is why astronauts can bounce so high there.',
      q: 'Why can astronauts jump so high on the Moon?',
      options: ['The Moon pulls them down less', 'The Moon is very hot', 'The Moon has strong wind'],
      answer: 0,
      why: 'The Moon is smaller than Earth, so its gravity is weaker.'
    },
    {
      id: 'moon-air', topic: 'Moon',
      fact: 'The Moon has almost no air. There is no wind there, and no sound travels.',
      q: 'Why do astronauts carry oxygen tanks on the Moon?',
      options: ['The Moon is too sunny', 'There is no air to breathe', 'The Moon is too heavy'],
      answer: 1,
      why: 'The Moon has almost no air, so astronauts bring their own.'
    },
    {
      id: 'moon-sixth', topic: 'Moon',
      fact: 'Gravity on Earth is 9.81. Gravity on the Moon is 1.62. That is about one sixth as strong.',
      q: 'Compared with Earth, how strong is gravity on the Moon?',
      options: ['About the same', 'About six times stronger', 'About one sixth as strong'],
      answer: 2,
      why: '1.62 is about one sixth of 9.81.'
    },
    {
      id: 'moon-day', topic: 'Moon',
      fact: 'The Moon turns slowly. One day and night on the Moon take about one month on Earth.',
      q: 'About how long is one day and night on the Moon?',
      options: ['About one hour', 'About one week', 'About one month'],
      answer: 2,
      why: 'The Moon turns so slowly that daytime alone lasts about two weeks.'
    },
    {
      id: 'moon-fall', topic: 'Moon',
      fact: 'Gravity is weaker on the Moon, so things speed up more slowly as they fall. A dropped rock floats down.',
      q: 'Where does a dropped rock fall more slowly?',
      options: ['On Earth', 'On the Moon', 'It is the same'],
      answer: 1,
      why: 'Weaker gravity speeds a falling rock up more slowly.'
    },
    // ───────── Forces ─────────
    {
      id: 'forces-push-pull', topic: 'Forces',
      fact: 'A force is a push or a pull. A force can start something moving, stop it, or turn it.',
      q: 'Which one is a force?',
      options: ['A shadow', 'A color', 'A push'],
      answer: 2,
      why: 'Every push and every pull is a force.'
    },
    {
      id: 'forces-gravity', topic: 'Forces',
      fact: 'Gravity is a force that pulls things toward the ground. It pulls on you all the time.',
      q: 'Which force pulls you toward the ground?',
      options: ['Friction', 'Gravity', 'Wind'],
      answer: 1,
      why: 'Gravity is the pull that holds us on the ground.'
    },
    {
      id: 'forces-inertia', topic: 'Forces',
      fact: 'A moving thing keeps moving the same way until a force changes it. This is called inertia.',
      q: 'A moving thing has no force on it. What does it do?',
      options: ['It keeps moving the same way', 'It stops at once', 'It turns around'],
      answer: 0,
      why: 'Without a force to change it, its motion stays the same.'
    },
    {
      id: 'forces-balanced', topic: 'Forces',
      fact: 'Two forces are balanced when they push opposite ways with the same size. Balanced forces do not change the motion.',
      q: 'Two equal pushes from opposite sides. What happens to the motion?',
      options: ['It speeds up', 'It stays the same', 'It turns around'],
      answer: 1,
      why: 'Equal forces cancel each other out.'
    },
    {
      id: 'forces-unbalanced', topic: 'Forces',
      fact: 'When one force is bigger than the other, the forces are unbalanced. Unbalanced forces change the motion.',
      q: 'The wind pushes a Sail Car and nothing pushes back as hard. What happens?',
      options: ['It stays still', 'It starts to move', 'It gets heavier'],
      answer: 1,
      why: 'The push is bigger, so the forces are unbalanced and the car moves.'
    },
    {
      id: 'forces-gravity-three', topic: 'Forces',
      fact: 'Earth pulls the hardest. Mars pulls less. The Moon pulls the least of the three.',
      q: 'Which one has the strongest gravity?',
      options: ['The Moon', 'Mars', 'Earth'],
      answer: 2,
      why: 'Earth is 9.81, Mars is 3.71 and the Moon is 1.62.'
    },
    // ───────── Thrust ─────────
    {
      id: 'moon-sail-wind', topic: 'Thrust',
      fact: 'A Sail Car gets its push (thrust) from the wind. The Moon has no air, so it has no wind.',
      q: 'Could a Sail Car go by wind power on the Moon?',
      options: ['Yes, the Moon has strong wind', 'Yes, but only at night', 'No, there is no wind to push the sail'],
      answer: 2,
      why: 'No air means no wind, so the sail has nothing to push on.'
    },
    {
      id: 'thrust-def', topic: 'Thrust',
      fact: 'Thrust is a push that moves something forward. A Sail Car gets thrust from the wind. A rocket gets thrust from its engine.',
      q: 'What is thrust?',
      options: ['The air pushing back', 'A pull from the ground', 'A push that moves it forward'],
      answer: 2,
      why: 'Thrust is the forward push.'
    },
    {
      id: 'thrust-sail-size', topic: 'Thrust',
      fact: 'A bigger sail catches more wind. More wind on the sail means more push.',
      q: 'Which sail gets more push from the fan?',
      options: ['A small sail', 'A big sail', 'They get the same push'],
      answer: 1,
      why: 'A bigger sail catches more moving air.'
    },
    {
      id: 'thrust-beats-weight', topic: 'Thrust',
      fact: 'To lift off, a rocket needs thrust that is bigger than its weight. It is like wind on your Sail Car: the push has to win.',
      q: 'What must be true for a rocket to lift off?',
      options: ['Thrust is bigger than weight', 'Weight is bigger than thrust', 'There is no thrust'],
      answer: 0,
      why: 'If thrust is not bigger than weight, the rocket stays on the pad.'
    },
    {
      id: 'thrust-heavier', topic: 'Thrust',
      fact: 'A heavier rocket needs more thrust to lift off. Every cargo crate adds weight.',
      q: 'You put more cargo in a rocket. What does it need?',
      options: ['Less thrust', 'More thrust', 'No thrust'],
      answer: 1,
      why: 'More weight needs a bigger push up.'
    },
    {
      id: 'thrust-newton3', topic: 'Thrust',
      fact: 'A rocket shoots hot gas out of the back, and the gas pushes the rocket the other way. Every push has an equal push back. This is Newton\'s third law.',
      q: 'Gas shoots out of the back of a rocket. Which way does the rocket go?',
      options: ['The other way, forward', 'The same way as the gas', 'It does not move'],
      answer: 0,
      why: 'The gas goes back, so the rocket is pushed forward.'
    },
    // ───────── Drag ─────────
    {
      id: 'drag-def', topic: 'Drag',
      fact: 'Drag is the air pushing back on something that moves through it. Drag slows things down.',
      q: 'What does drag do to a moving car?',
      options: ['It makes it heavier', 'It speeds it up', 'It slows it down'],
      answer: 2,
      why: 'Drag pushes against the way the car moves.'
    },
    {
      id: 'drag-speed', topic: 'Drag',
      fact: 'The faster something moves through air, the more drag it feels.',
      q: 'A car goes faster through still air. What happens to drag?',
      options: ['It gets bigger', 'It stays the same', 'It goes away'],
      answer: 0,
      why: 'Faster means more air to push through every second.'
    },
    {
      id: 'drag-shape', topic: 'Drag',
      fact: 'A flat box front has a lot of drag. A smooth, pointed front slides through air. That is why a rocket has a nose cone.',
      q: 'Which front has the least drag?',
      options: ['A flat box front', 'A smooth pointed front', 'They are all the same'],
      answer: 1,
      why: 'A pointed shape lets the air slide past.'
    },
    {
      id: 'drag-space', topic: 'Drag',
      fact: 'Drag comes from air. In space there is almost no air, so almost no drag. Your Sail Car has drag in the hallway, but a ship in space does not.',
      q: 'Why is there almost no drag in space?',
      options: ['There is almost no air to push back', 'Space is too bright', 'Space is too cold'],
      answer: 0,
      why: 'Drag needs air, and space has almost none.'
    },
    {
      id: 'drag-hammer', topic: 'Drag',
      fact: 'On Earth, air drag makes a feather fall slowly. An astronaut dropped a hammer and a feather on the Moon. There is no air there.',
      q: 'On the Moon, a hammer and a feather are dropped together. What happens?',
      options: ['The hammer lands first', 'They land at the same time', 'The feather floats away'],
      answer: 1,
      why: 'With no air, there is no drag, so they fall together.'
    },
    // ───────── Friction ─────────
    {
      id: 'friction-def', topic: 'Friction',
      fact: 'Friction is a force that slows things that rub together. It pushes against the way something slides.',
      q: 'What does friction do?',
      options: ['It makes things glow', 'It makes things float', 'It slows sliding things'],
      answer: 2,
      why: 'Friction works against sliding.'
    },
    {
      id: 'friction-rough-smooth', topic: 'Friction',
      fact: 'Rough surfaces have more friction than smooth ones. Rough ground grips your shoes. Smooth ice does not.',
      q: 'Which one has the LEAST friction?',
      options: ['Rough sandpaper', 'A rubber mat', 'Smooth ice'],
      answer: 2,
      why: 'Smooth ice lets things slide.'
    },
    {
      id: 'friction-slick', topic: 'Friction',
      fact: 'Less friction means more sliding. On a dust slick there is very little friction. You speed up slowly and you slide when you stop.',
      q: 'You run onto a slick with very little friction. What happens when you stop pushing?',
      options: ['You slide a long way', 'You stop right away', 'You float up'],
      answer: 0,
      why: 'With little friction, nothing slows you down.'
    },
    {
      id: 'friction-wheels', topic: 'Friction',
      fact: 'In the Sail Car lab, wheels that rub hard add friction. Wheels that spin freely have less friction.',
      q: 'Which wheels let a Sail Car roll the farthest?',
      options: ['Wheels that rub hard', 'Wheels that are jammed', 'Wheels that spin freely'],
      answer: 2,
      why: 'Less friction means less slowing down.'
    },
    {
      id: 'moon-friction', topic: 'Friction',
      fact: 'Friction is a force that slows things that slide or roll on a surface. Moon rover wheels use friction with the ground to grip and turn.',
      q: 'What helps a Moon rover grip the ground?',
      options: ['Magnets', 'Wind', 'Friction'],
      answer: 2,
      why: 'Friction between the wheels and the ground stops them from just slipping.'
    },
    // ───────── Mass ─────────
    {
      id: 'moon-mass', topic: 'Mass',
      fact: 'Your mass is how much stuff you are made of. It stays the same on the Moon. Your weight is smaller there, because gravity is weaker.',
      q: 'You fly to the Moon. What stays the same?',
      options: ['Your weight', 'Your mass', 'How hard gravity pulls'],
      answer: 1,
      why: 'You are made of the same amount of stuff, so your mass does not change.'
    },
    {
      id: 'mass-def', topic: 'Mass',
      fact: 'Mass is how much stuff a thing is made of. A big rock has more mass than a leaf.',
      q: 'Which has more mass?',
      options: ['A leaf', 'They are the same', 'A big rock'],
      answer: 2,
      why: 'The rock has more stuff in it.'
    },
    {
      id: 'mass-push', topic: 'Mass',
      fact: 'The same push speeds up a light thing more than a heavy thing. More mass means slower speeding up.',
      q: 'You give a heavy case and an empty box the same push. Which one speeds up more?',
      options: ['The heavy case', 'The empty box', 'They speed up the same'],
      answer: 1,
      why: 'The box has less mass, so the same push moves it more.'
    },
    {
      id: 'mass-carry', topic: 'Mass',
      fact: 'When you carry a heavy case, you and the case together have more mass. It is harder to speed up, and your jump is not as high.',
      q: 'Why do you jump lower when you carry the sample case?',
      options: ['There is more mass to lift', 'The Moon pulls less', 'The friction is gone'],
      answer: 0,
      why: 'The same push has to lift more mass.'
    },
    {
      id: 'mass-weight-diff', topic: 'Mass',
      fact: 'Mass and weight are not the same. Mass is how much stuff you are made of. Weight is how hard gravity pulls on you.',
      q: 'You go to the Moon. Which one changes?',
      options: ['Your mass', 'Your weight', 'Neither one'],
      answer: 1,
      why: 'Gravity is weaker on the Moon, so you weigh less, but you are still made of the same stuff.'
    },
    {
      id: 'mass-rocket', topic: 'Mass',
      fact: 'A rocket full of cargo has more mass than an empty one. It is harder to speed up.',
      q: 'Which rocket is harder to speed up?',
      options: ['The empty one', 'The one full of cargo', 'They are the same'],
      answer: 1,
      why: 'More cargo means more mass.'
    },
    // ───────── Balance ─────────
    {
      id: 'balance-point', topic: 'Balance',
      fact: 'The balance point is the spot where a thing rests level. There is the same weight on each side of it. It is also called the center of gravity.',
      q: 'What is the balance point?',
      options: ['The hottest spot', 'The fastest spot', 'The spot where it rests level'],
      answer: 2,
      why: 'At the balance point the weight is the same on both sides.'
    },
    {
      id: 'balance-seesaw', topic: 'Balance',
      fact: 'On a seesaw, standing near one end tips that end down. Standing in the middle keeps it level.',
      q: 'Where do you stand to keep a seesaw level?',
      options: ['At the end', 'In the middle', 'Anywhere is the same'],
      answer: 1,
      why: 'The middle is the balance point.'
    },
    {
      id: 'balance-lander', topic: 'Balance',
      fact: 'A tall, narrow lander can tip over on a slope. A low, wide lander is steadier.',
      q: 'Which lander is steadier on a slope?',
      options: ['A tall narrow one', 'A low wide one', 'They are the same'],
      answer: 1,
      why: 'A wide base and low weight make it harder to tip.'
    },
    {
      id: 'balance-nose', topic: 'Balance',
      fact: 'In Rocket Lab you can add nose weight. Weight in the nose moves the balance point forward, and that helps the rocket fly straight.',
      q: 'Where does extra weight help a water rocket fly straight?',
      options: ['In the nose', 'At the back', 'Nowhere'],
      answer: 0,
      why: 'A heavy nose keeps the front going first.'
    },
    {
      id: 'balance-book', topic: 'Balance',
      fact: 'A book resting on a table does not move. Gravity pulls it down. The table pushes it up with the same size push.',
      q: 'A book rests on a table. What are the forces on it?',
      options: ['Balanced', 'Unbalanced', 'There are none'],
      answer: 0,
      why: 'Down and up are the same size, so the book stays still.'
    },
    // ───────── Rocket ─────────
    {
      id: 'moon-rocket-space', topic: 'Rocket',
      fact: 'A rocket does not need air to move. Its engine shoots hot gas out the back, and the rocket is pushed the other way.',
      q: 'Can a rocket engine work in space, where there is no air?',
      options: ['Yes, it makes its own push', 'No, it needs air', 'Only when it is sunny'],
      answer: 0,
      why: 'The gas pushed out the back gives the rocket thrust, with or without air.'
    },
    {
      id: 'rocket-nose', topic: 'Rocket',
      fact: 'The nose cone is the pointed top of a rocket. It cuts through the air with less drag.',
      q: 'Why does a rocket have a nose cone?',
      options: ['To make a sound', 'To hold the fuel', 'To cut through the air'],
      answer: 2,
      why: 'A pointed top makes less drag.'
    },
    {
      id: 'rocket-fins', topic: 'Rocket',
      fact: 'Fins are on the back of a water bottle rocket. They keep it steady so it flies straight.',
      q: 'Which part keeps a water rocket flying straight?',
      options: ['The label', 'The cap', 'The fins'],
      answer: 2,
      why: 'Fins keep the rocket from tumbling.'
    },
    {
      id: 'rocket-propellant', topic: 'Rocket',
      fact: 'A water bottle rocket has air pressure and water inside. When the water shoots out the bottom, the rocket shoots up.',
      q: 'What shoots out of the bottom of a water bottle rocket?',
      options: ['Light', 'Sand', 'Water'],
      answer: 2,
      why: 'The water goes down, so the rocket goes up.'
    },
    {
      id: 'rocket-motor', topic: 'Rocket',
      fact: 'A real rocket has a motor (an engine). The motor burns fuel to make thrust.',
      q: 'Which part of a real rocket makes the thrust?',
      options: ['The nose cone', 'The motor', 'The fins'],
      answer: 1,
      why: 'The motor is the engine of the rocket.'
    },
    {
      id: 'rocket-inclinometer', topic: 'Rocket',
      fact: 'An inclinometer measures an angle. You use it to measure the angle up to your rocket at its highest point. The string hangs straight down because of gravity.',
      q: 'What does an inclinometer measure?',
      options: ['An angle', 'A weight', 'How hot it is'],
      answer: 0,
      why: 'It measures the angle up to the rocket.'
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
