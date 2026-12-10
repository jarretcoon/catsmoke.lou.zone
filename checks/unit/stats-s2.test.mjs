// Stats schema s2 (README "Stats"): the collector (src/statsCollect.ts), the data point the Worker lays out (worker/index.ts), and that the page, the
// Worker and the two texts that describe them (README, public/privacy.html) agree. The layout test is the one that pins the schema: a change to the order
// of a blob or a double fails it, so the README, the readout script and every saved query are changed with it, not after.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import worker from '../../worker/index.ts';
import { EV_KEYS, FEAT_TOKENS, FRAME_EDGES_MS, HW_RE, MAX_FEAT, StatsCollector, hardwareBands, reportingAllowed } from '../../src/statsCollect.ts';

const read = (p) => fs.readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n'); // a Windows checkout has CRLF

// ---------------------------------------------------------------- the collector
test('frames fall in six time buckets, and a stall is the top one', () => {
  const c = new StatsCollector();
  for (const ms of [8, 16.9, 17, 24.9, 25, 33.9, 34, 49.9, 50, 99.9, 100, 800, 9999, 12000, 0, -5]) c.frame(ms, 0, 0, false);
  assert.deepEqual(FRAME_EDGES_MS, [17, 25, 34, 50, 100]);
  // 12000 ms (a suspended machine) and non-positive values are not frames of play
  assert.deepEqual(c.snapshot().fh, [2, 2, 2, 2, 2, 3]);
});

test('seconds by mode, and each entry into an interior counts once', () => {
  const c = new StatsCollector();
  for (const m of ['foot', 'foot', 'interior', 'interior', 'interior', 'foot', 'interior', 'menu', 'drive']) c.tick(m, 2);
  const w = c.snapshot();
  assert.deepEqual(w.t, [6, 2, 8, 2]); // foot, drive, interior, menu
  assert.equal(w.ev.interiors, 2);
});

test('miles: walked and driven apart, a teleport or a gap is not a walk', () => {
  const c = new StatsCollector();
  const go = (x0, z0, x1, z1, drive) => {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 5); // frames a few metres apart
    for (let i = 1; i <= n; i++) c.frame(16, x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, drive);
  };
  const MILE = 1609.344;
  c.frame(16, 0, 0, false);
  go(0, 0, MILE / 10, 0, false); // a tenth of a mile on foot
  go(MILE / 10, 0, MILE / 10, MILE / 5, true); // two tenths driven
  c.frame(16, 5000, 5000, true); // a 7 km jump: a teleport or a ride's hand-off
  c.gap();
  c.frame(16, 9000, 9000, false); // the first frame after a hidden tab: no step from where it was
  go(9000, 9000, 9000 + MILE / 100, 9000, false); // a hundredth of a mile
  assert.deepEqual(c.snapshot().mi, [0.11, 0.2]);
});

test("Auto's steps are counted; a pick from the menu is a feature, not a step", () => {
  const c = new StatsCollector();
  c.quality('high', 'auto');
  c.quality('medium', 'auto');
  c.quality('low', 'auto');
  c.quality('medium', 'auto');
  let w = c.snapshot();
  assert.equal(w.qd, 2);
  assert.equal(w.qu, 1);
  assert.deepEqual(w.feat, []);
  c.quality('high', 'high'); // he picked High
  w = c.snapshot();
  assert.deepEqual([w.qd, w.qu], [0, 0]);
  assert.deepEqual(w.feat, ['quality-changed', 'q-pinned']);
  c.quality('high', 'high');
  assert.deepEqual(c.snapshot().feat, ['q-pinned']);
});

