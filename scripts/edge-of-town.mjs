// node scripts/edge-of-town.mjs : works out where the true-size map ends and writes what stands there: data/street/edge-roads.json (the roads that go on, see
// edge-roads.mjs) and data/street/edge.json (walls, rows of houses, closures; src/districts/edgePlan.ts says what each part means).
//
// How: everything the map draws is painted on a picture of 6 ft squares (edge-map.mjs), then the roads past the border. What is left, with its nooks and
// corners rounded off, is where the city would go on: the block wall runs along its rim, and the houses stand in rows behind it, back to back and front to
// front like the real tracts, each row as far from the wall all the way along.
import fs from 'node:fs';
import { netOf, pavedLines, streetLines } from '../src/world/roadgen/build.ts';
import { heightsOf } from '../src/world/roadgen/network.ts';
import { LID_HALF, RAIL_AT, edgeChunks, innerWays } from '../src/districts/edgePlan.ts';
import { planting, stopsOf, wallPieces } from '../src/districts/edgeCityPlan.ts';
import { inRing } from '../src/world/buildingGen.ts';
import { AREA, AREAS, CELL, CHUNKS, Grid, ROAD_TILES, TOWN_FROM_Z, WAYS, drawMap, onGround, onRoadTile } from './edge-map.mjs';
import { localChunks } from '../src/districts/stripTiles.ts';
import { EDGE_TILES, PAST_M, PORTALS, assemble, dist, onEdgeTile } from './edge-roads.mjs';

const N2 = (v) => Math.round(v * 100) / 100;
const N1 = (v) => Math.round(v * 10) / 10;

/** How far (m) behind a street's edge the wall stands: a walk, and a strip of gravel wide enough for a palm. */
const ROOM = 4.6;
/** The wall is traced this far off what is painted, so that the picture's squares do not show in it. */
const OFF = 3;
/** Gaps between lots that a square this wide does not fit in are not worth a wall: the wall runs straight past them. */
const NOOK = 92;
const TOWN_NOOK = 26;
/** Beside a freeway there is a shoulder and a slope first. */
const FREEWAY_ROOM = 11;
const RAIL_ROOM = 7;

// what is on a square: 1 the map, 2 a street past the border, 3 a freeway, 4 a railroad
const [MAP, STREET, FREEWAY, RAIL] = [1, 2, 3, 4];

export const roads = assemble();
export const roadFile = { ways: roads.ways, whole: roads.whole, inner: roads.inner, closed: roads.closed, portals: PORTALS.map((q) => { const l = Math.hypot(...q.out); return [q.at[0], q.at[1], +(q.out[0] / l).toFixed(4), +(q.out[1] / l).toFixed(4), q.half]; }) };
const freewayWay = (w) => /^(motorway|trunk)/.test(w?.cls ?? '');
const wayOf = new Map([...WAYS, ...roads.ways].map((w) => [w.id, w]));

