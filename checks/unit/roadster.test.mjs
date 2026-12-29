// The new Tesla Roadster (src/world/roadster.ts): as big as the real one, its fenders over its wheels, its lamps on the paint, and room for Lou under the glass.
import * as THREE from 'three';
import assert from 'node:assert/strict';
import test from 'node:test';
import { ROADSTER, THRUSTERS, WING_AT, roadsterCabin, roadsterLamp, roadsterPanels, roadsterWheel, roadsterWing } from '../../src/world/roadster.ts';

const solid = (list, side = THREE.DoubleSide) => {
  const g = new THREE.Group();
  for (const p of list) g.add(new THREE.Mesh(p, new THREE.MeshBasicMaterial({ side })));
  g.updateMatrixWorld(true);
  return g;
};
const first = (o, from, way) => new THREE.Raycaster(new THREE.Vector3(...from), new THREE.Vector3(...way)).intersectObject(o, true)[0];
const P = roadsterPanels(true);
const every = [...P.paint, ...P.dark, ...P.glass, ...P.hollow, ...P.copper];

test('every number is a number, every part can be lit, and it is as big as the real one', () => {
  for (const g of every) {
    assert.ok(g.attributes.normal, 'a part without normals is black');
    for (const v of g.attributes.position.array) assert.ok(Number.isFinite(v));
  }
  const size = new THREE.Box3().setFromObject(solid(every)).getSize(new THREE.Vector3());
  assert.ok(size.z > 4.0 && size.z < 4.5, `${size.z.toFixed(2)} m long`);
  assert.ok(size.x > 1.95 && size.x < 2.12, `${size.x.toFixed(2)} m wide`);
  assert.ok(size.y > 1.0 && size.y < 1.3, `${size.y.toFixed(2)} m tall`);
  assert.ok(Math.abs(ROADSTER.front - ROADSTER.rear - 2.825) < 0.06, 'its wheelbase');
});

test('its panels look outward: from above and from the sides the paint is seen, not the inside of it', () => {
  const seen = solid(P.paint, THREE.FrontSide);
  const any = solid(P.paint);
  let [looked, inside] = [0, []];
  const look = (from, way) => {
    const a = first(any, from, way);
    if (!a) return;
    if (from[1] < 1 && [ROADSTER.front, ROADSTER.rear].some((h) => Math.hypot(from[2] - h, from[1] - ROADSTER.wheelR) < 0.46)) return; // (in through the wheel's arch)
    looked++;
    const b = first(seen, from, way);
    if (!b || b.distance - a.distance > 0.02) inside.push(from.map((v) => v.toFixed(2)).join());
  };
  for (let z = -1.85; z <= 2.05; z += 0.13) {
    for (let x = -0.9; x <= 0.9; x += 0.15) look([x, 3, z], [0, -1, 0]);
    for (const y of [0.45, 0.6, 0.75]) for (const k of [1, -1]) look([k * 3, y, z], [-k, 0, 0]);
  }
  assert.ok(looked > 250, `${looked} looks`);
  assert.equal(inside.length, 0, `${inside.length} of ${looked} see the back of the paint: ${inside.slice(0, 8).join('; ')}`);
});

test('the fenders cover the tyres, and the tyres stand on the road', () => {
  const paint = solid([...P.paint, ...P.glass]);
  const tyre = new THREE.Box3().setFromBufferAttribute(roadsterWheel(1).attributes.position);
  assert.ok(Math.abs(tyre.min.y + ROADSTER.wheelR) < 0.012, `${tyre.min.y.toFixed(3)}`);
  for (const za of [ROADSTER.front, ROADSTER.rear]) for (const dz of [-0.2, 0, 0.2]) for (const x of [ROADSTER.track + tyre.min.x + 0.03, ROADSTER.track]) {
    const top = first(paint, [x, 3, za + dz], [0, -1, 0]);
    const h = ROADSTER.wheelR + Math.sqrt(ROADSTER.wheelR ** 2 - dz ** 2);
    assert.ok(top && top.point.y > h + 0.004, `a tyre (${h.toFixed(2)} m) through the fender (${top?.point.y.toFixed(2)}) at ${x.toFixed(2)}, ${(za + dz).toFixed(2)}`);
  }
});

test('the headlamps lie on the slope of the fenders, over the paint and their dark pane', () => {
  const under = solid([...P.paint, ...P.dark]);
  const [c, u, v] = roadsterLamp();
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) {
    const p = [0, 1, 2].map((i) => c[i] + a * u[i] + b * v[i]);
    const hit = first(under, [p[0], 3, p[2]], [0, -1, 0]);
    const lift = p[1] - (hit?.point.y ?? -9);
    assert.ok(lift > 0.001 && lift < 0.04, `${lift.toFixed(3)} m over the paint at ${p.map((q) => q.toFixed(2)).join()}`);
  }
});

test('there is room under the glass for his seat, his ears and the yoke, and the wing clears the deck', () => {
  const glass = solid([...P.glass, ...P.paint]);
  const cabin = roadsterCabin();
  const inside = new THREE.Box3().setFromObject(solid([...cabin.light, ...cabin.dark]));
  assert.ok(inside.min.x > -0.95 && inside.max.x < 0.95 && inside.min.y > 0.1);
  const roof = first(glass, [0.42, 0.5, -0.2], [0, 1, 0]);
  assert.ok(roof && roof.point.y > 1.02, `${roof?.point.y.toFixed(2)} m to the glass over his head`);
  const wing = new THREE.Box3().setFromBufferAttribute(roadsterWing().paint.attributes.position).translate(new THREE.Vector3(...WING_AT));
  assert.ok(wing.min.z > -2.4 && wing.max.y < 1.3, 'at the tail, no higher than the roof');
});

test('its thrusters blow from both sides, front and back, so that it is carried level', () => {
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) assert.ok(THRUSTERS.some((t) => t.kind === 'lift' && t.at[0] * sx > 0 && t.at[2] * sz > 0), `none at ${sx}, ${sz}`);
});
