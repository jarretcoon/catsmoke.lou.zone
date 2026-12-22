// The inside of the Strat on the true-size map: a casino made for it (stratInterior.ts) in the base behind the tower, and the way in through the round glass
// entrance at the tower's foot, past the middle shaft (src/gameplay/insides.ts says where). Loaded only near it.
import { STRAT } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mat } from '../world/props';
import { buildStrat } from '../world/stratInterior';
import { doorway, hall, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const stone = mat(0xc9d0d6, 0.15);
  return insideDistrict(registry, STRAT, [
    buildStrat,
    (b) => hall(b, { name: 'The Strat Lobby • Under the tower', x0: -49.5, x1: -6.5, z0: -3.4, z1: 4.6, h: 6, open: ['west', 'east'], floor: stone, wall: 0x6a7884, ceiling: 0x24303c, columns: 7, lamp: 0xd6e8ff }),
    (b) => hall(b, { name: 'The Strat Lobby • The doors', x0: -6.5, x1: 0, z0: -3, z1: 3, h: 4.7, open: ['west', 'east'], floor: stone, wall: 0x9fb2c0, ceiling: 0xdfe6ec, lamp: 0xd6e8ff }),
    (b) => doorway(b, { side: 'east', at: 0, mid: 0, width: 5.2, h: 4.2, trim: 0xb0202c, sign: { text: 'THE STRAT', sub: 'CASINO', w: 5.4, bg: '#10182c', fg: '#ffffff' } }),
    kickTo(6, 0),
  ], { vertices: 120000, geometryMB: 9, canvasMB: 28 });
}
