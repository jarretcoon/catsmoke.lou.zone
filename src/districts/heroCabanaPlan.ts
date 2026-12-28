// The numbers of the Cabana Bar & Casino and the garden round it (heroCabana.district.ts). The pavilion's outline is the map's (way/205501267); p and q are its
// own directions (realMap/cabanaFacts.ts). World metres.
import { at } from '../realMap/cabanaFacts.ts';
import type { P } from './hallKit.ts';

export const ORIGIN = { x: 700, z: -1190 } as const;
export const SITE = { x0: 668, x1: 736, z0: -1288, z1: -1120 } as const;

export const HOUSE: readonly P[] = [[697.94, -1139.66], [698.42, -1141.35], [707.96, -1138.34], [707.51, -1136.66], [714.48, -1134.26], [711.83, -1126.08], [704.7, -1128.14], [704.22, -1126.33], [694.6, -1129.33], [695.16, -1130.91], [688.02, -1133.07], [690.57, -1141.83]];
const square = (p0: number, p1: number, q0: number, q1: number): P[] => [at(p0, q0), at(p1, q0), at(p1, q1), at(p0, q1)];
/** The two roofs, one over the length of it and a higher one over the middle. */
export const LONG = { ring: square(-12.6, 12.5, -4.5, 4.6), y: 3.3 } as const;
export const HIGH = { ring: square(-5.2, 5.2, -6.3, 6.4), y: 3.7 } as const;
/** How far the cloth hangs down at the edge of each. */
export const VALANCE = { long: 0.72, high: 1 } as const;
/** White posts with drapes tied to them: p, q, the height of the roof over it. */
export const POSTS: readonly (readonly [number, number, number])[] = [
  ...[-12.3, -9.2, 9.2, 12.2].flatMap((p) => [[p, -4.2, LONG.y], [p, 4.3, LONG.y]] as const),
  ...[-4.9, 4.9].flatMap((p) => [[p, -6, HIGH.y], [p, 6.1, HIGH.y]] as const),
];
/** Round bushes in wide pale bowls, before it and behind it: p, q, radius. */
export const BOWLS: readonly (readonly [number, number, number])[] = [[-10.6, -6.3, 0.85], [-6.9, -7.4, 0.85], [6.9, -7.4, 0.85], [10.6, -6.3, 0.85], [-6.9, 6.6, 0.7], [6.9, 6.6, 0.7]];
/** Striped tents along the Wynn's wall, open to the garden: q of their middles; p of their backs and fronts. */
export const TENTS = { p0: -28.6, p1: -25.6, half: 1.8, qs: [-38, -31.6, -25.2, -18.8, -12.4], y: 2.5, top: 4.1 } as const;
/** White loungers at the round end of the long pool: x, z, the way their heads lie. */
export const LOUNGERS: readonly (readonly [number, number, number])[] = [
  ...[-1160.4, -1157.9, -1155.4, -1152.9].map((z) => [693.6, z, -1] as const),
  ...[-1160.4, -1157.9, -1155.4, -1152.9].map((z) => [722.9, z, 1] as const),
];
export const SHADES: readonly P[] = [[691.6, -1159.2], [691.6, -1154.2], [724.9, -1159.2], [724.9, -1154.2]];
/** Beds of red and white flowers with a low hedge round them: x0, x1, z0, z1. */
export const BEDS: readonly (readonly [number, number, number, number])[] = [[692.6, 694.6, -1272, -1252], [704.6, 706.4, -1262, -1250]];
/** Tall narrow cypresses: x, z, height. */
export const CYPRESSES: readonly (readonly [number, number, number])[] = [[688.6, -1283.6, 8], [688.8, -1272.6, 8.6], [693.6, -1249.4, 7.4], [705.5, -1247.8, 7]];
export const PORCH = { x0: 678.6, z0: -1282, z1: -1274.2, top: 4.6 } as const;
/** People: p, q, the way they face. */
export const GUESTS: readonly (readonly [number, number, number])[] = [[-2.6, -8.6, 0.4], [-1.6, -8.9, -1.4], [7.6, -9.4, 2.8]];
