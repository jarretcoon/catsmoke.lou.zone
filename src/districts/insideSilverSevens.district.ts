// The inside of Silver Sevens on Paradise Road: the short ways behind its two slanted doors, the casino with the sports bar, the book and the front desk, and
// the Sterling Spoon Café (silverSevensInterior.ts; where they lie: realMap/silverSevensFacts.ts). Loaded only near it.
import { SILVER_SEVENS } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildSevensCafe, buildSevensCasino, buildSevensDoors } from '../world/silverSevensInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, SILVER_SEVENS, [buildSevensDoors, buildSevensCasino, buildSevensCafe, kickTo(1792.5, 79.2)], { vertices: 130000, geometryMB: 9, canvasMB: 24 });
}
