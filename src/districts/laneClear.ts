// The traffic lanes under a district, worked out from the same chunks and the same lane maths as the traffic (roadgen/paths.ts), and the
// district kept out of them as the last step of its build, before the world takes it: what it drew (laneOpenings.ts) and its solids
// (world/laneBoxes.ts), by the same widths and heights, so what can be seen and what stops you still agree. The lanes are worked
// out a road tile at a time (the traffic's own tiles, so they are the same lanes to the centimetre; 400 m squares where there is none), when
// first asked for, and kept: a district over several of them yields between.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { createLaneIndex } from '../world/laneBoxes.ts';
import * as R from '../world/realScale.ts';
import type { Chunk } from '../world/roadGen.ts';
import { pathsOf } from '../world/roadgen/paths.ts';
import { pavedLines } from '../world/roadgen/build.ts';
import { ROAD_TILES as DOWNTOWN_TILES } from './downtownPlan.ts';
import { openLanes } from './laneOpenings.ts';
import { seamRoads } from './seamRoads.ts';
import { localChunks, oneOwner, stripTiles } from './stripTiles.ts';
import type { StripTile } from './stripTiles.ts';

const read = (files: Record<string, () => Promise<Chunk>>): Promise<Chunk[]> => Promise.all(Object.keys(files).sort().map((k) => files[k]()));
const SOUTH = import.meta.glob('../../data/osm/chunks/south/e*.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;
const NORTH = import.meta.glob('../../data/osm/chunks/strip/e*.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;
const STRAT = import.meta.glob('../../data/osm/chunks/strat/e*.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;
const DOWNTOWN = import.meta.glob('../../data/osm/chunks/downtown/e*.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;

/** S1's own districts (s1Boulevard.district.ts, S1_X and S1_Z; checks/unit/lanesolids.test.mjs holds them equal): the road tiles begin where they end. */
export const ROADS_S1_Z = [2300, 3165, 4030, 4895, 5700] as const;
const S1_TILES: StripTile[] = ROADS_S1_Z.slice(1).map((z1, i) => ({ id: `s1-${i}`, x0: -460, x1: 440, z0: ROADS_S1_Z[i], z1 }));
const TILES: readonly StripTile[] = [...stripTiles(ROADS_S1_Z[0]), ...S1_TILES, ...DOWNTOWN_TILES];
const SQUARE = 400;
/** Past a square's edges, so a lane that crosses a border is whole on both sides of it. */
const OVER = 30;
/** Whether the road tiles (no two overlap) cover all of a square: its lanes are theirs then, and working them out again took the start a second. */
const onTiles = (x0: number, z0: number): boolean => {
  let covered = 0;
  for (const t of TILES) covered += Math.max(0, Math.min(t.x1, x0 + SQUARE) - Math.max(t.x0, x0)) * Math.max(0, Math.min(t.z1, z0 + SQUARE) - Math.max(t.z0, z0));
  return covered >= SQUARE * SQUARE - 1;
};
/** The squares read the map a block of this many metres at a time, not all of it for each. */
const BLOCK = 4 * SQUARE;

/** See `settled`: the squares' size, and the widest reach they answer for. */
const SPOT = 16;
const NEAR_M = 3;

export interface Lanes {
  /** Works out the lanes and the pavement under a box (world metres) now, an area a step: for a district that will ask for them all through its build. */
  ready(x0: number, x1: number, z0: number, z1: number): Generator<string, void, void>;
  /** The last step of a district's build: whatever it drew or made solid in a lane is cut back to the lane's edge, up to a truck's height. */
  keepClear(b: DistrictBuilder): Generator<string, void, void>;
  /** Whether a post or a trunk of `radius` (0.3 m) at (x, z), world metres, would stand in a lane. */
  blocks(x: number, z: number, radius?: number): boolean;
  /** Whether pavement (any road on the ground, car park aisles too, whichever district draws it) comes within `reach` of (x, z), world metres. */
  paved(x: number, z: number, reach?: number): boolean;
}

/** Thick lines filed under the squares they can reach (no road is wider than a square). */
function pavementIndex() {
  const CELL = 40;
  const cells = new Map<number, number[][]>();
  const key = (i: number, j: number): number => i * 65536 + j;
  return {
    add(lines: number[][]) {
      for (const s of lines) {
        const [ax, az, bx, bz, half] = s;
        for (let i = Math.floor((Math.min(ax, bx) - half - 2) / CELL); i <= Math.floor((Math.max(ax, bx) + half + 2) / CELL); i++) {
          for (let j = Math.floor((Math.min(az, bz) - half - 2) / CELL); j <= Math.floor((Math.max(az, bz) + half + 2) / CELL); j++) {
            const list = cells.get(key(i, j));
            if (list) list.push(s);
            else cells.set(key(i, j), [s]);
          }
        }
      }
    },
    near(x: number, z: number, reach: number): boolean {
      return !!cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))?.some((s) => {
        const [ax, az, bx, bz, half] = s;
        const r = half + reach;
        if ((ax < x - r && bx < x - r) || (ax > x + r && bx > x + r) || (az < z - r && bz < z - r) || (az > z + r && bz > z + r)) return false; // well off it
        const dx = bx - ax;
        const dz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        return Math.hypot(x - ax - dx * t, z - az - dz * t) < half + reach;
      });
    },
  };
}

/** `tiles`: the road tiles the lanes are worked out by, where there are any (none in the valley round the hand-built map: src/metro/). */
function lanesFrom(sets: Chunk[], tiles: readonly StripTile[] = TILES): Lanes {
  const index = createLaneIndex();
  const done = new Set<string>();
  const asphalt = pavementIndex();
  const laid = new Set<string>();
  const blocks = new Map<string, Chunk[]>();
  /** The map around an area: a square's from its block's, which holds everything within the same reach of it. */
  const near = (area: StripTile, over: number): Chunk[] => {
    if (!over) return localChunks(area, sets);
    const [x0, z0] = [Math.floor(area.x0 / BLOCK) * BLOCK, Math.floor(area.z0 / BLOCK) * BLOCK];
    const id = `block-${x0},${z0}`;
    let block = blocks.get(id);
    if (!block) blocks.set(id, (block = localChunks({ id, x0, x1: x0 + BLOCK, z0, z1: z0 + BLOCK }, sets)));
    return localChunks(area, block);
  };
  const work = (area: StripTile, over: number): boolean => {
    if (done.has(area.id)) return false;
    done.add(area.id);
    const paths = pathsOf({ sets: [{ id: 'south', chunks: near(area, over) }], cut: [area.x0 - over, area.z0 - over, area.x1 + over, area.z1 + over], ground: { y: R.y } });
    index.add(paths.lanes);
    return true;
  };
  const onTile = (x: number, z: number): boolean => tiles.some((t) => x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1);
  /** What has to be worked out for a box: a lane two metres over an edge still counts, so the box is asked with a margin. */
  const under = (x0: number, x1: number, z0: number, z1: number): [StripTile, number][] => {
    const [a, c, d, e] = [x0 - 2, x1 + 2, z0 - 2, z1 + 2];
    const out: [StripTile, number][] = tiles.filter((t) => a < t.x1 && c >= t.x0 && d < t.z1 && e >= t.z0).map((t) => [t, 0]);
    const tiled = [a, c].every((x) => [d, e].every((z) => onTile(x, z)));
    if (tiled) return out;
    for (let i = Math.floor(a / SQUARE); i <= Math.floor(c / SQUARE); i++) {
      for (let j = Math.floor(d / SQUARE); j <= Math.floor(e / SQUARE); j++) if (!tiles.length || !onTiles(i * SQUARE, j * SQUARE)) out.push([{ id: `square-${i},${j}`, x0: i * SQUARE, x1: (i + 1) * SQUARE, z0: j * SQUARE, z1: (j + 1) * SQUARE }, OVER]);
    }
    return out;
  };
  /**
   * Small squares every area of which is worked out already, for points asked about with a reach of at most `NEAR_M`: a street asks about tens of thousands of points,
   * and looking up which areas each one touches took longer than the answer.
   */
  const settled = (kept: Set<string>): ((x: number, z: number, reach: number) => boolean) => {
    const seen = new Set<number>();
    return (x, z, reach) => {
      if (reach > NEAR_M) return false;
      const [i, j] = [Math.floor(x / SPOT), Math.floor(z / SPOT)], k = (i + 32768) * 65536 + j + 32768;
      if (seen.has(k)) return true;
      const [x0, z0, far] = [i * SPOT - NEAR_M, j * SPOT - NEAR_M, SPOT + NEAR_M * 2];
      const areas = under(x0, x0 + far, z0, z0 + far);
      // (all four corners on road tiles: then all between them must be too, or a point in a gap between two tiles would be answered without its own square)
      const gap = areas.every(([, over]) => !over) && tiles.length > 0 && [0, 1, 2, 3, 4].some((m) => [0, 1, 2, 3, 4].some((n) => !onTile(x0 + (far * m) / 4, z0 + (far * n) / 4)));
      const all = !gap && areas.every(([area]) => kept.has(area.id));
      if (all) seen.add(k);
      return all;
    };
  };
  const [lanesHere, asphaltHere] = [settled(done), settled(laid)];
  const lay = (area: StripTile, over: number): boolean => {
    if (laid.has(area.id)) return false;
    laid.add(area.id);
    asphalt.add(pavedLines([{ id: 'south', chunks: near(area, over) }], [area.x0 - over, area.z0 - over, area.x1 + over, area.z1 + over]));
    return true;
  };
  return {
    *ready(x0, x1, z0, z1) {
      for (const [area, over] of under(x0, x1, z0, z1)) {
        near(area, over); // (the first square of a block sorts out the whole block's streets)
        yield 'streets round it';
        if (work(area, over)) yield 'lanes round it';
        if (lay(area, over)) yield 'pavement round it';
      }
    },
    paved(x, z, reach = 0.3) {
      if (!asphaltHere(x, z, reach)) for (const [area, over] of under(x - reach, x + reach, z - reach, z + reach)) lay(area, over);
      return asphalt.near(x, z, reach);
    },
    *keepClear(b) {
      for (const c of b.colliders) for (const [area, over] of under(c.minX, c.maxX, c.minZ, c.maxZ)) if (work(area, over)) yield 'lanes';
      b.mount.updateMatrixWorld(true);
      const drawn = new THREE.Box3().setFromObject(b.mount);
      if (!drawn.isEmpty()) for (const [area, over] of under(drawn.min.x, drawn.max.x, drawn.min.z, drawn.max.z)) if (work(area, over)) yield 'lanes';
      yield* openLanes(b, index);
      const kept: typeof b.colliders = [];
      for (let i = 0; i < b.colliders.length; i++) {
        if (i % 400 === 399) yield 'lane solids';
        const c = b.colliders[i];
        if (c.inLane) {
          kept.push(c);
          continue;
        }
        const pieces = index.cut([c.minX, c.maxX, c.minZ, c.maxZ], c.minY, c.topY);
        const whole = pieces.length === 1 && pieces[0].every((v, j) => v === [c.minX, c.maxX, c.minZ, c.maxZ, c.minY, c.topY][j]);
        if (whole) kept.push(c);
        else for (const [minX, maxX, minZ, maxZ, minY, topY] of pieces) kept.push({ ...c, minX, maxX, minZ, maxZ, minY, topY });
      }
      b.colliders.length = 0;
      for (const c of kept) b.colliders.push(c);
    },
    blocks(x, z, radius = 0.3) {
      if (!lanesHere(x, z, radius)) for (const [area, over] of under(x - radius, x + radius, z - radius, z + radius)) work(area, over);
      return index.blocks(x, z, radius);
    },
  };
}

/** The lanes of a piece of the valley round the hand-built map, from its own streets. */
export const lanesOf = (sets: Chunk[]): Lanes => lanesFrom(sets, []);

let loaded: Promise<Lanes> | null = null;
/** The one set of lanes every district shares: await it in `register`, before a district that uses it is added. */
export function lanes(): Promise<Lanes> {
  loaded ??= Promise.all([read(SOUTH), read(NORTH), read(STRAT), read(DOWNTOWN), seamRoads()]).then(([south, north, strat, downtown, seam]) => lanesFrom([...oneOwner(oneOwner(oneOwner(south, north), strat), downtown), seam]));
  return loaded;
}

/** A registry whose districts each end their build with `keepClear`: the first line of a district file's `register`. */
export async function clearing(registry: DistrictRegistry<DistrictBuilder>): Promise<DistrictRegistry<DistrictBuilder>> {
  const road = await lanes();
  return new Proxy(registry, {
    get(target, key) {
      if (key === 'add') {
        return (def: Parameters<typeof target.add>[0]) =>
          target.add({
            ...def,
            build: function* (b: DistrictBuilder) {
              const made = def.build(b);
              if (made) yield* made;
              yield* road.keepClear(b);
            },
          });
      }
      const value = Reflect.get(target, key) as unknown;
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}
