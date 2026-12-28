// "63" on the corner of Harmon Avenue, after photographs: bays of dark glass that lean out over a terrace level with the footbridges, silver panels round them, the
// drum on the roof with its great curved screen, Ocean Prime's umbrellas, the round lobby. Lou walks into Arte Museum's hall of moving light and into the lobby.
// Numbers: sixtyThreePlan.ts. Lab entry: `?district=heroSixtyThree`.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import '../world/showcaseStores';
import '../world/sixtyThreeCatalogs';
import { addStool } from '../world/seats';
import { SANS_FONT, words } from './boneyardKit.ts';
import { raised } from './civicKit.ts';
import { Frame, Kit, box, hangCell, local, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { footprintColliders } from './heroNynyKit.ts';
import { lit, picture, std } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { HEAVY, disc, fill, shop, type } from './placeKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { DECK, DRUM, EAST, EDGE, HALL, HALL_DOOR, LEAN, LEAN0, LEAN1, LOBBY, LOW, NORTH, NORTH_UP, ORIGIN as O, RIM, ROOF, SITE, SOUTH, TERRACE, clip } from './sixtyThreePlan.ts';
import type { P } from './sixtyThreePlan.ts';
import { standers } from './standers.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const ID = 'hero-sixty-three';
const here = (line: readonly P[]): P2[] => local(line, O) as P2[];
const [SILVER, SLATE, DARK, STEEL] = [0xd4d6da, 0x6c6f76, 0x24262b, 0xa8acb2];
const UP: readonly P[] = [...NORTH_UP, ...EAST.slice(1), ...SOUTH.slice(1, -1)];
const DOWN: readonly P[] = [...NORTH, ...EAST.slice(1), ...SOUTH.slice(1, -1)];

/** One bay of the front between two corners: `at(t, y, out)` is a point `t` of the way along from its north corner, `out` metres before it. */
class Bay {
  readonly l: number;
  private readonly n: P2;
  constructor(private readonly p: P2, private readonly q: P2) {
    this.l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    this.n = [(q[1] - p[1]) / this.l, -(q[0] - p[0]) / this.l];
  }
  at(t: number, y: number, out = 0): P3 {
    const k = Math.max(0, Math.min(1, (y - LEAN0) / (LEAN1 - LEAN0)));
    return [this.p[0] + (this.q[0] - this.p[0]) * t + LEAN[0] * k + this.n[0] * out, y, this.p[1] + (this.q[1] - this.p[1]) * t + LEAN[1] * k + this.n[1] * out];
  }
  /** Flat on it; the picture in metres of `m` across, `h` up. */
  pane(f: Faces, t0: number, t1: number, y0: number, y1: number, out: number, c = 0xffffff, m = 1, h = 1): void {
    f.quad(this.at(t1, y0, out), this.at(t0, y0, out), this.at(t0, y1, out), this.at(t1, y1, out), c, (-t1 * this.l) / m, (-t0 * this.l) / m, y0 / h, y1 / h);
  }
  /** Standing out from it: front, sides, top, underside. */
  slab(f: Faces, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: number, m = 6.4, h = 3.2): void {
    this.pane(f, t0, t1, y0, y1, o1, c, m, h);
    f.quad(this.at(t0, y0, o1), this.at(t0, y0, o0), this.at(t0, y1, o0), this.at(t0, y1, o1), c, 0, (o1 - o0) / m, y0 / h, y1 / h);
    f.quad(this.at(t1, y0, o0), this.at(t1, y0, o1), this.at(t1, y1, o1), this.at(t1, y1, o0), c, 0, (o1 - o0) / m, y0 / h, y1 / h);
    f.quad(this.at(t1, y1, o1), this.at(t0, y1, o1), this.at(t0, y1, o0), this.at(t1, y1, o0), c, 0, 0.1, 0, 0.1);
    f.quad(this.at(t1, y0, o0), this.at(t0, y0, o0), this.at(t0, y0, o1), this.at(t1, y0, o1), c, 0, 0.1, 0, 0.1);
  }
  frame(): Frame {
    return new Frame((this.p[0] + this.q[0]) / 2, (this.p[1] + this.q[1]) / 2, Math.atan2(this.n[0], this.n[1]));
  }
}
const BAYS = EAST.slice(1).map((q, i) => new Bay(here([EAST[i]])[0], here([q])[0]));

/** Silver panels with dark joints, 3.2 by 1.6 m. */
const panels = (b: DistrictBuilder): THREE.MeshStandardMaterial => std(b, {
  vertexColors: true, roughness: 0.42, metalness: 0.35,
  map: picture(b, 256, 128, (g) => {
    fill(g, '#ffffff', 0, 0, 256, 128);
    for (const [x, y, c] of [[0, 0, 'rgba(0,0,30,0.05)'], [128, 64, 'rgba(0,0,30,0.07)'], [0, 64, 'rgba(255,255,255,0.4)']] as const) fill(g, c, x, y, 128, 64);
    for (const y of [0, 64]) { fill(g, '#5f626a', 0, y, 256, 1.6); fill(g, '#5f626a', y ? 64 : 0, y, 1.6, 64); fill(g, '#5f626a', (y ? 64 : 0) + 128, y, 1.6, 64); }
  }),
});
/** Dark glass, 6 m across and 4.8 up: uprights every metre and a half, rails, rooms behind it after dark. */
const glazing = (b: DistrictBuilder): THREE.MeshStandardMaterial => {
  const paint = (dark: boolean) => (g: Ctx): void => {
    const [w, h] = [512, 410];
    const deep = g.createLinearGradient(0, 0, 0, h);
    for (const [q, c] of dark ? [[0, '#3a2a18'], [0.45, '#c98a4a'], [0.75, '#7a4c26'], [1, '#2a1c10']] as const : [[0, '#33424c'], [0.5, '#1d272e'], [1, '#12181c']] as const) deep.addColorStop(q, c);
    g.fillStyle = deep;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) fill(g, dark ? ['rgba(255,220,160,0.35)', 'rgba(20,10,0,0.4)', 'rgba(255,190,110,0.2)'][i % 3] : ['rgba(150,190,205,0.16)', 'rgba(0,0,0,0.2)', 'rgba(110,150,160,0.12)'][i % 3], ((i * 3) % 8) * (w / 8), 0, w / 8, h);
    if (dark) for (let i = 0; i < 9; i++) disc(g, '#fff0cc', (i + 0.5) * (w / 9), h * (0.2 + (i % 3) * 0.05), 5);
    for (let i = 0; i <= 4; i++) fill(g, '#0a0b0d', i * (w / 4) - 4, 0, 8, h);
    for (const q of [0, 0.5, 1]) fill(g, '#0a0b0d', 0, h * q - 5, w, 10);
  };
  return lit(b, { map: picture(b, 512, 410, paint(false)), emissiveMap: picture(b, 512, 410, paint(true)), roughness: 0.16, metalness: 0.35 }, 0, 0.75);
};

