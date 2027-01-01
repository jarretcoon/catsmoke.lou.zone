// The open desert and the lawns between the buildings on the hand-built side that no map has: the ground that is left when everything else is laid, and light and sandy, or green, on the
// US Geological Survey's public aerial photographs. Writes data/street/bare-ground.json (src/districts/bareGround.ts). open-ground.mjs found the big pieces; back-lots.mjs lays its lots after these.
// Most of what is left and looks like sand is old concrete or a works yard, so these were told apart by eye.
//
//   node scripts/bare-ground.mjs <score.bin>     the photographs as open-ground.mjs takes them
//   node scripts/bare-ground.mjs --check         whether each still lies where nothing else does
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nearestBoulevard } from '../src/world/boulevardLine.ts';
import { hash32 } from '../src/world/buildingGen.ts';
import { taken } from './back-lots.mjs';
import { NX, STEP, X0, Z0, outlines, simple } from './freeway-land.mjs';
import { asphaltUnder } from './verges.mjs';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'street', 'bare-ground.json');
const DESERT = 132;
/** A point in each: vacant lots, the gravel by the railway, freeway banks, the lawn of a school and the garden round a tower. */
const SEEN = [[1643, -6958], [3281, -4016], [388, -2876], [-1494, 5363], [-666, -2905], [3233, -3914], [3636, -4148], [1114, -4703], [-935, 1783], [-443, 1528], [1653, -2879], [-1056, 644], [-1174, -1435], [1482, 236], [53, 6720], [2197, 1269], [-1019, 3577], [-611, -1427], [1943, -4408]];
/** How far a piece goes under what it ends at. */
const UNDER_M = 2;
/** A shrub at most every so many metres, and so far from the edge, where nobody walks. */
const [PLANT_M, INSIDE_M] = [8, 2.5];
const [NONE, SAND, ASPHALT, GREEN] = [0, 1, 2, 3];

/** What the photographs show there. Between four of their squares the lightness of each counts by how near it is. */
function kinds(g, score) {
  const out = new Uint8Array(g.w * g.h);
  for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
    const [x, z] = [g.x0 + i + 0.5, g.z0 + j + 0.5];
    if (g.d[j * g.w + i] || !asphaltUnder(x, z)) continue;
    // (what is the colour of sand before a resort is its forecourt)
    if (z > -1500 && z < 2400 && nearestBoulevard(x, z).d < 150) continue;
    const [u, v] = [(x - X0) / STEP, (z - Z0) / STEP];
    const [a, b] = [Math.floor(u), Math.floor(v)];
    let [sum, all, green, roof] = [0, 0, 0, 0];
    for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const s = score[(b + q) * NX + a + p];
      const w = Math.abs(1 - p - (u - a)) * Math.abs(1 - q - (v - b));
      if (!s) continue;
      if (s > 1700) roof += w;
      else if (s > 700) green += w;
      else { sum += s * w; all += w; }
    }
    out[j * g.w + i] = green > 0.5 ? GREEN : roof > 0.5 || !all ? NONE : sum / all > DESERT ? SAND : ASPHALT;
  }
  return out;
}

/** The pieces with a point of SEEN in them, sand and lawns. */
function pieces(g, kind) {
  const seen = new Uint8Array(kind.length);
  const out = { [SAND]: [], [GREEN]: [] };
  for (const [x, z] of SEEN) {
    // (the nearest square of either)
    let [s, best] = [-1, 9];
    for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const c = Math.floor(z - g.z0 + j) * g.w + Math.floor(x - g.x0 + i); if (out[kind[c]] && Math.hypot(i, j) < best) [s, best] = [c, Math.hypot(i, j)]; }
    if (s < 0) throw new Error(`neither sand nor grass at ${x},${z}`);
    const k = kind[s];
    if (seen[s]) continue;
    const cells = [s];
    seen[s] = 1;
    for (let m = 0; m < cells.length; m++) for (const n of [cells[m] - 1, cells[m] + 1, cells[m] - g.w, cells[m] + g.w]) if (!seen[n] && kind[n] === k) { seen[n] = 1; cells.push(n); }
    out[k].push(cells);
  }
  return out;
}

