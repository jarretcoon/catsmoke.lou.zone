// Palace Station Hotel & Casino, after photographs. Numbers: palaceStationPlan.ts; the tower: palaceStationTower.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR, HOTEL_DOOR } from '../realMap/palaceStationFacts.ts';
import { mallStore } from '../world/mallCatalogs.ts';
import { SANS_FONT, SLAB_FONT, words } from './boneyardKit.ts';
import { raised } from './civicKit.ts';
import { Frame, Kit, box, hangCell, local, plate, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders } from './heroNynyKit.ts';
import { PAVED_Y, forecourt } from './hallKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { PALACE as W } from './palaceStationPlan.ts';
import { smallCaps, tower } from './palaceStationTower.ts';
import { fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { DATE, FAN, HEDGE, LEAF, SHRUB, plant } from './plantingKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const O = W.origin;
const [PALE, STONE, SLATE, TAN, WOOD, INK, RED, ORANGE] = [0xd9d4ca, 0xd6cab4, 0x6d757f, 0xc79c69, 0x9a7755, 0x24282c, 0xe2352c, 0xf2652a];
const yawOf = (out: readonly [number, number]): number => Math.atan2(out[0], out[1]);
/** The front of a wall of a ring that runs against the clock on the map (its inside on the left): the frame in its middle, and its length. */
function side(p: P2, q: P2): [Frame, number] {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return [new Frame((p[0] + q[0]) / 2 - O.x, (p[1] + q[1]) / 2 - O.z, Math.atan2(q[1] - p[1], -(q[0] - p[0]))), l];
}
const within = (x: number, z: number, r: readonly P2[]): boolean => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};
const shift = (ring: readonly P2[]): P2[] => local(ring, O) as P2[];

/** Glass between black bars, with the room behind it: what is lit after dark. `leaves`: how many doors. */
const panes = (n: number, leaves = 0): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#f2c88c' : '#3d4f5a', 0, 0, w, h);
  if (dark) for (let i = 0; i < n * 2; i++) fill(g, ['#fff0cc', '#ff9a4a', '#7ad0f0', '#f0508a'][i % 4], ((i + 0.3) / (n * 2)) * w, h * (0.34 + ((i * 7) % 5) * 0.06), w * 0.025, h * 0.08);
  fill(g, dark ? '#8a5a34' : '#1d272e', 0, h * 0.78, w, h * 0.22);
  for (let i = 0; i <= n; i++) fill(g, '#17191b', (w * i) / n - 3, 0, 6, h);
  for (const y of [0, 0.24, 0.975]) fill(g, '#17191b', 0, h * y, w, 7);
  for (let i = 0; i < leaves; i++) fill(g, '#c8ccd0', ((i + (i % 2 ? 0.12 : 0.84)) * w) / leaves, h * 0.5, 4, h * 0.2);
};

