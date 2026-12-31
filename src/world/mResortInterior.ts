import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { odds } from './durangoArt';
import { glowMat, vcMat, type Kit } from './interiorKit';
import { booth, idlers, patioTable, roomShell, screens, tv } from './loungeKit';
import { amber, blueGlass, crystal, curls, planks, post, redGlass, redRug, ripples, roll, shell, slabs, stone, stripes } from './mResortArt';
import { Fitout, type BarLook } from './newFloorKit';
import type { Px } from './themedKit';
import type { SignSheet } from './walkinKit';
import { deskRow, vestibule, wayBoard, windows } from './valleyRooms';
import { sportsbookCatalog } from './walkinFixtures';
import { floorRect, gateOf, pottedPalm } from './walkinKit';
import { CASINO, DOOR, LOBBY, TAVERN, TO_CASINO, TO_TAVERN } from '../realMap/mResortFacts.ts';
import './mResortCatalogs';

/*
 * M Resort: behind the wall of glass a long lobby with a floor of travertine, rolls of red cloth with gold vines between dark beams overhead, wood and amber light on the walls.
 * From its north end a walk of the same stone runs east through the casino, under a trough of dark wood with drums of amber shell on both sides, to the round M Bar under its
 * golden funnel. South of the walk the tables, under falls of crystal; north of it the ice-cold taps, the machines on their carpet of curls, the sportsbook in gold stripes.
 * Behind the arch in the north wall the tavern, black and silver, with three kitchens and a shop.
 */
const NAME = 'M Resort';
const WOOD = 0x5a3c26;
const DARK = 0x231a15;
const COPPER = 0xa8682e;
const BRONZE = 0x8a6a42;
const CREAM = 0xd8c6a6;
const LAMP = 0xffc878;
const RED = 0x9c2a1e;
const HIDE = 0x6a3420;
const LOUNGE: BarLook = { top: 0xe6d8bc, front: 0x5a3c26, trim: 0xb88a50, stool: HIDE, glow: 0xffb860, bartender: [0xf2ede2, 0x1c1a19] };
const ICE: BarLook = { top: 0xdfeaf0, front: 0x2c343c, trim: 0xa8bcc8, stool: 0x1c2126, glow: 0x9ad4ff, bartender: [0x17181c, 0x2a5a8a] };
const ROUND: BarLook = { top: 0x2a1f19, front: 0x7a4a26, trim: 0xd0a050, stool: 0x241d1a, glow: 0xffb050, bartender: [0x17181c, 0x7a1f18] };
const SILVER: BarLook = { top: 0x16171a, front: 0x2a2c30, trim: 0xc4c9ce, stool: 0x101114, glow: 0xdfe6ee, bartender: [0x111214, 0xa8adb2] };
const SIGN = { family: "'Century Gothic', 'Trebuchet MS', Arial, sans-serif" };
const PITS = [{ x: 244.6, z: 16679.4, rx: 11.4 }, { x: 267.4, z: 16679.4, rx: 7.4 }] as const;
const ROUNDBAR = { x: 280.6, z: 16668.6 } as const;
const TAPS = { x: 238.4, z: 16654.6 } as const;
const WALK = { z0: 16665.8, z1: 16671.4, x: 273.4 } as const;
const BOOK = { x0: 277, z1: 16659.6 } as const;

/** A wall of dark wood in long boards with upright strips of amber shell before light (`px`), `w` wide, looking along `rot` from (x, z); `h` high. */
function boards(k: Kit, sheet: SignSheet, px: Px, x: number, z: number, rot: number, w: number, h: number, every = 4.2): void {
  k.at(x, 0, z, rot, () => {
    k.box(vcMat(0.55), WOOD, 0, h / 2, 0.04, w, h, 0.08);
    for (let y = 0.9; y < h - 0.2; y += 0.9) k.box(vcMat(0.6), 0x3c271a, 0, y, 0.085, w, 0.03, 0.02);
    k.box(vcMat(0.5), DARK, 0, 0.14, 0.09, w, 0.28, 0.06);
    const n = Math.max(1, Math.round(w / every));
    for (let i = 0; i < n; i++) {
      const u = -w / 2 + ((i + 0.5) * w) / n;
      k.box(vcMat(0.6), DARK, u, h / 2, 0.1, 0.62, h - 0.5, 0.08);
      for (let j = 0; j < 4; j++) sheet.quad(k, [px[0] + (j % 2) * 48, px[1], 40, px[3]], u, 0.5 + ((j + 0.5) * (h - 1)) / 4, 0.145, 0.4, (h - 1) / 4, 0, 0xf0d8b8);
    }
  });
}

// ---------------------------------------------------------------- the lobby

