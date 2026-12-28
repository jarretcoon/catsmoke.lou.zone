// The three towers behind the shops on East Harmon Avenue, a district each, after photographs: Elara, blue glass with a fin of red glass on its cut end and the
// name along its top; Marriott's Grand Chateau, three cream wings on a garage under a green copper roof that is lit at night; Polo Towers with violet edges.
// Numbers: harmonTowersPlan.ts; walls of rooms: flatsKit.ts.
import type * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mallStore } from '../world/mallCatalogs.ts';
import { BLOCK_FONT, words } from './boneyardKit.ts';
import { raised, shade } from './civicKit.ts';
import { flats, flatsPaint } from './flatsKit.ts';
import { CHATEAU, ELARA, POLO } from './harmonTowersPlan.ts';
import { Frame, Kit, arc, box, grown, hangCell, local, plate, sheetOf, solid, urn } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { paint, washed } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders, roof } from './heroNynyKit.ts';
import { std } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { DATE, FAN, HEDGE, plant } from './plantingKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { clockwise, curtain, glazed, shine } from './towerGlass.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
/** The wall between two corners of an outline: a frame at its middle that looks out of it, and its length. */
function side(ring: readonly P2[], i: number): [Frame, number] {
  const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
  return [new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0]))), Math.hypot(q[0] - p[0], q[1] - p[1])];
}
function counter(b: DistrictBuilder, F: Frame, v: number, name: string, person: P2): void {
  const sells = mallStore('lobby', name);
  const [x, z] = F.g(0, v);
  if (sells) b.shopSpots.push({ ...sells, position: b.toWorld(x, 0, z), radius: 2.4, label: name });
  const [px, pz] = F.g(...person);
  standers(b, b.def.id, [{ x: px, y: 0, z: pz, yaw: F.yaw, pose: 'talk' }]);
}

// ---- Elara

/** Its glass: panes of one deep blue, a paler band of blinds here and there, thin frames. */
const blue = (b: DistrictBuilder): THREE.Material => curtain(b, {
  day: { cols: 16, rows: 8, w: 512, h: 512, paint(g, pw, ph) {
    for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) {
      const v = Math.round(b.rand() * 16) + (b.rand() < 0.16 ? 26 : 0);
      fill(g, `rgb(${20 + v},${84 + v},${168 + v})`, i * pw, j * ph, pw, ph);
      fill(g, `rgb(${12 + v},${58 + v},${128 + v})`, i * pw, (j + 0.74) * ph, pw, ph * 0.26);
    }
    for (let i = 0; i <= 16; i++) fill(g, 'rgba(170,200,232,0.6)', i * pw - 1, 0, 2, 512);
    for (let j = 0; j <= 8; j++) { fill(g, 'rgba(176,206,236,0.85)', 0, j * ph - 1, 512, 3); fill(g, 'rgba(160,190,222,0.5)', 0, (j + 0.74) * ph, 512, 1.5); }
  } },
  surface: { cols: 16, rows: 8, w: 512, h: 512, paint(g, pw, ph) {
    fill(g, shine(0.3, 0.92), 0, 0, 512, 512);
    for (let i = 0; i <= 16; i++) fill(g, shine(0.8, 0.4), i * pw - 1, 0, 2, 512);
    for (let j = 0; j <= 8; j++) fill(g, shine(0.8, 0.4), 0, j * ph - 1, 512, 3);
  } },
  night: { cols: 64, rows: 32, w: 1024, h: 512, paint(g, pw, ph) {
    fill(g, '#02060f', 0, 0, 1024, 512);
    for (let j = 0; j < 32; j++) for (let i = 0; i < 64; i++) if (b.rand() < 0.07) { const n = 1 + Math.floor(b.rand() * 3); g.globalAlpha = 0.4 + b.rand() * 0.6; fill(g, b.rand() < 0.75 ? '#ffd38c' : '#dfeaff', i * pw + 1, j * ph + 2, pw * n - 2, ph * 0.62); g.globalAlpha = 1; }
  } },
  rough: 0.55, metal: 0.95, lean: 0.008, sky: [1.2, 0.5], foot: { color: 0x16305a, y: ELARA.foot, reach: 22 }, lamp: 0.9,
});

