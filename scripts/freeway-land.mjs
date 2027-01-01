// Works out the land beside the freeways (the strips along them, the insides of the ramps' loops) and writes it to data/street/freeway-land.json
// (src/districts/freewayLand.district.ts lays it). The map names nothing there, so it was bare asphalt; in Las Vegas it is desert stone with a few shrubs.
// Run it again when the map's roads change; checks/unit/freeway-land.test.mjs says when the file is out of date.
//
//   node scripts/freeway-land.mjs [--check]
//
// A 5 m grid over the city holds how far each point is from the edge of the nearest freeway or ramp. Where that is less than the strip beside it is wide, or where
// the ramps close a place in and nobody has built there, is stone; its outline is cut into tiles. Pure: the same map gives the same file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADDED_LAWNS, ADDED_LOTS, SHOP_YARDS } from '../src/districts/addedLots.ts';
import { forecourtArea } from '../src/districts/forecourts.ts';
import { onHandGround } from '../src/districts/handGround.ts';
import { ownsGround } from '../src/districts/heroIds.ts';
import { SPHERE_ASPHALT } from '../src/districts/heroSphereLot.ts';
import { LOST_BUILDINGS, LOST_GROUND, LOST_PLAINS } from '../src/districts/lostGround.ts';
import { SOUTH_BOX } from '../src/districts/southPlan.ts';
import { HOLES } from '../src/world/airportTunnel.ts';
import { areasOf } from '../src/metro/cells.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LAND = path.join(ROOT, 'data', 'street', 'freeway-land.json');
export const HOMES = path.join(ROOT, 'data', 'street', 'home-land.json');
export const OPEN = path.join(ROOT, 'data', 'street', 'open-land.json');
/** The city that has ground of its own (strip, airport and downtown districts), world metres. */
const [X0, X1, Z0, Z1] = [-2100, 4700, -7000, SOUTH_BOX.z1];
const STEP = 5;
export const TILE = 400;
/** Metres of stone beside the pavement. */
const BESIDE = { motorway: 24, trunk: 12, motorway_link: 13, trunk_link: 8 };
const LANE = 3.66;
/** A place the ramps close in is stone up to this size, square metres. */
const CLOSED_IN = 45000;
/** Unpaved ground narrower than twice this, metres, is the painted gore between two lanes. */
const SLIVER = 3.6;
/** One plant to so many square metres; how far it keeps from pavement and walls. */
const PER_PLANT = 260;
const CLEAR = 3.2;
const DEFAULT_LANES = { motorway: 3, trunk: 3, motorway_link: 1, trunk_link: 1, primary: 3, secondary: 2, tertiary: 2 };

const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const files = (kind) => ['south', 'strip', 'strat', 'downtown'].flatMap((s) => fs.readdirSync(path.join(ROOT, 'data/osm', kind, s)).filter((f) => /^e.*\.json$/.test(f)).sort().map((f) => path.join(ROOT, 'data/osm', kind, s, f)));
const r1 = (v) => Math.round(v * 10) / 10 + 0;
const hash = (a, b) => { let h = (Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

const NX = (X1 - X0) / STEP + 1;
const NZ = (Z1 - Z0) / STEP + 1;

/** Lowers `field` to the distance from a thick line, `reach` metres round it. */
function stamp(field, pts, half, reach, minus = 0) {
  for (let k = 0; k + 1 < pts.length; k++) {
    const [[ax, az], [bx, bz]] = [pts[k], pts[k + 1]];
    const [dx, dz] = [bx - ax, bz - az];
    const l2 = dx * dx + dz * dz || 1;
    const r = half + reach;
    for (let j = Math.max(0, Math.ceil((Math.min(az, bz) - r - Z0) / STEP)); j <= Math.min(NZ - 1, Math.floor((Math.max(az, bz) + r - Z0) / STEP)); j++)
      for (let i = Math.max(0, Math.ceil((Math.min(ax, bx) - r - X0) / STEP)); i <= Math.min(NX - 1, Math.floor((Math.max(ax, bx) + r - X0) / STEP)); i++) {
        const [x, z] = [X0 + i * STEP, Z0 + j * STEP];
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
        const d = Math.hypot(x - ax - dx * t, z - az - dz * t) - half - minus;
        if (d < field[j * NX + i]) field[j * NX + i] = d;
      }
  }
}

/** Marks the grid points in a ring. */
function fill(mask, ring) {
  const zs = ring.map((p) => p[1]);
  for (let j = Math.max(0, Math.ceil((Math.min(...zs) - Z0) / STEP)); j <= Math.min(NZ - 1, Math.floor((Math.max(...zs) - Z0) / STEP)); j++) {
    const z = Z0 + j * STEP;
    const xs = [];
    for (let i = 0, p = ring.length - 1; i < ring.length; p = i++) if (ring[i][1] > z !== ring[p][1] > z) xs.push(((ring[p][0] - ring[i][0]) * (z - ring[i][1])) / (ring[p][1] - ring[i][1]) + ring[i][0]);
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil((xs[k] - X0) / STEP)); i <= Math.min(NX - 1, Math.floor((xs[k + 1] - X0) / STEP)); i++) mask[j * NX + i] = 1;
  }
}

