// The inside of Aliante in North Las Vegas: the travertine hall with the front desk behind the askew doors, the casino with the Salted Lime, the ETA Lounge and the races, the food court,
// MRKT (alianteInterior.ts; where they lie: realMap/alianteFacts.ts). Loaded only near it.
import { ALIANTE_CASINO } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/alianteFacts.ts';
import { buildAlianteCasino, buildAlianteFood, buildAlianteHall, buildAlianteMrkt } from '../world/alianteInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, ALIANTE_CASINO, [buildAlianteHall, buildAlianteCasino, buildAlianteFood, buildAlianteMrkt, kickTo(DOOR.x + DOOR.out[0] * 6, DOOR.z + DOOR.out[1] * 6)], { vertices: 260000, geometryMB: 16, canvasMB: 36 });
}
