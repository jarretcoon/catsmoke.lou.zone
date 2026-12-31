// Boulder Station on Boulder Highway, from photographs and the aerial: a railway station of brick and pink stucco under brown metal roofs, every edge of it lined with bulbs. Over
// the drive a long hipped roof with one wide gable, the name in white on an arch of green ironwork, the clock tower behind it and a turret at each front corner; on the west side a
// brick drum between two towers with green roofs that says CASINO; behind them the hotel, fifteen floors, tan, with green glass in tall pairs and the name on its red parapet; a car
// park with a brick gate, a cinema, a pool, and by the highway the sign with a locomotive's front above and below it. Outlines, heights and what stands where:
// boulderStationPlan.ts; the doors and the rooms: realMap/boulderStationFacts.ts. The photographs are in the notes, never here.
import type * as THREE from 'three';
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { DOOR, DOOR2 } from '../../realMap/boulderStationFacts.ts';
import { ROMAN_FONT, SLAB_FONT, words } from '../../districts/boneyardKit.ts';
import type { Cut } from '../../districts/boneyardKit.ts';
import { clad, flagpole, pierced, raised, slope, surround } from '../../districts/civicKit.ts';
import { Frame, arc, box, bulbs, fence, grown, hangCell, plate, sheetOf, solid, wall } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { paint } from '../../districts/heroLinqKit.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import { picture } from '../../districts/heroParisKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, type } from '../../districts/placeKit.ts';
import type { Ctx, Paint } from '../../districts/placeKit.ts';
import { FAN, HEDGE, LEAF, POTTED, POT_RIM, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { sitters } from '../../districts/sitters.ts';
import { standers } from '../../districts/standers.ts';
import { BOULDER as W } from './boulderStationPlan.ts';
import { chance, counter } from './timberKit.ts';
import { LOT_Y, UNDER_WATER, Works, archPane, cornice, deck, loungers, near, once, overLot, plantRoom, pool, quoin, sides, smooth, yawOf } from './valleyKit.ts';
import type { Blocked, Uplight } from './valleyKit.ts';
import { loco } from '../../world/boulderStationArt.ts';
import '../../world/boulderStationCatalogs';

const O = W.origin;
const X = (x: number): number => x - O.x;
const Z = (z: number): number => z - O.z;
const plan = (r: readonly P2[]): P2[] => near(r, O);
/** The front (u from the middle of the roof over the drive, v out of the wall), the wall of glass with the doors, the west entrance, the hotel's northwest side. */
const D = new Frame(X(W.front.x), Z(W.front.z), yawOf(W.front.out));
const S = new Frame(X(DOOR.x), Z(DOOR.z), 0);
const E = new Frame(X(W.west.x), Z(W.west.z), yawOf(W.west.out));
const T = new Frame(X(W.hotel.x), Z(W.hotel.z), yawOf(W.hotel.out));
const ring = (F: Frame, u0: number, u1: number, v0: number, v1: number): P2[] => [F.g(u0, v0), F.g(u1, v0), F.g(u1, v1), F.g(u0, v1)];
const [BRICK, STUCCO, PINK, RED, CREAM, TAN] = [0x8a5444, 0xc48a62, 0xc88a76, 0x8c342c, 0xe2ccaa, 0xcdbba2];
const [METAL, GREEN, IRON, TEAL, LEAFY] = [0xa27c70, 0x2f7a5c, 0x23453c, 0x2c8c80, 0x2a5a4c];
const SLAB = "'Rockwell Extra Bold', Rockwell, Georgia, serif";

/** The place's own two stuffs beside the common ones: brick, and roofs of metal with standing seams. */
class Yard extends Works {
  brick = new Faces();
  seam = new Faces();
  private readonly map: THREE.Texture;
  constructor(b: DistrictBuilder) {
    super(b);
    this.map = picture(b, 64, 64, (g) => {
      fill(g, '#e4e0dc', 0, 0, 64, 64);
      for (const x of [0, 32]) { fill(g, '#8e8884', x, 0, 3, 64); fill(g, '#ffffff', x + 3, 0, 2, 64); fill(g, 'rgba(70,60,56,0.35)', x + 5, 0, 3, 64); }
      for (let i = 0; i < 26; i++) fill(g, i % 2 ? 'rgba(90,76,70,0.08)' : 'rgba(255,255,255,0.12)', (i * 23) % 64, (i * 41) % 64, 9, 14);
    }, true);
    this.map.repeat.set(1 / 0.96, 1 / 2.4);
  }
  *done(up: Uplight, night = 0.22): Generator<string> {
    yield* this.lay({ up, night });
    clad(this.b, this.brick, 'bricks', 0xffc890, night);
    if (this.seam.corners) this.seam.mesh(this.b, paint(this.b, { map: this.map, roughness: 0.55, metalness: 0.25, emissive: 0xffc890 }, 0, 0.1, 1));
    this.brick.clear();
    this.seam.clear();
    yield 'brick and metal';
  }
}

/** The pots beside the doors: what grows in them is planted with the rest. */
const POTS: readonly P2[] = [-1, 1].flatMap((s) => [S.g(s * 4.1, 1.2), S.g(s * 10.2, 1.2), E.g(s * 7.9, 2.6)]);

// ---- small things

/** The four sides of a square (or oblong) thing, each with v = 0 on its face. */
const four = (F: Frame, a: number, c = a): Frame[] => [F.at(0, c), F.turn(a, 0, 1), F.turn(0, -c, 2), F.turn(-a, 0, 3)];
/** Bulbs on a line from one point to another. */
function strand(k: Kit, F: Frame, p: P3, q: P3, step = 0.5, r = 0.055, c = 0xffdf9a): void {
  const n = Math.max(1, Math.round(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / step));
  for (let i = 0; i <= n; i++) { const t = i / n; k.lamp.box(...F.p(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t), r * 2, r * 2, r * 2, F.yaw, c); }
}
/** A roof of metal from its low edge up to its high one, with an underside and an edge. */
function pane(w: Yard, F: Frame, u0: number, u1: number, low: P2, high: P2, o: { c?: number; under?: number; trim?: number; thick?: number; hips?: P2 } = {}): void {
  const { c = METAL, under = 0x6a5046, trim = RED, thick = 0.16, hips = [0, 0] } = o;
  const [[v1, y1], [v0, y0]] = [low, high];
  const [a, e] = [u0 + hips[0], u1 - hips[1]];
  slope(w.seam, F, [[u0, y1 + thick, v1], [u1, y1 + thick, v1]], [[a, y0 + thick, v0], [e, y0 + thick, v0]], c);
  sheetOf(w.plain, F, [a, y0, v0], [e, y0, v0], [u1, y1, v1], [u0, y1, v1], under);
  sheetOf(w.plain, F, [u0, y1, v1], [u1, y1, v1], [u1, y1 + thick, v1], [u0, y1 + thick, v1], trim);
  if (!hips[0]) sheetOf(w.plain, F, [u0, y0, v0], [u0, y1, v1], [u0, y1 + thick, v1], [u0, y0 + thick, v0], trim);
  if (!hips[1]) sheetOf(w.plain, F, [u1, y1, v1], [u1, y0, v0], [u1, y0 + thick, v0], [u1, y1 + thick, v1], trim);
}
/** A roof of four slopes over a square, from half `a` at y0 to half `c` at y1; bulbs on its edges. */
function pyramid(w: Yard, F: Frame, a: number, c: number, y0: number, y1: number, col: number, lit = true, under = 0x6a5046): void {
  for (const G of four(F, 0)) {
    slope(w.seam, G, [[-a, y0, a], [a, y0, a]], [[-c, y1, c], [c, y1, c]], col);
    sheetOf(w.plain, G, [-c, y1 - 0.04, c - 0.04], [c, y1 - 0.04, c - 0.04], [a, y0 - 0.04, a], [-a, y0 - 0.04, a], under);
    if (lit) { strand(w.k, G, [-a, y0 + 0.02, a + 0.03], [a, y0 + 0.02, a + 0.03]); strand(w.k, G, [a, y0 + 0.1, a], [c, y1 + 0.06, c]); }
  }
}
/** A window of a turret: old glass with a light on behind it. */
const amber = (k: Kit) => once(k, 'amber', 44, 84, (g, w, h, dark) => {
  fill(g, '#5a2a22', 0, 0, w, h);
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, dark ? '#ffd27a' : '#b8a070'); s.addColorStop(1, dark ? '#e09a3c' : '#6e6248'); g.fillStyle = s; g.fillRect(5, 5, w - 10, h - 10);
  fill(g, '#5a2a22', w / 2 - 1.5, 5, 3, h - 10); fill(g, '#5a2a22', 5, h * 0.42, w - 10, 3);
});
/** A tall arched window of dark glass. */
const tallArch = (k: Kit, id: string, h: number, cols = 2, rows = 4) => once(k, `tallarch${id}`, 60, h, archPane({ frame: '#3a4a44', cols, rows, fan: 4, day: ['#6c8486', '#25312f'], lit: ['#f2c274', '#a8662c'] }));
/** A board on two chains, or on a wall: what hangs along the walks. */
const board = (k: Kit, id: string, lines: readonly string[], w = 200, h = 96, ground = '#4a1a18') => once(k, id, w, h, (g, x, y, dark) => {
  fill(g, dark ? '#e8b860' : '#c89a4c', 0, 0, x, y); fill(g, ground, 5, 5, x - 10, y - 10);
  g.strokeStyle = dark ? '#ffd98a' : '#c89a4c'; g.lineWidth = 2; g.strokeRect(10, 10, x - 20, y - 20);
  lines.forEach((t, i) => type(g, t, x / 2, (y * (i + 0.66)) / (lines.length + 0.32), x * 0.78, (y / (lines.length + 0.5)) * (i ? 0.56 : 0.74), { color: dark ? '#ffeec4' : '#f0e2c0', font: SLAB }));
});
/** Letters bent along an arc of radius `r` whose middle lies under them. */
const bent = (cut: Cut, r: number): Cut => {
  const p = ([x, y]: P2): P2 => [(r + y) * Math.sin(x / r), (r + y) * Math.cos(x / r) - r];
  return { parts: cut.parts.map((q) => ({ rings: q.rings.map((o) => o.map(p)), pts: q.pts.map(p), tris: q.tris })) };
};
/** The name as the station writes it: the first letter of each word taller than the rest. The middle of it is at 0, its foot at 0. */
function name(wide: number, h: number, spread = 0): Cut {
  const small = h * 0.76;
  const bits: [string, number, number, number][] = [['B', -0.5, 0.082, h], ['OULDER', -0.412, 0.372, small], ['S', 0.045, 0.079, h], ['TATION', 0.13, 0.37, small]];
  return { parts: bits.flatMap(([t, at, share, y]) => words(t, SLAB_FONT, wide * share, y, spread).parts.map((q) => {
    const m = (at + share / 2) * wide;
    const p = ([x, z]: P2): P2 => [x + m, z];
    return { rings: q.rings.map((o) => o.map(p)), pts: q.pts.map(p), tris: q.tris };
  })) };
}
/** A lamp post of the station: green iron, two arms with lanterns. */
function lampPost(w: Yard, x: number, z: number, yaw: number, blocked: Blocked, h = 3.5): void {
  if (blocked(x + O.x, z + O.z, 0.5)) return;
  const { b, k } = w;
  const F = new Frame(x, z, yaw);
  k.metal.post(x, z, 0.26, 0, 0.7, LEAFY, 8, 0.13); k.metal.post(x, z, 0.07, 0.7, h, LEAFY, 8, 0.055);
  k.metal.bar(F.p(-0.62, h, 0), F.p(0.62, h, 0), 0.06, LEAFY);
  for (const s of [-1, 1]) lantern(k, F, s * 0.62, h + 0.06, 0);
  k.metal.post(x, z, 0.09, h, h + 0.3, LEAFY, 6, 0.01);
  b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, h);
}
/** A lantern that stands: glass between a foot and a hat. */
function lantern(k: Kit, F: Frame, u: number, y: number, v: number): void {
  const [x, , z] = F.p(u, y, v);
  k.metal.post(x, z, 0.05, y, y + 0.1, LEAFY, 6, 0.12); k.lamp.post(x, z, 0.12, y + 0.1, y + 0.46, 0xffe2a8, 6, 0.18); k.metal.post(x, z, 0.23, y + 0.46, y + 0.66, LEAFY, 6, 0.04);
}
/** A bench of green slats that seats two. */
function bench(w: Yard, F: Frame, u: number, v: number): void {
  const G = F.at(u, v);
  for (const y of [0.44, 0.7, 0.86]) box(w.plain, G, -1, 1, y, y + (y < 0.5 ? 0.06 : 0.11), y < 0.5 ? -0.24 : -0.3, y < 0.5 ? 0.24 : -0.25, 0x5a2a22);
  for (const s of [-0.9, 0.9]) { box(w.plain, G, s - 0.05, s + 0.05, 0, 0.96, -0.3, -0.22, IRON, false); box(w.plain, G, s - 0.05, s + 0.05, 0, 0.44, 0.14, 0.22, IRON, false); }
  for (const s of [-0.5, 0.5]) { const [x, z] = G.g(s, 0); w.b.seat({ kind: 'bench', x, y: 0, z, h: 0.5, yaw: G.yaw, furniture: true }); }
}
/** A disc that looks out of a wall. */
const disc = (f: Faces, F: Frame, u: number, y: number, r: number, v: number, c: number, d = 0.12, edge = c): void => plate(f, F, arc(u, y, r, r, 0, Math.PI * 2, 18).slice(0, -1), v, c, d, edge, false);

// ---- the turrets

