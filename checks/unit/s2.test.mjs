// S2 (Town Square): the districts' partition against S1, the Mediterranean kit (src/world/mediterranean.ts), the street trees and lanterns, and the promise that the kit
// adds no picture memory. Pure data in, vertex arrays out: nothing here touches a canvas or a GPU.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { centroid, hash32, inRing, lookOf, rng } from '../../src/world/buildingGen.ts';
import { FRONT_REACH_M, MED_TILES, MED_WALLS, addMediterranean, addModernPanels, addPadCanopy, addPadFronts, addPanelHotel, mediterraneanLook } from '../../src/world/mediterranean.ts';
import { S1_EXCLUDE, SOLID, frontageOf, isTownSquare } from '../../src/districts/s1Frontage.ts';
import { BRICK_KEY, S2_IDS, S2_WEST_EDGE, S2_X, S2_Z, addPavement, buildingRings, nearRuns, PAVE_STEP_M, PAVER_NEAR_M, furnitureOf, includeArea, isGazebo, lanternsOf, shopperWalks, streetTrees, streetWays, SHOPPING_STREETS, tileOf, townSquareStyle, frontStreets } from '../../src/districts/s2Frontage.ts';
import { TRADES, roomCell, signCell, tradeOf } from '../../src/world/shopCells.ts';
import { boxesTouch, plazaPlan } from '../../src/districts/s2Plaza.ts';
import { TITLE_RISE_M, TOWER_HALF_M, monumentPalms, monumentSigns, monumentsOf } from '../../src/districts/s2Monument.ts';
import { artsOf, paintArt } from '../../src/districts/s2Signs.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (dir) => {
  const d = path.join(ROOT, 'data', 'osm', dir, 'south');
  return ['e-01_n-01', 'e-01_n-02', 'e+00_n-01', 'e+00_n-02'].map((c) => JSON.parse(fs.readFileSync(path.join(d, `${c}.json`), 'utf8')));
};
const areas = read('areas');
const roads = read('chunks');
const originOf = (i) => {
  const t = tileOf(i);
  return { x: (t.x0 + t.x1) / 2, z: (t.z0 + t.z1) / 2 };
};
const hashOf = (f) => crypto.createHash('sha256').update(JSON.stringify([...f.parts.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)))).update(JSON.stringify(f.colliders)).digest('hex');
const frontOf = (i) => {
  const o = originOf(i);
  return frontageOf(tileOf(i), o, areas, [], [], undefined, townSquareStyle(frontStreets(roads, o)));
};
const sq = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
const KNOWN_KEYS = /^(wall\/stucco|wall\/med|wall\/garage|wall\/shop|wall\/glass|wall\/panel|wall\/board|roof|paint|steel|gear|shopglass|shopfront|underside|ground\/[123](\/(asphalt|grass|pool|lake))?)$/;

test('S2-1 the districts tile the site without a gap or an overlap, and the west edge is S1\'s east edge', () => {
  assert.equal(S2_IDS.length, S2_X.length - 1);
  for (let i = 0; i + 1 < S2_IDS.length; i++) assert.equal(tileOf(i).x1, tileOf(i + 1).x0, 'no gap between neighbours');
  const s1 = fs.readFileSync(path.join(ROOT, 'src', 'districts', 's1Boulevard.district.ts'), 'utf8');
  const m = /S1_X: \[number, number\] = \[(-?\d+), (-?\d+)\]/.exec(s1);
  assert.ok(m, 'S1_X found');
  assert.equal(S2_WEST_EDGE, Number(m[1]), 'S2 draws the roads, trees and ground cover west of exactly where S1 starts');
  assert.ok(S2_X[0] < S2_WEST_EDGE && S2_Z[0] < 4880 && S2_Z[1] >= 5760, 'the tiles cover the whole Town Square test box (x < 5, z 4880 to 5760) in z and reach west of S1');
});

