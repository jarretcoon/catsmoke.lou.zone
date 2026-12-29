import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { Kit, glowMat, vcMat } from './interiorKit';
import { booth, idlers, patioTable, roomShell, screens, tv } from './loungeKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import type { Px } from './themedKit';
import { lids, vestibule, wayBoard, windows } from './valleyRooms';
import { pokerCatalog, sportsbookCatalog } from './walkinFixtures';
import { cable, ceilRect, floorRect, gateOf, pottedPalm, type SignSheet } from './walkinKit';
import { CASINO, DOOR, HALL, TABLE, TO_CASINO, TO_TABLE } from '../realMap/orleansFacts.ts';
import './orleansCatalogs';

/*
 * The Orleans: from the doors past the desk under its parade of papier-mache onto a carpet of purple scrolls. The middle of the floor is a street two floors high: on both
 * sides, over the tables, houses with iron galleries and long shutters, lamps of red and green behind them, and between them giant carnival heads with strings of beads
 * under a roof of beams and blue. Beyond the houses it is low, under pressed tin: the Alligator Bar in green glass with its two alligators, the Crawfish Bar in a shack of
 * corrugated iron, the Mardi Gras Bar under red mirrors. At the east end Big Al's oysters.
 */
const NAME = 'The Orleans';
const CREAM = 0xeadcb8;
const GOLD = 0xc79a42;
const WOOD = 0x5c2f1c;
const DARK = 0x24140f;
const IRON = 0x1f4636;
const LAMP = 0xffdc9a;
const [PURPLE, GREEN] = [0x5a2a8a, 0x1f7a4a];
const RED = 0xb02a26;

const MID = TO_CASINO.x;
/** Half the width of the street in the middle, and the ceiling beside it. */
const SIDE = 8;
const LOW = 4.3;
const TOP = CASINO.h - 0.35;

// ---- paint

/** Scrolls and flowers of gold on purple and rose, a thread of teal. */
const scrolls = (): THREE.MeshStandardMaterial =>
  carpet('orleans-floor', '#7a2c66', (g, S) => {
    for (let i = 0; i < 70; i++) { g.fillStyle = ['#6a2458', '#8a3672', '#92407a', '#5e2050'][i % 4]; for (const dx of [0, S, -S]) { g.beginPath(); g.ellipse(((i * 173) % S) + dx, (i * 97) % S, 30 + (i % 5) * 9, 12 + (i % 3) * 6, i, 0, 7); g.fill(); } }
    const swirl = (x: number, y: number, r: number, turn: number, c: string, l: number): void => {
      g.strokeStyle = c;
      g.lineWidth = l;
      g.lineCap = 'round';
      g.beginPath();
      for (let t = 0; t <= 22; t++) { const q = t / 22; const a = turn + q * 5.6; const d = r * (1 - q * 0.86); g[t ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); }
      g.stroke();
    };
    for (const [x, y, r, t] of [[0.2, 0.22, 0.2, 0.3], [0.7, 0.16, 0.15, 2.4], [0.46, 0.55, 0.22, 4.2], [0.9, 0.56, 0.17, 1.2], [0.14, 0.72, 0.16, 5.4], [0.72, 0.84, 0.2, 3.1]] as const) for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      swirl(x * S + dx, y * S + dy, r * S, t, '#4a1a40', 21);
      swirl(x * S + dx, y * S + dy, r * S, t, '#c8913c', 14);
      swirl(x * S + dx, y * S + dy, r * S, t, '#eac878', 4);
      swirl(x * S + dx, y * S + dy, r * S * 0.62, t + 2.6, '#4f8a90', 5);
      for (let i = 0; i < 6; i++) { const a = t + i * 1.05; g.fillStyle = i % 2 ? '#e0a848' : '#b87a30'; g.beginPath(); g.ellipse(x * S + dx + Math.cos(a) * r * S * 1.1, y * S + dy + Math.sin(a) * r * S * 1.1, 17, 7, a + 0.6, 0, 7); g.fill(); }
    }
  });

/** Wine red with a runner of gold waves. */
const waves = (): THREE.MeshStandardMaterial =>
  carpet('orleans-waves', '#5a1622', (g, S) => {
    g.strokeStyle = '#c8963e';
    for (let i = 0; i < 9; i++) { g.lineWidth = i % 2 ? 3 : 5; g.beginPath(); for (let y = 0; y <= S; y += 6) g[y ? 'lineTo' : 'moveTo'](S * (0.2 + i * 0.075) + Math.sin((y / S) * Math.PI * 4 + i * 0.35) * S * 0.05, y); g.stroke(); }
    g.fillStyle = '#d8ac52';
    for (const x of [0.035, 0.955]) g.fillRect(x * S, 0, 6, S);
    g.fillStyle = '#1c0c10';
    for (const x of [0.06, 0.925]) g.fillRect(x * S, 0, 10, S);
  });

const terracotta = (): THREE.MeshStandardMaterial =>
  carpet('orleans-stone', '#cf8a5c', (g, S) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const q = S / 4;
      g.fillStyle = ['#d9966a', '#c98050', '#e0a67c', '#bf7446'][(i * 3 + j) % 4];
      g.fillRect(i * q + 1.5, j * q + 1.5, q - 3, q - 3);
      g.strokeStyle = 'rgba(255,226,190,0.4)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(i * q + 6, j * q + q * 0.3);
      g.bezierCurveTo(i * q + q * 0.4, j * q + q * 0.1, i * q + q * 0.6, j * q + q * 0.8, i * q + q - 6, j * q + q * 0.6);
      g.stroke();
    }
  }, 0.45);

/** A ceiling of pressed tin: rosettes in squares. */
const tin = (): THREE.MeshStandardMaterial =>
  carpet('orleans-tin', '#b7a888', (g, S) => {
    const q = S / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const [x, y] = [(i + 0.5) * q, (j + 0.5) * q];
      for (const [o, c] of [[-1.6, '#e6dabc'], [1.6, '#7d7056'], [0, '#b7a888']] as const) {
        g.strokeStyle = c;
        g.lineWidth = 3;
        g.strokeRect(i * q + 7 + o, j * q + 7 + o, q - 14, q - 14);
        g.beginPath();
        g.arc(x + o, y + o, q * 0.3, 0, 7);
        g.stroke();
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.beginPath(); g.ellipse(x + o + Math.cos(a) * q * 0.16, y + o + Math.sin(a) * q * 0.16, q * 0.09, q * 0.04, a, 0, 7); g.stroke(); }
      }
    }
  });

const checker = (): THREE.MeshStandardMaterial =>
  carpet('orleans-checker', '#efe8d8', (g, S) => {
    const q = S / 8;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#23211f' : '#efe8d8'; g.fillRect(i * q, j * q, q, q); }
  }, 0.55);

/** A bay of a house, seven metres of it: its wall under a lamp of `wash`, two pairs of long windows with a fan over each. */
const facade = (wall: string, wash: string, frame: string, brick: boolean) => (g: CanvasRenderingContext2D, w: number, h: number): void => {
  g.fillStyle = wall;
  g.fillRect(0, 0, w, h);
  if (brick) { g.fillStyle = 'rgba(60,20,14,0.5)'; for (let y = 0; y < h; y += 7) { g.fillRect(0, y, w, 1.2); for (let x = (y / 7) % 2 ? 7 : 0; x < w; x += 14) g.fillRect(x, y, 1.2, 7); } }
  for (const m of [0.25, 0.75]) {
    const s = g.createRadialGradient(m * w, h * 0.96, 4, m * w, h * 0.8, w * 0.27);
    s.addColorStop(0, wash);
    s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
  }
  const top = g.createLinearGradient(0, 0, 0, h * 0.35);
  top.addColorStop(0, 'rgba(30,16,10,0.55)');
  top.addColorStop(1, 'rgba(30,16,10,0)');
  g.fillStyle = top;
  g.fillRect(0, 0, w, h * 0.35);
  for (const m of [0.25, 0.75]) {
    const [x, y0, ww] = [m * w, h * 0.3, w * 0.15];
    g.fillStyle = frame;
    g.fillRect(x - ww / 2 - 4, y0, ww + 8, h - y0);
    g.beginPath();
    g.arc(x, y0, ww / 2 + 4, Math.PI, 0);
    g.fill();
    g.fillStyle = '#ffdf96';
    g.beginPath();
    g.arc(x, y0 - 1, ww / 2, Math.PI, 0);
    g.fill();
    const lit = g.createLinearGradient(0, y0, 0, h);
    lit.addColorStop(0, '#ffe7ae');
    lit.addColorStop(1, '#e0a04a');
    g.fillStyle = lit;
    g.fillRect(x - ww / 2, y0 + 3, ww, h - y0 - 3);
    g.fillStyle = frame;
    g.fillRect(x - 2, y0, 4, h - y0);
    for (let i = 1; i < 5; i++) g.fillRect(x - ww / 2, y0 + (i * (h - y0)) / 5, ww, 2.5);
    for (let i = 1; i < 4; i++) { g.save(); g.translate(x, y0); g.rotate((i * Math.PI) / 4); g.fillRect(-ww / 2 - 2, -1, ww / 2, 2.4); g.restore(); }
  }
};

/** The lily of New Orleans, 72 px high at `k` 1: one upright leaf, two that curl away from it, a band across, three tips under it. */
const lily = (g: CanvasRenderingContext2D, x: number, y: number, k: number, color: string): void => {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.fillStyle = g.strokeStyle = color;
  g.lineWidth = 8;
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, -36); g.quadraticCurveTo(16, -10, 4, 9); g.lineTo(-4, 9); g.quadraticCurveTo(-16, -10, 0, -36); g.fill();
  for (const q of [-1, 1]) {
    g.beginPath(); g.moveTo(q * 7, 7); g.bezierCurveTo(q * 11, -22, q * 34, -22, q * 30, -2); g.stroke();
    g.beginPath(); g.moveTo(q * 6, 16); g.lineTo(q * 15, 26); g.stroke();
  }
  g.fillRect(-17, 7, 34, 7);
  g.beginPath(); g.moveTo(-5, 14); g.lineTo(0, 35); g.lineTo(5, 14); g.fill();
  g.restore();
};
/** What is on the long banners: the word in a border of beads, a mask with feathers, a lily. */
const banner = (what: number) => (g: CanvasRenderingContext2D, w: number, h: number): void => {
  g.fillStyle = ['#2c1c6a', '#c89a3a', '#4a1a6a'][what];
  g.fillRect(0, 0, w, h);
  for (let y = 6; y < h; y += 13) for (const x of [9, w - 9]) { g.fillStyle = ['#f2c84a', '#3ac07a', '#c06af0'][(y / 13) % 3 | 0]; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (what === 0) {
    g.fillStyle = '#ffd8ec';
    g.font = "bold 30px Georgia, serif";
    [...'MARDI GRAS'].forEach((c, i) => g.fillText(c, w / 2 + (i % 2 ? 3 : -3), 24 + i * ((h - 40) / 9.6)));
    return;
  }
  const [x, y] = [w / 2, h * 0.42];
  if (what === 1) {
    for (let i = 0; i < 9; i++) { const a = Math.PI * (1.1 + i * 0.1); g.fillStyle = ['#3a62c8', '#2a9a6a', '#7a3ab0'][i % 3]; g.beginPath(); g.ellipse(x + Math.cos(a) * 34, y + Math.sin(a) * 46, 40, 9, a, 0, 7); g.fill(); }
    g.fillStyle = '#17121c';
    g.beginPath();
    g.ellipse(x - 19, y, 24, 16, 0.25, 0, 7);
    g.ellipse(x + 19, y, 24, 16, -0.25, 0, 7);
    g.fill();
    g.fillStyle = '#c89a3a';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 19, y, 9, 5, -s * 0.25, 0, 7); g.fill(); }
    g.strokeStyle = '#2c1c3a';
    g.lineWidth = 5;
    for (const s of [0, 1, 2]) { g.beginPath(); g.moveTo(x - 20 + s * 18, y + 26); g.bezierCurveTo(x - 50 + s * 34, y + 70, x + 36 - s * 30, y + 96, x - 8 + s * 14, h - 24); g.stroke(); }
    return;
  }
  lily(g, x, y - 8, 1.35, '#f0c850');
  lily(g, x, y + 92, 0.8, '#f0c850');
};

