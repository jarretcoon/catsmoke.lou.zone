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
