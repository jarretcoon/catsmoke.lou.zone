import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { Kit, glowMat, vcMat } from './interiorKit';
import { booth, idlers, patioTable, roomShell, screens, tv } from './loungeKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import type { Px } from './themedKit';
import { uvTo } from './themedKit';
import { dome, lids, openCeiling, vestibule, wayBoard, windows, type Oval } from './valleyRooms';
import { sportsbookCatalog } from './walkinFixtures';
import { drumPendant, floorRect, gateOf, paintMarble, pottedTree, type SignSheet } from './walkinKit';
import { CASINO, DOOR, HALL, TABLE, TO_CASINO, TO_TABLE } from '../realMap/greenValleyFacts.ts';
import './greenValleyCatalogs';

/*
 * Green Valley Ranch: from the door by the shops through a hall under painted vaults onto a dark carpet with gold and cream hoops, under rows of lit coffers. In
 * the middle, behind a gate of pale stone with three painted arches over it, the Drop Bar: cream chairs, a round of marble, a bush of brass rods in a gold bowl
 * of a ceiling. Along the walls more of the painted arches, a lamp under each. At the west end the Italian kitchen: white walls, blue tile, lemon trees.
 */
const NAME = 'Green Valley Ranch';
const CREAM = 0xefe2c6;
const STONE = 0xdcc8a4;
const GOLD = 0xc99a48;
const WOOD = 0x5a3420;
const DARK = 0x2c1a14;
const LAMP = 0xffdf9e;
const DRAPE = [0xc9a678, 0xb58e60];
const BAR: BarLook = { top: 0xe8dcc4, front: 0xcdb48c, trim: GOLD, stool: 0xe2d0ae, glow: 0xffd48a, bartender: [0x17181c, 0x6a4a2a] };

const MID = TO_CASINO.z;
const AT = { x: 7502, z: MID };
const ISLE = { x0: 7489, x1: 7515, z0: MID - 10.4, z1: MID + 10.4 };
const LOW = 6.3;
const SOFFIT = 4.5;
const BOWL: Oval = { x: AT.x, z: AT.z, rx: 5.2, rz: 6.4 };

/** Stripes of brown and wine red, and over them hoops that catch in each other, in gold and cream. */
const hoops = (): THREE.MeshStandardMaterial =>
  carpet('green-valley-floor', '#3c1a16', (g, S) => {
    const n = 32;
    for (let i = 0; i < n; i++) {
      g.fillStyle = ['#4a1c1a', '#2c1712', '#6a3420', '#3a1614', '#54201c', '#241210', '#5c2e1c', '#401a18'][(i * 5) % 8];
      g.fillRect(0, (i * S) / n, S, S / n + 1);
    }
    for (const [x, y, rx, ry, a, c, l] of [
      [0.24, 0.3, 0.3, 0.17, 0.35, '#c79a50', 7], [0.7, 0.22, 0.24, 0.2, -0.5, '#e6d2a4', 4], [0.5, 0.62, 0.36, 0.2, 0.1, '#b9863c', 8], [0.92, 0.66, 0.26, 0.15, 0.8, '#e6d2a4', 4], [0.14, 0.84, 0.28, 0.18, -0.3, '#c79a50', 6], [0.62, 0.92, 0.22, 0.14, 0.5, '#d8b878', 4], [0.4, 0.1, 0.16, 0.22, 0.2, '#a8763a', 5],
    ] as const) for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      g.strokeStyle = c;
      g.lineWidth = l;
      g.beginPath();
      g.ellipse(x * S + dx, y * S + dy, rx * S, ry * S, a, 0, Math.PI * 2);
      g.stroke();
    }
  });

const marble = (): THREE.MeshStandardMaterial =>
  carpet('green-valley-marble', '#e8dabc', (g, S) => {
    paintMarble(g, S, S, '#eadfc6', '#c2a67c', 7, 10);
    g.strokeStyle = '#8a6440';
    g.lineWidth = 5;
    g.strokeRect(0, 0, S, S);
    g.save();
    g.translate(S / 2, S / 2);
    g.rotate(Math.PI / 4);
    g.fillStyle = '#a87a4e';
    g.fillRect(-S * 0.09, -S * 0.09, S * 0.18, S * 0.18);
    g.fillStyle = '#e8d6b0';
    g.fillRect(-S * 0.055, -S * 0.055, S * 0.11, S * 0.11);
    g.restore();
  }, 0.5);

/** Blue and white kitchen tile. */
const azulejo = (): THREE.MeshStandardMaterial =>
  carpet('green-valley-tile', '#eef0ea', (g, S) => {
    const q = S / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const [x, y] = [(i + 0.5) * q, (j + 0.5) * q];
      g.fillStyle = (i + j) % 2 ? '#e9ece6' : '#dfe6e4';
      g.fillRect(i * q, j * q, q, q);
      g.fillStyle = '#3d6a96';
      g.beginPath();
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; const r = q * (k % 2 ? 0.17 : 0.36); g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
      g.fill();
      g.fillStyle = '#f2c84a';
      g.beginPath();
      g.arc(x, y, q * 0.08, 0, 7);
      g.fill();
      g.strokeStyle = '#7c9cb8';
      g.lineWidth = 3;
      for (const [cx, cy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.beginPath(); g.arc((i + cx) * q, (j + cy) * q, q * 0.24, 0, 7); g.stroke(); }
    }
    g.strokeStyle = '#b8b6aa';
    g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { g.strokeRect(i * q, -2, 0, S + 4); g.strokeRect(-2, i * q, S + 4, 0); }
  }, 0.5);

// ---- paint

