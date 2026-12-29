// Luke Combs' Category 10, the three-floor honky-tonk in the Flamingo's north corner at the mouth of the LINQ Promenade, open since October 15, 2026.
// Navy front after photographs of the opening day: a moving ribbon round the corner, a bent screen on the corner itself, two floors of tall windows, the
// roof terrace under blue sails, and on the Promenade the Hurricane Bar's window, which sells. All pictures on it are our own.
//
// Where the street door is, how wide, how high and at what floor height: CATEGORY10_DOOR in heroCategory10Facts.ts, a real opening in this front with
// two shut leaves in it for now.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Pile, glowing, solid } from './heroNynyKit.ts';
import { finishLeds, led } from './ledBoards.ts';
import type { Ctx, LedPage } from './ledBoards.ts';
import { ART, type } from './ledArt.ts';
import { promenadeSide } from './heroCategory10Promenade.ts';
import { hang, letterFace, placed, solidWords } from './signLetters.ts';
import { mat, picture } from './mandalayHeroKit.ts';
import { CATEGORY10_DOOR, CORNER, EAST, HURRICANE_BAR, INNER, SOUTH, WALK } from './heroCategory10Facts.ts';
import type { Pt } from './heroCategory10Facts.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

const TOP = 12;
const RIBBON = [9.35, 11.95] as const;
const SCREEN = [4.95, 9.1] as const;

/** One wall seen from outside: `s` metres from its left end, `y` up, `out` in front of it. */
class Side {
  readonly len: number;
  readonly turn: number;
  private readonly u: Pt;
  private readonly n: Pt;
  private readonly left: Pt;
  constructor(left: Pt, right: Pt) {
    this.left = left;
    this.len = Math.hypot(right[0] - left[0], right[1] - left[1]);
    this.u = [(right[0] - left[0]) / this.len, (right[1] - left[1]) / this.len];
    this.n = [-this.u[1], this.u[0]];
    this.turn = Math.atan2(this.n[0], this.n[1]);
  }
  at(s: number, y: number, out: number): [number, number, number] {
    return [this.left[0] + this.u[0] * s + this.n[0] * out, y, this.left[1] + this.u[1] * s + this.n[1] * out];
  }
}

const NAVY = '#0f2c5c';
const GOLD = '#e9b949';
const CYAN = '#6fe6ff';
const BLOCK = "900 #px 'Arial Narrow', Impact, 'Arial Black', sans-serif";
const SCRIPT = "italic 700 #px 'Segoe Script', 'Brush Script MT', cursive";

/** The mottled blue the house prints everything on. */
function ground(g: Ctx, w: number, h: number, seed = 7): void {
  const f = g.createLinearGradient(0, 0, w, h);
  f.addColorStop(0, '#0f3a7c');
  f.addColorStop(0.5, '#14509c');
  f.addColorStop(1, '#0c2f68');
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
  let r = seed;
  const n = (w * h) / 90;
  for (let i = 0; i < n; i++) {
    r = (r * 16807) % 2147483647;
    g.fillStyle = r % 2 ? 'rgba(130,190,240,0.13)' : 'rgba(4,14,40,0.2)';
    g.fillRect(r % w, (r >> 8) % h, 1 + (r % 3), 1 + ((r >> 4) % 2));
  }
}

/** CATEGORY in white with a gold 10 whose nought is a storm's eye, `px` high, its middle at (x, y). Gives its width. */
function logo(g: Ctx, x: number, y: number, px: number): number {
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.font = BLOCK.replace('#', String(Math.round(px)));
  const word = g.measureText('CATEGORY').width;
  const one = g.measureText('1').width;
  const eye = px * 0.52;
  const wide = word + px * 0.22 + one + eye * 1.5;
  let at = x - wide / 2;
  g.fillStyle = '#ffffff';
  g.fillText('CATEGORY', at, y);
  at += word + px * 0.22;
  ten(g, at, y, px, one);
  return wide;
}

