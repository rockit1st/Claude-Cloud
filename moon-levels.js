// Moon Mission: the levels (data only). The engine (moon-game.js) reads them in order; level N+1 opens when level N is finished.
//
// A level:
//   id      short unique word, used to save personal bests
//   name    shown on the level list and the HUD
//   blurb   one short line for the level list
//   body    'moon' | 'earth' | 'mars': which gravity to use (MoonGame.GRAVITY_MS2). Level 1 is the Moon.
//   map     rows of text, every row the same length. One character per 32 px tile:
//             .  air              #  solid ground / rock        -  one-way platform (jump up through it, stand on top)
//             ^  hazard crystals  S  spring                      C  checkpoint flag
//             ?  fact crate (bump it from below)                 P  where the player starts (exactly one)
//             G  the lander, the goal (exactly one)              *  moon rock (points)       o  oxygen canister
//             b  dust bot (crawls, can be stomped)               d  dust devil (hovers, cannot be stomped)
//             The bottom of the map is open: a pit (crater) is just a gap in the ground.
//   crates  question ids (moon-facts.js), one per '?' in the map, matched in order from left to right (then top to bottom)
//   movers  (optional) moving platforms: { x, y, w, axis: 'x'|'y', range, speed }  x, y, w and range are in tiles
//   range   (optional on the map's enemies: see ENEMY_RANGE in moon-game.js)
(function (root) {
  'use strict';
  root.MOON_LEVELS = [
    {
      id: 'l1', name: 'Landing Site', body: 'moon',
      blurb: 'Learn to jump on the Moon.',
      map: [
        '..............................................................',
        '..............................................................',
        '...............................?..............................',
        '..............................................................',
        '..............................****............................',
        '.............................------...................?.......',
        '...........**.....***...?...................**....**..........',
        '..........*..*...*...*.....................*..*..*..*.........',
        '.........*....*...........................*....*.......o.**.G.',
        '...P..***..........b.......S........Co..b.........^^....######',
        '###########...#############################....###############',
        '###########...#############################....###############',
        '###########...#############################....###############'
      ],
      crates: ['moon-gravity', 'moon-air', 'moon-sail-wind']
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
