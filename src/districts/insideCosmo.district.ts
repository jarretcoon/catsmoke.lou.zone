// The inside of the Cosmopolitan on the true-size map: the old map's casino floor with the Chandelier, behind the podium's Strip front
// (src/gameplay/insides.ts says where). Loaded only near it.
import { COSMO } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildCosmoExtras } from '../world/cosmoExtras';
import { buildCosmoCasino } from '../world/westSide';
import { wayIn } from './insideKit.ts';
import { cosmoDress, ribbons } from './insideMidStrip.ts';

/** The podium over it is 10 m high: walls up to 9.1, the ceiling at 8.5. */
const CEILING = 8.5;

function casino(b: WorldBuilder): void {
  buildCosmoCasino(b, { indoors: true, height: 9.1, bare: ['north', 'south', 'west', 'east'], carpetMap: { map: ribbons(), metres: 6.4 } }, CEILING);
}

function extras(b: WorldBuilder): void {
  buildCosmoExtras(b, CEILING);
  cosmoDress(b, CEILING);
}

function door(b: WorldBuilder): void {
  wayIn(b, { side: 'east', outer: -17.95, inner: -23.4, at: 182, width: 7.4, mouth: 8, height: 4.7, wall: 0x18121e, ceiling: 0x3a2a4c, trim: 0xb08a6a, carpet: ['#1c1230', '#b06cff', '#ff6cd6'], name: { text: 'THE COSMOPOLITAN', bg: '#0c0a12', fg: '#e8d4ff' } });
  b.light(0xd59cff, 12, 16, -20.5, 4, 182, 0.9);
  for (const g of b.crowd.guards) g.kick = [-14, 182];
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, COSMO, [casino, extras, door], { vertices: 130000, geometryMB: 7, canvasMB: 60 });
}
