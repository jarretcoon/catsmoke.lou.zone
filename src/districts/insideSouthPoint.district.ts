// The inside of South Point, six miles south of the Welcome sign: the hall behind the doors, the long floor under its vault, the race and sports book
// (southPointInterior.ts; where they lie: realMap/southPointFacts.ts). Loaded only near it.
import { SOUTH_POINT } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/southPointFacts.ts';
import { buildSouthPointBook, buildSouthPointCasino, buildSouthPointLobby } from '../world/southPointInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, SOUTH_POINT, [buildSouthPointLobby, buildSouthPointCasino, buildSouthPointBook, kickTo(-158.6, DOOR.z)], { vertices: 260000, geometryMB: 16, canvasMB: 34 });
}
