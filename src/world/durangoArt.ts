import * as THREE from 'three';
import { Kit, glowMat, vcMat } from './interiorKit';
import { carpet } from './newFloorKit';

/* What Durango's rooms are painted with, after photographs: the carpet of dark leaves with an agave in flower, terrazzo, two floors of wood, the boards of the sports bar. */

type G = CanvasRenderingContext2D;

/** A pointed leaf from (0, 0) along the angle `a`: `l` long, `w` wide. */
function leaf(g: G, x: number, y: number, a: number, l: number, w: number): void {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const at = (u: number, v: number): [number, number] => [x + c * u - s * v, y + s * u + c * v];
  g.beginPath();
  g.moveTo(...at(0, 0));
  g.bezierCurveTo(...at(l * 0.22, w * 0.75), ...at(l * 0.62, w * 0.6), ...at(l, 0));
  g.bezierCurveTo(...at(l * 0.7, -w * 0.45), ...at(l * 0.3, -w * 0.8), ...at(0, 0));
  g.closePath();
}

/** Dark brown, leaves drawn over each other in double lines of cream, a few of them teal; an agave in flower in orange and red, a small one in cream. */
export const leaves = (): THREE.MeshStandardMaterial =>
  carpet('durango-floor', '#2c1a15', (g, S, wrap) => {
    for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(70,40,30,0.5)' : 'rgba(20,10,8,0.5)'; g.fillRect(0, (i * 37) % S, S, 1.4); }
    const spots: [number, number, number, number, number, number][] = [];
    for (let i = 0; i < 26; i++) spots.push([((i * 197) % 512), ((i * 311 + 40) % 512), i * 2.4 + 0.5, 130 + ((i * 53) % 90), 34 + ((i * 29) % 26), i]);
    for (const [x, y, a, l, w, i] of spots) wrap(x, y, l + 12, (px, py) => {
      leaf(g, px, py, a, l, w);
      g.fillStyle = i % 8 === 3 ? '#4f8a86' : i % 3 ? '#2c1a15' : '#35201a';
      g.fill();
      g.strokeStyle = '#ecd9b4'; g.lineWidth = 6.4; g.stroke();
      g.strokeStyle = i % 8 === 3 ? '#2f6562' : '#2c1a15'; g.lineWidth = 2.4; g.stroke();
    });
    const flower = (x: number, y: number, r: number, rows: readonly (readonly [number, number, number, string])[], edge: string): void => wrap(x, y, r + 6, (px, py) => {
      for (const [n, long, wide, c] of rows) for (let i = 0; i < n; i++) {
        leaf(g, px, py, ((i + (n % 3) * 0.3) / n) * Math.PI * 2, r * long, r * wide);
        g.fillStyle = c; g.fill();
        g.strokeStyle = edge; g.lineWidth = 2; g.stroke();
      }
    });
    flower(150, 170, 128, [[15, 1, 0.2, '#8e2d16'], [13, 0.84, 0.19, '#b8431c'], [11, 0.64, 0.17, '#d86a28'], [8, 0.42, 0.14, '#ee9540']], '#f3c98c');
    flower(402, 384, 78, [[13, 1, 0.2, '#a2401c'], [10, 0.74, 0.19, '#cf6426'], [7, 0.46, 0.16, '#ec9a4a']], '#f3c98c');
    flower(396, 118, 50, [[11, 1, 0.22, '#c9b27c'], [8, 0.66, 0.2, '#e2d09c'], [5, 0.38, 0.17, '#f4e8c0']], '#5a4426');
  });

/** Pale terrazzo with chips of shell and stone. */
export const terrazzo = (): THREE.MeshStandardMaterial =>
  carpet('durango-terrazzo', '#d8cbb2', (g, S) => {
    let s = 7;
    const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = ['rgba(240,232,214,0.7)', 'rgba(184,164,132,0.55)', 'rgba(146,128,100,0.4)', 'rgba(210,188,154,0.8)'][i % 4];
      g.beginPath();
      g.ellipse(r() * S, r() * S, 1 + (i % 5) * 0.7, 0.8 + (i % 3) * 0.7, i, 0, 7);
      g.fill();
    }
    g.fillStyle = 'rgba(160,140,108,0.5)';
    g.fillRect(0, 0, S, 1.6); g.fillRect(0, 0, 1.6, S);
  }, 0.62);

/** Boards laid in zigzag. `tones`: the woods. */
const zigzag = (id: string, tones: readonly string[], line: string): THREE.MeshStandardMaterial =>
  carpet(id, tones[0], (g, S) => {
    const [n, m] = [4, 16];
    const [w, h] = [S / n, S / m];
    for (let i = 0; i < n; i++) for (let j = -2; j < m + 2; j++) {
      const up = i % 2 ? 1 : -1;
      g.beginPath();
      g.moveTo(i * w, j * h + (up > 0 ? 0 : h * 2));
      g.lineTo((i + 1) * w, j * h + (up > 0 ? h * 2 : 0));
      g.lineTo((i + 1) * w, (j + 1) * h + (up > 0 ? h * 2 : 0));
      g.lineTo(i * w, (j + 1) * h + (up > 0 ? 0 : h * 2));
      g.closePath();
      g.fillStyle = tones[((j + 16) % m + i * 3) % tones.length];
      g.fill();
      g.strokeStyle = line; g.lineWidth = 1.6; g.stroke();
    }
  }, 0.4);
/** Terracotta and brown, as round the sports bar; pale oak, as in the food hall. */
export const brickZigzag = (): THREE.MeshStandardMaterial => zigzag('durango-brick', ['#a5694c', '#6a4232', '#b57a58', '#774a38'], 'rgba(60,34,24,0.55)');
export const oakZigzag = (): THREE.MeshStandardMaterial => zigzag('durango-oak', ['#d8b98c', '#cdac7c', '#e0c598', '#c9a673'], 'rgba(120,84,48,0.35)');

