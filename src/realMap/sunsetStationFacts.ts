// Sunset Station in Henderson, eleven miles southeast of the Strip's middle: where its door is and how its rooms lie (src/metro/places/sunsetStation.ts stands round them,
// src/districts/insideSunsetStation.district.ts builds them). World metres, axis by axis. Nothing is imported: the doors, the rooms and the checks all read it.
import type { Hall } from './ellisFacts.ts';

/** On the north side, at the back of the covered drive behind the clock tower. */
export const DOOR = { x: 11930, z: 5900, out: [0, -1], half: 3.2, h: 3.2 } as const;

/** Behind the doors a street of a small southern town at dusk; south of it the floor with the Gaudi Bar; the food hall lies along the floor's north side. */
export const PLAZA: Hall = { x0: 11918, x1: 11942, z0: 5901.4, z1: 5937.4, h: 9 };
export const CASINO: Hall = { x0: 11855, x1: 11939, z0: 5938, z1: 5998, h: 7.6 };
export const FOOD: Hall = { x0: 11864, x1: 11908, z0: 5906, z1: 5937.4, h: 6.6 };

/** The ways between them: the middle and half the width. */
export const TO_CASINO = { x: 11930, half: 5 } as const;
export const TO_FOOD = { x: 11886, half: 6 } as const;

/** The Gaudi Bar stands where the eight-sided lantern on the real roof shows it. */
export const GAUDI = { x: 11875, z: 5968 } as const;