function* casino(b: DistrictBuilder, k: Kit): Generator<string> {
  const f = new Faces();
  const [low, hall, high] = [shift(W.casino), shift(W.bingo), shift(W.cinema)];
  f.prism(low, 0, W.low, PALE, false, 0xcfcac0);
  footprintColliders(b, low, 0, W.low);
  // a dark foot, a band of tan, the joints of the panels, a cap
  belt(f, low, 0, 0.9, 0.06, 0x8d8780);
  belt(f, low, 5.2, 5.3, 0.04, 0xaaa49a);
  belt(f, low, 7.8, 7.9, 0.04, 0xaaa49a);
  belt(f, low, W.low - 0.3, W.low + 0.5, 0.14, 0xbdb7ad);
  f.prism(high, W.low, W.screens, 0xdedad2, false, 0xd6d2c9);
  belt(f, high, W.screens - 0.3, W.screens + 0.4, 0.14, 0xbdb7ad);
  belt(f, high, 13.4, 13.5, 0.04, 0xaaa49a);
  // the roof: a parapet round it, seams, and what keeps nine screens and two thousand slots cool
  for (let x = -240; x < -60; x += 7.5) {
    let from: number | null = null;
    for (let z = -3166; z <= -3000; z += 1) {
      const on = within(x, z, W.casino) && within(x, z - 1, W.casino) && !within(x, z, W.cinema);
      if (on && from === null) from = z;
      if (!on && from !== null) { if (z - from > 3) box(f, new Frame(x - O.x, 0, 0), -0.07, 0.07, W.low, W.low + 0.05, from - O.z, z - 1 - O.z, 0xb4afa5, false); from = null; }
    }
  }
  let units = 0;
  for (let i = 0; i < 90 && units < 46; i++) {
    const [x, z] = [-232 + ((i * 47) % 158), -3150 + ((i * 29) % 92)];
    const [w, d, h] = [1.6 + ((i * 7) % 4) * 0.7, 1.3 + ((i * 5) % 3) * 0.6, 1 + ((i * 3) % 4) * 0.35];
    const free = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).every(([a, c]) => { const [px, pz] = [x + a * (w + 1.6), z + c * (d + 1.6)]; return within(px, pz, W.casino) && !within(px, pz, W.cinema) && !within(px, pz, W.bingo); });
    if (!free) continue;
    units++;
    const U = new Frame(x - O.x, z - O.z, 0.16);
    box(f, U, -w, w, W.low, W.low + 0.25, -d, d, 0x8f8b84, false);
    box(f, U, -w + 0.15, w - 0.15, W.low + 0.25, W.low + 0.25 + h, -d + 0.15, d - 0.15, i % 3 ? 0xb9bcbd : 0xa3a7a9, false);
    if (i % 2) f.post(U.g(0, 0)[0], U.g(0, 0)[1], Math.min(w, d) * 0.5, W.low + 0.25 + h, W.low + 0.5 + h, 0x5c6063, 10);
    else box(f, U, w - 0.15, w + 3.4, W.low + 0.4, W.low + 0.95, -0.35, 0.35, 0xc6c8c8, false);
  }
  for (const [cu, cv] of [[-24, -9], [-8, 8], [10, -9], [24, 8]] as const) {
    const Q = new Frame(-122 - O.x, -3076 - O.z, 0.95);
    box(f, Q, cu - 3, cu + 3, W.screens, W.screens + 1.9, cv - 2, cv + 2, 0xaeb2b4, false);
    box(f, Q, cu - 1.4, cu + 1.4, W.screens + 1.9, W.screens + 2.2, cv - 1.4, cv + 1.4, 0x5c6063, false);
  }
  yield 'palace station walls';
  // the bingo hall: windows of blue glass under planks of wood, and over them the white block that stands out
  f.prism(hall, 0, 5.4, 0x9c968c, false, PALE);
  footprintColliders(b, hall, 0, W.hall);
  belt(f, hall, 5.4, W.hall, 0.9, PALE, 0xc4beb4);
  f.prism(hall, W.hall - 0.1, W.hall, PALE, false, 0xe8e5de);
  for (const y of [7.4, 9.6]) belt(f, hall, y, y + 0.08, 0.94, 0xaaa49a);
  for (let i = 0; i < 6; i++) belt(f, hall, 3.7 + i * 0.27, 3.7 + i * 0.27 + 0.25, 0.1 + (i % 2) * 0.03, [WOOD, 0x6f5138, 0xa07d5a, 0x7c5c42, 0x92714f, 0x63472f][i]);
  const blue = k.art.cell(300, 120, (g, w, h, dark) => {
    for (let i = 0; i < 8; i++) fill(g, (dark ? ['#2f8fd0', '#1c5f9c', '#3fb0d8', '#2a78b8'] : ['#2f6f9a', '#1f4f74', '#3a8aa6', '#275f86'])[(i * 3) % 4], (i * w) / 8, 0, w / 8, h);
    for (let i = 0; i <= 8; i++) fill(g, '#16191c', (i * w) / 8 - 2, 0, 5, h);
    fill(g, '#16191c', 0, h * 0.3, w, 4);
  });
  for (const i of [2, 3, 4]) {
    const [F, l] = side(W.bingo[i], W.bingo[i + 1] ?? W.bingo[0]);
    const n = Math.max(1, Math.floor((l - 2) / 7.4));
    for (let j = 0; j < n; j++) hangCell(k.art, blue, F, (j - (n - 1) / 2) * ((l - 1.4) / n), 0.7, (l - 1.4) / n - 0.7, 2.9, 0.14);
    // short lines of blue light, none in step with the next
    for (let j = 0; j < l / 4.6; j++) { const u = -l / 2 + 2 + j * 4.6 + ((j * 37) % 9) * 0.16; if (u < l / 2 - 1.6) box(k.glow, F, u, u + 1.3, 6.1 + ((j * 5) % 4) * 1.35, 6.2 + ((j * 5) % 4) * 1.35, 0.9, 0.95, 0x4a7cff, false); }
  }
  const [N, nl] = side(W.bingo[3], W.bingo[4]);
  raised(k, N, words('BINGO', SANS_FONT, 6.4, 1.9), nl > 30 ? -11 : 0, 9.9, 0.95, 0.25, ORANGE, 0x8a3416, k.glow);
  yield 'palace station bingo';
  // screens on the hall's west side, the names of what is inside round the rest
  const [H, hl] = side(W.casino[W.casino.length - 1], W.casino[0]);
  const ad = (from: string, to: string, name: string, sub: string, ink = '#ffffff'): Paint => (g, w, h, dark) => {
    const wash = g.createLinearGradient(0, 0, w, h);
    wash.addColorStop(0, from);
    wash.addColorStop(1, to);
    g.fillStyle = wash;
    g.fillRect(0, 0, w, h);
    type(g, name, w / 2, h * 0.42, w * 0.86, h * 0.34, { font: '900 #px Arial Black, Arial', color: ink });
    type(g, sub, w / 2, h * 0.78, w * 0.8, h * 0.16, { font: 'bold #px Arial, sans-serif', color: ink });
    if (!dark) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, w, h); }
  };
  box(k.plain, H, -Math.min(10, hl / 2 - 1), Math.min(10, hl / 2 - 1), 4.8, 9.6, 0, 0.3, INK);
  hangCell(k.art, k.art.cell(380, 90, ad('#0d5a30', '#1f8a4a', 'WINGSTOP', 'INSIDE, PAST THE SLOTS')), H, 0, 5, Math.min(19.4, hl - 2.6), 4.4, 0.32);
  const [E, el] = side(W.casino[8], W.casino[9]);
  raised(k, E, words('RACE & SPORTS', SANS_FONT, 17, 1.9), 0, 7.2, 0.05, 0.3, ORANGE, 0x8a3416, k.glow);
  box(k.plain, E, -el / 2 + 3, el / 2 - 3, 1.4, 5, 0, 0.25, INK);
  hangCell(k.art, k.art.cell(520, 70, ad('#1b1f5e', '#a01c30', 'EVERY GAME. EVERY SCREEN.', 'SPORTS BOOK OPEN LATE')), E, 0, 1.6, el - 6.6, 3.2, 0.27);
  // the cinema, toward the freeway: its name, its doors
  const [C, cl] = side(W.casino[16], W.casino[17]);
  const [S] = side(W.cinema[1], W.cinema[2]);
  raised(k, S, words('REGAL', SLAB_FONT, 13, 3.4), 0, 14, 0.05, 0.35, 0xffffff, 0x9a9a9a, k.glow);
  hangCell(k.art, k.art.cell(360, 120, panes(8, 4)), C, 0, 0.05, 11, 3.6, 0.1);
  box(f, C, -6.6, 6.6, 3.9, 4.6, 0, 3, SLATE);
  raised(k, C, words('REGAL PALACE STATION', SANS_FONT, 9.4, 0.62), 0, 4.25, 3, 0.08, 0xffffff, 0x888888, k.glow);
  if (cl < 14) throw new Error('palace station: no room for the cinema doors');
  // what is on: posters in lit cases either side of the doors, dark slabs behind them; a line of light along the wall
  const films = [['#1a2a5a', '#e0a030', 'NINE', 'LIVES'], ['#5a1420', '#f0d8b0', 'THE BIG', 'SCRATCH'], ['#143a34', '#8ff0c8', 'CATNIP', 'CITY'], ['#2a1840', '#f05aa8', 'SMOKE', 'BREAK']].map(([bg, ink, a, c]) => k.art.cell(90, 130, (g, w, h) => {
    fill(g, bg, 0, 0, w, h);
    g.fillStyle = ink;
    g.beginPath(); g.arc(w / 2, h * 0.4, w * 0.28, 0, Math.PI * 2); g.fill();
    fill(g, bg, w * 0.38, h * 0.36, w * 0.06, h * 0.05);
    fill(g, bg, w * 0.56, h * 0.36, w * 0.06, h * 0.05);
    for (const s of [-1, 1]) { g.fillStyle = ink; g.beginPath(); g.moveTo(w / 2 + s * w * 0.27, h * 0.3); g.lineTo(w / 2 + s * w * 0.26, h * 0.14); g.lineTo(w / 2 + s * w * 0.08, h * 0.22); g.fill(); }
    type(g, a, w / 2, h * 0.74, w * 0.84, h * 0.12, { font: '900 #px Arial Black, Arial', color: '#ffffff' });
    type(g, c, w / 2, h * 0.88, w * 0.84, h * 0.12, { font: '900 #px Arial Black, Arial', color: '#ffffff' });
  }));
  for (const [i, u] of [-12.2, -9, 9, 12.2].entries()) if (Math.abs(u) + 1.4 < cl / 2) {
    box(k.plain, C, u - 1.15, u + 1.15, 0.7, 4.1, 0, 0.14, INK);
    hangCell(k.art, films[i], C, u, 0.85, 2, 3.1, 0.16);
  }
  for (const i of [9, 10, 11, 12, 13, 14, 15, 16, 17, 18]) {
    const [G, gl] = side(W.casino[i], W.casino[i + 1]);
    box(k.lamp, G, -gl / 2, gl / 2, W.low - 0.42, W.low - 0.32, 0.14, 0.2, 0xffe2b4, false);
    if (gl < 9) continue;
    // long panels the colour of wet slate, no two walls with the same number of them
    for (let q = 0; q < Math.floor(gl / 9); q++) { const u = -gl / 2 + 4.5 + q * 9; if (i !== 16 || Math.abs(u) > 15) box(f, G, u - 2.6, u + 2.6, 1, 5.1, 0, 0.12, (q + i) % 3 ? 0x737b85 : 0xa5835c); }
  }
  const film = mallStore('cinema', 'Regal Palace Station');
  const [cx, cz] = C.g(0, 1.5);
  if (film) b.shopSpots.push({ ...film, hint: 'popcorn and nine screens', position: b.toWorld(cx, 0, cz), radius: 2.6, label: 'Regal Palace Station' });
  f.mesh(b, washed(b, { roughness: 0.9, vertexColors: true }, 0.2));
  yield 'palace station signs';
}