function* elara(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const [O, E] = [ELARA.origin, ELARA];
  const [n0, n1, s1, s0] = local(E.tower, O);
  const X = E.steps.map((s) => s.x - O.x);
  const north = (x: number): P2 => [x, n0[1] + ((x - n0[0]) * (n1[1] - n0[1])) / (n1[0] - n0[0])];
  const south = (x: number): P2 => [x, s0[1] + ((x - s0[0]) * (s1[1] - s0[1])) / (s1[0] - s0[0])];
  const glass = new Faces();
  const o = { pane: 1.55, floor: E.floor, base: E.foot };
  // three steps, each shut only where the next one leaves it bare
  const bays: (readonly [P2[], number])[] = [[[n0, north(X[0]), south(X[0]), s0], E.steps[0].top], [[north(X[0]), north(X[1]), south(X[1]), south(X[0])], E.steps[1].top], [[north(X[1]), n1, s1, south(X[1])], E.steps[2].top]];
  for (const [i, [ring, top]] of bays.entries()) {
    glazed(glass, ring, E.foot - 0.5, top, o, (_l, w) => (w === 1 && i < 2) || (w === 3 && i > 0) ? null : 0xffffff);
    if (i < 2) glazed(glass, ring, bays[i + 1][1], top, o, (_l, w) => (w === 1 ? 0xffffff : null));
    roof(b, clockwise(ring), top - 1.1, std(b, { color: 0x6d747c, roughness: 0.9 }));
    belt(k.metal, ring, top - 0.3, top, 0.12, 0x9fb6d0);
    yield 'elara glass';
  }
  footprintColliders(b, [n0, n1, s1, s0], E.foot, E.steps[0].top, 8);
  const F = side([n0, n1, s1, s0], 2)[0]; // the long south wall: u to the right is east
  const L = side([n0, n1, s1, s0], 2)[1];
  const u = (x: number): number => x - O.x - F.x;
  // the prow over the corner: two blue blades that meet in a point
  const [D, W] = side([n0, n1, s1, s0], 3); // the cut end: u to the right is the south corner
  for (const [G, a, c, hi, lo] of [[F, -L / 2, -L / 2 + 22, 193.5, 183], [D, W / 2, W / 2 - 10, 193.5, 185.5]] as const) {
    const [l, r, hl, hr] = a < c ? [a, c, hi, lo] : [c, a, lo, hi];
    glass.quad(G.p(l, 183, 0.02), G.p(r, 183, 0.02), G.p(r, hr, 0.02), G.p(l, hl, 0.02), 0xffffff, 0, Math.abs(c - a) / 1.55, 0, 3);
    glass.quad(G.p(r, 183, -0.1), G.p(l, 183, -0.1), G.p(l, hl, -0.1), G.p(r, hr, -0.1), 0xb8c8dc, 0, Math.abs(c - a) / 1.55, 0, 3);
  }
  // open floors at that corner, cut into both walls: a dark mouth, slabs that reach out of it, glass before them
  const RAIL = 0xbfd8ea;
  const porch = (G: Frame, u0: number, u1: number, y: number, deep: number, slab = 0xb9b4a8): void => {
    box(k.plain, G, u0, u1, y - 0.32, y, 0, deep, slab);
    box(k.metal, G, u0 + 0.05, u1 - 0.05, y + 0.16, y + 1.05, deep - 0.1, deep - 0.04, RAIL, false);
    box(k.metal, G, u0, u1, y + 1.06, y + 1.14, deep - 0.14, deep, 0xe8eef2, false);
  };
  for (const [G, u0, u1] of [[F, -L / 2, -L / 2 + 15], [D, W / 2 - 5.4, W / 2]] as const) {
    box(k.plain, G, u0, u1, 159.6, 181, 0, 0.05, 0x1f2328, false);
    for (let i = 0; i < 5; i++) porch(G, u0, u1, 160 + i * 4.4, 1.5);
  }
  // two stacks of three balconies on the south wall and one on the north, the pale strips below them
  for (const [x, y] of [[366, 150], [423, 143]]) {
    for (let i = 0; i < 3; i++) porch(F, u(x), u(x + 11), y + i * E.floor * 1.4, 2.5, 0xd8d4ca);
    box(k.plain, F, u(x + 5.4), u(x + 6), E.foot, y - 0.4, 0, 0.4, 0xc7d2de);
  }
  box(k.plain, F, u(402), u(402.5), E.foot, 178, 0, 0.35, 0xc7d2de);
  const N = side([n0, n1, s1, s0], 0)[0];
  for (let i = 0; i < 3; i++) porch(N, -48, -36, 148 + i * E.floor * 1.4, 2.5, 0xd8d4ca);
  yield 'elara balconies';
  // the fin: a wedge of red glass that grows as it climbs, in two pieces with open floors between
  const red = new Faces();
  const at = (y: number): [number, number] => { const t = (y - E.fin.y0) / (E.fin.y1 - E.fin.y0); return [1.5 + t * 1.9, 0.9 + t * 7]; };
  const wedge = (y0: number, y1: number, lean = 0): void => {
    const n = Math.max(1, Math.round((y1 - y0) / E.floor));
    for (let i = 0; i < n; i++) for (const [from, to, c] of [[0, 0.76, 0xe0202c], [0.76, 1, 0x8a0f18]] as const) {
      const [a, z] = [y0 + ((y1 - y0) * (i + from)) / n, y0 + ((y1 - y0) * (i + to)) / n];
      const [[w0, d0], [w1, d1]] = [at(a), at(z)];
      const [m, up] = [E.fin.u, i === n - 1 && to === 1 ? lean : 0];
      red.quad(D.p(m - w0, a, d0), D.p(m + w0, a, d0), D.p(m + w1, z + up, d1), D.p(m - w1, z + up, d1), c);
      red.quad(D.p(m + w0, a, d0), D.p(m + w0, a, 0), D.p(m + w1, z, 0), D.p(m + w1, z + up, d1), shade(c, 0.82));
      red.quad(D.p(m - w0, a, 0), D.p(m - w0, a, d0), D.p(m - w1, z + up, d1), D.p(m - w1, z, 0), shade(c, 0.88));
      if (to === 1) for (const s of [-1, 1]) k.metal.bar(D.p(m + s * w0, a, d0 + 0.03), D.p(m + s * w1, z, d1 + 0.03), 0.1, 0xf08a88);
    }
    const [[wb, db], [wt, dt]] = [at(y0), at(y1)];
    red.quad(D.p(E.fin.u - wb, y0, 0), D.p(E.fin.u + wb, y0, 0), D.p(E.fin.u + wb, y0, db), D.p(E.fin.u - wb, y0, db), 0x6e0c14);
    red.quad(D.p(E.fin.u - wt, y1 + lean, dt), D.p(E.fin.u + wt, y1 + lean, dt), D.p(E.fin.u + wt, y1, 0), D.p(E.fin.u - wt, y1, 0), 0xc01c28);
  };
  wedge(E.fin.y0, E.fin.gap[0]);
  wedge(E.fin.gap[1], E.fin.y1 - 3.4, 3.4);
  for (const y of [E.fin.gap[0] + 0.5, E.fin.gap[0] + 4.2, E.fin.gap[0] + 8]) {
    const [w, d] = at(y);
    box(red, D, E.fin.u - w, E.fin.u + w, y, y + 1, 0, d, 0xc01c28);
    box(k.metal, D, E.fin.u - w, E.fin.u + w, y + 1.1, y + 1.9, d - 0.1, d - 0.05, RAIL, false);
  }
  red.mesh(b, paint(b, { roughness: 0.18, metalness: 0.45 }, 0.04, 0.5, 1));
  glass.mesh(b, blue(b));
  yield 'elara fin';
  // what stands on the roof, and the name along the top of both long walls
  box(k.plain, F, u(338), u(380), 178, 187.5, -17, -5, 0x3b4048);
  for (const [G, m] of [[F, u(343)], [N, 14]] as const) raised(k, G, words('Hilton Grand Vacations', "600 #px Candara, Optima, 'Segoe UI', sans-serif", 44, 4.6), m, 173.6, 0.75, 0.45, 0xffffff, 0xc7ccd2);
  yield 'elara name';
}

