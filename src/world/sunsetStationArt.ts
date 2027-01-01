import * as THREE from 'three';
import { CASINO, GAUDI, PLAZA } from '../realMap/sunsetStationFacts.ts';
import { Kit, glowMat, vcMat } from './interiorKit';
import { carpet } from './newFloorKit';
import { canvasTex, mapGlow, mapLit } from './themedKit';

/* What the rooms of Sunset Station are painted with, after photographs of the real ones, drawn anew: the red carpet of mosaic rings, the broken tiles, the coloured glass of the
 * Gaudi Bar (a sun whose rays turn to flames and the flames to water), the sky over the small town; and the canopy of plaster that holds that glass. */

type G = CanvasRenderingContext2D;
/** The same row of chances every time. */
const chances = (seed: number): (() => number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const pick = <T>(list: readonly T[], r: number): T => list[Math.floor(r * list.length) % list.length];

// ---------------------------------------------------------------- floors

/** Dark red with rings of small stones, gold and cream, that touch and cross. */
export const swirls = (): THREE.MeshStandardMaterial =>
  carpet('sunset-swirls', '#6e1016', (g, S, wrap) => {
    const r = chances(11);
    for (let i = 0; i < 1500; i++) { g.fillStyle = pick(['rgba(214,166,84,0.5)', 'rgba(150,24,30,0.7)', 'rgba(60,8,12,0.6)', 'rgba(236,214,164,0.42)'], r()); g.save(); g.translate(r() * S, r() * S); g.rotate(r() * 3); g.fillRect(-4, -2.4, 7, 4.4); g.restore(); }
    const rings: [number, number, number][] = [[120, 128, 118], [366, 92, 92], [300, 316, 126], [84, 372, 104], [470, 430, 84], [486, 236, 62], [216, 478, 56]];
    for (const [x, y, q] of rings) wrap(x, y, q + 6, (px, py) => {
      g.fillStyle = '#7e131a'; g.beginPath(); g.arc(px, py, q, 0, 7); g.fill();
      for (let e = q - 4, j = 0; e > 5; e -= 11, j++) {
        const c = ['#d9a854', '#a01c22', '#ecd9ac', '#8a1218', '#c4822e'][j % 5];
        g.strokeStyle = c; g.lineWidth = j % 2 ? 7.4 : 5; g.setLineDash(j % 2 ? [13, 3.4] : [7, 3]); g.beginPath(); g.arc(px, py, e, 0, Math.PI * 2); g.stroke();
      }
      g.setLineDash([]);
      g.fillStyle = '#ecd9ac'; g.beginPath(); g.arc(px, py, 4, 0, 7); g.fill();
    });
  });

/** Red with pale and brown lines that cross on the slant, as before the wall of screens. */
export const stripes = (): THREE.MeshStandardMaterial =>
  carpet('sunset-stripes', '#a3161e', (g, S) => {
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#8c1118' : '#b11c25'; g.fillRect((i * S) / 4, 0, S / 4, S); }
    for (const [at, w, c] of [[40, 10, '#e9d3b4'], [58, 4, '#4a2a20'], [70, 10, '#e9d3b4'], [250, 6, '#4a2a20'], [330, 12, '#e9d3b4'], [350, 5, '#4a2a20'], [456, 5, '#e9d3b4']] as const) { g.fillStyle = c; g.fillRect(at, 0, w, S); if (w > 9) { g.globalAlpha = 0.85; g.fillRect(0, at * 0.9 + 20, S, w * 0.7); g.globalAlpha = 1; } }
  });

/** Pale stone with a small dark tile on every other corner. */
export const plazaTiles = (): THREE.MeshStandardMaterial =>
  carpet('sunset-plaza', '#d9c7a4', (g, S) => {
    const r = chances(5);
    const n = 6; const q = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = pick(['#dccaa8', '#d2bd98', '#e2d3b4', '#cdb890'], r()); g.fillRect(i * q + 1, j * q + 1, q - 2, q - 2); }
    g.fillStyle = 'rgba(120,96,66,0.55)'; for (let i = 0; i < n; i++) { g.fillRect(i * q - 1, 0, 2, S); g.fillRect(0, i * q - 1, S, 2); }
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { g.save(); g.translate(i * q, j * q); g.rotate(Math.PI / 4); g.fillStyle = (i + j) % 2 ? '#3c5a5e' : '#5a3424'; if (i % n === 0 && j % n === 0) g.fillStyle = '#5a3424'; g.fillRect(-15, -15, 30, 30); g.fillStyle = 'rgba(255,240,210,0.35)'; g.fillRect(-6, -6, 12, 12); g.restore(); }
  }, 0.6);

