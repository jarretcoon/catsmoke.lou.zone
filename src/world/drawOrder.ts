// Draw order around the street lamps' glow discs (s1Pools.ts). three draws opaque meshes by renderOrder, then everything transparent.
// The ground's layers keep their own numbers (up to 4: buildingKit's ground/3), the glow is added onto them all, and what stands on
// the ground is drawn after and covers it: a disc lies 0.22 m up, and drawn last it washed out everything below that, Lou's paws first.
export const POOL_ORDER = 8;
export const ABOVE_POOLS = 9;
