// The Lost City (Mars Mission 2): the world. One big map, cut into rooms (the camera stays in the room you are in).
// Stage 1: a small test area with all five tools. The map uses the Moon Mission letters (see moon-game.js) and four new ones:
//   K cracked rock (the Rock Drill breaks it)   = broken bridge (the Welder joins it)   I ice (the Heat Beam melts it)   H bent gate (the Shaper opens it)
//   C is a charging pad here: it fills your energy and saves the game.
// tools: where each tool waits, in the order you find them. rooms: x, y, w, h in squares (walls included), for the camera and the map.
// Checked tool by tool (every place you can be can reach the next tool, and no tool or the way out can be reached too early).
(function (root) {
  var WORLD = {
    id: 'test', name: 'Test Area', theme: 'city', body: 'mars', oxyDrain: 0, chargePads: true, goal: 'portal',
    map: [
      '################################################################',
      '#################..............................##..............#',
      '#################..............................##..............#',
      '#################..............................##..............#',
      '#################..............................##..............#',
      '#################................?...........K.##.........######',
      '#################............................Ko##..............#',
      '#################.......*......C....b........K*##.......*......#',
      '#########################...--###################......---.....#',
      '######################........###################..............#',
      '#..............................##..............##..............#',
      '#........................---...##..............##....---.......#',
      '#..............................##..............##..............#',
      '#..............................##..............##..*...........#',
      '#............?........---......................##.---..........#',
      '#......................................*.......##..............#',
      '#.P......C....*..*....................###..b...##............*.#',
      '####KKK##########################################....---########',
      '####KKK##########################################.......########',
      '#.......................?......................I.........H.....#',
      '#...---........................................I..---....H.....#',
      '#..............................................I.........H.....#',
      '#....................C....*.............b...*..I..C......H..G..#',
      '#..#########=======#############################################',
      '#..#########.......#############################################',
      '#..#########^^^^^^^#############################################',
      '################################################################'
    ],
    crates: [['mars-canyon'], ['mfg-proc-sawmill'], ['space-radio']],
    tools: [
      { x: 44, y: 16, tool: 'jets' },
      { x: 18, y: 7, tool: 'drill' },
      { x: 1, y: 25, tool: 'welder' },
      { x: 36, y: 22, tool: 'heat' },
      { x: 60, y: 4, tool: 'shaper' }
    ],
    carvings: [
      { x: 6, y: 16, text: 'The carving shows a city under the ground. Many people walk inside it.' },
      { x: 52, y: 22, text: 'The carving shows five tools. Each tool opens a new way.' }
    ],
    rooms: [
      { id: 'r1', x: 0, y: 9, w: 32, h: 9, name: 'Gate Hall' },
      { id: 'r2', x: 32, y: 9, w: 16, h: 9, name: 'Jet Room' },
      { id: 'r3', x: 16, y: 0, w: 32, h: 9, name: 'Upper Hall' },
      { id: 'r5', x: 0, y: 18, w: 32, h: 9, name: 'Lower Hall' },
      { id: 'r6', x: 32, y: 18, w: 16, h: 9, name: 'Ice Room' },
      { id: 'r7', x: 48, y: 0, w: 16, h: 27, name: 'Tall Tower' }
    ]
  };
  root.CITY_WORLD = WORLD;
  if (typeof module !== 'undefined' && module.exports) module.exports = WORLD;
})(typeof window !== 'undefined' ? window : globalThis);
