// The inside of Mandalay Bay on the true-size map: the old map's casino floor, hotel desk under the aquarium and Rhythm & Riffs, behind the podium's Strip
// front (src/gameplay/insides.ts says where). Loaded only near it.
import { MANDALAY } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildMandalayWalkIn } from '../world/mandalayInterior';
import { wayIn } from './insideKit.ts';
import { restaurantRow, rowShell } from './insideMandalayRow.ts';

function casino(b: WorldBuilder): void {
  buildMandalayWalkIn(b, { indoors: true, entrance: { side: 'east', at: 662, width: 6 }, extraEntrances: [{ side: 'west', at: 662, width: 6, inner: true }], guard: { kick: [-36, 662] }, tourists: [{ pts: [[-44, 662], [-66, 662], [-66, 690]], prop: 'camera' }, { pts: [[-76, 656], [-76, 662], [-56, 662]], prop: 'yard-drink' }] }, true);
}

function door(b: WorldBuilder): void {
  wayIn(b, { side: 'east', outer: -39.85, inner: -45.4, at: 662, width: 6, height: 4.8, wall: 0xc9a26a, ceiling: 0xf0dcb0, carpet: ['#123a3a', '#c89a3a', '#c8582a'], name: { text: 'MANDALAY BAY', bg: '#2a1a10', fg: '#f2d28a' }, low: true });
  b.light(0xffd8a0, 12, 16, -42.5, 4, 662, 0.9);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, MANDALAY, [casino, door, rowShell, restaurantRow], { vertices: 190000, geometryMB: 6, canvasMB: 60 });
}
