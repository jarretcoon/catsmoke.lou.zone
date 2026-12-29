// The Gold Coast (src/metro/places/goldCoast.ts, src/world/goldCoastInterior.ts): the questions of every small casino, asked in the valley's square; then its own: the hotel's
// height by its floors, the aisles of the floor and the lanes behind it, the pool he gets to from the west side, the roof the cars drive under, the sign.
import assert from 'node:assert/strict';
import test from 'node:test';
import { GOLD_COAST as ROW } from '../../src/gameplay/insides.ts';
import { GOLD_COAST as P } from '../../src/metro/places/goldCoastPlan.ts';
import { BOWL, CASINO, DOOR, HALL, TO_BOWL, TO_CASINO } from '../../src/realMap/goldCoastFacts.ts';
import { reach } from './lib/reach.mjs';
import { smallCasino } from './lib/small-casino.mjs';
import { gaps } from './lib/walls-stand.mjs';

const box = [-1990, -1590, -270, -82];
const { hero, room, open, there } = await smallCasino(test, {
  name: 'the Gold Coast',
  valley: { place: 'goldCoast', x: P.origin.x, z: P.origin.z },
  room: ['insideGoldCoast', 'inside-gold-coast'],
  row: ROW,
  outlines: [[P.whole, 'way/27523549'], [P.garage, 'way/27523551']],
  claims: ['way/27523549', 'way/27523551'],
  box,
  posts: [],
  doors: [{ d: DOOR, start: 4, into: [['the lobby', -1787, -163], ['the floor', -1787, -178], ['the cashier', -1787, -220], ['the lanes', -1840, -194]] }],
  rooms: [{ ...HALL, name: 'lobby' }, { ...CASINO, name: 'casino' }, { ...BOWL, name: 'bowling center' }],
  inHouse: [[P.casino, P.top]],
  ways: [[TO_CASINO.x - TO_CASINO.half, TO_CASINO.x + TO_CASINO.half, CASINO.z1 - 1, HALL.z0 + 1], [BOWL.x1 - 1, CASINO.x0 + 1, TO_BOWL.z - TO_BOWL.half, TO_BOWL.z + TO_BOWL.half]],
  catalogs: ['gc-bar', 'gc-pingpang', 'gc-noodle', 'gc-gifts', 'gc-bingo', 'gc-lanes', 'gc-snack'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 40,
  floor: 3800,
});
const topAt = (x, z) => Math.max(0, ...hero.colliders.filter((c) => c.minX <= x && c.maxX >= x && c.minZ <= z && c.maxZ >= z).map((c) => c.topY));

test('6 the hotel stands ten floors of rooms behind the casino, its stair a little higher', () => {
  assert.equal(P.floors, 10);
  assert.ok(P.floor > 2.6 && P.floor < 3.1);
  for (const x of [-1870, -1800, -1715]) assert.ok(topAt(x, -240) >= P.foot + P.floors * P.floor && topAt(x, -240) < 36, `${x}: ${topAt(x, -240)}`);
  assert.ok(topAt(-1774, -240) >= P.eave && topAt(-1774, -240) < 41);
  assert.ok(topAt(-1840, -200) < 16);
  assert.equal(there.name, 'c-1_-1');
  assert.deepEqual(gaps(there.built, hero, P.casino), [], 'a wall all the way round');
});

test('7 he can walk to every counter and along the foul line of all the lanes', () => {
  const now = reach(open, DOOR.x, DOOR.z + 4, box);
  for (let z = -222; z < -173; z += 4) assert.ok(now.from(TO_CASINO.x, z) < 0.6, `${z}`);
  const inAisle = ([a, c, p, q]) => room.colliders.filter((o) => o.maxZ > p && o.minZ < q && o.maxX > a && o.minX < c && o.minY < 1.5 && o.topY > 0.6).map((o) => `${o.minX.toFixed(1)}, ${o.minZ.toFixed(1)}`);
  for (const way of [[-1807, -1763, -179.4, -175.4], [-1823, -1751, -206.6, -203.4], [-1826, -1803, -196.6, -191.4], [-1789, -1785, -224, -172]]) assert.deepEqual(inAisle(way), [], `the aisle ${way}`);
  for (const s of room.shopSpots) for (const p of [s.position, s.end ?? s.position]) assert.ok(now.from(p.x, p.z) < 1.2, `${s.label} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  assert.equal(room.gamblingSpots.filter((s) => s.gameType !== 'slots').length, 12);
  const lane = room.shopSpots.find((s) => s.kind === 'bowling');
  assert.ok(lane.end.z - lane.position.z > 24, 'along all sixteen lanes');
  // sixty feet from the line to the head pin
  assert.ok(lane.position.x - BOWL.x0 > 18.3 && lane.position.x < BOWL.x1 - 12);
});

test('8 he gets to the pool from the west side, to its bar and to every chair by it', () => {
  for (const [x, z] of P.pool) assert.ok(there.mapped('way/135296659').some(([a, c]) => Math.hypot(a - x, c - z) < 0.1), `the pool: ${x}, ${z}`);
  const now = reach(hero.colliders, -1964, -235.7, [-1966, -1880, -252, -227]);
  const bar = hero.shopSpots.find((s) => s.catalog === 'gc-pool');
  assert.ok(bar && there.built.game.CATALOGS['gc-pool'].items.length > 2);
  for (const p of [bar.position, bar.end]) assert.ok(now.from(p.x, p.z) < 0.6, 'the bar');
  assert.ok(hero.seats.length > 24, `${hero.seats.length}`);
  for (const s of hero.seats) assert.ok(now.from(s.x, s.z) < 1.5, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});

test('9 cars fit under the roof on the east side, and nothing of it stands in a street of the map', () => {
  const { cover } = P;
  const low = hero.colliders.filter((c) => c.maxX > cover.x0 + 5 && c.minX < cover.x1 - 5 && c.maxZ > cover.z0 && c.minZ < cover.z1 && c.minY < 4.5 && c.topY > 0.6);
  assert.deepEqual(low.map((c) => [c.minX, c.maxX, c.minZ, c.maxZ, c.minY].map((v) => +v.toFixed(1))), []);
  assert.ok(topAt(P.sign.x, P.sign.z) > 15, 'the sign');
  for (const c of hero.colliders) if (c.minY < 4.5) assert.ok(!there.road.blocks((c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2, 0), `${c.minX.toFixed(1)}, ${c.minZ.toFixed(1)}`);
});
