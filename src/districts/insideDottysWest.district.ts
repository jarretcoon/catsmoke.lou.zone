// The inside of the Dotty's at 2839 West Sahara Avenue on the true-size map: the room both of them share (dottysInterior.ts; where it lies: realMap/dottysFacts.ts).
// Loaded only near it.
import { DOTTYS_WEST } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { SAHARA } from '../realMap/dottysFacts.ts';
import { buildDottys, buildDottysDoor } from '../world/dottysInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, DOTTYS_WEST, [
    (b) => buildDottysDoor(b, SAHARA),
    (b) => buildDottys(b, SAHARA, 'west'),
    kickTo(SAHARA.door.x + 1.8, SAHARA.door.z),
  ], { vertices: 50000, geometryMB: 4, canvasMB: 14 });
}
