// The loungers round the Strip's pools (data/street/pools.json, scripts/pool-decks.mjs): the file is what the map gives today, and nothing stands in the water.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { POOLS, poolDecks } from '../../scripts/pool-decks.mjs';
import { moveCat } from '../../src/catPhysics.ts';
import { createWater } from '../../src/realMap/water.ts';
import { solidsOf } from './lib/districts-headless.mjs';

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

test('the pools on the roofs have a roof round them that holds: out of the water he stands on it, and can walk back in', async () => {
  const { builders } = await solidsOf(['heroPlanet', 'heroCromwell']);
  let pools = 0;
  for (const [id, b] of builders) for (const q of b.waterZones) {
    if (q.y < 5) continue;
    pools++;
    const [mx, mz] = [(q.minX + q.maxX) / 2, (q.minZ + q.maxZ) / 2];
    // where the game puts him down after a splash (main.ts), on each side
    for (const [x, z] of [[q.minX - 0.9, mz], [q.maxX + 0.9, mz], [mx, q.minZ - 0.9], [mx, q.maxZ + 0.9]]) {
      const pos = { x, y: q.y + 0.2, z };
      const vel = { x: 0, y: 4.5, z: 0 };
      const go = (n) => { for (let i = 0; i < n; i++) { vel.y -= 18.5 / 60; const f = moveCat(pos, vel, 1 / 60, b.colliders); if (pos.y <= f) { pos.y = f; vel.y = 0; } } };
      go(120);
      assert.ok(pos.y > q.y - 1 && pos.y < q.y + 0.35, `${id}, ${q.name}: beside the water at ${x}, ${z} he ends up at ${pos.y.toFixed(1)} m, the water is at ${q.y.toFixed(1)}`);
      for (let i = 0; i < 60; i++) { vel.x = Math.sign(Math.round(mx - x)) * 3; vel.z = Math.sign(Math.round(mz - z)) * 3; go(1); }
      assert.ok(pos.x > q.minX && pos.x < q.maxX && pos.z > q.minZ && pos.z < q.maxZ, `${id}, ${q.name}: from ${x}, ${z} he cannot walk in`);
    }
  }
  assert.equal(pools, 4);
});
