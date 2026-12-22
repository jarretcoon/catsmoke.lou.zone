// What Lou can really get to on foot: how many of the shops, games, seats, rides, restaurants and packs of a map he can walk up to from the sidewalk,
// jumping aside. Lists what he cannot reach, place by place, so that a lounger on a roof without a stair counts for nothing.
//
//   bun run build:check && node scripts/reach.mjs [--map=real] [--out=file.json]
//
// The walls, floors and things come out of the running game (on the true-size map Lou is put at every place that loads close by, one after the other, and
// what stands there is written down); the walk is worked out here, with the numbers of src/catPhysics.ts: his width, the step he takes, how high his head is.
// Without --map=real it does the same on the first map, all of which is there at once.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAT_HEAD, CAT_RADIUS, CAT_STEP } from '../src/catPhysics.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'dist-check');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.wasm': 'application/wasm' };
const real = process.argv.includes('--map=real');
const out = process.argv.find((a) => a.startsWith('--out='))?.slice(6);

/**
 * Floods from `start` over `boxes` ([minX, maxX, minZ, maxZ, minY, topY, isWall]) in steps of G metres, on foot: up a step, down any drop.
 * Answers with `near(x, y, z, r)`: whether he can stand within r metres of a point, on about its floor.
 */
export function reach(boxes, start, G = 0.4) {
  const BS = 4;
  const cells = new Map();
  const bk = (i, j) => (i + 5000) * 10000 + (j + 5000);
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const b of boxes) {
    if (b[1] - b[0] < 3000) [x0, x1, z0, z1] = [Math.min(x0, b[0]), Math.max(x1, b[1]), Math.min(z0, b[2]), Math.max(z1, b[3])];
    for (let i = Math.floor((b[0] - 0.4) / BS); i <= Math.floor((b[1] + 0.4) / BS); i++)
      for (let j = Math.floor((b[2] - 0.4) / BS); j <= Math.floor((b[3] + 0.4) / BS); j++) {
        const k = bk(i, j);
        const l = cells.get(k);
        if (l) l.push(b);
        else cells.set(k, [b]);
      }
  }
  [x0, x1, z0, z1] = [x0 - 10, x1 + 10, z0 - 10, z1 + 10];
  const NONE = [];
  const at = (x, z) => cells.get(bk(Math.floor(x / BS), Math.floor(z / BS))) ?? NONE;
  const over = (x, z, r, b) => x + r > b[0] && x - r < b[1] && z + r > b[2] && z - r < b[3];
  /** Where he stands after walking from height y to (x, z); null when something is in his way. */
  const step = (x, y, z) => {
    const list = at(x, z);
    let floor = 0;
    for (const b of list) {
      if (!over(x, z, CAT_RADIUS, b)) continue;
      if (y + CAT_HEAD > b[4] && !(b[5] <= y + CAT_STEP && !b[6]) && y < b[5] - 0.05) return null;
      if (!b[6] && b[5] <= y + 0.58 && b[5] > floor && over(x, z, CAT_RADIUS * 0.85, b)) floor = b[5];
    }
    return floor;
  };
  const W = Math.ceil((x1 - x0) / G);
  const H = Math.ceil((z1 - z0) / G);
  const ground = new Uint8Array(W * H);
  const upper = new Map(); // cell -> the heights he has stood at there
  const queue = [];
  const go = (i, j, y) => {
    if (i < 0 || j < 0 || i >= W || j >= H) return;
    const c = i * H + j;
    if (y < 0.05) {
      if (ground[c]) return;
      ground[c] = 1;
    } else {
      const l = upper.get(c);
      if (l?.some((h) => Math.abs(h - y) < 0.05)) return;
      if (l) l.push(y);
      else upper.set(c, [y]);
    }
    queue.push(c, y);
  };
  go(Math.round((start[0] - x0) / G), Math.round((start[1] - z0) / G), 0);
  while (queue.length) {
    const y = queue.pop();
    const c = queue.pop();
    const [i, j] = [Math.floor(c / H), c % H];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      // half way too, or he would step through a thin wall
      if (step(x0 + (i + di / 2) * G, y, z0 + (j + dj / 2) * G) === null) continue;
      const f = step(x0 + (i + di) * G, y, z0 + (j + dj) * G);
      if (f !== null) go(i + di, j + dj, f);
    }
  }
  return {
    near(x, y, z, r) {
      for (let i = Math.floor((x - r - x0) / G); i <= Math.ceil((x + r - x0) / G); i++)
        for (let j = Math.floor((z - r - z0) / G); j <= Math.ceil((z + r - z0) / G); j++) {
          if (i < 0 || j < 0 || i >= W || j >= H || Math.hypot(x0 + i * G - x, z0 + j * G - z) > r) continue;
          const c = i * H + j;
          if (ground[c] && y < 1.6) return true;
          if (upper.get(c)?.some((h) => Math.abs(h - y) < 1.6)) return true;
        }
      return false;
    },
  };
}

