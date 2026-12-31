// M Resort, eight miles south of the Strip where Las Vegas Boulevard meets St. Rose Parkway: where its door is and how its rooms lie (src/metro/places/mResort.ts
// stands round them, src/districts/insideMResort.district.ts builds them). World metres, axis by axis. Nothing is imported: the doors, the rooms and the checks all read it.
import type { Hall } from './ellisFacts.ts';

/** On the south side, in the wall of glass under the steel porch, at the foot of the hotel. */
export const DOOR = { x: 212.2, z: 16712.15, out: [0, 1], half: 3.2, h: 3.2 } as const;

/** Behind the doors the long lobby under its red ceiling, with the lobby bar and the café; east of it the floor; north of the floor the tavern with its two kitchens. */
export const LOBBY: Hall = { x0: 199.2, x1: 224.6, z0: 16661.4, z1: 16710.8, h: 7 };
export const CASINO: Hall = { x0: 225.2, x1: 302, z0: 16640, z1: 16690, h: 7.6 };
export const TAVERN: Hall = { x0: 244, x1: 286, z0: 16608, z1: 16638.6, h: 6.2 };

/** The ways between them: the middle and half the width. */
export const TO_CASINO = { z: 16668.6, half: 5 } as const;
export const TO_TAVERN = { x: 257, half: 6 } as const;
