// `?map=real`: the true-size map on its own. The old squeezed map is not built; every district file in src/districts/ is registered, Lou starts at the
// Welcome sign, and the old map's limits are lifted. `&at=<name>` starts him at a named place instead, with a car beside him.
// Plain data and pure functions (erasable TypeScript): checks/unit/realmap.test.mjs reads it in Node.

export function isRealMap(search: string): boolean {
  return new URLSearchParams(search).get('map') === 'real';
}

export interface RealPlace {
  readonly id: string;
  /** Where Lou stands (metres, the frame of src/realScale.ts). */
  readonly lou: readonly [x: number, z: number];
  /** Which way he faces at the start, so that the landmark is in front of him. */
  readonly face: number;
  /** A car he can take, facing north, parked off the road. */
  readonly car: readonly [x: number, z: number];
}

const NORTH = Math.PI;
const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;

// North is -z. The spots are read off data/osm: Lou and his car stand clear of the roads and buildings, so the car never blocks a lane.
export const REAL_PLACES: readonly RealPlace[] = [
  { id: 'sign', lou: [-8, 3660], face: NORTH, car: [-5, 3663] },
  { id: 'mandalay', lou: [5, 2548], face: WEST, car: [8, 2551] },
  { id: 'luxor', lou: [2.5, 2150], face: WEST, car: [5.5, 2153] },
  { id: 'excalibur', lou: [2.5, 1779], face: WEST, car: [5.5, 1782] },
  { id: 'tropicana', lou: [-3, 1533], face: NORTH, car: [-3, 1527] },
  { id: 'nyny', lou: [3, 1430], face: WEST, car: [6, 1433] },
  { id: 'mgm', lou: [-51.5, 1422], face: EAST, car: [-54.5, 1425] },
  { id: 'parkmgm', lou: [3, 1130], face: WEST, car: [6, 1133] },
  { id: 'cosmopolitan', lou: [3, 604], face: -1.81, car: [6, 607] },
  { id: 'paris', lou: [-57, 356], face: 1.75, car: [-54, 353] },
  { id: 'bellagio', lou: [3, 350], face: -1.74, car: [7.5, 350] },
  { id: 'caesars', lou: [4.5, -61], face: -1.75, car: [1.5, -58] },
  { id: 'flamingo', lou: [-46.5, -53], face: 2.01, car: [-42, -53] },
  { id: 'linq', lou: [-34.5, -323], face: 1.9, car: [-37.5, -320] },
  { id: 'harrahs', lou: [-25.5, -420], face: 1.97, car: [-28.5, -417] },
  { id: 'guitar', lou: [87.5, -708], face: -1.44, car: [90.5, -711] },
  { id: 'sphere', lou: [712.5, -557], face: 2.11, car: [715.5, -554] },
  { id: 'venetian', lou: [109, -762], face: 1.86, car: [112, -759] },
  { id: 'treasureisland', lou: [268, -992], face: -1.98, car: [272.5, -992] },
  { id: 'wynn', lou: [358, -1233], face: 1.82, car: [361, -1230] },
  { id: 'fashionshow', lou: [433.5, -1309], face: -1.75, car: [436.5, -1306] },
  { id: 'encore', lou: [524.5, -1545], face: 1.92, car: [527.5, -1542] },
  { id: 'resortsworld', lou: [869, -2129], face: -1.74, car: [872, -2126] },
  { id: 'townsquare', lou: [-346.5, 5155], face: NORTH, car: [-346.5, 5149] },
];

/** The place `&at=` names (any case); the Welcome sign when it names none. */
export function placeFor(search: string): RealPlace {
  const at = new URLSearchParams(search).get('at')?.toLowerCase();
  return REAL_PLACES.find((p) => p.id === at) ?? REAL_PLACES[0];
}

/** The place nearest (x, z): where "Stuck? Get me out" puts him. */
export function nearestPlace(x: number, z: number): RealPlace {
  return REAL_PLACES.reduce((a, b) => (Math.hypot(b.lou[0] - x, b.lou[1] - z) < Math.hypot(a.lou[0] - x, a.lou[1] - z) ? b : a));
}
