// The true-size Strip's paint (stripPaint.ts): stop lines at the signals, turn arrows from the map's `turn:lanes`, red curbs, and no lane lines
// inside a signalised junction.
import test from 'node:test';
import assert from 'node:assert/strict';

const { buildDistrict } = await import('../../src/world/roadGen.ts');
const { pathsOf } = await import('../../src/world/roadgen/paths.ts');
const { signalJunctions } = await import('../../src/world/roadgen/junctions.ts');
const { laneCentres, parseRoadKey } = await import('../../src/world/roadKit.ts');
const { lanePaint, arrowShapes, turnsOf, entersAt, redCurbs, gutters, manholes } = await import('../../src/districts/stripPaint.ts');

const ground = { y: () => 0 };
const way = (id, pts, nodes, tags, cls = 'primary') => ({ id, pts, nodes, tags: { highway: cls, ...tags }, k: 'road', cls });
// a three-lane one-way road running east into a signalised crossing of two streets
const ways = [
  way(1, [[-120, 0], [0, 0]], [1, 2], { oneway: 'yes', lanes: '3', 'turn:lanes': 'left|through|through;right' }),
  way(2, [[0, 0], [120, 0]], [2, 3], { oneway: 'yes', lanes: '3' }),
  way(3, [[0, 90], [0, 0], [0, -90]], [4, 2, 5], { lanes: '4' }, 'secondary'),
];
const nodes = [{ id: 2, x: 0, z: 0, tags: { highway: 'traffic_signals' } }];
const input = { sets: [{ id: 's', chunks: [{ ways, nodes }] }], ground, origin: { x: 0, z: 0 } };
const lanes = pathsOf(input).lanes;
const junctions = signalJunctions(ways, nodes);
const box = [-500, -500, 500, 500];

const points = (tris) => {
  const out = [];
  for (let i = 0; i + 1 < tris.length; i += 2) out.push([tris[i], tris[i + 1]]);
  return out;
};

test('P1 a signalised crossing is found, and only where a signal is', () => {
  assert.equal(junctions.length, 1);
  assert.ok(junctions[0].r >= 7 && junctions[0].r < 12, `radius ${junctions[0].r}`);
  assert.equal(signalJunctions(ways, []).length, 0);
});

test('P2 every lane coming in gets a stop line short of the crossing road, and arrows its turns; lanes going out get nothing', () => {
  const tris = lanePaint(lanes, ways, nodes, box);
  const west = points(tris).filter(([x, z]) => x < -junctions[0].r && Math.abs(z) < 6);
  assert.ok(west.length > 20);
  assert.equal(points(tris).filter(([x, z]) => x > 0.5 && Math.abs(z) < 6).length, 0);
  const nearest = Math.max(...west.map(([x]) => x));
  assert.ok(nearest > -junctions[0].r - 2.5 && nearest <= -junctions[0].r - 1, `the stop line is at x ${nearest}`);
  // the left lane (z < 0 when heading east) has an arrow head reaching further left than the middle lane's
  const at = (z0, z1) => west.filter(([x, z]) => x < nearest - 3 && z > z0 && z < z1);
  assert.ok(Math.min(...at(-6, -1.8).map(([, z]) => z)) < -4, 'no left arrow in the left lane');
  assert.ok(Math.max(...at(1.8, 6).map(([, z]) => z)) > 4, 'no right arrow in the right lane');
});

test('P3 every triangle of paint faces up', () => {
  const t = lanePaint(lanes, ways, nodes, box);
  for (let i = 0; i < t.length; i += 6) assert.ok((t[i + 3] - t[i + 1]) * (t[i + 4] - t[i]) - (t[i + 2] - t[i]) * (t[i + 5] - t[i + 1]) > 0, `triangle ${i / 6}`);
});

test('P4 no second stop line where a crossing is already painted, and the arrows keep behind it', () => {
  const taken = [{ x: -16, z: 0, yaw: 0, w: 3 }];
  const before = Math.max(...points(lanePaint(lanes, ways, nodes, box)).filter(([, z]) => Math.abs(z) < 1.5).map(([x]) => x));
  const after = Math.max(...points(lanePaint(lanes, ways, nodes, box, taken)).filter(([, z]) => Math.abs(z) < 1.5).map(([x]) => x));
  assert.ok(after < -17 && after < before, `${before} then ${after}`);
});

test('P8 an approach the map cuts short just before the junction still gets its arrows and stop line', () => {
  const cut = [way(11, [[-120, 0], [-12, 0]], [11, 12], { oneway: 'yes', lanes: '3' }), way(12, [[-12, 0], [0, 0]], [12, 2], { oneway: 'yes', lanes: '3', 'turn:lanes': 'left|through|through;right' }), ways[1], ways[2]];
  const all = pathsOf({ ...input, sets: [{ id: 's', chunks: [{ ways: cut, nodes }] }] }).lanes;
  const xs = points(lanePaint(all, cut, nodes, box)).filter(([x, z]) => x < -junctions[0].r && Math.abs(z) < 6).map(([x]) => x);
  assert.ok(Math.max(...xs) <= -junctions[0].r - 1 && Math.min(...xs) < -30, `${Math.min(...xs)} to ${Math.max(...xs)}`);
});

