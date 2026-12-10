#!/usr/bin/env node
// How many loads of the game work, and where the others stop: reads the load pings (`catsmoke_loads`, README "Load counts") and the crash reports
// (`catsmoke_errors`, README "Crash reports") from Cloudflare Workers Analytics Engine and prints, for the last N minutes, hours or days:
//   - per game version and kind of device: loads started, reached Ready, showed the "can't start" card, showed the "keeps closing" card
//     (loop: the game did not start, the device had just died twice), were left before any of those, and were lost
//     (lost = started - ready - failed - loop - left: a page the browser killed says nothing, so it is the start with no second ping);
//   - the lost loads by the step they had reached (a later load of the same page reports it: "the page was lost while loading, after: strip-7");
//   - the "can't start" cards and other fatal reports by kind.
//
//   CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node scripts/crash-summary.mjs [24h|90m|7d] [--site live|preview] [--json]
//
// The token needs "Account Analytics: Read". Counts are estimates when Analytics Engine sampled a busy minute (every row is weighted by its
// _sample_interval); the two sources (a ping, a crash report) are separate requests and a few never arrive, so "lost" is a count to watch, not an exact one.
import { fileURLToPath } from 'node:url';

const UNITS = { m: 'MINUTE', h: 'HOUR', d: 'DAY' };
const MAX_DAYS = 90; // the datasets are kept for three months
const STAGE_ORDER = ['html', 'first', 'main', 'gl', 'renderer', 'strip', 'tail', 'warm', 'alive', 'ready'];
const LOST_PREFIX = 'the page was lost while loading, after: ';

/** "24h", "90m", "7d" (default 24h) → { n, unit: 'HOUR', label: '24h' }. */
export function parseSpan(text = '24h') {
  const m = /^(\d{1,4})([mhd])$/.exec(String(text).trim());
  if (!m) throw new Error(`"${text}" is not a span: use a number and m, h or d, like 90m, 24h or 7d`);
  const n = Number(m[1]);
  const minutes = n * { m: 1, h: 60, d: 1440 }[m[2]];
  if (n < 1 || minutes > MAX_DAYS * 1440) throw new Error(`the span must be 1 minute to ${MAX_DAYS} days`);
  return { n, unit: UNITS[m[2]], label: `${n}${m[2]}` };
}

/** The three queries (Analytics Engine SQL). `site` and the span are checked values, never pasted text. */
export function queries(span, site) {
  if (site !== 'live' && site !== 'preview') throw new Error('--site is live or preview');
  const suffix = site === 'live' ? '' : '_preview';
  const since = `timestamp > NOW() - INTERVAL '${span.n}' ${span.unit}`;
  const lostLike = `${LOST_PREFIX.replace(/'/g, "''")}%`;
  return {
    loads: `SELECT blob2 AS ver, blob4 AS dev, blob3 AS ev, SUM(_sample_interval * double1) AS n FROM catsmoke_loads${suffix} WHERE blob9 = '${site}' AND ${since} GROUP BY ver, dev, ev FORMAT JSON`,
    lost: `SELECT blob2 AS ver, blob8 AS dev, blob5 AS msg, SUM(_sample_interval * double1) AS n FROM catsmoke_errors${suffix} WHERE blob15 = '${site}' AND blob3 = 'fatal' AND blob4 = 'crash' AND blob5 LIKE '${lostLike}' AND ${since} GROUP BY ver, dev, msg FORMAT JSON`,
    cards: `SELECT blob2 AS ver, blob8 AS dev, blob4 AS card, SUM(_sample_interval * double1) AS n FROM catsmoke_errors${suffix} WHERE blob15 = '${site}' AND blob3 = 'fatal' AND ${since} GROUP BY ver, dev, card FORMAT JSON`,
  };
}

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const blank = (v) => (typeof v === 'string' && v ? v : '?');

