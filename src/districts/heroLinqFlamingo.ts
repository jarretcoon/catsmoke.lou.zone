// The Flamingo's own door on the LINQ Promenade, from photographs of 2024 to 2026: pale plaster under ribbed metal, a wide front of tinted glass, a canopy that
// bows out over it with four lines of pink neon, the name in pink letters full of bulbs, and a giant flamingo at each end. The way in is the door to the
// hotel's garden (insideFlamingoGarden.district.ts).
import * as THREE from 'three';
import { statue } from '../world/flamingoBirds.ts';
import { block, paint, X, Z } from './heroLinqKit.ts';
import type { LinqKit } from './heroLinqKit.ts';
import { picture } from './heroParisKit.ts';
import { flamingoName, hang, letterFace, placed, putUp } from './signLetters.ts';

const [WEST, EAST] = [91.3, 112.7];
/** The wall the glass stands in; the square is north of it. */
const FACE = -274;
const GLASS = { x0: 95.2, x1: 109.2, h: 5.9 };
const CANOPY = { y0: 6.1, y1: 7.5 };
/** How far the canopy reaches out at `x`. */
const bow = (x: number): number => {
  const s = (x - (WEST + EAST) / 2) / ((EAST - WEST) / 2);
  return 0.45 + 2.5 * (1 - s * s);
};

