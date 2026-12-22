// The inside of the Sahara on the true-size map: a lobby and a casino made for it (saharaInterior.ts), across the drive behind the blue wall of the round porch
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
    (b) => hall(b, { name: 'Sahara Hotel Lobby', x0: 6, x1: 16, z0: -14, z1: 8, h: 6, open: ['west', 'north'], ...look }),
    (b) => {
      const wall = mat(look.wall, 0.7);
      for (const [z0, z1] of [[-14, -3.5], [3.5, 8]]) b.box(6.2, 0, (z0 + z1) / 2, 0.4, 6, z1 - z0, wall, true);
      b.box(6.2, 4.8, 0, 0.4, 1.2, 7, wall, false);
      for (const [x0, x1] of [[12, 16]]) b.box((x0 + x1) / 2, 0, -13.8, x1 - x0, 6, 0.4, wall, true);
    },
    (b) => hall(b, { name: 'Sahara Casino Lobby • The passage', x0: 4.6, x1: 12.4, z0: -24.5, z1: -14, h: 6, open: ['north', 'south'], ...look }),
    (b) => doorway(b, { side: 'west', at: -0.4, mid: 0, width: 6.6, h: 4.6, trim: 0xf4f1e8, sign: { text: 'SAHARA', sub: 'CASINO', w: 6, bg: '#2a1420', fg: '#ffe0a0', out: 0.5 } }),
    (b) => doorway(b, { side: 'west', at: 5.8, mid: 0, width: 6.6, h: 4.6, trim: 0xd8a850 }),
    kickTo(-12, 0),
  ], { vertices: 130000, geometryMB: 9, canvasMB: 30 });
}