function ten(g: Ctx, x: number, y: number, px: number, one: number): void {
  g.fillStyle = GOLD;
  g.font = BLOCK.replace('#', String(Math.round(px)));
  g.fillText('1', x, y);
  const cx = x + one + px * 0.42;
  const cy = y - px * 0.03;
  g.beginPath();
  g.ellipse(cx, cy, px * 0.43, px * 0.36, 0, 0, Math.PI * 2);
  g.ellipse(cx, cy, px * 0.16, px * 0.13, 0, 0, Math.PI * 2, true);
  g.fill();
  // the two arms of the storm
  g.strokeStyle = NAVY;
  g.lineWidth = px * 0.05;
  for (const a of [0.4, 0.4 + Math.PI]) {
    g.beginPath();
    g.arc(cx + Math.cos(a) * px * 0.1, cy + Math.sin(a) * px * 0.08, px * 0.26, a, a + 1.5);
    g.stroke();
  }
}

function script(g: Ctx, text: string, x: number, y: number, max: number, px: number, color = CYAN): void {
  g.save();
  g.shadowColor = '#22b8ff';
  g.shadowBlur = px * 0.3;
  type(g, text, x, y, max, px, SCRIPT, color);
  g.restore();
}

function bolt(g: Ctx, x: number, y: number, s: number, color: string): void {
  g.fillStyle = color;
  g.beginPath();
  for (const [dx, dy] of [[0.1, -0.5], [-0.24, 0.06], [-0.02, 0.06], [-0.12, 0.5], [0.24, -0.1], [0.03, -0.1]]) g.lineTo(x + dx * s, y + dy * s);
  g.closePath();
  g.fill();
}

function guitar(g: Ctx, x: number, y: number, s: number, color: string, lean: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(lean);
  ART.guitar(g, s, color);
  g.restore();
}

const page = (paint: LedPage['paint'], move: LedPage['move'], change: LedPage['change']): LedPage => ({ paint, move, change });

const ribbonPages: LedPage[] = [
  page((g, w, h) => {
    ground(g, w, h);
    script(g, 'Luke Combs’', w * 0.2, h * 0.5, w * 0.3, h * 0.62);
    logo(g, w * 0.62, h * 0.54, h * 0.74);
    bolt(g, w * 0.94, h * 0.5, h * 0.8, CYAN);
  }, 'flow', 'push'),
  page((g, w, h) => {
    ground(g, w, h, 11);
    guitar(g, w * 0.12, h * 0.5, h * 1.5, GOLD, 1.2);
    type(g, 'LIVE COUNTRY MUSIC', w * 0.56, h * 0.54, w * 0.62, h * 0.7, BLOCK, '#ffffff');
    bolt(g, w * 0.94, h * 0.5, h * 0.8, CYAN);
  }, 'flow', 'wipe'),
  page((g, w, h) => {
    ground(g, w, h, 23);
    script(g, 'The Eye', w * 0.2, h * 0.5, w * 0.24, h * 0.62);
    type(g, 'ROOFTOP BAR', w * 0.62, h * 0.54, w * 0.5, h * 0.7, BLOCK, GOLD);
  }, 'flow', 'blinds'),
];

/** Rays from a stage, for the corner screen. */
const stage = (g: Ctx, w: number, h: number, a: string, c: string): void => {
  const f = g.createLinearGradient(0, 0, 0, h);
  f.addColorStop(0, a);
  f.addColorStop(1, '#070918');
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
  g.fillStyle = c;
  for (let i = 0; i < 9; i++) {
    const x = (w * (i + 0.5)) / 9;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + (i - 4) * w * 0.04 - w * 0.035, h * 0.86);
    g.lineTo(x + (i - 4) * w * 0.04 + w * 0.035, h * 0.86);
    g.fill();
  }
  // hats and hands in front of the stage
  g.fillStyle = '#04050c';
  for (let i = 0; i < 40; i++) {
    const x = (w * (i + 0.5)) / 40;
    const y = h * (0.9 + 0.035 * Math.sin(i * 2.7));
    const r = h * 0.045;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    if (i % 4 === 1) g.fillRect(x - r * 2, y - r * 0.6, r * 4, r * 0.4);
    g.fillRect(x - r * 1.5, y + r * 0.7, r * 3, h);
  }
};
const screenPages: LedPage[] = [
  page((g, w, h) => {
    stage(g, w, h, '#1c1c6a', 'rgba(120,90,230,0.2)');
    logo(g, w * 0.5, h * 0.36, h * 0.24);
    type(g, 'THREE FLOORS. TWO STAGES.', w * 0.5, h * 0.62, w * 0.8, h * 0.13, BLOCK, CYAN);
  }, 'rays', 'doors'),
  page((g, w, h) => {
    stage(g, w, h, '#5a2410', 'rgba(255,160,60,0.18)');
    guitar(g, w * 0.2, h * 0.42, h * 0.7, GOLD, 0.5);
    type(g, 'LINE DANCING', w * 0.63, h * 0.32, w * 0.6, h * 0.24, BLOCK, '#ffffff');
    type(g, 'AND LIVE BANDS', w * 0.63, h * 0.58, w * 0.6, h * 0.17, BLOCK, GOLD);
  }, 'sparkle', 'blocks'),
  page((g, w, h) => {
    ground(g, w, h, 31);
    g.save();
    g.translate(w * 0.2, h * 0.5);
    ART.cocktail(g, h * 0.7, CYAN);
    g.restore();
    type(g, 'HURRICANE BAR', w * 0.63, h * 0.36, w * 0.6, h * 0.24, BLOCK, '#ffffff');
    type(g, 'DRINKS TO GO, ON THE PROMENADE', w * 0.63, h * 0.62, w * 0.6, h * 0.12, BLOCK, GOLD);
  }, 'drift', 'iris'),
];

