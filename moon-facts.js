// Moon Mission: the question bank (data only). The game picks fact crates by id from each level's `crates` list
// (moon-levels.js), so a level can use any of these. Written for 6th graders, plain short words.
//
// One entry:
//   id       a short unique word-string, e.g. 'moon-gravity'
//   topic    one of MOON_TOPICS below (the tag on the card)
//   level    (optional) the level it was written for
//   fact     1 to 3 short sentences
//   q        the question
//   options  exactly 3 answers
//   answer   the index (0, 1 or 2) of the right option
//   why      one sentence: why that answer is right (shown after a wrong answer)
(function (root) {
  'use strict';
  root.MOON_TOPICS = ['Forces', 'Thrust', 'Drag', 'Friction', 'Mass', 'Balance', 'Rocket', 'Moon'];
  root.MOON_FACTS = [
    {
      id: 'moon-gravity', topic: 'Moon', level: 1,
      fact: 'The Moon pulls things down about 6 times less than Earth does. That is why astronauts can bounce so high there.',
      q: 'Why can astronauts jump so high on the Moon?',
      options: ['The Moon pulls them down less', 'The Moon is very hot', 'The Moon has strong wind'],
      answer: 0,
      why: 'The Moon is smaller than Earth, so its gravity is weaker.'
    },
    {
      id: 'moon-air', topic: 'Moon', level: 1,
      fact: 'The Moon has almost no air. There is no wind there, and no sound travels.',
      q: 'Why do astronauts carry oxygen tanks on the Moon?',
      options: ['The Moon is too sunny', 'There is no air to breathe', 'The Moon is too heavy'],
      answer: 1,
      why: 'The Moon has almost no air, so astronauts bring their own.'
    },
    {
      id: 'moon-sail-wind', topic: 'Thrust', level: 1,
      fact: 'A Sail Car gets its push (thrust) from the wind. The Moon has no air, so it has no wind.',
      q: 'Could a Sail Car go by wind power on the Moon?',
      options: ['Yes, the Moon has strong wind', 'Yes, but only at night', 'No, there is no wind to push the sail'],
      answer: 2,
      why: 'No air means no wind, so the sail has nothing to push on.'
    },
    {
      id: 'moon-rocket-space', topic: 'Rocket', level: 1,
      fact: 'A rocket does not need air to move. Its engine shoots hot gas out the back, and the rocket is pushed the other way.',
      q: 'Can a rocket engine work in space, where there is no air?',
      options: ['Yes, it makes its own push', 'No, it needs air', 'Only when it is sunny'],
      answer: 0,
      why: 'The gas pushed out the back gives the rocket thrust, with or without air.'
    },
    {
      id: 'moon-mass', topic: 'Mass', level: 1,
      fact: 'Your mass is how much stuff you are made of. It stays the same on the Moon. Your weight is smaller there, because gravity is weaker.',
      q: 'You fly to the Moon. What stays the same?',
      options: ['Your weight', 'Your mass', 'How hard gravity pulls'],
      answer: 1,
      why: 'You are made of the same amount of stuff, so your mass does not change.'
    },
    {
      id: 'moon-friction', topic: 'Friction', level: 1,
      fact: 'Friction is a force that slows things that slide or roll on a surface. Moon rover wheels use friction with the dust to grip and turn.',
      q: 'What helps a Moon rover grip the ground?',
      options: ['Magnets', 'Wind', 'Friction'],
      answer: 2,
      why: 'Friction between the wheels and the ground stops them from just slipping.'
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
