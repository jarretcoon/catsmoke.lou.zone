// The Lloyd D. George United States Courthouse: stone and glass round a plaza open to the northwest, under one flat roof of white slats that a single column
// holds up at its far corner. Steps wrap round the plaza's corner; a stone drum with a white door block stands where the two glass walls meet. Numbers and
// where it really is: courthousePlan.ts.
import type * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/downtownEastCatalogs.ts';
import { words } from './boneyardKit.ts';
import { boxOf, clad, flagpole, pierced, raised, shade, snug } from './civicKit.ts';
import * as C from './courthousePlan.ts';
import type { Box, P } from './courthousePlan.ts';
import { Garden, LANTANA } from './heroChapelGarden.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell, leafPaint, sheetOf, solid, solidRing, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { paint } from './heroLinqKit.ts';
import { lit, picture } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { SANS, SERIF, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { DATE, LEAF, plant } from './plantingKit.ts';
import { plazaFloor, plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const ME = C.COURT;
const { DECK, GLASS, LINTEL, TOP, TALL, STOREY, STAIR, EAST, SOUTH, BACK, CANOPY, LID, COLUMN, DRUM, CUBE, LOW, out } = C;
/** The pale panels, the darker stone of the piers and the drum, the concrete of the steps, the steel. */
const [PANEL, STONE, CONCRETE, STEEL] = [0xefe3cd, 0xdecbae, 0xd2ccc0, 0xe2e6e8];

/** Everything of the courthouse while it is built. */
class Court {
  readonly F = new Frame(ME.frame.x - ME.origin.x, ME.frame.z - ME.origin.z, ME.frame.yaw);
  readonly panels = new Faces();
  readonly stone = new Faces();
  readonly steel = new Faces();
  readonly glass = new Faces();
  readonly offices = new Faces();
  readonly b: DistrictBuilder;
  readonly k: Kit;
  constructor(b: DistrictBuilder) {
    this.b = b;
    this.k = Kit.of(b, 'block');
  }
  /** The frame of a wall that looks south (0), east (1), north (2) or west (3) at `line`, from a0 to a1, and where a place on it lies in that frame. */
  side(way: 0 | 1 | 2 | 3, line: number, a0: number, a1: number): { G: Frame; h: number; x: (a: number) => number } {
    const m = (a0 + a1) / 2;
    const G = way % 2 ? this.F.turn(line, m, way) : this.F.turn(m, line, way);
    return { G, h: (a1 - a0) / 2, x: (a) => (way === 0 || way === 3 ? a - m : m - a) };
  }
  /** A wall along a line given from left to right, as somebody before it sees it. */
  skin(f: Faces, line: readonly P[], y0: number, y1: number, c = 0xffffff, from = 0): void {
    let s = from;
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      f.quad(this.F.p(p[0], y0, p[1]), this.F.p(q[0], y0, q[1]), this.F.p(q[0], y1, q[1]), this.F.p(p[0], y1, p[1]), c, s, s + l, y0, y1);
      s += l;
    }
  }
  /** A shelf that stands `deep` out of such a wall, `t` thick. */
  ledge(f: Faces, line: readonly P[], y: number, deep: number, t: number, c: number, gap = 0): void {
    const push = (d: number): P[] => line.map((p, i) => {
      const [a, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
      const l = Math.hypot(q[0] - a[0], q[1] - a[1]);
      return [p[0] - ((q[1] - a[1]) / l) * d, p[1] + ((q[0] - a[0]) / l) * d];
    });
    const [near, far] = [push(gap), push(deep)];
    for (let i = 1; i < line.length; i++) {
      const at = (r: readonly P[], j: number, h: number): P3 => this.F.p(r[j][0], h, r[j][1]);
      f.quad(at(far, i - 1, y + t), at(far, i, y + t), at(near, i, y + t), at(near, i - 1, y + t), c, 0, 0, 0, 0);
      f.quad(at(near, i - 1, y), at(near, i, y), at(far, i, y), at(far, i - 1, y), shade(c, 0.86), 0, 0, 0, 0);
      f.quad(at(far, i - 1, y), at(far, i, y), at(far, i, y + t), at(far, i - 1, y + t), c, 0, 0, 0, 0);
    }
  }
  /** A block of the building: its four walls and its roof. */
  block(f: Faces, [u0, u1, v0, v1]: Box, y0: number, y1: number, c: number): void {
    this.skin(f, [[u0, v0], [u0, v1], [u1, v1], [u1, v0], [u0, v0]], y0, y1, c);
    this.top([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], y1);
  }
  top(ring: readonly P[], y: number, c = 0xd9d3c8): void {
    this.k.plain.flat(ring.map(([u, v]) => this.F.g(u, v)), y, true, c);
  }
}
const courts = new WeakMap<DistrictBuilder, Court>();
const court = (b: DistrictBuilder): Court => {
  let q = courts.get(b);
  if (!q) courts.set(b, (q = new Court(b)));
  return q;
};

// ---- pictures

let seed = 1;
const roll = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** One storey of the glass walls, 9 m wide: by day dark blue-green with the ceilings just showing, after dark the galleries with their wooden doors. */
const gallery: Paint = (g, w, h, dark) => {
  seed = 77;
  const sky = g.createLinearGradient(0, 0, 0, h);
  for (const [at, c] of dark ? ([[0, '#ffe9b4'], [0.2, '#f7d28a'], [0.8, '#d9a65c'], [1, '#9c6f3c']] as const) : ([[0, '#5b7a7c'], [0.35, '#34504f'], [0.75, '#1c2d2e'], [1, '#26393a']] as const)) sky.addColorStop(at, c);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) fill(g, dark ? '#fffbe6' : 'rgba(190,214,214,0.28)', w * (0.03 + i * 0.111), h * 0.05, w * 0.06, h * 0.025);
  // the gallery's back wall with its doors, the rail before it, people on their way to court
  if (dark) {
    fill(g, '#8c6038', w * 0.14, h * 0.36, w * 0.17, h * 0.46);
    for (const x of [0.15, 0.228]) fill(g, '#b07e4c', w * x, h * 0.39, w * 0.07, h * 0.43);
    for (const x of [0.44, 0.6, 0.76]) fill(g, 'rgba(255,248,224,0.55)', w * x, h * 0.36, w * 0.11, h * 0.3);
    for (const x of [0.4, 0.46, 0.9]) {
      fill(g, '#4a3524', w * x, h * 0.58, w * 0.022, h * 0.24);
      disc(g, '#4a3524', w * (x + 0.011), h * 0.555, w * 0.012);
    }
  } else for (let i = 0; i < 14; i++) fill(g, `rgba(150,190,196,${0.04 + roll() * 0.09})`, roll() * w, h * 0.1, w * (0.02 + roll() * 0.08), h * 0.72);
  fill(g, dark ? '#5e4630' : '#56727c', 0, h * 0.7, w, h * 0.012);
  fill(g, dark ? '#4c3a2a' : '#7d9198', 0, h * 0.86, w, h * 0.14);
  fill(g, dark ? '#2c221a' : '#a9b8bc', 0, h * 0.86, w, h * 0.014);
  for (let i = 0; i < 6; i++) fill(g, dark ? '#3c2e20' : '#9fb0b6', w * (i / 6), 0, w * 0.009, h);
  fill(g, dark ? '#3c2e20' : '#8a9da4', 0, h * 0.28, w, h * 0.012);
};
/** One storey of the backs, 6 m wide: white metal below, a band of windows above. */
const bureau: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#0d0f14' : '#dfe2e2', 0, 0, w, h);
  if (!dark) {
    for (let i = 0; i < 5; i++) fill(g, 'rgba(120,128,134,0.6)', (w * i) / 4 - 1, 0, 2, h);
    for (const y of [0.18, 0.62, 0.81]) fill(g, 'rgba(120,128,134,0.6)', 0, h * y, w, 2);
  }
  for (let i = 0; i < 4; i++) {
    const on = i !== 2;
    fill(g, dark ? (on ? '#ffd993' : '#4c3f2c') : '#24363f', w * (i / 4 + 0.015), h * 0.22, w * 0.22, h * 0.38);
    fill(g, dark ? (on ? '#fff3cf' : '#5b4c34') : '#5d7a86', w * (i / 4 + 0.015), h * 0.22, w * 0.22, h * 0.07);
    if (i % 2) fill(g, dark ? 'rgba(190,140,80,0.8)' : 'rgba(214,214,204,0.55)', w * (i / 4 + 0.015), h * 0.22, w * 0.22, h * 0.17);
  }
};
/** A material whose day and night pictures repeat every `wide` by `high` metres, a storey starting at y0. */
function twin(b: DistrictBuilder, n: number, draw: Paint, wide: number, high: number, y0: number, night: number, p: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const [map, emissiveMap] = [false, true].map((dark) => {
    const t = picture(b, n, n, (g) => draw(g, n, n, dark));
    t.repeat.set(1 / wide, 1 / high);
    t.offset.y = -((y0 / high) % 1);
    return t;
  });
  return lit(b, { map, emissiveMap, vertexColors: true, ...p }, 0, night);
}

