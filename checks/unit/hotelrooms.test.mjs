// The hotel rooms (src/gameplay/hotelRooms.ts): each inside its real tower with its window just outside the tower's wall, high over everything beside it, none in another,
// and the keys to them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { INSIDES } from '../../src/gameplay/insides.ts';
import * as H from '../../src/hotelRooms.ts';
import { Stay } from '../../src/stay.ts';
import { TOWER as BELLAGIO, TOWER_ROOF } from '../../src/districts/heroBellagioPlan.ts';
import { newBank, openAccount } from '../../src/bank.ts';
import { buyHome, HOMES, homesAt, homeWorth, mortgage, readHomes, sellHome } from '../../src/homes.ts';
import { JOCKEY } from '../../src/districts/midTowersPlan.ts';
import { PLATINUM } from '../../src/districts/kovalHotelsPlan.ts';
import { NEWPORT, OGDEN } from '../../src/districts/downtownTowersPlan.ts';
import { VEER, WALDORF } from '../../src/districts/cityTowersPlan.ts';
import { createOpenings } from '../../src/gameplay/openings.ts';
import { solidsOf } from './lib/districts-headless.mjs';
import { reach } from './lib/reach.mjs';
import { HOTEL as PARIS, HOTEL_HEIGHT } from '../../src/districts/heroParisPlan.ts';

const areas = ['south', 'strip'].map((d) => `data/osm/areas/${d}`).filter((d) => fs.existsSync(d)).flatMap((d) => fs.readdirSync(d).filter((f) => f.endsWith('.json')).flatMap((f) => JSON.parse(fs.readFileSync(`${d}/${f}`, 'utf8')).areas ?? []));
const ring = (id) => areas.find((a) => a.id === id).polys[0].o;
const TOWERS = { 'room-linq': [ring('way/115773426'), 66], 'room-flamingo': [ring('way/115766962'), 83], 'room-paris': [PARIS, HOTEL_HEIGHT - 9], 'room-mandalay': [ring('way/27858550'), 146], 'room-bellagio': [BELLAGIO, TOWER_ROOF], 'room-cosmo': [ring('way/134795273'), 184] };
const inside = (r, x, z) => {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit;
  return hit;
};

const LEAN = Math.tan((4.6 * Math.PI) / 180);
Object.assign(TOWERS, {
  'home-jockey': [JOCKEY.houses[1], JOCKEY.foot + JOCKEY.floor * JOCKEY.floors],
  'home-platinum': [[[887, 95.1], [898, 95], [898.9, 164.9], [872.9, 165.3], [872.1, 118.9], [854.8, 118.6], [854.3, 85.8], [867.9, 85.6], [886.8, 77.3]], PLATINUM.flats.top],
  'home-ogden': [OGDEN.ring, OGDEN.flats.top],
  'home-newport': [NEWPORT.ring, NEWPORT.flats.top],
  // (it leans: where its walls are at that height)
  'home-veer': [VEER.east.ring.map(([x, z]) => [x - LEAN * 105.5, z]), VEER.top],
  'home-waldorf': [WALDORF.ring, WALDORF.top],
});

test('HR1 each room is in its tower: the door end inside, the window end just out of the wall, the roof well over it', () => {
  for (const r of H.ALL_ROOMS) {
    const [out, top] = TOWERS[r.id];
    for (const s of [-1, 0, 1]) {
      const u = (s * r.w) / 2;
      assert.ok(inside(out, ...H.inRoom(r, u, r.d)), `${r.id}: its back wall is out of the tower at ${u}`);
      assert.ok(!inside(out, ...H.inRoom(r, u, 0)), `${r.id}: the tower's wall is before its window at ${u}`);
      let deep = 0;
      while (!inside(out, ...H.inRoom(r, u, deep)) && deep < 20) deep += 0.1;
      assert.ok(deep < 6.2, `${r.id}: ${deep.toFixed(1)} m of it hang out of the tower at ${u}`);
    }
    // (0.5 m: how far its space reaches past the window)
    assert.ok(r.floor + H.ROOM_H < top - 3, `${r.id} is over the roof`);
    assert.ok(r.floor > 30);
  }
});

