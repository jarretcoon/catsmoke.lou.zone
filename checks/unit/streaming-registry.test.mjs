// The district registry (src/streaming/registry.ts): rows are checked, frozen, found by distance and by position, and come back in id order.
// Plain node --test, no browser. What it proves: a bad row is refused with a message that names it; a tile id must be a tile and a hero
// name must not look like one; `within` and `at` agree with a brute-force scan over 10,000 rows; two registries given the same rows in a
// different order answer the same; the version changes exactly when the rows do.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../../src/streaming/registry.ts';
import * as T from '../../src/streaming/tiles.ts';

function* noop() {
  yield 1;
}
const box = (minX, minZ, size = 100) => ({ minX, maxX: minX + size, minZ, maxZ: minZ + size });

test('a row: checked, frozen, with the default origin in the middle and the default kind from the id', () => {
  const r = G.createRegistry();
  const d = r.add({ id: '0/2/3', bounds: box(200, 300), build: noop });
  assert.equal(d.kind, 'tile');
  assert.equal(d.version, 1);
  assert.equal(d.seed, 0);
  assert.equal(d.frame.id, '0/2/3');
  assert.equal(d.frame.x, 250);
  assert.equal(d.frame.z, 350);
  assert.equal(d.frame.y, 0);
  assert.deepEqual({ ...d.estimate }, { vertices: 0, geometryMB: 0, canvasMB: 0 });
  assert.ok(Object.isFrozen(d) && Object.isFrozen(d.bounds) && Object.isFrozen(d.estimate));
  const h = r.add({ id: 'mandalay-bay', bounds: box(-500, 4000, 700), origin: { x: -8, y: 1.5, z: 3644 }, estimate: { vertices: 3e5, geometryMB: 20 }, version: 4, seed: 9, build: noop });
  assert.equal(h.kind, 'hero');
  assert.deepEqual([h.frame.x, h.frame.y, h.frame.z], [-8, 1.5, 3644]);
  assert.equal(h.estimate.vertices, 3e5);
  assert.equal(h.estimate.canvasMB, 0);
});

test('a bad row is refused, and the message names the district', () => {
  const r = G.createRegistry();
  const bad = (input, re) => assert.throws(() => r.add({ build: noop, bounds: box(0, 0), ...input }), re);
  bad({ id: '' }, /a name without spaces/);
  bad({ id: 'has space' }, /a name without spaces/);
  bad({ id: 'tab\there' }, /a name without spaces/);
  bad({ id: 'x', build: undefined }, /x has no build function/);
  bad({ id: 'x', bounds: { minX: 0, maxX: 0, minZ: 0, maxZ: 5 } }, /x has empty bounds/);
  bad({ id: 'x', bounds: { minX: 0, maxX: NaN, minZ: 0, maxZ: 5 } }, /x maxX must be a finite number/);
  bad({ id: 'x', bounds: undefined }, /x minX must be a finite number/);
  bad({ id: 'x', kind: 'tile' }, /not a tile id/);
  bad({ id: '0/1/1', kind: 'hero' }, /looks like a tile id/);
  bad({ id: 'x', version: -1 }, /version must be a finite number of at least 0/);
  bad({ id: 'x', version: 1.5 }, /whole number/);
  bad({ id: 'x', estimate: { vertices: -5 } }, /estimate vertices/);
  bad({ id: 'x', origin: { x: NaN, z: 0 } }, /origin x/);
  assert.equal(r.size, 0, 'nothing was added');
  r.add({ id: 'x', bounds: box(0, 0), build: noop });
  assert.throws(() => r.add({ id: 'x', bounds: box(5, 5), build: noop }), /x is already registered/);
});

test('version changes exactly when the rows do; remove returns whether it removed', () => {
  const r = G.createRegistry();
  const v0 = r.version;
  r.add({ id: 'a', bounds: box(0, 0), build: noop });
  assert.equal(r.version, v0 + 1);
  assert.throws(() => r.add({ id: 'a', bounds: box(0, 0), build: noop }));
  assert.equal(r.version, v0 + 1, 'a refused add does not change it');
  assert.equal(r.remove('nope'), false);
  assert.equal(r.version, v0 + 1);
  assert.equal(r.remove('a'), true);
  assert.equal(r.version, v0 + 2);
  assert.equal(r.has('a'), false);
  assert.equal(r.get('a'), undefined);
});

