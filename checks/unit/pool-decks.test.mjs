// The loungers round the Strip's pools (data/street/pools.json, scripts/pool-decks.mjs): the file is what the map gives today, and nothing stands in the water.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { POOLS, poolDecks } from '../../scripts/pool-decks.mjs';
import { createWater } from '../../src/realMap/water.ts';

const pools = JSON.parse(readFileSync(POOLS, 'utf8'));

test('data/street/pools.json is up to date with the map', () => {
  assert.deepEqual(pools, poolDecks(), 'run node scripts/pool-decks.mjs');
});

test('every lounger stands dry beside its pool, its feet to the water, with room to walk between', () => {
  const water = createWater(JSON.parse(readFileSync(new URL('../../public/realwater.json', import.meta.url), 'utf8')));
  assert.ok(pools.length > 50);
  assert.equal(new Set(pools.map((p) => p.id)).size, pools.length);
  for (const p of pools) {
    assert.ok(p.beds.length >= 2 && p.beds.length <= 18, p.id);
    p.beds.forEach(([x, z, yaw], i) => {
      const ahead = (m) => [x + Math.sin(yaw) * m, z + Math.cos(yaw) * m];
      assert.ok(!water.at(x, 0.1, z), `${p.id}: a lounger in the water at ${x}, ${z}`);
      assert.ok(!water.at(...[ahead(0.95)[0], 0.1, ahead(0.95)[1]]), `${p.id}: its feet hang in the water at ${x}, ${z}`);
      assert.ok([1.8, 1.9, 2.1, 2.4, 3, 4].some((m) => water.at(ahead(m)[0], 0.1, ahead(m)[1])), `${p.id}: ${x}, ${z} does not look at the water`);
      for (const q of p.beds.slice(i + 1)) assert.ok(Math.hypot(q[0] - x, q[1] - z) > 1.8, `${p.id}: two loungers in one place at ${x}, ${z}`);
    });
    if (p.bar) for (const [x, z] of p.beds) assert.ok(Math.hypot(x - p.bar[0], z - p.bar[1]) > 5.9, `${p.id}: a lounger at the bar`);
  }
});