test('HR2 no room is in another room or over the same ground as an inside at its height', () => {
  const all = H.ALL_ROOMS.map((r) => [r.id, H.spaceOf(r)]);
  const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0 && a.y0 < b.y1 && a.y1 > b.y0;
  for (const [i, [id, s]] of all.entries()) {
    for (const [other, t] of all.slice(i + 1)) assert.ok(!hit(s, t), `${id} and ${other}`);
    for (const row of INSIDES) assert.ok(!row.rooms.some((t) => hit(s, t)), `${id} and ${row.id}`);
  }
  for (const r of H.ALL_ROOMS) assert.equal(H.roomHolding(H.inRoom(r, 0, 3)[0], r.floor, H.inRoom(r, 0, 3)[1])?.id, r.id);
  assert.equal(H.roomHolding(140, 0, 216), undefined);
});

test('HR3 a key opens its room until it runs out; more nights add to it; a save cannot make one up', () => {
  const now = 1.8e12;
  let k = H.addNights([], 'room-paris', 1, now);
  assert.ok(H.holds(k, 'room-paris', now + 23 * 3600e3) && !H.holds(k, 'room-paris', now + 25 * 3600e3) && !H.holds(k, 'room-cosmo', now));
  k = H.addNights(k, 'room-paris', 2, now + 3600e3);
  assert.equal(k.length, 1);
  assert.equal(k[0].until, now + 3 * H.NIGHT);
  assert.deepEqual(H.readKeys([{ id: 'room-paris', until: now + 5 }, { id: 'room-moon', until: now + 5 }, null, { id: 'room-cosmo', until: now - 5 }, { id: 'room-linq', until: 'x' }], now), [{ id: 'room-paris', until: now + 5 }]);
  assert.equal(H.readKeys([{ id: 'room-paris', until: 9e15 }], now)[0].until, now + 365 * H.NIGHT);
  for (const v of [null, undefined, 4, {}, 'x']) assert.deepEqual(H.readKeys(v, now), []);
});

test('HR4 every one has a way in: a desk or a machine of its own', () => {
  for (const r of H.HOTEL_ROOMS) {
    assert.ok(!!r.desk !== !!r.kiosk, r.id);
    assert.deepEqual(H.roomsAt(r.desk ?? `kiosk-${r.id}`).map((q) => q.id), [r.id]);
  }
});

const built = await solidsOf(['hotelRooms', 'insideParis', 'insideFlamingo', 'insideCosmo', 'heroMidTowers', 'heroKovalHotels', 'heroDowntownTowers', 'heroCityTowers'], '?district=strip&map=real', []);
const HERE = { 'room-paris': ['inside-paris', [30, 284]], 'room-flamingo': ['inside-flamingo', [11, -102]], 'room-cosmo': ['inside-cosmo', [-67.5, 570]] };