// ---- the building

/** One glass wall of the plaza, its pier and the stone over it. `pier` is at the frame's left or right. */
function glassWall(q: Court, s: { G: Frame; h: number; x: (a: number) => number }, a0: number, a1: number, pier: readonly [number, number]): void {
  const { G } = s;
  const [l, r] = [Math.min(s.x(a0), s.x(a1)), Math.max(s.x(a0), s.x(a1))];
  const [pl, pr] = [Math.min(s.x(pier[0]), s.x(pier[1])), Math.max(s.x(pier[0]), s.x(pier[1]))];
  wall(q.stone, G, pl, 0, pr, 0, DECK, LINTEL, STONE);
  const [end, start] = pl < l ? [pr, pl] : [pl, pr]; // the pier's edge at the glass
  if (pl < l) wall(q.stone, G, end, 0, end, -BACK, DECK, LINTEL, shade(STONE, 0.92));
  else wall(q.stone, G, end, -BACK, end, 0, DECK, LINTEL, shade(STONE, 0.92));
  wall(q.stone, G, Math.min(l, start), 0, Math.max(r, start), 0, LINTEL, TOP, STONE);
  sheetOf(q.stone, G, [l, LINTEL, -BACK], [r, LINTEL, -BACK], [r, LINTEL, 0], [l, LINTEL, 0], shade(STONE, 0.8));
  wall(q.glass, G, l, -BACK, r, -BACK, DECK, LINTEL, 0xffffff);
  // the white band over the entrance storey, its round columns
  boxOf(q.steel, G, l, r, GLASS - 0.75, GLASS + 0.05, -BACK, -0.35, STEEL);
  for (let u = l + 3; u < r - 1.5; u += 6) {
    const [x, z] = G.g(u, -0.62);
    q.steel.post(x, z, 0.24, DECK, GLASS - 0.75, STEEL, 12);
  }
  // six storeys of slats before the glass, upright bars behind them
  for (let i = 0; i < 6; i++) {
    const y = GLASS + i * STOREY;
    if (i) boxOf(q.steel, G, l, r, y - 0.1, y + 0.12, -BACK, -0.45, 0xc9d2d5);
    for (let j = 1; j < 7; j++) {
      const e = y + j * 0.8;
      wall(q.steel, G, l, -0.42, r, -0.42, e, e + 0.075, 0xaebcc2);
      sheetOf(q.steel, G, [l, e + 0.075, -0.42], [r, e + 0.075, -0.42], [r, e + 0.075, -0.72], [l, e + 0.075, -0.72], 0xb9c6cb);
      sheetOf(q.steel, G, [l, e, -0.72], [r, e, -0.72], [r, e, -0.42], [l, e, -0.42], 0x7d8b92);
    }
  }
  for (let u = l + 1.5; u < r; u += 3) wall(q.steel, G, u - 0.05, -0.75, u + 0.05, -0.75, GLASS, LINTEL, 0x94a4ab);
}

/** A long low window in stone. */
const slit: Paint = (g, w, h, dark) => {
  fill(g, '#8f8370', 0, 0, w, h);
  fill(g, dark ? '#ffdf9e' : '#1f3440', 2, 2, w - 4, h - 4);
  if (!dark) fill(g, '#54798a', 2, 2, w - 4, h * 0.25);
  for (let i = 1; i < 5; i++) fill(g, dark ? '#8a6a3c' : '#8a979c', (w * i) / 5 - 1, 2, 2, h - 4);
};

