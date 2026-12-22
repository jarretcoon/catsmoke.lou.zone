// Nothing solid the Strip's buildings make stands in a driving lane. The district files are run for real (checks/unit/lib/districts-headless.mjs)
// and every solid they hand the game is held against every lane the traffic drives on.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { clearOf, createLaneIndex } from '../../src/world/laneBoxes.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { localChunks, oneOwner, stripTiles } from '../../src/districts/stripTiles.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { drawnInLanes } from './lib/drawn-in-lanes.mjs';

const EDGE = 2300;
/** The cars lane's own line: half a car and a post (stripRoads.district.ts LANE_CLEAR). Walls are cut further back, to the lane's edge. */
const IN_THE_WAY = 1.4;
const read = (area) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => /^e.*\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));

/** S1's four districts: the same chunks and the same cut its own lanes are made from (s1Boulevard.district.ts, lifeOf). */
const S1_Z = [2300, 3165, 4030, 4895, 5700];
const s1Chunks = fs.readdirSync('data/osm/chunks/south').filter((f) => /^e(-01|\+00)_n(-02|-01|\+00)\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/south/${f}`, 'utf8')));

/** Every lane the traffic drives on: the road tiles', and S1's south of them. */
function allLanes() {
  const sets = oneOwner(oneOwner(read('south'), read('strip')), read('strat'));
  const tiles = stripTiles(EDGE).flatMap((t) => pathsOf({ sets: [{ id: 'south', chunks: localChunks(t, sets) }], cut: [t.x0, t.z0, t.x1, t.z1], ground: { y: () => 0 } }).lanes);
  const south = S1_Z.slice(1).flatMap((z1, i) => pathsOf({ sets: [{ id: 'south', chunks: s1Chunks }], cut: [-460, S1_Z[i], 440, z1], ground: { y: () => 0 } }).lanes);
  // Town Square's own streets, west of S1
  const west = pathsOf({ sets: [{ id: 'south', chunks: s1Chunks }], cut: [-690, 4860, -460, 5760], ground: { y: () => 0 } }).lanes;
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

test('L3 the fix works from the same road tiles and S1 districts the traffic does', () => {
  const s1 = fs.readFileSync('src/districts/s1Boulevard.district.ts', 'utf8');
  const clear = fs.readFileSync('src/districts/laneClear.ts', 'utf8');
  assert.deepEqual(JSON.parse(/S1_Z = (\[[\d, ]+\])/.exec(s1)[1]), S1_Z);
  assert.deepEqual(JSON.parse(/ROADS_S1_Z = (\[[\d, ]+\])/.exec(clear)[1]), S1_Z);
  assert.match(s1, /S1_X: \[number, number\] = \[-460, 440\]/);
  assert.equal(S1_Z[0], EDGE);
});

/** Every district that builds something on the true-size map: the Strip's tiles, Town Square, the planting and every landmark file. */
const DISTRICTS = ['strip', 'stripRoads', 's1Boulevard', 's2TownSquare', 'planting', ...fs.readdirSync('src/districts').filter((f) => /^hero[A-Za-z]+\.district\.ts$/.test(f)).map((f) => f.replace('.district.ts', ''))];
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

test('L6 no flat surface of a district lies over a driving lane: paving drawn above road level hides the road and its paint', { timeout: 300_000 }, async () => {
  const districts = await districtsBuilt();
  const { THREE, builders } = districts;
  const cells = new Map();
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const [id, b] of builders) {
    if (roads(id) || /^s[12]-/.test(id)) continue; // these draw the roads themselves
    b.mount.updateMatrixWorld(true);
    b.mount.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || [o.material].flat()[0].transparent) return; // a see-through decal hides nothing
      const p = o.geometry.getAttribute('position');
      const ix = o.geometry.index;
      for (let i = 0; i + 2 < (ix ? ix.count : p.count); i += 3) {
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld);
        if (!v.every((q) => q.y > 0.0015 && q.y < 0.1 && Math.abs(q.y - v[0].y) < 0.01)) continue;
        const tri = [id, v[0].x, v[0].z, v[1].x, v[1].z, v[2].x, v[2].z];
        for (let gx = Math.floor(Math.min(v[0].x, v[1].x, v[2].x) / 8); gx <= Math.floor(Math.max(v[0].x, v[1].x, v[2].x) / 8); gx++)
          for (let gz = Math.floor(Math.min(v[0].z, v[1].z, v[2].z) / 8); gz <= Math.floor(Math.max(v[0].z, v[1].z, v[2].z) / 8); gz++) {
            const key = `${gx},${gz}`;
            if (!cells.has(key)) cells.set(key, []);
            cells.get(key).push(tri);
          }
      }
    });
  }
  const side = (x, z, ax, az, bx, bz) => (x - bx) * (az - bz) - (ax - bx) * (z - bz);
  const over = (x, z, [, ax, az, bx, bz, cx, cz]) => {
    const s = [side(x, z, ax, az, bx, bz), side(x, z, bx, bz, cx, cz), side(x, z, cx, cz, ax, az)];
    return !(s.some((n) => n < 0) && s.some((n) => n > 0));
  };
  const bad = new Map();
  for (const l of allLanes().filter((l) => Math.abs(l.y) < 0.02)) {
    for (let i = 0; i + 3 < l.points.length; i += 2) {
      const [ax, az, bx, bz] = l.points.slice(i, i + 4);
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 3));
      for (let k = 0; k < n; k++) {
        const x = ax + ((bx - ax) * (k + 0.5)) / n;
        const z = az + ((bz - az) * (k + 0.5)) / n;
        const hit = (cells.get(`${Math.floor(x / 8)},${Math.floor(z / 8)}`) ?? []).find((t) => over(x, z, t));
        if (hit) bad.set(hit[0], [(bad.get(hit[0])?.[0] ?? 0) + 1, `${x.toFixed(0)},${z.toFixed(0)}`]);
      }
    }
  }
  assert.equal(bad.size, 0, [...bad].map(([id, [n, at]]) => `${id}: ${n} lane spots, e.g. ${at}`).join('\n'));
});
