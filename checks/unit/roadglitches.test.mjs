// What went wrong on the roads of the true-size map, street after street (found from straight above, 12-28), asked of every road on it: lines and lanes that
// disagree, medians that are half bare or a block wide, crosswalks in the lanes, twice over one road or in two steps, stop lines for nobody, corners that stand
// out over the walk, and walkers in the outer lane.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { ROAD_TILES } from '../../src/districts/downtownPlan.ts';
import { innerWays } from '../../src/districts/edgePlan.ts';
import { openJunctions } from '../../src/districts/openJunctions.ts';
import { medianPalms } from '../../src/districts/s1Median.ts';
import { clipAcross, roadGrid, roadLevels } from '../../src/districts/stripClip.ts';
import { crosswalks, junctionPaint } from '../../src/districts/stripCrossings.ts';
import { localChunks, oneOwner } from '../../src/districts/stripTiles.ts';
import { crossingAxis, crossingMove, goneCrossing, paintedCrossing } from '../../src/world/crossingAxes.ts';
import * as R from '../../src/world/realScale.ts';
import { buildDistrict } from '../../src/world/roadGen.ts';
import { drawnLines, goesOnTo, netOf, streetLines } from '../../src/world/roadgen/build.ts';
import { heightsOf } from '../../src/world/roadgen/network.ts';
import { MEDIAN_MAX_M } from '../../src/world/roadgen/consts.ts';
import { primOf } from '../../src/world/roadgen/network.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { pavedNear } from '../../src/world/roadgen/paved.ts';
import { specsOf } from '../../src/world/roadgen/section.ts';
import { linesOf, parseRoadKey } from '../../src/world/roadKit.ts';
import { airportTiles, trafficTiles } from './lib/traffic-tiles.mjs';

const read = (area) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => /^e.*\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
const PAST = JSON.parse(fs.readFileSync('data/street/edge-roads.json', 'utf8'));
const middle = [...oneOwner(read('strat'), read('downtown')), ...innerWays(PAST)];
const seen = new Set();
const TILES = [...trafficTiles(), ...airportTiles(), ...ROAD_TILES.map((t) => ({ id: t.id, chunks: localChunks(t, middle), box: [t.x0, t.z0, t.x1, t.z1] }))].filter((t) => !t.past && !seen.has(t.id) && seen.add(t.id));
const say = (list) => `${list.length}: ${list.slice(0, 6).join('; ')}`;
const at = (x, z) => `(${x.toFixed(0)}, ${z.toFixed(0)})`;

