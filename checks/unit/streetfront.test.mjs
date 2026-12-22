// The street level of the true-size Strip (src/world/streetFront.ts).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { BY_HAND, CELL, FRONT_REACH_M, SHOP_NAMES, bays, boards, frontPart, nearestBoulevard, streetWalls } from '../../src/world/streetFront.ts';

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

test('F3 bays fill the wall, long walls have a closed door, and every board has a name', () => {
  const [wall] = streetWalls([box(30)], []).filter((w) => w.nx < -0.5);
  const row = bays(wall);
  assert.equal(row.length, 8);
  assert.ok(row.some((b) => b.cell === CELL.doors), 'a door');
  assert.ok(row.every((b) => b.sign < SHOP_NAMES.length));
  assert.deepEqual(bays(wall), row, 'the same every time');
  const names = boards(row);
  assert.ok(names.every((n, i) => i === 0 || n.at - names[i - 1].at >= 0.99), 'boards do not overlap');
  assert.ok(!names.some((n, i) => i > 0 && n.sign === names[i - 1].sign && n.at - names[i - 1].at === 1), 'no name twice side by side');
  const garage = bays({ ...wall, plain: true });
  assert.ok(garage.every((b) => b.cell >= CELL.doors && b.sign === -1), 'a garage has no shops');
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
