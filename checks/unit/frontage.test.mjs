// S1 frontage: the building and ground generator (src/world/buildingGen.ts), the S1 assembler (src/districts/s1Frontage.ts) and the areas tool
// (scripts/osm-areas.mjs). Pure data in, vertex arrays out: nothing here touches a canvas or a GPU.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { assembleRings, classifyArea, extractAreas, mergeParsed } from '../../scripts/osm-areas.mjs';
import { parseOsm } from '../../scripts/osm-frame.mjs';
import { addBuilding, addWalls, footprintBoxes, hash32, lookOf, num, polyArea, rng, triangulate } from '../../src/world/buildingGen.ts';
import { S1_EXCLUDE, frontageOf } from '../../src/districts/s1Frontage.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const AREAS = path.join(ROOT, 'data', 'osm', 'areas', 'south');
const chunks = () => fs.readdirSync(AREAS).filter((f) => f.startsWith('e')).sort().map((f) => JSON.parse(fs.readFileSync(path.join(AREAS, f), 'utf8')));
const Z = [2300, 3165, 4030, 4895, 5700];
const tileOf = (i) => ({ x0: -460, x1: 440, z0: Z[i], z1: Z[i + 1] });
const originOf = (i) => ({ x: -10, z: (Z[i] + Z[i + 1]) / 2 });
const sq = (x, z, s) => [[x, z], [x + s, z], [x + s, z + s], [x, z + s]];
const area = (id, k, cls, tags, o, h = []) => ({ id, k, cls, tags, polys: [{ o, h }] });
const hashOf = (f) => crypto.createHash('sha256').update(JSON.stringify([...f.parts.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)))).update(JSON.stringify(f.colliders)).digest('hex');

test('F1 triangulate: a square with a hole covers exactly its area, every triangle faces up', () => {
  const o = sq(0, 0, 10);
  const h = [[3, 3], [3, 6], [6, 6], [6, 3]]; // clockwise hole
  const all = [...o, ...h];
  const idx = triangulate(o, [h]);
  let sum = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [all[idx[i]], all[idx[i + 1]], all[idx[i + 2]]];
    const ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
    assert.ok(ny > 0, 'normal up');
    sum += ny / 2;
  }
  assert.ok(Math.abs(sum - (100 - 9)) < 1e-9, `area ${sum}`);
});

test('F2 walls face out of the solid: stored normal, winding and the outside of the ring agree', () => {
  const p = { pos: [], nrm: [], uv: [], col: [], idx: [] };
  const ring = sq(0, 0, 10); // positive signed area
  addWalls(p, ring, 0, 5, [1, 1, 1], [12, 8], 0);
  // a wall of a kind with bays shows whole ones, however long it is; one too short for a window shows none
  for (const [long, windows] of [[13, 3], [14.5, 4], [4.4, 1], [2, 0]]) {
    const q = { pos: [], nrm: [], uv: [], col: [], idx: [] };
    addWalls(q, [[0, 0], [long, 0], [long, 30], [0, 30]], 0, 5, [1, 1, 1], [24, 8], 8, { bay: 4, plain: [0.1, 0.3] });
    const bays = ((q.uv[2] - q.uv[0]) * 24) / 4;
    if (windows) assert.ok(Math.abs(bays - windows) < 1e-9 && Math.abs(((q.uv[0] * 24) / 4) % 1) < 1e-9, `${long} m: ${bays}`);
    else assert.ok(bays < 0.1);
  }
  assert.equal(p.idx.length, 24);
  for (let i = 0; i < p.idx.length; i += 3) {
    const v = [0, 1, 2].map((k) => p.pos.slice(p.idx[i + k] * 3, p.idx[i + k] * 3 + 3));
    const e1 = v[1].map((x, k) => x - v[0][k]);
    const e2 = v[2].map((x, k) => x - v[0][k]);
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const stored = p.nrm.slice(p.idx[i] * 3, p.idx[i] * 3 + 3);
    assert.ok(n[0] * stored[0] + n[1] * stored[1] + n[2] * stored[2] > 0, 'geometric normal matches the stored one');
    const cx = (v[0][0] + v[1][0] + v[2][0]) / 3 - 5;
    const cz = (v[0][2] + v[1][2] + v[2][2]) / 3 - 5;
    assert.ok(cx * stored[0] + cz * stored[2] > 0, 'points away from the middle of the building');
  }
});

