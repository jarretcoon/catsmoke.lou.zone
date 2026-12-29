// The Miracle Mile Shops' Strip front and Harmon Corner (src/districts/heroPlanetBend.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import { BEND, DOORS, FRONT, HARMON, Path } from '../../src/districts/heroPlanetBend.ts';
import { CORNER, MALL, ROADS } from '../../src/districts/heroPlanetPlan.ts';
import { near, within } from '../../src/districts/rowGeo.ts';

test('both fronts run south along their outline, with the street on the outside', () => {
  for (const [ring, whole] of [[FRONT, MALL], [BEND, CORNER]]) {
    const p = new Path(ring);
    assert.ok(ring[0][1] < ring.at(-1)[1]);
    for (let s = 2; s < p.len - 2; s += 2) {
      const [x, z] = p.p(s, 0.4);
      assert.ok(!within(whole, x, z), `0.4 m out at ${s.toFixed(0)} m is inside the building (${x.toFixed(1)}, ${z.toFixed(1)})`);
      const [ix, iz] = p.p(s, -0.4);
      assert.ok(within(whole, ix, iz), `0.4 m in at ${s.toFixed(0)} m is outside (${ix.toFixed(1)}, ${iz.toFixed(1)})`);
    }
  }
});

test("the curved screen is the operator's: 93 m along the bend, 18.3 m high", () => {
  const p = new Path(BEND);
  const from = p.at[BEND.findIndex(([, z]) => z === HARMON.ledFrom)];
  assert.ok(Math.abs(p.len - from - 93.3) < 4, `${(p.len - from).toFixed(1)} m`);
  assert.ok(Math.abs(HARMON.led1 - HARMON.led0 - 18.3) < 0.1);
});

test('nobody in front of the shops stands in a lane, and the doors of the insides are on the front', () => {
  // (past Harmon Corner's last shop a service drive runs in under the building: the wall is open there)
  for (const [ring, last] of [[FRONT, FRONT.length - 1], [BEND, 5]]) {
    const p = new Path(ring);
    for (let s = 6; s < p.at[last] - 1; s += 3) assert.ok(!near(...p.p(s, 1.5), ROADS, 3), `a lane at ${p.p(s, 1.5).map(Math.round)}`);
  }
  const zs = FRONT.map(([, z]) => z);
  for (const z of Object.values(DOORS)) assert.ok(z > Math.min(...zs) && z < Math.max(...zs));
});
