// Green Valley Ranch (src/metro/places/greenValley.ts, src/world/greenValleyInterior.ts): the questions of every small casino, asked in the valley's square; then its own: the
// wings' heights by their floors, the way into and round the Drop Bar, the garden by the pool, the doors of the hotel that are shut.
import assert from 'node:assert/strict';
import test from 'node:test';
import { GREEN_VALLEY as ROW } from '../../src/gameplay/insides.ts';
import { GREEN_VALLEY as P } from '../../src/metro/places/greenValleyPlan.ts';
import { CASINO, DOOR, HALL, TABLE, TO_CASINO, TO_TABLE } from '../../src/realMap/greenValleyFacts.ts';
import { reach } from './lib/reach.mjs';
import { smallCasino } from './lib/small-casino.mjs';
import { gaps } from './lib/walls-stand.mjs';

const box = [7250, 7610, 10200, 10590];
const { hero, room, open, there } = await smallCasino(test, {
  name: 'Green Valley Ranch',
  valley: { place: 'greenValley', x: P.origin.x, z: P.origin.z },
  room: ['insideGreenValley', 'inside-green-valley'],
  row: ROW,
  outlines: [[P.casino, 'way/341326765'], [P.east, 'way/341326766'], [P.west, 'way/341326770'], [P.porch, 'way/341326772'], [P.grill, 'way/341343465']],
  claims: ['relation/23150239'],
  box,
  posts: [],
  doors: [{ d: DOOR, start: 4, into: [['the hall', 7552, 10414.9], ['the floor', 7532, 10414.9], ['the Drop Bar', 7510, 10414.9], ['the kitchen', 7456, 10422]] }],
  rooms: [{ ...HALL, name: 'hall' }, { ...CASINO, name: 'casino' }, { ...TABLE, name: 'table' }],
  inHouse: [[P.casino, P.wall]],
  ways: [[CASINO.x1 - 1, HALL.x0 + 1, TO_CASINO.z - TO_CASINO.half, TO_CASINO.z + TO_CASINO.half], [TABLE.x1 - 1, CASINO.x0 + 1, TO_TABLE.z - TO_TABLE.half, TO_TABLE.z + TO_TABLE.half]],
  catalogs: ['gvr-drop', 'gvr-pizza', 'gvr-trattoria', 'gvr-shop'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 24,
  floor: 2600,
});

test('6 seven floors in the east wing, an arcade and four floors in the west one, and both step down at their ends', () => {
  const { east, west } = P.up;
  assert.equal(east.arch + east.rect + 1, 7);
  assert.equal(west.arch + west.rect + 1, 4);
  const top = (x, z) => Math.max(...hero.colliders.filter((c) => c.minX <= x && c.maxX >= x && c.minZ <= z && c.maxZ >= z).map((c) => c.topY));
  const at = (s, t) => [P.axis.x + s * 0.2707 + t * 0.9627, P.axis.z + s * 0.9627 - t * 0.2707];
  assert.ok(top(...at(60, 12)) > 7 * P.floor, `${top(...at(60, 12))}`);
  assert.ok(top(...at(3, 12)) < 6 * P.floor, `${top(...at(3, 12))}`);
  assert.equal(there.name, 'c2_3');
  for (const ring of [P.casino, P.east, P.west]) assert.deepEqual(gaps(there.built, hero, ring, { deep: 7, heights: [1.6, 5, 11] }), [], 'a wall all the way round');
});

test('7 he can walk through the gates and all the way round the Drop Bar', () => {
  const now = reach(open, DOOR.x + 4, DOOR.z - 1, box);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; const [x, z] = [7502 + Math.cos(a) * 6.8, TO_CASINO.z + Math.sin(a) * 6.8]; assert.ok(now.from(x, z) < 0.6, `${x.toFixed(1)}, ${z.toFixed(1)}`); }
  assert.equal(room.gamblingSpots.filter((s) => s.gameType !== 'slots').length, 12);
});

test('8 the garden by the pool is open to him, its bar and its chairs too', () => {
  const now = reach(hero.colliders, 7340, 10340, [7300, 7440, 10240, 10392]);
  const bar = hero.shopSpots.find((s) => s.catalog === 'gvr-pool');
  assert.ok(bar && there.built.game.CATALOGS['gvr-pool'].items.length > 2);
  assert.ok(now.from(bar.position.x, bar.position.z) < 0.6, 'the bar');
  const garden = hero.seats.filter((q) => q.kind !== 'bench');
  assert.ok(garden.length > 30, `${garden.length}`);
  for (const s of garden) assert.ok(now.from(s.x, s.z) < 1.5, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});
