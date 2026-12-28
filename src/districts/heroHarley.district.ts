// Las Vegas Harley-Davidson by the Welcome sign, after photographs. Numbers: harleyPlan.ts. The bikes out front are Lou's to take.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { BLOCK_FONT, HAND_FONT, NARROW_FONT, SANS_FONT, words } from './boneyardKit.ts';
import { flagpole, raised } from './civicKit.ts';
import { showCars } from './exhibitCars.ts';
import { BIKES, HARLEY as W, PALMS } from './harleyPlan.ts';
import { Frame, Kit, box, hangCell, local, plate, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders } from './heroNynyKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { fill, type } from './placeKit.ts';
import { DATE, FAN, SHRUB, plant } from './plantingKit.ts';
import { plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const O = W.origin;
const [GRAY, SEAM, WHITE, BLACK, ORANGE, STEEL] = [0xb3b9be, 0x969da3, 0xe9ebec, 0x17181b, 0xe2611c, 0x2b3037];
/** Looking at the store from the Strip: u runs south. */
const west = (x: number, z: number): Frame => new Frame(x - O.x, z - O.z, -Math.PI / 2);
const FRONT = west(W.front.x, W.front.z);
const WALL = west(W.wall.x, W.wall.z);
const STRIPES = west(W.stripes.x, W.stripes.z);
const EAST = new Frame(132.6 - O.x, 3515 - O.z, Math.PI / 2);

/** The bar and shield: the shield's outline for a bar one wide, from the right, round by the top. */
const HALF: readonly P2[] = [[0.31, -0.1], [0.31, 0.1], [0.285, 0.17], [0.33, 0.28], [0.21, 0.295], [0.1, 0.335], [0, 0.39]];
const FOOT: readonly P2[] = [[0, -0.42], [0.1, -0.375], [0.2, -0.31], [0.28, -0.22]];
const OUTLINE: readonly P2[] = [...HALF, ...HALF.slice(0, 6).reverse().map(([x, y]): P2 => [-x, y]), ...FOOT.slice(1).reverse().map(([x, y]): P2 => [-x, y]), ...FOOT];

function shield(k: Kit, F: Frame, u: number, y: number, v: number, w: number): void {
  const at = (s: number, q = s): P2[] => OUTLINE.map(([a, c]): P2 => [u + a * w * s, y + c * w * q]);
  const bar = (a: number, c: number): P2[] => [[u + (a * w) / 2, y - (c * w) / 2], [u + (a * w) / 2, y + (c * w) / 2], [u - (a * w) / 2, y + (c * w) / 2], [u - (a * w) / 2, y - (c * w) / 2]];
  const d = Math.max(0.12, w * 0.055);
  plate(k.plain, F, at(1.06), v + d, BLACK, d, BLACK);
  plate(k.lamp, F, at(1), v + d + 0.012, ORANGE, 0, ORANGE, false);
  plate(k.plain, F, at(0.91, 0.92), v + d + 0.024, BLACK, 0, BLACK, false);
  plate(k.plain, F, bar(1.04, 0.225), v + d * 2, BLACK, d, BLACK);
  plate(k.lamp, F, bar(1, 0.19), v + d * 2 + 0.012, ORANGE, 0, ORANGE, false);
  plate(k.plain, F, bar(0.968, 0.162), v + d * 2 + 0.024, BLACK, 0, BLACK, false);
  raised(k, F, words('HARLEY-DAVIDSON', NARROW_FONT, w * 0.9, w * 0.105), u, y, v + d * 2 + 0.024, 0.03, 0xfff8ea, 0x8a8f94);
  raised(k, F, words('MOTOR', NARROW_FONT, w * 0.4, w * 0.12), u, y + w * 0.185, v + d + 0.024, 0.03, ORANGE, 0x8d3a10);
  raised(k, F, words('CYCLES', NARROW_FONT, w * 0.38, w * 0.12), u, y - w * 0.195, v + d + 0.024, 0.03, ORANGE, 0x8d3a10);
}

/** The board in the shape of the sign across the road. */
function badge(k: Kit, F: Frame, u: number, y: number): void {
  const at = (s: number): P2[] => ([[3.3, 0.5], [3.05, 1.15], [2.4, 1.4], [-2.4, 1.4], [-3.05, 1.15], [-3.3, 0.5], [-3.05, -0.1], [0, -1.9], [3.05, -0.1]] as const).map(([a, c]): P2 => [u + a * s, y + c * s]);
  plate(k.plain, F, at(1.08), 0.34, 0xe9b81c, 0.34, 0xb98d12);
  plate(k.plain, F, at(1), 0.36, 0xf3eee0, 0, 0xf3eee0, false);
  const ring = at(1.04);
  for (let i = 0; i < ring.length; i++) {
    const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.32));
    for (let j = 0; j < n; j++) box(k.lamp, F, p[0] + ((q[0] - p[0]) * j) / n - 0.05, p[0] + ((q[0] - p[0]) * j) / n + 0.05, p[1] + ((q[1] - p[1]) * j) / n - 0.05, p[1] + ((q[1] - p[1]) * j) / n + 0.05, 0.34, 0.42, 0xfff0b0);
  }
  raised(k, F, words('to Fabulous', HAND_FONT, 2, 0.42), u - 0.3, y + 1, 0.37, 0.04, 0x2b4c9b, 0x1d3368, k.plain);
  raised(k, F, words('LAS VEGAS', SANS_FONT, 4.4, 0.66), u, y + 0.38, 0.37, 0.06, 0xd0271f, 0x8f1a14);
  raised(k, F, words('HARLEY-DAVIDSON', NARROW_FONT, 4.5, 0.5), u, y - 0.32, 0.37, 0.06, 0x22252a, 0x101215, k.plain);
  raised(k, F, words('NEVADA', SANS_FONT, 1.5, 0.28), u, y - 0.92, 0.37, 0.04, 0x22252a, 0x101215, k.plain);
  for (const [i, c] of [...'WELCOME'].entries()) {
    const [a, h] = [u - 2.55 + i * 0.85, y + 1.85 - Math.abs(i - 3) * 0.05];
    const disc = (r: number): P2[] => Array.from({ length: 18 }, (_, j): P2 => [a + Math.cos((j / 18) * Math.PI * 2) * r, h + Math.sin((j / 18) * Math.PI * 2) * r]);
    plate(k.plain, F, disc(0.44), 0.44, 0xc9ccd0, 0.44, 0x8d9298);
    plate(k.plain, F, disc(0.38), 0.455, 0xf6f2e6, 0, 0xf6f2e6, false);
    raised(k, F, words(c, SANS_FONT, c === 'W' || c === 'M' ? 0.48 : 0.36, 0.46), a, h, 0.46, 0.04, 0xd0271f, 0x8f1a14);
  }
  // the red star over it
  const star: P2[] = Array.from({ length: 16 }, (_, j): P2 => { const [t, r] = [(j / 16) * Math.PI * 2, j % 2 ? 0.24 : j % 4 ? 0.66 : 0.98]; return [u - 1.2 + Math.cos(t) * r, y + 3.1 + Math.sin(t) * r]; });
  plate(k.lamp, F, star, 0.5, 0xe23a22, 0.14, 0xa32614);
  box(k.metal, F, u - 1.26, u - 1.14, y + 1.9, y + 3, 0.2, 0.3, 0x8d9298);
}

