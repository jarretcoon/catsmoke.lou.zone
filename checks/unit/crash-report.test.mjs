// Crash reports (README "Crash reports"): the Worker's POST /api/error, public/boot.js's side of it, and the graphics-maker bucket.
// Plain node --test, no browser, no network: node scripts/check.mjs runs it in shard 1, `bun run unit` runs it by hand.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import worker from '../../worker/index.ts';
import { gpuMaker } from '../../src/crashContext.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// ---------------------------------------------------------------- the Worker
function fakeEnv() {
  const points = { errors: [], stats: [] };
  return {
    points,
    env: {
      ERRORS: { writeDataPoint: (p) => points.errors.push(p) },
      STATS: { writeDataPoint: (p) => points.stats.push(p) },
      ASSETS: { fetch: async () => new Response('asset') },
    },
  };
}
const post = (body, url = 'https://catsmoke.lou.zone/api/error', init = {}) =>
  new Request(url, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), ...init });
const good = { s: 1, k: 'js', f: '', msg: 'x is not a function', src: '/assets/index-abc123.js:12:345', stack: '/assets/index-abc123.js:12:345 < /assets/districts-def.js:1:2', ver: 'a1b2c3d', dev: 'desktop', br: 'chrome', os: 'windows', q: 'high', phase: 'playing', gpu: 'nvidia', n: 1 };

test('a good report is written as one data point and answered 204', async () => {
  const { env, points } = fakeEnv();
  const res = await worker.fetch(post(good), env);
  assert.equal(res.status, 204);
  assert.equal(points.errors.length, 1);
  const p = points.errors[0];
  assert.deepEqual(p.indexes, ['js']);
  assert.deepEqual(p.blobs, ['e1', 'a1b2c3d', 'js', '', 'x is not a function', '/assets/index-abc123.js:12:345', '/assets/index-abc123.js:12:345 < /assets/districts-def.js:1:2', 'desktop', 'high', 'playing', 'chrome', 'windows', 'nvidia', 'XX', 'live']);
  assert.deepEqual(p.doubles, [1]);
  assert.equal(points.stats.length, 0);
});

test('a fatal report keeps its card kind; other kinds drop it', async () => {
  const { env, points } = fakeEnv();
  await worker.fetch(post({ ...good, k: 'fatal', f: 'files', msg: '/assets/index-abc.js' }), env);
  await worker.fetch(post({ ...good, k: 'frame', f: 'files' }), env);
  assert.deepEqual(points.errors[0].indexes, ['fatal:files']);
  assert.equal(points.errors[0].blobs[3], 'files');
  assert.deepEqual(points.errors[1].indexes, ['frame']);
  assert.equal(points.errors[1].blobs[3], '');
});

test('preview hosts are marked preview, the live host live', async () => {
  const { env, points } = fakeEnv();
  await worker.fetch(post(good, 'https://abc-catsmoke.workers.dev/api/error'), env);
  await worker.fetch(post(good), env);
  assert.equal(points.errors[0].blobs[14], 'preview');
  assert.equal(points.errors[1].blobs[14], 'live');
});

test('bad requests are refused', async () => {
  const { env, points } = fakeEnv();
  assert.equal((await worker.fetch(new Request('https://catsmoke.lou.zone/api/error'), env)).status, 405);
  assert.equal((await worker.fetch(post('not json'), env)).status, 400);
  assert.equal((await worker.fetch(post('[1,2]'), env)).status, 400);
  assert.equal((await worker.fetch(post({ ...good, s: 2 }), env)).status, 400);
  assert.equal((await worker.fetch(post({ ...good, k: 'boom' }), env)).status, 400);
  assert.equal((await worker.fetch(post({ ...good, msg: 'x'.repeat(5000) }), env)).status, 413);
  assert.equal(points.errors.length, 0);
});

