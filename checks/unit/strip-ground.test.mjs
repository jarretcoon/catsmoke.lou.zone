// The true-size Strip's ground (src/world/stripGround.ts): the pictures are painted once, pixel for pixel what they always were, and the
// quick "is this spot in one of these outlines" answers what a walk over all of them would.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { createResourceScope } from '../../src/streaming/resources.ts';
import { inRing, ringsAt } from '../../src/world/buildingGen.ts';
import { deckTexture, laidWithPicture, stripGround, yardTexture } from '../../src/world/stripGround.ts';

/** A canvas that keeps what is put on it. */
globalThis.document = {
  createElement: () => {
    const canvas = { width: 0, height: 0, data: null };
    canvas.getContext = () => ({
      createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (img) => (canvas.data = Uint8ClampedArray.from(img.data)),
    });
    return canvas;
  },
};

const digest = (canvas) => crypto.createHash('sha256').update(canvas.data).digest('hex').slice(0, 16);
/** The four pictures: the yard, then what stripGround lays (apron, gravel), then a roof. */
function pictures() {
  const res = createResourceScope();
  yardTexture(res);
  stripGround(new Map(), res, [], () => true, [0, 0], 0);
  deckTexture(res);
  return [...res.textures()].map((t) => t.image);
}

const AS_THEY_WERE = '07558ae20b2f2081 24a2eb4fbb9c4d83 4d7b8317a104c992 cd170ab75c4996d9';

test('the ground pictures are pixel for pixel what they were, and painting them again costs next to nothing', () => {
  let from = performance.now();
  const first = pictures();
  const painted = performance.now() - from;
  from = performance.now();
  const second = pictures();
  const again = performance.now() - from;
  assert.equal(first.map(digest).join(' '), AS_THEY_WERE);
  assert.equal(second.map(digest).join(' '), AS_THEY_WERE);
  assert.ok(again < painted / 5, `painted in ${painted.toFixed(0)} ms, again in ${again.toFixed(0)} ms`);
});

test('no blurry light spots on the open lots: the worn asphalt differs little from one car length to the next, and not at all in tone from the streets', () => {
  const { width: S, data } = pictures()[0];
  const N = 32; // 4 metres
  const means = [];
  for (let y = 0; y < S; y += N) for (let x = 0; x < S; x += N) {
    let sum = 0;
    for (let j = y; j < y + N; j++) for (let i = x; i < x + N; i++) for (let k = 0; k < 3; k++) sum += data[(j * S + i) * 4 + k];
    means.push(sum / (N * N * 3));
  }
  const spread = Math.max(...means) - Math.min(...means);
  assert.ok(spread > 2 && spread < 12, `${spread.toFixed(1)} levels between the darkest and the lightest patch`); // (15 before)
});

test('two districts hold one canvas between them, each with a texture of its own, and one leaving takes nothing from the other', () => {
  const [a, b] = [createResourceScope(), createResourceScope()];
  const [ta, tb] = [yardTexture(a), yardTexture(b)];
  assert.notEqual(ta, tb);
  assert.equal(ta.source, tb.source);
  ta.repeat.set(3, 4);
  assert.deepEqual(tb.repeat.toArray(), [1, 1]);
  assert.equal(tb.wrapS, ta.wrapS);
  assert.ok(tb.version > 0, 'it is sent to the graphics card');
  a.dispose();
  assert.equal(digest(tb.image), AS_THEY_WERE.split(' ')[0]);
  assert.equal(b.stats().canvasMB, 0);
});

test('ringsAt answers what a walk over every outline would', () => {
  let seed = 11;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  // blobs of every size, from a kiosk to a lake wider than many cells, some either side of zero
  const rings = Array.from({ length: 600 }, (_, k) => {
    const cx = rnd() * 3000 - 1500, cz = rnd() * 3000 - 1500, r = k % 97 === 0 ? 900 : 2 + rnd() * (k % 11 === 0 ? 150 : 25);
    const n = 3 + Math.floor(rnd() * 9);
    return Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * 2 * Math.PI) * r * (0.4 + rnd()), cz + Math.sin((i / n) * 2 * Math.PI) * r * (0.4 + rnd())]);
  });
  const at = ringsAt(rings);
  let inside = 0;
  for (let i = 0; i < 20000; i++) {
    const x = rnd() * 3400 - 1700, z = rnd() * 3400 - 1700;
    const want = rings.some((r) => inRing([x, z], r));
    assert.equal(at(x, z), want, `${x}, ${z}`);
    if (want) inside++;
  }
  // corners and edge midpoints, where rounding would show
  for (const r of rings.slice(0, 100)) for (const [x, z] of r) assert.equal(at(x, z), rings.some((q) => inRing([x, z], q)), `corner ${x}, ${z}`);
  assert.ok(inside > 500 && inside < 19000, `${inside} of 20000 inside: the test looks both ways`);
  assert.equal(ringsAt([])(0, 0), false);
});

test('painted a band at a time the pictures are the same, and one asked for half way is finished first', async () => {
  // a copy of the module of its own: nothing painted yet
  const G = await import('../../src/world/stripGround.ts?unpainted');
  const steps = G.paintGroundPictures();
  for (let i = 0; i < 5; i++) assert.equal(steps.next().done, false);
  const early = createResourceScope();
  G.yardTexture(early);
  assert.equal(digest(early.textures()[0].image), AS_THEY_WERE.split(' ')[0], 'the yard, asked for after five bands');
  let left = 0;
  while (!steps.next().done) left++;
  assert.ok(left >= 10, `${left} more steps for the other three pictures`);
  const res = createResourceScope();
  G.yardTexture(res);
  G.stripGround(new Map(), res, [], () => true, [0, 0], 0);
  G.deckTexture(res);
  assert.equal(res.textures().map((t) => digest(t.image)).join(' '), AS_THEY_WERE);
  assert.equal(G.paintGroundPictures().next().done, true, 'nothing left to paint');
});

test('a golf course nobody drew by hand is mown grass: the course, its fairways over it, the greens over those; sand and water stay as they were', () => {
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

test('the lawns, ball fields and bare lots of a school or a works lie on its asphalt, not under it', () => {
  const sq = (x, z, s) => [[x, z], [x + s, z], [x + s, z + s], [x, z + s]];
  const all = [['way/1+0,0', 'yard', 'school', {}, 200], ['way/2', 'grass', 'school', {}, 60], ['way/3', 'pitch', 'pitch', { leisure: 'pitch', sport: 'soccer' }, 50], ['yard/1.0', 'sand', 'vacant', {}, 40]].map(([id, k, cls, tags, s]) => ({ id, k, cls, tags, polys: [{ o: sq(0, 0, s), h: [] }] }));
  const { meshes } = stripGround(new Map(), createResourceScope(), all, () => true, [0, 0], 0);
  const order = Object.fromEntries(meshes.map((m) => [m.name.replace('strip/', ''), m.renderOrder]));
  assert.ok(order.apron === undefined || order.apron < order.yard);
  assert.ok(order.yard < order.grass && order.yard < order.gravel, JSON.stringify(order));
});
