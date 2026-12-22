// Run by hand: builds every district of a map and names each one's longest build step. A build step runs without a break, so the game
// stands still for as long as it takes; the aim is under 30 ms, and anything over the limit (100 ms) fails the run.
//
//   bun run build:check && node scripts/district-steps.mjs [--map=real] [--only=strip] [--limit=100] [--show=30] [--dist=dist-check]
//
// Not in the Game check: it takes some minutes, and times on a shared runner are not steady enough to fail a pull request on.

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const arg = (name, fallback) => (process.argv.find((a) => a.startsWith(`--${name}=`)) ?? `=${fallback}`).split('=').slice(1).join('=');
const map = arg('map', 'real');
const only = arg('only', '');
const limit = +arg('limit', 100);
const show = +arg('show', 30);
const root = path.resolve(arg('dist', 'dist-check'));
if (!fs.existsSync(path.join(root, 'index.html'))) throw new Error(`no build in ${root}: bun run build:check`);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const server = http.createServer((req, res) => {
  const name = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(root, name === '/' ? 'index.html' : name);
  fs.readFile(file, (err, data) => {
    if (err || !file.startsWith(root)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(data);
  });
});
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));

const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] });
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/?map=${map}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__game?.world?.streaming?.registry.all().length > 0, null, { timeout: 180000 });
  const ids = await page.evaluate((only) => window.__game.world.streaming.registry.all().map((d) => d.id).filter((id) => id.includes(only)), only);
  console.log(`${ids.length} districts to build`);
  const rows = new Map();
  const keep = async () => {
    for (const r of await page.evaluate(() => window.__game.world.streaming.host.districtLog())) {
      if (!rows.has(r.id) || rows.get(r.id).longestStepMs < r.longestStepMs) rows.set(r.id, r);
    }
  };
  for (const [i, id] of ids.entries()) {
    if (rows.has(id)) continue;
    await page.evaluate(async (id) => {
      const s = window.__game.world.streaming;
      const b = s.registry.get(id).bounds;
      await Promise.race([s.loader.ensureLoaded((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2), new Promise((r) => setTimeout(r, 60000))]);
    }, id);
    await keep();
    if (i % 25 === 0) console.log(`  ${i + 1} of ${ids.length}, ${rows.size} built`);
  }
  const all = [...rows.values()].sort((a, b) => b.longestStepMs - a.longestStepMs);
  const slow = all.filter((r) => r.longestStepMs >= show);
  console.log(`\n${all.length} built; ${slow.length} with a step of ${show} ms or more, ${all.filter((r) => r.longestStepMs > limit).length} over ${limit} ms`);
  for (const r of slow) console.log(`${r.longestStepMs.toFixed(0).padStart(6)} ms  ${r.id.padEnd(34)} ${r.longestStep}`);
  const missing = ids.filter((id) => !rows.has(id));
  if (missing.length) console.log(`never built: ${missing.join(' ')}`);
  if (errors.length) console.log(`page errors: ${errors.slice(0, 5).join(' | ')}`);
  failed = errors.length > 0 || missing.length > 0 || all.some((r) => r.longestStepMs > limit);
} finally {
  await browser.close();
  server.close();
}
process.exit(failed ? 1 : 0);