/** Leaves and tendrils in brick red and olive on plaster, round a middle. */
function tendrils(g: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number): void {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + seed;
    const s = i % 2 ? 1 : -1;
    g.strokeStyle = i % 2 ? '#a4553a' : '#8a7a3e';
    g.lineWidth = Math.max(1.5, r * 0.05);
    g.beginPath();
    for (let t = 0; t <= 14; t++) { const q = t / 14; const b = a + s * q * 2.1; const d = r * (0.25 + q * 0.75) * (1 - q * 0.18); g[t ? 'lineTo' : 'moveTo'](x + Math.cos(b) * d, y + Math.sin(b) * d); }
    g.stroke();
    for (let t = 2; t < 14; t += 3) {
      const q = t / 14;
      const b = a + s * q * 2.1;
      const d = r * (0.25 + q * 0.75) * (1 - q * 0.18);
      g.fillStyle = ['#b8603e', '#93853f', '#c98a5a'][(i + t) % 3];
      g.beginPath();
      g.ellipse(x + Math.cos(b) * d, y + Math.sin(b) * d, r * 0.1, r * 0.045, b + s * 0.9, 0, 7);
      g.fill();
    }
  }
  g.fillStyle = '#c0784a';
  g.beginPath();
  g.arc(x, y, r * 0.14, 0, 7);
  g.fill();
  g.fillStyle = '#ecd8ac';
  g.beginPath();
  g.arc(x, y, r * 0.07, 0, 7);
  g.fill();
}
/** One bay of the vault, seen from below: gilt ribs corner to corner, scrolls in each of its four sails, brighter at the feet where the lamps are. */
function fresco(g: CanvasRenderingContext2D, w: number, h: number): void {
  const s = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.72);
  s.addColorStop(0, '#c9a878');
  s.addColorStop(0.6, '#e4c896');
  s.addColorStop(1, '#ffe9b8');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  for (const [i, [x, y]] of ([[0.5, 0.2], [0.8, 0.5], [0.5, 0.8], [0.2, 0.5]] as const).entries()) tendrils(g, x * w, y * h, w * 0.15, i * 0.8);
  for (const [l, c] of [[13, '#9a6a34'], [7, '#e6bf72']] as const) {
    g.strokeStyle = c;
    g.lineWidth = l;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(w, h);
    g.moveTo(w, 0);
    g.lineTo(0, h);
    g.stroke();
    g.strokeRect(l / 2, l / 2, w - l, h - l);
  }
  g.fillStyle = '#9a6a34';
  g.beginPath();
  g.arc(w / 2, h / 2, w * 0.1, 0, 7);
  g.fill();
  g.fillStyle = '#ecd49a';
  g.beginPath();
  g.arc(w / 2, h / 2, w * 0.082, 0, 7);
  g.fill();
  tendrils(g, w / 2, h / 2, w * 0.07, 0.3);
}
/** A blind arch: a wine-red field with an iron scroll in it under a band of gold stone, painted sails to its left and right. */
function lunette(g: CanvasRenderingContext2D, w: number, h: number): void {
  const s = g.createLinearGradient(0, h, 0, 0);
  s.addColorStop(0, '#ffe2a4');
  s.addColorStop(1, '#c79a60');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  for (const x of [0.07, 0.93]) tendrils(g, x * w, h * 0.24, h * 0.3, x * 4);
  const r = Math.min(w * 0.42, h * 0.86);
  const arc = (d: number, c: string): void => { g.fillStyle = c; g.beginPath(); g.ellipse(w / 2, h, r - d, (r - d) * 0.98, 0, Math.PI, 0); g.fill(); };
  arc(0, '#8a6238');
  arc(h * 0.02, '#e2bd7c');
  arc(h * 0.1, '#8a6238');
  arc(h * 0.13, '#3a1614');
  g.strokeStyle = '#a8824a';
  g.lineWidth = 3;
  for (const t of [-1, 1]) {
    g.beginPath();
    g.moveTo(w / 2, h * 0.94);
    g.bezierCurveTo(w / 2 + t * r * 0.7, h * 0.92, w / 2 + t * r * 0.6, h * 0.5, w / 2 + t * r * 0.24, h * 0.58);
    g.bezierCurveTo(w / 2 + t * r * 0.05, h * 0.64, w / 2 + t * r * 0.2, h * 0.8, w / 2 + t * r * 0.3, h * 0.7);
    g.moveTo(w / 2, h * 0.94);
    g.lineTo(w / 2, h * 0.36);
    g.stroke();
  }
  g.fillStyle = 'rgba(255,214,140,0.35)';
  g.beginPath();
  g.ellipse(w / 2, h, r * 0.5, h * 0.22, 0, Math.PI, 0);
  g.fill();
}

/** Two barrels that cross: `px` is painted on it as seen from below. */
function groin(k: Kit, sheet: SignSheet, px: Px, x0: number, x1: number, z0: number, z1: number, y: number, r: number): void {
  const N = 12;
  const pos: number[] = [];
  const uv: number[] = [];
  const ix: number[] = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const [u, v] = [i / N, j / N];
    const lift = (t: number): number => Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2));
    pos.push(x0 + (x1 - x0) * u, y + r * Math.max(lift(u), lift(v)), z0 + (z1 - z0) * v);
    uv.push(u, v);
    if (i < N && j < N) { const q = i * (N + 1) + j; ix.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  uvTo(g, px, sheet.size);
  k.add(g, sheet.glow(), 0xe2d6c4);
}

/** Painted arches along a wall over `h` metres of its height, a post of pale stone between each two, a lamp at each foot. In the kit's own frame, looking to +z. */
function arcade(k: Kit, sheet: SignSheet, px: Px, w: number, y: number, h: number, top: number): void {
  const n = Math.max(1, Math.round(w / 4.4));
  const p = w / n;
  for (let i = 0; i < n; i++) sheet.quad(k, px, -w / 2 + (i + 0.5) * p, y + h / 2, 0.06, p, h, 0, 0xd8ccba);
  for (let i = 0; i <= n; i++) {
    const u = Math.max(-w / 2 + 0.3, Math.min(w / 2 - 0.3, -w / 2 + i * p));
    k.box(vcMat(0.6), STONE, u, y / 2, 0.14, 0.56, y, 0.28);
    k.box(vcMat(0.6), CREAM, u, y - 0.1, 0.2, 0.8, 0.26, 0.42);
    k.box(vcMat(0.6), CREAM, u, 0.2, 0.18, 0.7, 0.4, 0.36);
    k.box(glowMat(), LAMP, u, y + 0.07, 0.26, 0.4, 0.05, 0.16);
  }
  k.box(vcMat(0.6), CREAM, 0, y, 0.12, w, 0.14, 0.24);
  k.box(vcMat(0.6), GOLD, 0, top - 0.12, 0.14, w, 0.24, 0.28);
}

// ---------------------------------------------------------------- the hall

