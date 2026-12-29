// Sam's Town (src/metro/places/samsTown.ts, src/world/samsTownInterior.ts, samsTownPark.ts): the questions of every small casino, asked in the valley's square; then its own: nine
// floors round the glass, the park under it with its mountain, its water nobody wades and the bridges over it, the western street, the roof the cars drive under.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SAMS_TOWN as ROW } from '../../src/gameplay/insides.ts';
import { SAMSTOWN as P } from '../../src/metro/places/samsTownPlan.ts';
import { CASINO, CASINO_TO_PARK, DOOR, HALL, HALL_TO_CASINO, HALL_TO_PARK, PARK, PASSAGE } from '../../src/realMap/samsTownFacts.ts';
import { reach } from './lib/reach.mjs';
import { smallCasino } from './lib/small-casino.mjs';
import { gaps } from './lib/walls-stand.mjs';

const box = [9820, 9990, 180, 300];
/** A point of the front's own numbers (samsTownPlan.ts) in the world. */
const at = (u, v) => [P.front.x + u * 0.6857 - v * 0.7279, P.front.z + u * 0.7279 + v * 0.6857];
const { u0, u1, v0, v1 } = P.hotel;
const tower = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const { hero, room, open, there } = await smallCasino(test, {
  name: 'Sam’s Town',
  valley: { place: 'samsTown', x: P.origin.x, z: P.origin.z },
  room: ['insideSamsTown', 'inside-samstown'],
  row: ROW,
  outlines: [[P.whole, 'way/1165210719'], [P.cinema, 'way/248977618'], [P.bridge, 'way/89471737']],
  claims: ['way/1165210719', 'way/248977618', 'way/89471737'],
  box,
  posts: [],
  doors: [{ d: DOOR, start: 2.2, inside: [9902, 265.8], into: [['the hall', 9906, 262], ['the desk', 9922.6, 259.6], ['the floor', HALL_TO_CASINO.x, 236], ['the cashier', 9909.8, 204], ['the park', HALL_TO_PARK.x, 240], ['the rail of the falls', 9950, 216], ['the tavern', 9954.9, 236]] }],
  rooms: [{ ...HALL, name: 'hall' }, { ...CASINO, name: 'casino' }, { ...PARK, name: 'Mystic Falls Park' }],
  inHouse: [[P.casino, P.top], [tower, P.hotel.eave]],
  ways: [
    [HALL_TO_CASINO.x - HALL_TO_CASINO.half, HALL_TO_CASINO.x + HALL_TO_CASINO.half, CASINO.z1 - 1, HALL.z0 + 1], [HALL_TO_PARK.x - HALL_TO_PARK.half, HALL_TO_PARK.x + HALL_TO_PARK.half, PARK.z1 - 1, HALL.z0 + 1],
    [CASINO.x1 - 1, PARK.x0 + 1, CASINO_TO_PARK.z - CASINO_TO_PARK.half, CASINO_TO_PARK.z + CASINO_TO_PARK.half], [DOOR.x - 1.6, HALL.x0 + 1, PASSAGE.z0 - 0.4, PASSAGE.z1 + 0.4],
  ],
  catalogs: ['sam-emporium', 'sam-stage', 'sam-chuck', 'sam-tavern', 'sam-store', 'sam-steak', 'sam-falls'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 40,
  floor: 3000,
});
const topAt = (x, z) => Math.max(0, ...hero.colliders.filter((c) => c.minX <= x && c.maxX >= x && c.minZ <= z && c.maxZ >= z).map((c) => c.topY));

test('6 nine floors round the glass, the casino low before them, a wall all the way round', () => {
  assert.equal(P.hotel.floors, 9);
  for (const [u, v] of [[u0 + 3, (v0 + v1) / 2], [u1 - 3, (v0 + v1) / 2], [0, v0 + 3], [0, v1 - 3]]) { const t = topAt(...at(u, v)); assert.ok(t > 27 && t < 36, `${u}, ${v}: ${t}`); }
  assert.ok(topAt(9850, 200) < 13, 'the casino');
  assert.equal(there.name, 'c3_0');
  assert.deepEqual(gaps(there.built, hero, P.casino, { deep: 8 }), [], 'the casino and its hotel');
  assert.deepEqual(gaps(there.built, hero, P.cinema, { deep: 8 }), [], 'the cinema');
});

test('7 the park: nobody wades, both bridges carry him, the falls and every counter are in reach', async () => {
  const now = reach(open, DOOR.x + DOOR.out[0] * 2.2, DOOR.z + DOOR.out[1] * 2.2, box);
  for (const [x, z] of [[9950, 210], [9945, 211], [9958, 210], [9934, 240], [9935.8, 220], [9938.6, 233]]) assert.ok(now.from(x, z) > 0.5, `the water at ${x}, ${z}`);
  for (const [x, z] of [[9936.4, 215.2], [9939.3, 229], [9942, 216], [9950, 217], [9960, 217], [9954, 224], [9947, 230], [9921, 200], [9921, 222], [9921, 243]]) assert.ok(now.from(x, z) < 0.6, `the walk at ${x}, ${z}`);
  for (const s of room.shopSpots) for (const p of [s.position, s.end ?? s.position]) assert.ok(now.from(p.x, p.z) < 1.2, `${s.label} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  for (const s of room.seats) assert.ok(now.from(s.x, s.z) < 1.6, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
  assert.equal(room.gamblingSpots.filter((s) => s.gameType !== 'slots').length, 6);
  assert.ok(room.gamblingSpots.filter((s) => s.gameType === 'slots').length >= 12, `${room.gamblingSpots.length} games`);
});

test('8 outside: the bingo, the depot, the box office and the pool are his; cars fit under the roof and nothing stands in a street of the map', () => {
  const F = (x, z) => [(x - P.front.x) * 0.6857 + (z - P.front.z) * 0.7279, -(x - P.front.x) * 0.7279 + (z - P.front.z) * 0.6857];
  for (const c of hero.colliders) if (c.minY < 4.5) {
    const [x, z] = [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2];
    assert.ok(!there.road.blocks(x, z, 0), `${x.toFixed(1)}, ${z.toFixed(1)} ${c.minY}`);
    const [u, v] = F(x, z);
    if (Math.abs(u) < P.cover.u && v > 5 && v < P.cover.v && c.minY > 0.6) assert.fail(`too low for a car: ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  for (const id of ['sam-bingo', 'sam-depot', 'sam-century', 'sam-pool']) {
    const s = hero.shopSpots.find((q) => q.catalog === id);
    assert.ok(s && there.built.game.CATALOGS[id].items.length > 2, id);
    const now = reach(hero.colliders, s.position.x, s.position.z, [s.position.x - 14, s.position.x + 14, s.position.z - 14, s.position.z + 14]);
    for (const p of [s.position, s.end ?? s.position]) assert.ok(now.from(p.x, p.z) < 0.8, id);
  }
  const sign = topAt(P.sign.x, P.sign.z);
  assert.ok(sign > 12, `the sign by the highway: ${sign}`);
});
