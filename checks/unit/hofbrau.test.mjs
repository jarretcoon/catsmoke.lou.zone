// The Hofbräuhaus on Paradise Road (src/districts/heroHofbrauPlan.ts, heroHofbrau.district.ts, src/world/hofbrauInterior.ts): see lib/small-casino.mjs for
// what is asked of it. One door behind the arcade, the beer hall, and the garden behind that.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../../src/districts/heroHofbrauPlan.ts';
import { HOFBRAU } from '../../src/gameplay/insides.ts';
import { BETWEEN, DOOR, GARDEN, HALL } from '../../src/realMap/hofbrauFacts.ts';
import { smallCasino } from './lib/small-casino.mjs';

const { hero, room, street } = await smallCasino(test, {
  hero: ['heroHofbrau', 'hero-hofbrau'],
  room: ['insideHofbrau', 'inside-hofbrau'],
  row: HOFBRAU,
  outlines: [[G.HOUSE, 'way/111339182']],
  box: [1862, 1934, 770, 852],
  posts: [...G.TABLES.map((p) => ['table', p[0], p[1], 1.4]), ['wagon', G.WAGON.x, G.WAGON.z, 1.6], ...G.WAITING.map((p) => ['somebody', p[0], p[1], 0.3])],
  doors: [{ d: DOOR, into: [['the hall', 1904, 792], ['the stage', 1912.8, 796], ['the garden', 1904, 814], ['the hut', 1906.4, 833.6]] }],
  rooms: [{ ...HALL, name: 'hall' }, { ...GARDEN, name: 'garden' }],
  ways: [[BETWEEN.x - 2, BETWEEN.x + 2, HALL.z1 - 0.8, GARDEN.z0 + 0.8]],
  inHouse: [[G.HOUSE, G.EAVES]],
  catalogs: ['hb-bar', 'hb-kitchen', 'hb-garden', 'hb-shop'],
  games: [],
  seats: 30,
  floor: 420,
});

test('6 he can walk the arcade from end to end, and the bay and the roof over the walk are over his head', () => {
  const low = hero.colliders.filter((c) => c.minY > 0.5 && c.minY < 2.6);
  assert.deepEqual(low, []);
  const walk = hero.colliders.filter((c) => c.minY < 1 && c.maxZ > 784.8 && c.minZ < 786.2 && c.maxX > G.ARCADE.x0 + 0.4 && c.minX < G.ARCADE.x1 - 0.4 && c.topY > 0.6);
  assert.deepEqual(walk.map((c) => [c.minX, c.maxX, c.minZ, c.maxZ].map((v) => +v.toFixed(2))), []);
  // the hedges and tables leave the sidewalk to those who walk past
  for (const [s0, s1] of G.HEDGES) for (let s = s0; s < s1; s += 2) assert.ok(!street(...G.on(G.PARADISE, s, G.HEDGE_OUT), 0.4), `the hedge at ${s}`);
});

test('7 nobody sits on somebody, and the band stands on its stage', () => {
  for (const [i, a] of room.seats.entries()) for (const b of room.seats.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.42, `two seats at ${a.x.toFixed(1)}, ${a.z.toFixed(1)}`);
  assert.ok(room.shopSpots.filter((s) => s.kind === 'talk').length === 2);
});
