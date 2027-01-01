// The inside of Sunset Station in Henderson: the street of the small town behind the north doors, the floor with the Gaudi Bar and the wall of screens, the food hall
// (sunsetStationInterior.ts; where they lie: realMap/sunsetStationFacts.ts). Loaded only near it.
import { SUNSET_STATION } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/sunsetStationFacts.ts';
import { buildSunsetCasino, buildSunsetFood, buildSunsetPlaza } from '../world/sunsetStationInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, SUNSET_STATION, [buildSunsetPlaza, buildSunsetCasino, buildSunsetFood, kickTo(DOOR.x, DOOR.z - 6)], { vertices: 260000, geometryMB: 16, canvasMB: 34 });
}
