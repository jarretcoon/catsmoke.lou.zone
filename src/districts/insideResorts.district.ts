// The inside of Resorts World on the true-size map: the old map's lobby, casino, RedTail, Zouk's door and Famous Foods Street Eats, behind the base's
// front on the Boulevard side (src/gameplay/insides.ts says where). Loaded only near it.
import { RESORTS_WORLD } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mat } from '../world/props';
import { buildResortsWorldWalkIn } from '../world/resortsWorldInterior';
import { doorway, hall, kickTo, raisedRoof } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, RESORTS_WORLD, [
    buildResortsWorldWalkIn,
    (b) => doorway(b, { side: 'east', at: -29.7, mid: -597, width: 6.4, h: 4.8, trim: 0xb87333, sign: { text: 'RESORTS WORLD', w: 7, bg: '#2a0a0c', fg: '#ffd8c0' } }),
    // the slanted front stands 20 metres further out at the north doors
    (b) => hall(b, { name: 'Resorts World Lobby • The District', x0: -30, x1: -6, z0: -663, z1: -655, h: 5.6, open: ['west', 'east'], floor: mat(0x3a2a26, 0.2), wall: 0x5a2420, ceiling: 0x1a0e0c, columns: 6, lamp: 0xffc8b0 }),
    (b) => doorway(b, { side: 'east', at: -6, mid: -659, width: 7.2, h: 5, trim: 0xb87333, sign: { text: 'FAMOUS FOODS', sub: 'STREET EATS', w: 6, bg: '#2a0a0c', fg: '#ffcf5a' } }),
    (b) => raisedRoof(b, -66.2, -29.8, -668.2, -587.8, 21.9, 22.9, 0xa9a298, 0xbdb7ac),
    kickTo(-22, -597),
  ], { vertices: 130000, geometryMB: 9, canvasMB: 40 });
}
