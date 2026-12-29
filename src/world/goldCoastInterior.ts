import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { Kit, glowMat, vcMat } from './interiorKit';
import { idlers, patioTable, roomShell, screens, tv } from './loungeKit';
import { Fitout, carpet } from './newFloorKit';
import { uvTo, type Px } from './themedKit';
import { deskRow, dome, lids, openCeiling, vestibule, wayBoard, windows, type Oval } from './valleyRooms';
import { sportsbookCatalog } from './walkinFixtures';
import { cable, ceilRect, floorRect, gateOf, pottedPalm, type SignSheet } from './walkinKit';
import { BOWL, CASINO, DOOR, HALL, TO_BOWL, TO_CASINO } from '../realMap/goldCoastFacts.ts';
import './goldCoastCatalogs';

/*
 * The Gold Coast: a lobby of pale stone round a mosaic, a long desk of cherry wood before a screen of mirrors, candles on a wheel of bronze under a white oval; then the floor on
 * its red carpet of black angles and gold bows. Over the tables the middle rises two floors to a tray of gold panels between beams, with galleries down both sides, wooden rails,
 * small lattice windows and vines round the arches at its ends; beyond the galleries it is low, under pressed tin: the bar with its red stools, Ping Pang Pong under its lanterns,
 * the red counter of the Noodle Exchange, the race book, the bingo desk. West of it all the bowling center: sixteen of the seventy lanes.
 */
const NAME = 'Gold Coast';
const [CHERRY, DARK, HONEY] = [0x7a3a1e, 0x3a1c12, 0xb06a34];
const [CREAM, PLASTER, TAN] = [0xefe4cc, 0xdcbd8c, 0xc9a26a];
const [BRONZE, GOLD, LAMP] = [0x6e5228, 0xc79a42, 0xffdca0];
const RED = 0xb4302a;

const MID = TO_CASINO.x;
/** Half the width of the high middle, the ceiling beside it, the ledge its roof springs from, the flat part's half width and height. */
const [SIDE, LOW, SPRING, FLAT, TOP] = [9, 4.3, 7.3, 5.2, 10.05];

// ---- paint

/** Red, with black mazes of right angles in its fields and bows of gold across them. */
const bows = (): THREE.MeshStandardMaterial =>
  carpet('gold-coast-floor', '#8a1c1c', (g, S) => {
    for (let i = 0; i < 90; i++) { g.fillStyle = ['#7a1618', '#9c2622', '#a42c24', '#6e1416'][i % 4]; g.fillRect((i * 173) % S, (i * 97) % S, 30 + (i % 5) * 9, 5 + (i % 3) * 3); }
    const maze = (x: number, y: number, r: number, turn: number): void => {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.strokeStyle = '#31100f';
      g.lineWidth = 7;
      g.lineCap = 'butt';
      for (let q = 0; q < 4; q++) {
        g.rotate(Math.PI / 2);
        for (let i = 0; i < 4; i++) { const d = 9 + i * 14; g.beginPath(); g.moveTo(d, 4); g.lineTo(d, d); if (i % 2) g.lineTo(d - 12, d); else g.lineTo(4, d); g.stroke(); }
        g.strokeRect(r * 0.8, -4, r * 0.34, 8);
      }
      g.restore();
    };
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]] as const) maze(x * S, y * S, 74, Math.PI / 4);
    for (const [x, y] of [[0.75, 0.25], [0.25, 0.75]] as const) maze(x * S, y * S, 74, 0);
    // the bows: arcs that meet in points, a dark edge under each, a thin light line down its middle
    for (const [c, l] of [['#4a1614', 31], ['#b48a3a', 22], ['#d4ae5c', 5]] as const) {
      g.strokeStyle = c;
      g.lineWidth = l;
      for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
        for (const [x, y, r, a, e] of [[0, 0.5, 0.44, -1.2, 1.2], [1, 0.5, 0.44, Math.PI - 1.2, Math.PI + 1.2], [0.5, 0, 0.44, Math.PI / 2 - 1.2, Math.PI / 2 + 1.2], [0.5, 1, 0.44, -Math.PI / 2 - 1.2, -Math.PI / 2 + 1.2]] as const) { g.beginPath(); g.arc(x * S + dx, y * S + dy, r * S, a, e); g.stroke(); }
        g.beginPath(); g.arc(0.5 * S + dx, 0.5 * S + dy, 0.12 * S, 0, 7); g.stroke();
      }
    }
  });

/** Pale granite in squares. */
const granite = (): THREE.MeshStandardMaterial =>
  carpet('gold-coast-stone', '#cfc6b8', (g, S) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = ['#d3cabc', '#cbc2b3', '#d7cec1', '#c7beaf'][(i * 3 + j * 5) % 4]; g.fillRect((i * S) / 4 + 1, (j * S) / 4 + 1, S / 4 - 2, S / 4 - 2); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = ['rgba(120,104,90,0.3)', 'rgba(255,250,240,0.4)', 'rgba(90,76,66,0.22)'][i % 3]; g.fillRect((i * 197) % S, (i * 331) % S, 2, 2); }
  }, 0.55);

/** Sheets of pressed tin: a raised square in every one, beads round it. */
const tin = (): THREE.MeshStandardMaterial =>
  carpet('gold-coast-tin', '#c4b494', (g, S) => {
    const q = S / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (const [o, c] of [[-1.7, '#efe3c6'], [1.7, '#8a7a5c'], [0, '#c4b494']] as const) {
      g.strokeStyle = c;
      g.lineWidth = 3;
      for (const m of [5, 20, 38]) g.strokeRect(i * q + m + o, j * q + m + o, q - m * 2, q - m * 2);
      for (let k = 0; k < 8; k++) for (const [x, y] of [[k, 0], [k, 7], [0, k], [7, k]]) { g.fillStyle = c; g.beginPath(); g.arc(i * q + 15 + (x * (q - 30)) / 7 + o * 0.6, j * q + 15 + (y * (q - 30)) / 7 + o * 0.6, 2.4, 0, 7); g.fill(); }
    }
  });

const boards = (): THREE.MeshStandardMaterial =>
  carpet('gold-coast-boards', '#a8703c', (g, S) => {
    for (let r = 0; r < 12; r++) for (let i = -1; i < 3; i++) { g.fillStyle = ['#b27a44', '#a06a38', '#bb854e', '#965f30'][(r * 5 + i * 3 + 9) % 4]; g.fillRect((i * S) / 2 + ((r * 91) % (S / 2)) + 1, (r * S) / 12 + 1, S / 2 - 2, S / 12 - 2); }
    for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(70,36,14,0.2)'; g.fillRect((i * 83) % S, (i * 47) % S, 40 + (i % 5) * 16, 1.5); }
  }, 0.4);

/** Vinyl of the seventies: pale tiles, one here and there in red, blue or mustard. */
const vinyl = (): THREE.MeshStandardMaterial =>
  carpet('gold-coast-vinyl', '#cfcbbb', (g, S) => {
    const q = S / 8;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const n = (i * 29 + j * 53 + i * j * 7) % 23; g.fillStyle = n === 3 ? '#c4402c' : n === 11 ? '#2f4a94' : n === 17 ? '#cf9a34' : ['#d3cfc0', '#cbc7b6', '#d0ccbc'][n % 3]; g.fillRect(i * q + 0.6, j * q + 0.6, q - 1.2, q - 1.2); }
  }, 0.45);

type Draw2 = (g: CanvasRenderingContext2D, w: number, h: number) => void;
const back = (g: CanvasRenderingContext2D, w: number, h: number, c: string): void => { g.fillStyle = c; g.fillRect(0, 0, w, h); };

/** The mosaic in the middle of the lobby: a ring of dark and light stones, scrolls of red brown in a cross. */
const mosaic: Draw2 = (g, w) => {
  const c = w / 2;
  back(g, w, w, '#e6dcc6');
  g.translate(c, c);
  for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? '#7d4030' : '#d9b68c'; g.beginPath(); g.arc(0, 0, c - 3, (i / 40) * Math.PI * 2, ((i + 1) / 40) * Math.PI * 2); g.arc(0, 0, c * 0.83, ((i + 1) / 40) * Math.PI * 2, (i / 40) * Math.PI * 2, true); g.fill(); }
  g.fillStyle = '#efe6d2';
  g.beginPath(); g.arc(0, 0, c * 0.83, 0, 7); g.fill();
  g.lineCap = 'round';
  for (const [col, l] of [['#4c241c', 13], ['#9a5440', 8]] as const) {
    g.strokeStyle = col;
    g.lineWidth = l;
    g.beginPath(); g.arc(0, 0, c * 0.79, 0, 7); g.stroke();
    for (let q = 0; q < 4; q++) {
      g.save();
      g.rotate((q * Math.PI) / 2);
      g.beginPath(); g.moveTo(0, c * 0.2); g.lineTo(0, c * 0.7); g.stroke();
      for (const s of [-1, 1]) { g.beginPath(); for (let t = 0; t <= 18; t++) { const u = t / 18; const a = -1.9 + u * 5.2; const r = c * 0.23 * (1 - u * 0.75); g[t ? 'lineTo' : 'moveTo'](s * (c * 0.27 + Math.cos(a) * r), c * 0.42 + Math.sin(a) * r); } g.stroke(); }
      g.restore();
    }
  }
  for (let q = 0; q < 8; q++) { const a = (q / 8) * Math.PI * 2; g.fillStyle = q % 2 ? '#c98a54' : '#6a3226'; g.beginPath(); g.ellipse(Math.cos(a) * c * 0.17, Math.sin(a) * c * 0.17, c * 0.12, c * 0.055, a, 0, 7); g.fill(); }
  g.fillStyle = '#e2b878';
  g.beginPath(); g.arc(0, 0, c * 0.09, 0, 7); g.fill();
};

/** Small mirrors between crossed laths; `arch` puts the fan and the ring over them. */
const lattice = (arch: boolean): Draw2 => (g, w, h) => {
  const s = g.createLinearGradient(0, 0, w, h);
  for (const [t, c] of [[0, '#c9b892'], [0.35, '#6f624c'], [0.55, '#e8d8ae'], [1, '#8a7a5e']] as const) s.addColorStop(t, c);
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? 'rgba(255,236,180,0.4)' : 'rgba(50,30,20,0.3)'; g.fillRect((i * 67) % w, (i * 41) % h, 12 + (i % 4) * 9, 14 + (i % 3) * 13); }
  g.strokeStyle = '#6a3018';
  g.lineWidth = 7;
  if (arch) {
    const c = w / 2;
    g.fillStyle = '#7a3a1e';
    g.beginPath(); g.rect(0, 0, w, h * 0.5); g.arc(c, h * 0.46, c * 0.84, 0, Math.PI, true); g.fill('evenodd');
    for (let i = 1; i < 6; i++) { const a = (i / 6) * Math.PI; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.28, h * 0.46 - Math.sin(a) * c * 0.28); g.lineTo(c + Math.cos(a) * c * 0.84, h * 0.46 - Math.sin(a) * c * 0.84); g.stroke(); }
    for (const r of [0.28, 0.84]) { g.beginPath(); g.arc(c, h * 0.46, c * r, Math.PI, 0); g.stroke(); }
    g.fillRect(0, h * 0.46 - 6, w, 12);
    g.beginPath(); g.arc(c, h * 0.73, h * 0.17, 0, 7); g.stroke();
    for (const x of [0.3, 0.7]) { g.beginPath(); g.moveTo(w * x, h * 0.46); g.lineTo(w * x, h); g.stroke(); }
  } else for (let i = 0; i <= 3; i++) { g.beginPath(); g.moveTo((i * w) / 3, 0); g.lineTo((i * w) / 3, h); g.stroke(); }
  if (!arch) for (let j = 0; j <= 5; j++) { g.beginPath(); g.moveTo(0, (j * h) / 5); g.lineTo(w, (j * h) / 5); g.stroke(); }
};

