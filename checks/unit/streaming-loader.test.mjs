// The district loader (src/streaming/loader.ts) against a fake host: no three.js, no browser, no clock (time is the update count).
// What it proves: districts are built nearest first, one at a time, a bounded number of generator steps per update; a district is
// wanted inside the load distance of a focus point or of where it is going, and kept until the farther unload distance (so an edge
// does not flap); a resident budget evicts the least recently wanted unwanted district and never one that is wanted; ensureLoaded
// resolves once the districts under a point are in; a build that throws or is left behind is cleaned up and nothing leaks; the work to
// find what is wanted runs only when a focus point changes cell; two runs of the same script do exactly the same calls.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as L from '../../src/streaming/loader.ts';
import * as G from '../../src/streaming/registry.ts';

const STEPS = 3; // a build yields 3 times, so it takes 4 resumptions to finish
const tid = (i) => `0/${i}/0`;
/** Tiles 0..n-1 in a row, each 100 m wide: tile i covers x from 100 i to 100 (i + 1), z from 0 to 100. */
function world({ n = 10, cfg = {}, vertices = 100, actual = vertices, throwAt = {}, clock, hostExtra = {} } = {}) {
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
    ...hostExtra,
  };
  const config = { loadM: 150, keepM: 250, lookAheadS: 0, stepsPerUpdate: STEPS + 1, cellM: 50, ...cfg };
  const loader = L.createLoader(registry, host, config, clock);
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

// ---- PR 3: a millisecond budget per update, an injected clock, and a host that can say "wait" ----------------------------------------

/** A clock the test moves: every host step costs `cost(stepNumber)` milliseconds. */
function timed({ cost = 1, cfg = {}, wait = () => false, n = 10 } = {}) {
  const t = { now: 0, steps: 0 };
  const hostExtra = {
    step(def, ctx, gen) {
      t.steps++;
      t.now += typeof cost === 'function' ? cost(t.steps) : cost;
      if (wait(t.steps)) return 'wait';
      return gen.next().done === true;
    },
  };
  const w = world({ n, cfg: { stepsPerUpdate: 1000, ...cfg }, clock: () => t.now, hostExtra });
  return { ...w, t };
}

test('budget: an update runs build steps until the budget is spent, then stops (checked after each step)', () => {
  const a = timed({ cost: 1, cfg: { budgetMs: 3 } });
  run(a.loader, [at(450)]);
  assert.equal(a.loader.stats().steps, 3, '1 ms a step, 3 ms of budget: 3 steps');
  const b = timed({ cost: 1, cfg: { budgetMs: 2.5 } });
  run(b.loader, [at(450)]);
  assert.equal(b.loader.stats().steps, 3, 'the step that starts before the budget is spent runs: 3 steps for 2.5 ms');
  const c = timed({ cost: 1, cfg: { budgetMs: 1000 } });
  run(c.loader, [at(450)]);
  assert.deepEqual(c.loader.loadedIds(), ids(2, 3, 4, 5, 6), 'a big budget builds everything in one update');
});

test('budget: at least one step an update, even with a budget of 0, so a build cannot starve', () => {
  const w = timed({ cost: 5, cfg: { budgetMs: 0 } });
  for (let i = 0; i < 4; i++) {
    run(w.loader, [at(450)]);
    assert.equal(w.loader.stats().steps, i + 1, 'one step each update');
  }
  assert.deepEqual(w.loader.loadedIds(), ids(4), 'four steps finish one district');
  assert.equal(w.t.steps, 4);
});

test('budget: the clock is read by the loader only; without one the step count alone limits an update', () => {
  const w = world({ cfg: { stepsPerUpdate: 2, budgetMs: 0 } }); // no clock injected
  run(w.loader, [at(450)]);
  assert.equal(w.loader.stats().steps, 2, 'budgetMs does nothing without a clock');
  assert.equal(w.loader.stats().buildMs, 0);
  assert.equal(w.loader.stats().longestUpdateMs, 0);
  const src = loaderSource();
  assert.ok(!/performance\.now|Date\.now|new Date|hrtime/.test(src), 'loader.ts never names a clock: it is handed one');
});

