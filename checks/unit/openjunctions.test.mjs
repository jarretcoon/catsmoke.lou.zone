// A junction's middle: no lane lines through it, each crosswalk painted once, and no median or walk of one road tile over the lanes of the next.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { buildDistrict } from '../../src/world/roadGen.ts';
import { pavedLines, streetLines } from '../../src/world/roadgen/build.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { linesOf, parseRoadKey } from '../../src/world/roadKit.ts';
import * as R from '../../src/world/realScale.ts';
import { openJunctions } from '../../src/districts/openJunctions.ts';
import { clipAcross, roadGrid } from '../../src/districts/stripClip.ts';
import { junctionPaint } from '../../src/districts/stripCrossings.ts';
import { localChunks, oneOwner, stripTiles } from '../../src/districts/stripTiles.ts';

const read = (area, pick) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => pick.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
const sets = oneOwner(oneOwner(read('south', /^e(-01|\+00)_n\+0[012]\.json$/), read('strip', /^e.*\.json$/)), read('strat', /^e.*\.json$/));
const tiles = stripTiles(2300);

/** Whether a point is on the asphalt of any road round a box. */
function pavement(box) {
  const lines = pavedLines([{ id: 'south', chunks: localChunks({ id: 'near', x0: box[0], z0: box[1], x1: box[2], z1: box[3] }, sets) }], box);
  return (x, z, reach) => lines.some(([ax, az, bx, bz, half]) => {
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t) < half + reach;
  });
}

/** One tile's roads as stripRoads.district.ts draws them near a place, with their crosswalk paint. */
function drawnAt(tile, at) {
  const [cx, cz] = [(tile.x0 + tile.x1) / 2, (tile.z0 + tile.z1) / 2];
  const near = localChunks(tile, sets);
  const box = [tile.x0, tile.z0, tile.x1, tile.z1];
  const args = { sets: [{ id: 'south', chunks: near }], cut: box, ground: { y: R.y } };
  const roads = buildDistrict({ id: tile.id, ...args, origin: { x: cx, z: cz } });
  const onRoad = pavement([at[0] - 80, at[1] - 80, at[0] + 80, at[1] + 80]);
  const edge = (x, z) => x < tile.x0 + 26 || x > tile.x1 - 26 || z < tile.z0 + 26 || z > tile.z1 - 26;
  const nextDoor = (x, z) => Math.hypot(x + cx - at[0], z + cz - at[1]) < 60 && edge(x + cx, z + cz) && onRoad(x + cx, z + cz, -0.25);
  const paint = junctionPaint(roads, near, box, cx, cz, nextDoor);
  const run = openJunctions(clipAcross(roads, nextDoor), streetLines(args.sets, [box[0] - 26, box[1] - 26, box[2] + 26, box[3] + 26]), paint, cx, cz);
  let step = run.next();
  while (!step.done) step = run.next();
  return { d: step.value, paint: paint.map((s) => ({ ...s, x: s.x + cx, z: s.z + cz })), cx, cz, lanes: pathsOf(args).lanes };
}
const tilesAt = (x, z) => tiles.filter((t) => x > t.x0 - 40 && x < t.x1 + 40 && z > t.z0 - 40 && z < t.z1 + 40);

// where four road tiles meet: the Boulevard at Fashion Show Drive and the Wynn
const WYNN = [438, -1420];
const wynn = tilesAt(...WYNN).map((t) => drawnAt(t, WYNN));

test('no median or walk of one tile lies on the lanes of the next', () => {
  assert.equal(wynn.length, 4, 'four tiles meet here');
  const lanes = wynn.flatMap((w) => w.lanes.flatMap((l) => {
    const out = [];
    for (let i = 0; i + 3 < l.points.length; i += 2) {
      const [ax, az, bx, bz] = l.points.slice(i, i + 4);
      const len = Math.hypot(bx - ax, bz - az);
      for (let s = 0; s < len; s += 1) out.push([ax + ((bx - ax) * s) / len, az + ((bz - az) * s) / len]);
    }
    return out;
  })).filter(([x, z]) => Math.hypot(x - WYNN[0], z - WYNN[1]) < 40);
  assert.ok(lanes.length > 300, `${lanes.length} places on lanes`);
  const over = [];
  for (const { d, cx, cz } of wynn) for (const p of d.parts) {
    if (p.material !== 'median' && p.material !== 'sidewalk') continue;
    const v = p.positions;
    for (let n = 0; n < p.indices.length; n += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [v[p.indices[n + k] * 3] + cx, v[p.indices[n + k] * 3 + 2] + cz]);
      if (Math.hypot(a[0] - WYNN[0], a[1] - WYNN[1]) > 60) continue;
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-6) continue;
      for (const [x, z] of lanes) {
        const u = ((b[0] - x) * (c[1] - z) - (c[0] - x) * (b[1] - z)) / area;
        const w = ((c[0] - x) * (a[1] - z) - (a[0] - x) * (c[1] - z)) / area;
        if (u > 0.01 && w > 0.01 && u + w < 0.99) over.push(`${p.id} ${x.toFixed(0)},${z.toFixed(0)}`);
      }
    }
  }
  assert.equal(new Set(over).size, 0, [...new Set(over)].slice(0, 5).join(' | '));
});

