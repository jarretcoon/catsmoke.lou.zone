import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { glassMat, glowMat, ropeLine, vcMat, type Kit } from './interiorKit';
import { booth, idlers, patioTable, roomShell, screens, tv } from './loungeKit';
import { Fitout, type BarLook } from './newFloorKit';
import { bars, bones, broadleaf, fringe, globes, ice, leaves, plates, reef, ribbon, vault } from './suncoastArt';
import { deskRow, store, vestibule, wayBoard, windows } from './valleyRooms';
import { canvasTex, mapLit } from './themedKit';
import { sportsbookCatalog } from './walkinFixtures';
import { floorRect, gateOf } from './walkinKit';
import { BAR_SC, CASINO, DOOR, FOOD, LOBBY, PIT, TO_CASINO, TO_FOOD, WEST_BAR } from '../realMap/suncoastFacts.ts';
import './suncoastCatalogs';

/*
 * The Suncoast as it is since its renovation: a hall of cream stone with a black front desk before a wall of mosaic leaves, a ribbon of glass over it; behind it the floor, a carpet
 * like a reef under a long ribbed vault, turquoise felts and cream chairs, the square West Bar under its stepped canopy with a cube of screens, the round Bar SC under a lamp of
 * glass rods, the seats for the races; and the food hall, half of it Du-par's in dark red, half of it counters round a black kiosk full of ferns.
 */
const NAME = 'Suncoast';
const CREAM = 0xe9e0d0;
const PLASTER = 0xded4c2;
const OAK = 0xb99a74;
const BLACK = 0x1c1a19;
const NAVY = 0x14223e;
const WINE = 0x5c1a1e;
const BRASS = 0xb8945a;
const COVE = 0xffe2b0;
const ORANGE = 0xc8641e;
const WEST: BarLook = { top: 0x1e1c1c, front: 0xd8c4a4, trim: BRASS, stool: ORANGE, glow: 0xffd89a, bartender: [0xf4efe4, 0x1b2d4c] };
const ROUND: BarLook = { top: 0xefe9de, front: 0x1f3a4c, trim: BRASS, stool: 0x2f6f76, glow: 0xffdca8, bartender: [0xf4efe4, 0x5c1a1e] };
const SERIF = "Georgia, 'Times New Roman', serif";
const SIGN = { family: 'Arial, Helvetica, sans-serif' };
type G = CanvasRenderingContext2D;