/** Run in the page: what the world holds now that it did not hold before. */
const harvest = () => {
  const w = window.__game.world;
  const h = (window.__reach ??= { boxes: new Map(), things: new Map(), away: new Set() });
  for (const c of w.colliders) {
    // the solid that fills a room until its inside is loaded waits far below while Lou can walk in (src/gameplay/openings.ts): it stands in nobody's way
    if (c.topY < -9000) {
      h.away.add([c.minX, c.maxX, c.minZ, c.maxZ].map((v) => Math.round(v * 100) / 100).join());
      continue;
    }
    const b = [c.minX, c.maxX, c.minZ, c.maxZ, c.minY, c.topY].map((v) => Math.round(v * 100) / 100).concat(c.isWall ? 1 : 0);
    h.boxes.set(b.join(), b);
  }
  const put = (kind, name, p, r, id) => h.things.set(id ?? [kind, name, p.x.toFixed(1), p.y.toFixed(1), p.z.toFixed(1)].join(), [kind, name, p.x, p.y, p.z, r]);
  for (const s of w.shopSpots) put('shops', s.label, s.position, s.radius);
  for (const g of w.gamblingSpots) put('games', g.label, g.end ? g.position.clone().add(g.end).multiplyScalar(0.5) : g.position, 2 + (g.end ? g.position.distanceTo(g.end) / 2 : 0));
  const seats = new Set(w.seats.map((s) => s.id));
  for (const r of w.rideables) put(seats.has(r.id) ? 'seats' : 'rides', r.label ?? r.id, r.boardPoint(w.shopSpots[0].position.clone()), r.boardRadius, seats.has(r.id) ? undefined : r.id); // (a ride moves: it is counted once)
  for (const c of w.cigPickups) put('cigarettes', 'pack', c.position, 1.2);
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!fs.existsSync(path.join(SITE, 'index.html'))) throw new Error('no dist-check: run `bun run build:check` first');
  const server = http.createServer((req, res) => {
    const p = path.join(SITE, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const file = p.startsWith(SITE) && fs.existsSync(p) && !fs.statSync(p).isDirectory() ? p : path.join(SITE, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ channel: process.env.CI ? 'chromium' : 'chrome', args: ['--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
    await page.goto(`http://127.0.0.1:${server.address().port}/?stats=0${real ? '&map=real' : ''}`);
    await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 300000, polling: 250 });
    await page.click('#btn-new-game');
    await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 60000 });
    const start = await page.evaluate(() => [window.__game.catHolder.position.x, window.__game.catHolder.position.z]);
    if (real) {
      const stops = await page.evaluate(() => [...window.__game.world.streaming.registry.all()].filter((d) => d.near).map((d) => [d.id, (d.bounds.minX + d.bounds.maxX) / 2, (d.bounds.minZ + d.bounds.maxZ) / 2]));
      stops.sort((a, b) => a[2] - b[2]);
      // the first stop of all also waits for everything round it: a place that is not there in time gets another turn at the end
      const late = [];
      for (const [id, x, z, again] of (function* () { yield* stops; yield* late; })()) {
        await page.evaluate(([px, pz]) => window.__game.catHolder.position.set(px, 60, pz), [x, z]);
        await page.waitForFunction((i) => window.__game.world.streaming.loader.state(i) === 'loaded' && window.__game.world.streaming.loader.buildingId() === null, id, { timeout: 90000, polling: 100 }).catch(() => (again ? console.log(`${id} did not load`) : late.push([id, x, z, true])));
        await page.evaluate(harvest);
      }
      console.log(`stood at ${stops.length} places`);
    } else {
      await page.evaluate(() => {
        for (const f of window.__game.world.prebuild) f();
      });
      await page.evaluate(harvest);
    }
    const { boxes, things } = await page.evaluate(() => ({ boxes: [...window.__reach.boxes.values()].filter((b) => !window.__reach.away.has(b.slice(0, 4).join())), things: [...window.__reach.things.values()] }));
    if (out) fs.writeFileSync(out, JSON.stringify({ start, boxes, things }));
    const t = Date.now();
    const r = reach(boxes, start);
    const sum = {};
    for (const [kind, name, x, y, z, radius] of things) {
      const s = (sum[kind] ??= { all: 0, reached: 0, not: [] });
      s.all++;
      if (r.near(x, y, z, Math.max(0.6, radius))) s.reached++;
      else s.not.push(`${name} (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`);
    }
    console.log(`${boxes.length} boxes, walked in ${((Date.now() - t) / 1000).toFixed(0)} s`);
    for (const [kind, s] of Object.entries(sum)) {
      console.log(`${kind}: ${s.reached} of ${s.all} on foot`);
      for (const n of s.not) console.log(`  not ${n}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}
