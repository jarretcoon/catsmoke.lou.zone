// The Rio, Flamingo Road west of the freeway: where its front door is and how its rooms lie (src/districts/heroRio.district.ts stands round them,
// src/districts/insideRio.district.ts builds them). World metres. Nothing is imported: the doors, the rooms, the checks and the phone's map all read it.

export type Pt = readonly [number, number];
export interface Hall {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly h: number;
}

/** The mapped front under the roof over the drive, from west to east, as somebody who comes in sees it from left to right. */
export const FRONT: readonly [Pt, Pt] = [[-1399.1, -184.4], [-1328, -182.8]];
const LEN = Math.hypot(FRONT[1][0] - FRONT[0][0], FRONT[1][1] - FRONT[0][1]);
/** Along that front, to the right of whoever comes in; and out of it, toward the drive. */
export const ALONG: Pt = [(FRONT[1][0] - FRONT[0][0]) / LEN, (FRONT[1][1] - FRONT[0][1]) / LEN];
export const OUT: Pt = [-ALONG[1], ALONG[0]];
/** The red portal has three bays between cream piers; the doors are in the middle one, this far west of the front's middle. */
export const PORTAL_AT = -24;
/** Half the middle bay between its piers, half the doorway in it, and the doorway's height. */
export const BAY = 3.35;
export const DOOR = {
  x: (FRONT[0][0] + FRONT[1][0]) / 2 + ALONG[0] * PORTAL_AT,
  z: (FRONT[0][1] + FRONT[1][1]) / 2 + ALONG[1] * PORTAL_AT,
  out: OUT,
  half: 2.5,
  h: 4.1,
} as const;

/** A place by the front door: `s` metres to the right of its middle for whoever comes in, `out` metres before it (behind it below zero). */
export const atDoor = (s: number, out: number): Pt => [DOOR.x + ALONG[0] * s + OUT[0] * out, DOOR.z + ALONG[1] * s + OUT[1] * out];

/** The passage behind the doors, the casino floor at the end of it, the food hall east of that and the lounge west of it. Floors at the walk's height. */
export const PASSAGE: Hall = { x0: -1389.7, x1: -1385.4, z0: -189.4, z1: -184.1, h: 4.2 };
export const CASINO: Hall = { x0: -1419, x1: -1367, z0: -242, z1: -190, h: 7.6 };
export const CANTEEN: Hall = { x0: -1366.4, x1: -1338, z0: -231, z1: -201, h: 6.4 };
export const LOUNGE: Hall = { x0: -1443, x1: -1419.6, z0: -228, z1: -204, h: 7 };
/** The aisle from the doors, and the one across it that ends in the lounge and in the food hall: their middles; half the width of those two ways. */
export const AISLE = -1387.55;
export const ACROSS = { z: -216, half: 4.4 } as const;
