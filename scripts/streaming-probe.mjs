// The browser check of streamed districts (streaming PR 2; plan section 9, REBUILD-PLAN item 6).
//
// scripts/check.mjs runs `runStreamingProbe(page)` last in shard 1; `node scripts/streaming-probe.mjs` runs it alone against dist-check
// (build it first: `bun run build:check`; add --no-lightpool to run with the light pool off, --cycles=N, --gpu for the real GPU).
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
//   - a district that claims one entity id twice, or uses a thing that is not supported (an old lazy room), is refused by name, and nothing leaks;
//   - (PR 4) the meta layer: a district's zone name is answered before the district is built, the meta of the tiles around the player is
//     fetched in range (nearest first, only when the player enters another tile), a jump (ensureLoaded) fetches the place it lands on, and
//     the layer is inert and gives everything back when it has nothing;
//   - (PR 5a-3) the tile layer: a block of made-up generated tiles streams in around the player under a class's budget (dense near, light farther, one mesh
//     each on one shared material, no collider), a jump drops the far ones and retries a refused fetch, a governor step turns dense tiles into light ones, and
//     taking the data away gives the renderer, the scene and the world's lists back;
//   - (PR 4b) the map layer: hero meta and the tile pyramid answer for the phone map by view and by level (finer shapes near, only roads and parks
//     far), fetched once, and the layer is idle again when the tile data is taken away.
//
// The page function is self-contained (it is serialised into the page by Playwright).

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Runs in the page. Returns { problems: string[], report: object }. */
export async function streamingPageProbe(opts) {
  const cycles = opts?.cycles ?? 20;
  const startedAt = Date.now();
  const marks = {};
  const mark = (name) => (marks[name] = +((Date.now() - startedAt) / 1000).toFixed(1)); // seconds into the probe when each section started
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
  // The check freezes the page's clock (`__game.freeze` makes performance.now a constant): every duration measured with it is 0. The
  // real clock is still on the prototype.
  const clock = () => Performance.prototype.now.call(performance);
  let worstUpdateMs = 0;
  let totalUpdates = 0;
  const sleep = () => new Promise((r) => setTimeout(r, 0));
  // one frame, drawn and waited for (the standalone --frames run measures whole frames; the PR check never draws here)
  const gl = r.getContext();
  const pixel = new Uint8Array(4);
  // Reading a pixel back is what waits: Chrome sends the work off at `finish()` and returns. Without a graphics card a frame is seconds of work, and a
  // district only appears once what was queued before it is done, so frames left in the queue used up all the turns of the loop that waits for it.
  const frame = () => {
    g.drawNow();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  };
  // Updates until `done()`, with a turn for the event loop between them: a district is only shown once the GPU has linked its shaders, and
  // the promise that says so cannot settle inside a loop that never yields.
  const settle = async (x, z, done, maxTicks = 4000) => {
    focus.set(x, 1, z);
    for (let i = 0; i < maxTicks; i++) {
      const t0 = clock();
      s.update(1 / 60, focus);
      worstUpdateMs = Math.max(worstUpdateMs, clock() - t0);
      totalUpdates++;
      if (done()) return i + 1;
      await sleep();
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

  mark('1');
  // ---- 1. nothing registered: nothing runs ------------------------------------------------------------------------------------
  expect(s.stats().districts === 0, 'districts were registered before the test field');
  {
    const t0 = clock();
    for (let i = 0; i < 20000; i++) s.update(1 / 60, focus);
    report.idleUpdateMicros = +(((clock() - t0) / 20000) * 1000).toFixed(3);
    expect(s.loader.stats().recomputes === 0 && s.stats().mounted === 0, 'an update with nothing registered did work');
  }

  mark('2');
  // ---- 2. register the test field ------------------------------------------------------------------------------------------
  const ids = await s.registerTestField();
  expect(ids.length === 4 && s.registry.size === 4, 'the test field did not register four districts');
  const rows = ids.map((id) => s.registry.get(id));
  const cx = rows.reduce((a, d) => a + d.frame.x, 0) / 4;
  const cz = rows.reduce((a, d) => a + d.frame.z, 0) / 4;
  report.field = { x: +cx.toFixed(1), z: +cz.toFixed(1), originMilesFromZero: +(Math.hypot(cx, cz) / 1609.344).toFixed(1) };
  expect(Math.hypot(cx, cz) > 5000, 'the test field is not far from the origin, so it does not test the local-geometry contract');

  mark('3');
  // ---- 3. the shared random stream -----------------------------------------------------------------------------------------
  if (typeof window.__reseed === 'function') {
    window.__reseed(5);
    const a = Math.random();
    window.__reseed(5);
    await settle(cx, cz, () => loaded() === 4);
    const b = Math.random();
    expect(a === b, 'building districts drew from the shared Math.random stream (the check pins it)');
    await settle(0, 0, () => loaded() === 0);
    report.randomStreamUntouched = a === b;
  }

  mark('4');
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
    const steps = await settle(cx, cz, () => loaded() === 4);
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
    const gone = await settle(0, 0, () => loaded() === 0);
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

  mark('5');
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

  mark('6');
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

  mark('7');
  // ---- 7. refusals by name, and nothing left behind ------------------------------------------------------------------------
  {
    const before = { lists: lists(), renderer: info() };
    const far = { minX: 9e6, maxX: 9e6 + 10, minZ: 9e6, maxZ: 9e6 + 10 };
    const tries = {
      'dup-entity': (b) => {
        b.entity('box', 1);
        b.entity('box', 1);
      },
      'fills-prebuild': (b) => b.prebuild.push(() => {}),
    };
    const want = { 'dup-entity': /twice/, 'fills-prebuild': /not supported/ };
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

  mark('8');
  // ---- 8. a spot light is a real scene light with a target, at world numbers, and it goes dark again ---------------------------
  // With the light pool on, the district's spot is a record and the pool's one spot light (`pool-spot`, always in the scene) is lent to it
  // while the camera can see it, so loading and unloading it never changes the number of spot lights (that would rewrite every shader).
  // With the pool off, the district's own light and target go into the scene and come out again.
  {
    const all = await s.registerTestField({ spot: true });
    const spotId = all[4];
    const d = s.registry.get(spotId);
    const before = lists();
    const spotsInScene = () => {
      const all = [];
      g.scene.traverse((o) => o.isSpotLight && all.push(o));
      return all;
    };
    const lightsBefore = spotsInScene().length;
    // the pool lends by what the camera sees: look at where the spot will stand
    const camBefore = { p: g.camera.position.clone(), q: g.camera.quaternion.clone() };
    const lookAtSpot = () => {
      g.camera.position.set(d.frame.x, 18, d.frame.z + 90);
      g.camera.lookAt(d.frame.x, 8, d.frame.z - 20);
      g.camera.updateMatrixWorld(true);
      for (let i = 0; i < 3; i++) world.update(1 / 60, i / 60, focus, g.camera);
    };
    if (opts?.frames) frame(); // the world's own shaders and buffers for this camera, before the baseline
    const spotProgramsBefore = info().programs;
    const spotFrames = [];
    focus.set(d.frame.x, 1, d.frame.z);
    for (let i = 0; i < 4000; i++) {
      const t0 = clock();
      s.update(1 / 60, focus);
      if (opts?.frames) {
        frame();
        spotFrames.push(clock() - t0);
      }
      if (s.loader.state(spotId) === 'loaded' && s.loader.buildingId() === null) break;
      await sleep();
    }
    if (opts?.frames) {
      frame();
      report.spotFrames = { n: spotFrames.length, max: +Math.max(0, ...spotFrames).toFixed(1), programsBefore: spotProgramsBefore, programsAfter: info().programs };
    }
    expect(s.loader.state(spotId) === 'loaded', 'the spot district did not load');
    lookAtSpot();
    const spots = spotsInScene();
    const at = (o, x, y, z) => Math.abs(o.position.x - x) < 1e-6 && Math.abs(o.position.y - y) < 1e-6 && Math.abs(o.position.z - z) < 1e-6;
    const mine = spots.find((o) => at(o, d.frame.x, 14, d.frame.z - 20) && o.intensity > 0);
    expect(!!mine, 'the spot light of the district is not in the scene at its world position');
    expect(!!mine && at(mine.target, d.frame.x, 0, d.frame.z + 10) && !!mine.target.parent, 'the target of the spot light is not in the scene at its world position');
    await settle(0, 0, () => loaded() === 0 && s.loader.buildingId() === null);
    lookAtSpot();
    const stillThere = spotsInScene().filter((o) => at(o, d.frame.x, 14, d.frame.z - 20) && o.intensity > 0);
    expect(stillThere.length === 0, 'the spot light still shines after its district was unloaded');
    if (world.lightPool) {
      expect(spots.length === lightsBefore && spotsInScene().length === lightsBefore, `the number of spot lights in the scene changed: ${lightsBefore} before, ${spots.length} loaded, ${spotsInScene().length} unloaded`);
    } else {
      expect(spotsInScene().length === lightsBefore, 'the district left a spot light in the scene');
    }
    g.camera.position.copy(camBefore.p);
    g.camera.quaternion.copy(camBefore.q);
    g.camera.updateMatrixWorld(true);
    expect(eq(lists(), before), 'the spot district left something in the lists of the world');
    s.registry.remove(spotId);
    report.spotLight = { loaded: !!mine, goneAfterUnload: stillThere.length === 0 };
  }

  mark('9');
  // ---- 9. the hitch gate (streaming PR 3): a heavy district loads without holding the page up ---------------------------------
  // The heavy field (four districts of eight painted 1,024-pixel canvases and about 150,000 vertices each, built in about 50 steps) is loaded
  // twice from nothing: once with the loader's 4 ms budget per update, once with no limit (the whole build in a single update). The gate:
  //   - sliced: no update longer than the budget plus the longest single step, and no single step over STEP_LIMIT_MS;
  //   - the field is heavy enough to matter: the unsliced run's worst update is several times the sliced one's (so the gate can fail);
  //   - every texture was uploaded and every shader compile finished before the district appeared (none timed out, none failed);
  //   - freeing the field gives the renderer back every geometry and texture.
  // With `opts.frames` (the standalone run on a real GPU) it also draws a frame after every update and measures the whole frame, update
  // plus draw plus the GPU finishing: no frame over 100 ms and a 99th percentile of 50 ms (plan section 8, "Frame hitch while a district loads").
  {
    const BUDGET_MS = 4;
    const STEP_LIMIT_MS = opts?.stepLimitMs ?? 40;
    // Full size (eight 1,024-pixel canvases a district) when frames are measured on a real GPU; in the PR check, on software GL, where
    // uploading a canvas means rasterising it, 256-pixel canvases: the same shapes painted, so the same build work, a fraction of the upload.
    const heavy = await s.registerTestField({ heavy: true, shape: opts?.frames ? {} : { canvasPx: 256 } });
    const d0 = s.registry.get(heavy[0]);
    const cx = d0.bounds.maxX; // the corner the four heavy districts share
    const cz = d0.bounds.maxZ;
    const pct = (xs, q) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(q * xs.length))] : 0);
    // Where the camera is while the field loads (the loader follows `focus`, which is separate): by default at the field, so the first frame
    // that draws it is measured; with opts.camStrip where the probe found it (the Strip), so the frames draw the WORLD's shaders, which is
    // where a light-count change (the light pool off) shows as a stall.
    const place = () => {
      if (opts?.camStrip) {
        g.camera.position.copy(camKeep.p);
        g.camera.quaternion.copy(camKeep.q);
      } else {
        g.camera.position.set(cx, 18, cz + 90);
        g.camera.lookAt(cx, 0, cz);
      }
      g.camera.updateMatrixWorld(true);
    };
    const run = async (label, limits) => {
      s.reset();
      s.loader.setBudget(limits);
      place();
      frame(); // the world's own geometries upload when this camera first sees them: that is not the field's doing, so it goes before the baseline
      s.resetTimings();
      const before = info();
      const updates = [];
      const cpuUpdates = [];
      const frames = [];
      focus.set(cx, 1, cz);
      let ticks = 0;
      let gpuSoFar = 0;
      for (; ticks < 4000; ticks++) {
        const t0 = clock();
        s.update(1 / 60, focus);
        const t1 = clock();
        updates.push(t1 - t0);
        // what the update spent on the GPU-bound steps (texture uploads, handing shaders to the driver) is taken out: those cost
        // very different amounts on software GL, where uploading a canvas rasterises it, and on a real GPU (that is what --frames measures)
        const pp = s.stats().prep;
        const gpu = pp.uploadMs + pp.compileSyncMs;
        cpuUpdates.push(Math.max(0, t1 - t0 - (gpu - gpuSoFar)));
        gpuSoFar = gpu;
        if (opts?.frames) {
          frame();
          frames.push(clock() - t0);
        }
        if (s.loader.loadedIds().length === 4 && s.loader.buildingId() === null) break;
        await sleep();
      }
      const stats = s.loader.stats();
      const prep = s.stats().prep;
      const log = s.host.districtLog(); // read before `s.reset()` below clears it
      const loaded = s.loader.loadedIds().length;
      // the first frame that draws the finished field (vertex buffers go up here: three.js cannot do it earlier)
      const f0 = clock();
      frame();
      const firstDrawMs = clock() - f0;
      const row = {
        label,
        ticks: ticks + 1,
        loaded,
        worstUpdateMs: +Math.max(0, ...updates).toFixed(2),
        p95UpdateMs: +pct(updates, 0.95).toFixed(2),
        worstBuildUpdateMs: +Math.max(0, ...cpuUpdates).toFixed(2),
        longestStepMs: +stats.longestStepMs.toFixed(2),
        buildMs: +stats.buildMs.toFixed(1),
        waits: stats.waits,
        steps: stats.steps,
        firstDrawMs: +firstDrawMs.toFixed(1),
        prep: {
          ...prep,
          buildMs: +prep.buildMs.toFixed(1),
          longestBuildStepMs: +prep.longestBuildStepMs.toFixed(2),
          finishMs: +prep.finishMs.toFixed(1),
          longestFinishMs: +prep.longestFinishMs.toFixed(2),
          uploadMs: +prep.uploadMs.toFixed(1),
          longestUploadMs: +prep.longestUploadMs.toFixed(2),
          compileSyncMs: +prep.compileSyncMs.toFixed(1),
          longestCompileSyncMs: +prep.longestCompileSyncMs.toFixed(2),
        },
        // one row per district, in milliseconds: what T_load of the loader gate (loader-design.md section 2) is made of; timings, so only described, never compared
        districts: log.map((r) => ({ id: r.id, buildSteps: r.buildSteps, buildMs: +r.buildMs.toFixed(1), longestStepMs: +r.longestStepMs.toFixed(1), longestStep: r.longestStep, textures: r.textures, uploadMs: +r.uploadMs.toFixed(1), compileSyncMs: +r.compileSyncMs.toFixed(1), linkWaitMs: +r.linkWaitMs.toFixed(1), finishMs: +r.finishMs.toFixed(1), totalMs: +r.totalMs.toFixed(1) })),
        failures: stats.failures,
        aborts: stats.aborts,
      };
      if (opts?.frames) {
        row.frames = { n: frames.length, p50: +pct(frames, 0.5).toFixed(1), p99: +pct(frames, 0.99).toFixed(1), max: +Math.max(0, ...frames).toFixed(1), over50: frames.filter((f) => f > 50).length, over100: frames.filter((f) => f > 100).length };
      }
      row.rendererBefore = before;
      row.rendererLoaded = info();
      s.reset(); // everything out again
      row.rendererAfter = info();
      return row;
    };
    // A timing limit is a statement about the code, not about one moment on a shared machine: a garbage collection or another process can
    // stretch one step to 40 ms once. So a sliced run that breaks a limit (or is not 3 times better than the unsliced one) is run again
    // (up to 3 times in all) and only a violation that comes back every time fails; a step that is really too big is too big every time.
    const unsliced = await run('unsliced', { budgetMs: Infinity, stepsPerUpdate: 1e9 });
    const timingOk = (row) =>
      row.prep.longestBuildStepMs <= STEP_LIMIT_MS &&
      row.prep.longestFinishMs <= STEP_LIMIT_MS &&
      row.worstBuildUpdateMs <= BUDGET_MS + Math.max(row.prep.longestBuildStepMs, row.prep.longestFinishMs) + 3 &&
      unsliced.worstBuildUpdateMs >= 3 * row.worstBuildUpdateMs &&
      (!row.frames || (row.frames.max <= 100 && row.frames.p99 <= 50 && unsliced.frames.max >= 2 * row.frames.max));
    let sliced = await run('sliced', { budgetMs: BUDGET_MS, stepsPerUpdate: 64 });
    let attempts = 1;
    while (!timingOk(sliced) && attempts < 3) {
      attempts++;
      sliced = await run('sliced', { budgetMs: BUDGET_MS, stepsPerUpdate: 64 });
    }
    // what the upload drip and the shader compile save: the same sliced build, with the textures left to upload and the shaders to link in the first frame that draws the field
    let noPrep = null;
    if (opts?.frames) {
      s.setPrepare(false);
      try {
        noPrep = await run('sliced, no upload drip or compile', { budgetMs: BUDGET_MS, stepsPerUpdate: 64 });
      } finally {
        s.setPrepare(true);
      }
    }
    s.loader.setBudget({ budgetMs: BUDGET_MS, stepsPerUpdate: 64 });
    report.hitch = { budgetMs: BUDGET_MS, stepLimitMs: STEP_LIMIT_MS, slicedAttempts: attempts, sliced, unsliced, ...(noPrep ? { noPrep } : {}) };
    for (const row of [sliced, unsliced]) {
      expect(row.loaded === 4 && row.failures === 0 && row.aborts === 0, `hitch: the ${row.label} run loaded ${row.loaded} of 4 heavy districts (${row.failures} failures, ${row.aborts} aborts; steps waited: ${row.prep.queueWaits} for the GPU's queue, ${row.prep.shadowWaits} for a depth shader)`);
      expect(row.prep.textures === 32 && row.prep.compiles === 4 && row.prep.districts === 4, `hitch: the ${row.label} run uploaded ${row.prep.textures} textures (want 32) and compiled ${row.prep.compiles} times (want 4)`);
      // the per-district log adds up to the totals: one row per district, each its own, its parts inside its whole
      const d = row.districts;
      expect(d.every((r) => r.longestStep !== '' && r.longestStepMs <= r.buildMs + 0.1), `hitch: the ${row.label} run's log does not name each district's longest step`);
      const sum = (k) => d.reduce((a, r) => a + r[k], 0);
      expect(d.length === 4 && new Set(d.map((r) => r.id)).size === 4 && sum('textures') === row.prep.textures && sum('buildSteps') === row.prep.buildSteps && Math.abs(sum('buildMs') - row.prep.buildMs) <= 0.5 && d.every((r) => r.totalMs + 0.5 >= r.buildMs + r.uploadMs + r.compileSyncMs + r.finishMs), `hitch: the ${row.label} run's per-district log does not add up: ${JSON.stringify(d)} against ${JSON.stringify(row.prep)}`);
      expect(row.prep.timeouts === 0 && row.prep.failures === 0, `hitch: the ${row.label} run had ${row.prep.timeouts} shader link timeouts and ${row.prep.failures} compile failures`);
      expect(row.rendererAfter.geometries === row.rendererBefore.geometries && row.rendererAfter.textures === row.rendererBefore.textures, `hitch: the ${row.label} run did not give the renderer back its geometries and textures: ${JSON.stringify(row.rendererBefore)} -> ${JSON.stringify(row.rendererAfter)}`);
    }
    // What the district's author controls: the build steps (and `finish`). Uploads and shader links are the GPU's, measured whole in --frames.
    expect(sliced.prep.longestBuildStepMs <= STEP_LIMIT_MS, `hitch: one build step took ${sliced.prep.longestBuildStepMs} ms (limit ${STEP_LIMIT_MS}): a step is atomic, so it must be small`);
    expect(sliced.prep.longestFinishMs <= STEP_LIMIT_MS, `hitch: putting a district into the world took ${sliced.prep.longestFinishMs} ms (limit ${STEP_LIMIT_MS})`);
    expect(sliced.worstBuildUpdateMs <= BUDGET_MS + Math.max(sliced.prep.longestBuildStepMs, sliced.prep.longestFinishMs) + 3, `hitch: the worst sliced update spent ${sliced.worstBuildUpdateMs} ms building (not counting uploads and shader links), more than the ${BUDGET_MS} ms budget plus the longest step (${sliced.prep.longestBuildStepMs} ms)`);
    expect(unsliced.worstBuildUpdateMs >= 3 * sliced.worstBuildUpdateMs, `hitch: the gate cannot fail: the unsliced run's worst update (${unsliced.worstBuildUpdateMs} ms of building) is not 3 times the sliced one's (${sliced.worstBuildUpdateMs} ms)`);
    if (opts?.frames) {
      const grew = sliced.rendererLoaded.programs - sliced.rendererBefore.programs;
      const why = grew > 20 ? ` (the renderer built ${grew} more shader programs: a light entered the scene and every shader was rewritten for it; run without --no-lightpool)` : '';
      expect(sliced.frames.max <= 100 && sliced.frames.p99 <= 50, `hitch: frames while the heavy field loaded: max ${sliced.frames.max} ms (limit 100), p99 ${sliced.frames.p99} ms (limit 50)${why}`);
      expect(unsliced.frames.max >= 2 * sliced.frames.max, `hitch: the frame gate cannot fail: the unsliced run's worst frame (${unsliced.frames.max} ms) is not twice the sliced one's (${sliced.frames.max} ms)`);
    }
  }

  mark('10');
  // ---- 10. the meta layer (streaming PR 4) ------------------------------------------------------------------------------------
  {
    const DEFAULT_ZONE = 'Las Vegas Boulevard';
    // always-on meta: the test tiles carry a zone, a shape and a stop; none of them is built (the focus is at the origin), the name is there
    await settle(0, 0, () => loaded() === 0 && s.loader.buildingId() === null);
    const t0d = s.registry.get(ids[0]);
    const tcx = (t0d.bounds.minX + t0d.bounds.maxX) / 2;
    const tcz = (t0d.bounds.minZ + t0d.bounds.maxZ) / 2;
    expect(s.loader.state(ids[0]) !== 'loaded', 'meta check: the first test tile is still built');
    expect(world.getZoneName(tcx, tcz) === `Test field ${ids[0]}`, `meta: the zone of an unbuilt tile is ${JSON.stringify(world.getZoneName(tcx, tcz))}, not its name`);
    expect(world.getZoneName(9e6, 9e6) === DEFAULT_ZONE, 'meta: a place with no zone anywhere does not have the default name');
    expect(s.meta.stopsNear(tcx, tcz, 5).length === 1 && s.meta.featuresWithin(t0d.bounds).length === 1, 'meta: the unbuilt tile has no stop or no map shape');
    report.alwaysOn = { zone: world.getZoneName(tcx, tcz), heroes: s.meta.stats().heroes };

    // range-loaded meta: a field of 24 x 24 generated tiles with rows and a fetcher that needs no network
    const field = await s.registerMetaField();
    const ring = () => s.meta.stats();
    const stepTo = async (x, z, n = 400) => {
      focus.set(x, 1, z);
      for (let i = 0; i < n; i++) {
        s.update(1 / 60, focus);
        await sleep();
        const m = ring();
        if (m.loading === 0 && m.loads + m.failures >= m.wanted) return i + 1;
      }
      return -1;
    };
    expect(s.meta.rows && s.meta.rows.count === 576, 'meta: the field did not give 576 rows');
    expect(s.meta.stats().fine === 0, 'meta: fine meta was loaded before anyone was near it');
    const tile = 402.336;
    const a = { x: field.centre.x + 5, z: field.centre.z + 5 };
    const updatesA = await stepTo(a.x, a.z);
    const m1 = ring();
    expect(updatesA > 0 && m1.fine > 0 && m1.fine === m1.wanted && m1.failures === 0, `meta: the ring around the player did not load (${JSON.stringify(m1)})`);
    expect(m1.wanted > 40 && m1.wanted < 140, `meta: a ring of ${m1.wanted} tiles for a mile and a half`);
    expect(world.getZoneName(a.x, a.z).startsWith('Meta tile 0/'), `meta: the zone under the player is ${JSON.stringify(world.getZoneName(a.x, a.z))}`);
    expect(s.meta.stopsNear(a.x, a.z, tile).length >= 1, 'meta: no stop near the player');
    const far = { x: field.centre.x + 8 * tile, z: field.centre.z + 8 * tile };
    expect(world.getZoneName(far.x, far.z) === DEFAULT_ZONE, 'meta: a tile 8 tiles away has fine meta already');
    // a thousand frames inside one tile ask for nothing and cost next to nothing
    const recomputes = m1.recomputes;
    const requests = m1.requests;
    const c0 = clock();
    for (let i = 0; i < 1000; i++) {
      focus.set(a.x + (i % 100) * 0.1, 1, a.z + (i % 70) * 0.1);
      s.update(1 / 60, focus);
    }
    const perUpdateMicros = ((clock() - c0) / 1000) * 1000;
    expect(ring().recomputes === recomputes && ring().requests === requests, 'meta: staying inside one tile recomputed the ring or fetched again');
    // one tile east: a new ring, and only the new tiles are fetched
    focus.set(a.x + tile, 1, a.z);
    await stepTo(a.x + tile, a.z);
    const m2 = ring();
    expect(m2.recomputes === recomputes + 1, `meta: one tile east made ${m2.recomputes - recomputes} recomputes`);
    expect(m2.requests - requests < m1.wanted / 2, `meta: one tile east fetched ${m2.requests - requests} tiles again (a ring is ${m1.wanted})`);
    // a jump: ensureLoaded answers when the place it lands on is in
    const dest = { x: field.centre.x - 9 * tile, z: field.centre.z - 9 * tile };
    expect(s.meta.needs(dest.x, dest.z, 300) >= 1, 'meta: the jump target was in already');
    const rep = await s.ensureLoaded(dest.x, dest.z, 300);
    expect(rep.wanted >= 1 && rep.loaded === rep.wanted && rep.failed === 0, `meta: ensureLoaded answered ${JSON.stringify(rep)}`);
    expect(world.getZoneName(dest.x, dest.z).startsWith('Meta tile 0/'), 'meta: the zone at the jump target is not known after ensureLoaded');
    const again = await s.ensureLoaded(dest.x, dest.z, 300);
    expect(again.loaded === again.wanted, 'meta: a second ensureLoaded did not answer at once');
    report.meta = { ring: m1.wanted, fineAfterJump: ring().fine, requests: ring().requests, recomputes: ring().recomputes, perUpdateMicros: +perUpdateMicros.toFixed(1), rowsBytes: s.meta.rows.byteLength };
    expect(perUpdateMicros < 500, `meta: an update inside one tile costs ${perUpdateMicros.toFixed(1)} microseconds`);

    // the map layer (the phone map's source beyond the Strip): hero meta always, the pyramid's tiles by view and level
    const layer = s.mapLayer;
    const mview = (cx, cz, wPx, hPx, mpp) => ({ minX: cx - (wPx / 2) * mpp, maxX: cx + (wPx / 2) * mpp, minZ: cz - (hPx / 2) * mpp, maxZ: cz + (hPx / 2) * mpp, mpp });
    expect(!layer.idle(), 'map: the layer is idle although the field has tile data');
    const lb = layer.bounds();
    // (the heavy field's hero districts are still registered, so the layer also reaches them: it has to hold the whole 24 x 24 field)
    expect(!!lb && lb.minX <= -22000 && lb.minZ <= -22000 && lb.maxX >= -22000 + 24 * tile - 1 && lb.maxZ >= -22000 + 24 * tile - 1, `map: the layer reaches ${JSON.stringify(lb)}, not the 24 x 24 tiles of the field`);
    const close = mview(field.centre.x + 60, field.centre.z + 60, 400, 300, 1);
    expect(layer.features(close).length === 0 && s.pyramid.query(close).level === 0, 'map: shapes before their tiles arrived, or the zoom did not read level 0');
    for (let i = 0; i < 200 && s.pyramid.stats().loading + s.pyramid.stats().queued > 0 || i === 0; i++) {
      layer.features(close);
      await sleep();
    }
    const closeShapes = layer.features(close);
    expect(closeShapes.length >= 3 && closeShapes.some((f) => f.kind === 'building') && closeShapes.some((f) => f.kind === 'road') && closeShapes.some((f) => f.kind === 'park'), `map: the close view has ${closeShapes.length} shapes (needs road, building and park)`);
    expect(layer.markers(close).length >= 1, 'map: no marker in the close view');
    const fetchesClose = s.pyramid.stats().requests;
    layer.features(close);
    expect(s.pyramid.stats().requests === fetchesClose, 'map: a second look at the same view asked for tiles again');
    expect(layer.features(close) === closeShapes, 'map: the same view gave a new array although nothing changed');
    const wide = mview(field.centre.x, field.centre.z, 400, 300, 60);
    expect(s.pyramid.query(wide).level === 2, `map: a view at 60 metres a pixel reads level ${s.pyramid.query(wide).level}, not 2`);
    for (let i = 0; i < 200 && s.pyramid.stats().loading + s.pyramid.stats().queued > 0 || i === 0; i++) {
      layer.features(wide);
      await sleep();
    }
    const wideShapes = layer.features(wide);
    expect(wideShapes.length > 100 && wideShapes.every((f) => f.kind !== 'building'), `map: the wide view has ${wideShapes.length} shapes, buildings among them: ${wideShapes.some((f) => f.kind === 'building')}`);
    expect(wideShapes.length < 576 * 3, 'map: the wide view kept every shape of every tile');
    report.map = { closeShapes: closeShapes.length, wideShapes: wideShapes.length, pyramid: s.pyramid.stats() };

    // it gives everything back: no rows, no fetcher, nothing loaded, and the update is idle again
    s.setTileData(null);
    s.meta.reset();
    const hb = s.meta.heroBounds();
    expect(layer.features(close).length === 0 && JSON.stringify(layer.bounds()) === JSON.stringify(hb) && layer.idle() === (hb === null), 'map: after the tile data was taken away the layer holds more than the hero districts that are still registered');
    expect(s.pyramid.stats().tiles === 0 && s.pyramid.stats().loading === 0, 'map: pyramid tiles are left after the tile data was taken away');
    expect(ring().fine === 0 && ring().loading === 0, 'meta: fine meta or a fetch is left after the reset');
    expect(world.getZoneName(a.x, a.z) === DEFAULT_ZONE, 'meta: a zone name is left after the reset');
    expect(world.getZoneName(tcx, tcz) === `Test field ${ids[0]}`, 'meta: the always-on meta went with the reset');
  }

  mark('11');
  // ---- 11. the tile layer (streaming PR 5a-3) ---------------------------------------------------------------------------------
  // A block of made-up generated tiles far out in the desert (20 x 20 tiles of 402 m), a blob fetcher that answers from memory. Proves, on the real
  // loader, host and renderer: the layer does not exist until tile data with a blob is set; the tiles around the player are the ones the class's budget
  // says (dense near, light farther), one mesh each on ONE shared material, local geometry under the tile's frame, no collider or map shape; the atlas is
  // uploaded once for the whole valley; a jump drops the far tiles and builds the near ones; a failed fetch is retried; a governor stepping down turns
  // dense tiles into light ones; and taking the data away gives the renderer, the scene and the world's lists back (the kit's atlas stays, and is reused).
  {
    const MILE = 1609.344;
    const isTileId = (id) => /^\d+\/\d+\/\d+$/.test(id);
    const loadedTiles = () => s.loader.loadedIds().filter(isTileId);
    const tileMeshes = () => {
      const out = [];
      g.scene.traverse((o) => {
        if (o.isMesh && typeof o.name === 'string' && o.name.startsWith('tile:')) out.push(o);
      });
      return out;
    };
    const drawAt = (x, z) => {
      g.camera.position.set(x, 140, z + 380);
      g.camera.lookAt(x, 10, z - 250);
      g.camera.updateMatrixWorld(true);
      frame();
    };
    // the game draws through a composer, several passes a frame: the renderer's counters reset at every pass unless told not to, so a whole frame is counted by hand
    const callsOfAFrame = (x, z) => {
      r.info.autoReset = false;
      try {
        r.info.reset();
        drawAt(x, z);
        return { calls: r.info.render.calls, triangles: r.info.render.triangles };
      } finally {
        r.info.autoReset = true;
      }
    };
    expect(s.tiles() === null && s.stats().tiles === null, 'tiles: a layer exists although no tile data with a blob was ever set');
    expect(tileMeshes().length === 0 && loadedTiles().length === 0, 'tiles: tile meshes before the field');
    const worstKeep = worstUpdateMs;
    worstUpdateMs = 0;
    const spot = { x: 30000 + 4000, z: -30000 + 4000 };
    drawAt(spot.x, spot.z); // whatever the world uploads for this view is not the tiles' doing
    const baseFrame = callsOfAFrame(spot.x, spot.z);
    const base = { ...info(), lists: lists(), calls: baseFrame.calls, triangles: baseFrame.triangles };

    const QUICK = { warmupFrames: 0, span: 10, severeFrames: 5, upFrames: 10, holdFrames: 0 };
    const field = await s.registerTileField({ tiles: { cls: 'mid', governor: QUICK, source: { retryAfterUpdates: 20 } } });
    for (let i = 0; i < 2000 && !s.tiles(); i++) await sleep();
    const layer = s.tiles();
    expect(!!layer && layer.cls === 'mid', `tiles: the layer did not start in the class asked for (${layer && layer.cls})`);
    const T = field.tileM;
    const dist = (x, z, f) => {
      const dx = Math.max(field.origin.x + x * T - f.x, 0, f.x - (field.origin.x + (x + 1) * T));
      const dz = Math.max(field.origin.z + z * T - f.z, 0, f.z - (field.origin.z + (z + 1) * T));
      return Math.hypot(dx, dz);
    };
    /** The tiles a focus wants under the layer's current budget: id -> density, worked out here from distances alone. */
    const oracle = (f, margin = 0) => {
      const b = layer.source.budget;
      const want = new Map();
      for (let z = 0; z < field.side; z++) {
        for (let x = 0; x < field.side; x++) {
          const d = dist(x, z, f);
          if (d <= b.denseRadiusM + margin) want.set(`0/${x}/${z}`, 'dense');
          else if (d <= b.lightRadiusM + margin) want.set(`0/${x}/${z}`, 'light');
        }
      }
      return want;
    };
    // Tiles that were wanted before a move stay while they are inside the radius plus this margin (tileSource.ts, 0.15 mile): the registered set is then
    // somewhere between the strict set and the strict set grown by the margin.
    const HYSTERESIS_M = 0.15 * MILE + 1;
    const settled = () => {
      const st = layer.stats();
      return st.wanted > 0 && st.registered === st.wanted && st.inFlight === 0 && loadedTiles().length === st.registered && s.loader.buildingId() === null;
    };
    const sameAsOracle = (f, label, afterMove = false) => {
      const want = oracle(f);
      const have = new Map(layer.source.ids().map((id) => [id, layer.source.densityOf(id)]));
      let wrong;
      if (!afterMove) {
        wrong = [...want].filter(([id, d]) => have.get(id) !== d).length + [...have.keys()].filter((id) => !want.has(id)).length;
      } else {
        const outer = oracle(f, HYSTERESIS_M);
        wrong = [...want].filter(([id, d]) => !have.has(id) || (d === 'dense' && have.get(id) !== 'dense')).length;
        wrong += [...have].filter(([id, d]) => !outer.has(id) || (d === 'dense' && outer.get(id) !== 'dense')).length;
      }
      expect(wrong === 0, `tiles (${label}): ${wrong} tiles differ from the ones the budget wants (${want.size} wanted, ${have.size} registered)`);
      return want;
    };
    // after a move, a tile that stayed only for the margin is not built (the loader builds within the light radius and keeps what it has built): what must be
    // loaded is everything inside the radius
    const settledAfterMove = (f) => layer.stats().inFlight === 0 && s.loader.buildingId() === null && [...oracle(f).keys()].every((id) => s.loader.state(id) === 'loaded');

    // 1. stand in the field: the tiles around the player stream in
    const here = { x: field.centre.x + 100, z: field.centre.z + 150 };
    const ticks1 = await settle(here.x, here.z, settled, 6000);
    expect(ticks1 > 0, `tiles: the field around the player did not finish loading (${JSON.stringify(layer.stats())})`);
    const want1 = sameAsOracle(here, 'at the middle');
    const dense1 = [...want1.values()].filter((d) => d === 'dense').length;
    expect(dense1 >= 20 && dense1 <= 70 && want1.size - dense1 >= 40, `tiles: ${dense1} dense and ${want1.size - dense1} light tiles around the player at mid`);
    expect(layer.stats().residentDTE <= layer.source.budget.maxResidentDTE, `tiles: ${layer.stats().residentDTE} dense-tile equivalents over the cap`);
    const meshes = tileMeshes();
    expect(meshes.length === loadedTiles().length && meshes.length === want1.size, `tiles: ${meshes.length} tile meshes for ${loadedTiles().length} loaded tiles`);
    expect(new Set(meshes.map((m) => m.material)).size === 1, 'tiles: the tiles do not share one material');
    let badPlace = 0;
    for (const m of meshes) {
      const id = m.name.slice(5);
      const d = s.registry.get(id);
      m.updateWorldMatrix(true, false);
      const w = m.getWorldPosition(m.position.clone());
      if (Math.abs(w.x - d.frame.x) > 0.01 || Math.abs(w.z - d.frame.z) > 0.01) badPlace++;
      const sp = m.geometry.boundingSphere;
      if (!sp || Math.hypot(sp.center.x, sp.center.z) > T / 2 + 1) badPlace++;
    }
    expect(badPlace === 0, `tiles: ${badPlace} tiles are not at their frame or their geometry is not local to it`);
    const l1 = lists();
    expect(l1.colliders === base.lists.colliders && l1.mapFeatures === base.lists.mapFeatures && l1.waterZones === base.lists.waterZones, 'tiles: tiles added colliders, map shapes or water');
    drawAt(here.x, here.z);
    const frame1 = callsOfAFrame(here.x, here.z);
    const calls1 = frame1.calls - base.calls;
    const info1 = info();
    expect(info1.textures - base.textures === 1, `tiles: ${info1.textures - base.textures} textures for ${meshes.length} tiles (the one atlas is shared)`);
    expect(calls1 >= 1 && calls1 <= meshes.length, `tiles: ${calls1} draw calls for ${meshes.length} tile meshes`);
    expect(info1.programs - base.programs <= 3, `tiles: ${info1.programs - base.programs} new shader programs for the tile material`);
    // a stationary player costs next to nothing
    const rec = layer.stats().recomputes;
    const c0 = clock();
    for (let i = 0; i < 1000; i++) {
      focus.set(here.x + (i % 50) * 0.1, 1, here.z + (i % 30) * 0.1);
      s.update(1 / 60, focus);
    }
    const perUpdateMicros = ((clock() - c0) / 1000) * 1000;
    expect(layer.stats().recomputes === rec, 'tiles: staying inside one cell recomputed the wanted set');
    expect(perUpdateMicros < 500, `tiles: an update inside one cell costs ${perUpdateMicros.toFixed(1)} microseconds`);
    expect(layer.cls === 'mid' && layer.stats().classChanges === 0, 'tiles: 60 fps frames stepped the class');
    report.tiles = { dense: dense1, light: want1.size - dense1, ticksToLoad: ticks1, residentDTE: +layer.stats().residentDTE.toFixed(1), drawCalls: calls1, triangles: frame1.triangles - base.triangles, newTextures: info1.textures - base.textures, newPrograms: info1.programs - base.programs, perUpdateMicros: +perUpdateMicros.toFixed(1), fetches: field.blobs() };

    // 2. a jump of two miles, with one tile that refuses its first fetch: the far tiles go, the near ones come, the refused one is retried
    const there = { x: here.x + 2 * MILE, z: here.z - 0.5 * MILE };
    const refused = [...oracle(there)].filter(([id, d]) => d === 'dense' && !want1.has(id)).map(([id]) => id)[0];
    expect(!!refused, 'tiles: no tile to refuse');
    field.failNext(refused);
    const removes0 = layer.stats().removes;
    // The far tiles leave at the loader's unloadsPerUpdate (one an update), so after a jump that unregistered over a hundred tiles the near ones can all
    // be built while some far ones are still loaded: how many updates the near ones take depends on how fast the machine builds (software GL is slow, a real
    // GPU fast: on one the check failed with 41 of 121 far tiles not yet gone). The jump is settled when the near tiles are built, the refused one is
    // retried AND every loaded tile is one the source still registers: the far tiles must go, and they may take their updates.
    const orphans = () => {
      const registered = new Set(layer.source.ids());
      return loadedTiles().filter((id) => !registered.has(id));
    };
    const ticks2 = await settle(there.x, there.z, () => settledAfterMove(there) && layer.stats().failures >= 1 && orphans().length === 0, 6000);
    expect(ticks2 > 0, `tiles: the field after the jump did not finish loading, or its far tiles did not leave (${orphans().length} still built but no longer registered; ${JSON.stringify(layer.stats())})`);
    sameAsOracle(there, 'after the jump', true);
    expect(field.failed() === 1 && layer.stats().failures === 1 && s.loader.state(refused) === 'loaded', `tiles: the refused tile ${refused} was not retried (${field.failed()} refused, state ${s.loader.state(refused)})`);
    expect(layer.stats().removes > removes0 && tileMeshes().length === loadedTiles().length, `tiles: the far tiles did not go after the jump (${layer.stats().removes - removes0} removed, ${tileMeshes().length} meshes)`);
    expect(loadedTiles().every((id) => layer.source.ids().includes(id)), 'tiles: a tile is built that the source no longer registers');

    // 3. the governor: slow frames (50 ms; the governor looks every tenth frame, so thirty are sure to be looked at) step the class down, and dense tiles become light ones
    const swaps0 = layer.stats().swaps;
    for (let i = 0; i < 30; i++) s.update(0.05, focus.set(there.x, 1, there.z));
    expect(layer.cls === 'low' && layer.stats().classChanges === 1 && layer.stats().ceiling === 'low', `tiles: thirty slow frames left the class at ${layer.cls} (${JSON.stringify(layer.stats().classes)})`);
    const ticks3 = await settle(there.x, there.z, settled, 6000);
    expect(ticks3 > 0, `tiles: the field did not settle after the class stepped down (${JSON.stringify(layer.stats())})`);
    const want3 = sameAsOracle(there, 'after the step down');
    expect([...want3.values()].filter((d) => d === 'dense').length < dense1, 'tiles: low has as many dense tiles as mid');
    expect(layer.stats().swaps > swaps0, 'tiles: no dense tile was swapped for a light one');
    expect(tileMeshes().length === loadedTiles().length && tileMeshes().length === want3.size, `tiles: ${tileMeshes().length} meshes for ${want3.size} wanted tiles after the swap`);
    report.tiles.afterStepDown = { cls: layer.cls, swaps: layer.stats().swaps - swaps0, tiles: want3.size };
    report.tiles.worstUpdateMs = +worstUpdateMs.toFixed(1);
    expect(worstUpdateMs < 100, `tiles: an update took ${worstUpdateMs.toFixed(1)} ms while tiles streamed in`);

    // 4. the data goes away: everything is given back, and a second visit reuses the kit's atlas
    const giveBack = async (label) => {
      s.setTileData(null);
      expect(s.tiles() === null && s.stats().tiles === null, `tiles (${label}): the layer is still there after the tile data was taken away`);
      const t = await settle(0, 0, () => loadedTiles().length === 0 && s.loader.buildingId() === null, 4000);
      expect(t > 0 && tileMeshes().length === 0, `tiles (${label}): ${loadedTiles().length} tiles or ${tileMeshes().length} meshes are left`);
      drawAt(30000 + 4000, -30000 + 4000);
      const back = { ...info(), lists: lists() };
      expect(eq(back.lists, base.lists), `tiles (${label}): the scene or the world's lists did not come back: ${JSON.stringify(back.lists)} against ${JSON.stringify(base.lists)}`);
      expect(back.geometries === base.geometries, `tiles (${label}): ${back.geometries - base.geometries} geometries are left in the renderer`);
      expect(back.textures - base.textures <= 1, `tiles (${label}): ${back.textures - base.textures} textures are left (only the kit's atlas may stay)`);
      return back;
    };
    const back1 = await giveBack('first visit');
    const field2 = await s.registerTileField({ tiles: { cls: 'low', governor: false } });
    for (let i = 0; i < 2000 && !s.tiles(); i++) await sleep();
    expect(!!s.tiles() && s.tiles().cls === 'low', 'tiles: the second visit did not start');
    const ticks4 = await settle(field2.centre.x, field2.centre.z, () => {
      const st = s.tiles().stats();
      return st.wanted > 0 && st.registered === st.wanted && st.inFlight === 0 && loadedTiles().length === st.registered && s.loader.buildingId() === null;
    }, 6000);
    expect(ticks4 > 0 && tileMeshes().length > 10, 'tiles: the second visit did not load');
    drawAt(field2.centre.x, field2.centre.z);
    const back2 = await giveBack('second visit');
    expect(back2.textures === back1.textures && back2.geometries === back1.geometries, `tiles: the second visit left ${back2.textures - back1.textures} more textures and ${back2.geometries - back1.geometries} more geometries`);
    report.tiles.afterGiveBack = { geometries: back2.geometries - base.geometries, textures: back2.textures - base.textures, programs: back2.programs - base.programs };
    worstUpdateMs = Math.max(worstUpdateMs, worstKeep);
  }

  mark('12');
  // ---- 12. jumps (streaming PR 5b) --------------------------------------------------------------------------------------------------
  // `ensureLoaded(x, z)` with tile data set: the place is one more focus point until the tiles around it are built, so a player far from every tile
  // still gets the tiles of the place they are about to be at. Proves, on the real loader and host: without tile data it answers at once and adds nothing;
  // with it, the answer comes only when the tiles within the radius are in the registry AND built, and they are the tiles near the place (not near the
  // player); the point is let go when it answers (a player who stays away has nothing wanted at the next update) and a player who arrives at the place in
  // the same frame keeps every one of those tiles (nothing is dropped and built again); a second ask for a place whose tiles are held is answered by the
  // next update; a place with no tiles is answered by the next update; and taking the tile data away answers a jump that is waiting.
  {
    const isTileId = (id) => /^\d+\/\d+\/\d+$/.test(id);
    const loadedTiles = () => s.loader.loadedIds().filter(isTileId);
    const registered0 = s.registry.size; // the test field's districts have tile-like ids too: count them out
    expect(s.hasTileData() === false, 'jumps: hasTileData before any tile data');
    let answeredEarly = false;
    s.ensureLoaded(1000, 1000, 800).then(() => (answeredEarly = true));
    await sleep();
    await sleep();
    expect(answeredEarly, 'jumps: ensureLoaded without tile data did not answer at once');

    const field = await s.registerTileField({ tiles: { cls: 'mid', governor: false } });
    for (let i = 0; i < 2000 && !s.tiles(); i++) await sleep();
    const layer = s.tiles();
    expect(!!layer && s.hasTileData() === true, 'jumps: the layer did not start, or hasTileData is false with tile data set');
    const player = { x: field.origin.x - 6000, z: field.centre.z }; // 6 km west of the field: farther than any class's light radius from every tile
    const place = { x: field.centre.x + 300, z: field.centre.z - 200 };
    const dist = (id, f) => {
      const [, x, z] = id.split('/').map(Number);
      const dx = Math.max(field.origin.x + x * field.tileM - f.x, 0, f.x - (field.origin.x + (x + 1) * field.tileM));
      const dz = Math.max(field.origin.z + z * field.tileM - f.z, 0, f.z - (field.origin.z + (z + 1) * field.tileM));
      return Math.hypot(dx, dz);
    };
    // the player alone wants nothing
    await settle(player.x, player.z, () => false, 5);
    expect(layer.stats().wanted === 0 && loadedTiles().length === 0, `jumps: tiles are wanted near a player who is 6 km from the field (${JSON.stringify(layer.stats())})`);

    /**
     * Asks for the place and updates (the player at `at`) until it answers; what the tiles near the place were at the moment of the answer is kept. With
     * `arrive` the player is at the place from the very next update, as the game would have it (the answer is a promise: the code that moves the player runs
     * before the next frame).
     */
    const jump = async (at, arrive = false) => {
      let snap = null;
      const t0 = clock();
      s.ensureLoaded(place.x, place.z, 800).then(() => {
        snap = layer.source.near(place.x, place.z, 800).map((t) => ({ ...t, loader: s.loader.state(t.id) }));
      });
      await sleep();
      expect(snap === null, 'jumps: ensureLoaded answered before any update ran');
      let ticks = 0;
      let where = at;
      for (let i = 0; i < 6000 && ticks === 0; i++) {
        const u0 = clock();
        s.update(1 / 60, focus.set(where.x, 1, where.z));
        worstUpdateMs = Math.max(worstUpdateMs, clock() - u0);
        totalUpdates++;
        await sleep();
        if (snap !== null) {
          ticks = i + 1;
          if (arrive) where = place;
        }
      }
      return { ticks, snap, ms: +(clock() - t0).toFixed(0) };
    };

    // 1. a jump while the player stays 6 km away
    const j1 = await jump(player);
    expect(j1.ticks > 0 && j1.snap !== null, `jumps: the jump never answered (${JSON.stringify(layer.stats())})`);
    const near1 = j1.snap || [];
    expect(near1.length >= 4, `jumps: ${near1.length} tiles within 800 m of the place`);
    expect(near1.every((t) => t.state === 'registered' && t.loader === 'loaded'), `jumps: it answered with tiles near the place not built: ${JSON.stringify(near1.filter((t) => t.state !== 'registered' || t.loader !== 'loaded').slice(0, 3))}`);
    const b = layer.source.budget;
    expect(loadedTiles().every((id) => dist(id, place) <= b.lightRadiusM), 'jumps: a tile was built that is not near the place');
    // the point is let go: the next update with the player still away wants nothing
    s.update(1 / 60, focus.set(player.x, 1, player.z));
    expect(layer.stats().wanted === 0 && layer.source.near(place.x, place.z, 1e6).length === 0, `jumps: the place is still wanted after the answer (${layer.stats().wanted} tiles)`);
    const gone1 = await settle(player.x, player.z, () => loadedTiles().length === 0 && s.loader.buildingId() === null, 6000);
    expect(gone1 > 0, `jumps: the tiles of a finished jump are still built (${loadedTiles().length})`);
    report.jumps = { ticksToAnswer: j1.ticks, tilesNear800m: near1.length, ms: j1.ms };

    // 2. the same jump, and the player arrives before the next update after the answer: not one tile is dropped
    const j2 = await jump(player, true);
    expect(j2.ticks > 0 && j2.snap !== null && j2.snap.every((t) => t.state === 'registered' && t.loader === 'loaded'), 'jumps: the second jump did not answer with its tiles built');
    const removes = layer.stats().removes;
    const held = (j2.snap || []).map((t) => t.id);
    await settle(place.x, place.z, () => false, 10);
    expect(layer.stats().removes === removes, `jumps: ${layer.stats().removes - removes} tiles were dropped when the player arrived`);
    expect(held.every((id) => s.loader.state(id) === 'loaded'), 'jumps: a tile the jump built was not kept when the player arrived');

    // 3. asked again with the player at the place: answered by the next update
    let again = false;
    s.ensureLoaded(place.x, place.z, 800).then(() => (again = true));
    await settle(place.x, place.z, () => again, 3);
    expect(again, 'jumps: a second ask for a place whose tiles are held was not answered by the next update');

    // 4. a place with no tiles near it is answered by the next update
    let empty = false;
    s.ensureLoaded(place.x - 50000, place.z, 800).then(() => (empty = true));
    await settle(place.x, place.z, () => empty, 3);
    expect(empty, 'jumps: a place with no tiles near it was not answered by the next update');

    // 5. tile data taken away while a jump waits: it is answered without another update, and nothing of the tiles is left
    let gone = false;
    s.ensureLoaded(place.x + 3000, place.z, 800).then(() => (gone = true));
    s.setTileData(null);
    await sleep();
    await sleep();
    expect(gone && s.hasTileData() === false, 'jumps: a jump that was waiting when the tile data was taken away was not answered');
    await settle(place.x, place.z, () => loadedTiles().length === 0 && s.loader.buildingId() === null, 2000);
    expect(s.tiles() === null && loadedTiles().length === 0 && s.registry.size === registered0, `jumps: tiles are left after the data was taken away (${loadedTiles().length} built, ${s.registry.size - registered0} registered)`);
  }

  g.camera.position.copy(camKeep.p);
  g.camera.quaternion.copy(camKeep.q);
  g.camera.updateMatrixWorld(true);
  report.sectionStartsAtSeconds = marks;
  report.probeSeconds = +((Date.now() - startedAt) / 1000).toFixed(1);
  return { problems, report };
}

export async function runStreamingProbe(page, opts = {}) {
  return page.evaluate(streamingPageProbe, opts);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// standalone: node scripts/streaming-probe.mjs [--no-lightpool] [--cycles=20] [--gpu] [--frames] [--cam-strip] [--dist=dist-check]
// (--frames draws a frame after every update while the heavy field loads and gates the whole frame; use it with --gpu: software GL is too slow)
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
    await page.goto(`${base}?map=old${arg('no-lightpool') ? '&lightpool=0' : ''}`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.getElementById('title-loading')?.textContent?.startsWith('Ready'), null, { timeout: 300000, polling: 500 });
    await page.click('#btn-new-game');
    await page.waitForFunction(() => document.getElementById('title-screen')?.hidden === true, null, { timeout: 30000 });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('.intro')?.hidden === true, null, { timeout: 10000 });
    await page.evaluate(() => window.__game.freeze());
    const res = await runStreamingProbe(page, { cycles: Number(arg('cycles') ?? 20), frames: !!arg('frames'), camStrip: !!arg('cam-strip') });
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
