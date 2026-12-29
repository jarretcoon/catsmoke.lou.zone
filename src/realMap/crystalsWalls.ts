// What is solid inside The Shops at Crystals, from its plan (crystalsHallFacts.ts). Hardly a wall there runs along an axis, so there are two kinds:
// `crystalsWalls` are the walls Lou walks into, exactly where they are drawn (world/raisedRoads.ts), and `crystalsBoxes` are boxes a little behind them that
// hold the camera, and the floor of Level 2. Pure numbers, metres from the middle of the great hall; the test walks through them.
import {
  ESCALATOR,
  ESCALATORS,
  FRONTS,
  HALL,
  LEVEL_2,
  PLACE_DOOR,
  SHOP_DOOR,
  SLAB,
  STAIR,
  STRIP_DOOR,
  TOP,
  TREEHOUSE,
  TREE_BRIDGE,
  UPPER,
  VOID,
  frame,
  placeFront,
  shopFloor,
  stripFront,
  within,
  type Front,
  type P,
} from './crystalsHallFacts.ts';

/** ax, az, bx, bz, half the thickness, then where it starts and ends in height, at a and at b. */
export type Wall = readonly [ax: number, az: number, bx: number, bz: number, half: number, y0a: number, y1a: number, y0b: number, y1b: number];
const UNDER = LEVEL_2 - SLAB;

