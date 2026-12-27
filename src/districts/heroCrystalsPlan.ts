// The Shops at Crystals from outside: every corner of it, in world metres (x east, y up from the pavement before the doors, z south). Pure numbers, so that
// checks/unit/crystals-outside.test.mjs can hold them to the map; heroCrystals.district.ts draws them.
//
// The corners of the volumes on the Boulevard were worked out from ten photographs and an aerial picture taken together, the way a surveyor does it: each is
// where the lines of sight through it meet, good to about half a metre. The heights hang on two that are written on the architect's section: Prada's peak is
// 29.1 m over the doors and the tip of the canopy 35.9 m. The roofs farther back are drawn over from the aerial picture; how high they are is a guess that keeps
// them over the ceilings of the mall.

export type V = readonly [x: number, y: number, z: number];
export type P = readonly [x: number, z: number];

/** Its outline on the map. */
export const CRYSTALS_ID = 'way/52134608';
export const ORIGIN = { x: -110, z: 790 } as const;

type Plane = { n: V; d: number };
/** The plane through three corners. */
export function planeOf(a: V, b: V, c: V): Plane {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n: V = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  return { n, d: n[0] * a[0] + n[1] * a[1] + n[2] * a[2] };
}
/** Its point `y` high at a given z, at a given x, or over a place on the ground. */
export const atZ = ({ n, d }: Plane, z: number, y: number): V => [(d - n[1] * y - n[2] * z) / n[0], y, z];
export const atX = ({ n, d }: Plane, x: number, y: number): V => [x, y, (d - n[0] * x - n[1] * y) / n[2]];
export const over = ({ n, d }: Plane, x: number, z: number): V => [x, (d - n[0] * x - n[2] * z) / n[1], z];
/** The point of an edge at a height. */
export const up = (a: V, b: V, y: number): V => {
  const t = (y - a[1]) / (b[1] - a[1]);
  return [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t];
};

/** What a face is clad in: shingles of brushed steel, Louis Vuitton's embossed panels, or Prada's black ones with their studs. */
export type Skin = 'steel' | 'quilt' | 'studs';
export interface Face {
  readonly id: string;
  readonly ring: readonly V[];
  readonly skin: Skin;
  /** A point behind it: it is seen from the other side. */
  readonly back: V;
  /** Which way the seams run, degrees from level, and the metal's own shade. */
  readonly seam: number;
  readonly tint: number;
}

const SILVER = 0xe6e2dc;
const PALE = 0xf4f0ea;
const BRONZE = 0xc2b29f;
const ZINC = 0xa8a6a3;
const SLATE = 0x84868a;

