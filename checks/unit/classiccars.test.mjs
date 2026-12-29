// The three cars from the sixties (src/world/classicCars.ts): their fenders cover the wheels, their lamps look out of the paint, their stripes lie on it, and an open one is open.
import * as THREE from 'three';
import assert from 'node:assert/strict';
import test from 'node:test';
import { driveParts, faceSpots } from '../../src/world/carShape.ts';
import { CLASSICS } from '../../src/world/classicCars.ts';

const both = (list) => {
  const g = new THREE.Group();
  for (const p of list) g.add(new THREE.Mesh(p, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
  g.updateMatrixWorld(true);
  return g;
};
const first = (o, from, way) => new THREE.Raycaster(new THREE.Vector3(...from), new THREE.Vector3(...way)).intersectObject(o, true)[0];
/** Its real length, width and height, in metres (the racer's roof is a hand higher here, for his ears). */
const REAL = { cobra: [3.96, 1.73, 1.24], gt40: [4.18, 1.78, 1.08], gt500: [4.75, 1.8, 1.31] };

for (const s of CLASSICS) {
  const parts = driveParts(s, {}, true);
  const paint = both(parts.paint);
  const all = both([...parts.paint, ...parts.glass, ...parts.dark, ...parts.pieces.map((p) => p.g)]);

  test(`${s.name}: every number is a number, and it is as big as the real one`, () => {
    for (const g of [...parts.paint, ...parts.glass, ...parts.dark, ...parts.pieces.map((p) => p.g)]) for (const v of g.attributes.position.array) assert.ok(Number.isFinite(v));
    const size = new THREE.Box3().setFromObject(all).getSize(new THREE.Vector3());
    const [L, W, H] = REAL[s.name];
    assert.ok(Math.abs(size.z - L) < 0.22, `${size.z.toFixed(2)} m long`);
    assert.ok(size.x > W - 0.1 && size.x < W + 0.34, `${size.x.toFixed(2)} m wide with its mirrors`);
    assert.ok(Math.abs(size.y - H) < 0.12, `${size.y.toFixed(2)} m tall`);
  });

  test(`${s.name}: the fenders cover the tyres, and the tyres stand on the road`, () => {
    for (const za of s.axles) for (const dz of [-0.2, 0, 0.2]) for (const x of [s.track - s.wheelW / 2 + 0.02, s.track, s.track + s.wheelW / 2 - 0.02]) {
      const top = first(paint, [x, 3, za + dz], [0, -1, 0]);
      const tyre = s.wheelR + Math.sqrt(s.wheelR ** 2 - dz ** 2);
      assert.ok(top && top.point.y > tyre + 0.005, `a tyre (${tyre.toFixed(2)} m) through the fender (${top?.point.y.toFixed(2)}) at ${x.toFixed(2)}, ${(za + dz).toFixed(2)}`);
    }
    assert.ok(Math.abs(new THREE.Box3().setFromObject(all).min.y) < 0.01);
  });

  test(`${s.name}: its lamps look out of the paint, front and back`, () => {
    for (const face of [1, -1]) {
      const f = faceSpots(s, face);
      const seen = first(paint, [f.x, f.y, face * 5], [0, 0, -face]);
      assert.ok(!seen || (seen.point.z - f.z) * face < 0, `the ${face > 0 ? 'head' : 'tail'} lamp at ${f.z.toFixed(3)} is behind the paint at ${seen?.point.z.toFixed(3)}`);
      assert.ok(seen && (f.z - seen.point.z) * face < 0.16, `the ${face > 0 ? 'head' : 'tail'} lamp hangs ${(face * (f.z - (seen?.point.z ?? 0))).toFixed(2)} m off the car`);
    }
  });

  test(`${s.name}: the stripes lie on the paint`, () => {
    const lines = parts.pieces.filter((p) => p.own && p.color === s.classic.stripe);
    assert.ok(lines.length >= 4, `${lines.length} stripes`);
    let [on, off] = [0, []];
    for (const { g } of lines) {
      const p = g.attributes.position;
      const n = g.attributes.normal;
      for (let i = 0; i < p.count; i += 2) {
        if (n.getY(i) < 0.75) continue; // (the ones on the sills)
        const under = first(paint, [p.getX(i), 3, p.getZ(i)], [0, -1, 0]);
        const lift = p.getY(i) - (under?.point.y ?? -9);
        on++;
        if (lift < 0.0005 || lift > 0.035) off.push(`${lift.toFixed(3)} at ${p.getX(i).toFixed(2)}, ${p.getZ(i).toFixed(2)}`);
      }
    }
    assert.ok(on > 40 && off.length <= on * 0.03, `${off.length} of ${on} spots off the paint: ${off.slice(0, 6).join('; ')}`);
  });
}

test('the roadster is open: nothing over the seats, a floor under them, a screen before them', () => {
  const s = CLASSICS.find((q) => q.classic.roadster);
  const cut = driveParts(s, { open: true }, false);
  const mesh = both([...cut.paint, ...cut.dark, ...cut.glass, ...cut.pieces.filter((p) => !p.own).map((p) => p.g)]);
  for (const x of [-0.4, 0.4]) for (const z of [-0.36, -0.15, 0.05]) {
    assert.ok(!first(mesh, [x, s.sill + 0.14, z], [0, 1, 0]), `something over the seat at ${x}, ${z}`);
    assert.ok(first(mesh, [x, s.sill + 0.14, z], [0, -1, 0]), `no floor at ${x}, ${z}`);
    assert.ok(first(both(cut.glass), [x, s.cab.fb[1] + 0.15, z], [0, 0, 1]), `no screen before ${x}, ${z}`);
  }
});

test('Lou fits: his head under the roof (or over the screen of the open one), his seat over the road', async () => {
  const { solidsOf } = await import('./lib/districts-headless.mjs');
  const out = await solidsOf(['heroSandsAir'], '?map=real', ['world/vehicles.ts']);
  const { driverSeat, buildCar, LOU_TOP } = out.game;
  const ray = new out.THREE.Raycaster();
  for (const s of CLASSICS) {
    const seat = driverSeat(s.name);
    const { group } = buildCar(s.name, 0xffffff, true, true);
    group.updateMatrixWorld(true);
    group.traverse((o) => { if (o.isMesh) o.material.side = out.THREE.DoubleSide; });
    assert.ok(group.userData.wheelRig, 'its wheels turn');
    assert.ok(seat.y > 0, `${s.name}: he sits ${seat.y.toFixed(2)} m over the road`);
    ray.set(new out.THREE.Vector3(seat.x, seat.y + 0.5, seat.z), new out.THREE.Vector3(0, 1, 0));
    const over = ray.intersectObject(group, true)[0];
    if (s.classic.roadster) assert.ok(!over && seat.y + LOU_TOP > s.cab.ft[1] + 0.08, 'he looks over the screen');
    else assert.ok(over && over.point.y > seat.y + LOU_TOP, `${s.name}: the roof is ${(over.point.y - seat.y - LOU_TOP).toFixed(2)} m over his ears`);
  }
});
