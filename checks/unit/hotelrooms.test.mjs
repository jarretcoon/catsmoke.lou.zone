// The hotel rooms (src/gameplay/hotelRooms.ts): each inside its real tower with its window just outside the tower's wall, high over everything beside it, none in another,
// and the keys to them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { INSIDES } from '../../src/gameplay/insides.ts';
import * as H from '../../src/gameplay/hotelRooms.ts';
import { TOWER as BELLAGIO, TOWER_ROOF } from '../../src/districts/heroBellagioPlan.ts';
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

test('HR1 each room is in its tower: the door end inside, the window end just out of the wall, the roof well over it', () => {
  for (const r of H.HOTEL_ROOMS) {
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
  const all = H.HOTEL_ROOMS.map((r) => [r.id, H.spaceOf(r)]);
  const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0 && a.y0 < b.y1 && a.y1 > b.y0;
  for (const [i, [id, s]] of all.entries()) {
    for (const [other, t] of all.slice(i + 1)) assert.ok(!hit(s, t), `${id} and ${other}`);
    for (const row of INSIDES) assert.ok(!row.rooms.some((t) => hit(s, t)), `${id} and ${row.id}`);
  }
  for (const r of H.HOTEL_ROOMS) assert.equal(H.roomHolding(H.inRoom(r, 0, 3)[0], r.floor, H.inRoom(r, 0, 3)[1])?.id, r.id);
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

const built = await solidsOf(['hotelRooms', 'insideParis', 'insideFlamingo', 'insideCosmo'], '?district=strip&map=real', []);
const HERE = { 'room-paris': ['inside-paris', [30, 284]], 'room-flamingo': ['inside-flamingo', [11, -102]], 'room-cosmo': ['inside-cosmo', [-67.5, 570]] };

test('HR5 in the room he can walk from the door to the glass, to the bed, into the bathroom and out on the terrace, and nowhere else', () => {
  for (const r of H.HOTEL_ROOMS) {
    const b = built.builders.get(r.id), s = H.spaceOf(r);
    const level = b.colliders.filter((c) => c.topY > r.floor + 0.3 && c.minY < r.floor + 0.8).map((c) => ({ ...c, minY: c.minY - r.floor, topY: c.topY - r.floor }));
    const start = H.inRoom(r, -(r.w / 2 - 0.75), r.d - 1.5);
    const now = reach(level, ...start, [s.x0 - 2, s.x1 + 2, s.z0 - 2, s.z1 + 2]);
    assert.ok(now.from(...H.inRoom(r, 0.3, 0.5)) < 0.4, `${r.id}: to the window`);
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
