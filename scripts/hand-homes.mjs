// The mapped houses of the blocks round the Strip, the airport and downtown, as the valley's houses are kept: where they stand, as big as they are, turned to their own street, with the
// lot each has between the walk, its neighbours and the alley. Writes data/street/hand-homes.json (src/districts/handHomes.ts).   node scripts/hand-homes.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HERO_IDS } from '../src/districts/heroIds.ts';
import { onHandGround } from '../src/districts/handGround.ts';
import { centroid, elongation, inRing, isHome, polyArea } from '../src/world/buildingGen.ts';
import { pavedLines, streetLines } from '../src/world/roadgen/build.ts';
import { SIDEWALK_M } from '../src/world/roadgen/consts.ts';
import { AREA, AREAS, CHUNKS } from './edge-map.mjs';
import { homeOf, lotOf, nearThings } from './home-lots.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const HAND_HOMES = path.join(ROOT, 'data', 'street', 'hand-homes.json');
/** What a house can front on, and how much further off such a street may be than a side street and still be the one. */
const FRONTS = { residential: 1, living_street: 1, unclassified: 1.25, tertiary: 1.6, secondary: 2, primary: 2.4 };
/** What the map does not say of a house here: one storey, as the ranch houses of the fifties and sixties have, all but one in this many. */
const TWO_IN = 14;
/** A house stands among houses: this many others within NEAR_M. One small building alone between shops is no home. */
const [OTHERS, NEAR_M] = [4, 90];
const TAGGED = new Set(['house', 'detached', 'semidetached_house', 'bungalow']);
const crosses = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
const overlap = (p, q) => inRing(centroid(p), q) || inRing(centroid(q), p) || p.some((a, i) => q.some((c, j) => crosses(a, p[(i + 1) % p.length], c, q[(j + 1) % q.length])));
/** An outline's number: the map's own, or under nought for the houses of lost-homes.json (handHomes.ts reads it back). */
const numberOf = (id) => (id.startsWith('way/') ? Number(id.slice(4)) : id.startsWith('lost/home-') ? -1 - Number(id.slice(10)) : 0);
const levelsOf = (t) => { const v = Number.parseFloat(t['building:levels'] ?? ''); if (v > 0) return Math.min(9, Math.round(v)); const h = Number.parseFloat(t.height ?? ''); return h > 0 ? (h > 5.4 ? 2 : 1) : 0; };
/** The box of a house, `m` smaller all round. */
const boxOf = (h, m) => { const [ux, uz] = h.u; const [w, d] = [h.wide / 2 - m, h.deep / 2 - m]; return [[-w, d], [w, d], [w, -d], [-w, -d]].map(([s, f]) => [h.x - uz * s + ux * f, h.z + ux * s + uz * f]); };

/** A lot is measured straight out of each wall, so on a street corner its own corner can lie in the crossing: the yard is drawn in, a foot at a time, until it does not. */
function clear(h, n, nearBy) {
  const streets = nearBy(h.x, h.z).filter((t) => t.kind === 'street').map((t) => t.ring);
  const [ux, uz] = h.u;
  const inStreet = (s, f) => { const p = [h.x - uz * s + ux * f, h.z + ux * s + uz * f]; return streets.some((r) => inRing(p, r)); };
  for (const [side, sign] of [[8, -1], [9, 1]]) {
    const [end, least] = [7, 4];
    const at = () => [sign * (h.wide / 2 + n[side] / 10), -h.deep / 2 - n[end] / 10];
    for (let i = 0; i < 60 && inStreet(...at()); i++) { if (n[side] > 3 && (n[side] >= n[end] / 2 || n[end] <= least)) n[side] = Math.max(3, n[side] - 3); else if (n[end] > least) n[end] = Math.max(least, n[end] - 3); else break; }
  }
  return n;
}

