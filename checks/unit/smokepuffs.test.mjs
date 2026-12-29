// Lou's smoke in one draw (src/smokePuffs.ts): what is written for the shader is the puffs that show, farthest first, and the cloud's bounds hold them all.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { MOST_PUFFS, PuffCloud } from '../../src/smokePuffs.ts';

const puff = (x, y, z, more = {}) => ({ position: new THREE.Vector3(x, y, z), color: new THREE.Color(1, 1, 1), size: 0.4, turn: 0, opacity: 0.5, shown: true, ...more });
const xs = (cloud) => Array.from({ length: cloud.mesh.geometry.instanceCount }, (_, i) => Math.round(cloud.mesh.geometry.attributes.puffAt.getX(i) * 100) / 100);
const lookAlong = (cloud, x, y, z) => {
  const camera = new THREE.PerspectiveCamera();
  camera.lookAt(x, y, z);
  camera.updateMatrixWorld(true);
  cloud.mesh.onBeforeRender(null, null, camera);
};

test('puffs that do not show yet are left out, and with none nothing is drawn', () => {
  const cloud = new PuffCloud(new THREE.Texture());
  cloud.write([puff(1, 0, -5), puff(2, 0, -5, { shown: false }), puff(3, 0, -5)]);
  assert.deepEqual(xs(cloud), [1, 3]);
  assert.ok(cloud.mesh.visible);
  cloud.write([]);
  assert.equal(cloud.mesh.geometry.instanceCount, 0);
  assert.ok(!cloud.mesh.visible);
});

test('the farthest is drawn first, whichever way the camera looks', () => {
  const cloud = new PuffCloud(new THREE.Texture());
  const puffs = [puff(1, 0, 0), puff(3, 0, 0), puff(2, 0, 0)];
  lookAlong(cloud, 1, 0, 0);
  cloud.write(puffs);
  assert.deepEqual(xs(cloud), [3, 2, 1]);
  lookAlong(cloud, -1, 0, 0);
  cloud.write(puffs);
  assert.deepEqual(xs(cloud), [1, 2, 3]);
});

test('each puff keeps its own size, turn, colour and strength', () => {
  const cloud = new PuffCloud(new THREE.Texture());
  cloud.write([puff(4, 5, 6, { size: 0.25, turn: 1.5, opacity: 0.75, color: new THREE.Color(0.5, 0.25, 1) })]);
  const { puffAt, puffLook, puffTurn } = cloud.mesh.geometry.attributes;
  assert.deepEqual([...puffAt.array.slice(0, 4)], [4, 5, 6, 0.25]);
  assert.deepEqual([...puffLook.array.slice(0, 4)], [0.5, 0.25, 1, 0.75]);
  assert.equal(puffTurn.array[0], 1.5);
});

test('the bounds hold every puff to its corners: the cloud is not dropped while one is on screen', () => {
  const cloud = new PuffCloud(new THREE.Texture());
  const puffs = [puff(700, 1, -20, { size: 1.6 }), puff(702, 4, -21), puff(701, 2, -19)];
  cloud.write(puffs);
  const s = cloud.mesh.geometry.boundingSphere;
  for (const p of puffs) assert.ok(p.position.distanceTo(s.center) + p.size * Math.SQRT1_2 <= s.radius + 1e-9);
});

test('past the most it can hold the oldest go, not the newest', () => {
  const cloud = new PuffCloud(new THREE.Texture());
  cloud.write(Array.from({ length: MOST_PUFFS + 5 }, (_, i) => puff(i, 0, -5)));
  assert.equal(cloud.mesh.geometry.instanceCount, MOST_PUFFS);
  assert.equal(Math.min(...xs(cloud)), 5);
});
