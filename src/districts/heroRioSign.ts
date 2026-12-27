// The Rio's name in its own brush hand, and its two carnival signs: a fan of folded blades from teal over purple to copper, tubes of light across them, rods
// with bulbs, two crossed maracas, and a moving screen on two painted drums. Drawn after photographs; where they stand: heroRioPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Frame, Kit, box } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { std } from './heroParisKit.ts';
import * as R from './heroRioPlan.ts';
import { show } from './ledArt.ts';
import { led } from './ledBoards.ts';
import type { LedPage } from './ledBoards.ts';
import { hang, letterFace, placed, solidShape } from './signLetters.ts';

// ---- the name

/** The strokes of the name, on a sheet of 910 by 417: a brush's edge, round where it turns. */
const STROKES: readonly (readonly P2[])[] = [
  // the R's arm, its bowl, its leg and the long sweep under the name
  [
    [0, 226], [36, 200], [180, 140], [300, 116], [372, 120], [426, 146], [430, 196], [408, 226], [360, 262], [352, 272], [470, 250], [640, 232], [760, 236], [850, 252], [908, 286], [890, 344],
    [830, 322], [700, 300], [560, 304], [420, 326], [320, 342], [268, 334], [238, 304], [252, 270], [320, 218], [356, 188], [352, 170], [310, 170], [190, 206], [110, 238], [34, 278], [16, 262],
  ],
  // its stem
  [[186, 236], [204, 226], [222, 244], [206, 288], [150, 378], [112, 416], [86, 402], [82, 382], [130, 306]],
  // the i and its dot
  [[530, 80], [556, 68], [574, 84], [566, 120], [508, 202], [474, 220], [452, 196], [462, 170]],
  [[576, 40], [592, 14], [622, 2], [640, 8], [638, 28], [612, 56], [588, 62]],
];
/** The o, and the hole in it. */
const RING: readonly P2[] = [[724, 30], [742, 54], [800, 28], [842, 30], [862, 72], [848, 134], [780, 186], [690, 214], [616, 208], [582, 172], [586, 122], [630, 86], [690, 62]];
const HOLE: readonly P2[] = [[744, 80], [796, 80], [786, 104], [730, 138], [676, 156], [644, 152], [660, 128], [706, 100]];
const SHAPE = 910 / 417;

