// The gas stations of the side streets: scripts/gas-stations.mjs finds them, src/districts/gasStations.district.ts builds them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { GAS, gasStations } from '../../scripts/gas-stations.mjs';
import { HERO_IDS } from '../../src/districts/heroIds.ts';
import { S1_EXCLUDE } from '../../src/districts/s1Frontage.ts';
import { solidsOf } from './lib/districts-headless.mjs';

const list = JSON.parse(fs.readFileSync(GAS, 'utf8'));

test('the file is what the map gives', () => {
  assert.deepEqual(gasStations(), list, 'run node scripts/gas-stations.mjs');
  assert.ok(list.length >= 15);
});

test('nobody else draws their roofs', () => {
  assert.deepEqual(list.filter((s) => !HERO_IDS.has(s.id)).map((s) => s.id), []);
  // the south Boulevard keeps its own list (s1Frontage.ts)
  const south = list.filter((s) => s.x > -460 && s.x < 440 && s.z > 2300);
  assert.ok(south.length >= 2);
  for (const s of south) assert.ok(S1_EXCLUDE.some((e) => e.test({ id: s.id, k: 'building', cls: 'roof', tags: {}, polys: [] }, s.x, s.z)), `${s.id} (${s.brand}) is drawn twice`);
});

test('every one has its price sign, pumps that sell and posts that stop him', async () => {
  const built = await solidsOf(['gasStations']);
  assert.equal([...built.keys()].filter((id) => id.startsWith('gas-')).length, list.length);
  for (const s of list) {
    assert.ok(s.sign, `${s.brand} ${s.id} has no price sign`);
    const id = `gas-${s.id.replace('/', '-')}`;
    const solids = built.get(id);
    const b = built.builders.get(id);
    assert.ok(solids.length >= 4, `${id}: ${solids.length} solids`);
    assert.ok(b.shopSpots.length >= 1, `${id}: ${b.shopSpots.length} islands`);
    for (const spot of b.shopSpots) assert.equal(spot.catalog, 'gas-pump');
  }
});
