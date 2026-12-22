// The start area is built before the loader has a renderer, so nothing sends its pictures to the GPU: without this they go up inside the first
// draws after New Game (src/startWarm.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { sceneTextures, uploadTextures } from '../../src/startWarm.ts';

const picture = () => {
  const t = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  t.needsUpdate = true;
  return t;
};
const mesh = (material) => new THREE.Mesh(new THREE.BufferGeometry(), material);

test('every picture the materials hold, once, hidden things included', () => {
  const shared = picture();
  const hidden = picture();
  const inUniform = picture();
  const scene = new THREE.Scene();
  const away = mesh(new THREE.MeshStandardMaterial({ map: hidden }));
  away.visible = false;
  scene.add(
    mesh(new THREE.MeshStandardMaterial({ map: shared })),
    mesh([new THREE.MeshBasicMaterial({ map: shared })]),
    mesh(new THREE.ShaderMaterial({ uniforms: { pages: { value: inUniform }, clock: { value: 0 } } })),
    away,
  );
  assert.deepEqual(new Set(sceneTextures(scene)), new Set([shared, hidden, inUniform]));
  assert.equal(sceneTextures(scene).length, 3);
});

test('a picture with no pixels yet and a render target are left alone', () => {
  const scene = new THREE.Scene();
  const target = new THREE.WebGLRenderTarget(1, 1);
  scene.add(mesh(new THREE.MeshBasicMaterial({ map: new THREE.Texture() })), mesh(new THREE.MeshBasicMaterial({ map: target.texture })));
  assert.deepEqual(sceneTextures(scene), []);
});

test('pictures go up one after another, with a turn for the browser when a slice is used up', async () => {
  const sent = [];
  let time = 0;
  let pauses = 0;
  const renderer = { initTexture: (t) => (sent.push(t), (time += 5)) };
  const textures = [picture(), picture(), picture(), picture(), picture()];
  await uploadTextures(renderer, textures, async () => void pauses++, () => time, 8);
  assert.deepEqual(sent, textures);
  assert.equal(pauses, 2);
});

test('one picture the GPU refuses does not stop the rest', async () => {
  const sent = [];
  const textures = [picture(), picture()];
  const renderer = {
    initTexture: (t) => {
      if (t === textures[0]) throw new Error('too big');
      sent.push(t);
    },
  };
  const warn = console.warn;
  console.warn = () => {};
  try {
    await uploadTextures(renderer, textures, async () => {}, () => 0, 8);
  } finally {
    console.warn = warn;
  }
  assert.deepEqual(sent, [textures[1]]);
});
