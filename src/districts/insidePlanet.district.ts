// The inside of Planet Hollywood on the true-size map: the old map's casino floor behind a door in the Miracle Mile Shops' Strip front
// (src/gameplay/insides.ts says where). Loaded only near it.
import { PLANET } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildPlanetHollywoodWalkIn } from '../world/planetHollywoodInterior';
import { mat } from '../world/props';
import { canopy, wayIn } from './insideKit.ts';

function casino(b: WorldBuilder): void {
  buildPlanetHollywoodWalkIn(b, { indoors: true });
}

function door(b: WorldBuilder): void {
  wayIn(b, { side: 'west', outer: 15.2, inner: 20.9, at: 141.95, width: 3.5, height: 4, wall: 0x24242c, ceiling: 0x5a2a6a, carpet: ['#1a1022', '#d4af37', '#8a2a7a'], name: { text: 'PLANET HOLLYWOOD', sub: 'CASINO', bg: '#0e0818', fg: '#ffffff' } });
  canopy(b, { side: 'west', outer: 15.1, at: 141.95, reach: 9.5, width: 4.6, bottom: 4.15, name: 'PLANET HOLLYWOOD', sub: 'CASINO ENTRANCE', bg: '#0e0818', fg: '#ffffff', body: 0x2a1240, trim: 0xb9a7ff });
  // the mall's front runs slantwise past this door: cheeks and a header join the frame to it
  const cheek = mat(0x24242c, 0.8);
  for (const [x0, z] of [[14.5, 140.08], [13.95, 143.82]] as const) b.box((x0 + 15.5) / 2, 0, z, 15.5 - x0, 5.1, 0.26, cheek, true);
  b.box(15.2, 3.95, 141.95, 0.3, 1.15, 3.9, cheek, true);
  b.light(0xffd0f0, 12, 14, 18, 3.4, 141.95, 0.9);
  for (const g of b.crowd.guards) g.kick = [11, 141.95];
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, PLANET, [casino, door], { vertices: 90000, geometryMB: 5, canvasMB: 60 });
}