export function handHomes() {
  const kinds = new Map(CHUNKS.flatMap((c) => c.ways).map((w) => [w.id, w.cls]));
  const sets = [{ id: 'south', chunks: CHUNKS }];
  const fronts = new Map();
  for (const l of streetLines(sets, AREA)) {
    const weight = FRONTS[kinds.get(l[5])];
    if (!weight) continue;
    for (let i = Math.floor(Math.min(l[0], l[2]) / 100); i <= Math.floor(Math.max(l[0], l[2]) / 100); i++) for (let j = Math.floor(Math.min(l[1], l[3]) / 100); j <= Math.floor(Math.max(l[1], l[3]) / 100); j++) { const k = `${i} ${j}`; (fronts.get(k) ?? fronts.set(k, []).get(k)).push([...l, weight]); }
  }
  const streetBy = (x, z) => {
    let best = null;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const l of fronts.get(`${Math.floor(x / 100) + i} ${Math.floor(z / 100) + j}`) ?? []) {
      const [dx, dz] = [l[2] - l[0], l[3] - l[1]];
      const t = Math.max(0, Math.min(1, ((x - l[0]) * dx + (z - l[1]) * dz) / (dx * dx + dz * dz || 1)));
      const [px, pz] = [l[0] + dx * t - x, l[1] + dz * t - z];
      const d = Math.hypot(px, pz);
      if (d < 95 && (!best || d * l[7] < best.w)) best = { w: d * l[7], d, u: [px / (d || 1), pz / (d || 1)], cls: kinds.get(l[5]) };
    }
    return best;
  };
  const { file, nearBy } = nearThings();
  const roads = nearThings(); // (without their walks: no house stands in one)
  for (const [ax, az, bx, bz, half] of pavedLines(sets, AREA)) {
    const l = Math.hypot(bx - ax, bz - az);
    if (l < 0.01) continue;
    const ring = (m) => { const [nx, nz] = [(-(bz - az) / l) * m, ((bx - ax) / l) * m]; return [[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]]; };
    file({ kind: 'street', ring: ring(half + SIDEWALK_M) });
    roads.file({ kind: 'street', ring: ring(half) });
  }
  const maybe = [];
  for (const a of AREAS) {
    const [x, z] = centroid(a.polys[0].o);
    if (a.k === 'building' && numberOf(a.id) && a.polys.length === 1 && !HERO_IDS.has(a.id) && onHandGround(x, z) && isHome(a, polyArea(a.polys[0]), elongation(a.polys[0].o))) maybe.push({ a, x, z });
    else if (a.k === 'building' || a.k === 'parking' || a.k === 'water' || a.tags.leisure) for (const p of a.polys) file({ kind: 'building', ring: p.o, roof: a.k === 'building' });
  }
  const by = new Map();
  for (const m of maybe) { const k = `${Math.floor(m.x / NEAR_M)} ${Math.floor(m.z / NEAR_M)}`; (by.get(k) ?? by.set(k, []).get(k)).push(m); }
  const among = (m) => { let n = -1; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of by.get(`${Math.floor(m.x / NEAR_M) + i} ${Math.floor(m.z / NEAR_M) + j}`) ?? []) if (Math.hypot(o.x - m.x, o.z - m.z) < NEAR_M) n++; return n; };
  const why = { alone: 0, street: 0, road: 0, others: 0 };
  const homes = [];
  for (const m of maybe) {
    const ring = m.a.polys[0].o;
    const street = streetBy(m.x, m.z);
    const id = numberOf(m.a.id);
    const h = { ...homeOf(ring, street, levelsOf(m.a.tags) || (Math.abs(id) % TWO_IN ? 1 : 2)), id };
    const box = boxOf(h, 0.5);
    const near = nearBy(h.x, h.z);
    const no = among(m) < OTHERS ? 'alone'
      : !street || (!TAGGED.has(m.a.cls) && !/^(residential|living_street|unclassified)$/.test(street.cls)) ? 'street'
        : roads.nearBy(h.x, h.z).some((t) => overlap(boxOf(h, 0.1), t.ring)) ? 'road'
          : near.some((t) => t.roof && overlap(box, t.ring)) ? 'others' : null;
    if (no) { why[no]++; file({ kind: 'building', ring, roof: true }); } else homes.push(h);
  }
  for (const h of homes) file(h);
  homes.sort((p, q) => p.id - q.id);
  let [id, x, z] = [0, 0, 0];
  const out = { ids: [], houses: [] };
  for (const h of homes) {
    const n = clear(h, lotOf(h, nearBy), nearBy);
    out.ids.push(h.id - id);
    out.houses.push(n[0] - x, n[1] - z, ...n.slice(2));
    [id, x, z] = [h.id, n[0], n[1]];
  }
  return { out, why, maybe: maybe.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { out, why, maybe } = handHomes();
  const text = `${JSON.stringify({ _license: '© OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright', ...out })}\n`;
  if (process.argv.includes('--check')) { if (fs.readFileSync(HAND_HOMES, 'utf8').replace(/\r\n/g, '\n') !== text) { console.error('hand-homes.json is out of date: node scripts/hand-homes.mjs'); process.exit(1); } } else fs.writeFileSync(HAND_HOMES, text);
  console.log(`${out.ids.length} of ${maybe} small buildings are houses on a street; left as they were:`, why, `${(text.length / 1024).toFixed(0)} KB`);
  process.exit(0);
}
