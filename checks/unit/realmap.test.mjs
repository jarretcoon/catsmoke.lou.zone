// `?map=real` (src/realMap/places.ts): the flag, the named places and the frame they are written in.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { INSIDES } from '../../src/gameplay/insides.ts';
import { isRealMap, mapSwitch, nearestPlace, placeFor, REAL_PLACES } from '../../src/realMap/places.ts';
import { MILE_M, SIGN_X, SIGN_Z } from '../../src/realScale.ts';

test('only ?map=real turns the true-size map on', () => {
  assert.equal(isRealMap('?map=real'), true);
  assert.equal(isRealMap('?map=real&at=luxor'), true);
  for (const s of ['', '?map=old', '?at=sign', '?mapreal', '?map=REAL ']) assert.equal(isRealMap(s), false, s);
});

test('the title screen links each map to the other, and never sends a phone to the real one', () => {
  assert.equal(mapSwitch('', false).href, '/?map=real');
  assert.equal(mapSwitch('?quality=low', false).href, '/?quality=low&map=real');
  assert.equal(mapSwitch('?map=real&at=luxor', false).href, '/');
  assert.equal(mapSwitch('?map=real&quality=low', false).href, '/?quality=low');
  assert.equal(mapSwitch('', true), null);
  assert.equal(mapSwitch('?map=real', true).href, '/', 'a phone already there can leave');
  for (const s of ['', '?map=real&at=luxor']) assert.equal(isRealMap(mapSwitch(s, false).href.slice(1)), !isRealMap(s));
});

test('the title note says what the real-size map has and has not, in a line', () => {
  const { note } = mapSwitch('?map=real', false);
  assert.ok(note.length <= 130 && !/[\u2013\u2014]/.test(note), note);
  assert.match(note, /No missions, rides or bus yet/);
  assert.deepEqual(INSIDES.map((i) => i.id), ['inside-bellagio', 'inside-abc-miracle-mile', 'inside-mms-world', 'inside-abc-showcase', 'inside-peppermill'], 'more insides than the note names: change the note (src/realMap/places.ts) and this list');
  assert.match(note, /go into Bellagio, M&M'S World, the Peppermill and two ABC Stores/);
});

test('every place &at= promises is there, in order, with a car a few metres from him', () => {
  assert.deepEqual(REAL_PLACES.map((p) => p.id), [
    'sign', 'mandalay', 'luxor', 'excalibur', 'tropicana', 'nyny', 'mgm', 'parkmgm', 'showcase', 'cosmopolitan', 'paris', 'bellagio', 'caesars', 'flamingo', 'linq',
    'harrahs', 'guitar', 'sphere', 'venetian', 'treasureisland', 'wynn', 'fashionshow', 'encore', 'resortsworld', 'townsquare',
  ]);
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

test('no start car, and not Lou, stands in a road: a parked car in a lane stops whoever drives there', () => {
  const roads = ['south', 'strip'].flatMap((area) => {
    const dir = new URL(`../../data/osm/chunks/${area}/`, import.meta.url);
    return readdirSync(dir)
      .filter((f) => /^e[+-]/.test(f))
      .flatMap((f) => JSON.parse(readFileSync(new URL(f, dir))).ways)
      .filter((w) => w.k === 'road');
  });
  /** Metres to the nearest carriageway edge, a lane taken as 3.6 m. */
  const clear = (x, z) => {
    let best = Infinity;
    for (const w of roads) {
      const half = 1.8 * (Number(w.tags.lanes) || (w.cls === 'service' ? 1 : 2));
      for (let i = 1; i < w.pts.length; i++) {
        const [[x0, z0], [x1, z1]] = [w.pts[i - 1], w.pts[i]];
        const [dx, dz] = [x1 - x0, z1 - z0];
        const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1)));
        best = Math.min(best, Math.hypot(x - x0 - dx * t, z - z0 - dz * t) - half);
      }
    }
    return best;
  };
  for (const p of REAL_PLACES) {
    assert.ok(clear(...p.lou) > 1, `${p.id}: Lou is in or beside a road`);
    // the car lies north-south, about 5 m long and 2.2 m wide
    for (const d of [-2.5, 0, 2.5]) assert.ok(clear(p.car[0], p.car[1] + d) > 1.1, `${p.id}: the car reaches into a road`);
  }
});

test('the map drawing covers every starting place and is drawn from built ground', () => {
  const map = JSON.parse(readFileSync(new URL('../../public/realmap.json', import.meta.url), 'utf8'));
  const [minX, minZ, maxX, maxZ] = map.box;
  for (const p of REAL_PLACES) assert.ok(p.lou[0] > minX && p.lou[0] < maxX && p.lou[1] > minZ && p.lou[1] < maxZ, `${p.id} is off the map`);
  assert.ok(map.roads.length > 1000 && map.buildings.length > 500, 'the drawing is all but empty');
  // the districts build nothing north of z -3300 or south of z 5760: nor does the map draw a building there
  for (const ring of map.buildings) assert.ok(ring[1] > -3600 && ring[1] < 6000, `a building at z ${ring[1]}`);
});
