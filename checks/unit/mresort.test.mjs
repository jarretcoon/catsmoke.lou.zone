// M Resort (src/metro/places/mResort.ts, src/world/mResortInterior.ts): the questions of every small casino, asked in the valley's square; then its own: the hotel's height
// and floors, the bow of its south side, walls all the way round, the way round the round bar, the yard with the pool and its bar, the road under the porch, the road sign.
import assert from 'node:assert/strict';
import test from 'node:test';
import { M_RESORT as ROW } from '../../src/gameplay/insides.ts';
import { M_RESORT as P } from '../../src/metro/places/mResortPlan.ts';
import { CASINO, DOOR, LOBBY, TAVERN, TO_CASINO, TO_TAVERN } from '../../src/realMap/mResortFacts.ts';
import { reach } from './lib/reach.mjs';
import { smallCasino } from './lib/small-casino.mjs';
import { gaps } from './lib/walls-stand.mjs';

const box = [0, 580, 16440, 16890];
const { hero, room, open, street, there } = await smallCasino(test, {
  name: 'M Resort',
  valley: { place: 'mResort', x: P.origin.x, z: P.origin.z },
  room: ['insideMResort', 'inside-m-resort'],
  row: ROW,
  outlines: [[P.house, 'way/501940847'], [P.porchRing, 'way/746962793'], [P.garage, 'way/172583717']],
  claims: ['way/746982065', 'way/746982066', 'way/749389056', 'way/749389059', 'way/749389060'],
  box,
  posts: [['the road sign', P.sign.x, P.sign.z, P.sign.half]],
  doors: [{ d: DOOR, start: 3, into: [['the lobby', 212, 16700], ['the floor', 240, 16668.6], ['the tavern', 257, 16632]] }],
  rooms: [{ ...LOBBY, name: 'lobby' }, { ...CASINO, name: 'casino' }, { ...TAVERN, name: 'tavern' }],
  inHouse: [[P.base, P.walls.base], [P.link, P.walls.link], [P.main, P.walls.main]],
  ways: [[LOBBY.x1 - 1, CASINO.x0 + 1, TO_CASINO.z - TO_CASINO.half, TO_CASINO.z + TO_CASINO.half], [TO_TAVERN.x - TO_TAVERN.half, TO_TAVERN.x + TO_TAVERN.half, TAVERN.z1 - 1, CASINO.z0 + 1]],
  catalogs: ['mre-lobby', 'mre-cafe', 'mre-32', 'mre-mbar', 'mre-anthony', 'mre-tavern', 'mre-grill', 'mre-deli', 'mre-jayde', 'mre-shop'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 40,
  floor: 3000,
});

test('6 the hotel is 180 feet tall with eleven floors of rooms in one bow, and its lower ends stand on the map’s outline', () => {
  const T = P.tower;
  assert.ok(Math.abs(T.top - 54.9) < 0.3 && T.rows === 11 && T.floor > 2.8 && T.floor < 3.2);
  const south = (x) => T.south - (T.r - Math.sqrt(T.r ** 2 - (x - T.mid) ** 2));
  assert.ok(Math.abs(south(T.e0) - T.north) < 1.6 && Math.abs(south(T.e1) - T.north) < 1.6, `it ends in a point: ${south(T.e0)}, ${south(T.e1)}`);
  // (the map's own points along the bow, west of the porch)
  for (const [x, z] of P.house.filter(([px, pz]) => px > 134 && px < 191 && pz > 16689.5 && pz < 16714.3 && !(pz > 16712 && px < 180) && !(pz < 16690 && px > 137) && px !== 153.65)) assert.ok(Math.abs(south(x) - z) < 1.3, `${x}: ${south(x).toFixed(1)} and ${z}`);
  const high = hero.colliders.filter((c) => c.topY > 54 && c.minX > T.x0 - 2 && c.maxX < T.x1 + 2);
  assert.ok(high.length > 3 && Math.min(...high.map((c) => c.minX)) < T.x0 + 1 && Math.max(...high.map((c) => c.maxX)) > T.x1 - 1);
  assert.equal(there.name, 'c0_5');
  // the pools are the map's too
  for (const [i, id] of ['way/746962792', 'way/746962791', 'way/746962796'].entries()) for (const [x, z] of P.pools[i]) assert.ok(there.mapped(id).some(([a, c]) => Math.hypot(a - x, c - z) < 0.1), `${id}: ${x}, ${z}`);
});

test('6b a wall all the way round the house and the garage, up to the top', () => {
  for (const ring of [P.house, P.garage]) assert.deepEqual(gaps(there.built, hero, ring, { deep: 7 }), []);
});

test('7 he can run all the way round the M Bar and the taps', () => {
  const now = reach(open, DOOR.x, DOOR.z + 3, box);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; const [x, z] = [280.6 + Math.cos(a) * 6, 16668.6 + Math.sin(a) * 6]; assert.ok(now.from(x, z) < 0.6, `${x.toFixed(1)}, ${z.toFixed(1)}`); }
  for (const [x, z] of [[238.4, 16650.8], [238.4, 16658.6], [231, 16654.6], [246, 16654.6]]) assert.ok(now.from(x, z) < 0.6, `the taps at ${x}, ${z}`);
  assert.equal(room.gamblingSpots.filter((s) => s.gameType !== 'slots').length, 10);
});

test('8 the yard with the pool is open to him from both sides, its bar and its chairs too', () => {
  for (const [sx, sz] of [[119, 16542.4], [118, 16640]]) {
    const now = reach(hero.colliders, sx, sz, box);
    const bar = hero.shopSpots.find((s) => s.catalog === 'mre-pool');
    assert.ok(bar && there.built.game.CATALOGS['mre-pool'].items.length > 2);
    assert.ok(now.from(bar.position.x, bar.position.z) < 0.6, 'the bar by the pool');
    for (const s of hero.seats.filter((q) => q.kind !== 'bench')) assert.ok(now.from(s.x, s.z) < 1.5, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
    assert.ok(now.from(209, 16513) < 0.6, 'the stage');
  }
});

test('9 a car can drive the private roads from end to end: nothing solid on them, nothing lower than four and a half metres over them', () => {
  for (const { line, wide } of P.drives) for (let i = 1; i < line.length; i++) {
    const [[ax, az], [cx, cz]] = [line[i - 1], line[i]];
    const l = Math.hypot(cx - ax, cz - az);
    for (let t = 0; t <= l; t += 1) for (const e of [-1, 0, 1]) {
      const [x, z] = [ax + ((cx - ax) * t) / l - ((cz - az) / l) * e * (wide / 2 - 0.3), az + ((cz - az) * t) / l + ((cx - ax) / l) * e * (wide / 2 - 0.3)];
      const hit = hero.colliders.find((c) => x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && c.topY > 0.1 && (c.minY ?? 0) < 4.5);
      assert.ok(!hit, `${x.toFixed(1)}, ${z.toFixed(1)}: ${JSON.stringify(hit && [hit.minX, hit.maxX, hit.minZ, hit.maxZ, hit.minY, hit.topY])}`);
    }
  }
  assert.ok(P.porch.y > 4.5);
  assert.ok(!street(P.sign.x, P.sign.z, P.sign.half));
});
