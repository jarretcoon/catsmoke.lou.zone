// Works out the car parks the map has not drawn: the bare asphalt between the side streets and the ordinary buildings on them, which in the real city is a row or
// two of stalls behind a planted strip. Writes data/street/forecourts.json, forecourts-downtown.json for what downtown's districts lay and forecourts-south.json for the Boulevard past the Beltway, forecourts-airport.json for the town round the airport: [middle x, middle z, which way the rows run (degrees), length, depth, side of the building].
// A lot is a rectangle along one wall, as deep as whole rows and aisles go (forecourts.ts lays them), clear of roads and their walks, buildings, mapped ground of any
// other kind, landmarks and the places the game sets Lou down.   node scripts/forecourts.mjs [--list]
import fs from 'node:fs';
import path from 'node:path';
import { centroid, elongation, isHome, polyArea } from '../src/world/buildingGen.ts';
import { nearestBoulevard } from '../src/world/boulevardLine.ts';
import { pavedLines, streetLines } from '../src/world/roadgen/build.ts';
import { ADDED_LAWNS, ADDED_LOTS } from '../src/districts/addedLots.ts';
import { EAST_BLOCKS, ownedByOthers } from '../src/districts/airportPlan.ts';
import { DOWNTOWN_DIRT } from '../src/districts/downtownDirt.ts';
import { BY_HAND_LATER, DOWNTOWN_BOX, STRIP_EDGE_X, STRIP_EDGE_Z, downtownOwns } from '../src/districts/downtownPlan.ts';
import { onHandGround } from '../src/districts/handGround.ts';
import { ownsGround } from '../src/districts/heroIds.ts';
import { byHand } from '../src/districts/landmarkSolids.ts';
import { DEPTHS, MIN_LENGTH_M } from '../src/districts/forecourts.ts';
import { LOST_BUILT } from '../src/districts/lostGround.ts';
import { ALL_INNS } from '../src/districts/innIds.ts';
import { ALL_MOTELS } from '../src/districts/motelRowIds.ts';
import { DEUCE_STOPS_REAL } from '../src/realMap/deuceStops.ts';
import { REAL_PLACES } from '../src/realMap/places.ts';
import { SOUTH_BOX, inSouth } from '../src/districts/southPlan.ts';
import { oneOwner, stripTiles } from '../src/districts/stripTiles.ts';
import { overTheEdge } from './freeway-land.mjs';

const [X0, X1, Z0, Z1] = [-1750, 4960, DOWNTOWN_BOX.z0, SOUTH_BOX.z1];
/** Grid squares to the metre: one. */
const W = X1 - X0;
const H = Z1 - Z0;
const full = new Uint8Array(W * H);
const at = (x, z) => (x < X0 || x >= X1 || z < Z0 || z >= Z1 ? 1 : full[(Math.floor(z) - Z0) * W + Math.floor(x) - X0]);
const mark = (x, z) => { if (x >= X0 && x < X1 && z >= Z0 && z < Z1) full[(Math.floor(z) - Z0) * W + Math.floor(x) - X0] = 1; };
function line(ax, az, bx, bz, r) {
  const [dx, dz] = [bx - ax, bz - az];
  const l2 = dx * dx + dz * dz || 1;
  for (let z = Math.floor(Math.min(az, bz) - r); z <= Math.max(az, bz) + r; z++) for (let x = Math.floor(Math.min(ax, bx) - r); x <= Math.max(ax, bx) + r; x++) {
    const t = Math.max(0, Math.min(1, ((x + 0.5 - ax) * dx + (z + 0.5 - az) * dz) / l2));
    if (Math.hypot(x + 0.5 - ax - dx * t, z + 0.5 - az - dz * t) <= r) mark(x, z);
  }
}
function ring(o, r) {
  const [z0, z1] = [Math.min(...o.map((p) => p[1])), Math.max(...o.map((p) => p[1]))];
  for (let z = Math.floor(z0); z <= z1; z++) {
    const xs = [];
    for (let i = 0; i < o.length; i++) {
      const [ax, az] = o[i], [bx, bz] = o[(i + 1) % o.length];
      if (az > z + 0.5 !== bz > z + 0.5) xs.push(ax + ((z + 0.5 - az) / (bz - az)) * (bx - ax));
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.floor(xs[i]); x < xs[i + 1]; x++) mark(x, z);
  }
  for (let i = 0; i < o.length; i++) line(...o[i], ...o[(i + 1) % o.length], r);
}

