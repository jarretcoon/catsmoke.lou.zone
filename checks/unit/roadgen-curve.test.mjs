// The shape of the roads (curve.ts, corners.ts): bends are arcs, a narrow road flares into a wider one, streets meet in rounded corners, and the
// nodes where roads join stay where the map has them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildDistrict } from '../../src/world/roadGen.ts';
import { CURVE_DEV_M, CURVE_STEP_DEG, carriedOn, rounded } from '../../src/world/roadgen/curve.ts';
import { foldCorners, linesOf, parseRoadKey } from '../../src/world/roadKit.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';

const way = (id, pts, nodes, tags = {}, cls = 'primary') => ({ id, k: 'road', cls, pts, nodes, tags: { oneway: 'yes', lanes: '2', ...tags } });
const input = (ways) => ({ sets: [{ id: 's', chunks: [{ ways, nodes: [] }] }], ground: { y: () => 0 } });
const build = (ways) => buildDistrict({ id: 't', ...input(ways), origin: { x: 0, z: 0 } });

const turns = (pts) => pts.slice(1, -1).map((b, i) => {
  const [a, c] = [pts[i], pts[i + 2]];
  const u = [b[0] - a[0], b[1] - a[1]];
  const v = [c[0] - b[0], c[1] - b[1]];
  return (Math.acos(Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)))) * 180) / Math.PI;
});
const off = (p, pts) => Math.min(...pts.slice(1).map((b, i) => {
  const a = pts[i];
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
}));

test('R1 a bend becomes an arc: no step turns more than the arc step, and the line stays within CURVE_DEV_M of the map', () => {
  const pts = [[0, 0], [100, 0], [180, 40], [260, 120]];
  const c = rounded(pts, { half: 3.66 });
  assert.ok(c.pts.length > pts.length);
  assert.ok(Math.max(...turns(c.pts)) <= CURVE_STEP_DEG + 0.01, `a kink of ${Math.max(...turns(c.pts))} degrees is left`);
  for (const p of c.pts) assert.ok(off(p, pts) <= CURVE_DEV_M + 1e-6);
  assert.deepEqual([c.pts[0], c.pts.at(-1)], [pts[0], pts.at(-1)]);
  for (let i = 1; i < c.t.length; i++) assert.ok(c.t[i] > c.t[i - 1], 'the node index rises along the line');
});

test('R2 a corner tighter than the road is wide, and a held node, stay as mapped', () => {
  const sharp = [[0, 0], [40, 0], [40, 40]];
  assert.deepEqual(rounded(sharp, { half: 11 }).pts, sharp);
  const bend = [[0, 0], [100, 0], [180, 40]];
  assert.deepEqual(rounded(bend, { half: 3.66 }, (i) => i === 1).pts, bend);
});

test('R3 two ways end to end round their shared bend once, each drawing its half, and meet exactly', () => {
  const a = way(1, [[0, 0], [100, 0]], [10, 11]);
  const b = way(2, [[100, 0], [180, 40]], [11, 12]);
  const ends = carriedOn([a, b], () => 3.66);
  const [ca, cb] = [rounded(a.pts, ends.get(1)), rounded(b.pts, ends.get(2))];
  assert.ok(Math.hypot(ca.pts.at(-1)[0] - cb.pts[0][0], ca.pts.at(-1)[1] - cb.pts[0][1]) < 1e-6);
  assert.ok(Math.max(...turns([...ca.pts, ...cb.pts.slice(1)])) <= CURVE_STEP_DEG + 0.01);
});

