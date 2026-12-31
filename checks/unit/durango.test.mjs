// Durango (src/metro/places/durango.ts, src/world/durangoInterior.ts): the questions of every small casino, asked in the valley's square; then its own: the hotel's height
// and floors, walls all the way round, the way round both bars, the counters of the food hall, the yard with the pool, the feet of the two signs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { DURANGO as ROW } from '../../src/gameplay/insides.ts';
import { DURANGO as P } from '../../src/metro/places/durangoPlan.ts';
import { CASINO, DOOR, FOOD, HALL, TO_CASINO, TO_FOOD } from '../../src/realMap/durangoFacts.ts';
import { reach } from './lib/reach.mjs';
import { smallCasino } from './lib/small-casino.mjs';
import { gaps } from './lib/walls-stand.mjs';

const box = [-10060, -9620, 5490, 5960];
const { hero, room, open, street, there } = await smallCasino(test, {
  name: 'Durango',
  valley: { place: 'durango', x: P.origin.x, z: P.origin.z },
  room: ['insideDurango', 'inside-durango'],
  row: ROW,
  outlines: [[P.house, 'way/1170364751'], [P.porte, 'way/1221586029']],
  box,
  posts: P.signs.map((s, i) => [`sign ${i}`, s.x, s.z, 3]),
  doors: [{ d: DOOR, start: 3, into: [['the hall', -9834, 5714], ['the floor', -9850, 5714], ['the food hall', -9878, 5676]] }],
  rooms: [{ ...HALL, name: 'hall' }, { ...CASINO, name: 'casino' }, { ...FOOD, name: 'food hall' }],
  inHouse: [[P.main, P.walls.main], [P.north, P.walls.wing], [P.south, P.walls.wing]],
  ways: [[CASINO.x1 - 1, HALL.x0 + 1, TO_CASINO.z - TO_CASINO.half, TO_CASINO.z + TO_CASINO.half], [TO_FOOD.x - TO_FOOD.half, TO_FOOD.x + TO_FOOD.half, FOOD.z1 - 1, CASINO.z0 + 1]],
  catalogs: ['dur-stn', 'dur-oasis', 'dur-burger', 'dur-pizza', 'dur-noodle', 'dur-coffee', 'dur-oyster', 'dur-shop'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 30,
  floor: 2600,
});

test('6 the hotel is 211 feet tall, and no floor of it is higher than a room and its slab', () => {
  assert.ok(Math.abs(P.tower.top - 64.3) < 0.1);
  assert.ok(P.tower.floor > 2.9 && P.tower.floor < 3.4 && P.tower.foot + 14 * P.tower.floor < P.tower.band);
  const top = Math.max(...hero.colliders.filter((c) => c.minX > P.tower.x0 - 1 && c.maxX < P.tower.x1 + 1 && c.minZ > P.tower.z0 - 1 && c.maxZ < P.tower.z1 + 1).map((c) => c.topY));
  assert.ok(top > 63, `${top}`);
  assert.equal(there.name, 'c-4_1');
});

test('6b a wall all the way round the casino, the high house and the garage, up to the top', () => {
  for (const ring of [P.house, P.main, P.garage]) assert.deepEqual(gaps(there.built, hero, ring, { deep: 7 }), []);
});

test('7 he can run all the way round the sports bar and the Oasis', () => {
  const now = reach(open, DOOR.x + 3, DOOR.z, box);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; const [x, z] = [-9904.6 + Math.cos(a) * 6.2, 5714 + Math.sin(a) * 6.2]; assert.ok(now.from(x, z) < 0.6, `${x.toFixed(1)}, ${z.toFixed(1)}`); }
  for (const [x, z] of [[-9857.6, 5694.6], [-9857.6, 5701.4], [-9850.6, 5698], [-9864.6, 5698]]) assert.ok(now.from(x, z) < 0.6, `the Oasis at ${x}, ${z}`);
  assert.equal(room.gamblingSpots.filter((s) => s.gameType !== 'slots').length, 10);
});

test('8 the yard behind the hotel is open to him, its bar and its chairs too', () => {
  const now = reach(hero.colliders, -9934, 5830, box);
  const bar = hero.shopSpots.find((s) => s.catalog === 'dur-pool');
  assert.ok(bar && there.built.game.CATALOGS['dur-pool'].items.length > 2);
  assert.ok(now.from(bar.position.x, bar.position.z) < 0.6, 'the bar by the pool');
  for (const s of hero.seats.filter((q) => q.kind !== 'bench')) assert.ok(now.from(s.x, s.z) < 1.5, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});

test('9 the drives leave the mapped streets free, and nothing solid stands on them', () => {
  for (const s of P.signs) assert.ok(!street(s.x, s.z, 3));
});
