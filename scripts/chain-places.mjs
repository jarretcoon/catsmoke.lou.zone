// Finds the buildings of the chains (restaurants, coffee, drugstores, corner stores) on the map, which wall of each looks at its street and which others stand
// free, and room for its sign on a post, and writes them to data/street/chains.json (src/districts/chains.district.ts builds them). Run it again when the map
// changes; checks/unit/chains.test.mjs says when the file is out of date.
//
//   node scripts/chain-places.mjs [--check]
//
// Pure: the same map gives the same file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chainOf } from '../src/districts/chainNames.ts';
import { localChunks, oneOwner } from '../src/districts/stripTiles.ts';
import { LANE_HALF_MAX } from '../src/world/laneBoxes.ts';
import { pathsOf } from '../src/world/roadgen/paths.ts';
import { STREET, cityMap, half, inRing, signSpot, toRing, toSeg } from './gas-stations.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CHAINS = path.join(ROOT, 'data', 'street', 'chains.json');
export const CHAIN_IDS = path.join(ROOT, 'src', 'districts', 'chainIds.ts');
/** The same places by their id alone: what every generic builder has to leave out (heroIds.ts), without the outlines in the first load. */
export const idsText = (list) => `// Written by scripts/chain-places.mjs: the map's ids of the chains' buildings (chains.district.ts builds them).\nexport const CHAIN_IDS: readonly string[] = [\n${list.map((t) => `  '${t.id}',`).join('\n')}\n];\n`;
const r2 = (v) => Math.round(v * 100) / 100 + 0;
/** A building somebody already made by hand, or that is really a roof over pumps, or one shop of a longer row. */
const NOT = new Set(['way/160585820', 'way/1381561598', 'way/160585814', 'way/725949452', 'way/943068966', 'way/364840692', 'way/457939125']);
/** What hangs on a wall (a sill, an awning, a window for cars) keeps this far from the edge of a lane, m. */
const ROOM = 0.8;

const area = (o) => o.reduce((s, p, i) => { const q = o[(i + 1) % o.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
/** The outline with its outside on the right of whoever walks it (hallKit.ts `outward`), without corners that turn nothing. */
export function cleaned(ring) {
  let o = ring.filter((p, i) => Math.hypot(p[0] - ring[(i + 1) % ring.length][0], p[1] - ring[(i + 1) % ring.length][1]) > 0.35);
  for (let on = true; on && o.length > 3; ) {
    const i = o.findIndex((p, k) => { const [a, c] = [o[(k + o.length - 1) % o.length], o[(k + 1) % o.length]]; return toSeg(p[0], p[1], a, c) < 0.12; });
    on = i >= 0;
    if (on) o.splice(i, 1);
  }
  if (area(o) > 0) o = o.reverse();
  return o.map(([x, z]) => [r2(x), r2(z)]);
}

const chunks = (area) => { const dir = path.join(ROOT, 'data', 'osm', 'chunks', area); return fs.readdirSync(dir).filter((f) => /^e.*\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))); };
/** The middles of the lanes the traffic drives on the ground round a place, a point every 0.4 m, each with the room it needs. */
function lanesBy(sets, x, z) {
  const cut = [x - 60, z - 60, x + 60, z + 60];
  const out = [];
  for (const set of sets) {
    const near = localChunks({ id: 'chain', x0: cut[0], x1: cut[2], z0: cut[1], z1: cut[3] }, set);
    if (!near.some((c) => c.ways?.length)) continue;
    for (const l of pathsOf({ sets: [{ id: 'south', chunks: near }], cut, ground: { y: () => 0 } }).lanes) {
      if ((l.y ?? 0) > 2) continue;
      for (let i = 0; i + 3 < l.points.length; i += 2) {
        const [ax, az, bx, bz] = l.points.slice(i, i + 4);
        const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4));
        for (let k = 0; k <= n; k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, Math.min(l.width / 2, LANE_HALF_MAX) + ROOM]);
      }
    }
  }
  return out;
}
/** The outline without what stands in a lane or tight beside it: the map draws the lane of a drive-through against the wall. */
export function setBack(ring, lanes) {
  let o = ring;
  for (let turn = 0; turn < 40; turn++) {
    let worst = null;
    for (const [x, z, need] of lanes) {
      let at = null;
      o.forEach((a, i) => {
        const c = o[(i + 1) % o.length];
        const [dx, dz] = [c[0] - a[0], c[1] - a[1]];
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
        const p = [a[0] + dx * t, a[1] + dz * t];
        const d = Math.hypot(p[0] - x, p[1] - z);
        if (!at || d < at.d) at = { d, p, wall: Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / Math.hypot(dx, dz) - d < 1e-6 ? [dx, dz] : null };
      });
      if (inRing(x, z, o)) return null; // (it drives through: no building one can stand before)
      if (at.d < need - 0.02 && (!worst || need - at.d > worst.need - worst.d)) worst = { ...at, x, z, need };
    }
    if (!worst) return o;
    // everything nearer than that along the way from the lane to the wall goes
    const [nx, nz] = [(worst.p[0] - worst.x) / worst.d, (worst.p[1] - worst.z) / worst.d];
    const off = (q) => (q[0] - worst.x) * nx + (q[1] - worst.z) * nz - worst.need;
    const cut = [];
    o.forEach((a, i) => {
      const c = o[(i + 1) % o.length];
      const [p, q] = [off(a), off(c)];
      if (p >= 0) cut.push(a);
      if (p >= 0 !== q >= 0) { const t = p / (p - q); cut.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]); }
    });
    o = cleaned(cut);
  }
  return o;
}

