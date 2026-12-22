// The crowd on the true-size sidewalks (src/world/resortFronts.ts): thick at the resort fronts, thin between them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { atResortFronts, boulevardX, FRONTS, offLanes, outerWalks, plantSolids, steerClear } from '../../src/world/resortFronts.ts';

const walk = (id, points, density = 8, kind = 'sidewalk') => ({ id, kind, points, width: 4, y: 0.15, density, flow: 0 });
const of = (walkways) => atResortFronts({ walkways, lanes: [] });
const length = (p) => {
  let l = 0;
  for (let i = 2; i < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  return l;
};

test('a Boulevard sidewalk is cut at the fronts it passes, keeping its whole length', () => {
  const out = of([walk('way/1', [-40, -600, -40, 1200])]);
  assert.ok(out.length > 3);
  assert.equal(new Set(out.map((w) => w.id)).size, out.length);
  assert.ok(Math.abs(out.reduce((s, w) => s + length(w.points), 0) - 1800) < 0.01);
  for (let i = 1; i < out.length; i++) assert.deepEqual(out[i].points.slice(0, 2), out[i - 1].points.slice(-2));
});

test('walked the other way the same ground is as busy', () => {
  const south = of([walk('way/1', [-40, -600, -40, 1200])]);
  const north = of([walk('way/1', [-40, 1200, -40, -600])]);
  const by = (list) => list.map((w) => [Math.min(w.points[1], w.points.at(-1)), w.density]).sort((a, b) => a[0] - b[0]);
  assert.deepEqual(by(north), by(south));
});

test('the middle of the Strip is thick and the north end thin', () => {
  const middle = of([walk('way/2', [-30, -300, -30, -200])])[0];
  const north = of([walk('way/3', [boulevardX(-2000) - 30, -2000, boulevardX(-1900) - 30, -1900])])[0];
  assert.ok(middle.density >= 5 * north.density, `${middle.density} against ${north.density}`);
});

test('side streets are thinned and footbridges are never quieter than they were', () => {
  const side = of([walk('way/4', [-500, -100, -300, -100], 6)]);
  assert.equal(side.length, 1);
  assert.ok(side[0].density < 3);
  for (const [z] of FRONTS.slice(1)) {
    const over = of([walk('b', [boulevardX(z) - 20, z + 1, boulevardX(z) + 20, z + 1], 9, 'bridge')]);
    assert.equal(over.length, 1);
    assert.ok(over[0].density >= 9);
  }
});

const lane = (id, points) => ({ id, kind: 'drive', points, width: 3.4, speed: 13, y: 0, density: 1 });

test('a Boulevard curb lane with no sidewalk gets a walk on its outer side, broken where cross traffic runs', () => {
  const paths = { walkways: [], lanes: [lane('way/9/lane+0', [-10, 300, -10, 100]), lane('way/9/lane+1', [-13.4, 300, -13.4, 100]), lane('way/8/lane+0', [-60, 200, 40, 200])] };
  const out = outerWalks(paths);
  assert.equal(out.length, 2);
  // northbound: its right is east
  for (const w of out) for (let i = 0; i < w.points.length; i += 2) assert.ok(w.points[i] > -10 + 3);
  for (const w of out) for (let i = 1; i < w.points.length; i += 2) assert.ok(Math.abs(w.points[i] - 200) >= 4);
});

test('a curb lane beside a drawn sidewalk, or away from the Boulevard, gets none', () => {
  assert.equal(outerWalks({ walkways: [walk('way/9/walk-right', [-6, 300, -6, 100])], lanes: [lane('way/9/lane+0', [-10, 300, -10, 100])] }).length, 0);
  assert.equal(outerWalks({ walkways: [], lanes: [lane('way/7/lane+0', [-400, 300, -400, 100])] }).length, 0);
});

test('it is pure', () => {
  const input = [walk('way/5', [-40, -600, -40, 1200])];
  const copy = JSON.stringify(input);
  assert.deepEqual(of(input), of(input));
  assert.equal(JSON.stringify(input), copy);
});

const strip = { id: 'w', kind: 'sidewalk', points: [0, 0, 40, 0], width: 3, y: 0, density: 8, flow: 0 };
const gap = (w, x, z) => {
  let best = Infinity;
  for (let i = 0; i + 3 < w.points.length; i += 2) {
    const [ax, az, bx, bz] = w.points.slice(i, i + 4);
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)));
  }
  return best;
};

test('a walk with nothing in it comes back as it was', () => {
  assert.equal(steerClear([strip], [{ x: 20, z: 9, r: 0.3 }])[0], strip);
});

test('a walk steps round a tree in its way', () => {
  const out = steerClear([strip], [{ x: 20, z: 0, r: 0.4 }]);
  assert.equal(out.length, 1);
  assert.ok(gap(out[0], 20, 0) >= 0.4 + 0.25, `${gap(out[0], 20, 0)} m from the trunk`);
  assert.ok(out[0].width < strip.width);
});

test('a walk ends at a hedge right across it and starts again past it', () => {
  const hedge = plantSolids(Array.from({ length: 12 }, (_, i) => [6, 20, -11 + i * 2, 0]).flat());
  const out = steerClear([strip], hedge);
  assert.equal(out.length, 2);
  for (const w of out) for (const s of hedge) assert.ok(gap(w, s.x, s.z) >= s.r + 0.25, `${w.id} passes ${gap(w, s.x, s.z)} m from the hedge`);
});

const road = { id: 'way/9/lane+0', points: [0, -50, 0, 50], width: 4, y: 0 };
const path2 = (points, width = 3) => ({ id: 'way/2', kind: 'sidewalk', points, width, y: 0.15, density: 8, flow: 0 });

test('a walk that runs into a traffic lane ends before it, and starts again past it', () => {
  const out = offLanes([path2([-20, 0, 20, 0])], [road]);
  assert.equal(out.length, 2);
  assert.ok(Math.max(...out[0].points.filter((_, i) => i % 2 === 0)) <= -2.2);
  assert.ok(Math.min(...out[1].points.filter((_, i) => i % 2 === 0)) >= 2.2);
  assert.notEqual(out[0].id, out[1].id);
});

test('a painted crossing lets the walk through', () => {
  const zebras = [-2, -0.8, 0.4, 1.6].map((x) => ({ x, z: 0, w: 3 }));
  const out = offLanes([path2([-20, 0, 20, 0])], [road], zebras);
  assert.equal(out.length, 1);
  assert.ok(Math.abs(length(out[0].points) - 40) < 0.01);
});

test('a walk beside a lane is narrowed until nobody spreads into it; one far from it comes back as it was', () => {
  const [near] = offLanes([path2([2.6, -20, 2.6, 20])], [road]);
  assert.ok(Math.max(0, near.width - 0.8) / 2 <= 2.6 - 2 - 0.25 + 1e-9);
  const far = path2([8, -20, 8, 20]);
  assert.equal(offLanes([far], [road])[0], far);
});

test('a lane on a bridge overhead leaves the walk under it alone', () => {
  const under = path2([-20, 0, 20, 0]);
  assert.equal(offLanes([under], [{ ...road, y: 6 }])[0], under);
});