/** Douglas and Peucker: the ring without the corners that change it by less than `off`. */
function simple(ring, off) {
  const keep = new Uint8Array(ring.length);
  const far = ring.reduce((m, p, i) => (Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]) > Math.hypot(ring[m][0] - ring[0][0], ring[m][1] - ring[0][1]) ? i : m), 0);
  keep[0] = keep[far] = 1;
  const go = (a, b) => {
    let [most, at] = [off, -1];
    const [p, q] = [ring[a], ring[b % ring.length]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((q[0] - p[0]) * (ring[i][1] - p[1]) - (q[1] - p[1]) * (ring[i][0] - p[0])) / l;
      if (d > most) [most, at] = [d, i];
    }
    if (at < 0) return;
    keep[at] = 1;
    go(a, at);
    go(at, b);
  };
  go(0, far);
  go(far, ring.length);
  return ring.filter((_, i) => keep[i]);
}

/** A ring cut to one side of a line: `axis` 0 is x, 1 is z; what is on the `sign` side of `at` stays. */
const cut = (ring, axis, at, sign) => ring.flatMap((p, i) => {
  const q = ring[(i + 1) % ring.length];
  const [a, b] = [(p[axis] - at) * sign, (q[axis] - at) * sign];
  const out = a >= 0 ? [p] : [];
  if (a >= 0 !== b >= 0) { const t = a / (a - b); const m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; m[axis] = at; out.push(m); }
  return out;
});
const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const inRing = (x, z, r) => { let hit = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit; };

/** The outlines of where `f` is below zero, as rings: outer ones one way round, holes the other. */
function outlines(f, { nx, nz, step, x0, z0 } = { nx: NX, nz: NZ, step: STEP, x0: X0, z0: Z0 }) {
  const next = new Map();
  const at = {};
  const v = (i, j) => (i <= 0 || j <= 0 || i >= nx - 1 || j >= nz - 1 ? 1 : Math.max(-60, Math.min(60, f[j * nx + i])) || 1e-6);
  const cross = (i, j, side) => { // the point where the outline crosses a grid edge: side 0 runs along x, 1 along z
    const [a, b] = [v(i, j), side ? v(i, j + 1) : v(i + 1, j)];
    const t = a / (a - b);
    const id = (j * nx + i) * 2 + side;
    at[id] = side ? [x0 + i * step, z0 + (j + t) * step] : [x0 + (i + t) * step, z0 + j * step];
    return id;
  };
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const [a, b, c, d] = [v(i, j) < 0, v(i + 1, j) < 0, v(i + 1, j + 1) < 0, v(i, j + 1) < 0];
    const code = +a | (+b << 1) | (+c << 2) | (+d << 3);
    if (!code || code === 15) continue;
    const [N, E, S, W] = [() => cross(i, j, 0), () => cross(i + 1, j, 1), () => cross(i, j + 1, 0), () => cross(i, j, 1)];
    const seg = { 1: [[N, W]], 2: [[E, N]], 3: [[E, W]], 4: [[S, E]], 5: [[N, W], [S, E]], 6: [[S, N]], 7: [[S, W]], 8: [[W, S]], 9: [[N, S]], 10: [[E, N], [W, S]], 11: [[E, S]], 12: [[W, E]], 13: [[N, E]], 14: [[W, N]] }[code];
    for (const [p, q] of seg) next.set(p(), q());
  }
  const rings = [];
  for (const start of [...next.keys()].sort((a, b) => a - b)) {
    if (!next.has(start)) continue;
    const ring = [];
    for (let k = start; next.has(k); ) { ring.push(at[k]); const n = next.get(k); next.delete(k); k = n; }
    if (ring.length > 3) rings.push(ring);
  }
  return rings;
}

