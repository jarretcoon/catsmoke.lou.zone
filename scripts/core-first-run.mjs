// Core-first run (loader step 3b, src/streaming/coreFirst.ts): loads the check build cold with and without `?loader=core` and prints, for each load, when
// the load's marks happened, what the core was, and which streamed districts were built at "Ready".
//
//   bun run build:check && node scripts/core-first-run.mjs [--runs=2] [--dist=dist-check] [--out=core-first.json]
//
// Four configurations, interleaved, each in a fresh browser context (cold cache, real GPU on this PC):
//   plain    no flags: the load as it is today
//   s1       ?district=s1: the real S1 districts registered, the loader as today (they are built only when Lou is within 0.3 mile: here, never)
//   core     ?district=s1&loader=core: Ready waits for the core of the real start (the compressed spawn: no district within 300 m, so the core is empty)
//   core-at  ?district=s1&loader=core&coreat=-8,3644: the same, with the core computed around the Welcome sign (the real-map spawn): s1-boulevard-2
// Check build only: it needs `window.__game` and `?coreat`.

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
//   --ring  the same idea with the far ring (?farring=ghost): ring (flag only), ring-core (+ ?loader=core: Ready waits for the skyline), ring-core-at (+ the Welcome sign core)
const CONFIGS = process.argv.includes('--ring')
  ? [
      ['ring', '&farring=ghost'],
      ['ring-core', '&farring=ghost&loader=core'],
      ['ring-core-at', '&farring=ghost&district=s1&loader=core&coreat=-8,3644'],
    ]
  : [
      ['plain', ''],
      ['s1', '&district=s1'],
      ['core', '&district=s1&loader=core'],
      ['core-at', '&district=s1&loader=core&coreat=-8,3644'],
    ];
const MARKS = ['strip-built', 'strip-shaders-ready', 'lou-parsed', 'lou-shaders-ready', 'lou-ready', 'core-built', 'skyline-built', 'programs-compiled', 'game-ready'];

const arg = (name, d) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? d;
const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length === 0 ? null : s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

function serve(site) {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(site, p);
    if (!file.startsWith(site)) return res.writeHead(403).end();
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(site, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}/` })));
}

async function oneLoad(chromium, url, query) {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
    await page.addInitScript(() => {
      window.__lt = [];
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
    });
    const errors = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    await page.goto(`${url}?map=old&stats=0${query}`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 300000, polling: 250 });
    const out = await page.evaluate(() => {
      const g = window.__game;
      const marks = {};
      for (const m of performance.getEntriesByType('mark')) marks[m.name] = Math.round(m.startTime);
      return { marks, ring: g.farRing ? { cells: g.farRing.stats.cells, wanted: g.farRing.stats.wanted, builtTotal: g.farRing.stats.builtTotal } : null, core: g.coreReport?.() ?? null, built: g.world.streaming.loader.loadedIds(), wanted: g.world.streaming.loader.wantedIds(), registered: g.world.streaming.registry.all().map((d) => d.id) };
    });
    // Lou arrives at the Welcome sign (the real-map spawn): is the district there, and what did the first seconds cost?
    const arrival = await page.evaluate(async () => {
      const g = window.__game;
      const t0 = performance.now();
      const before = g.world.streaming.loader.loadedIds().includes('s1-boulevard-2');
      g.tp(-8, 0.3, 3644);
      const seen = [];
      const lt0 = window.__lt.length;
      const start = performance.now();
      let appearedMs = before ? 0 : null;
      while (performance.now() - start < 7000) {
        await new Promise((r) => setTimeout(r, 50));
        if (appearedMs === null && g.world.streaming.loader.loadedIds().includes('s1-boulevard-2')) appearedMs = Math.round(performance.now() - start);
      }
      const lts = window.__lt.slice(lt0).map((t) => t[1]);
      return { builtBeforeArrival: before, appearedMs, longTasks: lts.length, longestMs: lts.length ? Math.max(...lts) : 0, over100: lts.filter((x) => x > 100).length, programs: g.renderer.info.programs.length };
    });
    return { ...out, arrival, errors };
  } finally {
    await browser.close();
  }
}

async function main() {
  const runs = Math.max(1, Number(arg('runs', '2')));
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const site = path.resolve(root, arg('dist', 'dist-check'));
  if (!fs.existsSync(path.join(site, 'index.html'))) throw new Error(`${site} has no build: run \`bun run build:check\` first`);
  const { chromium } = await import('playwright');
  const { server, url } = await serve(site);
  const all = Object.fromEntries(CONFIGS.map(([n]) => [n, []]));
  try {
    for (let i = 0; i < runs; i++) {
      for (const [name, q] of CONFIGS) {
        const r = await oneLoad(chromium, url, q);
        all[name].push(r);
        console.log(`run ${i + 1} ${name}: Ready ${(r.marks['game-ready'] / 1000).toFixed(2)} s, built at Ready: ${r.built.join(', ') || 'none'}${r.ring ? `, ring ${r.ring.cells}/${r.ring.wanted} cells` : ''}${r.core ? `, core ${r.core.core.map((c) => `${c.id} (${Math.round(c.distanceM)} m)`).join(', ') || 'none'} in ${Math.round(r.core.coreMs)} ms${r.core.timedOut ? ' TIMED OUT' : ''}${r.core.failed ? ` FAILED ${r.core.failed}` : ''}` : ''}${r.errors.length ? `, ${r.errors.length} console errors: ${r.errors[0]}` : ''}; arriving at the sign: district ${r.arrival.builtBeforeArrival ? 'already built' : r.arrival.appearedMs === null ? 'never built in 7 s' : `built after ${r.arrival.appearedMs} ms`}, longest task ${r.arrival.longestMs} ms, ${r.arrival.over100} over 100 ms, ${r.arrival.programs} programs`);
      }
    }
  } finally {
    server.close();
  }
  const lines = ['| config | ' + MARKS.join(' | ') + ' | built at Ready |', '|---|' + MARKS.map(() => '---:').join('|') + '|---|'];
  for (const [name] of CONFIGS) {
    const cells = MARKS.map((m) => {
      const v = all[name].map((r) => r.marks[m]).filter((x) => typeof x === 'number');
      return v.length === 0 ? '' : (median(v) / 1000).toFixed(2);
    });
    lines.push(`| ${name} | ${cells.join(' | ')} | ${[...new Set(all[name].flatMap((r) => r.built))].join(', ') || 'none'} |`);
  }
  console.log(`\nMedian of ${runs} cold loads, seconds from navigation start:\n\n${lines.join('\n')}`);
  const out = arg('out', null);
  if (out) fs.writeFileSync(out, JSON.stringify(all, null, 1));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