test("the save's counters: the first reading is the baseline, later ones are what happened, a lower one is a new game", () => {
  const c = new StatsCollector();
  const save = { carsStolen: 7, busted: 2, steals: 4, casinoSteals: 1, begs: 3, knockdowns: 5, propsSmashed: 9, cigsSmoked: 40, deuceRides: 1, highRollerRides: 1, gondolaRides: 1, seatsTaken: 6, cosmeticsOwned: 2 };
  c.counters(save);
  const first = c.snapshot();
  assert.equal(first.cars, 0);
  assert.equal(first.busted, 0);
  assert.deepEqual(first.ev, {});
  c.counters({ ...save, carsStolen: 9, busted: 3, steals: 5, casinoSteals: 2, deuceRides: 2, gondolaRides: 3, cosmeticsOwned: 3 });
  const w = c.snapshot();
  assert.equal(w.cars, 2);
  assert.equal(w.busted, 1);
  assert.deepEqual(w.ev, { steals: 2, shop: 1, rides: 3 });
  c.counters({ carsStolen: 1, busted: 0, steals: 0, casinoSteals: 0, begs: 0, knockdowns: 0, propsSmashed: 0, cigsSmoked: 3, deuceRides: 0, highRollerRides: 0, gondolaRides: 0, seatsTaken: 0, cosmeticsOwned: 0 });
  const n = c.snapshot();
  assert.equal(n.cars, 1);
  assert.deepEqual(n.ev, { smokes: 3 });
});

test('what he has on goes out when it changed, the hardware line once, a window resets', () => {
  const c = new StatsCollector('scr=L;mem=8;cpu=9-16;gpu=nvidia');
  c.wearing(['tophat', 'aviators', 'BAD ID!']);
  const a = c.snapshot();
  assert.equal(a.hw, 'scr=L;mem=8;cpu=9-16;gpu=nvidia');
  assert.deepEqual(a.feat, ['wear:tophat', 'wear:aviators']);
  c.wearing(['tophat', 'aviators']);
  const b = c.snapshot();
  assert.equal(b.hw, undefined);
  assert.deepEqual(b.feat, []);
  c.wearing(['tophat']);
  assert.deepEqual(c.snapshot().feat, ['wear:tophat']);
  c.frame(16, 0, 0, false);
  c.wantedNow(3);
  c.wantedNow(2);
  c.note('feat', 'map');
  c.note('feat', 'not-a-feature');
  c.note('ev', 'shop', 2);
  c.note('ev', 'not-an-event');
  const d = c.snapshot();
  assert.equal(d.stars, 3);
  assert.deepEqual(d.feat, ['map']);
  assert.deepEqual(d.ev, { shop: 2 });
  const e = c.snapshot();
  assert.deepEqual([e.fh, e.t, e.mi, e.stars, e.feat, e.ev], [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0], [0, 0], 0, [], {}]);
});

test('hardware bands are coarse and always one of the allowed lines', () => {
  const cases = [
    [{ screenWidth: 1366, memoryGb: 4, cores: 4, gpu: 'intel' }, 'scr=M;mem=4;cpu=1-4;gpu=intel'],
    [{ screenWidth: 1920, memoryGb: 8, cores: 12, gpu: 'nvidia' }, 'scr=L;mem=8;cpu=9-16;gpu=nvidia'],
    [{ screenWidth: 3840, memoryGb: undefined, cores: 32, gpu: 'amd' }, 'scr=XL;mem=?;cpu=17+;gpu=amd'],
    [{ screenWidth: 390, memoryGb: 0.5, cores: 6, gpu: 'a model name' }, 'scr=S;mem=2;cpu=5-8;gpu=other'],
  ];
  for (const [input, line] of cases) {
    assert.equal(hardwareBands(input), line);
    assert.match(line, HW_RE);
  }
});

// ---------------------------------------------------------------- the Worker's data point
function fakeEnv() {
  const stats = [];
  return { stats, env: { STATS: { writeDataPoint: (p) => stats.push(p) }, ERRORS: { writeDataPoint() {} }, LOADS: { writeDataPoint() {} }, ASSETS: { fetch: async () => new Response('asset') } } };
}
const post = (body, url = 'https://catsmoke.lou.zone/api/stats') => new Request(url, { method: 'POST', body: JSON.stringify(body) });

