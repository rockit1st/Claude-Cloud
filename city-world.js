// The Lost City (Mars Mission 2): the world. One big map, cut into rooms (the camera stays in the room you are in).
// Five zones, each with a tool to find: the Entry Hall (Jump Jets), the Crystal Caves (Rock Drill), the Old Factory (Welder),
// the Frozen Halls (Heat Beam) and the Core (Shaper). The way out is in the Builders' Hall, at the end of the Core.
// The map uses the Moon Mission letters (see moon-game.js) and these new ones:
//   K cracked rock (the Rock Drill breaks it)   = broken bridge (the Welder joins it)   I ice (the Heat Beam melts it)   H bent metal (the Shaper opens it)
//   M a guardian robot (its left foot). It walks on its own floor and cannot be passed; change that floor with a tool and it falls.
//   C is a charging pad here: it fills your energy and saves the game.
//   U a Booster Pack: touch it to fill it, then hold JUMP in the air to fly up for a few seconds (a charging pad fills it too).
// tools: where each tool waits, in the order you find them. Finding a zone's tool finishes that zone (zones: n, name, tool);
// the last zone (end: true) is finished at the way out instead.
// rooms: x, y, w, h in squares (walls included) and the zone, for the camera, the map and the zone records.
// The Ice Hall's floor (x 20-24, row 26) is one-way platforms with a 2-square gap at x 23-24: you jump up into the hall and drop back
// down through the gap (there is no way to drop through a one-way platform, so without the gap the hall was a trap).
// Checked tool by tool: every place you can be can reach the next tool, no tool can be reached too early, and every rock,
// canister and crate can be reached at some point.
(function (root) {
  var WORLD = {
    id: 'city', name: 'The Lost City', theme: 'city', body: 'mars', oxyDrain: 0, chargePads: true, goal: 'portal',
    map: [
      '################################################################################################################################',
      '#..............................##..............#################################################################################',
      '#..............................##..............#################################################################################',
      '#..............................##..............#################################################################################',
      '#..............................##......*o......#################################################################################',
      '#....................?................---......#################################################################################',
      '#..............*...............................#################################################################################',
      '#.P...C.......###..*....*......................#################################################################################',
      '#####################################..........#################################################################################',
      '#################################..............#################################################################################',
      '#..............................##..............##..............................................##..............##..............#',
      '#..............................##......###.....##..............................................##..............................#',
      '#..............................##..............##..............................................##..............................#',
      '#.....**.......................##...........*..##..............................................##..............................#',
      '#....----.......?..........................####....................*.*............?......................############..........#',
      '#.................................................................#####........................................##..............#',
      '#..o.......U*.......*...b...............U.............C..^^..*..S.........^^...b......^^...b...................##..............#',
      '############################################################KK###################################################---....*......#',
      '############################################################KK###################################################......####....#',
      '#..............................#############################..###################################################..............#',
      '#..............................#############################--###################################################---...........#',
      '#..............................#############################..###################################################...........*..#',
      '#####...*......................#############################..###################################################..........#####',
      '#...I.#####.......?............#############################--###################################################---...........#',
      '#...I..........................#############################..###################################################..............#',
      '#*o.I..C....^^..b..............#############################..###################################################......*.......#',
      '####################---..###################################--###################################################---..####.....#',
      '####################.....###################################KK###################################################..............#',
      '##################.............##..............##..............................##..............................##..............#',
      '##################..--......................................--.................##..............................##---...........#',
      '#.........................................................d....................##..............................##..............#',
      '#..........M.............*...................*....................?...*................*.........d.............................#',
      '###II###IIIIIIII####...--..########========######...........--........##..............###.........?..............---...?.......#',
      '###II###........####.......########........######.....................##..............###......................................#',
      '###II###........####.*.C...########^^^^^^^^######.....C.........^^^...##...*...##..*..###...^^^.....b...^^..*..##....C....^^^..#',
      '###II###################################################KKKK####################################################################',
      '###II###################################################KKKK####################################################################',
      '#..............................##################..............................##.............###################..............#',
      '#..............................##################.........--...................##.............###################..............#',
      '#..............................##################..............................##..............................................#',
      '#..............................##################.................?............##.......?..........M...........................#',
      '#..............................##################......---................................######KKKKKKKK#############..........#',
      '#..............................##################.........................................######........#########..............#',
      '#..............................##################...C.............*...b..^^.*.......b.*...######........#########..............#',
      '#.......*......................##################################################################################.....---.?....#',
      '#.....####.....................##################################################################################..............#',
      '#..............................##################################################################################..........*...#',
      '#..............................##################################################################################.........---..#',
      '#...............*..............##################################################################################..............#',
      '#.........?...####.............##################################################################################......*.......#',
      '#..............................##################################################################################.....---......#',
      '#..............................##################################################################################..............#',
      '#...........C.......b...^^.....##################################################################################..C........^^.#',
      '############################...#################################################################################################',
      '############################...#################################################################################################',
      '#..............................................................##################################..............................#',
      '#..............................................................##################################..............................#',
      '#..............................................................##..............................................................#',
      '#...............................?......*.......................##..............M........*..C...............?...................#',
      '#.....................................####.....................HH...########HHHHHHHH#################..........................#',
      '#..............................................................HH..#########.......##################..........................#',
      '#.......*.....^^^.....b...C.........b.......^^....*............HH.##########......###################...*.....*.....*......G...#',
      '################################################################################################################################'
    ],
    // fact crates, left to right (city-facts.js): each zone teaches the process of its tool
    crates: [['city-form-bend', 'city-form-hoop'],          // Core Shaft (zone 5, forming)
             ['city-secondary', 'city-kiln'],               // Guard Post (zone 1)
             ['city-cond-steel', 'city-cond-rubber'],       // Ice Hall (zone 4, conditioning)
             ['city-primary', 'city-thread'],               // City Gate (zone 1)
             ['city-form-roll', 'city-form-same'],          // Core Hall (zone 5, forming)
             ['city-sep-drill', 'city-sep-away'],           // Deep Cave (zone 2, separating)
             ['city-comb-weld', 'city-comb-glue'],          // Factory Gate (zone 3, combining)
             ['city-four', 'city-tools'],                   // Market Street (zone 1)
             ['city-comb-screws', 'city-comb-paint'],       // Assembly Line (zone 3, combining)
             ['city-sep-saw', 'city-sep-base'],             // Glow Cave (zone 2, separating)
             ['city-builders', 'city-form-or-cond'],        // The Builders' Hall (zone 5, forming)
             ['city-sep-crystal', 'city-sep-safe'],         // Crystal Shaft (zone 2, separating)
             ['city-comb-bridge', 'city-comb-or-form']],    // Furnace Room (zone 3, combining)
    tools: [
      { x: 104, y: 16, tool: 'jets' },
      { x: 50, y: 34, tool: 'drill' },
      { x: 120, y: 52, tool: 'welder' },
      { x: 26, y: 25, tool: 'heat' },
      { x: 5, y: 61, tool: 'shaper' }
    ],
    carvings: [
      { x: 9, y: 7, text: 'Long ago, many people lived in this city. They made everything with five great tools.' },
      { x: 26, y: 16, text: 'The workers kept the city safe. They wore eye protection and worked with care.' },
      { x: 100, y: 16, text: 'The Jump Jets helped the workers reach the high shelves.' },
      { x: 84, y: 34, text: 'Under the city are caves full of crystals. The workers dug them out with a drill.' },
      { x: 46, y: 31, text: 'This bridge is broken. A Welder could join it again. The workers kept their Welder in the Old Factory, under the caves.' },
      { x: 62, y: 34, text: 'The Old Factory is under this cave. The way down is closed with cracked rock.' },
      { x: 54, y: 43, text: 'The Old Factory. Here the workers made things in big numbers, one after another, on a line.' },
      { x: 88, y: 43, text: 'A guardian robot keeps the factory safe. It only walks on its own floor. Look at what that floor is made of.' },
      { x: 117, y: 52, text: 'The Welder joins metal with heat. Welding is a combining process: two parts become one.' },
      { x: 26, y: 34, text: 'The Frozen Halls. The workers made metal hard and strong here with heat and cold.' },
      { x: 19, y: 31, text: 'This guardian walks on ice. What melts ice?' },
      { x: 22, y: 25, text: 'The Heat Beam heats and cools things to change them inside. That is a conditioning process.' },
      { x: 18, y: 52, text: 'The Core. The heart of the city. Only the Shaper can open the bent gates.' },
      { x: 3, y: 61, text: 'The Shaper bends metal into a new shape without cutting it. That is a forming process.' },
      { x: 65, y: 61, text: 'The last guardian walks on bent metal. The Shaper can change that.' },
      { x: 99, y: 58, text: 'We are the Builders. We made this city with our five tools. We made everything we needed.' },
      { x: 113, y: 61, text: 'Then the air of Mars grew thin, and the water froze. We could not stay.' },
      { x: 119, y: 61, text: 'We built a great ship and went to a new home. We left our tools for the next makers. Follow the stars.' },
      { x: 8, y: 16, text: 'Too high to reach? Hold JUMP for a bigger jump. The workers also left Booster Packs: hold JUMP in the air to fly up for a few seconds.' }
    ],
    rooms: [
      { id: 'a', x: 0, y: 0, w: 32, h: 9, name: 'City Gate', zone: 1 },
      { id: 'b', x: 32, y: 0, w: 16, h: 18, name: 'Long Stair', zone: 1 },
      { id: 'e', x: 0, y: 9, w: 32, h: 9, name: 'Guard Post', zone: 1 },
      { id: 'c', x: 48, y: 9, w: 48, h: 9, name: 'Market Street', zone: 1 },
      { id: 'd', x: 96, y: 9, w: 16, h: 9, name: 'Fountain Room', zone: 1 },
      { id: 'f', x: 112, y: 9, w: 16, h: 27, name: 'Crystal Shaft', zone: 2 },
      { id: 'g', x: 80, y: 27, w: 32, h: 9, name: 'Glow Cave', zone: 2 },
      { id: 'h', x: 48, y: 27, w: 32, h: 9, name: 'Deep Cave', zone: 2 },
      { id: 'j', x: 58, y: 18, w: 6, h: 9, name: 'Old Shaft', zone: 2 },
      { id: 'i', x: 32, y: 27, w: 16, h: 9, name: 'Broken Bridge', zone: 2 },
      { id: 'p', x: 48, y: 36, w: 32, h: 9, name: 'Factory Gate', zone: 3 },
      { id: 'q', x: 80, y: 36, w: 32, h: 9, name: 'Assembly Line', zone: 3 },
      { id: 'r', x: 112, y: 36, w: 16, h: 18, name: 'Furnace Room', zone: 3 },
      { id: 's', x: 0, y: 27, w: 32, h: 9, name: 'Frozen Gate', zone: 4 },
      { id: 't', x: 0, y: 18, w: 32, h: 9, name: 'Ice Hall', zone: 4 },
      { id: 'u', x: 0, y: 36, w: 32, h: 18, name: 'Core Shaft', zone: 5 },
      { id: 'v', x: 0, y: 54, w: 64, h: 9, name: 'Core Hall', zone: 5 },
      { id: 'w', x: 64, y: 54, w: 32, h: 9, name: 'Heart of the City', zone: 5 },
      { id: 'x', x: 96, y: 54, w: 32, h: 9, name: 'The Builders\' Hall', zone: 5 }
    ],
    zones: [
      { n: 1, name: 'Entry Hall', tool: 'jets' },
      { n: 2, name: 'Crystal Caves', tool: 'drill' },
      { n: 3, name: 'Old Factory', tool: 'welder' },
      { n: 4, name: 'Frozen Halls', tool: 'heat' },
      { n: 5, name: 'The Core', tool: 'shaper', end: true }
    ]
  };
  root.CITY_WORLD = WORLD;
  if (typeof module !== 'undefined' && module.exports) module.exports = WORLD;
})(typeof window !== 'undefined' ? window : globalThis);
