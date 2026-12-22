// The inside of the Wynn on the true-size map: the old map's atrium and casino floor with the Parasol Up lounge, behind the short front between the wings at
// the head of the drive (src/gameplay/insides.ts says where). Loaded only near it.
import { WYNN } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mat } from '../world/props';
import { buildWynnWalkIn } from '../world/wynnInterior';
import { alcove, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, WYNN, [
    buildWynnWalkIn,
    // the old map's door to Sands Avenue: deep inside the real building
    (b) => alcove(b, { name: 'Wynn Casino • The flower room', side: 'south', at: -423, mid: 88.5, width: 6, floor: mat(0xefe4cf, 0.25), wall: 0xead8b4, ceiling: 0xf6ead0, flowers: 0xe0315a }),
    kickTo(47, -491),
  ], { vertices: 170000, geometryMB: 11, canvasMB: 40 });
}
