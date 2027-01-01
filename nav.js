// The top menu bar, shared by every page.
// Each page keeps its old <nav class="topnav"> markup (so the page still has a menu if this file fails to load)
// and loads this file right after it: <script src="nav.js"></script>. This file replaces the old links with:
//   ⚡ TECH CLASS   🏠 Home   📚 Units ▾   🤖 Tech Club   🎮 Space Games ▾   🏆 Leaderboard      🪙 N   [🧑‍🚀 Name ▾]
// Units ▾ opens the unit list (UNITS below). Space Games ▾ opens the game list (GAMES below). The name button opens My Avatar, Tech Bucks, My Classes, Dashboard
// (owner only) and Sign out. On a narrow screen (phone, small window) everything moves into one "☰ Menu" list.
//
// To add a new unit: add one line to UNITS. To add a new game: add one line to GAMES. Nothing else changes.
//
// It keeps the ids other scripts use: #nav-user-area and #nav-user-name (auth.js shows the area and writes the name
// when someone is signed in), #signin-link (the home page shows it when nobody is). A page link that is not in the
// standard menu (for example "Answer key" on the Sail Car Teacher page) stays in the bar after the standard links.
(function () {
  'use strict';
  // "View as student" (see teacher-role.js): the same helper is there; whichever file loads first defines it.
  if (!window.TTStudentView) {
    window.TTStudentView = {
      KEY: 'tt-view-student',
      active: function (email) {
        var e = String(email || '').toLowerCase();
        try { return !!e && localStorage.getItem('tt-view-student') === e; } catch (x) { return false; }
      },
      set: function (email, on) {
        try { if (on) localStorage.setItem('tt-view-student', String(email || '').toLowerCase()); else localStorage.removeItem('tt-view-student'); } catch (x) {}
      }
    };
  }
  var nav = document.currentScript && document.currentScript.previousElementSibling;
  if (!nav || !nav.classList || !nav.classList.contains('topnav')) nav = document.querySelector('nav.topnav');
  if (!nav || nav.getAttribute('data-tn') === '1') return;

  var UNITS = [
    { href: 'rockets.html', icon: '🚀', name: 'Rockets', sub: 'Build and launch', also: ['altitude-calculator.html', 'inclinometer.html', 'rocket-builder.html', 'rocket-parts.html'] },
    { href: 'measuring.html', icon: '📐', name: 'Measuring', sub: 'Rulers and tools', also: ['ruler-game.html'] },
    { href: 'sail-car-lab.html', icon: '⛵', name: 'Sail Cars', sub: 'Wind and forces', also: ['sailcar-final.html', 'sailcar-grades.html', 'sailcar-quiz-stats.html', 'sailcar-answer-key.html'] },
    { href: 'manufacturing-lab.html', icon: '🏀', name: 'Manufacturing', sub: 'Basketball game', also: ['mfg-build.html'] },
    { href: 'coding-lab.html', icon: '💻', name: 'Coding Basics', sub: 'Loops, events and more' },
    { href: 'ai-lab.html', icon: '🤖', name: 'AI Basics', sub: 'How AI works' }
  ];
  var GAMES = [
    { href: 'moon-game.html', icon: '🌙', name: 'Moon Mission', sub: 'Land on the Moon' },
    { href: 'mars-game.html', icon: '🔴', name: 'Mars Mission', sub: 'Fly to Mars and land' },
    { href: 'city-game.html', icon: '🏛️', name: 'Lost City', sub: 'Find the alien tools' }
  ];
  var MAIN = [
    { href: 'index.html', icon: '🏠', name: 'Home' },
    { menu: 'units', icon: '📚', name: 'Units', label: 'UNITS', list: UNITS },
    { href: 'techclub.html', icon: '🤖', name: 'Tech Club', also: ['techclub-build.html', 'techclub-code.html', 'techclub-facilitator.html', 'techclub-microbit.html'] },
    { menu: 'games', icon: '🎮', name: 'Space Games', label: 'SPACE GAMES', list: GAMES },
    { href: 'scoreboard.html', icon: '🏆', name: 'Leaderboard' }
  ];
  var ME = [
    { href: 'avatar.html', icon: '🧑‍🚀', name: 'My Avatar' },
    { href: 'tech-bucks.html', icon: '🪙', name: 'Tech Bucks' },
    { href: 'classes.html', icon: '👥', name: 'My Classes' },
    { href: 'dashboard.html', icon: '📊', name: 'Dashboard' }      // hidden for everyone but the owner (see auth.js)
  ];

  var here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (here === '' || here.indexOf('.') < 0) here = 'index.html';
  function isHere(item) { return item.href === here || (item.also || []).indexOf(here) >= 0; }
  function hereIn(list) { return list.filter(isHere)[0] || null; }
  var hereMe = ME.filter(isHere)[0] || null;

  // ── styles (scoped to nav.tn, so a page's own .topnav / .nav-link styles don't get in the way) ──
  if (!document.getElementById('tn-style')) {
    var css = [
      'nav.topnav.tn{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:nowrap;padding:10px 24px;min-height:62px;box-sizing:border-box;background:rgba(10,0,15,.92);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid rgba(180,79,255,.3);font-family:"Exo 2",system-ui,sans-serif}',
      'nav.tn .nav-brand{white-space:nowrap;flex:none}',
      'nav.tn .tn-links{display:flex;align-items:center;gap:4px;flex:1 1 auto;justify-content:center;min-width:0}',
      'nav.tn .tn-right{display:flex;align-items:center;gap:10px;flex:none}',
      'nav.tn .tn-link{display:inline-flex;align-items:center;gap:6px;text-decoration:none;color:#9080b0;padding:7px 12px;border-radius:8px;font-size:.84rem;font-weight:700;letter-spacing:.3px;border:1px solid transparent;background:none;font-family:inherit;cursor:pointer;white-space:nowrap;line-height:1.2}',
      'nav.tn .tn-link:hover,nav.tn .tn-link[aria-expanded="true"]{color:#fff;background:rgba(180,79,255,.15)}',
      'nav.tn .tn-link.on{color:#00f5ff;background:rgba(0,245,255,.08);border-color:rgba(0,245,255,.3)}',
      'nav.tn .tn-caret{font-size:.7em;opacity:.8}',
      'nav.tn .tn-dd{position:relative}',
      'nav.tn .tn-menu{position:absolute;top:calc(100% + 8px);left:0;min-width:240px;background:#160030;border:1px solid rgba(180,79,255,.45);border-radius:12px;padding:8px;box-shadow:0 18px 40px rgba(0,0,0,.6);z-index:1001}',
      'nav.tn .tn-menu.tn-right-edge{left:auto;right:0;min-width:210px}',
      'nav.tn .tn-menu[hidden],nav.tn .tn-sheet[hidden]{display:none}',
      'nav.tn .tn-item{display:flex;gap:12px;align-items:center;padding:10px 12px;border-radius:8px;color:#e8dcff;text-decoration:none;font-weight:700;font-size:.92rem;background:none;border:0;width:100%;box-sizing:border-box;text-align:left;font-family:inherit;cursor:pointer}',
      'nav.tn .tn-item:hover,nav.tn .tn-item:focus-visible{background:rgba(180,79,255,.18);color:#fff}',
      'nav.tn .tn-item.on{background:rgba(0,245,255,.08);color:#00f5ff}',
      'nav.tn .tn-item .tn-i{font-size:1.35rem;width:1.6rem;text-align:center;flex:none}',
      'nav.tn .tn-item small{display:block;color:#9080b0;font-weight:500;font-size:.76rem;margin-top:1px}',
      'nav.tn .tn-item.tn-out{color:#ff5c93}',
      'nav.tn .tn-item.tn-sv[hidden]{display:none}',
      '#tt-sv-bar{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:12px;padding:8px 10px 8px 16px;border-radius:24px;background:#ffd166;color:#2a0050;font:800 .86rem "Exo 2",system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.45);white-space:nowrap;max-width:calc(100vw - 20px);box-sizing:border-box}',
      '#tt-sv-bar button{border:0;border-radius:16px;padding:6px 12px;background:#2a0050;color:#fff;font:800 .82rem "Exo 2",system-ui,sans-serif;cursor:pointer}',
      '#tt-sv-bar button:hover{background:#4a0090}',
      '@media (max-width: 520px){#tt-sv-bar{font-size:.78rem;gap:8px}#tt-sv-bar .tt-sv-long{display:none}}',
      '@media print{#tt-sv-bar{display:none !important}}',
      'nav.tn .tn-sep{border:0;border-top:1px solid rgba(180,79,255,.25);margin:6px 4px}',
      'nav.tn .tn-bucks{color:#ffd166;font-weight:800;font-size:.84rem;padding:6px 12px;border-radius:20px;background:rgba(255,209,102,.08);border:1px solid rgba(255,209,102,.3);text-decoration:none;white-space:nowrap}',
      'nav.tn .tn-bucks:hover{background:rgba(255,209,102,.16)}',
      'nav.tn .tn-bucks[hidden]{display:none}',
      'nav.tn #nav-user-area{position:relative;align-items:center}',
      'nav.tn .tn-me{display:flex;align-items:center;gap:8px;border:1px solid rgba(180,79,255,.45);border-radius:22px;padding:4px 12px 4px 4px;color:#e8dcff;font-weight:700;font-size:.84rem;background:none;font-family:inherit;cursor:pointer;max-width:200px}',
      'nav.tn .tn-me:hover,nav.tn .tn-me[aria-expanded="true"]{background:rgba(180,79,255,.18)}',
      'nav.tn .tn-me.on{border-color:rgba(0,245,255,.45)}',
      'nav.tn .tn-av{width:30px;height:30px;border-radius:50%;background:#2a0050;display:grid;place-items:center;flex:none}',
      'nav.tn .tn-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      'nav.tn #nav-user-name{display:none}',
      'nav.tn .tn-burger{display:none;align-items:center;gap:6px;background:none;border:1px solid rgba(180,79,255,.45);color:#e8dcff;border-radius:8px;padding:7px 12px;font-size:.95rem;font-weight:700;font-family:inherit;cursor:pointer}',
      'nav.tn .tn-burger[aria-expanded="true"]{background:rgba(180,79,255,.18)}',
      'nav.tn .tn-sheet{position:absolute;top:100%;left:0;right:0;max-height:calc(100vh - 62px);overflow-y:auto;background:#160030;border-bottom:1px solid rgba(180,79,255,.45);box-shadow:0 18px 40px rgba(0,0,0,.6);padding:6px 12px 12px}',
      'nav.tn .tn-lbl{color:#9080b0;font-size:.7rem;letter-spacing:2px;margin:12px 10px 4px;font-weight:800}',
      'nav.tn :focus-visible{outline:2px solid #00f5ff;outline-offset:2px}',
      // (where the bar sits — fixed at the top, or in the page on a phone — stays up to each page's own .topnav style)
      // narrow screens: one ☰ Menu button
      // narrow screens: one ☰ Menu button. Phones by width; in between, nav.js adds tn-compact when the bar does not fit.
      'nav.tn.tn-compact .tn-links,nav.tn.tn-compact #nav-user-area{display:none !important}',
      'nav.tn.tn-compact .tn-burger{display:inline-flex}',
      '@media (max-width: 760px){nav.tn .tn-links,nav.tn #nav-user-area{display:none !important}nav.tn .tn-burger{display:inline-flex}nav.topnav.tn{padding:10px 14px}}',
      '@media (max-width: 420px){nav.tn .nav-brand{font-size:.85rem;letter-spacing:2px}nav.tn .tn-bucks{padding:5px 9px}}',
      // the Tech Club pages have a light mode
      'body.light-mode nav.tn .tn-menu,body.light-mode nav.tn .tn-sheet{background:#f6f0ff}',
      'body.light-mode nav.tn .tn-item{color:#2a0050}',
      'body.light-mode nav.tn .tn-me,body.light-mode nav.tn .tn-burger{color:#2a0050}',
      '@media print{nav.tn{display:none !important}}'
    ].join('\n');
    var st = document.createElement('style');
    st.id = 'tn-style';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  // ── build ──
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'hidden') { if (attrs[k]) e.hidden = true; }
      else e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function item(x, on) {
    var label = x.sub ? el('span', {}, [x.name, el('small', { text: x.sub })]) : el('span', { text: x.name });
    var a = el('a', { href: x.href, class: 'tn-item' + (on ? ' on' : '') }, [el('span', { class: 'tn-i', 'aria-hidden': 'true', text: x.icon }), label]);
    if (on) a.setAttribute('aria-current', 'page');
    return a;
  }

  var brand = nav.querySelector('.nav-brand');
  var oldLinks = Array.prototype.slice.call(nav.querySelectorAll('.nav-links a[href]'));
  var area = nav.querySelector('#nav-user-area');
  var nameSrc = nav.querySelector('#nav-user-name');
  var signin = nav.querySelector('#signin-link');

  var known = {};
  UNITS.concat(GAMES, MAIN, ME).forEach(function (x) { if (x.href) known[x.href] = 1; });
  var extras = oldLinks.filter(function (a) { return !known[(a.getAttribute('href') || '').toLowerCase()]; })
    .map(function (a) { return { href: a.getAttribute('href'), name: (a.textContent || '').trim() }; });

  // the bar's links
  var links = el('div', { class: 'tn-links' });
  var openers = [];
  MAIN.forEach(function (x) {
    if (x.menu) {
      var cur = hereIn(x.list);
      var btn = el('button', { type: 'button', class: 'tn-link' + (cur ? ' on' : ''), 'aria-expanded': 'false', 'aria-haspopup': 'true' },
        [el('span', { 'aria-hidden': 'true', text: x.icon }), x.name, el('span', { class: 'tn-caret', 'aria-hidden': 'true', text: '▼' })]);
      var menu = el('div', { class: 'tn-menu', hidden: true }, x.list.map(function (u) { return item(u, u === cur); }));
      links.appendChild(el('div', { class: 'tn-dd' }, [btn, menu]));
      openers.push([btn, menu]);
      return;
    }
    var on = isHere(x);
    var a = el('a', { href: x.href, class: 'tn-link' + (on ? ' on' : '') }, [el('span', { 'aria-hidden': 'true', text: x.icon }), x.name]);
    if (on) a.setAttribute('aria-current', 'page');
    links.appendChild(a);
  });
  extras.forEach(function (x) { links.appendChild(el('a', { href: x.href, class: 'tn-link' + (x.href === here ? ' on' : '') }, [x.name])); });

  // right side: Tech Bucks, the name menu, Sign In (home page), ☰ Menu
  var right = el('div', { class: 'tn-right' });
  var bucks = el('a', { href: 'tech-bucks.html', class: 'tn-bucks', title: 'Your Tech Bucks', hidden: true });
  right.appendChild(bucks);

  function signOutNow() {
    try { if (typeof window.signOut === 'function') { window.signOut(); return; } } catch (e) {}
    try { firebase.auth().signOut().then(function () { location.replace('login.html'); }); } catch (e) { location.href = 'login.html'; }
  }
  // the teacher-only "View as student" switch (hidden until we know the signed-in person is a teacher)
  var svItems = [];
  var svEmail = '';
  function svButton() {
    var b = el('button', { type: 'button', class: 'tn-item tn-sv', hidden: true }, [el('span', { class: 'tn-i', 'aria-hidden': 'true', text: '👀' }), el('span', { text: 'View as student' })]);
    b.addEventListener('click', function () { setStudentView(true); });
    svItems.push(b);
    return b;
  }
  function setStudentView(on) {
    if (!svEmail) return;
    window.TTStudentView.set(svEmail, on);
    if (on) { try { sessionStorage.removeItem('tt-nav-owner'); } catch (e) {} }   // no Dashboard link flash on the next page
    location.reload();   // each page decides teacher or student when it loads
  }
  function meItems() {
    return ME.map(function (x) { return item(x, x === hereMe); })
      .concat([svButton(), el('hr', { class: 'tn-sep' }), (function () {
        var b = el('button', { type: 'button', class: 'tn-item tn-out' }, [el('span', { class: 'tn-i', 'aria-hidden': 'true', text: '🚪' }), el('span', { text: 'Sign out' })]);
        b.addEventListener('click', signOutNow);
        return b;
      })()]);
  }

  var firstName = el('span', { class: 'tn-name', text: 'Me' });
  var newArea = el('div', { class: 'nav-user', id: 'nav-user-area', style: 'display:none' });
  var meBtn = el('button', { type: 'button', class: 'tn-me' + (hereMe ? ' on' : ''), 'aria-expanded': 'false', 'aria-haspopup': 'true' },
    [el('span', { class: 'tn-av', 'aria-hidden': 'true', text: '🧑‍🚀' }), firstName, el('span', { class: 'tn-caret', 'aria-hidden': 'true', text: '▼' })]);
  var meMenu = el('div', { class: 'tn-menu tn-right-edge', hidden: true }, meItems());
  var newName = el('span', { id: 'nav-user-name' });
  newArea.appendChild(newName);
  newArea.appendChild(meBtn);
  newArea.appendChild(meMenu);
  openers.push([meBtn, meMenu]);
  // keep the signed-in state if auth.js already showed it (this file can run after it)
  if (area && area.style.display && area.style.display !== 'none') newArea.style.display = area.style.display;
  if (nameSrc && nameSrc.textContent) newName.textContent = nameSrc.textContent;
  right.appendChild(newArea);

  var newSignin = null;
  if (signin) {
    newSignin = el('a', { class: 'signin-btn', id: 'signin-link', href: signin.getAttribute('href') || 'login.html' }, ['Sign In']);
    newSignin.style.display = signin.style.display;
    right.appendChild(newSignin);
  }

  var burger = el('button', { type: 'button', class: 'tn-burger', 'aria-expanded': 'false', 'aria-haspopup': 'true' }, [el('span', { 'aria-hidden': 'true', text: '☰' }), 'Menu']);
  right.appendChild(burger);

  // the ☰ list
  var sheet = el('div', { class: 'tn-sheet', hidden: true });
  var meLbl = el('div', { class: 'tn-lbl', text: 'ME' });
  var meBox = el('div', {}, meItems());
  MAIN.forEach(function (x) {
    if (!x.menu) return;
    var cur = hereIn(x.list);
    sheet.appendChild(el('div', { class: 'tn-lbl', text: x.label }));
    x.list.forEach(function (u) { sheet.appendChild(item({ href: u.href, icon: u.icon, name: u.name }, u === cur)); });
  });
  sheet.appendChild(el('div', { class: 'tn-lbl', text: 'MORE' }));
  MAIN.forEach(function (x) { if (!x.menu) sheet.appendChild(item(x, isHere(x))); });
  extras.forEach(function (x) { sheet.appendChild(item({ href: x.href, icon: '•', name: x.name }, x.href === here)); });
  sheet.appendChild(meLbl);
  sheet.appendChild(meBox);
  openers.push([burger, sheet]);

  // swap it in
  nav.textContent = '';
  nav.classList.add('tn');
  nav.setAttribute('data-tn', '1');
  nav.setAttribute('aria-label', 'Main menu');
  nav.appendChild(brand || el('a', { href: 'index.html', class: 'nav-brand', text: '⚡ TECH CLASS' }));
  nav.appendChild(links);
  nav.appendChild(right);
  nav.appendChild(sheet);

  // ── behaviour ──
  function signedIn() { return newArea.style.display && newArea.style.display !== 'none'; }
  function closeAll(except) {
    openers.forEach(function (p) { if (p[0] !== except) { p[0].setAttribute('aria-expanded', 'false'); p[1].hidden = true; } });
  }
  openers.forEach(function (p) {
    p[0].addEventListener('click', function (e) {
      e.stopPropagation();
      var open = p[1].hidden;
      closeAll(p[0]);
      if (p[1] === sheet) { meLbl.hidden = !signedIn(); meBox.hidden = !signedIn(); }
      p[1].hidden = !open;
      p[0].setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { var f = p[1].querySelector('a,button'); if (f && e.detail === 0) f.focus(); }   // keyboard: into the menu
    });
  });
  document.addEventListener('click', function (e) { if (!nav.contains(e.target)) closeAll(null); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = openers.filter(function (p) { return !p[1].hidden; })[0];
    closeAll(null);
    if (open) open[0].focus();
  });
  // the full bar or the ☰ Menu: whichever fits (a longer name, an extra teacher link or a bigger font all count)
  function fit() {
    nav.classList.remove('tn-compact');
    var over = nav.scrollWidth > nav.clientWidth + 1 || links.scrollWidth > links.clientWidth + 1
      || right.getBoundingClientRect().left < links.getBoundingClientRect().right - 1;
    if (over) nav.classList.add('tn-compact');
  }
  var fitTimer = null;
  window.addEventListener('resize', function () { closeAll(null); clearTimeout(fitTimer); fitTimer = setTimeout(fit, 60); });
  fit();
  window.addEventListener('load', fit);
  try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); } catch (e) {}
  try { new MutationObserver(fit).observe(newArea, { attributes: true, attributeFilter: ['style'] }); } catch (e) {}
  try { new MutationObserver(fit).observe(bucks, { attributes: true, childList: true }); } catch (e) {}

  // the first name on the button (auth.js writes the full name into #nav-user-name)
  function showName() {
    var full = (newName.textContent || '').trim();
    var first = full.indexOf('@') > 0 ? full.split('@')[0] : full.split(/\s+/)[0];
    firstName.textContent = first || 'Me';
    meBtn.title = full;
    if (typeof fit === 'function') fit();
  }
  showName();
  try { new MutationObserver(showName).observe(newName, { childList: true, characterData: true, subtree: true }); } catch (e) {}

  // Tech Bucks balance: shown to students on pages that load techbucks.js (techbucks.js may load after this file)
  var bucksOn = false;
  function hookBucks() {
    if (bucksOn || !window.TechBucks || typeof window.TechBucks.subscribe !== 'function') return;
    bucksOn = true;
    window.TechBucks.subscribe(function (s) {
      var show = !!(s && s.ok && typeof s.balance === 'number' && window.TechBucks.isStudent && window.TechBucks.isStudent());
      bucks.hidden = !show;
      if (show) { bucks.textContent = '🪙 ' + s.balance; bucks.title = 'You have ' + s.balance + ' Tech Bucks'; }
    });
  }
  hookBucks();
  if (!bucksOn) {
    document.addEventListener('DOMContentLoaded', hookBucks);
    window.addEventListener('load', hookBucks);
  }

  // ── View as student ──
  // Who gets the switch: the real teachers (the owner, or anyone the owner added). While the student view is on, a
  // yellow bar at the bottom of every page says so and switches back. The menu item and the bar only appear after
  // sign-in, so a student never sees either.
  var svBar = null;
  function showStudentBar() {
    if (svBar) return;
    svBar = el('div', { id: 'tt-sv-bar', role: 'status' }, [
      el('span', {}, ['👀 Student view', el('span', { class: 'tt-sv-long', text: ': this is what your students see' })])
    ]);
    var back = el('button', { type: 'button', text: 'Back to teacher view' });
    back.addEventListener('click', function () { setStudentView(false); });
    svBar.appendChild(back);
    (document.body || document.documentElement).appendChild(svBar);
  }
  var OWNER_EMAIL = 'ncapellini@hhh.k12.ny.us';
  function realTeacher(user) {
    var email = String((user && user.email) || '').toLowerCase();
    if (!email) return Promise.resolve(false);
    if (email === OWNER_EMAIL) return Promise.resolve(true);
    try {
      if (window.TeacherRole && window.TeacherRole.realCheck) return Promise.resolve(window.TeacherRole.realCheck(firebase.firestore(), user)).then(function (r) { return !!(r && r.isTeacher); }, function () { return false; });
      if (firebase.firestore) return firebase.firestore().collection('teachers').doc(email).get().then(function (s) { return !!(s && s.exists); }, function () { return false; });
    } catch (e) {}
    return Promise.resolve(false);
  }
  var svHooked = false;
  function hookStudentView() {
    if (svHooked) return;
    try { if (!window.firebase || !firebase.apps || !firebase.apps.length || !firebase.auth) return; } catch (e) { return; }
    svHooked = true;
    firebase.auth().onAuthStateChanged(function (user) {
      var email = String((user && user.email) || '').toLowerCase();
      svEmail = '';
      svItems.forEach(function (b) { b.hidden = true; });
      if (!email) return;
      var on = window.TTStudentView.active(email);
      if (on) { svEmail = email; showStudentBar(); }   // the switch back is always there, even if the check below is slow
      realTeacher(user).then(function (isT) {
        if (!isT) return;
        svEmail = email;
        svItems.forEach(function (b) { b.hidden = on; });
        fit();
      });
    });
  }
  hookStudentView();
  if (!svHooked) {
    document.addEventListener('DOMContentLoaded', hookStudentView);
    window.addEventListener('load', hookStudentView);
  }
})();
