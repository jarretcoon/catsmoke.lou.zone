// South Point (src/metro/places/southPoint.ts, src/world/southPointInterior.ts): the questions of every small casino, asked in the valley's square; then its own: the tower's
// height and floors, the long floor with its rows of tables, the book's chairs, the bar by the pool, and the palms out of the lanes.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SOUTH_POINT as ROW } from '../../src/gameplay/insides.ts';
import { SOUTH_POINT as P } from '../../src/metro/places/southPointPlan.ts';
import { BOOK, CASINO, DOOR, LOBBY, TO_BOOK, TO_CASINO } from '../../src/realMap/southPointFacts.ts';
import { reach } from './lib/reach.mjs';
import { smallCasino } from './lib/small-casino.mjs';
import { gaps } from './lib/walls-stand.mjs';

const box = [-440, -100, 11370, 11640];
const { hero, room, open, there } = await smallCasino(test, {
  name: 'South Point',
  valley: { place: 'southPoint', x: P.origin.x, z: P.origin.z },
  room: ['insideSouthPoint', 'inside-south-point'],
  row: ROW,
  outlines: [[P.casino, 'way/472813789']],
  claims: ['way/747285316'],
  box,
  posts: [],
  doors: [{ d: DOOR, start: 3, into: [['the lobby', -178, 11496], ['the floor', -214, 11491.8], ['the book', -214, 11464]] }],
  rooms: [{ ...LOBBY, name: 'lobby' }, { ...CASINO, name: 'casino' }, { ...BOOK, name: 'book' }],
  inHouse: [[P.casino, P.wall]],
  ways: [[CASINO.x1 - 1, LOBBY.x0 + 1, TO_CASINO.z - TO_CASINO.half, TO_CASINO.z + TO_CASINO.half], [TO_BOOK.x - TO_BOOK.half, TO_BOOK.x + TO_BOOK.half, BOOK.z1 - 1, CASINO.z0 + 1]],
  catalogs: ['spt-tile', 'spt-rail', 'spt-oyster', 'spt-coffee', 'spt-deli', 'spt-gift'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 40,
  floor: 2200,
});

test('6 the hotel is as tall as it is, on 25 floors, and nothing generic stands where it does', () => {
  assert.ok(Math.abs(P.up.top - 74.7) < 0.2);
  // 7 rows of paired floors and what the frieze and the crown hold, over the podium: no floor taller than a room and its slab
  assert.ok(P.up.row / 2 > 2.6 && P.up.row / 2 < 3.1);
  const T = P.tower;
  const top = Math.max(...hero.colliders.filter((c) => c.minX < T.x + 6 && c.maxX > T.x - 6 && c.minZ < T.z + 6 && c.maxZ > T.z - 6).map((c) => c.topY));
  assert.ok(top > 60, `${top}`);
  assert.equal(there.name, 'c-1_3');
  assert.deepEqual(gaps(there.built, hero, P.casino, { deep: 7 }), [], 'a wall all the way round');
});

test('7 the tables stand in two rows along an aisle wide enough to run down', () => {
  const tables = room.gamblingSpots.filter((s) => s.gameType !== 'slots');
  assert.equal(tables.length, 18);
  const now = reach(open, DOOR.x + 3, DOOR.z, box);
  for (let x = CASINO.x1 - 2; x > CASINO.x0 + 5; x -= 2) for (const z of [TO_CASINO.z - 1, TO_CASINO.z + 1]) assert.ok(now.from(x, z) < 0.5, `the aisle at ${x}, ${z}`);
});

test('8 he can walk to the pool and to its bar, and up to nothing that is dead there', () => {
  const now = reach(hero.colliders, -150, 11640, [-440, -100, 11370, 11660]);
  const bar = hero.shopSpots.find((s) => s.catalog === 'spt-pool');
  assert.ok(bar && there.built.game.CATALOGS['spt-pool'].items.length > 2);
  assert.ok(now.from(bar.position.x, bar.position.z) < 0.6, 'the bar by the pool');
  for (const s of hero.seats.filter((q) => q.x < -330)) assert.ok(now.from(s.x, s.z) < 1.4, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});
