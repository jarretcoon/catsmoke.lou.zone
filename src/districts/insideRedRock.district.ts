// The inside of Red Rock, nine miles west of the Strip: the passage of red stone behind the north door, the floor round the Lucky Bar, the sports book
// (redRockInterior.ts; where they lie: realMap/redRockFacts.ts). Loaded only near it.
import { RED_ROCK } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/redRockFacts.ts';
import { buildRedRockBook, buildRedRockCasino, buildRedRockPassage } from '../world/redRockInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, RED_ROCK, [buildRedRockPassage, buildRedRockCasino, buildRedRockBook, kickTo(DOOR.x, DOOR.z - 6)], { vertices: 260000, geometryMB: 16, canvasMB: 34 });
}
