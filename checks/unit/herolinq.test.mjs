// The hand-built LINQ and High Roller: true size, the map's outlines, and the generic builder stepping aside for them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CABINS, CASINO_ID, CHAYO_ID, HUB_Y, NORTH_ROW_ID, RADIUS_M, SOUTH_ROW_ID, TOP_M, TOWER_ID } from '../../src/districts/heroLinqFacts.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';

test('H1 the High Roller is 550 ft tall and 520 ft across, with 28 cabins, clear of the ground', () => {
  assert.ok(Math.abs(TOP_M - 550 * 0.3048) < 0.1);
  assert.ok(Math.abs(2 * RADIUS_M - 520 * 0.3048) < 0.2);
  assert.equal(CABINS, 28);
  assert.ok(HUB_Y - RADIUS_M > 7.2, 'the lowest cabin clears the boarding hall');
});

test('H2 the outlines it builds on are in the map data and the generic blocks leave them alone', () => {
  const ids = new Set(JSON.parse(fs.readFileSync(new URL('../../data/osm/areas/strip/e+00_n+02.json', import.meta.url))).areas.map((a) => a.id));
  for (const id of [TOWER_ID, CASINO_ID, NORTH_ROW_ID, SOUTH_ROW_ID, CHAYO_ID]) {
    assert.ok(ids.has(id), `${id} is mapped`);
    assert.ok(HERO_IDS.has(id), `${id} is claimed in heroIds.ts`);
  }
});
