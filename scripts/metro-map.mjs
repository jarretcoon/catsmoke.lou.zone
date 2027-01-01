// node scripts/metro-map.mjs <raw dir of scripts/metro-fetch.mjs> : packs the valley round the hand-built map into data/metro/ (src/metro/cells.ts says how it is packed):
//   c<i>_<j>.json  two miles square: streets, houses, everything else that stands or lies there
//   index.json     which squares there are, and the boxes of the districts (src/districts/metro*.district.ts)
// and data/street/seam.json, the streets along the border that the hand-built map's own downloads do not have, for its tiles (src/districts/seamRoads.ts)
// What the hand-built map draws itself is left out. All of it is derived from OpenStreetMap, © OpenStreetMap contributors, ODbL 1.0 (data/osm/NOTICE.md).
import fs from 'node:fs';
import path from 'node:path';
import { centroid, elongation, inRing, isHome, ringArea } from '../src/world/buildingGen.ts';
import { CELL_M, MARGIN_M, TILE_M, cellAt, cellName, packLine } from '../src/metro/cells.ts';
import { AREA_TAGS, classifyArea } from './osm-areas.mjs';
import { atGrade } from '../src/districts/atGrade.ts';
import { AREAS, CHUNKS, ROAD_TILES, onGround } from './edge-map.mjs';
import { aprons } from './metro-aprons.mjs';
import { GROUNDS, YARDS, schoolGrounds, stallBlocks } from './metro-stalls.mjs';
import { VALLEY_KEPT } from '../src/metro/valleyIds.ts';
import { ROAD_CLASSES, loadFrame, toWorld } from './osm-frame.mjs';

const OUT = process.argv[3] ?? 'data/metro'; // (a folder of its own to try something out)
const LICENSE = '© OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright';
/** How far the hand-built map's own tiles read past their edges (stripTiles.ts, REACH), and a little. */
const REACH = 262;
const raw = process.argv[2];
if (!raw) throw new Error('usage: node scripts/metro-map.mjs <raw dir>');
const frame = await loadFrame();
const at = (p) => { const { x, z } = toWorld(frame, p.lon, p.lat); return [Math.round(x * 100) / 100, Math.round(z * 100) / 100]; };
const read = (kind) => fs.readdirSync(raw).filter((f) => f.startsWith(`${kind}_`) && f.endsWith('.json')).sort().flatMap((f) => JSON.parse(fs.readFileSync(path.join(raw, f), 'utf8')).elements);
const pick = (tags, keys) => Object.fromEntries(keys.filter((k) => tags[k] !== undefined).map((k) => [k, tags[k]]));
const say = (...a) => console.log(((performance.now()) / 1000).toFixed(0).padStart(4), 's', ...a);

// ---------------------------------------------------------------- streets

const WAY_TAGS = ['access', 'bridge', 'covered', 'cutting', 'hov', 'junction', 'lanes', 'lanes:backward', 'lanes:both_ways', 'lanes:forward', 'layer', 'lit', 'maxspeed', 'name', 'oneway', 'ref', 'service', 'sidewalk', 'sidewalk:left', 'sidewalk:right', 'surface', 'tunnel', 'turn:lanes', 'width', 'destination', 'destination:ref'];
const NODE_TAGS = ['crossing', 'crossing:signals', 'direction', 'highway', 'ref', 'traffic_signals', 'railway'];
const CLASS = new Set(ROAD_CLASSES);
const near = (t, x, z, m) => x >= t.x0 - m && x <= t.x1 + m && z >= t.z0 - m && z <= t.z1 + m;
/** Whether a line comes within `m` of a box. */
function meets(pts, t, m) {
  for (let i = 0; i < pts.length; i++) {
    if (near(t, pts[i][0], pts[i][1], m)) return true;
    if (!i) continue;
    const [a, b] = [pts[i - 1], pts[i]];
    if (Math.max(a[0], b[0]) < t.x0 - m || Math.min(a[0], b[0]) > t.x1 + m || Math.max(a[1], b[1]) < t.z0 - m || Math.min(a[1], b[1]) > t.z1 + m) continue;
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20);
    for (let k = 1; k < n; k++) if (near(t, a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, m)) return true;
  }
  return false;
}
const pair = (a, b) => (a < b ? `${a} ${b}` : `${b} ${a}`);

/** The hand-built map's own ways as it has them, where its tiles read them: along the seam both sides must draw one and the same road. */
// (the airport's tiles lay every bridge at grade, so one that begins there is at grade out here too)
const handWays = CHUNKS.flatMap((c) => c.ways).map(atGrade).filter((w) => ROAD_TILES.some((t) => meets(w.pts, t, REACH)));
const handIds = new Set(handWays.map((w) => w.id));
const handPairs = new Set(handWays.flatMap((w) => w.nodes.slice(1).map((n, i) => pair(w.nodes[i], n))));
const ways = new Map(handWays.map((w) => [w.id, w]));
const strangers = [];
/** The hand-built map's roads by 60 m squares. */
const HAND_M = 60;
const handSegs = new Map();
for (const w of handWays) if (w.k === 'road') for (let i = 1; i < w.pts.length; i++) {
  const [a, b] = [w.pts[i - 1], w.pts[i]];
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20) || 1;
  for (const k of new Set(Array.from({ length: n + 1 }, (_, q) => `${Math.floor((a[0] + ((b[0] - a[0]) * q) / n) / HAND_M)} ${Math.floor((a[1] + ((b[1] - a[1]) * q) / n) / HAND_M)}`))) handSegs.set(k, [...(handSegs.get(k) ?? []), [a, b]]);
}
/** How much of a line lies on a road the hand-built map has, whatever their numbers and points (a road cut in two since, with a point more, is the same road): 0 to 1. */
function onHand(pts) {
  let [all, on] = [0, 0];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!l) continue;
    const n = Math.ceil(l / 8);
    for (let k = 0; k < n; k++) {
      const [x, z] = [a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, a[1] + ((b[1] - a[1]) * (k + 0.5)) / n];
      const [p, q] = [Math.floor(x / HAND_M), Math.floor(z / HAND_M)];
      all += l / n;
      if ([-1, 0, 1].some((dp) => [-1, 0, 1].some((dq) => (handSegs.get(`${p + dp} ${q + dq}`) ?? []).some(([c, d]) => {
        const [dx, dz] = [d[0] - c[0], d[1] - c[1]];
        const m = Math.hypot(dx, dz) || 1;
        if (Math.abs((dx * (b[0] - a[0]) + dz * (b[1] - a[1])) / m / l) < 0.94) return false;
        const t = Math.max(0, Math.min(1, ((x - c[0]) * dx + (z - c[1]) * dz) / m / m));
        return Math.hypot(c[0] + dx * t - x, c[1] + dz * t - z) < 4;
      })))) on += l / n;
    }
  }
  return all ? on / all : 0;
}
let copies = 0;
for (const e of read('roads')) {
  if (e.type !== 'way' || !e.geometry || ways.has(e.id) || !CLASS.has(e.tags?.highway) || e.tags.area === 'yes') continue;
  const w = { id: e.id, k: 'road', cls: e.tags.highway, tags: pick(e.tags, WAY_TAGS), nodes: e.nodes, pts: e.geometry.map(at) };
  // a road the older download has under another number (it was cut in two since): only what it does not have
  const had = w.nodes.slice(1).map((n, i) => handPairs.has(pair(w.nodes[i], n)));
  if (had.every(Boolean)) continue;
  if (had.some(Boolean)) {
    let from = 0;
    const runs = [];
    for (let i = 0; i <= had.length; i++) if (i === had.length || had[i]) { if (i > from) runs.push([from, i]); from = i + 1; }
    runs.sort((a, b) => b[1] - b[0] - (a[1] - a[0]));
    const [a, b] = runs[0];
    Object.assign(w, { nodes: w.nodes.slice(a, b + 1), pts: w.pts.slice(a, b + 1) });
    strangers.push(w.id);
  }
  if (onHand(w.pts) > 0.6) { copies++; continue; }
  // (the county lights its streets; the map says so of one in fifty)
  if (w.cls !== 'service' && w.tags.lit === undefined) w.tags.lit = 'yes';
  ways.set(w.id, w);
}
for (const e of read('land')) if (e.type === 'way' && e.tags?.railway === 'rail' && e.geometry && !ways.has(e.id)) ways.set(e.id, { id: e.id, k: 'rail', cls: 'rail', tags: pick(e.tags, WAY_TAGS), nodes: e.nodes, pts: e.geometry.map(at) });
say(ways.size, 'ways,', handIds.size, 'of them the hand-built map has;', strangers.length, 'cut short,', copies, 'left out as copies');

