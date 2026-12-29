// The Paradise Pet Hospital on Flamingo Road, after photographs: white walls on a foot of stacked brown stone, the stone tower with the paw over the glass doors, its window and
// the black roof that leans out over it on two struts, striped awnings on the left, the tall black window between two lamps on the right with the number above, and the brown
// board by the road. Numbers: realMap/vetFacts.ts; the rooms: districts/petHospitalRoom.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { ENTRY, HOUSE, TOWER, WALK } from '../../realMap/vetFacts.ts';
import '../../world/petHospitalCatalogs';
import { PAVED_Y, forecourt } from '../../districts/hallKit.ts';
import { Frame, box, hangCell, plate, sheetOf, solid, solidRing, wall } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2 } from '../../districts/heroFaces.ts';
import { washed } from '../../districts/heroLinqKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { SANS, SERIF, disc, fill, type } from '../../districts/placeKit.ts';
import type { Paint } from '../../districts/placeKit.ts';
import { FAN, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { Works, plantRoom } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';

const O = { x: HOUSE.x, z: HOUSE.z };
const F = new Frame(0, 0, HOUSE.yaw);
const [U, V] = [HOUSE.half, HOUSE.deep];
const FACE = V + TOWER.out;
const [WHITE, SHADE, BLACK, IRON, CAP, BROWN] = [0xe9e6df, 0xd6d2c9, 0x1c1b1d, 0x2c2b2e, 0x8d7462, 0x4b3126];
const WARM = 0xffe6bd;
/** The walls' height, the stone's under the windows and up the tower, the tower's. */
const H = { wall: 5.3, foot: 1.25, stone: 4.35, tower: 7 } as const;

/** Thin brown stones laid dry, no two the same: one square of it is a metre and a half. */
function ledgestone(b: DistrictBuilder): THREE.CanvasTexture {
  const c = b.res.canvas(256, 256);
  const g = c.getContext('2d')!;
  g.fillStyle = '#2a1d17';
  g.fillRect(0, 0, 256, 256);
  let [y, n] = [0, 7];
  const r = (): number => ((n = (n * 16807) % 2147483647) % 1000) / 1000;
  while (y < 256) {
    const h = Math.min(256 - y, 9 + Math.floor(r() * 11));
    const from = -Math.floor(r() * 60);
    for (let x = from; x < 256; ) {
      const l = 26 + Math.floor(r() * 62);
      const [hue, sat, li] = [14 + r() * 16, 14 + r() * 24, 25 + r() * 24];
      for (const at of x < 0 ? [x, x + 256] : [x]) {
        g.fillStyle = `hsl(${hue},${sat}%,${li}%)`;
        g.fillRect(at + 1, y + 1, l - 2, h - 2);
        g.fillStyle = `hsla(${hue},${sat}%,${li + 13}%,0.8)`;
        g.fillRect(at + 1, y + 1, l - 2, 1.6);
        g.fillStyle = 'rgba(0,0,0,0.28)';
        g.fillRect(at + 1, y + h - 3, l - 2, 2);
        for (let i = 0; i < 5; i++) {
          g.fillStyle = i % 2 ? 'rgba(0,0,0,0.13)' : 'rgba(255,230,200,0.1)';
          g.fillRect(at + 2 + r() * Math.max(1, l - 12), y + 2 + r() * Math.max(1, h - 6), 5 + r() * 9, 1.6);
        }
      }
      x += l;
    }
    y += h;
  }
  const t = b.res.texture(new THREE.CanvasTexture(c));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 1.5, 1 / 1.5);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The paw: a pad and four toes, round the middle of a square `s` across. */
const paw = (s: number): P2[][] => {
  const oval = (x: number, y: number, rx: number, ry: number, turn = 0, n = 14): P2[] => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const [p, q] = [Math.cos(a) * rx, Math.sin(a) * ry];
    return [(x + p * Math.cos(turn) - q * Math.sin(turn)) * s, (y + p * Math.sin(turn) + q * Math.cos(turn)) * s] as const;
  });
  const pad: P2[] = ([[-0.3, -0.36], [-0.17, -0.42], [0, -0.38], [0.17, -0.42], [0.3, -0.36], [0.33, -0.22], [0.22, -0.06], [0.12, 0.07], [0, 0.11], [-0.12, 0.07], [-0.22, -0.06], [-0.33, -0.22]] as const).map(([x, y]) => [x * s, y * s] as const);
  return [pad, oval(-0.38, 0.06, 0.1, 0.15, 0.35), oval(-0.15, 0.31, 0.11, 0.17, 0.08), oval(0.15, 0.31, 0.11, 0.17, -0.08), oval(0.38, 0.06, 0.1, 0.15, -0.35)];
};
const painted = (g: Parameters<Paint>[0], color: string, x: number, y: number, s: number): void => {
  g.fillStyle = color;
  for (const ring of paw(s)) {
    g.beginPath();
    for (const [px, py] of ring) g.lineTo(x + px, y - py);
    g.closePath();
    g.fill();
  }
};