// ---- Prada, the north end
const pN: V = [-66.1, 0, 727.8];
const pS: V = [-64.1, 0, 751.6];
const pPeak: V = [-70.5, 29.1, 745];
export const PRADA_E = planeOf(pN, pS, pPeak);
const pNtop = atZ(PRADA_E, 724.7, 26.9);
const pW: V = [-88, 0, 760.9];
export const PRADA_S = planeOf(pS, pW, pPeak);
const pWtop = atX(PRADA_S, -99.7, 22.4);
const pFar: V = [-115, 20.6, 747];
const pFold = up(pS, pPeak, 20.2);
const pHead = up(pS, pPeak, 4.4);
/** The black panel with its silver studs, folded round the corner, and the two windows at its foot. */
export const PRADA = {
  sign: atZ(PRADA_E, 738.6, 18.6),
  windowE: [atZ(PRADA_E, 750.6, 0.05), atZ(PRADA_E, 745.4, 0.05), atZ(PRADA_E, 745.4, 4.4), atZ(PRADA_E, 750.4, 4.4)] as readonly V[],
  windowS: [atX(PRADA_S, -65.4, 0.05), atX(PRADA_S, -70.4, 0.05), atX(PRADA_S, -70.4, 4.4), atX(PRADA_S, -65.9, 4.4)] as readonly V[],
  back: [-85, 6, 742] as V,
} as const;
const prada: Face[] = [
  { id: 'prada east', ring: [pN, atZ(PRADA_E, 731.6, 0), atZ(PRADA_E, 733.4, 22.7), pFold, pPeak, pNtop], skin: 'steel', back: PRADA.back, seam: 38, tint: PALE },
  { id: 'prada studs east', ring: [atZ(PRADA_E, 731.6, 0), atZ(PRADA_E, 742.6, 0), pFold, atZ(PRADA_E, 733.4, 22.7)], skin: 'studs', back: PRADA.back, seam: 0, tint: 0xffffff },
  { id: 'prada studs corner', ring: [atZ(PRADA_E, 742.6, 0), atZ(PRADA_E, 745.4, 0), atZ(PRADA_E, 745.4, 4.4), atZ(PRADA_E, 750.4, 4.4), atZ(PRADA_E, 750.6, 0), pS, pHead, pFold], skin: 'studs', back: PRADA.back, seam: 14, tint: 0xb4b8c8 },
  { id: 'prada south', ring: [pPeak, pFold, atX(PRADA_S, -75.9, 12.3), atX(PRADA_S, -79.2, 0), atX(PRADA_S, -84.4, 0), atX(PRADA_S, -84.4, 16), pWtop], skin: 'steel', back: PRADA.back, seam: 62, tint: SILVER },
  { id: 'prada studs south', ring: [pFold, pHead, pS, atX(PRADA_S, -65.4, 0), atX(PRADA_S, -65.9, 4.4), atX(PRADA_S, -70.4, 4.4), atX(PRADA_S, -70.4, 0), atX(PRADA_S, -79.2, 0), atX(PRADA_S, -75.9, 12.3)], skin: 'studs', back: PRADA.back, seam: 0, tint: 0xffffff },
  { id: 'prada north', ring: [pN, pNtop, pFar, [-115, 12, 749], [-82.2, 0, 730.5], [-76.3, 0, 727.7], [-70.9, 0, 725]], skin: 'steel', back: [-80, 6, 745], seam: 20, tint: SILVER },
  { id: 'prada roof', ring: [pPeak, pWtop, pFar, pNtop], skin: 'steel', back: [-90, 0, 742], seam: 8, tint: ZINC },
];

// ---- the canopy over the doors: a curved blade that sweeps up from the mall to its tip over the street
/** Its top by stations from the street inland, on the north side and on the south, and how thick it is there. */
export const CANOPY: ReadonlyArray<readonly [north: V, south: V, thick: number]> = [
  [[-60.4, 35.9, 750.9], [-72.9, 17.9, 778], 0],
  [[-69.6, 29.6, 751.2], [-76.4, 16.9, 774.6], 3.6],
  [[-80, 24.2, 753.6], [-85, 16.3, 769.6], 3.4],
  [[-90, 21.2, 755], [-93.5, 17.9, 766.8], 3.2],
  [[-100, 21.4, 755.6], [-102, 20.4, 768.9], 3],
  [[-108, 24, 751.4], [-113, 22.6, 769.6], 3],
  [[-115, 27.6, 749.4], [-124, 25.6, 771.2], 3],
  [[-122, 31, 749], [-134, 27.6, 773], 3],
];
/** The lower edge of the blade on the street side: it is folded back under itself. */
export const CANOPY_LIP: readonly [north: V, south: V] = [[-64, 27.2, 750.9], [-73.8, 14.6, 775.8]];
/** How far the long edges hang in the middle. */
const SAG = 1.05;
const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** A point of the canopy: `u` from 0 at the street to 1 inland (smooth through the stations), `v` from 0 on the north side to 1 on the south. */
export function canopyTop(u: number, v: number): V {
  const n = CANOPY.length - 1;
  const s = Math.max(0, Math.min(1, u)) * n;
  const i = Math.min(n - 1, Math.floor(s));
  const t = s - i;
  const side = (k: 0 | 1): V => {
    const q = [i - 1, i, i + 1, i + 2].map((j) => CANOPY[Math.max(0, Math.min(n, j))][k]);
    return [0, 1, 2].map((c) => 0.5 * (2 * q[1][c] + (q[2][c] - q[0][c]) * t + (2 * q[0][c] - 5 * q[1][c] + 4 * q[2][c] - q[3][c]) * t * t + (3 * q[1][c] - q[0][c] - 3 * q[2][c] + q[3][c]) * t * t * t)) as unknown as V;
  };
  const p = mix(side(0), side(1), v);
  return [p[0], p[1] - SAG * 4 * v * (1 - v) * (1 - u), p[2]];
}
/** And of its underside, which begins at the lip. */
export function canopyUnder(u: number, v: number): V {
  const lip = mix(CANOPY_LIP[0], CANOPY_LIP[1], v);
  const top = canopyTop(u, v);
  const k = Math.min(1, u * (CANOPY.length - 1));
  const low: V = [top[0], top[1] - 3.5, top[2]];
  const e = k * k * (3 - 2 * k);
  return mix([lip[0] + (top[0] - canopyTop(0, v)[0]), lip[1] - SAG * 4 * v * (1 - v) + (top[1] - canopyTop(0, v)[1]), lip[2] + (top[2] - canopyTop(0, v)[2])], low, e);
}

