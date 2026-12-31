import * as THREE from 'three';
import { Kit, glowMat, vcMat } from './interiorKit';
import { carpet } from './newFloorKit';
import type { Fitout } from './newFloorKit';
import { mapGlow, type Px } from './themedKit';
import type { SignSheet } from './walkinKit';

/* What M Resort's rooms are painted with, after photographs: the carpet of stripes under great red-edged curls, the blue-grey one by the tables, slabs of travertine, red cloth with gold
 * vines; the lamps of amber shell, the falls of crystal over the tables, the posts of small stones and of red and blue glass. */

type G = CanvasRenderingContext2D;

/** Ribs of brown and cream that lean, and over them curls like great commas: striped cream, striped brown or nearly black, each with an edge of red. */
export const curls = (): THREE.MeshStandardMaterial =>
  carpet('m-resort-curls', '#6e5d49', (g, S, wrap) => {
    const ribs = (a: string, c: string): void => { for (let i = -S; i < S * 2; i += 8) { g.fillStyle = (i / 8) & 1 ? a : c; g.fillRect(i, 0, 8, S); } };
    ribs('#7b6852', '#5b4b3a');
    /** A comma from its fat end at (0, 0): `r` its size, `turn` its angle, `s` which way it curls. */
    const comma = (r: number, s: number): void => {
      g.beginPath();
      g.moveTo(-r * 0.36, 0);
      g.bezierCurveTo(-r * 0.42, -s * r * 0.46, r * 0.2, -s * r * 0.62, r * 0.52, -s * r * 0.24);
      g.bezierCurveTo(r * 0.86, s * r * 0.16, r * 1.1, s * r * 0.06, r * 1.42, -s * r * 0.34);
      g.bezierCurveTo(r * 1.2, s * r * 0.4, r * 0.76, s * r * 0.62, r * 0.36, s * r * 0.46);
      g.bezierCurveTo(-r * 0.06, s * r * 0.3, -r * 0.32, s * r * 0.34, -r * 0.36, 0);
      g.closePath();
    };
    const spots: readonly (readonly [number, number, number, number, number, number])[] = [[90, 110, 118, 0.4, 1, 0], [330, 70, 104, 2.2, -1, 1], [250, 250, 126, 3.5, 1, 2], [440, 230, 96, 5.1, -1, 0], [80, 330, 110, 5.6, 1, 1], [400, 410, 124, 2.9, 1, 0], [210, 440, 92, 0.9, -1, 2], [500, 20, 70, 1.4, 1, 2]];
    for (const [x, y, r, turn, s, kind] of spots) wrap(x, y, r * 1.6, (px, py) => {
      g.save();
      g.translate(px, py); g.rotate(turn);
      comma(r, s);
      g.save(); g.clip();
      g.rotate(-turn);
      const [a, c] = [['#dccfb4', '#b9a789'], ['#3c3026', '#5a4a39'], ['#1d1814', '#2a221c']][kind];
      for (let i = -r * 2; i < r * 2; i += 7) { g.fillStyle = Math.round(i / 7) & 1 ? a : c; g.fillRect(i, -r * 2, 7.2, r * 4); }
      g.restore();
      comma(r, s);
      g.strokeStyle = '#b5301c'; g.lineWidth = 8; g.stroke();
      g.strokeStyle = '#e07a3a'; g.lineWidth = 2; g.stroke();
      g.restore();
    });
  });

