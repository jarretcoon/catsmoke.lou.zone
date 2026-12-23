// Looks at every start of the real-size map (src/realMap/places.ts) in the running game: does Lou, his car or the camera stand in something solid?
//   bun run build:check && node scripts/start-spots.mjs [--write] [--find] [--shots=folder] [id ...]
// --write: note in checks/start-spots.json which starts were looked at and are good (the unit test fails when one of those moves). --find: for a bad one, the nearest good spot.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dry, layout, offRoad, stands } from '../checks/startSpots.mjs';
import { REAL_PLACES } from '../src/realMap/places.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'dist-check');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.wasm': 'application/wasm' };
const args = process.argv.slice(2);
const wanted = args.filter((a) => !a.startsWith('--'));
const shots = args.find((a) => a.startsWith('--shots='))?.slice(8);
/** --keep=x0,x1,z0,z1: ground to stay off besides (the way to a footbridge's stairs, checks/unit/bridge-clear.test.mjs). */
const keep = args.find((a) => a.startsWith('--keep='))?.slice(7).split(',').map(Number);
const server = http.createServer((req, res) => {
  const p = path.join(SITE, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  const file = p.startsWith(SITE) && fs.existsSync(p) && !fs.statSync(p).isDirectory() ? p : path.join(SITE, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const { chromium } = await import('playwright');
const browser = await chromium.launch({ channel: process.env.CI ? 'chromium' : 'chrome', args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });

/** The nearest spot within 45 m where everything is right: the car straight to one side of him (or a little back, when he faces along the street). */
function find(p, solids) {
  const beside = [];
  for (let x = -7; x <= 7; x += 0.5) for (let z = -8; z <= 8; z += 0.5) if (Math.hypot(x, z) > 4.05 && Math.hypot(x, z) < 5.6 && !layout({ lou: [0, 0], car: [x, z], face: p.face }).length) beside.push([x, z]);
  beside.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  const spots = [];
  for (let x = -12; x <= 12; x += 0.5) for (let z = -45; z <= 45; z += 0.5) spots.push([x, z]);
  spots.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  for (const [x, z] of spots) {
    const lou = [p.lou[0] + x, p.lou[1] + z].map((v) => Math.round(v * 10) / 10);
    const away = [lou[0] + 500, lou[1]];
    if (dry({ lou, car: away }).length || stands({ lou, car: away, face: p.face }, solids).length || offRoad({ lou, car: away }).includes('Lou is in or beside a road')) continue;
    for (const [a, b] of beside) {
      const q = { lou, face: p.face, car: [lou[0] + a, lou[1] + b].map((v) => Math.round(v * 10) / 10) };
      if (!layout(q).length && !stands(q, solids).length && !offRoad(q).length && !dry(q).length) return q;
    }
  }
  return null;
}

let bad = 0;
const good = {};
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto(`http://127.0.0.1:${server.address().port}/?map=real&stats=0`);
  await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 300000, polling: 250 });
  await page.click('#btn-new-game');
  await page.waitForTimeout(2500);
  for (let i = 0; i < 40 && !(await page.evaluate(() => !document.querySelector('.intro') || document.querySelector('.intro').hidden === true)); i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }
  for (const p of REAL_PLACES.filter((q) => !wanted.length || wanted.includes(q.id))) {
    const at = async (q) => {
      await page.evaluate(([[x, z], face]) => (window.__game.catHolder.position.set(x, 0.4, z), window.__game.cam(face + Math.PI, 0.26, 4.2)), [q.lou, q.face]);
      await page.waitForTimeout(2500);
      await page.waitForFunction(() => window.__game.world.streaming.loader.buildingId() === null, null, { timeout: 120000, polling: 200 }).catch(() => {});
      await page.waitForTimeout(500);
    };
    await at(p);
    const solids = await page.evaluate(([x, z]) => window.__game.world.colliders.filter((c) => c.maxX > x - 26 && c.minX < x + 26 && c.maxZ > z - 58 && c.minZ < z + 58 && c.minY < 3 && c.topY > 0.35).map((c) => [c.minX, c.maxX, c.minZ, c.maxZ, c.minY, c.topY]), p.lou);
    if (keep) solids.push([...keep, 0, 1]);
    const wrong = [...layout(p), ...stands(p, solids), ...offRoad(p), ...dry(p)];
    if (shots) {
      fs.mkdirSync(shots, { recursive: true });
      await page.screenshot({ path: path.join(shots, `start-${p.id}.jpg`), type: 'jpeg', quality: 80 });
    }
    if (!wrong.length) good[p.id] = [...p.lou, ...p.car, p.face];
    else bad++;
    console.log(`${p.id}: ${wrong.join('; ') || 'good'}`);
    if (wrong.length && args.includes('--find')) {
      const q = find(p, solids);
      console.log(q ? `  { id: '${p.id}', lou: [${q.lou}], face: ${p.face}, car: [${q.car}] },` : '  no good spot within 45 m');
    }
  }
  if (args.includes('--write')) {
    const file = path.join(ROOT, 'checks', 'start-spots.json');
    const old = wanted.length && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    const all = { ...old, ...good };
    fs.writeFileSync(file, `{\n${REAL_PLACES.filter((p) => all[p.id]).map((p) => `  "${p.id}": ${JSON.stringify(all[p.id])}`).join(',\n')}\n}\n`);
  }
} finally {
  await browser.close();
  server.close();
}
console.log(bad ? `${bad} bad start(s)` : 'every start is good');
process.exitCode = bad ? 1 : 0;