// ---- furniture: what stands on the floors, drawn by crystalsMall.ts at these places
export interface Block {
  x: number;
  z: number;
  /** Turned this much; at 0 its width runs along x. */
  ry: number;
  w: number;
  d: number;
  h: number;
  level: 1 | 2;
}
const block = (x: number, z: number, ry: number, w: number, d: number, h: number, level: 1 | 2 = 1): Block => ({ x, z, ry, w, d, h, level });
/** The concierge's desk, by the foot of the Treehouse: the clerk behind it looks along `ry`. */
export const CONCIERGE = block(31.6, 27.5, Math.PI - 0.35, 3.4, 0.8, 1.1);
/** Benches to sit on: `ry` is the way he looks from it. */
export const BENCHES: readonly Block[] = [
  block(14.6, 13.2, -0.87 + Math.PI, 2.8, 0.8, 0.45),
  block(-1.6, 6.6, 2.5, 2.8, 0.8, 0.45),
  block(-24, -10.7, 0.08, 2.8, 0.8, 0.45),
  block(44, 2.2, -1.2, 2.8, 0.8, 0.45),
  block(65.5, 2.05, 0, 2.8, 0.8, 0.45),
  block(18.2, 57, Math.PI / 2 - 0.25, 2.8, 0.8, 0.45),
  block(-62.5, -24.6, 0.05, 2.8, 0.8, 0.45),
  block(-74, -10, 1.45, 2.8, 0.8, 0.45),
  block(-66.5, -0.6, Math.PI, 2.8, 0.8, 0.45),
  // Level 2
  block(48.5, 8.7, -Math.PI / 2, 2.8, 0.8, 0.45, 2),
  block(-7.4, -13.9, 0.08, 2.8, 0.8, 0.45, 2),
  block(3.6, 18.2, 2.37, 2.8, 0.8, 0.45, 2),
  block(-57.4, 2.6, Math.PI, 2.8, 0.8, 0.45, 2),
  block(29, 41.2, Math.PI, 2.8, 0.8, 0.45, 2),
];
/** Palms and ficus trees in tall pots. */
export const POTS: ReadonlyArray<readonly [x: number, z: number, level: 1 | 2]> = [
  [-32.9, -15.4, 1], [-32.9, -6.6, 1], [58.6, 1.5, 1], [36.2, 11.7, 1], [23.4, 34.6, 1], [37.4, 35.2, 1], [20.6, 4.2, 1], [-55.8, -25.9, 1], [-79, -3.6, 1], [-84, -19.5, 1],
  [46.6, -3, 2], [46.6, -0.6, 2], [46.6, 1.8, 2], [46.6, 4.2, 2], [46.6, 6.6, 2], [-36.8, -21.6, 2], [-19.4, 5.4, 2], [-73.4, 4.2, 2], [-85, -20.2, 2], [17.4, 40.8, 2], [40.8, 40.8, 2],
];
/** The Halo pool: glass tubes with a whirl of water in each, in a floor like a leaf. x, z, how thick, how tall. */
export const HALO = { x: -14, z: -4.1, long: 7.4, wide: 2.15, turn: 0.06 } as const;
export const TUBES: ReadonlyArray<readonly [x: number, z: number, r: number, h: number]> = [
  [-19.2, -4.5, 0.2, 1.3], [-17.6, -3.5, 0.26, 1.9], [-17, -5.1, 0.2, 1.1], [-15.6, -4.2, 0.3, 2.4], [-14.7, -5.4, 0.2, 1.5], [-14, -2.9, 0.24, 1.7], [-13.2, -4.4, 0.3, 2.7], [-12, -5.4, 0.22, 1.4],
  [-11.6, -3.2, 0.26, 2.1], [-10.4, -4.5, 0.24, 1.6], [-9.2, -3.7, 0.2, 1.2],
];
/** The Glacia pool by Louis Vuitton: pillars of ice in dark water, a triangle. */
export const GLACIA: readonly P[] = [[58.2, 11.7], [69.6, 11.7], [68.8, 8.1]];
export const ICE: ReadonlyArray<readonly [x: number, z: number, r: number, h: number]> = [
  [61.2, 11.1, 0.2, 2.2], [63, 11, 0.24, 3.4], [64.2, 10.2, 0.2, 2.6], [65.4, 11, 0.24, 4.3], [66.6, 10, 0.22, 3.2], [67.4, 11.1, 0.2, 2.4], [68.2, 9.4, 0.24, 3.8], [68.6, 10.7, 0.2, 2.9],
];
/** The carpets of flowers between the Treehouse and the water, each once round. */
export const BEDS: ReadonlyArray<readonly P[]> = [
  [[19.4, 8.2], [15.6, 11.2], [12.6, 11], [9.9, 9.4], [12.2, 4.6], [14.4, 5.4], [16.8, 5.2]],
  [[8.7, 8.6], [4.6, 6.2], [0.9, 3], [-1.7, -0.6], [1.8, -3.4], [4.6, -0.8], [7.8, 2.2], [10.9, 4]],
];
/** The white rocks on both sides of the grand stair: x, z and the height of their top edge, from the foot to Level 2, and how far they reach. */
export const ROCKS: ReadonlyArray<{ z0: number; z1: number; line: ReadonlyArray<readonly [x: number, y: number]> }> = [
  { z0: -19.2, z1: -14.62, line: [[-37.4, 0.9], [-41, 3.4], [-45.5, 4.6], [-49.4, 7], [-52.6, 8.1]] },
  { z0: -7.38, z1: -4.2, line: [[-36.4, 0.9], [-40.4, 3.1], [-44, 5.6], [-49, 6.4], [-52.6, 8]] },
];
/** Steel trees with vines on them, down the arm to CityCenter Place. */
export const VINES: readonly P[] = [[27.4, 49.5], [22.6, 58.5], [22.2, 67.5]];
/** The great white piers that lean from the floor or from Level 2 up into the roof: where they stand, and where they meet it. */
export const PIERS: ReadonlyArray<{ x: number; z: number; y0: number; to: readonly [x: number, y: number, z: number]; w: number }> = [
  { x: 35.2, z: 8.7, y0: 0, to: [30.6, 19.2, 8.2], w: 1.15 },
  { x: -9.6, z: 3.3, y0: 0, to: [-6.4, 21, 2.9], w: 1.1 },
  { x: -34.6, z: 3.1, y0: 0, to: [-37.6, 19, -4.8], w: 1.05 },
  { x: 22.2, z: -2.3, y0: LEVEL_2, to: [16.6, 20.6, 0.6], w: 1.2 },
  { x: -34.4, z: -17.6, y0: LEVEL_2, to: [-29.6, 19.2, -11.6], w: 1.2 },
];
/** The glass that stays shut on both sides of the open doors: along z on the Boulevard, along x on CityCenter Place. */
export const STRIP_GLASS: readonly P[] = [[STRIP_DOOR.z0, 3.3], [5.95, 7.65], [10.3, STRIP_DOOR.z1]];
export const PLACE_GLASS: readonly P[] = [[PLACE_DOOR.x0, 19.1], [21.8, PLACE_DOOR.x1]];
/** Bar Centro, at the head of the stairs, and Mastro's bar in the Treehouse. */
export const CENTRO = { x: -65, z: -17, w: 7.6, d: 3.6 } as const;
export const MASTROS = { x: TREEHOUSE.x + 0.5, z: TREEHOUSE.z - 0.5, w: 2.4 } as const;
/** The bent wood arbours by Bar Centro, each over a round sofa: x, z, how big. */
export const ARBOURS: ReadonlyArray<readonly [x: number, z: number, r: number]> = [[-61.5, -4.8, 2.3], [-68.6, -5.6, 2.3]];
/** The café tables of Bar Centro: where each stands and which way its two chairs lie from it. */
export const CAFE: ReadonlyArray<readonly [x: number, z: number, turn: number]> = [
  [-73.4, -13.2, 0.3], [-78, -16.6, 1.2], [-74.2, -19.4, 2.1], [-77.2, -23, 0.7], [-70.6, -24, 1.7], [-64.6, -24.2, 0.1], [-58.8, -23.8, 1], [-73.6, -9, 2.4],
];
/** The desk of Mastro's by the way into the Treehouse. */
export const HOST = block(13.1, 22.1, 0.87, 1.1, 0.6, 1.15, 2);

