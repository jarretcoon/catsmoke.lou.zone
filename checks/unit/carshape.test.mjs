// The close-up car bodies: the right size for the car they replace, standing on their wheels, the arches clear of the tyres, the glass above the
// waist, and cheap enough to draw a street full of them.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { BODIES, CAB_BODY, COUPE_BODY, CROSSOVER_BODY, CRUISER_BODY, cabinBack, carShape, driveParts, faceSpots, flankPatch, lampSpots, roofOver, screenAt } from '../../src/world/carShape.ts';
import { placeLamp, poseMatrix } from '../../src/world/lifeMath.ts';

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

/** The box round the close body's own lamp of one colour, on the car's left, at the front or the back. */
function ownLamp(look, hex, front) {
  const g = carShape(look).detail, p = g.attributes.position, c = g.attributes.color, want = new THREE.Color(hex), b = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    if (v.x > 0 && v.z > 0 === front && Math.abs(c.getX(i) - want.r) + Math.abs(c.getY(i) - want.g) + Math.abs(c.getZ(i) - want.b) < 1e-4) b.expandByPoint(v);
  }
  return b;
}

/** The box a lit lamp of traffic covers: the corners of `src` (the shared shape) put where `spot` says, on a car at the origin. */
function litBox(src, spot) {
  const m = new Float32Array(16);
  poseMatrix(m, 0, 0, 0, 0, 0, 0, 1);
  placeLamp(m, 0, spot);
  const mat = new THREE.Matrix4().fromArray(m), b = new THREE.Box3();
  for (let k = 0; k < 8; k++) b.expandByPoint(new THREE.Vector3(k & 1 ? src.max.x : src.min.x, k & 2 ? src.max.y : src.min.y, k & 4 ? src.max.z : src.min.z).applyMatrix4(mat));
  return b;
}

/** Flush with the body's own lamp and no farther out; up to 7 cm of it may run inward over the face (the two-lamp shape keeps one width). */
const within = (own, lit) => {
  const room = own.clone().expandByScalar(0.012);
  room.min.x -= 0.058;
  return room.containsBox(lit);
};

for (const [look, spec] of BODIES.entries()) {
  test(`${spec.name}: the lamps traffic lights up sit on the body's own lamps, not out in the air`, () => {
    const spots = lampSpots(look);
    const unit = new THREE.Box3(new THREE.Vector3(-0.1, -0.075, -0.05), new THREE.Vector3(0.1, 0.075, 0.05)); // the turn signal's shape
    const pair = new THREE.Box3(new THREE.Vector3(0.45, 0.55, 2.22), new THREE.Vector3(0.79, 0.69, 2.3)); // the left one of the two-lamp shape
    for (const [name, lit, own] of [
      ['front signal', litBox(unit, spots.turnFront), ownLamp(look, 0xd8861c, true)],
      ['rear signal', litBox(unit, spots.turnRear), ownLamp(look, 0xb5121a, false)],
      ['head lamp', litBox(pair, spots.head), ownLamp(look, 0xeef3f8, true)],
    ]) assert.ok(within(own, lit), `${name} at ${JSON.stringify(lit)} outside ${JSON.stringify(own)}`);
    // the tail shape is turned round to face back: in its own frame the car's back is +z
    const own = ownLamp(look, 0xb5121a, false), lit = litBox(pair, spots.tail);
    const turned = new THREE.Box3(new THREE.Vector3(-lit.max.x, lit.min.y, -lit.max.z), new THREE.Vector3(-lit.min.x, lit.max.y, -lit.min.z));
    turned.min.x = lit.min.x; turned.max.x = lit.max.x; // the pair is the same on both sides
    assert.ok(within(own, turned), `brake lamp at ${JSON.stringify(turned)} outside ${JSON.stringify(own)}`);
  });
}

