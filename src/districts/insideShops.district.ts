// The shops of the old map that stand in the true-size map's shop fronts (src/gameplay/insides.ts says where). Each is a district of its own, loaded only near it.
import * as THREE from 'three';
import { ABC_BLVD, ABC_MIRACLE_MILE } from '../gameplay/insides.ts';
import { SMALL_SHOP, insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { basic, mat } from '../world/props';
import { abcStoreReal } from './abcStoreReal.ts';

/** BLVD: the way in between the two shop windows of the real front (shopWindows.ts), glass on both sides, to the store's own front (old map numbers). */
function blvdLobby(b: WorldBuilder): void {
  const wall = mat(0xf0ede6, 0.8);
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false });
  for (const z of [156.9, 159.1]) {
    b.box(20.1, 0, z, 1.3, 0.34, 0.12, mat(0x1b1c20, 0.6), true);
    b.box(20.1, 0.34, z, 1.3, 2.56, 0.05, glass, true);
  }
  b.box(20.1, 2.9, 158, 1.36, 0.12, 2.32, wall);
  b.box(20.1, 2.86, 158, 0.9, 0.04, 0.3, basic(0xfff6e0));
  // behind the windows, then the store
  for (const [z, w] of [[153.1, 7.6], [162.9, 7.6]]) b.box(20.86, 0, z, 0.12, 5.2, w, wall, true);
  b.box(20.86, 2.9, 158, 0.12, 2.3, 2.2, wall);
  for (const z of [149.4, 166.6]) b.box(21.2, 0, z, 0.7, 5.2, 0.2, wall, true);
  b.box(21.2, 5.2, 158, 0.8, 0.2, 17.4, wall);
  b.floor(20.5, 158, 2.2, 2.2, new THREE.MeshStandardMaterial({ color: 0xcfc8ba, roughness: 0.5 }), 0.03);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return [
    ...insideDistrict(registry, ABC_BLVD, [(b) => abcStoreReal(b, 30.5, 158, -Math.PI / 2, { label: 'ABC Stores (BLVD)', w: 17, d: 18 }), blvdLobby], { vertices: 60000, geometryMB: 4, canvasMB: 14 }, SMALL_SHOP),
    ...insideDistrict(registry, ABC_MIRACLE_MILE, [(b) => abcStoreReal(b, 30.5, 158, -Math.PI / 2, { label: 'ABC Stores #103 (Miracle Mile)', w: 26, d: 18, windows: true })], { vertices: 60000, geometryMB: 4, canvasMB: 14 }),
  ];
}
