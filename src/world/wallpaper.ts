// The wallpaper over the wainscot of every casino: one damask in greys, tinted by each house's own wall colour, and the picture mouldings laid over it.
import * as THREE from 'three';
import { tileUV, vcMat } from './interiorKit';
import type { Kit } from './interiorKit';
import { canvasTex } from './themedKit';

/** Metres one tile of the pattern covers. */
const TILE = 1.5;
let paper: THREE.MeshStandardMaterial | null = null;

function material(): THREE.MeshStandardMaterial {
  if (paper) return paper;
  const map = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#fbfbfb';
    c.fillRect(0, 0, w, h);
    // a sprig: a bud with two pairs of curling leaves on a stem
    const sprig = (x: number, y: number, s: number) => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.beginPath();
      c.moveTo(0, -46);
      c.bezierCurveTo(20, -26, 16, -8, 0, 2);
      c.bezierCurveTo(-16, -8, -20, -26, 0, -46);
      c.fill();
      for (const m of [-1, 1]) for (const [y0, r] of [[4, 1], [24, 0.72]]) {
        c.beginPath();
        c.moveTo(0, y0 + 10 * r);
        c.bezierCurveTo(m * 14 * r, y0 + 8 * r, m * 40 * r, y0 - 4 * r, m * 34 * r, y0 - 30 * r);
        c.bezierCurveTo(m * 28 * r, y0 - 14 * r, m * 12 * r, y0 - 10 * r, 0, y0);
        c.fill();
      }
      c.fillRect(-2, 0, 4, 50);
      c.restore();
    };
    c.fillStyle = '#d6d6d6';
    for (const [x, y] of [[64, 66], [192, 194]]) for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) sprig(x + dx, y + dy, 1);
    // the net between them
    c.strokeStyle = '#dedede';
    c.lineWidth = 3;
    for (const [x, y] of [[64, 66], [192, 194]]) for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
      c.beginPath();
      c.moveTo(x + dx, y + dy - 84);
      c.bezierCurveTo(x + dx + 20, y + dy - 60, x + dx + 62, y + dy - 44, x + dx + 62, y + dy);
      c.bezierCurveTo(x + dx + 62, y + dy + 44, x + dx + 20, y + dy + 60, x + dx, y + dy + 84);
      c.bezierCurveTo(x + dx - 20, y + dy + 60, x + dx - 62, y + dy + 44, x + dx - 62, y + dy);
      c.bezierCurveTo(x + dx - 62, y + dy - 44, x + dx - 20, y + dy - 60, x + dx, y + dy - 84);
      c.stroke();
    }
  }, true);
  return (paper = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.85 }));
}

/** Papers a wall `len` long from `y0` to `y1`, in the kit's own frame (the wall's face is z 0, the room in front of it). */
export function papered(k: Kit, color: number, len: number, y0: number, y1: number, z: number): void {
  k.add(tileUV(new THREE.PlaneGeometry(len, y1 - y0), len / TILE, (y1 - y0) / TILE), material(), color, 0, (y0 + y1) / 2, z);
}

/** A frame of moulding, `w` by `h`, round the kit's x 0 at height `y`. */
export function moulding(k: Kit, color: number, w: number, h: number, y: number, z: number): void {
  const m = vcMat(0.45, 0.4);
  for (const s of [-1, 1]) {
    k.box(m, color, 0, y + (s * h) / 2, z, w + 0.07, 0.07, 0.05);
    k.box(m, color, (s * w) / 2, y, z, 0.07, h, 0.05);
  }
}
