// Where the inside of The Shops at Crystals is on the true-size map: its halls on two levels, its doors and its shop fronts. Pure numbers: the mall
// (src/districts/crystalsMall.ts), the row that cuts it out of the building (src/gameplay/insides.ts) and the tests read them.
//
// The walls follow the mall's own floor plan (Level 1 and Level 2, 2024), laid over the building's outline (way/52134608). Every number is metres from the
// middle of the great hall: x east, z south.

export type P = readonly [x: number, z: number];

/** The middle of the great hall, world metres. */
export const CRYSTALS_AT = [-150, 770] as const;

/** Level 2's floor, how thick it is, and how high the building may be taken out (its roof is at 30). */
export const LEVEL_2 = 7.3;
export const SLAB = 0.45;
export const TOP = 25.5;

/**
 * Level 1 between the shop fronts, once round: from the Boulevard doors west along the north side, round the west end, back along the south side with the
 * arm to CityCenter Place.
 */
export const HALL: readonly P[] = [
  [73.5, 1], // the Boulevard doors
  [57, 0], // Prada
  [49, -5.5],
  [38, -8.5], // Dior
  [22, 2.5], // Hermès, Bottega Veneta
  [-1.5, -10.5], // Versace, Burberry
  [-33, -13],
  [-35.5, -18.5],
  [-37, -27], // Alexander McQueen
  [-54, -27],
  [-75, -29.2],
  [-86, -21], // the west end, under Level 2
  [-88, -3],
  [-81, -1.5],
  [-67, 2],
  [-55, 0.5],
  [-39, 5.5], // Chanel
  [-20, 1.5],
  [-10, 4.5],
  [0, 10.5], // Bulgari
  [10, 19], // Giorgio Armani
  [17, 27],
  [22, 34],
  [15, 56], // the arm to CityCenter Place
  [16.6, 66],
  [17.5, 75.6],
  [17.5, 86], // the doors to CityCenter Place
  [23.4, 86],
  [23.4, 75.6],
  [27.5, 73],
  [38.5, 34], // Zegna; then Tom Ford, Audemars Piguet
  [36.5, 10], // Louis Vuitton
  [57, 12.61],
  [73.5, 12.6],
];

/** Level 2's walls, once round the same way: from the bridge at the Boulevard end. The two edges that end in `rail` are open. */
export const UPPER: ReadonlyArray<readonly [x: number, z: number, edge?: 'rail']> = [
  [53, -2.75],
  [53, -11],
  [38.6, -14.2], // Fendi
  [22.2, -3.4], // Loro Piana
  [-0.5, -16.3],
  [-34, -18.9],
  [-37, -27],
  [-54, -27],
  [-75, -29.2],
  [-86, -21], // Harry Winston
  [-88, -3],
  [-81, -1.5],
  [-74.5, 0.1],
  [-74.5, 5.2], // Cartier
  [-55.5, 5.4],
  [-39.3, 10.8], // Van Cleef & Arpels
  [-20, 6.6],
  [-12.3, 9],
  [-3, 14.5],
  [6.2, 22.7],
  [12.8, 30.2],
  [16.6, 36],
  [15.6, 42.6],
  [19.26, 42.6, 'rail'], // over the arm
  [36.07, 42.6],
  [42.3, 42.6],
  [44, 34], // Tiffany & Co.
  [42.2, 16.2], // Louis Vuitton Men's
  [53, 17.5],
  [53, 12.1, 'rail'], // the bridge, over the Boulevard entrance
];

/** The edge of Level 2 round the great void, once round. */
export const VOID: readonly P[] = [
  [45.5, -4.2],
  [38.2, -6.2],
  [22.2, 5.2],
  [-1.1, -8.1],
  [-34.4, -11],
  [-38.5, -24],
  [-52.6, -24], // the stairs and the escalators come up on this edge
  [-52.6, -0.85],
  [-38.7, 3.5],
  [-20.2, -0.7],
  [-9.1, 2.6],
  [1.3, 8.9],
  [11.6, 17.7], // the way into the Treehouse goes out from this edge
  [18.8, 25.9],
  [24.5, 35.6],
  [36.4, 35.6],
  [34.2, 7.6],
  [45.5, 9],
];

