// The hipped roofs of the houses (src/world/buildingTrim.ts addHouse): whatever the house's outline, the roof covers it once, without a hole and without one
// slope lying over another (where two wings met, the ridge of one used to fold back over the other and left a gap you could see into).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { addHouse } from '../../src/world/buildingTrim.ts';
import { inRing, ringArea } from '../../src/world/buildingGen.ts';

const H = 3.05;
const slopes = (o) => {
  const parts = new Map();
  addHouse(parts, o, H, { roof: 0xaa5533 }, () => 0.5);
  const p = parts.get('tiles');
  assert.ok(p.pos.every(Number.isFinite));
  return Array.from({ length: p.idx.length / 3 }, (_, i) => [0, 1, 2].map((k) => p.pos.slice(p.idx[i * 3 + k] * 3, p.idx[i * 3 + k] * 3 + 3))).filter((t) => t.every((q) => q[1] > H - 0.25));
};
/** The roof's heights over a point: none is a hole, two far apart is one slope over another. */
const over = (roof, x, z) => roof.flatMap(([a, b, c]) => {
  const s = (p, q) => (q[0] - p[0]) * (z - p[2]) - (q[2] - p[2]) * (x - p[0]);
  const [u, v, w] = [s(a, b), s(b, c), s(c, a)];
  const d = u + v + w;
  return Math.abs(d) > 1e-6 && ((u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0)) ? [(v * a[1] + w * b[1] + u * c[1]) / d] : [];
});

test('a cross, a T, an L with a thin wing and a Z are covered once, and rise to a ridge', () => {
  for (const [name, o] of Object.entries({
    box: [[0, 0], [14, 0], [14, 9], [0, 9]],
    L: [[0, 0], [16, 0], [16, 13], [9, 13], [9, 17], [0, 17]],
    T: [[0, 0], [18, 0], [18, 8], [12, 8], [12, 15], [6, 15], [6, 8], [0, 8]],
    cross: [[5, 0], [10, 0], [10, 6], [16, 6], [16, 11], [10, 11], [10, 17], [5, 17], [5, 11], [0, 11], [0, 6], [5, 6]],
    Z: [[0, 0], [9, 0], [9, 7], [15, 7], [15, 16], [7, 16], [7, 8], [0, 8]],
  })) {
    const ring = ringArea(o) < 0 ? [...o].reverse() : o;
    const roof = slopes(ring);
    for (let x = 0.13; x < 18; x += 0.4) for (let z = 0.17; z < 18; z += 0.4) {
      if (!inRing([x, z], ring)) continue;
      const y = over(roof, x, z);
      assert.ok(y.length, `${name}: a hole at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      assert.ok(Math.max(...y) - Math.min(...y) < 0.12, `${name}: two slopes over ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
    assert.ok(Math.max(...roof.flat().map((q) => q[1])) > H + 0.9, `${name}: flat`);
  }
});

test('the real houses north of the Strip: less than one part in a thousand is open or covered twice', () => {
  let [all, wrong] = [0, 0];
  const seen = new Set();
  for (const f of fs.readdirSync('data/osm/areas/strat').filter((q) => /^e.*json$/.test(q))) for (const a of JSON.parse(fs.readFileSync(`data/osm/areas/strat/${f}`, 'utf8')).areas) {
    if (a.k !== 'building' || seen.has(a.id) || !['yes', 'house', 'detached', 'residential'].includes(a.cls)) continue;
    seen.add(a.id);
    const m2 = ringArea(a.polys[0].o);
    if (Math.abs(m2) < 60 || Math.abs(m2) > 430) continue;
    const o = m2 < 0 ? [...a.polys[0].o].reverse() : a.polys[0].o;
    const roof = slopes(o);
    const [xs, zs] = [o.map((p) => p[0]), o.map((p) => p[1])];
    for (let x = Math.min(...xs) + 0.2; x < Math.max(...xs); x += 0.9) for (let z = Math.min(...zs) + 0.2; z < Math.max(...zs); z += 0.9) {
      if (!inRing([x, z], o)) continue;
      const y = over(roof, x, z);
      all++;
      if (!y.length || Math.max(...y) - Math.min(...y) > 0.12) wrong++;
    }
  }
  assert.ok(all > 1e5, `${all} points`);
  assert.ok(wrong / all < 1e-3, `${wrong} of ${all}`);
});
