// The inside of Green Valley Ranch in Henderson: the hall under painted vaults behind the east door, the floor round the Drop Bar, the Italian kitchen
// (greenValleyInterior.ts; where they lie: realMap/greenValleyFacts.ts). Loaded only near it.
import { GREEN_VALLEY } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/greenValleyFacts.ts';
import { buildGreenValleyCasino, buildGreenValleyHall, buildGreenValleyTable } from '../world/greenValleyInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, GREEN_VALLEY, [buildGreenValleyHall, buildGreenValleyCasino, buildGreenValleyTable, kickTo(DOOR.x + DOOR.out[0] * 6, DOOR.z + DOOR.out[1] * 6)], { vertices: 296000, geometryMB: 17, canvasMB: 34 });
}
