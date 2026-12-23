// Works out where the people and the things of the street stand on the true-size Strip, and writes them to data/street/spots.json (src/districts/streetLife.district.ts
// builds them). Run it again when the roads or sidewalks change; checks/unit/street-spots.test.mjs says when the file is out of date.
//
//   node scripts/street-spots.mjs [--check]
//
// It also writes data/street/boulevard.json: the kerb lane of each side of the Boulevard, for the vans and cruisers that come for Lou (src/realMap/boulevard.ts).
//
// The landmarks' own walls, planters and posts are not on the map: `node scripts/walk-street.mjs --blocked` asks the game about every place along the sidewalks and
// writes the ones that stand in something solid to data/street/blocked.json, which this reads.
// Everything stands on a sidewalk of the Boulevard, made the way the road districts make them for their walkers (no lane, no planting, no post, no landmark in
// the way): the routes run along its middle, and what stands still is at its edge away from the road. Pure: the same map gives the same file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crosswalks, junctionPaint } from '../src/districts/stripCrossings.ts';
import { LANDMARK_SOLIDS } from '../src/districts/landmarkSolids.ts';
import { PLANTING } from '../src/districts/plantingPlan.ts';
import { localChunks, oneOwner, stripTiles } from '../src/districts/stripTiles.ts';
import * as R from '../src/world/realScale.ts';
import { atResortFronts, boulevardX, FRONTS, offLanes, plantSolids, steerClear } from '../src/world/resortFronts.ts';
import { buildDistrict } from '../src/world/roadGen.ts';
import { pathsOf } from '../src/world/roadgen/paths.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = path.join(ROOT, 'data', 'street', 'spots.json');
export const BLOCKED = path.join(ROOT, 'data', 'street', 'blocked.json');
const LANES = path.join(ROOT, 'data', 'street', 'boulevard.json');
const STEP_M = 2;
/** Where the generated road tiles hand over to the south district (s1Boulevard's S1_Z[0]), and the sign's end of it. */
const SOUTH_EDGE = 2300;
const SIGN_END = 3760;
/** One stretch of the Boulevard, metres. */
export const CELL_M = 110;
/** A sidewalk within this of the Boulevard's middle fronts it. */
const FRONT_M = 75;

/** Street acts where they really work (the Welcome sign's are by hand, streetLife.district.ts): kind, and a point near them (world metres). They stand on the nearest sidewalk. */
const ACTS = [
  ['drummer', -45, 1412, 'Tropicana bridge'], ['statue', 20, 1330, 'MGM Grand'], ['robot', -50, 1290, 'New York-New York'],
  ['showgirl', 3, 775, 'Harmon corner'], ['slapper', 15, 690, 'Miracle Mile'], ['elvis', 15, 560, 'Planet Hollywood'], ['drummer', 15, 420, 'Paris'],
  ['elvis', -60, 300, 'Bellagio fountains'], ['robot', -60, 180, 'Bellagio lake'], ['water', -60, 90, 'Bellagio lake'], ['slapper', 15, 170, 'Horseshoe'],
  ['drummer', -60, -60, 'Flamingo bridge'], ['showgirl', -60, -160, 'Caesars'], ['statue', 10, -270, 'LINQ Promenade'], ['slapper', 10, -330, 'The LINQ'],
  ['elvis', 10, -430, "Harrah's"], ['water', -40, -520, 'Forum Shops'], ['showgirl', 60, -760, 'Venetian'], ['slapper', 110, -900, 'Palazzo'],
  ['drummer', 139, -945, 'Treasure Island'], ['robot', 330, -1330, 'Fashion Show'], ['showgirl', 420, -1430, 'Wynn'],
  ['showgirl', -60, 2480, 'Mandalay Bay'], ['statue', -70, 2110, 'Luxor'], ['robot', -60, 1690, 'Excalibur'], ['water', 20, 1500, 'Tropicana corner'],
  ['elvis', -55, 1130, 'The Park'], ['water', 15, 1190, 'Showcase'], ['slapper', 10, 930, 'The BLVD'], ['drummer', -60, 860, 'Crystals'],
  ['statue', -55, 590, 'The Cosmopolitan'], ['robot', 15, 30, 'The Cromwell'], ['water', 45, -680, 'Casino Royale'], ['drummer', 520, -1590, 'Encore'],
  ['slapper', 690, -1990, 'Resorts World'], ['robot', 880, -2380, 'Circus Circus'], ['elvis', 1010, -2560, 'Fontainebleau'], ['showgirl', 1340, -3040, 'Sahara'],
  ['drummer', 1500, -3520, 'The Strat'],
];

