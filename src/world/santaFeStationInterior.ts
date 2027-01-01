import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { buildCasinoFloor } from './casinos';
import { glowMat, ropeLine, vcMat, type Kit } from './interiorKit';
import { booth, idlers, patioTable, roomShell, screens, tv } from './loungeKit';
import { Fitout, type BarLook } from './newFloorKit';
import { EMBER, IRON, TIMBER, WARM, arch, band, barrel, beads, bigRing, bowl, candles, clay, egg, grille, ironArch, lane, lantern, ledge, lid, maple, pier, pin, pine, pressed, rings, rod, saguaro, stucco, terrazzo } from './santaFeStationArt';
import { uvScale } from './themedKit';
import { deskRow, store, vestibule, wayBoard, windows } from './valleyRooms';
import { sportsbookCatalog } from './walkinFixtures';
import { floorRect, gateOf } from './walkinKit';
import { CASINO, DOOR, FOOD, LANES, LOBBY, LOUNGE, PIT, TO_CASINO, TO_FOOD, TO_LANES } from '../realMap/santaFeStationFacts.ts';
import './santaFeStationCatalogs';

/*
 * Santa Fe Station, after photographs of its rooms: a hall the colour of embers under beams and a ring of candles, the front desk before a stepped wall of adobe; behind it a long walk
 * under a round vault with arches of curled iron, the tables under bowls of alabaster, the 4949 Lounge on its terrazzo below a great dark ring, the seats for the races under rings of
 * light, the Oyster Bar in navy; the food hall with the Charcoal Room behind its columns of ledgestone; and sixteen lanes with their pins.
 */
const NAME = 'Santa Fe Station';
const CREAM = 0xf0dcb8;
const WINE = 0x5a1a24;
const NAVY = 0x15203c;
const ORANGE = 0xd8601e;
const COVE = 0xffc078;
const WALL = 0xe0a468;
const LOUNGE_LOOK: BarLook = { top: 0x2a1a14, front: 0xe8862c, trim: 0xc8a070, stool: 0x2a2220, glow: 0xffb04a, bartender: [0xf4efe4, 0x1b1b20] };
const SERIF = "Georgia, 'Times New Roman', serif";
const SLAB = "'Rockwell Extra Bold', Rockwell, Georgia, serif";
type G = CanvasRenderingContext2D;