/** One tile's roads, lanes and paint, made the way the districts make them. */
function drawn(t) {
  const [x0, z0, x1, z1] = t.box;
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const args = { sets: [{ id: 'south', chunks: t.chunks }], cut: t.box, ground: { y: R.y } };
  const roads = buildDistrict({ id: t.id, ...args, origin: { x: cx, z: cz } });
  const life = pathsOf(args);
  const marked = junctionPaint(roads, t.chunks, t.box, cx, cz);
  const mouths = crosswalks(roads, life.walkways, life.lanes, cx, cz, marked);
  return { t, cx, cz, args, roads, life, marked, mouths };
}
/** The triangle of the plan (x, z) of some parts that a point lies in: [part, its first index, the point's three shares]. */
function under(parts, x, z) {
  for (const p of parts) {
    const v = p.positions;
    for (let n = 0; n < p.indices.length; n += 3) {
      const [a, b, c] = [p.indices[n] * 3, p.indices[n + 1] * 3, p.indices[n + 2] * 3];
      const D = (v[b + 2] - v[c + 2]) * (v[a] - v[c]) + (v[c] - v[b]) * (v[a + 2] - v[c + 2]);
      if (Math.abs(D) < 1e-6) continue;
      const f = ((v[b + 2] - v[c + 2]) * (x - v[c]) + (v[c] - v[b]) * (z - v[c + 2])) / D;
      const g = ((v[c + 2] - v[a + 2]) * (x - v[c]) + (v[a] - v[c]) * (z - v[c + 2])) / D;
      if (f >= -1e-4 && g >= -1e-4 && f + g <= 1.0002) return [p, n, [f, g, 1 - f - g]];
    }
  }
  return null;
}
/** The surfaces over each whole metre of a tile, from the top down: [height, part, material]. */
function stacks(parts) {
  const over = new Map();
  for (const p of parts) {
    if (p.material !== 'shoulder' && !p.material.startsWith('road/')) continue;
    const v = p.positions;
    for (let n = 0; n < p.indices.length; n += 3) {
      const [a, b, c] = [p.indices[n] * 3, p.indices[n + 1] * 3, p.indices[n + 2] * 3];
      const D = (v[b + 2] - v[c + 2]) * (v[a] - v[c]) + (v[c] - v[b]) * (v[a + 2] - v[c + 2]);
      if (Math.abs(D) < 0.02) continue;
      const most = (e) => Math.floor(Math.max(v[a + e], v[b + e], v[c + e]));
      const least = (e) => Math.ceil(Math.min(v[a + e], v[b + e], v[c + e]));
      for (let x = least(0); x <= most(0); x++) for (let z = least(2); z <= most(2); z++) {
        const f = ((v[b + 2] - v[c + 2]) * (x - v[c]) + (v[c] - v[b]) * (z - v[c + 2])) / D;
        const g = ((v[c + 2] - v[a + 2]) * (x - v[c]) + (v[a] - v[c]) * (z - v[c + 2])) / D;
        if (f < 0 || g < 0 || f + g > 1) continue;
        const key = x * 100003 + z;
        const here = [f * v[a + 1] + g * v[b + 1] + (1 - f - g) * v[c + 1], p.id, p.material];
        const l = over.get(key);
        if (l) l.push(here);
        else over.set(key, [here]);
      }
    }
  }
  for (const l of over.values()) l.sort((a, b) => b[0] - a[0]);
  return over;
}
/** The ground that shows inside a planted median: bare squares of 0.4 m with brick on both sides of them, no further than 3.5 m apart. */
function holes(parts) {
  const S = 0.4;
  const K = 100003;
  const brick = new Set();
  const all = new Set();
  for (const p of parts) {
    if (!/^(road|sidewalk|corner|curb|shoulder|median)/.test(p.material)) continue;
    const v = p.positions;
    for (let n = 0; n < p.indices.length; n += 3) {
      const [a, b, c] = [p.indices[n] * 3, p.indices[n + 1] * 3, p.indices[n + 2] * 3];
      const D = (v[b + 2] - v[c + 2]) * (v[a] - v[c]) + (v[c] - v[b]) * (v[a + 2] - v[c + 2]);
      if (Math.abs(D) < 1e-4) continue;
      const [i1, j1] = [0, 2].map((e) => Math.floor(Math.max(v[a + e], v[b + e], v[c + e]) / S));
      for (let i = Math.ceil(Math.min(v[a], v[b], v[c]) / S); i <= i1; i++) for (let j = Math.ceil(Math.min(v[a + 2], v[b + 2], v[c + 2]) / S); j <= j1; j++) {
        const f = ((v[b + 2] - v[c + 2]) * (i * S - v[c]) + (v[c] - v[b]) * (j * S - v[c + 2])) / D;
        const g = ((v[c + 2] - v[a + 2]) * (i * S - v[c]) + (v[a] - v[c]) * (j * S - v[c + 2])) / D;
        if (f < -1e-3 || g < -1e-3 || f + g > 1.001) continue;
        all.add(i * K + j);
        if (p.material === 'median') brick.add(i * K + j);
      }
    }
  }
  const out = new Set();
  for (const k of brick) for (const d of [1, K]) {
    let n = 1;
    while (n <= 9 && !all.has(k + d * n)) n++;
    if (n > 1 && n <= 9 && brick.has(k + d * n)) for (let q = 1; q < n; q++) out.add(k + d * q);
  }
  return out.size * S * S;
}
const wayOf = (id) => Number.parseInt(id.split('/')[1], 10);
/** For points: whether a carriageway goes by there at a height, 0.2 m up or down. */
function roadAt(parts) {
  const S = 8;
  const cells = new Map();
  for (const p of parts) {
    if (!/^(road|corner|shoulder)/.test(p.material)) continue;
    const v = p.positions;
    for (let n = 0; n < p.indices.length; n += 3) {
      const q = [p.indices[n] * 3, p.indices[n + 1] * 3, p.indices[n + 2] * 3];
      const [x, z] = [q.map((i) => v[i]), q.map((i) => v[i + 2])];
      for (let i = Math.floor(Math.min(...x) / S); i <= Math.floor(Math.max(...x) / S); i++) for (let j = Math.floor(Math.min(...z) / S); j <= Math.floor(Math.max(...z) / S); j++) {
        const l = cells.get(i * 100003 + j);
        if (l) l.push([p, n]);
        else cells.set(i * 100003 + j, [[p, n]]);
      }
    }
  }
  return (x, y, z) => (cells.get(Math.floor(x / S) * 100003 + Math.floor(z / S)) ?? []).some(([p, n]) => {
    const hit = under([{ positions: p.positions, indices: p.indices.slice(n, n + 3) }], x, z);
    return hit && Math.abs([0, 1, 2].reduce((s, e) => s + hit[2][e] * p.positions[p.indices[n + e] * 3 + 1], 0) - y) < 0.2;
  });
}

