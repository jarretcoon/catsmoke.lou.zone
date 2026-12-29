// The Gold Coast's floor: the rooms of src/world/goldCoastInterior.ts, stood up when Lou is near the door (src/metro/places/goldCoast.ts is the building round them).
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import { GOLD_COAST } from '../gameplay/insides.ts';
import { DOOR } from '../realMap/goldCoastFacts.ts';
import { buildGoldCoastBowl, buildGoldCoastCasino, buildGoldCoastHall } from '../world/goldCoastInterior.ts';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, GOLD_COAST, [buildGoldCoastHall, buildGoldCoastCasino, buildGoldCoastBowl, kickTo(DOOR.x + DOOR.out[0] * 6, DOOR.z + DOOR.out[1] * 6)], { vertices: 480000, geometryMB: 25, canvasMB: 40 });
}