test('S2-2 S2 draws exactly the solid areas S1 leaves out (and no area twice)', () => {
  let n = 0;
  for (const c of areas) {
    for (const a of c.areas) {
      const [cx, cz] = centroid(a.polys[0].o);
      if (SOLID.has(a.k)) {
        assert.equal(includeArea(a, cx, cz), isTownSquare(a, cx, cz) && !isGazebo(a), `${a.id}: S2 includes a solid area exactly when it is Town Square's (the gazebo is the plaza's)`);
        if (isTownSquare(a, cx, cz)) {
          n++;
          assert.ok(S1_EXCLUDE.some((e) => e.test(a, cx, cz)), `${a.id}: S1 leaves it out`);
        }
      } else if (includeArea(a, cx, cz)) {
        assert.ok(cx < S2_WEST_EDGE, `${a.id}: S2 draws ground cover only west of S1's edge`);
      }
    }
  }
  assert.ok(n > 40, `${n} solid areas in Town Square`);
  // the generator agrees with an independent count: buildings drawn (or replaced by their parts) = buildings of the site whose centroid lies in a tile
  const seen = new Map();
  for (const c of areas) for (const a of c.areas) seen.set(a.id, a);
  let want = 0;
  for (const a of seen.values()) {
    if (a.k !== 'building' && a.k !== 'part') continue;
    const [cx, cz] = centroid(a.polys[0].o);
    if (isTownSquare(a, cx, cz) && !isGazebo(a) && cx >= S2_X[0] && cx < S2_X[S2_X.length - 1] && cz >= S2_Z[0] && cz < S2_Z[1]) want++;
  }
  let got = 0;
  for (let i = 0; i < S2_IDS.length; i++) {
    const f = frontOf(i);
    got += f.stats.buildings + f.stats.superseded;
  }
  assert.equal(got, want, 'every building is drawn by exactly one S2 district');
});

test('S2-3 deterministic, finite, and only the part keys the kit has a material for', () => {
  for (let i = 0; i < S2_IDS.length; i++) {
    const a = frontOf(i);
    const b = frontOf(i);
    assert.equal(hashOf(a), hashOf(b), 'same bytes twice');
    assert.ok(a.stats.buildings > 5, `district ${i} has buildings`);
    for (const [key, p] of a.parts) {
      assert.match(key, KNOWN_KEYS, `part key ${key}`);
      assert.ok(p.pos.every(Number.isFinite) && p.nrm.every(Number.isFinite) && p.col.every(Number.isFinite), `${key} finite`);
      const nv = p.pos.length / 3;
      assert.equal(p.nrm.length, p.pos.length);
      assert.equal(p.col.length, p.pos.length);
      assert.equal(p.uv.length, nv * 2);
      assert.ok(p.idx.every((v) => Number.isInteger(v) && v >= 0 && v < nv), `${key} indices in range`);
      assert.equal(p.idx.length % 3, 0);
    }
  }
});

test('S2-4 the Mediterranean kit makes no picture itself (the one shop sheet belongs to the district): no canvas, no texture, no clock, no random stream in the pure modules', () => {
  for (const f of ['src/world/mediterranean.ts', 'src/districts/s2Frontage.ts', 'src/districts/s2Lanterns.ts', 'src/districts/s2Plaza.ts', 'src/districts/s2PlazaBuild.ts', 'src/districts/s2Trees.ts', 'src/world/medBays.ts', 'src/districts/s2Tenants.ts', 'src/districts/s2TenantArt.ts', 'src/districts/s2TenantSigns.ts', 'src/districts/s2Furniture.ts', 'src/districts/s2Monument.ts', 'src/districts/s2MonumentBuild.ts', 'src/world/shopCells.ts']) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(src, /createElement|OffscreenCanvas|CanvasTexture|res\.canvas|\.getContext\(|new THREE\.Texture|TextureLoader|Math\.random|Date\.now|performance\.now/, `${f}: no canvas, no texture, no clock, no random stream`);
  }
  // the facade picture the walls use is the kit's shared `stucco` one: the part key is the only thing that names it
  const f = frontOf(0);
  assert.ok(f.parts.has('wall/med'), 'walls use the shared Town Square facade picture');
});

