// S2 parked cars (src/districts/s2LotCarSelect.ts): cars in the painted stalls of the car parks, clear of lamps, buildings, roads and the lot's edge, the same every time.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { inRing } from '../../src/world/buildingGen.ts';
import { isTownSquare } from '../../src/districts/s1Frontage.ts';
import { lotLampsIn } from '../../src/districts/s1LotSelect.ts';
import { tileOf, S2_IDS } from '../../src/districts/s2Frontage.ts';
import { withTraced } from '../../src/districts/s2Places.ts';
import { islandKeepouts, CAR_BUILDING_M, CAR_EDGE_M, CAR_ROAD_M, COLORS, KIND_LEN_M, KIND_SHARE, KIND_WID_M, ROW_PITCH_M, STALL_MID_M, STALL_W_M, VAN_COLOR, carCorners, lotCarsIn, roadDistance } from '../../src/districts/s2LotCarSelect.ts';
import { lotTreesIn } from '../../src/districts/s2LotTreeSelect.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lot = (id, ring, holes = []) => ({ id, k: 'parking', cls: 'surface', tags: {}, polys: [{ o: ring, h: holes }] });
const tile = { x0: -1000, x1: 1000, z0: -1000, z1: 1000 };
const O = { x: 0, z: 0 };
const cars = (areas, extra = {}) => lotCarsIn(tile, O, [{ areas }], extra.roads ?? [], extra.lamps ?? [], extra.keepClear ?? [], extra.keep ?? (() => true));

test('S2-W1 a plain lot gets cars in the painted stalls: on a stall middle along a row, a stall depth off the back-to-back line, nose to the line or away from it', () => {
  const list = cars([lot('a', [[0, 0], [120, 0], [120, 60], [0, 60]])]);
  assert.ok(list.length >= 20, `${list.length} cars`);
  // the longest edge runs along +x: a row is a line of constant z, u is x
  let toLine = 0;
  for (const c of list) {
    const stall = c.x / STALL_W_M - 0.5;
    assert.ok(Math.abs(stall - Math.round(stall)) < 0.06, `x ${c.x} is on a stall middle (to the jitter)`);
    const off = Math.abs(((c.z + ROW_PITCH_M / 2) % ROW_PITCH_M) - ROW_PITCH_M / 2);
    assert.ok(Math.abs(off - STALL_MID_M) < 0.3, `z ${c.z} is a stall depth off a back-to-back line (${off.toFixed(2)})`);
    // the car's long axis runs across the rows (along z), not along them
    assert.ok(Math.abs(Math.sin(c.yaw)) < 0.1, `yaw ${c.yaw}`);
    const nearestLine = Math.round(c.z / ROW_PITCH_M) * ROW_PITCH_M;
    const noseToLine = (nearestLine - c.z) * Math.cos(c.yaw) > 0;
    if (noseToLine) toLine++;
  }
  assert.ok(toLine / list.length > 0.55 && toLine / list.length < 0.9, `most cars are nose in: ${toLine} of ${list.length}`);
});

test('S2-W2 every car is wholly inside its lot and clear of holes, buildings, roads, lamps and whatever the district keeps clear', () => {
  const ring = [[0, 0], [120, 0], [120, 80], [0, 80]];
  const hole = [[40, 20], [60, 20], [60, 40], [40, 40]];
  const building = { id: 'b', k: 'building', cls: '', tags: {}, polys: [{ o: [[80, 30], [95, 30], [95, 50], [80, 50]], h: [] }] };
  const roads = [{ ways: [{ pts: [[0, 66], [120, 66]] }] }];
  const lamps = [{ x: 30, z: 36, yaw: 0 }];
  const keepClear = [{ x: 20, z: 18, len: 5.4, wid: 2.6, yaw: 0 }, { x: 100, z: 10, radius: 3 }];
  const list = cars([lot('a', ring, [hole]), building], { roads, lamps, keepClear });
  assert.ok(list.length > 20);
  for (const c of list) {
    for (const [qx, qz] of carCorners(c.x, c.z, c.yaw, KIND_LEN_M[c.kind], KIND_WID_M[c.kind])) {
      assert.ok(inRing([qx, qz], ring) && !inRing([qx, qz], hole), 'a corner inside the lot, outside the hole');
      assert.ok(qx >= CAR_EDGE_M - 1e-6 && qx <= 120 - CAR_EDGE_M + 1e-6 && qz >= CAR_EDGE_M - 1e-6 && qz <= 80 - CAR_EDGE_M + 1e-6, 'a corner clear of the edge');
      assert.ok(!(qx > 80 && qx < 95 && qz > 30 && qz < 50), 'a corner outside the building');
    }
    assert.ok(roadDistance(roads, c.x, c.z) >= CAR_ROAD_M, 'clear of the road');
    assert.ok(Math.hypot(c.x - 30, c.z - 36) >= 0.6 + 2, 'clear of the lamp pole');
    for (const [qx, qz] of carCorners(c.x, c.z, c.yaw, KIND_LEN_M[c.kind], KIND_WID_M[c.kind])) assert.ok(!(qx > 20 - 2.7 && qx < 20 + 2.7 && qz > 18 - 1.3 && qz < 18 + 1.3), 'off the island (a 5.4 x 2.6 m box at 20, 18)');
    assert.ok(Math.hypot(c.x - 100, c.z - 10) >= 3, 'off the keep-clear disc');
    const toBuilding = Math.max(80 - c.x, c.x - 95, 30 - c.z, c.z - 50);
    assert.ok(toBuilding >= 1.5, `${toBuilding.toFixed(1)} m from the building: ${CAR_BUILDING_M} m between the middle of the car and the wall`);
  }
});