/** Tiles of burnt clay with a blue one between them. */
export const clayTiles = (): THREE.MeshStandardMaterial =>
  carpet('sunset-clay', '#b06a48', (g, S) => {
    const r = chances(9);
    const n = 8; const q = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = pick(['#b46e4a', '#a96444', '#c07c56', '#9e5b3e'], r()); g.fillRect(i * q + 1.5, j * q + 1.5, q - 3, q - 3); }
    for (let i = 0; i <= n; i += 2) for (let j = 0; j <= n; j += 2) { g.fillStyle = '#2f6a80'; g.fillRect(i * q - 10, j * q - 10, 20, 20); g.fillStyle = '#e8dcc0'; g.beginPath(); g.arc(i * q, j * q, 5, 0, 7); g.fill(); }
  }, 0.5);

/** White marble with veins of grey and gold. */
export const marble = (): THREE.MeshStandardMaterial =>
  carpet('sunset-marble', '#efe9df', (g, S, wrap) => {
    const r = chances(21);
    for (let i = 0; i < 26; i++) { let [x, y] = [r() * S, r() * S]; const a = 0.6 + r() * 0.5; const pts: [number, number][] = []; for (let j = 0; j < 9; j++) { pts.push([x, y]); x += Math.cos(a) * 26 + (r() - 0.5) * 26; y += Math.sin(a) * 26 + (r() - 0.5) * 22; } wrap(pts[4][0], pts[4][1], 170, (px, py) => { g.strokeStyle = pick(['rgba(150,140,130,0.5)', 'rgba(196,160,104,0.5)', 'rgba(110,104,100,0.45)'], i / 26); g.lineWidth = 1 + (i % 3) * 1.3; g.beginPath(); pts.forEach(([u, v], j) => (j ? g.lineTo(u - pts[4][0] + px, v - pts[4][1] + py) : g.moveTo(u - pts[4][0] + px, v - pts[4][1] + py))); g.stroke(); }); }
  }, 0.78);

/** Plates and tiles broken up and set again: grey, blue and green pieces, round ones in colours between them. */
export const mosaic = (): THREE.MeshStandardMaterial =>
  carpet('sunset-mosaic', '#c8c4b8', (g, S, wrap) => {
    const r = chances(31);
    const n = 17; const q = S / n;
    // (a net of points a little out of place; each mesh of it is one piece)
    const net = Array.from({ length: n * n }, () => [(r() - 0.5) * q * 0.62, (r() - 0.5) * q * 0.62]);
    const at = (i: number, j: number): [number, number] => { const [dx, dy] = net[((i + n) % n) * n + ((j + n) % n)]; return [i * q + dx, j * q + dy]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const p = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const c = pick(['#8fa3ae', '#b9c4c6', '#5d7f96', '#e6e6de', '#7f98a0', '#3f6f92', '#a8bcb6', '#d4d8d2', '#567f86', '#2f5478'], r());
      const [mx, my] = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2];
      wrap(mx, my, q * 1.2, (px, py) => { g.fillStyle = c; g.beginPath(); p.forEach(([u, v], e) => { const [x, y] = [px + (u - mx) * 0.88, py + (v - my) * 0.88]; if (e) g.lineTo(x, y); else g.moveTo(x, y); }); g.fill(); });
    }
    for (let i = 0; i < 15; i++) wrap(r() * S, r() * S, 34, (px, py) => { const e = 14 + (i % 3) * 7; for (const [t, c] of [[1.12, '#dcd8cc'], [1, pick(['#b8402c', '#1f5fa8', '#e0a030', '#2f8a64', '#7a3a8a'], i / 15)], [0.66, '#efe9da'], [0.42, pick(['#1f5fa8', '#e0a030', '#b8402c'], i / 15)]] as const) { g.fillStyle = c; g.beginPath(); g.arc(px, py, e * t, 0, 7); g.fill(); } });
  }, 0.72);

// ---------------------------------------------------------------- the glass

/** One piece of glass: its colour, a lighter streak, the lead round it. */
function piece(g: G, pts: readonly (readonly [number, number])[], c: string, lead: number): void {
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  g.fillStyle = c; g.fill(); g.lineWidth = lead; g.strokeStyle = '#160c0a'; g.stroke();
}
const SUNNY = ['#ffe640', '#ffd21e', '#fff27c', '#ffbe14', '#ffdc3a'];
const EMBER = ['#d41c0c', '#b01208', '#e83a14', '#ff5a1a', '#8c0c0a', '#c8260e'];
const BLAZE = ['#ff8a1c', '#ff6a16', '#ffa62a', '#e8480f'];
const WATER = ['#1a56cc', '#2784e2', '#0d3494', '#36b0ea', '#1b9a8c', '#7cd2f2', '#1240a8', '#0f7a86'];

