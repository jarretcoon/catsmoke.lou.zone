// The Double Down Saloon on Paradise Road (src/districts/heroDoubleDownPlan.ts, heroDoubleDown.district.ts, src/world/doubleDownInterior.ts): see
// lib/small-casino.mjs for what is asked of it. One door, one room.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../../src/districts/heroDoubleDownPlan.ts';
import { DOUBLE_DOWN } from '../../src/gameplay/insides.ts';
import { DOOR, POOL, SALOON, STAGE } from '../../src/realMap/doubleDownFacts.ts';
import { smallCasino, within } from './lib/small-casino.mjs';

const { hero, room } = await smallCasino(test, {
  hero: ['heroDoubleDown', 'hero-double-down'],
  room: ['insideDoubleDown', 'inside-double-down'],
  row: DOUBLE_DOWN,
  outlines: [[G.HOUSE, 'way/966155068']],
  box: [1996, 2036, 1022, 1060],
  posts: [...G.POSTS.map((p) => ['post', p[0], p[1], 0.2]), ['barrel', G.BARREL.x, G.BARREL.z, G.BARREL.r], ...G.WAITING.map((p) => ['somebody', p[0], p[1], 0.3]), ...G.PALMS.map((p) => ['palm', p[0], p[1], 0.3])],
  doors: [{ d: DOOR, into: [['the bar', 2014, 1039], ['the pool tables', 2016.8, 1045.1], ['the wall behind the bar', 2013.3, 1034.1], ['the machines', 2018.1, 1036]] }],
  rooms: [{ ...SALOON, name: 'saloon' }],
  inHouse: [[G.HOUSE, G.TOP]],
  catalogs: ['dd-bar', 'dd-pool', 'dd-stage', 'dd-juke', 'dd-merch'],
  games: ['slots'],
  seats: 2,
  floor: 60,
});

test('6 the roof over the door is over his head, and the way in under it is free', () => {
  assert.deepEqual(hero.colliders.filter((c) => c.minY > 0.5 && c.minY < G.PORCH.under - 0.01), []);
  for (let x = DOOR.x + 0.6; x < 2025; x += 0.4) for (const z of [DOOR.z - 0.7, DOOR.z, DOOR.z + 0.7]) assert.ok(!hero.colliders.some((c) => c.minY < 1.5 && x > c.minX - 0.28 && x < c.maxX + 0.28 && z > c.minZ - 0.28 && z < c.maxZ + 0.28), `${x}, ${z}`);
  for (const [x, z] of G.PALMS) assert.ok(!within(G.HOUSE, x + 1, z), 'a palm in the house');
});

test('7 what is played stands on the floor, clear of the band', () => {
  for (const [x, z] of POOL) {
    assert.ok(x - 0.8 > STAGE.x1 + 0.6 && z + 1.3 < SALOON.z1 - 0.6, 'room round the table');
    assert.ok(room.colliders.some((c) => c.minX < x && c.maxX > x && c.minZ < z && c.maxZ > z && c.topY > 0.8));
  }
});