/** An arch in the wall above: evening behind small panes. */
const niche: Draw2 = (g, w, h) => {
  back(g, w, h, '#d9b780');
  const c = w / 2;
  const arch = (r: number, y: number): void => { g.beginPath(); g.moveTo(c - r, h); g.lineTo(c - r, y); g.arc(c, y, r, Math.PI, 0); g.lineTo(c + r, h); g.closePath(); };
  g.fillStyle = '#f0e2c2';
  arch(c * 0.94, c * 0.98); g.fill();
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, '#c98a3a');
  s.addColorStop(1, '#7e4c22');
  g.fillStyle = s;
  arch(c * 0.8, c * 0.98); g.fill();
  g.save();
  arch(c * 0.8, c * 0.98); g.clip();
  g.strokeStyle = '#f0e6cc';
  g.lineWidth = 5;
  for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo((i * w) / 5, 0); g.lineTo((i * w) / 5, h); g.stroke(); }
  for (let y = c * 0.98; y < h; y += w / 5) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.restore();
};

const pane: Draw2 = (g, w, h) => {
  back(g, w, h, '#f2e8d0');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = ['#4a2c1a', '#6a4422', '#8a5c2c', '#3c2418'][(i * 3 + j * 7) % 4]; g.fillRect(8 + (i * (w - 16)) / 4 + 2, 8 + (j * (h - 16)) / 4 + 2, (w - 16) / 4 - 4, (h - 16) / 4 - 4); }
};

/** Pictures off the wall of the lobby, brown with age: the sign on an empty road, a man at the lanes, a hand of cards. */
const photo = (n: number): Draw2 => (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, '#b8a888');
  s.addColorStop(1, '#6a5a44');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#33281e';
  if (n === 0) { g.beginPath(); g.moveTo(0, h * 0.62); for (let i = 0; i <= 8; i++) g.lineTo((i * w) / 8, h * (0.56 - 0.1 * Math.abs(Math.sin(i * 1.9)))); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#9a8a6c'; g.beginPath(); g.moveTo(w * 0.42, h * 0.62); g.lineTo(w * 0.5, h * 0.62); g.lineTo(w * 0.86, h); g.lineTo(w * 0.2, h); g.fill(); g.fillStyle = '#1e1610'; g.fillRect(w * 0.7, h * 0.24, w * 0.04, h * 0.5); g.fillRect(w * 0.58, h * 0.16, w * 0.3, h * 0.2); g.fillStyle = '#e0d2ae'; g.fillRect(w * 0.6, h * 0.19, w * 0.26, h * 0.14); }
  if (n === 1) { g.fillStyle = '#cdbd9a'; g.beginPath(); g.moveTo(w * 0.42, h * 0.3); g.lineTo(w * 0.6, h * 0.3); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#251b13'; g.beginPath(); g.arc(w * 0.4, h * 0.34, h * 0.07, 0, 7); g.fill(); g.lineWidth = h * 0.09; g.lineCap = 'round'; g.strokeStyle = '#251b13'; for (const p of [[0.4, 0.42, 0.36, 0.64], [0.36, 0.64, 0.46, 0.86], [0.36, 0.64, 0.2, 0.84], [0.4, 0.45, 0.26, 0.36], [0.4, 0.45, 0.56, 0.6]]) { g.beginPath(); g.moveTo(w * p[0], h * p[1]); g.lineTo(w * p[2], h * p[3]); g.stroke(); } g.beginPath(); g.arc(w * 0.58, h * 0.66, h * 0.07, 0, 7); g.fill(); }
  if (n === 2) for (let i = 0; i < 5; i++) { g.save(); g.translate(w / 2, h * 1.05); g.rotate((i - 2) * 0.24); g.fillStyle = '#e8dcc0'; g.fillRect(-w * 0.1, -h * 0.78, w * 0.2, h * 0.5); g.fillStyle = i % 2 ? '#2a1e16' : '#7a3a28'; g.font = `bold ${h * 0.2}px Georgia, serif`; g.textAlign = 'center'; g.fillText('10JQKA'.slice(i ? i + 1 : 0, i + 2), 0, -h * 0.52); g.restore(); }
  g.strokeStyle = '#efe4cc';
  g.lineWidth = 9;
  g.strokeRect(4, 4, w - 8, h - 8);
};

const drape: Draw2 = (g, w, h) => {
  back(g, w, h, '#b02420');
  g.strokeStyle = '#e8b84a';
  g.lineWidth = 5;
  g.strokeRect(6, 6, w - 12, h - 12);
  for (let i = 0; i < 4; i++) { const y = h * (0.16 + i * 0.22); g.lineWidth = 6; g.beginPath(); g.arc(w / 2, y, w * 0.24, 0, 7); g.stroke(); g.fillStyle = '#e8b84a'; g.fillRect(w / 2 - 7, y - 7, 14, 14); for (const s of [-1, 1]) { g.lineWidth = 3; g.beginPath(); g.arc(w / 2 + s * w * 0.2, y + h * 0.11, w * 0.1, 0, Math.PI); g.stroke(); } }
};

const neon = (t: string, fg: string, edge: string, bg: string, font: string, size = 58): Draw2 => (g, w, h) => {
  back(g, w, h, bg);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.font = `bold ${size}px ${font}`;
  for (const [l, c, a] of [[15, edge, 0.5], [7, '#ffffff', 0.2]] as const) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = l; g.strokeText(t, w / 2, h * 0.54, w * 0.9); }
  g.globalAlpha = 1;
  g.fillStyle = fg;
  g.fillText(t, w / 2, h * 0.54, w * 0.9);
};
const SERIF = "'Rockwell Extra Bold', Rockwell, Georgia, serif";
const SCRIPT = "'Brush Script MT', 'Segoe Script', cursive";

// ---- pieces

/** Four corners, any way they lie. */
function sheet4(k: Kit, m: THREE.Material, c: number, p: readonly (readonly [number, number, number])[], both = false): void {
  const g = new THREE.BufferGeometry();
  const [a, b, d, e] = p;
  const idx = [a, b, d, a, d, e];
  g.setAttribute('position', new THREE.Float32BufferAttribute((both ? [...idx, a, d, b, a, e, d] : idx).flat(), 3));
  g.computeVertexNormals();
  k.add(g, m, c);
}

/** A wheel of bronze with candles in cups, scrolls under its rim, a second wheel over it when `tall`. */
function candles(k: Kit, x: number, y: number, z: number, r: number, cy: number, tall: boolean, n = 10): void {
  const metal = vcMat(0.4, 0.6);
  k.cyl(metal, BRONZE, x, (y + cy) / 2 + 0.2, z, 0.028, 0.028, cy - y - 0.4, 6);
  k.cyl(metal, BRONZE, x, y + 0.02, z, 0.13, 0.05, 0.5, 8);
  k.add(new THREE.SphereGeometry(0.12, 8, 6), metal, BRONZE, x, y - 0.3, z);
  for (const [q, rr, h, m] of tall ? ([[0, r, 0, n], [1, r * 0.56, 0.86, Math.round(n * 0.6)]] as const) : ([[0, r, 0, n]] as const)) {
    k.add(new THREE.TorusGeometry(rr * 0.94, 0.034, 4, 22).rotateX(Math.PI / 2), metal, BRONZE, x, y + h, z);
    k.add(new THREE.TorusGeometry(rr * 0.8, 0.024, 4, 20).rotateX(Math.PI / 2), metal, BRONZE, x, y + h - 0.3, z);
    k.add(new THREE.CylinderGeometry(rr * 0.92, rr * 0.8, 0.27, 22, 1, true), glowMat(), 0xb07a34, x, y + h - 0.15, z);
    for (let i = 0; i < m; i++) {
      const a = (i / m) * Math.PI * 2 + q * 0.2;
      k.at(x, y + h, z, -a, () => {
        k.box(metal, BRONZE, rr * 0.5, -0.02, 0, rr, 0.03, 0.03);
        k.add(new THREE.TorusGeometry(0.13, 0.017, 4, 9, 4.6), metal, BRONZE, rr - 0.05, -0.2, 0);
        k.add(new THREE.TorusGeometry(0.08, 0.015, 4, 8, 4.4), metal, BRONZE, rr * 0.62, 0.1, 0);
        k.cyl(metal, BRONZE, rr, 0.07, 0, 0.1, 0.04, 0.08, 8);
        k.cyl(glowMat(), 0xffe9c0, rr, 0.25, 0, 0.052, 0.052, 0.28, 8);
      });
    }
  }
}

/** A vine that hangs from a ledge, in the colors of October. */
function vine(k: Kit, x: number, y: number, z: number, w: number, sd: number): void {
  for (let i = 0; i < 46; i++) {
    const u = ((i * 37 + sd * 11) % 47) / 46 - 0.5;
    const d = Math.abs(((i * 23 + sd * 7) % 19) / 18) * (0.25 + 1.1 * Math.abs(u) * 1.6);
    k.add(new THREE.TetrahedronGeometry(0.13 + (i % 4) * 0.025).scale(1, 0.7, 0.35), vcMat(0.8), [0xa4461c, 0x7a6a24, 0xc06a22, 0x5c6a2c, 0x8a2c18, 0xb88a34][(i * 5 + sd) % 6], x + u * w, y - d + (i % 3) * 0.05, z + 0.08 + (i % 5) * 0.05, i, i * 0.7, i * 1.3);
  }
  for (let i = 0; i < 5; i++) k.box(vcMat(0.9), 0x5a4228, x + (i / 4 - 0.5) * w * 0.86, y - 0.1 - (i % 2) * 0.12, z + 0.06, w * 0.26, 0.025, 0.025, 0, 0, i % 2 ? 0.35 : -0.35);
}

/** A framed thing on a wall. */
function framed(k: Kit, sheet: SignSheet, px: Px, x: number, y: number, z: number, rot: number, w: number, h: number, wood = DARK): void {
  k.at(x, y, z, rot, () => {
    for (const s of [-1, 1]) { k.box(vcMat(0.4), wood, s * (w / 2 + 0.05), 0, 0.03, 0.13, h + 0.23, 0.09); k.box(vcMat(0.4), wood, 0, s * (h / 2 + 0.05), 0.03, w + 0.23, 0.13, 0.09); }
    sheet.quad(k, px, 0, 0, 0.03, w, h, 0, 0xd8d0c4, true);
  });
}

