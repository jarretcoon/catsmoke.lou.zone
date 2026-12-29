// The BLVD boutique apartments, 2211 Las Vegas Boulevard South, once the Holiday Motel: three wings of two floors round two brick courts, the office on the
// corner with its tall white sign, a pool behind an iron fence. Outline from OpenStreetMap (way/364840693), the rest after photographs.
//
// Everything there is square to one line, so the places are given in the motel's own metres: u along the wings, away from the Boulevard, v across them,
// toward the south; the office's corner on the sidewalk is 0, 0. `at` turns them into the world's.
type P = readonly [number, number];

export const ORIGIN = { x: 1550, z: -3395 } as const;
export const CORNER = { x: 1510.9, z: -3408.5, cos: 0.8837879163470618, sin: 0.4678877204190327 } as const;
export const YAW = -Math.atan2(CORNER.sin, CORNER.cos);
export const at = (u: number, v: number): P => [CORNER.x + u * CORNER.cos - v * CORNER.sin, CORNER.z + u * CORNER.sin + v * CORNER.cos];
export const of = (x: number, z: number): P => [(x - CORNER.x) * CORNER.cos + (z - CORNER.z) * CORNER.sin, -(x - CORNER.x) * CORNER.sin + (z - CORNER.z) * CORNER.cos];
/** A rectangle in the motel's metres, as a ring in the world. */
export const rect = (u0: number, u1: number, v0: number, v1: number): P[] => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];

/** The map's outline, all in one. */
export const OUTLINE: readonly P[] = [
  [1504, -3386.1], [1515.3, -3380.4], [1519.3, -3367.7], [1528.7, -3362.9], [1531.8, -3367.2], [1567.8, -3348.4], [1586.3, -3381.9], [1526.8, -3413.4], [1521.5, -3402.8], [1510.9, -3408.5], [1520.8, -3425.7], [1592, -3391.2],
  [1602.9, -3413.4], [1544, -3444.9], [1540.7, -3439.1], [1531.9, -3443.6], [1540.2, -3458.6], [1615, -3418.3], [1599.6, -3387.2], [1598.2, -3384.1], [1600, -3383.2], [1596.3, -3376.1], [1594.7, -3376.8], [1572, -3334.2], [1491.3, -3377.3],
  [1496.6, -3387.9], [1502.9, -3384.4],
];

export const EAVES = 5.6;
export const FLOORS = [0, 2.85] as const;
/** How high the roofs' ridges are over the eaves, and how far the eaves hang over. */
export const ROOF = { rise: 1.75, over: 0.65 } as const;
/** The houses: [u0, u1, v0, v1]. */
export const NORTH = [2.4, 88.6, -57.6, -47.5] as const;
export const NORTH_HEAD = [2.4, 12, -47.5, -41] as const;
export const EAST = [79.1, 88.6, -47.5, 26.6] as const;
export const MIDDLE = [12, 79.1, -22.4, -11.8] as const;
export const SOUTH = [37.8, 88.6, 26.6, 36.9] as const;
export const OFFICE = [0, 12, -20, 0] as const;
export const OFFICE_H = 3.9;
/** The low white house south of the pool, one floor. */
export const HALL: readonly P[] = ([[-2.8, 36.8], [-2.8, 25], [4.4, 25], [4.4, 23], [17, 22.8], [26.5, 32], [37.8, 32], [37.8, 36.8]] as const).map(([u, v]) => at(u, v));
export const HALL_H = 4.6;

/** The fronts on the courts, walked with the court on the right: from, to, and how many deep bays each has between its brick walls. */
export interface Side {
  readonly from: P;
  readonly to: P;
  readonly n: number;
}
export const SIDES: readonly Side[] = [
  { from: at(12, -47.5), to: at(79.1, -47.5), n: 5 },
  { from: at(79.1, -47.5), to: at(79.1, -22.4), n: 2 },
  { from: at(79.1, -22.4), to: at(12, -22.4), n: 5 },
  { from: at(12, -11.8), to: at(79.1, -11.8), n: 5 },
  { from: at(79.1, -11.8), to: at(79.1, 26.6), n: 3 },
  { from: at(79.1, 26.6), to: at(37.8, 26.6), n: 3 },
];
/** How wide a brick wall between two bays is, and how deep the bays go in. */
export const BRICK = 4.5;
export const DEEP = 1.6;

/** The iron fence round the pool, from the white house to the south wing; the gates of the two courts stand open. */
export const FENCE: readonly P[] = ([[17.2, 22.6], [19, 17], [22.4, 12.4], [27, 9], [32, 7.2], [37, 6.6], [39.6, 7.4], [40.6, 9.4], [41, 12], [41, 19], [42, 22], [42.6, 26.5]] as const).map(([u, v]) => at(u, v));
/** Gates: the ends of the opening at u, and the leaf slid aside. */
export const GATES = [
  { u: 48.6, v0: -5.4, v1: 6.6, leaf: [-11.6, -5.4], post: [] },
  { u: 14, v0: -41.6, v1: -28.2, leaf: [-47.3, -41.6], post: [-22.6] },
] as const;

export const SIGN = { u: 1.7, v: -2.2, wide: 2.4, deep: 0.9, y: 8.4, board: { u0: -3.6, u1: 4.6, h: 4.3 } } as const;
export const DESK = { u: 8.15, v: 0, half: 0.95, h: 2.35 } as const;

/** Tall fan palms inside the fence, and dark cypresses beside the bays: u, v, how tall. */
export const FANS: readonly (readonly [number, number, number])[] = [[19.6, 20.4, 15], [23.6, 13.6, 13], [28.6, 10, 16.5], [33.6, 8.4, 12.5], [37.2, 8.2, 15.5], [39.6, 10.6, 13.5], [39.9, 17.4, 17], [40.8, 23.4, 14], [56.4, 9.4, 15], [61, 9.8, 12.6]];
export const STALL_W = 2.75;
/** Where the drive runs close to a house, cars stand along it, one behind the other. */
export const KERB_STEP = 6.2;
/** Rows of stalls: the first one's middle, how many, how far apart, along u or v, which way the noses look, how many of them are taken. */
export interface Row {
  readonly u: number;
  readonly v: number;
  readonly n: number;
  readonly step: number;
  readonly along: 'u' | 'v';
  readonly nose: number;
  readonly full: number;
  readonly seed: number;
}
export const ROWS: readonly Row[] = [
  { u: 18, v: -43.9, n: 22, step: STALL_W, along: 'u', nose: Math.PI, full: 0.6, seed: 5 },
  { u: 18, v: -26, n: 22, step: STALL_W, along: 'u', nose: 0, full: 0.5, seed: 17 },
  { u: 17, v: -8.1, n: 9, step: STALL_W, along: 'u', nose: Math.PI, full: 0.45, seed: 29 },
  { u: 51, v: -8.1, n: 10, step: STALL_W, along: 'u', nose: Math.PI, full: 0.6, seed: 41 },
  { u: 76.6, v: -5, n: 5, step: KERB_STEP, along: 'v', nose: 0, full: 0.7, seed: 53 },
];
/** The island in the middle of the drive's loop, with palms and beds. */
export const ISLAND = [54, 63.5, 7, 12] as const;
export const WAITING: readonly (readonly [number, number, number])[] = [[6.2, 1.5, 0.4], [10.6, 1.3, -0.5], [24, 6.2, 2.6]];