/** The house's own picture: half a sun with its feathers over two mesas, the name below. */
const sun = (f: Fitout) => f.sheet.add(300, 170, (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#4a1224'); s.addColorStop(1, '#1e0a12'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  const [x, y] = [w / 2, h * 0.6];
  for (let i = 0; i < 13; i++) { const a = Math.PI * (1.04 + (i / 12) * 0.92); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = i % 2 ? '#e8412c' : '#ffb23e'; g.beginPath(); g.moveTo(44, -5); g.quadraticCurveTo(70, -13, 90, 0); g.quadraticCurveTo(70, 13, 44, 5); g.fill(); g.restore(); }
  g.fillStyle = '#ffd25e'; g.beginPath(); g.arc(x, y, 40, Math.PI, 0); g.fill();
  g.fillStyle = '#a8401e'; g.beginPath(); g.moveTo(x - 60, y); g.lineTo(x - 42, y - 17); g.lineTo(x - 20, y - 17); g.lineTo(x - 4, y - 4); g.lineTo(x + 14, y - 23); g.lineTo(x + 34, y - 23); g.lineTo(x + 60, y); g.fill();
  g.fillStyle = '#fff0cc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 30px ${SERIF}`; g.fillText('SANTA FE STATION', x, h * 0.76, w * 0.9); g.font = `14px ${SERIF}`; g.fillText('HOTEL  •  CASINO', x, h * 0.91);
});
/** Pictures for the walls, painted here: a pueblo by moonlight, a train that never came, a cactus with company. */
const pictures = (f: Fitout) => [0, 1, 2].map((i) => f.sheet.add(180, 120, (g: G, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  for (const [j, c] of [['#1f2a56', '#7a4a7a', '#e88a5a'], ['#f2c46e', '#f0a860', '#d8704a'], ['#7ec0cc', '#f0dca8', '#f2b46e']][i].entries()) s.addColorStop(j / 2, c);
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  if (i === 0) { g.fillStyle = '#f8ecc8'; g.beginPath(); g.arc(140, 26, 11, 0, 7); g.fill(); for (const [x, y, bw, c] of [[20, 66, 130, '#8a4630'], [38, 48, 84, '#a25638'], [58, 32, 44, '#b86a44']] as const) { g.fillStyle = c; g.fillRect(x, y, bw, h); g.fillStyle = '#ffce72'; for (let j = 0; j < bw / 24 - 1; j++) g.fillRect(x + 12 + j * 24, y + 10, 7, 9); } g.fillStyle = '#4a2418'; g.fillRect(0, 104, w, 16); }
  else if (i === 1) { g.fillStyle = '#a8482e'; g.beginPath(); g.moveTo(0, 74); g.lineTo(34, 46); g.lineTo(74, 46); g.lineTo(96, 70); g.lineTo(130, 52); g.lineTo(w, 52); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#2a1a16'; g.fillRect(0, 98, w, 3); for (let j = 0; j < 14; j++) g.fillRect(j * 13, 101, 7, 4); g.fillRect(118, 62, 3, 36); g.fillRect(96, 58, 46, 10); g.fillStyle = '#fff0cc'; g.font = 'bold 8px Arial'; g.textAlign = 'center'; g.fillText('NO TRAINS', 119, 66); g.fillStyle = '#e08a3a'; g.beginPath(); g.ellipse(54, 92, 12, 7, 0, 0, 7); g.fill(); g.beginPath(); g.arc(64, 84, 5.4, 0, 7); g.fill(); g.fillRect(41, 78, 2.6, 12); }
  else { g.fillStyle = '#d8965a'; g.fillRect(0, 88, w, 32); g.strokeStyle = '#3f7044'; g.lineCap = 'round'; g.lineWidth = 15; g.beginPath(); g.moveTo(98, 104); g.lineTo(98, 30); g.stroke(); g.lineWidth = 10; g.beginPath(); g.moveTo(98, 70); g.lineTo(74, 70); g.lineTo(74, 48); g.moveTo(98, 62); g.lineTo(124, 62); g.lineTo(124, 40); g.stroke(); g.fillStyle = '#1e1614'; g.beginPath(); g.ellipse(98, 19, 11, 7, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(89, 16); g.lineTo(91, 7); g.lineTo(96, 13); g.moveTo(107, 16); g.lineTo(105, 7); g.lineTo(100, 13); g.fill(); g.fillStyle = '#ffd24a'; g.fillRect(93, 17, 3, 2.4); g.fillRect(100, 17, 3, 2.4); }
}));
const framed = (k: Kit, sheet: Fitout['sheet'], px: ReturnType<Fitout['sheet']['add']>, u: number, y: number, v: number, w: number): void => { const h = w / 1.5; k.box(vcMat(0.4), TIMBER, u, y, v + 0.03, w + 0.3, h + 0.3, 0.1); k.box(vcMat(0.35, 0.6), 0xb08a4a, u, y, v + 0.06, w + 0.12, h + 0.12, 0.08); sheet.quad(k, px, u, y, v + 0.11, w, h); };
/** A wall rubbed in the colour of embers, from the floor to `h`. */
const rubbed = (k: Kit, u: number, v: number, w: number, y0: number, y1: number, c = WALL): void => { const g = new THREE.PlaneGeometry(w, y1 - y0); uvScale(g, w / 4, (y1 - y0) / 4); k.add(g, stucco(), c, u, (y0 + y1) / 2, v); };
const beam = (k: Kit, x: number, y: number, z: number, w: number, h: number, d: number): void => { k.box(vcMat(0.6), TIMBER, x, y, z, w, h, d); k.box(vcMat(0.6), 0x6e4628, x, y - h / 2 - 0.02, z, w > d ? w : w * 0.7, 0.05, w > d ? d * 0.7 : d); };

// ---------------------------------------------------------------- the hall with the front desk

export function buildSantaFeLobby(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = LOBBY;
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  roomShell(b, { name: `${NAME} Casino Lobby`, ...LOBBY, open: ['south'], openings: [{ side: 'north', at: DOOR.x, width: DOOR.half * 2, h: DOOR.h }], floor: clay(), tile: 4.2, wall: WALL, trim: TIMBER, ceiling: 0x8a5a34, cans: 0, lamp: 0xffcf98, power: 20 });
  const f = new Fitout(b, NAME, [1024, 512]);
  const name = sun(f);
  const art = pictures(f);
  const reg = f.sheet.text(420, 40, 'HOTEL REGISTRATION', '#f0cf94', '#3a2214', SLAB);
  const to = f.sheet.text(460, 56, 'CASINO  •  FOOD  •  LANES', '#ffe6b8', '#3a2214', SLAB);
  const [dx, dz] = [x0 + 2.1, -15043.6];
  f.desk(dx, dz, Math.PI / 2, 10.6, { body: 0x1e1815, top: 0x3a2214, line: 0xffb868, back: 0xd99a5c, shirt: 0xf4f0e4, vest: WINE }, { text: 'FRONT DESK', sub: 'KEYS, MAPS, NO TRAINS', fg: '#f0cf94', bg: '#3a2214', family: SLAB });
  store(f, x1 - 0.46, -15040.4, -Math.PI / 2, 7.6, 3.3, { wood: 0x6a3e22, back: 0xd8b080, top: 0x3a2214, trim: 0xb08a4a, glow: COVE, shirt: 0xf4f0e4, vest: 0x1f8f92, goods: [0xc8322c, 0x1f8f92, 0xe8d4a8, 0xe8a03a, 0x7c1f38] }, { text: 'THE DEPOT GIFT SHOP', sub: 'FEATHERS, MAGNETS, TICKETS TO NOWHERE', fg: '#ffe6b8', bg: '#7c1f38', family: SLAB }, { catalog: 'santafe-shop', label: 'The Depot Gift Shop (Santa Fe Station)', hint: 'a red feather, the sun on a magnet, a ticket for no train' });
  f.draw((k, _p, sheet) => {
    vestibule(b, k, DOOR, z0, { wall: EMBER, frame: 0x2a1c14, mat: WINE }, true);
    // ---- behind the desk: adobe in steps, niches with pots, the beam with its words on two corbels
    k.at(x0 + 0.42, 0, dz, Math.PI / 2, () => {
      rubbed(k, 0, 0.03, 15.4, 0, 7.2, 0xe6a868);
      for (const [w, y0, y1, v] of [[11.4, 3.4, 4.3, 0.34], [7.4, 4.3, 5.1, 0.28], [3.8, 5.1, 5.8, 0.22]] as const) k.box(stucco(), 0xf0bc80, 0, (y0 + y1) / 2, v / 2, w, y1 - y0, v);
      for (const u of [-5, 5]) { k.box(vcMat(0.8), 0x8a4a26, u, 3.86, 0.32, 1, 0.64, 0.1); k.cyl(vcMat(0.6), [0x1f8f92, 0xb04a2a][u > 0 ? 1 : 0], u, 3.76, 0.42, 0.13, 0.08, 0.3, 10); k.cyl(vcMat(0.6), 0x3a2214, u, 3.93, 0.42, 0.06, 0.12, 0.08, 10); k.box(glowMat(), COVE, u, 4.16, 0.38, 0.8, 0.03, 0.06); }
      k.at(0, 0, 0, 0, () => { framed(k, sheet, name, 0, 4.62, 0.3, 1.5); });
      k.box(vcMat(0.6), TIMBER, 0, 3.46, 0.66, 7.8, 0.62, 0.34); sheet.quad(k, reg, 0, 3.46, 0.84, 6.4, 0.52);
      for (const s of [-1, 1]) { k.box(vcMat(0.6), TIMBER, s * 3.6, 3.06, 0.56, 0.34, 0.24, 0.5); for (const e of [0, 1, 2]) k.box(vcMat(0.45), e % 2 ? 0xc89a5a : 0x1e1815, s * (4.1 + e * 0.3), 3.46, 0.7, 0.16, 0.16, 0.3, 0, 0, Math.PI / 4); k.cyl(glowMat(), 0xffdca0, s * 4.3, 1.66, 1.64, 0.15, 0.2, 0.34, 12); k.cyl(vcMat(0.5), 0x8a4a26, s * 4.3, 1.34, 1.64, 0.11, 0.07, 0.3, 10); }
      // diamonds on the black front of the desk
      for (let i = 0; i < 8; i++) k.box(vcMat(0.4), i % 2 ? 0x8a4a26 : 0xc89a5a, -4.55 + i * 1.3, 0.62, 2.09, 0.38, 0.38, 0.03, 0, 0, Math.PI / 4);
      for (const s of [-1, 1]) arch(k, s * 9.6, 0.02, 2.9, 2.5, 1.2, () => framed(k, sheet, art[s > 0 ? 1 : 0], s * 9.6, 1.5, 0.04, 1.9));
    });
    for (const x of [x0 + 5, x0 + 6.6]) ropeLine(k, x, dz - 3.6, x, dz + 3, 0xb08a4a, WINE);
    // ---- the ceiling: a moulded edge of stucco, beams both ways, pine between them
    const y = h - 0.9;
    lid(k, pine(), 0xffffff, x0 + 0.3, x1 - 0.3, z0 + 0.3, z1 - 0.1, h - 0.06, 3.6);
    for (const s of [-1, 1]) { k.box(stucco(), EMBER, cx + s * ((x1 - x0) / 2 - 1.1), y + 0.1, cz, 1.6, 1.6, z1 - z0 - 0.4); k.box(vcMat(0.6), TIMBER, cx + s * ((x1 - x0) / 2 - 1.94), y - 0.5, cz, 0.16, 0.24, z1 - z0 - 3.6); k.box(stucco(), EMBER, cx, y + 0.1, cz + s * ((z1 - z0) / 2 - 1.1), x1 - x0 - 3.4, 1.6, 1.6); k.box(vcMat(0.6), TIMBER, cx, y - 0.5, cz + s * ((z1 - z0) / 2 - 1.94), x1 - x0 - 3.8, 0.24, 0.16); k.box(glowMat(), COVE, cx + s * ((x1 - x0) / 2 - 1.96), h - 0.3, cz, 0.08, 0.08, z1 - z0 - 4); k.box(glowMat(), COVE, cx, h - 0.3, cz + s * ((z1 - z0) / 2 - 1.96), x1 - x0 - 4, 0.08, 0.08); }
    for (let i = 0; i < 4; i++) beam(k, cx, h - 0.34, z0 + 5.2 + i * 5.4, x1 - x0 - 3.8, 0.52, 0.5);
    for (let i = 0; i < 7; i++) beam(k, x0 + 4.2 + i * 2.6, h - 0.22, cz, 0.22, 0.3, z1 - z0 - 3.8);
    for (const u of [-6.6, 0, 6.6]) for (const v of [-7.6, 7.6]) k.can(cx + u + 1.1, h - 0.09, cz + v + 0.3, 0.13, 0xffe4b4);
    candles(k, cx, 4.5, cz, 1.5, h - 0.5);
    // ---- its other walls: arches with their grilles, piers with caps, lanterns on arms
    k.at(0, 0, z0 + 0.4, 0, () => {
      for (const u of [-6441.4, -6437.2]) arch(k, u, 0.02, 2.9, 2.5, 1.2, () => (u < -6440 ? framed(k, sheet, art[2], u, 1.5, 0.04, 1.9) : undefined));
      band(k, DOOR.x, DOOR.h + 0.1, 0.02, DOOR.half * 2, 1.5, 0.34, 0.2, 0xe9bd84, stucco()); grille(k, DOOR.x, DOOR.h + 0.12, 0.05, DOOR.half * 2, 1.5);
      for (const u of [-6443.6, -6439.3, -6434.8, -6426]) { pier(k, u, 0, 0.7, 0.5, 6, EMBER); lantern(k, u, 4.1, 0.56, 0.5); }
      k.box(vcMat(0.6), TIMBER, -6424, 1.5, 0.06, 1.9, 2.6, 0.08); sheet.quad(k, name, -6424, 2, 0.12, 1.6, 0.91);
    });
    k.at(x1 - 0.42, 0, cz, -Math.PI / 2, () => {
      arch(k, -9.2, 0.02, 2.9, 2.5, 1.2, () => framed(k, sheet, art[0], -9.2, 1.5, 0.04, 1.9));
      arch(k, 9.6, 0.02, 2.9, 2.5, 1.2, () => framed(k, sheet, art[1], 9.6, 1.5, 0.04, 1.9));
      for (const u of [-11.6, -6.6, 2.4, 7.2]) if (Math.abs(u - 3.5) > 1.2) { pier(k, u, 0, 0.7, 0.5, 6, EMBER); lantern(k, u, 4.1, 0.56, 0.5); }
    });
    // ---- the way on: a broad low arch between two piers of stone
    const [lo, hi] = [TO_CASINO.x - TO_CASINO.half, TO_CASINO.x + TO_CASINO.half];
    k.at(0, 0, z1 - 0.3, Math.PI, () => {
      for (const [a, c] of [[x0 + 0.1, lo], [hi, x1 - 0.1]] as const) { k.box(stucco(), WALL, -(a + c) / 2, h / 2, 0, c - a, h, 0.5); k.box(vcMat(0.5), TIMBER, -(a + c) / 2, 0.25, 0.28, c - a, 0.5, 0.06); }
      k.box(stucco(), WALL, -TO_CASINO.x, (4.4 + h) / 2, 0, hi - lo, h - 4.4, 0.5);
      for (const s of [-1, 1]) { pier(k, -TO_CASINO.x + s * (TO_CASINO.half + 0.5), 0.24, 0.9, 0.5, 4.5, EMBER, true); lantern(k, -TO_CASINO.x + s * (TO_CASINO.half + 0.5), 3.1, 0.78, 0.45); }
      k.box(vcMat(0.6), TIMBER, -TO_CASINO.x, 4.5, 0.3, hi - lo + 0.5, 0.34, 0.5); k.box(vcMat(0.6), TIMBER, -TO_CASINO.x, 5.3, 0.32, 8, 1.06, 0.14); sheet.quad(k, to, -TO_CASINO.x, 5.3, 0.41, 7.5, 0.92);
    });
  });
  for (const [a, c] of [[x0, TO_CASINO.x - TO_CASINO.half], [TO_CASINO.x + TO_CASINO.half, x1]] as const) b.collider(a, c, z1 - 0.6, z1, 0, h, true);
  b.collider(x0, x1, z0, z1, 6.6, h);
  // ---- the rug, where one waits for somebody
  f.draw((k) => { floorRect(k, rings(), cx - 4.6, cx + 5.8, -15052.6, -15034.4, 0.034, 5.2); for (const s of [-1, 1]) k.box(vcMat(0.8), WINE, cx + 0.6 + s * 5.25, 0.036, -15043.5, 0.14, 0.01, 18.2); });
  f.sofa(x1 - 2.4, -15049.8, -Math.PI / 2, 3.2, WINE, 0x2a1c14, [0.7]); f.lowTable(x1 - 4.3, -15049.8, 0x3a2214, IRON);
  f.chair(x1 - 6, -15050.9, Math.PI / 2, 0xb8683a, 0x2a1c14, true); f.chair(x1 - 6, -15048.7, Math.PI / 2, 0xb8683a, 0x2a1c14);
  f.sofa(x0 + 2, -15033.8, Math.PI / 2, 3, 0xb8683a, 0x2a1c14); f.lowTable(x0 + 3.9, -15033.8, 0x3a2214, IRON); f.chair(x0 + 5.6, -15033.8, -Math.PI / 2, WINE, 0x2a1c14);
  for (const [x, z, t] of [[x0 + 1.5, dz - 6.5, 2.2], [x0 + 1.5, dz + 6.3, 1.9], [x1 - 1.3, -15055.7, 2.3], [x1 - 1.3, -15046, 1.9], [x1 - 1.5, -15033.4, 2.3]] as const) f.solid(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 0.8, (k) => saguaro(k, x, z, t));
  idlers(f, [[x0 + 4, -15042.8, -Math.PI / 2, 0xe8d8b8], [x0 + 4, -15044, -Math.PI / 2 + 0.2, 0x3a6a8a], [-6437.6, -15036.6, 2.4, 0xa83a2a]]);
  f.finish('santafe-lobby', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: DOOR.x, width: DOOR.half * 2 }, { side: 'south', at: TO_CASINO.x, width: TO_CASINO.half * 2 }]));
}

// ---------------------------------------------------------------- the floor

/** Two rows under the bowls of alabaster, the dealers between them. */
const TABLES = [
  { game: 'blackjack', u: -13, v: -4.4, rot: Math.PI }, { game: 'roulette', u: -4.4, v: -4.4, rot: Math.PI }, { game: 'blackjack', u: 4.4, v: -4.4, rot: Math.PI }, { game: 'craps', u: 12.8, v: -4.4, rot: Math.PI },
  { game: 'craps', u: -12.8, v: 4.4, rot: 0 }, { game: 'blackjack', u: -4.4, v: 4.4, rot: 0 }, { game: 'roulette', u: 4.4, v: 4.4, rot: 0 }, { game: 'blackjack', u: 13, v: 4.4, rot: 0 },
] as const;
const PAD = { a: 17, c: 8.4 } as const;
const WALK = { x0: -6466.4, x1: -6403, z: -15022.6, half: 3.7 } as const;
const BOOK = { x0: -6483.2, x1: -6468, z0: -15029.3, z1: -15009.6 } as const;
const ROUND = 9.4;