const drawName = (swell: number) => (g: CanvasRenderingContext2D, cw: number, ch: number): void => {
  const k = Math.min((cw - 4) / (912 + swell * 2), (ch - 4) / (420 + swell * 2));
  g.save();
  g.translate(cw / 2 - 455 * k, ch / 2 - 208 * k);
  g.scale(k, k);
  const loop = (pts: readonly P2[]): void => {
    const mid = (i: number): P2 => {
      const [a, c] = [pts[i % pts.length], pts[(i + 1) % pts.length]];
      return [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    };
    g.moveTo(...mid(0));
    for (let i = 1; i <= pts.length; i++) g.quadraticCurveTo(...pts[i % pts.length], ...mid(i));
    g.closePath();
  };
  g.lineJoin = 'round';
  g.lineWidth = swell * 2;
  for (const s of [...STROKES.map((p) => [p]), [RING, HOLE]]) {
    g.beginPath();
    s.forEach(loop);
    g.fill('evenodd');
    if (swell) g.stroke();
  }
  g.restore();
};

type Style = 'tower' | 'shaft' | 'porte' | 'road' | 'freeway';
interface Paint {
  face: THREE.Material;
  edge: THREE.Material;
  /** The lit rim that stands out behind the letters. */
  rim?: THREE.Material;
  deep: number;
}
const paints = new WeakMap<DistrictBuilder, Map<Style, Paint>>();
function paintOf(b: DistrictBuilder, s: Style): Paint {
  let all = paints.get(b);
  if (!all) paints.set(b, (all = new Map()));
  let p = all.get(s);
  if (p) return p;
  const edge = (color: number): THREE.Material => std(b, { color, roughness: 0.5, metalness: 0.4 });
  if (s === 'tower') p = { face: letterFace(b, { color: 0xf2f3f6, glow: 0xffffff, night: 0.88, day: 0.16 }), edge: edge(0x434a5c), deep: 0.5 };
  else if (s === 'shaft') p = { face: letterFace(b, { color: 0xc21f2b, glow: 0xffffff, night: 0.86, day: 0.02 }), edge: edge(0x8d1620), deep: 0.4 };
  else if (s === 'porte') p = { face: letterFace(b, { color: 0x322a30, glow: 0xff7a50, night: 0.1, day: 0 }), edge: edge(0x7a5a2a), rim: letterFace(b, { color: 0xd8432e, glow: 0xff3a20, night: 0.93, day: 0.5 }), deep: 0.3 };
  else if (s === 'road') p = { face: letterFace(b, { color: 0xd6dade, glow: 0xfff0d6, night: 0.9, day: 0.3, bulbs: 0.42 }), edge: edge(0x3b2a26), deep: 0.45 };
  else p = { face: letterFace(b, { color: 0xdde1e8, glow: 0xe4eaff, night: 0.66, day: 0.16 }), edge: edge(0x5a5f6c), deep: 0.4 };
  all.set(s, p);
  return p;
}

/** The name, `w` metres long, its middle at (x, y, z), its back there, looking `turn` about the upright. */
export function rioName(b: DistrictBuilder, x: number, y: number, z: number, turn: number, w: number, s: Style): void {
  const p = paintOf(b, s);
  const h = w / SHAPE;
  if (p.rim) hang(b, placed(solidShape('rio-name-rim', w * 1.035, h * 1.075, p.deep * 0.5, drawName(12)), x, y, z, turn), p.rim, p.edge);
  hang(b, placed(solidShape('rio-name', w, h, p.deep, drawName(0)), x, y, z, turn), p.face, p.edge);
}

// ---- the fan

/** A blade: the way it points (degrees from upright, clockwise), its length and width in metres, how far it stands out, its colour. */
type Blade = readonly [deg: number, r: number, w: number, out: number, c: number];
const TEAL = 0x1f93b8;
const ROAD_BLADES: readonly Blade[] = [
  [-3, 18, 4, 0.62, TEAL], [11, 17, 3.4, 0.5, 0x3450bc], [-20, 15, 3, 0.5, 0x2a4fc4], [20, 15.6, 2.6, 0.32, 0x3a3fa8], [30, 15.2, 3.6, 0.72, 0x7b3aa4], [44, 14.2, 3.4, 0.56, 0xa2408f],
  [-38, 12.4, 3.2, 0.62, 0x86308c], [57, 13.4, 3.4, 0.74, 0x7d2d70], [-57, 10.6, 2.9, 0.44, 0x741f55], [69, 12.6, 2.6, 0.4, 0x652348], [-76, 10.4, 3.4, 0.7, 0xc07a48], [82, 11.8, 3.2, 0.66, 0xcb8a56],
  [94, 11, 2.2, 0.36, 0x9b5a34], [-91, 9.6, 2, 0.4, 0x9b5a34],
];
const BLUE = 0x2f57c8;
const RED = 0xc23b3b;
const FREEWAY_BLADES: readonly Blade[] = [
  [0, 18, 4.4, 0.7, BLUE], [16, 17, 3.8, 0.5, RED], [-16, 17, 3.8, 0.5, 0x3f74dc], [32, 15.6, 3.8, 0.66, 0x3f74dc], [-32, 15.6, 3.8, 0.66, RED], [49, 14, 3.4, 0.5, BLUE], [-49, 14, 3.4, 0.5, BLUE],
  [66, 12.6, 3, 0.62, RED], [-66, 12.6, 3, 0.62, 0x3f74dc],
];
/** Rods with bulbs: the way they point, from where to where. */
const ROADS_RODS: readonly (readonly [number, number, number])[] = [[-13, 9, 18.6], [6, 11, 21.4], [13, 15, 20.2], [21, 9, 20.4], [37, 10, 19], [47, 12, 15.8], [54, 14, 17], [-31, 8, 17.4], [-47, 7, 13.4], [-2, 10, 14.4]];

const shade = (c: number, k: number): number => new THREE.Color(c).multiplyScalar(k).getHex();
const pale = (c: number): number => new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.45).getHex();