// ---- Louis Vuitton
const lN: V = [-75.7, 0, 777.82];
const lC: V = [-61.3, 0, 800.2];
const lS: V = [-69.2, 0, 811.1];
const lPeak: V = [-59.6, 29.9, 801.4];
export const LV_NE = planeOf(lN, lC, lPeak);
export const LV_SE = planeOf(lC, lS, lPeak);
const lNtop = atZ(LV_NE, 775, 30.2);
const lStop = atZ(LV_SE, 821.4, 22.1);
const LV_TOP = planeOf(lPeak, lNtop, lStop);
const lFold = up(lC, lPeak, 22.7);
const lFoot = up(lC, lPeak, 5.7);
/** Over the mall's doors (its opening is 6.4 m high and ends at z 782.6). */
export const HEAD = 6.6;
/** Where Louis Vuitton's front begins beside them. */
export const JAMB = 782.64;
export const LV = {
  back: [-80, 6, 800] as V,
  signNE: atZ(LV_NE, 788.6, 21.8),
  signSE: atZ(LV_SE, 804.2, 18.4),
  name: atZ(LV_NE, 791.6, 7.4),
  window: [atZ(LV_NE, 798.5, 0.05), atZ(LV_NE, 788.7, 0.05), atZ(LV_NE, 788.9, 5.5), atZ(LV_NE, 798.2, 5.65)] as readonly V[],
  wedge: [atZ(LV_NE, 788.4, 0.05), atZ(LV_NE, 783.7, 0.05), atZ(LV_NE, 785.2, 5.4), atZ(LV_NE, 788.6, 5.5)] as readonly V[],
  side: [atZ(LV_SE, 803.2, 0.05), atZ(LV_SE, 801.1, 0.05), atZ(LV_SE, 801.3, 5.4), atZ(LV_SE, 804.8, 4.3)] as readonly V[],
} as const;
const lv: Face[] = [
  { id: 'lv north-east', ring: [lPeak, lFold, atZ(LV_NE, 785, 25.8), atZ(LV_NE, 780, HEAD), atZ(LV_NE, 777.82, HEAD), lNtop], skin: 'steel', back: LV.back, seam: -32, tint: PALE },
  { id: 'lv quilt north-east', ring: [lFold, atZ(LV_NE, 785, 25.8), atZ(LV_NE, 780, HEAD), atZ(LV_NE, JAMB, HEAD), atZ(LV_NE, JAMB, 0), atZ(LV_NE, 783.7, 0), LV.wedge[2], LV.wedge[3], LV.window[2], LV.window[3], lFoot], skin: 'quilt', back: LV.back, seam: 0, tint: PALE },
  { id: 'lv pillar north-east', ring: [lC, atZ(LV_NE, 798.5, 0), LV.window[3], lFoot], skin: 'steel', back: LV.back, seam: 80, tint: SILVER },
  { id: 'lv pier', ring: [atZ(LV_NE, 788.4, 0), LV.wedge[3], LV.window[2], atZ(LV_NE, 788.7, 0)], skin: 'steel', back: LV.back, seam: 80, tint: SILVER },
  { id: 'lv south-east', ring: [lPeak, lFold, atZ(LV_SE, 807.3, 18.6), LV.side[3], atZ(LV_SE, 803.2, 0), lS, lStop], skin: 'steel', back: LV.back, seam: 48, tint: SILVER },
  { id: 'lv quilt south-east', ring: [lFold, lFoot, LV.side[2], LV.side[3], atZ(LV_SE, 807.3, 18.6)], skin: 'quilt', back: LV.back, seam: 0, tint: SILVER },
  { id: 'lv pillar south-east', ring: [lC, lFoot, LV.side[2], atZ(LV_SE, 801.1, 0)], skin: 'steel', back: LV.back, seam: 80, tint: SILVER },
  { id: 'lv north', ring: [[-75.72, HEAD, 777.6], lNtop, over(LV_TOP, -108, 787), [-108, 18.8, 787], [-76.4, 15.2, 777.8], [-76.4, HEAD, 777.8]], skin: 'steel', back: [-90, 6, 800], seam: 15, tint: ZINC },
  { id: 'lv roof', ring: [lPeak, lStop, over(LV_TOP, -96, 809), over(LV_TOP, -108, 787), lNtop], skin: 'steel', back: [-85, 0, 800], seam: 70, tint: ZINC },
];

