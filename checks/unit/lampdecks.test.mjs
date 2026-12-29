// No street lamp head inside a footbridge: every street lamp's light of the Strip's road tiles stands clear of every bridge deck
// (the Boulevard's footbridges and the Sphere's walkway). A new bridge belongs in BRIDGE_SETS (or decks.ts), and is then covered.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

test('no street lamp hangs in a footbridge', { timeout: 600000 }, async () => {
  const built = await solidsOf(['stripRoads'], undefined, ['districts/stripBridges.ts', 'districts/decks.ts']);
  const { DECKS, inSpan } = built.game;
  let lamps = 0;
  const inside = [];
  for (const [id, b] of built.builders) {
    for (const { light, night } of b.lights) {
      if (night !== 7 || light.color.getHex() !== 0xffd9a8) continue;
      lamps++;
      const { x, y, z } = light.position;
      if (y > 5 && DECKS.some((d) => inSpan(x, z, { ...d, w: d.w + 1 }))) inside.push(`${id} ${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`);
    }
  }
  assert.ok(lamps > 500, `only ${lamps} street lamps found: the lights are not what this test thinks`);
  assert.deepEqual(inside, []);
});
