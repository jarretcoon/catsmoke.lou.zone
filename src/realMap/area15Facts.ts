// AREA15, west of Interstate 15 on Rancho Drive: where its front, its doors and the rooms behind them are, in world metres. The house stands five degrees
// askew, its front to the south, over the car park. Read by the outside (heroAreaFifteen.district.ts), the inside (world/area15Interior.ts), the row in
// gameplay/insides.ts and the tests. No imports: the page's first load may read it.

export type Pt = readonly [x: number, z: number];
export interface Hall {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly h: number;
}

/** The front wall's two ends on the map's outline, west to east. */
export const FRONT: readonly [Pt, Pt] = [[-850.6, -1879.8], [-765.6, -1872.4]];
const LEN = Math.hypot(FRONT[1][0] - FRONT[0][0], FRONT[1][1] - FRONT[0][1]);
/** Along the front, to the right of whoever comes in, and out of the door toward the car park. */
export const ALONG: Pt = [(FRONT[1][0] - FRONT[0][0]) / LEN, (FRONT[1][1] - FRONT[0][1]) / LEN];
export const OUT: Pt = [-ALONG[1], ALONG[0]];
/** The doors, in the middle of the white portal: `half` their width, `h` their height. */
export const DOOR = { x: -808.3, z: FRONT[0][1] + ((-808.3 - FRONT[0][0]) * ALONG[1]) / ALONG[0], out: OUT, half: 1.7, h: 2.9 } as const;
/** `s` metres along the front from the door, `out` metres before it. */
export const atFront = (s: number, out: number): Pt => [DOOR.x + ALONG[0] * s + OUT[0] * out, DOOR.z + ALONG[1] * s + OUT[1] * out];

/** From the doors to the Spine. */
export const PASSAGE: Hall = { x0: -810, x1: -806.6, z0: -1880.6, z1: -1875, h: 3 };
/** The Spine: one dark hall with the tree in it. */
export const SPINE: Hall = { x0: -836, x1: -782, z0: -1922, z1: -1880.6, h: 9 };
/** The grocery behind its north wall, and the way in. */
export const MART: Hall = { x0: -834, x1: -806, z0: -1945.6, z1: -1922, h: 5.4 };
export const TO_MART = { x: -820, half: 2.6, h: 3.9 } as const;
/** What is behind the fourth freezer: its door, and the room. */
export const FREEZER = { x: -817.2, half: 0.62, h: 2.25 } as const;
export const COLD: Hall = { x0: -822.4, x1: -812, z0: -1954.4, z1: -1945.6, h: 3.4 };
