// Where the hand-built map lays the ground and builds what stands on it: buildings, lots and lawns alike. Everywhere else that is the valley's (src/metro), so a box here may reach no
// further than the hand-built map's own downloads do: where it does, neither side builds anything (checks/unit/metro.test.mjs counts what is missing). Arithmetic only: the scripts that
// pack the map's data ask it too.
import { EAST_BLOCKS, inBox } from './airportPlan.ts';
import type { Box } from './airportPlan.ts';
import { BUILDING_TILES, DOWNTOWN_BOX, STRIP_EDGE_X, STRIP_EDGE_Z } from './downtownPlan.ts';
import { SOUTH_BOX } from './southPlan.ts';
import { FAR_WEST_X } from './stripTiles.ts';

/** West of downtown's data the northern download ends here, a quarter of a mile past the Strat. */
export const NORTH_DATA_Z = -4130;
/** And north of Desert Inn Road this far west, short of where its last tiles go to. */
export const WEST_DATA_X = -1620;
/** Behind Paradise Road, from the convention center down to Harmon Avenue, the Strip's own data ends here. */
export const PARADISE_DATA_X = 1980;
/** The airport's data ends at this mile line in the south, beside the Rent-A-Car Center a mile further on, and in the east. */
const [AIRPORT_DATA_Z, RAC_DATA_X, RAC_DATA_Z, EAST_DATA_X] = [5253, 1610, 6862, 4820];
/** The town beside the university is all there from here south. */
export const TOWN_FROM_Z = 395;

const { paradise, ...blocks } = EAST_BLOCKS;
export const HAND_GROUND: readonly Box[] = [
  { x0: WEST_DATA_X, x1: DOWNTOWN_BOX.x0, z0: NORTH_DATA_Z, z1: -900 },
  { x0: DOWNTOWN_BOX.x0, x1: STRIP_EDGE_X, z0: STRIP_EDGE_Z, z1: -900 },
  { x0: FAR_WEST_X.north, x1: 1300, z0: -900, z1: 660 },
  { x0: FAR_WEST_X.south, x1: 1300, z0: 660, z1: 3150 },
  { x0: FAR_WEST_X.south, x1: 440, z0: 3150, z1: 5700 },
  { ...paradise, x1: PARADISE_DATA_X, z1: TOWN_FROM_Z },
  { ...paradise, z0: TOWN_FROM_Z },
  ...Object.values(blocks),
  ...BUILDING_TILES,
  // Town Square, and the end of its street east of the freeway
  { x0: -690, x1: -460, z0: 4860, z1: 5760 },
  { x0: -460, x1: 100, z0: 5700, z1: 5760 },
  SOUTH_BOX,
  // east of Maryland Parkway, the airport, the town round it, and the Rent-A-Car Center
  { x0: 2200, x1: EAST_DATA_X, z0: TOWN_FROM_Z, z1: 1450 },
  { x0: 0, x1: EAST_DATA_X, z0: 1450, z1: AIRPORT_DATA_Z },
  { x0: 440, x1: RAC_DATA_X, z0: AIRPORT_DATA_Z, z1: RAC_DATA_Z },
];
export const onHandGround = (x: number, z: number): boolean => HAND_GROUND.some((t) => inBox(t, x, z));
