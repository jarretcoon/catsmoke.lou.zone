// Santa Fe Station (src/metro/places/santaFeStation.ts, src/world/santaFeStationInterior.ts): the questions of every small casino, asked in the valley's square; then its own: four floors
// in the hotel, walls all the way round, the decks of the garage one can drive onto, the way round the lounge and between the tables, the lanes sixty feet long, the pool and the patio,
// the feet of both signs, every zone's name.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SANTA_FE_STATION as ROW } from '../../src/gameplay/insides.ts';
import { SANTA as P } from '../../src/metro/places/santaFeStationPlan.ts';
import { CASINO, DOOR, FOOD, LANES, LOBBY, LOUNGE, PIT, TO_CASINO, TO_FOOD, TO_LANES } from '../../src/realMap/santaFeStationFacts.ts';
import { reach } from './lib/reach.mjs';
import { smallCasino } from './lib/small-casino.mjs';
import { gaps } from './lib/walls-stand.mjs';

const { x0, x1, z0, z1 } = P.site;
const box = [x0, x1, z0, z1];
const { hero, room, open, street, there } = await smallCasino(test, {
  name: 'Santa Fe Station',
  valley: { place: 'santaFeStation', x: P.origin.x, z: P.origin.z, more: ['world/builder.ts'] },
  room: ['insideSantaFeStation', 'inside-santa-fe-station'],
  row: ROW,
  outlines: [[P.house, 'way/961460045'], [P.north, 'way/444169641'], [P.cinema, 'way/738332453']],
  box,
  posts: P.signs.map((s, i) => [`sign ${i + 1}`, s.x, s.z, 3]),
  doors: [{ d: DOOR, start: 4, into: [['the hall', -6433.4, -15048], ['the walk', -6433.4, -15022], ['the food hall', -6460, -15037], ['the Charcoal Room', -6469.4, -15039], ['the lanes', -6488.4, -15003]] }],
  rooms: [{ ...LOBBY, name: 'hall' }, { ...CASINO, name: 'casino' }, { ...FOOD, name: 'food hall' }, { ...LANES, name: 'lanes' }],
  inHouse: [[P.house, P.walls.main]],
  ways: [
    [TO_CASINO.x - TO_CASINO.half, TO_CASINO.x + TO_CASINO.half, LOBBY.z1 - 1, CASINO.z0 + 1], [TO_FOOD.x - TO_FOOD.half, TO_FOOD.x + TO_FOOD.half, FOOD.z1 - 1, CASINO.z0 + 1],
    [LANES.x1 - 1, CASINO.x0 + 1, TO_LANES.z - TO_LANES.half, TO_LANES.z + TO_LANES.half],
  ],
  catalogs: ['santafe-4949', 'santafe-oyster', 'santafe-char', 'santafe-fork', 'santafe-leti', 'santafe-custard', 'santafe-capri', 'santafe-coffee', 'santafe-keglers', 'santafe-shoes', 'santafe-shop'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 70,
  floor: 3600,
});
const solidAt = (x, z, r = 0.9) => hero.colliders.find((c) => c.minY < 4.4 && c.topY > 0.3 && x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r);

test('6 the hotel has four floors between the roof of the casino and its own, and none is lower than a room and its slab', () => {
  const T = P.hotel;
  assert.equal(T.floors, 4);
  assert.ok(T.foot + T.floors * T.pitch <= T.eave + 0.01 && T.pitch >= 2.7, `${T.foot + T.floors * T.pitch}`);
  const [xs, zs] = [0, 1].map((k) => T.ring.map((p) => p[k]));
  const over = hero.colliders.filter((c) => c.maxX > Math.min(...xs) && c.minX < Math.max(...xs) && c.maxZ > Math.min(...zs) && c.minZ < Math.max(...zs));
  assert.ok(Math.max(...over.map((c) => c.topY)) >= T.eave - 0.1);
  assert.equal(there.name, 'c-3_-5');
});

test('6b a wall all the way round the casino and the cinema, up to the top', () => {
  for (const [ring, ground] of [[P.house, 9], [P.cinema, 7]]) assert.deepEqual(gaps(there.built, hero, ring, { deep: ground }), []);
});

test('7 he can run all the way round the 4949 Lounge and between the tables under the beams', () => {
  const now = reach(open, DOOR.x, DOOR.z + 3, box);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; assert.ok([5, 5.6, 6.2].some((r) => now.from(LOUNGE.x + Math.cos(a) * r, LOUNGE.z + Math.sin(a) * r) < 0.4), `the lounge at ${i * 15} degrees`); }
  for (const u of [-8.6, 0, 8.6]) for (const v of [-7.4, 7.4]) assert.ok(now.from(PIT.x + u, PIT.z + v) < 0.6, `the tables at ${u}, ${v}`);
  assert.equal(room.gamblingSpots.filter((s) => s.gameType !== 'slots').length, 8);
});