/** A strip along the canopy's bow from `y0` to `y1`, `off` in front of it. Flat ones (y0 = y1) reach from the wall to the bow. */
function strip(y0: number, y1: number, off: number, up = 0): THREE.BufferGeometry {
  const n = 28;
  const pos: number[] = [];
  const nor: number[] = [];
  for (let i = 0; i < n; i++) {
    const [a, c] = [i, i + 1].map((j) => WEST + 0.2 + ((EAST - WEST - 0.4) * j) / n);
    const [za, zc] = [a, c].map((x) => Z(FACE - bow(x) - off));
    // seen from the north, east is on the left
    const quad = up ? [[a, y0, Z(FACE)], [c, y0, Z(FACE)], [c, y0, zc], [a, y0, za]] : [[c, y0, zc], [a, y0, za], [a, y1, za], [c, y1, zc]];
    if (up > 0) quad.reverse();
    for (const k of [0, 1, 2, 0, 2, 3]) {
      pos.push(X(quad[k][0]), quad[k][1], quad[k][2]);
      nor.push(0, up, up ? 0 : -1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

export function flamingoDoor(q: LinqKit): void {
  const { b, k, mat } = q;
  const z = Z(FACE);
  // ---- the wall: plaster in big panels, ribbed metal over it
  block(q, mat.plain, 0xd6cfc4, X(WEST), X(EAST), 0, 10.6, z, z + 0.6);
  for (const y of [3.4, 7.9]) k.box(mat.plain, 0xb5ada2, X(102), y, z - 0.01, EAST - WEST, 0.05, 0.03);
  block(q, mat.plain, 0xaeb2b8, X(WEST), X(EAST), 10.6, 13.6, z + 0.1, z + 0.6);
  for (let x = WEST + 0.25; x < EAST; x += 0.5) k.box(mat.plain, 0xc9cdd2, X(x), 12.1, z + 0.06, 0.2, 3, 0.1);
  k.box(mat.plain, 0xe4dfd6, X(102), 10.6, z, EAST - WEST, 0.3, 0.5);
  k.box(mat.plain, 0xe4dfd6, X(102), 13.65, z + 0.2, EAST - WEST, 0.2, 0.6);

  // ---- the glass: bronze, with the warm hall behind it and the square in it
  const map = picture(b, 1024, 448, (g) => {
    const wash = g.createLinearGradient(0, 0, 0, 448);
    for (const [s, c] of [[0, '#5a2a2c'], [0.45, '#8a4038'], [1, '#3a1c20']] as const) wash.addColorStop(s, c);
    g.fillStyle = wash;
    g.fillRect(0, 0, 1024, 448);
    // lamps of the hall in rows, smaller farther in
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 26 - row * 4; i++) {
        g.fillStyle = `rgba(255,${206 - row * 14},${150 - row * 12},${0.85 - row * 0.15})`;
        g.beginPath();
        g.arc(((i + 0.5) / (26 - row * 4)) * 1024, 34 + row * 34 + Math.sin(i * 1.3) * 3, 6 - row, 0, 7);
        g.fill();
      }
    }
    // machines, and people before them
    for (let i = 0; i < 30; i++) {
      const x = i * 35 + 6;
      g.fillStyle = ['#d8508e', '#ffb45a', '#6ac8e0', '#f0e0c0', '#b45ad8'][(i * 7) % 5];
      g.globalAlpha = 0.55;
      g.fillRect(x, 262 + ((i * 13) % 3) * 8, 22, 60);
      g.globalAlpha = 1;
      g.fillStyle = '#2a1418';
      g.fillRect(x - 2, 322, 28, 60);
    }
    for (let i = 0; i < 9; i++) {
      const x = 60 + i * 112 + ((i * 37) % 40);
      g.fillStyle = 'rgba(24,12,18,0.85)';
      g.beginPath();
      g.arc(x, 246, 11, 0, 7);
      g.fill();
      g.fillRect(x - 15, 258, 30, 74);
      g.fillRect(x - 12, 330, 9, 74);
      g.fillRect(x + 3, 330, 9, 74);
    }
    // the square in the glass
    g.fillStyle = 'rgba(190,205,225,0.14)';
    for (const [x, w] of [[0, 90], [240, 60], [330, 190], [700, 80], [820, 130]]) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + w, 0);
      g.lineTo(x + w - 120, 448);
      g.lineTo(x - 120, 448);
      g.fill();
    }
  });
  const wide = GLASS.x1 - GLASS.x0;
  const mid = (GLASS.x0 + GLASS.x1) / 2;
  const glass = paint(b, { map, roughness: 0.6, metalness: 0.1 }, 0.25, 0.8, 1);
  k.add(new THREE.PlaneGeometry(wide, GLASS.h), glass, 0xffffff, X(mid), GLASS.h / 2, z - 0.06, Math.PI);
  for (let i = 0; i <= 8; i++) k.box(mat.metal, 0xe8e8ea, X(GLASS.x0 + (wide * i) / 8), GLASS.h / 2, z - 0.1, i % 8 ? 0.09 : 0.2, GLASS.h, 0.12);
  for (const y of [0.12, 2.7, 4.3, GLASS.h]) k.box(mat.metal, 0xe8e8ea, X(mid), y, z - 0.1, wide, y === GLASS.h ? 0.2 : 0.1, 0.12);

  // ---- the canopy: brushed metal, its pink lines, small lamps under it
  k.add(strip(CANOPY.y0, CANOPY.y1, 0), mat.metal, 0xc4c8ce);
  k.add(strip(CANOPY.y0, CANOPY.y0, 0, -1), mat.plain, 0xf0d8dc);
  k.add(strip(CANOPY.y1, CANOPY.y1, 0, 1), mat.plain, 0xb0b4ba);
  for (let i = 0; i < 4; i++) {
    const y = CANOPY.y0 + 0.2 + i * 0.32;
    k.add(strip(y, y + 0.11, 0.07), mat.glow, 0xf0509a);
    k.add(strip(y - 0.05, y + 0.16, 0.03), mat.plain, 0x8a5068);
  }
  for (let x = WEST + 1.6; x < EAST - 1; x += 1.5) k.box(mat.glow, 0xffe6d0, X(x), CANOPY.y0 - 0.02, Z(FACE - bow(x) * 0.6), 0.22, 0.03, 0.22);

  // ---- the name over it
  const edge = b.res.material(new THREE.MeshStandardMaterial({ color: 0xb02a66, roughness: 0.5 }));
  hang(b, placed(flamingoName(12.6, 4.6, 0.4, 0.09), X(102), 9.5, z - 1.5, Math.PI), letterFace(b, { color: 0xe84a8c, glow: 0xff5a9c, night: 0.92, day: 0.28, bulbs: 0.34 }), edge);
  for (const x of [97.6, 100.6, 103.6, 106.4]) k.box(mat.metal, 0x5a5a62, X(x), 8.6, z - 1.3, 0.12, 2.4, 0.12);

  // ---- the two giants, both looking up the promenade
  for (const [x, yaw, size] of [[93.4, -1.9, 5.5], [110.9, -1.9, 5.1]] as const) {
    statue(k, X(x), 0, Z(FACE - 1.7), yaw, size, 0, 0xf4573a, mat.plain);
    b.collider(X(x) - 0.5, X(x) + 0.5, Z(FACE - 2.2), Z(FACE - 1.2), 0, 5, true);
  }
  // ---- grey tubs of agave along the glass, clear of the door
  for (const x of [96.4, 98, 99.6, 101.4]) {
    k.cyl(mat.plain, 0x8b8e92, X(x), 0.4, Z(FACE - 0.9), 0.42, 0.3, 0.8, 12);
    for (let i = 0; i < 9; i++) k.add(new THREE.ConeGeometry(0.07, 0.75, 4).translate(0, 0.37, 0), mat.plain, i % 2 ? 0x5a8a4a : 0x6f9c5a, X(x), 0.75, Z(FACE - 0.9), i * 0.7, i ? 0.75 : 0);
    b.collider(X(x) - 0.42, X(x) + 0.42, Z(FACE - 1.32), Z(FACE - 0.48), 0, 0.85, false);
  }
  b.collider(X(WEST), X(EAST), Z(FACE - 0.1), Z(FACE + 0.6), 0, 13.6, true);
  b.light(0xff8ab8, 9, 24, X(102), 5, Z(FACE - 3.4), 0.1);
  putUp(b);
}
