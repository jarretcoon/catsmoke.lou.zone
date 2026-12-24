// The inside of Paris Las Vegas on the true-size map: the old map's casino under a painted sky, behind the front by the tower's Strip leg
// (src/gameplay/insides.ts says where), with the tower's true east leg landing in it and the street's trees and lamps (insideParisStreet.ts). Loaded only near it.
import { PARIS } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildParisCasino } from '../world/eastSide';
import { wayIn } from './insideKit.ts';
import { KEEP_OUT, desk, leg, scrolls, sky, street } from './insideParisStreet.ts';

function casino(b: WorldBuilder): void {
  // its west door is open here; the old south door led to the drive, a wall now
  buildParisCasino(b, {
    maxX: 110,
    indoors: true,
    entranceBlocked: undefined,
    extraEntrances: [],
    bare: ['north', 'south', 'west', 'east'],
    carpetMap: { map: scrolls(), metres: 5.2 },
    interior: { ceilingY: 11.2, sky: sky(), paths: [[36.6, 109.4, 92.6, 96.6]], keepOut: KEEP_OUT, groups: true },
    // (the old row stood where the leg lands, and the craps table where the desk is)
    tables: [
      { game: 'roulette', x: 52, z: 66, label: 'Paris Monte Carlo Roulette' },
      { game: 'craps', x: 64, z: 87, rot: Math.PI / 2, label: 'Paris Craps' },
      { game: 'blackjack', x: 50, z: 90, label: 'Paris Blackjack' },
      { game: 'blackjack', x: 98, z: 68, label: 'Paris Blackjack, by the Leg' },
      { game: 'roulette', x: 101, z: 86, label: 'Paris Roulette, by the Leg' },
    ],
    slots: { accent: '#63e8ff', topper: 0x63e8ff, rows: [-1, 1].map((s) => ({ x: 58.2 + s * 0.36, z: 78.6, count: 7, along: 'z' as const, facing: (s * Math.PI) / 2 })) },
    tourists: [{ pts: [[42, 62], [106, 62], [106, 94], [42, 94]], prop: 'cig' }, { pts: [[48, 94.2], [102, 94.2]], prop: 'yard-drink' }],
  });
}

function door(b: WorldBuilder): void {
  wayIn(b, { side: 'west', outer: 30.55, inner: 35.4, at: 92, width: 6.6, mouth: 7, height: 4.7, wall: 0xd9cdb6, ceiling: 0xf4ecd8, carpet: ['#4a1220', '#e8b850', '#1a2a5a'], name: { text: 'PARIS', sub: 'CASINO', bg: '#1c112b', fg: '#ffdf8e' } });
  b.light(0xffe6b0, 12, 16, 33, 4, 92, 0.9);
  for (const g of b.crowd.guards) g.kick = [26, 92];
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, PARIS, [casino, door, leg, desk, street], { vertices: 245000, geometryMB: 8, canvasMB: 68 });
}