// ---------------------------------------------------------------- the lobby

export function buildGoldCoastHall(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = HALL;
  const mz = (z0 + z1) / 2;
  roomShell(b, { name: 'Gold Coast Casino Lobby', ...HALL, open: ['north'], openings: [{ side: 'south', at: DOOR.x, width: DOOR.half * 2, h: DOOR.h }], floor: granite(), tile: 3.6, wall: 0xe4cfa4, base: CHERRY, baseH: 0.34, trim: CREAM, ceiling: 0xf0e8d6, cans: 60, can: LAMP, lamp: 0xffe2b4, power: 15 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  const round = f.sheet.add(420, 420, mosaic);
  const [screen, fan] = [f.sheet.add(180, 240, lattice(false)), f.sheet.add(250, 240, lattice(true))];
  const word = f.sheet.text(320, 76, 'CASINO', '#ffe6a4', '#6a2418', SERIF);
  const photos = [0, 1, 2].map((n) => f.sheet.add(220, 160, photo(n)));
  const [tv0] = screens(f, 1);
  const D = { x: x0 + 2.1, z: mz, w: 11.6 };
  f.desk(D.x, D.z, Math.PI / 2, D.w, { body: DARK, top: 0xb8ac98, line: LAMP, back: 0xe4cfa4, shirt: 0xf4f0e4, vest: 0x5a1e1a }, { text: 'FRONT DESK', sub: 'KEYS  •  MAPS  •  TEE TIMES FOR CATS', fg: '#ffe6a4', bg: '#6a2418', family: SERIF });
  f.shop(x1 - 0.5, mz + 1.4, -Math.PI / 2, 7.4, 3.5, CHERRY, { text: 'GIFTS & SUNDRIES', fg: '#ffe6a4', bg: '#6a2418' }, 'gc-gifts', 'Gold Coast Gifts', 'a chocolate doubloon, a seashell, a bowling shirt');
  const ring: Oval = { x: MID, z: mz - 0.2, rx: 6.6, rz: 4.7 };
  lids(b, x0, x1, z0, z1, 4.62, [ring]);
  f.draw((k) => {
    vestibule(b, k, DOOR, z1, { wall: 0xe0d2b4, frame: BRONZE, mat: 0x6a2418 }, true);
    openCeiling(k, x0 + 0.4, x1 - 0.4, z0, z1 - 0.4, 4.62, [ring], 0xf2ead8);
    dome(k, ring, 4.62, 0.04, { boards: [0xf6f0e2, 0xf4eddd, 0xf7f1e4], cove: 0xffe0a4, edge: CREAM }, 14);
    k.box(vcMat(0.7), CREAM, MID, 5, z0 + 0.2, x1 - x0 - 0.8, 1, 0.4);
    for (const x of [x0 + 2.4, x0 + 5, x1 - 5, x1 - 2.4]) for (const z of [z0 + 1.6, z1 - 1.8]) k.can(x, 4.6, z, 0.12, 0xfff0d0);
    candles(k, MID, 3.62, ring.z, 1.5, 5.5, false, 12);
    // the two floors meet on a sill of dark wood
    floorRect(k, vcMat(0.5), MID - TO_CASINO.half, MID + TO_CASINO.half, CASINO.z1 - 0.7, z0 + 0.2, 0.034, 4, DARK);
  });
  f.draw((k, _p, sheet) => {
    const g = new THREE.CircleGeometry(2.9, 44).rotateX(-Math.PI / 2);
    uvTo(g, round, sheet.size);
    k.add(g, sheet.lit(0.45), 0xffffff, MID, 0.044, ring.z);
    k.at(D.x, 0, D.z, Math.PI / 2, () => {
      // its front in panels of lighter wood, granite on top, lamps with green shades
      for (let i = 0; i < 10; i++) { const u = -D.w / 2 + 0.58 + i * ((D.w - 1.16) / 9); for (let q = 0; q < 4; q++) k.box(vcMat(0.4), q % 3 ? 0xa85c2a : 0x94491f, u + (q % 2 ? 0.22 : -0.22), 0.44 + (q > 1 ? 0.36 : 0), 0.415, 0.43, 0.35, 0.02); for (const y of [0.24, 1]) k.box(vcMat(0.4), CHERRY, u, y, 0.42, 1.02, 0.05, 0.04); }
      for (const u of [-4.3, -1.5, 1.5, 4.3]) { k.cyl(vcMat(0.3, 0.7), GOLD, u, 1.22, 0.28, 0.09, 0.11, 0.03, 10); k.cyl(vcMat(0.3, 0.7), GOLD, u, 1.42, 0.28, 0.014, 0.014, 0.4, 6); k.add(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), vcMat(0.3), 0x2a7a4a, u, 1.6, 0.28); k.box(glowMat(), 0xffe6a0, u, 1.595, 0.28, 0.26, 0.012, 0.12); }
      // the screen: panes of mirror between shutters, a taller arch in the middle
      k.box(vcMat(0.45), CHERRY, 0, 0.6, -1.26, 9.4, 1.2, 0.14);
      for (const s of [-1, 1]) {
        sheet.quad(k, screen, s * 2.1, 2.2, -1.2, 1.5, 2);
        sheet.quad(k, screen, s * 4, 2.2, -1.2, 1.1, 2);
        for (let j = 0; j < 14; j++) k.box(vcMat(0.5), j % 2 ? 0x8e4824 : CHERRY, s * 3.15, 1.28 + j * 0.143, -1.2, 0.56, 0.12, 0.06, 0, 0.4);
        for (const u of [1.28, 2.88, 3.42, 4.62]) k.box(vcMat(0.45), CHERRY, s * u, 2.2, -1.2, 0.12, 2.1, 0.16);
        k.box(vcMat(0.45), CHERRY, s * 2.96, 3.28, -1.18, 3.5, 0.18, 0.24);
      }
      sheet.quad(k, fan, 0, 2.5, -1.14, 2.44, 2.5);
      k.box(vcMat(0.45), CHERRY, 0, 3.84, -1.12, 2.8, 0.2, 0.34);
      for (const s of [-1, 1]) k.box(vcMat(0.45), CHERRY, s * 1.3, 2.5, -1.12, 0.14, 2.6, 0.2);
      // flowers at both its ends
      for (const s of [-1, 1]) { k.box(vcMat(0.5), CREAM, s * 5.3, 1.5, -1.1, 0.5, 0.1, 0.4); for (let i = 0; i < 20; i++) { const a = i * 2.4; const r = 0.09 + (i % 6) * 0.055; k.add(new THREE.IcosahedronGeometry(0.075, 0), vcMat(0.8), [0xc23a5a, 0x7a2a5a, 0xe8c070, 0x3f6a34, 0xd86a4a][i % 5], s * 5.3 + Math.cos(a) * r, 1.86 + (i % 7) * 0.085, -1.06 + Math.sin(a) * r * 0.6); } }
    });
    tv(k, sheet, tv0, x0 + 0.48, 3.3, D.z + D.w / 2 + 0.7, 1.3, Math.PI / 2);
    // the way on: the word on a cherry board
    k.at(MID, 4.72, z0 + 0.42, 0, () => { k.box(vcMat(0.4), CHERRY, 0, 0, 0, 5, 1.1, 0.12); sheet.quad(k, word, 0, 0, 0.07, 4.3, 0.96); });
    k.at(MID, 4.72, z0 - 0.01, Math.PI, () => { k.box(vcMat(0.6), CREAM, 0, 0.1, -0.1, 10, 1, 0.1); });
    for (const [i, [x, rot]] of ([[x0 + 5.2, Math.PI], [x0 + 8.2, Math.PI], [x1 - 6, Math.PI]] as const).entries()) framed(k, sheet, photos[i], x, 2.1, z1 - 0.42, rot, 1.6, 1.16);
  });
  for (const s of [-1, 1]) f.solid(MID + s * 8.4 - 0.7, MID + s * 8.4 + 0.7, z0 + 0.05, z0 + 0.5, 0.9, (k) => { k.box(vcMat(0.4), CHERRY, MID + s * 8.4, 0.44, z0 + 0.27, 1.36, 0.88, 0.4); for (const u of [-0.32, 0.32]) k.box(vcMat(0.4), 0xa85c2a, MID + s * 8.4 + u, 0.46, z0 + 0.48, 0.5, 0.56, 0.02); });
  for (const [x, z] of [[x0 + 1.1, z1 - 1.2], [x1 - 1.1, z1 - 1.2], [x1 - 1.1, z0 + 1.2]] as const) f.solid(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 1.2, (k) => pottedPalm(k, x, z, 2.9, 0x8a5a3a));
  f.chair(x1 - 3.1, z0 + 2, -Math.PI / 2, 0xa84434, DARK, true);
  f.chair(x1 - 3.1, z0 + 3.8, -Math.PI / 2, 0xa84434, DARK);
  f.lowTable(x1 - 1.9, z0 + 2.9, 0x8a4a26, BRONZE);
  idlers(f, [[x0 + 4.6, mz + 1.6, -1.6, 0x3a6ad8], [x0 + 5.2, mz + 2.6, -2.2, 0xf2f2f2], [x1 - 3.4, mz + 3.4, 1.4, 0x8a3ad8]]);
  f.finish('gold-coast-hall', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: DOOR.x, width: DOOR.half * 2 }, { side: 'north', at: TO_CASINO.x, width: TO_CASINO.half * 2 }]));
}

// ---------------------------------------------------------------- the floor

const ROWS = [-185.4, -191.9, -198.4];
const TABLES = [-1, 1].flatMap((s) => ROWS.flatMap((z, i) => [
  { game: i === 1 ? (s > 0 ? 'craps' : 'roulette') : 'blackjack', x: MID + s * 6, z, rot: (-s * Math.PI) / 2 } as const,
  { game: i === 2 ? (s > 0 ? 'roulette' : 'craps') : 'blackjack', x: MID + s * 12.2, z, rot: (s * Math.PI) / 2 } as const,
]));
const BAR = { x: -1760.8, z: -197.4, w: 12.6, d: 5 };
const PONG = { x0: -1761.6, z0: -186.4, z: -179.2 };
const NOODLE = { z: -214.6 };