export function buildSantaFeCasino(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = CASINO;
  const cy = 5.7;
  const f = new Fitout(b, NAME, [1024, 1024]);
  const px = screens(f, 5);
  const name = sun(f);
  const art = pictures(f);
  const cage = f.sheet.text(512, 48, 'CHIPS IN  •  CASH OUT', '#ffe6b8', '#5a1a24', SLAB);
  const bar = f.sheet.text(300, 56, '4949 LOUNGE', '#ffd9a0', '#2a1a14', "'Arial Narrow', Arial, sans-serif");
  const lanes = f.sheet.add(380, 90, (g, w, hh) => { g.fillStyle = '#160e24'; g.fillRect(0, 0, w, hh); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff4ad0'; g.shadowBlur = 12; g.fillStyle = '#ffb8f0'; g.font = `bold 42px ${SERIF}`; g.fillText('SANTA FE LANES', w / 2, hh * 0.42, w * 0.84); g.shadowColor = '#3ae0f0'; g.fillStyle = '#b8f8ff'; g.font = 'bold 18px Arial'; g.fillText('SIXTEEN LANES  •  ONE CAT MINIMUM', w / 2, hh * 0.79, w * 0.8); });
  const oyster = f.sheet.add(640, 100, (g, w, hh) => { g.fillStyle = '#131c36'; g.fillRect(0, 0, w, hh); g.strokeStyle = '#e8e4d4'; g.lineWidth = 2; for (const [x, bw] of [[8, 128], [146, 348], [504, 128]] as const) g.strokeRect(x, 8, bw, hh - 16); g.fillStyle = '#f2eee0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic bold 58px "Brush Script MT", "Segoe Script", cursive'; g.fillText('Oyster', 244, hh * 0.48, 170); g.font = `bold 46px ${SLAB}`; g.fillText('BAR', 410, hh * 0.58, 130); g.font = `bold 17px ${SLAB}`; for (const [t, x, y] of [['PAN', 72, 30], ['ROASTS', 72, 50], ['FRESH', 568, 30], ['ENOUGH', 568, 50]] as const) g.fillText(t, x, y, 108); for (const x of [72, 568]) { g.beginPath(); g.ellipse(x, 74, 22, 8, 0, 0, 7); g.moveTo(x + 20, 74); g.lineTo(x + 32, 66); g.lineTo(x + 32, 82); g.closePath(); g.stroke(); } });
  const odds = [0, 1].map((i) => f.sheet.add(280, 150, (g, w, hh) => { g.fillStyle = '#081024'; g.fillRect(0, 0, w, hh); g.font = 'bold 12px Consolas, monospace'; g.textBaseline = 'middle'; const who = ['RED FEATHER', 'NINTH LIFE', 'NO SUCH TRAIN', 'OLD SOCK', 'GUTTER BALL', 'HALF A SUN', 'TWO TAILS', 'SLOW FRIDAY', 'HAIRBALL', 'WARM HOOD']; for (let r = 0; r < 9; r++) { const n = r * 3 + i * 5; const y = (r + 0.5) * (hh / 9); g.fillStyle = r ? '#ffd24a' : '#8fd8ff'; g.textAlign = 'left'; g.fillText(r ? `${r}  ${who[n % 10]}` : ['RACE 3  •  SIX FURLONGS', 'RACE 8  •  ONE MILE'][i], 10, y); if (r) { g.textAlign = 'right'; g.fillStyle = n % 3 ? '#8df06a' : '#ff8a4a'; g.fillText(`${2 + ((n * 7) % 28)}-1`, w - 12, y); } } }));

  // ---- the round bar: one can order from all four sides of it
  const say = { catalog: 'santafe-4949', label: '4949 Lounge (Santa Fe Station)', hint: 'a Blue Terrazzo, an old fashioned, a warm pretzel' };
  f.bar(LOUNGE.x, LOUNGE.z, 7.4, 0, LOUNGE_LOOK, say.catalog, say.label, say.hint, 41);
  for (const [sx, sz] of [[-1, 0], [1, 0], [0, -1]] as const) b.shopSpots.push({ kind: 'bar', ...say, position: new THREE.Vector3(LOUNGE.x + sx * 5.1, 0, LOUNGE.z + sz * 5.1), radius: 2 });
  windows(f, x0 + 0.46, -15018.6, Math.PI / 2, 8.6, { wood: 0x3a2a24, top: 0xd8d4cc, trim: 0xb8b4ac, glow: 0x6ab0ff, shirt: 0xf4f4f0, vest: NAVY }, { text: 'RACE & SPORTS', sub: 'BET HERE  •  SIGH THERE', fg: '#ffffff', bg: '#15203c', family: SLAB }, { catalog: sportsbookCatalog(NAME), label: `${NAME} Sportsbook`, hint: 'a betting slip, a parlay card, wings' }, 3.8);
  f.food(x1 - 1.1, -14984, -Math.PI / 2, 9.6, 4.2, 0x1b2540, { text: 'OYSTER BAR', fg: '#f2eee0', bg: '#131c36', sub: 'PAN ROASTS  •  FRESH ENOUGH', family: SLAB }, 'santafe-oyster', 'The Oyster Bar (Santa Fe Station)', 'a pan roast, six on the half shell, clam chowder', 0xbfe0ff, [0xe8a07a, 0xe8e4d8], { shirt: 0xf8f8f4, vest: NAVY });

  buildCasinoFloor(b, {
    id: 'santa-fe-station',
    casinoName: NAME,
    minX: x0, maxX: x1, minZ: z0, maxZ: z1,
    height: h,
    entrance: { side: 'north', at: TO_CASINO.x, width: TO_CASINO.half * 2, inner: true },
    extraEntrances: [{ side: 'north', at: TO_FOOD.x, width: TO_FOOD.half * 2, inner: true }, { side: 'west', at: TO_LANES.z, width: TO_LANES.half * 2, inner: true }],
    bare: ['west', 'east', 'north', 'south'],
    indoors: true,
    interior: {
      ceiling: 'drop', plain: true, ceilingY: h - 0.05, trim: 0xb08a4a, cove: COVE, wainscot: TIMBER, upperWall: WALL, seat: 0x8a4a26, slotThemes: [0, 3, 1, 5, 2, 6],
      columns: false, chandeliers: false, bar: false, cashier: false, atm: false, sportsbook: false, highLimit: false, fill: 0.72,
      wallFixtures: [{ kind: 'cage', side: 'south', u: -6443, w: 13 }, { kind: 'atm', side: 'south', u: -6431 }],
      paths: [[WALK.x0 - 2, WALK.x1, WALK.z - WALK.half, WALK.z + WALK.half], [TO_CASINO.x - 5.2, TO_CASINO.x + 5.2, z0 + 0.4, WALK.z], [TO_FOOD.x - 6.2, TO_FOOD.x + 6.2, z0 + 0.4, WALK.z], [x0 + 0.6, PIT.x - PAD.a, TO_LANES.z - 4.2, TO_LANES.z + 4.2], [x0 + 3, -6416, -14980.6, -14977.6], [-6466.4, -6462.4, WALK.z, -14978], [-6427, -6424.6, WALK.z, -14978]],
      keepOut: [[PIT.x - PAD.a - 0.4, PIT.x + PAD.a + 0.4, PIT.z - PAD.c - 0.6, PIT.z + PAD.c + 0.6], [LOUNGE.x - ROUND - 1, x1 - 0.4, LOUNGE.z - ROUND - 1, LOUNGE.z + ROUND + 1], [BOOK.x0, BOOK.x1 + 0.6, BOOK.z0, BOOK.z1], [-6413.4, x1, -14994, z1]],
    },
    carpet: ['#2b1a1c', '#d9c6a2', '#5e1c2c'],
    carpetMap: { map: rings().map!.clone(), metres: 5.6 },
    wall: 0xe0a468,
    ceiling: 0xd2b080,
    light: 0xffd29a,
    lamp: 36,
    slots: { accent: '#ffb04a', topper: 0xe8412c, rows: [
      { x: -6455.6, z: -15013, count: 9, along: 'x', facing: Math.PI },
      { x: -6442.6, z: -15013, count: 9, along: 'x', facing: Math.PI },
      { x: -6479.4, z: -14983.6, count: 10, along: 'x', facing: 0 },
      { x: -6459.6, z: -14983.6, count: 10, along: 'x', facing: 0 },
      { x: -6441.4, z: -14983.6, count: 10, along: 'x', facing: 0 },
    ] },
    slotLabel: `${NAME} Slots`,
    tables: TABLES.map((t) => ({ game: t.game, x: PIT.x + t.u, z: PIT.z + t.v, rot: t.rot, label: `${NAME} ${t.game[0].toUpperCase()}${t.game.slice(1)}` })),
    felt: 0x8c2434,
    guard: { kick: [DOOR.x, DOOR.z - 6] },
    pickups: [{ x: LOUNGE.x + 3.3, y: 1.35, z: LOUNGE.z + 1.6, amount: 5, label: '4949 Lounge Pack' }],
    tourists: [
      { pts: [[-6434, z0 + 2], [-6434, -15022], [-6460, -15022], [-6460, z0 + 2], [-6460, -15022], [-6434, -15022]], prop: 'camera' },
      { pts: [[-6464.4, -15021], [-6464.4, -15003], [-6480, -15003], [-6464.4, -15003], [-6464.4, -14979], [-6430, -14979], [-6464.4, -14979]], prop: 'yard-drink' },
    ],
  });

  // ---- overhead: pressed plates, the long vault with its iron arches, beams over the tables, the dark sky of the race book, the white round over the bar
  b.collider(x0, x1, z0, z1, cy, h);
  f.draw((k, _p, sheet) => {
    const [vx, va] = [(WALK.x0 + WALK.x1) / 2, (WALK.x1 - WALK.x0) / 2];
    const [sx, sz, sa, sc] = [(BOOK.x0 + BOOK.x1) / 2, (BOOK.z0 + BOOK.z1) / 2, (BOOK.x1 - BOOK.x0) / 2 - 0.3, (BOOK.z1 - BOOK.z0) / 2 - 0.3];
    lid(k, pressed(), 0xffffff, x0 + 0.3, x1 - 0.3, z0 + 0.3, z1 - 0.3, cy, 4.8, [[vx, WALK.z, va, 4.1], [PIT.x, PIT.z, PAD.a, PAD.c], [sx, sz, sa, sc], [LOUNGE.x, LOUNGE.z, ROUND]]);
    // the walk
    barrel(k, stucco(), 0xeeb67a, WALK.x0, WALK.x1, WALK.z, 4.1, cy, h - 0.1 - cy, 4);
    for (const s of [-1, 1]) { k.box(stucco(), 0xe3a96c, vx, cy - 0.16, WALK.z + s * 4.3, va * 2 + 0.8, 0.5, 0.5); k.box(vcMat(0.6), TIMBER, vx, cy - 0.42, WALK.z + s * 4.3, va * 2 + 0.8, 0.12, 0.6); k.box(glowMat(), COVE, vx, cy + 0.14, WALK.z + s * 4, va * 2 - 0.4, 0.06, 0.1); k.box(stucco(), 0xe3a96c, vx + s * (va + 0.2), cy - 0.16, WALK.z, 0.5, 0.5, 8.6); }
    for (let i = 0; i < 9; i++) { const x = WALK.x0 + 3.9 + i * 6.95; ironArch(k, x, WALK.z, 4, cy - 0.3, h - cy - 0.1); if (i % 3 === 1) bowl(k, x + 3.47, 6.5, WALK.z, 0.72, h - 0.2); else k.can(x + 3.47, h - 0.14, WALK.z, 0.15, 0xffe4b4); }
    // the tables
    lid(k, pine(), 0xffffff, PIT.x - PAD.a, PIT.x + PAD.a, PIT.z - PAD.c, PIT.z + PAD.c, 7.3, 3.6);
    for (const s of [-1, 1]) { k.box(stucco(), 0xe3a96c, PIT.x, (cy + 7.3) / 2 - 0.2, PIT.z + s * (PAD.c + 0.1), PAD.a * 2 + 0.7, 7.5 - cy, 0.5); k.box(stucco(), 0xe3a96c, PIT.x + s * (PAD.a + 0.1), (cy + 7.3) / 2 - 0.2, PIT.z, 0.5, 7.5 - cy, PAD.c * 2 + 0.4); k.box(vcMat(0.6), TIMBER, PIT.x, cy - 0.28, PIT.z + s * (PAD.c + 0.1), PAD.a * 2 + 0.9, 0.16, 0.66); k.box(vcMat(0.6), TIMBER, PIT.x + s * (PAD.a + 0.1), cy - 0.28, PIT.z, 0.66, 0.16, PAD.c * 2 + 0.6); k.box(glowMat(), COVE, PIT.x, 7, PIT.z + s * (PAD.c - 0.22), PAD.a * 2 - 0.5, 0.06, 0.08); }
    for (let i = 0; i < 8; i++) beam(k, PIT.x - 14.9 + i * 4.26, 7.06, PIT.z, 0.36, 0.44, PAD.c * 2 - 0.2);
    for (const u of [-12.8, -4.3, 4.3, 12.8]) for (const v of [-4.2, 4.2]) bowl(k, PIT.x + u, 5.3, PIT.z + v, 0.82, 6.9);
    // the races: a dark blue sky, rings of light on threads, a hood of dark wood round it
    lid(k, vcMat(0.35, 0.2), 0x18203c, sx - sa, sx + sa, sz - sc, sz + sc, 6.9, 1);
    for (const s of [-1, 1]) { k.box(vcMat(0.35, 0.1), 0x32211c, sx, cy + 0.44, sz + s * sc, sa * 2 + 0.5, 1.2, 0.3); k.box(vcMat(0.35, 0.1), 0x32211c, sx + s * sa, cy + 0.44, sz, 0.3, 1.2, sc * 2 + 0.3); k.box(glowMat(), 0x5a8cff, sx, 6.7, sz + s * (sc - 0.2), sa * 2 - 0.4, 0.05, 0.05); k.box(glowMat(), 0x5a8cff, sx + s * (sa - 0.2), 6.7, sz, 0.05, 0.05, sc * 2 - 0.4); }
    for (const [u, v, r, y] of [[-2.6, -3.4, 1, 5.9], [0.6, -4.4, 0.8, 5.6], [2.7, -1.6, 1.1, 6], [-0.6, -0.6, 1.3, 5.7], [-3.2, 2.4, 0.9, 5.6], [1, 3, 1.1, 5.9], [3.3, 4.2, 0.8, 5.6], [-1, 6, 1, 6]] as const) { k.add(new THREE.TorusGeometry(r, 0.06, 5, 32).rotateX(Math.PI / 2), glowMat(), 0xfff2dc, sx + u, y, sz + v); k.add(new THREE.TorusGeometry(r + 0.06, 0.05, 5, 32).rotateX(Math.PI / 2), vcMat(0.35, 0.5), 0x8a6a48, sx + u, y + 0.05, sz + v); for (let i = 0; i < 3; i++) { const a = i * 2.1; rod(k, new THREE.Vector3(sx + u + Math.cos(a) * r, y, sz + v + Math.sin(a) * r), new THREE.Vector3(sx + u + Math.cos(a) * r, 6.9, sz + v + Math.sin(a) * r), 0.008, 0x5a5048, 3); } }
    // the lounge: a white round, the dark ring, lamps of coral beads between black curtains
    k.add(new THREE.CircleGeometry(ROUND, 48).rotateX(Math.PI / 2), vcMat(0.9), 0xf6efe2, LOUNGE.x, 7.5, LOUNGE.z);
    k.add(new THREE.CylinderGeometry(ROUND, ROUND, 7.5 - cy, 48, 1, true).scale(-1, 1, 1), vcMat(0.8), 0xf2e6d4, LOUNGE.x, (7.5 + cy) / 2, LOUNGE.z);
    k.add(new THREE.TorusGeometry(ROUND - 0.1, 0.07, 5, 48).rotateX(Math.PI / 2), glowMat(), 0xffdcb0, LOUNGE.x, 7.3, LOUNGE.z); k.add(new THREE.TorusGeometry(ROUND + 0.02, 0.14, 6, 48).rotateX(Math.PI / 2), vcMat(0.4), ORANGE, LOUNGE.x, cy - 0.02, LOUNGE.z);
    k.add(new THREE.CircleGeometry(ROUND - 0.6, 40).rotateX(Math.PI / 2), glowMat(), 0xb8a890, LOUNGE.x, 7.46, LOUNGE.z);
    bigRing(k, LOUNGE.x, LOUNGE.z, 5.9, 4.9, 7.4);
    k.add(new THREE.CircleGeometry(ROUND, 56).rotateX(-Math.PI / 2), terrazzo(), 0xffffff, LOUNGE.x, 0.036, LOUNGE.z); k.add(new THREE.RingGeometry(ROUND, ROUND + 0.22, 56).rotateX(-Math.PI / 2), vcMat(0.35, 0.5), 0x8a6a42, LOUNGE.x, 0.037, LOUNGE.z);
    for (const r of [Math.PI / 2, -Math.PI / 2, 0, Math.PI]) { k.box(vcMat(0.35), 0x2a1a14, LOUNGE.x + Math.sin(r) * 6, 4.56, LOUNGE.z + Math.cos(r) * 6, r % Math.PI ? 0.1 : 3.6, 0.72, r % Math.PI ? 3.6 : 0.1); sheet.quad(k, bar, LOUNGE.x + Math.sin(r) * 6.07, 4.56, LOUNGE.z + Math.cos(r) * 6.07, 3.4, 0.62, r); }
    // floors: clay under the walk's edge, clay before the cage and the lanes
    for (const [a, c, p, q] of [[TO_FOOD.x - 6, TO_FOOD.x + 6, z0 - 0.4, WALK.z - 3.6], [TO_CASINO.x - 5, TO_CASINO.x + 5, z0 - 0.4, WALK.z - 3.6], [x0 - 0.3, x0 + 4.6, TO_LANES.z - 4, TO_LANES.z + 4], [-6450.4, -6427.6, -14979.4, z1 - 0.5], [-6413, x1 - 0.5, -14993.4, z1 - 0.5]] as const) floorRect(k, clay(), a, c, p, q, 0.034, 4.2);
  });
  // ---- four columns round the lounge with their curtains, lamps of beads beside them
  for (const a of [0.25, 0.75, 1.25, 1.75].map((q) => q * Math.PI)) {
    const [x, z] = [LOUNGE.x + Math.cos(a) * 9.3, LOUNGE.z + Math.sin(a) * 9.3];
    f.solid(x - 0.5, x + 0.5, z - 0.5, z + 0.5, cy, (k) => { k.cyl(vcMat(0.35), 0x3a2018, x, cy / 2, z, 0.34, 0.34, cy, 16); for (const y of [0.2, 1.1, cy - 0.4]) k.cyl(vcMat(0.35, 0.5), 0xb08a4a, x, y, z, 0.38, 0.38, 0.1, 16); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const q = a + s * (0.07 + i * 0.03); k.cyl(vcMat(0.9), i % 2 ? 0x1c1618 : 0x262024, LOUNGE.x + Math.cos(q) * 9.3, cy / 2, LOUNGE.z + Math.sin(q) * 9.3, 0.13, 0.17, cy, 7); } });
    for (const s of [-1, 1]) f.draw((k) => beads(k, LOUNGE.x + Math.cos(a + s * 0.34) * 8.3, 3.5, LOUNGE.z + Math.sin(a + s * 0.34) * 8.3, 7.4));
  }
  for (const [i, a] of [0.12, 0.38, 0.62, 0.88, 1.12, 1.38, 1.62, 1.88].entries()) {
    const q = a * Math.PI;
    const [x, z] = [LOUNGE.x + Math.cos(q) * 7.4, LOUNGE.z + Math.sin(q) * 7.4];
    const rot = Math.atan2(LOUNGE.x - x, LOUNGE.z - z);
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 0.45, true);
    if (i % 3) b.seat({ kind: 'chair', x, y: 0, z, h: 0.47, yaw: rot, furniture: true, reach: 1.5 });
    f.draw((k, ppl) => { egg(k, x, z, rot, i % 2 ? 0xe8722a : ORANGE); if (i % 3 === 0) ppl.seated.push({ x: x + Math.sin(rot) * 0.06, y: 0.02, z: z + Math.cos(rot) * 0.06, rot, shirt: [0x2a5ad8, 0xf2f2f2, 0x2a9a5a][i % 2] }); });
  }
  // ---- the pit: two desks, the house on a screen over each
  for (const [i, u] of [-8.6, 0, 8.6].entries()) f.solid(PIT.x + u - 0.7, PIT.x + u + 0.7, PIT.z - 0.4, PIT.z + 0.4, 1.15, (k, _p, sheet) => { const X = PIT.x + u; k.box(vcMat(0.5), TIMBER, X, 0.52, PIT.z, 1.3, 1.04, 0.7); k.box(vcMat(0.25), 0x1e1815, X, 1.08, PIT.z, 1.44, 0.07, 0.84); k.cyl(vcMat(0.35, 0.6), 0x2a2a2c, X, 2, PIT.z, 0.04, 0.05, 1.9, 8); k.box(vcMat(0.4), 0x17120f, X, 3.36, PIT.z, 1.94, 1.14, 0.12); for (const s of [0, Math.PI]) sheet.quad(k, i === 1 ? name : px[i], X, 3.36, PIT.z + Math.cos(s) * 0.065, 1.84, 1.04, s); });
  // ---- the race book: three rows of desks before the north wall, chairs of orange and blue
  for (const [i, z] of [-15023.4, -15019.8].entries()) deskRow(f, (BOOK.x0 + BOOK.x1) / 2 + 1.1, z, 8, false, { wood: 0x32211c, top: 0xe4e0d6, cloth: i ? 0x2a6aa8 : ORANGE, glow: 0x5a8cff }, (n) => (n * 5 + i * 3) % 4 === 0);
  for (const [i, x] of [-6478.2, -6473.4].entries()) patioTable(f, x, -15014.4, 0xe4e0d6, i ? ORANGE : 0x2a6aa8, 0x1e1815, i + 1);
  // ---- before the Oyster Bar: tables of dark wood behind a rail of iron hoops
  for (const [i, [x, z]] of ([[-6405.6, -14988.4], [-6405.6, -14984], [-6405.6, -14979.6], [-6409.6, -14986.2], [-6409.6, -14981.6]] as const).entries()) patioTable(f, x, z, 0x5a3420, 0x2c2624, 0x1e1815, (i * 2 + 1) % 3);
  const hoops = (a: number, c: number, x: number): void => f.solid(x - 0.06, x + 0.06, a, c, 1, (k) => { k.box(vcMat(0.45, 0.5), IRON, x, 0.96, (a + c) / 2, 0.05, 0.05, c - a); k.box(vcMat(0.45, 0.5), IRON, x, 0.12, (a + c) / 2, 0.05, 0.05, c - a); const n = Math.round((c - a) / 0.56); for (let i = 0; i < n; i++) { const z = a + ((i + 0.5) * (c - a)) / n; k.add(new THREE.TorusGeometry(0.28, 0.02, 4, 12, Math.PI).rotateY(Math.PI / 2), vcMat(0.45, 0.5), IRON, x, 0.64, z); for (const s of [-1, 1]) k.cyl(vcMat(0.45, 0.5), IRON, x, 0.38, z + s * 0.28, 0.02, 0.02, 0.52, 5); } });
  hoops(-14992.6, -14987, -6412.6); hoops(-14983.4, -14977, -6412.6);
  f.draw((k, _p, sheet) => {
    // ---- the walls: dark wood below, stucco, arches with grilles and pictures, lanterns between them
    const wall = (x: number, z: number, w: number, rot: number, at: readonly number[], seed = 0, tall = cy): void => k.at(x, 0, z, rot, () => {
      rubbed(k, 0, 0.02, w, 0, tall, WALL);
      k.box(vcMat(0.5), TIMBER, 0, 0.45, 0.05, w, 0.9, 0.08); k.box(vcMat(0.5), 0x6e4628, 0, 0.93, 0.07, w, 0.08, 0.14); k.box(stucco(), 0xe3b078, 0, tall - 0.2, 0.14, w, 0.34, 0.3); k.box(vcMat(0.6), TIMBER, 0, tall - 0.42, 0.14, w, 0.1, 0.22); k.box(glowMat(), COVE, 0, tall - 0.5, 0.18, w - 0.1, 0.04, 0.06);
      for (const [i, u] of at.entries()) { arch(k, u, 0.02, 3, 2.6, 1.3, () => framed(k, sheet, art[(i + seed) % 3], u, 1.7, 0.04, 2.1)); for (const s of i ? [1] : [-1, 1]) lantern(k, u + s * 2.5, 3, 0.06, 0.5, 0.9); }
    });
    wall(x1 - 0.6, -15004.6, 50, -Math.PI / 2, [-22, -16, -10, 1, 7].map((u) => u), 1);
    wall((x0 + TO_FOOD.x - TO_FOOD.half) / 2, z0 + 0.6, TO_FOOD.x - TO_FOOD.half - x0, 0, []);
    wall((TO_FOOD.x + TO_FOOD.half + TO_CASINO.x - TO_CASINO.half) / 2, z0 + 0.6, TO_CASINO.x - TO_CASINO.half - TO_FOOD.x - TO_FOOD.half, 0, [-3.4, 3.4]);
    wall((TO_CASINO.x + TO_CASINO.half + x1) / 2, z0 + 0.6, x1 - TO_CASINO.x - TO_CASINO.half, 0, [-9.6, -3.2, 3.2, 9.6], 2);
    wall((x0 + x1) / 2, z1 - 0.6, x1 - x0 - 1.2, Math.PI, [26, 32, 38, -20, -26], 1);
    for (const [a, c] of [[z0, TO_LANES.z - TO_LANES.half], [TO_LANES.z + TO_LANES.half, z1]] as const) wall(x0 + 0.6, (a + c) / 2, c - a, Math.PI / 2, c - a > 23 ? [-7, 0, 7] : [], 2);
    // over the openings: a beam on stone piers, the sun, the lanes' name in two colours of light
    for (const [x, hf] of [[TO_CASINO.x, TO_CASINO.half], [TO_FOOD.x, TO_FOOD.half]] as const) k.at(x, 0, z0 + 0.6, 0, () => { k.box(stucco(), WALL, 0, 5.05, -0.14, hf * 2, 1.3, 0.3); k.box(vcMat(0.6), TIMBER, 0, 4.46, 0.02, hf * 2 + 0.4, 0.3, 0.5); for (const s of [-1, 1]) pier(k, s * (hf + 0.5), 0.02, 0.9, 0.4, 4.5, EMBER, true); framed(k, sheet, name, 0, 5.12, 0.02, 1.34); });
    k.at(x0 + 0.6, 0, TO_LANES.z, Math.PI / 2, () => { k.box(vcMat(0.5), 0x160e24, 0, 5.05, -0.1, TO_LANES.half * 2, 1.3, 0.3); for (const s of [-1, 1]) { k.box(vcMat(0.5), 0x160e24, s * (TO_LANES.half + 0.3), 2.3, 0.02, 0.6, 4.6, 0.4); k.at(s * (TO_LANES.half + 0.3), 2.6, 0.3, 0, () => pin(k, 0, 0, 0, 4.4)); k.box(glowMat(), s < 0 ? 0xff5ad8 : 0x4ae0f0, s * (TO_LANES.half + 0.02), 2.2, 0.24, 0.05, 4.2, 0.05); } sheet.quad(k, lanes, 0, 5.02, 0.07, 5, 1.18); });
    // the screens of the races on the north wall, under them a shelf of light
    k.at((BOOK.x0 + BOOK.x1) / 2 - 0.2, 0, z0 + 0.64, 0, () => { k.box(vcMat(0.6), 0x0e1220, 0, 3, 0.05, 14.4, 3.7, 0.12); for (const [i, u] of [-5.3, -1.77, 1.77, 5.3].entries()) { sheet.quad(k, i % 3 ? px[i] : odds[i ? 1 : 0], u, 3.94, 0.13, 3.4, 1.7); sheet.quad(k, i % 3 ? odds[i - 1] : px[i + 1], u, 2.1, 0.13, 3.1, 1.66); } for (const y of [1.14, 4.86]) k.box(glowMat(), 0x5a8cff, 0, y, 0.12, 14.4, 0.04, 0.04); });
    k.box(vcMat(0.6), TIMBER, -6443, 4.5, z1 - 0.85, 12, 0.8, 0.16); sheet.quad(k, cage, -6443, 4.5, z1 - 0.95, 7.6, 0.7, Math.PI);
    // the big board of the Oyster Bar over its tables, four lamps on bent arms
    k.at(-6412.6, 0, -14984.8, -Math.PI / 2, () => { k.box(vcMat(0.5), 0x0e1528, 0, 4.5, 0, 8, 1.34, 0.16); for (const s of [0, Math.PI]) sheet.quad(k, oyster, 0, 4.5, s ? -0.09 : 0.09, 7.8, 1.22, s); for (const s of [-1, 1]) k.cyl(vcMat(0.45, 0.5), IRON, s * 3.7, 2.9, 0, 0.06, 0.06, 5.6, 8); for (const u of [-3, -1, 1, 3]) { rod(k, new THREE.Vector3(u, 5.16, 0.06), new THREE.Vector3(u, 5.5, 0.5), 0.02, IRON); k.cyl(vcMat(0.45, 0.5), IRON, u, 5.42, 0.6, 0.05, 0.2, 0.16, 10); k.cyl(glowMat(), 0xfff0d0, u, 5.33, 0.6, 0.12, 0.12, 0.02, 10); } });
  });
  for (const s of [-1, 1]) b.collider(-6412.7, -6412.5, -14984.8 + s * 3.7 - 0.1, -14984.8 + s * 3.7 + 0.1, 0, 5.7, true);
  for (const s of [-1, 1]) b.collider(x0, x0 + 0.95, TO_LANES.z + s * (TO_LANES.half + 0.3) - 0.3, TO_LANES.z + s * (TO_LANES.half + 0.3) + 0.3, 0, 4.6, true);
  wayBoard(f, TO_CASINO.x, 4.5, -15015.4, Math.PI, 4.4, ['←  4949 LOUNGE  •  OYSTER BAR', 'TABLES  ↑  CASHIER', 'LANES  •  RACES  •  FOOD  →'].reverse(), cy, { wood: TIMBER, fg: '#ffe6b8', bg: '#5a1a24' });
  for (const [x, z] of [[-6451.6, -15027.8], [-6441.4, -15027.8], [-6427, -15027.8], [-6402.2, -15027.6], [-6402, -15017], [-6467.2, -15010]] as const) f.solid(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 0.8, (k) => saguaro(k, x, z, 2.1));
  idlers(f, [[-6447, -15020.2, 0.6, 0x3a6a8a], [-6421, -15024.4, 2.9, 0xe8a02a], [-6481, -15000.4, 1.4, 0xa83a2a]]);
  f.finish('santafe', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: TO_CASINO.x, width: TO_CASINO.half * 2 }, { side: 'north', at: TO_FOOD.x, width: TO_FOOD.half * 2 }, { side: 'west', at: TO_LANES.z, width: TO_LANES.half * 2 }]));
}

