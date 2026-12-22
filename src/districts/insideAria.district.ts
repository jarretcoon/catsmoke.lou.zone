// The inside of Aria on the true-size map: the old map's lobby, casino and poker room behind the front door on the curved drop-off
// (src/gameplay/insides.ts says where). Loaded only near it.
import { ARIA_CASINO } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildAriaWalkIn } from '../world/ariaInterior';
import { mat } from '../world/props';
import { wayIn } from './insideKit.ts';

function casino(b: WorldBuilder): void {
  buildAriaWalkIn(b, { indoors: true });
}

function door(b: WorldBuilder): void {
  wayIn(b, { side: 'east', outer: -55.85, inner: -61.4, at: 280, width: 7, mouth: 8, height: 4.7, wall: 0x3a2618, ceiling: 0xe8d8bc, trim: 0xb08a5a, carpet: ['#2a1a12', '#8a5a2a', '#c8a050'], name: { text: 'ARIA', sub: 'RESORT & CASINO', bg: '#101216', fg: '#f4f4f6' }, low: true });
  b.floor(-54, 280, 4.2, 3.4, mat(0x7a1420, 0.95), 0.034); // the carpet goes on outside, to where the post stood
  b.light(0xffd8a8, 12, 16, -58.5, 4, 280, 0.9);
  for (const g of b.crowd.guards) g.kick = [-52, 280]; // he walks Lou out to the drop-off
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, ARIA_CASINO, [casino, door], { vertices: 110000, geometryMB: 6, canvasMB: 60 });
}
