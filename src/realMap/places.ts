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
  /** A car he can take, facing north. */
  readonly car: readonly [x: number, z: number];
}

const NORTH = Math.PI;
const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;

// North is -z. The Boulevard's northbound lanes are the east pair; the spots are read off data/osm/chunks/south.
export const REAL_PLACES: readonly RealPlace[] = [
  { id: 'sign', lou: [-8, 3660], face: NORTH, car: [9, 3668] },
  { id: 'mandalay', lou: [5, 2548], face: WEST, car: [-2, 2552] },
  { id: 'luxor', lou: [2.5, 2150], face: WEST, car: [-4.5, 2154] },
  { id: 'excalibur', lou: [2.5, 1779], face: WEST, car: [-7, 1783] },
  { id: 'tropicana', lou: [0, 1550], face: NORTH, car: [-7, 1554] },
  { id: 'nyny', lou: [3, 1430], face: WEST, car: [-6, 1434] },
  { id: 'mgm', lou: [-48, 1420], face: EAST, car: [-38, 1424] },
  { id: 'parkmgm', lou: [3, 1130], face: WEST, car: [-3.5, 1134] },
  { id: 'townsquare', lou: [-350, 5160], face: NORTH, car: [-345, 5164] },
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
