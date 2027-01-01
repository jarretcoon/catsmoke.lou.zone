import * as THREE from 'three';
import { Kit, glowMat, vcMat } from './interiorKit';
import { carpet } from './newFloorKit';
import { canvasTex, mapLit } from './themedKit';

/* What the rooms of the Suncoast are painted with, after photographs of them since the renovation, drawn anew: the carpet like a reef, the stone of the hall, the wall of leaves
 * behind the front desk, the floor of the bar, wood laid in a herringbone; and three things that hang from its ceilings: the vault over the tables, the ribbon of glass, the globes. */

type G = CanvasRenderingContext2D;
/** The same row of chances every time. */
const chances = (seed: number): (() => number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const pick = <T>(list: readonly T[], r: number): T => list[Math.floor(r * list.length) % list.length];

// ---------------------------------------------------------------- floors

/** Deep teal drawn over with long strokes, on it blossoms of orange and coral, stones of dark blue, fans of fine gold. */
export const reef = (): THREE.MeshStandardMaterial =>
  carpet('suncoast-reef', '#0f5c66', (g, S, wrap) => {
    const r = chances(17);
    for (let i = 0; i < 900; i++) { const [x, y, l] = [r() * S, r() * S, 10 + r() * 46]; const c = pick(['rgba(26,128,132,0.5)', 'rgba(8,60,74,0.55)', 'rgba(44,150,146,0.34)', 'rgba(14,44,70,0.5)', 'rgba(196,150,70,0.16)'], r()); wrap(x, y, 50, (px, py) => { g.strokeStyle = c; g.lineWidth = 1.4 + (i % 4); g.beginPath(); g.moveTo(px - l / 2, py + 5); g.quadraticCurveTo(px, py - 7, px + l / 2, py + 1); g.stroke(); }); }
    // stones of dark blue with a pale edge
    for (const [x, y, w, a] of [[92, 402, 74, 0.4], [330, 52, 66, -0.5], [452, 300, 60, 0.9], [214, 226, 48, 0.2]] as const) wrap(x, y, w + 10, (px, py) => { g.save(); g.translate(px, py); g.rotate(a); g.fillStyle = '#12304e'; g.beginPath(); g.ellipse(0, 0, w, w * 0.56, 0, 0, 7); g.fill(); g.strokeStyle = '#2f9a98'; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(70,120,160,0.5)'; g.beginPath(); g.ellipse(-w * 0.2, -w * 0.14, w * 0.5, w * 0.2, 0, 0, 7); g.fill(); g.restore(); });
    // fans of coral: branches out of one foot
    for (const [x, y, l, a, c] of [[262, 420, 96, -1.4, '#d8a24a'], [34, 226, 86, -0.4, '#e2622e'], [420, 172, 92, 2.5, '#d8a24a'], [160, 96, 76, 1.2, '#e2622e']] as const) wrap(x, y, l + 8, (px, py) => { for (let i = 0; i < 13; i++) { const q = a + (i - 6) * 0.15; const e = l * (0.7 + ((i * 5) % 7) * 0.05); g.strokeStyle = c; g.lineWidth = 3.4; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(q + 0.16) * e * 0.5, py + Math.sin(q + 0.16) * e * 0.5, px + Math.cos(q) * e, py + Math.sin(q) * e); g.stroke(); g.lineWidth = 1.8; for (const t of [0.55, 0.75]) { g.beginPath(); g.moveTo(px + Math.cos(q) * e * t, py + Math.sin(q) * e * t); g.lineTo(px + Math.cos(q + 0.24) * e * (t + 0.17), py + Math.sin(q + 0.24) * e * (t + 0.17)); g.stroke(); } } });
    // blossoms: broad petals in two shades, a dark heart
    for (const [x, y, w, a] of [[150, 322, 60, 0.2], [382, 420, 68, 0.9], [60, 90, 54, 1.7], [302, 166, 58, 2.4], [476, 60, 46, 0.5]] as const) wrap(x, y, w * 1.4, (px, py) => {
      for (let i = 0; i < 5; i++) { const q = a + (i / 5) * Math.PI * 2; g.save(); g.translate(px + Math.cos(q) * w * 0.56, py + Math.sin(q) * w * 0.56); g.rotate(q); g.fillStyle = ['#ef7a2a', '#e2552c', '#f29a3e'][i % 3]; g.beginPath(); g.ellipse(0, 0, w * 0.6, w * 0.4, 0, 0, 7); g.fill(); g.fillStyle = ['#f8b45e', '#f0803e', '#f6c67a'][i % 3]; g.beginPath(); g.ellipse(w * 0.14, 0, w * 0.36, w * 0.2, 0.2, 0, 7); g.fill(); g.strokeStyle = 'rgba(140,34,20,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-w * 0.5, 0); g.lineTo(w * 0.4, 0); g.stroke(); g.restore(); }
      g.fillStyle = '#123048'; g.beginPath(); g.arc(px, py, w * 0.22, 0, 7); g.fill(); g.fillStyle = '#f4d08a'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(px + Math.cos(i * 0.9) * w * 0.14, py + Math.sin(i * 0.9) * w * 0.14, 2.6, 0, 7); g.fill(); }
    });
  });

/** Polished stone set like broken ice: cream and honey pieces, every one with veins of its own. */
export const ice = (): THREE.MeshStandardMaterial =>
  carpet('suncoast-ice', '#d9cdbb', (g, S) => {
    const r = chances(29);
    const n = 5; const q = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const s of [0, 1]) {
      const p = (s ? [[1, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [0, 1]]).map(([a, c]) => [(((i + j) % 2 ? 1 - a : a) + i) * q, (c + j) * q]);
      g.save(); g.beginPath(); p.forEach(([x, y], e) => (e ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = pick(['#dfd4c4', '#cbbba4', '#e6ddd0', '#c2ae94', '#d6c8b4'], r()); g.fill(); g.clip();
      const a = r() * 3; for (let v = 0; v < 6; v++) { g.strokeStyle = pick(['rgba(150,120,88,0.5)', 'rgba(255,250,240,0.7)', 'rgba(120,96,74,0.34)'], r()); g.lineWidth = 1 + r() * 3; const [x, y] = [(i + r()) * q, (j + r()) * q]; g.beginPath(); g.moveTo(x - Math.cos(a) * q, y - Math.sin(a) * q); g.quadraticCurveTo(x + r() * 20, y + r() * 20, x + Math.cos(a) * q, y + Math.sin(a) * q); g.stroke(); }
      g.restore(); g.strokeStyle = 'rgba(110,92,74,0.42)'; g.lineWidth = 1.6; g.stroke();
    }
  }, 0.84);

/** Pale plates of stone, laid in rows: the walk through the casino. */
export const plates = (): THREE.MeshStandardMaterial =>
  carpet('suncoast-plates', '#d8c9b2', (g, S) => {
    const r = chances(3);
    for (let j = 0; j < 6; j++) for (let i = -1; i < 3; i++) { const [x, y] = [i * (S / 2) + (j % 2) * (S / 4), (j * S) / 6]; g.fillStyle = pick(['#dccdb6', '#d4c4ac', '#e2d5c0', '#cfbea4'], j % 2 && i === 2 ? 0.1 : r()); g.fillRect(x + 1, y + 1, S / 2 - 2, S / 6 - 2); for (let v = 0; v < 4; v++) { g.fillStyle = 'rgba(160,136,104,0.14)'; g.fillRect(x + 6, y + 8 + v * 19, S / 2 - 12, 3 + v); } }
  }, 0.62);

/** Black stone with long rounded bars of gold and pearl, as under the West Bar. */
export const bars = (): THREE.MeshStandardMaterial =>
  carpet('suncoast-bars', '#17130f', (g, S) => {
    const c = ['#c49a50', '#e6dac2', '#7a5c30', '#d8b46a', '#a89a84'];
    for (let j = 0; j < 8; j++) for (let i = -1; i < 3; i++) { const [w, h] = [S / 2 - 26, S / 8 - 16]; const [x, y] = [(i * S) / 2 + (j % 2) * (S / 4) + 13, (j * S) / 8 + 8]; const s = g.createLinearGradient(x, y, x + w, y + h); const at = (((j * 2 + (((i + 2) % 2) + 2)) % 5) + 5) % 5; s.addColorStop(0, c[at]); s.addColorStop(0.5, '#efe2c4'); s.addColorStop(1, c[(at + 2) % 5]); g.fillStyle = s; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); g.strokeStyle = 'rgba(255,240,200,0.5)'; g.lineWidth = 2; g.stroke(); }
  }, 0.82);

/** Wood laid in a herringbone. */
export const bones = (id: 'dark' | 'pale'): THREE.MeshStandardMaterial =>
  carpet(`suncoast-bones-${id}`, id === 'dark' ? '#3a2416' : '#a98864', (g, S) => {
    const r = chances(id === 'dark' ? 7 : 13);
    const tones = id === 'dark' ? ['#4a2f1e', '#3c2517', '#573824', '#462a19'] : ['#b8956e', '#a8845e', '#c6a47c', '#b08c66'];
    const n = 4; const [q, w] = [S / n, S / 16];
    for (let i = 0; i < n; i++) for (let j = -2; j < 18; j++) { const c = tones[(j + 16 + i) % 4]; const s = i % 2 ? 1 : -1; g.fillStyle = c; g.beginPath(); const y = j * w; g.moveTo(i * q, y + (s > 0 ? 0 : q)); g.lineTo((i + 1) * q, y + (s > 0 ? q : 0)); g.lineTo((i + 1) * q, y + (s > 0 ? q : 0) + w); g.lineTo(i * q, y + (s > 0 ? 0 : q) + w); g.fill(); g.strokeStyle = 'rgba(20,10,4,0.5)'; g.lineWidth = 1.6; g.stroke(); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(20,10,4,${0.05 + r() * 0.08})`; g.fillRect(r() * S, r() * S, 1.4, 10 + r() * 20); }
  }, 0.55);

// ---------------------------------------------------------------- the wall behind the front desk

const kept = new Map<string, THREE.Material>();
const once = (id: string, make: () => THREE.Material): THREE.Material => { let m = kept.get(id); if (!m) kept.set(id, (m = make())); return m; };

/** Small stones: great leaves and seed pods, some plain with a line of gold round them, some rose, wine, amber. */
export const leaves = (): THREE.Material => once('leaves', () => mapLit(canvasTex(1024, 340, (g, W, H) => {
  const r = chances(43);
  g.fillStyle = '#e9ded0'; g.fillRect(0, 0, W, H);
  const leaf = (x: number, y: number, l: number, w: number, a: number, c: string | null): void => {
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, -l * 0.24, w * 0.95, -l * 0.8, 0, -l); g.bezierCurveTo(-w * 0.5, -l * 0.76, -w * 0.66, -l * 0.26, 0, 0); g.closePath();
    if (c) { g.fillStyle = c; g.fill(); }
    g.strokeStyle = '#b08a48'; g.lineWidth = 2.6; g.stroke();
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(w * 0.24, -l * 0.5, 0, -l * 0.94); g.lineWidth = 1.5; g.stroke();
    g.restore();
  };
  for (let i = 0; i < 34; i++) leaf((i * 79) % W, H * (0.42 + ((i * 37) % 70) / 100), 120 + ((i * 53) % 90), 34 + ((i * 17) % 26), -0.9 + ((i * 29) % 19) / 10, i % 4 === 1 ? '#f4ece0' : null);
  for (const [x, y, l, w, a, c] of [[96, 250, 176, 62, 0.5, '#b5474a'], [196, 170, 120, 46, -0.7, '#6e2030'], [330, 330, 190, 60, 0.24, '#c05a58'], [452, 214, 150, 58, -0.4, '#a83a40'], [580, 330, 166, 54, 0.6, '#5e1c2a'], [668, 190, 140, 56, -0.2, '#c86a62'], [800, 320, 196, 64, 0.34, '#b5474a'], [930, 214, 150, 52, -0.5, '#7a2434'], [540, 130, 84, 32, 1, '#d59a4a'], [262, 96, 74, 28, 0.9, '#d59a4a'], [880, 120, 78, 30, -1.1, '#d59a4a']] as const) leaf(x, y, l, w, a, c);
  for (let i = 0; i < 9; i++) { const [x, y] = [60 + i * 118, H - 24 - (i % 3) * 16]; g.fillStyle = i % 2 ? '#d59a4a' : '#b5474a'; g.beginPath(); g.arc(x, y, 26, Math.PI, 0); g.fill(); g.strokeStyle = '#b08a48'; g.stroke(); }
  // (all of it cut into stones no wider than a thumb)
  for (let y = 0; y < H; y += 6) for (let x = 0; x < W; x += 6) { g.fillStyle = r() < 0.5 ? `rgba(255,250,240,${r() * 0.2})` : `rgba(90,50,40,${r() * 0.13})`; g.fillRect(x, y, 5, 5); }
  g.fillStyle = 'rgba(120,96,80,0.24)'; for (let x = 0; x < W; x += 6) g.fillRect(x + 5, 0, 1, H); for (let y = 0; y < H; y += 6) g.fillRect(0, y + 5, W, 1);
}), 0.5));

// ---------------------------------------------------------------- overhead

/** The long vault over the tables: round its foot a line of light, ribs that rise in a quarter of an ellipse, bright plaster between them, in its middle an oval of deep squares. */
export function vault(k: Kit, x: number, z: number, a: number, c: number, y0: number, y1: number): void {
  const N = 44;
  const rows = 6;
  const drop = 0.56;
  // (point `t` of the way up at angle q: 0 at the foot, 1 at the edge of the oval in the middle)
  const at = (q: number, t: number, down = 0): THREE.Vector3 => { const e = t * (Math.PI / 2); const s = 1 - drop * (1 - Math.cos(e)); return new THREE.Vector3(x + Math.cos(q) * a * s, y0 + Math.sin(e) * (y1 - y0) - down, z + Math.sin(q) * c * s); };
  const inner = 1 - drop;
  const [pos, col]: [number[], number[]] = [[], []];
  const tint = new THREE.Color();
  for (let i = 0; i < N; i++) for (let j = 0; j < rows; j++) {
    const [q, p] = [(i / N) * Math.PI * 2, ((i + 1) / N) * Math.PI * 2];
    const [t, s] = [j / rows, (j + 1) / rows];
    for (const [w, h] of [[q, t], [p, t], [q, s], [p, t], [p, s], [q, s]] as const) { const v = at(w, h); pos.push(v.x, v.y, v.z); tint.set(0xfff0d4).multiplyScalar(0.5 + 0.42 * Math.pow(1 - h, 1.6)); col.push(tint.r, tint.g, tint.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  k.painted(g, glowMat(), 0, 0, 0);
  // the ribs, a thin line of light along each
  const beam = (p: THREE.Vector3, q: THREE.Vector3, w: number, h: number, m: THREE.Material, color: number): void => { const d = q.clone().sub(p); const l = d.length(); const flat = Math.hypot(d.x, d.z); k.box(m, color, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, w, h, l + 0.05, Math.atan2(d.x, d.z), -Math.atan2(d.y, flat)); };
  for (let i = 0; i < N; i += 2) for (let j = 0; j < rows; j++) beam(at((i / N) * Math.PI * 2, j / rows, 0.14), at((i / N) * Math.PI * 2, (j + 1) / rows, 0.14), 0.34, 0.26, vcMat(0.75), 0xd8cdb8);
  for (let i = 0; i < N; i++) {
    const [q, p] = [(i / N) * Math.PI * 2, ((i + 1) / N) * Math.PI * 2];
    beam(at(q, 0, 0.02), at(p, 0, 0.02), 0.7, 0.34, vcMat(0.7), 0xe6dcc8); beam(at(q, 0, -0.2), at(p, 0, -0.2), 0.3, 0.05, glowMat(), 0xffdfa4);
    beam(at(q, 1, 0.2), at(p, 1, 0.2), 0.7, 0.42, vcMat(0.7), 0xe6dcc8); beam(at(q, 1, 0.44), at(p, 1, 0.44), 0.3, 0.05, vcMat(0.4, 0.5), 0xb09468);
  }
  // the middle: beams both ways under lit plaster
  const [e, d] = [a * inner, c * inner];
  k.add(new THREE.CircleGeometry(1, 40).rotateX(Math.PI / 2).scale(e, 1, d), glowMat(), 0xd8c8a4, x, y1 - 0.02, z);
  for (let u = -Math.floor(e / 2) * 2; u <= e; u += 2) { const l = 2 * d * Math.sqrt(Math.max(0, 1 - (u / e) ** 2)); if (l > 1) k.box(vcMat(0.75), 0xd8cdb8, x + u, y1 - 0.2, z, 0.34, 0.34, l); }
  for (const v of [-0.55, 0, 0.55]) k.box(vcMat(0.75), 0xd8cdb8, x, y1 - 0.22, z + v * d, 2 * e * Math.sqrt(1 - v * v), 0.34, 0.34);
  for (let u = -Math.floor(e / 2) * 2 + 1; u < e; u += 2) for (const v of [-0.28, 0.28]) if ((u / e) ** 2 + v * v < 0.8) k.can(x + u, y1 - 0.03, z + v * d, 0.13, 0xfff4dc);
}

/** A ribbon of bent glass plates that runs in a long S, plates of a second row under it. */
export function ribbon(k: Kit, x: number, z: number, half: number, wave: number, y: number, cy: number): void {
  const n = 30;
  const p = (t: number): [number, number] => [x + Math.sin(t * Math.PI * 1.5) * wave, z + t * half];
  for (let i = 0; i < n; i++) {
    const [t, s] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1];
    const [[ax, az], [cx, cz]] = [p(t), p(s)];
    const r = Math.atan2(cx - ax, cz - az);
    const [mx, mz] = [(ax + cx) / 2, (az + cz) / 2];
    for (const [j, o] of [-0.34, 0.34].entries()) { const [ox, oz] = [Math.cos(r) * o, -Math.sin(r) * o]; const h = 0.5 + ((i * 5 + j * 3) % 4) * 0.05; k.box(glowMat(), (i + j) % 3 ? 0xe8e2d2 : 0xfff6e2, mx + ox, y - ((i + j) % 3) * 0.07, mz + oz, 0.03, h, 0.5, r); k.box(glowMat(), 0xb8b2a4, mx + ox * 0.72, y - 0.42 - ((i * 3 + j) % 3) * 0.05, mz + oz * 0.72, 0.025, 0.26, 0.3, r); }
    k.box(vcMat(0.25, 0.85), 0xc8c4ba, mx, y + 0.34, mz, 0.86, 0.04, Math.hypot(cx - ax, cz - az) + 0.04, r);
    if (i % 5 === 2) k.cyl(vcMat(0.25, 0.85), 0xc8c4ba, mx, (y + 0.34 + cy) / 2, mz, 0.015, 0.015, cy - y - 0.34, 5);
  }
}

/** Eight milky globes on a ring of brass. */
export function globes(k: Kit, x: number, z: number, y: number, cy: number, r = 0.55): void {
  k.cyl(vcMat(0.35, 0.7), 0xb8945a, x, (y + cy) / 2, z, 0.018, 0.018, cy - y, 6); k.cyl(vcMat(0.35, 0.7), 0xb8945a, x, cy - 0.03, z, 0.14, 0.14, 0.05, 12);
  for (let i = 0; i < 8; i++) { const q = (i / 8) * Math.PI * 2; k.add(new THREE.SphereGeometry(0.15, 9, 7), glowMat(), 0xfff0d2, x + Math.cos(q) * r, y - 0.04, z + Math.sin(q) * r); k.box(vcMat(0.35, 0.7), 0xb8945a, x + (Math.cos(q) * r) / 2, y + 0.04, z + (Math.sin(q) * r) / 2, 0.02, 0.02, r, Math.PI / 2 - q); }
}

/** A lamp like a fountain: rods of clear glass that hang in rings, the longest in the middle. */
export function fringe(k: Kit, x: number, z: number, y: number, cy: number, r: number): void {
  k.cyl(vcMat(0.25, 0.85), 0xd8d2c4, x, cy - 0.05, z, r + 0.1, r + 0.1, 0.1, 28);
  for (const [j, [q, n, l]] of ([[1, 30, 0.6], [0.72, 22, 0.95], [0.44, 14, 1.3], [0.16, 6, 1.6]] as const).entries()) { const top = cy - 0.1; const h = (cy - y) * (l / 1.6); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + j * 0.2; k.box(glowMat(), (i + j) % 3 ? 0xffe2b0 : 0xfff6e0, x + Math.cos(a) * r * q, top - h / 2 + ((i * 7) % 5) * 0.03, z + Math.sin(a) * r * q, 0.045, h, 0.045, a); } }
}

/** A plant with broad leaves in a tall pot of dark metal. */
export function broadleaf(k: Kit, x: number, z: number, h: number, pot = 0x3a302a): void {
  k.cyl(vcMat(0.4, 0.4), pot, x, 0.36, z, 0.3, 0.24, 0.72, 12); k.cyl(vcMat(0.9), 0x2a1c12, x, 0.71, z, 0.27, 0.27, 0.03, 12);
  for (let i = 0; i < 11; i++) {
    const q = i * 2.4; const t = i / 10; const y = 0.9 + (h - 1.1) * (0.3 + 0.7 * t); const out = 0.62 - t * 0.34;
    const g = new THREE.CircleGeometry(0.3, 7).scale(0.72, 1.25, 1);
    k.add(g, leafMat(), [0x2f6a34, 0x3a7a3c, 0x255a2c][i % 3], x + Math.cos(q) * out, y, z + Math.sin(q) * out, Math.PI / 2 - q, -0.7 + t * 0.3);
    k.box(vcMat(0.8), 0x3f6a34, x + Math.cos(q) * out * 0.5, (y + 0.7) / 2 + 0.06, z + Math.sin(q) * out * 0.5, 0.025, y - 0.6, 0.025, -q, 0, -out * 0.55 / Math.max(0.4, y - 0.6));
  }
}
const leafMat = (): THREE.Material => once('leaf', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }));
