// Small helpers the Luxor files share: district-owned canvas pictures and materials, and geometry placement.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { sharpPicture } from './facadePaint.ts';

export type Ctx = CanvasRenderingContext2D;

/** A repeating picture the district owns (freed on unload). */
export function picture(b: DistrictBuilder, w: number, h: number, paint: (g: Ctx) => void, repeat = true, sharp = 1): THREE.CanvasTexture {
  if (sharp > 1) {
    const fine = sharpPicture(b, w, h, paint, sharp);
    if (repeat) fine.wrapS = fine.wrapT = THREE.RepeatWrapping;
    return fine;
  }
  const c = b.res.canvas(w, h);
  paint(c.getContext('2d') as Ctx);
  const t = b.res.texture(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export const std = (b: DistrictBuilder, p: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => b.res.material(new THREE.MeshStandardMaterial(p));

/** Adds a mesh that casts and takes shadows. */
export function mesh(b: DistrictBuilder, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const o = new THREE.Mesh(b.res.geometry(g), m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  b.root.add(o);
  return o;
}

/** A box given by its edges. */
export function slab(b: DistrictBuilder, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material): THREE.Mesh {
  return mesh(b, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

/**
 * Replaces a geometry's UVs with metres over a picture: along the face (x or z, whichever the face spans) by `su`, up (y, or z on flat faces) by `sv`.
 * Positions are local metres, so the numbers stay small (no precision loss far from the world origin).
 */
export function metreUv(g: THREE.BufferGeometry, su: number, sv: number): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    if (ay > ax && ay > az) uv.setXY(i, p.getX(i) / su, p.getZ(i) / sv);
    else uv.setXY(i, (ax > az ? p.getZ(i) : p.getX(i)) / su, p.getY(i) / sv);
  }
  return g;
}

/** A material that glows at night: its picture (or colour) is also its emissive one. */
export function lit(b: DistrictBuilder, p: THREE.MeshStandardMaterialParameters, day: number, night: number): THREE.MeshStandardMaterial {
  const m = std(b, { emissive: 0xffffff, ...p });
  m.emissiveIntensity = day;
  b.nightGlow(m, day, night);
  return m;
}
