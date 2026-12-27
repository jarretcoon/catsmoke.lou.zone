// Where everything at AREA15 stands (heroArea15.district.ts), numbers only: the house on the map's outline; the rest in the front's own terms, `s` metres
// along it from the doors and `out` metres before it. The walled yard of art lies in the gap that the map's car park leaves for it.
import type { Pt } from '../realMap/area15Facts.ts';

export const ORIGIN = { x: -808, z: -1880 } as const;
export const AREA15_ID = 'way/893881007';

/** The house as the map has it, from its south-west corner round by the north. */
export const HOUSE: readonly Pt[] = [
  [-850.6, -1879.8], [-849, -1897.5], [-842.1, -1974.9], [-841.6, -1981.3], [-839.7, -2002.8], [-836.7, -2002.6], [-809.7, -2000.2], [-807.5, -2000], [-777.8, -1997.4], [-744.9, -1994.5],
  [-746.8, -1972.8], [-747.7, -1962.9], [-757.5, -1963.7], [-759.1, -1946], [-761.5, -1918.6], [-763, -1902], [-764.3, -1887.1], [-764.5, -1884.6], [-765.6, -1872.4],
];
/** From the photographs: the front is seven times as wide as it is high. */
export const TALL = 12.2;

/** The white portal: half its width at the foot and at the top, how high, how far it stands before the wall; the round way in; the bent strip of light on it. */
export const PORTAL = { foot: 7.8, top: 2.7, h: 13.5, deep: 1.3 } as const;
export const ARCH = { r: 3, y: 0.9 } as const;
export const CHEVRON = { foot: 4.35, y: 0.5, tip: 10.9, wide: 0.62 } as const;
/** Two doors that are not for guests, and the red cats on either side of the way in. */
export const SIDE_DOORS = [-13.4, 13.4] as const;
export const CATS = [[-6.3, 5.2], [6.3, 5.2]] as const;
/** The walk along the front, and how far the drive before it reaches. */
export const WALK = 6;
export const DRIVE = 18.6;

/** The yard: its walls' middle lines, outermost, south part and the narrower north part; the way in from the south and the one toward the doors. */
export const YARD = {
  south: { s0: -7, s1: 8.9, out0: 46.8, out1: 84.4 },
  north: { s0: -4.6, s1: 6.7, out0: 20.8, out1: 46.8 },
  wall: { thick: 0.3, h: 1.1 },
  /** The neck at the south: between these, and so deep. */
  neck: { s0: -1.1, s1: 3.1, deep: 7 },
  gate: { s0: -1.7, s1: 3.7 },
} as const;

/** What stands in the yard: [s, out]. */
export const EARS = { s: 1, out: 74.6 } as const;
export const BOX = { s: -4.4, out0: 60.5, out1: 70, half: 1.3, h: 2.75, window: [63, 67.4] } as const;
export const SIGN = { s: 5.4, out: 55.6, wide: 5.6 } as const;
export const SLEEPER = { s: -1.9, out: 34.5 } as const;
export const TAIL = [[6.6, 73], [5.8, 70.2], [6.6, 67.4], [5.4, 64.8]] as const;

/** Trees and lamps in the strip between the yard's wall and the car park. */
export const PALMS: readonly (readonly [s: number, out: number, h: number])[] = [
  [-7.7, 82, 7.4], [-7.7, 70, 8.2], [-7.7, 58, 7], [9.6, 79, 7.8], [9.6, 67, 6.9], [9.6, 55, 8], [-5.3, 43, 7.2], [-5.3, 31, 6.6], [7.4, 40, 7.4], [7.4, 27, 6.8],
];
export const LAMPS: readonly (readonly [s: number, out: number])[] = [[-7.7, 76], [-7.7, 52], [9.6, 73], [9.6, 50], [-5.3, 25], [7.4, 33.5]];
/** People: [s, out, the way they look from the front's own south, pose]. */
export const FOLK = [
  [-2.6, 4.4, 0.2, 'phone'], [2.9, 6.2, 2.9, 'photo'], [3.7, 3.6, -0.5, 'talk'], [2.4, 58.4, 1.9, 'photo'], [3.4, 60.2, 2.2, 'talk'], [-1.8, 61.9, -1.2, 'pockets'], [0.6, 77.8, 3.1, 'film'], [3, 36, -1.3, 'gawk'],
] as const;