export function buildGreenValleyHall(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = HALL;
  const mz = (z0 + z1) / 2;
  roomShell(b, { name: 'Green Valley Ranch Casino Entrance', ...HALL, open: ['west'], openings: [{ side: 'east', at: DOOR.z, width: DOOR.half * 2, h: DOOR.h }], floor: marble(), tile: 3.2, wall: 0xd8c09a, trim: CREAM, ceiling: 0x8a6a48, cans: 60, can: LAMP, lamp: 0xffdcae, power: 15 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  const sail = f.sheet.add(400, 400, fresco);
  const arch = f.sheet.add(300, 150, lunette);
  const name = f.sheet.text(420, 84, 'CASINO', '#fff0cc', '#6a2c1c', 'Georgia, "Times New Roman", serif');
  const films = [['THE LAST NAP', '#2a1840', '#ffb060'], ['FUR & FURIOUS', '#40100f', '#ffe060'], ['CATSABLANCA', '#1a1a1e', '#e8e0d0'], ['JAWS AND PAWS', '#0c3a4c', '#f4f4f4']].map(([t, bg, fg], i) => f.sheet.add(170, 240, (g, w, hh) => {
    const s = g.createLinearGradient(0, 0, 0, hh);
    s.addColorStop(0, bg);
    s.addColorStop(1, '#080608');
    g.fillStyle = s;
    g.fillRect(0, 0, w, hh);
    // a cat's head against a moon
    g.fillStyle = fg;
    g.globalAlpha = 0.85;
    g.beginPath();
    g.arc(w * (0.4 + (i % 2) * 0.2), hh * 0.36, w * 0.27, 0, 7);
    g.fill();
    g.globalAlpha = 1;
    g.fillStyle = '#0a080a';
    g.beginPath();
    g.arc(w / 2, hh * 0.58, w * 0.2, 0, 7);
    g.moveTo(w * 0.31, hh * 0.56);
    g.lineTo(w * 0.33, hh * 0.4);
    g.lineTo(w * 0.45, hh * 0.48);
    g.moveTo(w * 0.69, hh * 0.56);
    g.lineTo(w * 0.67, hh * 0.4);
    g.lineTo(w * 0.55, hh * 0.48);
    g.fill();
    g.fillStyle = fg;
    for (const e of [0.42, 0.58]) { g.beginPath(); g.ellipse(w * e, hh * 0.57, 6, 4, 0, 0, 7); g.fill(); }
    g.textAlign = 'center';
    g.font = "900 21px 'Arial Black', Arial";
    g.fillText(t, w / 2, hh * 0.8, w * 0.88);
    g.font = 'bold 12px Arial';
    g.fillText('IN THEATERS UPSTAIRS', w / 2, hh * 0.92, w * 0.88);
  }));
  const [a, c, y, r] = [z0 + 0.7, z1 - 0.7, 4, 2.4];
  const bay = (x1 - x0 - 0.8) / 3;
  f.draw((k, _p, sheet) => {
    vestibule(b, k, DOOR, x1, { wall: 0xd8c09a, frame: 0x5a3420, mat: 0x4a1c16 }, false, -DOOR.out[1] / DOOR.out[0]);
    for (let i = 0; i < 3; i++) {
      const [u0, u1] = [x0 + 0.4 + i * bay, x0 + 0.4 + (i + 1) * bay];
      groin(k, sheet, sail, u0, u1, a, c, y, r);
      for (const [z, rot] of [[a, 0], [c, Math.PI]] as const) k.at((u0 + u1) / 2, 0, z, rot, () => {
        // the wall under the arch, a ledge at its foot, and a rib along its edge
        k.box(vcMat(0.7), 0xd2b88e, 0, y / 2, -0.24, bay, y, 0.3);
        k.box(vcMat(0.6), CREAM, 0, y - 0.05, -0.02, bay, 0.2, 0.3);
        k.box(glowMat(), LAMP, 0, y + 0.07, 0, bay - 1, 0.04, 0.16);
        sheet.quad(k, arch, 0, y + r / 2, -0.02, bay, r + 0.06, 0, 0xd8ccba);
        for (let j = 0; j < 12; j++) { const [p, q] = [(j / 12) * Math.PI, ((j + 1) / 12) * Math.PI]; const [px, py, qx, qy] = [-Math.cos(p) * (bay / 2), y + Math.sin(p) * r, -Math.cos(q) * (bay / 2), y + Math.sin(q) * r]; k.box(vcMat(0.6), CREAM, (px + qx) / 2, (py + qy) / 2 - 0.08, 0.08, Math.hypot(qx - px, qy - py) + 0.03, 0.16, 0.3, 0, 0, Math.atan2(qy - py, qx - px)); }
      });
    }
    for (let i = 0; i <= 3; i++) for (const [z, s] of [[a, 1], [c, -1]] as const) {
      const x = x0 + 0.4 + i * bay + (i === 0 ? 0.3 : i === 3 ? -0.3 : 0);
      k.box(vcMat(0.6), STONE, x, y / 2, z + s * 0.14, 0.62, y, 0.4);
      for (const [q, hh, o] of [[0.25, 0.5, 0.12], [y - 0.1, 0.28, 0.16]] as const) k.box(vcMat(0.6), CREAM, x, q, z + s * 0.16, 0.62 + o * 2, hh, 0.44 + o);
      // a lantern on each
      if (i > 0 && i < 3) { k.box(vcMat(0.4, 0.6), DARK, x, 2.9, z + s * 0.42, 0.06, 0.06, 0.3); k.box(glowMat(), 0xffd48a, x, 2.62, z + s * 0.56, 0.2, 0.36, 0.2); for (const q of [2.42, 2.84]) k.box(vcMat(0.4, 0.6), DARK, x, q, z + s * 0.56, 0.28, 0.05, 0.28); }
    }
    // the way on: the end of the vault, the word over it
    k.box(vcMat(0.6), 0xe0cca4, x0 + 0.3, y + 0.35, mz, 0.3, 1.1, z1 - z0 - 1);
    k.box(vcMat(0.6), GOLD, x0 + 0.32, y - 0.24, mz, 0.36, 0.1, z1 - z0 - 1);
    sheet.quad(k, name, x0 + 0.47, y + 0.35, TO_CASINO.z, 4.6, 0.92, Math.PI / 2);
    floorRect(k, vcMat(0.6), CASINO.x1 - 0.7, x0 + 0.3, TO_CASINO.z - 5, TO_CASINO.z + 5, 0.034, 4, 0xa87a4e);
    for (const [i, x, z, rot] of [[0, x0 + 0.4 + bay * 0.5, a, 0], [1, x0 + 0.4 + bay * 2.5, a, 0], [2, x0 + 0.4 + bay * 0.5, c, Math.PI], [3, x0 + 0.4 + bay * 2.5, c, Math.PI]] as const) for (const q of [-1.2, 1.2]) k.at(x, 0, z, rot, () => {
      k.box(vcMat(0.4), DARK, q, 2.05, -0.04, 1.8, 2.42, 0.1);
      sheet.quad(k, films[(i + (q > 0 ? 1 : 0)) % 4], q, 2.05, 0.02, 1.58, 2.2);
      k.box(glowMat(), LAMP, q, 3.3, 0.02, 1.5, 0.04, 0.1);
    });
  });
  f.shop(x0 + 0.4 + bay * 1.5, c - 0.3, Math.PI, 5.6, 3.5, WOOD, { text: 'RANCH GOODS', fg: '#ffeccc', bg: '#5a2c1c' }, 'gvr-shop', 'Ranch Goods (Green Valley Ranch)', 'a straw hat with ear slots, a red roof tile');
  f.sofa(x0 + 0.4 + bay * 1.5, a + 0.75, 0, 3, 0x8a5a34, GOLD, [0.8]);
  for (const s of [-1, 1]) { const x = x0 + 0.4 + bay * 1.5 + s * 2.5; f.solid(x - 0.5, x + 0.5, a + 0.2, a + 1.2, 1, (k) => pottedTree(k, x, a + 0.7, 2.2, 0xb8653e, 0x4a6a34)); }
  idlers(f, [[7548, 10419, 2.6, 0x3a6ad8], [7549, 10418.4, -0.6, 0xf2f2f2]]);
  f.finish('green-valley-hall', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: DOOR.z, width: DOOR.half * 2 }, { side: 'west', at: TO_CASINO.z, width: TO_CASINO.half * 2 }]));
}