// ---------------------------------------------------------------- the food hall, the Charcoal Room

/** The wall between the Charcoal Room and the rest, and the way through it. */
const PART = { x: -6466.3, z0: -15040.6, z1: -15036.6 } as const;

export function buildSantaFeFood(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = FOOD;
  roomShell(b, { name: `${NAME} Casino • Food Hall`, ...FOOD, open: ['south'], floor: clay(), tile: 4.2, wall: WALL, trim: TIMBER, ceiling: 0x8a5a34, cans: 0, lamp: 0xffd6a2, power: 18 });
  const f = new Fitout(b, NAME, [1024, 1280]);
  const px = screens(f, 3);
  const art = pictures(f);
  const char = f.sheet.text(440, 76, 'THE CHARCOAL ROOM', '#ffe0b0', '#3a0f12', SERIF);
  const hall = f.sheet.text(440, 64, 'GO ON, SIT ANYWHERE', '#ffe6b8', '#3a2214', SLAB);
  const SIGN = { family: 'Arial, Helvetica, sans-serif' };
  f.food(-6461.4, z0 + 1.06, 0, 9, 3.9, 0x1f6f72, { family: SLAB, text: 'LETICIA’S COCINA', fg: '#ffe6a4', bg: '#1a5a5e', sub: 'WARM TORTILLAS, WARM ADVICE' }, 'santafe-leti', 'Leticia’s Cocina (Santa Fe Station)', 'a carnitas plate, chicken enchiladas, chips and salsa', 0xffd9a0, [0xd8883a, 0x8a3a1e], { shirt: 0xf4f0e4, vest: 0xb8402a });
  f.food(-6452, z0 + 1.06, 0, 8.8, 3.9, 0x8a6a30, { family: SLAB, text: 'THE BRASS FORK', fg: '#2a1a10', bg: '#dcae58', sub: 'OPEN ALL DAY, THEN ALL NIGHT' }, 'santafe-fork', 'The Brass Fork (Santa Fe Station)', 'corned beef hash, a short stack, coffee again', 0xffe2b0, [0xe8b868, 0xd8883a], { shirt: 0xf4f0e4, vest: 0x3a2a1c });
  f.food(x1 - 1.06, -15047.2, -Math.PI / 2, 7.4, 3.9, 0x2f6ab0, { ...SIGN, text: 'NIELSEN’S FROZEN CUSTARD', fg: '#ffffff', bg: '#2458a0', sub: 'COLDER THAN A SHOULDER' }, 'santafe-custard', 'Nielsen’s Frozen Custard (Santa Fe Station)', 'vanilla, a shake turned upside down, a sundae', 0xe8f4ff, [0xfaf0d8, 0x6a3a22], { shirt: 0xf8f8f4, vest: 0x2458a0 });
  f.food(x1 - 1.06, -15039.2, -Math.PI / 2, 7.2, 3.9, 0x1d5a40, { ...SIGN, text: 'STARBUCKS', fg: '#ffffff', bg: '#15583c', sub: 'THEY WILL SPELL IT L-E-W' }, 'santafe-coffee', 'Starbucks (Santa Fe Station)', 'an iced latte, a cake on a stick, a double espresso', 0xffecc8, [0xc89a6a, 0xf0d8c0], { shirt: 0x1a1a1e, vest: 0x15583c });
  f.food(-6450.3, z1 - 1.36, Math.PI, 6.4, 3.9, 0xa82a2a, { ...SIGN, text: 'CAPRIOTTI’S', fg: '#ffffff', bg: '#b02424', sub: 'SANDWICHES BY THE FOOT' }, 'santafe-capri', 'Capriotti’s (Santa Fe Station)', 'Thanksgiving in a roll, a cheese steak, slaw', 0xfff0d8, [0xd8b070, 0xa84a2a], { shirt: 0xf8f8f4, vest: 0xb02424 });
  f.food(-6469.9, z0 + 1.06, 0, 6, 3.9, 0x3a1a16, { family: SERIF, text: 'THE CHARCOAL ROOM', fg: '#ffe0b0', bg: '#3a0f12', sub: 'RED BOOTHS, REAL COALS' }, 'santafe-char', 'The Charcoal Room (Santa Fe Station)', 'a ribeye off the coals, cedar plank salmon, a big red', 0xff9a4a, [0x8a3a24, 0xe08a5a], { shirt: 0xf8f8f4, vest: 0x1a1a1e });
  // ---- the wall of ledgestone and red glass, a doorway under the name
  const part = (za: number, zc: number): void => f.solid(PART.x - 0.16, PART.x + 0.16, za, zc, h, (k) => {
    const [m, l] = [(za + zc) / 2, zc - za];
    const stone = (y0: number, y1: number, t: number): void => { const g = new THREE.BoxGeometry(t, y1 - y0, l); uvScale(g, l / 2.4, (y1 - y0) / 2.4); k.add(g, ledge(), 0xffffff, PART.x, (y0 + y1) / 2, m); };
    stone(0, 1.05, 0.34); k.box(vcMat(0.5), TIMBER, PART.x, 1.1, m, 0.44, 0.1, l); stone(3.5, h - 0.1, 0.3); k.box(vcMat(0.5), TIMBER, PART.x, 3.46, m, 0.44, 0.12, l);
    const n = Math.max(1, Math.round(l / 1.5)); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) k.box(glowMat(), [0x8c1f1c, 0xa83222, 0x701418, 0xb8482a][(i * 3 + j) % 4], PART.x, 1.55 + j * 0.78, za + ((i + 0.5) * l) / n, 0.06, 0.74, l / n - 0.1);
    for (let i = 0; i <= n; i++) k.box(vcMat(0.5), 0x1e1210, PART.x, 2.3, za + (i * l) / n, 0.14, 2.4, 0.1);
  });
  part(z0 + 0.4, PART.z0); part(PART.z1, z1 - 0.3);
  b.collider(PART.x - 0.16, PART.x + 0.16, PART.z0, PART.z1, 3.3, h, true);
  f.draw((k, _p, sheet) => {
    const mz = (PART.z0 + PART.z1) / 2;
    k.box(vcMat(0.5), 0x2a1210, PART.x, (3.3 + h) / 2, mz, 0.4, h - 3.3, PART.z1 - PART.z0); for (const s of [1, -1]) { sheet.quad(k, char, PART.x + s * 0.21, 4, mz, 3.7, 0.64, (s * Math.PI) / 2); k.at(PART.x + s * 0.2, 3.1, mz, (s * Math.PI) / 2, () => { for (const u of [-2.5, 2.5]) lantern(k, u, 0, 0, 0.45, 0.8); }); }
    for (const z of [PART.z0, PART.z1]) k.box(vcMat(0.5), TIMBER, PART.x, 1.65, z, 0.5, 3.3, 0.2);
    // ---- the Charcoal Room: dark boards, slats of red wood overhead, ledgestone on the long wall, drums of red glass
    floorRect(k, rings(), x0 + 0.4, PART.x, z0 + 0.4, z1 - 0.3, 0.034, 5.2, 0xd8b8b0);
    lid(k, vcMat(0.8), 0x3a1a16, x0 + 0.3, PART.x, z0 + 0.3, z1 - 0.1, 4.6, 1);
    for (let z = z0 + 1; z < z1 - 0.4; z += 0.62) k.box(vcMat(0.5), 0x8a2c22, (x0 + PART.x) / 2, 4.46, z, PART.x - x0 - 0.5, 0.2, 0.12);
    for (const x of [x0 + 2.4, PART.x - 2]) k.box(glowMat(), 0xffa860, x, 4.57, (z0 + z1) / 2, 0.3, 0.02, z1 - z0 - 1.4);
    k.at(x0 + 0.42, 0, (z0 + z1) / 2, Math.PI / 2, () => { const g = new THREE.BoxGeometry(z1 - z0 - 0.8, 4.5, 0.12); uvScale(g, 10, 1.9); k.add(g, ledge(), 0xffffff, 0, 2.25, 0.04); for (const u of [-6.4, -2.2, 2, 6.2]) { framed(k, sheet, art[Math.abs(Math.round(u)) % 3], u, 2.8, 0.1, 1.7); k.box(glowMat(), 0xffb070, u, 3.66, 0.3, 1.5, 0.04, 0.1); } });
    for (const z of [-15050.4, -15046.2, -15042, -15037.8]) { k.cyl(vcMat(0.4, 0.5), IRON, x0 + 2.4, 3.9, z, 0.014, 0.014, 1.2, 5); k.cyl(glowMat(), 0xe8482a, x0 + 2.4, 3.1, z, 0.24, 0.3, 0.42, 14); k.cyl(vcMat(0.4, 0.5), IRON, x0 + 2.4, 3.33, z, 0.27, 0.27, 0.05, 14); }
    // ---- the rest: beams and pine, bowls of light, the pillars by the way in
    lid(k, pine(), 0xffffff, PART.x, x1 - 0.3, z0 + 0.3, z1 - 0.1, h - 0.06, 3.6);
    for (let i = 0; i < 6; i++) beam(k, (PART.x + x1) / 2, h - 0.34, z0 + 2.6 + i * 4.5, x1 - PART.x - 0.4, 0.5, 0.42);
    for (let i = 0; i < 7; i++) beam(k, PART.x + 1.6 + i * 2.7, h - 0.2, (z0 + z1) / 2, 0.2, 0.26, z1 - z0 - 0.6);
    for (const [x, z] of [[-6462, -15050], [-6456.4, -15050], [-6462, -15043], [-6456.4, -15043], [-6459.6, -15035.8]] as const) bowl(k, x, 4.3, z, 0.66, h - 0.3);
    // (the south wall with its opening)
    const [lo, hi] = [TO_FOOD.x - TO_FOOD.half, TO_FOOD.x + TO_FOOD.half];
    for (const [a, c] of [[x0 + 0.1, lo], [hi, x1 - 0.1]] as const) k.box(stucco(), WALL, (a + c) / 2, h / 2, z1 - 0.18, c - a, h, 0.3);
    k.box(stucco(), WALL, TO_FOOD.x, (4.4 + h) / 2, z1 - 0.18, hi - lo, h - 4.4, 0.3); k.box(vcMat(0.6), TIMBER, TO_FOOD.x, 4.46, z1 - 0.3, hi - lo + 0.2, 0.3, 0.5); k.box(vcMat(0.6), TIMBER, TO_FOOD.x, 5.16, z1 - 0.36, 6.4, 0.9, 0.12); sheet.quad(k, hall, TO_FOOD.x, 5.16, z1 - 0.43, 6, 0.8, Math.PI);
    k.at(x1 - 0.44, 0, -15053.6, -Math.PI / 2, () => { tv(k, sheet, px[0], 0, 3, 0.06, 2, 0); });
    k.at(x1 - 0.44, 0, -15043.2, -Math.PI / 2, () => { tv(k, sheet, px[1], 0, 4.6, 0.06, 1.5, 0); });
  });
  for (const [a, c] of [[x0, TO_FOOD.x - TO_FOOD.half], [TO_FOOD.x + TO_FOOD.half, x1]] as const) b.collider(a, c, z1 - 0.35, z1, 0, h, true);
  // ---- the coals: a bed of them under a hood of copper, by the way to the kitchen
  f.solid(x0 + 0.5, x0 + 1.7, -15053.9, -15051.9, 1.1, (k) => { const [x, z] = [x0 + 1.1, -15052.9]; k.box(ledge(), 0xffffff, x, 0.45, z, 1.2, 0.9, 2); k.box(vcMat(0.5), 0x17120f, x, 0.96, z, 1.24, 0.12, 2.04); for (let i = 0; i < 40; i++) k.box(glowMat(), [0xff5a1e, 0xff8a2a, 0xc8321a, 0xffb04a][i % 4], x - 0.44 + ((i * 7) % 10) * 0.098, 1.03, z - 0.84 + ((i * 11) % 17) * 0.105, 0.1, 0.07, 0.1, i); for (let i = 0; i < 9; i++) k.box(vcMat(0.4, 0.6), 0x4a4440, x, 1.15, z - 0.86 + i * 0.215, 1.1, 0.02, 0.03); k.cyl(vcMat(0.35, 0.7), 0xb8683a, x, 2.7, z, 0.4, 1.02, 0.9, 4, Math.PI / 4); k.box(vcMat(0.35, 0.7), 0xb8683a, x, 3.8, z, 0.56, 1.5, 0.56); });
  // ---- where one eats
  for (const [i, z] of [-15048.6, -15044.4, -15040.2, -15034.4].entries()) booth(f, x0 + 2.5, z, 0, 0x9a1e22, 0x3a2018, i % 2 === 0, 0x2a1210);
  for (const [i, [x, z]] of ([[PART.x - 1.5, -15049.6], [PART.x - 1.5, -15045.4], [PART.x - 1.5, -15033]] as const).entries()) patioTable(f, x, z, 0xf4ece0, 0x7a1c20, 0x2a1210, i % 3);
  for (const [i, [x, z]] of ([[-6462, -15050], [-6458.4, -15050.4], [-6454.6, -15050], [-6462.4, -15045.6], [-6458.4, -15045.2], [-6454.4, -15045.6], [-6462.4, -15040.6], [-6458.2, -15040.4], [-6454, -15040.8]] as const).entries()) patioTable(f, x, z, i % 2 ? 0xe8d4ac : 0xa8683a, i % 3 ? 0xb8683a : 0x1f8f92, 0x2a1c14, i % 3);
  for (const [x, z] of [[PART.x + 0.9, -15053.6], [PART.x + 0.9, -15043.2], [PART.x + 0.9, z1 - 1.2], [x1 - 1, -15034.4]] as const) f.solid(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 0.8, (k) => saguaro(k, x, z, 2));
  idlers(f, [[-6461, -15053.7, Math.PI, 0x3a6a8a], [-6451.6, -15053.7, Math.PI, 0xe8a02a], [-6450.6, -15047, Math.PI / 2, 0xd86aa8]]);
  f.finish('santafe-food', gateOf(x0, x1, z0, z1, h, [{ side: 'south', at: TO_FOOD.x, width: TO_FOOD.half * 2 }]));
}