export interface Lots {
  /** Painted metal, bulbs that burn by day too, tubes that come on at dusk. */
  body: Faces;
  bulb: Faces;
  tube: Faces;
}

/** One blade from the point (0, y0) of the frame, folded along its middle, the same on both sides; `s` is the size of the whole fan. */
export function blade(o: Lots, F: Frame, y0: number, s: number, [deg, r, w, out, c]: Blade): void {
  const a = (deg * Math.PI) / 180;
  const [sin, cos] = [Math.sin(a), Math.cos(a)];
  /** `t` metres out along it, `k` metres to its right. */
  const at = (t: number, k: number, v: number): P3 => F.p((sin * t + cos * k) * s, y0 + (cos * t - sin * k) * s, v * s);
  const [n0, n1] = [2.2, r];
  const wide = (t: number): number => (w / 2) * (0.16 + (0.84 * (t - n0)) / (n1 - n0));
  const tip = deg < 0 ? [n1 * 0.96, n1, n1 * 0.99] : [n1 * 0.99, n1, n1 * 0.96];
  for (const v of [1, -1]) {
    const [edge, fold] = [out * v, (out + 0.42) * v];
    const left = [at(n0, -wide(n0), edge), at(n0, 0, fold), at(tip[1], 0, fold), at(tip[0], -w / 2, edge)] as const;
    const right = [at(n0, 0, fold), at(n0, wide(n0), edge), at(tip[2], w / 2, edge), at(tip[1], 0, fold)] as const;
    for (const [q, k] of [[left, 1], [right, 0.72]] as const) {
      if (v > 0) o.body.quad(q[0], q[1], q[2], q[3], shade(c, k));
      else o.body.quad(q[1], q[0], q[3], q[2], shade(c, 1.72 - k));
    }
    // the tubes across it
    const lines = Math.max(4, Math.round((n1 - n0) / 1.5));
    for (let i = 1; i <= lines; i++) {
      const t = n0 + ((n1 * 0.95 - n0) * i) / lines;
      const h = 0.035 / s;
      const [x, e, f] = [wide(t) * 0.94, (out + 0.05) * v, (out + 0.46) * v];
      for (const [k0, v0, k1, v1] of [[-x, e, 0, f], [0, f, x, e]] as const) {
        const q = [at(t - h, k0, v0), at(t - h, k1, v1), at(t + h, k1, v1), at(t + h, k0, v0)] as const;
        if (v > 0) o.tube.quad(...q, pale(c));
        else o.tube.quad(q[1], q[0], q[3], q[2], pale(c));
      }
    }
  }
  // its rim, from one side to the other
  const rim = (p: readonly [number, number], q: readonly [number, number]): void => o.body.quad(at(p[0], p[1], -out), at(p[0], p[1], out), at(q[0], q[1], out), at(q[0], q[1], -out), shade(c, 0.6));
  rim([tip[0], -w / 2], [n0, -wide(n0)]);
  rim([n0, wide(n0)], [tip[2], w / 2]);
  rim([tip[2], w / 2], [tip[1], 0]);
  rim([tip[1], 0], [tip[0], -w / 2]);
}

/** Bulbs along a line of the frame's u and y, seen from both sides: flat squares, `v` out. */
export function studs(f: Faces, F: Frame, p: P2, q: P2, v: number, step: number, r: number, c: number): void {
  const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
  for (let i = 0; i < n; i++) {
    const [u, y] = [p[0] + ((q[0] - p[0]) * (i + 0.5)) / n, p[1] + ((q[1] - p[1]) * (i + 0.5)) / n];
    f.quad(F.p(u - r, y - r, v), F.p(u + r, y - r, v), F.p(u + r, y + r, v), F.p(u - r, y + r, v), c);
    f.quad(F.p(u + r, y - r, -v), F.p(u - r, y - r, -v), F.p(u - r, y + r, -v), F.p(u + r, y + r, -v), c);
  }
}

