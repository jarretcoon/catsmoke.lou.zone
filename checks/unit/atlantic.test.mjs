// Atlantic Aviation (src/districts/atlanticPlan.ts, heroAtlantic.district.ts): on its mapped outline, off the roads round it, nothing in anything else, the way under its
// name open, and both desks within reach.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { inRing } from '../../src/districts/airportPlan.ts';
import * as S from '../../src/districts/atlanticPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { HEADROOM } from '../../src/world/laneBoxes.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn } from './lib/paved.mjs';

const road = pavement(roadsIn(1020, 1170, 1560, 1690));
const out = await solidsOf(['heroAtlantic'], '?map=real', ['shopCatalogs.ts']);
const b = out.builders.get(S.ATLANTIC.id);
const solids = out.get(S.ATLANTIC.id);
const hit = (x, z, r) => solids.some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r && (c.minY ?? 0) < 0.9 && c.topY > 0.3);

test('AA1 the two houses fill the map’s outline, and nobody draws it twice', () => {
  for (const id of S.ATLANTIC_IDS) assert.ok(HERO_IDS.has(id), id);
  const all = ['strip', 'south'].flatMap((d) => fs.readdirSync(`data/osm/areas/${d}`).flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/${d}/${f}`, 'utf8')).areas ?? []));
  const mapped = all.find((a) => a.id === S.ATLANTIC_IDS[0]).polys[0].o;
  let [inside, off] = [0, 0];
  for (let x = 1070; x < 1152; x += 0.7) for (let z = 1600; z < 1666; z += 0.7) {
    const [m, h] = [inRing(x, z, mapped), [S.MAIN, S.WING, S.TOWER].some((r) => inRing(x, z, r))];
    if (m) inside++;
    if (m !== h) off++;
  }
  assert.ok(inside > 3000 && off / inside < 0.03, `${off} of ${inside} spots differ`);
});

test('AA2 beds, stalls, palms and lamps keep off the roads and off the house, and the white canopy clears the drive', () => {
  for (const ring of S.BEDS) for (let x = 1034; x < 1154; x += 1) for (let z = 1574; z < 1602; z += 1) if (inRing(x, z, ring)) assert.deepEqual(road(x, z), [], `a bed in the road at ${x}, ${z}`);
  for (const [x0, x1, z, way] of S.ROWS) for (let x = x0; x <= x1; x += 1) for (const d of [0.2, 2.6, 5]) {
    assert.deepEqual(road(x, z + way * d), [], `a stall in the road at ${x}, ${z}`);
    assert.ok(inRing(x, z + way * d, S.ASPHALT), `a stall off the asphalt at ${x}, ${z + way * d}`);
  }
  for (const [x, z] of S.PALMS) assert.ok(S.BEDS.some((r) => inRing(x, z, r)), `the palm at ${x}, ${z}`);
  for (const [x, z] of [...S.LAMPS, ...S.PORTE.posts]) assert.deepEqual(road(x, z), [], `a post in the road at ${x}, ${z}`);
  assert.ok(S.PORTE.y > HEADROOM);
  for (const c of solids) if ((c.minY ?? 0) < HEADROOM) assert.deepEqual(road((c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2), [], `a wall in the road at ${c.minX}, ${c.minZ}`);
});

test('AA3 the way under the name is open, both desks are within reach, and nobody walks through a wall', () => {
  const [[ax, az], [cx, cz]] = S.NAME_WALL;
  const len = Math.hypot(cx - ax, cz - az);
  const at = (u, v) => [ax + ((cx - ax) * u + (cz - az) * v) / len, az + ((cz - az) * u - (cx - ax) * v) / len].map((q, i) => (i ? q : q));
  const T = S.THROUGH;
  const mid = (T.u0 + T.u1) / 2;
  // (v runs out of the wall, to the northwest)
  const [ox, oz] = [(cz - az) / len, -(cx - ax) / len];
  const out1 = [ax + ((cx - ax) * mid) / len - Math.abs(ox) * 3, az + ((cz - az) * mid) / len - Math.abs(oz) * 3];
  const in1 = [ax + ((cx - ax) * mid) / len + Math.abs(ox) * 4, az + ((cz - az) * mid) / len + Math.abs(oz) * 4];
  assert.ok(!hit(...out1, 0.3) && !hit(...in1, 0.3), `the way through is shut: ${at(mid, 0)}`);
  assert.equal(b.shopSpots.length, 2);
  for (const s of b.shopSpots) assert.ok(out.game.CATALOGS[s.catalog].items.length > 2 && !hit(s.position.x, s.position.z, 0.25), `a desk in a wall at ${s.position.x}, ${s.position.z}`);
  for (const t of b.crowd.tourists) for (const [i, [x, z]] of t.pts.entries()) {
    const [u, v] = t.pts[Math.max(0, i - 1)];
    for (let q = 0; q <= 1; q += 0.1) assert.ok(!hit(u + (x - u) * q, v + (z - v) * q, 0.2), `somebody in a wall by ${x}, ${z}`);
  }
});

test('AA4 every side of the house has its wall, from the ground to the roof: nobody sees the desert through it', () => {
  const T = out.THREE;
  b.mount.updateMatrixWorld(true);
  const walls = [];
  b.mount.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position) return;
    for (const m of [o.material].flat()) m.side = T.DoubleSide;
    walls.push(o);
  });
  const ray = new T.Raycaster();
  ray.far = 1.8;
  const open = [];
  // (the low wing's side toward the house is inside it)
  for (const [ring, tall, shared] of [[S.MAIN, [1, 4.8, 8], 12], [S.WING, [1, 4.8], 4]]) for (const [i, a] of ring.entries()) {
    const c = ring[(i + 1) % ring.length];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (i === shared) continue;
    for (const y of tall) for (const q of [0.12, 0.5, 0.88]) {
      const [x, z, nx, nz] = [a[0] + (c[0] - a[0]) * q, a[1] + (c[1] - a[1]) * q, (c[1] - a[1]) / len, -(c[0] - a[0]) / len];
      const seen = [1, -1].some((s) => (ray.set(new T.Vector3(x + nx * s * 1.4, y, z + nz * s * 1.4), new T.Vector3(-nx * s, 0, -nz * s)), ray.intersectObjects(walls, false).length > 0));
      if (!seen) open.push(`${x.toFixed(0)}, ${z.toFixed(0)} at ${y} m`);
    }
  }
  // (the way through under the name is open on purpose)
  const [[ax, az], [cx, cz]] = S.NAME_WALL;
  const through = open.filter((s) => { const [x, z] = s.split(',').map((q) => parseFloat(q)); return Math.abs((x - ax) * (cz - az) - (z - az) * (cx - ax)) / Math.hypot(cx - ax, cz - az) > 1.5 || !s.endsWith('at 1 m'); });
  assert.deepEqual(through, []);
});