function* canopy(b: DistrictBuilder, k: Kit): Generator<string> {
  const f = new Faces();
  const F = new Frame(DOOR.x - O.x, DOOR.z - O.z, yawOf(DOOR.out));
  const c = W.canopy;
  // the wall behind the drive: tan, piers of a darker tan, glass in three places, the doors in the middle one
  box(f, F, -c.half, c.half, 0, c.under, 0, 0.1, TAN, false);
  for (const u of [-20.4, -13.6, -4.6, 4.6, 13.6, 20.4]) box(f, F, u - 0.65, u + 0.65, 0, c.under, 0, 0.55, 0x9d774c);
  hangCell(k.art, k.art.cell(300, 160, panes(6, 6)), F, 0, 0.03, DOOR.half * 2 + 1.2, DOOR.h + 0.7, 0.13);
  const glass = k.art.cell(260, 130, panes(5));
  for (const s of [-1, 1]) hangCell(k.art, glass, F, s * 9.1, 0.4, 7, 3.6, 0.13);
  // the slab: slate toward the road, pale behind, planks of orange wood under it with dark coffers of six sides
  f.prism(([[-c.half, 0.05], [c.half, 0.05], [c.half, c.out], [-c.half, c.out]] as const).map(([u, v]) => F.g(u, v)), c.under, c.top, SLATE, true, 0xe0ddd6);
  box(f, F, -c.half - 0.1, c.half + 0.1, c.top - 0.25, c.top, c.out, c.out + 0.12, 0x3f464e);
  const planks = k.art.cell(640, 230, (g, w, h, dark) => {
    for (let i = 0; i < 23; i++) fill(g, (dark ? ['#e8973e', '#f0a24a', '#dd8a34'] : ['#e39a52', '#eda75e', '#d88f48'])[i % 3], 0, (i * h) / 23, w, h / 23 + 1);
    for (let i = 0; i < 5; i++) for (const j of [0, 1]) {
      const [x, y, r] = [w * (0.1 + i * 0.2), h * (0.27 + j * 0.46), h * 0.17];
      for (const [q, col] of [[1, '#2e2118'], [0.8, dark ? '#ffcf8a' : '#5a4230'], [0.62, '#3a2a1e']] as const) {
        g.fillStyle = col;
        g.beginPath();
        for (let n = 0; n < 6; n++) g.lineTo(x + Math.cos((n * Math.PI) / 3) * r * q, y + Math.sin((n * Math.PI) / 3) * r * q);
        g.fill();
      }
    }
  });
  const y = c.under - 0.02;
  k.art.quad(planks, F.p(c.half - 0.3, y, 0.7), F.p(-c.half + 0.3, y, 0.7), F.p(-c.half + 0.3, y, c.out - 0.3), F.p(c.half - 0.3, y, c.out - 0.3));
  // three tall piers of travertine through its front edge, and the name between them
  for (const u of c.piers) {
    box(f, F, u - 1.35, u + 1.35, 0, c.pier, c.out - 1.1, c.out + 0.8, STONE);
    for (let q = 0; q < 17; q++) box(f, F, u - 1.37, u + 1.37, 0.5 + q * 0.66 + ((q * 7) % 3) * 0.1, 0.56 + q * 0.66 + ((q * 7) % 3) * 0.1, c.out - 1.12, c.out + 0.82, [0xb5a88f, 0xdcd1bd, 0xbfb297][q % 3], false);
    solid(b, F, u - 1.4, u + 1.4, c.out - 1.15, c.out + 0.85, 0, c.under);
  }
  smallCaps(k, F, 'Palace', -10.2, c.under + 0.75, c.out + 0.06, 15, 3.2, 0.35, RED, 0xf4ded6);
  smallCaps(k, F, 'Station', 10.2, c.under + 0.75, c.out + 0.06, 15.6, 3.2, 0.35, RED, 0xf4ded6);
  yield 'palace station canopy';
  // red pavers from the doors to the road, under the drive
  const paved = new Faces();
  paved.flat(([[-c.half - 1, 0.1], [c.half + 1, 0.1], [c.half + 1, c.out + 1.4], [-c.half - 1, c.out + 1.4]] as const).map(([u, v]) => F.g(u, v)), PAVED_Y, true, 0xffffff, 0.7);
  paved.mesh(b, forecourt(b, '#94604c', '#6b4233'), false);
  // what stands under it: the valets' desk, two benches, heaters, box trees in black pots
  box(f, F, -13.2, -11.6, 0, 1.15, 3.4, 4, 0x5a3b26);
  box(f, F, -13.3, -11.5, 1.15, 1.21, 3.3, 4.1, 0x1d1a18);
  solid(b, F, -13.3, -11.5, 3.3, 4.1, 0, 1.2);
  for (const u of [-17.2, 16.6]) {
    box(f, F, u - 0.9, u + 0.9, 0.4, 0.48, 1.5, 2, 0x2a2624);
    box(f, F, u - 0.9, u + 0.9, 0.5, 0.95, 1.4, 1.48, 0x2a2624);
    for (const s of [-0.75, 0.75]) box(f, F, u + s - 0.05, u + s + 0.05, 0, 0.42, 1.5, 2, 0x2a2624);
    solid(b, F, u - 0.95, u + 0.95, 1.35, 2.05, 0, 0.5);
    b.seat({ kind: 'bench', x: F.g(u, 1.75)[0], y: 0, z: F.g(u, 1.75)[1], h: 0.48, yaw: F.yaw, furniture: true, reach: 1.5 });
  }
  for (const u of [-6.4, 6.4, -15, 14.4]) {
    const [x, z] = F.g(u, 1.7);
    k.plain.post(x, z, 0.32, 0, 0.62, 0x1c1d1f, 16, 0.42);
    k.plain.post(x, z, 0.44, 0.6, 0.68, 0x2c2e31, 16, 0.44);
    k.plain.post(x, z, 0.05, 0.66, 2.1, 0x5a4632, 6);
    // three balls of box, one over the other, each smaller
    for (const [y0, r] of [[1.06, 0.42], [1.68, 0.31], [2.12, 0.2]] as const) for (let q = 0; q < 6; q++) {
      const [a, c2] = [(q / 6) * Math.PI - Math.PI / 2, ((q + 1) / 6) * Math.PI - Math.PI / 2];
      k.plain.post(x, z, Math.max(0.01, Math.cos(a) * r), y0 + Math.sin(a) * r, y0 + Math.sin(c2) * r, [0x3f7436, 0x4a8040, 0x447a3b][q % 3], 14, Math.max(0.01, Math.cos(c2) * r));
    }
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 1.6, true);
  }
  const talks = (u: number, v: number, yaw: number) => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose: 'talk' as const });
  standers(b, W.id, [talks(-12.4, 2.8, 0), talks(-9.6, 2.4, 0.9), talks(-8.9, 3.1, -2.2), talks(9.8, 2.4, 0.2), talks(10.7, 3, -2.7)]);
  b.light(0xffc27a, 12, 26, ...F.p(0, 4.7, 5), 0);
  f.mesh(b, washed(b, { roughness: 0.9, vertexColors: true }, 0.24));
  yield 'palace station drive';
}