/**
 * A sun of coloured glass at `sun`, its yellow rays wavy like flames over red; far out the red goes over into blue and green water. In metres on a sheet `wide` by `tall`,
 * `px` dots to the metre; what leaves the sheet on one side comes in on the other.
 */
export function sunGlass(g: G, wide: number, tall: number, px: number, sun: readonly [number, number], o: { rays: number; reach: number; far: number; seed: number }): void {
  const r = chances(o.seed);
  g.fillStyle = '#7a1008'; g.fillRect(0, 0, wide * px, tall * px);
  g.lineJoin = 'round';
  const steps: number[] = [0.42]; while (steps[steps.length - 1] < o.far) steps.push(steps[steps.length - 1] + 0.24 + steps[steps.length - 1] * 0.055);
  const edge = (i: number, q: number): number => {
    const mid = (Math.floor(i / 2) / o.rays) * Math.PI * 2;
    // a yellow ray: broad at the sun, a thread far out; both its edges swing together
    const half = (Math.PI / o.rays) * Math.max(0.16, 0.62 - q * 0.075 + 0.12 * Math.sin(q * 2.3 + Math.floor(i / 2) * 2.1));
    return mid + (i % 2 ? half : -half) + 0.13 * Math.sin(q * 1.15 + Math.floor(i / 2) * 1.7) * Math.min(1, q / 2);
  };
  const cells: [readonly (readonly [number, number])[], string][] = [];
  for (let i = 0; i < o.rays * 2; i++) for (let j = 1; j < steps.length; j++) {
    const [q0, q1] = [steps[j - 1], steps[j]];
    const yellow = i % 2 === 0;
    const next = (q: number): number => (i === o.rays * 2 - 1 ? edge(0, q) + Math.PI * 2 : edge(i + 1, q));
    // (the red between two rays is wide far out: cut into two or three)
    const cuts = yellow ? 1 : Math.max(1, Math.min(4, Math.round((q0 * (next(q0) - edge(i, q0))) / 0.42)));
    const swing = q0 + 0.8 * Math.sin(i * 1.3) + 0.6 * Math.sin(i * 0.37 + 1);
    for (let c = 0; c < cuts; c++) {
      const at = (q: number, t: number): readonly [number, number] => { const [a, e] = [edge(i, q), next(q)]; const w = a + (e - a) * t; return [sun[0] + Math.cos(w) * q, sun[1] + Math.sin(w) * q]; };
      const wet = r() < (swing - o.reach) / 1.6;
      const colour = yellow ? (swing > o.reach + 2.6 && r() < 0.55 ? pick(['#ffd21e', '#8ce0f4', '#ff9a24'], r()) : swing > o.reach ? pick([...SUNNY, ...BLAZE], r()) : pick(SUNNY, r())) : wet ? pick(WATER, r()) : r() < 0.22 ? pick(BLAZE, r()) : pick(EMBER, r());
      cells.push([[at(q0, c / cuts), at(q1, c / cuts), at(q1, (c + 1) / cuts), at(q0, (c + 1) / cuts)], colour]);
    }
  }
  const lead = Math.max(1.1, px * 0.026);
  for (const [lo, shift] of [[sun[0] - wide / 2, 0], [sun[0] - wide / 2, wide], [sun[0] - wide / 2, -wide]] as const) {
    g.save();
    g.beginPath(); g.rect((lo + shift) * px, 0, wide * px, tall * px); g.clip();
    for (const [pts, c] of cells) piece(g, pts.map(([x, y]) => [(x + shift) * px, y * px] as const), c, lead);
    // round pieces in the water: an eye with rings
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + 0.4; const q = o.reach + 1.6 + ((i * 7) % 5) * 0.7; const [x, y] = [sun[0] + Math.cos(a) * q + shift, sun[1] + Math.sin(a) * q]; const e = 0.2 + (i % 3) * 0.1;
      for (const [t, c] of [[1.5, '#0d3494'], [1.1, '#5cc0ee'], [0.74, '#f4f0d8'], [0.42, i % 2 ? '#e83a14' : '#1a56cc']] as const) { g.fillStyle = c; g.beginPath(); g.arc(x * px, y * px, e * t * px, 0, 7); g.fill(); g.strokeStyle = '#160c0a'; g.lineWidth = lead; g.stroke(); }
    }
    // the sun itself: a red disc of small round pieces
    for (const [q, n, c] of [[0.5, 1, '#a00e08'], [0.4, 12, '#ff5a1a'], [0.24, 8, '#ffbe14'], [0, 1, '#d41c0c']] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; g.fillStyle = c; g.beginPath(); g.arc((sun[0] + shift + (n > 1 ? Math.cos(a) * q : 0)) * px, (sun[1] + (n > 1 ? Math.sin(a) * q : 0)) * px, (n > 1 ? 0.085 : q || 0.14) * px, 0, 7); g.fill(); g.strokeStyle = '#160c0a'; g.lineWidth = lead * 0.8; g.stroke(); }
    g.restore();
  }
  // the bars that carry it
  g.strokeStyle = '#0c0807'; g.lineWidth = px * 0.05;
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo((i / 6) * wide * px, 0); g.lineTo((i / 6 + 0.02) * wide * px, tall * px); g.stroke(); }
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, (i / 4) * tall * px); g.lineTo(wide * px, (i / 4) * tall * px); g.stroke(); }
}

