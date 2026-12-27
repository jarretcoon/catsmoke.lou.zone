// The Boulevard's roads south of the Beltway: Warm Springs Road, the streets of the motels and the drives of the South Premium Outlets, down to where the city's
// edge begins. The same road builder, furniture and traffic as the Strip's (stripRoads.district.ts); what stands beside them is airport.district.ts, which
// builds the town on both sides of x 440 the same way.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import type { Chunk } from '../world/roadGen.ts';
import type { CrowdLane } from '../world/resortFronts.ts';
import { NONE, type EdgeFile } from './edgeCityPlan.ts';
import { innerWays } from './edgePlan.ts';
import { lanes } from './laneClear.ts';
import { SOUTH_BOX, SOUTH_TILES, southRoads } from './southPlan.ts';
import { buildRoads, edgeRoads } from './stripRoads.district.ts';

const ROADS = import.meta.glob('../../data/osm/chunks/south/e{-02,-01,+00,+01}_n{-04,-03,-02,-01}.json', { import: 'default' }) as Record<string, () => Promise<Chunk>>;
const EDGE = import.meta.glob('../../data/street/edge.json', { import: 'default' }) as Record<string, () => Promise<EdgeFile>>;
const NEAR = { loadM: 1000, keepM: 1300 } as const;

/** The strip right behind each wall at the city's edge, three metres of it: where a wall stands on a sidewalk its people end there and do not go round behind. */
export const behindWalls = (walls: EdgeFile['walls'], box: { x0: number; x1: number; z0: number; z1: number }): CrowdLane[] =>
  walls.flatMap(([kind, ...p]) => {
    if (kind === NONE) return [];
    const out: CrowdLane[] = [];
    for (let i = 2; i < p.length; i += 2) {
      const [ax, az, bx, bz] = [p[i - 2], p[i - 1], p[i], p[i + 1]];
      if (Math.max(ax, bx) < box.x0 || Math.min(ax, bx) > box.x1 || Math.max(az, bz) < box.z0 || Math.min(az, bz) > box.z1) continue;
      const len = Math.hypot(bx - ax, bz - az) || 1;
      const [nx, nz] = [((bz - az) / len) * 1.5, (-(bx - ax) / len) * 1.5]; // (the houses' side is on the left)
      out.push({ id: 'behind a wall', points: [ax + nx, az + nz, bx + nx, bz + nz], width: 3, y: 0 });
    }
    return out;
  });

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const ids = SOUTH_TILES.map((t) => t.id);
  if (registry.has(ids[0])) return ids;
  const [south, shared, edge, [{ walls }]] = await Promise.all([Promise.all(Object.keys(ROADS).sort().map((k) => ROADS[k]())), lanes(), edgeRoads(), Promise.all(Object.values(EDGE).map((f) => f()))]);
  const sets = southRoads([...south, ...innerWays(edge)]);
  const closed = new Set(edge.closed);
  await ensureTerrain({ minX: SOUTH_BOX.x0, minZ: SOUTH_BOX.z0, maxX: SOUTH_BOX.x1, maxZ: SOUTH_BOX.z1 });
  for (const tile of SOUTH_TILES) {
    registry.add({
      id: tile.id,
      bounds: { minX: tile.x0, maxX: tile.x1, minZ: tile.z0, maxZ: tile.z1 },
      origin: { x: (tile.x0 + tile.x1) / 2, z: (tile.z0 + tile.z1) / 2 },
      version: 1,
      ground: true,
      near: NEAR,
      estimate: { vertices: 60000, geometryMB: 3, canvasMB: 1 },
      build: (b) => buildRoads(b, tile, sets, shared, closed, undefined, behindWalls(walls, tile)),
    });
  }
  return ids;
}
