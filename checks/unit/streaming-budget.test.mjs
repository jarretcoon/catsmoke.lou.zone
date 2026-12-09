// Streaming PR 4: what a phone can hold (src/streaming/budget.ts): tile cost fitted to the oldest phone's tile probe, the device classes and the governor.
// Plain node --test (Node strips the types). node scripts/check.mjs runs it in shard 1; `bun run unit` runs it by hand.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as B from '../../src/streaming/budget.ts';

const TILE = 402.336; // a level-0 tile, a quarter mile

test('tileCost: the two tiles of probes/tile come out exactly (315 KB and 4,684 bytes dense, 50 KB and 904 bytes light)', () => {
  const dense = B.tileCost(400, 120);
  assert.equal(dense.gpuKB, 315);
  assert.equal(dense.wireBytes, 4684);
  assert.equal(dense.dte, 1);
  const light = B.tileCost(60, 40);
  assert.equal(light.gpuKB, 50);
  assert.equal(light.wireBytes, 904);
  assert.ok(Math.abs(light.dte - 50 / 315) < 1e-12);
  assert.equal(B.tileCost(0, 0).gpuKB, 0);
  assert.equal(B.tileCost(0, 0).wireBytes, 4, 'an empty tile is the header alone');
  assert.equal(B.DENSE_TILE_KB, 315);
  for (const bad of [[-1, 0], [0, -1], [NaN, 0], [0, undefined]]) assert.throws(() => B.tileCost(...bad), /tileCost/);
  // 400 dense tiles resident are the 123 MB the probe quotes
  assert.ok(Math.abs((400 * dense.gpuKB) / 1024 - 123) < 0.1);
});

test('classify: the oldest phone starts low, the S25 Ultra and a desktop high, an iPhone (memory hidden, 4 cores) mid; unknown is mid', () => {
  assert.equal(B.classify({ cores: 4, memoryGB: 4 }), 'low', 'Brave on Android 10, 4 GB, 4 cores');
  assert.equal(B.classify({ cores: 8, memoryGB: 8 }), 'high', 'Samsung S25 Ultra');
  assert.equal(B.classify({ cores: 4 }), 'mid', 'iPhone: no memory figure');
  assert.equal(B.classify({ cores: 16, memoryGB: 8 }), 'high', 'a desktop (Chrome stops at 8 GB)');
  assert.equal(B.classify({}), 'mid');
  assert.equal(B.classify({ memoryGB: 2 }), 'low');
  assert.equal(B.classify({ cores: 2, memoryGB: 8 }), 'low');
  assert.equal(B.classify({ cores: 4, memoryGB: 8 }), 'mid');
  assert.equal(B.classify({ cores: 6 }), 'mid');
  assert.equal(B.classify({ cores: 8 }), 'high');
  assert.equal(B.classify({ memoryGB: 8 }), 'high');
  assert.equal(B.classify({ cores: 0, memoryGB: 0 }), 'mid', 'a zero is no figure at all');
});

test('budgetFor: each class holds at least what the one below holds, is frozen, and keeps its own steady ring inside half of its cap', () => {
  const [low, mid, high] = B.DEVICE_CLASSES.map(B.budgetFor);
  assert.deepEqual(B.DEVICE_CLASSES, ['low', 'mid', 'high']);
  assert.ok(Object.isFrozen(low) && Object.isFrozen(B.DEVICE_CLASSES));
  for (const k of ['denseRadiusM', 'lightRadiusM', 'maxResidentDTE', 'uploadPerFrame', 'maxInFlight']) {
    assert.ok(mid[k] >= low[k] && high[k] >= mid[k], `${k} grows with the class`);
  }
  assert.equal(low.uploadPerFrame, 1, 'the oldest phone gets a tile a frame');
  assert.equal(high.maxResidentDTE, 400);
  assert.throws(() => B.budgetFor('ultra'), /no class/);
  const light = B.tileCost(60, 40).dte;
  for (const b of [low, mid, high]) {
    assert.equal(B.budgetFor(b.cls), b);
    assert.ok(b.denseRadiusM <= b.lightRadiusM, `${b.cls}: dense inside light`);
    const denseTiles = Math.PI * (b.denseRadiusM / TILE) ** 2;
    const lightTiles = Math.PI * (b.lightRadiusM / TILE) ** 2 - denseTiles;
    const ring = denseTiles + lightTiles * light;
    assert.ok(ring <= b.maxResidentDTE / 2, `${b.cls}: the steady ring is ${ring.toFixed(1)} DTE against a cap of ${b.maxResidentDTE}`);
  }
  // on the oldest phone the steady ring costs about 2.3 ms of every frame (0.078 ms a dense tile)
  const lowRing = Math.PI * (low.denseRadiusM / TILE) ** 2 + (Math.PI * (low.lightRadiusM / TILE) ** 2 - Math.PI * (low.denseRadiusM / TILE) ** 2) * light;
  assert.ok(lowRing * 0.078 < 3, `${(lowRing * 0.078).toFixed(1)} ms`);
});

