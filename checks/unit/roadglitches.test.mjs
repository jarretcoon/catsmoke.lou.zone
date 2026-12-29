// What went wrong on the roads of the true-size map, street after street (found from straight above, 12-28), asked of every road on it: lines and lanes that
// disagree, medians that are half bare or a block wide, crosswalks in the lanes, twice over one road or in two steps, stop lines for nobody, corners that stand
// out over the walk, and walkers in the outer lane.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { ROAD_TILES } from '../../src/districts/downtownPlan.ts';
import { openJunctions } from '../../src/districts/openJunctions.ts';
import { besideOwn, createPavement } from '../../src/districts/pavement.ts';
import { medianPalms } from '../../src/districts/s1Median.ts';
import { clipAcross, roadGrid, roadLevels } from '../../src/districts/stripClip.ts';
import { crosswalks, junctionPaint } from '../../src/districts/stripCrossings.ts';
import { localChunks, oneOwner } from '../../src/districts/stripTiles.ts';
import { crossingAxis, crossingMove, goneCrossing, paintedCrossing } from '../../src/world/crossingAxes.ts';
import * as R from '../../src/world/realScale.ts';
import { buildDistrict } from '../../src/world/roadGen.ts';
import { drawnLines, goesOnTo, netOf, pavedLines, streetLines } from '../../src/world/roadgen/build.ts';
import { STEEPER } from '../../src/world/roadgen/levels.ts';
import { DECK_GRADE, gradeOf, heightAt, heightsOf, isDeck, isUnderground, stationsOf } from '../../src/world/roadgen/network.ts';
import { MEDIAN_MAX_M } from '../../src/world/roadgen/consts.ts';
import { primOf } from '../../src/world/roadgen/network.ts';
import { pathsOf } from '../../src/world/roadgen/paths.ts';
import { pavedNear } from '../../src/world/roadgen/paved.ts';
import { specsOf } from '../../src/world/roadgen/section.ts';
import { linesOf, parseRoadKey } from '../../src/world/roadKit.ts';
import { airportTiles, trafficTiles } from './lib/traffic-tiles.mjs';

const read = (area) => fs.readdirSync(`data/osm/chunks/${area}`).filter((f) => /^e.*\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(`data/osm/chunks/${area}/${f}`, 'utf8')));
const middle = [...oneOwner(read('strat'), read('downtown')), JSON.parse(fs.readFileSync('data/street/seam.json', 'utf8'))];
const seen = new Set();
const TILES = [...trafficTiles(), ...airportTiles(), ...ROAD_TILES.map((t) => ({ id: t.id, chunks: localChunks(t, middle), box: [t.x0, t.z0, t.x1, t.z1] }))].filter((t) => t.id.startsWith('metro') === (process.env.VALLEY === '1') && !seen.has(t.id) && seen.add(t.id));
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
/** The shards of sidewalk (or of median) in a junction: pieces no longer than 5 m with asphalt, or for a walk a median, round four fifths of them. Squares of 0.8 m. */
function shards(parts, what = 'sidewalk', beside = /^(road|corner|median)/) {
  const S = 0.8;
  const K = 100003;
  const squares = (kind) => {
    const out = new Set();
    for (const p of parts) {
      if (!kind(p)) continue;
      const v = p.positions;
      for (let n = 0; n < p.indices.length; n += 3) {
        const [a, b, c] = [p.indices[n] * 3, p.indices[n + 1] * 3, p.indices[n + 2] * 3];
        const many = Math.ceil(Math.max(Math.hypot(v[b] - v[a], v[b + 2] - v[a + 2]), Math.hypot(v[c] - v[a], v[c + 2] - v[a + 2]), Math.hypot(v[c] - v[b], v[c + 2] - v[b + 2])) / 0.6);
        for (let i = 0; i <= many; i++) for (let j = 0; j <= many - i; j++) out.add(Math.floor((v[a] + ((v[b] - v[a]) * i + (v[c] - v[a]) * j) / many) / S) * K + Math.floor((v[a + 2] + ((v[b + 2] - v[a + 2]) * i + (v[c + 2] - v[a + 2]) * j) / many) / S));
      }
    }
    return out;
  };
  const walk = squares((p) => p.material === what);
  const round = squares((p) => beside.test(p.material));
  const out = [];
  const seen = new Set();
  const step = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => i * K + j)).filter(Boolean);
  for (const first of walk) {
    if (seen.has(first)) continue;
    seen.add(first);
    const piece = [first];
    const rim = new Set();
    for (let n = 0; n < piece.length; n++) for (const d of step) {
      const k = piece[n] + d;
      if (!walk.has(k)) rim.add(k);
      else if (!seen.has(k)) seen.add(k), piece.push(k);
    }
    const [i, j] = [piece.map((k) => Math.round(k / K)), piece.map((k) => k - Math.round(k / K) * K)];
    if ((Math.max(...i.slice(0, 200)) - Math.min(...i.slice(0, 200)) + 1) * S > 5 || (Math.max(...j.slice(0, 200)) - Math.min(...j.slice(0, 200)) + 1) * S > 5) continue;
    if ([...rim].filter((k) => round.has(k)).length >= rim.size * 0.85) out.push([i[0] * S, j[0] * S, piece]);
  }
  return out;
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
  // the height of each surface at a point
  const heights = (x, z) => (cells.get(Math.floor(x / S) * 100003 + Math.floor(z / S)) ?? []).flatMap(([p, n]) => {
    const hit = under([{ positions: p.positions, indices: p.indices.slice(n, n + 3) }], x, z);
    return hit ? [[0, 1, 2].reduce((s, e) => s + hit[2][e] * p.positions[p.indices[n + e] * 3 + 1], 0)] : [];
  });
  return { on: (x, y, z) => heights(x, z).some((h) => Math.abs(h - y) < 0.2), covered: (x, y, z) => heights(x, z).some((h) => h > y + 0.03 && h < y + 1.8) };
}