test('a missing binding drops the report quietly', async () => {
  const res = await worker.fetch(post(good), { ASSETS: { fetch: async () => new Response('asset') } });
  assert.equal(res.status, 204);
});

test('hostile fields are cleaned or emptied, never stored as sent', async () => {
  const { env, points } = fakeEnv();
  const hostile = {
    ...good,
    msg: 'Failed at https://catsmoke.lou.zone/assets/a.js?token=SECRET#frag for jarret@example.com\u0000\n\tnext line ' + 'z'.repeat(400),
    src: 'https://evil.example/x.js:1:2',
    stack: '/assets/ok.js:1:2 < ../../etc/passwd:1:1 < /assets/two.js:3:4 < /assets/three.js:5:6 < /assets/four.js:7:8',
    ver: 'x y z',
    dev: 'toaster',
    br: 'netscape',
    os: 'beos',
    q: 'ludicrous',
    phase: 'never',
    gpu: 'voodoo',
    n: 99,
  };
  // (a counter field from an older page is ignored)
  await worker.fetch(post(hostile), env);
  const b = points.errors[0].blobs;
  assert.ok(b[4].startsWith('Failed at /assets/a.js for [address] next line z'), b[4]);
  assert.ok(b[4].length <= 200);
  assert.ok(!/SECRET|example\.com|\u0000/.test(b[4]));
  assert.equal(b[5], '');
  assert.equal(b[6], '/assets/ok.js:1:2 < /assets/two.js:3:4', 'only the good frames of the first three');
  assert.deepEqual([b[1], b[7], b[8], b[9], b[10], b[11], b[12]], ['', '', '', '', '', '', '']);
  assert.deepEqual(points.errors[0].doubles, [1]);
});

test('the stats endpoint and the 404 still work next to it', async () => {
  const { env, points } = fakeEnv();
  const res = await worker.fetch(post({ s: 1, ver: 'a1b2c3d', dev: 'desktop', q: 'high', play: 1, seq: 1 }, 'https://catsmoke.lou.zone/api/stats'), env);
  assert.equal(res.status, 204);
  assert.equal(points.stats.length, 1);
  assert.equal(points.errors.length, 0);
  assert.equal((await worker.fetch(new Request('https://catsmoke.lou.zone/api/nope'), env)).status, 404);
});

// ---------------------------------------------------------------- the graphics maker
test('graphics cards are told apart by maker only', () => {
  const cases = [
    ['ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'nvidia'],
    ['ANGLE (AMD, AMD Radeon RX 7800 XT Direct3D11 vs_5_0 ps_5_0, D3D11)', 'amd'],
    ['ANGLE (Intel, Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'intel'],
    ['Apple M2', 'apple'],
    ['Adreno (TM) 740', 'qualcomm'],
    ['Mali-G78', 'arm'],
    ['Google SwiftShader', 'software'],
    ['llvmpipe (LLVM 15.0.7, 256 bits)', 'software'],
    ['Something Else 9000', 'other'],
    ['', 'other'],
  ];
  for (const [name, want] of cases) assert.equal(gpuMaker(name), want, name);
});

// ---------------------------------------------------------------- public/boot.js
const BOOT = fs.readFileSync(path.join(ROOT, 'public', 'boot.js'), 'utf8');

/** Runs boot.js in a stub page. Returns what it sent, and a way to fire the page's events. */
function bootPage({ store = {}, ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36', host = 'catsmoke.lou.zone', origin = `https://${host}`, search = '', dnt = false, ctx, boot = BOOT } = {}) {
  const sent = [];
  const handlers = {};
  let reloads = 0;
  const sandbox = {
    console,
    URL,
    URLSearchParams,
    JSON,
    Math,
    String,
    Object,
    setTimeout,
    navigator: { userAgent: ua, onLine: true, doNotTrack: dnt ? '1' : null, sendBeacon: (url, body) => (sent.push({ url, body: JSON.parse(body) }), true) },
    location: { hostname: host, origin, href: `${origin}/${search}`, search, reload: () => reloads++ },
    screen: { width: 1920, height: 1080 },
    matchMedia: (q) => ({ matches: /any-pointer: fine/.test(q) }),
    sessionStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)) },
    HTMLElement: { prototype: { showPopover() {} } },
    document: {
      currentScript: { src: `https://${host}/boot.js` },
      querySelector: (sel) => (/cs-version/.test(sel) ? { content: 'a1b2c3d' } : null),
      getElementById: () => null,
      addEventListener() {},
    },
    addEventListener: (type, fn) => (handlers[type] ??= []).push(fn),
  };
  sandbox.window = sandbox;
  if (ctx) sandbox.__catCtx = ctx;
  vm.createContext(sandbox);
  vm.runInContext(boot, sandbox);
  const fire = (type, ev) => (handlers[type] ?? []).forEach((fn) => fn(ev));
  return { sent, fire, win: sandbox, reloads: () => reloads };
}
const errEvent = (message, file, line = 1, col = 2, stack = `Error: ${message}\n    at f (${file}:${line}:${col})`) => ({ message, filename: file, lineno: line, colno: col, error: { message, stack }, target: null });

