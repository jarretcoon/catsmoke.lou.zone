// Car parks between the shops, offices and works of the hand-built side where the map has the buildings and says nothing of their ground: the game had bare asphalt there, with nobody
// parked. The valley's finder (metro-stalls.mjs) works them out from what is left free (verges.mjs knows), squared up with the building each belongs to, and the US Geological Survey's
// public aerial photographs tell which of them are asphalt: the rest is desert, lawns and roofs. Writes data/street/back-lots.json, four corners a lot in decimetres;
// src/districts/lostGround.ts lays them.
//   node scripts/back-lots.mjs <score.bin>   (the photographs as numbers: open-ground.mjs)     node scripts/back-lots.mjs --check   that each still lies on free ground
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ownsGround } from '../src/districts/heroIds.ts';
import { byHand } from '../src/districts/landmarkSolids.ts';
import { BARE_GROUND } from '../src/districts/bareGround.ts';
import { PLANTED } from '../src/districts/planted.ts';
import { verges } from '../src/districts/verges.ts';
import { centroid, polyArea } from '../src/world/buildingGen.ts';
import { AREAS, WAYS } from './edge-map.mjs';
import { HOMES, LAND, NX, STEP, X0, Z0, overTheEdge } from './freeway-land.mjs';
import { stallBlocks } from './metro-stalls.mjs';
import { asphaltUnder, covered } from './verges.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BACK_LOTS = path.join(ROOT, 'data', 'street', 'back-lots.json');
/** A building with cars of its own, how far from its walls they stand, how many lots it has at most, and the drive between two. */
const [LEAST_M2, REACH_M, MOST, DRIVE_M] = [260, 34, 8, 6.5];
/** A lot's least sides (a row of cars and the aisle before it), its longest, and the drive between two. */
const SIZES = { step: 1, least: [13, 16], longest: 90, drive: DRIVE_M };
/** Trains, and what a landmark has standing about it, keep this far from a parked car. */
const [RAIL_M, HAND_M] = [8, 5];
/** Over this a square of the photographs is sand or lighter, under it asphalt; so much of a lot has to be. */
const [DESERT, MOSTLY] = [132, 0.6];

/** The way a building's longest wall runs. */
function along(o) {
  let best = [0, 1, 0];
  for (let i = 0; i < o.length; i++) {
    const [a, b] = [o[i], o[(i + 1) % o.length]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d > best[0]) best = [d, (b[0] - a[0]) / d, (b[1] - a[1]) / d];
  }
  return [best[1], best[2]];
}

/** An outline without its holes. */
function fillHoled(g, rings) {
  const zs = rings[0].map((p) => p[1]);
  for (let j = Math.max(0, Math.floor((Math.min(...zs) - g.z0) / g.cell)); j < g.h && g.z0 + j * g.cell < Math.max(...zs); j++) {
    const z = g.z0 + (j + 0.5) * g.cell;
    const xs = rings.flatMap((o) => o.flatMap(([ax, az], i) => { const [bx, bz] = o[(i + 1) % o.length]; return az > z !== bz > z ? [ax + ((z - az) / (bz - az)) * (bx - ax)] : []; })).sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.round((xs[k] - g.x0) / g.cell)); i < g.w && g.x0 + (i + 0.5) * g.cell < xs[k + 1]; i++) g.d[j * g.w + i] = 1;
  }
}

/** Everything a lot has to keep off. */
export function taken() {
  const g = covered();
  for (const v of verges()) for (const p of v.polys) g.ring(p.o, 0.3, 1);
  for (const w of WAYS) if (w.k === 'rail') for (let i = 1; i < w.pts.length; i++) g.line(...w.pts[i - 1], ...w.pts[i], RAIL_M, 1);
  // the sand and stones beside the freeways, round the houses and on open land, each a list of x and z by turns
  for (const f of [LAND, HOMES, path.join(ROOT, 'data', 'street', 'open-land.json')]) for (const t of JSON.parse(fs.readFileSync(f, 'utf8'))) for (const p of t.polys) fillHoled(g, p.map((o) => Array.from({ length: o.length / 2 }, (_, i) => [o[2 * i], o[2 * i + 1]])));
  for (const s of byHand()) g.line(s.x, s.z, s.x + 0.01, s.z, HAND_M, 1);
  // the lawns that grounds.mjs planted, and what the valley builds that reaches over the border
  for (const a of PLANTED) for (const p of a.polys) g.ring(p.o, 1, 1);
  for (const a of overTheEdge()) for (const p of a.polys) g.ring(p.o, a.k === 'building' ? 4.3 : 1, 1);
  return g;
}

/** The same, and the vacant lots and lawns that bare-ground.mjs found. */
function forLots() {
  const g = taken();
  for (const a of BARE_GROUND) for (const p of a.polys) g.ring(p.o, 1, 1);
  return g;
}

