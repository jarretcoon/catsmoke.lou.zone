// Light pool probe (streaming PR 1, src/streaming/lightPool.ts): is a postcard the same picture with the pool as with every light on?
//
//   node scripts/probes/lightpool-compare.mjs --size=20 --out=lp-20 [--shard=i/n] [--only=id1,id2] [--gpu]
//   node scripts/probes/lightpool-report.mjs lp-20                      the whole run (all shards) in one table
//
// It takes the views of checks/postcards.json and checks/postcards.d/*.json the way scripts/check.mjs does (the same reset, seeds, tp,
// camera, settle and frame steps) against dist-check/ (`bun run build:check` first), with `?lightpool=<size>`. For each view it draws the
// frame twice from ONE state: as the pool lights it, then with every light in the scene as an ordinary light (what the game does without
// the pool: LightPool.reference(true)); it then draws the pool picture once more. It writes, per view, <out>/<id>.png (the pool),
// <out>/<id>.all.png (every light on) and <out>/<id>.json: draw calls and triangles, how many lights touched the view (`relevant`) and
// the pool's own numbers, and how the two pictures differ (`vsAll`: pixels whose largest channel difference is over 0, 1, 2, 4, 8 and 16
// levels of 255, the largest difference, the mean, the box round the pixels over 2) and how the pool picture differs from itself
// drawn again (`again`: 0 = drawing twice changes nothing).
//
// Comparing two RUNS (a flag-off run and a pool run) picture for picture does not work: the traffic and the crowd differ by a pixel along
// their edges from one run to the next even with the sim frozen and reseeded, so an all-lights picture of the same frame is the reference.
// Draw calls do compare across runs when both runs use the same --shard layout (`--size=0` is the flag-off run; lightpool-report.mjs does it).
//
// Options: --size=N (0 = the pool off, only draw calls), --out=dir, --shard=i/n, --only=ids, --gpu (this PC's real GPU instead of
// SwiftShader), --site=dir (a build other than dist-check), --query=&a=b (more URL parameters after ?lightpool=N).
// The pictures are the 3D canvas without the HUD. A small PNG reader below is enough for what Chrome writes (8-bit RGBA, no interlace).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { parseShard, shardViews } from '../check-report.mjs';
import { loadPostcards } from '../postcards-config.mjs';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const arg = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const SITE = path.resolve(ROOT, arg('site') ?? 'dist-check');
const size = Number(arg('size') ?? 0);
const OUT = path.resolve(ROOT, arg('out') ?? `lp-${size}`);
const only = arg('only')?.split(',');
const shard = parseShard(arg('shard'));
const useGpu = args.includes('--gpu');
const cfg = loadPostcards(ROOT);
const views = shardViews(only ? cfg.views.filter((v) => only.includes(v.id)) : cfg.views, shard);
fs.mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------- PNG reader
function readPng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let w = 0, h = 0, depth = 0, color = 0;
  const idat = [];
  for (let p = 8; p < buf.length; ) {
    const len = buf.readUInt32BE(p);
    const type = buf.toString('latin1', p + 4, p + 8);
    const data = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
      depth = data[8];
      color = data[9];
      if (data[12] !== 0) throw new Error('interlaced PNG');
    } else if (type === 'IDAT') idat.push(data);
    p += 12 + len;
  }
  if (depth !== 8 || (color !== 6 && color !== 2)) throw new Error(`PNG depth ${depth} color ${color} not handled`);
  const bpp = color === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  const out = Buffer.alloc(w * h * 4, 255);
  let prev = Buffer.alloc(stride);
  let cur = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = v & 255;
    }
    for (let x = 0; x < w; x++) for (let k = 0; k < bpp; k++) out[(y * w + x) * 4 + k] = cur[x * bpp + k];
    [prev, cur] = [cur, prev];
  }
  return { w, h, data: out };
}