test('boot.js: an error in the game\'s own file is reported once, with the version and families', () => {
  const { sent, fire } = bootPage();
  fire('error', errEvent('x is not a function at https://catsmoke.lou.zone/assets/a.js?v=1', 'https://catsmoke.lou.zone/assets/index-abc.js?x=1', 12, 345));
  fire('error', errEvent('x is not a function at https://catsmoke.lou.zone/assets/a.js?v=1', 'https://catsmoke.lou.zone/assets/index-abc.js?x=1', 12, 345));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, 'https://catsmoke.lou.zone/api/error');
  const r = sent[0].body;
  assert.equal(r.s, 1);
  assert.equal(r.k, 'js');
  assert.equal(r.msg, 'x is not a function at /assets/a.js');
  assert.equal(r.src, '/assets/index-abc.js:12:345');
  assert.equal(r.stack, '/assets/index-abc.js:12:345');
  assert.equal(r.ver, 'a1b2c3d');
  assert.deepEqual([r.dev, r.br, r.os, r.phase, r.q, r.gpu], ['desktop', 'chrome', 'windows', 'boot', '', '']);
  assert.ok(!('n' in r), 'no counter is sent');
  assert.ok(JSON.stringify(r).length < 1500);
});

test('boot.js: an e-mail address in a message never leaves the page', () => {
  const { sent, fire } = bootPage();
  fire('error', errEvent('failed for me@example.com at https://catsmoke.lou.zone/assets/a.js?token=abc', 'https://catsmoke.lou.zone/assets/index-abc.js', 1, 2));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].body.msg, 'failed for [address] at /assets/a.js');
});

test('boot.js: errors from other scripts (extensions, other sites) are not ours', () => {
  const { sent, fire } = bootPage();
  fire('error', errEvent('boom', 'chrome-extension://abc/content.js'));
  fire('error', errEvent('Script error.', ''));
  fire('error', errEvent('boom', 'https://static.cloudflareinsights.com/beacon.min.js'));
  assert.equal(sent.length, 0);
});

/** A resource that failed to load: the error event the page gets on a <script> or <link>. */
const resourceError = (tagName, url) => ({ target: { tagName, rel: tagName === 'LINK' ? 'stylesheet' : undefined, src: tagName === 'SCRIPT' ? url : undefined, href: tagName === 'LINK' ? url : undefined } });

