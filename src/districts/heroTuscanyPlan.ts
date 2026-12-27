// Where the Tuscany stands off Flamingo Road (heroTuscany.district.ts): the mapped outline of its casino and lobby in two parts, the heights read off
// photographs, its roofs, its two canopies, and what grows before them. World metres.
import type { P } from './hallKit.ts';

export const ORIGIN = { x: 1120, z: 190 } as const;

/** way/397861154, east part: the casino. */
export const CASINO: readonly P[] = [
  [1101.87, 167.12], [1112.86, 167.07], [1112.88, 172.38], [1133.59, 172.32], [1150.91, 172.32], [1196.59, 172.24], [1196.67, 193.07], [1196.84, 233.54], [1151.08, 233.72], [1151.1, 240.37], [1148.37, 240.38], [1148.31, 241.48],
  [1146.75, 242.59], [1144.33, 243.3], [1139.74, 242.54], [1138.29, 241.57], [1138.36, 240.44], [1135.07, 240.46], [1135.03, 234.17], [1104.11, 234.34], [1103.87, 191.55],
];
/** West part: the hotel's lobby, and the walk to the casino. */
export const LOBBY: readonly P[] = [
  [1047, 156.08], [1046.97, 144.14], [1062.57, 144.09], [1082.55, 143.92], [1101.78, 143.85], [1101.87, 167.12], [1103.87, 191.55], [1099.32, 191.57], [1098.5, 193.03], [1097.1, 193.84], [1095.56, 193.9], [1094.23, 192.95], [1093.34, 191.61],
  [1092.93, 189.94], [1093.89, 188.27], [1095.39, 187.16], [1095.39, 172.69], [1087.5, 172.71], [1087.5, 174.16], [1048.94, 174.26], [1048.93, 170.52], [1041.31, 170.54], [1041.28, 160.92], [1043, 160.91], [1042.98, 156.09],
];
/** way/397861155: the spa, beside the pools. */
export const SPA: readonly P[] = [[1035.89, 268.45], [1057.8, 268.33], [1057.95, 288.34], [1036.08, 288.58]];

/** The tops of the plain walls. */
export const TOP = { casino: 8.4, lobby: 6.7, spa: 4.4 } as const;

/** Blocks that stand up out of them under a hipped roof: x0, x1, z0, z1, wall, rise. */
export const BLOCKS = {
  name: { x0: 1133.6, x1: 1158.4, z0: 172.32, z1: 190, y: 13.6, rise: 3.5 },
  east: { x0: 1164, x1: 1183.6, z0: 171.9, z1: 185, y: 10.8, rise: 2.7 },
  corner: { x0: 1102.6, x1: 1112.9, z0: 166.9, z1: 176.6, y: 12.4, rise: 1.9 },
  hotel: { x0: 1062.4, x1: 1083, z0: 144, z1: 159.6, y: 10, rise: 2.9 },
  bell: { x0: 1088.6, x1: 1095.6, z0: 143.6, z1: 150.6, y: 9.8, rise: 1.5 },
} as const;
/** Tiled roofs on the plain walls, ridge along x or z. */
export const RIDGES: readonly (readonly [x0: number, x1: number, z0: number, z1: number, y: number, rise: number, along: 'x' | 'z'])[] = [
  [1112.9, 1133.6, 172.4, 180.6, 8.4, 1.7, 'x'], [1158.4, 1164, 172.4, 180.6, 8.4, 1.7, 'x'], [1183.6, 1196.6, 172.4, 180.6, 8.4, 1.7, 'x'], [1187.6, 1196.6, 180, 201, 8.4, 1.8, 'z'],
  [1104.1, 1112.8, 176.6, 203, 8.4, 1.7, 'z'],
  [1047.2, 1062.4, 144.3, 156, 6.7, 2, 'x'], [1043.2, 1087.4, 159, 174, 6.7, 2.6, 'x'], [1083, 1101.6, 150.6, 161, 6.7, 2, 'x'], [1095.6, 1103, 161, 190, 6.7, 1.7, 'z'],
];

/** The canopies over the two drives: a tiled gable on four big piers, open under flat arches. */
export const CANOPY = { x0: 1133.4, x1: 1150.7, z0: 149.3, z1: 172.3, eaves: 6.2, rise: 3, spring: 3.9, crown: 5.25, pier: 1.8 } as const;
export const CANOPY_HOTEL = { x0: 1062.7, x1: 1082.4, z0: 125.2, z1: 144.0, eaves: 6.2, rise: 3, spring: 3.9, crown: 5.25, pier: 1.8 } as const;

/** The round bed with the bronze fountain in it, where the drive bends. */
export const FOUNTAIN = { x: 1121.2, z: 148.4, r: 5.4 } as const;
/** The sign beside the way in from Flamingo Road. */
export const PYLON = { x: 1204, z: 83.4 } as const;

/** Fan palms and date palms: x, z, height. */
export const FANS: readonly (readonly [number, number, number])[] = [
  [1115.4, 169.6, 9.6], [1120.8, 169.2, 10.8], [1126, 169.8, 9.2], [1130.8, 168.8, 11.4], [1154, 169.2, 11], [1158.8, 168.6, 12.2], [1163, 169.4, 10], [1168.4, 168.2, 11.6], [1173.8, 168.8, 10.4], [1180.2, 168.4, 12], [1187, 169, 10.8], [1193, 168.6, 11.8],
  [1130.8, 151, 12.4], [1128.6, 154, 11], [1160, 152, 12], [1168, 150.6, 13], [1174.6, 148.6, 11.4],
  [1060.2, 141.8, 10], [1052, 141.4, 11.2], [1044.6, 141.6, 10.2], [1086.4, 143, 9.4], [1099.4, 142.8, 9.8],
  [1098.6, 128.4, 11.6],
];
export const DATES: readonly (readonly [number, number, number])[] = [
  [1156, 154, 6.4], [1165, 154.2, 7], [1173.6, 153.4, 6.2], [1161.4, 146.6, 7.2], [1169.6, 146.2, 6.4], [1058.6, 128.4, 7], [1087.6, 129.6, 6.6], [1093, 131.6, 7],
];
/** Clipped box beside the doors and along the drives: x, z, half its width and depth. */
export const HEDGES: readonly (readonly [number, number, number, number])[] = [
  [1116.6, 166.4, 3, 0.7], [1124, 166.4, 3, 0.7], [1156.6, 166.2, 3, 0.7], [1167, 166.2, 5, 0.7], [1180, 166.2, 5, 0.7], [1191, 166.2, 3.6, 0.7],
  [1156, 148.4, 4, 0.7], [1168, 148.4, 5, 0.7],
];
export const BEDS: readonly (readonly [number, number, number, number])[] = [
  [1123.4, 168.8, 9.4, 3.2], [1174, 168.6, 21.6, 3.2], [1166, 150.4, 11.4, 5.6], [1052.6, 141.6, 8.6, 1.7], [1093, 129.4, 7, 2.6],
];