const kept = new Map<string, THREE.Material>();
const once = (id: string, make: () => THREE.Material): THREE.Material => { let m = kept.get(id); if (!m) kept.set(id, (m = make())); return m; };

// ---------------------------------------------------------------- the canopy over the bar and the tables

/** The rings of the canopy: trees of plaster at A round the bar and at B round the tables, its rim at O; the glass is between A and B. */
const [A, B, RIM, UNDER] = [7.2, 15.6, 18.3, 7.12] as const;
const [IN, OUT] = [6.5, 16.3] as const;
const GLASS_W = (Math.PI / 2) * 11.4;
const glass = (): THREE.Material => once('glass', () => mapGlow(canvasTex(1536, 840, (g, w) => sunGlass(g, GLASS_W, OUT - IN, w / GLASS_W, [GLASS_W * 0.195, OUT - 13.2], { rays: 23, reach: 3.7, far: 14.5, seed: 77 }), true)));
/** The sky over the bar itself: noon, though it is never noon in here. */
const noon = (): THREE.Material => once('noon', () => mapGlow(canvasTex(512, 512, (g, S) => {
  const s = g.createRadialGradient(S * 0.5, S * 0.5, 10, S / 2, S / 2, S * 0.52); s.addColorStop(0, '#2a5ab8'); s.addColorStop(0.7, '#5a90d8'); s.addColorStop(1, '#f2e2b0'); g.fillStyle = s; g.fillRect(0, 0, S, S);
  const r = chances(3);
  for (let i = 0; i < 9; i++) { const [x, y, q] = [S * (0.2 + r() * 0.6), S * (0.2 + r() * 0.6), 30 + r() * 46]; for (let j = 0; j < 16; j++) { const e = q * (0.24 + r() * 0.4); g.fillStyle = j < 6 ? 'rgba(190,196,214,0.22)' : 'rgba(255,246,218,0.24)'; g.beginPath(); g.ellipse(x + (r() - 0.5) * q * 2.4, y + (r() - 0.5) * q * 0.9 - (j < 6 ? -6 : 6), e * 1.5, e * 0.8, r(), 0, 7); g.fill(); } }
}, false)));