/** A maraca: its head an egg of coloured bands round the axis that leans `a` from upright, its handle below. */
function maraca(f: Faces, F: Frame, u: number, y: number, v: number, a: number, s: number): void {
  const [sin, cos] = [Math.sin(a), Math.cos(a)];
  const COLOURS = [0xcf4634, 0xe7d8b0, 0x1d8f86, 0xd8a94e, 0x1d8f86, 0xe7d8b0, 0xcf4634, 0xd8a94e];
  const n = 12;
  const rows = 8;
  const at = (t: number, r: number, k: number): P3 => {
    const w = (k / n) * Math.PI * 2;
    return F.p(u + sin * t * s + cos * Math.cos(w) * r * s, y + cos * t * s - sin * Math.cos(w) * r * s, v + Math.sin(w) * r * s);
  };
  const ring = (j: number): readonly [number, number] => {
    const e = (j / rows) * Math.PI;
    return [-Math.cos(e) * 1.75, Math.sin(e) * 1.35];
  };
  for (let j = 0; j < rows; j++) {
    const [[t0, r0], [t1, r1]] = [ring(j), ring(j + 1)];
    for (let k = 0; k < n; k++) {
      const c = COLOURS[j];
      if (r1 < 0.01) f.tri(at(t0, r0, k + 1), at(t0, r0, k), at(t1, 0, k), c);
      else if (r0 < 0.01) f.tri(at(t0, 0, k), at(t1, r1, k), at(t1, r1, k + 1), c);
      else if (j === 1 || j === 6) f.quad(at(t0, r0, k + 1), at(t0, r0, k), at(t1, r1, k), at(t1, r1, k + 1), c);
      else {
        // teeth of the next band's colour run into this one
        const [p, q, m] = [at(t0, r0, k + 1), at(t0, r0, k), at(t1, r1, k + 0.5)];
        f.tri(p, q, m, c);
        f.tri(m, q, at(t1, r1, k), COLOURS[j + 1]);
        f.tri(p, m, at(t1, r1, k + 1), COLOURS[j + 1]);
      }
    }
  }
  f.bar(at(-1.6, 0, 0), at(-5, 0, 0), 0.62 * s, 0xc9a06a);
  f.bar(at(-4.9, 0, 0), at(-5.5, 0, 0), 0.85 * s, 0xd8b076);
}

/** A round drum of twelve sides, gold, with a band of red and teal teeth, narrower at its foot. */
function drum(f: Faces, x: number, z: number, h: number, r: number): void {
  const n = 12;
  const at = (i: number, y: number, k = 1): P3 => [x + Math.cos((i / n) * Math.PI * 2) * r * k, y, z + Math.sin((i / n) * Math.PI * 2) * r * k];
  const wall = (y0: number, y1: number, c: number, k0 = 1, k1 = 1): void => {
    for (let i = 0; i < n; i++) f.quad(at(i + 1, y0, k0), at(i, y0, k0), at(i, y1, k1), at(i + 1, y1, k1), i % 2 ? c : shade(c, 0.86));
  };
  const [a, c] = [h * 0.38, h * 0.68];
  wall(0, a, 0xcfa24c, 0.78, 1);
  wall(c, h, 0xd9b05a);
  for (let i = 0; i < n * 2; i++) {
    const [p, m, q] = [i / 2, i / 2 + 0.25, i / 2 + 0.5];
    f.tri(at(q, a, 1.01), at(p, a, 1.01), at(m, c, 1.01), 0x1f8f96);
    f.tri(at(m, c, 1.01), at(p, a, 1.01), at(p, c, 1.01), 0xb93432);
    f.tri(at(q, a, 1.01), at(m, c, 1.01), at(q, c, 1.01), 0xb93432);
    f.quad(at(m + 0.02, c, 1.03), at(m - 0.02, c, 1.03), at(p - 0.02, a, 1.03), at(p + 0.02, a, 1.03), 0xf4ecd8);
    f.quad(at(q - 0.02, a, 1.03), at(q + 0.02, a, 1.03), at(m + 0.02, c, 1.03), at(m - 0.02, c, 1.03), 0xf4ecd8);
  }
  for (const y of [a, c]) wall(y - 0.09, y + 0.09, 0xe8c778, 1.04, 1.04);
}

