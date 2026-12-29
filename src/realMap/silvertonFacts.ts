// The Silverton, on Blue Diamond Road by the freeway: where its door is and how its rooms lie (src/metro/places/silverton.ts stands round them, src/districts/insideSilverton.district.ts
// builds them). World metres, axis by axis. Nothing is imported: the doors, the rooms and the checks all read it.
import type { Hall } from './ellisFacts.ts';

/** Under the big gable, in a front that looks southwest: slanted against both axes. */
export const DOOR = { x: -981.7, z: 8192.7, out: [-0.7421, 0.6703], half: 2, h: 3 } as const;
/** From the doors' slant straight north into the hall. */
export const PASSAGE = { x0: DOOR.x - DOOR.half * DOOR.out[1], x1: DOOR.x + DOOR.half * DOOR.out[1], h: 3.5 } as const;

/** The hall with the great tank and the front desk; north of it the floor under its timbers; west of that the Shady Grove, with the trailer in it. */
export const HALL: Hall = { x0: -985.2, x1: -944, z0: 8165, z1: 8188, h: 7.8 };
export const CASINO: Hall = { x0: -1005.4, x1: -966, z0: 8104, z1: 8164.4, h: 7 };
export const GROVE: Hall = { x0: -1039, x1: -1006, z0: 8124, z1: 8150, h: 5.6 };

/** The ways between them: the middle and half the width. */
export const TO_CASINO = { x: -975.6, half: 5.4 } as const;
export const TO_GROVE = { z: 8137, half: 4 } as const;
/** The tank stands in the hall: its middle and how far its glass is from it. */
export const TANK = { x: -955.8, z: 8172.6, r: 6.2 } as const;