/** The name of the house as its screens show it: white letters on navy. */
const named = (f: Fitout) => f.sheet.add(300, 170, (g, w, h) => { g.fillStyle = '#101d3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 50px ${SERIF}`; g.fillText('SUNCOAST', w / 2, h * 0.46, w * 0.86); g.font = `16px ${SERIF}`; g.fillText('HOTEL  •  CASINO', w / 2, h * 0.68); });
/** Pictures for the walls, painted here: the dome at dusk, the green with somebody asleep on it, the mountains to the west. */
const pictures = (f: Fitout) => [0, 1, 2].map((i) => f.sheet.add(180, 120, (g: G, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  for (const [at, c] of ([[['#2a3a62', '#d8784a', '#f0c07a'], ['#8cb8d0', '#cfe0dc', '#e8ecd8'], ['#e0a070', '#f0cfa0', '#f6e6c8']][i].map((c, j) => [j / 2, c] as const)])[0]) s.addColorStop(at, c);
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  if (i === 0) { g.fillStyle = '#3a2430'; g.fillRect(0, h * 0.72, w, h * 0.3); g.fillRect(w * 0.36, h * 0.5, w * 0.28, h * 0.3); g.fillStyle = '#a8322a'; g.beginPath(); g.ellipse(w / 2, h * 0.5, w * 0.13, h * 0.24, 0, Math.PI, 0); g.fill(); g.fillStyle = '#ffd98a'; for (let j = 0; j < 9; j++) g.fillRect(8 + j * 19, h * 0.8, 8, 12); }
  else if (i === 1) { g.fillStyle = '#4c8a4a'; g.beginPath(); g.moveTo(0, h * 0.7); g.quadraticCurveTo(w * 0.5, h * 0.46, w, h * 0.66); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#e8dcb0'; g.beginPath(); g.ellipse(w * 0.72, h * 0.8, 26, 8, 0, 0, 7); g.fill(); g.fillStyle = '#e08a3a'; g.beginPath(); g.ellipse(w * 0.36, h * 0.72, 12, 6, 0, 0, 7); g.fill(); g.beginPath(); g.arc(w * 0.44, h * 0.7, 5, 0, 7); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.24, h * 0.74); g.lineTo(w * 0.24, h * 0.3); g.stroke(); g.fillStyle = '#c8402c'; g.beginPath(); g.moveTo(w * 0.24, h * 0.3); g.lineTo(w * 0.36, h * 0.36); g.lineTo(w * 0.24, h * 0.42); g.fill(); }
  else for (const [y, c] of [[0.5, '#a8604a'], [0.66, '#8a4638'], [0.82, '#5e302a']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let j = 0; j <= 9; j++) g.lineTo((j * w) / 9, h * (y - ((j * 7 + y * 50) % 5) * 0.045)); g.lineTo(w, h); g.fill(); }
}));

/** (light from the trays and the walls lies on the whole ceiling: it is cream in the photographs, not brown) */
const bright = (m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial => { m.emissive.set(0xffecd0); m.emissiveMap = m.map; m.emissiveIntensity = 0.3; return m; };
/** Plates of plaster full of small holes, in a net of thin bars: the ceiling everywhere but over the tables. */
let net: THREE.MeshStandardMaterial | null = null;
const plaster = (): THREE.MeshStandardMaterial => (net ??= bright(mapLit(canvasTex(256, 256, (g, w) => { g.fillStyle = '#efe7d8'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(150,134,110,0.42)'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) g.fillRect(i * 16 + 6, j * 16 + 6, 4, 4); g.fillStyle = '#d2c6b0'; g.fillRect(0, 0, w, 9); g.fillRect(0, 0, 9, w); g.fillStyle = '#fbf6ea'; g.fillRect(0, 9, w, 3); g.fillRect(9, 0, 3, w); }, true), 0.92)));
/** A flat ceiling with holes in it; its plates are `each` metres wide. */
function ceiling(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, holes: readonly { x: number; z: number; rx: number; rz: number }[], each = 1.8, color = 0xffffff): void {
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const [a, c] = [(x1 - x0) / 2, (z1 - z0) / 2];
  const s = new THREE.Shape([new THREE.Vector2(-a, -c), new THREE.Vector2(a, -c), new THREE.Vector2(a, c), new THREE.Vector2(-a, c)]);
  for (const o of holes) s.holes.push(new THREE.Path().absellipse(o.x - cx, o.z - cz, o.rx, o.rz, 0, Math.PI * 2, false, 0));
  const g = new THREE.ShapeGeometry(s, 24).rotateX(Math.PI / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / each, uv.getY(i) / each);
  k.add(g, plaster(), color, cx, y, cz);
}
/** A square tray let up into the ceiling: a frame, a line of light round it, a bright field. */
function tray(k: Kit, x: number, z: number, w: number, d: number, y: number): void {
  k.box(glowMat(), 0xd8cbb0, x, y - 0.02, z, w - 0.3, 0.03, d - 0.3);
  k.box(glowMat(), 0xc4b292, x, y - 0.05, z, w - 1.5, 0.04, d - 1.5);
  for (const s of [-1, 1]) { k.box(vcMat(0.75), CREAM, x + s * (w / 2), y - 0.1, z, 0.36, 0.24, d + 0.36); k.box(vcMat(0.75), CREAM, x, y - 0.1, z + s * (d / 2), w - 0.36, 0.24, 0.36); k.box(glowMat(), COVE, x + s * (w / 2 - 0.24), y - 0.06, z, 0.07, 0.06, d - 0.5); k.box(glowMat(), COVE, x, y - 0.06, z + s * (d / 2 - 0.24), w - 0.5, 0.06, 0.07); }
}

// ---------------------------------------------------------------- the hall with the front desk

export function buildSuncoastLobby(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = LOBBY;
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  roomShell(b, { name: 'Suncoast • Front Desk', ...LOBBY, open: ['north'], openings: [{ side: 'south', at: DOOR.x, width: DOOR.half * 2, h: DOOR.h }], floor: ice(), tile: 4.4, wall: PLASTER, base: OAK, baseH: 2.9, trim: BLACK, ceiling: null, cans: 0, lamp: 0xffe6c4, power: 17 });
  const f = new Fitout(b, NAME, [1024, 512]);
  const name = named(f);
  const art = pictures(f);
  const to = f.sheet.text(460, 60, 'CASINO  •  WEST BAR  •  FOOD', '#fff2d8', '#14223e', SERIF);
  const desk = f.sheet.text(300, 40, 'FRONT DESK', '#e8d4a8', '#1c1a19', SERIF);
  const [dx, dz] = [x0 + 2.1, -5990.6];
  f.desk(dx, dz, Math.PI / 2, 11.4, { body: BLACK, top: 0x2a2624, line: 0xffdca4, back: 0xcfc2ae, shirt: 0xf4f4f0, vest: NAVY }, { text: 'FRONT DESK', sub: 'KEYS, MAPS, MINTS', fg: '#e8d4a8', bg: '#1c1a19', family: SERIF });
  store(f, x1 - 0.46, -5986.4, -Math.PI / 2, 7.4, 3.3, { wood: 0x6a4a34, back: 0xd8c8ac, top: 0xf0e8da, trim: BRASS, glow: COVE, shirt: 0xf4efe4, vest: NAVY, goods: [0xc8641e, 0x1f6f78, 0xe8dcc0, 0xa8322a, 0x1b2d4c] }, { text: 'THE SUNDRY COAST', sub: 'MAGNETS, MINTS, A SMALL RED DOME', fg: '#fff2d8', bg: '#1f5a64', family: SERIF }, { catalog: 'coast-shop', label: 'The Sundry Coast (Suncoast)', hint: 'a red dome four inches high, a square of the carpet, mints' });
  f.draw((k, _p, sheet) => {
    vestibule(b, k, DOOR, z1, { wall: CREAM, frame: 0x5a4432, mat: NAVY }, true);
    // ---- the wall of leaves in its frame, small plates of white relief round it, lamps on the desk
    k.at(x0 + 0.42, 0, dz, Math.PI / 2, () => {
      k.box(vcMat(0.85), 0xe4dac8, 0, 3.6, 0.1, 14.6, 6.6, 0.2);
      for (let i = 0; i < 36; i++) for (const y of [6.1, 6.45]) k.box(vcMat(0.8), 0xf4ecde, -7.1 + i * 0.405, y, 0.22, 0.32, 0.26, 0.06, 0, 0, i % 2 ? 0.2 : -0.2);
      k.quad(leaves(), 0xffffff, 0, 3.5, 0.5, 12.6, 4.2);
      for (const s of [-1, 1]) { k.box(vcMat(0.4), 0x4a3a30, s * 6.36, 3.5, 0.46, 0.12, 4.4, 0.18); k.box(vcMat(0.4), 0x4a3a30, 0, 3.5 + s * 2.16, 0.46, 12.84, 0.12, 0.18); k.box(glowMat(), COVE, s * 7.2, 3.4, 0.24, 0.05, 5.6, 0.05); }
      k.box(vcMat(0.7), 0x4a3a30, 0, 3.5, 0.4, 12.6, 4.2, 0.1);
      k.box(glowMat(), COVE, 0, 5.78, 0.42, 12.6, 0.05, 0.1);
      sheet.quad(k, desk, 0, 0.66, dx - x0 - 0.42 + 0.43, 2.8, 0.38);
      for (const u of [-3.6, 3.6]) { k.cyl(vcMat(0.35, 0.6), BRASS, u, 1.36, 1.66, 0.05, 0.1, 0.34, 8); k.cyl(glowMat(), 0xfff0d0, u, 1.72, 1.66, 0.17, 0.2, 0.42, 14); }
    });
    for (const x of [x0 + 5.1, x0 + 6.7]) ropeLine(k, x, dz - 4, x, dz + 3.2, 0xc8c8c8, 0x141416);
    // ---- the ceiling: three edges of plaster that turn round the ribbon of glass, light between them
    const [y0, y1] = [6.5, h - 0.05];
    const hole = { x: cx - 0.6, z: cz - 0.6, rx: 9.4, rz: 10.2 };
    ceiling(k, x0 + 0.3, x1 - 0.3, z0 + 0.1, z1 - 0.3, y0, [hole], 40, 0xf2eadc);
    k.box(vcMat(0.9), 0xe6dcc8, cx, y1, cz, x1 - x0 - 0.4, 0.05, z1 - z0 - 0.4);
    for (const [e, y, c] of [[0, y0 + 0.1, 0xf2eadc], [-1.3, y0 + 0.5, 0xeee4d2], [-2.5, y0 + 0.86, 0xe8dcc6]] as const) { const n = 40; for (let i = 0; i < n; i++) { const p = (j: number): [number, number] => { const q = (j / n) * Math.PI * 2; return [hole.x + Math.cos(q) * (hole.rx + e), hole.z + Math.sin(q) * (hole.rz + e)]; }; const [[ax, az], [bx, bz]] = [p(i), p(i + 1)]; const [l, r] = [Math.hypot(bx - ax, bz - az) + 0.06, Math.atan2(-(bz - az), bx - ax)]; k.box(vcMat(0.8), c, (ax + bx) / 2, y, (az + bz) / 2, l, 0.24, e ? 1.1 : 0.3, r); k.box(glowMat(), COVE, (ax + bx) / 2, y + 0.16, (az + bz) / 2, l, 0.04, e ? 0.9 : 0.14, r); } }
    ribbon(k, hole.x - 0.6, hole.z, 7.6, 2.1, 5.75, y1);
    for (const [u, v] of [[-10.6, -11], [10.6, -11], [-10.6, 11], [10.6, 11], [-4, -11.6], [4, -11.6]] as const) k.can(cx + u, y0 - 0.02, cz + v, 0.13, 0xfff0d4);
    // ---- its other walls: oak to the height of a door, pictures, the way on under the name of the house
    for (const [i, z] of [-6000.4, -5994.4].entries()) k.at(x1 - 0.46, 3.0, z, -Math.PI / 2, () => { k.box(vcMat(0.4), BLACK, 0, 1.2, 0.03, 3.3, 2.26, 0.08); sheet.quad(k, art[i], 0, 1.2, 0.08, 3, 2); k.box(glowMat(), COVE, 0, 2.44, 0.12, 2.4, 0.04, 0.08); });
    for (const s of [-1, 1]) k.at(DOOR.x + s * 8, 0, z1 - 0.46, Math.PI, () => { k.box(vcMat(0.4), BLACK, 0, 4.4, 0.03, 4.3, 2.3, 0.08); sheet.quad(k, s > 0 ? art[2] : name, 0, 4.4, 0.08, 4, 2.02); for (const u of [-3.4, 3.4]) { k.cyl(glowMat(), 0xffe6b8, u, 3.9, 0.16, 0.1, 0.1, 0.7, 10); k.cyl(vcMat(0.35, 0.7), BRASS, u, 3.5, 0.16, 0.13, 0.1, 0.08, 10); } });
    const [lo, hi] = [TO_CASINO.x - TO_CASINO.half, TO_CASINO.x + TO_CASINO.half];
    for (const [a, c] of [[x0 + 0.1, lo], [hi, x1 - 0.1]] as const) { k.box(vcMat(0.75), PLASTER, (a + c) / 2, y0 / 2, z0 + 0.2, c - a, y0, 0.4); k.box(vcMat(0.5), OAK, (a + c) / 2, 1.45, z0 + 0.43, c - a, 2.9, 0.06); k.box(vcMat(0.5), BLACK, (a + c) / 2, 0.08, z0 + 0.46, c - a, 0.16, 0.08); k.box(vcMat(0.5), BLACK, (a + c) / 2, 2.94, z0 + 0.45, c - a, 0.07, 0.08); }
    k.box(vcMat(0.75), PLASTER, TO_CASINO.x, (4.4 + y0) / 2, z0 + 0.2, hi - lo, y0 - 4.4, 0.4);
    for (const x of [lo, hi]) k.box(vcMat(0.5), 0x4a3a30, x, 2.2, z0 + 0.25, 0.4, 4.4, 0.6);
    k.box(vcMat(0.5), 0x4a3a30, TO_CASINO.x, 4.5, z0 + 0.25, hi - lo + 0.4, 0.26, 0.6); k.box(vcMat(0.5), NAVY, TO_CASINO.x, 5.3, z0 + 0.45, 8, 1.12, 0.1); sheet.quad(k, to, TO_CASINO.x, 5.3, z0 + 0.52, 7.4, 0.96);
    // a ring of darker stone round the middle of the floor
    for (const [r, w, c] of [[5.6, 0.34, 0x8a6a4c], [5.1, 0.12, BRASS]] as const) k.add(new THREE.RingGeometry(r - w, r, 56).rotateX(-Math.PI / 2), vcMat(0.25), c, DOOR.x, 0.034, cz + 1);
  });
  for (const [a, c] of [[x0, TO_CASINO.x - TO_CASINO.half], [TO_CASINO.x + TO_CASINO.half, x1]] as const) b.collider(a, c, z0, z0 + 0.45, 0, h, true);
  b.collider(x0, x1, z0, z1, 6.4, h);
  // ---- where one waits: a sofa and four chairs on the east side, broad leaves in dark pots
  f.sofa(x1 - 1.3, -5996.6, -Math.PI / 2, 3.4, 0x2f6f76, BLACK, [0.8]); f.lowTable(x1 - 3.2, -5996.6, 0xefe9de, BRASS);
  f.chair(x1 - 5, -5997.8, Math.PI / 2, CREAM, BLACK, true); f.chair(x1 - 5, -5995.6, Math.PI / 2, CREAM, BLACK);
  f.chair(x1 - 3.2, -5999.4, 0, ORANGE, BLACK); f.chair(x1 - 3.2, -5993.8, Math.PI, ORANGE, BLACK);
  f.draw((k) => { floorRect(k, reef(), x1 - 6.2, x1 - 0.8, -6000.6, -5992.8, 0.036, 6); });
  for (const [x, z] of [[x0 + 1.4, dz - 7.4], [x0 + 1.4, dz + 7.4], [x0 + 2.8, dz - 7.8], [x1 - 1.2, -6001.8], [DOOR.x - 5, z1 - 1.3], [DOOR.x + 5, z1 - 1.3]] as const) f.solid(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0.75, (k) => broadleaf(k, x, z, 2.2 + (Math.abs(x + z) % 1) * 0.5));
  idlers(f, [[x0 + 4.1, -5989.4, -Math.PI / 2, 0xe8d8b8], [x0 + 4.1, -5988.3, -Math.PI / 2 + 0.2, 0x8a4a6a], [-10634.2, -6000.4, 2.4, 0x2a5a8a]]);
  f.finish('suncoast-lobby', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: DOOR.x, width: DOOR.half * 2 }, { side: 'north', at: TO_CASINO.x, width: TO_CASINO.half * 2 }]));
}

// ---------------------------------------------------------------- the floor

/** Two rows under the vault, the dealers between them. */
const TABLES = [
  { game: 'blackjack', u: -13.4, v: -4.6, rot: Math.PI }, { game: 'roulette', u: -4.6, v: -4.6, rot: Math.PI }, { game: 'blackjack', u: 4.6, v: -4.6, rot: Math.PI }, { game: 'craps', u: 13, v: -4.6, rot: Math.PI },
  { game: 'craps', u: -13, v: 4.6, rot: 0 }, { game: 'blackjack', u: -4.6, v: 4.6, rot: 0 }, { game: 'roulette', u: 4.6, v: 4.6, rot: 0 }, { game: 'blackjack', u: 13.4, v: 4.6, rot: 0 },
] as const;
const WALK = { x0: -10683, x1: -10597.4, z0: -6016, z1: -6011.6 } as const;
const RACES = { x: -10643, w: 17 } as const;

export function buildSuncoastCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const cy = 5.7;
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 5);
  const name = named(f);
  const art = pictures(f);
  const cage = f.sheet.text(512, 48, 'CASHIER  •  PLAYERS CLUB', '#14223e', '#e2d2b0', SERIF);
  const west = f.sheet.text(260, 52, 'WEST BAR', '#fff2d8', '#17130f', SERIF);
  const sc = f.sheet.add(260, 130, (g, w, hh) => { g.fillStyle = '#16303f'; g.fillRect(0, 0, w, hh); g.fillStyle = '#e8dcc0'; g.fillRect(16, 26, w - 32, 3); g.fillRect(16, hh - 29, w - 32, 3); g.textBaseline = 'middle'; g.font = `bold 54px ${SERIF}`; g.fillStyle = '#f6eede'; g.textAlign = 'left'; g.fillText('BAR', 18, hh * 0.53, 118); g.fillStyle = '#d2a85e'; g.font = `bold 66px ${SERIF}`; g.fillText('S', 150, hh * 0.42); g.fillText('C', 188, hh * 0.62); });
  const odds = [0, 1].map((i) => f.sheet.add(280, 160, (g, w, hh) => { g.fillStyle = '#0a0f16'; g.fillRect(0, 0, w, hh); g.font = 'bold 13px Consolas, monospace'; g.textBaseline = 'middle'; const who = ['SUNNY SIDE UP', 'NINTH LIFE', 'LATE FOR DINNER', 'OLD SOCK', 'TWO TAILS', 'BRUSH ME NOT', 'RED DOME', 'SLOW TUESDAY', 'HAIRBALL', 'WINDOW SEAT']; for (let r = 0; r < 9; r++) { const n = r * 3 + i * 5; const y = (r + 0.5) * (hh / 9); g.fillStyle = r ? '#ffd24a' : '#8fd8e8'; g.textAlign = 'left'; g.fillText(r ? `${r}  ${who[n % 10]}` : ['RACE 4  •  SIX FURLONGS', 'RACE 7  •  ONE MILE'][i], 10, y); if (r) { g.textAlign = 'right'; g.fillStyle = n % 3 ? '#8df06a' : '#ff6a4a'; g.fillText(`${2 + ((n * 7) % 28)}-1`, w - 12, y); } } }));

  f.bar(WEST_BAR.x, WEST_BAR.z, 9.2, 9.2, WEST, 'coast-west', 'West Bar (Suncoast)', 'a cold draft, an old fashioned, bar nuts', 23);
  f.bar(BAR_SC.x, BAR_SC.z, 6.6, 0, ROUND, 'coast-sc', 'Bar SC (Suncoast)', 'a glass of red, an orange spritz, cheese on a board', 47);
  // (one can order from every side of both)
  const every = (at: { x: number; z: number }, out: number, half: number, catalog: string, label: string, hint: string): void => { for (const [sx, sz] of [[-1, 0], [1, 0], [0, -1]] as const) { const p = (u: number) => new THREE.Vector3(at.x + sx * out + (sx ? 0 : u), 0, at.z + sz * out + (sx ? u : 0)); b.shopSpots.push({ kind: 'bar', catalog, position: p(-half), end: p(half), radius: 2, label, hint }); } };
  every(WEST_BAR, 5.8, 3.8, 'coast-west', 'West Bar (Suncoast)', 'a cold draft, an old fashioned, bar nuts');
  every(BAR_SC, 4.8, 0.1, 'coast-sc', 'Bar SC (Suncoast)', 'a glass of red, an orange spritz, cheese on a board');
  windows(f, -10626, z0 + 0.46, 0, 8.4, { wood: 0x6a4a34, top: 0x1e1c1c, trim: BRASS, glow: 0x8fd8e8, shirt: 0xf4f4f0, vest: NAVY }, { text: 'RACES AND SPORTS', sub: 'BET HERE  •  COLLECT HERE', fg: '#ffffff', bg: '#101d3a', family: SERIF }, { catalog: sportsbookCatalog(NAME), label: `${NAME} Sportsbook`, hint: 'a betting slip, a parlay card, wings' }, 3.8);

  buildCasinoFloor(b, {
    id: 'suncoast',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'south', at: TO_CASINO.x, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'south', at: TO_FOOD.x, width: TO_FOOD.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', plain: true, ceilingY: h - 0.05, trim: BRASS, cove: COVE, wainscot: OAK, upperWall: 0xe2d8c6, seat: 0xe9e0d0, slotThemes: [2, 0, 5, 3, 1, 6],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.75,
      wallFixtures: [{ kind: 'cage', side: 'north', u: -10673, w: 13 }, { kind: 'atm', side: 'north', u: -10660 }],
      paths: [[WALK.x0, WALK.x1, WALK.z0 - 0.3, WALK.z1 + 0.3], [TO_CASINO.x - 5.2, TO_CASINO.x + 5.2, WALK.z1, z1 - 0.4], [TO_FOOD.x - 6.2, TO_FOOD.x + 6.2, WALK.z1, z1 - 0.4], [x0 + 1.6, x1 - 1.6, -6043.4, -6041], [x0 + 1, x0 + 3.2, z0 + 1, z1 - 1], [x1 - 3.2, x1 - 1, z0 + 1, z1 - 1]],
      keepOut: [[PIT.x - PIT.a - 0.6, PIT.x + PIT.a + 0.6, PIT.z - PIT.c - 1, PIT.z + PIT.c + 1], [WEST_BAR.x - 8.4, WEST_BAR.x + 8.4, WEST_BAR.z - 8.4, WEST_BAR.z + 8.4], [BAR_SC.x - 7, BAR_SC.x + 7, BAR_SC.z - 7, BAR_SC.z + 7], [RACES.x - 10, -10620.6, z0 + 0.4, -6044]],
    },
    carpet: ['#0f5c66', '#e2682c', '#d8a24a'],
    carpetMap: { map: reef().map!.clone(), metres: 6.6 },
    wall: 0xded4c2,
    ceiling: 0xe8dfce,
    light: 0xffe2ba,
    lamp: 36,
    slots: { accent: '#ff9a4a', topper: 0x5ad0d8, rows: [
      { x: -10678.6, z: -6008, count: 7, along: 'x', facing: Math.PI },
      { x: -10659.6, z: -6008, count: 7, along: 'x', facing: Math.PI },
      { x: -10630.4, z: -6008, count: 6, along: 'x', facing: Math.PI },
      { x: -10616.2, z: -6047, count: 7, along: 'x', facing: 0 },
    ] },
    slotLabel: 'Suncoast Slots',
    tables: TABLES.map((t) => ({ game: t.game, x: PIT.x + t.u, z: PIT.z + t.v, rot: t.rot, label: `Suncoast ${t.game[0].toUpperCase()}${t.game.slice(1)}` })),
    felt: 0x3fb8b4,
    guard: { kick: [DOOR.x, DOOR.z + 6] },
    pickups: [{ x: WEST_BAR.x + 3.9, y: 1.35, z: WEST_BAR.z + 3.9, amount: 5, label: 'West Bar Pack' }],
    tourists: [
      { pts: [[-10639, z1 - 2], [-10639, -6013], [-10606, -6013], [-10606, z1 - 2], [-10606, -6013], [-10639, -6013]], prop: 'camera' },
      { pts: [[-10641.4, -6014.6], [-10681, -6014.6], [-10641.4, -6014.6], [-10600, -6014.6]], prop: 'yard-drink' },
    ],
  });

  // ---- overhead: plates of plaster, the vault over the tables, trays of light
  b.collider(x0, x1, z0, z1, cy, h);
  f.draw((k, _p, sheet) => {
    ceiling(k, x0 + 0.3, x1 - 0.3, z0 + 0.3, z1 - 0.3, cy, [{ x: PIT.x, z: PIT.z, rx: PIT.a, rz: PIT.c }]);
    vault(k, PIT.x, PIT.z, PIT.a, PIT.c, cy, h - 0.12);
    for (const [x, z, w, d] of [[-10656, -6008, 12, 4.4], [-10674, -6008, 12, 4.4], [-10624, -6008, 12, 4.4], [-10668, -6048.6, 14, 5], [-10643, -6049.4, 14, 5], [-10610, -6048.4, 16, 5], [-10606, -6018, 12, 5], [-10606, -6042.4, 12, 4.6]] as const) tray(k, x, z, w, d, cy);
    for (let x = WALK.x0 + 2; x < WALK.x1; x += 4.3) k.can(x, cy - 0.02, -6013.8, 0.13, 0xfff0d4);
    for (const z of [-6038.8, -6033, -6023, -6018]) for (const x of [-10661.6, -10617.4]) k.can(x, cy - 0.02, z, 0.13, 0xfff0d4);
    // ---- the canopy of the West Bar: a square of black glass in the ceiling, two slabs of oak under it with light between, a cube of screens
    const { x, z } = WEST_BAR;
    k.box(vcMat(0.12, 0.6), 0x14161a, x, cy - 0.03, z, 15.4, 0.05, 15.4);
    for (const s of [-1, 1]) { k.box(vcMat(0.75), CREAM, x + s * 7.7, cy - 0.1, z, 0.4, 0.26, 15.8); k.box(vcMat(0.75), CREAM, x, cy - 0.1, z + s * 7.7, 15.4, 0.26, 0.4); }
    for (const [w, y, c] of [[12.6, cy - 0.5, 0xe4d6bc], [8.6, cy - 0.86, 0xc9ab82]] as const) { k.box(vcMat(0.55), c, x, y, z, w, 0.24, w); k.box(vcMat(0.45), 0x8a6a48, x, y - 0.13, z, w + 0.02, 0.05, w + 0.02); for (const s of [-1, 1]) { k.box(glowMat(), COVE, x + s * (w / 2 - 0.4), y + 0.15, z, 0.5, 0.05, w - 0.4); k.box(glowMat(), COVE, x, y + 0.15, z + s * (w / 2 - 0.4), w - 1.4, 0.05, 0.5); } k.box(glowMat(), 0xffdca8, x, y - 0.17, z, w - 3, 0.02, w - 3); }
    k.box(vcMat(0.4), BLACK, x, (cy - 1 + 2.8) / 2, z, 4.7, cy - 1 - 2.8, 4.7);
    for (let i = 0; i < 4; i++) { const r = (i * Math.PI) / 2; for (let j = 0; j < 6; j++) { const u = ((j % 3) - 1) * 1.55; const n = 2.38; sheet.quad(k, (i + j) % 5 === 4 ? name : px[(i * 2 + j) % 5], x + Math.sin(r) * n + Math.cos(r) * u, 3.3 + Math.floor(j / 3) * 0.9, z + Math.cos(r) * n - Math.sin(r) * u, 1.5, 0.86, r); } k.box(vcMat(0.4), BLACK, x + Math.sin(r) * 4.34, cy - 1.24, z + Math.cos(r) * 4.34, r % Math.PI ? 0.1 : 3.4, 0.5, r % Math.PI ? 3.4 : 0.1); sheet.quad(k, west, x + Math.sin(r) * 4.4, cy - 1.24, z + Math.cos(r) * 4.4, 3.2, 0.44, r); }
    // ---- Bar SC: a lamp of glass rods, its board on two sides
    fringe(k, BAR_SC.x, BAR_SC.z, 3.1, cy, 2.5);
    for (const [u, v, r] of [[-3.7, 0, -Math.PI / 2], [0, 3.7, 0], [0, -3.7, Math.PI]] as const) { k.box(vcMat(0.5), BRASS, BAR_SC.x + u, 4.6, BAR_SC.z + v, u ? 0.08 : 2.3, 1.2, u ? 2.3 : 0.08); sheet.quad(k, sc, BAR_SC.x + u * 1.015, 4.6, BAR_SC.z + v * 1.015, 2.2, 1.1, r); for (const s of [-0.9, 0.9]) k.cyl(vcMat(0.4, 0.6), BLACK, BAR_SC.x + u + (u ? 0 : s), (5.2 + cy) / 2, BAR_SC.z + v + (u ? s : 0), 0.02, 0.02, cy - 5.2, 5); }
    // ---- floors: the pale walk, black stone with bars of gold under the West Bar, a round of the hall's stone under the other
    for (const [a, c, p, q] of [[WALK.x0, WALK.x1, WALK.z0, WALK.z1], [TO_CASINO.x - 5, TO_CASINO.x + 5, WALK.z1, z1], [TO_FOOD.x - 6, TO_FOOD.x + 6, WALK.z1, z1]] as const) floorRect(k, plates(), a, c, p, q, 0.034, 3.2);
    floorRect(k, bars(), x - 7.4, x + 7.4, z - 7.4, z + 7.4, 0.035, 3.6);
    k.add(new THREE.CircleGeometry(6.2, 48).rotateX(-Math.PI / 2), ice(), 0xffffff, BAR_SC.x, 0.035, BAR_SC.z); k.add(new THREE.RingGeometry(6.2, 6.4, 48).rotateX(-Math.PI / 2), vcMat(0.3, 0.6), BRASS, BAR_SC.x, 0.036, BAR_SC.z);
  });
  // ---- between the two rows of tables: desks for the pit, the name of the house on a screen over each
  for (const [i, u] of [-9, 0, 9].entries()) f.solid(PIT.x + u - 0.7, PIT.x + u + 0.7, PIT.z - 0.4, PIT.z + 0.4, 1.15, (k, _p, sheet) => { const X = PIT.x + u; k.box(vcMat(0.5), 0xcdb48e, X, 0.52, PIT.z, 1.3, 1.04, 0.7); k.box(vcMat(0.25), 0x1e1c1c, X, 1.08, PIT.z, 1.44, 0.07, 0.84); k.cyl(vcMat(0.35, 0.6), 0x2a2a2c, X, 2, PIT.z, 0.04, 0.05, 1.9, 8); k.box(vcMat(0.4), BLACK, X, 3.36, PIT.z, 1.94, 1.14, 0.12); for (const s of [0, Math.PI]) sheet.quad(k, i === 1 ? name : px[i], X, 3.36, PIT.z + Math.cos(s) * 0.065, 1.84, 1.04, s); });
  // ---- the seats for the races before their wall of screens
  for (const z of [-6050.2, -6047]) deskRow(f, RACES.x + 1.5, z, 9, false, { wood: 0x8a6a48, top: 0x2a2624, cloth: NAVY, glow: 0x5ad0d8 }, (i) => (i * 5 + Math.round(z)) % 4 === 0);
  f.draw((k, _p, sheet) => {
    // ---- the walls: oak below, cream plaster, pictures in black frames with a lamp over each
    const wall = (x: number, z: number, w: number, rot: number, at: readonly number[], seed = 0): void => k.at(x, 0, z, rot, () => {
      k.box(vcMat(0.55), OAK, 0, 0.62, 0.04, w, 1.24, 0.08); k.box(vcMat(0.5), 0x3a2e26, 0, 0.1, 0.07, w, 0.2, 0.1); k.box(vcMat(0.5), 0x3a2e26, 0, 1.27, 0.07, w, 0.07, 0.12);
      k.box(vcMat(0.75), CREAM, 0, cy - 0.2, 0.14, w, 0.32, 0.28); k.box(glowMat(), COVE, 0, cy - 0.38, 0.2, w - 0.1, 0.04, 0.08);
      for (const [i, u] of at.entries()) { k.box(vcMat(0.4), BLACK, u, 3.1, 0.05, 3.5, 2.4, 0.08); sheet.quad(k, art[(i + seed) % 3], u, 3.1, 0.1, 3.2, 2.13); k.box(glowMat(), COVE, u, 4.42, 0.16, 2.6, 0.04, 0.1); for (const s of [-1, 1]) k.box(vcMat(0.7), 0xd2c6b0, u + s * 2.6, 3.2, 0.05, 0.24, 3.8, 0.1); }
    });
    wall(x0 + 0.6, (z0 + z1) / 2, z1 - z0 - 1, Math.PI / 2, [-19, -10, 0, 10, 19]);
    wall(x1 - 0.6, (z0 + z1) / 2, z1 - z0 - 1, -Math.PI / 2, [-19, -10, 0, 10, 19], 1);
    for (const [a, c, s] of [[x0, TO_CASINO.x - TO_CASINO.half, 0], [TO_CASINO.x + TO_CASINO.half, TO_FOOD.x - TO_FOOD.half, 1], [TO_FOOD.x + TO_FOOD.half, x1, 2]] as const) wall((a + c) / 2, z1 - 0.6, c - a, Math.PI, c - a > 40 ? [-16, -8, 0, 8, 16] : c - a > 20 ? [-7, 0, 7] : [0], s);
    wall((x0 + x1) / 2, z0 + 0.6, x1 - x0 - 1.2, 0, [34, 26]);
    // the screens of the races: a long dark board, five games, two lists of horses
    k.at(RACES.x + 1.5, 0, z0 + 0.62, 0, () => { k.box(vcMat(0.6), 0x101216, 0, 3.1, 0.06, RACES.w, 3.8, 0.12); for (const [i, u] of [-6.3, -2.1, 2.1, 6.3].entries()) { sheet.quad(k, i % 3 ? px[i] : odds[i ? 1 : 0], u, 4.02, 0.14, 4, 1.8); sheet.quad(k, i % 3 ? odds[i - 1] : px[i + 1], u, 2.12, 0.14, 3.6, 1.7); } for (const y of [1.18, 5.02]) k.box(glowMat(), 0x5ad0d8, 0, y, 0.13, RACES.w, 0.04, 0.04); });
    k.box(vcMat(0.6), 0xd8c4a0, -10673, 4.5, z0 + 0.85, 12, 0.8, 0.16); sheet.quad(k, cage, -10673, 4.5, z0 + 0.95, 7.6, 0.7);
    k.box(vcMat(0.6), CREAM, TO_CASINO.x, 5.05, z1 - 0.42, TO_CASINO.half * 2, 1.3, 0.3); k.box(vcMat(0.6), CREAM, TO_FOOD.x, 5.05, z1 - 0.42, TO_FOOD.half * 2, 1.3, 0.3); sheet.quad(k, name, TO_CASINO.x, 5.05, z1 - 0.58, 2, 1.12, Math.PI);
  });
  wayBoard(f, TO_CASINO.x, 4.55, -6009.4, 0, 4.4, ['TABLES  ↑', '←  WEST BAR  •  CASHIER', 'BAR SC  •  FOOD  →'], cy, { wood: 0x6a4a34, fg: '#fff2d8', bg: '#14223e' });
  for (const [x, z] of [[-10646.2, -6005.2], [-10633.8, -6005.2], [-10613.2, -6005.2], [-10598.6, -6005.2], [-10661.4, -6019], [-10618.6, -6019]] as const) f.solid(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0.75, (k) => broadleaf(k, x, z, 2.4));
  idlers(f, [[-10655, -6015.2, 0.6, 0x2a5a8a], [-10624, -6012.6, 2.9, 0xe8a02a]]);
  f.finish('suncoast', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_CASINO.x, width: TO_CASINO.half * 2 }, { side: 'south', at: TO_FOOD.x, width: TO_FOOD.half * 2 }]));
}