/** The fan's own page on the screen: rays in its colours and the name. */
const carnival: LedPage = {
  move: 'rays',
  change: 'iris',
  paint: (g, w, h) => {
    g.fillStyle = '#2a0a4a';
    g.fillRect(0, 0, w, h);
    const COLOURS = ['#c07a48', '#741f55', '#a2408f', '#7b3aa4', '#3450bc', '#1f93b8', '#3450bc', '#7b3aa4', '#a2408f', '#741f55', '#c07a48'];
    COLOURS.forEach((c, i) => {
      const a = (n: number): number => Math.PI + ((n + 0.06) / COLOURS.length) * Math.PI;
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(w / 2, h * 1.05);
      g.arc(w / 2, h * 1.05, w * 0.7, a(i), a(i + 0.88));
      g.fill();
    });
    g.fillStyle = 'rgba(20,4,40,0.45)';
    g.fillRect(0, h * 0.24, w, h * 0.56);
    g.save();
    g.translate(w * 0.2, h * 0.2);
    g.fillStyle = '#ffffff';
    drawName(0)(g, w * 0.6, h * 0.62);
    g.restore();
  },
};
const pages: readonly LedPage[] = [
  carnival,
  show({ bg: ['#7a1236', '#2a0622'], art: 'bloom', ink: '#ff9a5a', head: ['NEW ROOMS', 'NEW RIO'], sub: 'ALL SUITES, ALL DAY', move: 'drift', change: 'wipe' }),
  show({ bg: ['#0c4a86', '#051636'], head: ['CANTEEN', 'FOOD HALL'], sub: 'SIX KITCHENS UNDER ONE ROOF', move: 'flow', change: 'push' }),
  show({ bg: ['#3a1170', '#0d0424'], art: 'fountain', ink: '#ffd86a', head: ['MAGIC', 'AND COMEDY'], sub: 'EVERY NIGHT AT THE RIO', move: 'sparkle', change: 'blinds' }),
];

