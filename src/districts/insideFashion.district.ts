// The inside of the Fashion Show on the true-size map: the old map's mall with its tenants, kiosks and food court, behind the round front on the
// Boulevard. The restaurants that stood along the old mall's street front stand on both sides of the way in (src/gameplay/insides.ts says where), and
// between them is the door of the mall's ABC Store: black shelves under a shining red ceiling, as the real one's.
import { FASHION_SHOW } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildFashionRow } from '../world/fashionShowFront';
import { buildFashionMall } from '../world/fashionShowMall';
import type { WorldBuilder } from '../world/builder';
import { mat } from '../world/props';
import { abcStoreReal } from './abcStoreReal.ts';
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

/** The ABC Store's door from the way in, and how far its black front reaches along the wall. */
const ABC = { x: -43.1, front: [-45.3, -40.9] } as const;

function abcFront(b: WorldBuilder): void {
  const [x0, x1] = ABC.front;
  b.box(ABC.x, 3.1, -447.68, x1 - x0, 3.3, 0.44, mat(0x141317, 0.3, 0.2));
  for (const x of [x0 + 0.1, x1 - 0.1]) b.box(x, 0, -447.68, 0.2, 3.1, 0.44, mat(0x141317, 0.3, 0.2), true);
  doorway(b, { side: 'north', at: -447.9, mid: ABC.x, width: 3.4, h: 3.1, trim: 0x8c0c18, sign: { text: 'ABC STORES', sub: 'FASHION SHOW', w: 4, bg: '#8c0c18', fg: '#ffffff' } });
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, FASHION_SHOW, [
    buildFashionMall,
    (b) => hall(b, { name: 'Fashion Show Atrium', x0: -50, x1: -25.8, z0: -462.9, z1: -447.1, h: 9, open: ['west', 'east'], floor: mat(0xe4ded2, 0.2), wall: 0xe8e5df, ceiling: 0xf4f2ee, gap: { side: 'south', at: ABC.x, width: 4, h: 3.1 } }),
    (b) => buildFashionRow(b, -49.6, -26.4, -462.1, -447.9, ABC.front),
    abcFront,
    (b) => abcStoreReal(b, ABC.x, -440.8, Math.PI, { label: 'ABC Stores (Fashion Show)', w: 13.3, d: 12.4, red: true }),
    glassEnd,
    (b) => doorway(b, { side: 'east', at: -25.8, mid: -455, width: 7.8, h: 5, trim: 0xc8ccd2, sign: { text: 'FASHION SHOW', sub: 'LAS VEGAS', w: 9, bg: '#121419', fg: '#ffffff' } }),
  ], { vertices: 200000, geometryMB: 14, canvasMB: 59 });
}
