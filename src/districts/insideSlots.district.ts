// The inside of Slots-A-Fun on the true-size map: the old map's floor with the Big Chill bar and the $2 hot dogs, at the Boulevard end of the long low
// building (src/gameplay/insides.ts says where). Loaded only near it.
import { SLOTS_A_FUN } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildSlotsFloor } from '../world/northStrip';
import { mat } from '../world/props';
import { doorway, hall, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, SLOTS_A_FUN, [
    buildSlotsFloor,
    // under the building's own sign: the end wall is slanted, so the way in is a red porch that comes out square to the doors
    (b) => hall(b, { name: 'Slots-A-Fun Casino • The door', x0: -24.6, x1: -16, z0: -708, z1: -701, h: 3.8, open: ['west', 'east'], floor: mat(0x5a0c10, 0.7), wall: 0xb3161e, ceiling: 0x2a0a0c }),
    (b) => doorway(b, { side: 'east', at: -16, mid: -704.5, width: 6.2, h: 3.5 }),
    kickTo(-15.1, -705.1),
  ], { vertices: 60000, geometryMB: 5, canvasMB: 20 });
}
