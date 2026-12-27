// Allure Las Vegas, 200 West Sahara Avenue: 41 floors of flats, 142 m, after the map's outlines (OpenStreetMap, metres east and south of the world's middle)
// and photographs of 2024 to 2026: cream piers with strips of blue glass between them, stacks of white balconies, a bow of glass in the middle of the south
// side with a glass drum and a white hoop over it. West of it a low house with the lobby at the drive and the pool on its roof.
import type { P2 } from './heroFaces.ts';

export const ALLURE = {
  id: 'hero-allure',
  zone: 'Allure Las Vegas',
  ways: ['way/134935559', 'way/977762386'],
  origin: { x: 1200, z: -3238 },
  site: { x0: 1080, x1: 1270, z0: -3272, z1: -3212 },
} as const;

/** The bow of glass, from its east end to its west end, 1.7 m proud of the map's line between them. */
const BOW: readonly P2[] = Array.from({ length: 7 }, (_, i): P2 => {
  const t = (i + 1) / 8;
  return [1232.01 - 16.29 * t, -3221.1 + 1.7 * Math.sin(t * Math.PI)];
});
/**
 * The tower's outline, west end first, over the north, back along the south: each corner with what stands on the wall from there to the next one, as somebody
 * before it sees it from right to left. P is plain wall, G a strip of glass, W a wall with one window, B a balcony on every floor; then the width in metres.
 */
export const WALLS: readonly (readonly [P2, string])[] = [
  [[1187.96, -3241.25], 'P1 W3.4 P1.3'], [[1191.34, -3245.81], 'P1'], [[1190.38, -3246.41], 'B4.4'], [[1192.79, -3250.14], 'P2'], [[1191.22, -3251.21], 'P1.4 G2.2 P1.8 G2.2 P1.4'],
  [[1196.41, -3258.55], 'P1 W3 W3 P1.1'], [[1203.29, -3254.22], 'P3'], [[1206.31, -3254.71], 'B4.4'], [[1210.65, -3253.99], 'B5.6'], [[1215.84, -3251.94], 'P1.6 G2.2 P1.6'],
  [[1219.82, -3248.22], 'P.8 G2.2 P.6 G2.2'], [[1225.37, -3248.05], 'P.6 G2.2 P.6 G2.2 P.6'], [[1231.41, -3247.86], 'P1.9 G2.2 P2'], [[1236.31, -3251.49], 'B5.3'], [[1241.34, -3253.3], 'B3.8'],
  [[1245.11, -3253.52], 'B3.8'], [[1248.91, -3252.91], 'P.8 W2.8 W2.8 P.8'], [[1255.18, -3256.16], 'P1 G2.2 P1.8 G2.2 P1'], [[1258.81, -3248.83], 'P1.4'], [[1257.61, -3248.11], 'B5.4'],
  [[1260.14, -3243.3], 'P1.5'], [[1258.93, -3242.46], 'P1.2 W4 P1.3'],
  [[1261.83, -3236.69], 'B4.2 W3 P.8 G2 P.5 G2 P.8'], [[1250.5, -3229.48], 'P.9 B4.4 P1.1 G2 P.5 G2 P1.2'], [[1240.1, -3222.87], 'P1.6 G2.2 P1.6 B2.9'], [[1232.01, -3221.1], 'G2.2'],
  ...BOW.map((p): readonly [P2, string] => [p, 'G2.2']),
  [[1215.72, -3221.1], 'B2.9 P1.4 G2.1 P1'], [[1208.72, -3223.47], 'P1.3 G2.2 P.5 G2.2 P1'], [[1202.57, -3227.3], 'P1 B5 P.8'], [[1197.36, -3231.64], 'P1.2 G2.2 P.5 G2.2 P.7'],
  [[1192.59, -3236.46], 'P.8 W3 B2.9'],
];
export const RING: readonly P2[] = WALLS.map(([p]) => p);
/** Its floors, and the three steps of its top: the ends, the shoulders, the middle. */
export const HIGH = { podium: 17.6, floor: 3.24, ends: 120.9, shoulders: 127.4, middle: 133.9 } as const;
const pick = (at: (p: P2) => boolean): P2[] => RING.filter(at);
export const SHOULDERS = pick(([x]) => x > 1202.5 && x < 1250.6);
export const MIDDLE = pick(([x]) => x > 1208.7 && x < 1241.4);
/** The drum over the bow, and the hoop on it. */
export const DRUM = { x: 1224, z: -3230.4, r: 8.2, top: 140.2, hoop: 9 } as const;

/** The low house: the lobby at its round corner, the pool on its roof. */
export const HOUSE: readonly P2[] = [
  [1164.76, -3264.78], [1165.02, -3269.23], [1169.87, -3268.95], [1173.56, -3268.95], [1173.05, -3260.3], [1162.31, -3255.37], [1166.75, -3247.05], [1167.26, -3243.83], [1165.04, -3239.42],
  [1158.91, -3231.6], [1155.16, -3228.9], [1149.7, -3225.16], [1143.9, -3223.8], [1139.31, -3222.78], [1084.24, -3227.02], [1091.41, -3253.41], [1093.79, -3262.15], [1093.89, -3268.89],
];
export const DECK = { roof: 13.4, rail: 14.6 } as const;
/** The lobby's wall, from the left of somebody on the drive to his right, and the roof over its doors. */
export const LOBBY = { left: [1158.91, -3231.6] as P2, right: [1165.04, -3239.42] as P2, under: 5.7, top: 6.5, rx: 8.6, ry: 5.4, posts: [5.3, 1.1] as P2 } as const;
/** The concierge, in the lobby wall's own numbers: along it and out from it. */
export const CONCIERGE: P2 = [2.4, 1.5];

/** The island inside the drive: its bed, and the lawn on it. */
export const ISLAND: readonly P2[] = [[1158.6, -3214.6], [1160, -3218.6], [1163.6, -3222.4], [1169.6, -3225.2], [1176, -3226], [1183, -3225.2], [1189.4, -3222.2], [1193.6, -3218.2], [1195.4, -3214.6]];
export const LAWN: readonly P2[] = [[1162, -3214.8], [1163.6, -3218], [1167.4, -3220.8], [1173.4, -3222.2], [1179.4, -3221.6], [1184, -3219.4], [1187, -3216.6], [1188, -3214.8]];
export const FRONT_BED: readonly P2[] = [[1206.4, -3214.4], [1206.2, -3219], [1262, -3219], [1262, -3214.4]];
/** The sign at the street: a leaning blade, white and blue. */
export const SIGN = { x: 1190.2, z: -3216.2, yaw: 1.42, h: 8.6 } as const;
export const PALMS: readonly P2[] = [
  [1163.4, -3220.6], [1168.6, -3223.2], [1174, -3224.3], [1179.4, -3224.1], [1184.4, -3222.7], [1188.8, -3220.2],
  [1209.4, -3216.8], [1216.6, -3216.6], [1231.6, -3216.6], [1239, -3216.8], [1246.4, -3216.8], [1253.8, -3216.8],
];
/** Everything that stands on the ground by itself, with half its width: none of it on the road or a walk (checks/unit/westtowers.test.mjs). */
export const THINGS: readonly (readonly [string, P2, number])[] = [['the sign', [SIGN.x, SIGN.z], 0.8], ...PALMS.map((p) => ['a palm', p, 0.5] as const)];
