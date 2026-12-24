// A "⛶ Full screen" button for the space games (Moon Mission, Mars Mission, The Lost City).
// It sits in the game's top bar next to Pause and puts the game area (#play: the bar, the game and the touch buttons) in full
// screen. The games already resize themselves when the window changes size, so the game simply gets bigger. Press the button
// again (or Esc) to leave full screen. Browsers that cannot do it (iPhone Safari) never see the button.
(function () {
  'use strict';
  var play = document.getElementById('play'), pause = document.getElementById('btn-pause');
  if (!play || !pause) return;
  var canFs = !!(play.requestFullscreen || play.webkitRequestFullscreen) && (document.fullscreenEnabled !== false || document.webkitFullscreenEnabled);
  if (!canFs) return;

  var css = document.createElement('style');
  css.textContent =
    '#play:fullscreen,#play:-webkit-full-screen{background:#0a000f;overflow:auto;padding:8px;box-sizing:border-box;width:100%;height:100%}' +
    '#play:fullscreen #stage-box,#play:-webkit-full-screen #stage-box{margin-left:auto;margin-right:auto}';
  document.head.appendChild(css);

  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'hudbtn'; btn.id = 'btn-fs';
  pause.parentNode.insertBefore(btn, pause);

  function current() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  var savedY = 0;
  function label() {
    var on = current() === play;
    btn.textContent = on ? '✕ Exit full screen' : '⛶ Full screen';
    btn.setAttribute('aria-label', on ? 'Leave full screen' : 'Play in full screen');
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function refocus() {                                   // keep the arrow keys going to the game
    var c = document.getElementById('game');
    if (c) { try { c.focus({ preventScroll: true }); } catch (e) { c.focus(); } }
  }
  btn.addEventListener('click', function () {
    if (current()) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      return;
    }
    savedY = window.scrollY;
    window.scrollTo(0, 0);                               // the games measure the page from the top: start there
    var req = play.requestFullscreen || play.webkitRequestFullscreen;
    try {
      var p = req.call(play);
      if (p && p.catch) p.catch(function () { window.scrollTo(0, savedY); });
    } catch (e) { window.scrollTo(0, savedY); }
  });
  function changed() {
    label();
    if (!current()) window.scrollTo(0, savedY);
    window.dispatchEvent(new Event('resize'));          // let the game resize now (some browsers are slow to send it)
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 250);
    refocus();
  }
  document.addEventListener('fullscreenchange', changed);
  document.addEventListener('webkitfullscreenchange', changed);
  label();
})();