// ---- Tom Ford, with Fendi's windows on the upper floor
const tN: V = [-68.6, 0, 809.6];
const tS: V = [-64.6, 0, 832.6];
const tPeak: V = [-60.3, 27.3, 837.7];
export const TF_E = planeOf(tN, tS, tPeak);
const tNtop = atZ(TF_E, 808.4, 11.9);
const tGlass = atZ(TF_E, 839.4, 24);
const tRidge: V = [-96.8, 29.3, 823];
const tLow: V = [-95.3, 19.9, 809.4];
const gBack: V = [-97, 21.4, 830.5];
export const TOMFORD = {
  back: [-80, 4, 824] as V,
  window: [atZ(TF_E, 821.5, 0.25), atZ(TF_E, 812.6, 0.25), atZ(TF_E, 812.6, 10), atZ(TF_E, 828.7, 14.3)] as readonly V[],
} as const;
const tomford: Face[] = [
  { id: 'tom ford', ring: [tN, tNtop, tPeak, tGlass, tS, TOMFORD.window[0], TOMFORD.window[3], TOMFORD.window[2], TOMFORD.window[1]], skin: 'steel', back: TOMFORD.back, seam: 86, tint: BRONZE },
  { id: 'tom ford west', ring: [tRidge, tLow, [-95.3, 12, 809.4], [-97, 12, 831], gBack], skin: 'steel', back: TOMFORD.back, seam: 0, tint: ZINC },
  { id: 'tom ford roof east', ring: [tPeak, tNtop, lStop], skin: 'steel', back: [-75, 0, 824], seam: 40, tint: SILVER },
  { id: 'tom ford roof', ring: [tPeak, lStop, tLow, tRidge], skin: 'steel', back: [-85, 0, 820], seam: 70, tint: PALE },
];

// ---- Tiffany's glass, between Tom Ford's peak and the next block
const gN: V = [-71, 0, 851.3];
const gS: V = [-68, 0, 888.4];
const gW: V = [-109, 0, 869.3];
const gPeak: V = [-68.4, 22.7, 886.1];
export const G_E = planeOf(gN, gS, gPeak);
export const G_S = planeOf(gS, gW, gPeak);
const gNtop = atZ(G_E, 838.7, 20.8);
const gWtop = atX(G_S, -109.2, 18);
const tiff: V = [-64, 0, 852.4];
export const TIFFANY = {
  back: [-78, 4, 842] as V,
  east: [tS, tGlass, tiff] as readonly V[],
  south: [[tiff, tGlass, gN], [tGlass, gNtop, gN]] as ReadonlyArray<readonly V[]>,
} as const;

// ---- Gucci over Dolce & Gabbana, the corner of CityCenter Place
const gHead = up(gS, gPeak, 17.9);
const gSill = up(gS, gPeak, 5.4);
export const GUCCI = {
  back: [-85, 6, 864] as V,
  east: [gHead, atZ(G_E, 858, 10.2), atZ(G_E, 858, 5.9), gSill] as readonly V[],
  south: [gHead, gSill, atX(G_S, -89.7, 5.6), atX(G_S, -89.7, 12.6)] as readonly V[],
  lowE: [gS, gSill, atZ(G_E, 858, 5.9), atZ(G_E, 857.4, 0)] as readonly V[],
  lowS: [gS, atX(G_S, -87.9, 0), atX(G_S, -89.7, 5.6), gSill] as readonly V[],
} as const;
const gucci: Face[] = [
  { id: 'gucci east', ring: [gN, gNtop, gPeak, gHead, GUCCI.east[1], GUCCI.east[2], GUCCI.lowE[3]], skin: 'steel', back: GUCCI.back, seam: -30, tint: PALE },
  { id: 'gucci south', ring: [gPeak, gHead, GUCCI.south[3], GUCCI.south[2], GUCCI.lowS[1], gW, gWtop], skin: 'steel', back: GUCCI.back, seam: 52, tint: SILVER },
  { id: 'gucci roof east', ring: [gPeak, gNtop, gBack], skin: 'steel', back: [-80, 0, 860], seam: 60, tint: SILVER },
  { id: 'gucci roof', ring: [gPeak, gBack, gWtop], skin: 'steel', back: [-90, 0, 860], seam: 60, tint: SILVER },
  { id: 'gucci west', ring: [gW, gWtop, gBack, [-97, 11, 831]], skin: 'steel', back: GUCCI.back, seam: 0, tint: ZINC },
  { id: 'tom ford back slope', ring: [tPeak, tRidge, gBack, gNtop, tGlass], skin: 'steel', back: [-85, 0, 832], seam: 25, tint: SILVER },
];