const uses = new Map();
for (const w of ways.values()) for (const n of w.nodes) uses.set(n, (uses.get(n) ?? 0) + 1);
const features = new Map(CHUNKS.flatMap((c) => c.nodes).map((n) => [n.id, n]));
for (const e of read('nodes')) if (e.type === 'node' && !features.has(e.id) && uses.has(e.id)) { const [x, z] = at(e); features.set(e.id, { id: e.id, x, z, tags: pick({ ...e.tags, highway: e.tags.highway === 'turning_loop' ? 'turning_circle' : e.tags.highway }, NODE_TAGS) }); }
/** Points that make no difference (an inch and a half) are left out, but never one where streets meet. */
function thin(w) {
  const keep = w.nodes.map((n, i) => i === 0 || i === w.nodes.length - 1 || uses.get(n) > 1 || features.has(n));
  const run = (a, b) => {
    if (b - a < 2) return;
    const [p, q] = [w.pts[a], w.pts[b]];
    const [dx, dz] = [q[0] - p[0], q[1] - p[1]];
    const l2 = dx * dx + dz * dz || 1;
    let [far, k] = [0.04, -1];
    for (let i = a + 1; i < b; i++) {
      const t = Math.max(0, Math.min(1, ((w.pts[i][0] - p[0]) * dx + (w.pts[i][1] - p[1]) * dz) / l2));
      const d = Math.hypot(w.pts[i][0] - p[0] - dx * t, w.pts[i][1] - p[1] - dz * t);
      if (d > far) [far, k] = [d, i];
    }
    if (k < 0) return;
    keep[k] = true;
    run(a, k);
    run(k, b);
  };
  const fixed = keep.flatMap((v, i) => (v ? [i] : []));
  for (let i = 1; i < fixed.length; i++) run(fixed[i - 1], fixed[i]);
  return { ...w, nodes: w.nodes.filter((_, i) => keep[i]), pts: w.pts.filter((_, i) => keep[i]) };
}
for (const w of ways.values()) if (!handIds.has(w.id)) ways.set(w.id, thin(w));

const cells = new Map();
const cell = (i, j) => { const k = cellName(i, j); let c = cells.get(k); if (!c) cells.set(k, (c = { i, j, ways: [], nodes: [], homes: [], areas: [] })); return c; };
const boxOf = (i, j, m) => ({ x0: i * m, x1: (i + 1) * m, z0: j * m, z1: (j + 1) * m });
for (const w of ways.values()) {
  const xs = w.pts.map((p) => p[0]); const zs = w.pts.map((p) => p[1]);
  const [a, c] = cellAt(Math.min(...xs) - MARGIN_M, Math.min(...zs) - MARGIN_M); const [d, e] = cellAt(Math.max(...xs) + MARGIN_M, Math.max(...zs) + MARGIN_M);
  for (let i = a; i <= d; i++) for (let j = c; j <= e; j++) if (meets(w.pts, boxOf(i, j, CELL_M), MARGIN_M)) cell(i, j).ways.push(w);
}
for (const n of features.values()) {
  const [a, c] = cellAt(n.x - MARGIN_M, n.z - MARGIN_M); const [d, e] = cellAt(n.x + MARGIN_M, n.z + MARGIN_M);
  for (let i = a; i <= d; i++) for (let j = c; j <= e; j++) if (cells.has(cellName(i, j))) cell(i, j).nodes.push(n);
}
say(cells.size, 'squares');

// ---------------------------------------------------------------- the districts' boxes

/** What is left of a box when the hand-built map's road tiles are taken out of it, in as few boxes as going row by row gives. */
function without(box, holes) {
  const mine = holes.filter((h) => h.x0 < box.x1 && h.x1 > box.x0 && h.z0 < box.z1 && h.z1 > box.z0);
  if (!mine.length) return [box];
  const cut = (lo, hi, a, b) => [...new Set([lo, hi, ...mine.flatMap((h) => [h[a], h[b]]).filter((v) => v > lo && v < hi)])].sort((p, q) => p - q);
  const [xs, zs] = [cut(box.x0, box.x1, 'x0', 'x1'), cut(box.z0, box.z1, 'z0', 'z1')];
  const free = zs.slice(1).map((z1, r) => xs.slice(1).map((x1, c) => { const [x, z] = [(xs[c] + x1) / 2, (zs[r] + z1) / 2]; return !mine.some((h) => x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1); }));
  const out = [];
  for (let r = 0; r < free.length; r++) for (let c = 0; c < free[r].length; c++) {
    if (!free[r][c]) continue;
    let c1 = c; while (free[r][c1 + 1]) c1++;
    let r1 = r; while (free[r1 + 1] && free[r1 + 1].slice(c, c1 + 1).every(Boolean)) r1++;
    for (let i = r; i <= r1; i++) for (let k = c; k <= c1; k++) free[i][k] = false;
    out.push({ x0: xs[c], x1: xs[c1 + 1], z0: zs[r], z1: zs[r1 + 1] });
  }
  return out;
}
const HOLES = ROAD_TILES.map(({ x0, x1, z0, z1 }) => ({ x0, x1, z0, z1 }));
const roadBoxes = [];
const squares = new Set();
for (const w of ways.values()) {
  let last = '';
  for (let i = 0; i < w.pts.length; i++) {
    const a = w.pts[Math.max(0, i - 1)]; const b = w.pts[i]; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 60));
    for (let k = 1; k <= n; k++) { const s = `${Math.floor((a[0] + ((b[0] - a[0]) * k) / n) / TILE_M)} ${Math.floor((a[1] + ((b[1] - a[1]) * k) / n) / TILE_M)}`; if (s !== last) squares.add((last = s)); }
  }
}
for (const s of [...squares].sort()) {
  const [i, j] = s.split(' ').map(Number);
  const c = cells.get(cellName(Math.floor((i * TILE_M) / CELL_M), Math.floor((j * TILE_M) / CELL_M)));
  if (!c) continue;
  for (const box of without(boxOf(i, j, TILE_M), HOLES)) if (c.ways.some((w) => meets(w.pts, box, 14))) roadBoxes.push([box.x0, box.z0, box.x1, box.z1]);
}
// Town Square's own tile leaves the freeways over it out: a tile of them alone
const [square, ...rest] = [HOLES.find((_, i) => ROAD_TILES[i].id === 's2'), ...HOLES.filter((_, i) => ROAD_TILES[i].id !== 's2')];
for (const box of without(square, rest)) roadBoxes.push([box.x0, box.z0, box.x1, box.z1, 1]);
say(roadBoxes.length, 'road districts');

