/* Smoking Cat Simulator: runs before the game's own code (a classic script in <head>, never bundled).
   It owns the "the game can't start" card (#fatal in index.html), so a broken load is never a silent, endless
   "Loading the Strip…": the game's files failing to download (a dropped connection, or a deploy that replaced
   the files while the page was open), the game's code throwing while it starts, no WebGL, or Lou's model missing.
   The game's own code reports through src/fatal.ts, which calls window.__showFatal. */
(function () {
  'use strict';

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
    crashReport('fatal', kind, detail, '', '');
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

  // ---- Crash reports (README "Crash reports", worker/index.ts). When the game's own code throws or the game can't start,
  // one small anonymous report goes to /api/error: what failed (the message, and the first frames as file paths and line
  // numbers), the game version, the kind of device, the browser and system family (like "chrome" and "windows", not the
  // user agent), the graphics setting, the graphics card maker and where in the load the page was. No IP address, ID or
  // cookie is stored. Same rules as the stats: Do Not Track, Global Privacy Control or ?stats=0 send nothing, a local
  // server (the dev server, the PR check) sends nothing unless asked with ?stats=1. At most 5 per page; the same one once.
  var REPORT_URL = '/api/error';
  try {
    REPORT_URL = new URL('api/error', document.currentScript.src).href;
  } catch (e) {}
  var GAME_VERSION = '';
  try {
    GAME_VERSION = document.querySelector('meta[name="cs-version"]').content;
  } catch (e) {}
  var reportsSent = 0;
  var reportsSeen = {};
  var lastJsMessage = '';
  // Besides the error text, the browser family, the system family and the graphics card maker, a report carries these five extras. Each one is a
  // switch: false and it is neither read nor sent. README "Crash reports" and public/privacy.html list the same ones; the Worker adds the country
  // (CRASH_COUNTRY in worker/index.ts).
  var EXTRAS = { version: true, device: true, quality: true, phase: true, frames: true };

  function reportingOn() {
    try {
      var n = navigator;
      if (n.doNotTrack === '1' || window.doNotTrack === '1' || n.msDoNotTrack === '1' || n.globalPrivacyControl === true) return false;
      if (typeof n.sendBeacon !== 'function') return false;
      var force = new URLSearchParams(location.search).get('stats');
      if (force === '0') return false;
      if (/^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/.test(location.hostname)) return force === '1';
      return true;
    } catch (e) {
      return false;
    }
  }

  /** A message with web addresses cut down to their path (no host, no query), e-mail-like text gone, control characters gone, at most n characters. */
  function scrub(s, n) {
    s = String(s === null || s === undefined ? '' : s)
      .replace(/https?:\/\/[^\s'")]+/g, function (u) {
        var m = /^https?:\/\/[^\/]+(\/[^?#]*)/.exec(u);
        return m ? m[1] : '';
      })
      .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[address]')
      .replace(/[\u0000-\u001f\u007f]+/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^ | $/g, '');
    return s.slice(0, n);
  }

  /** The first three frames in the game's own files, as /assets/index-abc.js:12:345 (functions and hosts left out). */
  function framesOf(stack) {
    var out = [];
    var lines = String(stack || '').split('\n');
    for (var i = 0; i < lines.length && out.length < 3; i++) {
      var m = /(\/(?:assets|src)\/[^\s)?#:]+)(?:\?[^\s):]*)?:(\d+):(\d+)/.exec(lines[i]);
      if (m) out.push(m[1] + ':' + m[2] + ':' + m[3]);
    }
    return out;
  }

  /** Browser and system family, nothing finer (the user agent itself is neither kept nor sent). */
  function family() {
    var u = navigator.userAgent || '';
    var b = /Edg\//.test(u) ? 'edge' : /OPR\/|Opera/.test(u) ? 'other' : /Firefox\/|FxiOS\//.test(u) ? 'firefox' : /Chrome\/|CriOS\//.test(u) ? 'chrome' : /Safari\//.test(u) ? 'safari' : 'other';
    var o = /Windows/.test(u) ? 'windows' : /iPhone|iPad|iPod/.test(u) ? 'ios' : /Android/.test(u) ? 'android' : /CrOS/.test(u) ? 'chromeos' : /Mac OS X|Macintosh/.test(u) ? 'mac' : /Linux/.test(u) ? 'linux' : 'other';
    return [b, o];
  }

  function deviceClass() {
    try {
      var mq = function (q) {
        return typeof matchMedia === 'function' && matchMedia(q).matches;
      };
      if (mq('(any-pointer: fine)') || !mq('(any-pointer: coarse)')) return 'desktop';
      return Math.min(screen.width, screen.height) >= 600 ? 'tablet' : 'phone';
    } catch (e) {
      return '';
    }
  }

  /** kind: js | promise | frame | fatal. For a fatal, `fatal` is the card's kind (files, webgl, old, model, crash). */
  function crashReport(kind, fatal, message, where, stack) {
    try {
      if (reportsSent >= 5 || !reportingOn()) return;
      var frames = framesOf(stack);
      if (kind === 'promise' && !frames.length) return; // a rejection that never touched the game's own files is not ours
      var msg = scrub(message, 200);
      if (kind === 'js') lastJsMessage = msg;
      if (kind === 'fatal' && fatal === 'crash' && msg === lastJsMessage) return; // the error event already said it
      var site = where || frames[0] || '';
      var key = kind + '|' + fatal + '|' + msg + '|' + site;
      if (reportsSeen[key]) return;
      reportsSeen[key] = 1;
      var ctx = {};
      try {
        ctx = (typeof window.__catCtx === 'function' && window.__catCtx()) || {};
      } catch (e) {}
      var fam = family();
      reportsSent++;
      navigator.sendBeacon(
        REPORT_URL,
        JSON.stringify({
          s: 1,
          k: kind,
          f: fatal || '',
          msg: msg,
          src: EXTRAS.frames ? site : '',
          stack: EXTRAS.frames ? frames.join(' < ') : '',
          ver: EXTRAS.version ? GAME_VERSION : '',
          dev: EXTRAS.device ? deviceClass() : '',
          br: fam[0],
          os: fam[1],
          q: EXTRAS.quality ? ctx.q || '' : '',
          phase: EXTRAS.phase ? ctx.phase || (window.__catAlive ? 'title' : 'boot') : '',
          gpu: ctx.gpu || '',
        })
      );
    } catch (e) {}
  }

  /** For the game's own code (src/fatal.ts reportCrash): an error it caught and logged, like a frame that threw. */
  window.__catReport = function (kind, err) {
    crashReport(kind, '', err && err.message ? err.message : err, '', err && err.stack);
  };

  // Where the last load stopped. A phone that kills the page's web process (out of memory, a graphics crash) says nothing before it dies, and
  // the next load of the page is the only chance to tell: the game keeps the stage it has reached (window.__catStage, our own labels:
  // html, first, main, gl, renderer, strip-7, tail-21, warm, alive, ready) in sessionStorage, and a page that was not left by a normal unload
  // (pagehide) while still loading is reported by the next one as lost, with that stage. After "ready" nothing is reported.
  // `?trace=1` (a test build the owner opens on purpose, never sent anywhere): the stage is also shown on the screen and kept in localStorage,
  // which stays when a killed web process takes sessionStorage's page with it; the next load shows how the last few loads ended.
  var TRACE = /[?&]trace(=|&|$)/.test(location.search);
  var traceEl = null;
  var traceLog = [];
  var traceT0 = Date.now();
  function traceShow(text, bad) {
    try {
      if (!traceEl) {
        traceEl = document.createElement('div');
        traceEl.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;font:11px/1.3 monospace;color:#7f7;background:rgba(0,0,0,.78);padding:3px 6px;pointer-events:none;white-space:pre-wrap';
        (document.body || document.documentElement).appendChild(traceEl);
      }
      traceEl.style.color = bad ? '#fa6' : '#7f7';
      traceEl.textContent = text;
    } catch (e) {}
  }
  function traceNote(stage) {
    if (!TRACE) return;
    try {
      var cur = traceLog.length ? traceLog[0] : null;
      var ms = Date.now() - traceT0;
      if (cur) {
        cur.stage = String(stage).slice(0, 24);
        cur.ms = ms;
        cur.clean = stage === 'ready';
        localStorage.setItem('cs-trace', JSON.stringify(traceLog.slice(0, 8)));
      }
      var head = '#' + (cur ? cur.n : '?') + ' ' + stage + ' ' + (ms / 1000).toFixed(1) + 's';
      var earlier = traceLog.slice(1, 6).map(function (r) { return '#' + r.n + ': ' + (r.clean ? 'reached ready' : 'ended after ' + r.stage) + ' at ' + (r.ms / 1000).toFixed(1) + 's'; });
      traceShow(head + (earlier.length ? '\nearlier loads (newest first): ' + earlier.join('; ') : ''), earlier.length > 0 && !traceLog[1].clean);
    } catch (e) {}
  }
  if (TRACE) try {
    var prevTrace = JSON.parse(localStorage.getItem('cs-trace') || '[]');
    traceLog = [{ n: (prevTrace.length ? prevTrace[0].n : 0) + 1, stage: 'html', ms: 0, clean: false }].concat(prevTrace);
    traceNote('html');
  } catch (e) {}
  window.__catStage = function (name) {
    traceNote(name);
    if (!EXTRAS.phase) return;
    try {
      sessionStorage.setItem('cs-stage', String(name).slice(0, 24));
    } catch (e) {}
  };
  if (EXTRAS.phase) try {
    var prevStage = sessionStorage.getItem('cs-stage');
    var prevClean = sessionStorage.getItem('cs-clean');
    sessionStorage.setItem('cs-clean', '0');
    sessionStorage.setItem('cs-stage', 'html');
    if (prevStage && prevStage !== 'ready' && prevClean !== '1') crashReport('fatal', 'crash', 'the page was lost while loading, after: ' + prevStage, '', '');
  } catch (e) {}
  window.addEventListener('pagehide', function () {
    if (!EXTRAS.phase) return;
    try {
      sessionStorage.setItem('cs-clean', '1');
    } catch (e) {}
  });

  window.addEventListener('unhandledrejection', function (e) {
    var r = e.reason;
    crashReport('promise', '', r && r.message ? r.message : r, '', r && r.stack);
  });

  // Only a file of this page's own origin is the game's (its scripts and its stylesheet). Cloudflare injects its Web Analytics beacon
  // (static.cloudflareinsights.com) into every page, and a content blocker, Private Relay, Lockdown Mode or a blip makes it fail: that says
  // nothing about the game, and must not show "The game didn't finish loading" (12-09, an iPhone).
  function ownFile(url) {
    try {
      return new URL(url, location.href).origin === location.origin;
    } catch (e) {
      return false;
    }
  }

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
        // followed by the real import, which reports itself), and only those of this origin (not the analytics beacon).
        if ((t.tagName === 'SCRIPT' || (t.tagName === 'LINK' && /stylesheet/.test(t.rel))) && ownFile(t.src || t.href)) filesFailed(t.src || t.href);
        return;
      }
      var file = e.filename || '';
      var ours = ownFile(file) && /\/(assets|src)\//.test(file);
      if (ours) {
        var p = /^https?:\/\/[^\/]+(\/[^?#]*)/.exec(file);
        crashReport('js', '', e.message, (p ? p[1] : '') + ':' + (e.lineno || 0) + ':' + (e.colno || 0), e.error && e.error.stack);
      }
      // The game's own code threw while the page was still starting up.
      if (!window.__catAlive && ours) window.__showFatal('crash', e.message);
    },
    true
  );
})();
