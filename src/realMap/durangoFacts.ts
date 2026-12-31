// Durango, eight miles southwest of the Strip where Durango Drive meets the beltway: where its door is and how its rooms lie (src/metro/places/durango.ts stands
// round them, src/districts/insideDurango.district.ts builds them). World metres, axis by axis. Nothing is imported: the doors, the rooms and the checks all read it.
import type { Hall } from './ellisFacts.ts';

/** On the east side, at the back of the notch between the two restaurants, under the white trellis that says CASINO. */
export const DOOR = { x: -9827.05, z: 5714, out: [1, 0], half: 3.2, h: 3.2 } as const;

/** Behind the doors a short hall of travertine; behind that the floor, the Oasis bar in its middle and the sports bar at its far end; the food hall north of it. */
export const HALL: Hall = { x0: -9839.8, x1: -9828.4, z0: 5706.2, z1: 5721.8, h: 5.6 };
export const CASINO: Hall = { x0: -9918, x1: -9840.4, z0: 5684, z1: 5736, h: 7.4 };
export const FOOD: Hall = { x0: -9900, x1: -9856, z0: 5654, z1: 5682.6, h: 6.2 };

/** The ways between them: the middle and half the width. */
export const TO_CASINO = { z: 5714, half: 5 } as const;
export const TO_FOOD = { x: -9878, half: 6 } as const;
