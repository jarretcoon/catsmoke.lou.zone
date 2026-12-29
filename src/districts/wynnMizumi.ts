// Mizumi, the Wynn's Japanese restaurant, on the way to the lake its tables look out on: lit paper screens in dark timber, red lacquer
// round the doors, the name over them, and a clipped pine in a stone trough on each side. The menu is the old map's (wynnFrontCatalogs.ts).
import * as THREE from 'three';
import '../world/wynnFrontCatalogs';
import type { WorldBuilder } from '../world/builder';
import { Kit } from '../world/grandInteriors';
import { basic, mat, mesh, neonSign } from '../world/props';

/** The front stands against a wall: `x` its middle, `z` the wall's face, `out` which way it looks (1 south, -1 north). */
export function mizumi(x: number, z: number, out: 1 | -1) {
  return (b: WorldBuilder): void => {
    const k = new Kit();
    const timber = mat(0x1d1512, 0.55);
    const slat = mat(0x3a2519, 0.5);
    const lacquer = mat(0xa31d16, 0.28, 0.1);
    const paper = basic(0xf3d9a6);
    const stone = mat(0x6d6962, 0.9);
    const [W, H] = [11, 4.4];
    k.box(timber, x, H / 2, z + out * 0.06, W, H, 0.12);
    k.box(timber, x, H + 0.08, z + out * 0.35, W + 0.5, 0.16, 0.8); // the eave
    k.box(lacquer, x, H - 0.06, z + out * 0.66, W + 0.5, 0.12, 0.12);
    // the paper screens, three bays each side: a lit sheet behind a lattice
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const cx = x + s * (2.05 + i * 1.3);
        k.box(paper, cx, 1.75, z + out * 0.14, 1.1, 2.5, 0.03);
        for (const u of [-0.55, -0.18, 0.18, 0.55]) k.box(slat, cx + u, 1.75, z + out * 0.18, u === 0.55 || u === -0.55 ? 0.09 : 0.035, 2.6, 0.06);
        for (let j = 0; j <= 5; j++) k.box(slat, cx, 0.5 + j * 0.5, z + out * 0.18, 1.18, j === 0 || j === 5 ? 0.09 : 0.035, 0.06);
      }
    // the doors: two leaves of dark glass in a lacquer frame, with a brass bar on each
    const glass = mat(0x120d0b, 0.12, 0.35);
    const brass = mat(0xd4a640, 0.3, 0.85);
    for (const s of [-1, 1]) {
      k.box(lacquer, x + s * 1.22, 1.5, z + out * 0.24, 0.2, 3, 0.26);
      k.box(glass, x + s * 0.56, 1.36, z + out * 0.17, 1.08, 2.7, 0.06);
      k.box(brass, x + s * 0.12, 1.25, z + out * 0.25, 0.04, 1.1, 0.05);
    }
    k.box(lacquer, x, 3.02, z + out * 0.26, 3, 0.2, 0.34);
    k.box(lacquer, x, 2.78, z + out * 0.22, 2.64, 0.08, 0.22);
    // a stone trough on each side with a pine clipped into clouds
    const needles = mat(0x24452c, 0.95);
    const bark = mat(0x4a3324, 0.95);
    for (const s of [-1, 1]) {
      const tx = x + s * (W / 2 - 0.75);
      k.box(stone, tx, 0.24, z + out * 0.85, 1.3, 0.48, 0.8);
      k.box(bark, tx, 0.5, z + out * 0.85, 1.14, 0.05, 0.64);
      const trunk = mesh(new THREE.CylinderGeometry(0.045, 0.08, 1.15, 7), bark, tx, 1.02, z + out * 0.85);
      trunk.rotation.z = s * 0.16;
      b.add(trunk);
      for (const [dx, y, r] of [[-0.3, 1.05, 0.36], [0.24, 1.32, 0.33], [-0.08, 1.66, 0.38]] as const) {
        const cloud = mesh(new THREE.SphereGeometry(r, 12, 8), needles, tx + s * dx, y, z + out * 0.85);
        cloud.scale.set(1, 0.42, 0.85);
        b.add(cloud);
      }
      b.collider(tx - 0.65, tx + 0.65, Math.min(z + out * 0.45, z + out * 1.25), Math.max(z + out * 0.45, z + out * 1.25), 0, 0.5, true);
    }
    k.flush(b.root, true);
    b.add(neonSign('MIZUMI', '#1d1512', '#ffd9a0', 4.4, 0.95, 'JAPANESE  •  ON THE LAKE', 0.1), x, 3.72, z + out * 0.2, out > 0 ? 0 : Math.PI);
    b.light(0xffcf94, 9, 9, x, 3.1, z + out * 2.6, 0);
    b.shopSpots.push({ kind: 'store', position: new THREE.Vector3(x, 0, z + out * 1.4), radius: 2.2, label: 'Mizumi', hint: 'omakase, teppan and sake by the lake', catalog: 'ec-mizumi' });
  };
}