test('F3 footprint boxes: a compass rectangle is one box, a courtyard stays open, a turned wall is hugged to within half a strip', () => {
  assert.deepEqual(footprintBoxes({ o: sq(0, 0, 20), h: [] }), [[0, 20, 0, 20]]);
  const o = sq(0, 0, 30);
  const hole = [[10, 10], [10, 20], [20, 20], [20, 10]];
  const boxes = footprintBoxes({ o, h: [hole] });
  const inside = (x, z) => boxes.some((b) => x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]);
  assert.ok(!inside(15, 15), 'courtyard open');
  assert.ok(inside(5, 15) && inside(25, 15) && inside(15, 5) && inside(15, 25), 'ring closed');
  const c = Math.cos(Math.PI / 4);
  const s = Math.sin(Math.PI / 4);
  const rot = sq(-10, -5, 20).map(([x, z]) => [x * c - z * s, x * s + z * c]).map(([x, z]) => [x + 50, z + 50]);
  const rb = footprintBoxes({ o: rot, h: [] });
  const boxArea = rb.reduce((a, b) => a + (b[1] - b[0]) * (b[3] - b[2]), 0);
  assert.ok(boxArea > 400 * 0.8 && boxArea < 400 * 1.6, `staircase area ${boxArea}`);
  for (let i = 0; i < 4; i++) {
    const p = rot[i];
    const q = rot[(i + 1) % 4];
    for (let t = 0.05; t < 1; t += 0.1) {
      const x = p[0] + (q[0] - p[0]) * t - (q[1] - p[1]) * 0.02;
      const z = p[1] + (q[1] - p[1]) * t + (q[0] - p[0]) * 0.02;
      // the staircase samples each strip on its middle line, so a turned wall is followed to within half a strip (half a metre at the default 1 m)
      const gap = Math.min(...rb.map((b) => Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - z, 0, z - b[3]))));
      assert.ok(gap <= 0.6, `wall point ${x.toFixed(1)}, ${z.toFixed(1)} is ${gap.toFixed(2)} m from the nearest box`);
    }
  }
  // a wall that leans a little from strip to strip (a building along the slanted Boulevard) never gets one long box that stands out over the sidewalk
  const slant = [[20, 0], [40, 0], [40, 60], [0, 60]];
  for (const [x0, , z0, z1] of footprintBoxes({ o: slant, h: [] })) assert.ok(20 - z0 / 3 - x0 < 0.8, `a box from z ${z0} to ${z1} begins at ${x0.toFixed(1)}, the wall is at ${(20 - z0 / 3).toFixed(1)} there`);
});

test('F3b no wall on the Strip or downtown lets Lou in further than half a metre', () => {
  const inside = (o, x, z) => {
    let c = false;
    for (let i = 0, k = o.length - 1; i < o.length; k = i++) if ((o[i][1] > z) !== (o[k][1] > z) && x < ((o[k][0] - o[i][0]) * (z - o[i][1])) / (o[k][1] - o[i][1]) + o[i][0]) c = !c;
    return c;
  };
  for (const file of ['strip/e+00_n+02.json', 'downtown/e+01_n+04.json']) {
    const url = new URL(`../../data/osm/areas/${file}`, import.meta.url);
    let [walls, deep] = [0, 0];
    for (const a of JSON.parse(readFileSync(url, 'utf8')).areas) {
      if (a.k !== 'building') continue;
      for (const p of a.polys) {
        const boxes = footprintBoxes({ o: p.o, h: p.h ?? [] });
        p.o.forEach((q, i) => {
          const r = p.o[(i + 1) % p.o.length];
          const len = Math.hypot(r[0] - q[0], r[1] - q[1]);
          if (len < 4) return;
          const m = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2];
          let n = [-(r[1] - q[1]) / len, (r[0] - q[0]) / len];
          if (!inside(p.o, m[0] + n[0] * 0.05, m[1] + n[1] * 0.05)) n = [-n[0], -n[1]];
          const [x, z] = [m[0] + n[0] * 0.52, m[1] + n[1] * 0.52];
          if (!inside(p.o, x, z)) return; // a wall thinner than that
          walls++;
          if (!boxes.some(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)) deep++;
        });
      }
    }
    assert.ok(walls > 300, `${file}: ${walls} walls`);
    assert.ok(deep <= walls * 0.002, `${file}: ${deep} of ${walls} walls let him in`);
  }
});

test('F4 archetypes: tags first, size second; height from the tag, then the floors, then the archetype (and it says which)', () => {
  const r = () => rng(1)();
  const look = (tags, cls, a = 300, e = 1.5) => lookOf({ id: 'way/1', k: 'building', cls, tags, polys: [] }, a, e, rng(7));
  assert.equal(look({}, 'roof', 400).canopy, true);
  assert.equal(look({ amenity: 'fuel' }, 'roof', 400).name, 'fuel-canopy');
  assert.equal(look({}, 'industrial', 3000).name, 'warehouse-flex');
  assert.equal(look({ name: 'North Garage' }, 'yes', 7000).name, 'parking-garage');
  const diamond = look({ name: 'Diamond Inn Motel' }, 'hotel;yes', 1905);
  assert.equal(diamond.boarded, true);
  assert.equal(diamond.lit, 0);
  assert.equal(look({ amenity: 'fast_food' }, 'commercial', 378).name, 'pad-restaurant-bar');
  assert.equal(look({ shop: 'motorcycle' }, 'retail', 3420).name, 'strip-mall');
  assert.equal(look({}, 'retail', 14186).name, 'big-box');
  assert.equal(look({}, 'yes', 30).name, 'shed');
  const h = look({ height: '10', 'building:levels': '3' }, 'retail', 3420);
  assert.deepEqual([h.height, h.heightFrom], [10, 'height']);
  const l = look({ 'building:levels': '2' }, 'yes', 500);
  assert.equal(l.heightFrom, 'levels');
  assert.ok(Math.abs(l.height - 7.4) < 1e-9);
  assert.equal(look({}, 'retail', 400).heightFrom, 'estimate');
  assert.equal(num("30'"), 9.144);
  assert.equal(num('12 m'), 12);
  assert.equal(num('tall'), null);
  void r;
});

