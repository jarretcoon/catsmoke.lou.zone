// Red Rock, out where the valley ends, nine miles west of the Strip: where its door is and how its rooms lie (src/metro/places/redRock.ts stands round them,
// src/districts/insideRedRock.district.ts builds them). World metres, axis by axis. Nothing is imported: the doors, the rooms and the checks all read it.
import type { Hall } from './ellisFacts.ts';

/** On the north side, by the big parking lots, under the white canopy that says CASINO. */
export const DOOR = { x: -14472.4, z: -4679.9, out: [0, -1], half: 3.2, h: 3.2 } as const;

/** Behind the doors a passage of red stone; behind that the floor, the bar under its fall of crystal in the middle; the sports book at its west end. */
export const PASSAGE: Hall = { x0: -14478.6, x1: -14466.2, z0: -4678.2, z1: -4656.1, h: 5 };
export const CASINO: Hall = { x0: -14510.4, x1: -14434.4, z0: -4655.5, z1: -4606, h: 9 };
export const BOOK: Hall = { x0: -14541, x1: -14511, z0: -4648, z1: -4614, h: 8.4 };

/** The ways between them: the middle and half the width. */
export const TO_CASINO = { x: -14472.4, half: 5 } as const;
export const TO_BOOK = { z: -4631, half: 6 } as const;