test('within and at: edges, ids in order, and the same answer whatever order the rows were added in', () => {
  const rows = [
    { id: 'b', bounds: box(0, 0) },
    { id: 'a', bounds: box(100, 0) }, // shares b's east edge
    { id: 'c', bounds: box(1000, 1000) },
    { id: 'd', bounds: box(-300, -300, 50) },
  ];
  const fwd = G.createRegistry();
  const rev = G.createRegistry();
  for (const x of rows) fwd.add({ ...x, build: noop });
  for (const x of [...rows].reverse()) rev.add({ ...x, build: noop });
  const ids = (list) => list.map((d) => d.id);
  assert.deepEqual(ids(fwd.all()), ['a', 'b', 'c', 'd']);
  assert.deepEqual(ids(rev.all()), ids(fwd.all()));
  for (const [x, z, rad] of [[50, 50, 0], [100, 50, 0], [99.999, 50, 0], [-10, 50, 10], [-10.001, 50, 10], [500, 500, 700], [500, 500, 1], [5000, 5000, 100]]) {
    assert.deepEqual(ids(fwd.within(x, z, rad)), ids(rev.within(x, z, rad)));
  }
  assert.deepEqual(ids(fwd.at(100, 50)), ['a'], 'the shared edge belongs to the east tile');
  assert.deepEqual(ids(fwd.at(99.999, 50)), ['b']);
  assert.deepEqual(ids(fwd.at(200, 50)), [], 'a max edge is outside');
  assert.deepEqual(ids(fwd.within(50, 50, 0)), ['b']);
  assert.deepEqual(ids(fwd.within(100, 50, 0)), ['a', 'b'], 'within counts the touching edge of both');
  assert.deepEqual(ids(fwd.within(-10, 50, 10)), ['b']);
  assert.deepEqual(ids(fwd.within(-10.001, 50, 10)), []);
  assert.deepEqual(ids(fwd.within(500, 500, 1)), []);
});

test('10,000 rows: within and at agree with a brute-force scan', () => {
  const g = T.makeGrid(402.335, { originX: -8, originZ: 3644 });
  const r = G.createRegistry();
  const all = [];
  for (let x = -50; x < 50; x++) {
    for (let z = -50; z < 50; z++) {
      const b = T.tileBounds(g, { level: 0, x, z });
      all.push(r.add({ id: T.tileId(0, x, z), bounds: b, build: noop }));
    }
  }
  assert.equal(r.size, 10000);
  let seed = 7;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 40; i++) {
    const x = -8 + (rnd() * 2 - 1) * 20000;
    const z = 3644 + (rnd() * 2 - 1) * 20000;
    const rad = rnd() * 2000;
    const want = all.filter((d) => T.distanceToBounds(d.bounds, x, z) <= rad).map((d) => d.id).sort();
    assert.deepEqual(r.within(x, z, rad).map((d) => d.id), want);
    const here = r.at(x, z).map((d) => d.id);
    const k = T.tileAt(g, 0, x, z);
    assert.deepEqual(here, k.x >= -50 && k.x < 50 && k.z >= -50 && k.z < 50 ? [T.tileId(0, k.x, k.z)] : []);
  }
});

test('streets and planting go without their small parts far away (`thin`), an inside never does', async () => {
  const { ROADS_NEAR, PLANTING_NEAR } = await import('../../src/districts/seenFrom.ts');
  const row = (near) => G.makeDef({ id: 'a', bounds: { minX: 0, maxX: 1, minZ: 0, maxZ: 1 }, near, build: function* () {} });
  assert.equal(row(ROADS_NEAR).near.thin, true);
  assert.equal(row(PLANTING_NEAR).near.thin, true);
  assert.ok(!('thin' in row({ loadM: 60, keepM: 90 }).near));
});
