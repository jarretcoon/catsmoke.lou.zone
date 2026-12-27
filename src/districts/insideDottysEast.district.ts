// The inside of the Dotty's at 4801 South Eastern Avenue on the true-size map: the room both of them share (dottysInterior.ts; where it lies: realMap/dottysFacts.ts).
// Loaded only near it.
import { DOTTYS_EAST } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { EASTERN } from '../realMap/dottysFacts.ts';
import { buildDottys, buildDottysDoor } from '../world/dottysInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, DOTTYS_EAST, [
    (b) => buildDottysDoor(b, EASTERN),
    (b) => buildDottys(b, EASTERN, 'east'),
    kickTo(EASTERN.door.x + 1.8, EASTERN.door.z),
  ], { vertices: 50000, geometryMB: 4, canvasMB: 14 });
}
