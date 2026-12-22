// BLVD Las Vegas at true size: the map's outline, the generic builder stepping aside, its floors, and who has the Strip front.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BAND, BLVD_ID, BOW, COURT, DECK, FRONTS, NORTH_BASE, RAIL, ROADS, SITE, SOUTH, SOUTH_BASE, TOP, UNDER } from '../../src/districts/heroBlvdPlan.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';

const inside = (ring, x, z) => {
  let on = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[xi, zi], [xj, zj]] = [ring[i], ring[j]];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) on = !on;
  }
  return on;
};

test('B1 the outline is in the map data and the generic block leaves it alone', () => {
  const dir = new URL('../../data/osm/areas/south/', import.meta.url);
  const ids = new Set(fs.readdirSync(dir).filter((f) => f.endsWith('.json')).flatMap((f) => (JSON.parse(fs.readFileSync(new URL(f, dir))).areas ?? []).map((a) => a.id)));
  assert.ok(ids.has(BLVD_ID), 'mapped');
  assert.ok(HERO_IDS.has(BLVD_ID), 'claimed in heroIds.ts');
});

test('B2 no wall stands in the drive between the blocks or the drop-off behind them', () => {
  for (const road of ROADS) {
    for (let i = 1; i < road.length; i++) {
      const [[x0, z0], [x1, z1]] = [road[i - 1], road[i]];
      for (let t = 0; t <= 1; t += 0.05) {
        const [x, z] = [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
        for (const ring of [NORTH_BASE, SOUTH_BASE]) assert.ok(!inside(ring, x, z), `a wall at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      }
    }
  }
});

test('B3 the floors stack: a bus fits under the bridge, the rail is over the deck, the third floor over that', () => {
  assert.ok(UNDER > 4.5 && UNDER < BAND[0]);
  assert.ok(BAND[0] < DECK && DECK < BAND[1] && BAND[1] < RAIL && RAIL < TOP);
  assert.ok(BOW.floor < DECK);
  for (const c of [COURT, SOUTH]) assert.ok(DECK / (c.x1 - c.x0) < 0.62, 'an escalator is no steeper than 32 degrees');
});

test('B4 the shops stand north to south without overlapping, on the property', () => {
  for (const [i, f] of FRONTS.entries()) {
    assert.ok(f.z1 > f.z0 && f.z0 >= SITE.z0 && f.z1 <= SITE.z1, f.name);
    if (i) assert.ok(f.z0 >= FRONTS[i - 1].z1, `${f.name} runs into ${FRONTS[i - 1].name}`);
  }
});