test('F5 a building is a pure function of its area: same input, same bytes; moving the origin moves the numbers and nothing else', () => {
  const a = area('way/42', 'building', 'retail', { shop: 'yes' }, sq(100, 200, 30));
  const run = (ox, oz) => {
    const parts = new Map();
    const rnd = rng(hash32(a.id));
    const look = lookOf(a, polyArea(a.polys[0]), 1, rnd);
    addBuilding(parts, a, [ox, oz], look, rnd);
    return parts;
  };
  const p1 = run(0, 0);
  const p2 = run(0, 0);
  assert.deepEqual([...p1.entries()], [...p2.entries()]);
  const p3 = run(100, 200);
  const roof0 = p1.get('roof').pos;
  const roof3 = p3.get('roof').pos;
  for (let i = 0; i < roof0.length; i += 3) {
    assert.ok(Math.abs(roof0[i] - 100 - roof3[i]) < 1e-9 && Math.abs(roof0[i + 2] - 200 - roof3[i + 2]) < 1e-9 && roof0[i + 1] === roof3[i + 1]);
  }
});

test('F6 S1 on the committed chunks: finite numbers, indices in range, deterministic, one owner per building', () => {
  const cs = chunks();
  const seen = new Map();
  for (let i = 0; i < 4; i++) {
    const f = frontageOf(tileOf(i), originOf(i), cs);
    assert.deepEqual(f.parts.size > 0, true);
    for (const [key, p] of f.parts) {
      assert.ok(p.pos.every(Number.isFinite) && p.nrm.every(Number.isFinite) && p.uv.every(Number.isFinite) && p.col.every(Number.isFinite), `${key} finite`);
      assert.equal(p.pos.length, p.nrm.length);
      assert.equal(p.pos.length / 3, p.col.length / 3);
      assert.equal(p.uv.length / 2, p.pos.length / 3);
      assert.ok(p.idx.every((j) => j >= 0 && j < p.pos.length / 3), `${key} indices`);
      assert.equal(p.idx.length % 3, 0);
      for (let k = 0; k < p.pos.length; k += 3) assert.ok(Math.abs(p.pos[k]) < 2000 && Math.abs(p.pos[k + 2]) < 3000, `${key} stays near the district origin`);
    }
    assert.equal(hashOf(f), hashOf(frontageOf(tileOf(i), originOf(i), cs)), `district ${i + 1} is deterministic`);
    for (const c of f.colliders) assert.ok(c.box[1] > c.box[0] && c.box[3] > c.box[2] && c.top > 0);
    seen.set(i, f.stats.buildings);
  }
  const total = [...seen.values()].reduce((a, b) => a + b, 0);
  assert.ok(total > 60 && total < 200, `S1 draws ${total} buildings`);
});

test('F7 exclusions: nothing of the Strip resorts, Town Square or the airport fence is drawn, and each exclusion says why', () => {
  for (const e of S1_EXCLUDE) assert.ok(e.why.length > 40 && e.name);
  const cs = chunks();
  const withoutAny = (i) => frontageOf(tileOf(i), originOf(i), cs, [], []);
  const withAll = (i) => frontageOf(tileOf(i), originOf(i), cs);
  assert.ok(withAll(0).stats.excluded > 50, 'the resorts are excluded in district 1');
  assert.ok(withoutAny(0).stats.buildings > withAll(0).stats.buildings);
  assert.ok(withAll(3).stats.excluded > 20, 'Town Square is excluded in district 4');
  const names = new Set();
  for (const c of cs) for (const a of c.areas) if (a.k === 'building' && a.tags.name) names.add(a.tags.name);
  for (const must of ['Mandalay Bay Resort & Casino', 'Texas De Brazil', 'Signature Aviation LAS', 'Maverick Helicopters']) assert.ok(names.has(must), `${must} is in the data, so excluding it means something`);
});

test('F8 a building:part replaces the outline it lies in', () => {
  const outline = area('way/1', 'building', 'yes', { name: 'Tower' }, sq(0, 0, 50));
  const tower = area('way/2', 'part', 'yes', { 'building:levels': '10' }, sq(10, 10, 20));
  const base = area('way/3', 'part', 'yes', { 'building:levels': '2' }, sq(0, 0, 50));
  const f = frontageOf({ x0: -100, x1: 100, z0: -100, z1: 100 }, { x: 0, z: 0 }, [{ areas: [outline, tower, base] }], [], []);
  assert.equal(f.stats.buildings, 2);
  assert.equal(f.stats.superseded, 1);
});