/** Rows from the three queries → what the report prints. */
export function summarize({ loads = [], lost = [], cards = [] }) {
  const groups = new Map(); // `${ver}|${dev}` → counts
  const add = (ver, dev, ev, n) => {
    const key = `${blank(ver)}|${blank(dev)}`;
    const g = groups.get(key) ?? { ver: blank(ver), dev: blank(dev), start: 0, ready: 0, failed: 0, loop: 0, left: 0 };
    if (ev in g) g[ev] += n;
    groups.set(key, g);
  };
  for (const r of loads) add(r.ver, r.dev, r.ev, num(r.n));
  const versions = [...groups.values()].map((g) => ({ ...g, lost: Math.max(0, Math.round(g.start - g.ready - g.failed - g.loop - g.left)) }));
  versions.sort((a, b) => b.start - a.start || a.ver.localeCompare(b.ver));
  const total = { ver: 'all', dev: 'all', start: 0, ready: 0, failed: 0, loop: 0, left: 0, lost: 0 };
  for (const v of versions) for (const k of ['start', 'ready', 'failed', 'loop', 'left', 'lost']) total[k] += v[k];

  const steps = new Map(); // step → { desktop, phone, tablet, ?, background }
  for (const r of lost) {
    const m = /after: ([a-z0-9-]{1,24})( \(the page was in the background\))?$/.exec(String(r.msg ?? ''));
    const step = m ? m[1] : 'unknown';
    const s = steps.get(step) ?? { step, desktop: 0, phone: 0, tablet: 0, '?': 0, total: 0, background: 0 };
    const dev = ['desktop', 'phone', 'tablet'].includes(r.dev) ? r.dev : '?';
    s[dev] += num(r.n);
    s.total += num(r.n);
    if (m && m[2]) s.background += num(r.n);
    steps.set(step, s);
  }
  const rank = (step) => {
    const base = step.replace(/-\d+$/, '');
    const i = STAGE_ORDER.indexOf(base);
    return [i < 0 ? 99 : i, Number((/-(\d+)$/.exec(step) ?? [])[1] ?? 0)];
  };
  const lostSteps = [...steps.values()].sort((a, b) => {
    const [ra, na] = rank(a.step);
    const [rb, nb] = rank(b.step);
    return ra - rb || na - nb || a.step.localeCompare(b.step);
  });

  const cardMap = new Map();
  for (const r of cards) {
    const key = `${blank(r.ver)}|${blank(r.dev)}|${blank(r.card)}`;
    const c = cardMap.get(key) ?? { ver: blank(r.ver), dev: blank(r.dev), card: blank(r.card), n: 0 };
    c.n += num(r.n);
    cardMap.set(key, c);
  }
  const fatalCards = [...cardMap.values()].sort((a, b) => b.n - a.n || a.card.localeCompare(b.card));
  return { versions, total, lostSteps, fatalCards };
}

const pad = (v, w, right = false) => (right ? String(v).padStart(w) : String(v).padEnd(w));
const pct = (n, of) => (of > 0 ? `${((100 * n) / of).toFixed(1)}%` : '-');
const whole = (n) => String(Math.round(n));