export function buildMResortLobby(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = LOBBY;
  roomShell(b, { name: 'M Resort Casino Lobby', ...LOBBY, openings: [{ side: 'south', at: DOOR.x, width: DOOR.half * 2, h: DOOR.h }, { side: 'east', at: TO_CASINO.z, width: TO_CASINO.half * 2, h: 4.4 }], floor: slabs(), tile: 5, wall: CREAM, trim: BRONZE, ceiling: 0x2a201a, cans: 0, lamp: 0xffcf98, power: 20 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  const amb = shell(f);
  const word = f.sheet.text(420, 84, 'M RESORT', '#4a2c1c', '#d8c6a6', SIGN.family);
  const pane = f.sheet.add(250, 300, (g, w, hh) => {
    const s = g.createLinearGradient(0, 0, 0, hh);
    s.addColorStop(0, '#56707c'); s.addColorStop(0.6, '#7d9296'); s.addColorStop(1, '#5c6460');
    g.fillStyle = s; g.fillRect(0, 0, w, hh);
    // what stands outside, soft behind the glass: the porch's piers, a palm in a pot
    g.fillStyle = 'rgba(40,44,46,0.35)';
    for (const x of [0.16, 0.72]) g.fillRect(w * x, hh * 0.2, w * 0.1, hh * 0.72);
    g.fillRect(0, hh * 0.12, w, hh * 0.06);
    for (let i = 0; i < 13; i++) { const a = -2.9 + i * 0.22; g.strokeStyle = 'rgba(46,74,50,0.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(w * 0.47, hh * 0.56); g.quadraticCurveTo(w * 0.47 + Math.cos(a) * 34, hh * 0.56 + Math.sin(a) * 60, w * 0.47 + Math.cos(a) * 62, hh * 0.56 + Math.sin(a) * 40); g.stroke(); }
    g.fillStyle = 'rgba(52,42,34,0.6)'; g.fillRect(w * 0.455, hh * 0.56, w * 0.03, hh * 0.36);
    for (let i = 0; i <= 4; i++) { g.fillStyle = '#c4d2d6'; g.fillRect((i * w) / 4 - 1.4, 0, 2.8, hh); g.fillRect(0, (i * hh) / 4 - 1.4, w, 2.8); }
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { g.fillStyle = '#eef3f4'; g.beginPath(); g.arc((i * w) / 4, (j * hh) / 4, 4.4, 0, 7); g.fill(); }
  });
  const bottles = f.sheet.add(400, 120, (g, w, hh) => {
    const s = g.createLinearGradient(0, 0, 0, hh); s.addColorStop(0, '#ffc060'); s.addColorStop(1, '#a8561c'); g.fillStyle = s; g.fillRect(0, 0, w, hh);
    for (let j = 0; j < 3; j++) { for (let i = 0; i < 44; i++) { g.fillStyle = ['#3a2a18', '#7a3a18', '#2c5a3a', '#d8d0b8', '#5a1a14', '#c88a2a'][(i * 5 + j * 3) % 6]; const t = 18 + ((i * 7 + j) % 4) * 3; g.fillRect(6 + i * 9, 34 + j * 38 - t, 5, t); g.fillRect(7.5 + i * 9, 30 + j * 38 - t, 2, 5); } g.fillStyle = '#2a1a10'; g.fillRect(0, 34 + j * 38, w, 4); }
  });
  f.bar(205.8, 16666, 8.6, 3.8, LOUNGE, 'mre-lobby', 'Lobby Bar (M Resort)', 'gin under a red ceiling, bubbles, cream', 31);
  f.food(x0 + 1.06, 16683, Math.PI / 2, 9.4, 3.9, WOOD, { ...SIGN, text: 'M CAFÉ', fg: '#fff0d4', bg: '#4a2c1c', sub: 'COFFEE  •  PASTRY  •  GELATO' }, 'mre-cafe', 'M Café (M Resort)', 'a flat white, a cheese danish, gelato', 0xffdca8, [0xc88a4a, 0xf0d8a8], { shirt: 0xf2ede2, vest: 0x4a2c1c });
  // ---- overhead: three dark beams the long way, rolls of red cloth between them
  f.draw((k) => {
    const cy = h - 0.14;
    const beams = [x0 + 0.5, x0 + 8.6, x1 - 8.6, x1 - 0.5];
    for (const [i, x] of beams.entries()) {
      const w = i === 0 || i === 3 ? 0.9 : 1.3;
      k.box(vcMat(0.6), DARK, x, cy - 0.36, (z0 + z1) / 2, w, 0.7, z1 - z0 - 0.8);
      for (let z = z0 + 2.4; z < z1 - 1; z += 3.6) k.can(x, cy - 0.72, z, 0.12, 0xffe2b0);
    }
    const n = Math.round((z1 - z0 - 1) / 1.75);
    for (let i = 1; i < beams.length; i++) for (let j = 0; j < n; j++) roll(k, beams[i - 1] + (i === 1 ? 0.45 : 0.65), beams[i] - (i === 3 ? 0.45 : 0.65), cy - 0.56, z0 + 0.5 + (j + 0.5) * ((z1 - z0 - 1) / n), ((z1 - z0 - 1) / n) * 0.98);
  });
  f.draw((k, _p, sheet) => {
    vestibule(b, k, DOOR, z1, { wall: 0xa8b4b8, frame: 0x9fb2ba, mat: 0x4a2c1c }, true);
    // the wall of glass round the doors, its fins
    const Z = z1 - 0.42;
    for (const [u, w] of [[(x0 + 0.5 + DOOR.x - DOOR.half - 0.3) / 2, DOOR.x - DOOR.half - x0 - 0.8], [(x1 - 0.5 + DOOR.x + DOOR.half + 0.3) / 2, x1 - DOOR.x - DOOR.half - 0.8]] as const) for (const s of [-1, 1]) sheet.quad(k, pane, u + (s * w) / 4, 3.15, Z, w / 2 - 0.04, 6.1, Math.PI, 0xffffff);
    sheet.quad(k, [pane[0], pane[1], pane[2], 150], DOOR.x, 4.75, Z, DOOR.half * 2 + 0.5, 2.9, Math.PI);
    for (const x of [x0 + 0.5, (x0 + DOOR.x - DOOR.half) / 2 + 0.1, DOOR.x - DOOR.half - 0.28, DOOR.x + DOOR.half + 0.28, (x1 + DOOR.x + DOOR.half) / 2 - 0.1, x1 - 0.5]) k.box(vcMat(0.3, 0.6), 0x9fb2ba, x, 3.15, Z - 0.16, 0.08, 6.2, 0.4);
    k.box(vcMat(0.4, 0.6), 0x9fb2ba, DOOR.x, 3.3, Z - 0.1, DOOR.half * 2 + 0.6, 0.16, 0.24);
    // the sides: boards of dark wood with strips of amber, light at their head
    boards(k, sheet, amb, x0 + 0.42, 16699.4, Math.PI / 2, 21, 5.6);
    boards(k, sheet, amb, x0 + 0.42, 16669.6, Math.PI / 2, 15.6, 5.6);
    boards(k, sheet, amb, x1 - 0.42, 16692.4, -Math.PI / 2, 35.6, 5.6);
    boards(k, sheet, amb, (x0 + x1) / 2, z0 + 0.42, 0, x1 - x0 - 1, 5.6, 6);
    for (const [x, s] of [[x0 + 0.62, 1], [x1 - 0.62, -1]] as const) for (const [a, c] of s > 0 ? [[16662, 16710]] : [[16674.6, 16710]]) k.box(glowMat(), LAMP, x, 5.68, (a + c) / 2, 0.1, 0.05, c - a);
    // behind the bar: bottles before light
    k.box(vcMat(0.5), DARK, 205.8, 2.3, z0 + 0.6, 8.8, 3.2, 0.2);
    sheet.quad(k, bottles, 205.8, 2.3, z0 + 0.72, 8.4, 2.8);
    // the way to the casino: jambs of stone through both walls, the house's name over it
    const [a, c] = [TO_CASINO.z - TO_CASINO.half, TO_CASINO.z + TO_CASINO.half];
    for (const z of [a - 0.12, c + 0.12]) k.box(vcMat(0.6), CREAM, (x1 + CASINO.x0) / 2, 2.2, z, 1.6, 4.4, 0.26);
    k.box(vcMat(0.6), CREAM, (x1 + CASINO.x0) / 2, 4.5, TO_CASINO.z, 1.6, 0.24, TO_CASINO.half * 2 + 0.5);
    k.box(vcMat(0.6), CREAM, x1 - 0.5, 5.2, TO_CASINO.z, 0.2, 1.16, 9.8);
    sheet.quad(k, word, x1 - 0.61, 5.2, TO_CASINO.z, 5.2, 1.04, -Math.PI / 2);
    k.box(glowMat(), LAMP, x1 - 0.66, 4.58, TO_CASINO.z, 0.06, 0.05, 9.6);
    floorRect(k, slabs(), x1 - 0.3, CASINO.x0 + 0.7, a, c, 0.034, 5);
    // two red rugs under the chairs
    for (const x of [204.4, 219.6]) floorRect(k, redRug(), x - 3, x + 3, 16693.4, 16704.6, 0.036, 4.4);
  });
  for (const z of [a0() - 0.13, a1() + 0.13]) b.collider(x1 - 0.4, CASINO.x0 + 0.3, z - 0.13, z + 0.13, 0, 4.4, true);
  // ---- chairs of leather on the rugs, low tables, tall lamps with shades of parchment
  for (const [x, s] of [[204.4, 1], [219.6, -1]] as const) for (const [i, z] of [16695.6, 16702.4].entries()) {
    f.sofa(x - 1.6, z, Math.PI / 2, 2, HIDE, DARK, i ? [] : s > 0 ? [0.3] : []);
    f.sofa(x + 1.6, z, -Math.PI / 2, 2, HIDE, DARK, i && s < 0 ? [-0.3] : []);
    f.lowTable(x, z, 0x2a1f19, BRONZE);
    const [lx, lz] = [x + s * -2.5, z + (i ? 1.7 : -1.7)];
    f.solid(lx - 0.2, lx + 0.2, lz - 0.2, lz + 0.2, 1.7, (k) => { k.cyl(vcMat(0.4, 0.4), 0x1c1512, lx, 0.03, lz, 0.2, 0.22, 0.06, 12); for (let q = 0; q < 5; q++) k.cyl(vcMat(0.4, 0.4), 0x2a1f19, lx, 0.18 + q * 0.24, lz, 0.05 + (q % 2) * 0.04, 0.09 - (q % 2) * 0.04, 0.24, 8); k.cyl(glowMat(), 0xc8803c, lx, 1.5, lz, 0.26, 0.26, 0.5, 14); });
  }
  for (const [x, z] of [[201, 16707.8], [222.9, 16707.8], [222.9, 16686], [201, 16676.6]] as const) f.solid(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 1.1, (k) => pottedPalm(k, x, z, 3, 0x3a2a20));
  wayBoard(f, 212, 4.5, 16680, 0, 5, ['CASINO  •  M BAR  •  TAVERN  →', 'LOBBY BAR  ↑   M CAFÉ  ←'], h - 0.6, { wood: 0xb8a078, fg: '#4a2c1c', bg: '#eadcc0' });
  idlers(f, [[209.8, 16689.4, 0.6, 0x3a6ad8], [210.7, 16690.3, -2.5, 0xf2ede2], [215.6, 16705.6, 2.8, 0xb8402a]]);
  f.finish('m-resort-lobby', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: DOOR.x, width: DOOR.half * 2 }, { side: 'east', at: TO_CASINO.z, width: TO_CASINO.half * 2 }]));
}
const a0 = (): number => TO_CASINO.z - TO_CASINO.half;
const a1 = (): number => TO_CASINO.z + TO_CASINO.half;

