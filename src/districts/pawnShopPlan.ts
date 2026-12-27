// The Gold & Silver Pawn Shop, 713 Las Vegas Boulevard South, and Pawn Plaza over the parking lot from it, after photographs and the map. Two frames, both seen
// from their fronts: the shop's looks west over the Boulevard, the plaza's north over the lot. Pure numbers: the test reads them too.
export type P = readonly [number, number];
export interface Front {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
}

export const PAWN = {
  id: 'hero-pawn-shop',
  zone: 'Gold & Silver Pawn Shop',
  origin: { x: 2452, y: 0, z: -5170 },
  site: { x0: 2418, x1: 2486, z0: -5216, z1: -5120 },
  ways: ['way/228527745', 'way/1380168235', 'way/1380483073', 'way/1380483074'],
} as const;
export const SHOP: Front = { x: 2453.62, z: -5197.85, yaw: -2.0334 };
export const PLAZA: Front = { x: 2431, z: -5153.97, yaw: 2.6763 };
export const on = (f: Front, u: number, v: number): P => [f.x + u * Math.cos(f.yaw) + v * Math.sin(f.yaw), f.z - u * Math.sin(f.yaw) + v * Math.cos(f.yaw)];

/** The shop's outline on the map, and in its frame: half its width, the height of its parapet. */
export const OUTLINE: readonly P[] = [[2446.89, -5184.35], [2453.82, -5197.4], [2452.99, -5198.16], [2460.35, -5211.34], [2480.94, -5200.43], [2473.82, -5187.47], [2475.59, -5186.25], [2471.99, -5179.42], [2468.51, -5172.44]];
export const HALF = 15.08;
export const TOP = 6.1;
/** The recess with the doors in it, and the room behind. */
export const DOOR = { u: 9.1, w: 2.7, h: 2.75, deep: 1.1 } as const;
export const ROOM = { u0: 2.6, u1: 13.8, v0: -8.8, v1: -1.3, top: 3.5 } as const;
export const COUNTER = { u0: 3.7, u1: 12.6, v0: -6.6, v1: -5.8 } as const;
/** From the street into the shop and to the counter. */
export const WAY: readonly P[] = [[9.1, 1.7], [9.1, -0.5], [9.1, -2.4], [8.6, -4.6]];
/** The people in line, from the door on. */
export const LINE: readonly P[] = [[6.9, 0.55], [6.1, 0.5], [5.2, 0.6], [4.4, 0.5], [3.3, 0.55], [2.5, 0.6], [1.5, 0.5], [0.4, 0.55], [-0.5, 0.95]];

/** The plaza is put up from steel cubes `CUBE` long: Rick's on the corner of the Boulevard, then the open court with the sail, then the taqueria. */
export const CUBE = 4.2;
export const STOREY = 3.45;
export const RICK = { u0: -16.8, u1: 0, v0: -11.8, v1: -0.2 } as const;
export const COURT = { u0: -33.6, u1: -16.8, v0: -11.8, v1: 3.4, shops: -2.4 } as const;
export const END = { u0: -40.1, u1: -33.6, v0: -11.8, v1: 3.4 } as const;
/** Where one orders: a hatch in Rick's front, the candy counter in the court, the taqueria's window. */
export const HATCH: Readonly<Record<'smoke' | 'candy' | 'tacos', P>> = { smoke: [-6.3, 0.6], candy: [-23.1, -1.6], tacos: [-36.85, 4.2] };
/** Picnic tables in the court. */
export const TABLES: readonly P[] = [[-19.3, 1.1], [-26.4, 1.1], [-29.8, 1.1]];
/** The stair along the end house up to the deck over the candy shop, and the bar behind the deck: a room with a round front over the corner. */
export const STAIR = { u0: -33.5, u1: -32.1, v: COURT.shops, n: 20, rise: STOREY / 20, run: 0.29 } as const;
export const BAR = { u: -8.8, v: -6, r: 5.3, h: 2.75 } as const;
/** From the lot up the stair, over the deck, into the bar and out on the corner's terrace, with the height under his feet. */
export const CLIMB: readonly (readonly [number, number, number])[] = [[-32.8, 3.7, 0], [-32.8, 0.4, STOREY / 2], [-32.8, -3.2, STOREY], [-22, -4.6, STOREY], [-16.8, -4.4, STOREY], [-11, -5, STOREY], [-6, -9.4, STOREY]];
