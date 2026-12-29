// The Stage Door Casino, 4000 Linq Lane at Flamingo Road: where its doors are and how its two rooms lie (src/districts/heroStageDoor.district.ts stands round
// them, src/districts/insideStageDoor.district.ts builds them). World metres. Nothing is imported: the doors, the rooms, the checks and the phone's map read it.
import type { Hall } from './oyoFacts.ts';

/** The black door with the stickers, under the awning on Flamingo Road; the way out is south. */
export const DOOR = { x: 382.2, z: 13.9, out: [0, 1], half: 1.15, h: 2.4 } as const;
/** The liquor store's door, under the roof on Linq Lane; the way out is west. */
export const LIQUOR_DOOR = { x: 382.15, z: -13.4, out: [-1, 0], half: 1.15, h: 2.4 } as const;

export const CASINO: Hall = { x0: 379.4, x1: 396.2, z0: -4.3, z1: 13.1, h: 4.7 };
export const LIQUOR: Hall = { x0: 383, x1: 396, z0: -24.6, z1: -4.9, h: 4.2 };
/** The doorway between the two: its middle, its width and its height. */
export const BETWEEN = { x: 394, width: 1.9, h: 2.5 } as const;