test('S2-W3 lots under 600 m2, lots of another district and lots outside the tile get none, and the order does not matter', () => {
  const small = lot('s', [[0, 0], [20, 0], [20, 20], [0, 20]]);
  const big = lot('b', [[0, 0], [100, 0], [100, 50], [0, 50]]);
  assert.equal(cars([small]).length, 0);
  assert.equal(cars([big], { keep: () => false }).length, 0);
  assert.equal(lotCarsIn({ x0: 500, x1: 600, z0: 0, z1: 100 }, O, [{ areas: [big] }], [], [], [], () => true).length, 0);
  const other = lot('c', [[200, 0], [300, 0], [300, 50], [200, 50]]);
  assert.deepEqual(cars([big, other]), lotCarsIn(tile, O, [{ areas: [other] }, { areas: [big] }], [], [], [], () => true));
});

test('S2-W3b a lot over the edge of the map is parked and lit by the tile that holds its middle, and by no other', () => {
  const over = lot('e', [[-30, 0], [90, 0], [90, 60], [-30, 60]]); // its first corner is west of every tile there is
  const [east, next] = [{ x0: 0, x1: 500, z0: -100, z1: 100 }, { x0: 500, x1: 900, z0: -100, z1: 100 }];
  const at = (t) => [lotCarsIn(t, O, [{ areas: [over] }], [], [], [], () => true).length, lotLampsIn(t, O, [{ areas: [over] }], () => true).length];
  assert.ok(at(east)[0] >= 20 && at(east)[1] > 0, `${at(east)}`);
  assert.deepEqual(at(next), [0, 0]);
});

test('S2-W4 the mix of bodies and colours is a car park\'s: mostly sedans and SUVs, a few cargo vans (always white), mostly white, grey and black paint', () => {
  const list = cars([lot('a', [[0, 0], [400, 0], [400, 200], [0, 200]])]);
  assert.ok(list.length > 400, `${list.length} cars`);
  const kinds = [0, 0, 0];
  const colors = new Map();
  for (const c of list) {
    kinds[c.kind]++;
    colors.set(c.color, (colors.get(c.color) ?? 0) + 1);
    if (c.kind === 2) assert.equal(c.color, VAN_COLOR);
    else assert.ok(COLORS.includes(c.color));
  }
  for (let k = 0; k < 3; k++) assert.ok(Math.abs(kinds[k] / list.length - KIND_SHARE[k]) < 0.06, `kind ${k}: ${(kinds[k] / list.length).toFixed(2)} of the cars`);
  const neutral = (colors.get(COLORS[0]) ?? 0) + (colors.get(COLORS[1]) ?? 0) + (colors.get(COLORS[2]) ?? 0) + (colors.get(VAN_COLOR) ?? 0);
  assert.ok(neutral / list.length > 0.6, `${neutral} of ${list.length} white, grey or black`);
});

test('S2-W5 the real Town Square: well over a thousand cars in the two districts, all in a legal place, the same every time', () => {
  const read = (dir) => ['e+00_n-01', 'e+00_n-02', 'e-01_n-01', 'e-01_n-02'].map((c) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'osm', dir, 'south', `${c}.json`), 'utf8')));
  const areas = [...read('areas'), { areas: withTraced([]) }]; // as the district reads them: the traced footprints (s2Places.ts) ride with the OSM ones
  const roads = read('chunks');
  let total = 0;
  for (let i = 0; i < S2_IDS.length; i++) {
    const t = tileOf(i);
    const o = { x: (t.x0 + t.x1) / 2, z: (t.z0 + t.z1) / 2 };
    const lamps = lotLampsIn(t, o, areas, isTownSquare);
    const islands = islandKeepouts(lotTreesIn(t, o, areas, roads, lamps, isTownSquare));
    const list = lotCarsIn(t, o, areas, roads, lamps, islands, isTownSquare);
    assert.deepEqual(list, lotCarsIn(t, o, areas, roads, lamps, islands, isTownSquare), 'deterministic');
    // no car stands on a tree's island: no corner of either inside the other
    for (const c of list) {
      const car = carCorners(c.x, c.z, c.yaw, KIND_LEN_M[c.kind], KIND_WID_M[c.kind]);
      for (const k of islands) {
        if (Math.hypot(k.x - c.x, k.z - c.z) > 8) continue;
        const island = carCorners(k.x, k.z, Math.PI / 2 - k.yaw, k.len, k.wid);
        assert.ok(!car.some((p) => inRing(p, island)) && !island.some((p) => inRing(p, car)), 'clear of every island');
      }
    }
    total += list.length;
    for (const c of list) {
      assert.ok(roadDistance(roads, c.x + o.x, c.z + o.z) >= CAR_ROAD_M, 'clear of every road');
      assert.ok(lamps.every((l) => Math.hypot(l.x - c.x, l.z - c.z) >= 0.6), 'clear of every lamp');
      assert.ok(c.kind >= 0 && c.kind <= 2 && Number.isFinite(c.yaw));
    }
  }
  assert.ok(total >= 1200 && total <= 1900, `${total} cars: the two districts as the game builds them (1,485 on 12-21 with the tree islands kept clear: the far-car list gains this many)`);
});

