// The inside of the Horseshoe on the true-size map: the old map's casino floor behind the doors under the porte-cochere
// (src/gameplay/insides.ts says where). Loaded only near it.
import { HORSESHOE } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildHorseshoeCasino } from '../world/eastSide';
import { wayIn } from './insideKit.ts';

function casino(b: WorldBuilder): void {
  buildHorseshoeCasino(b, { indoors: true, bare: ['north', 'south', 'west', 'east'] });
}

function door(b: WorldBuilder): void {
  wayIn(b, { side: 'west', outer: 48.45, inner: 53.4, at: 37, width: 7.8, mouth: 8, height: 4.7, wall: 0x5a2a22, ceiling: 0xe8d0a0, carpet: ['#1a0a0c', '#d9a63a', '#8a0a14'], name: { text: 'HORSESHOE', sub: 'CASINO • WORLD SERIES OF POKER', bg: '#1a0a0c', fg: '#ffd24d' } });
  b.light(0xffc078, 12, 16, 51, 4, 37, 0.9);
  for (const g of b.crowd.guards) g.kick = [44, 37];
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, HORSESHOE, [casino, door], { vertices: 350000, geometryMB: 16, canvasMB: 60 });
}