/** The grand stair, three flights with two landings, from the hall floor at `x0` west and up to Level 2's edge. */
export const STAIR = { x0: -34.6, x1: -52.6, z0: -14.2, z1: -7.8, flights: 3, steps: 16, landing: 1.68 } as const;
/** The escalators on both sides of it: `up` says which way it runs. */
export const ESCALATORS = [{ z: -20.4, up: true }, { z: -3.1, up: false }] as const;
export const ESCALATOR = { x0: -39.9, x1: -52.6, half: 0.62, steps: 36 } as const;

/** The Treehouse: its foot in the hall, the bowl on Level 2 (Mastro's bar) and the way into it from Level 2's edge. */
export const TREEHOUSE = { x: 23.4, z: 17, foot: 2.3, bowl: 4.9 } as const;
export const TREE_BRIDGE = { from: [16.45, 23.2] as P, dir: [0.752, -0.659] as P, half: 1.25, long: 5.2 } as const;

// ---- the doors
/** The way in from the Boulevard: `z0` to `z1` along the notch in the real front, the glass doors a little inside it. */
export const STRIP_DOOR = { z0: 1, z1: 12.6, h: 6.4, glass: 73.5 } as const;
/** The way out to CityCenter Place, south. */
export const PLACE_DOOR = { x0: 17.5, x1: 23.4, h: 4.2, glass: 86 } as const;

/** The real front on the Boulevard runs in a notch (way/52134608: -64.06, 752.52; -75.7, 777.82; -61.33, 800.21): its x at `z`. */
export function stripFront(z: number): number {
  const w = z + CRYSTALS_AT[1];
  const x = w < 777.82 ? -64.06 + ((w - 752.52) * (-75.7 + 64.06)) / (777.82 - 752.52) : -75.7 + ((w - 777.82) * (-61.33 + 75.7)) / (800.21 - 777.82);
  return x - CRYSTALS_AT[0];
}
/** And the real front on CityCenter Place (-126.97, 860.02; -131.97, 857.87; -135.96, 856.27; it ends at -125.21, 860.83): its z at `x`. */
export function placeFront(x: number): number {
  const w = x + CRYSTALS_AT[0];
  const line: ReadonlyArray<P> = [[-135.96, 856.27], [-131.97, 857.87], [-126.97, 860.02], [-125.21, 860.83]];
  const i = w < line[1][0] ? 0 : w < line[2][0] ? 1 : 2;
  const [a, b] = [line[i], line[i + 1]];
  return a[1] + ((w - a[0]) * (b[1] - a[1])) / (b[0] - a[0]) - CRYSTALS_AT[1];
}

// ---- the shops
export interface Front {
  id: string;
  /** The wall it is in: the two corners, the middle of the front `at` metres from the first, `w` wide. */
  a: P;
  b: P;
  at: number;
  w: number;
  level: 1 | 2;
  /** How deep the shop is behind its front. */
  deep: number;
}
const front = (id: string, a: P, b: P, at: number, w: number, level: 1 | 2 = 1, deep = 5): Front => ({ id, a, b, at, w, level, deep });
export const FRONTS: readonly Front[] = [
  front('prada', [57, 0], [49, -5.5], 4.5, 7.6),
  front('dior', [38, -8.5], [22, 2.5], 8, 11),
  front('hermes', [22, 2.5], [-1.5, -10.5], 9.6, 9.4),
  front('bottega', [22, 2.5], [-1.5, -10.5], 20.4, 8),
  front('versace', [-1.5, -10.5], [-33, -13], 8.4, 9.4),
  front('burberry', [-1.5, -10.5], [-33, -13], 22, 9.4),
  front('mcqueen', [-37, -27], [-54, -27], 8.6, 9.4),
  front('chanel', [-39, 5.5], [-20, 1.5], 9.72, 11),
  front('bulgari', [0, 10.5], [10, 19], 6.52, 9),
  front('armani', [10, 19], [17, 27], 5.33, 7.6),
  front('ap', [38.5, 34], [36.5, 10], 15.6, 7.6, 1, 4.5),
  front('tomford', [38.5, 34], [36.5, 10], 6.68, 9),
  front('zegna', [27.5, 73], [38.5, 34], 27.52, 9),
  front('lv', [36.5, 10], [57, 12.61], 12.27, 12),
  front('fendi', [38.6, -14.2], [22.2, -3.4], 9.8, 10, 2),
  front('loropiana', [22.2, -3.4], [-0.5, -16.3], 13, 9.4, 2),
  front('tiffany', [44, 34], [42.2, 16.2], 6.3, 8.6, 2),
  front('lvmen', [42.2, 16.2], [53, 17.5], 6.2, 7.8, 2),
  front('cartier', [-74.5, 5.2], [-55.5, 5.4], 9.5, 10, 2),
  front('vancleef', [-39.3, 10.8], [-20, 6.6], 9.85, 9.4, 2),
  front('winston', [-86, -21], [-88, -3], 9.11, 9.4, 2),
];
/** A door is this wide, and stands in the middle of its front. */
export const SHOP_DOOR = 2.6;

