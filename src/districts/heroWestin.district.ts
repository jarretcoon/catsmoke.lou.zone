// The Westin Las Vegas, after photographs. Numbers: westinPlan.ts; walls of rooms: flatsKit.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mallStore } from '../world/mallCatalogs.ts';
import { ROMAN_FONT, SANS_FONT, words } from './boneyardKit.ts';
import { raised } from './civicKit.ts';
import { flats, flatsPaint } from './flatsKit.ts';
import type { Flats } from './flatsKit.ts';
import { Frame, Kit, box, hangCell, local, plate, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders, roof } from './heroNynyKit.ts';
import { std } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { fill, type } from './placeKit.ts';
import { DATE, FAN, HEDGE, SHRUB, plant } from './plantingKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { clockwise } from './towerGlass.ts';
import { WESTIN as W } from './westinPlan.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const O = W.origin;
const [CREAM, GRAY, TAUPE, TAN, CAP, DARK] = [0xf4f0e4, 0x70777d, 0x8b8574, 0xcdc0a4, 0x7b8287, 0x2b3036];
function side(ring: readonly P2[], i: number): [Frame, number] {
  const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
  return [new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0]))), Math.hypot(q[0] - p[0], q[1] - p[1])];
}
const put = (walls: readonly (readonly [P2, string])[]): Flats['walls'] => walls.map(([p, s]) => [local([p], O)[0], s]);

function* tower(b: DistrictBuilder, k: Kit): Generator<string> {
  const base = { pier: CREAM, slab: CREAM, rail: GRAY, deep: 1, floor: W.floor, paint: { wall: '#ffffff', glass: [34, 92, 122] as const, frame: '#dfe3e2' } };
  const o: Flats = { ...base, foot: W.foot, top: W.crown, walls: put(W.rooms) };
  const ring = o.walls.map(([p]) => p);
  const [glass, plain] = [new Faces(), new Faces()];
  yield* flats(glass, plain, o, undefined, (i) => (W.hasRooms[i] ? CREAM : i === 5 ? DARK : TAUPE));
  // the gray crown: a floor of wide windows, then bays two floors high between fins that lean back as they rise
  yield* flats(glass, plain, { ...o, pier: GRAY, foot: W.crown, top: W.tall, floor: W.tall - W.crown, walls: put(W.bays) }, (i) => (W.hasRooms[i] ? W.tall : W.crown));
  yield* flats(glass, plain, { ...o, pier: GRAY, foot: W.tall, top: W.top, floor: (W.top - W.tall) / 2, walls: put(W.talls) }, (i) => (W.hasRooms[i] ? W.top : W.tall));
  for (let i = 0; i < ring.length; i++) {
    const [F, l] = side(ring, i);
    if (!W.hasRooms[i]) { box(plain, F, -l / 2, l / 2, W.crown, W.top + 0.4, -0.3, 0.3, i === 5 ? DARK : TAUPE); continue; }
    const n = i ? 7 : 14;
    const [from, step] = i ? [-l / 2, l / n] : [-l / 2 + (l * 5) / (10 + 14 * 8.2), (l * 8.2) / (10 + 14 * 8.2)];
    box(plain, F, -l / 2, l / 2, W.crown - 0.35, W.crown + 0.25, 0, 0.55, GRAY);
    box(plain, F, -l / 2, l / 2, W.tall - 0.3, W.tall + 0.35, 0, 0.7, GRAY);
    for (let j = 0; j <= n; j++) {
      const u = from + step * j;
      const [a, c] = [u - 0.75, u + 0.75];
      plain.quad(F.p(a, W.tall, 1.25), F.p(c, W.tall, 1.25), F.p(c, W.top, 0.45), F.p(a, W.top, 0.45), GRAY);
      plain.quad(F.p(c, W.tall, 1.25), F.p(c, W.tall, 0), F.p(c, W.top, 0), F.p(c, W.top, 0.45), 0x646b70);
      plain.quad(F.p(a, W.tall, 0), F.p(a, W.tall, 1.25), F.p(a, W.top, 0.45), F.p(a, W.top, 0), 0x646b70);
    }
    box(plain, F, -l / 2 - 0.3, l / 2 + 0.3, W.top, W.top + 0.9, -0.5, 1, 0x5b6267);
  }
  roof(b, clockwise(ring), W.top + 0.2, std(b, { color: 0xbdb9ae, roughness: 0.95 }));
  footprintColliders(b, ring, 0, W.top);
  yield 'westin walls';
  // the shaft in the middle, its long blue window and the box with the name
  const [p, q] = local([W.shaft.from, W.shaft.to], O);
  const S = new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0])));
  const wide = Math.hypot(q[0] - p[0], q[1] - p[1]);
  for (const s of [-1, 1]) glass.quad(S.p(s < 0 ? -wide / 2 : 4.6, W.foot, 0.32), S.p(s < 0 ? -4.6 : wide / 2, W.foot, 0.32), S.p(s < 0 ? -4.6 : wide / 2, W.top, 0.32), S.p(s < 0 ? -wide / 2 : 4.6, W.top, 0.32), 0x7d8f9c, 8 * (s + 3), 8 * (s + 3) + 1, 0, 13);
  box(plain, S, -4.6, 4.6, W.foot, W.shaft.top - 3.6, -4, 2.2, GRAY);
  for (const u of [-3.1, 3.1]) box(plain, S, u - 0.5, u + 0.5, W.foot, W.shaft.top - 3.6, 2.2, 2.5, 0x666d72);
  glass.quad(S.p(-1.9, 25, 2.26), S.p(1.9, 25, 2.26), S.p(1.9, 48, 2.26), S.p(-1.9, 48, 2.26), 0xcfe8f4, 80, 82, 0, 7.6);
  glass.quad(S.p(-0.5, W.foot, 2.26), S.p(0.5, W.foot, 2.26), S.p(0.5, 24.6, 2.26), S.p(-0.5, 24.6, 2.26), 0xcfe8f4, 88, 89, 0, 5);
  const [y0, y1] = [W.shaft.top - 3.8, W.shaft.top];
  box(plain, S, -5.6, 5.6, y0, y1, -4.4, 3.4, 0x5f666b);
  box(plain, S, -6.2, 6.2, y1, y1 + 0.7, -5, 4.2, 0x4c5257);
  raised(k, S, words('WESTIN', ROMAN_FONT, 9.6, 1.9), 0, (y0 + y1) / 2, 3.42, 0.25, 0xf4f6f6, 0x9aa2a6);
  glass.mesh(b, flatsPaint(b, o));
  plain.mesh(b, washed(b, { roughness: 0.88, vertexColors: true }, 0.16));
  yield 'westin crown';
}