/** Dark glass in black bars: rooms with the light on behind it at night. */
const pane = (cols: number, rows: number, blinds: boolean): Paint => (g, w, h, dark) => {
  fill(g, '#141416', 0, 0, w, h);
  const [cw, ch] = [w / cols, h / rows];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const [x, y] = [i * cw + 3, j * ch + 3];
    const lit = g.createLinearGradient(0, y, 0, y + ch);
    if (dark) [['#ffe9c0', 0], ['#e2b678', 1]].forEach(([c, at]) => lit.addColorStop(at as number, c as string));
    else [['#56646f', 0], ['#2b343b', 0.55], ['#20262b', 1]].forEach(([c, at]) => lit.addColorStop(at as number, c as string));
    g.fillStyle = lit;
    g.fillRect(x, y, cw - 6, ch - 6);
    if (blinds) for (let q = y; q < y + ch - 6; q += 6) fill(g, dark ? 'rgba(120,84,44,0.34)' : 'rgba(190,200,205,0.13)', x, q, cw - 6, 2.4);
    if (!dark) {
      g.fillStyle = 'rgba(210,228,240,0.12)';
      g.beginPath();
      [[0.1, 0], [0.42, 0], [0.16, 1], [-0.16, 1]].forEach(([a, c]) => g.lineTo(x + Math.max(0, a) * (cw - 6), y + c * (ch - 6)));
      g.fill();
    }
  }
};
const words = (text: string, color: string, font: string): Paint => (g, w, h) => type(g, text, w / 2, h / 2, w * 0.98, h * 0.9, { color, font });

/** The board by the road, both of its sides. */
const board: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#3a251b' : '#4b3126', 0, 0, w, h);
  const ink = dark ? '#fff4dc' : '#eef0ee';
  painted(g, ink, w / 2, h * 0.2, h * 0.3);
  type(g, 'Paradise', w / 2, h * 0.505, w * 0.86, h * 0.24, { font: SERIF, color: ink });
  type(g, 'PET HOSPITAL', w / 2, h * 0.7, w * 0.86, h * 0.15, { font: SERIF, color: ink });
  fill(g, ink, w * 0.05, h * 0.82, w * 0.9, h * 0.13);
  type(g, 'BOARDING & GROOMING', w / 2, h * 0.886, w * 0.84, h * 0.095, { font: SANS, color: '#33211a' });
};

