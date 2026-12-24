// The inside of the Vanderpump Hotel (the Cromwell until 2026) on the true-size map: a casino made for it (vanderpumpInterior.ts), and the way in from the
// round corner of Flamingo and the Boulevard (src/gameplay/insides.ts says where). Loaded only near it.
import { VANDERPUMP } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mat } from '../world/props';
import { buildVanderpump } from '../world/vanderpumpInterior';
import { doorway, hall, kickTo } from './insideNorthKit.ts';

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, VANDERPUMP, [
    buildVanderpump,
    (b) => hall(b, { name: 'Vanderpump Lobby • The way in', x0: -0.4, x1: 10, z0: -4.2, z1: 2.4, h: 4.8, open: ['west', 'east'], floor: mat(0x1c181a, 0.12), wall: 0x1a1419, ceiling: 0x100d10, lamp: 0xffb878 }),
    (b) => doorway(b, { side: 'west', at: -0.4, mid: -0.9, width: 5.8, h: 4.2, sign: { text: 'VANDERPUMP', w: 5, bg: '#120d12', fg: '#e8c878' } }),
    kickTo(-5, -0.9),
  ], { vertices: 110000, geometryMB: 7, canvasMB: 26 });
}
