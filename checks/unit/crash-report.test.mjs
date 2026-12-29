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
  const points = { errors: [], stats: [], loads: [] };
  return {
    points,
    env: {
      ERRORS: { writeDataPoint: (p) => points.errors.push(p) },
      STATS: { writeDataPoint: (p) => points.stats.push(p) },
      LOADS: { writeDataPoint: (p) => points.loads.push(p) },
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

// ---------------------------------------------------------------- the load pings (POST /api/load)
const ping = { s: 1, ev: 'ready', ver: 'a1b2c3d', dev: 'phone', br: 'safari', os: 'ios', t: '6-10s' };
const postLoad = (body, url = 'https://catsmoke.lou.zone/api/load', init = {}) => post(body, url, init);

test('a load ping is written as one data point and answered 204, nothing else is stored', async () => {
  const { env, points } = fakeEnv();
  const res = await worker.fetch(postLoad(ping), env);
  assert.equal(res.status, 204);
  assert.equal(points.loads.length, 1);
  const p = points.loads[0];
  assert.deepEqual(p.indexes, ['ready']);
  assert.deepEqual(p.blobs, ['l1', 'a1b2c3d', 'ready', 'phone', 'safari', 'ios', '6-10s', 'XX', 'live']);
  assert.deepEqual(p.doubles, [1]);
  assert.equal(points.errors.length + points.stats.length, 0);
});

test('a start ping has no time; the four events are the only ones; the country is the one Cloudflare names', async () => {
  const { env, points } = fakeEnv();
  await worker.fetch(postLoad({ ...ping, ev: 'start', t: '40s+' }), env);
  await worker.fetch(postLoad({ ...ping, ev: 'left' }, 'https://catsmoke.lou.zone/api/load', {}), env);
  assert.equal(points.loads[0].blobs[6], '', 'a start has no time to Ready');
  assert.equal(points.loads[1].blobs[6], '6-10s');
  const withCountry = new Request('https://catsmoke.lou.zone/api/load', { method: 'POST', body: JSON.stringify(ping) });
  Object.defineProperty(withCountry, 'cf', { value: { country: 'US' } });
  await worker.fetch(withCountry, env);
  assert.equal(points.loads[2].blobs[7], 'US');
  const odd = new Request('https://catsmoke.lou.zone/api/load', { method: 'POST', body: JSON.stringify(ping) });
  Object.defineProperty(odd, 'cf', { value: { country: 'evil<script>' } });
  await worker.fetch(odd, env);
  assert.equal(points.loads[3].blobs[7], 'XX', 'only a two-character code is kept');
  assert.equal((await worker.fetch(postLoad({ ...ping, ev: 'crash' }), env)).status, 400);
  assert.equal(points.loads.length, 4);
});

test("a failed ping (the \"can't start\" card) is stored with its event", async () => {
  const { env, points } = fakeEnv();
  await worker.fetch(postLoad({ ...ping, ev: 'failed', t: '10-20s' }), env);
  assert.deepEqual(points.loads[0].indexes, ['failed']);
  assert.deepEqual([points.loads[0].blobs[2], points.loads[0].blobs[6]], ['failed', '10-20s']);
});

test('a loop ping (the "keeps closing" card was shown, the game did not start) is stored with its event and no time', async () => {
  const { env, points } = fakeEnv();
  assert.equal((await worker.fetch(postLoad({ ...ping, ev: 'loop', t: '40s+' }), env)).status, 204);
  assert.deepEqual(points.loads[0].indexes, ['loop']);
  assert.deepEqual([points.loads[0].blobs[2], points.loads[0].blobs[3], points.loads[0].blobs[6]], ['loop', 'phone', '']);
});

test('load pings: preview hosts are marked preview, the live host live', async () => {
  const { env, points } = fakeEnv();
  await worker.fetch(postLoad(ping, 'https://abc-catsmoke.workers.dev/api/load'), env);
  await worker.fetch(postLoad(ping), env);
  assert.equal(points.loads[0].blobs[8], 'preview');
  assert.equal(points.loads[1].blobs[8], 'live');
});

test('load pings: bad requests are refused, hostile fields are emptied, a missing binding drops the ping quietly', async () => {
  const { env, points } = fakeEnv();
  assert.equal((await worker.fetch(new Request('https://catsmoke.lou.zone/api/load'), env)).status, 405);
  assert.equal((await worker.fetch(postLoad('not json'), env)).status, 400);
  assert.equal((await worker.fetch(postLoad('[1,2]'), env)).status, 400);
  assert.equal((await worker.fetch(postLoad({ ...ping, s: 2 }), env)).status, 400);
  assert.equal((await worker.fetch(postLoad({ ...ping, ev: undefined }), env)).status, 400);
  assert.equal((await worker.fetch(postLoad({ ...ping, ver: 'x'.repeat(5000) }), env)).status, 413);
  assert.equal(points.loads.length, 0);
  await worker.fetch(postLoad({ ...ping, ver: 'x y z', dev: 'toaster', br: 'netscape', os: 'beos', t: 'forever', ua: 'Mozilla/5.0', id: 'abc', ip: '1.2.3.4' }), env);
  assert.deepEqual(points.loads[0].blobs, ['l1', '', 'ready', '', '', '', '', 'XX', 'live']);
  assert.equal(JSON.stringify(points.loads[0]).includes('Mozilla'), false);
  const quiet = await worker.fetch(postLoad(ping), { ASSETS: { fetch: async () => new Response('asset') } });
  assert.equal(quiet.status, 204);
});

// ---------------------------------------------------------------- public/boot.js
const BOOT = fs.readFileSync(path.join(ROOT, 'public', 'boot.js'), 'utf8');

let pageCounter = 0;

/** A shared stand-in for the browser's Web Locks: which lock names are held right now. A page's locks go when that page "dies" (`kill`). */
function makeLocks() {
  const held = new Set();
  return {
    held,
    pageApi() {
      const mine = [];
      return {
        kill: () => mine.forEach((n) => held.delete(n)),
        api: {
          request: (name, cb) => {
            mine.push(name);
            held.add(name);
            return Promise.resolve(cb()).finally(() => held.delete(name));
          },
          query: () => Promise.resolve({ held: [...held].map((name) => ({ name })), pending: [] }),
        },
      };
    },
  };
}
/** Lets the promises a page started (the Web Locks query) finish. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

/**
 * Runs boot.js in a stub page. Returns what it sent (`sent`: the crash reports, `loads`: the load pings), and a way to fire the page's events.
 * `ls` is the local storage and `store` the session storage (shared between pages to make "the next load of the page"); `locks` is a makeLocks()
 * shared the same way (null: a browser without Web Locks); `kill()` is the page's process dying (its locks go, no pagehide).
 */
function bootPage({ store = {}, ls = {}, locks = makeLocks(), phone = false, readyState = 'complete', ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36', host = 'catsmoke.lou.zone', origin = `https://${host}`, search = '', dnt = false, gpc = false, webdriver = false, ctx, boot = BOOT } = {}) {
  const sent = [];
  const loads = [];
  const handlers = {};
  let reloads = 0;
  let counter = 0;
  let randomCalls = 0;
  const timers = new Map();
  let timerId = 0;
  // the page's fatal card (#fatal in index.html), as far as boot.js touches it
  const el = () => ({ textContent: '', hidden: true, focus() {}, classList: { add() {} }, addEventListener(type, fn) { (this.on ??= {})[type] = fn; }, click() { this.on?.click?.(); } });
  const dom = Object.fromEntries(['fatal', 'fatal-title', 'fatal-text', 'fatal-detail', 'fatal-reload', 'fatal-reset', 'title-screen'].map((id) => [id, el()]));
  const pageNo = ++pageCounter; // two pages that share a storage must not share an id: the real ones read different random bytes
  const page = locks ? locks.pageApi() : null;
  const sandbox = {
    console,
    URL,
    URLSearchParams,
    JSON,
    Math: Object.assign(Object.create(Math), { random: () => (randomCalls++, 0.5) }), // the check pins the game's random stream: boot.js must not draw from it
    String,
    Object,
    Date,
    Uint8Array,
    // the page's timers are the test's: runTimers() lets every one that was not cancelled go off
    setTimeout: (fn) => (timers.set(++timerId, fn), timerId),
    clearTimeout: (id) => timers.delete(id),
    Promise,
    // different bytes on every call, like the real thing (the page reads six of them for a load's id)
    crypto: { getRandomValues: (a) => (a.forEach((_, i) => (a[i] = (++counter * 37 + i * 11 + pageNo * 53) & 255)), a) },
    navigator: {
      userAgent: ua,
      onLine: true,
      doNotTrack: dnt ? '1' : null,
      webdriver,
      globalPrivacyControl: gpc ? true : undefined,
      locks: page ? page.api : undefined,
      sendBeacon: (url, body) => ((/\/api\/load$/.test(url) ? loads : sent).push({ url, body: JSON.parse(body) }), true),
    },
    location: { hostname: host, origin, href: `${origin}/${search}`, search, reload: () => reloads++ },
    screen: phone ? { width: 390, height: 844 } : { width: 1920, height: 1080 },
    matchMedia: (q) => ({ matches: phone ? /any-pointer: coarse/.test(q) : /any-pointer: fine/.test(q) }),
    sessionStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)) },
    localStorage: { getItem: (k) => ls[k] ?? null, setItem: (k, v) => (ls[k] = String(v)), removeItem: (k) => delete ls[k] },
    HTMLElement: { prototype: { showPopover() {} } },
    document: {
      currentScript: { src: `https://${host}/boot.js` },
      querySelector: (sel) => (/cs-version/.test(sel) ? { content: 'a1b2c3d' } : null),
      getElementById: (id) => dom[id] ?? null,
      addEventListener: (type, fn) => (handlers['doc:' + type] ??= []).push(fn),
      removeEventListener: (type, fn) => (handlers['doc:' + type] = (handlers['doc:' + type] ?? []).filter((h) => h !== fn)),
      visibilityState: 'visible',
      readyState,
    },
    addEventListener: (type, fn) => (handlers[type] ??= []).push(fn),
  };
  sandbox.window = sandbox;
  if (ctx) sandbox.__catCtx = ctx;
  vm.createContext(sandbox);
  vm.runInContext(boot, sandbox);
  const fire = (type, ev) => (handlers[type] ?? []).forEach((fn) => fn(ev));
  return {
    sent,
    loads,
    fire,
    win: sandbox,
    reloads: () => reloads,
    kill: () => page?.kill(),
    hide: () => {
      sandbox.document.visibilityState = 'hidden';
      (handlers['doc:visibilitychange'] ?? []).forEach((fn) => fn({}));
    },
    records: () => JSON.parse(ls['cs-loads'] ?? '[]'),
    randomCalls: () => randomCalls,
    dom,
    gate: () => sandbox.__catGate,
    runTimers: () => [...timers.values()].forEach((fn) => fn()),
    fireDoc: (type) => [...(handlers['doc:' + type] ?? [])].forEach((fn) => fn({})),
    setReady: (state) => (sandbox.document.readyState = state),
  };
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

test('boot.js: a failed script or stylesheet of the page\'s own origin reloads the page by itself; when that is used up it shows the card and reports it', () => {
  const store = {};
  const first = bootPage({ store });
  first.fire('error', resourceError('SCRIPT', 'https://catsmoke.lou.zone/assets/index-abc.js'));
  first.runTimers();
  assert.equal(first.reloads(), 1, 'the first failure reloads the page by itself');
  assert.equal(first.sent.length, 0);
  store['cs-reload'] = '3';
  const { sent, fire, reloads } = bootPage({ store });
  fire('error', resourceError('LINK', 'https://catsmoke.lou.zone/assets/index-abc.css'));
  assert.equal(reloads(), 0, 'but not for ever');
  assert.equal(sent.length, 1);
  assert.deepEqual([sent[0].body.k, sent[0].body.f], ['fatal', 'files']);
  assert.ok(/\/assets\/index-abc\.css$/.test(sent[0].body.msg), `the card names the file: ${sent[0].body.msg}`);
});

test('boot.js: a relative script address resolves against the page (same origin)', () => {
  const first = bootPage();
  first.fire('error', resourceError('SCRIPT', '/assets/index-abc.js'));
  first.runTimers();
  assert.equal(first.reloads(), 1);
  const { sent, fire } = bootPage({ store: { 'cs-reload': '3' } });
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
test('boot.js: a page lost while loading is reported by the next load, with the stage it had reached', async () => {
  const ls = {};
  const locks = makeLocks();
  const first = bootPage({ ls, locks });
  assert.equal(first.sent.length, 0, 'the first load of a page has no past');
  first.win.__catStage('renderer');
  first.win.__catStage('strip-7'); // ...and the process is killed: no pagehide, its lock goes
  first.kill();
  const next = bootPage({ ls, locks });
  await settle();
  assert.equal(next.sent.length, 1);
  const r = next.sent[0].body;
  assert.deepEqual([r.k, r.f], ['fatal', 'crash']);
  assert.equal(r.msg, 'the page was lost while loading, after: strip-7');
  assert.equal(r.phase, 'boot');
  assert.ok(!('stage' in r), 'no new field: the stage is in the message');
});

test('boot.js: the record is in local storage (iOS drops session storage when it kills a page), not session storage', async () => {
  const ls = {};
  const store = {};
  const p = bootPage({ ls, store });
  p.win.__catStage('strip-2');
  assert.deepEqual(Object.keys(store), [], 'session storage is not used for the stage');
  assert.deepEqual(Object.keys(ls), ['cs-loads']);
  const recs = p.records();
  assert.equal(recs.length, 1);
  assert.equal(recs[0].st, 'strip-2');
  assert.equal(recs[0].ok, 0);
  assert.ok(/^[0-9a-f]{12}$/.test(recs[0].id));
});

test('boot.js: a load that was left normally (pagehide), one that reached ready or showed the failure card, and a first load say nothing', async () => {
  for (const make of [
    (ls, locks) => {
      const p = bootPage({ ls, locks });
      p.win.__catStage('strip-3');
      p.fire('pagehide', {});
      p.kill();
    },
    (ls, locks) => {
      const p = bootPage({ ls, locks });
      p.win.__catStage('ready');
      p.kill();
    },
    (ls, locks) => {
      const p = bootPage({ ls, locks });
      p.win.__catStage('failed'); // the card names what failed (and is reported as that)
      p.kill();
    },
  ]) {
    const ls = {};
    const locks = makeLocks();
    make(ls, locks);
    const next = bootPage({ ls, locks });
    await settle();
    assert.equal(next.sent.length, 0);
  }
});

test('boot.js: a page killed before the game\'s code ran is "after: html"; each lost load is reported once, and a clean one resets it', async () => {
  const ls = {};
  const locks = makeLocks();
  const a = bootPage({ ls, locks });
  a.kill();
  const b = bootPage({ ls, locks });
  await settle();
  assert.equal(b.sent.length, 1);
  assert.equal(b.sent[0].body.msg, 'the page was lost while loading, after: html');
  b.kill();
  const c = bootPage({ ls, locks }); // a is already reported, b is new
  await settle();
  assert.equal(c.sent.length, 1);
  c.fire('pagehide', {});
  const d = bootPage({ ls, locks });
  await settle();
  assert.equal(d.sent.length, 0);
});

test('boot.js: two lost loads at the same step are both reported (a crash loop is every load, not one)', async () => {
  const ls = {};
  const locks = makeLocks();
  for (let i = 0; i < 2; i++) {
    const p = bootPage({ ls, locks });
    p.win.__catStage('alive');
    p.kill();
  }
  const next = bootPage({ ls, locks });
  await settle();
  assert.deepEqual(next.sent.map((s) => s.body.msg), ['the page was lost while loading, after: alive', 'the page was lost while loading, after: alive']);
});

test('boot.js: another tab that is still loading (its lock is held) is not "lost"; it is once its page dies', async () => {
  const ls = {};
  const locks = makeLocks();
  const slow = bootPage({ ls, locks });
  slow.win.__catStage('strip-9');
  const second = bootPage({ ls, locks });
  await settle();
  assert.equal(second.sent.length, 0, 'the first tab is alive');
  slow.kill();
  const third = bootPage({ ls, locks });
  await settle();
  assert.equal(third.sent.length, 1);
  assert.equal(third.sent[0].body.msg, 'the page was lost while loading, after: strip-9');
  assert.equal(third.records().filter((r) => r.ok === 0).length, 2, 'the second and third loads are still open');
});

test('boot.js: without Web Locks a load that has been silent for 30 seconds counts as lost, a fresh one does not', async () => {
  const old = { id: 'abc123', st: 'strip-3', ok: 0, hid: 0, t: Date.now() - 60000 };
  const fresh = { id: 'def456', st: 'strip-4', ok: 0, hid: 0, t: Date.now() };
  const p = bootPage({ locks: null, ls: { 'cs-loads': JSON.stringify([fresh, old]) } });
  await settle();
  assert.deepEqual(p.sent.map((s) => s.body.msg), ['the page was lost while loading, after: strip-3']);
});

test('boot.js: a load that was in the background when it died says so; the stage label is short and cannot carry anything but what the game wrote', async () => {
  const ls = {};
  const locks = makeLocks();
  const p = bootPage({ ls, locks });
  p.win.__catStage('x'.repeat(500));
  assert.ok(p.records()[0].st.length <= 24);
  p.win.__catStage({ toString: () => 'strip-9' });
  assert.equal(p.records()[0].st, 'strip-9');
  p.hide();
  p.kill();
  const next = bootPage({ ls, locks });
  await settle();
  assert.equal(next.sent[0].body.msg, 'the page was lost while loading, after: strip-9 (the page was in the background)');
  // a record somebody edited into something else is "unknown", never sent as written
  const odd = bootPage({ ls: { 'cs-loads': JSON.stringify([{ id: 'abc123', st: 'x y <script>', ok: 0, hid: 0, t: 1 }]) }, locks: makeLocks() });
  await settle();
  assert.equal(odd.sent[0].body.msg, 'the page was lost while loading, after: unknown');
  const junk = bootPage({ ls: { 'cs-loads': 'not json' }, locks: makeLocks() });
  await settle();
  assert.equal(junk.sent.length, 0);
});

test("boot.js: a load's id is random bytes from the browser, never Math.random (the check pins the game's random stream), and different every time", async () => {
  const ls = {};
  const a = bootPage({ ls });
  const b = bootPage({ ls });
  a.win.__catStage('strip-1');
  b.win.__catStage('strip-1');
  assert.equal(a.randomCalls() + b.randomCalls(), 0);
  const ids = b.records().map((r) => r.id);
  assert.equal(ids.length, 2);
  assert.notEqual(ids[0], ids[1]);
});

test('boot.js: a stored record that is not one of ours (odd id, no step, junk) is ignored, never reported', async () => {
  const t = Date.now() - 60000;
  const rec = (o) => JSON.stringify([{ id: 'abc123', st: 'strip-3', ok: 0, hid: 0, t, ...o }]);
  for (const o of [{ id: 'not hex!' }, { id: 7 }, { id: '' }, { id: 'a'.repeat(40) }, { st: 7 }, { st: undefined }]) {
    const p = bootPage({ ls: { 'cs-loads': rec(o) }, locks: makeLocks() });
    await settle();
    assert.equal(p.sent.length, 0, JSON.stringify(o));
  }
  const arr = bootPage({ ls: { 'cs-loads': JSON.stringify([null, 5, 'x', [], { id: 'abc123', st: 'strip-3', ok: 0, hid: 0, t }]) }, locks: makeLocks() });
  await settle();
  assert.deepEqual(arr.sent.map((s) => s.body.msg), ['the page was lost while loading, after: strip-3']);
  const notArray = bootPage({ ls: { 'cs-loads': JSON.stringify({ id: 'abc123', st: 'strip-3', ok: 0, t }) }, locks: makeLocks() });
  await settle();
  assert.equal(notArray.sent.length, 0);
});

// ---------------------------------------------------------------- the load pings (README "Load counts")
test('boot.js: a load sends one start ping at once, one ready ping at Ready, and nothing more', () => {
  const p = bootPage({});
  assert.equal(p.loads.length, 1);
  assert.equal(p.loads[0].url, 'https://catsmoke.lou.zone/api/load');
  assert.deepEqual(p.loads[0].body, { s: 1, ev: 'start', ver: 'a1b2c3d', dev: 'desktop', br: 'chrome', os: 'windows', t: '' });
  p.win.__catStage('strip-7');
  assert.equal(p.loads.length, 1);
  p.win.__catStage('ready');
  p.win.__catStage('ready');
  p.fire('pagehide', {});
  assert.equal(p.loads.length, 2, 'ready once, and leaving after Ready is not "left before Ready"');
  const r = p.loads[1].body;
  assert.deepEqual([r.ev, r.ver, r.dev, r.br, r.os], ['ready', 'a1b2c3d', 'desktop', 'chrome', 'windows']);
  assert.ok(['0-3s', '3-6s', '6-10s', '10-20s', '20-40s', '40s+'].includes(r.t), r.t);
  assert.deepEqual(Object.keys(r).sort(), ['br', 'dev', 'ev', 'os', 's', 't', 'ver'], 'no other field: no id, no user agent');
});

test('boot.js: leaving before Ready sends one "left" ping; a load that shows the failure card sends "failed" once, and no "left" after it', () => {
  const p = bootPage({});
  p.win.__catStage('strip-3');
  p.fire('pagehide', {});
  p.fire('pagehide', {});
  assert.deepEqual(p.loads.map((l) => l.body.ev), ['start', 'left']);
  assert.ok(p.loads[1].body.t);
  const f = bootPage({});
  f.win.__catStage('failed');
  f.fire('pagehide', {});
  f.win.__catStage('failed');
  assert.deepEqual(f.loads.map((l) => l.body.ev), ['start', 'failed']);
});

test('boot.js: the load pings follow the same rules as the reports: Do Not Track, ?stats=0 and a local server send nothing; ?stats=1 on a local server does', () => {
  for (const opt of [{ dnt: true }, { search: '?stats=0' }, { host: 'localhost', origin: 'http://localhost:5180' }]) {
    const p = bootPage(opt);
    p.win.__catStage('ready');
    p.fire('pagehide', {});
    assert.equal(p.loads.length, 0, JSON.stringify(opt));
  }
  const asked = bootPage({ host: '127.0.0.1', origin: 'http://127.0.0.1:5180', search: '?stats=1' });
  assert.equal(asked.loads.length, 1);
});

test('boot.js: the load pings obey the extras switches (version, device, how far the page got)', async () => {
  const on = 'var EXTRAS = { version: true, device: true, quality: true, phase: true, frames: true };';
  const off = BOOT.replace(on, 'var EXTRAS = { version: false, device: false, quality: false, phase: false, frames: false };');
  const ls = {};
  const p = bootPage({ ls, boot: off });
  p.win.__catStage('ready');
  assert.deepEqual(p.loads.map((l) => l.body), [
    { s: 1, ev: 'start', ver: '', dev: '', br: 'chrome', os: 'windows', t: '' },
    { s: 1, ev: 'ready', ver: '', dev: '', br: 'chrome', os: 'windows', t: '' },
  ]);
  assert.deepEqual(Object.keys(ls), [], 'nothing written to local storage');
  // and no lost-page report even when an earlier load left a record
  const rec = [{ id: 'abc123', st: 'strip-3', ok: 0, hid: 0, t: 1 }];
  const q = bootPage({ ls: { 'cs-loads': JSON.stringify(rec) }, boot: off });
  await settle();
  assert.equal(q.sent.length, 0);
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

test('boot.js: a browser driven by a test tool (navigator.webdriver) sends no crash report and no load ping unless ?stats=1 asks', () => {
  const e = errEvent('boom', 'https://catsmoke.lou.zone/assets/index-abc.js');
  const robot = bootPage({ webdriver: true });
  robot.fire('error', e);
  robot.win.__catStage('ready');
  robot.fire('pagehide', {});
  assert.equal(robot.sent.length, 0);
  assert.equal(robot.loads.length, 0);
  const asked = bootPage({ webdriver: true, search: '?stats=1' });
  asked.fire('error', e);
  assert.equal(asked.sent.length, 1);
  assert.equal(asked.loads.length, 1);
  assert.equal(bootPage({ webdriver: false }).loads.length, 1, 'a person is still counted');
});

test('boot.js: the same rules as the stats for every opt-out and for test browsers (checks/unit/stats-s2.test.mjs runs the table for src/stats.ts)', () => {
  const live = { host: 'catsmoke.lou.zone' };
  const local = { host: '127.0.0.1', origin: 'http://127.0.0.1:5180' };
  const cases = [
    [{ ...live }, true],
    [{ ...live, search: '?stats=1' }, true],
    [{ ...live, dnt: true }, false],
    [{ ...live, gpc: true }, false],
    [{ ...live, dnt: true, search: '?stats=1' }, false],
    [{ ...live, gpc: true, search: '?stats=1' }, false],
    [{ ...live, search: '?stats=0' }, false],
    [{ ...live, webdriver: true }, false],
    [{ ...live, webdriver: true, search: '?stats=1' }, true],
    [{ ...live, webdriver: true, search: '?stats=0' }, false],
    [{ ...local }, false],
    [{ ...local, search: '?stats=1' }, true],
    [{ ...local, search: '?stats=1', gpc: true }, false],
  ];
  for (const [opt, want] of cases) {
    const p = bootPage(opt);
    p.fire('error', errEvent('boom', `${opt.origin ?? 'https://catsmoke.lou.zone'}/assets/index-abc.js`));
    p.win.__catStage('ready');
    p.fire('pagehide', {});
    assert.equal(p.sent.length > 0, want, `crash report: ${JSON.stringify(opt)}`);
    assert.equal(p.loads.length > 0, want, `load ping: ${JSON.stringify(opt)}`);
  }
});

test("boot.js: a failure of Cloudflare's own Web Analytics beacon is not the game's and is not reported", () => {
  // the beacon's script (Cloudflare adds it to the page) failing to load or throwing: what the live dataset showed as '/beacon.min.js/...'
  const beacon = '/beacon.min.js/vcd15cbe7772f49c399c6a5babf22c1241717689176015';
  const failed = (src) => ({ target: { tagName: 'SCRIPT', src: `https://catsmoke.lou.zone${src}` } });
  const p = bootPage({ store: { 'cs-reload': '3' } }); // the reloads have all been tried: the next failure shows the card
  p.fire('error', failed(beacon));
  p.win.__showFatal('files', beacon);
  p.win.__showFatal('crash', 'Script error. at https://static.cloudflareinsights.com/beacon.min.js/vcd15cbe');
  assert.equal(p.sent.length, 0);
  const own = bootPage({ store: { 'cs-reload': '3' } });
  own.fire('error', failed('/assets/index-abc.js'));
  assert.equal(own.sent.length, 1, "the game's own file failing still goes out");
  assert.equal(own.sent[0].body.f, 'files');
});

test('boot.js: a file that was not there is asked for afresh, past what the browser kept, before each of three reloads; then the card, whose button does the same', async () => {
  const at = (f) => `https://catsmoke.lou.zone/assets/${f}`;
  const store = {};
  const failed = { target: { tagName: 'SCRIPT', src: at('index-abc.js') } };
  const open = () => {
    const p = bootPage({ store }), asked = [];
    // (a file the entry imports is what was missing: only the resource list knows which)
    p.win.performance = { now: () => 0, getEntriesByType: () => [{ name: at('three-def.js'), responseStatus: 404 }, { name: at('sound-ok.js'), responseStatus: 200 }, { name: 'https://static.cloudflareinsights.com/assets/b.js', responseStatus: 404 }] };
    p.win.fetch = (url, init) => (asked.push([url, init.cache]), Promise.resolve({ ok: true }));
    return { p, asked };
  };
  const both = [[at('index-abc.js'), 'reload'], [at('three-def.js'), 'reload']];
  for (let n = 1; n <= 3; n++) {
    const { p, asked } = open();
    p.fire('error', failed);
    p.fire('error', failed); // the same failure is told twice: one reload
    assert.deepEqual([asked.length, p.reloads()], [0, 0], 'nothing before its wait is over');
    p.runTimers();
    await settle();
    assert.deepEqual(asked, both);
    assert.equal(p.reloads(), 1);
    assert.equal(p.dom.fatal.hidden, true);
    assert.equal(store['cs-reload'], String(n));
  }
  const { p, asked } = open();
  p.fireDoc('DOMContentLoaded');
  p.fire('error', failed);
  assert.equal(p.dom.fatal.hidden, false, 'the fourth time it says so');
  p.dom['fatal-reload'].click();
  await settle();
  assert.deepEqual(asked, both.slice(1), 'the button asks for the missing file afresh too');
  assert.equal(p.reloads(), 1);
});

test('an address that is no file gets the 404 page, and nobody keeps that answer', async () => {
  const { env } = fakeEnv();
  const asked = [];
  // (what the assets answer with: the page, under the rules of public/_headers)
  env.ASSETS.fetch = async (r) => (asked.push([r.method, new URL(r.url).pathname]), new Response('<h1>404</h1>', { status: 200, headers: { 'Content-Type': 'text/html', 'Cache-Control': 'public, max-age=0, must-revalidate', ETag: '"x"', 'Content-Security-Policy': "default-src 'self'" } }));
  for (const [method, to] of [['GET', '/assets/index-gone.js'], ['HEAD', '/models/gone.glb'], ['POST', '/wp-login.php']]) {
    const res = await worker.fetch(new Request(`https://catsmoke.lou.zone${to}`, { method }), env);
    assert.equal(res.status, 404, to);
    assert.equal(res.headers.get('Cache-Control'), 'no-store', to);
    assert.equal(res.headers.get('ETag'), null);
    assert.equal(res.headers.get('Content-Security-Policy'), "default-src 'self'", 'the security rules stay on');
    assert.equal(await res.text(), method === 'HEAD' ? '' : '<h1>404</h1>');
  }
  assert.deepEqual(asked, [['GET', '/404'], ['GET', '/404'], ['GET', '/404']]);
  const conf = fs.readFileSync(path.join(ROOT, 'wrangler.jsonc'), 'utf8');
  assert.match(conf, /"not_found_handling": "none"/, 'with "404-page" the assets answer themselves, and tell browsers to keep a missing hashed file for a year');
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

// ---------------------------------------------------------------- the "keeps closing" card (a device that dies while loading, again and again)
/** A load that dies: it reached `stage`, then the process was killed (no pagehide, its lock goes). */
function die(shared, stage = 'alive', opts = {}) {
  const p = bootPage({ ...shared, ...opts });
  p.win.__catStage(stage);
  p.kill();
  return p;
}
/** Has the gate (the game's start) opened? Asked after the page's own timers have all gone off. */
async function gateOpened(p) {
  let opened = false;
  p.gate()?.then(() => (opened = true));
  await settle();
  p.runTimers();
  await settle();
  return opened;
}
const cardShown = (p) => !p.dom.fatal.hidden;

test('loop card: die, die, load shows the card instead of starting the game, and says so in the load stats', async () => {
  const shared = { ls: {}, locks: makeLocks() };
  die(shared);
  const second = die(shared);
  await settle();
  assert.equal(cardShown(second), false, 'the second load is only the second death: it still starts');
  assert.equal(await gateOpened(second), true);
  const third = bootPage(shared);
  await settle();
  assert.equal(cardShown(third), true, 'the third load shows the card');
  assert.equal(await gateOpened(third), false, 'the game does not start: not even when the page\'s timers go off');
  assert.equal(third.dom['fatal-title'].textContent, "This browser can't run Smoking Cat yet");
  assert.equal(third.dom['fatal-text'].textContent, 'The game keeps closing in this browser. Try another browser, or update your graphics driver.');
  assert.equal(third.dom['fatal-reload'].textContent, 'Try anyway');
  assert.equal(third.dom['fatal-reset'].hidden, true);
  assert.deepEqual(third.loads.map((l) => l.body.ev), ['start', 'loop']);
  assert.equal(third.loads[1].body.t, '', 'no time to Ready for a load that did not start the game');
  assert.ok(third.sent.every((r) => r.body.msg.startsWith('the page was lost while loading')), 'the card is not a crash report of its own');
  assert.ok(!JSON.stringify(third.loads).includes(third.records()[0].id), 'no id in the ping');
  assert.deepEqual([third.records()[0].st, third.records()[0].ok], ['loop', 1], 'the card load is finished, not a death');
  third.fire('pagehide', {});
  assert.deepEqual(third.loads.map((l) => l.body.ev), ['start', 'loop'], 'and leaving it is not "left"');
  // the modules that run before the game's own code still mark their stages ('first', 'main'): that must not turn the card's load back into an open one
  third.win.__catStage('first');
  third.win.__catStage('main');
  third.win.__catStage('ready');
  assert.deepEqual([third.records()[0].st, third.records()[0].ok], ['loop', 1]);
  assert.deepEqual(third.loads.map((l) => l.body.ev), ['start', 'loop'], 'and it is not a Ready either');
  third.kill();
  const after = bootPage(shared);
  await settle();
  assert.equal(cardShown(after), false, 'one death behind the card is not a loop: the card load does not count');
  assert.equal(after.sent.length, 0, 'and it is not reported as lost');
});

test('loop card: a phone or tablet is told the game is built for computers', async () => {
  const shared = { ls: {}, locks: makeLocks(), phone: true };
  die(shared);
  die(shared);
  const third = bootPage(shared);
  await settle();
  assert.equal(third.dom['fatal-title'].textContent, "This device can't run Smoking Cat yet");
  assert.equal(third.dom['fatal-text'].textContent, 'The game keeps closing on this device. Smoking Cat is built for computers: open catsmoke.lou.zone on a desktop or laptop (Chrome, Edge, Firefox or Safari).');
  assert.equal(third.loads[1].body.dev, 'phone');
});

test('loop card: die, clean, load shows nothing; a load that reached Ready or was left normally ends the run', async () => {
  for (const clean of [(p) => p.fire('pagehide', {}), (p) => p.win.__catStage('ready'), (p) => p.win.__catStage('failed')]) {
    const shared = { ls: {}, locks: makeLocks() };
    die(shared);
    const ok = bootPage(shared);
    clean(ok);
    ok.kill();
    const third = bootPage(shared);
    await settle();
    assert.equal(cardShown(third), false);
    assert.equal(await gateOpened(third), true);
  }
  // die, clean, die, load: one death after the clean load is not a loop
  const shared = { ls: {}, locks: makeLocks() };
  die(shared);
  const ok = bootPage(shared);
  ok.fire('pagehide', {});
  die(shared);
  const next = bootPage(shared);
  await settle();
  assert.equal(cardShown(next), false);
});

test('loop card: another tab that is still loading is not a death, the load that is running now never counts', async () => {
  const shared = { ls: {}, locks: makeLocks() };
  die(shared);
  const slow = bootPage(shared); // still loading: its lock is held
  slow.win.__catStage('strip-9');
  const third = bootPage(shared);
  await settle();
  assert.equal(cardShown(third), false, 'one death and a tab that is alive');
  assert.equal(cardShown(slow), false, 'and the slow load itself was never judged by the loads after it');
  // an hour of slow loading in one tab does not make a loop either
  const again = bootPage(shared);
  await settle();
  assert.equal(cardShown(again), false);
  // the current load is not counted: a first load, and a second load after one death, both start
  const fresh = { ls: {}, locks: makeLocks() };
  const first = bootPage(fresh);
  await settle();
  assert.equal(cardShown(first), false);
  first.kill();
  const second = bootPage(fresh);
  await settle();
  assert.equal(cardShown(second), false);
});

test('loop card: a load that died in the background, one older than five minutes, or one of another game version are not part of a loop', async () => {
  const hidden = { ls: {}, locks: makeLocks() };
  for (let i = 0; i < 2; i++) {
    const p = bootPage(hidden);
    p.win.__catStage('strip-3');
    p.hide();
    p.kill();
  }
  const afterHidden = bootPage(hidden);
  await settle();
  assert.equal(cardShown(afterHidden), false, 'two deaths in the background');
  assert.equal(afterHidden.sent[0].body.msg.endsWith('(the page was in the background)'), true, '(still reported as lost, with the note)');

  const now = Date.now();
  const rec = (o) => ({ id: 'abc123', st: 'alive', ok: 0, hid: 0, t: now - 1000, v: 'a1b2c3d', tr: 0, ...o });
  const run = async (records) => {
    const p = bootPage({ ls: { 'cs-loads': JSON.stringify(records) }, locks: makeLocks() });
    await settle();
    return cardShown(p);
  };
  assert.equal(await run([rec({}), rec({ id: 'abc124' })]), true, 'control: two recent deaths');
  assert.equal(await run([rec({}), rec({ id: 'abc124', t: now - 301000 })]), false, 'the second died more than five minutes ago');
  assert.equal(await run([rec({ t: now - 301000 }), rec({ id: 'abc124', t: now - 302000 })]), false, 'both are old');
  assert.equal(await run([rec({}), rec({ id: 'abc124', v: 'ffffff0' })]), false, 'the second is another version');
  assert.equal(await run([rec({ v: '' }), rec({ id: 'abc124' })]), false, 'a record with no version is not this version');
  assert.equal(await run([rec({}), rec({ id: 'abc124', ok: 1 })]), false, 'the second finished');
  assert.equal(await run([rec({}), rec({ id: 'abc124', ok: 2 })]), true, 'one already reported as lost still counts as a death');
  assert.equal(await run([rec({}), rec({ id: 'abc125', hid: 1 }), rec({ id: 'abc124' })]), true, 'a background load between them is skipped');
  assert.equal(await run([rec({}), rec({ id: 'abc125', ok: 1 }), rec({ id: 'abc124' })]), false, 'a finished load between them ends the run');
});

test('loop card: Try anyway loads once more, and if that load dies too the card is back at once', async () => {
  const ls = {};
  const locks = makeLocks();
  const shared = { ls, locks };
  die(shared);
  die(shared);
  const card = bootPage(shared);
  await settle();
  assert.equal(cardShown(card), true);
  card.fireDoc('DOMContentLoaded');
  card.dom['fatal-reload'].click();
  assert.equal(card.reloads(), 1);
  assert.ok(Number(ls['cs-loop-try']) > 0, 'the choice is remembered for the next load only');
  card.kill();
  const tried = bootPage(shared);
  await settle();
  assert.equal(cardShown(tried), false, 'the game is started');
  assert.equal(await gateOpened(tried), true);
  assert.equal(ls['cs-loop-try'], undefined, 'and the choice is used up');
  assert.equal(tried.records()[0].tr, 1);
  tried.kill(); // it dies again
  const back = bootPage(shared);
  await settle();
  assert.equal(cardShown(back), true, 'one more death and the card is back');
  back.kill();
  // a Try anyway that is not followed by a reload at once (an hour old) is forgotten
  const old = { 'cs-loop-try': String(Date.now() - 3600000) };
  const stale = bootPage({ ls: { ...old }, locks: makeLocks() });
  await settle();
  assert.equal(stale.records()[0].tr, 0);
  // and a Try anyway that works leaves nothing behind
  const fine = { ls: {}, locks: makeLocks() };
  die(fine);
  die(fine);
  const c2 = bootPage(fine);
  await settle();
  c2.fireDoc('DOMContentLoaded');
  c2.dom['fatal-reload'].click();
  c2.kill();
  const ok = bootPage(fine);
  await settle();
  ok.win.__catStage('ready');
  ok.kill();
  const after = bootPage(fine);
  await settle();
  assert.equal(cardShown(after), false);
});

test('loop card: a card that waits for the page (the HTML is still arriving) is shown when the parser gets there', async () => {
  const shared = { ls: {}, locks: makeLocks() };
  die(shared);
  die(shared);
  const third = bootPage({ ...shared, readyState: 'loading' });
  await settle();
  assert.equal(cardShown(third), false, 'the card is not in the page yet');
  third.setReady('interactive');
  third.fireDoc('readystatechange');
  assert.equal(cardShown(third), true);
  assert.equal(await gateOpened(third), false);
  third.fireDoc('readystatechange'); // (once)
  assert.equal(third.dom['fatal-title'].textContent, "This browser can't run Smoking Cat yet");
});

test('loop card: with no decision in 2 seconds the game starts anyway (the gate never holds a healthy device back)', async () => {
  const p = bootPage({ locks: { pageApi: () => ({ kill() {}, api: { request: () => Promise.resolve(), query: () => new Promise(() => {}) } }) } });
  let opened = false;
  p.gate().then(() => (opened = true));
  await settle();
  assert.equal(opened, false, 'still waiting for the lock query');
  p.runTimers();
  await settle();
  assert.equal(opened, true);
});

test('loop card: off on a local server unless asked with ?loop=1; Do Not Track and ?stats=0 still get it and send nothing', async () => {
  const local = { host: 'localhost', origin: 'http://localhost:5180' };
  const a = { ls: {}, locks: makeLocks(), ...local };
  die(a);
  die(a);
  const quiet = bootPage(a);
  await settle();
  assert.equal(cardShown(quiet), false, 'the dev server and the PR check never see it');
  assert.equal(await gateOpened(quiet), true);
  const b = { ls: {}, locks: makeLocks(), ...local, search: '?loop=1' };
  die(b);
  die(b);
  const forced = bootPage(b);
  await settle();
  assert.equal(cardShown(forced), true);
  for (const opt of [{ dnt: true }, { search: '?stats=0' }]) {
    const c = { ls: {}, locks: makeLocks(), ...opt };
    die(c);
    die(c);
    const p = bootPage(c);
    await settle();
    assert.equal(cardShown(p), true, JSON.stringify(opt));
    assert.equal(p.loads.length + p.sent.length, 0, 'nothing is sent');
  }
});

test('loop card: without Web Locks a death is a load that has been silent for 30 seconds; with the how-far-it-got switch off there is no card', async () => {
  const now = Date.now();
  const rec = (o) => ({ id: 'abc123', st: 'alive', ok: 0, hid: 0, t: now - 40000, v: 'a1b2c3d', tr: 0, ...o });
  const quiet = bootPage({ locks: null, ls: { 'cs-loads': JSON.stringify([rec({}), rec({ id: 'abc124', t: now - 50000 })]) } });
  await settle();
  assert.equal(cardShown(quiet), true);
  const fresh = bootPage({ locks: null, ls: { 'cs-loads': JSON.stringify([rec({ t: now - 2000 }), rec({ id: 'abc124', t: now - 3000 })]) } });
  await settle();
  assert.equal(cardShown(fresh), false, 'loads that wrote 2 seconds ago may still be running');
  const on = 'var EXTRAS = { version: true, device: true, quality: true, phase: true, frames: true };';
  const off = BOOT.replace(on, 'var EXTRAS = { version: false, device: false, quality: false, phase: false, frames: false };');
  const nothing = bootPage({ boot: off, locks: makeLocks(), ls: { 'cs-loads': JSON.stringify([rec({ t: now - 1000 }), rec({ id: 'abc124', t: now - 2000 })]) } });
  await settle();
  assert.equal(cardShown(nothing), false);
  let opened = false;
  nothing.gate().then(() => (opened = true));
  await settle();
  assert.equal(opened, true, 'with nothing to judge by the game starts at once, not after the 2 s timer');
});

test('loop card: a load id never draws from the game\'s random stream, even when the browser has no crypto', async () => {
  const noCrypto = BOOT.replace('crypto.getRandomValues(a);', 'throw new Error("no crypto");');
  assert.notEqual(noCrypto, BOOT);
  const p = bootPage({ boot: noCrypto });
  await settle();
  assert.equal(p.randomCalls(), 0);
  assert.match(p.records()[0].id, /^[0-9a-f]+$/);
});

test('loop card: the game\'s main module waits for the gate before anything else; junk in the stored records is no loop', async () => {
  const main = fs.readFileSync(path.join(ROOT, 'src', 'main.ts'), 'utf8').replace(/\r\n/g, '\n');
  const gate = main.indexOf('if (window.__catGate) await window.__catGate;');
  assert.ok(gate > 0, 'main.ts waits for window.__catGate');
  assert.ok(gate < main.indexOf("markStage('main');"), 'before it marks the stage or builds anything');
  for (const junk of ['not json', '[]', '{}', '[null,5,"x"]', JSON.stringify([{ id: 'zz', st: 'alive', ok: 0, t: Date.now() }, { id: 'zy', st: 'alive', ok: 0, t: Date.now() }])]) {
    const p = bootPage({ ls: { 'cs-loads': junk }, locks: makeLocks() });
    await settle();
    assert.equal(cardShown(p), false, junk);
  }
});