// ---------------------------------------------------------------- the lanes

const BALLS = [0xc23a2c, 0x2a4ab0, 0x2f8a4a, 0x7a2a8a, 0xe0862a, 0x18181c, 0xd84a7a, 0x2a9ab0];
/** Eight pairs. The foul line lies sixty feet from the head pin, as everywhere. */
const PAIRS = 8;
const FOUL = LANES.x0 + 1.9 + 18.29;
const APPROACH = FOUL + 4.6;
const [PINK, CYAN, NIGHT] = [0xff5ad8, 0x4ae0f0, 0x1a1230] as const;

export function buildSantaFeLanes(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = LANES;
  const cz = (z0 + z1) / 2;
  const l = z1 - z0 - 0.8;
  const pitch = l / PAIRS;
  roomShell(b, { name: 'Santa Fe Lanes (Casino)', ...LANES, open: ['east'], floor: rings(), tile: 5.2, wall: 0x3a2a52, base: 0x241a38, baseH: 1, trim: 0x6a4a8a, ceiling: 0x1c1630, cans: 0, lamp: 0xe8d0ff, power: 20 });
  const f = new Fitout(b, NAME, [1024, 1280]);
  // the mask over the pins: one desert at nightfall, cut in four, and the name of the lanes between
  const desert = [0, 1].map((n) => f.sheet.add(500, 60, (g, w, hh) => {
    const s = g.createLinearGradient(0, 0, 0, hh); s.addColorStop(0, '#1e1450'); s.addColorStop(0.6, '#a8347c'); s.addColorStop(1, '#ff8a4a'); g.fillStyle = s; g.fillRect(0, 0, w, hh);
    g.fillStyle = '#ffe6a0'; for (let i = 0; i < 22; i++) g.fillRect((i * 97 + n * 31) % w, (i * 13) % 26, 1.6, 1.6);
    g.fillStyle = '#4a1a4a'; g.beginPath(); g.moveTo(0, hh); for (const [x, y] of [[0, 40], [50, 30], [110, 30], [140, 44], [210, 46], [250, 24], [330, 24], [360, 42], [430, 36], [500, 40], [500, 60]] as const) g.lineTo(x, y); g.fill();
    g.strokeStyle = '#1a0c20'; g.fillStyle = '#1a0c20'; g.lineCap = 'round'; for (const [x, t] of [[70, 30], [300, 36], [440, 26]] as const) { g.lineWidth = 6; g.beginPath(); g.moveTo(x, hh); g.lineTo(x, hh - t); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(x, hh - t * 0.5); g.lineTo(x - 10, hh - t * 0.5); g.lineTo(x - 10, hh - t * 0.8); g.moveTo(x, hh - t * 0.4); g.lineTo(x + 10, hh - t * 0.4); g.lineTo(x + 10, hh - t * 0.7); g.stroke(); }
    const c = n ? 180 : 390; g.beginPath(); g.ellipse(c, 50, 17, 9, 0, 0, 7); g.fill(); g.beginPath(); g.arc(c + 17, 40, 7, 0, 7); g.fill(); g.beginPath(); g.moveTo(c + 11, 37); g.lineTo(c + 12, 27); g.lineTo(c + 17, 34); g.lineTo(c + 22, 27); g.lineTo(c + 23, 37); g.fill(); g.lineWidth = 3; g.beginPath(); g.moveTo(c - 15, 48); g.quadraticCurveTo(c - 30, 40, c - 24, 26); g.stroke();
  }));
  const house = f.sheet.add(360, 72, (g, w, hh) => { g.fillStyle = '#160e24'; g.fillRect(0, 0, w, hh); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff4ad0'; g.shadowBlur = 10; g.fillStyle = '#ffc4f2'; g.font = `bold 40px ${SERIF}`; g.fillText('SANTA FE LANES', w / 2, hh * 0.52, w * 0.88); });
  const numbers = Array.from({ length: PAIRS * 2 }, (_, i) => f.sheet.text(60, 36, String(i + 1), '#ffffff', i % 2 ? '#b0348c' : '#2a6a9a', "'Arial Black', Impact, sans-serif"));
  const scores = [0, 1, 2].map((n) => f.sheet.add(150, 90, (g, w, hh) => {
    const s = g.createLinearGradient(0, 0, w, hh); s.addColorStop(0, '#241450'); s.addColorStop(1, '#0e2440'); g.fillStyle = s; g.fillRect(0, 0, w, hh);
    g.fillStyle = '#e04ab8'; g.fillRect(0, 0, w, 16); g.fillStyle = '#ffffff'; g.font = 'bold 11px Arial'; g.fillText(['OPEN PLAY', 'CATS VS DOGS', 'LEAGUE NIGHT'][n], 8, 12);
    for (let r = 0; r < 4; r++) { g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(6, 21 + r * 17, w - 12, 15); g.fillStyle = '#ffd84a'; g.fillText(['LOU', 'NELL', 'BUCK', 'TESS', 'LOU', 'FIDO', 'REX', 'SPOT', 'OPAL', 'LOU', 'CHET', 'JUNE'][n * 4 + r], 10, 32 + r * 17); g.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) g.fillText(['X', '9/', '72', 'X', '8/', '63'][(i * 5 + r + n) % 6], 48 + i * 13, 32 + r * 17); g.fillText(String(108 + ((r * 37 + n * 61) % 92)), w - 26, 32 + r * 17); }
  }));
  const shoes = f.sheet.text(320, 50, 'THE CARPET STARTS HERE. SO DO THE RULES', '#ffc4f2', '#160e24', 'Arial, sans-serif');
  // ---- boards, gutters, pins
  f.draw((k) => {
    floorRect(k, maple(), FOUL, APPROACH, z0 + 0.4, z1 - 0.4, 0.034, 3.2);
    k.box(vcMat(0.4), 0x18181c, FOUL, 0.036, cz, 0.05, 0.012, l); k.box(vcMat(0.4, 0.3), 0x2a2620, APPROACH, 0.03, cz, 0.06, 0.03, l);
    k.box(vcMat(0.6), 0x1e1a26, (x0 + FOUL) / 2, 0.02, cz, FOUL - x0, 0.03, l);
  });
  for (let p = 0; p < PAIRS; p++) {
    const mz = z0 + 0.4 + (p + 0.5) * pitch;
    f.draw((k, _q, sheet) => {
      for (const s of [-1, 1]) {
        const z = mz + s * 0.92;
        const [a, c] = [x0 + 1.1, FOUL - 0.03];
        k.add(new THREE.PlaneGeometry(c - a, 1.05).rotateX(-Math.PI / 2), lane(), 0xffffff, (a + c) / 2, 0.052, z);
        for (const t of [-1, 1]) { k.box(vcMat(0.35, 0.3), 0x3a3844, (a + c) / 2, 0.04, z + t * 0.64, c - a, 0.012, 0.2); k.box(glowMat(), s < 0 ? PINK : CYAN, (a + c) / 2, 0.06, z + t * 0.76, c - a, 0.03, 0.03); }
        const head = FOUL - 18.29;
        for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) if ((p * 5 + r * 3 + i * 7 + s) % 9 || p === 3) pin(k, head - r * 0.264, 0.055, z + (i - r / 2) * 0.305);
        k.box(vcMat(0.8), 0x120e1c, x0 + 0.75, 0.6, z, 0.1, 1.2, 1.6); k.box(glowMat(), 0xfff0d8, x0 + 1.7, 1.02, z, 0.08, 0.03, 1.3);
        sheet.quad(k, numbers[p * 2 + (s > 0 ? 0 : 1)], x0 + 1.98, 1.3, z, 0.42, 0.25, Math.PI / 2);
      }
      for (const t of [-1, 1]) k.box(vcMat(0.5), 0x2a2238, (x0 + FOUL) / 2, 0.06, mz + t * (pitch / 2 - 0.16), FOUL - x0, 0.09, 0.34);
      k.box(vcMat(0.5), 0x3a3048, x0 + 1.4, 0.5, mz + pitch / 2 - (p === PAIRS - 1 ? 0.2 : 0), 1.1, 1, 0.3);
      k.box(vcMat(0.4, 0.5), 0x3a3a3e, FOUL + 0.26, 4.4, mz, 0.08, 1.4, 0.08); k.box(vcMat(0.5), 0x17121f, FOUL + 0.24, 3.6, mz, 0.2, 0.84, 2.84);
      for (const s of [-1, 1]) tv(k, sheet, scores[(p + (s > 0 ? 1 : 0)) % 3], FOUL + 0.4, 3.6, mz + s * 0.7, 1.26, Math.PI / 2);
    });
    const bx = FOUL + 3.3;
    f.solid(bx - 1.1, bx + 1.1, mz - 0.3, mz + 0.3, 0.7, (k) => {
      k.box(vcMat(0.4), 0x2a2238, bx - 0.9, 0.36, mz, 0.7, 0.72, 0.5); k.add(new THREE.SphereGeometry(0.34, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 0.8), vcMat(0.3, 0.3), 0x4a3c66, bx - 0.8, 0.7, mz); k.box(glowMat(), PINK, bx - 0.54, 0.4, mz, 0.03, 0.3, 0.3);
      k.box(vcMat(0.4, 0.5), 0x3a3444, bx + 0.24, 0.24, mz, 0.5, 0.46, 0.2); k.box(vcMat(0.4), 0x2a2238, bx + 0.26, 0.5, mz, 1.6, 0.07, 0.52);
      for (let i = 0; i < 7; i++) k.add(new THREE.SphereGeometry(0.108, 9, 6), vcMat(0.12, 0.1), BALLS[(i * 3 + p * 5) % 8], bx - 0.4 + Math.floor(i / 2) * 0.24, 0.64, mz + (i % 2 ? 0.12 : -0.12));
    });
  }
  b.collider(x0, x0 + 2.1, z0, z1, 0, 2.6);
  f.draw((k, _p, sheet) => {
    k.at(x0 + 1.5, 0, cz, Math.PI / 2, () => {
      k.box(vcMat(0.6), NIGHT, 0, 2.3, 0, l, 1.7, 0.7); k.box(vcMat(0.7), NIGHT, 0, (3.1 + h) / 2, 0, l, h - 3.1, 0.3);
      for (const [i, u] of [-13.2, -6.5, 6.5, 13.2].entries()) sheet.quad(k, desert[i % 2], u, 2.32, 0.36, Math.abs(u) > 10 ? 8 : 5.3, 1.36);
      sheet.quad(k, house, 0, 2.32, 0.37, 7.4, 1.4); for (const y of [1.56, 3.06]) { k.box(glowMat(), y > 2 ? CYAN : PINK, 0, y, 0.37, l, 0.05, 0.05); }
    });
    // waves of dark panels overhead, lines of pink and blue light on them
    for (let i = 0; i < 6; i++) { const x = x0 + 4 + i * 3.1; k.box(vcMat(0.7), 0x2a2044, x, h - 0.3 - (i % 2) * 0.16, cz, 2.9, 0.1, l); k.box(glowMat(), i % 2 ? PINK : CYAN, x + 1.55, h - 0.22, cz, 0.06, 0.05, l); }
    for (let i = 0; i < 9; i++) { const z = z0 + 3 + i * 3.7; k.box(glowMat(), i % 2 ? CYAN : PINK, FOUL + 11 + (i % 2) * 2, h - 0.19, z, 15, 0.03, 0.08, i % 2 ? 0.12 : -0.12); }
    k.box(vcMat(0.9), 0x1c1432, (FOUL + x1) / 2, h - 0.13, cz, x1 - FOUL, 0.05, z1 - z0);
    for (let x = FOUL + 3; x < x1 - 1; x += 4) for (let z = z0 + 2.4; z < z1 - 1; z += 4) k.can(x, h - 0.165, z, 0.14, 0xffe8d0);
    for (const s of [-1, 1]) k.at((FOUL + x1) / 2, 0, s < 0 ? z0 + 0.42 : z1 - 0.42, s < 0 ? 0 : Math.PI, () => { for (const y of [2.9, 3.14]) k.box(glowMat(), y > 3 ? PINK : CYAN, 0, y + 1, 0.04, x1 - FOUL - 1, 0.04, 0.04); });
    // the wall with the way back to the casino
    for (const [a, c] of [[z0 + 0.1, TO_LANES.z - TO_LANES.half], [TO_LANES.z + TO_LANES.half, z1 - 0.1]] as const) { k.box(vcMat(0.75), 0x3a2a52, x1 - 0.1, h / 2, (a + c) / 2, 0.3, h, c - a); k.box(vcMat(0.5), 0x241a38, x1 - 0.27, 0.5, (a + c) / 2, 0.06, 1, c - a); k.at(x1 - 0.26, 0, (a + c) / 2, -Math.PI / 2, () => { for (const u of [-3.6, 0, 3.6]) tv(k, sheet, scores[Math.abs(u) > 1 ? 1 : 2], u, 2.5, 0.04, 2.4, 0); }); }
    k.box(vcMat(0.75), 0x3a2a52, x1 - 0.1, (4.4 + h) / 2, TO_LANES.z, 0.3, h - 4.4, TO_LANES.half * 2); sheet.quad(k, shoes, x1 - 0.27, 4.78, TO_LANES.z, 4.4, 0.66, -Math.PI / 2);
    for (const s of [-1, 1]) k.box(vcMat(0.5), 0x160e24, x1 - 0.1, 2.2, TO_LANES.z + s * (TO_LANES.half + 0.16), 0.5, 4.4, 0.3);
  });
  for (const [a, c] of [[z0, TO_LANES.z - TO_LANES.half], [TO_LANES.z + TO_LANES.half, z1]] as const) b.collider(x1 - 0.3, x1, a, c, 0, h, true);
  // ---- at the head of every pair a curved bench and a low table; racks of balls behind
  for (let p = 0; p < PAIRS; p++) {
    const [x, z] = [APPROACH + 2.3, z0 + 0.4 + (p + 0.5) * pitch];
    f.lowTable(x, z, 0xe8e0f0, 0x3a3444);
    for (const [n, [u, v]] of [[-0.3, -1.3], [1.1, -1.1], [1.1, 1.1], [-0.3, 1.3]].entries()) f.chair(x + u, z + v, Math.atan2(-u, -v), n % 2 ? 0x2a7a9a : 0xc8448c, 0x2a2238, (p * 3 + n * 5) % 7 === 0);
  }
  for (const z of [z0 + 8, TO_LANES.z + 9, z1 - 4.6]) f.solid(APPROACH + 5.7, APPROACH + 6.3, z - 1.3, z + 1.3, 1.2, (k) => {
    const x = APPROACH + 6;
    for (const s of [-1, 1]) k.box(vcMat(0.5), 0x2a2238, x, 0.6, z + s * 1.26, 0.56, 1.2, 0.08);
    for (let r = 0; r < 3; r++) { k.box(vcMat(0.5), 0x4a3c66, x, 0.2 + r * 0.38, z, 0.5, 0.05, 2.5); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.106, 7, 5), vcMat(0.12, 0.1), BALLS[(i * 5 + r * 3 + (s > 0 ? 2 : 0) + Math.round(-z)) % 8], x + s * 0.125, 0.33 + r * 0.38, z - 1.04 + i * 0.26); }
  });
  const side = x1 - 6.2;
  f.food(side, z1 - 1.06, Math.PI, 9.4, 3.6, 0x2a6a9a, { text: 'SHOES & LANES', fg: '#ffffff', bg: '#1f4f86', sub: 'ANY SIZE  •  ANY NUMBER OF FEET' }, 'santafe-shoes', 'Shoes & Lanes (Santa Fe Lanes)', 'rental shoes, two pair, a retired pin, a six pound ball', 0xe0d0ff, [0xe04ab8, 0x2a6a9a], { shirt: 0xf4f0f8, vest: 0xb0348c });
  f.food(side, z0 + 1.06, 0, 9.4, 3.6, 0xa82e7c, { text: 'KEGLERS GRILL', fg: '#ffe6f8', bg: '#8c2468', sub: 'FIFTEEN YARDS FROM THE FOUL LINE' }, 'santafe-keglers', 'Keglers Grill (Santa Fe Lanes)', 'three sliders, a chili dog, tater tots, a pitcher', 0xffd9e8, [0xd8a050, 0x8a3a1e], { shirt: 0xf4f0f8, vest: 0x8c2468 });
  for (const [i, [x, z]] of ([[side - 2.6, z0 + 5], [side + 1.4, z0 + 5], [side - 0.6, z0 + 8.4]] as const).entries()) patioTable(f, x, z, 0xe8e0f0, i % 2 ? 0x2a7a9a : 0xc8448c, 0x2a2238, 1 + (i % 2));
  // anywhere along the lanes: he bowls
  b.shopSpots.push({ kind: 'bowling', position: new THREE.Vector3(FOUL + 1.2, 0, z0 + 1.6), end: new THREE.Vector3(FOUL + 1.2, 0, z1 - 1.6), radius: 2, label: 'Santa Fe Lanes', hint: 'bowl a frame ($8, strike pays $40)' });
  idlers(f, [[FOUL + 1.6, z0 + 0.4 + 1.5 * pitch, -Math.PI / 2, 0xe8a02a], [FOUL + 1.9, z0 + 0.4 + 5.75 * pitch, -Math.PI / 2, 0x2a5ad8], [side - 1.6, z1 - 3.8, 0.1, 0x8a3ad8]]);
  f.finish('santafe-lanes', gateOf(x0, x1, z0, z1, h, [{ side: 'east', at: TO_LANES.z, width: TO_LANES.half * 2 }]));
}
