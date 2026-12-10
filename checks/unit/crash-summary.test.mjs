// scripts/crash-summary.mjs (README "Load counts"): the span and site checks, the three queries, the arithmetic (lost = started - ready - failed - loop - left),
// the order of the steps, and the command with a fake Cloudflare. Plain node --test, no network.
import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSpan, queries, render, run, summarize } from '../../scripts/crash-summary.mjs';

test('spans: a number and m, h or d, at most the three months the data is kept; anything else is refused', () => {
  assert.deepEqual(parseSpan(), { n: 24, unit: 'HOUR', label: '24h' });
  assert.deepEqual(parseSpan('90m'), { n: 90, unit: 'MINUTE', label: '90m' });
  assert.deepEqual(parseSpan('7d'), { n: 7, unit: 'DAY', label: '7d' });
  for (const bad of ['', 'abc', '5', '0h', '-1d', '1.5h', '91d', '10000m', "1' OR 1=1 --", '24 h', '24H']) assert.throws(() => parseSpan(bad), /span|must be/, bad);
});

test('queries: the live site reads the live datasets, a preview its _preview ones; only live or preview is accepted', () => {
  const live = queries(parseSpan('24h'), 'live');
  assert.match(live.loads, /FROM catsmoke_loads WHERE blob9 = 'live' AND timestamp > NOW\(\) - INTERVAL '24' HOUR GROUP BY ver, dev, ev FORMAT JSON/);
  assert.match(live.lost, /FROM catsmoke_errors WHERE blob15 = 'live' AND blob3 = 'fatal' AND blob4 = 'crash' AND blob5 LIKE 'the page was lost while loading, after: %'/);
  assert.match(live.cards, /FROM catsmoke_errors WHERE blob15 = 'live' AND blob3 = 'fatal' AND/);
  for (const q of Object.values(live)) assert.match(q, /SUM\(_sample_interval \* double1\) AS n/, 'every row is weighted by how many it stands for');
  const preview = queries(parseSpan('7d'), 'preview');
  assert.match(preview.loads, /FROM catsmoke_loads_preview WHERE blob9 = 'preview'.*INTERVAL '7' DAY/);
  assert.match(preview.cards, /FROM catsmoke_errors_preview WHERE blob15 = 'preview'/);
  for (const bad of ['', 'staging', "live' OR '1'='1", undefined]) assert.throws(() => queries(parseSpan('1h'), bad), /--site/);
});

const loadRows = [
  { ver: 'abc1234', dev: 'phone', ev: 'start', n: 100 },
  { ver: 'abc1234', dev: 'phone', ev: 'ready', n: 60 },
  { ver: 'abc1234', dev: 'phone', ev: 'failed', n: 3 },
  { ver: 'abc1234', dev: 'phone', ev: 'loop', n: 8 }, // the "keeps closing" card: a start that did not become a lost load
  { ver: 'abc1234', dev: 'phone', ev: 'left', n: 17 },
  { ver: 'abc1234', dev: 'desktop', ev: 'start', n: 400 },
  { ver: 'abc1234', dev: 'desktop', ev: 'ready', n: 395 },
  { ver: 'abc1234', dev: 'desktop', ev: 'left', n: 6 }, // more pings than starts (a sampled minute): never a negative count
  { ver: 'def5678', dev: 'phone', ev: 'start', n: '12.4' },
  { ver: 'def5678', dev: 'phone', ev: 'ready', n: '12' },
  { ver: '', dev: '', ev: 'start', n: 2 },
  { ver: 'abc1234', dev: 'phone', ev: 'nonsense', n: 999 },
];

test('lost = started - ready - failed - loop - left, never below zero, per version and device, with an "all" row', () => {
  const s = summarize({ loads: loadRows });
  const row = (ver, dev) => s.versions.find((v) => v.ver === ver && v.dev === dev);
  assert.equal(row('abc1234', 'phone').lost, 12);
  assert.equal(row('abc1234', 'phone').loop, 8);
  assert.equal(row('abc1234', 'desktop').lost, 0);
  assert.equal(row('def5678', 'phone').lost, 0);
  assert.equal(row('?', '?').lost, 2);
  assert.deepEqual([s.total.start, s.total.ready, s.total.failed, s.total.loop, s.total.left, s.total.lost], [514.4, 467, 3, 8, 23, 14]);
  assert.deepEqual(s.versions.map((v) => v.start), [400, 100, 12.4, 2], 'the busiest first');
});

