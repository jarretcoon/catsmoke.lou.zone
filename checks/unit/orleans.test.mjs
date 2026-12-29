// The Orleans (src/metro/places/orleans.ts, src/world/orleansInterior.ts): the questions of every small casino, asked in the valley's square; then its own: the towers' height by
// their floors, the street of houses with nothing low over the tables, the garden he gets into from the lot, the roof the cars drive under, the sign.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ORLEANS as ROW } from '../../src/gameplay/insides.ts';
import { ORLEANS as P } from '../../src/metro/places/orleansPlan.ts';
import { CASINO, DOOR, HALL, TABLE, TO_CASINO, TO_TABLE } from '../../src/realMap/orleansFacts.ts';
import { reach } from './lib/reach.mjs';
import { smallCasino } from './lib/small-casino.mjs';
import { gaps } from './lib/walls-stand.mjs';

const box = [-2790, -2480, 1040, 1550];
const { hero, room, open, there } = await smallCasino(test, {
  name: 'The Orleans',
  valley: { place: 'orleans', x: P.origin.x, z: P.origin.z },
  room: ['insideOrleans', 'inside-orleans'],
  row: ROW,
  outlines: [[P.whole, 'relation/7651719'], [P.arena, 'way/27504103'], [P.passage, 'way/532600879'], [P.hut, 'way/532552145']],
  claims: ['relation/7651719', 'way/27504103', 'way/532600879', 'way/532572299'],
  box,
  posts: [],
  doors: [{ d: DOOR, start: 4, into: [['the hall', -2600.9, 1410], ['the floor', -2600.9, 1390], ['the end of the street of houses', -2600.9, 1347], ['the oysters', -2556, 1372]] }],
  rooms: [{ ...HALL, name: 'hall' }, { ...CASINO, name: 'casino' }, { ...TABLE, name: 'oysters' }],
  inHouse: [[P.casino, P.wall]],
  ways: [[TO_CASINO.x - TO_CASINO.half, TO_CASINO.x + TO_CASINO.half, CASINO.z1 - 1, HALL.z0 + 1], [CASINO.x1 - 1, TABLE.x0 + 1, TO_TABLE.z - TO_TABLE.half, TO_TABLE.z + TO_TABLE.half]],
  catalogs: ['orl-gator', 'orl-crawfish', 'orl-mardi', 'orl-oyster', 'orl-shop'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 24,
  floor: 2600,
});
const topAt = (x, z) => Math.max(0, ...hero.colliders.filter((c) => c.minX <= x && c.maxX >= x && c.minZ <= z && c.maxZ >= z).map((c) => c.topY));

test('6 two towers in an L, twenty-two floors under the slate, and the casino low before them', () => {
  assert.equal(P.pairs * 2, 22);
  const storey = P.pair / 2;
  assert.ok(storey > 2.5 && storey < 3.1, `${storey}`);
  for (const [x, z] of [[-2650, 1270], [-2515, 1270], [-2575, 1200]]) assert.ok(topAt(x, z) > P.base + 22 * storey && topAt(x, z) < 72, `${x}, ${z}: ${topAt(x, z)}`);
  assert.equal(topAt(-2660, 1380), P.wall);
  assert.equal(there.name, 'c-1_0');
  assert.deepEqual(gaps(there.built, hero, P.arena, { deep: 7 }), []);
  for (const { x0, x1, z0, z1 } of [P.cross, P.stem]) assert.deepEqual(gaps(there.built, hero, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], { heights: [20, 45] }), [], 'a wall all the way round');
});

test('7 he can walk up the street of houses between the tables, and round all three bars', () => {
  const now = reach(open, DOOR.x, DOOR.z + 4, box);
  for (let z = 1346; z < 1402; z += 4) assert.ok(now.from(TO_CASINO.x, z) < 0.6, `${z}`);
  // (the two aisles across it as well: no pier and no machine stands in them)
  const inAisle = ([a, c]) => room.colliders.filter((q) => q.maxZ > a && q.minZ < c && q.maxX > CASINO.x0 + 12 && q.minX < CASINO.x1 - 4 && q.minY < 1.5 && q.topY > 0.6).map((q) => `${q.minX.toFixed(1)}, ${q.minZ.toFixed(1)}`);
  for (const z of [[1379.2, 1382], [1396.8, 1399.8]]) assert.deepEqual(inAisle(z), [], `the aisle at ${z}`);
  for (const c of ['orl-gator', 'orl-mardi', 'orl-crawfish']) for (const s of room.shopSpots.filter((q) => q.catalog === c)) assert.ok(now.from(s.position.x, s.position.z) < 1.2, `${c} at ${s.position.x.toFixed(1)}, ${s.position.z.toFixed(1)}`);
  assert.equal(room.gamblingSpots.filter((s) => s.gameType !== 'slots').length, 12);
});

test('8 he gets into the garden from the lot, to its bar and to every chair in it', () => {
  for (const [i, id] of ['way/532552150', 'way/532552149'].entries()) for (const [x, z] of P.pools[i]) assert.ok(there.mapped(id).some(([a, c]) => Math.hypot(a - x, c - z) < 0.3), `${id}: ${x}, ${z}`);
  const now = reach(hero.colliders, -2630, 1154, [-2662, -2584, 1146, 1262]);
  const bar = hero.shopSpots.find((s) => s.catalog === 'orl-pool');
  assert.ok(bar && there.built.game.CATALOGS['orl-pool'].items.length > 2);
  assert.ok(now.from(bar.position.x, bar.position.z) < 0.6, 'the bar');
  assert.ok(hero.seats.length > 30, `${hero.seats.length}`);
  for (const s of hero.seats) assert.ok(now.from(s.x, s.z) < 1.5, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});

test('9 cars fit under the roof by the hotel doors, and nothing of it stands in a street of the map', () => {
  const { porch } = P;
  // (the way between the two rows of piers, six metres and more)
  const low = hero.colliders.filter((c) => c.maxX > -2521 && c.minX < -2507.6 && c.maxZ > porch.z0 && c.minZ < porch.z1 && c.minY < 4.5 && c.topY > 0.6);
  assert.deepEqual(low.map((c) => [c.minX, c.maxX, c.minZ, c.maxZ, c.minY].map((v) => +v.toFixed(1))), []);
  assert.ok(topAt(P.sign.x, P.sign.z) > 20, 'the sign');
  for (const c of hero.colliders) if (c.minY < 4.5) assert.ok(!there.road.blocks((c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2, 0), `${c.minX.toFixed(1)}, ${c.minZ.toFixed(1)}`);
});
