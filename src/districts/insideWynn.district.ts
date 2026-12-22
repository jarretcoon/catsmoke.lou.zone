// The inside of the Wynn on the true-size map: the old map's atrium and casino floor with the Parasol Up lounge, behind the short front between the wings at
// the head of the drive (src/gameplay/insides.ts says where). Loaded only near it.
import { WYNN } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { gold, Kit } from '../world/grandInteriors';
import { basic, mat, neonSign } from '../world/props';
import { buildWynnWalkIn } from '../world/wynnInterior';
import { alcove, kickTo } from './insideNorthKit.ts';

/**
 * The doors lie 100 m from the Boulevard, round the bend of the drive. A bronze slab with the name in lights stands at the corner of the south wing, where the
 * sidewalk from the crosswalk turns in.
 */
function signs(b: WorldBuilder): void {
  const k = new Kit();
  const bronze = mat(0x5a3520, 0.3, 0.6);
  const gilt = gold();
  const [x, z] = [-16.4, -519.2];
  const w = 4.6;
  k.box(bronze, x, 1.75, z, 0.5, 3.5, w);
  k.box(gilt, x, 3.55, z, 0.62, 0.1, w + 0.12);
  k.box(gilt, x, 0.1, z, 0.7, 0.2, w + 0.2);
  k.box(basic(0xffdfae), x - 0.27, 0.62, z, 0.04, 0.05, w - 0.6);
  b.collider(x - 0.35, x + 0.35, z - w / 2 - 0.1, z + w / 2 + 0.1, 0, 3.6, true);
  k.flush(b.root, true);
  b.add(neonSign('WYNN', '#3a1c10', '#ffe2a8', w - 0.4, 2, 'CASINO ENTRANCE  >', 0.1), x - 0.28, 2.1, z, -Math.PI / 2);
  b.light(0xffd8a0, 7, 10, x - 2, 2.6, z, 0);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, WYNN, [
    buildWynnWalkIn,
    // the old map's door to Sands Avenue: deep inside the real building
    (b) => alcove(b, { name: 'Wynn Casino • The flower room', side: 'south', at: -423, mid: 88.5, width: 6, floor: mat(0xefe4cf, 0.25), wall: 0xead8b4, ceiling: 0xf6ead0, flowers: 0xe0315a }),
    signs,
    kickTo(47, -491),
  ], { vertices: 170000, geometryMB: 11, canvasMB: 40 });
}
