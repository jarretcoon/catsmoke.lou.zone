// Works out where the loungers and parasols round the Strip's pools stand, and writes them to data/street/pools.json (src/districts/streetPools.district.ts builds
// them). Run it again when the map's water or buildings change; checks/unit/pool-decks.test.mjs says when the file is out of date.
//
//   node scripts/pool-decks.mjs [--check]
//
// Every mapped swimming pool (public/realwater.json) gets a row along its edges: the feet to the water, never in a building, in other water, on a lane or a parking
// lot. Only decks Lou can walk to from the Boulevard between the mapped buildings count: a pool in a closed court gets nothing, because nobody would ever lie there.
// What the landmarks build by hand is not on the map: `node scripts/walk-street.mjs --blocked` asks the game about every place, and data/street/pools-blocked.json
// holds the ones that stand in something solid. Pure: the same map gives the same file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWater } from '../src/realMap/water.ts';
import { boulevardX } from '../src/world/resortFronts.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const POOLS = path.join(ROOT, 'data', 'street', 'pools.json');
export const POOLS_BLOCKED = path.join(ROOT, 'data', 'street', 'pools-blocked.json');
/** Water nobody swims in. */
const NOT_A_POOL = /pond|canal|lagoon|fountain|harbour|lake|river|hot tub|moon/i;
/** The stretch of the map whose ground is drawn, and how far from the Boulevard a pool can be. */
const Z = [-3700, 3600];
const FAR_M = 700;
/** A lounger: from the shore to its middle, half its length, half its width; metres between two along the edge. */
const OFF = 1.75;
const HALF = [0.95, 0.35];
const STEP = 2.3;

const json = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const inRing = (x, z, r) => {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit;
  return hit;
};
const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
const r2 = (v) => Math.round(v * 100) / 100 + 0; // (+ 0: never -0)

/** Things by the 32 m squares their boxes touch. */
function grid() {
  const cells = new Map();
  const C = 32;
  return {
    add(ring, thing) {
      const xs = ring.map((p) => p[0]);
      const zs = ring.map((p) => p[1]);
      for (let x = Math.floor(Math.min(...xs) / C); x <= Math.floor(Math.max(...xs) / C); x++)
        for (let z = Math.floor(Math.min(...zs) / C); z <= Math.floor(Math.max(...zs) / C); z++) {
          const k = `${x},${z}`;
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k).push(thing);
        }
    },
    at: (x, z) => cells.get(`${Math.floor(x / C)},${Math.floor(z / C)}`) ?? [],
  };
}

