// The inside of AREA15 on the true-size map: the Spine behind the white portal, Maybe Mart off it, and what is behind the fourth freezer
// (area15Interior.ts; where they lie: realMap/area15Facts.ts). Loaded only near it.
import { AREA_FIFTEEN } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildArea15Doors, buildArea15Mart, buildArea15Shells, buildArea15Spine } from '../world/area15Interior';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, AREA_FIFTEEN, [buildArea15Doors, buildArea15Shells, buildArea15Spine, buildArea15Mart], { vertices: 130000, geometryMB: 8, canvasMB: 20 });
}