export function chainPlaces() {
  const sets = [oneOwner(oneOwner(chunks('south'), chunks('strip')), chunks('strat')), chunks('downtown')];
  const { areas, ways } = cityMap();
  const out = [];
  for (const a of [...areas.values()].sort((p, q) => (p.id < q.id ? -1 : 1))) {
    if (a.cls === 'roof' || NOT.has(a.id)) continue;
    const m2 = Math.abs(area(a.polys[0].o));
    const key = chainOf(a.tags.brand ?? a.tags.name ?? '', m2);
    if (!key || m2 < 40) continue;
    const drawn = cleaned(a.polys[0].o);
    const ring = setBack(drawn, lanesBy(sets, ...[0, 1].map((k) => (Math.min(...drawn.map((p) => p[k])) + Math.max(...drawn.map((p) => p[k]))) / 2)));
    if (!ring) continue;
    const [x, z] = [(Math.min(...ring.map((p) => p[0])) + Math.max(...ring.map((p) => p[0]))) / 2, (Math.min(...ring.map((p) => p[1])) + Math.max(...ring.map((p) => p[1]))) / 2];
    const near = [...areas.values()].filter((q) => q.id !== a.id && q.cls !== 'roof' && q.polys.some((p) => Math.hypot(p.o[0][0] - x, p.o[0][1] - z) < 120));
    const roads = [...ways.values()].filter((w) => STREET.has(w.cls) && w.pts.some((p, i) => i && toSeg(x, z, w.pts[i - 1], p) < 110));
    const walls = ring.map((p, i) => {
      const q = ring[(i + 1) % ring.length];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const [ux, uz] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
      const [mx, mz, nx, nz] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -uz, ux];
      // free: nothing built right before it
      const free = [0.2, 0.5, 0.8].every((t) => near.every((b) => b.polys.every((r) => toRing(p[0] + (q[0] - p[0]) * t + nx * 1.6, p[1] + (q[1] - p[1]) * t + nz * 1.6, r.o) > 1)));
      let street = 99;
      for (const w of roads) for (let k = 1; k < w.pts.length; k++) {
        const [s, e] = [w.pts[k - 1], w.pts[k]];
        const [dx, dz] = [e[0] - s[0], e[1] - s[1]];
        const t = Math.max(0, Math.min(1, ((mx - s[0]) * dx + (mz - s[1]) * dz) / (dx * dx + dz * dz || 1)));
        const [vx, vz] = [s[0] + dx * t - mx, s[1] + dz * t - mz];
        const d = Math.hypot(vx, vz);
        if ((vx * nx + vz * nz) / (d || 1) > 0.6) street = Math.min(street, d - half(w));
      }
      return { i, len, free, street };
    });
    const front = walls.filter((w) => w.free && w.len > 3.4).sort((p, q) => p.street - Math.min(p.len, 18) * 1.2 - (q.street - Math.min(q.len, 18) * 1.2))[0];
    if (!front) continue;
    out.push({ id: a.id, chain: key, x: r2(x), z: r2(z), ring, front: front.i, free: walls.filter((w) => w.free && w.len > 3.4 && w.i !== front.i).map((w) => w.i), sign: signSpot({ id: a.id, x, z, o: ring }, areas, ways) });
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const list = chainPlaces();
  const text = `[\n${list.map((t) => JSON.stringify(t)).join(',\n')}\n]\n`;
  const files = [[CHAINS, text], [CHAIN_IDS, idsText(list)]];
  if (process.argv.includes('--check')) { for (const [f, t] of files) if (fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') !== t) { console.error(`${path.basename(f)} is out of date`); process.exit(1); } }
  else for (const [f, t] of files) fs.writeFileSync(f, t);
  console.log(`${list.length} places of ${new Set(list.map((s) => s.chain)).size} chains, ${list.filter((s) => s.sign).length} with room for a sign`);
}