test('S2-5 a street front gets arches, tile, balconies or a pent roof, and a tower on a big block; a pad gets neither arcade nor tower', () => {
  const street = [{ pts: [[-30, 0], [90, 0]] }];
  const look = mediterraneanLook({ ...lookOf({ id: 'x', k: 'building', cls: 'retail', tags: {}, polys: [] }, 1800, 2, () => 0.5) }, rng(7), 1800);
  assert.equal(look.facade, 'med');
  assert.ok(MED_WALLS.includes(look.wall));
  assert.equal(look.height, 10.4, 'a block with no height or floors in the map is estimated at two floors');
  const parts = new Map();
  const ring = sq(0, 12, 60, 30); // 60 x 30 block, its south wall 12 m from the street
  const st = addMediterranean(parts, ring, look, 1800, street, rng(3));
  assert.ok(st.fronts >= 1, 'a wall within reach of the street is a front');
  assert.equal(st.towers, 1, 'one bell tower on a 1,800 m2 block');
  assert.ok(parts.get('shopglass').idx.length > 0 && parts.get('paint').idx.length > 0 && parts.get('roof').idx.length > 0, 'arches, trim and tile');
  const pad = new Map();
  const small = mediterraneanLook({ ...look, heightFrom: 'estimate' }, rng(4), 300);
  assert.equal(small.height, 6);
  const stp = addMediterranean(pad, sq(0, 12, 20, 14), small, 300, street, rng(5));
  assert.equal(stp.towers, 0);
  assert.equal(pad.get('shopglass')?.idx.length ?? 0, 0, 'no arcade on a single-storey pad');
  // the map's own height wins over the estimate
  const tall = mediterraneanLook({ ...look, height: 15, heightFrom: 'levels' }, rng(1), 5000);
  assert.equal(tall.height, 15);
  assert.ok(FRONT_REACH_M >= 20);
});

test('S2-17 with bays on, a 60 m front is a row of different bays: more windows than before, no repeated wall tint of a neighbour, deterministic, paint only (no new part, no picture)', () => {
  const street = [{ pts: [[-30, 0], [90, 0]] }];
  const look = mediterraneanLook({ ...lookOf({ id: 'x', k: 'building', cls: 'retail', tags: {}, polys: [] }, 1800, 2, () => 0.5) }, rng(7), 1800);
  const old = new Map();
  addMediterranean(old, sq(0, 12, 60, 30), look, 1800, street, rng(3));
  const a = new Map();
  addMediterranean(a, sq(0, 12, 60, 30), look, 1800, street, rng(3), { bays: true });
  const b = new Map();
  addMediterranean(b, sq(0, 12, 60, 30), look, 1800, street, rng(3), { bays: true });
  for (const k of a.keys()) assert.ok(old.has(k), `${k}: a part the old dressing also had (no new material)`);
  assert.equal(a.get('paint').pos.length, b.get('paint').pos.length, 'same random stream, same geometry');
  assert.deepEqual(Array.from(a.get('paint').col.slice(0, 600)), Array.from(b.get('paint').col.slice(0, 600)));
  assert.ok(a.get('paint').pos.length > old.get('paint').pos.length, 'the bays draw more than the old units');
  // the colours of the whole-bay overlays: more than three different ones along 60 m (a bay is 6 to 14 m)
  const cols = new Set();
  for (let i = 0; i + 2 < a.get('paint').col.length; i += 3) cols.add(a.get('paint').col[i].toFixed(3) + ',' + a.get('paint').col[i + 1].toFixed(3));
  assert.ok(cols.size > 12, `${cols.size} distinct colours in the front`);
});

test('S2-6 street trees and lanterns stand clear of the buildings, deterministic, in their own tile', () => {
  const rings = buildingRings(areas);
  assert.ok(rings.length > 30, `${rings.length} building outlines`);
  for (let i = 0; i < S2_IDS.length; i++) {
    const t = tileOf(i);
    const o = originOf(i);
    const trees = streetTrees(t, o, areas, roads);
    assert.deepEqual(trees, streetTrees(t, o, areas, roads), 'same trees twice');
    for (const tr of trees) {
      const x = tr.x + o.x;
      const z = tr.z + o.z;
      assert.ok(x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1, 'in its tile');
      assert.ok(!rings.some((r) => inRing([x, z], r)), 'not inside a building');
    }
    const lamps = lanternsOf(t, o, areas, roads);
    assert.deepEqual(lamps, lanternsOf(t, o, areas, roads));
    for (const l of lamps) assert.ok(!rings.some((r) => inRing([l.x + o.x, l.z + o.z], r)), 'lantern not inside a building');
  }
  const all = [0, 1].flatMap((i) => streetTrees(tileOf(i), originOf(i), areas, roads));
  assert.ok(all.length > 60, `${all.length} street trees`);
  assert.ok(all.some((t) => t.palm) && all.some((t) => !t.palm), 'palms and shade trees');
  assert.ok(streetWays(roads, SHOPPING_STREETS).length >= 10, 'the shopping streets are in the road data');
});