test('budget: the step cap still applies under a big budget, and the numbers a gate needs are kept', () => {
  const w = timed({ cost: (i) => (i === 2 ? 9 : 0.5), cfg: { budgetMs: Infinity, stepsPerUpdate: 5 } });
  run(w.loader, [at(450)]);
  const st = w.loader.stats();
  assert.equal(st.steps, 5);
  assert.equal(st.longestStepMs, 9, 'the slowest single step');
  assert.equal(st.buildMs, 0.5 * 4 + 9);
  assert.equal(st.longestUpdateMs, 0.5 * 4 + 9, 'the whole update, steps included');
  run(w.loader, [at(450)]);
  assert.ok(w.loader.stats().longestUpdateMs >= 11, 'the longest update only ever grows');
});

test('budget: one step that costs more than the whole budget still runs, then the update ends', () => {
  const w = timed({ cost: 10, cfg: { budgetMs: 4 } });
  run(w.loader, [at(450)]);
  assert.equal(w.loader.stats().steps, 1);
  assert.equal(w.loader.stats().longestStepMs, 10);
  assert.equal(w.loader.stats().longestUpdateMs, 10);
});

test("a host that answers 'wait' ends the update's stepping and is asked again next update; the district finishes after the waiting", () => {
  const waitSteps = new Set([2, 3, 4]); // the 2nd, 3rd and 4th host steps wait
  const w = timed({ cost: 0.1, cfg: { budgetMs: 100 }, wait: (i) => waitSteps.has(i) });
  run(w.loader, [at(450)]);
  assert.equal(w.loader.stats().steps, 2, 'one real step, then a wait: the update stops');
  assert.equal(w.loader.stats().waits, 1);
  assert.equal(w.loader.state(tid(4)), 'building');
  run(w.loader, [at(450)]);
  assert.equal(w.loader.stats().steps, 3, 'asked once, waited again');
  run(w.loader, [at(450)]);
  assert.equal(w.loader.stats().steps, 4);
  assert.equal(w.loader.stats().waits, 3);
  run(w.loader, [at(450)]);
  assert.ok(w.loader.stats().steps > 4, 'out of waits: the build moves on again');
  run(w.loader, [at(450)], 20);
  assert.deepEqual(w.loader.loadedIds(), ids(2, 3, 4, 5, 6));
});

test('a district that is waiting is aborted cleanly when its focus leaves, and never finishes', () => {
  const w = timed({ cost: 0.1, cfg: { budgetMs: 100 }, wait: (i) => i >= 2 }); // waits for ever from the second step
  run(w.loader, [at(450)], 3);
  assert.equal(w.loader.buildingId(), tid(4));
  run(w.loader, [at(1450)], 2); // far away: nothing is kept
  assert.equal(w.loader.buildingId(), null);
  assert.ok(w.log.includes('abort ' + tid(4)));
  assert.ok(!w.log.includes('finish ' + tid(4)));
  assert.equal(w.live.size, 0, 'nothing left open');
});

test('budgetMs must be 0 or more', () => {
  const w = world();
  assert.throws(() => L.createLoader(w.registry, w.host, { budgetMs: -1 }), /budgetMs/);
  assert.throws(() => L.createLoader(w.registry, w.host, { budgetMs: NaN }), /budgetMs/);
  assert.doesNotThrow(() => L.createLoader(w.registry, w.host, { budgetMs: Infinity }));
  assert.equal(L.DEFAULT_LOADER.budgetMs, 4, 'the plan\'s 4 ms');
});

