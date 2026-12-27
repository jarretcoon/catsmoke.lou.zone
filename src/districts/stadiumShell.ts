// The shell of Allegiant Stadium: the leaning oval in dark panels, black glass and silver slats, the white lines round it, the screen on the freeway side, the
// names, the roof with its pale oval, and the big glass doors with what is seen through them from afar. Where everything is: stadiumPlan.ts.
import * as THREE from 'three';
import { DEG, LANAI, RIM, STADIUM_YAW, coreR, outOf, paleR, wallR } from '../realMap/stadiumFacts.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { paint } from './heroLinqKit.ts';
import { lit, picture } from './heroParisKit.ts';
import { led } from './ledBoards.ts';
import type { LedPage } from './ledBoards.ts';
import { ART, type } from './ledArt.ts';
import type { Ctx } from './heroParisKit.ts';
import { hang, letterFace, solidShape, solidWords } from './signLetters.ts';
import type { Letters } from './signLetters.ts';
import { FIELDS, GATES, GLASS_DOORS, LOWER, MIDDLE, UPPER, along, degAt, fieldsAt, lower, skinAt } from './stadiumPlan.ts';
import type { Line, Skin } from './stadiumPlan.ts';
import { ROOF_LETTERS, ROOF_SUN, ROOF_SUN_HEART } from './stadiumLetters.ts';

type V3 = readonly [number, number, number];

/** Corners, normals, picture places and colours of one mesh, in the stadium's own frame. */
export class Sheeting {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];
  private readonly index: number[] = [];

  get size(): number {
    return this.pos.length / 3;
  }
  at(p: V3, n: V3, u: number, v: number, c: V3 = [1, 1, 1]): number {
    this.pos.push(...p);
    this.nor.push(...n);
    this.uv.push(u, v);
    this.col.push(...c);
    return this.size - 1;
  }
  tri(a: number, b: number, c: number): void {
    this.index.push(a, b, c);
  }
  /** Seen from the front: bottom left, bottom right, top right, top left. */
  quad(a: number, b: number, c: number, d: number): void {
    this.index.push(a, b, c, a, c, d);
  }
  flat(a: V3, b: V3, c: V3, d: V3, col?: V3): void {
    const [ux, uy, uz, wx, wy, wz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    const m: V3 = [n[0] / l, n[1] / l, n[2] / l];
    const [w, h] = [Math.hypot(ux, uy, uz), Math.hypot(wx, wy, wz)];
    this.quad(this.at(a, m, 0, 0, col), this.at(b, m, w, 0, col), this.at(c, m, w, h, col), this.at(d, m, 0, h, col));
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.index);
    return g;
  }
}

/** Puts something made in the stadium's own frame up, in its place. */
export function putUp(b: DistrictBuilder, g: THREE.BufferGeometry, m: THREE.Material, cast = true): THREE.Mesh {
  g.rotateY(STADIUM_YAW);
  const o = new THREE.Mesh(b.res.geometry(g), m);
  o.castShadow = cast;
  o.receiveShadow = true;
  b.root.add(o);
  return o;
}

// ---- pictures -------------------------------------------------------------------------------------------------------------------

/** One picture of the skin is this many metres each way. */
const TILE = 12;
const noise = (seed: number) => (): number => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
/** Dark metal panels, 3 m by 1.5 m, no two quite alike. */
const panels = (g: Ctx): void => {
  const r = noise(5);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) {
    const v = 196 + Math.round(r() * 52);
    g.fillStyle = `rgb(${v},${v},${v + 4})`;
    g.fillRect(i * 128, j * 64, 128, 64);
  }
  g.fillStyle = '#5c5f66';
  for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 3, 512);
  for (let j = 0; j < 8; j++) g.fillRect(0, j * 64, 512, 3);
};
/** Black glass in thin dark bars, 1.5 m by 3 m; after dark a few panes have somebody behind them. */
const panes = (dark: boolean) => (g: Ctx): void => {
  const r = noise(17);
  g.fillStyle = dark ? '#000000' : '#c9d4e2';
  g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
    const v = r();
    const w = r();
    if (dark) {
      if (v > 0.15) continue;
      const s = g.createLinearGradient(0, j * 128, 0, j * 128 + 128);
      s.addColorStop(0, w > 0.5 ? '#7a6a4a' : '#4c5a6c');
      s.addColorStop(1, '#15161a');
      g.fillStyle = s;
    } else {
      const k = Math.round(178 + v * 60);
      g.fillStyle = `rgb(${k - 14},${k - 4},${k + 10})`;
    }
    g.fillRect(i * 64 + 2, j * 128 + 3, 60, 122);
  }
  g.fillStyle = dark ? '#000000' : '#3a3f48';
  for (let i = 0; i < 8; i++) g.fillRect(i * 64, 0, 3, 512);
  for (let j = 0; j < 4; j++) g.fillRect(0, j * 128, 512, 4);
};
/** Rows of upright silver slats, each row half a step on from the one under it. */
const slats = (g: Ctx): void => {
  g.fillStyle = '#2a2d33';
  g.fillRect(0, 0, 512, 512);
  const r = noise(29);
  for (let j = 0; j < 4; j++) {
    const y = j * 128;
    for (let i = 0; i < 16; i++) {
      const x = i * 32 + (j % 2) * 16;
      const v = 205 + Math.round(r() * 45);
      const s = g.createLinearGradient(x, 0, x + 17, 0);
      s.addColorStop(0, `rgb(${v - 40},${v - 38},${v - 34})`);
      s.addColorStop(0.4, `rgb(${v},${v},${v + 3})`);
      s.addColorStop(1, `rgb(${v - 70},${v - 68},${v - 62})`);
      g.fillStyle = s;
      g.fillRect(x, y + 5, 17, 118);
      if (x + 17 > 512) g.fillRect(x - 512, y + 5, 17, 118);
    }
    g.fillStyle = '#15171b';
    g.fillRect(0, y, 512, 5);
    g.fillStyle = '#8b9097';
    g.fillRect(0, y + 123, 512, 3);
  }
};
/** The street floor: tall shop glass between dark posts, lit from inside at night. */
const street = (dark: boolean) => (g: Ctx): void => {
  const r = noise(43);
  g.fillStyle = dark ? '#05060a' : '#1a1d22';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    const v = r();
    const s = g.createLinearGradient(0, j * 170, 0, j * 170 + 170);
    if (dark) {
      s.addColorStop(0, v > 0.45 ? '#64593f' : '#1d1f25');
      s.addColorStop(1, v > 0.45 ? '#2a2419' : '#0c0d11');
    } else {
      s.addColorStop(0, '#4f5c6c');
      s.addColorStop(1, '#262d36');
    }
    g.fillStyle = s;
    g.fillRect(i * 85.33 + 5, j * 170.67 + 4, 76, 163);
  }
};

