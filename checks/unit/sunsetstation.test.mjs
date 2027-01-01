// Sunset Station (src/metro/places/sunsetStation.ts, src/world/sunsetStationInterior.ts): the questions of every small casino, asked in the valley's square; then its own: the
// hotel's height and floors, walls all the way round, the way round the Gaudi Bar and the bar in the street, the yard with the pool and its stage, the foot of the sign.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SUNSET_STATION as ROW } from '../../src/gameplay/insides.ts';
import { SUNSET as P, hotelAt } from '../../src/metro/places/sunsetStationPlan.ts';
import { CASINO, DOOR, FOOD, GAUDI, PLAZA, TO_CASINO, TO_FOOD } from '../../src/realMap/sunsetStationFacts.ts';
import { reach } from './lib/reach.mjs';
import { smallCasino } from './lib/small-casino.mjs';
import { gaps } from './lib/walls-stand.mjs';

const { x0, x1, z0, z1 } = P.site;
const box = [x0, x1, z0, z1];
const { hero, room, open, street, there } = await smallCasino(test, {
  name: 'Sunset Station',
  valley: { place: 'sunsetStation', x: P.origin.x, z: P.origin.z, more: ['world/builder.ts'] },
  room: ['insideSunsetStation', 'inside-sunset-station'],
  row: ROW,
  outlines: [[P.house, 'way/27738460'], [P.cinema, 'way/736787379'], [P.deck, 'way/736787380'], [P.garage, 'way/544697544']],
  box,
  posts: [['the sign', P.sign.x, P.sign.z, 3]],
  doors: [{ d: DOOR, start: 3, into: [['the street', 11930, 5906], ['the floor', 11930, 5950], ['the food hall', 11886, 5934]] }],
  rooms: [{ ...PLAZA, name: 'street' }, { ...CASINO, name: 'casino' }, { ...FOOD, name: 'food hall' }],
  inHouse: [[P.main, P.walls.main]],
  ways: [[TO_CASINO.x - TO_CASINO.half, TO_CASINO.x + TO_CASINO.half, PLAZA.z1 - 1, CASINO.z0 + 1], [TO_FOOD.x - TO_FOOD.half, TO_FOOD.x + TO_FOOD.half, FOOD.z1 - 1, CASINO.z0 + 1]],
  catalogs: ['sun-gaudi', 'sun-plaza', 'sun-shop', 'sun-burger', 'sun-pasta', 'sun-taco', 'sun-cone', 'sun-oyster'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 30,
  floor: 2600,
});

test('6 the hotel is 230 feet tall, and no floor of it is higher than a room and its slab', () => {
  const H = P.hotel;
  assert.ok(Math.abs(H.top - 70.1) < 0.2);
  // (one row of windows is two floors)
  assert.ok(H.pitch / 2 > 2.7 && H.pitch / 2 < 3.2 && H.foot + H.rows * H.pitch < H.arches + 0.01);
  const corners = [hotelAt(H.slab.u[0], H.slab.v[0]), hotelAt(H.end.u[1], H.end.v[1]), hotelAt(H.slab.u[0], H.slab.v[1]), hotelAt(H.end.u[1], H.end.v[0])];
  const [a, b] = [corners.map((p) => p[0]), corners.map((p) => p[1])];
  const top = Math.max(...hero.colliders.filter((c) => c.maxX > Math.min(...a) && c.minX < Math.max(...a) && c.maxZ > Math.min(...b) && c.minZ < Math.max(...b)).map((c) => c.topY));
  assert.ok(top > 60, `${top}`);
  assert.equal(there.name, 'c3_1');
});

test('6b a wall all the way round the casino, the cinema, the deck and the garage, up to the top', () => {
  for (const ring of [P.main, P.low, P.cinema, P.garage]) assert.deepEqual(gaps(there.built, hero, ring, { deep: 7 }), []);
});

test('7 he can run all the way round the Gaudi Bar, under its canopy, and round the bar in the street', () => {
  const now = reach(open, DOOR.x, DOOR.z - 3, box);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; assert.ok([5.2, 5.8, 6.4].some((r) => now.from(GAUDI.x + Math.cos(a) * r, GAUDI.z + Math.sin(a) * r) < 0.4), `the Gaudi Bar at ${i * 15} degrees`); }
  for (const [x, z] of [[11930, 5911.4], [11930, 5920.4], [11923.6, 5915.6], [11936, 5912]]) assert.ok(now.from(x, z) < 0.6, `the Sunset Bar at ${x}, ${z}`);
  assert.equal(room.gamblingSpots.filter((s) => s.gameType !== 'slots').length, 8);
});

test('8 the yard behind the hotel is open to him: the bar by the pool, the chairs, the stage', () => {
  const now = reach(hero.colliders, 12078, 6014, box);
  const bar = hero.shopSpots.find((s) => s.catalog === 'sun-pool');
  assert.ok(bar && there.built.game.CATALOGS['sun-pool'].items.length > 2);
  assert.ok(now.from(bar.position.x, bar.position.z) < 0.6, 'the bar by the pool');
  // (its deck is a step of half a metre: up to its edge)
  assert.ok(now.from(P.yard.stage.x - P.yard.stage.d / 2 - 0.5, P.yard.stage.z) < 0.6, 'the stage');
  assert.ok(hero.colliders.some((c) => c.topY === 0.5 && P.yard.stage.x > c.minX && P.yard.stage.x < c.maxX && P.yard.stage.z > c.minZ && P.yard.stage.z < c.maxZ), 'the deck of the stage');
  for (const s of hero.seats.filter((q) => q.kind !== 'bench')) assert.ok(now.from(s.x, s.z) < 1.5, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});

test('9 the sign leaves the mapped streets free, and nothing solid stands on the drives', () => {
  assert.ok(!street(P.sign.x, P.sign.z, 3));
  for (const d of P.drives) for (let i = 1; i < d.line.length; i++) for (let t = 0; t <= 1; t += 0.1) {
    const [x, z] = [0, 1].map((k) => d.line[i - 1][k] + (d.line[i][k] - d.line[i - 1][k]) * t);
    const hit = hero.colliders.find((c) => c.minY < 4.4 && c.topY > 0.3 && x > c.minX - 0.9 && x < c.maxX + 0.9 && z > c.minZ - 0.9 && z < c.maxZ + 0.9);
    assert.ok(!hit, `the drive at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});

test('10 out of doors is out of doors: by day its lamps are off, and the police see him on the car park', () => {
  assert.ok(!there.built.game.INDOOR_ZONE.test(P.zone), P.zone);
});

test('11 everything it draws stands on its own ground: no piece has landed in another part of the valley', () => {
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
    assert.ok(n > least, `${what}: ${n} points looked at`);
  }
});