const turn = (a: number): number => { const t = a % (Math.PI * 2); return t > Math.PI ? t - Math.PI * 2 : t < -Math.PI ? t + Math.PI * 2 : t; };
const E = Math.PI / 8;
/** How high the glass hangs at angle a, r metres from the bar's middle. */
function hang(a: number, r: number): number {
  const c = 0.17 * Math.cos(8 * a);
  if (r < A) return 5.15 + c * (r / A) ** 4 + 1.72 * (1 - (r / A) ** 2.2);
  const t = Math.min(1, (r - A) / (B - A));
  return 5.15 + c * (1 - t) - c * t + 1.4 * Math.sin(Math.PI * t) ** 0.75;
}
const soft = (p: number, q: number, k = 0.75): number => { const h = Math.max(k - Math.abs(p - q), 0) / k; return Math.min(p, q) - h * h * k * 0.25; };
/** How far inside an opening of the plaster one is (below nought: in the plaster). The branches run from each tree at A to two at B, all with the same swing; a short one hooks in from outside. */
function open(a: number, r: number): number {
  const t = (r - A) / (B - A);
  let g = soft(r - A - 0.62 - 0.12 * Math.sin(16 * a), B - 0.6 - r);
  const k = Math.round((a - E) / (E * 2));
  const w = 0.3 + 0.8 * Math.abs(2 * t - 1) ** 3;
  for (const n of [k - 1, k, k + 1]) {
    const from = E + n * E * 2;
    for (const s of [-1, 1]) g = soft(g, Math.abs(turn(a - from - s * E * (t + 0.11 * Math.sin(2 * Math.PI * t)) - 0.075 * Math.sin(Math.PI * t))) * r * 0.88 - w);
    const hook = Math.abs(turn(a - from - 0.1 - 0.16 * Math.sin((1 - t) * 3.4))) * r;
    g = soft(g, (t > 0.52 ? hook : Math.hypot(hook, (0.52 - t) * (B - A))) - 0.27);
  }
  return g;
}
/** The edge of the sky over the bar, in scallops. */
const scallop = (a: number): number => 3.34 + 0.3 * Math.abs(Math.sin(8 * a));
/** The plaster's underside: round where it is, over the glass where the glass shows. */
function plaster(a: number, r: number): number {
  const y = hang(a, r);
  if (r < A) { const d = r - scallop(a); return d < 0 ? 7.05 : y - 0.3 * Math.sqrt(1 - (1 - Math.min(1, d / 0.5)) ** 2); }
  const g = open(a, r);
  if (r > B) { const s = Math.min(1, (r - B) / (RIM - B)); return y - 0.4 + (UNDER + 0.12 - y + 0.4) * s * s * (3 - 2 * s); }
  return g > 0 ? y + Math.min(0.5, 0.02 + g * 1.3) : y - 0.4 * Math.sqrt(1 - (1 - Math.min(1, -g / 0.46)) ** 2);
}