// ---- the doors
/** The glass wall behind the canopy, from Prada's side to the doors, and on over them to Louis Vuitton. */
export const LOBBY: readonly P[] = [[-82.3, 758.75], [-76.35, 769.7], [-76.35, 770.9], [-75.75, 777.8]];
/** The mall's own opening on the Boulevard (crystalsHallFacts.ts): from its glass at `x` out to the front, `z0` to `z1`, `h` high. */
export const DOOR = { x: -76.5, z0: 771, z1: 782.6, h: 6.4 } as const;
/** And on CityCenter Place: from the glass at `z` out, `x0` to `x1`. */
export const PLACE = { z: 856, x0: -132.5, x1: -126.6, h: 4.2 } as const;
/** The front it is in, from the corner by the stair of the tram to the inner corner; it leans out a little. */
export const PLACE_FRONT: readonly [V, V, V] = [[-125.21, 0, 860.83], [-135.96, 0, 856.27], [-125.6, 11.4, 861.7]];

const PLACE_PLANE = planeOf(...PLACE_FRONT);
/** A point of that leaning front. */
export const placeAt = (x: number, y: number): V => atX(PLACE_PLANE, x, y);

/** Which side of that glass wall a place is on: under the open canopy (positive) or in the mall. */
const before = (x: number, z: number): number => {
  const i = z < LOBBY[1][1] ? 0 : z < LOBBY[2][1] ? 1 : 2;
  const [a, c] = [LOBBY[i], LOBBY[i + 1]];
  return x - (a[0] + ((c[0] - a[0]) * (z - a[1])) / (c[1] - a[1]));
};
/** How far inland the underside of the canopy is seen, at `v` across it: as far as the glass wall. */
const reached = new Map<number, number>();
export function canopyReach(v: number): number {
  const known = reached.get(v);
  if (known !== undefined) return known;
  let [lo, hi] = [0, 0.6];
  for (let i = 0; i < 24; i++) {
    const u = (lo + hi) / 2;
    const p = canopyUnder(u, v);
    if (before(p[0], p[2]) > 0) lo = u;
    else hi = u;
  }
  reached.set(v, lo);
  return lo;
}
/** Where the glass wall ends under the canopy, at one of its places. */
export function lobbyTop(z: number): number {
  let y = 0;
  let last: V | null = null;
  for (let i = 0; i <= 24; i++) {
    const p = canopyUnder(canopyReach(i / 24), i / 24);
    if (last && last[2] <= z && p[2] >= z) y = last[1] + ((p[1] - last[1]) * (z - last[2])) / (p[2] - last[2]);
    last = p;
  }
  return y || (z > 770 ? last![1] : canopyUnder(canopyReach(0), 0)[1]);
}

/** The glass wall goes on behind Prada's front, which leans away from it: where the two meet at a height. */
export function lobbyNorth(y: number): V {
  const [a, c] = [LOBBY[0], LOBBY[1]];
  const [dx, dz] = [c[0] - a[0], c[1] - a[1]];
  const { n, d } = PRADA_S;
  const t = (d - n[0] * a[0] - n[1] * y - n[2] * a[1]) / (n[0] * dx + n[2] * dz);
  return [a[0] + dx * t, y, a[1] + dz * t];
}