export function buildGoldCoastCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const f = new Fitout(b, NAME, [1024, 1280]);
  const px = screens(f, 5);
  const [arch, small, banner] = [f.sheet.add(200, 260, niche), f.sheet.add(90, 90, pane), f.sheet.add(110, 330, drape)];
  const photos = [0, 1, 2].map((n) => f.sheet.add(180, 130, photo(n)));
  const lanes = f.sheet.add(470, 96, neon('BOWLING CENTER', '#ffe0a0', '#ff7a2a', '#3a1210', SERIF, 48));
  const name = f.sheet.add(400, 96, neon('Gold Coast', '#fff0c0', '#ffb030', '#6a1c14', SCRIPT, 66));
  const pong = f.sheet.add(440, 96, neon('PING PANG PONG', '#ffd8a0', '#ff4a2a', '#1c1210', SERIF, 46));
  const noodle = f.sheet.add(440, 96, neon('NOODLE EXCHANGE', '#ffffff', '#ffc060', '#a81c12', "'Arial Black', Impact, sans-serif", 40));
  const race = f.sheet.text(440, 70, 'RACE BOOK', '#ffe6a4', '#4a1a14', SERIF);

  // ---- the counters
  const HINT = 'an old fashioned, a draft in a frozen glass, coffee';
  f.bar(BAR.x, BAR.z, BAR.w, BAR.d, { top: 0xa89c88, front: HONEY, trim: CHERRY, stool: RED, glow: 0xffc870, bartender: [0x17181c, 0x5a1e1a] }, 'gc-bar', 'The Casino Bar (Gold Coast)', HINT, 23);
  b.shopSpots.push({ kind: 'bar', catalog: 'gc-bar', position: new THREE.Vector3(BAR.x - BAR.w / 2 + 1, 0, BAR.z - BAR.d / 2 - 1.3), end: new THREE.Vector3(BAR.x + BAR.w / 2 - 1, 0, BAR.z - BAR.d / 2 - 1.3), radius: 2, label: 'The Casino Bar (Gold Coast)', hint: HINT });
  f.food(x1 - 1.06, PONG.z, -Math.PI / 2, 9.6, 3.7, 0x1e1512, { text: 'PING PANG PONG', fg: '#ffd8a0', bg: '#1c1210', family: SERIF, sub: 'DIM SUM  •  WHOLE FISH  •  ROAST DUCK' }, 'gc-pingpang', 'Ping Pang Pong (Gold Coast)', 'siu mai, a whole steamed fish, half a duck', 0xffc070, [0xe8d8b0, 0xb03020], { shirt: 0xf4f0e4, vest: 0x1c1a1a });
  f.food(x1 - 1.06, NOODLE.z, -Math.PI / 2, 9, 3.7, 0xc0301c, { text: 'NOODLE EXCHANGE', fg: '#ffffff', bg: '#a81c12', sub: 'WONTON  •  CHOW FUN  •  CONGEE' }, 'gc-noodle', 'Noodle Exchange (Gold Coast)', 'wonton noodle soup, beef chow fun, milk tea', 0xffd090, [0xf0e0b8, 0x4a7a3a], { shirt: 0x1c1a1a, vest: 0xb4302a });
  const DESK = { wood: CHERRY, top: 0xa89c88, trim: GOLD, glow: LAMP, shirt: 0xf4f0e4, vest: 0x5a1e1a };
  windows(f, x0 + 0.46, -181.6, Math.PI / 2, 8.6, DESK, { text: 'RACE & SPORTS', sub: 'BETS AND TICKETS', fg: '#ffe6a4', bg: '#4a1a14' }, { catalog: sportsbookCatalog(NAME), label: `${NAME} Sportsbook`, hint: 'a betting slip, a parlay card, wings' }, 3.4);
  windows(f, x0 + 0.46, -211, Math.PI / 2, 8.6, { ...DESK, vest: 0x5a2a7a }, { text: 'BINGO', sub: 'SIX SESSIONS A DAY  •  UPSTAIRS', fg: '#fff0b0', bg: '#4a2470' }, { catalog: 'gc-bingo', label: 'Gold Coast Bingo Desk', hint: 'a purple dauber, a lucky troll, nachos' }, 3.4);

  buildCasinoFloor(b, {
    id: 'gold-coast',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'south', at: TO_CASINO.x, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'west', at: TO_BOWL.z, width: TO_BOWL.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', plain: true, ceilingY: h - 0.2, trim: GOLD, cove: LAMP, wainscot: CHERRY, upperWall: PLASTER, seat: 0xa88a5a, slotThemes: [1, 5, 2, 0, 6, 3],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.6,
      wallFixtures: [{ kind: 'cage', side: 'north', u: MID, w: 11 }, { kind: 'atm', side: 'north', u: MID - 9.6 }],
      paths: [[MID - 2.6, MID + 2.6, z0 + 0.6, z1 - 0.6], [MID - SIDE, MID + SIDE, z0 + 2, z0 + 6.4], [x0 + 17.4, PONG.x0 - 0.6, -179.6, -175], [x0 + 2.4, x1 - 2.4, -207, -203], [x0 + 0.6, MID - 15.4, TO_BOWL.z - 3.4, TO_BOWL.z + 3.4], [MID + 15, MID + 18.4, z0 + 2, z1 - 2], [MID - 18.4, MID - 15, z0 + 2, z1 - 2], [x1 - 5.4, x1 - 2.6, -208, -187.6], [MID + 15, x1 - 2, -193, -188]],
      keepOut: [...[-1, 1].map((s): [number, number, number, number] => [MID + s * 9.1 - 6.4, MID + s * 9.1 + 6.4, -202.6, -181.4]), [BAR.x - 7.6, BAR.x + 7.6, BAR.z - 4.8, BAR.z + 4.8], [PONG.x0 - 0.8, x1, PONG.z0 - 0.8, z1], [x1 - 8, x1, -220.4, -208.8], [x0, x0 + 17.4, -187.4, z1], [x0, x0 + 4.4, -216.6, -205.6]],
    },
    carpet: ['#8a1c1c', '#b48a3a', '#31100f'],
    carpetMap: { map: bows().map!.clone(), metres: 5.4 },
    wall: PLASTER,
    ceiling: 0x6a4a28,
    light: 0xffce90,
    lamp: 34,
    slots: { accent: '#ffb84a', topper: 0xe0a040, rows: [
      { x: MID - 6.1, z: -211.6, count: 6, along: 'z', facing: Math.PI / 2 },
      { x: MID + 6.1, z: -211.6, count: 6, along: 'z', facing: -Math.PI / 2 },
    ] },
    slotLabel: 'Gold Coast Slots',
    tables: TABLES.map((t) => ({ ...t, label: `Gold Coast ${t.game[0].toUpperCase()}${t.game.slice(1)}` })),
    felt: 0x9a3a34,
    guard: { kick: [DOOR.x, DOOR.z + 6] },
    pickups: [{ x: x1 - 6.2, y: 1.12, z: NOODLE.z + 3.4, amount: 5, label: 'Noodle Exchange Pack' }],
    tourists: [
      { pts: [[MID, z1 - 2], [MID, -205], [MID + 16.7, -205], [MID + 16.7, -177.4], [MID, -177.4]], prop: 'yard-drink' },
      { pts: [[MID - 16.7, -218], [MID - 16.7, -194], [x0 + 2, -194], [MID - 16.7, -194], [MID - 16.7, -205], [MID, -205], [MID - 16.7, -205]], prop: 'bag' },
    ],
  });

  // ---- the ceilings
  const [W0, W1] = [MID - SIDE, MID + SIDE];
  const [cz, long] = [(z0 + z1) / 2, z1 - z0 - 0.8];
  lids(b, x0, W0, z0, z1, LOW, []);
  lids(b, W1, x1, z0, z1, LOW, []);
  f.draw((k) => {
    for (const [a, c] of [[x0 + 0.4, W0], [W1, x1 - 0.4]] as const) {
      ceilRect(k, tin(), a, c, z0 + 0.4, z1 - 0.4, LOW, 3.4, 0xd2c09c);
      for (let x = a + 1.8; x < c - 0.8; x += 3.5) for (let z = z0 + 2; z < z1 - 1; z += 3.4) if (Math.abs(x - BAR.x) > 7 || Math.abs(z - BAR.z) > 3.4) k.can(x, LOW - 0.02, z, 0.13, 0xffecc4);
    }
    // the tray: slopes of gold from a lit ledge, a flat of deeper gold, beams both ways
    const [lo, hi, mid] = [0xe0a23c, 0xb87a26, 0xa86c20];
    const paint = (p: readonly (readonly [number, number, number])[], c0: number, c1: number): void => {
      const g = new THREE.BufferGeometry();
      const [q, r] = [new THREE.Color(c0), new THREE.Color(c1)];
      const o = [0, 2, 1, 0, 3, 2];
      g.setAttribute('position', new THREE.Float32BufferAttribute(o.flatMap((i) => [...p[i]]), 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(o.flatMap((i) => (i < 2 ? q.toArray() : r.toArray())), 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2));
      g.computeVertexNormals();
      k.painted(g, glowMat(), 0, 0, 0);
    };
    const [za, zb] = [z0 + 0.4, z1 - 0.4];
    paint([[W0, SPRING + 0.1, za], [W0, SPRING + 0.1, zb], [MID - FLAT, TOP, zb], [MID - FLAT, TOP, za]], lo, hi);
    paint([[W1, SPRING + 0.1, zb], [W1, SPRING + 0.1, za], [MID + FLAT, TOP, za], [MID + FLAT, TOP, zb]], lo, hi);
    paint([[MID - FLAT, TOP, za], [MID - FLAT, TOP, zb], [MID, TOP, zb], [MID, TOP, za]], hi, mid);
    paint([[MID + FLAT, TOP, zb], [MID + FLAT, TOP, za], [MID, TOP, za], [MID, TOP, zb]], hi, mid);
    const [run, rise] = [SIDE - FLAT, TOP - SPRING - 0.1];
    const [slant, tilt] = [Math.hypot(run, rise), Math.atan2(rise, run)];
    const beam = vcMat(0.6);
    for (const u of [-FLAT, -FLAT / 3, FLAT / 3, FLAT]) k.box(beam, CREAM, MID + u, TOP - 0.14, cz, 0.44, 0.34, long);
    for (const s of [-1, 1]) k.box(beam, CREAM, MID + s * (FLAT + run / 2), SPRING + 0.1 + rise / 2 - 0.08, cz, 0.36, 0.26, long, 0, 0, -s * tilt);
    const n = 18;
    for (let i = 0; i <= n; i++) {
      const z = za + (i * long) / n;
      const wide = i % 3 ? 0.3 : 0.52;
      k.box(beam, CREAM, MID, TOP - 0.18, z, FLAT * 2, 0.4, wide);
      for (const s of [-1, 1]) k.box(beam, CREAM, MID + s * (FLAT + run / 2), SPRING + 0.1 + rise / 2 - 0.12, z, slant, 0.34, wide, 0, 0, -s * tilt);
      if (i < n && i % 2) for (const u of [-FLAT * 0.66, 0, FLAT * 0.66]) k.can(MID + u, TOP - 0.02, z + long / n / 2, 0.12, 0xfff0d0);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) candles(k, MID + s * 4.4, 6.5, z0 + 8.4 + i * 12.2, 1.05, TOP - 0.3, true);
  });

  // ---- the galleries: a cornice, a rail of turned wood, small windows between pilasters
  const bays = 8;
  const bay = long / bays;
  for (const s of [-1, 1]) for (let part = 0; part < 2; part++) f.draw((k, _p, sheet) => k.at(MID + s * SIDE, 0, cz, (-s * Math.PI) / 2, () => {
    if (!part) {
      k.box(vcMat(0.8), PLASTER, 0, (LOW + SPRING) / 2 + 0.1, -0.16, long, SPRING - LOW + 0.3, 0.3);
      // the edge over the low part, and its dentils
      k.box(vcMat(0.6), CREAM, 0, LOW + 0.16, 0.1, long, 0.42, 0.3);
      k.box(vcMat(0.6), CREAM, 0, LOW + 0.5, 0.2, long, 0.16, 0.54);
      k.box(glowMat(), LAMP, 0, LOW - 0.03, 0.05, long, 0.03, 0.12);
      for (let i = 0; i < 88; i++) k.box(vcMat(0.6), CREAM, -long / 2 + (i + 0.5) * (long / 88), LOW + 0.36, 0.3, 0.22, 0.14, 0.14);
      // the ledge the roof springs from
      k.box(vcMat(0.6), CREAM, 0, SPRING - 0.1, 0.14, long, 0.22, 0.42);
      k.box(vcMat(0.6), CREAM, 0, SPRING + 0.08, 0.24, long, 0.14, 0.62);
      k.box(glowMat(), 0xffcf78, 0, SPRING + 0.17, 0.2, long, 0.03, 0.24);
      return;
    }
    k.box(vcMat(0.5), HONEY, 0, 5.72, 0.34, long, 0.1, 0.16);
    k.box(vcMat(0.5), HONEY, 0, 4.98, 0.34, long, 0.08, 0.12);
    const rails = 132;
    for (let i = 0; i < rails; i++) k.box(vcMat(0.5), i % 2 ? 0x8a4a24 : HONEY, -long / 2 + (i + 0.5) * (long / rails), 5.34, 0.34, 0.07, 0.68, 0.07);
    for (let i = 0; i <= bays; i++) {
      const u = -long / 2 + i * bay;
      k.box(vcMat(0.7), CREAM, u, (LOW + SPRING) / 2 + 0.2, 0.18, 0.62, SPRING - LOW - 0.5, 0.56);
      k.box(vcMat(0.6), CREAM, u, SPRING - 0.34, 0.24, 0.82, 0.24, 0.7);
      k.box(vcMat(0.6), TAN, u, 5.9, 0.47, 0.34, 1.6, 0.03);
      if (i < bays) for (const q of [-0.26, 0.26]) { sheet.quad(k, small, u + bay * (0.5 + q), 6.42, 0.012, 0.92, 0.92); k.box(vcMat(0.6), CREAM, u + bay * (0.5 + q), 5.92, 0.05, 1.16, 0.1, 0.12); k.box(vcMat(0.6), CREAM, u + bay * (0.5 + q), 6.92, 0.05, 1.16, 0.1, 0.1); }
      if (i < bays && (i + (s > 0 ? 1 : 0)) % 3 === 1) vine(k, u + bay / 2, 5.8, 0.4, 2.6, i + 3 * s + 5);
    }
  }));
  // both its ends: two arches with evening behind them, a balcony and a vine at each, the name at the one, the cashier under the other
  f.draw((k, _p, sheet) => {
    for (const [z, rot] of [[z0 + 0.72, 0], [z1 - 0.72, Math.PI]] as const) k.at(MID, 0, z, rot, () => {
      k.box(vcMat(0.8), PLASTER, 0, (LOW + SPRING) / 2, 0, SIDE * 2, SPRING - LOW, 0.2);
      sheet4(k, vcMat(0.8), PLASTER, [[-SIDE, SPRING, 0.1], [SIDE, SPRING, 0.1], [FLAT, TOP, 0.1], [-FLAT, TOP, 0.1]]);
      k.box(vcMat(0.6), CREAM, 0, LOW + 0.06, 0.3, SIDE * 2, 0.5, 0.6);
      k.box(glowMat(), LAMP, 0, LOW - 0.2, 0.3, SIDE * 2, 0.03, 0.4);
      for (const s of [-1, 1]) {
        sheet.quad(k, arch, s * 3, 7.3, 0.115, 2.5, 3.3);
        k.box(vcMat(0.6), CREAM, s * 3, 5.6, 0.4, 3, 0.14, 0.7);
        for (let i = 0; i < 12; i++) k.box(vcMat(0.4, 0.5), 0x3a2a1c, s * 3 - 1.4 + i * 0.255, 5.98, 0.7, 0.03, 0.66, 0.03);
        k.box(vcMat(0.4, 0.5), 0x3a2a1c, s * 3, 6.32, 0.7, 2.9, 0.05, 0.05);
        vine(k, s * 3, 6.3, 0.62, 3.2, s + 4);
        vine(k, s * 4.6, 8.4, 0.12, 1.6, s + 7);
        for (const q of [-0.2, 0.2]) sheet.quad(k, small, s * 6.9, 6.3 + (q > 0 ? 0 : -1.15), 0.115, 0.92, 0.92);
        k.box(vcMat(0.6), CREAM, s * 5.3, (LOW + TOP) / 2 - 0.4, 0.2, 0.44, TOP - LOW - 1.6, 0.24);
      }
      k.box(vcMat(0.6), CREAM, 0, (LOW + TOP) / 2, 0.2, 0.5, TOP - LOW - 0.2, 0.24);
      if (rot) { k.box(vcMat(0.4), CHERRY, 0, LOW + 0.2, 0.66, 4.8, 1.16, 0.1); sheet.quad(k, name, 0, LOW + 0.2, 0.72, 4.4, 1.04); }
      for (const s of [-1, 1]) tv(k, sheet, px[s > 0 ? 1 : 2], s * 6.8, 3.36, 0.42, 1.9, 0);
    });
    // red cloths with coins on them between the lamps, screens over the pits
    for (const [i, z] of [-216, -204, -192, -180].entries()) k.at(MID, 0, z, 0, () => {
      for (const r of [0, Math.PI]) k.at(0, 0, 0, r, () => sheet.quad(k, banner, 0, 7.5, 0.02, 1, 3, 0, i % 2 ? 0xc8bca8 : 0xd8ccb8));
      for (const y of [5.98, 9.02]) k.box(vcMat(0.35, 0.7), GOLD, 0, y, 0, 1.2, 0.06, 0.06);
      for (const u of [-0.5, 0.5]) cable(k, u, 9.04, 0, TOP - 0.3, 0x4a4238);
    });
    for (const s of [-1, 1]) for (const z of [-188.6, -195.2]) { tv(k, sheet, px[z < -190 ? 3 : 0], MID + s * 8.5, 3.6, z, 1.7, (-s * Math.PI) / 2); k.box(vcMat(0.4, 0.5), 0x2a2420, MID + s * 8.66, 4.1, z, 0.06, 0.5, 0.06); }
  });
  // piers between the tables, cherry wood below and plaster above
  for (const s of [-1, 1]) for (const z of [z0 + 6.8, -207.6, -195.15, -188.65, -181.2]) f.solid(MID + s * SIDE - 0.42, MID + s * SIDE + 0.42, z - 0.42, z + 0.42, LOW, (k) => {
    const x = MID + s * SIDE;
    k.box(vcMat(0.45), CHERRY, x, 0.62, z, 0.84, 1.24, 0.84);
    k.box(vcMat(0.45), DARK, x, 0.09, z, 0.94, 0.18, 0.94);
    k.box(vcMat(0.35, 0.7), GOLD, x, 1.27, z, 0.9, 0.06, 0.9);
    k.box(vcMat(0.7), PLASTER, x, 2.6, z, 0.7, 2.7, 0.7);
    k.box(vcMat(0.6), CREAM, x, 3.86, z, 0.86, 0.14, 0.86);
    k.box(vcMat(0.6), CREAM, x, 4.12, z, 1.06, 0.36, 1.06);
    for (const [u, v, r] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]] as const) k.at(x + u * 0.43, 0.66, z + v * 0.43, r, () => k.box(vcMat(0.45), HONEY, 0, 0, 0, 0.52, 0.78, 0.02));
  });

  // ---- the bar: a roof in steps, gold light over every one, four screens that lean out, pale stone round its foot
  f.draw((k, _p, sheet) => {
    floorRect(k, granite(), BAR.x - BAR.w / 2 - 2.6, BAR.x + BAR.w / 2 + 2.6, BAR.z - BAR.d / 2 - 2.5, BAR.z + BAR.d / 2 + 2.5, 0.036, 3.6, 0xd8c4a0);
    for (const [out, y, t, c] of [[0.3, 3.5, 0.34, DARK], [0.72, 3.84, 0.22, 0x4a2618], [1.16, 4.08, 0.2, 0x5a3020]] as const) {
      k.box(vcMat(0.45), c, BAR.x, y, BAR.z, BAR.w + out * 2, t, BAR.d + out * 2);
      k.box(glowMat(), 0xe89a34, BAR.x, y + t / 2 + 0.012, BAR.z, BAR.w + out * 2 + 0.3, 0.02, BAR.d + out * 2 + 0.3);
    }
    for (let i = 0; i < 7; i++) for (const v of [-1.7, 1.7]) k.can(BAR.x - BAR.w / 2 + 1 + i * ((BAR.w - 2) / 6), 3.32, BAR.z + v, 0.1, 0xffe0a0);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.at(BAR.x - 4.2 + i * 2.8, 3, BAR.z + s * 0.9, s > 0 ? 0 : Math.PI, () => { k.box(vcMat(0.4), DARK, 0, 0.3, -0.2, 0.1, 0.4, 0.1); tv(k, sheet, px[(i + (s > 0 ? 0 : 2)) % 5], 0, 0, 0, 1.5, 0); });
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(vcMat(0.45), CHERRY, BAR.x + s * (BAR.w / 2 - 0.35), 2.24, BAR.z + t * (BAR.d / 2 - 0.35), 0.34, 2.2, 0.34);
  });

  // ---- Ping Pang Pong: a floor of boards behind screens of black lattice, lanterns in a cloud over the tables
  const [px0, pz0] = [PONG.x0, PONG.z0];
  f.draw((k, _p, sheet) => {
    floorRect(k, boards(), px0, x1 - 0.4, pz0, z1 - 0.4, 0.036, 3, 0xc89868);
    for (const [x, y, z, r, l] of [[(px0 + x1) / 2, 3.98, pz0, 0, x1 - px0], [px0, 3.98, (pz0 + z1) / 2, Math.PI / 2, z1 - pz0]] as const) k.box(vcMat(0.5), 0x1e1512, x, y, z, l, 0.6, 0.24, r);
    k.at(px0 - 0.13, 3.98, PONG.z, -Math.PI / 2, () => { k.box(vcMat(0.5), 0x1e1512, 0, 0, 0, 5.2, 1, 0.14); sheet.quad(k, pong, 0, 0, 0.08, 4.4, 0.92); });
    const lantern = (x: number, y: number, z: number, i: number): void => {
      const [c, r] = [[0xd8361e, 0xf4e2b4, 0xe8502a, 0xf0d8a8][i % 4], 0.2 + (i % 3) * 0.03];
      k.cyl(glowMat(), c, x, y + 0.13, z, r, r * 0.78, 0.26, 8);
      k.cyl(glowMat(), c, x, y - 0.13, z, r * 0.78, r * 1.06, 0.26, 8);
      for (const [q, t] of [[0.28, r * 1.02], [-0.28, r * 1.08]] as const) k.cyl(vcMat(0.5), 0x1e1512, x, y + q, z, t, t, 0.045, 8);
      k.cyl(vcMat(0.5), 0x1e1512, x, (y + 0.3 + LOW) / 2, z, 0.012, 0.012, LOW - y - 0.3, 4);
    };
    let n = 0;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if ((i * 7 + j * 3) % 4) lantern(px0 + 2 + i * 1.32 + (j % 2) * 0.5, 3.32 + ((i * 5 + j * 7) % 5) * 0.11, PONG.z - 4 + j * 2 + (i % 3) * 0.3, n++);
  });
  const bars = (x: number, z: number, l: number, alongX: boolean): void => f.solid(alongX ? x - l / 2 : x - 0.07, alongX ? x + l / 2 : x + 0.07, alongX ? z - 0.07 : z - l / 2, alongX ? z + 0.07 : z + l / 2, 2.6, (k) => k.at(x, 0, z, alongX ? 0 : Math.PI / 2, () => {
    for (const u of [-l / 2 + 0.05, l / 2 - 0.05]) k.box(vcMat(0.5), 0x1e1512, u, 1.84, 0, 0.1, 3.68, 0.12);
    for (let i = 1; i < Math.round(l / 0.24); i++) k.box(vcMat(0.5), 0x2a1c16, -l / 2 + i * 0.24, 1.5, 0, 0.035, 2.3, 0.05);
    for (const y of [0.3, 0.9, 2.1, 2.66]) k.box(vcMat(0.5), 0x2a1c16, 0, y, 0, l, 0.06, 0.07);
    k.box(vcMat(0.5), 0x1e1512, 0, 0.16, 0, l, 0.3, 0.1);
  }));
  for (const x of [px0 + 1.5, px0 + 5.2, px0 + 8.9]) bars(x, pz0, 2.4, true);
  for (const z of [pz0 + 1.6, z1 - 2.2]) bars(px0, z, 2.6, false);
  for (const [i, [x, z]] of ([[px0 + 3.2, -183.4], [px0 + 3.2, -179.4], [px0 + 3.2, -175.2], [px0 + 7.2, -183.4], [px0 + 7.2, -175.2]] as const).entries()) patioTable(f, x, z, 0xa8703c, 0x2a2a30, 0x1e1512, (i * 3) % 4);

  // ---- the Noodle Exchange: a wall and a bulkhead all red, a counter with stools, round pots with pussy willows
  f.draw((k, _p, sheet) => {
    for (const s of [-1, 1]) k.box(vcMat(0.6), 0xc8361e, x1 - 0.5, LOW / 2, NOODLE.z + s * 5, 0.14, LOW, 1);
    k.box(vcMat(0.6), 0xc8361e, x1 - 2.1, 3.96, NOODLE.z, 3.2, 0.66, 11);
    k.at(x1 - 3.72, 3.96, NOODLE.z, -Math.PI / 2, () => sheet.quad(k, noodle, 0, 0, 0.02, 3.9, 0.64));
    k.box(glowMat(), 0xffb060, x1 - 2.1, 3.61, NOODLE.z, 3, 0.02, 10.8);
  });
  const NX = x1 - 6.2;
  f.solid(NX - 0.32, NX + 0.32, NOODLE.z - 4, NOODLE.z + 4, 1.08, (k) => {
    k.box(vcMat(0.25, 0.1), 0xd83a20, NX, 1.06, NOODLE.z, 0.7, 0.07, 8.1);
    k.box(vcMat(0.6), 0x3a2418, NX, 0.52, NOODLE.z, 0.44, 1.02, 7.8);
    for (let i = 0; i < 26; i++) k.box(vcMat(0.6), 0x55341f, NX + (i % 2 ? 0.23 : -0.23), 0.54, NOODLE.z - 3.7 + Math.floor(i / 2) * 0.6, 0.02, 0.86, 0.46);
    for (let i = 0; i < 5; i++) { const z = NOODLE.z - 3.4 + i * 1.5; k.cyl(vcMat(0.4), 0xf4efe6, NX, 1.14, z, 0.13, 0.07, 0.09, 12); k.cyl(vcMat(0.6), i % 2 ? 0xd89a4a : 0xb85a2a, NX, 1.18, z, 0.115, 0.115, 0.015, 12); k.cyl(vcMat(0.4), 0x8c2a1c, NX + 0.02, 1.2, z + 0.42, 0.035, 0.035, 0.2, 8); }
  });
  for (let i = 0; i < 6; i++) {
    const [x, z] = [NX - 0.72, NOODLE.z - 3.3 + i * 1.32];
    b.collider(x - 0.17, x + 0.17, z - 0.17, z + 0.17, 0, 0.72, true);
    b.seat({ kind: 'stool', x, y: 0, z, h: 0.75, yaw: Math.PI / 2, furniture: true });
    f.draw((k) => { k.box(vcMat(0.6), 0x3a1c14, x, 0.74, z, 0.36, 0.06, 0.36); for (const [p, q] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) k.box(vcMat(0.6), 0x3a1c14, x + p, 0.36, z + q, 0.04, 0.72, 0.04); k.box(vcMat(0.6), 0x3a1c14, x - 0.16, 0.96, z, 0.04, 0.38, 0.34); });
  }
  for (let i = 0; i < 6; i++) {
    const [x, z] = [x1 - 2 - i * 1.5, z0 + 1.3];
    f.solid(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 0.9, (k) => {
      k.add(new THREE.SphereGeometry(0.46, 14, 9), vcMat(0.35, 0.35), 0x8a6a44, x, 0.44, z);
      k.cyl(vcMat(0.4, 0.3), 0x5a4228, x, 0.88, z, 0.2, 0.24, 0.05, 12);
      for (let j = 0; j < 15; j++) { const a = j * 2.4; const [ux, uz] = [Math.cos(a) * (0.1 + (j % 4) * 0.05), Math.sin(a) * (0.1 + (j % 4) * 0.05)]; k.box(vcMat(0.8), 0x5a4030, x + ux, 1.4, z + uz, 0.014, 1.05, 0.014, 0, uz * 1.1, -ux * 1.1); for (let q = 0; q < 3; q++) k.add(new THREE.OctahedronGeometry(0.032), vcMat(0.9), 0xe0d8c8, x + ux * (1.5 + q * 0.5), 1.4 + q * 0.2, z + uz * (1.5 + q * 0.5)); }
    });
  }

  // ---- the race book: a wall of screens over rows of desks
  for (const z of [-175.8, -179]) deskRow(f, x0 + 11, z, 8, true, { wood: CHERRY, top: 0x8a4a26, cloth: 0xa88a5a, glow: LAMP }, (i) => (i * 3 + Math.round(-z)) % 4 === 0);
  f.draw((k, _p, sheet) => {
    k.at(x0 + 11, 0, z1 - 0.68, Math.PI, () => {
      k.box(vcMat(0.5), DARK, 0, 2.5, 0.02, 12.6, 2.6, 0.08);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) tv(k, sheet, px[(i * 2 + j * 3) % 5], -5 + i * 2, 1.86 + j * 1.14, 0.08, 1.84, 0);
      sheet.quad(k, race, 0, 3.88, 0.24, 3.8, 0.6);
      k.box(glowMat(), LAMP, 0, 1.18, 0.08, 12.6, 0.03, 0.04);
    });
  });

  // ---- the edge of the room: cherry below, a crown above, pictures between; the way to the lanes
  f.draw((k, _p, sheet) => {
    const [g0, g1] = [TO_BOWL.z - TO_BOWL.half, TO_BOWL.z + TO_BOWL.half];
    for (const [a, c, rot, pics] of [[x0, MID - 5, Math.PI, 0], [MID + 5, x1, Math.PI, 0], [x0, W0, 0, 3], [W1, x1 - 9.6, 0, 2]] as const) k.at((a + c) / 2, 0, rot ? z1 - 0.62 : z0 + 0.62, rot, () => { edge(k, c - a); for (let i = 0; i < pics; i++) framed(k, sheet, photos[i], -(c - a) / 2 + (i + 0.5) * ((c - a) / pics), 2.4, 0.02, 0, 1.7, 1.24); });
    for (const [a, c] of [[z0, g0], [g1, z1]] as const) k.at(x0 + 0.62, 0, (a + c) / 2, Math.PI / 2, () => edge(k, c - a));
    for (const [a, c] of [[-209, pz0]] as const) k.at(x1 - 0.62, 0, (a + c) / 2, -Math.PI / 2, () => { edge(k, c - a); for (let i = 0; i < 4; i++) framed(k, sheet, photos[i % 3], -8.4 + i * 5.6, 2.4, 0.02, 0, 1.7, 1.24); });
    k.at(x0 + 0.7, 0, TO_BOWL.z, Math.PI / 2, () => {
      k.box(vcMat(0.45), CHERRY, 0, 3.72, 0, TO_BOWL.half * 2 + 0.8, 1.1, 0.24);
      k.box(vcMat(0.35, 0.7), GOLD, 0, 3.18, 0.04, TO_BOWL.half * 2 + 0.8, 0.06, 0.28);
      sheet.quad(k, lanes, 0.9, 3.72, 0.13, 4.6, 0.94);
      // three pins and a ball beside the words
      for (const [i, u] of [-3.4, -2.9, -2.4].entries()) pin(k, u, 3.36 + (i === 1 ? 0.04 : 0), 0.24, 1.9);
      k.add(new THREE.SphereGeometry(0.2, 14, 10), vcMat(0.2, 0.1), 0x2a4ab0, -1.98, 3.52, 0.34);
    });
  });
  wayBoard(f, MID, 3.86, -178.4, 0, 4.6, ['←  BOWLING   RACE BOOK', 'PING PANG PONG  →'], TOP - 0.3, { wood: CHERRY, fg: '#ffe6a4', bg: '#4a1a14' });
  idlers(f, [[MID - 4.6, -179.8, 0.4, 0xe8a02a], [MID - 3.8, -180.4, -2.2, 0x8a3ad8], [x0 + 3, -196.6, 1.6, 0x2a9a5a], [MID + 15.4, -204.8, 1.2, 0x2a5ad8]]);
  f.finish('gold-coast', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_CASINO.x, width: TO_CASINO.half * 2 }, { side: 'west', at: TO_BOWL.z, width: TO_BOWL.half * 2 }]));
}

