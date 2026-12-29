// Sam's Town's rooms (src/world/samsTownInterior.ts, samsTownPark.ts), stood up when Lou is near the door (src/metro/places/samsTown.ts is the hotel round them).
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import { SAMS_TOWN } from '../gameplay/insides.ts';
import { DOOR } from '../realMap/samsTownFacts.ts';
import { buildSamsTownCasino, buildSamsTownHall } from '../world/samsTownInterior.ts';
import { buildSamsTownPark } from '../world/samsTownPark.ts';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, SAMS_TOWN, [buildSamsTownHall, buildSamsTownCasino, buildSamsTownPark, kickTo(DOOR.x + DOOR.out[0] * 2.6, DOOR.z + DOOR.out[1] * 2.6)], { vertices: 620000, geometryMB: 32, canvasMB: 40 });
}
