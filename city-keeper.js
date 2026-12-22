// The Lost City bonus fight: the Star Vault and the Keeper (the boss). Opens after the Lost City is finished.
// Ideas from a student's design: find 3 stars, they merge into the Star Sword, it opens the gate; the boss has 10 legs, claw
// arms, a big square head with a smile, and says "hehe ez" when it hits you. You have 100 health (the energy bar), the boss
// has 1000, its attacks do 15, a sword swing does 10.
// Our part: its armor only breaks with the right manufacturing tool, round by round: separating (drill off cracked armor),
// combining (weld cut cables), conditioning (melt the ice on its arms), forming (bend its dented hatch). A question after
// each round. Then its core is open, and the Star Sword finishes it. moon-game.js runs it (level.boss: makeKeeper,
// updateKeeper, swingSword; the stars 'Y'); moon-render.js draws it (drawKeeper).
//
// The map: 39 squares wide, 12 tall, the floor is row 11. The Star Vault (x 0-20): star 1 in a box of cracked rock (Drill),
// star 2 at the end of a broken bridge over an open pit (Welder; fall in and you go back to the charging pad), star 3 behind ice on a high ledge (Jump Jets, Heat Beam).
// The gate (x 21, 'D') opens when you hold all 3. The Keeper's Hall (x 22-37, one screen): a walkway over its head (row 6), a ledge each
// side (row 8) with a low step under it (row 10). No climb is more than 2 squares (a Jump Jets double jump reaches about 3.5). It sleeps until you pass wakeX. Its weak spots are [dx, dy] in pixels from its top-left (it is 112 x 150):
// knees (dy 120) from the floor, top (dy 0-6) from the walkway, arms (dy 60) from a ledge or a jump.
(function (root) {
  'use strict';
  root.CITY_KEEPER = {
    id: 'keeper', name: 'The Keeper', theme: 'city', body: 'mars', oxyDrain: 0, chargePads: true,
    map: [
      '#######################################',
      '#....................#................#',
      '#...........####.....#................#',
      '#............IIY#....#................#',
      '#.........#######....#................#',
      '#....................#................#',
      '#......--............#....---------...#',
      '#....................#................#',
      '#....###.............D---..........---#',
      '#..--K.K.............D................#',
      '#PC..KYK...........Y.DC--..........--.#',
      '##########==========###################'
    ],
    rooms: [
      { id: 'v', x: 0, y: 0, w: 22, h: 12, name: 'The Star Vault', zone: 6 },
      { id: 'k', x: 22, y: 0, w: 16, h: 12, name: 'The Keeper\'s Hall', zone: 6 }
    ],
    boss: {
      x: 30, minX: 25, maxX: 35, floor: 11, wakeX: 23,
      rounds: [
        { tool: 'drill', spots: [[8, 120], [104, 120], [56, 6]], speed: 45, every: 4.5, shock: 190, laser: 5.5, q: 'keeper-separating' },
        { tool: 'welder', spots: [[24, 4], [88, 4]], speed: 55, every: 4.0, shock: 210, laser: 4.8, q: 'keeper-combining' },
        { tool: 'heat', spots: [[-2, 60], [114, 60], [56, 4]], speed: 65, every: 3.5, shock: 230, laser: 4.2, q: 'keeper-conditioning' },
        { tool: 'shaper', spots: [[56, 2]], speed: 75, every: 3.0, shock: 250, laser: 3.6, q: 'keeper-forming' }
      ],
      core: { speed: 40, every: 3.2, shock: 220, laser: 3.0 }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