test('densityAt: dense inside the dense radius (the edge included), light out to the light radius, nothing beyond', () => {
  const b = B.budgetFor('low');
  assert.equal(B.densityAt(0, b), 'dense');
  assert.equal(B.densityAt(b.denseRadiusM, b), 'dense');
  assert.equal(B.densityAt(b.denseRadiusM + 0.01, b), 'light');
  assert.equal(B.densityAt(b.lightRadiusM, b), 'light');
  assert.equal(B.densityAt(b.lightRadiusM + 0.01, b), 'none');
  assert.equal(B.densityAt(1e9, b), 'none');
  assert.throws(() => B.densityAt(-1, b), /distance/);
  assert.throws(() => B.densityAt(NaN, b), /distance/);
  assert.equal(B.densityAt(b.denseRadiusM + 1, B.budgetFor('mid')), 'dense', 'a bigger class builds the same place dense');
});

/** Feeds `n` frames of `ms`; returns [frame number (1-based), class] for each change. */
const feed = (g, ms, n) => {
  const changes = [];
  for (let i = 0; i < n; i++) {
    const c = g.frame(ms);
    if (c) changes.push([i + 1, c]);
  }
  return changes;
};

test('governor: steady 60 fps never changes the class; a hitch every 1.5 s does not step down; a bad sample counts for nothing, not even towards the warm-up', () => {
  for (const cls of ['mid', 'high']) {
    const g = B.createGovernor(cls);
    assert.deepEqual(feed(g, 16.7, 30000), []);
    assert.equal(g.cls, cls);
  }
  const g2 = B.createGovernor('high');
  for (let i = 0; i < 20000; i++) assert.equal(g2.frame(i % 90 === 0 ? 400 : 16), null);
  const g3 = B.createGovernor('high');
  for (let i = 0; i < 1000; i++) for (const bad of [NaN, -5, Infinity, undefined]) assert.equal(g3.frame(bad), null);
  assert.deepEqual(feed(g3, 40, 659), [], 'the warm-up is 600 real frames: bad samples did not use any of it up');
  assert.equal(g3.cls, 'high');
});

test('governor: the first 600 frames count for nothing; then very slow frames step down after one second, slow ones after three, one class at a time, never below low', () => {
  const severe = B.createGovernor('high');
  assert.deepEqual(feed(severe, 40, 659), [], 'under 30 fps all through the warm-up and after it: no look yet');
  assert.deepEqual(feed(severe, 40, 1), [[1, 'mid']], 'frame 660: 60 very slow frames after the warm-up');
  assert.deepEqual(feed(severe, 40, 59), []);
  assert.deepEqual(feed(severe, 40, 1), [[1, 'low']], 'another 60 frames on the new class');
  assert.deepEqual(feed(severe, 40, 5000), [], 'nothing below low');
  assert.equal(severe.cls, 'low');
  assert.equal(severe.ceiling, 'low');
  const slow = B.createGovernor('high');
  assert.deepEqual(feed(slow, 25, 779), [], 'under 50 fps but over 30: a full span of 180 frames after the warm-up');
  assert.deepEqual(feed(slow, 25, 1), [[1, 'mid']]);
  assert.deepEqual(feed(slow, 25, 179), []);
  assert.deepEqual(feed(slow, 25, 1), [[1, 'low']]);
  const edge = B.createGovernor('mid');
  assert.deepEqual(feed(edge, 20, 5000), [], 'a median of exactly 20 ms is not slow');
  const edge2 = B.createGovernor('mid');
  assert.deepEqual(feed(edge2, 33, 779), [], 'exactly 33 ms is not very slow, so there is no step after one second');
  assert.deepEqual(feed(edge2, 33, 1), [[1, 'low']], 'it is slow, so it steps down after the span of 180 frames');
});

