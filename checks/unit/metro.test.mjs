// The valley round the hand-built map (src/metro, data/metro): what a square's file unpacks to, which squares are at hand, that both maps lay one and the same street where they
// meet, and that a house, its walls and its driveway are where they are drawn.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { AREAS, ROAD_TILES, WAYS } from '../../scripts/edge-map.mjs';
import { CELL_M, areasOf, cellAt, cellName, homesOf, packLine, roadTiles, streetsOf } from '../../src/metro/cells.ts';
import { CLOSE_M, OPEN_M, cellDistance, createMetro } from '../../src/metro/keeper.ts';
import { fromHouse, houseLook, putHouse } from '../../src/metro/houseKit.ts';
import { drivewayOf, yardWalls } from '../../src/metro/houseSolids.ts';
import { greens } from '../../src/metro/metroTrees.ts';
import { townAt } from '../../src/realMap/towns.ts';
import { PICTURE } from '../../src/realMap/valleyPicture.ts';
import { addBuilding, centroid, lookOf, ringArea } from '../../src/world/buildingGen.ts';
import { RaisedRoads } from '../../src/world/raisedRoads.ts';

const INDEX = JSON.parse(fs.readFileSync('data/metro/index.json', 'utf8'));
const read = (name) => JSON.parse(fs.readFileSync(`data/metro/${name}.json`, 'utf8'));
const SEAM = JSON.parse(fs.readFileSync('data/street/seam.json', 'utf8'));
const home = (over = {}) => ({ x: 1000, z: -500, deg: 0, wide: 13, deep: 14, storeys: 1, front: 6.5, back: 8, left: 1.5, right: 1.5, seed: 7, ...over });

test('a packed square gives back its lines to the centimetre and its houses to the decimetre', () => {
  const file = {
    _license: '', cell: [0, 0], tags: [{ name: 'A Street' }, {}], classes: ['residential', 'rail'],
    ways: [[7, 0, 0, [0, 11, 2, 12], packLine([[10.12, -3.5], [20, 4.44], [31.07, 9]])], [8, 1, 1, [], packLine([[0, 0], [5, 5]])]],
    nodes: [[11, 1012, -350, 1]], houses: [100, 200, 90, 123, 140, 2, 60, 80, 15, 16, -50, 30, 0, 130, 130, 0, 55, 70, 10, 12], areas: [['way/1', 'parking', 'surface', 1, [[packLine([[0, 0], [30, 0], [30, 30]])]]]],
  };
  const c = streetsOf(file);
  assert.deepEqual(c.ways[0].pts, [[10.12, -3.5], [20, 4.44], [31.07, 9]]);
  assert.deepEqual([c.ways[0].nodes[0], c.ways[0].nodes[2], c.ways[0].k, c.ways[1].k], [11, 12, 'road', 'rail']);
  assert.ok(new Set(c.ways.flatMap((w) => w.nodes)).size === 5, 'every point has a number of its own');
  const [a, b] = homesOf(file);
  assert.deepEqual([a.x, a.z, a.deg, a.wide, a.deep, a.storeys, a.front, a.back, a.left, a.right], [10, 20, 90, 12.3, 14, 2, 6, 8, 1.5, 1.6]);
  assert.deepEqual([b.x, b.z, b.deg], [5, 23, 0]);
  assert.equal(areasOf(file)[0].polys[0].o.length, 3);
});

test('squares are fetched as somebody comes near and go when everybody has left', async () => {
  const [rows, asked, gone] = [new Set(), [], []];
  const registry = { has: (id) => rows.has(id), add: (r) => (rows.add(r.id), r), remove: (id) => rows.delete(id) };
  const cells = [];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) cells.push([i, j]);
  let broken = true;
  const metro = createMetro({
    registry, index: { cells },
    read: async (name) => { asked.push(name); if (name === 'c1_0' && broken) throw new Error('offline'); return { cell: name.slice(1).split('_').map(Number) }; },
    rows: (f) => [{ id: `row-${f.cell}` }],
    gone: (name) => gone.push(name), failed: () => {},
  });
  const settle = () => new Promise((r) => setTimeout(r, 5));
  metro.update(1600, 1600);
  await settle();
  assert.ok(metro.cells.has('c0_0') && metro.cells.has('c-1_0') && !metro.cells.has('c1_0'), 'those round him, but for the one that failed');
  assert.ok([...metro.cells].every((n) => cellDistance(...n.slice(1).split('_').map(Number), 1600, 1600) <= OPEN_M));
  const before = asked.length;
  metro.update(1601, 1601);
  await settle();
  assert.equal(asked.length, before, 'nothing is asked for while he stands about');
  broken = false;
  metro.update(1900, 1600);
  await settle();
  assert.ok(metro.cells.has('c1_0'), 'asked for again once he has moved on');
  metro.update(1600 + 3 * CELL_M, 1600);
  await settle();
  assert.ok(gone.includes('c0_0') && !rows.has('row-0,0'));
  assert.ok([...metro.cells].every((n) => cellDistance(...n.slice(1).split('_').map(Number), 1600 + 3 * CELL_M, 1600) <= CLOSE_M));
  assert.equal(rows.size, metro.cells.size);
});

