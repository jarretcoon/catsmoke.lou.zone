// node scripts/metro-map.mjs <raw dir of scripts/metro-fetch.mjs> : packs the valley round the hand-built map into data/metro/ (src/metro/cells.ts says how it is packed):
//   c<i>_<j>.json  two miles square: streets, houses, everything else that stands or lies there
//   index.json     which squares there are, and the boxes of the districts (src/districts/metro*.district.ts)
//   seam.json      the streets that go on out of the hand-built map, for its own tiles (what data/street/edge-roads.json was)
// What the hand-built map draws itself is left out. All of it is derived from OpenStreetMap, © OpenStreetMap contributors, ODbL 1.0 (data/osm/NOTICE.md).
import fs from 'node:fs';
import path from 'node:path';
import { centroid, elongation, inRing, isHome, ringArea } from '../src/world/buildingGen.ts';
import { CELL_M, MARGIN_M, TILE_M, cellAt, cellName, packLine } from '../src/metro/cells.ts';
import { AREA_TAGS, classifyArea } from './osm-areas.mjs';
import { atGrade } from '../src/districts/edgePlan.ts';
import { CHUNKS, ROAD_TILES, onGround } from './edge-map.mjs';
import { ROAD_CLASSES, loadFrame, toWorld } from './osm-frame.mjs';

const OUT = 'data/metro';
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
  ways.set(w.id, w);
}
for (const e of read('land')) if (e.type === 'way' && e.tags?.railway === 'rail' && e.geometry && !ways.has(e.id)) ways.set(e.id, { id: e.id, k: 'rail', cls: 'rail', tags: pick(e.tags, WAY_TAGS), nodes: e.nodes, pts: e.geometry.map(at) });
say(ways.size, 'ways,', handIds.size, 'of them the hand-built map has;', strangers.length, 'cut short');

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
  if (e.type === 'way') { const r = e.geometry && close(e.geometry.map(at)); return r && r.length > 2 ? [{ o: r, h: [] }] : []; }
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
  const inner = join('inner');
  return join('outer').map((o) => ({ o, h: inner.filter((h) => inRing(h[0], o)) }));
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
const seen = new Set();
const count = { homes: 0, homesByStreet: 0, buildings: 0, land: 0 };
const taken = (id) => (seen.has(id) ? true : (seen.add(id), false));
const levelsOf = (t) => { const v = Number.parseFloat(t['building:levels'] ?? ''); if (v > 0) return Math.min(9, Math.round(v)); const h = Number.parseFloat(t.height ?? ''); return h > 0 ? (h > 5.4 ? 2 : 1) : 0; };
for (const e of read('buildings')) {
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
  if (polys.length === 1 && size >= 55 && isHome(a, Math.max(71, size), elongation(polys[0].o))) {
    const t = tight(polys[0].o);
    const by = streetBy(t.x, t.z);
    const dirs = [[...t.u, t.b, t.a], [-t.u[0], -t.u[1], t.b, t.a], [-t.u[1], t.u[0], t.a, t.b], [t.u[1], -t.u[0], t.a, t.b]];
    const face = dirs.reduce((p, q) => { const s = (d) => (by ? d[0] * by.u[0] + d[1] * by.u[1] : -d[1]); return s(q) > s(p) ? q : p; });
    const deg = Math.round((Math.atan2(face[0], -face[1]) * 180) / Math.PI + 360) % 360;
    const front = by ? Math.max(0, Math.min(40, by.d - face[3] / 2 - HALF[by.cls] - 1.6)) : 6;
    cell(i, j).homes.push([Math.round(t.x * 10), Math.round(t.z * 10), deg, Math.round(face[2] * 10), Math.round(face[3] * 10), levelsOf(e.tags), Math.round(front * 10)]);
    count.homes++;
    if (by) count.homesByStreet++;
    continue;
  }
  cell(i, j).areas.push({ ...a, polys: polys.map((p) => ({ o: thinRing(p.o, 0.12), h: p.h.map((h) => thinRing(h, 0.12)) })) });
  count.buildings++;
}
for (const e of read('land')) {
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
say(JSON.stringify(count));

// ---------------------------------------------------------------- the files

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/^(c-?\d+_-?\d+|index|seam)\.json$/.test(f)) fs.rmSync(path.join(OUT, f));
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
fs.writeFileSync(path.join(OUT, 'seam.json'), `${JSON.stringify({ _license: LICENSE, ways: seam.map((w) => ({ ...w, tags: w.tags })), whole: [], inner: seam.map((w) => w.id), closed: [], portals: [] })}\n`);
say(kept.length, 'files,', (bytes / 1e6).toFixed(1), 'MB;', blocks.length, 'squares with houses or lots;', seam.length, 'ways over the seam');