interface Paints {
  panel: THREE.Material;
  glass: THREE.Material;
  slats: THREE.Material;
  street: THREE.Material;
  dark: THREE.Material;
  trim: THREE.Material;
  line: THREE.Material;
}
const made = new WeakMap<DistrictBuilder, Paints>();
export function paints(b: DistrictBuilder): Paints {
  let p = made.get(b);
  if (p) return p;
  const night = picture(b, 512, 512, panes(true));
  const streetNight = picture(b, 512, 512, street(true));
  p = {
    panel: paint(b, { map: picture(b, 512, 512, panels), color: 0x41454d, roughness: 0.36, metalness: 0.72 }),
    glass: lit(b, { map: picture(b, 512, 512, panes(false)), color: 0x39424f, emissiveMap: night, roughness: 0.12, metalness: 0.82 }, 0, 0.34),
    slats: paint(b, { map: picture(b, 512, 512, slats), color: 0xb9bec6, roughness: 0.42, metalness: 0.45, emissive: 0xaeb6c4 }, 0, 0.13, 1),
    street: lit(b, { map: picture(b, 512, 512, street(false)), emissiveMap: streetNight, roughness: 0.16, metalness: 0.55 }, 0, 0.62),
    dark: paint(b, { color: 0x1b1d22, roughness: 0.6, metalness: 0.3 }),
    trim: paint(b, { color: 0x8d939c, roughness: 0.34, metalness: 0.75 }),
    line: letterFace(b, { color: 0xf4f6fa, glow: 0xffffff, day: 0.55, night: 0.8 }),
  };
  // (the rooms of the inside are cut out of what is solid here, not out of what is seen: the shell stands well outside them)
  for (const m of Object.values(p)) m.userData.over = true;
  made.set(b, p);
  return p;
}

// ---- the wall ------------------------------------------------------------------------------------------------------------------

/** Every angle where the wall is cut: even steps, and the ends of the fields, the ways in and the glass doors. */
export function cuts(): number[] {
  const at: number[] = [];
  const keep = [...FIELDS.flatMap((f) => [f.from, f.to]), ...GATES.flatMap((g) => [g.from, g.to]), GLASS_DOORS.from, GLASS_DOORS.to].map((d) => ((d % 360) + 360) % 360);
  for (const d of keep) if (!at.some((q) => Math.abs(q - d) < 0.05)) at.push(d);
  for (let d = 0; d < 360; d += 1.5) if (!at.some((q) => Math.abs(q - d) < 0.45)) at.push(d);
  return at.sort((p, q) => p - q);
}
const inside = (d: number, g: { from: number; to: number }): boolean => [d - 360, d, d + 360].some((q) => q > g.from && q < g.to);

