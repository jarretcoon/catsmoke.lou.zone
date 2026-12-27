import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LEVEL_2, SHOP_DOOR, frame, type Front } from '../realMap/crystalsHallFacts.ts';
import { counterAt, shopBlocks } from '../realMap/crystalsWalls.ts';
import type { WorldBuilder } from '../world/builder';
import { MALL_SHOPS } from '../world/crystalsMallCatalogs';
import { Kit, glassMat, glowMat, vcMat, type PeopleLists } from '../world/interiorKit';
import type { Stock } from '../world/stockKit';
import { prng, type Px } from '../world/themedKit';
import type { SignSheet } from '../world/walkinKit';

/*
 * The boutiques of The Shops at Crystals: a real front for every house (its stone, its colour, its lettering), an open door, two windows with something in
 * them, and a room behind it with shelves, a counter and somebody at it. Where they stand: realMap/crystalsHallFacts.ts, FRONTS.
 */

type Goods = 'bags' | 'gowns' | 'suits' | 'watches' | 'jewels' | 'trunks';
interface Look {
  sign: string;
  font: string;
  weight?: string;
  /** Letters on the front, and the front they are on. */
  ink: string;
  bg: string;
  front: number;
  /** The posts between the windows, and thin lines of metal. */
  post: number;
  trim: number;
  /** Inside: walls, floor, shelves. */
  wall: number;
  floor: number;
  shelf: number;
  lamp: number;
  goods: Goods;
  /** Three colours of what is on the shelves. */
  wares: readonly [number, number, number];
  clerk: readonly [shirt: number, vest: number];
  /** What the front is dressed with. */
  dress: 'plain' | 'quilt' | 'key' | 'lines' | 'grid' | 'slats' | 'stone' | 'glass' | 'awning';
}
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const DIDOT = 'Didot, "Bodoni MT", "Playfair Display", Georgia, serif';
const FUTURA = 'Futura, "Century Gothic", "Segoe UI", Arial, sans-serif';

