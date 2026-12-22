// The Sphere's three ways in for the public (heroSphere.district.ts): a dark steel surround in the pale base wall, a thin canopy with a line of light, the
// entry's name over it, and six leaves of glass that stay shut until the inside is there (its own leaves slide: src/world/sphere/inside/build.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { DOORS, DOOR_H, FRONT, WALL_IN, WALL_OUT } from '../world/sphere/inside/plan.ts';
import { sphereInside } from '../world/sphere/inside/state.ts';
import { Pile, board, glowing, solid } from './heroNynyKit.ts';

/** The openings in the base wall: bearing (radians from east toward south), half the width, the height (m). */
export const ENTRIES: ReadonlyArray<{ a: number; half: number; h: number }> = DOORS.map((d) => ({ a: FRONT + d.phi, half: d.half, h: DOOR_H }));

export function sphereEntries(b: DistrictBuilder, cx: number, cz: number, y0: number): void {
  const steel = new Pile();
  const white = new Pile();
  const line = new Pile();
  const shut = new THREE.Group();
  shut.name = 'sphere-doors-shut';
  const pane = b.res.material(new THREE.MeshStandardMaterial({ color: 0x0b141f, roughness: 0.08, metalness: 0.4, emissive: 0x17406a, emissiveIntensity: 0.35 }));
  const rail = solid(b, 0x43464c, 0.4, 0.6);
  const leaf = b.res.geometry(new THREE.PlaneGeometry(1.3, DOOR_H - 0.16));
  const stile = b.res.geometry(new THREE.BoxGeometry(0.08, DOOR_H, 0.06));
  const bar = b.res.geometry(new THREE.BoxGeometry(1.4, 0.1, 0.06));
  DOORS.forEach((d, i) => {
    const a = FRONT + d.phi;
    const yaw = Math.atan2(Math.cos(a), Math.sin(a));
    /** `u` along the wall, `r` out from the axis. */
    const at = (u: number, r: number): [number, number] => [cx + Math.cos(a) * r + Math.cos(yaw) * u, cz + Math.sin(a) * r - Math.sin(yaw) * u];
    const put = (pile: Pile, u: number, r: number, y: number, w: number, h: number, depth: number): void => {
      const [x, z] = at(u, r);
      pile.add(new THREE.BoxGeometry(w, h, depth), x, y0 + y, z, 0, yaw);
    };
    const f = WALL_OUT;
    for (const s of [-1, 1]) {
      put(steel, s * (d.half + 0.18), f - 0.2, 1.95, 0.42, 3.9, 1.1);
      put(line, s * (d.half + 0.18), f + 0.37, 1.9, 0.07, 3.5, 0.04);
    }
    put(steel, 0, f - 0.1, DOOR_H + 0.56, d.half * 2 + 0.78, 1.12, 1.2);
    // the canopy and the line of light along its edge
    put(white, 0, f + 1.3, 4.1, d.half * 2 + 3, 0.16, 3.2);
    put(line, 0, f + 2.92, 4.1, d.half * 2 + 2.9, 0.07, 0.05);
    put(line, 0, f + 1.3, 4.0, d.half * 2 + 1.6, 0.03, 0.12);
    const [sx, sz] = at(0, f + 0.52);
    board(b, 5.4, 0.8, sx, y0 + DOOR_H + 0.62, sz, yaw, 90, (c, W, H) => {
      c.fillStyle = '#0a0b0e';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${H * 0.62}px Arial, sans-serif`;
      c.fillText(d.sign, W / 2, H * 0.54, W * 0.94);
    }, 1.1).name = `sphere-entry-${i}`;
    for (let k = 0; k < 6; k++) {
      const [x, z] = at((k - 2.5) * 1.4, WALL_IN + 0.35);
      const p = new THREE.Mesh(leaf, pane);
      p.position.set(x, y0 + DOOR_H / 2, z);
      p.rotation.y = yaw;
      shut.add(p);
      for (const [geo, u, y] of [[stile, (k - 3) * 1.4 + 0.04, DOOR_H / 2], [stile, (k - 2) * 1.4 - 0.04, DOOR_H / 2], [bar, (k - 2.5) * 1.4, 0.05], [bar, (k - 2.5) * 1.4, 1.02]] as const) {
        const [qx, qz] = at(u, WALL_IN + 0.38);
        const q = new THREE.Mesh(geo, rail);
        q.position.set(qx, y0 + y, qz);
        q.rotation.y = yaw;
        shut.add(q);
      }
    }
  });
  steel.mesh(b, solid(b, 0x2a2c31, 0.5, 0.5), true);
  white.mesh(b, solid(b, 0xd6d8da, 0.6), true);
  line.mesh(b, glowing(b, 0xf2f6ff, 0xcfe6ff, 2.4, 0.4));
  b.scene.add(shut);
  b.every(() => {
    shut.visible = !sphereInside.open;
  });
}
