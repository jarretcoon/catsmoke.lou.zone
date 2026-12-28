// Viva Las Arepas: the white corner with its dancing arepa and orange letters over a railed patio, and the row of small shops under the long canopy next to it.
// After photographs; numbers in arepasPlan.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/realShopCatalogs.ts';
import { sideCatalog } from '../world/sideShopCatalogs.ts';
import { AREPAS } from './arepasPlan.ts';
import type { P } from './arepasPlan.ts';
import { BLOCK_FONT, SANS_FONT, words } from './boneyardKit.ts';
import { raised, shade } from './civicKit.ts';
import { Frame, Kit, box, hangCell, local, sheetOf, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { HEAVY, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { rack } from './shopGoods.ts';
import type { Goods } from './shopGoods.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';
import { clockwise } from './towerGlass.ts';

const O = AREPAS.origin;
const [WHITE, CLAY, STUCCO, IRON, CANVAS] = [0xe6ebe4, 0xb06a48, 0xc9b79c, 0x2c2a28, 0xd9cbb6];
/** A front from its left end to its right end as one stands before it: `u` along it, `v` toward the reader. */
function front([l, r]: readonly [P, P]): [Frame, number] {
  return [new Frame((l[0] + r[0]) / 2 - O.x, (l[1] + r[1]) / 2 - O.z, Math.atan2(l[1] - r[1], r[0] - l[0])), Math.hypot(r[0] - l[0], r[1] - l[1])];
}

/** The arepa herself: a round corn cake under a hat, a red mouth, a sash of the flag, boots; cut out with a white rim (what is left unpainted is cut away). */
const lady: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const rim = dark ? '#fbfff6' : '#f4f6f0';
  const line = (pts: readonly (readonly [number, number])[], c: string, k: number): void => { g.beginPath(); for (const [x, y] of pts) g.lineTo(x * w, y * h); g.strokeStyle = c; g.lineWidth = k * w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  for (const [pts, k] of [[[[0.42, 0.62], [0.4, 0.78], [0.3, 0.93], [0.24, 0.94]], 0.17], [[[0.58, 0.62], [0.62, 0.78], [0.6, 0.94], [0.7, 0.95]], 0.17], [[[0.24, 0.42], [0.08, 0.52], [0.2, 0.6]], 0.13], [[[0.76, 0.42], [0.94, 0.36], [0.92, 0.24]], 0.13]] as const) line(pts, rim, k);
  for (const [y, rx, ry] of [[0.36, 0.38, 0.265], [0.17, 0.47, 0.08], [0.1, 0.22, 0.09]] as const) { g.beginPath(); g.ellipse(w * 0.5, h * y, w * rx, h * ry, 0, 0, Math.PI * 2); g.fillStyle = rim; g.fill(); }
  line([[0.42, 0.62], [0.4, 0.78], [0.3, 0.93], [0.24, 0.94]], '#8a1020', 0.08);
  line([[0.58, 0.62], [0.62, 0.78], [0.6, 0.94], [0.7, 0.95]], '#8a1020', 0.08);
  line([[0.24, 0.42], [0.08, 0.52], [0.2, 0.6]], '#161616', 0.045);
  line([[0.76, 0.42], [0.95, 0.36], [0.92, 0.24]], '#161616', 0.045);
  g.beginPath(); g.ellipse(w * 0.5, h * 0.36, w * 0.33, h * 0.23, 0, 0, Math.PI * 2); g.fillStyle = '#f2e6c4'; g.fill(); g.strokeStyle = '#1a1512'; g.lineWidth = w * 0.025; g.stroke();
  for (const [x, y] of [[0.36, 0.24], [0.62, 0.22], [0.7, 0.42], [0.3, 0.44], [0.5, 0.2]] as const) disc(g, '#d9b878', w * x, h * y, w * 0.025);
  g.beginPath(); g.ellipse(w * 0.5, h * 0.17, w * 0.42, h * 0.045, -0.08, 0, Math.PI * 2); g.fillStyle = '#f0c838'; g.fill(); g.stroke();
  fill(g, '#f0c838', w * 0.34, h * 0.07, w * 0.32, h * 0.1);
  for (const x of [0.4, 0.61]) { g.beginPath(); g.ellipse(w * x, h * 0.32, w * 0.055, h * 0.028, 0, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill(); g.stroke(); disc(g, '#1a1512', w * x, h * 0.322, w * 0.026); }
  g.beginPath(); g.ellipse(w * 0.51, h * 0.43, w * 0.09, h * 0.026, 0, 0, Math.PI * 2); g.fillStyle = '#d8181e'; g.fill();
  for (const [i, c] of ['#f2c230', '#2446a8', '#d8181e'].entries()) line([[0.24, 0.5 + i * 0.022], [0.5, 0.585 + i * 0.022], [0.76, 0.5 + i * 0.022]], c, 0.035);
};
/** The glass behind the patio under orange boards: the yellow room, the counter, chickens turning over the fire. */
const room = (door: boolean): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#ffd98a' : '#8f7c50', 0, 0, w, h);
  fill(g, dark ? '#f2b23a' : '#a5833a', 0, h * 0.3, w, h * 0.3);
  for (let i = 0; i < 6; i++) { const x = w * (0.08 + i * 0.17); disc(g, dark ? '#fff6d8' : '#d8c690', x, h * 0.33, h * 0.02); fill(g, dark ? '#c8501c' : '#7a3a1c', x - h * 0.05, h * 0.45, h * 0.1, h * 0.07); disc(g, dark ? '#6a3418' : '#3a2214', x + h * 0.14, h * 0.56, h * 0.045); fill(g, ['#274a8a', '#a02430', '#2c2c30'][i % 3], x + h * 0.08, h * 0.6, h * 0.13, h * 0.2); }
  fill(g, dark ? '#7a4422' : '#4c2c18', 0, h * 0.74, w, h * 0.26);
  fill(g, '#d8601c', 0, 0, w, h * 0.22);
  const said = door ? ['¡Bienvenidos!', 'WELCOME!'] : ['POLLO ASADO A LA BRASA', 'JUICES', 'CAFÉ • COFFEE', 'AREPAS • EMPANADAS • RIBS'];
  if (door) { type(g, said[0], w / 2, h * 0.075, w * 0.7, h * 0.1, { font: 'italic 900 #px Georgia', color: '#1c1410' }); type(g, said[1], w / 2, h * 0.17, w * 0.5, h * 0.07, { font: HEAVY, color: '#ffffff' }); }
  else said.forEach((t, i) => type(g, t, w * (0.13 + i * 0.247), h * 0.115, w * 0.225, h * 0.11, { font: i % 2 ? '900 #px Arial' : 'italic 900 #px Georgia', color: i % 2 ? '#ffffff' : '#1c1410' }));
  const n = door ? 4 : 9;
  for (let i = 0; i <= n; i++) fill(g, '#3a3632', (w * i) / n - 3, h * 0.22, 6, h * 0.78);
  if (door) {
    fill(g, dark ? '#e8b860' : '#4a4030', w * 0.3, h * 0.26, w * 0.42, h * 0.74);
    for (const x of [0.3, 0.51, 0.72]) fill(g, '#c4c8c8', w * x - 5, h * 0.24, 10, h * 0.76);
    for (const x of [0.48, 0.54]) fill(g, '#8a8e90', w * x - 2, h * 0.52, 5, h * 0.2);
    type(g, '120', w * 0.405, h * 0.34, w * 0.1, h * 0.07, { font: HEAVY, color: '#ffffff' });
    for (const [i, c] of ['O', 'P', 'E', 'N'].entries()) type(g, c, w * 0.17, h * (0.36 + i * 0.11), w * 0.09, h * 0.09, { font: HEAVY, color: dark ? '#ff4a5a' : '#c83040' });
  }
};
/** One shop of the row: glass over a knee wall, its goods, a door with its hours. */
const shopGlass = (kinds: readonly Goods[], goods: readonly string[], light: string, say: string): Paint => (g, w, h, dark) => {
  fill(g, dark ? light : '#5e6260', 0, 0, w, h);
  rack(g, kinds, goods, w * 0.01, h * 0.27, w * 0.99, h * 0.87, dark, [w * 0.41, w * 0.59]);
  fill(g, dark ? '#4a3c30' : '#39332c', 0, h * 0.87, w, h * 0.13);
  for (let i = 0; i <= 5; i++) fill(g, '#2f3133', (w * i) / 5 - 4, 0, 8, h);
  fill(g, '#2f3133', 0, h * 0.24, w, 7);
  fill(g, dark ? light : '#494d4c', w * 0.42, h * 0.27, w * 0.16, h * 0.73);
  for (const x of [0.42, 0.58]) fill(g, '#d2d6d6', w * x - 4, h * 0.25, 8, h * 0.75);
  type(g, 'OPEN', w * 0.5, h * 0.4, w * 0.11, h * 0.07, { font: HEAVY, color: dark ? '#ff5040' : '#d8d2c4' });
  type(g, say, w * 0.5, h * 0.12, w * 0.8, h * 0.13, { font: '700 #px Arial', color: dark ? '#2a2018' : '#f0ece2' });
};
/** A mural on the wing: the desert at sundown, agaves, the tower far off. */
const mural: Paint = (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  for (const [q, c] of [[0, '#2b2a6a'], [0.35, '#a8407e'], [0.6, '#f0783c'], [0.72, '#ffd070']] as const) s.addColorStop(q, c);
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  disc(g, '#fff0b0', w * 0.62, h * 0.6, h * 0.16);
  for (const [k, c, y] of [[0, '#7a2f5c', 0.62], [1, '#4c2350', 0.72], [2, '#25173a', 0.84]] as const) { g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 12; i++) g.lineTo((w * i) / 12, h * (y + 0.06 * Math.sin(i * 1.9 + k * 2.1) + 0.03 * Math.sin(i * 4.3 + k))); g.lineTo(w, h); g.closePath(); g.fillStyle = c; g.fill(); }
  fill(g, '#25173a', w * 0.24, h * 0.3, w * 0.008, h * 0.5); fill(g, '#25173a', w * 0.226, h * 0.31, w * 0.036, h * 0.05);
  for (const x of [0.08, 0.4, 0.84]) for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(w * x, h); g.lineTo(w * x + i * h * 0.07 - h * 0.012, h * (0.74 + Math.abs(i) * 0.035)); g.lineTo(w * x + h * 0.02, h); g.closePath(); g.fillStyle = i % 2 ? '#2f7a5c' : '#3f9a6c'; g.fill(); }
  if (dark) fill(g, 'rgba(8,8,20,0.45)', 0, 0, w, h);
};

