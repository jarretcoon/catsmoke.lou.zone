// Restaurants of the old map that stand in the true-size map's buildings (src/gameplay/insides.ts says where): walk in, order, wait for the number, eat.
import { INNOUT_LINQ } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildInNOut } from '../world/food';
import { Kit } from '../world/interiorKit';
import { inNOutFront } from '../world/linqInNOut';

function linqRestaurant(b: WorldBuilder): void {
  b.restaurants.push(buildInNOut(b, 100, -92, Math.PI, { name: 'In-N-Out (LINQ Promenade)', standalone: false, w: 14, d: 9, patio: false, inLine: true }));
}

function linqFront(b: WorldBuilder): void {
  const k = new Kit();
  inNOutFront(b, k);
  k.flush(b.root);
  b.collider(93, 107, -97, -87.5, 5.7, 11.4, false);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, INNOUT_LINQ, [linqRestaurant, linqFront], { vertices: 60000, geometryMB: 4, canvasMB: 10 });
}
