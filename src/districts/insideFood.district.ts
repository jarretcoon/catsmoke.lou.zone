// Restaurants of the true-size map (src/gameplay/insides.ts says where): walk in, order, wait for the number, eat. Drawn in the old map's numbers, like every inside.
import { INNOUT_LINQ } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { innoutRoom, LINQ_PLAN } from '../world/innoutRoom';
import { Kit } from '../world/interiorKit';
import { inNOutFront } from '../world/linqInNOut';

function linqRestaurant(b: WorldBuilder): void {
  b.restaurants.push(innoutRoom(b, LINQ_PLAN));
}

function linqFront(b: WorldBuilder): void {
  const k = new Kit();
  inNOutFront(b, k, true);
  k.flush(b.root);
  b.collider(93, 107, -97, -87.5, 5.7, 11.4, false);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, INNOUT_LINQ, [linqRestaurant, linqFront], { vertices: 60000, geometryMB: 4, canvasMB: 10 });
}