test('every square of the list has its file, and every road district lies in one square and clear of the hand-built tiles', () => {
  const names = new Set(INDEX.cells.map(([i, j]) => cellName(i, j)));
  const files = fs.readdirSync('data/metro').filter((f) => f.startsWith('c')).map((f) => f.replace('.json', ''));
  assert.deepEqual([...names].sort(), files.sort());
  let n = 0;
  for (const c of INDEX.cells) n += roadTiles(INDEX, c).length;
  assert.equal(n, INDEX.roads.length);
  assert.equal(new Set(INDEX.roads.map(([x0, z0]) => `${x0}_${z0}`)).size, n, 'no two of one name');
  for (const [x0, z0, x1, z1, only] of INDEX.roads) {
    const [i, j] = cellAt((x0 + x1) / 2, (z0 + z1) / 2);
    assert.ok(x0 >= i * CELL_M - 0.01 && x1 <= (i + 1) * CELL_M + 0.01 && z0 >= j * CELL_M - 0.01 && z1 <= (j + 1) * CELL_M + 0.01, `${x0},${z0} runs over its square`);
    if (!only) for (const t of ROAD_TILES) assert.ok(Math.min(x1, t.x1) - Math.max(x0, t.x0) < 0.01 || Math.min(z1, t.z1) - Math.max(z0, t.z0) < 0.01, `${x0},${z0} lies on a hand-built tile`);
  }
});

test('where the two maps meet both read the same streets', () => {
  const hand = new Map();
  for (const d of ['south', 'strip', 'strat', 'downtown']) for (const f of fs.readdirSync(`data/osm/chunks/${d}`).filter((q) => /^e.*\.json$/.test(q))) for (const w of JSON.parse(fs.readFileSync(`data/osm/chunks/${d}/${f}`, 'utf8')).ways) hand.set(w.id, w);
  assert.ok(SEAM.ways.length > 500 && SEAM.ways.every((w) => !hand.has(w.id)), 'the seam holds only what the hand-built map does not have');
  for (const w of SEAM.ways) hand.set(w.id, w);
  const cells = new Map();
  const square = (name) => { if (!cells.has(name)) cells.set(name, new Map(streetsOf(read(name)).ways.map((w) => [w.id, w]))); return cells.get(name); };
  // a street that crosses out of the hand-built tiles into a road district of the valley: the valley has it too, along the same points
  const inHand = (x, z) => ROAD_TILES.some((t) => x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1);
  const box = INDEX.roads.filter((r) => !r[4]);
  let over = 0;
  for (const w of hand.values()) {
    if (w.k !== 'road' || w.tags.tunnel) continue;
    for (let i = 1; i < w.pts.length; i++) {
      const [a, b] = [w.pts[i - 1], w.pts[i]];
      if (inHand(...a) === inHand(...b)) continue;
      const [x, z] = inHand(...a) ? b : a;
      if (!box.some(([x0, z0, x1, z1]) => x >= x0 && x < x1 && z >= z0 && z < z1)) continue;
      over++;
      const there = square(cellName(...cellAt(x, z))).get(w.id);
      assert.ok(there, `${w.tags.name ?? w.cls} (${w.id}) stops at the border at ${Math.round(x)}, ${Math.round(z)}`);
      assert.ok(there.pts.some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.02), `${w.id} runs another way out there`);
    }
  }
  assert.ok(over > 150, `${over} streets cross the border`);
});