interface Turret { a: number; body: P2; flare: readonly [a0: number, y1: number, a1: number]; hood: { half: number; y: number; h: number; rise: number }; bell: readonly [half: number, y1: number]; spire: readonly [half: number, y1: number]; clock?: boolean }
/** The turrets of the front: a body, a flared roof with a hooded window (or a clock) on every side, a bell stage, a spire; bulbs on every edge. */
function turret(w: Yard, F: Frame, o: Turret): void {
  const { k, plain } = w;
  const [, y1] = o.body;
  const [a0, f1, a1] = o.flare;
  for (const G of four(F, 0)) {
    // the cornice under the flare: cream, with teeth
    box(plain, G, -o.a - 0.14, o.a + 0.14, y1 - 0.55, y1 - 0.3, o.a - 0.1, o.a + 0.14, RED);
    box(plain, G, -o.a - 0.3, o.a + 0.3, y1 - 0.18, y1, o.a - 0.1, o.a + 0.32, CREAM);
    const n = Math.round(o.a * 4.4);
    for (let i = 0; i <= n; i++) { const u = -o.a + (i * o.a * 2) / n; box(plain, G, u - 0.07, u + 0.07, y1 - 0.34, y1 - 0.16, o.a, o.a + 0.26, CREAM); }
  }
  pyramid(w, F, a0, a1, y1, f1, METAL);
  const H = o.hood;
  // where the flare is at a height
  const lean = (y: number): number => a0 + ((a1 - a0) * (y - y1)) / (f1 - y1);
  for (const G of four(F, 0)) {
    const v = lean(H.y) + 0.12;
    const top = H.y + H.h;
    box(plain, G, -H.half, H.half, H.y, top, lean(top + H.rise) - 0.1, v, PINK, false);
    plate(plain, G, [[-H.half, top], [H.half, top], [0, top + H.rise]], v, PINK);
    const e = H.half + 0.22;
    const drop = top - 0.22 * (H.rise / H.half);
    for (const s of [-1, 1]) {
      const [p, q]: [P3, P3] = [[s * e, drop, v + 0.2], [0, top + H.rise, v + 0.2]];
      const back = lean(top + H.rise) - 0.2;
      const low: [P3, P3] = s > 0 ? [[p[0], p[1], p[2]], [p[0], p[1], back]] : [[p[0], p[1], back], [p[0], p[1], p[2]]];
      const high: [P3, P3] = s > 0 ? [[0, q[1], q[2]], [0, q[1], back]] : [[0, q[1], back], [0, q[1], q[2]]];
      slope(w.seam, G, low, high, METAL);
      const rim: [P3, P3] = s > 0 ? [q, p] : [p, q];
      sheetOf(plain, G, [rim[0][0], rim[0][1] - 0.18, rim[0][2]], [rim[1][0], rim[1][1] - 0.18, rim[1][2]], rim[1], rim[0], CREAM);
      strand(k, G, [p[0], p[1], p[2] + 0.04], [q[0], q[1], q[2] + 0.04], 0.36, 0.05);
    }
    if (o.clock) {
      const y = H.y + H.h * 0.52;
      disc(plain, G, 0, y, H.half * 0.86, v, RED, 0.1);
      const r = H.half * 0.76;
      hangCell(k.art, once(k, 'clock', 130, 130, clockFace), G, 0, y - r, r * 2, r * 2, v + 0.04);
    } else hangCell(k.art, amber(k), G, 0, H.y + 0.16, H.half * 1.24, H.h - 0.1, v + 0.03);
  }
  // the bell stage
  const [bell, b1] = o.bell;
  for (const G of four(F, bell)) {
    wall(plain, G, -bell, 0, bell, 0, f1 - 0.2, b1, PINK);
    for (const s of [-1, 1]) box(plain, G, s * bell - 0.1, s * bell + 0.1, f1, b1, -0.1, 0.06, RED, false);
    if (o.clock) for (const s of [-1, 1]) { box(plain, G, s * bell * 0.46 - bell * 0.3, s * bell * 0.46 + bell * 0.3, f1 + 0.4, b1 - 0.42, 0, 0.03, 0x1c1614, false); for (let i = 0; i < 4; i++) box(plain, G, s * bell * 0.46 - bell * 0.3, s * bell * 0.46 + bell * 0.3, f1 + 0.56 + i * 0.3, f1 + 0.62 + i * 0.3, 0.02, 0.08, 0x4a3a34); }
    else { const y = (f1 + b1) / 2 - 0.05; disc(plain, G, 0, y, bell * 0.62, 0, CREAM, 0.05); disc(plain, G, 0, y, bell * 0.5, 0.06, 0x1d5a52, 0.06); for (let i = -2; i < 3; i++) { const h = Math.sqrt(0.24 - (i * 0.09) ** 2 * 1.6) * bell; box(plain, G, -h, h, y + i * 0.17 * bell - 0.02, y + i * 0.17 * bell + 0.02, 0.06, 0.1, 0x2c8274); } }
    box(plain, G, -bell - 0.2, bell + 0.2, b1 - 0.26, b1 - 0.1, -0.1, 0.22, RED); box(plain, G, -bell - 0.34, bell + 0.34, b1 - 0.1, b1 + 0.04, -0.1, 0.36, CREAM);
    box(plain, G, -bell - 0.1, bell + 0.1, f1 - 0.06, f1 + 0.12, -0.1, 0.12, CREAM);
  }
  const [s0, tip] = o.spire;
  pyramid(w, F, s0, 0.06, b1 + 0.04, tip, METAL);
  k.metal.post(F.x, F.z, 0.05, tip - 0.1, tip + 1.1, 0x8a6a4a, 6, 0.015);
}
/** A white dial with Roman hours. It stopped at ten past ten, as all of them do. */
const clockFace: Paint = (g, w, h, dark) => {
  g.fillStyle = dark ? '#fff0c4' : '#f0ece0'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 1, 0, 7); g.fill();
  g.strokeStyle = '#2a201a'; g.lineWidth = 3; for (const r of [0.48, 0.31]) { g.beginPath(); g.arc(w / 2, h / 2, w * r, 0, 7); g.stroke(); }
  for (const [i, t] of ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].entries()) { g.save(); g.translate(w / 2, h / 2); g.rotate((i * Math.PI) / 6); type(g, t, 0, -w * 0.395, w * 0.13, w * 0.12, { color: '#2a201a', font: "bold 100px Georgia, serif" }); g.restore(); }
  for (const [a, l, t] of [[-1.05, 0.22, 7], [1.05, 0.31, 5]] as const) { g.save(); g.translate(w / 2, h / 2); g.rotate(a); fill(g, '#2a201a', -t / 2, -w * l, t, w * (l + 0.05)); g.restore(); }
  g.fillStyle = '#2a201a'; g.beginPath(); g.arc(w / 2, h / 2, 6, 0, 7); g.fill();
};

/** A tower with a green roof: brick, a pointed door that is only an arch, a tall window with a balcony, a hipped roof that sweeps up, a rod. */
function greenTower(w: Yard, F: Frame, foot = true): void {
  const { b, k, plain, brick } = w;
  const a = W.green.half;
  for (const [i, G] of four(F, a).entries()) {
    wall(brick, G, -a, 0, a, 0, 0, 12.4, BRICK);
    // the pointed arch at its foot: a niche with a lamp
    if (foot || i !== 2) {
      const point: P2[] = [[-0.95, 0], [-0.95, 2.7], [-0.62, 3.35], [0, 4.1], [0.62, 3.35], [0.95, 2.7], [0.95, 0]];
      plate(plain, G, [...point].reverse(), 0.03, 0x2a1c18);
      for (let j = 1; j < point.length; j++) for (const [d, c, q] of [[0.2, CREAM, 0.16], [0.42, RED, 0.12]] as const) {
        const push = ([u, y]: P2): P2 => [u + Math.sign(u) * d, y + (y > 2 ? d * 0.9 : 0)];
        const [p, r] = [point[j - 1], point[j]];
        plate(plain, G, d < 0.3 ? [p, r, push(r), push(p)] : [[p[0] + Math.sign(p[0]) * 0.2, p[1] + (p[1] > 2 ? 0.18 : 0)], [r[0] + Math.sign(r[0]) * 0.2, r[1] + (r[1] > 2 ? 0.18 : 0)], push(r), push(p)], q, c, q, c, false);
      }
      lantern(k, G, 0, 2.2, 0.16);
    }
    // the bands, the balcony, the window over it
    box(plain, G, -a - 0.06, a + 0.06, 5.0, 5.22, -0.1, 0.12, CREAM); box(plain, G, -a - 0.04, a + 0.04, 5.22, 5.44, -0.1, 0.08, RED);
    box(plain, G, -1.35, 1.35, 5.44, 5.62, 0, 0.75, CREAM); box(plain, G, -1.35, 1.35, 6.42, 6.52, 0.66, 0.75, CREAM);
    for (let j = 0; j <= 12; j++) box(plain, G, -1.31 + j * 0.218 - 0.03, -1.31 + j * 0.218 + 0.03, 5.62, 6.42, 0.67, 0.73, CREAM, false);
    hangCell(k.art, tallArch(k, 'tower', 220, 2, 6), G, 0, 5.7, 1.3, 4.75, 0.05);
    surround(plain, G, { u: 0, w: 1.3, y0: 5.7, y1: 10.45, arch: true }, 0.22, 0, 0.16, CREAM);
    surround(plain, G, { u: 0, w: 1.74, y0: 7.9, y1: 10.67, arch: true }, 0.16, 0, 0.1, RED);
    box(plain, G, -a - 0.03, a + 0.03, 7.7, 7.9, -0.1, 0.07, CREAM, false);
    for (const [y, h, out, c] of [[11.5, 0.24, 0.14, RED], [11.74, 0.3, 0.3, CREAM], [12.04, 0.36, 0.48, CREAM]] as const) box(plain, G, -a - out, a + out, y, y + h, -0.1, out, c);
    for (let j = 0; j <= 10; j++) { const u = -a + (j * a * 2) / 10; box(plain, G, u - 0.07, u + 0.07, 11.5, 11.74, 0.1, 0.3, CREAM); }
  }
  // the roof: three slopes over each other, the lowest nearly flat
  pyramid(w, F, 2.95, 2.1, 12.4, 13.2, GREEN);
  pyramid(w, F, 2.1, 1.15, 13.2, 15.5, GREEN);
  pyramid(w, F, 1.4, 0.05, 15.5, 16.6, GREEN);
  for (const G of four(F, 0)) {
    const hood = arc(0, 14.2, 0.62, 0.62, 0, Math.PI, 10);
    plate(plain, G, [[0.62, 13.3], ...hood, [-0.62, 13.3]], 2.15, CREAM, 1, GREEN, false);
    hangCell(k.art, tallArch(k, 'hood', 74, 2, 1), G, 0, 13.4, 0.86, 1.2, 2.18);
  }
  k.metal.post(F.x, F.z, 0.07, 16.4, 21.6, 0x3a4a48, 6, 0.02);
  solid(b, F, -a, a, -a, a, 0, 12.4);
  solid(b, F, -2, 2, -2, 2, 12.4, 15.4);
}

// ---- the front

/** A block of brick that an arch goes through from front to back: what the roof stands on. */
function archBlock(w: Yard, F: Frame, half: number, deep: number, top: number, arch: number, high: number): void {
  const { b, k, plain, brick } = w;
  const hole = { u: 0, w: arch, y0: 0, y1: high, arch: true };
  for (const G of [F.at(0, deep), F.turn(0, -deep, 2)]) {
    pierced(brick, G, -half, half, 0, top, [hole], 0, BRICK, deep, 0x6a4236);
    surround(plain, G, hole, 0.3, 0, 0.12, CREAM);
    // red lamps round the arch
    for (const [u, y] of arc(0, high - arch / 2, arch / 2 + 0.4, arch / 2 + 0.4, 0, Math.PI, 14)) k.lamp.box(...G.p(u, y, 0.07), 0.24, 0.24, 0.07, G.yaw, 0xe0402c);
    box(plain, G, -half - 0.06, half + 0.06, 0, 0.5, -0.1, 0.08, RED, false);
    box(plain, G, -half - 0.05, half + 0.05, high - arch / 2 - 0.26, high - arch / 2 - 0.08, 0, 0.06, CREAM, false);
  }
  for (const G of [F.turn(half, 0, 1), F.turn(-half, 0, 3)]) { wall(brick, G, -deep, 0, deep, 0, 0, top, BRICK); box(plain, G, -deep - 0.06, deep + 0.06, 0, 0.5, -0.1, 0.08, RED, false); }
  for (const s of [-1, 1]) solid(b, F, Math.min(s * half, (s * arch) / 2), Math.max(s * half, (s * arch) / 2), -deep, deep, 0, top);
}
/** Green iron that leans from a post to the beam: a quarter arch with a ring in it. */
function bracket(w: Yard, F: Frame, u: number, y: number, v: number, s: number, r = 1.5): void {
  const { k } = w;
  const line = arc(u + s * r, y - r, r, r, s > 0 ? Math.PI : 0, Math.PI / 2, 7);
  for (let i = 1; i < line.length; i++) k.metal.bar(F.p(line[i - 1][0], line[i - 1][1], v), F.p(line[i][0], line[i][1], v), 0.09, GREEN);
  const c: P2 = [u + s * r * 0.3, y - r * 0.3];
  const o = arc(c[0], c[1], r * 0.18, r * 0.18, 0, Math.PI * 2, 8);
  for (let i = 1; i < o.length; i++) k.metal.bar(F.p(o[i - 1][0], o[i - 1][1], v), F.p(o[i][0], o[i][1], v), 0.05, GREEN);
}

/** The arch of ironwork in the gable: bars, scrolls and two sunbursts, what is behind it dark by day and green at night. */
const ironwork = (rise: number, half: number): Paint => (g, w, h, dark) => {
  const m = w / (half * 2);
  const r = (half * half + rise * rise) / (2 * rise);
  g.beginPath(); g.moveTo(0, h); const a = Math.asin(half / r); g.arc(w / 2, r * m, r * m, -Math.PI / 2 - a, -Math.PI / 2 + a); g.closePath(); g.clip();
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, dark ? '#4a5226' : '#16201c'); s.addColorStop(1, dark ? '#2a3a22' : '#25322c'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  const iron = dark ? '#1d4a3c' : '#2f6a58';
  g.strokeStyle = iron;
  g.lineWidth = 2.4; for (let i = 1; i < 24; i++) { g.beginPath(); g.moveTo((i * w) / 24, 0); g.lineTo((i * w) / 24, h); g.stroke(); }
  g.lineWidth = 6; g.beginPath(); g.moveTo(0, h - 3); g.lineTo(w, h - 3); g.stroke(); g.beginPath(); g.arc(w / 2, r * m, r * m - 3, -Math.PI / 2 - a, -Math.PI / 2 + a); g.stroke();
  // scrolls in the middle: at night they are red neon
  g.strokeStyle = dark ? '#ff5a3a' : '#3f8a70'; g.lineWidth = dark ? 2.6 : 3;
  const curl = (x: number, y: number, q: number, t: number): void => { g.beginPath(); for (let i = 0; i <= 26; i++) { const k = i / 26; const e = q * (1 - k * 0.82); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(t + k * 9) * e, y + Math.sin(t + k * 9) * e); } g.stroke(); };
  for (let i = -4; i <= 4; i++) { const x = w / 2 + i * w * 0.052; const y = h * (0.5 + Math.abs(i) * 0.028); curl(x - 7, y, 10, 0); curl(x + 7, y, 10, Math.PI); g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x, y + 14); g.stroke(); }
  // a sunburst in each corner
  g.strokeStyle = iron; g.lineWidth = 3;
  for (const s2 of [-1, 1]) { const [x, y] = [w / 2 + s2 * w * 0.31, h - 4]; for (const q of [h * 0.2, h * 0.38]) { g.beginPath(); g.arc(x, y, q, Math.PI, 0); g.stroke(); } for (let i = 1; i < 8; i++) { const t = Math.PI + (i * Math.PI) / 8; g.beginPath(); g.moveTo(x + Math.cos(t) * h * 0.2, y + Math.sin(t) * h * 0.2); g.lineTo(x + Math.cos(t) * h * 0.38, y + Math.sin(t) * h * 0.38); g.stroke(); } }
};
/** Dark glass doors in bronze, one pair after the other, lettering on the glass. */
const glassDoors = (n: number, lit = '#ffcf86'): Paint => (g, w, h, dark) => {
  fill(g, '#2a1a14', 0, 0, w, h);
  const top = h * 0.3;
  for (let i = 0; i < n; i++) {
    const [x, a] = [(i * w) / n + 2, w / n - 4];
    for (const [y, t] of [[4, top - 8], [top, h - top - 5]] as const) {
      const s = g.createLinearGradient(0, y, 0, y + t); s.addColorStop(0, dark ? lit : '#4a5450'); s.addColorStop(1, dark ? '#a8622a' : '#161b1a'); g.fillStyle = s; g.fillRect(x + 2, y, a - 4, t);
    }
    if (!dark) { g.fillStyle = 'rgba(210,226,224,0.13)'; g.beginPath(); g.moveTo(x + a * 0.5, 4); g.lineTo(x + a * 0.85, 4); g.lineTo(x + a * 0.4, h); g.lineTo(x + a * 0.05, h); g.fill(); }
    fill(g, '#b08a48', i % 2 ? x + 6 : x + a - 10, h * 0.56, 4, h * 0.18);
    fill(g, '#6e4a26', x, h * 0.8, a, 3);
  }
};

