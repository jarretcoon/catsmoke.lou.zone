// Works out the planted ground of the places named below, and round every apartment house on the map, every house of the university and the Hughes Center's offices (what is left between their drives, walks, buildings, pools,
// courts and car parks), with its trees, and writes it to data/street/grounds.json; planted.ts hands it to the ground's districts. The map draws nothing there, so it
// was bare gravel.
//   node scripts/grounds.mjs [--check]        after scripts/forecourts.mjs, before scripts/real-map-draw.mjs
// Each site is an outline; a grid over it holds how far each point is from the nearest thing in the way, and the lawn's edge is where that is nought, so its
// corners come out round, as a mower leaves them. Pure: the same map gives the same file.
import fs from 'node:fs';
import path from 'node:path';
import { ADDED_LOTS } from '../src/districts/addedLots.ts';
import { LOST_GROUND } from '../src/districts/lostGround.ts';
import { forecourtArea } from '../src/districts/forecourts.ts';
import { HERO_IDS } from '../src/districts/heroIds.ts';
import { DOWNTOWN_BOX } from '../src/districts/downtownPlan.ts';
import { oneOwner } from '../src/districts/stripTiles.ts';
import { ARTS, LIED } from '../src/districts/unlvPlan.ts';
import { pavedLines, streetLines } from '../src/world/roadgen/build.ts';

const FILE = 'data/street/grounds.json';
const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** [name, outline] */
export const SITES = [
  ['turnberry-place', [[1392, -2631], [1589, -2631], [1595, -2570], [1595, -2520], [1606, -2440], [1606, -2384], [1392, -2384]]],
  ['turnberry-towers', [[1664, -2938], [1742, -2934], [1744, -2921], [1788, -2921], [1790, -2936], [1848, -2938], [1868, -2920], [1866, -2872], [1864, -2826], [1664, -2822]]],
  ['park-towers', [[1133, -168], [1180, -196], [1262, -212], [1298, -186], [1262, -130], [1240, -95], [1226, -62], [1133, -62]]],
  ['wynn-pools', [[612, -1098], [670, -1083], [722, -1106], [738, -1172], [764, -1190], [762, -1240], [712, -1268], [655, -1262], [640, -1205], [604, -1166]]],
];
/** Courts a landmark paves itself: no lawn and no tree on them. */
const COURTS = [LIED.court, ARTS.plaza];
/** The office park between Paradise Road and Koval Lane, [x0, z0, x1, z1]. */
const HUGHES = [1240, -560, 1560, 40];
/** Round an apartment house the lawn reaches this far, metres, and houses nearer to each other than this are one place. */
const ROUND = 15;
const PLACE = 34;
/** A tree to so many square metres of lawn, and how far it keeps from the lawn's edge. */
const PER_TREE = 210;
const TREE_EDGE = 1.9;
const STEP = 1;
/** What keeps the lawn off, metres: a kerb, a walk, a pool with its deck and border, a pond, a court's fence, a lot's planted strip; round a building its slabs (stripGround.ts). */
const KEEP = { road: 0.5, walk: 0.3, pool: 8.6, pond: 0.9, pitch: 1.2, parking: 2.4, other: 0.6 };
const keep = (a, o) => (a.k === 'building' || a.k === 'part' ? (Math.abs(area(o)) > 3000 ? 8 : 4.5) : a.k === 'water' ? (a.cls === 'swimming_pool' ? KEEP.pool : KEEP.pond) : KEEP[a.k] ?? KEEP.other);
/** Patches smaller than this are left as they are, square metres. */
const LEAST = 14;
const REACH = 6;