export const LOOKS: Readonly<Record<string, Look>> = {
  prada: { sign: 'PRADA', font: DIDOT, ink: '#f4f2ea', bg: '#0c0d0e', front: 0x0c0d0e, post: 0xb9bdc0, trim: 0xd6d9db, wall: 0xb9d3c2, floor: 0x1b1b1d, shelf: 0xf0efe9, lamp: 0xfff6e6, goods: 'bags', wares: [0x141416, 0xb8242c, 0xd9c7a4], clerk: [0x141416, 0x141416], dress: 'grid' },
  dior: { sign: 'DIOR', font: DIDOT, ink: '#f6f4ee', bg: '#17181b', front: 0x17181b, post: 0x0e0f11, trim: 0xc9ccd0, wall: 0xc9c8c6, floor: 0xa89a86, shelf: 0xeceae5, lamp: 0xfff2dc, goods: 'gowns', wares: [0xe8e2d8, 0x2a2c33, 0xc7a7a2], clerk: [0x1b1c20, 0x8a8a8c], dress: 'quilt' },
  hermes: { sign: 'HERMÈS', font: SERIF, ink: '#ffffff', bg: '#d8581c', front: 0xd8581c, post: 0x4a2c1c, trim: 0xe8c998, wall: 0xf0e3cc, floor: 0x8a5a38, shelf: 0x9a6238, lamp: 0xffe9c0, goods: 'bags', wares: [0xd8581c, 0x6a3a1e, 0x2a5a78], clerk: [0xf2ead8, 0x5a3018], dress: 'plain' },
  bottega: { sign: 'BOTTEGA VENETA', font: SANS, weight: '600', ink: '#f2f0e6', bg: '#0f5a34', front: 0x0f5a34, post: 0x0a3a22, trim: 0xc8b07a, wall: 0xd9d2c0, floor: 0x3a5a48, shelf: 0x8a6a48, lamp: 0xfff0d0, goods: 'bags', wares: [0x1f8a4c, 0x5a3420, 0xe6dcc4], clerk: [0x15402a, 0x15402a], dress: 'slats' },
  versace: { sign: 'VERSACE', font: DIDOT, ink: '#c9a03a', bg: '#f4f2ee', front: 0xf4f2ee, post: 0xe2dfd8, trim: 0xc9a03a, wall: 0xf4f0e6, floor: 0xe6e0d2, shelf: 0xc9a03a, lamp: 0xfff4da, goods: 'gowns', wares: [0xc9a03a, 0x141416, 0xc8306a], clerk: [0x141416, 0xc9a03a], dress: 'key' },
  burberry: { sign: 'BURBERRY', font: SANS, weight: '700', ink: '#1a1a1c', bg: '#d9c3a0', front: 0xd9c3a0, post: 0x1c1c1e, trim: 0x1c1c1e, wall: 0xe9dcc4, floor: 0x9c8462, shelf: 0x2a2a2c, lamp: 0xffeed2, goods: 'suits', wares: [0xcaa978, 0x1f2024, 0xa83232], clerk: [0xe9dcc4, 0x1f2024], dress: 'lines' },
  mcqueen: { sign: 'ALEXANDER McQUEEN', font: SANS, weight: '600', ink: '#d8b868', bg: '#101012', front: 0x101012, post: 0x2a2622, trim: 0xb8944a, wall: 0xd8d2c8, floor: 0x4a3a30, shelf: 0x6a5238, lamp: 0xffe8c4, goods: 'gowns', wares: [0x8a1420, 0x16161a, 0xeee8dc], clerk: [0x101012, 0x3a3a3e], dress: 'plain' },
  chanel: { sign: 'CHANEL', font: SANS, weight: '700', ink: '#0c0c0e', bg: '#f7f6f3', front: 0xf7f6f3, post: 0x0c0c0e, trim: 0x0c0c0e, wall: 0xf4f1ea, floor: 0xd9d0c0, shelf: 0x0c0c0e, lamp: 0xfff6e8, goods: 'bags', wares: [0x0c0c0e, 0xf0ece2, 0xd8b8b4], clerk: [0x0c0c0e, 0x0c0c0e], dress: 'lines' },
  bulgari: { sign: 'BVLGARI', font: SERIF, ink: '#fbeecb', bg: '#4a3426', front: 0x4a3426, post: 0x2c2620, trim: 0xb98a4c, wall: 0xc98a4a, floor: 0x7a4a30, shelf: 0xd8b070, lamp: 0xffdf9e, goods: 'jewels', wares: [0xe8c050, 0x2a8a5a, 0xc83a4a], clerk: [0x1c1a18, 0x5a3a24], dress: 'stone' },
  armani: { sign: 'GIORGIO ARMANI', font: SANS, weight: '400', ink: '#f2efe8', bg: '#6d675e', front: 0x6d675e, post: 0x3a3732, trim: 0xb5ada0, wall: 0xcfc6b8, floor: 0x8a8276, shelf: 0x9a9184, lamp: 0xfff0dc, goods: 'suits', wares: [0x5a5650, 0x2a2e3a, 0xb8aea0], clerk: [0x2a2a2e, 0x2a2a2e], dress: 'slats' },
  ap: { sign: 'AUDEMARS PIGUET', font: SERIF, ink: '#e9e4da', bg: '#1e2a24', front: 0x1e2a24, post: 0x3b2a1e, trim: 0xb89a6a, wall: 0x4a5a4e, floor: 0x5a4230, shelf: 0x6a4a30, lamp: 0xffe9c8, goods: 'watches', wares: [0xd8d8dc, 0xd8a850, 0x1c2a4a], clerk: [0x1c2230, 0x1c2230], dress: 'stone' },
  tomford: { sign: 'TOM FORD', font: SANS, weight: '700', ink: '#f4f4f4', bg: '#08080a', front: 0x08080a, post: 0xa9adb2, trim: 0xd8dade, wall: 0x3a3634, floor: 0x141416, shelf: 0x5a4438, lamp: 0xffe2bc, goods: 'suits', wares: [0x101012, 0xe8e4dc, 0x5a1424], clerk: [0x101012, 0xf0f0f0], dress: 'glass' },
  zegna: { sign: 'ZEGNA', font: SANS, weight: '600', ink: '#2a2620', bg: '#cbb693', front: 0xcbb693, post: 0x5a4632, trim: 0x8a6a42, wall: 0xe6dcc8, floor: 0x9a7a54, shelf: 0x7a5a3a, lamp: 0xfff0d4, goods: 'suits', wares: [0xb09a78, 0x4a4a44, 0x8a5a34], clerk: [0xe6dcc8, 0x6a5a44], dress: 'slats' },
  lv: { sign: 'LOUIS VUITTON', font: FUTURA, weight: '600', ink: '#ffffff', bg: '#121113', front: 0x121113, post: 0x1c1a1a, trim: 0xb08a4a, wall: 0xe8d9b8, floor: 0x9a7448, shelf: 0x5a3a20, lamp: 0xffeac0, goods: 'trunks', wares: [0x7a4e28, 0x3a2416, 0xc89a50], clerk: [0x1a1a1c, 0x5a3a20], dress: 'grid' },
  fendi: { sign: 'FENDI', font: SANS, weight: '800', ink: '#2a2018', bg: '#e2b93b', front: 0xe2b93b, post: 0x5a4024, trim: 0x3a2a1a, wall: 0xf0e4c8, floor: 0xb89a70, shelf: 0x8a6438, lamp: 0xfff0cc, goods: 'bags', wares: [0xe2b93b, 0x5a3a20, 0xd86a8a], clerk: [0x3a2a1a, 0xe2b93b], dress: 'plain' },
  loropiana: { sign: 'LORO PIANA', font: SERIF, ink: '#f4ead6', bg: '#7a4a2c', front: 0x7a4a2c, post: 0xd8c4a0, trim: 0xe0cfae, wall: 0xf2e8d4, floor: 0xc2a67e, shelf: 0xd8c4a0, lamp: 0xfff0d4, goods: 'suits', wares: [0xe0cfae, 0xa87a50, 0xf4eee0], clerk: [0xf2e8d4, 0x9a6a44], dress: 'slats' },
  tiffany: { sign: 'TIFFANY & CO.', font: SERIF, ink: '#1a2628', bg: '#8ed8d0', front: 0x8ed8d0, post: 0xc8ced0, trim: 0xe4e8ea, wall: 0xdff2ef, floor: 0xb8c0c0, shelf: 0xc8ced0, lamp: 0xf6faff, goods: 'jewels', wares: [0x8ed8d0, 0xe4e8ee, 0xf4d8a0], clerk: [0x16181c, 0x8ed8d0], dress: 'stone' },
  lvmen: { sign: 'LOUIS VUITTON', font: FUTURA, weight: '600', ink: '#ffffff', bg: '#18233a', front: 0x18233a, post: 0x10182a, trim: 0xc8a050, wall: 0xd8dce4, floor: 0x5a6478, shelf: 0x2a3a5a, lamp: 0xfff4e0, goods: 'trunks', wares: [0x2a3a5a, 0x4a4a4e, 0xe07a2a], clerk: [0x18233a, 0xe07a2a], dress: 'grid' },
  cartier: { sign: 'Cartier', font: '"Brush Script MT", "Snell Roundhand", "Segoe Script", cursive', weight: '400', ink: '#f6e2ac', bg: '#6a0f1c', front: 0x6a0f1c, post: 0x3a0a12, trim: 0xd0a24c, wall: 0xb05a4a, floor: 0x7a2a2a, shelf: 0xd0a24c, lamp: 0xffe6b0, goods: 'jewels', wares: [0xe8c050, 0xf0f0f4, 0x2a7a4a], clerk: [0x1a1012, 0x6a0f1c], dress: 'awning' },
  vancleef: { sign: 'VAN CLEEF & ARPELS', font: SERIF, ink: '#5a4622', bg: '#dbe6ee', front: 0xdbe6ee, post: 0xc8b078, trim: 0xc8a050, wall: 0xc8dcea, floor: 0xb8b0a4, shelf: 0xd8c690, lamp: 0xfff4da, goods: 'jewels', wares: [0xe0b850, 0x2a8a6a, 0xf4f0ea], clerk: [0x2a3a5a, 0x2a3a5a], dress: 'stone' },
  winston: { sign: 'HARRY WINSTON', font: SERIF, ink: '#eef2fa', bg: '#1c2b4e', front: 0x1c2b4e, post: 0x8f98a8, trim: 0xd4d9e2, wall: 0xaeb6c6, floor: 0x4a5264, shelf: 0xd4d9e2, lamp: 0xf4f7ff, goods: 'jewels', wares: [0xf4f7ff, 0x9ac0ea, 0xe8d8a0], clerk: [0x12161f, 0x12161f], dress: 'stone' },
};

