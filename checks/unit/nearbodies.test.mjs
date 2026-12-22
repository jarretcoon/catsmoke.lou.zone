// Close to the camera the far car model gives way to the close-up body: the same cars on both sides of the swap, never both and never neither.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { ABOVE_POOLS } from '../../src/world/drawOrder.ts';
import { lampStretch, poseMatrix, stretchZ } from '../../src/world/lifeMath.ts';
import { BODY_M, PER_BODY, SHOWN_FROM, bodyMaterial, createNearBodies, givesWay, hasBody, oneBody, pickBodies, tagFar } from '../../src/world/nearBodies.ts';
import { carShape } from '../../src/world/carShape.ts';
import { createNearCars } from '../../src/world/nearCarDetail.ts';

const car = (x, look = 0, more = {}) => ({ x, y: 0, z: 0, yaw: 0, color: 0xff0000, look, hidden: false, taken: false, src: { live: true }, ...more });
const eye = { x: 0, y: 1.6, z: 0 };
const picked = (p) => p.lists.map((l, k) => l.slice(0, p.n[k]));

test('cars in reach are picked by body kind; far, hidden, taken and unloaded ones are not', () => {
  const cars = [car(5), car(10, 1), car(12, 2), car(BODY_M + 1), car(6, 0, { hidden: true }), car(7, 0, { taken: true }), car(8, 0, { src: { live: false } }), car(9, 4), car(4, 0, { look: undefined })];
  const p = pickBodies(cars, eye);
  assert.deepEqual(picked(p).map((l) => l.map((c) => c.x)), [[5], [10], [], []]); // the van at 12 m has no close body
  assert.deepEqual([...p.reach], [BODY_M, BODY_M, 0, BODY_M]);
});

test('past the cap the reach closes in, so every car beyond it keeps its far body', () => {
  const cars = Array.from({ length: PER_BODY + 10 }, (_, i) => car(2 + i * 0.5));
  const p = pickBodies([...cars].reverse(), eye);
  const [near] = picked(p);
  assert.equal(near.length, PER_BODY);
  for (const c of cars) assert.equal(near.includes(c), c.x < p.reach[0], `car at ${c.x}`);
});

test('picking every frame reuses the same arrays', () => {
  const into = pickBodies([car(5), car(9)], eye);
  const [first] = into.lists;
  assert.equal(pickBodies([car(7)], eye, into), into);
  assert.equal(into.lists[0], first);
  assert.deepEqual(picked(into)[0].map((c) => c.x), [7]);
});

test('the far geometry is marked with its kind and the far material learns to stand aside', () => {
  const g = tagFar(new THREE.BoxGeometry(), 1);
  assert.equal(g.attributes.carLook.count, g.attributes.position.count);
  assert.equal(g.attributes.carLook.getX(0), 2);
  const m = givesWay(new THREE.MeshStandardMaterial());
  const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <project_vertex>', fragmentShader: '' };
  m.onBeforeCompile(shader);
  assert.match(shader.vertexShader, /attribute float carLook/);
  assert.ok(shader.uniforms.nearReach);
  assert.doesNotMatch(shader.vertexShader, /modelMatrix \*/);
  assert.notEqual(m.customProgramCacheKey(), new THREE.MeshStandardMaterial().customProgramCacheKey());
});

test('a car still growing out of its lane keeps its far model: it has no close body yet', () => {
  // districts that fade a car in draw it shrunk and call it hidden below a size; the far shader must use the same size
  for (const f of ['../../src/world/realTraffic.ts', '../../src/world/stripFarTraffic.ts']) {
    const hides = [...fs.readFileSync(new URL(f, import.meta.url), 'utf8').matchAll(/\.hidden = [\w.]+ < ([\d.]+);/g)].map((m) => Number(m[1]));
    assert.deepEqual(hides, [SHOWN_FROM], `${f} hides a fading car below ${hides}`);
  }
  const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <project_vertex>', fragmentShader: '' };
  givesWay(new THREE.MeshStandardMaterial()).onBeforeCompile(shader);
  assert.ok(shader.vertexShader.includes(`length(instanceMatrix[1].xyz) > ${SHOWN_FROM - 0.001}`), 'the far model stands aside only for a car drawn that big');
});

test('the close bodies are drawn only where a car is, in its colour', () => {
  const scene = new THREE.Scene();
  const near = createNearBodies(scene);
  assert.equal(scene.children.length, 3, 'one draw for each of three kinds; the van keeps its far model');
  near.update(eye, [car(5, 1, { color: 0x00ff00 })]);
  const drawn = scene.children.filter((m) => m.count > 0);
  assert.deepEqual(drawn.map((m) => m.name), ['near-car-body-1']);
  const c = new THREE.Color();
  scene.getObjectByName('near-car-body-1').getColorAt(0, c);
  assert.equal(c.getHex(), 0x00ff00);
  near.update(eye, []);
  assert.equal(scene.children.filter((m) => m.count > 0).length, 0);
});