test('F9 ground is emitted in painter order (layer, then biggest first) so a bunker lands on its fairway', () => {
  const big = area('way/10', 'golf', 'fairway', {}, sq(0, 0, 100));
  const small = area('way/11', 'golf', 'fairway', {}, sq(40, 40, 10));
  const rough = area('way/12', 'grass', 'golf_course', {}, sq(-20, -20, 200));
  const f = frontageOf({ x0: -100, x1: 300, z0: -100, z1: 300 }, { x: 0, z: 0 }, [{ areas: [small, big, rough] }], [], []);
  const l1 = f.parts.get('ground/1/grass');
  const l2 = f.parts.get('ground/2');
  assert.ok(l1 && l2);
  const firstX = (p) => p.pos[0];
  assert.equal(firstX(l2), 0, 'the big fairway comes first');
  assert.equal(l2.pos[12], 40, 'the small one is laid on top of it');
});

test('F10 the areas tool: classes, ring assembly and multipolygons', () => {
  assert.deepEqual(classifyArea({ building: 'retail' }), { k: 'building', cls: 'retail' });
  assert.deepEqual(classifyArea({ amenity: 'parking' }), { k: 'parking', cls: 'surface' });
  assert.deepEqual(classifyArea({ leisure: 'swimming_pool' }), { k: 'water', cls: 'swimming_pool' });
  assert.equal(classifyArea({ landuse: 'retail' }), null, 'zoning is not a surface');
  assert.equal(classifyArea({ building: 'no' }), null);
  assert.deepEqual(assembleRings([[1, 2, 3], [3, 4, 1]]), [[1, 2, 3, 4, 1]]);
  assert.deepEqual(assembleRings([[1, 2, 3], [1, 4, 3]]), [[1, 2, 3, 4, 1]], 'a way may be stored the other way round');
  assert.equal(assembleRings([[1, 2, 3], [4, 5, 6]]), null, 'rings that do not close are refused, not guessed');
  const xml = `<osm>
<node id="1" lat="36.0" lon="-115.0"/><node id="2" lat="36.0" lon="-114.99"/><node id="3" lat="36.01" lon="-114.99"/><node id="4" lat="36.01" lon="-115.0"/>
<node id="5" lat="36.003" lon="-114.997"/><node id="6" lat="36.003" lon="-114.995"/><node id="7" lat="36.006" lon="-114.995"/><node id="8" lat="36.006" lon="-114.997"/>
<way id="10"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/></way>
<way id="11"><nd ref="5"/><nd ref="6"/><nd ref="7"/><nd ref="8"/><nd ref="5"/></way>
<relation id="100"><member type="way" ref="10" role="outer"/><member type="way" ref="11" role="inner"/><tag k="type" v="multipolygon"/><tag k="building" v="retail"/></relation>
</osm>`;
  const m = mergeParsed([{ file: 'a.osm', parsed: parseOsm(xml) }]);
  const ex = extractAreas(m.nodes, m.ways, m.relations, m.fileOf);
  assert.equal(ex.areas.length, 1, 'the outer way is not emitted twice');
  assert.equal(ex.areas[0].id, 'relation/100');
  assert.equal(ex.areas[0].polys[0].h.length, 1);
  assert.equal(ex.areas[0].polys[0].o.length, 4, 'no repeated closing point');
});

test('F11 no clock, no Math.random, no world-position UV in the generator or the assembler', () => {
  for (const rel of ['src/world/buildingGen.ts', 'src/districts/s1Frontage.ts', 'src/world/namedPlaces.ts', 'src/world/namedGeometry.ts']) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
    assert.ok(!/Math\.random|Date\.now|performance\.now|new Date/.test(code), `${rel} reads no clock and no random stream`);
  }
  const kit = fs.readFileSync(path.join(ROOT, 'src/world/buildingKit.ts'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
  assert.ok(!/Math\.random|Date\.now/.test(kit));
});

test('F12 golf cart paths are taken out of the road set and drawn as 2.4 m ribbons; a private service road outside a course stays a road', async () => {
  const { splitCartPaths } = await import('../../src/districts/s1Frontage.ts');
  const { addRibbon } = await import('../../src/world/buildingGen.ts');
  const course = area('way/50', 'golf', 'golf_course', {}, sq(0, 0, 200));
  const roads = [{ ways: [
    { id: 1, cls: 'service', tags: { access: 'private' }, pts: [[20, 20], [60, 30], [100, 100]] },
    { id: 2, cls: 'service', tags: { access: 'private' }, pts: [[300, 20], [340, 30]] },
    { id: 3, cls: 'service', tags: {}, pts: [[20, 20], [60, 30]] },
    { id: 4, cls: 'unclassified', tags: { access: 'private' }, pts: [[20, 20], [60, 30]] },
  ] }];
  const r = splitCartPaths(roads, [{ areas: [course] }]);
  assert.deepEqual(r.paths.map((p) => p.id), [1]);
  assert.deepEqual(r.roads[0].ways.map((w) => w.id), [2, 3, 4]);
  assert.equal(roads[0].ways.length, 4, 'the input is not changed');
  const parts = new Map();
  addRibbon(parts, 'ground/2', [[0, 0], [10, 0]], [0, 0], 1.2, -0.02, 0xb9b4a8);
  const p = parts.get('ground/2');
  assert.equal(p.idx.length, 6);
  for (let i = 0; i < 6; i += 3) {
    const v = [0, 1, 2].map((k) => p.pos.slice(p.idx[i + k] * 3, p.idx[i + k] * 3 + 3));
    const ny = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]);
    assert.ok(ny > 0, 'faces up');
  }
  const zs = p.pos.filter((_, i) => i % 3 === 2);
  assert.ok(Math.abs(Math.max(...zs) - Math.min(...zs) - 2.4) < 1e-9, 'the ribbon is 2.4 m wide');
});