/** A sheet over rings of the canopy, seen from below. `uv` puts it on its picture. */
function sheet(n: number, rows: readonly number[], y: (a: number, r: number) => number, uv: (a: number, r: number) => readonly [number, number]): THREE.BufferGeometry {
  const [pos, st, ix]: number[][] = [[], [], []];
  for (let i = 0; i <= n; i++) for (const r of rows) { const a = (i / n) * Math.PI * 2; pos.push(Math.cos(a) * r, y(i === n ? 0 : a, r), Math.sin(a) * r); st.push(...uv(a, r)); }
  const m = rows.length;
  for (let i = 0; i < n; i++) for (let j = 1; j < m; j++) { const p = i * m + j; ix.push(p - 1, p, p + m - 1, p + m - 1, p, p + m); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(st, 2)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}
const span = (p: number, q: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => p + ((q - p) * i) / n);

/** Where the trees of plaster stand. */
export const TREES: readonly { x: number; z: number; a: number; inner: boolean }[] = [A, B].flatMap((r, i) => Array.from({ length: 8 }, (_, k) => { const a = (k * 2 + (i ? 0 : 1)) * E; return { x: GAUDI.x + Math.cos(a) * r, z: GAUDI.z + Math.sin(a) * r, a, inner: !i }; }));

const CREAM = 0xe9dccb;
/** The canopy, its trees, the lamps in its branches. */
export function canopy(k: Kit): void {
  const { x, z } = GAUDI;
  k.add(sheet(232, [...span(5.75, A, 5), ...span(A + 0.36, B, 25), ...span(B + 0.34, RIM, 8)], plaster, (a, r) => [a, r]), vcMat(0.85), CREAM, x, 0, z);
  k.add(sheet(232, [2.9, 3.2, 3.36, 3.5, 3.64, 3.8, 4.1, 4.6, 5.2, 5.78], plaster, (a, r) => [(a * 4) / 1.571, r / 1.6]), mosaic(), 0xffffff, x, 0, z);
  k.add(new THREE.TorusGeometry(5.78, 0.09, 6, 64).rotateX(Math.PI / 2), vcMat(0.7), 0xd8c4a4, x, plaster(0.2, 5.78) - 0.02, z);
  k.add(sheet(112, span(IN + 0.3, OUT - 0.4, 16), hang, (a, r) => [a / (Math.PI / 2), (r - IN) / (OUT - IN)]), glass(), 0xffffff, x, 0, z);
  k.add(new THREE.CircleGeometry(4, 40).rotateX(Math.PI / 2), noon(), 0xffffff, x, 6.7, z);
  // small lamps in the branches, a button of plaster beside each
  for (let n = 0; n < 8; n++) for (const s of [-1, 1]) for (const t of [0.2, 0.36, 0.52, 0.68, 0.84]) {
    const a = E + n * E * 2 + s * E * (t + 0.11 * Math.sin(2 * Math.PI * t)) + 0.075 * Math.sin(Math.PI * t);
    const r = A + (B - A) * t;
    const y = plaster(a, r);
    k.can(x + Math.cos(a) * r, y - 0.015, z + Math.sin(a) * r, 0.055, 0xfff0cc);
    k.add(new THREE.SphereGeometry(0.1, 8, 4).scale(1, 0.4, 1), vcMat(0.8), 0xd9c8b0, x + Math.cos(a + 0.035) * (r + 0.35), plaster(a + 0.035, r + 0.35) - 0.005, z + Math.sin(a + 0.035) * (r + 0.35));
  }
  for (const [i, t] of TREES.entries()) tree(k, t.x, t.z, i * 1.7, t.inner);
}
/** A tree of plaster: a foot in broken tiles, a waist with three soft folds, a crown that spreads into the canopy. */
function tree(k: Kit, x: number, z: number, seed: number, inner: boolean): void {
  const rows: readonly (readonly [number, number])[] = [[0, 0.74], [0.16, 0.76], [0.5, 0.63], [1.1, 0.5], [1.9, 0.44], [2.8, 0.46], [3.5, 0.6], [4.1, 0.86], [4.5, 1.2], [4.78, 1.66], [4.96, 2.2]];
  const n = 20;
  const ring = (lo: number, hi: number, fat: number): THREE.BufferGeometry => {
    const [pos, st, ix]: number[][] = [[], [], []];
    const mine = rows.slice(lo, hi + 1);
    for (let i = 0; i <= n; i++) for (const [y, r] of mine) { const a = ((i % n) / n) * Math.PI * 2; const q = r * (inner ? 0.86 : 1) * (1 + 0.1 * Math.cos(3 * a + seed + y * 0.55)) + fat; pos.push(Math.cos(a) * q, y, Math.sin(a) * q); st.push((i / n) * 3, y / 1.4); }
    const m = mine.length;
    for (let i = 0; i < n; i++) for (let j = 1; j < m; j++) { const p = i * m + j; ix.push(p - 1, p, p + m - 1, p + m - 1, p, p + m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(st, 2)); g.setIndex(ix); g.computeVertexNormals();
    return g;
  };
  k.add(ring(2, 10, 0), vcMat(0.85), CREAM, x, 0, z);
  k.add(ring(0, 3, 0.02), mosaic(), 0xffffff, x, 0, z);
}

/** A lamp of blown glass on a crooked iron stem: amber with dark sparks, three drops of clear glass under it. */
export function blownLamp(k: Kit, x: number, y: number, z: number, cy: number, seed: number): void {
  const g = new THREE.LatheGeometry(([[0.04, 0], [0.13, 0.08], [0.2, 0.26], [0.22, 0.5], [0.18, 0.72], [0.15, 0.86], [0.19, 0.94]] as const).map(([r, h]) => new THREE.Vector2(r, h)), 9);
  const col: number[] = []; const c = new THREE.Color();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const h = p.getY(i); c.set(((i * 37 + seed * 11) % 7) < 1 ? 0x5a1206 : h < 0.2 ? 0xd8380e : h < 0.55 ? 0xffa030 : 0xff6a1c); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  k.painted(g, glowMat(), x, y, z);
  k.cyl(vcMat(0.4, 0.6), 0x241c18, x, y + 0.98, z, 0.21, 0.23, 0.1, 9);
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + seed; k.add(new THREE.ConeGeometry(0.035, 0.24, 4, 1, true).rotateX(Math.PI), glowMat(), 0xe89a50, x + Math.cos(a) * 0.07, y - 0.09, z + Math.sin(a) * 0.07); }
  let [px, pz] = [x, z];
  const n = 4;
  for (let i = 1; i <= n; i++) {
    const [qx, qz] = i === n ? [x, z] : [x + Math.sin(i * 2.2 + seed) * 0.13, z + Math.cos(i * 1.7 + seed) * 0.13];
    const [y0, y1] = [y + 1 + ((cy - y - 1) * (i - 1)) / n, y + 1 + ((cy - y - 1) * i) / n];
    const l = Math.hypot(qx - px, qz - pz, y1 - y0);
    k.add(new THREE.CylinderGeometry(0.016, 0.016, l, 4, 1, true), vcMat(0.4, 0.6), 0x241c18, (px + qx) / 2, (y0 + y1) / 2, (pz + qz) / 2, 0, Math.atan2(qz - pz, y1 - y0), -Math.atan2(qx - px, y1 - y0));
    [px, pz] = [qx, qz];
  }
}

// ---------------------------------------------------------------- the small town under its evening sky

/** The sky from the roofs (below) to straight overhead (above): the last light of the sun, clouds lit from under, then slate. */
export function dusk(g: G, w: number, h: number, seed = 4): void {
  const s = g.createLinearGradient(0, h, 0, 0); for (const [t, c] of [[0, '#ffd894'], [0.1, '#f6b070'], [0.24, '#c98a78'], [0.42, '#7c7c92'], [0.7, '#4a5a78'], [1, '#35466a']] as const) s.addColorStop(t, c); g.fillStyle = s; g.fillRect(0, 0, w, h);
  const r = chances(seed * 7 + 3);
  for (let i = 0; i < 46; i++) {
    const [x, y, q] = [r() * w, h * (0.94 - r() * 0.84), w * (0.04 + r() * 0.09)];
    const low = y / h;
    for (let j = 0; j < 7; j++) { const [dx, dy, e] = [(r() - 0.5) * q * 2.2, (r() - 0.5) * q * 0.3, q * (0.3 + r() * 0.5)]; for (const m of [-w, 0, w]) { g.fillStyle = `rgba(70,76,100,${0.12 + low * 0.05})`; g.beginPath(); g.ellipse(x + dx + m, y + dy, e, e * 0.2, 0, 0, 7); g.fill(); g.fillStyle = low > 0.5 ? 'rgba(255,196,130,0.2)' : 'rgba(214,190,184,0.12)'; g.beginPath(); g.ellipse(x + dx + m, y + dy + e * 0.12, e * 0.9, e * 0.1, 0, 0, 7); g.fill(); } }
  }
}
const eve = (): THREE.Material => once('eve', () => mapGlow(canvasTex(1024, 512, (g, w, h) => dusk(g, w, h), true)));
/** That sky over the whole street: up from behind the roofs, over, and down on the other side. */
export function townSky(k: Kit): void {
  const { x0, x1, z0, z1, h } = PLAZA;
  const [cx, cz, hw, hd] = [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 - 0.5, (z1 - z0) / 2 - 0.5];
  const [n, m] = [72, 12];
  const [pos, st, ix]: number[][] = [[], [], []];
  const sq = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.34;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const a = (i / n) * Math.PI * 2; const t = j / m;
    const [q, y] = t < 0.5 ? [1 - 0.16 * (1 - Math.cos(t * Math.PI)), 5 + (h - 5.35) * Math.sin(t * Math.PI)] : [0.84 * (1 - (t - 0.5) * 2), h - 0.35];
    pos.push(cx + sq(Math.cos(a)) * hw * q, y, cz + sq(Math.sin(a)) * hd * q); st.push((i / n) * 3, t < 0.5 ? t * 1.1 : 0.55 + (t - 0.5) * 0.86);
  }
  for (let i = 0; i < n; i++) for (let j = 1; j <= m; j++) { const p = i * (m + 1) + j; ix.push(p - 1, p + m, p, p + m, p + m + 1, p); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(st, 2)); g.setIndex(ix); g.computeVertexNormals();
  k.add(g, eve(), 0xffffff);
}
/** A piece of the same sky in a frame of the ceiling. */
export const skyBit = (k: Kit, x: number, y: number, z: number, w: number, d: number, u: number): void => {
  const g = new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u + uv.getX(i) * (w / 30), 0.12 + uv.getY(i) * 0.6);
  k.add(g, eve(), 0xe8e8e8, x, y, z);
};