const sell = (b: DistrictBuilder, F: Frame, u: number, v: number, catalog: string, hint: string, label: string): void => {
  const [x, z] = F.g(u, v);
  b.shopSpots.push({ kind: 'store', catalog, hint, position: b.toWorld(x, 0, z), radius: 2.2, label });
};
const people = (F: Frame, list: readonly (readonly [u: number, v: number, turn: number, pose: Stander['pose'], y?: number])[]): Stander[] => list.map(([u, v, turn, pose, y = 0]) => { const [x, z] = F.g(u, v); return { x, y, z, yaw: F.yaw + turn, pose }; });

/** The pieces one plan of the corner is made of, in the district's own metres. */
export function outline(): { patio: Frame; shops: Frame; half: [number, number]; seam: number; white: P2[]; inside: P2[]; row: P2[] } {
  const [A, la] = front(AREPAS.patio);
  const [B, lb] = front(AREPAS.shops);
  const seam = -lb / 2 + AREPAS.past;
  const at = (i: number): P2 => [AREPAS.ring[i][0] - O.x, AREPAS.ring[i][1] - O.z];
  const [sw, nw] = [at(7), at(8)];
  const cut = B.g(seam, 0);
  const t = (cut[1] - sw[1]) / (nw[1] - sw[1]);
  const west: P2 = [sw[0] + (nw[0] - sw[0]) * t, cut[1]];
  const back = -AREPAS.back;
  return {
    patio: A, shops: B, half: [la / 2, lb / 2], seam,
    white: [west, sw, at(6), at(5), cut],
    inside: [west, sw, [A.g(-la / 2, back)[0], sw[1]], B.g(-lb / 2, back), B.g(seam, back)],
    row: [west, cut, at(4), at(3), at(2), at(1), at(0), nw],
  };
}

