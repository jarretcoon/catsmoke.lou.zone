// The Shelby museum (src/districts/shelbyPlan.ts, heroShelby.district.ts): on its mapped outline, a way in on foot and out by car, and every car on show his to take.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { inRing } from '../../src/districts/airportPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as S from '../../src/districts/shelbyPlan.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement, roadsIn } from './lib/paved.mjs';

const out = await solidsOf(['heroShelby'], '?map=real', ['shopCatalogs.ts', 'world/carPool.ts']);
const b = out.builders.get(S.SHELBY.id);
const solids = out.get(S.SHELBY.id);
const within = (x, z, q, by = 0) => x > q.x0 - by && x < q.x1 + by && z > q.z0 - by && z < q.z1 + by;
const hit = (x, z, r, list = solids) => list.some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r && (c.minY ?? 0) < 0.9 && c.topY > 0.3);
/** Everywhere a body of radius r gets from a spot, on a half metre grid. */
const reach = (x0, z0, r, list = solids) => {
  const seen = new Set();
  for (const line = [[Math.round(x0 * 2), Math.round(z0 * 2)]]; line.length;) {
    const [i, j] = line.pop();
    const [x, z] = [i / 2, j / 2];
    if (seen.has(`${i},${j}`) || !within(x, z, S.SHELBY.site) || hit(x, z, r, list)) continue;
    seen.add(`${i},${j}`);
    line.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  return (x, z) => seen.has(`${Math.round(x * 2)},${Math.round(z * 2)}`);
};
/** The corners of a car's own box, a little inside it. */
const corners = (c, long = 4.2, wide = 1.7) => [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1], [0, 0]].map(([a, s]) => [c.x + (Math.sin(c.yaw) * a * long) / 2 + (Math.cos(c.yaw) * s * wide) / 2, c.z + (Math.cos(c.yaw) * a * long) / 2 - (Math.sin(c.yaw) * s * wide) / 2]);

test('SH1 the hall and the offices fill the map’s outline, off the roads, and nobody draws it twice', () => {
  assert.ok(HERO_IDS.has(S.SHELBY_ID));
  const all = fs.readdirSync('data/osm/areas/south').flatMap((f) => JSON.parse(fs.readFileSync(`data/osm/areas/south/${f}`, 'utf8')).areas ?? []);
  const mapped = all.find((a) => a.id === S.SHELBY_ID)?.polys[0].o;
  assert.ok(mapped, 'the outline is in the map');
  const road = pavement(roadsIn(-700, -500, 4690, 4860));
  let [inside, off] = [0, 0];
  for (let x = -649.5; x < -533; x += 1) for (let z = 4713.5; z < 4838; z += 1) {
    const mine = within(x, z, S.HALL) || within(x, z, S.OFFICES);
    if (inRing(x, z, mapped)) inside++;
    if (inRing(x, z, mapped) !== mine) off++;
    if (mine) assert.deepEqual(road(x, z), [], `a road at ${x}, ${z}`);
  }
  assert.ok(inside > 11000 && off / inside < 0.02, `${off} of ${inside} spots differ`);
});

