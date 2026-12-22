// `?map=real`: the true-size map on its own. The old squeezed map is not built; every district file in src/districts/ is registered, Lou starts at the
// Welcome sign, and the old map's limits are lifted. `&at=<name>` starts him at a named place instead, with a car beside him.
// Plain data and pure functions (erasable TypeScript): checks/unit/realmap.test.mjs reads it in Node.

export function isRealMap(search: string): boolean {
  return new URLSearchParams(search).get('map') === 'real';
}

export interface MapSwitch {
  readonly href: string;
  readonly label: string;
  readonly note: string;
}

/**
 * The link between the two maps on the title screen and in the menu, until the real one replaces the old one. Each map keeps its own save.
 * Touch devices are not offered the real map (it is too heavy for a phone), but one that is already there gets the way back.
 */
export function mapSwitch(search: string, touch: boolean): MapSwitch | null {
  const params = new URLSearchParams(search);
  const real = isRealMap(search);
  if (!real && touch) return null;
  params.delete('at');
  if (real) params.delete('map');
  else params.set('map', 'real');
  const query = params.toString();
  return {
    href: query ? `/?${query}` : '/',
    label: real ? 'Back to the regular Strip' : 'Try the new Strip',
    note: real
      ? 'You are on the new real-size Strip, still being built. Some casinos, shops, food and rides are open. No missions or bus yet.'
      : 'Real size and unfinished. It has its own save, so your game here is safe.',
  };
}

/** Goals (src/goals.ts) whose place or ride is not on the real map yet. Take one out when what it needs is there. */
const GOALS_NOT_YET: ReadonlySet<string> = new Set(['deuce', 'gondola', 'high-roller', 'drip', 'vip']);

/** Can goal `id` be done on the map in use? The tracker never sends Lou to something that is not there. */
export function goalPossible(id: string, search: string): boolean {
  return !isRealMap(search) || !GOALS_NOT_YET.has(id);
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
  { id: 'sign', lou: [-7, 3664], face: NORTH, car: [-3, 3665.5] },
  { id: 'mandalay', lou: [5, 2548], face: WEST, car: [8, 2551] },
  { id: 'luxor', lou: [2.5, 2150], face: WEST, car: [5.5, 2153] },
  { id: 'excalibur', lou: [2.5, 1779], face: WEST, car: [5.5, 1782] },
  { id: 'tropicana', lou: [-3, 1533], face: NORTH, car: [-3, 1527] },
  { id: 'nyny', lou: [2.5, 1430], face: WEST, car: [6.8, 1430] },
  { id: 'mgm', lou: [-52.5, 1422], face: EAST, car: [-56.8, 1422] },
  { id: 'parkmgm', lou: [3, 1130], face: WEST, car: [6, 1133] },
  { id: 'showcase', lou: [3, 1240], face: EAST, car: [3, 1233] },
  { id: 'blvd', lou: [1, 1000], face: EAST, car: [5, 1004] },
  { id: 'cosmopolitan', lou: [3, 604], face: -1.81, car: [6, 607] },
  { id: 'paris', lou: [-56, 360], face: 1.75, car: [-56, 365] },
  { id: 'bellagio', lou: [3, 350], face: -1.74, car: [7.5, 350] },
  { id: 'caesars', lou: [7, -48], face: -1.75, car: [11, -46.5] },
  { id: 'flamingo', lou: [-44, -53], face: 2.01, car: [-39.7, -53] },
  { id: 'linq', lou: [-37.5, -322], face: 1.9, car: [-33.5, -323] },
  { id: 'harrahs', lou: [-29, -418], face: 1.97, car: [-25, -419] },
  { id: 'guitar', lou: [87.5, -708], face: -1.44, car: [90.5, -711] },
  { id: 'sphere', lou: [712.5, -557], face: 2.11, car: [715.5, -554] },
  { id: 'venetian', lou: [109, -762], face: 1.86, car: [112, -759] },
  { id: 'treasureisland', lou: [268, -992], face: -1.98, car: [263.7, -992] },
  { id: 'wynn', lou: [357, -1223], face: 1.82, car: [352.7, -1223] },
  { id: 'fashionshow', lou: [429, -1306.5], face: -1.75, car: [433, -1305.5] },
  { id: 'encore', lou: [524.5, -1545], face: 1.92, car: [527.5, -1542] },
  { id: 'resortsworld', lou: [869, -2129], face: -1.74, car: [872, -2126] },
  { id: 'townsquare', lou: [-360.5, 5151.5], face: NORTH, car: [-356.5, 5150] },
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
