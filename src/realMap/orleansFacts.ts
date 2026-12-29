// The Orleans, on Tropicana a mile west of the Strip: where its door is and how its rooms lie (src/metro/places/orleans.ts stands round them, src/districts/insideOrleans.district.ts
// builds them). World metres, axis by axis. Nothing is imported: the doors, the rooms and the checks all read it.
import type { Hall } from './ellisFacts.ts';

/** In the middle of the glass wall behind the high portico on the street side. */
export const DOOR = { x: -2600.9, z: 1424.5, out: [0, 1], half: 1.7, h: 3 } as const;

/** Behind the doors a hall; behind that the floor, a street of houses down its middle; the oyster bar at its east end. */
export const HALL: Hall = { x0: -2613, x1: -2589, z0: 1403, z1: 1421, h: 6.8 };
export const CASINO: Hall = { x0: -2641, x1: -2561, z0: 1343, z1: 1402.4, h: 10.5 };
export const TABLE: Hall = { x0: -2560.4, x1: -2537, z0: 1360, z1: 1384, h: 5.6 };

/** The ways between them: the middle and half the width. */
export const TO_CASINO = { x: -2600.9, half: 5.5 } as const;
export const TO_TABLE = { z: 1372, half: 4 } as const;