const found = { street: 0, speared: [], hidden: [], tangled: [], through: [], plane: [], shards: [], crumbs: [], asked: 0, notThere: 0, ownLines: 0, ownAsked: 0, striped: 0, unlined: new Set(), across: 0, ramps: [], paint: 0, raised: 0, off: [], lanes: 0, wrongSide: [], onLine: [], walks: 0, inLane: [], corners: 0, out: 0, far: [], rows: 0, twice: [], lines: 0, nobody: [], bars: 0, lined: [], rings: [], fills: 0, slits: [], palms: 0, stray: [], grey: 0, one: 0, holes: 0, open: [] };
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
    // rows of bars end where they meet: not through each other, not past each other, and no stop line runs through them
    const rowsOf = new Map();
    const spot = (x, z, i = 0, j = 0) => (Math.floor(x / 6) + i) * 100003 + Math.floor(z / 6) + j;
    const crosswalk = [...marked, ...mouths].filter((b) => !b.len);
    for (const b of crosswalk) rowsOf.set(spot(b.x, b.z), [...(rowsOf.get(spot(b.x, b.z)) ?? []), b]);
    const round = (x, z) => [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => rowsOf.get(spot(x, z, i, j)) ?? []));
    for (const b of crosswalk) {
      const [s, c] = [Math.sin(b.yaw), Math.cos(b.yaw)];
      const others = round(b.x, b.z).filter((q) => Math.abs(Math.sin(q.yaw - b.yaw)) > 0.35).map((q) => [(q.x - b.x) * s + (q.z - b.z) * c, (q.x - b.x) * c - (q.z - b.z) * s, q.yaw]);
      if (others.some(([f, a]) => Math.hypot(f, a) < 1.3)) found.tangled.push(at(b.x + cx, b.z + cz));
      if (others.some(([f, a, y]) => f > 1.8 && f < 5 && others.some(([g, d, w]) => g < -1.8 && g > -5 && Math.abs(Math.sin(y - w)) < 0.02 && Math.abs(a + ((d - a) * f) / (f - g)) < 0.7))) found.through.push(at(b.x + cx, b.z + cz));
    }
    for (const l of marked.filter((q) => q.len)) {
      const [s, c] = [Math.sin(l.yaw), Math.cos(l.yaw)];
      for (let w = 1 - l.w / 2; w < l.w / 2 - 1; w += 2) {
        const [x, z] = [l.x + c * w, l.z - s * w];
        if (round(x, z).some((b) => Math.abs((x - b.x) * Math.sin(b.yaw) + (z - b.z) * Math.cos(b.yaw)) < 1.4 && Math.abs((x - b.x) * Math.cos(b.yaw) - (z - b.z) * Math.sin(b.yaw)) < 0.3)) {
          found.through.push(`stop line ${at(l.x + cx, l.z + cz)}`);
          break;
        }
      }
    }
    // the paint lies on a road, up on its ramps too
    const roadBy = roadAt(roads.parts);
    for (const s of [...marked, ...mouths]) {
      found.paint++;
      if (s.y) found.raised++;
      const y = R.y(s.x + cx, s.z + cz) + (s.y ?? 0);
      if (!roadBy.on(s.x, y, s.z)) found.off.push(at(s.x + cx, s.z + cz));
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
    // as they are drawn: a freeway's shoulder over somebody's lanes, and two roads in one plane on a bridge
    for (const [top, ...under] of stacks(step.value.parts).values()) {
      if (top[2] === 'shoulder' && under.some((q) => q[2].startsWith('road/') && top[0] - q[0] < 0.4)) found.grey++;
      else if (top[0] > 1 && under.length && top[0] - under[0][0] < 1e-4 && wayOf(top[1]) !== wayOf(under[0][1]) && top[2] !== under[0][2]) found.one++;
    }
    const seen = roadAt(step.value.parts);
    for (const s of [...marked, ...mouths]) if (seen.covered(s.x, R.y(s.x + cx, s.z + cz) + (s.y ?? 0), s.z)) found.hidden.push(at(s.x + cx, s.z + cz));
    for (const p of roads.parts) {
      const k = parseRoadKey(p.material);
      if (k?.kind !== 'one' || k.lanes < 2 || k.prim === 'P13') continue;
      found.striped += p.indices.length;
      if (linesOf(k).filter((l) => l.dashed).length !== k.lanes - 1) found.unlined.add(p.material);
    }
    // a ramp ends at the edge of the freeway's lanes: its own lines do not run on across them
    // (and what joins a big street ends at the street's lanes, shoulders too)
    for (const [top, joining, level, sum] of [[/^road\/P[12]\//, /^road\/P[4-8]\//, 0.3, 'across'], [/^road\/P(3|9|10|12)\//, /^(road\/P[4-8]\/|shoulder)/, 0.012, 'street']]) {
      const [ramps, freeway] = [joining, top].map((m) => ({ ...step.value, parts: step.value.parts.filter((p) => m.test(p.material)) }));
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
            if (lane !== undefined && Math.abs(lane - y) < level) on++;
          }
          const m2 = (area * on) / ((many * (many + 1)) / 2);
          found[sum] += m2;
          if (m2 > 5) found.ramps.push(`${sum} ${at(v[a] + cx, v[a + 2] + cz)}`);
        }
    }
    }
    // light concrete and asphalt in one plane, and shards of a walk against a median's nose
    for (const l of stacks(step.value.parts).values()) {
      const kinds = l.filter((q) => q[2] !== 'shoulder' && l[0][0] - q[0] < 0.012).map((q) => q[2].endsWith('/concrete'));
      if (kinds.includes(true) && kinds.includes(false)) found.plane.push(1);
    }
    for (const [x, z] of shards(step.value.parts)) if (Math.max(Math.abs(x) - (t.box[2] - t.box[0]) / 2, Math.abs(z) - (t.box[3] - t.box[1]) / 2) < -8) found.shards.push(at(x + cx, z + cz));
    const brick = new Map(); // (square metres of it by square: slivers between the two curbs of a narrow divider are no island)
    for (const p of step.value.parts) if (p.material === 'median') for (let n = 0, v = p.positions; n < p.indices.length; n += 3) {
      const [a, b, c] = [p.indices[n] * 3, p.indices[n + 1] * 3, p.indices[n + 2] * 3];
      const k = Math.floor((v[a] + v[b] + v[c]) / 2.4) * 100003 + Math.floor((v[a + 2] + v[b + 2] + v[c + 2]) / 2.4);
      brick.set(k, (brick.get(k) ?? 0) + Math.abs((v[b] - v[a]) * (v[c + 2] - v[a + 2]) - (v[c] - v[a]) * (v[b + 2] - v[a + 2])) / 2);
    }
    for (const [x, z, piece] of shards(step.value.parts, 'median', /^(road|corner)/)) if (Math.max(Math.abs(x) - (t.box[2] - t.box[0]) / 2, Math.abs(z) - (t.box[3] - t.box[1]) / 2) < -8 && piece.reduce((s, k) => s + (brick.get(k) ?? 0), 0) > 1.2) found.crumbs.push(at(x + cx, z + cz));
    // near a border the game asks the lines of the map where asphalt lies, and cuts the brick and the curbs there: where a road ends, they end
    const map = createPavement();
    const its = pavedLines(args.sets, t.box);
    map.add(its);
    const beside = besideOwn(its, map.near, 0, 0);
    const brickAt = roadGrid(step.value, (m) => m === 'median');
    const laid = roadGrid(roads, (m) => /^(road|corner|shoulder|deck)/.test(m));
    for (let x = t.box[0] + 0.5; x < t.box[2]; x++) for (let z = t.box[1] + 0.5; z < t.box[3]; z++) {
      if (Math.min(x - t.box[0], t.box[2] - x, z - t.box[1], t.box[3] - z) > 26 || !map.near(x, z, -0.25)) continue;
      found.asked++;
      if (!laid(x - cx, z - cz)) found.notThere++;
      if (brickAt(x - cx, z - cz)) found.ownLines++;
      if (beside(x, z)) found.ownAsked++;
    }
    const near = pavedNear(roads.parts);
    const bricks = roadGrid(step.value, (m) => m === 'median');
    const aloft = roadGrid({ ...step.value, parts: step.value.parts.filter((p) => !/^(pole|signal)/.test(p.material)).map((p) => ({ ...p, indices: p.indices.filter((_, i) => p.positions[p.indices[i - (i % 3)] * 3 + 1] > 2.5) })) }, () => true);
    for (const p of medianPalms(roads, 16, 3.5, [], (x, z) => !near(x, z, 0.75), step.value)) {
      found.palms++;
      if (!bricks(p.x, p.z)) found.stray.push(at(p.x + cx, p.z + cz));
      if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => aloft(p.x + a, p.z + b))) found.speared.push(at(p.x + cx, p.z + cz));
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

