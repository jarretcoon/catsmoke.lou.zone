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

const feed = (g, ms, n) => {
  const changes = [];
  for (let i = 0; i < n; i++) {
    const c = g.frame(ms);
    if (c) changes.push([i, c]);
  }
  return changes;
};

test('governor: steady 60 fps never changes the class; one spike does not step down; bad samples are no evidence', () => {
  const g = B.createGovernor('mid');
  assert.deepEqual(feed(g, 16.7, 20000), []);
  assert.equal(g.cls, 'mid');
  const g2 = B.createGovernor('high');
  for (let i = 0; i < 5000; i++) assert.equal(g2.frame(i % 90 === 0 ? 400 : 16), null, 'a hitch every 1.5 s is not a slow phone');
  const g3 = B.createGovernor('mid');
  for (const bad of [NaN, -5, Infinity, undefined]) assert.equal(g3.frame(bad), null);
  assert.deepEqual(feed(g3, 25, 179), [], 'the window is not full yet');
  assert.equal(g3.cls, 'mid');
});

test('governor: slow frames step down one class a full window later, then again, and stop at low', () => {
  const g = B.createGovernor('high');
  assert.deepEqual(feed(g, 25, 179), []);
  assert.equal(g.frame(25), 'mid', 'the 180th slow frame');
  assert.equal(g.cls, 'mid');
  assert.deepEqual(feed(g, 25, 179), [], 'the window starts again after a step');
  assert.equal(g.frame(25), 'low');
  assert.deepEqual(feed(g, 25, 5000), [], 'nothing below low');
  assert.equal(g.cls, 'low');
  const edge = B.createGovernor('mid');
  assert.deepEqual(feed(edge, 20, 1000), [], 'a median of exactly 20 ms is not slow');
});

test('governor: a fast display steps up only after the hold and the run, never above the ceiling; a step that is taken back lowers the ceiling for good', () => {
  const g = B.createGovernor('low', { ceiling: 'high' });
  assert.deepEqual(feed(g, 8, 778), [], 'the span fills at frame 180, and it takes 600 fast medians from there');
  assert.equal(g.frame(8), 'mid', 'the 779th fast frame (a fresh governor has nothing to hold)');
  assert.deepEqual(feed(g, 8, 3000), [], 'held for 3,600 frames after a step');
  const up = feed(g, 8, 1000);
  assert.deepEqual(up.map((x) => x[1]), ['high']);
  assert.deepEqual(feed(g, 8, 20000), [], 'at the ceiling');
  // 60 Hz is 16.7 ms: no headroom can be seen, so a phone that stepped down does not climb back
  const sixty = B.createGovernor('high');
  assert.deepEqual(feed(sixty, 25, 180).map((x) => x[1]), ['mid']);
  assert.deepEqual(feed(sixty, 16.7, 30000), []);
  assert.equal(sixty.cls, 'mid');
  // up, then slow within the hold: that class is out for the rest of the session
  const flap = B.createGovernor('mid', { ceiling: 'high' });
  assert.deepEqual(feed(flap, 8, 779).map((x) => x[1]), ['high']);
  assert.equal(flap.ceiling, 'high');
  assert.deepEqual(feed(flap, 25, 180).map((x) => x[1]), ['mid']);
  assert.equal(flap.ceiling, 'mid', 'it went up, could not stay, and is not allowed back');
  assert.deepEqual(feed(flap, 8, 40000), [], 'however fast it gets afterwards');
  // a step up that held for longer than the hold is not held against the phone
  const calm = B.createGovernor('mid', { ceiling: 'high' });
  feed(calm, 8, 779);
  feed(calm, 16.7, 4000);
  assert.deepEqual(feed(calm, 25, 180).map((x) => x[1]), ['mid']);
  assert.equal(calm.ceiling, 'high');
});

test('governor: fast spells are not added together, and a step starts the count again', () => {
  // 500 fast frames, a stretch at 60 fps (no headroom), then 300 more fast ones: neither spell is 600 long, so it never steps up
  const broken = B.createGovernor('low', { ceiling: 'high' });
  assert.deepEqual(feed(broken, 8, 500), []);
  assert.deepEqual(feed(broken, 16.7, 300), []);
  assert.deepEqual(feed(broken, 8, 300), []);
  assert.equal(broken.cls, 'low');
  // with no hold at all, the second step up still waits for its own full span and its own 600 fast frames
  const quick = B.createGovernor('low', { ceiling: 'high', holdFrames: 0 });
  assert.deepEqual(feed(quick, 8, 778), []);
  assert.equal(quick.frame(8), 'mid');
  assert.deepEqual(feed(quick, 8, 778), []);
  assert.equal(quick.frame(8), 'high');
});

test('governor: bad options are refused; a ceiling below the start is raised to it', () => {
  assert.throws(() => B.createGovernor('mid', { span: 2 }), /bad options/);
  assert.throws(() => B.createGovernor('mid', { slowMs: 10, fastMs: 13 }), /bad options/);
  assert.throws(() => B.createGovernor('mid', { upFrames: 10 }), /bad options/);
  assert.equal(B.createGovernor('high', { ceiling: 'low' }).ceiling, 'high');
  assert.equal(B.createGovernor('mid').ceiling, 'mid');
});