function* podium(b: DistrictBuilder, k: Kit): Generator<string> {
  const f = new Faces();
  const [low, deck, over] = [local(W.podium, O), local(W.deck, O), local(W.canopy, O)];
  f.prism(low, 0, W.foot, TAN, false, 0xc4bca9);
  belt(f, low, W.foot - 0.7, W.foot + 0.35, 0.22, CAP);
  belt(f, low, 0, 1, 0.08, 0xb3a588);
  footprintColliders(b, low, 0, W.foot);
  f.prism(deck, 0, W.deckTop, TAN, false, 0xb9a98c);
  belt(f, deck, W.deckTop, W.deckTop + 1.1, 0.2, TAN);
  belt(f, deck, W.deckTop + 1.1, W.deckTop + 1.3, 0.3, CAP);
  footprintColliders(b, deck, 0, W.deckTop);
  // the pool on that roof, umbrellas round it
  const pool = local(W.pool, O);
  f.prism(pool, W.deckTop, W.deckTop + 0.12, 0xe9e2d2);
  for (const [x, z] of [[584, -27], [589, -21], [577, -28], [567, -22], [586, -13], [570, -2]] as const) {
    k.plain.post(x - O.x, z - O.z, 0.05, W.deckTop, W.deckTop + 2.5, 0xe8e4da, 6);
    k.plain.post(x - O.x, z - O.z, 1.5, W.deckTop + 2.2, W.deckTop + 2.8, 0x4f8fa8, 10, 0.1);
  }
  yield 'westin podium';
  // the prow: the wall toward the drive climbs to its corner, with the coffee house's round sign
  const [a, c] = local(W.coffee, O);
  const P = new Frame((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, Math.atan2(c[1] - a[1], -(c[0] - a[0])));
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  plate(f, P, [[l / 2, W.deckTop - 0.2], [l / 2, W.deckTop + 2.2], [-l / 2, W.deckTop + 7.4], [-l / 2, W.deckTop - 0.2]], 0.35, TAN, 0.7, CAP);
  const disc = k.art.cell(200, 200, (g, w, h, dark) => {
    fill(g, '#cdc0a4', 0, 0, w, h);
    const ring = (r: number, col: string): void => { g.fillStyle = col; g.beginPath(); g.arc(w / 2, h / 2, w * r, 0, Math.PI * 2); g.fill(); };
    ring(0.49, '#1c2420'); ring(0.46, dark ? '#12a068' : '#0a6b45'); ring(0.4, '#f2f5f1'); ring(0.37, dark ? '#12a068' : '#0a6b45');
    type(g, 'STARBUCKS', w / 2, h * 0.42, w * 0.6, h * 0.16, { font: '#px Arial Black, Arial', color: '#ffffff' });
    type(g, 'COFFEE', w / 2, h * 0.6, w * 0.44, h * 0.14, { font: '#px Arial Black, Arial', color: '#ffffff' });
  });
  hangCell(k.art, disc, P, -l / 2 + 5.4, W.deckTop - 1.2, 3.6, 3.6, 0.38);
  hangCell(k.art, k.art.cell(200, 160, (g, w, h, dark) => { fill(g, dark ? '#ecc486' : '#2c3a43', 0, 0, w, h); fill(g, dark ? '#7a5430' : '#1a2329', 0, h * 0.72, w, h * 0.28); for (let i = 0; i <= 3; i++) fill(g, '#3a4046', (w * i) / 3 - 4, 0, 8, h); fill(g, '#3a4046', 0, 0, w, 8); fill(g, '#3a4046', 0, h * 0.26, w, 6); }), P, 2, 0, 4.4, 3.2, 0.06);
  const cup = mallStore('coffee', 'Starbucks at the Westin');
  const [cx, cz] = P.g(2, 1.4);
  if (cup) b.shopSpots.push({ ...cup, position: b.toWorld(cx, 0, cz), radius: 2.2, label: 'Starbucks at the Westin' });
  // the canopy over the drive, five bays toward the road under dark awnings on poles, a skylight in its ceiling
  f.prism(over, W.under, W.canopyTop, TAN, true, 0xc4bca9);
  belt(f, over, W.canopyTop - 0.6, W.canopyTop + 0.4, 0.25, CAP);
  const [r0, r1] = local(W.row, O);
  const R = new Frame((r0[0] + r1[0]) / 2, (r0[1] + r1[1]) / 2, Math.atan2(r1[1] - r0[1], -(r1[0] - r0[0])));
  const long = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]);
  const bay = long / W.bays5;
  for (let i = 0; i <= W.bays5; i++) {
    const u = Math.max(-long / 2 + 0.9, Math.min(long / 2 - 0.9, -long / 2 + bay * i));
    box(f, R, u - 0.9, u + 0.9, 0, W.under, -1.3, 0, TAN);
    box(f, R, u - 1, u + 1, 0, 0.7, -1.4, 0.1, 0xb3a588);
    solid(b, R, u - 0.95, u + 0.95, -1.35, 0.05, 0, W.under);
    if (i === W.bays5) break;
    const m = -long / 2 + bay * (i + 0.5);
    f.quad(R.p(m - bay / 2 + 1.2, 3.1, 2.1), R.p(m + bay / 2 - 1.2, 3.1, 2.1), R.p(m + bay / 2 - 1.2, 6.9, 0.06), R.p(m - bay / 2 + 1.2, 6.9, 0.06), 0x353b49);
    f.quad(R.p(m + bay / 2 - 1.2, 3.1, 2.08), R.p(m - bay / 2 + 1.2, 3.1, 2.08), R.p(m - bay / 2 + 1.2, 6.88, 0.05), R.p(m + bay / 2 - 1.2, 6.88, 0.05), 0x262b36);
    for (const s of [-1, 1]) k.metal.bar(R.p(m + s * 1.9, 3.12, 2.08), R.p(m, 9, 0.05), 0.05, 0xd4d8da);
  }
  for (let i = 0; i < 4; i++) box(k.lamp, new Frame(604 + i * 11.4 - O.x, -3.2 - O.z, 0), -1.6, 1.6, W.under - 0.1, W.under - 0.02, -0.25, 0.25, 0xfff0cf, false);
  // the slanted front the drive comes in by, with the name
  const [n0, n1] = local([W.canopy[2], W.canopy[4]], O);
  const N = new Frame((n0[0] + n1[0]) / 2, (n0[1] + n1[1]) / 2, Math.atan2(n1[1] - n0[1], -(n1[0] - n0[0])));
  raised(k, N, words('THE WESTIN', ROMAN_FONT, 11, 1.25), 0, 7.6, 0.06, 0.2, 0xf6f4ec, 0x6a5f4a);
  // the doors behind the drive
  const D = new Frame(W.door.x - O.x, W.door.z - O.z, 0);
  hangCell(k.art, k.art.cell(420, 150, (g, w, h, dark) => {
    fill(g, dark ? '#efcb92' : '#2d3b45', 0, 0, w, h);
    if (dark) for (let i = 0; i < 8; i++) fill(g, '#fff4d8', w * (0.05 + i * 0.12), h * 0.08, w * 0.05, h * 0.05);
    fill(g, dark ? '#8f6439' : '#1b252b', 0, h * 0.74, w, h * 0.26);
    for (let i = 0; i <= 8; i++) fill(g, '#c9ced0', (w * i) / 8 - 3, 0, 6, h);
    for (const y of [0.004, 0.27, 0.97]) fill(g, '#c9ced0', 0, h * y, w, 6);
  }), D, 0, 0, 11, 3.6, 0.06);
  hangCell(k.art, k.art.cell(220, 90, (g, w, h) => { fill(g, '#2f5a36', 0, 0, w, h); for (let i = 0; i < 260; i++) { const [x, y] = [b.rand() * w, b.rand() * h]; fill(g, b.rand() > 0.5 ? '#3f7a48' : '#234a2b', x, y, 7, 4); } type(g, 'WESTIN', w / 2, h / 2, w * 0.86, h * 0.5, { font: '#px Georgia, serif', color: '#ffffff' }); }), D, 13.4, 1, 5.4, 2.2, 0.06);
  const desk = mallStore('lobby', 'The Westin Front Desk');
  const [dx, dz] = D.g(0, 1.4);
  if (desk) b.shopSpots.push({ ...desk, position: b.toWorld(dx, 0, dz), radius: 2.4, label: 'The Westin Front Desk' });
  const [mx, mz] = D.g(4.2, 0.9);
  const [vx, vz] = D.g(-4.4, 1);
  standers(b, W.id, [{ x: mx, y: 0, z: mz, yaw: 0, pose: 'talk' }, { x: vx, y: 0, z: vz, yaw: 0.2, pose: 'talk' }]);
  b.light(0xffe3b4, 9, 18, ...D.p(0, 4.6, 4.4), 0);
  yield 'westin canopy';
  // tall panes along the east wing's ground floor
  for (const i of [15]) { const [F, m] = side(low, i); for (let u = -m / 2 + 2.6; u < m / 2 - 2; u += 4.6) hangCell(k.art, k.art.cell(90, 100, (g, w, h, dark) => { fill(g, dark ? '#d9b27a' : '#2d3b45', 0, 0, w, h); fill(g, '#c9ced0', w / 2 - 2, 0, 4, h); fill(g, '#c9ced0', 0, h * 0.3, w, 4); }), F, u, 0.6, 3, 3.6, 0.06); }
  f.mesh(b, washed(b, { roughness: 0.9, vertexColors: true }, 0.16));
  // the water, last: it lies on the roof
  const wet = new Faces();
  wet.flat(pool, W.deckTop + 0.13, true, 0x3fb2d4);
  wet.mesh(b, std(b, { vertexColors: true, roughness: 0.12, metalness: 0.1 }), false);
  yield 'westin pool';
}

