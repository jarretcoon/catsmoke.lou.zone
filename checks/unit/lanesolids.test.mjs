// Nothing solid the Strip's buildings make stands in a driving lane. The district files are run for real (checks/unit/lib/districts-headless.mjs)
// and every solid they hand the game is held against every lane the traffic drives on.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { clearOf, createLaneIndex, levelPieces } from '../../src/world/laneBoxes.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { CHAPELS } from '../../src/districts/heroChapelsPlan.ts';
import { WAY as BELLS_WAY } from '../../src/districts/heroFunCityPlan.ts';
import { localChunks, oneOwner, stripTiles } from '../../src/districts/stripTiles.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { drawnInLanes } from './lib/drawn-in-lanes.mjs';
import { hydrantsOf, inSomething } from './lib/hydrants.mjs';
import { before, doorsOf, inTheWay, streets } from './lib/ways-to-doors.mjs';

const EDGE = 2300;
/** The cars lane's own line: half a car and a post (stripRoads.district.ts LANE_CLEAR). Walls are cut further back, to the lane's edge. */
const IN_THE_WAY = 1.4;
const read = (area) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => /^e.*\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));

/** S1's four districts: the same chunks and the same cut its own lanes are made from (s1Boulevard.district.ts, lifeOf). */
const S1_Z = [2300, 3165, 4030, 4895, 5700];
const s1Chunks = fs.readdirSync('data/osm/chunks/south').filter((f) => /^e(-01|\+00)_n(-02|-01|\+00)\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/south/${f}`, 'utf8')));

/** Every lane the traffic drives on: the road tiles', and S1's south of them. */
function allLanes() {
  const every = (input) => { const p = pathsOf(input); return [...p.lanes, ...p.gaps.flatMap(levelPieces)]; };
  const sets = oneOwner(oneOwner(read('south'), read('strip')), read('strat'));
  const tiles = stripTiles(EDGE).flatMap((t) => every({ sets: [{ id: 'south', chunks: localChunks(t, sets) }], cut: [t.x0, t.z0, t.x1, t.z1], ground: { y: () => 0 } }));
  const south = S1_Z.slice(1).flatMap((z1, i) => every({ sets: [{ id: 'south', chunks: s1Chunks }], cut: [-460, S1_Z[i], 440, z1], ground: { y: () => 0 } }));
  // Town Square's own streets, west of S1
  const west = every({ sets: [{ id: 'south', chunks: s1Chunks }], cut: [-690, 4860, -460, 5760], ground: { y: () => 0 } });
  return [...tiles, ...south, ...west];
}

/** How far (x, z) is from a box's footprint. */
const off = (c, x, z) => Math.hypot(Math.max(c.minX - x, 0, x - c.maxX), Math.max(c.minZ - z, 0, z - c.maxZ));

test('L1 a lane through a box is cut out of it, and a box away from the lanes is left whole', () => {
  const index = createLaneIndex();
  index.add([{ points: [0, 0, 100, 40], width: 3.66, y: 0 }]);
  const pieces = index.clear([40, 60, 10, 30], 0, 12);
  assert.ok(pieces.length > 1);
  for (let x = 30; x <= 70; x += 0.1) {
    const z = x * 0.4;
    for (const [x0, x1, z0, z1] of pieces) assert.ok(off({ minX: x0, maxX: x1, minZ: z0, maxZ: z1 }, x, z) >= clearOf(3.66) - 0.01, `${x0},${z0} is in the lane at ${x},${z}`);
  }
  // most of the box is still there
  const area = pieces.reduce((s, [x0, x1, z0, z1]) => s + (x1 - x0) * (z1 - z0), 0);
  assert.ok(area > 270 && area < 400, `${area} of 400 square metres`);
  assert.deepEqual(index.clear([40, 60, 40, 60], 0, 12), [[40, 60, 40, 60]]);
});

test('L2 what stands over or under a lane stays, and a post in one is found', () => {
  const index = createLaneIndex();
  index.add([{ points: [0, 0, 100, 0], width: 3.66, y: 0 }]);
  assert.deepEqual(index.clear([40, 60, -5, 5], 6, 30), [[40, 60, -5, 5]]); // a bridge of rooms over the road
  assert.equal(index.clear([40, 60, -5, 5], 0, 30).length, 2);
  assert.equal(index.blocks(50, 1.6, 0.3), true);
  assert.equal(index.blocks(50, 1.8, 0.3), false);
  assert.deepEqual(index.clear([49.7, 50.3, 1.5, 2.1], 0, 8), [[49.7, 50.3, 1.5, 2.1]]); // a lamp post on the curb stays solid
  assert.deepEqual(index.clear([49.7, 50.3, 0.9, 1.5], 0, 8), []);
  // a building over the lane is opened to a truck's height and stays whole above it
  const opened = index.cut([40, 60, -5, 5], 0, 30);
  assert.deepEqual(opened.filter((p) => p[4] === 4.5), [[40, 60, -5, 5, 4.5, 30]]);
  assert.equal(opened.filter((p) => p[4] === 0 && p[5] === 4.5).length, 2);
  // a raised lane opens its own height, and leaves what stands under it
  index.add([{ points: [0, 100, 100, 100], width: 3.66, y: 6 }]);
  assert.deepEqual(index.cut([40, 60, 95, 105], 0, 6.2), [[40, 60, 95, 105, 0, 6.2]]);
  assert.deepEqual(index.cut([40, 60, 95, 105], 0, 30).map((p) => [p[4], p[5]]), [[0, 6.3], [6.3, 10.5], [6.3, 10.5], [10.5, 30]]);
});

test('L2b a sloping lane is kept clear at its own height all the way up', () => {
  const ramp = { points: [0, 0, 100, 0], width: 3.66, y: 3, ys: [0, 6] };
  const pieces = levelPieces(ramp);
  assert.equal(pieces.length, 12);
  assert.ok(pieces.every((p, i) => Math.abs(p.y - (i * 0.5 + 0.25)) < 1e-9 && !p.ys));
  assert.deepEqual([pieces[0].points.slice(0, 2), pieces.at(-1).points.slice(2)], [[0, 0], [100, 0]]);
  const index = createLaneIndex();
  index.add(pieces);
  assert.deepEqual(index.cut([4, 4.6, -0.3, 0.3], 0, 3), []); // a trunk at its foot
  assert.deepEqual(index.cut([92, 92.6, -0.3, 0.3], 0, 5), [[92, 92.6, -0.3, 0.3, 0, 5]]); // one under its top
  assert.deepEqual(index.cut([92, 92.6, -0.3, 0.3], 5, 9), []); // one on it
  assert.deepEqual(index.cut([4, 20, -3, 3], 6.5, 9), [[4, 20, -3, 3, 6.5, 9]]); // a sign well over its foot
});

test('L3 the fix works from the same road tiles and S1 districts the traffic does', () => {
  const s1 = fs.readFileSync('src/districts/s1Boulevard.district.ts', 'utf8');
  const clear = fs.readFileSync('src/districts/laneClear.ts', 'utf8');
  assert.deepEqual(JSON.parse(/S1_Z = (\[[\d, ]+\])/.exec(s1)[1]), S1_Z);
  assert.deepEqual(JSON.parse(/ROADS_S1_Z = (\[[\d, ]+\])/.exec(clear)[1]), S1_Z);
  assert.match(s1, /S1_X: \[number, number\] = \[-460, 440\]/);
  assert.equal(S1_Z[0], EDGE);
});

/** Every district that builds something on the true-size map: the Strip's tiles, Town Square, the planting and every landmark file. */
const DISTRICTS = ['strip', 'stripRoads', 's1Boulevard', 's2TownSquare', 'planting', 'bareLots', 'chains', 'motelRow', ...fs.readdirSync('src/districts').filter((f) => /^hero[A-Za-z]+\.district\.ts$/.test(f)).map((f) => f.replace('.district.ts', ''))];
/** The road tiles stand their own lamps and signals by the post's middle, 1.4 m from a lane's (stripRoads.district.ts), so a post's side may come to 1 m. */
const ROAD_POSTS = 1;
const roads = (id) => id.startsWith('strip-roads-');
let built = null;
const districtsBuilt = () => (built ??= solidsOf(DISTRICTS));

test('L4 no solid of any true-size district stands in a driving lane', { timeout: 300_000 }, async () => {
  const districts = await districtsBuilt();
  const cells = new Map();
  let solids = 0;
  for (const [id, list] of districts) {
    for (const c of list) {
      solids++;
      for (let i = Math.floor((c.minX - 3) / 16); i <= Math.floor((c.maxX + 3) / 16); i++) {
        for (let j = Math.floor((c.minZ - 3) / 16); j <= Math.floor((c.maxZ + 3) / 16); j++) {
          const key = `${i},${j}`;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push([id, c]);
        }
      }
    }
  }
  const lanes = allLanes();
  const bad = new Map();
  for (const l of lanes) {
    for (let i = 0; i + 3 < l.points.length; i += 2) {
      const [ax, az, bx, bz] = l.points.slice(i, i + 4);
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5));
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n;
        const z = az + ((bz - az) * k) / n;
        for (const [id, c] of cells.get(`${Math.floor(x / 16)},${Math.floor(z / 16)}`) ?? []) {
          // reaching from under a car's roof to over its sill
          if (c.minY >= l.y + 1.5 || c.topY <= l.y + 0.4 || off(c, x, z) >= (roads(id) ? ROAD_POSTS : IN_THE_WAY)) continue;
          if (!bad.has(c)) bad.set(c, `${id} at ${x.toFixed(1)},${z.toFixed(1)} (${l.id})`);
        }
      }
    }
  }
  assert.ok(DISTRICTS.length >= 31 && solids > 30_000 && lanes.length > 10_000, `${DISTRICTS.length} files, ${solids} solids, ${lanes.length} lanes`);
  assert.equal(bad.size, 0, `${bad.size} solids in a lane: ${[...bad.values()].slice(0, 8).join('; ')}`);
});

test('L5 nothing a true-size district draws stands in a driving lane either: what looks open is open', { timeout: 300_000 }, async () => {
  const found = drawnInLanes(await districtsBuilt(), allLanes(), IN_THE_WAY);
  // the road tiles draw the road itself (curbs, medians, footbridge piers), which this cannot tell from a thing standing on it: not covered here
  for (const id of found.keys()) if (roads(id)) found.delete(id);
  assert.equal(found.size, 0, [...found].map(([id, places]) => `${id}: ${places.size} places, e.g. ${[...places].slice(0, 3).join('; ')}`).join('\n'));
});

test('L5b no stump of a wall is left across a lane: what was cut open is cut to the ground', { timeout: 300_000 }, async () => {
  const found = drawnInLanes(await districtsBuilt(), allLanes(), 1, { low: 0.15, standing: true });
  /** The edge of the lawns on Bellagio's drive, a foot high at the lane's side. */
  const known = new Set(['planting-bellagio']);
  for (const id of found.keys()) if (roads(id) || known.has(id)) found.delete(id);
  assert.equal(found.size, 0, [...found].map(([id, places]) => `${id}: ${places.size} places, e.g. ${[...places].slice(0, 3).join('; ')}`).join('\n'));
});

test('L5c no resort lays its paving over a main street: what looks like a plaza is not driven on', { timeout: 300_000 }, async () => {
  const main = new Set([...read('south'), ...read('strip'), ...read('strat')].flatMap((c) => c.ways).filter((w) => w.k === 'road' && /^(primary|secondary)$/.test(w.cls)).map((w) => String(w.id)));
  const lanes = allLanes().filter((l) => main.has(/way\/(\d+)/.exec(l.id)?.[1]));
  assert.ok(lanes.length > 500, `${lanes.length} lanes`);
  const found = drawnInLanes(await districtsBuilt(), lanes, 1, { low: 0.015 });
  // (the generic lots lie under the road; the southern districts draw the road itself)
  for (const id of found.keys()) if (!id.startsWith('hero')) found.delete(id);
  assert.equal(found.size, 0, [...found].map(([id, places]) => `${id}: ${places.size} places, e.g. ${[...places].slice(0, 3).join('; ')}`).join('\n'));
});

test('L5d nobody on the sidewalks walks through what is built there (data/street/walk-solids.json: run scripts/osm-landmark-solids.mjs again)', { timeout: 300_000 }, async () => {
  const got = await districtsBuilt();
  const walks = [...got.builders].filter(([id]) => /^(strip-roads|s1-|s2-)/.test(id)).flatMap(([, b]) => b.mount.userData.walkways ?? []).filter((w) => w.kind !== 'bridge');
  assert.ok(walks.length > 3000, `${walks.length} walks`);
  const found = drawnInLanes(got, walks.map((w) => ({ id: w.id, y: w.y, points: w.points })), 0.2, { low: 0.5 });
  for (const id of found.keys()) if (roads(id)) found.delete(id);
  const places = [...found].map(([id, at]) => `${id}: ${at.size} places, e.g. ${[...at].slice(0, 3).join('; ')}`);
  // (a corner cut by a hand's breadth here and there; 12-27: 1)
  assert.ok([...found.values()].reduce((s, at) => s + at.size, 0) <= 3, places.join('\n'));
});

test('L7 no fire hydrant stands in a wall (data/street/hydrant-walls.json: run scripts/hydrant-walls.mjs again)', { timeout: 300_000 }, async () => {
  const got = await districtsBuilt();
  const all = hydrantsOf(got);
  assert.ok(all.length > 2000, `${all.length} hydrants`);
  const bad = inSomething(all, got).map(([h, , id]) => `${id}: ${h[0].toFixed(1)}, ${h[2].toFixed(1)}`);
  assert.ok(bad.length <= 3, `${bad.length} of ${all.length}: ${bad.slice(0, 12).join('; ')}`);
});

test('L6 the way from the sidewalk to every door is open: no plant, planter or post before it', { timeout: 300_000 }, async () => {
  const got = await districtsBuilt();
  const doors = doorsOf(got, JSON.parse(fs.readFileSync('checks/walk-insides.json', 'utf8')).walks);
  const lanes = streets(EDGE);
  /**
   * The signal mast on Harmon's corner stands two strides off Sugar Factory's wide front; the walk is open on both sides of it. Vanderpump's door is behind
   * the railing along the curb of Flamingo Road's corner: people come to it along the walk, inside the railing. The Flamingo Road footbridge lands before
   * Spanish Steps: the way round the foot of its stairs is held below. Diamond is a building on its corner: the nearest street lies round that corner
   * from its door, which opens on the lot (held below too). The Grand Bazaar's way in is from the Boulevard's walk, along its south row of stalls: straight from the street behind
   * them it is through a stall. Topgolf's doors look at its lot, away from the nearest street, which lies past the building (held below). The Dotty's on
   * West Sahara looks at its lot in the same way: from the avenue he comes up the lot, not along the wall under the roof on piers (held below). The Chapel of the
   * Flowers' door is in its court, behind the wing along the street: people come up the drive beside the wing (held below). Turnberry Place has a wall along
   * Paradise Road: people come to Tower Three through the gate and up the drives (held below). Atomic Golf's bays look at its field, on the far side of the
   * building from the street: people come to them through the lobby (stripicons.test.mjs SI3 walks it). The Chapel of the Bells' door is in its long side: from
   * the sidewalk people come up the drive, not along the wall (held below).
   */
  const known = new Set(['Sugar Factory', 'inside-vanderpump', 'Spanish Steps', 'Diamond', 'inside-grand-bazaar', 'Topgolf', 'inside-dottys-west', CHAPELS.flowers.name, 'Turnberry Place Tower Three Front Desk', 'Atomic Golf', 'Chapel of the Bells']);
  const gate = [[1602, -2501.4], [1580, -2503], [1566, -2504], [1556, -2504], [1552, -2490], [1547, -2480], [1540, -2472], [1555, -2457], [1551, -2446], [1553.4, -2436], [1553.4, -2433.4]];
  for (let i = 0; i + 1 < gate.length; i++) assert.deepEqual(inTheWay(got, gate[i], gate[i + 1]).map(([id, c]) => `${id} ${c.minX.toFixed(1)} ${c.minZ.toFixed(1)}`), [], 'the way through the gate of Turnberry Place to Tower Three');
  assert.deepEqual(inTheWay(got, [26.5, 118.5], [41.8, 118.5]).map(([id]) => id), [], 'the way into the Grand Bazaar');
  assert.deepEqual(inTheWay(got, [-371.2, -1318.8], [-377, -1313]).map(([id]) => id), [], 'the lot before Diamond');
  assert.deepEqual(inTheWay(got, [790, 997.7], [770.2, 987.2]).map(([id]) => id), [], 'the lot before Topgolf');
  const lot = [[-771, -3242], [-771, -3210], [-778.3, -3209.9]];
  for (let i = 0; i + 1 < lot.length; i++) assert.deepEqual(inTheWay(got, lot[i], lot[i + 1]).map(([id, c]) => `${id} ${c.minX.toFixed(1)} ${c.minZ.toFixed(1)}`), [], 'the lot before the Dotty’s on West Sahara');
  const round = [[-40.6, -35], [-47, -35], [-69.4, -38.7]];
  for (let i = 0; i + 1 < round.length; i++) assert.deepEqual(inTheWay(got, round[i], round[i + 1]).map(([id, c]) => `${id} ${c.minX.toFixed(1)} ${c.minZ.toFixed(1)}`), [], 'the way round the footbridge to Spanish Steps');
  const court = CHAPELS.flowers.way;
  for (let i = 0; i + 1 < court.length; i++) assert.deepEqual(inTheWay(got, court[i], court[i + 1]).map(([id, c]) => `${id} ${c.minX.toFixed(1)} ${c.minZ.toFixed(1)}`), [], 'the way through the court of the Chapel of the Flowers');
  for (let i = 0; i + 1 < BELLS_WAY.length; i++) assert.deepEqual(inTheWay(got, BELLS_WAY[i], BELLS_WAY[i + 1]).map(([id, c]) => `${id} ${c.minX.toFixed(1)} ${c.minZ.toFixed(1)}`), [], 'the drive to the Chapel of the Bells');
  const shut = [];
  const say = ([id, c]) => `${id} at ${((c.minX + c.maxX) / 2).toFixed(1)}, ${((c.minZ + c.maxZ) / 2).toFixed(1)}`;
  for (const d of doors) {
    const { planted, other } = before(got, lanes, d);
    if (planted.length) shut.push(`${d.name}: ${planted.map(say).join(', ')} (src/districts/plantingPlan.ts)`);
    // (a window for cars is come to along its lane)
    if (other.length && !known.has(d.name) && !/Drive-Thru Window$/.test(d.name)) shut.push(`${d.name}: ${other.map(say).join(', ')}`);
  }
  assert.ok(doors.length > 20, `${doors.length} doors`);
  assert.deepEqual(shut, []);
});
