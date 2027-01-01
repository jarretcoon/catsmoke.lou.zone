import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { BRONZE, CREAM, ESPRESSO, LAMP, STEEL, bamboo, bench, bottles, cloud, hollow, ink, onyx, panes, pier, plinth, redBlocks, redWall, ribbons, screen, slate, slot, split, striped, swivel, vases, weaveWood } from './alianteArt';
import { askewPassageWest, doorLineX } from './askewPassage';
import { buildCasinoFloor } from './casinos';
import { mat } from './props';
import { glowMat, ropeLine, vcMat, type Kit } from './interiorKit';
import { booth, idlers, patioTable, roomShell, screens, tv } from './loungeKit';
import { planks, slabs } from './mResortArt';
import { Fitout, type BarLook } from './newFloorKit';
import { lid, rod } from './santaFeStationArt';
import { uvScale } from './themedKit';
import { deskRow, store, wayBoard, windows } from './valleyRooms';
import { sportsbookCatalog } from './walkinFixtures';
import { floorRect, gateOf } from './walkinKit';
import { CASINO, DOOR, ETA, FOOD, HALL, LIME, MRKT, PASSAGE, PIT, TO_CASINO, TO_FOOD, TO_MRKT } from '../realMap/alianteFacts.ts';
import './alianteCatalogs';

/*
 * Aliante, after photographs of its rooms: a hall of travertine between piers of split limestone with lamplit screens in them, the front desk of onyx under a dark slab, a cloud of orange
 * glass; then the casino on its dark blue carpet, the tables under frames of dark timber with long slots of light, the Salted Lime round and red under its lamp of empty bottles, the ETA
 * Lounge with its shelves of red glass, the races under blue with two rings of amber; the food court; and MRKT, a green bar with a tower of coloured glass over it.
 */
const NAME = 'Aliante';
const SAND = 0xd9c6a2;
const WALL = 0xe2d2b2;
const RED = 0xff2a50;
const NAVY = 0x14283c;
const COVE = 0xffd48a;
const SANS = "'Century Gothic', Futura, 'Trebuchet MS', Arial, sans-serif";
const LIME_LOOK: BarLook = { top: 0x3a3c3e, front: 0xc8cdd0, trim: 0x5a4636, stool: 0xc89a5a, glow: 0xffc870, bartender: [0xf4efe4, 0x1b1b20] };
const ETA_LOOK: BarLook = { top: 0xcfc4b8, front: 0x2a1c1a, trim: 0x3a1418, stool: 0x1e1618, glow: RED, bartender: [0x1a1a1e, 0x1a1a1e] };
const MRKT_LOOK: BarLook = { top: 0x4a7a4a, front: 0x86b46a, trim: 0x2a1e18, stool: 0x33241c, glow: 0xb8f070, bartender: [0xf4f4f0, 0x1a1a1e] };

const framed = (k: Kit, sheet: Fitout['sheet'], px: ReturnType<Fitout['sheet']['add']>, u: number, y: number, v: number, w: number, h = w, rim = 0xb0b4b4): void => { k.box(vcMat(0.35, 0.6), rim, u, y, v + 0.03, w + 0.12, h + 0.12, 0.06); sheet.quad(k, px, u, y, v + 0.07, w, h, 0, 0xffffff, true); k.box(glowMat(), 0xfff0cc, u, y + h / 2 + 0.24, v + 0.2, w * 0.5, 0.03, 0.05); k.box(vcMat(0.35, 0.6), BRONZE, u, y + h / 2 + 0.27, v + 0.14, w * 0.54, 0.05, 0.16); };
/** Plaster overhead, a little light of its own: nothing in these rooms shines up at it. */
const PLAIN = (): THREE.Material => mat(0xefe2c6, 0.9, 0, { emissive: 0xffe0b0, emissiveIntensity: 0.2 });
/** Split stone before a wall, from y0 to y1, in the wall's frame. */
const stone = (k: Kit, u: number, v: number, w: number, y0: number, y1: number, d = 0.2): void => { const g = new THREE.BoxGeometry(w, y1 - y0, d); uvScale(g, w / 2.4, (y1 - y0) / 2.4); k.add(g, split(), 0xffffff, u, (y0 + y1) / 2, v + d / 2); };
const planksAt = (k: Kit, x: number, y: number, z: number, w: number, h: number, d: number): void => { const g = new THREE.BoxGeometry(w, h, d); uvScale(g, Math.max(w, d) / 2.4, Math.min(w, d) > 1 ? Math.min(w, d) / 2.4 : 0.3); k.add(g, weaveWood(), 0xffffff, x, y, z); };

// ---------------------------------------------------------------- the hall with the front desk

