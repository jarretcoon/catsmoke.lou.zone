// The inside of Park MGM on the true-size map: the old map's covered walk from the Strip and its casino behind the front wall, and a restaurant row for the
// four restaurants that stood outside the old casino (src/gameplay/insides.ts says where). Loaded only near it.
import * as THREE from 'three';
import { PARK_MGM } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { usableDoor } from '../world/interiorKit';
import { buildParkMgmWalkIn } from '../world/parkMgmInterior';
import { basic, mat, mesh, neonSign } from '../world/props';
import { makeCarpetTexture } from '../world/textures';

function casino(b: WorldBuilder): void {
  buildParkMgmWalkIn(b, true, { indoors: true });
}

function walls(b: WorldBuilder): void {
  const wood = mat(0x3a2c20, 0.75);
  const plaster = mat(0xd9cdb8, 0.85);
  const brass = mat(0xb08a5a, 0.3, 0.85);
  const ceiling = mat(0xe6dac4, 0.9, 0, { emissive: 0xe6dac4, emissiveIntensity: 0.16 });
  const lamp = basic(0xfff1d6);
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfdcea, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
  /** A wall from corner to corner, from `y` up to `top`. */
  const wall = (x0: number, x1: number, z0: number, z1: number, m: THREE.Material, y = 0, top = 4.8): void => {
    b.box((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, top - y, z1 - z0, m, true);
  };
  // the covered walk's own walls, up to its roof: the Strip front with the door in it, the north side, the south side with the mouth of the restaurant row
  wall(-27.7, -20.4, 326.3, 326.6, wood, 0, 6.4);
  wall(-20.7, -20.35, 326.3, 328.3, wood, 0, 6.4);
  wall(-20.7, -20.35, 330.9, 332.9, wood, 0, 6.4);
  wall(-20.7, -20.35, 328.3, 330.9, wood, 3.35, 6.4);
  wall(-27.7, -21.4, 332.6, 332.85, wood, 3.4, 6.4);
  wall(-21.4, -20.4, 332.6, 332.9, wood, 0, 6.4);
  for (const z of [328.36, 330.84]) {
    b.add(mesh(new THREE.BoxGeometry(0.5, 3.35, 0.12), brass, -20.4, 1.675, z));
    b.add(mesh(new THREE.BoxGeometry(1.2, 2.9, 0.04), glass, -21.35, 1.5, z));
    b.add(mesh(new THREE.BoxGeometry(1.2, 0.07, 0.07), brass, -21.35, 1.05, z));
  }
  b.add(mesh(new THREE.BoxGeometry(0.5, 0.12, 2.6), brass, -20.4, 3.29, 329.6));
  usableDoor(-20.2, 329.6, 1, 0, 0, 1.2, 3);

  // the restaurant row
  const floor = (x0: number, x1: number, z0: number, z1: number): void => {
    const m = new THREE.MeshStandardMaterial({ map: makeCarpetTexture('#1a2622', '#b08a5a', '#2f6a5a'), roughness: 0.9 });
    m.map!.repeat.set((x1 - x0) / 3.2, (z1 - z0) / 3.2);
    b.floor((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, m, 0.03);
    b.add(mesh(new THREE.BoxGeometry(x1 - x0, 0.2, z1 - z0), ceiling, (x0 + x1) / 2, 4.9, (z0 + z1) / 2));
  };
  floor(-27.7, -21.4, 332.85, 347);
  floor(-47, -27.7, 343.4, 347);
  floor(-62, -47, 336.2, 347);
  wall(-21.4, -21.15, 332.9, 347.3, plaster);
  wall(-62.3, -21.4, 347, 347.3, plaster);
  wall(-62.3, -62, 336.2, 347, plaster);
  wall(-28, -27.7, 332.85, 343.4, plaster);
  wall(-47, -27.7, 343.1, 343.4, plaster);
  wall(-47, -46.7, 336.2, 343.1, plaster); // the wall the two Eataly restaurants' windows are in
  for (const [x0, x1, z0, z1] of [[-27.7, -21.4, 346.9, 347], [-62, -47, 346.9, 347], [-47, -27.7, 343.4, 343.5], [-47, -27.7, 346.9, 347]] as const) b.add(mesh(new THREE.BoxGeometry(x1 - x0, 1.0, z1 - z0), wood, (x0 + x1) / 2, 0.5, (z0 + z1) / 2));
  for (const [x, z] of [[-24.5, 336], [-24.5, 340.5], [-24.5, 345.2], [-31, 345.2], [-36.5, 345.2], [-42, 345.2], [-50.5, 340], [-56.3, 340], [-50.5, 344.6], [-56.3, 344.6]] as const) b.add(mesh(new THREE.BoxGeometry(1.4, 0.05, 1.4), lamp, x, 4.78, z));
  b.add(neonSign('RESTAURANTS', '#10181a', '#f0e4cc', 4.4, 0.7, 'BEST FRIEND  •  LA LA NOODLE  •  TOSCANA  •  LA PIZZA E LA PASTA', 0.08), -24.55, 3.9, 332.52, Math.PI);
  b.add(neonSign('THE RESTAURANTS', '#10181a', '#f0e4cc', 4.4, 0.7, 'AROUND THE CORNER', 0.08), -24.55, 3.6, 346.86, Math.PI);
  b.light(0xffe6c0, 10, 16, -24.5, 4, 341, 0.9);
  b.light(0xffe6c0, 14, 20, -54.5, 4, 342, 0.9);
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, PARK_MGM, [casino, walls], { vertices: 350000, geometryMB: 16, canvasMB: 60 });
}
