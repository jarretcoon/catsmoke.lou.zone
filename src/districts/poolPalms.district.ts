// The palms round the city's swimming pools, in the strip of lawn outside each deck. scripts/pool-decks.mjs works out where (data/street/pools.json);
// a district for every quarter mile of city, because a palm is seen from much farther than the loungers under it (streetPools.district.ts).
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { clearing, lanes } from './laneClear.ts';
import { DATE, FAN, plant } from './plantingKit.ts';
import { PLANTING_NEAR } from './seenFrom.ts';
import POOLS from '../../data/street/pools.json';

const CELL = 400;
const SEEN_FROM = 200;

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const cells = new Map<string, number[]>();
  for (const { palms = [] } of POOLS as unknown as { palms?: [number, number][] }[]) palms.forEach(([x, z], i) => {
    const key = `pool-palms-${Math.floor(x / CELL)}-${Math.floor(z / CELL)}`;
    const plan = cells.get(key) ?? [];
    cells.set(key, plan);
    const n = Math.abs(Math.round(x * 7 + z * 13));
    // mostly tall ones, and here and there a thick date palm
    plan.push(...(i % 4 === 3 ? [DATE, x, z, 7 + (n % 5) * 0.5] : [FAN, x, z, 9.5 + (n % 9) * 0.55]));
  });
  const ids = [...cells.keys()];
  if (!ids.length || registry.has(ids[0])) return ids;
  const road = await lanes();
  registry = await clearing(registry);
  for (const [id, plan] of cells) {
    const [xs, zs] = [plan.filter((_, i) => i % 4 === 1), plan.filter((_, i) => i % 4 === 2)];
    const box = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    const origin = { x: Math.round((box.minX + box.maxX) / 2), z: Math.round((box.minZ + box.maxZ) / 2) };
    registry.add({
      id,
      bounds: { minX: box.minX - SEEN_FROM, maxX: box.maxX + SEEN_FROM, minZ: box.minZ - SEEN_FROM, maxZ: box.maxZ + SEEN_FROM },
      origin,
      version: 1,
      near: PLANTING_NEAR,
      estimate: { vertices: plan.length * 175, geometryMB: Math.ceil(plan.length * 0.008), canvasMB: 1 },
      build: (b) => plant(b, plan, origin, (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, r + 0.35)),
    });
  }
  return ids;
}