/** The parade behind the desk: floats, a green dragon, people with their arms up, houses over their heads. */
function parade(g: CanvasRenderingContext2D, w: number, h: number): void {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, '#bfe0cc');
  s.addColorStop(1, '#f2e6b8');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 11; i++) {
    const x = (i * w) / 11;
    g.fillStyle = ['#e8d8b0', '#d8b8a0', '#c8d8c0', '#e0c8d0'][i % 4];
    g.fillRect(x, h * (0.1 + (i % 3) * 0.05), w / 11 - 2, h);
    g.fillStyle = '#7a9a8c';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) g.fillRect(x + 7 + c * 18, h * (0.2 + r * 0.22), 9, h * 0.13);
    g.fillStyle = '#3a5a4a';
    g.fillRect(x, h * 0.37, w / 11 - 2, 3);
  }
  for (const [x, c] of [[0.18, '#7a3aa8'], [0.5, '#2a9a5a'], [0.82, '#e0a030']] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x * w, h * 0.74, w * 0.11, h * 0.15, 0, 0, 7);
    g.fill();
    g.fillStyle = '#ffe9a8';
    for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(x * w - w * 0.1 + i * w * 0.018, h * 0.74 + Math.sin(i) * 3, 2.4, 0, 7); g.fill(); }
  }
  g.strokeStyle = '#1f8a4a';
  g.lineWidth = 13;
  g.beginPath();
  g.moveTo(w * 0.43, h * 0.62);
  g.bezierCurveTo(w * 0.46, h * 0.1, w * 0.52, h * 0.7, w * 0.56, h * 0.26);
  g.stroke();
  g.fillStyle = '#1f8a4a';
  g.beginPath();
  g.ellipse(w * 0.575, h * 0.24, 20, 10, 0.2, 0, 7);
  g.fill();
  g.fillStyle = '#d8402a';
  g.beginPath();
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const r = i % 2 ? 13 : 30; g.lineTo(w * 0.82 + Math.cos(a) * r, h * 0.4 + Math.sin(a) * r); }
  g.fill();
  g.fillStyle = '#ffd84a';
  g.beginPath();
  g.arc(w * 0.82, h * 0.4, 11, 0, 7);
  g.fill();
  for (let i = 0; i < 74; i++) {
    const [x, y] = [((i * 61) % 100) * 0.01 * w, h * (0.86 + ((i * 7) % 5) * 0.025)];
    g.fillStyle = ['#d83a4a', '#3a6ad8', '#e8b02a', '#7a3ab0', '#2a9a6a', '#f0f0e8'][i % 6];
    g.fillRect(x - 4, y, 9, h);
    g.lineWidth = 2.4;
    g.strokeStyle = g.fillStyle;
    g.beginPath(); g.moveTo(x - 3, y + 3); g.lineTo(x - 8, y - 9); g.moveTo(x + 4, y + 3); g.lineTo(x + 8, y - 9); g.stroke();
    g.fillStyle = ['#e8b890', '#8a5a3a', '#c89068'][i % 3];
    g.beginPath(); g.arc(x, y - 4, 4.6, 0, 7); g.fill();
  }
}

// ---- things

/** A line of bulbs from one place to another. */
function bulbs(k: Kit, a: readonly [number, number, number], c: readonly [number, number, number], step: number, color = 0xffe6b0, r = 0.045): void {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const n = Math.max(1, Math.round(l / step));
  for (let i = 0; i <= n; i++) { const q = i / n; k.box(glowMat(), color, a[0] + (c[0] - a[0]) * q, a[1] + (c[1] - a[1]) * q, a[2] + (c[2] - a[2]) * q, r * 1.6, r * 1.6, r * 1.6, 0.6, 0.6); }
}

/** Iron lace along local x: rails, uprights, a ring between every two. */
function lace(k: Kit, u0: number, u1: number, y: number, n: number, h: number, c = IRON): void {
  const m = vcMat(0.45, 0.4);
  const w = u1 - u0;
  for (const [q, t] of [[h, 0.07], [h - 0.17, 0.03], [0.06, 0.05]] as const) k.box(m, c, (u0 + u1) / 2, y + q, n, w, t, 0.05);
  const c2 = Math.round(w / 0.34);
  for (let i = 0; i <= c2; i++) {
    const u = u0 + (i * w) / c2;
    k.box(m, c, u, y + h / 2, n, 0.028, h, 0.028);
    if (i === c2) continue;
    // a lozenge with a bar through it, between two uprights
    for (const s of [-1, 1]) k.box(m, c, u + w / c2 / 2, y + h * 0.45, n, 0.022, h * 0.5, 0.022, 0, 0, s * 0.42);
  }
}

type House = { px: Px; shutter: number; floor: number; iron: number; gallery: boolean };

/** The upper floor of a house along the street, `w` wide, in its own frame (looks to +z): the painted bay, shutters that stand out, a gallery on brackets or a jalousie box. */
function house(k: Kit, sheet: SignSheet, u0: number, w: number, look: House, jalousie: boolean): void {
  const y0 = LOW + 0.5;
  const h = TOP - y0;
  const m = u0 + w / 2;
  sheet.quad(k, look.px, m, y0 + h / 2, 0.02, w, h, 0, 0xe2d6c6);
  k.box(vcMat(0.6), CREAM, m, TOP - 0.16, 0.14, w, 0.32, 0.28);
  k.box(vcMat(0.6), GOLD, m, TOP - 0.36, 0.1, w, 0.06, 0.2);
  if (jalousie) {
    // a box of white louvres that stands out on the ends of beams, a window at each end of it, ferns in baskets
    const [a, y] = [w - 1.4, y0 + 0.5];
    k.box(vcMat(0.7), 0xece2cc, m, y + 1.7, 0.55, a, 3.4, 1.1);
    for (let i = 0; i < 7; i++) k.box(vcMat(0.7), 0xc09a68, m - a / 2 + 0.3 + (i * (a - 0.6)) / 6, y - 0.12, 0.62, 0.18, 0.24, 1.5);
    k.box(vcMat(0.7), 0xd8c8a8, m, y + 3.46, 0.62, a + 0.3, 0.14, 1.4);
    for (let i = 0; i < 4; i++) {
      const u = m - a / 2 + (i + 0.5) * (a / 4);
      const lit = i === 1 || i === 2;
      k.box(lit ? glowMat() : vcMat(0.7), lit ? 0xe8b05c : 0xcfc2a4, u, y + 1.9, 1.105, a / 4 - 0.3, 2.3, 0.02);
      for (let r = 0; r < (lit ? 4 : 15); r++) k.box(vcMat(0.7), lit ? 0xf4ecda : 0xf6eedc, u, y + 0.86 + r * (lit ? 0.7 : 0.152), 1.14, a / 4 - 0.3, lit ? 0.06 : 0.09, 0.06);
      for (const s of [-1, 1]) k.box(vcMat(0.7), 0xf4ecda, u + s * (a / 8 - 0.12), y + 1.9, 1.15, 0.08, 2.4, 0.08);
      if (lit) k.box(vcMat(0.7), 0xf4ecda, u, y + 1.9, 1.15, 0.06, 2.3, 0.06);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 16; i++) k.box(vcMat(0.9), [0x3a7a3a, 0x4f9444, 0x2c6430][i % 3], m + s * (a / 2 - 1.2) + Math.cos(i * 2.4) * 0.3, y + 0.42 - ((i * 5) % 7) * 0.09, 1.3 + Math.sin(i * 2.4) * 0.16, 0.36, 0.05, 0.1, i, 0.4, 0.5);
    return;
  }
  // shutters, folded back on both sides of each window
  for (const q of [-w / 4, w / 4]) for (const s of [-1, 1]) {
    const u = m + q + s * w * 0.122;
    const [a, y] = [w * 0.075, y0 + h * 0.36];
    k.box(vcMat(0.7), look.shutter, u, y, 0.09, a, h * 0.68, 0.07);
    for (let r = 0; r < 12; r++) k.box(vcMat(0.7), look.shutter, u, y0 + 0.24 + r * (h * 0.052), 0.135, a - 0.1, 0.05, 0.05, 0, 0.5);
  }
  if (!look.gallery) return;
  const out = 1.25;
  k.box(vcMat(0.7), look.floor, m, y0 - 0.05, out / 2, w, 0.16, out);
  k.box(vcMat(0.45, 0.4), look.iron, m, y0 - 0.05, out + 0.02, w, 0.2, 0.05);
  lace(k, u0 + 0.05, u0 + w - 0.05, y0 + 0.05, out - 0.05, 1.02, look.iron);
  const n = 3;
  for (let i = 0; i <= n; i++) {
    const u = u0 + 0.06 + (i * (w - 0.12)) / n;
    k.cyl(vcMat(0.45, 0.4), look.iron, u, y0 + 1.9, out - 0.05, 0.035, 0.045, 3.7, 6);
    k.box(vcMat(0.45, 0.4), look.iron, u, y0 - 0.42, out / 2, 0.05, 0.05, out * 1.16, 0, 0.55);
    if (i === n) continue;
    // the valance of lace under the roof: arches from post to post
    const p = (w - 0.12) / n;
    for (let j = 0; j < 8; j++) { const [q0, q1] = [j / 8, (j + 1) / 8]; const f = (q: number): number => y0 + 3.2 + Math.sin(q * Math.PI) * 0.46; k.box(vcMat(0.45, 0.4), look.iron, u + ((q0 + q1) / 2) * p, (f(q0) + f(q1)) / 2, out - 0.05, p / 8 + 0.03, 0.04, 0.03, 0, 0, Math.atan2(f(q1) - f(q0), p / 8)); if (j % 2 === 0) k.box(vcMat(0.45, 0.4), look.iron, u + q0 * p, (f(q0) + y0 + 3.74) / 2, out - 0.05, 0.025, y0 + 3.74 - f(q0), 0.025); }
  }
  k.box(vcMat(0.6), 0x5a6a70, m, y0 + 3.86, out / 2 + 0.05, w, 0.08, out + 0.24, 0, 0.16);
}

/** Half a ball over a part of its round, for masks, hoods and cheeks. */
const shell = (r: number, p0: number, pl: number, t0: number, tl: number): THREE.BufferGeometry => new THREE.SphereGeometry(r, 18, 12, p0, pl, t0, tl);

