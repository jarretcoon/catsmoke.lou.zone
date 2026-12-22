// The shops of the old map that stand in the true-size map's shop fronts (src/gameplay/insides.ts says where). Each is a district of its own, loaded only near it.
import { ABC_MIRACLE_MILE } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildAbcStore } from '../world/abcStore';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, ABC_MIRACLE_MILE, [(b) => void buildAbcStore(b, 30.5, 158, -Math.PI / 2, { label: 'ABC Stores #103 (Miracle Mile)', w: 26, d: 18 })], { vertices: 60000, geometryMB: 4, canvasMB: 6 });
}
