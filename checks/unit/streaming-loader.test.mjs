// The district loader (src/streaming/loader.ts) against a fake host: no three.js, no browser, no clock (time is the update count).
// What it proves: districts are built nearest first, one at a time, a bounded number of generator steps per update; a district is
// wanted inside the load distance of a focus point or of where it is going, and kept until the farther unload distance (so an edge
// does not flap); a resident budget evicts the least recently wanted unwanted district and never one that is wanted; ensureLoaded
// resolves once the districts under a point are in; a build that throws or is left behind is cleaned up and nothing leaks; the work to
// find what is wanted runs only when a focus point changes cell; two runs of the same script do exactly the same calls.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as L from '../../src/streaming/loader.ts';
import * as G from '../../src/streaming/registry.ts';

const STEPS = 3; // a build yields 3 times, so it takes 4 resumptions to finish
const tid = (i) => `0/${i}/0`;
/** Tiles 0..n-1 in a row, each 100 m wide: tile i covers x from 100 i to 100 (i + 1), z from 0 to 100. */
function world({ n = 10, cfg = {}, vertices = 100, actual = vertices, throwAt = {} } = {}) {
  const registry = G.createRegistry();
  const log = [];
  const live = new Set();
  const failOnce = { ...throwAt };
  for (let i = 0; i < n; i++) {
    registry.add({
      id: tid(i),
      bounds: { minX: i * 100, maxX: (i + 1) * 100, minZ: 0, maxZ: 100 },
      estimate: { vertices },
      build: function* (ctx) {
        for (let s = 0; s < STEPS; s++) {
          ctx.steps++;
          if (failOnce[i] === s) {
            delete failOnce[i];
            throw new Error(`tile ${i} broke at step ${s}`);
          }
          yield s;
        }
      },
    });
  }
  const host = {
    open(def) {
      log.push(`open ${def.id}`);
      live.add(def.id);
      return { id: def.id, steps: 0 };
    },
    finish(def, ctx) {
      log.push(`finish ${def.id}`);
      assert.equal(ctx.steps, STEPS);
      return { vertices: actual, geometryMB: 0, canvasMB: 0 };
    },
    abort(def) {
      log.push(`abort ${def.id}`);
      live.delete(def.id);
    },
    unload(def) {
      log.push(`unload ${def.id}`);
      live.delete(def.id);
    },
  };
  const config = { loadM: 150, keepM: 250, lookAheadS: 0, stepsPerUpdate: STEPS + 1, cellM: 50, ...cfg };
  const loader = L.createLoader(registry, host, config);
  return { registry, host, log, live, loader };
}
const at = (x, vx = 0, id = 'cat') => ({ id, x, z: 50, vx, vz: 0 });
const run = (loader, focuses, n = 1) => {
  for (let i = 0; i < n; i++) loader.update(focuses);
};
const ids = (...i) => i.map(tid);

test('nearest first, ties by id, one district per update when a build takes exactly the steps of an update', () => {
  const w = world();
  run(w.loader, [at(450)]);
  assert.deepEqual(w.loader.wantedIds(), ids(4, 3, 5, 2, 6), 'the one under the focus, then 50 m away (3 before 5), then 150 m (2 before 6)');
  assert.deepEqual(w.loader.loadedIds(), ids(4));
  run(w.loader, [at(450)], 4);
  assert.deepEqual(w.log.filter((l) => l.startsWith('open')), ['open 0/4/0', 'open 0/3/0', 'open 0/5/0', 'open 0/2/0', 'open 0/6/0']);
  assert.deepEqual(w.loader.loadedIds(), ids(2, 3, 4, 5, 6));
  assert.equal(w.loader.buildingId(), null);
  assert.equal(w.loader.state(tid(7)), 'unloaded');
  assert.deepEqual(w.loader.resident(), { vertices: 500, geometryMB: 0, canvasMB: 0 });
});