/** The roof over the drive: a hipped roof of metal, the gable across it, what it stands on, the lights under it. */
function* cover(w: Yard): Generator<string> {
  const { b, k, plain, brick } = w;
  const { half: H, deep: V, eave: y0, ridge: y1, back } = W.roof;
  const [o, hip] = [0.7, 9];
  // the long slopes and the two ends
  const [u0, u1, v0, v1] = [-H - o, H + o, -0.2, V + o];
  const rise = (a: P3, c: P3, d: P3, e: P3): void => slope(w.seam, D, [a, c], [e, d], METAL);
  rise([u0, y0 + 0.2, v1], [u1, y0 + 0.2, v1], [u1 - hip, y1, back], [u0 + hip, y1, back]);
  rise([u1, y0 + 0.2, v0], [u0, y0 + 0.2, v0], [u0 + hip, y1, back], [u1 - hip, y1, back]);
  slope(w.seam, D, [[u1, y0 + 0.2, v1], [u1, y0 + 0.2, v0]], [[u1 - hip, y1, back + 0.05], [u1 - hip, y1, back - 0.05]], METAL);
  slope(w.seam, D, [[u0, y0 + 0.2, v0], [u0, y0 + 0.2, v1]], [[u0 + hip, y1, back - 0.05], [u0 + hip, y1, back + 0.05]], METAL);
  strand(k, D, [u0 + hip, y1 + 0.1, back], [u1 - hip, y1 + 0.1, back], 0.7);
  plain.flat(ring(D, u0, u1, v0, v1), y0 - 0.02, false, 0x8c7a62);
  yield 'boulder station roof';
  // the edge: a beam, a cornice with teeth, bulbs; and lamps under the roof
  for (const [F, h] of [[D.at(0, V), H], [D.turn(H, V / 2, 1), V / 2], [D.turn(-H, V / 2, 3), V / 2]] as const) {
    box(plain, F, -h, h, y0 - 0.5, y0 + 0.05, -0.5, 0, RED);
    box(plain, F, -h - 0.4, h + 0.4, y0 + 0.05, y0 + 0.22, -0.5, o, CREAM);
    const n = Math.round(h * 2.6);
    for (let i = 0; i <= n; i++) { const u = -h + (i * h * 2) / n; box(plain, F, u - 0.1, u + 0.1, y0 - 0.2, y0 + 0.05, 0, 0.28, CREAM); }
    bulbs(k.lamp, F, [[-h - 0.4, y0 + 0.13], [h + 0.4, y0 + 0.13]], o + 0.05, 0.62, 0.06, 0xffdf9a);
  }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) k.glow.box(...D.p(-20 + i * 5, y0 - 0.06, 3 + j * 5.2), 0.4, 0.06, 0.4, D.yaw, 0xffd894);
  for (let i = 0; i < 8; i++) box(plain, D, -17.5 + i * 5 - 0.11, -17.5 + i * 5 + 0.11, y0 - 0.24, y0 - 0.02, 0.2, V - 0.5, 0x5a3a30);
  solid(b, D, -H, H, 0.2, V, y0 - 0.1, 7.4);
  solid(b, D, -H + 5, H - 5, 4, V - 4, 7.4, 9.8);
  // what carries it: blocks with an arch at the front and at the sides, brackets of iron between them, two posts in the middle
  for (const s of [-1, 1]) {
    archBlock(w, D.at(s * 14.2, V - 0.75), 1.65, 0.7, y0 - 0.5, 1.8, 3.5);
    archBlock(w, D.turn(s * (H - 0.75), 13, 1), 1.65, 0.7, y0 - 0.5, 1.8, 3.5);
    for (const [u, q] of [[s * 12.5, -s], [s * 15.9, s]] as const) bracket(w, D.at(0, V - 0.7), u, y0 - 0.5, 0, q);
    bracket(w, D.at(0, V - 0.7), s * 18.5, y0 - 0.5, 0, -s, 1.2);
    for (const v of [9.4, 18.6]) { const [x, z] = D.g(s * 13.4, v); box(brick, D, s * 13.4 - 0.45, s * 13.4 + 0.45, 0, 1.3, v - 0.45, v + 0.45, BRICK); box(plain, D, s * 13.4 - 0.52, s * 13.4 + 0.52, 1.3, 1.46, v - 0.52, v + 0.52, CREAM); k.metal.post(x, z, 0.15, 1.46, y0 - 0.1, GREEN, 10, 0.12); solid(b, D, s * 13.4 - 0.45, s * 13.4 + 0.45, v - 0.45, v + 0.45, 0, y0 - 0.1); }
  }
  yield 'boulder station piers';

  // the gable: red boards, the arch, the rake with its teeth and bulbs
  const G = W.gable;
  const F = D.at(0, V + o + 0.1);
  const sl = (G.apex - y0) / G.half;
  const under = (u: number): number => G.apex - Math.abs(u) * sl;
  const r = (G.arch ** 2 + G.rise ** 2) / (2 * G.rise);
  const round = (u: number): number => (Math.abs(u) >= G.arch ? y0 + 0.1 : y0 + 0.1 + G.rise - r + Math.sqrt(r * r - u * u));
  const cuts = [...new Set([-G.half, ...Array.from({ length: 23 }, (_, i) => -G.arch + (i * G.arch * 2) / 22), 0, G.half])].sort((p, q) => p - q);
  for (let i = 1; i < cuts.length; i++) {
    const [p, q] = [cuts[i - 1], cuts[i]];
    const [lo, hi] = [(u: number): number => Math.min(round(u), under(u)), under];
    if (hi(p) - lo(p) + hi(q) - lo(q) > 0.02) sheetOf(plain, F, [p, lo(p), 0], [q, lo(q), 0], [q, hi(q), 0], [p, hi(p), 0], 0xa03a34);
  }
  hangCell(k.art, k.art.cell(760, Math.round((760 * G.rise) / (G.arch * 2)), ironwork(G.rise, G.arch)), F, 0, y0 + 0.1, G.arch * 2, G.rise, -0.12);
  for (let i = 0; i < 22; i++) { const [p, q] = [-G.arch + i, -G.arch + i + 1]; k.metal.bar(F.p(p, round(p) + 0.02, 0.02), F.p(q, round(q) + 0.02, 0.02), 0.16, GREEN); }
  box(plain, F, -G.half, G.half, y0 - 0.32, y0 + 0.12, -0.6, 0.06, GREEN);
  bulbs(k.lamp, F, [[-G.arch, y0 + 0.12], [G.arch, y0 + 0.12]], 0.12, 0.5, 0.05);
  plate(plain, F, [[-2.7, under(0) - 2.15], [2.7, under(0) - 2.15], [0, under(0) - 0.72]], 0.1, RED, 0.1, CREAM, false);
  disc(plain, F, 0, under(0) - 1.62, 0.46, 0.2, CREAM, 0.1); disc(plain, F, 0, under(0) - 1.62, 0.3, 0.24, RED, 0.04);
  for (const s of [-1, 1]) {
    const [far, top]: P2[] = [[s * (G.half + 0.9), y0 - 0.9 * sl], [0, G.apex]];
    // (the boards along the edge of its roof, then the slope behind them down into the long roof)
    const strip = (a: number, c: number, v: number, col: number): void => { const [p, q]: P2[] = s > 0 ? [top, far] : [far, top]; sheetOf(plain, F, [p[0], p[1] + a, v], [q[0], q[1] + a, v], [q[0], q[1] + c, v], [p[0], p[1] + c, v], col); };
    strip(-0.62, -0.1, 0.34, 0xc4645a); strip(-0.1, 0.34, 0.5, CREAM);
    sheetOf(plain, F, s > 0 ? [far[0], far[1] - 0.62, 0] : [0, top[1] - 0.62, 0], s > 0 ? [0, top[1] - 0.62, 0] : [far[0], far[1] - 0.62, 0], s > 0 ? [0, top[1] - 0.62, 0.34] : [far[0], far[1] - 0.62, 0.34], s > 0 ? [far[0], far[1] - 0.62, 0.34] : [0, top[1] - 0.62, 0.34], 0x7a3a34);
    for (let i = 0; i < 24; i++) { const t = (i + 0.5) / 24; const [u, y] = [far[0] * t, top[1] + (far[1] - top[1]) * t]; plate(plain, F, [[u - 0.14, y - 0.4 + s * 0.14 * sl], [u + 0.14, y - 0.4 - s * 0.14 * sl], [u + 0.14, y - 0.1 - s * 0.14 * sl], [u - 0.14, y - 0.1 + s * 0.14 * sl]], 0.5, CREAM, 0.16, CREAM, false); }
    strand(k, F, [far[0], far[1] + 0.42, 0.5], [0, top[1] + 0.42, 0.5], 0.52, 0.065);
    const [p, q]: [P3, P3] = [[far[0], far[1] + 0.34, 0.5], [far[0], far[1] + 0.34, back - V]];
    const [t0, t1]: [P3, P3] = [[0, G.apex + 0.34, 0.5], [0, G.apex + 0.34, back - V]];
    slope(w.seam, F, s > 0 ? [p, q] : [q, p], s > 0 ? [t0, t1] : [t1, t0], METAL);
  }
  const text = (cut: Cut, y: number, face: number, edge: number, d: number): void => raised(k, F, cut, 0, y, 0.12, d, face, edge);
  text(bent(name(16.4, 1.5), 20), y0 + 1.72, 0xf2e6cc, 0x6a5a48, 0.3);
  text(bent(words('HOTEL', SLAB_FONT, 3.9, 0.86, 0.12), 60), y0 + 0.5, 0xe8402e, 0x5a1a14, 0.16);
  yield 'boulder station name';
}

/** The wall of glass under the roof, brick at both ends of it, the clock tower over the roof. */
function* glassFront(w: Yard): Generator<string> {
  const { b, k, plain, brick } = w;
  const [l, r, top, deep] = [-12.4, 12.4, 4.9, 3.4];
  pierced(plain, S, l, r, 0, top, [{ u: 0, w: DOOR.half * 2, y0: 0, y1: DOOR.h + 0.02 }], 0, 0x3a241c, 0.35, 0x2a1812);
  for (const G of [S.turn(r, -deep / 2, 1), S.turn(l, -deep / 2, 3)]) wall(brick, G, -deep / 2, 0, deep / 2, 0, 0, top, BRICK);
  hangCell(k.art, k.art.cell(190, 112, glassDoors(4)), S, 0, 0.02, DOOR.half * 2 + 0.3, DOOR.h + 0.06, 0.08);
  for (const s of [-1, 1]) {
    // (the panes beside the doors are fixed: a sill and a planter say so)
    hangCell(k.art, once(k, 'panes', 300, 130, (g, x, y, dark) => {
      fill(g, '#2a1a14', 0, 0, x, y);
      for (let i = 0; i < 6; i++) for (const [q, t] of [[4, y * 0.26], [y * 0.32, y * 0.64]] as const) { const e = g.createLinearGradient(0, q, 0, q + t); e.addColorStop(0, dark ? '#ffcf86' : '#56605c'); e.addColorStop(1, dark ? '#a8622a' : '#1a201e'); g.fillStyle = e; g.fillRect((i * x) / 6 + 3, q, x / 6 - 6, t); }
      type(g, 'HOTEL  •  CASINO  •  CAFÉ', x / 2, y * 0.2, x * 0.7, y * 0.09, { color: '#e8c070', font: SLAB });
    }), S, s * 7, 0.72, 7.6, 3.5, 0.05);
    box(plain, S, s * 7 - 3.9, s * 7 + 3.9, 0, 0.72, 0, 0.16, RED); box(plain, S, s * 7 - 4, s * 7 + 4, 0.72, 0.84, 0, 0.3, CREAM);
    box(brick, S, s * 11.7 - 0.7, s * 11.7 + 0.7, 0, top, 0, 0.3, BRICK); box(brick, S, s * 3 - 0.24, s * 3 + 0.24, 0, top, 0, 0.3, BRICK);
    lantern(k, S, s * 3, 2.6, 0.44); lantern(k, S, s * 11.7, 2.6, 0.44);
    bench(w, S, s * 7, 1.2);
  }
  box(plain, S, l - 0.1, r + 0.1, DOOR.h + 0.08, DOOR.h + 0.3, 0, 0.42, CREAM);
  box(plain, S, -3.1, 3.1, 3.42, 4.62, 0, 0.36, 0x3a1614);
  hangCell(k.art, board(k, 'over', ['BOULDER STATION', 'ALL TRAINS OF THOUGHT STOP HERE'], 380, 74), S, 0, 3.46, 6, 1.13, 0.38);
  solid(b, S, l, -DOOR.half, -deep, 0.16, 0, top); solid(b, S, DOOR.half, r, -deep, 0.16, 0, top); solid(b, S, l, r, -deep, 0.36, DOOR.h, top);
  yield 'boulder station doors';
  // the clock tower
  const C = D.at(W.clock.u, W.clock.v);
  const a = W.clock.half;
  for (const G of four(C, a)) {
    wall(k.boards, G, -a, 0, a, 0, 8.4, 14.1, PINK);
    for (const s of [-1, 1]) box(plain, G, s * a - 0.14, s * a + 0.14, 8.4, 13.6, -0.14, 0.07, RED, false);
  }
  // before it a small gable of its own on the ridge
  const N = C.at(0, a + 1.5);
  const [e, h0, h1] = [2.5, 11.2, 13.2];
  wall(k.boards, N, -e, 0, e, 0, 9.4, h0, 0xd29a86); plate(k.boards, N, [[-e, h0], [e, h0], [0, h1]], 0, 0xd29a86);
  for (const s of [-1, 1]) {
    const [p, q]: [P3, P3] = [[s * (e + 0.4), h0 - 0.32, 0.3], [0, h1 + 0.05, 0.3]];
    slope(w.seam, N, s > 0 ? [p, [p[0], p[1], -1.6]] : [[p[0], p[1], -1.6], p], s > 0 ? [q, [0, q[1], -1.6]] : [[0, q[1], -1.6], q], METAL);
    const [m, n] = s > 0 ? [q, p] : [p, q];
    sheetOf(plain, N, [m[0], m[1] - 0.3, 0.3], [n[0], n[1] - 0.3, 0.3], n, m, CREAM);
    strand(k, N, [p[0], p[1], 0.36], [q[0], q[1], 0.36], 0.42, 0.06);
    wall(k.boards, s > 0 ? N.turn(e, -0.75, 1) : N.turn(-e, -0.75, 3), -0.75, 0, 0.75, 0, 9.4, h0, PINK);
  }
  turret(w, C, { a, body: [8.4, 14.1], flare: [3.1, 18.2, 1.5], hood: { half: 1.45, y: 14.5, h: 2.5, rise: 1.2 }, bell: [1.42, 20.3], spire: [2.05, 23.8], clock: true });
  solid(b, C, -a, a, -a, a, 9, 18); solid(b, C, -1.5, 1.5, -1.5, 1.5, 18, 22);
  yield 'boulder station clock';
  // the turrets at the front corners
  for (const [x, z] of W.corners) {
    const F = new Frame(X(x), Z(z), D.yaw);
    const q = 1.7;
    for (const G of four(F, q)) {
      const hole = { u: 0, w: 1.85, y0: 0, y1: 3.5, arch: true };
      pierced(brick, G, -q, q, 0, 7.4, [hole], 0, BRICK, 0.5, 0x6a4236);
      surround(plain, G, hole, 0.3, 0, 0.14, CREAM);
      for (const [u, y] of arc(0, 3.5 - 0.925, 1.34, 1.34, 0, Math.PI, 14)) k.lamp.box(...G.p(u, y, 0.07), 0.24, 0.24, 0.07, G.yaw, 0xe0402c);
      box(plain, G, -q - 0.06, q + 0.06, 0, 0.5, -0.1, 0.08, RED, false);
      box(plain, G, -q - 0.2, q + 0.2, 4.6, 4.95, -0.1, 0.24, CREAM); for (let i = 0; i <= 8; i++) box(plain, G, -q + (i * q * 2) / 8 - 0.07, -q + (i * q * 2) / 8 + 0.07, 4.36, 4.6, 0, 0.18, CREAM);
      for (const s of [-1, 1]) { hangCell(k.art, amber(k), G, s * 0.72, 5.2, 0.86, 1.4, 0.04); box(plain, G, s * 0.72 - 0.52, s * 0.72 + 0.52, 6.6, 6.76, 0, 0.12, CREAM, false); box(plain, G, s * 0.72 - 0.52, s * 0.72 + 0.52, 5.06, 5.2, 0, 0.14, CREAM); }
      lantern(k, G, 0, 3.86, 0.34);
    }
    plain.flat(ring(F, -q, q, -q, q), 4.3, false, 0x8c7a62);
    for (const s of [-1, 1]) for (const t of [-1, 1]) solid(b, F, s * 1.31 - 0.39, s * 1.31 + 0.39, t * 1.31 - 0.39, t * 1.31 + 0.39, 0, 4.4);
    solid(b, F, -q, q, -q, q, 4.4, 10); solid(b, F, -1.1, 1.1, -1.1, 1.1, 10, 13);
    turret(w, F, { a: q, body: [4.9, 7.4], flare: [2.35, 10, 1.22], hood: { half: 0.62, y: 7.75, h: 1.35, rise: 0.6 }, bell: [1.1, 11.7], spire: [1.62, 14.7] });
    yield 'boulder station turret';
  }
}