export function buildAlianteHall(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = HALL;
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const pz = (PASSAGE.z0 + PASSAGE.z1) / 2;
  roomShell(b, { name: `${NAME} Casino Lobby`, ...HALL, open: ['east'], openings: [{ side: 'west', at: pz, width: PASSAGE.z1 - PASSAGE.z0, h: PASSAGE.h }], floor: slabs(), tile: 4.6, wall: WALL, trim: 0xb89a6c, ceiling: 0xecdcba, cans: 0, lamp: 0xffd6a0, power: 22 });
  const f = new Fitout(b, NAME, [1024, 768]);
  const bars = screen(f);
  const lamps = onyx(f);
  const art = striped(f);
  const wash = ink(f);
  const to = f.sheet.text(420, 52, 'CASINO', '#fff2d8', '#2a1e18', SANS);
  const back = f.sheet.text(420, 52, 'WAY OUT, IF YOU MUST', '#fff2d8', '#2a1e18', SANS);
  const dz = z0 + 2.1;
  f.desk(cx, dz, 0, 11, { body: 0x8a7452, top: 0xf0e6d0, line: 0xffc878, back: 0x33261e, shirt: 0xf4f0e4, vest: 0x2a2624 }, { text: 'FRONT DESK', sub: 'CHECK IN. TURN ROUND TWICE. LIE DOWN.', fg: '#ffe2ae', bg: '#2a1e18', family: SANS });
  store(f, x0 + 0.46, -19709.4, Math.PI / 2, 8, 3.3, { wood: 0x3a2a20, back: 0xd8c6a4, top: 0xe8dcc4, trim: 0x9aa0a2, glow: COVE, shirt: 0x2a2624, vest: 0x3a9ac8, goods: [0x3a9ac8, 0xe8792a, 0xf0e8d8, 0x3a8a4a, 0x1c4a7a] }, { text: 'ALIANTE GIFT SHOP', sub: 'BIRDS OF GLASS. HANDS OFF. PAWS TOO.', fg: '#ffffff', bg: '#2a6a9a', family: SANS }, { catalog: 'aliante-shop', label: 'Aliante Gift Shop', hint: 'a blue glass bird, a pool towel, a cap with a bird on it' });
  f.draw((k, _p, sheet) => {
    // ---- behind the desk: dark wood to the slab, the long fire of stripes lit from above; before it the onyx
    k.at(cx, 0, z0 + 0.4, 0, () => {
      planksAt(k, 0, 2.6, 0.03, 15.4, 5.2, 0.1);
      for (const u of [-5.15, 0, 5.15]) { sheet.quad(k, art[0], u / 1.45, 4.08, 0.48, 3.5, 1.1, 0, 0xffffff, false); } k.box(vcMat(0.4, 0.3), ESPRESSO, 0, 4.08, 0.42, 10.9, 1.24, 0.08); k.box(glowMat(), 0xfff0c0, 0, 4.76, 0.5, 10.8, 0.05, 0.08);
      for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) k.box(vcMat(0.4, 0.3), i % 2 ? 0x4a3828 : 0x2a1e18, s * 6.7, 0.9 + i * 0.9, 0.12, 1.9, 0.72, 0.06); }
    });
    k.at(cx, 0, dz, 0, () => { for (const u of [-3.65, 0, 3.65]) sheet.quad(k, lamps, u, 0.76, 0.412, 3.6, 0.54); for (let i = 0; i < 22; i++) k.box(vcMat(0.5), i % 2 ? 0x7a6444 : 0x957d58, -5.25 + i * 0.5, 0.3, 0.42, 0.46, 0.3, 0.05); for (const s of [-1, 1]) { k.cyl(vcMat(0.2, 0.2), 0xf0f4f0, s * 5, 1.34, 0.1, 0.1, 0.08, 0.3, 10); for (let i = 0; i < 9; i++) { const a = i * 2.4; k.add(new THREE.SphereGeometry(0.06, 6, 4), vcMat(0.8), [0xffd24a, 0xf8f4e8, 0xe8792a][i % 3], s * 5 + Math.cos(a) * 0.13, 1.56 + (i % 3) * 0.08, 0.1 + Math.sin(a) * 0.13); k.cyl(vcMat(0.8), 0x4a7a34, s * 5 + Math.cos(a) * 0.06, 1.5, 0.1 + Math.sin(a) * 0.06, 0.01, 0.01, 0.16, 4); } } });
    // the slab over it, lamps in its underside, light over its back
    planksAt(k, cx, 5.35, z0 + 2.9, 15.6, 0.44, 5); k.box(glowMat(), COVE, cx, 5.62, z0 + 2.8, 15, 0.06, 4.4); for (let i = 0; i < 6; i++) for (const v of [2.2, 4.3]) k.can(cx - 6.2 + i * 2.48, 5.12, z0 + v, 0.1, 0xfff0d0);
    // ---- the ceiling: a frame of cream, a higher field with slots of light going both ways
    const y = h - 0.9;
    lid(k, PLAIN(), 0xffffff, x0 + 0.3, x1, z0 + 0.3, z1 - 0.3, y, 1, [[cx, cz + 1.6, 9.4, 9]]);
    lid(k, PLAIN(), 0xffffff, cx - 9.4, cx + 9.4, cz - 7.4, cz + 10.6, h - 0.06, 1);
    for (const s of [-1, 1]) { k.box(vcMat(0.9), 0xe4d2ac, cx + s * 9.45, y + 0.42, cz + 1.6, 0.12, 0.84, 18.1); k.box(vcMat(0.9), 0xe4d2ac, cx, y + 0.42, cz + 1.6 + s * 9.05, 18.9, 0.84, 0.12); k.box(glowMat(), COVE, cx + s * 9.3, y + 0.16, cz + 1.6, 0.08, 0.06, 17.6); k.box(glowMat(), COVE, cx, y + 0.16, cz + 1.6 + s * 8.9, 18.2, 0.06, 0.08); k.box(vcMat(0.5), BRONZE, cx + s * 9.34, y - 0.04, cz + 1.6, 0.3, 0.1, 18.3); k.box(vcMat(0.5), BRONZE, cx, y - 0.04, cz + 1.6 + s * 8.94, 19, 0.1, 0.3); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) slot(k, cx - 6.6 + i * 4.4 + (j % 2) * 1.2, h - 0.08, cz - 4.8 + j * 3.3, 1.9, 0.12);
    for (const [x, z] of [[x0 + 2, z1 - 2], [x0 + 2, cz], [x1 - 1.6, z1 - 2], [x1 - 1.6, z0 + 6], [cx, z1 - 1.4]] as const) k.can(x, y - 0.01, z, 0.14, 0xffecc8);
    // ---- the long walls: stone below a band of light, washes of ink in steel frames
    k.at(0, 0, z1 - 0.4, Math.PI, () => { stone(k, -cx, 0.02, x1 - x0 - 1, 0, 1.1, 0.1); k.box(vcMat(0.4), 0xd8c6a2, -cx, 1.14, 0.1, x1 - x0 - 1, 0.08, 0.2); for (const [i, u] of [-8.6, -4.3, 0, 4.3, 8.6].entries()) framed(k, sheet, wash[i % 3], -cx + u, 2.9, 0.02, 1.9); });
    k.at(x0 + 0.4, 0, 0, Math.PI / 2, () => {
      const [a, c] = [-PASSAGE.z0 + 0.3, -z0 - 0.4]; stone(k, a + 0.7, 0.02, 1.4, 0, 6.2, 0.24); stone(k, (a + 1.4 + c) / 2, 0.02, c - a - 1.4, 0, 1.1, 0.1); k.box(vcMat(0.4), 0xd8c6a2, (a + 1.4 + c) / 2, 1.14, 0.1, c - a - 1.4, 0.08, 0.2); framed(k, sheet, art[1], 19716.4, 2.9, 0.02, 2.6, 0.84);
      // (over the shop: three long boards of dark wood with light behind them)
      for (let i = 0; i < 3; i++) { k.box(glowMat(), COVE, 19709.4, 4.02 + i * 0.66, 0.03, 8.4, 0.05, 0.03); k.box(vcMat(0.4, 0.3), i % 2 ? 0x4a3828 : 0x2a1e18, 19709.4, 4.34 + i * 0.66, 0.1, 8.6, 0.5, 0.12); }
    });
    for (const [a, c] of [[z0 + 0.4, TO_CASINO.z - TO_CASINO.half], [TO_CASINO.z + TO_CASINO.half, z1 - 0.4]] as const) k.at(x1 - 0.4, 0, (a + c) / 2, -Math.PI / 2, () => { stone(k, 0, 0, c - a, 0, 1.1, 0.1); k.box(vcMat(0.4), 0xd8c6a2, 0, 1.14, 0.08, c - a, 0.08, 0.2); });
    for (const s of [-1, 1]) k.at(cx + s * 10.3, 0, z0 + 0.4, 0, () => { stone(k, 0, 0.02, 4.8, 0, 1.1, 0.1); k.box(vcMat(0.4), 0xd8c6a2, 0, 1.14, 0.1, 4.8, 0.08, 0.2); framed(k, sheet, wash[s > 0 ? 2 : 0], 0, 2.9, 0.02, 1.9); });
    // ---- the way on: two piers of stone, a beam of dark wood with its word
    const [lo, hi] = [TO_CASINO.z - TO_CASINO.half, TO_CASINO.z + TO_CASINO.half];
    for (const [a, c] of [[z0 + 0.1, lo], [hi, z1 - 0.1]] as const) k.box(vcMat(0.75), WALL, x1 - 0.2, h / 2, (a + c) / 2, 0.4, h, c - a);
    k.box(vcMat(0.75), WALL, x1 - 0.2, (4.5 + h) / 2, TO_CASINO.z, 0.4, h - 4.5, hi - lo); planksAt(k, x1 - 0.2, 4.62, TO_CASINO.z, 0.7, 0.5, hi - lo + 0.4); sheet.quad(k, to, x1 - 0.6, 5.24, TO_CASINO.z, 4.6, 0.57, -Math.PI / 2); sheet.quad(k, back, x1 + 0.27, 5.24, TO_CASINO.z, 4.6, 0.57, Math.PI / 2); for (const s of [-0.56, 0.23]) k.box(vcMat(0.5), ESPRESSO, x1 + s + (s < 0 ? 0.01 : -0.01), 5.24, TO_CASINO.z, 0.04, 0.7, 4.8);
    for (const [u, px] of [[-19717, 0], [-19696.6, 1]] as const) k.at(x1 - 0.4, 0, u, -Math.PI / 2, () => framed(k, sheet, wash[px], 0, 2.9, 0.02, 1.9));
    // ---- rugs, the cloud of glass over the table of onyx
    for (const [a, c, p, q, t] of [[cx - 4.4, cx + 3.4, -19707.6, -19701.4, 0x3a2a20], [cx - 5.6, cx + 5.6, z0 + 4, z0 + 7.4, 0xa88e68]] as const) { k.box(vcMat(0.95), t, (a + c) / 2, 0.036, (p + q) / 2, c - a, 0.012, q - p); for (const e of [0.25, 0.4]) { k.box(vcMat(0.95), t === 0x3a2a20 ? 0x5a4230 : 0x8a7250, (a + c) / 2, 0.038, p + e, c - a - 0.5, 0.012, 0.06); k.box(vcMat(0.95), t === 0x3a2a20 ? 0x5a4230 : 0x8a7250, (a + c) / 2, 0.038, q - e, c - a - 0.5, 0.012, 0.06); } }
    cloud(k, cx - 0.5, 4.5, -19704.5, 1.9, 0.9, h - 0.06);
  });
  for (const [a, c] of [[z0, TO_CASINO.z - TO_CASINO.half], [TO_CASINO.z + TO_CASINO.half, z1]] as const) b.collider(x1 - 0.4, x1, a, c, 0, h, true);
  b.collider(x0, x1, z0, z1, h - 0.9, h);
  // ---- the table under it: onyx and marble, vases, two stools one may sit on
  f.solid(cx - 2, cx + 1, -19705, -19704, 1.02, (k, _p, sheet) => {
    k.box(vcMat(0.25), 0xf2ead8, cx - 0.5, 0.98, -19704.5, 3.1, 0.1, 1.06); for (const s of [-1, 1]) k.box(vcMat(0.3), 0xe4d8bc, cx - 0.5 + s * 1.3, 0.47, -19704.5, 0.4, 0.94, 0.96); k.box(vcMat(0.3), 0xe4d8bc, cx - 0.5, 0.5, -19704.5, 0.2, 0.9, 0.9);
    for (const s of [0, Math.PI]) sheet.quad(k, lamps, cx - 0.5, 0.86, -19704.5 + Math.cos(s) * 0.535, 3, 0.18, s); k.box(vcMat(0.4), ESPRESSO, cx - 0.5, 1.08, -19704.5, 1.3, 0.1, 0.4); vases(k, cx - 0.5, 1.13, -19704.5); bamboo(k, cx + 0.75, 1.03, -19704.5, 1.2, 3); bamboo(k, cx - 1.75, 1.03, -19704.5, 1.2, 4);
  });
  for (const [x, z] of [[cx - 1.1, -19703.3], [cx + 0.1, -19703.3]] as const) { b.collider(x - 0.3, x + 0.3, z - 0.26, z + 0.26, 0, 0.5, true); b.seat({ kind: 'bench', x, y: 0, z, h: 0.5, yaw: 0, furniture: true, reach: 1.2 }); f.draw((k) => { k.box(vcMat(0.6), 0xd89a4a, x, 0.46, z, 0.6, 0.1, 0.5); k.box(vcMat(0.5), ESPRESSO, x, 0.37, z, 0.6, 0.07, 0.5); for (const s of [-1, 1]) { k.box(vcMat(0.5), ESPRESSO, x + s * 0.25, 0.17, z, 0.07, 0.34, 0.46); } k.box(vcMat(0.5), ESPRESSO, x, 0.05, z, 0.5, 0.07, 0.1); }); }
  // ---- piers, four tables with bamboo, benches before the desk, where one waits
  for (const [x, z, lit] of [[cx - 9, z0 + 6.6, [0, 1, 3]], [cx + 9, z0 + 6.6, [0, 3]], [cx - 9, PASSAGE.z0 - 2.4, [1, 2, 3]], [cx + 9, z1 - 3, [2, 3]]] as const) pier(f, bars, x, z, 1.5, h - 0.9, lit);
  for (let i = 0; i < 4; i++) { const x = cx + 4.6 + (i % 2) * 1.5 - (i > 1 ? 14.2 : 0) + (i > 1 ? 3 : 0); const z = z0 + 8.7; if (i < 2) plinth(f, x, z); else plinth(f, cx - 6.1 - (i - 2) * 1.5, z); f.draw((k) => bamboo(k, i < 2 ? x : cx - 6.1 - (i - 2) * 1.5, 0.84, z, 1.5, i + 11)); }
  for (const x of [cx - 2.4, cx + 2.4]) bench(f, x, z0 + 5.7, 2.6);
  f.draw((k) => { for (const x of [cx - 5.2, cx + 5.2]) ropeLine(k, x, z0 + 3.7, x, z0 + 6.6, 0xa8acae, 0x3a2a20); });
  f.sofa(cx + 4.4, z1 - 1.5, Math.PI, 3.2, 0xb0683a, BRONZE, [0.7]); f.lowTable(cx + 4.4, z1 - 3.3, 0xe8dcc4, BRONZE); f.chair(cx + 3.2, z1 - 5, 0, 0x6a5a48, BRONZE, true); f.chair(cx + 5.6, z1 - 5, 0, 0x6a5a48, BRONZE);
  // (the bronze shape by the doors: nobody knows, everybody nods)
  f.solid(-747.3, -746.3, -19693.3, -19692.3, 0.8, (k) => { const [x, z] = [-746.8, -19692.8]; k.box(vcMat(0.3), 0xe8dcc4, x, 0.4, z, 1, 0.8, 1); k.add(new THREE.LatheGeometry(([[0.16, 0], [0.24, 0.3], [0.18, 0.62], [0.07, 0.86], [0.12, 1.1], [0.15, 1.36], [0.05, 1.7], [0.09, 1.94], [0.02, 2.2]] as const).map(([r, y]) => new THREE.Vector2(r, y)), 16), vcMat(0.3, 0.7), 0x6a4a2c, x, 0.8, z); });
  idlers(f, [[cx - 2.2, dz + 1.9, Math.PI, 0xe8d8b8], [cx - 1.2, dz + 1.9, Math.PI + 0.3, 0x3a6a8a], [cx + 7, -19701, -1.9, 0xa83a2a]]);
  // ---- the way in, askew: dark posts, sand on the walls, a brown mat
  askewPassageWest(b, DOOR, PASSAGE, { wall: mat(0xd8c6a4, 0.7), floor: mat(0x5a4636, 0.9), ceiling: mat(0xe8d8b8, 0.85) });
  b.zone(`${NAME} Casino Lobby`, DOOR.x - 1, x0, PASSAGE.z0, PASSAGE.z1);
  f.draw((k) => {
    for (const [z, s] of [[PASSAGE.z0 + 0.02, 1], [PASSAGE.z1 - 0.02, -1]] as const) { const from = doorLineX(DOOR, z) + 0.5; for (let x = from + 0.3; x < x0; x += 1.3) k.box(vcMat(0.4, 0.5), BRONZE, x, PASSAGE.h / 2, z + s * 0.05, 0.1, PASSAGE.h, 0.1); k.box(glowMat(), 0xffb868, (from + x0) / 2, 2.5, z + s * 0.03, x0 - from, 0.05, 0.03); k.box(vcMat(0.4, 0.5), BRONZE, (from + x0) / 2, 0.15, z + s * 0.05, x0 - from, 0.3, 0.06); }
    for (const x of [x0 - 1.4, x0 - 3.6]) slot(k, x, PASSAGE.h - 0.02, pz, 0.14, 2.6);
    k.at(x0 + 0.4, 0, pz, Math.PI / 2, () => { const w = PASSAGE.z1 - PASSAGE.z0; k.box(vcMat(0.4, 0.5), BRONZE, 0, PASSAGE.h + 0.12, 0.06, w + 0.5, 0.26, 0.16); for (const s of [-1, 1]) k.box(vcMat(0.4, 0.5), BRONZE, s * (w / 2 + 0.12), PASSAGE.h / 2, 0.06, 0.24, PASSAGE.h, 0.16); });
  });
  b.light(0xffd0a0, 8, 10, x0 - 2.6, 2.9, pz, 0.9);
  const gate = gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: pz, width: PASSAGE.z1 - PASSAGE.z0 }, { side: 'east', at: TO_CASINO.z, width: TO_CASINO.half * 2 }]);
  gate.minX = DOOR.x - 1.6;
  f.finish('aliante-hall', gate);
}

