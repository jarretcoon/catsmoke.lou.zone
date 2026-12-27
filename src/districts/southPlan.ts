// The Boulevard south of the Beltway, as far as the South Premium Outlets: which squares its roads are laid in, and what of the map is read for them.
// Plain data: the districts, the edge of the city (scripts/edge-map.mjs) and the tests read it.
import type { Chunk } from '../world/roadGen.ts';
import { atGrade } from './edgePlan.ts';
import { PROMENADE_WAYS } from './southOutletsPlan.ts';
import type { StripTile } from './stripTiles.ts';

/** From where S1 ends (s1Boulevard.district.ts) to past the outlets' last car park; the airport's own squares begin at x 440. */
export const SOUTH_BOX = { x0: -460, x1: 440, z0: 5700, z1: 7110 } as const;
export const SOUTH_TILES: readonly StripTile[] = [
  { id: 'south-boulevard-1', x0: SOUTH_BOX.x0, x1: SOUTH_BOX.x1, z0: SOUTH_BOX.z0, z1: 6400 },
  { id: 'south-boulevard-2', x0: SOUTH_BOX.x0, x1: SOUTH_BOX.x1, z0: 6400, z1: SOUTH_BOX.z1 },
];
/** Town Square's district lays the ground and the buildings of this corner of it. */
const S2_CORNER = { x0: -460, x1: 5, z0: 5700, z1: 5760 } as const;
const within = (b: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number): boolean => x >= b.x0 && x < b.x1 && z >= b.z0 && z < b.z1;
export const inSouth = (x: number, z: number): boolean => within(SOUTH_BOX, x, z) && !within(S2_CORNER, x, z);

/** The Beltway's bridges stay up, but one that begins on the airport's side is at grade there, so it is here too. (The outlets' promenade is for walking.) */
export const southRoads = (sets: readonly Chunk[]): Chunk[] => sets.map((c) => ({ ...c, ways: c.ways.filter((w) => !PROMENADE_WAYS.has(w.id)).map(atGrade) }));
