// Sam's Town, on Boulder Highway: where its door is and how its rooms lie (src/metro/places/samsTown.ts stands round them, src/districts/insideSamsTown.district.ts builds
// them). World metres, axis by axis. Nothing is imported: the doors, the rooms and the checks all read it.
import type { Hall } from './ellisFacts.ts';

/** Under the roof over the drive, in a front that looks southwest: slanted against both axes, and more west than south. */
export const DOOR = { x: 9892.65, z: 265.8, out: [-0.7279, 0.6857], half: 2.6, h: 3 } as const;
/** From the doors' slant straight east into the hall: its two sides, and the hall's wall. */
export const PASSAGE = { x1: 9900, z0: DOOR.z + DOOR.half * DOOR.out[0], z1: DOOR.z - DOOR.half * DOOR.out[0], h: 3.6 } as const;

/** The hall with the desk of the hotel; north of it Mystic Falls Park, under the glass in the middle of the hotel, as big as it is (25,000 square feet); west of the park the floor. */
export const HALL: Hall = { x0: 9900, x1: 9930, z0: 248, z1: 270, h: 6 };
export const CASINO: Hall = { x0: 9880, x1: 9916.2, z0: 200, z1: 246.4, h: 5.6 };
export const PARK: Hall = { x0: 9918.4, x1: 9964, z0: 196, z1: 246.4, h: 29 };

/** The ways between them: the middle and half the width. */
export const HALL_TO_PARK = { x: 9924.4, half: 4 } as const;
export const HALL_TO_CASINO = { x: 9907.6, half: 4 } as const;
export const CASINO_TO_PARK = { z: 213, half: 4 } as const;
