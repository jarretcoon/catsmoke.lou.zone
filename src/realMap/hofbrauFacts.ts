// The Hofbräuhaus Las Vegas, 4510 Paradise Road at Harmon Avenue: where its door is and how its two rooms lie (src/districts/heroHofbrau.district.ts stands
// round them, src/districts/insideHofbrau.district.ts builds them). World metres. Nothing is imported: the doors, the rooms, the checks and the phone's map read it.
import type { Hall } from './oyoFacts.ts';

/** The oak door behind the arcade on Harmon Avenue; the way out is north. */
export const DOOR = { x: 1904, z: 786.7, out: [0, -1], half: 1.3, h: 3 } as const;
/** The beer hall under its painted vaults, and the beer garden behind it. */
export const HALL: Hall = { x0: 1892, x1: 1919, z0: 787.4, z1: 807, h: 8.4 };
export const GARDEN: Hall = { x0: 1896.4, x1: 1916.4, z0: 807, z1: 836.6, h: 8.8 };
/** The doorway between the two: its middle, its width and its height. */
export const BETWEEN = { x: 1904, width: 3.4, h: 3.3 } as const;
