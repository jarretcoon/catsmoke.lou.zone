// Boulder Station, on Boulder Highway: where its two doors are and how its rooms lie (src/metro/places/boulderStation.ts stands round them,
// src/districts/insideBoulderStation.district.ts builds them). World metres, axis by axis. Nothing is imported: the doors, the rooms and the checks all read it.
import type { Hall } from './ellisFacts.ts';

/** Under the roof over the drive, in the wall of glass doors below the clock tower: it looks straight south. */
export const DOOR = { x: 7904.6, z: -1977.6, out: [0, 1], half: 2.6, h: 3 } as const;
/** In the brick drum between the two green towers, the one that says CASINO: it looks southwest, more west than south. */
export const DOOR2 = { x: 7850.54, z: -2008.12, out: [-0.76, 0.65], half: 2.4, h: 3 } as const;

/** The waiting room with the hotel's desk and the café; north of it the floor; east of that the Railhead, where the bands play. */
export const HALL: Hall = { x0: 7890, x1: 7919, z0: -2000.6, z1: -1981.4, h: 6.6 };
export const CASINO: Hall = { x0: 7864, x1: 7914, z0: -2050, z1: -2003, h: 8.4 };
export const RAILHEAD: Hall = { x0: 7916.2, x1: 7944, z0: -2038, z1: -2012, h: 7 };

/** From the west door's slant straight east to the floor: its two sides, and the floor's wall. */
export const PASSAGE2 = { x1: CASINO.x0, z0: DOOR2.z + DOOR2.half * DOOR2.out[0], z1: DOOR2.z - DOOR2.half * DOOR2.out[0], h: 3.6 } as const;
/** The ways between the rooms: the middle and half the width. */
export const HALL_TO_CASINO = { x: 7899, half: 4 } as const;
export const CASINO_TO_RAILHEAD = { z: -2025, half: 3 } as const;