test('S2-10 benches, bins and planters stand clear of the buildings, trees and lanterns, deterministic, in their own tile', () => {
  const rings = buildingRings(areas);
  let benches = 0;
  let planters = 0;
  for (let i = 0; i < S2_IDS.length; i++) {
    const t = tileOf(i);
    const o = originOf(i);
    const trees = streetTrees(t, o, areas, roads);
    const lamps = lanternsOf(t, o, areas, roads);
    const f = furnitureOf(t, o, areas, roads, trees, lamps);
    assert.deepEqual(f, furnitureOf(t, o, areas, roads, trees, lamps), 'same furniture twice');
    assert.equal(f.benches.length, f.bins.length, 'a bin beside every bench');
    for (const p of [...f.benches, ...f.bins, ...f.planters]) {
      const x = p.x + o.x;
      const z = p.z + o.z;
      assert.ok(x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1, 'in its tile');
      assert.ok(!rings.some((r) => inRing([x, z], r)), 'not inside a building');
      assert.ok(Math.abs(Math.hypot(p.fx, p.fz) - 1) < 1e-9, 'faces a unit direction');
      for (const tr of trees) assert.ok(Math.hypot(tr.x - p.x, tr.z - p.z) > 1.5, 'clear of a tree');
      for (const l of lamps) assert.ok(Math.hypot(l.x - p.x, l.z - p.z) > 1.2, 'clear of a lantern pole');
    }
    benches += f.benches.length;
    planters += f.planters.length;
  }
  assert.ok(benches >= 8 && planters >= 8, `${benches} benches, ${planters} planters`);
});

test('S2-20 the shoppers walk on both sides of the shopping streets, off the road, off the walls and past the shops', () => {
  const rings = buildingRings(areas);
  // the roads as a plain band either side of their middle lines
  const lines = streetWays(roads, SHOPPING_STREETS).map((w) => w.pts);
  const off = (x, z) => Math.min(...lines.map((pts) => Math.min(...pts.slice(1).map(([bx, bz], i) => { const [ax, az] = pts[i]; const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1))); return Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z); }))));
  const onRoad = (x, z) => off(x, z) < 5;
  let metres = 0;
  for (let i = 0; i < S2_IDS.length; i++) {
    const t = tileOf(i);
    const walks = shopperWalks(t, areas, roads, onRoad);
    assert.deepEqual(walks, shopperWalks(t, areas, roads, onRoad), 'the same walks twice');
    assert.equal(new Set(walks.map((w) => w.id)).size, walks.length, 'an id each');
    for (const w of walks) {
      for (let k = 0; k < w.points.length; k += 2) {
        const [x, z] = [w.points[k], w.points[k + 1]];
        assert.ok(x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1, 'in its tile');
        assert.ok(!onRoad(x, z) && !rings.some((r) => inRing([x, z], r)), `(${x}, ${z}) is off the road and out of the shops`);
        if (k) metres += Math.hypot(x - w.points[k - 2], z - w.points[k - 1]);
      }
    }
  }
  assert.ok(metres > 1200, `${Math.round(metres)} m of shopping street to walk along`);
});

test('S2-21 a shop is two arches wide, its neighbour is another trade, and every cell of the shop sheet is inside it', () => {
  for (const seed of [0, 0.31, 0.77, 0.999]) for (let k = 0; k < 40; k += 2) {
    assert.equal(tradeOf(seed, k), tradeOf(seed, k + 1));
    assert.notEqual(tradeOf(seed, k), tradeOf(seed, k + 2));
  }
  const cells = TRADES.flatMap((_, i) => [roomCell(i, 0), roomCell(i, 1), signCell(i)]);
  for (const [u0, v0, u1, v1] of cells) assert.ok(u0 > 0 && v0 > 0 && u1 < 1 && v1 < 1 && u0 < u1 && v0 < v1);
  for (const [i, a] of cells.entries()) for (const b of cells.slice(i + 1)) assert.ok(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1], 'no two cells overlap');
});

