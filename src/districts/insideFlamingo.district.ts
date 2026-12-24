// The inside of the Flamingo on the true-size map: the old map's pink casino, behind the low Strip front south of the neon plume
// (src/gameplay/insides.ts says where). Loaded only near it.
import { FLAMINGO } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildFlamingoCasino } from '../world/eastSide';
import { FLAMINGO_CEILING, feathers, flamingoCeiling } from './insideMidStrip.ts';
import { casinoWay, gardenCarpet } from '../world/flamingoWays';
import { mat } from '../world/props';
import { doorway, hall, kickTo, raisedRoof } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, FLAMINGO, [
    (b) => buildFlamingoCasino(b, {
      indoors: true,
      bare: ['north', 'south', 'west', 'east'],
      // cream walls, a low ceiling with pink light behind its lips, grey stools: the floor as it is now
      wall: 0x8a6a62,
      ceiling: 0xe8dccb,
      light: 0xffe0cc,
      carpetMap: { map: feathers(), metres: 4.4 },
      interior: { ceilingY: FLAMINGO_CEILING, ceiling: 'drop', trim: 0xf2e6d4, cove: 0xff70b0, wainscot: 0x5a3440, upperWall: 0xe6cfc0, columnWrap: 0xf0e4d8, seat: 0x5a5458, chandeliers: false },
    }),
    flamingoCeiling,
    // the real front bows out six metres before the north doors
    (b) => hall(b, { name: 'Flamingo Casino • North doors', x0: 18.6, x1: 25.4, z0: -88, z1: -80, h: 5.4, open: ['west', 'east'], floor: mat(0xd9a0c0, 0.3), wall: 0x5a2048, ceiling: 0xf6d0e4, lamp: 0xff9ad0 }),
    (b) => doorway(b, { side: 'west', at: 18.6, mid: -84, width: 7, h: 4.6, trim: 0xff5fb0, sign: { text: 'FLAMINGO', w: 5.6, bg: '#3a1030', fg: '#ff8ad0' } }),
    // the old north door: the hall to the garden behind the towers (insideFlamingoGarden.district.ts has the garden itself)
    (b) => hall(b, { name: 'Flamingo Casino • The way to the garden', x0: 45.9, x1: 54.1, z0: -111.8, z1: -94.6, h: 5.4, open: ['north', 'south'], floor: gardenCarpet(), wall: 0xf0a8c0, ceiling: 0xfbe4ec, lamp: 0xffc0d8 }),
    (b) => hall(b, { name: 'Flamingo Casino • The way to the garden', x0: 45.9, x1: 54.1, z0: -118, z1: -111.8, h: 5.4, open: ['east', 'south'], floor: gardenCarpet(), wall: 0xf0a8c0, ceiling: 0xfbe4ec, lamp: 0xffc0d8 }),
    (b) => hall(b, { name: 'Flamingo Casino • The way to the garden', x0: 54.1, x1: 121, z0: -118, z1: -111.8, h: 5.4, open: ['west', 'east'], floor: gardenCarpet(), wall: 0xf0a8c0, ceiling: 0xfbe4ec, lamp: 0xffc0d8 }),
    casinoWay,
    (b) => doorway(b, { side: 'east', at: 121, mid: -114.9, width: 5.4, h: 4.2, trim: 0xe9ddca, sign: { text: 'FLAMINGO', sub: 'HOTEL  •  CASINO', w: 5.6, bg: '#efe4d2', fg: '#d8262e' } }),
    // the floor's ceiling is a metre over the low roof of the front
    (b) => raisedRoof(b, 25.2, 66.8, -94.8, -37.2, 11.9, 13, 0xe9dcd0, 0xb9ab98),
    kickTo(18, -47),
  ], { vertices: 140000, geometryMB: 10, canvasMB: 44 });
}
