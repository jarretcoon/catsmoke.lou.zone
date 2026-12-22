// The hand-built Cosmopolitan, Aria and Vdara: real heights, the map's outlines, and the generic builder stepping aside for them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TOWERS } from '../../src/districts/heroCityCenterFacts.ts';
import { HERO_IDS } from '../../src/districts/heroIds.ts';

const areas = new Map(JSON.parse(fs.readFileSync(new URL('../../data/osm/areas/south/e-01_n+01.json', import.meta.url))).areas.map((a) => [a.id, a]));

test('C1 every outline and polygon it builds is in the map data and claimed from the generic builder', () => {
  for (const t of TOWERS) {
    assert.ok(areas.get(t.id)?.polys[t.poly], `${t.id} polygon ${t.poly} is mapped`);
    assert.ok(HERO_IDS.has(t.id), `${t.id} is claimed in heroIds.ts`);
  }
});

test('C2 real heights: Cosmopolitan 603 ft, Aria 600 ft, Vdara 578 ft', () => {
  const tallest = (skin) => Math.max(...TOWERS.filter((t) => t.skin === skin).map((t) => t.height));
  for (const [skin, ft] of [['cosmo', 603], ['aria', 600], ['vdara', 578]]) assert.ok(Math.abs(tallest(skin) - ft * 0.3048) < 1, skin);
});
