// The inside of the Fashion Show on the true-size map: the old map's mall with its tenants, kiosks and food court, behind the round front on the
// Boulevard. The restaurants that stood along the old mall's street front stand on both sides of the way in (src/gameplay/insides.ts says where).
import { FASHION_SHOW } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildFashionRow } from '../world/fashionShowFront';
import { buildFashionMall } from '../world/fashionShowMall';
import type { WorldBuilder } from '../world/builder';
import { mat } from '../world/props';
import { doorway, hall } from './insideNorthKit.ts';

/** The end wall of the way in: glass over and beside the doors. */
function glassEnd(b: WorldBuilder): void {
  const glass = mat(0x9fc4d8, 0.05, 0.5, { transparent: true, opacity: 0.35, depthWrite: false });
  const bar = mat(0xc8ccd2, 0.3, 0.7);
  for (const z of [-460.9, -449.1]) b.box(-25.9, 0, z, 0.2, 8.8, 3.6, glass, true);
  b.box(-25.9, 5.2, -455, 0.2, 3.6, 8.2, glass);
  for (const z of [-462.6, -459.1, -450.9, -447.4]) b.box(-25.9, 0, z, 0.3, 8.8, 0.2, bar);
  b.box(-25.9, 5.1, -455, 0.3, 0.2, 15.4, bar);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, FASHION_SHOW, [
    buildFashionMall,
    (b) => hall(b, { name: 'Fashion Show Atrium', x0: -50, x1: -25.8, z0: -462.9, z1: -447.1, h: 9, open: ['west', 'east'], floor: mat(0xe4ded2, 0.2), wall: 0xe8e5df, ceiling: 0xf4f2ee }),
    (b) => buildFashionRow(b, -49.6, -26.4, -462.1, -447.9),
    glassEnd,
    (b) => doorway(b, { side: 'east', at: -25.8, mid: -455, width: 7.8, h: 5, trim: 0xc8ccd2, sign: { text: 'FASHION SHOW', sub: 'LAS VEGAS', w: 9, bg: '#121419', fg: '#ffffff' } }),
  ], { vertices: 160000, geometryMB: 11, canvasMB: 45 });
}
