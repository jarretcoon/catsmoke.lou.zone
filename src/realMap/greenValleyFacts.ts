// Green Valley Ranch, in Henderson seven miles south-east of the Strip: where its door is and how its rooms lie (src/metro/places/greenValley.ts stands round them,
// src/districts/insideGreenValley.district.ts builds them). World metres, axis by axis. Nothing is imported: the doors, the rooms and the checks all read it.
import type { Hall } from './ellisFacts.ts';

/** On the east side, at the end of the street of shops, under the gable that says CASINO (the wall leans fifteen degrees out of north and south). */
export const DOOR = { x: 7566.23, z: 10414.92, out: [0.9662, -0.2579], half: 1.7, h: 3.1 } as const;

/** Behind the doors a hall under painted vaults; behind that the floor, the Drop Bar in its middle; the Italian kitchen at the west end. */
export const HALL: Hall = { x0: 7541, x1: 7562.6, z0: 10408.4, z1: 10421.4, h: 7 };
export const CASINO: Hall = { x0: 7464, x1: 7540.4, z0: 10385, z1: 10445, h: 8.5 };
export const TABLE: Hall = { x0: 7436, x1: 7463.4, z0: 10410, z1: 10434, h: 6 };

/** The ways between them: the middle and half the width. */
export const TO_CASINO = { z: 10414.9, half: 5 } as const;
export const TO_TABLE = { z: 10422, half: 5 } as const;