/** A carnival head of papier-mache, bigger than a man, hung from the beams, a face on both sides: a king, a jester, a lady in a mask. Strings of beads run together under it. */
function head(k: Kit, x: number, y: number, z: number, ry: number, what: 'king' | 'jester' | 'lady', cy: number): void {
  const paint = vcMat(0.35);
  const gilt = vcMat(0.3, 0.7);
  const S = 1.12;
  cable(k, x, y + 2.2, z, cy);
  k.at(x, y, z, ry, () => {
    const ball = (m: THREE.Material, c: number, px: number, py: number, pz: number, rx: number, ryy: number, rz: number, turn = 0, seg = 12): void => k.add(new THREE.SphereGeometry(1, seg, Math.max(6, seg - 4)).scale(rx, ryy, rz).rotateZ(turn), m, c, px, py, pz);
    const skin = what === 'king' ? 0xd89a78 : what === 'jester' ? 0xf0dcc4 : 0xe8b48e;
    ball(paint, skin, 0, 0, 0, 0.92 * S, 1.2 * S, 0.86 * S, 0, 20);
    for (const side of [0, Math.PI]) k.at(0, 0, 0, side, () => {
      const f = 0.78 * S;
      ball(paint, skin, 0, -0.08, f + 0.12, 0.17, 0.34, 0.22);
      for (const s of [-1, 1]) {
        ball(paint, 0xf8f4ea, s * 0.36, 0.22, f - 0.03, 0.2, 0.13, 0.1);
        ball(paint, what === 'king' ? 0x3a5a8a : 0x2a7a4a, s * 0.36, 0.22, f + 0.05, 0.09, 0.1, 0.05);
        ball(paint, 0x141014, s * 0.36, 0.22, f + 0.09, 0.045, 0.055, 0.03);
        ball(paint, what === 'jester' ? 0xe05a4a : 0xe08a6a, s * 0.52, -0.22, f - 0.13, 0.22, 0.19, 0.14);
        ball(paint, what === 'king' ? 0xe8e0d0 : 0x2a1a14, s * 0.37, 0.46, f - 0.02, 0.26, 0.055, 0.08, s * 0.3);
      }
      // the mouth: open, laughing
      ball(paint, 0x6a1418, 0, -0.56, f - 0.08, 0.36, what === 'lady' ? 0.11 : 0.19, 0.12);
      ball(paint, 0xf8f4ea, 0, -0.49, f - 0.01, 0.28, 0.06, 0.09);
      ball(paint, 0xc82a30, 0, -0.71, f - 0.03, 0.3, 0.07, 0.12);
      if (what !== 'king') {
        // a mask over the eyes, two colours, its edge set with stones
        for (const s of [-1, 1]) {
          const c = what === 'jester' ? (s > 0 ? 0xf4f0e6 : 0x1f7a4a) : 0x6a2a9a;
          for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; ball(paint, c, s * 0.4 + Math.cos(a) * 0.29, 0.24 + Math.sin(a) * 0.23, f + 0.02 - Math.abs(Math.cos(a) * 0.29 + 0.4 * 1) * 0.12, 0.13, 0.11, 0.08, 0, 7); }
          for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; ball(glowMat(), i % 2 ? 0xffe08a : 0xd8f0ff, s * 0.42 + Math.cos(a) * 0.4, 0.26 + Math.sin(a) * 0.32, f - 0.02 - Math.max(0, Math.cos(a) * s) * 0.2, 0.035, 0.035, 0.035, 0, 6); }
          k.add(new THREE.ConeGeometry(0.16, 0.6, 6), paint, c, s * 0.9, 0.58, f - 0.34, 0, 0, -s * 0.9);
        }
      }
      if (what === 'king') {
        // a beard in curls, a moustache
        for (let i = 0; i < 17; i++) { const a = ((i - 8) / 8) * 1.15; ball(paint, i % 2 ? 0x8a8276 : 0xa89f90, Math.sin(a) * 0.82, -0.62 - Math.cos(a) * 0.5 - (i % 3) * 0.1, f * Math.cos(a) * 0.72 + 0.06, 0.2, 0.3, 0.2, a * 0.5, 8); }
        for (const s of [-1, 1]) ball(paint, 0xb8ae9c, s * 0.24, -0.36, f + 0.03, 0.28, 0.09, 0.1, -s * 0.35, 8);
      }
    });
    const turn = (n: number, fn: (a: number, i: number) => void): void => { for (let i = 0; i < n; i++) fn((i / n) * Math.PI * 2, i); };
    if (what === 'king') {
      k.add(new THREE.CylinderGeometry(1.02, 0.94, 0.42, 24, 1, true), gilt, 0xe0b03a, 0, 1.0, 0);
      k.add(new THREE.CylinderGeometry(0.98, 0.9, 0.42, 24, 1, true).scale(-1, 1, 1), gilt, 0x9a7420, 0, 1.0, 0);
      turn(10, (a, i) => { k.add(new THREE.ConeGeometry(0.2, 0.7, 4), gilt, 0xe8bc48, Math.cos(a) * 1.0, 1.5, Math.sin(a) * 1.0, -a, 0, -0.16); ball(glowMat(), [0xff5a5a, 0x6af0a0, 0x9ac0ff][i % 3], Math.cos(a) * 1.08, 1.9, Math.sin(a) * 1.08, 0.08, 0.08, 0.08, 0, 7); });
      turn(26, (a, i) => ball(glowMat(), i % 2 ? 0xc8fff0 : 0x7af0d8, Math.cos(a) * 1.04, 1.02, Math.sin(a) * 1.04, 0.05, 0.05, 0.05, 0, 6));
      k.add(shell(0.94, 0, Math.PI * 2, 0, Math.PI / 2), paint, PURPLE, 0, 1.05, 0);
      turn(12, (a) => { if (Math.abs(Math.sin(a)) < 0.6) ball(paint, 0x9a9184, Math.cos(a) * 0.9, 0.1, Math.sin(a) * 0.7, 0.2, 0.7, 0.24, 0, 8); });
    } else if (what === 'jester') {
      // a cap of two colours: four horns that curl over, a gilt ball on each tip
      for (let q = 0; q < 4; q++) k.add(shell(1.0 * S, (q * Math.PI) / 2, Math.PI / 2, 0, 1.12), paint, q % 2 ? PURPLE : GREEN, 0, 0.22, 0);
      for (let q = 0; q < 4; q++) {
        const a = (q * Math.PI) / 2 + Math.PI / 4;
        const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(Math.cos(a) * 0.35, 0.95, Math.sin(a) * 0.35), new THREE.Vector3(Math.cos(a) * 1.0, 2.3, Math.sin(a) * 1.0), new THREE.Vector3(Math.cos(a) * 1.75, 0.95, Math.sin(a) * 1.75));
        for (let i = 0; i < 9; i++) { const [p, t] = [c.getPoint((i + 0.5) / 9), c.getTangent((i + 0.5) / 9)]; const r = 0.4 * (1 - (i + 0.5) / 10.5); const g = new THREE.CylinderGeometry(r * 0.86, r, 0.38, 9); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), t)); k.add(g, paint, (q + (i >> 1)) % 2 ? PURPLE : GREEN, p.x, p.y, p.z); }
        ball(gilt, 0xe8bc48, Math.cos(a) * 1.78, 0.78, Math.sin(a) * 1.78, 0.2, 0.2, 0.2, 0, 10);
      }
      turn(22, (a, i) => ball(glowMat(), i % 2 ? 0xffe08a : 0xffffff, Math.cos(a) * 0.96, 0.62, Math.sin(a) * 0.92, 0.045, 0.045, 0.045, 0, 6));
    } else {
      // hair of copper, a fan of feathers
      turn(16, (a, i) => { if (Math.abs(Math.sin(a)) < 0.72) ball(paint, i % 2 ? 0x8a3a1c : 0xa84a22, Math.cos(a) * 0.92, -0.1 - (i % 3) * 0.16, Math.sin(a) * 0.72, 0.24, 0.8, 0.24, 0, 8); });
      k.add(shell(1.03 * S, 0, Math.PI * 2, 0, 1.05), paint, 0x9a4420, 0, 0.12, 0);
      for (let i = 0; i < 13; i++) { const a = ((i - 6) / 6) * 1.2; ball(paint, [0x2a9a6a, 0xe0b03a, 0x7a3ab0, 0xd83a7a][i % 4], Math.sin(a) * 1.35, 1.1 + Math.cos(a) * 0.95, (i % 2) * 0.12 - 0.06, 0.17, 0.78, 0.08, -a, 8); }
      turn(20, (a, i) => ball(glowMat(), i % 2 ? 0xffe08a : 0xff9ad0, Math.cos(a) * 0.98, 0.72, Math.sin(a) * 0.94, 0.045, 0.045, 0.045, 0, 6));
    }
    // the collar in points, and the beads that meet under it
    turn(12, (a, i) => { const g = new THREE.ConeGeometry(0.28, 0.9, 4).rotateX(Math.PI); k.add(g, paint, [PURPLE, GREEN, 0xd8a83a][i % 3], Math.cos(a) * 0.62, -1.42, Math.sin(a) * 0.62, -a, 0, 0.35); });
    turn(9, (a, i) => { for (let j = 0; j < 9; j++) { const q = j / 8; const r = 0.86 * (1 - q) ** 0.8 + 0.04; ball(j % 3 ? gilt : glowMat(), [0xe8bc48, 0x4ad08a, 0xb06af0][(i + j) % 3], Math.cos(a + q) * r, -1.55 - q * 1.35, Math.sin(a + q) * r, 0.062, 0.062, 0.062, 0, 6); } });
    ball(gilt, 0xe8bc48, 0, -3.02, 0, 0.15, 0.2, 0.15, 0, 10);
  });
}

/** An alligator, three metres of it, its mouth open: head to +x of its own frame. */
function gator(k: Kit, x: number, y: number, z: number, ry: number): void {
  const hide = vcMat(0.45);
  const [A, B, BELLY] = [0x2f5a34, 0x3f7040, 0xb9ae72];
  k.at(x, y, z, ry, () => {
    const ball = (c: number, px: number, py: number, pz: number, rx: number, r: number, rz: number, tz = 0): void => k.add(new THREE.SphereGeometry(1, 10, 7).scale(rx, r, rz).rotateZ(tz), hide, c, px, py, pz);
    ball(A, 0.1, 0.3, 0, 0.86, 0.29, 0.36);
    ball(BELLY, 0.12, 0.2, 0, 0.8, 0.22, 0.33);
    ball(A, 0.86, 0.36, 0, 0.42, 0.22, 0.25);
    for (let i = 0; i < 9; i++) { const q = i / 9; ball(i % 2 ? A : B, -0.7 - i * 0.17, 0.26 - q * 0.12, Math.sin(q * 3.4) * 0.34, 0.17, 0.23 * (1 - q * 0.8), 0.24 * (1 - q * 0.8)); }
    // two rows of plates down the back
    for (let i = 0; i < 20; i++) { const u = 0.95 - i * 0.15; const q = Math.max(0, (-0.6 - u) / 1.7); for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.055, 0.12, 4), hide, B, u, 0.56 - q * 0.32 - (u > 0.7 ? 0.05 : 0), Math.sin(q * 3.4) * 0.34 + s * 0.1 * (1 - q * 0.7)); }
    // jaws
    k.box(hide, B, 1.52, 0.5, 0, 0.86, 0.12, 0.3, 0, 0, 0.24);
    k.box(hide, B, 1.94, 0.66, 0, 0.16, 0.13, 0.26, 0, 0, 0.24);
    k.box(hide, BELLY, 1.48, 0.23, 0, 0.8, 0.1, 0.28, 0, 0, -0.06);
    k.box(vcMat(0.6), 0xc8605a, 1.46, 0.3, 0, 0.7, 0.04, 0.2, 0, 0, -0.04);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { k.add(new THREE.ConeGeometry(0.025, 0.09, 4).rotateX(Math.PI), vcMat(0.4), 0xf6f0de, 1.2 + i * 0.11, 0.38 + i * 0.027, s * 0.13); k.add(new THREE.ConeGeometry(0.025, 0.09, 4), vcMat(0.4), 0xf6f0de, 1.2 + i * 0.1, 0.32 - i * 0.006, s * 0.12); }
    for (const s of [-1, 1]) {
      ball(B, 1.08, 0.6, s * 0.13, 0.11, 0.1, 0.08);
      k.add(new THREE.SphereGeometry(0.045, 8, 6), glowMat(), 0xffd23a, 1.13, 0.63, s * 0.17);
      for (const u of [0.55, -0.4]) { ball(A, u, 0.2, s * 0.38, 0.16, 0.12, 0.2); k.box(hide, B, u + 0.12, 0.05, s * 0.52, 0.32, 0.08, 0.2); for (const t of [-0.07, 0, 0.07]) k.box(vcMat(0.5), 0x1a2418, u + 0.32, 0.04, s * 0.52 + t, 0.08, 0.04, 0.03); }
    }
  });
}