export function freewayLand() {
  const ways = new Map();
  for (const f of files('chunks')) for (const w of json(f).ways) if (w.k === 'road') ways.set(`${w.id}@${w.pts[0]}`, w);
  const size = NX * NZ;
  const beside = new Float32Array(size).fill(99);
  const paved = new Float32Array(size).fill(99);
  for (const w of ways.values()) {
    if (w.tags.tunnel || Number(w.tags.layer) < 0) continue;
    const lanes = Math.max(1, Number(w.tags.lanes) || (DEFAULT_LANES[w.cls] ?? 2));
    const half = w.cls === 'service' ? 3.4 : (lanes * LANE) / 2 + (BESIDE[w.cls] ? 3 : 3.2);
    stamp(paved, w.pts, half, CLEAR + STEP * 2);
    if (BESIDE[w.cls]) stamp(beside, w.pts, half, BESIDE[w.cls] + 30, BESIDE[w.cls]);
  }
  const built = new Uint8Array(size);
  const lots = new Uint8Array(size);
  for (const a of [...files('areas').flatMap((f) => json(f).areas), ...LOST_BUILDINGS]) {
    if (a.k !== 'building' && a.k !== 'parking' && a.k !== 'water' && a.k !== 'golf' && a.k !== 'pitch') continue;
    for (const p of a.polys) fill(a.k === 'building' ? built : lots, p.o);
  }
  // places closed in by the strips: stone too, unless they are big or somebody built there
  const seen = new Uint8Array(size);
  for (let s = 0; s < size; s++) {
    if (seen[s] || beside[s] < 0) continue;
    const cells = [s];
    seen[s] = 1;
    let taken = false;
    for (let k = 0; k < cells.length; k++) {
      const c = cells[k];
      if (built[c] || lots[c]) taken = true;
      const i = c % NX;
      for (const [n, ok] of [[c - 1, i > 0], [c + 1, i < NX - 1], [c - NX, c >= NX], [c + NX, c < size - NX]]) if (ok && !seen[n] && beside[n] >= 0) { seen[n] = 1; cells.push(n); }
    }
    if (!taken && cells.length * STEP * STEP < CLOSED_IN) for (const c of cells) beside[c] = -5;
  }
  // the slivers between two lanes are paved: only what is near a place wide enough to stand clear of them is land
  const wide = new Uint8Array(size);
  const R = Math.ceil((SLIVER + 5) / STEP);
  for (let c = 0; c < size; c++) if (beside[c] < 0 && paved[c] > SLIVER) for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) if (di * di + dj * dj <= R * R) wide[Math.min(size - 1, Math.max(0, c + dj * NX + di))] = 1;
  for (let c = 0; c < size; c++) if (beside[c] < 0 && !wide[c]) beside[c] = 2.5;
  return tilesOf(beside, paved, built, lots, PER_PLANT);
}

/** The airport tunnel's open ramps are left out, and a step round the walls beside them: the grid is too coarse to follow the lanes down a ramp, and half of each lay under stones (12-28). */
const RIM = 1.5;
function openRamps(field) {
  for (const hole of HOLES) {
    const ring = [...hole.map((p) => [p[1], p[0]]), ...[...hole].reverse().map((p) => [p[2], p[0]])];
    const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
    for (let j = Math.floor((Math.min(...zs) - 12 - Z0) / STEP); j <= Math.ceil((Math.max(...zs) + 12 - Z0) / STEP); j++) for (let i = Math.floor((Math.min(...xs) - 12 - X0) / STEP); i <= Math.ceil((Math.max(...xs) + 12 - X0) / STEP); i++) {
      const [x, z] = [X0 + i * STEP, Z0 + j * STEP];
      const edge = Math.min(...ring.map((p, k) => { const q = ring[(k + 1) % ring.length]; const [dx, dz] = [q[0] - p[0], q[1] - p[1]]; const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); }));
      const c = j * NX + i;
      field[c] = Math.max(field[c], RIM + (inRing(x, z, ring) ? edge : -edge));
    }
  }
}

