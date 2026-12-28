// The inside of the Double Down Saloon on the true-size map: the bar, the band's corner, two pool tables, every wall painted (doubleDownInterior.ts; where
// it lies: realMap/doubleDownFacts.ts). Loaded only near it.
import { DOUBLE_DOWN } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/doubleDownFacts.ts';
import { buildDoubleDown, buildDoubleDownDoor } from '../world/doubleDownInterior';
import { kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, DOUBLE_DOWN, [buildDoubleDownDoor, buildDoubleDown, kickTo(DOOR.x + 1.8, DOOR.z)], { vertices: 60000, geometryMB: 4, canvasMB: 26 });
}
