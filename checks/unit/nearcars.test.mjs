// The close-up detail drawn over the plain car models (src/world/nearCarDetail.ts): which cars get it, and where it sits on each.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import * as N from '../../src/world/nearCarDetail.ts';

const car = (x, over = {}) => ({ x, y: 0, z: 0, yaw: 0, look: 0, hidden: false, taken: false, src: { live: true }, ...over });
const names = (p) => p.lists.map((l, k) => l.slice(0, p.n[k]).map((c) => c.x));

test('only cars that are there, drawn, near and of a known look get the detail', () => {
  const cars = [car(1), car(2, { hidden: true }), car(3, { taken: true }), car(4, { src: { live: false } }), car(5, { look: undefined }), car(N.NEAR_M + 1), car(6, { look: 4 })];
  const picked = N.pickNear(cars, { x: 0, y: 2, z: 0 });
  assert.equal(picked.lists.length, N.LOOKS);
  assert.deepEqual(names(picked)[0], [1]);
  assert.deepEqual(names(picked)[4], [6]);
  assert.equal(names(picked).flat().length, 2);
});

test('a full car park: the nearest of a look are kept, up to the cap', () => {
  const cars = Array.from({ length: N.PER_LOOK + 10 }, (_, i) => car(0.5 * (N.PER_LOOK + 10 - i)));
  const [sedans] = names(N.pickNear(cars, { x: 0, y: 2, z: 0 }));
  assert.equal(sedans.length, N.PER_LOOK);
  assert.equal(Math.max(...sedans), 0.5 * N.PER_LOOK);
});

test('every look has mirrors past the body, a plate past each end, and stays small', () => {
  for (let look = 0; look < N.LOOKS; look++) {
    const s = N.SPECS[look];
    const g = N.detailGeometry(look);
    g.computeBoundingBox();
    const b = g.boundingBox;
    assert.ok(b.max.x > s.side + 0.1 && b.max.x < s.side + 0.3, `look ${look}: mirrors, ${b.max.x} against a side at ${s.side}`);
    assert.ok(Math.abs(b.max.x + b.min.x) < 0.01, `look ${look}: both sides`);
    assert.ok(b.max.z > s.nose && b.max.z < s.nose + 0.03, `look ${look}: front plate, ${b.max.z} against a nose at ${s.nose}`);
    assert.ok(b.min.z < s.tail && b.min.z > s.tail - 0.03, `look ${look}: rear plate, ${b.min.z} against a tail at ${s.tail}`);
    assert.ok(b.min.y > 0 && b.max.y < s.roof + 0.05, `look ${look}: ${b.min.y}..${b.max.y}`);
    const n = g.attributes.position.count;
    assert.ok(n < 700, `look ${look}: ${n} vertices`);
    assert.equal(g.attributes.color.count, n);
  }
});

test('the faces on a side wall point outward', () => {
  for (let look = 0; look < N.LOOKS; look++) {
    const g = N.detailGeometry(look).toNonIndexed();
    const p = g.attributes.position, nrm = g.attributes.normal;
    for (let i = 0; i < p.count; i += 3) {
      const nx = nrm.getX(i);
      if (Math.abs(nx) < 0.9) continue;
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
      // a door line, a handle or a hub lies on the wall: it has to be seen from outside (boxes, the mirrors, have both faces)
      if (Math.abs(Math.abs(x) - N.SPECS[look].side - 0.006) < 0.001) assert.ok(x * nx > 0, `look ${look}: a face at x ${x.toFixed(3)} looks inward`);
    }
  }
});

test('every taxi close enough carries a roof sign, on its roof; other cars and box-built taxis do not', () => {
  const scene = new THREE.Scene();
  const near = N.createNearCars(scene);
  const taxi = (x, over = {}) => car(x, { kind: 'taxi', color: 0xf2c230, ...over });
  near.update(new THREE.Vector3(0, 2, 0), [taxi(10), taxi(N.SIGN_M + 5), taxi(12, { look: 4 }), car(8, { kind: 'sedan', color: 0xffffff }), taxi(14, { hidden: true })]);
  const sign = scene.getObjectByName('car-taxi-sign');
  assert.equal(sign.count, 1);
  const m = new THREE.Matrix4();
  sign.getMatrixAt(0, m);
  const at = new THREE.Vector3().setFromMatrixPosition(m);
  assert.ok(Math.abs(at.x - 10) < 1e-6 && at.y > 1.4 && at.y < 1.55, `${at.x} ${at.y}`);
  near.update(new THREE.Vector3(0, 2, 0), []);
  assert.equal(sign.count, 0);
});

test('the sign is small, coloured and reads from both ends', () => {
  const g = N.taxiSignGeometry();
  g.computeBoundingBox();
  const b = g.boundingBox;
  assert.ok(Math.abs(b.min.y) < 0.01 && b.max.y < 0.3 && b.max.x < 0.4, `${b.min.y} ${b.max.y} ${b.max.x}`);
  assert.ok(Math.abs(b.max.z + b.min.z) < 0.01, 'letters front and back');
  assert.ok(g.attributes.color && g.attributes.position.count < 600, `${g.attributes.position.count} vertices`);
});
