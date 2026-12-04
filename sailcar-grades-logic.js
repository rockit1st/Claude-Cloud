// Sail Car performance grades: the pure logic (no page, no database), shared by the teacher's grades page
// (sailcar-grades.html) and the students' Race Results box (sailcar-board.js). It also runs in node, so
// the tests can check it directly.
//
// THE FORMULA (change the numbers here and nowhere else):
//   points = min(FULL_MARKS_AT_FT x POINTS_PER_FOOT, best distance x POINTS_PER_FOOT)
//            + BONUS_POINTS when the best distance is BONUS_OVER_FT OR MORE.
//   So: 10 ft = 5, 30 ft = 15, 40 ft or more = 20, 49.9 ft = 20, 50 ft or more = 25. The most anyone can get is 25.
//   The BEST (longest) of up to MAX_RUNS runs counts. Points are worked out when shown and never stored; shown
//   points are rounded half-up to 1 decimal; the stored distance is never rounded.
//
// THE DATA (see firestore.rules, "SAIL CAR GRADES AND LEADERBOARD"):
//   groups = { gKey: { name: string <= 40, members: [uid, ... <= 8], runs: [feet, ... <= 5] } }
//   Rows keyed 't' + code follow a student group (sailcar_teams/{code}); other keys (g1, g2, ...) are older hand-made rows.
//   A student counts for ONE row: if the same student is in two rows (an older row and a student group, say), the
//   row of their CURRENT student group counts (the Sail Car Teacher page passes those rows as `first`); otherwise the
//   FIRST row in plain key order (so g1, g2, ... before t...). The other rows still show the student and still count on the Race Results. A student in no row has no
//   car and no distance yet ("No group").
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.SailGrades = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  // ── the one place for the numbers ──
  var POINTS_PER_FOOT = 0.5;
  var FULL_MARKS_AT_FT = 40;      // 40 ft x 0.5 = 20 points
  var BONUS_OVER_FT = 50;         // this many feet OR MORE earns the bonus (the name is kept for the pages and tests)
  var BONUS_POINTS = 5;
  var MAX_RUNS = 5, MAX_FT = 200, MAX_GROUPS = 40, MAX_MEMBERS = 8, NAME_MAX = 40, MAX_ENTRIES = 40, TOP_N = 10;
  var SOLO_NAME = 'Solo car';

  var FORMULA_TEXT = 'Half a point per foot, up to 20 points at 40 ft. 5 bonus points for 50 ft or more. The best of up to 5 runs counts. Only you can see this.';

  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function validFt(v) { return isNum(v) && v >= 0 && v <= MAX_FT; }

  // points for a best distance in feet (unrounded), or null when there is no distance
  function points(ft) {
    if (!validFt(ft)) return null;
    var p = Math.min(FULL_MARKS_AT_FT * POINTS_PER_FOOT, ft * POINTS_PER_FOOT);
    if (Math.round(ft * 100) / 100 >= BONUS_OVER_FT) p += BONUS_POINTS;   // on the value shown (2 decimals): 49.996 shows as 50 ft, so it earns the bonus
    return p;
  }
  // rounded half-up to 1 decimal (the tiny nudge keeps 19.95 from landing on 19.9 because of binary fractions)
  function round1(p) { return Math.round(p * 10 + 1e-9) / 10; }
  function pointsText(ft) { var p = points(ft); return p == null ? '' : String(round1(p)); }
  // feet for display: at most 2 decimals, no trailing zeros
  function ftText(ft) { return isNum(ft) ? String(Math.round(ft * 100) / 100) : ''; }

  // what a teacher typed in a run box: { blank: true } | { ft } | { bad: true }
  function parseRun(text) {
    var t = String(text == null ? '' : text).trim().replace(',', '.');
    if (t === '') return { blank: true };
    if (!/^(\d+(\.\d*)?|\.\d+)$/.test(t)) return { bad: true };
    var n = parseFloat(t);
    return validFt(n) ? { ft: n } : { bad: true };
  }

  // the longest of the (up to 5) valid runs, or null when there is none
  function best(runs) {
    var b = null;
    (Array.isArray(runs) ? runs : []).slice(0, MAX_RUNS).forEach(function (r) { if (validFt(r) && (b === null || r > b)) b = r; });
    return b;
  }

  // ── groups ──
  // anything read from the database is cleaned before use: wrong types are dropped, limits applied
  function cleanName(n) { return String(n == null ? '' : n).replace(/\s+/g, ' ').trim().slice(0, NAME_MAX); }
  // keepShared: keep a student who is in several rows in each of them (the Sail Car Teacher page; points still use
  // only the first row, see rowOf); without it a student stays only in the first row
  function cleanGroups(raw, keepShared) {
    var out = {}, seen = {}, keys = Object.keys(raw && typeof raw === 'object' ? raw : {}).filter(function (k) { return /^[A-Za-z0-9]{1,12}$/.test(k); }).sort().slice(0, MAX_GROUPS);
    keys.forEach(function (k) {
      var g = raw[k] || {};
      var members = (Array.isArray(g.members) ? g.members : []).filter(function (u, i, a) { return typeof u === 'string' && u && a.indexOf(u) === i && (keepShared || !seen[u]); }).slice(0, MAX_MEMBERS);
      if (!keepShared) members.forEach(function (u) { seen[u] = true; });          // a student can be in only one group
      out[k] = { name: cleanName(g.name), members: members, runs: (Array.isArray(g.runs) ? g.runs : []).filter(validFt).slice(0, MAX_RUNS) };
    });
    return out;
  }
  function newKey(groups) {
    var n = 1; while (groups['g' + n]) n++;
    return 'g' + n;
  }
  function addGroup(groups, name) {
    if (Object.keys(groups).length >= MAX_GROUPS) return null;
    var k = newKey(groups);
    groups[k] = { name: cleanName(name), members: [], runs: [] };
    return k;
  }
  function groupOf(groups, uid) {
    var found = null;
    Object.keys(groups).forEach(function (k) { if (groups[k].members.indexOf(uid) >= 0) found = k; });
    return found;
  }
  // the row a student counts for: the first in plain key order that holds them (see THE DATA above), or null.
  // first (optional, { key: true }): rows that win over the others, e.g. the rows of the current student groups, so a
  // student's own group counts before an older row they are still listed in
  function rowOf(groups, uid, first) {
    var keys = Object.keys(groups).sort();
    if (first) keys = keys.filter(function (k) { return first[k]; }).concat(keys.filter(function (k) { return !first[k]; }));
    for (var i = 0; i < keys.length; i++) if (groups[keys[i]].members.indexOf(uid) >= 0) return keys[i];
    return null;
  }
  // put a student in a group; leaving any other group first. false when the group is full or missing.
  function addMember(groups, key, uid) {
    var g = groups[key];
    if (!g || typeof uid !== 'string' || !uid) return false;
    if (g.members.indexOf(uid) >= 0) return true;
    if (g.members.length >= MAX_MEMBERS) return false;
    Object.keys(groups).forEach(function (k) { groups[k].members = groups[k].members.filter(function (u) { return u !== uid; }); });
    g.members.push(uid);
    return true;
  }
  function removeMember(groups, key, uid) {
    if (groups[key]) groups[key].members = groups[key].members.filter(function (u) { return u !== uid; });
  }
  // drop students who are no longer in the class
  function pruneMembers(groups, rosterUids) {
    var ok = {}; rosterUids.forEach(function (u) { ok[u] = true; });
    Object.keys(groups).forEach(function (k) { groups[k].members = groups[k].members.filter(function (u) { return ok[u]; }); });
  }

  // the name a TEACHER sees: what was typed, else the student's own name for a one-student car
  function teacherLabel(g, nameOf) {
    if (g.name) return g.name;
    if (g.members.length === 1) return nameOf(g.members[0]) || SOLO_NAME;
    return 'Unnamed group';
  }
  // the name STUDENTS see: what was typed, else 'Solo car'; never a student's name
  function publicName(g) {
    if (g.name) return g.name;
    return g.members.length > 1 ? 'Unnamed group' : SOLO_NAME;
  }

  // ── ranking: best distance first, ties share a rank (1, 1, 3) ──
  function rank(rows, ftOf) {
    var list = rows.filter(function (r) { return validFt(ftOf(r)); })
      .sort(function (a, b) { return ftOf(b) - ftOf(a) || String(a.label || a.name || '').localeCompare(String(b.label || b.name || '')); });
    var prev = null, prevRank = 0;
    return list.map(function (r, i) {
      var rk = (prev !== null && ftOf(r) === prev) ? prevRank : i + 1;
      prev = ftOf(r); prevRank = rk;
      return Object.assign({}, r, { rank: rk });
    });
  }
  // the top n; everyone tied on the last place is kept, so nobody with the same distance is cut
  function top(ranked, n) { n = n || TOP_N; return ranked.filter(function (r) { return r.rank <= n; }); }

  // rows for one class: groups with at least one valid run, ranked
  function classBoard(groups, nameOf) {
    var rows = Object.keys(groups).map(function (k) {
      var g = groups[k], b = best(g.runs);
      return { key: k, label: teacherLabel(g, nameOf), ft: b, pts: points(b) };
    });
    return rank(rows, function (r) { return r.ft; });
  }
  // the Top 10 over several classes: [{ className, groups, nameOf }]
  function topAcross(classes, n) {
    var rows = [];
    classes.forEach(function (c) {
      classBoard(c.groups, c.nameOf).forEach(function (r) { rows.push(Object.assign({}, r, { className: c.className, classId: c.classId })); });
    });
    return top(rank(rows, function (r) { return r.ft; }), n);
  }

  // one row per student in the class: the row they count for (rowOf, with first), its best distance, and the other rows they are
  // also in (not counted). Students in no group: no distance, no points.
  function studentRows(groups, roster, first) {
    var nm = function (u) { return (roster.filter(function (x) { return x.uid === u; })[0] || {}).name; };
    return roster.map(function (s) {
      var k = rowOf(groups, s.uid, first), g = k ? groups[k] : null, b = g ? best(g.runs) : null;
      var also = Object.keys(groups).sort().filter(function (x) { return x !== k && groups[x].members.indexOf(s.uid) >= 0; });
      return { uid: s.uid, name: s.name, key: k, group: g ? teacherLabel(g, nm) : '', ft: b, pts: points(b), also: also.map(function (x) { return teacherLabel(groups[x], nm); }) };
    });
  }

  // the entries a class publishes to students: group name and distance only (nothing else leaves the private doc)
  function boardEntries(groups) {
    var list = Object.keys(groups).map(function (k) { return { name: publicName(groups[k]), ft: best(groups[k].runs) }; })
      .filter(function (e) { return e.ft !== null; });
    list.sort(function (a, b) { return b.ft - a.ft || a.name.localeCompare(b.name); });
    return list.slice(0, MAX_ENTRIES);
  }

  // ── the students' side: entries of published boards ──
  function cleanEntries(raw) {
    return (Array.isArray(raw) ? raw : []).filter(function (e) { return e && typeof e.name === 'string' && validFt(e.ft); })
      .map(function (e) { return { name: e.name.slice(0, NAME_MAX), ft: e.ft }; }).slice(0, MAX_ENTRIES);
  }
  function studentRank(entries, className) {
    return rank(cleanEntries(entries).map(function (e) { return { name: e.name, ft: e.ft, className: className }; }), function (r) { return r.ft; });
  }
  // boards: [{ className, entries }] -> the Top 10 of all of them
  function studentTop(boards, n) {
    var rows = [];
    boards.forEach(function (b) { cleanEntries(b.entries).forEach(function (e) { var r = { name: e.name, ft: e.ft, className: b.className }; if (b.classId) r.classId = b.classId; rows.push(r); }); });
    return top(rank(rows, function (r) { return r.ft; }), n);
  }

  // tab-separated text for the gradebook: Student, Group, Best ft, Points
  function gradebookText(groups, roster, first) {
    var lines = ['Student\tGroup\tBest ft\tPoints'];
    studentRows(groups, roster, first).forEach(function (r) {
      lines.push([r.name, r.group || 'No group', r.ft == null ? '' : ftText(r.ft), pointsText(r.ft)].map(function (c) { return String(c).replace(/[\t\r\n]+/g, ' '); }).join('\t'));
    });
    return lines.join('\n');
  }

  return {
    POINTS_PER_FOOT: POINTS_PER_FOOT, FULL_MARKS_AT_FT: FULL_MARKS_AT_FT, BONUS_OVER_FT: BONUS_OVER_FT, BONUS_POINTS: BONUS_POINTS,
    MAX_RUNS: MAX_RUNS, MAX_FT: MAX_FT, MAX_GROUPS: MAX_GROUPS, MAX_MEMBERS: MAX_MEMBERS, NAME_MAX: NAME_MAX, MAX_ENTRIES: MAX_ENTRIES, TOP_N: TOP_N,
    SOLO_NAME: SOLO_NAME, FORMULA_TEXT: FORMULA_TEXT,
    points: points, round1: round1, pointsText: pointsText, ftText: ftText, parseRun: parseRun, best: best, validFt: validFt,
    cleanName: cleanName, cleanGroups: cleanGroups, addGroup: addGroup, groupOf: groupOf, rowOf: rowOf, addMember: addMember, removeMember: removeMember,
    pruneMembers: pruneMembers, teacherLabel: teacherLabel, publicName: publicName,
    rank: rank, top: top, classBoard: classBoard, topAcross: topAcross, studentRows: studentRows, boardEntries: boardEntries,
    cleanEntries: cleanEntries, studentRank: studentRank, studentTop: studentTop, gradebookText: gradebookText
  };
});
