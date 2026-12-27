// The LINQ's covered entrance at the north end, as photographs of 2025 and 2026 show it: a flat white roof on slim columns over the drop-off, lamps in its
// ceiling, a wall of moving blue light with the hotel's name behind, and the row of three shops along the pavement under its west end.
import * as THREE from 'three';
import { block, X, Z } from './heroLinqKit.ts';
import type { LinqKit } from './heroLinqKit.ts';
import { type } from './ledArt.ts';
import { led } from './ledBoards.ts';
import type { Ctx } from './ledBoards.ts';

/** The roof on the map's outline (its corners [12.6, -393.8], [13.1, -414.3], [49.7, -413.4], [49.2, -393.3]), world metres. */
export const PORTE = { x0: 13, x1: 49.5, z0: -414, z1: -393.7, low: 5.5, high: 7 } as const;
/** The three shops' row under it: its depth from the pavement's wall. */
export const ROW_M = 4.4;
const COLUMNS = [24.5, 33.5, 42.5, 48.6];
const FONT = "300 #px 'Century Gothic', 'Segoe UI Light', 'Segoe UI', sans-serif";

/** Brushed lines of light that bend like water round a few slow whirls. */
function waves(g: Ctx, w: number, h: number): void {
  const f = g.createLinearGradient(0, 0, w, h);
  f.addColorStop(0, '#02103c');
  f.addColorStop(0.5, '#062a78');
  f.addColorStop(1, '#0a0a44');
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
  const turn = (x: number, y: number): number => 1.7 * Math.sin(x * 0.011 + 1.2) + 1.3 * Math.cos(y * 0.045 + x * 0.006) + 0.7 * Math.sin((x + y * 2) * 0.017);
  const step = 7;
  for (let i = 0, x = 3; x < w; x += step) {
    for (let y = 3; y < h; y += step, i++) {
      const a = turn(x, y);
      const lit = 0.5 + 0.5 * Math.sin(a * 2.1 + x * 0.013);
      g.strokeStyle = `hsl(${196 + ((i * 7) % 26)},95%,${Math.round(26 + lit * 34)}%)`;
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(x - Math.cos(a) * 6, y - Math.sin(a) * 6);
      g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
      g.stroke();
    }
  }
}