test('P5 the turn words of the map', () => {
  assert.deepEqual(turnsOf('through;right'), ['through', 'right']);
  assert.deepEqual(turnsOf('slight_left'), ['through']);
  assert.deepEqual(turnsOf('reverse'), ['left']);
  assert.deepEqual(turnsOf('none'), []);
  assert.deepEqual(turnsOf(''), []);
  assert.equal(arrowShapes(['left']).length, 3);
  assert.ok(Math.abs(entersAt([-60, 0, 60, 0], [{ x: 0, z: 0, r: 10 }]) - 50) < 1e-6);
  assert.ok(Math.abs(entersAt([-60, 5, 60, 5], [{ x: 0, z: 0, r: 10 }]) - 50) < 1e-6, 'a lane off the middle stops on the same line');
  assert.equal(entersAt([0, 0, 60, 0], [{ x: 0, z: 0, r: 10 }]), null);
});

test('P6 inside a signalised junction the road is plain: no painted stretch has its middle in it', () => {
  const d = buildDistrict({ id: 'p6', ...input });
  let painted = 0;
  for (const p of d.parts.filter((q) => q.material.startsWith('road/'))) {
    for (let t = 0; t < p.indices.length; t += 3) {
      const v = [0, 1, 2].map((k) => p.indices[t + k] * 3);
      const x = v.reduce((s, i) => s + p.positions[i], 0) / 3;
      const z = v.reduce((s, i) => s + p.positions[i + 2], 0) / 3;
      painted++;
      assert.ok(Math.hypot(x, z) > junctions[0].r - 4, `paint at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  assert.ok(painted > 0);
});

test('P7 the curbs painted red are the Boulevard\'s, face and lip, and stop where the spots do', () => {
  const spot = (x, k, run = 'way/9/road|1') => ({ x, y: 0, z: 5.02, ux: 1, uz: 0, nx: 0, nz: 1, w: 2, post: true, run, k });
  const named = [way(9, [[0, 0], [30, 0]], [1, 2], { name: 'South Las Vegas Boulevard' })]; // the map's own name for it
  const red = redCurbs([spot(0, 0), spot(2, 1), spot(9, 5)], named, 0.02);
  assert.equal(red.length, 4 * 9);
  for (let i = 0; i < red.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((o) => red.slice(i + o, i + o + 3));
    const [e, f] = [b.map((v, k) => v - a[k]), c.map((v, k) => v - a[k])];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    // the lip looks up, the face looks at the road (towards -z here)
    assert.ok(n[1] > 1e-6 || n[2] < -1e-6, `triangle ${i / 9} looks ${n}`);
  }
  assert.equal(redCurbs([spot(0, 0), spot(2, 1)], [way(9, [[0, 0], [30, 0]], [1, 2], { name: 'Harmon Avenue' })], 0.02).length, 0);
});

test('S1 the wheel tracks and oil are worn into the middle of each lane, whatever the number of lanes', () => {
  const at = (name) => laneCentres(parseRoadKey(name)).map((o) => +o.toFixed(2)).sort((a, b) => a - b);
  assert.deepEqual(at('road/P9/one/3'), [-3.66, 0, 3.66]);
  assert.deepEqual(at('road/P10/two/4'), [-5.49, -1.83, 1.83, 5.49]);
  assert.deepEqual(at('road/P10/two-turn/5'), [-7.32, -3.66, 0, 3.66, 7.32]);
});

test('S2 the gutter lies flat on the road inside the curb, faces up', () => {
  const spot = (x, k) => ({ x, y: 1, z: 5.02, ux: 1, uz: 0, nx: 0, nz: 1, w: 2, post: true, run: 'way/9/road|1', k });
  const g = gutters([spot(0, 0), spot(2, 1), spot(9, 5)], 0.02);
  assert.equal(g.length, 2 * 9);
  for (let i = 0; i < g.length; i += 3) assert.ok(g[i + 2] <= 5.0001 && g[i + 2] >= 4.54 && Math.abs(g[i + 1] - 1.01) < 1e-9);
  for (let i = 0; i < g.length; i += 9) assert.ok((g[i + 5] - g[i + 2]) * (g[i + 6] - g[i]) - (g[i + 3] - g[i]) * (g[i + 8] - g[i + 2]) > 0);
});

test('S3 manhole covers sit inside a lane, each in one tile only', () => {
  const all = manholes(lanes, box);
  assert.ok(all.length > 0 && all.length % 6 === 0);
  const left = manholes(lanes, [-500, -500, 0, 500]);
  const right = manholes(lanes, [0, -500, 500, 500]);
  assert.equal(left.length + right.length, all.length);
});

test('S4 a tactile plate stands just off the road at each end of a marked crossing', async () => {
  const { junctionPaint } = await import('../../src/districts/stripCrossings.ts');
  const d = buildDistrict({ id: 's4', ...input });
  const crossing = [{ id: 7, x: -40, z: 0, tags: { highway: 'crossing', crossing: 'traffic_signals' } }];
  const through = [way(1, [[-120, 0], [-40, 0], [0, 0]], [1, 7, 2], { oneway: 'yes', lanes: '3' })];
  const ramps = [];
  junctionPaint(d, [{ ways: through, nodes: crossing }], box, 0, 0, ramps);
  assert.equal(ramps.length, 2);
  assert.ok(ramps.every((r) => Math.abs(r.x + 40) < 0.01 && Math.abs(r.z) > 5.4 && Math.abs(r.z) < 8), JSON.stringify(ramps));
  assert.ok(ramps[0].z * ramps[1].z < 0);
});