// ---- the roofs behind, from the aerial picture
export interface Roof {
  readonly id: string;
  readonly ring: readonly V[];
  readonly seam: number;
  readonly tint: number;
  /** Its edges are closed down to this height. */
  readonly skirt?: number;
  readonly glass?: boolean;
}
/** The low roof under all of it, and the top of the walls round the outline. */
export const DECK = 12.65;
const F1: V = [-154, 28, 761.5];
const F2: V = [-207.8, 22, 777.6];
const F3: V = [-117.3, 23.5, 809.4];
const BIG = planeOf(F1, F2, F3);
const spike: V = [-194, 28.5, 757.6];
const arm = planeOf([-127, 18.6, 810], [-109, 14.4, 864], [-126, 15.2, 849]);
export const ROOFS: readonly Roof[] = [
  { id: 'great roof', ring: [F1, F2, over(BIG, -172.4, 802.4), over(BIG, -163, 806.6), F3], seam: 62, tint: ZINC, skirt: DECK },
  { id: 'north roof', ring: [[-175, 16.8, 726], [-132.5, 23, 748], [-153, 26.4, 760.6], [-167.4, 25, 759.4], [-172.6, 19.4, 737.6]], seam: 65, tint: SLATE, skirt: DECK },
  { id: 'north-west roof', ring: [[-222, 16.6, 728.4], [-173.2, 21.4, 740.4], [-170, 25.4, 761], [-174, 26, 765], [-205, 20.6, 741.8]], seam: 78, tint: ZINC, skirt: DECK },
  { id: 'west roof', ring: [[-262, 15, 744.8], [-239, 16.2, 730.8], [-222, 16.6, 728.4], [-205, 20.6, 741.8], [-194, 22.6, 758.4], [-214, 20.2, 761.8], [-254, 17, 747.6]], seam: 4, tint: SLATE, skirt: DECK },
  { id: 'west fold', ring: [[-254, 17, 747.6], [-214, 20.2, 761.8], [-222, 17.2, 782], [-247, 16.4, 765.6]], seam: 30, tint: SILVER, skirt: DECK },
  { id: 'spike north', ring: [[-214, 20.2, 761.8], [-194, 22.6, 756.6], spike], seam: 20, tint: PALE },
  { id: 'spike south', ring: [[-214, 20.2, 761.8], spike, [-193, 23.2, 766]], seam: 20, tint: PALE },
  { id: 'spike east', ring: [spike, [-174, 26, 765], [-193, 23.2, 766]], seam: 20, tint: SILVER },
  { id: 'spike back', ring: [spike, [-194, 22.6, 756.6], [-174, 26, 765]], seam: 20, tint: SILVER },
  { id: 'south-west fold', ring: [[-214, 20.2, 761.8], [-193, 23.2, 766], F2, [-222.4, 17, 787], [-222, 17.2, 782]], seam: 50, tint: ZINC, skirt: DECK },
  { id: 'light well west', ring: [[-193, 23.2, 766], [-174, 26, 765], F1, F2], seam: 0, tint: 0, glass: true },
  { id: 'long skylight', ring: [[-173.4, 21.2, 740.2], [-170.4, 21.6, 740.8], [-167.4, 25, 759.4], [-170.6, 25.4, 761.2]], seam: 0, tint: 0, glass: true, skirt: DECK },
  { id: 'crease', ring: [[-170, 25.4, 761], [-167.4, 25, 759.4], [-153, 26.4, 760.6], F1, [-174, 26, 765]], seam: 0, tint: SLATE },
  { id: 'north-west light', ring: [[-205, 20.6, 741.8], [-174, 26, 765], [-194, 22.6, 758.4]], seam: 0, tint: 0, glass: true },
  { id: 'behind the crest', ring: [[-156, 26.2, 759.4], [-133.5, 24.2, 747.8], [-120.6, 24.2, 749.6], [-133.2, 24.8, 773.6], [-150, 25.4, 771]], seam: 35, tint: ZINC, skirt: DECK },
  { id: 'middle roof', ring: [[-150, 25.4, 771], [-133.2, 24.8, 773.6], [-133, 24, 771.5], [-113, 21.8, 769], [-102, 20, 768.4], [-103, 20.2, 788], [-99.6, 19.8, 808], [-118.6, 21.6, 810]], seam: 25, tint: SLATE, skirt: DECK },
  { id: 'gutter', ring: [[-102, 20, 768.8], [-93.5, 17.3, 764.6], [-85, 15.8, 767.4], [-76.3, 15.5, 772.6], [-76.3, 15.6, 778.4], [-108, 20.4, 787.4]], seam: 0, tint: SLATE },
  { id: 'south arm', ring: [over(arm, -128, 806.6), over(arm, -101, 806.2), over(arm, -97, 831), over(arm, -109, 864), over(arm, -126, 849), over(arm, -135, 841.4)], seam: 74, tint: ZINC, skirt: 8 },
  { id: 'veer roof', ring: [over(BIG, -163, 804.4), [-128, 18.6, 806.6], [-135, 15.6, 841.4], [-137, 15.4, 824]], seam: 55, tint: ZINC, skirt: DECK },
];
/** Glass set in those roofs: shards that stand up, and slits that lie in them. */
export const SHARDS: ReadonlyArray<{ readonly id: string; readonly foot: readonly V[]; readonly tip: V; readonly steel: readonly boolean[] }> = [
  { id: 'blade', foot: [[-134, 24.6, 773.6], [-130.4, 23, 806], [-124.4, 22.4, 799]], tip: [-126.4, 34.2, 781], steel: [true, false, false] },
  { id: 'lantern', foot: [[-121.6, 22.4, 788], [-118.6, 22, 805.6], [-112.4, 20.8, 803], [-113.6, 21.2, 786.4]], tip: [-117.4, 30.4, 789], steel: [false, true, false, true] },
];
export const SLITS: ReadonlyArray<readonly V[]> = [
  // the great 7 over the way to CityCenter Place, in two pieces, and the crescent north of it
  [[-127, 0, 832.4], [-113, 0, 830], [-114, 0, 833.4], [-126.8, 0, 835.6]].map(([x, , z]) => over(arm, x, z)),
  [[-117.8, 0, 832.7], [-114, 0, 832], [-119, 0, 846], [-122.6, 0, 845.4]].map(([x, , z]) => over(arm, x, z)),
  [[-121, 0, 811.6], [-118.4, 0, 811.2], [-114.6, 0, 816], [-110.4, 0, 818.6], [-110.6, 0, 821], [-116, 0, 818.4]].map(([x, , z]) => over(arm, x, z)),
  // knives across the great roof
  [[-158, 0, 767], [-155.4, 0, 766.4], [-137, 0, 797]].map(([x, , z]) => over(BIG, x, z)),
  [[-196, 0, 777], [-193.4, 0, 776.4], [-168, 0, 798.6]].map(([x, , z]) => over(BIG, x, z)),
  [[-171, 0, 773], [-168.6, 0, 772.4], [-152, 0, 801.4]].map(([x, , z]) => over(BIG, x, z)),
];
/** The white box of a skylight on Louis Vuitton's roof: its foot, and how high it stands. */
export const LANTERN = { foot: [[-90.6, 0, 788.4], [-81.4, 0, 784.4], [-77, 0, 793.6], [-86.2, 0, 797.6]].map(([x, , z]) => over(LV_TOP, x, z)) as readonly V[], high: 1.7 } as const;
/** The mall's ceilings (crystalsMall.ts) by squares of 4 m, from x -248 and z 736: the highest point of each in whole metres, base 36; a dot has none that is higher than the doors. */
const CEILING = [
  '...........5555.............................',
  '....deeeeedddddd............................',
  '...eeffgggggggff............................',
  '..dffgghhhhhihhgddd.........................',
  '.ceghhiijjjjjjjihhhiiigfedcc...cc.d.........',
  '.cfghhiijjjjkkkllllkkkkkigfdc.cceggfee......',
  '.cffghiijjjjkkklllmmmmnnnljig.ciihhggf5.....',
  '..effgghhhiijkklllmmmmnnnnnnljkjjjiihgf5....',
  '...ceffgggghhiijklmmmmnnnnnnmmmllkkjihgeedd7',
  '.....eeffeeffghhiijjjlmnnnnnmmmllkkjjihhggf7',
  '......cccc.deefffgffggijlmmnmmmllkkjjihhggf7',
  '......cccc....ddccc..cffjkklllllkjjihhgfeee7',
  '................c......dgijjkkkkjjihgf5.....',
  '........................dhhhijjjiihhcc......',
  '.........................cfgiiiiihhgcc......',
  '..........................cehhhhhhgfc.......',
  '...........................dggggggffc.......',
  '............................fffffffe........',
  '............................eeeeeeed........',
  '............................ddeedddd........',
  '............................ddeedd5.........',
  '............................deeed65.........',
  '............................ceeec...........',
  '............................ceedc...........',
  '............................ceecc...........',
  '............................cddc............',
  '............................cddc............',
  '............................cbc.............',
];
/** How high the mall is inside at (x, z), rounded up; 0 where it is not. Nothing of the outside may hang lower than this over it. */
export function ceilingAt(x: number, z: number): number {
  const c = CEILING[Math.floor((z - 736) / 4)]?.[Math.floor((x + 248) / 4)] ?? '.';
  return c === '.' ? 0 : parseInt(c, 36);
}
/** The dark well between Louis Vuitton, Tom Ford and the arm. */
export const WELL: readonly V[] = [[-112, 0, 814.6], [-101, 0, 808.4], [-96.4, 0, 811], [-97.4, 0, 826], [-102, 0, 829]].map(([x, , z]) => over(arm, x, z));

