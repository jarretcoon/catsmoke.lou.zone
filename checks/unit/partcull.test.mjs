// src/streaming/partCull.ts: which districts a pass leaves out as a whole, and that it always brings them back.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { PART_SLACK_M, PartCull } from '../../src/streaming/partCull.ts';

function district(x, more = []) {
  const mount = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial());
  m.position.x = x;
  mount.add(m, ...more);
  mount.updateMatrixWorld(true);
  return { mount, m, bounds: { minX: x - 10, maxX: x + 10, minZ: -10, maxZ: 10 } };
}
const setUp = (...list) => {
  const cull = new PartCull();
  for (const d of list) cull.add(d.mount, d.bounds);
  return cull;
};
const measureAll = (cull, n) => { for (let i = 0; i < n; i++) cull.measure(); };

test('a district beyond the reach and its slack is left out, a nearer one is not, and both are back afterwards', () => {
  const [near, edge, far] = [district(0), district(300 + PART_SLACK_M), district(450 + PART_SLACK_M)];
  const cull = setUp(near, edge, far);
  measureAll(cull, 3);
  cull.hideBeyond(0, 0, 300);
  assert.deepEqual([near, edge, far].map((d) => d.mount.visible), [true, true, false]);
  cull.show();
  assert.ok([near, edge, far].every((d) => d.mount.visible));
});

test('what stands behind the camera is left out of the far pass, and a district that was hidden already stays hidden', () => {
  const [ahead, behind, off] = [district(600), district(-600), district(620)];
  off.mount.visible = false;
  const cull = setUp(ahead, behind, off);
  measureAll(cull, 3);
  const camera = new THREE.PerspectiveCamera(56, 1.6, 295, 12000);
  camera.lookAt(1, 0, 0);
  camera.updateMatrixWorld(true);
  cull.hideUnseen(camera);
  assert.deepEqual([ahead, behind, off].map((d) => d.mount.visible), [true, false, false]);
  cull.show();
  assert.deepEqual([ahead, behind, off].map((d) => d.mount.visible), [true, true, false]);
});

test('one that has not been measured, that holds a light or that holds something without an end is always drawn', () => {
  const fresh = setUp(district(5000));
  const lit = district(5000, [new THREE.PointLight()]);
  const endless = district(5000, [new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000), new THREE.MeshBasicMaterial())]);
  const known = setUp(lit, endless);
  measureAll(known, 2);
  for (const c of [fresh, known]) c.hideBeyond(0, 0, 300);
  assert.ok(lit.mount.visible && endless.mount.visible);
  fresh.show();
});

test('something that has driven out of its district keeps the district in the picture', () => {
  const car = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 2), new THREE.MeshBasicMaterial());
  car.userData.dynamic = true;
  car.position.x = 5000;
  const d = district(5000, [car]);
  const cull = setUp(d);
  measureAll(cull, 1);
  cull.hideBeyond(0, 0, 300);
  assert.equal(d.mount.visible, false);
  cull.show();
  car.position.x = 100;
  d.mount.updateMatrixWorld(true);
  measureAll(cull, 1);
  cull.hideBeyond(0, 0, 300);
  assert.equal(d.mount.visible, true);
});

test('a district that is gone is not touched again', () => {
  const [a, b] = [district(5000), district(5000)];
  const cull = setUp(a, b);
  cull.delete(a.mount);
  measureAll(cull, 3);
  cull.hideBeyond(0, 0, 300);
  assert.deepEqual([a.mount.visible, b.mount.visible], [true, false]);
  cull.show();
});