// ---------------------------------------------------------------- the floor

/** Square wells of light in a grid of plaster beams. */
function coffers(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, skip: (x: number, z: number) => boolean): void {
  const [nx, nz] = [Math.round((x1 - x0) / 5.4), Math.round((z1 - z0) / 5.4)];
  const [px, pz] = [(x1 - x0) / nx, (z1 - z0) / nz];
  const B = 1.5;
  for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) if (!skip(x0 + (i + 0.5) * px, z0 + j * pz)) k.box(vcMat(0.8), 0xe6d0a4, x0 + (i + 0.5) * px, y + 0.06, z0 + j * pz, px, 0.12, B);
  for (let i = 0; i <= nx; i++) for (let j = 0; j < nz; j++) if (!skip(x0 + i * px, z0 + (j + 0.5) * pz)) k.box(vcMat(0.8), 0xe6d0a4, x0 + i * px, y + 0.06, z0 + (j + 0.5) * pz, B, 0.12, pz - B);
  for (let i = 1; i < nx; i++) for (let j = 1; j < nz; j++) if (!skip(x0 + i * px, z0 + j * pz)) k.can(x0 + i * px, y - 0.01, z0 + j * pz, 0.12, 0xffe8bc);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const [x, z] = [x0 + (i + 0.5) * px, z0 + (j + 0.5) * pz];
    if (skip(x, z)) continue;
    const [w, d] = [px - B, pz - B];
    k.box(glowMat(), 0xffe6a6, x, y + 0.92, z, w - 0.8, 0.04, d - 0.8);
    for (const s of [-1, 1]) {
      // a step of gold, light behind it, then the slope up
      k.box(vcMat(0.6), 0xcf9f56, x + s * (w / 2 - 0.12), y + 0.16, z, 0.24, 0.2, d);
      k.box(vcMat(0.6), 0xcf9f56, x, y + 0.16, z + s * (d / 2 - 0.12), w - 0.48, 0.2, 0.24);
      k.box(glowMat(), 0xffc866, x + s * (w / 2 - 0.02), y + 0.6, z, 0.04, 0.66, d);
      k.box(glowMat(), 0xffc866, x, y + 0.6, z + s * (d / 2 - 0.02), w, 0.66, 0.04);
      k.box(vcMat(0.6), 0xd8aa60, x + s * (w / 2 - 0.42), y + 0.8, z, 0.4, 0.16, d - 0.3);
      k.box(vcMat(0.6), 0xd8aa60, x, y + 0.8, z + s * (d / 2 - 0.42), w - 0.9, 0.16, 0.4);
    }
    // the lattice under the light
    for (const q of [-1, 0, 1]) { k.box(vcMat(0.6), 0xc8944a, x + (q * w) / 4, y + 0.84, z, 0.1, 0.1, d - 0.8); k.box(vcMat(0.6), 0xc8944a, x, y + 0.84, z + (q * d) / 4, w - 0.8, 0.1, 0.1); }
  }
}

/** A post of pale stone with a lamp on each face. */
function post(f: Fitout, x: number, z: number, h: number): void {
  f.solid(x - 0.55, x + 0.55, z - 0.55, z + 0.55, h, (k) => {
    k.box(vcMat(0.6), CREAM, x, 0.28, z, 1.16, 0.56, 1.16);
    k.box(vcMat(0.6), STONE, x, h / 2, z, 0.9, h, 0.9);
    for (const [y, w, t] of [[0.6, 1.2, 0.08], [h - 0.95, 1.1, 0.1], [h - 0.5, 1.24, 0.3], [h - 0.18, 1.5, 0.36]] as const) k.box(vcMat(0.6), CREAM, x, y, z, w, t, w);
    k.box(vcMat(0.35, 0.7), GOLD, x, h - 0.74, z, 1.06, 0.06, 1.06);
    for (let i = 0; i < 4; i++) k.at(x, 0, z, (i * Math.PI) / 2, () => { k.box(vcMat(0.6), 0xe8d6b2, 0, 2.1, 0.46, 0.6, 2.4, 0.04); k.box(vcMat(0.4, 0.6), GOLD, 0, 2.5, 0.52, 0.12, 0.3, 0.1); k.cyl(glowMat(), 0xffe0a4, 0, 2.82, 0.6, 0.13, 0.08, 0.26, 8); });
  });
}

const TABLES = ([[10396, 1], [10433.8, 0]] as const).flatMap(([z, first], p) => [AT.x - 6.6, AT.x, AT.x + 6.6].flatMap((x, i) => [
  { game: i === 1 ? (first ? 'roulette' : 'craps') : 'blackjack', x, z: z - 3.2, rot: Math.PI } as const,
  { game: i === 1 ? (p ? 'roulette' : 'craps') : 'blackjack', x, z: z + 3.2, rot: 0 } as const,
]));