test('at a corner the crosswalks of two streets end where they meet: no tangle of bars, no row that goes on past the other, no stop line through one', () => {
  assert.ok(found.tangled.length < found.bars * 0.004, `${say(found.tangled)} of ${found.bars}`);
  assert.ok(found.through.length < 8, say(found.through));
});

test('crosswalks and stop lines lie on the road, at its height: none on the ground under a bridge or on the walk over a tunnel', () => {
  assert.ok(found.paint > 40000 && found.raised > 500, `${found.paint} pieces of paint, ${found.raised} of them on raised roads`);
  assert.ok(found.off.length < found.paint * 0.002, say(found.off)); // (the last bar of a row can reach over the curb)
  assert.ok(found.hidden.length < 5, `under the asphalt: ${say(found.hidden)}`); // (where a street starts to climb in its junction, two surfaces lie one over the other)
});

test('where a ramp joins a freeway its shoulder does not lie across the lanes, and on a bridge the two roads are not in one plane (they flickered)', () => {
  assert.ok(found.grey < 700, `${found.grey} m2 of lanes lie under a shoulder`);
  assert.ok(found.one < 100, `${found.one} m2 of two roads in one plane`);
});

test('where two lanes or more run the same way there are lines between them, past the airport terminals too', () => {
  assert.ok(found.striped > 1e5, `${found.striped} corners looked at`);
  assert.deepEqual([...found.unlined], []);
});