const { grid, lines } = drawMap({ room: ROOM - OFF, yard: 1 });
// a car that turns from one drive of this lot into the other leaves their asphalt by a yard
grid.line(3658, 326, 3682, 347, 4, MAP);
/** Every street piece there is, the map's and those past it: [ax, az, bx, bz, half, way id, height]. */
export const streets = lines.flatMap((l) => l.streets);
export const paved = lines.flatMap((l) => l.paved);
for (const [ax, az, bx, bz, half, id] of streets) if (freewayWay(wayOf.get(id))) grid.line(ax, az, bx, bz, half + FREEWAY_ROOM - OFF, FREEWAY);
export const outer = [];
for (const t of EDGE_TILES) {
  const sets = [{ id: 'edge', chunks: edgeChunks(t, CHUNKS, roadFile) }];
  // (the drives among them first: a street's own walk goes over a drive's mouth)
  for (const [ax, az, bx, bz, half] of pavedLines(sets, [t.x0, t.z0, t.x1, t.z1])) { paved.push([ax, az, bx, bz, half]); grid.line(ax, az, bx, bz, half + 1, STREET); }
  for (const s of streetLines(sets, [t.x0, t.z0, t.x1, t.z1])) {
    outer.push(s);
    const free = freewayWay(wayOf.get(s[5]));
    grid.line(s[0], s[1], s[2], s[3], s[4] + (free ? FREEWAY_ROOM : ROOM) - OFF, free ? FREEWAY : STREET);
  }
}
// what begins inside the map and goes on out of it, inside
for (const t of ROAD_TILES) for (const s of streetLines([{ id: 'edge', chunks: localChunks(t, innerWays(roadFile)) }], [t.x0, t.z0, t.x1, t.z1])) {
  outer.push(s);
  const free = freewayWay(wayOf.get(s[5]));
  grid.line(s[0], s[1], s[2], s[3], s[4] + (free ? FREEWAY_ROOM : ROOM) - OFF, free ? FREEWAY : MAP);
}
/** The railroads, a few yards at a time, as far as somebody lays them. */
export const rails = [];
for (const w of WAYS) if (w.k === 'rail' && !w.tags.tunnel) for (let i = 0; i + 1 < w.pts.length; i++) {
  const [a, b] = [w.pts[i], w.pts[i + 1]];
  const n = Math.ceil(dist(a, b) / 4);
  const at = (k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
  for (let k = 0; k < n; k++) {
    const [p, q] = [at(k), at(k + 1)];
    if (!(onEdgeTile(...p) || onRoadTile(...p)) || !(onEdgeTile(...q) || onRoadTile(...q))) continue;
    rails.push([...p, ...q, w.id]);
    grid.line(...p, ...q, RAIL_ROOM - OFF, RAIL);
  }
}

// ---------------------------------------------------------------- distances

/** How far (in squares) each square is from the nearest one that `has`: exact, both ways through the picture (Felzenszwalb and Huttenlocher). */
export function away(has, w, h, cap = 200) {
  const out = new Float32Array(w * h);
  const far = cap * cap;
  // down the columns: plain counting
  for (let i = 0; i < w; i++) {
    let run = cap;
    for (let j = 0; j < h; j++) { const k = j * w + i; run = has(k) ? 0 : Math.min(cap, run + 1); out[k] = run; }
    run = cap;
    for (let j = h - 1; j >= 0; j--) { const k = j * w + i; run = has(k) ? 0 : Math.min(cap, run + 1); if (run < out[k]) out[k] = run; }
  }
  const v = new Int32Array(w);
  const z = new Float64Array(w + 1);
  const f = new Float64Array(w);
  for (let j = 0; j < h; j++) {
    const row = j * w;
    for (let i = 0; i < w; i++) f[i] = Math.min(far, out[row + i] ** 2);
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < w; q++) {
      let s;
      for (;;) {
        s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * (q - v[k]));
        if (s <= z[k]) k--;
        else break;
      }
      v[++k] = q;
      z[k] = s;
      z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < w; q++) {
      while (z[k + 1] < q) k++;
      out[row + q] = Math.sqrt(Math.min(far, (q - v[k]) ** 2 + f[v[k]]));
    }
  }
  return out;
}

const { w: W, h: H, d: G, x0: X0, z0: Z0 } = grid;
/** Whether each square is within `r` squares of one that `has`, counted along the picture's own directions, so that square corners stay square. */
function spread(has, r) {
  const a = new Uint8Array(W * H);
  const b = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) {
    let run = r + 1;
    for (let i = 0; i < W; i++) { const k = j * W + i; run = has(k) ? 0 : run + 1; if (run <= r) a[k] = 1; }
    run = r + 1;
    for (let i = W - 1; i >= 0; i--) { const k = j * W + i; run = has(k) ? 0 : run + 1; if (run <= r) a[k] = 1; }
  }
  for (let i = 0; i < W; i++) {
    let run = r + 1;
    for (let j = 0; j < H; j++) { const k = j * W + i; run = a[k] ? 0 : run + 1; if (run <= r) b[k] = 1; }
    run = r + 1;
    for (let j = H - 1; j >= 0; j--) { const k = j * W + i; run = a[k] ? 0 : run + 1; if (run <= r) b[k] = 1; }
  }
  return b;
}
/** What is painted, with every gap filled that a square `wide` metres across does not fit in. */
function filled(wide) {
  const r = Math.round(wide / 2 / CELL);
  const grown = spread((k) => G[k] > 0, r);
  const back = spread((k) => !grown[k], r);
  for (let k = 0; k < W * H; k++) back[k] = back[k] && !G[k] ? 0 : 1;
  return back;
}
/** South of Cottage Grove Avenue, from Claymont Street to Maryland Parkway, all is the university's. */
const inCampus = (x, z) => x > 2600 && x < 3150 && z > 336 + Math.max(0, x - 3020) * 0.55;
/** The blocks north of the university: the map has their streets and not one house, so the houses are ours to put up there too. */
export const TOWN_NORTH = { x0: 2200, x1: 4850, z0: 0, z1: 1450 };
const LEAST_M2 = 1500;
/** What the wall goes round. */
const solid = filled(NOOK);
{
  const close = filled(TOWN_NOOK);
  const { x0, x1, z0, z1 } = TOWN_NORTH;
  for (let z = z0 + 1; z < z1; z += CELL) for (let x = x0 + 1; x < x1; x += CELL) { const k = Math.floor((z - Z0) / CELL) * W + Math.floor((x - X0) / CELL); solid[k] = close[k]; }
}
// the outside, from the corner of the picture in; and those blocks
const open = new Uint8Array(W * H);
function flood(from, mark) {
  const stack = [from];
  const cells = [];
  open[from] = mark;
  while (stack.length) {
    const k = stack.pop();
    cells.push(k);
    const i = k % W;
    for (const n of [i > 0 ? k - 1 : -1, i < W - 1 ? k + 1 : -1, k - W, k + W]) if (n >= 0 && n < W * H && !open[n] && !solid[n]) { open[n] = mark; stack.push(n); }
  }
  return cells;
}
flood(0, 1);
const cellAt = (x, z) => Math.floor((z - Z0) / CELL) * W + Math.floor((x - X0) / CELL);
for (let z = TOWN_NORTH.z0 + 1; z < TOWN_NORTH.z1; z += CELL) for (let x = TOWN_NORTH.x0 + 1; x < TOWN_NORTH.x1; x += CELL) {
  const k = cellAt(x, z);
  if (open[k] || solid[k] || z > TOWN_FROM_Z || inCampus(x, z)) continue; // (what is mapped house by house has no room for more)
  const cells = flood(k, 2);
  const inside = cells.filter((c) => { const px = X0 + ((c % W) + 0.5) * CELL; const pz = Z0 + (Math.floor(c / W) + 0.5) * CELL; return px > TOWN_NORTH.x0 && px < TOWN_NORTH.x1 && pz < TOWN_NORTH.z1; }).length;
  if (cells.length * CELL * CELL < LEAST_M2 || inside < cells.length * 0.8) for (const c of cells) open[c] = 3; // too small for houses, or not of these blocks
}
const out = (k) => open[k] === 1 || open[k] === 2;