/** What stands in a shop, in the shop's own metres: u along the front (the way `a` to `b`), n out of it into the hall. */
export function shopBlocks(f: Front): Array<{ u: number; n: number; w: number; d: number; h: number }> {
  const side = f.w / 2 - SHOP_DOOR / 2 - 0.35;
  return [
    // behind each window a low stage for what is in it
    { u: -(SHOP_DOOR / 2 + 0.2 + side / 2), n: -0.72, w: side, d: 0.95, h: 0.62 },
    { u: SHOP_DOOR / 2 + 0.2 + side / 2, n: -0.72, w: side, d: 0.95, h: 0.62 },
    // the counter, square to the door at the back
    { u: 0, n: -f.deep + 1.55, w: Math.min(3.2, f.w - 3.4), d: 0.6, h: 1.05 },
  ];
}
/** Where the counter's front is, for whoever wants something: metres out of the front (it is behind it). */
export const counterAt = (f: Front): number => -f.deep + 2.35;

// ---- the walls
const same = (p: P, q: P): boolean => Math.abs(p[0] - q[0]) < 0.01 && Math.abs(p[1] - q[1]) < 0.01;
const flat = (a: P, b: P, half: number, y0: number, y1: number): Wall => [a[0], a[1], b[0], b[1], half, y0, y1, y0, y1];
/** The stretches of an edge that are wall: all of it but the shop doors in it, `gaps` metres from `a`. */
function stretches(a: P, b: P, gaps: ReadonlyArray<readonly [number, number]>): Array<[P, P]> {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const at = (s: number): P => [a[0] + ((b[0] - a[0]) * s) / long, a[1] + ((b[1] - a[1]) * s) / long];
  const out: Array<[P, P]> = [];
  let from = 0;
  for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (g0 - from > 0.05) out.push([at(from), at(g0)]);
    from = g1;
  }
  if (long - from > 0.05) out.push([at(from), at(long)]);
  return out;
}
const doorsIn = (a: P, b: P, level: 1 | 2): Array<readonly [number, number]> =>
  FRONTS.filter((f) => f.level === level && same(f.a, a) && same(f.b, b)).map((f) => [f.at - SHOP_DOOR / 2, f.at + SHOP_DOOR / 2] as const);

/** A block as one wall as thick as it is deep. */
function blockWall(x: number, z: number, ux: number, uz: number, w: number, d: number, y: number, h: number): Wall {
  const half = d / 2;
  const u = Math.max(0.01, w / 2 - half);
  return flat([x - ux * u, z - uz * u], [x + ux * u, z + uz * u], half, y, y + Math.max(0.7, h));
}
/** A round thing: a very short wall with round ends. */
const post = (x: number, z: number, r: number, y: number, h: number): Wall => flat([x - 0.01, z], [x + 0.01, z], r, y, y + h);