// ---- the west entrance

/** The brick drum between the two green towers: an opening under a green truss, CASINO over it, a skirt of metal, a terrace with an iron rail, a lantern of brick on top. */
function* drum(w: Yard): Generator<string> {
  const { b, k, plain, brick } = w;
  const Q = W.drum;
  const oct = (half: number, cut: number): P2[] => ([[half, -(half - cut)], [half, half - cut], [half - cut, half], [cut - half, half], [-half, half - cut], [-half, cut - half], [cut - half, -half], [half - cut, -half]] as const).map(([u, v]) => E.g(u, v + Q.v));
  const front = Q.v + Q.half;
  const F = E.at(0, front);
  const eave = 8.3;
  // the walls: the front with its opening, the corners, the sides as far as the casino
  const list = sides(plan(W.high));
  for (const i of [1, 2, 8, 9, 10]) { const { F: G, l } = list[i]; wall(brick, G, -l / 2, 0, l / 2, 0, 0, eave, BRICK); box(plain, G, -l / 2, l / 2, 0, 0.6, 0, 0.1, RED, false); box(plain, G, -l / 2, l / 2, 5.5, 5.7, 0, 0.08, CREAM, false); }
  const flat = Q.half - Q.cut;
  for (const s of [-1, 1]) { const [p, q] = [Math.min(s * flat, s * Q.open), Math.max(s * flat, s * Q.open)]; wall(brick, F, p, 0, q, 0, 0, eave, BRICK); wall(brick, s > 0 ? F.turn(Q.open, -Q.deep / 2, 3) : F.turn(-Q.open, -Q.deep / 2, 1), -Q.deep / 2, 0, Q.deep / 2, 0, 0, 4.9, 0x7a4a3c); }
  wall(brick, F, -Q.open, 0, Q.open, 0, 4.9, eave, BRICK);
  // the opening's frame in three steps
  for (const [d, out, c] of [[0, 0.3, RED], [0.34, 0.2, CREAM], [0.62, 0.12, RED]] as const) {
    const e = d ? 0.28 : 0.34;
    for (const s of [-1, 1]) box(plain, F, Math.min(s * (Q.open + d), s * (Q.open + d + e)), Math.max(s * (Q.open + d), s * (Q.open + d + e)), 0, 4.9 + d, 0, out, c, false);
    box(plain, F, -Q.open - d - e, Q.open + d + e, 4.9 + d, 4.9 + d + e, 0, out, c);
  }
  plain.flat([F.g(-Q.open, 0), F.g(Q.open, 0), F.g(Q.open, -Q.deep), F.g(-Q.open, -Q.deep)], 4.9, false, 0x6a5040);
  // the truss of green iron: an arch under a beam, a cross in every bay
  const y = (u: number): number => 4.42 - 1.25 * (u / Q.open) ** 2;
  for (const v of [-0.35, -0.75]) {
    box(plain, F, -Q.open, Q.open, 4.62, 4.8, v - 0.06, v + 0.06, GREEN);
    for (let i = 0; i < 14; i++) {
      const [p, q] = [-Q.open + (i * Q.open) / 7, -Q.open + ((i + 1) * Q.open) / 7];
      k.metal.bar(F.p(p, y(p), v), F.p(q, y(q), v), 0.13, GREEN); k.metal.bar(F.p(p, y(p), v), F.p(p, 4.7, v), 0.06, GREEN);
      k.metal.bar(i < 7 ? F.p(p, y(p), v) : F.p(p, 4.7, v), i < 7 ? F.p(q, 4.7, v) : F.p(q, y(q), v), 0.05, GREEN);
    }
  }
  for (const u of [-4.6, -1.5, 1.5, 4.6]) k.glow.box(...F.p(u, 4.84, -2.2), 0.5, 0.06, 0.5, E.yaw, 0xffd894);
  bulbs(k.lamp, F, [[-Q.open, 4.72], [Q.open, 4.72]], -0.26, 0.5, 0.05);
  yield 'boulder station drum';
  // the wall with the doors, set back
  const M = F.at(0, -Q.deep);
  pierced(plain, M, -Q.open, Q.open, 0, 4.9, [{ u: 0, w: DOOR2.half * 2, y0: 0, y1: DOOR2.h + 0.02 }], 0, 0x9c6a4c, 0.35, 0x2a1812);
  hangCell(k.art, k.art.cell(176, 112, glassDoors(4)), M, 0, 0.02, DOOR2.half * 2 + 0.3, DOOR2.h + 0.06, 0.08);
  for (const s of [-1, 1]) {
    hangCell(k.art, board(k, s > 0 ? 'timetable' : 'platform', s > 0 ? ['TODAY', 'BLACKJACK 0:00 TO 24:00', 'BUFFET: GONE. SORRY.'] : ['PLATFORM 9', 'LUCK, WHEN IT COMES,', 'LEAVES FROM HERE'], 200, 130, '#1d3a34'), M, s * 4.4, 1.15, 2.5, 1.62, 0.08);
    box(plain, M, s * 4.4 - 1.5, s * 4.4 + 1.5, 0, 0.9, 0, 0.1, RED, false); lantern(k, M, s * 2.9, 2.5, 0.2);
  }
  box(plain, M, -Q.open, Q.open, 3.12, 3.34, 0, 0.3, CREAM);
  hangCell(k.art, board(k, 'west', ['ALL ABOARD'], 260, 60), M, 0, 3.44, 4.4, 1.02, 0.1);
  solid(b, M, -Q.open, -DOOR2.half, -0.4, 0.1, 0, 4.9); solid(b, M, DOOR2.half, Q.open, -0.4, 0.1, 0, 4.9); solid(b, M, -Q.open, Q.open, -0.4, 0.2, DOOR2.h, 4.9);
  solid(b, F, -Q.open, Q.open, -Q.deep, 0.2, 4.3, eave);
  raised(k, F, words('CASINO', SLAB_FONT, 10.8, 1.75, 0.08), 0, 5.95, 0.12, 0.28, 0xf6ecd4, 0x5a3a2c);
  // the cornice, the skirt, the terrace
  const under: P2[] = oct(Q.half + 0.02, Q.cut);
  for (const { F: G, l } of sides(under)) {
    box(plain, G, -l / 2, l / 2, eave - 0.9, eave - 0.6, 0, 0.12, RED, false);
    box(plain, G, -l / 2 - 0.1, l / 2 + 0.1, eave - 0.2, eave, 0, 0.5, CREAM);
    const n = Math.round(l * 2);
    for (let i = 0; i <= n; i++) { const u = -l / 2 + (i * l) / n; box(plain, G, u - 0.08, u + 0.08, eave - 0.58, eave - 0.2, 0, 0.3, RED); }
  }
  const [low, high] = [oct(Q.half + 0.9, Q.cut + 0.4), oct(6.6, 2.6)];
  for (let i = 0; i < 8; i++) {
    const [p, q, r, s] = [low[i], low[(i + 1) % 8], high[(i + 1) % 8], high[i]];
    const at = ([x, z]: P2, h: number): P3 => [x, h, z];
    slope(w.seam, new Frame(0, 0, 0), [at(p, eave), at(q, eave)], [at(s, 11.3), at(r, 11.3)], METAL);
    plain.quad(at(q, eave), at(p, eave), at(s, 11.26), at(r, 11.26), 0x6a5046);
    const G = new Frame(0, 0, 0);
    strand(k, G, at(p, eave + 0.08), at(q, eave + 0.08), 0.6, 0.06); strand(k, G, at(p, eave + 0.1), at(s, 11.4), 0.6, 0.05);
  }
  const rim = oct(7.7, 3.1);
  plain.prism(oct(7, 2.8), 11.1, 11.7, CREAM, true, 0xa89a86); plain.prism(rim, 11.7, 12.15, CREAM, true, 0xa89a86);
  for (const { F: G, l } of sides(rim)) { box(plain, G, -l / 2, l / 2, 11.5, 11.72, -0.4, -0.1, RED); box(k.metal, G, -l / 2, l / 2, 13, 13.07, -0.16, -0.09, GREEN); const n = Math.round(l / 0.5); for (let i = 0; i < n; i++) { const [p, q] = [-l / 2 + (i * l) / n, -l / 2 + ((i + 1) * l) / n]; k.metal.bar(G.p(p, 12.15, -0.12), G.p(p, 13.05, -0.12), 0.045, GREEN); k.metal.bar(G.p(p, 12.3, -0.12), G.p(q, 12.95, -0.12), 0.028, GREEN); } bulbs(k.lamp, G, [[-l / 2, 11.9], [l / 2, 11.9]], 0.06, 0.6, 0.05); }
  yield 'boulder station skirt';
  // the lantern: brick with an arched window on every side, a green roof with hoods, a little cage with a cap
  const L = E.at(0, Q.v);
  const a = 2.35;
  for (const G of four(L, a)) {
    wall(brick, G, -a, 0, a, 0, 12.1, 16.6, BRICK);
    hangCell(k.art, tallArch(k, 'lantern', 104, 3, 3), G, 0, 12.7, 1.9, 2.9, 0.05); surround(plain, G, { u: 0, w: 1.9, y0: 12.7, y1: 15.6, arch: true }, 0.28, 0, 0.16, CREAM);
    for (const s of [-1, 1]) box(plain, G, s * a - 0.2, s * a + 0.2, 12.1, 16.6, -0.2, 0.08, CREAM, false);
    box(plain, G, -a - 0.2, a + 0.2, 15.95, 16.2, -0.1, 0.2, RED); box(plain, G, -a - 0.5, a + 0.5, 16.3, 16.64, -0.1, 0.5, CREAM);
    const hood = arc(0, 18.2, 0.72, 0.72, 0, Math.PI, 10);
    plate(plain, G, [[0.72, 17.2], ...hood, [-0.72, 17.2]], -0.05, CREAM, 1.2, GREEN, false); hangCell(k.art, tallArch(k, 'hood', 74, 2, 1), G, 0, 17.3, 1, 1.44, -0.02);
  }
  pyramid(w, L, 3.2, 2.2, 16.64, 17.3, GREEN); pyramid(w, L, 2.2, 1.25, 17.3, 20.2, GREEN);
  for (const G of four(L, 0.8)) { wall(plain, G, -0.8, 0, 0.8, 0, 20.1, 21.6, CREAM); hangCell(k.art, tallArch(k, 'hood', 74, 2, 1), G, 0, 20.4, 0.7, 1, 0.03); for (const s of [-1.15, 0, 1.15]) k.metal.bar(G.p(s, 20.2, 0.35), G.p(s, 20.8, 0.35), 0.04, GREEN); k.metal.bar(G.p(-1.15, 20.8, 0.35), G.p(1.15, 20.8, 0.35), 0.05, GREEN); }
  pyramid(w, L, 1.3, 0.05, 21.6, 23.2, GREEN);
  k.metal.post(L.x, L.z, 0.07, 23, 27.4, 0x3a4a48, 6, 0.02);
  solid(b, L, -6.6, 6.6, -6.6, 6.6, 8, 12.2); solid(b, L, -a, a, -a, a, 12.2, 20);
  yield 'boulder station lantern';
  const g = W.green;
  for (const s of [-1, 1]) greenTower(w, E.at(s * g.u, g.v));
  yield 'boulder station green towers';
}

// ---- the walls

