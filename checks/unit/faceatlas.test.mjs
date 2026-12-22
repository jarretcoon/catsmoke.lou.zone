// The painted face, drawn once into a small texture: each feature must sit where the shader looks for it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FACE, FACE_V0, FACE_VSPAN, paintFaceAtlas } from '../../src/faceAtlas.ts';

const atlas = paintFaceAtlas();
/** The value (0 to 1) of one channel of one layer at (x, y) on the face, in head radii (x from the middle out, y from the middle up). */
function at(layer, ch, x, y) {
  const col = Math.min(atlas.width - 1, Math.floor(x * atlas.width));
  const row = Math.min(atlas.height - 1, Math.max(0, Math.floor(((y - FACE_V0) / FACE_VSPAN) * atlas.height)));
  return atlas.data[((layer * atlas.height + row) * atlas.width + col) * 4 + ch] / 255;
}
const area = (layer, ch) => {
  let n = 0;
  for (let i = 0; i < atlas.width * atlas.height; i++) n += atlas.data[(layer * atlas.width * atlas.height + i) * 4 + ch] / 255;
  return n;
};
/** The height of the middle of a line in one channel, in a column x. */
function lineY(layer, ch, x, y0, y1) {
  let sum = 0;
  let weight = 0;
  for (let y = y0; y <= y1; y += 0.002) {
    const v = at(layer, ch, x, y);
    sum += v * y;
    weight += v;
  }
  return sum / weight;
}

test('the atlas is small and whole', () => {
  assert.equal(atlas.data.length, atlas.width * atlas.height * atlas.layers * 4);
  assert.ok(atlas.data.length <= 1.5 * 1024 * 1024, `${atlas.data.length} bytes`);
});

test('plain skin is left as it is, and the shading sits where the face has it', () => {
  for (const ch of [0, 1, 2]) assert.ok(Math.abs(at(FACE.skin.layer, ch, 0.7, 0.6) * 1.25 - 1) < 0.01);
  assert.ok(at(FACE.skin.layer, 0, 0.075, -0.3) * 1.25 < 0.75, 'a nostril is dark');
  assert.ok(at(FACE.skin.layer, 0, 0.52, -0.2) - at(FACE.skin.layer, 1, 0.52, -0.2) > 0.1, 'a cheek is warm');
  assert.ok(at(FACE.skin.layer, 1, 0.37, 0.11) * 1.25 < 0.82, 'the eye socket is shaded');
});

test('lines of age are kept apart from the rest of the skin', () => {
  assert.ok(area(FACE.aged.layer, FACE.aged.ch) > 50);
  assert.ok(at(FACE.aged.layer, FACE.aged.ch, 0.7, 0.085) > 0.15, "crow's feet");
  assert.equal(at(FACE.aged.layer, FACE.aged.ch, 0.6, -0.8), 0);
});

test('eyes and brows', () => {
  const { eye, lid, lashes, browThin, browThick } = FACE;
  assert.ok(at(eye.layer, eye.ch, 0.38, 0.088) > 0.95);
  assert.equal(at(eye.layer, eye.ch, 0.38, -0.5), 0);
  assert.ok(area(lashes.layer, lashes.ch) > area(lid.layer, lid.ch) * 1.15, 'lashes are heavier than a plain lid line');
  assert.ok(at(browThin.layer, browThin.ch, 0.38, 0.293) > 0.9);
  assert.equal(at(browThin.layer, browThin.ch, 0.38, 0.088), 0);
  assert.ok(area(browThick.layer, browThick.ch) > area(browThin.layer, browThin.ch) * 1.2);
});

test('the mouth: lips, a lipstick a little fuller, a smile that curves up, teeth in a grin', () => {
  const { lips, lipstick, mouthFlat, mouthSmile, grin, teeth } = FACE;
  assert.ok(at(lips.layer, lips.ch, 0.1, -0.43) > 0.9);
  assert.equal(at(lips.layer, lips.ch, 0.02, -0.54), 0);
  assert.ok(at(lipstick.layer, lipstick.ch, 0.02, -0.54) > 0.9);
  const flat = lineY(mouthFlat.layer, mouthFlat.ch, 0.2, -0.56, -0.38);
  const smile = lineY(mouthSmile.layer, mouthSmile.ch, 0.2, -0.56, -0.38);
  assert.ok(smile > flat + 0.008, `smile corner ${smile} against ${flat}`);
  assert.ok(at(grin.layer, grin.ch, 0.02, -0.485) > 0.9);
  assert.ok(area(teeth.layer, teeth.ch) < area(grin.layer, grin.ch));
});

test('hair on the face', () => {
  const { stubble, beard, goatee, moustache } = FACE;
  for (const f of [stubble, beard]) assert.ok(at(f.layer, f.ch, 0.45, -0.65) > 0.5, 'along the jaw');
  for (const f of [stubble, beard, goatee, moustache]) assert.equal(at(f.layer, f.ch, 0.1, 0.5), 0, 'never on the forehead');
  assert.equal(at(stubble.layer, stubble.ch, 0.02, -0.46), 0, 'not on the lips');
  assert.ok(at(goatee.layer, goatee.ch, 0.02, -0.66) > 0.9);
  assert.ok(at(moustache.layer, moustache.ch, 0.1, -0.37) > 0.9);
});

test('shades and glasses', () => {
  const { shadeRim, shadeLens, glassFrame, glassLens } = FACE;
  assert.ok(at(shadeLens.layer, shadeLens.ch, 0.38, 0.1) > 0.95);
  assert.ok(area(shadeRim.layer, shadeRim.ch) > area(shadeLens.layer, shadeLens.ch));
  assert.ok(at(glassLens.layer, glassLens.ch, 0.4, 0.085) > 0.95);
  assert.ok(at(glassFrame.layer, glassFrame.ch, 0.8, 0.11) > 0.9, 'the arm back to the ear');
});