/** By the marble and round the tables: blue-grey with clouds of rust and thin rings like those of a stone in water. */
export const ripples = (): THREE.MeshStandardMaterial =>
  carpet('m-resort-ripples', '#6c7278', (g, S, wrap) => {
    for (const [x, y, r, c] of [[90, 380, 150, 'rgba(176,122,86,0.55)'], [360, 130, 170, 'rgba(168,116,84,0.5)'], [260, 300, 120, 'rgba(70,82,94,0.6)'], [470, 420, 130, 'rgba(58,70,84,0.6)'], [120, 80, 110, 'rgba(126,134,140,0.6)']] as const) wrap(x, y, r, (px, py) => {
      const s = g.createRadialGradient(px, py, 0, px, py, r);
      s.addColorStop(0, c); s.addColorStop(1, 'rgba(108,114,120,0)');
      g.fillStyle = s; g.fillRect(px - r, py - r, r * 2, r * 2);
    });
    g.lineWidth = 1.6;
    for (const [x, y, n] of [[150, 170, 13], [390, 340, 15], [420, 60, 9], [60, 440, 10]]) wrap(x, y, n * 11 + 4, (px, py) => {
      for (let i = 2; i < n; i++) { g.strokeStyle = i % 3 ? 'rgba(196,204,208,0.42)' : 'rgba(40,48,58,0.5)'; g.beginPath(); g.ellipse(px, py, i * 11, i * 6.4, 0.5, i * 0.4, i * 0.4 + 4.6); g.stroke(); }
    });
    for (let i = 0; i < S; i += 4) { g.fillStyle = 'rgba(30,34,40,0.10)'; g.fillRect(0, i, S, 1.4); }
  });

/** The sportsbook's: stripes of gold, brown, olive, rust and black, no two of a width. */
export const stripes = (): THREE.MeshStandardMaterial =>
  carpet('m-resort-stripes', '#a87a28', (g, S) => {
    const tones = ['#c08a2c', '#7a5420', '#d29c38', '#33261a', '#8a7a34', '#a2502a', '#b57f28', '#56401f', '#c98f30', '#8c3c20'];
    for (let y = 0, i = 0; y < S; i++) {
      const h = [9, 22, 5, 14, 30, 7, 18, 4][(i * 3) % 8];
      g.fillStyle = tones[(i * 7) % tones.length];
      g.fillRect(0, y, S, h);
      if (i % 3 === 0) for (let x = (i * 13) % 9; x < S; x += 9) { g.fillStyle = 'rgba(24,18,12,0.4)'; g.fillRect(x, y, 3, h); }
      y += h;
    }
  });

/** Long slabs of travertine, polished. */
export const slabs = (): THREE.MeshStandardMaterial =>
  carpet('m-resort-slabs', '#cdb696', (g, S) => {
    const rows = 6;
    for (let j = 0; j < rows; j++) for (let i = -1; i < 3; i++) {
      const w = S / 2;
      const [x, y, h] = [i * w + ((j * 5) % 7) * (w / 7), (j * S) / rows, S / rows];
      g.fillStyle = ['#d8c3a4', '#ccb492', '#dfccb0', '#c4a985', '#d2bb99'][((i + 3) * 3 + j * 2) % 5];
      g.fillRect(x + 0.8, y + 0.8, w - 1.6, h - 1.6);
      for (let q = 0; q < 16; q++) { g.fillStyle = q % 3 ? 'rgba(150,120,86,0.16)' : 'rgba(255,246,226,0.22)'; g.fillRect(x + 3 + ((q * 47) % (w * 0.5)), y + 3 + ((q * 23 + i * 11) % (h - 8)), w * 0.42, 1.5 + (q % 3)); }
    }
  }, 0.72);

/** Boards of nearly black wood, polished. */
export const planks = (): THREE.MeshStandardMaterial =>
  carpet('m-resort-planks', '#2a211b', (g, S) => {
    for (let j = 0; j < 12; j++) for (let i = -1; i < 3; i++) {
      const [x, y] = [i * 256 + ((j * 97) % 256), (j * S) / 12];
      g.fillStyle = ['#33281f', '#2a201a', '#3b2e24', '#251d18'][((i + 2) * 3 + j) % 4];
      g.fillRect(x + 0.7, y + 0.7, 254.6, S / 12 - 1.4);
      for (let q = 0; q < 6; q++) { g.fillStyle = 'rgba(120,92,66,0.16)'; g.fillRect(x + 4 + ((q * 61) % 90), y + 4 + q * 6, 130, 1.2); }
    }
  }, 0.62);

