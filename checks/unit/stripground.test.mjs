// The ground and roofs between the true-size Strip's buildings (src/world/stripGround.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inRing } from '../../src/world/buildingGen.ts';
import { genericTower } from '../../src/world/realBuildings.ts';
import { addBorder, deckColor, deckTexture, rooftopPlant, yardTexture } from '../../src/world/stripGround.ts';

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

/** A district's resources that keep what was painted. */
function scope() {
  const bytes = [];
  const res = {
    canvas: (width, height) => ({ width, height, getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: (img) => bytes.push(img.data) }) }),
    texture: (t) => t,
  };
  return { res, bytes };
}

test('the yard and the roofs are painted once: every later tile gets the same picture without working it out again', () => {
  for (const paint of [yardTexture, deckTexture]) {
    const [a, b] = [scope(), scope()];
    const first = paint(a.res);
    const { imul } = Math;
    let sums = 0;
    Math.imul = (x, y) => (sums++, imul(x, y));
    let second;
    try {
      second = paint(b.res);
    } finally {
      Math.imul = imul;
    }
    assert.equal(sums, 0, 'no pixel is worked out the second time');
    assert.notEqual(first, second, 'each tile has a texture of its own, to lay at its own offset');
    assert.notEqual(a.bytes[0], b.bytes[0]);
    assert.deepEqual(a.bytes[0], b.bytes[0]);
    assert.ok(a.bytes[0].some((v) => v !== a.bytes[0][0]), 'and it is a picture');
  }
});
