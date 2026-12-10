// cloneData (src/geoClone.ts): geometry.clone() without the parametric constructor. Same buffers, same number of random draws (the check pins
// Math.random, and every three.js object takes four numbers for its UUID), and a copy that can be changed without touching the original.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { cloneData } from '../../src/geoClone.ts';

const shapes = {
  box: () => new THREE.BoxGeometry(2, 3, 4, 2, 2, 2),
  sphere: () => new THREE.SphereGeometry(1.5, 12, 8),
  cylinder: () => new THREE.CylinderGeometry(1, 2, 3, 9, 2),
  capsule: () => new THREE.CapsuleGeometry(0.5, 1, 4, 8),
  torus: () => new THREE.TorusGeometry(2, 0.4, 6, 12),
  plane: () => new THREE.PlaneGeometry(5, 5, 3, 3),
  extrude: () => new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(2, 0), new THREE.Vector2(1, 2)]), { depth: 1 }),
  merged: () => {
    const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.5), 3));
    g.addGroup(0, 6, 0);
    g.computeBoundingSphere();
    return g;
  },
};

const same = (a, b) => {
  assert.deepEqual(Object.keys(a.attributes), Object.keys(b.attributes));
  for (const k of Object.keys(a.attributes)) {
    const x = a.attributes[k], y = b.attributes[k];
    assert.equal(x.array.constructor, y.array.constructor, k);
    assert.equal(x.itemSize, y.itemSize, k);
    assert.equal(x.normalized, y.normalized, k);
    assert.deepEqual(Array.from(x.array), Array.from(y.array), k);
  }
  assert.equal(!!a.index, !!b.index);
  if (a.index) {
    assert.equal(a.index.array.constructor, b.index.array.constructor);
    assert.deepEqual(Array.from(a.index.array), Array.from(b.index.array));
  }
  assert.deepEqual(a.groups, b.groups);
  assert.deepEqual(a.drawRange, b.drawRange);
  assert.equal(a.name, b.name);
  assert.deepEqual(a.userData, b.userData);
  assert.deepEqual(a.boundingBox, b.boundingBox);
  assert.deepEqual(a.boundingSphere, b.boundingSphere);
};

for (const [name, make] of Object.entries(shapes)) {
  test(`${name}: the same buffers as clone(), a plain BufferGeometry, nothing shared with the original`, () => {
    const src = make();
    src.computeBoundingBox();
    const viaClone = src.clone();
    const viaData = cloneData(src);
    same(viaClone, viaData);
    assert.equal(viaData.constructor, THREE.BufferGeometry);
    assert.notEqual(viaData.attributes.position.array, src.attributes.position.array, 'a copy, not the same array');
    // the game moves the copy (applyMatrix4) and leaves the original: moving this one must not move that one
    const before = Array.from(src.attributes.position.array);
    viaData.applyMatrix4(new THREE.Matrix4().makeTranslation(5, 6, 7));
    assert.deepEqual(Array.from(src.attributes.position.array), before);
    assert.notDeepEqual(Array.from(viaData.attributes.position.array), before);
  });
}

test('one object made, like clone(): the same number of Math.random draws, so a seeded stream runs on identically', () => {
  const src = new THREE.SphereGeometry(1, 8, 6);
  const count = (fn) => {
    const real = Math.random;
    let n = 0;
    Math.random = () => (n++, 0.5);
    try {
      fn();
    } finally {
      Math.random = real;
    }
    return n;
  };
  assert.equal(count(() => cloneData(src)), count(() => src.clone()));
  assert.ok(count(() => cloneData(src)) > 0, 'the check really sees the UUID draws');
});

test('it never runs the source class\'s constructor (clone() does, and for a sphere that builds a default 32 x 16 one first)', () => {
  // counted, not timed
  let built = 0;
  class Spy extends THREE.BufferGeometry {
    constructor() {
      super();
      built++;
    }
  }
  const src = new Spy();
  src.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  built = 0;
  cloneData(src);
  assert.equal(built, 0);
  src.clone();
  assert.equal(built, 1, 'three.js does call the constructor of the source\'s class');
});
