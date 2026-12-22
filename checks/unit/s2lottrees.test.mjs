// S2 car-park trees (src/districts/s2LotTreeSelect.ts): islands on the painted double-row lines of the lots, clear of lamps, buildings and roads.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { inRing } from '../../src/world/buildingGen.ts';
import { isTownSquare } from '../../src/districts/s1Frontage.ts';
import { lotLampsIn } from '../../src/districts/s1LotSelect.ts';
import { tileOf, S2_IDS } from '../../src/districts/s2Frontage.ts';
import { ISLAND_STEP_U_M, ROW_PITCH_M, TREE_BUILDING_M, TREE_EDGE_M, TREE_LAMP_M, TREE_ROAD_M, lotTreesIn, roadDistance } from '../../src/districts/s2LotTreeSelect.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lot = (id, ring, holes = []) => ({ id, k: 'parking', cls: 'surface', tags: {}, polys: [{ o: ring, h: holes }] });
const tile = { x0: -1000, x1: 1000, z0: -1000, z1: 1000 };

test('S2-T1 a plain rectangular lot gets islands on its double-row lines, a stall-pair multiple apart, staggered row to row', () => {
  const ring = [[0, 0], [100, 0], [100, 50], [0, 50]];
  const trees = lotTreesIn(tile, { x: 0, z: 0 }, [{ areas: [lot('a', ring)] }], [], [], () => true);
  assert.ok(trees.length >= 6, `${trees.length} trees`);
  // the longest edge runs along +x, so a row is a line of constant z (a multiple of the row pitch) and u is x
  for (const t of trees) {
    assert.ok(Math.abs(t.z / ROW_PITCH_M - Math.round(t.z / ROW_PITCH_M)) < 1e-6, `z ${t.z}`);
    assert.ok(Math.abs(t.yaw) < 1e-9);
  }
  const rows = new Map();
  for (const t of trees) rows.set(Math.round(t.z), [...(rows.get(Math.round(t.z)) ?? []), t.x].sort((p, q) => p - q));
  for (const xs of rows.values()) for (let i = 1; i < xs.length; i++) assert.ok(Math.abs(xs[i] - xs[i - 1] - ISLAND_STEP_U_M) < 1e-6, 'one island every step along a row');
  const firsts = [...rows.entries()].sort((p, q) => p[0] - q[0]).map(([, xs]) => xs[0]);
  assert.ok(Math.abs(firsts[1] - firsts[0]) > 1, 'the next row starts half a step along');
});

test('S2-T2 nothing stands near a lot edge, in a hole, near a building, a road or a lamp', () => {
  const ring = [[0, 0], [120, 0], [120, 80], [0, 80]];
  const hole = [[40, 20], [60, 20], [60, 40], [40, 40]];
  const building = { id: 'b', k: 'building', cls: '', tags: {}, polys: [{ o: [[80, 30], [95, 30], [95, 50], [80, 50]], h: [] }] };
  const roads = [{ ways: [{ pts: [[0, 60], [120, 60]] }] }];
  const lamps = [{ x: 30, z: 36, yaw: 0 }];
  const trees = lotTreesIn(tile, { x: 0, z: 0 }, [{ areas: [lot('a', ring, [hole]), building] }], roads, lamps, () => true);
  assert.ok(trees.length > 0);
  for (const t of trees) {
    assert.ok(inRing([t.x, t.z], ring) && !inRing([t.x, t.z], hole), 'inside the lot, outside the hole');
    assert.ok(t.x >= TREE_EDGE_M && t.x <= 120 - TREE_EDGE_M && t.z >= TREE_EDGE_M && t.z <= 80 - TREE_EDGE_M, 'clear of the edge');
    assert.ok(roadDistance(roads, t.x, t.z) >= TREE_ROAD_M, 'clear of the road');
    assert.ok(Math.hypot(t.x - 30, t.z - 36) >= TREE_LAMP_M, 'clear of the lamp');
    assert.ok(!(t.x > 80 - TREE_BUILDING_M && t.x < 95 + TREE_BUILDING_M && t.z > 30 - TREE_BUILDING_M && t.z < 50 + TREE_BUILDING_M), 'clear of the building');
  }
});

test('S2-T3 lots under 600 m2, lots of another district and lots outside the tile get none, and the order does not matter', () => {
  const small = lot('s', [[0, 0], [20, 0], [20, 20], [0, 20]]);
  const big = lot('b', [[0, 0], [100, 0], [100, 50], [0, 50]]);
  assert.equal(lotTreesIn(tile, { x: 0, z: 0 }, [{ areas: [small] }], [], [], () => true).length, 0);
  assert.equal(lotTreesIn(tile, { x: 0, z: 0 }, [{ areas: [big] }], [], [], () => false).length, 0);
  assert.equal(lotTreesIn({ x0: 500, x1: 600, z0: 0, z1: 100 }, { x: 0, z: 0 }, [{ areas: [big] }], [], [], () => true).length, 0);
  const other = lot('c', [[200, 0], [300, 0], [300, 50], [200, 50]]);
  const a = lotTreesIn(tile, { x: 0, z: 0 }, [{ areas: [big, other] }], [], [], () => true);
  const b = lotTreesIn(tile, { x: 0, z: 0 }, [{ areas: [other] }, { areas: [big] }], [], [], () => true);
  assert.deepEqual(a, b);
});

test('S2-T4 the real Town Square: a few hundred trees in the two districts, all legal, the same every time', () => {
  const read = (dir) => ['e-01_n-01', 'e-01_n-02', 'e+00_n-01', 'e+00_n-02'].map((c) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'osm', dir, 'south', `${c}.json`), 'utf8')));
  const areas = read('areas');
  const roads = read('chunks');
  let total = 0;
  for (let i = 0; i < S2_IDS.length; i++) {
    const t = tileOf(i);
    const o = { x: (t.x0 + t.x1) / 2, z: (t.z0 + t.z1) / 2 };
    const lamps = lotLampsIn(t, o, areas, isTownSquare);
    const trees = lotTreesIn(t, o, areas, roads, lamps, isTownSquare);
    assert.deepEqual(trees, lotTreesIn(t, o, areas, roads, lamps, isTownSquare), 'deterministic');
    total += trees.length;
    for (const tr of trees) {
      assert.ok(roadDistance(roads, tr.x + o.x, tr.z + o.z) >= TREE_ROAD_M, 'clear of every road');
      assert.ok(lamps.every((l) => Math.hypot(l.x - tr.x, l.z - tr.z) >= TREE_LAMP_M), 'clear of every lamp');
      assert.ok(tr.seed >= 0 && tr.seed < 1000);
    }
  }
  assert.ok(total >= 150 && total <= 600, `${total} trees`);
});

test('S2-T5 the choosing half is pure and the building half draws no picture', () => {
  for (const f of ['s2LotTreeSelect.ts', 's2LotTrees.ts']) {
    const src = fs.readFileSync(path.join(ROOT, 'src', 'districts', f), 'utf8');
    for (const bad of [/document\./, /Math\.random/, /Date\.now/, /performance\./, /OffscreenCanvas/, /CanvasTexture/, f === 's2LotTreeSelect.ts' ? /from 'three'/ : /(?!)/]) assert.ok(!bad.test(src), `${bad} in ${f}`);
  }
  const district = fs.readFileSync(path.join(ROOT, 'src', 'districts', 's2TownSquare.district.ts'), 'utf8');
  assert.match(district, /const lotTrees = lotTreesIn\(/, 'the district chooses them');
  assert.match(district.replace(/\r/g, ''), /plantLotTrees\(b, lotTrees\)/, 'and plants them');
});