const found = { striped: 0, unlined: new Set(), across: 0, ramps: [], paint: 0, raised: 0, off: [], lanes: 0, wrongSide: [], onLine: [], walks: 0, inLane: [], corners: 0, out: 0, far: [], rows: 0, twice: [], lines: 0, nobody: [], bars: 0, lined: [], rings: [], fills: 0, slits: [], palms: 0, stray: [], grey: 0, one: 0, holes: 0, open: [] };
test('every tile of the map is drawn once, and looked over', () => {
  for (const t of TILES) {
    const { cx, cz, roads, life, marked, mouths, args } = drawn(t);
    const own = new Map();
    for (const p of roads.parts) if (p.material.startsWith('road/')) own.set(wayOf(p.id), [...(own.get(wayOf(p.id)) ?? []), p]);
    // the lanes against the lines painted beside them
    for (const l of life.lanes) {
      const P = l.points;
      const k = Math.floor(P.length / 4) * 2;
      const [i, j] = k + 3 < P.length ? [k, k + 2] : [k - 2, k];
      const [x, z] = [(P[i] + P[j]) / 2 - cx, (P[i + 1] + P[j + 1]) / 2 - cz];
      const hit = under(own.get(wayOf(l.id)) ?? [], x, z);
      const key = hit && parseRoadKey(hit[0].material);
      if (!key || key.kind === 'one' || key.kind === 'plain') continue;
      found.lanes++;
      const o = hit[2].reduce((s, f, q) => s + f * hit[0].uvs[hit[0].indices[hit[1] + q] * 2 + 1], 0);
      const lines = linesOf(key);
      const back = /\/lane-\d+$/.test(l.id);
      const yellow = lines.filter((q) => !q.dashed);
      if (lines.some((q) => Math.abs(q.o - o) < 1.1)) found.onLine.push(`${l.id} ${at(x + cx, z + cz)}`);
      if (yellow.some((q) => (back ? q.o > o : q.o < o))) found.wrongSide.push(`${l.id} ${at(x + cx, z + cz)}`);
    }
    // the walks beside their own road, and not in it
    for (const w of life.walkways) {
      const P = w.points;
      const mine = own.get(wayOf(w.id)) ?? [];
      for (let i = 0; i + 3 < P.length; i += 2) {
        const [x, z] = [(P[i] + P[i + 2]) / 2 - cx, (P[i + 1] + P[i + 3]) / 2 - cz];
        found.walks++;
        if (under(mine, x, z)) found.inLane.push(`${w.id} ${at(x + cx, z + cz)}`);
      }
    }
    // the asphalt of a corner between the roads it joins
    const on = roadGrid(roads, (m) => m.startsWith('road/'));
    for (const p of roads.parts) {
      if (p.material !== 'corner' || !p.id.includes('/corner#')) continue;
      const v = p.positions;
      const n = v.length / 3;
      if (n < 6) continue;
      const [hx, hz] = [v[(n - 1) * 3], v[(n - 1) * 3 + 2]];
      found.corners++;
      let worst = 0;
      for (const e of [0, n - 2]) {
        const [ex, ez] = [v[e * 3] - hx, v[e * 3 + 2] - hz];
        const long = Math.hypot(ex, ez);
        let bare = 0;
        for (let s = 0; s <= long; s += 0.25) if (!on(hx + (ex * s) / long, hz + (ez * s) / long)) bare += 0.25;
        worst = Math.max(worst, bare);
      }
      if (worst > 0.6) found.out += worst;
      if (worst > 8) found.far.push(`${worst.toFixed(1)} m at ${at(hx + cx, hz + cz)}`);
    }
    // a freeway's shoulder over somebody's lanes, and two roads in one plane on a bridge
    for (const [top, ...under] of stacks(roads.parts).values()) {
      if (top[2] === 'shoulder' && under.some((q) => q[2].startsWith('road/') && top[0] - q[0] < 0.4)) found.grey++;
      else if (top[0] > 1 && under.length && top[0] - under[0][0] < 1e-4 && wayOf(top[1]) !== wayOf(under[0][1]) && top[2] !== under[0][2]) found.one++;
    }
    // the paint lies on a road, up on its ramps too
    const roadBy = roadAt(roads.parts);
    for (const s of [...marked, ...mouths]) {
      found.paint++;
      if (s.y) found.raised++;
      if (!roadBy(s.x, R.y(s.x + cx, s.z + cz) + (s.y ?? 0), s.z)) found.off.push(at(s.x + cx, s.z + cz));
    }
    // the rows of bars and the stop lines
    const bars = marked.filter((s) => !s.len);
    found.rows += bars.length;
    for (const s of mouths) {
      const [ux, uz] = [Math.sin(s.yaw), Math.cos(s.yaw)];
      if (bars.some((m) => Math.abs((m.x - s.x) * ux + (m.z - s.z) * uz) < 1 && Math.abs((m.x - s.x) * uz - (m.z - s.z) * ux) < 9 && Math.abs(Math.sin(m.yaw) * ux + Math.cos(m.yaw) * uz) > 0.9)) found.twice.push(at(s.x + cx, s.z + cz));
    }
    const arms = new Map();
    for (const w of new Map(t.chunks.flatMap((c) => c.ways).filter((q) => q.k === 'road').map((q) => [q.id, q])).values()) w.nodes.forEach((n, i) => {
      const a = arms.get(n) ?? { n: 0, x: w.pts[i][0], z: w.pts[i][1] };
      a.n += (i > 0 ? 1 : 0) + (i < w.nodes.length - 1 ? 1 : 0);
      arms.set(n, a);
    });
    const junctions = [...arms.values()].filter((a) => a.n > 2);
    for (const s of marked.filter((q) => q.len)) {
      const [ux, uz] = [Math.sin(s.yaw), Math.cos(s.yaw)];
      const row = bars.map((b) => [(b.x - s.x) * ux + (b.z - s.z) * uz, Math.hypot(b.x - s.x, b.z - s.z)]).filter(([, d]) => d < 3.6).sort((a, b) => a[1] - b[1])[0];
      if (!row) continue; // (a light's own line, with no crosswalk behind it)
      const dir = Math.sign(row[0]);
      found.lines++;
      const [X, Z] = [s.x + cx, s.z + cz];
      if (!junctions.some((q) => { const f = ((q.x - X) * ux + (q.z - Z) * uz) * dir; return f > 0 && f < 60 && Math.abs((q.x - X) * uz - (q.z - Z) * ux) < 25; })) found.nobody.push(at(X, Z));
    }
    // no lane line under a crosswalk's bars, and no bare ring where a scrap of median went
    const cut = clipAcross(roads);
    const bare = holes(cut.parts);
    found.holes += bare;
    if (bare > 8) found.open.push(`${t.id} ${bare.toFixed(0)} m2`);
    const scrap = roadGrid({ ...cut, parts: cut.parts.filter((p) => p.id.endsWith('median|filled')) }, () => true);
    const paved = roadGrid(cut, (m) => m.startsWith('road/') || m === 'corner' || m === 'curb' || m === 'median');
    for (const p of cut.parts.some((q) => q.id.endsWith('median|filled')) ? roads.parts : []) {
      if (p.material !== 'curb') continue;
      const v = p.positions;
      for (let n = 0; n < p.indices.length; n += 3) {
        const q = [0, 1, 2].map((e) => p.indices[n + e] * 3);
        if (Math.max(...q.map((e) => v[e + 1])) - Math.min(...q.map((e) => v[e + 1])) > 0.03) continue; // (its top)
        const [x, z] = [(v[q[0]] + v[q[1]] + v[q[2]]) / 3, (v[q[0] + 2] + v[q[1] + 2] + v[q[2] + 2]) / 3];
        if (!paved(x, z) && [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].some(([a, b]) => scrap(x + a, z + b))) found.rings.push(at(x + cx, z + cz));
      }
    }
    // the asphalt that takes a scrap's place comes up to the roads round it: no slit of sand
    const any = roadGrid(cut, (m) => m.startsWith('road/') || ['corner', 'curb', 'median', 'sidewalk', 'shoulder'].includes(m));
    for (const p of cut.parts) {
      if (!p.id.endsWith('median|filled')) continue;
      const v = p.positions;
      for (let n = 0; n < p.indices.length; n += 3) for (let e = 0; e < 3; e++) {
        const [a, b, c] = [0, 1, 2].map((k) => p.indices[n + ((e + k) % 3)] * 3);
        const [dx, dz] = [v[b] - v[a], v[b + 2] - v[a + 2]];
        const len = Math.hypot(dx, dz);
        const s = (Math.sign(dx * (v[c + 2] - v[a + 2]) - dz * (v[c] - v[a])) || 1) / (len || 1);
        for (let d = 0.25; d < len; d += 0.5) {
          const out = (m) => any(v[a] + (dx * d) / len + dz * s * m, v[a + 2] + (dz * d) / len - dx * s * m);
          found.fills++;
          if (!out(0.06) && out(0.7)) found.slits.push(at(v[a] + (dx * d) / len + cx, v[a + 2] + (dz * d) / len + cz));
        }
      }
    }
    const run = openJunctions(cut, streetLines(args.sets, [t.box[0] - 26, t.box[1] - 26, t.box[2] + 26, t.box[3] + 26]), [...marked, ...mouths], cx, cz);
    let step = run.next();
    while (!step.done) step = run.next();
    for (const p of roads.parts) {
      const k = parseRoadKey(p.material);
      if (k?.kind !== 'one' || k.lanes < 2 || k.prim === 'P13') continue;
      found.striped += p.indices.length;
      if (linesOf(k).filter((l) => l.dashed).length !== k.lanes - 1) found.unlined.add(p.material);
    }
    // a ramp ends at the edge of the freeway's lanes: its own lines do not run on across them
    const [ramps, freeway] = [/^road\/P[4-8]\//, /^road\/P[12]\//].map((m) => ({ ...step.value, parts: step.value.parts.filter((p) => m.test(p.material)) }));
    const onFreeway = ramps.parts.length && freeway.parts.length ? roadLevels(freeway, () => 0) : null;
    for (const p of onFreeway ? ramps.parts : []) {
      const v = p.positions;
      for (let n = 0; n < p.indices.length; n += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => p.indices[n + k] * 3);
        const area = Math.abs((v[b] - v[a]) * (v[c + 2] - v[a + 2]) - (v[b + 2] - v[a + 2]) * (v[c] - v[a])) / 2;
        const many = Math.ceil(Math.sqrt(area)) + 1;
        let on = 0;
        for (let i = 0; i < many; i++) for (let j = 0; j < many - i; j++) {
          const [f, g] = [(i + 1 / 3) / many, (j + 1 / 3) / many];
          const [x, y, z] = [0, 1, 2].map((k) => v[a + k] + (v[b + k] - v[a + k]) * f + (v[c + k] - v[a + k]) * g);
          const lane = onFreeway.near(x, z, y);
          if (lane !== undefined && Math.abs(lane - y) < 0.3) on++;
        }
        const m2 = (area * on) / ((many * (many + 1)) / 2);
        found.across += m2;
        if (m2 > 5) found.ramps.push(at(v[a] + cx, v[a + 2] + cz));
      }
    }
    const near = pavedNear(roads.parts);
    const bricks = roadGrid(step.value, (m) => m === 'median');
    for (const p of medianPalms(roads, 16, 3.5, [], (x, z) => !near(x, z, 0.75), step.value)) {
      found.palms++;
      if (!bricks(p.x, p.z)) found.stray.push(at(p.x + cx, p.z + cz));
    }
    const paint = roadGrid(step.value, (m) => { const key = parseRoadKey(m); return !!key && linesOf(key).length > 0; });
    for (const b of bars) {
      if (b.x < t.box[0] - cx + 4 || b.x > t.box[2] - cx - 4 || b.z < t.box[1] - cz + 4 || b.z > t.box[3] - cz - 4) continue;
      found.bars++;
      if (paint(b.x, b.z)) found.lined.push(at(b.x + cx, b.z + cz));
    }
  }
  assert.ok(TILES.length > 90 && found.lanes > 3000 && found.walks > 10000 && found.corners > 8000 && found.rows > 15000 && found.lines > 500, JSON.stringify(Object.fromEntries(Object.entries(found).map(([k, v]) => [k, Array.isArray(v) ? v.length : v]))));
});