/** Pink stucco on a foot of brick: a band, pilasters, a cornice with bulbs along it. */
function stucco(w: Yard, F: Frame, l: number, top: number, o: { from?: number; plain?: boolean; c?: number } = {}): void {
  const { from = 0, c = STUCCO } = o;
  const h = l / 2;
  if (from < 1.2) { wall(w.brick, F, -h, 0.06, h, 0.06, 0, 1.2, BRICK); box(w.plain, F, -h, h, 1.2, 1.36, 0, 0.14, CREAM); }
  wall(w.lit, F, -h, 0, h, 0, Math.max(from, 1.2), top, c);
  box(w.plain, F, -h, h, top - 1.05, top - 0.82, 0, 0.12, 0xa8684c, false);
  box(w.plain, F, -h - 0.1, h + 0.1, top - 0.5, top - 0.2, -0.1, 0.22, 0xb87c5c); box(w.plain, F, -h - 0.25, h + 0.25, top - 0.2, top + 0.08, -0.35, 0.42, 0xd0a07c);
  if (top > 9) bulbs(w.k.lamp, F, [[-h, top + 0.14], [h, top + 0.14]], 0.36, 0.85, 0.055);
  if (o.plain) return;
  const n = Math.floor(l / 6.5);
  for (let i = 1; i < n; i++) { const u = -h + (i * l) / n; box(w.plain, F, u - 0.4, u + 0.4, Math.max(from, 1.36), top - 1.05, 0, 0.14, 0xb47a56, false); }
}
/** A walk under a roof of metal on posts of green iron, lamps under it, boards on chains. */
function arcade(w: Yard, F: Frame, a: number, c: number, deep: number, y: number, n: number, boards: readonly (readonly [u: number, id: string, lines: readonly string[]])[] = [], rise = 1.5): void {
  const { b, k, plain } = w;
  pane(w, F, a, c, [deep, y], [0, y + rise]);
  box(plain, F, a, c, y - 0.3, y, deep - 0.42, deep - 0.2, GREEN);
  bulbs(k.lamp, F, [[a, y + 0.06], [c, y + 0.06]], deep + 0.05, 0.75, 0.05);
  for (let i = 0; i <= n; i++) {
    const u = a + 0.3 + ((c - a - 0.6) * i) / n;
    const [x, z] = F.g(u, deep - 0.31);
    k.metal.post(x, z, 0.16, 0, 0.6, LEAFY, 8, 0.1); k.metal.post(x, z, 0.08, 0.6, y - 0.3, LEAFY, 8);
    for (const s of [-1, 1]) if ((i || s > 0) && (i < n || s < 0)) bracket(w, F.at(0, deep - 0.31), u, y - 0.3, 0, s, 0.8);
    b.collider(x - 0.14, x + 0.14, z - 0.14, z + 0.14, 0, y - 0.3);
    if (i < n) { const m = u + (c - a - 0.6) / n / 2; k.metal.bar(F.p(m, y + 0.4, deep * 0.55), F.p(m, y - 0.34, deep * 0.55), 0.03, IRON); const [p, q] = F.g(m, deep * 0.55); k.metal.post(p, q, 0.2, y - 0.5, y - 0.34, LEAFY, 8, 0.05); k.lamp.post(p, q, 0.1, y - 0.62, y - 0.5, 0xffe2a8, 8, 0.12); }
  }
  for (const [u, id, lines] of boards) {
    for (const s of [-0.8, 0.8]) k.metal.bar(F.p(u + s, y - 0.3, deep - 0.31), F.p(u + s, y - 0.5, deep - 0.31), 0.03, IRON);
    box(plain, F, u - 1.05, u + 1.05, y - 1.3, y - 0.48, deep - 0.35, deep - 0.27, 0x4a1a18);
    for (const G of [F.at(u, deep - 0.27), F.turn(u, deep - 0.35, 2)]) hangCell(k.art, board(k, id, lines), G, 0, y - 1.31, 2.12, 0.84, 0.01);
  }
  solid(b, F, a, c, 0, deep, y, y + rise);
}
/** An old picture of a locomotive in a frame: what hangs on the walls of the walks. */
const engine = (k: Kit, i: number) => once(k, `engine${i % 3}`, 170, 110, (g, w, h) => {
  fill(g, '#3a1e16', 0, 0, w, h); fill(g, ['#d8c49c', '#c8b48c', '#dccaa6'][i % 3], 6, 6, w - 12, h - 12);
  loco(g, w / 2 - 6, h * 0.66, 0.62, ['#4a3a2c', '#3a4644', '#5a3428'][i % 3], ['#7a2a20', '#8a6a3a', '#2a5a4c'][i % 3]);
  fill(g, '#5a4a38', 14, h * 0.78, w - 28, 2); type(g, ['NO. 9, 1905', 'THE SLOW MAIL', 'THE MIDNIGHT TUNA'][i % 3], w / 2, h * 0.88, w * 0.7, h * 0.09, { color: '#3a2418', font: SLAB });
});
function* casino(w: Yard): Generator<string> {
  const { b, k, plain, brick } = w;
  const list = sides(plan(W.high));
  const flat: P2[] = [...plan(W.high).slice(0, 2), ...plan(W.high).slice(11)];
  plain.flat(flat, W.top - 0.35, true, 0xd2ccc0);
  footprintColliders(b, plan(W.high), 0, W.top + 0.1);
  // which wall is which: plain ones with a walk before them, the inner step over the lower roof, the ones the cinema stands against
  for (const i of [0, 11, 16, 17, 29, 30, 31, 32, 33]) stucco(w, list[i].F, list[i].l, W.top);
  for (const i of [12, 13, 14, 15]) stucco(w, list[i].F, list[i].l, W.top, { from: W.lower - 0.4, plain: true });
  // (behind the drum the casino's own wall shows over the skirt; behind the roof over the drive it is plain)
  { const { F, l } = sides(flat)[1]; stucco(w, F, l, W.top, { from: 8, plain: true }); }
  { const { F, l } = list[34]; stucco(w, F, l, W.top, { from: 4.9, plain: true }); for (const s of [-1, 1]) { const [p, q] = s < 0 ? [-l / 2, -12.3] : [12.6, l / 2]; wall(brick, F, p, 0, q, 0, 0, 4.9, BRICK); } }
  yield 'boulder station walls';
  // the brown roof of the east hall, four square rooms on the white one, machines
  const hall: P2[] = plan([[7921, -1980.5], [7958.4, -1980], [7960.6, -2098], [7921, -2100]]);
  plain.flat(hall, W.top - 0.3, true, 0xa08a72);
  for (const [x, z, a, c, h] of [[7884, -2016, 5, 4, 2.6], [7903, -2019, 4, 4, 2.2], [7884, -2041, 5, 4, 2.6], [7905, -2044, 4, 5, 2.2], [7938, -2050, 6, 9, 3]] as const) { plain.box(X(x), W.top + h / 2 - 0.4, Z(z), a * 2, h, c * 2, 0, 0xc8c0b0); plain.box(X(x), W.top + h - 0.3, Z(z), a * 2 + 0.4, 0.2, c * 2 + 0.4, 0, 0xb8b0a0); b.collider(X(x) - a, X(x) + a, Z(z) - c, Z(z) + c, W.top, W.top + h - 0.3); }
  plantRoom(plain, flat, W.top - 0.35, 30, 23, (x, z) => { const [p, q] = [x + O.x, z + O.z]; return !(Math.hypot(p - 7857, q + 2013) < 16) && !(q > -1986) && ![[7884, -2016], [7903, -2019], [7884, -2041], [7905, -2044], [7938, -2050]].some(([m, n]) => Math.abs(p - m) < 9 && Math.abs(q - n) < 12); });
  yield 'boulder station roofs';

  // the southwest wall between the front and the drum: a walk, pictures, a bench
  { const { F, l } = list[0]; const h = l / 2; arcade(w, F, -h + 3.4, h - 1.5, 3.2, 3.6, 5, [[0.6, 'west1', ['CASINO', '← THIS WAY']]]); for (const [i, u] of [-6.6, -1.6, 3.6, 8.4].entries()) hangCell(k.art, engine(k, i), F, u, 1.5, 1.75, 1.13, 0.1); bench(w, F, -4, 0.8); bench(w, F, 6, 0.8); }
  // the long wall beyond it: another walk, tall windows with shutters over it
  { const { F, l } = list[11]; const h = l / 2; arcade(w, F, -h + 1, h - 4.5, 3.2, 3.6, 10, [[14, 'west2', ['CASINO', 'THIS WAY →']], [-12, 'west3', ['BINGO', 'EVERY ODD HOUR']]]); for (let i = 0; i < 9; i++) { const u = -h + 4.4 + i * 6; hangCell(k.art, engine(k, i + 1), F, u, 1.5, 1.75, 1.13, 0.1); blind(w, F, u, 6, 1.5, 2.1); } bench(w, F, -14, 0.8); bench(w, F, 3, 0.8); }
  yield 'boulder station west walks';
  // the east side, 124 m of it: bays with blind arches, a walk along the middle, its own two towers
  {
    const { F, l } = list[32];
    const h = l / 2;
    const n = Math.floor(l / 6.5);
    for (let i = 0; i < n; i++) { const u = -h + ((i + 0.5) * l) / n; if (i % 2) blind(w, F, u, 5.7, 1.7, 2.5); else { plate(plain, F, arc(u, 6.6, 1.5, 1.5, 0, Math.PI, 12), 0.05, 0xa8684c); surround(plain, F, { u, w: 3, y0: 6.5, y1: 8.1, arch: true }, 0.24, 0, 0.12, CREAM); box(plain, F, u - 1.8, u + 1.8, 6.36, 6.54, 0, 0.2, CREAM); } }
    // (seen from the east, right is north)
    arcade(w, F, -h + 40, h - 10, 3.4, 3.7, 12, [[-6, 'east1', ['CINEMA', 'KEEP WALKING →']], [18, 'east2', ['BUFFET', 'CLOSED SINCE 2020']], [40, 'east3', ['BOX OFFICE', '→']]]);
    for (let i = 0; i < 11; i++) hangCell(k.art, engine(k, i), F, -h + 43.5 + i * 6.4, 1.5, 1.75, 1.13, 0.1);
    for (const u of [-14, 8, 30]) bench(w, F, u, 0.9);
    for (const [x, z] of W.east) greenTower(w, new Frame(X(x), Z(z), F.yaw), false);
  }
  yield 'boulder station east side';
  // the walls by the car park and the pool
  for (const i of [16, 17]) { const { F, l } = list[i]; for (let u = -l / 2 + 3; u < l / 2 - 2; u += 6) blind(w, F, u, 5.4, 1.5, 2.2); }
}
/** A window behind louvred shutters, on the upper floor: nobody looks out of a casino. */
function blind(w: Yard, F: Frame, u: number, y: number, wide: number, h: number): void {
  const { k, plain } = w;
  hangCell(k.art, once(k, 'blind', 70, 100, (g, x, q, dark) => { fill(g, '#e2ccaa', 0, 0, x, q); fill(g, dark ? '#e8a850' : '#4a5a54', 5, 5, x - 10, q - 10); for (let i = 0; i < 13; i++) fill(g, dark ? '#7a4a26' : '#2c5a4c', 5, 7 + i * 7, x - 10, 4.6); fill(g, '#e2ccaa', x / 2 - 2, 5, 4, q - 10); }), F, u, y, wide, h, 0.06);
  box(plain, F, u - wide / 2 - 0.2, u + wide / 2 + 0.2, y - 0.18, y, 0, 0.24, CREAM); box(plain, F, u - wide / 2 - 0.16, u + wide / 2 + 0.16, y + h, y + h + 0.2, 0, 0.2, CREAM);
}

/** East of the front: a house of two floors with a gallery on iron posts, the baggage window under it. */
function* gallery(w: Yard): Generator<string> {
  const { b, k, plain } = w;
  const { F, l } = sides(plan(W.high))[33];
  const [a, c] = [-l / 2 + 3.2, 5.6];
  const [deep, mid, top] = [3.2, 3.75, 7.1];
  const n = 5;
  box(plain, F, a, c, mid - 0.2, mid, 0, deep, 0x5a3a30); box(plain, F, a, c, mid - 0.34, mid - 0.16, deep - 0.3, deep, RED);
  bulbs(k.lamp, F, [[a, mid - 0.1], [c, mid - 0.1]], deep + 0.05, 0.6, 0.05); bulbs(k.lamp, F, [[a, top + 0.06], [c, top + 0.06]], deep + 0.25, 0.6, 0.05);
  pane(w, F, a - 0.3, c + 0.3, [deep + 0.2, top], [0, top + 1.3]);
  for (let i = 0; i <= n; i++) { const u = a + 0.2 + ((c - a - 0.4) * i) / n; const [x, z] = F.g(u, deep - 0.2); k.metal.post(x, z, 0.15, 0, 0.6, LEAFY, 8, 0.09); k.metal.post(x, z, 0.075, 0.6, top, LEAFY, 8); for (const y of [mid - 0.34, top]) for (const s of [-1, 1]) if ((i || s > 0) && (i < n || s < 0)) bracket(w, F.at(0, deep - 0.2), u, y, 0, s, 0.7); b.collider(x - 0.14, x + 0.14, z - 0.14, z + 0.14, 0, mid); }
  // the rail of the gallery
  const rails = Math.round((c - a) / 0.22);
  for (let i = 0; i <= rails; i++) { const u = a + ((c - a) * i) / rails; box(plain, F, u - 0.02, u + 0.02, mid, mid + 0.95, deep - 0.16, deep - 0.12, IRON, false); }
  box(plain, F, a, c, mid + 0.95, mid + 1.03, deep - 0.2, deep - 0.08, IRON);
  solid(b, F, a, c, 0, deep, mid - 0.3, mid + 1); solid(b, F, a - 0.3, c + 0.3, 0, deep + 0.2, top, top + 1.4);
  const lit = once(k, 'gallerywin', 62, 96, (g, x, q, dark) => { fill(g, '#2a3a34', 0, 0, x, q); const s = g.createLinearGradient(0, 0, 0, q); s.addColorStop(0, dark ? '#fff0c8' : '#6c7a78'); s.addColorStop(1, dark ? '#f0b860' : '#2e3836'); g.fillStyle = s; g.fillRect(5, 5, x - 10, q - 10); for (const t of [0.33, 0.66]) fill(g, '#2a3a34', x * t - 1.5, 5, 3, q - 10); for (const t of [0.3, 0.62]) fill(g, '#2a3a34', 5, q * t, x - 10, 3); });
  for (let i = 0; i < 4; i++) {
    const m = a + 2 + ((c - a - 4) * i) / 3;
    for (const s of [-1, 1]) { hangCell(k.art, lit, F, m + s * 0.68, mid + 0.5, 1.15, 2.1, 0.06); if (i !== 1) hangCell(k.art, lit, F, m + s * 0.68, 1.45, 1.05, 1.6, 0.1); }
    box(plain, F, m - 1.45, m + 1.45, mid + 2.6, mid + 2.8, 0, 0.16, CREAM);
    if (i < 3) lantern(k, F, m + (c - a - 4) / 6, mid + 1.6, 0.3);
  }
  const m = a + 2 + (c - a - 4) / 3;
  counter(w, F, m, 3.6, { front: 0x6a2a22, top: 0x2c2420, name: 'BAGGAGE', sub: 'LEFT, LOST AND FOUND', bg: '#5a1a16', catalog: 'bou-bags', label: 'The Baggage Room (Boulder Station)', hint: 'a suitcase nobody claimed, a porter’s cap, peanuts for the journey', y: 2.3, v: 0.4 });
  for (const [u, id, lines] of [[a + 7.4, 'gal1', ['STEAKS', 'ASK INSIDE']], [a + 14, 'gal2', ['ROOMS', 'ASK AT THE DESK']]] as const) { for (const s of [-0.8, 0.8]) k.metal.bar(F.p(u + s, mid - 0.3, deep - 0.2), F.p(u + s, mid - 0.4, deep - 0.2), 0.03, IRON); for (const G of [F.at(u, deep - 0.16), F.turn(u, deep - 0.24, 2)]) hangCell(k.art, board(k, id, lines), G, 0, mid - 1.22, 2.1, 0.84, 0.01); }
  // a barrow with trunks
  { const G = F.at(c + 2.4, 1.5, 0.3); box(plain, G, -1.2, 1.2, 0.55, 0.66, -0.5, 0.5, 0x6a4630); for (const s of [-0.8, 0.8]) for (const t of [-0.5, 0.5]) { disc(plain, t > 0 ? G : G.turn(0, 0, 2), t > 0 ? s : -s, 0.33, 0.33, 0.56, 0x7a2a20, 0.07, 0x3a2620); } for (const [u, y, x, q, h, col] of [[-0.6, 0.66, 0.9, 0.7, 0.55, 0x7a4a2a], [0.45, 0.66, 1, 0.8, 0.7, 0x4a5a3a], [-0.5, 1.21, 0.7, 0.5, 0.4, 0x8a2f26], [0.4, 1.36, 0.6, 0.5, 0.3, 0xb08a4a]] as const) { box(plain, G, u - x / 2, u + x / 2, y, y + h, -q / 2, q / 2, col); for (const e of [-0.28, 0.28]) box(plain, G, u + e * x - 0.03, u + e * x + 0.03, y, y + h + 0.01, -q / 2 - 0.01, q / 2 + 0.01, 0x3a2620); } solid(b, G, -1.2, 1.2, -0.6, 0.6, 0, 1.6); }
  arcade(w, F, c + 0.8, l / 2 - 0.4, 3.2, 3.5, 2, [], 1.4);
  yield 'boulder station gallery';
}

