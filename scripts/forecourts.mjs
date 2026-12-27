// Works out the car parks the map has not drawn: the bare asphalt between the side streets and the ordinary buildings on them, which in the real city is a row or
// two of stalls behind a planted strip. Writes data/street/forecourts.json: [middle x, middle z, which way the rows run (degrees), length, depth, side of the building].
// A lot is a rectangle along one wall, as deep as whole rows and aisles go (forecourts.ts lays them), clear of roads and their walks, buildings, mapped ground of any
// other kind, landmarks and the places the game sets Lou down.   node scripts/forecourts.mjs [--list]
import fs from 'node:fs';
import path from 'node:path';
import { centroid, elongation, isHome, polyArea } from '../src/world/buildingGen.ts';
import { nearestBoulevard } from '../src/world/boulevardLine.ts';
import { pavedLines, streetLines } from '../src/world/roadgen/build.ts';
import { ADDED_LAWNS, ADDED_LOTS } from '../src/districts/addedLots.ts';
import { EAST_BLOCKS } from '../src/districts/airportPlan.ts';
import { HERO_IDS } from '../src/districts/heroIds.ts';
import { LANDMARK_SOLIDS } from '../src/districts/landmarkSolids.ts';
import { DEPTHS, MIN_LENGTH_M } from '../src/districts/forecourts.ts';
import { DEUCE_STOPS_REAL } from '../src/realMap/deuceStops.ts';
import { REAL_PLACES } from '../src/realMap/places.ts';
import { oneOwner, stripTiles } from '../src/districts/stripTiles.ts';

const [X0, X1, Z0, Z1] = [-1750, 2700, -4500, 5700];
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
for (const d of ['south', 'strip', 'strat']) for (const f of fs.readdirSync(`data/osm/areas/${d}`)) for (const a of JSON.parse(fs.readFileSync(path.join('data/osm/areas', d, f), 'utf8')).areas ?? []) areas.set(a.id, a);
const APRON = 4.6; // the slabs round a building, and the way to its doors
for (const a of [...areas.values(), ...ADDED_LOTS, ...ADDED_LAWNS]) {
  const r = a.k === 'building' || a.k === 'part' ? (HERO_IDS.has(a.id) ? 24 : APRON) : 2.6;
  for (const p of a.polys) ring(p.o, r);
}
const read = (d) => fs.readdirSync(`data/osm/chunks/${d}`).filter((f) => /^e.*json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(path.join('data/osm/chunks', d, f), 'utf8')));
const chunks = oneOwner(oneOwner(read('south'), read('strip')), read('strat'));
const sets = [{ id: 'south', chunks }];
const box = [X0 - 50, Z0 - 50, X1 + 50, Z1 + 50];
for (const [ax, az, bx, bz, half] of pavedLines(sets, box)) line(ax, az, bx, bz, half + 0.7);
for (const [ax, az, bx, bz, half] of streetLines(sets, box)) line(ax, az, bx, bz, half + 4.4); // the walk, and the planted strip behind it
for (const c of chunks) for (const w of c.ways) if (w.k !== 'road') for (let i = 0; i + 1 < w.pts.length; i++) line(...w.pts[i], ...w.pts[i + 1], w.k === 'rail' ? 5 : 1.6);
for (let i = 0; i < LANDMARK_SOLIDS.length; i += 2) line(LANDMARK_SOLIDS[i], LANDMARK_SOLIDS[i + 1], LANDMARK_SOLIDS[i], LANDMARK_SOLIDS[i + 1], 5);
for (const p of REAL_PLACES) for (const [x, z] of [p.lou, p.car]) line(x, z, x, z, 14);
for (const s of DEUCE_STOPS_REAL) line(s.x, s.z, s.x, s.z, 9);

/** Where the ground is laid from the map's areas (strip.district.ts, s1Boulevard.district.ts). */
const boxes = [...stripTiles(5700).map((t) => [t.x0, t.x1, t.z0, t.z1]), ...Object.values(EAST_BLOCKS).map((b) => [b.x0, b.x1, b.z0, b.z1])];
const laid = (x, z) => boxes.some(([x0, x1, z0, z1]) => x >= x0 && x < x1 && z >= z0 && z < z1);

const out = [];
const buildings = [...areas.values()].filter((a) => a.k === 'building' && !HERO_IDS.has(a.id)).sort((p, q) => (p.id < q.id ? -1 : 1));
for (const a of buildings) for (const poly of a.polys) {
  const size = polyArea(poly);
  const c = centroid(poly.o);
  if (size < 220 || isHome(a, size, elongation(poly.o)) || !laid(...c)) continue;
  // the walls long enough to have a row of cars before them
  const o = poly.o;
  const turn = Math.sign(o.reduce((s, p, i) => s + p[0] * o[(i + 1) % o.length][1] - o[(i + 1) % o.length][0] * p[1], 0));
  const walls = o.map((p, i) => ({ p, q: o[(i + 1) % o.length] })).map((w) => ({ ...w, len: Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]) })).filter((w) => w.len >= MIN_LENGTH_M).sort((p, q) => q.len - p.len);
  for (const { p, q, len } of walls) {
    const [ux, uz] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const [nx, nz] = [uz * turn, -ux * turn]; // out of the building
    const free = [];
    const [from, to] = [-14, len + 14]; // a lot may run on a little past the wall's ends
    for (let s = from; s <= to; s += 1) {
      let d = APRON + 0.6;
      while (d < APRON + 37.5 && !at(p[0] + ux * s + nx * d, p[1] + uz * s + nz * d)) d += 0.75;
      free.push(d - APRON - 0.6);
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
    if (!best) continue;
    const mid = APRON + 0.6 + best.depth / 2;
    const [x, z] = [p[0] + ux * best.s + nx * mid, p[1] + uz * best.s + nz * mid];
    if (nearestBoulevard(x, z).d < 75 || !laid(x, z)) continue;
    // [.., degrees, ..]: the rows run along the wall; the building is on the side the normal (-sin, cos) of that heading points to
    const deg = (Math.atan2(uz * turn, ux * turn) * 180) / Math.PI;
    const { long } = best;
    out.push([x, z, deg, long, best.depth].map((v) => Math.round(v * 100) / 100));
    const [hx, hz] = [(ux * long) / 2, (uz * long) / 2], [dx, dz] = [(nx * best.depth) / 2, (nz * best.depth) / 2];
    ring([[x - hx - dx, z - hz - dz], [x + hx - dx, z + hz - dz], [x + hx + dx, z + hz + dz], [x - hx + dx, z - hz + dz]], 2.6);
  }
}
if (process.argv.includes('--list')) for (const l of out) console.log(l.join(' '));
else fs.writeFileSync('data/street/forecourts.json', `[\n${out.map((l) => JSON.stringify(l)).join(',\n')}\n]\n`);
const m2 = out.reduce((s, l) => s + l[3] * l[4], 0);
console.log(`${out.length} lots, ${(m2 / 4046.86).toFixed(0)} acres, by depth ${DEPTHS.map((d) => `${d}: ${out.filter((l) => l[4] === d).length}`).join(', ')}`);