test('on a two-way street the yellow line has the lanes of each direction on its own side, and nobody drives on a line', () => {
  assert.deepEqual(found.wrongSide.slice(0, 5), [], say(found.wrongSide));
  assert.deepEqual(found.onLine.slice(0, 5), [], say(found.onLine));
});

test('people walk beside a road and not in its outer lane, also where it spreads', () => {
  assert.ok(found.inLane.length < found.walks * 0.002, `${say(found.inLane)} of ${found.walks}`);
});

test('the corner between two streets joins their edges and does not stand out over the walk', () => {
  assert.deepEqual(found.far.filter((s) => Number.parseFloat(s) > 13), [], say(found.far));
  assert.ok(found.out < found.corners * 0.2, `${found.out.toFixed(0)} m of the sides of ${found.corners} corners lie off every road`);
});

test('one row of bars over a road at a time, a stop line only where a junction is ahead, and no lane line under the bars', () => {
  assert.deepEqual(found.twice.slice(0, 5), [], say(found.twice));
  assert.ok(found.nobody.length <= found.lines * 0.02, `${say(found.nobody)} of ${found.lines}`);
  assert.ok(found.lined.length <= found.bars * 0.002, `${say(found.lined)} of ${found.bars}`);
  assert.ok(found.rings.length < 10, `bare ground round where a scrap of median went: ${say(found.rings)}`);
  assert.ok(found.fills > 1000 && found.slits.length < found.fills * 0.01, `slits of sand round it: ${say(found.slits)} of ${found.fills}`);
});