function edge(k: Kit, w: number): void {
  k.box(vcMat(0.5), CHERRY, 0, 0.5, 0.03, w, 1, 0.06);
  const n = Math.max(1, Math.round(w / 1.4));
  for (let i = 0; i < n; i++) k.box(vcMat(0.5), 0x8e4824, -w / 2 + (i + 0.5) * (w / n), 0.52, 0.07, w / n - 0.3, 0.6, 0.02);
  k.box(vcMat(0.35, 0.7), GOLD, 0, 1.03, 0.05, w, 0.05, 0.1);
  k.box(vcMat(0.6), CREAM, 0, LOW - 0.2, 0.1, w, 0.4, 0.2);
}

// ---------------------------------------------------------------- the lanes

const PROFILE = [[0.026, 0], [0.06, 0.09], [0.0605, 0.13], [0.047, 0.21], [0.024, 0.27], [0.03, 0.33], [0.031, 0.35], [0, 0.381]] as const;
/** A pin, true in size at `s` 1: white, a red ring round its neck. */
function pin(k: Kit, x: number, y: number, z: number, s = 1): void {
  k.add(new THREE.LatheGeometry(PROFILE.map(([r, q]) => new THREE.Vector2(r * s, q * s)), 7), vcMat(0.3), 0xf6f2e8, x, y, z);
  k.cyl(vcMat(0.4), 0xc02a24, x, y + 0.262 * s, z, 0.0275 * s, 0.0285 * s, 0.014 * s, 7);
}