test('SH2 no car stands in a wall, in another car or in a pylon; palms stand in their beds', () => {
  const cars = S.EXHIBITS.map((c) => corners(c, 4.6, 1.9));
  for (const [i, c] of S.EXHIBITS.entries()) {
    const indoors = c.x > S.HALL.x0;
    for (const [x, z] of cars[i]) {
      assert.ok(indoors ? within(x, z, S.SHOW, -0.15) : !within(x, z, S.HALL, 0.3) && !within(x, z, S.OFFICES, 0.3), `car ${i} is in a wall at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      assert.ok(!S.PYLONS.some(([px, pz]) => Math.hypot(px - x, pz - z) < 1) && !S.PALMS.some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.8), `car ${i} is in a pylon or a palm`);
      assert.ok(!within(x, z, { x0: S.COUNTER.x0, x1: S.COUNTER.x1, z0: S.COUNTER.z - 0.4, z1: S.COUNTER.z + 0.4 }, 0.8), `car ${i} is in the counter`);
    }
    for (const [j, d] of S.EXHIBITS.entries()) if (j !== i) for (const [x, z] of cars[i]) {
      const [dx, dz] = [x - d.x, z - d.z];
      const [along, side] = [dx * Math.sin(d.yaw) + dz * Math.cos(d.yaw), dx * Math.cos(d.yaw) - dz * Math.sin(d.yaw)];
      assert.ok(Math.abs(along) > 2.4 || Math.abs(side) > 1.25, `cars ${i} and ${j} touch at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  for (const [x, z] of S.PALMS) assert.ok(S.BEDS.some(([x0, x1, z0, z1]) => within(x, z, { x0, x1, z0, z1 }, -0.4)), `the palm at ${x}, ${z} is not in a bed`);
  for (const [x0, x1, z0, z1] of S.BEDS) assert.ok(!(x1 > S.HALL.x0 && z0 > S.HALL.z0 && z1 < S.HALL.z1) && !(x1 > S.OFFICES.x0 && x0 < S.OFFICES.x1 && z1 > S.OFFICES.z0 && z0 < S.OFFICES.z1), 'a bed in the building');
});

test('SH3 he walks in from the street, all round the hall, to the store and within reach of every car', () => {
  const go = reach(-663.5, 4727, 0.24);
  assert.ok(go(-630, 4726), 'in through the front');
  const mark = DOORS.find((d) => d.inside === S.SHELBY.id);
  assert.ok(mark?.landmark && mark.x === S.HALL.x0 && mark.z === S.FRONT.z, 'and the maps show the way in');
  assert.ok(go(-590, 4737) && go(-606, 4746), 'to the back of the hall');
  const desk = b.shopSpots.find((s) => s.catalog === 'shelby-store');
  assert.ok(desk && go(desk.position.x, desk.position.z), 'to the counter');
  for (const c of S.EXHIBITS) {
    let near = 99;
    for (let x = c.x - 7; x <= c.x + 7; x += 0.5) for (let z = c.z - 7; z <= c.z + 7; z += 0.5) if (go(x, z)) near = Math.min(near, Math.hypot(x - c.x, z - c.z));
    assert.ok(near < 3.2, `the nearest he gets to the ${c.kind} at ${c.x}, ${c.z} is ${near.toFixed(1)} m`);
  }
  for (const p of S.PEOPLE) for (const [x, z] of p.pts) assert.ok(!hit(x, z, 0.35), `somebody stands in something at ${x}, ${z}`);
  assert.ok(!go(-560, 4780), 'the workshop is shut');
});

test('SH4 each car on show can be driven out to the street, with all the others still standing', () => {
  new out.THREE.Scene().add(b.mount); // (a car is there to take only while its district is in the world)
  const keys = ['minX', 'maxX', 'minZ', 'maxZ', 'minY', 'topY'];
  for (const c of S.EXHIBITS) {
    const f = out.game.nearestFarCar(new out.THREE.Vector3(c.x, 0.1, c.z));
    assert.ok(f && f.kind === c.kind && f.color === c.color && Math.hypot(f.x - c.x, f.z - c.z) < 0.01, `the ${c.kind} at ${c.x}, ${c.z} is not there to take`);
    assert.ok(hit(c.x, c.z, 0), 'it is solid while it stands there');
    const was = solids.map((q) => keys.map((k) => q[k]));
    f.hide();
    assert.ok(!hit(c.x, c.z, 0), 'and gone when he has it');
    const go = reach(c.x, c.z, 1.05);
    assert.ok(go(-662.5, 4726), `no way out for the ${c.kind} at ${c.x}, ${c.z}`);
    for (const [i, q] of solids.entries()) for (const [j, k] of keys.entries()) q[k] = was[i][j];
  }
});
