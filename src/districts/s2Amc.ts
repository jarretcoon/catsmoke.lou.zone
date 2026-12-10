// S2-D9: the front of AMC Town Square 18, built from the entrance photo (references S2/amc-town-square-18/07): a wall of fine horizontal aluminium louvres over a dark mesh, white mullions,
// a row of glass doors with white frames under the flat canopy (the glass band and canopy are s2Entrances.ts), poster cases beside the doors, and at each side a tall tower of coloured glass panels
// (orange, blue, green, red) behind white frames. The red "amc" letters are the sign atlas's. Boxes only, no picture: five materials, about 90 boxes. Estimates: the heights of the stacks and the order of
// the colours are read off one photo.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { adopt } from './s1Welcome.ts';
import type { PlacedSign } from './s2Places.ts';

const LEFT = [0xf0661f, 0x2a86d6, 0xf0661f, 0x2a86d6, 0xf0661f, 0x2a86d6] as const;
const RIGHT = [0xe5322d, 0x4caf50, 0x2a86d6, 0xf0661f, 0x4caf50, 0x2a86d6] as const;
const POSTERS = [0x6a3a2c, 0x2b4a63, 0x8a5a2a, 0x3a3a52, 0x7a2f3a, 0x2f5a4a] as const;

/** Plants the front of the AMC from its placed sign (world metres); `origin` is the district's. Returns the boxes made (0 when there is no AMC sign here). */
export function plantAmc(b: DistrictBuilder, sign: PlacedSign | undefined, origin: { x: number; z: number }): number {
  if (!sign || !sign.door) return 0;
  const mg = new Merger();
  const mat = (color: number, rough = 0.5, metal = 0, glow = 0): THREE.MeshStandardMaterial => {
    const m = b.res.material(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: glow ? color : 0x000000, emissiveIntensity: 0 }));
    if (glow) b.nightGlow(m, 0, glow);
    return m;
  };
  const fin = mat(0xe9ecee, 0.35, 0.6);
  const white = mat(0xf2f2f0, 0.6);
  const frame = mat(0x4a4f55, 0.5, 0.5);
  const mesh = mat(0x59606a, 0.8, 0.2);
  const glassPanels = [...new Set([...LEFT, ...RIGHT])].map((c) => [c, mat(c, 0.25, 0.2, 0.35)] as const);
  const panelOf = (c: number): THREE.Material => glassPanels.find((p) => p[0] === c)![1];
  const poster = POSTERS.map((c) => mat(c, 0.6, 0, 0.5));
  const ry = Math.atan2(sign.nx, sign.nz);
  const tx = Math.cos(ry);
  const tz = -Math.sin(ry);
  const cx = sign.door.x - origin.x;
  const cz = sign.door.z - origin.z;
  const at = (u: number, v: number): [number, number] => [cx + tx * u + sign.nx * v, cz + tz * u + sign.nz * v];
  const box = (m: THREE.Material, u: number, y0: number, v: number, w: number, h: number, d: number): void => {
    const [x, z] = at(u, v);
    mg.box(m, x, y0 + h / 2, z, w, h, d, ry, false);
  };
  const half = sign.door.w / 2;
  const H = 12.6;
  // the louvres: a fin every 0.42 m across the entrance bay and its shoulders, between the canopy and the parapet, with white mullions every 1.6 m
  const span = sign.door.w + 8;
  box(mesh, 0, sign.door.h + 0.35, 0.0, span, H - sign.door.h - 0.35, 0.12);
  for (let y = sign.door.h + 0.4; y < H; y += 0.42) box(fin, 0, y, 0.0, span, 0.07, 0.2);
  for (let u = -span / 2; u <= span / 2 + 0.01; u += 1.6) box(white, u, sign.door.h + 0.3, 0.02, 0.08, H - sign.door.h - 0.3, 0.12);
  // the glass doors under the canopy: white uprights every 1.6 m and a transom, in front of the glass band
  for (let u = -half; u <= half + 0.01; u += 1.6) box(white, u, 0.1, 0.34, 0.1, sign.door.h - 0.1, 0.1);
  box(white, 0, sign.door.h * 0.62, 0.34, sign.door.w, 0.08, 0.1);
  box(frame, 0, sign.door.h - 0.15, 0.34, sign.door.w, 0.15, 0.12);
  // poster cases on the wall beside the doors, in six muted colours (lit boxes)
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1;
    const k = i % 3;
    box(poster[i], side * (half + 1.2 + k * 1.5), 1.1, 0.14, 1.1, 1.6, 0.12);
    box(frame, side * (half + 1.2 + k * 1.5), 1.0, 0.1, 1.24, 0.1, 0.1);
    box(frame, side * (half + 1.2 + k * 1.5), 2.7, 0.1, 1.24, 0.1, 0.1);
  }
  // the colour towers at both ends: stacks of glass panels 2 m high in white frames, proud of the wall
  for (const [side, cols] of [[-1, LEFT], [1, RIGHT]] as const) {
    const u0 = side * (half + 6.2);
    const w = 4.6;
    cols.forEach((c, i) => {
      const y = i * 2.15;
      box(panelOf(c), u0, y + 0.1, 0.55, w - 0.2, 2.0, 0.22);
      box(white, u0, y, 0.45, w, 0.1, 0.5);
    });
    box(white, u0 - w / 2, 0, 0.45, 0.14, cols.length * 2.15, 0.5);
    box(white, u0 + w / 2, 0, 0.45, 0.14, cols.length * 2.15, 0.5);
    box(white, u0, cols.length * 2.15, 0.45, w + 0.2, 0.2, 0.55);
  }
  adopt(b, mg.flush(b));
  return 1;
}