/** Metres from the squares' middles to what the wall goes round. */
const field = away((k) => !out(k), W, H, 110);
for (let k = 0; k < W * H; k++) field[k] *= CELL;
const mapNear = away((k) => solid[k] && G[k] !== STREET && G[k] !== FREEWAY && G[k] !== RAIL, W, H, 110);
/** Houses stand this far (m) out from the map, and from a road that goes on out of it. */
const DEEP = { map: 158, road: 88 };
const roadNear = away((k) => G[k] === STREET || G[k] === FREEWAY || G[k] === RAIL, W, H, 110);
const housed = (k) => out(k) && (mapNear[k] * CELL <= DEEP.map || roadNear[k] * CELL <= DEEP.road);

// ---------------------------------------------------------------- lines of equal distance

/** The lines where the field is `level`, what lies further out on their left. Closed ones end on their first point. */
export function contours(level, keep = () => true) {
  const next = new Map();
  const heads = new Map();
  const at = (i, j) => field[j * W + i];
  const point = (e) => {
    const vertical = e & 1;
    const c = Math.floor(e / 2);
    const [i, j] = [c % W, Math.floor(c / W)];
    const a = at(i, j);
    const b = vertical ? at(i, j + 1) : at(i + 1, j);
    const t = Math.max(0.02, Math.min(0.98, (level - a) / (b - a)));
    return [X0 + (i + 0.5 + (vertical ? 0 : t)) * CELL, Z0 + (j + 0.5 + (vertical ? t : 0)) * CELL];
  };
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    const k = j * W + i;
    const [a, b, c, d] = [field[k] >= level, field[k + 1] >= level, field[k + W + 1] >= level, field[k + W] >= level];
    const n = a + b + c + d;
    if (n === 0 || n === 4) continue;
    if (!keep(k)) continue;
    const [top, right, bottom, left] = [2 * k, 2 * (k + 1) + 1, 2 * (k + W), 2 * k + 1];
    const segs = [];
    // (x to the right, z down: walking from the first to the second, the high side is on the left)
    const code = (a ? 8 : 0) | (b ? 4 : 0) | (c ? 2 : 0) | (d ? 1 : 0);
    const T = { 8: [[left, top]], 4: [[top, right]], 2: [[right, bottom]], 1: [[bottom, left]], 12: [[left, right]], 6: [[top, bottom]], 3: [[right, left]], 9: [[bottom, top]], 7: [[top, left]], 11: [[right, top]], 13: [[bottom, right]], 14: [[left, bottom]], 10: [[left, top], [right, bottom]], 5: [[top, right], [bottom, left]] };
    segs.push(...T[code]);
    for (const [p, q] of segs) { next.set(p, q); heads.set(q, p); }
  }
  const lines2 = [];
  const used = new Set();
  const walk = (start) => {
    const pts = [];
    let e = start;
    while (e !== undefined && !used.has(e)) { used.add(e); pts.push(point(e)); e = next.get(e); }
    if (e === start && pts.length > 2) pts.push(pts[0]);
    return pts;
  };
  for (const e of next.keys()) if (!heads.has(e) && !used.has(e)) lines2.push(walk(e));
  for (const e of next.keys()) if (!used.has(e)) lines2.push(walk(e));
  return lines2.filter((l) => l.length > 2);
}