// ---- the hotel

/** Two floors of the hotel's windows as one tall one: green glass in a frame of pale bars. */
const tall = (k: Kit, i: number, arch = false) => once(k, `tall${arch ? 'a' : ''}${i % 5}`, 64, 144, (g, w, h, dark) => {
  if (arch) { g.beginPath(); g.moveTo(0, h); g.lineTo(0, w / 2); g.arc(w / 2, w / 2, w / 2, Math.PI, 0); g.lineTo(w, h); g.closePath(); g.clip(); }
  fill(g, '#c9c3ae', 0, 0, w, h);
  for (let f = 0; f < 2; f++) {
    const lit = dark && (i * 3 + f * 2) % 5 === 1;
    const [y, a] = [f * (h / 2 + 1) + 3, h / 2 - 7];
    const s = g.createLinearGradient(0, y, 0, y + a); s.addColorStop(0, lit ? '#ffdc9a' : dark ? '#1e3432' : '#88b0a4'); s.addColorStop(1, lit ? '#d8964a' : dark ? '#122020' : '#4c7468'); g.fillStyle = s; g.fillRect(4, y, w - 8, a);
    fill(g, lit ? 'rgba(255,240,210,0.6)' : dark ? 'rgba(120,130,110,0.2)' : 'rgba(226,232,206,0.45)', 4, y, (w - 8) * (0.24 + ((i + f) % 3) * 0.16), a);
    for (const t of [0.34, 0.67]) fill(g, '#c9c3ae', w * t - 1, y, 2, a);
    fill(g, '#c9c3ae', 4, y + a * 0.36, w - 8, 2);
  }
  if (arch) { g.strokeStyle = '#c9c3ae'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 2, Math.PI, 0); g.stroke(); }
});
/** One face of the hotel: columns of windows between pilasters from u0 on, `n` of them; its top row is arched. */
function rooms(w: Yard, F: Frame, from: number, n: number, pitch: number, seed: number): void {
  const { k, plain } = w;
  const H = W.hotel;
  const row = (H.eave - 0.7 - H.foot) / 7;
  for (let i = 0; i < n; i++) {
    const u = from + i * pitch;
    for (let j = 0; j < 7; j++) {
      const y = H.foot + 0.55 + j * row;
      hangCell(k.art, tall(k, i * 2 + j * 3 + seed, j === 6), F, u, y, 1.96, row - 0.85, 0.05);
      box(plain, F, u - 1.1, u + 1.1, y - 0.16, y, 0, 0.16, CREAM, false);
      if (j < 6) box(plain, F, u - 0.2, u + 0.2, y + row - 0.72, y + row - 0.3, 0, 0.1, 0xb9a48a, false);
    }
    surround(plain, F, { u, w: 1.96, y0: H.eave - 2.3, y1: H.eave - 0.98, arch: true }, 0.22, 0, 0.16, CREAM);
  }
  for (let i = 0; i <= n; i++) { const u = from + (i - 0.5) * pitch; box(plain, F, u - 0.34, u + 0.34, H.foot, H.eave - 0.9, 0, 0.3, 0xe0d2b8, false); box(plain, F, u - 0.5, u + 0.5, H.eave - 1.2, H.eave - 0.7, 0, 0.42, CREAM); box(plain, F, u - 0.46, u + 0.46, H.foot, H.foot + 0.5, 0, 0.4, CREAM); }
}
/** The strip of glass before the stairs, from the ground to the top. */
const stair: Paint = (g, w, h, dark) => { fill(g, '#5a4a40', 0, 0, w, h); for (let i = 0; i < 26; i++) for (let j = 0; j < 3; j++) { const on = dark && i % 3 === 0; fill(g, on ? '#e8b468' : dark ? '#1c2a2c' : ['#5c7a80', '#4c6870', '#6a8a8c'][(i + j) % 3], 3 + (j * (w - 4)) / 3, 3 + (i * (h - 4)) / 26, (w - 4) / 3 - 2.5, (h - 4) / 26 - 2.5); } };

function* hotel(w: Yard): Generator<string> {
  const { b, k, lit, plain } = w;
  const H = W.hotel;
  const [L, Q, top] = [H.long, H.deep, H.top];
  const bay = 6.6;
  // four walls; the bay with the stair is at the northeast end: left on the northwest side, right on the southeast side
  const faces: readonly [Frame, number, number][] = [[T.at(0, Q), L, -1], [T.turn(0, -Q, 2), L, 1], [T.turn(L, 0, 1), Q, 0], [T.turn(-L, 0, 3), Q, 0]];
  for (const [i, [F, h, s]] of faces.entries()) {
    wall(lit, F, -h, 0, h, 0, i ? 0 : 4.4, H.eave, TAN);
    if (s) {
      const pitch = 3.34;
      rooms(w, F, s < 0 ? -L + bay + 1.9 : L - bay - 1.9 - pitch * 12, 13, pitch, i * 7);
      const m = s * (L - bay / 2);
      hangCell(k.art, once(k, 'stair', 60, 620, stair), F, m, H.foot + 0.4, 2.1, H.eave - H.foot - 1.6, 0.05); surround(plain, F, { u: m, w: 2.1, y0: H.foot + 0.4, y1: H.eave - 1.2 }, 0.3, 0, 0.18, CREAM);
      box(plain, F, s * (L - bay) - 0.5, s * (L - bay) + 0.5, H.foot, H.eave, 0, 0.36, 0xe0d2b8, false);
    } else rooms(w, F, -4.4, 3, 4.4, i * 5);
    for (const e of [-1, 1]) { const [p, q] = e < 0 ? [-h, -h + 0.9] : [h - 0.9, h]; quoin(plain, F, p, q, H.foot, H.eave - 0.8, 0, 0.16, 0xe4d8c0, 0xc4b296); }
    // the red parapet with the name, teeth under it, a cap
    box(plain, F, -h, h, H.eave - 0.7, H.eave - 0.2, 0, 0.34, CREAM);
    const n = Math.round(h * 2);
    for (let j = 0; j <= n; j++) { const u = -h + (j * h * 2) / n; box(plain, F, u - 0.16, u + 0.16, H.eave - 0.2, H.eave + 0.25, 0, 0.5, RED, false); }
    box(plain, F, -h - 0.4, h + 0.4, H.eave + 0.25, top, -0.7, 0.62, 0x86322c); box(plain, F, -h - 0.6, h + 0.6, top, top + 0.3, -0.9, 0.86, 0x6a2620); box(plain, F, -h - 0.5, h + 0.5, H.eave + 0.25, H.eave + 0.5, -0.6, 0.76, CREAM);
    if (s) { bulbs(k.lamp, F, [[-h, top + 0.38], [h, top + 0.38]], 0.8, 1.3, 0.08); raised(k, F, name(27.5, 2.35), -s * (bay / 2) + 0, H.eave + 0.75, 0.62, 0.3, 0xf6ecd6, 0x4a1c18); }
    yield 'boulder station hotel';
  }
  plain.flat(ring(T, -L, L, -Q, Q), H.eave + 0.3, true, 0xb6aea0);
  // the bay at the northeast end: a mansard with an arched hood on every side
  const M = T.at(-(L - bay / 2), 0);
  for (const G of four(M, bay / 2, Q)) {
    const e = G.yaw === M.yaw || Math.abs(Math.sin(G.yaw - M.yaw)) < 0.01 ? bay / 2 : Q;
    slope(w.seam, G, [[-e, top + 0.3, 0.3], [e, top + 0.3, 0.3]], [[-e + 1.1, top + 3.4, -0.9], [e - 1.1, top + 3.4, -0.9]], 0x7a4a40);
    plate(plain, G, [[1.25, top + 0.2], ...arc(0, top + 2, 1.25, 1.25, 0, Math.PI, 12), [-1.25, top + 0.2]], 0.4, CREAM, 1.2, 0x8a5a4c, false);
    hangCell(k.art, tallArch(k, 'mansard', 104, 3, 3), G, 0, top + 0.4, 1.8, 2.6, 0.44);
  }
  plain.flat(ring(M, -bay / 2 + 1, bay / 2 - 1, -Q + 1, Q - 1), top + 3.4, true, 0x6a4a40);
  k.metal.post(M.x, M.z, 0.05, top + 3.4, top + 8, 0x8a8a88, 6, 0.02);
  // the turrets at the corners and beside the bay: a corbel, a box of red, a green cap
  for (const [u, v] of [[L, Q], [L, -Q], [-L, Q], [-L, -Q], [-(L - bay), Q], [-(L - bay), -Q]] as const) {
    const F = T.at(u, v);
    const [x, z] = [F.x, F.z];
    for (const G of four(F, 0)) { sheetOf(plain, G, [-0.5, H.eave - 2.4, 0.5], [0.5, H.eave - 2.4, 0.5], [1.25, H.eave - 0.6, 1.25], [-1.25, H.eave - 0.6, 1.25], 0x7a3028); wall(plain, G, -1.25, 1.25, 1.25, 1.25, H.eave - 0.6, top + 1.7, 0x8e3a32); box(plain, G, -1.45, 1.45, top + 1.4, top + 1.7, 0.9, 1.45, CREAM); box(plain, G, -0.6, 0.6, H.eave + 0.4, top + 0.9, 1.25, 1.33, 0x7a2a24, false); }
    pyramid(w, F, 1.55, 0.05, top + 1.7, top + 4.6, GREEN, false);
    k.metal.post(x, z, 0.05, top + 4.5, top + 5.8, 0x5a6a66, 5, 0.015);
  }
  plantRoom(plain, ring(T, -L + bay + 2, L - 3, -Q + 3, Q - 3), H.eave + 0.3, 9, 41, () => true, T.yaw);
  flagpole(k, T, 6, 0, H.eave + 0.3, 11, 3.4);
  footprintColliders(b, ring(T, -L, L, -Q, Q), 0, top + 0.3);
  solid(b, M, -bay / 2, bay / 2, -Q, Q, top, top + 3.3);
  yield 'boulder station hotel top';
  // the lower house round its foot
  const low = plan(W.low);
  plain.flat(low, W.lower - 0.3, true, 0xcabfae);
  footprintColliders(b, low, 0, W.lower);
  const list = sides(low);
  for (let i = 0; i < 14; i++) stucco(w, list[i].F, list[i].l, i === 4 || i === 5 ? 5.2 : W.lower);
  { const { F, l } = list[4]; for (let i = 0; i < 9; i++) { const u = -l / 2 + 4 + (i * (l - 8)) / 8; box(plain, F, u - 2, u + 2, 2.1, 3.7, 0, 0.05, 0x4a3a34, false); for (let j = 0; j < 7; j++) box(plain, F, u - 2, u + 2, 2.2 + j * 0.22, 2.3 + j * 0.22, 0.03, 0.12, 0xa8785c); } }
  { const { F, l } = list[1]; for (const s of [-1, 0, 1]) { box(plain, F, s * 9 - 1.9, s * 9 + 1.9, 0, 3.6, 0, 0.06, 0x8a7a6a, false); for (let j = 0; j < 9; j++) box(plain, F, s * 9 - 1.9, s * 9 + 1.9, 0.1 + j * 0.39, 0.13 + j * 0.39, 0.06, 0.1, 0x5a4e44); hangCell(k.art, board(k, `dock${s}`, [`DOCK ${s + 2}`, 'SHUT. TRY MONDAY'], 200, 70), F, s * 9, 3.8, 2.2, 0.77, 0.08); } plantRoom(plain, low, W.lower - 0.3, 16, 77, (x, z) => { const [p, q] = [x - T.x, z - T.z]; const [c, s] = [Math.cos(T.yaw), Math.sin(T.yaw)]; return Math.abs(p * c - q * s) > L + 2 || Math.abs(p * s + q * c) > Q + 2.5; }, T.yaw); void l; }
  // the walk along the northwest, from the hotel to the car park
  for (const [i, n, boards] of [[9, 6, [[4, 'nw1', ['CASINO', 'ROUND THE FRONT']]]], [10, 3, []]] as const) { const { F, l } = list[i]; arcade(w, F, -l / 2 + 0.6, l / 2 - 0.6, 3.2, 3.6, n, boards as never); for (let j = 0; j < n; j++) hangCell(k.art, engine(k, j + i), F, -l / 2 + ((j + 0.5) * l) / n, 1.5, 1.75, 1.13, 0.1); }
  yield 'boulder station lower house';
}