/** The two floors behind the glass: bars with bottles, lamps, tables and beams. `night`: only what gives light. */
function rooms(g: Ctx, w: number, h: number, night: boolean): void {
  let r = 5;
  const rnd = (): number => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const [i, top] of [0, h * 0.47].entries()) {
    const tall = i ? h * 0.53 : h * 0.47;
    const f = g.createLinearGradient(0, top, 0, top + tall);
    f.addColorStop(0, night ? (i ? '#3a1a12' : '#07343a') : '#1b2a3c');
    f.addColorStop(1, night ? (i ? '#6e3420' : '#0e5a5e') : '#33485e');
    g.fillStyle = f;
    g.fillRect(0, top, w, tall);
    for (let k = 0; k < 9; k++) {
      const x = (w * (k + 0.5)) / 9;
      g.fillStyle = night ? '#ffd58a' : '#c9b88e';
      g.beginPath();
      g.arc(x, top + tall * 0.2, h * 0.014, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = night ? 'rgba(255,200,120,0.12)' : 'rgba(255,255,255,0.04)';
      g.beginPath();
      g.moveTo(x, top + tall * 0.2);
      g.lineTo(x - w * 0.045, top + tall * 0.86);
      g.lineTo(x + w * 0.045, top + tall * 0.86);
      g.fill();
    }
    // the bar at the back with its bottles, and stools before it
    g.fillStyle = night ? '#2a1710' : '#3a2a22';
    g.fillRect(w * 0.12, top + tall * 0.6, w * 0.5, tall * 0.2);
    for (let k = 0; k < 70; k++) {
      g.fillStyle = ['#e8a23c', '#4fc3d8', '#d85a3a', '#e8e0c0', '#5aa85a'][Math.floor(rnd() * 5)];
      g.globalAlpha = night ? 0.8 : 0.5;
      g.fillRect(w * (0.13 + rnd() * 0.48), top + tall * (rnd() < 0.5 ? 0.4 : 0.5), w * 0.004, tall * 0.075);
    }
    g.globalAlpha = 1;
    g.fillStyle = night ? '#140b08' : '#241a16';
    for (let k = 0; k < 14; k++) {
      const x = w * (0.04 + 0.92 * rnd());
      g.fillRect(x - w * 0.012, top + tall * 0.76, w * 0.024, tall * 0.02);
      g.fillRect(x - w * 0.002, top + tall * 0.76, w * 0.004, tall * 0.2);
    }
    g.fillRect(0, top + tall * 0.955, w, tall * 0.045);
  }
}

