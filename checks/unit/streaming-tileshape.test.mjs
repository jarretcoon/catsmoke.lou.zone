// What a tile builds at each density (src/streaming/tileShape.ts): a dense tile builds everything, a light tile at most 60 buildings and 40 roads, the
// ones that matter from far away, always the same ones for the same bytes, in their original order.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as S from '../../src/streaming/tileShape.ts';
import * as P from '../../src/streaming/pack.ts';
import * as B from '../../src/streaming/budget.ts';

/** n buildings: building i has footprint (1 + i % 7) x 2 and height 3 + i % 11 (so many tie), tint 0. */
function buildings(n) {
  const a = new Float32Array(n * P.BUILDING_STRIDE);
  for (let i = 0; i < n; i++) a.set([i, -i, 1 + (i % 7), 2, 3 + (i % 11), 0], i * P.BUILDING_STRIDE);
  return a;
}
/** n roads: road i runs (0, i) to (10 + i % 5, i) and is 2 + i % 3 wide. */
function roads(n) {
  const a = new Float32Array(n * P.ROAD_STRIDE);
  for (let i = 0; i < n; i++) a.set([0, i, 10 + (i % 5), i, 2 + (i % 3)], i * P.ROAD_STRIDE);
  return a;
}
const bScore = (a, i) => a[i * 6 + 2] * a[i * 6 + 3] * a[i * 6 + 4];
const rScore = (a, i) => a[i * 5 + 4] * Math.hypot(a[i * 5 + 2] - a[i * 5], a[i * 5 + 3] - a[i * 5 + 1]);

test('the light limits are the probe\'s light tile: 60 buildings and 40 roads', () => {
  assert.equal(S.LIGHT_BUILDINGS, 60);
  assert.equal(S.LIGHT_ROADS, 40);
  const light = B.tileCost(S.LIGHT_BUILDINGS, S.LIGHT_ROADS);
  assert.ok(Math.abs(light.gpuKB - 50) < 1e-9, 'about 50 KB of GPU memory, as measured on the phone');
});

test('builtCounts: dense builds all, light caps each count, and a count below the cap is untouched', () => {
  assert.deepEqual(S.builtCounts(400, 120, 'dense'), { buildings: 400, roads: 120 });
  assert.deepEqual(S.builtCounts(400, 120, 'light'), { buildings: 60, roads: 40 });
  assert.deepEqual(S.builtCounts(20, 120, 'light'), { buildings: 20, roads: 40 });
  assert.deepEqual(S.builtCounts(400, 5, 'light'), { buildings: 60, roads: 5 });
  assert.deepEqual(S.builtCounts(0, 0, 'light'), { buildings: 0, roads: 0 });
  assert.throws(() => S.builtCounts(-1, 0, 'dense'), /tileShape/);
  assert.throws(() => S.builtCounts(0, NaN, 'light'), /tileShape/);
});

test('thinTile: dense hands back the very same arrays', () => {
  const t = { buildings: buildings(100), roads: roads(100) };
  const d = S.thinTile(t, 'dense');
  assert.equal(d.buildings, t.buildings);
  assert.equal(d.roads, t.roads);
});

test('thinTile: light keeps the 60 biggest buildings and the 40 biggest roads, in their original order', () => {
  const t = { buildings: buildings(400), roads: roads(120) };
  const l = S.thinTile(t, 'light');
  assert.equal(l.buildings.length, 60 * P.BUILDING_STRIDE);
  assert.equal(l.roads.length, 40 * P.ROAD_STRIDE);
  // whole shapes, not pieces of them: every kept shape is a shape of the original
  const kept = [];
  for (let i = 0; i < 60; i++) kept.push(l.buildings[i * 6]); // x is the index
  for (let i = 1; i < kept.length; i++) assert.ok(kept[i] > kept[i - 1], 'original order');
  const keptSet = new Set(kept);
  const minKept = Math.min(...kept.map((i) => bScore(t.buildings, i)));
  for (let i = 0; i < 400; i++) if (!keptSet.has(i)) assert.ok(bScore(t.buildings, i) <= minKept, `building ${i} was left out with a score above a kept one`);
  const keptR = [];
  for (let i = 0; i < 40; i++) keptR.push(l.roads[i * 5 + 1]); // z1 is the index
  for (let i = 1; i < keptR.length; i++) assert.ok(keptR[i] > keptR[i - 1]);
  const minKeptR = Math.min(...keptR.map((i) => rScore(t.roads, i)));
  const keptRSet = new Set(keptR);
  for (let i = 0; i < 120; i++) if (!keptRSet.has(i)) assert.ok(rScore(t.roads, i) <= minKeptR);
  // the shape's own numbers came through
  for (let i = 0; i < 60; i++) {
    const from = l.buildings[i * 6];
    assert.deepEqual([...l.buildings.subarray(i * 6, i * 6 + 6)], [...t.buildings.subarray(from * 6, from * 6 + 6)]);
  }
});

test('thinTile: a tie keeps the earlier shape, so the same bytes always thin the same way', () => {
  // 70 identical buildings: the first 60 stay
  const same = new Float32Array(70 * 6);
  for (let i = 0; i < 70; i++) same.set([i, 0, 4, 4, 10, 0], i * 6);
  const l = S.thinTile({ buildings: same, roads: new Float32Array(0) }, 'light');
  assert.deepEqual([...Array(60).keys()], [...Array(60).keys()].map((i) => l.buildings[i * 6]));
  const a = S.thinTile({ buildings: buildings(400), roads: roads(120) }, 'light');
  const b = S.thinTile({ buildings: buildings(400), roads: roads(120) }, 'light');
  assert.deepEqual([...a.buildings], [...b.buildings]);
  assert.deepEqual([...a.roads], [...b.roads]);
});

test('thinTile: a light tile with few shapes comes back as it is, and the input is never changed', () => {
  const bs = buildings(30);
  const rs = roads(10);
  const copy = [...bs];
  const l = S.thinTile({ buildings: bs, roads: rs }, 'light');
  assert.equal(l.buildings, bs);
  assert.equal(l.roads, rs);
  const big = buildings(200);
  const before = [...big];
  S.thinTile({ buildings: big, roads: roads(10) }, 'light');
  assert.deepEqual([...big], before);
  assert.deepEqual([...bs], copy);
  const empty = S.thinTile({ buildings: new Float32Array(0), roads: new Float32Array(0) }, 'light');
  assert.equal(empty.buildings.length + empty.roads.length, 0);
});

test('thinTile works on what decodeTile gives back', () => {
  const n = 90;
  const bs = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) bs.set([10 + i, 10 + i, 4 + (i % 5), 4, 6 + (i % 9) * 3, 0], i * 6);
  const bytes = P.encodeTile({ buildings: bs, roads: new Float32Array(0), meta: null }, 256);
  const dec = P.decodeTile(bytes, 256);
  const l = S.thinTile(dec, 'light');
  assert.equal(l.buildings.length / 6, 60);
  assert.equal(S.thinTile(dec, 'dense').buildings.length / 6, n);
});
