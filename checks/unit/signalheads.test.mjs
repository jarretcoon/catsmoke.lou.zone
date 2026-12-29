// The traffic lights of the map's roads can be seen: every light on the Strip was drawn inside its own black box once (0.17 m from the middle of a box
// 0.175 m deep), and a two-way street had lights for one of its two directions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildDistrict } from '../../src/world/roadgen/build.ts';
import { SIGNAL_HEAD } from '../../src/world/roadgen/signals.ts';
import { createFurniture } from '../../src/world/roadKit.ts';
import { signalState } from '../../src/world/signalTime.ts';

const chunk = (f) => JSON.parse(readFileSync(new URL(`../../data/osm/chunks/${f}`, import.meta.url), 'utf8'));
const res = { geometry: (g) => g, material: (m) => m, texture: (t) => t };
/** Does the ray from a to b go through a triangle of the mesh before it arrives? */
const covered = (m, a, b) => {
  const d = b.map((v, i) => v - a[i]);
  const p = m.positions;
  const at = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  for (let i = 0; i < m.indices.length; i += 3) {
    const [q, r, s] = [at(m.indices[i]), at(m.indices[i + 1]), at(m.indices[i + 2])];
    const [e1, e2, o] = [r.map((v, k) => v - q[k]), s.map((v, k) => v - q[k]), a.map((v, k) => v - q[k])];
    const h = cross(d, e2);
    const det = dot(e1, h);
    if (Math.abs(det) < 1e-9) continue;
    const u = dot(o, h) / det;
    const c = cross(o, e1);
    const v = dot(d, c) / det;
    const t = dot(e2, c) / det;
    if (u >= 0 && v >= 0 && u + v <= 1 && t > 0 && t < 0.9999) return true;
  }
  return false;
};

for (const [name, file] of [['the Strip', 'strip/e+00_n+02.json'], ['downtown', 'downtown/e+01_n+04.json']])
  test(`${name}: a driver sees every light of every signal, from both sides of a two-way street, and one of the three is lit`, () => {
    const c = chunk(file);
    const [x0, z0] = [Math.min(...c.nodes.map((n) => n.x)), Math.min(...c.nodes.map((n) => n.z))];
    const cut = c.bounds ?? [x0, z0, Math.max(...c.nodes.map((n) => n.x)), Math.max(...c.nodes.map((n) => n.z))];
    const d = buildDistrict({ id: 'lights', sets: [{ id: 'a', chunks: [c] }], cut, ground: { y: () => 0 }, origin: { x: x0, z: z0 } });
    const masts = d.entities.filter((e) => e.kind === 'signal');
    assert.ok(masts.length > 10, `${masts.length} masts`);
    const boxes = new Map(d.parts.filter((p) => p.material === 'signal').map((p) => [p.entity, p]));
    const f = createFurniture(d, res);
    const lens = f.meshes.find((m) => m.name === 'road:lens').geometry;
    const [pos, normal] = [lens.getAttribute('position'), lens.getAttribute('normal')];
    const per = pos.count / (masts.reduce((n, e) => n + (e.both ? 2 : 1), 0) * 9);
    assert.equal(per % 1, 0);
    f.update(12);
    const color = lens.getAttribute('color');
    let i = 0;
    for (const e of masts)
      for (const [n] of e.heads.entries())
        for (const way of e.both ? [1, -1] : [1]) {
          const on = [];
          for (const c2 of ['r', 'y', 'g']) {
            const m = [pos.getX(i), pos.getY(i), pos.getZ(i)];
            const [fx, fz] = [e.face[0] * way, e.face[1] * way];
            assert.ok(Math.abs(normal.getX(i) * fx + normal.getZ(i) * fz) > 0.99, `${e.id} faces its drivers`);
            const eye = [m[0] + fx * 25, m[1] - 4, m[2] + fz * 25];
            assert.ok(!covered(boxes.get(e.id), eye, m), `${e.id}: the ${c2} light of head ${n} is behind its own box`);
            if (Math.max(color.getX(i), color.getY(i), color.getZ(i)) > 0.6) on.push(c2);
            i += per;
          }
          assert.deepEqual(on, [signalState(e.phase, 12, e.stages[n])], `${e.id} head ${n}`);
        }
    assert.ok(SIGNAL_HEAD.face > SIGNAL_HEAD.deep / 2);
  });