/** Its lettering on the sheet: made before anything is drawn. */
export function shopSign(sheet: SignSheet, f: Front): Px {
  const l = LOOKS[f.id];
  return sheet.add(400, 64, (ctx, w, h) => {
    ctx.fillStyle = l.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = l.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let size = 50;
    const wide = l.sign.length < 8 ? '7px' : '4px';
    const c = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    c.letterSpacing = l.font.startsWith('"Brush') ? '0px' : wide;
    do ctx.font = `${l.weight ?? 'bold'} ${size}px ${l.font}`;
    while (ctx.measureText(l.sign).width > w - 26 && (size -= 2) > 12);
    ctx.fillText(l.sign, w / 2 + 2, h / 2 + 2);
    c.letterSpacing = '0px';
  });
}

/** The way the front looks, as a turn: at 0 it looks south. */
const turned = (f: Front): number => {
  const { nx, nz } = frame(f);
  return Math.atan2(nx, nz);
};

/** [F] from two steps outside its door to its counter. */
export function shopSpot(b: WorldBuilder, f: Front): void {
  const { x, z, nx, nz } = frame(f);
  const y = f.level === 1 ? 0 : LEVEL_2;
  const c = counterAt(f);
  const s = MALL_SHOPS[f.id];
  b.shopSpots.push({ kind: 'store', catalog: s.id, position: new THREE.Vector3(x + nx * 1.3, y, z + nz * 1.3), end: new THREE.Vector3(x + nx * c, y, z + nz * c), radius: 1.7, label: s.label, hint: s.hint });
}

