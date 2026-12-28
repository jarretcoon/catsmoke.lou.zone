// The ends of the medians on the true-size map: where one is cut at a crossing its edge has a curb, as its sides have (src/districts/medianEnds.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { roadsIn } from './lib/paved.mjs';
import { carriageway, roadGrid } from '../../src/districts/stripClip.ts';

const STEP = 0.4;

/** How long the edges of the medians are that meet asphalt with nothing between, and how much of that has a curb's face within a hand of it. */
function bare(d) { // (a face's first corner lies under its last)
  const [car, raised] = [roadGrid(d, carriageway), roadGrid(d, (m) => m === 'median' || m === 'sidewalk' || m === 'curb')];
  const faces = d.parts.filter((p) => p.id === 'median-ends/curb').flatMap((p) => {
    const out = [];
    for (let q = 0; q < p.positions.length; q += 12) if (p.positions[q + 10] - p.positions[q + 1] > 0.1) out.push([p.positions[q], p.positions[q + 2], p.positions[q + 3], p.positions[q + 5]]);
    return out;
  });
  const near = (x, z) => faces.some(([ax, az, bx, bz]) => {
    const [dx, dz] = [bx - ax, bz - az];
    const f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(ax + dx * f - x, az + dz * f - z) < 0.1;
  });
  let [all, without] = [0, 0];
  for (const p of d.parts) if (p.material === 'median') for (let q = 0; q + 5 < p.indices.length; q += 6) {
    const low = p.indices[q];
    if (p.indices[q + 5] !== low + 3) continue;
    const at = [low, low + 1, low + 3, low + 2].map((i) => [p.positions[i * 3], p.positions[i * 3 + 2]]);
    const [mx, mz] = [0, 1].map((o) => at.reduce((n, a) => n + a[o], 0) / 4);
    at.forEach(([ax, az], i) => {
      const [bx, bz] = at[(i + 1) % 4];
      const long = Math.hypot(bx - ax, bz - az);
      if (long < 0.05) return;
      let [nx, nz] = [(bz - az) / long, -(bx - ax) / long];
      if (nx * (ax - mx) + nz * (az - mz) < 0) [nx, nz] = [-nx, -nz];
      for (let s = STEP / 2; s < long; s += STEP) {
        const [x, z] = [ax + ((bx - ax) * s) / long, az + ((bz - az) * s) / long];
        if (!car(x + nx * 0.14, z + nz * 0.14) || raised(x + nx * 0.14, z + nz * 0.14)) continue;
        all += STEP;
        if (!near(x, z)) without += STEP;
      }
    });
  }
  return { all, without };
}

const places = { Harmon: [-60, 60, 560, 800], Tropicana: [-60, 60, 1400, 1560], Flamingo: [-60, 60, 0, 160], 'Spring Mountain': [260, 420, -1300, -1080] };
for (const [name, box] of Object.entries(places)) test(`the medians at ${name} end in a curb`, () => {
  let [all, without] = [0, 0];
  for (const d of roadsIn(...box)) {
    const b = bare(d);
    all += b.all;
    without += b.without;
    for (const p of d.parts.filter((p) => p.id === 'median-ends/curb')) for (let n = 0; n < p.indices.length; n += 3) {
      const [a, b2, c] = [0, 1, 2].map((o) => p.positions.slice(p.indices[n + o] * 3, p.indices[n + o] * 3 + 3));
      const up = (b2[2] - a[2]) * (c[0] - a[0]) - (b2[0] - a[0]) * (c[2] - a[2]);
      assert.ok(up > -1e-3, 'a curb\'s top looks down');
    }
  }
  console.log(name, all.toFixed(0), 'm of cut edge,', without.toFixed(1), 'm bare');
  assert.ok(all > 5, 'no median is cut here: the test looks at nothing');
  assert.ok(without <= all * 0.03, `${without.toFixed(1)} of ${all.toFixed(1)} m have no curb`);
});
