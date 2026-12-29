// The inside of Luke Combs' Category 10 at the Flamingo's north corner: Hurricane Hall, its ground floor (category10Interior.ts), behind the street door
// in the slanted corner wall (heroCategory10Facts.ts). Loaded only near it.
import { CATEGORY_TEN } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildCategory10 } from '../world/category10Interior';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, CATEGORY_TEN, [buildCategory10], { vertices: 90000, geometryMB: 6, canvasMB: 6 });
}
