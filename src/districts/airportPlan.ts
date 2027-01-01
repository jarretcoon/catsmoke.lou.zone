// Harry Reid International Airport on the true-size map, as plain numbers (no three.js: checks/unit/airport.test.mjs reads it in Node). The
// positions are OpenStreetMap's (data/osm/airport.json from scripts/airport-bake.mjs, and the area and road chunks); world metres, x east, z south.
import type { Chunk } from '../world/roadGen.ts';
import { SUNK_PROFILE, SUNK_Z } from '../world/tunnelLevels.ts';

export type Pt = [number, number];

export interface AirportData {
  boundary: Pt[];
  runways: { ends: string[]; a: Pt; b: Pt; width: number }[];
  taxiways: { w: number; lane: number; pts: Pt[] }[];
  aprons: Pt[][];
  stopways: { w: number; pts: Pt[] }[];
  helipads: Pt[];
  portals: { at: Pt; out: Pt; lanes: number }[];
  jetBridges: Pt[][];
  stands: { ref: string; pts: Pt[] }[];
}

export interface Box {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export interface Tile extends Box {
  id: string;
}

const grid = (name: string, xs: readonly number[], zs: readonly number[], skip: (b: Box) => boolean = () => false): Tile[] =>
  zs.slice(1).flatMap((z1, j) => xs.slice(1).map((x1, i) => ({ id: `${name}-${i + 1}-${j + 1}`, x0: xs[i], x1, z0: zs[j], z1 }))).filter((t) => !skip(t));

/** The airfield and the ground round it, from the fence on the Boulevard to the cargo ramp, Tropicana Avenue to past Sunset Road. */
export const GROUND_TILES: readonly Tile[] = grid('airport-ground', [0, 1300, 2600, 3800, 4900], [1450, 2900, 4300, 5750]);

/** The roads between the Strip's own road tiles (stripTiles.ts, S1) and the terminals. West of x 1,300 and north of S1's edge (z 2,300) is stripRoads'. */
export const ROAD_TILES: readonly Tile[] = [
  ...grid('airport-roads-n', [1300, 2200, 3150, 4100], [1450, 2300]),
  ...grid('airport-roads', [440, 1300, 2200, 3150, 4100], [2300, 3165, 4030, 4900]),
  ...grid('airport-roads-s', [1300, 2200, 3150], [4900, 5700]),
  // round the Rent-A-Car Center on Gilespie Street (the airport shuttle goes there)
  ...grid('airport-roads-rac', [440, 1300], [4900, 5700, 6600]),
  // the town east of the airport and south of it, out to where the map data ends
  ...grid('town-roads-n', [2200, 3150], [0, 600]),
  ...grid('town-roads-ne', [3150, 4100, 4850], [0, 600, 1450]),
  ...grid('town-roads-e', [4100, 4850], [1450, 2300, 3165, 4030, 4900]),
  ...grid('town-roads-se', [3150, 4100, 4850], [4900, 5700]),
  // and round the Rent-A-Car Center: its houses and warehouses go on for a few blocks more
  ...grid('town-roads-s', [1300, 1700], [5700, 6600]),
  ...grid('town-roads-sw', [440, 1300, 1700], [6600, 6900]),
  // Paradise Road and what crosses it, from Tropicana Avenue up past the convention center: Harmon, Flamingo, Twain, Sands, Desert Inn, and UNLV's streets
  ...grid('east-roads', [1300, 2200, 3150], [600, 1450]),
  ...grid('east-roads-n', [1300, 2200], [-2200, -1420, -500, 600]),
];

/** The blocks east of the Strip's that strip.district.ts lays the same way: along Paradise Road, the university, and the convention center's two
 *  great car parks, which reach past the Strip's own blocks. (Each block is laid with asphalt from edge to edge: no wider than what is mapped in it.) */
export const EAST_BLOCKS: Readonly<Record<'paradise' | 'unlv' | 'bronze' | 'orange', Box>> = { bronze: { x0: 1950, x1: 2226, z0: -1450, z1: -1330 }, orange: { x0: 1950, x1: 2392, z0: -1838, z1: -1620 }, paradise: { x0: 1300, x1: 2200, z0: -900, z1: 1450 }, unlv: { x0: 2200, x1: 3150, z0: 395, z1: 1450 } };
export const inEastBlocks = (x: number, z: number): boolean => Object.values(EAST_BLOCKS).some((q) => x >= q.x0 && x < q.x1 && z >= q.z0 && z < q.z1);

/** S1 (x -460 to 440 from z 2,300 to the Beltway) and the strip's blocks (west of x 1,300, north of z 3,150; from Encore up to the Sahara west of x 1,950) lay their own ground cover. */
export const ownedByOthers = (x: number, z: number): boolean => (z >= 2300 && z < 5700 && x >= -460 && x < 440) || (x < 1300 && z < 3150) || (x < 1950 && z < -900) || inEastBlocks(x, z);

export const inBox = (b: Box, x: number, z: number): boolean => x >= b.x0 && x < b.x1 && z >= b.z0 && z < b.z1;

export function inRing(x: number, z: number, r: readonly Pt[]): boolean {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[i];
    const [bx, bz] = r[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}

/** The part of a ring inside a box (Sutherland and Hodgman; a concave ring may keep edges along the box's side, which draw nothing). */
export function clipRing(ring: readonly Pt[], b: Box): Pt[] {
  let out = ring.slice() as Pt[];
  const edges: [0 | 1, number, number][] = [[0, b.x0, 1], [0, b.x1, -1], [1, b.z0, 1], [1, b.z1, -1]];
  for (const [axis, at, sign] of edges) {
    const from = out;
    out = [];
    for (let i = 0; i < from.length; i++) {
      const p = from[i];
      const q = from[(i + 1) % from.length];
      const pin = (p[axis] - at) * sign >= 0;
      const qin = (q[axis] - at) * sign >= 0;
      if (pin) out.push(p);
      if (pin !== qin) {
        const t = (at - p[axis]) / (q[axis] - p[axis]);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    if (out.length < 3) return [];
  }
  return out;
}

export interface Seg {
  a: Pt;
  b: Pt;
}

/** A polyline as pieces no longer than `step`, so each belongs to one tile by its middle. */
export function pieces(pts: readonly Pt[], step: number): Seg[] {
  const out: Seg[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1];
    const [bx, bz] = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 0; k < n; k++) out.push({ a: [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n], b: [ax + ((bx - ax) * (k + 1)) / n, az + ((bz - az) * (k + 1)) / n] });
  }
  return out;
}

export const midOf = (s: Seg): Pt => [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2];

// ---------------------------------------------------------------- roads

type Way = Chunk['ways'][number];

/** The Airport Connector's long tunnel under the runways, as the map tags it. */
export const isConnectorTunnel = (w: Way): boolean => w.tags.tunnel === 'yes' && w.cls === 'motorway' && w.tags.name === 'Airport Connector';

/** A service road on the airfield's side of the fence: nobody drives there, the ground tiles draw it. */
export const isAirside = (w: Way, boundary: readonly Pt[]): boolean => w.cls === 'service' && insideOf(boundary)(...(w.pts[w.pts.length >> 1] as Pt));

const testers = new WeakMap<readonly Pt[], (x: number, z: number) => boolean>();
/** `inRing` for one ring that many points are asked about: most of them lie outside its box, and that is told without walking round it. */
export function insideOf(r: readonly Pt[]): (x: number, z: number) => boolean {
  let test = testers.get(r);
  if (test) return test;
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const [x, z] of r) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  }
  testers.set(r, (test = (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1 && inRing(x, z, r)));
  return test;
}

/** The Vegas Loop's tubes under the convention center and out to Encore, Resorts World and the Westgate: 30 ft down and shut to all but its own cars, so
 *  they are no road up here (laid flat, one ran clean through the Central Hall). */
export const isLoopTube = (w: Way): boolean => w.tags.ref === 'Loop' && w.tags.tunnel === 'yes' && Number(w.tags.layer) < 0;

/** The connector where it runs below ground (world/airportTunnel.ts): the bores and the ramps down to them. */
const isSunk = (w: Way): boolean => w.cls === 'motorway' && w.tags.name === 'Airport Connector' && w.pts.some(([x, z]) => x > 2300 && x < 2700 && z > SUNK_Z[0] && z < SUNK_Z[3]);

/** Two freeway links leave the connector right beside its south ramps: moved a few yards out, so that the ramps' walls fit between. */
const ASIDE: Record<number, (pts: Pt[]) => Pt[]> = {
  172605740: (pts) => pts.map(([x, z]): Pt => (z > 4825 && z < 4880 ? [x - 4.5, z] : [x, z])),
  1409363041: (pts) => (pts.length === 2 ? [pts[0], [2393.5, 4884], pts[1]] : pts),
};

/** `w` with those links' points moved, and on the sunk stretch a node wherever the grade changes, the depth tag and no lamps. */
function sunken(w: Way): Way {
  const moved = ASIDE[w.id]?.(w.pts);
  if (moved) w = { ...w, pts: moved, nodes: moved.length === w.nodes.length ? w.nodes : [w.nodes[0], -w.id * 10, w.nodes[w.nodes.length - 1]] };
  if (!isSunk(w)) return w;
  const pts: Pt[] = [w.pts[0]];
  const nodes = [w.nodes[0]];
  for (let i = 1; i < w.pts.length; i++) {
    const [ax, az] = w.pts[i - 1];
    const [bx, bz] = w.pts[i];
    for (const z of SUNK_Z.filter((s) => s > Math.min(az, bz) + 0.5 && s < Math.max(az, bz) - 0.5).sort((p, q) => (bz > az ? p - q : q - p))) {
      pts.push([ax + ((bx - ax) * (z - az)) / (bz - az), z]);
      nodes.push(-w.id * 10 - nodes.length);
    }
    pts.push(w.pts[i]);
    nodes.push(w.nodes[i]);
  }
  const { tunnel: _t, covered: _c, layer: _l, lit: _i, ...tags } = w.tags;
  return { ...w, pts, nodes, tags: { ...tags, sunk: SUNK_PROFILE } };
}

/**
 * The bridges that are bridges here too: south of the airfield, where Gilespie Street, Pilot Road, Grier Drive and the railway go over the Beltway and the
 * Airport Connector, and the interchange between the terminals. Laid flat they ran across the freeway's own lanes (12-28). The terminals' decks stay at
 * grade, for their doors and curbs are; so do Sunset Road over the connector's tunnel (it goes under by itself), and the ramp to the Beltway that ends in
 * the tiles past the edge (edgePlan.ts, atGrade).
 */
export const isOverpass = (w: Way): boolean => {
  if (!w.tags.bridge || w.id === BELTWAY_RAMP) return false;
  const [x, z] = w.pts[w.pts.length >> 1];
  return z > 4900 || (x > 2400 && x < 2720 && z > 2800 && z < 3560);
};
const BELTWAY_RAMP = 549264013;

/**
 * The road chunks as the airport's road tiles read them. The ground lies over a cutting, and the terminals' doors are at grade, so every short
 * underpass and every bridge but the overpasses (isOverpass) is laid flat, where a car can use it. The Airport Connector is the one road that
 * goes under: it is laid at its depth.
 */
export function flatRoads(sets: readonly Chunk[], boundary: readonly Pt[]): Chunk[] {
  return sets.map((c) => ({
    ...c,
    ways: c.ways
      // (nor the emergency crossovers between the bores, down there)
      .filter((w) => !(w.k === 'road' && (isAirside(w, boundary) || isLoopTube(w) || (w.tags.tunnel === 'yes' && w.tags.service === 'emergency_access'))))
      .map((way) => {
        const w = sunken(way);
        if (isOverpass(w)) return w;
        if (!('tunnel' in w.tags) && !('cutting' in w.tags) && !('bridge' in w.tags) && !('layer' in w.tags)) return w;
        const { tunnel: _t, cutting: _c, bridge: _b, layer: _l, ...tags } = w.tags;
        return { ...w, tags };
      }),
  }));
}

const HALF: Record<string, number> = { motorway: 7, motorway_link: 4, trunk: 8, primary: 9, primary_link: 4, secondary: 7, secondary_link: 4, tertiary: 6, tertiary_link: 4, residential: 5, unclassified: 5 };
/** Half the paved width of a public road, metres (near enough to open the fence where one passes); null for a service road, whose gate stays shut. */
export function halfRoad(w: Way): number | null {
  const half = HALF[w.cls];
  if (half === undefined || w.k !== 'road') return null;
  const lanes = Number(w.tags.lanes);
  return lanes ? Math.max(half, lanes * 1.9) : half;
}

function nearSeg(x: number, z: number, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}

/**
 * The fence along the field's edge, in runs of at most 4 m. It opens where a public road passes through and stops at a building that stands on
 * the line (the building is the wall there).
 */
export function fenceRuns(boundary: readonly Pt[], ways: readonly Way[], walls: readonly (readonly Pt[])[]): Seg[] {
  const line = pieces([...boundary, boundary[0]], 4);
  // the roads by the square, of the squares the line passes only: thousands of pieces against thousands otherwise
  type Road = { a: Pt; b: Pt; half: number };
  const at = (v: number): number => Math.floor(v / 60);
  const roads = new Map<string, Road[]>(line.map((s) => [`${at(midOf(s)[0])} ${at(midOf(s)[1])}`, []]));
  for (const w of ways) {
    const half = halfRoad(w);
    if (half === null) continue;
    const reach = half + 3;
    for (let i = 1; i < w.pts.length; i++) {
      const [a, b] = [w.pts[i - 1] as Pt, w.pts[i] as Pt];
      for (let cx = at(Math.min(a[0], b[0]) - reach); cx <= at(Math.max(a[0], b[0]) + reach); cx++) for (let cz = at(Math.min(a[1], b[1]) - reach); cz <= at(Math.max(a[1], b[1]) + reach); cz++) roads.get(`${cx} ${cz}`)?.push({ a, b, half });
    }
  }
  const edges = walls.flatMap((r) => r.map((p, i) => ({ a: p, b: r[(i + 1) % r.length] })));
  return pieces([...boundary, boundary[0]], 4).filter((s) => {
    const [x, z] = midOf(s);
    const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
    if (roads.get(`${at(x)} ${at(z)}`)!.some((r) => nearSeg(x, z, r.a, r.b) < r.half + len / 2 + 0.5)) return false;
    return !edges.some((e) => nearSeg(x, z, e.a, e.b) < 1.2) && !walls.some((r) => inRing(x, z, r));
  });
}

// ---------------------------------------------------------------- runway paint

export interface Stripe {
  /** Middle, unit direction along it, length and width. */
  x: number;
  z: number;
  dx: number;
  dz: number;
  len: number;
  w: number;
}

export interface Numeral {
  text: string;
  /** Middle of the number; (dx, dz) is the way a pilot landing on it looks. */
  x: number;
  z: number;
  dx: number;
  dz: number;
}

/** A runway's white paint: side stripes, a dashed centre line, at each end the threshold bars, the number, the aiming point and touchdown bars. */
export function runwayPaint(r: AirportData['runways'][number]): { stripes: Stripe[]; numbers: Numeral[] } {
  const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
  const dx = (r.b[0] - r.a[0]) / len;
  const dz = (r.b[1] - r.a[1]) / len;
  const stripes: Stripe[] = [];
  const numbers: Numeral[] = [];
  const put = (along: number, off: number, l: number, w: number, from: Pt = r.a, ux = dx, uz = dz): void => {
    const s = along + l / 2;
    stripes.push({ x: from[0] + ux * s - uz * off, z: from[1] + uz * s + ux * off, dx: ux, dz: uz, len: l, w });
  };
  for (const side of [-1, 1]) for (let s = 0; s < len - 1; s += 60) put(s, side * (r.width / 2 - 1.2), Math.min(60, len - s), 0.9);
  for (let s = 130; s + 30 < len - 130; s += 50) put(s, 0, 30, 0.9);
  r.ends.slice(0, 2).forEach((text, end) => {
    const from = end === 0 ? r.a : r.b;
    const ux = end === 0 ? dx : -dx;
    const uz = end === 0 ? dz : -dz;
    for (let i = 0; i < 6; i++) for (const side of [-1, 1]) put(6, side * (3 + i * 3), 45, 1.7, from, ux, uz);
    numbers.push({ text, x: from[0] + ux * 80, z: from[1] + uz * 80, dx: ux, dz: uz });
    for (const side of [-1, 1]) {
      put(300, side * (r.width * 0.24), 45, 8, from, ux, uz);
      for (const s of [150, 450, 600]) for (let i = 0; i < (s < 500 ? 2 : 1); i++) put(s, side * (r.width * 0.2 + i * 3.4), 22, 1.8, from, ux, uz);
    }
  });
  return { stripes, numbers };
}

/** A number from 0 to 1 that depends only on where. */
export function chance(x: number, z: number, salt = 0): number {
  let h = Math.imul(Math.round(x * 10) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(z * 10) + salt * 7919, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------- the west side: Signature, the hangars, Maverick

export const SIGNATURE_ID = 'way/276437574';
export const SIGNATURE_CANOPY_ID = 'way/276437575';
export const MAVERICK_ID = 'way/276437576';
/** The hangars on the west fence, with their outlines' heights when the map gives none. */
export const HANGAR_IDS = ['way/172577644', 'way/172577645', 'way/172577647', 'way/172577648', 'way/457939133'] as const;
/** The Signature ramp: the part of the west apron the business jets park on. */
export const RAMP_BOX: Box = { x0: 70, x1: 430, z0: 3400, z1: 3840 };

export interface Parked {
  x: number;
  z: number;
  yaw: number;
  scale: number;
  /** Which stripe colour. */
  paint: number;
}

/** The pads of `box` that a helicopter stands on (this share of them), all much the same way round. */
export function helisOn(pads: readonly Pt[], box: Box, share: number): Parked[] {
  return pads.filter(([x, z]) => inBox(box, x, z) && chance(x, z, 7) < share).map(([x, z]) => ({ x, z, yaw: -Math.PI / 2 + (chance(x, z, 8) - 0.5) * 0.5, scale: 1, paint: 0 }));
}

/** The rows of the ramp come in pairs, tail to tail, so that every nose looks into a wide lane. */
const ROWS = { first: 20, tails: 30, lane: 62 } as const;
/** The masts of the ramp's floodlights, between two tails. */
export const RAMP_MASTS: readonly Pt[] = [[139, 3803], [275, 3527], [105, 3711]];
/** Business jets in rows on the ramp: on the apron, clear of every building by a wing's length, and not every spot taken. */
export function rampJets(apron: readonly (readonly Pt[])[], buildings: readonly (readonly Pt[])[]): Parked[] {
  const out: Parked[] = [];
  // (of all the buildings round the airport only those by the ramp, and of the aprons only the ones it lies on: every spot asks each of them)
  const by = (ring: readonly Pt[]): boolean => {
    const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
    return Math.max(...xs) > RAMP_BOX.x0 - 40 && Math.min(...xs) < RAMP_BOX.x1 + 40 && Math.max(...zs) > RAMP_BOX.z0 - 40 && Math.min(...zs) < RAMP_BOX.z1 + 40;
  };
  apron = apron.filter(by);
  buildings = buildings.filter(by);
  const clear = (x: number, z: number, r: number): boolean => {
    if (!apron.some((a) => inRing(x, z, a))) return false;
    for (let k = 0; k < 8; k++) if (!apron.some((a) => inRing(x + Math.cos((k / 8) * 6.2832) * r, z + Math.sin((k / 8) * 6.2832) * r, a))) return false;
    return !buildings.some((ring) => inRing(x, z, ring) || ring.some((p, i) => nearSeg(x, z, p, ring[(i + 1) % ring.length]) < r + 4));
  };
  for (let row = 0, z = RAMP_BOX.z0 + ROWS.first; z < RAMP_BOX.z1; z += row % 2 ? ROWS.lane : ROWS.tails, row++) {
    for (let x = RAMP_BOX.x0 + 18; x < RAMP_BOX.x1; x += 34) {
      const u = chance(x, z);
      const scale = 0.85 + chance(x, z, 1) * 0.35;
      const px = x + (chance(x, z, 2) - 0.5) * 5;
      const pz = z + (chance(x, z, 3) - 0.5) * 4;
      if (u < 0.28 || !clear(px, pz, 14 * scale)) continue;
      out.push({ x: px, z: pz, yaw: (row % 2 ? 0 : Math.PI) + (chance(x, z, 4) - 0.5) * 0.3, scale, paint: Math.floor(chance(x, z, 5) * 4) });
    }
  }
  return out;
}

// ---------------------------------------------------------------- the terminals and what stands round them

/** The control tower (2016, 352 ft): OpenStreetMap has no outline of it. */
export const TOWER: Pt = [2800, 3323];
/** The mapped outline of the tower's shaft (109 m): buildTower draws it, so it is not also walled up as a shed. */
export const TOWER_ID = 'way/340018195';

export interface Landmark {
  style: 't1' | 't3' | 'concourse' | 'garage' | 'stone';
  height: number;
  /** Written on its longest front; `face` is a point that front looks towards. */
  sign?: string;
  face?: Pt;
  /** The middle of an end wall that is one big window. */
  window?: Pt;
}
export const LANDMARKS: Readonly<Record<string, Landmark>> = {
  'way/543168097': { style: 't1', height: 19, sign: 'TERMINAL 1', face: [2075, 3330] },
  'way/18544876': { style: 'concourse', height: 12, sign: 'A GATES', face: [1750, 3000] },
  'way/543168103': { style: 'concourse', height: 12, sign: 'B GATES', face: [1873, 3800] },
  'way/18545080': { style: 'concourse', height: 13, sign: 'C GATES', face: [2600, 3450] },
  'way/143887543': { style: 'concourse', height: 16, sign: 'D GATES', face: [3150, 3400] },
  'way/143878600': { style: 't3', height: 22, sign: 'TERMINAL 3', face: [3200, 3000], window: [2984.5, 3158.5] },
  'way/142900604': { style: 'garage', height: 24, sign: 'TERMINAL 3 PARKING', face: [3204, 3150] },
  'way/111339177': { style: 'garage', height: 19, sign: 'TERMINAL 1 PARKING', face: [2100, 3300] },
  'way/111394030': { style: 'garage', height: 20 },
  'way/340018196': { style: 'stone', height: 19 }, // the building at the foot of the tower
};
/** An outline the map holds twice (it is way/111394030 with a corner more). */
export const DOUBLED = 'way/372750765';

/** Whether a road passes here (a building drawn over it keeps clear underneath). Every road of the chunks, the field's service roads too. */
export function passageOf(ways: readonly Way[]): (x: number, z: number, more?: number) => boolean {
  const cells = new Map<number, { a: Pt; b: Pt; half: number }[]>();
  const key = (i: number, j: number): number => i * 10000 + j;
  for (const w of ways) {
    if (w.k !== 'road' || isConnectorTunnel(w) || w.tags.tunnel === 'yes') continue;
    const half = halfRoad(w) ?? 3;
    for (const s of pieces(w.pts as Pt[], 20)) {
      for (let i = Math.floor((Math.min(s.a[0], s.b[0]) - 12) / 40); i <= Math.floor((Math.max(s.a[0], s.b[0]) + 12) / 40); i++) {
        for (let j = Math.floor((Math.min(s.a[1], s.b[1]) - 12) / 40); j <= Math.floor((Math.max(s.a[1], s.b[1]) + 12) / 40); j++) {
          let list = cells.get(key(i, j));
          if (!list) cells.set(key(i, j), (list = []));
          list.push({ a: s.a, b: s.b, half });
        }
      }
    }
  }
  return (x, z, more = 0.8) => (cells.get(key(Math.floor(x / 40), Math.floor(z / 40))) ?? []).some((r) => nearSeg(x, z, r.a, r.b) < r.half + more);
}

export interface Airliner {
  /** Where the nose wheel stands, and the way the nose points. */
  x: number;
  z: number;
  dx: number;
  dz: number;
  /** Whose it is (airliner.ts `LIVERIES`): 0 is Southwest. */
  paint: number;
}

const nearRings = (x: number, z: number, rings: readonly (readonly Pt[])[]): number => Math.min(...rings.map((r) => (inRing(x, z, r) ? 0 : Math.min(...r.map((p, i) => nearSeg(x, z, p, r[(i + 1) % r.length]))))));

/** Who flies from this gate: Southwest from C and most of B, Allegiant and Spirit from A, Delta, American and United from D, and Terminal 3's four from E. */
function airlineAt(ref: string, u: number): number {
  const one = (list: readonly number[]): number => list[Math.floor(u * list.length)];
  if (/^C/.test(ref)) return 0;
  if (/^B/.test(ref)) return one([0, 0, 0, 5]);
  if (/^A/.test(ref)) return one([5, 4, 0, 4, 5]);
  if (/^D/.test(ref)) return one([1, 2, 3, 1, 2, 3, 4]);
  if (/^E/.test(ref)) return one([6, 7, 8, 9, 6]);
  return one([3, 1, 2, 6, 8, 7]);
}

/** An airliner at the end of a gate's parking line, the end by the building; not one on top of another, and not every gate taken. */
export function parkedAirliners(stands: AirportData['stands'], buildings: readonly (readonly Pt[])[]): Airliner[] {
  const out: Airliner[] = [];
  const middle = (p: Airliner): Pt => [p.x - p.dx * 16, p.z - p.dz * 16];
  const kept: Pt = [1762.5, 3076]; // stand A20, for the jet that flies him over the Strip (src/realMap/stripFlight.ts)
  for (const s of [...stands].sort((a, b) => (a.ref < b.ref ? -1 : 1) || a.pts[0][0] - b.pts[0][0])) {
    const [first, last] = [s.pts[0], s.pts[s.pts.length - 1]];
    const atLast = nearRings(last[0], last[1], buildings) <= nearRings(first[0], first[1], buildings);
    const nose = atLast ? last : first;
    const back = atLast ? s.pts[s.pts.length - 2] : s.pts[1];
    const len = Math.hypot(nose[0] - back[0], nose[1] - back[1]) || 1;
    const u = chance(nose[0], nose[1]);
    const p: Airliner = { x: nose[0], z: nose[1], dx: (nose[0] - back[0]) / len, dz: (nose[1] - back[1]) / len, paint: airlineAt(s.ref, u) };
    if (chance(nose[0], nose[1], 1) < 0.2) continue;
    const [mx, mz] = middle(p);
    if ([0, 12, 24, 34].some((d) => nearRings(p.x - p.dx * d, p.z - p.dz * d, buildings) < 4)) continue;
    if (Math.hypot(kept[0] - mx, kept[1] - mz) < 40) continue;
    if (out.some((q) => Math.hypot(middle(q)[0] - mx, middle(q)[1] - mz) < 36)) continue;
    out.push(p);
  }
  return out;
}

export type PavedKind = 'apron' | 'walk' | 'gravel';
export interface Paved {
  kind: PavedKind;
  ring: Pt[];
}
const paved = (kind: PavedKind, ...n: number[]): Paved => ({ kind, ring: Array.from({ length: n.length / 2 }, (_, i): Pt => [n[2 * i], n[2 * i + 1]]) });
/**
 * What is not sand round the terminals (traced on a plan of the mapped taxiways, roads and buildings; the map has aprons only at the D and Terminal 3
 * gates): concrete apron from the gates out to the taxiways, sidewalk and plaza from the roads to the walls, gravel beds inside the road loops.
 * Roads and buildings lie over it all.
 */
export const PAVED: readonly Paved[] = [
  // the A, B and C gates
  paved('apron', 1524, 2978, 1820, 2978, 1903, 3078, 1909, 3191, 1855, 3357, 1909, 3445, 2033, 3463, 2145, 3469, 2258, 3617, 2329, 3617, 2436, 3653, 2518, 3818, 2518, 4032, 2282, 4032, 2163, 3783, 2057, 3570, 1950, 3670, 1784, 3706, 1630, 3629, 1536, 3499, 1524, 3333),
  // the D gates and Terminal 3's
  paved('apron', 2785, 3511, 2921, 3398, 3347, 3398, 3578, 3546, 3578, 4032, 3407, 4037, 3146, 3848, 2897, 4037, 2785, 4032),
  paved('apron', 2820, 3209, 3637, 3209, 3637, 3499, 3513, 3499, 3406, 3380, 2939, 3366, 2820, 3351),
  // the service yard between Terminal 1 and the road out
  paved('apron', 2163, 3469, 2258, 3463, 2353, 3481, 2518, 3487, 2566, 3582, 2542, 3664, 2436, 3653, 2329, 3617, 2258, 3617),
  // Terminal 1's land side
  paved('walk', 1914, 3078, 1962, 2942, 2057, 2918, 2317, 3090, 2388, 3297, 2376, 3357, 2258, 3463, 2145, 3467, 2057, 3416, 1997, 3250),
  // Terminal 3's, and round its garage
  paved('walk', 2803, 3090, 3726, 3090, 3726, 3155, 3578, 3155, 3578, 3209, 2874, 3209, 2874, 3155, 2803, 3155),
  paved('walk', 3028, 2954, 3466, 2954, 3466, 3090, 3028, 3090),
  // the beds inside the road loops
  paved('gravel', 2536, 2960, 2755, 2960, 2767, 3096, 2637, 3138, 2548, 3102),
  paved('gravel', 1997, 2948, 2057, 2936, 2199, 3049, 2145, 3075, 2057, 3049),
  paved('gravel', 2785, 2954, 3016, 2954, 3016, 3031, 2797, 3031),
  paved('gravel', 2560, 3179, 2684, 3161, 2732, 3191, 2566, 3297),
  paved('gravel', 2329, 3084, 2400, 3096, 2483, 3274, 2424, 3286),
];

export interface Plant {
  x: number;
  z: number;
  /** A palm, or a shrub of this reach (m). */
  palm: boolean;
  r: number;
  seed: number;
}
/** East and south of the field the map has the buildings and the streets and next to nothing of the ground between (`yardsOf`). */
export const bareGround = (x: number, z: number): boolean => x > 3150 || (x > 2200 && z < 660) || (x > 1300 && z > 4850);

/** A footprint's rectangle along its longest wall, `pad` metres out on every side. */
export function padRing(ring: readonly Pt[], pad: number): Pt[] {
  let [ux, uz, best] = [1, 0, 0];
  ring.forEach(([x, z], i) => {
    const [a, b] = ring[(i + 1) % ring.length];
    const len = Math.hypot(a - x, b - z);
    if (len > best) [ux, uz, best] = [(a - x) / len, (b - z) / len, len];
  });
  const us = ring.map(([x, z]) => x * ux + z * uz);
  const vs = ring.map(([x, z]) => z * ux - x * uz);
  const [u0, u1, v0, v1] = [Math.min(...us) - pad, Math.max(...us) + pad, Math.min(...vs) - pad, Math.max(...vs) + pad];
  return ([[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as Pt[]).map(([u, v]): Pt => [u * ux - v * uz, u * uz + v * ux]);
}

/**
 * The ground round those buildings: the concrete lot round a big one (a warehouse, a shop, a block of flats), and in front of and behind a house
 * a few shrubs and now and then a palm. None where `taken` says a road or a building is.
 */
export function yardsOf(buildings: readonly { ring: readonly Pt[]; size: number; house: boolean }[], taken: (x: number, z: number, r: number) => boolean): { pads: Pt[][]; plants: Plant[] } {
  const pads: Pt[][] = [];
  const plants: Plant[] = [];
  for (const { ring, size, house } of buildings) {
    if (!bareGround(...ring[0])) continue;
    if (size >= 500 && !house) {
      pads.push(padRing(ring, 7));
      continue;
    }
    padRing(ring, 2.2).forEach(([x, z], i) => {
      const u = chance(x, z, 11 + i);
      if (u > 0.55 || taken(x, z, u < 0.08 ? 2.5 : 1.2)) return;
      plants.push({ x, z, palm: u < 0.08, r: 0.5 + chance(x, z, 4) * 0.7, seed: Math.floor(chance(x, z, 5) * 100000) });
    });
  }
  return { pads, plants };
}

/** What grows in the gravel beds: palms and low shrubs, none where `taken` says a road or a building is. */
export function bedPlants(beds: readonly Paved[], taken: (x: number, z: number, r: number) => boolean): Plant[] {
  const out: Plant[] = [];
  for (const b of beds) {
    if (b.kind !== 'gravel') continue;
    const xs = b.ring.map((p) => p[0]);
    const zs = b.ring.map((p) => p[1]);
    for (let gx = Math.min(...xs); gx < Math.max(...xs); gx += 7) {
      for (let gz = Math.min(...zs); gz < Math.max(...zs); gz += 7) {
        const [x, z] = [gx + chance(gx, gz, 1) * 5, gz + chance(gx, gz, 2) * 5];
        const u = chance(gx, gz, 3);
        if (u > 0.6 || !inRing(x, z, b.ring) || taken(x, z, u < 0.1 ? 2.5 : 1.5)) continue;
        out.push({ x, z, palm: u < 0.1, r: 0.5 + chance(gx, gz, 4) * 0.8, seed: Math.floor(chance(gx, gz, 5) * 100000) });
      }
    }
  }
  return out;
}