/** The low roof's edge where it is not behind one of the volumes on the Boulevard: the outline west of them. */
export const WEST: readonly P[] = [
  [-109.76, 864.28], [-126.06, 849.4], [-125.21, 860.83], [-126.97, 860.02], [-131.97, 857.87], [-135.96, 856.27], [-166, 844.77], [-164.91, 817.91], [-207.21, 803.15], [-225.06, 796.34],
  [-225.11, 792.24], [-227.74, 791.11], [-231.55, 789.47], [-236.55, 787.31], [-236.25, 816.61], [-258.48, 800.25], [-251.39, 778.59], [-253.47, 761.64], [-255.09, 748.38], [-262.75, 745.16],
  [-258.08, 742.58], [-265.78, 739.63], [-265.15, 726.41], [-254.4, 726.52], [-254.4, 698.99], [-240.29, 698.9], [-237.02, 709.83], [-236.43, 736.34], [-226.88, 736.07], [-225.62, 736.04],
  [-225.5, 738.93], [-147.51, 730.7], [-151.28, 714.1], [-145.82, 716.17], [-138.01, 719.12], [-121.64, 725.3], [-113.22, 728.47], [-101.2, 732.29], [-100.35, 729.54], [-97.65, 730.19],
  [-93.46, 729.67], [-89.35, 727.84], [-87.04, 726.09], [-82.17, 730.5],
];
/** How high the wall stands at each of those corners: it is cut at a slant, higher here and lower there. */
export const westTop = (i: number): number => {
  const [x, z] = WEST[(i + WEST.length) % WEST.length];
  if (x > -148 && z < 740) return DECK + 0.35; // beside the Arte Museum
  if (z < 735.9) return DECK + 0.35;
  return DECK + 0.5 + Math.abs(Math.sin(x * 0.37 + z * 0.73)) * 3.2;
};