test('boot.js: a failed third-party script (Cloudflare\'s analytics beacon, an extension) is not the game\'s files failing: no reload, no card, no report', () => {
  const { sent, fire, reloads } = bootPage();
  fire('error', resourceError('SCRIPT', 'https://static.cloudflareinsights.com/beacon.min.js/vce701823e78c43ab8e0fbb1c3a0a0b01'));
  fire('error', resourceError('SCRIPT', 'https://static.cloudflareinsights.com/beacon.min.js'));
  fire('error', resourceError('LINK', 'https://fonts.example.com/x.css'));
  fire('error', resourceError('SCRIPT', 'chrome-extension://abc/content.js'));
  fire('error', resourceError('SCRIPT', 'https://catsmoke.lou.zone.evil.example/assets/index-abc.js'));
  fire('error', resourceError('SCRIPT', 'http://catsmoke.lou.zone/assets/index-abc.js')); // another scheme is another origin
  assert.equal(reloads(), 0, 'the page did not reload itself');
  assert.equal(sent.length, 0, 'nothing was reported, no card was shown');
});

test('boot.js: a failed script or stylesheet of the page\'s own origin still reloads once, then shows the card and reports it', () => {
  const { sent, fire, reloads } = bootPage();
  fire('error', resourceError('SCRIPT', 'https://catsmoke.lou.zone/assets/index-abc.js'));
  assert.equal(reloads(), 1, 'the first failure reloads the page by itself');
  assert.equal(sent.length, 0);
  fire('error', resourceError('LINK', 'https://catsmoke.lou.zone/assets/index-abc.css'));
  assert.equal(reloads(), 1, 'but only once');
  assert.equal(sent.length, 1);
  assert.deepEqual([sent[0].body.k, sent[0].body.f], ['fatal', 'files']);
  assert.ok(/\/assets\/index-abc\.css$/.test(sent[0].body.msg), `the card names the file: ${sent[0].body.msg}`);
});

test('boot.js: a relative script address resolves against the page (same origin)', () => {
  const { sent, fire, reloads } = bootPage();
  fire('error', resourceError('SCRIPT', '/assets/index-abc.js'));
  assert.equal(reloads(), 1);
  fire('error', resourceError('SCRIPT', '/assets/districts-abc.js'));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].body.f, 'files');
});

test('boot.js: an error thrown by a third-party /assets/ or /src/ script is not "the game broke" while starting up', () => {
  const { sent, fire } = bootPage();
  fire('error', errEvent('boom', 'https://thirdparty.example/assets/widget.js'));
  fire('error', errEvent('boom', 'https://thirdparty.example/src/widget.js'));
  assert.equal(sent.length, 0);
  fire('error', errEvent('boom', 'https://catsmoke.lou.zone/assets/index-abc.js', 3, 4));
  assert.ok(sent.some((r) => r.body.k === 'js'), 'the game\'s own file is still reported (and its card shown: the fatal says the same thing, so it is not sent twice)');
});

// ---------------------------------------------------------------- where a page that was killed while loading stopped
test('boot.js: a page lost while loading is reported by the next load, with the stage it had reached', () => {
  const store = {};
  const first = bootPage({ store });
  assert.equal(first.sent.length, 0, 'the first load of a tab has no past');
  first.win.__catStage('renderer');
  first.win.__catStage('strip-7'); // ...and the process is killed: no pagehide
  const next = bootPage({ store });
  assert.equal(next.sent.length, 1);
  const r = next.sent[0].body;
  assert.deepEqual([r.k, r.f], ['fatal', 'crash']);
  assert.equal(r.msg, 'the page was lost while loading, after: strip-7');
  assert.equal(r.phase, 'boot');
  assert.ok(!('stage' in r), 'no new field: the stage is in the message');
});

test('boot.js: a load that was left normally (pagehide), one that reached ready, and a first load say nothing', () => {
  for (const make of [
    (store) => {
      const p = bootPage({ store });
      p.win.__catStage('strip-3');
      p.fire('pagehide', {});
    },
    (store) => {
      const p = bootPage({ store });
      p.win.__catStage('ready');
    },
  ]) {
    const store = {};
    make(store);
    assert.equal(bootPage({ store }).sent.length, 0);
  }
});

