// The street level of the true-size Strip (src/world/streetFront.ts).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { STREET_SHOPS } from '../../src/world/realShops.ts';
import { BY_HAND, CELL, FRONT_REACH_M, bays, doorSpot, frontPart, nearestBoulevard, placeShops, streetWalls } from '../../src/world/streetFront.ts';
import { OTHER_WINDOW, POSTERS, cellBox, frontHeight } from '../../src/world/frontPictures.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/** A 40 m square box beside the Boulevard at z 2000, its west wall `gap` metres east of the centre line. */
const box = (gap, id = 'way/1', top = 12) => {
  const x = nearestBoulevard(0, 2000).x + gap;
  return { poly: { o: [[x, 1980], [x + 40, 1980], [x + 40, 2020], [x, 2020]], h: [] }, top, plain: false, id };
};

test('F1 only walls that face or run along the Boulevard get a front', () => {
  const walls = streetWalls([box(30)], []);
  assert.equal(walls.length, 3, 'the west wall and the two sides, not the back');
  assert.ok(walls.every((w) => w.nx <= 0.15));
  assert.equal(streetWalls([box(FRONT_REACH_M + 20)], []).length, 0);
  // the same box wound the other way faces the same way
  const turned = box(30);
  turned.poly.o.reverse();
  assert.deepEqual(streetWalls([turned], []).map((w) => [w.nx, w.nz]).sort(), walls.map((w) => [w.nx, w.nz]).sort());
});

test('F2 a wall with a building right in front of it is left alone', () => {
  const b = box(30);
  const inTheWay = [[b.poly.o[0][0] - 6, 1970], [b.poly.o[0][0] - 1, 1970], [b.poly.o[0][0] - 1, 2030], [b.poly.o[0][0] - 6, 2030]];
  const walls = streetWalls([b], [b.poly.o, inTheWay]);
  assert.ok(walls.every((w) => Math.abs(w.nx) < 0.5), 'the west wall is blocked');
  assert.equal(walls.length, 2);
});

test('F3 a wall with no known shop names nobody and shows no way in', () => {
  const [wall] = streetWalls([box(30)], []).filter((w) => w.nx < -0.5);
  const row = bays(wall);
  assert.equal(row.length, 8);
  assert.ok(row.every((b) => b.sign === -1 && b.cell > CELL.doors), 'no board, no lit shop window, no glass door');
  assert.deepEqual(bays(wall), row, 'the same every time');
  assert.ok(bays({ ...wall, plain: true }).every((b) => b.sign === -1 && b.cell > CELL.doors), 'nor has a garage');
  // every bay of many walls is a picture that is there and shows no shop's window
  const windows = new Set([CELL.display, CELL.cafe, CELL.gifts, CELL.fashion].map((c) => c + OTHER_WINDOW));
  for (let i = 0; i < 300; i++) for (const b of bays({ ...wall, id: `way/${i}`, plain: i % 5 === 0 })) assert.ok(Number.isInteger(b.cell) && b.cell > CELL.doors && b.cell < 22 && !windows.has(b.cell), `${i}: ${b.cell}`);
});

test('F3c two posters or two windows side by side are never the same picture', () => {
  const [wall] = streetWalls([box(30)], []).filter((w) => w.nx < -0.5);
  const shop = { id: 'way/1', name: 'A', look: 'gifts', colors: ['#000000', '#ffffff'], catalog: 'a', hint: 'a' };
  let seen = 0;
  for (let i = 0; i < 300; i++) {
    const w = { ...wall, id: `way/${i}` };
    for (const row of [bays(w), bays(w, [{ wall: w, shop: 0, t: 0.5 }], [], [shop])]) for (let k = 1; k < row.length; k++) if (POSTERS.includes(row[k].cell) || row[k].cell % OTHER_WINDOW === CELL.gifts) {
      seen++;
      assert.notEqual(row[k].cell, row[k - 1].cell);
    }
  }
  assert.ok(seen > 200);
  assert.ok(streetWalls([box(30)], []).length && cellBox(21)[1] + cellBox(21)[3] <= frontHeight(0), 'the last picture is on the sheet');
});

