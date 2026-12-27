// Trump International Hotel Las Vegas: the map's outlines (OpenStreetMap, metres east and south of the world's middle) and the numbers read off photographs.
// The tower of 64 storeys (the hotel counts from its garage, and leaves some numbers out) stands on a base of six; its doors are on Fashion Show Drive, south.
import type { P2 } from './heroFaces.ts';

export const TRUMP = {
  id: 'hero-trump',
  zone: 'Trump International',
  ways: ['way/111380666', 'way/1582509674'],
  origin: { x: 3, z: -1616 },
  site: { x0: -44, x1: 50, z0: -1676, z1: -1558 },
} as const;

/** The base, 24 m to the top of its parapet. */
export const PODIUM: readonly P2[] = [
  [46.6, -1672.38], [45.95, -1584.84], [-40.32, -1585.48], [-39.86, -1646.3], [-32.95, -1646.24], [-32.88, -1655.43],
  [-21.84, -1655.35], [-21.77, -1664.45], [-10.71, -1664.36], [-10.65, -1672.81],
];
export const BASE = { top: 24, deck: 22.7, sill: 10.2, head: 19.5, ledge: 9.5 } as const;

/** The tower's plan, with its two steps on each long side and the bay in the middle of each end. */
export const TOWER: readonly P2[] = [
  [43.2, -1624.05], [43.13, -1614.45], [32.98, -1614.53], [32.97, -1613.01], [22.96, -1613.09], [22.95, -1611.69], [-17.28, -1611.99],
  [-17.27, -1613.39], [-26.8, -1613.45], [-26.79, -1614.97], [-36.91, -1615.05], [-36.84, -1624.65], [-38.87, -1624.67], [-38.79, -1635.03],
  [-36.76, -1635.01], [-36.69, -1644.25], [-26.56, -1644.18], [-26.55, -1645.94], [-17.03, -1645.86], [-17.01, -1647.38], [23.21, -1647.08],
  [23.2, -1645.56], [33.21, -1645.49], [33.2, -1643.73], [43.35, -1643.66], [43.27, -1634.41], [45.28, -1634.4], [45.2, -1624.04],
];
/** Fifty-one floors of glass, then the white crown, higher at every step towards the middle. */
export const GLASS = { from: 24, floors: 51, top: 181.5 } as const;
export const CROWN: readonly { readonly ring: readonly P2[]; readonly top: number }[] = [
  { ring: [[-36.9, -1644.25], [43.3, -1643.7], [43.2, -1614.45], [-36.85, -1615.05]], top: 190.6 },
  { ring: [[-38.85, -1635.03], [45.28, -1634.4], [45.2, -1624.04], [-38.85, -1624.67]], top: 192.8 },
  { ring: [[-26.6, -1645.94], [33.2, -1645.5], [33, -1613.01], [-26.8, -1613.45]], top: 192.8 },
  { ring: [[-17.03, -1647.38], [23.21, -1647.08], [22.95, -1611.69], [-17.28, -1611.99]], top: 195 },
];

/** The roof over the drive: a wide low strip along the whole front, and in the middle of it the deep part that cars pass under. */
export const CANOPY = {
  under: 5.9,
  top: 9.5,
  strip: { x0: -27.84, x1: 34.63, z0: -1585.2, z1: -1579.7 },
  deep: { x0: -17.1, x1: 22.5, z0: -1579.7, z1: -1567.2 },
  /** Its posts: along the street, and along the walk before the doors. */
  posts: [-16.3, -6.8, 2.7, 12.2, 21.7] as readonly number[],
  south: -1568,
  north: -1580.3,
} as const;

/** Where the drive goes in under the base, at both ends of the front. */
export const GATES: readonly { readonly x: number; readonly w: number; readonly h: number }[] = [{ x: -36.75, w: 3.6, h: 4.7 }, { x: 42.15, w: 3.6, h: 4.7 }];
/** The doors, west to east: the lobby's five between the posts, then two for the residents' lifts. */
export const DOORS: readonly { readonly x: number; readonly w: number; readonly lobby: boolean }[] = [
  { x: -11.5, w: 8, lobby: true }, { x: -2, w: 8, lobby: true }, { x: 7.5, w: 8, lobby: true }, { x: 17, w: 8, lobby: true },
  { x: 25.6, w: 3.6, lobby: false }, { x: 31.2, w: 3.6, lobby: false },
];
export const DOORMAN: P2 = [-2, -1582.2];
/** The hotel's name at the street, read from both ways along it. */
export const SIGN = { x: 45, z: -1563.6, w: 4.4, h: 2.7 } as const;
export const GLOBES: readonly P2[] = [[-20, -1561.2], [-7, -1561.2], [6, -1561.2], [19, -1561.2]];
/** The walk through the green from the street to the doors. */
export const WALK = { x0: -3.7, x1: -1.1 } as const;
/** The green in front of the canopy, between the drive and the street, on both sides of that walk, and the corners west and east of it. */
export const BEDS: readonly (readonly P2[])[] = [
  [[-24.5, -1565.8], [-3.7, -1565.8], [-3.7, -1558.8], [-26.5, -1558.8], [-26.5, -1562]],
  [[-1.1, -1565.8], [29.5, -1565.8], [30.5, -1562], [30.5, -1558.8], [-1.1, -1558.8]],
  [[-42.5, -1565.8], [-33, -1565.8], [-33, -1557.5], [-42.5, -1557.5]],
  [[37, -1565.8], [50, -1565.8], [50, -1558.6], [37, -1558.6]],
];
export const SHRUBS: readonly P2[] = [[41.6, -1561.6], [42.6, -1563.6], [47.6, -1562], [48.2, -1564], [39.6, -1564.6], [-40.4, -1564.6], [-36.6, -1561.8], [-40.8, -1563]];
/** Palms at the street, and those that stand on the base's roof along its south and west edges. */
export const PALMS: readonly P2[] = [
  [-22.5, -1562.6], [-13.5, -1562.2], [0.8, -1562.2], [12.5, -1562.2], [25.5, -1562.6], [-38.5, -1567], [-38, -1562.4], [40.5, -1566.6], [49, -1566],
  [-42.4, -1590], [-42.4, -1599], [-42.4, -1608], [-42.4, -1617], [-42.4, -1626], [-42.4, -1635],
];
export const ROOF_PALMS: readonly P2[] = [
  ...Array.from({ length: 10 }, (_, i): P2 => [-35 + i * 8.4, -1587.6]), ...Array.from({ length: 6 }, (_, i): P2 => [-37.9, -1595 - i * 8.4]),
];
export const POOL = { x0: -8.4, x1: 17.1, z0: -1598, z1: -1589.8 } as const;
/** Everything that stands on the ground by itself, with half its width: none of it on the road or a walk (checks/unit/westtowers.test.mjs). */
export const THINGS: readonly (readonly [string, P2, number])[] = [
  ['the sign', [SIGN.x, SIGN.z], 0.6], ...GLOBES.map((p) => ['a globe lamp', p, 0.3] as const), ...PALMS.map((p) => ['a palm', p, 0.5] as const),
  ...CANOPY.posts.flatMap((x) => [['a post', [x, CANOPY.south], 0.6] as const, ['a post', [x, CANOPY.north], 0.6] as const]),
];
