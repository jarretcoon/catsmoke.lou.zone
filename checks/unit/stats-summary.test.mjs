// scripts/stats-summary.mjs (README "Stats"): the queries, the tables made from their rows, and the command (the span and site checks, --sql, a fake Cloudflare).
import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSpan } from '../../scripts/crash-summary.mjs';
import { queries, render, run, summarize } from '../../scripts/stats-summary.mjs';
import { EV_KEYS, FEAT_TOKENS } from '../../src/statsCollect.ts';

const span = parseSpan('7d');

test('the queries name the right columns of the s2 point and only the checked span and site', () => {
  const q = queries(span, 'live');
  assert.deepEqual(Object.keys(q), ['visits', 'smooth', 'play', 'used', 'hardware', 'loads', 'ends']);
  for (const text of Object.values(q)) {
    assert.match(text, /FROM catsmoke_stats WHERE blob14 = 'live' AND timestamp > NOW\(\) - INTERVAL '7' DAY/);
    assert.match(text, / FORMAT JSON$/);
  }
  assert.match(q.smooth, /double4\).*double9\).*double10\).*double11\)/);
  assert.match(q.play, /double12\).*double13\).*double14\).*double15\).*double16\).*double17\).*double18\).*double19\).*double20/);
  assert.match(q.hardware, /blob17/);
  assert.match(q.ends, /blob20/);
  // one column per feature token and per event key, and the comma matching cannot take "map" for "wear:map-hat"
  for (const t of FEAT_TOKENS) assert.ok(q.used.includes(`AS f_${t.replace(/-/g, '_')}`), t);
  for (const k of EV_KEYS) assert.ok(q.used.includes(`AS e_${k}`), k);
  assert.match(q.used, /blob18 = 'map' OR blob18 LIKE 'map,%' OR blob18 LIKE '%,map,%' OR blob18 LIKE '%,map'/);
  assert.equal(queries(span, 'preview').visits.includes('FROM catsmoke_stats_preview WHERE blob14 = \'preview\''), true);
  assert.throws(() => queries(span, "live' OR 1=1 --"), /--site is live or preview/);
});

const rows = {
  visits: [{ dev: 'desktop', schema: 's1', reports: '40', visits: '30', minutes: 120 }, { dev: 'desktop', schema: 's2', reports: '100', visits: '60', minutes: 600 }, { dev: 'phone', schema: 's2', reports: '10', visits: '9', minutes: 30 }],
  smooth: [{ dev: 'desktop', q: 'high', f1: '9000', f2: '700', f3: '200', f4: '60', f5: '30', f6: '10', qd: '3', qu: '1', minutes: 600 }],
  play: [{ dev: 'desktop', foot: '20000', drive: '10000', interior: '4000', menu: '2000', walked: '12.5', driven: '30', cars: '4', busted: '2', three_stars: '5', five_stars: '1', minutes: 600, reports: '100' }],
  used: [{ dev: 'desktop', reports: '100', f_map: '50', f_pad: '10', f_q_pinned: '25', e_steals: '20', e_seats: '5' }],
  hardware: [
    { dev: 'desktop', hw: 'scr=L;mem=8;cpu=9-16;gpu=nvidia', visits: '30' },
    { dev: 'desktop', hw: 'scr=M;mem=4;cpu=1-4;gpu=intel', visits: '10' },
  ],
  loads: [{ dev: 'desktop', q: 'high', load: '10-20s', fps: '58-90', visits: '50' }],
  ends: [{ last: 'Bellagio|m-two', n: '12' }, { last: 'Bellagio|', n: '8' }, { last: 'The Linq Promenade|m-two', n: '5' }],
};

