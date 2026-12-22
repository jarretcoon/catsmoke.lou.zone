// What stands around the tower's foot: the casino, the mapped theatre blocks, glass roofs and domes, the little Italian lakeside houses with
// their lit windows and two restaurant names, and the cypresses and pines along the shore.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { lid, lit, local, mesh, picture, slab, solid, std, walls } from './heroBellagioKit.ts';
import { BASE, BASE_HEIGHT, LAKE, ORIGIN, PARTS } from './heroBellagioPlan.ts';
import { facade } from './heroBellagioTower.ts';

/** The westmost point of the lake between two z (world), which is where the houses on the shore can stand. */
export function westShore(z0: number, z1: number): number {
  let east = -Infinity;
  for (let z = z0; z <= z1; z += 1) {
    let west = Infinity;
    for (let i = 0; i < LAKE.length; i++) {
      const [ax, az] = LAKE[i];
      const [cx, cz] = LAKE[(i + 1) % LAKE.length];
      if (az > z === cz > z) continue;
      west = Math.min(west, ax + ((z - az) * (cx - ax)) / (cz - az));
    }
    if (west !== Infinity) east = Math.max(east, west);
  }
  return east;
}

/** The lakeside houses from north to south: their span along z, height, wall colour and name. */
export const HOUSES: ReadonlyArray<{ z0: number; z1: number; height: number; wall: string; name: string }> = [
  { z0: 148, z1: 166, height: 13, wall: '#e4bd8e', name: '' },
  { z0: 170, z1: 186, height: 15, wall: '#d99c84', name: 'LAGO' },
  { z0: 191, z1: 206, height: 12, wall: '#ead6a8', name: '' },
  { z0: 214, z1: 232, height: 14, wall: '#e0a988', name: '' },
  { z0: 239, z1: 256, height: 12, wall: '#ead2a0', name: '' },
  { z0: 262, z1: 278, height: 15, wall: '#d8a188', name: 'JASMINE' },
];