const read = (kind, d) => fs.readdirSync(`data/osm/${kind}/${d}`).filter((f) => /^e.*json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(path.join('data/osm', kind, d, f), 'utf8')));
const areas = new Map();
for (const d of ['downtown', 'south', 'strip', 'strat']) for (const c of read('areas', d)) for (const a of c.areas ?? []) areas.set(a.id, a);
const chunks = oneOwner(oneOwner(oneOwner(read('chunks', 'south'), read('chunks', 'strip')), read('chunks', 'strat')), read('chunks', 'downtown'));
const lots = ['forecourts', 'forecourts-downtown', 'forecourts-south', 'forecourts-airport'].flatMap((n) => JSON.parse(fs.readFileSync(`data/street/${n}.json`, 'utf8'))).map(forecourtArea);
const inRing = (x, z, r) => { let hit = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit; };
const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

function lawnsOf([, site, houses]) {
  const xs = site.map((p) => p[0]), zs = site.map((p) => p[1]);
  const [x0, z0] = [Math.min(...xs) - 2, Math.min(...zs) - 2];
  const [nx, nz] = [Math.ceil((Math.max(...xs) + 2 - x0) / STEP) + 1, Math.ceil((Math.max(...zs) + 2 - z0) / STEP) + 1];
  const f = new Float32Array(nx * nz).fill(REACH);
  const line = (ax, az, bx, bz, r) => {
    const [dx, dz] = [bx - ax, bz - az], l2 = dx * dx + dz * dz || 1, w = r + REACH;
    for (let j = Math.max(0, Math.ceil((Math.min(az, bz) - w - z0) / STEP)); j <= Math.min(nz - 1, (Math.max(az, bz) + w - z0) / STEP); j++) for (let i = Math.max(0, Math.ceil((Math.min(ax, bx) - w - x0) / STEP)); i <= Math.min(nx - 1, (Math.max(ax, bx) + w - x0) / STEP); i++) {
      const [x, z] = [x0 + i * STEP, z0 + j * STEP];
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t) - r;
      if (d < f[j * nx + i]) f[j * nx + i] = d;
    }
  };
  const shape = (o, r) => {
    for (let i = 0; i < o.length; i++) line(...o[i], ...o[(i + 1) % o.length], r);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (inRing(x0 + i * STEP, z0 + j * STEP, o)) f[j * nx + i] = Math.min(f[j * nx + i], -REACH);
  };
  // outside the site is no lawn, nor far from an apartment house
  if (houses) {
    const land = f.slice().fill(-REACH);
    for (const o of houses) for (let k = 0; k < o.length; k++) {
      const [[ax, az], [bx, bz]] = [o[k], o[(k + 1) % o.length]]; const [dx, dz] = [bx - ax, bz - az], l2 = dx * dx + dz * dz || 1;
      for (let j = Math.max(0, Math.ceil((Math.min(az, bz) - ROUND - z0) / STEP)); j <= Math.min(nz - 1, (Math.max(az, bz) + ROUND - z0) / STEP); j++) for (let i = Math.max(0, Math.ceil((Math.min(ax, bx) - ROUND - x0) / STEP)); i <= Math.min(nx - 1, (Math.max(ax, bx) + ROUND - x0) / STEP); i++) {
        const [x, z] = [x0 + i * STEP, z0 + j * STEP];
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        const d = ROUND - Math.hypot(x - ax - dx * t, z - az - dz * t);
        if (d > land[j * nx + i]) land[j * nx + i] = d;
      }
    }
    for (let i = 0; i < f.length; i++) f[i] = Math.min(f[i], land[i]);
  } else for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const [x, z] = [x0 + i * STEP, z0 + j * STEP];
    let d = Infinity;
    for (let k = 0; k < site.length; k++) { const [a, b] = [site[k], site[(k + 1) % site.length]]; const [dx, dz] = [b[0] - a[0], b[1] - a[1]]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); }
    f[j * nx + i] = Math.min(f[j * nx + i], inRing(x, z, site) ? d : -d);
  }
  const reach = [x0 - 60, z0 - 60, x0 + nx * STEP + 60, z0 + nz * STEP + 60];
  const near = (o) => o.some(([x, z]) => x > reach[0] && x < reach[2] && z > reach[1] && z < reach[3]);
  for (const a of [...areas.values(), ...ADDED_LOTS, ...LOST_GROUND, ...lots]) for (const p of a.polys) if (near(p.o)) shape(p.o, keep(a, p.o));
  for (const o of COURTS) if (near(o)) shape(o, 0.4);
  const sets = [{ id: 'south', chunks }];
  for (const [ax, az, bx, bz, half] of pavedLines(sets, reach)) line(ax, az, bx, bz, half + KEEP.road);
  for (const [ax, az, bx, bz, half] of streetLines(sets, reach)) line(ax, az, bx, bz, half + 3.2);
  for (const c of chunks) for (const w of c.ways) if (w.k !== 'road' && near(w.pts)) for (let i = 0; i + 1 < w.pts.length; i++) line(...w.pts[i], ...w.pts[i + 1], 1.2 + KEEP.walk);
  // trees where the lawn is wide enough, the first fit of a jumbled walk over the grid
  const trees = [];
  let room = 0;
  for (const v of f) if (v > 0) room += STEP * STEP;
  const gap = Math.sqrt(PER_TREE) * 0.62;
  for (let n = 0, k = 7919 % f.length; n < f.length && trees.length < room / PER_TREE; n++, k = (k + 104729) % f.length) {
    if (f[k] < TREE_EDGE) continue;
    const [x, z] = [x0 + (k % nx) * STEP, z0 + Math.floor(k / nx) * STEP];
    if (!trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < gap)) trees.push([x, z]);
  }
  return [outlines(f, nx, nz).map((r) => r.map(([i, j]) => [x0 + i * STEP, z0 + j * STEP])), trees];
}