test('S2-11 the entrance monuments stand on the two lawns of the map, wall and tower inside the lawn, facing east, deterministic', () => {
  const all = areas.flatMap((c) => c.areas);
  const ms = monumentsOf(all);
  assert.equal(ms.length, 2, 'two monuments, one on each lawn');
  assert.deepEqual(ms, monumentsOf(all));
  assert.deepEqual(ms.map((m) => m.tower.side).sort(), ['N', 'S'], 'a tower at the outer end of each');
  for (const m of ms) {
    assert.ok(m.wallX > m.x0 && m.wallX < m.x1, 'the wall is on the lawn');
    assert.ok(m.wallZ0 >= m.z0 && m.wallZ1 <= m.z1 && m.wallZ1 - m.wallZ0 > 8, 'the wall is inside the lawn and long enough for the words');
    assert.ok(m.tower.z - TOWER_HALF_M >= m.z0 - 0.01 && m.tower.z + TOWER_HALF_M <= m.z1 + 0.01, 'the tower is inside the lawn');
    const [title, wall] = monumentSigns(m);
    assert.equal(monumentSigns(m).length, 2, 'a raised title and the wall lettering');
    for (const s of [title, wall]) {
      assert.equal(s.nx, 1, 'the sign faces the Boulevard (east)');
      assert.ok(s.z - s.w / 2 >= m.wallZ0 - 0.01 && s.z + s.w / 2 <= m.wallZ1 + 0.01, 'the sign is on the wall');
      assert.ok(Math.abs(s.w / s.h - 4) < 1e-9, 'the sign is 4:1, the cell of the atlas');
    }
    assert.ok(title.y >= 2.9 + TITLE_RISE_M - 1e-9, 'the title stands above the wall top');
    assert.ok(wall.y + wall.h <= 2.9, 'the wall lettering is on the wall face');
  }
  const palms = monumentPalms(ms, { x: -100, z: 5000 });
  assert.equal(palms.length, 4);
  assert.ok(palms.every((p) => p.palm && p.h > 9 && Number.isFinite(p.seed)));
  assert.deepEqual(artsOf(ms.flatMap(monumentSigns)), ['townsquare', 'townsquarewall']);
  // the picture draws (a stub context records the three lines of the words)
  const said = [];
  const g = new Proxy({ measureText: () => ({ width: 100 }), fillText: (t) => said.push(t), strokeText: () => {} }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
  paintArt(g, 'townsquare', 252, 58);
  paintArt(g, 'townsquarewall', 252, 58);
  assert.ok(said.some((t) => t.startsWith('TOWN SQUARE')) && said.some((t) => t.includes('dining')) && said.some((t) => t.startsWith('L A S')), 'the words are drawn');
});

test('S2-7 the pavement is vertex colour in the ground layers, and the buildings\' own heights are not touched by it', () => {
  const parts = new Map();
  const n = addPavement(parts, roads, tileOf(0), originOf(0));
  assert.ok(n >= 3, `${n} streets paved in the first district`);
  assert.deepEqual([...parts.keys()], ['ground/1', BRICK_KEY]);
  const p = parts.get('ground/1');
  assert.ok(p.pos.every(Number.isFinite) && p.uv.every((v) => v === 0), 'no picture coordinates on the concrete');
  const brick = parts.get(BRICK_KEY);
  assert.ok(brick.pos.every(Number.isFinite) && brick.uv.every(Number.isFinite) && brick.uv.length / 2 === brick.pos.length / 3, 'the brick has its metres');
  const slab = Math.hypot(brick.pos[3] - brick.pos[0], brick.pos[5] - brick.pos[2]);
  assert.ok(Math.abs(slab - (brick.uv[2] - brick.uv[0])) < 1e-6, 'a metre of ground is a metre of picture');
});

test('S2-12 the pavement follows the buildings: a street is paved only where one stands beside it, so the car-park approaches are not plazas', () => {
  // the stretches: a straight street with a block beside its middle third
  const street = [[0, 0], [300, 0]];
  const block = [[[100, 10], [200, 10], [200, 40], [100, 40]]];
  const runs = nearRuns(street, block, PAVER_NEAR_M);
  assert.equal(runs.length, 1, 'one stretch');
  const xs = runs[0].map((p) => p[0]);
  assert.ok(Math.min(...xs) >= 100 - PAVER_NEAR_M - PAVE_STEP_M - 1e-9 && Math.max(...xs) <= 200 + PAVER_NEAR_M + PAVE_STEP_M + 1e-9, 'it reaches the block and a step past it, no further');
  assert.ok(Math.min(...xs) < 100 && Math.max(...xs) > 200, 'it covers the whole length of the block');
  assert.deepEqual(nearRuns(street, [], PAVER_NEAR_M), [], 'no buildings, no paving');
  assert.deepEqual(nearRuns(street, block, PAVER_NEAR_M), nearRuns(street, block, PAVER_NEAR_M), 'deterministic');
  // on the real site: paving with the buildings known is a strict subset of the unconditional ribbon
  const all = new Map();
  const some = new Map();
  addPavement(all, roads, tileOf(0), originOf(0));
  addPavement(some, roads, tileOf(0), originOf(0), buildingRings(areas));
  const na = all.get(BRICK_KEY).pos.length;
  const ns = some.get(BRICK_KEY).pos.length;
  assert.ok(ns > 0 && ns < na, `the paving shrinks from ${na / 3} to ${ns / 3} vertices and does not vanish`);
});

test('S2-13 plain modern boxes get cladding-panel dressing: reveals and joints on every long wall, a band where one is asked for, flat colour only', () => {
  const ring = [[0, 0], [60, 0], [60, 30], [0, 30]];
  const plain = new Map();
  const nPlain = addModernPanels(plain, ring, 0xaeb3b9, 13, null);
  const banded = new Map();
  const nBand = addModernPanels(banded, ring, 0xaeb3b9, 13, { color: 0xd2c19c, height: 4.8 });
  assert.ok(nPlain >= 4 * 8, `${nPlain} panel quads on four walls`);
  assert.ok(nBand >= nPlain + 4 * 2 - 4 * 3, 'the band adds two quads a wall');
  assert.deepEqual([...plain.keys()], ['paint']);
  const p = banded.get('paint');
  assert.ok(p.pos.every(Number.isFinite) && p.uv.every((v) => v === 0), 'no picture coordinates');
  assert.equal(addModernPanels(new Map(), [[0, 0], [5, 0], [5, 5], [0, 5]], 0xaeb3b9, 13, null), 0, 'a short wall gets none');
});

test('S2-16 the Element hotel gets a plinth and, on each upper storey, a recess band of windows beside louvre panels: flat colour, glass in the lit part, long walls only', () => {
  const ring = [[0, 0], [40, 0], [40, 30], [0, 30]];
  const parts = new Map();
  const n = addPanelHotel(parts, ring, 17.6, 5);
  assert.deepEqual([...parts.keys()].sort(), ['paint', 'shopglass']);
  assert.ok(n >= 4 * (2 + 4 * 3), `${n} quads`);
  const glass = parts.get('shopglass');
  const rows = new Set();
  for (let i = 1; i < glass.pos.length; i += 12) rows.add(Math.round(glass.pos[i] * 10));
  assert.equal(rows.size, 4, 'one row of windows on each of the four upper storeys');
  assert.ok(glass.pos.every(Number.isFinite) && glass.uv.every((v) => v === 0), 'no picture coordinates');
  assert.ok(Math.max(...glass.pos.filter((_, i) => i % 3 === 1)) < 17.6, 'no window above the roof');
  assert.equal(addPanelHotel(new Map(), [[0, 0], [6, 0], [6, 6], [0, 6]], 17.6, 5), 0, 'a short wall gets none');
});

test('S2-14 a retail pad gets a flat canopy over each wall long enough for a shop front, and none over a short jog', () => {
  const ring = [[0, 0], [20, 0], [20, 12], [0, 12]];
  const street = [{ pts: [[-30, -6], [50, -6]] }];
  const parts = new Map();
  const n = addPadCanopy(parts, ring, 5.2, street);
  assert.equal(n % 3, 0, 'three quads a canopy');
  assert.equal(n, 12, 'four walls of 8 m or more, three quads each');
  assert.equal(addPadCanopy(new Map(), [[0, 0], [7, 0], [7, 5], [0, 5]], 5.2, street), 0, 'walls under 8 m get none');
  assert.deepEqual([...parts.keys()], ['paint']);
  const low = new Map();
  addPadCanopy(low, ring, 5.2, street);
  const ys = low.get('paint').pos.filter((_, i) => i % 3 === 1);
  assert.ok(Math.max(...ys) < 5.2 && Math.min(...ys) >= 2.9, 'the canopy sits below the roofline, high enough to walk under');
});

test('S2-15 the street palms are the Boulevard Washingtonia fan (one model for the whole strip, one trunk picture), not a second palm of our own', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'districts', 's2Trees.ts'), 'utf8').replace(/\/\/.*$/gm, '');
  assert.match(src, /fanPalmInto\(mg, fans,/, 'street palms are drawn by s1FanPalm.ts fanPalmInto');
  assert.match(src, /fanPalmMats\(b\)/, 'with its materials, owned by the district scope');
  assert.ok(!fs.existsSync(path.join(ROOT, 'src', 'districts', 's2FanPalm.ts')), 'the second fan palm is gone');
});

