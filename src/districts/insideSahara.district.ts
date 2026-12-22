// The inside of the Sahara on the true-size map: a lobby and a casino made for it (saharaInterior.ts), behind the lattice wall under the porte-cochere
// (src/gameplay/insides.ts says where). Loaded only near it.
import { SAHARA } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mat } from '../world/props';
import { buildSahara, buildSaharaLobby } from '../world/saharaInterior';
import { doorway, hall, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const stone = mat(0xe6d6bc, 0.2);
  const look = { floor: stone, wall: 0x9a6a48, ceiling: 0xf0e2cc, lamp: 0xffd090 };
  return insideDistrict(registry, SAHARA, [
    buildSahara,
    buildSaharaLobby,
    // three walls and the ceiling of the lobby; the wall to the passage and the one with the doors are made up of their two ends
    (b) => hall(b, { name: 'Sahara Hotel Lobby', x0: 6, x1: 12.5, z0: -14, z1: 8, h: 6, open: ['west', 'north'], ...look }),
    (b) => {
      const wall = mat(look.wall, 0.7);
      for (const [z0, z1] of [[-14, -2.2], [2.2, 8]]) b.box(6.2, 0, (z0 + z1) / 2, 0.4, 6, z1 - z0, wall, true);
      b.box(6.2, 4.4, 0, 0.4, 1.6, 4.4, wall, false);
    },
    (b) => hall(b, { name: 'Sahara Casino Lobby • The passage', x0: 4.6, x1: 12.4, z0: -24.5, z1: -14, h: 6, open: ['north', 'south'], ...look }),
    // the way in: a short room through the lattice wall, its frame standing just proud of the bars, between two of the lit columns
    (b) => hall(b, { name: 'Sahara Hotel Lobby • Doors', x0: 5, x1: 6, z0: -2.4, z1: 2.4, h: 4.4, open: ['west', 'east'], ...look }),
    (b) => doorway(b, { side: 'west', at: 4.95, mid: 0, width: 4, h: 4.4, trim: 0xd8a850, sign: { text: 'S\u039bH\u039bR\u039b', sub: 'HOTEL  •  CASINO', w: 5, bg: '#1a0e14', fg: '#ffd98a', y: 5.55, out: 0.35 } }),
    kickTo(0, 0),
  ], { vertices: 130000, geometryMB: 9, canvasMB: 30 });
}