/** The apartment houses, the university's houses and the Hughes Center's offices, each gathered into places. */
const isFlats = (a) => /^(apartments|residential|dormitory)$/.test(a.tags?.building ?? '') && !HERO_IDS.has(a.id);
const isCampus = (a) => a.tags?.building === 'university';
const isOffice = (a) => /^(yes|office|commercial)$/.test(a.tags?.building ?? '') && !/garage|parking/i.test(JSON.stringify(a.tags)) && a.polys[0].o.every(([x, z]) => x > HUGHES[0] && z > HUGHES[1] && x < HUGHES[2] && z < HUGHES[3]);
function places(name, mine) {
  const list = [...areas.values()].filter((a) => a.k === 'building' && mine(a) && Math.abs(area(a.polys[0].o)) > 260).map((a) => {
    const o = a.polys[0].o, xs = o.map((p) => p[0]), zs = o.map((p) => p[1]);
    return { o, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), id: a.id };
  }).filter((h) => h.x0 > -1700 && h.x1 < DOWNTOWN_BOX.x1 - 60 && h.z0 > DOWNTOWN_BOX.z0 + 60).sort((a, b) => (a.id < b.id ? -1 : 1));
  const left = new Set(list), out = [];
  for (const h of list) {
    if (!left.delete(h)) continue;
    const g = [h];
    for (let i = 0; i < g.length; i++) for (const q of [...left]) if (Math.hypot(Math.max(q.x0 - g[i].x1, g[i].x0 - q.x1, 0), Math.max(q.z0 - g[i].z1, g[i].z0 - q.z1, 0)) < PLACE) { left.delete(q); g.push(q); }
    const [x0, x1, z0, z1] = [Math.min(...g.map((q) => q.x0)), Math.max(...g.map((q) => q.x1)), Math.min(...g.map((q) => q.z0)), Math.max(...g.map((q) => q.z1))];
    out.push([`${name}-${h.id.replace(/\D/g, '')}`, box(x0 - ROUND, z0 - ROUND, x1 + ROUND, z1 + ROUND), g.map((q) => q.o)]);
  }
  return out;
}

