// The close-up car bodies: the right size for the car they replace, standing on their wheels, the arches clear of the tyres, the glass above the
// waist, and cheap enough to draw a street full of them.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { BODIES, carShape } from '../../src/world/carShape.ts';

const box = (g) => { g.computeBoundingBox(); return g.boundingBox; };
const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
// length, width and height of the far model each replaces (farCars.ts), metres
const FAR = [[4.5, 1.84, 1.48], [4.7, 1.96, 1.76], [5.35, 2.02, 2.52], [5.55, 2.04, 1.98]];

for (const [look, spec] of BODIES.entries()) {
  test(`${spec.name}: the far model's size, on its wheels`, () => {
    const b = carShape(look);
    const all = new THREE.Box3().union(box(b.paint)).union(box(b.detail));
    assert.ok(Math.abs(all.min.y) < 0.01, `lowest point ${all.min.y.toFixed(3)}`);
    const [len, width, height] = FAR[look];
    assert.ok(Math.abs(all.max.z - all.min.z - len) < 0.2, `length ${(all.max.z - all.min.z).toFixed(2)}`);
    assert.ok(Math.abs(box(b.paint).max.y - height) < 0.12, `height ${box(b.paint).max.y.toFixed(2)}`);
    assert.ok(box(b.paint).max.x * 2 > width - 0.1, 'as wide as the far one');
  });

  test(`${spec.name}: no paint inside a tyre, and the glass is above the waist`, () => {
    const b = carShape(look);
    const p = b.paint.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(p.getX(i)), y = p.getY(i), z = p.getZ(i);
      if (x < spec.track - spec.wheelW / 2) continue;
      for (const za of spec.axles) assert.ok(Math.hypot(z - za, y - spec.wheelR) >= spec.wheelR - 1e-6, `paint in the tyre at ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`);
    }
    assert.ok(box(b.glass).min.y > spec.wheelR * 2 + 0.1, `glass down to ${box(b.glass).min.y.toFixed(2)}`);
  });

  test(`${spec.name}: cheap enough for a street of them, with sound normals and colours`, () => {
    const b = carShape(look);
    assert.ok(tris(b.paint) + tris(b.detail) + tris(b.glass) < 4500, `${tris(b.paint) + tris(b.detail) + tris(b.glass)} triangles`);
    assert.ok(b.detail.attributes.color, 'the unpainted parts carry their own colours');
    for (const g of [b.paint, b.detail, b.glass]) {
      const n = g.attributes.normal;
      for (let i = 0; i < n.count; i++) assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 0.01, 'unit normal');
    }
  });

  test(`${spec.name}: the body faces outward, so its sides are drawn from outside`, () => {
    const p = carShape(look).paint;
    const pos = p.attributes.position, idx = p.index;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    let out = 0, inward = 0;
    for (let i = 0; i < (idx ? idx.count : pos.count); i += 3) {
      a.fromBufferAttribute(pos, idx ? idx.getX(i) : i);
      b.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1);
      c.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2);
      const mid = a.clone().add(b).add(c).divideScalar(3);
      if (Math.abs(mid.x) < spec.track || mid.y > spec.wheelR * 2) continue; // the outer lower sides
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      if (Math.abs(n.x) < Math.abs(n.y) + Math.abs(n.z)) continue;
      if (n.x * mid.x > 0) out++;
      else inward++;
    }
    assert.ok(out > 10 && inward === 0, `outward ${out}, inward ${inward}`);
  });
}

for (const [look, spec] of BODIES.entries()) {
  test(`${spec.name}: every pane of glass faces out of the car`, () => {
    const g = carShape(look).glass;
    if (spec.glassFrom > spec.cab.rb[0]) assert.ok(box(g).min.z > spec.glassFrom - 0.05, `glass in the load space, back to ${box(g).min.z.toFixed(2)}`);
    const pos = g.attributes.position, idx = g.index;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const wrong = [];
    for (let i = 0; i < idx.count; i += 3) {
      a.fromBufferAttribute(pos, idx.getX(i));
      b.fromBufferAttribute(pos, idx.getX(i + 1));
      c.fromBufferAttribute(pos, idx.getX(i + 2));
      const mid = a.clone().add(b).add(c).divideScalar(3);
      const out = mid.clone().sub(new THREE.Vector3(0, 0.9, (spec.cab.rb[0] + spec.cab.fb[0]) / 2));
      const n = b.clone().sub(a).cross(c.clone().sub(a));
      if (n.lengthSq() > 1e-10 && n.dot(out) <= 0) wrong.push(mid.toArray().map((v) => v.toFixed(2)).join(' '));
    }
    assert.equal(wrong.length, 0, `${wrong.length} of ${idx.count / 3} face inward, e.g. ${wrong[0]}`);
  });
}