/** The rail round Level 2's edges, a hand's breadth thick. Open where the stairs, the escalators and the Treehouse's bridge arrive. */
export function rails(): Array<[P, P]> {
  const out: Array<[P, P]> = [];
  VOID.forEach((a, i) => {
    const b = VOID[(i + 1) % VOID.length];
    const gaps: Array<readonly [number, number]> = [];
    if (a[0] === STAIR.x1 && b[0] === STAIR.x1) {
      gaps.push([STAIR.z0 - a[1], STAIR.z1 - a[1]]);
      for (const e of ESCALATORS) gaps.push([e.z - 0.72 - a[1], e.z + 0.72 - a[1]]);
    }
    const [bx, bz] = TREE_BRIDGE.from;
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const s = ((bx - a[0]) * (b[0] - a[0]) + (bz - a[1]) * (b[1] - a[1])) / long;
    const off = Math.abs((bx - a[0]) * (b[1] - a[1]) - (bz - a[1]) * (b[0] - a[0])) / long;
    if (off < 0.2 && s > 0 && s < long) gaps.push([s - TREE_BRIDGE.half, s + TREE_BRIDGE.half]);
    out.push(...stretches(a, b, gaps));
  });
  UPPER.forEach((a, i) => {
    if (a[2]) out.push([[a[0], a[1]], [UPPER[(i + 1) % UPPER.length][0], UPPER[(i + 1) % UPPER.length][1]]]);
  });
  return out;
}

/** The bowl of the Treehouse as Lou finds it: its floor's rim in `n` straight pieces, open to the bridge. */
export function bowl(r: number = TREEHOUSE.bowl - 0.25, n = 24): Array<[P, P]> {
  const way = Math.atan2(-TREE_BRIDGE.dir[1], -TREE_BRIDGE.dir[0]);
  const gap = Math.asin((TREE_BRIDGE.half + 0.05) / r);
  const at = (a: number): P => [TREEHOUSE.x + Math.cos(a) * r, TREEHOUSE.z + Math.sin(a) * r];
  const span = Math.PI * 2 - gap * 2;
  return Array.from({ length: n }, (_, i) => [at(way + gap + (span * i) / n), at(way + gap + (span * (i + 1)) / n)]);
}
/** The two sides of its bridge, from Level 2's edge to the bowl. */
export function bridgeSides(): Array<[P, P]> {
  const { from, dir, half, long } = TREE_BRIDGE;
  return [-1, 1].map((s) => {
    const [ox, oz] = [-dir[1] * half * s, dir[0] * half * s];
    return [[from[0] + ox, from[1] + oz], [from[0] + dir[0] * long + ox, from[1] + dir[1] * long + oz]] as [P, P];
  });
}

/** How high the grand stair is at `x`. */
export function stairAt(x: number): number {
  const { x0, x1, flights, steps, landing } = STAIR;
  const go = (x0 - x1 - landing * (flights - 1)) / (flights * steps);
  const rise = LEVEL_2 / (flights * steps);
  let s = x0 - x;
  if (s <= 0) return 0;
  let y = 0;
  for (let f = 0; f < flights; f++) {
    if (s < go * steps) return y + rise * (Math.floor(s / go) + 1);
    y += rise * steps;
    s -= go * steps;
    if (s < landing) return y;
    s -= landing;
  }
  return LEVEL_2;
}

