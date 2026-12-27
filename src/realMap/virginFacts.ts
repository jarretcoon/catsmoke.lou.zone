// Virgin Hotels Las Vegas, Paradise Road at Harmon: where its front door is and how its rooms lie (src/districts/heroVirgin.district.ts stands round them,
// src/districts/insideVirgin.district.ts builds them). World metres. Nothing is imported: the doors, the rooms, the checks and the phone's map all read it.

export type Pt = readonly [number, number];
export interface Hall {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly h: number;
}

/** The mapped front the canopy hangs on, from its west end to its east end, as somebody who comes in sees it from left to right. */
export const FRONT: readonly [Pt, Pt] = [[1696.1, 687.8], [1712.5, 676.8]];
const LEN = Math.hypot(FRONT[1][0] - FRONT[0][0], FRONT[1][1] - FRONT[0][1]);
/** Along that front, to the right of whoever comes in; and out of it, toward the drive. */
export const ALONG: Pt = [(FRONT[1][0] - FRONT[0][0]) / LEN, (FRONT[1][1] - FRONT[0][1]) / LEN];
export const OUT: Pt = [-ALONG[1], ALONG[0]];
/** The doors stand this far behind the front, between the two sandstone walls: the cars roll by right before it. */
export const RECESS = 2.6;
/** Half the recess, half the doorway in the middle of it, and the doorway's height. */
export const BAY = 5.6;
export const DOOR = {
  x: (FRONT[0][0] + FRONT[1][0]) / 2 - OUT[0] * RECESS,
  z: (FRONT[0][1] + FRONT[1][1]) / 2 - OUT[1] * RECESS,
  out: OUT,
  half: 2.3,
  h: 3.5,
} as const;

/** A place by the front door: `s` metres to the right of its middle for whoever comes in, `out` metres before it (behind it below zero). */
export const atDoor = (s: number, out: number): Pt => [DOOR.x + ALONG[0] * s + OUT[0] * out, DOOR.z + ALONG[1] * s + OUT[1] * out];

/** The passage behind the doors, the lobby at the end of it, the casino floor behind that, and the restaurant beside the casino. Floors at the walk's height. */
export const PASSAGE: Hall = { x0: 1700.95, x1: 1704.75, z0: 674, z1: 681.4, h: 3.6 };
export const LOBBY: Hall = { x0: 1681, x1: 1709, z0: 649.4, z1: 674, h: 7 };
export const CASINO: Hall = { x0: 1696, x1: 1750, z0: 600, z1: 648.8, h: 7.6 };
export const KITCHEN: Hall = { x0: 1668, x1: 1695.4, z0: 620, z1: 645, h: 5.6 };
/** The way from the lobby to the casino, and from the casino to the restaurant: the middle and half its width. */
export const TO_CASINO = { x: 1703, half: 4 } as const;
export const TO_KITCHEN = { z: 632.5, half: 4 } as const;