test('crosswalks and stop lines lie on the road, at its height: none on the ground under a bridge or on the walk over a tunnel', () => {
  assert.ok(found.paint > 40000 && found.raised > 500, `${found.paint} pieces of paint, ${found.raised} of them on raised roads`);
  assert.ok(found.off.length < found.paint * 0.002, say(found.off)); // (the last bar of a row can reach over the curb)
});

test('where a ramp joins a freeway its shoulder does not lie across the lanes, and on a bridge the two roads are not in one plane (they flickered)', () => {
  assert.ok(found.grey < 3000, `${found.grey} m2 of lanes lie under a shoulder`);
  assert.ok(found.one < 100, `${found.one} m2 of two roads in one plane`);
});

test('where two lanes or more run the same way there are lines between them, past the airport terminals too', () => {
  assert.ok(found.striped > 1e5, `${found.striped} corners looked at`);
  assert.deepEqual([...found.unlined], []);
});

test('a ramp ends at the edge of the freeway it joins, and its lines do not run on across the lanes', () => {
  assert.ok(found.across < 400, `${found.across.toFixed(0)} m2 of ramps lie on the lanes of a freeway: ${say(found.ramps)}`);
});

test('a median is no wider than a median, both halves of the street draw theirs, and no ground shows between them', () => {
  assert.ok(found.holes < 600, `${found.holes.toFixed(0)} m2 of ground shows inside the medians: ${say(found.open)}`);
  const wide = [];
  const bare = [];
  let all = 0;
  const done = new Set();
  for (const t of TILES) {
    const net = netOf([{ id: 'south', chunks: t.chunks }]);
    for (const [id, p] of net.pair) {
      const w = net.byId.get(id);
      const mid = w.pts[w.pts.length >> 1];
      if (done.has(id) || primOf(w, net) !== 'P9' || mid[0] < t.box[0] || mid[0] >= t.box[2] || mid[1] < t.box[1] || mid[1] >= t.box[3]) continue;
      done.add(id);
      specsOf(w, 'P9', net).forEach((s, i) => {
        if (s.median > MEDIAN_MAX_M) wide.push(`${w.tags.name} ${s.median.toFixed(0)} m ${at(...w.pts[i])}`);
        if (s.median <= 1) return;
        const long = Math.hypot(w.pts[i + 1][0] - w.pts[i][0], w.pts[i + 1][1] - w.pts[i][1]);
        const other = net.byId.get(p.by[i]);
        all += long;
        if (!net.pair.has(p.by[i]) || primOf(other, net) !== 'P9' || !specsOf(other, 'P9', net).some((q) => q.median > 0.5)) bare.push([long, `${other.tags.name} ${at(...w.pts[i])}`]);
      });
    }
  }
  assert.deepEqual(wide, []);
  const m = bare.reduce((a, b) => a + b[0], 0);
  assert.ok(all > 100000 && m < all * 0.005, `${m.toFixed(0)} m of ${all.toFixed(0)} m of median is bare on one side: ${say(bare.map((b) => b[1]))}`);
});

