// The Metro station south of Mandalay Bay, behind its front doors (src/districts/metroStationRoom.ts): the lobby, booking and the cells, where Lou comes to
// when he has been caught (src/realMap/arrest.ts). Loaded near it, or when somebody has caught him.
import { METRO_STATION } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildMetroStation } from './metroStationRoom';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, METRO_STATION, [buildMetroStation], { vertices: 60000, geometryMB: 4, canvasMB: 4 });
}
