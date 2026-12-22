// Traffic drives where the paint is: on a bend, every lane point lies inside its own painted lane. The paint is a texture whose v is the offset
// in metres from the drawn centre line (mesh.ts sweep), so the test reads v off the road's own triangles under each lane point.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildDistrict } from '../../src/world/roadGen.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';

const way = (id, pts, nodes, tags = {}, cls = 'primary') => ({ id, k: 'road', cls, pts, nodes, tags: { oneway: 'yes', lanes: '3', ...tags } });
const input = (ways) => ({ sets: [{ id: 's', chunks: [{ ways, nodes: [] }] }], ground: { y: () => 0 } });

/** The painted offset (uv v) under (x, z) on one of the way's road parts, or null when the point is off its asphalt. */
function paintAt(d, wayId, x, z) {
  for (const p of d.parts) {
    if (p.entity.split('#')[0] !== `way/${wayId}` || !p.material.startsWith('road/')) continue;
    const v = p.positions;
    for (let i = 0; i < p.indices.length; i += 3) {
      const [a, b, c] = [p.indices[i], p.indices[i + 1], p.indices[i + 2]];
      const den = (v[b * 3 + 2] - v[c * 3 + 2]) * (v[a * 3] - v[c * 3]) + (v[c * 3] - v[b * 3]) * (v[a * 3 + 2] - v[c * 3 + 2]);
      if (Math.abs(den) < 1e-9) continue;
      const k = ((v[b * 3 + 2] - v[c * 3 + 2]) * (x - v[c * 3]) + (v[c * 3] - v[b * 3]) * (z - v[c * 3 + 2])) / den;
      const l = ((v[c * 3 + 2] - v[a * 3 + 2]) * (x - v[c * 3]) + (v[a * 3] - v[c * 3]) * (z - v[c * 3 + 2])) / den;
      if (k < -0.01 || l < -0.01 || k + l > 1.01) continue;
      return k * p.uvs[a * 2 + 1] + l * p.uvs[b * 2 + 1] + (1 - k - l) * p.uvs[c * 2 + 1];
    }
  }
  return null;
}

/** Every lane point, and the middle of every step, read against the paint. `middle(way, lane name)` is where that lane's middle is painted. */
function held(ways, middle) {
  const d = buildDistrict({ id: 't', ...input(ways), origin: { x: 0, z: 0 } });
  const lanes = pathsOf(input(ways)).lanes;
  let points = 0;
  for (const lane of lanes) {
    const [id, name] = [Number(lane.id.split('/')[1].split('@')[0]), lane.id.split('/')[2]];
    const want = middle(ways.find((w) => w.id === id), name);
    const p = lane.points;
    for (let i = 0; i < p.length; i += 2) {
      const spots = [[p[i], p[i + 1]]];
      if (i + 2 < p.length) spots.push([(p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2]);
      for (const [x, z] of spots) {
        const at = paintAt(d, id, x, z);
        assert.ok(at !== null, `${lane.id} leaves the asphalt at ${x}, ${z}`);
        assert.ok(Math.abs(at - want) < 0.15, `${lane.id} at ${x}, ${z} is ${(at - want).toFixed(2)} m off its lane's middle`);
        points++;
      }
    }
  }
  return { lanes, points };
}

// lanes are 3.66 m; +k counts from the right edge forward, -k from the left edge back
const middleOf = (w, name) => {
  const n = Number(w.tags.lanes);
  const k = Number(name.slice(5));
  const i = name[4] === '+' ? k : n - 1 - k;
  return -(n * 3.66) / 2 + (i + 0.5) * 3.66;
};

test('L1 a one-way bend and an S: every lane point is in the middle of its own painted lane', () => {
  const r = held([way(1, [[0, 0], [90, 0], [160, 40], [200, 110], [280, 130], [370, 130]], [1, 2, 3, 4, 5, 6])], middleOf);
  assert.equal(r.lanes.length, 3);
  assert.ok(r.points > 60, `${r.points} points: the bends were not rounded`);
});

test('L2 a two-way bend, both directions', () => {
  const r = held([way(1, [[0, 0], [100, 0], [180, 50], [260, 140]], [1, 2, 3, 4], { oneway: 'no', lanes: '4' })], middleOf);
  assert.equal(r.lanes.length, 4);
});

test('L3 a bend shared by two ways, and a road that flares into a wider one', () => {
  held([way(1, [[0, 0], [100, 0]], [1, 2]), way(2, [[100, 0], [180, 40], [260, 40]], [2, 3, 4])], middleOf);
  held([way(1, [[0, 0], [100, 0]], [1, 2]), way(2, [[100, 0], [220, 0]], [2, 3], { lanes: '5' })], middleOf);
});

test('L4 lane ends at a junction stay where the map has them, heading the same way, though the road bends just before', () => {
  const bent = way(1, [[0, 0], [100, 0], [180, 40]], [1, 2, 3]);
  const cross = way(2, [[180, -60], [180, 40], [180, 140]], [4, 3, 5], {}, 'tertiary');
  const straight = way(1, [[100, 0], [180, 40]], [2, 3]); // the last straight alone: what the lane end must still match
  const end = (ways) => pathsOf(input(ways)).lanes.filter((l) => l.id.startsWith('way/1/')).map((l) => l.points.slice(-4));
  const [curved, plain] = [end([bent, cross]), end([straight, cross])];
  curved.forEach((q, i) => {
    assert.ok(Math.hypot(q[2] - plain[i][2], q[3] - plain[i][3]) < 0.01, `lane ${i} ends at ${q.slice(2)}, not ${plain[i].slice(2)}`);
    const turn = Math.atan2(q[3] - q[1], q[2] - q[0]) - Math.atan2(plain[i][3] - plain[i][1], plain[i][2] - plain[i][0]);
    assert.ok(Math.abs(turn) < 0.01, `lane ${i} arrives ${turn} rad off`);
  });
});

test('L5 a signal on a bend holds it: the road goes through the node the map has', () => {
  const ways = [way(1, [[0, 0], [100, 0], [180, 40]], [1, 2, 3])];
  const withSignal = { sets: [{ id: 's', chunks: [{ ways, nodes: [{ id: 2, x: 100, z: 0, tags: { highway: 'traffic_signals' } }] }] }], ground: { y: () => 0 } };
  for (const l of pathsOf(withSignal).lanes) assert.equal(l.points.length, 6, `${l.id} was rounded through its signal`);
});
