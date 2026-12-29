// South Point, by the Boulevard six miles south of the Welcome sign: where its door is and how its rooms lie (src/metro/places/southPoint.ts stands round them,
// src/districts/insideSouthPoint.district.ts builds them). World metres, axis by axis. Nothing is imported: the doors, the rooms and the checks all read it.
import type { Hall } from './ellisFacts.ts';

/** In the casino's east wall under the big porch: it looks at the Boulevard (the wall leans 2.7 degrees). */
export const DOOR = { x: -164.58, z: 11491.8, out: [0.9989, -0.047], half: 3.2, h: 3.2 } as const;

/** Behind the doors a round-cornered hall; behind that the long floor under its vault, the bar at its end, the sports book on its north side. */
export const LOBBY: Hall = { x0: -187, x1: -166.2, z0: 11481, z1: 11502.6, h: 6.4 };
export const CASINO: Hall = { x0: -262, x1: -187.6, z0: 11468, z1: 11515.6, h: 8.6 };
export const BOOK: Hall = { x0: -232, x1: -196, z0: 11446, z1: 11467.4, h: 6.2 };

/** The ways between them: the middle and half the width. */
export const TO_CASINO = { z: 11491.8, half: 7 } as const;
export const TO_BOOK = { x: -214, half: 6 } as const;
