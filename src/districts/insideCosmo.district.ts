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
import { moreFloor } from './moreFloor.ts';
import { COSMO_HALL } from './moreFloorPlan.ts';

/** The podium over it is 10 m high: walls up to 9.1, the ceiling at 8.5. */
const CEILING = 8.5;

function casino(b: WorldBuilder): void {
  // (its slot row stood where the floor goes on now)
  buildCosmoCasino(b, {
    indoors: true, height: 9.1, bare: ['north', 'south', 'west', 'east'], carpetMap: { map: ribbons(), metres: 6.4 },
    extraEntrances: [{ ...COSMO_HALL.way, inner: true }], slots: { accent: '#d68cff', topper: 0xc86bff, rows: [] },
  }, CEILING);
}

/** The big floor past the Chandelier: ribbons underfoot, black glass and rose bronze. */
function gamingFloor(b: WorldBuilder): void {
  moreFloor(b, {
    ...COSMO_HALL, id: 'cosmo-floor', casinoName: 'The Cosmopolitan', slotLabel: 'Cosmo Neon Slots',
    carpet: ['#1c1230', '#b06cff', '#ff6cd6'], carpetMap: { map: ribbons(), metres: 6.4 }, wall: 0x22202e, ceiling: 0x141220, ceilingGlow: 0x3a1a5c, light: 0xd59cff, felt: 0x2a0f45,
    slots: { accent: '#d68cff', topper: 0xc86bff, rows: [] },
    pit: { x: -47, z: 138.4, along: 'x', games: ['blackjack', 'roulette', 'blackjack', 'craps', 'blackjack', 'blackjack', 'craps', 'blackjack', 'roulette', 'blackjack'] },
    interior: { ceiling: 'tray', ceilingY: CEILING - 1, trim: 0xb08a6a, cove: 0xc86bff, wainscot: 0x2a1812, upperWall: 0x18121e, seat: 0x4a1238, columnWrap: 0x0c0a12, slotThemes: [1, 2, 6, 4, 0] },
    sign: { text: 'CASINO', sub: 'tables  •  slots  •  race and sports', bg: '#0c0a12', fg: '#e8c8ff' },
  });
}

function extras(b: WorldBuilder): void {
  buildCosmoExtras(b, CEILING, COSMO_HALL.way);
  cosmoDress(b, CEILING);
}

function door(b: WorldBuilder): void {
  wayIn(b, { side: 'east', outer: -17.95, inner: -23.4, at: 182, width: 7.4, mouth: 8, height: 4.7, wall: 0x18121e, ceiling: 0x3a2a4c, trim: 0xb08a6a, carpet: ['#1c1230', '#b06cff', '#ff6cd6'], name: { text: 'THE COSMOPOLITAN', bg: '#0c0a12', fg: '#e8d4ff' } });
  b.light(0xd59cff, 12, 16, -20.5, 4, 182, 0.9);
  for (const g of b.crowd.guards) g.kick = [-14, 182];
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, COSMO, [casino, gamingFloor, extras, door], { vertices: 276000, geometryMB: 15, canvasMB: 60 });
}
