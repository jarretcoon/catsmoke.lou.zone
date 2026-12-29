// The inside of Ellis Island on Koval Lane: the hall behind the doors, the casino with its bar and the hall behind the big window, the Village Pub and the
// Front Yard beer hall under its glass roof (ellisInterior.ts; where they lie: realMap/ellisFacts.ts). Loaded only near it.
import { ELLIS_ISLAND } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/ellisFacts.ts';
import { buildEllisCasino, buildEllisEntry, buildEllisPub, buildEllisYard } from '../world/ellisInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, ELLIS_ISLAND, [buildEllisEntry, buildEllisCasino, buildEllisPub, buildEllisYard, kickTo(794.6, DOOR.z)], { vertices: 150000, geometryMB: 10, canvasMB: 30 });
}