function* corner(b: DistrictBuilder, k: Kit, f: Faces): Generator<string> {
  const { patio: A, shops: B, half: [a, l], seam, white, inside } = outline();
  const { back, under, top } = AREPAS;
  f.prism(clockwise(inside), 0, under, WHITE);
  footprintColliders(b, clockwise(inside), 0, under);
  f.prism(clockwise(white), under, top, WHITE, true, 0xb9bdb6);
  belt(f, clockwise(white), top - 0.12, top + 0.1, 0.06, 0xf2f5f0);
  // the red floor under the roof, a tile's thickness up
  f.prism(clockwise([A.g(-a, -back), A.g(-a, 0.1), A.g(a, 0.1), B.g(seam, 0.1), B.g(seam, -back)]), 0, 0.04, 0x9a5238);
  hangCell(k.art, k.art.cell(760, 190, room(false)), A, 0.1, 0.04, a * 2 - 0.5, under - 0.06, -back + 0.32);
  hangCell(k.art, k.art.cell(330, 190, room(true)), B, -l + 3.2, 0.04, 5.4, under - 0.06, -back + 0.05);
  // tubes of light under the roof, the string of the corner post
  for (const v of [-0.7, -2]) for (let i = 0; i < 4; i++) box(k.lamp, A, -a + 1 + i * 3.1, -a + 3.2 + i * 3.1, under - 0.08, under - 0.02, v - 0.06, v + 0.06, 0xfff4d8);
  box(k.lamp, B, -l + 1.4, -l + 4.6, under - 0.08, under - 0.02, -1.1, -0.98, 0xfff4d8);
  yield 'arepas corner';
  // the awning on its posts, scallops along its edge
  const [u0, u1] = [-a - 0.3, a - 1.2];
  sheetOf(f, A, [u0, 2.7, 1.3], [u1, 2.7, 1.3], [u1, 3.75, 0.05], [u0, 3.75, 0.05], CANVAS);
  sheetOf(f, A, [u1, 2.69, 1.3], [u0, 2.69, 1.3], [u0, 3.74, 0.05], [u1, 3.74, 0.05], shade(CANVAS, 0.7));
  const n = Math.round((u1 - u0) / 0.42);
  for (let i = 0; i < n; i++) {
    const [p, q] = [u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n];
    const low = [[p, 2.5], [(p + q) / 2, 2.4], [q, 2.5]] as const;
    for (const s of [1, -1]) for (const j of [0, 1]) { const [e, g] = s > 0 ? [low[j], low[j + 1]] : [low[j + 1], low[j]]; sheetOf(f, A, [e[0], e[1], 1.3 + s * 0.005], [g[0], g[1], 1.3 + s * 0.005], [g[0], 2.72, 1.3 + s * 0.005], [e[0], 2.72, 1.3 + s * 0.005], s > 0 ? CANVAS : shade(CANVAS, 0.7)); }
  }
  for (const u of [u0, u1]) for (const s of [1, -1]) f.tri(...(s > 0 ? [A.p(u, 2.7, 1.3), A.p(u, 2.7, 0.05), A.p(u, 3.75, 0.05)] : [A.p(u, 2.7, 0.05), A.p(u, 2.7, 1.3), A.p(u, 3.75, 0.05)]) as [ReturnType<Frame['p']>, ReturnType<Frame['p']>, ReturnType<Frame['p']>], CANVAS);
  // the patio's rail: a brick foot, iron with a rail through it, glass to the top; open where the door is
  const [r0, r1] = [-a + 0.15, a - 1.4];
  const rail = (F: Frame, p: number, q: number): void => {
    box(f, F, p, q, 0.04, 0.3, -0.09, 0.09, 0x9a5238);
    for (const y of [0.36, 0.98, 1.2]) box(f, F, p, q, y, y + 0.035, -0.02, 0.02, IRON);
    for (let u = p + 0.1; u < q; u += 0.15) box(f, F, u - 0.011, u + 0.011, 0.38, 0.99, -0.011, 0.011, IRON, false);
    solid(b, F, p, q, -0.1, 0.1, 0, 1.25);
  };
  rail(A, r0, r1);
  const E = A.turn(r0, -(back - 0.35) / 2, 3);
  rail(E, -(back - 0.35) / 2, (back - 0.35) / 2);
  const G = A.turn(r1, -(back - 0.35) / 2, 1);
  rail(G, -(back - 0.35) / 2, (back - 0.35) / 2 - 1.3);
  for (let i = 0; i <= 5; i++) { const u = r0 + ((r1 - r0) * i) / 5; box(f, A, u - 0.035, u + 0.035, 0.04, under, -0.035, 0.035, IRON, false); solid(b, A, u - 0.05, u + 0.05, -0.05, 0.05, 0, under); }
  yield 'arepas patio';
  // four tables, yellow cushions, somebody at most of them
  const seated: Stander[] = [];
  for (let i = 0; i < 4; i++) {
    const [u, v] = [r0 + 1.5 + i * 2.7, -1.35];
    box(f, A, u - 0.42, u + 0.42, 0.7, 0.75, v - 0.42, v + 0.42, 0xa8743e);
    box(f, A, u - 0.03, u + 0.03, 0.04, 0.7, v - 0.03, v + 0.03, IRON, false);
    box(f, A, u - 0.24, u + 0.24, 0.04, 0.07, v - 0.24, v + 0.24, IRON, false);
    solid(b, A, u - 0.42, u + 0.42, v - 0.42, v + 0.42, 0, 0.75);
    for (const s of [-1, 1]) {
      const c = u + s * 0.82;
      box(f, A, c - 0.21, c + 0.21, 0.4, 0.47, v - 0.21, v + 0.21, 0xe2b42c);
      box(f, A, c + s * 0.2 - 0.02, c + s * 0.2 + 0.02, 0.4, 0.92, v - 0.21, v + 0.21, IRON);
      for (const [p, q] of [[-0.18, -0.18], [0.18, -0.18], [0.18, 0.18], [-0.18, 0.18]]) box(f, A, c + p - 0.013, c + p + 0.013, 0.04, 0.4, v + q - 0.013, v + q + 0.013, IRON, false);
      if ((i * 2 + (s + 1) / 2) % 3 !== 2) { const [x, z] = A.g(c, v); seated.push({ x, y: 0.05, z, yaw: A.yaw - (s * Math.PI) / 2, pose: 'sit' }); }
    }
    box(f, A, u - 0.12, u + 0.12, 0.75, 0.77, v - 0.12, v + 0.12, 0xf2efe6);
    box(f, A, u - 0.07, u + 0.07, 0.77, 0.82, v - 0.05, v + 0.05, 0xd8a24a);
  }
  // the sign: herself, the orange letters, the two blue boards; the number on the corner; the name once more on Oakey
  const W = B;
  const s0 = -l + 0.25;
  hangCell(k.art, k.art.cell(150, 250, lady), W, s0 + 0.62, 4.05, 1.25, 2.05, 0.06);
  raised(k, W, words('AREPAS', BLOCK_FONT, 4.1, 1.1), s0 + 3.5, 4.55, 0.05, 0.2, 0xff5a1c, 0xb83410);
  const blue = (t: string, w: number): ReturnType<typeof k.art.cell> => k.art.cell(Math.round(w * 80), 60, (g, cw, ch, dark) => { fill(g, dark ? '#0c1436' : '#1a2450', 0, 0, cw, ch); type(g, t, cw / 2, ch * 0.54, cw * 0.92, ch * 0.7, { font: HEAVY, color: dark ? '#fff27a' : '#f0d23a' }); });
  hangCell(k.art, blue('viva las', 1.7), W, s0 + 4.75, 5.72, 1.7, 0.44, 0.07);
  hangCell(k.art, blue('AUTHENTIC VENEZUELAN FOOD', 5), W, s0 + 3.1, 3.72, 5, 0.52, 0.07);
  raised(k, A, words('1616', SANS_FONT, 1.3, 0.5), -a + 1, 5.55, 0.02, 0.05, 0x2a2c2e, 0x2a2c2e, k.plain);
  const [S, ls] = front(AREPAS.oakey);
  raised(k, S, words('AREPAS', BLOCK_FONT, 5.2, 1.2), ls / 2 - 3.4, 4.3, 0.05, 0.2, 0xff5a1c, 0xb83410);
  hangCell(k.art, k.art.cell(520, 130, room(false)), S, ls / 2 - 8, 0.7, 7.4, 1.9, 0.05);
  box(f, S, ls / 2 - 11.8, ls / 2 - 4.2, 0.55, 0.7, 0, 0.14, 0xb9beb7);
  // a pot with a palm by the door, the paper rack
  for (const u of [-l + 5.75]) { const [x, z] = B.g(u, -0.4); f.post(x, z, 0.36, 0.04, 0.6, 0xa8603c, 10, 0.44); for (let i = 0; i < 9; i++) { const q = (i / 9) * Math.PI * 2; f.bar([x, 0.6, z], [x + Math.cos(q) * 0.5, 1.5 - (i % 3) * 0.18, z + Math.sin(q) * 0.5], 0.05, i % 2 ? 0x4f7f3a : 0x6a9a48); } solid(b, B, u - 0.4, u + 0.4, -0.8, 0, 0, 1); }
  sell(b, B, -l + 3.3, -1.4, 'street-arepas', 'an arepa split and stuffed', 'Viva Las Arepas');
  standers(b, 'arepas', [...seated, ...people(B, [[-l + 1.2, 1.2, 0.6, 'phone'], [-l + 4.9, 1.7, -2.4, 'talk'], [-l + 5.7, 2.1, 0.8, 'talk']])]);
  yield 'arepas sign';
}

