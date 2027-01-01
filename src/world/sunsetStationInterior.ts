import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { glowMat, vcMat, type Kit } from './interiorKit';
import { booth, idlers, patioTable, roomShell, screens, tv } from './loungeKit';
import { Fitout, type BarLook } from './newFloorKit';
import { TREES, blownLamp, bow, canopy, clayTiles, eaves, marble, mosaic, olive, plazaTiles, shutters, skyBit, stripes, sunGlass, swirls, townSky } from './sunsetStationArt';
import { openCeiling, store, vestibule, wayBoard, windows } from './valleyRooms';
import { sportsbookCatalog } from './walkinFixtures';
import { floorRect, gateOf } from './walkinKit';
import { CASINO, DOOR, FOOD, GAUDI, PLAZA, TO_CASINO, TO_FOOD } from '../realMap/sunsetStationFacts.ts';
import './sunsetStationCatalogs';

/*
 * Sunset Station: from the north doors into a street of a small southern town where it is always the last ten minutes of the day: houses with shutters and balconies on both
 * sides, the front desk in one of them, a shop in another, the Sunset Bar under its copper hood in the middle. South of it the floor: a red carpet of mosaic rings, and in its
 * west half the Gaudi Bar under a canopy of plaster like a wood of bent trees, coloured glass between the branches. Then the wall of screens, and the food hall.
 */
const NAME = 'Sunset Station';
const PLASTER = 0xeadcc4;
const OCHRE = 0xdcb478;
const SAND = 0xd9c49c;
const WOOD = 0x5a3a26;
const COPPER = 0xc07a44;
const BRASS = 0xc89a58;
const COVE = 0xffdca0;
const RED = 0xa3161e;
const TEAL = 0x5f9088;
const GAUDI_LOOK: BarLook = { top: 0xf0e8dc, front: 0xe4d6c2, trim: 0xd8b070, stool: 0xc4242a, glow: 0xffc070, bartender: [0xf4efe4, 0x7a1418] };
const TOWN: BarLook = { top: 0xf2ece2, front: 0xe8ddcc, trim: BRASS, stool: TEAL, glow: 0xffd08a, bartender: [0xf4efe4, 0x3a5a56] };
const RAW: BarLook = { top: 0xe9e6de, front: 0x2f6a80, trim: 0xe9dcc2, stool: 0xc8743c, glow: 0xffe0a8, bartender: [0xf4f4f0, 0x24344a] };
const SLAB = "'Rockwell Extra Bold', Rockwell, 'Roboto Slab', Georgia, serif";
const SIGN = { family: SLAB };
type G = CanvasRenderingContext2D;

/** Half a sun with rays like flames, its middle at (x, y) on the ground line. */
function halfSun(g: G, x: number, y: number, r: number, c: readonly [string, string]): void {
  for (let i = 0; i < 11; i++) { const a = Math.PI + (i / 10) * Math.PI; const l = r * (i % 2 ? 1.7 : 2.3); const [p, q] = [Math.cos(a), Math.sin(a)]; g.fillStyle = c[i % 2]; g.beginPath(); g.moveTo(x + p * r * 0.9 - q * r * 0.17, y + q * r * 0.9 + p * r * 0.17); g.quadraticCurveTo(x + p * l * 0.7 - q * r * 0.3, y + q * l * 0.7 + p * r * 0.3, x + p * l, y + q * l); g.quadraticCurveTo(x + p * l * 0.6 + q * r * 0.1, y + q * l * 0.6 - p * r * 0.1, x + p * r * 0.9 + q * r * 0.17, y + q * r * 0.9 - p * r * 0.17); g.fill(); }
  g.fillStyle = c[1]; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.fill();
}

// ---------------------------------------------------------------- the street behind the doors

interface House { w: number; h: number; c: number; paint: number; roof: 'tile' | 'stone' | 'bow'; low: 'arch' | 'window' | 'none'; seed: number }
/** A house front along a wall, in the present frame of the kit: its middle at u, the room before it. */
function house(k: Kit, u: number, o: House, deep = 0.9): void {
  const { w, h, c, paint, seed } = o;
  k.box(vcMat(0.85), c, u, h / 2, deep / 2, w, h, deep);
  k.box(vcMat(0.8), 0x8a6a4c, u, 0.3, deep + 0.03, w, 0.6, 0.08);
  for (const s of [-1, 1]) for (let y = 0.75, i = 0; y < h - 0.5; y += 0.5, i++) k.quad(vcMat(0.8), i % 2 ? 0xe2d4ba : PLASTER, u + s * (w / 2 - (i % 2 ? 0.17 : 0.25)), y, deep + 0.02, i % 2 ? 0.34 : 0.5, 0.44);
  k.box(vcMat(0.8), PLASTER, u, 3.35, deep + 0.08, w, 0.2, 0.2);
  if (o.low === 'arch') {
    // a bow with a picture of tiles in it and a lamp: nobody can mistake it for a door
    k.box(vcMat(0.4), 0x2f6a80, u, 1.62, deep + 0.03, 1.5, 1.5, 0.03);
    k.cyl(vcMat(0.4), 0x2f6a80, u, 2.37, deep + 0.03, 0.75, 0.75, 0.03, 20, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) if (j < 5 || Math.abs(i - 2) < 2) k.quad(vcMat(0.35), [0xe8dcc0, 0xd8743a, 0x8cc0c8, 0xf0c050][(i * 3 + j * 5 + seed) % 4], u - 0.56 + i * 0.28, 1.02 + j * 0.28, deep + 0.055, (i + j) % 2 ? 0.12 : 0.22, (i + j) % 2 ? 0.22 : 0.12);
    bow(k, u, 2.37, 0.76, 0.24, 0.16, deep + 0.06, PLASTER);
    for (const s of [-1, 1]) k.box(vcMat(0.7), PLASTER, u + s * 0.88, 1.6, deep + 0.06, 0.24, 1.56, 0.16);
    k.box(vcMat(0.7), PLASTER, u, 0.76, deep + 0.12, 2.1, 0.12, 0.28);
  } else if (o.low === 'window') shutters(k, u, 1.2, deep, Math.min(1.5, w - 2.2), 1.5, paint, true, true);
  const n = w > 4.6 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const x = u + (n > 1 ? (i - 0.5) * w * 0.48 : 0);
    const out = (i + seed) % 2 === 0;
    shutters(k, x, 4.05, deep, 0.85, 1.7, paint, (i + seed) % 3 !== 1, !out);
    if (out) {
      k.box(vcMat(0.8), PLASTER, x, 3.94, deep + 0.36, 2.1, 0.14, 0.76);
      k.box(vcMat(0.4, 0.5), 0x2a2420, x, 4.78, deep + 0.7, 2.06, 0.05, 0.05);
      for (let j = 0; j < 12; j++) k.quad(vcMat(0.4, 0.5), 0x2a2420, x - 0.98 + j * 0.178, 4.4, deep + 0.72, 0.026, 0.76);
      for (const s of [-1, 1]) { k.box(vcMat(0.4, 0.5), 0x2a2420, x + s * 1.02, 4.4, deep + 0.36, 0.03, 0.78, 0.7); k.box(vcMat(0.8), PLASTER, x + s * 0.7, 3.72, deep + 0.22, 0.14, 0.34, 0.42); }
    }
  }
  if (o.roof === 'tile') eaves(k, u, h, deep - 0.25, w + 0.3);
  else if (o.roof === 'stone') { for (const [y, t, e] of [[h - 0.36, 0.14, 0.12], [h - 0.22, 0.14, 0.24], [h - 0.08, 0.16, 0.36]] as const) k.box(vcMat(0.8), PLASTER, u, y, deep + e / 2, w + 0.06, t, e + 0.1); for (let i = 0; i < w / 0.42; i++) k.box(vcMat(0.8), PLASTER, u - w / 2 + 0.2 + i * 0.42, h + 0.2, deep - 0.05, 0.13, 0.36, 0.13); k.box(vcMat(0.8), PLASTER, u, h + 0.42, deep - 0.05, w, 0.09, 0.22); }
  else { k.cyl(vcMat(0.85), c, u, h - 0.02, deep / 2, w * 0.3, w * 0.3, deep, 28, 0, Math.PI / 2); bow(k, u, h, w * 0.3, 0.16, 0.2, deep + 0.05, PLASTER, 13); for (const s of [-1, 1]) k.box(vcMat(0.8), PLASTER, u + s * w * 0.42, h + 0.05, deep, w * 0.17, 0.14, 0.24); k.cyl(glowMat(), 0xf6b85c, u, h + w * 0.1, deep + 0.03, w * 0.1, w * 0.1, 0.03, 16, 0, Math.PI / 2); }
  // a lamp of iron and amber glass on the corner
  k.box(vcMat(0.4, 0.5), 0x2a2420, u + w / 2 - 0.1, 2.95, deep + 0.18, 0.04, 0.04, 0.36);
  k.box(glowMat(), 0xffc46a, u + w / 2 - 0.1, 2.68, deep + 0.32, 0.16, 0.26, 0.16); k.box(vcMat(0.4, 0.5), 0x2a2420, u + w / 2 - 0.1, 2.85, deep + 0.32, 0.24, 0.07, 0.24);
}

