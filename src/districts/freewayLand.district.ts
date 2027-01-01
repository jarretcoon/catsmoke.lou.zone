// The desert beside the freeways and inside their ramps' loops, and the gardens round and between the houses of the neighbourhoods: stones and shrubs, where the
// map names nothing and the ground was bare asphalt; and the open plains between. scripts/freeway-land.mjs works out where (data/street/freeway-land.json, home-land.json, open-land.json). It lies under whatever else is laid there: roads, lots, aprons, lawns.
import { atHandHome } from './handHomes.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { Parts, Ring } from '../world/buildingGen.ts';
import { addDesertPlant, type DesertPlant } from '../world/desertPlants.ts';
import { realMeshes } from '../world/realBuildingsPaint.ts';
import { stoneLand } from '../world/stripGround.ts';
import { desertLeaves } from './desertLeaves.ts';
import { ROADS_NEAR } from './seenFrom.ts';
import LAND from '../../data/street/freeway-land.json';
import HOMES from '../../data/street/home-land.json';
import PLAINS from '../../data/street/open-land.json';

interface Tile {
  /** Its north-west corner, world metres. */
  x: number;
  z: number;
  /** Each piece as its outline and the holes in it: x and z by turns. */
  polys: number[][][];
  plants: number[];
}
const TILE = 400;
const GROUND_Y = -0.02;
const ring = (r: number[]): Ring => Array.from({ length: r.length / 2 }, (_, i): [number, number] => [r[2 * i], r[2 * i + 1]]);

function* build(b: DistrictBuilder, t: Tile, origin: [number, number]): Generator<string, void, void> {
  const land = yield* stoneLand(b.res, t.polys.map((p) => p.map(ring) as [Ring, ...Ring[]]), origin, GROUND_Y);
  if (land) b.add(land);
  yield 'stones';
  const parts: Parts = new Map();
  const plants: DesertPlant[] = [];
  for (let i = 0; i < t.plants.length; i += 2) {
    const [x, z] = [t.plants[i] - origin[0], t.plants[i + 1] - origin[1]];
    const seed = Math.abs(Math.round(t.plants[i] * 71 + t.plants[i + 1] * 37));
    const r = 0.5 + (seed % 60) / 100;
    if (atHandHome(t.plants[i], t.plants[i + 1], r)) continue;
    addDesertPlant(parts, 'paint', x, GROUND_Y, z, r, seed);
    plants.push({ x, y: GROUND_Y, z, r, seed });
  }
  if (!plants.length) return;
  for (const m of realMeshes(parts, b.res, false).meshes) b.add(m);
  yield 'shrubs';
  desertLeaves(b, plants);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const named = [...(LAND as unknown as Tile[]).map((t) => ['freeway-land', t] as const), ...(HOMES as unknown as Tile[]).map((t) => ['home-land', t] as const), ...(PLAINS as unknown as Tile[]).map((t) => ['open-land', t] as const)];
  const ids = named.map(([name, t]) => `${name}-${t.x / TILE}-${t.z / TILE}`);
  if (registry.has(ids[0])) return ids;
  named.forEach(([, t], i) => {
    const origin = { x: t.x + TILE / 2, z: t.z + TILE / 2 };
    registry.add({
      id: ids[i],
      bounds: { minX: t.x, maxX: t.x + TILE, minZ: t.z, maxZ: t.z + TILE },
      origin,
      version: 1,
      near: ROADS_NEAR,
      estimate: { vertices: 400 + t.plants.length * 60, geometryMB: 1, canvasMB: 1 },
      build: (b) => build(b, t, [origin.x, origin.z]),
    });
  });
  return ids;
}
