// Aliante (src/metro/places/aliante.ts, src/world/alianteInterior.ts): the questions of every small casino, asked in the valley's square; then its own: nine floors in 127 feet, walls all
// the way round, doors that stand askew, the way round the Salted Lime, the ETA Lounge and between the tables, the pool with its bar and chairs, the feet of both signs, every zone's name.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ALIANTE_CASINO as ROW } from '../../src/gameplay/insides.ts';
import { ALIANTE as P } from '../../src/metro/places/aliantePlan.ts';
import { CASINO, DOOR, ETA, FOOD, HALL, LIME, MRKT, PASSAGE, PIT, TO_CASINO, TO_FOOD, TO_MRKT } from '../../src/realMap/alianteFacts.ts';
import { reach } from './lib/reach.mjs';
import { smallCasino } from './lib/small-casino.mjs';
import { gaps } from './lib/walls-stand.mjs';

const { x0, x1, z0, z1 } = P.site;
const box = [x0, x1, z0, z1];
const { hero, room, open, street, there } = await smallCasino(test, {
  name: 'Aliante',
  valley: { place: 'aliante', x: P.origin.x, z: P.origin.z, more: ['world/builder.ts'] },
  room: ['insideAliante', 'inside-aliante'],
  row: ROW,
  outlines: [[P.house, 'way/747408645'], [P.garage, 'way/747408646'], [P.cinema, 'way/747407316']],
  box,
  posts: P.signs.map((s, i) => [`sign ${i + 1}`, s.x, s.z, 3]),
  doors: [{ d: DOOR, start: 4, into: [['the hall', -733, -19703], ['the desk', -739, -19714], ['the floor', -722, -19703], ['the Salted Lime', LIME.x - 5, LIME.z], ['the ETA Lounge', ETA.x, ETA.z + 3.9], ['the races', -652, -19733], ['the food court', -700, -19755], ['MRKT', -687, -19689]] }],
  rooms: [{ ...HALL, name: 'hall' }, { ...CASINO, name: 'casino' }, { ...FOOD, name: 'food court' }, { ...MRKT, name: 'MRKT' }],
  inHouse: [[P.main, P.walls.main], [P.low, P.walls.low]],
  ways: [
    [HALL.x1 - 1, CASINO.x0 + 1, TO_CASINO.z - TO_CASINO.half, TO_CASINO.z + TO_CASINO.half], [TO_FOOD.x - TO_FOOD.half, TO_FOOD.x + TO_FOOD.half, FOOD.z1 - 1, CASINO.z0 + 1],
    [TO_MRKT.x - TO_MRKT.half, TO_MRKT.x + TO_MRKT.half, CASINO.z1 - 1, MRKT.z0 + 1], [DOOR.x - 3, HALL.x0 + 1, PASSAGE.z0 - 0.5, PASSAGE.z1 + 0.5],
  ],
  catalogs: ['aliante-lime', 'aliante-eta', 'aliante-mrkt', 'aliante-render', 'aliante-capri', 'aliante-rockets', 'aliante-rubios', 'aliante-coffee', 'aliante-shop'],
  games: ['slots', 'blackjack', 'roulette', 'craps'],
  seats: 70,
  floor: 3600,
});
const solidAt = (x, z, r = 0.9) => hero.colliders.find((c) => c.minY < 4.4 && c.topY > 0.3 && x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r);
const inTower = (a, e) => { const { at, out } = P.tower; return [at.x - e * out[0] + a * out[1], at.z - e * out[1] - a * out[0]]; };
const topAt = (x, z) => Math.max(0, ...hero.colliders.filter((c) => c.minX <= x && c.maxX >= x && c.minZ <= z && c.maxZ >= z).map((c) => c.topY));

