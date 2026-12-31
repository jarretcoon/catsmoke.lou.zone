// What stands on the flat roofs (src/world/roofPlant.ts) and the tiles of the hipped ones (buildingTrim.ts hipRoof): faces that look outward, each showing one
// tile of its picture, and clay tiles whose courses run along the eave.
import assert from 'node:assert/strict';
import test from 'node:test';
import { addPlant } from '../../src/world/roofPlant.ts';
import { rooftopPlant } from '../../src/world/stripGround.ts';
import { hipRoof } from '../../src/world/buildingTrim.ts';

const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const triangles = (p) => Array.from({ length: p.idx.length / 3 }, (_, i) => p.idx.slice(i * 3, i * 3 + 3).map((v) => ({ at: p.pos.slice(v * 3, v * 3 + 3), n: p.nrm.slice(v * 3, v * 3 + 3), uv: p.uv.slice(v * 2, v * 2 + 2) })));

test('every kind of equipment is a closed box that looks outward, and no face shows two tiles of the picture', () => {
  for (const kind of ['bulkhead', 'duct', 'tower', 'unit']) for (const [w, d] of [[4, 1.6], [1.6, 4], [3, 3]]) {
    const parts = new Map();
    addPlant(parts, { x: 5, z: -7, w, h: 1.2, d, color: 0, kind }, 10, [1, 1, 1]);
    assert.deepEqual([...parts.keys()], ['plant']);
    let area = 0;
    for (const t of triangles(parts.get('plant'))) {
      const c = cross(sub(t[1].at, t[0].at), sub(t[2].at, t[0].at));
      area += Math.hypot(...c) / 2;
      assert.ok(dot(c, t[0].n) > 0, `${kind}: a face wound inward`);
      const mid = [0, 1, 2].map((k) => (t[0].at[k] + t[1].at[k] + t[2].at[k]) / 3);
      assert.ok(dot(t[0].n, sub(mid, [5, 10.6, -7])) > 0, `${kind}: a face that looks inward`);
      assert.equal(new Set(t.map((q) => Math.floor(q.uv[0] * 4))).size, 1, `${kind}: a face over two tiles`);
      assert.ok(t.every((q) => q.uv.every((v) => v > 0 && v < 1)));
    }
    assert.ok(Math.abs(area - (2 * (w + d) * 1.2 + w * d)) < 1e-6, `${kind}: four walls and a lid`);
  }
  const parts = new Map();
  addPlant(parts, { x: 0, z: 0, w: 1, h: 1, d: 1, color: 0, kind: 'cap' }, 0, [1, 1, 1]);
  assert.equal(parts.size, 0, 'the fan is in the picture of the unit');
});

test('big roofs carry all four kinds, inside its walls', () => {
  const ring = [[0, 0], [80, 0], [80, 60], [0, 60]];
  const all = ['a', 'b', 'c', 'd'].flatMap((seed) => rooftopPlant(ring, [], seed));
  assert.deepEqual([...new Set(all.map((q) => q.kind))].sort(), ['bulkhead', 'cap', 'duct', 'tower', 'unit']);
  assert.ok(all.every((q) => q.x - q.w / 2 > 0 && q.x + q.w / 2 < 80 && q.z - q.d / 2 > 0 && q.z + q.d / 2 < 60));
});

test('the clay tiles lie in metres, their courses along the eave', () => {
  const parts = new Map();
  hipRoof(parts, [[0, 0], [14, 0], [14, 9], [0, 9]], 3, 0xaa5533);
  let slopes = 0;
  for (const t of triangles(parts.get('tiles'))) {
    if (t[0].n[1] < 0.5 || t[0].n[1] > 0.999) continue;
    slopes++;
    for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) {
      const [m, uv] = [Math.hypot(...sub(a.at, b.at)), Math.hypot(...sub(a.uv, b.uv))];
      assert.ok(Math.abs(m - uv) < 0.02 * m + 0.01, `an edge of ${m.toFixed(2)} m is ${uv.toFixed(2)} m of tiles`);
      if (Math.abs(a.at[1] - b.at[1]) < 1e-6) assert.ok(Math.abs(a.uv[1] - b.uv[1]) < 1e-6, 'a course that climbs');
    }
  }
  assert.ok(slopes >= 6, `${slopes} slopes`);
});