// ---------------------------------------------------------------- the casino

const TABLES = [
  { game: 'blackjack', u: -12.9, v: -4.3, rot: Math.PI }, { game: 'roulette', u: -4.4, v: -4.3, rot: Math.PI }, { game: 'blackjack', u: 4.4, v: -4.3, rot: Math.PI }, { game: 'craps', u: 12.7, v: -4.3, rot: Math.PI },
  { game: 'craps', u: -12.7, v: 4.3, rot: 0 }, { game: 'blackjack', u: -4.4, v: 4.3, rot: 0 }, { game: 'roulette', u: 4.4, v: 4.3, rot: 0 }, { game: 'blackjack', u: 12.9, v: 4.3, rot: 0 },
] as const;
const PAD = { a: 17, c: 8 } as const;
/** The race book in the northeast corner; round the Salted Lime; the floor of the ETA Lounge. */
const BOOK = { x0: -662.6, x1: -643.6, z0: -19749.4, z1: -19727.6 } as const;
const ROUND = 9.2;
const BLACK = { x0: -687.6, x1: -667.4, z0: -19742.6, z1: -19729.4 } as const;
const WALK = { z: -19703.6, half: 3.6 } as const;

export function buildAlianteCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const cy = 5.8;
  const f = new Fitout(b, NAME, [1024, 1280]);
  const px = screens(f, 5);
  const wash = ink(f);
  const bars = screen(f);
  const glass = redBlocks(f);
  const cage = f.sheet.text(512, 48, 'CHIPS IN  •  CASH OUT', '#fff2d8', '#2a1e18', SANS);
  const eta = f.sheet.add(260, 90, (g, w, hh) => { g.fillStyle = '#1a0c10'; g.fillRect(0, 0, w, hh); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff2a50'; g.shadowBlur = 14; g.fillStyle = '#ffc0cc'; g.font = `bold 62px ${SANS}`; g.fillText('ETA', w * 0.36, hh * 0.54, w * 0.5); g.font = `24px ${SANS}`; g.fillText('LOUNGE', w * 0.77, hh * 0.6, w * 0.36); });
  const lime = f.sheet.add(420, 76, (g, w, hh) => { g.fillStyle = '#4a3426'; g.fillRect(0, 0, w, hh); g.strokeStyle = '#c8a878'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, hh - 10); g.fillStyle = '#9ad84a'; g.beginPath(); g.arc(46, hh / 2, 23, 0, 7); g.fill(); g.fillStyle = '#eafac0'; g.beginPath(); g.arc(46, hh / 2, 18, 0, 7); g.fill(); g.fillStyle = '#8acc3a'; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(46 + Math.cos(a) * 3, hh / 2 + Math.sin(a) * 3); g.arc(46, hh / 2, 16, a - 0.3, a + 0.3); g.fill(); } g.fillStyle = '#fff2d8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = "bold 42px Rockwell, Georgia, serif"; g.fillText('THE SALTED LIME', w * 0.58, hh * 0.54, w * 0.74); });
  const band = f.sheet.add(1000, 60, (g, w, hh) => {
    g.fillStyle = '#060c1c'; g.fillRect(0, 0, w, hh); g.textBaseline = 'middle'; g.font = 'bold 24px Arial';
    const who = ['1. OLD SOCK 0.317', '2. HAIRBALL 0.310', '3. NINTH LIFE 0.308', '4. WARM HOOD 0.300', '5. TWO TAILS 0.291'];
    who.forEach((t, i) => { g.fillStyle = i % 2 ? '#ffd24a' : '#ffffff'; g.fillText(t, 12 + i * 198, 18, 184); g.fillStyle = '#3a5a8a'; g.fillRect(202 + i * 198, 6, 2, 26); });
    g.font = '19px Arial'; g.fillStyle = '#8fd8ff'; g.fillText('CAT LEAVES GAME IN THIRD INNING, GIVES NO REASON  •  DOGS LOSE AGAIN  •  RAIN DELAY IN A DESERT  •  SCORES TO FOLLOW, EVENTUALLY', 12, 45, w - 24);
  });
  const odds = [0, 1].map((i) => f.sheet.add(280, 150, (g, w, hh) => { g.fillStyle = '#081024'; g.fillRect(0, 0, w, hh); g.font = 'bold 12px Consolas, monospace'; g.textBaseline = 'middle'; const who = ['GLASS BIRD', 'SECOND CHAIR', 'LATE FLIGHT', 'SALTY', 'POOL TOWEL', 'NINE LEFT', 'WET PAW', 'SLOW FRIDAY', 'NOT THE DOG', 'LINT']; for (let r = 0; r < 9; r++) { const n = r * 3 + i * 5; const y = (r + 0.5) * (hh / 9); g.fillStyle = r ? '#ffd24a' : '#8fd8ff'; g.textAlign = 'left'; g.fillText(r ? `${r}  ${who[n % 10]}` : ['RACE 4  •  SIX FURLONGS', 'RACE 7  •  ONE MILE'][i], 10, y); if (r) { g.textAlign = 'right'; g.fillStyle = n % 3 ? '#8df06a' : '#ff8a4a'; g.fillText(`${2 + ((n * 7) % 28)}-1`, w - 12, y); } } }));

  // ---- the two bars, the counter for the races
  const salt = { catalog: 'aliante-lime', label: 'The Salted Lime (Aliante Casino)', hint: 'a salted margarita, tacos, guacamole for one paw' };
  f.bar(LIME.x, LIME.z, 7.2, 0, LIME_LOOK, salt.catalog, salt.label, salt.hint, 41);
  for (const [sx, sz] of [[-1, 0], [1, 0], [0, -1]] as const) b.shopSpots.push({ kind: 'bar', ...salt, position: new THREE.Vector3(LIME.x + sx * 5, 0, LIME.z + sz * 5), radius: 2 });
  const [ex, ez] = [(BLACK.x0 + BLACK.x1) / 2, ETA.z];
  const red = { catalog: 'aliante-eta', label: 'ETA Lounge (Aliante)', hint: 'the red shelf, a martini, warm milk, shaken' };
  f.bar(ex, ez, 13, 4.6, ETA_LOOK, red.catalog, red.label, red.hint, 17);
  b.shopSpots.push({ kind: 'bar', ...red, position: new THREE.Vector3(ex - 5.7, 0, ez - 3.5), end: new THREE.Vector3(ex + 5.7, 0, ez - 3.5), radius: 2 });
  windows(f, x1 - 0.46, -19738.4, -Math.PI / 2, 10, { wood: 0x1c2c40, top: 0xd8d4cc, trim: 0xb0a488, glow: 0xffb04a, shirt: 0xf4f4f0, vest: NAVY }, { text: 'RACE & SPORTS', sub: 'FORM A LINE. THEN REGRET IT.', fg: '#ffffff', bg: '#14283c', family: SANS }, { catalog: sportsbookCatalog(NAME), label: `${NAME} Sportsbook`, hint: 'a betting slip, a parlay card, wings' }, 3.8);

  buildCasinoFloor(b, {
    id: 'aliante',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'west', at: TO_CASINO.z, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'north', at: TO_FOOD.x, width: TO_FOOD.half * 2, inner: true }, { side: 'south', at: TO_MRKT.x, width: TO_MRKT.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', plain: true, ceilingY: h - 0.05, trim: 0xb0a488, cove: COVE, wainscot: ESPRESSO, upperWall: WALL, seat: 0x8a4a26, slotThemes: [1, 4, 0, 2, 6, 3],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.72,
      wallFixtures: [{ kind: 'cage', side: 'south', u: -709, w: 13 }, { kind: 'atm', side: 'south', u: -698 }],
      paths: [[x0 + 0.4, LIME.x - ROUND, -19710.4, WALK.z + WALK.half], [TO_MRKT.x - 4.4, TO_MRKT.x + 4.4, WALK.z, z1 - 0.4], [TO_FOOD.x - 6.2, TO_FOOD.x + 6.2, z0 + 0.4, PIT.z - PAD.c], [PIT.x - PAD.a - 1, BOOK.x0, PIT.z - PAD.c - 2.6, PIT.z - PAD.c], [x0 + 0.4, -722.4, z0, -19710]],
      keepOut: [[PIT.x - PAD.a - 0.4, PIT.x + PAD.a + 0.4, PIT.z - PAD.c - 0.6, PIT.z + PAD.c + 0.6], [LIME.x - ROUND - 1, x1 - 0.4, LIME.z - ROUND - 1, z1], [BOOK.x0 - 0.6, x1, z0, BOOK.z1 + 0.4], [BLACK.x0 - 0.6, BLACK.x1 + 0.6, BLACK.z0 - 0.4, BLACK.z1 + 0.6]],
    },
    carpet: ['#1a2638', '#d08a42', '#2f4a66'],
    carpetMap: { map: ribbons().map!.clone(), metres: 6.2 },
    wall: WALL,
    ceiling: 0xd8c8a8,
    light: 0xffd6a4,
    lamp: 36,
    slots: { accent: '#4ab0e8', topper: 0xe8792a, rows: [
      { x: -715.4, z: -19735, count: 9, along: 'x', facing: 0 },
      { x: -715.4, z: -19741, count: 9, along: 'x', facing: 0 },
      { x: -715.4, z: -19747, count: 9, along: 'x', facing: 0 },
      { x: -677.6, z: -19747, count: 11, along: 'x', facing: 0 },
      { x: -657, z: -19722.4, count: 11, along: 'x', facing: 0 },
      { x: -717, z: -19727.4, count: 7, along: 'x', facing: 0 },
    ] },
    slotLabel: `${NAME} Slots`,
    tables: TABLES.map((t) => ({ game: t.game, x: PIT.x + t.u, z: PIT.z + t.v, rot: t.rot, label: `${NAME} ${t.game[0].toUpperCase()}${t.game.slice(1)}` })),
    felt: 0x1f5a86,
    guard: { kick: [DOOR.x + DOOR.out[0] * 6, DOOR.z + DOOR.out[1] * 6] },
    pickups: [{ x: LIME.x + 3.2, y: 1.35, z: LIME.z + 1.6, amount: 5, label: 'Salted Lime Pack' }],
    tourists: [
      { pts: [[x0 + 2, -19704], [-690, -19704], [-690, -19697], [-690, -19704], [-674, -19704], [-690, -19704]], prop: 'camera' },
      { pts: [[-722.8, -19706], [-722.8, -19731.4], [-700, -19731.4], [-700, -19748], [-700, -19729.6], [-672, -19727.9], [-700, -19729.6], [-722.8, -19731.4]], prop: 'yard-drink' },
    ],
  });

  // ---- overhead: cream with raised fields, dark timber over the tables, blue over the races, a round of yellow light over the Lime
  b.collider(x0, x1, z0, z1, cy, h);
  f.draw((k, _p, sheet) => {
    const [bx, bz, ba, bc] = [(BOOK.x0 + BOOK.x1) / 2, (BOOK.z0 + BOOK.z1) / 2, (BOOK.x1 - BOOK.x0) / 2, (BOOK.z1 - BOOK.z0) / 2];
    const [ea, ec] = [(BLACK.x1 - BLACK.x0) / 2, (BLACK.z1 - BLACK.z0) / 2];
    const em = (BLACK.z0 + BLACK.z1) / 2;
    const trays = [[-716, -19739, 7, 7.4], [-698.4, -19703.4, 23.4, 2.9]] as const;
    lid(k, PLAIN(), 0xffffff, x0 + 0.3, x1 - 0.3, z0 + 0.3, z1 - 0.3, cy, 1, [[PIT.x, PIT.z, PAD.a, PAD.c], [bx, bz, ba, bc], [ex, em, ea, ec], [LIME.x, LIME.z, ROUND], ...trays]);
    for (const [x, z, a, c] of trays) {
      lid(k, PLAIN(), 0xffffff, x - a, x + a, z - c, z + c, cy + 0.7, 1);
      for (const s of [-1, 1]) { k.box(vcMat(0.9), 0xd2bf98, x, cy + 0.35, z + s * (c + 0.05), a * 2 + 0.2, 0.7, 0.1); k.box(vcMat(0.9), 0xd2bf98, x + s * (a + 0.05), cy + 0.35, z, 0.1, 0.7, c * 2); k.box(glowMat(), COVE, x, cy + 0.14, z + s * (c - 0.1), a * 2 - 0.3, 0.06, 0.08); k.box(glowMat(), COVE, x + s * (a - 0.1), cy + 0.14, z, 0.08, 0.06, c * 2 - 0.3); k.box(vcMat(0.5), BRONZE, x, cy - 0.04, z + s * (c + 0.06), a * 2 + 0.5, 0.1, 0.34); k.box(vcMat(0.5), BRONZE, x + s * (a + 0.06), cy - 0.04, z, 0.34, 0.1, c * 2 + 0.2); }
      const [n, m] = [Math.max(2, Math.round(a / 2.4)), Math.max(1, Math.round(c / 2.2))];
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) slot(k, x - a + ((i + 0.5) * a * 2) / n, cy + 0.68, z - c + ((j + 0.5) * c * 2) / m + (i % 2 ? 0.5 : -0.5), 2, 0.12);
    }
    // the tables: a field of dark boards, beams both ways, slots of light between them
    lid(k, weaveWood(), 0xffffff, PIT.x - PAD.a, PIT.x + PAD.a, PIT.z - PAD.c, PIT.z + PAD.c, 7.2, 2.4);
    for (const s of [-1, 1]) { planksAt(k, PIT.x, 6.45, PIT.z + s * (PAD.c + 0.1), PAD.a * 2 + 0.6, 1.7, 0.36); planksAt(k, PIT.x + s * (PAD.a + 0.1), 6.45, PIT.z, 0.36, 1.7, PAD.c * 2 + 0.2); k.box(glowMat(), 0xffc070, PIT.x, 5.72, PIT.z + s * (PAD.c - 0.14), PAD.a * 2 - 0.4, 0.05, 0.06); k.box(glowMat(), 0xffc070, PIT.x + s * (PAD.a - 0.14), 5.72, PIT.z, 0.06, 0.05, PAD.c * 2 - 0.4); }
    for (let i = 0; i < 7; i++) planksAt(k, PIT.x - 14.4 + i * 4.8, 6.5, PIT.z, 0.34, 0.6, PAD.c * 2);
    for (const v of [-5.2, 0, 5.2]) planksAt(k, PIT.x, 6.8, PIT.z + v, PAD.a * 2, 0.4, 0.3);
    for (let i = 0; i < 8; i++) for (const v of [-4.3, 4.3]) { const x = PIT.x - 16.8 + i * 4.8; if (Math.abs(x - PIT.x) > PAD.a - 1.2) continue; slot(k, x, 7.16, PIT.z + v, 2.6, 0.16, 0xffe8c0); }
    for (const u of [-12.8, -4.4, 4.4, 12.8]) for (const v of [-4.3, 4.3]) { const [x, z] = [PIT.x + u, PIT.z + v]; k.box(glowMat(), 0xffd898, x, 4.9, z, 1.5, 0.34, 0.5); for (const e of [-0.2, 0.2]) k.box(vcMat(0.5), BRONZE, x, 4.9 + e, z, 1.62, 0.06, 0.62); for (const s of [-0.5, 0.5]) k.cyl(vcMat(0.3, 0.8), STEEL, x + s, 5.95, z, 0.012, 0.012, 1.8, 4); }
    // the races: blue sky, two hollows with rings of amber, the band of news above the screens
    lid(k, mat(0x2f5f90, 0.8, 0, { emissive: 0x2a5a90, emissiveIntensity: 0.25 }), 0xffffff, bx - ba, bx + ba, bz - bc, bz + bc, 6.6, 1, [[bx - 1.5, bz + 5, 3.7], [bx + 1.8, bz - 4.6, 2.9]]); hollow(k, bx - 1.5, bz + 5, 3.7, 6.6, 0.9); hollow(k, bx + 1.8, bz - 4.6, 2.9, 6.6, 0.9);
    for (const s of [-1, 1]) { k.box(vcMat(0.7), 0x24486a, bx, 6.1, bz + s * (bc + 0.06), ba * 2 + 0.3, 1.1, 0.2); k.box(vcMat(0.7), 0x24486a, bx + s * (ba + 0.06), 6.1, bz, 0.2, 1.1, bc * 2); k.box(glowMat(), 0xffa83a, bx, 5.62, bz + s * (bc - 0.06), ba * 2 - 0.3, 0.04, 0.05); }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const [x, z] = [bx - 7.6 + i * 3.8, bz - 8.8 + j * 4.4]; if (Math.hypot(x - bx + 1.5, z - bz - 5) > 4.3 && Math.hypot(x - bx - 1.8, z - bz + 4.6) > 3.5) k.can(x, 6.585, z, 0.11, 0xfff0d0); }
    k.at(bx - 0.9, 0, z0 + 0.64, 0, () => { k.box(vcMat(0.6), 0x0e1726, 0, 3.1, 0.05, 16.4, 4.5, 0.12); sheet.quad(k, band, 0, 4.86, 0.14, 16.2, 0.97); for (const [i, u] of [-6, -2, 2, 6].entries()) { sheet.quad(k, i % 3 ? px[i] : odds[i ? 1 : 0], u, 3.34, 0.13, 3.8, 1.9); sheet.quad(k, i % 3 ? odds[i - 1] : px[i + 1], u, 1.66, 0.13, 2.8, 1.3); } for (const y of [0.92, 5.38]) k.box(glowMat(), 0xffa83a, 0, y, 0.12, 16.4, 0.04, 0.04); });
    // the ETA Lounge: black above, crossed beams with red light over them; on the bar shelves of red glass up to the beams, screens, its name
    lid(k, vcMat(0.9), 0x140a0e, ex - ea, ex + ea, em - ec, em + ec, 7, 1);
    for (const s of [-1, 1]) { planksAt(k, ex, 6.3, em + s * (ec + 0.06), ea * 2 + 0.5, 1.7, 0.3); planksAt(k, ex + s * (ea + 0.06), 6.3, em, 0.3, 1.7, ec * 2); }
    for (let i = 0; i < 7; i++) { planksAt(k, ex - 9 + i * 3, 5.9 + (i % 2) * 0.3, em, 0.5, 0.26, ec * 2 - 0.3); k.box(glowMat(), i % 2 ? 0xd81a3c : 0xff5a3a, ex - 9 + i * 3, 6.16 + (i % 2) * 0.3, em, 0.3, 0.05, ec * 2 - 0.9); }
    for (let j = 0; j < 4; j++) planksAt(k, ex, 5.66, em - 4.6 + j * 3.06, ea * 2 - 0.4, 0.2, 0.36);
    k.at(ex, 0, ez, 0, () => {
      k.box(vcMat(0.3, 0.3), 0x2a1216, 0, 3.55, 0, 7.4, 2.3, 0.9);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const u = -3.2 + i * 0.914; if ((i * 5 + j * 3) % 7 === 0) continue; for (const s of [-1, 1]) k.box(glowMat(), [0xe01a3c, 0xc01434, 0xff3a54][(i + j * 2) % 3], u, 2.86 + j * 0.72, s * 0.46, 0.8, 0.6, 0.03); }
      for (let j = 0; j < 4; j++) k.box(vcMat(0.25, 0.7), 0xa8a4a0, 0, 2.5 + j * 0.72, 0, 7.6, 0.05, 1.3);
      for (const s of [-1, 1]) { for (let i = 0; i < 30; i++) { const j = i % 2; k.cyl(vcMat(0.2, 0.2), [0xd8a04a, 0xf0e8d8, 0x6a2a14, 0x9ab84a, 0xc83a2a][(i * 3) % 5], -3.4 + i * 0.235, 2.53 + j * 0.72 + 0.14, s * 0.56, 0.035, 0.04, 0.26, 6); } for (const [i, u] of [-2.5, 0, 2.5].entries()) tv(k, sheet, px[i], u, 4.3, s * 0.72, 1.3, s > 0 ? 0 : Math.PI); }
      for (const s of [-1, 1]) tv(k, sheet, px[3], s * 3.86, 3.7, 0, 0.8, (s * Math.PI) / 2);
      k.box(vcMat(0.3, 0.3), 0x2a1216, 0, 5.2, 0, 7.4, 1, 0.7);
    });
    for (const s of [0, Math.PI]) { k.box(vcMat(0.5), 0x1a0c10, ex, 4.94, em + Math.cos(s) * (ec + 0.1), 3.4, 1.16, 0.1); sheet.quad(k, eta, ex, 4.94, em + Math.cos(s) * (ec + 0.17), 3.2, 1.06, s); }
    floorRect(k, slate(), BLACK.x0, BLACK.x1, BLACK.z0, BLACK.z1, 0.034, 3.4, 0xc89aa0);
    // the Salted Lime: a round ceiling with a cove of yellow, the lamp of bottles, the ring of red glass on posts of wood, slate below
    k.add(new THREE.CircleGeometry(ROUND, 48).rotateX(Math.PI / 2), vcMat(0.9), 0xd8b878, LIME.x, 7.6, LIME.z); k.add(new THREE.CylinderGeometry(ROUND, ROUND, 7.6 - cy, 48, 1, true).scale(-1, 1, 1), vcMat(0.8), 0xa82028, LIME.x, (7.6 + cy) / 2, LIME.z);
    k.add(new THREE.RingGeometry(ROUND - 1.3, ROUND - 0.1, 48).rotateX(Math.PI / 2), glowMat(), 0xffc84a, LIME.x, 7.58, LIME.z); k.add(new THREE.RingGeometry(ROUND - 2, ROUND - 1, 48).rotateX(Math.PI / 2), vcMat(0.8), 0x8a5a2a, LIME.x, 7.4, LIME.z); k.add(new THREE.CylinderGeometry(ROUND - 2, ROUND - 2, 0.2, 48, 1, true).scale(-1, 1, 1), vcMat(0.8), 0x8a5a2a, LIME.x, 7.5, LIME.z);
    bottles(k, LIME.x, LIME.z, 4.3, 3.5, 7.1);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; k.at(LIME.x, 0, LIME.z, a, () => { rod(k, new THREE.Vector3(0, 7, 1.6), new THREE.Vector3(0, 3.5, 1.6), 0.02, BRONZE); tv(k, sheet, px[i], 0, 3.15, 1.62, 1.1, 0); }); }
    k.add(new THREE.CircleGeometry(ROUND, 56).rotateX(-Math.PI / 2), slate(), 0xffffff, LIME.x, 0.036, LIME.z); k.add(new THREE.RingGeometry(ROUND - 0.1, ROUND + 0.2, 56).rotateX(-Math.PI / 2), vcMat(0.35, 0.5), 0x8a6a42, LIME.x, 0.038, LIME.z);
    redWall(k, sheet, glass, LIME.x, LIME.z, ROUND - 0.2, 0, Math.PI * 2, 4.5, cy - 0.06);
    // floors: travertine before the cage, along the walk, before the food court and MRKT
    for (const [a, c, p, q] of [[x0 - 0.5, LIME.x - ROUND - 0.3, WALK.z - 3, WALK.z + 3.4], [x0 + 0.6, TO_MRKT.x + 4, WALK.z + 3.4, z1 - 0.3], [TO_FOOD.x - 6, TO_FOOD.x + 6, z0 - 0.5, -19745.4], [TO_MRKT.x - 4, TO_MRKT.x + 4, z1 - 0.3, z1 + 0.7]] as const) floorRect(k, slabs(), a, c, p, q, 0.033, 4.6);
  });
  // ---- round the Lime: eight posts of old wood, low walls of red glass between them, four ways in
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    const [x, z] = [LIME.x + Math.cos(a) * (ROUND - 0.2), LIME.z + Math.sin(a) * (ROUND - 0.2)];
    f.solid(x - 0.24, x + 0.24, z - 0.24, z + 0.24, cy, (k) => { k.at(x, 0, z, Math.PI / 2 - a, () => { k.box(vcMat(0.7), 0x6a5040, 0, 2.3, 0, 0.44, 4.6, 0.44); k.box(vcMat(0.7), 0x54402f, 0, 0.16, 0, 0.56, 0.32, 0.56); }); });
    if (i % 2 === 0) continue;
    const [a0, a1] = [a + 0.05, a + Math.PI / 4 - 0.05];
    for (let j = 0; j <= 14; j++) { const q = a0 + ((a1 - a0) * j) / 14; const [u, v] = [LIME.x + Math.cos(q) * (ROUND - 0.2), LIME.z + Math.sin(q) * (ROUND - 0.2)]; b.collider(u - 0.26, u + 0.26, v - 0.26, v + 0.26, 0, 1.1, true); }
    f.draw((k, _p, sheet) => redWall(k, sheet, glass, LIME.x, LIME.z, ROUND - 0.2, a0, a1, 0.08, 1.06));
  }
  f.draw((k, _p, sheet) => { for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) k.at(LIME.x + Math.cos(a) * (ROUND - 0.08), 4, LIME.z + Math.sin(a) * (ROUND - 0.08), Math.PI / 2 - a, () => { k.box(vcMat(0.7), 0x5a4232, 0, 0.1, 0, 4.2, 0.86, 0.1); sheet.quad(k, lime, 0, 0.1, 0.06, 4, 0.74); sheet.quad(k, lime, 0, 0.1, -0.06, 4, 0.74, Math.PI); }); });
  for (const [i, a] of [0.14, 0.36, 0.64, 0.86, 1.14, 1.36, 1.64, 1.86].entries()) { const q = a * Math.PI; patioTable(f, LIME.x + Math.cos(q) * 7.35, LIME.z + Math.sin(q) * 7.35, 0x8a6a4c, 0xc89a5a, 0x4a4a4c, i % 3); }
  // ---- the ETA Lounge: low stools along its edge, a rope of lamps
  for (const [i, [x, z]] of ([[BLACK.x0 + 1.3, -19740.6], [BLACK.x0 + 1.3, -19731.4], [BLACK.x1 - 1.3, -19740.6], [BLACK.x1 - 1.3, -19731.4]] as const).entries()) { f.lowTable(x, z, 0x1e1618, 0x8a8a8c); for (const s of [-1, 1]) { const w = z + s * 1.05; b.collider(x - 0.3, x + 0.3, w - 0.3, w + 0.3, 0, 0.5, true); if ((i + s) % 3) b.seat({ kind: 'stool', x, y: 0, z: w, h: 0.5, yaw: s > 0 ? Math.PI : 0, furniture: true, reach: 1.2 }); f.draw((k, ppl) => { k.cyl(vcMat(0.35), 0x1a1416, x, 0.26, w, 0.3, 0.28, 0.46, 16); k.cyl(vcMat(0.3, 0.7), 0xa8a4a0, x, 0.06, w, 0.31, 0.31, 0.06, 16); k.cyl(vcMat(0.45), 0x6a1a26, x, 0.5, w, 0.31, 0.31, 0.06, 16); if (!((i + s) % 3)) ppl.seated.push({ x, y: 0.04, z: w, rot: s > 0 ? Math.PI : 0, shirt: [0x2a5ad8, 0xf2f2f2, 0xe8a02a][i % 3] }); }); } }
  // ---- the pit: three desks with the house on a screen over each
  for (const [i, u] of [-8.6, 0, 8.6].entries()) f.solid(PIT.x + u - 0.7, PIT.x + u + 0.7, PIT.z - 0.4, PIT.z + 0.4, 1.15, (k, _p, sheet) => { const X = PIT.x + u; k.box(vcMat(0.5), ESPRESSO, X, 0.52, PIT.z, 1.3, 1.04, 0.7); k.box(vcMat(0.25), 0xe8dcc4, X, 1.08, PIT.z, 1.44, 0.07, 0.84); k.cyl(vcMat(0.35, 0.6), 0x2a2a2c, X, 2, PIT.z, 0.04, 0.05, 1.9, 8); k.box(vcMat(0.4), 0x17120f, X, 3.36, PIT.z, 1.94, 1.14, 0.12); for (const s of [0, Math.PI]) sheet.quad(k, px[(i + 2) % 5], X, 3.36, PIT.z + Math.cos(s) * 0.065, 1.84, 1.04, s); });
  for (const s of [-1, 1]) for (const t of [-1, 1]) pier(f, bars, PIT.x + s * (PAD.a + 0.1), PIT.z + t * (PAD.c + 0.1), 0.9, cy, [0, 1, 2, 3], 3);
  // ---- the race book: two rows of desks before the screens, brown chairs round small blue tables behind them
  for (const [i, z] of [-19744.2, -19740.6].entries()) deskRow(f, BOOK.x0 + 6.6, z, 8, false, { wood: 0x1c2c40, top: 0xe4e0d6, cloth: i ? 0xa4582c : 0x2a4a6a, glow: 0xffb04a }, (n) => (n * 5 + i * 3) % 4 === 0);
  for (const [i, [x, z]] of ([[-659.6, -19735.4], [-654.6, -19735.8], [-649.6, -19735.2], [-659.8, -19730.6], [-654.8, -19730.4], [-649.8, -19730.8]] as const).entries()) {
    f.solid(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0.66, (k) => { k.cyl(vcMat(0.2, 0.2), 0x2a5a7a, x, 0.64, z, 0.52, 0.52, 0.05, 22); k.cyl(vcMat(0.3, 0.6), 0x3a3a3c, x, 0.32, z, 0.05, 0.05, 0.6, 8); k.cyl(vcMat(0.3, 0.6), 0x3a3a3c, x, 0.03, z, 0.28, 0.3, 0.05, 14); k.cyl(glowMat(), 0xe8b04a, x + 0.2, 0.73, z, 0.035, 0.03, 0.14, 6); });
    for (const [j, a] of [0.5, 2.6, 4.7].entries()) { const [u, v] = [x + Math.sin(a) * 1.18, z + Math.cos(a) * 1.18]; const rot = Math.atan2(x - u, z - v); b.collider(u - 0.36, u + 0.36, v - 0.36, v + 0.36, 0, 0.45, true); const who = (i * 3 + j) % 4 === 0; if (!who) b.seat({ kind: 'chair', x: u, y: 0, z: v, h: 0.47, yaw: rot, furniture: true, reach: 1.4 }); f.draw((k, ppl) => { swivel(k, u, v, rot); if (who) ppl.seated.push({ x: u + Math.sin(rot) * 0.05, y: 0.02, z: v + Math.cos(rot) * 0.05, rot, shirt: [0xd83a3a, 0x2a9a5a, 0xf2f2f2, 0x3ab8c8][i % 4] }); }); }
  }
  f.draw((k, _p, sheet) => {
    // ---- the walls: a foot of split stone, sand above it, washes of ink, screens of bars with lamps behind them
    const wall = (x: number, z: number, w: number, rot: number, at: readonly number[], seed = 0, blue = false): void => k.at(x, 0, z, rot, () => {
      k.box(vcMat(0.75), blue ? 0x24486a : WALL, 0, cy / 2, 0, w, cy, 0.06); stone(k, 0, 0.02, w, 0, 1.1, 0.08); k.box(vcMat(0.4), 0xd8c6a2, 0, 1.13, 0.08, w, 0.08, 0.16); k.box(vcMat(0.5), BRONZE, 0, cy - 0.14, 0.1, w, 0.28, 0.16); k.box(glowMat(), blue ? 0xffa83a : COVE, 0, cy - 0.31, 0.12, w - 0.1, 0.04, 0.06);
      for (const [i, u] of at.entries()) if (i % 2) { k.box(vcMat(0.4, 0.4), BRONZE, u, 2.9, 0.06, 1, 3.3, 0.1); sheet.quad(k, bars, u, 2.9, 0.12, 0.84, 3.14); } else framed(k, sheet, wash[(i / 2 + seed) % 3], u, 2.9, 0.03, 1.9);
    });
    wall(x1 - 0.6, -19711, 33, -Math.PI / 2, [-13.4, -9.8, -6.2, -2.6, 1, 4.6, 8.2, 11.8]); wall(x1 - 0.6, -19738.6, 22, -Math.PI / 2, [], 0, true);
    wall((x0 + TO_FOOD.x - TO_FOOD.half) / 2, z0 + 0.6, TO_FOOD.x - TO_FOOD.half - x0, 0, [-7.4, -3.7, 0, 3.7, 7.4]);
    wall((TO_FOOD.x + TO_FOOD.half + BOOK.x0) / 2, z0 + 0.6, BOOK.x0 - TO_FOOD.x - TO_FOOD.half, 0, [-13.4, -9.7, -6, -2.3, 1.4, 5.1, 8.8, 12.5], 1); wall((BOOK.x0 + x1) / 2, z0 + 0.6, x1 - BOOK.x0, 0, [], 0, true);
    wall((x0 + TO_MRKT.x - TO_MRKT.half) / 2, z1 - 0.6, TO_MRKT.x - TO_MRKT.half - x0, Math.PI, [15.2, 11.6], 2); wall((TO_MRKT.x + TO_MRKT.half + x1) / 2, z1 - 0.6, x1 - TO_MRKT.x - TO_MRKT.half, Math.PI, [-17.6, -14, -10.4, 9.4, 13, 16.6], 1);
    wall(x0 + 0.6, (z0 + TO_CASINO.z - TO_CASINO.half) / 2, TO_CASINO.z - TO_CASINO.half - z0, Math.PI / 2, [-16.2, -12.6, -9, -5.4, -1.8, 1.8, 5.4, 9, 12.6, 16.2], 2); wall(x0 + 0.6, (TO_CASINO.z + TO_CASINO.half + z1) / 2, z1 - TO_CASINO.z - TO_CASINO.half, Math.PI / 2, [0]);
    // over the openings: a beam of dark wood on two piers of stone, the word
    for (const [x, z, rot, hf] of [[TO_FOOD.x, z0 + 0.6, 0, TO_FOOD.half], [TO_MRKT.x, z1 - 0.6, Math.PI, TO_MRKT.half], [x0 + 0.6, TO_CASINO.z, Math.PI / 2, TO_CASINO.half]] as const) k.at(x, 0, z, rot, () => { k.box(vcMat(0.75), WALL, 0, 5.2, -0.12, hf * 2, 1.3, 0.3); planksAt(k, 0, 4.62, 0, hf * 2 + 0.3, 0.36, 0.6); for (const s of [-1, 1]) { stone(k, s * (hf + 0.36), -0.1, 0.7, 0, cy - 0.3, 0.44); } });
    sheet.quad(k, cage, -709, 4.6, z1 - 0.95, 7.6, 0.7, Math.PI); k.box(vcMat(0.5), ESPRESSO, -709, 4.6, z1 - 0.84, 12, 0.84, 0.16);
  });
  for (const [x, z, hf, side] of [[TO_FOOD.x, z0 + 0.6, TO_FOOD.half, 0], [TO_MRKT.x, z1 - 0.6, TO_MRKT.half, 0], [x0 + 0.6, TO_CASINO.z, TO_CASINO.half, 1]] as const) for (const s of [-1, 1]) { const [u, v] = side ? [x, z + s * (hf + 0.36)] : [x + s * (hf + 0.36), z]; b.collider(u - 0.36, u + 0.36, v - 0.36, v + 0.36, 0, cy, true); }
  const words = { food: f.sheet.text(360, 52, 'FOOD COURT', '#fff2d8', '#2a1e18', SANS), mrkt: f.sheet.text(260, 60, 'MRKT', '#eaf8d0', '#1c2418', SANS, 'SEA  •  LAND  •  GREEN GLASS'), out: f.sheet.text(360, 52, 'FRONT DESK  •  WAY OUT', '#fff2d8', '#2a1e18', SANS) };
  f.draw((k, _p, sheet) => { for (const [q, x, z, rot, w] of [[words.food, TO_FOOD.x, z0 + 0.66, 0, 4.8], [words.mrkt, TO_MRKT.x, z1 - 0.66, Math.PI, 3.2], [words.out, x0 + 0.66, TO_CASINO.z, Math.PI / 2, 4.8]] as const) k.at(x, 0, z, rot, () => { k.box(vcMat(0.5), ESPRESSO, 0, 5.24, 0, w + 0.2, 0.84, 0.1); sheet.quad(k, q, 0, 5.24, 0.06, w, 0.7); }); });
  wayBoard(f, -716.6, 4.5, TO_CASINO.z, -Math.PI / 2, 4.6, ['THE SALTED LIME  ↑  MRKT', '←  TABLES  •  ETA LOUNGE', '←  FOOD COURT  •  CASHIER  →'], cy, { wood: ESPRESSO, fg: '#fff2d8', bg: '#2a1e18' });
  for (const [x, z] of [[x0 + 1.5, -19700], [-690.4, -19748.4], [-645, -19726.4]] as const) f.solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0.84, (k) => { k.box(vcMat(0.3), 0xe8dcc4, x, 0.42, z, 0.9, 0.84, 0.9); bamboo(k, x, 0.84, z, 1.6, Math.round(Math.abs(x))); });
  idlers(f, [[-712, -19701.4, 0.4, 0x3a6a8a], [-689.6, -19730.4, 2.9, 0xe8a02a], [-664.4, -19727, 0.9, 0xa83a2a]]);
  f.finish('aliante', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: TO_CASINO.z, width: TO_CASINO.half * 2 }, { side: 'north', at: TO_FOOD.x, width: TO_FOOD.half * 2 }, { side: 'south', at: TO_MRKT.x, width: TO_MRKT.half * 2 }]));
}