test('governor: a step down is for good: the class it left is out for the rest of the session, however fast the frames get', () => {
  const g = B.createGovernor('high', { ceiling: 'high' });
  assert.deepEqual(feed(g, 40, 660), [[660, 'mid']]);
  assert.equal(g.ceiling, 'mid');
  assert.deepEqual(feed(g, 8, 200000), [], 'a fast display, for as long as you like');
  assert.equal(g.cls, 'mid');
  // heat: frames that get slow after a long good run step it down, and it stays down
  const hot = B.createGovernor('low', { ceiling: 'high' });
  const first = feed(hot, 8, 3000);
  assert.deepEqual(first.map((x) => x[1]), ['mid']);
  assert.equal(hot.ceiling, 'high');
  assert.deepEqual(feed(hot, 25, 180).map((x) => x[1]), ['low'], 'it went up, could not stay, and is not allowed back');
  assert.equal(hot.ceiling, 'low');
  assert.deepEqual(feed(hot, 8, 200000), []);
});

test('governor: a step up needs 30 s of fast frames after the warm-up and the span, 2 minutes since the last step, and a ceiling above the class', () => {
  const g = B.createGovernor('low', { ceiling: 'high' });
  assert.deepEqual(feed(g, 8, 2569), [], '600 warm-up, 180 to fill the span, then 1,800 frames of fast medians');
  assert.deepEqual(feed(g, 8, 1), [[1, 'mid']], 'frame 2570');
  assert.deepEqual(feed(g, 8, 7199), [], '7,200 frames since the last step must pass first');
  assert.deepEqual(feed(g, 8, 1), [[1, 'high']]);
  assert.deepEqual(feed(g, 8, 50000), [], 'at the ceiling');
  // the default ceiling is the start class: a phone that starts mid is never pushed to high
  const mid = B.createGovernor('mid');
  assert.deepEqual(feed(mid, 8, 50000), []);
  // 60 Hz is 16.7 ms: no headroom can be seen, so nothing steps up on such a display
  const sixty = B.createGovernor('low', { ceiling: 'high' });
  assert.deepEqual(feed(sixty, 16.7, 60000), []);
  const edge = B.createGovernor('low', { ceiling: 'high' });
  assert.deepEqual(feed(edge, 13, 60000), [], 'a median of exactly 13 ms is not fast');
  // a fast spell that is broken is not added to the next one: 20 s fast, a stretch at 60 Hz, 20 s fast
  const broken = B.createGovernor('low', { ceiling: 'high' });
  assert.deepEqual(feed(broken, 8, 1800), []);
  assert.deepEqual(feed(broken, 16.7, 300), []);
  assert.deepEqual(feed(broken, 8, 1800), []);
  assert.equal(broken.cls, 'low');
});

test('governor: after a step with no hold at all the next step up still waits for its own span and its own 30 s', () => {
  const quick = B.createGovernor('low', { ceiling: 'high', holdFrames: 0, warmupFrames: 0 });
  assert.deepEqual(feed(quick, 8, 1969), []);
  assert.deepEqual(feed(quick, 8, 1), [[1, 'mid']], 'the span fills at 180 and 1,800 frames of fast medians follow');
  assert.deepEqual(feed(quick, 8, 1969), []);
  assert.deepEqual(feed(quick, 8, 1), [[1, 'high']]);
});

test('governor: bad options are refused; a ceiling below the start is raised to it', () => {
  assert.throws(() => B.createGovernor('mid', { span: 2 }), /bad options/);
  assert.throws(() => B.createGovernor('mid', { slowMs: 10, fastMs: 13 }), /bad options/);
  assert.throws(() => B.createGovernor('mid', { upFrames: 10 }), /bad options/);
  assert.throws(() => B.createGovernor('mid', { severeFrames: 500 }), /bad options/);
  assert.throws(() => B.createGovernor('mid', { severeMs: 10 }), /bad options/);
  assert.throws(() => B.createGovernor('mid', { warmupFrames: -1 }), /bad options/);
  assert.equal(B.createGovernor('high', { ceiling: 'low' }).ceiling, 'high');
  assert.equal(B.createGovernor('mid').ceiling, 'mid');
});
