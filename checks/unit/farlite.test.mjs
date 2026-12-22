// `?map=real`: what a district does without when nobody is near (src/streaming/farLite.ts): the welding keeps its small parts at the end of each
// geometry, and the far size reads only the front (src/streaming/weld.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bigParts, trimSmall } from '../../src/streaming/farLite.ts';
import { lods, weld, weldSteps } from '../../src/streaming/weld.ts';

const box = (w, h, d, x = 0) => new THREE.BoxGeometry(w, h, d).translate(x, 0, 0);
const run = (job) => {
  let step = job.next();
  while (!step.done) step = job.next();
  return step.value;
};
const split = (src, scale, minArea) => run(weld(src, run(bigParts(src, scale, minArea))));
/** The triangles of `g`, each as its corners' numbers, sorted: what is drawn, in any order. */
const triangles = (g) => {
  const out = [];
  for (let c = 0; c < g.index.count; c += 3) {
    const t = [0, 1, 2].map((k) => ['position', 'normal', 'uv'].map((n) => Array.from({ length: g.attributes[n].itemSize }, (_, j) => g.attributes[n].array[g.index.getX(c + k) * g.attributes[n].itemSize + j]).join()).join());
    out.push(t.join('|'));
  }
  return out.sort();
};

test('the near size draws what the district did; the far size is its big parts, from the front of the same arrays', () => {
  const src = mergeGeometries([box(0.3, 0.3, 0.3, 20), box(10, 10, 10)]);
  const { full, far } = split(src, 1, 1.5);
  assert.deepEqual(triangles(full), triangles(src));
  assert.deepEqual(triangles(far), triangles(run(weld(box(10, 10, 10))).full));
  assert.equal(far.attributes.position.count, 24);
  assert.equal(far.attributes.position.array.buffer, full.attributes.position.array.buffer, 'no second copy in memory');
  assert.equal(far.index.array.buffer, full.index.array.buffer);
  far.computeBoundingBox();
  assert.ok(far.boundingBox.max.x <= 5);
});

test('a long thin part is measured by its two largest sides', () => {
  const { far } = split(mergeGeometries([box(100, 0.02, 0.15), box(1, 0.1, 0.1, 80)]), 1, 1.5);
  assert.equal(far.index.count, 36, 'the 100 m line stays, the 1 m stick goes');
});

test('the scale the mesh is drawn at counts', () => {
  const src = box(0.3, 0.3, 0.3);
  assert.equal(split(src, 1, 1.5).far.index.count, 0, 'nothing left far away');
  const big = split(src, 10, 1.5);
  assert.equal(big.full, src, '3 m across: untouched');
  assert.equal(big.far, null);
});

test('lamps, glass and many-material meshes are left whole; many copies of a small thing go altogether', () => {
  const mount = new THREE.Group();
  const small = () => box(0.2, 0.2, 0.2);
  const plain = new THREE.MeshStandardMaterial();
  const lamp = new THREE.Mesh(small(), new THREE.MeshStandardMaterial({ emissive: '#ff0' }));
  const glass = new THREE.Mesh(small(), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.5 }));
  const sign = new THREE.Mesh(small(), new THREE.MeshBasicMaterial());
  const faces = new THREE.Mesh(small(), [plain, plain, plain, plain, plain, plain]);
  const knob = new THREE.Mesh(small(), plain);
  const bushes = new THREE.InstancedMesh(small(), plain, 40);
  mount.add(lamp, glass, sign, faces, knob, bushes);
  run(weldSteps(mount, { isShared: () => false }, trimSmall(1.5)));
  for (const m of [lamp, glass, sign, faces]) assert.equal(lods.has(m) || !!m.userData.small, false);
  assert.equal(lods.get(knob).far.index.count, 0);
  assert.equal(bushes.userData.small, true);
});
