// The Westgate, on Paradise Road: where its front door is and how its rooms lie (src/districts/heroWestgate.district.ts stands round them,
// src/districts/insideWestgate.district.ts builds them). World metres. Nothing is imported: the doors, the rooms, the checks and the phone's map all read it.

export type Pt = readonly [number, number];
export interface Hall {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
  readonly h: number;
}

/** The piece of the bent front the doors are in, under the roof over the drive, from north to south: from left to right for who comes in. */
export const FRONT: readonly [Pt, Pt] = [[1847.12, -2325.95], [1845.43, -2317.79]];
const LEN = Math.hypot(FRONT[1][0] - FRONT[0][0], FRONT[1][1] - FRONT[0][1]);
/** Along that front, to the right of whoever comes in; and out of it, west toward the drive. */
export const ALONG: Pt = [(FRONT[1][0] - FRONT[0][0]) / LEN, (FRONT[1][1] - FRONT[0][1]) / LEN];
export const OUT: Pt = [-ALONG[1], ALONG[0]];
/** The doors stand in the middle of it: half their width and their height. */
export const DOOR = { x: (FRONT[0][0] + FRONT[1][0]) / 2, z: (FRONT[0][1] + FRONT[1][1]) / 2, out: OUT, half: 2.5, h: 4.1 } as const;
/** Half the gold frame round them and the panes beside them: the whole of that piece of the front. */
export const FRAME = LEN / 2;

/** A place by the front door: `s` metres to the right of its middle for whoever comes in, `out` metres before it (behind it below zero). */
export const atDoor = (s: number, out: number): Pt => [DOOR.x + ALONG[0] * s + OUT[0] * out, DOOR.z + ALONG[1] * s + OUT[1] * out];

/** The passage behind the doors, the lobby at the end of it, the casino east of that and the SuperBook south of the casino. Floors at the walk's height. */
export const PASSAGE: Hall = { x0: 1845.4, x1: 1850, z0: -2324.05, z1: -2319.7, h: 4.2 };
export const LOBBY: Hall = { x0: 1850, x1: 1876.4, z0: -2336, z1: -2308, h: 7.4 };
export const CASINO: Hall = { x0: 1877, x1: 1929, z0: -2340, z1: -2290, h: 7.8 };
export const BOOK: Hall = { x0: 1862, x1: 1934, z0: -2289.4, z1: -2244, h: 8.8 };
/** The way from the lobby into the casino (its middle north to south) and the one from the casino into the SuperBook (its middle west to east); half of each. */
export const TO_CASINO = { z: -2322, half: 4 } as const;
export const TO_BOOK = { x: 1900, half: 6 } as const;
/** The SuperBook's wall of screens: a shallow bow round (x, z), the seats in rings inside it. `sweep`: how far it goes to either side, radians. */
export const SCREEN = { x: 1898, z: -2332.3, r: 85.7, sweep: 0.376 } as const;
/** A place in the SuperBook: `a` radians to the left of the middle for who looks at the screens (east), `d` metres before them. */
export const atScreen = (a: number, d: number): Pt => [SCREEN.x + Math.sin(a) * (SCREEN.r - d), SCREEN.z + Math.cos(a) * (SCREEN.r - d)];
/** The rows of seats, metres before the screens: armchairs, then the long desks. */
export const ARMCHAIRS = [8, 10.5, 13] as const;
export const DESKS = [16.8, 19.6, 22.4] as const;
/** The statue, looking at the doors. */
export const STATUE: Pt = [1863, -2328.2];
