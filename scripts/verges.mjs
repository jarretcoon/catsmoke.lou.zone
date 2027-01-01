// What lies between a street's sidewalk and the lots, shops and works behind it, where the map has nothing and the game had bare asphalt: a bed of stones with desert plants, as the real
// streets have, or, where a front stands close, more paving up to it. Writes data/street/verges.json (src/districts/verges.ts).   node scripts/verges.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ownedByOthers } from '../src/districts/airportPlan.ts';
import { DOWNTOWN_DIRT } from '../src/districts/downtownDirt.ts';
import { BY_HAND_LATER, downtownOwns } from '../src/districts/downtownPlan.ts';
import { forecourtArea } from '../src/districts/forecourts.ts';
import { handHomes } from '../src/districts/handHomes.ts';
import { onHandGround } from '../src/districts/handGround.ts';
import { ownsGround } from '../src/districts/heroIds.ts';
import { ALL_INNS } from '../src/districts/innIds.ts';
import { ALL_MOTELS } from '../src/districts/motelRowIds.ts';
import { inSouth } from '../src/districts/southPlan.ts';
import { nearestBoulevard } from '../src/world/boulevardLine.ts';
import { pavedLines, streetLines } from '../src/world/roadgen/build.ts';
import { SIDEWALK_M } from '../src/world/roadgen/consts.ts';
import { AIRFIELD, AREA, AREAS, CHUNKS, Grid } from './edge-map.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const VERGES = path.join(ROOT, 'data', 'street', 'verges.json');
/** Streets with a walk; a freeway and its ramps have the desert beside them (freewayLand.district.ts). */
const WALKED = /^(primary|secondary|tertiary|unclassified|residential|living_street)$/;
/** A bed's depth where the ground is open behind it, and how far off the next thing may be for the bed to go all the way to it. */
const [BED_M, FILL_M] = [3, 6];
/** A front this close behind the walk has paving before it, not stones. */
const FRONT_M = 7;
/** A bed shorter than this between two fronts is paved too, and a front shorter than that between two beds is not. */
const [SHORT_BED_M, SHORT_WALK_M] = [16, 6];
/** Steps along a street, and how much of one a strip is at most. */
const [STEP_M, LONGEST_M] = [2, 90];
/** The Boulevard has its own slabs (stripPaving.ts). */
const BOULEVARD_M = 62;
const [COVERED, WALL] = [1, 2];

/** Everything something is drawn on, a metre a square, but for the lots found after it in what is left (back-lots.mjs). */
export function covered() {
  const g = new Grid(AREA, 1);
  const sets = [{ id: 'south', chunks: CHUNKS }];
  for (const [ax, az, bx, bz, half] of pavedLines(sets, AREA)) g.line(ax, az, bx, bz, half, COVERED);
  for (const [ax, az, bx, bz, half] of streetLines(sets, AREA)) g.line(ax, az, bx, bz, half + SIDEWALK_M, COVERED);
  const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'street', f), 'utf8'));
  const lots = ['forecourts.json', 'forecourts-downtown.json', 'forecourts-south.json'].flatMap(read).map(forecourtArea);
  for (const a of [...AREAS, ...lots, ...DOWNTOWN_DIRT]) if (a.k !== 'building' && !a.id.startsWith('lost/back.')) for (const p of a.polys) g.ring(p.o, a.k === 'parking' ? 2.2 : 0.3, COVERED);
  for (const m of [...ALL_INNS, ...ALL_MOTELS]) for (const lawn of m.lawns ?? []) g.ring(lawn, 0.3, COVERED);
  for (const a of AREAS) if (a.k === 'building') for (const p of a.polys) g.ring(p.o, ownsGround(a.id) || BY_HAND_LATER.has(a.id) ? 24 : 4.3, COVERED);
  for (const h of handHomes()) { // (the lot a house has: its stones and its driveway come up to the walk)
    const t = (h.deg * Math.PI) / 180;
    const at = (across, back) => [h.x + across * Math.cos(t) - back * Math.sin(t), h.z + across * Math.sin(t) + back * Math.cos(t)];
    const [w, e, f, r] = [-h.wide / 2 - h.left, h.wide / 2 + h.right, -h.deep / 2 - h.front, h.deep / 2 + h.back];
    g.ring([at(w, f), at(e, f), at(e, r), at(w, r)], 0.6, COVERED);
  }
  for (const a of AREAS) if (a.k === 'building' && a.cls !== 'roof') for (const p of a.polys) g.ring(p.o, 0, WALL);
  g.ring(AIRFIELD, 5, COVERED);
  return g;
}

