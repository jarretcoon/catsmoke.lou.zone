// Walks Lou into every inside of the real-size map (?map=real), as a player would: from the street through the door with real key presses, one thing used
// there (a game played, something bought, a seat taken), and out again. Then he goes far away and comes back, and the place must be gone and then the same.
// One line of data per place: checks/walk-insides.json.
//
//   bun run build:check && node scripts/walk-insides.mjs [inside-bellagio ...] [--shots=folder] [--part=1/2]
//   ... --drive: he first arrives by car at 31 mph and gets out at the door ([G]): the place is not built on the way (a car going past builds no
//       inside), and it is there to walk into afterwards. Ground floor places only.
//   ... --street: the other half, a step of its own: on foot from the Boulevard's sidewalk to the door (`way`), then what a player sees standing in front of
//       it (a picture, and nothing drawn may hide him or the door). A door only the test can reach is no door. --street=x,z finds a way from there and prints it.
//   ... --sprint=50: a step of its own too: from 50 m south of the door (-50: north) with the place not loaded he runs there with Shift held, and it has to
//       be there when he arrives.
//
// Fails on: a door he cannot get through, a jump (more than he can run in the time) or a step of more than 0.6 m, a game or shop that does not open or does
// not take the click, a seat that does not take him, anything left behind when he is gone, and a different count when he comes back.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INSIDES } from '../src/gameplay/insides.ts';
import { REAL_PLACES } from '../src/realMap/places.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'dist-check');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.wasm': 'application/wasm' };
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const wanted = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const shots = arg('shots');
const street = process.argv.find((a) => a === '--street' || a.startsWith('--street='));
const [part, parts] = (arg('part') ?? '1/1').split('/').map(Number);
const { walks } = JSON.parse(fs.readFileSync(path.join(ROOT, 'checks', 'walk-insides.json'), 'utf8'));
const mine = walks.filter((w) => !wanted.length || wanted.includes(w.id)).filter((_, i) => i % parts === part - 1);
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
// (a page that dies says only "Page crashed": the browser knows why)
const cdp = await browser.newBrowserCDPSession();
cdp.on('Target.targetCrashed', (e) => console.log(`  the page died: ${e.status}, code ${e.errorCode}`));
await cdp.send('Target.setDiscoverTargets', { discover: true });
const problems = [];

/** On foot from the street to the door, and what is to be seen there. */
async function fromStreet(page, w, { bad, go, put, shoot }) {
  const settle = async () => {
    await page.waitForTimeout(3000);
    await page.waitForFunction(() => window.__game.world.streaming.loader.buildingId() === null, null, { timeout: 90000, polling: 200 }).catch(() => {});
  };
  const start = arg('street')?.split(',').map(Number);
  if (start) {
    await put((start[0] + w.from[0]) / 2, (start[1] + w.from[1]) / 2);
    await settle();
    const way = await page.evaluate(findWay, [start, w.from]);
    console.log(way ? `  ${w.id}: "way": ${JSON.stringify(way)}` : `  ${w.id}: no way on foot from (${start}) to (${w.from})`);
    if (!way) return void bad('no way on foot');
    w = { ...w, way };
  }
  if (!w.way) return void bad('no way from the street yet: give it one (--street=x,z finds it)');
  await put(...w.way[0]);
  await settle();
  const t0 = Date.now();
  for (const [x, z] of [...w.way.slice(1), w.from]) if (!(await go(x, z, 1.2))) return void bad('a player on foot does not reach the door');
  const door = w.path[0];
  await page.evaluate(([x, z, tx, tz]) => window.__game.cam(Math.atan2(x - tx, z - tz), 0.2, 4.2), [...w.from, ...door]);
  await page.waitForTimeout(2500);
  await shoot('0-from-the-street');
  const hidden = await page.evaluate(sight, [door[0], 1.2, door[1]]);
  for (const h of hidden) bad(h);
  console.log(`${w.id}: from the street to the door in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${hidden.length ? 'but it is not to be seen' : 'and he sees it'}`);
}

