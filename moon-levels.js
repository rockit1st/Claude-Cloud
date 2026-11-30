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
//   crates  a crate can hold one id or a short list of ids (a pool): it gives the first one the student has not found yet
//   crates  a crate can hold one id or a short list of ids (a pool): it gives the first one the student has not found yet
//   crates  a crate can hold one id or a short list of ids (a pool): it gives the first one the student has not found yet
//   crates  a crate can hold one id or a short list of ids (a pool): it gives the first one the student has not found yet
//   crates  a crate can hold one id or a short list of ids (a pool): it gives the first one the student has not found yet
//   movers  (optional) moving platforms: { x, y, w, axis: 'x'|'y', range, speed }  x, y, w and range are in tiles (y = the row of the top of the platform)
//   seesaws (optional) planks that tip: { x, y, w }  in tiles; y = the row of the plank when it is level; the pivot is in the middle
//   More map characters (levels 2 to 4):
//             ~  dust slick (ground with very little friction)     k  heavy sample case      B  collection bin (the case goes here)
//             r  rock roller (rolls along the ground, can be stomped)
//             1 2 3  gravity pads: Moon, Mars, Earth (stand on one and the gravity changes)
//             w W  weight plates: w needs Mars or Earth gravity to press, W needs Earth gravity. Each one opens the first door to its right
//             D  door (a force field that opens when its plate is pressed; plates and doors pair up left to right)
//             x  cargo crate (a load for the rocket)     L  the launch console (a level with L ends with the launch, not by touching G) (y = the row of the top of the platform)
//   seesaws (optional) planks that tip: { x, y, w }  in tiles; y = the row of the plank when it is level; the pivot is in the middle
//   More map characters (levels 2 to 4):
//             ~  dust slick (ground with very little friction)     k  heavy sample case      B  collection bin (the case goes here)
//             r  rock roller (rolls along the ground, can be stomped)
//             1 2 3  gravity pads: Moon, Mars, Earth (stand on one and the gravity changes)
//             w W  weight plates: w needs Mars or Earth gravity to press, W needs Earth gravity. Each one opens the first door to its right
//             D  door (a force field that opens when its plate is pressed; plates and doors pair up left to right)
//             x  cargo crate (a load for the rocket)     L  the launch console (a level with L ends with the launch, not by touching G) (y = the row of the top of the platform)
//   seesaws (optional) planks that tip: { x, y, w }  in tiles; y = the row of the plank when it is level; the pivot is in the middle
//   More map characters (levels 2 to 4):
//             ~  dust slick (ground with very little friction)     k  heavy sample case      B  collection bin (the case goes here)
//             r  rock roller (rolls along the ground, can be stomped)
//             1 2 3  gravity pads: Moon, Mars, Earth (stand on one and the gravity changes)
//             w W  weight plates: w needs Mars or Earth gravity to press, W needs Earth gravity. Each one opens the first door to its right
//             D  door (a force field that opens when its plate is pressed; plates and doors pair up left to right)
//             x  cargo crate (a load for the rocket)     L  the launch console (a level with L ends with the launch, not by touching G) (y = the row of the top of the platform)
//   seesaws (optional) planks that tip: { x, y, w }  in tiles; y = the row of the plank when it is level; the pivot is in the middle
//   More map characters (levels 2 to 4):
//             ~  dust slick (ground with very little friction)     k  heavy sample case      B  collection bin (the case goes here)
//             r  rock roller (rolls along the ground, can be stomped)
//             1 2 3  gravity pads: Moon, Mars, Earth (stand on one and the gravity changes)
//             w W  weight plates: w needs Mars or Earth gravity to press, W needs Earth gravity. Each one opens the first door to its right
//             D  door (a force field that opens when its plate is pressed; plates and doors pair up left to right)
//             x  cargo crate (a load for the rocket)     L  the launch console (a level with L ends with the launch, not by touching G) (y = the row of the top of the platform)
//   seesaws (optional) planks that tip: { x, y, w }  in tiles; y = the row of the plank when it is level; the pivot is in the middle
//   More map characters (levels 2 to 4):
//             ~  dust slick (ground with very little friction)     k  heavy sample case      B  collection bin (the case goes here)
//             r  rock roller (rolls along the ground, can be stomped)
//             1 2 3  gravity pads: Moon, Mars, Earth (stand on one and the gravity changes)
//             w W  weight plates: w needs Mars or Earth gravity to press, W needs Earth gravity. Each one opens the first door to its right
//             D  door (a force field that opens when its plate is pressed; plates and doors pair up left to right)
//             x  cargo crate (a load for the rocket)     L  the launch console (a level with L ends with the launch, not by touching G)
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
      crates: [['moon-gravity', 'moon-day', 'forces-push-pull'], ['moon-air', 'drag-space', 'thrust-def'], ['moon-sail-wind', 'moon-rocket-space']]
    },
    {
      id: 'l2', name: 'Crater Run', body: 'moon',
      blurb: 'Dust slicks, a heavy case, and rock rollers. Friction and mass.',
      map: [
        '................................................................',
        '................................................................',
        '................................................................',
        '................................................................',
        '..........................****..................................',
        '..........................----...?..............................',
        '.....................**.?...................?....****....?......',
        '...................**..**.......................*....*..........',
        '..........*****....................*...******..............**...',
        '..P..***.....*b..........o.SC..r..*.k...b.....bo........B.C.rG..',
        '#########~~~~~~~~###....##############~~~~~~~~###......#########',
        '####################....#########################......#########',
        '####################....#########################......#########'
      ],
      movers: [{ x: 20, y: 10, w: 2, axis: 'x', range: 2, speed: 40 }, { x: 49, y: 10, w: 3, axis: 'x', range: 3, speed: 50 }],
      crates: [['friction-def', 'friction-rough-smooth', 'moon-friction'], ['friction-slick', 'friction-wheels', 'forces-inertia'], ['mass-def', 'mass-push', 'forces-unbalanced'], ['mass-carry', 'moon-mass', 'forces-balanced']]
    },
    {
      id: 'l3', name: 'Gravity Lab', body: 'moon',
      blurb: 'Gravity pads switch between Moon, Mars and Earth. Weight and mass.',
      map: [
        '................................................................',
        '................................................................',
        '...........................................................?....',
        '......................**........................................',
        '......................D...........................D......****...',
        '........#####...#####.D....**....#####............D.d.....o..G..',
        '......?.#####...#####.D...*..*...#####............D.....########',
        '........#####?..#####.D..*....*..#####............D.....########',
        '...*..........**.....*D.*.......*..............***D....*########',
        '..P.***..222..w..111..D.o......C..333...........C.D..b..########',
        '##########################....########.....?...#################',
        '##########################....########.**W***1.#################',
        '##########################....##################################',
        '##########################....##################################'
      ],
      crates: [['moon-sixth', 'moon-fall', 'drag-hammer'], ['forces-gravity-three', 'mass-weight-diff', 'mass-rocket'], ['forces-gravity', 'balance-book'], ['thrust-sail-size', 'drag-speed']]
    },
    {
      id: 'l4', name: 'Launch Pad', body: 'moon',
      blurb: 'Seesaws, cargo and the launch console. Thrust, drag, balance and rockets.',
      map: [
        '................................................................',
        '................................................................',
        '.................................................?..............',
        '...............................................****.............',
        '.........................d.......................x..x...........',
        '.........................*.....................-------..........',
        '.........?..............*.*?..*.........d....*..........?.......',
        '.......................*...*.*.*....*......**...................',
        '.......**.......x....*..........*.*...................*..*.*....',
        '..P.**x....o..**.**...x.....b.x..C.o........x.S......C.o..L..G..',
        '#############.......#################......#####################',
        '#############.......#################......#####################',
        '#############.......#################......#####################'
      ],
      seesaws: [{ x: 13, y: 10, w: 7 }, { x: 37, y: 10, w: 6 }],
      crates: [['balance-point', 'balance-seesaw', 'balance-lander', 'balance-nose'], ['rocket-nose', 'rocket-fins', 'drag-def', 'drag-shape'], ['rocket-propellant', 'rocket-motor', 'rocket-inclinometer'], ['thrust-newton3', 'thrust-heavier', 'thrust-beats-weight']]
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