/** The hotel's own way in at the foot of the tower, under a gold fascia; its doors are in the casino's west wall. */
function* hotel(b: DistrictBuilder, k: Kit, blocked: Blocked): Generator<string> {
  const f = new Faces();
  const t = W.tower;
  const T = new Frame(t.x + t.out[0] * t.deep - O.x, t.z + t.out[1] * t.deep - O.z, yawOf(t.out));
  const p = W.porch;
  f.prism(([[p.u0, 0], [p.u1, 0], [p.u1, p.out], [p.u0, p.out]] as const).map(([u, v]) => T.g(u, v)), p.under, p.top, 0xcfa85a, true, 0xd8d2c6);
  belt(f, ([[p.u0, 0], [p.u1, 0], [p.u1, p.out], [p.u0, p.out]] as const).map(([u, v]) => T.g(u, v)), p.top - 0.3, p.top + 0.3, 0.25, 0xe9e0cf);
  const lace = k.art.cell(420, 60, (g, w, h, dark) => {
    fill(g, dark ? '#e0a63c' : '#b98a34', 0, 0, w, h);
    g.strokeStyle = dark ? '#7a4a12' : '#6e4a1c';
    g.lineWidth = 3;
    for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { g.beginPath(); g.arc(((i + 0.5) * w) / 14 + s * 5, h / 2 + s * 5, h * 0.26, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI * 1.5 : Math.PI * 2.5); g.stroke(); }
    for (const y of [2, h - 5]) fill(g, '#f3d58a', 0, y, w, 3);
  });
  hangCell(k.art, lace, T, (p.u0 + p.u1) / 2, p.under + 0.05, p.u1 - p.u0, p.top - p.under - 0.4, p.out + 0.03);
  for (const s of [-1, 1]) hangCell(k.art, lace, T.turn(s > 0 ? p.u1 : p.u0, p.out / 2, s), 0, p.under + 0.05, p.out, p.top - p.under - 0.4, 0.03);
  box(k.lamp, T, p.u0 + 0.5, p.u1 - 0.5, p.under - 0.06, p.under - 0.03, 0.6, p.out - 0.5, 0xc4342a);
  for (const u of [p.u0 + 1, p.u1 - 1]) for (const v of [2.4, p.out - 1.1]) {
    const [x, z] = T.g(u, v);
    if (blocked(x + O.x, z + O.z, 0.9)) continue;
    box(f, T, u - 0.55, u + 0.55, 0, p.under, v - 0.55, v + 0.55, 0xe3dccb);
    box(f, T, u - 0.7, u + 0.7, 0, 0.8, v - 0.7, v + 0.7, 0xb9b09c);
    solid(b, T, u - 0.6, u + 0.6, v - 0.6, v + 0.6, 0, p.under);
  }
  const D = new Frame(HOTEL_DOOR.x - O.x, HOTEL_DOOR.z - O.z, yawOf(HOTEL_DOOR.out));
  hangCell(k.art, k.art.cell(220, 150, panes(4, 4)), D, 0, 0.03, HOTEL_DOOR.half * 2 + 0.8, HOTEL_DOOR.h + 0.6, 0.13);
  box(f, D, -3.6, 3.6, HOTEL_DOOR.h + 0.7, HOTEL_DOOR.h + 1.3, 0, 2.6, SLATE);
  raised(k, D, words('HOTEL LOBBY', SANS_FONT, 5.6, 0.7), 0, HOTEL_DOOR.h + 1.75, 0.6, 0.12, 0xfff2da, 0x8a7a60, k.glow);
  const [mx, mz] = D.g(-3.4, 1.6);
  standers(b, `${W.id}-bell`, [{ x: mx, y: 0, z: mz, yaw: D.yaw, pose: 'talk' }]);
  b.light(0xffd7a0, 8, 18, ...D.p(0, 4, 5), 0);
  const v = shift(W.valet);
  f.prism(v, 5.6, 7, 0x6b5648, true, 0x8d7f70);
  belt(f, v, 6.8, 7.2, 0.2, 0xe3dccb);
  for (const [x, z] of v) if (!blocked(x + O.x, z + O.z, 0.7)) { k.plain.post(x, z, 0.3, 0, 5.6, 0xe3dccb, 12); b.collider(x - 0.32, x + 0.32, z - 0.32, z + 0.32, 0, 5.6); }
  f.mesh(b, washed(b, { roughness: 0.85, vertexColors: true }, 0.2));
  yield 'palace station hotel';
}