/** The walls: podium, bays, the metal over them, the long sides, the roof. */
function* walls(b: DistrictBuilder, k: Kit, f: Faces, glass: Faces, clear: Faces): Generator<string> {
  const [north, up, south] = [here(NORTH), here(NORTH_UP), here(SOUTH)];
  f.wall(north, 0, LOW, { c: SILVER, m: 6.4, v1: LOW / 3.2 });
  f.flat(here(DOWN), LOW, true, SLATE, 6);
  // over the footbridge: back a little, five long slots of light in it; its last corner leans out with the bays
  const lean = up.map((p, i): P2 => (i === up.length - 1 ? [p[0] + LEAN[0], p[1] + LEAN[1]] : p));
  f.wall(up, LOW, LEAN0, { c: SILVER, m: 6.4, v0: LOW / 3.2, v1: LEAN0 / 3.2 });
  f.wall(up, LEAN0, LEAN1, { c: SILVER, m: 6.4, v0: LEAN0 / 3.2, v1: LEAN1 / 3.2 }, lean);
  f.wall(lean, LEAN1, RIM, { c: SILVER, m: 6.4, v0: LEAN1 / 3.2, v1: RIM / 3.2 });
  f.wall(south, 0, LEAN0, { c: SLATE, m: 6.4, v1: LEAN0 / 3.2 });
  const back = south.map((p, i): P2 => (i ? p : [p[0] + LEAN[0], p[1] + LEAN[1]]));
  f.wall(south, LEAN0, LEAN1, { c: SLATE, m: 6.4, v0: LEAN0 / 3.2, v1: LEAN1 / 3.2 }, back);
  f.wall(back, LEAN1, RIM, { c: SLATE, m: 6.4, v0: LEAN1 / 3.2, v1: RIM / 3.2 });
  for (let q = 0; q < 6; q++) for (let i = 5 + (q % 2); i < 10 - ((q * 2) % 3 === 0 ? 1 : 0); i++) {
    const [p, z] = [up[i], up[i + 1]];
    const F = new Frame((p[0] + z[0]) / 2, (p[1] + z[1]) / 2, Math.atan2(z[1] - p[1], -(z[0] - p[0])));
    const l = Math.hypot(z[0] - p[0], z[1] - p[1]);
    box(k.lamp, F, -l / 2, l / 2, 9.6 + q * 0.86, 9.68 + q * 0.86, 0, 0.05, 0xf0ff9a, false);
  }
  yield 'sixty-three sides';

  for (const [i, bay] of BAYS.entries()) {
    const wide = i % 2 === 1;
    const [t0, t1] = [(wide ? 0.75 : 0.95) / bay.l, 1 - (wide ? 0.75 : 0.95) / bay.l];
    // the ground floor under the terrace, glass between silver piers
    bay.pane(glass, t0, t1, 0.25, 4.5, 0.02, 0xffffff, 6, 4.8);
    for (const [a, c] of [[0, t0], [t1, 1]] as const) bay.slab(f, a, c, 0, LOW, -0.1, 0.12, SILVER);
    bay.slab(f, 0, 1, 0, 0.25, -0.1, 0.1, SLATE);
    bay.slab(f, 0, 1, 4.5, LOW, -0.1, 0.1, SILVER);
    // level with the terrace; the second bay is the museum's way in
    const mid = i === HALL_DOOR.bay ? HALL_DOOR.half / bay.l : 0;
    for (const [a, c] of mid ? [[t0, 0.5 - mid], [0.5 + mid, t1]] as const : [[t0, t1]] as const) bay.pane(glass, a, c, DECK, LEAN0 - 0.4, 0.02, 0xffffff, 6, 4.8);
    if (mid) bay.slab(f, 0.5 - mid, 0.5 + mid, DECK + HALL_DOOR.h, LEAN0 - 0.4, -0.3, 0.06, DARK);
    bay.slab(f, 0, 1, LEAN0 - 0.4, LEAN0, -0.1, 0.16, SILVER);
    // the leaning glass, the panels that run up beside it and fold over it
    bay.pane(glass, t0, t1, LEAN0, LEAN1, 0.02, 0xffffff, 6, 4.8);
    for (const [y0, y1] of [[LOW, LEAN0], [LEAN0, LEAN1]] as const) for (const [a, c] of [[0, t0], [t1, 1]] as const) bay.slab(f, a, c, y0, y1, -0.1, 0.22, SILVER);
    bay.slab(f, 0, 1, LEAN1, RIM, -0.35, 0.22, SILVER);
  }
  yield 'sixty-three bays';
  // roof terrace, its glass, the roof behind the drum
  const top = here([...NORTH_UP.slice(0, -1), ...EAST.map(([x, z]): P => [x + LEAN[0], z + LEAN[1]]), ...SOUTH.slice(1, -1)]);
  f.flat(top, ROOF, true, 0x8d8a86, 6);
  for (const [i, bay] of BAYS.entries()) {
    sheetGlass(k, clear, bay.at(0.02, RIM), bay.at(0.98, RIM), 0.75);
    if (i % 2) for (const t of [0.05, 0.95]) k.plain.bar(bay.at(t, RIM), [bay.at(t, RIM)[0], RIM + 0.8, bay.at(t, RIM)[2]], 0.05, STEEL);
  }
  // under and round it: what stops Lou
  footprintColliders(b, here(DOWN), 0, LOW);
  footprintColliders(b, here(UP), LOW, DECK);
  footprintColliders(b, here(UP), DECK + HALL.h, ROOF);
  const H = HALL;
  const door = BAYS[HALL_DOOR.bay].at(0.5, DECK);
  const [z0, z1] = [door[2] + O.z - HALL_DOOR.half, door[2] + O.z + HALL_DOOR.half];
  const middle = clip(clip(UP, 1, 1, H.z0), 1, -1, H.z1);
  for (const part of [clip(UP, 1, -1, H.z0), clip(UP, 1, 1, H.z1), clip(middle, 0, -1, H.x0), clip(clip(middle, 0, 1, H.x1), 1, -1, z0), clip(clip(middle, 0, 1, H.x1), 1, 1, z1)]) if (part.length > 2) footprintColliders(b, here(part), DECK, DECK + H.h);
}
/** A low sheet of glass along an edge, seen from both sides. */
function sheetGlass(k: Kit, clear: Faces, a: P3, c: P3, h: number): void {
  for (const [p, q] of [[a, c], [c, a]] as const) clear.quad([q[0], q[1], q[2]], [p[0], p[1], p[2]], [p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]]);
  k.lamp.bar([a[0], a[1] + h, a[2]], [c[0], c[1] + h, c[2]], 0.05, 0xf4ead8);
}

