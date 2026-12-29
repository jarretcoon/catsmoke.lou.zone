// The Casino Royale row at true size: its outlines stand on the site, the generic boxes for them step aside, the houses along the front meet end to end,
// and the two casino doors are where the front is.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { within } from '../../src/districts/rowGeo.ts';
import { ARCH, CORNER, DOORS, FRONT, GARAGE, HOUSES, MCDONALDS, MCDONALDS_H, ROYALE, ROYALE_OSM_IDS, SITE, at, face } from '../../src/districts/heroRoyalePlan.ts';

test('royale: every outline stands on its site and is claimed', () => {
  for (const [name, ring] of Object.entries({ ROYALE, MCDONALDS, GARAGE })) {
    for (const [x, z] of ring) assert.ok(x >= SITE.x0 && x <= SITE.x1 && z >= SITE.z0 && z <= SITE.z1, `${name} ${x},${z}`);
  }
  for (const id of ROYALE_OSM_IDS) assert.ok(HERO_IDS.has(id), id);
});

test('royale: the houses meet end to end along the whole front', () => {
  const list = Object.values(HOUSES);
  assert.equal(list[0][0], 0);
  for (let i = 1; i < list.length; i++) assert.equal(list[i][0], list[i - 1][1]);
  assert.ok(Math.abs(list[list.length - 1][1] - face(FRONT).len) < 0.05);
});

test('royale: out from the front is towards the street', () => {
  const f = face(FRONT);
  const [x, z] = at(f, 40, 3);
  assert.ok(!within(ROYALE, x, z) && within(ROYALE, ...at(f, 40, -3)));
});

test('royale: both casino doors are on the front line, for whoever builds the inside', () => {
  const off = (p, f) => Math.abs((p.x - f.x) * -f.uz + (p.z - f.z) * f.ux);
  assert.ok(off(DOORS.lobby, face(FRONT)) < 1.5, `${off(DOORS.lobby, face(FRONT))}`);
  assert.ok(off(DOORS.corner, face(CORNER)) < 1.5, `${off(DOORS.corner, face(CORNER))}`);
});

test('royale: the arch stands in front of the McDonald’s and over its roof', () => {
  for (const [x, z] of [ARCH.a, ARCH.b]) assert.ok(!within(MCDONALDS, x, z) && !within(ROYALE, x, z));
  assert.ok(ARCH.h > MCDONALDS_H * 2);
});