const areas = new Map();
for (const d of ['downtown', 'south', 'strip', 'strat']) for (const f of fs.readdirSync(`data/osm/areas/${d}`)) for (const a of JSON.parse(fs.readFileSync(path.join('data/osm/areas', d, f), 'utf8')).areas ?? []) areas.set(a.id, a);
for (const a of LOST_BUILT) areas.set(a.id, a);
// what the valley has across the border: the university's playing fields reach over it
for (const a of overTheEdge()) if (a.k !== 'yard') areas.set(a.id, a);
const APRON = 4.6; // the slabs round a building, and the way to its doors
// nobody parks by a resort's pool: the terrace round a big one is kept
const BIG_POOL_M2 = 180;
for (const a of areas.values()) if (a.k === 'water' && a.cls === 'swimming_pool') for (const p of a.polys) if (polyArea(p) > BIG_POOL_M2) ring(p.o, 22);
for (const a of [...areas.values(), ...ADDED_LOTS, ...ADDED_LAWNS, ...DOWNTOWN_DIRT]) {
  const r = a.k === 'building' || a.k === 'part' ? (ownsGround(a.id) || BY_HAND_LATER.has(a.id) ? 24 : APRON) : 2.6;
  for (const p of a.polys) ring(p.o, r);
}
// the gardens of the hotels and motels built by hand
for (const m of [...ALL_INNS, ...ALL_MOTELS]) for (const lawn of m.lawns ?? []) ring(lawn, 1);
// the airfield's own concrete, its helicopter pads among it
const field = JSON.parse(fs.readFileSync('data/osm/airport.json', 'utf8'));
for (const o of field.aprons) ring(o, 2.6);
for (const [x, z] of field.helipads) line(x, z, x + 0.1, z, 9);
const read = (d) => fs.readdirSync(`data/osm/chunks/${d}`).filter((f) => /^e.*json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(path.join('data/osm/chunks', d, f), 'utf8')));
const chunks = oneOwner(oneOwner(oneOwner(read('south'), read('strip')), read('strat')), read('downtown'));
const sets = [{ id: 'south', chunks }];
const box = [X0 - 50, Z0 - 50, X1 + 50, Z1 + 50];
for (const [ax, az, bx, bz, half] of pavedLines(sets, box)) line(ax, az, bx, bz, half + 0.7);
for (const [ax, az, bx, bz, half] of streetLines(sets, box)) line(ax, az, bx, bz, half + 4.4); // the walk, and the planted strip behind it
for (const c of chunks) for (const w of c.ways) if (w.k !== 'road') for (let i = 0; i + 1 < w.pts.length; i++) line(...w.pts[i], ...w.pts[i + 1], w.k === 'rail' ? 5 : 1.6);
for (const s of byHand()) line(s.x, s.z, s.x, s.z, 5);
for (const p of REAL_PLACES) for (const [x, z] of [p.lou, p.car]) line(x, z, x, z, 14);
for (const s of DEUCE_STOPS_REAL) line(s.x, s.z, s.x, s.z, 9);

/** Where the ground is laid from the map's areas (strip.district.ts, s1Boulevard.district.ts, downtown.district.ts). */
const d = DOWNTOWN_BOX;
const boxes = [
  ...stripTiles(5700).filter((t) => t.z0 !== -4200).map((t) => [t.x0, t.x1, t.z0, t.z1]), ...Object.values(EAST_BLOCKS).map((b) => [b.x0, b.x1, b.z0, b.z1]),
  [-1700, STRIP_EDGE_X, STRIP_EDGE_Z, -3400], [STRIP_EDGE_X, d.x1, d.z0, d.z1], [d.x0, STRIP_EDGE_X, d.z0, STRIP_EDGE_Z],
  [SOUTH_BOX.x0, SOUTH_BOX.x1, SOUTH_BOX.z0, SOUTH_BOX.z1],
];
/** South of here the Boulevard's own frontage is laid by hand (addedLots.ts, the landmarks); past it the street is one like any other. */
const BY_HAND_Z = -3450;
/** The town round the airport, which airport.district.ts lays: the works and hotels south of the field, the blocks east of the university. */
{
  // (nothing of theirs inside the airport's fence)
  const before = full.slice();
  ring(field.boundary, 2.6);
  for (let c = 0; c < full.length; c++) {
    const [x, z] = [X0 + (c % W), Z0 + Math.floor(c / W)];
    if (full[c] && !before[c] && (x < 440 || ownedByOthers(x, z))) full[c] = 0;
    // (nor past the edge of the hand-built map: what lies there is the valley's)
    if (z < 400 ? x >= DOWNTOWN_BOX.x1 : x >= 1300 && !onHandGround(x, z)) full[c] = 1;
  }
}
const byAirport = (x, z) => x >= 440 && z >= 400 && !ownedByOthers(x, z) && !inSouth(x, z) && onHandGround(x, z) && !downtownOwns(x, z, true);
const laid = (x, z) => boxes.some(([x0, x1, z0, z1]) => x >= x0 && x < x1 && z >= z0 && z < z1) || byAirport(x, z);

