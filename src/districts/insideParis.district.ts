// The inside of Paris Las Vegas on the true-size map: the old map's casino under the painted sky, behind the front by the tower's Strip leg
// (src/gameplay/insides.ts says where). Loaded only near it.
import { PARIS } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildParisCasino } from '../world/eastSide';
import { wayIn } from './insideKit.ts';

function casino(b: WorldBuilder): void {
  // its west door is open here; the old south door led to the drive, a wall now
  buildParisCasino(b, { indoors: true, entranceBlocked: undefined, extraEntrances: [], bare: ['north', 'south', 'west', 'east'] });
}

function door(b: WorldBuilder): void {
  wayIn(b, { side: 'west', outer: 30.55, inner: 35.4, at: 92, width: 6.6, mouth: 7, height: 4.7, wall: 0xd9cdb6, ceiling: 0xf4ecd8, carpet: ['#4a1220', '#e8b850', '#1a2a5a'], name: { text: 'PARIS', sub: 'CASINO', bg: '#1c112b', fg: '#ffdf8e' } });
  b.light(0xffe6b0, 12, 16, 33, 4, 92, 0.9);
  for (const g of b.crowd.guards) g.kick = [26, 92];
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, PARIS, [casino, door], { vertices: 350000, geometryMB: 16, canvasMB: 60 });
}