const SQUARE = { x: 11930, z: 5915.6, w: 9.4, d: 4.4 } as const;
export function buildSunsetPlaza(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = PLAZA;
  roomShell(b, { name: 'Sunset Station • The Street', ...PLAZA, open: ['south'], openings: [{ side: 'north', at: DOOR.x, width: DOOR.half * 2, h: DOOR.h }], floor: plazaTiles(), tile: 3.6, wall: 0x54608a, base: 0x8a6a4c, baseH: 0.2, trim: 0x8a6a4c, ceiling: null, cans: 0, lamp: 0xffcf98, power: 13 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 4);
  const board = f.sheet.add(560, 200, (g, w, hh) => { g.fillStyle = '#7a1c14'; g.fillRect(0, 0, w, hh); g.strokeStyle = '#e8b050'; g.lineWidth = 7; g.strokeRect(9, 9, w - 18, hh - 18); halfSun(g, w / 2, hh * 0.52, 26, ['#ff8a2a', '#ffd24a']); g.fillStyle = '#fff0cc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 66px ${SLAB}`; g.fillText('SUNSET STATION', w / 2, hh * 0.76, w * 0.9); });
  const to = f.sheet.text(420, 70, 'CASINO  •  GAUDI BAR', '#fff0cc', '#7a1c14', SLAB);
  f.bar(SQUARE.x, SQUARE.z, SQUARE.w, SQUARE.d, TOWN, 'sun-plaza', 'The Sunset Bar (Sunset Station)', 'a tequila sunset, sangria, salted almonds', 19);
  b.shopSpots.push({ kind: 'bar', catalog: 'sun-plaza', position: new THREE.Vector3(SQUARE.x - SQUARE.w / 2 + 0.8, 0, SQUARE.z - SQUARE.d / 2 - 1.3), end: new THREE.Vector3(SQUARE.x + SQUARE.w / 2 - 0.8, 0, SQUARE.z - SQUARE.d / 2 - 1.3), radius: 2, label: 'The Sunset Bar (Sunset Station)', hint: 'a tequila sunset, sangria, salted almonds' });
  f.desk(x1 - 3, 5915.4, -Math.PI / 2, 8.6, { body: 0xe8ddcc, top: 0xf2ece2, line: 0xffc878, back: 0x7a4a30, shirt: 0xf4f4f0, vest: 0x7a1418 }, { text: 'HOTEL REGISTRATION', sub: 'THE KEYS ARE REAL, THE SKY IS NOT', fg: '#ffeac0', bg: '#5a2a1c', family: SLAB });
  store(f, x0 + 0.46, 5916.6, Math.PI / 2, 6.6, 3.1, { wood: WOOD, back: 0x8a6244, top: 0xe9dcc2, trim: BRASS, glow: 0xffd9a0, shirt: 0xf4efe4, vest: 0x3a5a56, goods: [0xd8743a, 0x2f6a80, 0xf0c050, 0xc4242a, 0xe9dcc2] }, { text: 'THE GIFT STATION', sub: 'SOUVENIRS OF A LONG EVENING', fg: '#ffe9c0', bg: '#2f5a56', family: SLAB }, { catalog: 'sun-shop', label: 'The Gift Station (Sunset Station)', hint: 'a shard of coloured glass, a clock tower four inches tall' });
  f.draw((k, _p, sheet) => {
    vestibule(b, k, DOOR, z0, { wall: 0xe2d0ac, frame: WOOD, mat: 0x7a1c14 }, true);
    townSky(k);
    // ---- the east side: houses, the desk in the ground floor of a long one
    k.at(x1 - 0.42, 0, 0, -Math.PI / 2, () => {
      house(k, 5904.4, { w: 5.2, h: 6.1, c: OCHRE, paint: 0x3f6a58, roof: 'tile', low: 'window', seed: 1 });
      house(k, 5924.2, { w: 5, h: 6.4, c: 0xd99a6c, paint: 0x4a5a7a, roof: 'stone', low: 'arch', seed: 2 });
      house(k, 5929.6, { w: 5.2, h: 5.8, c: PLASTER, paint: 0x9c3a2c, roof: 'tile', low: 'window', seed: 3 });
      house(k, 5934.7, { w: 4.6, h: 6.6, c: OCHRE, paint: 0x3f6a58, roof: 'bow', low: 'arch', seed: 4 });
      // (over the desk: the upper floor alone, on beams)
      k.box(vcMat(0.85), PLASTER, 5914.4, 5, 0.75, 14, 3, 1.5);
      for (let i = 0; i < 17; i++) k.box(vcMat(0.8), WOOD, 5907.9 + i * 0.82, 3.42, 0.95, 0.16, 0.2, 1.7);
      for (const u of [5910.2, 5914.4, 5918.6]) shutters(k, u, 4.2, 1.5, 0.95, 1.6, 0x9c3a2c, u !== 5914.4, true);
      eaves(k, 5914.4, 6.5, 1.2, 14.2);
    });
    // ---- the west side, the shop under a house of its own
    k.at(x0 + 0.42, 0, 0, Math.PI / 2, () => {
      house(k, -5904.6, { w: 5.4, h: 6.4, c: 0xd99a6c, paint: 0x4a5a7a, roof: 'stone', low: 'arch', seed: 5 });
      k.box(vcMat(0.85), OCHRE, -5914, 5.2, 0.5, 13.2, 3.4, 1);
      for (const u of [-5909.8, -5914, -5918.2]) shutters(k, u, 4.25, 1, 0.95, 1.6, 0x3f6a58, u === -5914 || u === -5909.8, true);
      k.box(vcMat(0.8), PLASTER, -5914, 3.62, 1.02, 13.2, 0.22, 0.16);
      eaves(k, -5914, 6.9, 0.7, 13.4);
      house(k, -5923.4, { w: 5, h: 5.9, c: PLASTER, paint: 0x3f6a58, roof: 'bow', low: 'none', seed: 6 });
      house(k, -5928.6, { w: 5.2, h: 6.5, c: OCHRE, paint: 0x9c3a2c, roof: 'tile', low: 'window', seed: 7 });
      house(k, -5933.9, { w: 5.2, h: 6, c: 0xd99a6c, paint: 0x4a5a7a, roof: 'stone', low: 'arch', seed: 8 });
    });
    // (the strips of wall left over between them)
    for (const [z, d] of [[5910.2, 6.2], [5920.4, 1.2]] as const) k.box(vcMat(0.85), OCHRE, x0 + 0.7, 1.75, z, 0.6, 3.5, d);
    k.box(vcMat(0.8), WOOD, x0 + 0.72, 3.3, 5916.6, 0.7, 0.42, 6.8);
    k.at(x0 + 1, 0, 5910.4, Math.PI / 2, () => shutters(k, 0, 1.15, 0, 1.5, 1.6, 0x3f6a58, true, true));
    for (const [z, d] of [[5909, 4], [5920.7, 2.2]] as const) k.box(vcMat(0.85), PLASTER, x1 - 0.7, 1.75, z, 0.6, 3.5, d);
    k.at(x1 - 1, 0, 5909, -Math.PI / 2, () => shutters(k, 0, 1.15, 0, 1.3, 1.6, 0x9c3a2c, true, true));
    // ---- over the way in and the way on: two bows, the name of the place, where it goes
    for (const s of [-1, 1]) k.at(DOOR.x + s * 7.7, 0, z0 + 0.42, 0, () => house(k, 0, { w: 7.2, h: 6.2, c: s > 0 ? PLASTER : OCHRE, paint: 0x3f6a58, roof: 'stone', low: 'window', seed: s + 3 }, 0.6));
    k.box(vcMat(0.85), OCHRE, DOOR.x, 5, z0 + 0.7, 8.4, 2.6, 0.6);
    sheet.quad(k, board, DOOR.x, 5, z0 + 1.02, 5.6, 2);
    k.at(DOOR.x, 0, z0 + 0.4, 0, () => eaves(k, 0, 6.3, 0.4, 8.6));
    const [lo, hi] = [TO_CASINO.x - TO_CASINO.half, TO_CASINO.x + TO_CASINO.half];
    k.at(0, 0, z1 - 0.1, Math.PI, () => {
      for (const s of [-1, 1]) house(k, -TO_CASINO.x + s * (TO_CASINO.half + 3.3), { w: 6.4, h: 6.5, c: s > 0 ? 0xd99a6c : OCHRE, paint: 0x4a5a7a, roof: 'tile', low: s > 0 ? 'arch' : 'window', seed: s + 6 }, 0.7);
      k.box(vcMat(0.85), PLASTER, -TO_CASINO.x, 5.4, 0.35, hi - lo, 2, 0.7);
      k.box(vcMat(0.8), WOOD, -TO_CASINO.x, 4.42, 0.4, hi - lo, 0.2, 0.9);
      sheet.quad(k, to, -TO_CASINO.x, 5.2, 0.72, 6.4, 1.06);
      eaves(k, -TO_CASINO.x, 6.4, 0.4, hi - lo);
    });
  });
  for (const [z, a, c] of [[5904.4, x1 - 1.4, x1], [5929.4, x1 - 1.4, x1]] as const) b.collider(a, c, z - (z > 5920 ? 7.8 : 2.7), z + (z > 5920 ? 7.8 : 2.7), 0, 6, true);
  for (const [z, d] of [[5904.6, 2.8], [5928.6, 7.9]] as const) b.collider(x0, x0 + 1.4, z - d, z + d, 0, 6, true);
  for (const s of [-1, 1]) { b.collider(DOOR.x + s * 7.7 - 3.7, DOOR.x + s * 7.7 + 3.7, z0, z0 + 1.1, 0, 6, true); b.collider(TO_CASINO.x + s * (TO_CASINO.half + 3.3) - 3.2, TO_CASINO.x + s * (TO_CASINO.half + 3.3) + 3.2, z1 - 0.9, z1, 0, 6, true); }
  // ---- a fountain in the wall of the house without a window: a basin of tiles, water from a lion's mouth painted by nobody in particular
  f.solid(x0 + 1.3, x0 + 2.5, 5922, 5924.8, 0.62, (k) => k.at(x0 + 1.32, 0, 5923.4, Math.PI / 2, () => {
    k.box(mosaic(), 0xffffff, 0, 0.3, 0.6, 2.7, 0.6, 1.16); k.box(vcMat(0.7), PLASTER, 0, 0.62, 0.6, 2.86, 0.1, 1.28); k.box(vcMat(0.05, 0.2), 0x3f8a9a, 0, 0.675, 0.6, 2.4, 0.02, 0.86);
    k.box(mosaic(), 0xffffff, 0, 1.7, 0.02, 2, 2, 0.06); k.cyl(mosaic(), 0xffffff, 0, 2.7, 0.02, 1, 1, 0.06, 24, 0, Math.PI / 2); bow(k, 0, 2.7, 1.02, 0.22, 0.18, 0.05, PLASTER);
    for (const s of [-1, 1]) k.box(vcMat(0.7), PLASTER, s * 1.13, 1.7, 0.05, 0.22, 2, 0.18);
    k.cyl(vcMat(0.4, 0.5), BRASS, 0, 1.75, 0.1, 0.17, 0.2, 0.14, 12, 0, Math.PI / 2); k.cyl(vcMat(0.05), 0xbfe6ee, 0, 1.2, 0.36, 0.025, 0.05, 1.06, 6);
  }));
  // ---- the hood of copper over the bar: broad above, leaves beaten into its throat, screens under it on both sides
  f.draw((k, _p, sheet) => {
    const { x, z } = SQUARE;
    for (const [y, w, d, t] of [[6.3, 10.6, 5.6, 0.34], [6.02, 10.1, 5.1, 0.26], [5.78, 9.3, 4.3, 0.26], [5.52, 8.5, 3.5, 0.3]] as const) k.box(vcMat(0.35, 0.6), y > 6.2 ? 0xd08a50 : COPPER, x, y, z, w, t, d);
    k.box(glowMat(), 0xffc888, x, 6.12, z, 10.3, 0.03, 5.3);
    k.box(vcMat(0.35, 0.6), 0xa8642e, x, 5, z, 7.6, 0.9, 2.6);
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) k.box(vcMat(0.35, 0.65), 0xe0a05c, x - 3.4 + i * 0.62 + (j - 2) * 0.07, 4.74 + j * 0.13 - Math.abs(j - 2) * 0.05, z + s * 1.32, 0.06, 0.34, 0.03, 0, 0, (j - 2) * 0.34);
    k.box(vcMat(0.5), 0x17130f, x, 3.72, z, 7.4, 1.64, 2.4);
    k.box(vcMat(0.35, 0.7), BRASS, x, 2.86, z, 7.6, 0.08, 2.6); k.box(glowMat(), 0xffd9a0, x, 2.8, z, 7, 0.03, 2.2);
    for (const s of [0, 1]) k.at(x, 3.72, z, s * Math.PI, () => { for (let i = 0; i < 3; i++) sheet.quad(k, px[(i + s) % 4], (i - 1) * 2.42, 0, 1.23, 2.34, 1.5); });
    for (const [p, q] of [[-3.7, -1.2], [3.7, -1.2], [-3.7, 1.2], [3.7, 1.2]]) k.box(vcMat(0.35, 0.7), BRASS, x + p, 1.9, z + q, 0.08, 1.9, 0.08);
  });
  // ---- where one sits before and behind it
  // (a clear way of two metres through their middle)
  for (const [i, u] of [-6.3, -2.6, 2.6, 6.3].entries()) {
    f.lowTable(11930 + u, 5925, 0xf2ece2, BRASS);
    f.chair(11930 + u - 1.15, 5925, Math.PI / 2, i % 2 ? 0xe0d0b4 : TEAL, BRASS, i === 1); f.chair(11930 + u + 1.15, 5925, -Math.PI / 2, i % 2 ? 0xe0d0b4 : TEAL, BRASS, i === 2);
  }
  f.draw((k) => { floorRect(k, swirls(), 11922, 11938, 5922.8, 5927.2, 0.034, 4.4); });
  for (const [x, z] of [[11921.2, 5903.9], [11938.8, 5903.9], [11922.4, 5930.6], [11937.6, 5930.6]] as const) f.solid(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 1.1, (k) => olive(k, x, z, z < 5910 ? 3 : 2.6, 0xb8683e));
  for (const [x, z] of [[11925.6, 5921.6], [11934.4, 5921.6], [11925.6, 5909.6], [11934.4, 5909.6]] as const) f.solid(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 1.05, (k) => { k.box(marble(), 0xffffff, x, 0.5, z, 0.66, 1, 0.66); k.box(vcMat(0.35, 0.7), BRASS, x, 1.03, z, 0.72, 0.06, 0.72); k.cyl(vcMat(0.35, 0.7), BRASS, x, 1.24, z, 0.05, 0.08, 0.36, 8); k.cyl(glowMat(), 0xffe6bc, x, 1.62, z, 0.2, 0.22, 0.46, 12); });
  idlers(f, [[11923.4, 5919.4, 1.2, 0xe8a02a], [11924.4, 5920, -2, 0x3a6ad8], [11936, 5932.6, 2.8, 0xd86aa8]]);
  f.finish('sunset-plaza', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: DOOR.x, width: DOOR.half * 2 }, { side: 'south', at: TO_CASINO.x, width: TO_CASINO.half * 2 }]));
}

