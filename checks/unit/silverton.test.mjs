// The Silverton (src/metro/places/silverton.ts, src/world/silvertonInterior.ts): the questions of every small casino, asked in the valley's square; then its own: four floors round a
// court with a pool, the tank he can walk along but not into, the way to the trailer and the log tables, the porch of the shop, the roof the cars drive under.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SILVERTON as ROW } from '../../src/gameplay/insides.ts';
import { SILVERTON as P } from '../../src/metro/places/silvertonPlan.ts';
import { CASINO, DOOR, GROVE, HALL, PASSAGE, TANK, TO_CASINO, TO_GROVE } from '../../src/realMap/silvertonFacts.ts';
import { reach } from './lib/reach.mjs';
import { smallCasino } from './lib/small-casino.mjs';
import { gaps } from './lib/walls-stand.mjs';

const box = [-1060, -930, 8070, 8230];
const { hero, room, open, there } = await smallCasino(test, {
  name: 'the Silverton',
  valley: { place: 'silverton', x: P.origin.x, z: P.origin.z },
  room: ['insideSilverton', 'inside-silverton'],
  row: ROW,
  outlines: [[P.whole, 'way/196508099'], [P.bass, 'way/196508094'], [P.cover, 'way/1420110079']],
  claims: ['way/196508099', 'way/196508094', 'way/1420110079'],
  box,
  posts: [],
  doors: [{ d: DOOR, start: 2.2, inside: [-974, 8180], into: [['the hall', -972, 8178], ['the bar by the tank', -956, 8180.8], ['the floor', TO_CASINO.x, 8150], ['the cashier', -984, 8108.4], ['the grove', -1022, 8134.4]] }],
  rooms: [{ ...HALL, name: 'hall' }, { ...CASINO, name: 'casino' }, { ...GROVE, name: 'Shady Grove' }],
  inHouse: [[P.casino, P.top]],
  ways: [[TO_CASINO.x - TO_CASINO.half, TO_CASINO.x + TO_CASINO.half, CASINO.z1 - 1, HALL.z0 + 1], [GROVE.x1 - 1, CASINO.x0 + 1, TO_GROVE.z - TO_GROVE.half, TO_GROVE.z + TO_GROVE.half], [PASSAGE.x0 - 0.4, PASSAGE.x1 + 0.4, HALL.z1 - 1, DOOR.z + 1.6]],
  catalogs: ['sil-mermaid', 'sil-flare', 'sil-shady', 'sil-outpost', 'sil-games', 'sil-sundance'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 40,
  floor: 3000,
});
const topAt = (x, z) => Math.max(0, ...hero.colliders.filter((c) => c.minX <= x && c.maxX >= x && c.minZ <= z && c.maxZ >= z).map((c) => c.topY));

test('6 four floors of rooms round the court, the lodge lower, a wall all the way round both', () => {
  assert.equal(P.floors, 4);
  for (const [x, z] of [[-950, 8090], [-910, 8088], [-950, 8130], [-910, 8155]]) assert.ok(topAt(x, z) >= P.floors * P.floor && topAt(x, z) < 19, `${x}, ${z}: ${topAt(x, z)}`);
  assert.ok(topAt(-1050, 8130) < 13);
  assert.ok(topAt(P.pylon.x, P.pylon.z) > 18, 'the sign for the freeway');
  assert.equal(there.name, 'c-1_2');
  assert.deepEqual(gaps(there.built, hero, P.whole), [], 'the lodge and its hotel');
  // (but for the two open ends of its porch)
  assert.deepEqual(gaps(there.built, hero, P.bass, { deep: 8 }).filter((s) => !/^-(845|901)\.\d, 828[36]\.\d at 1.6/.test(s)), [], 'the shop');
});

test('7 the tank holds: he walks along its glass, not into it; every counter and both log tables are his', () => {
  const now = reach(open, DOOR.x + DOOR.out[0] * 2.2, DOOR.z + DOOR.out[1] * 2.2, box);
  for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
    const at = (q) => [TANK.x + Math.sin(a) * q, TANK.z + Math.cos(a) * q];
    assert.ok(now.from(...at(TANK.r + 1.6)) < 0.8, `along the glass at ${a}`);
    assert.ok(now.from(...at(TANK.r - 1)) > 0.8, `the water at ${a}`);
  }
  for (const s of room.shopSpots) for (const p of [s.position, s.end ?? s.position]) assert.ok(now.from(p.x, p.z) < 1.2, `${s.label} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  assert.equal(room.gamblingSpots.filter((s) => s.gameType !== 'slots').length, 6);
  const inAisle = ([a, c, p, q]) => room.colliders.filter((o) => o.maxZ > p && o.minZ < q && o.maxX > a && o.minX < c && o.minY < 1.5 && o.topY > 0.6).map((o) => `${o.minX.toFixed(1)}, ${o.minZ.toFixed(1)}`);
  for (const way of [[-978, -973.4, 8106.6, 8163], [-1003, -978, 8134.4, 8139.6], [TANK.x - 7, TANK.x + 8, TANK.z + TANK.r + 0.9, TANK.z + TANK.r + 2.2]]) assert.deepEqual(inAisle(way), [], `the way ${way}`);
});

test('8 the pool in the court is where the pictures have it, dry ground round it, its bar and its chairs in reach', () => {
  const now = reach(hero.colliders, -930, 8121, [P.court.x0, P.court.x1, P.court.z0, P.court.z1]);
  const bar = hero.shopSpots.find((s) => s.catalog === 'sil-pool');
  assert.ok(bar && there.built.game.CATALOGS['sil-pool'].items.length > 2);
  for (const p of [bar.position, bar.end ?? bar.position]) assert.ok(now.from(p.x, p.z) < 0.8, 'the bar');
  const chairs = hero.seats.filter((s) => s.x > P.court.x0 && s.x < P.court.x1 && s.z > P.court.z0 && s.z < P.court.z1);
  assert.ok(chairs.length > 18, `${chairs.length}`);
  for (const s of chairs) assert.ok(now.from(s.x, s.z) < 1.5, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});

test('9 cars fit under the long roof, the bait counter on the porch is his, and nothing stands in a street of the map', () => {
  const inside = (x, z) => P.cover.reduce((ok, [a, b], i) => { const [c, d] = P.cover[(i + 1) % 4]; return ok !== (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a); }, false);
  for (const c of hero.colliders) if (c.minY < 4.5) {
    const [x, z] = [(c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2];
    assert.ok(!there.road.blocks(x, z, 0), `${x.toFixed(1)}, ${z.toFixed(1)} ${c.minY}`);
    if (inside(x, z) && c.minY > 0.6) assert.fail(`too low for a car: ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  const bait = hero.shopSpots.find((s) => s.catalog === 'sil-bait');
  assert.ok(bait && there.built.game.CATALOGS['sil-bait'].items.length > 2);
  const now = reach(hero.colliders, P.shopFront.x, P.shopFront.z + 12, [-905, -840, 8275, 8306]);
  assert.ok(now.from(bait.position.x, bait.position.z) < 0.8);
});
