// The inside of Santa Fe Station in the northwest: the hall with the front desk behind the north doors, the floor with its long walk, the 4949 Lounge and the race book, the food hall, the
// lanes (santaFeStationInterior.ts; where they lie: realMap/santaFeStationFacts.ts). Loaded only near it.
import { SANTA_FE_STATION } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/santaFeStationFacts.ts';
import { buildSantaFeCasino, buildSantaFeFood, buildSantaFeLanes, buildSantaFeLobby } from '../world/santaFeStationInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, SANTA_FE_STATION, [buildSantaFeLobby, buildSantaFeCasino, buildSantaFeFood, buildSantaFeLanes, kickTo(DOOR.x, DOOR.z - 6)], { vertices: 260000, geometryMB: 16, canvasMB: 36 });
}
