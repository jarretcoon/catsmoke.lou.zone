#!/usr/bin/env node
// What people play and how it runs: reads the game's stats reports (`catsmoke_stats`, README "Stats", schema s2) from Cloudflare Workers
// Analytics Engine and prints, for the last N minutes, hours or days, plain tables:
//   - visits and reports by device and schema, minutes played;
//   - how smooth it ran: frames by time bucket per device and graphics setting (share at 60 fps and up, at 30 fps and up, hitches over 100 ms)
//     and Auto-quality's steps down and up per hour played;
//   - what Lou did: time on foot, driving, indoors and in a menu; miles walked and driven; cars taken, busted, the highest wanted level;
//   - what was used: the share of reports with each menu, key, setting and input type, and with each kind of count;
//   - the machines (first report of a visit): screen, memory, cores and graphics maker, one table each;
//   - load time and typical frame rate (every schema), and where visits ended (last zone, last mission).
//
//   CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node scripts/stats-summary.mjs [24h|90m|7d] [--site live|preview] [--json]
//   node scripts/stats-summary.mjs [span] --sql        prints the queries instead (nothing is read), ready to paste into any SQL console
//
// The token needs "Account Analytics: Read". Every row is weighted by its _sample_interval (an estimate when a busy minute was sampled).
// A report is a window of play (up to 5 minutes), not a visit: "visits" counts first reports (report number 1).
import { fileURLToPath } from 'node:url';
import { EV_KEYS, FEAT_TOKENS } from '../src/statsCollect.ts';
import { parseSpan } from './crash-summary.mjs';

const HW_PARTS = ['scr', 'mem', 'cpu', 'gpu'];

const tokenColumn = (prefix, key) => `${prefix}_${key.replace(/[^a-z0-9]/g, '_')}`;
/** SQL for "this comma list holds the item" (an item is the whole text, or between commas; `key:` items are `key:n`). Never pastes anything but the fixed lists. */
const holds = (col, item, isEvent) => {
  const at = isEvent ? `${item}:` : item;
  const first = isEvent ? `${col} LIKE '${at}%'` : `${col} = '${at}' OR ${col} LIKE '${at},%'`;
  const rest = isEvent ? `${col} LIKE '%,${at}%'` : `${col} LIKE '%,${at},%' OR ${col} LIKE '%,${at}'`;
  return `if(${first} OR ${rest}, 1, 0)`;
};

/** The queries (Analytics Engine SQL). `site` and the span are checked values, never pasted text. */
export function queries(span, site) {
  if (site !== 'live' && site !== 'preview') throw new Error('--site is live or preview');
  const suffix = site === 'live' ? '' : '_preview';
  const from = `FROM catsmoke_stats${suffix} WHERE blob14 = '${site}' AND timestamp > NOW() - INTERVAL '${span.n}' ${span.unit}`;
  const w = (expr) => `SUM(_sample_interval * ${expr})`;
  const sum = (n) => w(`double${n}`);
  const feats = FEAT_TOKENS.map((t) => `${w(holds('blob18', t, false))} AS ${tokenColumn('f', t)}`).join(', ');
  const evs = EV_KEYS.map((k) => `${w(holds('blob19', k, true))} AS ${tokenColumn('e', k)}`).join(', ');
  return {
    visits: `SELECT blob3 AS dev, blob1 AS schema, ${w('1')} AS reports, ${w('if(double3 = 1, 1, 0)')} AS visits, ${sum(2)} AS minutes ${from} GROUP BY dev, schema FORMAT JSON`,
    smooth: `SELECT blob3 AS dev, blob4 AS q, ${[4, 5, 6, 7, 8, 9].map((n, i) => `${sum(n)} AS f${i + 1}`).join(', ')}, ${sum(10)} AS qd, ${sum(11)} AS qu, ${sum(2)} AS minutes ${from} AND blob1 = 's2' GROUP BY dev, q FORMAT JSON`,
    play: `SELECT blob3 AS dev, ${sum(12)} AS foot, ${sum(13)} AS drive, ${sum(14)} AS interior, ${sum(15)} AS menu, ${sum(16)} AS walked, ${sum(17)} AS driven, ${sum(18)} AS cars, ${sum(19)} AS busted, ${w('if(double20 >= 3, 1, 0)')} AS three_stars, ${w('if(double20 >= 5, 1, 0)')} AS five_stars, ${sum(2)} AS minutes, ${w('1')} AS reports ${from} AND blob1 = 's2' GROUP BY dev FORMAT JSON`,
    used: `SELECT blob3 AS dev, ${w('1')} AS reports, ${feats}, ${evs} ${from} AND blob1 = 's2' GROUP BY dev FORMAT JSON`,
    hardware: `SELECT blob3 AS dev, blob17 AS hw, ${w('1')} AS visits ${from} AND blob1 = 's2' AND double3 = 1 AND blob17 != '' GROUP BY dev, hw ORDER BY visits DESC LIMIT 200 FORMAT JSON`,
    loads: `SELECT blob3 AS dev, blob4 AS q, blob5 AS load, blob6 AS fps, ${w('1')} AS visits ${from} AND double3 = 1 GROUP BY dev, q, load, fps FORMAT JSON`,
    ends: `SELECT blob20 AS last, ${w('1')} AS n ${from} AND blob1 = 's2' AND blob20 != '' AND blob15 != 'timer' GROUP BY last ORDER BY n DESC LIMIT 60 FORMAT JSON`,
  };
}

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const blank = (v) => (typeof v === 'string' && v ? v : '?');
const sumBy = (rows, key) => rows.reduce((a, r) => a + num(r[key]), 0);