/** A panelled wall's seams. */
function seams(f: Faces, F: Frame, half: number, top: number, wide: number): void {
  for (const y of [2.6, 5.1, 7.7]) box(f, F, -half, half, y - 0.02, y + 0.02, 0, 0.012, SEAM, false);
  for (let u = -half + wide; u < half - 1; u += wide) box(f, F, u - 0.02, u + 0.02, 0, top, 0, 0.012, SEAM, false);
}

function* hall(b: DistrictBuilder, k: Kit): Generator<string> {
  const f = new Faces();
  const store = local(W.store, O);
  const H = W.top;
  f.prism(store, 0, H, GRAY, false, 0xd3d5d4);
  belt(f, store, H - 0.12, H + 0.35, 0.05, 0xc3c8cc);
  footprintColliders(b, store, 0, H);
  seams(f, WALL, W.wall.half, H, 6.3);
  yield 'harley hall';
  // the gray wall: the number, the badge, the shield, and the punched steel screen before the side door
  raised(k, WALL, words('5191', SANS_FONT, 1.5, 0.5), -11.2, 8.7, 0, 0.05, 0x1d2024, 0x1d2024, k.plain);
  badge(k, WALL, -5.4, 6.5);
  shield(k, WALL, -5.4, 2.9, 0, 2.9);
  const screen = k.art.cell(240, 80, (g, w, h, dark) => { fill(g, dark ? '#4a4d50' : '#a2a7a9', 0, 0, w, h); for (let y = 3; y < h; y += 5) for (let x = 3 + (y % 2) * 2; x < w; x += 5) fill(g, dark ? '#2e3032' : '#7c8184', x, y, 2, 2); for (let x = 0; x < w; x += 40) fill(g, dark ? '#36393b' : '#83888b', x, 0, 1, h); });
  hangCell(k.art, screen, WALL, 6.2, 0.75, 9.4, 3.1, 0.9);
  box(k.metal, WALL, 1.5, 10.9, 0.75, 3.85, 0.84, 0.88, 0x9da2a5);
  for (const u of [1.8, 4.8, 7.8, 10.6]) box(k.metal, WALL, u - 0.05, u + 0.05, 0, 0.8, 0.8, 0.9, 0x5a5f63);
  solid(b, WALL, 1.5, 10.9, 0.78, 0.92, 0, 3.85);
  // three planters and a bin along it
  for (const u of [-11.5, -8.6]) { box(f, WALL, u - 1, u + 1, 0, 0.95, 0.5, 1.3, 0x3a3f45); solid(b, WALL, u - 1, u + 1, 0.5, 1.3, 0, 0.95); }
  // the back, on the yard: windows in twos, the name in red, the badge of the riding school
  const pane = k.art.cell(120, 60, (g, w, h, dark) => { fill(g, dark ? '#8e7a52' : '#26323b', 0, 0, w, h); for (let i = 1; i < 4; i++) fill(g, '#101417', (w * i) / 4 - 1, 0, 3, h); fill(g, '#101417', 0, h / 2 - 1, w, 3); });
  for (const u of [-16, 3, 8.6, 14.2]) hangCell(k.art, pane, EAST, u, 6.1, 4, 1.7, 0.03);
  raised(k, EAST, words('LAS VEGAS HARLEY-DAVIDSON', BLOCK_FONT, 19, 0.95), -2, 9, 0.06, 0.12, 0xc3241c, 0x7f1611);
  yield 'harley walls';
  for (const [x, z, w, h, d] of [[92, 3505, 6, 1.8, 3], [104, 3498, 5, 1.5, 3], [115, 3512, 6, 1.8, 3.4], [96, 3530, 4.4, 1.4, 2.6], [118, 3532, 5, 1.7, 3]] as const) f.box(x - O.x, H + h / 2, z - O.z, w, h, d, 0, 0x9ea3a6);
  yield* entrance(b, k, f);
  yield* rechargeZone(b, k, f);
  f.mesh(b, washed(b, { roughness: 0.85, vertexColors: true }, 0.14));
  yield 'harley shell';
}

