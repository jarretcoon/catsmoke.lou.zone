// The true-size Strip road tiles and the part of the map each one reads (stripRoads.district.ts). Plain data, so checks/unit can walk every tile.
import type { Chunk } from '../world/roadGen.ts';
import { isCartPath } from '../world/golfCourses.ts';
import { boxOf } from './ringBox.ts';

/** Three columns (west of the resorts' Boulevard frontage, the Boulevard with S1's width, east to Koval Lane and past it). */
export const STRIP_X = [-1200, -460, 440, 1300] as const;
/** Rows from the south: S1's edge to just north of Tropicana Avenue; past Park Avenue and Harmon Avenue; Flamingo Road; Sands Avenue and Spring
 *  Mountain Road; and on past Desert Inn Road, Wynn and Encore. */
const southRows = (southEdge: number): ReadonlyArray<readonly [number, number]> => [[1450, southEdge], [600, 1450], [-500, 600], [-1420, -500], [-2200, -1420]];
const COLUMN = ['west', 'boulevard', 'east'] as const;
/** North of Encore the Boulevard bends away north-east, so the rows from there have their own columns: two to Sahara Avenue (z -3200), one on past
 *  the Strat and Oakey Boulevard (the data area `strat`). */
const NORTH_X = [-1200, -300, 600, 1600, 2200] as const;
const NORTH_Z: ReadonlyArray<readonly [number, number]> = [[-2800, -2200], [-3400, -2800], [-4200, -3400]];
const NORTH_COLUMN = ['west', 'middle', 'boulevard', 'east'] as const;
/** Beside S1 (which begins at x -460): the freeway, Allegiant Stadium's streets, Russell Road and Sunset Road, one column of S1's rows; the last is cut
 *  back to where Town Square's own streets begin (s2TownSquare.district.ts: x -690, z 4860). Each: how far south of S1's northern edge it ends. */
const WEST_SIDE = [865, 1730, 2560, 3400] as const;
/** Beyond the railroad, the last column: the Rio, Dean Martin Drive, Polaris and on to Valley View Boulevard, the street the map ends behind. It keeps the
 *  rows of the column beside it, so that Flamingo Road and the others come down from their bridges and meet a street. */
export const FAR_WEST_X = { north: -1700, south: -1650 } as const;
export const FAR_WEST_Z = 600;
export const TOWN_SQUARE_X = -690;
export const TOWN_SQUARE_Z = 4860;

export interface StripTile {
  id: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

const row = (z: readonly [number, number], n: number, xs: readonly number[], names: readonly string[]): StripTile[] =>
  names.map((name, i) => ({ id: `strip-roads-${name}-${n}`, x0: xs[i], x1: xs[i + 1], z0: z[0], z1: z[1] }));

/** Every road tile; `southEdge` is S1's northern edge, where the first row begins. */
export function stripTiles(southEdge: number): readonly StripTile[] {
  const south = southRows(southEdge);
  const west = WEST_SIDE.map((to, i): StripTile => ({ id: `strip-roads-west-s${i + 1}`, x0: STRIP_X[0], x1: i === 3 ? TOWN_SQUARE_X : STRIP_X[1], z0: southEdge + (WEST_SIDE[i - 1] ?? 0), z1: southEdge + to }));
  const beside = [...south, ...NORTH_Z, ...WEST_SIDE.map((to, i) => [southEdge + (WEST_SIDE[i - 1] ?? 0), southEdge + to] as const)];
  const farWest = beside.map(([z0, z1], i): StripTile => ({ id: `strip-roads-farwest-${i + 1}`, x0: z1 <= FAR_WEST_Z ? FAR_WEST_X.north : FAR_WEST_X.south, x1: STRIP_X[0], z0, z1 }));
  return [...south.flatMap((z, i) => row(z, i + 1, STRIP_X, COLUMN)), ...NORTH_Z.flatMap((z, i) => row(z, south.length + i + 1, NORTH_X, NORTH_COLUMN)), ...west, ...farWest];
}

/** A road that crosses lat 36.112 is carried by both downloads, whole in each: the generator takes each way and each tagged node once. */
export function oneOwner(first: Chunk[], then: Chunk[]): Chunk[] {
  const ways = new Set(first.flatMap((c) => c.ways.map((w) => w.id)));
  const nodes = new Set(first.flatMap((c) => c.nodes.map((n) => n.id)));
  return [...first, ...then.map((c) => ({ ...c, ways: c.ways.filter((w) => !ways.has(w.id)), nodes: c.nodes.filter((n) => !nodes.has(n.id)) }))];
}

/** How far past its own edges a tile reads the map. */
const REACH = 250;

/** Tunnels and open cuttings are left out of these tiles: the ground lies over them here, and the generator ramps every road that joins one down
 *  towards it, which buried the Boulevard at Harmon (the real one is flat). */
const below = (w: Chunk['ways'][number]) => w.tags.tunnel === 'yes' || w.tags.tunnel === 'culvert' || w.tags.cutting === 'yes';

/** The part of the chunks within reach of a tile. The road generator's cost grows with the square of what it is given: all of the south data was
 *  seconds a tile (a freeze each time one streamed in), this is tens of milliseconds, with the same roads out. */
export function localChunks(tile: StripTile, sets: Chunk[]): Chunk[] {
  // one tile asks for its part several times over while it is built: the last few are kept
  const had = lately.find((p) => p.sets === sets && p.x0 === tile.x0 && p.x1 === tile.x1 && p.z0 === tile.z0 && p.z1 === tile.z1);
  if (had) return had.chunks;
  const chunks = partOf(tile, sets);
  lately.unshift({ sets, x0: tile.x0, x1: tile.x1, z0: tile.z0, z1: tile.z1, chunks });
  lately.length = Math.min(lately.length, 4);
  return chunks;
}

const lately: { sets: Chunk[]; x0: number; x1: number; z0: number; z1: number; chunks: Chunk[] }[] = [];

function partOf(tile: StripTile, sets: Chunk[]): Chunk[] {
  const x0 = tile.x0 - REACH;
  const x1 = tile.x1 + REACH;
  const z0 = tile.z0 - REACH;
  const z1 = tile.z1 + REACH;
  return sets.map((c) => {
    const box = boxesOf(c);
    return { ...c, ways: c.ways.filter((_, i) => box[i * 4 + 1] >= x0 && box[i * 4] <= x1 && box[i * 4 + 3] >= z0 && box[i * 4 + 2] <= z1), nodes: c.nodes.filter((n) => n.x >= x0 && n.x <= x1 && n.z >= z0 && n.z <= z1) };
  });
}

/** From where to where each way of a chunk goes, [x0, x1, z0, z1]; nowhere for one no tile has (under the ground, or a cart path). Every tile asks. */
const wayBoxes = new WeakMap<Chunk, Float64Array>();
function boxesOf(c: Chunk): Float64Array {
  let box = wayBoxes.get(c);
  if (!box) {
    wayBoxes.set(c, (box = new Float64Array(c.ways.length * 4)));
    for (let i = 0; i < c.ways.length; i++) box.set(below(c.ways[i]) || isCartPath(c.ways[i]) ? [Infinity, -Infinity, Infinity, -Infinity] : boxOf(c.ways[i].pts), i * 4);
  }
  return box;
}
