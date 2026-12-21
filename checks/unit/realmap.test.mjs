// `?map=real` (src/realMap/places.ts): the flag, the named places and the frame they are written in.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isRealMap, nearestPlace, placeFor, REAL_PLACES } from '../../src/realMap/places.ts';
import { MILE_M, SIGN_X, SIGN_Z } from '../../src/realScale.ts';

test('only ?map=real turns the true-size map on', () => {
  assert.equal(isRealMap('?map=real'), true);
  assert.equal(isRealMap('?map=real&at=luxor'), true);
  for (const s of ['', '?map=old', '?at=sign', '?mapreal', '?map=REAL ']) assert.equal(isRealMap(s), false, s);
});

test('every place &at= promises is there, in order, with a car a few metres from him', () => {
  assert.deepEqual(REAL_PLACES.map((p) => p.id), ['sign', 'mandalay', 'luxor', 'excalibur', 'tropicana', 'nyny', 'mgm', 'parkmgm', 'townsquare']);
  for (const p of REAL_PLACES) {
    const d = Math.hypot(p.car[0] - p.lou[0], p.car[1] - p.lou[1]);
    assert.ok(d > 4 && d < 20, `${p.id}: car ${d.toFixed(1)} m from Lou`);
  }
});

test('the start is the named place in any case, the Welcome sign otherwise', () => {
  assert.equal(placeFor('?map=real&at=Luxor').id, 'luxor');
  assert.equal(placeFor('?map=real').id, 'sign');
  assert.equal(placeFor('?map=real&at=nowhere').id, 'sign');
  const [x, z] = placeFor('?map=real').lou;
  assert.ok(Math.hypot(x - SIGN_X, z - SIGN_Z) < 30, 'the sign place is at the sign');
});

test('the places run north from the sign in their real order, and Town Square is south of it', () => {
  const z = Object.fromEntries(REAL_PLACES.map((p) => [p.id, p.lou[1]]));
  assert.ok(z.townsquare > z.sign && z.sign > z.mandalay && z.mandalay > z.luxor && z.luxor > z.tropicana && z.tropicana > z.parkmgm);
  assert.ok((z.sign - z.parkmgm) / MILE_M > 1.2 && (z.sign - z.parkmgm) / MILE_M < 1.7, 'the sign to Park MGM is about a mile and a half');
});

test('the stuck button takes him to the place nearest him', () => {
  assert.equal(nearestPlace(-9, 1500).id, 'tropicana');
  assert.equal(nearestPlace(-350, 6000).id, 'townsquare');
});