test('lost loads are counted by the step they had reached, in the order a load goes through them, with the background ones noted', () => {
  const lost = [
    { ver: 'a', dev: 'phone', msg: 'the page was lost while loading, after: alive', n: 5 },
    { ver: 'b', dev: 'phone', msg: 'the page was lost while loading, after: alive', n: 4 },
    { ver: 'a', dev: 'desktop', msg: 'the page was lost while loading, after: strip-10', n: 1 },
    { ver: 'a', dev: 'phone', msg: 'the page was lost while loading, after: strip-2', n: 2 },
    { ver: 'a', dev: 'phone', msg: 'the page was lost while loading, after: strip-2 (the page was in the background)', n: 3 },
    { ver: 'a', dev: 'phone', msg: 'the page was lost while loading, after: html', n: 1 },
    { ver: 'a', dev: 'tablet', msg: 'the page was lost while loading, after: tail-21', n: 1 },
    { ver: 'a', dev: 'phone', msg: 'the page was lost while loading, after: <script>', n: 1 },
    { ver: 'a', dev: 'robot', msg: 'the page was lost while loading, after: warm', n: 1 },
  ];
  const s = summarize({ lost });
  assert.deepEqual(s.lostSteps.map((x) => x.step), ['html', 'strip-2', 'strip-10', 'tail-21', 'warm', 'alive', 'unknown']);
  const at = (step) => s.lostSteps.find((x) => x.step === step);
  assert.deepEqual([at('alive').phone, at('alive').total], [9, 9]);
  assert.deepEqual([at('strip-2').phone, at('strip-2').background, at('strip-2').total], [5, 3, 5]);
  assert.equal(at('tail-21').tablet, 1);
  assert.equal(at('warm')['?'], 1, 'an odd device is counted, under ?');
});

test('fatal cards are counted by kind, the most frequent first', () => {
  const s = summarize({ cards: [
    { ver: 'a', dev: 'phone', card: 'crash', n: 30 },
    { ver: 'a', dev: 'phone', card: 'webgl', n: 4 },
    { ver: 'a', dev: 'desktop', card: 'webgl', n: 9 },
    { ver: 'a', dev: 'desktop', card: 'webgl', n: 1 },
  ] });
  assert.deepEqual(s.fatalCards.map((c) => [c.dev, c.card, c.n]), [['phone', 'crash', 30], ['desktop', 'webgl', 10], ['phone', 'webgl', 4]]);
});

test('the report names every part and says when there is nothing', () => {
  const now = new Date('2026-12-09T20:15:00Z');
  const span = parseSpan('24h');
  const text = render(summarize({ loads: loadRows, lost: [{ ver: 'a', dev: 'phone', msg: 'the page was lost while loading, after: alive', n: 5 }], cards: [{ ver: 'a', dev: 'phone', card: 'crash', n: 5 }] }), { span, site: 'live', now });
  assert.match(text, /^Smoking Cat Simulator: loads and crashes, live site, last 24h \(to 2026-12-09 20:15 UTC\)/);
  assert.match(text, /started = ready \+ failed .* \+ loop /);
  assert.match(text, /version\s+device\s+started\s+ready\s+failed\s+loop\s+left\s+lost/);
  assert.match(text, /abc1234\s+phone\s+100\s+60\s+3\s+8\s+17\s+12\s+60\.0%\s+12\.0%/);
  assert.match(text, /all\s+all\s+514\s+467\s+3\s+8\s+23\s+14/);
  assert.match(text, /alive\s+0\s+5\s+0\s+5\s+0/);
  assert.match(text, /crash\s+5/);
  const empty = render(summarize({}), { span, site: 'preview', now });
  assert.match(empty, /preview site/);
  assert.match(empty, /\(no loads in this span\)/);
  assert.equal(empty.match(/\(none\)/g).length, 2);
});