export function buildGreenValleyCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 4);
  const arch = f.sheet.add(360, 180, lunette);
  const drop = f.sheet.text(360, 90, 'DROP BAR', '#fff2d4', '#5a2418', "Optima, 'Gill Sans MT', 'Trebuchet MS', Arial, sans-serif");
  const HINT = 'a Henderson spritz, a brass Manhattan, warm milk';
  f.bar(AT.x, AT.z, 9, 0, BAR, 'gvr-drop', 'Drop Bar (Green Valley Ranch)', HINT, 23);
  // (it is round: he can order on the side of the door too)
  for (const s of [-1, 1]) b.shopSpots.push({ kind: 'bar', catalog: 'gvr-drop', position: new THREE.Vector3(AT.x + s * 5.9, 0, AT.z), radius: 2, label: 'Drop Bar (Green Valley Ranch)', hint: HINT });
  const SIGN = { fg: '#ffeccc', family: "Georgia, 'Times New Roman', serif" };
  f.food(7528, z0 + 1.06, 0, 9, 3.6, WOOD, { ...SIGN, text: 'PIZZA ROCK', bg: '#1a1614', sub: 'SLICES  •  KNOTS  •  COLA' }, 'gvr-pizza', 'Pizza Rock (Green Valley Ranch)', 'a pepperoni slice, a white clam slice', 0xffb060, [0xc8402a, 0xe8c060], { shirt: 0x1a1a1e, vest: 0x8c1f1c });
  windows(f, x0 + 0.46, 10399.4, Math.PI / 2, 10, { wood: WOOD, top: 0xe8dcc4, trim: GOLD, glow: LAMP, shirt: 0xf4f4f0, vest: 0x5a2418 }, { text: 'RACE & SPORTS', sub: 'BETS AND TICKETS', fg: '#ffeccc', bg: '#5a2418' }, { catalog: sportsbookCatalog(NAME), label: `${NAME} Sportsbook`, hint: 'a betting slip, a parlay card, wings' }, 3.4);

  buildCasinoFloor(b, {
    id: 'greenvalley',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'east', at: TO_CASINO.z, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'west', at: TO_TABLE.z, width: TO_TABLE.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', plain: true, ceilingY: h - 0.2, trim: GOLD, cove: LAMP, wainscot: WOOD, upperWall: 0xd8c09a, seat: 0x6a4a34, slotThemes: [1, 4, 6, 0, 3, 5],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.6,
      wallFixtures: [{ kind: 'cage', side: 'south', u: 7524, w: 11 }, { kind: 'atm', side: 'south', u: 7512 }],
      paths: [[ISLE.x1, x1 - 0.6, MID - 3.4, MID + 3.4], [x0 + 0.6, ISLE.x0, TO_TABLE.z - 3, TO_TABLE.z + 2], [ISLE.x0 - 3, ISLE.x0, z0 + 2.6, z1 - 2.6], [ISLE.x1, ISLE.x1 + 3, z0 + 2.6, z1 - 2.6], [x0 + 0.8, x0 + 9, 10393, 10406], [x0 + 2.4, x1 - 2.4, z0 + 2.4, z0 + 4.6], [x0 + 2.4, x1 - 2.4, z1 - 5, z1 - 2.2], [x1 - 4.4, x1 - 2.2, z0 + 0.6, z1 - 0.6]],
      keepOut: [[ISLE.x0 - 0.6, ISLE.x1 + 0.6, ISLE.z0 - 0.6, ISLE.z1 + 0.6], [AT.x - 10, AT.x + 10, 10389.4, 10402.6], [AT.x - 10, AT.x + 10, 10427.2, 10440.4]],
    },
    carpet: ['#3c1a16', '#6a3420', '#c79a50'],
    carpetMap: { map: hoops().map!.clone(), metres: 5.6 },
    wall: 0xd8c09a,
    ceiling: 0x5a4030,
    light: 0xffd8a0,
    lamp: 32,
    slots: { accent: '#ffcf6a', topper: 0xffc860, rows: [
      { x: 7528, z: MID - 6.4, count: 6, along: 'x', facing: 0 },
      { x: 7528, z: MID + 6.4, count: 6, along: 'x', facing: Math.PI },
    ] },
    slotLabel: 'Green Valley Slots',
    tables: TABLES.map((t) => ({ ...t, label: `Green Valley ${t.game[0].toUpperCase()}${t.game.slice(1)}` })),
    felt: 0x6a2420,
    guard: { kick: [DOOR.x + DOOR.out[0] * 6, DOOR.z + DOOR.out[1] * 6] },
    pickups: [{ x: AT.x - 3.2, y: 1.35, z: AT.z + 3.2, amount: 5, label: 'Drop Bar Pack' }],
    tourists: [
      { pts: [[x1 - 2, MID], [7519, MID], [7516.8, 10403.4], [7487, 10403.4], [7516.8, 10403.4], [7519, MID]], prop: 'yard-drink' },
      { pts: [[7466, TO_TABLE.z], [7487, TO_TABLE.z], [7487, 10426.6], [7516.8, 10426.6], [7487, 10426.6], [7487, TO_TABLE.z]], prop: 'bag' },
    ],
  });

  // ---- the ceiling: wells of light, and lower over the bar a plate of pale plaster with the gold bowl in it
  lids(b, x0, x1, z0, z1, LOW, [{ x: AT.x, z: AT.z, rx: 13, rz: 10.4 }]);
  lids(b, ISLE.x0, ISLE.x1, ISLE.z0, ISLE.z1, SOFFIT, [BOWL]);
  f.draw((k) => {
    coffers(k, x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6, LOW, (x, z) => x > ISLE.x0 + 2.8 && x < ISLE.x1 - 2.8 && z > ISLE.z0 + 2.8 && z < ISLE.z1 - 2.8);
    openCeiling(k, ISLE.x0 - 0.4, ISLE.x1 + 0.4, ISLE.z0 - 0.4, ISLE.z1 + 0.4, SOFFIT, [BOWL], 0xf2e6cc);
    dome(k, BOWL, SOFFIT, 0.9, { boards: [0xc8963c, 0xb98630, 0xd9aa52, 0xc08c34], cove: 0xffe2a4, edge: 0xcaa25a }, 10);
    const [w, d] = [ISLE.x1 - ISLE.x0 + 0.8, ISLE.z1 - ISLE.z0 + 0.8];
    for (const s of [-1, 1]) {
      k.box(vcMat(0.6), 0xd8b878, AT.x, (SOFFIT + LOW) / 2 + 0.02, AT.z + (s * d) / 2, w, LOW - SOFFIT + 0.12, 0.16);
      k.box(vcMat(0.6), 0xd8b878, AT.x + (s * w) / 2, (SOFFIT + LOW) / 2 + 0.02, AT.z, 0.16, LOW - SOFFIT + 0.12, d);
      k.box(glowMat(), 0xffe2a4, AT.x, SOFFIT - 0.02, AT.z + s * (d / 2 - 1.3), w - 3, 0.04, 0.16);
      k.box(glowMat(), 0xffe2a4, AT.x + s * (w / 2 - 1.3), SOFFIT - 0.02, AT.z, 0.16, 0.04, d - 3);
    }
    for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * Math.PI * 2; k.can(AT.x + Math.cos(a) * 9, SOFFIT - 0.02, AT.z + Math.sin(a) * 8, 0.1, 0xfff0d0); }
    // the bush of brass rods: each leans its own way, a lamp in its tip
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4;
      const r = 0.25 + Math.sqrt(i / 34) * 2.1;
      const l = 1.5 + ((i * 7) % 9) * 0.11;
      const [rx, rz] = [Math.sin(a * 1.7) * 0.34, Math.cos(a * 2.3) * 0.34];
      const g = new THREE.CylinderGeometry(0.032, 0.032, l, 6);
      const tip = new THREE.CylinderGeometry(0.04, 0.04, 0.2, 6).translate(0, -l / 2, 0);
      const y = 5.05 - ((i * 5) % 7) * 0.11;
      k.add(g, vcMat(0.25, 0.85), 0xe0b050, AT.x + Math.cos(a) * r, y, AT.z + Math.sin(a) * r * 1.2, 0, rx, rz);
      k.add(tip, glowMat(), 0xfff0c8, AT.x + Math.cos(a) * r, y, AT.z + Math.sin(a) * r * 1.2, 0, rx, rz);
    }
    k.add(new THREE.CylinderGeometry(2.7, 2.7, 0.08, 28).scale(1, 1, 1.2), vcMat(0.3, 0.8), 0xb98630, AT.x, 5.86, AT.z);
  });
  // ---- round the bar: gates of pale stone to the east and west, a low wall with drapes, a gap in it north and south
  const G = 3.4;
  for (const s of [-1, 1]) {
    const x = s > 0 ? ISLE.x1 : ISLE.x0;
    for (const t of [-1, 1]) f.solid(x - 0.5, x + 0.5, t > 0 ? MID + G : MID - G - 1.5, t > 0 ? MID + G + 1.5 : MID - G, SOFFIT, (k) => {
      const z = MID + t * (G + 0.75);
      k.box(vcMat(0.5), 0xe4d2ae, x, SOFFIT / 2, z, 0.9, SOFFIT, 1.5);
      for (const [y, o, hh] of [[0.16, 0.12, 0.32], [SOFFIT - 0.7, 0.1, 0.16], [3.3, 0.03, 0.05], [1.1, 0.03, 0.05]] as const) k.box(vcMat(0.5), CREAM, x, y, z, 0.9 + o, hh, 1.5 + o);
    });
    f.draw((k, _p, sheet) => {
      k.box(vcMat(0.5), 0xe4d2ae, x, SOFFIT - 0.3, MID, 0.94, 0.6, G * 2 + 0.2);
      k.box(glowMat(), LAMP, x, SOFFIT - 0.62, MID, 0.5, 0.04, G * 2 - 0.4);
      // painted arches all round the plate, the name over the middle of the gate
      for (const [px, pz, rot, w, n] of [[x + s * 0.49, MID, (s * Math.PI) / 2, ISLE.z1 - ISLE.z0 + 0.9, 7], [AT.x, s > 0 ? ISLE.z1 + 0.49 : ISLE.z0 - 0.49, s > 0 ? 0 : Math.PI, ISLE.x1 - ISLE.x0 + 0.9, 9]] as const) k.at(px, 0, pz, rot, () => {
        for (let i = 0; i < n; i++) sheet.quad(k, arch, -w / 2 + ((i + 0.5) * w) / n, SOFFIT + 0.92, 0.02, w / n, 1.7, 0, 0xe4d8c4);
        k.box(vcMat(0.6), GOLD, 0, SOFFIT + 1.74, 0.08, w + 0.2, 0.12, 0.2);
        k.box(vcMat(0.6), CREAM, 0, SOFFIT + 0.04, 0.1, w + 0.24, 0.14, 0.24);
        for (let i = 0; i <= n; i++) k.box(glowMat(), LAMP, -w / 2 + (i * w) / n, SOFFIT + 0.2, 0.12, 0.22, 0.16, 0.1);
      });
      k.at(x + s * 0.6, 0, MID, (s * Math.PI) / 2, () => {
        k.box(vcMat(0.4), DARK, 0, SOFFIT + 0.52, 0.06, 2.9, 0.72, 0.1);
        sheet.quad(k, drop, 0, SOFFIT + 0.52, 0.13, 2.76, 0.62);
      });
    });
  }
  const wallet = (x: number, z: number, len: number, along: 'x' | 'z'): void => {
    const [w, d] = along === 'x' ? [len, 0.5] : [0.5, len];
    f.solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 1.05, (k) => {
      k.box(vcMat(0.5), 0xd8c4a0, x, 0.42, z, w, 0.84, d);
      k.box(vcMat(0.3, 0.1), CREAM, x, 0.88, z, w + 0.06, 0.1, d + 0.1);
      k.box(vcMat(0.3, 0.8), GOLD, x, 1.14, z, along === 'x' ? len : 0.05, 0.05, along === 'x' ? 0.05 : len);
      const n = Math.max(2, Math.round(len / 1.4));
      for (let i = 0; i <= n; i++) { const u = -len / 2 + 0.06 + (i * (len - 0.12)) / n; k.box(vcMat(0.3, 0.8), GOLD, along === 'x' ? x + u : x, 1.02, along === 'x' ? z : z + u, 0.04, 0.22, 0.04); }
    });
  };
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    // from the corner to the gate, and from the corner to the gap
    const [cx, cz] = [s > 0 ? ISLE.x1 : ISLE.x0, t > 0 ? ISLE.z1 : ISLE.z0];
    const zl = 10.4 - G - 1.5;
    wallet(cx, cz - (t * zl) / 2, zl, 'z');
    const xl = 13 - 2.4;
    wallet(cx - (s * xl) / 2, cz, xl, 'x');
    // drapes at the corners, gathered in folds
    f.draw((k) => { for (let i = 0; i < 9; i++) for (const [x, z, a] of [[cx - s * (0.4 + i * 0.2), cz - t * 0.3, 0], [cx - s * 0.3, cz - t * (0.4 + i * 0.2), Math.PI / 2]] as const) k.box(vcMat(0.95), DRAPE[i % 2], x, (SOFFIT + 0.9) / 2, z, 0.21, SOFFIT - 0.9, 0.09 + (i % 2) * 0.05, a); });
    f.lowTable(AT.x + s * 9.6, MID + t * 7.2, 0x8a5a34, GOLD);
    for (const [dx, dz, rot] of [[0, -1.25, 0], [0, 1.25, Math.PI], [s * 1.3, 0, (-s * Math.PI) / 2]] as const) f.chair(AT.x + s * 9.6 + dx, MID + t * 7.2 + dz, rot, 0xdcc8a0, GOLD, (s + t + dz * 2) % 3 > 1);
  }
  f.draw((k) => {
    floorRect(k, marble(), ISLE.x0 + 0.5, ISLE.x1 - 0.5, MID - 6.6, MID + 6.6, 0.034, 3.2);
    for (const s of [-1, 1]) floorRect(k, vcMat(0.4), s > 0 ? ISLE.x1 - 0.5 : ISLE.x0 - 1.6, s > 0 ? ISLE.x1 + 1.6 : ISLE.x0 + 0.5, MID - G, MID + G, 0.036, 4, 0xe2d2b0);
  });
  // ---- the walls: wood below, painted arches above
  f.draw((k, _p, sheet) => {
    const [wn, ws] = [TO_TABLE.z - TO_TABLE.half, TO_TABLE.z + TO_TABLE.half];
    const [en, es] = [MID - TO_CASINO.half, MID + TO_CASINO.half];
    for (const [x, z, w, rot] of [[(x0 + x1) / 2, z0 + 0.6, x1 - x0 - 1.2, 0], [(x0 + x1) / 2, z1 - 0.6, x1 - x0 - 1.2, Math.PI], [x0 + 0.6, (z0 + wn) / 2, wn - z0 - 0.8, Math.PI / 2], [x0 + 0.6, (ws + z1) / 2, z1 - ws - 0.8, Math.PI / 2], [x1 - 0.6, (z0 + en) / 2, en - z0 - 0.8, -Math.PI / 2], [x1 - 0.6, (es + z1) / 2, z1 - es - 0.8, -Math.PI / 2]] as const) k.at(x, 0, z, rot, () => {
      arcade(k, sheet, arch, w, 3.5, 2.5, LOW);
      k.box(vcMat(0.6), WOOD, 0, 0.55, 0.05, w, 1.1, 0.1);
      k.box(vcMat(0.6), GOLD, 0, 1.12, 0.08, w, 0.05, 0.12);
    });
    // over both ways out: a beam with a row of lamps, the kitchen's name on the west one
    for (const [x, z, half, s] of [[x0 + 0.5, TO_TABLE.z, TO_TABLE.half, 1], [x1 - 0.5, MID, TO_CASINO.half, -1]] as const) {
      k.box(vcMat(0.6), 0xe0cca4, x, 5.2, z, 0.3, 2.2, half * 2 + 0.6);
      k.box(vcMat(0.6), GOLD, x + s * 0.02, 4.06, z, 0.36, 0.1, half * 2 + 0.6);
      for (let i = 0; i < 9; i++) k.box(glowMat(), 0xffe6b4, x + s * 0.18, 4.2, z - half + 0.6 + (i * (half * 2 - 1.2)) / 8, 0.06, 0.1, 0.1);
    }
    // screens over the betting windows
    for (let i = 0; i < 5; i++) tv(k, sheet, px[i % 4], x0 + 1.1, 4.3, 10395.2 + i * 2.1, 1.9, Math.PI / 2);
  });
  f.draw((k, _p, sheet) => {
    // two screens at each end of the bar's plate, looking in
    for (const s of [-1, 1]) for (const t of [-1, 1]) tv(k, sheet, px[s + t + 1 < 0 ? 0 : (s + t + 1) % 4], AT.x + s * 6, SOFFIT - 0.72, ISLE.z0 + (t > 0 ? ISLE.z1 - ISLE.z0 - 0.7 : 0.7), 1.8, t > 0 ? Math.PI : 0);
  });
  for (const x of [7486.4, 7517.6]) for (const z of [10389, 10403.2, 10426.6, 10441]) post(f, x, z, LOW);
  for (const [x, z] of [[7473.4, 10411], [7473.4, 10433], [7531.6, 10391.6], [7535.6, 10425.6]] as const) post(f, x, z, LOW);
  wayBoard(f, x1 - 5, 4.05, MID, Math.PI / 2, 4.6, ['←  CASHIER    PIZZA  →', 'TABLES BOTH SIDES OF THE BAR'], LOW, { wood: WOOD, fg: '#ffeccc', bg: '#5a2418' });
  idlers(f, [[7520.4, 10410, 0.4, 0xe8a02a], [7521.4, 10410.6, -2.2, 0x8a3ad8], [7483, 10424.6, 1.2, 0x2a5ad8]]);
  f.finish('green-valley', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: TO_CASINO.z, width: TO_CASINO.half * 2 }, { side: 'west', at: TO_TABLE.z, width: TO_TABLE.half * 2 }]));
}

