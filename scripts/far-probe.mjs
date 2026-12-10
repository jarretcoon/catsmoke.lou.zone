// The far ring, looked at and measured (streaming PR 10): serves the check build, loads it with ?farring=ghost (or without, with --off), and for day and
// night from the spawn and from two places far from it takes a screenshot and the frame's draw calls, triangles and time (`__game.bench`). Not run by CI.
//
//   node scripts/far-probe.mjs [--dist=dist-check] [--out=far-probe-out] [--off] [--gpu-software] [--places="x,z,yawDeg;x,z,yawDeg"] [--times=day,night] [--q=low|medium|high|ultra]
//
// Needs the check build (`bun run build:check`). Uses this machine's real GPU unless --gpu-software; the numbers are for comparing the two
// runs on one machine (with and without the ring), not for another one.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(path.join(ROOT, 'package.json'))('playwright');
const arg = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`)) ?? `--${n}=${d}`).split('=')[1];
const off = process.argv.includes('--off');
const soft = process.argv.includes('--gpu-software');
const SITE = path.resolve(ROOT, arg('dist', 'dist-check'));
const OUT = path.resolve(ROOT, arg('out', 'far-probe-out'));
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = path.join(SITE, p);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(SITE, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const sleep = (ms) => new Promise((s) => setTimeout(s, ms));
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: soft ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300)));
const quality = arg('q', '');
await page.goto(base + '?' + [off ? '' : 'farring=ghost', quality ? `quality=${quality}` : ''].filter(Boolean).join('&'), { waitUntil: 'commit' });
let ready = false;
for (let i = 0; i < 480 && !ready; i++) { await sleep(250); ready = await page.evaluate(() => performance.getEntriesByType('mark').some((m) => m.name === 'game-ready')).catch(() => false); }
console.log('ready', ready, off ? '(ring off)' : '(ring: ghost)');
if (!ready) { console.log('errors', JSON.stringify(errs.slice(0, 4))); await browser.close(); server.close(); process.exit(1); }
await page.click('#btn-new-game'); await sleep(2500);
await page.getByText('Skip intro').first().click().catch(() => {}); await sleep(2500);
await page.evaluate(() => { window.__game.freeze(); window.__game.resetSim(); });
const custom = arg('places', '');
const places = custom ? custom.split(';').map((s, i) => { const [x, z, deg] = s.split(',').map(Number); return { id: `p${i}-${x}_${z}_${deg}`, tp: [x, 0.3, z], yaw: (deg * Math.PI) / 180 }; }) : [
  { id: 'spawn-north', tp: [1.5, 0.3, 919.6], yaw: 0 },
  { id: 'spawn-east', tp: [1.5, 0.3, 919.6], yaw: Math.PI / 2 },
  { id: 'far-north', tp: [0, 0.3, -20000], yaw: Math.PI },
  { id: 'far-east', tp: [30000, 0.3, 5000], yaw: Math.PI / 2 },
];
const rows = [];
for (const time of arg('times', 'day,night').split(',')) {
  await page.evaluate((t) => window.__game.world.setTimePreset(t), time);
  for (const p of places) {
    const row = await page.evaluate(async (p) => {
      const g = window.__game;
      g.tp(...p.tp);
      g.cam(p.yaw, 0.04, 5);
      for (let i = 0; i < 12; i++) g.advance(0.1); // lets the ring build its cells (4 a frame) and the camera settle
      const b = g.bench(12);
      // the frame's real cost: the page clock is frozen in the check build, so time with a fresh iframe's clock, GPU-synced (gl.finish)
      const ifr = document.createElement('iframe');
      document.body.appendChild(ifr);
      const clock = ifr.contentWindow.performance;
      const gl = document.querySelector('canvas').getContext('webgl2');
      for (let i = 0; i < 6; i++) g.drawNow();
      gl.finish();
      const t0 = clock.now();
      for (let i = 0; i < 40; i++) { g.drawNow(); gl.finish(); }
      const drawMs = (clock.now() - t0) / 40;
      ifr.remove();
      const ring = g.farRing ? { ...g.farRing.stats } : null;
      return { bench: b, ring, drawMs, shot: g.snap(0.9) };
    }, p);
    fs.writeFileSync(path.join(OUT, `${off ? 'off' : 'ghost'}-${time}-${p.id}.jpg`), Buffer.from(row.shot.split(',')[1], 'base64'));
    rows.push({ time, place: p.id, drawMs: +row.drawMs.toFixed(2), calls: row.bench.calls, tris: row.bench.tris, cells: row.ring?.cells ?? 0, ringVertices: row.ring?.vertices ?? 0 });
  }
}
console.table(rows);
fs.writeFileSync(path.join(OUT, `${off ? 'off' : 'ghost'}${quality ? '-' + quality : ''}-rows.json`), JSON.stringify(rows, null, 1));
console.log('errors', JSON.stringify(errs.slice(0, 4)));
await browser.close();
server.close();