function* entrance(b: DistrictBuilder, k: Kit, f: Faces): Generator<string> {
  const { half, pillars } = W.front;
  const wall = k.art.cell(170, 280, (g, w, h, dark) => {
    fill(g, dark ? '#e0b878' : '#2b3a45', 0, 0, w, h);
    if (dark) { fill(g, '#7a4a24', 0, h * 0.72, w, h * 0.28); for (let i = 0; i < 6; i++) fill(g, ['#1c1a18', '#8e1219', '#1c1a18', '#c96a24', '#2a2d33', '#1c1a18'][i], w * (0.06 + i * 0.16), h * 0.78, w * 0.1, h * 0.16); }
    else { const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, 'rgba(160,190,205,0.5)'); s.addColorStop(0.5, 'rgba(60,80,92,0.1)'); s.addColorStop(1, 'rgba(120,150,165,0.35)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }
    for (let i = 0; i <= 3; i++) fill(g, '#14171a', (w * i) / 3 - 2, 0, 4, h);
    for (let i = 0; i <= 5; i++) fill(g, '#14171a', 0, (h * i) / 5 - 2, w, 4);
    fill(g, '#8d9499', 0, h * 0.4 - 7, w, 14);
  });
  for (let i = 0; i < 6; i++) hangCell(k.art, wall, FRONT, -half + (half / 3) * (i + 0.5), 0.02, half / 3, 8.7, 0.04);
  const doors = k.art.cell(230, 130, (g, w, h, dark) => {
    fill(g, '#eef0f0', 0, 0, w, h);
    for (let i = 0; i < 4; i++) { fill(g, dark ? '#f2cf90' : '#33434d', w * (0.02 + i * 0.245), h * 0.05, w * 0.225, h * 0.95); fill(g, '#eef0f0', w * (0.02 + i * 0.245), h * 0.24, w * 0.225, 4); fill(g, '#1a1d20', w * (i % 2 ? 0.035 + i * 0.245 : 0.225 + i * 0.245), h * 0.52, 4, h * 0.2); }
  });
  hangCell(k.art, doors, FRONT, 3.4, 0.03, 5.4, 3, 0.1);
  // the upper hall over the glass, and its band of windows
  box(f, FRONT, -half, half, W.top - 0.2, 12.4, -11, 0, 0x8f969b);
  box(f, FRONT, -half + 0.5, half - 0.5, 10.7, 12.1, 0, 0.05, 0x20262b, false);
  // three roofs, each over the last, their edges ribbed white
  for (const [u0, u1, v1, y, t] of [[-half, 8.4, 7.4, 8.9, 0.5], [-half, 9, 6.2, 10.35, 0.5], [-half - 1.6, half + 1.6, 9.2, 12.4, 0.75]] as const) {
    box(f, FRONT, u0, u1, y, y + t, y > 12 ? -12.6 : 0, v1, WHITE);
    box(f, FRONT, u0 + 0.2, u1 - 0.2, y - 0.05, y, 0.1, v1 - 0.25, 0x70777d);
    for (let u = u0 + 0.6; u < u1; u += 1.2) box(f, FRONT, u - 0.03, u + 0.03, y + 0.04, y + t - 0.04, v1, v1 + 0.02, 0xbfc4c7, false);
  }
  for (const u of [-14.4, -8.6, -2.8, 7.6]) { box(k.metal, FRONT, u - 0.16, u + 0.16, 0, 12.4, pillars - 0.16, pillars + 0.16, STEEL); solid(b, FRONT, u - 0.18, u + 0.18, pillars - 0.18, pillars + 0.18, 0, 12.4); }
  yield 'harley roofs';
  // the louvres at the corner, the shield on its pale board
  const L0 = 8.2;
  for (let y = 3.7; y < 12.3; y += 0.42) box(k.metal, FRONT, L0, half + 0.6, y, y + 0.09, pillars, pillars + 0.14, 0x8a9197);
  for (const u of [L0, half + 0.6]) { box(k.metal, FRONT, u - 0.12, u + 0.12, 0, 12.4, pillars - 0.1, pillars + 0.16, STEEL); solid(b, FRONT, u - 0.14, u + 0.14, pillars - 0.14, pillars + 0.18, 0, 12.4); }
  for (let y = 3.7; y < 12.3; y += 0.42) box(k.metal, FRONT, half + 0.52, half + 0.64, y, y + 0.09, 0.4, pillars, 0x8a9197);
  box(f, FRONT, 9.6, 14.6, 4.3, 8.6, pillars + 0.14, pillars + 0.24, 0xa4abb0);
  shield(k, FRONT, 12.1, 6.45, pillars + 0.24, 4.5);
  const rental = k.art.cell(200, 74, (g, w, h) => { fill(g, '#d8761e', 0, 0, w, h); fill(g, '#5b3a22', 0, h * 0.62, w, h * 0.38); g.fillStyle = '#8e4a1c'; g.beginPath(); g.moveTo(0, h * 0.62); g.lineTo(w * 0.3, h * 0.3); g.lineTo(w * 0.52, h * 0.55); g.lineTo(w * 0.8, h * 0.22); g.lineTo(w, h * 0.62); g.fill(); type(g, 'RENT A HARLEY', w / 2, h * 0.3, w * 0.8, h * 0.3, { color: '#ffffff' }); type(g, 'RED ROCK  •  HOOVER DAM', w / 2, h * 0.82, w * 0.8, h * 0.18, { color: '#ffe2b0' }); });
  hangCell(k.art, rental, FRONT, 12.1, 2.2, 4.4, 1.6, pillars + 0.2);
  box(f, FRONT, 9.8, 14.4, 2.1, 3.9, pillars + 0.02, pillars + 0.16, 0x33383d);
  // a low wall and a bed at the foot of the louvres
  box(f, FRONT, L0 + 0.4, half + 0.4, 0, 0.55, pillars + 0.5, pillars + 2.1, 0x9aa0a4);
  solid(b, FRONT, L0 + 0.4, half + 0.4, pillars + 0.5, pillars + 2.1, 0, 0.55);
  for (const u of [-11.5, -5.7, 0, 5]) k.lamp.box(...FRONT.p(u, 8.83, 3.8), 0.7, 0.05, 0.7, 0, 0xffedc8);
  for (const u of [-9, 3]) b.light(0xffdfae, 16, 20, ...FRONT.p(u, 7.6, 3.4), 0.1);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(...FRONT.p(3.4, 0, 1.5)), radius: 2.6, label: 'Las Vegas Harley-Davidson', hint: 'tees, poker chips, and a bike for your birthday', catalog: 'street-harley' });
  yield 'harley front';
}