function* stones(b: DistrictBuilder): Generator<string> {
  const q = court(b);
  const { F, k, panels, stone, steel } = q;
  const { art } = k;
  const strip = art.cell(170, 16, slit);
  // the two glass walls
  glassWall(q, q.side(3, EAST.u, EAST.v0, SOUTH.v), EAST.pier, SOUTH.v + BACK, [EAST.v0, EAST.pier]);
  yield 'courthouse east glass';
  glassWall(q, q.side(2, SOUTH.v, SOUTH.u0, EAST.u), SOUTH.pier, EAST.u + BACK, [SOUTH.u0, SOUTH.pier]);
  yield 'courthouse south glass';
  // the north end: the pier's side, a flat piece, the block that comes forward, a slot of glass
  q.skin(stone, [[11, EAST.v0], [EAST.u, EAST.v0]], 0, TOP, shade(STONE, 0.96));
  q.skin(panels, [[17, -30.8], [11, -30.8]], 0, TOP, shade(PANEL, 0.95));
  q.skin(panels, [[11, -30.8], [11, EAST.v0]], 0, TOP, PANEL);
  q.skin(panels, [[17, -41], [17, -30.8]], 0, TOP, PANEL);
  q.skin(panels, [[30, -41], [17, -41]], 0, TOP, PANEL);
  q.skin(panels, [[30, -36], [30, -41]], 0, TOP, PANEL);
  q.skin(q.glass, [[32.4, -36], [30, -36]], 0, TOP - 1.5);
  q.skin(panels, [[32.4, -34], [32.4, -36]], 0, TOP, PANEL);
  q.top([[17, -41], [30, -41], [30, -36], [17, -36]], TOP);
  const N = q.side(2, -41, 17, 30);
  for (let i = 0; i < 5; i++) hangCell(art, strip, N.G, N.x(27), GLASS + 3 + i * STOREY, 3.2, 0.95, 0.03);
  // the two higher blocks
  q.block(panels, [13.4, 30, -36, 24], TOP - 0.2, TALL, PANEL);
  q.block(panels, [-37.6, -20, 22.4, 43], TOP - 0.2, TALL, PANEL);
  // the south wing's end on the Boulevard: the pier, the stone with six rows of windows, the slot, the backs' own end
  q.skin(stone, [[SOUTH.u0, SOUTH.v], [SOUTH.u0, 22.4]], 0, TOP, STONE);
  const end: P[] = [[-37.6, 22.4], [-38.4, 43]];
  q.skin(panels, [[SOUTH.u0, 22.4], end[0]], 0, TOP, PANEL);
  q.skin(panels, end, 0, TOP, PANEL);
  q.skin(panels, [end[1], [-35.4, 43]], 0, TOP, PANEL);
  q.skin(q.glass, [[-35.4, 43], [-35.4, 47.8]], 0, TOP - 1.5);
  const W = q.side(3, -38.06, 22.4, 43);
  const tilt = new Frame(W.G.x, W.G.z, W.G.yaw + Math.atan2(0.8, 20.6));
  for (let i = 0; i < 7; i++) for (const [m, wide] of i === 6 ? [[0, 8.4]] : [[0, 8.4], [1.35, 8.4]]) hangCell(art, strip, tilt, 1.4, GLASS - 2.9 + i * STOREY + m, wide, 0.95, 0.06);
  yield 'courthouse stone';

  // the long backs: two storeys of stone with tall slits, six of white metal and windows, a shelf over each row, a wide one of slats at the top
  const south: P[] = [[-35.4, 47.8], [-37.7, 47.8], ...C.SOUTH_BACK];
  const [e0] = C.EAST_BACK;
  const east: P[] = [...C.EAST_BACK, [32.4, -34]];
  for (const [line, name] of [[south, 'south'], [east, 'east']] as const) {
    q.skin(panels, line, 0, GLASS, PANEL);
    q.skin(q.offices, line, GLASS, LINTEL);
    q.skin(steel, line, LINTEL, TOP - 0.8, STEEL);
    q.top([...line].reverse(), TOP - 0.8);
    for (let i = 0; i < 6; i++) q.ledge(steel, line, GLASS + (i + 0.82) * STOREY, 0.85, 0.09, 0xcfd6d8);
    for (const d of [0.5, 1.1, 1.7, 2.3]) q.ledge(steel, line, TOP - 1.1, d + 0.36, 0.08, STEEL, d);
    for (let i = 0; i < line.length; i++) {
      const [p, r] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
      const l = Math.hypot(r[0] - p[0], r[1] - p[1]);
      const n: P = [-(r[1] - p[1]) / l, (r[0] - p[0]) / l];
      steel.bar(F.p(line[i][0], TOP - 1.2, line[i][1]), F.p(line[i][0] + n[0] * 2.7, TOP - 1.2, line[i][1] + n[1] * 2.7), 0.12, STEEL);
      steel.bar(F.p(line[i][0] + n[0] * 0.9, 0, line[i][1] + n[1] * 0.9), F.p(line[i][0] + n[0] * 0.9, TOP - 1.2, line[i][1] + n[1] * 0.9), 0.16, STEEL);
    }
    const tall = art.cell(16, 60, (g, w, h, dark) => {
      fill(g, '#9c8f7a', 0, 0, w, h);
      fill(g, dark ? '#ffd993' : '#22343e', 3, 2, w - 6, h - 4);
    });
    for (let i = 1; i < line.length; i++) {
      const [p, r] = [line[i - 1], line[i]];
      const l = Math.hypot(r[0] - p[0], r[1] - p[1]);
      const G = F.at((p[0] + r[0]) / 2, (p[1] + r[1]) / 2, Math.atan2(-(r[1] - p[1]), r[0] - p[0]));
      for (let u = -l / 2 + 1.5; u < l / 2 - 0.8; u += 3) hangCell(art, tall, G, u, 1.2, 0.8, 4.2, 0.03);
    }
    yield `courthouse ${name} back`;
  }
  // what closes the wings behind
  q.skin(panels, [C.SOUTH_BACK[5], [3.1, 42.5], [24.8, 42.5], e0], 0, TOP - 0.8, PANEL);
  q.top([[SOUTH.u0, SOUTH.v], [EAST.u, SOUTH.v], [EAST.u, EAST.v0], [13.4, EAST.v0], [13.4, -30], [32.4, -34], ...[...C.EAST_BACK].reverse(), [24.8, 42.5], [3.1, 42.5], [3.1, 57.6], [-37.7, 57.6], [-35.4, 43]], TOP - 0.02);
  solid(b, F, SOUTH.pier, 39, SOUTH.v + BACK, 42.5, 0, TOP);
  solid(b, F, -38.2, SOUTH.pier, SOUTH.v, 42.5, 0, TOP);
  solid(b, F, -37.7, 3.1, 42.5, 58.4, 0, TOP);
  solid(b, F, EAST.u + BACK, 39, EAST.pier, SOUTH.v + BACK, 0, TOP);
  solid(b, F, EAST.u, 39, EAST.v0, EAST.pier, 0, TOP);
  solid(b, F, 17, 30, -41, EAST.v0, 0, TOP);
  yield 'courthouse shell';

  // the low block to the north, its dark eave and band of windows on the street behind
  q.block(panels, LOW, 0, 9.4, PANEL);
  const B = q.side(2, LOW[2], LOW[0], LOW[1]);
  hangCell(art, art.cell(240, 26, slit), B.G, -4, 5.6, 24, 2.2, 0.04);
  box(k.plain, B.G, -17, 9, 8.1, 8.5, 0, 1.6, 0x5b5a57);
  solid(b, F, LOW[0], LOW[1], LOW[2], LOW[3], 0, 9.4);
  yield 'courthouse low block';
}

