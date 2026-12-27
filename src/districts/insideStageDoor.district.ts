// The inside of the Stage Door Casino on the true-size map: the bar with the machines round it, and the liquor store behind (stageDoorInterior.ts; where they
// lie: realMap/stageDoorFacts.ts). Loaded only near it.
import { STAGE_DOOR } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { BETWEEN, DOOR, LIQUOR, LIQUOR_DOOR } from '../realMap/stageDoorFacts.ts';
import { STAGE_LIQUOR_LOOK, buildStageCasino, buildStageDoors, buildStageLiquor } from '../world/stageDoorInterior';
import { hall, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, STAGE_DOOR, [
    buildStageDoors,
    buildStageCasino,
    (b) => hall(b, { name: 'Stage Door Liquor • Stage Door Casino', ...LIQUOR, open: [], gap: [{ side: 'south', at: BETWEEN.x, width: BETWEEN.width, h: BETWEEN.h }, { side: 'west', at: LIQUOR_DOOR.z, width: LIQUOR_DOOR.half * 2, h: LIQUOR_DOOR.h }], ...STAGE_LIQUOR_LOOK, floor: STAGE_LIQUOR_LOOK.floor() }),
    buildStageLiquor,
    kickTo(DOOR.x, DOOR.z + 1.8),
  ], { vertices: 70000, geometryMB: 5, canvasMB: 24 });
}