const portholes = (n: number): Paint => (g, w, h) => {
  g.fillStyle = '#26282a'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.48, 0, 7); g.fill();
  g.strokeStyle = '#6d6c6a'; g.lineWidth = w * 0.05; g.stroke();
  for (let i = 1; i < 9; i++) fill(g, n % 2 ? '#3a3b3d' : '#434446', w * 0.14, (h * i) / 9, w * 0.72, 3);
};
const lobby: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#e8c48c' : '#3f5360', 0, 0, w, h);
  fill(g, dark ? '#a87848' : '#2c3a44', 0, h * 0.62, w, h * 0.38);
  if (dark) for (let i = 0; i < 9; i++) fill(g, '#fff3d6', w * (0.05 + i * 0.105), h * (0.14 + (i % 2) * 0.06), w * 0.02, h * 0.07);
  for (let i = 0; i <= 12; i++) fill(g, '#1f2226', (w * i) / 12 - 2, 0, 4, h);
  for (const y of [0.01, 0.42, 0.98]) fill(g, '#1f2226', 0, h * y - 2, w, 5);
};
const board: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#3a3230' : '#4b4240', 0, 0, w, h);
  const ink = dark ? '#fff8ec' : '#f4f1ea';
  type(g, 'ELARA', w / 2, h * 0.2, w * 0.62, h * 0.12, { font: "300 90px Futura, 'Century Gothic', 'Segoe UI', sans-serif", color: ink });
  type(g, 'HILTON CLUB', w / 2, h * 0.3, w * 0.36, h * 0.045, { font: "400 60px 'Century Gothic', 'Segoe UI', sans-serif", color: ink });
  fill(g, ink, w * 0.3, h * 0.335, w * 0.4, 2);
  type(g, 'HILTON GRAND VACATIONS CLUB', w / 2, h * 0.375, w * 0.84, h * 0.045, { font: "400 60px 'Century Gothic', 'Segoe UI', sans-serif", color: ink });
  type(g, '80 EAST HARMON AVENUE', w / 2, h * 0.6, w * 0.8, h * 0.05, { font: "400 60px 'Century Gothic', 'Segoe UI', sans-serif", color: ink });
  for (const [i, s] of ['SELF PARKING', 'VALET PARKING', 'TAXI PICK-UP'].entries()) type(g, `← ${s}`, w * 0.5, h * (0.7 + i * 0.065), w * 0.56, h * 0.048, { font: "400 60px 'Century Gothic', 'Segoe UI', sans-serif", color: ink });
};
const beach: Paint = (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  for (const [t, c] of [[0, '#2f9fd8'], [0.4, '#aee4f4'], [0.42, '#19a0b4'], [0.68, '#7fe0d8'], [0.72, '#f8e6c0'], [1, '#e8c890']] as const) s.addColorStop(t, c);
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8484a'; g.beginPath(); g.arc(w * 0.32, h * 0.7, w * 0.26, Math.PI, 0); g.fill();
  fill(g, '#ffffff', w * 0.31, h * 0.7, w * 0.02, h * 0.2);
  g.fillStyle = '#ffffff'; for (const x of [0.18, 0.32, 0.46]) { g.beginPath(); g.moveTo(w * 0.32, h * 0.7 - w * 0.26); g.lineTo(w * x, h * 0.7); g.lineTo(w * (x + 0.05), h * 0.7); g.fill(); }
  type(g, 'STAY HERE.', w * 0.5, h * 0.12, w * 0.8, h * 0.07, { font: "bold 80px 'Century Gothic', Arial, sans-serif", color: '#ffffff' });
  type(g, 'LOU DID.', w * 0.5, h * 0.2, w * 0.6, h * 0.06, { font: "bold 80px 'Century Gothic', Arial, sans-serif", color: '#ffffff' });
  if (dark) { g.globalAlpha = 0.12; fill(g, '#ffffff', 0, 0, w, h); g.globalAlpha = 1; }
};
function* elaraLow(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  const [O, E] = [ELARA.origin, ELARA];
  const ring = local(E.low, O);
  const SLATE = 0x565150;
  k.plain.prism(ring, 0, E.foot, SLATE, false, 0x7f7c78);
  footprintColliders(b, ring, 0, E.foot + 1);
  belt(k.plain, ring, E.foot, E.foot + 1.1, 0.1, 0x3f3b3a);
  const holes = [0, 1].map((n) => k.art.cell(80, 80, portholes(n)));
  const inside = k.art.cell(512, 180, lobby);
  yield 'elara low walls';
  let run = 0;
  for (let i = 1; i < ring.length; i++) {
    const [F, l] = side(ring, i);
    // panels: joints across at three heights, uprights as they come round the curve
    for (const y of [3.9, 7.9, 11.9]) box(k.plain, F, -l / 2, l / 2, y, y + 0.05, 0, 0.02, 0x35312f, false);
    const n = Math.max(1, Math.round(l / 3.4));
    for (let j = 0; j < n; j++) box(k.plain, F, -l / 2 + (l * j) / n - 0.025, -l / 2 + (l * j) / n + 0.025, 0, E.foot, 0, 0.02, 0x35312f, false);
    const z = F.z + O.z;
    if (z > 684 && F.x + O.x < 324 && l > 3) { hangCell(k.art, holes[run++ % 2], F, 0, 11.8, 2.3, 2.3, 0.05); plate(k.plain, F.at(0, 0), arc(0, 12.95, 1.35, 1.35, 0.3, Math.PI - 0.3, 8), 0.5, 0x2f2c2b, 0.45); }
    if (i % 8 === 0) yield 'elara panels';
  }
  // the hall behind the drive: glass along the hollow of the curve, a roof on thin posts before it
  const D = new Frame(E.door.x - O.x, E.door.z - O.z, 0);
  hangCell(k.art, inside, D, 0, 0, 14.6, 5.2, 0.5);
  box(k.plain, D, -7.5, 7.5, 5.2, 5.75, 0, 1.5, 0x2f2c2b);
  raised(k, D, words('ELARA', "300 #px Futura, 'Century Gothic', 'Segoe UI', sans-serif", 5.4, 1.15), 0, 7, 0.62, 0.14, 0xffffff, 0xb9b4ae);
  box(k.lamp, D, -7, 7, 5.05, 5.2, 1, 1.3, 0xffe2b0, false);
  b.light(0xffe2b8, 9, 16, ...D.p(0, 4.4, 3), 0);
  counter(b, D, 2.1, 'Elara Front Desk', [2.9, 1.5]);
  // the board at the corner of the resort's own street, and the tall screen on Harmon Avenue
  const S = new Frame(265.5 - O.x, 741 - O.z, -Math.PI / 4);
  box(k.plain, S, -3.2, 3.2, 0, 9.4, -0.6, 0, 0x4b4240);
  hangCell(k.art, k.art.cell(300, 440, board), S, 0, 0.1, 6.3, 9.2, 0.04);
  box(k.plain, S, -4.4, 4.4, 0, 0.5, -1.4, 0.9, 0x2f2c2b);
  solid(b, S, -4.4, 4.4, -1.4, 0.9, 0, 0.5);
  solid(b, S, -3.2, 3.2, -0.6, 0, 0, 9.4);
  const T = new Frame(424 - O.x, 740 - O.z, -Math.PI / 2);
  box(k.plain, T, -3.3, 3.3, 0, 21.5, -0.7, 0.7, 0x3b3735);
  const ad = k.art.cell(280, 560, beach);
  for (const [G, m] of [[T, 0], [T.at(0, 0, Math.PI), 0]] as const) { hangCell(k.art, ad, G, m, 5.4, 6, 12.6, 0.74); raised(k, G, words('ELARA', "400 #px Futura, 'Century Gothic', 'Segoe UI', sans-serif", 4.6, 1), 0, 19.4, 0.74, 0.12, 0xffffff, 0x9a958f); }
  solid(b, T, -3.3, 3.3, -0.7, 0.7, 0, 21.5);
  yield 'elara boards';
  const green: number[] = [];
  for (const x of [276, 283, 290, 330, 337]) green.push(FAN, x, 746.5, 10 + (x % 3));
  for (const x of [376, 383, 390, 397, 404, 411, 432, 439]) green.push(FAN, x, 745, 10 + (x % 3));
  for (const x of [397, 402, 407]) green.push(HEDGE, x, 719.4, 0.9);
  yield* plant(b, green, O, blocked);
  yield* k.finish();
}