function* roof(b: DistrictBuilder): Generator<string> {
  const q = court(b);
  const { F, steel } = q;
  const [u0, u1, v0, v1] = CANOPY;
  const [y, w] = [LID, 2.1];
  // the rim: a flat band all round, thin at its edge
  for (const [a0, a1, c0, c1] of [[u0, u1, v0, v0 + w], [u0, u1, v1 - w, v1], [u0, u0 + w, v0 + w, v1 - w], [u1 - w, u1, v0 + w, v1 - w]]) {
    box(steel, F, a0, a1, y + 0.1, y + 0.75, c0, c1, 0xd5d9d8);
  }
  // heavy beams across, lighter ones along, slats over them
  for (let i = 1; i < 7; i++) {
    const v = v0 + w + ((v1 - v0 - w * 2) * (i - 0.5)) / 6;
    box(steel, F, u0 + w, u1 - w, y - 0.55, y - 0.43, v - 0.32, v + 0.32, 0xb9c1c4);
    box(steel, F, u0 + w, u1 - w, y - 0.43, y + 0.5, v - 0.09, v + 0.09, 0xa9b2b6, false);
  }
  for (let i = 1; i < 9; i++) {
    const u = u0 + w + ((u1 - u0 - w * 2) * (i - 0.5)) / 8;
    box(steel, F, u - 0.13, u + 0.13, y - 0.25, y + 0.5, v0 + w, v1 - w, 0xb4bcbf);
  }
  yield 'courthouse beams';
  const n = 40;
  for (let i = 0; i < n; i++) {
    const v = v0 + w + ((v1 - v0 - w * 2) * (i + 0.5)) / n;
    sheetOf(steel, F, [u0 + w, y + 0.5, v + 0.31], [u1 - w, y + 0.5, v + 0.31], [u1 - w, y + 0.74, v - 0.31], [u0 + w, y + 0.74, v - 0.31], STEEL);
    sheetOf(steel, F, [u0 + w, y + 0.7, v - 0.31], [u1 - w, y + 0.7, v - 0.31], [u1 - w, y + 0.46, v + 0.31], [u0 + w, y + 0.46, v + 0.31], 0xd8dee0);
  }
  yield 'courthouse slats';
  // the column: a white foot, four strands that swell and close again, plates between them, four arms at the head
  const [cu, cv] = COLUMN;
  const [cx, cz] = F.g(cu, cv);
  const head = y - 5.4;
  steel.post(cx, cz, 1.25, DECK, DECK + 3.4, 0xf0f1ef, 16, 1.02);
  steel.post(cx, cz, 1.55, DECK, DECK + 0.18, 0xc9ccca, 16);
  const swell = (t: number): number => 0.62 + 0.62 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)) ** 0.8;
  const steps = 12;
  const from = DECK + 3.2;
  for (let i = 0; i < steps; i++) {
    const [t0, t1] = [i / steps, (i + 1) / steps];
    const [h0, h1] = [from + (head - from) * t0, from + (head - from) * t1];
    for (let j = 0; j < 4; j++) {
      const a = (j + 0.5) * (Math.PI / 2);
      const at = (t: number, turn: number, r: number): P2 => {
        const m = swell(t);
        return F.g(cu + Math.cos(a) * m + Math.cos(turn) * r, cv + Math.sin(a) * m + Math.sin(turn) * r);
      };
      for (let s = 0; s < 8; s++) {
        const [g0, g1] = [(s / 8) * Math.PI * 2, ((s + 1) / 8) * Math.PI * 2];
        const r = (t: number): number => 0.33 + 0.12 * Math.sin(Math.PI * t);
        const [p, o, p2, o2] = [at(t0, g0, r(t0)), at(t0, g1, r(t0)), at(t1, g0, r(t1)), at(t1, g1, r(t1))];
        steel.quad([o[0], h0, o[1]], [p[0], h0, p[1]], [p2[0], h1, p2[1]], [o2[0], h1, o2[1]], 0xf1f3f3, 0, 0, 0, 0);
      }
      // a rung between two strands
      const [c, d] = [(j + 0.5) * (Math.PI / 2), (j + 1.5) * (Math.PI / 2)];
      const m = swell(t1);
      steel.bar(F.p(cu + Math.cos(c) * m, h1, cv + Math.sin(c) * m), F.p(cu + Math.cos(d) * m, h1, cv + Math.sin(d) * m), 0.13, 0xc3cacd);
    }
  }
  steel.post(cx, cz, 0.5, from, head, 0x9aa5aa, 8, 0.5);
  steel.post(cx, cz, 1.12, head - 0.5, head + 0.5, 0xd9dedf, 16, 1.2);
  for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    steel.bar(F.p(cu + a * 0.6, head + 0.2, cv + c * 0.6), F.p(cu + a * 5.6, y - 0.4, cv + c * 5.6), 0.62, 0xe8ebeb);
  }
  // short struts where the roof rests on the walls
  for (let i = 0; i < 6; i++) {
    const v = -22 + i * 7;
    steel.bar(F.p(EAST.u + 0.6, TOP, v), F.p(EAST.u - 1.2, y - 0.2, v), 0.2, STEEL);
    const u = -31 + i * 6.4;
    steel.bar(F.p(u, TOP, SOUTH.v + 0.6), F.p(u, y - 0.2, SOUTH.v - 1.2), 0.2, STEEL);
  }
  b.collider(cx - 1.3, cx + 1.3, cz - 1.3, cz + 1.3, 0, 40, true);
  yield 'courthouse column';
}

