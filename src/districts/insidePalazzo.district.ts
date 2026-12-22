// The inside of the Palazzo on the true-size map: the old map's waterfall atrium under its glass dome, with the escalators, and the casino with LAVO,
// behind the middle of the bowed front at the head of its drive (src/gameplay/insides.ts says where). Loaded only near it.
import { PALAZZO } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mat } from '../world/props';
import { buildPalazzoWalkIn } from '../world/palazzoInterior';
import { alcove, doorway, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, PALAZZO, [
    buildPalazzoWalkIn,
    (b) => doorway(b, { side: 'west', at: 19.1, mid: -337.7, width: 4.6, h: 4.3, sign: { text: 'THE PALAZZO', w: 5.6, bg: '#efe2c4', fg: '#6a4a18' } }),
    (b) => alcove(b, { name: 'Palazzo Casino • The mirror room', side: 'east', at: 47, mid: -337.7, width: 6, floor: mat(0xe6d5b4, 0.25), wall: 0xf0e4c8, ceiling: 0xf6ead0, flowers: 0xf2c23a }),
    kickTo(13, -337.7),
  ], { vertices: 150000, geometryMB: 10, canvasMB: 40 });
}
