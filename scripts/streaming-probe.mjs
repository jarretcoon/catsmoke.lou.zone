// The browser check of streamed districts (streaming PR 2; plan section 9, REBUILD-PLAN item 6).
//
// scripts/check.mjs runs `runStreamingProbe(page)` last in shard 1; `node scripts/streaming-probe.mjs` runs it alone against dist-check
// (build it first: `bun run build:check`; add --lightpool to run with the light pool on, --cycles=N, --gpu for the real GPU).
//
// It registers the four test districts (src/streaming/testDistrict.ts, far out in the desert so their group origin is not 0) and proves,
// on real three.js objects:
//   - nothing runs while the registry is empty (the cost of an idle update is reported);
//   - building and loading districts draws nothing from the shared Math.random stream;
//   - the district's colliders are in WORLD numbers and its meshes in LOCAL ones (the contract in districtBuilder.ts);
//   - the district's records are in the world's lists while it is loaded and gone, exactly, once it is unloaded;
//   - 20 load / unload cycles leave the renderer's geometries, textures and programs where they started (no growth between cycle 1 and the last);
//   - the `every` updater of a district stops when it is unloaded;
//   - building every district twice, with Math.random and the clock poisoned and the order reversed, gives the same hash; and the
//     check CAN fail: a district that uses Math.random, one that reads the clock and one that keeps a counter each give different hashes;
//   - a district that claims one entity id twice, or uses a thing that is not supported yet (a prop), is refused by name, and nothing leaks.
//
// The page function is self-contained (it is serialised into the page by Playwright).

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Runs in the page. Returns { problems: string[], report: object }. */
export async function streamingPageProbe(opts) {
  const cycles = opts?.cycles ?? 20;
  const g = window.__game;
  const world = g.world;
  const s = world.streaming;
  const r = g.renderer;
  const problems = [];
  const report = {};
  const expect = (ok, msg) => {
    if (!ok) problems.push(msg);
  };
  const info = () => ({ geometries: r.info.memory.geometries, textures: r.info.memory.textures, programs: r.info.programs ? r.info.programs.length : 0 });
  const lists = () => ({ colliders: world.colliders.length, mapFeatures: world.mapFeatures.length, waterZones: world.waterZones.length, scene: g.scene.children.length });
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const focus = g.catHolder.position.clone();
  let worstUpdateMs = 0;
  let totalUpdates = 0;
  const settle = (x, z, done, maxTicks = 4000) => {
    focus.set(x, 1, z);
    for (let i = 0; i < maxTicks; i++) {
      const t0 = performance.now();
      s.update(1 / 60, focus);
      worstUpdateMs = Math.max(worstUpdateMs, performance.now() - t0);
      totalUpdates++;
      if (done()) return i + 1;
    }
    return -1;
  };
  const loaded = () => s.loader.loadedIds().length;
  // heap numbers are only meaningful after a collection: the standalone run starts Chrome with --expose-gc; the PR check has no window.gc, so they are null there
  const heap = () => {
    if (typeof window.gc !== 'function') return null;
    window.gc();
    window.gc();
    return performance.memory?.usedJSHeapSize ?? null;
  };
  const camKeep = { p: g.camera.position.clone(), q: g.camera.quaternion.clone() };

  // ---- 1. nothing registered: nothing runs ------------------------------------------------------------------------------------
  expect(s.stats().districts === 0, 'districts were registered before the test field');
  {
    const t0 = performance.now();
    for (let i = 0; i < 20000; i++) s.update(1 / 60, focus);
    report.idleUpdateMicros = +(((performance.now() - t0) / 20000) * 1000).toFixed(3);
    expect(s.loader.stats().recomputes === 0 && s.stats().mounted === 0, 'an update with nothing registered did work');
  }

  // ---- 2. register the test field ------------------------------------------------------------------------------------------
  const ids = await s.registerTestField();
  expect(ids.length === 4 && s.registry.size === 4, 'the test field did not register four districts');
  const rows = ids.map((id) => s.registry.get(id));
  const cx = rows.reduce((a, d) => a + d.frame.x, 0) / 4;
  const cz = rows.reduce((a, d) => a + d.frame.z, 0) / 4;
  report.field = { x: +cx.toFixed(1), z: +cz.toFixed(1), originMilesFromZero: +(Math.hypot(cx, cz) / 1609.344).toFixed(1) };
  expect(Math.hypot(cx, cz) > 5000, 'the test field is not far from the origin, so it does not test the local-geometry contract');

  // ---- 3. the shared random stream -----------------------------------------------------------------------------------------
  if (typeof window.__reseed === 'function') {
    window.__reseed(5);
    const a = Math.random();
    window.__reseed(5);
    settle(cx, cz, () => loaded() === 4);
    const b = Math.random();
    expect(a === b, 'building districts drew from the shared Math.random stream (the check pins it)');
    settle(0, 0, () => loaded() === 0);
    report.randomStreamUntouched = a === b;
  }

  // ---- 4. baseline, then churn -----------------------------------------------------------------------------------------------
  const look = () => {
    g.camera.position.set(cx, 90, cz + 200);
    g.camera.lookAt(cx, 0, cz);
    g.camera.updateMatrixWorld(true);
    g.drawNow();
  };
  g.drawNow();
  g.drawNow();
  const base = { renderer: info(), lists: lists() };
  report.base = base;
  const tick0 = s.testTicks();
  let first = null;
  let last = null;
  for (let k = 1; k <= cycles; k++) {
    const steps = settle(cx, cz, () => loaded() === 4);
    expect(steps > 0, `cycle ${k}: the four districts did not finish loading`);
    look();
    if (k === 1) {
      report.updatesToLoad = steps;
      const now = { renderer: info(), lists: lists(), stats: s.stats() };
      report.loaded = { renderer: now.renderer, lists: now.lists, resident: now.stats.resident, mounted: now.stats.mounted };
      expect(now.stats.mounted === 4, 'four districts are loaded but the host has not mounted four');
      expect(now.lists.colliders - base.lists.colliders === 4 * 24, `loaded colliders added ${now.lists.colliders - base.lists.colliders}, expected 96`);
      expect(now.lists.mapFeatures - base.lists.mapFeatures === 4, 'loaded map features did not add 4');
      // local meshes, world colliders
      const mounts = ids.map((id) => g.scene.getObjectByName(`district:${id}`));
      expect(mounts.every(Boolean), 'a loaded district has no group in the scene');
      mounts.forEach((m, i) => {
        const d = rows[i];
        expect(Math.abs(m.position.x - d.frame.x) < 1e-9 && Math.abs(m.position.z - d.frame.z) < 1e-9, `district ${d.id}: its group is not at its origin`);
        const meshes = [];
        m.traverse((o) => o.isMesh && meshes.push(o));
        expect(meshes.length >= 25, `district ${d.id}: ${meshes.length} meshes`);
        expect(meshes.every((o) => Math.abs(o.position.x) < 250 && Math.abs(o.position.z) < 250), `district ${d.id}: a mesh is not in local numbers`);
      });
      const added = world.colliders.slice(base.lists.colliders);
      const minX = Math.min(...rows.map((d) => d.bounds.minX));
      const maxX = Math.max(...rows.map((d) => d.bounds.maxX));
      expect(added.every((c) => c.minX >= minX && c.maxX <= maxX), 'a district collider is not in world numbers');
      // the district's own updater runs while it is loaded
      for (let i = 0; i < 3; i++) world.update(1 / 60, i / 60, focus, g.camera);
      expect(s.testTicks() - tick0 >= 12, `the every() updater of the districts ran ${s.testTicks() - tick0} times in 3 world updates (expected 12)`);
      if (world.lightPool) {
        report.pool = { lent: world.lightPool.lent().length, ...world.lightPool.stats() };
        // with the pool on a district's point lights are records, not scene lights, so no world shader is rebuilt for a new light count
        expect(now.renderer.programs - base.renderer.programs <= 2, `with the light pool on, loading the districts added ${now.renderer.programs - base.renderer.programs} programs (their own materials may add one or two)`);
      }
    }
    const gone = settle(0, 0, () => loaded() === 0);
    expect(gone > 0, `cycle ${k}: the districts did not unload`);
    g.drawNow();
    if (k === 1) first = { renderer: info(), lists: lists(), heap: heap() };
    last = { renderer: info(), lists: lists(), heap: heap() };
  }
  report.afterFirstCycle = first;
  report.afterLastCycle = last;
  report.cycles = cycles;
  expect(eq(last.renderer, first.renderer), `the renderer grew between cycle 1 and cycle ${cycles}: ${JSON.stringify(first.renderer)} -> ${JSON.stringify(last.renderer)}`);
  expect(eq(last.lists, base.lists), `the lists of the world did not come back: ${JSON.stringify(base.lists)} -> ${JSON.stringify(last.lists)}`);
  expect(last.renderer.geometries === base.renderer.geometries && last.renderer.textures === base.renderer.textures, `geometries or textures are not back to the baseline: ${JSON.stringify(base.renderer)} -> ${JSON.stringify(last.renderer)}`);
  report.programsBackToBaseline = last.renderer.programs === base.renderer.programs; // not required: programs compiled for the extra lights stay until a material that used them is drawn again
  if (first.heap && last.heap) {
    report.heapChangePercent = +(((last.heap - first.heap) / first.heap) * 100).toFixed(2);
    expect(Math.abs(report.heapChangePercent) <= 2, `the JS heap changed ${report.heapChangePercent}% between cycle 1 and cycle ${cycles} (limit 2%)`);
  }
  expect(s.stats().mounted === 0 && s.loader.loadedIds().length === 0, 'something is still mounted after the last unload');
  // the updater stopped
  {
    const before = s.testTicks();
    for (let i = 0; i < 5; i++) world.update(1 / 60, i / 60, focus, g.camera);
    expect(s.testTicks() === before, 'the districts\' every() updater still runs after they were unloaded');
  }
  report.worstUpdateMs = +worstUpdateMs.toFixed(2);
  report.updates = totalUpdates;
  report.loader = s.loader.stats();
  expect(report.loader.loads === 4 * (cycles + (typeof window.__reseed === 'function' ? 1 : 0)) && report.loader.unloads === report.loader.loads, `loads ${report.loader.loads} / unloads ${report.loader.unloads} do not match`);
  expect(report.loader.failures === 0 && report.loader.aborts === 0, `the loader reported ${report.loader.failures} failures and ${report.loader.aborts} aborts`);

  // ---- 5. what one district costs, and that it owns everything it made -------------------------------------------------------
  {
    const def = s.registry.get(ids[0]);
    const before = lists();
    const b = s.host.buildDetached(def);
    report.oneDistrict = { cost: b.measure(), resources: b.res.stats(), untrackedMaterials: b.untrackedMaterials().length, entities: 24 };
    expect(b.untrackedMaterials().length === 0, 'the test district made a material outside ctx.res (it would leak a program)');
    s.host.abort(def, b);
    expect(eq(lists(), before), 'a detached build changed the world');
  }

  // ---- 6. purity: the same district every time, and a check that can fail ------------------------------------------------------
  report.purity = s.purity();
  for (const row of report.purity) expect(row.same, `purity: ${row.id} built differently the second time (${row.first} vs ${row.second})`);
  {
    const far = { minX: 9e6, maxX: 9e6 + 10, minZ: 9e6, maxZ: 9e6 + 10 };
    let n = 0;
    const bad = {
      'bad-random': function* (b) {
        const x = Math.random() * 50;
        b.collider(x, x + 1, 0, 1, 0, 1);
        yield 0;
      },
      'bad-clock': function* (b) {
        const x = Date.now() % 1000;
        const y = performance.now() % 1000;
        b.collider(x, x + 1, y, y + 1, 0, 1);
        yield 0;
      },
      'bad-state': function* (b) {
        b.collider(n, n + 1, 0, 1, 0, 1);
        n++;
        yield 0;
      },
    };
    for (const id of Object.keys(bad)) s.registry.add({ id, bounds: far, build: bad[id] });
    report.purityDetectorSelfTest = s.purity(Object.keys(bad));
    for (const row of report.purityDetectorSelfTest) expect(!row.same, `purity self-test: ${row.id} is impure but its two hashes agree (the check cannot fail)`);
    for (const id of Object.keys(bad)) s.registry.remove(id);
  }

  // ---- 7. refusals by name, and nothing left behind ------------------------------------------------------------------------
  {
    const before = { lists: lists(), renderer: info() };
    const far = { minX: 9e6, maxX: 9e6 + 10, minZ: 9e6, maxZ: 9e6 + 10 };
    const tries = {
      'dup-entity': (b) => {
        b.entity('box', 1);
        b.entity('box', 1);
      },
      'uses-prop': (b) => b.prop(),
      'uses-seat': (b) => b.seat(),
      'uses-reset': (b) => b.onReset(),
      'fills-props': (b) => b.props.push({ obj: {}, r: 1, h: 1, kind: 'x' }),
    };
    const want = { 'dup-entity': /twice/, 'uses-prop': /not supported/, 'uses-seat': /not supported/, 'uses-reset': /not supported/, 'fills-props': /not supported/ };
    report.refusals = {};
    for (const id of Object.keys(tries)) {
      s.registry.add({
        id,
        bounds: far,
        build: function* (b) {
          tries[id](b);
          yield 0;
        },
      });
      let msg = null;
      try {
        s.host.buildDetached(s.registry.get(id));
      } catch (e) {
        msg = String(e.message);
      }
      report.refusals[id] = msg;
      expect(msg !== null && want[id].test(msg), `${id} was not refused by name (got ${JSON.stringify(msg)})`);
      s.registry.remove(id);
    }
    expect(eq(lists(), before.lists) && eq(info(), before.renderer), 'a refused build left something behind');
  }

  // ---- 8. a spot light is a real scene light with a target, at world numbers, and both come out again -------------------------
  {
    const all = await s.registerTestField({ spot: true });
    const spotId = all[4];
    const d = s.registry.get(spotId);
    const before = lists();
    settle(d.frame.x, d.frame.z, () => s.loader.state(spotId) === 'loaded' && s.loader.buildingId() === null);
    expect(s.loader.state(spotId) === 'loaded', 'the spot district did not load');
    const spots = [];
    g.scene.traverse((o) => o.isSpotLight && spots.push(o));
    const at = (o, x, y, z) => Math.abs(o.position.x - x) < 1e-6 && Math.abs(o.position.y - y) < 1e-6 && Math.abs(o.position.z - z) < 1e-6;
    const mine = spots.find((o) => at(o, d.frame.x, 14, d.frame.z - 20));
    expect(!!mine, 'the spot light of the district is not in the scene at its world position');
    expect(!!mine && at(mine.target, d.frame.x, 0, d.frame.z + 10) && !!mine.target.parent, 'the target of the spot light is not in the scene at its world position');
    settle(0, 0, () => loaded() === 0 && s.loader.buildingId() === null);
    const stillThere = [];
    g.scene.traverse((o) => o.isSpotLight && at(o, d.frame.x, 14, d.frame.z - 20) && stillThere.push(o));
    expect(stillThere.length === 0, 'the spot light is still in the scene after its district was unloaded');
    expect(eq(lists(), before), 'the spot district left something in the lists of the world');
    s.registry.remove(spotId);
    report.spotLight = { loaded: !!mine, goneAfterUnload: stillThere.length === 0 };
  }

  g.camera.position.copy(camKeep.p);
  g.camera.quaternion.copy(camKeep.q);
  g.camera.updateMatrixWorld(true);
  return { problems, report };
}