const vine = (g: G, x: number, y: number, s: number, turn: number): void => {
  g.save();
  g.translate(x, y); g.rotate(turn); g.scale(s, s);
  g.beginPath();
  g.moveTo(-60, 20); g.bezierCurveTo(-30, -30, 10, -34, 30, -6); g.bezierCurveTo(44, 16, 16, 34, 4, 16); g.bezierCurveTo(-2, 4, 12, -4, 18, 4);
  g.moveTo(-34, -4); g.bezierCurveTo(-40, -34, -14, -46, -4, -34); g.bezierCurveTo(4, -22, -12, -14, -16, -22);
  g.moveTo(26, -14); g.bezierCurveTo(44, -40, 66, -30, 64, -14); g.bezierCurveTo(62, -2, 48, -4, 50, -14);
  g.stroke();
  g.restore();
};
/** Red cloth with gold vines; the rug of the lobby is the same picture, larger and paler. */
const cloth = (id: string, base: string, line: string, wide: number): THREE.MeshStandardMaterial =>
  carpet(id, base, (g, S, wrap) => {
    g.strokeStyle = line; g.lineWidth = wide;
    for (let i = 0; i < 14; i++) { const [x, y] = [((i * 187) % S), ((i * 111 + 60) % S)]; wrap(x, y, 90, (px, py) => vine(g, px, py, 1.15, i * 1.7)); }
  }, 0.2);
export const redCloth = (): THREE.MeshStandardMaterial => cloth('m-resort-cloth', '#a83a24', '#e2a850', 3.4);
export const redRug = (): THREE.MeshStandardMaterial => cloth('m-resort-rug', '#8c1e18', '#e8dcc8', 7);

/** A roll of that cloth under the ceiling: from x0 to x1 at `z`, `w` deep, its lowest line at `y`; it glows as if lit from below, darker toward its seams. */
export function roll(k: Kit, x0: number, x1: number, y: number, z: number, w: number): void {
  const glow = mapGlow(redCloth().map as THREE.CanvasTexture);
  const [n, rise] = [6, (t: number): number => 0.46 * (1 - Math.cos(t * Math.PI))];
  for (let i = 0; i < n; i++) {
    const [a, c] = [i / n - 0.5, (i + 1) / n - 0.5];
    // (a plane that looks up its own z looks down once its height is laid along the room's z: seen from below)
    const g = new THREE.PlaneGeometry(x1 - x0, 1);
    const [p, uv] = [g.attributes.position as THREE.BufferAttribute, g.attributes.uv as THREE.BufferAttribute];
    for (let q = 0; q < p.count; q++) {
      const t = p.getY(q) > 0 ? c : a;
      p.setY(q, rise(t));
      p.setZ(q, t * w);
      uv.setXY(q, (uv.getX(q) * (x1 - x0)) / 2.6, (t * w) / 2.6 + z * 0.37);
    }
    const lit = 0.42 + 0.58 * Math.cos(((a + c) / 2) * Math.PI);
    k.add(g, glow, (Math.round(255 * lit) << 16) | (Math.round(214 * lit) << 8) | Math.round(190 * lit), (x0 + x1) / 2, y, z);
  }
}

/** Pictures on the sheet: amber shell in layers, small stones, red glass, blue glass, a wall of clear panes on steel. */
export const shell = (f: Fitout): Px => f.sheet.add(96, 150, (g, w, h) => {
  g.fillStyle = '#e8962c'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 15; j++) for (let i = 0; i < 7; i++) {
    g.fillStyle = ['#ffd06a', '#f2a63a', '#c86a1a', '#ffdf90', '#8a4412', '#e88c24'][(i * 5 + j * 7 + ((i * j) & 3)) % 6];
    g.beginPath(); g.ellipse(i * 15 + ((j * 7) % 12), j * 10 + 5, 10, 5.4, 0.2 - (i % 3) * 0.2, 0, 7); g.fill();
  }
  for (let j = 0; j < 15; j++) { g.fillStyle = 'rgba(50,20,6,0.62)'; g.fillRect(0, j * 10, w, 2); }
});
const stones = (tones: readonly string[], joint: string, sx: number, sy: number) => (g: G, w: number, h: number): void => {
  g.fillStyle = joint; g.fillRect(0, 0, w, h);
  let s = 5;
  const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0, j = 0; y < h; y += sy, j++) for (let x = -((j * 5) % sx); x < w; x += sx) { g.fillStyle = tones[Math.floor(r() * tones.length)]; g.fillRect(x + 0.5, y + 0.5, sx - 1, sy - 1); }
};
export const stone = (f: Fitout): Px => f.sheet.add(96, 200, stones(['#b99b74', '#c9ad86', '#a88a64', '#d6bd98', '#98795a'], '#7a6248', 14, 5));
export const redGlass = (f: Fitout): Px => f.sheet.add(96, 200, stones(['#8c1a14', '#b0281a', '#6a100e', '#d0452c', '#4c0c0c'], '#2a0706', 9, 9));
export const blueGlass = (f: Fitout): Px => f.sheet.add(96, 200, stones(['#1c3c7a', '#2c5aa8', '#142a58', '#4a80cc', '#0e1c3c'], '#081026', 9, 9));