/** What stats.ts sends, in the shape it builds it (the s1 fields and the collector's window). */
const s2 = {
  s: 2,
  ver: 'a1b2c3d',
  dev: 'desktop',
  q: 'high',
  load: '10-20s',
  fps: '58-90',
  len: '5-15m',
  zones: ['Bellagio', 'The Linq Promenade', 'Caesars Palace'],
  missions: ['m-one'],
  goals: ['g-one', 'g-two'],
  seq: 1,
  why: 'exit',
  play: 4.5,
  started: true,
  fh: [4000, 300, 40, 12, 5, 1],
  qd: 1,
  qu: 0,
  t: [180, 40, 30, 20],
  mi: [0.42, 1.25],
  cars: 2,
  busted: 1,
  stars: 3,
  hw: 'scr=L;mem=8;cpu=9-16;gpu=nvidia',
  feat: ['map', 'phone', 'pad', 'q-pinned', 'wear:tophat'],
  ev: { steals: 3, shop: 1, interiors: 4 },
  last: 'Bellagio',
  lm: 'm-two',
};

test('s2: the layout of the data point, blob by blob and double by double', async () => {
  const { env, stats } = fakeEnv();
  const res = await worker.fetch(post(s2), env);
  assert.equal(res.status, 204);
  assert.equal(stats.length, 1);
  const p = stats[0];
  assert.deepEqual(p.indexes, ['desktop']);
  assert.deepEqual(p.blobs, [
    's2', // 1 schema
    'a1b2c3d', // 2 version
    'desktop', // 3 device
    'high', // 4 quality
    '10-20s', // 5 time to Ready
    '58-90', // 6 median fps bucket
    '5-15m', // 7 length so far
    'Bellagio', 'The Linq Promenade', 'Caesars Palace', // 8-10 zones
    'm-one', // 11 missions finished
    'g-one,g-two', // 12 goals finished
    'XX', // 13 country
    'live', // 14 site
    'exit', // 15 why
    'yes', // 16 got past the title
    'scr=L;mem=8;cpu=9-16;gpu=nvidia', // 17 hardware
    'map,phone,pad,q-pinned,wear:tophat', // 18 features
    'steals:3,shop:1,interiors:4', // 19 events
    'Bellagio|m-two', // 20 where it ended
  ]);
  assert.deepEqual(p.doubles, [
    1, // 1 report
    4.5, // 2 minutes
    1, // 3 report number
    4000, 300, 40, 12, 5, 1, // 4-9 frame times
    1, 0, // 10-11 quality steps
    180, 40, 30, 20, // 12-15 seconds by mode
    0.42, 1.25, // 16-17 miles
    2, 1, 3, // 18-20 cars, busted, peak wanted
  ]);
  assert.equal(p.blobs.length, 20);
  assert.equal(p.doubles.length, 20);
});

test('s2: preview host, and the old s1 point is exactly what it was', async () => {
  const { env, stats } = fakeEnv();
  await worker.fetch(post(s2, 'https://catsmoke-preview.example.workers.dev/api/stats'), env);
  assert.equal(stats[0].blobs[13], 'preview');
  const s1 = { s: 1, ver: 'a1b2c3d', dev: 'phone', q: 'medium', load: '20-40s', fps: '30-45', len: '1-5m', zones: ['Bellagio'], missions: [], goals: [], seq: 2, why: 'hide', play: 1.2, started: true };
  await worker.fetch(post(s1), env);
  assert.deepEqual(stats[1].blobs, ['s1', 'a1b2c3d', 'phone', 'medium', '20-40s', '30-45', '1-5m', 'Bellagio', '', '', '', '', 'XX', 'live', 'hide', 'yes']);
  assert.deepEqual(stats[1].doubles, [1, 1.2, 2]);
});