test('a house is solid where it is drawn, and its driveway is free', () => {
  for (const deg of [0, 37, 90, 201, 270]) for (const seed of [1, 7, 8, 21]) {
    const h = home({ deg, seed, front: 7, wide: 15, deep: 16 });
    // the matrix puts a corner where fromHouse says it is
    const at = new Float32Array(16);
    putHouse(h, 0, 0, 0, at, { aHouse: new Float32Array(4), aStucco: new Float32Array(3), aSize: new Float32Array(3), aLot: new Float32Array(3) });
    const by = (x, z) => [at[0] * x + at[8] * z + at[12], at[2] * x + at[10] * z + at[14]];
    const [p, q] = [by(3, -5), fromHouse(h, 3, -5)];
    assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01, `turned ${deg}`);
    const walls = [];
    yardWalls(h, walls);
    const solid = new RaisedRoads();
    solid.add({}, [{ floors: [], walls }]);
    const out = { x: 0, z: 0 };
    const stops = (x, z, r = 0.28) => solid.push(...fromHouse(h, x, z), 0.1, 1, r, out);
    const l = houseLook(h);
    for (let x = -5; x <= 5; x += 1) assert.ok(stops(x, 6.5 + l.ez), `through the back wall at ${x}`);
    for (let z = -1; z <= 6; z += 1) assert.ok(stops(-6.1 - l.ex, z) && stops(6.1 + l.ex, z), `through a side wall at ${z}`);
    const car = drivewayOf(h);
    assert.ok(car, 'room for a car');
    const [dx, dz] = [car.x - h.x, car.z - h.z];
    const front = [Math.sin((deg * Math.PI) / 180), -Math.cos((deg * Math.PI) / 180)];
    assert.ok(dx * front[0] + dz * front[1] > h.deep / 2, 'before the house, not behind it');
    assert.ok(!solid.push(car.x, car.z, 0.1, 1.4, 1, out), 'nothing stands in the driveway');
    assert.ok(Math.abs(Math.sin(car.yaw) + front[0]) < 1e-6 && Math.abs(Math.cos(car.yaw) + front[1]) < 1e-6, 'nose to the garage');
  }
  assert.equal(drivewayOf(home({ front: 3 })), null, 'a short driveway stays empty');
});

test('trees stand on the grass and nowhere else', () => {
  const ring = (x, z, w, d) => [{ o: [[x, z], [x + w, z], [x + w, z + d], [x, z + d]], h: [] }];
  const areas = [{ id: 'a', k: 'grass', cls: 'park', tags: {}, polys: ring(0, 0, 300, 300) }, { id: 'b', k: 'pitch', cls: 'pitch', tags: {}, polys: ring(50, 50, 100, 70) }, { id: 'c', k: 'parking', cls: 'surface', tags: {}, polys: ring(400, 0, 200, 200) }];
  const all = greens(areas, (x, z) => x < 280);
  assert.ok(all.length > 40, `${all.length} trees`);
  assert.ok(all.every((t) => t.x < 280 && t.z >= 0 && t.z <= 300 && !(t.x > 50 && t.x < 150 && t.z > 50 && t.z < 120)));
  assert.deepEqual(greens(areas, (x) => x < 280), all, 'the same every time');
});

test('every outline runs the same way round, and the walls raised from it face out', () => {
  let [n, wrong] = [0, 0];
  for (const [i, j] of INDEX.cells) for (const a of areasOf(read(cellName(i, j)))) for (const p of a.polys) { n++; if (!(ringArea(p.o) > 0) || p.h.some((h) => ringArea(h) > 0)) wrong++; }
  assert.ok(n > 80000, `${n} outlines`);
  assert.equal(wrong, 0, `${wrong} of ${n} are inside out`);
  const a = { id: 'way/1', k: 'building', cls: 'flats', tags: {}, polys: [{ o: [[0, 0], [30, 0], [30, 18], [0, 18]], h: [] }] };
  const parts = new Map();
  addBuilding(parts, a, [0, 0], lookOf(a, 540, 1.7, () => 0.5), () => 0.5);
  const { pos, nrm } = parts.get('wall/stucco');
  for (let k = 0; k < pos.length; k += 3) if (Math.abs(nrm[k + 1]) < 0.1) assert.ok((pos[k] - 15) * nrm[k] + (pos[k + 2] - 9) * nrm[k + 2] > 0, 'a wall faces in');
});

test('buildings the map only calls buildings are what their land says: shops among shops, flats and big houses where people live', () => {
  const seen = {};
  let paved = 0;
  for (const [i, j] of INDEX.cells) for (const a of areasOf(read(cellName(i, j)))) { if (a.k === 'building') seen[a.cls] = (seen[a.cls] ?? 0) + 1; else if (/\+/.test(a.id)) paved++; }
  assert.ok(seen.flats > 25000 && seen.retail > 4000 && seen.industrial > 2000 && seen.school > 700 && seen.casino > 12, JSON.stringify(seen));
  assert.ok((seen.yes ?? 0) < 16000, `${seen.yes} still nothing but buildings`);
  assert.ok(paved > 2500, `${paved} lots`);
});

