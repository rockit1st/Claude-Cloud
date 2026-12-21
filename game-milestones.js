// Game milestones: the space games' levels open at Tech Bucks earned from SCHOOLWORK.
//
// "Schoolwork" = every Tech Buck a student has earned (lifetime, never reduced by spending) EXCEPT the ones the games
// themselves pay (moon_level_*, mars_level_*, city_zone_*). So playing a game never unlocks more of the games; quizzes,
// labs, launches, races and teacher bonuses do.
//
// The numbers live in NEED below: change one number to move a milestone. A level also still needs the one before it
// finished, as before. A level the student has ALREADY finished (a best score in this browser, or its Tech Bucks award in
// the ledger) stays open, so nobody loses a level they had.
//
// Like the Moon Mission gate this is a SOFT lock: a check in the student's own browser. Teachers and the owner see
// everything (the games' preview mode). Load after techbucks.js:  <script src="game-milestones.js"></script>
(function (root) {
  'use strict';

  var NEED = {
    moon: [100, 100, 100, 100, 100, 125, 125, 125, 125, 125],   // Moon Mission levels 1-10
    mars: [150, 150, 150, 150, 150, 175, 175, 175, 175, 175],   // Mars Mission levels 1-10
    city: 200                                                  // The Lost City (the whole city)
  };
  var NAME = { moon: 'Moon Mission', mars: 'Mars Mission', city: 'The Lost City' };
  var GAME_KEY = /^(moon_level|mars_level|city_zone)_/;

  function isGameKey(key) { return GAME_KEY.test(String(key || '')); }

  // Schoolwork Tech Bucks from ledger entries (TechBucks.subscribe's entries).
  function schoolwork(entries) {
    return (entries || []).reduce(function (n, e) {
      var a = e ? Number(e.amount) : 0;
      return n + (e && (e.kind === 'earn' || e.kind === 'bonus') && a > 0 && !isGameKey(e.key) ? a : 0);
    }, 0);
  }
  // From a TechBucks state: the count, or null while it is not known.
  function fromState(st) { return st && st.ok === true ? schoolwork(st.entries) : null; }
  // Does the ledger already hold this game award key? (a level finished on another computer)
  function hasKey(st, key) { return !!(st && st.entries && st.entries.some(function (e) { return e && e.key === key; })); }

  // What a level (index from 0) needs; city has one number.
  function need(game, i) {
    var t = NEED[game];
    if (typeof t === 'number') return t;
    if (!t || !t.length) return 0;
    return t[Math.max(0, Math.min(i || 0, t.length - 1))];
  }
  function meets(game, i, n) { return typeof n === 'number' && n >= need(game, i); }

  // The line a locked level shows. n: the student's schoolwork count (null = still counting).
  function lockText(game, i, n) {
    var k = need(game, i);
    if (typeof n !== 'number') return 'Checking your schoolwork Tech Bucks...';
    return 'Opens at ' + k + ' Tech Bucks from schoolwork. You have ' + Math.floor(n) + '. Earn ' + Math.max(0, Math.ceil(k - n)) + ' more.';
  }

  // Watch the student's schoolwork count: cb({ n, failed }) now and on every change. Returns a stop function.
  function watch(cb) {
    if (!root.TechBucks || typeof root.TechBucks.subscribe !== 'function') { cb({ n: null, failed: true, st: null }); return function () {}; }
    return root.TechBucks.subscribe(function (st) { cb({ n: fromState(st), failed: !!(st && st.failed), st: st }); });
  }

  // A teacher's "All games" pass: game_passes/{uid}, switched on for a student on the Classes page. While it is there, every
  // level of Moon Mission, Mars Mission and the Lost City is open for that student (no milestones, no "finish the one before"),
  // and the server still times each level and pays its Tech Bucks once (firestore.rules: hasGamePass). Resolves true or false;
  // false on any failure or after 8 seconds, so a game never waits on it for long.
  function passFor(uid) {
    return new Promise(function (resolve) {
      var t = setTimeout(function () { resolve(false); }, 8000);
      function done(v) { clearTimeout(t); resolve(!!v); }
      try {
        if (!uid || typeof firebase === 'undefined' || !firebase.firestore) { done(false); return; }
        firebase.firestore().collection('game_passes').doc(uid).get().then(function (snap) { done(snap && snap.exists); }, function () { done(false); });
      } catch (e) { done(false); }
    });
  }

  // The milestones in order, for the Tech Bucks page: [{ need, text }] e.g. { need: 125, text: 'Moon Mission levels 6 to 10' }.
  function list() {
    var out = [];
    ['moon', 'mars', 'city'].forEach(function (g) {
      var t = NEED[g];
      if (typeof t === 'number') { out.push({ need: t, text: NAME[g] }); return; }
      var from = 0;
      for (var i = 1; i <= t.length; i++) {
        if (i === t.length || t[i] !== t[from]) {
          out.push({ need: t[from], text: NAME[g] + (from === i - 1 ? ' level ' + (from + 1) : ' levels ' + (from + 1) + ' to ' + i) });
          from = i;
        }
      }
    });
    return out.sort(function (a, b) { return a.need - b.need; });
  }

  var api = { list: list, NEED: NEED, NAME: NAME, isGameKey: isGameKey, schoolwork: schoolwork, fromState: fromState, hasKey: hasKey,
              need: need, meets: meets, lockText: lockText, watch: watch, passFor: passFor };
  root.GameMilestones = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