/** The whole front, in world metres moved by the district's origin. Its last step puts the screens and letters up (finishLeds). */
export function* category10(b: DistrictBuilder, origin: { x: number; z: number }): Generator<string, void, void> {
  const navy = glowing(b, 0x14376e, 0x2a5fae, 0.2);
  const deep = glowing(b, 0x0c2247, 0x1c4684, 0.14);
  const metal = solid(b, 0x10151f, 0.45, 0.5);
  const piles = { navy: new Pile(), deep: new Pile(), metal: new Pile() };
  const west = new Side(CORNER, SOUTH);
  const cut = new Side(INNER, CORNER);
  const recess = new Side(WALK, INNER);
  const north = new Side(EAST, WALK);
  /** A box on a wall: from `s0` to `s1`, `y0` to `y1`, standing `o0` to `o1` in front of its line. */
  const box = (pile: Pile, f: Side, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number): void => {
    const [x, y, z] = f.at((s0 + s1) / 2, (y0 + y1) / 2, (o0 + o1) / 2);
    pile.add(new THREE.BoxGeometry(s1 - s0, y1 - y0, o1 - o0), x - origin.x, y, z - origin.z, 0, f.turn);
  };
  // flat pieces, one mesh to a paint however many there are
  const sheets = new Map<THREE.Material, Pile>();
  const flat = (f: Side, m: THREE.Material, s0: number, s1: number, y0: number, y1: number, out: number, uv: readonly [number, number, number, number] = [0, 0, 1, 1]): void => {
    const g = new THREE.PlaneGeometry(s1 - s0, y1 - y0);
    const t = g.getAttribute('uv');
    for (let i = 0; i < t.count; i++) t.setXY(i, uv[0] + t.getX(i) * (uv[2] - uv[0]), uv[1] + t.getY(i) * (uv[3] - uv[1]));
    const [x, y, z] = f.at((s0 + s1) / 2, (y0 + y1) / 2, out);
    let pile = sheets.get(m);
    if (!pile) sheets.set(m, (pile = new Pile()));
    pile.add(g, x - origin.x, y, z - origin.z, 0, f.turn);
  };
  const local = (f: Side, s: number, y: number, out: number): THREE.Vector3 => {
    const [x, yy, z] = f.at(s, y, out);
    return new THREE.Vector3(x - origin.x, yy, z - origin.z);
  };

  // ---- the walls: navy, plain under the screen, with the plinth all along
  const { navy: N, deep: D, metal: M } = piles;
  const doorAt = cut.len / 2;
  const [d0, d1] = [doorAt - CATEGORY10_DOOR.width / 2, doorAt + CATEGORY10_DOOR.width / 2];
  const glassW = [9.4, 33.6] as const;
  const glassC = [0.7, 7.3] as const;
  box(N, west, -0.1, glassW[0], 0, RIBBON[0], -0.4, 0.3);
  box(N, west, glassW[1], west.len, 0, RIBBON[0], -0.4, 0.3);
  box(N, cut, 0, glassC[0], 0, RIBBON[0], -0.4, 0.3);
  box(N, cut, glassC[1], cut.len + 0.1, 0, RIBBON[0], -0.4, 0.3);
  box(D, west, glassW[0], glassW[1], 0, 0.9, -0.4, 0.4);
  box(D, cut, glassC[0], d0, 0, 0.7, -0.4, 0.36);
  box(D, cut, d1, glassC[1], 0, 0.7, -0.4, 0.36);
  box(N, recess, 0, recess.len, 0, TOP, 0, 0.3);
  box(N, north, 0, north.len + 0.3, 0, TOP, -0.2, 0.3);
  box(D, north, 0, north.len + 0.3, 0, 0.7, 0.3, 0.42);
  // the end against the Promenade's first shop, which stands out farther than this wall
  box(N, north, -0.05, 0.5, 0, 6.6, -0.2, 1.62);
  box(D, north, 0, north.len + 0.42, TOP - 0.45, TOP, 0.3, 0.5);
  box(D, recess, 0, recess.len, TOP - 0.45, TOP, 0.3, 0.5);
  yield 'category 10 walls';

  // ---- the glass: two floors of rooms behind it, dark bars in front
  const day = picture(b, 1024, 384, (g) => rooms(g, 1024, 384, false));
  const lit = picture(b, 1024, 384, (g) => rooms(g, 1024, 384, true));
  const glass = mat(b, { map: day, emissiveMap: lit, emissive: 0xffffff, roughness: 0.12, metalness: 0.25 }, 0.8);
  flat(west, glass, glassW[0], glassW[1], 0.9, RIBBON[0], 0.02);
  flat(cut, glass, glassC[0], d0, 0.7, CATEGORY10_DOOR.height, 0.02, [0, 0, 0.07, 0.3]);
  flat(cut, glass, d1, glassC[1], 0.7, CATEGORY10_DOOR.height, 0.02, [0.2, 0, 0.27, 0.3]);
  flat(cut, glass, glassC[0], glassC[1], CATEGORY10_DOOR.height, RIBBON[0], 0.02, [0, 0.3, 0.27, 1]);
  const bars = (f: Side, s0: number, s1: number, y0: number, n: number, holes: readonly number[] = []): void => {
    for (let i = 0; i <= n; i++) if (!holes.includes(i)) box(M, f, s0 + ((s1 - s0) * i) / n - 0.06, s0 + ((s1 - s0) * i) / n + 0.06, y0, RIBBON[0], 0, 0.16);
    for (const y of [3, 6.9]) box(M, f, s0, s1, y - 0.05, y + 0.05, 0, 0.14);
    box(M, f, s0, s1, 4.75, 5.1, 0, 0.24);
  };
  bars(west, glassW[0], glassW[1], 0.9, 12);
  bars(cut, glassC[0], glassC[1], 3, 4);
  for (const s of [glassC[0], d0, d1, glassC[1]]) box(M, cut, s - 0.07, s + 0.07, 0, 3, 0, 0.18);
  // the door: two shut leaves of dark glass, bars across them, and a word on why
  const leaf = mat(b, { color: 0x0b111b, emissive: 0x16283a, roughness: 0.15, metalness: 0.4 }, 0.5);
  flat(cut, leaf, d0, d1, 0, CATEGORY10_DOOR.height, 0.03);
  box(M, cut, doorAt - 0.05, doorAt + 0.05, 0, CATEGORY10_DOOR.height, 0, 0.12);
  for (const [s0, s1] of [[d0, doorAt], [doorAt, d1]]) for (const y of [0.05, 1.05, 2.88]) box(M, cut, s0, s1, y, y + 0.12, 0.02, 0.12);
  const note = picture(b, 256, 96, (g) => {
    g.fillStyle = '#0f3a7c';
    g.fillRect(0, 0, 256, 96);
    g.strokeStyle = GOLD;
    g.lineWidth = 4;
    g.strokeRect(5, 5, 246, 86);
    type(g, 'PRIVATE PARTY TONIGHT', 128, 34, 226, 30, BLOCK, '#ffffff');
    type(g, 'Drinks to go: Hurricane Bar, round the corner', 128, 66, 226, 20, '700 #px Arial, sans-serif', CYAN);
  });
  flat(cut, mat(b, { map: note, emissiveMap: note, emissive: 0xffffff, roughness: 0.6 }, 0.6), doorAt - 0.75, doorAt + 0.75, 1.45, 2.01, 0.14);
  yield 'category 10 glass';

  // ---- the ribbon: a black band round the corner with the lamps on it, both walls as one
  const wrap = (out: number): Pt[] => {
    // the three points of the line `out` in front of the two walls
    const a = cut.at(0.05, 0, out);
    const z = west.at(west.len, 0, out);
    const turn = (west.turn - cut.turn) / 2;
    const m = cut.at(cut.len + Math.tan(Math.abs(turn)) * out, 0, out);
    return [a, m, z].map(([x, , zz]): Pt => [x - origin.x, zz - origin.z]);
  };
  const band = (out: number, y0: number, y1: number): void => {
    const s = new THREE.Shape([...wrap(-0.2), ...wrap(out).reverse()].map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    M.add(g, 0, y0, 0);
  };
  band(0.62, RIBBON[0] - 0.12, RIBBON[1] + 0.12);
  band(0.85, RIBBON[1] + 0.12, RIBBON[1] + 0.3);
  /** A strip that follows the band from `s0` to `s1` metres along it, its picture once across. */
  const along = (out: number, s0: number, s1: number, y0: number, y1: number): THREE.BufferGeometry => {
    const line = wrap(out);
    const first = Math.hypot(line[1][0] - line[0][0], line[1][1] - line[0][1]);
    const point = (s: number): Pt => {
      const [a, c, t] = s <= first ? [line[0], line[1], s / first] : [line[1], line[2], (s - first) / Math.hypot(line[2][0] - line[1][0], line[2][1] - line[1][1])];
      return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
    };
    const cuts = [s0, ...(s0 < first && s1 > first ? [first] : []), s1];
    const pos: number[] = [];
    const uv: number[] = [];
    for (let i = 1; i < cuts.length; i++) {
      const [p, q] = [point(cuts[i - 1]), point(cuts[i])];
      const [u, v] = [cuts[i - 1], cuts[i]].map((s) => (s - s0) / (s1 - s0));
      pos.push(p[0], y0, p[1], q[0], y0, q[1], q[0], y1, q[1], p[0], y0, p[1], q[0], y1, q[1], p[0], y1, p[1]);
      uv.push(u, 0, v, 0, v, 1, u, 0, v, 1, u, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  };
  const whole = cut.len + west.len + 0.3;
  const ribbon = led(b, { w: whole / 2, h: RIBBON[1] - RIBBON[0], px: 40, hold: 8, pages: ribbonPages });
  ribbon.on(along(0.64, 0.15, whole / 2, ...RIBBON));
  ribbon.on(along(0.64, whole / 2, whole - 0.15, ...RIBBON));
  // the corner screen, bent with the corner: 10 ft of it on the cut corner, 28 ft on the Boulevard
  const from = cut.len - 3;
  const to = cut.len + 8.6;
  band2(from - 0.15, to + 0.15);
  function band2(s0: number, s1: number): void {
    // its frame: the same strip, front, top and foot
    for (const [y0, y1, o] of [[SCREEN[0] - 0.18, SCREEN[0], 0.5], [SCREEN[1], SCREEN[1] + 0.18, 0.5]] as const) {
      const g = along(o, s0, s1, y0, y1);
      M.add(g);
    }
    box(M, cut, s0, cut.len + 0.2, SCREEN[0] - 0.18, SCREEN[1] + 0.18, 0.2, 0.46);
    box(M, west, -0.2, s1 - cut.len, SCREEN[0] - 0.18, SCREEN[1] + 0.18, 0.2, 0.46);
  }
  led(b, { w: to - from, h: SCREEN[1] - SCREEN[0], px: 46, hold: 7, pages: screenPages }).on(along(0.52, from, to, ...SCREEN));
  yield 'category 10 ribbon';

  // ---- printed boards: the name low on the corner and on the wall by the Promenade, and a poster (a guitar in a storm, no singer)
  const print = picture(b, 1024, 512, (g) => {
    ground(g, 512, 512, 41);
    script(g, 'Luke Combs’', 256, 130, 400, 84);
    g.fillStyle = GOLD;
    g.fillRect(70, 192, 372, 5);
    type(g, 'CATEGORY', 256, 262, 400, 112, BLOCK, '#ffffff');
    g.textAlign = 'left';
    g.font = BLOCK.replace('#', '190');
    const one = g.measureText('1').width;
    ten(g, 256 - (one + 160) / 2, 400, 190, one);
    g.save();
    g.translate(512, 0);
    const f = g.createLinearGradient(0, 0, 0, 512);
    for (const [k, c] of ['#0b1c3a', '#1d3f6e', '#5a3a4a', '#c06a2c'].entries()) f.addColorStop(k / 3, c);
    g.fillStyle = f;
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(200,225,255,0.22)';
    for (let i = 0; i < 9; i++) {
      g.lineWidth = 14 - i;
      g.beginPath();
      g.ellipse(256, 150, 60 + i * 34, 18 + i * 15, 0, i * 0.8, i * 0.8 + 4.4);
      g.stroke();
    }
    bolt(g, 120, 220, 210, '#dff2ff');
    bolt(g, 410, 200, 160, '#a8dcff');
    // printed twice as wide as it hangs: drawn narrow, so that it comes out right
    guitar(g, 256, 320, 360, '#8a2c1c', 0.35);
    g.restore();
  });
  const board = mat(b, { map: print, emissiveMap: print, emissive: 0xffffff, roughness: 0.6 }, 0.62);
  flat(recess, board, 0.25, 4.45, 3.4, 9.6, 0.46, [0, 0, 0.5, 1]);
  flat(recess, board, 4.7, 8.6, 1.4, 11, 0.46, [0.62, 0, 0.9, 1]);
  box(M, recess, 0.15, 4.55, 3.3, 9.7, 0.3, 0.44);
  box(M, recess, 4.6, 8.7, 1.3, 11.1, 0.3, 0.44);
  flat(west, board, 2, 6.4, 0.9, 4, 0.36, [0, 0.22, 0.5, 0.92]);
  box(M, west, 1.9, 6.5, 0.8, 4.1, 0.3, 0.34);

  // ---- the terrace on the roof: posts, a beam along the edge, and the blue sails between them and the hotel's wall
  const sail = mat(b, { color: 0x1f4a86, emissive: 0x2f7fd0, roughness: 0.9, side: THREE.DoubleSide }, 0.32);
  const posts = [local(cut, 1.2, 0, -0.6), local(west, 0.6, 0, -1), local(west, 9, 0, -0.7), local(west, 17.4, 0, -0.7), local(west, 25.8, 0, -0.7), local(west, 34, 0, -0.7)];
  for (const [i, p] of posts.entries()) {
    M.bar(new THREE.Vector3(p.x, TOP, p.z), new THREE.Vector3(p.x, 15.2, p.z), 0.13, 6);
    if (i) M.bar(new THREE.Vector3(posts[i - 1].x, 15, posts[i - 1].z), new THREE.Vector3(p.x, 15, p.z), 0.11, 4);
  }
  const wallX = 8.6 - origin.x;
  const pos: number[] = [];
  for (let i = 1; i < posts.length; i++) {
    const [p, q] = [posts[i - 1], posts[i]];
    const mid = new THREE.Vector3(wallX, 16.6, (p.z + q.z) / 2);
    const sag = p.clone().add(q).multiplyScalar(0.5).setY(14.7);
    for (const [u, v, w] of [[p.clone().setY(15.1), sag, mid], [sag, q.clone().setY(15.1), mid]]) pos.push(...u.toArray(), ...v.toArray(), ...w.toArray());
  }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  cloth.computeVertexNormals();
  const sails = new THREE.Mesh(cloth, sail);
  sails.castShadow = true;
  b.add(sails);
  // people at the rail over the Boulevard
  const spots: readonly (readonly [number, number, Stander['pose']])[] = [
    [1.6, 0, 'photo'], [2.7, 0.8, 'talk'], [3.6, -0.8, 'sip'], [6.8, 0, 'lean'], [8.2, 0.3, 'gawk'], [11.4, 1, 'talk'], [12.3, -1, 'talk'],
    [15.6, 0, 'film'], [18.9, 0.5, 'cheer'], [19.8, -0.4, 'sip'], [23.4, 0, 'lean'], [24.4, 0.9, 'sip'], [28.7, -0.5, 'wave'], [30.2, 0.2, 'gawk'],
  ];
  standers(b, 'eye-west', spots.map(([u, turned, pose]) => {
    const p = local(west, u, TOP, -1.35);
    return { x: p.x, y: p.y, z: p.z, yaw: west.turn + turned, pose };
  }));
  // the rail over the ribbon
  for (const y of [12.75, 13.15]) for (let i = 1; i < posts.length; i++) M.bar(posts[i - 1].clone().setY(y), posts[i].clone().setY(y), 0.05, 4);
  yield 'category 10 terrace';

  // ---- on the Promenade: the Hurricane Bar's window under its awning, open and selling, and the upright neon by the corner
  const s = EAST[0] - HURRICANE_BAR.x;
  const w = HURRICANE_BAR.width;
  const bar = picture(b, 512, 192, (g) => {
    const f = g.createLinearGradient(0, 0, 0, 192);
    f.addColorStop(0, '#0d3f52');
    f.addColorStop(1, '#1c6a78');
    g.fillStyle = f;
    g.fillRect(0, 0, 512, 192);
    // three frozen-drink drums turning, shelves of cups, and tonight's list
    for (const [x, c] of [[70, '#e0445a'], [140, '#f0a030'], [210, '#38b8d8']] as const) {
      g.fillStyle = '#c9d6dc';
      g.fillRect(x - 28, 40, 56, 120);
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, 84, 24, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.6)';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(x, 84, 13, 0.4, 3.6);
      g.stroke();
      g.fillStyle = '#26323a';
      g.fillRect(x - 8, 124, 16, 12);
    }
    for (let i = 0; i < 22; i++) {
      g.fillStyle = ['#f4f6f8', CYAN, GOLD][i % 3];
      g.fillRect(262 + (i % 11) * 10, i < 11 ? 56 : 100, 7, 18);
    }
    g.fillStyle = '#0a1a38';
    g.fillRect(392, 24, 104, 140);
    type(g, 'FROZEN', 444, 46, 90, 24, BLOCK, GOLD);
    for (const [i, t] of ['HURRICANE', 'WHISKEY', 'TO GO'].entries()) type(g, t, 444, 78 + i * 28, 90, 20, BLOCK, '#ffffff');
  });
  flat(north, mat(b, { map: bar, emissiveMap: bar, emissive: 0xffffff, roughness: 0.4 }, 0.72), s - w / 2, s + w / 2, 1.05, 3.3, 0.32);
  box(M, north, s - w / 2 - 0.15, s + w / 2 + 0.15, 0.92, 1.05, 0.3, 0.95);
  box(D, north, s - w / 2 - 0.15, s + w / 2 + 0.15, 0, 0.92, 0.3, 0.6);
  for (const x of [s - w / 2, s, s + w / 2]) box(M, north, x - 0.07, x + 0.07, 1.05, 3.4, 0.3, 0.42);
  box(M, north, s - w / 2 - 0.3, s + w / 2 + 0.3, 3.35, 3.5, 0.3, 0.7);
  const white = letterFace(b, { color: 0xf6f4ec, glow: 0xfff6e4, night: 0.78, day: 0.2 });
  const gold = letterFace(b, { color: 0xe9b949, glow: 0xffc040, night: 0.85, day: 0.25 });
  const edge = solid(b, 0x0a1a34, 0.6);
  {
    const p = local(north, s, 5.4, 0.42);
    hang(b, placed(solidWords('HURRICANE BAR', BLOCK, w, 0.9, 0.14), p.x, p.y, p.z, north.turn), white, edge);
    yield 'category 10 bar';
  }
  b.shopSpots.push({ kind: 'store', position: b.toWorld(HURRICANE_BAR.x - origin.x, 0, HURRICANE_BAR.z - 2 - origin.z), radius: 2.6, label: 'Category 10', catalog: 'category10', hint: 'frozen drinks to go' });
  // the upright sign stands out from the wall by the corner, read from both ways along the Promenade
  const mast = north.len - 1.6;
  box(D, north, mast - 0.28, mast + 0.28, 4.2, 11.6, 0.55, 2.05);
  for (const y of [5, 8, 11]) box(M, north, mast - 0.08, mast + 0.08, y, y + 0.12, 0.25, 0.6);
  for (const way of [1, -1]) {
    const p = local(north, mast - way * 0.28, 0, 1.3);
    const turn = north.turn - (way * Math.PI) / 2;
    for (const [i, c] of [...'CATEGORY'].entries()) {
      hang(b, placed(solidWords(c, BLOCK, 0.8, 0.58, 0.1), p.x, 11.1 - i * 0.7, p.z, turn), white, edge);
      yield 'category 10 letter';
    }
    hang(b, placed(solidWords('10', BLOCK, 1.15, 0.85, 0.12), p.x, 5, p.z, turn), gold, edge);
    yield 'category 10 letter';
  }
  const tube = glowing(b, 0x4fb8dc, 0x39c8ff, 0.85, 0.15);
  const neon = new Pile();
  for (const way of [1, -1]) {
    const q = [[0.62, 4.3], [1.98, 4.3], [1.98, 11.5], [0.62, 11.5]].map(([o, y]) => local(north, mast - way * 0.32, y, o));
    q.forEach((p, i) => neon.bar(p, q[(i + 1) % 4], 0.05, 5));
  }
  // a line of the same neon along the band between the floors
  neon.bar(local(north, 0.6, 6.14, 0.66), local(north, north.len, 6.14, 0.66), 0.045, 5);
  neon.mesh(b, tube);
  promenadeSide(b, {
    navy: N, deep: D, metal: M, glass, sail, print: board, turn: north.turn, len: north.len, bar: { s, w },
    box: (pile, s0, s1, y0, y1, o0, o1) => box(pile, north, s0, s1, y0, y1, o0, o1),
    flat: (m, s0, s1, y0, y1, out, uv) => flat(north, m, s0, s1, y0, y1, out, uv),
    at: (u, y, out) => local(north, u, y, out),
  });
  yield 'category 10 promenade';

  for (const [m, pile] of sheets) pile.mesh(b, m);
  N.mesh(b, navy, true);
  D.mesh(b, deep, true);
  M.mesh(b, metal, true);
  const [doorX, , doorZ] = cut.at(doorAt, 0, 0);
  b.building(doorX - origin.x + 4, doorZ - origin.z + 18, 8, 36, '#1d4a8a', 'Category 10');
  b.light(0x5fb4ff, 14, 22, CATEGORY10_DOOR.x - 4 - origin.x, 4, CATEGORY10_DOOR.z - 5 - origin.z, 0);
  yield* finishLeds(b);
}
