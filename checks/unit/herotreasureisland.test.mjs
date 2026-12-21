// The hand-built Treasure Island: the map's outlines and tower height, and the generic builder stepping aside for them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CASINO_ID, COVE_IDS, TOWER_ID, TOWER_M } from '../../src/districts/heroTreasureIslandFacts.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';

const areas = new Map();
for (const f of ['e-01_n+02', 'e+00_n+02']) for (const a of JSON.parse(fs.readFileSync(new URL(`../../data/osm/areas/strip/${f}.json`, import.meta.url))).areas) areas.set(a.id, a);

test('T1 every outline it builds is in the map data and claimed from the generic builder', () => {
  for (const id of [TOWER_ID, CASINO_ID, ...COVE_IDS]) {
    assert.ok(areas.get(id)?.polys[0], `${id} is mapped`);
    assert.ok(HERO_IDS.has(id), `${id} is claimed in heroIds.ts`);
  }
});

test('T2 the tower stands at the mapped height', () => {
  assert.equal(TOWER_M, parseFloat(areas.get(TOWER_ID).tags.height));
});