/** The low roof, once round: it ends where the mall's own ceilings rise through its height (the great roofs cover all of that) and behind the volumes on the Boulevard. */
export const LOW_ROOF: readonly P[] = [
  ...WEST,
  [-84.5, 733.2], [-113, 750.4], [-136, 752], [-152, 748.5], [-184, 741], [-212, 737.4], [-232, 737.4], [-240, 742], [-243, 765], [-227, 778.5], [-205, 777.4], [-190, 783], [-150, 793], [-137, 812],
  [-133, 840], [-123, 843], [-117, 814], [-103, 811], [-98, 812], [-97.4, 831], [-108.6, 864],
];

export const FACES: readonly Face[] = [...prada, ...lv, ...tomford, ...gucci];

/** Where it is solid, once round: the outline, but for the open space under the canopy. */
export const SOLID: readonly P[] = [
  [-66.1, 727.8], [-64.1, 751.6], [-82.3, 758.75], [-76.35, 769.7], [-76.35, 770.9], [-75.7, 777.82], [-61.3, 800.2], [-68.2, 809.7], [-64.6, 832.6], [-64, 852.4], [-71, 851.3], [-68, 888.4], [-109, 869.3],
  [-107.86, 866.06], ...WEST, [-76.33, 727.64], [-70.91, 724.95],
];

// ---- before it
/** The paved court between the front and the sidewalk (the sidewalk's own edge is at x -56). */
export const COURT: readonly P[] = [[-56.2, 751], [-56.2, 801], [-61.6, 800.4], [-75.7, 777.9], [-76.4, 770.9], [-76.4, 769.6], [-82.3, 758.6], [-64.1, 751.6]];
