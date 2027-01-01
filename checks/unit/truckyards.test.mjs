// The valley's warehouse districts outdoors (src/metro/yardPlan.ts, yards.ts) and the vehicles that are no cars (src/world/parkedRigs.ts).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { areasOf } from '../../src/metro/cells.ts';
import { TRAILER, containerStacks, docksOf, trailerRows } from '../../src/metro/yardPlan.ts';
import { centroid, ringsAt } from '../../src/world/buildingGen.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

test('the docks are on the wall with room in front, look away from it and stand a truck\'s width apart', () => {
  const hall = rect(0, 80, 0, 50);
  const docks = docksOf(hall, 4000, ringsAt([hall]), (x, z) => !ringsAt([hall])(x, z) && z > 0 && x > -20 && x < 100); // (a street runs along z 0)
  assert.ok(docks.length > 14, `${docks.length} docks`);
  for (const d of docks) assert.ok(Math.abs(d.z - 50) < 0.01 && Math.abs(d.yaw) < 0.01, `a dock at ${d.x}, ${d.z} looking ${d.yaw}`);
  for (let i = 1; i < docks.length; i++) assert.ok(Math.abs(Math.abs(docks[i].x - docks[i - 1].x) - 4.1) < 0.01);
  assert.equal(docksOf(hall, 4000, ringsAt([hall]), () => false).length, 0);
  assert.equal(docksOf(hall, 12000, ringsAt([hall]), (x, z) => !ringsAt([hall])(x, z)).filter((d) => Math.abs(d.z - 50) > 1).length > 8, true); // (a big one has them on two)
});

test('trailers stand in their block, noses to the aisle, none in another; containers too', () => {
  for (const block of [rect(100, 220, -60, 10), rect(-40, 12, 0, 90)]) {
    const { trailers, lines } = trailerRows(block);
    assert.ok(trailers.length > 10 && lines.length > trailers.length, `${trailers.length} trailers`);
    const inside = ringsAt([block]);
    for (const [i, t] of trailers.entries()) {
      for (const s of [-1, 1]) assert.ok(inside(t.x + Math.sin(t.yaw) * s * (TRAILER.long / 2 - 0.1), t.z + Math.cos(t.yaw) * s * (TRAILER.long / 2 - 0.1)), `one sticks out at ${t.x}, ${t.z}`);
      for (const o of trailers.slice(0, i)) assert.ok(Math.hypot(t.x - o.x, t.z - o.z) > 3.9);
    }
    const stacks = containerStacks(block);
    assert.ok(stacks.length > 5 && stacks.every((s) => inside(s.x, s.z) && s.high > 0 && s.high < 4), `${stacks.length} stacks`);
  }
});

test('a warehouse district has its docks, trailers and a truck or two to take, and nothing of it stands in a street or a wall', async () => {
  const { game, THREE } = await solidsOf([], '?district=strip&map=real', ['metro/metroTown.ts', 'districts/laneClear.ts', 'metro/cells.ts', 'world/carPool.ts', 'world/rig.ts']);
  const index = JSON.parse(fs.readFileSync('data/metro/index.json', 'utf8'));
  const file = JSON.parse(fs.readFileSync('data/metro/c2_-5.json', 'utf8'));
  const road = game.lanesOf([game.streetsOf(file)]);
  const areas = areasOf(file);
  const walls = ringsAt(areas.filter((a) => a.k === 'building').flatMap((a) => a.polys.map((p) => p.o)));
  const yards = areas.filter((a) => a.cls === 'trailers').map((a) => centroid(a.polys[0].o));
  assert.ok(yards.length > 5, `${yards.length} blocks of trailers`);
  const rows = game.townRows(file, index, road).map((d) => [d, yards.filter(([x, z]) => x > d.bounds.minX && x < d.bounds.maxX && z > d.bounds.minZ && z < d.bounds.maxZ).length]).sort((p, q) => q[1] - p[1]);
  let stand = 0;
  for (const [d] of rows.slice(0, 2)) {
    const b = new game.DistrictBuilder(new THREE.Scene(), { ...d, frame: { x: d.origin.x, y: 0, z: d.origin.z }, seed: 0 }, true);
    const before = game.farCars.length;
    for (const _ of d.build(b)) void _;
    for (const c of b.colliders.filter((q) => Math.abs(q.topY - TRAILER.high) < 0.01)) {
      const [x, z] = [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2];
      stand++;
      assert.ok(!walls(x, z), `a trailer in a wall at ${x.toFixed(0)}, ${z.toFixed(0)}`);
      assert.ok(!road.blocks(x, z, 0.5), `a trailer in a lane at ${x.toFixed(0)}, ${z.toFixed(0)}`);
    }
    const rigs = game.farCars.slice(before).filter((f) => f.label === 'semi truck');
    for (const f of rigs) {
      // taken: the tractor where it stood, the trailer behind it on the hitch, and both gone when he has left it for good
      const tc = game.promoteFarCar(f);
      assert.equal(tc.spec, 'semi');
      assert.ok(tc.rig.live && game.rigs.includes(tc) && tc.rig.trailer.parent, 'its trailer comes along');
      assert.ok(Math.abs(Math.hypot(tc.rig.trailer.position.x - tc.mesh.position.x, tc.rig.trailer.position.z - tc.mesh.position.z) - tc.rig.kp) < 0.01);
      game.releaseFarCar(tc);
      assert.ok(!game.rigs.includes(tc) && !tc.rig.trailer.parent && f.freed);
    }
    if (rigs.length) stand += 1000;
  }
  assert.ok(stand > 1030, `${stand % 1000} trailers, ${Math.floor(stand / 1000)} squares with a semi`);
});