/** Red, orange, sand and straw, in courses of every width. */
const COURSES = [0xb5322a, 0xe08a3c, 0xf0d9a4, 0xc94a2e, 0xe7b04e, 0xf3e6c6, 0xa82a2c, 0xdc7436, 0xefcf86, 0xbf3b2c, 0xe9a24a, 0xf4e2bb, 0xcf5a30, 0xb02d2a] as const;

function* rechargeZone(b: DistrictBuilder, k: Kit, f: Faces): Generator<string> {
  const ring = local(W.zoneHall, O);
  const H = W.zoneTop;
  f.prism(ring, 0, H, 0xc6b79c, false, 0xd3d5d4);
  belt(f, ring, H - 0.1, H + 0.3, 0.05, 0xb9aa90);
  footprintColliders(b, ring, 0, H);
  const half = W.stripes.half;
  const SOUTH = new Frame(74 + 12 - O.x, 3569.55 - O.z, 0);
  for (const [F, h] of [[STRIPES, half], [SOUTH, 12]] as const) {
    let y = 0.02;
    for (let i = 0; y < H - 0.1; i++) {
      const t = [0.34, 0.5, 0.22, 0.62, 0.3, 0.42, 0.26][(i * 3) % 7];
      const top = Math.min(H - 0.1, y + t);
      box(f, F, -h, h, y, top, 0, 0.03, COURSES[(i * 5) % COURSES.length], false);
      y = top;
    }
    for (let u = -h + 6.2; u < h - 1; u += 6.2) box(f, F, u - 0.02, u + 0.02, 0, H - 0.1, 0.03, 0.04, 0x8f5a3c, false);
  }
  yield 'recharge zone stripes';
  const u = 3.6;
  const shop = k.art.cell(300, 130, (g, w, h, dark) => {
    fill(g, '#15171a', 0, 0, w, h);
    for (let i = 0; i < 4; i++) { fill(g, dark ? '#f7e2b4' : '#3a4a52', w * (0.02 + i * 0.245), h * 0.05, w * 0.225, h * 0.95); }
    if (dark) for (let i = 0; i < 26; i++) fill(g, ['#c8322a', '#2f66b0', '#e2a12c', '#3a8a4a'][i % 4], w * (0.03 + ((i * 0.151) % 0.94)), h * (0.42 + (i % 3) * 0.16), w * 0.03, h * 0.1);
    for (const i of [1, 2]) { fill(g, '#e9ebec', w * (0.02 + i * 0.245), h * 0.05, 4, h); fill(g, '#e9ebec', w * (0.245 + i * 0.245) - 4, h * 0.05, 4, h); fill(g, '#e9ebec', w * (0.02 + i * 0.245), h * 0.22, w * 0.225, 4); }
  });
  hangCell(k.art, shop, STRIPES, u, 0.03, 7, 3, 0.06);
  box(f, STRIPES, u - 4, u + 4, 3.1, 3.3, 0, 1.6, 0x26292d);
  const board = k.art.cell(260, 104, (g, w, h) => {
    fill(g, '#141518', 0, 0, w, h); g.strokeStyle = '#e2611c'; g.lineWidth = 5; g.strokeRect(4, 4, w - 8, h - 8);
    type(g, 'RECHARGE ZONE', w / 2, h * 0.26, w * 0.84, h * 0.32, { color: '#f08a24' });
    for (let i = 0; i < 26; i++) for (const r of [0, 1]) fill(g, (i + r) % 2 ? '#f4f4f0' : '#141518', w * 0.08 + i * w * 0.0323, h * (0.45 + r * 0.07), w * 0.0323, h * 0.07);
    type(g, 'DRINKS • SNACKS • DEVICE CHARGING', w / 2, h * 0.7, w * 0.84, h * 0.13, { color: '#ffffff' });
    type(g, 'FREE WIFI • ATM', w / 2, h * 0.87, w * 0.5, h * 0.12, { color: '#ffffff' });
  });
  hangCell(k.art, board, STRIPES, u, 3.75, 4.6, 1.85, 0.2);
  box(f, STRIPES, u - 2.35, u + 2.35, 3.7, 5.65, 0.02, 0.18, 0x101114);
  // two big black planters, as before the wall
  for (const at of [-8.6, -3.2]) { const [x, z] = STRIPES.g(at, 1.6); f.post(x, z, 0.85, 0, 1.05, 0x232629, 16); b.collider(x - 0.8, x + 0.8, z - 0.8, z + 0.8, 0, 1.05); }
  b.light(0xffe6b8, 12, 14, ...STRIPES.p(u, 2.9, 2.2), 0.1);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(...STRIPES.p(u, 0, 1.4)), radius: 2.5, label: 'Recharge Zone', hint: 'cold drinks, snacks, smokes, and a plug', catalog: 'rz-store' });
  yield 'recharge zone';
}

