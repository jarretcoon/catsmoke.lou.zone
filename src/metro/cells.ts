// The Las Vegas valley round the hand-built map, as scripts/metro-map.mjs packs it: a file for every two miles square (data/metro/c<i>_<j>.json) with the streets, the houses and
// all else that stands or lies there. This module unpacks one into the shapes the road builder and the building generator read. Plain data and arithmetic: the script, the
// districts and the Node tests all use it.
import type { Area, Ring } from '../world/buildingGen.ts';
import type { Chunk } from '../world/roadGen.ts';

/** A file's square (metres), and how far past it its streets are held too: a tile reads the map 250 m past its own edges (stripTiles.ts, REACH). */
export const CELL_M = 3200;
export const MARGIN_M = 262;
/** The districts' squares: four by four to a file. */
export const TILE_M = 800;

type Tags = Record<string, string>;
/** A packed line: the first point in centimetres, then each point's step from the last. */
export type Line = number[];
export interface CellFile {
  _license: string;
  cell: [number, number];
  /** The sets of tags that occur in this file. */
  tags: Tags[];
  /** Per road or railroad: [id, class (index into `classes`), tags, [place in the line, node id, ...] for the nodes that matter, line]. */
  classes: string[];
  ways: [number, number, number, number[], Line][];
  /** Signals, stops and crossings: [node id, x cm, z cm, tags]. */
  nodes: [number, number, number, number][];
  /** Houses, ten numbers each: x and z in decimetres (steps from the last house), the way its front faces (degrees), its width and depth in decimetres, storeys (0: not known), and how far its lot goes in decimetres: before its door (to the walk), behind it, to its left and to its right (as one looks out of its back). */
  houses: number[];
  /** All other buildings, lots, parks and water: [id, kind, class, tags, polygons of rings]. */
  areas: [string, string, string, number, Line[][]][];
}

const unpackLine = (l: Line): Ring => {
  const out: Ring = [];
  let [x, z] = [0, 0];
  for (let i = 0; i < l.length; i += 2) {
    x += l[i];
    z += l[i + 1];
    out.push([x / 100, z / 100]);
  }
  return out;
};
export const packLine = (pts: readonly (readonly [number, number])[]): Line => {
  const out: Line = [];
  let [x, z] = [0, 0];
  for (const p of pts) {
    const [nx, nz] = [Math.round(p[0] * 100), Math.round(p[1] * 100)];
    out.push(nx - x, nz - z);
    [x, z] = [nx, nz];
  }
  return out;
};

/** The points of a way that no other way shares get ids of their own, which no real node has. */
const LONE = 1e13;
export function streetsOf(file: CellFile): Chunk {
  const [i, j] = file.cell;
  const ways = file.ways.map(([id, cls, tags, marks, line]) => {
    const pts = unpackLine(line);
    const nodes = pts.map((_, n) => LONE + id * 2048 + n);
    for (let m = 0; m < marks.length; m += 2) nodes[marks[m]] = marks[m + 1];
    const name = file.classes[cls];
    return { id, k: name === 'rail' ? 'rail' : 'road', cls: name, tags: file.tags[tags], nodes, pts } as Chunk['ways'][number];
  });
  const nodes = file.nodes.map(([id, x, z, tags]) => ({ id, x: x / 100, z: z / 100, tags: file.tags[tags] }));
  return { _license: file._license, _source: 'data/metro', cell: { e: i, n: j, miles: 2 }, bounds: [i * CELL_M, j * CELL_M, (i + 1) * CELL_M, (j + 1) * CELL_M], ways, nodes } as Chunk;
}

export const areasOf = (file: CellFile): Area[] =>
  file.areas.map(([id, k, cls, tags, polys]) => ({ id, k, cls, tags: file.tags[tags], polys: polys.map(([o, ...h]) => ({ o: unpackLine(o), h: h.map(unpackLine) })) }) as Area);

export interface Home {
  x: number;
  z: number;
  /** The way the front faces: 0 north, 90 east. */
  deg: number;
  wide: number;
  deep: number;
  storeys: number;
  /** From its garage door to the edge of the street's walk, from its back wall to the lot's, and from its sides to the lot's: left is west when it faces north. */
  front: number;
  back: number;
  left: number;
  right: number;
  seed: number;
}
export function homesOf(file: CellFile): Home[] {
  const out: Home[] = [];
  let [x, z] = [0, 0];
  const h = file.houses;
  for (let i = 0; i < h.length; i += 10) {
    x += h[i];
    z += h[i + 1];
    out.push({ x: x / 10, z: z / 10, deg: h[i + 2], wide: h[i + 3] / 10, deep: h[i + 4] / 10, storeys: h[i + 5], front: h[i + 6] / 10, back: h[i + 7] / 10, left: h[i + 8] / 10, right: h[i + 9] / 10, seed: ((Math.imul(x, 73856093) ^ Math.imul(z, 19349663)) >>> 0) % 1000003 });
  }
  return out;
}

export interface MetroIndex {
  _license: string;
  /** The squares there is a file for. */
  cells: [number, number][];
  /** The road districts' boxes, [x0, z0, x1, z1], and 1 where only the freeways are laid; the hand-built map's own tiles are cut out of them. */
  roads: [number, number, number, number, number?][];
  /** The squares of TILE_M with houses or lots: [i, j, houses, other areas]. */
  blocks: [number, number, number, number][];
}
export const cellName = (i: number, j: number): string => `c${i}_${j}`;
export const cellAt = (x: number, z: number): [number, number] => [Math.floor(x / CELL_M), Math.floor(z / CELL_M)];

export interface RoadTile {
  id: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  /** Only the freeways and the bridges: a hand-built district lays the streets under them (Town Square). */
  freeways: boolean;
}
/** The road districts of a square. */
export const roadTiles = (index: MetroIndex, cell: readonly [number, number]): RoadTile[] =>
  index.roads.flatMap(([x0, z0, x1, z1, only]) => {
    const [i, j] = cellAt((x0 + x1) / 2, (z0 + z1) / 2);
    return i === cell[0] && j === cell[1] ? [{ id: `metro-roads-${x0}_${z0}`, x0, x1, z0, z1, freeways: only === 1 }] : [];
  });
export const freewaysOnly = (c: Chunk): Chunk => ({ ...c, ways: c.ways.filter((w) => w.cls.startsWith('motorway') || w.tags.bridge) });