// ---------------------------------------------------------------- the floor

const TABLES = [
  ...[-7.6, 0, 7.6].flatMap((u, i) => [
    { game: i === 1 ? 'craps' : 'blackjack', x: PITS[0].x + u, z: PITS[0].z - 3.4, rot: Math.PI } as const,
    { game: i === 1 ? 'roulette' : 'blackjack', x: PITS[0].x + u, z: PITS[0].z + 3.4, rot: 0 } as const,
  ]),
  ...[-3.7, 3.7].flatMap((u, i) => [
    { game: i ? 'roulette' : 'blackjack', x: PITS[1].x + u, z: PITS[1].z - 3.4, rot: Math.PI } as const,
    { game: i ? 'blackjack' : 'craps', x: PITS[1].x + u, z: PITS[1].z + 3.4, rot: 0 } as const,
  ]),
];

/** The lamp over the M Bar: a funnel of gold shells, wide at the ceiling, under it a ring of screens and a soffit in steps. */
function funnel(k: Kit, sheet: SignSheet, px: readonly (readonly [number, number, number, number])[], cy: number): void {
  const { x, z } = ROUNDBAR;
  for (let i = 0; i < 6; i++) {
    const [r0, r1] = [0.75 + i * i * 0.085 + i * 0.12, 0.75 + (i + 1) ** 2 * 0.085 + (i + 1) * 0.12];
    const y = 3.9 + i * 0.36;
    k.cyl(glowMat(), [0xffd27a, 0xffb848, 0xf09a30, 0xffc868, 0xe88a28, 0xffcf80][i], x, y + 0.17, z, r1 - 0.06, r0, 0.31, 26);
    k.cyl(vcMat(0.35, 0.7), 0x8a5a2a, x, y + 0.345, z, r1 + 0.02, r1 - 0.05, 0.05, 26);
  }
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; k.box(vcMat(0.35, 0.7), 0xb07a38, x + Math.cos(a) * 1.72, 5.05, z + Math.sin(a) * 1.72, 0.05, 2.4, 0.05, -a, 0, -0.8); }
  for (const [i, r] of [6.9, 6.1, 5.3].entries()) {
    const y = cy - 0.1 - i * 0.26;
    k.add(new THREE.RingGeometry(r - 0.8, r, 44).rotateX(Math.PI / 2), vcMat(0.6), [0xb87a34, 0xc88a3e, 0xd89c4c][i], x, y - 0.14, z);
    k.add(new THREE.CylinderGeometry(r, r, 0.24, 44, 1, true), vcMat(0.6), 0x8a5a2a, x, y - 0.02, z);
    k.add(new THREE.TorusGeometry(r + 0.03, 0.03, 4, 44).rotateX(Math.PI / 2), glowMat(), 0xffc060, x, y - 0.13, z);
  }
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; tv(k, sheet, [...px[i % px.length]] as [number, number, number, number], x + Math.sin(a) * 3.3, 3.5, z + Math.cos(a) * 3.3, 1.7, a); k.box(vcMat(0.4, 0.6), 0x3a2c22, x + Math.sin(a) * 3.2, (4 + cy) / 2, z + Math.cos(a) * 3.2, 0.05, cy - 4, 0.05); }
}

