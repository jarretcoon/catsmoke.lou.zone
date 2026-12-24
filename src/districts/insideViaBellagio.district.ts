// Via Bellagio on the true-size map: the skylit arcade of boutiques along the north shore of the lake, moved whole from the old map to where the real one
// runs, its door at the corner of the Boulevard and Flamingo Road (src/gameplay/insides.ts says where). Loaded only near it.
import * as THREE from 'three';
import { VIA_BELLAGIO } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { basic, mat, mesh } from '../world/props';
import { decorNear } from '../world/usable';
import { buildViaBellagio } from '../world/viaBellagio';

/**
 * The old arcade also opened onto the Bellagio's drive (two doors north) and the lake terrace (one south). Here the hotel's own rooms are behind those walls:
 * each doorway is a shallow stone niche with a gilt frame and a lit panel, plainly a wall.
 */
function niches(b: WorldBuilder): void {
  const stone = mat(0xe6d8bb, 0.8);
  const gilt = mat(0xd4a640, 0.3, 0.85);
  const glow = basic(0xffe9c4);
  for (const [x, z, s] of [[-119.5, 110.7, 1], [-82.5, 110.7, 1], [-48.25, 121.7, -1]] as const) {
    b.box(x, 0, z, 5.2, 4.45, 0.3, stone, true);
    const face = z + s * 0.17;
    for (const u of [-1.5, 1.5]) {
      b.add(mesh(new THREE.BoxGeometry(2.3, 3, 0.04), gilt, x + u, 2.2, face, false));
      b.add(mesh(new THREE.BoxGeometry(2.1, 2.8, 0.05), stone, x + u, 2.2, face + s * 0.01, false));
    }
    b.add(mesh(new THREE.BoxGeometry(4.6, 0.06, 0.08), glow, x, 4.05, face, false));
    decorNear('door', x, z - s * 1.8, 'a stone niche here: the hotel has no room behind it on this map', 0.6);
  }
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, VIA_BELLAGIO, [buildViaBellagio, niches], { vertices: 150000, geometryMB: 9, canvasMB: 8 });
}