test('boot.js: a page killed before the game\'s code ran is "after: html"; each load is reported once, and a clean one resets it', () => {
  const store = {};
  bootPage({ store });
  const again = bootPage({ store });
  assert.equal(again.sent.length, 1);
  assert.equal(again.sent[0].body.msg, 'the page was lost while loading, after: html');
  const third = bootPage({ store }); // the previous one was also killed at once: reported again (a new page, a new count)
  assert.equal(third.sent.length, 1);
  third.fire('pagehide', {});
  assert.equal(bootPage({ store }).sent.length, 0);
});

test('boot.js: the stage label is short and cannot carry anything but what the game wrote', () => {
  const store = {};
  const p = bootPage({ store });
  p.win.__catStage('x'.repeat(500));
  assert.ok(store['cs-stage'].length <= 24);
  p.win.__catStage({ toString: () => 'strip-9' });
  assert.equal(store['cs-stage'], 'strip-9');
});

test('boot.js: at most 5 reports a page, each different one once', () => {
  const { sent, fire } = bootPage();
  for (let i = 0; i < 9; i++) fire('error', errEvent(`bad ${i}`, 'https://catsmoke.lou.zone/assets/index-abc.js', i + 1, 1));
  assert.equal(sent.length, 5);
  assert.deepEqual(sent.map((s) => s.body.msg), ['bad 0', 'bad 1', 'bad 2', 'bad 3', 'bad 4']);
});

test('boot.js: every extra is one switch; with all of them off a report is the error text, the families and the card maker only', () => {
  const on = 'var EXTRAS = { version: true, device: true, quality: true, phase: true, frames: true };';
  assert.ok(BOOT.includes(on), 'the EXTRAS line is where the test expects it');
  const off = BOOT.replace(on, 'var EXTRAS = { version: false, device: false, quality: false, phase: false, frames: false };');
  const ctx = () => ({ q: 'high', phase: 'playing', gpu: 'nvidia' });
  const full = bootPage({ ctx });
  full.fire('error', errEvent('boom', 'https://catsmoke.lou.zone/assets/index-abc.js', 12, 345));
  assert.deepEqual([full.sent[0].body.ver, full.sent[0].body.dev, full.sent[0].body.q, full.sent[0].body.phase, full.sent[0].body.src, full.sent[0].body.stack], ['a1b2c3d', 'desktop', 'high', 'playing', '/assets/index-abc.js:12:345', '/assets/index-abc.js:12:345']);
  const bare = bootPage({ ctx, boot: off });
  bare.fire('error', errEvent('boom', 'https://catsmoke.lou.zone/assets/index-abc.js', 12, 345));
  assert.equal(bare.sent.length, 1);
  const r = bare.sent[0].body;
  assert.deepEqual([r.ver, r.dev, r.q, r.phase, r.src, r.stack], ['', '', '', '', '', '']);
  assert.deepEqual([r.k, r.msg, r.br, r.os, r.gpu], ['js', 'boom', 'chrome', 'windows', 'nvidia']);
  // the loading-stage breadcrumb is part of "how far the page got": with that switch off nothing is kept in storage and no lost-page report is made
  const store = {};
  const a = bootPage({ store, boot: off });
  a.win.__catStage('strip-7');
  assert.deepEqual(Object.keys(store), [], 'nothing written to session storage');
  const b = bootPage({ store: { 'cs-stage': 'strip-7', 'cs-clean': '0' }, boot: off });
  assert.equal(b.sent.length, 0);
});