test('F13 named places: by name, buildings only, and the look they lay over the archetype', async () => {
  const { hallmarkOf } = await import('../../src/world/namedPlaces.ts');
  const named = (name, k = 'building') => area('way/900', k, 'yes', { name }, sq(0, 0, 20));
  assert.equal(hallmarkOf(named('Pinball Hall of Fame')).id, 'pinball');
  assert.equal(hallmarkOf(named('Las Vegas Harley-Davidson')).id, 'harley');
  assert.equal(hallmarkOf(named('Little Church of the West Wedding Chapel')).id, 'chapel');
  assert.equal(hallmarkOf(named('Pinball Hall of Fame', 'parking')), null, 'only a building or a part is a hallmark');
  assert.equal(hallmarkOf(named("Joe's Pinball")), null);
  const look = lookOf(named('Pinball Hall of Fame'), 400, 1, rng(1));
  assert.equal(look.hallmark, 'pinball');
  assert.equal(look.height, 14);
  assert.equal(lookOf(named('Brio'), 400, 1, rng(1)).hallmark, '', 'a generic building has no hallmark');
  const church = lookOf(named('Little Church of the West'), 55, 2, rng(1));
  assert.ok(church.gable && church.facade === 'board' && !church.plain, 'the chapel has a gable and board-and-batten walls');
});

test('F14 hallmark geometry: wall signs face out of the front wall, pole signs face the street from the kerb, nothing is NaN, and it is deterministic', async () => {
  const { addHallmark, streetEdge } = await import('../../src/world/namedGeometry.ts');
  const { part } = await import('../../src/world/buildingGen.ts');
  const origin = [-10, 3330];
  const make = (name, x, z, s) => {
    const a = area('way/901', 'building', 'yes', { name }, sq(x, z, s));
    const look = lookOf(a, s * s, 1, rng(7));
    const ring = a.polys[0].o.map(([px, pz]) => [px - origin[0], pz - origin[1]]);
    const parts = new Map();
    const hm = addHallmark(look.hallmark, parts, ring, look, -8 - origin[0]);
    return { look, ring, parts, hm };
  };
  const e = streetEdge(sq(160, 3300, 50).map(([x, z]) => [x + 10, z - 3330]), 2);
  assert.ok(e.nx < -0.99 && Math.abs(e.nz) < 0.01, 'the west wall of a building east of the road is its front');
  const p = make('Pinball Hall of Fame', 160, 3300, 50);
  const wall = p.hm.signs.find((s) => s.art === 'pinball-wall');
  const pole = p.hm.signs.find((s) => s.art === 'pinball-pole');
  assert.ok(wall && pole);
  assert.ok(wall.nx < -0.99 && wall.sides === 1, 'wall sign faces the road');
  assert.ok(Math.abs(wall.x - 170) < 0.5, 'and hangs on the front wall');
  assert.ok(Math.abs(pole.x - 26) < 2 && pole.nx === -1 && pole.sides === 2, 'the pole sign stands about 24 m from the centre line, facing it, lettered on both faces');
  assert.ok(wall.y + wall.h <= p.look.height, 'the lettering stays under the roof line');
  const h = make('Las Vegas Harley-Davidson', 90, 3500, 60);
  assert.equal(h.hm.signs.length, 4);
  assert.ok(h.hm.colliders.length >= 3, 'two poles of the shield sign and the lettered wall are solid');
  const c = make('Little Church of the West', 30, 3195, 7);
  const roof = c.parts.get('paint');
  assert.ok(roof && roof.idx.length > 60, 'a gable roof, a steeple and a spire');
  for (const m of [p, h, c]) {
    for (const s of m.hm.signs) assert.ok([s.x, s.y, s.z, s.nx, s.nz, s.w, s.h].every(Number.isFinite) && s.w > 0 && s.h > 0);
    for (const part of m.parts.values()) {
      assert.ok(part.pos.every(Number.isFinite) && part.nrm.every(Number.isFinite));
      assert.ok(part.idx.every((i) => i >= 0 && i < part.pos.length / 3), 'indices in range');
    }
  }
  const again = make('Pinball Hall of Fame', 160, 3300, 50);
  assert.deepEqual(again.hm, p.hm, 'the same ring gives the same signs');
  assert.deepEqual([...again.parts.entries()], [...p.parts.entries()], 'and the same bytes');
  void part;
});