/** What lies where `field` is below zero, cut into tiles, and its shrubs: one to so many square metres. */
function tilesOf(field, paved, built, lots, perPlant) {
  openRamps(field);
  const rings = outlines(field).map((r) => simple(r, 0.7)).filter((r) => r.length > 2 && Math.abs(area(r)) > 60);
  const sign = Math.sign(area(rings.reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a))));
  const outer = rings.filter((r) => Math.sign(area(r)) === sign);
  const holes = rings.filter((r) => Math.sign(area(r)) !== sign);
  const tiles = [];
  for (let z = Math.floor(Z0 / TILE) * TILE; z < Z1; z += TILE) for (let x = Math.floor(X0 / TILE) * TILE; x < X1; x += TILE) {
    const trim = (r) => cut(cut(cut(cut(r, 0, x, 1), 0, x + TILE, -1), 1, z, 1), 1, z + TILE, -1);
    const near = (r) => r.some((p) => p[0] > x - 1 && p[0] < x + TILE + 1) && trim(r).length > 2;
    const polys = outer.filter(near).map((o) => {
      const own = holes.filter((h) => inRing(h[0][0], h[0][1], o) && near(h)).map(trim).filter((h) => Math.abs(area(h)) > 4);
      return [trim(o), ...own].map((r) => r.flatMap((p) => [r1(p[0]), r1(p[1])]));
    }).filter(([o]) => Math.abs(area(o.flatMap((v, i) => (i % 2 ? [] : [[v, o[i + 1]]])))) > 30);
    if (!polys.length) continue;
    const plants = [];
    const every = Math.sqrt(perPlant);
    for (let j = 0; j * every < TILE; j++) for (let i = 0; i * every < TILE; i++) {
      const [gx, gz] = [Math.round(x / every) + i, Math.round(z / every) + j];
      const [px, pz] = [x + (i + hash(gx, gz * 3 + 1)) * every, z + (j + hash(gx * 5 + 2, gz)) * every];
      const c = Math.round((pz - Z0) / STEP) * NX + Math.round((px - X0) / STEP);
      if (px < X0 || px > X1 || pz < Z0 || pz > Z1 || field[c] > -2 || paved[c] < CLEAR || built[c] || lots[c] || hash(gx + 9, gz + 4) < 0.25) continue;
      plants.push(r1(px), r1(pz));
    }
    tiles.push({ x, z, polys, plants });
  }
  return tiles;
}

/** A house by its ground plan: square metres, and how many more of them within a short walk make a neighbourhood. */
const HOUSE_M2 = [60, 430];
const NEIGHBOURS = 7;
const WALK = 90;
/** The gardens reach so far from the last house; a gap between two houses twice `GAP` wide is garden too. */
const GARDEN = 13;
const GAP = 27;
const PER_GARDEN_PLANT = 150;

/** The ground of the neighbourhoods: round the houses and between them. The map draws the houses and the streets and nothing else, so each house stood on a
 *  patch of its own in a field of asphalt. */
