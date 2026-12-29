// Boulder Station's rooms (src/world/boulderStationInterior.ts, boulderStationRailhead.ts), stood up when Lou is near a door (src/metro/places/boulderStation.ts is the station round them).
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import { BOULDER_STATION } from '../gameplay/insides.ts';
import { DOOR } from '../realMap/boulderStationFacts.ts';
import { buildBoulderCasino, buildBoulderHall } from '../world/boulderStationInterior.ts';
import { buildBoulderRailhead } from '../world/boulderStationRailhead.ts';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, BOULDER_STATION, [buildBoulderHall, buildBoulderCasino, buildBoulderRailhead, kickTo(DOOR.x + DOOR.out[0] * 2.6, DOOR.z + DOOR.out[1] * 2.6)], { vertices: 620000, geometryMB: 32, canvasMB: 40 });
}