test('s2: anything unexpected is dropped or clamped, never stored', async () => {
  const { env, stats } = fakeEnv();
  await worker.fetch(
    post({
      ...s2,
      fh: [-5, 1e9, 'x', null, 7.6],
      qd: 99,
      t: [1e6, -1, 1.4],
      mi: [500, 0.123],
      cars: 1000,
      busted: -3,
      stars: 9,
      hw: 'scr=L;mem=8;cpu=9-16;gpu=nvidia;ua=Mozilla/5.0',
      feat: ['map', 'user-agent', 'wear:../../etc', 'wear:ok-id', 'map', 42, { a: 1 }, ...Array(60).fill('menu')],
      ev: { steals: 500, begs: -2, hacked: 9, shop: 'many', seats: 2.6 },
      last: 'Bellagio <script>alert(1)</script> a very long zone name that goes on and on and on past the limit',
      lm: 'Not A Mission!',
      unknown: 'ignored',
    }),
    env
  );
  const p = stats[0];
  assert.deepEqual(p.doubles.slice(3, 9), [0, 1000000, 0, 0, 8, 0]);
  assert.equal(p.doubles[9], 20); // qd clamps to 20
  assert.deepEqual(p.doubles.slice(11, 15), [3600, 0, 1, 0]);
  assert.deepEqual(p.doubles.slice(15, 17), [99, 0.12]);
  assert.deepEqual(p.doubles.slice(17), [99, 0, 5]);
  assert.equal(p.blobs[16], ''); // a hardware line with anything extra is no line
  assert.equal(p.blobs[17], 'map,wear:ok-id,menu');
  assert.equal(p.blobs[18], 'steals:99,seats:3');
  assert.equal(p.blobs[19].endsWith('|'), true);
  assert.ok(p.blobs[19].length <= 48 + 1, 'a zone is cut at 48 characters');
  assert.equal(p.blobs[19].includes('<'), false);
  const bytes = p.blobs.reduce((a, b) => a + Buffer.byteLength(b), 0);
  assert.ok(bytes < 2048, `a point is small (${bytes} bytes)`);
  assert.ok(p.blobs[17].split(',').length <= MAX_FEAT);
});

test('s2: a body that is not a report, and a schema that is not ours, are refused', async () => {
  const { env, stats } = fakeEnv();
  assert.equal((await worker.fetch(post({ s: 3 }), env)).status, 400);
  assert.equal((await worker.fetch(post({ s: '2' }), env)).status, 400);
  assert.equal((await worker.fetch(new Request('https://catsmoke.lou.zone/api/stats', { method: 'POST', body: '[1]' }), env)).status, 400);
  assert.equal(stats.length, 0);
});

test('the lists the Worker checks are the collector\'s own (one list, imported)', () => {
  const src = read('worker/index.ts');
  assert.match(src, /import \{[^}]*EV_KEYS[^}]*FEAT_TOKENS[^}]*\} from '\.\.\/src\/statsCollect\.ts'/);
  assert.equal(new Set(EV_KEYS).size, EV_KEYS.length);
  assert.equal(new Set(FEAT_TOKENS).size, FEAT_TOKENS.length);
});

// ---------------------------------------------------------------- the page and the Worker agree
test('every field the Worker reads is one the page sends, and every field the page sends is read', () => {
  const page = read('src/stats.ts');
  const literal = /const report = \{([\s\S]*?)\n      \};/.exec(page)?.[1] ?? '';
  const sent = new Set([...literal.matchAll(/^\s{8}(\w+)[:,]/gm)].map((m) => m[1]));
  const c = new StatsCollector();
  for (const k of Object.keys(c.snapshot())) sent.add(k);
  sent.delete('hw'); // only in a visit's first report, but it is a field
  sent.add('hw');
  const w = read('worker/index.ts');
  const handler = w.slice(w.indexOf('async function handleStats'), w.indexOf('// Crash report data point'));
  const read_ = new Set([...handler.matchAll(/\br\.(\w+)/g)].map((m) => m[1]));
  for (const k of ['fh', 'qd', 'qu', 't', 'mi', 'cars', 'busted', 'stars']) read_.add(k); // read through list(r.xxx, n) and num(r.xxx)
  for (const k of read_) assert.ok(sent.has(k), `the Worker reads r.${k}, which the page does not send`);
  for (const k of sent) assert.ok(read_.has(k) || k === 's', `the page sends ${k}, which the Worker never reads`);
});