export function homeLand() {
  const size = NX * NZ;
  const paved = new Float32Array(size).fill(99);
  const freeway = new Float32Array(size).fill(99);
  const ways = new Map();
  for (const f of files('chunks')) for (const w of json(f).ways) if (w.k === 'road') ways.set(`${w.id}@${w.pts[0]}`, w);
  for (const w of ways.values()) {
    const lanes = Math.max(1, Number(w.tags.lanes) || (DEFAULT_LANES[w.cls] ?? 2));
    stamp(paved, w.pts, w.cls === 'service' ? 3.4 : (lanes * LANE) / 2 + 3.2, CLEAR + STEP * 2);
    if (BESIDE[w.cls]) stamp(freeway, w.pts, (lanes * LANE) / 2 + 3, 30);
  }
  const built = new Uint8Array(size);
  const lots = new Uint8Array(size);
  const houses = new Map();
  for (const a of [...files('areas').flatMap((f) => json(f).areas), ...LOST_BUILDINGS]) {
    if (!['building', 'parking', 'water', 'golf', 'pitch'].includes(a.k)) continue;
    for (const p of a.polys) fill(a.k === 'building' ? built : lots, p.o);
    const m2 = Math.abs(area(a.polys[0].o));
    if (a.k !== 'building' || !/^(yes|house|detached|residential|semidetached_house|bungalow)$/.test(a.cls) || a.tags.name || a.tags.shop || a.tags.amenity || a.tags.office || a.tags.tourism) continue;
    if (m2 < HOUSE_M2[0] || m2 > HOUSE_M2[1] || Number(a.tags['building:levels'] ?? 1) > 2) continue;
    const o = a.polys[0].o;
    houses.set(a.id, { o, x: o.reduce((s, q) => s + q[0], 0) / o.length, z: o.reduce((s, q) => s + q[1], 0) / o.length });
  }
  const list = [...houses.values()];
  const near = new Float32Array(size).fill(99);
  let homes = 0;
  const round = new Map(list.map((h) => [h, list.filter((q) => q !== h && Math.hypot(q.x - h.x, q.z - h.z) < WALK)]));
  const home = new Set(list.filter((h) => round.get(h).length >= NEIGHBOURS));
  // the last row along a street has fewer round it: it belongs to the neighbourhood behind it
  for (const h of home) for (const q of round.get(h)) if (round.get(q).length >= NEIGHBOURS / 2) home.add(q);
  for (const h of list) {
    if (!home.has(h)) continue;
    homes++;
    stamp(near, [...h.o, h.o[0]], 0, GAP + STEP);
  }
  // out by GAP and back in by the rest: what lies between two houses closes up, and the edge keeps a garden's width
  const inside = new Float32Array(size);
  for (let c = 0; c < size; c++) inside[c] = near[c] < GAP && freeway[c] > 14 ? 999 : 0;
  const [A, B] = [STEP, STEP * Math.SQRT2];
  const pass = (c, ns) => { if (inside[c]) for (const [n, d] of ns) if (inside[n] + d < inside[c]) inside[c] = inside[n] + d; };
  for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const c = j * NX + i; pass(c, [[c - 1, A], [c - NX, A], [c - NX - 1, B], [c - NX + 1, B]]); }
  for (let j = NZ - 2; j > 0; j--) for (let i = NX - 2; i > 0; i--) { const c = j * NX + i; pass(c, [[c + 1, A], [c + NX, A], [c + NX + 1, B], [c + NX - 1, B]]); }
  const field = new Float32Array(size);
  for (let c = 0; c < size; c++) field[c] = GAP - GARDEN - inside[c];
  const tiles = tilesOf(field, paved, built, lots, PER_GARDEN_PLANT);
  tiles.homes = homes;
  return tiles;
}

/** A point on each open plain east of the freeway that nobody has built on or paved (looked at from above, one by one): the blocks between Paradise Road and
 *  the houses, the land behind Resorts World, the railway's, the corner before the Thomas & Mack Center. (What is the airport's own the airport lays.) */
export const PLAINS = [[1778, -2939], [2079, 422], [1412, 253], [370, -1980], [460, -3109], [565, -3074], [1144, -656], [2175, 351], [2275, 1421], [692, -3309], [1487, 1230], [2104, 1413], [312, -2282],
  // where the Wild Wild West stood on Tropicana Avenue until 2023
  [-1105, 1430],
  // south of the Beltway: either side of the Boulevard, behind the motels, round the outlets' last drives
  [-180, 6150], [-200, 6980], [140, 5980], [350, 5990], [390, 6250], [-420, 6350], [95, 6960], [190, 7070],
  // north of it: between the golf course, the railway and the Boulevard, and up by the freeway link
  [-204, 4660], [-91, 4310], [-418, 3331]];
/** A plain keeps this far from walls, from a landmark's own ground, and from pavement; its stones go back `OUT` of that, under the edges of what is laid beside it. */
const OPEN_WALL = 11;
const OPEN_HERO = 30;
const OPEN_PAVED = 5;
const OUT = 9;
const PER_OPEN_PLANT = 220;

/** The valley's buildings and car parks that reach over the edge of the hand-built ground: their middles are on the other side, so the downloads here do not have them. */
export function overTheEdge() {
  const out = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'data/metro')).filter((n) => /^c-?\d+_-?\d+\.json$/.test(n)).sort()) for (const a of areasOf(json(path.join(ROOT, 'data/metro', f)))) if (['building', 'parking', 'yard', 'pitch', 'grass', 'water'].includes(a.k) && a.polys[0].o.some(([x, z]) => x > X0 && x < X1 && z > Z0 && z < Z1 && onHandGround(x, z))) out.push(a);
  return out;
}

export { NX, NZ, STEP, X0, Z0, fill, outlines, simple };