const out = [];
/** The biggest lot that fits before a line, its near edge `off` metres from it on the side `turn` says; laid, and the ground under it taken. */
function fit(p, q, turn, off) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const [ux, uz] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
  const [nx, nz] = [uz * turn, -ux * turn]; // away from the line
  const free = [];
  const [from, to] = [-14, len + 14]; // a lot may run on a little past the ends
  for (let s = from; s <= to; s += 1) {
    let d = off;
    while (d < off + 36.9 && !at(p[0] + ux * s + nx * d, p[1] + uz * s + nz * d)) d += 0.75;
    free.push(d - off);
  }
  let best = null;
  for (const depth of DEPTHS) {
    let run = 0;
    for (let i = 0; i <= free.length; i++) {
      if (i < free.length && free[i] >= depth) { run++; continue; }
      const long = Math.floor(Math.min(110, run - 1) / 2.7) * 2.7; // whole stalls
      if (long >= Math.max(MIN_LENGTH_M, depth + 1)) {
        const s = from + i - 1 - long / 2 - (run - 1 - long) / 2;
        if (!best || long * depth > best.long * best.depth) best = { s, long, depth };
      }
      run = 0;
    }
  }
  if (!best) return false;
  const mid = off + best.depth / 2;
  const [x, z] = [p[0] + ux * best.s + nx * mid, p[1] + uz * best.s + nz * mid];
  if ((z > BY_HAND_Z && z < SOUTH_BOX.z0 && nearestBoulevard(x, z).d < 75) || !laid(x, z)) return false;
  // [.., degrees, ..]: the rows run along the line; it is on the side the normal (-sin, cos) of that heading points to
  const deg = (Math.atan2(uz * turn, ux * turn) * 180) / Math.PI;
  const { long } = best;
  out.push([x, z, deg, long, best.depth].map((v) => Math.round(v * 100) / 100));
  const [hx, hz] = [(ux * long) / 2, (uz * long) / 2], [dx, dz] = [(nx * best.depth) / 2, (nz * best.depth) / 2];
  ring([[x - hx - dx, z - hz - dz], [x + hx - dx, z + hz - dz], [x + hx + dx, z + hz + dz], [x - hx + dx, z - hz + dz]], 2.6);
  return true;
}
const buildings = [...areas.values()].filter((a) => a.k === 'building' && !ownsGround(a.id)).sort((p, q) => (p.id < q.id ? -1 : 1));
for (const a of buildings) for (const poly of a.polys) {
  const size = polyArea(poly);
  const c = centroid(poly.o);
  if (size < 220 || isHome(a, size, elongation(poly.o)) || !laid(...c)) continue;
  // the walls long enough to have a row of cars before them
  const o = poly.o;
  const turn = Math.sign(o.reduce((s, p, i) => s + p[0] * o[(i + 1) % o.length][1] - o[(i + 1) % o.length][0] * p[1], 0));
  const walls = o.map((p, i) => ({ p, q: o[(i + 1) % o.length] })).map((w) => ({ ...w, len: Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]) })).filter((w) => w.len >= MIN_LENGTH_M).sort((p, q) => q.len - p.len);
  for (const { p, q } of walls) fit(p, q, turn, APRON + 0.6);
}

