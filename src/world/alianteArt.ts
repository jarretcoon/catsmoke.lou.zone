import * as THREE from 'three';
import { Kit, glowMat, vcMat } from './interiorKit';
import { carpet } from './newFloorKit';
import type { Fitout } from './newFloorKit';
import type { Px } from './themedKit';
import { rod } from './santaFeStationArt';

/* What the rooms of Aliante are made of, after photographs of them, drawn anew: the dark blue carpet with its ribbons of rust and sand, split limestone, slate, screens of bronze bars with
 * lamplight behind them, onyx; and what hangs or stands in them: the cloud of orange glass, the lamp made of empty bottles, the walls of red glass, the tower of coloured glass over the
 * green bar, tall glasses of bamboo, white vases like a row of bottles. */

type G = CanvasRenderingContext2D;
/** The same row of chances every time. */
const chances = (seed: number): (() => number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const pick = <T>(list: readonly T[], r: number): T => list[Math.floor(r * list.length) % list.length];
const V3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
export const [CREAM, BRONZE, ESPRESSO, LAMP, STEEL] = [0xe6d6b8, 0x3a2a20, 0x2a1e18, 0xffd596, 0xb4b8ba] as const;

// ---------------------------------------------------------------- floors and walls

/** Night blue, and over it broad ribbons of rust, sand and grey-blue that swing past one another. */
export const ribbons = (): THREE.MeshStandardMaterial =>
  carpet('aliante-ribbons', '#1a2638', (g, S, wrap) => {
    for (let y = 0; y < S; y += 4) { g.fillStyle = (y / 4) % 2 ? 'rgba(60,84,112,0.20)' : 'rgba(6,12,22,0.22)'; g.fillRect(0, y, S, 2); }
    const swing = (y0: number, amp: number, ph: number, w: number, c: string): void => {
      for (const o of [-S, 0, S]) { g.beginPath(); for (let i = 0; i <= 64; i++) { const t = i / 64; const y = y0 + o + Math.sin(t * Math.PI * 2 + ph) * amp + Math.sin(t * Math.PI * 4 + ph * 1.7) * amp * 0.34; if (i) g.lineTo(t * S, y); else g.moveTo(t * S, y); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
    };
    for (const [y, a, p, w, c] of [[60, 70, 0.3, 34, '#7a3a1c'], [84, 66, 0.5, 10, '#d08a42'], [170, 84, 1.9, 46, '#2f4a66'], [206, 80, 2.1, 7, '#8fa8b8'], [300, 74, 3.6, 30, '#9a5426'], [326, 70, 3.8, 8, '#e0b478'], [420, 90, 5, 40, '#3c566e'], [452, 86, 5.1, 12, '#a8623a'], [486, 78, 5.4, 4, '#dcc08c']] as const) swing(y, a, p, w, c);
    for (const [x, y, r] of [[110, 120, 40], [380, 250, 52], [210, 400, 36], [450, 470, 30]] as const) wrap(x, y, r + 8, (px, py) => { for (let i = 0; i < 4; i++) { g.strokeStyle = i % 2 ? 'rgba(224,180,120,0.55)' : 'rgba(18,28,44,0.7)'; g.lineWidth = 4; g.beginPath(); g.ellipse(px, py, r - i * 9, (r - i * 9) * 0.7, 0.4, 0, 7); g.stroke(); } });
  });
/** Limestone split by hand: thick courses, no face like its neighbour. */
export const split = (): THREE.MeshStandardMaterial =>
  carpet('aliante-split', '#a8946e', (g, S) => {
    const r = chances(13);
    for (let j = 0; j < 8; j++) for (let x = -Math.floor(r() * 90); x < S; ) {
      const [w, y, h] = [70 + Math.floor(r() * 90), (j * S) / 8, S / 8];
      g.fillStyle = pick(['#d8c49a', '#cbb58a', '#e2d0aa', '#bfa87c', '#d2bc90'], r()); g.fillRect(x + 1.5, y + 1.5, w - 3, h - 3);
      for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? 'rgba(96,74,42,0.16)' : 'rgba(255,246,220,0.24)'; const [a, c] = [x + 4 + r() * (w - 30), y + 4 + r() * (h - 18)]; g.beginPath(); g.moveTo(a, c); g.lineTo(a + 8 + r() * 20, c + r() * 6); g.lineTo(a + 6 + r() * 16, c + 6 + r() * 8); g.fill(); }
      x += w;
    }
  }, 0.1);
/** Slate, dark and a little wet. */
export const slate = (): THREE.MeshStandardMaterial =>
  carpet('aliante-slate', '#1d2022', (g, S) => {
    const r = chances(47);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const [x, y, q] = [(i * S) / 4, (j * S) / 4, S / 4]; g.fillStyle = pick(['#3a4042', '#44484a', '#333a3e', '#4a4a48', '#3e4446'], r()); g.fillRect(x + 1.5, y + 1.5, q - 3, q - 3); for (let n = 0; n < 9; n++) { g.fillStyle = n % 2 ? 'rgba(130,120,100,0.14)' : 'rgba(10,14,18,0.2)'; g.beginPath(); g.ellipse(x + r() * q, y + r() * q, 12 + r() * 24, 4 + r() * 8, r() * 3, 0, 7); g.fill(); } }
  }, 0.5);
/** The dark plaster of the ceilings over the tables; cream ones are plain. */
export const weaveWood = (): THREE.MeshStandardMaterial =>
  carpet('aliante-espresso', '#2a1d16', (g, S) => { const r = chances(7); for (let i = 0; i < 16; i++) { g.fillStyle = pick(['#33241b', '#2b1e17', '#3a2a20', '#261a14'], r()); g.fillRect((i * S) / 16 + 0.6, 0, S / 16 - 1.2, S); for (let n = 0; n < 5; n++) { g.fillStyle = 'rgba(150,108,76,0.12)'; g.fillRect((i * S) / 16 + 3 + n * 5, r() * S * 0.5, 1.2, S * 0.5); } } }, 0.3);

// ---------------------------------------------------------------- pictures on a room's sheet

/** A screen of bronze bars before lamplight: long and short bricks of air. */
export const screen = (f: Fitout): Px => f.sheet.add(72, 300, (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#ffc874'); s.addColorStop(0.5, '#ffe2a8'); s.addColorStop(1, '#e89a48'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a1c14';
  const n = 25;
  for (let j = 0; j <= n; j++) g.fillRect(0, (j * h) / n - 1.5, w, 3);
  for (let j = 0; j < n; j++) for (const u of j % 2 ? [0.3, 0.7] : [0.14, 0.5, 0.86]) g.fillRect(u * w - 1.5, (j * h) / n, 3, h / n);
  g.fillRect(0, 0, 5, h); g.fillRect(w - 5, 0, 5, h);
});
/** Onyx with a lamp behind it. */
export const onyx = (f: Fitout): Px => f.sheet.add(400, 60, (g, w, h) => {
  const r = chances(29);
  const s = g.createLinearGradient(0, 0, w, h); for (let i = 0; i <= 8; i++) s.addColorStop(i / 8, pick(['#f4e2b8', '#e8c884', '#fbeed0', '#dcb468'], r())); g.fillStyle = s; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { g.strokeStyle = i % 3 ? 'rgba(176,112,44,0.35)' : 'rgba(255,252,236,0.6)'; g.lineWidth = 1 + r() * 3; const x = r() * w; g.beginPath(); g.moveTo(x, -4); g.bezierCurveTo(x + 30 * (r() - 0.5), h * 0.3, x + 90 * (r() - 0.5), h * 0.6, x + 110 * (r() - 0.5), h + 4); g.stroke(); }
});
/** Three long pictures of stripes: a fire, a reef, a field. */
export const striped = (f: Fitout): Px[] => [['#7a1e10', '#c8501c', '#e8903a', '#5a1408', '#f0b45a', '#a83414', '#d86a24', '#3a0e08'], ['#0e4a5e', '#1e8a94', '#e0c84a', '#14606e', '#4ab0a0', '#0a2e44', '#c86a2a', '#2a747c'], ['#3c4a1c', '#8a9a34', '#d8c45a', '#5a6a24', '#b88a34', '#2c3814', '#e0d48a', '#748428']].map((tones, n) => f.sheet.add(260, 84, (g, w, h) => {
  const r = chances(17 + n * 6);
  for (let x = 0; x < w; ) { const q = 2 + r() * 13; g.fillStyle = pick(tones, r()); g.fillRect(x, 0, q + 1, h); if (r() > 0.5) { g.fillStyle = 'rgba(255,240,200,0.22)'; g.fillRect(x, r() * h * 0.6, q * 0.5, h * 0.5); } x += q; }
}));
/** Blocks of red glass, each with its own gleam. */
export const redBlocks = (f: Fitout): Px => f.sheet.add(120, 120, (g, w, h) => {
  const r = chances(37);
  g.fillStyle = '#3a0a0c'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const [x, y, q] = [i * 24 + 1.5, j * 24 + 1.5, 21]; const s = g.createRadialGradient(x + q * 0.4, y + q * 0.35, 1, x + q / 2, y + q / 2, q * 0.8); s.addColorStop(0, pick(['#ffb0a0', '#ff8a7a', '#ffd0b8'], r())); s.addColorStop(0.4, pick(['#e0302c', '#c8242a', '#f04438'], r())); s.addColorStop(1, '#8c1218'); g.fillStyle = s; g.fillRect(x, y, q, q); g.strokeStyle = 'rgba(255,200,180,0.5)'; g.lineWidth = 1; g.strokeRect(x + 2.5, y + 2.5, q - 5, q - 5); }
});
/** Panes of coloured glass: reeds in the green ones, clouds in the rest. */
export const panes = (f: Fitout): Px[] => ['#4a8a1e', '#1f8a8c', '#b02a24', '#b8901e', '#2458a8', '#8a949a'].map((c, n) => f.sheet.add(64, 56, (g, w, h) => {
  const r = chances(3 + n * 11);
  g.fillStyle = c; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) { if (n === 0) { g.strokeStyle = pick(['#c8e85a', '#88c030', '#2c5a10'], r()); g.lineWidth = 1.5 + r() * 2.5; const x = r() * w; g.beginPath(); g.moveTo(x, h); g.lineTo(x + (r() - 0.5) * 14, r() * h * 0.4); g.stroke(); } else { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.17)'; g.beginPath(); g.ellipse(r() * w, r() * h, 6 + r() * 16, 3 + r() * 9, r() * 3, 0, 7); g.fill(); } }
  g.strokeStyle = '#1a1411'; g.lineWidth = 3; g.strokeRect(0, 0, w, h);
}));
/** A framed wash of brown ink: a ring, a river, a bird that was nearly finished. */
export const ink = (f: Fitout): Px[] => [0, 1, 2].map((n) => f.sheet.add(120, 120, (g: G, w, h) => {
  g.fillStyle = '#f0e8d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#faf6ec'; g.fillRect(16, 16, w - 32, h - 32); g.lineCap = 'round';
  const r = chances(5 + n * 7);
  for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(${96 + i * 8},${54 + i * 5},24,${0.16 + r() * 0.3})`; g.lineWidth = 3 + r() * 9; g.beginPath(); if (n === 0) g.ellipse(60 + r() * 5, 60 + r() * 5, 24 + r() * 7, 22 + r() * 7, 0, r() * 3, 4.4 + r() * 2); else if (n === 1) { g.moveTo(20, 40 + i * 4); g.bezierCurveTo(48, 20 + r() * 20, 60, 90 + r() * 10, 100, 62 + i * 3); } else { g.moveTo(24, 46 + r() * 8); g.quadraticCurveTo(44, 70, 60, 74); g.quadraticCurveTo(80, 50, 100, 42 + r() * 8); } g.stroke(); }
}));

// ---------------------------------------------------------------- what stands

/** A square pier of split stone on a smooth foot, screens of bars with lamps behind them let into the sides that `lit` names (quarter turns from +z). */
export function pier(f: Fitout, px: Px, x: number, z: number, w: number, h: number, lit: readonly number[], tall = 3.6): void {
  f.solid(x - w / 2 - 0.1, x + w / 2 + 0.1, z - w / 2 - 0.1, z + w / 2 + 0.1, h, (k, _p, sheet) => {
    const g = new THREE.BoxGeometry(w, h - 0.5, w);
    const [p, uv] = [g.attributes.position, g.attributes.uv]; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 2.4, (p.getY(i) + h) / 2.4);
    k.add(g, split(), 0xffffff, x, 0.5 + (h - 0.5) / 2, z); k.box(vcMat(0.35), 0xd8c6a2, x, 0.25, z, w + 0.2, 0.5, w + 0.2);
    for (const q of lit) k.at(x, 0, z, (q * Math.PI) / 2, () => { const u = w * 0.56; k.box(vcMat(0.4, 0.4), BRONZE, 0, 0.9 + tall / 2, w / 2 + 0.03, u + 0.14, tall + 0.14, 0.1); sheet.quad(k, px, 0, 0.9 + tall / 2, w / 2 + 0.09, u, tall); });
  });
}
/** Canes of bamboo in a tall glass with pebbles at its foot, at height y. */
export function bamboo(k: Kit, x: number, y: number, z: number, tall = 1.5, seed = 1): void {
  const r = chances(seed * 31 + 7);
  k.cyl(vcMat(0.15, 0.3), 0x9ab0ac, x, y + 0.02, z, 0.13, 0.13, 0.04, 12); k.cyl(vcMat(0.8), 0xb09a74, x, y + 0.09, z, 0.115, 0.115, 0.12, 10);
  for (const s of [0, 0.66]) k.add(new THREE.TorusGeometry(0.125, 0.008, 4, 14).rotateX(Math.PI / 2), vcMat(0.1, 0.4), 0xdcebe8, x, y + 0.03 + s, z);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; k.box(vcMat(0.1, 0.4), 0xb8ccc8, x + Math.cos(a) * 0.125, y + 0.36, z + Math.sin(a) * 0.125, 0.01, 0.66, 0.01, a); }
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4; const top = V3(x + Math.cos(a) * 0.22, y + tall * (0.66 + r() * 0.2), z + Math.sin(a) * 0.22);
    rod(k, V3(x + Math.cos(a) * 0.05, y + 0.1, z + Math.sin(a) * 0.05), top, 0.012, 0x6a8a3a, 4);
    for (let j = 0; j < 5; j++) { const b = a + j * 1.3; const l = 0.2 + r() * 0.14; const g = new THREE.ConeGeometry(0.035, l, 3).rotateX(Math.PI / 2).translate(0, 0, l / 2).rotateX(-0.5 + r() * 0.9).rotateY(b); k.add(g, vcMat(0.8), pick([0x3f6a2c, 0x56823a, 0x2f5424], r()), top.x, top.y - j * 0.07, top.z); }
  }
}
/** A square table of pale stone on a frame of dark wood. */
export function plinth(f: Fitout, x: number, z: number, w = 0.9, h = 0.84): void {
  f.solid(x - w / 2, x + w / 2, z - w / 2, z + w / 2, h, (k) => { k.box(vcMat(0.3), 0xe8dcc4, x, h - 0.06, z, w, 0.12, w); for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(vcMat(0.5), ESPRESSO, x + s * (w / 2 - 0.1), (h - 0.12) / 2, z + t * (w / 2 - 0.1), 0.13, h - 0.12, 0.13); for (const s of [-1, 1]) { k.box(vcMat(0.5), ESPRESSO, x + s * (w / 2 - 0.1), 0.06, z, 0.13, 0.12, w - 0.1); k.box(vcMat(0.5), ESPRESSO, x, 0.06, z + s * (w / 2 - 0.1), w - 0.1, 0.12, 0.13); } });
}
/** White vases like a row of bottles. */
export function vases(k: Kit, x: number, y: number, z: number): void {
  for (let i = 0; i < 7; i++) k.add(new THREE.LatheGeometry(([[0.05, 0], [0.065, 0.16], [0.06, 0.34], [0.022, 0.52], [0.018, 0.7], [0.03, 0.74]] as const).map(([r, h]) => new THREE.Vector2(r, h * (0.86 + (i % 3) * 0.1))), 8), vcMat(0.25), 0xf8f6f0, x + (i - 3) * 0.13, y, z + (i % 2 ? 0.07 : -0.07));
}
/** A bench of orange leather on two frames. */
export function bench(f: Fitout, x: number, z: number, w: number, cloth = 0xc8642c): void {
  f.b.collider(x - w / 2, x + w / 2, z - 0.28, z + 0.28, 0, 0.45, true);
  for (const s of [-1, 1]) f.b.seat({ kind: 'bench', x: x + (s * w) / 4, y: 0, z, h: 0.45, yaw: 0, furniture: true, reach: 1.3 });
  f.draw((k) => { k.box(vcMat(0.6), cloth, x, 0.39, z, w, 0.12, 0.56); for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(vcMat(0.4), ESPRESSO, x + s * (w / 2 - 0.12), 0.17, z + t * 0.2, 0.07, 0.34, 0.07); k.box(vcMat(0.4), ESPRESSO, x, 0.3, z, w - 0.1, 0.05, 0.46); });
}
/** A chair of brown leather that turns on a steel foot, its back round one's ears. */
export function swivel(k: Kit, x: number, z: number, rot: number, c = 0xa4582c): void {
  k.at(x, 0, z, rot, () => {
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.78; k.box(vcMat(0.3, 0.8), STEEL, Math.sin(a) * 0.18, 0.04, Math.cos(a) * 0.18, 0.06, 0.04, 0.38, a); }
    k.cyl(vcMat(0.3, 0.8), STEEL, 0, 0.2, 0, 0.04, 0.04, 0.3, 8); k.box(vcMat(0.5), c, 0, 0.4, 0.03, 0.66, 0.16, 0.66);
    for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8 - 0.5) * 3.9; const d = Math.abs(i - 4) / 4; const h = 0.86 - d * d * 0.5; k.box(vcMat(0.5), i % 2 ? c : 0x9a5028, Math.sin(a) * 0.43, 0.34 + h / 2, Math.cos(a) * 0.41, 0.23, h, 0.1, a, -0.1); }
  });
}

// ---------------------------------------------------------------- what hangs

/** A cloud of orange glass, splinters every way, lit from within; three threads to the ceiling. */
export function cloud(k: Kit, x: number, y: number, z: number, rx: number, rz: number, cy: number, n = 260): void {
  const r = chances(83);
  for (let i = 0; i < n; i++) {
    const [a, c] = [r() * Math.PI * 2, r() * 2 - 1];
    const q = 0.62 + r() * 0.4;
    const s = Math.sqrt(1 - c * c);
    const g = new THREE.ConeGeometry(0.035 + r() * 0.035, 0.34 + r() * 0.34, 3, 1, true).rotateZ(r() * 6).rotateY(r() * 6);
    k.add(g, glowMat(), pick([0xff7a2a, 0xe8481c, 0xffa64a, 0xd8380f, 0xffc46a, 0xf26022], r()), x + Math.cos(a) * s * rx * q, y + c * 0.44 * q, z + Math.sin(a) * s * rz * q);
  }
  k.add(new THREE.SphereGeometry(1, 12, 8).scale(rx * 0.66, 0.26, rz * 0.66), glowMat(), 0xffb050, x, y, z);
  for (const s of [-0.5, 0, 0.5]) k.cyl(vcMat(0.3, 0.8), STEEL, x + s * rx, (y + cy) / 2, z, 0.008, 0.008, cy - y, 4);
}
/** Empty bottles hung by their necks in rings, the inner rings lower: the lamp of The Salted Lime. */
export function bottles(k: Kit, x: number, z: number, r: number, y0: number, y1: number): void {
  const rows = 6;
  for (let j = 0; j < rows; j++) {
    const q = r * (1 - j * 0.145);
    const n = Math.round(q * 11);
    for (let i = 0; i < n; i++) {
      const a = ((i + (j % 2) / 2) / n) * Math.PI * 2;
      const [u, v] = [x + Math.cos(a) * q, z + Math.sin(a) * q];
      for (let t = 0; t <= j; t++) { const y = y1 - 0.34 - t * ((y1 - y0 - 0.4) / rows); k.add(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 5, 1, true), glowMat(), [0xfff2cc, 0xe8cf94, 0xfffaf0, 0xd8b878][(i * 3 + j + t) % 4], u, y, v); k.add(new THREE.CylinderGeometry(0.05, 0.018, 0.16, 5, 1, true), glowMat(), 0xc8a868, u, y - 0.2, v); if (t && i % 2) break; }
    }
    k.add(new THREE.TorusGeometry(q, 0.025, 4, 36).rotateX(Math.PI / 2), vcMat(0.35, 0.7), 0x6a5a44, x, y1 - 0.14, z);
  }
  k.add(new THREE.CircleGeometry(r + 0.2, 36).rotateX(Math.PI / 2), vcMat(0.4, 0.4), 0x4a3a2c, x, y1, z);
  k.add(new THREE.CircleGeometry(r * 0.5, 24).rotateX(Math.PI / 2), glowMat(), 0xfff0cc, x, y1 - 0.03, z);
}
/** A band of red glass blocks round (x, z) at radius r, from angle a0 to a1, both faces. */
export function redWall(k: Kit, sheet: Fitout['sheet'], px: Px, x: number, z: number, r: number, a0: number, a1: number, y0: number, y1: number): void {
  const n = Math.max(1, Math.round(((a1 - a0) * r) / 1.1));
  for (let i = 0; i < n; i++) {
    const a = a0 + ((i + 0.5) * (a1 - a0)) / n;
    const w = 2 * r * Math.tan((a1 - a0) / n / 2);
    k.at(x + Math.cos(a) * r, 0, z + Math.sin(a) * r, Math.PI / 2 - a, () => { const cut: Px = [px[0] + ((i * 24) % 48), px[1], 72, Math.min(120, Math.round(((y1 - y0) / (w / 3)) * 24))]; for (const s of [0, Math.PI]) sheet.quad(k, cut, 0, (y0 + y1) / 2, s ? -0.09 : 0.09, w * (s ? 0.985 : 1.01), y1 - y0, s); for (const y of [y0, y1]) k.box(vcMat(0.5), 0x5a4232, 0, y, 0, w + 0.03, 0.08, 0.3); });
  }
}
/** A long slot of light let into a ceiling. */
export const slot = (k: Kit, x: number, y: number, z: number, w: number, d: number, c = 0xfff4dc): void => { k.box(vcMat(0.5), 0x3a3028, x, y + 0.012, z, w + 0.1, 0.02, d + 0.1); k.box(glowMat(), c, x, y - 0.004, z, w, 0.02, d); };
/** A round hollow in a ceiling with a ring of amber light inside it: its rim at y, `rise` deep. */
export function hollow(k: Kit, x: number, z: number, r: number, y: number, rise: number, rim = 0xd8cdb8, glow = 0xffb04a): void {
  k.add(new THREE.CylinderGeometry(r, r, rise, 40, 1, true).scale(-1, 1, 1), vcMat(0.8), rim, x, y + rise / 2, z); k.add(new THREE.CircleGeometry(r, 40).rotateX(Math.PI / 2), vcMat(0.8), 0xe8dcc4, x, y + rise, z);
  k.add(new THREE.RingGeometry(r * 0.7, r, 40).rotateX(Math.PI / 2), glowMat(), glow, x, y + rise - 0.01, z); k.add(new THREE.CylinderGeometry(r * 0.7, r * 0.7, rise * 0.5, 40, 1, true), vcMat(0.8), rim, x, y + rise * 0.75, z); k.add(new THREE.CircleGeometry(r * 0.7, 40).rotateX(Math.PI / 2), vcMat(0.8), rim, x, y + rise * 0.5, z);
  k.add(new THREE.TorusGeometry(r + 0.02, 0.09, 6, 44).rotateX(Math.PI / 2), vcMat(0.5), BRONZE, x, y, z);
}