test('R4 a narrow road spreads to meet the wider one it carries on into, without moving its lanes', () => {
  const narrow = way(1, [[0, 0], [100, 0]], [10, 11], { lanes: '3' });
  const wide = way(2, [[100, 0], [200, 0]], [11, 12], { lanes: '5' });
  const widthAt = (d, x) => {
    const zs = d.parts.filter((p) => p.entity === 'way/1' && p.material.startsWith('road/')).flatMap((p) => {
      const out = [];
      for (let i = 0; i < p.positions.length; i += 3) if (Math.abs(p.positions[i] - x) < 0.5) out.push(p.positions[i + 2]);
      return out;
    });
    return Math.max(...zs) - Math.min(...zs);
  };
  const d = build([narrow, wide]);
  assert.ok(Math.abs(widthAt(d, 100) - 5 * 3.66) < 0.01, `at the join the road is ${widthAt(d, 100)} m`);
  assert.ok(Math.abs(widthAt(d, 0) - 3 * 3.66) < 0.01, `away from the join it is ${widthAt(d, 0)} m`);
  for (const l of pathsOf(input([narrow, wide])).lanes.filter((l) => l.id.startsWith('way/1/'))) {
    for (let i = 1; i < l.points.length; i += 2) assert.ok([0, 3.66].some((z) => Math.abs(Math.abs(l.points[i]) - z) < 0.01), `${l.id} moved to z ${l.points[i]}`);
  }
});

test('R5 two streets that cross get a rounded corner in each quarter, with its curb and walk', () => {
  const east = way(1, [[-60, 0], [0, 0], [60, 0]], [1, 2, 3], {}, 'tertiary');
  const north = way(2, [[0, 60], [0, 0], [0, -60]], [4, 2, 5], {}, 'tertiary');
  const d = build([east, north]);
  const corners = d.entities.filter((e) => e.kind === 'corner');
  assert.equal(corners.length, 4);
  for (const c of corners) for (const m of ['corner', 'curb', 'sidewalk']) assert.ok(d.parts.some((p) => p.entity === c.id && p.material === m), `${c.id} has no ${m}`);
  // the curb return stays outside both carriageways
  for (const p of d.parts.filter((p) => p.material === 'curb' && p.entity.includes('/corner#'))) {
    for (let i = 0; i < p.positions.length; i += 3) assert.ok(Math.abs(p.positions[i]) >= 3.66 - 0.01 && Math.abs(p.positions[i + 2]) >= 3.66 - 0.01);
  }
});

test('R6 a turn lane in town has curbs, not a freeway shoulder', () => {
  const link = way(1, [[0, 0], [80, 0]], [1, 2], { lanes: '1' }, 'primary_link');
  const d = build([link]);
  assert.ok(!d.parts.some((p) => p.material === 'shoulder'));
  assert.ok(d.parts.some((p) => p.material === 'curb'));
});

test('R7 no corner is drawn into the median of a dual carriageway', () => {
  const eastbound = way(1, [[-150, 0], [0, 0], [150, 0]], [1, 2, 3], { name: 'Wide Boulevard' });
  const westbound = way(3, [[150, -16], [0, -16], [-150, -16]], [6, 7, 8], { name: 'Wide Boulevard' });
  const cross = way(2, [[0, 60], [0, 0], [0, -16], [0, -76]], [4, 2, 7, 5], {}, 'tertiary');
  const d = build([eastbound, westbound, cross]);
  assert.equal(d.entities.find((e) => e.id === 'way/1').prim, 'P9');
  const corners = d.entities.filter((e) => e.kind === 'corner');
  assert.equal(corners.length, 4);
  for (const c of corners) assert.ok(c.at[2] > 0 || c.at[2] < -16, `${c.id} stands in the median at z ${c.at[2]}`);
});

test('R8 curb returns are drawn with a road mesh, between its painted lines, so they cost no draw of their own', () => {
  const d = build([way(1, [[-60, 0], [0, 0], [60, 0]], [1, 2, 3], { lanes: '3' }, 'tertiary'), way(2, [[0, 60], [0, 0], [0, -60]], [4, 2, 5], { lanes: '3' }, 'tertiary')]);
  const by = new Map();
  for (const p of d.parts) (by.get(p.material) ?? by.set(p.material, []).get(p.material)).push(p);
  const before = by.size;
  foldCorners(by);
  assert.equal(by.size, before - 1);
  for (const [name, parts] of by) {
    for (const p of parts.filter((q) => q.entity.includes('/corner#') && name.startsWith('road/'))) {
      for (let i = 1; i < p.uvs.length; i += 2) assert.ok(linesOf(parseRoadKey(name)).every((l) => Math.abs(l.o - p.uvs[i]) > 0.25), `a corner samples the paint at ${p.uvs[i]}`);
    }
  }
  assert.ok([...by].some(([name, parts]) => name.startsWith('road/') && parts.some((p) => p.entity.includes('/corner#'))));
});