/** The drum with its white door block, the water before it. */
function* rotunda(b: DistrictBuilder): Generator<string> {
  const q = court(b);
  const { F, k, stone, panels } = q;
  const n = 32;
  const ring = (r: number): P[] => Array.from({ length: n + 1 }, (_, i) => [DRUM.u + Math.cos((-i / n) * Math.PI * 2) * r, DRUM.v + Math.sin((-i / n) * Math.PI * 2) * r] as const);
  const [y0, slot, lid, top] = [DECK, DECK + DRUM.h - 2.6, DECK + DRUM.h - 1.7, DECK + DRUM.h];
  // (left to right for somebody outside: against the clock seen from above, which in u and v is with it)
  const round = [...ring(DRUM.r)].reverse();
  const loop = isOut(round) ? round : [...round].reverse();
  q.skin(stone, loop, y0, slot, STONE);
  q.skin(stone, loop, lid, top, STONE);
  const inner = loop.map(([u, v]) => [DRUM.u + (u - DRUM.u) * 0.965, DRUM.v + (v - DRUM.v) * 0.965] as const);
  q.skin(k.lamp, inner, slot, lid, 0x6b5a3c);
  k.plain.shelf([...inner].map(([u, v]) => F.g(u, v)), loop.map(([u, v]) => F.g(u, v)), slot, true, 0xc9b28f);
  k.plain.shelf([...inner].map(([u, v]) => F.g(u, v)), loop.map(([u, v]) => F.g(u, v)), lid, false, 0x8f7c60);
  q.top(loop.slice(0, -1), top - 0.4, 0xcfc8bb);
  // a low dome of glass
  const rows = 4;
  for (let j = 0; j < rows; j++) {
    const at = (i: number, t: number): P3 => {
      const a = (t / rows) * (Math.PI / 2);
      const p = loop[i];
      return F.p(DRUM.u + (p[0] - DRUM.u) * 0.78 * Math.cos(a), top - 0.4 + 2.2 * Math.sin(a), DRUM.v + (p[1] - DRUM.v) * 0.78 * Math.cos(a));
    };
    for (let i = 0; i < n; i++) k.lamp.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), i % 2 ? 0x8fa6ac : 0x9db3b8, 0, 0, 0, 0);
  }
  solidRing(b, loop.slice(0, -1).map(([u, v]) => F.g(u, v)), DECK, top);
  yield 'courthouse drum';
  const [u0, u1, v0, v1] = CUBE;
  const A = q.side(2, v0, u0, u1);
  const high = DECK + 6.4;
  const door = { u: 0, w: 5, y0: DECK, y1: DECK + 3.7 };
  const MARBLE = 0xffffff;
  pierced(panels, A.G, -A.h, A.h, DECK, high, [door], 0, MARBLE, 1.1);
  q.skin(panels, [[u1, v1], [u1, v0]], DECK, high, MARBLE);
  q.skin(panels, [[u0, v0], [u0, v1]], DECK, high, MARBLE);
  q.top([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], high, 0xf4f2ec);
  hangCell(k.art, k.art.cell(250, 185, (g, w, h, dark) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, dark ? '#fff0c4' : '#7d98a2');
    s.addColorStop(1, dark ? '#dfae66' : '#2c414b');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    if (dark) for (let i = 0; i < 3; i++) {
      fill(g, '#8c7c62', w * (0.2 + i * 0.26), h * 0.42, w * 0.08, h * 0.58);
      fill(g, '#dfae66', w * (0.215 + i * 0.26), h * 0.46, w * 0.05, h * 0.54);
    }
    fill(g, '#cdd4d6', 0, h * 0.3, w, h * 0.025);
    for (let i = 0; i <= 4; i++) fill(g, '#cdd4d6', (w * i) / 4 - (i === 4 ? 4 : i ? 2 : 0), 0, 4, h);
    for (let i = 0; i < 4; i++) fill(g, '#e9edee', w * (i / 4 + (i % 2 ? 0.03 : 0.205)), h * 0.58, w * 0.014, h * 0.2);
    type(g, 'UNITED STATES COURTHOUSE', w / 2, h * 0.16, w * 0.8, h * 0.075, { font: SERIF, color: dark ? '#5a4426' : '#eef3f4' });
    fill(g, '#fdfbf4', w * 0.29, h * 0.42, w * 0.17, h * 0.3);
    ['COURT', 'IS IN SESSION', 'jurors, parties', 'and counsel only', 'photo ID please'].forEach((t, i) => type(g, t, w * 0.375, h * (0.465 + i * 0.053), w * 0.15, h * (i < 2 ? 0.046 : 0.034), { font: SANS, color: i < 2 ? '#8e1f1f' : '#26282c' }));
  }), A.G, 0, DECK, 5, 3.7, -1.02);
  solid(b, F, u0, u1, v0 + 1, v1, DECK, high);
  for (const [a, c] of [[u0, u0 + 2.1], [u1 - 2.1, u1]]) solid(b, F, a, c, v0, v0 + 1, DECK, high);
  const [wu0, wu1, wv0, wv1] = C.WATER;
  box(k.plain, F, wu0, wu1, DECK, DECK + 0.42, wv0, wv1, 0x2c2e31, false);
  sheetOf(k.lamp, F, [wu0 + 0.12, DECK + 0.435, wv1 - 0.12], [wu1 - 0.12, DECK + 0.435, wv1 - 0.12], [wu1 - 0.12, DECK + 0.435, wv0 + 0.12], [wu0 + 0.12, DECK + 0.435, wv0 + 0.12], 0x5f8a96);
  solid(b, F, wu0, wu1, wv0, wv1, DECK, DECK + 0.42, false);
  yield 'courthouse doors';
}
/** Whether a ring runs from left to right for somebody outside it (u to the east, v to the south). */
const isOut = (r: readonly P[]): boolean => r.slice(1).reduce((s, p, i) => s + r[i][0] * p[1] - p[0] * r[i][1], 0) < 0;

// ---- the plaza

