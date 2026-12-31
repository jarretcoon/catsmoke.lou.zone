// src/streaming/farBatch.ts: which meshes `?map=real`'s far pass draws as one, and when a mesh is drawn by itself again.
// (Textures need a canvas, so only plain meshes here.)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { FarBatch } from '../../src/streaming/farBatch.ts';
import { knowWash } from '../../src/world/washedPaint.ts';

const res = { material: (m) => m, texture: (t) => t };

function build(mount) {
  const job = FarBatch.build(mount, res);
  let step = job.next();
  while (!step.done) step = job.next();
  return step.value;
}

const box = (color, x, more = {}) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color, ...more }));
  m.position.x = x;
  return m;
};

function scene() {
  const mount = new THREE.Group();
  const red = box('#f00', 0);
  const blue = box('#00f', 5);
  const lit = box('#fff', 10, { emissive: '#ff0', emissiveIntensity: 2 });
  const glass = box('#fff', 15, { transparent: true, opacity: 0.5 });
  const big = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.MeshStandardMaterial());
  mount.add(red, blue, lit, glass, big);
  return { mount, red, blue, lit, glass, big };
}

/** The far pass looks a source over once in eight draws. */
const settle = (batch) => {
  for (let i = 0; i < 8; i++) {
    batch.begin();
    batch.end();
  }
};

test('the small solid meshes become one batch; see-through and very big ones stay by themselves', () => {
  const s = scene();
  const batch = build(s.mount);
  const made = s.mount.children.filter((c) => c.userData.farBatch);
  assert.equal(made.length, 1);
  assert.equal(made[0].visible, false, 'out of sight until the far pass');
  assert.equal(made[0].geometry.attributes.position.count, 3 * s.red.geometry.attributes.position.count);
  batch.begin();
  assert.equal(made[0].visible, true);
  assert.deepEqual([s.red, s.blue, s.lit, s.glass, s.big].map((m) => m.visible), [false, false, false, true, true]);
  batch.end();
  assert.equal(made[0].visible, false);
  assert.deepEqual([s.red, s.blue, s.lit].map((m) => m.visible), [true, true, true]);
});

test('a source that is hidden stays hidden, and one that moves or changes is drawn by itself again', () => {
  const s = scene();
  const batch = build(s.mount);
  s.red.visible = false;
  batch.begin();
  batch.end();
  assert.equal(s.red.visible, false);
  s.blue.position.x = 7;
  s.lit.material.needsUpdate = true;
  s.mount.updateMatrixWorld(true);
  settle(batch);
  batch.begin();
  assert.equal(s.blue.visible, true, 'moved');
  assert.equal(s.lit.visible, true, 'material changed');
  batch.end();
});

test('a group taken out of the district takes its meshes out of the batch', () => {
  const s = scene();
  const group = new THREE.Group();
  group.add(s.red, s.blue);
  s.mount.add(group);
  const batch = build(s.mount);
  s.mount.remove(group);
  batch.begin();
  assert.deepEqual([s.red.visible, s.blue.visible, s.lit.visible], [true, true, false]);
  batch.end();
});

test('nothing to share: no batch', () => {
  const mount = new THREE.Group();
  mount.add(box('#f00', 0));
  assert.equal(build(mount), null);
  assert.equal(mount.children.length, 1);
});

test('the paint most places share goes into the batch, its glow in the colour of the wall; with anything added to its shader it does not', () => {
  const painted = (x, wash) => {
    const m = box(0x884422, x);
    m.material.emissive = new THREE.Color(0xffe2bd);
    m.material.emissiveIntensity = 0.4;
    m.material.onBeforeCompile = () => {};
    m.material.customProgramCacheKey = () => 'paint';
    knowWash(m.material, wash);
    return m;
  };
  const [own, wall, more] = [painted(0, 0), painted(4, 1), painted(8, 1)];
  const was = more.material.onBeforeCompile;
  more.material.onBeforeCompile = (s) => was(s);
  const mount = new THREE.Group().add(own, wall, more, box(0xffffff, 12));
  const batch = build(mount);
  batch.begin();
  assert.deepEqual([own, wall, more].map((m) => m.visible), [false, false, true]);
  const [{ sources, data }] = batch.batches;
  const glowLayer = (mesh) => data[sources.find((s) => s.mesh === mesh).row * 12 + 9];
  assert.equal(glowLayer(own), 0);
  assert.equal(glowLayer(wall), -1);
  batch.end();
  assert.ok(wall.visible);
});