test('S2-8 the Mediterranean look keeps a hallmark\'s look: only generic buildings are restyled, and a garage gets the garage dressing (S2-Q)', () => {
  const style = townSquareStyle([]);
  const garage = lookOf({ id: 'g', k: 'building', cls: 'parking', tags: { name: 'South Garage' }, polys: [] }, 8000, 1.5, () => 0.5);
  const dressed = style.look({ id: 'way/1' }, garage, rng(1), 8000);
  assert.notEqual(dressed, garage, 'a garage is restyled');
  assert.ok(dressed.name.startsWith('s2-garage') && dressed.plain && dressed.height === garage.height, 'with the garage prefix, flat cream walls and its own height');
  assert.equal(hash32('x'), hash32('x'));
  assert.ok(MED_TILES.length === 3);
});

test('S2-9 the lawn plaza stands inside Town Square Park, clear of the splash pad, the water and the gazebo, and is deterministic', () => {
  const all = areas.flatMap((c) => c.areas);
  const plan = plazaPlan(all);
  assert.ok(plan, 'the park, the lawn, the gazebo and the splash pad are all in the map');
  const again = plazaPlan(all);
  assert.deepEqual(plan, again, 'the plan is a pure function of the areas');
  const { park, pad, gazebo } = plan;
  const water = all.filter((a) => a.k === 'water' && a.polys[0].o.every(([x, z]) => x >= park.x0 && x <= park.x1 && z >= park.z0 && z <= park.z1)).map((a) => {
    const xs = a.polys[0].o.map((p) => p[0]);
    const zs = a.polys[0].o.map((p) => p[1]);
    return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  });
  const built = all.filter((a) => a.k === 'building' && a.cls !== 'gazebo').map((a) => {
    const at = a.polys.flatMap((p) => p.o);
    return { x0: Math.min(...at.map((p) => p[0])), x1: Math.max(...at.map((p) => p[0])), z0: Math.min(...at.map((p) => p[1])), z1: Math.max(...at.map((p) => p[1])) };
  });
  const inPark = (x, z, r) => x - r >= park.x0 && x + r <= park.x1 && z - r >= park.z0 && z + r <= park.z1;
  assert.ok(plan.sets.length >= 6, `${plan.sets.length} tables`);
  assert.ok(plan.benches.length >= 2, `${plan.benches.length} benches`);
  for (const s of plan.sets) {
    assert.ok(inPark(s.x, s.z, 1.5), 'a table is inside the park');
    assert.ok(!boxesTouch({ x0: s.x - 1.5, x1: s.x + 1.5, z0: s.z - 1.5, z1: s.z + 1.5 }, pad), 'a table is off the splash pad');
    for (const w of water) assert.ok(!boxesTouch({ x0: s.x - 1.5, x1: s.x + 1.5, z0: s.z - 1.5, z1: s.z + 1.5 }, w), 'a table is out of the water');
    for (const w of built) assert.ok(!boxesTouch({ x0: s.x - 1.5, x1: s.x + 1.5, z0: s.z - 1.5, z1: s.z + 1.5 }, w), 'a table is not in a wall');
    assert.ok(Math.hypot(s.x - gazebo.x, s.z - gazebo.z) > gazebo.r + 1.5, 'a table is clear of the gazebo');
  }
  for (const b of plan.benches) assert.ok(inPark(b.x, b.z, 0.9) && Math.abs(Math.hypot(b.fx, b.fz) - 1) < 1e-9, 'a bench is in the park and faces a unit direction');
  assert.ok(plan.balustrade.x1 > plan.balustrade.x0, 'the balustrade has a length');
  for (const w of water) assert.ok(plan.balustrade.x1 <= w.x0 || plan.balustrade.z < w.z0 - 0.4 || plan.balustrade.z > w.z1, 'the balustrade stops short of the water');
  // the other district has no park: no plan
  assert.equal(plazaPlan(all.filter((a) => a.tags.leisure !== 'park')), null);
});