test('6 the hotel is 127 feet high with eight floors of rooms over its foot, and stands beside the casino, not on it', () => {
  const T = P.tower;
  assert.ok(Math.abs(T.top / 0.3048 - 127) < 1, `${T.top}`);
  assert.equal(T.rows, 8);
  assert.ok(T.glass + T.rows * T.pitch <= T.edge && T.pitch >= 2.8, `${T.glass + T.rows * T.pitch}`);
  for (const s of [T.north, T.south]) for (const a of [s.a0 + 6, (s.a0 + s.a1) / 2, s.a1 - 6]) { const [x, z] = inTower(a, (s.e0 + s.e1) / 2); assert.ok(topAt(x, z) > T.edge, `at ${a}: ${topAt(x, z)}`); }
  for (const r of [HALL, CASINO, FOOD, MRKT]) for (const [x, z] of [[r.x0, r.z0], [r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1]]) assert.ok(topAt(x, z) < 20, `a room under the hotel at ${x}, ${z}: ${topAt(x, z)}`);
  assert.equal(there.name, 'c-1_-7');
});

test('6b a wall all the way round the casino and the cinema', () => {
  for (const [ring, ground] of [[P.main, 9], [P.cinema, 9]]) assert.deepEqual(gaps(there.built, hero, ring, { deep: ground }), []);
});

test('7 he can run all the way round both bars and between the tables under the timber', () => {
  const now = reach(open, DOOR.x + DOOR.out[0] * 4, DOOR.z + DOOR.out[1] * 4, box);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; assert.ok([5, 5.4, 5.8, 6.2].some((r) => now.from(LIME.x + Math.cos(a) * r, LIME.z + Math.sin(a) * r) < 0.4), `the Lime at ${i * 15} degrees`); }
  for (const [u, v] of [[0, 3.9], [0, -3.9], [-8.2, 0], [8.2, 0]]) assert.ok(now.from(ETA.x + u, ETA.z + v) < 0.5, `the ETA Lounge at ${u}, ${v}`);
  for (const u of [-8.6, 0, 8.6]) for (const v of [-7.4, 7.4]) assert.ok(now.from(PIT.x + u, PIT.z + v) < 0.6, `the tables at ${u}, ${v}`);
  assert.equal(room.gamblingSpots.filter((s) => s.gameType !== 'slots').length, 8);
  // (and all the way across: from the hall to the races, north to the food court, south to MRKT)
  for (let x = -724; x < -672; x += 2) assert.ok(now.from(x, -19703) < 0.3, `the walk at ${x}`);
});

test('8 the pool is open to him, its bar and its chairs', () => {
  const now = reach(hero.colliders, DOOR.x + DOOR.out[0] * 4, DOOR.z + DOOR.out[1] * 4, box);
  const bar = hero.shopSpots.find((s) => s.catalog === 'aliante-pool');
  assert.ok(bar && there.built.game.CATALOGS['aliante-pool'].items.length > 2);
  assert.ok(now.from(bar.position.x, bar.position.z) < 0.6, `the bar at ${bar.position.x.toFixed(1)}, ${bar.position.z.toFixed(1)}`);
  assert.ok(hero.seats.length > 30, `${hero.seats.length} seats out of doors`);
  const far = hero.seats.filter((s) => now.from(s.x, s.z) > 1.4).map((s) => `${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
  assert.deepEqual(far, []);
});

test('9 the signs leave the mapped streets free, and nothing solid stands on the private drives', () => {
  for (const s of P.signs) assert.ok(!street(s.x, s.z, 3));
  const bad = [];
  for (const d of P.drives) for (let i = 1; i < d.line.length; i++) for (let t = 0; t <= 1; t += 0.1) {
    const [x, z] = [0, 1].map((k) => d.line[i - 1][k] + (d.line[i][k] - d.line[i - 1][k]) * t);
    const c = solidAt(x, z, 1.4);
    if (c) bad.push(`${x.toFixed(1)}, ${z.toFixed(1)}: ${[c.minX, c.maxX, c.minZ, c.maxZ, c.minY, c.topY].map((q) => q.toFixed(1))}`);
  }
  assert.deepEqual(bad, []);
});

test('10 out of doors is out of doors, and every room says that it is one', () => {
  const { INDOOR_ZONE } = there.built.game;
  assert.ok(!INDOOR_ZONE.test(P.zone), P.zone);
  for (const z of room.zones) assert.ok(INDOOR_ZONE.test(z.name), z.name);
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
    console.log(`# ${what}: ${n} vertices`);
    assert.ok(n > least, `${what}: ${n} points looked at`);
    assert.ok(n < (what === 'outside' ? 240000 : 260000), `${what}: ${n} points are too many`);
  }
});