export type Piece = Skin | 'panel' | 'hole';
/** What the wall is made of between two angles, from the ground to the brow: feet and heads at both. The pieces of a column meet without a gap. */
export function column(d0: number, d1: number): Array<{ skin: Piece; lo: [number, number]; hi: [number, number] }> {
  const mid = (d0 + d1) / 2;
  const wrap = (f: { from: number; to: number }, d: number): number => {
    let q = d;
    while (q < f.from - 1e-6) q += 360;
    while (q > f.to + 1e-6) q -= 360;
    return Math.max(f.from, q);
  };
  const list: Array<{ skin: Piece; lo: [number, number]; hi: [number, number] }> = fieldsAt(((mid + 540) % 360) - 180).map(({ f }) => {
    const m = wrap(f, mid);
    const [a, c] = [Math.max(f.from, m - (d1 - d0) / 2), Math.min(f.to, m + (d1 - d0) / 2)];
    return { skin: f.skin, lo: [f.lo(a), f.lo(c)], hi: [f.hi(a), f.hi(c)] };
  });
  for (const g of [...GATES.map((q) => ({ ...q, over: 0.45 })), { ...GLASS_DOORS, over: 0 }]) {
    if (!inside(mid, g)) continue;
    const i = list.findIndex((q) => q.hi[0] > g.y0 + 0.5);
    list[i].lo = [g.y1 + g.over, g.y1 + g.over];
    list.splice(i, 0, { skin: 'hole', lo: [g.y0, g.y0], hi: [g.y1, g.y1] });
  }
  const out: typeof list = [];
  let [a, c] = [0, 0];
  for (const q of list) {
    if (q.lo[0] - a > 1e-6 || q.lo[1] - c > 1e-6) out.push({ skin: 'panel', lo: [a, c], hi: [q.lo[0], q.lo[1]] });
    out.push(q);
    [a, c] = q.hi;
  }
  out.push({ skin: 'panel', lo: [a, c], hi: [RIM, RIM] });
  return out;
}

/** The wall itself. */
export function* wall(b: DistrictBuilder): Generator<string> {
  const p = paints(b);
  yield 'stadium pictures';
  const soup: Record<Exclude<Piece, 'hole' | 'screen'>, Sheeting> = { panel: new Sheeting(), glass: new Sheeting(), slats: new Sheeting(), street: new Sheeting() };
  const screen = new Sheeting();
  const [s0, s1] = [FIELDS.find((f) => f.skin === 'screen')!].map((f) => [along(f.from), along(f.to)])[0];
  const at = cuts();
  const spot = (d: number, y: number, to: Sheeting, sc: boolean): number => {
    const { p: q, n } = skinAt(d, y, sc ? 0.35 : 0);
    const m = along(d);
    return sc ? to.at(q, n, (s1 - m) / (s1 - s0), (y - SCREEN.y0) / SCREEN.h) : to.at(q, n, -m / TILE, y / TILE);
  };
  at.forEach((d0, i) => {
    const d1 = i + 1 < at.length ? at[i + 1] : at[0] + 360;
    for (const q of column(d0, d1)) {
      if (q.skin === 'hole') continue;
      const to = q.skin === 'screen' ? screen : soup[q.skin];
      const tall = Math.max(q.hi[0] - q.lo[0], q.hi[1] - q.lo[1]);
      const rows = Math.max(1, Math.ceil(tall / (q.hi[0] > 45 ? 1.8 : 4)));
      let last: [number, number] | null = null;
      for (let j = 0; j <= rows; j++) {
        const y0 = q.lo[0] + ((q.hi[0] - q.lo[0]) * j) / rows;
        const y1 = q.lo[1] + ((q.hi[1] - q.lo[1]) * j) / rows;
        // (from outside, the greater angle is on the left)
        const now: [number, number] = [spot(d1, y1, to, q.skin === 'screen'), spot(d0, y0, to, q.skin === 'screen')];
        if (last) to.quad(last[0], last[1], now[1], now[0]);
        last = now;
      }
    }
  });
  yield 'stadium wall';
  for (const k of ['panel', 'glass', 'slats', 'street'] as const) putUp(b, soup[k].geometry(), p[k]);
  const g = screen.geometry();
  g.rotateY(STADIUM_YAW);
  led(b, { w: s1 - s0, h: SCREEN.h, px: 6, hold: 8, pages: PAGES }).on(g);
  yield 'stadium skin';
  lining(b, p);
  yield 'stadium lining';
}
/** The screen's foot and height: its pages are drawn for this, and what is outside its field is not there. */
const SCREEN = { y0: 14.4, h: 20.4 } as const;

/** Something dark close behind the wall, so that no crack between two pieces ever shows the sky. */
function lining(b: DistrictBuilder, p: Paints): void {
  const s = new Sheeting();
  const step = 3;
  for (let d = 0; d < 360; d += step) {
    const [e, m] = [d + step, d + step / 2];
    if (inside(m, { from: GLASS_DOORS.from - 2, to: GLASS_DOORS.to + 2 })) continue;
    const gate = GATES.find((g) => inside(m, { from: g.from - 2, to: g.to + 2 }));
    const from = gate ? gate.y1 + 1 : 0;
    const rows = 6;
    for (let j = 0; j < rows; j++) {
      const [y0, y1] = [from + ((RIM - 1 - from) * j) / rows, from + ((RIM - 1 - from) * (j + 1)) / rows];
      const c = (dd: number, y: number): V3 => skinAt(dd, y, -0.7).p;
      s.flat(c(e, y0), c(d, y0), c(d, y1), c(e, y1));
    }
  }
  putUp(b, s.geometry(), p.dark, false);
}