test('boot.js: Do Not Track, ?stats=0 and a local server send nothing; ?stats=1 on a local server does', () => {
  const e = errEvent('boom', 'https://catsmoke.lou.zone/assets/index-abc.js');
  const local = errEvent('boom', 'http://localhost:5180/src/main.ts');
  for (const opt of [{ dnt: true }, { search: '?stats=0' }]) {
    const p = bootPage(opt);
    p.fire('error', e);
    assert.equal(p.sent.length, 0, JSON.stringify(opt));
  }
  const quiet = bootPage({ host: 'localhost', origin: 'http://localhost:5180' });
  quiet.fire('error', local);
  assert.equal(quiet.sent.length, 0);
  const asked = bootPage({ host: '127.0.0.1', origin: 'http://127.0.0.1:5180', search: '?stats=1' });
  asked.fire('error', errEvent('boom', 'http://127.0.0.1:5180/src/main.ts', 3, 4));
  assert.equal(asked.sent.length, 1);
  assert.equal(asked.sent[0].body.src, '/src/main.ts:3:4');
});

test('boot.js: an unhandled rejection counts only when the game\'s own files are in its stack', () => {
  const { sent, fire } = bootPage();
  fire('unhandledrejection', { reason: { message: 'nope', stack: 'Error: nope\n    at x (file:///opt/other/thing.js:1:1)' } }); // none of the game's own files: not ours
  fire('unhandledrejection', { reason: 'just a string' });
  const ours = { message: 'fetch failed', stack: 'TypeError: fetch failed\n    at load (https://catsmoke.lou.zone/assets/districts-x.js:5:6)\n    at https://catsmoke.lou.zone/assets/index-abc.js:7:8' };
  fire('unhandledrejection', { reason: ours });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].body.k, 'promise');
  assert.equal(sent[0].body.stack, '/assets/districts-x.js:5:6 < /assets/index-abc.js:7:8');
});

test('boot.js: the "can\'t start" card is reported with its kind, and a crash already reported as an error is not said twice', () => {
  const { sent, fire, win } = bootPage();
  win.__showFatal('files', 'https://catsmoke.lou.zone/assets/index-abc.js?v=2');
  win.__showFatal('webgl', 'no context');
  assert.deepEqual(sent.map((s) => [s.body.k, s.body.f]), [['fatal', 'files'], ['fatal', 'webgl']]);
  assert.equal(sent[0].body.msg, '/assets/index-abc.js');
  const p = bootPage();
  p.fire('error', errEvent('TypeError: a is undefined', 'https://catsmoke.lou.zone/assets/index-abc.js', 9, 9));
  p.win.__showFatal('crash', 'TypeError: a is undefined');
  assert.deepEqual(p.sent.map((s) => s.body.k), ['js']);
});

test('boot.js: the game can report a frame that threw, and says where it is and what it is running on', () => {
  const { sent, win } = bootPage({ ctx: () => ({ q: 'high', phase: 'playing', gpu: 'nvidia' }) });
  win.__catReport('frame', { message: 'Cannot read properties of undefined', stack: 'TypeError\n    at step (https://catsmoke.lou.zone/assets/index-abc.js:100:5)' });
  assert.equal(sent.length, 1);
  const r = sent[0].body;
  assert.deepEqual([r.k, r.q, r.phase, r.gpu, r.src], ['frame', 'high', 'playing', 'nvidia', '/assets/index-abc.js:100:5']);
});

test('boot.js: browser and system families, nothing finer', () => {
  const uas = [
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Edg/130.0.0.0 Safari/537.36', 'edge', 'windows'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15', 'safari', 'mac'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0 Mobile/15E148 Safari/604.1', 'chrome', 'ios'],
    ['Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0', 'firefox', 'linux'],
    ['Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36', 'chrome', 'android'],
    ['SomethingOdd/1.0', 'other', 'other'],
  ];
  for (const [ua, br, os] of uas) {
    const p = bootPage({ ua });
    p.fire('error', errEvent('boom', 'https://catsmoke.lou.zone/assets/index-abc.js'));
    assert.deepEqual([p.sent[0].body.br, p.sent[0].body.os], [br, os], ua);
    assert.ok(!JSON.stringify(p.sent[0].body).includes('Mozilla'));
  }
});
