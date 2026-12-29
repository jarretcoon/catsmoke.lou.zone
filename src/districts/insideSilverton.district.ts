// The Silverton's rooms (src/world/silvertonInterior.ts), stood up when Lou is near the door (src/metro/places/silverton.ts is the lodge round them).
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import { SILVERTON } from '../gameplay/insides.ts';
import { DOOR } from '../realMap/silvertonFacts.ts';
import { buildSilvertonCasino, buildSilvertonGrove, buildSilvertonHall } from '../world/silvertonInterior.ts';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, SILVERTON, [buildSilvertonHall, buildSilvertonCasino, buildSilvertonGrove, kickTo(DOOR.x + DOOR.out[0] * 2.6, DOOR.z + DOOR.out[1] * 2.6)], { vertices: 480000, geometryMB: 25, canvasMB: 40 });
}
