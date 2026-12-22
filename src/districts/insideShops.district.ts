// The shops of the old map that stand in the true-size map's shop fronts (src/gameplay/insides.ts says where). Each is a district of its own, loaded only near it.
import * as THREE from 'three';
import { ABC_BLVD, ABC_MIRACLE_MILE } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildAbcStore } from '../world/abcStore';
import type { WorldBuilder } from '../world/builder';
import { basic, mat } from '../world/props';

/** BLVD: the lobby between the real front and the store's own, two metres deep (old map numbers). */
function blvdLobby(b: WorldBuilder): void {
  const wall = mat(0xf0ede6, 0.8);
  for (const z of [149.4, 166.6]) b.box(20.5, 0, z, 2.1, 5.2, 0.2, wall, true);
  for (const [z, w] of [[153.1, 7.6], [162.9, 7.6]]) b.box(19.66, 0, z, 0.12, 5.2, w, wall, true); // behind the shop windows
  b.box(19.66, 2.9, 158, 0.12, 2.3, 2.2, wall);
  b.box(20.5, 5.2, 158, 2.2, 0.2, 17.4, wall);
  b.floor(20.45, 158, 2.2, 17.2, new THREE.MeshStandardMaterial({ color: 0xcfc8ba, roughness: 0.5 }), 0.03);
  for (const z of [153, 158, 163]) b.box(20.5, 5.13, z, 0.3, 0.06, 2.4, basic(0xfff6e0));
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return [
    ...insideDistrict(registry, ABC_BLVD, [(b) => void buildAbcStore(b, 30.5, 158, -Math.PI / 2, { label: 'ABC Stores (BLVD)', w: 17, d: 18 }), blvdLobby], { vertices: 60000, geometryMB: 4, canvasMB: 6 }),
    ...insideDistrict(registry, ABC_MIRACLE_MILE, [(b) => void buildAbcStore(b, 30.5, 158, -Math.PI / 2, { label: 'ABC Stores #103 (Miracle Mile)', w: 26, d: 18 })], { vertices: 60000, geometryMB: 4, canvasMB: 6 }),
  ];
}
