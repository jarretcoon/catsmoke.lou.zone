// The short cuts that took two seconds off the start: each must answer exactly what the long way round does.
import assert from 'node:assert/strict';
import test from 'node:test';
import { inRing, insideOf } from '../../src/districts/airportPlan.ts';
import { VALLEY_KEPT, keptGround } from '../../src/metro/valleyIds.ts';
import { MONORAIL, columns } from '../../src/realMap/railLines.ts';
import { hash32, hashOn } from '../../src/world/hash.ts';
import { solidsOf } from './lib/districts-headless.mjs';

test('a hash goes on from the hash of its beginning', () => {
  for (const [a, b] of [['yard', '12,7'], ['', 'x'], ['grass 64 1 3', ',4'], ['a', '']]) assert.equal(hashOn(hash32(a), b), hash32(a + b));
});

test('insideOf says what inRing says, in the box and out of it', () => {
  const ring = [[0, 0], [40, 5], [35, 30], [20, 12], [5, 34]];
  const inside = insideOf(ring);
  let yes = 0;
  for (let x = -5; x <= 45; x += 1.25) for (let z = -5; z <= 40; z += 1.25) {
    assert.equal(inside(x, z), inRing(x, z, ring), `${x}, ${z}`);
    if (inside(x, z)) yes++;
  }
  assert.ok(yes > 200);
  assert.equal(insideOf(ring), inside, 'made once for a ring');
});

test('the ground a landmark keeps is found at every box, its corners and just outside', () => {
  const slow = (x, z) => VALLEY_KEPT.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
  for (const [x0, x1, z0, z1] of VALLEY_KEPT) for (const x of [x0 - 0.5, x0 + 0.5, (x0 + x1) / 2, x1 - 0.5, x1 + 0.5]) for (const z of [z0 - 0.5, z0 + 0.5, (z0 + z1) / 2, z1 - 0.5, z1 + 0.5]) assert.equal(keptGround(x, z), slow(x, z), `${x}, ${z}`);
});

test("a stretch's columns are the whole line's that stand near it", () => {
  const taken = (x, z) => Math.sin(x / 9) * Math.cos(z / 7) > 0.6; // (something in the way here and there)
  const whole = columns(MONORAIL, taken);
  for (let z0 = -4000; z0 < 3000; z0 += 500) {
    const mine = columns(MONORAIL, taken, (_, z) => z > z0 - 30 && z < z0 + 530).filter((c) => c.z > z0 && c.z < z0 + 500);
    assert.deepEqual(mine, whole.filter((c) => c.z > z0 && c.z < z0 + 500), `from ${z0}`);
  }
  assert.ok(whole.length > 50);
});

test('the skyline asks for the lanes of a few tiles only, and no other lane runs through a tower', async () => {
  const s = await solidsOf(['strip'], '?district=strip&map=real', ['districts/laneClear.ts']);
  const b = s.builders.get('strip-skyline');
  const walls = () => JSON.stringify(b.colliders.map((c) => [c.minX, c.maxX, c.minZ, c.maxZ, c.minY, c.topY]));
  const before = walls();
  for (const _ of (await s.game.lanes()).keepClear(b)); // (every tile's this time)
  assert.ok(walls() === before, 'a tower stands in a lane of a tile that SKYLINE_LANES in strip.district.ts leaves out');
});