/** A crawfish as long as a door is wide, boiled red; its head to +z. */
function crawfish(k: Kit, x: number, y: number, z: number, ry: number, rx: number): void {
  const [A, B] = [0xc8361e, 0x9a2414];
  const m = vcMat(0.35);
  k.at(x, y, z, ry, () => k.at(0, 0, 0, 0, () => {
    const ball = (c: number, px: number, py: number, pz: number, a: number, b2: number, c2: number, t = 0): void => k.add(new THREE.SphereGeometry(1, 9, 6).scale(a, b2, c2).rotateY(t).rotateX(rx), m, c, px, py * Math.cos(rx) - pz * Math.sin(rx), pz * Math.cos(rx) + py * Math.sin(rx));
    ball(A, 0, 0.18, 0.2, 0.26, 0.2, 0.46);
    for (let i = 0; i < 6; i++) ball(i % 2 ? A : B, 0, 0.16 - i * 0.012, -0.3 - i * 0.17, 0.23 - i * 0.018, 0.15 - i * 0.01, 0.12);
    for (const t of [-0.6, -0.3, 0, 0.3, 0.6]) ball(B, Math.sin(t) * 0.26, 0.08, -1.36 - Math.cos(t) * 0.12, 0.08, 0.03, 0.2, t);
    for (const s of [-1, 1]) {
      ball(B, s * 0.34, 0.16, 0.62, 0.07, 0.07, 0.24, s * 0.7);
      ball(A, s * 0.56, 0.17, 0.98, 0.15, 0.1, 0.27, s * 0.15);
      ball(A, s * 0.5, 0.17, 1.3, 0.05, 0.05, 0.2, -s * 0.2);
      ball(B, s * 0.64, 0.17, 1.28, 0.05, 0.05, 0.19, s * 0.2);
      for (let i = 0; i < 4; i++) ball(B, s * 0.42, 0.07, 0.34 - i * 0.17, 0.24, 0.03, 0.03, s * (0.3 + i * 0.2));
      ball(0x141010, s * 0.11, 0.3, 0.62, 0.04, 0.04, 0.04);
    }
  }));
}

/** A square post of plaster at the edge of the street: a foot, two medallions, a head under the houses. */
function pier(f: Fitout, x: number, z: number, px: readonly Px[]): void {
  f.solid(x - 0.5, x + 0.5, z - 0.5, z + 0.5, LOW, (k, _p, sheet) => {
    k.box(vcMat(0.6), 0xe0cfa6, x, LOW / 2, z, 0.9, LOW, 0.9);
    for (const [y, w, t, c] of [[0.24, 1.1, 0.48, 0xcbb88c], [0.52, 1.02, 0.08, GOLD], [LOW - 0.72, 1.06, 0.12, CREAM], [LOW - 0.3, 1.24, 0.34, CREAM], [LOW - 0.08, 1.4, 0.16, CREAM]] as const) k.box(vcMat(0.6), c, x, y, z, w, t, w);
    for (let i = 0; i < 4; i++) k.at(x, 0, z, (i * Math.PI) / 2, () => { sheet.quad(k, px[i % 2], 0, 2.72, 0.462, 0.62, 0.62, 0, 0xd8ccb4); sheet.quad(k, px[(i + 1) % 2], 0, 1.96, 0.462, 0.62, 0.62, 0, 0xd8ccb4); });
  });
}

/** Swags of purple cloth with a gold edge along a counter's front, a green knot between them. */
function swags(k: Kit, w: number, y: number, n: number, z: number): void {
  const p = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < 7; j++) {
    const q = (j + 0.5) / 7;
    const d = Math.sin(q * Math.PI) * 0.26 + 0.12;
    const u = -w / 2 + (i + q) * p;
    k.box(vcMat(0.8), j % 2 ? PURPLE : 0x6c36a0, u, y - d / 2, z, p / 7 + 0.01, d, 0.05);
    k.box(vcMat(0.35, 0.7), GOLD, u, y - d - 0.02, z + 0.01, p / 7 + 0.02, 0.04, 0.05);
  }
  for (let i = 0; i <= n; i++) { k.add(new THREE.ConeGeometry(0.1, 0.42, 4).rotateX(Math.PI), vcMat(0.8), GREEN, -w / 2 + i * p, y - 0.2, z + 0.04); k.box(vcMat(0.35, 0.7), GOLD, -w / 2 + i * p, y, z + 0.03, 0.18, 0.08, 0.08); }
}

// ---------------------------------------------------------------- the hall

export function buildOrleansHall(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = HALL;
  const mz = (z0 + z1) / 2;
  roomShell(b, { name: 'The Orleans Casino Entrance', ...HALL, open: ['north'], openings: [{ side: 'south', at: DOOR.x, width: DOOR.half * 2, h: DOOR.h }], floor: terracotta(), tile: 3, wall: 0xd8bd88, base: WOOD, baseH: 1, trim: GOLD, ceiling: 0x8a7a5c, cans: 60, can: LAMP, lamp: 0xffdca8, power: 15 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  const mural = f.sheet.add(620, 150, parade);
  const word = f.sheet.text(300, 80, 'CASINO', '#ffe9a8', '#4a1f78', "'Rockwell Extra Bold', Rockwell, Georgia, serif");
  const bills = [['BRANCH OFFICE BLUES', 'THE CAT PLAYS NOTHING', '#20344e', '#8ad8c0'], ['ZYDECO NIGHT', 'BRING YOUR OWN SPOONS', '#5a1e30', '#ffd070'], ['EIGHTEEN SCREENS', 'ONE GOOD SEAT', '#1e4a34', '#f0e6c8']].map(([t, u, bg, fg], n) => f.sheet.add(170, 240, (g, w, hh) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, hh);
    g.strokeStyle = fg;
    g.lineWidth = 3;
    g.strokeRect(8, 8, w - 16, hh - 16);
    g.fillStyle = fg;
    if (n === 0) { g.beginPath(); g.ellipse(w * 0.62, hh * 0.62, 24, 18, 0.5, 0, 7); g.fill(); g.lineWidth = 11; g.strokeStyle = fg; g.beginPath(); g.moveTo(w * 0.32, hh * 0.34); g.lineTo(w * 0.36, hh * 0.62); g.quadraticCurveTo(w * 0.42, hh * 0.76, w * 0.56, hh * 0.66); g.stroke(); }
    else if (n === 1) for (let i = 0; i < 9; i++) { g.fillRect(w * 0.22 + i * 11, hh * (0.4 + Math.abs(i - 4) * 0.012), 8, hh * 0.3); }
    else { g.fillRect(w * 0.2, hh * 0.38, w * 0.6, hh * 0.24); g.fillStyle = bg; for (let i = 0; i < 6; i++) { g.fillRect(w * 0.23 + i * 16, hh * 0.395, 9, 8); g.fillRect(w * 0.23 + i * 16, hh * 0.575, 9, 8); } g.fillStyle = fg; }
    g.textAlign = 'center';
    g.font = "900 19px 'Arial Black', Arial";
    g.fillText(t, w / 2, hh * 0.2, w * 0.84);
    g.font = 'bold 12px Arial';
    g.fillText(u, w / 2, hh * 0.9, w * 0.84);
  }));
  const D = { x: x0 + 2.1, z: mz, w: 11 };
  f.desk(D.x, D.z, Math.PI / 2, D.w, { body: RED, top: 0x141014, line: LAMP, back: WOOD, shirt: 0xf4f4f0, vest: PURPLE }, { text: 'REGISTRATION', sub: 'KEYS  •  BEADS  •  WAKE-UP CALLS', fg: '#ffe9a8', bg: '#4a1f78', family: "'Rockwell Extra Bold', Rockwell, Georgia, serif" });
  f.shop(x1 - 0.5, mz + 0.6, -Math.PI / 2, 8, 3.7, WOOD, { text: 'CARNIVAL GOODS', fg: '#ffe9a8', bg: '#1f5a3c' }, 'orl-shop', 'Carnival Goods (The Orleans)', 'a feathered mask, a pound of beads, a rubber alligator');
  f.draw((k, _p, sheet) => {
    vestibule(b, k, DOOR, z1, { wall: 0xb06a58, frame: 0x274a38, mat: 0x5a1622 }, true);
    ceilRect(k, tin(), x0 + 0.4, x1 - 0.4, z0, z1 - 0.4, h - 0.03, 3.2, 0xcdbf9f);
    for (let x = x0 + 3; x < x1 - 2; x += 3.6) for (let z = z0 + 2; z < z1 - 1; z += 3.4) k.can(x, h - 0.06, z, 0.14, 0xfff0cc);
    // the runner of waves from the doors onto the floor, stone on both sides of it where the two rooms meet
    floorRect(k, vcMat(0.6), MID - TO_CASINO.half, MID + TO_CASINO.half, CASINO.z1 - 0.7, z0 + 0.2, 0.033, 4, 0xc98050);
    floorRect(k, waves(), MID - 3, MID + 3, CASINO.z1 - 0.7, z1, 0.036, 6);
    // the desk's front in swags, the parade over it between lines of bulbs, a roof of scallops on top
    k.at(D.x, 0, D.z, Math.PI / 2, () => {
      swags(k, D.w - 0.2, 1.1, 8, 0.44);
      sheet.quad(k, mural, 0, 4.42, -1.3, D.w, 1.86, 0, 0xe6ded0);
      k.box(vcMat(0.6), WOOD, 0, 4.42, -1.36, D.w + 0.3, 2.1, 0.08);
      for (const y of [3.42, 5.42]) { k.box(vcMat(0.35, 0.7), GOLD, 0, y, -1.24, D.w + 0.4, 0.1, 0.16); bulbs(k, [-D.w / 2, y, -1.12], [D.w / 2, y, -1.12], 0.3); }
      for (let i = 0; i < 11; i++) { const u = -D.w / 2 + i + 0.5; k.add(new THREE.CylinderGeometry(0.5, 0.5, 1.5, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), vcMat(0.8), i % 2 ? RED : PURPLE, u, 5.62, -0.65); }
      k.box(vcMat(0.35, 0.7), GOLD, 0, 5.66, -0.6, D.w + 0.2, 0.1, 1.7);
      bulbs(k, [-D.w / 2, 5.66, 0.28], [D.w / 2, 5.66, 0.28], 0.36);
    });
    // the way on: a beam with the word, bulbs round it
    k.box(vcMat(0.6), CREAM, MID, 4.9, z0 + 0.2, TO_CASINO.half * 2 + 0.6, 1.4, 0.34);
    k.at(MID, 4.9, z0 + 0.39, 0, () => { k.box(vcMat(0.6), 0x4a1f78, 0, 0, 0, 5.4, 1.2, 0.06); sheet.quad(k, word, 0, 0, 0.04, 4.2, 1.1); for (const y of [-0.62, 0.62]) bulbs(k, [-2.7, y, 0.06], [2.7, y, 0.06], 0.27); for (const u of [-2.7, 2.7]) bulbs(k, [u, -0.62, 0.06], [u, 0.62, 0.06], 0.27); });
    for (const [i, [x, z, rot]] of ([[x0 + 5, z1 - 0.42, Math.PI], [x0 + 7.4, z1 - 0.42, Math.PI], [x1 - 5.4, z1 - 0.42, Math.PI]] as const).entries()) k.at(x, 0, z, rot, () => { k.box(vcMat(0.4), DARK, 0, 2.3, 0, 1.9, 2.66, 0.1); sheet.quad(k, bills[i], 0, 2.3, 0.06, 1.72, 2.44); });
  });
  for (const [x, z] of [[x0 + 1.4, z1 - 1.6], [x1 - 1.4, z1 - 1.6]] as const) f.solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 1.2, (k) => pottedPalm(k, x, z, 3.2, 0x274a38));
  idlers(f, [[x0 + 5.6, mz + 1.4, -1.6, 0x3a6ad8], [x0 + 6.4, mz + 2.4, -2.2, 0xe8a02a], [x1 - 3.4, mz - 3.4, 1.4, 0xf2f2f2]]);
  f.finish('orleans-hall', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: DOOR.x, width: DOOR.half * 2 }, { side: 'north', at: TO_CASINO.x, width: TO_CASINO.half * 2 }]));
}