test('one geometry holds paint, trim and glass, and only the paint takes the colour of the car', () => {
  const s = carShape(0), want = [s.paint, s.detail, s.glass].map((g) => (g.index ? g.index.count : g.attributes.position.count));
  const g = oneBody(carShape(0)), part = g.attributes.carPart, colour = g.attributes.color;
  assert.deepEqual([0, 1, 2].map((p) => part.array.filter((v) => v === p).length), want, 'every triangle of the three is there');
  for (let i = 0; i < part.count; i++) if (part.getX(i) === 0) assert.equal(colour.getX(i) * colour.getY(i) * colour.getZ(i), 1, 'paint is white under the tint');
  const blue = [...part.array.keys()].filter((i) => part.getX(i) === 2).map((i) => colour.getZ(i));
  assert.ok(Math.max(...blue) > 4 * Math.min(...blue), 'the glass takes more of the sky towards the roof');
  const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <color_vertex>', fragmentShader: '#include <common>\n#include <roughnessmap_fragment>\n#include <metalnessmap_fragment>\n#include <lights_physical_fragment>' };
  bodyMaterial().onBeforeCompile(shader);
  assert.match(shader.vertexShader, /if \(carPart > 0\.5\) vColor\.rgb = color\.rgb/);
  assert.match(shader.fragmentShader, /material\.clearcoat = 0\.0/);
});

test('the night lamps of a moving car show at its own ends: a longer car gets them stretched out to it', () => {
  // the lamps' shape reaches from 2.22 to 2.30 m ahead of the middle (westKit.ts getCarGeos); noses of the sedan, SUV, van and pickup
  for (const nose of [2.29, 2.42, 2.76, 2.82]) {
    const out = new Float32Array(32);
    poseMatrix(out, 1, 10, 0, 20, Math.PI / 2, 0, 1);
    stretchZ(out, 1, lampStretch(nose));
    const front = new THREE.Vector3(0.62, 0.62, 2.3).applyMatrix4(new THREE.Matrix4().fromArray(out, 16));
    assert.ok(front.x - 10 > nose, `lamp front ${(front.x - 10).toFixed(2)} for a nose at ${nose}`);
    assert.ok(front.x - 10 < nose + 0.12, `lamp front ${(front.x - 10).toFixed(2)} floats ahead of a nose at ${nose}`);
    assert.ok(Math.abs(front.y - 0.62) < 1e-6 && Math.abs(front.z - 19.38) < 1e-5, 'height and side stay');
  }
  assert.equal(lampStretch(2.0), 1);
});

test('the van keeps its far model and the detail over it: its close body is held back', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(hasBody), [true, true, false, true, false]);
  const scene = new THREE.Scene();
  const near = createNearCars(scene);
  assert.ok(scene.getObjectByName('near-car-detail-2'), 'the far van still gets its wheels, lamps and door lines');
  assert.equal(scene.getObjectByName('near-car-detail-0'), undefined, 'a sedan has its whole body instead');
  near.update(new THREE.Vector3(0, 2, 0), [car(8, 2, { kind: 'taxi', color: 0xf2c230 })]);
  assert.equal(scene.getObjectByName('car-taxi-sign').count, 0, 'no taxi sign on a yellow cargo van');
});

test('the close bodies are drawn over the lamp glow, so their wheels are not washed out', () => {
  const scene = new THREE.Scene();
  createNearBodies(scene);
  for (const m of scene.children) assert.ok(m.renderOrder >= ABOVE_POOLS, `${m.name} at ${m.renderOrder}`);
});

/** A stand-in for the body nearModels.ts hands in: the real one needs the drivable car, so a browser. */
const fakeCab = () => {
  const g = new THREE.BoxGeometry(1.7, 1.5, 4.6).toNonIndexed(), n = g.attributes.position.count;
  g.deleteAttribute('uv');
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  g.setAttribute('carPart', new THREE.BufferAttribute(new Float32Array(n), 1));
  return g;
};

test('a cab wears its own body in the same draw, and only a moving car has a driver', () => {
  const scene = new THREE.Scene();
  const near = createNearBodies(scene, { cab: fakeCab });
  assert.equal(scene.children.length, 3, 'no draw more for the cab');
  const mesh = scene.getObjectByName('near-car-body-0'), g = mesh.geometry, body = g.attributes.carBody.array;
  assert.deepEqual([...new Set(body)], [0, 1], 'the saloon and the cab, one after the other');
  assert.equal(body.filter((v) => v === 1).length, 36);
  near.update(eye, [car(5, 0, { kind: 'taxi', manned: true }), car(9, 0, { kind: 'sedan' })]);
  assert.deepEqual([...g.attributes.carShow.array.slice(0, 4)], [1, 1, 0, 0]);
  const c = new THREE.Color();
  mesh.getColorAt(0, c);
  assert.equal(c.getHex(), 0xeb9a1c, 'the yellow of the cab Lou can take');
  const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>\n#include <color_vertex>', fragmentShader: '' };
  mesh.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader, /abs\(carBody - carShow\.x\) > 0\.5/);
  assert.equal(mesh.material.alphaToCoverage, true, 'the glass lets the cabin through without a second draw');
});

test('without the drivable cab a cab keeps the plain body in its own colour', () => {
  const scene = new THREE.Scene();
  const near = createNearBodies(scene);
  near.update(eye, [car(5, 0, { kind: 'taxi', color: 0xf2c230, manned: true })]);
  const mesh = scene.getObjectByName('near-car-body-0'), c = new THREE.Color();
  mesh.getColorAt(0, c);
  assert.equal(c.getHex(), 0xf2c230);
  assert.equal(mesh.geometry.attributes.carShow.getX(0), 0);
});