/** The brick pavilion by the car park: three arched windows on a side under white hoods, a red cornice with teeth, a roof with a round hood. */
function* pavilion(w: Yard): Generator<string> {
  const { b, k, plain, brick } = w;
  const P = W.pavilion;
  const F = new Frame(X(P.x), Z(P.z), yawOf(P.out));
  const a = P.half;
  for (const G of four(F, a)) {
    wall(brick, G, -a, 0, a, 0, 0, P.top, 0x7a4238);
    for (const e of [-1, 1]) { const [p, q] = e < 0 ? [-a, -a + 0.7] : [a - 0.7, a]; quoin(plain, G, p, q, 0.6, P.top - 1, 0, 0.12, 0xe4d8c0, 0xb8a890, 0.8); }
    for (const u of [-2.6, 0, 2.6]) { hangCell(k.art, tallArch(k, 'pavilion', 104, 3, 3), G, u, 4.7, 1.7, 2.8, 0.05); surround(plain, G, { u, w: 1.7, y0: 5.4, y1: 7.5, arch: true }, 0.2, 0, 0.12, RED); surround(plain, G, { u, w: 2.4, y0: 6.3, y1: 7.85, arch: true }, 0.22, 0, 0.22, CREAM); box(plain, G, u - 1.05, u + 1.05, 4.52, 4.7, 0, 0.2, RED); }
    box(plain, G, -a, a, 4, 4.24, 0, 0.12, CREAM, false);
    box(plain, G, -a - 0.2, a + 0.2, P.top - 1, P.top - 0.7, 0, 0.24, RED); box(plain, G, -a - 0.5, a + 0.5, P.top - 0.22, P.top + 0.06, -0.3, 0.55, RED);
    for (let i = 0; i <= 20; i++) { const u = -a + (i * a) / 10; box(plain, G, u - 0.12, u + 0.12, P.top - 0.7, P.top - 0.22, 0, 0.42, RED); }
    const hood = arc(0, P.top + 1.5, 1.25, 1.25, 0, Math.PI, 12);
    plate(plain, G, [[1.25, P.top + 0.1], ...hood, [-1.25, P.top + 0.1]], -0.2, RED, 2.4, 0x8a5a4c, false); hangCell(k.art, tallArch(k, 'pavilionhood', 80, 3, 2), G, 0, P.top + 0.4, 1.7, 2.1, -0.16);
  }
  pyramid(w, F, a + 0.6, 1.6, P.top + 0.06, P.top + 4.2, METAL, true);
  plain.flat(ring(F, -1.6, 1.6, -1.6, 1.6), P.top + 4.2, true, 0x7a5a50);
  k.metal.post(F.x, F.z, 0.06, P.top + 4.2, P.top + 7, 0x3a4a48, 6, 0.02);
  solid(b, F, -a, a, -a, a, 0, P.top); solid(b, F, -3.4, 3.4, -3.4, 3.4, P.top, P.top + 3.6);
  yield 'boulder station pavilion';
}

// ---- the car park, the cinema

/** Four decks of cars behind bands of concrete, on the west side a gate of brick with the name over its arch. */
function* garage(w: Yard): Generator<string> {
  const { b, k, plain, brick } = w;
  const r = plan(W.garage);
  const top = 10.6;
  for (const [i, { F, l }] of sides(r).entries()) {
    const h = l / 2;
    wall(plain, F, -h, -1.5, h, -1.5, 0, top - 1, 0x2e2a28);
    for (const [y0, y1] of [[0, 0.9], [2.7, 4], [5.8, 7.1], [8.9, top]] as const) { box(plain, F, -h, h, y0, y1, -0.3, 0.06, 0xc4b6a0); box(plain, F, -h, h, y1 - 0.14, y1, -0.3, 0.14, 0xd8ccb6); if (y0) sheetOf(plain, F, [-h, y0 + 0.02, -1.5], [h, y0 + 0.02, -1.5], [h, y0 + 0.02, -0.3], [-h, y0 + 0.02, -0.3], 0x8a8076); }
    const n = Math.max(1, Math.round(l / 8.4));
    for (let j = 0; j <= n; j++) { const u = Math.max(-h + 0.35, Math.min(h - 0.35, -h + (j * l) / n)); box(plain, F, u - 0.35, u + 0.35, 0, top - 0.2, -0.5, 0.18, 0xd0c2aa); }
    // (a light on every second beam, seen from outside)
    if (l > 20) for (let j = 0; j < n; j++) for (const y of [2.5, 5.6, 8.7]) k.glow.box(...F.p(-h + ((j + 0.5) * l) / n, y, -0.9), 1.3, 0.06, 0.14, F.yaw, 0xffe8bc);
    if (i === 7) {
      const hole = { u: 0, w: 7, y0: 0, y1: 6.6, arch: true };
      pierced(brick, F.at(0, 1.2), -6.6, 6.6, 0, 11.4, [hole], 0, 0x9a6452, 1.2, 0x6a4236);
      for (const s of [-1, 1]) wall(brick, F.turn(s * 6.6, 0.6, s > 0 ? 1 : 3), -0.6, 0, 0.6, 0, 0, 11.4, 0x9a6452);
      const G = F.at(0, 1.2);
      surround(plain, G, hole, 0.6, 0, 0.25, CREAM); box(plain, G, -0.4, 0.4, 6.7, 7.5, 0, 0.4, CREAM);
      cornice(plain, G, -6.6, 6.6, 11, [[0.3, 0.2, RED], [0.35, 0.5, CREAM], [0.25, 0.7, RED]]);
      for (let j = 0; j < 9; j++) for (const y of [0.4, 1.6, 2.8, 4, 5.2, 7.8]) for (const s of [-1, 1]) if (j < 2 || y > 7) box(plain, G, s * (4.9 + j * 0.9 - (y > 7 ? 4.4 : 0)) - 0.36, s * (4.9 + j * 0.9 - (y > 7 ? 4.4 : 0)) + 0.36, y, y + 0.5, 0, 0.05, 0xb08a70, false);
      raised(k, G, name(10.8, 1.05), 0, 9.1, 0.02, 0.18, 0xf6ecd6, 0x5a3a2c);
      // the shutter is down, and says so
      box(plain, F, -3.5, 3.5, 0, 6.6, 0.06, 0.2, 0x5a544e, false); for (let j = 0; j < 16; j++) box(plain, F, -3.5, 3.5, 0.2 + j * 0.4, 0.26 + j * 0.4, 0.2, 0.26, 0x3e3a36);
      hangCell(k.art, board(k, 'full', ['FULL', 'PARK OUT FRONT LIKE EVERYBODY'], 300, 110), F, 0, 1.9, 4.8, 1.76, 0.3);
      solid(b, F, -6.6, 6.6, -0.5, 1.4, 0, 12);
    }
    if (i % 3 === 0) yield 'boulder station car park';
  }
  plain.flat(r, top - 1, true, 0xa8a298);
  footprintColliders(b, r, 0, top);
  // lamps on the top deck, the stairs' little houses
  for (const [x, z] of [[7850, -2352], [7872, -2328], [7894, -2304], [7916, -2280], [7938, -2262], [7880, -2372], [7908, -2342], [7936, -2312]]) { const [p, q] = [X(x), Z(z)]; k.metal.post(p, q, 0.09, top - 1, top + 5.4, 0x6a6660, 6); k.metal.box(p, top + 5.4, q, 1.6, 0.1, 0.3, 0.7, 0x4a4844); for (const s of [-0.6, 0.6]) k.lamp.box(p + s * 0.76, top + 5.32, q - s * 0.64, 0.44, 0.08, 0.3, 0.7, 0xffeccc); }
  for (const [x, z] of [[7893, -2385], [7965, -2296], [7920, -2252]]) { plain.box(X(x), top + 0.4, Z(z), 6, 2.8, 5, 0.73, STUCCO); plain.box(X(x), top + 1.9, Z(z), 6.5, 0.24, 5.5, 0.73, CREAM); b.collider(X(x) - 3, X(x) + 3, Z(z) - 3, Z(z) + 3, top - 1, top + 1.9); }
  yield 'boulder station top deck';
}

/** The cinema against the northeast corner: a higher box of stucco, its name and its posters to the east, the window for tickets under a roof. */
function* cinema(w: Yard): Generator<string> {
  const { b, k, plain } = w;
  const r = plan(W.cinema);
  const top = 13;
  for (const [i, { F, l }] of sides(r).entries()) stucco(w, F, l, top, i > 11 ? { from: 9.6, plain: true } : { c: 0xbc8058 });
  plain.flat(r, top - 0.35, true, 0xc6beb0);
  plantRoom(plain, r, top - 0.35, 9, 5);
  footprintColliders(b, r, 0, top);
  const { F, l } = sides(r)[5];
  raised(k, F, words('CINEMAS', SLAB_FONT, 13, 2.2, 0.1), 5, 8.8, 0.02, 0.3, 0xffe8c0, 0x6a3a28);
  { const n = arc(-6.6, 9.9, 2, 2, 0, Math.PI * 2, 22).slice(0, -1); plate(plain, F, n, 0.2, 0x7a1a18, 0.2, CREAM, false); raised(k, F, words('11', SLAB_FONT, 1.8, 2, 0.06), -6.6, 8.9, 0.22, 0.2, 0xffd27a, 0x6a3a28); bulbs(k.lamp, F, arc(-6.6, 9.9, 2.2, 2.2, 0, Math.PI * 2, 28), 0.24, 0.5, 0.07); }
  arcade(w, F, -l / 2 + 2, l / 2 - 2, 3.6, 3.7, 8, [], 1.5);
  const films = [['THE 3:10 IS LATE', '#8a4a1a'], ['STRANGERS ON A TRAY', '#2a3a6a'], ['CLOSELY WATCHED TUNAS', '#1a5a5a'], ['THE GREAT TRAIN NAP', '#6a1a2a'], ['UNSTOPPABLE HAIRBALL', '#5a2a6a'], ['TRAINSPITTING', '#3a5a1a']];
  for (const [i, u] of [-24, -20, -16, -4, 12, 16].entries()) {
    box(plain, F, u - 0.95, u + 0.95, 0.72, 3.3, 0, 0.1, 0x2a1a14);
    hangCell(k.art, once(k, `film${i}`, 88, 128, (g, x, y, dark) => {
      fill(g, dark ? '#fff0cc' : '#d0c8b4', 0, 0, x, y); const s = g.createLinearGradient(0, 0, 0, y); s.addColorStop(0, films[i][1]); s.addColorStop(1, '#100c10'); g.fillStyle = s; g.fillRect(4, 4, x - 8, y - 8);
      g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(x * (0.28 + (i % 3) * 0.22), y * 0.26, 11, 0, 7); g.fill(); loco(g, x / 2 + 3, y * 0.6, 0.34, '#0c0a0c', '#c8a050');
      g.fillStyle = '#0c090c'; g.beginPath(); g.arc(x * 0.24, y * 0.32, 7, 0, 7); g.fill(); for (const e of [-6, 1]) { g.beginPath(); g.moveTo(x * 0.24 + e, y * 0.31); g.lineTo(x * 0.24 + e + 2.5, y * 0.24); g.lineTo(x * 0.24 + e + 5, y * 0.31); g.fill(); }
      type(g, films[i][0], x / 2, y * 0.78, x * 0.78, y * 0.1, { color: '#fff4d8', font: SLAB }); type(g, 'STARTS WHEN IT STARTS', x / 2, y * 0.9, x * 0.6, y * 0.05, { color: '#d8c8a0' });
    }), F, u, 0.8, 1.7, 2.44, 0.12);
  }
  counter(w, F, 4, 5, { front: 0x7a1a1c, top: 0x2a2220, name: 'BOX OFFICE', sub: '11 SCREENS, ONE FILM ABOUT TRAINS', bg: '#5a1a16', catalog: 'bou-cinema', label: 'Cinemas 11 Box Office (Boulder Station)', hint: 'popcorn by the bucket, a ticket for row Z, licorice', y: 2.45, v: 0.4 });
  bench(w, F, -10, 0.9); bench(w, F, 21, 0.9);
  yield 'boulder station cinema';
}

// ---- the sign, the pool

/** The sign between the two west lots: a locomotive's front in green above and below the red board, a screen, a board with letters, white legs. */
function* sign(w: Yard): Generator<string> {
  const { b, k, plain } = w;
  const Q = W.sign;
  const A = new Frame(X(Q.x), Z(Q.z), yawOf([-Q.along[1], Q.along[0]]));
  const B = A.turn(0, 0, 2);
  const white = 0xe8e4da;
  for (const u of [-6.6, 0, 6.6]) { box(plain, A, u - 0.95, u + 0.95, 0, u ? 24.6 : 4.8, -0.5, 0.5, white); box(plain, A, u - 1.25, u + 1.25, 0, 1.1, -0.8, 0.8, BRICK); for (const y of [2, 3.2, 4.4, 20.6, 22]) if (u || y < 5) box(plain, A, u - 1, u + 1, y, y + 0.14, -0.56, 0.56, 0xc8c2b4); solid(b, A, u - 1.25, u + 1.25, -0.8, 0.8, 0, 4.6); }
  // the board with letters, the screen, the lattice over them
  box(plain, A, -10.1, 10.1, 4.7, 10.2, -0.7, 0.7, 0xd8d0ba); box(plain, A, -9.9, 9.9, 10.5, 19.6, -0.75, 0.75, 0x1c2220);
  for (const y of [19.9, 21.2]) box(plain, A, -5.7, 5.7, y, y + 0.2, -0.3, 0.3, white);
  for (let i = 0; i < 12; i++) k.metal.bar(A.p(-5.7 + i * 0.95, i % 2 ? 21.2 : 20.1, 0), A.p(-5.7 + (i + 1) * 0.95, i % 2 ? 20.1 : 21.2, 0), 0.14, TEAL);
  const screen = k.art.cell(400, 182, (g, x, y, dark) => {
    fill(g, '#0e1512', 0, 0, x, y); g.strokeStyle = '#c8a04a'; g.lineWidth = 3; g.strokeRect(9, 9, x - 18, y - 18); for (const s of [0, 1]) { const m = s ? x - 24 : 24; g.beginPath(); g.moveTo(m, 20); g.lineTo(m, y - 20); g.stroke(); g.beginPath(); g.arc(m, y / 2, 7, 0, 7); g.stroke(); }
    loco(g, x * 0.29, y * 0.68, 0.94, dark ? '#e05a2a' : '#7a3a1c', dark ? '#ffd27a' : '#b88a3c');
    for (const [i, t] of ['THE 9:15', 'TO BOULDER', 'HAS LEFT.', 'YOU MAY STAY.'].entries()) type(g, t, x * 0.72, y * (0.24 + i * 0.18), x * 0.4, y * 0.15, { color: dark ? '#f4f0dc' : '#8a9a90', font: SLAB });
  });
  const reader = k.art.cell(400, 108, (g, x, y, dark) => {
    fill(g, dark ? '#fff4d8' : '#efece2', 0, 0, x, y); for (let i = 1; i < 6; i++) fill(g, 'rgba(120,116,104,0.3)', 0, (i * y) / 5.4, x, 1);
    for (const [i, t] of ['CATS EAT FREE*', '*THEY ALWAYS HAVE', 'LOOSEST CABOOSE IN TOWN', 'MIND THE GAP'].entries()) type(g, t, x / 2, y * (0.17 + i * 0.225), x * 0.86, y * 0.17, { color: i % 3 ? '#c02a22' : '#1a1a1a', font: "900 100px 'Arial Black', Arial, sans-serif" });
  });
  const board: P2[] = [[-12.2, 25.4], [12.2, 25.4], [13, 26.2], [13, 28.3], [12.2, 29.1], [-12.2, 29.1], [-13, 28.3], [-13, 26.2]];
  const lower: P2[] = [[-9.4, 23.6], [9.4, 23.6], [11, 24.6], [9.4, 25.6], [-9.4, 25.6], [-11, 24.6]];
  const lamp: P2[] = [[-2.6, 29], [2.6, 29], [2.6, 30.4], [3.5, 31.4], [2.4, 33], [-2.4, 33], [-3.5, 31.4], [-2.6, 30.4]];
  const catcher: P2[] = [[-5, 23.8], [-4.2, 22.2], [0, 19.4], [4.2, 22.2], [5, 23.8]];
  plate(plain, A, board, 1, 0x7c2a24, 2, CREAM); plate(plain, A, lower, 0.9, 0x7c2a24, 1.8, CREAM); plate(plain, A, lamp, 0.6, TEAL, 1.2, CREAM); plate(plain, A, catcher, 0.6, TEAL, 1.2, CREAM);
  for (const F of [A, B]) {
    hangCell(k.art, screen, F, 0, 10.65, 19.4, 8.8, 0.8); hangCell(k.art, reader, F, 0, 4.85, 19.8, 5.2, 0.76);
    raised(k, F, name(24, 2.5), 0, 25.95, 1, 0.3, 0xf8f0dc, 0x3a1612);
    raised(k, F, words('HOTEL', SLAB_FONT, 7.4, 1.25, 0.06), -4.9, 23.98, 0.9, 0.22, 0xf8f0dc, 0x3a1612); raised(k, F, words('CASINO', SLAB_FONT, 8, 1.25, 0.06), 4.8, 23.98, 0.9, 0.22, 0xf8f0dc, 0x3a1612); k.lamp.box(...F.p(-0.2, 24.6, 1), 0.36, 0.36, 0.2, F.yaw, 0xf8f0dc);
    // lines of light: the lamp and the bell of the engine, the bars of its catcher
    const line = (r: readonly P2[], c = 0xe8d48a, t = 0.12): void => { for (let i = 1; i < r.length; i++) k.lamp.bar(F.p(r[i - 1][0], r[i - 1][1], 0.66), F.p(r[i][0], r[i][1], 0.66), t, c); };
    line([...lamp, lamp[0]]); line([...catcher, catcher[0]]); line(arc(0, 29.2, 1.7, 1.7, 0, Math.PI, 12)); line(arc(0, 30.9, 0.6, 0.9, 0, Math.PI, 8)); line([[-2.4, 31.8], [2.4, 31.8]]);
    for (let i = -4; i <= 4; i++) line([[i * 0.62, 23.2], [i * 0.98, 23.4 - (5 - Math.abs(i)) * 0.62]], 0xe8d48a, 0.09);
    for (const [r, v] of [[board, 1.06], [lower, 0.96]] as const) bulbs(k.lamp, F, [...r, r[0]], v, 0.8, 0.1, 0xffe6a8);
    yield 'boulder station sign';
  }
  solid(b, A, -10.1, 10.1, -0.8, 0.8, 4.6, 19.8); solid(b, A, -13, 13, -1.1, 1.1, 19.8, 33);
}