export function buildMResortCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const cy = h - 0.3;
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 5);
  const lines = [0, 1, 2].map((i) => f.sheet.add(300, 170, (g, w, hh) => odds(g, w, hh, i + 3)));
  const races = f.sheet.add(300, 170, (g, w, hh) => {
    g.fillStyle = '#a8381c'; g.fillRect(0, 0, w, hh); g.fillStyle = '#7e2410'; g.fillRect(0, 0, w, 34);
    g.textAlign = 'center'; g.fillStyle = '#ffe9b8'; g.font = 'bold 24px Georgia, serif'; g.fillText('LOS GATITOS PARK', w / 2, 26, w - 16);
    g.font = 'bold 19px Arial'; g.fillStyle = '#ffffff'; g.fillText('RACE 9  •  TURF  •  1 MILE', w / 2, 60);
    g.textAlign = 'left'; g.font = 'bold 15px Consolas, monospace';
    for (const [i, [n, o]] of [['1 LAZY SUNDAY', '5-2'], ['2 NINTH LIFE', '4-1'], ['3 CARDBOARD BOX', '3-1'], ['4 WHO, ME?', '12-1'], ['5 RED LASER DOT', '8-5']].entries()) { g.fillStyle = i % 2 ? '#ffe2b0' : '#ffffff'; g.fillText(n, 24, 84 + i * 19); g.fillText(o, w - 66, 84 + i * 19); }
  });
  const [amb, stn, red, blue] = [shell(f), stone(f), redGlass(f), blueGlass(f)];
  const cage = f.sheet.text(512, 48, 'CASHIER  •  PLAYER SERVICES', '#ffe2b0', '#2a1f19', SIGN.family);
  const ice = f.sheet.text(420, 70, '32 DEGREES DRAFT', '#dff4ff', '#1c3a52', SIGN.family);
  const mbar = f.sheet.text(260, 70, 'M BAR', '#ffe2b0', '#3a2418', SIGN.family);
  f.bar(ROUNDBAR.x, ROUNDBAR.z, 8, 0, ROUND, 'mre-mbar', 'M Bar (M Resort)', 'the M Mule, an old fashioned, soda and lime', 23);
  // (it is round: he can order from the walk too)
  b.shopSpots.push({ kind: 'bar', catalog: 'mre-mbar', position: new THREE.Vector3(ROUNDBAR.x - 5.5, 0, ROUNDBAR.z), radius: 2, label: 'M Bar (M Resort)', hint: 'the M Mule, an old fashioned, soda and lime' });
  f.bar(TAPS.x, TAPS.z, 12, 4.2, ICE, 'mre-32', '32 Degrees Draft (M Resort)', 'a pint off the frozen rail, a flight of four', 51);
  f.food(x1 - 1.06, 16681, -Math.PI / 2, 9.4, 3.9, 0x3a1f16, { ...SIGN, text: 'ANTHONY’S', fg: '#ffd98a', bg: '#3a1512', sub: 'PRIME STEAK & SEAFOOD' }, 'mre-anthony', 'Anthony’s Prime Steak & Seafood (M Resort)', 'a filet, a lobster tail, a crab cake', 0xffc070, [0x8c2f1c, 0xe8b070], { shirt: 0xf4f4f0, vest: 0x1c1a19 });
  windows(f, 289.2, z0 + 0.46, 0, 9.6, { wood: 0x5a3018, top: 0x2a1f19, trim: 0xb88a50, glow: 0xffb050, shirt: 0xf4f4f0, vest: 0x7a1f18 }, { text: 'RACE & SPORTS BOOK', fg: '#ffe2b0', bg: '#4a2412' }, { catalog: sportsbookCatalog(NAME), label: `${NAME} Race & Sports Book`, hint: 'a betting slip, a parlay card, wings' }, 3.5);

  buildCasinoFloor(b, {
    id: 'm-resort',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'west', at: TO_CASINO.z, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'north', at: TO_TAVERN.x, width: TO_TAVERN.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', plain: true, ceilingY: h - 0.1, trim: BRONZE, cove: LAMP, wainscot: 0x3c281c, upperWall: 0x8a6440, seat: 0x2a2f36, slotThemes: [4, 1, 5, 0, 2, 6],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.75,
      wallFixtures: [{ kind: 'cage', side: 'south', u: PITS[0].x, w: 13 }, { kind: 'atm', side: 'south', u: 230.4 }],
      paths: [[x0 + 0.6, WALK.x, WALK.z0 - 0.6, WALK.z1 + 0.6], [TO_TAVERN.x - 3.6, TO_TAVERN.x + 3.6, z0 + 0.6, WALK.z0], [x0 + 2.4, x1 - 2.4, z1 - 4.4, z1 - 2], [x0 + 2.4, TO_TAVERN.x, z0 + 2.6, z0 + 5], [x0 + 2.2, x0 + 4.4, z0 + 0.6, z1 - 0.6], [x1 - 5, x1 - 2.6, BOOK.z1, z1 - 2]],
      keepOut: [[BOOK.x0, x1 - 0.6, z0 + 0.6, BOOK.z1 + 0.6], [ROUNDBAR.x - 7, ROUNDBAR.x + 7, ROUNDBAR.z - 7, ROUNDBAR.z + 7], [TAPS.x - 8, TAPS.x + 8, TAPS.z - 4.4, TAPS.z + 5.2], ...PITS.map((p): [number, number, number, number] => [p.x - p.rx, p.x + p.rx, p.z - 6.6, p.z + 6.4])],
    },
    carpet: ['#6e5d49', '#dccfb4', '#b5301c'],
    carpetMap: { map: curls().map!.clone(), metres: 6.4 },
    wall: 0x7a5636,
    ceiling: 0x8a5a30,
    light: 0xffc484,
    lamp: 32,
    slots: { accent: '#ffb040', topper: 0xff9a3a, rows: [
      { x: 263.6, z: 16652, count: 8, along: 'z', facing: Math.PI / 2 },
      { x: 269.4, z: 16652, count: 8, along: 'z', facing: -Math.PI / 2 },
      { x: 273.4, z: 16651, count: 6, along: 'z', facing: Math.PI / 2 },
      { x: 283.6, z: 16682, count: 5, along: 'z', facing: Math.PI / 2 },
      { x: 289.4, z: 16682, count: 5, along: 'z', facing: -Math.PI / 2 },
    ] },
    slotLabel: 'M Resort Slots',
    tables: TABLES.map((t) => ({ ...t, label: `M Resort ${t.game[0].toUpperCase()}${t.game.slice(1)}` })),
    felt: 0x2c4a5a,
    guard: { kick: [DOOR.x, DOOR.z + 6] },
    pickups: [{ x: TAPS.x + 7, y: 1.35, z: TAPS.z + 3.4, amount: 5, label: 'Frozen Rail Pack' }],
    tourists: [
      { pts: [[x0 + 2, 16667.2], [252, 16667.2], [257, 16663], [257, z0 + 2], [257, 16663], [252, 16667.2]], prop: 'bag' },
      { pts: [[272, 16670.2], [252, 16670.2], [x0 + 2, 16670.2], [252, 16670.2]], prop: 'yard-drink' },
    ],
  });

  b.collider(x0, x1, z0, z1, cy, h);
  // ---- overhead: copper everywhere, the trough of dark wood over the walk with a lip of bronze and light along both edges, a dark plate over each pit
  f.draw((k) => {
    k.box(vcMat(0.45, 0.25), COPPER, (x0 + x1) / 2, cy + 0.05, (z0 + z1) / 2, x1 - x0 - 1.2, 0.1, z1 - z0 - 1.2);
    for (let x = x0 + 5; x < x1 - 2; x += 5) k.box(vcMat(0.5), 0x7c4a20, x, cy - 0.01, (z0 + z1) / 2, 0.05, 0.03, z1 - z0 - 1.4);
    for (let z = z0 + 5; z < z1 - 2; z += 5) k.box(vcMat(0.5), 0x7c4a20, (x0 + x1) / 2, cy - 0.01, z, x1 - x0 - 1.4, 0.03, 0.05);
    const [a, c, m] = [x0 + 0.7, WALK.x - 0.2, (WALK.z0 + WALK.z1) / 2];
    k.box(vcMat(0.6), 0x3a281c, (a + c) / 2, cy - 0.34, m, c - a, 0.5, 3.6);
    for (let x = a + 0.7; x < c; x += 0.7) k.box(vcMat(0.6), 0x22170f, x, cy - 0.6, m, 0.03, 0.02, 3.5);
    for (const s of [-1, 1]) {
      k.box(vcMat(0.3, 0.8), 0x8a7050, (a + c) / 2, cy - 0.42, m + s * 1.86, c - a, 0.62, 0.12);
      k.box(glowMat(), 0xffb850, (a + c) / 2, cy - 0.07, m + s * 2.06, c - a, 0.05, 0.2);
      // copper that leans up and away from it
      k.box(vcMat(0.45, 0.25), 0xc07a34, (a + c) / 2, cy - 0.32, m + s * 3.05, c - a, 0.05, 2.1, 0, s * 0.27);
    }
    for (let x = a + 2; x < c; x += 4) k.can(x, cy - 0.61, m, 0.14, 0xffeccc);
    for (const p of PITS) {
      const w = p.rx * 2 + 0.6;
      k.box(vcMat(0.75), 0x2a201a, p.x, cy - 0.5, p.z, w, 0.9, 12.4);
      for (const s of [-1, 1]) k.box(glowMat(), 0xffb850, p.x, cy - 0.06, p.z + s * 6.34, w - 0.4, 0.05, 0.16);
      for (let u = -w / 2 + 1.4; u < w / 2; u += 3) for (const v of [-4.6, 4.6]) k.can(p.x + u, cy - 0.96, p.z + v, 0.12, 0xffeccc);
    }
    for (let x = x0 + 4; x < BOOK.x0 - 2; x += 5) for (const z of [16644.4, 16650, 16661]) k.can(x, cy - 0.02, z, 0.13, 0xffe2b0);
  });
  for (const p of PITS) b.collider(p.x - p.rx - 0.3, p.x + p.rx + 0.3, p.z - 6.2, p.z + 6.2, cy - 0.95, cy);
  // ---- on the floor: the walk of travertine, blue-grey carpet along it and under the tables, gold stripes in the sportsbook
  f.draw((k) => {
    floorRect(k, slabs(), x0 + 0.2, WALK.x, WALK.z0, WALK.z1, 0.036, 5);
    floorRect(k, slabs(), TO_TAVERN.x - 3, TO_TAVERN.x + 3, z0 + 0.2, WALK.z0, 0.036, 5);
    floorRect(k, ripples(), x0 + 0.6, 275.4, WALK.z1, z1 - 4.6, 0.033, 6);
    floorRect(k, stripes(), BOOK.x0, x1 - 0.6, z0 + 0.6, BOOK.z1, 0.034, 4.6);
    for (const [p, q, r, s] of [[x0 + 0.6, WALK.x, WALK.z1, WALK.z1 + 0.1], [x0 + 0.6, TO_TAVERN.x - 3, WALK.z0 - 0.1, WALK.z0], [TO_TAVERN.x + 3, WALK.x, WALK.z0 - 0.1, WALK.z0], [WALK.x, WALK.x + 0.1, WALK.z0 - 0.1, WALK.z1 + 0.1], [BOOK.x0, x1 - 0.6, BOOK.z1, BOOK.z1 + 0.1]] as const) floorRect(k, vcMat(0.4, 0.5), p, q, r, s, 0.038, 4, BRONZE);
  });
  // ---- drums of amber shell in two rows along the walk
  f.draw((k, _p, sheet) => {
    for (let i = 0; i < 9; i++) { const x = x0 + 4.6 + i * 5.2; for (const z of [WALK.z0 - 0.9, WALK.z1 + 0.9]) amber(k, sheet, amb, x, 4.55 + (i % 2) * 0.3, z, 0.46, 1.5, cy - 0.3); }
  });
  // ---- falls of crystal over the tables, screens in frames of wood under them
  f.draw((k, _p, sheet) => {
    for (const p of PITS) {
      const w = p.rx * 2 - 5;
      k.box(vcMat(0.35, 0.6), 0x2a2622, p.x, cy - 1, p.z, w + 0.3, 0.1, 1.5);
      crystal(k, p.x, p.z, w, 1.2, 4.55, cy - 1);
      const n = p.rx > 10 ? 3 : 2;
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
        const x = p.x + (i - (n - 1) / 2) * 5.4;
        k.at(x, 3.9, p.z + s * 0.16, s > 0 ? 0 : Math.PI, () => { k.box(vcMat(0.6), 0x6a4a30, 0, 0, 0, 2.1, 1.32, 0.24); k.box(vcMat(0.4), 0x0c0c10, 0, 0, 0.125, 1.8, 1.04, 0.02); sheet.quad(k, px[(i * 2 + (s > 0 ? 1 : 0)) % 5], 0, 0, 0.14, 1.72, 0.97); });
      }
    }
  });
  f.draw((k, _p, sheet) => funnel(k, sheet, px, cy));
  f.draw((k, _p, sheet) => {
    // the names of the two bars
    k.box(vcMat(0.5), 0x3a2418, ROUNDBAR.x - 5.4, 5.35, ROUNDBAR.z, 0.16, 0.84, 3.1);
    for (const s of [-1, 1]) sheet.quad(k, mbar, ROUNDBAR.x - 5.4 + s * 0.09, 5.35, ROUNDBAR.z, 2.9, 0.76, (s * Math.PI) / 2);
    for (const v of [-1.3, 1.3]) k.box(vcMat(0.4, 0.6), 0x3a2c22, ROUNDBAR.x - 5.4, (5.77 + cy) / 2, ROUNDBAR.z + v, 0.05, cy - 5.77, 0.05);
    const y = 3.5;
    k.box(vcMat(0.4, 0.3), 0x1c3a52, TAPS.x, y, TAPS.z, 11, 0.9, 1.8);
    for (const e of [-0.48, 0.48]) k.box(vcMat(0.3, 0.8), 0xa8bcc8, TAPS.x, y + e, TAPS.z, 11.16, 0.06, 1.96);
    k.box(glowMat(), 0xb8e4ff, TAPS.x, y - 0.53, TAPS.z, 10.6, 0.03, 1.5);
    for (const s of [0, Math.PI]) sheet.quad(k, ice, TAPS.x, y, TAPS.z + (s ? -0.92 : 0.92), 4.9, 0.82, s);
    for (const s of [-1, 1]) for (const v of [-1, 1]) k.box(vcMat(0.3, 0.8), 0xa8bcc8, TAPS.x + s * 5, (y + cy) / 2 + 0.2, TAPS.z + v * 0.7, 0.06, cy - y - 0.4, 0.06);
    // a long row of taps down the middle
    k.box(vcMat(0.25, 0.8), 0xc4d4dc, TAPS.x, 1.5, TAPS.z, 8, 0.16, 0.3);
    for (let i = 0; i < 34; i++) for (const s of [-1, 1]) { const x = TAPS.x - 3.9 + i * 0.236; k.box(vcMat(0.5), [0x8c1f1c, 0xe8b23a, 0x2a5a8a, 0x2c6a3a, 0xf2ede2, 0x1c1a19][(i * 5 + (s > 0 ? 2 : 0)) % 6], x, 1.72, TAPS.z + s * 0.16, 0.05, 0.28, 0.05); }
    for (let i = 0; i < 5; i++) k.box(vcMat(0.4, 0.5), 0x2c343c, TAPS.x - 3.8 + i * 1.9, 0.75, TAPS.z, 0.2, 1.4, 0.2);
  });
  // ---- the sportsbook: boards and screens over the windows, box lamps of amber on the side wall, desks for the races
  f.draw((k, _p, sheet) => {
    const Z = z0 + 0.66;
    k.box(vcMat(0.6), 0x7a4420, (BOOK.x0 + x1 - 0.6) / 2, 3.5, Z, x1 - 0.6 - BOOK.x0, 7, 0.1);
    for (let y = 0.7; y < 7; y += 0.7) k.box(vcMat(0.6), 0x5a3018, (BOOK.x0 + x1 - 0.6) / 2, y, Z + 0.055, x1 - 0.6 - BOOK.x0, 0.03, 0.02);
    sheet.quad(k, px[2], 286.4, 5.35, Z + 0.12, 5, 3, 0);
    sheet.quad(k, races, 292, 5.35, Z + 0.12, 5, 3, 0);
    for (const [i, x] of [280.6, 297.6].entries()) { k.box(vcMat(0.4), 0x0c0c10, x, 3.2, Z + 0.08, 5.2, 3.2, 0.06); sheet.quad(k, lines[i], x, 3.2, Z + 0.12, 5, 3); tv(k, sheet, px[i], x - 1.2, 5.9, Z + 0.06, 2.1, 0); tv(k, sheet, px[i + 3], x + 1.2, 5.9, Z + 0.06, 2.1, 0); }
    const X = x1 - 0.66;
    k.box(vcMat(0.6), 0x7a4420, X, 3.5, (z0 + BOOK.z1) / 2, 0.1, 7, BOOK.z1 - z0 - 1);
    sheet.quad(k, lines[2], X - 0.07, 4, 16650.6, 5, 3, -Math.PI / 2);
    for (const z of [16645.6, 16655.6]) tv(k, sheet, px[z > 16650 ? 1 : 4], X - 0.05, 3.9, z, 3.4, -Math.PI / 2);
    for (const z of [16643.4, 16648, 16653, 16657.6]) { k.box(glowMat(), 0xffc050, X - 0.42, 6.25, z, 0.6, 0.62, 1.7); for (const e of [-0.33, 0.33]) k.box(vcMat(0.4, 0.6), 0x4a3020, X - 0.42, 6.25 + e, z, 0.68, 0.05, 1.78); }
    for (let x = BOOK.x0 + 2; x < x1 - 1; x += 4) for (const z of [16646, 16651, 16656]) k.can(x, cy - 0.02, z, 0.12, 0xffdca8);
  });
  for (const [r, z] of [16648.6, 16652.6].entries()) for (const [i, x] of [284.2, 294.2].entries()) deskRow(f, x, z, 6, false, { wood: 0x4a2c1a, top: 0x2a1f19, cloth: 0x2a2f36, glow: 0xffb050 }, (n) => (n * 5 + i * 3 + r * 7) % 4 === 1);
  // ---- the walls: wood and amber; the cashier's name
  f.draw((k, _p, sheet) => {
    boards(k, sheet, amb, (x0 + x1) / 2, z1 - 0.6, Math.PI, x1 - x0 - 1.4, 6.9, 6.4);
    boards(k, sheet, amb, (x0 + 0.6 + TO_TAVERN.x - TO_TAVERN.half) / 2, z0 + 0.6, 0, TO_TAVERN.x - TO_TAVERN.half - x0 - 0.8, 6.9, 5.4);
    boards(k, sheet, amb, (BOOK.x0 + TO_TAVERN.x + TO_TAVERN.half) / 2, z0 + 0.6, 0, BOOK.x0 - TO_TAVERN.x - TO_TAVERN.half - 0.2, 6.9, 5.4);
    boards(k, sheet, amb, x0 + 0.6, (z0 + a0()) / 2, Math.PI / 2, a0() - z0 - 0.8, 6.9, 5.4);
    boards(k, sheet, amb, x0 + 0.6, (z1 + a1()) / 2, Math.PI / 2, z1 - a1() - 0.8, 6.9, 5.4);
    boards(k, sheet, amb, x1 - 0.6, (BOOK.z1 + z1) / 2, -Math.PI / 2, z1 - BOOK.z1 - 0.8, 6.9, 5.4);
    k.box(vcMat(0.6), DARK, PITS[0].x, 5.5, z1 - 0.9, 12, 0.9, 0.24);
    sheet.quad(k, cage, PITS[0].x, 5.5, z1 - 1.04, 8, 0.75, Math.PI);
    k.box(vcMat(0.6), CREAM, TO_TAVERN.x, 5.6, z0 + 0.7, TO_TAVERN.half * 2 + 0.6, 1.9, 0.16);
  });
  for (const [x, z, q] of [[229.6, 16663.4, stn], [229.6, 16673.8, stn], [251.8, 16663.6, red], [262.4, 16663.6, blue], [257.9, 16673.2, stn], [257.9, 16684.6, red], [274.6, 16660.4, stn], [274.8, 16687.2, blue], [292.6, 16662.6, red], [292.6, 16674.6, blue]] as const) post(f, x, z, cy, q);
  wayBoard(f, x0 + 6.8, 5.1, 16668.6, -Math.PI / 2, 4.6, ['←  32 DEGREES  •  TAVERN', 'TABLES  •  CASHIER  →', 'M BAR  •  SPORTS BOOK  ↑'], cy - 0.6, { wood: 0xb8a078, fg: '#4a2c1c', bg: '#eadcc0' });
  for (const [x, z] of [[227.6, 16662.2], [227.6, 16675]] as const) f.solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 1.1, (k) => pottedPalm(k, x, z, 3, 0x3a2a20));
  f.finish('m-resort', gateOf(x0, x1, z0, z1, h, [{ side: 'west', at: TO_CASINO.z, width: TO_CASINO.half * 2 }, { side: 'north', at: TO_TAVERN.x, width: TO_TAVERN.half * 2 }]));
}