/** The lines where the field crosses nought, joined up (marching squares; a saddle is taken as two corners cut off). */
function outlines(f, nx, nz) {
  const at = (i, j) => f[j * nx + i];
  const next = new Map();
  const cross = (i0, j0, i1, j1) => { const [a, b] = [at(i0, j0), at(i1, j1)]; const t = Math.min(0.999, Math.max(0.001, a / (a - b))); return [i0 + (i1 - i0) * t, j0 + (j1 - j0) * t]; };
  const key = (i, j, side) => (side === 0 ? `h${i},${j}` : side === 1 ? `v${i + 1},${j}` : side === 2 ? `h${i},${j + 1}` : `v${i},${j}`);
  const spot = new Map();
  for (let j = 0; j + 1 < nz; j++) for (let i = 0; i + 1 < nx; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    const on = c.map(([x, z]) => at(x, z) > 0);
    // walk round the cell: where it leaves the lawn a line starts, and it ends where the cell comes back into it
    for (let s = 0; s < 4; s++) if (on[s] && !on[(s + 1) % 4]) {
      let e = (s + 1) % 4;
      while (!(!on[e] && on[(e + 1) % 4])) e = (e + 1) % 4;
      const [a, b] = [key(i, j, s), key(i, j, e)];
      spot.set(a, cross(...c[s], ...c[(s + 1) % 4])); spot.set(b, cross(...c[e], ...c[(e + 1) % 4]));
      next.set(b, a);
    }
  }
  const rings = [];
  while (next.size) { const start = next.keys().next().value; const r = []; for (let k = start; next.has(k); ) { r.push(spot.get(k)); const n = next.get(k); next.delete(k); k = n; } rings.push(r); }
  return rings;
}
/** Fewer corners: none left out that lies more than `off` from the line without it. */
function simple(ring, off) {
  const keep = (a, b) => { let [far, at] = [off, -1]; const [p, q] = [ring[a], ring[b % ring.length]]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; for (let i = a + 1; i < b; i++) { const d = Math.abs((q[0] - p[0]) * (ring[i][1] - p[1]) - (q[1] - p[1]) * (ring[i][0] - p[0])) / l; if (d > far) [far, at] = [d, i]; } return at < 0 ? [ring[a]] : [...keep(a, at), ...keep(at, b)]; };
  let far = 0; ring.forEach((p, i) => { if (Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]) > Math.hypot(ring[far][0] - ring[0][0], ring[far][1] - ring[0][1])) far = i; });
  return far ? [...keep(0, far), ...keep(far, ring.length)] : ring;
}

const out = [];
const trees = [];
for (const s of [...SITES, ...places('flats', isFlats), ...places('campus', isCampus), ...places('office', isOffice)]) {
  const [lines, grown] = lawnsOf(s);
  const rings = lines.map((r) => simple(r, s[2] ? 0.3 : 0.16)).filter((r) => r.length > 2 && Math.abs(area(r)) > LEAST);
  if (!rings.length) continue;
  const sign = Math.sign(area(rings.reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a), rings[0])));
  const round = (r) => r.map((p) => p.map((v) => Math.round(v * 10) / 10));
  const outer = rings.filter((r) => Math.sign(area(r)) === sign), holes = rings.filter((r) => Math.sign(area(r)) !== sign);
  outer.sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1]).forEach((r, i) => out.push([`${s[0]}-${i}`, round(r), holes.filter((h) => inRing(...h[0], r)).map(round)]));
  trees.push(...grown.filter(([x, z]) => outer.some((r) => inRing(x, z, r))));
}
const text = `{ "lawns": [\n${out.map((r) => JSON.stringify(r)).join(',\n')}\n], "trees": ${JSON.stringify(trees)} }\n`;
if (process.argv.includes('--check')) { const same = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n') === text; console.log(same ? 'the grounds are up to date' : 'the grounds are out of date: node scripts/grounds.mjs'); process.exit(same ? 0 : 1); }
fs.writeFileSync(FILE, text);
console.log(`${out.length} lawns, ${Math.round(out.reduce((s, [, r, h]) => s + Math.abs(area(r)) - h.reduce((q, x) => q + Math.abs(area(x)), 0), 0))} square metres, ${out.reduce((s, [, r, h]) => s + r.length + h.reduce((q, x) => q + x.length, 0), 0)} corners, ${trees.length} trees`);