function* pools(w: Yard): Generator<string> {
  const { b, k, plain } = w;
  // (the deck between the hotel's end and the walk, inside a fence)
  const yard = plan([[7857.9, -2147.4], [7865.6, -2146.6], [7871.1, -2151.9], [7878.6, -2144.4], [7899.6, -2164.8], [7888.4, -2176.6], [7846.6, -2163]]);
  deck(b, yard, 0.03, '#d2b89a', '#b89c80', 2.4, UNDER_WATER);
  pool(b, 'the pool at Boulder Station', [smooth(plan(W.pool), 2)], { water: 0x5cc4d0, rim: 0xe6dcc8, y: 0.2 });
  const beds: [number, number, number, boolean][] = [[7868.4, -2161, 0.8, true], [7871.6, -2164.4, 0.8, false], [7875, -2167.8, 0.8, true], [7878.4, -2171, 0.8, false], [7892.4, -2164.6, -2.3, false], [7889.4, -2170.6, 2.4, true], [7864.6, -2157.6, 0.8, false]];
  loungers(w, beds.map(([x, z, yaw, s]) => [X(x), Z(z), yaw, s] as const), 0xe8dcc0, 0x8c342c);
  const { F } = sides(plan(W.low))[7];
  counter(w, F, 0.4, 4.4, { front: 0x8a5444, top: 0x2c2420, name: 'THE WATER TOWER', sub: 'FOR HOT ENGINES', bg: '#1d4a40', catalog: 'bou-pool', label: 'The Water Tower (Boulder Station)', hint: 'a frozen thing, a hose of lemonade, a bucket of ice', y: 2.4, v: 0.5 });
  pane(w, F, -2.4, 3.2, [2.5, 3.3], [0, 4.1], { c: GREEN });
  solid(b, F, -2.4, 3.2, 0, 2.5, 3.3, 4.2);
  const [, , , , q, r, t] = yard;
  const on = (a: P2, c: P2, s: number): P2 => [a[0] + (c[0] - a[0]) * s, a[1] + (c[1] - a[1]) * s];
  const o = { h: 1.6, gap: 0.2, bar: 0.03, c: IRON };
  fence(b, k.metal, [q, on(q, r, 0.36)], o); fence(b, k.metal, [on(q, r, 0.52), r, on(r, t, 0.72)], o); fence(b, k.metal, [on(r, t, 0.8), t], o);
  void plain;
  yield 'boulder station pool';
}

// ---- the ground

function* grounds(w: Yard, blocked: Blocked): Generator<string> {
  const { b, plain } = w;
  const [road, tile, walk, soil, mark] = [new Faces(), new Faces(), new Faces(), new Faces(), new Faces()];
  const d = (u0: number, u1: number, v0: number, v1: number): P2[] => ring(D, u0, u1, v0, v1);
  const e = (u0: number, u1: number, v0: number, v1: number): P2[] => ring(E, u0, u1, v0, v1);
  // the drive under the roof and past it, the drive before the drum
  for (const r of [d(-40, 56, 5.6, 24.2), d(-40, 56, 29.4, 36.6)]) road.flat(r, LOT_Y - 0.004, true, 0xffffff, 0.7);
  road.flat(e(-30, 27, 7.4, 16.6), LOT_Y - 0.002, true, 0xffffff, 0.7);
  road.mesh(b, overLot(b, '#4a4848', '#444242'), false);
  // red tile before the doors, the walks
  tile.flat(ring(S, -13, 13, 0, 4.4), 0.022, true, 0xffffff, 1.2); tile.flat(e(-6.4, 6.4, -2.8, 6.6), 0.022, true, 0xffffff, 1.2); tile.flat(d(-22.6, 22.6, 6.4, 23.6), LOT_Y + 0.004, true, 0xffffff, 2);
  tile.flat([[X(DOOR.x - DOOR.half), Z(DOOR.z - 4)], [X(DOOR.x + DOOR.half), Z(DOOR.z - 4)], [X(DOOR.x + DOOR.half), Z(DOOR.z)], [X(DOOR.x - DOOR.half), Z(DOOR.z)]], LOT_Y + 0.004, true, 0xffffff, 1.2); // (and through the wall)
  tile.mesh(b, overLot(b, '#8e5644', '#754536'), false);
  for (const r of [d(-23.6, 23.6, 24.2, 29.4), d(-23.6, -12.4, 0, 5.6), d(12.4, 56, 0, 5.6), e(6.4, 27, -6.4, 6.6), e(-30, -6.4, -6.4, 6.6)]) walk.flat(r, 0.018, true, 0xffffff, 1.6);
  const high = sides(plan(W.high));
  for (const [i, wide] of [[0, 4], [11, 4], [32, 4.4]] as const) { const { F, l } = high[i]; walk.flat(ring(F, -l / 2, l / 2, 0, wide), 0.016, true, 0xffffff, 1.6); }
  { const { F, l } = sides(plan(W.cinema))[5]; walk.flat(ring(F, -l / 2, l / 2, 0, 4.6), 0.016, true, 0xffffff, 1.6); }
  for (const i of [9, 10]) { const { F, l } = sides(plan(W.low))[i]; walk.flat(ring(F, -l / 2, l / 2, 0, 4.2), 0.02, true, 0xffffff, 1.6); }
  walk.mesh(b, overLot(b, '#b89c86', '#9e8472'), false);
  // beds of gravel with boulders: between the drive and the lot, along the drum's drive
  for (const r of [d(-40, -4.6, 36.6, 41.4), d(4.6, 56, 36.6, 41.4), e(-30, -5, 16.6, 20.2), e(5, 27, 16.6, 20.2)]) soil.flat(r, 0.014, true, 0xffffff, 3);
  soil.mesh(b, overLot(b, '#b09878', '#a48c6c'), false);
  // lines between the lanes, a walk for cats over them, kerbs painted red
  for (let i = 0; i < 10; i++) mark.flat(d(-2.6 + i * 0.56, -2.3 + i * 0.56, 29.6, 36.4), 0.006, true);
  for (let i = 0; i < 9; i++) mark.flat(e(-2.4 + i * 0.56, -2.1 + i * 0.56, 7.6, 16.4), 0.008, true);
  mark.mesh(b, overLot(b, '#e4dcc8', '#e4dcc8'), false);
  for (const [F, u0, u1, v] of [[D, -23.6, -3.4, 29.3], [D, 3.4, 23.6, 29.3], [D, 23.8, 56, 5.5], [E, -30, -3.4, 6.5], [E, 3.4, 27, 6.5]] as const) { box(plain, F, u0, u1, 0, 0.13, v, v + 0.2, 0x9a342c); solid(b, F, u0, u1, v, v + 0.2, 0, 0.13, false); }
  for (const [u, v] of [[-9, 26.2], [9, 26.2]] as const) bench(w, D, u, v);
  yield 'boulder station paving';
  const rows: number[] = POTS.flatMap(([x, z]) => [POTTED, x + O.x, z + O.z, 1.15]);
  for (const [x, z] of POTS) { plain.post(x, z, 0.26, 0, POT_RIM - 0.1, 0x3a2620, 12, 0.36); plain.post(x, z, 0.42, POT_RIM - 0.1, POT_RIM, 0x4a3028, 12, 0.42); b.collider(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0, POT_RIM); }
  const put = (F: Frame, kind: number, u: number, v: number, h: number): void => { const [x, z] = F.g(u, v); rows.push(kind, x + O.x, z + O.z, h); };
  // two round trees before the roof, brush and boulders in the gravel, high palms at the ends of it
  for (const s of [-1, 1]) { put(D, LEAF, s * 15.5, 38.8, 5); put(D, LEAF, s * 30, 38.6, 4.4); }
  for (let i = 0; i < 40; i++) { const u = -39 + i * 2.4; if (Math.abs(u) > 5.4) put(D, i % 7 === 3 ? HEDGE : SHRUB, u, 37.7 + (i % 3) * 1.2, i % 7 === 3 ? 1 : 0.55 + chance(i, 2, 4) * 0.5); }
  for (const [u, h] of [[-37, 13.4], [-22, 14.6], [22.4, 15.2], [37.6, 13.8], [51, 14.2]] as const) put(D, FAN, u, 40.2, h);
  for (let i = 0; i < 22; i++) { const u = -29 + i * 2.6; if (Math.abs(u) > 5.6 && u < 26) put(E, SHRUB, u, 17.6 + (i % 2) * 1.4, 0.6 + chance(i, 5, 4) * 0.5); }
  for (const [u, h] of [[-26, 8.6], [23.6, 9.4]] as const) put(E, FAN, u, 18.6, h);
  for (const [u, h] of [[9.6, 4.6], [-12, 4.4]] as const) put(E, LEAF, u, 18.6, h);
  // the northwest corner: date-like palms before the pavilion; the pool's palms
  for (const [x, z, h] of [[7911.6, -2183, 8.6], [7918, -2195, 9.2], [7899, -2172, 8], [7864.6, -2165.4, 8.2], [7884, -2178.4, 9], [7896.2, -2170.4, 7.4], [7859.4, -2160.6, 7.6]] as const) rows.push(FAN, x, z, h);
  for (let i = 0; i < 9; i++) rows.push(SHRUB, 7850 + i * 4.2, -2164.6 - i * 1.36, 0.7);
  // along the hotel's foot and the east side
  { const { F, l } = sides(plan(W.low))[4]; for (let i = 0; i < 9; i++) put(F, i % 3 === 1 ? FAN : SHRUB, -l / 2 + 4 + i * 6.2, 2.2, i % 3 === 1 ? 9 + (i % 2) : 0.9); }
  yield* plant(b, rows, O, blocked);
  for (const [u, v] of [[-27, 28.6], [27, 28.6], [-17.8, 4.6], [17.8, 4.6], [34, 5], [48, 5]] as const) lampPost(w, ...D.g(u, v), D.yaw, blocked);
  for (const u of [-24, -10.6, 10.6, 22]) lampPost(w, ...E.g(u, 5.6), E.yaw, blocked);
  { const { F, l } = high[32]; for (let i = 0; i < 6; i++) lampPost(w, ...F.g(-l / 2 + 44 + i * 13, 4), F.yaw, blocked); }
  for (const [x, z] of [[7893.5, -2163.4], [7910.2, -2179.4]] as const) lampPost(w, X(x), Z(z), 0.8, blocked);
  const at = (F: Frame, u: number, v: number, yaw: number): { x: number; y: number; z: number; yaw: number; pose: 'talk' } => { const [x, z] = F.g(u, v); return { x, y: 0, z, yaw: F.yaw + yaw, pose: 'talk' }; };
  standers(b, 'boulder-front', [at(D, -5.4, 4.6, 0.6), at(D, -4.6, 5, -2.2), at(D, 5.8, 3.9, -0.6), at(D, 10.8, 25.6, 2.8), at(E, 4.4, 2.2, 0.4), at(E, 5, 3, -2.4), at(E, -4.6, 1.4, 0.3), at(D, 31, 4.4, 2.6), at(D, 41, 4.2, 0.2)]);
  sitters(b, (q) => q.kind === 'lounger' || q.kind === 'chair' || q.kind === 'bench', (i) => i % 5 === 2);
  yield 'boulder station grounds';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Yard(b);
  const up: Uplight = { glow: 0xffc490, night: 0.36, y: 0, reach: 9 };
  yield* cover(w);
  yield* glassFront(w);
  yield* w.done(up);
  yield* drum(w);
  yield* casino(w);
  yield* gallery(w);
  yield* w.done(up);
  yield* hotel(w);
  yield* pavilion(w);
  yield* w.done({ glow: 0xffe4bc, night: 0.46, y: 5, reach: 30 });
  yield* garage(w);
  yield* cinema(w);
  yield* sign(w);
  yield* pools(w);
  yield* grounds(w, blocked);
  b.light(0xffcf8a, 7, 24, ...D.p(0, 4.2, 12), 0);
  yield* w.done(up);
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 1500, paving: null, estimate: { vertices: 390000, geometryMB: 18, canvasMB: 20 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
