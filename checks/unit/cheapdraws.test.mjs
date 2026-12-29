// src/streaming/cheapDraws.ts: what is drawn once, and only where once looks the same; and the palms' copies in a material of their own.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { cheapDraws, forCopies, isFlat } from '../../src/streaming/cheapDraws.ts';

const pane = (extra = {}) => new THREE.MeshStandardMaterial({ transparent: true, side: THREE.DoubleSide, ...extra });
const under = (...list) => {
  const g = new THREE.Group();
  g.add(...list);
  cheapDraws(g, () => {});
  return g;
};

test('flat is one plane, however it is turned; a box, a bent sheet and a line are not', () => {
  const turned = new THREE.PlaneGeometry(4, 2, 5, 5).rotateX(0.7).rotateY(1.9).translate(300, 4, -5200);
  assert.ok(isFlat(turned));
  assert.ok(isFlat(new THREE.CircleGeometry(3, 24)));
  assert.ok(!isFlat(new THREE.BoxGeometry(1, 1, 1)));
  const bent = new THREE.PlaneGeometry(4, 2, 5, 5);
  bent.attributes.position.setZ(9, 0.02);
  assert.ok(!isFlat(bent));
  assert.ok(!isFlat(new THREE.BufferGeometry().setFromPoints([0, 1, 2, 3].map((x) => new THREE.Vector3(x, 0, 0)))));
});

test('a flat pane is drawn once; glass with a back behind its front is drawn twice, as before', () => {
  const [flat, box] = [pane(), pane()];
  under(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), flat), new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), box));
  assert.equal(flat.forceSinglePass, true);
  assert.equal(box.forceSinglePass, false);
});

test('light that is only added is drawn once whatever its shape; added over its own depth it is not', () => {
  const add = pane({ blending: THREE.AdditiveBlending, depthWrite: false });
  const deep = pane({ blending: THREE.AdditiveBlending });
  under(new THREE.Mesh(new THREE.SphereGeometry(1), add), new THREE.Mesh(new THREE.SphereGeometry(1), deep));
  assert.equal(add.forceSinglePass, true);
  assert.equal(deep.forceSinglePass, false);
});

test('one shape for which once is not enough speaks for everything in that material, also when it comes later', () => {
  const m = pane();
  const sheet = () => new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
  under(sheet());
  assert.equal(m.forceSinglePass, true);
  under(sheet(), new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m), sheet());
  assert.equal(m.forceSinglePass, false);
  under(sheet());
  assert.equal(m.forceSinglePass, false);
});

test('what its maker wants drawn once stays so, and copies of a flat thing are drawn as ever', () => {
  const [own, copies] = [pane({ forceSinglePass: true }), pane()];
  under(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), own), new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), copies, 3));
  assert.equal(own.forceSinglePass, true);
  assert.equal(copies.forceSinglePass, false);
});

test('copies get a twin of a material that never changes, one for all of them, with its shader changes; single things keep the material', () => {
  const m = new THREE.MeshStandardMaterial({ color: 0x336699, map: new THREE.Texture(), alphaTest: 0.45 });
  m.userData.still = true;
  m.onBeforeCompile = () => {};
  const other = new THREE.MeshStandardMaterial();
  const g = new THREE.BoxGeometry(1, 1, 1);
  const [a, b, single, plain] = [new THREE.InstancedMesh(g, m, 2), new THREE.InstancedMesh(g, m, 5), new THREE.Mesh(g, m), new THREE.InstancedMesh(g, other, 2)];
  under(a, b, single, plain);
  assert.notEqual(a.material, m);
  assert.equal(a.material, b.material);
  assert.equal(a.material, forCopies(m));
  assert.equal(a.material.map, m.map);
  assert.equal(a.material.onBeforeCompile, m.onBeforeCompile);
  assert.equal(single.material, m);
  assert.equal(plain.material, other);
});
