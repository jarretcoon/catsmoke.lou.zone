// The rooms of the house in Paradise Palms (src/world/louHouseRooms.ts); the house round them is a landmark of the valley (src/metro/places/louHouse.ts).
import { LOU_HOUSE } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildLouHouse } from '../world/louHouseRooms';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, LOU_HOUSE, [buildLouHouse], { vertices: 40000, geometryMB: 3, canvasMB: 4 }, { loadM: 70, keepM: 110, maxSpeed: 15 * 0.44704 });
}