/** How two pictures differ: pixels whose largest channel difference is over 0, 1, 2, 4, 8 and 16 levels (of 255), the largest difference, the mean, and the box round the pixels over 2. */
function diffPictures(a, b) {
  if (a.w !== b.w || a.h !== b.h) throw new Error('the pictures are not the same size');
  const over = { 0: 0, 1: 0, 2: 0, 4: 0, 8: 0, 16: 0 };
  let max = 0, sum = 0;
  let x0 = a.w, y0 = a.h, x1 = -1, y1 = -1;
  for (let i = 0; i < a.w * a.h; i++) {
    const o = i * 4;
    const d = Math.max(Math.abs(a.data[o] - b.data[o]), Math.abs(a.data[o + 1] - b.data[o + 1]), Math.abs(a.data[o + 2] - b.data[o + 2]));
    if (d === 0) continue;
    sum += d;
    if (d > max) max = d;
    for (const k of [0, 1, 2, 4, 8, 16]) if (d > k) over[k]++;
    if (d > 2) {
      const x = i % a.w, y = (i / a.w) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return { pixels: a.w * a.h, over, max, mean: sum / (a.w * a.h), box: x1 < 0 ? null : [x0, y0, x1, y1] };
}

// ---------------------------------------------------------------- serve and open the check build
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.wasm': 'application/wasm' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://check').pathname);
  let file = path.join(SITE, p);
  if (!file.startsWith(SITE)) return res.writeHead(403).end();
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(SITE, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/?map=old${size > 0 ? `&lightpool=${size}${arg('query') ?? ''}` : ''}`;

const { chromium } = await import('playwright');
const gpuArgs = useGpu ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ channel: process.env.CI ? 'chromium' : 'chrome', args: [...gpuArgs, '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
// the same seeded random numbers as scripts/check.mjs
await page.addInitScript(() => {
  window.__freezeEarly = true;
  const stream = (s) => {
    let a = s >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  let next = stream(1);
  Math.random = () => next();
  window.__reseed = (s = 1) => {
    next = stream(s);
  };
});
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));

const t0 = Date.now();
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 600000, polling: 500 });
const readySeconds = (Date.now() - t0) / 1000;
await page.click('#btn-new-game');
await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 30000 });
await page.keyboard.press('Escape');
await page.waitForFunction(() => document.querySelector('.intro')?.hidden === true, null, { timeout: 10000 });
await page.evaluate(() => window.__game.freeze());
const lights = await page.evaluate(() => {
  let point = 0, spot = 0;
  window.__game.scene.traverse((o) => { if (o.isPointLight) point++; else if (o.isSpotLight) spot++; });
  return { point, spot, pool: window.__game.world.lightPool?.stats() ?? null };
});
console.log(`size ${size}: Ready in ${readySeconds.toFixed(1)} s, ${lights.point} point lights + ${lights.spot} spot in the scene`);

// ---------------------------------------------------------------- the views, as scripts/check.mjs takes them
const rows = [];
// The first view after boot is not repeatable (the boot leaves the sim in a state that depends on how many frames it drew), so one throwaway view goes first.
const warm = { ...cfg.views[0], id: '__warm' };
for (const v of [warm, ...views]) {
  await page.evaluate(() => {
    window.__reseed(1); // resetSim draws random numbers too: start it from a known place
    window.__game.resetSim();
    window.__reseed(1);
    if (window.__airport) window.__airport.t = -1;
  });
  if (v.ride) {
    await page.evaluate((v) => {
      const g = window.__game;
      if (v.time) g.world.setTimePreset(v.time);
      const ride = g.world.rideables.find((x) => x.id.startsWith(v.ride));
      if (!ride) throw new Error(`no ride ${v.ride}`);
      const p = ride.boardPoint(g.catHolder.position.clone());
      g.tp(p.x, p.y, p.z);
      g.advance(0.3);
    }, v);
    await page.keyboard.press('g');
  }
  for (const k of v.press ?? []) await page.keyboard.press(k);
  const r = await page.evaluate(async (v) => {
    const g = window.__game;
    if (v.time) g.world.setTimePreset(v.time);
    if (v.weather) {
      g.world.weather.setMode(v.weather, false);
      g.world.weather.snapTo(v.weather);
    }
    if (v.sphereT !== undefined && window.__sphere) window.__sphere.showT = v.sphereT;
    if (v.airT !== undefined && window.__airport) window.__airport.t = v.airT;
    if (v.tp && !v.ride) g.tp(v.tp[0], v.tp[1], v.tp[2]);
    if (v.face !== undefined) g.face(v.face);
    if (v.cam) g.cam(v.cam[0], v.cam[1], v.cam[2]);
    for (const k of v.keys ?? []) g.keys.add(k);
    g.advance(v.settle ?? 2.5);
    if (v.keys) {
      const p = g.catHolder.position;
      g.tp(p.x, p.y, p.z);
    }
    g.bench(1);
    const b1 = g.bench(2);
    const b2 = g.bench(2);
    const calls = Math.max(b1.calls, b2.calls);
    const tris = Math.max(b1.tris, b2.tris);
    g.snap(0.82); // one more frame, as the check takes it
    g.drawNow();
    const canvas = document.getElementById('game-canvas');
    const png = canvas.toDataURL('image/png');
    // the same state drawn with every light in the scene (what the game does without the pool), and the pool picture once more after it
    let allPng = null;
    let again = null;
    const lp = g.world.lightPool;
    if (lp) {
      lp.reference(true);
      g.drawNow();
      allPng = canvas.toDataURL('image/png');
      lp.reference(false);
      g.drawNow();
      again = canvas.toDataURL('image/png');
    }
    if (v.keys) g.keys.clear();
    if (window.__sphere) window.__sphere.showT = -1;
    if (v.weather) {
      g.world.weather.setMode('clear', false);
      g.world.weather.snapTo('clear');
    }
    return { png, allPng, again, calls, tris, pool: lp?.stats() ?? null, lent: lp?.lent() ?? null };
  }, v);
  if (v.ride) await page.keyboard.press('g');
  if (v.press) {
    for (const k of [...v.press].reverse()) await page.keyboard.press(k);
    await page.waitForFunction(() => !document.querySelector(':popover-open'), null, { timeout: 3000 }).catch(() => {});
  }
  if (v === warm) continue;
  const buf = Buffer.from(r.png.split(',')[1], 'base64');
  fs.writeFileSync(path.join(OUT, `${v.id}.png`), buf);
  const row = { id: v.id, calls: r.calls, tris: r.tris, pool: r.pool, lent: r.lent };
  if (r.allPng) {
    const all = Buffer.from(r.allPng.split(',')[1], 'base64');
    fs.writeFileSync(path.join(OUT, `${v.id}.all.png`), all);
    row.vsAll = diffPictures(readPng(all), readPng(buf));
    row.again = diffPictures(readPng(buf), readPng(Buffer.from(r.again.split(',')[1], 'base64')));
  }
  fs.writeFileSync(path.join(OUT, `${v.id}.json`), JSON.stringify(row));
  rows.push(row);
  const d = row.vsAll ? ` over0 ${String(row.vsAll.over[0]).padStart(6)} over2 ${String(row.vsAll.over[2]).padStart(5)} over8 ${String(row.vsAll.over[8]).padStart(4)} max ${String(row.vsAll.max).padStart(3)} (drawn twice: ${row.again.over[0]})` : '';
  console.log(`${v.id.padEnd(40)} calls ${String(r.calls).padStart(5)}  relevant ${r.pool ? String(r.pool.relevant).padStart(2) : ' -'} dropped ${r.pool ? r.pool.dropped : '-'}${d}`);
}

// ---------------------------------------------------------------- the run (or this shard of it)
const pooled = rows.filter((r) => r.vsAll);
const summary = {
  size,
  views: rows.length,
  readySeconds,
  lights,
  errors,
  maxRelevant: Math.max(0, ...rows.map((r) => r.pool?.relevant ?? 0)),
  viewsWithDropped: rows.filter((r) => r.pool && r.pool.dropped > 0).map((r) => r.id),
  pixelsOver: pooled.length ? Object.fromEntries([0, 1, 2, 4, 8, 16].map((k) => [`over${k}`, { views: pooled.filter((r) => r.vsAll.over[k] > 0).length, worstPixels: Math.max(0, ...pooled.map((r) => r.vsAll.over[k])) }])) : null,
  maxChannelDiff: Math.max(0, ...pooled.map((r) => r.vsAll.max)),
};
fs.writeFileSync(path.join(OUT, shard ? `summary-${shard.i}-${shard.n}.json` : 'summary.json'), JSON.stringify(summary, null, 1));
console.log(JSON.stringify({ ...summary, viewsWithDropped: summary.viewsWithDropped.length }, null, 1));
await browser.close();
server.close();
