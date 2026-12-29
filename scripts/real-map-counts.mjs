// Counts what the true-size map has so far (shops, games, seats, people, cigarettes...), place by place, and compares with checks/real-map.json: the numbers
// may only go up. The PR check does the same on shard 1 (scripts/check.mjs); this is for a quick look, and for writing the new numbers down.
//
//   bun run build:check && node scripts/real-map-counts.mjs [--write] [--names <file>] [--swiftshader]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { realMapProblems, realMapScoreboard, realMapTotal } from './check-report.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'dist-check');
const FILE = path.join(ROOT, 'checks', 'real-map.json');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.wasm': 'application/wasm' };

if (!fs.existsSync(path.join(SITE, 'index.html'))) throw new Error('no dist-check: run `bun run build:check` first');
const server = http.createServer((req, res) => {
  const p = path.join(SITE, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const file = p.startsWith(SITE) && fs.existsSync(p) && !fs.statSync(p).isDirectory() ? p : path.join(SITE, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const { chromium } = await import('playwright');
const gl = process.argv.includes('--swiftshader') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];
const browser = await chromium.launch({ channel: process.env.CI ? 'chromium' : 'chrome', args: [...gl, '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/?map=old&stats=0`);
  await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 300000, polling: 250 });
  const counts = await page.evaluate(() => window.__game.realMapCounts());
  for (const [id, c] of Object.entries(counts.places)) console.log(`${id}: ${Object.entries(c).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  console.log(`whole map: ${Object.entries(realMapTotal(counts.places)).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  console.log(realMapScoreboard(counts.places).join('\n'));
  for (const d of counts.dead) console.log(`looks usable and does not work: ${d.kind} in ${d.place} at (${d.at.join(', ')})`);
  const names = process.argv.indexOf('--names');
  if (names > 0) fs.writeFileSync(process.argv[names + 1], JSON.stringify(counts.names, null, 1));
  if (process.argv.includes('--write')) {
    fs.writeFileSync(FILE, JSON.stringify({ note: 'What the true-size map has so far, per place (src/gameplay/parity.ts). The check fails when the whole map has less of anything Lou can use, or more that looks usable and is not. Written by node scripts/real-map-counts.mjs --write.', places: counts.places }, null, 2) + '\n');
    console.log('wrote checks/real-map.json');
  } else {
    const { failures, warnings } = realMapProblems(counts, fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : null);
    for (const w of warnings) console.log(w);
    for (const f of failures) console.error(f);
    if (failures.length) process.exitCode = 1;
  }
} finally {
  await browser.close();
  server.close();
}
