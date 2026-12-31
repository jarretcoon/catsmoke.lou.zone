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

/** A district with a thing that has moved since it was last placed. */
function moved(x, more) {
  const d = district(x, more);
  d.go = () => (d.m.position.y += 5);
  d.placed = () => d.m.matrixWorld.elements[13] === d.m.position.y;
  return d;
}

test('while a frame is drawn only what it can show is placed anew: what the far pass sees, and what is near on any side', () => {
  const [ahead, near, behind, off] = [moved(2000), moved(-200), moved(-2000), moved(-700)];
  const all = [ahead, near, behind, off];
  const scene = new THREE.Scene().add(...all.map((d) => d.mount));
  const cull = setUp(...all);
  measureAll(cull, 4);
  const camera = new THREE.PerspectiveCamera(56, 1.6, 295, 12000);
  camera.lookAt(1, 0, 0);
  camera.updateMatrixWorld(true);
  const frame = () => {
    for (const d of all) d.go();
    cull.hideUnseen(camera);
    cull.withRest(0, 0, 330, () => scene.updateMatrixWorld());
    cull.show();
    return all.map((d) => d.placed());
  };
  assert.deepEqual(frame(), [true, true, false, false]);
  // he turns round
  camera.lookAt(-1, 0, 0);
  camera.updateMatrixWorld(true);
  assert.deepEqual(frame(), [false, true, true, true]);
  // whoever asks outside of the drawing gets the truth, and so does everybody with the saving switched off
  for (const d of all) d.go();
  scene.updateMatrixWorld();
  assert.ok(all.every((d) => d.placed()));
  cull.restOn = false;
  assert.deepEqual(frame(), [true, true, true, true]);
});

test('what moves in a district nobody sees is followed all the same, so the district comes into the picture with it', () => {
  const train = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 2), new THREE.MeshBasicMaterial());
  train.userData.dynamic = true;
  train.position.x = -3000;
  const line = district(-3000, [train]);
  const scene = new THREE.Scene().add(line.mount);
  const cull = setUp(line);
  measureAll(cull, 1);
  const camera = new THREE.PerspectiveCamera(56, 1.6, 295, 12000);
  camera.lookAt(1, 0, 0);
  camera.updateMatrixWorld(true);
  let shown = false;
  const frame = () => {
    cull.hideUnseen(camera);
    shown = line.mount.visible;
    cull.withRest(0, 0, 330, () => scene.updateMatrixWorld());
    cull.show();
    cull.measure();
  };
  frame();
  assert.equal(shown, false);
  train.position.x = 2000;
  frame();
  frame();
  assert.equal(shown, true);
  assert.equal(train.matrixWorld.elements[12], 2000);
});

test('a district that has gone is placed by three itself again', () => {
  const d = moved(5000);
  const cull = setUp(d);
  cull.delete(d.mount);
  assert.equal(d.mount.updateMatrixWorld, THREE.Object3D.prototype.updateMatrixWorld);
});

test('a district far off in which nothing moves is placed only in every fourth frame; one that starts to move, one that comes into view and one beside him are placed at once', () => {
  const still = district(2000);
  const wheel = moved(2300);
  const beside = moved(20);
  const all = [still, wheel, beside];
  const scene = new THREE.Scene().add(...all.map((d) => d.mount));
  const cull = setUp(...all);
  measureAll(cull, 3);
  const camera = new THREE.PerspectiveCamera(56, 1.6, 295, 12000);
  const look = (x) => { camera.lookAt(x, 0, 0); camera.updateMatrixWorld(true); };
  look(1);
  let placed = 0;
  const real = still.m.updateMatrixWorld;
  still.m.updateMatrixWorld = function (force) { placed++; real.call(this, force); };
  const frame = () => {
    cull.hideUnseen(camera);
    cull.withRest(0, 0, 330, () => scene.updateMatrixWorld());
    cull.show();
  };
  for (let i = 0; i < 40; i++) frame();
  assert.ok(placed >= 9 && placed <= 12, `placed ${placed} times in 40 frames`);
  // the wheel starts: four frames later at most it is where it is in every frame
  for (let i = 0; i < 4; i++) { wheel.go(); beside.go(); frame(); assert.ok(beside.placed()); }
  for (let i = 0; i < 60; i++) { wheel.go(); frame(); assert.ok(wheel.placed(), `frame ${i}`); }
  // out of sight it is left alone, and back in sight it is right from the first frame on
  look(-1);
  for (let i = 0; i < 90; i++) { wheel.go(); frame(); }
  assert.ok(!wheel.placed());
  look(1);
  frame();
  assert.ok(wheel.placed());
});