/** Rows from the queries → what the report prints. */
export function summarize({ visits = [], smooth = [], play = [], used = [], hardware = [], loads = [], ends = [] }) {
  const smoothRows = smooth.map((r) => {
    const f = [1, 2, 3, 4, 5, 6].map((i) => num(r[`f${i}`]));
    const frames = f.reduce((a, b) => a + b, 0);
    const hours = num(r.minutes) / 60;
    return {
      dev: blank(r.dev),
      q: blank(r.q),
      frames,
      p60: frames ? f[0] / frames : 0, // 17 ms or less
      p40: frames ? (f[0] + f[1]) / frames : 0, // 25 ms or less
      p30: frames ? (f[0] + f[1] + f[2]) / frames : 0, // 34 ms or less
      hitch: frames ? f[5] / frames : 0, // over 100 ms
      downPerHour: hours > 0 ? num(r.qd) / hours : 0,
      upPerHour: hours > 0 ? num(r.qu) / hours : 0,
      hours,
    };
  }).sort((a, b) => b.frames - a.frames);

  const playRows = play.map((r) => {
    const secs = num(r.foot) + num(r.drive) + num(r.interior) + num(r.menu);
    const share = (v) => (secs ? num(v) / secs : 0);
    const hours = num(r.minutes) / 60;
    return {
      dev: blank(r.dev),
      hours,
      foot: share(r.foot),
      drive: share(r.drive),
      interior: share(r.interior),
      menu: share(r.menu),
      walked: num(r.walked),
      driven: num(r.driven),
      walkedPerHour: hours > 0 ? num(r.walked) / hours : 0,
      drivenPerHour: hours > 0 ? num(r.driven) / hours : 0,
      cars: num(r.cars),
      busted: num(r.busted),
      threeStars: num(r.three_stars),
      fiveStars: num(r.five_stars),
      reports: num(r.reports),
    };
  }).sort((a, b) => b.hours - a.hours);

  const usedRows = used.map((r) => {
    const reports = num(r.reports);
    const row = { dev: blank(r.dev), reports, feat: {}, ev: {} };
    for (const t of FEAT_TOKENS) row.feat[t] = reports ? num(r[tokenColumn('f', t)]) / reports : 0;
    for (const k of EV_KEYS) row.ev[k] = reports ? num(r[tokenColumn('e', k)]) / reports : 0;
    return row;
  }).sort((a, b) => b.reports - a.reports);

  const marginals = {}; // part → dev → value → visits
  let hwTotal = 0;
  for (const r of hardware) {
    const dev = blank(r.dev);
    const n = num(r.visits);
    hwTotal += n;
    for (const part of String(r.hw ?? '').split(';')) {
      const [k, v] = part.split('=');
      if (!HW_PARTS.includes(k) || !v) continue;
      const m = ((marginals[k] ??= {})[dev] ??= {});
      m[v] = (m[v] ?? 0) + n;
    }
  }

  const loadRows = new Map();
  const loadKey = (dev, q, load, fps) => `${blank(dev)}|${blank(q)}|${blank(load)}|${blank(fps)}`;
  for (const r of loads) loadRows.set(loadKey(r.dev, r.q, r.load, r.fps), { dev: blank(r.dev), q: blank(r.q), load: blank(r.load), fps: blank(r.fps), visits: num(r.visits) });

  const zones = new Map();
  const missions = new Map();
  for (const r of ends) {
    const [zone, mission] = String(r.last ?? '').split('|');
    const n = num(r.n);
    if (zone) zones.set(zone, (zones.get(zone) ?? 0) + n);
    if (mission) missions.set(mission, (missions.get(mission) ?? 0) + n);
  }
  const top = (m, k) => [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, k).map(([name, n]) => ({ name, n }));

  return {
    visits: visits.map((r) => ({ dev: blank(r.dev), schema: blank(r.schema), reports: num(r.reports), visits: num(r.visits), minutes: num(r.minutes) })).sort((a, b) => b.reports - a.reports),
    smooth: smoothRows,
    play: playRows,
    used: usedRows,
    hardware: { visits: hwTotal, marginals },
    loads: [...loadRows.values()].sort((a, b) => b.visits - a.visits),
    ends: { zones: top(zones, 12), missions: top(missions, 12) },
    totals: { reports: sumBy(visits, 'reports'), visits: sumBy(visits, 'visits'), minutes: sumBy(visits, 'minutes') },
  };
}