/** Where nobody has built, paved or laid anything, square by square. */
export function freeGround(lost = LOST_GROUND) {
  const size = NX * NZ;
  const paved = new Float32Array(size).fill(99);
  const walls = new Float32Array(size).fill(99);
  const ways = new Map();
  for (const f of [...files('chunks'), path.join(ROOT, 'data/street/seam.json')]) for (const w of json(f).ways) if (w.k === 'road' || w.k === 'rail') ways.set(`${w.id}@${w.pts[0]}`, w);
  for (const w of ways.values()) stamp(paved, w.pts, w.k === 'rail' ? 1.5 : w.cls.startsWith('service') ? 3.4 : (Math.max(1, Number(w.tags.lanes) || (DEFAULT_LANES[w.cls] ?? 2)) * LANE) / 2 + 3.2, CLEAR + STEP * 2);
  const built = new Uint8Array(size);
  const lots = new Uint8Array(size);
  const own = ['forecourts', 'forecourts-downtown', 'forecourts-south', 'forecourts-airport'].flatMap((f) => json(path.join(ROOT, 'data/street', `${f}.json`))).map(forecourtArea);
  const areas = new Map([...files('areas').flatMap((f) => json(f).areas), ...own, ...ADDED_LOTS, ...ADDED_LAWNS, ...SHOP_YARDS, ...lost, ...overTheEdge()].map((a) => [a.id, a]));
  for (const a of areas.values()) for (const p of a.polys) {
    const wall = a.k === 'building' || a.k === 'part';
    fill(wall ? built : lots, p.o);
    if (wall) stamp(walls, [...p.o, p.o[0]], ownsGround(a.id) ? OPEN_HERO - OPEN_WALL : 0, OPEN_WALL + 1);
  }
  fill(lots, json(path.join(ROOT, 'data/osm/airport.json')).boundary);
  fill(built, SPHERE_ASPHALT);
  stamp(walls, [...SPHERE_ASPHALT, SPHERE_ASPHALT[0]], 0, OPEN_WALL + 1);
  const free = (c) => paved[c] > OPEN_PAVED && walls[c] > OPEN_WALL && !built[c] && !lots[c] && onHandGround(X0 + (c % NX) * STEP, Z0 + Math.floor(c / NX) * STEP);
  return { size, paved, walls, built, lots, free };
}

/** The plains the map leaves blank: from each point as far as the ground is free. */
export function openLand(points = [...PLAINS, ...LOST_PLAINS], lost = LOST_GROUND) {
  const { size, paved, built, lots, free } = freeGround(lost);
  const field = new Float32Array(size).fill(99);
  const seen = new Uint8Array(size);
  const R = Math.ceil((OUT + STEP) / STEP);
  for (const [px, pz] of points) {
    // the free point nearest the one named
    let [from, best] = [-1, 60];
    for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) {
      const c = (Math.round((pz - Z0) / STEP) + j) * NX + Math.round((px - X0) / STEP) + i;
      const d = Math.hypot(i, j) * STEP;
      if (d < best && free(c)) [from, best] = [c, d];
    }
    if (from < 0) throw new Error(`no open ground at ${px},${pz}`);
    if (seen[from]) continue;
    const cells = [from];
    seen[from] = 1;
    for (let k = 0; k < cells.length; k++) {
      const c = cells[k];
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) field[c + j * NX + i] = Math.min(field[c + j * NX + i], Math.hypot(i, j) * STEP - OUT);
      for (const n of [c - 1, c + 1, c - NX, c + NX]) if (!seen[n] && free(n)) { seen[n] = 1; cells.push(n); }
    }
  }
  return tilesOf(field, paved, built, lots, PER_OPEN_PLANT);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [file, make] of [[LAND, freewayLand], [HOMES, homeLand], [OPEN, openLand]]) {
  const tiles = make();
  const text = `[\n${tiles.map((t) => JSON.stringify(t)).join(',\n')}\n]\n`;
  if (process.argv.includes('--check')) { if (fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== text) { console.error(`${path.basename(file)} is out of date`); process.exit(1); } }
  else fs.writeFileSync(file, text);
  console.log(`${tiles.length} tiles, ${tiles.reduce((s, t) => s + t.polys.length, 0)} pieces, ${tiles.reduce((s, t) => s + t.plants.length / 2, 0)} plants, ${Math.round(text.length / 1024)} KB${tiles.homes ? `, ${tiles.homes} houses` : ''}`);
  }
}