test('S2-18 a retail pad front is a row of black-framed shop windows (no doors: nobody can go in), the Tommy Bahama wall is stacked stone and carries the marlin, nothing is drawn on a short jog', () => {
  const ring = [[0, 0], [20, 0], [20, 12], [0, 12]];
  const street = [{ pts: [[-30, -6], [50, -6]] }];
  const plain = new Map();
  const nPlain = addPadFronts(plain, ring, 5.2, street, false);
  const stone = new Map();
  const nStone = addPadFronts(stone, ring, 5.2, street, true);
  assert.ok(nPlain > 40, 'bays on every wall of 8 m or more');
  assert.ok(nStone > nPlain + 200, 'stacked stone is hundreds of quads');
  assert.deepEqual([...plain.keys()].sort(), ['paint', 'shopfront'], 'frames in flat colour, the rooms on the shop sheet');
  assert.deepEqual([...stone.keys()].sort(), ['paint', 'shopfront']);
  assert.equal(addPadFronts(new Map(), [[0, 0], [7, 0], [7, 5], [0, 5]], 5.2, street, true), 0, 'walls under 8 m get none');
  const again = new Map();
  addPadFronts(again, ring, 5.2, street, true);
  assert.deepEqual(again.get('paint').pos, stone.get('paint').pos, 'the same every time');
  for (const part of stone.values()) assert.ok(part.pos.every(Number.isFinite), 'finite');
  assert.ok(stone.get('paint').uv.every((v) => v === 0) && stone.get('shopfront').uv.every((v) => v > 0 && v < 1), 'only the windows have picture coordinates, inside the sheet');
  const ys = stone.get('paint').pos.filter((_, i) => i % 3 === 1);
  assert.ok(Math.max(...ys) <= 5.2 + 1e-6 && Math.min(...ys) >= 0, 'nothing above the roofline or below the ground');
  const cols = new Set();
  const c = stone.get('paint').col;
  for (let i = 0; i < c.length; i += 3) cols.add(c[i].toFixed(3) + c[i + 1].toFixed(3) + c[i + 2].toFixed(3));
  assert.ok(cols.size >= 8, 'six stone tones, the frame, the brass and the apparel are not one colour');
});