export function poolDecks(withBlocked = true) {
  const shut = withBlocked && fs.existsSync(POOLS_BLOCKED) ? new Set(json('data/street/pools-blocked.json').map((p) => p.join())) : new Set();
  const walls = grid();
  const lots = grid();
  const lanes = grid();
  for (const area of ['south', 'strip', 'strat']) {
    for (const f of fs.readdirSync(path.join(ROOT, 'data/osm/areas', area)).sort())
      for (const a of json(`data/osm/areas/${area}/${f}`).areas ?? []) {
        if (a.k !== 'building' && a.k !== 'part' && a.k !== 'parking') continue;
        for (const p of a.polys) (a.k === 'parking' ? lots : walls).add(p.o, p.o);
      }
    for (const f of fs.readdirSync(path.join(ROOT, 'data/osm/chunks', area)).sort())
      for (const w of json(`data/osm/chunks/${area}/${f}`).ways ?? []) if (w.k === 'road' && !w.tags?.bridge && !w.tags?.tunnel) for (let i = 1; i < w.pts.length; i++) lanes.add([w.pts[i - 1], w.pts[i]], [w.pts[i - 1], w.pts[i]]);
  }
  const water = grid();
  const map = json('public/realwater.json');
  const guard = createWater(map);
  const bodies = map.bodies.map((b) => ({ n: b.n, r: pairs(b.r) }));
  for (const b of bodies) water.add(b.r, b.r);
  const inWall = (x, z) => walls.at(x, z).some((r) => inRing(x, z, r));
  const wet = (x, z) => water.at(x, z).some((r) => inRing(x, z, r));
  const onLane = (x, z) =>
    lanes.at(x, z).some(([a, b]) => {
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 5;
    });
  // everywhere he can walk to from the Boulevard, in squares of 1.5 m
  const G = 1.5;
  const W = Math.round((2 * FAR_M) / G);
  const H = Math.round((Z[1] - Z[0]) / G);
  const xOf = (i, j) => boulevardX(Z[0] + (j + 0.5) * G) - FAR_M + (i + 0.5) * G;
  const seen = new Uint8Array(W * H);
  const open = (i, j) => {
    const x = xOf(i, j);
    const z = Z[0] + (j + 0.5) * G;
    return !inWall(x, z) && !wet(x, z);
  };
  const queue = [];
  const push = (i, j) => {
    if (i < 0 || j < 0 || i >= W || j >= H || seen[j * W + i]) return;
    seen[j * W + i] = 1;
    if (open(i, j)) queue.push(j * W + i);
    else seen[j * W + i] = 2;
  };
  for (let j = 0; j < H; j += 20) push(W >> 1, j);
  for (let n = 0; n < queue.length; n++) {
    const i = queue[n] % W;
    const j = (queue[n] - i) / W;
    push(i + 1, j);
    push(i - 1, j);
    push(i, j + 1);
    push(i, j - 1);
  }
  const walkable = (x, z) => {
    const j = Math.floor((z - Z[0]) / G);
    const i = Math.floor((x - boulevardX(Z[0] + (j + 0.5) * G) + FAR_M) / G);
    return i >= 0 && j >= 0 && i < W && j < H && seen[j * W + i] === 1;
  };

  const out = [];
  bodies.forEach((body, index) => {
    if (NOT_A_POOL.test(body.n)) return;
    const { r } = body;
    const cx = r.reduce((s, p) => s + p[0], 0) / r.length;
    const cz = r.reduce((s, p) => s + p[1], 0) / r.length;
    if (cz < Z[0] + 20 || cz > Z[1] - 20 || Math.abs(cx - boulevardX(cz)) > FAR_M - 40 || inWall(cx, cz)) return;
    let area = 0;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) area += (r[j][0] * r[i][1] - r[i][0] * r[j][1]) / 2;
    const side = Math.sign(area) || 1; // which way is out of the ring
    area = Math.abs(area);
    if (area < 25) return;
    const most = area > 400 ? 18 : area > 150 ? 12 : 6;
    const beds = [];
    const free = (x, z, d) => !beds.some((q) => Math.hypot(q[0] - x, q[1] - z) < d);
    let along = STEP / 2;
    for (let i = 0; i < r.length; i++) {
      const a = r[i];
      const b = r[(i + 1) % r.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 1e-6) continue;
      const [tx, tz] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      const [nx, nz] = [tz * side, -tx * side];
      for (; along < len; along += STEP) {
        const [x, z] = [a[0] + tx * along + nx * OFF, a[1] + tz * along + nz * OFF];
        const corners = [[-HALF[0] - 0.15, -HALF[1]], [-HALF[0] - 0.15, HALF[1]], [HALF[0] + 0.9, -HALF[1]], [HALF[0] + 0.9, HALF[1]], [0, 0]].map(([u, v]) => [x + nx * u + tx * v, z + nz * u + tz * v]);
        if (!free(x, z, STEP - 0.4) || corners.some(([px, pz]) => inWall(px, pz) || wet(px, pz)) || onLane(x, z) || lots.at(x, z).some((q) => inRing(x, z, q))) continue;
        if (!walkable(x + nx * 2, z + nz * 2)) continue;
        if (![0.4, 1.2].some((m) => guard.at(x - nx * (OFF + m), 0.1, z - nz * (OFF + m)))) continue; // (a corner, or a road drawn over the water)
        // he lies with his feet to the water
        const at = [r2(x), r2(z), r2(Math.atan2(-nx, -nz))];
        if (!shut.has(at.slice(0, 2).join())) beds.push(at);
      }
      along -= len;
    }
    if (beds.length < 2) return;
    // spread over the whole edge when there is room for more than it gets
    const keep = beds.length <= most ? beds : Array.from({ length: most }, (_, i) => beds[Math.floor((i * beds.length) / most)]);
    // a big pool has a bar: a hut with 3 m free all round it, square to the map, its counter to the water
    let bar = null;
    for (const off of area > 400 ? [6.5, 8.5, 11] : []) {
      for (let i = 0; i < r.length && !bar; i++) {
        const a = r[i];
        const b = r[(i + 1) % r.length];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (len < 1e-6) continue;
        const [nx, nz] = [((b[1] - a[1]) / len) * side, (-(b[0] - a[0]) / len) * side];
        const [x, z] = [(a[0] + b[0]) / 2 + nx * off, (a[1] + b[1]) / 2 + nz * off];
        const clear = [-3.4, -1.7, 0, 1.7, 3.4].every((u) => [-3.4, -1.7, 0, 1.7, 3.4].every((v) => !inWall(x + u, z + v) && !wet(x + u, z + v) && walkable(x + u, z + v) && !lots.at(x + u, z + v).some((q) => inRing(x + u, z + v, q))));
        if (!clear || onLane(x, z) || keep.some((q) => Math.hypot(q[0] - x, q[1] - z) < 6)) continue; // (its roof is wide)
        const yaw = Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? -Math.PI / 2 : Math.PI / 2) : nz > 0 ? Math.PI : 0;
        const at = [r2(x), r2(z), r2(yaw)];
        if (!shut.has(at.slice(0, 2).join())) bar = at;
      }
    }
    out.push({ id: `street-pool-${index}`, name: /^pool$/i.test(body.n) ? '' : body.n, beds: keep, ...(bar ? { bar } : {}) });
  });
  return out;
}

const text = (pools) => `[\n${pools.map((p) => JSON.stringify(p)).join(',\n')}\n]\n`;
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const now = text(poolDecks());
  if (process.argv.includes('--check')) {
    if (now !== fs.readFileSync(POOLS, 'utf8').replaceAll('\r\n', '\n')) {
      console.error('data/street/pools.json is out of date: node scripts/pool-decks.mjs');
      process.exitCode = 1;
    }
  } else {
    fs.writeFileSync(POOLS, now);
    const all = JSON.parse(now);
    console.log(`${all.length} pools, ${all.reduce((s, p) => s + p.beds.length, 0)} loungers, ${all.filter((p) => p.bar).length} bars`);
  }
}