const BALLS = [0xc23a2c, 0x2a4ab0, 0x2f8a4a, 0x7a2a8a, 0xe0862a, 0x18181c, 0xd84a7a, 0x2a9ab0];
/** Eight pairs of lanes. The foul line lies as far from the head pin as it does everywhere: sixty feet. */
const PAIRS = 8;
const FOUL = BOWL.x0 + 1.9 + 18.29;
const APPROACH = FOUL + 4.6;

export function buildGoldCoastBowl(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = BOWL;
  const cz = (z0 + z1) / 2;
  const pitch = (z1 - z0 - 0.8) / PAIRS;
  roomShell(b, { name: 'Gold Coast Bowling Center (Casino)', ...BOWL, open: ['east'], floor: vinyl(), tile: 4.8, wall: 0xe6dcc2, base: 0x8a7a5e, baseH: 0.3, trim: 0xc8b48c, ceiling: 0xece2c8, cans: 60, can: 0xfff0d2, lamp: 0xfff0d8, power: 20 });
  const f = new Fitout(b, NAME, [1024, 1280]);
  // the board over the pins: the Strip at dusk, one length of it for every two pairs, and the house's own piece in the middle
  const skyline = [0, 1].map((n) => f.sheet.add(500, 84, (g, w, hh) => {
    const s = g.createLinearGradient(0, 0, 0, hh);
    s.addColorStop(0, '#22408a');
    s.addColorStop(1, '#8a5a9a');
    g.fillStyle = s;
    g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 26; i++) { const bw = 12 + ((i * 7 + n) % 4) * 6; const bh = 16 + ((i * 13 + n * 5) % 9) * 6; g.fillStyle = ['#1a2044', '#2a2a58', '#141a38'][i % 3]; g.fillRect(i * 20 - 4, hh - bh, bw, bh); g.fillStyle = ['#ffd070', '#ff8a5a', '#8ad8ff'][(i * 5) % 3]; for (let q = 0; q < bh - 6; q += 6) for (let r = 2; r < bw - 3; r += 5) if ((q * 3 + r + i) % 4) g.fillRect(i * 20 - 4 + r, hh - bh + 4 + q, 2, 2); }
    if (n) { g.fillStyle = '#1a2044'; g.fillRect(300, 8, 9, hh); g.fillRect(292, 14, 25, 8); g.strokeStyle = '#ff9ad0'; g.lineWidth = 4; g.beginPath(); g.arc(150, 46, 30, 0, 7); g.stroke(); }
  }));
  const house = f.sheet.add(300, 84, (g, w, hh) => {
    back(g, w, hh, '#173a86');
    g.fillStyle = '#ffce3a';
    g.textAlign = 'center';
    g.font = `bold 34px ${SERIF}`;
    g.fillText('GOLD COAST', w * 0.44, 36, w * 0.8);
    g.font = 'bold 19px Arial';
    g.fillText('BOWLING CENTER', w * 0.44, 64, w * 0.74);
    g.fillStyle = '#ffffff';
    for (const x of [0.9, 0.95]) { g.beginPath(); g.ellipse(w * x, 56, 7, 17, 0, 0, 7); g.fill(); g.beginPath(); g.arc(w * x, 32, 5, 0, 7); g.fill(); }
  });
  const numbers = Array.from({ length: PAIRS * 2 }, (_, i) => f.sheet.text(60, 36, String(i + 1), '#ffffff', i % 2 ? '#b02a24' : '#2a3f8a', "'Arial Black', Impact, sans-serif"));
  const scores = [0, 1, 2].map((n) => f.sheet.add(150, 90, (g, w, hh) => {
    back(g, w, hh, '#0e1838');
    g.fillStyle = '#3a6ad8';
    g.fillRect(0, 0, w, 16);
    g.fillStyle = '#ffffff';
    g.font = 'bold 11px Arial';
    g.fillText(['LANE CHAMPIONS', 'LEAGUE NIGHT', 'OPEN PLAY'][n], 8, 12);
    for (let r = 0; r < 4; r++) {
      g.fillStyle = r % 2 ? '#1a2a5a' : '#20346e';
      g.fillRect(6, 21 + r * 17, w - 12, 15);
      g.fillStyle = '#ffd84a';
      g.fillText(['LOU', 'EARL', 'DOT', 'RITA', 'HANK', 'LOU', 'MAE', 'GUS', 'IRMA', 'SAL', 'LOU', 'BO'][n * 4 + r], 10, 32 + r * 17);
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) g.fillText(['X', '9/', '72', 'X', '8/', '63'][(i * 5 + r + n) % 6], 48 + i * 13, 32 + r * 17);
      g.fillText(String(112 + ((r * 37 + n * 53) % 90)), w - 26, 32 + r * 17);
    }
  }));
  const flag = f.sheet.add(130, 74, (g, w, hh) => {
    for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f4f0e6' : '#b22a34'; g.fillRect(0, (i * hh) / 13, w, hh / 13 + 1); }
    g.fillStyle = '#2a3a6e';
    g.fillRect(0, 0, w * 0.4, (hh * 7) / 13);
    g.fillStyle = '#ffffff';
    for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) g.fillRect(5 + i * 8 + (r % 2) * 3, 4 + r * 7.4, 2.4, 2.4);
  });

  // ---- lanes, gutters, pins; the wall over them
  f.draw((k) => {
    floorRect(k, boards(), FOUL, APPROACH, z0 + 0.4, z1 - 0.4, 0.034, 3.6, 0xf0c890);
    k.box(vcMat(0.4), 0x18181c, FOUL, 0.036, cz, 0.05, 0.012, z1 - z0 - 0.8);
    k.box(vcMat(0.4, 0.3), 0x2a2620, APPROACH, 0.03, cz, 0.06, 0.03, z1 - z0 - 0.8);
    k.box(vcMat(0.6), 0x3a3630, (x0 + FOUL) / 2, 0.02, cz, FOUL - x0, 0.03, z1 - z0 - 0.8);
  });
  for (let p = 0; p < PAIRS; p++) {
    const mz = z0 + 0.4 + (p + 0.5) * pitch;
    f.draw((k, _p2, sheet) => {
      for (const s of [-1, 1]) {
        const z = mz + s * 0.86;
        const [a, c] = [x0 + 0.9, FOUL - 0.03];
        floorRect(k, boards(), a, c, z - 0.525, z + 0.525, 0.052, 3.4, 0xf8d4a0);
        for (const t of [-1, 1]) k.box(vcMat(0.4, 0.2), 0x4c4a48, (a + c) / 2, 0.04, z + t * 0.64, c - a, 0.012, 0.2);
        // the arrows, seven of them, and the dots before the line
        for (let i = -3; i <= 3; i++) { const g = new THREE.ConeGeometry(0.035, 0.14, 3).scale(1, 1, 0.1).rotateX(-Math.PI / 2).rotateY(Math.PI / 2); k.add(g, vcMat(0.5), 0x5a2a14, FOUL - 4.6 - (3 - Math.abs(i)) * 0.16, 0.056, z + i * 0.15); k.box(vcMat(0.5), 0x5a2a14, FOUL - 2.1, 0.054, z + i * 0.13, 0.04, 0.004, 0.04); }
        const head = FOUL - 18.29;
        for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) if ((p * 5 + r * 3 + i * 7 + s) % 9 || p === 3) pin(k, head - r * 0.264, 0.055, z + (i - r / 2) * 0.305);
        k.box(vcMat(0.8), 0x15131a, x0 + 0.75, 0.6, z, 0.1, 1.2, 1.5);
        // the number in the floor at the line
        sheet.quad(k, numbers[p * 2 + (s > 0 ? 0 : 1)], x0 + 1.98, 1.84, z, 0.42, 0.25, Math.PI / 2);
        k.box(glowMat(), 0xfff0d0, x0 + 1.7, 1.02, z, 0.08, 0.03, 1.3);
      }
      for (const t of [-1, 1]) k.box(vcMat(0.5), 0x8a5a34, (x0 + FOUL) / 2, 0.07, mz + t * (pitch / 2 - 0.02), FOUL - x0, 0.1, t < 0 && !p ? 0.1 : 0.22);
      k.box(vcMat(0.5), 0x8a5a34, (x0 + FOUL) / 2, 0.07, mz, FOUL - x0, 0.09, 0.16);
      // the hood between two lanes at the pins, the return for the balls at the line
      k.box(vcMat(0.5), 0xd8d2c4, x0 + 1.4, 0.5, mz + pitch / 2, 1.1, 1, 0.3);
      tv(k, sheet, scores[p % 3], FOUL + 0.4, 3.7, mz - 0.62, 1.1, Math.PI / 2);
      tv(k, sheet, scores[(p + 1) % 3], FOUL + 0.4, 3.7, mz + 0.62, 1.1, Math.PI / 2);
      k.box(vcMat(0.4, 0.5), 0x3a3a3e, FOUL + 0.26, 4.4, mz, 0.08, 1.2, 0.08);
      k.box(vcMat(0.5), 0x4a4a4e, FOUL + 0.24, 3.7, mz, 0.2, 0.74, 2.44);
    });
    const bx = FOUL + 3.3;
    f.solid(bx - 1.1, bx + 1.1, mz - 0.3, mz + 0.3, 0.7, (k) => {
      k.box(vcMat(0.4), 0x8e8c88, bx - 0.9, 0.36, mz, 0.7, 0.72, 0.5);
      k.add(new THREE.SphereGeometry(0.34, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 0.8), vcMat(0.4), 0x9a9894, bx - 0.8, 0.7, mz);
      k.box(vcMat(0.4), 0xb42a28, bx - 0.54, 0.4, mz, 0.03, 0.3, 0.3);
      k.box(vcMat(0.4, 0.5), 0x5a5a5e, bx + 0.24, 0.24, mz, 0.5, 0.46, 0.2);
      k.box(vcMat(0.4), 0x8e8c88, bx + 0.26, 0.5, mz, 1.6, 0.07, 0.52);
      for (let i = 0; i < 7; i++) k.add(new THREE.SphereGeometry(0.108, 12, 9), vcMat(0.12, 0.1), BALLS[(i * 3 + p * 5) % 8], bx - 0.4 + Math.floor(i / 2) * 0.24, 0.64, mz + (i % 2 ? 0.12 : -0.12));
    });
  }
  b.collider(x0, x0 + 2.1, z0, z1, 0, 2.4);
  f.draw((k, _p, sheet) => {
    // the mask over the pins, a white wall over that, the ceiling in a long slope down to it
    const l = z1 - z0 - 0.8;
    k.box(vcMat(0.6), 0x20305a, x0 + 1.5, 1.86, cz, 0.7, 1.5, l);
    k.at(x0 + 1.87, 0, cz, Math.PI / 2, () => {
      for (const [i, u] of [-10.4, 10.4].entries()) sheet.quad(k, skyline[i], u, 2.34, 0, 6.6, 0.64);
      for (const [i, u] of [-5.02, 5.02].entries()) sheet.quad(k, skyline[1 - i], u, 2.34, 0, 4.2, 0.64);
      sheet.quad(k, house, 0, 2.34, 0.01, 5.8, 0.7);
      k.box(vcMat(0.35, 0.7), 0xb8b8bc, 0, 2.7, 0, l, 0.07, 0.08);
      k.box(vcMat(0.35, 0.7), 0xb8b8bc, 0, 1.98, 0, l, 0.04, 0.05);
      k.box(vcMat(0.7), 0xf2eee2, 0, 3.7, -0.3, l, 2, 0.1);
      sheet.quad(k, flag, -1.6, 3.42, -0.2, 1.5, 0.86, 0, 0xe0dcd4, true);
      // fans of red, white and blue
      for (const u of [-11, -7.4, -4.4, 4.4, 7.4, 11]) for (let r = 0; r < 3; r++) k.add(new THREE.CircleGeometry(0.62 - r * 0.2, 12, Math.PI, Math.PI), vcMat(0.8), [0xb22a34, 0xf4f0e6, 0x2a3a6e][r], u, 3.96, -0.2 + r * 0.012);
      k.box(glowMat(), 0xbfd4ff, 0, 2.78, -0.02, l, 0.04, 0.2);
    });
    for (let i = 0; i < 4; i++) { const x = x0 + 4 + i * 4.4; k.box(vcMat(0.8), 0xf4efe2, x, h - 0.32 - (i % 2) * 0.1, cz, 4.2, 0.1, l); k.box(glowMat(), 0xffeccc, x + 2.2, h - 0.3, cz, 0.08, 0.05, l); }
    for (let x = FOUL + 3; x < x1 - 1; x += 3.4) for (let z = z0 + 2.4; z < z1 - 1; z += 3.6) k.can(x, h - 0.14, z, 0.14, 0xfff0d2);
    for (let i = 0; i < 5; i++) k.box(glowMat(), 0xf8f0dc, FOUL + 6 + (i % 2) * 7, h - 0.13, z0 + 3.6 + i * 5.2, 1.2, 0.02, 0.6);
    // the ball of mirrors
    const r = 0.36;
    for (let j = 0; j < 7; j++) { const a = ((j + 0.5) / 7) * Math.PI; const n = Math.max(4, Math.round(Math.sin(a) * 15)); for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; k.box(vcMat(0.12, 0.5), [0xe8ecf0, 0xb8c4d0, 0xffe8c0, 0x98a4b4][(i * 3 + j) % 4], APPROACH + 1.4 + Math.sin(a) * Math.cos(t) * r, h - 0.9 + Math.cos(a) * r, cz + Math.sin(a) * Math.sin(t) * r, 0.03, r * 0.42, r * 0.38, -t, 0, Math.PI / 2 - a); } }
    k.cyl(vcMat(0.4, 0.5), 0x4a4a4e, APPROACH + 1.4, h - 0.4, cz, 0.012, 0.012, 0.5, 4);
    // the name over the way in, seen from the lanes
    floorRect(k, vcMat(0.5), CASINO.x0 - 0.7, CASINO.x0 + 0.5, TO_BOWL.z - TO_BOWL.half, TO_BOWL.z + TO_BOWL.half, 0.036, 4, DARK);
  });

  // ---- at the head of every pair a table with four seats on arms, cups and a card on it
  for (let p = 0; p < PAIRS; p++) {
    const [x, z] = [APPROACH + 2.5, z0 + 0.4 + (p + 0.5) * pitch];
    f.solid(x - 0.62, x + 0.62, z - 0.36, z + 0.36, 0.78, (k) => {
      k.add(new THREE.CylinderGeometry(0.42, 0.42, 0.045, 20).scale(1.7, 1, 1), vcMat(0.35), 0xded8ca, x, 0.75, z);
      k.add(new THREE.CylinderGeometry(0.43, 0.43, 0.03, 20).scale(1.7, 1, 1), vcMat(0.4), 0xa83a4a, x, 0.72, z);
      k.box(vcMat(0.4, 0.4), 0x86847e, x, 0.36, z, 0.14, 0.72, 0.14);
      k.box(vcMat(0.4, 0.4), 0x86847e, x, 0.1, z, 1.9, 0.12, 0.12);
      for (const s of [-1, 1]) k.box(vcMat(0.4, 0.4), 0x86847e, x + s * 0.72, 0.08, z, 0.12, 0.1, 1.9);
      for (const [u, v, c] of [[-0.4, 0.14, 0xe8a83a], [0.3, -0.16, 0xc83a2a], [0.44, 0.1, 0xe8a83a]] as const) k.cyl(vcMat(0.4), c, x + u, 0.85, z + v, 0.045, 0.035, 0.15, 8);
      k.box(vcMat(0.8), 0xf6f2e6, x - 0.06, 0.78, z, 0.2, 0.006, 0.3, 0.3);
    });
    for (const [n, [u, v]] of [[-0.72, -0.9], [0.72, -0.9], [-0.72, 0.9], [0.72, 0.9]].entries()) {
      const [sx, sz, yaw] = [x + u, z + v, v > 0 ? Math.PI : 0];
      const guest = (p * 3 + n * 5) % 7 === 0;
      b.collider(sx - 0.24, sx + 0.24, sz - 0.24, sz + 0.24, 0, 0.45, true);
      if (!guest) b.seat({ kind: 'chair', x: sx, y: 0, z: sz, h: 0.47, yaw, furniture: true, reach: 1.4 });
      f.draw((k, ppl) => {
        k.at(sx, 0, sz, yaw, () => {
          k.box(vcMat(0.4, 0.4), 0x86847e, 0, 0.24, 0, 0.08, 0.4, 0.08);
          k.box(vcMat(0.35), 0xb8b6b0, 0, 0.445, 0.02, 0.44, 0.05, 0.42);
          k.box(vcMat(0.35), 0xb8b6b0, 0, 0.68, -0.22, 0.42, 0.46, 0.05, 0, -0.14);
          k.box(vcMat(0.6), 0xa83a4a, 0, 0.72, -0.196, 0.32, 0.18, 0.02, 0, -0.14);
          for (const s of [-1, 1]) k.box(vcMat(0.35), 0xb8b6b0, s * 0.21, 0.54, -0.08, 0.04, 0.16, 0.3);
        });
        if (guest) ppl.seated.push({ x: sx, y: 0.02, z: sz, rot: yaw, shirt: [0xd83a3a, 0x2a5ad8, 0xe8a02a, 0x2a9a5a][(p + n) % 4] });
      });
    }
  }
  // ---- racks of house balls behind the seats, shoes and lanes at the one wall, the snack bar at the other
  for (const z of [z0 + 7.6, cz - 1.4, z1 - 7.8]) f.solid(APPROACH + 5.7, APPROACH + 6.3, z - 1.3, z + 1.3, 1.2, (k) => {
    const x = APPROACH + 6;
    for (const s of [-1, 1]) k.box(vcMat(0.5), 0x5a4a3a, x, 0.6, z + s * 1.26, 0.56, 1.2, 0.08);
    for (let r = 0; r < 3; r++) { k.box(vcMat(0.5), 0x7a6650, x, 0.2 + r * 0.38, z, 0.5, 0.05, 2.5); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.106, 9, 7), vcMat(0.12, 0.1), BALLS[(i * 5 + r * 3 + (s > 0 ? 2 : 0) + Math.round(-z)) % 8], x + s * 0.125, 0.33 + r * 0.38, z - 1.04 + i * 0.26); }
  });
  const side = x1 - 6.6;
  f.food(side, z1 - 1.06, Math.PI, 9.6, 3.6, 0x2a3f8a, { text: 'SHOES & LANES', fg: '#ffffff', bg: '#b02a24', sub: 'ANY SIZE  •  ANY NUMBER OF FEET' }, 'gc-lanes', 'Shoes & Lanes (Gold Coast Bowling)', 'rental shoes, two pair, a retired pin, a six pound ball', 0xfff0d0, [0xb02a24, 0x2a3f8a], { shirt: 0xf4f0e4, vest: 0xb02a24 });
  f.food(side, z0 + 1.06, 0, 9.6, 3.6, 0x8a2a20, { text: 'SNACK BAR', fg: '#ffe6a4', bg: '#6a1c14', sub: 'DOGS  •  FRIES  •  PITCHERS' }, 'gc-snack', 'Snack Bar (Gold Coast Bowling)', 'an alley dog, crinkled fries, a pitcher for one', 0xffd9a0, [0xd8a050, 0xc83a2a], { shirt: 0xf4f0e4, vest: 0x8a2a20 });
  for (const [i, [x, z]] of ([[side - 2.6, z0 + 5], [side + 1.2, z0 + 5]] as const).entries()) patioTable(f, x, z, 0xe8e0cc, 0xb02a24, 0x86847e, 1 + i);
  // anywhere along the lanes: he bowls
  b.shopSpots.push({ kind: 'bowling', position: new THREE.Vector3(FOUL + 1.2, 0, z0 + 1.6), end: new THREE.Vector3(FOUL + 1.2, 0, z1 - 1.6), radius: 2, label: 'Gold Coast Bowling Center', hint: 'bowl a frame ($8, strike pays $40)' });
  idlers(f, [[FOUL + 1.6, z0 + 0.4 + 1.5 * pitch, -Math.PI / 2, 0xe8a02a], [FOUL + 1.9, z0 + 0.4 + 5.75 * pitch, -Math.PI / 2, 0x2a5ad8], [side - 1.6, z1 - 3.8, 0.1, 0x8a3ad8]]);
  f.finish('gold-coast-bowl', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: TO_BOWL.z, width: TO_BOWL.half * 2 }]));
}
