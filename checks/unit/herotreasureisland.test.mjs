// The hand-built Treasure Island: the map's outlines and tower height, and the generic builder stepping aside for them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { solidsOf } from './lib/districts-headless.mjs';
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

test('T3 the ships lie on the map\'s two outlines, and the generic builder leaves them alone', () => {
  for (const id of ['way/543638185', 'way/543638206']) {
    assert.equal(areas.get(id)?.cls, 'ship', id);
    assert.ok(HERO_IDS.has(id), `${id} is claimed in heroIds.ts`);
  }
});

test('T4 the bridge, the way in and the sidewalk at its mouth stay open', { timeout: 120_000 }, async () => {
  const solids = [...(await solidsOf(['heroTreasureIsland'])).values()].flat();
  assert.ok(solids.length > 100, `${solids.length} solids`);
  // from the sidewalk over the planks to the doors: nothing low stands in it
  for (let x = 179; x <= 229; x += 0.5) for (const z of [-1069, -1067.5, -1066]) {
    const hit = solids.find((c) => c.minX < x + 0.3 && c.maxX > x - 0.3 && c.minZ < z + 0.3 && c.maxZ > z - 0.3 && c.topY > 0.5 && c.minY < 1.6);
    assert.ok(!hit, `something stands in the way at ${x}, ${z}: ${JSON.stringify(hit)}`);
  }
});
