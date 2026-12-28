// The Aztec Inn Casino, 2200 Las Vegas Boulevard South at Bob Stupak Avenue: where its doors are and how its two rooms lie (src/districts/
// heroAztecInn.district.ts stands round them, src/districts/insideAztecInn.district.ts builds them). World metres. Nothing is imported: the doors, the
// rooms, the checks and the phone's map read it.
import type { Hall } from './oyoFacts.ts';

/** The glass doors at the back of the porch under the round front; the way out is east. */
export const DOOR = { x: 1496.9, z: -3474, out: [1, 0], half: 1.2, h: 2.5 } as const;
/** The second doors, under the small sign further south: they go into the cafe. */
export const CAFE_DOOR = { x: 1490.95, z: -3453.7, out: [1, 0], half: 1.1, h: 2.4 } as const;

export const CASINO: Hall = { x0: 1478.7, x1: 1493.4, z0: -3477.9, z1: -3460.6, h: 4.4 };
export const CAFE: Hall = { x0: 1478.3, x1: 1490, z0: -3460, z1: -3449.9, h: 3.6 };
/** The doorway between the two: its middle, its width and its height. */
export const BETWEEN = { x: 1482, width: 1.9, h: 2.5 } as const;
