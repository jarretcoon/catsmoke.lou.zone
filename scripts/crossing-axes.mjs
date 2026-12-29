// Works out which way each crosswalk really runs, and how far it must stand back from the street it is beside, and writes both to
// data/street/crossings.json (src/world/crossingAxes.ts reads it).
//
//   node scripts/crossing-axes.mjs --cache <the raw map's folder, as for osm-frame.mjs>
//
// The road data only has a point on the road where a crosswalk is. Where a street meets another at a slant the crosswalk does too: painted square to its own
// road, the two halves of a divided street were two rows a step apart, and the rows of two streets ran through each other (12-28). The raw map has the
// footway over the road itself; its direction is kept here, for the crossings that are more than a few degrees off square.
//
// The streets are drawn at standard lane widths, some wider than the real ones, and the point of a side street's crosswalk then lay in the big street's
// outer lane: bars along the lane, with cars driving over them. Such a crosswalk is moved out along its own road until it is clear of the other's lanes,
// and the ones over the two halves of a divided street stand in one line.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFrame, parseOsm, toWorld } from './osm-frame.mjs';
import { paintedCrossing } from '../src/world/crossingAxes.ts';
import { streetLines } from '../src/world/roadgen/build.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = path.join(ROOT, 'data', 'street', 'crossings.json');
const CHUNKS = path.join(ROOT, 'data', 'osm', 'chunks');
/** Nearer to square than this, the paint is square; further from it than MOST, the footway runs along the road rather than over it (degrees). */
const LEAST = 4;
const MOST = 55;
/**
 * Marked in the data and not there: Tropicana and the Boulevard, whose crosswalks were taken away when the footbridges came. The map has points for them on
 * the roads and no footway through any; the aerial photo shows bare asphalt and stop lines.
 */
const GONE = [[-24, 1556, 45]];
/**
 * The two diagonals of the all-way crossing at Fremont Street and the Boulevard, a point on each half of the street: as bars they ran through each other,
 * through the crosswalks on the four sides and through the stop lines, and nothing could be read any more. The four sides are painted.
 */
const DIAGONAL = new Set([13009309823, 13009309824, 13009309825, 13009309826, 13009309827]);

const cache = process.argv[process.argv.indexOf('--cache') + 1];
if (!process.argv.includes('--cache') || !fs.existsSync(cache)) throw new Error('--cache <raw map folder> is needed');

const nodes = new Map();
const ways = new Map();
for (const area of fs.readdirSync(CHUNKS, { withFileTypes: true }).filter((d) => d.isDirectory()))
  for (const f of fs.readdirSync(path.join(CHUNKS, area.name)).filter((n) => /^e.*\.json$/.test(n))) {
    const c = JSON.parse(fs.readFileSync(path.join(CHUNKS, area.name, f), 'utf8'));
    for (const n of c.nodes) if (paintedCrossing(n.tags)) nodes.set(n.id, n);
    for (const w of c.ways) if (w.k === 'road') ways.set(w.id, w);
  }

/** Every footway through one of them: the way it runs there, from the point before to the point after. */
const frame = await loadFrame();
const runs = new Map();
const files = [];
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(xml|osm|json)$/.test(e.name) && e.name !== 'manifest.json') files.push(p);
  }
};
walk(cache);
for (const f of files.sort()) {
  const text = fs.readFileSync(f, 'utf8');
  if (!text.includes('crossing')) continue;
  const raw = parseOsm(text);
  for (const w of raw.ways.values()) {
    if (!/^(footway|path|cycleway|pedestrian|steps)$/.test(w.tags?.highway ?? '')) continue;
    w.nodes.forEach((id, i) => {
      if (!nodes.has(id)) return;
      const [a, b] = [raw.nodes.get(w.nodes[Math.max(0, i - 1)]), raw.nodes.get(w.nodes[Math.min(w.nodes.length - 1, i + 1)])];
      if (!a || !b || a === b) return;
      const [p, q] = [toWorld(frame, a.lon, a.lat), toWorld(frame, b.lon, b.lat)];
      if (Math.hypot(q.x - p.x, q.z - p.z) >= 1) runs.set(id, [q.x - p.x, q.z - p.z]);
    });
  }
}