/** The terrace level with the footbridges, on slanted piers, a glass rail along its edge. */
function* terrace(b: DistrictBuilder, k: Kit, f: Faces, clear: Faces, blocked: Blocked): Generator<string> {
  const ring = here(TERRACE);
  const y = DECK - 0.012;
  f.flat(ring, y, true, 0xb6b0a6, 3);
  f.flat(ring, LOW + 0.05, false, 0x9b9da2, 6);
  footprintColliders(b, ring, LOW + 0.05, y);
  const [p, q] = here(EDGE);
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const E = new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0])));
  // (u runs toward the bridges: the rail begins where their own parapet ends)
  const [u0, u1] = [-l / 2 + 0.6, l / 2 - 3.6];
  box(f, E, -l / 2, l / 2, LOW, DECK + 0.12, -0.05, 0.14, SILVER);
  for (let u = u0; u < u1; u += 2.4) {
    const v = Math.min(u1, u + 2.4);
    sheetGlass(k, clear, E.p(v - 0.05, DECK + 0.14, 0), E.p(u + 0.05, DECK + 0.14, 0), 1.35);
    box(k.plain, E, u - 0.03, u + 0.03, DECK, DECK + 1.5, -0.03, 0.03, STEEL);
  }
  solid(b, E, u0, u1, -0.08, 0.12, DECK, DECK + 1.85);
  for (const t of [0.24, 0.5, 0.76]) {
    const u = l / 2 - t * l;
    const [x, z] = E.g(u, -1.2);
    if (blocked(x + O.x, z + O.z, 0.9)) continue;
    // wide at the top, narrow at its foot
    for (const s of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const F = new Frame(x, z, E.yaw + s);
      f.quad(F.p(-0.42, 0, 0.42), F.p(0.42, 0, 0.42), F.p(0.95, LOW, 0.95), F.p(-0.95, LOW, 0.95), SILVER, 0, 0.3, 0, 1.6);
    }
    b.collider(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0, LOW, true);
  }
  // lamps under it, planters and benches on it
  for (let i = 0; i < 9; i++) { const [x, z] = E.g(l / 2 - 5 - i * 5.4, -2.3); k.lamp.post(x, z, 0.14, LOW - 0.02, LOW + 0.05, 0xfff0d0, 10); }
  for (const u of [12, 2, -9]) {
    box(f, E, u - 1.5, u + 1.5, DECK, DECK + 0.55, -1.1, -0.4, 0x5f5a54);
    solid(b, E, u - 1.5, u + 1.5, -1.1, -0.4, DECK, DECK + 0.6);
    for (let i = 0; i < 9; i++) { const [x, z] = E.g(u - 1.3 + i * 0.32, -0.75 + ((i * 5) % 3) * 0.1); k.plain.post(x, z, 0.16, DECK + 0.5, DECK + 0.95 + ((i * 7) % 4) * 0.12, [0x4f7a3c, 0x6a8f4a, 0x3f6a38][i % 3], 5, 0.02); }
  }
  yield 'sixty-three terrace';
}

