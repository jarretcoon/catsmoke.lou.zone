// The true-size map, the game's own since the swap (`?map=real` in the comments; `?map=old` opens the squeezed one it replaced, and so does a phone).
// The old map is not built; every district file in src/districts/ is registered, Lou starts at the
// Welcome sign, and the old map's limits are lifted. `&at=<name>` starts him at a named place instead, with a car beside him.
// Plain data and pure functions (erasable TypeScript): checks/unit/realmap.test.mjs reads it in Node.

/** A phone or a tablet: the real map is too heavy for one, so it keeps the old map until there is a lighter real one. */
const touchFirst = (): boolean => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

/** Which map this address opens: the real one, unless it asks for the old one or is opened on a phone (`?map=real` opens the real one there too). */
export function isRealMap(search: string, touch = touchFirst()): boolean {
  const map = new URLSearchParams(search).get('map');
  return map === 'real' || (map !== 'old' && !touch);
}

export interface MapSwitch {
  readonly href: string;
  readonly label: string;
  readonly note: string;
}

/**
 * The link between the two maps on the title screen and in the menu, for as long as the old one is kept. Each map keeps its own save.
 * Touch devices are not offered the real map (it is too heavy for a phone), but one that is already there gets the way back.
 */
export function mapSwitch(search: string, touch: boolean): MapSwitch | null {
  const params = new URLSearchParams(search);
  const real = isRealMap(search, touch);
  if (!real && touch) return null;
  params.delete('at');
  if (real && !touch) params.set('map', 'old');
  else params.delete('map');
  const query = params.toString();
  return {
    href: query ? `/?${query}` : '/',
    label: real ? 'Play the old map' : 'Back to the real-size Strip',
    note: real
      ? 'The small first version of the Strip. It has its own save, so your game here is safe.'
      : 'Las Vegas at its real size, from the airport to Fremont Street. This map keeps its own save too.',
  };
}

/** Goals (src/goals.ts) whose place or ride is not on the real map yet. Take one out when what it needs is there. */
const GOALS_NOT_YET: ReadonlySet<string> = new Set();

/** Goals only the real map has: the cab game drives its Boulevard, and the old neon signs stand on it. */
const GOALS_REAL_ONLY: ReadonlySet<string> = new Set(['cab', 'neon', 'strays']);

/** Can goal `id` be done on the map in use? The tracker never sends Lou to something that is not there. */
export function goalPossible(id: string, search: string): boolean {
  return isRealMap(search) ? !GOALS_NOT_YET.has(id) : !GOALS_REAL_ONLY.has(id);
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
// Look at a new or moved one: scripts/start-spots.mjs (it finds a good spot too); the car is beside him, never behind him, where the camera is.
export const REAL_PLACES: readonly RealPlace[] = [
  { id: 'sign', lou: [-7, 3664], face: NORTH, car: [-3, 3665.5] },
  { id: 'mandalay', lou: [5, 2548], face: WEST, car: [5, 2552.5] },
  { id: 'luxor', lou: [2.5, 2149], face: WEST, car: [1.5, 2145] },
  { id: 'excalibur', lou: [2.5, 1780], face: WEST, car: [3.5, 1776] },
  { id: 'tropicana', lou: [-4.5, 1533], face: NORTH, car: [-0.5, 1531] },
  { id: 'nyny', lou: [1.5, 1426.5], face: WEST, car: [2.5, 1422.5] },
  { id: 'mgm', lou: [-52.5, 1422], face: EAST, car: [-53.5, 1418] },
  { id: 'parkmgm', lou: [3, 1132], face: WEST, car: [2, 1128] },
  { id: 'showcase', lou: [3.5, 1239], face: EAST, car: [2.5, 1235] },
  { id: 'blvd', lou: [1, 1000], face: EAST, car: [1, 995.5] },
  { id: 'cosmopolitan', lou: [0, 605], face: -1.81, car: [1, 601] },
  { id: 'paris', lou: [-53.5, 333], face: 1.75, car: [-54.5, 329] },
  { id: 'bellagio', lou: [3, 350], face: -1.74, car: [3, 345.5] },
  { id: 'caesars', lou: [8, -48], face: -1.75, car: [8, -43] },
  { id: 'flamingo', lou: [-51, -43.5], face: 2.01, car: [-48.5, -39.5] },
  { id: 'linq', lou: [-39, -325], face: 1.9, car: [-40, -329] },
  { id: 'harrahs', lou: [-29, -418], face: 1.97, car: [-26.5, -414] },
  { id: 'guitar', lou: [94.5, -715.5], face: -1.44, car: [97.5, -720] },
  { id: 'sphere', lou: [1008.5, -803], face: -0.69, car: [1010, -798] },
  { id: 'venetian', lou: [109, -763.5], face: 1.86, car: [112, -759] },
  { id: 'treasureisland', lou: [268, -992], face: -1.98, car: [269, -996] },
  { id: 'wynn', lou: [383.5, -1363.5], face: 1.69, car: [381.5, -1367.5] },
  { id: 'fashionshow', lou: [386.5, -1362], face: -1.88, car: [385.5, -1367] },
  { id: 'encore', lou: [525, -1545], face: 1.92, car: [527.5, -1541] },
  { id: 'resortsworld', lou: [869, -2129], face: -1.74, car: [870, -2133] },
  { id: 'circus', lou: [991.5, -2404.5], face: -2, car: [990, -2400] },
  { id: 'fontainebleau', lou: [985.5, -2495], face: 1.85, car: [985.5, -2499.5] },
  { id: 'sahara', lou: [1244, -3010], face: 1.5, car: [1244, -3005.5] },
  { id: 'strat', lou: [1612, -3600], face: -1.97, car: [1613, -3604] },
  { id: 'fremont', lou: [2800, -6078], face: -2.06, car: [2798, -6073] },
  { id: 'townsquare', lou: [-358.5, 5145], face: NORTH, car: [-363, 5142] },
  { id: 'airport', lou: [2115, 3352.9], face: -2.8, car: [2111.5, 3355] }, // Terminal 1's curb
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