test('HR5 in the room he can walk from the door to the glass, to the bed, into the bathroom and out on the terrace, and nowhere else', () => {
  for (const r of H.ALL_ROOMS) {
    const b = built.builders.get(r.id), s = H.spaceOf(r);
    const level = b.colliders.filter((c) => c.topY > r.floor + 0.3 && c.minY < r.floor + 0.8).map((c) => ({ ...c, minY: c.minY - r.floor, topY: c.topY - r.floor }));
    const start = H.inRoom(r, -(r.w / 2 - 0.75), r.d - 1.5);
    const now = reach(level, ...start, [s.x0 - 2, s.x1 + 2, s.z0 - 2, s.z1 + 2]);
    assert.ok(now.from(...H.inRoom(r, HOMES.includes(r) ? 0.6 : 0.3, 0.5)) < 0.4, `${r.id}: to the window`);
    assert.ok(now.from(...H.inRoom(r, r.w / 2 - 1.0, r.d - 1.9)) < 0.5, `${r.id}: into the bathroom`);
    assert.ok(now.from(...H.inRoom(r, 0, -(r.terrace ?? 0) - 0.9)) > 0.5, `${r.id}: out into the air`);
    if (r.terrace) assert.ok(now.from(...H.inRoom(r, -r.w / 4, -1)) < 0.4, `${r.id}: on the terrace`);
    for (const spot of b.shopSpots) assert.ok(now.from(spot.position.x, spot.position.z) < spot.radius - 0.2, `${r.id}: ${spot.label}`);
    // the floor is under him all over
    const floor = b.colliders.filter((c) => Math.abs(c.topY - r.floor) < 0.02);
    for (const [u, into] of [[0, 0.3], [0, r.d - 0.3], [r.w / 2 - 0.3, 0.4], [-r.w / 2 + 0.3, r.d - 0.4]]) {
      const [x, z] = H.inRoom(r, u, into);
      assert.ok(floor.some((c) => x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ), `${r.id}: no floor at ${u}, ${into}`);
    }
  }
});

test('HR6 the check-in machines stand in the open near the hotel’s door, and he can get at them', () => {
  for (const r of H.HOTEL_ROOMS) {
    if (!r.kiosk) continue;
    const [hall, door] = HERE[r.id], k = built.builders.get(`checkin-${r.id}`), h = built.builders.get(hall), [x, z] = r.kiosk;
    const spot = k.shopSpots.find((q) => q.catalog === `kiosk-${r.id}`).position;
    assert.deepEqual(h.colliders.filter((c) => c.topY > 0.3 && c.minY < 1.8 && c.maxX > x - 0.35 && c.minX < x + 0.35 && c.maxZ > z - 0.35 && c.minZ < z + 0.35), [], `${r.id}: something stands where its machine is`);
    const now = reach([...h.colliders, ...k.colliders], ...door, [x - 25, x + 25, z - 25, z + 25]);
    assert.ok(now.from(spot.x, spot.z) < 0.4, `${r.id}: no way to it`);
    assert.ok(Math.hypot(x - door[0], z - door[1]) < 14, `${r.id}: too far in`);
  }
});

test('HM1 every home is sold at a desk that stands in its tower, or at a machine by its door that he can get at', () => {
  const spots = [...built.builders.values()].flatMap((b) => b.shopSpots ?? []);
  for (const h of HOMES.filter((q) => !q.walkIn)) { // (the house: louhouse.test.mjs)
    const spot = h.front ? spots.find((s) => s.label === h.front) : spots.find((s) => s.catalog === `kiosk-${h.id}`);
    assert.ok(spot, `${h.id}: nobody sells it`);
    assert.ok(Math.hypot(spot.position.x - h.at[0], spot.position.z - h.at[1]) < 80, `${h.id}: sold ${Math.hypot(spot.position.x - h.at[0], spot.position.z - h.at[1]).toFixed(0)} m away`);
    assert.deepEqual(homesAt(spot.label, spot.catalog).map((q) => q.id), [h.id]);
    // where he comes out he stands free, and it is by that desk
    const near = [...built.builders.values()].flatMap((b) => b.colliders ?? []).filter((c) => c.topY > 0.4 && c.minY < 0.9 && c.maxX > h.out[0] - 0.4 && c.minX < h.out[0] + 0.4 && c.maxZ > h.out[1] - 0.4 && c.minZ < h.out[1] + 0.4);
    assert.deepEqual(near, [], `${h.id}: he comes down into something`);
    assert.ok(Math.hypot(spot.position.x - h.out[0], spot.position.z - h.out[1]) < 14, `${h.id}: he comes down ${Math.hypot(spot.position.x - h.out[0], spot.position.z - h.out[1]).toFixed(0)} m from its door`);
  }
});

