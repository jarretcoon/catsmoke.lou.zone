// A picture let go after the graphics card has it (src/world/textureKeep.ts): asking for its size does not paint it again, asking for the picture does.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { pictureOf, releaseAfterUpload, sweepKeep } from '../../src/world/textureKeep.ts';

test('the size of a picture that was let go is known without painting it again', async () => {
  let painted = 0;
  const canvas = { width: 512, height: 256 };
  const t = releaseAfterUpload(new THREE.Texture(canvas), () => painted++, 'a sign');
  assert.equal(t.image, canvas); // (three.js reads it for the upload)
  await new Promise((done) => setTimeout(done, 1100));
  for (let i = 0; i < 60 && canvas.width > 1; i++) {
    sweepKeep();
    await new Promise((done) => setTimeout(done, 50));
  }
  assert.equal(canvas.width, 1, 'it was let go');
  assert.deepEqual(pictureOf(t), { width: 512, height: 256 });
  assert.deepEqual(pictureOf(t.clone()), { width: 512, height: 256 }, 'a clone has the same picture');
  assert.equal(painted, 0, 'and nothing was painted for it');
  assert.equal(t.image.width, 512);
  assert.equal(painted, 1, 'the picture itself comes back when it is asked for');
  assert.equal(pictureOf(t), canvas);
  assert.equal(pictureOf(new THREE.DataTexture(new Uint8Array(4), 1, 1)).width, 1, 'a texture that never was one of these');
});
