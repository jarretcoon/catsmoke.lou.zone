// `?map=real` (src/realMap/places.ts): the flag, the named places and the frame they are written in.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { dry, layout, offRoad, stands } from '../startSpots.mjs';
import { INSIDES } from '../../src/gameplay/insides.ts';
import { cellAt, cellName } from '../../src/metro/cells.ts';
import { chooseDoor, doorHint, doorMarkers, DOORS } from '../../src/realMap/doors.ts';
import { Squares, boulevardX, mapBase, spread } from '../../src/realMap/mapDrawing.ts';
import { isRealMap, mapSwitch, nearestPlace, placeFor, REAL_PLACES } from '../../src/realMap/places.ts';
import { MILE_M, SIGN_X, SIGN_Z } from '../../src/realScale.ts';
import { PICTURE } from '../../src/realMap/valleyPicture.ts';
import { WALL_OUT } from '../../src/world/sphere/inside/plan.ts';

test('the true-size map is the game, but for ?map=old and for a phone that does not ask for it', () => {
  for (const s of ['', '?map=real', '?map=real&at=luxor', '?at=sign', '?mapold', '?map=OLD ']) assert.equal(isRealMap(s, false), true, s);
  for (const s of ['?map=old', '?map=old&quality=low']) for (const touch of [false, true]) assert.equal(isRealMap(s, touch), false, s);
  for (const s of ['', '?at=sign']) assert.equal(isRealMap(s, true), false, `a phone: ${s}`);
  assert.equal(isRealMap('?map=real', true), true);
});

test('the title screen links each map to the other, and never sends a phone to the real one', () => {
  assert.equal(mapSwitch('', false).href, '/?map=old');
  assert.equal(mapSwitch('?quality=low', false).href, '/?quality=low&map=old');
  assert.equal(mapSwitch('?at=luxor', false).href, '/?map=old');
  assert.equal(mapSwitch('?map=old&quality=low', false).href, '/?quality=low');
  assert.equal(mapSwitch('', true), null);
  assert.equal(mapSwitch('?map=real', true).href, '/', 'a phone already there can leave');
  for (const s of ['', '?map=real&at=luxor', '?map=old']) assert.equal(isRealMap(mapSwitch(s, false).href.slice(1), false), !isRealMap(s, false));
});

test('each title note is one line and says that no game is lost', () => {
  const { note } = mapSwitch('', false);
  assert.match(mapSwitch('?map=old', false).note, /keeps its own save/);
  assert.ok(note.length <= 130 && !/[\u2013\u2014]/.test(note), note);
  assert.match(note, /your game here is safe/);
  for (const id of ['inside-bellagio', 'inside-abc-miracle-mile', 'inside-innout-linq']) assert.ok(INSIDES.some((i) => i.id === id), `an inside of the real map: ${id}`);
});

