// The hand-built Fashion Show: the map's outlines, and the generic builder stepping aside for them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CLOUD_ID, CLOUD_M, FRONT_ID, MALL_ID, MAST_M } from '../../src/districts/heroFashionShowFacts.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';

const areas = new Map(JSON.parse(fs.readFileSync(new URL('../../data/osm/areas/strip/e+00_n+03.json', import.meta.url))).areas.map((a) => [a.id, a]));

test('S1 every outline it builds is in the map data and claimed from the generic builder', () => {
  for (const id of [MALL_ID, FRONT_ID, CLOUD_ID]) {
    assert.ok(areas.get(id)?.polys[0], `${id} is mapped`);
    assert.ok(HERO_IDS.has(id), `${id} is claimed in heroIds.ts`);
  }
});

test('S2 the Cloud hangs below the heads of its masts', () => {
  assert.ok(CLOUD_M + 5 < MAST_M);
});