test('the palms of a median stand in it, and not in the junction that was opened through it', () => {
  assert.ok(found.palms > 900, `${found.palms} palms`);
  assert.deepEqual(found.stray, [], say(found.stray));
});

test('a street or a freeway that goes on into a wider one, or splits into two halves, spreads to their edges: the curb does not jump out', () => {
  const jumps = [];
  const done = new Set();
  for (const t of TILES) {
    const net = netOf([{ id: 'south', chunks: t.chunks }]);
    const lines = drawnLines(net);
    for (const [id, e] of goesOnTo(net)) {
      const w = net.byId.get(id);
      if (w.cls === 'service' || w.tags.tunnel === 'yes') continue; // (a drive's mouth is a dropped curb)
      const drawn = lines(w, undefined);
      for (const [other, last] of [[e.beforeHalf, false], [e.afterHalf, true]]) {
        if (other === undefined || done.has(`${id}/${last}`) || !drawn.length) continue;
        done.add(`${id}/${last}`);
        const p = last ? drawn[drawn.length - 1] : drawn[0];
        const wide = last ? p.wide[p.wide.length - 1] : p.wide[0];
        if (other - e.half - wide > 0.5) jumps.push(`${(other - e.half - wide).toFixed(1)} m ${w.tags.name ?? w.cls} ${at(...p.pts[last ? p.pts.length - 1 : 0])}`);
      }
    }
  }
  assert.ok(done.size > 1500, `${done.size} ends`);
  assert.deepEqual(jumps.slice(0, 5), [], say(jumps));
});