// ---------------------------------------------------------------- the floor

const PITS = [MID - 8.3, MID + 8.3];
const TABLES = PITS.flatMap((c, p) => [1360.2, 1366.6, 1373].flatMap((z, i) => [
  { game: i === 1 ? (p ? 'craps' : 'roulette') : 'blackjack', x: c - 3.2, z, rot: -Math.PI / 2 } as const,
  { game: i === 1 ? (p ? 'roulette' : 'craps') : 'blackjack', x: c + 3.2, z, rot: Math.PI / 2 } as const,
]));
const GATOR = { x: -2574, z: 1390.4, w: 12.4, d: 5.2 };
const GRAS = { x: -2626.6, z: 1352.4, w: 11.6, d: 5 };
const SHACK = { z: 1388.4, w: 9.4 };
const LOOK = { front: 0x1c4a3a, trim: 0x3a2a1c };

export function buildOrleansCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const f = new Fitout(b, NAME, [1024, 1280]);
  const px = screens(f, 4);
  const paints = [
    f.sheet.add(300, 236, facade('#e2cf9e', 'rgba(60,220,110,0.75)', '#f2ead4', false)),
    f.sheet.add(300, 236, facade('#d9a64e', 'rgba(255,60,40,0.8)', '#f2ead4', false)),
    f.sheet.add(300, 236, facade('#a5533c', 'rgba(255,190,90,0.7)', '#24493a', true)),
    f.sheet.add(300, 236, facade('#e6d6ae', 'rgba(255,200,110,0.55)', '#f6f0e0', false)),
  ];
  const HOUSES: House[] = [
    { px: paints[0], shutter: 0xf2ead4, floor: 0xb08a58, iron: IRON, gallery: true },
    { px: paints[1], shutter: 0x2f6a4c, floor: 0xa8342c, iron: 0x2a2624, gallery: true },
    { px: paints[2], shutter: 0x2f6a4c, floor: 0x8a5a3a, iron: IRON, gallery: true },
    { px: paints[3], shutter: 0xf2ead4, floor: 0xb08a58, iron: 0x2a2624, gallery: true },
  ];
  const banners = [0, 1, 2].map((i) => f.sheet.add(116, 330, banner(i)));
  const faces = [['#d9b36a', '#7a2a24'], ['#cfc6a8', '#2a5a44']].map(([c, e], i) => f.sheet.add(110, 110, (g, w, hh) => {
    g.fillStyle = '#e0cfa6';
    g.fillRect(0, 0, w, hh);
    g.fillStyle = e;
    g.beginPath(); g.arc(w / 2, hh / 2, 50, 0, 7); g.fill();
    g.fillStyle = c;
    g.beginPath(); g.arc(w / 2, hh / 2, 43, 0, 7); g.fill();
    g.fillStyle = e;
    if (i) { for (let q = 0; q < 8; q++) { const a = (q / 8) * Math.PI * 2; g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * 21, hh / 2 + Math.sin(a) * 21, 17, 6, a, 0, 7); g.fill(); } }
    else lily(g, w / 2, hh / 2, 1, e);
  }));
  const neon = (t: string, w: number, fg: string, edge: string, bg: string, font: string): Px => f.sheet.add(w, 92, (g, pw, ph) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, pw, ph);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `bold 62px ${font}`;
    g.lineJoin = 'round';
    for (const [l, c] of [[15, edge], [7, '#ffffff']] as const) { g.globalAlpha = l > 10 ? 0.55 : 0.25; g.strokeStyle = c; g.lineWidth = l; g.strokeText(t, pw / 2, ph * 0.54, pw * 0.9); }
    g.globalAlpha = 1;
    g.fillStyle = fg;
    g.fillText(t, pw / 2, ph * 0.54, pw * 0.9);
  });
  const SCRIPT = "'Brush Script MT', 'Segoe Script', cursive";
  const says = {
    gator: neon('ALLIGATOR BAR', 440, '#ffffff', '#c8ff5a', '#123a2c', "'Rockwell Extra Bold', Rockwell, Georgia, serif"),
    craw: neon('The Crawfish Bar', 420, '#ffb0a0', '#ff3020', '#2a100c', SCRIPT),
    gras: neon('Mardi Gras', 340, '#ffc4e6', '#ff3aa0', '#3a0a34', SCRIPT),
    name: neon('The Orleans', 380, '#fff2c0', '#ffc040', '#4a1f78', SCRIPT),
  };
  // ---- three bars
  const HINT = 'a hurricane, a sazerac, swamp water';
  f.bar(GATOR.x, GATOR.z, GATOR.w, GATOR.d, { top: 0x24140f, front: LOOK.front, trim: LOOK.trim, stool: 0x3f6a4a, glow: 0x6affa8, bartender: [0x17181c, 0x1f5a3c] }, 'orl-gator', 'Alligator Bar (The Orleans)', HINT, 31);
  b.shopSpots.push({ kind: 'bar', catalog: 'orl-gator', position: new THREE.Vector3(GATOR.x - GATOR.w / 2 + 1, 0, GATOR.z - GATOR.d / 2 - 1.3), end: new THREE.Vector3(GATOR.x + GATOR.w / 2 - 1, 0, GATOR.z - GATOR.d / 2 - 1.3), radius: 2, label: 'Alligator Bar (The Orleans)', hint: HINT });
  f.bar(GRAS.x, GRAS.z, GRAS.w, GRAS.d, { top: 0x141014, front: 0x5a1420, trim: 0x2a1014, stool: 0x2a3a7a, glow: 0xff6ab8, bartender: [0x17181c, 0x5a2a8a] }, 'orl-mardi', 'Mardi Gras Bar (The Orleans)', 'purple, green and gold, a gin fizz, king cake', 57);
  f.food(x0 + 1.06, SHACK.z, Math.PI / 2, SHACK.w, 3.5, 0x6a4a30, { text: 'BOILED TODAY', fg: '#ffe0b0', bg: '#6a1c10', sub: 'CRAWFISH  •  PO’BOYS  •  HUSH PUPPIES' }, 'orl-crawfish', 'The Crawfish Bar (The Orleans)', 'crawfish by the pound, a shrimp po’boy, sweet tea', 0xffb060, [0xc8361e, 0xe8c078], { shirt: 0xf4f4f0, vest: 0x8c1f1c });
  const DESK = { wood: WOOD, top: 0x24140f, trim: GOLD, glow: LAMP, shirt: 0xf4f4f0, vest: PURPLE };
  windows(f, x0 + 0.46, 1369.4, Math.PI / 2, 9.4, DESK, { text: 'RACE & SPORTS', sub: 'BETS AND TICKETS', fg: '#ffe9a8', bg: '#4a1f78' }, { catalog: sportsbookCatalog(NAME), label: `${NAME} Sportsbook`, hint: 'a betting slip, a parlay card, wings' }, 3.4);
  windows(f, x1 - 0.46, 1351.6, -Math.PI / 2, 9.4, { ...DESK, vest: 0x1f5a3c }, { text: 'POKER', sub: 'NO LIMIT  •  OMAHA  •  STUD', fg: '#a8ffc0', bg: '#0f3a26' }, { catalog: pokerCatalog(NAME), label: `${NAME} Poker Room`, hint: 'a seat at the table, a satellite, a clay chip' }, 3.4);

  buildCasinoFloor(b, {
    id: 'orleans',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'south', at: TO_CASINO.x, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'east', at: TO_TABLE.z, width: TO_TABLE.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', plain: true, ceilingY: h - 0.2, trim: GOLD, cove: LAMP, wainscot: WOOD, upperWall: 0xd8bd88, seat: RED, slotThemes: [4, 0, 3, 6, 1, 5],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.62,
      wallFixtures: [{ kind: 'cage', side: 'north', u: MID, w: 11 }, { kind: 'atm', side: 'north', u: MID + 9.6 }],
      paths: [[MID - 3, MID + 3, z0 + 0.6, z1 - 0.6], [MID - SIDE, MID + SIDE, z0 + 2, z0 + 6.6], [x0 + 2, x1 - 2, 1378.8, 1382.4], [MID + 15.4, MID + 18.6, z0 + 2, z1 - 2], [MID - 18.6, MID - 15.4, z0 + 2, z1 - 2], [MID + 15.4, x1 - 0.6, 1369.4, 1374.6], [x0 + 2.4, x1 - 2.4, 1396.6, 1400], [x0 + 2.4, MID - 15.4, 1361, 1364.4], [MID + 15.4, x1 - 2.4, 1347, 1350]],
      keepOut: [...PITS.map((c): [number, number, number, number] => [c - 6.8, c + 6.8, 1355.6, 1377.6]), [GATOR.x - 8.4, GATOR.x + 8, GATOR.z - 5, GATOR.z + 5], [GRAS.x - 7.8, GRAS.x + 7.8, GRAS.z - 5, GRAS.z + 5], [x0, x0 + 8.6, 1382.4, 1394.4], [x0, x0 + 4.6, 1363.8, 1375], [x1 - 4.6, x1, 1346, 1357.2]],
    },
    carpet: ['#7a2c66', '#c8913c', '#4f8a90'],
    carpetMap: { map: scrolls().map!.clone(), metres: 6 },
    wall: 0xd8bd88,
    ceiling: 0x6a5030,
    light: 0xffd49a,
    lamp: 34,
    slots: { accent: '#c88aff', topper: 0xb06af0, rows: [
      { x: MID - 5.9, z: 1391, count: 6, along: 'z', facing: Math.PI / 2 },
      { x: MID + 5.9, z: 1391, count: 6, along: 'z', facing: -Math.PI / 2 },
    ] },
    slotLabel: 'Orleans Slots',
    tables: TABLES.map((t) => ({ ...t, label: `Orleans ${t.game[0].toUpperCase()}${t.game.slice(1)}` })),
    felt: 0x2a7a8a,
    guard: { kick: [DOOR.x, DOOR.z + 6] },
    pickups: [{ x: GATOR.x - 7.4, y: 1.95, z: GATOR.z, amount: 5, label: 'Alligator Bar Pack' }],
    tourists: [
      { pts: [[MID, z1 - 2], [MID, 1380.6], [MID + 17, 1380.6], [MID + 17, 1397.6], [MID + 17, 1380.6], [MID, 1380.6]], prop: 'yard-drink' },
      { pts: [[MID - 17, 1398], [MID - 17, 1380.6], [MID, 1380.6], [MID, z0 + 4.4], [MID, 1380.6], [MID - 17, 1380.6]], prop: 'bag' },
    ],
  });

  // ---- the ceilings: pressed tin beside the street, beams and blue over it
  const [W0, W1] = [MID - SIDE, MID + SIDE];
  lids(b, x0, W0, z0, z1, LOW, []);
  lids(b, W1, x1, z0, z1, LOW, []);
  f.draw((k) => {
    for (const [a, c] of [[x0 + 0.4, W0], [W1, x1 - 0.4]] as const) {
      ceilRect(k, tin(), a, c, z0 + 0.4, z1 - 0.4, LOW, 3.2, 0xd8caaa);
      for (let x = a + 1.8; x < c - 0.8; x += 3.5) for (let z = z0 + 2; z < z1 - 1; z += 3.4) k.can(x, LOW - 0.02, z, 0.13, 0xffecc4);
    }
    k.box(vcMat(0.9), 0x2a4a78, MID, TOP + 0.02, (z0 + z1) / 2, SIDE * 2, 0.06, z1 - z0 - 0.8);
    for (const u of [-SIDE + 0.3, -2.7, 2.7, SIDE - 0.3]) k.box(vcMat(0.6), 0xd9b474, MID + u, TOP - 0.2, (z0 + z1) / 2, 0.42, 0.4, z1 - z0 - 0.8);
    for (let z = z0 + 1.6, i = 0; z < z1 - 0.8; z += 2.32, i++) {
      k.box(vcMat(0.6), 0xe2c288, MID, TOP - 0.34, z, SIDE * 2, 0.5, 0.44);
      k.box(vcMat(0.6), GOLD, MID, TOP - 0.61, z, SIDE * 2, 0.05, 0.54);
      for (const u of [-5.4, 0, 5.4]) for (const s of i % 2 ? [0] : [-1, 1]) k.can(MID + u + s * 1.1, TOP - 0.645, z, 0.1, 0xffeec8);
    }
  });
  // ---- the houses of the street, and at both its ends a gallery right across
  const length = z1 - z0 - 0.8;
  const bays = 8;
  const bay = length / bays;
  f.draw((k, _p, sheet) => {
    for (const s of [-1, 1]) k.at(MID + s * SIDE, 0, (z0 + z1) / 2, (-s * Math.PI) / 2, () => {
      k.box(vcMat(0.7), 0xdcc596, 0, (LOW + TOP) / 2, -0.16, length, TOP - LOW + 0.1, 0.3);
      k.box(vcMat(0.6), CREAM, 0, LOW + 0.24, 0.06, length, 0.42, 0.2);
      k.box(vcMat(0.35, 0.7), GOLD, 0, LOW + 0.02, 0.08, length, 0.06, 0.24);
      k.box(glowMat(), LAMP, 0, LOW - 0.02, -0.1, length, 0.03, 0.1);
    });
  });
  for (const s of [-1, 1]) for (let i = 0; i < bays; i++) f.draw((k, _p, sheet) => k.at(MID + s * SIDE, 0, (z0 + z1) / 2, (-s * Math.PI) / 2, () => {
    const what = (i + (s > 0 ? 0 : 3)) % 5;
    house(k, sheet, -length / 2 + i * bay, bay, HOUSES[what === 4 ? 3 : what], what === 4);
    // a pilaster between two houses
    k.box(vcMat(0.6), CREAM, -length / 2 + i * bay, (LOW + TOP) / 2 + 0.2, 0.16, 0.36, TOP - LOW - 0.4, 0.34);
  }));
  f.draw((k, _p, sheet) => {
    for (const [z, rot] of [[z0 + 0.72, 0], [z1 - 0.72, Math.PI]] as const) k.at(MID, 0, z, rot, () => {
      k.box(vcMat(0.7), 0xdcc596, 0, (LOW + TOP) / 2, 0.02, SIDE * 2, TOP - LOW, 0.2);
      for (const q of [-1, 1]) house(k, sheet, q < 0 ? -SIDE : 0, SIDE, { ...HOUSES[3], shutter: rot ? 0x2f6a4c : 0xf2ead4 }, false);
      k.box(vcMat(0.6), CREAM, 0, LOW - 0.05, 0.5, SIDE * 2, 0.5, 1);
      bulbs(k, [-SIDE + 0.3, LOW - 0.33, 0.98], [SIDE - 0.3, LOW - 0.33, 0.98], 0.4);
      // the word on the beam, screens left and right of it
      if (rot) { k.box(vcMat(0.6), 0x4a1f78, 0, LOW + 0.1, 1.42, 4.9, 1.2, 0.12); sheet.quad(k, says.name, 0, LOW + 0.1, 1.49, 4.6, 1.1); }
      else for (const u of [-6.4, 6.4]) tv(k, sheet, px[u > 0 ? 1 : 2], u, 3.4, 0.5, 2.1, 0);
    });
  });
  for (const s of [-1, 1]) for (const z of [1349.8, 1356.6, 1363.4, 1369.8, 1377.6, 1384.6, 1401]) pier(f, MID + s * (SIDE + 0.32), z, faces);
  // ---- what hangs in the street
  for (const [z, what, ry] of [[1395.4, 'jester', 0], [1384.4, 'king', 0.2], [1373.4, 'lady', -0.1], [1362.6, 'jester', 0.3], [1351.8, 'king', 0]] as const) f.draw((k) => head(k, MID, 7.5, z, ry, what, TOP - 0.5));
  f.draw((k, _p, sheet) => {
    for (const [i, z] of [1390, 1379, 1368, 1357].entries()) for (const s of [-1, 1]) k.at(MID + s * 3.9, 0, z, 0, () => {
      const what = banners[(i + (s > 0 ? 1 : 0)) % 3];
      for (const r of [0, Math.PI]) k.at(0, 0, 0, r, () => sheet.quad(k, what, 0, 7.4, 0.02, 1.24, 3.5, 0, 0xd8ccc0));
      for (const y of [5.62, 9.18]) k.box(vcMat(0.35, 0.7), GOLD, 0, y, 0, 1.4, 0.07, 0.07);
      for (const u of [-0.6, 0.6]) cable(k, u, 9.2, 0, TOP - 0.5, 0x4a4238);
    });
  });
  // ---- the Alligator Bar: a box of green glass over it with bulbs along its edges, the name to the street, the two of them on stumps before it
  f.draw((k, _p, sheet) => {
    const [w, d, y0, y1] = [GATOR.w + 0.6, GATOR.d + 0.6, 2.96, LOW];
    for (const [x, z, rot, l] of [[GATOR.x, GATOR.z + d / 2, 0, w], [GATOR.x, GATOR.z - d / 2, Math.PI, w], [GATOR.x - w / 2, GATOR.z, -Math.PI / 2, d], [GATOR.x + w / 2, GATOR.z, Math.PI / 2, d]] as const) k.at(x, 0, z, rot, () => {
      k.box(vcMat(0.4), 0x10291f, 0, (y0 + y1) / 2, -0.12, l, y1 - y0, 0.2);
      const n = Math.round(l / 0.42);
      for (let i = 0; i < n; i++) for (let r = 0; r < 3; r++) k.box(vcMat(0.16, 0.45), [0x1f6a4a, 0x2f8a60, 0x174f38, 0x3aa070, 0x256f50][(i * 7 + r * 3 + ((i * r) % 4)) % 5], -l / 2 + (i + 0.5) * (l / n), y0 + 0.12 + (r + 0.5) * ((y1 - y0 - 0.2) / 3), 0.01, l / n - 0.03, (y1 - y0 - 0.2) / 3 - 0.03, 0.05, 0, ((i * 5 + r) % 3) * 0.05 - 0.05);
      for (const y of [y0 + 0.02, y1 - 0.08]) { k.box(vcMat(0.35, 0.7), GOLD, 0, y, 0.05, l + 0.1, 0.08, 0.12); bulbs(k, [-l / 2, y, 0.13], [l / 2, y, 0.13], 0.24); }
      const s = Math.min(l - 0.6, 5.2);
      sheet.quad(k, says.gator, 0, (y0 + y1) / 2, 0.1, s, s * 0.2);
    });
    k.box(vcMat(0.8), 0x14201a, GATOR.x, y0 + 0.02, GATOR.z, w - 0.2, 0.05, d - 0.2);
    for (let i = 0; i < 6; i++) k.can(GATOR.x - w / 2 + 1.1 + i * ((w - 2.2) / 5), y0 - 0.02, GATOR.z + (i % 2 ? 1.6 : -1.6), 0.1, 0xb8ffd0);
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(vcMat(0.5), DARK, GATOR.x + s * (GATOR.w / 2 - 0.3), 2, GATOR.z + t * (GATOR.d / 2 - 0.3), 0.3, 2, 0.3);
    for (const s of [-1, 1]) tv(k, sheet, px[s > 0 ? 3 : 0], GATOR.x + s * 3, 2.5, GATOR.z + 0.7, 1.5, 0);
  });
  for (const s of [-1, 1]) f.solid(GATOR.x - 8.3, GATOR.x - 7.1, GATOR.z + s * 1.7 - 0.75, GATOR.z + s * 1.7 + 0.75, 1.7, (k) => {
    const [x, z] = [GATOR.x - 7.7, GATOR.z + s * 1.7];
    k.cyl(vcMat(0.9), 0x4a3220, x, 0.4, z, 0.62, 0.78, 0.8, 11);
    k.cyl(vcMat(0.9), 0x8a6a44, x, 0.81, z, 0.6, 0.6, 0.03, 11);
    for (let i = 0; i < 7; i++) { const a = i * 0.9; k.box(vcMat(0.9), 0x3a2618, x + Math.cos(a) * 0.72, 0.16, z + Math.sin(a) * 0.72, 0.44, 0.24, 0.2, -a, 0, -0.35); }
    k.at(x, 0.82, z, 0, () => k.at(0, 0, 0, (s * Math.PI) / 2 + Math.PI, () => gator(k, -0.15, 0, 0, 0)));
  });
  // ---- the Crawfish Bar: a shack roof of rusted iron on posts, three tables under it, the name in red neon, the thing itself on the slope
  const [sx, sw] = [x0 + 6.6, SHACK.w + 1.6];
  f.draw((k, _p, sheet) => {
    const [a, c, ya, yc] = [x0 + 1.9, sx + 0.7, 4.1, 3.05];
    const tilt = Math.atan2(ya - yc, c - a);
    const l = Math.hypot(ya - yc, c - a);
    k.box(vcMat(0.85), 0x4a3020, (a + c) / 2, (ya + yc) / 2 - 0.09, SHACK.z, l, 0.06, sw, 0, 0, -tilt);
    const n = Math.round(sw / 0.2);
    for (let i = 0; i < n; i++) k.box(vcMat(0.55, 0.35), [0x9a6a4a, 0x8a5236, 0xa88060, 0x7a4a34, 0x94765c][(i * 7 + (i >> 2)) % 5], (a + c) / 2, (ya + yc) / 2 - 0.02 + (i % 2) * 0.045, SHACK.z - sw / 2 + (i + 0.5) * (sw / n), l + 0.1, 0.05, sw / n, 0, 0, -tilt);
    for (let i = 0; i < 5; i++) k.box(vcMat(0.85), 0x5a3c26, (a + c) / 2, (ya + yc) / 2 - 0.2, SHACK.z - sw / 2 + 0.4 + i * ((sw - 0.8) / 4), l - 0.1, 0.16, 0.12, 0, 0, -tilt);
    k.at(c - 0.12, 0, SHACK.z, Math.PI / 2, () => {
      k.box(vcMat(0.85), 0x5a3c26, 0, 2.82, 0, sw, 0.26, 0.14);
      k.box(vcMat(0.5), 0x2a100c, 0, 3.5, 0.02, 5, 1, 0.1);
      sheet.quad(k, says.craw, 0, 3.5, 0.08, 4.8, 0.94);
      for (const u of [-2.4, 2.4]) k.box(vcMat(0.85), 0x5a3c26, u, 3.2, -0.12, 0.1, 1.1, 0.1);
      // lanterns under the beam, a net with floats
      for (const u of [-4.2, -1.4, 1.4, 4.2]) { k.box(vcMat(0.4, 0.6), 0x2a2624, u, 2.58, 0.1, 0.03, 0.24, 0.03); k.box(glowMat(), 0xffc060, u, 2.34, 0.1, 0.15, 0.24, 0.15); for (const y of [2.2, 2.48]) k.box(vcMat(0.4, 0.6), 0x2a2624, u, y, 0.1, 0.2, 0.04, 0.2); }
      for (let i = 0; i < 26; i++) { const u = -sw / 2 + 0.3 + i * ((sw - 0.6) / 25); const y = 2.7 - Math.abs(Math.sin((i / 25) * Math.PI * 3)) * 0.34; for (const r of [-0.6, 0.6]) k.box(vcMat(0.9), 0xb8a87a, u, y, 0.09, 0.02, 0.5, 0.02, 0, 0, r); if (i % 5 === 2) k.add(new THREE.SphereGeometry(0.075, 8, 6), vcMat(0.5), i % 2 ? 0xd8402a : 0xf0e8d8, u, y - 0.2, 0.12); }
    });
    crawfish(k, x0 + 4.4, 3.72, SHACK.z - 3.6, Math.PI / 2, 0.2);
    crawfish(k, x0 + 4.6, 3.68, SHACK.z + 3.7, Math.PI / 2 + 0.4, 0.2);
  });
  for (const z of [SHACK.z - sw / 2 + 0.3, SHACK.z + sw / 2 - 0.3]) f.solid(sx + 0.42, sx + 0.66, z - 0.12, z + 0.12, 3, (k) => k.box(vcMat(0.85), 0x5a3c26, sx + 0.54, 1.5, z, 0.2, 3, 0.2));
  for (const [i, z] of [SHACK.z - 3.4, SHACK.z, SHACK.z + 3.4].entries()) patioTable(f, x0 + 4.7, z, 0xb08a58, [0x3f7a5a, 0xb8402c, 0x3a6a9a][i], 0x3a2a1c, (i * 2) % 3);
  // ---- the Mardi Gras Bar: red mirrors that lean out over it, bulbs in the joints, a crown of purple points, the name in pink
  f.draw((k, _p, sheet) => {
    const [w, d] = [GRAS.w + 0.2, GRAS.d + 0.2];
    for (const [x, z, rot, l] of [[GRAS.x, GRAS.z + d / 2, 0, w], [GRAS.x, GRAS.z - d / 2, Math.PI, w], [GRAS.x - w / 2, GRAS.z, -Math.PI / 2, d], [GRAS.x + w / 2, GRAS.z, Math.PI / 2, d]] as const) k.at(x, 0, z, rot, () => {
      const n = Math.round(l / 0.9);
      const p = l / n;
      for (let i = 0; i < n; i++) {
        const u = -l / 2 + (i + 0.5) * p;
        const drop = 0.24 * ((i % 2) + (Math.abs(i - (n - 1) / 2) < 1 ? 1 : 0));
        k.box(vcMat(0.08, 0.55), [0xa01c24, 0xc42a30, 0x7e141c][i % 3], u, 3.6 - drop / 2, 0.22, p - 0.07, 1.3 + drop, 0.06, 0, 0.3);
        for (let r = 0; r < 4; r++) k.box(vcMat(0.1, 0.6), 0xe04a48, u, 3.2 + r * 0.28, 0.3 + r * 0.075, p - 0.4, 0.05, 0.03, 0, 0.3);
        bulbs(k, [u - p / 2, 2.98 - drop, 0.06], [u - p / 2, 4.18, 0.46], 0.19, 0xffe2b0, 0.036);
        k.add(new THREE.ConeGeometry(p * 0.42, 0.5, 4).rotateX(Math.PI), vcMat(0.3), i % 2 ? PURPLE : 0x7a3ab0, u, 2.86 - drop, 0.02);
      }
      k.box(vcMat(0.35, 0.7), GOLD, 0, LOW - 0.06, 0.4, l + 0.9, 0.1, 0.14);
    });
    for (const [x, rot] of [[GRAS.x + w / 2, Math.PI / 2], [GRAS.x, 0]] as const) k.at(x, 0, rot ? GRAS.z : GRAS.z + d / 2, rot, () => { k.box(vcMat(0.5), 0x3a0a34, 0, 3.62, 0.56, 3.8, 1, 0.1); sheet.quad(k, says.gras, 0, 3.62, 0.62, 3.6, 0.92); bulbs(k, [-1.9, 3.12, 0.64], [1.9, 3.12, 0.64], 0.22, 0xff8ad0); bulbs(k, [-1.9, 4.12, 0.64], [1.9, 4.12, 0.64], 0.22, 0xff8ad0); });
    // (the panels lean out: a leaf of red in each corner, from the foot to the points where the two rows end)
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const [cx, cz] = [GRAS.x + (s * w) / 2, GRAS.z + (t * d) / 2];
      const g = new THREE.BufferGeometry();
      const [p, q, r] = [[cx, 2.9, cz], [cx, 4.24, cz + t * 0.42], [cx + s * 0.42, 4.24, cz]];
      g.setAttribute('position', new THREE.Float32BufferAttribute([p, q, r, p, r, q].flat(), 3));
      g.computeVertexNormals();
      k.add(g, vcMat(0.08, 0.55), 0x8e1820);
    }
    k.box(vcMat(0.8), 0x2a0c10, GRAS.x, 3.1, GRAS.z, w - 0.4, 0.05, d - 0.4);
    for (let i = 0; i < 5; i++) k.can(GRAS.x - w / 2 + 1.2 + i * ((w - 2.4) / 4), 3.06, GRAS.z + (i % 2 ? 1.5 : -1.5), 0.1, 0xff9ac8);
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(vcMat(0.3, 0.6), GOLD, GRAS.x + s * (GRAS.w / 2 - 0.3), 2.1, GRAS.z + t * (GRAS.d / 2 - 0.3), 0.14, 2, 0.14);
  });
  // ---- the edge of the room: a dado of dark wood, plaster, posters in frames; screens over the betting windows
  f.draw((k, _p, sheet) => {
    for (const [x, z, w, rot] of [[(x0 + MID - TO_CASINO.half) / 2, z1 - 0.62, MID - TO_CASINO.half - x0, Math.PI], [(x1 + MID + TO_CASINO.half) / 2, z1 - 0.62, x1 - MID - TO_CASINO.half, Math.PI], [(x0 + W0) / 2, z0 + 0.62, W0 - x0, 0], [(x1 + W1) / 2, z0 + 0.62, x1 - W1, 0], [x1 - 0.62, (z0 + TO_TABLE.z - TO_TABLE.half) / 2, TO_TABLE.z - TO_TABLE.half - z0, -Math.PI / 2], [x1 - 0.62, (z1 + TO_TABLE.z + TO_TABLE.half) / 2, z1 - TO_TABLE.z - TO_TABLE.half, -Math.PI / 2], [x0 + 0.62, (z0 + z1) / 2, z1 - z0, Math.PI / 2]] as const) k.at(x, 0, z, rot, () => {
      k.box(vcMat(0.6), WOOD, 0, 0.5, 0.03, w, 1, 0.06);
      k.box(vcMat(0.35, 0.7), GOLD, 0, 1.03, 0.05, w, 0.05, 0.1);
      k.box(vcMat(0.6), CREAM, 0, LOW - 0.2, 0.1, w, 0.4, 0.2);
      const n = Math.floor(w / 4.6);
      for (let i = 0; i < n; i++) { const u = -w / 2 + (i + 0.5) * (w / n); k.box(vcMat(0.6), CREAM, u, 2.4, 0.04, 1.5, 2.1, 0.06); k.box(vcMat(0.7), [0x6a2a5a, 0x1f5a44, 0xb8842e][i % 3], u, 2.4, 0.075, 1.3, 1.9, 0.03); sheet.quad(k, faces[i % 2], u, 2.6, 0.095, 0.9, 0.9); }
    });
    for (let i = 0; i < 4; i++) tv(k, sheet, px[i], x0 + 1.5, 3.86, 1366.2 + i * 2.1, 1.4, Math.PI / 2);
  });
  wayBoard(f, MID, 3.86, 1382.6, 0, 4.4, ['←  CRAWFISH    ALLIGATOR  →', 'OYSTERS  →'], TOP - 0.5, { wood: WOOD, fg: '#ffe9a8', bg: '#4a1f78' });
  idlers(f, [[MID - 4.4, 1381, 0.4, 0xe8a02a], [MID - 3.6, 1381.6, -2.2, 0x8a3ad8], [MID + 16.4, 1384, 1.2, 0x2a5ad8]]);
  f.finish('orleans', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_CASINO.x, width: TO_CASINO.half * 2 }, { side: 'east', at: TO_TABLE.z, width: TO_TABLE.half * 2 }]));
}