/** A board of odds: teams, lines, prices in green, red and white lamps. */
export function odds(g: G, w: number, h: number, seed: number): void {
  g.fillStyle = '#06100a';
  g.fillRect(0, 0, w, h);
  g.font = 'bold 13px Consolas, monospace';
  g.textBaseline = 'middle';
  const teams = ['TABBIES', 'MOUSERS', 'KNIGHTS', 'ALLEY CATS', 'ACES', 'PIGEONS', 'STRAYS', 'TOMCATS', 'RATTLERS', 'OWLS', 'COYOTES', 'LIZARDS'];
  const rows = Math.floor(h / 17);
  for (let c = 0; c < 2; c++) for (let r = 0; r < rows; r++) {
    const [x, y] = [c * (w / 2) + 6, (r + 0.5) * (h / rows)];
    const k = r * 7 + c * 13 + seed * 5;
    g.fillStyle = r % 5 === 0 ? '#ffd24a' : '#8df06a';
    g.fillText(r % 5 === 0 ? ['FOOTBALL', 'HOCKEY', 'BASKETBALL', 'NAPPING'][(k >> 1) % 4] : teams[k % 12], x, y);
    if (r % 5 === 0) continue;
    g.fillStyle = k % 3 ? '#8df06a' : '#ff6a4a';
    g.fillText(`${k % 2 ? '-' : '+'}${100 + ((k * 35) % 240)}`, x + w * 0.27, y);
    g.fillStyle = '#f2f2ea';
    g.fillText(`${(k % 9) + 1}½`, x + w * 0.41, y);
  }
}

/** Boxes of pale wood that hang under the ceiling, each smaller than the one over it, light behind every edge. Its lowest underside is at `y - n * step`. */
export function cloud(k: Kit, x: number, z: number, w: number, d: number, y: number, n: number, step: number, look: { wood: readonly number[]; glow: number }): void {
  for (let i = 0; i < n; i++) {
    const [a, c] = [w - i * 3.4, d - i * 2.6];
    const top = y - i * step;
    k.box(vcMat(0.75), look.wood[i % look.wood.length], x, top - step / 2 - 0.03, z, a, step - 0.08, c);
    // the light on its lid, as wide as the shadow of the next
    k.box(glowMat(), look.glow, x, top - 0.02, z, a - 0.5, 0.05, c - 0.5);
    // joints in the boards of its sides
    for (const s of [-1, 1]) {
      for (let u = -a / 2 + 2.4; u < a / 2 - 1; u += 2.4) k.box(vcMat(0.75), 0xb09a78, x + u, top - step / 2 - 0.03, z + (s * c) / 2, 0.03, step - 0.1, 0.02);
      for (let v = -c / 2 + 2.4; v < c / 2 - 1; v += 2.4) k.box(vcMat(0.75), 0xb09a78, x + (s * a) / 2, top - step / 2 - 0.03, z + v, 0.02, step - 0.1, 0.03);
    }
    if (i < n - 1) continue;
    // small lamps in the lowest one
    for (let u = -a / 2 + 1.4; u < a / 2 - 0.6; u += 2.8) for (let v = -c / 2 + 1.2; v < c / 2 - 0.5; v += 2.4) k.can(x + u, top - step + 0.0, z + v, 0.1, 0xffeccc);
  }
}

/** A ring of plants under the ceiling with bulbs in it. */
export function greenRing(k: Kit, x: number, y: number, z: number, r: number, cy: number): void {
  k.add(new THREE.TorusGeometry(r, 0.07, 6, 28).rotateX(Math.PI / 2), vcMat(0.4, 0.6), 0x2a2622, x, y, z);
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; k.cyl(vcMat(0.5), 0x2a2622, x + Math.cos(a) * r, (y + cy) / 2, z + Math.sin(a) * r, 0.012, 0.012, cy - y, 4); }
  const n = Math.round(r * 22);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const [px, pz] = [x + Math.cos(a) * (r + ((i % 3) - 1) * 0.12), z + Math.sin(a) * (r + ((i % 3) - 1) * 0.12)];
    const drop = 0.25 + ((i * 7) % 5) * 0.13;
    k.box(vcMat(0.85), [0x4c7a34, 0x5f9142, 0x3c6529, 0x79a552][i % 4], px, y + 0.06 - drop / 2, pz, 0.26, drop, 0.05, -a + (i % 5) * 0.5, 0.2);
    if (i % 4 === 0) { k.cyl(vcMat(0.5), 0x2a2622, px, y - 0.5, pz, 0.008, 0.008, 1, 3); k.cyl(glowMat(), 0xffd98c, px, y - 1.04 + (i % 3) * 0.12, pz, 0.05, 0.03, 0.12, 6); }
  }
}

/** The heart that hangs before the food hall: `h` high, seen from both sides; `px` is its lettering. */
export function heart(k: Kit, x: number, y: number, z: number, h: number): void {
  const s = new THREE.Shape();
  const r = h / 2;
  s.moveTo(0, -r);
  s.bezierCurveTo(-r * 0.5, -r * 0.45, -r * 1.12, r * 0.05, -r * 1.02, r * 0.56);
  s.bezierCurveTo(-r * 0.92, r * 1.08, -r * 0.2, r * 1.08, 0, r * 0.62);
  s.bezierCurveTo(r * 0.2, r * 1.08, r * 0.92, r * 1.08, r * 1.02, r * 0.56);
  s.bezierCurveTo(r * 1.12, r * 0.05, r * 0.5, -r * 0.45, 0, -r);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 14 });
  k.add(g.translate(0, 0, -0.15), glowMat(), 0xcfc621, x, y, z);
}