/** The way the road runs at each. */
const roadAt = new Map();
for (const w of ways.values())
  w.nodes.forEach((id, i) => {
    if (!nodes.has(id) || roadAt.has(id)) return;
    const [a, b] = [w.pts[Math.max(0, i - 1)], w.pts[Math.min(w.pts.length - 1, i + 1)]];
    roadAt.set(id, [b[0] - a[0], b[1] - a[1]]);
  });

const deg = {};
let square = 0;
let along = 0;
for (const [id, [fx, fz]] of [...runs].sort((a, b) => a[0] - b[0])) {
  const road = roadAt.get(id);
  if (!road) continue;
  const off = Math.abs(Math.asin((fx * road[0] + fz * road[1]) / (Math.hypot(fx, fz) * Math.hypot(...road)))) * (180 / Math.PI);
  if (off > MOST) along++;
  else if (off < LEAST) square++;
  else deg[id] = (Math.round((Math.atan2(fz, fx) * 180) / Math.PI) + 360) % 180;
}
/** Half a crosswalk's depth and a foot of asphalt: how far its middle stays from the lanes beside it. The furthest one is moved, and the least (metres). */
const CLEAR_M = 1.8;
const MOVE_MOST_M = 7;
const MOVE_LEAST_M = 0.4;
/** Closer to parallel than this (the sine of the angle), the other road runs along this one. */
const CROSSES = 0.5;
const CELL = 40;
const grid = new Map();
const roads = [...ways.values()];
for (const s of streetLines([{ id: 'all', chunks: [{ ways: roads, nodes: [] }] }], [-1e5, -1e5, 1e5, 1e5])) {
  if (s[6] > 1) continue; // (a bridge is over the crosswalk, not beside it)
  for (let i = Math.floor((Math.min(s[0], s[2]) - 20) / CELL); i <= Math.floor((Math.max(s[0], s[2]) + 20) / CELL); i++)
    for (let j = Math.floor((Math.min(s[1], s[3]) - 20) / CELL); j <= Math.floor((Math.max(s[1], s[3]) + 20) / CELL); j++) {
      const k = `${i},${j}`;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(s);
    }
}
const wayAt = new Map();
for (const w of roads) for (const id of w.nodes) if (nodes.has(id) && !wayAt.has(id)) wayAt.set(id, w);
const shift = new Map();
for (const n of [...nodes.values()].sort((a, b) => a.id - b.id)) {
  const own = wayAt.get(n.id);
  if (!own) continue;
  const [rx, rz] = roadAt.get(n.id);
  const len = Math.hypot(rx, rz) || 1;
  const [ux, uz] = [rx / len, rz / len];
  /** How far a point is inside the lanes, and a crosswalk's half depth, of the streets that cross this one. */
  const inside = (x, z) => {
    let most = 0;
    for (const [ax, az, bx, bz, half, id] of grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []) {
      const w = ways.get(id);
      if (id === own.id || (own.tags?.name && w.tags?.name === own.tags.name)) continue;
      const [dx, dz] = [bx - ax, bz - az];
      const l = Math.hypot(dx, dz) || 1;
      if (Math.abs(ux * dz - uz * dx) / l < CROSSES) continue;
      const f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l)));
      most = Math.max(most, half + CLEAR_M - Math.hypot(x - ax - dx * f, z - az - dz * f));
    }
    return most;
  };
  if (inside(n.x, n.z) < MOVE_LEAST_M) continue;
  let best = null;
  for (let m = 0.25; m <= MOVE_MOST_M && !best; m += 0.25) for (const s of [1, -1]) if (!best && inside(n.x + ux * m * s, n.z + uz * m * s) < 0.05) best = m * s;
  if (best !== null) shift.set(n.id, [ux * best, uz * best]);
}