test('a crosswalk is painted once, whichever tile it is in', () => {
  const bars = wynn.flatMap((w) => w.paint).filter((s) => s.len === undefined && Math.hypot(s.x - WYNN[0], s.z - WYNN[1]) < 45);
  assert.ok(bars.length > 60, `${bars.length} bars`);
  const twice = bars.filter((a, i) => bars.some((b, j) => j > i && Math.abs(Math.cos(a.yaw - b.yaw)) > 0.8 && Math.hypot(a.x - b.x, a.z - b.z) < 0.5));
  assert.equal(twice.length, 0, twice.slice(0, 3).map((s) => `${s.x.toFixed(1)},${s.z.toFixed(1)}`).join(' | '));
});

test('no lane line runs through the middle of the junction, and the road is still there', () => {
  const inside = { lined: 0, plain: 0 };
  for (const { d, cx, cz } of wynn) for (const p of d.parts) {
    const k = parseRoadKey(p.material);
    if (!k) continue;
    for (let n = 0; n < p.indices.length; n += 3) {
      const [a, b, c] = [0, 1, 2].map((q) => [p.positions[p.indices[n + q] * 3] + cx, p.positions[p.indices[n + q] * 3 + 2] + cz]);
      const [x, z] = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
      if (Math.hypot(x - WYNN[0], z - WYNN[1]) > 12) continue;
      inside[linesOf(k).length ? 'lined' : 'plain'] += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
    }
  }
  assert.ok(inside.plain > 200, `${inside.plain.toFixed(0)} sq m of plain asphalt`);
  assert.ok(inside.lined < 5, `${inside.lined.toFixed(0)} sq m with lines`);
});

test('taking the lines out, and one road from under another, leaves the same ground paved', () => {
  // (asked point by point: where a turn lane lay on the street's own lanes the asphalt was there twice, and the area of the parts went down with it)
  const paved = (d) => roadGrid(d, (m) => m.startsWith('road/'));
  const tile = tilesAt(...WYNN)[0];
  const args = { sets: [{ id: 'south', chunks: localChunks(tile, sets) }], cut: [tile.x0, tile.z0, tile.x1, tile.z1], ground: { y: R.y } };
  const [before, after] = [paved(clipAcross(buildDistrict({ id: tile.id, ...args, origin: { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 } }))), paved(wynn[0].d)];
  let [there, changed] = [0, 0];
  for (let x = (tile.x0 - tile.x1) / 2 + 0.4; x < (tile.x1 - tile.x0) / 2; x += 0.9) for (let z = (tile.z0 - tile.z1) / 2 + 0.4; z < (tile.z1 - tile.z0) / 2; z += 0.9) {
    const was = before(x, z);
    if (was) there++;
    if (was !== after(x, z)) changed++;
  }
  assert.ok(there > 50_000, `${there} points`);
  assert.ok(changed < there * 0.0005, `${changed} of ${there} points of asphalt came or went`);
});

test('no scrap of median lies in the middle of a junction, and the medians that lead up to it stay', () => {
  // Mandalay Bay Road and Sunset Road at the Boulevard: a brick island of 12 and one of 8 m lay where the cars turn
  const south = read('south', /^e(-01|\+00)_n(-02|-01|\+00)\.json$/);
  for (const [x, z, box] of [[-21, 2364, [-460, 2300, 440, 3165]], [26, 4856, [-460, 4030, 440, 4895]]]) {
    const [cx, cz] = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
    const roads = buildDistrict({ id: 'here', sets: [{ id: 'south', chunks: south }], cut: box, ground: { y: R.y }, origin: { x: cx, z: cz } });
    const nearest = (d, material) => {
      let best = Infinity;
      for (const p of d.parts) if (p.material === material) for (const i of p.indices) best = Math.min(best, Math.hypot(p.positions[i * 3] + cx - x, p.positions[i * 3 + 2] + cz - z));
      return best;
    };
    const drawn = clipAcross(roads);
    for (const m of ['median', 'curb']) {
      assert.ok(nearest(roads, m) < 7, `the generator lays ${m} at ${x}, ${z}`);
      assert.ok(nearest(drawn, m) > 8, `${m} ${nearest(drawn, m).toFixed(1)} m from the middle of the junction at ${x}, ${z}`);
      assert.ok(nearest(drawn, m) < 30, `no ${m} left on the way to ${x}, ${z}`);
    }
  }
});