/** What downtown's districts and the Strip's lay (the airport's blocks and the first stretch of the Boulevard have desert under everything). */
export const asphaltUnder = (x, z) => onHandGround(x, z) && !(x >= 440 && z >= 400 && !ownedByOthers(x, z) && !inSouth(x, z) && !downtownOwns(x, z, true)) && !(x >= -460 && x < 440 && z >= 2300 && z < 5700);

/** The streets, each as one line from end to end: points with their half widths. */
function streets() {
  const kind = new Map(CHUNKS.flatMap((c) => c.ways).map((w) => [w.id, w.cls]));
  const out = [];
  let last = null;
  for (const [ax, az, bx, bz, half, id, high] of streetLines([{ id: 'south', chunks: CHUNKS }], AREA)) {
    if (!WALKED.test(kind.get(id)) || high > 0.3 || Math.hypot(bx - ax, bz - az) < 1e-3) { last = null; continue; }
    if (!last || last.id !== id || Math.hypot(last.pts.at(-1)[0] - ax, last.pts.at(-1)[1] - az) > 0.01) out.push((last = { id, half, pts: [[ax, az]] }));
    last.pts.push([bx, bz]);
  }
  return out;
}

/** A line every STEP_M: where, and which way is to its left. */
function* along(pts) {
  let left = 0;
  const way = (i) => { const [a, b] = [pts[i], pts[i + 1]]; const m = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / m, (b[1] - a[1]) / m, m]; };
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ux, uz, m] = way(i);
    for (; left <= m; left += STEP_M) {
      // (near a bend the two pieces' ways are mixed, so a strip has no step in it)
      const other = left < m / 2 ? i - 1 : i + 1;
      let [nx, nz] = [uz, -ux];
      const near = Math.min(left, m - left);
      if (near < STEP_M && other >= 0 && other + 1 < pts.length) { const [vx, vz] = way(other); const k = 0.5 * (1 - near / STEP_M); nx = nx * (1 - k) + vz * k; nz = nz * (1 - k) - vx * k; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; }
      yield [pts[i][0] + ux * left, pts[i][1] + uz * left, nx, nz];
    }
    left -= m;
  }
}

export function verges() {
  const g = covered();
  const runs = [];
  let last = [0, 0];
  const sum = { bed: 0, walk: 0 };
  for (const { half, pts } of streets()) for (const side of [1, -1]) {
    const edge = half + SIDEWALK_M;
    let run = null;
    const end = () => {
      if (run && run.at.length > 2) {
        // (the strip lies under all else, so it goes a little under what it ends at)
        const line = thin(run.at);
        const [[x, z]] = line;
        runs.push([run.walk ? 1 : 0, Math.round((edge - 0.25) * 10) * side, Math.round((run.deep + 0.5) * 10), x - last[0], z - last[1], ...line.slice(1).flatMap((p, i) => [p[0] - line[i][0], p[1] - line[i][1]])]);
        last = [x, z];
        sum[run.walk ? 'walk' : 'bed'] += (run.at.length - 1) * STEP_M;
      }
      run = null;
    };
    const spots = [];
    for (const [x, z, nx, nz] of along(pts)) {
      const at = (d) => g.at(x + nx * side * (edge + d), z + nz * side * (edge + d));
      const spot = { x, z, kind: '', deep: 0 };
      spots.push(spot);
      let first = 0.6;
      while (first < BED_M && at(first)) first += 0.5;
      if (first >= BED_M || !asphaltUnder(x + nx * side * edge, z + nz * side * edge) || nearestBoulevard(x, z).d < BOULEVARD_M) continue;
      // the first gap is what is filled: as far as the next thing, or a bed's depth where there is none near
      let gap = first;
      while (gap <= FRONT_M && !at(gap)) gap += 0.5;
      let wall = gap;
      while (wall <= FRONT_M && at(wall) !== WALL) wall += 0.5;
      spot.kind = wall <= FRONT_M ? 'walk' : 'bed';
      spot.deep = wall <= FRONT_M || gap <= FILL_M ? gap : BED_M;
    }
    // (no stones for a few steps between two fronts, nor a slab for one doorway between two beds)
    for (const [kind, other, least] of [['bed', 'walk', SHORT_BED_M], ['walk', 'bed', SHORT_WALK_M]]) for (let i = 0; i < spots.length; i++) {
      if (spots[i].kind !== kind) continue;
      let j = i;
      while (spots[j + 1]?.kind === kind) j++;
      if ((j - i) * STEP_M < least && spots[i - 1]?.kind === other && spots[j + 1]?.kind === other) for (let q = i; q <= j; q++) spots[q].kind = other;
      i = j;
    }
    for (const { x, z, kind, deep } of spots) {
      if (!kind) { end(); continue; }
      const walk = kind === 'walk';
      if (run && (run.walk !== walk || run.at.length * STEP_M > LONGEST_M)) { const p = run.at.at(-1); end(); run = { walk, deep, at: [p] }; }
      run ??= { walk, deep, at: [] };
      run.deep = Math.max(run.deep, deep);
      run.at.push([x, z]);
    }
    end();
  }
  return { _source: 'scripts/verges.mjs: do not edit by hand. (c) OpenStreetMap contributors, ODbL', unit: 0.1, runs, sum };
}

