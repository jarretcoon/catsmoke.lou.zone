// People of a district who stand or sit (src/districts/stillPeople.ts) and the pool that gives the nearest of them their full body (src/world/closePeople.ts):
// real districts built without a browser, and a few seconds of time run over them.
import assert from 'node:assert/strict';
import test from 'node:test';
import { solidsOf } from './lib/districts-headless.mjs';

const built = await solidsOf(['heroAllure'], '?district=strip&map=real', ['world/closePeople.ts', 'world/builder.ts', 'humanKit.ts', 'districts/stillPeople.ts']);
const { THREE, game } = built;
const { closePeople, viewer, CrowdBatch, DistrictBuilder, stillPeople, crowdLook, POSE } = game;

/** A district of nothing but three people in a row (two on their feet, one on a seat), 10 m apart, with its frame well away from the world's middle. */
function row(id) {
  const scene = new THREE.Scene();
  closePeople.start(scene);
  const b = new DistrictBuilder(scene, { id, origin: { x: 500, z: -300 }, bounds: { minX: 0, maxX: 1000, minZ: -600, maxZ: 0 }, frame: { x: 500, y: 0, z: -300 }, seed: 1 }, true);
  scene.add(b.mount);
  const look = () => crowdLook(() => 0.4, { top: 0x223344 });
  const mesh = stillPeople(b, id, [0, 10, 20].map((x, i) => ({ x, y: 0, z: 0, yaw: 0, pose: i === 1 ? POSE.phone : POSE.free, look: look(), seed: 0.2 * i, tall: i === 2 ? undefined : 0.5 })));
  return { scene, b, mesh };
}
const tick = (b, t) => b.updaters.forEach((f) => f(1 / 30, t));
const at = (mesh, i) => [...mesh.instanceMatrix.array.slice(i * 16 + 12, i * 16 + 15)];
const camera = (x, y, z, to) => {
  const c = new THREE.PerspectiveCamera(50, 1.6, 0.1, 500);
  c.position.set(x, y, z);
  c.lookAt(...to);
  c.updateMatrixWorld(true);
  return c;
};

test('somebody on their feet can be begged from, turns to Lou, and turns back', () => {
  const { b, mesh } = row('beg');
  viewer.cam.set(500, 2, -296);
  viewer.cat.set(502, 0, -300);
  const step = (n) => { for (let k = 0; k < n; k++) tick(b, k / 30); };
  step(2);
  const id = viewer.life.nearest(502, -300, 4);
  assert.ok(id >= 0, 'nobody to beg from');
  const facing = () => Math.atan2(mesh.instanceMatrix.array[8], mesh.instanceMatrix.array[10]);
  assert.ok(Math.abs(facing()) < 1e-6);
  viewer.life.hustle(id, 'Here you go', 1);
  assert.ok(viewer.life.cooling(id));
  step(20);
  assert.ok(Math.abs(facing() - Math.PI / 2) < 0.02, `turned to ${facing()}, Lou is at a quarter turn`);
  step(120);
  assert.ok(Math.abs(facing()) < 1e-6, 'and back to what they were doing');
});

test('a car at speed: whoever does not jump clear is knocked down, and everybody is back at their place after it; the one on a seat stays put', () => {
  const { b, mesh } = row('car');
  viewer.knocks.length = 0;
  const far = [0, 0, 0];
  let t = 0;
  for (const i of [0, 1, 2]) {
    const x = 500 + i * 10;
    viewer.cam.set(x, 2, -296);
    for (let k = 0; k < 30 * 14; k++) {
      const z = -312 + k * 0.4;
      viewer.car = { ...viewer.car, on: z < -270, x, y: 0, z, yaw: 0, speed: 12 };
      viewer.cat.set(x, 0, Math.min(z, -270));
      tick(b, (t += 1 / 30));
      viewer.noises.length = 0; // (main.ts empties it each frame)
      far[i] = Math.max(far[i], Math.hypot(at(mesh, i)[0] - i * 10, at(mesh, i)[2]));
    }
  }
  viewer.car = { ...viewer.car, on: false, speed: 0 };
  assert.ok(viewer.knocks.length >= 1 && viewer.knocks.every((k) => k.by === 'car'), `${viewer.knocks.length} knocked down`);
  assert.ok(far[0] > 0.3 && far[1] > 0.3, `both were moved by it: ${far}`);
  assert.equal(far[2], 0, 'the one on a seat');
  for (const i of [0, 1]) assert.ok(Math.hypot(at(mesh, i)[0] - i * 10, at(mesh, i)[2]) < 0.01, `person ${i} is back at their place, not at ${at(mesh, i)}`);
});

test('the nearest leave their batch for the full body, and go back when the camera leaves', () => {
  const { scene, b, mesh } = row('near');
  tick(b, 0);
  const before = [...mesh.instanceMatrix.array];
  viewer.cam.set(500, 1.6, -296);
  tick(b, 0);
  scene.updateMatrixWorld(true);
  closePeople.update(camera(500, 1.6, -296, [500, 1, -300]));
  assert.equal(closePeople.stats.close, 1);
  assert.equal(mesh.instanceMatrix.array[5], 0, 'still drawn in the batch as well');
  assert.deepEqual(at(mesh, 0), [0, 0, 0], 'their place is still known');
  closePeople.update(camera(500, 1.6, 200, [500, 1, 300]));
  assert.equal(closePeople.stats.close + closePeople.stats.near, 0);
  mesh.instanceMatrix.array.forEach((v, i) => assert.ok(Math.abs(v - before[i]) < 1e-6, `number ${i} did not come back`));
});

test('a place that is unloaded is forgotten', () => {
  const { b } = row('gone');
  const c = camera(0, 1, 0, [0, 1, -1]);
  closePeople.update(c);
  const n = closePeople.stats.batches;
  assert.ok(n > 0);
  b.res.dispose();
  closePeople.update(c);
  assert.equal(closePeople.stats.batches, n - 1);
});

test('a real district: whoever stands at Allure\'s gate is one of them', () => {
  const b = [...built.builders.values()][0];
  let found = 0;
  b.mount.traverse((o) => { if (o.isInstancedMesh && o.geometry.getAttribute('aPart') && o.count) found += o.count; });
  assert.ok(found >= 1);
  assert.ok(CrowdBatch);
});
