// When the cap is full of districts that are all wanted (`?map=real` wants everything within 3 miles), the loader has to put out a far one for a
// near one. Before, it only ever put out districts it no longer wanted, so the road tile under the car waited behind a resort 2 miles back and a
// player drove half a mile on bare ground (12-21).
import assert from 'node:assert/strict';
import test from 'node:test';
import * as L from '../../src/streaming/loader.ts';
import * as G from '../../src/streaming/registry.ts';
import { stripTiles } from '../../src/districts/stripTiles.ts';

function make({ cfg, defs }) {
  const registry = G.createRegistry();
  const log = [];
  for (const d of defs) registry.add({ ...d, estimate: { vertices: d.cost }, build: function* () { yield 0; } });
  const cost = new Map(defs.map((d) => [d.id, d.cost]));
  const host = {
    open: (def) => ({ id: def.id }),
    finish: (def) => (log.push(`+${def.id}`), { vertices: cost.get(def.id), geometryMB: 0, canvasMB: 0 }),
    abort: () => {},
    unload: (def) => log.push(`-${def.id}`),
  };
  const loader = L.createLoader(registry, host, { lookAheadS: 0, stepsPerUpdate: 8, cellM: 10, ...cfg });
  return { loader, log };
}
/** Tiles 0..n-1 in a row, 100 m each: tile i covers x from 100 i to 100 (i + 1). */
const row = (n, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: `d${i}`, bounds: { minX: i * 100, maxX: (i + 1) * 100, minZ: 0, maxZ: 100 }, cost: 100, ...extra }));
const at = (x, vx = 0) => ({ id: 'cat', x, z: 50, vx, vz: 0 });
const run = (loader, focus, n) => {
  for (let i = 0; i < n; i++) loader.update([focus]);
};
const vertices = (n) => ({ vertices: n, geometryMB: 1e9, canvasMB: 1e9 });
const wantAll = { loadM: 1e5, keepM: 1e5, nearM: 150, swapM: 100 };

test('a full cap of wanted districts: the farthest is put out for the one under the focus', () => {
  const w = make({ cfg: { ...wantAll, cap: vertices(400) }, defs: row(12) });
  run(w.loader, at(50), 20);
  assert.deepEqual(w.loader.loadedIds(), ['d0', 'd1', 'd2', 'd3']);
  run(w.loader, at(850), 20);
  assert.equal(w.loader.state('d8'), 'loaded', 'the one he is in');
  assert.ok(w.loader.resident().vertices <= 400);
  assert.equal(w.loader.state('d0'), 'unloaded', 'the farthest went first');
});

test('standing on an edge with a full cap loads and unloads nothing', () => {
  const w = make({ cfg: { ...wantAll, cap: vertices(400) }, defs: row(12) });
  run(w.loader, at(600), 40);
  const before = w.log.length;
  for (let i = 0; i < 200; i++) run(w.loader, at(i % 2 ? 590 : 610), 1);
  assert.deepEqual(w.log.slice(before), []);
});

test('nothing within nearM of the focus is put out, whoever is waiting', () => {
  const w = make({ cfg: { loadM: 1e5, keepM: 1e5, nearM: 1e4, swapM: 0, cap: vertices(400) }, defs: row(12) });
  run(w.loader, at(50), 20);
  run(w.loader, at(850), 20);
  assert.deepEqual(w.loader.loadedIds(), ['d0', 'd1', 'd2', 'd3']);
});

test('a road near the focus is built before a building that is nearer still', () => {
  const defs = [
    { id: 'a-house', bounds: { minX: 0, maxX: 100, minZ: 0, maxZ: 100 }, cost: 100 },
    { id: 'b-road', bounds: { minX: 120, maxX: 220, minZ: 0, maxZ: 100 }, cost: 100, ground: true },
  ];
  const w = make({ cfg: { ...wantAll, cap: vertices(100) }, defs });
  run(w.loader, at(50), 10);
  assert.deepEqual(w.loader.loadedIds(), ['b-road']);
});

test('a side street beyond groundFirstM waits its turn: the buildings at hand come before it', () => {
  const defs = [
    { id: 'a-side-road', bounds: { minX: 400, maxX: 500, minZ: 0, maxZ: 100 }, cost: 100, ground: true },
    { id: 'b-house', bounds: { minX: 120, maxX: 220, minZ: 0, maxZ: 100 }, cost: 100 },
    { id: 'c-road', bounds: { minX: 0, maxX: 100, minZ: 0, maxZ: 100 }, cost: 100, ground: true },
  ];
  const w = make({ cfg: { ...wantAll, groundFirstM: 200, cap: vertices(1000) }, defs });
  run(w.loader, at(50), 1);
  assert.deepEqual(w.loader.wantedIds(), ['c-road', 'b-house', 'a-side-road']);
});

test('ensureLoaded gets room from a cap full of wanted districts', async () => {
  const w = make({ cfg: { ...wantAll, cap: vertices(400) }, defs: row(12) });
  run(w.loader, at(50), 20);
  let done = false;
  w.loader.ensureLoaded(1150, 50).then(() => (done = true));
  run(w.loader, at(50), 20);
  await Promise.resolve();
  assert.ok(done);
  assert.equal(w.loader.state('d11'), 'loaded');
  assert.equal(w.loader.state('d0'), 'loaded', 'where he stands stays');
});

test('a drive from the Welcome sign to Oakey: the road underfoot is always there', () => {
  const roads = stripTiles(2300).map((t) => ({ id: t.id, bounds: { minX: t.x0, maxX: t.x1, minZ: t.z0, maxZ: t.z1 }, cost: 120e3, ground: true }));
  // as much again in buildings as the cap holds, all along the way, both sides
  const builds = Array.from({ length: 90 }, (_, i) => {
    const z = 3600 - Math.floor(i / 2) * 170;
    const x = i % 2 ? 300 + Math.max(0, -z) * 0.45 : -300 + Math.max(0, -z) * 0.3;
    return { id: `house-${i}`, bounds: { minX: x - 80, maxX: x + 80, minZ: z - 80, maxZ: z + 80 }, cost: 150e3 };
  });
  const w = make({ cfg: { loadM: 4828, keepM: 5633, lookAheadS: 8, stepsPerUpdate: 1, cellM: 128, groundFirstM: 200, cap: vertices(6.5e6) }, defs: [...roads, ...builds] });
  const path = [[-3, 2290], [-9, 636], [-9, -67], [113, -791], [472, -1462], [808, -2096], [1100, -2650], [1391, -3200], [1620, -3700], [1871, -4130]];
  const under = (x, z) => roads.find((r) => x >= r.bounds.minX && x < r.bounds.maxX && z >= r.bounds.minZ && z < r.bounds.maxZ);
  run(w.loader, { id: 'cat', x: -3, z: 3640, vx: 0, vz: 0 }, 600); // the wait at the sign
  const missing = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const [a, b] = [path[i], path[i + 1]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ux, uz] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    for (let m = 0; m < len; m += 0.6) {
      const [x, z] = [a[0] + ux * m, a[1] + uz * m]; // 0.6 m a frame: 36 m/s, faster than any car keeps up
      w.loader.update([{ id: 'cat', x, z, vx: ux * 36, vz: uz * 36 }]);
      const r = under(x, z);
      if (r && w.loader.state(r.id) !== 'loaded') missing.push(`${r.id}@${Math.round(z)}`);
    }
  }
  assert.deepEqual([...new Set(missing.map((s) => s.split('@')[0]))], [], `${missing.length} frames on bare ground`);
  assert.ok(w.loader.resident().vertices <= 6.5e6);
});
