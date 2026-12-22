import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { LUXOR_OSM_IDS } from '../../src/districts/heroLuxorPlan.ts';
import { EXCALIBUR_OSM_IDS } from '../../src/districts/heroExcaliburPlan.ts';
import { PARIS_OSM_IDS } from '../../src/districts/heroParisPlan.ts';
import { BELLAGIO_OSM_IDS } from '../../src/districts/heroBellagioPlan.ts';

const outlines = new Set();
for (const dir of ['data/osm/areas/south', 'data/osm/areas/strip']) {
  for (const file of fs.readdirSync(dir).filter((n) => /^e.*\.json$/.test(n))) {
    for (const a of JSON.parse(fs.readFileSync(`${dir}/${file}`, 'utf8')).areas) if (a.k === 'building') outlines.add(a.id);
  }
}

test('every building outline a landmark draws is taken off the generic Strip', () => {
  const drawn = [...LUXOR_OSM_IDS, ...EXCALIBUR_OSM_IDS, ...PARIS_OSM_IDS, ...BELLAGIO_OSM_IDS].filter((id) => outlines.has(id));
  assert.ok(drawn.length > 20);
  assert.deepEqual(drawn.filter((id) => !HERO_IDS.has(id)), []);
});