test('a bounded number of generator steps per update, and the build carries on across updates', () => {
  const w = world({ cfg: { stepsPerUpdate: 2 } });
  run(w.loader, [at(450)]);
  assert.equal(w.loader.stats().steps, 2);
  assert.equal(w.loader.buildingId(), tid(4));
  assert.equal(w.loader.state(tid(4)), 'building');
  assert.deepEqual(w.loader.loadedIds(), []);
  run(w.loader, [at(450)]);
  assert.equal(w.loader.state(tid(4)), 'loaded', 'finished on the fourth step');
  assert.equal(w.loader.buildingId(), null, 'the update had no steps left to begin the next one');
  assert.equal(w.loader.stats().steps, 4, 'two steps for each of the two updates');
  run(w.loader, [at(450)]);
  assert.equal(w.loader.buildingId(), tid(3), 'the next update starts the next nearest');
  for (let i = 0; i < 40; i++) {
    const before = w.loader.stats().steps;
    run(w.loader, [at(450)]);
    assert.ok(w.loader.stats().steps - before <= 2, 'never more than 2 steps in an update');
  }
  assert.deepEqual(w.loader.loadedIds(), ids(2, 3, 4, 5, 6));
});

test('hysteresis: wanted inside 150 m, kept to 250 m, gone beyond; standing on the edge does not load and unload', () => {
  const w = world();
  run(w.loader, [at(50)], 6);
  assert.deepEqual(w.loader.loadedIds(), ids(0, 1, 2), 'tile 2 starts at 200 m, 150 m from x = 50');
  run(w.loader, [at(-150)], 4); // tile 0 is 150 m away, tile 1 250 m, tile 2 350 m
  assert.deepEqual(w.loader.loadedIds(), ids(0, 1), 'tile 2 is out of the keep distance, tile 1 is only kept');
  const loads = w.loader.stats().loads;
  run(w.loader, [at(-250)], 4);
  assert.deepEqual(w.loader.loadedIds(), ids(0), 'tile 1 is 350 m away now; tile 0 is 250 m away and kept');
  run(w.loader, [at(-100)], 4);
  assert.equal(w.loader.stats().loads, loads, 'coming back to tile 0 builds nothing again');
  // flap test: tile 2 is wanted at x = 50 (150 m) and just not at x = 49 (151 m)
  const w2 = world();
  run(w2.loader, [at(50)], 6);
  const s = w2.loader.stats();
  for (let i = 0; i < 100; i++) run(w2.loader, [at(i % 2 ? 49 : 50)]);
  assert.equal(w2.loader.stats().loads, s.loads);
  assert.equal(w2.loader.stats().unloads, s.unloads);
  assert.equal(w2.loader.state(tid(2)), 'loaded');
});

test('look-ahead: a district on the path the focus point is travelling is wanted before its edge is near', () => {
  const still = world({ cfg: { lookAheadS: 8 } });
  run(still.loader, [at(50, 0)]);
  assert.deepEqual(still.loader.wantedIds(), ids(0, 1, 2));
  const moving = world({ cfg: { lookAheadS: 8 } });
  run(moving.loader, [at(50, 50)]); // 50 m/s east: 400 m in 8 s, so the path ends at x = 450
  assert.deepEqual(moving.loader.wantedIds().slice().sort(), ids(0, 1, 2, 3, 4, 5, 6), 'everything from the cat to 150 m past where it will be');
  assert.equal(moving.loader.wantedIds()[0], tid(0), 'the one under the cat comes first');
  const back = world({ cfg: { lookAheadS: 8 } });
  run(back.loader, [at(450, -50)]); // heading west
  assert.deepEqual(back.loader.wantedIds().slice().sort(), ids(0, 1, 2, 3, 4, 5, 6));
  // a very fast mover cannot step over a district between two tests along its path
  const fast = world({ n: 40, cfg: { lookAheadS: 8 } });
  run(fast.loader, [at(50, 400)]); // 3,200 m in 8 s
  for (let i = 0; i < 33; i++) assert.ok(fast.loader.wantedIds().includes(tid(i)), `tile ${i} is on the path`);
});

test('a set of focus points: every one of them gets its neighbourhood', () => {
  const w = world({ n: 20 });
  run(w.loader, [at(50, 0, 'a'), at(1650, 0, 'b')], 12);
  assert.deepEqual(w.loader.loadedIds().slice().sort(), ids(0, 1, 2, 14, 15, 16, 17, 18).sort());
  assert.deepEqual(w.loader.wantedIds().slice(0, 2).sort(), ids(0, 16).sort(), 'the two nearest are the ones under the two focus points');
  run(w.loader, [at(50, 0, 'a')], 6); // b leaves
  assert.deepEqual(w.loader.loadedIds(), ids(0, 1, 2));
  run(w.loader, [], 6);
  assert.deepEqual(w.loader.loadedIds(), [], 'with nobody anywhere nothing is kept');
});

