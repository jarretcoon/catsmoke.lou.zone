// Which streets of the map each road builder reads (vite makes a lazy chunk of each one-mile cell). The districts read them, and the worker that plans their roads reads
// them again for itself (roadWorker.ts): it cannot look into the page's memory.
import type { Chunk } from '../world/roadGen.ts';
import { freewaysOnly, streetsOf } from '../metro/cells.ts';
import type { CellFile } from '../metro/cells.ts';
import { flatRoads } from './airportPlan.ts';
import type { AirportData } from './airportPlan.ts';
import { lanes, lanesOf } from './laneClear.ts';
import type { Lanes } from './laneClear.ts';
import { seamRoads } from './seamRoads.ts';
import { southRoads } from './southPlan.ts';
import { oneOwner } from './stripTiles.ts';

type Files<T = Chunk> = Record<string, () => Promise<T>>;
const read = <T>(files: Files<T>): Promise<T[]> => Promise.all(Object.keys(files).sort().map((k) => files[k]()));

/** The one-mile road cells the Strip's tiles read: the south data up to lat 36.112 and the strip data north of it. A road is in the cell its first point lies in: Tropicana,
 * Russell and the Beltway begin a cell further west than the tiles. */
const SOUTH = import.meta.glob('../../data/osm/chunks/south/e{-02,-01,+00}_n{-02,-01,+00,+01,+02}.json', { import: 'default' }) as Files;
const NORTH = import.meta.glob('../../data/osm/chunks/strip/e*.json', { import: 'default' }) as Files;
const STRAT = import.meta.glob('../../data/osm/chunks/strat/e*.json', { import: 'default' }) as Files;
const DOWNTOWN = import.meta.glob('../../data/osm/chunks/downtown/e*.json', { import: 'default' }) as Files;
/** South of the Beltway. */
const FAR_SOUTH = import.meta.glob('../../data/osm/chunks/south/e{-02,-01,+00,+01}_n{-04,-03,-02,-01}.json', { import: 'default' }) as Files;
const AIRPORT = import.meta.glob('../../data/osm/airport.json', { import: 'default' }) as Files<AirportData>;
/** (Eastern Avenue begins a cell further east than the airport's tiles, Gilespie Street one further south.) */
const BY_AIRPORT = import.meta.glob('../../data/osm/chunks/south/e{-01,+00,+01,+02,+03}_n{-03,-02,-01,+00,+01,+02}.json', { import: 'default' }) as Files;
/** North of lat 36.112 the roads are in the Strip's download. */
const NORTH_OF_AIRPORT = import.meta.glob('../../data/osm/chunks/strip/e{+00,+01}_n*.json', { import: 'default' }) as Files;

type HandMap = 'strip' | 'downtown' | 'south' | 'airport';
/** A part of the hand-built map, or a square of the city round it (src/metro/): all its streets, or only its freeways. */
export type RoadSource = HandMap | `${'valley' | 'freeways'} ${string}`;
const SETS: Record<HandMap, () => Promise<Chunk[]>> = {
  strip: () => Promise.all([read(SOUTH), read(NORTH), read(STRAT), seamRoads()]).then(([south, north, strat, seam]) => [...oneOwner(oneOwner(south, north), strat), seam]),
  // (a way that crosses both downloads is taken from the Strat's, as the Strip's tiles take it)
  downtown: () => Promise.all([read(STRAT), read(DOWNTOWN), seamRoads()]).then(([strat, downtown, seam]) => [...oneOwner(strat, downtown), seam]),
  south: () => Promise.all([read(FAR_SOUTH), seamRoads()]).then(([south, seam]) => southRoads([...south, seam])),
  airport: () => Promise.all([read(AIRPORT), read(BY_AIRPORT), read(NORTH_OF_AIRPORT), seamRoads()]).then(([[data], south, north, seam]) => flatRoads([...oneOwner(south, north), seam], data.boundary)),
};
const kept = new Map<HandMap, Promise<Chunk[]>>();
export function roadSets(source: HandMap): Promise<Chunk[]> {
  let sets = kept.get(source);
  if (!sets) kept.set(source, (sets = SETS[source]()));
  return sets;
}

// ---- the squares of the valley, for the planner of the roads (the page reads them in src/metro/metro.ts)
const CELLS = import.meta.glob('../../data/metro/c*.json', { import: 'default' }) as Files<CellFile>;
interface Streets {
  sets: Chunk[];
  shared: Lanes;
}
interface Square {
  all: Streets;
  freeways: Streets;
}
/** The squares read last: Lou is on one and sees into its neighbours. */
const SQUARES = 9;
const squares = new Map<string, Promise<Square>>();
function square(name: string): Promise<Square> {
  const made = squares.get(name) ?? CELLS[`../../data/metro/${name}.json`]().then((file) => {
    const sets = [streetsOf(file)];
    const shared = lanesOf(sets);
    return { all: { sets, shared }, freeways: { sets: [freewaysOnly(sets[0])], shared } };
  });
  squares.delete(name); // (to the end: the first in it is the one not asked for the longest)
  squares.set(name, made);
  if (squares.size > SQUARES) squares.delete(squares.keys().next().value as string);
  return made;
}
/** The streets a source names, and where nothing may stand on them. */
export async function streetsFor(source: RoadSource): Promise<Streets> {
  const [kind, name] = source.split(' ');
  if (name) return (await square(name))[kind === 'freeways' ? 'freeways' : 'all'];
  const [sets, shared] = await Promise.all([roadSets(source as HandMap), lanes()]);
  return { sets, shared };
}