const read = (area, pick) => fs.readdirSync(path.join(ROOT, 'data/osm/chunks', area)).filter((f) => pick.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/osm/chunks', area, f), 'utf8')));
const solids = [
  ...PLANTING.flatMap(([, plan]) => plantSolids(plan)),
  ...Array.from({ length: LANDMARK_SOLIDS.length / 2 }, (_, i) => ({ x: LANDMARK_SOLIDS[2 * i], z: LANDMARK_SOLIDS[2 * i + 1], r: 0.55 })),
];

/** The Boulevard's sidewalks as the districts' walkers have them, and every lane. */
function walksAndLanes() {
  const sets = oneOwner(oneOwner(read('south', /^e(-01|\+00)_n\+0[012]\.json$/), read('strip', /^e.*\.json$/)), read('strat', /^e.*\.json$/));
  const walks = [];
  const lanes = [];
  const posts = [];
  for (const tile of stripTiles(SOUTH_EDGE)) {
    const cx = (tile.x0 + tile.x1) / 2;
    const cz = (tile.z0 + tile.z1) / 2;
    const near = localChunks(tile, sets);
    const args = { sets: [{ id: 'south', chunks: near }], cut: [tile.x0, tile.z0, tile.x1, tile.z1], ground: { y: R.y } };
    const paths = pathsOf(args);
    const made = atResortFronts(paths);
    const roads = buildDistrict({ id: tile.id, ...args, origin: { x: cx, z: cz } });
    const marked = junctionPaint(roads, near, args.cut, cx, cz);
    const mouths = crosswalks(roads, made, paths.lanes, cx, cz).filter((s) => !marked.some((m) => Math.hypot(m.x - s.x, m.z - s.z) < 6));
    const crossings = [...marked, ...mouths].filter((s) => !s.len).map((s) => ({ x: s.x + cx, z: s.z + cz, w: s.w }));
    for (const e of roads.entities) if ((e.kind === 'pole' || e.kind === 'signal') && e.at) posts.push({ x: e.at[0], z: e.at[2], r: 0.25 });
    walks.push(...offLanes(steerClear(made, [...solids, ...posts], paths.lanes), paths.lanes, crossings));
    lanes.push(...paths.lanes);
  }
  const kept = read('south', /^e(-01|\+00)_n(-0[12]|\+0[012])\.json$/).map((c) => ({ ...c, ways: c.ways.filter((w) => !w.tags.bridge) }));
  const south = pathsOf({ sets: [{ id: 'south', chunks: kept }], cut: [-1100, SOUTH_EDGE, 1100, 5700], ground: { y: R.y } });
  walks.push(...offLanes(south.walkways, south.lanes));
  lanes.push(...south.lanes);
  return { walks: walks.filter((w) => w.kind === 'sidewalk' && w.y < 0.3), lanes, posts };
}

/** `points` as places every `step` metres: x, z, the unit vector along, and how far along. */
function along(points, step) {
  const out = [];
  let from = 0;
  for (let i = 0; i + 3 < points.length; i += 2) {
    const [x0, z0, x1, z1] = points.slice(i, i + 4);
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (len < 1e-6) continue;
    for (let s = Math.ceil(from / step) * step; s < from + len; s += step) {
      const k = (s - from) / len;
      out.push({ s, x: x0 + (x1 - x0) * k, z: z0 + (z1 - z0) * k, tx: (x1 - x0) / len, tz: (z1 - z0) / len });
    }
    from += len;
  }
  return { places: out, length: from };
}

const r2 = (v) => Math.round(v * 100) / 100;
const density = (z) => FRONTS.findLast(([from]) => z >= from)?.[1] ?? 4;

/** The Boulevard's sidewalks (walkway, its places every 2 m, its length), longest first. */
function sidewalks(walks) {
  return walks
    .filter((w) => w.points[1] < SIGN_END && w.points[1] > -2900)
    .map((w) => ({ w, ...along(w.points, STEP_M) }))
    .filter((p) => p.length >= 14 && p.places.length && p.places.every((q) => Math.abs(q.x - boulevardX(q.z)) < FRONT_M))
    .sort((a, b) => b.length - a.length || (a.w.id < b.w.id ? -1 : 1) || a.places[0].z - b.places[0].z);
}

/** What the game is asked about (walk-street.mjs --blocked): the middle of the walk and its two edges, every 2 m: [x, z, y]. */
export function placesToAsk() {
  const out = new Map();
  for (const p of sidewalks(walksAndLanes().walks))
    for (const q of p.places)
      for (const k of [0, 1, -1]) {
        const off = k * (p.w.width / 2 - 0.5);
        const at = [r2(q.x - q.tz * off), r2(q.z + q.tx * off), r2(p.w.y)];
        out.set(at.join(), at);
      }
  return [...out.values()];
}

export function streetSpots() {
  const { walks, lanes, posts } = walksAndLanes();
  const inGame = JSON.parse(fs.readFileSync(BLOCKED, 'utf8'));
  /** A solid of the game within `r` of (x, z): the places it was asked about are up to 2 m apart. */
  const inSolid = (x, z, r) => inGame.some(([a, b]) => Math.hypot(a - x, b - z) < r);
  const stretches = lanes.flatMap((l) => Array.from({ length: l.points.length / 2 - 1 }, (_, i) => [...l.points.slice(2 * i, 2 * i + 4), l.width / 2]));
  /** Metres from (x, z) to the edge of the nearest lane. */
  const toLane = (x, z) => {
    let best = Infinity;
    for (const [ax, az, bx, bz, half] of stretches) {
      if (Math.min(ax, bx) - 12 > x || Math.max(ax, bx) + 12 < x || Math.min(az, bz) - 12 > z || Math.max(az, bz) + 12 < z) continue;
      const dx = bx - ax;
      const dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - half);
    }
    return best;
  };
  const blocked = (x, z, r) => inSolid(x, z, 1.2 + r) || solids.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + r) || posts.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + r);
  const cells = new Map();
  const cellOf = (x, z) => {
    const k = Math.floor((SIGN_END - z) / CELL_M);
    if (!cells.has(k)) cells.set(k, { id: `street-${k}`, routes: [], urns: [], bins: [], racks: [], benches: [], acts: [] });
    return cells.get(k);
  };
  const taken = [];
  const free = (x, z, gap) => !taken.some(([a, b, g]) => Math.hypot(a - x, b - z) < Math.max(gap, g));
  const perSide = new Map(); // what each side of each stretch has so far
  // a walk is only as long as what is clear of it
  const pieces = sidewalks(walks)
    .flatMap((p) => {
      const runs = [[]];
      for (const q of p.places) {
        if (inSolid(q.x, q.z, 0.9)) runs.push([]);
        else runs.at(-1).push({ ...q, s: runs.at(-1).length * STEP_M });
      }
      return runs.filter((r) => r.length >= 7).map((places) => ({ w: p.w, places, length: (places.length - 1) * STEP_M }));
    })
    .sort((a, b) => b.length - a.length);
  /** The place at the edge of the walk, away from the road, for something `r` wide, or null when it does not fit there. */
  const edge = (p, q, r) => {
    const side = Math.sign(q.x - boulevardX(q.z)) * Math.sign(-q.tz || 1); // which way of the walk the Boulevard is not
    const off = p.w.width / 2 - r - 0.05;
    const nx = -q.tz * side;
    const nz = q.tx * side;
    const out = Math.sign(nx) === Math.sign(q.x - boulevardX(q.z)) ? 1 : -1;
    const x = q.x + nx * off * out;
    const z = q.z + nz * off * out;
    if (blocked(x, z, r) || toLane(x, z) < r + 0.6 || !free(x, z, 1.2 + r)) return null;
    // it faces the road
    return { x: r2(x), z: r2(z), y: r2(p.w.y), yaw: r2(Math.atan2(-nx * out, -nz * out)) };
  };
  for (const [kind, x, z, where] of ACTS) {
    let best = null;
    for (const p of pieces) for (const q of p.places) {
      const d = Math.hypot(q.x - x, q.z - z);
      if (d < 45 && (!best || d < best.d) && edge(p, q, 0.45)) best = { d, p, q };
    }
    if (!best) {
      console.error(`no sidewalk near ${where} for the ${kind}`);
      continue;
    }
    const at = edge(best.p, best.q, 0.45);
    taken.push([at.x, at.z, 3]);
    cellOf(at.x, at.z).acts.push({ kind, ...at });
  }
  for (const p of pieces) {
    const mid = p.places[p.places.length >> 1];
    const cell = cellOf(mid.x, mid.z);
    const west = mid.x < boulevardX(mid.z);
    const key = `${cell.id}${west ? 'w' : 'e'}`;
    if (!perSide.has(key)) perSide.set(key, { routes: 0, urn: 0, bin: 0, rack: 0, bench: 0 });
    const have = perSide.get(key);
    const many = density(mid.z);
    const want = many >= 40 ? 4 : many >= 20 ? 3 : many >= 10 ? 2 : 1;
    // people with somewhere to go: up and down a stretch of this walk
    for (let k = 0; have.routes < want && k < 2 && (k + 1) * 14 <= p.length; k++) {
      const n = Math.min(p.places.length, 18);
      const from = Math.min(k * 9, p.places.length - n);
      const run = p.places.slice(from, from + n);
      const pts = run.filter((_, i) => i % 6 === 0 || i === run.length - 1).map((q) => [r2(q.x), r2(q.z)]);
      const round = [...pts, ...pts.slice(1, -1).reverse()];
      const turn = k * (round.length >> 1); // the second on a walk starts at its other end
      cell.routes.push({ y: r2(p.w.y), pts: [...round.slice(turn), ...round.slice(0, turn)] });
      have.routes++;
    }
    const put = (what, list, r, share, always) => {
      if (have[what] >= share) return;
      for (const q of p.places) {
        if (q.s < 4 || q.s > p.length - 4) continue;
        const at = edge(p, q, r);
        if (!at) continue;
        taken.push([at.x, at.z, always]);
        cell[list].push(at);
        have[what]++;
        return;
      }
    };
    put('urn', 'urns', 0.24, 1, 7);
    put('bin', 'bins', 0.34, 1, 5);
    if (p.w.width >= 2.4) put('bench', 'benches', 0.45, 1, 5);
    if (p.w.width >= 2.4 && many >= 12) put('rack', 'racks', 0.5, 1, 5);
  }
  return [...cells.values()].filter((c) => c.routes.length + c.urns.length + c.acts.length).sort((a, b) => Number(a.id.slice(7)) - Number(b.id.slice(7)));
}

