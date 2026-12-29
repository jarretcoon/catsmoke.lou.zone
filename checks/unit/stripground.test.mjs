// The ground and roofs between the true-size Strip's buildings (src/world/stripGround.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inRing } from '../../src/world/buildingGen.ts';
import { genericTower } from '../../src/world/realBuildings.ts';
import { addBorder, deckColor, rooftopPlant } from '../../src/world/stripGround.ts';

const ROOF = [[0, 0], [60, 0], [60, 40], [0, 40]];
const HOLE = [[20, 10], [40, 10], [40, 30], [20, 30]];

test('G1 rooftop plant stands on the roof, off its courtyard, and no two boxes of different units share a place', () => {
  const plant = rooftopPlant(ROOF, [HOLE], 'way/1');
  assert.ok(plant.length > 4, 'a 2,400 m2 roof has plant');
  for (const q of plant) {
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const corner = [q.x + (sx * q.w) / 2, q.z + (sz * q.d) / 2];
      assert.ok(inRing(corner, ROOF) && !inRing(corner, HOLE), `${corner} is on the roof`);
    }
  }
  // a unit and its fan cap share a centre; anything else keeps apart
  for (const a of plant) for (const b of plant) if (a.x !== b.x || a.z !== b.z) assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.z - b.z) >= (a.d + b.d) / 2);
  assert.deepEqual(plant, rooftopPlant(ROOF, [HOLE], 'way/1'), 'the same every visit');
  assert.deepEqual(rooftopPlant([[0, 0], [8, 0], [8, 8], [0, 8]], [], 'way/2'), [], 'a shed has none');
});

test('G2 a coloured or dark roof keeps its colour; a pale one takes a membrane', () => {
  assert.equal(deckColor(0xb5663f, 'way/1'), 0xb5663f);
  assert.equal(deckColor(0x3d342b, 'way/1'), 0x3d342b);
  const picked = new Set(Array.from({ length: 40 }, (_, i) => deckColor(0xc9c3b6, `way/${i}`)));
  assert.ok(picked.size >= 4, 'several membranes');
});

test('G3 towers without a look of their own get several window rhythms', () => {
  const looks = new Set(Array.from({ length: 40 }, (_, i) => genericTower({ id: `way/${i}`, tags: {} }).style));
  assert.equal(looks.size, 5);
});

test('G4 a border lies outside its ring, whichever way the ring is wound', () => {
  for (const ring of [ROOF, [...ROOF].reverse()]) {
    const spots = addBorder(new Map(), 'apron', ring, 4, 0, 0xffffff, 5);
    assert.ok(spots.length > 30);
    for (const p of spots) assert.ok(!inRing(p, ROOF), `${p} is outside`);
  }
});

test('a golf course nobody drew by hand is mown grass: the course, its fairways over it, the greens over those; sand and water stay as they were', async () => {
  const { stripGround, laidWithPicture } = await import('../../src/world/stripGround.ts');
  const { createResourceScope } = await import('../../src/streaming/resources.ts');
  const sq = (x, z, s) => [[x, z], [x + s, z], [x + s, z + s], [x, z + s]];
  const golf = (id, cls, x, z, s) => ({ id, k: 'golf', cls, tags: {}, polys: [{ o: sq(x, z, s), h: [] }] });
  const far = 9000; // (a long way from the courses that golfCourses.ts has)
  const all = [golf('a', 'golf_course', far, far, 300), golf('b', 'fairway', far + 20, far + 20, 80), golf('c', 'green', far + 40, far + 40, 12), golf('d', 'fairway;rough', far + 150, far, 40), golf('e', 'bunker', far + 60, far + 60, 8), golf('f', 'water_hazard', far + 200, far + 200, 30)];
  assert.deepEqual(all.map(laidWithPicture), [true, true, true, true, false, false]);
  const { meshes } = stripGround(new Map(), createResourceScope(), all, () => true, [far, far], 0);
  const order = Object.fromEntries(meshes.map((m) => [m.name.replace('strip/', ''), m.renderOrder]));
  assert.ok(order.grass < order.fairway && order.fairway < order.tees, JSON.stringify(order));
  // (a bunker or a pond is ground/3: buildingKit.ts draws it at 4 and up)
  assert.ok(order.tees < 4);
});
