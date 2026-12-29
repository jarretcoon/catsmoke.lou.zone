// Red Rock (src/metro/places/redRock.ts, src/world/redRockInterior.ts): the questions of every small casino, asked in the valley's square; then its own: the hotel's height
// and floors, the way round the bar in the middle, the great screens of the book, the yard by the pool.
import assert from 'node:assert/strict';
import test from 'node:test';
import { RED_ROCK as ROW } from '../../src/gameplay/insides.ts';
import { RED_ROCK as P } from '../../src/metro/places/redRockPlan.ts';
import { BOOK, CASINO, DOOR, PASSAGE, TO_BOOK, TO_CASINO } from '../../src/realMap/redRockFacts.ts';
import { reach } from './lib/reach.mjs';
import { smallCasino } from './lib/small-casino.mjs';
import { gaps } from './lib/walls-stand.mjs';

const box = [-14630, -14290, -4740, -4360];
const { hero, room, open, there } = await smallCasino(test, {
  name: 'Red Rock',
  valley: { place: 'redRock', x: P.origin.x, z: P.origin.z },
  room: ['insideRedRock', 'inside-red-rock'],
  row: ROW,
  outlines: [[P.casino, 'way/316302064'], [P.row, 'way/316302063'], [P.tower, 'way/316302058']],
  claims: ['way/1554621443'],
  box,
  posts: [],
  doors: [{ d: DOOR, start: 3, into: [['the passage', -14472.4, -4668], ['the floor', -14472.4, -4642], ['the book', -14514, -4631]] }],
  rooms: [{ ...PASSAGE, name: 'passage' }, { ...CASINO, name: 'casino' }, { ...BOOK, name: 'book' }],
  inHouse: [[P.casino, P.wall], [P.row, P.rowWall]],
  ways: [[TO_CASINO.x - TO_CASINO.half, TO_CASINO.x + TO_CASINO.half, PASSAGE.z1 - 1, CASINO.z0 + 1], [BOOK.x1 - 1, CASINO.x0 + 1, TO_BOOK.z - TO_BOOK.half, TO_BOOK.z + TO_BOOK.half]],
  catalogs: ['rrk-lucky', 'rrk-noodle', 'rrk-oyster', 'rrk-gelato', 'rrk-shop'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 24,
  floor: 2200,
});

test('6 the hotel is 198 feet tall, and no floor of it is higher than a room and its slab', () => {
  assert.ok(Math.abs(P.up.top - 60.35) < 0.1);
  assert.ok(P.up.floor > 2.9 && P.up.floor < 3.4 && P.up.foot + P.up.floors * P.up.floor < P.up.top - 3);
  const top = Math.max(...hero.colliders.filter((c) => c.minX > -14384 && c.maxX < -14356 && c.maxZ < -4524 && c.minZ > -4543).map((c) => c.topY));
  assert.ok(top > 58, `${top}`);
  assert.equal(there.name, 'c-5_-2');
});

test('6b a wall all the way round the casino, the hotel and the block with the name, up to the top', () => {
  for (const [ring, o] of [[P.casino, { deep: 7 }], [P.row, { deep: 7 }], [P.tower, { deep: 7, heights: [3, 20, 45] }], [P.pier, { heights: [57] }]]) assert.deepEqual(gaps(there.built, hero, ring, o), []);
});

test('7 he can run all the way round the bar in the middle', () => {
  const now = reach(open, DOOR.x, DOOR.z - 3, box);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; const [x, z] = [TO_CASINO.x + Math.cos(a) * 7.6, -4631 + Math.sin(a) * 7.6]; assert.ok(now.from(x, z) < 0.6, `${x.toFixed(1)}, ${z.toFixed(1)}`); }
  assert.equal(room.gamblingSpots.filter((s) => s.gameType !== 'slots').length, 12);
});

test('8 the yard by the pool is open to him, its bar and its chairs too', () => {
  const now = reach(hero.colliders, -14500, -4440, [-14560, -14380, -4590, -4420]);
  const bar = hero.shopSpots.find((s) => s.catalog === 'rrk-sand');
  assert.ok(bar && there.built.game.CATALOGS['rrk-sand'].items.length > 2);
  assert.ok(now.from(bar.position.x, bar.position.z) < 0.6, 'the Sandbar');
  for (const s of hero.seats.filter((q) => q.kind !== 'bench')) assert.ok(now.from(s.x, s.z) < 1.5, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});