test('every place &at= promises is there, in order, with a car a few metres from him', () => {
  assert.deepEqual(REAL_PLACES.map((p) => p.id), [
    'sign', 'mandalay', 'luxor', 'excalibur', 'tropicana', 'nyny', 'mgm', 'parkmgm', 'showcase', 'blvd', 'cosmopolitan', 'paris', 'bellagio', 'caesars', 'flamingo', 'linq',
    'harrahs', 'guitar', 'sphere', 'venetian', 'treasureisland', 'wynn', 'fashionshow', 'encore', 'resortsworld', 'circus', 'fontainebleau', 'sahara', 'strat', 'fremont', 'townsquare', 'airport',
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

test('no start car, and not Lou, stands in a road or in water: a parked car in a lane stops whoever drives there', () => {
  for (const p of REAL_PLACES) assert.deepEqual([...offRoad(p), ...dry(p)], [], p.id);
});

test('his first second: the landmark in front of him, the car beside him, nothing between him and the camera', () => {
  for (const p of REAL_PLACES) assert.deepEqual(layout(p), [], p.id);
  // what the check is for: a planter he stood on, a car the camera looked over
  assert.deepEqual(layout({ lou: [3, 604], face: -1.81, car: [6, 607] }), ['the car is between him and the camera']);
  assert.deepEqual(stands({ lou: [3, 604], face: -1.81, car: [3, 612] }, [[2, 4, 603, 605, 0, 0.6]]).slice(0, 1), ['he stands on or against something solid']);
});

test('a start that was looked at in the running game (scripts/start-spots.mjs --write) has not moved since', () => {
  const looked = JSON.parse(readFileSync(new URL('../start-spots.json', import.meta.url), 'utf8'));
  for (const p of REAL_PLACES.filter((q) => looked[q.id])) assert.deepEqual(looked[p.id], [...p.lou, ...p.car, p.face], `${p.id}: moved, run bun run build:check && node scripts/start-spots.mjs --write ${p.id}`);
});

test('the door he is led to stays the same half way between two, and is that of the place he reads', () => {
  const at = (n) => DOORS.find((d) => d.name === n);
  const [ex, lux] = [at('Excalibur door'), at('Luxor door')];
  const [mx, mz] = [(ex.x + lux.x) / 2, (ex.z + lux.z) / 2];
  // to and fro across the middle, on open ground: no flip
  let d = null;
  let flips = 0;
  for (let i = 0; i < 200; i++) {
    const next = chooseDoor(mx, mz + 12 * Math.sin(i / 3), 'Las Vegas Boulevard', d);
    if (d && next !== d) flips++;
    d = next;
  }
  assert.equal(flips, 0);
  // clearly nearer to the other one: it changes, once
  const seen = [];
  d = null;
  for (let z = ex.z + 30; z < lux.z - 30; z += 3) {
    d = chooseDoor(mx, z, 'Las Vegas Boulevard', d);
    if (seen.at(-1) !== d.name) seen.push(d.name);
  }
  assert.deepEqual(seen, ['Excalibur door', 'Luxor door']);
  // the place he reads comes first
  assert.equal(chooseDoor(mx, mz + 40, 'Excalibur', lux), ex);
  assert.equal(chooseDoor(mx, mz - 40, 'Luxor Las Vegas', ex), lux);
  assert.equal(chooseDoor(-7, 3664, 'Welcome Sign', lux), null, 'nothing near');
  // every casino's own name leads to its own door
  for (const o of DOORS.filter((q) => q.glyph === '🎰')) assert.equal(chooseDoor(o.x + 25, o.z + 25, o.name.replace(/( casino)? door$/, ''), null), o, o.name);
});

test('the doors on the map stand at insides that exist, and the place text leads to them', () => {
  for (const d of DOORS) {
    assert.ok(d.name.length > 3 && d.name.length < 26, d.name);
    if (d.landmark) continue; // (its own landmark's test walks through it)
    // (the Sphere's inside is no row of insides.ts: a plan of its own, round its axis)
    const b = d.inside === 'inside-sphere' ? { minX: 955.7 - WALL_OUT, maxX: 955.7 + WALL_OUT, minZ: -704 - WALL_OUT, maxZ: -704 + WALL_OUT } : INSIDES.find((i) => i.id === d.inside)?.bounds;
    assert.ok(b, `${d.inside} is an inside`);
    assert.ok(d.x > b.minX - 2 && d.x < b.maxX + 2 && d.z > b.minZ - 2 && d.z < b.maxZ + 2, `${d.inside}: its door is at it`);
  }
  for (const i of INSIDES) assert.equal(DOORS.filter((d) => d.inside === i.id).length, 1, `${i.id} has one door on the maps`);
  const [x, z] = placeFor('?at=bellagio').lou;
  assert.equal(doorHint(x, z), 'Paris door 80 yd north');
  assert.equal(doorHint(-150, 323), 'Bellagio door 120 yd west');
  assert.equal(doorHint(...placeFor('?at=cosmopolitan').lou), 'Planet Hollywood door 40 yd northeast');
  assert.equal(doorHint(-255, 323), '', 'he is there');
  assert.equal(doorHint(-7, 3664), '', 'nothing near');
  const marked = DOORS.filter((d) => !d.unmarked).length; // (a home has a pin of its own: src/homes.ts)
  assert.equal(doorMarkers([]).length, marked);
  assert.equal(doorMarkers([{ x: 24, z: 636, color: '#5ab4ff', glyph: 'ABC' }]).length, marked - 1, 'a loaded store has its own marker');
});

test('the map drawing covers every starting place and is drawn from built ground', () => {
  const map = JSON.parse(readFileSync(new URL('../../public/realmap.json', import.meta.url), 'utf8'));
  const [minX, minZ, maxX, maxZ] = map.reach;
  for (const p of REAL_PLACES) assert.ok(p.lou[0] > minX && p.lou[0] < maxX && p.lou[1] > minZ && p.lou[1] < maxZ, `${p.id} is off the map`);
  assert.ok(map.reach[0] <= map.box[0] && map.reach[1] <= map.box[1] && map.reach[2] >= map.box[2] && map.reach[3] >= map.box[3], 'the whole-Strip view shows more than there is');
  assert.ok(map.roads.length > 1000 && map.buildings.length > 500, 'the drawing is all but empty');
  // all over the city, not only along the Boulevard: the west side, the streets behind the Strat, the blocks east of downtown and by the airport
  for (const [x, z] of [[-1900, -700], [985, -4400], [3600, -6300], [4300, 5200]]) assert.ok(map.buildings.some((r) => Math.hypot(r[0] - x, r[1] - z) < 450), `no building drawn near ${x},${z}`);
  // (out in the valley the maps show its picture instead of the drawing, and there is a square of streets there)
  const P = PICTURE;
  const inValley = (d) => d.x > P.minX && d.x < P.minX + P.size && d.z > P.minZ && d.z < P.minZ + P.size && existsSync(`data/metro/${cellName(...cellAt(d.x, d.z))}.json`);
  const drawn = (d) => (d.x > minX && d.x < maxX && d.z > minZ && d.z < maxZ) || inValley(d);
  for (const d of DOORS) assert.ok(drawn(d), `${d.name} is off the map`);
});

test('the airfield on the map has its four runways, each over an apron or a taxiway that leads to it, and they are painted', () => {
  const map = JSON.parse(readFileSync('public/realmap.json', 'utf8'));
  assert.equal(map.runways.length, 4);
  assert.ok(map.taxi.length > 300);
  const near = ([x, z], [ax, az, bx, bz]) => {
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t);
  };
  for (const [w, line] of map.runways) {
    assert.ok(w > 40 && Math.hypot(line[2] - line[0], line[3] - line[1]) > 2500);
    const ends = map.taxi.filter(([, p]) => near([p[0], p[1]], line) < 60 || near([p.at(-2), p.at(-1)], line) < 60);
    assert.ok(ends.length > 6, `${ends.length} taxiways to the runway at ${line}`);
  }
  globalThis.Path2D ??= class {
    moveTo() {}
    lineTo() {}
    closePath() {}
  };
  const strokes = [];
  const g = new Proxy({ lineWidth: 0, strokeStyle: '' }, { get: (t, k) => (k === 'stroke' ? () => strokes.push([t.strokeStyle, t.lineWidth]) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
  mapBase(map).paint(g, 0.1, { minX: 200, maxX: 300, minZ: 3500, maxZ: 3600 });
  assert.equal(strokes.filter(([c, w]) => c === '#17140f' && w === 46).length, 4, 'the runways');
  assert.ok(strokes.some(([c, w]) => c === '#d8cfba' && w === 10), 'and their dashes, never thinner than a hairline');
});

test('the names beside the Boulevard never overlap and keep their order', () => {
  assert.deepEqual(spread([0, 100], 15), [0, 100], 'names with room stay where they are');
  assert.deepEqual(spread([50, 50, 50], 10), [40, 50, 60], 'a crowd spreads both ways');
  const want = [3, 9, 11, 40, 41, 90, 200, 201, 202, 203];
  const got = spread(want, 14);
  for (let i = 1; i < got.length; i++) assert.ok(got[i] - got[i - 1] > 13.99, `${got[i - 1]} and ${got[i]}`);
  assert.equal(Math.round(boulevardX(0)), -20);
  assert.ok(boulevardX(-3600) > 1550 && boulevardX(-3600) < 1650, 'past the Strat');
  assert.equal(boulevardX(-9000), 2889);
  assert.equal(boulevardX(9000), 34);
});

test('a map paints the squares it sees, and every shape that reaches into them', () => {
  globalThis.Path2D ??= class {
    n = 0;
    moveTo() { this.n++; }
    lineTo() {}
    closePath() {}
  };
  const s = new Squares();
  s.add([0, 0, 100, 0], false);
  s.add([10, 10, 2000, 10], false); // its middle is two squares away
  s.add([5000, 5000, 5010, 5000, 5010, 5010], true);
  const n = (view, past) => [...s.seen(view, past)].length;
  assert.equal(n(undefined), 3);
  assert.equal(n({ minX: 40, maxX: 60, minZ: -5, maxZ: 20 }), 2, 'the long one passes through');
  assert.equal(n({ minX: 4990, maxX: 4995, minZ: 4990, maxZ: 5020 }), 0);
  assert.equal(n({ minX: 4990, maxX: 4995, minZ: 4990, maxZ: 5020 }, 6), 1, 'a line is as wide as its road');
});
