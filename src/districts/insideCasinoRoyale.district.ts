// The inside of Casino Royale on the true-size map: a casino made for it (casinoRoyaleInterior.ts), and the way in from the slanted front on the Boulevard
// (src/gameplay/insides.ts says where). Loaded only near it.
import { CASINO_ROYALE } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mat } from '../world/props';
import { buildCasinoRoyale } from '../world/casinoRoyaleInterior';
import { doorway, hall, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, CASINO_ROYALE, [
    buildCasinoRoyale,
    (b) => hall(b, { name: 'Casino Royale Lobby • The way in', x0: 1.4, x1: 13, z0: -3.4, z1: 3.4, h: 4.2, open: ['west', 'east'], floor: mat(0xb9a888, 0.2), wall: 0x5a3a6a, ceiling: 0x3a281a, lamp: 0xffc878 }),
    (b) => doorway(b, { side: 'west', at: 1.4, mid: 0, width: 5.8, h: 3.8, sign: { text: 'CASINO ROYALE', w: 6, bg: '#7a0f1a', fg: '#ffd23a' } }),
    kickTo(0.3, 0),
  ], { vertices: 90000, geometryMB: 7, canvasMB: 26 });
}