// ---------------------------------------------------------------- the food court

export function buildAlianteFood(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = FOOD;
  const cx = (x0 + x1) / 2;
  roomShell(b, { name: `${NAME} Casino • Food Court`, ...FOOD, open: ['south'], floor: slabs(), tile: 4.6, wall: WALL, trim: BRONZE, ceiling: 0x2a2624, cans: 0, lamp: 0xffdcb0, power: 20 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 4);
  const art = striped(f);
  const bars = screen(f);
  const sit = f.sheet.text(440, 56, 'BACK TO THE CASINO. WIPE YOUR CHIN.', '#fff2d8', '#2a1e18', SANS);
  const SIGN = { family: 'Arial, Helvetica, sans-serif' };
  f.food(-710.4, z0 + 1.06, 0, 8.6, 3.9, 0xa82a2a, { ...SIGN, text: 'CAPRIOTTI’S', fg: '#ffffff', bg: '#b02424', sub: 'SANDWICHES BY THE FOOT' }, 'aliante-capri', 'Capriotti’s Sandwich Shop (Aliante)', 'a Thursday in a roll, a cheese steak, root beer', 0xfff0d8, [0xd8b070, 0xa84a2a], { shirt: 0xf8f8f4, vest: 0xb02424 });
  f.food(-700, z0 + 1.06, 0, 9.4, 3.9, 0xc4c8cc, { ...SIGN, text: 'JOHNNY ROCKETS', fg: '#ffffff', bg: '#c8202c', sub: 'BURGERS, SHAKES, CHROME' }, 'aliante-rockets', 'Johnny Rockets (Aliante)', 'burger No. 1, a strawberry shake, fries with a smile', 0xffffff, [0xc88a4a, 0xf0b8c0], { shirt: 0xffffff, vest: 0xc8202c });
  f.food(-689.6, z0 + 1.06, 0, 8.6, 3.9, 0x1f6a9a, { ...SIGN, text: 'RUBIO’S', fg: '#ffffff', bg: '#1f6a9a', sub: 'COASTAL GRILL, NO COAST' }, 'aliante-rubios', 'Rubio’s Coastal Grill (Aliante)', 'the fish taco, a shrimp burrito, a salmon bowl', 0xe8f8ff, [0xe8b868, 0xe08a5a], { shirt: 0x1f6a9a, vest: 0x1a1a1e });
  f.food(x1 - 1.06, -19766, -Math.PI / 2, 7.6, 3.9, 0x1d5a40, { ...SIGN, text: 'STARBUCKS', fg: '#ffffff', bg: '#15583c', sub: 'ORDER FOR BLUE? ANYONE? BLUE?' }, 'aliante-coffee', 'Starbucks (Aliante)', 'an iced latte, a double espresso, cake on a stick', 0xffecc8, [0xc89a6a, 0xf0d8c0], { shirt: 0x1a1a1e, vest: 0x15583c });
  f.food(x0 + 1.06, -19764.4, Math.PI / 2, 10.4, 4.1, 0x2c2a28, { family: SANS, text: 'RENDER MODERN KITCHEN', fg: '#ffffff', bg: '#2c2a28', sub: 'BREAKFAST UNTIL YOU ARE DONE WITH IT' }, 'aliante-render', 'Render Modern Kitchen (Aliante)', 'crab benedict, a double smash burger, chicken and a waffle', 0xffe0b0, [0xe8b868, 0xd8883a], { shirt: 0xf4f0e4, vest: 0x2c2a28 });
  f.draw((k, _p, sheet) => {
    // ---- overhead: dark above, rafts of cream with slots of light, square frames of copper hung between them, big copper bowls
    lid(k, vcMat(0.9), 0x2a2624, x0 + 0.3, x1 - 0.3, z0 + 0.3, z1 - 0.1, h - 0.05, 1);
    for (const [x, z, a, c] of [[x0 + 5.4, -19764, 4.4, 10.6], [x1 - 5.4, -19764, 4.4, 10.6], [cx, -19772.4, 5, 2.6]] as const) { k.add(new THREE.BoxGeometry(a * 2, 0.16, c * 2), PLAIN(), 0xffffff, x, h - 0.62, z); k.box(glowMat(), COVE, x, h - 0.5, z, a * 2 - 0.5, 0.05, c * 2 - 0.5); const n = Math.max(1, Math.round(c / 1.8)); for (let i = 0; i < n; i++) slot(k, x + (i % 2 ? 1 : -1), h - 0.712, z - c + ((i + 0.5) * c * 2) / n, 2.6, 0.13); }
    for (const z of [-19765.6, -19757.4]) { for (const s of [-1, 1]) { k.box(vcMat(0.35, 0.7), 0xb8704a, cx, h - 1.05, z + s * 2.6, 7.6, 0.3, 0.14); k.box(vcMat(0.35, 0.7), 0xb8704a, cx + s * 3.73, h - 1.05, z, 0.14, 0.3, 5.3); for (const t of [-1, 1]) k.cyl(vcMat(0.3, 0.8), STEEL, cx + s * 3.6, h - 0.5, z + t * 2.5, 0.012, 0.012, 1, 4); k.box(glowMat(), 0xffe0a8, cx, h - 1.21, z + s * 2.6, 7.2, 0.02, 0.06); } }
    for (const [x, z] of [[cx, -19765.6], [cx, -19757.4], [x0 + 5.4, -19755.4], [x1 - 5.4, -19755.4]] as const) { k.add(new THREE.SphereGeometry(0.62, 18, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 1), vcMat(0.3, 0.7), 0xb8764a, x, 3.5, z); k.add(new THREE.CircleGeometry(0.58, 18).rotateX(Math.PI / 2), glowMat(), 0xffdc9a, x, 3.52, z); k.cyl(vcMat(0.3, 0.8), BRONZE, x, (3.9 + h) / 2, z, 0.014, 0.014, h - 3.9, 5); }
    // ---- the wall with the way back, pictures of stripes
    const [lo, hi] = [TO_FOOD.x - TO_FOOD.half, TO_FOOD.x + TO_FOOD.half];
    for (const [a, c] of [[x0 + 0.1, lo], [hi, x1 - 0.1]] as const) k.box(vcMat(0.75), WALL, (a + c) / 2, h / 2, z1 - 0.18, c - a, h, 0.3);
    k.box(vcMat(0.75), WALL, TO_FOOD.x, (4.4 + h) / 2, z1 - 0.18, hi - lo, h - 4.4, 0.3); planksAt(k, TO_FOOD.x, 4.46, z1 - 0.3, hi - lo + 0.3, 0.34, 0.5); k.box(vcMat(0.5), ESPRESSO, TO_FOOD.x, 5.06, z1 - 0.36, 6.6, 0.84, 0.1); sheet.quad(k, sit, TO_FOOD.x, 5.06, z1 - 0.42, 6.4, 0.78, Math.PI);
    k.at(0, 0, z1 - 0.33, Math.PI, () => { for (const [x, i] of [[-711.2, 1], [-688.8, 2]] as const) framed(k, sheet, art[i], -x, 2.7, 0, 5.4, 1.75); });
    for (const [x, z, rot, w] of [[cx, z0 + 0.4, 0, x1 - x0 - 0.8], [x0 + 0.4, (z0 + z1) / 2, Math.PI / 2, z1 - z0 - 0.8], [x1 - 0.4, (z0 + z1) / 2, -Math.PI / 2, z1 - z0 - 0.8]] as const) k.at(x, 0, z, rot, () => { stone(k, 0, 0.01, w, 0, 1.1, 0.07); k.box(vcMat(0.4), 0xd8c6a2, 0, 1.13, 0.06, w, 0.07, 0.14); k.box(vcMat(0.4, 0.3), 0x3a281e, 0, 4.5, 0.1, w, 0.5, 0.16); k.box(glowMat(), COVE, 0, 4.23, 0.1, w, 0.04, 0.1); k.box(glowMat(), COVE, 0, 4.77, 0.08, w, 0.04, 0.08); });
    for (const [x, z, rot] of [[x0 + 0.42, z0 + 3.6, Math.PI / 2], [x0 + 0.42, -19758.2, Math.PI / 2], [x1 - 0.42, z0 + 3.6, -Math.PI / 2], [x1 - 0.42, -19761.2, -Math.PI / 2]] as const) k.at(x, 0, z, rot, () => { k.box(vcMat(0.4, 0.4), BRONZE, 0, 2.66, 0.08, 1, 2.84, 0.1); sheet.quad(k, bars, 0, 2.66, 0.14, 0.84, 2.68); });
    k.at(x1 - 0.42, 0, -19756.4, -Math.PI / 2, () => { stone(k, 0, 0.02, 10.6, 0, 1.1, 0.08); tv(k, sheet, px[0], -2, 3, 0.08, 2.2, 0); tv(k, sheet, px[1], 2, 3, 0.08, 2.2, 0); });
    k.at(x0 + 0.42, 0, -19754.6, Math.PI / 2, () => { stone(k, 0, 0.02, 7.6, 0, 1.1, 0.08); tv(k, sheet, px[2], 0, 3, 0.08, 2.2, 0); });
  });
  for (const [a, c] of [[x0, TO_FOOD.x - TO_FOOD.half], [TO_FOOD.x + TO_FOOD.half, x1]] as const) b.collider(a, c, z1 - 0.35, z1, 0, h, true);
  for (const [i, [x, z]] of ([[cx - 2.4, -19767.6], [cx + 2.2, -19767.4], [cx - 2.4, -19763.4], [cx + 2.2, -19763.2], [cx - 6.6, -19767.4], [cx - 6.6, -19763], [cx - 6.6, -19758.6], [cx + 6.8, -19767.6], [cx + 6.8, -19763.4], [cx + 6.8, -19759], [cx - 2.4, -19759.2], [cx + 2.2, -19759], [cx - 11, -19759.4], [cx + 11.2, -19759.6], [cx - 11, -19769.4], [cx + 11.2, -19771]] as const).entries()) patioTable(f, x, z, i % 2 ? 0x7a5236 : 0xe8dcc4, [0xc8642c, 0x2a5a7a, 0x6a4a34][i % 3], 0x2a2624, i % 3);
  for (const [i, z] of [-19756.2, -19753.6].entries()) { booth(f, x0 + 3.4, z, 0, 0x8a3a24, 0x5a3a26, i === 0, 0x2a1e18); booth(f, x1 - 3.4, z, 0, 0x8a3a24, 0x5a3a26, i === 1, 0x2a1e18); }
  for (const [x, z] of [[lo2(), -19752], [hi2(), -19752]] as const) f.solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0.84, (k) => { k.box(vcMat(0.3), 0xe8dcc4, x, 0.42, z, 0.9, 0.84, 0.9); bamboo(k, x, 0.84, z, 1.5, Math.round(Math.abs(x))); });
  idlers(f, [[-709.6, -19773.4, Math.PI, 0x3a6a8a], [-699.2, -19773.2, Math.PI, 0xe8a02a], [-688.2, -19765.4, Math.PI / 2, 0xd86aa8]]);
  f.finish('aliante-food', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_FOOD.x, width: TO_FOOD.half * 2 }]));
}
const lo2 = (): number => TO_FOOD.x - TO_FOOD.half - 1;
const hi2 = (): number => TO_FOOD.x + TO_FOOD.half + 1;