function* plaza(b: DistrictBuilder): Generator<string> {
  const q = court(b);
  const { F, k, panels, steel } = q;
  const w = C.world;
  const along: P = [Math.cos(ME.frame.yaw), -Math.sin(ME.frame.yaw)];
  const { u: U, v: V, n, rise, east, south } = STAIR;
  // ---- steps round the corner: risers and treads to the west and to the north, solid two by two
  const [west, north] = [q.side(3, U, V, south), q.side(2, V, U, east)];
  for (let i = 0; i < n; i++) {
    const [d, y] = [out(i), DECK - i * rise];
    const c = i % 2 ? CONCRETE : shade(CONCRETE, 1.03);
    wall(k.plain, F, U - d, V - d, U - d, south, y - rise, y, shade(c, 0.86));
    wall(k.plain, F, east, V - d, U - d, V - d, y - rise, y, shade(c, 0.8));
    if (i === n - 1) break;
    const e = out(i + 1);
    const low = y - rise;
    sheetOf(k.plain, F, [U - e, low, south], [U - d, low, south], [U - d, low, V - d], [U - e, low, V - e], c);
    sheetOf(k.plain, F, [U - e, low, V - e], [U - d, low, V - d], [east, low, V - d], [east, low, V - e], c);
    if (i % 2 === 0) {
      const o = out(Math.min(n - 1, i + 2));
      const ring: P[] = [[U - o, V - o], [east, V - o], [east, V - d], [U - d, V - d], [U - d, south], [U - o, south]];
      solidRing(b, ring.map(([u, v]) => F.g(u, v)), 0, low, false);
    }
  }
  yield 'courthouse steps';
  // the plaza's own body, its paving, the edges that are no steps
  snug(b, F, U, EAST.u + BACK, V - 3, SOUTH.v + BACK, 0, DECK, 0.5);
  snug(b, F, U, -36, SOUTH.v, 58, 0, DECK, 0.5);
  plazaFloor(b, [w(U, V), w(U, SOUTH.v), w(SOUTH.u0, SOUTH.v), w(SOUTH.pier, SOUTH.v), w(SOUTH.pier, SOUTH.v + BACK), w(EAST.u + BACK, SOUTH.v + BACK), w(EAST.u + BACK, EAST.pier), w(EAST.u, EAST.pier), w(EAST.u, V - 3), w(east, V - 3), w(east, V)], { base: '#cbc7bd', joint: '#8f8b82', along, slabs: 6, metres: 9, pattern: 'band' }, DECK + 0.004);
  yield 'courthouse plaza floor';
  const walk: P[][] = [[[-52.6, -72], [-52.6, 60], [U, 60], [U, -72]], [[U, -72], [U, V - 1], [LOW[0], V - 1], [LOW[0], -72]], [[LOW[0], -72], [LOW[0], LOW[2]], [40, LOW[2]], [40, -72]], [[LOW[1], LOW[2]], [LOW[1], -36], [40, -36], [40, LOW[2]]], [[U, 57], [U, 64], [38, 64], [38, 22], [24, 22], [24, 57]]];
  plazaFloors(b, walk.map((r) => r.map(([u, v]) => w(u, v))), { base: '#bdb8ad', joint: '#88847b', along, slabs: 6, metres: 9 }, FLOOR_Y);
  yield 'courthouse walks';
  const grey = 0xbdb4a4;
  const slab = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, shut = true): void => {
    q.skin(panels, [[u0, v0], [u0, v1], [u1, v1], [u1, v0], [u0, v0]], y0, y1, grey);
    q.top([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], y1, 0xcfc8ba);
    solid(b, F, u0, u1, v0, v1, y0, y1, shut);
  };
  // the wall with the name, a low wall north of the plaza, one round the beds on the Boulevard
  slab(east, east + 0.5, V - 9.6, V + 4, 0, 3.75);
  slab(east + 0.5, LOW[0], V - 3.4, V - 3, 0, DECK + 0.9);
  slab(east + 0.5, LOW[0], V - 8, V - 7.6, 0, 1.2);
  slab(U - 0.4, U, south + 0.4, 58, 0, DECK + 0.55);
  slab(U - out(n - 1) - 0.4, U, south, south + 0.4, 0, DECK + 0.55);
  slab(U - 0.4, -36, 58, 58.4, 0, DECK + 0.55);
  k.plain.flat([[U, south], [SOUTH.u0, south], [SOUTH.u0, 23], [-38, 23], [-38, 58], [U, 58]].map(([u, v]) => F.g(u, v)), DECK + 0.3, true, 0x9d8a6b);
  slab(U, SOUTH.u0, south, south + 0.4, DECK, DECK + 0.55, false);
  k.plain.flat([[east + 0.5, V - 7.6], [LOW[0], V - 7.6], [LOW[0], V - 3.4], [east + 0.5, V - 3.4]].map(([u, v]) => F.g(u, v)), 1.05, true, 0x9d8a6b);
  solid(b, F, east + 0.5, LOW[0], V - 7.6, V - 3.4, 0, 1.05, false);
  const name = q.side(3, east, V - 9.6, V + 4);
  raised(k, name.G, words('LLOYD D. GEORGE', '600 #px Georgia, serif', 3, 0.3, 0.12, 300), -3.5, 2.95, 0.01, 0.04, 0x3b3029, 0x2a221d, k.plain);
  raised(k, name.G, words('UNITED STATES COURTHOUSE', '600 #px Georgia, serif', 5, 0.3, 0.12, 340), -2.5, 2.5, 0.01, 0.04, 0x3b3029, 0x2a221d, k.plain);
  // the holes the forms left in the concrete
  const tie = k.art.cell(12, 12, (g, cw) => disc(g, '#6f675a', cw / 2, cw / 2, cw * 0.4));
  for (let i = 0; i < 9; i++) for (const y of [0.55, 1.75, 3.3]) hangCell(k.art, tie, name.G, -6.2 + i * 1.5, y, 0.07, 0.07, 0.012);
  yield 'courthouse name';
  // ---- rails of steel down the steps
  const down = (G: Frame, u: number): void => {
    const line: P2[] = [[-0.9, DECK], [0, DECK], [out(STAIR.rest) - STAIR.wide, DECK - STAIR.rest * rise], [out(STAIR.rest), DECK - STAIR.rest * rise], [out(n - 1), rise], [out(n - 1) + 0.45, 0]];
    for (const h of [0.92, 0.5]) for (let i = 1; i < line.length - (h < 0.9 ? 1 : 0); i++) steel.bar(G.p(u, line[i - 1][1] + h, line[i - 1][0]), G.p(u, (i === 5 ? 0.02 : line[i][1]) + h, line[i][0]), 0.05, 0xb9bec0);
    for (const [v, y] of [...line, [(line[3][0] + line[4][0]) / 2, (line[3][1] + line[4][1]) / 2] as P2]) steel.bar(G.p(u, y, v), G.p(u, y + 0.92, v), 0.05, 0xa9aeb0);
  };
  for (let v = V + 2.4; v < south - 1; v += 3.8) down(west.G, west.x(v));
  for (const u of [-38.6, -34.8]) down(north.G, north.x(u));
  yield 'courthouse rails';
}

const JUROR = ['A juror: “Nine hours. A man says he won the car. The other man says he won it back. We have to decide who is lying. Both, I think.”', 'A juror: “They pay fifty dollars a day. Lunch is six. I am up forty-four dollars, the best run I have had in this town.”', 'A juror: “I am not allowed to say anything about the case. It is about a parrot.”'];
const MARSHAL = ['The marshal: “No phones, no knives, no cats.” He looks again. “It does say cats.”', 'The marshal: “This place was the first federal building in the country built to stand up to a blast after Oklahoma City. You are not getting in with that lighter.”', 'The marshal: “The roof up there does nothing about rain. It is for shade. In this town that is the bigger mercy.”'];