/** Runs in the page: what is drawn between the camera and Lou, and between the camera and the doorway. */
function sight(door) {
  const { scene, camera, catHolder } = window.__game;
  const V = catHolder.position;
  const eye = camera.getWorldPosition(V.clone());
  const head = V.clone();
  head.y += 0.45;
  const own = new Set();
  catHolder.traverse((o) => own.add(o));
  const first = (to) => {
    const dir = to.clone().sub(eye);
    const len = dir.length();
    let best = null;
    const look = (o) => {
      if (!o.visible || own.has(o)) return;
      for (const c of o.children) look(c);
      const mats = [o.material].flat().filter(Boolean);
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !mats.some((m) => m.visible && !m.transparent && m.colorWrite !== false)) return;
      const g = o.geometry;
      if (!g.boundingSphere) g.computeBoundingSphere();
      const back = o.matrixWorld.clone().invert();
      const a = eye.clone().applyMatrix4(back);
      const b = to.clone().applyMatrix4(back);
      const d = b.clone().sub(a);
      const t = Math.max(0, Math.min(1, g.boundingSphere.center.clone().sub(a).dot(d) / d.lengthSq()));
      if (a.clone().addScaledVector(d, t).distanceTo(g.boundingSphere.center) > g.boundingSphere.radius) return;
      const p = g.attributes.position;
      const n = g.index ? g.index.count : p.count;
      const at = (i) => V.clone().fromBufferAttribute(p, g.index ? g.index.getX(i) : i);
      for (let i = 0; i + 2 < n; i += 3) {
        const v0 = at(i);
        const e1 = at(i + 1).sub(v0);
        const e2 = at(i + 2).sub(v0);
        const h = d.clone().cross(e2);
        const det = e1.dot(h);
        if (Math.abs(det) < 1e-12) continue;
        const s = a.clone().sub(v0);
        const u = s.dot(h) / det;
        if (u < 0 || u > 1) continue;
        const q = s.cross(e1);
        const v = d.dot(q) / det;
        if (v < 0 || u + v > 1) continue;
        const k = e2.dot(q) / det;
        if (k > 0.01 && k * len < len - 0.8 && (!best || k < best.k)) best = { k, name: o.name || o.parent?.name || o.type };
      }
    };
    look(scene);
    return best && `${best.name}, ${(best.k * len).toFixed(1)} m from the camera at height ${eye.clone().addScaledVector(dir, best.k).y.toFixed(1)}`;
  };
  const out = [];
  const him = first(head);
  if (him) out.push(`in front of the door Lou is hidden behind ${him}`);
  const it = first(V.clone().set(...door));
  if (it) out.push(`the door is hidden behind ${it}`);
  return out;
}

/** Runs in the page: the shortest way on foot over the solids and round the water, on a 1 m grid; its corners. */
async function findWay([from, to]) {
  const water = await (await fetch('/realwater.json')).json();
  const inRing = (x, z, r) => {
    let k = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) k = !k;
    return k;
  };
  const [x0, x1] = [Math.min(from[0], to[0]) - 90, Math.max(from[0], to[0]) + 90];
  const [z0, z1] = [Math.min(from[1], to[1]) - 90, Math.max(from[1], to[1]) + 90];
  const cols = window.__game.world.colliders.filter((c) => c.maxX > x0 && c.minX < x1 && c.maxZ > z0 && c.minZ < z1 && c.minY < 4);
  const floorAt = (x, z, y) => {
    if (x < x0 || x > x1 || z < z0 || z > z1) return null;
    let floor = 0;
    for (const c of cols) {
      if (x < c.minX - 0.4 || x > c.maxX + 0.4 || z < c.minZ - 0.4 || z > c.maxZ + 0.4 || y + 0.65 <= c.minY) continue;
      if (c.topY <= y + 0.5 && !c.isWall) floor = Math.max(floor, c.topY);
      else if (c.topY > y + 0.05) return null;
    }
    return floor < 1.2 && water.bodies.some((w) => inRing(x, z, w.r) && !(w.h ?? []).some((q) => inRing(x, z, q))) ? null : floor;
  };
  const seen = new Map([['0,0', { p: null, x: from[0], z: from[1], y: 0.15, i: 0, j: 0 }]]);
  let list = [...seen.values()];
  let end = null;
  while (list.length && !end) {
    const next = [];
    for (const me of list) {
      if (Math.hypot(me.x - to[0], me.z - to[1]) < 1) {
        end = me;
        break;
      }
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const key = `${me.i + a},${me.j + c}`;
        if (seen.has(key)) continue;
        const half = floorAt(me.x + a / 2, me.z + c / 2, me.y);
        const y = half === null ? null : floorAt(me.x + a, me.z + c, half);
        if (y === null) continue;
        const q = { p: me, x: me.x + a, z: me.z + c, y, i: me.i + a, j: me.j + c };
        seen.set(key, q);
        next.push(q);
      }
    }
    list = next;
  }
  if (!end) return null;
  const cells = [];
  for (let q = end; q; q = q.p) cells.unshift(q);
  const free = (p, q) => {
    const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 0.5);
    let y = p.y;
    for (let s = 1; s <= n; s++) if ((y = floorAt(p.x + ((q.x - p.x) * s) / n, p.z + ((q.z - p.z) * s) / n, y)) === null) return false;
    return true;
  };
  const way = [cells[0]];
  for (let i = 0; i < cells.length - 1; ) {
    let j = Math.min(cells.length - 1, i + 60);
    while (j > i + 1 && !free(cells[i], cells[j])) j--;
    way.push(cells[j]);
    i = j;
  }
  return way.map((q) => [Math.round(q.x * 10) / 10, Math.round(q.z * 10) / 10]);
}

