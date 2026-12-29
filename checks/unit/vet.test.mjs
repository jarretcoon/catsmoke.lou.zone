// Lou's nine lives (src/realMap/vet.ts, src/vetCare.ts) and the Paradise Pet Hospital he wakes up in (src/metro/places/petHospital.ts, src/districts/petHospitalRoom.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import { INSIDES, PET_HOSPITAL } from '../../src/gameplay/insides.ts';
import { DOORS } from '../../src/realMap/doors.ts';
import { splitSolid } from '../../src/gameplay/carve.ts';
import { CONE_S, DOWN_S, Vet, billFor, livesLeft } from '../../src/realMap/vet.ts';
import { BED, DESK, DOOR, HALL, HOUSE, VET_AT, VET_ID, WALK, inVet } from '../../src/realMap/vetFacts.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { reach } from './lib/reach.mjs';
import { valleyPlace } from './lib/valley-place.mjs';

const HOME = { x: VET_AT[0], z: VET_AT[1] };
const AWAY = { x: 0, z: 0 };

test('N1 small hurts add up and heal, one too many and it goes dark once', () => {
  const v = new Vet();
  assert.equal(v.hit(0.4), false);
  assert.equal(v.hit(0.4), false);
  for (let i = 0; i < 400; i++) assert.equal(v.update(0.5, AWAY), null);
  assert.equal(v.hurt, 0, 'healed in three minutes');
  v.hit(0.6);
  assert.equal(v.hit(0.6), true);
  assert.equal(v.hit(1), false, 'he cannot be knocked out twice');
  let dark = 0;
  for (let t = 0; t < DOWN_S + 1; t += 0.1) if (v.update(0.1, AWAY) === 'dark') { dark++; v.take(1); }
  assert.equal(dark, 1);
  assert.equal(v.phase, 'taken');
});

test('N2 the bill grows and is paid once, the cone comes off, and leaving without paying is noticed', () => {
  const v = new Vet();
  v.hit(1);
  v.update(DOWN_S + 1, AWAY);
  v.take(1);
  v.wake();
  assert.deepEqual([v.phase, v.hurt, v.cone, v.bill], ['in', 0, CONE_S, billFor(1)]);
  assert.equal(v.pay(billFor(1) - 1), false);
  assert.equal(v.pay(5000), billFor(1));
  assert.equal(v.pay(5000), null);
  let off = 0;
  for (let i = 0; i < CONE_S + 5; i++) if (v.update(1, HOME) === 'coneOff') off++;
  assert.equal(off, 1);
  assert.equal(v.update(0.1, { x: HOME.x + 60, z: HOME.z }), null, 'he paid');
  v.hit(1);
  v.update(DOWN_S + 1, AWAY);
  v.take(2);
  v.wake();
  assert.equal(v.update(0.1, HOME), null);
  assert.equal(v.update(0.1, { x: HOME.x + 60, z: HOME.z }), 'left');
  assert.ok(v.bill > 0 && billFor(40) <= 900);
  assert.match(livesLeft(1), /^8 /);
  for (const n of [1, 8, 9, 10, 23]) assert.ok(livesLeft(n).length > 10);
});

const { game } = await solidsOf([], '?map=real', ['vetCare.ts', 'realMap/vet.ts']);
test('N3 the whole way: hit by a car, dark, the bed, the cone, the bill at the desk, the credit score', () => {
  const S = { stats: { lives: 0, vetOwed: 0 } };
  let purse = 1000;
  let room = 'loaded';
  const log = [];
  const note = (n) => (...a) => log.push([n, ...a]);
  const care = new game.VetCare({ state: () => S, purse: () => purse, setPurse: (n) => (purse = n), mark: note('mark'), toast: note('toast'), skip: note('skip'), room: () => room, fetch: note('fetch'), put: note('put'), lieDown: note('lie'), cone: note('cone'), clearWanted: note('clear'), cash() {}, changed() {} });
  const said = (n) => log.filter(([k]) => k === n);
  care.hurt(0.5, 'up', 'out');
  assert.equal(said('toast')[0][1], 'up');
  assert.match(care.treated(), /All nine still there/);
  care.hurt(0.6, 'up', 'out');
  assert.equal(care.down, false, 'the medic had seen to the first one');
  care.hurt(0.6, 'up', 'out');
  assert.ok(care.down && said('toast')[2][1] === 'out' && care.status === 'Out cold');
  for (let t = 0; t < DOWN_S + 0.5; t += 0.1) care.step(0.1, AWAY);
  assert.deepEqual([S.stats.lives, S.stats.vetOwed, care.taken, said('skip').length], [1, billFor(1), true, 1]);
  assert.ok(care.outside(), 'a game saved in the dark goes on before the hospital');
  const to = said('skip')[0][1];
  assert.deepEqual([to.room, to.x, to.z], [VET_ID, ...inVet(BED.x, BED.z)]);
  care.skip.land(to);
  assert.equal(said('lie').length, 1);
  for (let t = 0; t < 3; t += 0.1) care.step(0.1, HOME);
  assert.deepEqual(said('cone'), [['cone', true]]);
  assert.match(said('toast').at(-1)[1], /8 of his nine lives left.*\$205/);
  assert.equal(care.tips, 1.5);
  assert.match(game.frontDesk.say(), /^Paid \$205/);
  assert.deepEqual([purse, S.stats.vetOwed], [795, 0]);
  // the room does not come: before the door; and this time he runs from the bill
  room = 'failed';
  care.hurt(1, 'up', 'out');
  for (let t = 0; t < DOWN_S + 0.5; t += 0.1) care.step(0.1, HOME);
  assert.equal(care.gone(), true);
  care.skip.land(to);
  assert.deepEqual(said('put').at(-1).slice(1, 3), [...inVet(WALK.x, WALK.z)]);
  care.step(0.1, AWAY);
  assert.deepEqual([said('mark').length, S.stats.vetOwed], [1, billFor(2)]);
});

