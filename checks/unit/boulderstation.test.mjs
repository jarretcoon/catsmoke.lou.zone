// Boulder Station (src/metro/places/boulderStation.ts, src/world/boulderStationInterior.ts, boulderStationRailhead.ts): the questions of every small casino, asked in the valley's
// square; then its own: fifteen floors over a low station, two ways in, the little train that keeps to its shelf, the stage and the dining car, the roof the cars drive under.
import assert from 'node:assert/strict';
import test from 'node:test';
import { BOULDER_STATION as ROW } from '../../src/gameplay/insides.ts';
import { BOULDER as P } from '../../src/metro/places/boulderStationPlan.ts';
import { loopAt } from '../../src/world/boulderStationArt.ts';
import { CASINO, CASINO_TO_RAILHEAD, DOOR, DOOR2, HALL, HALL_TO_CASINO, PASSAGE2, RAILHEAD } from '../../src/realMap/boulderStationFacts.ts';
import { reach } from './lib/reach.mjs';
import { smallCasino } from './lib/small-casino.mjs';
import { gaps } from './lib/walls-stand.mjs';

const box = [7776, 7966, -2062, -1930];
const { hero, room, open, there } = await smallCasino(test, {
  name: 'Boulder Station',
  valley: { place: 'boulderStation', x: P.origin.x, z: P.origin.z },
  room: ['insideBoulderStation', 'inside-boulderstation'],
  row: ROW,
  outlines: [[P.whole, 'way/88930441'], [P.cinema, 'way/744194783'], [P.cover, 'way/319325693'], [P.garage, 'way/88952511']],
  claims: ['way/88930441', 'way/744194783', 'way/319325693', 'way/88952511'],
  box,
  posts: [],
  doors: [
    { d: DOOR, start: 2.2, into: [['the waiting room', 7904, -1986], ['the desk', 7913, -1992], ['the café', 7896, -1989], ['the floor', HALL_TO_CASINO.x, -2006], ['the cashier', 7899, -2046.6], ['the Railhead', 7919, CASINO_TO_RAILHEAD.z], ['before the stage', 7936.6, -2025]] },
    { d: DOOR2, start: 2.2, inside: [7854, -2008], into: [['the floor', 7867, -2008], ['the sports book', 7880.6, -2039.4], ['the waiting room', 7899, -1998]] },
  ],
  rooms: [{ ...HALL, name: 'hall' }, { ...CASINO, name: 'casino' }, { ...RAILHEAD, name: 'the Railhead' }],
  inHouse: [[P.high, P.top]],
  ways: [
    [HALL_TO_CASINO.x - HALL_TO_CASINO.half, HALL_TO_CASINO.x + HALL_TO_CASINO.half, CASINO.z1 - 1, HALL.z0 + 1], [CASINO.x1 - 1, RAILHEAD.x0 + 1, CASINO_TO_RAILHEAD.z - CASINO_TO_RAILHEAD.half, CASINO_TO_RAILHEAD.z + CASINO_TO_RAILHEAD.half],
    [DOOR2.x - 1.6, CASINO.x0 + 1, PASSAGE2.z0 - 0.4, PASSAGE2.z1 + 0.4], [DOOR.x - DOOR.half, DOOR.x + DOOR.half, HALL.z1 - 1, DOOR.z + 1],
  ],
  catalogs: ['bou-fork', 'bou-gifts', 'bou-club', 'bou-rail'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 45,
  floor: 2600,
});
const topAt = (x, z) => Math.max(0, ...hero.colliders.filter((c) => c.minX <= x && c.maxX >= x && c.minZ <= z && c.maxZ >= z).map((c) => c.topY));

test('6 fifteen floors over a low station, walls all the way round, a sign by the road', () => {
  assert.equal(P.hotel.floors, 15);
  const [ox, oz] = P.hotel.out;
  for (const u of [-18, 0, 18]) { const t = topAt(P.hotel.x + u * oz, P.hotel.z - u * ox); assert.ok(t > 40 && t < 50, `the hotel at ${u}: ${t}`); }
  for (const [x, z] of [[7900, -2060], [7940, -2090]]) assert.ok(topAt(x, z) < 14, `the casino at ${x}, ${z}: ${topAt(x, z)}`);
  assert.equal(there.name, 'c2_-1');
  assert.deepEqual(gaps(there.built, hero, P.casino, { deep: 8 }), [], 'the casino');
  assert.deepEqual(gaps(there.built, hero, P.cinema, { deep: 8 }), [], 'the cinema');
  const sign = topAt(P.sign.x, P.sign.z);
  assert.ok(sign > 12, `the sign: ${sign}`);
});

test('7 every counter, table and seat inside is in reach from the door; the stage carries him and the car has a table at each window', () => {
  const now = reach(open, DOOR.x, DOOR.z + 2.2, box);
  for (const s of room.shopSpots) for (const p of [s.position, s.end ?? s.position]) assert.ok(now.from(p.x, p.z) < 1.2, `${s.label} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  for (const s of room.seats) assert.ok(now.from(s.x, s.z) < 1.6, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
  assert.equal(room.gamblingSpots.filter((s) => s.gameType !== 'slots').length, 6);
  assert.ok(room.gamblingSpots.filter((s) => s.gameType === 'slots').length >= 12, `${room.gamblingSpots.length} games`);
  assert.ok(room.seats.filter((s) => s.x > RAILHEAD.x0 && s.z > -2014.5).length >= 7, 'the seats of the dining car');
  const deck = room.colliders.filter((c) => c.minX < 7941 && c.maxX > 7941 && c.minZ < -2024 && c.maxZ > -2024 && c.topY > 0.2 && c.topY < 1.2);
  assert.equal(deck.length, 1, 'the stage');
});

test('8 the little train keeps to its shelf all the way round, never through a wall, a pillar or the board of departures', () => {
  let [px, pz, pr] = loopAt(0);
  let all = 0;
  for (let s = 0.25; all < 95; s += 0.25) {
    const [x, z, r] = loopAt(s);
    const step = Math.hypot(x - px, z - pz);
    assert.ok(step > 0.2 && step < 0.27, `a jump of ${step.toFixed(2)} at ${s}`);
    let turn = Math.abs(r - pr) % (2 * Math.PI); if (turn > Math.PI) turn = 2 * Math.PI - turn;
    assert.ok(turn < 0.25, `a turn of ${turn.toFixed(2)} at ${s}`);
    assert.ok(Math.abs(Math.cos(r) - (x - px) / step) < 0.15 && Math.abs(-Math.sin(r) - (z - pz) / step) < 0.15, `it looks where it goes at ${s}`);
    assert.ok(x > HALL.x0 + 0.7 && x < HALL.x1 - 0.7 && z > HALL.z0 + 0.7 && z < HALL.z1 - 0.7, `inside at ${s}`);
    for (const c of room.colliders) if (c.minX < x + 0.15 && c.maxX > x - 0.15 && c.minZ < z + 0.15 && c.maxZ > z - 0.15 && c.minY < 4.8 && c.topY > 4.4) assert.fail(`into something at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    [px, pz, pr] = [x, z, r]; all += step;
  }
});

test('9 outside: the baggage room, the box office and the pool are his; cars fit under the roof and nothing stands in a street of the map', () => {
  const { x, z, out: [ox, oz] } = P.front;
  const F = (a, c) => [(a - x) * oz - (c - z) * ox, (a - x) * ox + (c - z) * oz];
  for (const c of hero.colliders) if (c.minY < 4.5) {
    const [a, d] = [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2];
    assert.ok(!there.road.blocks(a, d, 0), `${a.toFixed(1)}, ${d.toFixed(1)} ${c.minY}`);
    const [u, v] = F(a, d);
    if (Math.abs(u) < P.roof.half - 2 && v > 8 && v < P.roof.deep - 3 && c.minY > 0.6) assert.fail(`too low for a car: ${a.toFixed(1)}, ${d.toFixed(1)}`);
  }
  for (const id of ['bou-bags', 'bou-cinema', 'bou-pool']) {
    const s = hero.shopSpots.find((q) => q.catalog === id);
    assert.ok(s && there.built.game.CATALOGS[id].items.length > 2, id);
    const now = reach(hero.colliders, s.position.x, s.position.z, [s.position.x - 14, s.position.x + 14, s.position.z - 14, s.position.z + 14]);
    for (const p of [s.position, s.end ?? s.position]) assert.ok(now.from(p.x, p.z) < 0.8, id);
  }
});