test('HM2 paying for one, at once and by the month; missing it, selling it', () => {
  const h = HOMES[1], b = newBank(), own = [];
  assert.equal(buyHome(b, own, h.buy - 1, h).ok, false);
  const paid = buyHome(b, own, h.buy + 40, h);
  assert.ok(paid.ok && paid.cash === 40 && own.length === 1);
  assert.equal(buyHome(b, own, h.buy * 2, h).ok, false, 'twice');
  assert.equal(sellHome(b, own, 40, h.id), 40 + homeWorth(h));
  assert.deepEqual(own, []);
  assert.equal(sellHome(b, own, 0, h.id), null);
  // by the month: a fifth down, the rest from the bank
  openAccount(b);
  b.score = 700;
  b.checking = h.buy * 0.2 + 5000;
  assert.equal(mortgage(b, own, 0, h, h.buy * 0.1, 240).ok, false, 'too little down');
  const m = mortgage(b, own, 0, h, h.buy * 0.2, 240);
  assert.ok(m.ok, m.why);
  assert.deepEqual(own, [h.id]);
  assert.equal(b.loans[0].kind, 'home');
  assert.equal(Math.round(b.loans[0].owed), Math.round(h.buy * 0.8));
  // sold again he gets what is left when the bank is paid
  assert.equal(sellHome(b, own, 0, h.id), homeWorth(h) - Math.round(h.buy * 0.8));
  assert.equal(b.loans.length, 0);
  assert.deepEqual(readHomes(['home-veer', 'home-moon', 'home-veer', 4, 'room-paris']), ['home-veer']);
  for (const v of [null, undefined, 4, {}, 'home-veer']) assert.deepEqual(readHomes(v), []);
});

test('HM3 his tree by the glass: three boards, each a step or a jump over the last', () => {
  for (const h of HOMES.filter((q) => !q.walkIn)) {
    const b = built.builders.get(h.id), [x, z] = H.inRoom(h, -(h.w / 2 - 0.85), 0.95);
    const boards = b.colliders.filter((c) => Math.abs((c.minX + c.maxX) / 2 - x) < 0.8 && Math.abs((c.minZ + c.maxZ) / 2 - z) < 0.8 && c.topY - h.floor > 0.4 && c.topY - h.floor < 1.6 && c.maxX - c.minX < 0.7).map((c) => +(c.topY - h.floor).toFixed(2)).sort();
    assert.deepEqual(boards, [0.52, 1.02, 1.48], h.id);
  }
});

test('a check-in machine in a hotel’s hall is still there when the hall is', async () => {
  const built = await solidsOf(['hotelRooms'], '?map=real');
  const inHall = H.KIOSK_ROWS.filter((r) => { const [x, z] = r.of.kiosk; return INSIDES.some((i) => i.rooms.some((s) => !s.solids && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1)); });
  assert.ok(inHall.length >= 2, `${inHall.length} stand in a hall`);
  const cuts = (list, b) => [...createOpenings(list).cut(b)].filter((s) => s?.startsWith?.('opened')).length;
  for (const row of inHall) {
    const b = built.builders.get(row.id);
    assert.equal(cuts([...INSIDES, ...H.ROOM_ROWS, ...H.KIOSK_ROWS], b), 0, `${row.id} is taken out of its own hall`);
    assert.ok(cuts([...INSIDES, ...H.ROOM_ROWS], b) > 0, `${row.id}: unlisted, it would be (or this asks nothing)`);
  }
});

test('HR7 he gets into the bed first, then it goes dark, and he sleeps while it is', async () => {
  const did = [];
  const game = {
    lie: () => did.push('lies down'),
    fade: async (then) => { did.push('dark'); await then(); did.push('light'); },
    slept: () => (did.push('sleeps'), 'He slept.'),
    toast: (m) => did.push(m),
    save: () => did.push('saved'),
  };
  const stay = new Stay(game);
  await Promise.all([stay.sleep(), stay.sleep()]); // (F twice: one night)
  assert.deepEqual(did, ['lies down', 'dark', 'sleeps', 'light', 'He slept.', 'saved']);
});