const ENV = { dnt: false, gpc: false, beacon: true, force: null, quietBuild: false, webdriver: false };

test('the rules for sending: Do Not Track, Global Privacy Control, ?stats=0, a test browser and a dev build, with ?stats=1 only where it may', () => {
  const cases = [
    // [what is different from a player on the live site, sent?]
    [{}, true],
    [{ force: '1' }, true],
    [{ force: 'yes' }, true], // anything but 0 and 1 is no override
    [{ dnt: true }, false],
    [{ gpc: true }, false],
    [{ dnt: true, force: '1' }, false], // an opt-out is never overridden
    [{ gpc: true, force: '1' }, false],
    [{ force: '0' }, false],
    [{ beacon: false }, false],
    [{ webdriver: true }, false],
    [{ webdriver: true, force: '1' }, true], // a lane's own live check can say so on purpose
    [{ webdriver: true, force: '0' }, false],
    [{ webdriver: true, force: 'yes' }, false],
    [{ quietBuild: true }, false],
    [{ quietBuild: true, force: '1' }, true],
    [{ quietBuild: true, webdriver: true, force: '1' }, true],
    [{ quietBuild: true, dnt: true, force: '1' }, false],
  ];
  for (const [diff, want] of cases) assert.equal(reportingAllowed({ ...ENV, ...diff }), want, JSON.stringify(diff));
});