/** The kerb lane of the Boulevard, southbound on its west and northbound on its east: x every `step` metres from z0 going south. */
export function kerbLanes(z0 = -2300, z1 = 4100, step = 20) {
  const { lanes } = walksAndLanes();
  const side = (south) => {
    const at = [];
    for (let z = z0; z <= z1; z += step) {
      const xs = [];
      for (const l of lanes) {
        if (l.speed < 13) continue; // (side streets and driveways are slower)
        for (let i = 0; i + 3 < l.points.length; i += 2) {
          const [ax, az, bx, bz] = l.points.slice(i, i + 4);
          if (Math.min(az, bz) > z || Math.max(az, bz) <= z || Math.sign(bz - az) !== south || Math.abs(bx - ax) > Math.abs(bz - az) * 1.2) continue;
          const x = ax + ((bx - ax) * (z - az)) / (bz - az);
          if (Math.abs(x - boulevardX(z)) < 32) xs.push(x);
        }
      }
      at.push(xs.length ? (south === 1 ? Math.min(...xs) : Math.max(...xs)) : NaN);
    }
    // where a turning lane or a bridge breaks the row, the line runs on between its neighbours
    const mid = at.map((_, i) => at.slice(Math.max(0, i - 3), i + 4).filter((v) => !Number.isNaN(v)).sort((a, b) => a - b));
    const known = mid.map((v) => (v.length ? v[v.length >> 1] : NaN));
    const line = at.map((x, i) => (Number.isNaN(x) || Math.abs(x - known[i]) > 4 + Math.abs((known[i + 3] ?? known[i]) - (known[i - 3] ?? known[i])) / 2 ? known[i] : x));
    return line.map((x, i) => {
      if (!Number.isNaN(x)) return r2(x);
      const a = line.findLastIndex((v, k) => k < i && !Number.isNaN(v));
      const b = line.findIndex((v, k) => k > i && !Number.isNaN(v));
      return r2(line[a] + ((line[b] - line[a]) * (i - a)) / (b - a));
    });
  };
  return { z0, step, south: side(1), north: side(-1) };
}

export const asText = (cells) => `[\n${cells.map((c) => JSON.stringify(c)).join(',\n')}\n]\n`;

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cells = streetSpots();
  const sum = (k) => cells.reduce((n, c) => n + c[k].length, 0);
  console.log(`${cells.length} stretches: ${['routes', 'urns', 'bins', 'racks', 'benches', 'acts'].map((k) => `${k} ${sum(k)}`).join(', ')}`);
  const kerbs = `${JSON.stringify(kerbLanes())}\n`;
  if (process.argv.includes('--check')) process.exitCode = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n') === asText(cells) && fs.readFileSync(LANES, 'utf8').trim() === kerbs.trim() ? 0 : 1;
  else {
    fs.writeFileSync(FILE, asText(cells));
    fs.writeFileSync(LANES, kerbs);
  }
}