test('the budget evicts the least recently wanted unwanted district, never a wanted one, and does not thrash', () => {
  const w = world({ vertices: 100, cfg: { loadM: 50, keepM: 1000, cap: { vertices: 400, geometryMB: 1e9, canvasMB: 1e9 } } });
  run(w.loader, [at(50)], 3); // wanted: 0, 1
  assert.deepEqual(w.loader.loadedIds(), ids(0, 1));
  run(w.loader, [at(250)], 4); // wanted: 1, 2, 3 (tile 0 is no longer wanted: it is the oldest)
  assert.deepEqual(w.loader.loadedIds(), ids(0, 1, 2, 3), 'four fit exactly');
  assert.equal(w.loader.stats().evictions, 0);
  run(w.loader, [at(550)], 8); // a teleport: wanted 4, 5, 6, none loaded
  assert.deepEqual(w.loader.loadedIds(), ids(3, 4, 5, 6));
  assert.deepEqual(w.log.filter((l) => l.startsWith('unload')), ['unload 0/0/0', 'unload 0/1/0', 'unload 0/2/0'], 'oldest first');
  assert.equal(w.loader.stats().evictions, 3);
  assert.deepEqual(w.loader.committed(), { vertices: 400, geometryMB: 0, canvasMB: 0 });

  // more wanted than fits: the rest wait, nothing that is wanted is thrown out to make room, and nothing flaps
  const t = world({ vertices: 100, cfg: { loadM: 50, keepM: 1000, cap: { vertices: 200, geometryMB: 1e9, canvasMB: 1e9 } } });
  run(t.loader, [at(250)], 60);
  assert.equal(t.loader.loadedIds().length, 2);
  assert.equal(t.loader.stats().loads, 2);
  assert.equal(t.loader.stats().unloads, 0);
  assert.ok(t.loader.stats().deferred > 0, 'it says it is waiting');
  assert.equal(t.loader.buildingId(), null);
});

test('the budget counts what the host measured once a district is in, and refuses a district that can never fit', () => {
  // each district is estimated at 100 vertices and really costs 250: the estimates let three in (the third is admitted at 500 + 100 <= 600),
  // then the measured 750 is over the cap, so the fourth and fifth wanted districts wait
  const w = world({ vertices: 100, actual: 250, cfg: { loadM: 150, keepM: 1000, cap: { vertices: 600, geometryMB: 1e9, canvasMB: 1e9 } } });
  run(w.loader, [at(350)], 30); // wanted 2, 3, 4, 5, 6
  assert.equal(w.loader.loadedIds().length, 3);
  assert.deepEqual(w.loader.resident(), { vertices: 750, geometryMB: 0, canvasMB: 0 });
  assert.ok(w.loader.stats().deferred > 0);
  assert.equal(w.loader.stats().unloads, 0, 'wanted districts are never thrown out for the others');
  const big = world({ vertices: 900, cfg: { cap: { vertices: 600, geometryMB: 1e9, canvasMB: 1e9 } } });
  run(big.loader, [at(50)], 5);
  assert.equal(big.loader.state(tid(0)), 'failed');
  assert.match(big.loader.error(tid(0)), /over the resident cap/);
  assert.deepEqual(big.log, [], 'it never opened one');
});