const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** One piece as [outline, ...holes] and the spots for its shrubs, in decimetres. */
function shape(g, cells) {
  const R = 4 + UNDER_M;
  let [i0, i1, j0, j1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const c of cells) { const [i, j] = [c % g.w, Math.floor(c / g.w)]; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
  const [nx, nz] = [i1 - i0 + 1 + 2 * R, j1 - j0 + 1 + 2 * R];
  const own = new Uint8Array(nx * nz);
  for (const c of cells) own[(Math.floor(c / g.w) - j0 + R) * nx + (c % g.w) - i0 + R] = 1;
  // how far inside each square is
  const deep = new Float32Array(nx * nz);
  for (let p = 0; p < own.length; p++) if (own[p]) { let d = 1; for (; d < 9; d++) if (![[d, 0], [-d, 0], [0, d], [0, -d], [d * 0.7, d * 0.7], [-d * 0.7, d * 0.7], [d * 0.7, -d * 0.7], [-d * 0.7, -d * 0.7]].every(([a, b]) => own[p + Math.round(a) + Math.round(b) * nx])) break; deep[p] = d; }
  // and a little way under what it ends at, but not out over asphalt
  const full = own.slice();
  for (let j = R; j < nz - R; j++) for (let i = R; i < nx - R; i++) {
    if (!own[j * nx + i]) continue;
    for (let b = -UNDER_M; b <= UNDER_M; b++) for (let a = -UNDER_M; a <= UNDER_M; a++) if (g.d[(j + b - R + j0) * g.w + i + a - R + i0]) full[(j + b) * nx + i + a] = 1;
  }
  const field = new Float32Array(nx * nz).fill(1);
  for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { let n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) n += full[(j + b) * nx + i + a]; field[j * nx + i] = 0.5 - n / 9; }
  const rings = outlines(field, { nx, nz, step: 1, x0: g.x0 + i0 - R + 0.5, z0: g.z0 + j0 - R + 0.5 }).map((r) => simple(r, 0.8)).filter((r) => r.length > 2 && Math.abs(area(r)) > 12);
  rings.sort((p, q) => Math.abs(area(q)) - Math.abs(area(p)));
  const way = Math.sign(area(rings[0]));
  const out = (r) => r.flat().map((v) => Math.round(v * 10));
  const spots = [];
  for (let j = 0; j < nz; j += PLANT_M) for (let i = 0; i < nx; i += PLANT_M) {
    const seed = hash32(`bare@${i0 + i},${j0 + j}`);
    const [a, b] = [i + (seed % PLANT_M), j + ((seed >>> 5) % PLANT_M)];
    if (seed % 7 > 1 && a < nx && b < nz && deep[b * nx + a] > INSIDE_M) spots.push([g.x0 + i0 + a - R + 0.5, g.z0 + j0 + b - R + 0.5]);
  }
  return { rings: [rings[0], ...rings.slice(1).filter((r) => Math.sign(area(r)) !== way)].map(out), spots: out(spots) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const g = taken();
  if (process.argv.includes('--check')) {
    const { sand, lawn } = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    const spots = [...sand, ...lawn].flatMap((p) => Array.from({ length: p.spots.length / 2 }, (_, i) => [p.spots[2 * i] / 10, p.spots[2 * i + 1] / 10]));
    const bad = spots.filter(([x, z]) => g.at(x, z));
    console.log(`${sand.length} pieces of desert, ${lawn.length} lawns; ${spots.length} shrubs, ${bad.length} of them where something is${bad.length ? `: ${bad.slice(0, 6).map((p) => p.map(Math.round).join(',')).join(' ')}` : ''}`);
    process.exit(bad.length ? 1 : 0);
  }
  const raw = fs.readFileSync(process.argv[2]);
  const kind = kinds(g, new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2));
  const found = pieces(g, kind);
  const [sand, lawn] = [found[SAND], found[GREEN]].map((l) => l.map((c) => shape(g, c)));
  const row = (p) => JSON.stringify(p);
  const text = `{"_source":"scripts/bare-ground.mjs: do not edit by hand. Outlines in decimetres, read off USGS aerial photographs (public domain)",\n"sand":[\n${sand.map(row).join(',\n')}\n],\n"lawn":[\n${lawn.map(row).join(',\n')}\n]}\n`;
  fs.writeFileSync(FILE, text);
  const acres = (l) => Math.round(l.reduce((s, p) => s + p.rings.reduce((t, r, i) => t + Math.abs(area(Array.from({ length: r.length / 2 }, (_, k) => [r[2 * k] / 10, r[2 * k + 1] / 10]))) * (i ? -1 : 1), 0), 0) / 4046.86);
  console.log(`${sand.length} pieces of desert, ${acres(sand)} acres; ${lawn.length} lawns, ${acres(lawn)} acres; ${[...sand, ...lawn].reduce((s, p) => s + p.spots.length / 2, 0)} shrubs; ${[...sand, ...lawn].reduce((s, p) => s + p.rings.reduce((t, r) => t + r.length / 2, 0), 0)} corners, ${Math.round(text.length / 1024)} KB`);
}
