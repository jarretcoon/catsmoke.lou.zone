// The Mardi Gras Hotel & Casino, 3500 Paradise Road: where its doors are and how its rooms lie (src/districts/heroMardiGras.district.ts stands round them,
// src/districts/insideMardiGras.district.ts builds them). World metres. Nothing is imported: the doors, the rooms, the checks and the phone's map all read it.
import type { Hall } from './oyoFacts.ts';

/** The doors under the roof on Paradise Road; the way out is west. */
export const DOOR = { x: 1631.13, z: -1172.3, out: [-1, 0], half: 2.3, h: 2.9 } as const;
/** The way out to the court with the pool. */
export const COURT_DOOR = { x: 1662.38, z: -1175.2, out: [1, 0], half: 1.15, h: 2.5 } as const;

/** The casino floor with the front desk, and Hurricane Alley south of it. */
export const CASINO: Hall = { x0: 1632.4, x1: 1660.9, z0: -1180.1, z1: -1164.3, h: 5.4 };
export const ALLEY: Hall = { x0: 1635.4, x1: 1660.9, z0: -1164.3, z1: -1147, h: 4.6 };
/** The arch between them: its middle and half its width. */
export const TO_ALLEY = { x: 1648, half: 4.5 } as const;