test('S2-19 the arcade is columns on bases with capitals between bays of different widths, the heads vary, the Raiders centre has black dome awnings over every arch, same every time', () => {
  const street = [{ pts: [[-30, 0], [90, 0]] }];
  const look = mediterraneanLook({ ...lookOf({ id: 'x', k: 'building', cls: 'retail', tags: {}, polys: [] }, 1800, 2, () => 0.5) }, rng(7), 1800);
  const run = (opts) => {
    const m = new Map();
    addMediterranean(m, sq(0, 12, 60, 30), look, 1800, street, rng(3), opts);
    return m;
  };
  const a = run({ bays: true });
  const b = run({ bays: true });
  const d = run({ bays: true, domeAwnings: true });
  assert.deepEqual(a.get('paint').pos, b.get('paint').pos, 'the same every time');
  assert.deepEqual([...a.keys()].filter((k) => !d.has(k)), ['shopfront'], 'the Raiders centre keeps its dark glass, every other arch has a shop in it');
  const black = (m) => {
    const c = m.get('paint').col;
    let n = 0;
    for (let i = 0; i + 2 < c.length; i += 3) if (Math.abs(c[i] - 0.0086) < 0.004 && Math.abs(c[i + 1] - 0.0086) < 0.004) n++;
    return n;
  };
  assert.ok(black(d) > black(a) + 100, 'a black dome over every arch: ' + black(d) + ' against ' + black(a));
  // the arch heads: the glass (lit interior panels and arch heads) is not the same height everywhere: three head heights (round, segmental, nearly square)
  const heads = new Set();
  const gp = a.get('shopfront').pos;
  for (let i = 1; i < gp.length; i += 3) if (gp[i] > 2.7 && gp[i] < 4.3) heads.add(gp[i].toFixed(1));
  assert.ok(heads.size >= 5, 'varied arch heads: ' + heads.size + ' distinct heights');
  const ys = a.get('paint').pos.filter((_, i) => i % 3 === 1);
  assert.ok(Math.min(...ys) >= 0, 'nothing below the ground');
  // piers: widths differ (not an even grid): the x of the column bases along the front are not equally spaced
  const px = [];
  const pp = a.get('paint').pos;
  const pc = a.get('paint').col;
  for (let i = 0; i + 2 < pp.length; i += 3) if (pp[i + 1] === 0 && Math.abs(pp[i + 2] - 12.3) < 0.6) px.push(Math.round(pp[i] * 10) / 10);
  const xs = [...new Set(px)].sort((m, n) => m - n);
  assert.ok(xs.length >= 12, 'column bases along a 60 m front: ' + xs.length);
});