test('stats.ts takes every one of those inputs from the browser and hands them to reportingAllowed', () => {
  const page = read('src/stats.ts');
  const body = /function enabled\(\)[\s\S]*?\n}\n/.exec(page)?.[0] ?? '';
  assert.match(body, /return reportingAllowed\(\{/);
  for (const needle of ["n.doNotTrack === '1'", "w.doNotTrack === '1'", "n.msDoNotTrack === '1'", 'n.globalPrivacyControl === true', "typeof n.sendBeacon === 'function'", "get('stats')", 'import.meta.env.DEV', "import.meta.env.MODE === 'check'", 'n.webdriver === true'])
    assert.ok(body.includes(needle), `enabled() does not read ${needle}`);
});

test('frame(): runs every frame and allocates nothing (no closure, no array or object made, no array method)', () => {
  const src = read('src/statsCollect.ts');
  const frame = /\n  frame\(ms: number[^\n]*\n([\s\S]*?)\n  }\n/.exec(src)?.[1] ?? '';
  assert.ok(frame.length > 100, 'found the body of frame()');
  for (const [name, re] of [['an arrow function', /=>/], ['a function', /\bfunction\b/], ['new', /\bnew\b/], ['an array literal', /=\s*\[|\(\s*\[|,\s*\[/], ['an object literal', /=\s*\{|\(\s*\{/], ['an array method', /\.(map|filter|findIndex|find|forEach|reduce|slice|concat|push)\(/], ['a spread', /\.\.\./], ['Math.hypot', /Math\.hypot/], ['a template string', /`/]])
    assert.equal(re.test(frame), false, `frame() has ${name}`);
  assert.match(src, /private fh = new Uint32Array\(6\)/);
  // the page's per-frame callback is the same: reads, a call and the next requestAnimationFrame
  const page = read('src/stats.ts');
  const countFrame = /const countFrame = \(now: number\) => \{([\s\S]*?)\n  };/.exec(page)?.[1] ?? '';
  assert.ok(countFrame.length > 100, 'found countFrame');
  for (const [name, re] of [['an arrow function', /=>/], ['new', /\bnew\b/], ['an object literal', /=\s*\{|\(\s*\{/], ['an array method', /\.(map|filter|findIndex|find|forEach|reduce|slice|concat)\(/], ['mode()', /\.mode\(\)/], ['zone()', /\.zone\(\)/]])
    assert.equal(re.test(countFrame), false, `the per-frame callback has ${name}`);
});

test('the buckets of frame() are FRAME_EDGES_MS: each edge belongs to the bucket above it', () => {
  const c = new StatsCollector();
  for (const e of FRAME_EDGES_MS) {
    c.frame(e - 0.01, 0, 0, false);
    c.frame(e, 0, 0, false);
  }
  c.frame(9999, 0, 0, false); // a long frame is the top bucket; 10 s and more is a suspended tab, not a frame
  assert.deepEqual(c.snapshot().fh, [1, 2, 2, 2, 2, 2]);
});

test('the texts say what is sent: the README and the privacy page name every kind of field', () => {
  const readme = read('README.md');
  const privacy = read('public/privacy.html').replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/g, ' ');
  for (const [name, text] of [['README', readme.slice(readme.indexOf('## Stats'), readme.indexOf('## Load counts'))], ['privacy.html', privacy]]) {
    for (const word of ['frame', 'miles', 'screen', 'memory', 'gamepad', 'wearing', 'wanted', 'test tool'])
      assert.ok(text.toLowerCase().includes(word), `${name} does not mention "${word}"`);
  }
  assert.match(readme, /HARDWARE_BANDS/);
});

test("the Worker drops an error report that is Cloudflare's own beacon (and still takes the game's)", async () => {
  const errors = [];
  const env = { ERRORS: { writeDataPoint: (p) => errors.push(p) }, STATS: { writeDataPoint() {} }, LOADS: { writeDataPoint() {} }, ASSETS: { fetch: async () => new Response('asset') } };
  const report = { s: 1, k: 'fatal', f: 'files', msg: '/beacon.min.js/vcd15cbe7772f49c399c6a5babf22c1241717689176015', src: '', stack: '', ver: 'a1b2c3d', dev: 'desktop', br: 'chrome', os: 'windows', q: 'high', phase: 'loading', gpu: 'nvidia', n: 1 };
  const res = await worker.fetch(new Request('https://catsmoke.lou.zone/api/error', { method: 'POST', body: JSON.stringify(report) }), env);
  assert.equal(res.status, 204);
  assert.equal(errors.length, 0);
  await worker.fetch(new Request('https://catsmoke.lou.zone/api/error', { method: 'POST', body: JSON.stringify({ ...report, msg: '/assets/index-abc.js' }) }), env);
  assert.equal(errors.length, 1);
});

test('the biggest report the page can build is taken, and a body over the limit is still refused', async () => {
  const id = (n) => 'm' + 'x'.repeat(n);
  const biggest = {
    ...s2,
    zones: ['z'.repeat(48), 'y'.repeat(48), 'x'.repeat(48)],
    missions: Array.from({ length: 12 }, () => id(31)),
    goals: Array.from({ length: 12 }, () => id(31)),
    fh: [999999, 999999, 999999, 999999, 999999, 999999],
    t: [3600, 3600, 3600, 3600],
    mi: [99, 99],
    feat: [...FEAT_TOKENS, ...Array.from({ length: 6 }, (_, i) => `wear:${'w'.repeat(30)}${i}`)],
    ev: Object.fromEntries(EV_KEYS.map((k) => [k, 99])),
    last: 'z'.repeat(48),
    lm: id(31),
  };
  const body = JSON.stringify(biggest);
  assert.ok(body.length < 4096, `the biggest report is ${body.length} bytes`);
  const { env, stats } = fakeEnv();
  assert.equal((await worker.fetch(new Request('https://catsmoke.lou.zone/api/stats', { method: 'POST', body }), env)).status, 204);
  assert.equal(stats.length, 1);
  assert.equal((await worker.fetch(new Request('https://catsmoke.lou.zone/api/stats', { method: 'POST', body: JSON.stringify({ ...s2, ver: 'x'.repeat(5000) }) }), env)).status, 413);
});