// ---- the white lines -----------------------------------------------------------------------------------------------------------

/** A strip of light on the wall along `y`, `h` high and `out` proud of it. */
function strip(s: Sheeting, from: number, to: number, y: (d: number) => number, h = 0.62, out = 0.34, step = 1): void {
  const n = Math.max(1, Math.ceil((to - from) / step));
  let last: V3[] | null = null;
  for (let i = 0; i <= n; i++) {
    const d = from + ((to - from) * i) / n;
    const m = y(d);
    const now = [skinAt(d, m - h / 2, 0).p, skinAt(d, m - h / 2, out).p, skinAt(d, m + h / 2, out).p, skinAt(d, m + h / 2, 0).p];
    if (last) for (let k = 0; k < 3; k++) s.flat(now[k], last[k], last[k + 1], now[k + 1]);
    last = now;
  }
}
/** The parts of a line where `ok`, as spans of degrees. */
function spans(l: Line, ok: (d: number) => boolean, step = 0.5): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let d = l.from; d <= l.to + 1e-9; d += step) {
    if (!ok(d)) continue;
    const q = out.at(-1);
    if (q && d - q[1] < step * 1.5) q[1] = d;
    else out.push([d, d]);
  }
  return out;
}
export function* lights(b: DistrictBuilder): Generator<string> {
  const p = paints(b);
  const s = new Sheeting();
  strip(s, UPPER.from, UPPER.to, (d) => UPPER.at(d));
  for (const [a, c] of spans(MIDDLE, (d) => MIDDLE.at(d) - lower(d) > 1)) strip(s, a, c, (d) => MIDDLE.at(d));
  strip(s, LOWER.from, LOWER.to, (d) => LOWER.at(d));
  strip(s, LOWER.to, LOWER.from + 360, () => LOWER.at(LOWER.from));
  // the short ones up in the brow
  strip(s, 117, 149.5, (d) => 45.2 + 0.9 * Math.sin(((d - 117) / 32.5) * Math.PI), 0.45);
  strip(s, 55, 68.5, (d) => 45 + 0.05 * (d - 55), 0.45);
  putUp(b, s.geometry(), p.line, false);
  // a slot of dark glass under each short line
  const slot = new Sheeting();
  for (const [a, c] of [[118, 148.5], [55.6, 68]] as const) strip(slot, a, c, () => 43.6, 1.7, 0.06);
  putUp(b, slot.geometry(), p.dark, false);
  yield 'stadium lights';
}

// ---- the names -----------------------------------------------------------------------------------------------------------------

const HAND = "700 #px 'Trebuchet MS', 'Segoe UI', Verdana, sans-serif";
/** Bends solid letters onto the wall: their middle at `deg`, `y` up, their backs `out` off it. */
function onWall(l: Letters, deg: number, y: number, out: number): Letters {
  const m0 = along(deg);
  for (const g of [l.face, l.side]) {
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const q = skinAt(degAt(m0 - p.getX(i)), y + p.getY(i), out + p.getZ(i)).p;
      p.setXYZ(i, ...q);
    }
    g.rotateY(STADIUM_YAW);
    g.computeVertexNormals();
  }
  return l;
}
const RAYS = 15;
/** The upper half of a sun, all rays. `heart`: only the disc in the middle. */
const sun = (heart: boolean) => (g: Ctx, w: number, h: number): void => {
  g.beginPath();
  if (heart) g.arc(w / 2, h, h * 0.42, Math.PI, 0);
  else {
    g.moveTo(w * 0.02, h - 1);
    for (let i = 0; i < RAYS; i++) {
      const [a, z] = [Math.PI + (Math.PI * i) / RAYS, Math.PI + (Math.PI * (i + 1)) / RAYS];
      const tall = i % 2 ? 0.8 : 0.97;
      g.lineTo(w / 2 + Math.cos(a) * h * 0.5, h - 1 + Math.sin(a) * h * 0.5);
      g.lineTo(w / 2 + Math.cos((a + z) / 2) * h * tall, h - 1 + Math.sin((a + z) / 2) * h * tall);
      g.lineTo(w / 2 + Math.cos(z) * h * 0.5, h - 1 + Math.sin(z) * h * 0.5);
    }
  }
  g.closePath();
  g.fill();
};
/** The name in white with the sun over the g and the i, `w` metres wide. `hangOn`: puts letters where they go. */
export function theName(b: DistrictBuilder, w: number, hangOn: (l: Letters, dx: number, dy: number) => Letters): void {
  const white = letterFace(b, { color: 0xf6f7fa, glow: 0xffffff, day: 0.5, night: 0.82 });
  const orange = letterFace(b, { color: 0xff8a1c, glow: 0xff7a10, day: 0.45, night: 0.9 });
  const yellow = letterFace(b, { color: 0xffc83c, glow: 0xffc030, day: 0.5, night: 0.9 });
  const edge = paint(b, { color: 0xc9ced6, roughness: 0.5, metalness: 0.3 });
  for (const m of [white, orange, yellow, edge]) m.userData.over = true;
  const h = w * 0.128;
  hang(b, hangOn(solidWords('allegiant stadium', HAND, w, h, 0.5), 0, 0), white, edge);
  const [sw, sh] = [w * 0.125, w * 0.064];
  const [dx, dy] = [-w * 0.232, h * 0.36 + sh / 2];
  hang(b, hangOn(solidShape('allegiant-sun', sw, sh, 0.4, sun(false), 200), dx, dy), orange, orange);
  hang(b, hangOn(solidShape('allegiant-heart', sw, sh, 0.46, sun(true), 200), dx, dy), yellow, yellow);
}
export function* names(b: DistrictBuilder): Generator<string> {
  for (const [deg, y, w] of [[91.2, 40.4, 45], [-68.5, 39, 42]] as const) {
    theName(b, w, (l, dx, dy) => onWall(l, degAt(along(deg) - dx), y + dy, 0.55));
    yield 'stadium name';
  }
  const white = letterFace(b, { color: 0xf6f7fa, glow: 0xffffff, day: 0.4, night: 0.9 });
  white.userData.over = true;
  hang(b, onWall(solidWords('WELCOME TO ALLEGIANT STADIUM', "700 #px 'Segoe UI', Arial, sans-serif", 21, 0.95, 0.14, 0.05), 0, 11.45, 0.1), white, white);
  yield 'stadium welcome';
}