const there = await valleyPlace({ place: 'petHospital', room: ['insidePetHospital', VET_ID], x: HOUSE.x, z: HOUSE.z });
const { hero, room, road } = there;
const box = [2820, 2900, -60, 20];
const open = [...hero.colliders.flatMap((c) => splitSolid(c, PET_HOSPITAL.rooms)?.out ?? [c]), ...room.colliders];
const spot = (label) => room.shopSpots.find((s) => s.label === label);

test('N4 it stands on its own outline by Flamingo Road, and in no lane', () => {
  assert.ok(there.claims.has('way/615298643'));
  const real = there.mapped('way/615298643');
  const [c, s] = [Math.cos(HOUSE.yaw), Math.sin(HOUSE.yaw)];
  for (const [u, v] of [[-HOUSE.half, -HOUSE.deep], [HOUSE.half, -HOUSE.deep], [HOUSE.half, HOUSE.deep], [-HOUSE.half, HOUSE.deep]]) {
    const near = Math.min(...[[c, s], [c, -s]].map(([a, b]) => Math.min(...real.map(([x, z]) => Math.hypot(HOUSE.x + u * a + v * b - x, HOUSE.z - u * b + v * a - z)))));
    assert.ok(near < 1.2, `corner ${u}, ${v}: ${near.toFixed(2)} m from the map's`);
  }
  for (const q of hero.colliders) if (q.minY < 2.5 && q.topY > 0.2) assert.ok(!road.paved((q.minX + q.maxX) / 2, (q.minZ + q.maxZ) / 2, 0.1), `in the street: ${q.minX.toFixed(1)}, ${q.minZ.toFixed(1)}`);
});

test('N5 its door: marked on the phone, shut until the rooms are there, and then he can walk to all of it', () => {
  assert.ok(INSIDES.includes(PET_HOSPITAL));
  const [dx, dz] = inVet(DOOR.x, DOOR.front);
  const mark = DOORS.find((d) => d.inside === VET_ID);
  assert.ok(Math.hypot(mark.x - dx, mark.z - dz) < 0.5);
  const [sx, sz] = inVet(WALK.x, WALK.z);
  assert.ok(!road.paved(sx, sz, 0.3), 'he is let out in the street');
  assert.ok(reach(hero.colliders, sx, sz, box).from(...inVet(0, 8)) > 1, 'open before it is there');
  const now = reach(open, sx, sz, box);
  assert.ok(now.from(...inVet(BED.x - 1, BED.z + 0.6)) < 0.5, 'his bed');
  for (const s of room.shopSpots) assert.ok(now.from(s.position.x, s.position.z) < Math.min(1, s.radius), s.label);
  for (const s of room.seats) assert.ok(now.from(s.x, s.z) < 1.2, `a ${s.kind} at ${s.x}, ${s.z}`);
  const half = [HALL.x1 + 0.3, HALL.z1 + 1.6];
  for (const [x, z] of now.cells) if (z < VET_AT[1] + HALL.z1 && Math.abs(x - VET_AT[0]) < 8.6 && z > VET_AT[1] - 13) assert.ok(Math.abs(x - VET_AT[0]) < half[0] && z > VET_AT[1] + HALL.z0 - 0.1, `he walks in the wall at ${x}, ${z}`);
});

test('N6 what is offered there works: the desk, the shelf, the scale, the parrot', () => {
  const [x, z] = inVet(DESK.x, DESK.z);
  const desk = spot('Front desk');
  assert.ok(Math.hypot(desk.position.x - x, desk.position.z - z) < 0.1);
  for (const s of room.shopSpots) if (s.kind === 'talk') assert.ok(typeof s.say() === 'string', s.label);
  assert.ok(room.shopSpots.some((s) => s.catalog === 'pet-hospital-shelf'));
  for (const l of ['The scale', 'The parrot', 'X-ray', 'The vet', 'The other patients']) assert.ok(spot(l).say().length > 12, l);
});