function* life(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const q = court(b);
  const { F, k } = q;
  const g = new Garden();
  let i = 0;
  for (let v = 10.5; v < 57; v += 3.1) for (const u of [-41.2, -39.4]) if (!(u > -40 && v > 22)) g.heap(...F.g(u + (i % 3) * 0.2, v + (i % 2)), 0.62 + (i % 4) * 0.09, 40 + i++, i % 3 ? 0 : 8, LANTANA, DECK + 0.32, 0.9);
  for (let u = -26.6; u < -5.5; u += 2.7) g.heap(...F.g(u, STAIR.v - 5.4 + (i % 3) * 0.5), 0.66 + (i % 3) * 0.12, 60 + i++, i % 2 ? 9 : 0, LANTANA, 1.06, 0.95);
  g.plant(b);
  yield 'courthouse beds';
  // agaves before the pane of light by the east wall, the squares the trees grow in
  const leaf = new Faces();
  for (const [u, v] of [[1.6, -39.4], [2.3, -37.8], [1.7, -36.1], [2.4, -34.4], [-41, -8 + 18.6], [-39.6, 14.2]] as const) {
    const [x, z] = F.g(u, v);
    const y = v > 0 ? DECK + 0.32 : DECK;
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4;
      const [r, h] = [0.3 + (j % 4) * 0.12, 0.72 - (j % 4) * 0.13];
      const [c, s] = [Math.cos(a), Math.sin(a)];
      leaf.tri([x - s * 0.07, y, z + c * 0.07], [x + s * 0.07, y, z - c * 0.07], [x + c * r, y + h, z + s * r], j % 3 ? 0x7f9b83 : 0x94ae92);
    }
  }
  leaf.mesh(b, leafPaint(b));
  const pane = q.side(3, 3.1, -42.6, -32.6);
  box(k.lamp, pane.G, -pane.h, pane.h, DECK + 0.3, DECK + 2.6, -0.06, 0, 0xa9c8bc, false);
  for (let u = -pane.h; u <= pane.h + 0.01; u += 1.25) box(q.steel, pane.G, u - 0.03, u + 0.03, DECK, DECK + 2.66, -0.1, 0.04, STEEL, false);
  box(q.steel, pane.G, -pane.h, pane.h, DECK + 2.6, DECK + 2.7, -0.12, 0.06, STEEL);
  solid(b, pane.G, -pane.h, pane.h, -0.15, 0.1, DECK, DECK + 2.6);
  for (const [u, v] of C.TREES) {
    sheetOf(k.plain, F, [u - 0.8, DECK + 0.02, v + 0.8], [u + 0.8, DECK + 0.02, v + 0.8], [u + 0.8, DECK + 0.02, v - 0.8], [u - 0.8, DECK + 0.02, v - 0.8], 0x6a5747);
  }
  yield 'courthouse plaza beds';
  // (the plaza's trees stand on the ground under it, so they are that much taller)
  const tree = (kind: number, [u, v]: P, size: number): number[] => [kind, ...C.world(u, v), size];
  yield* plant(b, [...C.TREES.flatMap((p, n) => tree(LEAF, p, 7 + (n % 2) * 0.5)), ...C.PALMS.flatMap((p, n) => tree(DATE, p, 9.4 + (n % 3) * 0.7)), ...[-60, -52].flatMap((v, n) => tree(LEAF, [-20 + n * 6, v], 5.4))], ME.origin, blocked);
  // ---- bollards along the Boulevard
  for (const [u, v] of C.BOLLARDS) {
    const [x, z] = F.g(u, v);
    if (blocked(x + ME.origin.x, z + ME.origin.z, 0.5)) continue;
    k.plain.post(x, z, 0.34, 0, 0.72, 0xe4e1d8, 12);
    b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 0.72, false);
  }
  // ---- benches, the flag
  for (const [[u, v], yaw] of C.BENCHES) {
    const B = F.at(u, v, yaw);
    box(k.plain, B, -1.2, 1.2, DECK, DECK + 0.36, -0.2, 0.2, 0xb6b0a4);
    box(k.plain, B, -1.35, 1.35, DECK + 0.36, DECK + 0.46, -0.28, 0.28, 0xdedacf);
    b.seat({ kind: 'bench', x: B.x, y: DECK, z: B.z, h: 0.46, yaw: B.yaw });
    solid(b, B, -1.35, 1.35, -0.28, 0.28, DECK, DECK + 0.45);
  }
  const [fx, fz] = F.g(-22, -35.6);
  k.plain.post(fx, fz, 0.7, DECK, DECK + 0.4, 0xd8d3c7, 14);
  b.collider(fx - 0.55, fx + 0.55, fz - 0.55, fz + 0.55, DECK, DECK + 0.4, true);
  flagpole(k, F, -22, -35.6, DECK + 0.4, 12, 3);
  yield 'courthouse benches';
  yield* cart(b, q);
}