// ---------------------------------------------------------------- the floor

/** Round the bar, the dealers with their backs to it. */
const TABLES = [
  { game: 'blackjack', u: -4.1, v: -11.1, rot: Math.PI }, { game: 'roulette', u: 4.1, v: -11.1, rot: Math.PI },
  { game: 'craps', u: -4.1, v: 11.1, rot: 0 }, { game: 'blackjack', u: 4.1, v: 11.1, rot: 0 },
  { game: 'blackjack', u: 11.1, v: -4.1, rot: Math.PI / 2 }, { game: 'roulette', u: 11.1, v: 4.1, rot: Math.PI / 2 },
  { game: 'blackjack', u: -11.1, v: -4.1, rot: -Math.PI / 2 }, { game: 'craps', u: -11.1, v: 4.1, rot: -Math.PI / 2 },
] as const;
const WALK = { x: 11930, half: 3.2, z0: 5965.2, z1: 5970.8 } as const;
const GAME = { x0: 11916.6, z0: 5973.4 } as const;

export function buildSunsetCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const cy = 7.2;
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 5);
  const stn = f.sheet.add(420, 84, (g, w, hh) => { g.fillStyle = '#17120f'; g.fillRect(0, 0, w, hh); g.textBaseline = 'middle'; g.font = "italic 900 62px 'Arial Narrow', Arial, sans-serif"; g.fillStyle = '#ffffff'; g.textAlign = 'right'; g.fillText('STN', w * 0.4, hh * 0.54, w * 0.36); g.fillStyle = '#ff4ab0'; g.textAlign = 'left'; g.fillText('SPORTS', w * 0.44, hh * 0.54, w * 0.5); });
  const gaudi = f.sheet.add(330, 110, (g, w, hh) => { g.fillStyle = '#efe3d2'; g.fillRect(0, 0, w, hh); g.font = "900 62px 'Harrington', 'Papyrus', 'Century Gothic', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; [...'GAUDI BAR'].forEach((c, i) => { g.fillStyle = ['#c4242a', '#1f5fa8', '#d8861e', '#1b8a7c'][i % 4]; g.save(); g.translate(28 + i * 34.4, hh / 2 + Math.sin(i * 1.4) * 9); g.rotate(Math.sin(i * 2.1) * 0.14); g.fillText(c, 0, 0); g.restore(); }); });
  const cage = f.sheet.text(512, 48, 'CASHIER  •  BOARDING PASS CLUB', '#4a2a1c', '#e2cfa8', SLAB);
  const pane = f.sheet.add(250, 330, (g, w, hh) => {
    const m = w / 3.2;
    g.save(); g.beginPath(); g.moveTo(8, hh); g.lineTo(8, w / 2); g.arc(w / 2, w / 2, w / 2 - 8, Math.PI, 0); g.lineTo(w - 8, hh); g.closePath(); g.fillStyle = '#160c0a'; g.fill(); g.clip();
    sunGlass(g, 3.2, hh / m, m, [1.6, 1.5], { rays: 15, reach: 1.5, far: 3.4, seed: 41 }); g.restore();
    g.lineWidth = 9; g.strokeStyle = '#d8c4a4'; g.beginPath(); g.moveTo(5, hh); g.lineTo(5, w / 2); g.arc(w / 2, w / 2, w / 2 - 5, Math.PI, 0); g.lineTo(w - 5, hh); g.stroke();
  });
  const odds = [0, 1].map((i) => f.sheet.add(280, 160, (g, w, hh) => { g.fillStyle = '#0a0f16'; g.fillRect(0, 0, w, hh); g.font = 'bold 13px Consolas, monospace'; g.textBaseline = 'middle'; const who = ['TABBIES', 'MOUSERS', 'KNIGHTS', 'ALLEY CATS', 'ACES', 'PIGEONS', 'STRAYS', 'TOMCATS', 'OWLS', 'COYOTES']; for (let r = 0; r < 9; r++) for (let c = 0; c < 2; c++) { const [x, y, n] = [c * (w / 2) + 8, (r + 0.5) * (hh / 9), r * 7 + c * 5 + i * 11]; g.fillStyle = r % 4 ? '#ffd24a' : '#ff6a9a'; g.fillText(r % 4 ? who[n % 10] : ['HOCKEY', 'FOOTBALL', 'NAPPING'][n % 3], x, y); if (r % 4) { g.fillStyle = n % 3 ? '#8df06a' : '#ff6a4a'; g.fillText(`${n % 2 ? '-' : '+'}${100 + ((n * 35) % 240)}`, x + w * 0.31, y); } } }));

  f.bar(GAUDI.x, GAUDI.z, 8, 0, GAUDI_LOOK, 'sun-gaudi', 'Gaudi Bar (Sunset Station)', 'the Mosaic Lizard, cava, milk in a cut glass', 61);
  // (it is round: he can order from the walk too, and from the back)
  for (const s of [-1, 1]) b.shopSpots.push({ kind: 'bar', catalog: 'sun-gaudi', position: new THREE.Vector3(GAUDI.x + s * 5.6, 0, GAUDI.z), radius: 2, label: 'Gaudi Bar (Sunset Station)', hint: 'the Mosaic Lizard, cava, milk in a cut glass' });
  windows(f, 11926.4, z1 - 0.46, Math.PI, 8.4, { wood: WOOD, top: 0x3a2a22, trim: BRASS, glow: 0xff9ac8, shirt: 0xf4f4f0, vest: 0x7a1418 }, { text: 'BETS AND TICKETS', sub: 'EVERY GAME  •  EVERY TRACK', fg: '#ffffff', bg: '#17120f' }, { catalog: sportsbookCatalog(NAME), label: `${NAME} Sportsbook`, hint: 'a betting slip, a parlay card, wings' }, 3.8);

  buildCasinoFloor(b, {
    id: 'sunset-station',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'north', at: TO_CASINO.x, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'north', at: TO_FOOD.x, width: TO_FOOD.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', plain: true, ceilingY: h - 0.1, trim: BRASS, cove: COVE, wainscot: 0x8a5a3c, upperWall: 0xe6d6b8, seat: 0xe8dcc8, slotThemes: [6, 1, 3, 5, 0, 2],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.75,
      wallFixtures: [{ kind: 'cage', side: 'south', u: 11875, w: 13 }, { kind: 'atm', side: 'south', u: 11890 }],
      paths: [[WALK.x - WALK.half - 0.4, WALK.x + WALK.half + 0.4, z0 + 0.6, WALK.z1], [11893, WALK.x + WALK.half, WALK.z0 - 0.4, WALK.z1 + 0.4], [TO_FOOD.x - 3.6, TO_FOOD.x + 3.6, z0 + 0.6, 5952], [x0 + 2.4, GAME.x0, z1 - 4.6, z1 - 2], [x1 - 4.4, x1 - 2.4, z0 + 0.6, WALK.z1]],
      keepOut: [[GAUDI.x - 19, GAUDI.x + 19, GAUDI.z - 19, GAUDI.z + 19], [GAME.x0, x1 - 0.6, GAME.z0, z1 - 0.6]],
    },
    carpet: ['#6e1016', '#d9a854', '#ecd9ac'],
    carpetMap: { map: swirls().map!.clone(), metres: 6.4 },
    wall: 0xe2d2b4,
    ceiling: 0xe4d6bc,
    light: 0xffd4a0,
    lamp: 32,
    slots: { accent: '#ff9a4a', topper: 0xffa04a, rows: [
      { x: 11901.6, z: z0 + 5, count: 7, along: 'z', facing: Math.PI / 2 },
      { x: 11907.6, z: z0 + 5, count: 7, along: 'z', facing: -Math.PI / 2 },
      { x: 11913.8, z: z0 + 5, count: 7, along: 'z', facing: Math.PI / 2 },
      { x: 11919.8, z: z0 + 5, count: 7, along: 'z', facing: -Math.PI / 2 },
    ] },
    slotLabel: 'Sunset Station Slots',
    tables: TABLES.map((t) => ({ game: t.game, x: GAUDI.x + t.u, z: GAUDI.z + t.v, rot: t.rot, label: `Sunset Station ${t.game[0].toUpperCase()}${t.game.slice(1)}` })),
    felt: 0x1f6a6a,
    guard: { kick: [DOOR.x, DOOR.z - 6] },
    pickups: [{ x: GAUDI.x + 3, y: 1.35, z: GAUDI.z + 2.6, amount: 5, label: 'Gaudi Bar Pack' }],
    tourists: [
      { pts: [[11929, z0 + 2], [11929, 5967], [11896, 5967], [11929, 5967]], prop: 'camera' },
      { pts: [[11931.4, 5969.4], [11896, 5969.4], [11889, 5953], [11886, z0 + 2], [11889, 5953], [11896, 5969.4]], prop: 'yard-drink' },
    ],
  });

  // ---- the canopy: plaster and glass, its trees solid
  for (const t of TREES) { const r = t.inner ? 0.56 : 0.66; b.collider(t.x - r, t.x + r, t.z - r, t.z + r, 0, 4.4, true); b.collider(t.x - 1.3, t.x + 1.3, t.z - 1.3, t.z + 1.3, 4.4, cy); }
  b.collider(x0, x1, z0, z1, cy, h);
  const skies = [{ x: 11911, z: 5953.4, rx: 12.6, rz: 7.2 }, { x: 11905, z: 5984, rx: 9, rz: 7.4 }];
  f.draw((k, _p, sheet) => {
    canopy(k);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; blownLamp(k, GAUDI.x + Math.cos(a) * 6.3, 3.2, GAUDI.z + Math.sin(a) * 6.3, 5.4, i); }
    // stone under the bar, broken tiles round its counter and up its tower
    k.add(new THREE.CircleGeometry(7.9, 48).rotateX(-Math.PI / 2), marble(), 0xffffff, GAUDI.x, 0.034, GAUDI.z);
    k.add(new THREE.RingGeometry(7.6, 7.9, 48).rotateX(-Math.PI / 2), mosaic(), 0xffffff, GAUDI.x, 0.038, GAUDI.z);
    const ring = new THREE.CylinderGeometry(4.03, 4.03, 0.86, 40, 1, true);
    const uv = ring.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 0.6);
    k.add(ring, mosaic(), 0xffffff, GAUDI.x, 0.6, GAUDI.z);
    k.cyl(vcMat(0.35, 0.6), BRASS, GAUDI.x, 2.72, GAUDI.z, 0.94, 0.8, 0.2, 20);
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4; tv(k, sheet, px[i], GAUDI.x + Math.sin(a) * 0.8, 3.42, GAUDI.z + Math.cos(a) * 0.8, 1.7, a); }
    // (its top: a bud of broken tiles, like the chimneys on a roof in Barcelona)
    const bud = new THREE.LatheGeometry(([[0.62, 0], [0.7, 0.12], [0.42, 0.3], [0.3, 0.5], [0.44, 0.78], [0.5, 1.02], [0.36, 1.3], [0.14, 1.56], [0, 1.72]] as const).map(([r, y]) => new THREE.Vector2(r, y)), 18);
    const buv = bud.attributes.uv; for (let i = 0; i < buv.count; i++) buv.setXY(i, buv.getX(i) * 2, buv.getY(i));
    k.add(bud, mosaic(), 0xffffff, GAUDI.x, 3.92, GAUDI.z);
    // its name between the trees on the side of each walk
    for (const [x, z, r] of [[GAUDI.x + 17, GAUDI.z, Math.PI / 2], [GAUDI.x + 6, GAUDI.z - 16.4, Math.PI]] as const) { k.box(vcMat(0.7), 0xe9dccb, x - Math.sin(r) * 0.06, 4.35, z - Math.cos(r) * 0.06, r === Math.PI ? 3.5 : 0.1, 1.26, r === Math.PI ? 0.1 : 3.5); sheet.quad(k, gaudi, x, 4.35, z, 3.3, 1.1, r); for (const s of [-1.2, 1.2]) k.cyl(vcMat(0.4, 0.6), 0x241c18, x + (r === Math.PI ? s : 0), 5.7, z + (r === Math.PI ? 0 : s), 0.02, 0.02, 1.6, 5); }
    // ---- over the rest: plaster with two pieces of the evening in it
    openCeiling(k, x0 + 0.3, x1 - 0.3, z0 + 0.3, z1 - 0.3, cy, skies, 0xe6d8be);
    for (const [i, s] of skies.entries()) {
      skyBit(k, s.x, h - 0.16, s.z, s.rx * 2 + 1, s.rz * 2 + 1, i * 0.4);
      const n = 44; const at = (j: number, e: number): [number, number] => { const a = (j / n) * Math.PI * 2; return [s.x + Math.cos(a) * (s.rx + e), s.z + Math.sin(a) * (s.rz + e)]; };
      for (let j = 0; j < n; j++) { const [[p, q], [t, v]] = [at(j, 0.1), at(j + 1, 0.1)]; const l = Math.hypot(t - p, v - q) + 0.06; const r = Math.atan2(-(v - q), t - p); k.box(vcMat(0.7), PLASTER, (p + t) / 2, cy - 0.06, (q + v) / 2, l, 0.24, 0.3, r); k.box(glowMat(), 0xffc88a, (p + t) / 2, cy + 0.14, (q + v) / 2, l, 0.05, 0.1, r); }
    }
    for (let z = z0 + 2.4; z < WALK.z0; z += 3.4) for (const u of [-1.7, 1.7]) k.can(WALK.x + u, cy - 0.02, z, 0.12, 0xffeccc);
    for (let x = 11896; x < x1; x += 3.4) for (const z of [WALK.z0 + 1.4, WALK.z1 - 1.4]) k.can(x, cy - 0.02, z, 0.12, 0xffeccc);
    // ---- the walks: the same stone as in the street, a border of broken tiles
    floorRect(k, plazaTiles(), WALK.x - WALK.half, WALK.x + WALK.half, z0 + 0.1, WALK.z1, 0.034, 3.6);
    floorRect(k, plazaTiles(), 11893.6, WALK.x - WALK.half, WALK.z0, WALK.z1, 0.034, 3.6);
    floorRect(k, plazaTiles(), TO_FOOD.x - 3, TO_FOOD.x + 3, z0 + 0.1, 5949.4, 0.034, 3.6);
    for (const [a, c, p, q] of [[WALK.x + WALK.half, WALK.x + WALK.half + 0.3, z0 + 0.5, WALK.z1], [WALK.x - WALK.half - 0.3, WALK.x - WALK.half, z0 + 0.5, WALK.z0], [11893.6, WALK.x + WALK.half + 0.3, WALK.z1, WALK.z1 + 0.3], [11893.6, WALK.x - WALK.half, WALK.z0 - 0.3, WALK.z0], [TO_FOOD.x - 3.3, TO_FOOD.x - 3, z0 + 0.5, 5949.4], [TO_FOOD.x + 3, TO_FOOD.x + 3.3, z0 + 0.5, 5949.4]] as const) floorRect(k, mosaic(), a, c, p, q, 0.037, 2);
  });
  // ---- the wall of screens: a dark ceiling with deep squares, red couches on a red carpet with pale lines
  f.draw((k, _p, sheet) => {
    const [a, c, p, q] = [GAME.x0, x1 - 0.5, GAME.z0, z1 - 0.5];
    floorRect(k, stripes(), a, c, p, q, 0.034, 4.2);
    k.box(vcMat(0.9), 0x2a1c16, (a + c) / 2, cy - 0.2, (p + q) / 2, c - a, 0.24, q - p);
    for (let x = a; x <= c + 0.1; x += (c - a) / 6) k.box(vcMat(0.7), WOOD, x, cy - 0.5, (p + q) / 2, 0.3, 0.5, q - p);
    for (let z = p; z <= q + 0.1; z += (q - p) / 6) k.box(vcMat(0.7), 0x64422c, (a + c) / 2, cy - 0.46, z, c - a, 0.44, 0.3);
    for (const [x, z, w, d] of [[a - 0.1, (p + q) / 2, 0.16, q - p], [(a + c) / 2, p - 0.1, c - a, 0.16]] as const) { k.box(vcMat(0.6), WOOD, x, cy - 0.65, z, w + 0.1, 0.9, d + 0.1); k.box(glowMat(), 0xffc070, x, cy - 1.12, z, w, 0.05, d); }
    sheet.quad(k, stn, a - 0.27, cy - 0.65, p + 6, 4.4, 0.86, -Math.PI / 2); sheet.quad(k, stn, a + 5.6, cy - 0.65, p - 0.27, 4.4, 0.86, Math.PI);
    const X = x1 - 0.62;
    k.box(vcMat(0.6), 0x14110f, X, 3.5, 5984.6, 0.1, 4.6, 21.6);
    for (const i of [-1, 0, 1]) sheet.quad(k, px[i + 1], X - 0.08, 3.9, 5984.6 + i * 4.35, 4.2, 2.6, -Math.PI / 2);
    for (const [i, z] of [5976.2, 5993].entries()) sheet.quad(k, odds[i], X - 0.08, 3.9, z, 4, 2.6, -Math.PI / 2);
    for (let i = 0; i < 6; i++) tv(k, sheet, px[(i * 2) % 5], X - 0.06, 1.9, 5976.4 + i * 3.3, 1.5, -Math.PI / 2);
    // (and on both sides of the windows for the bets)
    for (const [i, x] of [11917.4, 11919.9, 11933, 11935.5].entries()) tv(k, sheet, px[(i * 3) % 5], x, 2.9, z1 - 0.42, 2.1, Math.PI);
    for (const y of [5.5, 1.2]) k.box(glowMat(), 0xff7ab8, X - 0.1, y, 5984.6, 0.05, 0.05, 21.2);
  });
  for (const [i, z] of [5977.4, 5981.8, 5986.2].entries()) {
    f.sofa(11932.6, z, Math.PI / 2, 3.2, RED, WOOD, i === 1 ? [0.7] : []); f.lowTable(11934.4, z, 0xe9dcc8, WOOD);
    f.chair(11927.4, z - 0.8, Math.PI / 2, RED, WOOD, i === 2); f.chair(11927.4, z + 0.8, Math.PI / 2, RED, WOOD, i === 0); f.lowTable(11929, z, 0xe9dcc8, WOOD);
    f.sofa(11921.8, z + 2.2, Math.PI / 2, 2.6, RED, WOOD, i === 1 ? [-0.5] : []); f.lowTable(11923.6, z + 2.2, 0xe9dcc8, WOOD);
  }
  // ---- a pillar with screens on all sides at the corner of it, as wide as a man is tall
  f.solid(11920.6, 11922, 5976.4, 5977.8, cy, (k, _p, sheet) => { k.box(vcMat(0.7), 0x3a261c, 11921.3, cy / 2, 5977.1, 1.4, cy, 1.4); for (let i = 0; i < 4; i++) { const r = (i * Math.PI) / 2; for (let u = -0.6; u < 0.7; u += 0.2) k.box(vcMat(0.6), WOOD, 11921.3 + Math.sin(r) * 0.71 + Math.cos(r) * u, cy / 2, 5977.1 + Math.cos(r) * 0.71 - Math.sin(r) * u, r % Math.PI ? 0.05 : 0.1, cy, r % Math.PI ? 0.1 : 0.05); for (const y of [2.2, 3.2]) tv(k, sheet, px[(i + (y > 3 ? 2 : 0)) % 5], 11921.3 + Math.sin(r) * 0.77, y, 5977.1 + Math.cos(r) * 0.77, 1.3, r); } });
  // ---- the walls: panels of plaster, windows of coloured glass between them with a light behind
  f.draw((k, _p, sheet) => {
    const wall = (x: number, z: number, w: number, rot: number, panes: readonly number[]): void => k.at(x, 0, z, rot, () => {
      k.box(vcMat(0.8), 0x8a5a3c, 0, 0.2, 0.04, w, 0.4, 0.08);
      k.box(vcMat(0.7), PLASTER, 0, 5.7, 0.12, w, 0.3, 0.24); k.box(vcMat(0.7), PLASTER, 0, 5.46, 0.06, w, 0.16, 0.14);
      k.box(glowMat(), COVE, 0, 5.9, 0.16, w - 0.1, 0.04, 0.05);
      for (const u of panes) { sheet.quad(k, pane, u, 3.5, 0.1, 2.35, 3.1); for (const s of [-1, 1]) { k.box(vcMat(0.7), PLASTER, u + s * 1.35, 2.75, 0.1, 0.26, 5.1, 0.2); k.box(vcMat(0.7), SAND, u + s * 1.35, 0.55, 0.12, 0.36, 0.3, 0.26); } k.box(vcMat(0.7), PLASTER, u, 1.84, 0.14, 2.7, 0.16, 0.3); }
    });
    const [a, c] = [TO_FOOD.x - TO_FOOD.half, TO_FOOD.x + TO_FOOD.half];
    wall(x0 + 0.6, (z0 + z1) / 2, z1 - z0 - 1.2, Math.PI / 2, [-24, -16, -8, 0, 8, 16, 24]);
    wall((x0 + a) / 2, z0 + 0.6, a - x0, 0, [-7.6, 0, 7.6]);
    wall((c + TO_CASINO.x - TO_CASINO.half) / 2, z0 + 0.6, TO_CASINO.x - TO_CASINO.half - c, 0, [-13, -4.4, 4.4, 13]);
    wall((x0 + GAME.x0) / 2, z1 - 0.6, GAME.x0 - x0, Math.PI, [-27, -22, 24, 28]);
    wall(x1 - 0.6, (z0 + GAME.z0) / 2, GAME.z0 - z0, -Math.PI / 2, [-13, -4.4, 4.4, 13]);
    k.box(vcMat(0.6), SAND, 11875, 5.05, z1 - 0.9, 12, 0.86, 0.16);
    sheet.quad(k, cage, 11875, 5.05, z1 - 1, 8, 0.75, Math.PI);
  });
  wayBoard(f, WALK.x, 4.7, z0 + 7, 0, 4.6, ['GAUDI BAR  •  TABLES  →', '←  STN SPORTS', 'CASHIER  →'], cy, { wood: WOOD, fg: '#ffe9c0', bg: '#7a1c14' });
  for (const [x, z] of [[11924.8, 5941], [11935.4, 5941], [11879.6, 5941.4], [11892.6, 5941.4], [11857.4, 5941], [11857.4, 5995]] as const) f.solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 1.1, (k) => olive(k, x, z, 2.4, 0x2f6a80));
  f.finish('sunset-station', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: TO_CASINO.x, width: TO_CASINO.half * 2 }, { side: 'north', at: TO_FOOD.x, width: TO_FOOD.half * 2 }]));
}