export function* buildBase(b: DistrictBuilder): Generator<string> {
  const x = (wx: number) => wx - ORIGIN.x;
  const z = (wz: number) => wz - ORIGIN.z;
  const front = facade(b, '#dcb690', '#7d5c3c', 0.9, true, 0.35);
  const block = facade(b, '#d9c29a', '#6e5636', 0.7, false, 0.12);
  const terracotta = std(b, { color: 0xa8674a, roughness: 0.9 });
  const tan = std(b, { color: 0xa9977a, roughness: 0.95 });
  const glass = std(b, { color: 0x6f9a93, roughness: 0.25, metalness: 0.5 });
  const verdigris = std(b, { color: 0x86b3a0, roughness: 0.6, metalness: 0.2 });
  const cream = lit(b, { color: 0xe9dcb8, emissive: 0xb98f50, roughness: 0.85 }, 0, 0.45);

  const casino = local(BASE);
  walls(b, casino, 0, BASE_HEIGHT, front, 4, 5);
  lid(b, casino, BASE_HEIGHT, tan);
  solid(b, casino, 0, BASE_HEIGHT);
  yield 'casino';

  for (const part of PARTS) {
    const pts = local(part.ring);
    const h = Math.max(BASE_HEIGHT + 2, part.levels * 3.6);
    const glassRoof = part.id === 'way/114718351' || part.id === 'way/114714407';
    walls(b, pts, BASE_HEIGHT, h, glassRoof ? glass : block, 4, 3.6);
    lid(b, pts, h, glassRoof ? glass : terracotta);
    const xs = pts.map((p) => p.x);
    const zs = pts.map((p) => p.y);
    const w = Math.max(...xs) - Math.min(...xs);
    const d = Math.max(...zs) - Math.min(...zs);
    const mx = (Math.max(...xs) + Math.min(...xs)) / 2;
    const mz = (Math.max(...zs) + Math.min(...zs)) / 2;
    if (part.round && Math.max(w, d) < 45) {
      const r = Math.min(w, d) * 0.26;
      mesh(b, new THREE.CylinderGeometry(r * 1.1, r * 1.1, 1.8, 16), cream, mx, h + 0.9, mz);
      mesh(b, new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), verdigris, mx, h + 1.8, mz);
    }
    // the Conservatory's glass pyramid
    if (part.id === 'way/114718351') {
      const cap = mesh(b, new THREE.ConeGeometry(0.707, 1, 4), glass, mx, h + 4, mz);
      cap.rotation.y = Math.PI / 4;
      cap.scale.set(w * 0.9, 8, d * 0.9);
    }
  }
  yield 'casino parts';

  // one painted front for all the houses, tinted to each one's colour, rather than a picture apiece
  const painted = facade(b, '#ffffff', '#7a5236', 1.0, true, 0.6);
  for (const house of HOUSES) {
    const east = westShore(house.z0, house.z1) + 1.5;
    const x0 = x(east - 12);
    const x1 = x(east);
    const z0 = z(house.z0);
    const z1 = z(house.z1);
    const wall = lit(b, { map: painted.map, emissiveMap: painted.emissiveMap, color: house.wall, roughness: 0.85 }, 0, 1.0);
    walls(b, local([[east - 12, house.z0], [east, house.z0], [east, house.z1], [east - 12, house.z1]]), 0, house.height, wall, 3.2, 4.2);
    slab(b, x0 - 0.5, x1 + 0.6, house.height, house.height + 0.6, z0 - 0.6, z1 + 0.6, cream);
    // a low hipped tile roof with a lantern on top
    const hip = mesh(b, new THREE.ConeGeometry(0.707, 1, 4), terracotta, (x0 + x1) / 2, house.height + 2.4, (z0 + z1) / 2);
    hip.rotation.y = Math.PI / 4;
    hip.scale.set(x1 - x0 + 1, 3.6, z1 - z0 + 1);
    mesh(b, new THREE.CylinderGeometry(1.1, 1.2, 2.2, 8), cream, (x0 + x1) / 2, house.height + 4.6, (z0 + z1) / 2);
    mesh(b, new THREE.SphereGeometry(1.15, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), glass, (x0 + x1) / 2, house.height + 5.7, (z0 + z1) / 2);
    solid(b, local([[east - 12, house.z0], [east, house.z0], [east, house.z1], [east - 12, house.z1]]), 0, house.height, 3);
    if (house.name) {
      const paint = (ground: string, ink: string) =>
        picture(
          b,
          256,
          48,
          (g) => {
            g.fillStyle = ground;
            g.fillRect(0, 0, 256, 48);
            g.fillStyle = ink;
            g.font = '600 32px Georgia, serif';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(house.name, 128, 26, 240);
          },
          false,
        );
      const sign = lit(b, { map: paint('#3a2a22', '#f2e6c4'), emissiveMap: paint('#1c120c', '#fff0c0'), roughness: 0.8 }, 0.05, 1.3);
      const plate = mesh(b, new THREE.PlaneGeometry(9, 1.7), sign, x1 + 0.15, 4.7, (z0 + z1) / 2);
      plate.rotation.y = Math.PI / 2;
    }
  }
  yield 'lake houses';

  // cypresses and umbrella pines in front of the houses' flanks and along the south promenade
  const bark = std(b, { color: 0x4a3626, roughness: 1 });
  const dark = std(b, { color: 0x2c4429, roughness: 1 });
  const pine = std(b, { color: 0x3d5a2e, roughness: 1 });
  const cypress = (wx: number, wz: number, h: number) => mesh(b, new THREE.ConeGeometry(h * 0.11, h, 7), dark, x(wx), h / 2, z(wz));
  const umbrella = (wx: number, wz: number, h: number) => {
    mesh(b, new THREE.CylinderGeometry(0.3, 0.45, h, 6), bark, x(wx), h / 2, z(wz));
    mesh(b, new THREE.SphereGeometry(h * 0.42, 9, 6), pine, x(wx), h, z(wz)).scale.y = 0.55;
  };
  for (let i = 0; i < HOUSES.length - 1; i++) {
    const gap0 = HOUSES[i].z1;
    const gap1 = HOUSES[i + 1].z0;
    const east = westShore(gap0, gap1) - 2;
    for (let wz = gap0 + 1.5; wz < gap1; wz += 3) {
      cypress(east - b.rand() * 6, wz, 8 + b.rand() * 6);
      umbrella(east - 8 - b.rand() * 6, wz + 1, 7 + b.rand() * 4);
    }
  }
  for (let wz = 286; wz < 390; wz += 7) {
    const east = westShore(wz, wz + 1) - 5;
    if (!Number.isFinite(east)) continue;
    umbrella(east - b.rand() * 4, wz, 7 + b.rand() * 4);
    cypress(east - 9 - b.rand() * 8, wz + 3, 9 + b.rand() * 6);
  }
  yield 'trees';
}