// ---- Marriott's Grand Chateau

const mouth = (n: number): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#a37b3c' : '#2b2723', 0, 0, w, h);
  fill(g, dark ? '#d8a858' : '#3a352f', 0, 0, w, h * 0.28);
  for (let i = 0; i < 2; i++) fill(g, ['#8a8f94', '#7a2f2a', '#c9c6bf', '#2f4258'][(n + i) % 4], w * (0.1 + i * 0.46), h * 0.55, w * 0.34, h * 0.3);
  if (dark) fill(g, '#fff0c4', w * (0.2 + (n % 3) * 0.24), h * 0.08, w * 0.2, h * 0.07);
  fill(g, dark ? '#5a4426' : '#1c1916', 0, h * 0.85, w, h * 0.15);
};
const archWindow: Paint = (g, w, h, dark) => {
  g.fillStyle = '#efe4cd'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, w / 2); g.arc(w / 2, w / 2, w / 2, Math.PI, 0); g.lineTo(w, h); g.fill();
  g.fillStyle = dark ? '#ffcb80' : '#36302a'; g.beginPath(); g.moveTo(w * 0.12, h * 0.97); g.lineTo(w * 0.12, w / 2); g.arc(w / 2, w / 2, w * 0.38, Math.PI, 0); g.lineTo(w * 0.88, h * 0.97); g.fill();
  g.strokeStyle = '#3f3427'; g.lineWidth = 4;
  for (const x of [0.31, 0.5, 0.69]) { g.beginPath(); g.moveTo(w * x, h * 0.97); g.lineTo(w * x, w * 0.5); g.stroke(); }
  for (const a of [0.5, 1.05, 1.57, 2.1, 2.64]) { g.beginPath(); g.moveTo(w / 2, w / 2); g.lineTo(w / 2 - Math.cos(a) * w * 0.38, w / 2 - Math.sin(a) * w * 0.38); g.stroke(); }
  fill(g, '#3f3427', w * 0.12, w * 0.49, w * 0.76, 5); fill(g, '#3f3427', w * 0.12, h * 0.7, w * 0.76, 4);
};
const dormer: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#fff0c0' : '#f3ead6', 0, h * 0.2, w, h * 0.8);
  g.fillStyle = dark ? '#ffe9a8' : '#f3ead6'; g.beginPath(); g.moveTo(0, h * 0.22); g.quadraticCurveTo(w / 2, -h * 0.12, w, h * 0.22); g.fill();
  fill(g, dark ? '#4a3a22' : '#2b2a2c', w * 0.24, h * 0.32, w * 0.52, h * 0.58);
  fill(g, dark ? '#ffd68a' : '#4b4c50', w * 0.28, h * 0.35, w * 0.44, h * 0.24);
  fill(g, '#efe4cd', w * 0.48, h * 0.32, w * 0.04, h * 0.58); fill(g, '#efe4cd', w * 0.24, h * 0.6, w * 0.52, 3);
};
const sun: Paint = (g, w, h, dark) => {
  g.fillStyle = dark ? '#ffd428' : '#f2c21c'; g.beginPath(); g.moveTo(w * 0.04, h); g.lineTo(w * 0.04, h * 0.16); g.quadraticCurveTo(w / 2, -h * 0.1, w * 0.96, h * 0.16); g.lineTo(w * 0.96, h); g.fill();
  const ink = '#241a10';
  g.strokeStyle = ink; g.lineWidth = w * 0.014;
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i * Math.PI) / 8; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * w * 0.07, h * 0.36 + Math.sin(a) * w * 0.07); g.lineTo(w / 2 + Math.cos(a) * w * 0.12, h * 0.36 + Math.sin(a) * w * 0.12); g.stroke(); }
  g.beginPath(); g.arc(w / 2, h * 0.36, w * 0.05, Math.PI, 0); g.stroke();
  type(g, 'Marriott', w / 2, h * 0.47, w * 0.5, h * 0.15, { font: "italic bold 90px Georgia, serif", color: ink });
  type(g, 'VACATION CLUB', w / 2, h * 0.62, w * 0.72, h * 0.11, { font: 'bold 70px Georgia, serif', color: ink });
  fill(g, ink, w * 0.14, h * 0.71, w * 0.72, 3);
  type(g, 'GRAND CHATEAU', w / 2, h * 0.81, w * 0.66, h * 0.1, { font: '70px Georgia, serif', color: ink });
};
function* chateauGarage(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  const [O, C] = [CHATEAU.origin, CHATEAU];
  const ring = local(C.garage, O);
  const [TAN, TRIM] = [0xb39a7c, 0xf3ecdc];
  k.plain.prism(ring, 0, C.garageTop, TAN);
  roof(b, clockwise(ring), C.garageTop + 0.03, std(b, { color: 0xb8b0a2, roughness: 0.95 }));
  footprintColliders(b, ring, 0, C.garageTop + 1);
  const [gaps, arch] = [[0, 1, 2, 3].map((n) => k.art.cell(190, 60, mouth(n))), k.art.cell(120, 150, archWindow)];
  yield 'chateau garage';
  for (let i = 0; i < ring.length; i++) {
    const [F, l] = side(ring, i);
    if (l < 3) continue;
    const n = Math.max(1, Math.round(l / 7.2));
    const w = l / n;
    for (let j = 0; j < n; j++) {
      const u = -l / 2 + w * (j + 0.5);
      for (let r = 0; r < 3; r++) hangCell(k.art, gaps[(j * 3 + r + i) % 4], F, u, 6.5 + r * 3.05, w * 0.78, 1.55, 0.04);
      if (i !== 11) hangCell(k.art, arch, F, u, 0.7, Math.min(3, w * 0.5), 3.7, 0.05);
      box(k.plain, F, u - w / 2 - 0.5, u - w / 2 + 0.5, 0, 15, 0, 0.4, 0xbfa788, false);
      box(k.plain, F, u - w / 2 - 0.62, u - w / 2 + 0.62, 13.9, 14.5, 0, 0.55, TRIM);
    }
    for (let y = 0.6; y < 5; y += 0.62) box(k.plain, F, -l / 2, l / 2, y, y + 0.06, 0, 0.015, 0x8f7a60, false);
    if (i % 3 === 0) yield 'chateau openings';
  }
  belt(k.plain, ring, 5.3, 5.9, 0.35, TRIM);
  belt(k.plain, ring, 15.1, 15.8, 0.55, TRIM);
  belt(k.plain, ring, 15.8, 17, 0.2, 0xcbb698);
  // the way in on the west: black awnings, a lit hall behind, the name on its wall by the street
  const D = new Frame(C.door.x - O.x, C.door.z - O.z, -Math.PI / 2);
  const hall = k.art.cell(420, 170, lobby);
  hangCell(k.art, hall, D, 0, 0, 9, 3.7, 0.1);
  for (const [u, w, y, r] of [[0, 7.2, 3.9, 2.3]] as const) for (let i = 0; i < 6; i++) {
    const [a0, a1] = [(i * Math.PI) / 12, ((i + 1) * Math.PI) / 12];
    const p = (a: number, q: number): P3 => D.p(u + q * w, y + Math.sin(a) * r, 0.2 + Math.cos(a) * 3.4);
    k.metal.quad(p(a0, -1), p(a0, 1), p(a1, 1), p(a1, -1), 0x1d2024);
    for (const s of [-1, 1]) { const m = D.p(u + s * w, y, 0.2); if (s > 0) k.metal.tri(p(a0, s), m, p(a1, s), 0x15171a); else k.metal.tri(m, p(a0, s), p(a1, s), 0x15171a); }
  }
  b.light(0xffdca8, 9, 15, ...D.p(0, 3.4, 4), 0);
  counter(b, D, 2.2, 'Grand Chateau Front Desk', [2.8, 1.5]);
  const S = new Frame(C.sign.x - O.x, C.sign.z - O.z, -Math.PI / 2);
  box(k.plain, S, -4.6, 4.6, 0, 1.1, -1, 1, 0xc4ad8e);
  for (const s of [-1, 1]) {
    box(k.plain, S, s * 3.9 - 0.75, s * 3.9 + 0.75, 0, 6.2, -0.8, 0.8, 0xb39a7c);
    for (let y = 0.7; y < 6; y += 0.6) box(k.plain, S, s * 3.9 - 0.79, s * 3.9 + 0.79, y, y + 0.07, -0.84, 0.84, 0x8f7a60, false);
    box(k.plain, S, s * 3.9 - 1, s * 3.9 + 1, 6.2, 6.7, -1, 1, TRIM);
    for (const v of [-1.05, 1.05]) { box(k.lamp, S, s * 3.9 - 0.16, s * 3.9 + 0.16, 4.5, 5.1, v - 0.12, v + 0.12, 0xffd890); box(k.metal, S, s * 3.9 - 0.2, s * 3.9 + 0.2, 5.1, 5.22, v - 0.16, v + 0.16, 0x26221e); }
  }
  const top = arc(0, 6.4, 3.2, 1.7, 0, Math.PI, 14);
  plate(k.plain, S, [[-3.2, 1.1], [3.2, 1.1], ...top], 0.45, 0xb08a55, 0.9);
  for (let i = 1; i < top.length; i++) k.plain.bar(S.p(top[i - 1][0], top[i - 1][1], 0), S.p(top[i][0], top[i][1], 0), 1.1, TRIM);
  const face = k.art.cell(440, 340, sun);
  for (const G of [S, S.at(0, 0, Math.PI)]) { hangCell(k.art, face, G, 0, 1.5, 5, 4, 0.5); box(k.plain, G, -0.5, 0.5, 6.4, 7.5, 0.45, 0.62, TRIM); }
  solid(b, S, -4.7, 4.7, -1, 1, 0, 6.7);
  b.light(0xffe08a, 5, 10, ...S.p(0, 3, 3), 0);
  // the pool deck on the garage, in the corner of two wings
  const P = new Frame(296 - O.x, 867 - O.z, 0);
  box(k.plain, P, -14, 14, C.garageTop, C.garageTop + 0.25, -6.4, 6.4, 0xe4d9c2);
  box(k.metal, P, -8, 5, C.garageTop + 0.25, C.garageTop + 0.3, -3.2, 3.2, 0x2fa8cc);
  for (let i = 0; i < 9; i++) box(k.plain, P, -11 + i * 2.4, -10.2 + i * 2.4, C.garageTop + 0.25, C.garageTop + 0.62, 4, 5.8, i % 3 ? 0xffffff : 0x2f6fae);
  for (let i = 0; i < 4; i++) box(k.plain, P, 7 + (i % 2) * 3, 9.4 + (i % 2) * 3, C.garageTop + 2.6, C.garageTop + 2.8, -5 + Math.floor(i / 2) * 4, -2.6 + Math.floor(i / 2) * 4, 0x2f6fae);
  yield 'chateau court';
  const green: number[] = [];
  for (const [x, z, h] of [[268.5, 795, 6.2], [264.5, 799, 5.8], [270, 806.5, 6], [268, 848, 6.2], [258, 846, 5.8], [257, 836.5, 5.4], [257, 817, 5.4]]) green.push(DATE, x, z, h);
  for (const z of [821.5, 831.5]) green.push(HEDGE, 256, z, 0.9);
  yield* plant(b, green, O, blocked);
}
function* chateauWings(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const [O, C] = [CHATEAU.origin, CHATEAU];
  const o = { ...C.flats, walls: C.flats.walls.map(([p, s]): readonly [P2, string] => [local([p], O)[0], s]) };
  const [glass, plain] = [new Faces(), new Faces()];
  yield* flats(glass, plain, o);
  const ring = o.walls.map(([p]) => p);
  const STONE = 0xf1e7d2;
  for (const y of C.belts) { belt(plain, ring, y - 0.5, y + 0.4, 0.75, STONE); belt(plain, ring, y - 1.1, y - 0.5, 0.5, 0xe2d3b6); }
  belt(plain, ring, C.course - 0.2, C.course + 0.2, 0.4, STONE);
  belt(plain, ring, o.top - 1.6, o.top - 0.6, 0.6, 0xe2d3b6);
  belt(plain, ring, o.top - 0.6, o.top + 0.7, 1.15, STONE);
  footprintColliders(b, ring, C.garageTop, o.top, 6);
  glass.mesh(b, flatsPaint(b, o));
  plain.mesh(b, washed(b, { roughness: 0.85, vertexColors: true }, 0.14));
  yield 'chateau walls';
  // the roof: green copper that leans in, seams down it, a row of lit dormers, a round eye between some
  const y0 = o.top + 0.7;
  const inner = grown(ring, -2.6);
  const copper = new Faces();
  const cell = k.art.cell(90, 130, dormer);
  for (let i = 0; i < ring.length; i++) {
    const [p, q, r, s] = [ring[i], ring[(i + 1) % ring.length], inner[(i + 1) % ring.length], inner[i]];
    const [F, l] = side(ring, i);
    const n = Math.max(2, Math.round(l / 0.9));
    const lerp = (a: P2, c: P2, t: number, y: number): P3 => [a[0] + (c[0] - a[0]) * t, y, a[1] + (c[1] - a[1]) * t];
    for (let j = 0; j < n; j++) for (const [h0, h1, c] of [[0, 0.42, 0x8fd0a0], [0.42, 1, 0x4f9878]] as const) {
      const [t0, t1] = [j / n, (j + 1) / n];
      const at = (t: number, h: number): P3 => { const [a, c2] = [lerp(p, q, t, y0), lerp(s, r, t, C.roofTop)]; return [a[0] + (c2[0] - a[0]) * h, a[1] + (c2[1] - a[1]) * h, a[2] + (c2[2] - a[2]) * h]; };
      copper.quad(at(t1, h0), at(t0, h0), at(t0, h1), at(t1, h1), j % 2 ? c : shade(c, 0.86));
    }
    if (l < 6.5) continue;
    const m = Math.max(1, Math.round(l / 5));
    for (let j = 0; j < m; j++) {
      const u = -l / 2 + (l * (j + 0.5)) / m;
      box(k.plain, F, u - 0.85, u + 0.85, y0, y0 + 2.6, -2, 0.25, 0xefe4cd);
      hangCell(k.art, cell, F, u, y0 + 0.1, 2.1, 3.1, 0.3);
      box(k.lamp, F, u - 1.5, u - 1.2, y0 + 0.1, y0 + 0.25, 0.1, 0.4, 0xf4ffb0);
    }
    if (i % 4 === 3) yield 'chateau copper';
  }
  copper.mesh(b, paint(b, { roughness: 0.55, metalness: 0.25 }, 0, 0.62, 1));
  belt(k.plain, inner, C.roofTop - 0.3, C.roofTop + 0.3, 0.3, 0xe2d3b6);
  roof(b, clockwise(inner), C.roofTop, std(b, { color: 0x9c968a, roughness: 0.95 }));
  const at = (x: number, z: number): P2 => [x - O.x, z - O.z];
  for (const [x, z, w, d, h] of [[297, 822, 9, 12, 6], [308, 846, 16, 8, 5], [329, 850, 8, 10, 4.4]]) { const [px, pz] = at(x, z); k.plain.box(px, C.roofTop + h / 2, pz, w, h, d, 0, 0xdcc8a6); }
  for (const [x, z] of [[288.6, 800], [288.6, 830], [304.4, 806], [282, 838.6], [300, 854.4], [337.4, 846], [320.6, 864]]) { const [px, pz] = at(x, z); k.plain.box(px, C.roofTop + 1.6, pz, 1.7, 3.8, 1.7, 0, 0xe2d3b6); urn(k.plain, px, pz, 2.2, 0xe2d3b6, C.roofTop + 3.5); }
  yield 'chateau roof';
  yield* k.finish();
}

