// Where a street cuts through a median (src/districts/stripClip.ts clipSteps) the brick ends along the street's edge, whatever the angle: it used to end by
// whole slices of 60 cm, a little stair at the crossings of the big streets (12-31).
import assert from 'node:assert/strict';
import test from 'node:test';
import { clipAcross } from '../../src/districts/stripClip.ts';

/** A strip in the generator's layout: two vertices a section, the sections at `xs`, from z0 to z1. */
const strip = (id, material, y, xs, z0, z1) => {
  const pos = xs.flatMap((x) => [x, y, z0, x, y, z1]);
  const idx = xs.slice(1).flatMap((_, i) => [0, 2, 1, 1, 2, 3].map((o) => i * 2 + o));
  return { id, material, positions: new Float32Array(pos), uvs: new Float32Array((pos.length / 3) * 2), indices: Uint32Array.from(idx) };
};
const covered = (parts, x, z) => parts.some((p) => {
  for (let i = 0; i < p.indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [p.positions[p.indices[i + k] * 3], p.positions[p.indices[i + k] * 3 + 2]]);
    const side = (q, r) => (r[0] - q[0]) * (z - q[1]) - (r[1] - q[1]) * (x - q[0]);
    const [u, v, w] = [side(a, b), side(b, c), side(c, a)];
    if (Math.abs(u + v + w) > 1e-7 && ((u >= -1e-6 && v >= -1e-6 && w >= -1e-6) || (u <= 1e-6 && v <= 1e-6 && w <= 1e-6))) return true;
  }
  return false;
});

test('a median ends along the edge of the street that cuts through it, straight across or slanting', () => {
  for (const slant of [0, 3, 8, 20, 35]) {
    const t = Math.tan((slant * Math.PI) / 180);
    const HALF = 7;
    // a street 14 m wide, along z, leaning over by `slant` degrees; the median runs along x, 5 m wide
    const road = strip('way/2/road', 'road/P9/one/3', 0, [-HALF, HALF], -40, 40);
    for (let i = 0; i < road.positions.length; i += 3) road.positions[i] += road.positions[i + 2] * t;
    const d = { entities: [], parts: [road, strip('way/1/median', 'median', 0.15, [-60, 60], -2.5, 2.5)] };
    const left = clipAcross(d).parts.filter((p) => p.material === 'median' || p.material === 'curb');
    let [bare, over, all] = [0, 0, 0];
    for (let x = -14; x <= 14; x += 0.031) for (let z = -2.1; z <= 2.1; z += 0.17) {
      const depth = (Math.abs(x - z * t) - HALF) * Math.cos((slant * Math.PI) / 180); // how far outside the street
      if (Math.abs(depth) < 0.17) continue; // (a slice of 7 cm, and how deep in a street a point has to be to count)
      all++;
      const on = covered(left, x, z);
      if (depth > 0 && !on) bare++;
      if (depth < 0 && on) over++;
    }
    assert.ok(all > 18000);
    assert.equal(bare, 0, `${slant} degrees: ${bare} bare points beside the street`);
    assert.equal(over, 0, `${slant} degrees: ${over} points of brick in the street`);
  }
});