// ---------------------------------------------------------------- the food hall

/** Where Du-par's ends, and the way into it. */
const DINER = { x: -10613.2, z0: -6001.2, z1: -5997.2 } as const;
const KIOSK = { x: -10606, z: -5995.2, w: 4.4, d: 2.8 } as const;

export function buildSuncoastFood(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = FOOD;
  roomShell(b, { name: 'Suncoast • Quick Bites', ...FOOD, open: ['north'], floor: bones('pale'), tile: 3.4, wall: 0x9c948a, base: 0x7a5c42, baseH: 1.05, trim: BLACK, ceiling: 0xe6dccb, cans: 0, lamp: 0xffe0b4, power: 17 });
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 3);
  const art = pictures(f);
  const quick = f.sheet.text(420, 84, 'QUICK BITES', '#ffffff', '#17171a', 'Arial, Helvetica, sans-serif');
  const parse = f.sheet.text(420, 84, 'DU-PAR’S', '#ffeccc', '#5c1a1e', SERIF);
  // ---- the counters
  f.food(-10604.8, z1 - 1.06, Math.PI, 9.4, 3.9, 0x1c1c1e, { ...SIGN, text: 'STEAK ’N SHAKE', fg: '#ffffff', bg: '#17171a', sub: 'THIN EDGES, THICK STRAWS' }, 'coast-shake', 'Steak ’n Shake (Suncoast)', 'a double steakburger, thin fries, a strawberry shake', 0xfff0d8, [0xb8642c, 0xf0b0b8], { shirt: 0xf4f4f0, vest: 0x1c1c1e });
  f.food(-10594.2, z1 - 1.06, Math.PI, 9.4, 3.9, 0xa8202c, { ...SIGN, text: 'HUEY MAGOO’S', fg: '#ffffff', bg: '#b0202c', sub: 'TENDERS BY THE BOX' }, 'coast-tender', 'Huey Magoo’s (Suncoast)', 'three tenders, eight tenders, garlic toast', 0xffe8c4, [0xd89a4a, 0xe8c070], { shirt: 0xf4f4f0, vest: 0xb0202c });
  f.food(x1 - 1.06, -5992.4, -Math.PI / 2, 8.6, 3.9, 0x2f6f66, { ...SIGN, text: 'NOODLE EXCHANGE', fg: '#ffe9b8', bg: '#1f4a44', sub: 'GIVE ONE, TAKE ONE' }, 'coast-noodle', 'Noodle Exchange (Suncoast)', 'pork ramen, shrimp dumplings, duck on rice', 0xffdca4, [0xe8d0a0, 0xb8642c], { shirt: 0x1a1a1e, vest: 0x2f6f66 });
  f.food(x0 + 1.06, -5990.8, Math.PI / 2, 8.8, 3.7, WINE, { family: SERIF, text: 'DU-PAR’S BAKERY', fg: '#ffeccc', bg: '#5c1a1e', sub: 'PIE, PANCAKES, PIE' }, 'coast-pie', 'Du-par’s Bakery (Suncoast)', 'boysenberry pie, buttermilk pancakes, chicken pot pie', 0xffe2b0, [0x6a2a4a, 0xe8b868], { shirt: 0xf4f4f0, vest: WINE });
  // ---- the kiosk of black steel: coffee, shelves of ferns on its corners, its name on both long sides
  const { x: qx, z: qz, w, d } = KIOSK;
  f.solid(qx - w / 2, qx + w / 2, qz - d / 2, qz + d / 2, 1.12, (k, ppl, sheet) => {
    for (const s of [-1, 1]) { k.box(vcMat(0.5), 0x232326, qx, 0.53, qz + s * (d / 2 - 0.25), w, 1.06, 0.5); k.box(vcMat(0.25), 0xefe9de, qx, 1.09, qz + s * (d / 2 - 0.25), w + 0.1, 0.06, 0.6); k.box(vcMat(0.5), 0x232326, qx + s * (w / 2 - 0.2), 0.53, qz, 0.4, 1.06, d); for (let i = 0; i < 9; i++) k.box(vcMat(0.4), 0x3a3a3e, qx - w / 2 + 0.3 + i * 0.475, 0.55, qz + s * (d / 2 + 0.01), 0.05, 0.9, 0.03); k.box(glowMat(), COVE, qx, 1.02, qz + s * (d / 2 + 0.02), w, 0.03, 0.03); }
    for (const p of [-1, 1]) for (const q of [-1, 1]) {
      for (const [u, v] of [[0, 0], [0.62, 0], [0, 0.62], [0.62, 0.62]] as const) k.box(vcMat(0.4, 0.5), BLACK, qx + p * (w / 2 + 0.2 - u), 2, qz + q * (d / 2 + 0.2 - v), 0.07, 4, 0.07);
      for (const y of [1.7, 2.3, 2.9, 3.5]) { k.box(vcMat(0.4, 0.5), BLACK, qx + p * (w / 2 - 0.11), y, qz + q * (d / 2 - 0.11), 0.7, 0.04, 0.7); for (let i = 0; i < 9; i++) { const a = i * 0.7 + y; k.box(vcMat(0.8), [0x3f7a3a, 0x2f6a34, 0x5a9248][i % 3], qx + p * (w / 2 - 0.05) + Math.cos(a) * 0.32, y + 0.06 + ((i * 5) % 3) * 0.05, qz + q * (d / 2 - 0.05) + Math.sin(a) * 0.32, 0.42, 0.025, 0.11, -a, 0, -0.45); } }
    }
    k.box(vcMat(0.4), 0x17171a, qx, 4.32, qz, w + 0.9, 0.9, d + 0.9); k.box(glowMat(), COVE, qx, 3.86, qz, w - 0.4, 0.03, d - 0.4);
    for (const s of [0, Math.PI]) { const c = Math.cos(s); sheet.quad(k, quick, qx, 4.32, qz + c * (d / 2 + 0.46), 3.9, 0.78, s); tv(k, sheet, px[s ? 0 : 1], qx - c * 0.72, 2.6, qz + c * 0.2, 1.3, s); tv(k, sheet, px[2], qx + c * 0.72, 2.6, qz + c * 0.2, 1.3, s); }
    k.box(vcMat(0.35, 0.7), 0xb8b8bc, qx - 1.1, 1.36, qz, 0.8, 0.5, 0.5); for (let i = 0; i < 7; i++) k.cyl(vcMat(0.6), 0xf4efe6, qx - 0.3 + i * 0.13, 1.19, qz + 0.98, 0.045, 0.035, 0.13, 7);
    ppl.standing.push({ x: qx + 0.7, z: qz - 0.3, rot: Math.PI, shirt: 0x232326, vest: 0x3f7a3a });
  });
  for (const s of [-1, 1]) b.shopSpots.push({ kind: 'bar', catalog: 'coast-coffee', position: new THREE.Vector3(qx - 1.5, 0, qz + s * (d / 2 + 1)), end: new THREE.Vector3(qx + 1.5, 0, qz + s * (d / 2 + 1)), radius: 1.5, label: 'Quick Bites (Suncoast)', hint: 'an iced latte, a muffin, a bagel with salmon' });
  // ---- Du-par's: a wall of wine red with windows of black steel, a floor of dark wood, a ceiling with a rose, globes of milk glass
  const part = (za: number, zc: number): void => f.solid(DINER.x - 0.12, DINER.x + 0.12, za, zc, 3.4, (k) => {
    const [m, l] = [(za + zc) / 2, zc - za];
    k.box(vcMat(0.6), WINE, DINER.x, 0.55, m, 0.22, 1.1, l); k.box(vcMat(0.6), 0x3a1014, DINER.x, 1.13, m, 0.3, 0.08, l); k.box(vcMat(0.6), WINE, DINER.x, 3.5, m, 0.26, 0.5, l);
    const n = Math.max(1, Math.round(l / 0.6)); for (let i = 0; i <= n; i++) k.box(vcMat(0.4, 0.5), BLACK, DINER.x, 2.2, za + (i * l) / n, 0.06, 2.1, 0.05); for (const y of [1.7, 2.3, 2.9]) k.box(vcMat(0.4, 0.5), BLACK, DINER.x, y, m, 0.06, 0.05, l);
  });
  part(DINER.z1, z1 - 0.4);
  b.collider(DINER.x - 0.15, DINER.x + 0.15, z0, DINER.z0, 0, 3.8, true);
  f.draw((k, _p, sheet) => {
    k.box(vcMat(0.6), WINE, DINER.x, 1.9, (z0 + DINER.z0) / 2, 0.3, 3.8, DINER.z0 - z0);
    k.box(vcMat(0.6), WINE, DINER.x, 3.5, (DINER.z0 + DINER.z1) / 2, 0.3, 0.9, DINER.z1 - DINER.z0 + 0.2);
    for (const s of [1, -1]) sheet.quad(k, parse, DINER.x + s * 0.17, 3.5, (DINER.z0 + DINER.z1) / 2, 3.4, 0.68, (s * Math.PI) / 2);
    floorRect(k, bones('dark'), x0 + 0.4, DINER.x, z0 + 0.4, z1 - 0.4, 0.034, 3.2);
    const [mx, mz] = [(x0 + DINER.x) / 2, (z0 + z1) / 2];
    ceiling(k, x0 + 0.3, DINER.x + 0.15, z0 + 0.1, z1 - 0.3, 4.3, [], 1.2, 0xfff6ea);
    k.box(vcMat(0.6), WINE, DINER.x, 5.2, mz, 0.3, 1.9, z1 - z0 - 0.4);
    for (const [r, y, c] of [[1.9, 4.26, 0xbfae8e], [1.5, 4.22, 0xa8977a], [0.9, 4.18, 0xcbbb9c]] as const) for (const t of [0, Math.PI / 4]) k.box(glowMat(), c, mx, y - t * 0.01, mz, r * 2, 0.05, r * 2, t);
    for (const [x, z] of [[mx - 3.6, mz - 5], [mx + 3.4, mz - 5], [mx, mz], [mx - 3.4, mz + 5.4], [mx + 3.4, mz + 5.4]] as const) globes(k, x, z, 3.3, 4.28);
    // its walls: wine to the height of a chair, cream over it, small pictures close together, round mirrors
    for (const [x, z, l, r, at] of [[x0 + 0.44, -5999.4, 7, Math.PI / 2, [-1.6, 0, 1.6]], [mx, z1 - 0.44, DINER.x - x0 - 0.6, Math.PI, [-5, -3.4, -0.8, 0.8, 3.4, 5]]] as const) k.at(x, 0, z, r, () => { k.box(vcMat(0.6), WINE, 0, 0.7, 0.03, l, 1.4, 0.08); k.box(vcMat(0.6), 0x3a1014, 0, 1.44, 0.06, l, 0.08, 0.12); k.box(vcMat(0.8), 0xf2e8d6, 0, 2.86, 0.02, l, 2.8, 0.05); for (const [i, u] of at.entries()) for (const y of [2.2, 3.1]) { k.box(vcMat(0.4), BLACK, u, y, 0.06, 1.16, 0.8, 0.05); sheet.quad(k, art[(i + (y > 3 ? 1 : 0)) % 3], u, y, 0.09, 1.02, 0.68); } });
    // ---- over the counters' side: beams of black steel, drums of light over the tables, grey stone with screens
    for (let x = DINER.x + 3; x < x1; x += 4.4) k.box(vcMat(0.4, 0.4), 0x2a2a2c, x, h - 0.3, (z0 + z1) / 2, 0.2, 0.34, z1 - z0 - 0.8);
    for (let z = z0 + 2.4; z < z1; z += 3.6) k.box(vcMat(0.6), OAK, (DINER.x + x1) / 2, h - 0.14, z, x1 - DINER.x - 0.6, 0.16, 0.24);
    for (const [x, z] of [[-10599.6, -5999.6], [-10594.6, -5999], [-10589.4, -5999.6], [-10597.4, -5993.4], [-10591.4, -5993.8], [-10599, -5987.6], [-10610.2, -5989]] as const) { k.cyl(vcMat(0.4, 0.5), BLACK, x, (3.7 + h) / 2, z, 0.015, 0.015, h - 3.7, 5); k.cyl(vcMat(0.6), 0x2a2a2c, x, 3.5, z, 0.42, 0.42, 0.42, 20); k.cyl(glowMat(), 0xffe6bc, x, 3.28, z, 0.38, 0.38, 0.03, 20); }
    k.at(x1 - 0.44, 0, -6000.6, -Math.PI / 2, () => { tv(k, sheet, px[0], -1.1, 3.2, 0.06, 2.1, 0); tv(k, sheet, px[1], 1.2, 3.2, 0.06, 2.1, 0); });
    for (const s of [-1, 1]) k.box(vcMat(0.5), 0x4a3a30, TO_FOOD.x + s * (TO_FOOD.half + 0.2), 2.2, z0 + 0.2, 0.4, 4.4, 0.5);
    for (const [a, c] of [[x0 + 0.1, TO_FOOD.x - TO_FOOD.half], [TO_FOOD.x + TO_FOOD.half, x1 - 0.1]] as const) k.box(vcMat(0.75), 0x9c948a, (a + c) / 2, h / 2, z0 + 0.15, c - a, h, 0.3);
    k.box(vcMat(0.75), 0x9c948a, TO_FOOD.x, (4.4 + h) / 2, z0 + 0.15, TO_FOOD.half * 2, h - 4.4, 0.3);
    k.at(-10591.6, 0, z0 + 0.32, 0, () => { k.box(vcMat(0.8), 0x5a4030, 0, 1.9, 0.02, 14, 3.8, 0.04); for (let i = 0; i < 4; i++) { k.box(vcMat(0.4), BLACK, -5.2 + i * 3.4, 2.7, 0.06, 2.5, 1.74, 0.06); sheet.quad(k, art[i % 3], -5.2 + i * 3.4, 2.7, 0.1, 2.3, 1.54); } });
    floorRect(k, plates(), TO_FOOD.x - 6, TO_FOOD.x + 6, z0 - 0.7, z0 + 1.6, 0.034, 3.2);
  });
  for (const [a, c] of [[x0, TO_FOOD.x - TO_FOOD.half], [TO_FOOD.x + TO_FOOD.half, x1]] as const) b.collider(a, c, z0, z0 + 0.35, 0, h, true);
  // the case with the pies by the way in, bent glass, three shelves
  f.solid(-10614.9, -10613.4, -5996, -5992.4, 1.4, (k) => k.at(-10614.1, 0, -5994.2, -Math.PI / 2, () => {
    k.box(vcMat(0.4), BLACK, 0, 0.3, 0, 3.5, 0.6, 1.3); k.box(vcMat(0.25), 0x2a2624, 0, 1.38, -0.16, 3.6, 0.06, 1);
    for (const [r, y] of [0.64, 0.96].entries()) { k.box(vcMat(0.5), 0xd8d4cc, 0, y, 0.05, 3.4, 0.03, 1); k.box(glowMat(), 0xffe6bc, 0, y + 0.29, 0.44 - r * 0.1, 3.3, 0.02, 0.03); for (let i = 0; i < 8; i++) for (const v of [-0.1, 0.3]) { const u = -1.5 + i * 0.43; k.cyl(vcMat(0.7), 0xc98a48, u, y + 0.05, v, 0.17, 0.13, 0.07, 14); k.cyl(vcMat(0.7), [0x5a2040, 0xf0e2b0, 0xc8402c, 0xe8b868, 0xf8f0dc][(i * 3 + r + (v > 0 ? 1 : 0)) % 5], u, y + 0.1, v, 0.14, 0.16, 0.05, 14); } }
    k.box(glassMat(), 0xffffff, 0, 1, 0.62, 3.4, 0.8, 0.02, 0, -0.16);
  }));
  b.shopSpots.push({ kind: 'store', catalog: 'coast-pie', position: new THREE.Vector3(-10616, 0, -5995.4), end: new THREE.Vector3(-10616, 0, -5993), radius: 1.5, label: 'Du-par’s Bakery (Suncoast)', hint: 'boysenberry pie, buttermilk pancakes, chicken pot pie' });
  // ---- where one eats
  for (const [i, x] of [-10624, -10619.6, -10615.4].entries()) booth(f, x, z1 - 1.7, 0, 0x8a1c22, 0xf2ece2, i === 1, 0x2a1810);
  for (const [i, [x, z]] of ([[-10622.4, -6000.4], [-10618.4, -6000.6], [-10620.6, -5996.4], [-10618.6, -5991.4], [-10619.4, -5987]] as const).entries()) patioTable(f, x, z, 0xf2ece2, 0xe9e0d0, 0x241a16, (i * 2 + 1) % 3);
  for (const [i, [x, z]] of ([[-10599.6, -5999.6], [-10594.6, -5999], [-10597.4, -5993.4], [-10591.4, -5993.8], [-10599, -5987.6], [-10610.2, -5989]] as const).entries()) patioTable(f, x, z, i % 2 ? 0xe9e0d0 : 0xc8a47c, 0xe9dcc8, 0x3a2e26, i % 3);
  booth(f, -10588.4, -6000.8, 0, 0xb0404a, 0xf2ece2, true, OAK);
  for (const [x, z] of [[DINER.x + 0.9, -6002], [-10599, -6002.2], [x1 - 1, z1 - 3.4], [x0 + 1, z0 + 1]] as const) f.solid(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0.75, (k) => broadleaf(k, x, z, 2.2));
  idlers(f, [[-10605.6, -5984.2, 0, 0x2a5a8a], [-10594.8, -5984.2, 0, 0xe8a02a], [-10586.6, -5992, Math.PI / 2, 0xd86aa8]]);
  f.finish('suncoast-food', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: TO_FOOD.x, width: TO_FOOD.half * 2 }]));
}