/** The drum: silver below, the great screen, and what it shows. */
function* drum(b: DistrictBuilder, k: Kit, f: Faces, glass: Faces): Generator<string> {
  const D = DRUM;
  const at = (deg: number, r: number = D.r): P2 => { const a = (deg * Math.PI) / 180; return [D.x - O.x + Math.sin(a) * r, D.z - O.z - Math.cos(a) * r]; };
  const arc = (d0: number, d1: number, r: number): P2[] => Array.from({ length: Math.ceil((d1 - d0) / 6) + 1 }, (_, i) => at(Math.min(d1, d0 + i * 6), r));
  const round = arc(-180, 180, D.r);
  f.wall(round, ROOF, D.y0, { c: SILVER, m: 6.4, v0: 0, v1: 2.2 });
  f.wall(arc(D.to, 360 + D.from, D.r), D.y0, D.top, { c: SLATE, m: 6.4, v0: 0, v1: 4 });
  f.flat(round.slice(0, -1), D.top, true, 0x77797e, 6);
  footprintColliders(b, round.slice(0, -1), ROOF, D.top);
  f.wall(arc(D.from, D.to, D.r + 0.5), D.y1, D.top, { c: 0x3a3c42, m: 6.4, v1: 0.25 });
  f.wall(arc(D.from, D.to, D.r + 0.5), D.y0 - 0.3, D.y0, { c: 0x3a3c42, m: 6.4, v1: 0.1 });
  for (const y of [D.y0 - 0.3, D.top]) f.shelf(arc(D.from, D.to, D.r - 0.1), arc(D.from, D.to, D.r + 0.5), y, y > 30, 0x3a3c42);

  const [w, h, n] = [768, 256, 4];
  const wave = (g: Ctx, y0: number, tone: readonly string[], rows: number): void => {
    for (let r = 0; r < rows; r++) {
      g.fillStyle = tone[r % tone.length];
      g.beginPath();
      g.moveTo(0, y0 + h);
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + h * (0.24 + r * 0.09) + Math.sin(x * 0.0164 * (1 + (r % 3)) + r * 1.7) * h * (0.09 - r * 0.006) + Math.sin(x * 0.049 + r) * 4);
      g.lineTo(w, y0 + h);
      g.fill();
    }
  };
  const art = picture(b, w, h * n, (g) => {
    // four frames, one over the other
    const back = (i: number, a: string, c: string): number => { const y = i * h; const s = g.createLinearGradient(0, y, w, y + h); s.addColorStop(0, a); s.addColorStop(1, c); g.fillStyle = s; g.fillRect(0, y, w, h); return y; };
    let y = back(0, '#031833', '#0a4a6e');
    wave(g, y, ['#0b5f86', '#1487a8', '#25b2c4', '#6fe0dc', '#0d6f96', '#0a4f78', '#063758'], 8);
    for (let i = 0; i < 90; i++) disc(g, 'rgba(235,255,255,0.7)', (i * 137) % w, y + h * (0.1 + ((i * 61) % 70) / 100), 1 + (i % 3) * 0.7);
    type(g, 'ARTE MUSEUM', w * 0.66, y + h * 0.36, w * 0.58, h * 0.24, { font: '300 #px Arial', color: '#ffffff' });
    type(g, 'ETERNAL NATURE  •  LEVEL TWO', w * 0.66, y + h * 0.58, w * 0.5, h * 0.1, { font: '600 #px Arial', color: '#d8ffff' });
    y = back(1, '#2a0a0a', '#0a0608');
    for (let i = 0; i < 40; i++) disc(g, ['#d8402a', '#f0843a', '#ffd08a', '#8a1c14', '#5fae4a'][i % 5], w * 0.2 + Math.cos(i * 2.4) * (12 + i * 2.6), y + h * 0.56 + Math.sin(i * 2.4) * (6 + i * 1.5), 9 + (i % 4) * 4);
    g.strokeStyle = 'rgba(255,240,230,0.35)'; g.lineWidth = 7;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w * (0.5 + i * 0.1), y + h); g.bezierCurveTo(w * (0.42 + i * 0.12), y + h * 0.7, w * (0.64 + i * 0.08), y + h * 0.4, w * (0.54 + i * 0.1), y); g.stroke(); }
    type(g, 'OCEAN PRIME', w * 0.6, y + h * 0.36, w * 0.66, h * 0.26, { font: '300 #px Arial', color: '#ffffff' });
    type(g, 'LUNCH  •  WEEKEND BRUNCH  •  DINNER NIGHTLY', w * 0.6, y + h * 0.62, w * 0.62, h * 0.09, { font: '600 #px Arial', color: '#ffd9a0' });
    y = back(2, '#15110c', '#3a2712');
    fill(g, 'rgba(240,190,90,0.12)', 0, y + h * 0.62, w, h * 0.38);
    // a guitar lying across it
    g.save(); g.translate(w * 0.17, y + h * 0.56); g.rotate(-0.42);
    fill(g, '#caa05a', 20, -7, 250, 14); fill(g, '#7a5426', 262, -13, 40, 26);
    for (const [cx, r] of [[-34, 52], [28, 40]] as const) disc(g, '#b8752c', cx, 0, r);
    disc(g, '#1a0f06', 12, 0, 17); fill(g, '#2a1a0a', -52, -16, 9, 32);
    g.restore();
    type(g, 'JASON ALDEAN’S', w * 0.68, y + h * 0.32, w * 0.54, h * 0.22, { font: HEAVY, color: '#f2c94a' });
    type(g, 'KITCHEN + BAR  •  LIVE MUSIC', w * 0.68, y + h * 0.56, w * 0.5, h * 0.12, { font: HEAVY, color: '#ffffff' });
    y = back(3, '#ff9ad0', '#ffd0e6');
    fill(g, '#1f8fd8', 0, y, w * 0.55, h);
    // a cat asleep on the water, with a cigarette
    g.fillStyle = '#8a6a48'; g.beginPath(); g.ellipse(w * 0.27, y + h * 0.62, 120, 44, 0, 0, Math.PI * 2); g.fill();
    disc(g, '#9a7852', w * 0.41, y + h * 0.5, 44);
    for (const s of [-1, 1]) { g.fillStyle = '#6a4c30'; g.beginPath(); g.moveTo(w * 0.41 + s * 14, y + h * 0.36); g.lineTo(w * 0.41 + s * 40, y + h * 0.2); g.lineTo(w * 0.41 + s * 43, y + h * 0.45); g.fill(); }
    for (let i = 0; i < 6; i++) fill(g, '#5c4027', w * 0.17 + i * 34, y + h * 0.47, 9, 44);
    g.strokeStyle = '#2a1a10'; g.lineWidth = 4;
    for (const s of [-1, 1]) { g.beginPath(); g.arc(w * 0.41 + s * 17, y + h * 0.48, 8, 0.2, Math.PI - 0.2); g.stroke(); }
    fill(g, '#ffffff', w * 0.43, y + h * 0.58, 40, 7); fill(g, '#ff5a1a', w * 0.43 + 40, y + h * 0.58, 7, 7);
    type(g, 'VEGAS,', w * 0.78, y + h * 0.27, w * 0.36, h * 0.2, { font: HEAVY, color: '#23101c' });
    type(g, 'THIS IS A CAT', w * 0.78, y + h * 0.52, w * 0.4, h * 0.2, { font: HEAVY, color: '#23101c' });
    type(g, 'please smoke responsibly', w * 0.78, y + h * 0.76, w * 0.32, h * 0.08, { font: '600 #px Arial', color: '#7a3a5c' });
  });
  art.repeat.set(1, 1 / n);
  const face = new Faces();
  const half = (((D.to - D.from) * Math.PI) / 180) * (D.r + 0.5) * 0.5;
  face.wall(arc(D.from, D.to, D.r + 0.5), D.y0, D.y1, { m: half });
  const shown = lit(b, { map: art, emissiveMap: art, roughness: 0.5 }, 0.75, 1);
  face.mesh(b, shown, false);
  let on = -1;
  b.every((_dt, t) => {
    const i = Math.floor(t / 8) % n;
    if (i === on) return;
    on = i;
    art.offset.y = 1 - (i + 1) / n;
  });
  yield 'sixty-three screen';

  // Ocean Prime behind its terrace: windows in the drum's foot, the name, umbrellas, heaters, trees in pots
  glass.wall(arc(24, 96, D.r + 0.06), ROOF + 0.3, ROOF + 4.1, { m: 6, v1: 0.8 });
  raised(k, new Frame(...at(60, D.r + 0.1), Math.PI - Math.PI / 3), words('OCEAN PRIME', SANS_FONT, 6.4, 0.8), 0, ROOF + 5.2, 0.05, 0.12, 0xffffff, 0x8a8c92);
  for (const [i, deg] of [18, 34, 50, 66, 82, 98].entries()) {
    const [x, z] = at(deg, D.r + 3.4);
    k.plain.post(x, z, 0.05, ROOF, ROOF + 2.9, 0x2a2a30, 6);
    k.plain.post(x, z, 1.9, ROOF + 2.45, ROOF + 3.05, [0x1c2748, 0x223056][i % 2], 8, 0.05);
    k.plain.post(x, z, 0.5, ROOF + 0.7, ROOF + 0.75, 0xe8e2d4, 12);
    const [hx, hz] = at(deg + 8, D.r + 2.2);
    k.plain.post(hx, hz, 0.45, ROOF, ROOF + 0.7, 0x4a443c, 8, 0.55);
    for (const [r, y0, y1] of [[1.1, 1.3, 2.3], [0.8, 2, 3.1]] as const) k.plain.post(hx, hz, r, ROOF + y0, ROOF + y1, 0x5c7a44, 7, 0.2);
  }
  yield 'sixty-three terrace on the roof';
}

