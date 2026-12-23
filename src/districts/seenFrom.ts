// How near Lou has to be before the small things of the real-size map are built. Without a distance of its own a district is built from 3 miles away
// (REAL_LOADER, src/vegasWorld.ts): right for a tower, not for curbs, lane paint and bushes. With them all built from there the loader's limit was full at
// the middle of the Strip, the Strat never came up on the skyline, and the first minute of a game went into streets nobody could see.

/** Roads: a mile. Past that a lane is under a tenth of a degree high from the sidewalk. */
export const ROADS_NEAR = { loadM: 1600, keepM: 1900 } as const;
/** Palms, trees and bushes along the street: half a mile (their bounds already reach out a little). */
export const PLANTING_NEAR = { loadM: 800, keepM: 1000 } as const;