// North of the Strat and downtown the blocks are half car parks that touch no big building: those lie along the streets, behind the walk. (Bare land stays bare.)
const flat = (r) => r.reduce((o, v, i) => (i % 2 ? (o[o.length - 1].push(v), o) : [...o, [v]]), []);
for (const l of JSON.parse(fs.readFileSync('data/street/lots.json', 'utf8'))) ring(l.out, 2.6);
for (const f of ['home-land', 'freeway-land']) for (const t of JSON.parse(fs.readFileSync(`data/street/${f}.json`, 'utf8'))) for (const [o] of t.polys) ring(flat(o), 1);
const runs = [];
for (const [ax, az, bx, bz, half, way, high] of streetLines(sets, [d.x0 - 50, d.z0 - 50, d.x1 + 50, BY_HAND_Z + 50])) {
  if (high > 0.5) continue;
  const last = runs.at(-1);
  const on = last && last.way === way && last.half === half && last.q[0] === ax && last.q[1] === az && Math.hypot(bx - last.q[0], bz - last.q[1]) > 0.01;
  const bend = on ? Math.abs(Math.sin(Math.atan2(bz - last.p[1], bx - last.p[0]) - Math.atan2(last.q[1] - last.p[1], last.q[0] - last.p[0]))) * Math.hypot(bx - last.p[0], bz - last.p[1]) : 9;
  if (bend < 0.6) last.q = [bx, bz];
  else runs.push({ p: [ax, az], q: [bx, bz], half, way });
}
const byWalls = out.length;
for (const { p, q, half } of runs.sort((s, r) => Math.hypot(r.q[0] - r.p[0], r.q[1] - r.p[1]) - Math.hypot(s.q[0] - s.p[0], s.q[1] - s.p[1]))) {
  if (Math.hypot(q[0] - p[0], q[1] - p[1]) < MIN_LENGTH_M || (p[1] + q[1]) / 2 > BY_HAND_Z) continue;
  for (const turn of [1, -1]) for (let n = 0; n < 6 && fit(p, q, turn, half + 5); n++);
}
const byStreets = out.length;
// And what is still open in the middle of a block, further from any wall or street than a lot is deep: it is asphalt there too, with the rows run the way the
// nearest street does.
const [S0, S1] = [d.z0, BY_HAND_Z];
const heading = (x, z) => {
  let best = [Infinity, 1, 0];
  for (const { p, q } of runs) {
    const [dx, dz] = [q[0] - p[0], q[1] - p[1]];
    const l2 = dx * dx + dz * dz;
    if (l2 < 900) continue;
    const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / l2));
    const m = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t);
    if (m < best[0]) best = [m, dx / Math.sqrt(l2), dz / Math.sqrt(l2)];
  }
  return best;
};
/** East of the railroad and the freeway, where the last houses' yards are. */
const TOWN_X = 1560;
for (let z = S0 + 6; z < S1; z += 12) for (let x = TOWN_X + 6; x < d.x1; x += 12) {
  if (at(x, z) || !laid(x, z)) continue;
  const [far, ux, uz] = heading(x, z);
  if (far > 160) continue; // (open land, not a block)
  for (const [vx, vz] of [[ux, uz], [-uz, ux]]) for (const turn of [1, -1]) fit([x - vx * 45, z - vz * 45], [x + vx * 45, z + vz * 45], turn, 0);
}
if (process.argv.includes('--list')) for (const l of out) console.log(l.join(' '));
else for (const file of ['forecourts', 'forecourts-downtown', 'forecourts-south', 'forecourts-airport']) {
  fs.writeFileSync(`data/street/${file}.json`, `[\n${out.filter((l) => (inSouth(l[0], l[1]) ? 'forecourts-south' : downtownOwns(l[0], l[1], true) ? 'forecourts-downtown' : byAirport(l[0], l[1]) ? 'forecourts-airport' : 'forecourts') === file).map((l) => JSON.stringify(l)).join(',\n')}\n]\n`);
}
const m2 = out.reduce((s, l) => s + l[3] * l[4], 0);
console.log(`${out.length} lots (${byStreets - byWalls} along the streets, ${out.length - byStreets} in the middle of the blocks), ${(m2 / 4046.86).toFixed(0)} acres, by depth ${DEPTHS.map((d) => `${d}: ${out.filter((l) => l[4] === d).length}`).join(', ')}`);