/** A square post faced with one of those pictures: bronze foot and head. */
export function post(f: Fitout, x: number, z: number, h: number, px: Px, w = 1.1, tint = 0xc8bca8): void {
  f.solid(x - w / 2 - 0.04, x + w / 2 + 0.04, z - w / 2 - 0.04, z + w / 2 + 0.04, h, (k, _p, sheet) => {
    k.box(vcMat(0.6), 0x3a2c22, x, h / 2, z, w - 0.02, h, w - 0.02);
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; for (const y of [0, 1]) sheet.quad(k, px, x + Math.sin(a) * (w / 2 + 0.005), 0.3 + (h - 0.6) * (0.25 + y * 0.5), z + Math.cos(a) * (w / 2 + 0.005), w, (h - 0.6) / 2, a, tint, true); }
    for (const [y, e] of [[0.15, 0.3], [h - 0.16, 0.32]]) k.box(vcMat(0.4, 0.6), 0x4a3828, x, y, z, w + 0.1, e, w + 0.1);
  });
}

/** A drum of amber shell on two rods, light inside. */
export function amber(k: Kit, sheet: SignSheet, px: Px, x: number, y: number, z: number, r: number, h: number, cy: number): void {
  const n = 10;
  const w = 2 * r * Math.tan(Math.PI / n);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; sheet.quad(k, [px[0] + (i % 2 ? 48 : 0), px[1], 48, px[3]], x + Math.sin(a) * r, y, z + Math.cos(a) * r, w, h, a); }
  for (const e of [-1, 1]) k.cyl(vcMat(0.35, 0.7), 0x5a4630, x, y + (e * h) / 2, z, r + 0.05, r + 0.05, 0.09, 14);
  k.cyl(glowMat(), 0xffd98c, x, y - h / 2 - 0.05, z, r * 0.8, r * 0.8, 0.02, 12);
  for (const e of [-1, 1]) k.cyl(vcMat(0.3, 0.8), 0xa8906c, x + e * r * 0.5, (y + h / 2 + cy) / 2, z, 0.025, 0.025, cy - y - h / 2, 5);
}

/** Crystal strung on threads, falling from a long frame: `w` along x, `d` deep, from `y1` down to about `y0`, uneven at the foot. */
export function crystal(k: Kit, x: number, z: number, w: number, d: number, y0: number, y1: number): void {
  const [n, m] = [Math.round(w / 0.27), 4];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const [px, pz] = [x - w / 2 + (i + 0.5 + (j % 2) * 0.4) * (w / n), z - d / 2 + ((j + 0.5) * d) / m];
    const foot = y0 + 0.34 + 0.3 * Math.sin(i * 0.31 + j) + ((i * 7 + j * 3) % 5) * 0.06 - (j === 1 ? 0.3 : 0);
    k.add(new THREE.CylinderGeometry(0.035, 0.035, y1 - foot, 3, 1, true), glowMat(), [0xfff0d4, 0xe8cfa6, 0xffffff, 0xcdb088][(i * 3 + j * 5) % 4], px, (y1 + foot) / 2, pz);
    k.add(new THREE.TetrahedronGeometry(0.1), glowMat(), 0xffffff, px, foot, pz);
  }
}