// ---------------------------------------------------------------- the kitchen

export function buildGreenValleyTable(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = TABLE;
  const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  roomShell(b, { name: 'Bottiglia (Green Valley Ranch)', ...TABLE, open: ['east'], floor: azulejo(), tile: 2.6, wall: 0xf1ece0, base: 0x39607f, baseH: 1, trim: 0xe8e4d8, ceiling: 0xe4ddcc, cans: 60, can: LAMP, lamp: 0xffe8c8, power: 15 });
  const f = new Fitout(b, NAME, [1024, 512]);
  const name = f.sheet.text(512, 100, 'BOTTIGLIA', '#fff6e0', '#2f5676', "Georgia, 'Times New Roman', serif", 'KITCHEN  •  WINE');
  // the wall of wine: bottles lying in their racks, a lamp behind
  const wine = f.sheet.add(500, 240, (g, w, hh) => {
    g.fillStyle = '#d9a45c';
    g.fillRect(0, 0, w, hh);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 20; i++) {
      const [x, y] = [(i + 0.5) * (w / 20), (j + 0.5) * (hh / 8)];
      g.fillStyle = ['#23331c', '#3a1518', '#1c2a16', '#4a4a20', '#2c1012'][(i * 7 + j * 3) % 5];
      g.beginPath();
      g.arc(x, y, w / 52, 0, 7);
      g.fill();
      g.fillStyle = ['#c8a23c', '#a8322c', '#d8d0b8', '#7a1c2c'][(i * 3 + j * 5) % 4];
      g.beginPath();
      g.arc(x, y, w / 130, 0, 7);
      g.fill();
    }
    g.fillStyle = '#4a2c18';
    for (let i = 0; i <= 20; i++) g.fillRect(i * (w / 20) - 1.5, 0, 3, hh);
    for (let j = 0; j <= 8; j++) g.fillRect(0, j * (hh / 8) - 1.5, w, 3);
  });
  f.food(x0 + 1.06, mz, Math.PI / 2, 10, 3.6, 0xf1ece0, { text: 'FROM THE OVEN', fg: '#fff6e0', bg: '#2f5676', family: "Georgia, 'Times New Roman', serif", sub: 'RAGÙ  •  BRANZINO  •  TIRAMISÙ' }, 'gvr-trattoria', 'Bottiglia (Green Valley Ranch)', 'rigatoni al ragù, grilled branzino, a glass of Chianti', 0xffc880, [0xc8502a, 0xe8d8a8], { shirt: 0xf4f4f0, vest: 0x2f5676 });
  f.draw((k, _p, sheet) => {
    for (const s of [-1, 1]) k.at(x0 + 0.46, 0, mz + s * 8.4, Math.PI / 2, () => {
      k.box(vcMat(0.6), WOOD, 0, 1.9, 0, 5.6, 3.4, 0.24);
      sheet.quad(k, wine, 0, 1.95, 0.14, 5.3, 3, 0, 0xe0d0b8);
      k.box(vcMat(0.6), CREAM, 0, 3.72, 0.06, 5.9, 0.2, 0.4);
    });
    // the name on both sides of the way in
    k.box(vcMat(0.6), 0x2f5676, CASINO.x0 + 0.72, 4.72, TO_TABLE.z, 0.1, 0.96, 5);
    sheet.quad(k, name, CASINO.x0 + 0.79, 4.72, TO_TABLE.z, 4.7, 0.9, Math.PI / 2);
    floorRect(k, vcMat(0.6), x1 - 0.2, CASINO.x0 + 0.7, TO_TABLE.z - 5, TO_TABLE.z + 5, 0.034, 4, 0xa87a4e);
    // beams with a vine over them, and lamps of wicker
    for (let x = x0 + 2; x < x1 - 1; x += 2.9) k.box(vcMat(0.7), 0x9a6c42, x, h - 0.62, mz, 0.18, 0.26, z1 - z0 - 0.9);
    for (const z of [z0 + 5, mz, z1 - 5]) k.box(vcMat(0.7), 0x8a5c36, mx, h - 0.86, z, x1 - x0 - 0.9, 0.22, 0.22);
    for (let i = 0; i < 150; i++) {
      const x = x0 + 1.4 + ((i * 37) % 100) * 0.247;
      const z = [z0 + 5, mz, z1 - 5][i % 3] + ((((i * 53) % 17) - 8) / 8) * 0.55;
      k.box(vcMat(0.9), [0x4a7a34, 0x5c8f3e, 0x3c6a2c, 0x74a04a][i % 4], x, h - 0.72 - ((i * 7) % 5) * 0.09, z, 0.42, 0.05, 0.3, i * 0.7, 0.4, 0.3);
      if (i % 6 === 0) k.add(new THREE.IcosahedronGeometry(0.09, 0), vcMat(0.6), 0xf0c83a, x, h - 1.1, z);
    }
    for (const [x, z] of [[mx - 6, z0 + 6.4], [mx + 2, z0 + 6.4], [mx - 6, z1 - 6.4], [mx + 2, z1 - 6.4], [mx - 2, mz]] as const) drumPendant(k, x, 3.5, z, 0.62, 0.5, 0xffd896, 0xb98a50, h - 0.8);
    // plates of blue on the white walls, over the benches
    for (const [z, rot] of [[z0 + 0.42, 0], [z1 - 0.42, Math.PI]] as const) for (let i = 0; i < 9; i++) k.at(mx - 9 + i * 2.25, 0, z, rot, () => { const r = [0.42, 0.3, 0.36][i % 3]; k.cyl(vcMat(0.4), 0xf4f4ee, 0, 2.7 + (i % 2) * 0.4, 0.05, r, r, 0.05, 18, 0, Math.PI / 2); k.cyl(vcMat(0.4), i % 2 ? 0x2f5676 : 0xd8a03a, 0, 2.7 + (i % 2) * 0.4, 0.08, r * 0.66, r * 0.66, 0.05, 18, 0, Math.PI / 2); });
  });
  for (let i = 0; i < 5; i++) { booth(f, x0 + 5.6 + i * 3.5, z0 + 1.3, 0, 0x2f5676, 0xf0ece0, i % 2 === 0, 0x9a6c42); booth(f, x0 + 5.6 + i * 3.5, z1 - 1.3, Math.PI, 0x2f5676, 0xf0ece0, i % 2 === 1, 0x9a6c42); }
  for (const [i, x] of [mx - 6, mx - 2, mx + 2].entries()) for (const [j, z] of [z0 + 6.4, z1 - 6.4].entries()) patioTable(f, x, z, 0xf0ece0, 0x3f7a9a, 0xc9a24a, (i + j) % 3);
  for (const [x, z] of [[x1 - 2, z0 + 2], [x1 - 2, z1 - 2], [mx - 4, mz + 1.6], [mx + 4.4, z0 + 6.4], [mx + 4.4, z1 - 6.4]] as const) f.solid(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 1, (k) => { pottedTree(k, x, z, 2.4, 0xe9e4d6, 0x3f7a34); for (let i = 0; i < 9; i++) k.add(new THREE.IcosahedronGeometry(0.09, 0), vcMat(0.6), 0xf4cc34, x + Math.cos(i * 2.4) * 0.95, 2.2 + ((i * 5) % 7) * 0.13, z + Math.sin(i * 2.4) * 0.95); });
  idlers(f, [[x1 - 4.6, TO_TABLE.z - 3.6, 1.4, 0x2f5676]]);
  f.finish('green-valley-table', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: TO_TABLE.z, width: TO_TABLE.half * 2 }]));
}
