// The inside of New York-New York on the true-size map: the old map's casino (Times Square, Central Park, Bleecker Street) behind the Boulevard's house fronts
// (src/gameplay/insides.ts says where). Loaded only near it.
import { NYNY } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildNynyCasino } from '../world/southStrip';
import { wayIn } from './insideKit.ts';
import { nynyStation } from './insideNynyStation.ts';
import { moreFloor } from './moreFloor.ts';
import { NYNY_HALL } from './moreFloorPlan.ts';

const DOORS = [
  { side: 'east', at: 400.5, width: 8 },
  { side: 'east', at: 413, width: 6 },
] as const;

function casino(b: WorldBuilder): void {
  // the north door leads to the coaster (insideNynyStation.ts)
  buildNynyCasino(b, { indoors: true, extraEntrances: [{ ...DOORS[1] }, { side: 'north', at: -53, width: 6, inner: true }, { ...NYNY_HALL.way, inner: true }], bare: ['north', 'south', 'west', 'east'] }, NYNY_HALL.way);
}

/** The big floor at the end of Bleecker Street: the Financial District, all gold, black marble and stepped ceilings, where the real money changes hands. */
function gamingFloor(b: WorldBuilder): void {
  moreFloor(b, {
    ...NYNY_HALL, id: 'nyny-floor', casinoName: 'New York-New York', slotLabel: 'Big Apple Slots',
    carpet: ['#3a1414', '#d9a63a', '#1a3a6a'], wall: 0x4a3020, ceiling: 0x20160e, ceilingGlow: 0x5a3a14, light: 0xffd9a0, felt: 0x1a3a7a,
    slots: { accent: '#ffd23a', topper: 0xffd23a, rows: [] },
    pit: { x: -75, z: 441.2, along: 'x', games: ['blackjack', 'roulette', 'craps', 'blackjack', 'blackjack', 'blackjack', 'craps', 'roulette', 'blackjack', 'blackjack'] },
    interior: { ceiling: 'deco', ceilingY: 7.4, trim: 0xd8ac4a, cove: 0xffc870, wainscot: 0x14110e, upperWall: 0x5a3a26, seat: 0x7a1a1a, columnWrap: 0x14110e, slotThemes: [0, 7, 2, 4, 1, 6] },
    sign: { text: 'WALL STREET', sub: 'tables  •  slots  •  race and sports', bg: '#0b1730', fg: '#ffe08a' },
  });
}

function doors(b: WorldBuilder): void {
  const look = { side: 'east', inner: -43.4, wall: 0x4a2a20, ceiling: 0x2a2018 } as const;
  wayIn(b, { ...look, carpet: ['#3a1414', '#d9a63a', '#1a3a6a'], outer: -37.55, at: DOORS[0].at, width: DOORS[0].width, height: 4.1, name: { text: 'NEW YORK-NEW YORK', sub: 'HOTEL & CASINO', bg: '#0b1730', fg: '#ffffff' } });
  wayIn(b, { ...look, carpet: ['#3a1414', '#d9a63a', '#1a3a6a'], outer: -35.4, at: DOORS[1].at, width: DOORS[1].width, height: 3.3 });
  b.light(0xffd9a0, 10, 14, -40.5, 3.4, 400.5, 0.9);
  b.light(0xffd9a0, 10, 14, -39.5, 2.8, 413, 0.9);
  b.zone('New York-New York Casino Entrance', -43.4, -37.6, 396.5, 404.5);
  b.zone('New York-New York Casino Entrance', -43.4, -35.4, 410, 416);
  for (const g of b.crowd.guards) g.kick = [-31, 400.5]; // he walks Lou out to the Boulevard
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, NYNY, [casino, gamingFloor, doors, nynyStation], { vertices: 254000, geometryMB: 14, canvasMB: 60 });
}
