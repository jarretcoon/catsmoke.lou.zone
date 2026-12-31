// The inside of Durango, eight miles southwest of the Strip: the hall behind the east door, the floor with the Oasis and the sports bar, the food hall
// (durangoInterior.ts; where they lie: realMap/durangoFacts.ts). Loaded only near it.
import { DURANGO } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/durangoFacts.ts';
import { buildDurangoCasino, buildDurangoFood, buildDurangoHall } from '../world/durangoInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, DURANGO, [buildDurangoHall, buildDurangoCasino, buildDurangoFood, kickTo(DOOR.x + 6, DOOR.z)], { vertices: 260000, geometryMB: 16, canvasMB: 34 });
}