/** A run's points without those on a straight line between others, in tenths of a metre. */
function thin(at) {
  const keep = [0];
  for (let i = 1; i + 1 < at.length; i++) {
    const [a, c] = [at[keep.at(-1)], at[i + 1]];
    const m = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    let worst = 0;
    for (let j = keep.at(-1) + 1; j <= i; j++) worst = Math.max(worst, Math.abs((at[j][0] - a[0]) * (c[1] - a[1]) - (at[j][1] - a[1]) * (c[0] - a[0])) / m);
    if (worst > 0.1) keep.push(i);
  }
  keep.push(at.length - 1);
  return keep.map((i) => [Math.round(at[i][0] * 10), Math.round(at[i][1] * 10)]);
}

/** The spots in the beds that lie where people walk: on some streets the walk is wider, and they cut the corner to a crossing. As the game plans its streets, so it takes a minute. */
async function walkedOver(runs) {
  const { solidsOf } = await import('../checks/unit/lib/districts-headless.mjs');
  const { vergesOf } = await import('../src/districts/verges.ts');
  const got = await solidsOf(['s1Boulevard', 's2TownSquare', 'stripRoads', 'airportRoads', 'downtownRoads'], '?map=real');
  const g = new Grid(AREA, 0.5);
  for (const [, b] of got.builders) for (const w of b.mount.userData.walkways ?? []) if (w.kind !== 'bridge') for (let i = 0; i + 3 < w.points.length; i += 2) g.line(...w.points.slice(i, i + 4), 1.1, 1);
  const bare = [];
  let [n, last] = [0, 0];
  for (const a of vergesOf({ runs, bare: [] })) for (const [x, z] of a.spots) { n++; if (g.at(x, z)) { bare.push(n - last); last = n; } }
  console.log(`${n} places for a plant, ${bare.length} of them walked over`);
  return bare;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { sum, ...file } = verges();
  const check = process.argv.includes('--check'); // (the strips; where people walk is for lanesolids.test.mjs L5d)
  const had = check ? JSON.parse(fs.readFileSync(VERGES, 'utf8')) : null;
  if (!check) fs.writeFileSync(VERGES, `${JSON.stringify({ ...file, bare: [] })}\n`); // (the districts it asks read it)
  file.bare = had ? had.bare : await walkedOver(file.runs);
  const text = `${JSON.stringify(file)}\n`;
  if (check) {
    if (`${JSON.stringify(had)}\n` !== text) { console.error('data/street/verges.json is out of date: run node scripts/verges.mjs'); process.exit(1); }
  } else fs.writeFileSync(VERGES, text);
  console.log(`${file.runs.length} strips: ${(sum.bed / 1609.34).toFixed(1)} miles of beds, ${(sum.walk / 1609.34).toFixed(1)} of paving, ${(text.length / 1024).toFixed(0)} KB`);
  process.exit(0);
}
