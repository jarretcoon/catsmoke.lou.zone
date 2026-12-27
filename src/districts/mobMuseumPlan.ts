// The Mob Museum, 300 Stewart Avenue: the post office and courthouse of 1933, after photographs and the map. A frame stands at the middle of its front:
// u along Stewart Avenue to the east, v out towards it, y up from the walk. Pure numbers: the test reads them too.
export type P = readonly [number, number];

export const MOB = {
  id: 'hero-mob-museum',
  zone: 'The Mob Museum',
  origin: { x: 2826, y: 0, z: -6424 },
  site: { x0: 2796, x1: 2858, z0: -6458, z1: -6396 },
  frame: { x: 2820.46, z: -6414.18, yaw: -0.4959 },
  ways: ['way/206128504', 'way/1380168247'],
} as const;
const [COS, SIN] = [Math.cos(MOB.frame.yaw), Math.sin(MOB.frame.yaw)];
export const world = (u: number, v: number): P => [MOB.frame.x + u * COS + v * SIN, MOB.frame.z - u * SIN + v * COS];

/** Half its width, its depth, and the block at the back that fills its court. */
export const BODY = { half: 18.47, deep: 24.8, court: { u0: -8.6, u1: 9.6, v0: -32.6, v1: -23 } } as const;
/** The steps: the landing they lead to stands `n * rise` high. */
export const STAIR = { u0: -9.4, u1: 9.4, v: 2, n: 8, rise: 0.16, run: 0.34 } as const;
export const FLOOR = STAIR.n * STAIR.rise;
/** Seven bays between eight columns; the five in the middle have doors below, three of them open. */
export const BAY = 3.55;
export const BAYS = [-3, -2, -1, 0, 1, 2, 3].map((i) => i * BAY);
/** The hall behind the open doors. */
export const HALL = { u0: -5.7, u1: 5.7, v0: -7.6, v1: -0.55, top: 6.1 } as const;
/** From the sidewalk up the steps to the desk. */
export const WAY: readonly P[] = [[0, 7], [0, 4.6], [0, 1], [0, -2], [2.6, -3.2]];
export const DESK = { u0: 1.6, u1: 5, v0: -5.6, v1: -4.8 } as const;
/** The door of the bar in the basement: on the building's right-hand side, `back` from its front corner. */
export const DEN = { back: 23.3, w: 1.15, h: 2.25 } as const;
