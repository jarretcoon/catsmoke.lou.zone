import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { paintMedallion } from './caesarsFront';
import { flushKit } from './frontKit';
import { Kit, vcMat } from './interiorKit';
import { letterFace, placed } from './signKit';

/*
 * Caesars Palace's tower crowns (north-b, slice 4). The Palace Tower already wears its red name and
 * pediment (caesarsFront.ts). These are the other two blocks behind it, dressed after the real ones
 * (reference/caesars-front/01): a pediment and the gold medallion on the top, and a row of cream
 * pilasters up the face so they stop reading as plain window grids from the Boulevard.
 *  - the 18 m-wide block at x −128, z −104 shows its east face to the Strip;
 *  - the block at x −152, z −40 shows its south face to Flamingo Rd.
 */

const CREAM = () => vcMat(0.6);
const GOLD = () => vcMat(0.3, 0.8);

/** A pediment prism facing ±z: base w, rise h, depth d, sitting on y = 0. */
function pedimentGeo(w: number, h: number, d: number): THREE.BufferGeometry {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}

/** One face of a tower: pilasters up the face, a gold fillet, a pediment cap and the medallion (facing +x, or +z when `south`). */
function face(b: WorldBuilder, k: Kit, o: { cx: number; cz: number; faceAt: number; width: number; y0: number; y1: number; medalY: number; south?: boolean }): void {
  const S = !!o.south;
  // local frame: u runs along the face, n is the outward distance from the wall
  const at = (u: number, n: number, y: number): [number, number, number] => (S ? [o.cx + u, y, o.faceAt + n] : [o.faceAt + n, y, o.cz + u]);
  const dims = (along: number, out: number, h: number): [number, number, number] => (S ? [along, h, out] : [out, h, along]);
  const rise = o.y1 - o.y0;
  const n = Math.max(3, Math.round(o.width / 3.2));
  for (let i = 0; i <= n; i++) {
    const u = -o.width / 2 + 0.6 + ((o.width - 1.2) * i) / n;
    const [x, y, z] = at(u, 0.3, o.y0 + rise / 2);
    const [w, h, d] = dims(0.7, 0.6, rise);
    k.box(CREAM(), 0xf0e6d0, x, y, z, w, h, d);
    // gold capital
    const [cx, cy, cz] = at(u, 0.32, o.y1 - 0.2);
    const [cw, ch, cd] = dims(1.0, 0.8, 0.4);
    k.box(GOLD(), 0xd9a93e, cx, cy, cz, cw, ch, cd);
  }
  // gold fillet and a cream cornice under the pediment
  const [fx, fy, fz] = at(0, 0.45, o.y1 + 0.2);
  const [fw, fh, fd] = dims(o.width + 0.4, 1.0, 0.4);
  k.box(CREAM(), 0xf6f0e2, fx, fy, fz, fw, fh, fd);
  const [gx, gy, gz] = at(0, 0.5, o.y1 + 0.52);
  const [gw, gh, gd] = dims(o.width + 0.5, 1.1, 0.12);
  k.box(GOLD(), 0xd9a93e, gx, gy, gz, gw, gh, gd);
  // the pediment
  const [px, py, pz] = at(0, 0.3, o.y1 + 0.4);
  k.add(pedimentGeo(o.width + 0.4, 2.6, 1.4), CREAM(), 0xf6f0e2, px, py, pz, S ? 0 : Math.PI / 2);
  // the gold medallion on the face and a laurel ring round it
  const [mx, my, mz] = at(0, 0.64, o.medalY);
  b.add(placed(letterFace(b, 3.2, 3.2, (ctx, w, h) => paintMedallion(ctx, w, h)), mx, my, mz, S ? 0 : Math.PI / 2));
}

export function buildCaesarsTowers(b: WorldBuilder): void {
  const k = new Kit();
  // the 18 m-wide block behind the plaza, facing the Strip (a portico pediment on its lower body; the upper section sets back behind it)
  face(b, k, { cx: -128, cz: -104, faceAt: -105, width: 14, y0: 6, y1: 30.4, medalY: 26 });
  // the block beside the Palace Tower, showing its south face to Flamingo Rd
  face(b, k, { cx: -152, cz: -40, faceAt: -23, width: 12, y0: 6, y1: 29.4, medalY: 25, south: true });
  flushKit(b, k);
}
