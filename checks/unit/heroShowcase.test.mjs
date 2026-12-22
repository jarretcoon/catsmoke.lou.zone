// The Showcase block at true size: its outlines stand on the site, the generic boxes for them step aside, the fronts meet end to end, and what it sells
// is on the shelves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { PLANTING } from '../../src/districts/plantingPlan.ts';
import { within } from '../../src/districts/rowGeo.ts';
import { BOTTLE, DRIVE, FRONTS, NORTH, ROCK, SHOWCASE, SHOWCASE_OSM_IDS, SITE, rockX } from '../../src/districts/heroShowcasePlan.ts';

test('showcase: every outline stands on its site and is claimed', () => {
  for (const [name, ring] of Object.entries({ NORTH, ROCK, SHOWCASE })) {
    for (const [x, z] of ring) assert.ok(x >= SITE.x0 && x <= SITE.x1 && z >= SITE.z0 && z <= SITE.z1, `${name} ${x},${z}`);
  }
  for (const id of SHOWCASE_OSM_IDS) assert.ok(HERO_IDS.has(id), id);
});

test('showcase: the fronts south of M&M’S meet end to end, up to the corner', () => {
  const list = Object.values(FRONTS);
  for (let i = 1; i < list.length; i++) assert.equal(list[i][0], list[i - 1][1]);
  assert.equal(list[list.length - 1][1], 1389.75);
  for (const [z0, z1] of list) assert.ok(within(SHOWCASE, 12.6, (z0 + z1) / 2));
});

test('showcase: the garage drive is wide enough for a car and lies in the Ross building', () => {
  assert.ok(DRIVE.z1 - DRIVE.z0 > 6);
  assert.ok(within(ROCK, 30, DRIVE.z0) && within(ROCK, 30, DRIVE.z1));
  // MGM Road, z 1210 to 1228, stays open between the two blocks
  assert.ok(Math.max(...ROCK.map((p) => p[1])) < 1212 && Math.min(...SHOWCASE.map((p) => p[1])) > 1226);
});

test('showcase: the bottle stands in its bay, clear of the sidewalk line', () => {
  assert.ok(BOTTLE.x - BOTTLE.r > 11.5);
  assert.ok(Math.abs(BOTTLE.h - 30.48) < 0.1);
  assert.ok(rockX(1150) < rockX(1200));
});

test('showcase: from the sidewalk straight to every door, nothing planted in the way', () => {
  // Hard Rock, ABC, Denny's, Outback, Coca-Cola, Marshalls, M&M'S, Skechers, food court, Breeze, Five Guys, Aerie, Raising Cane's, T-Mobile, Lids
  const doors = [1192.7, 1199.3, 1205, 1231.4, 1238.7, 1272.8, 1285.7, 1300.8, 1308.8, 1316, 1339.4, 1347.7, 1356.8, 1365.6, 1383];
  const inWay = [];
  for (const [, plan] of PLANTING) {
    for (let i = 0; i < plan.length; i += 4) {
      const [kind, x, z, size] = plan.slice(i, i + 4);
      if (x < 2 || x > 11) continue;
      const half = kind === 6 ? 1.05 : kind === 5 ? 1.5 : kind === 7 ? size : 0.4;
      for (const d of doors) if (Math.abs(z - d) < half + 0.35) inWay.push(`${d}: kind ${kind} at ${x}, ${z}`);
    }
  }
  assert.deepEqual(inWay, []);
});