/** The hall of Arte Museum: waves of light that move over three walls and the floor, lanterns over them. */
function* hall(b: DistrictBuilder, k: Kit): Generator<string> {
  const H = HALL;
  const [x0, x1, z0, z1] = [H.x0 - O.x, H.x1 - O.x, H.z0 - O.z, H.z1 - O.z];
  const [y0, y1] = [DECK + 0.02, DECK + H.h - 0.05];
  const tide = picture(b, 1024, 256, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 256);
    for (const [q, c] of [[0, '#050318'], [0.35, '#1c0f58'], [0.6, '#0a3c7a'], [1, '#04121e']] as const) s.addColorStop(q, c);
    g.fillStyle = s;
    g.fillRect(0, 0, 1024, 256);
    // northern lights above, a sea below; every line runs round without a seam
    const T = (Math.PI * 2) / 1024;
    for (let r = 0; r < 16; r++) {
      const sky = r < 6;
      g.strokeStyle = sky ? ['rgba(90,255,200,0.34)', 'rgba(170,110,255,0.34)', 'rgba(80,190,255,0.3)'][r % 3] : ['rgba(60,220,255,0.55)', 'rgba(20,120,220,0.6)', 'rgba(190,255,250,0.5)'][r % 3];
      g.lineWidth = sky ? 20 - r * 1.6 : 3 + (r % 4) * 2.4;
      g.beginPath();
      for (let x = 0; x <= 1024; x += 8) {
        const y = sky ? 40 + r * 11 + Math.sin(x * T * 2 + r * 1.3) * 22 + Math.sin(x * T * 5 + r * 2.1) * 9 : 128 + (r - 6) * 13 + Math.sin(x * T * (3 + (r % 3)) + r * 1.9) * 13 + Math.sin(x * T * 9 + r) * 4;
        if (x) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.stroke();
    }
    for (let i = 0; i < 240; i++) disc(g, 'rgba(230,250,255,0.8)', (i * 379) % 1024, (i * 97) % 256, 0.6 + (i % 4) * 0.35);
  });
  const m = b.res.material(new THREE.MeshBasicMaterial({ map: tide, color: 0xd8d8e8 }));
  const room = new Faces();
  const wide = 15;
  // round the room from its door: north wall, west wall, south wall, each seen from inside
  const inner: P2[] = [[x1, z0], [x0, z0], [x0, z1], [x1, z1]];
  let run = 0;
  for (let i = 1; i < 4; i++) {
    const [p, q] = [inner[i - 1], inner[i]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    room.quad([q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], 0xffffff, -(run + l) / wide, -run / wide, 0, 1);
    run += l;
  }
  // what the floor gives back of it
  for (let i = 0; i < 6; i++) { const [a, c] = [x0 + ((x1 - x0) * i) / 6, x0 + ((x1 - x0) * (i + 1)) / 6]; room.quad([a, y0, z1], [c, y0, z1], [c, y0, z0], [a, y0, z0], 0x6a6a7a, a / wide, c / wide, 0.05, 0.5); }
  m.vertexColors = true;
  room.mesh(b, m, false);
  b.every((dt) => { tide.offset.x = (tide.offset.x + dt * 0.012) % 1; });
  yield 'arte walls';

  const f = new Faces();
  f.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], 0x0b0a14);
  // the wall with the way in, and the way itself through the front
  const door = BAYS[HALL_DOOR.bay].at(0.5, DECK);
  const [d0, d1] = [door[2] - HALL_DOOR.half, door[2] + HALL_DOOR.half];
  const E = new Frame(x1, (z0 + z1) / 2, -Math.PI / 2);
  // (u runs south from its middle)
  const mid = (z0 + z1) / 2;
  const cuts = [d0 - mid, d1 - mid];
  const wall = (z1 - z0) / 2;
  for (const [a, c] of [[-wall, cuts[0]], [cuts[1], wall]] as const) box(f, E, a, c, y0, y1, -0.05, 0.05, 0x17152a, false);
  box(f, E, cuts[0], cuts[1], DECK + HALL_DOOR.h, y1, -0.05, 0.05, 0x17152a);
  const out = door[0] + 0.5;
  f.quad([x1, y0, d1], [out, y0, d1], [out, y0, d0], [x1, y0, d0], 0x2a2838);
  f.quad([x1, DECK + HALL_DOOR.h, d0], [out, DECK + HALL_DOOR.h, d0], [out, DECK + HALL_DOOR.h, d1], [x1, DECK + HALL_DOOR.h, d1], 0x14121c);
  f.quad([x1, y0, d0], [out, y0, d0], [out, DECK + HALL_DOOR.h, d0], [x1, DECK + HALL_DOOR.h, d0], 0x1d1b2c);
  f.quad([out, y0, d1], [x1, y0, d1], [x1, DECK + HALL_DOOR.h, d1], [out, DECK + HALL_DOOR.h, d1], 0x1d1b2c);
  // the ticket desk by the door, benches to lie on, lanterns at many heights
  const T = new Frame(x1 - 0.1, d1 + 2.9, -Math.PI / 2);
  box(f, T, -1.5, 1.5, y0, DECK + 1.05, 1, 1.6, 0x2b2946);
  box(k.lamp, T, -1.5, 1.5, DECK + 0.1, DECK + 0.15, 1.6, 1.63, 0x7ce8ff, false);
  box(f, T, -1.6, 1.6, DECK + 1.05, DECK + 1.11, 0.9, 1.7, 0xd8d6e8);
  solid(b, T, -1.6, 1.6, 0.9, 1.7, DECK, DECK + 1.12);
  raised(k, T, words('ARTE', SANS_FONT, 1.7, 0.6), 0, DECK + 2.5, 0.08, 0.05, 0xffffff, 0x8a8aa8, k.glow);
  const [tx, tz] = T.g(0, 2.4);
  shopUp(b, tx, tz, 'Arte Museum', 'tickets, lanterns, tea that blooms', 'arte-museum');
  for (const [x, z] of [[-10, -4], [-17, 3], [-2.5, 3.4]] as const) {
    const [bx, bz] = [(x0 + x1) / 2 + x + 9, (z0 + z1) / 2 + z];
    f.box(bx, DECK + 0.22, bz, 2.4, 0.4, 0.9, 0, 0x1c1a30);
    b.collider(bx - 1.2, bx + 1.2, bz - 0.45, bz + 0.45, DECK, DECK + 0.42, true);
    b.seat({ kind: 'bench', x: bx, y: DECK, z: bz, h: 0.42, yaw: Math.PI / 2 + (x < -9 ? 0 : Math.PI), furniture: true });
  }
  for (let i = 0; i < 46; i++) {
    const [x, z] = [x0 + 1.4 + ((i * 7.13) % (x1 - x0 - 3)), z0 + 1.2 + ((i * 4.71) % (z1 - z0 - 2.4))];
    const y = DECK + 2.7 + ((i * 5) % 9) * 0.24;
    k.glow.post(x, z, 0.13, y, y + 0.34, [0xffb45a, 0xff8a6a, 0xffd88a, 0xb48aff][i % 4], 8, 0.16);
    k.plain.post(x, z, 0.006, y + 0.34, y1, 0x3a3848, 3);
  }
  f.mesh(b, washed(b, { roughness: 0.6, vertexColors: true, emissive: 0x6a7ad8 }, 0.5), false);
  b.light(0x5ab4ff, 12, 20, (x0 + x1) / 2, DECK + 3, (z0 + z1) / 2, 0.9);
  standers(b, 'arte', [{ x: x0 + 7, y: DECK, z: z0 + 4, yaw: Math.PI, pose: 'talk' }, { x: x0 + 8, y: DECK, z: z0 + 4.4, yaw: 2.6, pose: 'talk' }, { x: x0 + 15, y: DECK, z: z1 - 4, yaw: 0.3, pose: 'talk' }, { x: T.g(0, 0.55)[0], y: DECK, z: T.g(0, 0.55)[1], yaw: T.yaw, pose: 'talk' }]);
  yield 'arte hall';
}
/** A counter on the terrace's level. */
function shopUp(b: DistrictBuilder, x: number, z: number, label: string, hint: string, catalog: string, kind: 'store' | 'bar' = 'store'): void {
  b.shopSpots.push({ kind, position: b.toWorld(x, DECK, z), radius: 2.4, label, hint, catalog });
}

