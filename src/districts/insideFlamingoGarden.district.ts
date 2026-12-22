// The Flamingo's garden on the true-size map: the pond with its flamingos, the falls, the bridges, the fountain, behind the towers (src/world/flamingoGarden.ts
// builds it; src/gameplay/insides.ts says where). Open air, but loaded like an inside: it can only be seen from inside itself. Two ways in: this district's
// passage from the LINQ Promenade, and the hall from the casino (insideFlamingo.district.ts).
import { FLAMINGO_GARDEN } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { gardenBridges, gardenFalls, gardenFountain, gardenGreen, gardenGround, gardenLife, gardenRestaurant } from '../world/flamingoGarden';
import { gardenCarpet, promenadeGate } from '../world/flamingoWays';
import { doorway, hall } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, FLAMINGO_GARDEN, [
    (b) => hall(b, { name: 'Flamingo Lobby • The way to the garden', x0: 103.7, x1: 107.9, z0: -274.4, z1: -228.1, h: 4.6, open: ['north', 'south'], floor: gardenCarpet(), wall: 0xf0a8c0, ceiling: 0xfbe4ec, lamp: 0xffc0d8 }),
    (b) => doorway(b, { side: 'north', at: -274.4, mid: 105.8, width: 3.4, h: 3.3, trim: 0xd8437c, sign: { text: 'WILDLIFE HABITAT', sub: 'FREE  •  THIS WAY', w: 4.2, bg: '#7a1a44', fg: '#ffd0e2', y: 4 } }),
    (b) => doorway(b, { side: 'south', at: -228.1, mid: 105.8, width: 3.4, h: 3.6, trim: 0xe9ddca, sign: { text: 'THE LINQ PROMENADE', w: 3.6, bg: '#efe4d2', fg: '#7a1a44', y: 4.2 } }),
    promenadeGate,
    gardenGround,
    gardenRestaurant,
    gardenFalls,
    gardenBridges,
    gardenFountain,
    gardenGreen,
    gardenLife,
  ], { vertices: 160000, geometryMB: 11, canvasMB: 6 });
}