// the car Lou takes is cut from the same body: nothing may lie across the cabin he sits in, and the outside stays the street car's
for (const spec of [...BODIES, CAB_BODY, CRUISER_BODY, COUPE_BODY, CROSSOVER_BODY]) {
  test(`${spec.name}, cut open: a roof over the driver and nothing between it and the floor`, () => {
    const cut = driveParts(spec, { open: true }, false);
    const mesh = new THREE.Group();
    for (const g of [...cut.paint, ...cut.dark, ...cut.glass]) mesh.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
    mesh.updateMatrixWorld(true);
    const from = Math.max(cabinBack(spec) + spec.rear + 0.2, spec.cab.ft[0] - 0.9), to = spec.cab.ft[0];
    for (const z of [from, (from + to) / 2, to]) for (const x of [-0.42, 0, 0.42]) {
      const hits = new THREE.Raycaster(new THREE.Vector3(x, spec.sill + 0.12, z), new THREE.Vector3(0, 1, 0)).intersectObject(mesh, true).map((h) => h.point.y);
      assert.ok(hits.length, `no roof over ${x} ${z.toFixed(2)}`);
      assert.ok(Math.min(...hits) > roofOver(spec, z) - 0.09, `something at ${Math.min(...hits).toFixed(2)} m over the seats at ${x} ${z.toFixed(2)}`);
      const down = new THREE.Raycaster(new THREE.Vector3(x, spec.sill + 0.12, z), new THREE.Vector3(0, -1, 0)).intersectObject(mesh, true);
      assert.ok(down.length, `no floor under ${x} ${z.toFixed(2)}`);
    }
  });

  test(`${spec.name}, taken: its wheels are left out for ones that turn, its lamps lie on its face, and the screen leans back`, () => {
    const still = driveParts(spec, {}, true), turning = driveParts(spec, {}, false);
    assert.ok(still.pieces.length > turning.pieces.length + 40, 'four wheels fewer');
    for (const { g } of turning.pieces) assert.ok(box(g).min.y > 0.05, 'nothing of a wheel left on the road');
    assert.equal(still.dark.length, 0, 'a closed car has no cabin');
    const paint = new THREE.Box3();
    for (const g of still.paint) paint.union(box(g));
    const [nose, tail] = [faceSpots(spec, 1), faceSpots(spec, -1)];
    assert.ok(nose.z > paint.max.z && nose.z < paint.max.z + 0.03, `head lamp ${(nose.z - paint.max.z).toFixed(3)} m off the nose`);
    assert.ok(tail.z < paint.min.z && tail.z > paint.min.z - 0.03, `tail lamp ${(paint.min.z - tail.z).toFixed(3)} m off the tail`);
    const mid = (spec.cab.fb[1] + spec.cab.ft[1]) / 2;
    assert.ok(screenAt(spec, mid, 1) < spec.cab.fb[0] && screenAt(spec, mid, 1) > spec.cab.ft[0]);
  });
}

test('a two-tone body: the doors and the roof in the second colour, and lettering that lies on the doors', () => {
  const cut = driveParts(CRUISER_BODY, { twoTone: true }, true);
  assert.ok(cut.second.length === 3, `${cut.second.length} parts in the second colour`);
  const both = new THREE.Group();
  for (const g of [...cut.second, ...cut.paint]) both.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
  both.updateMatrixWorld(true);
  const patch = flankPatch(CRUISER_BODY, 1, -0.98, 0.98, 0.75, 1.0, 0.01, 16, 3).attributes.position;
  for (let i = 0; i < patch.count; i++) {
    const [x, y, z] = [patch.getX(i), patch.getY(i), patch.getZ(i)];
    const hit = new THREE.Raycaster(new THREE.Vector3(3, y, z), new THREE.Vector3(-1, 0, 0)).intersectObject(both, true)[0];
    assert.ok(hit && x > hit.point.x && x < hit.point.x + 0.035, `at ${y.toFixed(2)} ${z.toFixed(2)} the lettering is ${(x - (hit?.point.x ?? 0)).toFixed(3)} m off the paint`);
  }
});
