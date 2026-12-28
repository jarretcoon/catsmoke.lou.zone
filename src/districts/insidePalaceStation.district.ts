/**
 * Palace Station: the casino with the Oyster Bar in the middle of it, the bingo hall, the sports book, the food hall, the high-limit lounge, the hotel's lobby and
 * the long walk from there (palaceStationInterior.ts, palaceStationRooms.ts), behind the main doors on Sahara's side and the hotel's doors in the west.
 */
import { PALACE_STATION } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildPalaceCasino, buildPalaceDoors, buildPalaceOyster } from '../world/palaceStationInterior';
import { buildPalaceBingo, buildPalaceFood, buildPalaceLobby, buildPalaceLounge, buildPalaceSports, buildPalaceWalk } from '../world/palaceStationRooms';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const parts = [buildPalaceDoors, buildPalaceOyster, buildPalaceCasino, buildPalaceBingo, buildPalaceSports, buildPalaceFood, buildPalaceLounge, buildPalaceWalk, buildPalaceLobby, kickTo(-131.2, -3147.9)];
  return insideDistrict(registry, PALACE_STATION, parts, { vertices: 252000, geometryMB: 18, canvasMB: 32 });
}
