// A district's equal vertices are made one before it is uploaded (src/streaming/weld.ts): fewer vertices, the same triangles.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { weld, weldSteps } from '../../src/streaming/weld.ts';

const run = (job) => {
  let step = job.next();
  while (!step.done) step = job.next();
  return step.value;
};

/** Every number every corner reads, in order. */
function corners(g) {
  const out = [];
  const n = g.index ? g.index.count : g.attributes.position.count;
  for (let c = 0; c < n; c++) {
    const i = g.index ? g.index.getX(c) : c;
    for (const k of Object.keys(g.attributes).sort()) {
      const a = g.attributes[k];
      for (let j = 0; j < a.itemSize; j++) out.push(a.array[i * a.itemSize + j]);
    }
  }
  return out;
}

test('equal vertices become one and every corner reads what it did', () => {
  const src = new THREE.BoxGeometry(1, 2, 3).toNonIndexed();
  const made = run(weld(src)).full;
  assert.equal(src.attributes.position.count, 36);
  assert.equal(made.attributes.position.count, 24, 'a corner of a box keeps a normal for each of its three sides');
  assert.deepEqual(corners(made), corners(src));
});

test('groups, draw range, normalised colours and user data carry over', () => {
  const src = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  src.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(36 * 3).fill(128), 3, true));
  src.clearGroups();
  src.addGroup(0, 36, 0);
  src.setDrawRange(6, 12);
  src.userData.mark = 1;
  const made = run(weld(src)).full;
  assert.ok(made.attributes.color.array instanceof Uint8Array && made.attributes.color.normalized);
  assert.deepEqual(made.groups, [{ start: 0, count: 36, materialIndex: 0 }]);
  assert.deepEqual(made.drawRange, { start: 6, count: 12 });
  assert.equal(made.userData.mark, 1);
});

test('nothing to save, rewritten or per-instance geometry is left as it is', () => {
  const box = new THREE.BoxGeometry(1, 1, 1);
  assert.equal(run(weld(box)).full, box);
  const moving = new THREE.BoxGeometry().toNonIndexed();
  moving.attributes.position.setUsage(THREE.DynamicDrawUsage);
  assert.equal(run(weld(moving)).full, moving);
  const copies = new THREE.BoxGeometry().toNonIndexed();
  copies.setAttribute('iExtra', new THREE.InstancedBufferAttribute(new Float32Array(36), 1));
  assert.equal(run(weld(copies)).full, copies);
});

test('a large one is welded in several steps', () => {
  const src = new THREE.SphereGeometry(1, 300, 200).toNonIndexed();
  const job = weld(src);
  let steps = 0;
  let step = job.next();
  while (!step.done) {
    steps++;
    step = job.next();
  }
  assert.ok(steps > 3, `${steps}`);
  assert.deepEqual(corners(step.value.full), corners(src));
});

test("every mesh of one geometry gets the welded one; a shared geometry is not touched", () => {
  const own = new THREE.BoxGeometry().toNonIndexed();
  const shared = new THREE.BoxGeometry().toNonIndexed();
  const mount = new THREE.Group();
  const material = new THREE.MeshStandardMaterial();
  const a = new THREE.Mesh(own, material);
  const b = new THREE.InstancedMesh(own, material, 2);
  const c = new THREE.Mesh(shared, material);
  mount.add(a, b, c);
  run(weldSteps(mount, { isShared: (g) => g === shared }));
  assert.notEqual(a.geometry, own);
  assert.equal(a.geometry, b.geometry);
  assert.equal(c.geometry, shared);
});

test('a run of geometries with nothing to save still gives way between them', () => {
  const mount = new THREE.Group();
  for (let i = 0; i < 8; i++) mount.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()));
  const job = weldSteps(mount, { isShared: () => false });
  let steps = 0;
  while (!job.next().done) steps++;
  assert.ok(steps >= 8, `${steps}`);
});
