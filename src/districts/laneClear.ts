// The traffic lanes under a district's solids, worked out from the same chunks and the same lane maths as the traffic (roadgen/paths.ts), and
// the district's solids kept out of them (world/laneBoxes.ts) as the last step of its build, before the world takes them. The lanes are worked
// out a road tile at a time (the traffic's own tiles, so they are the same lanes to the centimetre; 400 m squares where there is none), when
// first asked for, and kept: a district over several of them yields between.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { createLaneIndex } from '../world/laneBoxes.ts';
import * as R from '../world/realScale.ts';
import type { Chunk } from '../world/roadGen.ts';
import { pathsOf } from '../world/roadgen/paths.ts';
import { localChunks, oneOwner, stripTiles } from './stripTiles.ts';
import type { StripTile } from './stripTiles.ts';

const read = (files: Record<string, () => Promise<Chunk>>): Promise<Chunk[]> => Promise.all(Object.keys(files).sort().map((k) => files[k]()));
const SOUTH = import.meta.glob('../../data/osm/chunks/south/e*.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;
const NORTH = import.meta.glob('../../data/osm/chunks/strip/e*.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;
const STRAT = import.meta.glob('../../data/osm/chunks/strat/e*.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;

/** S1's own districts (s1Boulevard.district.ts, S1_X and S1_Z; checks/unit/lanesolids.test.mjs holds them equal): the road tiles begin where they end. */
export const ROADS_S1_Z = [2300, 3165, 4030, 4895, 5700] as const;
const S1_TILES: StripTile[] = ROADS_S1_Z.slice(1).map((z1, i) => ({ id: `s1-${i}`, x0: -460, x1: 440, z0: ROADS_S1_Z[i], z1 }));
const TILES: readonly StripTile[] = [...stripTiles(ROADS_S1_Z[0]), ...S1_TILES];
const SQUARE = 400;
/** Past a square's edges, so a lane that crosses a border is whole on both sides of it. */
const OVER = 30;

export interface Lanes {
  /** The last step of a district's build: whatever solid it made that reaches a lane is cut back to the lane's edge. */
  keepClear(b: DistrictBuilder): Generator<string, void, void>;
  /** Whether a post or a trunk of `radius` (0.3 m) at (x, z), world metres, would stand in a lane. */
  blocks(x: number, z: number, radius?: number): boolean;
}

function lanesFrom(sets: Chunk[]): Lanes {
  const index = createLaneIndex();
  const done = new Set<string>();
  const work = (area: StripTile, over: number): boolean => {
    if (done.has(area.id)) return false;
    done.add(area.id);
    const paths = pathsOf({ sets: [{ id: 'south', chunks: localChunks(area, sets) }], cut: [area.x0 - over, area.z0 - over, area.x1 + over, area.z1 + over], ground: { y: R.y } });
    index.add(paths.lanes);
    return true;
  };
  /** What has to be worked out for a box: a lane two metres over an edge still counts, so the box is asked with a margin. */
  const under = (x0: number, x1: number, z0: number, z1: number): [StripTile, number][] => {
    const [a, c, d, e] = [x0 - 2, x1 + 2, z0 - 2, z1 + 2];
    const out: [StripTile, number][] = TILES.filter((t) => a < t.x1 && c >= t.x0 && d < t.z1 && e >= t.z0).map((t) => [t, 0]);
    const tiled = [a, c].every((x) => [d, e].every((z) => TILES.some((t) => x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1)));
    if (tiled) return out;
    for (let i = Math.floor(a / SQUARE); i <= Math.floor(c / SQUARE); i++) {
      for (let j = Math.floor(d / SQUARE); j <= Math.floor(e / SQUARE); j++) out.push([{ id: `square-${i},${j}`, x0: i * SQUARE, x1: (i + 1) * SQUARE, z0: j * SQUARE, z1: (j + 1) * SQUARE }, OVER]);
    }
    return out;
  };
  return {
    *keepClear(b) {
      for (const c of b.colliders) for (const [area, over] of under(c.minX, c.maxX, c.minZ, c.maxZ)) if (work(area, over)) yield 'lanes';
      const kept = b.colliders.flatMap((c) => {
        const pieces = index.clear([c.minX, c.maxX, c.minZ, c.maxZ], c.minY, c.topY);
        const whole = pieces.length === 1 && pieces[0][0] === c.minX && pieces[0][1] === c.maxX && pieces[0][2] === c.minZ && pieces[0][3] === c.maxZ;
        return whole ? [c] : pieces.map(([minX, maxX, minZ, maxZ]) => ({ ...c, minX, maxX, minZ, maxZ }));
      });
      b.colliders.length = 0;
      for (const c of kept) b.colliders.push(c);
    },
    blocks(x, z, radius = 0.3) {
      for (const [area, over] of under(x - radius, x + radius, z - radius, z + radius)) work(area, over);
      return index.blocks(x, z, radius);
    },
  };
}

let loaded: Promise<Lanes> | null = null;
/** The one set of lanes every district shares: await it in `register`, before a district that uses it is added. */
export function lanes(): Promise<Lanes> {
  loaded ??= Promise.all([read(SOUTH), read(NORTH), read(STRAT)]).then(([south, north, strat]) => lanesFrom(oneOwner(oneOwner(south, north), strat)));
  return loaded;
}
