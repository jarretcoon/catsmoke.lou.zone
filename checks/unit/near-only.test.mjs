// People are only drawn within PEOPLE_R of the camera, so the real map's mid pass (everything beyond the split) can never show them, and the ones
// behind the camera are not on the screen. Both were still sent to the graphics card (2.7 M vertices a frame at the Flamingo for the mid pass alone).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';
import * as THREE from 'three';
import { NEAR_ONLY_LAYER, PEOPLE_R, personInView } from '../../src/world/lifeMath.ts';

// farView.ts is bundled the way the game is: its imports are not all ones node can follow
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'near-only-'));
test.after(() => fs.rmSync(out, { recursive: true, force: true }));
await build({
  root,
  configFile: false,
  logLevel: 'error',
  resolve: { alias: { three: path.join(root, 'node_modules', 'three') } },
  ssr: { noExternal: true },
  build: { ssr: path.join(root, 'src', 'realMap', 'farView.ts'), outDir: out, emptyOutDir: true, minify: false },
});
fs.writeFileSync(path.join(out, 'package.json'), '{"type":"module"}');
const made = fs.readdirSync(out).find((n) => /^farView\./.test(n));
const { FarView } = await import(pathToFileURL(path.join(out, made)).href);

test('what is marked near-only is drawn by the near pass and left out of the mid pass', () => {
  const main = new THREE.PerspectiveCamera(56, 16 / 9, 0.25, 1600);
  main.layers.enable(NEAR_ONLY_LAYER); // main.ts does
  const view = new FarView(new THREE.Scene(), main);
  view.syncCamera();
  const marked = new THREE.Object3D();
  marked.layers.set(NEAR_ONLY_LAYER);
  const plain = new THREE.Object3D();
  assert.equal(marked.layers.test(view.nearCamera.layers), true);
  assert.equal(marked.layers.test(view.midCamera.layers), false);
  assert.equal(plain.layers.test(view.midCamera.layers), true);
  assert.equal(plain.layers.test(view.nearCamera.layers), true);
  assert.ok(view.midCamera.near > PEOPLE_R, `the mid pass starts beyond the farthest person (${view.midCamera.near} m, people to ${PEOPLE_R} m)`);
});

test('a person behind the camera is left out; one in the picture or just off its edge is drawn', () => {
  const camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.25, 1600);
  camera.position.set(0, 2, 0); // looking down -z
  camera.updateMatrixWorld();
  const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const at = (x, z) => personInView(frustum, x, 0, z, Math.hypot(x, z));
  assert.equal(at(0, -20), true, 'ahead');
  assert.equal(at(0, 30), false, 'behind');
  assert.equal(at(0, 1), true, 'right at the camera');
  // the edge of this picture is about 43 degrees to the side: a turn of the camera between two frames must not show a gap there
  const side = (degrees, d) => at(d * Math.sin((degrees * Math.PI) / 180), -d * Math.cos((degrees * Math.PI) / 180));
  assert.equal(side(50, 40), true, 'just off the edge');
  assert.equal(side(80, 40), false, 'well off to the side');
});