test('8 one bowls: the line lies sixty feet from the head pin, and he can stand at every pair of lanes', () => {
  const spot = room.shopSpots.find((s) => s.kind === 'bowling');
  assert.ok(spot?.end, 'the lanes');
  assert.ok(spot.position.x - 1.2 - (LANES.x0 + 1.9) - 18.29 < 0.01);
  const now = reach(open, DOOR.x, DOOR.z + 3, box);
  for (let z = LANES.z0 + 2; z < LANES.z1 - 1.5; z += 1.5) assert.ok(now.from(spot.position.x + 0.6, z) < 0.6, `at ${z}`);
});

test('9 the pool is open to him, its bar and its chairs; so is the patio with its counter', () => {
  const now = reach(hero.colliders, DOOR.x, DOOR.z - 4, box);
  for (const id of ['santafe-pool', 'santafe-stoneys']) {
    const bar = hero.shopSpots.find((s) => s.catalog === id);
    assert.ok(bar && there.built.game.CATALOGS[id].items.length > 2, id);
    assert.ok(now.from(bar.position.x, bar.position.z) < 0.6, `${id} at ${bar.position.x.toFixed(1)}, ${bar.position.z.toFixed(1)}`);
  }
  for (const s of hero.seats) assert.ok(now.from(s.x, s.z) < 1.5, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});

test('10 the signs leave the mapped streets free, and nothing solid stands on the private drives', () => {
  for (const s of P.signs) assert.ok(!street(s.x, s.z, 3));
  const bad = [];
  for (const d of P.drives) for (let i = 1; i < d.line.length; i++) for (let t = 0; t <= 1; t += 0.1) {
    const [x, z] = [0, 1].map((k) => d.line[i - 1][k] + (d.line[i][k] - d.line[i - 1][k]) * t);
    const c = solidAt(x, z, 1.4);
    if (c) bad.push(`${x.toFixed(1)}, ${z.toFixed(1)}: ${[c.minX, c.maxX, c.minZ, c.maxZ, c.minY, c.topY].map((q) => q.toFixed(1))}`);
  }
  assert.deepEqual(bad, []);
});

test('11 out of doors is out of doors, and every room says that it is one', () => {
  const { INDOOR_ZONE } = there.built.game;
  assert.ok(!INDOOR_ZONE.test(P.zone), P.zone);
  for (const z of room.zones) assert.ok(INDOOR_ZONE.test(z.name), z.name);
});

test('12 everything it draws stands on its own ground: no piece has landed in another part of the valley', () => {
  for (const [what, built, least, more] of [['outside', hero, 150000, 40], ['inside', room, 120000, 0]]) {
    // (the rooms are held round their own middle, `frame`; the outside is already in its place)
    const [root, o] = built.root?.children.length ? [built.root, { x: 0, z: 0 }] : [built.scene, built.frame];
    let n = 0;
    root.updateMatrixWorld(true);
    root.traverse((m) => {
      if (!m.isMesh || m.isInstancedMesh) return;
      const [p, e] = [m.geometry.attributes.position, m.matrixWorld.elements];
      for (let i = 0; i < p.count; i++, n++) {
        const at = [0, 2].map((k) => e[k] * p.getX(i) + e[4 + k] * p.getY(i) + e[8 + k] * p.getZ(i) + e[12 + k] + (k ? o.z : o.x));
        assert.ok(at[0] > x0 - more && at[0] < x1 + more && at[1] > z0 - more && at[1] < z1 + more, `${what}: ${m.name || m.material.name || m.material.type} at ${at.map((q) => q.toFixed(0))}`);
      }
    });
    console.log(`# ${what}: ${n} vertices`);
    assert.ok(n > least, `${what}: ${n} points looked at`);
    assert.ok(n < (what === 'outside' ? 240000 : 260000), `${what}: ${n} points are too many`);
  }
});