test('F15 S1 on the committed chunks: the Pinball Hall, the Harley-Davidson dealer, the chapel and the Diamond Inn are drawn once each, with their signs, inside the frame', () => {
  const all = chunks();
  const seen = {};
  const signs = [];
  for (let i = 0; i < 4; i++) {
    const f = frontageOf(tileOf(i), originOf(i), all);
    for (const k of ['pinball-hall-of-fame', 'harley-davidson-dealer', 'little-church-of-the-west', 'diamond-inn-motel']) seen[k] = (seen[k] ?? 0) + (f.stats.byLook[k] ?? 0);
    signs.push(...f.signs.map((s) => ({ ...s, tile: i })));
  }
  assert.deepEqual(seen, { 'pinball-hall-of-fame': 1, 'harley-davidson-dealer': 1, 'little-church-of-the-west': 1, 'diamond-inn-motel': 1 });
  assert.equal(signs.length, 9);
  assert.ok(signs.some((s) => s.art === 'diamond-pole'), 'the Diamond Inn pole sign is drawn');
  assert.ok(signs.some((s) => s.art === 'diamond-board'), 'the Diamond Inn ROOMS AVAILABLE board is drawn');
  for (const s of signs) assert.ok(Math.abs(s.x) < 600 && Math.abs(s.z) < 500, 'local metres inside the district');
});

test('F16 trees: the committed OSM tree nodes, one drawn per node, none where a building, a pond, a resort or a median palm already is, deterministic', async () => {
  const { treesIn } = await import('../../src/districts/s1TreeSelect.ts');
  const all = chunks();
  assert.ok(all.some((c) => c.trees && c.trees.length > 100), 'the committed chunks carry tree nodes');
  const tile = { x0: -460, x1: 440, z0: 2300, z1: 5700 };
  const origin = { x: -10, z: 4000 };
  const a = treesIn(tile, origin, all);
  assert.deepEqual(treesIn(tile, origin, all), a, 'the same chunks give the same trees');
  assert.ok(a.length > 100 && a.length < 400, 'a few hundred mapped trees in S1, got ' + a.length);
  for (const t of a) {
    assert.ok([t.x, t.z, t.h, t.seed].every(Number.isFinite) && t.h > 3 && t.h < 20);
    assert.ok(t.x + origin.x >= tile.x0 && t.x + origin.x < tile.x1 && t.z + origin.z >= tile.z0 && t.z + origin.z < tile.z1);
  }
  assert.ok(a.some((t) => t.palm) && a.some((t) => !t.palm), 'palms and broadleaf trees');
  // a district of the tile holds exactly the trees whose world position is inside it: the four districts add up to the whole
  const z = [2300, 3165, 4030, 4895, 5700];
  const sum = z.slice(0, 4).map((z0, i) => treesIn({ x0: -460, x1: 440, z0, z1: z[i + 1] }, { x: -10, z: (z0 + z[i + 1]) / 2 }, all).length).reduce((p, q) => p + q, 0);
  assert.equal(sum, a.length, 'the four districts split the trees with no gap and no overlap');
  // nothing stands inside a building footprint or a median palm's clear space, and the keep-out holds
  const first = a[0];
  assert.equal(treesIn(tile, origin, all, [{ x0: first.x - 1, x1: first.x + 1, z0: first.z - 1, z1: first.z + 1 }]).some((t) => t.x === first.x && t.z === first.z), false);
  assert.equal(treesIn(tile, origin, all, [], (x, z) => Math.hypot(x - first.x, z - first.z) < 2).some((t) => t.x === first.x && t.z === first.z), false, 'the skip test is asked and obeyed');
  const twice = { areas: [], trees: [[0, 3000, 1, 0], [0.5, 3000, 0, 0], [20, 3000, 0, 9]] };
  const dup = treesIn({ x0: -100, x1: 100, z0: 2900, z1: 3100 }, { x: 0, z: 3000 }, [twice]);
  assert.equal(dup.length, 2, 'two nodes within a metre are one tree');
  assert.equal(dup.find((t) => t.x === 20).h, 9, 'a mapped height is kept');
});