const pad = (v, w, right) => (right ? String(v).padStart(w) : String(v).padEnd(w));
const whole = (n) => String(Math.round(n));
const pct = (v) => (v > 0 ? `${(100 * v).toFixed(v < 0.1 ? 1 : 0)}%` : '0%');
const one = (n) => (Math.round(n * 10) / 10).toString();
const two = (n) => (Math.round(n * 100) / 100).toString();

function table(out, rows) {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  rows.forEach((r, i) => {
    out.push('  ' + r.map((c, j) => pad(c, widths[j], j >= 2 || (j >= 1 && /^[0-9.]/.test(String(rows[1]?.[j] ?? ''))))).join('  '));
    if (i === 0) out.push('  ' + widths.map((x) => '-'.repeat(x)).join('  '));
  });
}

/** Plain-text report. */
export function render(sum, { span, site, now = new Date() }) {
  const out = [];
  out.push(`Smoking Cat Simulator: stats, ${site} site, last ${span.label} (to ${now.toISOString().slice(0, 16).replace('T', ' ')} UTC)`);
  out.push('');
  out.push('Reports and visits (a visit = its first report; a report = up to 5 minutes of play)');
  if (!sum.visits.length) out.push('  (no reports in this span)');
  else {
    const rows = [['device', 'schema', 'reports', 'visits', 'hours played']];
    for (const v of sum.visits) rows.push([v.dev, v.schema, whole(v.reports), whole(v.visits), one(v.minutes / 60)]);
    rows.push(['all', '', whole(sum.totals.reports), whole(sum.totals.visits), one(sum.totals.minutes / 60)]);
    table(out, rows);
  }
  out.push('');
  out.push('How smooth it ran (s2: every frame while playing; 60 = 17 ms or less, 40 = 25 ms or less, 30 = 34 ms or less, hitch = over 100 ms)');
  if (!sum.smooth.length) out.push('  (no s2 reports yet)');
  else {
    const rows = [['device', 'setting', 'hours', 'frames', '>=60 fps', '>=40 fps', '>=30 fps', 'hitches', 'steps down/h', 'steps up/h']];
    for (const s of sum.smooth.slice(0, 20)) rows.push([s.dev, s.q, one(s.hours), whole(s.frames), pct(s.p60), pct(s.p40), pct(s.p30), pct(s.hitch), one(s.downPerHour), one(s.upPerHour)]);
    table(out, rows);
  }
  out.push('');
  out.push('What Lou did (time shares add up to 100%; miles are totals and per hour played)');
  if (!sum.play.length) out.push('  (no s2 reports yet)');
  else {
    const rows = [['device', 'hours', 'foot', 'driving', 'indoors', 'menus', 'mi walked', 'mi/h', 'mi driven', 'mi/h', 'cars', 'busted', '3+ stars', '5 stars']];
    for (const p of sum.play) rows.push([p.dev, one(p.hours), pct(p.foot), pct(p.drive), pct(p.interior), pct(p.menu), two(p.walked), one(p.walkedPerHour), two(p.driven), one(p.drivenPerHour), whole(p.cars), whole(p.busted), whole(p.threeStars), whole(p.fiveStars)]);
    table(out, rows);
  }
  out.push('');
  out.push('What was used (share of reports that had it)');
  if (!sum.used.length) out.push('  (no s2 reports yet)');
  else {
    const rows = [['', ...sum.used.map((u) => u.dev)], ['reports', ...sum.used.map((u) => whole(u.reports))]];
    for (const t of FEAT_TOKENS) rows.push([t, ...sum.used.map((u) => pct(u.feat[t]))]);
    for (const k of EV_KEYS) rows.push([`did ${k}`, ...sum.used.map((u) => pct(u.ev[k]))]);
    table(out, rows);
  }
  out.push('');
  out.push(`The machines (first report of a visit; ${whole(sum.hardware.visits)} visits)`);
  if (!sum.hardware.visits) out.push('  (none yet)');
  else {
    for (const part of HW_PARTS) {
      const byDev = sum.hardware.marginals[part] ?? {};
      for (const dev of Object.keys(byDev).sort()) {
        const total = Object.values(byDev[dev]).reduce((a, b) => a + b, 0);
        const cells = Object.entries(byDev[dev]).sort((a, b) => b[1] - a[1]).map(([v, n]) => `${v} ${pct(n / total)}`);
        out.push(`  ${pad(part, 4)} ${pad(dev, 8)} ${cells.join(', ')}`);
      }
    }
  }
  out.push('');
  out.push('Load time and typical frame rate of a visit (all schemas; top rows)');
  if (!sum.loads.length) out.push('  (none)');
  else {
    const rows = [['device', 'setting', 'load', 'fps', 'visits']];
    for (const l of sum.loads.slice(0, 15)) rows.push([l.dev, l.q, l.load, l.fps, whole(l.visits)]);
    table(out, rows);
  }
  out.push('');
  out.push('Where reports were sent from (hide or exit; the last zone and the mission in progress)');
  if (!sum.ends.zones.length && !sum.ends.missions.length) out.push('  (none yet)');
  else {
    const rows = [['zone', 'reports', 'mission', 'reports']];
    for (let i = 0; i < Math.max(sum.ends.zones.length, sum.ends.missions.length); i++) {
      const z = sum.ends.zones[i];
      const m = sum.ends.missions[i];
      rows.push([z?.name ?? '', z ? whole(z.n) : '', m?.name ?? '', m ? whole(m.n) : '']);
    }
    const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
    rows.forEach((r, i) => {
      out.push('  ' + r.map((c, j) => pad(c, widths[j], j === 1 || j === 3)).join('  '));
      if (i === 0) out.push('  ' + widths.map((x) => '-'.repeat(x)).join('  '));
    });
  }
  out.push('');
  out.push('Numbers are weighted estimates when a busy minute was sampled. Test browsers (navigator.webdriver) send nothing, so these are real players, but a lane\'s own live check with ?stats=1 does count.');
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
  let printSql = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') json = true;
    else if (a === '--sql') printSql = true;
    else if (a === '--site') site = argv[++i];
    else if (a.startsWith('--site=')) site = a.slice(7);
    else if (a === '-h' || a === '--help') {
      out('usage: CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node scripts/stats-summary.mjs [24h|90m|7d] [--site live|preview] [--json]\n       node scripts/stats-summary.mjs [24h|90m|7d] [--site live|preview] --sql   (print the queries, read nothing)');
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
    span = parseSpan(spanText ?? '7d');
    q = queries(span, site);
  } catch (e) {
    err(e.message);
    return 2;
  }
  if (printSql) {
    for (const [name, text] of Object.entries(q)) out(`-- ${name}\n${text.replace(/ FORMAT JSON$/, '')};\n`);
    return 0;
  }
  const account = env.CLOUDFLARE_ACCOUNT_ID;
  const token = env.CLOUDFLARE_API_TOKEN;
  if (!account || !token) {
    err('set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN (a token with Account Analytics: Read), or use --sql to print the queries');
    return 2;
  }
  try {
    const names = Object.keys(q);
    const rows = await Promise.all(names.map((n) => sql(q[n], { account, token, fetchImpl })));
    const sum = summarize(Object.fromEntries(names.map((n, i) => [n, rows[i]])));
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
