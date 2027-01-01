// What lies on the ground that nobody has mapped on the hand-built side, read off the US Geological Survey's public aerial photographs: car parks where it is asphalt, open desert where
// it is sand. Writes data/street/open-ground.json (src/districts/lostGround.ts, and freeway-land.mjs after it).
//
//   node scripts/open-ground.mjs <score.bin>     the photographs as one number a square of freeway-land.mjs's grid: how light it is and how much more red than blue; 1000 more where
//                                                it is green, 2000 where a white roof is: a building that lostGround.ts should have. Over DESERT is sand, under it asphalt (learnt from 104 pieces told apart by eye).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADDED_LOTS } from '../src/districts/addedLots.ts';
import { forecourtArea } from '../src/districts/forecourts.ts';
import { byHand } from '../src/districts/landmarkSolids.ts';
import { LOST_BUILT } from '../src/districts/lostGround.ts';
import { PLANTED } from '../src/districts/planted.ts';
import { oneOwner } from '../src/districts/stripTiles.ts';
import { nearestBoulevard } from '../src/world/boulevardLine.ts';
import { inRing } from '../src/world/buildingGen.ts';
import { streetLines } from '../src/world/roadgen/build.ts';
import { HOMES, LAND, NX, NZ, PLAINS, STEP, X0, Z0, fill, freeGround, openLand, outlines, overTheEdge, simple } from './freeway-land.mjs';
import { stallBlocks } from './metro-stalls.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = path.join(ROOT, 'data', 'street', 'open-ground.json');
const DESERT = 132;
/** The least piece of desert and of asphalt worth laying, square metres; and round a landmark's own things nothing is laid. */
const LEAST = { sand: 450, lot: 900 };
const HAND_M = 16;
const json = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const at = (c) => [X0 + (c % NX) * STEP, Z0 + Math.floor(c / NX) * STEP];

const raw = fs.readFileSync(process.argv[2]);
const score = new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2);
// (what is free without what it found the last time)
const { size, free } = freeGround(LOST_BUILT);
const laid = new Uint8Array(size);
const ringOf = (o) => Array.from({ length: o.length / 2 }, (_, i) => [o[2 * i], o[2 * i + 1]]);
for (const tiles of [...[LAND, HOMES].map((f) => JSON.parse(fs.readFileSync(f, 'utf8'))), openLand(PLAINS, LOST_BUILT)]) for (const t of tiles) for (const [o] of t.polys) fill(laid, ringOf(o));
for (const l of json('data/street/lots.json')) fill(laid, l.out);
for (const a of PLANTED) for (const p of a.polys) fill(laid, p.o);
const R = Math.ceil(HAND_M / STEP);
for (const s of byHand()) for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const c = (Math.round((s.z - Z0) / STEP) + j) * NX + Math.round((s.x - X0) / STEP) + i; if (c >= 0 && c < size) laid[c] = 1; }

// each square by what most of those round it are; green is a garden nobody parks in
const kind = new Uint8Array(size);
for (let c = 0; c < size; c++) {
  if (!free(c) || laid[c]) continue;
  let [n, sand, green, roof] = [0, 0, 0, 0];
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const v = score[c + j * NX + i]; if (!v) continue; n++; if (v > 1700) roof++; else if (v > 700) green++; else if (v > DESERT) sand++; }
  kind[c] = roof > n * 0.4 ? 4 : green > n * 0.45 ? 3 : sand > (n - green - roof) / 2 ? 1 : 2;
}
function pieces(k) {
  const seen = new Uint8Array(size);
  const out = [];
  for (let s = 0; s < size; s++) {
    if (seen[s] || kind[s] !== k) continue;
    const cells = [s];
    seen[s] = 1;
    for (let i = 0; i < cells.length; i++) for (const n of [cells[i] - 1, cells[i] + 1, cells[i] - NX, cells[i] + NX]) if (n >= 0 && n < size && !seen[n] && kind[n] === k) { seen[n] = 1; cells.push(n); }
    out.push(cells);
  }
  return out;
}

const read = (d) => fs.readdirSync(path.join(ROOT, `data/osm/chunks/${d}`)).filter((f) => /^e.*json$/.test(f)).sort().map((f) => json(`data/osm/chunks/${d}/${f}`));
const chunks = oneOwner(oneOwner(oneOwner(read('south'), read('strip')), read('strat')), read('downtown'));
const streets = streetLines([{ id: 'south', chunks }], [X0, Z0, X0 + NX * STEP, Z0 + NZ * STEP]).filter((l) => Math.hypot(l[2] - l[0], l[3] - l[1]) > 12);
/** The way the nearest street runs. */
const heading = (x, z) => streets.reduce((best, [ax, az, bx, bz]) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  const m = Math.hypot(x - ax - dx * t, z - az - dz * t);
  return m < best[0] ? [m, dx / Math.hypot(dx, dz), dz / Math.hypot(dx, dz)] : best;
}, [Infinity, 1, 0]).slice(1);