/** A fake Cloudflare: answers each query by the table it names. */
function fakeCloudflare({ status = 200, rows = {} } = {}) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    const q = String(init.body);
    const data = q.includes('catsmoke_loads') ? rows.loads ?? [] : q.includes("blob5 LIKE") ? rows.lost ?? [] : rows.cards ?? [];
    return { ok: status === 200, status, text: async () => (status === 200 ? JSON.stringify({ meta: [], data, rows: data.length }) : 'nope') };
  };
  return { calls, fetchImpl };
}

test('the command: asks Cloudflare three times with the token, prints the report; --json prints the numbers', async () => {
  const cf = fakeCloudflare({ rows: { loads: loadRows, lost: [{ ver: 'a', dev: 'phone', msg: 'the page was lost while loading, after: warm', n: 7 }] } });
  const lines = [];
  const code = await run({ argv: ['6h', '--site', 'live'], env: { CLOUDFLARE_ACCOUNT_ID: 'acct1', CLOUDFLARE_API_TOKEN: 'tok1' }, fetchImpl: cf.fetchImpl, out: (s) => lines.push(s), err: (s) => lines.push('ERR ' + s) });
  assert.equal(code, 0, lines.join('\n'));
  assert.equal(cf.calls.length, 3);
  for (const c of cf.calls) {
    assert.equal(c.url, 'https://api.cloudflare.com/client/v4/accounts/acct1/analytics_engine/sql');
    assert.equal(c.init.method, 'POST');
    assert.equal(c.init.headers.authorization, 'Bearer tok1');
    assert.match(String(c.init.body), /INTERVAL '6' HOUR/);
  }
  assert.match(lines.join('\n'), /warm\s+0\s+7/);
  const json = [];
  assert.equal(await run({ argv: ['--json', '--site=preview'], env: { CLOUDFLARE_ACCOUNT_ID: 'a', CLOUDFLARE_API_TOKEN: 't' }, fetchImpl: cf.fetchImpl, out: (s) => json.push(s) }), 0);
  const parsed = JSON.parse(json[0]);
  assert.deepEqual([parsed.span, parsed.site, parsed.total.lost], ['24h', 'preview', 14]);
  assert.match(String(cf.calls.at(-1).init.body), /catsmoke_(loads|errors)_preview/);
});

test('the command: a missing token, a bad span or site, an unknown argument or a Cloudflare error is said in a line and is not success', async () => {
  const msg = [];
  const err = (s) => msg.push(s);
  const env = { CLOUDFLARE_ACCOUNT_ID: 'a', CLOUDFLARE_API_TOKEN: 't' };
  const none = fakeCloudflare();
  assert.equal(await run({ argv: [], env: {}, fetchImpl: none.fetchImpl, out() {}, err }), 2);
  assert.match(msg.pop(), /CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN/);
  assert.equal(await run({ argv: ['soon'], env, fetchImpl: none.fetchImpl, out() {}, err }), 2);
  assert.match(msg.pop(), /not a span/);
  assert.equal(await run({ argv: ['--site', 'staging'], env, fetchImpl: none.fetchImpl, out() {}, err }), 2);
  assert.match(msg.pop(), /--site/);
  assert.equal(await run({ argv: ['--wat'], env, fetchImpl: none.fetchImpl, out() {}, err }), 2);
  assert.match(msg.pop(), /unknown argument/);
  assert.equal(none.calls.length, 0, 'nothing is asked before the arguments are good');
  const bad = fakeCloudflare({ status: 403 });
  assert.equal(await run({ argv: [], env, fetchImpl: bad.fetchImpl, out() {}, err }), 1);
  assert.match(msg.pop(), /Cloudflare answered 403/);
  const help = [];
  assert.equal(await run({ argv: ['--help'], env: {}, out: (s) => help.push(s) }), 0);
  assert.match(help[0], /usage:/);
});