export function porte(q: LinqKit): void {
  const { b, k, mat } = q;
  const { x0, x1, z0, z1, low, high } = PORTE;
  // the roof: it reaches out over the shops' signs and over the drive's edge, with a shadow line under its white rim
  block(q, mat.plain, 0xf3f4f6, X(x0 - 1.5), X(x1 + 0.6), low + 0.25, high, Z(z0 - 1.6), Z(z1));
  block(q, mat.metal, 0x3a3f4a, X(x0 - 1.1), X(x1 + 0.2), low, low + 0.3, Z(z0 - 1.2), Z(z1));
  block(q, mat.plain, 0x8f949c, X(x0 - 1.2), X(x1 + 0.3), high, high + 0.06, Z(z0 - 1.3), Z(z1));
  // a line of violet light under the rim
  for (const [xa, xb, za, zb] of [[x0 - 1.52, x1 + 0.62, z0 - 1.62, z0 - 1.5], [x0 - 1.52, x0 - 1.4, z0 - 1.6, z1], [x1 + 0.5, x1 + 0.62, z0 - 1.6, z1]]) block(q, mat.glow, 0x9a5cff, X(xa), X(xb), low + 0.28, low + 0.38, Z(za), Z(zb));
  // the ceiling: round lamps between long lines of light
  const from = x0 + ROW_M + 1.6;
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 5; j++) {
      const g = new THREE.CircleGeometry(i % 2 ? 0.34 : 0.22, 14);
      g.rotateX(Math.PI / 2);
      k.add(g, mat.glow, 0xfff1d6, X(from + i * 3.6), low - 0.02, Z(z0 + 1.4 + j * 4.3));
    }
  for (let j = 0; j < 4; j++) block(q, mat.glow, 0x7a4dff, X(from - 0.6), X(x1 - 0.8), low - 0.05, low - 0.01, Z(z0 + 3.5 + j * 4.3), Z(z0 + 3.62 + j * 4.3));
  for (const x of COLUMNS) {
    k.cyl(mat.plain, 0xf6f7f9, X(x), low / 2, Z(z0 + 0.6), 0.34, 0.34, low, 18);
    k.cyl(mat.metal, 0xaab0ba, X(x), 0.2, Z(z0 + 0.6), 0.46, 0.5, 0.4, 18);
    b.collider(X(x) - 0.4, X(x) + 0.4, Z(z0 + 0.6) - 0.4, Z(z0 + 0.6) + 0.4, 0, low, true);
  }
  // the wall of light at the back, the name across it
  const [wide, tall] = [x1 - x0 - ROW_M - 1.4, 4.9];
  const cx = X(x0 + ROW_M + 0.6 + wide / 2);
  const wall = led(b, {
    w: wide, h: tall, px: 30, hold: 8,
    pages: [{ move: 'water', change: 'fade', paint: (g, w, h) => {
      waves(g, w, h);
      const size = h * 0.4;
      type(g, 'THE LINQ', w * 0.36, h * 0.4, w * 0.4, size, FONT, '#ffffff');
      type(g, 'HOTEL + CASINO', w * 0.68, h * 0.435, w * 0.3, size * 0.55, FONT, '#ffffff');
    } }],
  });
  wall.face(cx, tall / 2 + 0.35, Z(z1) - 0.22, Math.PI);
  k.box(mat.metal, 0x14161c, cx, tall / 2 + 0.35, Z(z1) - 0.1, wide + 0.3, tall + 0.3, 0.2);
  // long planters before it, and brass luggage carts by the columns
  for (const x of [22.4, 30.2, 38, 45.8]) {
    k.box(mat.plain, 0xe4e6ea, X(x), 0.32, Z(z1 - 1.3), 4.6, 0.64, 0.8);
    for (let i = -4; i <= 4; i++) k.add(new THREE.IcosahedronGeometry(0.34 + 0.07 * ((i * i) % 3), 1), mat.plain, [0x3f6b33, 0x4c7a3a, 0x365f2e][(i + 9) % 3], X(x) + i * 0.5, 0.82, Z(z1 - 1.3));
    b.collider(X(x) - 2.3, X(x) + 2.3, Z(z1 - 1.7), Z(z1 - 0.9), 0, 0.9, true);
  }
  for (const [x, z] of [[28.6, -412.2], [38.3, -412.4]]) {
    k.box(mat.metal, 0xb98f3c, X(x), 0.24, Z(z), 1.15, 0.08, 0.62);
    k.box(mat.plain, 0x6a1a2a, X(x), 0.3, Z(z), 1.05, 0.05, 0.54);
    for (const s of [-1, 1]) {
      const arch = new THREE.TorusGeometry(0.29, 0.022, 6, 14, Math.PI);
      k.add(arch, mat.metal, 0xd8b050, X(x) + s * 0.54, 1.5, Z(z), Math.PI / 2);
      for (const t of [-1, 1]) {
        k.cyl(mat.metal, 0xd8b050, X(x) + s * 0.54, 0.88, Z(z) + t * 0.29, 0.022, 0.022, 1.26, 6);
        k.add(new THREE.SphereGeometry(0.09, 8, 6), mat.plain, 0x1c1c1e, X(x) + s * 0.46, 0.1, Z(z) + t * 0.24);
      }
    }
    k.cyl(mat.metal, 0xd8b050, X(x), 1.78, Z(z), 0.022, 0.022, 1.1, 6, 0, 0, Math.PI / 2);
    b.collider(X(x) - 0.6, X(x) + 0.6, Z(z) - 0.35, Z(z) + 0.35, 0, 1.8, true);
  }
}
