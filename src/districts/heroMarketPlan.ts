// The World Market Center, 475 South Grand Central Parkway: the tan building with the great steel curtain on its front, the grey one and the red one behind
// it, the Expo, and the letters on the corner (heroMarket.district.ts). World metres, x east, z south; the outlines are the map's own.
import type { P } from './hallKit.ts';

export const MARKET_IDS = ['way/130585555', 'way/130585557', 'way/130585543', 'way/1204568211'] as const;
/** The tan one, ten storeys. */
export const TAN: readonly P[] = [[1416, -5834.8], [1486.8, -5961.1], [1553.4, -5923.8], [1478.2, -5789.6], [1410.8, -5825.1]];
export const TAN_TOP = 47;
/** Its front on the parkway, from left to right for who stands on the street. */
export const FRONT: readonly [P, P] = [[1478.2, -5789.6], [1553.4, -5923.8]];
/** Its two ends, south and north, and its back. */
export const SOUTH: readonly [P, P] = [[1410.8, -5825.1], [1478.2, -5789.6]];
export const NORTH: readonly [P, P] = [[1553.4, -5923.8], [1486.8, -5961.1]];
export const BACK: readonly [P, P] = [[1486.8, -5961.1], [1416, -5834.8]];
/** The curtain of steel: from where to where along the front, its top, and how high its edge is at the middle. */
export const CURTAIN = { s0: 21, s1: 139, top: 51.4, low: 3.6 } as const;
/** How high the curtain's edge is `s` metres along the front: nearly upright at both ends, flat in the middle. */
export const hem = (s: number): number => {
  const t = Math.min(1, Math.abs((s - (CURTAIN.s0 + CURTAIN.s1) / 2) / ((CURTAIN.s1 - CURTAIN.s0) / 2)));
  return CURTAIN.low + (CURTAIN.top - CURTAIN.low) * (1 - (1 - t ** 2.1) ** 0.62);
};
/** The bow over the doors: middle, half width, height. */
export const ARCH = { s: 87, half: 21, tall: 9.4, out: 5.4 } as const;

/** The grey one: a dark core and light slabs that lean on it. */
export const GREY_CORE: readonly P[] = [[1293.2, -5797], [1298.5, -5886.5], [1389.5, -5882.1], [1382.7, -5792.2]];
export const GREY_TOP = 73;
/** Each slab's foot, its two outer corners first, left to right for who looks at it. */
export const SLABS: readonly (readonly P[])[] = [
  [[1323.3, -5795.1], [1361.6, -5774.2], [1372.1, -5792.4]],
  [[1385.7, -5820.6], [1408.5, -5862.1], [1389.3, -5872.4]],
  [[1371.7, -5882.1], [1323.9, -5907.4], [1311.7, -5885.6]],
  [[1296.5, -5855.9], [1275.7, -5820.9], [1293.4, -5811.6]],
];
export const SLAB_TOP = 58;
/** The red one. */
export const RED: readonly P[] = [[1358.4, -6027.4], [1399.4, -6061], [1438.8, -6028.9], [1481.8, -5996.4], [1405.7, -5935.1], [1389.8, -5906.3], [1355.7, -5923.5], [1313, -5945.2]];
export const RED_TOP = 76;
/** The Expo, one tall storey. */
export const EXPO: readonly P[] = [[1560, -6187.7], [1602.8, -6155.4], [1568.5, -6110.4], [1586.5, -6096.8], [1537.8, -6033], [1520, -6046.5], [1481.8, -5996.4], [1438.8, -6028.9]];
export const EXPO_TOP = 13.4;

/** The letters on the corner of Bonneville Avenue. */
export const LETTERS: readonly [P, P] = [[1496.6, -5767.4], [1532.6, -5797.4]];
/** Red gravel between the front and the two streets. */
export const YARD: readonly P[] = [[1478.4, -5788.8], [1553.6, -5923], [1562, -5938], [1584, -5949], [1592, -5944], [1564, -5890], [1546, -5850], [1541.6, -5800], [1542, -5757], [1492, -5747], [1470, -5782]];
/** The paved way to the doors. */
export const WALK: readonly P[] = [[1508.6, -5843.4], [1528.6, -5879], [1546, -5872], [1541.6, -5846], [1524, -5836.4]];
export const PALMS: readonly P[] = [[1493.6, -5797.4], [1498, -5805], [1502.4, -5812.6], [1506.6, -5820.4], [1537.6, -5898], [1542, -5906], [1546.6, -5914], [1520, -5815.6], [1527, -5830.6], [1486, -5774.6], [1536.6, -5833]];
export const LAMPS: readonly P[] = [[1522.6, -5842], [1533.4, -5860.6], [1538, -5874.6]];
export const BENCHES: readonly P[] = [[1527.4, -5846.6], [1531, -5852.8], [1536.4, -5867.4]];
export const TABLE: P = [1521.4, -5852.4];