function* grounds(b: DistrictBuilder, k: Kit, blocked: Blocked): Generator<string> {
  const { x, z, half, h } = W.pylon;
  // the road sign: a dark foot, a screen, HOTEL • CASINO on grey, the name on burgundy
  const C = new Frame(x - O.x, z - O.z, Math.PI / 2);
  for (const s of [-1, 1]) { box(k.plain, C, s * (half - 1.4) - 0.8, s * (half - 1.4) + 0.8, 0, 6.6, -0.8, 0.8, 0x2b2e33); solid(b, C, s * (half - 1.4) - 0.85, s * (half - 1.4) + 0.85, -0.85, 0.85, 0, 6.6); }
  box(k.plain, C, -half, half, 6.6, 16.4, -1.1, 1.1, 0x1a1c20);
  box(k.plain, C, -half, half, 16.4, 18.6, -1.2, 1.2, 0x4b4346);
  box(k.plain, C, -half, half, 18.6, h, -1.3, 1.3, 0x5e1220);
  const pic = k.art.cell(460, 250, (g, w, ht, dark) => {
    fill(g, dark ? '#d0142a' : '#a81224', 0, 0, w, ht);
    fill(g, '#10131a', w * 0.62, 0, w * 0.38, ht);
    for (let i = 0; i < 5; i++) fill(g, ['#1e6fd0', '#f07a1c', '#38a04a', '#d02a5a', '#7a3ad0'][i], w * 0.9, (i * ht) / 5, w * 0.1, ht / 5);
    for (let i = 0; i < 4; i++) { fill(g, '#2b3a6a', w * (0.645 + i * 0.062), ht * 0.16, w * 0.052, ht * 0.7); fill(g, ['#ffd040', '#5ad0f0', '#f05a9a', '#8af05a'][i], w * (0.65 + i * 0.062), ht * 0.26, w * 0.042, ht * 0.24); }
    for (const [i, t] of ['EARN REWARDS', 'FOR EVERY HOUR', 'YOU SHOULD HAVE', 'GONE HOME'].entries()) type(g, t, w * 0.31, ht * (0.18 + i * 0.21), w * 0.56, ht * 0.15, { font: '900 #px Arial Black, Arial', color: '#ffffff' });
  });
  for (const yaw of [Math.PI / 2, -Math.PI / 2]) {
    const F = new Frame(x - O.x, z - O.z, yaw);
    hangCell(k.art, pic, F, 0, 6.9, half * 2 - 0.6, 9.2, 1.14);
    raised(k, F, words('HOTEL • CASINO', SLAB_FONT, 11, 1.2), 0, 17.5, 1.2, 0.12, 0xffffff, 0x999999, k.glow);
    smallCaps(k, F, 'Palace', -4.25, 19.9, 1.3, 7.7, 2.7, 0.2, 0xffffff, 0xbbbbbb);
    smallCaps(k, F, 'Station', 4.25, 19.9, 1.3, 8, 2.7, 0.2, 0xffffff, 0xbbbbbb);
  }
  yield 'palace station sign';
  const rows: number[] = [];
  // date palms down both sides of the way in, fan palms along the avenue, young trees and beds before the canopy
  for (let q = 0; q < 6; q++) rows.push(DATE, -229.6, -3240 + q * 10.5, 6.4 + (q % 3) * 0.3, DATE, -245.4, -3240 + q * 10.5, 6.6 - (q % 2) * 0.4);
  for (let q = 0; q < 9; q++) rows.push(FAN, -205 + q * 17, -3238.4 + q * 0.4, 9 + (q % 4) * 0.8);
  const F = new Frame(DOOR.x, DOOR.z, yawOf(DOOR.out));
  for (const u of [-24.6, -16, -6, 5.4, 14.6, 25]) { const [px, pz] = F.g(u, 19.6 + (u % 2)); rows.push(LEAF, px, pz, 4.4); }
  for (const u of [-22, -12, -9, 9, 12, 22]) { const [px, pz] = F.g(u, 19); rows.push(SHRUB, px, pz, 0.8); }
  for (const [px, pz] of [[-206, -3186], [-196, -3182.6], [-150, -3171], [-64, -3148], [-48.6, -3104], [-262, -3108], [-256, -3120], [-245, -3131]] as const) rows.push(LEAF, px, pz, 5.2);
  for (const [px, pz] of [[-256.5, -3100], [-255.6, -3104], [-250, -3126], [-248.6, -3110]] as const) rows.push(HEDGE, px, pz, 0.9);
  yield* plant(b, rows, O, blocked);
}

function* station(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  yield* tower(b, k);
  yield* casino(b, k);
  yield* canopy(b, k);
  yield* hotel(b, k, blocked);
  yield* grounds(b, k, blocked);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => clear.blocks(x, z, r) || clear.paved(x, z, 0.6);
  return raiseDistrict(tidy, { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 900, paving: null, estimate: { vertices: 116000, geometryMB: 7, canvasMB: 24 }, pieces: [(b: DistrictBuilder) => station(b, blocked)] });
}