/** The round lobby: glass all round, a silver band over it, two counters against its back wall, the lifts between them. */
function* lobby(b: DistrictBuilder, k: Kit, f: Faces, glass: Faces): Generator<string> {
  const L = LOBBY;
  const [cx, cz, back] = [L.x - O.x, L.z - O.z, L.back - O.x];
  const at = (a: number, r: number = L.r): P2 => [cx + Math.sin(a) * r, cz - Math.cos(a) * r];
  const [dx, dz] = [L.door[0] - L.x, L.door[1] - L.z];
  const da = Math.atan2(dx, -dz);
  const gap = L.half / L.r;
  const edge = Math.acos(Math.max(-1, Math.min(1, (L.back - L.x) / L.r))) - Math.PI / 2; // (how far past north and south the glass goes before the back wall)
  const arc = (a0: number, a1: number, r: number = L.r): P2[] => Array.from({ length: Math.ceil((a1 - a0) / 0.14) + 1 }, (_, i) => at(Math.min(a1, a0 + i * 0.14), r));
  const [a0, a1] = [-edge, Math.PI + edge];
  const all = arc(a0, a1);
  glass.wall(all, 0.2, LOW - 0.4, { m: 6, v1: 1 });
  f.wall(arc(a0, a1, L.r + 0.06), LOW - 0.4, DECK, { c: SILVER, m: 6.4, v1: 0.5 });
  footprintColliders(b, all, 0, DECK);
  for (const [p, q] of [[a0, da - gap], [da + gap, a1]] as const) {
    if (q - p < 0.03) continue;
    const line = arc(p, q);
    glass.wall(line, DECK, DECK + L.h, { m: 6, v1: 1 });
    // (from inside)
    glass.wall([...arc(p, q, L.r - 0.08)].reverse(), DECK, DECK + L.h, { m: 6, v1: 1 });
    for (let i = 1; i < line.length; i++) { const [s, t] = [line[i - 1], line[i]]; const l = Math.hypot(t[0] - s[0], t[1] - s[1]); if (l > 0.05) solid(b, new Frame((s[0] + t[0]) / 2, (s[1] + t[1]) / 2, Math.atan2(t[1] - s[1], -(t[0] - s[0]))), -l / 2, l / 2, -0.2, 0.05, DECK, DECK + L.h); }
  }
  f.wall(arc(a0, a1, L.r + 0.25), DECK + L.h, L.top, { c: SILVER, m: 6.4, v1: 0.7 });
  f.shelf(arc(a0, a1, L.r - 0.1), arc(a0, a1, L.r + 0.25), DECK + L.h, false, STEEL);
  f.flat(arc(a0, a1, L.r + 0.25), L.top, true, SLATE, 6);
  f.flat(arc(a0, a1, L.r - 0.05), DECK + L.h - 0.02, false, 0xe8e2d6, 6);
  f.flat(arc(a0, a1, L.r - 0.02), DECK + 0.015, true, 0xcfc6b6, 3);
  footprintColliders(b, all, DECK + L.h, L.top);
  const S = new Frame(...at(da, L.r + 0.25), Math.atan2(dx, dz));
  raised(k, S, words('63', SANS_FONT, 1.7, 1.2), 0, DECK + L.h + 1, 0.06, 0.12, 0xffffff, 0x8a8c92);
  yield 'sixty-three lobby';

  const B = new Frame(back, cz, Math.PI / 2);
  const w = Math.sqrt(L.r * L.r - (L.back - L.x) ** 2) - 0.1;
  hangCell(k.art, k.art.cell(1000, 300, (g, cw, ch, dark) => {
    fill(g, dark ? '#c9a274' : '#b8946a', 0, 0, cw, ch);
    // on the left the bar's boards and bottles, in the middle the lifts, on the right a wall of water
    fill(g, dark ? '#5c3a20' : '#6a4426', 0, 0, cw * 0.4, ch);
    for (let i = 0; i < 14; i++) fill(g, 'rgba(0,0,0,0.25)', (i * cw * 0.4) / 14, 0, 2, ch);
    for (let r = 0; r < 3; r++) { fill(g, dark ? '#ffcf8a' : '#d8a860', cw * 0.03, ch * (0.47 + r * 0.13), cw * 0.34, 4); for (let i = 0; i < 30; i++) fill(g, ['#8a4a1c', '#c8832a', '#5a2a12', '#d8b060', '#3a6a4a'][(i * 3 + r) % 5], cw * (0.035 + i * 0.0111), ch * (0.38 + r * 0.13), 7, ch * 0.09); }
    type(g, 'JASON ALDEAN’S', cw * 0.2, ch * 0.25, cw * 0.34, ch * 0.1, { font: HEAVY, color: '#f2c94a' });
    type(g, 'KITCHEN + BAR', cw * 0.2, ch * 0.345, cw * 0.22, ch * 0.055, { font: HEAVY, color: '#ffffff' });
    for (const x of [0.43, 0.52]) { fill(g, '#2a2c30', cw * x, ch * 0.36, cw * 0.075, ch * 0.64); fill(g, '#9a9ea6', cw * x + 5, ch * 0.39, cw * 0.034, ch * 0.61); fill(g, '#9a9ea6', cw * x + 7 + cw * 0.034, ch * 0.39, cw * 0.034, ch * 0.61); disc(g, '#ffb040', cw * x + cw * 0.0375, ch * 0.31, 5); }
    type(g, '▲ LEVEL 4', cw * 0.51, ch * 0.2, cw * 0.12, ch * 0.07, { font: '600 #px Arial', color: '#2a1a10' });
    const sea = g.createLinearGradient(0, 0, 0, ch); sea.addColorStop(0, '#0c5a86'); sea.addColorStop(1, '#052a48');
    g.fillStyle = sea; g.fillRect(cw * 0.63, 0, cw * 0.37, ch);
    for (let i = 0; i < 26; i++) { const [x, y] = [cw * (0.65 + ((i * 37) % 33) / 100), ch * (0.42 + ((i * 53) % 50) / 100)]; g.fillStyle = ['#ffb43a', '#ff6a4a', '#d8e8f4', '#ffe07a'][i % 4]; g.beginPath(); g.ellipse(x, y, 10, 5, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x - 17, y - 6); g.lineTo(x - 17, y + 6); g.fill(); }
    type(g, 'OCEAN PRIME', cw * 0.815, ch * 0.2, cw * 0.32, ch * 0.15, { font: '300 #px Arial', color: '#ffffff' });
  }), B, 0, DECK + 0.02, w * 2, L.h - 0.05, 0.06);
  solid(b, B, -w, w, -0.3, 0.05, DECK, DECK + L.h);
  // the bar with stools, the host's desk
  box(f, B, -6.6, -1.6, DECK, DECK + 1.06, 1.3, 1.95, 0x4a2c18);
  box(f, B, -6.8, -1.4, DECK + 1.06, DECK + 1.13, 1.2, 2.15, 0xc89a62);
  solid(b, B, -6.8, -1.4, 1.2, 2.15, DECK, DECK + 1.14);
  for (let i = 0; i < 4; i++) { const [x, z] = B.g(-6 + i * 1.3, 2.7); k.plain.post(x, z, 0.19, DECK + 0.02, DECK + 0.05, 0x6a6a70, 10); k.plain.post(x, z, 0.03, DECK + 0.05, DECK + 0.72, 0x6a6a70, 6); k.plain.post(x, z, 0.19, DECK + 0.72, DECK + 0.8, 0x7a3a1c, 12); addStool({ x: x + O.x, y: DECK, z: z + O.z, h: 0.78, yaw: B.yaw + Math.PI }); }
  const [jx, jz] = B.g(-4, 3);
  shopUp(b, jx, jz, 'Jason Aldean’s Kitchen + Bar', 'fried chicken, whiskey, a band after nine', 'aldeans-bar', 'bar');
  box(f, B, 3.6, 5.8, DECK, DECK + 1.1, 1.3, 1.9, 0xe6ded0);
  box(f, B, 3.5, 5.9, DECK + 1.1, DECK + 1.16, 1.2, 2, 0x1c3a52);
  solid(b, B, 3.5, 5.9, 1.2, 2, DECK, DECK + 1.17);
  const [ox, oz] = B.g(4.7, 2.7);
  shopUp(b, ox, oz, 'Ocean Prime', 'sea bass, shrimp, a drink that smokes', 'ocean-prime');
  for (let i = 0; i < 7; i++) { const [x, z] = at(i * 0.9, i ? 4.6 : 0); k.glow.post(x, z, 0.22, DECK + L.h - 0.9 - (i % 3) * 0.3, DECK + L.h - 0.6 - (i % 3) * 0.3, 0xffe2b0, 10, 0.12); k.plain.post(x, z, 0.012, DECK + L.h - 0.6 - (i % 3) * 0.3, DECK + L.h, 0x4a4a50, 4); }
  b.light(0xffd8a0, 12, 18, cx, DECK + 3, cz, 0.6);
  standers(b, 'sixty-three', [{ x: B.g(-4, 0.7)[0], y: DECK, z: B.g(-4, 0.7)[1], yaw: B.yaw, pose: 'talk' }, { x: B.g(4.7, 0.7)[0], y: DECK, z: B.g(4.7, 0.7)[1], yaw: B.yaw, pose: 'talk' }, { x: cx + 5, y: DECK, z: cz + 3, yaw: 2.2, pose: 'talk' }, { x: cx + 5.8, y: DECK, z: cz + 2.3, yaw: -0.9, pose: 'talk' }]);
  yield 'sixty-three counters';
}