// ---- the roof ------------------------------------------------------------------------------------------------------------------

/** The deck inside the rim, and how much the pale oval swells over it. */
export const ROOF = { deck: 48.2, swell: 1.3 } as const;
/** Panels of pale film between thin seams, with the net of cables under them showing through. */
const film = (g: Ctx): void => {
  const n = 1024;
  g.fillStyle = '#e4eaf0';
  g.fillRect(0, 0, n, n);
  const r = noise(61);
  // 107 long panels, side by side across the short way
  const wide = n / 34;
  for (let i = 0; i < 34; i++) for (let j = 0; j < 3; j++) {
    const v = 214 + Math.round(r() * 26);
    g.fillStyle = `rgb(${v},${v + 4},${v + 9})`;
    const y0 = (j * n) / 3 + (i % 2 ? 22 : -22);
    g.fillRect(i * wide, y0, wide, n / 3 + 30);
  }
  g.strokeStyle = 'rgba(120,130,142,0.85)';
  g.lineWidth = 2.2;
  for (let i = 0; i <= 34; i++) {
    g.beginPath();
    g.moveTo(i * wide, 0);
    g.lineTo(i * wide, n);
    g.stroke();
  }
  g.strokeStyle = 'rgba(140,150,160,0.6)';
  g.lineWidth = 1.6;
  for (let k = -12; k <= 24; k++) for (const s of [1, -1]) {
    g.beginPath();
    g.moveTo(s > 0 ? k * 86 : n - k * 86, 0);
    g.lineTo(s > 0 ? k * 86 + n * 0.55 : n - k * 86 - n * 0.55, n);
    g.stroke();
  }
};

