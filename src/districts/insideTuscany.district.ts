// The inside of the Tuscany on Flamingo Road: the hall behind the casino's doors, the casino, the steakhouse, Pub 365, Marilyn's Café, the Piazza Lounge, and
// the hotel's lobby with the walk between them (tuscanyInterior.ts; where they lie: realMap/tuscanyFacts.ts). Loaded only near it.
import { TUSCANY } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/tuscanyFacts.ts';
import { buildTuscanyCafe, buildTuscanyCasino, buildTuscanyEntry, buildTuscanyGardens, buildTuscanyLobby, buildTuscanyPiazza, buildTuscanyPub } from '../world/tuscanyInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, TUSCANY, [buildTuscanyEntry, buildTuscanyCasino, buildTuscanyGardens, buildTuscanyPub, buildTuscanyCafe, buildTuscanyPiazza, buildTuscanyLobby, kickTo(DOOR.x, 169)], { vertices: 220000, geometryMB: 14, canvasMB: 38 });
}
