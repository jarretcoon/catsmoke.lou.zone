// The inside of the Suncoast in Summerlin: the hall with the front desk behind the south doors, the floor with its vault and two bars, the food hall
// (suncoastInterior.ts; where they lie: realMap/suncoastFacts.ts). Loaded only near it.
import { SUNCOAST } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/suncoastFacts.ts';
import { buildSuncoastCasino, buildSuncoastFood, buildSuncoastLobby } from '../world/suncoastInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, SUNCOAST, [buildSuncoastLobby, buildSuncoastCasino, buildSuncoastFood, kickTo(DOOR.x, DOOR.z + 6)], { vertices: 260000, geometryMB: 16, canvasMB: 34 });
}
