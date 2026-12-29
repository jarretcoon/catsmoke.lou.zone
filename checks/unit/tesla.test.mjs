// The two Tesla stores (src/metro/places/teslaWest.ts, teslaEast.ts): each on its outline of the map, shut to him but for the desk at its door, the Roadster out front to take,
// nothing of it in a street, and the phone's way to it leads to the door he can use.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { streetsOf } from '../../src/metro/cells.ts';
import { TESLA_EAST } from '../../src/metro/places/teslaEastPlan.ts';
import { TESLA_WEST } from '../../src/metro/places/teslaWestPlan.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { reach } from './lib/reach.mjs';
import { outlinesOf, squareAt } from './lib/valley-place.mjs';

const STORES = [
  { file: 'teslaWest', plan: TESLA_WEST, way: 'way/822370127', cars: 8 },
  { file: 'teslaEast', plan: TESLA_EAST, way: 'way/370646056', cars: 5 },
];
const own = [...fs.readFileSync('src/realMap/moneySpots.ts', 'utf8').matchAll(/name: 'Tesla', x: (-?[\d.]+), z: (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);

for (const { file, plan, way, cars } of STORES) {
  const { x, z } = plan.origin;
  const square = squareAt(x, z);
  const { game, THREE } = await solidsOf([], '?district=strip&map=real', [`metro/places/${file}.ts`, 'metro/landmarks.ts', 'districts/laneClear.ts', 'world/carPool.ts']);
  const road = game.lanesOf([streetsOf(square.file)]);
  const [def] = game.landmarkRows([{ site: game.site }], road);
  const hero = new game.DistrictBuilder(new THREE.Scene(), { ...def, frame: { x: def.origin.x, y: 0, z: def.origin.z }, seed: 0 }, true);
  for (const _ of def.build(hero)) void _;
  const ring = outlinesOf(square.file).get(way).polys[0].o;

  test(`${file}: its walls stand on its outline and keep him out`, () => {
    const box = [x - 60, x + 60, z - 60, z + 60];
    const desk = hero.shopSpots.find((s) => s.catalog === 'dealer');
    assert.ok(desk, 'a desk that sells cars');
    const now = reach(hero.colliders, desk.position.x, desk.position.z, box);
    let area = 0, sx = 0, sz = 0;
    ring.forEach(([ax, az], i) => { const [bx, bz] = ring[(i + 1) % ring.length]; const q = ax * bz - bx * az; area += q; sx += (ax + bx) * q; sz += (az + bz) * q; });
    const mid = [sx / (3 * area), sz / (3 * area)];
    assert.ok(now.from(...mid) > 5, `he is in the middle of it (${now.from(...mid).toFixed(1)})`);
    const front = [x + Math.sin(plan.yaw) * 14, z + Math.cos(plan.yaw) * 14];
    assert.ok(now.from(...front) < 0.6, 'he comes to the desk from the lot');
    for (const [px, pz] of ring) assert.ok(hero.colliders.some((c) => px > c.minX - 1.4 && px < c.maxX + 1.4 && pz > c.minZ - 1.4 && pz < c.maxZ + 1.4), `a corner at ${px}, ${pz}`);
  });

  test(`${file}: the Roadster and ${cars} more stand before it, none in a street`, () => {
    const mine = game.farCars.filter((c) => Math.hypot(c.x - x, c.z - z) < 60);
    assert.equal(mine.filter((c) => c.kind === 'roadster').length, 1);
    assert.equal(mine.length, cars + 1);
    for (const c of mine) assert.ok(!road.paved(c.x, c.z, 1), `${c.kind} at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}`);
    for (const [i, a] of mine.entries()) for (const c of mine.slice(i + 1)) assert.ok(Math.hypot(a.x - c.x, a.z - c.z) > 2.4, 'two cars in one place');
  });

  test(`${file}: the phone's way leads to its own door`, () => {
    const desk = hero.shopSpots.find((s) => s.catalog === 'dealer').position;
    assert.ok(own.some(([px, pz]) => Math.hypot(px - desk.x, pz - desk.z) < 0.3), `${desk.x.toFixed(2)}, ${desk.z.toFixed(2)}`);
  });
}