test('F17 mapped trees never stand on a carriageway or in the planted median (the road data plants its own palms there)', async () => {
  const { treesIn } = await import('../../src/districts/s1TreeSelect.ts');
  const { onRoadSurface } = await import('../../src/districts/s1Median.ts');
  const { buildDistrict } = await import('../../src/world/roadGen.ts');
  const dir = path.join(ROOT, 'data/osm/chunks/south');
  const roadChunks = fs.readdirSync(dir).filter((f) => /^e.*.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const z0 = 3165, z1 = 4030, origin = { x: -10, z: (z0 + z1) / 2 };
  const d = buildDistrict({ id: 's1-boulevard-2', sets: [{ id: 'south', chunks: roadChunks }], cut: [-460, z0, 440, z1], ground: { y: () => 0 }, origin });
  const on = onRoadSurface(d);
  const band = d.parts.find((p) => p.material === 'median');
  const v = band.positions;
  assert.ok(on((v[0] + v[3]) / 2, (v[2] + v[5]) / 2), 'the middle of the first median section is surface');
  assert.ok(!on(1e6, 1e6), 'far away is not');
  const tile = { x0: -460, x1: 440, z0, z1 };
  const all = chunks();
  const all0 = treesIn(tile, origin, all);
  const kept = treesIn(tile, origin, all, [], on);
  assert.ok(kept.length < all0.length, 'some mapped trees are in the median or the road: ' + all0.length + ' -> ' + kept.length);
  for (const t of kept) assert.equal(on(t.x, t.z), false);
});

test('F18 the areas tool reads a tree node: a palm by taxon, species, genus or leaf type; a height only when it is a plausible number', async () => {
  const { treeOf, extractAreas } = await import('../../scripts/osm-areas.mjs');
  assert.deepEqual(treeOf({ natural: 'tree' }), { kind: 0, h: 0 });
  assert.equal(treeOf({ natural: 'tree', 'taxon:family': 'Arecaceae' }).kind, 1);
  assert.equal(treeOf({ natural: 'tree', leaf_type: 'palm' }).kind, 1);
  assert.equal(treeOf({ natural: 'tree', species: 'Washingtonia robusta' }).kind, 1);
  assert.equal(treeOf({ natural: 'tree', genus: 'Olea' }).kind, 0);
  assert.equal(treeOf({ natural: 'tree', height: '9' }).h, 9);
  assert.equal(treeOf({ natural: 'tree', height: '9,5 m' }).h, 9.5);
  assert.equal(treeOf({ natural: 'tree', height: '400' }).h, 0, 'a mapped 400 m tree is a typo, not a height');
  const nodes = new Map([[7, { lat: 36.1, lon: -115.17, version: 1, tags: { natural: 'tree', leaf_type: 'palm' } }], [3, { lat: 36.1, lon: -115.171, version: 1, tags: { highway: 'bus_stop' } }], [5, { lat: 36.1, lon: -115.172, version: 1, tags: null }]]);
  const out = extractAreas(nodes, new Map(), new Map(), () => 'f');
  assert.deepEqual(out.trees.map((x) => x.id), [7], 'only natural=tree nodes are trees');
});

test('F19 bus stops and golf flags: the OSM nodes, each stop faces its road, a shelter only where the mapper wrote one', async () => {
  const { stopFlags } = await import('../../scripts/osm-areas.mjs');
  assert.equal(stopFlags({ highway: 'bus_stop' }), 0);
  assert.equal(stopFlags({ shelter: 'yes', bench: 'yes', bin: 'yes', lit: 'yes' }), 15);
  assert.equal(stopFlags({ shelter: 'no', bench: 'yes' }), 2);
  const { stopsIn, pinsIn, stopSigns, SHELTER, tangentOf } = await import('../../src/districts/s1StopSelect.ts');
  const dir = path.join(ROOT, 'data/osm/chunks/south');
  const roads = fs.readdirSync(dir).filter((f) => /^e.*.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const all = chunks();
  const tile = { x0: -460, x1: 440, z0: 2300, z1: 5700 };
  const origin = { x: -10, z: 4000 };
  const stops = stopsIn(tile, origin, all, roads);
  assert.equal(stops.length, 15, 'fifteen RTC stops in S1');
  assert.equal(stops.filter((s) => s.flags & SHELTER).length, 7, 'seven of them have a shelter');
  for (const s of stops) {
    assert.ok(Math.abs(Math.hypot(s.nx, s.nz) - 1) < 1e-9, 'the facing is a unit vector');
    const [tx, tz] = tangentOf(s);
    assert.ok(Math.abs(tx * s.nx + tz * s.nz) < 1e-9, 'the tangent is square to it');
  }
  const near = (wx, wz) => stops.find((s) => Math.abs(s.x + origin.x - wx) < 0.1 && Math.abs(s.z + origin.z - wz) < 0.1);
  assert.ok(near(17.51, 3649.65).nx < -0.7, 'the stop east of the Boulevard at the Welcome sign faces west, onto the road');
  assert.ok(near(-35.2, 3708.7).nx > 0.7, 'the stop west of it faces east');
  assert.equal(stopSigns(stops).length, 15);
  assert.deepEqual(stopsIn(tile, origin, all, roads), stops, 'deterministic');
  const pins = pinsIn(tile, origin, all);
  assert.equal(pins.length, 12, 'twelve flags on the greens of S1');
  const z = [2300, 3165, 4030, 4895, 5700];
  const sum = z.slice(0, 4).map((z0, i) => stopsIn({ x0: -460, x1: 440, z0, z1: z[i + 1] }, origin, all, roads).length).reduce((p, q) => p + q, 0);
  assert.equal(sum, 15, 'the four districts split the stops with no gap and no overlap');
});

test('F20 parking lot lamps: a grid inside each big lot, 4 m in from the edge and out of buildings, deterministic, split across the districts without a gap', async () => {
  const { lotLampsIn, LOT_INSET_M } = await import('../../src/districts/s1LotSelect.ts');
  const all = chunks();
  const tile = { x0: -460, x1: 440, z0: 2300, z1: 5700 };
  const origin = { x: -10, z: 4000 };
  const lamps = lotLampsIn(tile, origin, all);
  assert.ok(lamps.length > 30 && lamps.length < 400, 'a few dozen lamps in the lots S1 builds (Town Square is S2), got ' + lamps.length);
  assert.deepEqual(lotLampsIn(tile, origin, all), lamps, 'deterministic');
  for (const l of lamps) assert.ok([l.x, l.z, l.yaw].every(Number.isFinite));
  const z = [2300, 3165, 4030, 4895, 5700];
  const sum = z.slice(0, 4).map((z0, i) => lotLampsIn({ x0: -460, x1: 440, z0, z1: z[i + 1] }, origin, all).length).reduce((p, q) => p + q, 0);
  assert.equal(sum, lamps.length, 'the districts split the lamps with no gap and no overlap');
  assert.equal(LOT_INSET_M, 4);
  const small = { areas: [{ id: 'way/1', k: 'parking', cls: 'surface', tags: {}, polys: [{ o: [[0, 0], [20, 0], [20, 20], [0, 20]], h: [] }] }] };
  assert.equal(lotLampsIn({ x0: -50, x1: 50, z0: -50, z1: 50 }, { x: 0, z: 0 }, [small]).length, 0, 'a 400 m2 lot is not lit by a grid');
  const big = { areas: [{ id: 'way/2', k: 'parking', cls: 'surface', tags: {}, polys: [{ o: [[0, 0], [100, 0], [100, 60], [0, 60]], h: [] }] }] };
  const g = lotLampsIn({ x0: -50, x1: 150, z0: -50, z1: 150 }, { x: 0, z: 0 }, [big]);
  assert.ok(g.length >= 4 && g.every((l) => l.x >= 4 && l.x <= 96 && l.z >= 4 && l.z <= 56), 'a 100 x 60 m lot has a grid of lamps, all 4 m inside');
});

test('F21 ground cover mapped under the road is not drawn (the garden traced over the median showed through as a thin green line)', async () => {
  const { mostlyOnRoad } = await import('../../src/districts/s1Frontage.ts');
  const strip = { id: 'way/1', k: 'grass', cls: 'garden', tags: {}, polys: [{ o: [[0, 0], [15, 0], [15, 120], [0, 120]], h: [] }] };
  assert.equal(mostlyOnRoad(strip, [0, 0], () => true), true, 'a garden wholly under the road is skipped');
  assert.equal(mostlyOnRoad(strip, [0, 0], (x) => x < 6), false, 'a garden under the road for 40 percent of its width stays');
  assert.equal(mostlyOnRoad(strip, [0, 0], () => false), false, 'a garden off the road stays');
  assert.equal(mostlyOnRoad({ ...strip, k: 'golf', cls: 'fairway' }, [0, 0], () => true), false, 'golf and water are never skipped');
  const tiny = { ...strip, polys: [{ o: [[0, 0], [2, 0], [2, 2], [0, 2]], h: [] }] };
  assert.equal(mostlyOnRoad(tiny, [0, 0], () => true), true, 'a small patch wholly under the road is skipped too');
  assert.equal(mostlyOnRoad(tiny, [0, 0], () => false), false, 'and one off the road stays');
  const tail = { ...strip, polys: [{ o: [[0, 195], [15, 195], [15, 202], [0, 202]], h: [] }] };
  assert.equal(mostlyOnRoad(tail, [0, 0], () => true, { x0: -50, x1: 50, z0: 200, z1: 300 }), true, 'a 2 m tail of a garden in the next district is judged too (it was the sliver that showed through the median seam)');
  const tile = { x0: -50, x1: 50, z0: 100, z1: 200 };
  assert.equal(mostlyOnRoad(strip, [0, 0], (x, z) => z >= 100, tile), true, 'only the part of a long garden inside this district is asked about: the road there covers it');
  assert.equal(mostlyOnRoad(strip, [0, 0], (x, z) => z >= 100), false, 'without the tile, the part in the next district counts as uncovered');
  const all = chunks();
  const garden = all.flatMap((c) => c.areas).find((a) => a.id === 'way/399559921');
  assert.ok(garden && garden.k === 'grass', 'the median garden is in the data');
});
