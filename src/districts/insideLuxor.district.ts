// The inside of the Luxor on the true-size map: the old map's atrium (stepped hotel floors, four inclinators, the casino on its floor) in the true pyramid,
// behind the middle doors of the drive under the sphinx (src/gameplay/insides.ts says where). Loaded only near it.
import { LUXOR } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { buildLuxorAtrium, luxorColliders } from '../world/grandLuxor';
import { wayIn } from './insideKit.ts';

/** The old pyramid (southStrip.ts buildLuxor): its middle, half its width and its height. */
const PX = -78;
const PZ = 1724 / 3;
const HALF = 28;
const H = 34;
/** The wall of the drive in the old numbers (x -171 on the map). */
const DRIVE = -30.4;

function shell(b: WorldBuilder): void {
  luxorColliders(b, PX, PZ, HALF, H);
}

function atrium(b: WorldBuilder): void {
  buildLuxorAtrium(b, PX, PZ, HALF, H, 34);
}

/** From the drive to the old tunnel, and the tunnel's own floor, which was the pavement's. */
function entrance(b: WorldBuilder): void {
  wayIn(b, { side: 'east', at: PZ, width: 6.2, wall: 0xb39669, ceiling: 0xe8dcc0, carpet: ['#141a36', '#c9a04a', '#8a2a1e'], outer: DRIVE, inner: PX + HALF + 4.1, height: 4.4, floorTo: PX + 21.5, name: { text: 'LUXOR', sub: 'CASINO • ATRIUM • INCLINATORS', bg: '#1a1408', fg: '#ffd98a' } });
  b.light(0xffd9a0, 14, 22, -38, 3.8, PZ, 0.9);
  b.zone('Luxor Casino Entrance', PX + HALF + 4.5, DRIVE, PZ - 3.1, PZ + 3.1);
  for (const g of b.crowd.guards) g.kick = [-23, PZ]; // he walks Lou out to the drive
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, LUXOR, [shell, atrium, entrance], { vertices: 200000, geometryMB: 10, canvasMB: 40 });
}
