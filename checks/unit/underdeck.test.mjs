// No tree grows up through a road that passes over it (src/world/laneBoxes.ts `over`, src/districts/laneClear.ts `underDeck`, asked wherever trees are planted).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLaneIndex } from '../../src/world/laneBoxes.ts';
import { solidsOf } from './lib/districts-headless.mjs';

test('a tree is asked about the lowest road over it, its own width past the lane, and not about roads on the ground', () => {
  const index = createLaneIndex();
  index.add([
    { points: [0, 0, 100, 0], width: 3.6, y: 0 },
    { points: [50, -60, 50, 60], width: 3.6, y: 9 },
    { points: [50, -60, 50, 60], width: 3.6, y: 6 },
  ]);
  assert.equal(index.over(20, 0, 3), Infinity);
  assert.equal(index.over(50, 30, 3), 6);
  assert.equal(index.over(54.6, 30, 3), 6);
  assert.equal(index.over(55, 30, 3), Infinity);
});

test('the five trees the map has under the bridge west of the interstate at Mandalay Bay are not planted, and one beside it is', async () => {
  const got = await solidsOf(['planting'], '?map=real', ['districts/laneClear.ts']);
  const road = await got.game.lanes();
  for (const x of [-952.31, -956.94, -962.73, -968.84, -975.02]) assert.ok(road.underDeck(x, 3186, 6), `${x}`);
  assert.ok(!road.underDeck(-960, 3225, 6));
  // (a shrub there is fine)
  assert.ok(!road.underDeck(-960, 3186, 0.5));
});
