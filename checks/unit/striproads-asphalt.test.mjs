// Every traffic lane of the true-size Strip has asphalt under it, on every road tile, with nothing drawn over it: a median or a sidewalk that
// reaches across another carriageway puts the cars on a paved island (West Sahara Avenue, 12-21).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { buildDistrict } from '../../src/world/roadGen.ts';
import * as R from '../../src/world/realScale.ts';
import { clipAcross } from '../../src/districts/stripClip.ts';
import { localChunks, oneOwner, stripTiles } from '../../src/districts/stripTiles.ts';

const read = (area, pick) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => pick.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
const sets = oneOwner(oneOwner(read('south', /^e(-01|\+00)_n\+0[012]\.json$/), read('strip', /^e.*\.json$/)), read('strat', /^e.*\.json$/));

/** The triangles of the materials `take` accepts, filed in 8 m squares; `at(x, z)` gives the heights of those over a point. */
function surfaces(d, take) {
  const cells = new Map();
  for (const p of d.parts) {
    if (!take(p.material)) continue;
    const { positions: v, indices: ix } = p;
    for (let n = 0; n + 2 < ix.length; n += 3) {
      const t = [0, 1, 2].map((c) => [v[ix[n + c] * 3] + d.origin.x, v[ix[n + c] * 3 + 1], v[ix[n + c] * 3 + 2] + d.origin.z]);
      const xs = t.map((q) => q[0]);
      const zs = t.map((q) => q[2]);
      for (let i = Math.floor(Math.min(...xs) / 8); i <= Math.floor(Math.max(...xs) / 8); i++)
        for (let j = Math.floor(Math.min(...zs) / 8); j <= Math.floor(Math.max(...zs) / 8); j++) {
          const key = `${i},${j}`;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(t);
        }
    }
  }
  return (x, z) => {
    const out = [];
    for (const [a, b, c] of cells.get(`${Math.floor(x / 8)},${Math.floor(z / 8)}`) ?? []) {
      const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
      if (Math.abs(area) < 1e-6) continue; // a wall
      const u = ((b[0] - x) * (c[2] - z) - (c[0] - x) * (b[2] - z)) / area;
      const w = ((c[0] - x) * (a[2] - z) - (a[0] - x) * (c[2] - z)) / area;
      if (u >= -1e-6 && w >= -1e-6 && u + w <= 1 + 1e-6) out.push(u * a[1] + w * b[1] + (1 - u - w) * c[1]);
    }
    return out;
  };
}

test('every traffic lane has asphalt under it and nothing paved over it', () => {
  const bad = new Map();
  let samples = 0;
  for (const tile of stripTiles(2300)) {
    const chunks = [{ id: 'south', chunks: localChunks(tile, sets) }];
    const args = { sets: chunks, cut: [tile.x0, tile.z0, tile.x1, tile.z1], ground: { y: R.y } };
    const d = clipAcross(buildDistrict({ id: tile.id, ...args, origin: { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 } }));
    const road = surfaces(d, (m) => m === 'shoulder' || m === 'deck' || m.startsWith('road/'));
    const over = surfaces(d, (m) => m === 'median' || m === 'sidewalk');
    for (const lane of pathsOf(args).lanes) {
      for (let i = 0; i + 3 < lane.points.length; i += 2) {
        const [ax, az, bx, bz] = lane.points.slice(i, i + 4);
        const len = Math.hypot(bx - ax, bz - az);
        for (let s = 0.5; s < len; s += 2) {
          const x = ax + ((bx - ax) * s) / len;
          const z = az + ((bz - az) * s) / len;
          if (x < tile.x0 + 1 || x > tile.x1 - 1 || z < tile.z0 + 1 || z > tile.z1 - 1) continue;
          samples++;
          const paved = over(x, z);
          // some level of asphalt here must be open to the sky (a road on a bridge over this one has its own level)
          // (the blocks' paving lies 3 cm under the road's own height, so asphalt any lower is buried)
          const open = road(x, z).some((y) => y > R.y(x, z) - 0.03 && !paved.some((o) => o > y + 0.02 && o < y + 0.6));
          if (!open) {
            const was = bad.get(lane.id) ?? { n: 0, at: `${Math.round(x)},${Math.round(z)}` };
            was.n++;
            bad.set(lane.id, was);
          }
        }
      }
    }
  }
  assert.ok(samples > 200_000, `only ${samples} lane points looked at`);
  const list = [...bad].sort((a, b) => b[1].n - a[1].n);
  const total = list.reduce((s, [, v]) => s + v.n, 0);
  // Left over: a single point where a trimmed edge stops short at a junction corner, and one with no road at a tile's edge (Teddy Drive).
  // Never two on one lane, so no car ever has paving under it for more than a step.
  const report = `${total} of ${samples} lane points have no open asphalt: ${list.slice(0, 8).map(([id, v]) => `${id} (${v.n} at ${v.at})`).join('; ')}`;
  assert.ok(total <= 4, report);
  assert.ok(list.every(([, v]) => v.n === 1), report);
});

test('a median ends at the curbs: its gravel lies on no curb and on no road', () => {
  let [curbs, onCurb, gravel, onRoad] = [0, 0, 0, 0];
  let worst = '';
  /** Points inside a part's flat triangles, one for every `step` metres of them each way at most. */
  const points = function* (d, material) {
    for (const p of d.parts) {
      if (p.material !== material || p.id === 'median-ends/curb') continue; // (the curb round a cut end lies on the gravel's own rim: medianEnds.ts)
      for (let n = 0; n + 2 < p.indices.length; n += 3) {
        const q = [0, 1, 2].map((c) => [p.positions[p.indices[n + c] * 3] + d.origin.x, p.positions[p.indices[n + c] * 3 + 2] + d.origin.z]);
        const area = Math.abs((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1])) / 2;
        if (area < 0.02) continue;
        for (const [u, v] of [[0.33, 0.33], [0.1, 0.45], [0.45, 0.1], [0.45, 0.45]]) yield [q[0][0] * (1 - u - v) + q[1][0] * u + q[2][0] * v, q[0][1] * (1 - u - v) + q[1][1] * u + q[2][1] * v];
      }
    }
  };
  for (const tile of stripTiles(2300)) {
    const d = clipAcross(buildDistrict({ id: tile.id, sets: [{ id: 'south', chunks: localChunks(tile, sets) }], cut: [tile.x0, tile.z0, tile.x1, tile.z1], ground: { y: R.y }, origin: { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 } }));
    const median = surfaces(d, (m) => m === 'median');
    const road = surfaces(d, (m) => m === 'shoulder' || m === 'deck' || m === 'corner' || m.startsWith('road/'));
    for (const [x, z] of points(d, 'curb')) {
      curbs++;
      if (!median(x, z).length) continue;
      onCurb++;
      worst = `${Math.round(x)},${Math.round(z)}`;
    }
    for (const [x, z] of points(d, 'median')) {
      gravel++;
      if ([[0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]].every(([u, v]) => road(x + u, z + v).length)) onRoad++;
    }
  }
  assert.ok(curbs > 20_000 && gravel > 20_000, `only ${curbs} and ${gravel} points looked at`);
  console.log(`gravel on ${onCurb} of ${curbs} curb points (${worst}), on the road at ${onRoad} of ${gravel}`);
  assert.ok(onCurb < curbs * 0.01, `gravel on ${onCurb} of ${curbs} curb points, the last at ${worst}`);
  assert.ok(onRoad < gravel * 0.01, `gravel on the road at ${onRoad} of ${gravel} points`);
});
