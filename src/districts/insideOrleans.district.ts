// The inside of The Orleans on Tropicana: the hall with the desk behind the high portico, the floor with its street of houses, Big Al's oysters
// (orleansInterior.ts; where they lie: realMap/orleansFacts.ts). Loaded only near it.
import { ORLEANS } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/orleansFacts.ts';
import { buildOrleansCasino, buildOrleansHall, buildOrleansOyster } from '../world/orleansInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, ORLEANS, [buildOrleansHall, buildOrleansCasino, buildOrleansOyster, kickTo(DOOR.x + DOOR.out[0] * 6, DOOR.z + DOOR.out[1] * 6)], { vertices: 420000, geometryMB: 22, canvasMB: 38 });
}
