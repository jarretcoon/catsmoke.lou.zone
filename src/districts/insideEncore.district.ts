// The inside of the Encore on the true-size map: the old map's casino and the Esplanade with its shops, behind the narrow front at the head of the drive
// between the Encore and the Wynn (src/gameplay/insides.ts says where). Loaded only near it.
import { ENCORE } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildEncoreWalkIn } from '../world/encoreInterior';
import { mat } from '../world/props';
import { alcove, doorway, hall, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, ENCORE, [
    buildEncoreWalkIn,
    // the way in, with the old map's iron arch in the middle of it
    (b) => hall(b, { name: 'Encore Lobby', x0: 17.6, x1: 25.4, z0: -514.2, z1: -505.8, h: 9, open: ['west', 'east'], floor: mat(0xe8dcc4, 0.3), wall: 0xefe3cf, ceiling: 0xf6ead0 }),
    (b) => doorway(b, { side: 'west', at: 17.6, mid: -510, width: 7.6, h: 5.6, trim: 0x2a1a14, sign: { text: 'ENCORE', w: 5.4, bg: '#4a0a12', fg: '#f2dcae' } }),
    (b) => alcove(b, { name: 'Encore Casino • The butterfly room', side: 'north', at: -546, mid: 40, width: 6, floor: mat(0xefe4cf, 0.25), wall: 0x9c1a26, ceiling: 0xf6ead0, flowers: 0xf4ead8 }),
    (b) => alcove(b, { name: 'Encore Esplanade • The rose room', side: 'south', at: -500, mid: 53.15, width: 4.6, floor: mat(0xefe4cf, 0.25), wall: 0xe8dcc8, ceiling: 0xf6ead0, flowers: 0xe0315a }),
    kickTo(12, -510),
  ], { vertices: 130000, geometryMB: 9, canvasMB: 40 });
}
