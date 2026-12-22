// The hand-built Flamingo: the map's outlines and height, and the generic builder stepping aside for them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BACK_ID, CASINO_ID, FRONT_ID, LINK_ID, TOWER_ID, TOWER_M } from '../../src/districts/heroFlamingoFacts.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';

const areas = new Map(JSON.parse(fs.readFileSync(new URL('../../data/osm/areas/strip/e+00_n+02.json', import.meta.url))).areas.map((a) => [a.id, a]));

test('F1 every outline it builds is in the map data and claimed from the generic builder', () => {
  for (const id of [TOWER_ID, BACK_ID, LINK_ID, FRONT_ID, CASINO_ID]) {
    assert.ok(areas.get(id)?.polys[0], `${id} is mapped`);
    assert.ok(HERO_IDS.has(id), `${id} is claimed in heroIds.ts`);
  }
});

test('F2 the towers stand at the mapped height', () => {
  assert.equal(TOWER_M, parseFloat(areas.get(TOWER_ID).tags.height));
});