test('a ramp ends at the edge of the freeway or the big street it joins, and its lines do not run on across the lanes', () => {
  assert.ok(found.across < 400, `${found.across.toFixed(0)} m2 of ramps lie on the lanes of a freeway: ${say(found.ramps)}`);
  assert.ok(found.street < 400, `${found.street.toFixed(0)} m2 of ramps, turn lanes and shoulders lie on the lanes of a street: ${say(found.ramps)}`);
});

test('the concrete of a bridge and the asphalt of the next road do not lie in one plane (from the air they flickered)', () => {
  assert.ok(found.plane.length < 40, `${found.plane.length} m2`);
});

test('no shard of sidewalk lies in a junction, against the nose of a median either', () => {
  assert.ok(found.shards.length < 40, say(found.shards));
});

test('no small island of brick is left standing on the asphalt where two streets cut through a median', () => {
  assert.equal(found.crumbs.length, 0, say(found.crumbs));
});

test('the map of the pavement ends where a road ends: past it the median was cut away and bare sand lay in the junction', () => {
  assert.ok(found.asked > 1e6, `${found.asked} m2 asked`);
  assert.ok(found.notThere < found.asked * 0.006, `${found.notThere} m2 of ${found.asked} have no asphalt`);
});

test('a piece of the map asks its neighbours alone where to cut its medians: its own lines there are wider than its streets in places, and left strips of sand', () => {
  assert.ok(found.ownLines > 50, `${found.ownLines} m2 of median lie under the lines of their own streets`);
  assert.equal(found.ownAsked, 0);
  for (const f of ['roadPlan.ts', 's1Boulevard.district.ts']) assert.match(fs.readFileSync(`src/districts/${f}`, 'utf8'), /nextDoor = .*theirs\(x, z\)/, `${f} asks its own lines too`);
});

