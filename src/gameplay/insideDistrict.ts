// Registers one inside (insides.ts) as a district: built from the old map's functions, near its door only.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry, ResidentCost } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import type { InsideRow } from './insides.ts';
import { placeOld } from './placed.ts';

/** An inside is loaded this near (metres; a car at 45 mph needs five seconds for it), and kept to a little farther. */
const NEAR = { loadM: 110, keepM: 160 };
/** One small shop among many: only its own door counts, and he is on foot (a sprint takes four seconds for it). */
export const SMALL_SHOP = { loadM: 26, keepM: 42 };

/** `parts`: the old build functions in the old map's order; each is one step of the build. */
export function insideDistrict(registry: DistrictRegistry<DistrictBuilder>, row: InsideRow, parts: ReadonlyArray<(old: WorldBuilder) => void>, estimate: ResidentCost, near = NEAR): string[] {
  if (registry.has(row.id)) return [row.id];
  const { minX, maxX, minZ, maxZ } = row.bounds;
  registry.add({
    id: row.id,
    bounds: row.bounds,
    origin: { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 },
    near,
    estimate,
    build: (b) => placeOld(b, { name: row.id, turn: row.turn, parts }),
  });
  return [row.id];
}