/** Plain-text report. */
export function render(sum, { span, site, now = new Date() }) {
  const out = [];
  out.push(`Smoking Cat Simulator: loads and crashes, ${site} site, last ${span.label} (to ${now.toISOString().slice(0, 16).replace('T', ' ')} UTC)`);
  out.push('');
  out.push('Loads: started = ready + failed (the "can\'t start" card) + loop (the "keeps closing" card, the game did not start) + left (closed before any of those) + lost (no second ping)');
  const rows = [['version', 'device', 'started', 'ready', 'failed', 'loop', 'left', 'lost', 'ready%', 'lost%']];
  for (const v of [...sum.versions.slice(0, 20), sum.total]) {
    rows.push([v.ver, v.dev, whole(v.start), whole(v.ready), whole(v.failed), whole(v.loop), whole(v.left), whole(v.lost), pct(v.ready, v.start), pct(v.lost, v.start)]);
  }
  if (sum.versions.length > 20) rows.splice(21, 0, ['...', `(${sum.versions.length - 20} more)`, '', '', '', '', '', '', '', '']);
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  rows.forEach((r, i) => {
    out.push('  ' + r.map((c, j) => pad(c, widths[j], j >= 2)).join('  '));
    if (i === 0) out.push('  ' + widths.map((w) => '-'.repeat(w)).join('  '));
  });
  if (sum.total.start === 0) out.push('  (no loads in this span)');
  out.push('');
  out.push('Lost loads by the step they had reached (reported by the next load of the same page, so it counts the ones that came back)');
  if (!sum.lostSteps.length) out.push('  (none)');
  else {
    const srows = [['step', 'desktop', 'phone', 'tablet', 'total', 'in background']];
    for (const s of sum.lostSteps) srows.push([s.step, whole(s.desktop), whole(s.phone), whole(s.tablet + s['?']), whole(s.total), whole(s.background)]);
    const sw = srows[0].map((_, i) => Math.max(...srows.map((r) => String(r[i]).length)));
    srows.forEach((r, i) => {
      out.push('  ' + r.map((c, j) => pad(c, sw[j], j >= 1)).join('  '));
      if (i === 0) out.push('  ' + sw.map((w) => '-'.repeat(w)).join('  '));
    });
  }
  out.push('');
  out.push('Fatal reports by kind ("crash" includes the lost loads above; files, webgl, old, model are the "can\'t start" cards)');
  if (!sum.fatalCards.length) out.push('  (none)');
  else {
    const crows = [['version', 'device', 'kind', 'count']];
    for (const c of sum.fatalCards.slice(0, 20)) crows.push([c.ver, c.dev, c.card, whole(c.n)]);
    const cw = crows[0].map((_, i) => Math.max(...crows.map((r) => String(r[i]).length)));
    crows.forEach((r, i) => {
      out.push('  ' + r.map((c, j) => pad(c, cw[j], j === 3)).join('  '));
      if (i === 0) out.push('  ' + cw.map((w) => '-'.repeat(w)).join('  '));
    });
  }
  out.push('');
  out.push('Numbers are weighted estimates when a busy minute was sampled. Pings and reports are separate requests, so "lost" can be off by the few that never arrived.');
  return out.join('\n');
}

async function sql(query, { account, token, fetchImpl }) {
  const res = await fetchImpl(`https://api.cloudflare.com/client/v4/accounts/${account}/analytics_engine/sql`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'text/plain' },
    body: query,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Cloudflare answered ${res.status}: ${text.slice(0, 300)}`);
  try {
    return JSON.parse(text).data ?? [];
  } catch {
    throw new Error(`Cloudflare's answer was not JSON: ${text.slice(0, 200)}`);
  }
}

/** The command: argv without node and the script. Returns the exit code. */
export async function run({ argv = [], env = {}, fetchImpl = globalThis.fetch, out = (s) => console.log(s), err = (s) => console.error(s), now = new Date() } = {}) {
  let spanText;
  let site = 'live';
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') json = true;
    else if (a === '--site') site = argv[++i];
    else if (a.startsWith('--site=')) site = a.slice(7);
    else if (a === '-h' || a === '--help') {
      out('usage: CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node scripts/crash-summary.mjs [24h|90m|7d] [--site live|preview] [--json]');
      return 0;
    } else if (!a.startsWith('-') && spanText === undefined) spanText = a;
    else {
      err(`unknown argument: ${a}`);
      return 2;
    }
  }
  let span;
  let q;
  try {
    span = parseSpan(spanText);
    q = queries(span, site);
  } catch (e) {
    err(e.message);
    return 2;
  }
  const account = env.CLOUDFLARE_ACCOUNT_ID;
  const token = env.CLOUDFLARE_API_TOKEN;
  if (!account || !token) {
    err('set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN (a token with Account Analytics: Read)');
    return 2;
  }
  try {
    const [loads, lost, cards] = await Promise.all([sql(q.loads, { account, token, fetchImpl }), sql(q.lost, { account, token, fetchImpl }), sql(q.cards, { account, token, fetchImpl })]);
    const sum = summarize({ loads, lost, cards });
    out(json ? JSON.stringify({ span: span.label, site, ...sum }, null, 2) : render(sum, { span, site, now }));
    return 0;
  } catch (e) {
    err(e.message);
    return 1;
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = await run({ argv: process.argv.slice(2), env: process.env });
}