test('F3b a shop gets one glass door on its best wall, where F opens it; a name without a menu gets none', () => {
  const walls = streetWalls([box(30)], []);
  const shop = { id: 'way/1', name: 'A', look: 'cafe', colors: ['#000000', '#ffffff'], catalog: 'a', hint: 'a' };
  const [placed, ...more] = placeShops(walls, [shop]);
  assert.equal(more.length, 0);
  assert.ok(placed.wall.nx < -0.5, 'on the wall that faces the Boulevard');
  const row = bays(placed.wall, [placed], [], [shop]);
  assert.equal(row.filter((b) => b.cell === CELL.doors).length, 1);
  const [x, z] = doorSpot(placed, 1);
  assert.ok(Math.abs(x - (box(30).poly.o[0][0] - 1)) < 0.01 && Math.abs(z - 2000) < 3, `${x}, ${z}`);
  const { catalog, hint, ...name } = shop;
  assert.ok(bays(placed.wall, [placed], [], [name]).every((b) => b.cell !== CELL.doors));
  // two in one building keep to their own ends
  const two = placeShops(walls, [{ ...shop, at: [placed.wall.a[0], 1985] }, { ...shop, at: [placed.wall.a[0], 2015] }]);
  assert.ok(Math.abs(doorSpot(two[0], 0)[1] - doorSpot(two[1], 0)[1]) > 20);
});

test('F3c the shop list: every row says what F does, or is a name only', () => {
  for (const s of STREET_SHOPS) {
    assert.equal(!!s.catalog, !!s.hint, s.name);
    assert.match(s.id, /^(way|relation)\/\d+$/);
    assert.ok(!/\u2014/.test(s.name + (s.hint ?? '')), 'no em dash');
  }
});

test('F4 the fronts stay on their wall and stand at street level', () => {
  const walls = streetWalls([box(30)], []);
  const part = frontPart(walls, [0, 2000]);
  assert.ok(part.idx.length > 0);
  const x0 = box(30).poly.o[0][0];
  for (let i = 0; i < part.pos.length; i += 3) {
    const [x, y, z] = [part.pos[i], part.pos[i + 1], part.pos[i + 2] + 2000];
    assert.ok(y >= 0 && y <= 4.6, `height ${y}`);
    assert.ok(x >= x0 - 1.2 && x <= x0 + 41.2 && z >= 1980 - 1.2 && z <= 2020 + 1.2, `${x}, ${z}`);
  }
  assert.ok(part.uv.every((v) => v >= 0 && v <= 1));
  // a low shed gets lower fronts
  const low = frontPart(streetWalls([box(30, 'way/2', 3)], []), [0, 2000]);
  assert.ok(Math.max(...low.pos.filter((_, i) => i % 3 === 1)) <= 3);
});

test('F5 the centre line is the one in the road data', () => {
  let n = 0;
  for (const area of ['south', 'strip', 'strat']) {
    const dir = path.join(ROOT, 'data', 'osm', 'chunks', area);
    for (const f of fs.readdirSync(dir).filter((f) => /^e.*\.json$/.test(f))) {
      for (const w of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).ways ?? []) {
        if (w.cls !== 'primary' || !/Las Vegas Boulevard/.test(w.tags?.name ?? '')) continue;
        for (const [x, z] of w.pts) {
          if (z < -4150 || z > 3600) continue;
          n++;
          assert.ok(nearestBoulevard(x, z).d < 45, `${w.id} at ${x}, ${z} is ${nearestBoulevard(x, z).d.toFixed(0)} m off`);
        }
      }
    }
  }
  assert.ok(n > 200, `${n} points`);
});

test("F6 the other lanes' buildings are left to them", () => {
  for (const name of ['Planet Hollywood Resort & Casino', 'Sahara Las Vegas Hotel & Casino', 'Fontainebleau Resort & Casino', 'Circus Circus Las Vegas', 'T-Mobile Arena']) assert.ok(BY_HAND.test(name), name);
  assert.ok(!BY_HAND.test('Encore Las Vegas'));
  const b = box(30);
  assert.equal(streetWalls([b], [], [b.poly.o]).length, 0);
});
