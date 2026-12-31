// The inside of M Resort, where Las Vegas Boulevard meets St. Rose Parkway: the lobby under its red ceiling, the floor with the M Bar and the sportsbook, the tavern
// (mResortInterior.ts; where they lie: realMap/mResortFacts.ts). Loaded only near it.
import { M_RESORT } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/mResortFacts.ts';
import { buildMResortCasino, buildMResortLobby, buildMResortTavern } from '../world/mResortInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, M_RESORT, [buildMResortLobby, buildMResortCasino, buildMResortTavern, kickTo(DOOR.x, DOOR.z + 6)], { vertices: 260000, geometryMB: 16, canvasMB: 34 });
}
