// The planting in front of the resorts along the true-size Strip: palms, pines, cypress, street trees, hedges and flower planters, one district
// per resort so that each loads with its own front. Where everything stands: plantingPlan.ts. Lab entry: `?district=planting`.
// The palm row along the Boulevard is the Strip builder's own and is left as it is.
import { hidesSign } from './neonTrailPlan.ts';
import { PLANTING_NEAR } from './seenFrom.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { PINE, plant } from './plantingKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { PLANTING } from './plantingPlan.ts';

/** The kinds up to this one are trees and palms, `size` their height (plantingKit.ts). */
const TALLEST = PINE;
/** How far past a front's own planting it is loaded. */
const SEEN_FROM = 250;

/** The hero loader's entry (src/streaming/heroLoader.ts): registers one district for each resort's planting. */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const road = await lanes();
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  const fronts = PLANTING.map(([name, plan]) => {
    const xs = plan.filter((_, i) => i % 4 === 1);
    const zs = plan.filter((_, i) => i % 4 === 2);
    const box = { minX: Math.min(...xs) - 4, maxX: Math.max(...xs) + 4, minZ: Math.min(...zs) - 4, maxZ: Math.max(...zs) + 4 };
    return { id: `planting-${name}`, plan, box };
  });
  const ids = fronts.map((f) => f.id);
  if (registry.has(ids[0])) return ids;
  for (const f of fronts) await ensureTerrain(f.box);
  for (const { id, plan, box } of fronts) {
    const origin = { x: Math.round((box.minX + box.maxX) / 2), z: Math.round((box.minZ + box.maxZ) / 2) };
    const count = plan.length / 4;
    registry.add({
      id,
      bounds: { minX: box.minX - SEEN_FROM, maxX: box.maxX + SEEN_FROM, minZ: box.minZ - SEEN_FROM, maxZ: box.maxZ + SEEN_FROM },
      origin,
      version: 1,
      near: PLANTING_NEAR,
      estimate: { vertices: count * 700, geometryMB: Math.ceil(count * 0.03), canvasMB: 1 },
      // nor on the pavement, a car park's aisles included
      // (and none that would grow up through a road overhead)
      build: (b) => plant(b, plan.filter((_, i) => { const k = i - (i % 4); return plan[k] > TALLEST || !road.underDeck(plan[k + 1], plan[k + 2], plan[k + 3]); }), origin, (x, z, r) => hidesSign(x, z) || road.blocks(x, z, r) || road.paved(x, z, r + 0.35), id === 'planting-wynn'),
    });
  }
  return ids;
}