const lots = [];
const asphalt = pieces(2).filter((cells) => cells.length * STEP * STEP >= LEAST.lot);
const field = new Float32Array(size).fill(STEP / 2);
for (const cells of asphalt) for (const c of cells) field[c] = -STEP / 2;
const rings = outlines(field).map((r) => simple(r, 1.5)).filter((r) => r.length > 2);
const way = Math.sign(area(rings.reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a))));
const holes = rings.filter((r) => Math.sign(area(r)) !== way);
for (const land of rings.filter((r) => Math.sign(area(r)) === way)) {
  const mid = land.reduce((s, p) => [s[0] + p[0] / land.length, s[1] + p[1] / land.length], [0, 0]);
  for (const b of stallBlocks(land, heading(...mid), holes.filter((r) => inRing(r[0], land)).map((r) => [r, 0]), [], 10)) lots.push(b.flatMap((p) => p.map((v) => Math.round(v * 10) / 10)));
}
// The grid is coarse: a lot whose edge really crosses a wall, water or another lot is drawn in until it does not.
const boxed = (o) => ({ o, x0: Math.min(...o.map((p) => p[0])), x1: Math.max(...o.map((p) => p[0])), z0: Math.min(...o.map((p) => p[1])), z1: Math.max(...o.map((p) => p[1])) });
const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
const meet = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
const over = (p, q) => p.x0 < q.x1 && p.x1 > q.x0 && p.z0 < q.z1 && p.z1 > q.z0 && (inRing(p.o[0], q.o) || inRing(q.o[0], p.o) || p.o.some((a, i) => q.o.some((c, j) => meet(a, p.o[(i + 1) % p.o.length], c, q.o[(j + 1) % q.o.length]))));
const mapped = ['south', 'strip', 'strat', 'downtown'].flatMap((d) => fs.readdirSync(path.join(ROOT, `data/osm/areas/${d}`)).flatMap((f) => json(`data/osm/areas/${d}/${f}`).areas ?? [])).filter((a) => ['building', 'parking', 'water', 'pitch'].includes(a.k));
const fronts = ['forecourts', 'forecourts-downtown', 'forecourts-south', 'forecourts-airport'].flatMap((f) => json(`data/street/${f}.json`)).map(forecourtArea);
const taken = [...mapped, ...overTheEdge().filter((a) => a.k !== 'yard'), ...fronts, ...ADDED_LOTS, ...LOST_BUILT].flatMap((a) => a.polys.map((p) => boxed(p.o)));
const fitted = [];
for (const l of lots) {
  const o = ringOf(l);
  const [u, v] = [[o[1], o[0]], [o[3], o[0]]].map(([p, q]) => { const m = Math.hypot(p[0] - q[0], p[1] - q[1]); return [(p[0] - q[0]) / m, (p[1] - q[1]) / m, m]; });
  for (let off = 0; off <= 4; off += 0.5) {
    if (Math.min(u[2], v[2]) - 2 * off < 16 || Math.max(u[2], v[2]) - 2 * off < 24) break;
    const ring = o.map((p, i) => { const [a, b] = [i === 0 || i === 3 ? off : -off, i < 2 ? off : -off]; return [0, 1].map((k) => Math.round((p[k] + u[k] * a + v[k] * b) * 10) / 10); });
    const box = boxed(ring);
    if (taken.some((t) => over(box, t))) continue;
    taken.push(box);
    fitted.push(ring.flat());
    break;
  }
}
console.log(`${lots.length - fitted.length} car parks did not fit after all`);
lots.splice(0, lots.length, ...fitted);
function area(r) { return r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2; }
const plains = [];
for (const cells of pieces(1)) {
  if (cells.length * STEP * STEP < LEAST.sand) continue;
  // its middlemost square
  const own = new Set(cells);
  const deep = (c) => { for (let r = 1; r < 9; r++) if (![c - r, c + r, c - r * NX, c + r * NX].every((n) => own.has(n))) return r; return 9; };
  const spot = at(cells.reduce((b, c) => (deep(c) > deep(b) ? c : b)));
  // (what is the colour of sand before a resort is its forecourt)
  if (spot[1] > -1500 && spot[1] < 2400 && nearestBoulevard(...spot).d < 150) continue;
  plains.push(spot);
}
fs.writeFileSync(FILE, `{"lots":[\n${lots.map((l) => JSON.stringify(l)).join(',\n')}\n],\n"plains":${JSON.stringify(plains)}}\n`);
if (process.argv.includes('--roofs')) for (const c of pieces(4).filter((q) => q.length * STEP * STEP > 300)) { const [xs, zs] = [0, 1].map((k) => c.map((q) => at(q)[k])); console.log(c.length * STEP * STEP, 'm2', Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)); }
const acres = (k) => Math.round(pieces(k).reduce((s, c) => s + c.length, 0) * STEP * STEP / 4046.86);
console.log(`${lots.length} car parks, ${Math.round(lots.reduce((s, l) => s + Math.abs(area(ringOf(l))), 0) / 4046.86)} acres; ${plains.length} plains; bare: ${acres(1)} acres of sand, ${acres(2)} of asphalt, ${acres(3)} green`);