// ---------------------------------------------------------------- the tavern

export function buildMResortTavern(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = TAVERN;
  roomShell(b, { name: 'M Resort Casino • Tavern', ...TAVERN, open: ['south'], floor: planks(), tile: 4.4, wall: 0x24262a, base: 0x141517, baseH: 1.1, trim: 0xa8adb2, ceiling: 0x1a1816, cans: 0, lamp: 0xffd0a0, power: 15 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 5);
  const banner = f.sheet.text(512, 74, 'RAIDERS TAVERN & GRILL', '#f0f2f4', '#111214', "'Arial Black', Arial, sans-serif");
  const arms = f.sheet.add(200, 220, (g, w, hh) => {
    // a shield of the house's own: silver, black, a cat with a helmet
    g.fillStyle = '#1a1b1e'; g.fillRect(0, 0, w, hh);
    g.beginPath(); g.moveTo(16, 18); g.lineTo(w - 16, 18); g.lineTo(w - 16, hh * 0.58); g.quadraticCurveTo(w * 0.8, hh * 0.86, w / 2, hh - 10); g.quadraticCurveTo(w * 0.2, hh * 0.86, 16, hh * 0.58); g.closePath();
    g.fillStyle = '#c4c9ce'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#0c0c0e'; g.stroke();
    g.fillStyle = '#0c0c0e';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 14, 70); g.lineTo(w / 2 + s * 46, 36); g.lineTo(w / 2 + s * 50, 88); g.fill(); }
    g.beginPath(); g.ellipse(w / 2, 104, 52, 44, 0, 0, 7); g.fill();
    g.fillStyle = '#e8ecef'; g.fillRect(w / 2 - 7, 58, 14, 34);
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * 20, 104, 9, 6, 0, 0, 7); g.fill(); g.fillStyle = '#e8ecef'; g.fillRect(w / 2 + s * 30 - 15, 126, 30, 4); }
    g.fillRect(w / 2 - 40, 136, 80, 4);
    g.font = "bold 22px 'Arial Black', Arial"; g.textAlign = 'center'; g.fillStyle = '#0c0c0e'; g.fillText('GAME DAY', w / 2, 176);
  });
  const K = z0 + 1.06;
  f.food(251.6, K, 0, 10.2, 3.9, 0x16171a, { ...SIGN, text: 'TAVERN GRILL', fg: '#f0f2f4', bg: '#16171a', sub: 'OPEN TILL THE LAST WHISTLE' }, 'mre-grill', 'Raiders Tavern & Grill (M Resort)', 'the tavern burger, dry-rub wings, fish and chips', 0xffe2b0, [0xb8642c, 0xe8c050], { shirt: 0x111214, vest: 0xa8adb2 });
  f.food(264.6, K, 0, 10.2, 3.9, 0x7a2018, { ...SIGN, text: 'VIG DELI', fg: '#fff0d4', bg: '#7a2018', sub: 'SANDWICHES  •  SOUP  •  PICKLES' }, 'mre-deli', 'Vig Deli (M Resort)', 'pastrami on rye, a tuna melt, a pickle', 0xffdca0, [0xb8502c, 0xe8d0a0], { shirt: 0xf4f4f0, vest: 0x7a2018 });
  f.food(277.6, K, 0, 10.2, 3.9, 0x1f5a4a, { ...SIGN, text: 'JAYDE FUZION', fg: '#c8f0d8', bg: '#123a30', sub: 'NOODLES  •  SUSHI' }, 'mre-jayde', 'Jayde Fuzion (M Resort)', 'salmon nigiri, dumplings, seafood udon', 0xffd090, [0xe88a5a, 0xf2ede2], { shirt: 0x16171a, vest: 0x1f5a4a });
  f.shop(x0 + 1.06, 16631, Math.PI / 2, 8.4, 3.7, 0x3a2418, { ...SIGN, text: 'THE M STORE', fg: '#fff0d4', bg: '#3a2418' }, 'mre-shop', 'The M Store (M Resort)', 'a small white M, a robe, red dice');
  // ---- the bar in the middle: a halo of screens in black, golden plates in steps over it
  const [bx, bz] = [257, 16622];
  f.bar(bx, bz, 12.4, 4.6, SILVER, 'mre-tavern', 'Raiders Tavern (M Resort)', 'a silver pint, a black hole stout', 77);
  f.draw((k, _p, sheet) => {
    for (const [i, [w, d]] of [[20, 12.4], [17.4, 9.8], [14.8, 7.2]].entries()) {
      const y = h - 0.4 - i * 0.28;
      k.box(vcMat(0.45, 0.2), [0xb87a34, 0xc88a3e, 0xd89c4c][i], bx, y, bz, w, 0.2, d);
      k.box(glowMat(), 0xffb850, bx, y - 0.115, bz, w - 0.16, 0.03, d - 0.16);
      k.box(vcMat(0.45, 0.2), [0x9a6428, 0xb07634, 0xc08840][i], bx, y - 0.14, bz, w - 0.5, 0.04, d - 0.5);
    }
    const y = 3.75;
    k.box(vcMat(0.5), 0x101113, bx, y, bz, 11.4, 1.5, 3.2);
    for (const e of [-0.8, 0.8]) k.box(vcMat(0.3, 0.8), 0xc4c9ce, bx, y + e, bz, 11.6, 0.08, 3.4);
    k.box(glowMat(), 0xe8eef4, bx, y - 0.86, bz, 11, 0.03, 2.8);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) sheet.quad(k, px[(i + (s > 0 ? 0 : 2)) % 5], bx - 4.1 + i * 2.73, y, bz + s * 1.62, 2.4, 1.34, s > 0 ? 0 : Math.PI);
    for (const s of [-1, 1]) sheet.quad(k, px[s > 0 ? 4 : 1], bx + s * 5.72, y, bz, 2.4, 1.34, (s * Math.PI) / 2);
    for (const u of [-5, 5]) for (const v of [-1.3, 1.3]) k.box(vcMat(0.3, 0.7), 0x8a8f94, bx + u, 4.9, bz + v, 0.08, 0.8, 0.08);
  });
  // ---- over the way in the tavern's name, its shield; screens along the east wall
  f.draw((k, _p, sheet) => {
    floorRect(k, slabs(), TO_TAVERN.x - TO_TAVERN.half, TO_TAVERN.x + TO_TAVERN.half, z1 - 0.3, CASINO.z0 + 0.7, 0.036, 5);
    k.box(vcMat(0.5), 0x111214, TO_TAVERN.x, 5.15, z1 - 0.3, 11.8, 1.3, 0.3);
    for (const s of [-1, 1]) k.box(vcMat(0.3, 0.8), 0xa8adb2, TO_TAVERN.x, 5.15 + s * 0.66, z1 - 0.3, 11.9, 0.06, 0.36);
    sheet.quad(k, banner, TO_TAVERN.x, 5.15, z1 - 0.46, 7.6, 1.08, Math.PI);
    const X = x1 - 0.46;
    k.box(vcMat(0.6), 0x101113, X, 3.2, 16623.6, 0.1, 3.6, 21);
    for (const [i, z] of [16616.4, 16622, 16631.2].entries()) { sheet.quad(k, px[(i * 2) % 5], X - 0.07, 3.3, z, 4.9, 2.75, -Math.PI / 2); }
    sheet.quad(k, arms, X - 0.07, 3.3, 16626.6, 2.5, 2.75, -Math.PI / 2);
    for (const y of [1.36, 5.04]) k.box(glowMat(), 0xe8eef4, X - 0.08, y, 16623.6, 0.04, 0.05, 20.8);
    sheet.quad(k, arms, x0 + 0.46, 3.4, 16618.6, 2.6, 2.86, Math.PI / 2);
    // both sides of the way in: black boards with lines of silver, screens and the shield on the long one
    const Z = z1 - 0.12;
    for (const [p, q] of [[x0 + 0.5, TO_TAVERN.x - TO_TAVERN.half - 0.1], [TO_TAVERN.x + TO_TAVERN.half + 0.1, x1 - 0.5]]) {
      k.box(vcMat(0.6), 0x101113, (p + q) / 2, 2.7, Z, q - p, 5.4, 0.1);
      for (const y of [1.1, 5.04]) k.box(y > 2 ? glowMat() : vcMat(0.3, 0.8), y > 2 ? 0xe8eef4 : 0xa8adb2, (p + q) / 2, y, Z - 0.06, q - p - 0.2, 0.05, 0.03);
      k.box(vcMat(0.5), 0xb87a34, (p + q) / 2, 5.46, Z - 0.04, q - p, 0.14, 0.26);
    }
    for (const [i, x] of [267.4, 280.6].entries()) sheet.quad(k, px[i * 3], x, 3.2, Z - 0.06, 5.4, 3, Math.PI);
    sheet.quad(k, arms, 274, 3.2, Z - 0.06, 2.9, 3.1, Math.PI);
    // chairs' lamps: rows of small golden drums
    for (const x of [270.4, 275.2, 280]) for (const z of [16617.4, 16623.4, 16629.4]) { k.cyl(glowMat(), 0xffb850, x, 3.4, z, 0.3, 0.3, 0.36, 14); for (const e of [-0.2, 0.2]) k.cyl(vcMat(0.35, 0.7), 0x2a2622, x, 3.4 + e, z, 0.32, 0.32, 0.05, 14); k.cyl(vcMat(0.5), 0x2a2622, x, (3.6 + h) / 2, z, 0.012, 0.012, h - 3.6, 4); }
    for (let x = x0 + 3; x < x1; x += 4.4) for (const z of [z0 + 3.4, 16634.6]) k.can(x, h - 0.15, z, 0.12, 0xffe2b0);
  });
  for (const [i, x] of [270.4, 275.2, 280].entries()) booth(f, x, 16617.4, 0, 0x17181b, 0x2a211b, i % 2 === 0, 0x3a3d42);
  for (const [i, x] of [270.4, 275.2, 280].entries()) booth(f, x, 16629.4, 0, 0x17181b, 0x2a211b, i === 1, 0x3a3d42);
  for (const [i, x] of [270.4, 275.2, 280].entries()) patioTable(f, x, 16623.4, 0x2a211b, 0x17181b, 0x8a8f94, i % 3);
  for (const [x, z] of [[266, 16636.8], [246, 16637]] as const) f.solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 1.1, (k) => pottedPalm(k, x, z, 2.9, 0x2a2c30));
  idlers(f, [[252.8, z0 + 3.6, Math.PI, 0x111214], [265.6, z0 + 3.4, Math.PI, 0xc4c9ce], [278.8, z0 + 3.6, Math.PI, 0xb8402a], [248.4, 16630, -1.6, 0x3a6ad8]]);
  f.finish('m-resort-tavern', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_TAVERN.x, width: TO_TAVERN.half * 2 }]));
}
