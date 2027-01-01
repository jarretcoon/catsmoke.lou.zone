// The house Lou can buy in Paradise Palms (src/metro/places/louHouse.ts, src/world/louHouseRooms.ts): on its own lot, shut to him till it is his, and then every room, the pool and
// both places under the carport are his to walk to.
import assert from 'node:assert/strict';
import test from 'node:test';
import { newBank } from '../../src/bank.ts';
import { HOMES, homeOf, homePins, homeWay, homesAt } from '../../src/homes.ts';
import { ALL_ROOMS } from '../../src/hotelRooms.ts';
import { HOUSE as H, roofAt } from '../../src/metro/places/louHousePlan.ts';
import { reach } from './lib/reach.mjs';
import { valleyPlace } from './lib/valley-place.mjs';

const O = H.origin;
const there = await valleyPlace({ place: 'louHouse', room: ['insideLouHouse', 'inside-lou-house'], x: O.x, z: O.z, more: ['homes.ts', 'moneyUi.ts'] });
const { hero, room, road, built } = there;
const at = (u, v) => [O.x + u, O.z + v];
const box = [H.lot[0] - 4, H.lot[1] + 4, H.lot[2] - 4, H.lot[3] + 6];
const keys = built.game.doorKeys; // (the copy the doors ask)

test('LH1 it stands on its lot, off the street, and is a home for sale without an elevator', () => {
  for (const c of hero.colliders) assert.ok(c.minX > H.lot[0] - 0.3 && c.maxX < H.lot[1] + 0.3 && c.minZ > H.lot[2] - 0.3 && c.maxZ < H.lot[3] + 0.3, JSON.stringify(c));
  for (const [x, z] of [at(3.5, 8), at(-7.6, 8.2), at(-10.6, 6.9)]) assert.ok(!road.paved(x, z, 0.1), `${x}, ${z}`);
  const sign = hero.shopSpots.find((s) => s.label === 'Paradise Palms Open House');
  assert.deepEqual(homesAt(sign.label).map((h) => h.id), ['home-paradise-palms']);
  assert.ok(homeOf('home-paradise-palms').walkIn && !ALL_ROOMS.some((r) => r.id === 'home-paradise-palms'));
});

const PLACES = { kitchen: [-0.3, -2.0], table: [1.6, -5.5], fire: [0.9, -9.6], 'the bedroom': [-6.9, -8.9], 'the bath': [-4.2, -8], "the cat's room": [-7.6, -2.3], hall: [-8.5, -5.5] };
const walk = () => reach([...hero.colliders, ...room.colliders], ...at(-4.3, 3), box);

test('LH2 shut till it is his: from the street he gets into none of its rooms', () => {
  hero.updaters.forEach((u) => u(0.016));
  const now = walk();
  for (const [name, p] of Object.entries(PLACES)) assert.ok(now.from(...at(...p)) > 0.9, `${name}: he is in`);
});

test('LH3 and open when it is: every room, the bed, the fridge, the chairs, the garden and the carport', () => {
  keys.has = () => true;
  hero.updaters.forEach((u) => u(0.016));
  const now = walk();
  for (const [name, p] of Object.entries(PLACES)) assert.ok(now.from(...at(...p)) < 0.5, `${name}: ${now.from(...at(...p)).toFixed(1)} m off`);
  for (const s of [...room.shopSpots, ...hero.shopSpots]) if (s.label !== 'Front door') assert.ok(now.from(s.position.x, s.position.z) < s.radius, s.label);
  for (const s of [...room.seats, ...hero.seats]) assert.ok(now.from(s.x, s.z) < s.reach, `a ${s.kind} at ${(s.x - O.x).toFixed(1)}, ${(s.z - O.z).toFixed(1)}`);
  for (const [u, v] of H.bays) assert.ok(now.from(...at(u, v)) < 0.4, 'under the carport');
  assert.ok(now.from(...at(-2, -16)) < 0.4, 'the lawn');
  keys.has = () => false;
});

test('LH4 he can stand upright in it: nothing of the roof hangs lower than the tops of the walls', () => {
  assert.ok(roofAt(H.u0) - H.roof > H.wall + 0.2 && roofAt(H.u1) - H.roof > H.wall + 0.2);
  assert.equal(hero.waterZones.length > 1, true);
});

test('LH5 his phone shows the way: a key where one is for sale, a house where he lives', () => {
  const pin = (own) => homePins(own).find((p) => p.x === O.x && p.z === O.z).glyph;
  assert.deepEqual([pin([]), pin(['home-paradise-palms'])], ['🔑', '🏠']);
  assert.equal(homeWay(0, 0, []).startsWith('Paradise Palms'), false, 'the towers on the Strip are nearer');
  assert.equal(homeWay(O.x, O.z + 1609.34, []), 'Paradise Palms, 1.0 miles north');
  assert.equal(homeWay(O.x - 1609.34, O.z, [], 'home-paradise-palms'), '1.0 miles east');
  assert.equal(homeWay(0, 0, homePins([]).map((_, i) => HOMES[i].id)), '');
});

test('LH6 his wallet lists what he owns, with a bank account or without one', () => {
  const el = { scrollTop: 0, innerHTML: '', querySelector: () => null };
  const wallet = (open, tickets = []) => {
    built.game.mountMoney(el, 'wallet', 'Wallet', {
      bank: () => ({ ...newBank(), open }), cash: () => 50, cars: () => [{ id: 'car3', model: 'sedan', color: 0xb01020, at: null, damage: 0, miles: 2 }], homes: () => ['home-paradise-palms'],
      roomKeys: () => [], tickets: () => tickets, markers: () => [], way: () => 'U.S. Bank, 0.2 miles north', homeWay: (id) => (id ? '2.3 miles east' : 'Veer Towers, 0.4 miles south'),
    });
    return el.innerHTML;
  };
  for (const open of [false, true]) {
    const page = wallet(open);
    for (const part of ['data-act="bring:car3"', 'The house on Ottawa Drive', '2.3 miles east', 'Veer Towers, 0.4 miles south']) assert.ok(page.includes(part), `${open ? 'with' : 'without'} an account: no ${part}`);
    assert.ok(!page.includes('Parking tickets'), 'no tickets, no card for them');
    const fined = wallet(open, [{ car: 'car3', why: 'hydrant', owed: 150, left: 100, boot: false }]);
    for (const part of ['Parking tickets', '$150', 'by a hydrant', 'fine:car3']) assert.ok(fined.includes(part), `${open ? 'with' : 'without'} an account: no ${part}`);
  }
});