export function crystalsWalls(): Wall[] {
  const out: Wall[] = [];
  // Level 1, round the hall; where Level 2 does not lie over it the wall goes on up
  HALL.forEach((a, i) => {
    const b = HALL[(i + 1) % HALL.length];
    if (a[0] === STRIP_DOOR.glass && b[0] === STRIP_DOOR.glass) return; // the doors themselves: see below
    if (a[1] === PLACE_DOOR.glass && b[1] === PLACE_DOOR.glass) return;
    const high = (a[0] > 52.9 && b[0] > 52.9) || (a[1] > 42.5 && b[1] > 42.5);
    for (const [p, q] of stretches(a, b, doorsIn(a, b, 1))) out.push(flat(p, q, 0.12, 0, high ? TOP : UNDER));
  });
  UPPER.forEach((a, i) => {
    const b = UPPER[(i + 1) % UPPER.length];
    if (!a[2]) for (const [p, q] of stretches([a[0], a[1]], [b[0], b[1]], doorsIn([a[0], a[1]], [b[0], b[1]], 2))) out.push(flat(p, q, 0.12, LEVEL_2, TOP));
  });
  for (const [p, q] of rails()) out.push(flat(p, q, 0.06, LEVEL_2 - 0.2, LEVEL_2 + 1.1));
  for (const [p, q] of [...bowl(), ...bridgeSides()]) out.push(flat(p, q, 0.08, LEVEL_2 - 0.2, LEVEL_2 + 1.1));
  // the shops: their sides and back, and what stands in them
  for (const f of FRONTS) {
    const y = f.level === 1 ? 0 : LEVEL_2;
    const { x, z, ux, uz, nx, nz } = frame(f);
    const at = (u: number, n: number): P => [x + ux * u + nx * n, z + uz * u + nz * n];
    const h = f.w / 2;
    for (const [p, q] of [[at(-h, 0), at(-h, -f.deep)], [at(-h, -f.deep), at(h, -f.deep)], [at(h, -f.deep), at(h, 0)]]) out.push(flat(p, q, 0.1, y, y + 4.2));
    for (const k of shopBlocks(f)) {
      const [bx, bz] = at(k.u, k.n);
      out.push(blockWall(bx, bz, ux, uz, k.w, k.d, y, k.h));
    }
  }
  // the grand stair's sides, the rocks and the escalators': as steep as they are
  const steep = (z: number, half: number, line: ReadonlyArray<readonly [number, number]>): void => {
    for (let i = 0; i + 1 < line.length; i++) out.push([line[i][0], z, line[i + 1][0], z, half, 0, line[i][1], 0, line[i + 1][1]]);
  };
  const { x0, x1, z0, z1, flights, steps, landing } = STAIR;
  const flight = (x0 - x1 - landing * (flights - 1)) / flights;
  const side: Array<[number, number]> = [];
  for (let f = 0; f < flights; f++) {
    const top = (LEVEL_2 * f) / flights;
    side.push([x0 - f * (flight + landing), top + 1.05], [x0 - f * (flight + landing) - flight, top + LEVEL_2 / flights + 1.05]);
  }
  for (const z of [z0 - 0.12, z1 + 0.12]) steep(z, 0.12, side);
  for (const r of ROCKS) {
    const line = r.line.map(([x, y]) => [x, Math.max(0.7, y)] as const);
    const [toe, head] = [line[0], line[line.length - 1]];
    for (const z of [r.z0 + 0.2, r.z1 - 0.2]) steep(z, 0.2, line);
    out.push(flat([toe[0] - 0.2, r.z0 + 0.2], [toe[0] - 0.2, r.z1 - 0.2], 0.2, 0, 0.9), flat([head[0] + 0.1, r.z0 + 0.1], [head[0] + 0.1, r.z1 - 0.1], 0.1, 0, LEVEL_2));
  }
  for (const e of ESCALATORS) for (const s of [-1, 1]) steep(e.z + s * 0.74, 0.1, [[ESCALATOR.x0 + 0.7, 1], [ESCALATOR.x0, 1], [ESCALATOR.x1, LEVEL_2 + 1], [ESCALATOR.x1 - 0.5, LEVEL_2 + 1]]);
  // the glass beside the open doors, and the porch before them
  const { glass } = STRIP_DOOR;
  for (const [a, b] of STRIP_GLASS) out.push(flat([glass, a], [glass, b], 0.08, 0, STRIP_DOOR.h));
  for (const [a, b] of PLACE_GLASS) out.push(flat([a, PLACE_DOOR.glass], [b, PLACE_DOOR.glass], 0.08, 0, PLACE_DOOR.h));
  for (const z of [STRIP_DOOR.z0, STRIP_DOOR.z1]) out.push(flat([glass, z], [stripFront(z), z], 0.1, 0, STRIP_DOOR.h));
  for (const x of [PLACE_DOOR.x0, PLACE_DOOR.x1]) out.push(flat([x, PLACE_DOOR.glass], [x, placeFront(x)], 0.1, 0, PLACE_DOOR.h));
  for (const p of PIERS) if (p.y0 < 1) out.push(post(p.x, p.z, 0.75, 0, 6));
  // furniture
  for (const b of [CONCIERGE, HOST, ...BENCHES]) out.push(blockWall(b.x, b.z, Math.cos(b.ry), -Math.sin(b.ry), b.w, b.d, b.level === 1 ? 0 : LEVEL_2, b.h));
  for (const [x, z, level] of POTS) out.push(post(x, z, 0.42, level === 1 ? 0 : LEVEL_2, 1.2));
  for (const [x, z, r, h] of [...TUBES, ...ICE]) out.push(post(x, z, r + 0.06, 0, h));
  for (const [x, z] of CAFE) out.push(post(x, z, 0.36, LEVEL_2, 0.76));
  for (const [x, z] of VINES) out.push(post(x, z, 1.05, 0, 3));
  for (const bed of BEDS) bed.forEach((a, i) => out.push(flat(a, bed[(i + 1) % bed.length], 0.1, 0, 0.7)));
  out.push(post(TREEHOUSE.x, TREEHOUSE.z, TREEHOUSE.foot, 0, 4));
  for (const [x, z, r] of ARBOURS) {
    // the arbour's feet and the sofa stand in a ring that is open to the south-east, where he goes in
    for (let i = 0; i < 9; i++) {
      const [a0, a1] = [0.35 + Math.PI / 4 + (i * (Math.PI * 2 - 1.5)) / 9, 0.35 + Math.PI / 4 + ((i + 1) * (Math.PI * 2 - 1.5)) / 9];
      out.push(flat([x + Math.cos(a0) * (r - 0.35), z + Math.sin(a0) * (r - 0.35)], [x + Math.cos(a1) * (r - 0.35), z + Math.sin(a1) * (r - 0.35)], 0.36, LEVEL_2, LEVEL_2 + 0.9));
    }
  }
  return out;
}

