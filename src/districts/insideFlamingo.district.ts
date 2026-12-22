// The inside of the Flamingo on the true-size map: the old map's pink casino, behind the low Strip front south of the neon plume
// (src/gameplay/insides.ts says where). Loaded only near it.
import { FLAMINGO } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildFlamingoCasino } from '../world/eastSide';
import { mat } from '../world/props';
import { alcove, doorway, hall, kickTo, raisedRoof } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, FLAMINGO, [
    buildFlamingoCasino,
    // the real front bows out six metres before the north doors
    (b) => hall(b, { name: 'Flamingo Casino • North doors', x0: 18.6, x1: 25.4, z0: -88, z1: -80, h: 5.4, open: ['west', 'east'], floor: mat(0xd9a0c0, 0.3), wall: 0x5a2048, ceiling: 0xf6d0e4, lamp: 0xff9ad0 }),
    (b) => doorway(b, { side: 'west', at: 18.6, mid: -84, width: 7, h: 4.6, trim: 0xff5fb0, sign: { text: 'FLAMINGO', w: 5.6, bg: '#3a1030', fg: '#ff8ad0' } }),
    (b) => alcove(b, { name: 'Flamingo Casino • The mirror room', side: 'north', at: -94, mid: 50, width: 6, floor: mat(0xd9a0c0, 0.3), wall: 0x5a2048, ceiling: 0xf6d0e4, flowers: 0xff5fb0 }),
    // the floor's ceiling is a metre over the low roof of the front
    (b) => raisedRoof(b, 25.2, 66.8, -94.8, -37.2, 11.9, 13, 0xe9dcd0, 0xb9ab98),
    kickTo(18, -47),
  ], { vertices: 120000, geometryMB: 9, canvasMB: 40 });
}