function* grounds(b: DistrictBuilder, k: Kit, blocked: Blocked): Generator<string> {
  const { x, z, h } = W.pylon;
  // the tall sign: two pale legs, a dark head with the name, screens between them; it is read from both ways along the road
  const screen = k.art.cell(170, 320, (g, w, height, dark) => {
    fill(g, '#0c0e14', 0, 0, w, height);
    fill(g, dark ? '#a3182c' : '#7d1524', 6, 6, w - 12, height * 0.46);
    type(g, 'MAXIM', w / 2, height * 0.17, w * 0.8, height * 0.1, { font: '#px Arial Black, Arial', color: '#fff' });
    type(g, 'LOUNGE', w / 2, height * 0.3, w * 0.7, height * 0.07, { font: '#px Arial, sans-serif', color: '#ffd9a0' });
    fill(g, dark ? '#f08a1c' : '#c46f16', 6, height * 0.5, w - 12, height * 0.47);
    type(g, 'ROOFTOP POOL', w / 2, height * 0.62, w * 0.84, height * 0.07, { font: '#px Arial Black, Arial', color: '#fff' });
    type(g, 'NO RESORT FEE', w / 2, height * 0.78, w * 0.84, height * 0.06, { font: '#px Arial, sans-serif', color: '#1c0f04' });
    type(g, 'FOR CATS', w / 2, height * 0.87, w * 0.6, height * 0.06, { font: '#px Arial, sans-serif', color: '#1c0f04' });
  });
  const head = k.art.cell(300, 160, (g, w, height, dark) => {
    fill(g, dark ? '#23282d' : '#3a4046', 0, 0, w, height);
    type(g, 'THE WESTIN', w / 2, height * 0.34, w * 0.86, height * 0.3, { font: '#px Georgia, serif', color: '#ffffff' });
    type(g, 'LAS VEGAS', w / 2, height * 0.63, w * 0.5, height * 0.14, { font: '#px Arial, sans-serif', color: '#ffffff' });
    type(g, 'HOTEL & SPA', w / 2, height * 0.83, w * 0.56, height * 0.14, { font: '#px Arial, sans-serif', color: '#ffffff' });
  });
  const C = new Frame(x - O.x, z - O.z, Math.PI / 2);
  for (const s of [-1, 1]) { box(k.plain, C, s * 2.3 - 0.55, s * 2.3 + 0.55, 0, h - 4, -0.7, 0.7, 0xd9d3c4); solid(b, C, s * 2.3 - 0.6, s * 2.3 + 0.6, -0.75, 0.75, 0, h - 4); }
  box(k.plain, C, -2.95, 2.95, h - 4, h, -0.8, 0.8, 0x3a4046);
  box(k.plain, C, -1.75, 1.75, 4.6, h - 4, -0.45, 0.45, 0x14171a);
  for (const yaw of [Math.PI / 2, -Math.PI / 2]) {
    const F = new Frame(x - O.x, z - O.z, yaw);
    hangCell(k.art, head, F, 0, h - 3.8, 5.7, 3.4, 0.82);
    hangCell(k.art, screen, F, 0, 4.7, 3.4, h - 8.9, 0.47);
  }
  yield 'westin sign';
  yield* plant(b, [
    FAN, 601, 12.6, 8.8, FAN, 609, 12.8, 9.4, FAN, 617.6, 13, 8.6, FAN, 632.6, 13.4, 9.2, FAN, 640, 12.8, 8.8, FAN, 594, 20.4, 9.6, FAN, 575, 14, 9, FAN, 566, 10.6, 9.4, FAN, 604, 23.4, 10, FAN, 616, 23.8, 9.4, FAN, 630, 24, 10, FAN, 642, 23.6, 9.6,
    DATE, 658.6, -2, 6.4, DATE, 664, -24.6, 6.2, DATE, 676, -24.4, 6.6, DATE, 688, -24.2, 6.2,
    HEDGE, 602, 9.2, 1, HEDGE, 610, 9.4, 1, HEDGE, 634, 10, 1, HEDGE, 566, 15, 0.9, HEDGE, 570.4, 17, 0.9, SHRUB, 598, 22, 0.9, SHRUB, 610, 24, 0.8, SHRUB, 636, 24.4, 0.9,
  ], O, blocked);
}

function* westin(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  yield* tower(b, k);
  yield* podium(b, k);
  yield* grounds(b, k, blocked);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => clear.blocks(x, z, r) || clear.paved(x, z, 0.9);
  return raiseDistrict(tidy, { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 800, paving: null, estimate: { vertices: 60000, geometryMB: 4, canvasMB: 20 }, pieces: [(b: DistrictBuilder) => westin(b, blocked)] });
}