/** One place, in a page of its own. */
async function walk(w) {
  const bad = (m) => {
    problems.push(`${w.id}: ${m}`);
    console.error(`  ${w.id}: ${m}`);
  };
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => bad(`page error: ${e.message.slice(0, 200)}`));
  page.on('console', (m) => m.type() === 'error' && !/audio device/.test(m.text()) && bad(`console error: ${m.text().slice(0, 200)}`));
  const shoot = async (name) => {
    if (!shots) return;
    fs.mkdirSync(shots, { recursive: true });
    await page.screenshot({ path: path.join(shots, `${w.id}-${name}.png`) });
  };
  const cat = () => page.evaluate(() => window.__game.catHolder.position.toArray());
  const cash = () => page.evaluate(() => window.__game.state().cash);
  const state = () => page.evaluate((id) => window.__game.world.streaming.loader.state(id), w.id);
  const until = (id, s) => page.waitForFunction(([i, v]) => window.__game.world.streaming.loader.state(i) === v, [id, s], { timeout: 90000, polling: 200 });
  /** Whether it comes true within a few seconds (a busy machine draws few frames). */
  const soon = (fn, of) => page.waitForFunction(fn, of, { timeout: 8000, polling: 100 }).then(() => true, () => false);
  const put = (x, z, y = 0) => page.evaluate(([a, b, c]) => window.__game.catHolder.position.set(a, c + 0.1, b), [x, z, y]);
  /** What is in its rooms (a neighbour that loads or unloads meanwhile does not count). */
  const count = () =>
    page.evaluate((r) => {
      const { world: g, crowd, stools } = window.__game;
      const here = (x, z) => x > r.minX - 1 && x < r.maxX + 1 && z > r.minZ - 1 && z < r.maxZ + 1;
      const n = (list, at) => list.filter((q) => here(at(q).x, at(q).z)).length;
      const pos = (q) => q.position;
      const self = (q) => q;
      const point = window.__game.catHolder.position.clone();
      const mesh = (q) => q.mesh.position;
      return { shops: n(g.shopSpots, pos), games: n(g.gamblingSpots, pos), seats: n(g.seats, self), rides: n(g.rideables, (q) => q.boardPoint(point)), packs: n(g.cigPickups, pos), people: n(crowd.tourists, mesh), guards: n(crowd.guards, mesh), stools: n(stools(), self) };
    }, w.box ?? INSIDES.find((i) => i.id === w.id).bounds);
  /** Until nothing has loaded or unloaded for a second and a half. */
  const settle = async () => {
    let last = '';
    for (let same = 0; same < 6; ) {
      const now = await page.evaluate(() => { const s = window.__game.world.streaming.stats().loader; return `${s.steps}/${s.loads}/${s.unloads}`; });
      same = now === last ? same + 1 : 0;
      last = now;
      await page.waitForTimeout(250);
    }
  };
  /** Looks at every frame: between two looks from here he may run up a whole flight, but in one frame more than 0.52 m up or down (his own limit is 0.5) is a step he cannot take. */
  const watchSteps = () =>
    page.evaluate(() => {
      window.__steps = [];
      let last = window.__game.catHolder.position.clone();
      const f = () => {
        const p = window.__game.catHolder.position;
        const flat = Math.hypot(p.x - last.x, p.z - last.z);
        if (Math.abs(p.y - last.y) > 0.52 && flat < 3) window.__steps.push(`a step of ${(p.y - last.y).toFixed(2)} m at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
        last = p.clone();
        requestAnimationFrame(f);
      };
      f();
    });
  /** Holds W and steers with the camera, like a player. False when he does not get there. */
  const run = []; // where he was and when, for the sprint
  const go = async (x, z, reach = 0.7) => {
    await page.evaluate(() => window.__steps?.splice(0)); // (being put somewhere is no step)
    let last = null;
    let still = 0;
    await page.keyboard.down('KeyW');
    try {
      for (;;) {
        const at = await page.evaluate(
          ([tx, tz]) => {
            const g = window.__game;
            const p = g.catHolder.position;
            g.cam(Math.atan2(p.x - tx, p.z - tz), 0.2, 5);
            return { x: p.x, y: p.y, z: p.z, t: performance.now(), steps: window.__steps?.splice(0) ?? [] };
          },
          [x, z]
        );
        for (const m of at.steps) bad(m);
        run.push(at);
        if (Math.hypot(at.x - x, at.z - z) < reach) return true;
        if (last) {
          const moved = Math.hypot(at.x - last.x, at.z - last.z);
          if (moved > 1 + (13 * (at.t - last.t)) / 1000) bad(`he jumped ${moved.toFixed(1)} m at (${at.x.toFixed(1)}, ${at.z.toFixed(1)})`);
          still = moved < 0.02 ? still + at.t - last.t : 0;
          if (still > 4000) {
            bad(`stuck at (${at.x.toFixed(1)}, ${at.z.toFixed(1)}) on the way to (${x}, ${z})`);
            return false;
          }
        }
        last = at;
        await page.waitForTimeout(60);
      }
    } finally {
      await page.keyboard.up('KeyW');
    }
  };

  await page.goto(`http://127.0.0.1:${server.address().port}/?map=real&stats=0`);
  await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 300000, polling: 250 });
  await page.click('#btn-new-game');
  await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 60000 });
  for (let i = 0; i < 40 && !(await page.evaluate(() => !document.querySelector('.intro') || document.querySelector('.intro').hidden === true)); i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  }
  await watchSteps();
  if (street) {
    await fromStreet(page, w, { bad, go, put, shoot });
    await page.close();
    return;
  }
  if (w.start) {
    // from where `&at=<place>` sets a player down: he has the door in the picture, and straight on it lets him in
    const { lou, face } = REAL_PLACES.find((p) => p.id === w.start.place);
    await put(...lou);
    await page.evaluate((a) => window.__game.cam(a + Math.PI, 0.26, 4.2), face);
    await page.waitForTimeout(3000);
    await page.waitForFunction(() => window.__game.world.streaming.loader.buildingId() === null, null, { timeout: 90000, polling: 200 }).catch(() => {});
    await shoot('0-start');
    const [x, z] = w.start.path[0];
    for (const h of await page.evaluate(sight, [x, 1.2, z])) bad(`from the start: ${h}`);
    let on = true;
    for (const p of w.start.path) if (on) on = await go(...p);
    if (on && (await state()) !== 'loaded') bad('he is through the door and there is no inside');
    if (on) console.log(`  ${w.id}: from the start "${w.start.place}" straight to the door, ${Math.round(Math.hypot(lou[0] - x, lou[1] - z) / 0.9144)} yards, and in`);
    await shoot('0-in-from-the-start');
  }
  if (arg('sprint')) {
    const start = [w.from[0], w.from[1] + Number(arg('sprint'))];
    await put(...start);
    await settle();
    if ((await state()) !== 'unloaded') bad(`${await state()} before he starts to run`);
    // round what stands in the way (columns, planters), as a player would
    const way = (await page.evaluate(findWay, [start, w.from])) ?? [w.from];
    run.length = 0;
    await page.keyboard.down('ShiftLeft');
    let there = true;
    for (const [x, z] of [...way.slice(1, -1), w.from]) if (there) there = await go(x, z, 1);
    // his best second: a busy machine draws few frames, and then he covers less ground by the clock than he does in the game
    let speed = 0;
    for (let i = 0, j = 0; j < run.length; j++) {
      while (run[j].t - run[i].t > 1000) i++;
      if (run[j].t - run[i].t > 500) speed = Math.max(speed, (Math.hypot(run[j].x - run[i].x, run[j].z - run[i].z) / (run[j].t - run[i].t)) * 1000);
    }
    if (there) there = await go(...w.path[0]);
    const found = await state();
    await shoot('sprint-at-the-door');
    if (found !== 'loaded') bad(`he ran to the door and the place was ${found}`);
    for (const [x, z] of w.path.slice(1)) if (there) there = await go(x, z);
    await page.keyboard.up('ShiftLeft');
    await shoot('sprint-inside');
    if (speed < 7) bad(`that was no sprint: ${speed.toFixed(1)} m/s at best`);
    console.log(`${w.id}: ran ${Math.abs(Number(arg('sprint')))} m at ${(speed * 2.237).toFixed(0)} mph, ${found} at the door, ${there ? 'went in' : 'did NOT get in'}`);
    await page.close();
    return;
  }
  const far = [w.from[0], w.from[1] + (w.far ?? 260)];
  /** `--drive`: from far south of the door to it at 31 mph, the car put along the way by the clock (no traffic, no lights), then out with [G]. */
  const driveUp = async () => {
    if (w.y) throw new Error('--drive: a place up on a roof has no road to its door');
    // (he leaves the car 8 m short of where the walk starts and ends: parked on that very spot it stands in his way on the way back out)
    const [x, z] = [w.from[0], w.from[1] + 8];
    await page.evaluate(([a, b]) => window.__game.driveAt(a, b, Math.PI), far);
    await until(w.id, 'unloaded');
    await settle();
    const early = await page.evaluate(
      ([x, from, to, id]) =>
        new Promise((done) => {
          const g = window.__game;
          const car = g.driving.car;
          let start = 0;
          let early = null;
          const tick = (now) => {
            start ||= now;
            const at = Math.max(to, from - (14 * (now - start)) / 1000);
            car.mesh.position.set(x, car.mesh.position.y, at);
            car.mesh.rotation.set(0, Math.PI, 0);
            car.speed = at > to ? 14 : 0;
            const s = g.world.streaming.loader.state(id);
            if (at > to + 2 && s !== 'unloaded') early ??= `${s} ${Math.round(at - to)} m before the door`;
            if (at > to) requestAnimationFrame(tick);
            else done(early);
          };
          requestAnimationFrame(tick);
        }),
      [x, far[1], z, w.id]
    );
    if (early) bad(`built for the car going past: ${early}`);
    await page.waitForTimeout(500);
    await page.keyboard.press('KeyG');
    if (!(await soon(() => !window.__game.carPos(), null))) bad('[G] did not get him out of the car');
    // (the car came off the street, so he is wanted for it: Animal Control must not collect him while the walk waits for the rooms)
    await page.evaluate(() => window.__game.wanted.clearAll());
    await until(w.id, 'loaded');
    console.log(`${w.id}: drove up, ${early ? 'built on the way' : 'not built on the way'}, out and loaded`);
  };
  const near = async () => {
    await put(...w.from, w.y);
    await until(w.id, 'loaded');
    if (w.y) {
      // up on a roof: the building under him may come after the room, so he is put there again
      await page.waitForFunction(([x, y, z]) => window.__game.world.colliders.some((c) => Math.abs(c.topY - y) < 0.1 && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ), [w.from[0], w.y, w.from[1]], { timeout: 120000, polling: 200 });
      await put(...w.from, w.y);
    }
    // its neighbours too (a big hero may take longer than the room itself): the counts below are of the whole page
    await page.evaluate(() => (window.__settled = 0));
    await page
      .waitForFunction(
        () => {
          const l = window.__game.world.streaming.loader;
          const all = l.buildingId() === null && l.wantedIds().every((i) => l.state(i) === 'loaded');
          if (!all) window.__settled = 0;
          else window.__settled ||= performance.now();
          return window.__settled > 0 && performance.now() - window.__settled > 2500;
        },
        null,
        { timeout: 90000, polling: 200 }
      )
      .catch(() => {});
    await page.waitForTimeout(500);
    await settle();
  };
  if (process.argv.includes('--drive')) await driveUp();
  await near();
  const first = await count();
  await page.evaluate((c) => (window.__game.state().cash = c), w.cash ?? 500);
  if (w.own) await page.evaluate((id) => window.__game.state().homes.push(id), w.own); // (a door that opens to its owner)
  await page.evaluate(([x, z, tx, tz]) => window.__game.cam(Math.atan2(x - tx, z - tz), 0.15, 7), [...w.from, ...w.path[0]]);
  await page.waitForTimeout(800);
  await shoot('1-outside');
  let inside = true;
  for (const [x, z] of w.path) if (inside) inside = await go(x, z);
  await page.waitForTimeout(600);
  await shoot('2-inside');
  if (inside) {
    if (w.sit) {
      const y0 = (await cat())[1];
      await page.keyboard.press('KeyG');
      const sat = await soon(() => /Sitting|Get up|get down/i.test(document.body.innerText));
      if (!sat) bad(`the seat at (${w.sit.join(', ')}) did not take him (height ${y0.toFixed(2)} to ${(await cat())[1].toFixed(2)})`);
      await shoot('3-sitting');
    }
    await page.keyboard.press('KeyF');
    await soon((id) => document.querySelector(id).open, w.opens ? w.opens : w.buy ? '#abc-dialog' : w.eat ? '.food-dialog' : '#casino-dialog');
    const had = await cash();
    if (w.play) {
      if (!(await page.evaluate(() => document.querySelector('#casino-dialog').open))) bad('F did not open a game');
      else {
        const bet = { slots: '[data-slot-bet="5"]', roulette: '[data-roulette-pick="red"]', blackjack: '[data-bj-bet="10"]', craps: '[data-craps="field"]' }[w.play];
        const before = (await page.locator('#casino-result').textContent()).trim();
        await page.locator(bet).click({ timeout: 30000 }).catch(() => bad(`the ${w.play} game does not take a bet`));
        if (w.play === 'craps') await page.locator('#craps-roll').click({ timeout: 30000 }).catch(() => {});
        if (w.play === 'blackjack') await page.locator('#bj-stand').click({ timeout: 5000 }).catch(() => {}); // (a dealt blackjack is over at once)
        await page.waitForFunction((was) => ((t) => t && t !== was && !t.endsWith('...'))(document.querySelector('#casino-result').textContent.trim()), before, { timeout: 30000 }).catch(() => bad(`the ${w.play} game never ended`));
        const said = await page.locator('#casino-result').innerText();
        if (!said.trim()) bad(`the ${w.play} game said nothing`);
        console.log(`  ${w.id}: played ${w.play}: "${said.trim()}", $${had} to $${await cash()}`);
      }
    }
    if (w.eat) {
      // the whole visit: order, go away while it cooks (the place unloads), come back, take it, find a table, eat
      const food = () => page.evaluate(() => window.__game.restaurants.cat.state);
      const is = (s, ms = 60000) => page.waitForFunction((v) => window.__game.restaurants.cat.state === v, s, { timeout: ms, polling: 100 }).then(() => true, () => false);
      // without money he is told where to get some, and the menu stays
      await page.evaluate(() => (window.__game.state().cash = 0));
      await page.locator('.food-dialog [data-food]').first().click({ timeout: 30000 }).catch(() => bad('no menu at the counter'));
      const told = await page.locator('.food-dialog .casino-result').innerText();
      if (!/tourist/i.test(told) || (await food()) !== 'idle') bad(`with $0: "${told}" (${await food()})`);
      await page.evaluate((c) => (window.__game.state().cash = c), had);
      await page.locator('.food-dialog [data-food]').first().click({ timeout: 30000 }).catch(() => bad('no menu at the counter'));
      const paid = await cash();
      if (!((await food()) === 'ordered' && paid < had)) bad(`he could not order (${await food()}, $${had} to $${paid})`);
      await put(...far);
      await until(w.id, 'unloaded');
      if (!(await is('ready'))) bad('his number never came while he was away');
      await near();
      if ((await food()) !== 'ready') bad(`his order was lost when the place unloaded (${await food()})`);
      for (const [x, z] of w.path) await go(x, z);
      for (const [x, z] of w.eat.pickup) await go(x, z, 0.4);
      await page.keyboard.press('KeyF');
      if (!(await is('carrying', 8000))) bad('he could not take his order');
      await shoot('4a-carrying');
      // between the tables: with nothing free there he stands and stares until somebody gets up
      for (const [x, z] of w.eat.table) await go(x, z, 0.4);
      for (let tries = 0; tries < 120 && (await food()) === 'carrying'; tries++) {
        await page.keyboard.press('KeyF');
        await page.waitForTimeout(500);
      }
      if ((await food()) !== 'eating') bad(`no table for him (${await food()})`);
      else {
        await shoot('4b-eating');
        const eaten = await page.evaluate(() => window.__game.state().stats.burgersEaten);
        await page.waitForFunction(() => window.__game.restaurants.cat.state !== 'eating', null, { timeout: 60000, polling: 100 });
        const now = await page.evaluate(() => window.__game.state().stats.burgersEaten);
        console.log(`  ${w.id}: ordered for $${had - paid}, his number came while he was away, ${now > eaten ? 'ate at a table' : 'was thrown off his table (it happens there)'}`);
      }
      await page.waitForTimeout(1500);
    }
    if (w.buy) {
      if (!(await page.evaluate(() => document.querySelector('#abc-dialog').open))) bad('F did not open the shop');
      else {
        await page.locator('#abc-dialog [data-item]').first().click({ timeout: 30000 });
        await page.waitForTimeout(500);
        const now = await cash();
        if (!(now < had)) bad(`nothing was bought ($${had} to $${now})`);
        console.log(`  ${w.id}: bought for $${had - now}: "${(await page.locator('#abc-dialog .casino-result').innerText()).trim()}"`);
      }
    }
    if (w.opens && !(await page.evaluate((id) => document.querySelector(id).open, w.opens))) bad(`F did not open ${w.opens}`);
    await shoot('4-using');
    if (await page.evaluate(() => !!document.querySelector('dialog[open]'))) await page.keyboard.press('Escape'); // (with nothing open it is the pause menu)
    await page.waitForTimeout(500);
    if (w.sit) {
      await page.keyboard.press('KeyG');
      await page.waitForTimeout(1200);
    }
    let out = true;
    for (const [x, z] of [...(w.eat ? (w.eat.out ?? []) : w.path.slice(0, -1).reverse()), w.from]) if (out) out = await go(x, z);
    await page.waitForTimeout(500);
    await shoot('5-out-again');
  }
  await put(...far);
  await until(w.id, 'unloaded');
  await settle();
  const gone = await count();
  await near();
  const again = await count();
  // (people walk in and out of the rooms)
  for (const k of Object.keys(first)) if (k !== 'people' && again[k] !== first[k]) bad(`${k}: ${first[k]} the first time, ${again[k]} when he came back`);
  // What is still there belongs to the street or to a landmark whose store stands within a metre of these rooms: something of its own that stayed would be
  // there twice when he came back (above). But the place's own things must have gone.
  const things = (c) => c.shops + c.games + c.stools + c.seats;
  if (things(gone) >= Math.max(1, things(first))) bad(`its shops, games and seats stay when he is gone (${JSON.stringify(gone)})`);
  if ((await state()) !== 'loaded') bad('it did not load again');
  console.log(`${w.id}: here ${JSON.stringify(first)}, gone ${JSON.stringify(gone)}`);
  await page.close();
}

try {
  for (const w of mine) await walk(w).catch((e) => problems.push(`${w.id}: ${e.message.split('\n')[0]}`));
} finally {
  await browser.close();
  server.close();
}
console.log(problems.length ? `${problems.length} problem(s):\n${problems.join('\n')}` : `${mine.length} place(s) walked, no problem`);
process.exitCode = problems.length ? 1 : 0;