// ---------------------------------------------------------------- the food hall

const RAIL = { x: 11897.6, z: 5923.4 } as const;
export function buildSunsetFood(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = FOOD;
  roomShell(b, { name: 'Sunset Station • Food Court', ...FOOD, open: ['south'], floor: clayTiles(), tile: 3.4, wall: 0xe6d0a4, base: 0x2f6a80, baseH: 1.05, trim: 0x8a4a30, ceiling: 0xd8c096, cans: 0, lamp: 0xffd09a, power: 15 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 3);
  const over = f.sheet.add(420, 170, (g, w, hh) => { g.fillStyle = '#2f5a56'; g.fillRect(0, 0, w, hh); g.strokeStyle = '#e8b050'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, hh - 16); halfSun(g, w / 2, hh * 0.5, 22, ['#ff8a2a', '#ffd24a']); g.fillStyle = '#fff0cc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 52px ${SLAB}`; g.fillText('FOOD COURT', w / 2, hh * 0.75, w * 0.86); });
  const oyster = f.sheet.text(420, 64, 'OYSTER BAR', '#fff0cc', '#2f6a80', SLAB);
  f.food(x0 + 6, z0 + 1.06, 0, 9.4, 3.9, 0xc8402a, { ...SIGN, text: 'FATBURGER', fg: '#ffe24a', bg: '#b81c16', sub: 'EVERYTHING ON IT' }, 'sun-burger', 'Fatburger (Sunset Station)', 'the fat one with an egg, onion rings', 0xffe2b0, [0xb8642c, 0xe8c050], { shirt: 0xf4f4f0, vest: 0xb81c16 });
  f.food(x0 + 16.6, z0 + 1.06, 0, 9.4, 3.9, 0x3f6a3a, { ...SIGN, text: 'PASTA CUCINA', fg: '#fff0d4', bg: '#3f6a3a', sub: 'LONG OR SHORT' }, 'sun-pasta', 'Pasta Cucina (Sunset Station)', 'spaghetti, one meatball, garlic bread', 0xffd9a0, [0xd8442a, 0xf0d080], { shirt: 0xf4f4f0, vest: 0x3f6a3a });
  f.food(x0 + 27.2, z0 + 1.06, 0, 9.4, 3.9, 0x6a4028, { ...SIGN, text: 'LETICIA’S COCINA', fg: '#ffe0a0', bg: '#4a2a50', sub: 'FOLLOW THE LIME' }, 'sun-taco', 'Leticia’s Cocina (Sunset Station)', 'three street tacos, queso, corn on a stick', 0xffc070, [0xe0a83a, 0x7aa84a], { shirt: 0x1a1a1e, vest: 0xd8743a });
  f.food(x0 + 37.8, z0 + 1.06, 0, 9.4, 3.9, 0x5aa0c0, { ...SIGN, text: 'SCOOPS', fg: '#ffffff', bg: '#c8508a', sub: 'THE COLD WINDOW' }, 'sun-cone', 'Scoops (Sunset Station)', 'vanilla, cherry, an empty waffle cone', 0xe6f4ff, [0xf6ead0, 0xe88aa8], { shirt: 0xf4f4f0, vest: 0x5aa0c0 });
  const { x: ox, z: oz } = RAIL;
  f.bar(ox, oz, 6.6, 0, RAW, 'sun-oyster', 'Oyster Bar (Sunset Station)', 'a pan roast, six on the half shell, chowder', 77);
  b.shopSpots.push({ kind: 'bar', catalog: 'sun-oyster', position: new THREE.Vector3(ox - 4.8, 0, oz), radius: 2, label: 'Oyster Bar (Sunset Station)', hint: 'a pan roast, six on the half shell, chowder' });
  f.draw((k, _p, sheet) => {
    // the oyster bar's roof: a ring of clay tiles on posts, its name on two sides, blown lamps under it
    k.cyl(vcMat(0.7), 0x2f6a80, ox, 4.5, oz, 3.4, 3.4, 0.7, 32); k.cyl(vcMat(0.6), 0xe9dcc2, ox, 4.1, oz, 3.5, 3.5, 0.1, 32); k.cyl(vcMat(0.6), 0xe9dcc2, ox, 4.9, oz, 3.5, 3.5, 0.1, 32);
    k.cyl(glowMat(), 0xffdca4, ox, 4.04, oz, 3.1, 3.1, 0.03, 32);
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; k.box(vcMat(0.8), [0xb8623e, 0xa85636, 0xc4704a][i % 3], ox + Math.sin(a) * 2.9, 5.32, oz + Math.cos(a) * 2.9, 0.46, 0.09, 1.6, a, 0.42); }
    for (const [a, r] of [[0, 0], [-1, -Math.PI / 2]] as const) sheet.quad(k, oyster, ox + a * 3.44, 4.5, oz + (a ? 0 : 3.44), 3.8, 0.58, r);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; blownLamp(k, ox + Math.cos(a) * 2.5, 2.7, oz + Math.sin(a) * 2.5, 4.05, i); }
    // ---- overhead: beams of dark wood both ways, lamps of blown glass over the tables
    for (let x = x0 + 2.2; x < x1; x += 4.4) k.box(vcMat(0.8), WOOD, x, h - 0.42, (z0 + z1) / 2, 0.34, 0.5, z1 - z0 - 0.8);
    for (let z = z0 + 2; z < z1; z += 1.1) k.box(vcMat(0.8), 0x7a5236, (x0 + x1) / 2, h - 0.22, z, x1 - x0 - 0.8, 0.14, 0.16);
    for (const [i, [x, z]] of ([[11870, 5915], [11876, 5919.6], [11882.6, 5915], [11889, 5918.6], [11870, 5925.6], [11877.4, 5929.4], [11886, 5933.4]] as const).entries()) for (const [u, v, y] of [[0, 0, 3.5], [0.6, 0.4, 3.95]] as const) blownLamp(k, x + u, y, z + v, h - 0.4, i * 3 + y);
    // ---- the side walls: bows with a painted town behind them, screens in two; the way in under a bow of its own
    for (const [x, r] of [[x0 + 0.42, Math.PI / 2], [x1 - 0.42, -Math.PI / 2]] as const) for (const [i, z] of [5911.4, 5917.6, 5923.8, 5930].entries()) k.at(x, 0, z, r, () => {
      bow(k, 0, 3.4, 1.7, 0.36, 0.3, 0.1, 0xb86a48, 13);
      for (const s of [-1, 1]) { k.box(vcMat(0.7), PLASTER, s * 1.88, 2.2, 0.1, 0.38, 2.4, 0.3); k.box(vcMat(0.7), 0xb86a48, s * 1.88, 3.36, 0.12, 0.5, 0.14, 0.36); }
      if (i % 2) tv(k, sheet, px[i % 3], 0, 2.9, 0.08, 2.7, 0);
      else { k.box(glowMat(), 0xf0a868, 0, 2.6, 0.03, 3.3, 1.9, 0.03); k.cyl(glowMat(), 0xd88a78, 0, 3.4, 0.03, 1.66, 1.66, 0.03, 24, 0, Math.PI / 2); for (let j = 0; j < 7; j++) { const [w, t] = [0.44 + (j % 3) * 0.12, 0.6 + ((j * 5) % 4) * 0.28]; k.box(vcMat(0.9), [0x8a4a34, 0x9a5a3e, 0x7a4030][j % 3], -1.42 + j * 0.47, 1.65 + t / 2, 0.06, w, t, 0.03); k.box(glowMat(), 0xffdc90, -1.42 + j * 0.47, 1.6 + t * 0.7, 0.085, 0.07, 0.12, 0.01); } k.box(vcMat(0.8), PLASTER, 0, 1.6, 0.12, 3.6, 0.12, 0.3); }
    });
    k.box(vcMat(0.8), WOOD, TO_FOOD.x, 4.5, z1 - 0.5, TO_FOOD.half * 2, 0.24, 0.5);
    for (const s of [1, -1]) sheet.quad(k, over, TO_FOOD.x, 5.4, z1 - 0.5 + s * 0.16, 3.8, 1.54, s > 0 ? 0 : Math.PI);
    k.box(vcMat(0.7), 0x2f5a56, TO_FOOD.x, 5.4, z1 - 0.5, 3.9, 1.64, 0.28);
    floorRect(k, plazaTiles(), TO_FOOD.x - 5.8, TO_FOOD.x + 5.8, z1 - 0.3, CASINO.z0 + 0.7, 0.034, 3.6);
  });
  for (const [i, z] of [5922.4, 5929.4].entries()) for (const [j, x] of [11868.4, 11873, 11877.6].entries()) booth(f, x, z, 0, i ? 0x2f6a80 : 0xb8502e, 0xf2ece2, (i + j) % 2 === 0, 0x8a5a3a);
  for (const [i, [x, z]] of ([[11868.4, 5914.8], [11873.6, 5916.4], [11879.4, 5914.6], [11884.8, 5917], [11890.2, 5914.4], [11896.6, 5916.6], [11904.4, 5923], [11884.6, 5923.6], [11890, 5929.8], [11904, 5914.8], [11903.6, 5931.6]] as const).entries()) patioTable(f, x, z, i % 2 ? 0xe8b050 : 0x2f6a80, 0x9a6a42, 0x2a2420, i % 3);
  f.solid(11866.2, 11879.8, 5925.7, 5926.3, 1.1, (k) => { k.box(vcMat(0.8), 0xe9dcc2, 11873, 0.42, 5926, 13.6, 0.84, 0.6); k.box(vcMat(0.7), 0xb86a48, 11873, 0.87, 5926, 13.7, 0.08, 0.7); for (let i = 0; i < 46; i++) k.box(vcMat(0.85), [0x4c7a34, 0x5f9142, 0x3c6529, 0xd8486a][i % 4], 11866.5 + i * 0.29, 1, 5926 + ((i % 3) - 1) * 0.14, 0.28, 0.32, 0.08, i * 1.3, 0.3); });
  for (const [x, z] of [[11865.6, 5936], [11906.4, 5936], [11893.4, 5935.6]] as const) f.solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 1.1, (k) => olive(k, x, z, 2.6, 0x2f6a80));
  idlers(f, [[11870.4, 5909.4, Math.PI, 0x2a5a8a], [11880.6, 5909.6, Math.PI, 0xe8a02a], [11891.4, 5909.4, Math.PI, 0xd86aa8], [11902, 5909.6, Math.PI, 0x5a6a3a]]);
  f.finish('sunset-food', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_FOOD.x, width: TO_FOOD.half * 2 }]));
}