function* street(b: DistrictBuilder, k: Kit): Generator<string> {
  const f = new Faces();
  // the letters: as tall as a man, white, on a steel rail in the gravel
  const L = W.letters;
  const F = west(L.x, L.z);
  box(f, F, -L.long / 2 - 0.6, L.long / 2 + 0.6, 0, 0.16, -0.75, 0.75, 0xb9b6ae);
  box(f, F, -L.long / 2 - 0.6, L.long / 2 + 0.6, 0.16, 0.22, 0.52, 0.62, 0x5a4034);
  const text = words('LAS VEGAS HARLEY-DAVIDSON', BLOCK_FONT, L.long, L.tall);
  raised(k, F, text, 0, 0.16 + L.tall / 2, -L.deep / 2, L.deep, 0xf3f3f0, 0xdfe0dd, k.plain);
  // (and their backs)
  for (const { pts, tris } of text.parts) for (const t of tris) { const [p, q, r] = t.map((i) => F.p(pts[i][0], 0.16 + L.tall / 2 + pts[i][1], -L.deep / 2)); k.plain.tri(p, r, q, 0xe6e7e4); }
  solid(b, F, -L.long / 2, L.long / 2, -L.deep / 2, L.deep / 2, 0, L.tall + 0.16);
  yield 'harley letters';
  // the sign on two poles, one face to each way along the Strip, the arrow to the Recharge Zone between them
  const S = W.sign;
  for (const s of [-1, 1]) {
    const [x, z] = [S.x + s * S.apart - O.x, S.z - O.z];
    f.post(x, z, 0.5, 0, 3.4, STEEL, 18); f.post(x, z, 0.44, 3.4, 7.2, STEEL, 18); f.post(x, z, 0.36, 7.2, S.y + 2, STEEL, 18);
    b.collider(x - 0.48, x + 0.48, z - 0.48, z + 0.48, 0, S.y + 2);
  }
  for (const yaw of [0, Math.PI]) {
    const N = new Frame(S.x - O.x, S.z - O.z, yaw);
    shield(k, N, 0, S.y + 3.5, 0.02, S.wide);
    // (the store is to the east: right of somebody looking north, left of somebody looking south)
    const e = yaw === 0 ? 1 : -1;
    const arrow: P2[] = [[-1.7, 4.7], [1.1, 4.7], [1.1, 4.2], [1.95, 5.35], [1.1, 6.5], [1.1, 6], [-1.7, 6]].map(([u, y]): P2 => [u * e, y]);
    if (e < 0) arrow.reverse();
    plate(k.plain, N, arrow, 0.16, ORANGE, 0.14, 0xa8440f, false);
    plate(k.plain, N, arrow.map(([u, y]): P2 => [u * 0.94, 5.35 + (y - 5.35) * 0.88]), 0.172, 0x141518, 0, 0x141518, false);
    raised(k, N, words('RECHARGE ZONE', NARROW_FONT, 2.5, 0.4), -0.3 * e, 5.62, 0.172, 0.02, 0xf08a24, 0x8d4a10);
    raised(k, N, words('DRINKS • SNACKS', NARROW_FONT, 2.3, 0.24), -0.3 * e, 5.1, 0.172, 0.02, 0xf6f6f2, 0x8a8d90);
  }
  yield 'harley pole sign';
  const flags = west(W.flags[0][0], W.flags[0][1]);
  flagpole(k, flags, 0, 0, 0, 10.4, 2.3);
  b.collider(W.flags[0][0] - O.x - 0.1, W.flags[0][0] - O.x + 0.1, W.flags[0][1] - O.z - 0.1, W.flags[0][1] - O.z + 0.1, 0, 10);
  f.mesh(b, washed(b, { roughness: 0.8, vertexColors: true }, 0.16));
  yield 'harley street';
}

