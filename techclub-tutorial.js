// Tech Club tutorial player (window.TCTutorial). Used by techclub-build.html and techclub-code.html.
//
// It shows ONE screen at a time (like a wizard): a progress bar, "Step 3 of 13", a title, the content of
// that screen, and big Back / Next buttons in a bar at the bottom. The pages give it a list of screens.
//
//   TCTutorial.start({ page, uid, root, screens, first, confirmText, topExtra })
//     topExtra(st, screen) (optional) returns an element drawn between the progress bar and the card on every screen (the micro:bit page uses it for the 4-step bar), or null.
//
//   A screen is { id, aliases: [ids a #hash may use], title, icon, aside, ind(st), pct(st), render(body, ctx),
//                 gate(st), gateMsg, onTick(st), guard(st), prev(st), next(st), nextLabel, nextHref, backLabel }
//     - gate(st)      false = the Next button waits (for example until the boxes are ticked)
//     - guard(st)     null, or { to: id, msg } = "not open yet, go to that screen instead"
//     - aside         true = a side screen (like "When something goes wrong"): Back returns to the screen before
//
// Progress is saved in this browser only (localStorage key "techclub-progress-<uid>"). If the browser will not
// store it (private window), everything still works while the page is open. Nothing is sent anywhere.
// All text goes in with textContent. No HTML strings.
(function () {
  'use strict';

  var KEY = 'techclub-progress-';

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function readAll(uid) {
    try {
      var r = JSON.parse(localStorage.getItem(KEY + uid) || '{}');
      return r && typeof r === 'object' && !Array.isArray(r) ? r : {};
    } catch (e) { return {}; }
  }
  function writeAll(uid, obj) {
    try { localStorage.setItem(KEY + uid, JSON.stringify(obj)); return true; } catch (e) { return false; }
  }
  function cleanFlags(o) {
    var out = {};
    if (o && typeof o === 'object') Object.keys(o).slice(0, 400).forEach(function (k) { if (o[k] === true && /^[\w-]{1,40}$/.test(k)) out[k] = true; });
    return out;
  }

  // The helper (techclub-helper.js) makes its own button. Click it if it is there.
  function openHelper() {
    var b = document.getElementById('ch-btn');
    if (b && !b.hidden && b.getAttribute('aria-expanded') !== 'true') b.click();
    else if (b && b.getAttribute('aria-expanded') === 'true') { var i = document.getElementById('ch-input'); if (i) i.focus(); }
  }

  // The "Stuck? Try these" box. moves: 3 short sentences. Used on every step and check screen.
  function stuckPanel(moves, opts) {
    opts = opts || {};
    var d = el('details', 'tut-stuck');
    if (opts.open) d.open = true;
    d.appendChild(el('summary', null, '🆘 Stuck? Try these'));
    var ol = el('ol', 'tut-moves');
    moves.forEach(function (m) { ol.appendChild(el('li', null, m)); });
    d.appendChild(ol);
    var peer = el('p', 'tut-peer', '👥 Still stuck? Ask a club member nearby. Tell them what you tried and what happened.');
    d.appendChild(peer);
    var row = el('div', 'tut-stuck-row');
    var hb = el('button', 'btn alt tut-small', '💬 Open the Club Helper'); hb.type = 'button';
    hb.addEventListener('click', openHelper);
    var tr = el('a', 'btn alt tut-small', '🔧 When something goes wrong'); tr.href = '#trouble';
    row.appendChild(hb); row.appendChild(tr);
    d.appendChild(row);
    return d;
  }

  function start(cfg) {
    var page = cfg.page, uid = cfg.uid || 'anon', root = cfg.root, screens = cfg.screens, first = cfg.first || screens[0].id;
    var byId = {}, lookup = {};
    screens.forEach(function (s) {
      byId[s.id] = s;
      lookup[s.id] = { screen: s, anchor: '' };
    });
    screens.forEach(function (s) {
      (s.aliases || []).forEach(function (a) { if (!lookup[a]) lookup[a] = { screen: s, anchor: a }; });
    });

    var saved = readAll(uid)[page] || {};
    var st = { cur: typeof saved.cur === 'string' && byId[saved.cur] && !byId[saved.cur].aside ? saved.cur : first, ticks: cleanFlags(saved.ticks), done: cleanFlags(saved.done) };
    var storageOk = true;
    function save() {
      var all = readAll(uid);
      all[page] = { cur: st.cur, ticks: st.ticks, done: st.done };
      if (!writeAll(uid, all)) storageOk = false;
      if (warn) warn.hidden = storageOk;
    }

    // ── the frame ──
    while (root.firstChild) root.removeChild(root.firstChild);
    root.classList.add('tut');
    document.body.classList.add('tut-on');
    var top = el('div', 'tut-top');
    var ind = el('div', 'tut-ind'); ind.id = 'tut-ind';
    top.appendChild(ind);
    if (cfg.allLink) { var al = el('a', 'tut-all', cfg.allLink.text); al.href = '#' + cfg.allLink.id; al.id = 'tut-all'; top.appendChild(al); }
    var prog = el('div', 'tut-prog'); prog.setAttribute('role', 'progressbar'); prog.setAttribute('aria-valuemin', '0'); prog.setAttribute('aria-valuemax', '100'); prog.id = 'tut-prog';
    var fill = el('div', 'tut-fill'); prog.appendChild(fill);
    var card = el('section', 'tut-card'); card.id = 'tut-card'; card.setAttribute('aria-labelledby', 'tut-title');
    var head = el('div', 'tut-head');
    var icon = el('span', 'tut-icon'); icon.setAttribute('aria-hidden', 'true');
    var title = el('h2', 'tut-title'); title.id = 'tut-title'; title.tabIndex = -1;
    head.appendChild(icon); head.appendChild(title);
    var body = el('div', 'tut-body'); body.id = 'tut-body';
    card.appendChild(head); card.appendChild(body);
    var foot = el('div', 'tut-foot');
    var restart = el('button', 'link-btn', 'Start over'); restart.type = 'button'; restart.id = 'tut-restart';
    foot.appendChild(restart);
    var warn = el('p', 'tip tut-warn', 'This browser will not keep your place. It still works while this page is open.'); warn.hidden = true;
    foot.appendChild(warn);
    var live = el('div', 'ch-sr'); live.id = 'tut-live'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite');
    var bar = el('nav', 'tut-bar'); bar.id = 'tut-bar'; bar.setAttribute('aria-label', 'Back and Next');
    var barIn = el('div', 'tut-bar-in');
    var back = el('button', 'btn alt tut-back', '← Back'); back.type = 'button'; back.id = 'tut-back';
    var next = el('button', 'btn tut-next', 'Next →'); next.type = 'button'; next.id = 'tut-next';
    barIn.appendChild(back); barIn.appendChild(next); bar.appendChild(barIn);
    var extraBox = el('div', 'tut-extra'); extraBox.id = 'tut-extra';
    root.appendChild(top); root.appendChild(prog); root.appendChild(extraBox); root.appendChild(card); root.appendChild(foot); root.appendChild(live); root.appendChild(bar);

    var cur = null, lastMain = st.cur;

    // ── what a screen's render() can use ──
    function makeCtx(host, scr) {
      var ctx = {
        st: st,
        go: go,
        link: function (text, id, cls) { var a = el('a', cls || 'btn alt', text); a.href = '#' + id; return a; },
        tickBox: function (list, key, content) {
          var li = el('li'), lab = el('label'), inp = el('input'); inp.type = 'checkbox'; inp.checked = !!st.ticks[key];
          inp.setAttribute('data-key', key);
          var sp = el('span');
          if (typeof content === 'string') sp.textContent = content; else if (content) sp.appendChild(content);
          inp.addEventListener('change', function () {
            if (inp.checked) st.ticks[key] = true; else delete st.ticks[key];
            if (scr && scr.onTick) scr.onTick(st);
            save(); refreshNav();
          });
          lab.appendChild(inp); lab.appendChild(sp); li.appendChild(lab); list.appendChild(li);
          return inp;
        },
        stuck: stuckPanel,
        gateHint: function () { var g = el('p', 'tut-gate', scr && scr.gateMsg || ''); g.setAttribute('data-gate', '1'); return g; },
        openHelper: openHelper
      };
      return ctx;
    }

    function titleOf(s) { return typeof s.title === 'function' ? s.title(st) : s.title; }

    function refreshNav() {
      if (!cur) return;
      var ok = !cur.gate || cur.gate(st);
      var p = cur.aside ? lastMain : (cur.prev ? cur.prev(st) : null);
      back.disabled = !p;
      back.textContent = cur.aside ? '← Back to my step' : (cur.backLabel || '← Back');
      if (cur.nextHref) { next.disabled = false; next.textContent = cur.nextLabel || 'Next →'; }
      else {
        var n = cur.next ? cur.next(st) : null;
        next.disabled = !n || !ok || !!cur.aside;
        next.textContent = cur.nextLabel ? (typeof cur.nextLabel === 'function' ? cur.nextLabel(st) : cur.nextLabel) : 'Next →';
      }
      var hints = body.querySelectorAll('[data-gate]');
      for (var i = 0; i < hints.length; i++) hints[i].hidden = ok;
      var oks = body.querySelectorAll('[data-gate-ok]');
      for (i = 0; i < oks.length; i++) oks[i].hidden = !ok;
    }

    function scrollTop() {
      var r = root.getBoundingClientRect(), nav = document.querySelector('.topnav');
      var fixedNav = nav && getComputedStyle(nav).position === 'fixed';
      window.scrollTo(0, Math.max(0, r.top + (window.pageYOffset || 0) - (fixedNav ? 76 : 12)));
    }

    function show(scr, o) {
      o = o || {};
      cur = scr;
      if (!scr.aside) { st.cur = scr.id; lastMain = scr.id; save(); }
      ind.textContent = scr.ind ? scr.ind(st) : '';
      while (extraBox.firstChild) extraBox.removeChild(extraBox.firstChild);
      if (cfg.topExtra) { var xe = null; try { xe = cfg.topExtra(st, scr); } catch (e) { xe = null; } if (xe) extraBox.appendChild(xe); }
      var pc = scr.pct ? Math.max(0, Math.min(100, Math.round(scr.pct(st)))) : 0;
      fill.style.width = pc + '%';
      prog.setAttribute('aria-valuenow', String(pc));
      prog.setAttribute('aria-valuetext', scr.ind ? scr.ind(st) : pc + ' percent');
      icon.textContent = scr.icon || '';
      title.textContent = titleOf(scr);
      title.setAttribute('data-screen', scr.id);
      card.setAttribute('data-screen', scr.id);
      while (body.firstChild) body.removeChild(body.firstChild);
      if (o.notice) { var nt = el('p', 'tut-notice', o.notice); nt.setAttribute('role', 'status'); body.appendChild(nt); }
      scr.render(body, makeCtx(body, scr));
      if (scr.gateMsg && !body.querySelector('[data-gate]')) { var gm = el('p', 'tut-gate', scr.gateMsg); gm.setAttribute('data-gate', '1'); body.appendChild(gm); }
      refreshNav();
      live.textContent = '';
      var msg = (scr.ind ? scr.ind(st) + '. ' : '') + titleOf(scr) + (o.notice ? '. ' + o.notice : '');
      setTimeout(function () { live.textContent = msg; }, 30);
      try { title.focus({ preventScroll: true }); } catch (e) { title.focus(); }
      if (o.anchor) {
        var a = body.querySelector('[data-anchor="' + o.anchor + '"]');
        if (a) { try { a.scrollIntoView({ block: 'start' }); } catch (e) { /* ignore */ } return; }
      }
      scrollTop();
    }

    function setHash(id, replace) {
      try {
        if (replace) history.replaceState(null, '', '#' + id);
        else location.hash = id;
      } catch (e) { /* ignore */ }
    }
    function go(id) {
      if (location.hash === '#' + id) route(false); else setHash(id, false);
    }

    var routed = false;
    function route(initial) {
      var raw = '';
      try { raw = decodeURIComponent(String(location.hash || '').replace(/^#/, '')); } catch (e) { raw = ''; }
      var t = raw && Object.prototype.hasOwnProperty.call(lookup, raw) ? lookup[raw] : null;
      var scr, anchor = '', notice = '';
      if (t) { scr = t.screen; anchor = t.anchor; }
      else { scr = byId[st.cur] || byId[first]; }
      var g = scr.guard ? scr.guard(st) : null;
      if (g && byId[g.to]) { scr = byId[g.to]; notice = g.msg || ''; anchor = ''; }
      show(scr, { initial: !!initial && !t, notice: notice, anchor: anchor });
      if (!t || scr.id !== raw) setHash(scr.id, true);
      routed = true;
    }

    // ── buttons and keys ──
    back.addEventListener('click', function () {
      if (!cur || back.disabled) return;
      var p = cur.aside ? lastMain : (cur.prev ? cur.prev(st) : null);
      if (p) go(p);
    });
    next.addEventListener('click', function () {
      if (!cur || next.disabled) return;
      if (cur.nextHref) { window.location.href = cur.nextHref; return; }
      var n = cur.next ? cur.next(st) : null;
      if (n) go(n);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      var t = ev.target, tag = t && t.tagName ? t.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button' || tag === 'a' || tag === 'summary') return;
      if (t && t.closest && t.closest('#ch-panel')) return;
      var panel = document.getElementById('ch-panel');
      if (panel && !panel.hidden) return;
      if (ev.key === 'ArrowRight' || ev.key === 'Enter') { if (!next.disabled) { ev.preventDefault(); next.click(); } }
      else if (ev.key === 'ArrowLeft') { if (!back.disabled) { ev.preventDefault(); back.click(); } }
    });
    window.addEventListener('hashchange', function () { route(false); });

    restart.addEventListener('click', function () {
      var ok = true;
      try { ok = window.confirm(cfg.confirmText || 'Start over? Your ticks will be cleared.'); } catch (e) { ok = true; }
      if (!ok) return;
      st.ticks = {}; st.done = {}; st.cur = first; lastMain = first;
      save();
      go(first);
    });

    // First screen. Probe the storage once so the note shows right away if it is blocked.
    save();
    route(true);

    return {
      go: go,
      state: function () { return st; },
      current: function () { return cur && cur.id; },
      // All the text of every screen (for tests): each screen is drawn into a hidden box.
      textOfAll: function () {
        var out = [];
        screens.forEach(function (s) {
          var d = el('div');
          try { s.render(d, makeCtx(d, s)); } catch (e) { d.textContent = 'RENDER ERROR ' + e.message; }
          out.push({ id: s.id, text: (titleOf(s) + ' | ' + (s.ind ? s.ind(st) : '') + ' | ' + d.textContent).replace(/\s+/g, ' ') });
        });
        return out;
      },
      ids: function () { return Object.keys(lookup); }
    };
  }

  window.TCTutorial = { start: start, stuckPanel: stuckPanel, openHelper: openHelper };
})();
