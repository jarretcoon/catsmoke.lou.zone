// The inside of the Mardi Gras Hotel & Casino on the true-size map: the slot room with the front desk behind the copper front, Hurricane Alley beside it, and
// a door to the court (mardiGrasInterior.ts; where they lie: realMap/mardiGrasFacts.ts). Loaded only near it.
import { MARDI_GRAS } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ALLEY, DOOR } from '../realMap/mardiGrasFacts.ts';
import { ALLEY_LOOK, buildHurricaneAlley, buildMardiGrasCasino, buildMardiGrasDoors } from '../world/mardiGrasInterior';
import { hall, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, MARDI_GRAS, [
    buildMardiGrasDoors,
    buildMardiGrasCasino,
    (b) => hall(b, { name: 'Hurricane Alley • Mardi Gras Casino', ...ALLEY, open: ['north'], ...ALLEY_LOOK, floor: ALLEY_LOOK.floor() }),
    buildHurricaneAlley,
    kickTo(DOOR.x - 2, DOOR.z),
  ], { vertices: 90000, geometryMB: 6, canvasMB: 26 });
}