export function* roof(b: DistrictBuilder): Generator<string> {
  const p = paints(b);
  const brow = new Sheeting();
  const deck = new Sheeting();
  const pale = new Sheeting();
  const step = 3;
  for (let d = 0; d < 360; d += step) {
    const [t0, t1] = [d * DEG, (d + step) * DEG];
    const on3 = (t: number, r: number, y: number): V3 => {
      const [x, z] = outOf(t, r);
      return [x, y, z];
    };
    // over the brow, down to the deck, and the deck in to the pale oval
    const [r0, r1] = [wallR(t0, RIM), wallR(t1, RIM)];
    brow.flat(on3(t1, r1, RIM), on3(t0, r0, RIM), on3(t0, r0 - 2.2, RIM + 0.15), on3(t1, r1 - 2.2, RIM + 0.15));
    brow.flat(on3(t1, r1 - 2.2, RIM + 0.15), on3(t0, r0 - 2.2, RIM + 0.15), on3(t0, r0 - 3, ROOF.deck), on3(t1, r1 - 3, ROOF.deck));
    deck.flat(on3(t1, r1 - 3, ROOF.deck), on3(t0, r0 - 3, ROOF.deck), on3(t0, paleR(t0), ROOF.deck), on3(t1, paleR(t1), ROOF.deck));
    // the pale oval, in rings
    const rings = 5;
    const c = (t: number, k: number): number => {
      const [x, z] = outOf(t, (paleR(t) * k) / rings);
      const u = k / rings;
      const n: V3 = [Math.sin(t) * u * 0.03, 1, -Math.cos(t) * u * 0.03];
      return pale.at([x, ROOF.deck + 0.12 + ROOF.swell * (1 - u * u), z], n, x / 215 + 0.5, z / 215 + 0.5);
    };
    for (let k = 0; k < rings; k++) {
      if (k === 0) pale.tri(c(t1, 1), c(t0, 1), c(t0, 0));
      else pale.quad(c(t1, k + 1), c(t0, k + 1), c(t0, k), c(t1, k));
    }
  }
  putUp(b, brow.geometry(), p.panel);
  putUp(b, deck.geometry(), deckPaint(b));
  yield 'stadium roof';
  const map = picture(b, 1024, 1024, film, false);
  const m = lit(b, { map, emissiveMap: map, emissive: 0xbfd0e6, roughness: 0.55, metalness: 0 }, 0, 0.2);
  m.userData.over = true;
  putUp(b, pale.geometry(), m, false);
  yield 'stadium pale roof';
  // the name, twice: along the freeway's half, and turned half round along the other
  const white = letterFace(b, { color: 0xf2f4f7, glow: 0xffffff, day: 0.25, night: 0.8 });
  const orange = letterFace(b, { color: 0xff8000, glow: 0xff7a10, day: 0.25, night: 0.8 });
  const yellow = letterFace(b, { color: 0xffd000, glow: 0xffc400, day: 0.25, night: 0.8 });
  for (const q of [white, orange, yellow]) q.userData.over = true;
  const flat = (rings: ReadonlyArray<ReadonlyArray<readonly number[]>>, y: number): THREE.BufferGeometry => {
    const s = new Sheeting();
    for (const [outer, ...holes] of rings) {
      const pts = (l: readonly number[]): THREE.Vector2[] => Array.from({ length: l.length / 2 }, (_, i) => new THREE.Vector2(l[i * 2] / 10, l[i * 2 + 1] / 10));
      const [o, h] = [pts(outer), holes.map(pts)];
      const all = [o, ...h].flat();
      for (const turn of [1, -1]) {
        const at0 = s.size;
        for (const v of all) s.at([v.x * turn, ROOF.deck + y, v.y * turn], [0, 1, 0], 0, 0);
        for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(o, h)) {
          const [q, r, e] = [all[i], all[j], all[k]];
          // seen from above
          if ((r.x - q.x) * (e.y - q.y) - (r.y - q.y) * (e.x - q.x) < 0) s.tri(at0 + i, at0 + j, at0 + k);
          else s.tri(at0 + i, at0 + k, at0 + j);
        }
      }
    }
    return s.geometry();
  };
  putUp(b, flat(ROOF_LETTERS, 0.14), white, false);
  putUp(b, flat([[ROOF_SUN]], 0.1), orange, false);
  putUp(b, flat([[ROOF_SUN_HEART]], 0.18), yellow, false);
  yield 'stadium roof names';
}
const deckPaint = (b: DistrictBuilder): THREE.Material => {
  const m = paint(b, { color: 0x272f3b, roughness: 0.75, metalness: 0.15 });
  m.userData.over = true;
  return m;
};

// ---- the glass doors ------------------------------------------------------------------------------------------------------------

