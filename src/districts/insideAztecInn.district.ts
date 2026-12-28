// The inside of the Aztec Inn Casino on the true-size map: the gaming room with the bar, and the cafe beside it (aztecInnInterior.ts; where they lie:
// realMap/aztecInnFacts.ts). Loaded only near it.
import { AZTEC_INN } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { BETWEEN, CAFE, CAFE_DOOR, DOOR } from '../realMap/aztecInnFacts.ts';
import { AZTEC_CAFE_LOOK, buildAztecCafe, buildAztecCasino, buildAztecDoors } from '../world/aztecInnInterior';
import { hall, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, AZTEC_INN, [
    buildAztecDoors,
    buildAztecCasino,
    (b) => hall(b, { name: 'Aztec Inn Cafe • Aztec Inn Casino', ...CAFE, open: [], gap: [{ side: 'north', at: BETWEEN.x, width: BETWEEN.width, h: BETWEEN.h }, { side: 'east', at: CAFE_DOOR.z, width: CAFE_DOOR.half * 2, h: CAFE_DOOR.h }], ...AZTEC_CAFE_LOOK, floor: AZTEC_CAFE_LOOK.floor() }),
    buildAztecCafe,
    kickTo(DOOR.x + 1.6, DOOR.z),
  ], { vertices: 70000, geometryMB: 5, canvasMB: 24 });
}