// ---------------------------------------------------------------- the oysters

export function buildOrleansOyster(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = TABLE;
  const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  roomShell(b, { name: 'Big Al’s Oyster Bar (The Orleans)', ...TABLE, open: ['west'], floor: checker(), tile: 4.8, wall: 0x8e4a38, base: 0x1f4636, baseH: 1.1, trim: 0xe6dcc0, ceiling: 0x4a3626, cans: 60, can: LAMP, lamp: 0xffdcae, power: 16 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  const name = f.sheet.text(512, 100, 'BIG AL’S OYSTER BAR', '#fff2cc', '#1f4636', "'Rockwell Extra Bold', Rockwell, Georgia, serif", 'SHUCKED WHILE YOU STARE');
  const bricks = f.sheet.add(400, 200, (g, w, hh) => {
    g.fillStyle = '#5e3026';
    g.fillRect(0, 0, w, hh);
    for (let r = 0; r < 20; r++) for (let i = -1; i < 16; i++) { g.fillStyle = ['#9a5240', '#8a4634', '#a8604a', '#7e3e30', '#b0705a'][Math.abs(i * 7 + r * 5 + ((i * r) % 3)) % 5]; g.fillRect(i * 26 + (r % 2 ? 13 : 0) + 1, r * 10 + 1, 24, 8); }
  });
  const slate = [['TODAY', 'BLUE POINT', 'GULF', 'KUMAMOTO', 'THE BIG ONE'], ['STEAM KETTLE', 'PAN ROAST', 'BOUILLABAISSE', 'GUMBO', 'SEE AL']].map((list) => f.sheet.add(230, 190, (g, w, hh) => {
    g.fillStyle = '#1c2622';
    g.fillRect(0, 0, w, hh);
    g.strokeStyle = '#7a5430';
    g.lineWidth = 12;
    g.strokeRect(0, 0, w, hh);
    g.fillStyle = '#f0ecdc';
    g.textAlign = 'center';
    list.forEach((t, i) => { g.font = `${i ? 'normal 20px' : 'bold 26px'} 'Comic Sans MS', 'Segoe Print', cursive`; g.fillText(t, w / 2, 40 + i * 33, w - 40); });
  }));
  f.food(x1 - 1.06, mz, -Math.PI / 2, 11, 3.7, 0x1f4636, { text: 'OYSTERS  •  PAN ROASTS', fg: '#fff2cc', bg: '#1f4636', family: "'Rockwell Extra Bold', Rockwell, Georgia, serif", sub: 'GUMBO  •  BEIGNETS' }, 'orl-oyster', 'Big Al’s Oyster Bar (The Orleans)', 'a dozen on ice, a pan roast, a bowl of gumbo', 0xffd9a0, [0xd8d2c4, 0xc4502c], { shirt: 0xf4f4f0, vest: 0x1f4636 });
  // the ice: a long tub on legs full of it, oysters in rows, lemons, a flag of paper in every heap
  const ICE = { x: mx + 3.4, z0: mz - 3.4, z1: mz + 3.4 };
  f.solid(ICE.x - 0.75, ICE.x + 0.75, ICE.z0, ICE.z1, 1.1, (k) => {
    const l = ICE.z1 - ICE.z0;
    k.box(vcMat(0.4), 0x1f4636, ICE.x, 0.46, mz, 1.36, 0.92, l - 0.1);
    k.box(vcMat(0.25, 0.7), 0xb8bcc0, ICE.x, 0.95, mz, 1.5, 0.14, l);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.box(vcMat(0.4), 0xe6dcc0, ICE.x + s * 0.69, 0.48, ICE.z0 + 0.4 + i * ((l - 0.8) / 8), 0.02, 0.7, 0.5);
    for (let i = 0; i < 90; i++) k.add(new THREE.IcosahedronGeometry(0.07 + (i % 4) * 0.02, 0), vcMat(0.15, 0.1), [0xe8f4fa, 0xd0e6f2, 0xf8fcff][i % 3], ICE.x + (((i * 37) % 26) / 25 - 0.5) * 1.26, 1.02 + (i % 3) * 0.02, ICE.z0 + 0.14 + (((i * 53) % 97) / 96) * (l - 0.28), i, i * 0.7);
    for (let i = 0; i < 48; i++) { const [x, z] = [ICE.x - 0.48 + (i % 4) * 0.32, ICE.z0 + 0.34 + Math.floor(i / 4) * ((l - 0.68) / 11)]; k.add(new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.13, 0.045, 0.09), vcMat(0.7), 0x8a8478, x, 1.13, z, i * 1.3); k.add(new THREE.CircleGeometry(1, 9).rotateX(-Math.PI / 2).scale(0.11, 1, 0.075), vcMat(0.12, 0.1), i % 3 ? 0xe4e0d0 : 0xccc8be, x, 1.128, z, i * 1.3); if (i % 5 === 0) k.add(new THREE.SphereGeometry(0.055, 8, 6), vcMat(0.4), 0xf2d02a, x + 0.15, 1.13, z + 0.12); }
    for (let i = 0; i < 4; i++) { const z = ICE.z0 + 1 + i * 1.6; k.cyl(vcMat(0.4), 0x8a5a30, ICE.x + 0.1, 1.28, z, 0.012, 0.012, 0.4, 5); k.box(vcMat(0.8), [0xf4ecd8, 0xe8c04a][i % 2], ICE.x + 0.1, 1.42, z + 0.11, 0.02, 0.14, 0.22); }
  });
  f.draw((k, _p, sheet) => {
    // brick on the long walls between posts of green wood, boards of slate, nets with floats
    for (const [z, rot] of [[z0 + 0.42, 0], [z1 - 0.42, Math.PI]] as const) k.at(mx, 0, z, rot, () => {
      const w = x1 - x0 - 0.8;
      for (let i = 0; i < 4; i++) sheet.quad(k, bricks, -w / 2 + (i + 0.5) * (w / 4), 1.12 + (h - 1.5) / 2 - 0.1, 0.02, w / 4, h - 1.6, 0, 0xd8c8bc, true);
      for (let i = 0; i <= 4; i++) { k.box(vcMat(0.6), 0x1f4636, -w / 2 + i * (w / 4), h / 2, 0.1, 0.3, h, 0.2); k.box(vcMat(0.35, 0.7), GOLD, -w / 2 + i * (w / 4), 1.16, 0.12, 0.4, 0.07, 0.24); }
      for (const [i, u] of [-w / 4 - w / 8, w / 8].entries()) { sheet.quad(k, slate[i], u, 3, 0.09, 2.2, 1.8); k.box(vcMat(0.6), 0x7a5430, u, 3, 0.05, 2.3, 1.9, 0.06); }
      for (const u of [-w / 8, w / 4 + w / 8]) {
        for (let i = 0; i < 9; i++) for (const r of [-0.7, 0.7]) k.box(vcMat(0.9), 0xb8a87a, u - 1.6 + i * 0.4, 3.2 - Math.sin((i / 8) * Math.PI) * 0.5, 0.1, 0.02, 1.7, 0.02, 0, 0, r);
        for (let i = 0; i < 5; i++) k.add(new THREE.SphereGeometry(0.12, 9, 7), vcMat(0.4), [0xd8402a, 0x3a7a9a, 0xf0e4c0][i % 3], u - 1.4 + i * 0.7, 2.5 - (i % 2) * 0.24, 0.16);
      }
    });
    // beams of old wood; copper pots on a rail before the kitchen; lamps under tin hats
    for (let x = x0 + 2; x < x1 - 1; x += 3.1) k.box(vcMat(0.8), 0x6a4630, x, h - 0.34, mz, 0.26, 0.42, z1 - z0 - 0.9);
    k.box(vcMat(0.35, 0.7), GOLD, x1 - 2.9, 3.95, mz, 0.05, 0.05, 11);
    for (let i = 0; i < 12; i++) { const z = mz - 5 + i * 0.91; const r = 0.16 + (i % 3) * 0.05; k.box(vcMat(0.35, 0.7), 0x4a4038, x1 - 2.9, 3.78, z, 0.02, 0.34, 0.02); k.cyl(vcMat(0.25, 0.8), 0xc87a48, x1 - 2.9, 3.46, z, r, r * 0.86, 0.22, 14, 0, 0.5); }
    for (const z of [mz - 4, mz, mz + 4]) k.box(vcMat(0.35, 0.7), 0x4a4038, x1 - 2.9, (3.95 + h) / 2, z, 0.03, h - 3.95, 0.03);
    for (const [x, z] of [[mx - 6.4, mz - 5], [mx - 6.4, mz + 5], [mx - 1.6, mz - 5], [mx - 1.6, mz + 5], [ICE.x, mz - 2], [ICE.x, mz + 2]] as const) { k.cyl(vcMat(0.4, 0.5), 0x1f4636, x, 3.24, z, 0.1, 0.46, 0.26, 16); k.cyl(glowMat(), 0xffe0a4, x, 3.12, z, 0.16, 0.16, 0.06, 12); cable(k, x, 3.36, z, h - 0.2); }
    // the name over the way in, on both sides
    k.box(vcMat(0.6), 0x1f4636, CASINO.x1 - 0.76, 3.66, TO_TABLE.z, 0.12, 1.04, 7.4);
    sheet.quad(k, name, CASINO.x1 - 0.83, 3.66, TO_TABLE.z, 5.1, 1, -Math.PI / 2);
    for (const y of [3.12, 4.2]) bulbs(k, [CASINO.x1 - 0.86, y, TO_TABLE.z - 3.6], [CASINO.x1 - 0.86, y, TO_TABLE.z + 3.6], 0.3);
    floorRect(k, vcMat(0.6), CASINO.x1 - 0.7, x0 + 0.2, TO_TABLE.z - TO_TABLE.half, TO_TABLE.z + TO_TABLE.half, 0.034, 4, 0x1f4636);
  });
  for (let i = 0; i < 5; i++) { booth(f, x0 + 3.2 + i * 3.5, z0 + 1.3, 0, 0x8c1f1c, 0xe8e0cc, i % 2 === 0, 0x1f4636); booth(f, x0 + 3.2 + i * 3.5, z1 - 1.3, Math.PI, 0x8c1f1c, 0xe8e0cc, i % 2 === 1, 0x1f4636); }
  for (const [i, x] of [mx - 6.4, mx - 1.6].entries()) for (const [j, z] of [mz - 5, mz + 5].entries()) patioTable(f, x, z, 0xe8e0cc, 0x1f5a44, 0x2a2624, (i * 2 + j) % 3);
  // barrels by the way in, sacks of shells on them
  for (const [x, z] of [[x0 + 1.6, mz - 6.6], [x0 + 1.6, mz + 6.6], [x1 - 1.6, z0 + 2.6], [x1 - 1.6, z1 - 2.6]] as const) f.solid(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 1.2, (k) => {
    k.cyl(vcMat(0.8), 0x8a5a34, x, 0.28, z, 0.48, 0.4, 0.56, 16);
    k.cyl(vcMat(0.8), 0x8a5a34, x, 0.82, z, 0.4, 0.48, 0.54, 16);
    for (const [y, r] of [[0.14, 0.44], [0.4, 0.485], [0.7, 0.485], [0.98, 0.44]] as const) k.cyl(vcMat(0.4, 0.6), 0x3a3632, x, y, z, r, r, 0.06, 16);
    for (let i = 0; i < 16; i++) k.add(new THREE.SphereGeometry(1, 7, 5).scale(0.13, 0.05, 0.09), vcMat(0.7), [0x8a8478, 0xa09a8a, 0x6e6a60][i % 3], x + Math.cos(i * 2.4) * 0.24 * ((i % 4) / 3), 1.12 + (i % 4) * 0.03, z + Math.sin(i * 2.4) * 0.24 * ((i % 4) / 3), i, 0.4);
  });
  idlers(f, [[x0 + 3, mz - 2.6, 1.4, 0x1f4636], [ICE.x - 1.6, mz + 1, 1.5, 0xf2f2f2]]);
  f.finish('orleans-oyster', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: TO_TABLE.z, width: TO_TABLE.half * 2 }]));
}