function* house(w: Works, stone: Faces): Generator<string> {
  const { plain, k } = w;
  const { lit } = w;
  const [L, R] = [TOWER.u0, TOWER.u1];
  // the front, left and right of the tower
  const FRONT = [[-U, L, [[-7.15, 0.95], [-3.95, 0.95]]], [R, U, [[6.4, 1.08]]]] as const;
  for (const [u0, u1] of FRONT) wall(lit, F, u0, V, u1, V, 0, H.wall, WHITE);
  // the sides and the back
  wall(lit, F, U, V, U, -V, 0, H.wall, WHITE);
  wall(lit, F, U, -V, -U, -V, 0, H.wall, SHADE);
  wall(lit, F, -U, -V, -U, V, 0, H.wall, WHITE);
  // joints in the stucco, the parapet's cap, the roof behind it
  for (const [u0, u1] of FRONT) box(plain, F, u0, u1, 4.12, 4.15, V, V + 0.012, 0xbdb8ad, false);
  for (const [a, b, c, d] of [[-U - 0.08, U + 0.08, V - 0.28, V + 0.08], [-U - 0.08, U + 0.08, -V - 0.08, -V + 0.28], [-U - 0.08, -U + 0.28, -V, V], [U - 0.28, U + 0.08, -V, V]] as const) box(plain, F, a, b, H.wall, H.wall + 0.1, c, d, 0xcfcac0);
  sheetOf(plain, F, [-U, 4.75, V], [U, 4.75, V], [U, 4.75, -V], [-U, 4.75, -V], 0xb9b4aa);
  for (const [a, b, c, d] of [[-U + 0.25, U - 0.25, V - 0.26, V - 0.25], [-U + 0.25, U - 0.25, -V + 0.25, -V + 0.26], [-U + 0.25, -U + 0.26, -V, V], [U - 0.26, U - 0.25, -V, V]] as const) box(plain, F, a, b, 4.75, H.wall, c, d, SHADE, false);
  const units: P2[] = ([[-6.5, -10], [6.5, -10], [6.5, 4], [-6.5, 4]] as const).map(([u, v]) => F.g(u, v));
  plantRoom(plain, units, 4.75, 5, 41, () => true, HOUSE.yaw);
  yield 'pet hospital walls';

  // the foot of stone with its cap, round the front corners and a little way back
  for (const [u0, u1] of FRONT) {
    box(stone, F, u0, u1, 0, H.foot, V, V + 0.16, 0xffffff, false);
    box(plain, F, u0, u1, H.foot, H.foot + 0.09, V, V + 0.24, CAP);
  }
  for (const s of [-1, 1]) {
    box(stone, F, Math.min(s * U, s * (U + 0.16)), Math.max(s * U, s * (U + 0.16)), 0, H.foot, V - 4.4, V + 0.16, 0xffffff, false);
    box(plain, F, Math.min(s * U, s * (U + 0.24)), Math.max(s * U, s * (U + 0.24)), H.foot, H.foot + 0.09, V - 4.5, V + 0.24, CAP);
  }

  // the tower: stone round the doors, white above with its window
  const [d0, d1] = [ENTRY.u - ENTRY.half - 0.1, ENTRY.u + ENTRY.half + 0.1];
  const glass = 2.86;
  wall(stone, F, L, FACE, d0, FACE, 0, H.stone, 0xffffff);
  wall(stone, F, d1, FACE, R, FACE, 0, H.stone, 0xffffff);
  wall(stone, F, d0, FACE, d1, FACE, glass, H.stone, 0xffffff);
  wall(stone, F, R, FACE, R, V - 0.1, 0, H.stone, 0xffffff);
  wall(stone, F, L, V - 0.1, L, FACE, 0, H.stone, 0xffffff);
  box(plain, F, L - 0.06, R + 0.06, H.stone, H.stone + 0.1, V - 0.1, FACE + 0.06, CAP);
  const back = V - 6.2;
  wall(lit, F, L, FACE - 0.06, R, FACE - 0.06, H.stone + 0.1, H.tower + 0.6, WHITE);
  wall(lit, F, R, FACE - 0.06, R, back, H.stone, H.tower + 0.45, WHITE);
  wall(lit, F, L, back, L, FACE - 0.06, H.stone, H.tower + 0.45, WHITE);
  wall(lit, F, R, back, L, back, 4.7, H.tower, SHADE);
  hangCell(k.art, k.art.cell(300, 190, pane(4, 2, false)), F, ENTRY.u, 4.72, 3.3, 2.05, FACE - 0.04);
  box(plain, F, ENTRY.u - 1.74, ENTRY.u + 1.74, 4.62, 4.72, FACE - 0.08, FACE + 0.04, BLACK);
  // the roof leans out and up to the front, black, boards under it; a strut at each corner
  const [ru0, ru1, rv0, rv1] = [L - 1.35, R + 1.35, back - 0.7, FACE + 1.75];
  const rise = (v: number): number => H.tower - 0.05 + ((v - back) / (FACE - back)) * 0.62;
  const [b0, b1] = [rise(rv0), rise(rv1)];
  sheetOf(plain, F, [ru0, b1 + 0.3, rv1], [ru1, b1 + 0.3, rv1], [ru1, b0 + 0.3, rv0], [ru0, b0 + 0.3, rv0], 0x39383b);
  sheetOf(plain, F, [ru0, b0, rv0], [ru1, b0, rv0], [ru1, b1, rv1], [ru0, b1, rv1], 0x46352b);
  wall(plain, F, ru0, rv1, ru1, rv1, b1, b1 + 0.3, BLACK);
  wall(plain, F, ru1, rv0, ru0, rv0, b0, b0 + 0.3, BLACK);
  for (const [s, u] of [[1, ru1], [-1, ru0]] as const) {
    const [near, far] = [[u, rv1, b1], [u, rv0, b0]] as const;
    const [p, q] = s > 0 ? [near, far] : [far, near];
    plain.quad(F.p(p[0], p[2], p[1]), F.p(q[0], q[2], q[1]), F.p(q[0], q[2] + 0.3, q[1]), F.p(p[0], p[2] + 0.3, p[1]), BLACK);
  }
  for (const u of [L + 0.28, R - 0.28]) {
    plain.bar(F.p(u, 5.35, FACE - 0.02), F.p(u, rise(FACE + 1.3), FACE + 1.3), 0.11, IRON);
    box(plain, F, u - 0.12, u + 0.12, 5.1, 5.6, FACE - 0.06, FACE + 0.02, IRON);
  }
  // lamps set in the boards
  for (const u of [L - 0.5, ENTRY.u, R + 0.5]) box(k.lamp, F, u - 0.13, u + 0.13, rise(FACE + 1) - 0.03, rise(FACE + 1) + 0.02, FACE + 0.87, FACE + 1.13, WARM);
  yield 'pet hospital tower';

  // the glass over the doors (the doors themselves are the room's), the little roof before them, the paw
  hangCell(k.art, k.art.cell(190, 34, pane(2, 1, false)), F, ENTRY.u, ENTRY.h + 0.06, d1 - d0, glass - ENTRY.h - 0.06, FACE - 0.03);
  box(plain, F, d0 - 0.02, d1 + 0.02, ENTRY.h, ENTRY.h + 0.08, FACE - 0.12, FACE + 0.03, BLACK);
  for (const u of [d0, d1]) box(plain, F, u - 0.05, u + 0.05, 0, glass, FACE - 0.12, FACE + 0.03, BLACK);
  box(plain, F, L + 0.35, R - 0.35, 2.92, 3.08, FACE, FACE + 1.7, IRON);
  box(plain, F, L + 0.3, R - 0.3, 3.08, 3.13, FACE, FACE + 1.76, BLACK);
  for (const ring of paw(1.15)) plate(k.lamp, F, ring.map(([x, y]) => [ENTRY.u + x, 3.72 + y] as const), FACE + 0.16, 0xf6f4ee, 0.13, 0xc9c6be);

  // the windows: on the left low ones under striped awnings, on the right a tall one between two lamps
  for (const [u, half] of FRONT[0][2]) {
    hangCell(k.art, k.art.cell(150, 180, pane(2, 1, true)), F, u, 1.38, half * 2, 2.2, V + 0.02);
    box(plain, F, u - half - 0.08, u + half + 0.08, 1.34, 1.42, V, V + 0.1, BLACK);
    const [top, low, out] = [3.95, 3.15, 1.05];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const [a, c] = [u - half - 0.2 + ((half * 2 + 0.4) * i) / n, u - half - 0.2 + ((half * 2 + 0.4) * (i + 1)) / n];
      const tone = i % 2 ? 0x6e6c70 : 0x232225;
      sheetOf(plain, F, [a, low, V + out], [c, low, V + out], [c, top, V + 0.02], [a, top, V + 0.02], tone);
      sheetOf(plain, F, [a, top - 0.03, V + 0.02], [c, top - 0.03, V + 0.02], [c, low - 0.03, V + out - 0.01], [a, low - 0.03, V + out - 0.01], 0x1a191b);
      box(plain, F, a, c, low - 0.16, low, V + out - 0.02, V + out, tone, false);
    }
    for (const s of [-1, 1]) plain.bar(F.p(u + s * (half + 0.18), 3.1, V + 0.03), F.p(u + s * (half + 0.18), low, V + out - 0.03), 0.045, IRON);
  }
  const [wide, tall] = [FRONT[1][2][0], 3.1];
  hangCell(k.art, k.art.cell(170, 230, pane(2, 2, true)), F, wide[0], 1.38, wide[1] * 2, tall, V + 0.02);
  for (const [a, c, y0, y1] of [[wide[0] - wide[1] - 0.09, wide[0] + wide[1] + 0.09, 1.32, 1.4], [wide[0] - wide[1] - 0.09, wide[0] + wide[1] + 0.09, 1.38 + tall, 1.46 + tall], [wide[0] - wide[1] - 0.09, wide[0] - wide[1], 1.4, 1.38 + tall], [wide[0] + wide[1], wide[0] + wide[1] + 0.09, 1.4, 1.38 + tall]] as const) box(plain, F, a, c, y0, y1, V, V + 0.09, BLACK);
  for (const u of [wide[0] - wide[1] - 0.62, wide[0] + wide[1] + 0.62]) {
    box(plain, F, u - 0.12, u + 0.12, 2.5, 3.75, V, V + 0.06, IRON);
    box(k.lamp, F, u - 0.085, u + 0.085, 2.56, 3.69, V + 0.06, V + 0.16, 0xfff1d4);
  }
  hangCell(k.art, k.art.cell(420, 46, words('Paradise Pet Hospital', '#3a2a22', SERIF)), F, -5.1, 4.28, 5.6, 0.62, V + 0.03);
  hangCell(k.art, k.art.cell(130, 52, words('1060', '#1b1b1d', SERIF)), F, 7.72, 4.66, 1.25, 0.5, V + 0.03);

  // down the sides: small high windows, gutters, the meters
  for (const [s, G] of [[1, F.turn(U, 0, 1)], [-1, F.turn(-U, 0, 3)]] as const) {
    for (const u of [-8.6, -4.8, -1, 2.8]) {
      hangCell(k.art, k.art.cell(110, 60, pane(2, 1, true)), G, u * -s, 3.05, 1.7, 0.9, 0.02);
      box(plain, G, u * -s - 0.93, u * -s + 0.93, 2.96, 3.05, 0, 0.09, IRON);
    }
    for (const u of [-11, 5.6]) box(plain, G, u * -s - 0.06, u * -s + 0.06, 0.1, H.wall - 0.4, 0, 0.12, 0xcac5ba);
    if (s > 0) for (const [u, y, l] of [[7.2, 0.9, 0.8], [8.3, 1.1, 0.55], [9.1, 0.95, 0.4]] as const) box(plain, G, u, u + l, y, y + l * 1.3, 0, 0.24, 0x8f9498);
  }
  yield 'pet hospital windows';
}

