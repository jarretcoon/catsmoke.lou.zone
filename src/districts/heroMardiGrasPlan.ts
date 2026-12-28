// The numbers of the Mardi Gras Hotel & Casino (heroMardiGras.district.ts): the outlines are the map's own, the heights three motel floors and photographs.
// World metres.
import type { P } from './hallKit.ts';

export const ORIGIN = { x: 1700, z: -1174 } as const;
export const SITE = { x0: 1625, x1: 1774, z0: -1203, z1: -1141 } as const;

/** The house round its court (way/33962963), its corners in the map's order: north-west first, then the north side to the east. */
export const HOUSE: readonly P[] = [
  [1632.49, -1201.85], [1641.78, -1201.95], [1641.79, -1200.14], [1771.99, -1201.52], [1772.19, -1182.78], [1662.3, -1181.61], [1662.44, -1169.29], [1665.01, -1169.32], [1665.06, -1164.3], [1772.48, -1165.46],
  [1772.69, -1145.9], [1642.82, -1144.5], [1642.85, -1142.29], [1632.87, -1142.18], [1632.63, -1163.54], [1631.21, -1163.51], [1631.04, -1180.75], [1632.71, -1180.77],
];
/** What each side of it is, from the corner of that number to the next: open galleries to the car parks, to the court, to Paradise Road; plain; the front. */
export const SIDES = ['plain', 'plain', 'lot', 'plain', 'court', 'inner', 'inner', 'inner', 'court', 'plain', 'lot', 'plain', 'plain', 'street', 'plain', 'front', 'plain', 'street'] as const;
/** How deep the galleries are, how far apart their posts stand, the floors' heights and the eaves. */
export const DEEP = 1.7;
export const BAY = 4.1;
export const FLOORS = [0, 3.1, 6.1] as const;
export const EAVES = 9.1;
/** The copper front over the doors: its foot, its top, how far it stands out and leans back. */
export const FRONT = { y0: 5.7, y1: 11.9, out: 0.8, lean: 2.3, back: 3.2 } as const;
/** The roof over the drive (way/1421907606): a flat box on thin posts. */
export const CANOPY: readonly P[] = [[1631.04, -1180.1], [1631.21, -1164.54], [1626.34, -1164.49], [1626.17, -1180.05]];
export const CANOPY_Y = { under: 4.35, top: 5.6 } as const;
export const CANOPY_POSTS: readonly P[] = [[1626.7, -1179.5], [1626.7, -1175.8], [1626.7, -1168.8], [1626.7, -1165.1]];
/** The low dark-red house in the court (way/33963206). */
export const CLUB: readonly P[] = [[1667.39, -1178.52], [1699.07, -1178.57], [1699.09, -1167.03], [1667.41, -1166.98]];
export const CLUB_Y = 3.5;
/** The pool's edge (way/228889694). */
export const POOL: readonly P[] = [
  [1707.66, -1176.05], [1711.28, -1176.14], [1711.98, -1176.74], [1712.91, -1177.21], [1714.06, -1177.44], [1715.48, -1177.31], [1716.54, -1176.89], [1717.32, -1176.3], [1721.06, -1176.4], [1722.21, -1175.26], [1722.31, -1171.35],
  [1721.06, -1170.09], [1716.84, -1169.99], [1716.05, -1169.11], [1715.1, -1168.61], [1713.78, -1168.52], [1712.51, -1169], [1711.58, -1169.85], [1707.79, -1169.75], [1706.81, -1170.74], [1706.7, -1174.95],
];
/** The pale deck round it, the hot tub in its star of brick, the lawns, the round terrace with the tables. */
export const DECK = { x0: 1700.6, x1: 1734, z0: -1181.8, z1: -1165.4 } as const;
export const TUB = { x: 1728.2, z: -1173.2, r: 1.5 } as const;
export const LAWNS: readonly (readonly [number, number, number, number])[] = [[1735.4, 1757.6, -1180.6, -1167]];
export const TERRACE = { x: 1746.4, z: -1173.8, r: 4.3 } as const;
/** Tables with an umbrella and four chairs: x, z, its cloth. */
export const TABLES: readonly (readonly [number, number, 0 | 1 | 2])[] = [[1744.6, -1175.2, 0], [1748.2, -1172.4, 0], [1703.4, -1179.6, 1], [1703.4, -1167.8, 2], [1731.4, -1179.4, 1]];
/** Loungers: x, z and the way the head points. */
export const LOUNGERS: readonly (readonly [number, number, number, number])[] = [
  ...[1708.4, 1711, 1718.6, 1721.2].map((x) => [x, -1180, 0, -1] as const), ...[1708.4, 1711, 1718.6, 1721.2].map((x) => [x, -1166.9, 0, 1] as const), ...[-1175.6, -1173, -1170.4].map((z) => [1703.6, z, -1, 0] as const),
];
/** Olive trees: x, z, how tall. */
export const OLIVES: readonly (readonly [number, number, number])[] = [[1738, -1178.6, 7.5], [1755.4, -1169, 6.8], [1754.6, -1178.4, 6], [1738.6, -1168.6, 6.4], [1664.9, -1180.2, 5.4]];
/** Shrubs in the strip before the house, on Paradise Road's side: x, z, how wide. */
export const SHRUBS: readonly (readonly [number, number, number])[] = [
  ...[-1200, -1197.4, -1194.6, -1191.4, -1188.6, -1185.4].map((z, i) => [1631.2, z, 0.45 + (i % 3) * 0.12] as const), ...[-1160.4, -1157.6, -1154.4, -1151.6, -1148.8, -1145.4].map((z, i) => [1631.2, z, 0.45 + (i % 3) * 0.12] as const),
];
export const WAITING: readonly (readonly [number, number, number])[] = [[1629.4, -1178, 2.4], [1628.8, -1177.4, -0.6], [1629.6, -1167, 1.2], [1664, -1172.6, 1.4]];