test('summarize turns rows into shares, per-hour rates and marginals', () => {
  const s = summarize(rows);
  assert.deepEqual(s.totals, { reports: 150, visits: 99, minutes: 750 });
  const sm = s.smooth[0];
  assert.equal(sm.frames, 10000);
  assert.equal(sm.p60, 0.9);
  assert.equal(sm.p40, 0.97);
  assert.equal(sm.p30, 0.99);
  assert.equal(sm.hitch, 0.001);
  assert.equal(sm.downPerHour, 0.3); // 3 steps in 10 hours
  const p = s.play[0];
  assert.equal(p.foot, 20000 / 36000);
  assert.equal(p.walkedPerHour, 1.25);
  assert.equal(s.used[0].feat.map, 0.5);
  assert.equal(s.used[0].feat.touch, 0);
  assert.equal(s.used[0].ev.steals, 0.2);
  assert.deepEqual(s.hardware.marginals.scr.desktop, { L: 30, M: 10 });
  assert.deepEqual(s.hardware.marginals.gpu.desktop, { nvidia: 30, intel: 10 });
  assert.deepEqual(s.ends.zones, [{ name: 'Bellagio', n: 20 }, { name: 'The Linq Promenade', n: 5 }]);
  assert.deepEqual(s.ends.missions, [{ name: 'm-two', n: 17 }]);
});

test('render prints every section, and says so when s2 has no reports yet', () => {
  const text = render(summarize(rows), { span, site: 'live', now: new Date('2026-12-10T12:00:00Z') });
  for (const h of ['Reports and visits', 'How smooth it ran', 'What Lou did', 'What was used', 'The machines', 'Load time and typical frame rate', 'Where reports were sent from']) assert.ok(text.includes(h), h);
  assert.match(text, /desktop\s+high\s+10\s+10000\s+90%\s+97%\s+99%\s+0\.1%/);
  assert.match(text, /scr\s+desktop\s+L 75%, M 25%/);
  const empty = render(summarize({ visits: [{ dev: 'desktop', schema: 's1', reports: '3', visits: '3', minutes: 1 }] }), { span, site: 'live' });
  assert.match(empty, /\(no s2 reports yet\)/);
  assert.match(empty, /\(none yet\)/);
});

test('--sql prints the queries and reads nothing; a missing token is an error; a fake Cloudflare answers every query', async () => {
  const lines = [];
  let called = 0;
  const fetchImpl = async (url, init) => {
    called++;
    assert.match(url, /\/analytics_engine\/sql$/);
    assert.equal(init.headers.authorization, 'Bearer T');
    const key = Object.keys(rows).find((k) => init.body.includes(k === 'hardware' ? 'blob17 AS hw' : k === 'loads' ? 'blob6 AS fps' : k === 'ends' ? 'blob20 AS last' : k === 'visits' ? 'AS schema' : k === 'smooth' ? 'AS f1' : k === 'play' ? 'AS foot' : 'AS f_menu'));
    return { ok: true, status: 200, text: async () => JSON.stringify({ data: rows[key] ?? [] }) };
  };
  assert.equal(await run({ argv: ['24h', '--sql'], out: (s) => lines.push(s), fetchImpl }), 0);
  assert.equal(called, 0);
  assert.match(lines.join('\n'), /-- visits\nSELECT .*;\n/);
  assert.equal(lines.join('\n').includes('FORMAT JSON'), false);
  const errs = [];
  assert.equal(await run({ argv: [], env: {}, err: (s) => errs.push(s) }), 2);
  assert.match(errs[0], /CLOUDFLARE_ACCOUNT_ID/);
  assert.equal(await run({ argv: ['2w'], err: (s) => errs.push(s) }), 2);
  assert.equal(await run({ argv: ['--site', 'x'], err: (s) => errs.push(s) }), 2);
  const printed = [];
  assert.equal(await run({ argv: ['7d'], env: { CLOUDFLARE_ACCOUNT_ID: 'A', CLOUDFLARE_API_TOKEN: 'T' }, fetchImpl, out: (s) => printed.push(s), now: new Date('2026-12-10T00:00:00Z') }), 0);
  assert.equal(called, 7);
  assert.match(printed[0], /desktop\s+s2\s+100\s+60\s+10/);
});