function* yard(w: Works, stone: Faces, blocked: Blocked): Generator<string> {
  const { b, plain, k } = w;
  // the walk along the front and to the lot
  const walk = new Faces();
  sheetOf(walk, F, [-U - 0.6, PAVED_Y, V + 3], [U + 0.6, PAVED_Y, V + 3], [U + 0.6, PAVED_Y, V], [-U - 0.6, PAVED_Y, V], 0xffffff);
  walk.mesh(b, forecourt(b, '#b9b3a6', '#8f897d'), false);
  // a bed of red gravel under the windows, pots beside the door
  const bed = new Faces();
  for (const [u0, u1] of [[-U, TOWER.u0 - 0.3], [TOWER.u1 + 0.3, U]] as const) {
    sheetOf(bed, F, [u0, 0.05, V + 1.25], [u1, 0.05, V + 1.25], [u1, 0.05, V + 0.1], [u0, 0.05, V + 0.1], 0x9b5a40);
    box(plain, F, u0, u1, 0, 0.09, V + 1.25, V + 1.36, 0xb7b1a5);
  }
  bed.mesh(b, washed(b, { roughness: 1, vertexColors: true }, 0.12), false);
  const pots: number[] = [];
  for (const u of [TOWER.u0 - 0.05, TOWER.u1 + 0.05]) {
    const [x, z] = F.g(u, FACE + 0.62);
    plain.post(x, z, 0.24, 0, 0.46, 0xa85a36, 12, 0.31);
    plain.post(x, z, 0.33, 0.4, 0.48, 0xb86a44, 12);
    b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 0.48, true);
    pots.push(SHRUB, x + O.x, z + O.z, 0.42);
  }
  // the board: stone below, brown with a stepped gable above. It stands across the road's way, by the lot, and is read by who drives past
  let at: P2 | null = null;
  for (const [x, z] of [[2846.2, 11.4], [2846.2, 10.2], [2849, 11.4], [2852, 11.2], [2846.2, 9.4], [2845, -7.6]] as const) if (!at && ![-1.2, 0, 1.2].some((d) => blocked(x, z + d, 0.6))) at = [x - O.x, z - O.z];
  if (at) {
    const S = new Frame(at[0], at[1], Math.PI / 2);
    box(stone, S, -1.25, 1.25, 0, 0.95, -0.36, 0.36, 0xffffff, false);
    box(plain, S, -1.33, 1.33, 0.95, 1.05, -0.44, 0.44, CAP);
    const edge: P2[] = [[-1.18, 1.05], [1.18, 1.05], [1.18, 2.7], [0.86, 2.7], [0.86, 2.95], [0, 3.28], [-0.86, 2.95], [-0.86, 2.7], [-1.18, 2.7]];
    plate(plain, S, edge, 0.16, BROWN, 0.32);
    const face = k.art.cell(330, 292, board);
    hangCell(k.art, face, S, 0, 1.1, 2.26, 1.86, 0.175);
    hangCell(k.art, face, S.turn(0, 0, 2), 0, 1.1, 2.26, 1.86, 0.175);
    solid(b, S, -1.25, 1.25, -0.38, 0.38, 0, 3);
    for (const [du, dv] of [[-1.9, 0.5], [-1.7, -0.6], [1.8, 0.4], [1.9, -0.5]] as const) {
      const [x, z] = S.g(du, dv);
      pots.push(SHRUB, x + O.x, z + O.z, 0.55);
    }
  }
  for (const [u, h] of [[-8.2, 0.7], [-6.4, 0.45], [-4.9, 0.6], [-2.9, 0.5], [4.9, 0.55], [6.6, 0.45], [8.1, 0.7]] as const) {
    const [x, z] = F.g(u, V + 0.72);
    pots.push(SHRUB, x + O.x, z + O.z, h);
  }
  for (const [u, v] of [[-U - 1.4, V + 0.6], [U + 1.5, V + 0.4]] as const) {
    const [x, z] = F.g(u, v);
    pots.push(FAN, x + O.x, z + O.z, 7.4);
  }
  yield* plant(b, pots, O, blocked);
  yield 'pet hospital yard';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  const stone = new Faces();
  yield* house(w, stone);
  yield* yard(w, stone, blocked);
  stone.mesh(b, washed(b, { map: ledgestone(b), roughness: 0.95, vertexColors: true }, 0.34));
  yield* w.lay({ up: { glow: 0xffdcae, night: 0.36, y: 0, reach: 7 }, night: 0.2 });
  // what is solid: the house, its doors, the tower's roof
  const [d0, d1] = [ENTRY.u - ENTRY.half, ENTRY.u + ENTRY.half];
  solid(b, F, -U - 0.1, d0, V - 0.3, V + 0.1, 0, H.wall);
  solid(b, F, d1, U + 0.1, V - 0.3, V + 0.1, 0, H.wall);
  solid(b, F, TOWER.u0, d0, V, FACE, 0, H.stone);
  solid(b, F, d1, TOWER.u1, V, FACE, 0, H.stone);
  // (shut until the rooms are there: then the game cuts the way through it, gameplay/openings.ts)
  solid(b, F, d0, d1, V - 0.3, FACE, 0, H.wall);
  for (const s of [-1, 1]) solid(b, F, Math.min(s * (U - 0.3), s * (U + 0.1)), Math.max(s * (U - 0.3), s * (U + 0.1)), -V, V, 0, H.wall);
  // (in pieces: it stands a little askew to the map, and one long thin box would leave its ends open)
  for (let i = 0; i < 6; i++) solid(b, F, -U + (i * U) / 3, -U + ((i + 1) * U) / 3, -V, -V + 0.45, 0, H.wall);
  solidRing(b, [F.g(-U, -V), F.g(U, -V), F.g(U, V), F.g(-U, V)], 4.35, 4.75, false);
  solid(b, F, TOWER.u0, TOWER.u1, V - 6.2, FACE, 4.75, H.tower);
  const [x, z] = F.g(0, 0);
  b.building(x, z, U * 2, V * 2, '#e9e6df', 'Paradise Pet Hospital');
  yield 'pet hospital solids';
  yield* w.k.finish();
}

const SITE = { x0: 2843.5, x1: 2871, z0: -39, z1: 13.5 } as const;
export { SITE, WALK };

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: 'valley-pet-hospital', zone: 'Paradise Pet Hospital', origin: O, site: SITE, seenFrom: 500, paving: null, estimate: { vertices: 30000, geometryMB: 2, canvasMB: 6 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