/** A round bow of `half` across on the wall, `deep` before it: `n` stones. In the kit's present frame, its foot at (u, y). */
export function bow(k: Kit, u: number, y: number, half: number, wide: number, deep: number, v: number, c: number, n = 9): void {
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI; k.box(vcMat(0.7), i % 2 ? c : c - 0x080808, u - Math.cos(a) * (half + wide / 2), y + Math.sin(a) * (half + wide / 2), v, wide, ((half + wide) * Math.PI) / n + 0.01, deep, 0, 0, Math.PI / 2 - a + Math.PI / 2); }
}

/** A window of the small town: lit panes behind bars, shutters, a box of flowers. */
export function shutters(k: Kit, u: number, y: number, v: number, w: number, h: number, paint: number, lit: boolean, flowers: boolean): void {
  k.box(vcMat(0.8), 0xe9dcc2, u, y + h / 2, v + 0.03, w + 0.22, h + 0.22, 0.08);
  k.box(lit ? glowMat() : vcMat(0.3, 0.2), lit ? 0xf6b85c : 0x33485a, u, y + h / 2, v + 0.08, w, h, 0.03);
  for (const q of [0.33, 0.66]) k.box(vcMat(0.7), 0xe9dcc2, u, y + h * q, v + 0.1, w, 0.035, 0.03);
  k.box(vcMat(0.7), 0xe9dcc2, u, y + h / 2, v + 0.1, 0.04, h, 0.03);
  for (const s of [-1, 1]) { k.box(vcMat(0.75), paint, u + s * (w * 0.75 + 0.13), y + h / 2, v + 0.08, w * 0.5, h + 0.04, 0.06); for (let i = 0; i < 6; i++) k.quad(vcMat(0.75), paint + (i % 2 ? 0x101010 : 0x060606), u + s * (w * 0.75 + 0.13), y + ((i + 0.5) * h) / 6, v + 0.135, w * 0.42, h / 7, 0, undefined, -0.4); }
  if (!flowers) return;
  k.box(vcMat(0.8), 0x9a5a3c, u, y - 0.2, v + 0.2, w + 0.3, 0.2, 0.26);
  for (let i = 0; i < 6; i++) k.box(vcMat(0.85), [0xd83a5a, 0x4c7a34, 0xf0a030, 0x5f9142, 0xe86a9a][i % 5], u - w / 2 + (i * w) / 5, y - 0.05 + (i % 2) * 0.06, v + 0.2 + ((i % 3) - 1) * 0.06, 0.2, 0.15, 0.15, i);
}
/** An olive in a pot of painted tiles: four round heads of leaves on a trunk that forks. */
export function olive(k: Kit, x: number, z: number, h: number, pot: number): void {
  k.cyl(vcMat(0.6), pot, x, 0.42, z, 0.5, 0.36, 0.84, 10); k.cyl(vcMat(0.5), 0xe9dcc2, x, 0.72, z, 0.51, 0.48, 0.12, 10); k.cyl(vcMat(0.95), 0x3a2a1c, x, 0.845, z, 0.42, 0.42, 0.02, 8);
  k.cyl(vcMat(0.9), 0x7a6850, x, 0.84 + h * 0.22, z, 0.07, 0.11, h * 0.46, 7);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.6 + x; const [p, q, r] = [Math.cos(a) * 0.4 * (i ? 1 : 0), Math.sin(a) * 0.4 * (i ? 1 : 0), i ? 0.46 : 0.62];
    const y = 0.84 + h * (i ? 0.56 + i * 0.1 : 0.72);
    k.cyl(vcMat(0.9), 0x7a6850, x + p / 2, 0.84 + h * 0.5, z + q / 2, 0.035, 0.05, h * 0.32, 5, 0, q * 0.7, -p * 0.7);
    const g = new THREE.IcosahedronGeometry(r, 1); const at = g.attributes.position;
    for (let j = 0; j < at.count; j++) { const d = 0.86 + (((Math.round(at.getX(j) * 90) * 7 + Math.round(at.getY(j) * 90) * 13 + Math.round(at.getZ(j) * 90) * 5) % 10) + 10) % 10 * 0.026; at.setXYZ(j, at.getX(j) * d, at.getY(j) * d * 0.86, at.getZ(j) * d); }
    g.computeVertexNormals(); k.add(g, vcMat(0.9), [0x6f8a5a, 0x7d9a66, 0x5f7a4c, 0x86a070][i], x + p, y, z + q);
  }
}
/** A roof of round clay tiles that leans out of the wall. */
export function eaves(k: Kit, u: number, y: number, v: number, w: number, out = 0.75): void {
  k.box(vcMat(0.85), 0x8a4630, u, y + 0.17, v + out / 2, w, 0.07, Math.hypot(out, 0.42), 0, 0.51);
  const n = Math.round(w / 0.3);
  for (let i = 0; i < n; i++) k.add(new THREE.CylinderGeometry(0.1, 0.1, Math.hypot(out, 0.42) + 0.06, 6, 1, true, -Math.PI / 2, Math.PI), vcMat(0.8), [0xb8623e, 0xa85636, 0xc4704a][i % 3], u - w / 2 + ((i + 0.5) * w) / n, y + 0.22, v + out / 2, 0, Math.PI / 2 + 0.51);
  for (let i = 0; i < w / 0.8; i++) k.box(vcMat(0.8), 0x5a3a26, u - w / 2 + 0.3 + i * 0.8, y - 0.08, v + out * 0.4, 0.12, 0.14, out * 0.8);
}
/** The hall's outline as the rooms know it. */
export const ROOM = CASINO;
