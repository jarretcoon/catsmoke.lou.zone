// Whether a post would stand in a lane (src/districts/laneNear.ts): the quick answer is the one a walk over every lane segment gives.
import assert from 'node:assert/strict';
import test from 'node:test';
import { inALane, LANE_CLEAR } from '../../src/districts/laneNear.ts';

/** The rule as it was: within LANE_CLEAR of any segment of any lane. */
const walked = (lanes, x, z) =>
  lanes.some((l) => {
    const p = l.points;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1];
      const t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t) < LANE_CLEAR) return true;
    }
    return false;
  });

test('inALane answers what a walk over every segment would', () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const lanes = Array.from({ length: 120 }, (_, k) => {
    let x = rnd() * 800 - 400, z = rnd() * 800 - 400, a = rnd() * 7;
    const points = [x, z];
    // mostly short runs; a few very long straight ones, and one of a single point twice
    for (let i = 0; i < 2 + Math.floor(rnd() * 20); i++) {
      a += rnd() - 0.5;
      const step = k % 17 === 0 ? 300 : k === 5 ? 0 : 2 + rnd() * 12;
      points.push((x += Math.cos(a) * step), (z += Math.sin(a) * step));
    }
    return { points };
  });
  const near = inALane(lanes);
  let inside = 0;
  const ask = (x, z) => {
    const want = walked(lanes, x, z);
    assert.equal(near(x, z), want, `${x}, ${z}`);
    if (want) inside++;
  };
  for (let i = 0; i < 10000; i++) ask(rnd() * 900 - 450, rnd() * 900 - 450);
  // right at the edge of the reach, both sides, where a segment filed one square short would show
  for (const { points: p } of lanes) for (let i = 0; i + 3 < p.length; i += 2) {
    const len = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) || 1;
    const [nx, nz] = [-(p[i + 3] - p[i + 1]) / len, (p[i + 2] - p[i]) / len];
    for (const d of [-1.401, -1.399, 1.399, 1.401]) ask((p[i] + p[i + 2]) / 2 + nx * d, (p[i + 1] + p[i + 3]) / 2 + nz * d);
  }
  assert.ok(inside > 1500, `${inside} inside: the test looks both ways`);
  assert.equal(inALane([])(0, 0), false);
});
