// The Shops at Crystals in CityCenter, behind its doors on the Boulevard and on CityCenter Place (src/districts/crystalsMall.ts). Loaded only near it.
import { CRYSTALS } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import { CRYSTALS_AT } from '../realMap/crystalsHallFacts.ts';
import { crystalsWalls } from '../realMap/crystalsWalls.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildCrystals } from './crystalsMall';

const [AX, AZ] = CRYSTALS_AT;

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, CRYSTALS, [buildCrystals], { vertices: 250000, geometryMB: 14, canvasMB: 14 }, undefined, (b) => {
    // hardly a wall of it runs along an axis: they stand where they are drawn
    b.raised.push({ floors: [], walls: crystalsWalls().flatMap(([ax, az, bx, bz, ...rest]) => [ax + AX, az + AZ, bx + AX, bz + AZ, ...rest]) });
  });
}
