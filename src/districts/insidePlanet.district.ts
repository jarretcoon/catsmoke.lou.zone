// The inside of Planet Hollywood on the true-size map: the old map's casino floor behind a door in the Miracle Mile Shops' Strip front
// (src/gameplay/insides.ts says where). Loaded only near it.
import { PLANET } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildPlanetHollywoodWalkIn } from '../world/planetHollywoodInterior';
import { wayIn } from './insideKit.ts';

function door(b: WorldBuilder): void {
  wayIn(b, { side: 'west', outer: 15.2, inner: 20.9, at: 141.95, width: 3.5, height: 4, wall: 0x24242c, ceiling: 0x5a2a6a, carpet: ['#1a1022', '#d4af37', '#8a2a7a'], name: { text: 'PLANET HOLLYWOOD', sub: 'CASINO', bg: '#0e0818', fg: '#ffffff' } });
  b.light(0xffd0f0, 12, 14, 18, 3.4, 141.95, 0.9);
  for (const g of b.crowd.guards) g.kick = [11, 141.95];
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, PLANET, [buildPlanetHollywoodWalkIn, door], { vertices: 350000, geometryMB: 16, canvasMB: 60 });
}