test('S2-W6 the choosing half is pure, the building half uses the car kit (no new model, no picture) and the district plants them', () => {
  for (const f of ['s2LotCarSelect.ts', 's2LotCars.ts']) {
    const src = fs.readFileSync(path.join(ROOT, 'src', 'districts', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const bad of [/document\./, /Math\.random/, /Date\.now/, /performance\./, /OffscreenCanvas/, /CanvasTexture/, f === 's2LotCarSelect.ts' ? /from 'three'/ : /(?!)/]) assert.ok(!bad.test(src), `${bad} in ${f}`);
  }
  const planter = fs.readFileSync(path.join(ROOT, 'src', 'districts', 's2LotCars.ts'), 'utf8');
  assert.match(planter, /getCarGeos\(\)/, 'the Strip\'s own car kit');
  const district = fs.readFileSync(path.join(ROOT, 'src', 'districts', 's2TownSquare.district.ts'), 'utf8');
  assert.match(district, /const lotCars = lotCarsIn\([\s\S]*plantLotCars\(b, lotCars\)/, 'the district plants them');
  assert.match(district, /islandKeepouts\(lotTrees\)/, 'and keeps them off the tree islands');
});

test('S2-W7 every parked car is a REAL car: a far car of the game\'s list that [G] takes (no lookalike), and a district\'s cars leave the list when it unloads', async () => {
  const { createResourceScope } = await import('../../src/streaming/resources.ts');
  // the scope runs what a district registered outside itself exactly once, when the district is unloaded (and again is a no-op)
  const scope = createResourceScope();
  const ran = [];
  scope.onDispose(() => ran.push('first'));
  scope.onDispose(() => ran.push('second'));
  assert.deepEqual(ran, []);
  scope.dispose();
  scope.dispose();
  assert.deepEqual(ran, ['first', 'second']);
  // the planter: one far car per car (parked, so a driven car meets it like the Strip's parked cars), the full car stands where it stood, its box leaves the world when it is taken
  const src = fs.readFileSync(path.join(ROOT, 'src', 'districts', 's2LotCars.ts'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.match(src, /makeFarCar\(farKindShared\(c\.kind, c\.color\), c\.color, src, true\)/, 'each car is a parked far car of the shared kit\'s kind and colour');
  assert.match(src, /const real = far\.filter\(\(f\) => f !== null\);\s*if \(real\.length\) registerDistrictFarCars\(b, real\)/, 'in the game\'s far-car list, in world metres');
  // the one exception: up on the open deck of a car park, where nobody can walk. Those are drawn only for a camera above the deck, and nothing but garageTops.ts makes one
  assert.match(src, /if \(c\.y !== undefined\) \{\s*far\.push\(null\)/);
  assert.match(src, /c\.y === undefined \|\| cy > c\.y/);
  const raised = fs.readdirSync(path.join(ROOT, 'src', 'districts')).filter((f) => /cars\.push\(\{ \.\.\.c, y: /.test(fs.readFileSync(path.join(ROOT, 'src', 'districts', f), 'utf8')));
  assert.deepEqual(raised, ['garageTops.ts']);
  assert.match(src, /b\.toWorld\(c\.x, 0, c\.z, at\)/, 'at its world place');
  assert.match(src, /f\.hide = \(\) =>/, 'taken: the instance and the box go');
  assert.match(src, /if \(f\) f\.hidden = !drawn/, 'a car that is not drawn is not there to take');
  const pool = fs.readFileSync(path.join(ROOT, 'src', 'world', 'carPool.ts'), 'utf8');
  assert.match(pool, /export function registerDistrictFarCars/, 'the list has a district door');
  assert.match(pool, /scene = b\.hostScene/, 'a taken car is added to the real scene, not to a district\'s local one');
});