// ---------------------------------------------------------------- MRKT

export function buildAlianteMrkt(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = MRKT;
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  roomShell(b, { name: `MRKT (${NAME} Casino)`, ...MRKT, open: ['north'], floor: planks(), tile: 4, wall: 0xc8b490, base: 0x33261e, baseH: 1, trim: BRONZE, ceiling: 0xcdb894, cans: 0, lamp: 0xffe0b0, power: 18 });
  const f = new Fitout(b, NAME, [1024, 512]);
  const tiles = panes(f);
  const wash = ink(f);
  const px = screens(f, 2);
  const name = f.sheet.text(300, 64, 'MRKT', '#eaf8d0', '#1c2418', SANS);
  const back = f.sheet.text(360, 48, 'CASINO. THE FISH STAYS HERE.', '#fff2d8', '#2a1e18', SANS);
  const say = { catalog: 'aliante-mrkt', label: 'MRKT (Aliante Casino)', hint: 'a filet, sea bass, a tower you may climb' };
  f.bar(cx, cz, 6.6, 0, MRKT_LOOK, say.catalog, say.label, say.hint, 29);
  for (const [sx, sz] of [[-1, 0], [1, 0], [0, -1]] as const) b.shopSpots.push({ kind: 'bar', ...say, position: new THREE.Vector3(cx + sx * 4.7, 0, cz + sz * 4.7), radius: 1.9 });
  f.draw((k, _p, sheet) => {
    // ---- the tower over the bar: panes of coloured glass in frames of dark wood, lamps in it, a screen; round it a curtain of fine chain
    k.at(cx, 0, cz, Math.PI / 4, () => {
      for (let q = 0; q < 4; q++) k.at(0, 0, 0, (q * Math.PI) / 2, () => {
        for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { const u = (i - 1) * 0.72; const y = 2.96 + j * 0.64; if (q % 2 === 0 && i === 1 && j === 1) { tv(k, sheet, px[q / 2], u, y, 1.12, 0.64, 0); continue; } sheet.quad(k, tiles[(i * 5 + j * 3 + q * 2 + (i + j) % 2) % 6], u, y, 1.1, 0.68, 0.6); }
        for (let i = 0; i <= 3; i++) k.box(vcMat(0.4), ESPRESSO, -1.08 + i * 0.72, 4.24, 1.1, 0.07, 3.3, 0.1); for (let j = 0; j <= 5; j++) k.box(vcMat(0.4), ESPRESSO, 0, 2.64 + j * 0.64, 1.1, 2.24, 0.07, 0.12);
      });
      k.box(vcMat(0.4), ESPRESSO, 0, 2.6, 0, 2.3, 0.1, 2.3); k.box(vcMat(0.4), ESPRESSO, 0, (5.84 + h) / 2, 0, 1.6, h - 5.84, 1.6);
    });
    for (let i = 0; i < 90; i++) { const a = (i / 90) * Math.PI * 2; const deep = 4.5 + Math.sin(a * 3) * 0.32; k.add(new THREE.CylinderGeometry(0.02, 0.02, h - 0.3 - deep, 3, 1, true), vcMat(0.3, 0.7), i % 2 ? 0xd8d0c0 : 0xa89c88, cx + Math.cos(a) * 3.5, (h - 0.3 + deep) / 2, cz + Math.sin(a) * 3.5); }
    k.add(new THREE.TorusGeometry(3.5, 0.06, 6, 48).rotateX(Math.PI / 2), vcMat(0.35, 0.6), BRONZE, cx, h - 0.3, cz); k.add(new THREE.TorusGeometry(3.3, 0.04, 6, 48).rotateX(Math.PI / 2), glowMat(), 0xffe4b0, cx, h - 0.24, cz);
    // (the front of the bar: tiles of green glass that shine)
    for (let j = 0; j < 5; j++) for (let i = 0; i < 54; i++) { const a = ((i + (j % 2) / 2) / 54) * Math.PI * 2; if ((i * 7 + j * 5) % 5 < 2) k.box(glowMat(), [0x9ad860, 0x6aa844, 0xc8f08a][(i + j) % 3], cx + Math.cos(a) * 3.325, 0.22 + j * 0.17, cz + Math.sin(a) * 3.325, 0.3, 0.13, 0.02, Math.PI / 2 - a); }
    // ---- overhead: pale boards between ribs of dark wood that fan from the bar
    lid(k, PLAIN(), 0xffffff, x0 + 0.3, x1 - 0.3, z0 + 0.1, z1 - 0.3, h - 0.05, 1);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; const [c, s] = [Math.cos(a), Math.sin(a)]; const far = Math.min((cx - x0 - 0.5) / Math.max(0.01, Math.abs(c)), (cz - z0 - 0.5) / Math.max(0.01, Math.abs(s))); k.box(vcMat(0.5), ESPRESSO, cx + (c * (3.9 + far)) / 2, h - 0.16, cz + (s * (3.9 + far)) / 2, far - 3.9, 0.2, 0.12, -a); if (i % 2) { const q = (3.9 + far) / 2; k.can(cx + Math.cos(a + 0.157) * q, h - 0.065, cz + Math.sin(a + 0.157) * q, 0.12, 0xfff0d0); } }
    // ---- a wall of bottles behind a lattice, curtains, washes of ink, lamps of paper
    k.at(x1 - 0.42, 0, cz, -Math.PI / 2, () => {
      k.box(vcMat(0.5), 0x1e1612, 0, 2.5, 0.05, 15.4, 5, 0.1); k.box(glowMat(), 0xa86a30, 0, 2.5, 0.105, 15, 4.7, 0.01);
      for (let i = 0; i <= 24; i++) k.box(vcMat(0.5), ESPRESSO, -7.6 + i * 0.633, 2.5, 0.24, 0.05, 5, 0.3); for (let j = 0; j <= 9; j++) k.box(vcMat(0.5), ESPRESSO, 0, 0.1 + j * 0.54, 0.24, 15.3, 0.05, 0.3);
      for (let i = 0; i < 24; i++) for (let j = 1; j < 9; j++) if ((i * 7 + j * 11) % 5) k.cyl(vcMat(0.25, 0.1), [0x2a4a24, 0x4a1420, 0x6a5a2a, 0x1c2c1c][(i + j * 3) % 4], -7.3 + i * 0.633, 0.24 + j * 0.54, 0.2, 0.05, 0.05, 0.26, 6, 0, Math.PI / 2);
    });
    k.at(0, 0, z1 - 0.42, Math.PI, () => { for (const [i, u] of [-9.2, -5.4, 5.4, 9.2].entries()) { framed(k, sheet, wash[i % 3], -cx + u, 2.9, 0.02, 1.7); } for (const u of [-11.4, -7.3, -3.4, 3.4, 7.3, 11.4]) for (let i = 0; i < 4; i++) k.cyl(vcMat(0.9), i % 2 ? 0xe0d4bc : 0xc8baa0, -cx + u - 0.3 + i * 0.2, h / 2, 0.12, 0.11, 0.13, h - 0.2, 7); });
    k.at(x0 + 0.42, 0, cz, Math.PI / 2, () => { for (const u of [-8.8, -4.4, 0, 4.4, 8.8]) { k.box(vcMat(0.5), ESPRESSO, u, 3, 0.1, 1.5, 2.5, 0.16); k.box(glowMat(), 0xffe6b8, u, 3, 0.2, 1.1, 2.2, 0.06); for (const s of [-0.36, 0, 0.36]) k.box(vcMat(0.5), ESPRESSO, u + s, 3, 0.24, 0.03, 2.2, 0.02); } });
    // ---- the wall with the way back
    const [lo, hi] = [TO_MRKT.x - TO_MRKT.half, TO_MRKT.x + TO_MRKT.half];
    for (const [a, c] of [[x0 + 0.1, lo], [hi, x1 - 0.1]] as const) { k.box(vcMat(0.75), 0xc8b490, (a + c) / 2, h / 2, z0 + 0.18, c - a, h, 0.3); k.at((a + c) / 2, 0, z0 + 0.34, 0, () => framed(k, sheet, wash[a < lo ? 0 : 2], 0, 2.9, 0, 1.9)); }
    k.box(vcMat(0.75), 0xc8b490, TO_MRKT.x, (4.4 + h) / 2, z0 + 0.18, hi - lo, h - 4.4, 0.3); planksAt(k, TO_MRKT.x, 4.46, z0 + 0.3, hi - lo + 0.3, 0.34, 0.5); k.box(vcMat(0.5), ESPRESSO, TO_MRKT.x, 5.1, z0 + 0.36, 6.2, 0.84, 0.1); sheet.quad(k, back, TO_MRKT.x, 5.1, z0 + 0.42, 6, 0.78);
    k.at(cx, 0, z1 - 0.42, Math.PI, () => { k.box(vcMat(0.5), 0x1c2418, 0, 3.6, 0.1, 5, 1.2, 0.12); sheet.quad(k, name, 0, 3.6, 0.17, 4.7, 1); k.box(glowMat(), 0xb8f070, 0, 2.94, 0.14, 4.8, 0.05, 0.05); });
  });
  for (const [a, c] of [[x0, TO_MRKT.x - TO_MRKT.half], [TO_MRKT.x + TO_MRKT.half, x1]] as const) b.collider(a, c, z0, z0 + 0.35, 0, h, true);
  b.collider(x1 - 0.9, x1, z0 + 3.4, z1 - 3.4, 0, 5, true);
  b.collider(cx - 1.7, cx + 1.7, cz - 1.7, cz + 1.7, 2.5, h);
  // ---- tables under white cloths, booths by the lamps
  for (const [i, [x, z]] of ([[cx - 7.4, cz + 7.6], [cx - 2.6, cz + 8.4], [cx + 2.6, cz + 8.4], [cx + 7.4, cz + 7.6], [cx + 8, cz + 2.6], [cx + 8, cz - 2.6], [cx + 8, cz - 7.6], [cx - 7.6, cz - 8]] as const).entries()) { patioTable(f, x, z, 0xf8f4ea, 0x33241c, ESPRESSO, i % 3); f.draw((k) => { k.box(vcMat(0.85), 0xfbf8f0, x, 0.69, z, 0.98, 0.16, 0.98); k.cyl(glowMat(), 0xffc870, x, 0.84, z, 0.04, 0.05, 0.1, 8); }); }
  for (const [i, z] of [cz - 3.2, cz + 0.6, cz + 4.4].entries()) booth(f, x0 + 2.2, z, 0, 0x5a6a34, 0xf4f0e4, i % 2 === 0, ESPRESSO);
  idlers(f, [[cx - 5.6, cz - 6.2, 0.7, 0x1a1a1e]]);
  f.finish('aliante-mrkt', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: TO_MRKT.x, width: TO_MRKT.half * 2 }]));
}
