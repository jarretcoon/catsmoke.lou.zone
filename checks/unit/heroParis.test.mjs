// Paris Las Vegas at true size (src/districts/heroParis.district.ts): the mapped and published numbers agree with each other. Pure data, no canvas.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ARC, BALLOON, EIFFEL, HOTEL, HOTEL_HEIGHT, PARIS_OSM_IDS, PODIUM, PROFILE, WING_ENDS } from '../../src/districts/heroParisPlan.ts';

const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
};

test('the published sizes: a half-size Eiffel Tower of 165 m, a 112 m hotel, a two-thirds Arc and a 46 m balloon 23 m across', () => {
  assert.equal(EIFFEL.height, 165);
  assert.equal(HOTEL_HEIGHT, 112);
  assert.ok(Math.abs(ARC.height - 50 * (2 / 3)) < 1);
  assert.ok(Math.abs(ARC.z1 - ARC.z0 - 45 * (2 / 3)) < 1);
  assert.equal(BALLOON.height, 46);
  assert.equal(BALLOON.radius * 2, 23);
});

test('the tower narrows all the way up and stays under its tip', () => {
  for (let i = 1; i < PROFILE.length; i++) {
    assert.ok(PROFILE[i][0] > PROFILE[i - 1][0]);
    assert.ok(PROFILE[i][1] < PROFILE[i - 1][1]);
  }
  assert.ok(PROFILE[PROFILE.length - 1][0] < EIFFEL.height);
});

test('the wing ends are on the hotel and the free-standing pieces do not stand inside the casino', () => {
  for (const e of WING_ENDS) {
    const near = Math.min(...HOTEL.map(([x, z]) => Math.hypot(x - e.x, z - e.z)));
    assert.ok(near < 12, `${e.x},${e.z} is ${near} m from the outline`);
  }
  assert.ok(!inside(PODIUM, (ARC.x0 + ARC.x1) / 2, (ARC.z0 + ARC.z1) / 2));
  assert.ok(!inside(PODIUM, BALLOON.x, BALLOON.z));
});

test('every OSM id is listed once', () => {
  assert.equal(new Set(PARIS_OSM_IDS).size, PARIS_OSM_IDS.length);
});