/** What is seen through the glass while the inside is not there: a picture of the stands on a bend far in, the club's floor, and the torch. All of it stands in the inside's own rooms, so it goes when they come. */
export function* lanai(b: DistrictBuilder): Generator<string> {
  const p = paints(b);
  const frame = new Sheeting();
  const glass = new Sheeting();
  const [d0, d1] = [GLASS_DOORS.from, GLASS_DOORS.to];
  const { y0, y1 } = LANAI;
  // four sheets, each of 6 panes across and 7 up, between posts
  const sheets = 4;
  const deg = (u: number): number => d0 + (d1 - d0) * u;
  const bar = (a: number, c: number, lo: number, hi: number, half: number, deep: number): void => {
    // one upright or level bar as three faces out and one in
    const [m0, m1] = [along(a), along(c)];
    const level = Math.abs(a - c) > 1e-6;
    const n = level ? 24 : 1;
    for (let i = 0; i < n; i++) {
      const [e0, e1] = level ? [degAt(m0 + ((m1 - m0) * i) / n), degAt(m0 + ((m1 - m0) * (i + 1)) / n)] : [degAt(m0 - half), degAt(m0 + half)];
      const [l, h] = level ? [lo - half, lo + half] : [lo, hi];
      const cuts2 = level ? 1 : 3;
      for (let k = 0; k < cuts2; k++) {
        const [ya, yb] = [l + ((h - l) * k) / cuts2, l + ((h - l) * (k + 1)) / cuts2];
        const q = (dd: number, y: number, o: number): V3 => skinAt(dd, y, o).p;
        frame.flat(q(e1, ya, deep), q(e0, ya, deep), q(e0, yb, deep), q(e1, yb, deep));
        frame.flat(q(e0, ya, -deep), q(e1, ya, -deep), q(e1, yb, -deep), q(e0, yb, -deep));
        if (level) {
          frame.flat(q(e1, yb, deep), q(e0, yb, deep), q(e0, yb, -deep), q(e1, yb, -deep));
          frame.flat(q(e0, ya, deep), q(e1, ya, deep), q(e1, ya, -deep), q(e0, ya, -deep));
        } else {
          frame.flat(q(e0, ya, deep), q(e0, ya, -deep), q(e0, yb, -deep), q(e0, yb, deep));
          frame.flat(q(e1, ya, -deep), q(e1, ya, deep), q(e1, yb, deep), q(e1, yb, -deep));
        }
      }
    }
  };
  for (let i = 0; i <= sheets; i++) bar(deg(i / sheets), deg(i / sheets), y0, y1, 0.42, 0.4);
  for (let i = 0; i < sheets; i++) for (let k = 1; k < 6; k++) bar(deg((i + k / 6) / sheets), deg((i + k / 6) / sheets), y0, y1, 0.09, 0.14);
  for (let k = 0; k <= 7; k++) bar(d0, d1, y0 + ((y1 - y0) * k) / 7, 0, k % 7 ? 0.08 : 0.35, k % 7 ? 0.13 : 0.38);
  const n = 24;
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
    const [a, c, ya, yb] = [deg(i / n), deg((i + 1) / n), y0 + ((y1 - y0) * j) / 4, y0 + ((y1 - y0) * (j + 1)) / 4];
    glass.quad(...([[c, ya], [a, ya], [a, yb], [c, yb]] as const).map(([d, y]) => {
      const s = skinAt(d, y);
      return glass.at(s.p, s.n, 0, 0);
    }) as [number, number, number, number]);
  }
  putUp(b, frame.geometry(), p.dark, false);
  const clear = b.res.material(new THREE.MeshStandardMaterial({ color: 0x5c6e84, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.3, depthWrite: false }));
  clear.userData.over = true;
  const pane = putUp(b, glass.geometry(), clear, false);
  pane.receiveShadow = false;
  pane.renderOrder = 2;
  yield 'stadium glass doors';
  // the view in: stands, screen and roof on a bend, 60 m behind the glass
  const view = new Sheeting();
  const [half, r] = [23 * DEG, 88];
  const bend = (u: number, y: number): V3 => {
    const t = -half + 2 * half * u;
    const [x, z] = [Math.sin(t) * r, -Math.cos(t) * r];
    return [x, y, z];
  };
  const [low, high, k] = [LANAI.y0 - 0.4, LANAI.y1 + 0.9, 16];
  for (let i = 0; i < k; i++) {
    const [u0, u1] = [i / k, (i + 1) / k];
    const f = (u: number, y: number): number => view.at(bend(u, y), [0, 0, -1], 1 - u, (y - low) / (high - low));
    view.quad(f(u1, low), f(u0, low), f(u0, high), f(u1, high));
    // the club's floor, and dark over the doors
    view.quad(...([[u1, r + 47.5], [u0, r + 47.5], [u0, r], [u1, r]] as const).map(([u, e]) => {
      const t = -half + 2 * half * u;
      return view.at([Math.sin(t) * e, low + 0.42, -Math.cos(t) * e], [0, 1, 0], 0.5, 0.004);
    }) as [number, number, number, number]);
  }
  const art = picture(b, 512, 256, standsView, false);
  putUp(b, view.geometry(), lit(b, { map: art, emissiveMap: art, roughness: 0.9 }, 0.35, 0.95), false);
  const silver = lit(b, { color: 0xc9ced4, emissive: 0x8fa2c4, roughness: 0.3, metalness: 0.75 }, 0, 0.28);
  putUp(b, torchShape(0, LANAI.y0, -TORCH_R), silver, false);
  putUp(b, torchMouth(0, LANAI.y0, -TORCH_R), b.res.material(new THREE.MeshBasicMaterial({ vertexColors: true })), false);
  yield 'stadium view in';
}
/** Where the torch stands (this far north of the middle) and how it is shaped: a leaning horn, cut on a slant, its mouth to the field. */
export const TORCH_R = coreR(0) - 10;
export const TORCH = { h: 21, foot: 2.5, waist: 2.05, top: 3.3 } as const;
export function torchShape(x: number, y: number, z: number, round = 28): THREE.BufferGeometry {
  const s = new Sheeting();
  const rows = 12;
  const at = (i: number, j: number): number => {
    const a = (i / round) * Math.PI * 2;
    const u = j / rows;
    return s.at(torchAt(x, y, z, a, u), [Math.cos(a), 0.08, Math.sin(a)], (i / round) * 5, u * 7);
  };
  for (let i = 0; i < round; i++) for (let j = 0; j < rows; j++) s.quad(at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1));
  return s.geometry();
}
/** Its skin at a side and a height (0 to 1). High on the side to the airport road, half as high on the other. */
function torchAt(x: number, y: number, z: number, a: number, u: number, inset = 0): V3 {
  const r = u < 0.42 ? TORCH.foot + (TORCH.waist - TORCH.foot) * Math.sin((u / 0.42) * (Math.PI / 2)) : TORCH.waist + (TORCH.top - TORCH.waist) * (1 - Math.cos(((u - 0.42) / 0.58) * (Math.PI / 2)));
  const tall = TORCH.h * (0.76 + 0.24 * Math.cos(a + 2.36));
  const lean = -u * u * 1.2;
  return [x + Math.cos(a) * (r - inset) + lean, y + tall * u, z + Math.sin(a) * (r - inset)];
}
/** What one sees in its mouth: dark at the rim, glowing deep down. */
export function torchMouth(x: number, y: number, z: number, round = 28): THREE.BufferGeometry {
  const s = new Sheeting();
  const deep = s.at([x - 0.4, y + TORCH.h * 0.42, z], [0, 1, 0], 0, 0, [0.9, 0.26, 0.03]);
  const rim = (i: number, k: number): number => {
    const p = torchAt(x, y, z, (i / round) * Math.PI * 2, 1, k ? 0.35 : 0);
    return s.at(k ? [p[0], p[1] - 0.25, p[2]] : p, [0, 1, 0], 0, 0, k ? [0.035, 0.033, 0.034] : [0.4, 0.42, 0.46]);
  };
  for (let i = 0; i < round; i++) {
    s.quad(rim(i, 0), rim(i, 1), rim(i + 1, 1), rim(i + 1, 0));
    s.tri(rim(i, 1), deep, rim(i + 1, 1));
  }
  return s.geometry();
}
/** The far stands as they show through the doors: the pale roof over them, a board, thousands of heads, the lines of light on the fronts. */
function standsView(g: Ctx): void {
  const [w, h] = [512, 256];
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, '#0b0d12');
  s.addColorStop(0.1, '#cfd8e2');
  s.addColorStop(0.3, '#8f9aa8');
  s.addColorStop(0.36, '#14161b');
  s.addColorStop(1, '#101216');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  const r = noise(83);
  for (let i = 0; i < 5200; i++) {
    const y = 104 + r() * 140;
    const v = 60 + r() * 150;
    g.fillStyle = r() > 0.85 ? `rgb(${v},${v * 0.6},${v * 0.4})` : `rgb(${v * 0.8},${v * 0.82},${v * 0.88})`;
    g.fillRect(r() * w, y, 1.6, 1.8);
  }
  g.fillStyle = '#07080b';
  for (const y of [140, 186]) g.fillRect(0, y, w, 12);
  g.fillStyle = '#d8e4ff';
  for (const y of [143, 189]) g.fillRect(0, y, w, 4);
  g.fillStyle = '#0a0b0f';
  g.fillRect(156, 74, 200, 42);
  g.fillStyle = '#2e6be0';
  g.fillRect(160, 78, 192, 34);
  type(g, 'LAS VEGAS', 256, 95, 170, 24, "800 #px Arial, sans-serif", '#ffffff');
}

