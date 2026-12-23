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

const DOORS = [
  { side: 'east', at: 400.5, width: 8 },
  { side: 'east', at: 413, width: 6 },
] as const;

function casino(b: WorldBuilder): void {
  // the north door leads to the coaster (insideNynyStation.ts)
  buildNynyCasino(b, { indoors: true, extraEntrances: [{ ...DOORS[1] }, { side: 'north', at: -53, width: 6, inner: true }], bare: ['north', 'south', 'west', 'east'] });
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
  return insideDistrict(registry, NYNY, [casino, doors, nynyStation], { vertices: 120000, geometryMB: 6, canvasMB: 60 });
}