// ---------------------------------------------------------------- what they sell
const joined = (...l: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(l, false);
const tube = (x: number, y: number, z: number, top: number, foot: number, h: number, seg: number, lean = 0): THREE.BufferGeometry => new THREE.CylinderGeometry(top, foot, h, seg).rotateZ(lean).translate(x, y, z);
/** A figure in the window: what it wears, and the figure. */
const gown = (): THREE.BufferGeometry => joined(tube(0, 0.58, 0, 0.13, 0.31, 1.1, 10), tube(0, 1.22, 0, 0.17, 0.125, 0.42, 9));
const suit = (): THREE.BufferGeometry => joined(...[-1, 1].flatMap((s) => [tube(s * 0.085, 0.48, 0, 0.075, 0.055, 0.9, 7), tube(s * 0.245, 1.13, 0.02, 0.043, 0.034, 0.6, 6, s * 0.12)]), tube(0, 1.22, 0, 0.215, 0.16, 0.42, 9));
const head = (): THREE.BufferGeometry[] => [tube(0, 0.015, 0, 0.19, 0.2, 0.03, 12), tube(0, 1.48, 0, 0.045, 0.06, 0.12, 7), new THREE.SphereGeometry(0.1, 9, 7).scale(0.86, 1.2, 1).translate(0, 1.63, 0.01)];
const figureOf = (arms: boolean): THREE.BufferGeometry => joined(...head(), ...(arms ? [-1, 1].map((s) => tube(s * 0.205, 1.13, 0.02, 0.043, 0.034, 0.6, 6, s * 0.12)) : []));
function figure(k: Kit, stock: Stock, x: number, y: number, z: number, ry: number, skin: number, cloth: number, dressed: boolean): void {
  stock.add(k, dressed ? 'gown' : 'suit', dressed ? gown : suit, vcMat(0.8), cloth, x, y, z, 1, ry);
  stock.add(k, dressed ? 'figure-arms' : 'figure', () => figureOf(dressed), vcMat(0.45), skin, x, y, z, 1, ry);
}
const bagBody = (): THREE.BufferGeometry => joined(new THREE.BoxGeometry(0.3, 0.23, 0.12).translate(0, 0.115, 0), new THREE.BoxGeometry(0.31, 0.13, 0.012).translate(0, 0.17, 0.063), new THREE.TorusGeometry(0.085, 0.011, 4, 9, Math.PI).translate(0, 0.23, 0));
function bag(k: Kit, stock: Stock, x: number, y: number, z: number, c: number, trim: number, s = 1): void {
  stock.add(k, 'bag', bagBody, vcMat(0.45), c, x, y, z, s);
  stock.box(k, vcMat(0.25, 0.8), trim, x, y + 0.115 * s, z + 0.075 * s, 0.045 * s, 0.035 * s, 0.01);
}
function bust(k: Kit, stock: Stock, x: number, y: number, z: number, c: number, gold: number): void {
  stock.add(k, 'bust', () => tube(0, 0.1, 0, 0.045, 0.115, 0.2, 8), vcMat(0.8), c, x, y, z);
  stock.add(k, 'necklace', () => new THREE.TorusGeometry(0.075, 0.012, 4, 12).rotateX(Math.PI / 2 - 0.5), vcMat(0.25, 0.8), gold, x, y + 0.12, z + 0.02);
  stock.box(k, glowMat(), 0xfffdf4, x, y + 0.075, z + 0.1, 0.02, 0.02, 0.02, 0.8);
}
function watch(k: Kit, stock: Stock, x: number, y: number, z: number, c: number, metal: number): void {
  stock.box(k, vcMat(0.8), c, x, y + 0.06, z, 0.09, 0.12, 0.09, 0, -0.3);
  stock.add(k, 'dial', () => new THREE.CylinderGeometry(0.03, 0.03, 0.014, 8), vcMat(0.25, 0.8), metal, x, y + 0.1, z + 0.055, 1, 0, Math.PI / 2 - 0.3);
  stock.box(k, vcMat(0.45), 0x1a1a1c, x, y + 0.075, z + 0.045, 0.026, 0.13, 0.012, 0, -0.3);
}
function trunk(k: Kit, stock: Stock, x: number, y: number, z: number, w: number, h: number, c: number, brass: number): void {
  stock.box(k, vcMat(0.45), c, x, y + h / 2, z, w, h, 0.4);
  for (const s of [-1, 1]) stock.box(k, vcMat(0.25, 0.8), brass, x + s * (w / 2 - 0.02), y + h / 2, z, 0.045, h + 0.01, 0.415);
  stock.box(k, vcMat(0.25, 0.8), brass, x, y + h * 0.68, z, w + 0.012, 0.025, 0.415);
  stock.box(k, vcMat(0.25, 0.8), brass, x, y + h * 0.68, z + 0.208, 0.07, 0.07, 0.02);
}

// ---------------------------------------------------------------- a shop
export function drawShop(k: Kit, stock: Stock, f: Front, sheet: SignSheet, sign: Px, ppl: PeopleLists): void {
  const l = LOOKS[f.id];
  const { x, z } = frame(f);
  const y = f.level === 1 ? 0 : LEVEL_2;
  const ry = turned(f);
  const rnd = prng(f.id.length * 977 + Math.round(f.at * 41) + f.level);
  const PH = f.level === 1 ? 5.5 : 4.3;
  const CH = f.level === 1 ? 4.1 : 3.9;
  const HEAD = 3.2;
  const h = f.w / 2;
  const D = f.deep;
  const door = SHOP_DOOR / 2;
  const front = vcMat(0.35, 0.1);
  // its own frame: +z out into the hall, x to the right of whoever comes out
  k.at(x, y, z, ry, () => {
    // ---- the front: a band over everything, piers, a plinth under the windows
    k.box(front, l.front, 0, (HEAD + PH) / 2, 0, f.w, PH - HEAD, 0.34);
    for (const s of [-1, 1]) {
      k.box(front, l.front, s * (h - 0.2), HEAD / 2, 0, 0.4, HEAD, 0.34);
      k.box(vcMat(0.35, 0.5), l.post, s * (door + 0.08), HEAD / 2, 0, 0.16, HEAD, 0.38);
      const [w0, w1] = [door + 0.16, h - 0.4];
      const mid = (s * (w0 + w1)) / 2;
      k.box(front, l.front, mid, 0.22, 0, w1 - w0, 0.44, 0.3);
      k.box(glassMat(), 0xffffff, mid, (0.44 + HEAD) / 2, 0.03, w1 - w0, HEAD - 0.44, 0.03);
      k.box(vcMat(0.25, 0.8), l.trim, mid, 0.46, 0.05, w1 - w0, 0.035, 0.2);
      if (w1 - w0 > 2.6) k.box(vcMat(0.35, 0.5), l.post, mid, (0.44 + HEAD) / 2, 0.02, 0.06, HEAD - 0.44, 0.1);
      // the door leaf, folded in
      k.box(glassMat(), 0xffffff, s * (door - 0.03), 1.45, -0.75, 0.03, 2.8, 1.1);
      k.box(vcMat(0.25, 0.8), l.trim, s * (door - 0.09), 1.2, -1.1, 0.04, 0.9, 0.04);
    }
    k.box(vcMat(0.25, 0.8), l.trim, 0, HEAD, 0.06, f.w - 0.1, 0.05, 0.28);
    k.box(glowMat(), l.lamp, 0, HEAD - 0.035, 0.02, f.w - 0.8, 0.02, 0.05);
    const sw = Math.min(f.w - 1.4, l.sign.length < 8 ? 4 : 6);
    const sy = HEAD + (PH - HEAD) * 0.46;
    sheet.quad(k, sign, 0, sy, 0.176, sw, sw * 0.16);
    dress(k, stock, l, f.w, HEAD, PH, sy, sw);

    // ---- the room
    const wall = vcMat(0.8);
    // (it begins a hand's breadth out in the hall: on Level 2 a slit in the doorway shows the flowers below)
    k.quad(vcMat(0.4), l.floor, 0, 0.045, 0.03 - D / 2, f.w - 0.2, D, 0, undefined, -Math.PI / 2);
    k.quad(wall, 0xf2efe8, 0, CH, -D / 2, f.w, D, 0, undefined, Math.PI / 2);
    k.quad(wall, l.wall, 0, CH / 2, -D + 0.12, f.w, CH, 0);
    for (const s of [-1, 1]) k.quad(wall, l.wall, s * (h - 0.12), CH / 2, -D / 2, D, CH, -s * (Math.PI / 2));
    k.quad(wall, l.wall, 0, (HEAD + CH) / 2, -0.18, f.w, CH - HEAD, Math.PI);
    for (const cx of [-0.3, 0.3]) for (const cz of [-1.1, -D + 1.3]) k.can(cx * f.w, CH - 0.02, cz, 0.12, l.lamp);
    // a lit cove round the ceiling, a rug, a pair of armchairs' worth of table by the wall
    k.box(glowMat(), l.lamp, 0, CH - 0.12, -D + 0.16, f.w - 0.4, 0.05, 0.04);
    for (const s of [-1, 1]) k.box(glowMat(), l.lamp, s * (h - 0.16), CH - 0.12, -D / 2, 0.04, 0.05, D - 0.4);

    // ---- the counter, and the shelves on the wall behind it
    const [left, right, counter] = shopBlocks(f);
    k.box(vcMat(0.4), l.shelf, 0, 0.5, counter.n, counter.w, 1, counter.d);
    k.box(vcMat(0.2, 0.3), l.trim, 0, 1.02, counter.n, counter.w + 0.08, 0.05, counter.d + 0.1);
    k.box(glowMat(), l.lamp, 0, 0.07, counter.n + counter.d / 2 + 0.012, counter.w - 0.2, 0.04, 0.02);
    k.box(vcMat(0.4), 0x1a1a1e, counter.w / 2 - 0.4, 1.17, counter.n - 0.06, 0.3, 0.22, 0.03, 0, -0.25);
    const n = Math.max(3, Math.round((f.w - 0.8) / 1.25));
    const each = (f.w - 0.8) / n;
    for (let i = 0; i < n; i++) {
      const sx = -(f.w - 0.8) / 2 + each * (i + 0.5);
      stock.box(k, vcMat(0.45), l.shelf, sx - each / 2 + 0.02, 1.75, -D + 0.3, 0.045, 2.5, 0.34);
      for (const [r, sh] of [0.95, 1.6, 2.25].entries()) {
        stock.box(k, vcMat(0.45), l.shelf, sx, sh, -D + 0.3, each - 0.04, 0.04, 0.34);
        stock.box(k, glowMat(), l.lamp, sx, sh + 0.6, -D + 0.14, each - 0.16, 0.025, 0.02);
        const c = l.wares[(i + r) % 3];
        ware(k, stock, l, sx, sh + 0.02, -D + 0.31, c, each, rnd);
      }
    }
    k.box(vcMat(0.5), l.shelf, (f.w - 0.8) / 2 - 0.02, 1.75, -D + 0.3, 0.045, 2.5, 0.34);

    // ---- on the side walls: rails of clothes, or lit niches
    for (const s of [-1, 1]) {
      const [z0, z1] = [-1.7, -D + 1.1];
      const long = z0 - z1;
      if (long < 0.8) continue;
      if (l.goods === 'gowns' || l.goods === 'suits') {
        k.box(vcMat(0.3, 0.8), l.trim, s * (h - 0.34), 1.72, (z0 + z1) / 2, 0.03, 0.03, long);
        const m = Math.floor(long / 0.1);
        for (let i = 0; i < m; i++) {
          const long2 = l.goods === 'gowns' ? 1.15 : 0.82;
          stock.box(k, vcMat(0.8), l.wares[Math.floor(rnd() * 3)], s * (h - 0.36), 1.66 - long2 / 2, z1 + 0.06 + i * 0.1, 0.4, long2 + (rnd() - 0.5) * 0.1, 0.05);
        }
      } else {
        for (let i = 0; i < 3; i++) {
          const nz = z1 + (long * (i + 0.5)) / 3;
          stock.box(k, vcMat(0.45), l.shelf, s * (h - 0.2), 1.1, nz, 0.26, 0.04, long / 3 - 0.12);
          stock.box(k, vcMat(0.45), l.shelf, s * (h - 0.2), 1.95, nz, 0.26, 0.04, long / 3 - 0.12);
          stock.box(k, glowMat(), l.lamp, s * (h - 0.13), 1.91, nz, 0.02, 0.03, long / 3 - 0.2);
          k.at(s * (h - 0.24), 1.12, nz, -s * (Math.PI / 2), () => ware(k, stock, l, 0, 0, 0, l.wares[i], 0.7, rnd));
        }
      }
    }

    // ---- the windows
    for (const [q, w] of [left, right].entries()) {
      const wx = -w.u;
      k.box(vcMat(0.5), l.shelf, wx, 0.25, w.n, w.w, 0.5, w.d);
      k.box(glowMat(), l.lamp, wx, HEAD - 0.1, w.n + 0.2, w.w - 0.3, 0.03, 0.05);
      // (what hangs behind it, so the window is a picture and the room still shows over it)
      k.box(vcMat(0.7), l.wares[(q + 1) % 3], wx, 1.15, w.n - w.d / 2 + 0.03, w.w * 0.8, 1.3, 0.04);
      const m = Math.max(1, Math.round(w.w / 0.85));
      for (let i = 0; i < m; i++) {
        const px = wx - w.w / 2 + (w.w * (i + 0.5)) / m;
        if (l.goods === 'gowns' || l.goods === 'suits') figure(k, stock, px, 0.5, w.n + 0.02, (rnd() - 0.5) * 0.7, i % 2 ? 0x1a1a1c : 0xeee9e0, l.wares[(i + q) % 3], l.goods === 'gowns');
        else if (l.goods === 'trunks') {
          trunk(k, stock, px, 0.5, w.n, 0.72, 0.42, l.wares[(i + q) % 3], l.trim);
          trunk(k, stock, px + 0.04, 0.92, w.n, 0.56, 0.32, l.wares[(i + q + 1) % 3], l.trim);
          bag(k, stock, px, 1.24, w.n, l.wares[(i + q + 2) % 3], l.trim, 1.25);
        } else {
          const hh = 0.35 + 0.22 * ((i + q) % 2);
          k.box(vcMat(0.4), l.wall, px, 0.5 + hh / 2, w.n + 0.05, 0.4, hh, 0.4);
          if (l.goods === 'bags') bag(k, stock, px, 0.5 + hh, w.n + 0.05, l.wares[(i + q) % 3], l.trim, 1.45);
          else if (l.goods === 'watches') for (const d of [-0.1, 0.1]) watch(k, stock, px + d, 0.5 + hh, w.n + 0.08, l.wall, l.wares[(i + q) % 3]);
          else bust(k, stock, px, 0.5 + hh, w.n + 0.05, 0xf0ece2, l.wares[(i + q) % 3]);
        }
      }
    }
  });
  const behind = -D + 0.86;
  const { nx, nz } = frame(f);
  ppl.standing.push({ x: x + nx * behind, y: y + 0.04, z: z + nz * behind, rot: ry, shirt: l.clerk[0], vest: l.clerk[1] });
}

/** One thing on a shelf `wide` metres long. */
function ware(k: Kit, stock: Stock, l: Look, x: number, y: number, z: number, c: number, wide: number, rnd: () => number): void {
  const m = wide > 1 ? 2 : 1;
  for (let i = 0; i < m; i++) {
    const px = x + (i - (m - 1) / 2) * wide * 0.46;
    if (l.goods === 'bags') bag(k, stock, px, y, z, i ? l.wares[0] : c, l.trim);
    else if (l.goods === 'trunks') i ? bag(k, stock, px, y, z, c, l.trim) : trunk(k, stock, px, y, z, 0.42, 0.24, c, l.trim);
    else if (l.goods === 'watches') for (const d of [-0.12, 0.12]) watch(k, stock, px + d, y, z, l.wall, l.wares[i]);
    else if (l.goods === 'jewels') i ? stock.box(k, vcMat(0.45), l.front, px, y + 0.05, z, 0.16, 0.1, 0.16, rnd()) : bust(k, stock, px, y, z, 0xf0ece2, c);
    else for (let q = 0; q < 3; q++) stock.box(k, vcMat(0.8), l.wares[(q + i) % 3], px, y + 0.035 + q * 0.065, z, 0.34, 0.06, 0.26);
  }
}

/** What makes a front this house's own. */
function dress(k: Kit, stock: Stock, l: Look, w: number, head: number, top: number, sy: number, sw: number): void {
  const metal = vcMat(0.25, 0.8);
  const paint = vcMat(0.45);
  const face = 0.175;
  const h = w / 2;
  /** Either side of the lettering, from there to the ends. */
  const sides: Array<[number, number]> = [[-h + 0.1, -sw / 2 - 0.1], [sw / 2 + 0.1, h - 0.1]];
  if (l.dress === 'quilt') {
    // the cannage: thin lines crossing, over the whole band but the name
    const step = 0.42;
    for (const [a, b] of sides) for (let x = a; x < b - 0.05; x += step) for (const s of [-1, 1]) stock.box(k, paint, 0x33353a, Math.min(x + step / 2, b), (head + top) / 2, face, 0.02, (top - head) * 0.92, 0.012, 0, 0, s * 0.42);
  } else if (l.dress === 'key') {
    // the Greek key, in gold, along the top and over the door
    for (const y of [top - 0.22, head + 0.24]) for (let x = -h + 0.24; x < h - 0.2; x += 0.36) {
      stock.box(k, metal, l.trim, x, y + 0.09, face, 0.3, 0.03, 0.014);
      stock.box(k, metal, l.trim, x - 0.135, y, face, 0.03, 0.2, 0.014);
      stock.box(k, metal, l.trim, x + 0.135, y + 0.025, face, 0.03, 0.15, 0.014);
      stock.box(k, metal, l.trim, x + 0.06, y - 0.05, face, 0.16, 0.03, 0.014);
      stock.box(k, metal, l.trim, x + 0.18, y - 0.1, face, 0.36, 0.03, 0.014);
    }
  } else if (l.dress === 'lines') {
    for (const s of [-1, 1]) stock.box(k, paint, l.trim, s * (h - 0.06), top / 2, face, 0.07, top, 0.02);
    for (const y of [top - 0.05, head + 0.1]) stock.box(k, paint, l.trim, 0, y, face, w, 0.06, 0.02);
    for (const [a, b] of sides) stock.box(k, paint, l.trim, (a + b) / 2, sy, face, Math.max(0.05, b - a), 0.03, 0.012);
  } else if (l.dress === 'grid') {
    // small squares, every second one of metal
    const c = 0.24;
    for (const [a, b] of sides) for (let i = 0; a + (i + 1) * c < b; i++) for (let j = 0; head + 0.2 + (j + 1) * c < top - 0.05; j++) if ((i + j) % 2) stock.box(k, metal, l.trim, a + (i + 0.5) * c, head + 0.2 + (j + 0.5) * c, face, c * 0.8, c * 0.8, 0.012);
    stock.box(k, metal, l.trim, 0, top - 0.03, 0.1, w, 0.05, 0.16);
  } else if (l.dress === 'slats') {
    for (const [a, b] of sides) for (let x = a; x < b; x += 0.16) stock.box(k, paint, l.post, x, (head + top) / 2 + 0.05, face + 0.02, 0.07, top - head - 0.2, 0.05);
    stock.box(k, metal, l.trim, 0, top - 0.05, 0.1, w, 0.08, 0.2);
  } else if (l.dress === 'stone') {
    // slabs with bronze between them
    for (const s of [-1, 1]) {
      stock.box(k, metal, l.trim, s * (h - 0.42), head / 2, face, 0.03, head, 0.02);
      stock.box(k, metal, l.trim, s * (h - 0.2), top / 2, face, 0.05, top * 0.96, 0.02);
    }
    for (const y of [head + 0.14, top - 0.1]) stock.box(k, metal, l.trim, 0, y, face, w - 0.1, 0.05, 0.02);
    for (const [a, b] of sides) stock.box(k, metal, l.trim, (a + b) / 2, sy, face, 0.05, top - head - 0.3, 0.02);
  } else if (l.dress === 'glass') {
    // black glass leaning in panes, chrome at the joints
    const m = 6;
    for (let i = 0; i <= m; i++) stock.box(k, metal, l.trim, -h + 0.03 + ((w - 0.06) * i) / m, (head + top) / 2, face, 0.025, top - head, 0.03);
    for (const y of [head + 0.12, top - 0.04]) stock.box(k, metal, l.trim, 0, y, face, w, 0.03, 0.03);
  } else if (l.dress === 'awning') {
    for (const s of [-1, 1]) {
      const aw = h - SHOP_DOOR / 2 - 0.4;
      stock.box(k, vcMat(0.8), 0x8a1424, s * (h - aw / 2 - 0.2), head - 0.16, 0.42, aw, 0.05, 0.62, 0, 0.45);
      stock.box(k, metal, l.trim, s * (h - aw / 2 - 0.2), head - 0.32, 0.7, aw, 0.05, 0.02);
    }
    for (const y of [head + 0.14, top - 0.08]) stock.box(k, metal, l.trim, 0, y, face, w - 0.1, 0.06, 0.02);
  } else {
    stock.box(k, metal, l.trim, 0, top - 0.06, face, w - 0.1, 0.05, 0.02);
    stock.box(k, metal, l.trim, 0, head + 0.12, face, w - 0.1, 0.04, 0.02);
  }
}