function loaderSource() {
  const raw = fs.readFileSync(new URL('../../src/streaming/loader.ts', import.meta.url), 'utf8');
  return raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

test('setBudget changes the limits of the next update; resetTimings zeroes only the timing numbers', () => {
  const w = timed({ cost: 1, cfg: { budgetMs: 2 } });
  run(w.loader, [at(450)]);
  assert.equal(w.loader.stats().steps, 2, 'budget 2 ms: 2 steps');
  w.loader.setBudget({ budgetMs: 4 });
  run(w.loader, [at(450)]);
  assert.equal(w.loader.stats().steps, 6, 'budget 4 ms: 4 more steps');
  w.loader.setBudget({ stepsPerUpdate: 1 });
  run(w.loader, [at(450)]);
  assert.equal(w.loader.stats().steps, 7, 'the step cap of 1 wins over the budget');
  const before = w.loader.stats();
  assert.ok(before.buildMs > 0 && before.longestStepMs > 0 && before.longestUpdateMs > 0);
  w.loader.resetTimings();
  const after = w.loader.stats();
  assert.deepEqual([after.buildMs, after.longestStepMs, after.longestUpdateMs], [0, 0, 0]);
  assert.equal(after.steps, before.steps, 'counts are kept');
  assert.equal(after.loads, before.loads);
  assert.throws(() => w.loader.setBudget({ budgetMs: -1 }), /budgetMs/);
  assert.throws(() => w.loader.setBudget({ stepsPerUpdate: 0 }), /stepsPerUpdate/);
  w.loader.setBudget({ budgetMs: Infinity, stepsPerUpdate: 1000 });
  run(w.loader, [at(450)]);
  assert.deepEqual(w.loader.loadedIds(), ids(2, 3, 4, 5, 6), 'no limit: everything builds in one update');
});

test('setTileRadii: tiles load and stay at their own distances, other districts keep the street band, null puts it back', () => {
  const w = world({ cfg: { lookAheadS: 0 } });
  // a hero district 200 m from the focus: outside the 150 m load distance, as a tile there would be
  w.registry.add({
    id: 'hero-far',
    bounds: { minX: 650, maxX: 700, minZ: 0, maxZ: 100 },
    build: function* (ctx) {
      ctx.steps += STEPS;
      yield 0;
    },
  });
  w.loader.setTileRadii({ loadM: 350, keepM: 450 });
  run(w.loader, [at(450)]);
  assert.deepEqual(w.loader.wantedIds().filter((i) => i === 'hero-far'), [], 'the hero district stays under the street band');
  assert.deepEqual(w.loader.wantedIds().slice(0, 5), ids(4, 3, 5, 2, 6), 'nearest first, as before');
  assert.deepEqual([...w.loader.wantedIds()].sort(), ids(0, 1, 2, 3, 4, 5, 6, 7, 8).sort(), 'every tile within 350 m of the focus (tile 9 is 450 m away: kept, not wanted)');
  w.loader.setTileRadii(null);
  run(w.loader, [at(450)]);
  assert.deepEqual(w.loader.wantedIds(), ids(4, 3, 5, 2, 6), 'null is the street band again, at once');
  assert.throws(() => w.loader.setTileRadii({ loadM: 0, keepM: 10 }), /tile radii/);
  assert.throws(() => w.loader.setTileRadii({ loadM: 100, keepM: 50 }), /tile radii/);
  assert.throws(() => w.loader.setTileRadii({ loadM: 100, keepM: Infinity }), /tile radii/);
});

test('setTileRadii: a district that is not a tile is still let go of at the keep distance of the street band', () => {
  const w = world({ cfg: { lookAheadS: 0, stepsPerUpdate: 1000, unloadsPerUpdate: 100 } });
  w.registry.add({
    id: 'hero-near',
    bounds: { minX: 450, maxX: 480, minZ: 0, maxZ: 100 },
    build: function* (ctx) {
      ctx.steps += STEPS;
      yield 0;
    },
  });
  w.loader.setTileRadii({ loadM: 400, keepM: 450 });
  run(w.loader, [at(460)], 3);
  assert.equal(w.loader.state('hero-near'), 'loaded');
  // 320 m away: past the street band's keep distance (250 m) and inside the tiles' (450 m)
  run(w.loader, [at(800)], 3);
  assert.equal(w.loader.state('hero-near'), 'unloaded', 'the hero district went');
  assert.ok(w.loader.loadedIds().includes(tid(5)), 'the tile 200 m away stays');
  assert.ok(w.loader.loadedIds().includes(tid(4)), 'and the tile 300 m away is kept too');
});

test('setTileRadii: tiles are kept out to their keep distance and unloaded beyond it; the look-ahead does not pull tiles in', () => {
  const w = world({ n: 10, cfg: { lookAheadS: 8, stepsPerUpdate: 1000, unloadsPerUpdate: 100 } });
  w.loader.setTileRadii({ loadM: 150, keepM: 250 });
  // standing still at 450 m: tiles 2..6 (within 150 m) load
  run(w.loader, [at(450)], 3);
  assert.deepEqual(w.loader.loadedIds(), ids(2, 3, 4, 5, 6));
  // moving east at 100 m/s would reach 1,250 m in 8 s: a district with a look-ahead path would pull in tiles 7 to 9; tiles are measured from the focus only
  run(w.loader, [at(450, 100)], 3);
  assert.deepEqual(w.loader.wantedIds(), ids(4, 3, 5, 2, 6), 'wanted is what is near the focus, not along its path');
  // walk west to 150 m: tile 6 (600 m) is 450 m away, past the keep distance of 250: gone; tile 5 (500 m) is 350 m away: gone; tile 4 (400 m) is 250 m: kept
  run(w.loader, [at(150)], 3);
  assert.ok(!w.loader.loadedIds().includes(tid(6)) && !w.loader.loadedIds().includes(tid(5)));
  assert.ok(w.loader.loadedIds().includes(tid(4)), 'exactly at the keep distance: kept');
  assert.ok(w.loader.loadedIds().includes(tid(0)) && w.loader.loadedIds().includes(tid(1)) && w.loader.loadedIds().includes(tid(2)) && w.loader.loadedIds().includes(tid(3)));
});

test('without setTileRadii the loader does exactly what it did before: tiles and other districts share the load and keep distances', () => {
  const a = world({ cfg: { lookAheadS: 8 } });
  const b = world({ cfg: { lookAheadS: 8 } });
  b.loader.setTileRadii({ loadM: 150, keepM: 250 });
  b.loader.setTileRadii(null);
  for (const f of [at(450, 40), at(500, 40), at(700, 0), at(120, -30)]) {
    run(a.loader, [f], 6);
    run(b.loader, [f], 6);
  }
  assert.deepEqual(b.log, a.log);
  assert.equal(b.loader.stats().recomputes, a.loader.stats().recomputes);
});

test('a district with a small radius of its own loads and unloads by it, whatever the big one says, and not for where he is going', () => {
  const w = world({ n: 1, cfg: { loadM: 1000, keepM: 1500, cellM: 128, lookAheadS: 5 } });
  w.registry.add({ id: 'inside', bounds: { minX: 500, maxX: 520, minZ: 40, maxZ: 60 }, near: { loadM: 110, keepM: 160 }, estimate: { vertices: 1 }, build: function* (ctx) { ctx.steps = STEPS; } });
  const state = () => w.loader.state('inside');
  run(w.loader, [at(300, 60)], 4);
  assert.equal(state(), 'unloaded', '200 m away and driving at it: not yet');
  run(w.loader, [at(389)], 4);
  assert.equal(state(), 'unloaded', '111 m');
  run(w.loader, [at(391)], 4); // the same 128 m cell as 389
  assert.equal(state(), 'loaded', '109 m, a step of 2 m');
  run(w.loader, [at(345)], 4);
  assert.equal(state(), 'loaded', '155 m: kept');
  run(w.loader, [at(339)], 4);
  assert.equal(state(), 'unloaded', '161 m: gone');
});

// A district that is only for somebody who can walk into it (`near.maxSpeed`: the insides): a car going past does not build it.
/** The row of tiles, plus one district of its own distances at x 1000 to 1010. */
function withDoor(more = {}) {
  const w = world(more);
  w.registry.add({
    id: 'inside-x',
    bounds: { minX: 1000, maxX: 1010, minZ: 0, maxZ: 100 },
    near: { loadM: 110, keepM: 160, maxSpeed: 7 },
    estimate: { vertices: 100 },
    build: function* (ctx) {
      for (let s = 0; s < STEPS; s++) {
        ctx.steps++;
        yield s;
      }
    },
  });
  return w;
}

// (a focus in a car or on a ride: only that one can be "going past")
const car = (x, vx, id) => ({ ...at(x, vx, id), vehicle: true });

test('a district with a top speed is not started while every focus near it is in a faster car, and at once when one slows', () => {
  const w = withDoor();
  run(w.loader, [car(950, 15)], 20);
  assert.ok(w.loader.wantedIds().includes('inside-x'), 'it is wanted, as before');
  assert.ok(!w.log.includes('open inside-x'), 'not started at 15 m/s');
  assert.ok(w.loader.loadedIds().includes(tid(9)), 'the others are built meanwhile');
  run(w.loader, [car(950, 2)], 1);
  assert.ok(w.log.includes('open inside-x'), 'started on the first update at walking speed');
});

test('waitingWithin: true while something that near is still to be built, not for what is farther, failed or only gone past', () => {
  const w = world({ throwAt: { 5: 0 } });
  run(w.loader, [at(450)]);
  assert.deepEqual(w.loader.loadedIds(), ids(4));
  assert.ok(w.loader.waitingWithin(60), '3 and 5 are 50 m away');
  assert.ok(!w.loader.waitingWithin(40), 'the one here stands');
  run(w.loader, [at(450)], 2);
  assert.equal(w.loader.state(tid(5)), 'failed');
  assert.ok(!w.loader.waitingWithin(60), '3 stands and 5 will not come');
  assert.ok(w.loader.waitingWithin(160), '2 and 6 are 150 m away');
  const door = withDoor({ n: 0 });
  run(door.loader, [car(950, 15)]);
  assert.ok(!door.loader.waitingWithin(100), 'nobody is about to walk in');
  const slow = withDoor({ n: 0, cfg: { stepsPerUpdate: 1 } });
  run(slow.loader, [car(950, 2)]);
  assert.ok(slow.loader.waitingWithin(100), 'being built');
});

test('a district with a top speed that was started goes on being built when the focus speeds up', () => {
  const w = withDoor({ n: 0, cfg: { stepsPerUpdate: 1 } });
  run(w.loader, [at(950)], 1);
  assert.ok(w.log.includes('open inside-x') && !w.log.includes('finish inside-x'), 'half built');
  run(w.loader, [car(950, 15)], 5);
  assert.ok(w.log.includes('finish inside-x'), 'and finished');
  assert.ok(!w.log.includes('abort inside-x'));
});

test('on foot a district with a top speed is started at any speed: a sprinting cat has to find the inside behind the door', () => {
  const w = withDoor({ n: 0 });
  run(w.loader, [at(950, 9)], 1);
  assert.ok(w.log.includes('open inside-x'), 'faster than the top speed, but on foot');
});

test('ensureLoaded and a second, slow focus both start a district with a top speed', async () => {
  const demanded = withDoor({ n: 0 });
  const done = demanded.loader.ensureLoaded(1005, 50);
  run(demanded.loader, [car(950, 15)], 3);
  await done;
  assert.ok(demanded.log.includes('finish inside-x'), 'asked for by name: built at any speed');
  const two = withDoor({ n: 0 });
  run(two.loader, [car(950, 15), at(960, 0, 'other')], 3);
  assert.ok(two.log.includes('finish inside-x'), 'somebody near it is on foot');
  const far = withDoor({ n: 0 });
  run(far.loader, [car(950, 15), at(0, 0, 'other')], 3);
  assert.ok(!far.log.includes('open inside-x'), 'a slow focus far away does not count');
});

// A row of shops, each with its own room (`near.among`): never more than the nearest few of them at once.
test('of a group only the nearest two are loaded; walking along the row swaps them, standing between two doors does not', () => {
  const w = world({ n: 0 });
  for (let i = 0; i < 5; i++) {
    w.registry.add({
      id: `shop-${i}`,
      bounds: { minX: i * 12, maxX: i * 12 + 10, minZ: 10, maxZ: 20 },
      near: { loadM: 26, keepM: 42, among: { group: 'shops', most: 2 } },
      estimate: { vertices: 100 },
      build: function* (ctx) {
        for (let s = 0; s < STEPS; s++) {
          ctx.steps++;
          yield s;
        }
      },
    });
  }
  const shops = () => w.loader.loadedIds().filter((id) => id.startsWith('shop-')).sort();
  const on = (x) => ({ ...at(x), z: 5 });
  run(w.loader, [on(5)], 10);
  assert.deepEqual(shops(), ['shop-0', 'shop-1']);
  let most = 0;
  for (let x = 5; x <= 55; x += 0.5) {
    run(w.loader, [on(x)], 3);
    most = Math.max(most, shops().length);
    assert.ok(shops().includes(`shop-${Math.min(4, Math.floor(x / 12))}`) || x % 12 > 9.9 || x % 12 < 3, `the one he stands in front of is there (x ${x}: ${shops()})`);
  }
  assert.equal(most, 2);
  assert.deepEqual(shops(), ['shop-3', 'shop-4']);
  const calls = w.log.length;
  for (let i = 0; i < 40; i++) run(w.loader, [on(35 + (i % 2) * 0.5)], 1);
  const opened = w.log.slice(calls).filter((l) => l.startsWith('open')).length;
  assert.ok(opened <= 2, `shuffling about on one spot built ${opened}`);
});

// ---- Builds that wait for the GPU side by side ------------------------------------------------------------------------------------------

/** Every district's work is done after its four resumptions; then the "GPU" needs until `ready[id]` updates have passed. */
function gpu({ waitingBuilds, ready = () => 5, cfg = {}, vertices } = {}) {
  const t = { update: 0, asked: new Map() };
  const worked = new Set();
  const hostExtra = {
    step(def, ctx, gen) {
      if (!worked.has(def.id)) {
        if (gen.next().done !== true) return false;
        worked.add(def.id);
        t.asked.set(def.id, t.update);
      }
      return t.update - t.asked.get(def.id) >= ready(def.id) ? true : 'wait';
    },
  };
  const w = world({ hostExtra, vertices, cfg: { stepsPerUpdate: 1000, ...(waitingBuilds === undefined ? {} : { waitingBuilds }), ...cfg } });
  const go = (focuses, n = 1) => {
    for (let i = 0; i < n; i++) {
      t.update++;
      w.loader.update(focuses);
    }
  };
  return { ...w, t, go };
}

test('waiting builds: with none allowed the one that waits holds up the rest, with two the next ones are worked on meanwhile', () => {
  const one = gpu();
  one.go([at(450)]);
  assert.deepEqual(one.log, ['open 0/4/0']);
  one.go([at(450)], 25);
  const three = gpu({ waitingBuilds: 2 });
  three.go([at(450)]);
  assert.deepEqual(three.log, ['open 0/4/0', 'open 0/3/0', 'open 0/5/0'], 'two wait, the third is done and waits as the one being worked on');
  three.go([at(450)], 5);
  assert.deepEqual(three.loader.loadedIds(), ids(3, 4, 5));
  three.go([at(450)], 5);
  assert.deepEqual(three.loader.loadedIds(), ids(2, 3, 4, 5, 6), 'five districts in eleven updates');
  assert.deepEqual(three.log.filter((l) => l.startsWith('open')), one.log.filter((l) => l.startsWith('open')), 'opened in the same order');
});

test('waiting builds: one that is ready early goes into the world before an older one', () => {
  const w = gpu({ waitingBuilds: 2, ready: (id) => (id === tid(4) ? 9 : 2) });
  w.go([at(450)], 4);
  assert.deepEqual(w.loader.loadedIds(), ids(3, 5));
  assert.equal(w.loader.state(tid(4)), 'building');
  assert.equal(w.loader.waitingWithin(10), true);
  w.go([at(450)], 7);
  assert.equal(w.loader.state(tid(4)), 'loaded');
});

test('waiting builds: their estimates all count against the cap, and none is started that has no room', () => {
  const w = gpu({ waitingBuilds: 3, vertices: 100, cfg: { cap: { vertices: 250, geometryMB: 1, canvasMB: 1 } } });
  w.go([at(450)]);
  assert.equal(w.loader.committed().vertices, 200);
  assert.equal(w.live.size, 2);
  w.go([at(450)], 30);
  assert.ok(w.loader.resident().vertices <= 250);
});

test('waiting builds: walking away aborts them all, unloading everything too, and a step that throws takes only its own out', () => {
  const w = gpu({ waitingBuilds: 2 });
  w.go([at(150)]);
  assert.equal(w.live.size, 3);
  w.go([at(5000)]);
  assert.equal(w.live.size, 0);
  assert.equal(w.loader.stats().aborts, 3);
  w.go([at(450)]);
  w.loader.unloadAll();
  assert.equal(w.live.size, 0);
  assert.equal(w.loader.committed().vertices, 0);
  w.go([]);
  assert.equal(w.loader.idle(), true);
  const bad = gpu({ waitingBuilds: 2, ready: (id) => { if (id === tid(4) && bad.t.update === 3) throw new Error('lost'); return 5; } });
  bad.go([at(450)], 7);
  assert.equal(bad.loader.state(tid(4)), 'failed');
  assert.deepEqual(bad.loader.loadedIds(), ids(3, 5));
});