function* cart(b: DistrictBuilder, q: Court): Generator<string> {
  const { F, k } = q;
  const X = F.at(...C.CART, -Math.PI / 2);
  const P = k.plain;
  const Y = DECK;
  box(k.metal, X, -1.05, 1.05, Y + 0.32, Y + 1.02, -0.42, 0.42, 0xd2d6d9);
  box(P, X, -1.12, 1.12, Y + 1.02, Y + 1.07, -0.5, 0.52, 0xe9ecee);
  hangCell(k.art, k.art.cell(190, 62, (g, w, h) => {
    fill(g, '#b3222b', 0, 0, w, h);
    fill(g, '#ffd25a', 0, h * 0.9, w, h * 0.1);
    type(g, 'COURTHOUSE HOT DOGS', w / 2, h * 0.34, w * 0.9, h * 0.3, { font: SANS, color: '#fff6df' });
    type(g, 'DOG 6   PRETZEL 5   WATER 3', w / 2, h * 0.69, w * 0.84, h * 0.18, { font: SANS, color: '#ffd25a' });
  }), X, 0, Y + 0.36, 2.02, 0.64, 0.435);
  for (const u of [-0.75, 0.75]) {
    const wheel = Array.from({ length: 14 }, (_, i): P2 => [u + Math.cos((i / 14) * Math.PI * 2) * 0.24, Y + 0.24 + Math.sin((i / 14) * Math.PI * 2) * 0.24]);
    for (const [r, c, v] of [[1, 0x1c1d20, 0.46], [0.55, 0xc9cdd0, 0.47]]) P.fan(wheel.map(([a, y]) => X.p(u + (a - u) * r, Y + 0.24 + (y - Y - 0.24) * r, v)), wheel, c);
  }
  // the steam table with its lids, buns, bottles, the tongs' tray
  box(k.metal, X, -0.9, 0.1, Y + 1.07, Y + 1.2, -0.3, 0.2, 0xb9bec2);
  for (const u of [-0.65, -0.15]) box(k.metal, X, u - 0.2, u + 0.2, Y + 1.2, Y + 1.25, -0.24, 0.14, 0xe4e7e9);
  for (let i = 0; i < 5; i++) {
    const [x, z] = X.g(0.3 + (i % 3) * 0.14, -0.1 + Math.floor(i / 3) * 0.16);
    P.box(x, Y + 1.11, z, 0.11, 0.08, 0.2, X.yaw, i % 2 ? 0xd9a45c : 0xe3b26c);
  }
  for (const [u, c] of [[0.8, 0xc81e1e], [0.92, 0xf0c02a], [1.03, 0x3d8a3a]]) {
    const [x, z] = X.g(u, 0.3);
    P.post(x, z, 0.04, Y + 1.07, Y + 1.25, c, 8, 0.03);
    P.post(x, z, 0.012, Y + 1.25, Y + 1.32, c, 6, 0.004);
  }
  // the umbrella: eight panes, red and yellow
  const [mx, mz] = X.g(-0.2, -0.32);
  k.metal.post(mx, mz, 0.03, Y + 0.3, Y + 2.75, 0xd2d6d9, 8);
  for (let i = 0; i < 8; i++) {
    const at = (j: number, r: number, y: number): P3 => [mx + Math.cos((j / 8) * Math.PI * 2) * r, y, mz + Math.sin((j / 8) * Math.PI * 2) * r];
    const c = i % 2 ? 0xffcf4a : 0xc8242c;
    P.tri(at(i + 1, 1.35, Y + 2.2), at(i, 1.35, Y + 2.2), at(0, 0, Y + 2.75), c);
    P.tri(at(i, 1.35, Y + 2.2), at(i + 1, 1.35, Y + 2.2), at(0, 0, Y + 2.72), shade(c, 0.75));
    P.quad(at(i + 1, 1.35, Y + 2.05), at(i, 1.35, Y + 2.05), at(i, 1.35, Y + 2.2), at(i + 1, 1.35, Y + 2.2), c);
    P.quad(at(i, 1.35, Y + 2.05), at(i + 1, 1.35, Y + 2.05), at(i + 1, 1.35, Y + 2.2), at(i, 1.35, Y + 2.2), shade(c, 0.75));
  }
  solid(b, X, -1.1, 1.1, -0.45, 0.45, Y, Y + 1.07);
  yield 'courthouse cart';
  const [cu, cv] = C.CART;
  const who = (u: number, v: number, yaw: number, pose: Stander['pose'], look?: Stander['look'], y = Y): Stander => ({ x: F.g(u, v)[0], y, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose, look });
  const West = -Math.PI / 2;
  standers(b, 'court', [who(cu + 0.85, cv, West, 'free', { top: 0xc8242c }), who(cu - 1.5, cv + 0.5, -West, 'pockets', { top: 0x2b3140 }), who(-13.4, -14.1, Math.PI, 'pockets', { top: 0x1e2a3c, vest: 0x101317 }), who(-17.2, -24.6, -0.6, 'phone', { top: 0x3a3d44 }), who(-18.6, -19.4, 1.9, 'talk', { top: 0xb9a27c }), who(-17.5, -18.7, -1.3, 'talk', { top: 0x32445e }), who(-35, -31.4, 2.3, 'photo'), who(-50.4, -30.4, 1.6, 'gawk', undefined, 0)]);
  yield 'courthouse people';
  const at = (u: number, v: number, y = Y): readonly [number, number, number] => ((p) => [p[0], y, p[1]] as const)(F.g(u, v));
  b.shopSpots.push({ kind: 'store', position: b.toWorld(...at(cu - 0.85, cv)), radius: 1.7, label: 'Courthouse Hot Dogs', hint: 'sniff the cart', catalog: 'courthouse-cart' });
  let [juror, law, wet] = [0, 0, 0];
  const talk = (label: string, hint: string, u: number, v: number, radius: number, say: () => string): void => {
    b.shopSpots.push({ kind: 'talk', position: b.toWorld(...at(u, v)), radius, label, hint, say });
  };
  talk('A juror on a break', 'listen', -18, -18.2, 1.6, () => JUROR[juror++ % JUROR.length]);
  talk('The marshal at the door', 'try to walk in', -12, -14.4, 1.9, () => MARSHAL[law++ % MARSHAL.length]);
  talk('The long table of water', 'have a drink', -11.4, -24, 1.5, () => ['It is one inch deep and forty feet long. Lou drinks a piece of the federal budget.', 'The water runs over the edge without a sound. Lou waits for it to stop. It has been running since 2000.'][wet++ % 2]);
  const [lx, lz] = F.g(-14, -18);
  b.light(0xffe2b4, 14, 26, lx, DECK + 6, lz, 0.05);
  const [sx, sz] = F.g(-40, -30);
  b.light(0xffe2b4, 9, 20, sx, DECK + 5, sz, 0.05);
  // the paints
  clad(b, q.stone, 'ashlar', 0xffe8cc, 0.34, 34);
  yield 'courthouse stone paint';
  clad(b, q.panels, 'panels', 0xd6dcf4, 0.3, 30);
  yield 'courthouse panel paint';
  q.steel.mesh(b, paint(b, { roughness: 0.55, metalness: 0.15, emissive: 0xffe9c8 }, 0, 0.2, 1));
  q.glass.mesh(b, twin(b, 512, gallery, 9, STOREY, GLASS, 0.85, { roughness: 0.12, metalness: 0.35 }));
  yield 'courthouse glass paint';
  q.offices.mesh(b, twin(b, 256, bureau, 6, STOREY, GLASS, 0.8, { roughness: 0.5, metalness: 0.1 }));
  yield 'courthouse office paint';
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [road, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, {
    id: ME.id,
    zone: ME.zone,
    origin: ME.origin,
    site: ME.site,
    seenFrom: 700, near: LOW_NEAR,
    paving: null,
    estimate: { vertices: 45000, geometryMB: 3, canvasMB: 14 },
    pieces: [function* (b) {
      yield* stones(b);
      yield* roof(b);
      yield* rotunda(b);
      yield* plaza(b);
      yield* life(b, (x, z, r) => road.blocks(x, z, r));
    }],
  });
}
