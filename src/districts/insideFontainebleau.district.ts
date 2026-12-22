// The inside of the Fontainebleau on the true-size map: the old map's lobby, casino and LIV's door, behind the middle of the slanted Strip front, with a
// glass way in under the long porch and a second one to LIV (src/gameplay/insides.ts says where). Loaded only near it.
import { FONTAINEBLEAU } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildFontainebleauWalkIn } from '../world/fontainebleauInterior';
import { mat } from '../world/props';
import { doorway, hall, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, FONTAINEBLEAU, [
    buildFontainebleauWalkIn,
    (b) => hall(b, { name: 'Fontainebleau Lobby • The way in', x0: 12.8, x1: 30, z0: -769, z1: -761, h: 6, open: ['west', 'east'], floor: mat(0xf0ede6, 0.15), wall: 0xf2f1ee, ceiling: 0xf4f2ee, columns: 5 }),
    (b) => doorway(b, { side: 'west', at: 12.8, mid: -765, width: 7.2, h: 5.4, trim: 0xc9a24a }),
    (b) => hall(b, { name: 'LIV Lobby (Fontainebleau)', x0: 24, x1: 30, z0: -788.4, z1: -782.6, h: 5, open: ['west', 'east'], floor: mat(0x14101c, 0.2), wall: 0x1a1024, ceiling: 0x0a0610, lamp: 0xc060ff }),
    (b) => doorway(b, { side: 'west', at: 24, mid: -785.5, width: 5, h: 4.4, trim: 0x3a2a5a, sign: { text: 'LIV', w: 4, bg: '#0a0610', fg: '#e8c8ff' } }),
    kickTo(6, -765),
  ], { vertices: 90000, geometryMB: 7, canvasMB: 30 });
}