function* harley(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  // the walk along the Strip and the court before the store in concrete, terracotta slabs at the glass front
  plazaFloors(b, [[[11.3, 3484], [16.6, 3484], [16.6, 3567.4], [11.3, 3567.4]], [[63.9, 3486], [70.4, 3486], [70.4, 3512.6], [63.9, 3512.6]], [[63.9, 3546], [74.2, 3546], [74.2, 3570], [63.9, 3570]]], { base: '#c9c4ba', joint: '#aaa59b', along: [0, 1], slabs: 4, metres: 7.2 }, 0.03);
  plazaFloors(b, [[[63.9, 3512.6], [73.6, 3512.6], [73.6, 3546], [63.9, 3546]]], { base: '#b0705a', joint: '#95604c', along: [0, 1], slabs: 8, metres: 6.4, pattern: 'running' }, 0.03);
  yield 'harley court';
  yield* hall(b, k);
  yield* street(b, k);
  yield* showCars(b, O, BIKES, 170);
  const list: number[] = [];
  for (const [x, z, h, sort] of PALMS) list.push(sort === 'fan' ? FAN : DATE, x, z, h);
  for (let i = 0; i < 16; i++) list.push(SHRUB, 20.2 + (i % 2) * 0.7, 3503 + i * 2.4, 0.55 + (i % 3) * 0.12);
  for (let i = 0; i < 6; i++) list.push(SHRUB, 67.3, 3538 + i * 1, 0.42 + (i % 2) * 0.1);
  yield* plant(b, list, O, blocked);
  standers(b, `${W.id}-riders`, [
    { x: 67.4 - O.x, y: 0.03, z: 3494 - O.z, yaw: 0.3, pose: 'talk' }, { x: 67.6 - O.x, y: 0.03, z: 3495.3 - O.z, yaw: Math.PI + 0.2, pose: 'talk' },
    { x: 67.6 - O.x, y: 0.03, z: 3526.6 - O.z, yaw: -0.4, pose: 'talk' }, { x: 67.1 - O.x, y: 0.03, z: 3528 - O.z, yaw: Math.PI - 0.4, pose: 'talk' },
  ]);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => clear.blocks(x, z, r);
  return raiseDistrict(tidy, { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 600, paving: null, estimate: { vertices: 43000, geometryMB: 3, canvasMB: 12 }, pieces: [(b: DistrictBuilder) => harley(b, blocked)] });
}