test('the picture of the valley from above has the streets where they run, and is dark where nothing is', () => {
  const png = fs.readFileSync('public/valley.png');
  assert.ok(png.length < 3e6, `${png.length} bytes to fetch`);
  const chunks = {};
  for (let at = 8; at < png.length; ) { const n = png.readUInt32BE(at); chunks[png.toString('latin1', at + 4, at + 8)] = png.subarray(at + 8, at + 8 + n); at += 12 + n; }
  const N = chunks.IHDR.readUInt32BE(0);
  assert.equal(N, PICTURE.points);
  const rows = zlib.inflateSync(chunks.IDAT);
  const light = (x, z) => chunks.tRNS[rows[Math.floor(((z - PICTURE.minZ) / PICTURE.size) * N) * (N + 1) + 1 + Math.floor(((x - PICTURE.minX) / PICTURE.size) * N)]];
  let [n, lit] = [0, 0];
  for (const [i, j] of INDEX.cells.filter((_, k) => k % 9 === 0)) for (const w of streetsOf(read(cellName(i, j))).ways) if (/^(motorway|primary|secondary)$/.test(w.cls) && !w.tags.tunnel) for (const [x, z] of w.pts) { n++; if (light(x, z) > 100) lit++; }
  assert.ok(n > 5000 && lit / n > 0.97, `${lit} of ${n} points of the big roads`);
  assert.equal(light(-23000, -10000), 0, 'the mountains');
  assert.equal(light(20000, -10000), 0, 'the desert east of town');
});

test('the towns are where they are', () => {
  assert.equal(townAt(-14242, -7346), 'Summerlin');
  assert.equal(townAt(17186, 9182), 'Henderson');
  assert.equal(townAt(4738, -9944), 'North Las Vegas');
  assert.equal(townAt(0, 0), 'Las Vegas');
});

test('no neighborhood is left out between the two maps: wherever there are blocks of side streets there are houses', () => {
  // (a square mile and more southeast of the airport and one west of the Strat had their streets and nothing else: each map took them for the other's)
  const S = 400, DIR = process.env.METRO_DIR ?? 'data/metro';
  const at = (x, z) => `${Math.floor(x / S)},${Math.floor(z / S)}`;
  const [streets, stands] = [new Map(), new Map()];
  const add = (m, k, n) => m.set(k, (m.get(k) ?? 0) + n);
  const known = new Set();
  const measure = (w) => {
    if (!/^(residential|living_street)$/.test(w.cls) || known.has(w.id)) return;
    known.add(w.id);
    for (let i = 1; i < w.pts.length; i++) { const [a, b] = [w.pts[i - 1], w.pts[i]]; add(streets, at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), Math.hypot(b[0] - a[0], b[1] - a[1])); }
  };
  for (const w of WAYS) measure(w);
  for (const a of AREAS) if (a.k === 'building') add(stands, at(...centroid(a.polys[0].o)), 1);
  const [I, J] = [[-2, 2], [-3, 3]];
  for (let i = I[0]; i <= I[1]; i++) for (let j = J[0]; j <= J[1]; j++) {
    const c = JSON.parse(fs.readFileSync(`${DIR}/${cellName(i, j)}.json`, 'utf8'));
    for (const w of streetsOf(c).ways) measure(w);
    for (const h of homesOf(c)) add(stands, at(h.x, h.z), 1);
    for (const a of areasOf(c)) if (a.k === 'building') add(stands, at(...centroid(a.polys[0].o)), 1);
  }
  // (a street runs on past the squares that were read, where its houses are not)
  const read = (k) => { const [i, j] = k.split(',').map((n) => Math.floor(((Number(n) + 0.5) * S) / CELL_M)); return i >= I[0] && i <= I[1] && j >= J[0] && j <= J[1]; };
  const empty = [...streets].filter(([k, m]) => read(k) && m > 700 && (stands.get(k) ?? 0) < 6).map(([k, m]) => { const [i, j] = k.split(',').map(Number); return `${(i + 0.5) * S},${(j + 0.5) * S}: ${m.toFixed(0)} m of streets, ${stands.get(k) ?? 0} buildings`; });
  assert.ok(streets.size > 200);
  assert.deepEqual(empty, []);
});
