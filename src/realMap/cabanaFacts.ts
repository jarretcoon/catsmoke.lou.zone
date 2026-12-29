// The Wynn's pool garden and the Cabana Bar & Casino in it: the way from the hall to the Lake of Dreams out to the garden, its door, and the pavilion between
// the two pools, 17 degrees askew (src/districts/heroCabana.district.ts stands them there, insideWynnPools and insideCabana furnish them). World metres.
// Nothing is imported but a shape: the doors, the rooms, the checks and the phone's map all read it.
import type { Hall } from './oyoFacts.ts';

/** The first steps of it, from the east wall of the Wynn's hall to the lake: built with the Wynn (insideWynn.district.ts), whose ground reaches that far. */
export const FIRST_STEPS: Hall = { x0: 609.65, x1: 617.25, z0: -1281.4, z1: -1274.8, h: 5 };
/** And on from there to the garden. */
export const POOL_WAY: Hall = { x0: 617.25, x1: 684.3, z0: -1281.4, z1: -1274.8, h: 5 };
/** The gap in that wall. */
export const WAY_IN = { z: -1278.1, width: 4.4, h: 4.2 } as const;
/** The door to the garden, in a porch of its own before the slanting wall. */
export const POOL_DOOR = { x: 685, z: -1278.1, out: [1, 0], half: 1.7, h: 2.9 } as const;

/** The pavilion's middle and its own directions: p along it to the east, q across it to the south. */
export const MIDDLE = [701.3, -1133.9] as const;
export const ALONG = [0.95366, 0.30089] as const;
export const at = (p: number, q: number): [number, number] => [MIDDLE[0] + ALONG[0] * p - ALONG[1] * q, MIDDLE[1] + ALONG[1] * p + ALONG[0] * q];
/** The turn of whatever stands square to it. */
export const TURN = -Math.atan2(ALONG[1], ALONG[0]);
/** Where he comes up to it from the garden, on the phone's map. */
export const FRONT = at(0, -7.4);

/** What stands in it, p and q: the bar (width, depth), the tables (and how they are turned), the machines along the west end. */
export const BAR = { p: 0, q: 1.4, w: 7.6, d: 3 } as const;
export const BLACKJACK = { p: -7.8, q: 2, turn: Math.PI } as const;
export const ROULETTE = { p: 8.2, q: 1.4, turn: Math.PI } as const;
export const MACHINES = { p: -11.9, qs: [-2.6, -1.5, -0.4, 0.7] } as const;
/** A sofa at the east end, looking in. */
export const SOFA = [11.6, -2.2] as const;
