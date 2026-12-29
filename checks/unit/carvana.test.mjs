// The car tower on Twain Avenue (src/districts/heroCarvanaPlan.ts, heroCarvana.district.ts): on its mapped outline and off every street, a car on every side of every
// level but one, and a show that brings a new car down the shaft, through the door and out to a place that is free.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as C from '../../src/districts/heroCarvanaPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { pavement } from './lib/paved.mjs';
import { reach } from './lib/reach.mjs';

const pave = pavement();
const street = (x, z, r) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => pave(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r).length);

test('CV1 it stands where the map has it, nobody draws it twice, and none of it is in a street', () => {
  for (const id of C.CARVANA_IDS) assert.ok(HERO_IDS.has(id));
  for (const [x, z] of [...C.TOWER, ...C.LAMPS, [C.POD.x0, C.POD.z1], [C.POD.x1, C.POD.z1], [C.HOUSE.x0, C.HOUSE.z0], [C.HOUSE.x1, C.HOUSE.z0], ...C.STALLS]) assert.ok(!street(x, z, 0.6), `in a street at ${x}, ${z}`);
  assert.equal(C.CARS, 39);
  assert.ok(C.CROWN > 34 && C.CROWN < 38);
});

test('CV2 the new car comes down inside the shaft, waits for the door, and stops on the pad', () => {
  let was = C.showAt(0);
  assert.ok(was.y > 25);
  for (let t = 0; t <= C.SHOW.out + 2; t += 0.05) {
    const p = C.showAt(t);
    assert.ok(Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z) < 0.7, `it jumps at ${t.toFixed(2)}`);
    if (p.y > 0.2) assert.ok(Math.abs(p.x - C.MID[0]) < 0.3 && Math.abs(p.z - C.MID[1]) < 0.3, `out of the shaft at ${t.toFixed(2)}`);
    if (p.z + 2.6 > C.POD.z1 && p.z - 2.6 < C.POD.z1) assert.ok(p.door > 0.95, `through a shut door at ${t.toFixed(2)}`);
    was = p;
  }
  assert.deepEqual([was.x, was.z, was.door].map((v) => +v.toFixed(2)), [C.PAD.x, C.PAD.z, 0]);
  assert.ok(Math.abs(Math.sin(was.yaw - C.PAD.yaw)) < 1e-6);
});

const built = await solidsOf(['heroCarvana'], '?district=strip&map=real', []);
const b = built.builders.get('hero-carvana');

test('CV3 he gets to the coin post and round the house, not into it; the pad is free for the car', () => {
  const now = reach(b.colliders, -770, -806, [-815, -750, -855, -798]);
  const spot = b.shopSpots.find((s) => s.catalog === 'dealer');
  assert.ok(now.from(spot.position.x, spot.position.z) < 0.4);
  assert.ok(now.from(...C.MID) > 1.5, 'into the tower');
  assert.ok(now.from(-784, -846) < 0.4, 'round the back');
  const P = C.PAD;
  assert.deepEqual(b.colliders.filter((c) => c.topY > 0.3 && c.minY < 2 && c.maxX > P.x - 1.1 && c.minX < P.x + 1.1 && c.maxZ > P.z - 2.7 && c.minZ < P.z + 2.7), []);
  let cars = 0;
  b.mount.traverse((o) => { if (o.name === 'tower cars') cars = Math.max(cars, 0) + o.count; });
  assert.equal(cars / 2, C.CARS);
});

test('CV4 no text in it has a long dash', () => {
  assert.doesNotMatch(['heroCarvana.district.ts', 'heroCarvanaPlan.ts'].map((f) => fs.readFileSync(`src/districts/${f}`, 'utf8')).join(''), /—/);
});
