/* Smoking Cat Simulator: runs before the game's own code (a classic script in <head>, never bundled).
   It owns the "the game can't start" card (#fatal in index.html), so a broken load is never a silent, endless
   "Loading the Strip…": the game's files failing to download (a dropped connection, or a deploy that replaced
   the files while the page was open), the game's code throwing while it starts, no WebGL, or Lou's model missing.
   The game's own code reports through src/fatal.ts, which calls window.__showFatal. */
(function () {
  'use strict';

  // The text size picked in the menu (src/hud.ts), in place before the first paint.
  try {
    var textSize = localStorage.getItem('smoking-cat-sim.textsize');
    if (textSize === 'large' || textSize === 'xlarge') document.documentElement.setAttribute('data-text', textSize);
  } catch (e) {}

  var KINDS = {
    files: {
      title: "The game didn't finish loading",
      text: 'Part of the game failed to download: the connection dropped, or the game was updated while this page was open. Reload to get the latest version.',
      button: 'Reload',
    },
    webgl: {
      title: "This browser can't draw the Strip",
      text: 'Smoking Cat Simulator needs WebGL 2 with hardware graphics. Turn on "Use graphics acceleration when available" in your browser settings, update the browser or the graphics driver, or open the game in a current Chrome, Edge, Firefox or Safari.',
      button: 'Try again',
    },
    old: {
      title: 'This browser is too old for the Strip',
      text: 'Smoking Cat Simulator needs a recent browser: Chrome or Edge 114, Safari 17 or Firefox 125, or newer. Update this one, or open the page in another.',
      button: 'Try again',
    },
    model: {
      title: "Lou didn't make it",
      text: "Lou's model couldn't be downloaded. Check your connection, then try again.",
      button: 'Try again',
    },
    crash: {
      title: 'Something broke',
      text: "The game hit a snag it couldn't recover from. Your saved game is untouched: reload to carry on. If it keeps happening, clearing the saved game can help.",
      button: 'Reload',
      reset: true,
    },
  };
  var SAVE_KEYS = ['smoking-cat-sim.save.v1'];
  var shown = false;

  function $(id) {
    return document.getElementById(id);
  }

  window.__showFatal = function (kind, detail) {
    var card = $('fatal');
    if (!card || shown) return;
    shown = true;
    var k = KINDS[kind] || KINDS.crash;
    $('fatal-title').textContent = k.title;
    $('fatal-text').textContent = k.text;
    var d = $('fatal-detail');
    d.textContent = detail ? String(detail).slice(0, 240) : '';
    d.hidden = !detail;
    $('fatal-reload').textContent = k.button;
    $('fatal-reset').hidden = !k.reset;
    var ts = $('title-screen');
    if (ts) ts.classList.add('is-failed');
    card.hidden = false;
    $('fatal-reload').focus();
  };

  document.addEventListener('DOMContentLoaded', function () {
    // The menu and the goals list are popovers; a browser without them would show them open for good, and throw when
    // the game tries to open them. Say what is needed instead.
    if (typeof HTMLElement.prototype.showPopover !== 'function') window.__showFatal('old');
    var reload = $('fatal-reload');
    var reset = $('fatal-reset');
    if (reload) reload.addEventListener('click', function () { location.reload(); });
    if (reset) {
      reset.addEventListener('click', function () {
        if (!window.confirm('Clear your saved game (cash, goals, cosmetics) and reload?')) return;
        try {
          for (var i = 0; i < SAVE_KEYS.length; i++) localStorage.removeItem(SAVE_KEYS[i]);
        } catch (e) {}
        location.reload();
      });
    }
  });

  // A file of the game didn't download (or came back as the wrong type): reload once by itself (a deploy replaces the
  // hashed files, so a page that was open across one needs the new page), then say so.
  function filesFailed(url) {
    var online = navigator.onLine !== false;
    try {
      if (online && sessionStorage.getItem('cs-reload') !== '1') {
        sessionStorage.setItem('cs-reload', '1');
        location.reload();
        return;
      }
    } catch (e) {}
    window.__showFatal('files', url);
  }

  window.addEventListener(
    'error',
    function (e) {
      var t = e.target;
      if (t && t !== window && t.tagName) {
        // A resource failed. Only the game's own scripts and its stylesheet matter here (a failed preload hint is
        // followed by the real import, which reports itself).
        if (t.tagName === 'SCRIPT' || (t.tagName === 'LINK' && /stylesheet/.test(t.rel))) filesFailed(t.src || t.href);
        return;
      }
      // The game's own code threw while the page was still starting up.
      if (!window.__catAlive && /\/(assets|src)\//.test(e.filename || '')) window.__showFatal('crash', e.message);
    },
    true
  );
})();
