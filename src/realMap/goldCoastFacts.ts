// The Gold Coast, on Flamingo Road beside the Rio: where its door is and how its rooms lie (src/metro/places/goldCoast.ts stands round them, src/districts/insideGoldCoast.district.ts
// builds them). World metres, axis by axis. Nothing is imported: the doors, the rooms and the checks all read it.
import type { Hall } from './ellisFacts.ts';

/** Under the middle one of the three arches that say CASINO. */
export const DOOR = { x: -1787, z: -152, out: [0, 1], half: 1.7, h: 3 } as const;

/** Behind the doors the lobby with the desk; behind that the floor under its painted vault; west of it the bowling center. */
export const HALL: Hall = { x0: -1799, x1: -1775, z0: -171, z1: -155.5, h: 5.6 };
export const CASINO: Hall = { x0: -1826, x1: -1748, z0: -225, z1: -171.6, h: 10.4 };
export const BOWL: Hall = { x0: -1874, x1: -1826.6, z0: -212, z1: -184, h: 5.4 };

/** The ways between them: the middle and half the width. */
export const TO_CASINO = { x: -1787, half: 5 } as const;
export const TO_BOWL = { z: -194, half: 4 } as const;