/** Points all over a lot, a tenth of its sides apart. */
function* over(lot) {
  const [p, q, , r] = lot;
  for (let a = 0.05; a < 1; a += 0.1) for (let b = 0.05; b < 1; b += 0.1) yield [p[0] + (q[0] - p[0]) * a + (r[0] - p[0]) * b, p[1] + (q[1] - p[1]) * a + (r[1] - p[1]) * b];
}

/** The lot with its rows along its longer side, counted from the edge by the building, and as deep as whole rows and aisles are (forecourts.ts DEPTHS). */
function inRows(lot, house) {
  const side = (i) => Math.hypot(lot[(i + 1) % 4][0] - lot[i][0], lot[(i + 1) % 4][1] - lot[i][1]);
  const first = side(0) >= side(1) ? [0, 2] : [1, 3];
  const far = (i) => Math.hypot((lot[i][0] + lot[(i + 1) % 4][0]) / 2 - house[0], (lot[i][1] + lot[(i + 1) % 4][1]) / 2 - house[1]);
  const i = far(first[0]) <= far(first[1]) ? first[0] : first[1];
  const [p, q, , r] = [0, 1, 2, 3].map((k) => lot[(i + k) % 4]);
  const deep = side((i + 1) % 4);
  const fits = Math.max(Math.floor(deep / 18) * 18, Math.floor((deep - 12.5) / 18) * 18 + 12.5) / deep;
  const by = (a) => [a[0] + (r[0] - p[0]) * fits, a[1] + (r[1] - p[1]) * fits];
  return [p, q, by(q), by(p)];
}

export function backLots(score) {
  const g = forLots();
  const asphalt = (lot) => {
    let [n, k] = [0, 0];
    for (const [x, z] of over(lot)) { const v = score[Math.round((z - Z0) / STEP) * NX + Math.round((x - X0) / STEP)]; if (v) n++; if (v && v <= DESERT) k++; }
    return n > 20 && k > n * MOSTLY;
  };
  const out = [];
  const houses = AREAS.filter((a) => a.k === 'building' && a.cls !== 'roof' && !ownsGround(a.id)).map((a) => ({ a, m2: polyArea(a.polys[0]) })).filter(({ m2 }) => m2 >= LEAST_M2);
  houses.sort((p, q) => q.m2 - p.m2 || (p.a.id < q.a.id ? -1 : 1));
  for (const { a } of houses) {
    const o = a.polys[0].o;
    if (!asphaltUnder(...centroid(o))) continue;
    const u = along(o);
    const into = ([x, z]) => [x * u[0] + z * u[1], z * u[0] - x * u[1]];
    const back = ([s, t]) => [s * u[0] - t * u[1], s * u[1] + t * u[0]];
    const own = o.map(into);
    const [s0, s1, t0, t1] = [Math.min(...own.map((p) => p[0])) - REACH_M, Math.max(...own.map((p) => p[0])) + REACH_M, Math.min(...own.map((p) => p[1])) - REACH_M, Math.max(...own.map((p) => p[1])) + REACH_M];
    const land = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(back);
    for (const lot of stallBlocks(land, u, [], [], MOST, SIZES, (x, z) => asphaltUnder(x, z) && [[-1.3, 0], [1.3, 0], [0, -1.3], [0, 1.3], [0, 0]].every(([a, b]) => !g.at(x + a, z + b)))) {
      g.ring(lot, DRIVE_M, 1);
      if (asphalt(lot)) out.push(inRows(lot, centroid(o)).flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]));
    }
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const g = forLots();
    const rows = JSON.parse(fs.readFileSync(BACK_LOTS, 'utf8')).map((l) => [0, 2, 4, 6].map((i) => [l[i] / 10, l[i + 1] / 10]));
    const bad = rows.filter((lot) => [...over(lot)].some(([x, z]) => g.at(x, z)));
    console.log(`${rows.length} lots, ${bad.length} with something on them${bad.length ? `: ${bad.slice(0, 5).map((l) => l[0].map(Math.round).join(',')).join(' ')}` : ''}`);
    process.exit(bad.length ? 1 : 0);
  }
  const raw = fs.readFileSync(process.argv[2]);
  const lots = backLots(new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2));
  const text = `[\n${lots.map((l) => JSON.stringify(l)).join(',\n')}\n]\n`;
  const m2 = lots.reduce((s, l) => s + (Math.hypot(l[2] - l[0], l[3] - l[1]) * Math.hypot(l[4] - l[2], l[5] - l[3])) / 100, 0);
  console.log(`${lots.length} lots, ${Math.round(m2)} m2, ${Math.round(text.length / 1024)} KB`);
  fs.writeFileSync(BACK_LOTS, text);
}
