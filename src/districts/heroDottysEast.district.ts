// The Dotty's at 4801 South Eastern Avenue (`?district=heroDottysEast`): the shared house of dottysKit.ts with the numbers of heroDottysEastPlan.ts. The door opens on
// insideDottysEast.district.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { tavernPieces } from './dottysKit.ts';
import { PLAN, SITE } from './heroDottysEastPlan.ts';
import { clearing } from './laneClear.ts';
import { raiseDistrict } from './rowKit.ts';

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-dottys-east',
    zone: PLAN.name,
    origin: PLAN.origin,
    site: SITE,
    seenFrom: 240,
    paving: null,
    estimate: { vertices: 6000, geometryMB: 0.6, canvasMB: 14 },
    pieces: tavernPieces(PLAN),
  });
}