test('two floors that lie over each other are not in one plane: the paving of Town Square over the sand of the Boulevard showed it through in stripes', () => {
  const floorOf = (file, sign) => {
    const line = fs.readFileSync(`src/districts/${file}`, 'utf8').split('\n').find((l) => l.includes('b.floor(') && l.includes(sign));
    return { y: Number(/, (-[\d.]+)\);/.exec(line)[1]), units: Number(/GROUND_FLOOR_UNITS(?: - (\d+))?/.exec(line)[1] ?? 0) };
  };
  const [sand, paving] = [floorOf('s1Boulevard.district.ts', 'map: ground'), floorOf('s2TownSquare.district.ts', '0x77746f')];
  assert.ok(paving.y - sand.y > 0.004 && paving.units - sand.units >= 5, JSON.stringify([sand, paving]));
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
  assert.deepEqual(found.speared, [], `palms coming up through a bridge: ${say(found.speared)}`);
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

test('roads that lie side by side are at one height: no step between a ramp and the freeway it leaves, nor between the two halves of a street', () => {
  const steps = new Map();
  const halves = new Map();
  const steep = [];
  const border = new Map();
  let [stepM, halfM, along] = [0, 0, 0];
  const inside = (t, [x, z]) => x >= t.box[0] && x < t.box[2] && z >= t.box[1] && z < t.box[3];
  for (const t of TILES) {
    const net = netOf([{ id: 'south', chunks: t.chunks }]);
    const roads = net.ways.filter((w) => w.k === 'road' && w.pts.length > 1 && !isUnderground(w) && !w.tags.sunk);
    const half = new Map(roads.map((w) => [w.id, specsOf(w, primOf(w, net), net)[0].width / 2]));
    const pieces = [];
    const cells = new Map();
    for (const w of roads) {
      const on = stationsOf(net, w);
      const up = on.some((s) => s.h > 0.05);
      for (let i = 0; i + 1 < on.length; i++) {
        const [a, b] = [on[i], on[i + 1]];
        const long = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]);
        if (long < 0.01) continue;
        const it = { w, up, a: a.p, u: [(b.p[0] - a.p[0]) / long, (b.p[1] - a.p[1]) / long], long, ha: a.h, hb: b.h };
        pieces.push(it);
        for (let s = 0; s < long + 20; s += 20) {
          const key = `${Math.floor((a.p[0] + it.u[0] * Math.min(s, long)) / 40)},${Math.floor((a.p[1] + it.u[1] * Math.min(s, long)) / 40)}`;
          (cells.get(key) ?? cells.set(key, new Set()).get(key)).add(it);
        }
        const mid = [(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2];
        const most = isDeck(w) ? DECK_GRADE : gradeOf(w) + STEEPER;
        if (up && long > 2 && w.cls !== 'service' && Math.abs(b.h - a.h) / long > most + 0.002 && inside(t, mid)) steep.push(`${((100 * Math.abs(b.h - a.h)) / long).toFixed(0)}% ${w.tags.name ?? w.cls} ${at(...mid)}`);
      }
      // (what two pieces of the map both draw is as high in the one as in the other where it goes over from this to that)
      if (up) for (let i = 0; i + 1 < w.pts.length; i++) for (const [n, v] of [[0, t.box[0]], [0, t.box[2]], [1, t.box[1]], [1, t.box[3]]]) {
        const f = (v - w.pts[i][n]) / (w.pts[i + 1][n] - w.pts[i][n]);
        const o = w.pts[i][1 - n] + (w.pts[i + 1][1 - n] - w.pts[i][1 - n]) * f;
        if (!(f >= 0 && f <= 1) || o < t.box[1 - n] || o > t.box[3 - n]) continue;
        const key = `${w.tags.name ?? w.cls} ${at(...(n ? [o, v] : [v, o]))}`;
        (border.get(key) ?? border.set(key, []).get(key)).push(heightAt(net, w)(i + f));
      }
    }
    for (const it of pieces) if (it.up) for (let s = 2; s < it.long; s += 4) {
      const p = [it.a[0] + it.u[0] * s, it.a[1] + it.u[1] * s];
      if (!inside(t, p)) continue;
      const h = it.ha + ((it.hb - it.ha) * s) / it.long;
      along += 4;
      const pair = net.pair.get(it.w.id);
      const near = new Map();
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of cells.get(`${Math.floor(p[0] / 40) + i},${Math.floor(p[1] / 40) + j}`) ?? []) {
        if (o.w === it.w || Math.abs(o.u[0] * it.u[0] + o.u[1] * it.u[1]) < 0.906) continue; // (within 25 degrees: running the same way)
        const f = (p[0] - o.a[0]) * o.u[0] + (p[1] - o.a[1]) * o.u[1];
        if (f < 0 || f > o.long) continue;
        const d = Math.abs((p[0] - o.a[0]) * o.u[1] - (p[1] - o.a[1]) * o.u[0]);
        if (d < (near.get(o.w.id)?.d ?? 30)) near.set(o.w.id, { d, step: Math.abs(o.ha + ((o.hb - o.ha) * f) / o.long - h), w: o.w });
      }
      for (const [id, n] of near) {
        const name = `${it.w.tags.name ?? it.w.cls} and ${n.w.tags.name ?? n.w.cls} ${at(...p)}`;
        if (n.d < half.get(it.w.id) + half.get(id) + 1 && n.step > 0.2 && n.step < 1.6) {
          stepM += 4;
          steps.set([it.w.id, id].sort().join('/'), name);
        } else if (pair && !/^(motorway|trunk)/.test(it.w.cls) && (pair.id === id || pair.facing.includes(id)) && n.step > 0.2 && n.step < 4) {
          halfM += 4;
          halves.set([it.w.id, id].sort().join('/'), name);
        }
      }
    }
  }
  const off = [...border].filter(([, hs]) => Math.max(...hs) - Math.min(...hs) > 0.1).map(([k, hs]) => `${(Math.max(...hs) - Math.min(...hs)).toFixed(1)} m ${k}`);
  assert.ok(along > 15000 && border.size > 50, `${along} m of raised road, ${border.size} places on a border`);
  // (where one must climb at once and the other must not there is a wall between them: 1.7 percent, and it was 6.4; of the halves 0.8, and it was 6.3)
  assert.ok(stepM < along * 0.02, `${stepM} m of ${along} m of raised road has a step beside it: ${say([...steps.values()])}`);
  assert.ok(halfM < along * 0.01, `${halfM} m of ${along} m has its other half at another height: ${say([...halves.values()])}`);
  assert.deepEqual(off, [], say(off));
  assert.deepEqual(steep, [], say(steep));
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
      const on = stationsOf(net, w);
      return on.slice(1).map((q, i) => ({ w, a: on[i].p, b: q.p, ha: on[i].h, hb: q.h }));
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
