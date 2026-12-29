// Finds the gas stations' roofs on the map and room for each one's price sign beside its street, and writes them to data/street/gas-stations.json
// (src/districts/gasStations.district.ts builds them). Run it again when the map changes; checks/unit/gasstations.test.mjs says when the file is out of date.
//
//   node scripts/gas-stations.mjs [--check]
//
// Pure: the same map gives the same file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const GAS = path.join(ROOT, 'data', 'street', 'gas-stations.json');
const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const files = (kind) => ['south', 'strip', 'strat', 'downtown'].flatMap((s) => fs.readdirSync(path.join(ROOT, 'data/osm', kind, s)).filter((f) => /^e.*\.json$/.test(f)).sort().map((f) => path.join(ROOT, 'data/osm', kind, s, f)));
const LANE = 3.66;
const DEFAULT_LANES = { motorway: 3, trunk: 3, primary: 3, secondary: 2, tertiary: 2 };
const r1 = (v) => Math.round(v * 10) / 10 + 0;
export const inRing = (x, z, r) => { let hit = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit; };
export const toSeg = (x, z, [ax, az], [bx, bz]) => { const [dx, dz] = [bx - ax, bz - az]; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
export const toRing = (x, z, r) => (inRing(x, z, r) ? 0 : Math.min(...r.map((p, i) => toSeg(x, z, p, r[(i + 1) % r.length]))));
/** Half of what is paved for cars, metres; a street has its walk beside that. */
export const half = (w) => (w.cls === 'service' ? 3.4 : ((Number(w.tags.lanes) || (DEFAULT_LANES[w.cls] ?? 2)) * LANE) / 2 + 0.5);
export const STREET = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'trunk']);

/** The map's buildings and the streets one can drive on, by id. */
export function cityMap() {
  const areas = new Map();
  for (const f of files('areas')) for (const a of json(f).areas) if (a.k === 'building') areas.set(a.id, a);
  const ways = new Map();
  for (const f of files('chunks')) for (const w of json(f).ways) if (w.k === 'road' && !w.tags.tunnel && !w.tags.bridge) ways.set(`${w.id}@${w.pts[0]}`, w);
  return { areas, ways };
}

/** Where a sign on a post goes for a place at (x, z) with outline `o`: off every pavement and wall, as near the biggest street as its walk lets it. The third number
 * is the way a car comes along that street: the sign's faces look up and down it. */
export function signSpot({ id, x, z, o }, areas, ways) {
  const near = [...areas.values()].filter((q) => q.id !== id && q.polys.some((p) => Math.hypot(p.o[0][0] - x, p.o[0][1] - z) < 160));
  const roads = [...ways.values()].filter((w) => w.pts.some((p, i) => i && toSeg(x, z, w.pts[i - 1], p) < 90));
  let best = null;
  for (let dx = -56; dx <= 56; dx += 1.5) for (let dz = -56; dz <= 56; dz += 1.5) {
    const [px, pz] = [x + dx, z + dz];
    if (toRing(px, pz, o) < 3) continue;
    let [street, way, clear] = [99, null, true];
    for (const w of roads) for (let i = 1; i < w.pts.length && clear; i++) {
      const d = toSeg(px, pz, w.pts[i - 1], w.pts[i]) - half(w);
      if (d < (STREET.has(w.cls) ? 4.4 : 1.9)) clear = false;
      else if (STREET.has(w.cls) && d < street) [street, way] = [d, [w.pts[i][0] - w.pts[i - 1][0], w.pts[i][1] - w.pts[i - 1][1]]];
    }
    if (!clear || !way || street > 12 || near.some((q) => q.polys.some((p) => toRing(px, pz, p.o) < 2.4))) continue;
    const cost = street + toRing(px, pz, o) * 0.35;
    if (!best || cost < best.cost) best = { cost, px, pz, way };
  }
  return best ? [r1(best.px), r1(best.pz), Math.round(Math.atan2(best.way[0], best.way[1]) * 1000) / 1000] : null;
}

/** Roofs over the pumps that the map calls houses. */
const ROOFS = new Set(['way/457939125']);

export function gasStations() {
  const { areas, ways } = cityMap();
  const out = [];
  for (const a of [...areas.values()].sort((p, q) => (p.id < q.id ? -1 : 1))) {
    if ((a.cls !== 'roof' && !ROOFS.has(a.id)) || a.tags.amenity !== 'fuel') continue;
    const o = a.polys[0].o;
    // the roof as a box: its longest wall gives the way it runs
    let [len, ux, uz] = [0, 1, 0];
    o.forEach((p, i) => { for (const q of o.slice(i + 1)) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); const edge = o.every((r) => Math.abs((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / l < 0.4 || (r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0]) > 0) || o.every((r) => (r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0]) < 0.4 * l); if (edge && l > len) [len, ux, uz] = [l, (q[0] - p[0]) / l, (q[1] - p[1]) / l]; } });
    const [us, vs] = [o.map((p) => p[0] * ux + p[1] * uz), o.map((p) => -p[0] * uz + p[1] * ux)];
    const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
    const [u, v] = [(u0 + u1) / 2, (v0 + v1) / 2];
    const [x, z] = [u * ux - v * uz, u * uz + v * ux];
    out.push({ id: a.id, brand: a.tags.brand ?? a.tags.name, x: r1(x), z: r1(z), yaw: Math.round(Math.atan2(-uz, ux) * 1000) / 1000, l: r1(u1 - u0), w: r1(v1 - v0), sign: signSpot({ id: a.id, x, z, o }, areas, ways) });
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const list = gasStations();
  const text = `[\n${list.map((t) => JSON.stringify(t)).join(',\n')}\n]\n`;
  if (process.argv.includes('--check')) { if (fs.readFileSync(GAS, 'utf8').replace(/\r\n/g, '\n') !== text) { console.error('gas-stations.json is out of date'); process.exit(1); } }
  else fs.writeFileSync(GAS, text);
  console.log(`${list.length} stations, ${list.filter((s) => s.sign).length} with room for a sign`);
}
