// The Paradise Pet Hospital behind its glass doors (petHospitalRoom.ts): the waiting room, two exam rooms, and the big room at the back where Lou comes to when he has been
// hurt too badly (realMap/vet.ts). Loaded near it, or when he is on his way there.
import { PET_HOSPITAL } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildPetHospital } from './petHospitalRoom';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, PET_HOSPITAL, [buildPetHospital], { vertices: 90000, geometryMB: 6, canvasMB: 9 });
}
