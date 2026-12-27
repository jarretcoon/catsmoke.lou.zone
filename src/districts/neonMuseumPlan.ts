// The Neon Museum, 770 Las Vegas Boulevard North, in numbers: the shell of the old La Concha lobby, the low house behind it, and the Boneyard with its path.
// Outlines are OpenStreetMap's, what stands in the yard is read off photographs and a film from the air. Everything is in the museum's own frame: u along
// McWilliams Avenue to the east, v away from it to the south, metres. heroNeonMuseum.district.ts builds it, checks/unit/downtown-east.test.mjs checks it.

export type P = readonly [number, number];

export const MUSEUM = {
  id: 'hero-neon-museum',
  zone: 'The Neon Museum',
  origin: { x: 3364, z: -6854 },
  site: { x0: 3328, x1: 3411, z0: -6946, z1: -6793 },
  /** The frame's own zero and the way it lies. */
  frame: { x: 3356.5, z: -6892.3, yaw: -0.489 },
  /** The outlines of the map that are drawn here: the lobby, and the house behind it. */
  ways: ['way/543178410', 'way/543178405'],
} as const;

const [COS, SIN] = [Math.cos(MUSEUM.frame.yaw), Math.sin(MUSEUM.frame.yaw)];
/** Where a point of the museum is on the map. */
export const world = (u: number, v: number): P => [MUSEUM.frame.x + u * COS + v * SIN, MUSEUM.frame.z - u * SIN + v * COS];

/** The shell: six lobes round a middle, the three towards the street kept. `foot`: where a valley between two lobes comes down; `tip`: how far a lobe reaches. */
export const SHELL = { u: -0.5, v: 0, foot: 9.5, tip: 12.5, crown: 5, peak: 8.5, glass: 8.05, lobes: [270, 210, 150], door: 0.95 } as const;

/** The yard's walls, all round, from the gate east; its gate; the ground inside. */
export const WALL = { y: 2.1, t: 0.22 } as const;
export const GATE = { u0: 14.2, u1: 20.4, v: -11.6 } as const;
export const WALLS: readonly (readonly P[])[] = [
  [[6.4, -11.6], [14.2, -11.6]],
  [[20.4, -11.6], [45, -11.6], [47.2, -10.6], [48.3, -8.4], [48.3, 80.6], [17, 80.6], [17, 11.6]],
];
export const YARD: readonly P[] = [[6.4, -11.6], [45, -11.6], [47.2, -10.6], [48.3, -8.4], [48.3, 80.6], [17, 80.6], [17, 10.2], [6.4, 10.2]];
/** The house behind the shell, and the dark glass link between the two. */
export const HOUSE = { u0: 7.6, u1: 23.4, v0: -4.9, v1: 9.9, h: 4.4 } as const;
export const LINK: readonly P[] = [[4.25, -8.2], [8.4, -6.9], [7.6, 9.9], [-0.6, 6.5], [-5.2, 8.2]];
/** Three sails over the terrace east of the house. */
export const SHADE = { u0: 23.6, u1: 34.6, v0: -5.6, v1: 9.2 } as const;

/** The bed of signs in the middle: the path runs all round it. */
export const ISLAND: readonly P[] = [[32.5, 14.4], [34.6, 16.4], [36.2, 20], [36.9, 26], [36.9, 52], [36.4, 60], [34.8, 66], [32.5, 68.6], [30.4, 66], [28.8, 60], [28.3, 52], [28.3, 26], [28.9, 20], [30.4, 16.4]];
/** The edges of the beds along the walls, on the path's side. */
export const BEDS: readonly (readonly P[])[] = [
  [[21.6, -8.2], [29, -7.9], [37, -7.7], [40.5, -6.6], [42.8, -3.2], [43.1, 4], [42.9, 20], [42.7, 36], [43, 52], [42.6, 66], [40.6, 73.6], [36, 74.8], [26, 75], [23.2, 73], [22.4, 60], [22.6, 44], [22.4, 28], [22.7, 14.2], [20.6, 12.4], [17.2, 12.2]],
];

/** Which way a sign looks, in quarter turns from the south: 1 east, -1 west, 2 north. */
export interface Placed {
  readonly at: P;
  readonly look: number;
  /** How much ground it takes: along it, and from `back` behind its foot to `front` before it. */
  readonly w: number;
  readonly back: number;
  readonly front: number;
  readonly h: number;
}
const s = (u: number, v: number, look: number, w: number, h: number, back = 1.2, front = 0.5): Placed => ({ at: [u, v], look, w, back, front, h });