test('roads that meet are at one height where they meet: no step from one bridge to the next', () => {
  const steps = new Set();
  let met = 0;
  for (const t of TILES) {
    const net = netOf([{ id: 'south', chunks: t.chunks }]);
    const high = new Map(net.ways.filter((w) => w.k === 'road').map((w) => [w.id, heightsOf(net, w)]));
    for (const [n, ids] of net.nodeWays) {
      const hs = ids.flatMap((id) => {
        const w = net.byId.get(id);
        if (w.k !== 'road' || w.tags.tunnel) return []; // (a resort's tunnel begins under its own ramp)
        const i = w.nodes.indexOf(n);
        const [x, z] = w.pts[i];
        return x >= t.box[0] && x < t.box[2] && z >= t.box[1] && z < t.box[3] ? [{ h: high.get(id)[i], w, x, z }] : [];
      });
      if (hs.length < 2) continue;
      met++;
      const d = Math.max(...hs.map((q) => q.h)) - Math.min(...hs.map((q) => q.h));
      if (d > 0.1) steps.add(`${d.toFixed(1)} m ${at(hs[0].x, hs[0].z)}`);
    }
  }
  assert.ok(met > 9000, `${met} places`);
  assert.deepEqual([...steps], []);
});

/** Laid flat on purpose, with what crosses them: the terminals' decks (airportPlan.ts), Desert Inn Road in its cutting, Sunset Road over the connector's two
 *  links, the Beltway's ramp that ends past the edge, and the two ramps that wind down beneath Harmon Circle. */
const FLAT = [[1950, 2450, 2390, 3250], [2700, 3000, 3900, 3250], [1700, -1640, 1850, -1580], [2340, 4780, 2450, 4830], [2100, 5600, 2170, 5680], [-440, 630, -370, 710]];

test('a road that crosses another without meeting it goes over it or under it, and not through it', () => {
  const through = new Map();
  let crossings = 0;
  for (const t of TILES) {
    const net = netOf([{ id: 'south', chunks: t.chunks }]);
    const pieces = net.ways.filter((w) => w.k === 'road' && w.cls !== 'service').flatMap((w) => {
      const h = heightsOf(net, w);
      return w.pts.slice(1).map((q, i) => ({ w, a: w.pts[i], b: q, ha: h[i], hb: h[i + 1] }));
    });
    const cells = new Map();
    pieces.forEach((p, k) => {
      for (let i = Math.floor(Math.min(p.a[0], p.b[0]) / 40); i <= Math.floor(Math.max(p.a[0], p.b[0]) / 40); i++) for (let j = Math.floor(Math.min(p.a[1], p.b[1]) / 40); j <= Math.floor(Math.max(p.a[1], p.b[1]) / 40); j++) {
        const key = `${i},${j}`;
        (cells.get(key) ?? cells.set(key, []).get(key)).push(k);
      }
    });
    for (const c of cells.values()) for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
      const [p, q] = [pieces[c[i]], pieces[c[j]]];
      if (p.w === q.w || p.w.nodes.some((n) => q.w.nodes.includes(n))) continue;
      const [ux, uz, vx, vz] = [p.b[0] - p.a[0], p.b[1] - p.a[1], q.b[0] - q.a[0], q.b[1] - q.a[1]];
      const d = ux * vz - uz * vx;
      if (Math.abs(d) < 0.3 * Math.hypot(ux, uz) * Math.hypot(vx, vz)) continue; // (side by side, on its way in)
      const f = ((q.a[0] - p.a[0]) * vz - (q.a[1] - p.a[1]) * vx) / d;
      const g = ((q.a[0] - p.a[0]) * uz - (q.a[1] - p.a[1]) * ux) / d;
      if (f < 0 || f > 1 || g < 0 || g > 1) continue;
      const [x, z] = [p.a[0] + ux * f, p.a[1] + uz * f];
      if (x < t.box[0] || x >= t.box[2] || z < t.box[1] || z >= t.box[3] || FLAT.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) continue;
      crossings++;
      const room = Math.abs(p.ha * (1 - f) + p.hb * f - q.ha * (1 - g) - q.hb * g);
      if (room < 3.5) through.set([p.w.id, q.w.id].sort().join('/'), `${room.toFixed(1)} m ${p.w.tags.name ?? p.w.cls} and ${q.w.tags.name ?? q.w.cls} ${at(x, z)}`);
    }
  }
  assert.ok(crossings > 250, `${crossings} crossings`);
  assert.deepEqual([...through.values()], []);
});

