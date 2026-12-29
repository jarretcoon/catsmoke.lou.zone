// The Stage Door Casino on Linq Lane (src/districts/heroStageDoorPlan.ts, heroStageDoor.district.ts, src/world/stageDoorInterior.ts): see
// lib/small-casino.mjs for what is asked of it. Two doors, one room behind each, and a doorway between the rooms.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../../src/districts/heroStageDoorPlan.ts';
import { STAGE_DOOR } from '../../src/gameplay/insides.ts';
import { BETWEEN, CASINO, DOOR, LIQUOR, LIQUOR_DOOR } from '../../src/realMap/stageDoorFacts.ts';
import { smallCasino } from './lib/small-casino.mjs';

const { hero } = await smallCasino(test, {
  hero: ['heroStageDoor', 'hero-stage-door'],
  room: ['insideStageDoor', 'inside-stage-door'],
  row: STAGE_DOOR,
  outlines: [[G.HOUSE, 'way/1423439012'], [G.WEST_ROOF, 'way/1423439013'], [G.AWNING, 'way/1423439015']],
  box: [364, 412, -36, 26],
  posts: [...G.POSTS.map((p) => ['post', p[0], p[1], 0.2]), ...G.BOLLARDS.map((p) => ['bollard', p[0], p[1], 0.2]), ['mast', G.MAST.x, G.MAST.z, G.MAST.r], ...G.WAITING.map((p) => ['somebody', p[0], p[1], 0.3])],
  doors: [
    { d: DOOR, start: 1.2, into: [['the bar', 382.6, 3], ['the machines', 388.6, 9.4], ['the store, from the bar', 390, -13.4]] },
    { d: LIQUOR_DOOR, into: [['the store', 390, -13.4]] },
  ],
  rooms: [{ ...CASINO, name: 'casino' }, { ...LIQUOR, name: 'liquor' }],
  ways: [[BETWEEN.x - 1, BETWEEN.x + 1, LIQUOR.z1 - 0.6, CASINO.z0 + 0.8]],
  inHouse: [[G.HOUSE, G.TOP]],
  catalogs: ['sd-bar', 'sd-dog', 'sd-liquor'],
  games: ['slots'],
  seats: 0,
  floor: 220,
});

test('6 the roofs over the walks are over his head, and the sign over everybody’s', () => {
  const low = hero.colliders.filter((c) => c.minY > 0.5 && c.minY < G.EDGE.under - 0.01);
  assert.deepEqual(low, []);
  assert.ok(G.MAST.y0 > 5);
  // the posts and bollards leave a chair's width between them
  const stand = [...G.POSTS, ...G.BOLLARDS, [G.MAST.x, G.MAST.z]];
  for (const [i, p] of stand.entries()) for (const q of stand.slice(i + 1)) assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.9, `${p} and ${q}`);
});