// ---- boxes: what holds the camera behind the walls, and the floor of Level 2
export type Box6 = readonly [x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, wall: boolean];
const STEP = 0.5;
export function crystalsBoxes(): Box6[] {
  const [X0, Z0, NX, NZ] = [-96, -34, 360, 256];
  const at = (i: number, j: number): P => [X0 + (i + 0.5) * STEP, Z0 + (j + 0.5) * STEP];
  // 1: shut on Level 1, 2: shut on Level 2, 4: a floor on Level 2; only as far as the camera can get
  const kind = new Uint8Array(NX * NZ);
  /** Marks what lies in the shape `o` in a net of NX + 1 by NZ + 1 points that begins `off` from the corner, row by row between the lines it crosses (the same answer as `within`, in a hundredth of the time). */
  const fill = (net: Uint8Array, off: number, o: ReadonlyArray<readonly [number, number, ...unknown[]]>, to: 0 | 1, only: (x: number, z: number) => boolean = () => true): void => {
    for (let j = 0; j <= NZ; j++) {
      const z = Z0 + off + j * STEP;
      const cross: number[] = [];
      for (let a = 0, b = o.length - 1; a < o.length; b = a++) if (o[a][1] > z !== o[b][1] > z) cross.push(((o[b][0] - o[a][0]) * (z - o[a][1])) / (o[b][1] - o[a][1]) + o[a][0]);
      cross.sort((p, q) => p - q);
      for (let c = 0; c + 1 < cross.length; c += 2) {
        for (let i = Math.max(0, Math.ceil((cross[c] - X0 - off) / STEP)); i <= NX; i++) {
          const x = X0 + off + i * STEP;
          if (x >= cross[c + 1]) break;
          if (only(x, z)) net[j * (NX + 1) + i] = to;
        }
      }
    }
  };
  /** The cells that are open in their middle or at a corner: no box may stand out of the wall it is behind. */
  const near = (draw: (net: Uint8Array, off: number) => void): Uint8Array => {
    const [corner, middle] = [0, STEP / 2].map((off) => {
      const net = new Uint8Array((NX + 1) * (NZ + 1));
      draw(net, off);
      return net;
    });
    const out = new Uint8Array(NX * NZ);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const c = j * (NX + 1) + i;
      if (corner[c] || corner[c + 1] || corner[c + NX + 1] || corner[c + NX + 2] || middle[c]) out[j * NX + i] = 1;
    }
    return out;
  };
  const shops = (level: 1 | 2): P[][] => FRONTS.filter((f) => f.level === level).map((f) => shopFloor(f));
  const [one, two] = [shops(1), shops(2)];
  const low = near((net, off) => [HALL, ...one].forEach((o) => fill(net, off, o, 1)));
  const high = near((net, off) => {
    // (the entrance hall and the arm are as high as the great hall)
    fill(net, off, HALL, 1, (x, z) => x > 52.9 || (z > 42.5 && z < 75.6));
    [UPPER, ...two].forEach((o) => fill(net, off, o, 1));
  });
  const floor = near((net, off) => {
    fill(net, off, UPPER, 1);
    fill(net, off, VOID, 0);
    two.forEach((o) => fill(net, off, o, 1));
  });
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const [x, z] = at(i, j);
    // (in front of the doors it is the street's own)
    const street = (x > STRIP_DOOR.glass && z > STRIP_DOOR.z0 - 0.25 && z < STRIP_DOOR.z1 + 0.25) || (z > PLACE_DOOR.glass && x > PLACE_DOOR.x0 - 0.25 && x < PLACE_DOOR.x1 + 0.25);
    if (street) low[j * NX + i] = 1;
  }
  const REACH = 3;
  /** The cells with an open one within reach: along the rows first, then down the columns. */
  const beside = (open: Uint8Array): Uint8Array => {
    const [row, out] = [new Uint8Array(NX * NZ), new Uint8Array(NX * NZ)];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (open[j * NX + i]) row.fill(1, j * NX + Math.max(0, i - REACH), j * NX + Math.min(NX - 1, i + REACH) + 1);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (row[j * NX + i]) for (let b = Math.max(0, j - REACH); b <= Math.min(NZ - 1, j + REACH); b++) out[b * NX + i] = 1;
    return out;
  };
  const [byLow, byHigh] = [beside(low), beside(high)];
  const bridge = (x: number, z: number): boolean => {
    const { from, dir, half, long } = TREE_BRIDGE;
    const s = (x - from[0]) * dir[0] + (z - from[1]) * dir[1];
    return s > -0.6 && s < long && Math.abs((x - from[0]) * dir[1] - (z - from[1]) * dir[0]) < half + 0.1;
  };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const n = j * NX + i;
    const [x, z] = at(i, j);
    if (!low[n] && byLow[n]) kind[n] |= 1;
    if (!high[n] && byHigh[n]) kind[n] |= 2;
    if (floor[n] || Math.hypot(x - TREEHOUSE.x, z - TREEHOUSE.z) < TREEHOUSE.bowl || bridge(x, z)) kind[n] |= 4;
  }
  const out: Box6[] = [];
  /** The cells that have `bit`, in as few boxes as rows of equal ones give. */
  const boxes = (bit: number, y0: number, y1: number, wall: boolean): void => {
    let open = new Map<string, { i0: number; i1: number; j0: number }>();
    for (let j = 0; j <= NZ; j++) {
      const now = new Map<string, { i0: number; i1: number; j0: number }>();
      for (let i = 0; j < NZ && i < NX; i++) {
        if (!(kind[j * NX + i] & bit)) continue;
        const i0 = i;
        while (i < NX && kind[j * NX + i] & bit) i++;
        const key = `${i0}|${i}`;
        now.set(key, open.get(key) ?? { i0, i1: i, j0: j });
        open.delete(key);
      }
      for (const r of open.values()) out.push([X0 + r.i0 * STEP, X0 + r.i1 * STEP, Z0 + r.j0 * STEP, Z0 + j * STEP, y0, y1, wall]);
      open = now;
    }
  };
  boxes(1, 0, UNDER, true);
  boxes(2, LEVEL_2, TOP, true);
  boxes(4, UNDER, LEVEL_2, false);
  // the grand stair and the escalators: every second step a box as high as it is there
  const { x0, x1, z0, z1, flights, steps } = STAIR;
  let from: number = x0;
  for (let x = x0 - 0.02; x > x1; x -= 0.02) {
    const n = Math.round(stairAt(x) / (LEVEL_2 / (flights * steps)));
    const before = Math.round(stairAt(x + 0.02) / (LEVEL_2 / (flights * steps)));
    if (n !== before && n % 2 === 1 && x < x0 - 0.05) {
      out.push([x, from, z0, z1, 0, Math.min(LEVEL_2, (before * LEVEL_2) / (flights * steps)), false]);
      from = x;
    }
  }
  out.push([x1, from, z0, z1, 0, LEVEL_2, false]);
  const go = (ESCALATOR.x0 - ESCALATOR.x1) / ESCALATOR.steps;
  for (const e of ESCALATORS) for (let i = 0; i < ESCALATOR.steps; i++) out.push([ESCALATOR.x0 - go * (i + 1), ESCALATOR.x0 - go * i, e.z - ESCALATOR.half, e.z + ESCALATOR.half, 0, (LEVEL_2 * (i + 1)) / ESCALATOR.steps, false]);
  return out;
}

/** Whether (x, z) on Level 1 is water or flowers, not floor. */
export const inBed = (x: number, z: number): boolean => BEDS.some((b) => within(b, x, z));