test('ensureLoaded: resolves once the districts under a point are in, from anywhere, and holds them for a while', async () => {
  const w = world({ cfg: { demandHoldTicks: 5 } });
  let done = false;
  const p = w.loader.ensureLoaded(450, 50).then(() => (done = true));
  run(w.loader, [at(5000)], 1);
  assert.equal(done, false, 'one update is not enough for a 4-step build... but it was started');
  assert.equal(w.loader.state(tid(4)) === 'loaded', true, 'it is the only one wanted (the focus is far away), so it was built at once');
  await p;
  assert.equal(done, true);
  assert.deepEqual(w.loader.loadedIds(), ids(4));
  run(w.loader, [at(5000)], 4);
  assert.deepEqual(w.loader.loadedIds(), ids(4), 'held');
  run(w.loader, [at(5000)], 8);
  assert.deepEqual(w.loader.loadedIds(), [], 'the hold ran out, and nobody is near');
  // nothing there: it resolves at once; already loaded: it resolves at once
  await w.loader.ensureLoaded(-5000, -5000);
  run(w.loader, [at(450)], 3);
  assert.equal(w.loader.state(tid(4)), 'loaded');
  await w.loader.ensureLoaded(450, 50);
  // a point on a shared edge asks for the east tile only
  const e = world();
  const q = e.loader.ensureLoaded(500, 50);
  run(e.loader, [at(5000)], 2);
  await q;
  assert.deepEqual(e.loader.loadedIds(), ids(5));
});

test('a build that throws: cleaned up, reported, the others still load, and asking again retries', async () => {
  const w = world({ throwAt: { 4: 1 } });
  const rejected = w.loader.ensureLoaded(450, 50).then(
    () => 'resolved',
    (e) => e.message,
  );
  run(w.loader, [at(450)], 8);
  assert.match(await rejected, /0\/4\/0 failed to build: tile 4 broke at step 1/);
  assert.equal(w.loader.state(tid(4)), 'failed');
  assert.match(w.loader.error(tid(4)), /tile 4 broke/);
  assert.ok(w.log.includes('abort 0/4/0'));
  assert.ok(!w.live.has(tid(4)), 'the half-made district is gone');
  assert.deepEqual(w.loader.loadedIds(), ids(2, 3, 5, 6), 'the neighbours were not held up');
  const failures = w.loader.stats().failures;
  run(w.loader, [at(450)], 30);
  assert.equal(w.loader.stats().failures, failures, 'a failed district is not rebuilt every frame');
  // asking for it again is a retry (the break was once-only)
  const again = w.loader.ensureLoaded(450, 50);
  run(w.loader, [at(450)], 3);
  await again;
  assert.equal(w.loader.state(tid(4)), 'loaded');
  // and walking away and back forgets the failure
  const v = world({ throwAt: { 4: 0 } });
  run(v.loader, [at(450)], 3);
  assert.equal(v.loader.state(tid(4)), 'failed');
  run(v.loader, [at(5000)], 2);
  assert.equal(v.loader.state(tid(4)), 'unloaded');
  run(v.loader, [at(450)], 3);
  assert.equal(v.loader.state(tid(4)), 'loaded');
});

test('a host that throws in open or finish fails the district and nothing else', () => {
  const w = world();
  const open = w.host.open;
  w.host.open = (def) => {
    if (def.id === tid(4)) throw new Error('no room for tile 4');
    return open(def);
  };
  run(w.loader, [at(450)], 8);
  assert.equal(w.loader.state(tid(4)), 'failed');
  assert.match(w.loader.error(tid(4)), /no room/);
  assert.deepEqual(w.loader.loadedIds(), ids(2, 3, 5, 6));
  const v = world();
  const finish = v.host.finish;
  v.host.finish = (def, ctx) => {
    if (def.id === tid(4)) throw new Error('could not add tile 4');
    return finish(def, ctx);
  };
  run(v.loader, [at(450)], 8);
  assert.equal(v.loader.state(tid(4)), 'failed');
  assert.ok(v.log.includes('abort 0/4/0'));
  assert.deepEqual(v.loader.loadedIds(), ids(2, 3, 5, 6));
});

test('leaving a district behind while it builds aborts it, and a removed district is unloaded', () => {
  const w = world({ cfg: { stepsPerUpdate: 1 } });
  run(w.loader, [at(450)], 2);
  assert.equal(w.loader.buildingId(), tid(4));
  run(w.loader, [at(5000)], 1);
  assert.equal(w.loader.buildingId(), null);
  assert.equal(w.loader.state(tid(4)), 'unloaded');
  assert.ok(w.log.includes('abort 0/4/0'));
  assert.equal(w.loader.stats().aborts, 1);
  assert.deepEqual(w.live.size, 0, 'nothing is left over');
  const v = world();
  run(v.loader, [at(450)], 6);
  assert.deepEqual(v.loader.loadedIds(), ids(2, 3, 4, 5, 6));
  v.registry.remove(tid(5));
  run(v.loader, [at(450)], 2);
  assert.deepEqual(v.loader.loadedIds(), ids(2, 3, 4, 6));
  assert.ok(v.log.includes('unload 0/5/0'));
});