test('a crosswalk stands clear of the lanes of the street beside it, and the two halves of one make one row', () => {
  const inside = [];
  const steps = [];
  let n = 0;
  let pairs = 0;
  const done = new Set();
  for (const t of TILES) {
    const [x0, z0, x1, z1] = t.box;
    const ways = [...new Map(t.chunks.flatMap((c) => c.ways).filter((w) => w.k === 'road').map((w) => [w.id, w])).values()];
    const streets = streetLines([{ id: 'south', chunks: t.chunks }], [x0 - 30, z0 - 30, x1 + 30, z1 + 30]);
    const rows = [];
    for (const q of new Map(t.chunks.flatMap((c) => c.nodes).map((c) => [c.id, c])).values()) {
      if (!paintedCrossing(q.tags) || goneCrossing(q.id) || q.x < x0 - 30 || q.x >= x1 + 30 || q.z < z0 - 30 || q.z >= z1 + 30) continue;
      const way = ways.find((w) => w.nodes.includes(q.id));
      if (!way) continue;
      const i = way.nodes.indexOf(q.id);
      const [a, b] = [way.pts[Math.max(0, i - 1)], way.pts[Math.min(way.pts.length - 1, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const [mx, mz] = crossingMove(q.id);
      rows.push({ id: q.id, x: q.x + mx, z: q.z + mz, ux, uz, axis: crossingAxis(q.id) ?? [-uz, ux], way, here: q.x >= x0 && q.x < x1 && q.z >= z0 && q.z < z1 });
    }
    for (const q of rows) {
      if (!q.here || done.has(q.id)) continue;
      done.add(q.id);
      n++;
      for (const [ax, az, bx, bz, half, id, up] of streets) {
        const other = ways.find((w) => w.id === id);
        if (up > 1 || id === q.way.id || (other?.tags.name && other.tags.name === q.way.tags.name)) continue;
        const [dx, dz] = [bx - ax, bz - az];
        const l = Math.hypot(dx, dz) || 1;
        if (Math.abs(q.ux * dz - q.uz * dx) / l < 0.5) continue;
        const f = Math.max(0, Math.min(1, ((q.x - ax) * dx + (q.z - az) * dz) / (l * l)));
        if (Math.hypot(q.x - ax - dx * f, q.z - az - dz * f) < half + 1) {
          inside.push(`${q.way.tags.name ?? q.way.cls} ${at(q.x, q.z)}`);
          break;
        }
      }
      for (const o of rows) {
        if (o.id <= q.id || Math.abs(o.ux * q.ux + o.uz * q.uz) < 0.9 || Math.hypot(o.x - q.x, o.z - q.z) > 25) continue;
        const [cx, cz] = q.axis;
        const step = Math.abs(((o.x - q.x) * cz - (o.z - q.z) * cx) / (q.ux * cz - q.uz * cx));
        if (step > 3) continue;
        pairs++;
        if (step > 0.8) steps.push(`${step.toFixed(1)} m ${at(q.x, q.z)}`);
      }
    }
  }
  assert.ok(n > 2000 && pairs > 300, `${n} crosswalks, ${pairs} pairs of halves`);
  assert.ok(inside.length < n * 0.03, `${say(inside)} of ${n}`);
  assert.ok(steps.length < pairs * 0.06, `${say(steps)} of ${pairs}`);
});