// ---- the screen ----------------------------------------------------------------------------------------------------------------

const heavy = "900 #px 'Arial Black', Arial, sans-serif";
/** The screen is a lens: words stand in the middle, where it is whole, and the colour runs out to its points. */
const page = (bg: readonly [string, string, string], head: string, sub: string, ink: string, move: LedPage['move'], change: LedPage['change'], drawn?: (g: Ctx, w: number, h: number) => void): LedPage => ({
  move, change,
  paint: (g, w, h) => {
    const s = g.createLinearGradient(0, 0, w, 0);
    s.addColorStop(0, bg[0]);
    s.addColorStop(0.5, bg[1]);
    s.addColorStop(1, bg[2]);
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    drawn?.(g, w, h);
    type(g, head, w / 2, h * (sub ? 0.4 : 0.5), w * 0.46, h * 0.44, heavy, ink);
    if (sub) type(g, sub, w / 2, h * 0.76, w * 0.42, h * 0.2, "700 #px 'Segoe UI', Arial, sans-serif", ink);
  },
});
const stripes = (c: string) => (g: Ctx, w: number, h: number): void => {
  g.fillStyle = c;
  for (let i = -2; i < 26; i += 2) {
    g.beginPath();
    g.moveTo((i * w) / 24, h);
    g.lineTo(((i + 1) * w) / 24, h);
    g.lineTo(((i + 3) * w) / 24, 0);
    g.lineTo(((i + 2) * w) / 24, 0);
    g.fill();
  }
};
const crowdOf = (kind: keyof typeof ART, c: string) => (g: Ctx, w: number, h: number): void => {
  for (const x of [0.17, 0.83]) {
    g.save();
    g.translate(w * x, h * 0.56);
    ART[kind](g, h * 0.62, c);
    g.restore();
  }
};
const PAGES: readonly LedPage[] = [
  page(['#0a0a0c', '#2a2c31', '#0a0a0c'], 'LAS VEGAS', 'HOME OF THE RAIDERS', '#f4f6fa', 'rays', 'wipe', stripes('rgba(190,198,210,0.16)')),
  page(['#c41230', '#5a0820', '#1b2f8a'], 'GAME DAY', 'GATES OPEN AT THE NORTH PLAZA', '#ffffff', 'flow', 'blocks', stripes('rgba(255,255,255,0.1)')),
  page(['#ff5a00', '#3a0b52', '#00a6c8'], 'LIVE UNDER THE ROOF', 'CONCERTS ALL WINTER', '#ffe9b0', 'water', 'fade', crowdOf('singer', '#ffb35c')),
  page(['#04203c', '#0b4f8a', '#04203c'], 'HELLO, I-15', 'EYES ON THE ROAD', '#cfeaff', 'drift', 'blinds'),
];