export async function runStreamingProbe(page, opts = {}) {
  return page.evaluate(streamingPageProbe, opts);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// standalone: node scripts/streaming-probe.mjs [--lightpool] [--cycles=20] [--gpu] [--dist=dist-check]
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { chromium } = await import('playwright');
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const arg = (n) => process.argv.find((a) => a === `--${n}` || a.startsWith(`--${n}=`))?.split('=')[1] ?? (process.argv.includes(`--${n}`) ? true : undefined);
  const SITE = path.join(ROOT, String(arg('dist') ?? 'dist-check'));
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.wasm': 'application/wasm' };
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(SITE, p);
    if (!file.startsWith(SITE)) return void res.writeHead(403).end();
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(SITE, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const gpuArgs = arg('gpu') ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch({ channel: process.env.CI ? 'chromium' : 'chrome', args: [...gpuArgs, '--disable-accelerated-2d-canvas', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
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
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  let code = 1;
  try {
    await page.goto(base + (arg('lightpool') ? '?lightpool=1' : ''), { waitUntil: 'load' });
    await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 300000, polling: 500 });
    await page.click('#btn-new-game');
    await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 30000 });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('.intro')?.hidden === true, null, { timeout: 10000 });
    await page.evaluate(() => window.__game.freeze());
    const res = await runStreamingProbe(page, { cycles: Number(arg('cycles') ?? 20) });
    console.log(JSON.stringify(res.report, null, 2));
    for (const e of [...new Set(errors)]) res.problems.push(`console error: ${e.slice(0, 300)}`);
    console.log(res.problems.length ? `\nPROBLEMS:\n- ${res.problems.join('\n- ')}` : '\nstreaming probe: all good');
    code = res.problems.length ? 1 : 0;
  } catch (e) {
    console.error('streaming probe crashed:', e.message.split('\n')[0]);
  }
  await browser.close();
  server.close();
  process.exit(code);
}