/** Every sign of the yard. */
export const SIGNS = {
  concha: s(26.2, -9.4, 0, 6.6, 3.4),
  planet: s(35, -9.5, 0, 9.6, 3),
  guitar: s(43.6, -7.6, -0.62, 3.2, 22, 1.4, 0.8),
  letters: s(45.6, -1.6, -1, 5, 2.6),
  sahara: s(45.5, 5.2, -1, 8, 3.6),
  horseshoe: s(45.5, 14.4, -1, 8.6, 5),
  moulin: s(45.4, 27, -1, 13, 5.6),
  nugget: s(45.6, 39.6, -1, 8.6, 4.2),
  yucca: s(45.5, 48.2, -1, 5.4, 5.6),
  duck: s(45.4, 55.6, -1, 5.4, 4.2),
  barn: s(45.5, 63, -1, 5.6, 5.6),
  blackjack: s(44.6, 71.2, -0.8, 5.4, 4),
  rose: s(33.4, 78, 2, 11.6, 4.6),
  center: s(23.6, 77.2, 1.75, 5.4, 4),
  arrow: s(19.7, 68.4, 1, 4.6, 4),
  plume: s(19.8, 61, 1, 5, 4.8),
  chapel: s(19.8, 52.8, 1, 4.6, 6),
  hotel: s(19.6, 44.6, 1, 7, 3.8),
  mart: s(19.6, 35.8, 1, 6.6, 3.6),
  jackpot: s(18.4, 28.6, 1, 6.2, 5.4, 0.6),
  ernie: s(20.2, 28.4, 1, 5.2, 2.4, 0.6),
  loose: s(20.2, 20, 1, 6.6, 2.4),
  jerry: s(32.5, 16.9, 2, 3.6, 3, 0.8, 0.6),
  stardust: s(30.2, 31, -1, 20.8, 5.4, 0.9, 0.6),
  riviera: s(32.5, 27, -1, 7.4, 7.2, 0.3, 0.3),
  liberace: s(35.4, 25, 1, 5.6, 4.4, 0.8),
  sparks: s(33.4, 32.6, 1, 2.6, 10, 1, 1),
  slipper: s(35.2, 38.2, 1, 5, 4.2, 0.8),
  skull: s(32.6, 47, -1.36, 6.6, 5.4, 3, 3),
  lamp: s(32.8, 56.4, 1, 5.4, 4, 1.4, 1.4),
  star: s(31.4, 63, -0.8, 2.6, 3, 0.6),
} as const satisfies Record<string, Placed>;
export type SignName = keyof typeof SIGNS;

/** The middle of the path, from the street through the gate, round the island and back: nothing may stand within a metre of it. */
export const PATH: readonly P[] = [[17.3, -17], [17.3, -8.6], [25, -6.6], [38, -5], [39.8, 6], [39.9, 20], [39.8, 40], [39.8, 58], [38, 69.6], [32.5, 71.4], [27, 69.6], [25.4, 58], [25.4, 40], [25.4, 20], [28, 12.6], [36, 11.4]];
/** From McWilliams' sidewalk to the lobby's desk. */
export const LOBBY: readonly P[] = [[-0.5, -19], [-0.5, -9.2], [-0.5, -6], [-2.9, -2.6]];
export const DESK: P = [-1.75, -0.72];
/** A signboard to read stands at each of these, by the path. */
export const PLACARDS: readonly (readonly [SignName, P, number])[] = [
  ['stardust', [27.7, 33.4], -1],
  ['moulin', [42.1, 33.4], -1],
  ['guitar', [41.3, -4.9], -0.6],
  ['skull', [27.7, 46.2], -1],
  ['sahara', [42.3, 9.8], -1],
  ['horseshoe', [42.2, 19.2], -1],
  ['nugget', [42.1, 43.8], -1],
  ['yucca', [42.3, 51.4], -1],
  ['slipper', [37.4, 41], 1],
  ['lamp', [37.3, 54], 1],
  ['rose', [27.6, 74.6], 2],
  ['concha', [30, -7.4], 0],
];
export const GUIDE: P = [31.8, 11.6];
/** The sign of old letters on the corner over the avenue, looking at the Boulevard and the crossing. */
export const NEON = { at: [-11.6, -40.6] as P, look: -0.32, w: 9.2 } as const;
/** Benches: on the terrace, and one in the yard. */
export const BENCHES: readonly (readonly [P, number])[] = [[[26.8, 7.6], 0], [[31.6, 7.6], 0], [[24.6, 71.8], 0.6]];