// ---- Polo Towers

function* polo(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const [O, P] = [POLO.origin, POLO];
  const o = { ...P.flats, walls: P.flats.walls.map(([p, s]): readonly [P2, string] => [local([p], O)[0], s]) };
  const ring = o.walls.map(([p]) => p);
  const [glass, plain] = [new Faces(), new Faces()];
  const PINK = 0xd3ab9a;
  plain.prism(ring, 0, o.foot, 0x9c7364);
  belt(plain, ring, o.foot - 0.5, o.foot, 0.3, 0xe4c4b4);
  yield* flats(glass, plain, o);
  belt(plain, ring, o.top - 0.6, o.top + 1.4, 0.35, PINK);
  roof(b, clockwise(ring), o.top + 0.3, std(b, { color: 0xb3a79c, roughness: 0.95 }));
  footprintColliders(b, ring, 0, o.top);
  glass.mesh(b, flatsPaint(b, o));
  plain.mesh(b, washed(b, { roughness: 0.88, vertexColors: true }, 0.12));
  yield 'polo walls';
  // violet light: down every outer corner and along the edge of the roof
  const VIOLET = 0xb07cff;
  for (let i = 0; i < ring.length; i++) {
    const [F, l] = side(ring, i);
    box(k.lamp, F, -l / 2, l / 2, o.top + 1.3, o.top + 1.5, 0.3, 0.46, VIOLET, false);
    if (![1, 2, 7, 8].includes(i)) box(k.lamp, F, l / 2 - 0.22, l / 2 + 0.02, 5, o.top + 1.3, 0.3, 0.46, VIOLET, false);
  }
  // the lift houses with their slanted ends, and the name in bulbs on the two long outer walls
  for (const [x, z, w, d, h] of [[132, 929, 12, 16, 7.5], [198.6, 930, 12, 16, 7.5], [165.5, 929, 20, 12, 4.2]]) k.plain.box(x - O.x, o.top + h / 2, z - O.z, w, h, d, 0, PINK);
  for (const [i, s] of [[0, 1], [4, 1], [6, 1], [10, 1]] as const) { const [F, l] = side(ring, i); sheetOf(k.plain, F, [-l / 2 * s, o.top + 1.4, 0], [l / 2 * s, o.top + 1.4, 0], [l / 2 * s, o.top + 5.4, -5], [-l / 2 * s, o.top + 5.4, -5], 0x7a4f42); box(k.plain, F, -l / 2, l / 2, o.top, o.top + 5.4, -5.4, -5, 0x7a4f42); for (const q of [-1, 1]) { const [a, c, e] = [F.p(q * l / 2, o.top + 1.4, 0), F.p(q * l / 2, o.top + 1.4, -5), F.p(q * l / 2, o.top + 5.4, -5)]; if (q > 0) k.plain.tri(a, c, e, PINK); else k.plain.tri(c, a, e, PINK); } }
  for (const i of [5, 11]) { const [F] = side(ring, i); raised(k, F, words('POLO TOWERS', BLOCK_FONT, 19, 2.5), 0, o.top - 1.6, 0.5, 0.3, 0xffd45a, 0x8a5a1e); }
  yield 'polo name';
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear2, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => clear2.blocks(x, z, r);
  const ids: string[] = [];
  for (const [t, vertices, pieces] of [
    [ELARA, 60000, [elara, (b: DistrictBuilder) => elaraLow(b, blocked)]],
    [CHATEAU, 60000, [(b: DistrictBuilder) => chateauGarage(b, blocked), chateauWings]],
    [POLO, 50000, [polo]],
  ] as const) ids.push(...await raiseDistrict(tidy, { id: t.id, zone: t.zone, origin: t.origin, site: t.site, seenFrom: 900, paving: null, estimate: { vertices, geometryMB: vertices / 18000, canvasMB: 20 }, pieces }));
  return ids;
}