function* row(b: DistrictBuilder, k: Kit, f: Faces): Generator<string> {
  const { shops: B, half: [, l], seam, row: ring } = outline();
  const R = clockwise(ring);
  f.prism(R, 0, AREPAS.row, STUCCO, false, 0xa9a59a);
  footprintColliders(b, R, 0, AREPAS.row);
  belt(f, R, AREPAS.row - 1.3, AREPAS.row + 0.3, 0.1, CLAY);
  belt(f, R, 0, 0.35, 0.03, shade(STUCCO, 0.7));
  // the long canopy with its pale edge, tubes of light under it, thin posts
  box(f, B, seam, l, 3.2, 3.45, 0.02, 2.3, 0xe6e2d6);
  box(f, B, seam, l, 3.16, 3.5, 2.3, 2.36, 0x9ab8a4);
  for (let u = seam + 3.6; u < l; u += 7.4) { box(f, B, u - 0.05, u + 0.05, 0, 3.2, 2.1, 2.2, 0xe6e2d6, false); solid(b, B, u - 0.06, u + 0.06, 2.09, 2.21, 0, 3.2); }
  const wide = (l - seam) / 4;
  const shops = [
    ['ART OF FLAVORS', 'Art of Flavors', 'sweets', 'GELATO • MADE HERE', '#ffe6d0', ['#ff9ab8', '#a8e0c8', '#fff0b0', '#c89a6a', '#e8504a', '#f8f4ee'], 0x7a4a2e, ['tub', 'tub', 'box']],
    ['SMOKE & VAPE', 'Oakey Smoke & Vape', 'smoke', 'PIPES • CIGARS • LIGHTERS', '#e6f0ff', ['#58c8f0', '#8a5ad8', '#f0c040', '#e8e8e8', '#38a868', '#d84a4a'], 0x3a2a6a, ['bottle', 'mug', 'box']],
    ['SECOND HAND ROSE', 'Second Hand Rose', 'thrift', 'BUY • SELL • TRADE', '#ffe8c0', ['#a8643c', '#5a7a8a', '#d8b060', '#8a3a4a', '#4a6a4a', '#e0d4bc'], 0x8a2f3c, ['shirt', 'frame', 'mug']],
    ['LIQUOR', 'Oakey Liquor', 'liquor', 'COLD BEER • ICE • LOTTO TALK', '#eafff0', ['#2f7a3f', '#c88a2a', '#8a2a1a', '#e8e0c8', '#d8b83a', '#3a5a8a'], 0xb01c24, ['bottle', 'bottle', 'box']],
  ] as const;
  for (const [i, [board, name, kind, say, light, goods, color, kinds]] of shops.entries()) {
    const u = seam + (i + 0.5) * wide;
    hangCell(k.art, k.art.cell(520, 200, shopGlass(kinds, goods, light, say)), B, u, 0.1, wide - 0.9, 3, 0.05);
    // (its name stands on the canopy's front edge, on a rail: on the wall behind, the canopy hides it from the sidewalk)
    const name3 = Math.min(wide - 1.2, board.length * 0.6);
    raised(k, B, words(board, BLOCK_FONT, name3, 0.72), u, 3.96, 2.14, 0.14, color, shade(color, 0.6));
    box(k.metal, B, u - name3 / 2, u + name3 / 2, 3.5, 3.56, 2.12, 2.2, 0x6a6e70); for (const q of [-1, 1]) box(k.metal, B, u + q * name3 * 0.36 - 0.03, u + q * name3 * 0.36 + 0.03, 3.44, 4.2, 2.06, 2.12, 0x6a6e70);
    box(k.lamp, B, u - 2.4, u + 2.4, 3.14, 3.19, 1.1, 1.24, 0xfff4dc);
    const { id, hint } = sideCatalog(kind, name);
    sell(b, B, u, 1.3, id, hint, name);
  }
  yield 'arepas row';
  // the wing that reaches out to the street: a painted wall, a window on the Boulevard
  const [N, ln] = front(AREPAS.wing);
  const [E, le] = front(AREPAS.wingEast);
  hangCell(k.art, k.art.cell(300, 160, mural), N, 0, 0.4, ln - 0.3, 3.25, 0.05);
  hangCell(k.art, k.art.cell(560, 160, mural), E, 0, 0.4, le - 0.4, 3.25, 0.05);
  // a bin and a bench under the canopy
  box(k.metal, B, seam + wide + 0.2 - 0.3, seam + wide + 0.2 + 0.3, 0, 1.05, 0.3, 0.9, 0x5c6f64);
  solid(b, B, seam + wide - 0.12, seam + wide + 0.52, 0.28, 0.92, 0, 1.05);
  for (const u of [seam + wide * 2, seam + wide * 3]) { box(f, B, u - 0.8, u + 0.8, 0.42, 0.48, 0.35, 0.8, 0x8a5c34); for (const s of [-0.7, 0.7]) box(f, B, u + s - 0.04, u + s + 0.04, 0, 0.42, 0.38, 0.77, IRON, false); solid(b, B, u - 0.8, u + 0.8, 0.35, 0.8, 0, 0.48); }
  standers(b, 'arepas-row', people(B, [[seam + wide * 0.5 + 1.8, 2, 2.6, 'sip'], [seam + wide * 0.5 + 2.7, 2.1, -2.5, 'talk'], [seam + wide * 1.5 - 2, 1.2, 0.3, 'lean'], [seam + wide * 3.5 + 1.9, 1.7, 0.9, 'phone']]));
}

function* place(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const f = new Faces();
  yield* corner(b, k, f);
  yield* row(b, k, f);
  f.mesh(b, washed(b, { roughness: 0.88, vertexColors: true }, 0.2));
  const { patio, shops } = outline();
  for (const [F, u, v] of [[patio, 0, -1.4], [shops, -4, 1.6], [shops, 12, 1.6]] as const) { const [x, z] = F.g(u, v); b.light(0xffd9a0, 9, 11, x, 2.8, z, 0.05); }
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const tidy = await clearing(registry);
  return raiseDistrict(tidy, { id: AREPAS.id, zone: AREPAS.zone, origin: O, site: AREPAS.site, seenFrom: 340, paving: null, estimate: { vertices: 12000, geometryMB: 1, canvasMB: 16 }, pieces: [place] });
}
