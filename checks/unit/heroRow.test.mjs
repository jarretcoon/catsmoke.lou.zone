// Planet Hollywood, the Horseshoe, the Vanderpump and Fontainebleau at true size: their plans, their claimed outlines, and that nothing
// solid they stand reaches a road.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clearSolid, facing, LANE, local, near, post, within } from '../../src/districts/rowGeo.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import * as planet from '../../src/districts/heroPlanetPlan.ts';
import * as horseshoe from '../../src/districts/heroHorseshoePlan.ts';
import * as cromwell from '../../src/districts/heroCromwellPlan.ts';
import * as fontainebleau from '../../src/districts/heroFontainebleauPlan.ts';

const PLANS = {
  planet: { plan: planet, ids: planet.PLANET_OSM_IDS, rings: ['MALL', 'TOWER', 'WING_SOUTH', 'WING_NORTH', 'THEATRE', 'GARAGE', 'CORNER'] },
  horseshoe: { plan: horseshoe, ids: horseshoe.HORSESHOE_OSM_IDS, rings: ['CASINO', 'TOWER_EAST', 'TOWER_WEST', 'CANOPY', 'GARAGE', 'OLE_RED', 'GIORDANOS'] },
  cromwell: { plan: cromwell, ids: cromwell.CROMWELL_OSM_IDS, rings: ['HOTEL', 'GARAGE'] },
  fontainebleau: { plan: fontainebleau, ids: fontainebleau.FONTAINEBLEAU_OSM_IDS, rings: ['PODIUM', 'TOWER', 'GARAGE'] },
};

/** How near (x, z) comes to any road centreline. */
const boxReaches = (box, roads, d) => {
  for (const r of roads) {
    for (let i = 1; i < r.length; i++) {
      const n = Math.max(1, Math.ceil(Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1])));
      for (let k = 0; k <= n; k++) {
        const x = r[i - 1][0] + ((r[i][0] - r[i - 1][0]) * k) / n;
        const z = r[i - 1][1] + ((r[i][1] - r[i - 1][1]) * k) / n;
        if (Math.hypot(Math.max(box[0] - x, 0, x - box[1]), Math.max(box[2] - z, 0, z - box[3])) < d) return true;
      }
    }
  }
  return false;
};

/** A stand-in for the builder that only keeps the solid boxes, in world metres. */
const collect = (o) => {
  const boxes = [];
  return { boxes, b: { collider: (x0, x1, z0, z1) => boxes.push([x0 + o.x, x1 + o.x, z0 + o.z, z1 + o.z]) } };
};

for (const [name, { plan, ids, rings }] of Object.entries(PLANS)) {
  test(`${name}: every outline stands on its site and is claimed`, () => {
    for (const key of rings) {
      assert.ok(plan[key].length >= 4, key);
      for (const [x, z] of plan[key]) assert.ok(x >= plan.SITE.x0 && x <= plan.SITE.x1 && z >= plan.SITE.z0 && z <= plan.SITE.z1, `${key} ${x},${z}`);
    }
    assert.equal(new Set(ids).size, ids.length);
    for (const id of ids) assert.ok(HERO_IDS.has(id), id);
  });

  test(`${name}: the solid boxes keep off the roads`, () => {
    for (const key of rings) {
      const { b, boxes } = collect(plan.ORIGIN);
      clearSolid(b, plan[key], plan.ORIGIN, 0, 20, plan.ROADS, 4);
      for (const box of boxes) assert.ok(!boxReaches(box, plan.ROADS, LANE - 0.1), `${key} ${box.map((v) => v.toFixed(1))}`);
    }
  });
}

test('a box fill leaves the road through it open and fills the rest', () => {
  const ring = [[0, 0], [40, 0], [40, 40], [0, 40]];
  const road = [[20, -10], [20, 50]];
  const { b, boxes } = collect({ x: 0, z: 0 });
  clearSolid(b, ring, { x: 0, z: 0 }, 0, 10, [road], 4);
  // the two halves, and the wall between them and the lane
  for (const z of [0.5, 39.5]) for (const x of [0.5, 20 - LANE - 1.5, 20 + LANE + 1.5, 39.5]) assert.ok(boxes.some((q) => x > q[0] && x < q[1] && z > q[2] && z < q[3]), `the wall at ${x}, ${z}`);
  assert.ok(boxes.every((box) => box[1] < 20 - LANE || box[0] > 20 + LANE));
  // above the cars' heads the same road does not count
  const high = collect({ x: 0, z: 0 });
  clearSolid(high.b, ring, { x: 0, z: 0 }, 8, 20, [road], 4);
  assert.deepEqual(high.boxes, [[0, 40, 0, 40]]);
});

test('a post stands only where no road is', () => {
  const { b, boxes } = collect({ x: 0, z: 0 });
  assert.equal(post(b, { x: 0, z: 0 }, 1, 0, 0.5, 5, [[[0, -5], [0, 5]]]), false);
  assert.equal(post(b, { x: 0, z: 0 }, 9, 0, 0.5, 5, [[[0, -5], [0, 5]]]), true);
  assert.equal(boxes.length, 1);
});

test('outlines turn one way, and the faces that look a way are found longest first', () => {
  const ring = [[0, 0], [10, 0], [10, 30], [0, 30]];
  for (const r of [ring, [...ring].reverse()]) {
    const [face] = facing(r, { x: 0, z: 0 }, -1, 0);
    assert.equal(face.len, 30);
    assert.ok(face.out.x < -0.99);
  }
  assert.equal(local(ring, { x: 5, z: 5 }).length, 4);
  assert.ok(within(ring, 5, 5) && !within(ring, 15, 5));
  assert.ok(near(0, 0, [[[0, 1], [5, 1]]], 1.5));
});

test('the tall signs stand clear of every road', async () => {
  const hs = await import('../../src/districts/heroHorseshoePlan.ts');
  assert.ok(!near(13, 122, hs.ROADS, LANE + 4.5));
  assert.ok(!near(1082, -2576, fontainebleau.ROADS, LANE + 6));
});