/** Both signs. The paints are the caller's: they are the towers' too. */
export function* rioSigns(b: DistrictBuilder, tube: Faces): Generator<string> {
  const k = Kit.of(b, 'block');
  const O = R.RIO.origin;
  for (const [name, S] of Object.entries(R.SIGNS)) {
    const road = name === 'road';
    const F = new Frame(S.x - O.x, S.z - O.z, S.yaw);
    const [w, h] = S.screen;
    const deep = 1.1;
    const [y0, y1] = [S.legs, S.legs + h];
    const o: Lots = { body: k.plain, bulb: k.glow, tube };
    // ---- the legs
    if (road) for (const s of [-1, 1]) drum(k.plain, ...F.g(s * S.leg, 0), y0, 1.55);
    else for (const u of [-S.leg, 0, S.leg]) k.metal.post(...F.g(u, 0), 0.62, 0, y0, 0x24262c, 12);
    for (const u of road ? [-S.leg, S.leg] : [-S.leg, 0, S.leg]) {
      const [x, z] = F.g(u, 0);
      const r = road ? 1.45 : 0.6;
      b.collider(x - r, x + r, z - r, z + r, 0, y0, true);
    }
    // ---- the screen in its case
    box(k.metal, F, -w / 2 - 0.3, w / 2 + 0.3, y0 - 0.3, y1 + 0.3, -deep, deep, road ? 0xb99a5a : 0x2a2c34);
    if (road) for (let i = 1; i < 8; i++) for (const s of [-1, 1]) box(k.metal, F, s * (w / 2 + 0.31) - 0.02, s * (w / 2 + 0.31) + 0.02, y0 + (h * i) / 8 - 0.03, y0 + (h * i) / 8 + 0.03, -deep + 0.1, deep - 0.1, 0x6f5a2e);
    const screen = led(b, { w, h, px: 38, pages, hold: road ? 7 : 8 });
    for (const s of [1, -1]) screen.face(...F.p(0, (y0 + y1) / 2, s * (deep + 0.03)), S.yaw + (s < 0 ? Math.PI : 0));
    studs(k.glow, F, [-w / 2 - 0.15, y1 + 0.14], [w / 2 + 0.15, y1 + 0.14], deep + 0.02, 0.55, 0.06, 0xffdca0);
    studs(k.glow, F, [-w / 2 - 0.15, y0 - 0.14], [w / 2 + 0.15, y0 - 0.14], deep + 0.02, 0.55, 0.06, 0xffdca0);
    b.collider(...spanOf(F, w / 2, deep), y0 - 0.3, y1 + 0.3, true);
    yield `sign ${name} screen`;

    // ---- the fan
    const f = S.fan;
    const root = y1 + 0.5;
    for (const d of road ? ROAD_BLADES : FREEWAY_BLADES) blade(o, F, root, f, d);
    yield `sign ${name} fan`;
    if (road) {
      for (const [deg, r0, r1] of ROADS_RODS) {
        const a = (deg * Math.PI) / 180;
        const [p, q] = [r0, r1].map((r): P2 => [Math.sin(a) * r * f, root + Math.cos(a) * r * f]);
        for (const s of [1, -1]) k.plain.bar(F.p(p[0], p[1], s * 1.2), F.p(q[0], q[1], s * 1.2), 0.24, 0x2e2428);
        studs(k.glow, F, p, q, 1.34, 0.7, 0.07, 0xffe0a8);
      }
      // the bowed rods to either side, and the gold ribbons under them
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const gold = i > 2;
          const line = Array.from({ length: 8 }, (_, n): P2 => {
            const t = n / 7;
            return [s * (2.6 + t * (gold ? 6.2 - i * 0.5 : 9.4 - i * 0.3)), root + (gold ? 0.6 + (i - 3) * 0.7 + Math.sin(t * 2.6) * 1.9 : 2.2 + i * 0.62 + Math.sin(t * 1.9) * 2.1 - t * 0.6)];
          });
          for (let n = 1; n < line.length; n++) for (const v of [1, -1]) k.metal.bar(F.p(...line[n - 1], v * (gold ? 1.1 : 0.9)), F.p(...line[n], v * (gold ? 1.1 : 0.9)), gold ? 0.42 : 0.17, gold ? 0xe2cc8a : 0x2e2428);
        }
      }
      for (const v of [1, -1]) {
        maraca(k.plain, F, -1.9, root + 4.2, v * 1.5, -0.3, 0.95);
        maraca(k.plain, F, 1.1, root + 3.7, v * 1.9, 0.34, 0.95);
        // the gold loop between them and the name
        const loop = Array.from({ length: 15 }, (_, n): P2 => {
          const t = (n / 14) * Math.PI * 2;
          return [0.2 + Math.sin(t) * 1.9 + n * 0.09, root + 6.7 + Math.sin(t * 2) * 0.8 + n * 0.05];
        });
        for (let n = 1; n < loop.length; n++) k.metal.bar(F.p(...loop[n - 1], v * 1.5), F.p(...loop[n], v * 1.5), 0.24, 0xe6d7a4);
      }
    }
    const long = road ? 12.6 : 9;
    for (const s of [1, -1]) {
      const [x, y, z] = F.p(s * (road ? -0.9 : 0), root + (road ? 9.7 : 6.4), s * (road ? 1.75 : 1.3));
      rioName(b, x, y, z, S.yaw + (s < 0 ? Math.PI : 0), long, road ? 'road' : 'freeway');
    }
    if (road) for (const s of [1, -1]) b.light(0xffc89a, 16, 26, ...F.p(0, root + 4, s * 7), 0);
    yield `sign ${name} name`;
  }
}

/** The square round a turned case, for its collider. */
function spanOf(F: Frame, half: number, deep: number): [number, number, number, number] {
  const c = [F.g(-half, -deep), F.g(half, -deep), F.g(half, deep), F.g(-half, deep)];
  const [xs, zs] = [c.map((p) => p[0]), c.map((p) => p[1])];
  return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
}
