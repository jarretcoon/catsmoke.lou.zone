// The inside of the Bellagio on the true-size map: the old map's casino floor, lobby (Chihuly's Fiori di Como) and Conservatory, moved into the real
// building behind its real door (src/gameplay/insides.ts says where). Loaded only near it.
import * as THREE from 'three';
import { BELLAGIO } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { buildConservatoryWalkIn } from '../world/bellagioConservatory';
import type { WorldBuilder } from '../world/builder';
import { bellagioCasinoRoof, buildBellagioCasinoDressing, buildBellagioLobby } from '../world/grandInteriors';
import { basic, mat, mesh, neonSign } from '../world/props';
import { makeCarpetTexture } from '../world/textures';
import { buildBellagioCasino, buildConservatory } from '../world/westSide';

/**
 * On the old map the casino's east door and two of the Conservatory's gave onto the garden. Here a gallery joins them: along the old x -79.4 to -73 and round
 * the Conservatory's south-east corner (old map numbers, like the rooms).
 */
function gallery(b: WorldBuilder): void {
  const H = 5.4;
  const wall = mat(0xe8dcc4, 0.75);
  const ceiling = mat(0xf3ead8, 0.85, 0, { emissive: 0xfff0d8, emissiveIntensity: 0.22 });
  const gilt = mat(0xd4a640, 0.3, 0.85);
  const x0 = -79.4;
  const x1 = -73;
  const z0 = 21.5;
  const z1 = 104;
  const runner = (x: number, z: number, w: number, d: number): void => {
    const m = new THREE.MeshStandardMaterial({ map: makeCarpetTexture('#5a1a1e', '#d4a64a', '#2f6b4a'), roughness: 0.9 });
    m.map!.repeat.set(w / 3.2, d / 3.2);
    b.floor(x, z, w, d, m, 0.025);
  };
  runner((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0);
  runner((-86.6 + x0) / 2, (98.5 + z1) / 2, x0 + 86.6, z1 - 98.5);
  b.box(x1, 0, (z0 + z1) / 2, 0.4, H, z1 - z0 + 0.4, wall, true); // the long wall
  b.box((x0 + x1) / 2, 0, z0, x1 - x0 + 0.4, H, 0.4, wall, true);
  b.box((-86.6 + x1) / 2, 0, z1, x1 + 86.6 + 0.4, H, 0.4, wall, true);
  b.box(-86.6, 0, (98.5 + z1) / 2, 0.4, H, z1 - 98.5, wall, true);
  // the way from the casino's middle south door: the space between the casino (it ends at z 62.6) and the Conservatory (from z 65.5)
  runner(-95.7, 64, 32.6, 3.4);
  b.box(-95.7, H, 64, 32.6, 0.25, 3.4, ceiling);
  for (let x = -109; x < -80; x += 6) b.add(mesh(new THREE.BoxGeometry(1.6, 0.05, 0.4), basic(0xfff1d6), x, H - 0.03, 64.6));
  b.box((x0 + x1) / 2, H, (z0 + z1) / 2, x1 - x0 + 0.8, 0.25, z1 - z0 + 0.4, ceiling);
  b.box((-86.6 + x0) / 2, H, (98.5 + z1) / 2, x0 + 86.6, 0.25, z1 - 98.5, ceiling);
  // recessed lights, a gilded rail and lamps along the long wall
  const lamp = basic(0xfff1d6);
  for (let z = z0 + 4; z < z1 - 1; z += 6) {
    b.add(mesh(new THREE.BoxGeometry(1.6, 0.05, 0.5), lamp, (x0 + x1) / 2, H - 0.03, z));
    b.add(mesh(new THREE.SphereGeometry(0.16, 8, 6), lamp, x1 - 0.32, 2.5, z));
  }
  b.add(mesh(new THREE.BoxGeometry(0.06, 0.1, z1 - z0 - 0.6), gilt, x1 - 0.23, 1.0, (z0 + z1) / 2));
  b.light(0xffe2b0, 14, 26, (x0 + x1) / 2, H - 0.8, 38, 0.9);
  b.light(0xffe2b0, 14, 26, (x0 + x1) / 2, H - 0.8, 72, 0.9);
  b.light(0xffe2b0, 12, 22, -79, H - 0.8, 101, 0.9);
  // a zone whose name says indoors (builder.ts INDOOR_ZONE)
  b.zone('Bellagio Casino Gallery', x0, x1, z0, z1);
  b.zone('Bellagio Casino Gallery', -112, x0, 62.6, 65.5);
  b.zone('Bellagio Casino Gallery', -86.6, x0, 98.5, z1);
}

/**
 * The lobby and the casino are 1.6 m and 0.8 m taller than the flat roof they stand under (11 m): a raised piece of roof with the building's own stone and
 * terrace colours closes over them, so from the air nothing of the rooms shows.
 */
function roofs(b: WorldBuilder): void {
  const stone = mat(0xdcb690, 0.9);
  const top = mat(0xa9977a, 0.95);
  const FROM = 10.9;
  const over = (x0: number, x1: number, z0: number, z1: number, y1: number): void => {
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    b.box(cx, y1, cz, x1 - x0, 0.25, z1 - z0, top);
    for (const x of [x0 + 0.1, x1 - 0.1]) b.box(x, FROM, cz, 0.2, y1 - FROM, z1 - z0, stone);
    for (const z of [z0 + 0.1, z1 - 0.1]) b.box(cx, FROM, z, x1 - x0, y1 - FROM, 0.2, stone);
  };
  over(-133.5, -110.9, 61, 100.45, 12.95);
  over(-125.9, -78.1, 16.1, 63.9, 12.45);
}

/** What the doorway shows to the drive: a gilded frame and the name over it (the wall itself is the real building's). */
function door(b: WorldBuilder): void {
  const gilt = mat(0xd4a640, 0.3, 0.85);
  const z = 100.72;
  for (const x of [-126.2, -117.8]) b.add(mesh(new THREE.BoxGeometry(0.4, 5, 0.3), gilt, x, 2.5, z));
  b.add(mesh(new THREE.BoxGeometry(8.8, 0.35, 0.3), gilt, -122, 4.95, z));
  b.add(mesh(new THREE.BoxGeometry(8, 0.1, 0.24), basic(0xfff0c8), -122, 4.72, z - 0.05));
  b.add(neonSign('BELLAGIO', '#2a1c10', '#ffe2a0', 7, 1.2, 'CASINO • FIORI DI COMO • CONSERVATORY', 0.12), -122, 5.85, z);
}

/** What the old map keeps outside: the guard walks Lou out to the drive, in front of the real door. */
function outside(b: WorldBuilder): void {
  for (const g of b.crowd.guards) g.kick = [-122, 106];
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, BELLAGIO, [buildBellagioCasino, buildBellagioCasinoDressing, bellagioCasinoRoof, buildBellagioLobby, buildConservatory, buildConservatoryWalkIn, gallery, roofs, door, outside], { vertices: 500000, geometryMB: 22, canvasMB: 60 });
}