/** Two crosswalks over roads this parallel, this near along the road and this near across it are one row over the halves of one street (districts/stripCrossings.ts ONE_ROW_M). */
const SAME_WAY = 0.8;
const ONE_ROW_M = 3.2;
const HALVES_M = 30;
const list = [...nodes.values()].filter((n) => roadAt.has(n.id) && runs.has(n.id)).sort((a, b) => a.id - b.id);
const seen = new Set();
const moved = (n) => { const by = shift.get(n.id) ?? [0, 0]; return [n.x + by[0], n.z + by[1]]; };
const axisOf = (n) => { const [x, z] = deg[n.id] === undefined ? [-roadAt.get(n.id)[1], roadAt.get(n.id)[0]] : [Math.cos((deg[n.id] * Math.PI) / 180), Math.sin((deg[n.id] * Math.PI) / 180)]; const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
const unit = (n) => { const [x, z] = roadAt.get(n.id); const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
/** Metres along `a`'s road from the line of its row to the point (x, z). */
const on = (a, [px, pz], [x, z]) => { const [ux, uz] = unit(a); const [cx, cz] = axisOf(a); return ((x - px) * cz - (z - pz) * cx) / (ux * cz - uz * cx); };
for (const first of list) {
  if (seen.has(first.id)) continue;
  const row = [first];
  seen.add(first.id);
  for (let i = 0; i < row.length; i++)
    for (const b of list) {
      const a = row[i];
      if (seen.has(b.id) || Math.abs(b.x - a.x) > HALVES_M || Math.abs(b.z - a.z) > HALVES_M) continue;
      const [ua, ub] = [unit(a), unit(b)];
      if (Math.abs(ua[0] * ub[0] + ua[1] * ub[1]) < SAME_WAY || Math.abs(on(a, [a.x, a.z], [b.x, b.z])) >= ONE_ROW_M || Math.hypot(b.x - a.x, b.z - a.z) > HALVES_M) continue;
      seen.add(b.id);
      row.push(b);
    }
  if (row.length < 2) continue;
  // they line up with the one that had to go furthest out, or half way between them when none had to
  const [ux, uz] = unit(first);
  const at = row.map((n) => on(first, [first.x, first.z], moved(n)));
  const out = row.map((n) => { const by = shift.get(n.id); return by ? Math.sign(by[0] * ux + by[1] * uz) : 0; }).filter(Boolean);
  if (new Set(out).size > 1) continue;
  const line = out.length ? (out[0] > 0 ? Math.max(...at) : Math.min(...at)) : (Math.max(...at) + Math.min(...at)) / 2;
  row.forEach((n, i) => {
    const by = shift.get(n.id) ?? [0, 0];
    const more = line - at[i];
    if (Math.abs(more) > 0.25) shift.set(n.id, [by[0] + ux * more, by[1] + uz * more]);
  });
}
const move = Object.fromEntries([...shift].sort((a, b) => a[0] - b[0]).filter(([, by]) => Math.hypot(...by) > 0.25).map(([id, by]) => [id, by.map((v) => Math.round(v * 10))]));
const gone = [...nodes.values()].filter((n) => DIAGONAL.has(n.id) || (!runs.has(n.id) && GONE.some(([x, z, r]) => Math.hypot(n.x - x, n.z - z) < r))).map((n) => n.id).sort((a, b) => a - b);
fs.writeFileSync(FILE, `${JSON.stringify({ about: 'OpenStreetMap data (ODbL): the way each crosswalk runs over its road, whole degrees from east toward south, by the point where it crosses; move: tenths of a metre (x, z) it stands further along its road, clear of the street beside it; gone: marked there and not painted. scripts/crossing-axes.mjs', deg, move, gone })}\n`);
console.log(`${Object.keys(deg).length} run at a slant, ${square} square, ${along} along the road (left square), ${Object.keys(move).length} moved clear of a street, ${gone.length} gone`);