function* building(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  const [f, glass, clear] = [new Faces(), new Faces(), new Faces()];
  yield* walls(b, k, f, glass, clear);
  yield* terrace(b, k, f, clear, blocked);
  yield* drum(b, k, f, glass);
  yield* lobby(b, k, f, glass);
  yield* hall(b, k);
  // the names on the front, and the shop on the ground floor
  const [museum, ald, ross] = [BAYS[HALL_DOOR.bay], BAYS[5], BAYS[3]];
  raised(k, museum.frame(), words('ARTE MUSEUM', SANS_FONT, 5.4, 0.52), 0, LEAN0 - 0.2, 0.2, 0.08, 0xffffff, 0x8a8c92);
  const up = (bay: Bay): Frame => { const [x, , z] = bay.at(0.5, RIM); return new Frame(x, z, bay.frame().yaw); };
  raised(k, up(ald), words('JASON ALDEAN’S', SANS_FONT, 4.6, 0.66), 0, 15.6, 0.24, 0.1, 0xff8a2a, 0x7a3a10);
  raised(k, up(ald), words('KITCHEN + BAR', SANS_FONT, 3.4, 0.42), 0, 14.7, 0.24, 0.1, 0xff8a2a, 0x7a3a10);
  const R = ross.frame();
  raised(k, R, words('ROSS', SANS_FONT, 2.1, 0.66), 0, 4.82, 0.12, 0.08, 0x2a7ae0, 0x123a70);
  shop(b, O, R.g(0, 1.4)[0] + O.x, R.g(0, 1.4)[1] + O.z, 'Ross Dress for Less', 'four racks deep, dig for it', 'showcase-ross');
  f.mesh(b, panels(b));
  glass.mesh(b, glazing(b), false);
  clear.mesh(b, b.res.material(new THREE.MeshStandardMaterial({ color: 0xbcd4da, transparent: true, opacity: 0.26, roughness: 0.1, depthWrite: false })), false);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => clear.blocks(x, z, r) || clear.paved(x, z, 0.3);
  return raiseDistrict(tidy, { id: ID, zone: '63', origin: O, site: SITE, seenFrom: 900, paving: null, estimate: { vertices: 40000, geometryMB: 3, canvasMB: 14 }, pieces: [(b: DistrictBuilder) => building(b, blocked)] });
}
