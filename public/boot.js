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

  var shownKind = '';

  window.__showFatal = function (kind, detail) {
    if (kind !== 'loop') crashReport('fatal', kind, detail, '', ''); // the "keeps closing" card is counted by its own load ping
    var card = $('fatal');
    if (!card || shown) return;
    shown = true;
    shownKind = kind;
    var k = kind === 'loop' ? loopCard() : KINDS[kind] || KINDS.crash;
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
    if (reload) {
      reload.addEventListener('click', function () {
        // "Try anyway": one more load; if that one dies too the card is back at once (a load started this way counts double)
        if (shownKind === 'loop') {
          try {
            localStorage.setItem('cs-loop-try', String(Date.now()));
          } catch (e) {}
        }
        // (a file that was missing is asked for afresh first: the browser may have kept the "not found")
        if (shownKind === 'files' || shownKind === 'model') askAgain('', function () { location.reload(); });
        else location.reload();
      });
    }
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
      // a browser driven by a test tool (Playwright, Puppeteer, Selenium) is not a player: it sends nothing unless asked (?stats=1), so the numbers are real players'
      if (n.webdriver === true) return force === '1';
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
  function crashReport(kind, fatal, message, where, stack, repeat) {
    try {
      if (reportsSent >= 5 || !reportingOn()) return;
      var frames = framesOf(stack);
      if (kind === 'promise' && !frames.length) return; // a rejection that never touched the game's own files is not ours
      var msg = scrub(message, 200);
      // Cloudflare's Web Analytics beacon (static.cloudflareinsights.com/beacon.min.js) is not the game: a blocked or failed one says nothing about it
      if (/beacon\.min\.js|cloudflareinsights/i.test(msg + ' ' + (where || '') + ' ' + String(stack || ''))) return;
      if (kind === 'js') lastJsMessage = msg;
      if (kind === 'fatal' && fatal === 'crash' && msg === lastJsMessage) return; // the error event already said it
      var site = where || frames[0] || '';
      var key = kind + '|' + fatal + '|' + msg + '|' + site;
      if (reportsSeen[key] && !repeat) return;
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

  // ---- How far each load got, and the load counts (README "Load counts" and "Crash reports", worker/index.ts handleLoad). A phone that kills the page's web
  // process (out of memory, a graphics crash) says nothing before it dies, so it is counted from the outside, two ways:
  //  1. one tiny ping when a load starts, one when it reaches Ready (or shows the "can't start" card: failed), one when it is left before either (the
  //     visitor closed it, or went away): the loads that started and sent none of the three are the ones that were lost (README, scripts/crash-summary.mjs);
  //  2. the next load of the page says where the last one stopped: each load keeps the step it has reached (window.__catStage, our own labels: html, first,
  //     main, gl, renderer, strip-7, tail-21, warm, alive, ready) in local storage under a random id, and holds a Web Lock named after that id while it lives.
  //     A later load that finds an earlier one that did not reach ready, was not left normally (pagehide) and whose lock is gone reports it once as lost, with
  //     the step: "the page was lost while loading, after: strip-7". (iOS drops session storage when it kills a page's web process, so this is local
  //     storage; the lock is what tells a killed page from another tab that is still loading. Without Web Locks a load silent for 30 s counts as lost.)
  var LOAD_URL = '/api/load';
  try {
    LOAD_URL = new URL('api/load', document.currentScript.src).href;
  } catch (e) {}
  var LOADS_KEY = 'cs-loads';
  var bootAt = Date.now();
  var loadId = '';
  var loadEnded = false;
  var loadPinged = {};
  var lockRelease = null;

  function loadSeconds() {
    return typeof performance !== 'undefined' && performance.now ? performance.now() / 1000 : (Date.now() - bootAt) / 1000;
  }
  /** The same buckets as the stats' "time to Ready". */
  function loadBucket(s) {
    return s < 3 ? '0-3s' : s < 6 ? '3-6s' : s < 10 ? '6-10s' : s < 20 ? '10-20s' : s < 40 ? '20-40s' : '40s+';
  }
  function newLoadId() {
    try {
      var a = new Uint8Array(6);
      crypto.getRandomValues(a);
      return Array.prototype.map.call(a, function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('');
    } catch (e) {
      return Date.now().toString(16); // no Math.random: the check pins the game's random stream
    }
  }

  /** A tiny anonymous ping: `ev` is start, ready, failed or left. Same rules as the crash reports (reportingOn); only the family, the version and the device kind. */
  function loadPing(ev) {
    try {
      if (loadPinged[ev] || !reportingOn()) return;
      loadPinged[ev] = 1;
      var fam = family();
      navigator.sendBeacon(
        LOAD_URL,
        JSON.stringify({
          s: 1,
          ev: ev,
          ver: EXTRAS.version ? GAME_VERSION : '',
          dev: EXTRAS.device ? deviceClass() : '',
          br: fam[0],
          os: fam[1],
          t: ev !== 'start' && ev !== 'loop' && EXTRAS.phase ? loadBucket(loadSeconds()) : '',
        })
      );
    } catch (e) {}
  }

  /** The stored records of the last few loads, newest first: { id, st: step reached, ok: 0 open | 1 finished | 2 reported lost, hid: was in the background, t: last time it wrote, v: game version, tr: started with "Try anyway" }. */
  function loadsRead() {
    var out = [];
    try {
      var a = JSON.parse(localStorage.getItem(LOADS_KEY) || '[]');
      for (var i = 0; Array.isArray(a) && i < a.length && out.length < 6; i++) {
        var r = a[i];
        if (r && typeof r.id === 'string' && /^[0-9a-f]{1,16}$/.test(r.id) && typeof r.st === 'string') {
          out.push({
            id: r.id,
            st: /^[a-z0-9-]{1,24}$/.test(r.st) ? r.st : 'unknown',
            ok: r.ok === 1 || r.ok === 2 ? r.ok : 0,
            hid: r.hid === 1 ? 1 : 0,
            t: typeof r.t === 'number' ? r.t : 0,
            v: typeof r.v === 'string' && /^[0-9a-z]{1,16}$/i.test(r.v) ? r.v : '',
            tr: r.tr === 1 ? 1 : 0,
          });
        }
      }
    } catch (e) {}
    return out;
  }
  /** Changes one record (read fresh each time, so two tabs do not overwrite each other's); `isNew` adds it first. */
  function loadUpdate(id, patch, isNew) {
    try {
      var recs = loadsRead();
      var rec = null;
      for (var i = 0; i < recs.length; i++) if (recs[i].id === id) rec = recs[i];
      if (!rec) {
        if (!isNew) return;
        rec = { id: id, st: 'html', ok: 0, hid: 0, t: 0, v: '', tr: 0 };
        recs.unshift(rec);
      }
      for (var k in patch) rec[k] = patch[k];
      rec.t = Date.now();
      localStorage.setItem(LOADS_KEY, JSON.stringify(recs.slice(0, 6)));
    } catch (e) {}
  }

  function holdLock() {
    try {
      if (!navigator.locks || !navigator.locks.request) return;
      var p = navigator.locks.request('cs-load-' + loadId, function () {
        return new Promise(function (resolve) {
          lockRelease = resolve;
        });
      });
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  function releaseLock() {
    if (lockRelease) lockRelease();
    lockRelease = null;
  }

  /** The names of the Web Locks held right now by pages of this site (cs-load-<id> for each load that is still alive); null when the browser cannot say. */
  function heldLocks(done) {
    try {
      if (navigator.locks && navigator.locks.query) {
        navigator.locks.query().then(
          function (q) { done((q && q.held ? q.held : []).map(function (h) { return h && h.name; })); },
          function () { done(null); }
        );
        return;
      }
    } catch (e) {}
    done(null);
  }
  /** Is the page of this earlier load gone? Its lock is not held; without Web Locks: it has been silent for 30 s. */
  function isGone(r, held) {
    return held ? held.indexOf('cs-load-' + r.id) < 0 : Date.now() - r.t >= 30000;
  }

  /** Earlier loads that did not finish and whose page is gone are reported once each as lost, with the step they had reached. */
  function reportLost(prev, held) {
    prev.forEach(function (r) {
      if (r.ok !== 0 || !isGone(r, held)) return;
      loadUpdate(r.id, { ok: 2 });
      crashReport('fatal', 'crash', 'the page was lost while loading, after: ' + r.st + (r.hid ? ' (the page was in the background)' : ''), '', '', true);
    });
  }

  // ---- The "keeps closing" card (README "Load counts"). A device whose page dies while loading, again and again (an iPhone whose web process is killed, a
  // desktop whose graphics driver crashes) reloads and dies in a loop that the browser ends only with its own "a problem repeatedly occurred" page. The records
  // above are how it is seen: two loads in a row that died (not finished, not left normally, not in the background, and whose page is gone) within five
  // minutes, on this game version, and the third load does not start the game: it shows the card instead (the game's module waits for window.__catGate,
  // which is never opened then). Another tab that is still loading (its lock is held), a tab that was in the background, a cleanly closed one and the
  // current load never count. "Try anyway" loads once more: if that dies too, the card is back at once. Only local storage is read and written; the one
  // thing sent is the "loop" load ping (no id). On a local server (the dev server, the PR check) it is off unless asked with ?loop=1.
  var LOOP_DEATHS = 2;
  var LOOP_WINDOW = 300000;
  var gateOpen = null;
  var loopShown = false; // the card took this load's place: later stage marks of the early modules must not reopen its record
  var gateTimer = 0;
  if (typeof Promise === 'function') {
    window.__catGate = new Promise(function (resolve) {
      gateOpen = resolve;
    });
    // never hold the game back for long: if the decision does not come, the game starts
    gateTimer = setTimeout(function () {
      gateOpen(true);
    }, 2000);
  }
  function openGate() {
    clearTimeout(gateTimer);
    if (gateOpen) gateOpen(true);
  }
  function isLocalHost() {
    return /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/.test(location.hostname);
  }
  function loopOn() {
    try {
      return !isLocalHost() || new URLSearchParams(location.search).get('loop') === '1';
    } catch (e) {
      return false;
    }
  }
  /** How many of the earlier loads, newest first, died in a row: 2 for a load that was started with "Try anyway" and died. */
  function loopDeaths(prev, held) {
    var n = 0;
    var now = Date.now();
    for (var i = 0; i < prev.length; i++) {
      var r = prev[i];
      if (r.ok === 1) break; // a load that finished, or was left normally, ends the run
      if (r.ok === 0 && !isGone(r, held)) continue; // another tab that is still loading
      if (r.hid) continue; // died in the background: not a crash loop
      if (now - r.t > LOOP_WINDOW || r.v !== GAME_VERSION.slice(0, 16)) break;
      n += r.tr ? LOOP_DEATHS : 1;
    }
    return n;
  }
  function loopCard() {
    var d = deviceClass();
    return d === 'phone' || d === 'tablet'
      ? {
          title: "This device can't run Smoking Cat yet",
          text: 'The game keeps closing on this device. Smoking Cat is built for computers: open catsmoke.lou.zone on a desktop or laptop (Chrome, Edge, Firefox or Safari).',
          button: 'Try anyway',
        }
      : {
          title: "This browser can't run Smoking Cat yet",
          text: 'The game keeps closing in this browser. Try another browser, or update your graphics driver.',
          button: 'Try anyway',
        };
  }
  function showLoopCard() {
    // this load is over (it is not a death of its own, and not Ready), and the game does not start: the gate stays shut
    clearTimeout(gateTimer);
    loopShown = true;
    loadEnded = true;
    if (EXTRAS.phase && loadId) loadUpdate(loadId, { st: 'loop', ok: 1 });
    releaseLock();
    loadPing('loop');
    var show = function () {
      window.__showFatal('loop');
    };
    // the card is in the page's HTML: wait for the parser if it has not got there (readystatechange, not DOMContentLoaded: the game's module is held back)
    if (document.readyState === 'loading') {
      document.addEventListener('readystatechange', function once() {
        if (document.readyState === 'loading') return;
        document.removeEventListener('readystatechange', once);
        show();
      });
    } else show();
  }

  window.__catStage = function (name) {
    if (loopShown) return;
    var st = String(name).slice(0, 24);
    if (EXTRAS.phase && loadId) loadUpdate(loadId, { st: st, ok: st === 'ready' || st === 'failed' ? 1 : 0 });
    if (st === 'ready' || st === 'failed') {
      loadEnded = true;
      releaseLock();
    }
    if (st === 'ready' || st === 'failed') loadPing(st);
  };
  var previousLoads = EXTRAS.phase ? loadsRead() : [];
  var triedAnyway = false;
  try {
    var tv = localStorage.getItem('cs-loop-try');
    if (tv) {
      localStorage.removeItem('cs-loop-try');
      triedAnyway = Date.now() - Number(tv) < 60000;
    }
  } catch (e) {}
  if (EXTRAS.phase) {
    loadId = newLoadId();
    loadUpdate(loadId, { v: GAME_VERSION.slice(0, 16), tr: triedAnyway ? 1 : 0 }, true);
    holdLock();
    heldLocks(function (held) {
      var deaths = loopOn() ? loopDeaths(previousLoads, held) : 0;
      reportLost(previousLoads, held);
      if (deaths >= LOOP_DEATHS) showLoopCard();
      else openGate();
    });
  } else openGate();
  loadPing('start');
  window.addEventListener('pagehide', function () {
    if (EXTRAS.phase && loadId && !loadEnded) loadUpdate(loadId, { ok: 1 });
    if (!loadEnded) loadPing('left');
  });
  document.addEventListener('visibilitychange', function () {
    if (EXTRAS.phase && loadId && !loadEnded && document.visibilityState === 'hidden') loadUpdate(loadId, { hid: 1 });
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

  // Asks the server afresh for the game's files that were not there, past the browser's own memory, then calls `then`. While the site switches versions
  // a page can ask for a file that this corner of the network does not have yet; a "not found" the browser kept (until 12-29 the site told it to keep one
  // for a year) is read back by a plain reload, and the game stays broken until the next version.
  function askAgain(url, then) {
    var urls = url ? [url] : [];
    try {
      var seen = performance.getEntriesByType('resource');
      for (var i = 0; i < seen.length; i++) {
        var n = seen[i].name;
        // (no status at all: an old browser, or no answer)
        if ((!seen[i].responseStatus || seen[i].responseStatus >= 400) && ownFile(n) && /\/(assets|models)\//.test(n) && urls.indexOf(n) < 0) urls.push(n);
      }
    } catch (e) {}
    var left = urls.length;
    var over = false;
    function done() {
      if (over) return;
      over = true;
      then();
    }
    function one() {
      if (--left <= 0) done();
    }
    if (!left || typeof fetch !== 'function') return done();
    setTimeout(done, 10000);
    for (var j = 0; j < urls.length; j++) fetch(urls[j], { cache: 'reload' }).then(one, one);
  }

  // A file of the game didn't download (or came back as the wrong type): reload by itself (a deploy replaces the hashed files, so a page that was open
  // across one needs the new page), at once and then twice more with a wait (a deploy takes a moment to reach everywhere), then say so.
  var RELOAD_WAITS = [0, 2500, 6000];
  var reloading = false;
  function filesFailed(url) {
    if (reloading) return;
    var online = navigator.onLine !== false;
    try {
      var tried = Number(sessionStorage.getItem('cs-reload')) || 0;
      if (online && tried < RELOAD_WAITS.length) {
        sessionStorage.setItem('cs-reload', String(tried + 1));
        reloading = true;
        setTimeout(function () {
          askAgain(url, function () { location.reload(); });
        }, RELOAD_WAITS[tried]);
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
