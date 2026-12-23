// The far plate's numbers (src/realMap/plateMath.ts): when an old plate still covers the screen, and how the far world is split over two frames.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { layersOf } from '../../src/streaming/partCull.ts';
import { covers, EARLIER_M, firstHalf, MOST_SLICES, plateSize, slicesFor } from '../../src/realMap/plateMath.ts';

const W = 1920;
const H = 1080;
const tanY = Math.tan(THREE.MathUtils.degToRad(28));
const tanX = (tanY * W) / H;
const size = plateSize(W, H);
const wide = [(tanX * size.width) / W, (tanY * size.height) / H];
const turn = (yaw, pitch) => {
  const e = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(pitch), THREE.MathUtils.degToRad(yaw), 0, 'YXZ')).elements;
  return [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]];
};
const ok = (yaw, pitch) => covers(turn(yaw, pitch), tanX, tanY, ...wide);

test('the plate adds whole pixels on each side', () => {
  assert.equal(size.width - 2 * size.padX, W);
  assert.equal(size.height - 2 * size.padY, H);
});

test('a plate covers the screen as it was drawn and after a small turn, not after a large one or from behind', () => {
  for (const [yaw, pitch] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [1.5, 1.5]]) assert.ok(ok(yaw, pitch), `${yaw} ${pitch}`);
  for (const [yaw, pitch] of [[8, 0], [-8, 0], [0, 8], [90, 0], [180, 0]]) assert.ok(!ok(yaw, pitch), `${yaw} ${pitch}`);
});

test('the plate starts near enough that no turn it allows opens a gap to the near pass', () => {
  let yaw = 0;
  while (ok(yaw + 0.05, 0)) yaw += 0.05;
  const side = Math.atan(tanX);
  // a point at the side of the screen on the near pass's last plane, and its depth when the plate was drawn
  const depth = (305 / Math.cos(side)) * Math.cos(side + THREE.MathUtils.degToRad(yaw));
  assert.ok(depth > 295 - EARLIER_M, `at ${yaw.toFixed(1)} degrees the plate would have to start at ${depth.toFixed(0)} m`);
});

test('the first half takes about its share', () => {
  assert.equal(firstHalf([10, 10, 10, 10], 0.5), 2);
  assert.equal(firstHalf([], 0.5), 0);
  assert.equal(firstHalf([10, 10], 0), 0);
  assert.equal(firstHalf([10, 10], 1), 2);
});

test('a calm camera gets a plate in more slices, a quick one in two as ever', () => {
  assert.equal(slicesFor(0, 0), MOST_SLICES);
  assert.equal(slicesFor(0.05, 0.1), MOST_SLICES); // a walk
  assert.equal(slicesFor(0.19, 0), 3); // 19 mph at 45 frames a second
  assert.equal(slicesFor(0.6, 0), 2);
  assert.equal(slicesFor(0, 1), 2);
  assert.equal(slicesFor(50, 180), 2);
});

test('solid and see-through are told apart, and nothing see-through hangs on what is called solid', () => {
  const mesh = (name, transparent, ...children) => {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent }));
    m.name = name;
    m.add(...children);
    return m;
  };
  const root = new THREE.Group().add(mesh('wall', false), mesh('shop', false, mesh('window', true)), mesh('glass', true, mesh('frame', false)), mesh('house', false, mesh('door', false)));
  const clear = [];
  const solid = [];
  layersOf(root, clear, solid);
  assert.deepEqual(clear.map((o) => o.name), ['window', 'glass']);
  assert.deepEqual(solid.map((o) => o.name).sort(), ['door', 'house', 'wall']);
});