/** Fewer points, none of the old ones further than `off` from the new line (Douglas and Peucker). */
export function simple(pts, off) {
  if (pts.length < 3) return pts;
  const closed = dist(pts[0], pts.at(-1)) < 1e-6;
  if (closed) {
    let far = 0;
    pts.forEach((p, i) => { if (dist(p, pts[0]) > dist(pts[far], pts[0])) far = i; });
    return [...simple(pts.slice(0, far + 1), off).slice(0, -1), ...simple(pts.slice(far), off)];
  }
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let best = off;
    let at = -1;
    const [p, q] = [pts[a], pts[b]];
    const l2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 || 1;
    for (let i = a + 1; i < b; i++) {
      const t = Math.max(0, Math.min(1, ((pts[i][0] - p[0]) * (q[0] - p[0]) + (pts[i][1] - p[1]) * (q[1] - p[1])) / l2));
      const d = dist(pts[i], [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      if (d > best) [best, at] = [d, i];
    }
    if (at >= 0) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

const wallLines = contours(OFF).map((l) => simple(l, 1.1)).filter((l) => l.slice(1).reduce((s, p, i) => s + dist(p, l[i]), 0) > 60);

// ---------------------------------------------------------------- what closes each road

/** How far (m) before the end of its asphalt a street is closed. */
const BACK = { big: 11, small: 5 };
const angle = (d) => N1(((Math.atan2(d[0], -d[1]) * 180) / Math.PI + 360) % 360);
/**
 * [kind, x, z, the way out of town in degrees, metres to the left, metres to the right]. Kinds: 0 a big street (all its lanes, both ways, on one line),
 * 1 a small street, 2 a drive, 3 a freeway past its last bridge.
 */
export const stops = [];
{
  const left = roads.ends.filter((e) => e.kind === 'big');
  while (left.length) {
    const first = left.shift();
    const [u, r] = [first.dir, [-first.dir[1], first.dir[0]]];
    const rel = (p) => [(p[0] - first.last[0]) * u[0] + (p[1] - first.last[1]) * u[1], (p[0] - first.last[0]) * r[0] + (p[1] - first.last[1]) * r[1]];
    const group = [first];
    for (let i = left.length - 1; i >= 0; i--) {
      const [along, across] = rel(left[i].last);
      if (left[i].dir[0] * u[0] + left[i].dir[1] * u[1] > 0.9 && Math.abs(across) < 46 && Math.abs(along) < 40) group.push(...left.splice(i, 1));
    }
    const half = (e) => (e.half || outer.reduce((m, s) => (s[5] === e.id || dist([s[0], s[1]], e.last) < 40 || dist([s[2], s[3]], e.last) < 40 ? Math.max(m, s[4]) : m), 3.7));
    const lo = Math.min(...group.map((e) => rel(e.last)[1] - half(e))) - 2.6;
    const hi = Math.max(...group.map((e) => rel(e.last)[1] + half(e))) + 2.6;
    const along = Math.min(...group.map((e) => rel(e.last)[0])) - BACK.big;
    const mid = (lo + hi) / 2;
    stops.push([0, N1(first.last[0] + u[0] * along + r[0] * mid), N1(first.last[1] + u[1] * along + r[1] * mid), angle(u), N1((hi - lo) / 2), N1((hi - lo) / 2)]);
  }
}
for (const e of roads.ends) {
  if (e.kind === 'small') {
    const p = [e.last[0] - e.dir[0] * BACK.small, e.last[1] - e.dir[1] * BACK.small];
    if (stops.some((s) => s[0] === 1 && dist([s[1], s[2]], p) < 6)) continue;
    stops.push([1, N1(p[0]), N1(p[1]), angle(e.dir), N1((e.half || 5) + 1.8), N1((e.half || 5) + 1.8)]);
  } else if (e.kind === 'dead') {
    const p = [e.last[0] - e.dir[0] * 1.2, e.last[1] - e.dir[1] * 1.2];
    if (!stops.some((s) => dist([s[1], s[2]], p) < 14)) stops.push([1, N1(p[0]), N1(p[1]), angle(e.dir), N1(e.half), N1(e.half)]);
  } else if (e.kind === 'drive') {
    const p = [e.last[0] + e.dir[0] * 0.9, e.last[1] + e.dir[1] * 0.9];
    if (stops.some((s) => s[0] === 2 && dist([s[1], s[2]], p) < 4)) continue;
    stops.push([2, N1(p[0]), N1(p[1]), angle(e.dir), N1(e.half + 0.5), N1(e.half + 0.5)]);
  }
}
// from house corner to house corner where there is less room than that, and none where a street or a drive goes into a building
{
  const all = AREAS.filter((a) => a.k === 'building').flatMap((a) => a.polys.map((r) => r.o));
  for (const s of stops) {
    const rings = all.filter((o) => o.some((p) => Math.abs(p[0] - s[1]) < 60) && o.some((p) => Math.abs(p[1] - s[2]) < 60) || inRing([s[1], s[2]], o));
    const a = (s[3] * Math.PI) / 180;
    const inside = (to) => { const q = [s[1] + Math.cos(a) * to, s[2] + Math.sin(a) * to]; return rings.some((o) => inRing(q, o)); };
    if (inside(0)) { s[4] = 0; continue; }
    while (inside(-s[4] - 0.1)) s[4] = N1(s[4] - 0.2);
    while (inside(s[5] + 0.1)) s[5] = N1(s[5] - 0.2);
  }
  for (let i = stops.length - 1; i >= 0; i--) if (!stops[i][4]) stops.splice(i, 1);
}
for (const q of PORTALS) stops.push([3, N1(q.at[0] + q.out[0] * RAIL_AT), N1(q.at[1] + q.out[1] * RAIL_AT), angle(q.out), q.half, q.half]);

// ---------------------------------------------------------------- what each stretch of wall is

/** 0 a tract's block wall, 1 the high wall beside a freeway, 2 the screened fence behind a closed street, 3 nothing: a freeway's far end, a railroad. */
export const [TRACT, SOUND, FENCE, NONE] = [0, 1, 2, 3];
/** What is painted nearest to a point, within `far` metres. */
function painted(x, z, far = 14) {
  let best = 0;
  let bd = Infinity;
  const r = Math.ceil(far / CELL);
  const [ci, cj] = [Math.floor((x - X0) / CELL), Math.floor((z - Z0) / CELL)];
  for (let j = Math.max(0, cj - r); j <= Math.min(H - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(W - 1, ci + r); i++) {
    const v = G[j * W + i];
    if (!v) continue;
    const d = (i - ci) ** 2 + (j - cj) ** 2;
    if (d < bd) [bd, best] = [d, v];
  }
  return best;
}
const pastPortal = (p) => PORTALS.some((q) => { const [dx, dz] = [p[0] - q.at[0], p[1] - q.at[1]]; const on = dx * q.out[0] + dz * q.out[1]; return on > PAST_M - 14 && on < PAST_M + 60 && Math.abs(-dx * q.out[1] + dz * q.out[0]) < q.half + 30; });
/** Straight across the tracks, where the last square ends. */
const railEnds = rails.flatMap(([ax, az, bx, bz]) => [[ax, az, bx, bz], [bx, bz, ax, az]]).filter(([ax, az, bx, bz]) => { const l = dist([ax, az], [bx, bz]); const p = [bx + ((bx - ax) / l) * 5, bz + ((bz - az) / l) * 5]; return onEdgeTile(ax, az) && !onEdgeTile(...p) && !onRoadTile(...p); }).map(([ax, az, bx, bz]) => ({ last: [bx, bz], dir: [(bx - ax) / dist([ax, az], [bx, bz]), (bz - az) / dist([ax, az], [bx, bz])] }));
function kindAt(p, u) {
  if (pastPortal(p)) return NONE;
  // behind the closure of a big street: the end of its asphalt, from curb to curb
  if (stops.some(([kind, x, z, deg, half]) => {
    if (kind !== 0) return false;
    const a = (deg * Math.PI) / 180;
    const [dx, dz] = [p[0] - x, p[1] - z];
    const [on, to] = [dx * Math.sin(a) - dz * Math.cos(a), dx * Math.cos(a) + dz * Math.sin(a)];
    return on > 6 && on < 44 && Math.abs(to) < half + 2.5 && Math.abs(u[0] * Math.sin(a) - u[1] * Math.cos(a)) < 0.85;
  })) return FENCE;
  if (railEnds.some((e) => dist(p, e.last) < 14 && Math.abs(u[0] * e.dir[0] + u[1] * e.dir[1]) < 0.5)) return FENCE;
  const near = painted(...p);
  return near === FREEWAY ? SOUND : TRACT;
}
export const walls = [];
for (const l of wallLines) {
  // cut into pieces of one kind, looked at every 3 m
  let run = null;
  for (let i = 0; i + 1 < l.length; i++) {
    const [a, b] = [l[i], l[i + 1]];
    const len = dist(a, b);
    const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const n = Math.max(1, Math.round(len / 3));
    for (let s = 0; s < n; s++) {
      const mid = [a[0] + (u[0] * len * (s + 0.5)) / n, a[1] + (u[1] * len * (s + 0.5)) / n];
      const kind = kindAt(mid, u);
      const from = [a[0] + (u[0] * len * s) / n, a[1] + (u[1] * len * s) / n];
      const to = [a[0] + (u[0] * len * (s + 1)) / n, a[1] + (u[1] * len * (s + 1)) / n];
      if (!run || run.kind !== kind) { run = { kind, pts: [from] }; walls.push(run); }
      if (s === n - 1) run.pts.push(b);
      else if (run.pts.length > 1 && run.last === `${i}`) run.pts[run.pts.length - 1] = to;
      else run.pts.push(to);
      run.last = s === n - 1 ? null : `${i}`;
    }
  }
}
for (const w of walls) { delete w.last; w.pts = simple(w.pts, 0.05).map(([x, z]) => [N2(x), N2(z)]); }

// ---------------------------------------------------------------- rows of houses

/** From the wall out: a row of houses with their backs to it, their street, the row across, a wall between the back yards, and the same again. */
export const ROWS = [
  { at: 15, faces: 1 }, { at: 51, faces: -1 }, { at: 79, faces: 1 }, { at: 115, faces: -1 }, { at: 143, faces: 1 },
];
export const HOUSE_STREETS = [33, 97];
export const YARD_WALLS = [65, 129];
/** A lot along the street, and half the ground a house and its eaves take (m), along and across. */
export const PITCH = 16.6;
const HALF_LOT = [6.9, 7.6];

const taken = new Grid();
/** The bridges' own roads, over the freeways: nobody lives under them. */
for (const q of PORTALS) for (const s of [-1, 1]) taken.line(q.at[0] - q.out[1] * s * (q.half - 14), q.at[1] + q.out[0] * s * (q.half - 14), q.at[0] - q.out[1] * s * (q.half + 128), q.at[1] + q.out[0] * s * (q.half + 128), LID_HALF + 7, 1);
const freeAt = (x, z, u, half) => {
  for (let a = -half[0]; a <= half[0] + 0.01; a += half[0] / 3) for (let c = -half[1]; c <= half[1] + 0.01; c += half[1] / 3) {
    const [px, pz] = [x + u[0] * a - u[1] * c, z + u[1] * a + u[0] * c];
    const k = cellAt(px, pz);
    if (taken.d[k] || !out(k) || field[k] < 6.4) return false;
  }
  return true;
};
const mark = (x, z, u, half) => {
  for (let a = -half[0]; a <= half[0] + 0.01; a += 1) for (let c = -half[1]; c <= half[1] + 0.01; c += 1) taken.d[cellAt(x + u[0] * a - u[1] * c, z + u[1] * a + u[0] * c)] = 1;
};
/** Where the lines run through ground that is ours to build on, a gap of a few squares apart. */
const within = (l, ok) => {
  const out2 = [];
  let run = [];
  for (const p of l) {
    if (ok(cellAt(...p))) run.push(p);
    else { if (run.length > 3) out2.push(run); run = []; }
  }
  if (run.length > 3) out2.push(run);
  return out2;
};
// the streets first: no house stands on one
export const lanes = [];
for (const at of HOUSE_STREETS) for (const l of contours(at)) for (const run of within(l, (k) => housed(k) && !taken.d[k])) {
  const pts = simple(run, 0.9);
  if (pts.slice(1).reduce((s, p, i) => s + dist(p, pts[i]), 0) < 50) continue;
  lanes.push({ at, pts: pts.map(([x, z]) => [N1(x), N1(z)]) });
}
for (const { pts } of lanes) for (let i = 0; i + 1 < pts.length; i++) taken.line(...pts[i], ...pts[i + 1], 6.2, 2);
/** [x, z, the way it faces in degrees (0 = north, 90 = east)] */
export const houses = [];
const lots = new Map();
/** Whether a house stands within 41 ft of here; if not, one does from now on. */
function built(p) {
  const [i, j] = [Math.floor(p[0] / 13), Math.floor(p[1] / 13)];
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) if (lots.get(a * 65536 + b)?.some((h) => dist(h, p) < 12.6)) return true;
  lots.set(i * 65536 + j, [...(lots.get(i * 65536 + j) ?? []), p]);
  return false;
}
for (const { at, faces } of ROWS) for (const l of contours(at)) for (const run of within(l, housed)) {
  let left = PITCH / 2;
  for (let i = 0; i + 1 < run.length; i++) {
    const [a, b] = [run[i], run[i + 1]];
    const len = dist(a, b);
    let s = left;
    while (s <= len) {
      const p = [a[0] + ((b[0] - a[0]) * s) / len, a[1] + ((b[1] - a[1]) * s) / len];
      // the way the row runs here, from a few yards either side
      const [f, t] = [run[Math.max(0, i - 4)], run[Math.min(run.length - 1, i + 5)]];
      const m = dist(f, t) || 1;
      const u = [(t[0] - f[0]) / m, (t[1] - f[1]) / m];
      if (!freeAt(...p, u, HALF_LOT)) { s += 2; continue; }
      mark(...p, u, HALF_LOT);
      const face = [u[1] * faces, -u[0] * faces]; // (further out is on the left)
      if (built(p)) { s += PITCH; continue; } // (two rows that meet in a corner)
      houses.push([N1(p[0]), N1(p[1]), Math.round((Math.atan2(face[0], -face[1]) * 180) / Math.PI + 360) % 360]);
      s += PITCH;
    }
    left = s - len;
  }
}
export const yards = [];
for (const at of YARD_WALLS) for (const l of contours(at)) for (const run of within(l, (k) => housed(k) && !taken.d[k])) {
  const pts = simple(run, 0.9);
  if (pts.slice(1).reduce((s, p, i) => s + dist(p, pts[i]), 0) > 40) yards.push(pts.map(([x, z]) => [N1(x), N1(z)]));
}

// ---------------------------------------------------------------- the ground under it

/** Squares of 10 m, in tens of metres: [x0, z0, x1, z1]. Where the map lays a floor of its own nothing more is needed. */
export const pads = [];
{
  const S = 10;
  const [w, h] = [Math.floor((AREA[2] - X0) / S), Math.floor((AREA[3] - Z0) / S)];
  const need = new Uint8Array(w * h);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i;
    if (!(housed(k) || (solid[k] && field[k] === 0))) continue;
    const [x, z] = [X0 + (i + 0.5) * CELL, Z0 + (j + 0.5) * CELL];
    if (onRoadTile(x, z) || onGround(x, z)) continue;
    need[Math.floor((z - Z0) / S) * w + Math.floor((x - X0) / S)] = 1;
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!need[j * w + i]) continue;
    let i1 = i;
    while (i1 < w && i1 - i < 60 && need[j * w + i1]) i1++;
    let j1 = j + 1;
    for (; j1 < h && j1 - j < 60; j1++) { let all = true; for (let q = i; q < i1; q++) if (!need[j1 * w + q]) { all = false; break; } if (!all) break; }
    for (let q = j; q < j1; q++) for (let p = i; p < i1; p++) need[q * w + p] = 0;
    pads.push([X0 / S + i, Z0 / S + j, X0 / S + i1, Z0 / S + j1]);
  }
}

// ---------------------------------------------------------------- railroads and the last bridges

/** The railroads' ends: freight cars stand on the last of each track, [x, z, degrees, height of the track]. */
export const trains = [];
{
  const CAR = 17.4;
  for (const { last, dir } of railEnds) {
    const t = onEdgeTile(last[0] - dir[0] * 2, last[1] - dir[1] * 2);
    const net = netOf([{ id: 'edge', chunks: edgeChunks(t, CHUNKS, roadFile) }]);
    // back along the track from its end
    let p = last;
    let u = [-dir[0], -dir[1]];
    const used = new Set();
    for (let n = 0; n < 9; n++) {
      const mid = [p[0] + (u[0] * CAR) / 2, p[1] + (u[1] * CAR) / 2];
      let best = null;
      for (const w of net.ways) if (w.k === 'rail') {
        const hs = heightsOf(net, w);
        for (let i = 0; i + 1 < w.pts.length; i++) {
          const [a, b] = [w.pts[i], w.pts[i + 1]];
          const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
          const k = Math.max(0, Math.min(1, ((mid[0] - a[0]) * (b[0] - a[0]) + (mid[1] - a[1]) * (b[1] - a[1])) / l2));
          const c = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
          const d = dist(c, mid);
          if (d < 1.6 && (!best || d < best.d)) best = { d, c, y: hs[i] + (hs[i + 1] - hs[i]) * k, dir: [(b[0] - a[0]) / Math.sqrt(l2), (b[1] - a[1]) / Math.sqrt(l2)] };
        }
      }
      if (!best) break;
      const v = best.dir[0] * u[0] + best.dir[1] * u[1] > 0 ? best.dir : [-best.dir[0], -best.dir[1]];
      if (!onEdgeTile(...best.c)) break;
      trains.push([N1(best.c[0]), N1(best.c[1]), angle(v), N2(best.y)]);
      u = v;
      p = [best.c[0] + (v[0] * CAR) / 2, best.c[1] + (v[1] * CAR) / 2];
    }
    void used;
  }
}

/** Where a bridge's piers stand: between the roadways under it, no two much further apart than a beam reaches (metres to the right of the middle). */
function piersOf(q) {
  const l = Math.hypot(...q.out);
  const [u, r] = [[q.out[0] / l, q.out[1] / l], [-q.out[1] / l, q.out[0] / l]];
  const free = [];
  for (let c = -q.half + 7; c <= q.half - 7; c += 0.5) {
    const clear = [-18, -9, 0, 9, 18].every((a) => {
      const p = [q.at[0] + u[0] * a + r[0] * c, q.at[1] + u[1] * a + r[1] * c];
      return !outer.some(([ax, az, bx, bz, half]) => {
        const t = Math.max(0, Math.min(1, ((p[0] - ax) * (bx - ax) + (p[1] - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
        return dist(p, [ax + (bx - ax) * t, az + (bz - az) * t]) < half + 1.3;
      });
    });
    if (clear) free.push(c);
  }
  const out3 = [];
  for (let at = -q.half; at < q.half - 34;) {
    const next = free.filter((c) => c > at + 9 && c <= at + 34).at(-1) ?? free.find((c) => c > at + 9);
    if (next === undefined) break;
    out3.push(next);
    at = next;
  }
  return out3.filter((c) => Math.abs(c) < q.half - 10);
}
/** The freeways' last bridges: [x, z, the way out of town in degrees, half the room under it, and where its rows of piers stand]. */
export const portals = PORTALS.map((q) => [q.at[0], q.at[1], angle(q.out), q.half, ...piersOf(q)]);

/** Houses in half metres, each told from the one before it: the file is a third the size. */
const packed = [];
{
  let [px, pz] = [0, 0];
  for (const [x, z, a] of houses) {
    const [qx, qz] = [Math.round(x * 2), Math.round(z * 2)];
    packed.push(qx - px, qz - pz, a);
    [px, pz] = [qx, qz];
  }
}
export const file = {
  _source: 'scripts/edge-of-town.mjs, from OpenStreetMap data (ODbL)',
  walls: walls.map((w) => [w.kind, ...w.pts.flat()]),
  lanes: lanes.map((l) => l.pts.flat()),
  yards: yards.map((l) => l.flat()),
  houses: packed, pads: pads.flat(), stops, trains, portals, bare: [],
};
/** What would grow too near a street or a building, where a wall runs close round a corner. */
{
  const asphalt = [...paved, ...outer.filter((s) => s[6] < 4)];
  const walls10 = AREAS.filter((a) => a.k === 'building').flatMap((a) => a.polys.map((p) => p.o));
  const near = (p, [ax, az, bx, bz, half], room) => {
    if (Math.abs(p.x - (ax + bx) / 2) > Math.abs(bx - ax) / 2 + half + room || Math.abs(p.z - (az + bz) / 2) > Math.abs(bz - az) / 2 + half + room) return false;
    const t = Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
    return Math.hypot(p.x - ax - (bx - ax) * t, p.z - az - (bz - az) * t) < half + room;
  };
  // (by squares of 40 m: there are twenty thousand plants)
  const cells = new Map();
  const at = (i, j) => { const k = i * 65536 + j; let c = cells.get(k); if (!c) cells.set(k, (c = { roads: [], walls: [] })); return c; };
  const fill = (what, o, x0, z0, x1, z1) => { for (let i = Math.floor((x0 - 1) / 40); i <= Math.floor((x1 + 1) / 40); i++) for (let j = Math.floor((z0 - 1) / 40); j <= Math.floor((z1 + 1) / 40); j++) at(i, j)[what].push(o); };
  for (const s of asphalt) fill('roads', s, Math.min(s[0], s[2]) - s[4], Math.min(s[1], s[3]) - s[4], Math.max(s[0], s[2]) + s[4], Math.max(s[1], s[3]) + s[4]);
  for (const o of walls10) fill('walls', o, Math.min(...o.map((p) => p[0])), Math.min(...o.map((p) => p[1])), Math.max(...o.map((p) => p[0])), Math.max(...o.map((p) => p[1])));
  const { plants, palms } = planting(wallPieces(file), stopsOf(file));
  for (const [list, room] of [[plants, 0.4], [palms, 0.5]]) for (const p of list) {
    const c = at(Math.floor(p.x / 40), Math.floor(p.z / 40));
    if (c.roads.some((s) => near(p, s, room)) || c.walls.some((o) => inRing([p.x, p.z], o))) file.bare.push([N1(p.x), N1(p.z)]);
  }
}
export { field, solid, open, cellAt, housed, G, W, H, X0, Z0 };

if (process.argv[1]?.endsWith('edge-of-town.mjs')) {
  // (keys in a fixed order, one list a line: a change shows in git as what it is)
  const lined = (o) => `{\n${Object.entries(o).map(([k, v]) => `"${k}": ${Array.isArray(v) && Array.isArray(v[0]) ? `[\n${v.map((q) => JSON.stringify(q)).join(',\n')}\n]` : JSON.stringify(v)}`).join(',\n')}\n}\n`;
  fs.writeFileSync('data/street/edge.json', lined(file));
  fs.writeFileSync('data/street/edge-roads.json', lined({ _source: file._source, ...roadFile, ways: roadFile.ways.map((w) => w) }).replace(/},{"id"/g, '},\n{"id"'));
  const miles = (k) => (walls.filter((w) => w.kind === k).reduce((sum, w) => sum + w.pts.slice(1).reduce((m, p, i) => m + dist(p, w.pts[i]), 0), 0) / 1609.344).toFixed(1);
  console.log(`walls: ${miles(TRACT)} miles of block wall, ${miles(SOUND)} beside freeways, ${miles(FENCE)} of fence; ${houses.length} houses; ${stops.filter((q) => q[0] === 0).length} big streets, ${stops.filter((q) => q[0] === 1).length} small ones and ${stops.filter((q) => q[0] === 2).length} drives closed; ${trains.length} freight cars; ${pads.length} pads`);
}
