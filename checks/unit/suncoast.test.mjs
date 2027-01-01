// The Suncoast (src/metro/places/suncoast.ts, src/world/suncoastInterior.ts): the questions of every small casino, asked in the valley's square; then its own: ten floors in the
// hotel, walls all the way round, the lanes under the roof over the drive, the way round both bars and the vault over the tables, the pool, the foot of the sign, the closed doors.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SUNCOAST as ROW } from '../../src/gameplay/insides.ts';
import { SUNCOAST as P } from '../../src/metro/places/suncoastPlan.ts';
import { BAR_SC, CASINO, DOOR, FOOD, LOBBY, PIT, TO_CASINO, TO_FOOD, WEST_BAR } from '../../src/realMap/suncoastFacts.ts';
import { reach } from './lib/reach.mjs';
import { smallCasino } from './lib/small-casino.mjs';
import { gaps } from './lib/walls-stand.mjs';

const { x0, x1, z0, z1 } = P.site;
const box = [x0, x1, z0, z1];
const { hero, room, open, street, there } = await smallCasino(test, {
  name: 'Suncoast',
  valley: { place: 'suncoast', x: P.origin.x, z: P.origin.z, more: ['world/builder.ts'] },
  room: ['insideSuncoast', 'inside-suncoast'],
  row: ROW,
  outlines: [[P.house, 'way/444666222'], [P.porch, 'way/447147188'], [P.cinema, 'way/737960573'], [P.westGarage, 'way/444666221'], [P.southGarage, 'way/1424718151']],
  box,
  posts: [['the sign', P.sign.x, P.sign.z, 3]],
  doors: [{ d: DOOR, start: 3, into: [['the hall', -10640, -5984], ['the floor', -10640, -6013], ['the food hall', -10602, -6000], ['Du-par’s', -10617, -5998]] }],
  rooms: [{ ...LOBBY, name: 'hall' }, { ...CASINO, name: 'casino' }, { ...FOOD, name: 'food hall' }],
  inHouse: [[P.main, P.walls.main]],
  ways: [[TO_CASINO.x - TO_CASINO.half, TO_CASINO.x + TO_CASINO.half, CASINO.z1 - 1, LOBBY.z0 + 1], [TO_FOOD.x - TO_FOOD.half, TO_FOOD.x + TO_FOOD.half, CASINO.z1 - 1, FOOD.z0 + 1]],
  catalogs: ['coast-west', 'coast-sc', 'coast-pie', 'coast-shake', 'coast-tender', 'coast-noodle', 'coast-coffee', 'coast-shop'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 40,
  floor: 2900,
});
const solidAt = (x, z, r = 0.9) => hero.colliders.find((c) => c.minY < 4.4 && c.topY > 0.3 && x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r);

test('6 the hotel has seven floors behind its glass over the three of the casino, and none is lower than a room and its slab', () => {
  const T = P.hotel;
  const floor = (T.eave - 1 - T.foot) / 7;
  assert.ok(floor > 2.8 && floor < 3.3, `${floor}`);
  const over = hero.colliders.filter((c) => c.maxX > T.x0 && c.minX < T.x1 && c.maxZ > T.z0 && c.minZ < T.z1);
  assert.ok(Math.max(...over.map((c) => c.topY)) >= T.top - 0.1);
  assert.equal(there.name, 'c-4_-2');
});

test('6b a wall all the way round the casino, the cinema and the garages, up to the top', () => {
  for (const ring of [P.main, P.cinema, P.westGarage, P.southGarage]) assert.deepEqual(gaps(there.built, hero, ring, { deep: 7 }), []);
});

test('7 he can run all the way round both bars and between the tables under the vault', () => {
  const now = reach(open, DOOR.x, DOOR.z + 3, box);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; assert.ok([4.6, 5.2, 5.8].some((r) => now.from(BAR_SC.x + Math.cos(a) * r, BAR_SC.z + Math.sin(a) * r) < 0.4), `Bar SC at ${i * 15} degrees`); }
  for (const [u, v] of [[0, 6.6], [6.6, 0], [0, -6.6], [-6.6, 0], [6.4, 6.4], [-6.4, -6.4]]) assert.ok(now.from(WEST_BAR.x + u, WEST_BAR.z + v) < 0.6, `the West Bar at ${u}, ${v}`);
  for (const u of [-9, 0, 9]) for (const v of [-8.6, 8.6]) assert.ok(now.from(PIT.x + u, PIT.z + v) < 0.6, `the tables at ${u}, ${v}`);
  assert.equal(room.gamblingSpots.filter((s) => s.gameType !== 'slots').length, 8);
});

test('8 the pool behind the hotel is open to him: the bar, the chairs; the closed doors on the east side say where the open ones are', () => {
  const now = reach(hero.colliders, -10645, -6083, box);
  const bar = hero.shopSpots.find((s) => s.catalog === 'coast-pool');
  assert.ok(bar && there.built.game.CATALOGS['coast-pool'].items.length > 2);
  assert.ok(now.from(bar.position.x, bar.position.z) < 0.6, 'the bar by the pool');
  for (const s of hero.seats.filter((q) => q.kind !== 'bench')) assert.ok(now.from(s.x, s.z) < 1.5, `a ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
});

test('9 the sign leaves the mapped streets free, and nothing solid stands in a lane under the roof or on the private road', () => {
  assert.ok(!street(P.sign.x, P.sign.z, 3));
  for (const d of P.drives) for (let i = 1; i < d.line.length; i++) for (let t = 0; t <= 1; t += 0.1) {
    const [x, z] = [0, 1].map((k) => d.line[i - 1][k] + (d.line[i][k] - d.line[i - 1][k]) * t);
    assert.ok(!solidAt(x, z), `the drive at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  for (let x = -10750; x < -10530; x += 2) assert.ok(!solidAt(x, -5930, 1.8), `the private road at ${x}`);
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