// ---------------------------------------------------------------- what stands and lies there

/** An element's polygons, outer ring first; the pieces of a relation's rings are joined where they touch. */
function polysOf(e) {
  const close = (r) => { const [a, b] = [r[0], r[r.length - 1]]; return a && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02 ? r.slice(0, -1) : null; };
  const turned = (r, s) => (ringArea(r) * s < 0 ? r.reverse() : r); // (outer rings run one way, holes the other, as the hand-built map has them: the other way round, walls are inside out)
  if (e.type === 'way') { const r = e.geometry && close(e.geometry.map(at)); return r && r.length > 2 ? [{ o: turned(r, 1), h: [] }] : []; }
  const join = (role) => {
    const lines = (e.members ?? []).filter((m) => m.type === 'way' && m.geometry && (m.role === role || (role === 'outer' && !m.role))).map((m) => m.geometry.map(at));
    const out = [];
    while (lines.length) {
      let r = lines.shift();
      for (let go = true; go && !close(r); ) {
        go = false;
        const end = r[r.length - 1];
        for (let i = 0; i < lines.length; i++) {
          const l = lines[i]; const hit = (p) => Math.hypot(p[0] - end[0], p[1] - end[1]) < 0.02;
          if (hit(l[0])) r = [...r, ...l.slice(1)]; else if (hit(l[l.length - 1])) r = [...r, ...l.slice(0, -1).reverse()]; else continue;
          lines.splice(i, 1); go = true; break;
        }
      }
      const c = close(r);
      if (c && c.length > 2) out.push(c);
    }
    return out;
  };
  const inner = join('inner').map((r) => turned(r, -1));
  return join('outer').map((o) => ({ o: turned(o, 1), h: inner.filter((h) => inRing(h[0], o)) }));
}
const thinRing = (r, m) => { if (r.length < 5) return r; const out = []; for (let i = 0; i < r.length; i++) { const a = out[out.length - 1] ?? r[r.length - 1]; const b = r[i]; const c = r[(i + 1) % r.length]; const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / l > m) out.push(b); } return out.length > 2 ? out : r; };
/** A ring's part inside a box. */
function clip(ring, t) {
  let r = ring;
  for (const [k, v, s] of [[0, t.x0, 1], [0, t.x1, -1], [1, t.z0, 1], [1, t.z1, -1]]) {
    const out = [];
    for (let i = 0; i < r.length; i++) {
      const [a, b] = [r[i], r[(i + 1) % r.length]]; const [ia, ib] = [(a[k] - v) * s >= 0, (b[k] - v) * s >= 0];
      if (ia) out.push(a);
      if (ia !== ib) { const f = (v - a[k]) / (b[k] - a[k]); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
    }
    r = out;
    if (r.length < 3) return [];
  }
  return r;
}

// the streets a house can front on, by squares of 100 m
const FRONTS = { residential: 1, living_street: 1, unclassified: 1.25, tertiary: 1.6, secondary: 2, primary: 2.4 };
const HALF = { residential: 5.4, living_street: 4.5, unclassified: 5.8, tertiary: 8, secondary: 12, primary: 15 };
const streets = new Map();
for (const w of ways.values()) {
  if (!FRONTS[w.cls]) continue;
  for (let i = 1; i < w.pts.length; i++) {
    const [a, b] = [w.pts[i - 1], w.pts[i]];
    for (let x = Math.floor(Math.min(a[0], b[0]) / 100); x <= Math.floor(Math.max(a[0], b[0]) / 100); x++) for (let z = Math.floor(Math.min(a[1], b[1]) / 100); z <= Math.floor(Math.max(a[1], b[1]) / 100); z++) { const k = `${x} ${z}`; const l = streets.get(k); if (l) l.push([a, b, w.cls]); else streets.set(k, [[a, b, w.cls]]); }
  }
}
function streetBy(x, z) {
  let best = null;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b, cls] of streets.get(`${Math.floor(x / 100) + i} ${Math.floor(z / 100) + j}`) ?? []) {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const [px, pz] = [a[0] + dx * t - x, a[1] + dz * t - z];
    const d = Math.hypot(px, pz);
    if (d < 95 && (!best || d * FRONTS[cls] < best.w)) best = { w: d * FRONTS[cls], d, u: [px / (d || 1), pz / (d || 1)], cls };
  }
  return best;
}
/** The narrowest box round an outline: its middle, the way of its first side, how far it goes along that and across. */
function tight(ring) {
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % ring.length]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1) continue;
    const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    let [s0, s1, t0, t1] = [1e9, -1e9, 1e9, -1e9];
    for (const [x, z] of ring) { const s = x * ux + z * uz; const t = -x * uz + z * ux; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
    const size = (s1 - s0) * (t1 - t0);
    if (!best || size < best.size) { const [s, t] = [(s0 + s1) / 2, (t0 + t1) / 2]; best = { size, x: s * ux - t * uz, z: s * uz + t * ux, u: [ux, uz], a: s1 - s0, b: t1 - t0 }; }
  }
  return best;
}
/** How far out of one side of a house the way is free: the least distance along `u` from (x, z) to what lies within `half` of that line, up to `far`. */
function outTo(x, z, u, half, far, things) {
  let free = far;
  let what = null;
  const [rx, rz] = [-u[1], u[0]];
  for (const t of things) {
    // its corners in the ray's own terms, clipped to the band
    let r = t.ring.map(([px, pz]) => [(px - x) * u[0] + (pz - z) * u[1], (px - x) * rx + (pz - z) * rz]);
    for (const [v, s] of [[-half, 1], [half, -1]]) {
      const out = [];
      for (let i = 0; i < r.length; i++) {
        const [a, b] = [r[i], r[(i + 1) % r.length]]; const [ia, ib] = [(a[1] - v) * s >= 0, (b[1] - v) * s >= 0];
        if (ia) out.push(a);
        if (ia !== ib) out.push([a[0] + ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]), v]);
      }
      r = out;
      if (!r.length) break;
    }
    if (!r.length) continue;
    const near0 = Math.min(...r.map((p) => p[0]));
    const far0 = Math.max(...r.map((p) => p[0]));
    if (far0 < 0.4) continue; // behind him
    const d = Math.max(0, near0);
    if (d < free) { free = d; what = t; }
  }
  return { free, what };
}
/** What stands or runs near a place, by squares of 60 m: houses, buildings, and the streets as wide as they are with their walks. */
const around = new Map();
const file = (t) => {
  const xs = t.ring.map((p) => p[0]); const zs = t.ring.map((p) => p[1]);
  for (let i = Math.floor(Math.min(...xs) / 60); i <= Math.floor(Math.max(...xs) / 60); i++) for (let j = Math.floor(Math.min(...zs) / 60); j <= Math.floor(Math.max(...zs) / 60); j++) { const k = `${i} ${j}`; const l = around.get(k); if (l) l.push(t); else around.set(k, [t]); }
};
const nearBy = (x, z) => { const out = new Set(); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of around.get(`${Math.floor(x / 60) + i} ${Math.floor(z / 60) + j}`) ?? []) out.add(t); return [...out]; };
for (const w of ways.values()) if (w.k === 'road') {
  const half = (HALF[w.cls] ?? (w.cls.startsWith('motorway') || w.cls.startsWith('trunk') ? 12 : 5)) + (w.cls === 'service' ? -2 : 1.7);
  for (let i = 1; i < w.pts.length; i++) {
    const [a, b] = [w.pts[i - 1], w.pts[i]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const [nx, nz] = [(-(b[1] - a[1]) / l) * half, ((b[0] - a[0]) / l) * half];
    file({ kind: 'street', ring: [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]] });
  }
}
const seen = new Set();
const count = { homes: 0, homesByStreet: 0, large: 0, filled: 0, put: 0, buildings: 0, flats: 0, land: 0, paved: 0 };
const taken = (id) => (seen.has(id) ? true : (seen.add(id), false));
// (what the hand-built map draws past its own ground, too: nothing is drawn twice, and nothing is put on it)
for (const a of AREAS) {
  seen.add(a.id);
  if (a.k === 'building') for (const p of a.polys) file({ kind: 'building', ring: p.o });
}
const levelsOf = (t) => { const v = Number.parseFloat(t['building:levels'] ?? ''); if (v > 0) return Math.min(9, Math.round(v)); const h = Number.parseFloat(t.height ?? ''); return h > 0 ? (h > 5.4 ? 2 : 1) : 0; };
/** What the land is for, where the map says so: it sorts out the buildings that are only 'yes' (three in four), and is paved round them. */
const PLACE = { school: 'school', college: 'university', university: 'university', hospital: 'hospital' };
const zoneOf = (t) => (/^(retail|commercial|industrial|residential|religious)$/.test(t.landuse ?? '') ? t.landuse : PLACE[t.amenity] ?? (t.landuse === 'education' ? 'school' : null));
const PUBLIC = ['name', 'shop', 'amenity', 'tourism', 'office', 'leisure', 'man_made', 'building:part'];
const plain = (t) => t.building === 'yes' && !PUBLIC.some((k) => t[k] !== undefined);
const land = [...new Map(read('land').map((e) => [`${e.type}/${e.id}`, e])).values()];
const zones = land.flatMap((e) => {
  const use = zoneOf(e.tags ?? {});
  return use ? polysOf(e).map((p) => ({ id: `${e.type}/${e.id}`, use, p, size: Math.abs(ringArea(p.o)), built: 0, parked: 0, flats: 0 })) : [];
});
const zoneGrid = new Map();
for (const z of zones) {
  const xs = z.p.o.map((q) => q[0]); const zs = z.p.o.map((q) => q[1]);
  for (let i = Math.floor(Math.min(...xs) / 400); i <= Math.floor(Math.max(...xs) / 400); i++) for (let j = Math.floor(Math.min(...zs) / 400); j <= Math.floor(Math.max(...zs) / 400); j++) { const k = `${i} ${j}`; zoneGrid.set(k, [...(zoneGrid.get(k) ?? []), z]); }
}
const zoneAt = (x, z) => (zoneGrid.get(`${Math.floor(x / 400)} ${Math.floor(z / 400)}`) ?? []).filter((q) => inRing([x, z], q.p.o)).sort((p, q) => p.size - q.size)[0];
/** Every building's middle and size, by squares of 80 m: among houses a big plain one is a house too, among its like it is flats. */
const sizes = new Map();
const buildings = [...new Map(read('buildings').map((e) => [`${e.type}/${e.id}`, e])).values()];
for (const e of buildings) {
  const [p] = polysOf(e);
  if (!p) continue;
  const [x, z] = centroid(p.o); const size = Math.abs(ringArea(p.o)); const k = `${Math.floor(x / 80)} ${Math.floor(z / 80)}`;
  sizes.set(k, [...(sizes.get(k) ?? []), [x, z, size]]);
  const on = zoneAt(x, z);
  if (on) on.built += size;
}
const amongHouses = (x, z) => {
  let [small, mid] = [0, 0];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [px, pz, size] of sizes.get(`${Math.floor(x / 80) + i} ${Math.floor(z / 80) + j}`) ?? []) if (Math.hypot(px - x, pz - z) < 80) { if (size >= 100 && size < 420) small++; else if (size >= 420 && size < 1600) mid++; }
  return small >= mid;
};
/** The neighborhood casinos by name (the map says 'yes' of most): not a warehouse for being big. */
const CASINO = /casino|resort|gambling|hotel|^south point$|(boulder|santa fe|sunset) station/i;
const NOT_CASINO = /regal|century|parking|garage|self park|cinema|theat|police|fire|apartments/i;
const BUSINESS = new Set(['retail', 'commercial', 'industrial', 'school', 'university', 'hospital', 'religious']);
const FLATS = { retail: 'retail', industrial: 'industrial', school: 'school', university: 'university', hospital: 'hospital', religious: 'church' };
/** What a building the map knows nothing of is, by its land, its size and what stands round it. */
function kindOf(id, x, z, size, use) {
  if (FLATS[use]) return FLATS[use];
  const by = streetBy(x, z);
  const busy = by && /^(primary|secondary|tertiary)$/.test(by.cls) && by.d < 70;
  if (use === 'commercial' || (use !== 'residential' && busy)) return size > 5000 ? 'retail' : ['offices', 'office', 'retail'][Number(id.replace(/\D/g, '')) % 3];
  return size >= 400 ? 'flats' : 'yes';
}
say(zones.length, 'pieces of land with a use');
/** A house by its tag, whatever its size: the tracts on big lots have them of 5,000 square feet and more. */
const HOUSE = new Set(['house', 'detached', 'semidetached_house', 'semi', 'bungalow', 'annexe', 'terrace', 'residential']);
/** What stands without a car park or a yard of its own (aprons, below), by square: [outline, the lot it may have]. */
const bare = new Map();
for (const e of buildings) {
  const id = `${e.type}/${e.id}`;
  if (taken(id)) continue;
  const c = classifyArea(e.tags ?? {});
  if (c?.k !== 'building') continue;
  const polys = polysOf(e);
  if (!polys.length) continue;
  const [x, z] = centroid(polys[0].o);
  if (onGround(x, z)) continue;
  const [i, j] = cellAt(x, z);
  if (!cells.has(cellName(i, j))) continue;
  const tags = pick(e.tags, AREA_TAGS);
  const a = { id, ...c, tags, polys };
  const size = Math.abs(ringArea(polys[0].o));
  if (size < 24) continue; // a shed
  const use = zoneAt(x, z)?.use;
  const long = elongation(polys[0].o);
  const large = plain(e.tags) && size >= 420 && size < 800 && long < 2.4 && !BUSINESS.has(use) && /^(residential|living_street)$/.test(streetBy(x, z)?.cls ?? '') && amongHouses(x, z);
  const manor = HOUSE.has(e.tags.building) && !PUBLIC.some((k) => e.tags[k] !== undefined) && size >= 420 && size < 1150 && long < 2.6;
  if (polys.length === 1 && size >= 55 && !(BUSINESS.has(use) && plain(e.tags)) && (large || manor || isHome(a, Math.max(71, size), long))) {
    if (large || manor) count.large++;
    const t = tight(polys[0].o);
    const by = streetBy(t.x, t.z);
    const dirs = [[...t.u, t.b, t.a], [-t.u[0], -t.u[1], t.b, t.a], [-t.u[1], t.u[0], t.a, t.b], [t.u[1], -t.u[0], t.a, t.b]];
    const face = dirs.reduce((p, q) => { const s = (d) => (by ? d[0] * by.u[0] + d[1] * by.u[1] : -d[1]); return s(q) > s(p) ? q : p; });
    const deg = Math.round((Math.atan2(face[0], -face[1]) * 180) / Math.PI + 360) % 360;
    const home = { kind: 'home', x: t.x, z: t.z, u: [face[0], face[1]], wide: face[2], deep: face[3], deg, storeys: levelsOf(e.tags), ring: polys[0].o };
    file(home);
    cell(i, j).homes.push(home);
    count.homes++;
    if (by) count.homesByStreet++;
    continue;
  }
  if (plain(e.tags)) a.cls = size < 55 && !BUSINESS.has(use) ? 'shed' : kindOf(id, x, z, size, use);
  // (a row of town houses, or one too big for a family)
  else if (HOUSE.has(e.tags.building) && !PUBLIC.some((k) => e.tags[k] !== undefined)) a.cls = size < 55 ? 'shed' : 'flats';
  else if (size > 1400 && CASINO.test(e.tags.name ?? '') && !NOT_CASINO.test(e.tags.name)) a.cls = 'casino';
  if (a.cls === 'apartments' && size < 2500) a.cls = 'flats';
  if (a.cls === 'flats') { count.flats++; const on = zoneAt(x, z); if (on) on.flats += size; }
  for (const p of polys) file({ kind: 'building', ring: p.o });
  cell(i, j).areas.push({ ...a, polys: polys.map((p) => ({ o: thinRing(p.o, 0.12), h: p.h.map((h) => thinRing(h, 0.12)) })) });
  count.buildings++;
}
// Nobody has drawn the houses of a third of the valley's streets yet (most of North Las Vegas and of Henderson): there they are put along the real streets, on lots as wide as
// the tracts have them. And where the map has land for shops, offices or works with nothing on it, there are plain ones. Neither where the map knows better: not among mapped
// houses (a gap there is a gap), nor on a park, a wash, a car park, a school's ground or a building site.
const kept_ = [];
const keptGrid = new Map();
const keepOff = (ring) => {
  kept_.push(ring);
  const xs = ring.map((p) => p[0]); const zs = ring.map((p) => p[1]);
  for (let i = Math.floor(Math.min(...xs) / 120); i <= Math.floor(Math.max(...xs) / 120); i++) for (let j = Math.floor(Math.min(...zs) / 120); j <= Math.floor(Math.max(...zs) / 120); j++) { const k = `${i} ${j}`; const l = keptGrid.get(k); if (l) l.push(ring); else keptGrid.set(k, [ring]); }
};
for (const e of land) {
  const t = e.tags ?? {};
  const c = classifyArea(t);
  if ((c && c.k !== 'building' && c.k !== 'part' && !(c.k === 'scrub' || (c.k === 'sand' && c.cls !== 'bunker'))) || BUSINESS.has(zoneOf(t)) || /^(construction|brownfield|greenfield|quarry|cemetery|military|farmyard)$/.test(t.landuse ?? '') || t.aeroway || t.leisure) for (const p of polysOf(e)) keepOff(p.o);
}
const crosses = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
const overlap = (p, q) => inRing(p[0], q) || inRing(q[0], p) || p.some((a, i) => q.some((c, j) => crosses(a, p[(i + 1) % p.length], c, q[(j + 1) % q.length])));
const offLand = (ring) => { const [x, z] = centroid(ring); return !(keptGrid.get(`${Math.floor(x / 120)} ${Math.floor(z / 120)}`) ?? []).some((r) => overlap(ring, r)); };
/** A box round (x, z): `u` the way of its front, half as wide and half as deep as said. */
const boxAt = (x, z, u, w, front, back = front) => { const r = [-u[1], u[0]]; const at_ = (s, f) => [x + r[0] * s + u[0] * f, z + r[1] * s + u[1] * f]; return [at_(-w, front), at_(w, front), at_(w, -back), at_(-w, -back)]; };
const chance = (x, z, n) => { const v = Math.sin(Math.round(x) * 12.9898 + Math.round(z) * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); };
const mapped = new Map();
for (const c of cells.values()) for (const h of c.homes) { const k = `${Math.floor(h.x / 100)} ${Math.floor(h.z / 100)}`; mapped.set(k, (mapped.get(k) ?? 0) + 1); }
const housesBy = (x, z) => { let n = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += mapped.get(`${Math.floor(x / 100) + i} ${Math.floor(z / 100) + j}`) ?? 0; return n; };
for (const w of [...ways.values()].filter((q) => q.k === 'road' && /^(residential|living_street)$/.test(q.cls)).sort((a, b) => a.id - b.id)) {
  const lot = 15.2 + chance(w.pts[0][0], w.pts[0][1], 9) * 3.6; // (a tract's lots are all as wide)
  let left = 9;
  for (let i = 1; i < w.pts.length; i++) {
    const [a, b] = [w.pts[i - 1], w.pts[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!l) continue;
    const d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    let s = left;
    for (; s < l; s += lot) for (const side of [-1, 1]) {
      const [ex, ez] = [a[0] + d[0] * s, a[1] + d[1] * s];
      const r = (n) => chance(ex, ez, n * 2 + side);
      const wide = lot - 2.6 - r(1) * 1.4; const deep = 13.5 + r(2) * 5.5; const front = 5.2 + r(3) * 2;
      const u = [d[1] * side, -d[0] * side]; // its front looks at the street, which lies that way
      const out = HALF[w.cls] + 1.7 + front + deep / 2;
      const [x, z] = [ex - u[0] * out, ez - u[1] * out];
      const [ci, cj] = cellAt(x, z);
      if (!cells.has(cellName(ci, cj)) || onGround(x, z) || housesBy(x, z) > 5) continue;
      const ring = boxAt(x, z, u, wide / 2, deep / 2);
      if (!offLand(ring)) continue;
      const room = boxAt(x, z, u, wide / 2 + 1.1, deep / 2 + 1, deep / 2 + 4);
      if (nearBy(x, z).some((t) => overlap(room, t.ring))) continue;
      const home = { kind: 'home', x, z, u, wide, deep, deg: Math.round((Math.atan2(u[0], -u[1]) * 180) / Math.PI + 360) % 360, storeys: 0, ring };
      file(home);
      cell(ci, cj).homes.push(home);
      count.filled++;
    }
    left = s - l;
  }
}
for (const q of zones) {
  if (!/^(retail|commercial|industrial)$/.test(q.use) || q.size < 3000 || q.size > 400000 || q.built / q.size > 0.02 || q.p.o.some(([x, z]) => onGround(x, z))) continue;
  const t = tight(q.p.o);
  const by = streetBy(t.x, t.z);
  const dirs = [[...t.u, t.b, t.a], [-t.u[0], -t.u[1], t.b, t.a], [-t.u[1], t.u[0], t.a, t.b], [t.u[1], -t.u[0], t.a, t.b]];
  const [ux, uz, across, along] = dirs.reduce((p, o) => { const s = (v) => (by ? v[0] * by.u[0] + v[1] * by.u[1] : -v[1]); return s(o) > s(p) ? o : p; });
  const works = q.use === 'industrial';
  const [bw, bd, gapW, gapD] = works ? [62, 38, 16, 26] : [58, 20, 9, 46];
  const [nw, nd] = [Math.max(1, Math.floor((across - 10) / (bw + gapW))), Math.max(1, Math.floor((along - 10) / (bd + gapD)))];
  for (let i = 0; i < nw; i++) for (let j = 0; j < nd; j++) {
    const s = (i - (nw - 1) / 2) * (bw + gapW); const f = -along / 2 + 8 + bd / 2 + j * (bd + gapD); // from the back of the land forward
    const [x, z] = [t.x - uz * s + ux * f, t.z + ux * s + uz * f];
    const w = (Math.min(bw, across - 12) / 2) * (0.8 + chance(x, z, 1) * 0.2);
    const ring = boxAt(x, z, [ux, uz], w, bd / 2);
    if (w < 8 || !boxAt(x, z, [ux, uz], w + 3, bd / 2 + 3).every((p) => inRing(p, q.p.o)) || nearBy(x, z).some((o) => overlap(boxAt(x, z, [ux, uz], w + 1.5, bd / 2 + 1.5), o.ring))) continue;
    const [ci, cj] = cellAt(x, z);
    if (!cells.has(cellName(ci, cj))) continue;
    const o = ringArea(ring) < 0 ? [...ring].reverse() : ring;
    file({ kind: 'building', ring: o });
    cell(ci, cj).areas.push({ id: `${q.id}/${i}.${j}`, k: 'building', cls: works ? 'industrial' : q.use === 'retail' || chance(x, z, 2) < 0.4 ? 'retail' : 'offices', tags: {}, polys: [{ o, h: [] }] });
    q.built += Math.abs(ringArea(o));
    count.put++;
  }
}
say('streets without houses:', count.filled, 'houses put along them;', count.put, 'buildings on empty business land');
// how far each lot goes: halfway to the next house, all the way to a street's walk, a step short of anything else
for (const c of cells.values()) c.homes = c.homes.map((h) => {
  const things = nearBy(h.x, h.z).filter((t) => t !== h);
  const look = (u, from, half, far, none) => {
    const { free, what } = outTo(h.x, h.z, u, half, from + far, things);
    if (!what) return none;
    const room = Math.max(0, free - from);
    return what.kind === 'street' ? room : what.kind === 'home' ? room / 2 : Math.max(0, room - 0.6);
  };
  const [fx, fz] = h.u; // out of its front door
  const front = look([fx, fz], h.deep / 2, Math.min(3, h.wide / 3), 30, 7);
  const back = look([-fx, -fz], h.deep / 2, h.wide / 2 - 0.5, 28, 9);
  const left = look([fz, -fx], h.wide / 2, h.deep / 2 - 0.5, 16, 3.5);
  const right = look([-fz, fx], h.wide / 2, h.deep / 2 - 0.5, 16, 3.5);
  const dm = (v, a, b) => Math.round(Math.max(a, Math.min(b, v)) * 10);
  return [Math.round(h.x * 10), Math.round(h.z * 10), h.deg, Math.round(h.wide * 10), Math.round(h.deep * 10), h.storeys, dm(front, 0, 30), dm(back - 0.05, 0.4, 14), dm(left, 0.3, 9), dm(right, 0.3, 9)];
});
say('lots');
for (const e of land) {
  const id = `${e.type}/${e.id}`;
  if (e.tags?.railway || taken(id)) continue;
  const c = classifyArea(e.tags ?? {});
  if (!c || c.k === 'building' || c.k === 'part') continue;
  const tags = pick(e.tags, AREA_TAGS);
  const byTile = new Map();
  for (const p of polysOf(e)) {
    if (Math.abs(ringArea(p.o)) < 30) continue;
    const xs = p.o.map((q) => q[0]); const zs = p.o.map((q) => q[1]);
    const [x, z] = centroid(p.o);
    const put = (i, j, poly) => { const k = `${i} ${j}`; byTile.set(k, [...(byTile.get(k) ?? []), poly]); };
    if (Math.max(...xs) - Math.min(...xs) < 700 && Math.max(...zs) - Math.min(...zs) < 700) { if (!onGround(x, z)) put(Math.floor(x / TILE_M), Math.floor(z / TILE_M), p); continue; }
    // a lake, a golf course or a stretch of desert: in pieces, each with the district it lies in
    for (let i = Math.floor(Math.min(...xs) / TILE_M); i <= Math.floor(Math.max(...xs) / TILE_M); i++) for (let j = Math.floor(Math.min(...zs) / TILE_M); j <= Math.floor(Math.max(...zs) / TILE_M); j++) {
      const t = boxOf(i, j, TILE_M); const o = clip(p.o, t);
      if (o.length < 3 || onGround(...centroid(o))) continue;
      put(i, j, { o, h: p.h.map((h) => clip(h, t)).filter((h) => h.length > 2) });
    }
  }
  for (const [k, polys] of byTile) {
    const [i, j] = k.split(' ').map(Number);
    const at_ = cells.get(cellName(Math.floor((i * TILE_M) / CELL_M), Math.floor((j * TILE_M) / CELL_M)));
    if (!at_) continue;
    at_.areas.push({ id: byTile.size > 1 ? `${id}@${i},${j}` : id, ...c, tags, polys: polys.map((p) => ({ o: thinRing(p.o, 0.25), h: p.h.map((h) => thinRing(h, 0.25)) })) });
    count.land++;
  }
}
// the ground round shops, offices, works and schools: a car park where the map has the shops and not their car park, plain asphalt under all else
for (const e of land) if (e.tags?.amenity === 'parking') for (const p of polysOf(e)) { const on = zoneAt(...centroid(p.o)); if (on) on.parked += Math.abs(ringArea(p.o)); }
const plainShops = [];
const works = [];
for (const q of zones) {
  const flats = q.flats > q.size * 0.1 && q.flats > q.built * 0.75; // (a block of flats stands in its car park)
  if (!(BUSINESS.has(q.use) || flats) || q.size < 900 || q.built / q.size < 0.05 || q.p.o.some(([x, z]) => onGround(x, z))) continue;
  const stalls = (q.use === 'retail' || q.use === 'commercial' || flats) && q.parked / q.size < 0.12;
  const xs = q.p.o.map((p) => p[0]); const zs = q.p.o.map((p) => p[1]);
  if (!stalls && (q.use === 'retail' || q.use === 'commercial')) plainShops.push(q);
  if ((q.use === 'industrial' && q.size > 9000) || q.use === 'school') works.push(q);
  const whole = Math.max(...xs) - Math.min(...xs) < 500 && Math.max(...zs) - Math.min(...zs) < 500;
  const [mx, mz] = centroid(q.p.o);
  const pieces = whole ? [[Math.floor(mx / TILE_M), Math.floor(mz / TILE_M), q.p.o]] : [];
  if (!whole) for (let i = Math.floor(Math.min(...xs) / TILE_M); i <= Math.floor(Math.max(...xs) / TILE_M); i++) for (let j = Math.floor(Math.min(...zs) / TILE_M); j <= Math.floor(Math.max(...zs) / TILE_M); j++) { const o = clip(q.p.o, boxOf(i, j, TILE_M)); if (o.length > 2 && Math.abs(ringArea(o)) > 200) pieces.push([i, j, o]); }
  for (const [i, j, o] of pieces) {
    const c = cells.get(cellName(Math.floor((i * TILE_M) / CELL_M), Math.floor((j * TILE_M) / CELL_M)));
    if (!c) continue;
    c.areas.push({ id: `${q.id}+${i},${j}`, k: stalls ? 'parking' : 'yard', cls: stalls ? 'surface' : q.use, tags: {}, polys: [{ o: thinRing(o, 0.25), h: [] }] });
    count.paved++;
  }
}
say('ground round shops');
// and where the map has the building but neither its car park nor what the land is for: asphalt as far as its lot goes
{
  /** How far a lot goes past the walls, metres, by what stands on it; a shed or a carport has none of its own. */
  const LOT = { flats: 17, retail: 22, commercial: 20, supermarket: 26, office: 18, offices: 18, industrial: 18, warehouse: 18, hotel: 20, motel: 20, casino: 30, church: 24, school: 16, hangar: 16 };
  const NONE = /^(shed|roof|carport|canopy|garage|garages|greenhouse|stable|barn|farm|storage_tank|ruins|construction|service|cabin|static_caravan|mobile_home|tent|hut|silo|bunker|water_tower|grandstand|bleachers|gatehouse|guardhouse|toilets)$/;
  const near = new Map(); // what no lot goes over, by square
  const over = (m, ring, past, v) => { const xs = ring.map((p) => p[0]); const zs = ring.map((p) => p[1]); for (let i = Math.floor((Math.min(...xs) - past) / TILE_M); i <= Math.floor((Math.max(...xs) + past) / TILE_M); i++) for (let j = Math.floor((Math.min(...zs) - past) / TILE_M); j <= Math.floor((Math.max(...zs) + past) / TILE_M); j++) { const k = `${i} ${j}`; const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); } };
  // the streets, a step under their walks' far edges so that no sand is left between
  for (const w of ways.values()) if (w.k === 'road' || w.k === 'rail') {
    if (w.tags.tunnel || Number(w.tags.layer) < 0) continue;
    const half = w.k === 'rail' ? 5 : w.cls === 'service' ? 2.6 : (HALF[w.cls] ?? (w.cls.startsWith('motorway') || w.cls.startsWith('trunk') ? 12 : 5)) + 0.7;
    if (w.cls === 'service') continue; // (a drive through a lot is part of it)
    for (let i = 1; i < w.pts.length; i++) {
      const [a, b] = [w.pts[i - 1], w.pts[i]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const [ux, uz] = [((b[0] - a[0]) / l) * half, ((b[1] - a[1]) / l) * half];
      const r = [[a[0] - ux - uz, a[1] - uz + ux], [b[0] + ux - uz, b[1] + uz + ux], [b[0] + ux + uz, b[1] + uz - ux], [a[0] - ux + uz, a[1] - uz - ux]];
      over(near, r, 40, r);
    }
  }
  for (const c of cells.values()) {
    const ground = c.areas.filter((a) => !['building', 'part', 'sand', 'scrub'].includes(a.k) || a.cls === 'bunker');
    for (const a of ground) for (const p of a.polys) over(near, p.o, 40, p.o);
    for (const [hx, hz, deg, wide, deep, , front, back, left, right] of c.homes) {
      const [x, z, w, d] = [hx / 10, hz / 10, wide / 20, deep / 20]; const t = (deg * Math.PI) / 180; const u = [Math.sin(t), -Math.cos(t)]; const r = [-u[1], u[0]];
      const p = (s, f) => [x + r[0] * s + u[0] * f, z + r[1] * s + u[1] * f];
      const ring = [p(-w - left / 10, d + front / 10), p(w + right / 10, d + front / 10), p(w + right / 10, -d - back / 10), p(-w - left / 10, -d - back / 10)];
      over(near, ring, 40, ring);
    }
  }
  const covered = new Map();
  const isCovered = (x, z) => { const k = `${Math.floor(x / TILE_M)} ${Math.floor(z / TILE_M)}`; let l = covered.get(k); if (!l) { l = []; const c = cells.get(cellName(...cellAt(x, z))); for (const a of c?.areas ?? []) if (a.k === 'parking' || a.k === 'yard') for (const p of a.polys) { const xs = p.o.map((q) => q[0]); const zs = p.o.map((q) => q[1]); const [i, j] = k.split(' ').map(Number); if (Math.max(...xs) >= i * TILE_M && Math.min(...xs) <= (i + 1) * TILE_M && Math.max(...zs) >= j * TILE_M && Math.min(...zs) <= (j + 1) * TILE_M) l.push(p.o); } covered.set(k, l); } return l.some((r) => inRing([x, z], r)); };
  const lots = new Map();
  for (const c of cells.values()) for (const a of c.areas) {
    if (a.k !== 'building' || NONE.test(a.cls)) continue;
    const o = a.polys[0].o; const size = Math.abs(ringArea(o));
    if (size < 110 || isCovered(...centroid(o))) continue;
    const reach = (LOT[a.cls] ?? 14) * (size < 260 ? 0.6 : 1);
    const t = tight(o); const [ux, uz] = t.u; const [p, q] = [t.a / 2 + reach, t.b / 2 + reach];
    const at_ = (s, f) => [t.x + ux * s - uz * f, t.z + uz * s + ux * f];
    const ring = [at_(-p, -q), at_(p, -q), at_(p, q), at_(-p, q)];
    over(lots, ring, 0, [o, ring, a.cls]);
    count.bare = (count.bare ?? 0) + 1;
  }
  for (const [k, all] of [...lots].sort((p, q) => (p[0] < q[0] ? -1 : 1))) {
    const [i, j] = k.split(' ').map(Number);
    const c = cells.get(cellName(Math.floor((i * TILE_M) / CELL_M), Math.floor((j * TILE_M) / CELL_M)));
    if (!c) continue;
    const closed = near.get(k) ?? [];
    let n = 0;
    // works and warehouses stand in a plain yard; shops and flats in a car park
    for (const [kind, want] of [['parking', (cls) => !/^(industrial|warehouse|hangar|school)$/.test(cls)], ['yard', (cls) => /^(industrial|warehouse|hangar|school)$/.test(cls)]]) {
      const mine = all.filter((l) => want(l[2]));
      const polys = aprons(boxOf(i, j, TILE_M), mine, closed, onGround);
      for (const p of polys) {
        c.areas.push({ id: `lot/${i},${j}.${n++}`, k: kind, cls: kind === 'yard' ? 'industrial' : 'surface', tags: {}, polys: [p] });
        count.lots = (count.lots ?? 0) + 1;
      }
      for (const p of polys) closed.push(p.o);
    }
  }
}
// shopping centers and casinos of which the map has some of the stalls: the rest of their ground is asphalt that nobody parks on, so blocks of stalls go where they fit. And the
// ground of works and warehouses: rows of trailers, stacks of containers and lots nobody has built on, clear of the walls where the trucks back up to the docks (src/metro/yards.ts)
{
  const KEPT = VALLEY_KEPT.map(([x0, x1, z0, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
  const roads = [...ways.values()].filter((w) => w.k === 'road' || w.k === 'rail').map((w) => { const xs = w.pts.map((p) => p[0]); const zs = w.pts.map((p) => p[1]); return { w, b: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] }; });
  for (const q of [...plainShops, ...works]) {
    const outdoors = q.use === 'industrial';
    const school = q.use === 'school';
    const has = { field: false, lot: false, court: false };
    const xs = q.p.o.map((p) => p[0]); const zs = q.p.o.map((p) => p[1]);
    const [x0, x1, z0, z1] = [Math.min(...xs) - 30, Math.max(...xs) + 30, Math.min(...zs) - 30, Math.max(...zs) + 30];
    const closed = q.p.h.map((h) => [h, 2]);
    let main = null;
    const seen = new Set();
    for (const c of cells.values()) for (const a of c.areas) {
      if (a.k === 'yard' || a.k === 'sand' || a.k === 'scrub' || a.id.startsWith(`${q.id}+`)) continue;
      for (const p of a.polys) {
        let [px0, px1, pz0, pz1] = [Infinity, -Infinity, Infinity, -Infinity];
        for (const [x, z] of p.o) { px0 = Math.min(px0, x); px1 = Math.max(px1, x); pz0 = Math.min(pz0, z); pz1 = Math.max(pz1, z); }
        if (px1 < x0 || px0 > x1 || pz1 < z0 || pz0 > z1) continue;
        const wall = a.k === 'building' || a.k === 'part';
        closed.push([p.o, !wall ? 1.5 : !outdoors ? 5.5 : Math.abs(ringArea(p.o)) > 1200 ? 37 : 8]);
        if (school && !wall && inRing(centroid(p.o), q.p.o)) {
          if (a.k === 'parking') has.lot = true;
          else if (/basketball|tennis/.test(a.tags.sport ?? '')) has.court = true;
          else if (a.k === 'pitch' || Math.abs(ringArea(p.o)) > 3000) has.field = true;
        }
        if (a.k !== 'building' || seen.has(a.id) || !inRing(centroid(p.o), q.p.o)) continue;
        seen.add(a.id);
        const m = Math.abs(ringArea(p.o));
        if (!main || m > main.m) main = { m, u: tight(p.o).u };
      }
    }
    if (!main) continue;
    for (const r of KEPT) if (r.some(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1)) closed.push([r, 1.5]);
    const lines = roads.filter(({ b }) => b[1] > x0 && b[0] < x1 && b[3] > z0 && b[2] < z1).map(({ w }) => [w.pts, w.k === 'rail' ? 6 : w.cls === 'service' ? 3.8 : (HALF[w.cls] ?? (w.cls.startsWith('motorway') || w.cls.startsWith('trunk') ? 13 : 6)) + 2.6]);
    let n = 0;
    if (school) {
      for (const [k, cls, tags, o] of schoolGrounds(stallBlocks(q.p.o, main.u, closed, lines, 12, GROUNDS), has)) {
        const [x, z] = centroid(o);
        const c = cells.get(cellName(...cellAt(x, z)));
        if (!c || onGround(x, z)) continue;
        c.areas.push({ id: `yard/${q.id.replace('/', '')}.${n++}`, k, cls, tags, polys: [{ o, h: [] }] });
        const what = `school ${tags.sport ?? k}`;
        count[what] = (count[what] ?? 0) + 1;
      }
      continue;
    }
    for (const o of stallBlocks(q.p.o, main.u, closed, lines, ...(outdoors ? [160, YARDS] : []))) {
      const [x, z] = centroid(o);
      const c = cells.get(cellName(...cellAt(x, z)));
      if (!c || onGround(x, z)) continue;
      if (outdoors) {
        // (one block in three has trailers on it, one in eight containers, and the rest is dirt, as most of it is out by Apex and Cheyenne)
        const s = Math.abs(Math.round(x * 7 + z * 13)) % 24;
        const cls = s < 8 ? 'trailers' : s < 11 ? 'containers' : 'vacant';
        c.areas.push({ id: `yard/${q.id.replace('/', '')}.${n++}`, k: cls === 'vacant' ? 'sand' : 'yard', cls, tags: {}, polys: [{ o, h: [] }] });
        count[cls] = (count[cls] ?? 0) + 1;
        continue;
      }
      c.areas.push({ id: `stalls/${q.id.replace('/', '')}.${n++}`, k: 'parking', cls: 'surface', tags: {}, polys: [{ o, h: [] }] });
      count.stalls = (count.stalls ?? 0) + 1;
      count.stallsM2 = Math.round((count.stallsM2 ?? 0) + Math.abs(ringArea(o)));
    }
  }
}
say(JSON.stringify(count));

// ---------------------------------------------------------------- the files

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/^(c-?\d+_-?\d+|index)\.json$/.test(f)) fs.rmSync(path.join(OUT, f));
const tileCount = new Map();
let bytes = 0;
const kept = [];
for (const c of [...cells.values()].sort((a, b) => a.i - b.i || a.j - b.j)) {
  const [tags, classes] = [[], []];
  const [tagAt, classAt] = [new Map(), new Map()];
  const tagOf = (t) => { const k = JSON.stringify(t); if (!tagAt.has(k)) { tagAt.set(k, tags.length); tags.push(t); } return tagAt.get(k); };
  const classOf = (k) => { if (!classAt.has(k)) { classAt.set(k, classes.length); classes.push(k); } return classAt.get(k); };
  const rows = c.ways.sort((a, b) => a.id - b.id).map((w) => [w.id, classOf(w.cls), tagOf(w.tags), w.nodes.flatMap((n, i) => (i === 0 || i === w.nodes.length - 1 || uses.get(n) > 1 || features.has(n) ? [i, n] : [])), packLine(w.pts)]);
  const nodes = c.nodes.sort((a, b) => a.id - b.id).map((n) => [n.id, Math.round(n.x * 100), Math.round(n.z * 100), tagOf(n.tags)]);
  const homes = c.homes.sort((a, b) => Math.floor(a[0] / 8000) - Math.floor(b[0] / 8000) || Math.floor(a[1] / 8000) - Math.floor(b[1] / 8000) || a[0] - b[0] || a[1] - b[1]);
  let [px, pz] = [0, 0];
  const houses = homes.flatMap((h) => { const r = [h[0] - px, h[1] - pz, ...h.slice(2)]; [px, pz] = h; return r; });
  // (a sliver a clip or the thinning left, turned over or with nothing in it, is no ground)
  c.areas = c.areas.map((a) => ({ ...a, polys: a.polys.filter((p) => ringArea(p.o) > 1).map((p) => ({ o: p.o, h: p.h.filter((h) => ringArea(h) < -0.5) })) })).filter((a) => a.polys.length);
  const areas = c.areas.sort((a, b) => (a.id < b.id ? -1 : 1)).map((a) => [a.id, a.k, a.cls, tagOf(a.tags), a.polys.map((p) => [packLine(p.o), ...p.h.map(packLine)])]);
  const put = (x, z, k) => { const t = `${Math.floor(x / TILE_M)} ${Math.floor(z / TILE_M)}`; const n = tileCount.get(t) ?? [0, 0]; n[k]++; tileCount.set(t, n); };
  for (const h of homes) put(h[0] / 10, h[1] / 10, 0);
  for (const a of c.areas) put(...centroid(a.polys[0].o), 1);
  const text = JSON.stringify({ _license: LICENSE, cell: [c.i, c.j], tags, classes, ways: rows, nodes, houses, areas });
  bytes += text.length;
  kept.push([c.i, c.j]);
  fs.writeFileSync(path.join(OUT, `${cellName(c.i, c.j)}.json`), `${text}\n`);
}
const blocks = [...tileCount].map(([k, [h, a]]) => [...k.split(' ').map(Number), h, a]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
fs.writeFileSync(path.join(OUT, 'index.json'), `${JSON.stringify({ _license: LICENSE, cells: kept, roads: roadBoxes, blocks })}\n`);
const seam = [...ways.values()].filter((w) => !handIds.has(w.id) && ROAD_TILES.some((t) => meets(w.pts, t, REACH)));
const had = new Set(CHUNKS.flatMap((c) => c.nodes).map((n) => n.id));
const onSeam = new Set(seam.flatMap((w) => w.nodes));
const seamNodes = [...features.values()].filter((n) => !had.has(n.id) && onSeam.has(n.id));
const lines = (rows) => rows.sort((a, b) => a.id - b.id).map((r) => JSON.stringify(r)).join(',\n');
fs.writeFileSync(process.argv[3] ? path.join(OUT, 'seam.json') : 'data/street/seam.json', `{"_license":${JSON.stringify(LICENSE)},"_source":"scripts/metro-map.mjs","ways":[\n${lines(seam)}\n],"nodes":[\n${lines(seamNodes)}\n]}\n`);
say(kept.length, 'files,', (bytes / 1e6).toFixed(1), 'MB;', blocks.length, 'squares with houses or lots;', seam.length, 'ways over the seam');