test('unloadAll: the build in progress is aborted, everything loaded is unloaded, waiting askers are told', async () => {
  const w = world({ cfg: { stepsPerUpdate: 3 } });
  run(w.loader, [at(450)], 5);
  assert.ok(w.loader.loadedIds().length > 0 && w.loader.buildingId() !== null);
  const asked = w.loader.ensureLoaded(950, 50).catch((e) => e.message);
  w.loader.unloadAll();
  assert.match(await asked, /everything was unloaded/);
  assert.deepEqual(w.loader.loadedIds(), []);
  assert.equal(w.loader.buildingId(), null);
  assert.equal(w.live.size, 0);
  assert.deepEqual(w.loader.resident(), { vertices: 0, geometryMB: 0, canvasMB: 0 });
  run(w.loader, [at(450)], 8);
  assert.deepEqual(w.loader.loadedIds(), ids(2, 3, 4, 5, 6), 'and it works again afterwards');
});

test('what is wanted is worked out only when a focus point changes cell, the registry changes, or something asks', () => {
  const w = world({ cfg: { cellM: 128 } });
  run(w.loader, [at(450)], 200);
  assert.equal(w.loader.stats().recomputes, 1, '200 updates standing still: one recompute');
  run(w.loader, [at(460)], 50);
  assert.equal(w.loader.stats().recomputes, 1, 'moving inside the cell: still one');
  run(w.loader, [at(560)], 1);
  assert.equal(w.loader.stats().recomputes, 2, 'into the next cell');
  w.registry.add({ id: 'extra', bounds: { minX: 5000, maxX: 5100, minZ: 0, maxZ: 100 }, build: function* () {} });
  run(w.loader, [at(560)], 3);
  assert.equal(w.loader.stats().recomputes, 3, 'the registry changed');
  // the path's end counts too: a focus point that starts moving changes where it is going
  const m = world({ cfg: { cellM: 128, lookAheadS: 8 } });
  run(m.loader, [at(450, 0)], 5);
  const base = m.loader.stats().recomputes;
  run(m.loader, [at(450, 30)], 1);
  assert.equal(m.loader.stats().recomputes, base + 1);
});

test('two runs of the same script make exactly the same calls in the same order (no clock, no random)', () => {
  const script = (w) => {
    run(w.loader, [at(50, 40)], 7);
    run(w.loader, [at(300, 40)], 7);
    run(w.loader, [at(650, -40), at(50, 0, 'b')], 9);
    run(w.loader, [at(900, 0)], 9);
  };
  const a = world({ cfg: { lookAheadS: 8, stepsPerUpdate: 3, cap: { vertices: 500, geometryMB: 1e9, canvasMB: 1e9 } } });
  const b = world({ cfg: { lookAheadS: 8, stepsPerUpdate: 3, cap: { vertices: 500, geometryMB: 1e9, canvasMB: 1e9 } } });
  script(a);
  script(b);
  assert.ok(a.log.length > 20);
  assert.deepEqual(a.log, b.log);
  assert.deepEqual(a.loader.stats(), b.loader.stats());
});

test('the config is checked', () => {
  const w = world();
  assert.throws(() => L.createLoader(w.registry, w.host, { loadM: 500, keepM: 400 }), /keepM must be at least loadM/);
  assert.throws(() => L.createLoader(w.registry, w.host, { stepsPerUpdate: 0 }), /positive/);
  assert.ok(Math.abs(L.DEFAULT_LOADER.keepM - L.DEFAULT_LOADER.loadM - 792 * 0.3048) < 1e-9, 'the default hysteresis is 0.15 mile (792 ft)');
  assert.ok(Math.abs(L.DEFAULT_LOADER.loadM - 1584 * 0.3048) < 1e-9, 'the default load distance is 0.3 mile (1,584 ft)');
  assert.ok(Object.isFrozen(L.DEFAULT_LOADER));
});
