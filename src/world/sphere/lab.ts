import * as THREE from 'three';
import type { WorldBuilder } from '../builder';
import { buildBase } from './base';
import { buildSkin } from './skin';
import { FT, REAL_CENTRE, SHELL, m, shellRadiusAt } from './spec';

/**
 * The Sphere lab: `?sphere=lab` (dev builds and the Game check's build only, never the live one) builds the true-size Sphere on its own,
 * at its real position on the real-scale map (792, -1162), on empty ground, so every slice of the rebuild can be built and looked at
 * without moving Koval Ln (the squeezed map cannot hold a 516 ft dome: see sphere-rebuild-plan.md section 10). It adds no menu entry and no
 * portal; you only get there with the flag.
 *
 * Slice S0 puts only the scaffold here: the ground, the shell's outline at its true size, the base ring, the compass posts and the
 * loader's distances drawn on the ground. S1 onward replace the outline with the real thing.
 */

/** The flag is honoured in dev and check builds only: in the live build this is a constant `false` and the lab is dropped from the bundle. */
export function labRequested(): boolean {
  if (!(import.meta.env.DEV || import.meta.env.MODE === 'check')) return false;
  return new URLSearchParams(location.search).get('sphere') === 'lab';
}

export interface SphereLab {
  /** Where Lou starts in the lab (west of the dome, facing it). */
  spawn: THREE.Vector3;
  yaw: number;
  /** The dome's centre on the ground (game metres). */
  centre: THREE.Vector3;
}

const ring = (r: number, y: number, n = 128): number[] => {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    out.push(Math.cos(a0) * r, y, Math.sin(a0) * r, Math.cos(a1) * r, y, Math.sin(a1) * r);
  }
  return out;
};

export function buildSphereLab(b: WorldBuilder): SphereLab {
  const cx = REAL_CENTRE.x;
  const cz = REAL_CENTRE.z;
  const centre = new THREE.Vector3(cx, 0, cz);

  // The ground: plain asphalt-grey, a kilometre across, far past the loader's street radius (0.3 mile, 1,584 ft = 483 m).
  b.floor(cx, cz, 1400, 1400, new THREE.MeshStandardMaterial({ color: 0x55575a, roughness: 0.95, metalness: 0 }), 0.03);

  // The scaffold lines: the shell's outline at its true size (the widest ring, the skin's lower edge, the top, eight meridians),
  // then rings on the ground at the loader's distances (500 ft interior, 0.3 mile street).
  const pts: number[] = [];
  const ringAt = (y: number): void => {
    pts.push(...ring(m(shellRadiusAt(y)), m(y)));
  };
  ringAt(SHELL.centreY); // the widest ring, 516 ft across
  ringAt(SHELL.skinFromY); // where the LED skin starts
  ringAt(250);
  ringAt(330);
  pts.push(...ring(m(SHELL.baseWallR), 0.05)); // the base wall on the ground
  pts.push(...ring(m(SHELL.apronR), 0.05)); // the OSM building outline
  const R = m(SHELL.R);
  const cy = m(SHELL.centreY);
  const lo = Math.asin((SHELL.centreY - SHELL.skinFromY) / SHELL.R);
  for (let k = 0; k < 8; k++) {
    const az = (k / 8) * Math.PI;
    const steps = 48;
    for (let i = 0; i < steps; i++) {
      const p = (t: number): [number, number, number] => {
        const e = -lo + t * (Math.PI + 2 * lo); // from the lower edge, over the top, down the other side
        const rr = R * Math.cos(e);
        return [Math.cos(az) * rr, cy + R * Math.sin(e), Math.sin(az) * rr];
      };
      const a = p(i / steps);
      const c = p((i + 1) / steps);
      pts.push(...a, ...c);
    }
  }
  const groundRings: number[] = [...ring(500 * FT, 0.06, 96), ...ring(1584 * FT, 0.06, 192)];
  const line = (arr: number[], color: number): THREE.LineSegments => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color }));
    l.position.set(cx, 0, cz);
    l.frustumCulled = false;
    l.userData.lab = 'scaffold';
    b.scene.add(l);
    return l;
  };
  // the real shell (S1): the skin and its base; `?sphere=lab&wire` draws the spec's outline over it
  const debug = { show: -1 };
  buildSkin(b, cx, cz, debug);
  buildBase(b, cx, cz);
  if (new URLSearchParams(location.search).has('wire')) line(pts, 0x66e0ff);
  line(groundRings, 0xffd24a);

  // Compass posts 700 ft from the centre (so a screenshot's north/east can be read off), the loader's interior radius in yellow.
  const post = (dx: number, dz: number, color: number): void => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6, 0.6), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6 }));
    p.position.set(cx + dx * 700 * FT, 3, cz + dz * 700 * FT);
    p.userData.lab = 'scaffold';
    b.scene.add(p);
  };
  post(1, 0, 0xff4040); // east red
  post(-1, 0, 0xffffff); // west white
  post(0, 1, 0x40ff60); // south green
  post(0, -1, 0x4080ff); // north blue

  b.zone('Sphere lab', cx - 500, cx + 500, cz - 500, cz + 500);
  // for the lab runner (scripts/sphere-lab.mjs) and the likeness rig (tools/sphere-likeness.mjs): where the dome stands
  // (`show` pins one of the skin's exterior shows: 0 eye, 1 Earth, 2 Oz, 3 Moon, 4 ball, 5 cat, 6 Orbi, 7 fireworks; -1 lets the cycle run)
  (window as unknown as { __sphereLab?: unknown }).__sphereLab = { centre: [cx, cz], debug };

  return { spawn: new THREE.Vector3(cx - 130, 0.3, cz), yaw: Math.PI / 2, centre };
}