/** A front's middle, the way along it (from `a` to `b`, which follow the walls' own order above), and the way out of the shop into the hall. */
export function frame(f: Front): { x: number; z: number; ux: number; uz: number; nx: number; nz: number } {
  const long = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);
  const [ux, uz] = [(f.b[0] - f.a[0]) / long, (f.b[1] - f.a[1]) / long];
  return { x: f.a[0] + ux * f.at, z: f.a[1] + uz * f.at, ux, uz, nx: uz, nz: -ux };
}
/** The floor of the shop behind a front, once round, `more` metres larger on every side but the front. */
export function shopFloor(f: Front, more = 0): P[] {
  const { x, z, ux, uz, nx, nz } = frame(f);
  const at = (u: number, n: number): P => [x + ux * u + nx * n, z + uz * u + nz * n];
  const h = f.w / 2 + more;
  return [at(-h, 0), at(h, 0), at(h, -f.deep - more), at(-h, -f.deep - more)];
}

// ---- what the building gives up: boxes along the axes, x0, x1, z0, z1, y0, y1
type Box = readonly [x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, solids?: 'solids'];
const SLICE = 0.8;
/** A doorway through a front that stands askew: thin boxes side by side, each as long as the front is there and `out` metres more. */
const strips = (from: number, to: number, box: (a: number, b: number) => Box): Box[] => {
  const n = Math.ceil((to - from) / SLICE);
  return Array.from({ length: n }, (_, i) => box(from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n));
};
/** (the front's far side over a strip: the notch has its deepest point in one of them) */
const outX = (a: number, b: number): number => Math.max(stripFront(a), stripFront(b));
const outZ = (a: number, b: number): number => Math.max(placeFront(a), placeFront(b));
export const CRYSTALS_ROOMS: readonly Box[] = [
  [-74.6, 62, -30, 25.5, -0.3, TOP],
  [-55.5, -36, -32.8, -30, -0.3, TOP],
  [-86, -74.6, -30.4, -27.4, -0.3, TOP],
  [-94.5, -74.6, -27.4, 16, -0.3, TOP],
  [-2, 14.4, 25.5, 36.6, -0.3, TOP],
  [14.4, 50, 25.5, 76, -0.3, TOP],
  [62, STRIP_DOOR.glass, STRIP_DOOR.z0 - 1.2, STRIP_DOOR.z1 + 0.5, -0.3, TOP],
  ...strips(STRIP_DOOR.z0, STRIP_DOOR.z1, (a, b) => [STRIP_DOOR.glass, outX(a, b) + 0.4, a, b, 0.02, STRIP_DOOR.h]),
  ...strips(STRIP_DOOR.z0, STRIP_DOOR.z1, (a, b) => [STRIP_DOOR.glass - 2, outX(a, b) + 2.2, a, b, -0.3, STRIP_DOOR.h, 'solids']),
  ...strips(PLACE_DOOR.x0, PLACE_DOOR.x1, (a, b) => [a, b, 76, outZ(a, b) + 0.4, 0.02, PLACE_DOOR.h]),
  ...strips(PLACE_DOOR.x0, PLACE_DOOR.x1, (a, b) => [a, b, 80, outZ(a, b) + 2.2, -0.3, PLACE_DOOR.h, 'solids']),
];

// ---- on which side of the lines
/** Whether (x, z) is within the shape `o`. */
export function within(o: ReadonlyArray<readonly [number, number, ...unknown[]]>, x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
    // (read by number, not taken apart: this is asked very often)
    const a = o[i];
    const b = o[j];
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
