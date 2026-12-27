import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { Kit, additiveMat, glowMat, vcMat, type GateBox, type PeopleLists } from './interiorKit';
import type { Fitout } from './newFloorKit';
import { uvTo, type Px } from './themedKit';
import { floorRect, gateOf, type Side, type SignSheet } from './walkinKit';
import { mat } from './props';

/*
 * What the small casinos off the Strip share inside (Ellis Island, the Tuscany, Silver Sevens): a room with openings in any of its walls, a stage with its
 * truss, lamps and band, booths, picnic tables, a wall of screens, a flight of stairs that can be climbed. World metres; everything solid is said to the game
 * in the same call that draws it.
 */

export interface Opening {
  side: Side;
  at: number;
  width: number;
  h?: number;
}
export interface Shell {
  /** Its name on the screen; the word Casino, Lounge or Lobby in it says indoors (builder.ts INDOOR_ZONE). */
  name: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h: number;
  /** Sides with no wall of its own (a neighbour's stands there, or glass). */
  open?: readonly Side[];
  openings?: readonly Opening[];
  floor: THREE.MeshStandardMaterial;
  /** Metres one picture of the floor covers. */
  tile?: number;
  wall: number;
  /** The lower part of the wall, and how high it goes. */
  base?: number;
  baseH?: number;
  trim: number;
  /** Null: no ceiling (somebody else's roof is over it). */
  ceiling: number | null;
  /** How far apart the lamps in the ceiling are; 0 for none. */
  cans?: number;
  can?: number;
  lamp?: number;
  power?: number;
}

const T = 0.4;

/** Floor, walls with their openings, base boards and cornice, a ceiling with small lamps let into it, and the room's own light. */
export function roomShell(b: WorldBuilder, s: Shell): void {
  const { x0, x1, z0, z1, h } = s;
  const [cx, cz, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
  const k = new Kit();
  if (s.floor.vertexColors) floorRect(k, s.floor, x0, x1, z0, z1, 0.028, s.tile ?? 4);
  else b.floor(cx, cz, w, d, s.floor, 0.028);
  if (s.ceiling !== null) b.box(cx, h, cz, w, 0.25, d, mat(s.ceiling, 0.85, 0, { emissive: 0xfff0d8, emissiveIntensity: 0.12 }));
  const wall = mat(s.wall, 0.75);
  const baseH = s.baseH ?? 1.1;
  for (const side of ['north', 'south', 'east', 'west'] as const) {
    if (s.open?.includes(side)) continue;
    const alongZ = side === 'east' || side === 'west';
    const [lo, hi] = alongZ ? [z0, z1] : [x0, x1];
    const into = side === 'west' || side === 'north' ? 1 : -1;
    const at = (side === 'east' ? x1 : side === 'west' ? x0 : side === 'north' ? z0 : z1) + (into * T) / 2;
    const seg = (a: number, c: number, y0: number, y1: number): void => {
      if (c - a < 0.05 || y1 - y0 < 0.05) return;
      if (alongZ) b.box(at, y0, (a + c) / 2, T, y1 - y0, c - a, wall, true);
      else b.box((a + c) / 2, y0, at, c - a, y1 - y0, T, wall, true);
      const strip = (color: number, y: number, tall: number, out: number): void => {
        const n = at + into * (T / 2 + out / 2);
        if (alongZ) k.box(vcMat(0.5, 0.1), color, n, y, (a + c) / 2, out, tall, c - a);
        else k.box(vcMat(0.5, 0.1), color, (a + c) / 2, y, n, c - a, tall, out);
      };
      if (y0 < 0.1) {
        if (s.base !== undefined) strip(s.base, baseH / 2, baseH, 0.05);
        strip(s.trim, s.base === undefined ? 0.08 : baseH + 0.03, s.base === undefined ? 0.16 : 0.07, 0.08);
      }
      if (y1 > h - 0.1) strip(s.trim, h - 0.14, 0.22, 0.12);
    };
    let cur = lo;
    for (const o of (s.openings ?? []).filter((q) => q.side === side).sort((p, q) => p.at - q.at)) {
      const [g0, g1] = [o.at - o.width / 2, o.at + o.width / 2];
      seg(cur, g0, 0, h);
      seg(g0, g1, o.h ?? 3.2, h);
      cur = g1;
    }
    seg(cur, hi, 0, h);
  }
  const step = s.cans ?? 3;
  if (s.ceiling !== null && step > 0) {
    const [nx, nz] = [Math.max(1, Math.round((w - 1.6) / step)), Math.max(1, Math.round((d - 1.6) / step))];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) k.can(x0 + 0.8 + ((i + 0.5) * (w - 1.6)) / nx, h - 0.02, z0 + 0.8 + ((j + 0.5) * (d - 1.6)) / nz, 0.13, s.can ?? 0xfff0d2);
  }
  k.flush(b.root);
  b.light(s.lamp ?? 0xffe6bc, s.power ?? 14, Math.max(14, Math.max(w, d) * 0.9), cx, Math.min(h - 0.8, 5), cz, 0.9);
  b.zone(s.name, x0, x1, z0, z1);
}

/**
 * The gate of a room with walls of glass: what is in it is drawn for whoever looks in from the street, along the whole of each glass wall and from farther
 * off than through a door (interiorKit.ts gateOpen: 40 m from the doorway, and it must be before him).
 */
export function glassGate(s: Shell | Pick<Shell, 'x0' | 'x1' | 'z0' | 'z1' | 'h'>, glass: readonly Side[], doors: { side: Side; at: number; width: number }[], far = true): GateBox {
  const g = gateOf(s.x0, s.x1, s.z0, s.z1, s.h, doors);
  for (const side of glass) {
    const alongZ = side === 'west' || side === 'east';
    const [lo, hi] = alongZ ? [s.z0, s.z1] : [s.x0, s.x1];
    const n = Math.max(1, Math.round((hi - lo) / 6));
    const [nx, nz] = [side === 'west' ? -1 : side === 'east' ? 1 : 0, side === 'north' ? -1 : side === 'south' ? 1 : 0];
    for (let i = 0; i < n; i++) for (const out of far ? [0, 39] : [0]) {
      const a = lo + ((i + 0.5) * (hi - lo)) / n;
      const [x, z] = alongZ ? [side === 'west' ? s.x0 : s.x1, a] : [a, side === 'north' ? s.z0 : s.z1];
      g.doors.push({ x: x + nx * out, z: z + nz * out, nx, nz, half: (hi - lo) / n / 2 + (out ? 12 : 0) });
    }
  }
  return g;
}

/** A picture of the sheet lying flat, its top toward -z (before `ry`). */
export function flat(k: Kit, sheet: SignSheet, px: Px, x: number, y: number, z: number, w: number, d: number, ry = 0): void {
  const g = new THREE.PlaneGeometry(w, d);
  uvTo(g, px, sheet.size);
  g.rotateX(-Math.PI / 2);
  k.add(g, sheet.lit(0.6), 0xffffff, x, y, z, ry);
}

// ---------------------------------------------------------------- screens

const FIELD = ['#1f7a3a', '#26863f'];
/** What is on: a football field, a court, a rink, a race, a score table. No team and no league is anybody's. */
export function sport(g: CanvasRenderingContext2D, w: number, h: number, what: number): void {
  const box = (c: string, x: number, y: number, bw: number, bh: number): void => {
    g.fillStyle = c;
    g.fillRect(x * w, y * h, bw * w, bh * h);
  };
  const dot = (c: string, x: number, y: number, r: number): void => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x * w, y * h, r * h, 0, Math.PI * 2);
    g.fill();
  };
  const team = (n: number, a: string, c: string, seed: number): void => {
    for (let i = 0; i < n; i++) {
      const [x, y] = [0.12 + ((i * 37 + seed * 11) % 76) / 100, 0.28 + ((i * 53 + seed * 7) % 56) / 100];
      box(i % 2 ? a : c, x - 0.012, y - 0.05, 0.024, 0.09);
      dot('#e8b890', x, y - 0.075, 0.028);
    }
  };
  if (what % 5 === 0) {
    for (let i = 0; i < 10; i++) box(FIELD[i % 2], i / 10, 0, 0.101, 1);
    for (let i = 1; i < 10; i++) box('#e8f2e8', i / 10, 0.12, 0.004, 0.8);
    team(11, '#c8202a', '#f2f2f2', 3);
  } else if (what % 5 === 1) {
    box('#c8843c', 0, 0, 1, 1);
    box('#a8682a', 0.02, 0.18, 0.2, 0.62);
    box('#a8682a', 0.78, 0.18, 0.2, 0.62);
    box('#f4ead8', 0.497, 0, 0.006, 1);
    team(10, '#2a4ad8', '#f0c030', 8);
    dot('#e06a1c', 0.55, 0.3, 0.03);
  } else if (what % 5 === 2) {
    box('#e6eef4', 0, 0, 1, 1);
    box('#c8202a', 0.497, 0, 0.006, 1);
    for (const x of [0.33, 0.67]) box('#2a5ad8', x, 0, 0.012, 1);
    team(10, '#1a1a22', '#2a8a4a', 5);
  } else if (what % 5 === 3) {
    box('#7ab0d8', 0, 0, 1, 0.36);
    box('#3a7a3a', 0, 0.32, 1, 0.16);
    box('#a8784a', 0, 0.46, 1, 0.54);
    box('#f4f4f4', 0, 0.45, 1, 0.02);
    for (let i = 0; i < 6; i++) {
      const [x, y] = [0.12 + i * 0.14, 0.62 + (i % 3) * 0.08];
      box(['#5a3420', '#2a1a12', '#8a5a34'][i % 3], x, y, 0.09, 0.08);
      box(['#d83a3a', '#2a5ad8', '#e8c02a'][i % 3], x + 0.035, y - 0.08, 0.025, 0.09);
      for (const q of [0.005, 0.035, 0.06, 0.08]) box('#2a1a12', x + q, y + 0.08, 0.007, 0.08);
    }
  } else {
    box('#0c1420', 0, 0, 1, 1);
    g.font = `bold ${Math.round(h * 0.1)}px Arial, sans-serif`;
    g.textBaseline = 'middle';
    const rows = [['CATS', '-3.5', '-160'], ['DOGS', '+3.5', '+140'], ['PIGEONS', '-1.5', '-115'], ['LIZARDS', '+1.5', '-105'], ['OVER', '44.5', '-110'], ['UNDER', '44.5', '-110']];
    for (const [i, r] of rows.entries()) {
      box(i % 2 ? '#132238' : '#101a2a', 0.02, 0.05 + i * 0.152, 0.96, 0.145);
      for (const [j, t] of r.entries()) {
        g.fillStyle = ['#ffffff', '#ffd23a', '#5af08a'][j];
        g.textAlign = j ? 'right' : 'left';
        g.fillText(t, w * [0.05, 0.68, 0.95][j], h * (0.122 + i * 0.152));
      }
    }
  }
  if (what % 5 !== 4) {
    box('rgba(8,10,16,0.82)', 0, 0.88, 1, 0.12);
    g.fillStyle = '#ffffff';
    g.font = `bold ${Math.round(h * 0.09)}px Arial, sans-serif`;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillText(['HOME 21  AWAY 17   4TH', 'HOME 88  AWAY 91   Q4', 'HOME 2  AWAY 2   OT', 'RACE 7   1 MINUTE TO POST'][what % 5], w * 0.03, h * 0.945, w * 0.94);
  }
}

/** Screens cut once on a room's sheet, for any number of sets: their places on it. */
export const screens = (f: Fitout, n = 5, w = 200, h = 112): Px[] => Array.from({ length: n }, (_, i) => f.sheet.add(w, h, (g, pw, ph) => sport(g, pw, ph, i)));

/** A set on a wall or a bracket: `rot` the way it looks. */
export function tv(k: Kit, sheet: SignSheet, px: Px, x: number, y: number, z: number, w: number, rot: number): void {
  const h = w * 0.56;
  k.at(x, y, z, rot, () => {
    k.box(vcMat(0.4), 0x101014, 0, 0, 0, w + 0.08, h + 0.08, 0.07);
    sheet.quad(k, px, 0, 0, 0.045, w, h);
  });
}

// ---------------------------------------------------------------- seats and tables

/** A spot by a thing that stands turned by quarter turns: `u` to its right as it looks out, `n` before it. */
export const by = (x: number, z: number, rot: number) => (u: number, n: number): [number, number] => [x + Math.cos(rot) * u + Math.sin(rot) * n, z - Math.sin(rot) * u + Math.cos(rot) * n];
/** Its floor as a rectangle: from u0 to u1 and n0 to n1. */
export function foot(at: (u: number, n: number) => [number, number], u0: number, u1: number, n0: number, n1: number): [number, number, number, number] {
  const [[ax, az], [cx, cz]] = [at(u0, n0), at(u1, n1)];
  return [Math.min(ax, cx), Math.max(ax, cx), Math.min(az, cz), Math.max(az, cz)];
}

/** A booth: two benches with high backs, a table between them. `rot`: across the table from bench to bench is its own x. */
export function booth(f: Fitout, x: number, z: number, rot: number, cloth: number, top: number, guest = false, wood = 0x3a2418): void {
  const at = by(x, z, rot);
  for (const s of [-1, 1]) {
    f.b.collider(...foot(at, s * 1.26, s * 0.72, -0.62, 0.62), 0, 0.46, true);
    f.b.collider(...foot(at, s * 1.4, s * 1.2, -0.62, 0.62), 0, 1.15, true);
    const [sx, sz] = at(s * 0.92, 0);
    if (!(guest && s < 0)) f.b.seat({ kind: 'chair', x: sx, y: 0, z: sz, h: 0.47, yaw: rot - (s * Math.PI) / 2, furniture: true, reach: 1.6 });
  }
  f.b.collider(...foot(at, -0.42, 0.42, -0.55, 0.55), 0, 0.76, true);
  f.draw((k, ppl) => {
    k.at(x, 0, z, rot, () => {
      for (const s of [-1, 1]) {
        k.box(vcMat(0.6), wood, s * 0.99, 0.17, 0, 0.6, 0.34, 1.26);
        k.box(vcMat(0.8), cloth, s * 0.96, 0.4, 0, 0.56, 0.14, 1.24);
        k.box(vcMat(0.8), cloth, s * 1.27, 0.78, 0, 0.12, 0.66, 1.24);
        k.box(vcMat(0.6), wood, s * 1.35, 0.6, 0, 0.06, 1.2, 1.3);
        k.box(vcMat(0.6), wood, s * 1.31, 1.16, 0, 0.18, 0.06, 1.32);
      }
      k.box(vcMat(0.35), top, 0, 0.74, 0, 0.86, 0.05, 1.12);
      k.cyl(vcMat(0.4, 0.6), 0x24221f, 0, 0.37, 0, 0.05, 0.05, 0.7, 8);
      k.box(vcMat(0.4, 0.6), 0x24221f, 0, 0.03, 0, 0.5, 0.05, 0.5);
      k.cyl(vcMat(0.4), 0xb8202a, 0.08, 0.83, -0.42, 0.035, 0.035, 0.14, 8);
      k.cyl(vcMat(0.4), 0xe8c23a, -0.06, 0.82, -0.44, 0.03, 0.03, 0.12, 8);
      k.box(vcMat(0.7), 0xf2ede2, 0.2, 0.79, 0.3, 0.2, 0.01, 0.28, 0.2);
    });
    if (guest) {
      const [gx, gz] = at(-0.94, 0);
      ppl.seated.push({ x: gx, y: 0.02, z: gz, rot: rot + Math.PI / 2, shirt: [0x2a5ad8, 0xd83a3a, 0x2a9a5a, 0xe8a02a, 0x5a6a3a][Math.abs(Math.round(x * 3 + z)) % 5] });
    }
  });
}

/** A square table and four straight chairs with wooden slats, two of them free. */
export function patioTable(f: Fitout, x: number, z: number, top: number, slat: number, frame: number, guests: number): void {
  f.solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0.76, (k) => {
    k.box(vcMat(0.35), top, x, 0.74, z, 0.92, 0.05, 0.92);
    k.cyl(vcMat(0.4, 0.6), frame, x, 0.37, z, 0.05, 0.05, 0.7, 8);
    k.box(vcMat(0.4, 0.6), frame, x, 0.03, z, 0.55, 0.05, 0.55, Math.PI / 4);
    k.cyl(vcMat(0.3), 0xe0a83a, x + 0.2, 0.86, z - 0.16, 0.04, 0.035, 0.18, 8);
  });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const [cx, cz] = [x + Math.sin(a) * 0.86, z + Math.cos(a) * 0.86];
    const taken = i < guests;
    f.b.collider(cx - 0.24, cx + 0.24, cz - 0.24, cz + 0.24, 0, 0.45, true);
    if (!taken) f.b.seat({ kind: 'chair', x: cx, y: 0, z: cz, h: 0.47, yaw: a + Math.PI, furniture: true, reach: 1.4 });
    f.draw((k, ppl) => {
      k.at(cx, 0, cz, a + Math.PI, () => {
        k.box(vcMat(0.6), slat, 0, 0.45, 0.02, 0.44, 0.04, 0.42);
        for (const y of [0.62, 0.74, 0.86]) k.box(vcMat(0.6), slat, 0, y, -0.21, 0.42, 0.08, 0.025);
        for (const s of [-1, 1]) {
          k.box(vcMat(0.4, 0.6), frame, s * 0.22, 0.46, -0.21, 0.03, 0.92, 0.03);
          k.box(vcMat(0.4, 0.6), frame, s * 0.22, 0.23, 0.2, 0.03, 0.46, 0.03);
        }
      });
      if (taken) ppl.seated.push({ x: cx, y: 0.02, z: cz, rot: a + Math.PI, shirt: [0xd83a3a, 0x2a5ad8, 0xe8a02a, 0x2a9a5a, 0xf2f2f2][Math.abs(Math.round(x * 7 + z * 3 + i)) % 5] });
    });
  }
}

/** A flight of steps up along +n of `rot` from (x, z), `w` wide: every tread is there for him to walk on. Returns where the last one ends (n). */
export function stairs(f: Fitout, x: number, z: number, rot: number, w: number, rise: number, look: { tread: number; side: number; rail: number }): number {
  const n = Math.ceil(rise / 0.2);
  const [up, run] = [rise / n, 0.34];
  const at = by(x, z, rot);
  for (let i = 0; i < n; i++) f.b.collider(...foot(at, -w / 2, w / 2, i * run, (i + 1) * run), 0, (i + 1) * up, false);
  const len = n * run;
  f.draw((k) => k.at(x, 0, z, rot, () => {
    for (let i = 0; i < n; i++) {
      k.box(vcMat(0.6), look.tread, 0, (i + 1) * up - 0.03, (i + 0.5) * run, w, 0.06, run + 0.03);
      k.box(vcMat(0.7), look.side, 0, (i + 0.5) * up, i * run + 0.02, w - 0.04, up, 0.03);
    }
    const slope = Math.atan2(rise, len);
    const long = Math.hypot(rise, len);
    for (const s of [-1, 1]) {
      k.box(vcMat(0.6, 0.2), look.side, s * (w / 2 + 0.03), rise / 2 - 0.05, len / 2, 0.06, 0.34, long, 0, -slope);
      k.box(vcMat(0.4, 0.6), look.rail, s * (w / 2 + 0.03), rise / 2 + 1, len / 2, 0.05, 0.06, long, 0, -slope);
      for (let i = 0; i <= n; i += 3) k.box(vcMat(0.4, 0.6), look.rail, s * (w / 2 + 0.03), i * up + 0.5, i * run, 0.035, 1, 0.035);
    }
  }));
  return len;
}

// ---------------------------------------------------------------- the stage

export interface Stage {
  /** The middle of its front edge, and the way it looks out over the room. */
  x: number;
  z: number;
  rot: number;
  w: number;
  d: number;
  /** The height of the truss, and what hangs at the back. */
  truss: number;
  curtain: number;
  /** Stars let into the cloth. */
  stars?: boolean;
  screen?: { px: Px; w: number; y: number };
  lamps: readonly number[];
  band: boolean;
  /** Who is on: shirts of the singer, then the others. */
  shirts: readonly number[];
}
/** Low enough for him to step up on (catPhysics.ts CAT_STEP). */
export const DECK_Y = 0.48;

/** One lamp of the truss: a can, its lens, and a thin cone of light down to the boards. */
function spot(k: Kit, x: number, y: number, z: number, lean: number, len: number, color: number): void {
  k.cyl(vcMat(0.5), 0x101013, x, y, z, 0.08, 0.11, 0.28, 10, 0, -lean);
  k.cyl(glowMat(), color, x, y - 0.15 * Math.cos(lean), z + -0.15 * Math.sin(lean), 0.1, 0.1, 0.02, 10, 0, -lean);
  const g = new THREE.CylinderGeometry(0.09, 0.62, len, 14, 1, true);
  const c = new Float32Array(g.attributes.position.count * 3);
  const t = new THREE.Color(color);
  for (let i = 0; i < c.length / 3; i++) if (g.attributes.position.getY(i) > 0) c.set([t.r * 0.12, t.g * 0.12, t.b * 0.12], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.translate(0, -len / 2 - 0.14, 0);
  g.rotateX(-lean);
  k.painted(g, additiveMat(), x, y, z);
}

function guitar(k: Kit, x: number, z: number, body: number): void {
  k.at(x, DECK_Y + 1.02, z + 0.2, 0, () => {
    const lean = 0.42;
    const put = (c: number, along: number, up: number, w: number, h: number, d: number): void => k.box(vcMat(0.3, 0.2), c, along * Math.cos(lean) - up * Math.sin(lean), along * Math.sin(lean) + up * Math.cos(lean), 0, w, h, d, 0, 0, lean);
    put(body, -0.1, 0, 0.26, 0.3, 0.05);
    put(body, 0.1, 0, 0.2, 0.22, 0.05);
    put(0xf0ece0, -0.02, 0, 0.16, 0.1, 0.06);
    put(0x7a4a24, 0.42, 0, 0.5, 0.045, 0.035);
    put(0x2a1810, 0.74, 0.01, 0.16, 0.08, 0.03);
  });
}

function drums(k: Kit, z: number, shell: number): void {
  const y = DECK_Y;
  k.box(vcMat(0.9), 0x2c2c34, 0, y + 0.006, z, 2.1, 0.012, 1.5);
  const drum = (x: number, up: number, dz: number, r: number, h: number, rx: number): void => {
    k.cyl(vcMat(0.3, 0.2), shell, x, y + up, z + dz, r, r, h, 18, 0, rx);
    for (const s of [-1, 1]) k.cyl(vcMat(0.4), s > 0 ? 0xeceae2 : 0xc8ccd4, x, y + up + s * (h / 2) * Math.cos(rx), z + dz + s * (h / 2) * Math.sin(rx), r * 1.02, r * 1.02, 0.015, 18, 0, rx);
  };
  drum(0, 0.3, 0.1, 0.29, 0.4, Math.PI / 2);
  drum(-0.2, 0.74, 0.02, 0.14, 0.2, 0.3);
  drum(0.2, 0.74, 0.02, 0.14, 0.2, 0.3);
  drum(-0.52, 0.42, -0.35, 0.19, 0.38, 0);
  drum(0.44, 0.56, -0.35, 0.17, 0.13, 0);
  for (const [x, up, dz, r, lean] of [[-0.66, 1.14, 0, 0.22, 0.16], [0.68, 1.22, 0, 0.25, -0.18], [0.76, 0.88, -0.32, 0.16, 0]] as const) {
    k.cyl(vcMat(0.25, 0.8), 0xd8a838, x, y + up, z + dz, 0.03, r, 0.022, 18, 0, 0, lean);
    k.cyl(vcMat(0.4, 0.6), 0x8a8e96, x, y + up / 2, z + dz, 0.01, 0.01, up, 6);
  }
}

export function stage(f: Fitout, s: Stage): void {
  const at = by(s.x, s.z, s.rot);
  const { w, d } = s;
  f.b.collider(...foot(at, -w / 2, w / 2, -d, 0), 0, DECK_Y, false);
  for (const q of [-1, 1]) f.b.collider(...foot(at, q * (w / 2 - 0.85), q * (w / 2 - 0.15), -0.75, -0.15), 0, DECK_Y + 1.5, true); // the speakers
  if (s.band) f.b.collider(...foot(at, -0.95, 0.95, -d + 0.4, -d + 1.7), 0, DECK_Y + 1, true);
  f.draw((k, ppl) => {
    k.at(s.x, 0, s.z, s.rot, () => {
      k.box(vcMat(0.7), 0x17171b, 0, DECK_Y / 2, -d / 2, w, DECK_Y, d);
      for (let i = 0; i < Math.floor(w / 0.6); i++) k.box(vcMat(0.6), i % 2 ? 0x34302c : 0x2c2926, -w / 2 + 0.3 + i * 0.6, DECK_Y + 0.004, -d / 2, 0.58, 0.008, d - 0.05);
      k.box(glowMat(), s.lamps[0], 0, DECK_Y - 0.05, 0.012, w, 0.03, 0.02);
      // the cloth at the back, in folds
      const tall = s.truss + 0.2 - DECK_Y;
      const g = new THREE.PlaneGeometry(w - 0.06, tall, Math.round(w * 12), 1);
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9 + Math.sin(p.getX(i) * 3.1)) * 0.06);
      g.computeVertexNormals();
      k.add(g, vcMat(0.85), s.curtain, 0, DECK_Y + tall / 2, -d + 0.14);
      if (s.stars) for (let i = 0; i < w * 16; i++) k.box(glowMat(), [0xffffff, 0xbfd8ff, 0xffe8c0][i % 3], -w / 2 + 0.2 + ((i * 61) % 97) * ((w - 0.4) / 97), DECK_Y + 0.4 + ((i * 37) % 89) * ((tall - 0.6) / 89), -d + 0.23, 0.02, 0.02, 0.01);
      // the truss and its lamps
      const [ty, tz] = [s.truss, -0.5];
      for (const a of [-1, 1]) for (const c of [-1, 1]) k.box(vcMat(0.35, 0.7), 0xa0a6b0, 0, ty + a * 0.13, tz + c * 0.13, w, 0.035, 0.035);
      for (let i = 0; i < Math.round(w / 0.4); i++) for (const c of [-1, 1]) k.box(vcMat(0.35, 0.7), 0xa0a6b0, -w / 2 + 0.2 + i * 0.4, ty, tz + c * 0.13, 0.46, 0.02, 0.02, 0, 0, i % 2 ? 0.6 : -0.6);
      const lean = Math.atan2(d * 0.55, ty - DECK_Y);
      const n = Math.max(4, Math.round(w / 1.1));
      for (let i = 0; i < n; i++) spot(k, -w / 2 + ((i + 0.5) * w) / n, ty - 0.34, tz, lean, (ty - 0.4 - DECK_Y) / Math.cos(lean), s.lamps[i % s.lamps.length]);
      // speakers, monitors, amplifiers
      for (const q of [-1, 1]) {
        k.box(vcMat(0.7), 0x101013, q * (w / 2 - 0.5), DECK_Y + 0.75, -0.45, 0.62, 1.5, 0.56);
        for (const [y, r] of [[0.42, 0.22], [0.98, 0.22], [1.34, 0.09]]) k.cyl(vcMat(0.8), 0x2a2a30, q * (w / 2 - 0.5), DECK_Y + y, -0.165, r, r, 0.02, 14, 0, Math.PI / 2);
        k.box(vcMat(0.7), 0x141417, q * w * 0.2, DECK_Y + 0.14, -0.3, 0.6, 0.26, 0.36, 0, 0.5);
        if (s.band) {
          k.box(vcMat(0.8), 0x17171a, q * (w / 2 - 1.3), DECK_Y + 0.45, -d + 0.6, 0.72, 0.9, 0.36);
          k.box(vcMat(0.6), 0xb8b0a0, q * (w / 2 - 1.3), DECK_Y + 0.8, -d + 0.785, 0.66, 0.08, 0.01);
          k.box(glowMat(), 0xff3020, q * (w / 2 - 1.3) + 0.28, DECK_Y + 0.8, -d + 0.795, 0.025, 0.025, 0.01);
        }
      }
      // the microphone in the middle
      k.cyl(vcMat(0.4, 0.6), 0x202024, 0, DECK_Y + 0.02, -0.8, 0.16, 0.17, 0.03, 14);
      k.cyl(vcMat(0.4, 0.6), 0x8a8e96, 0, DECK_Y + 0.72, -0.8, 0.012, 0.012, 1.42, 6);
      k.cyl(vcMat(0.4, 0.6), 0x202024, 0, DECK_Y + 1.46, -0.84, 0.028, 0.02, 0.16, 8, 0, -0.9);
      if (s.band) {
        drums(k, -d + 1.05, 0xb0181e);
        guitar(k, -w * 0.26, -1.25, 0xc8781c);
        guitar(k, w * 0.26, -1.35, 0x2a5a8a);
      }
      if (s.screen) {
        const { w: sw, y } = s.screen;
        k.box(vcMat(0.4), 0x0c0c10, 0, y, -d + 0.34, sw + 0.16, sw * 0.5 + 0.16, 0.14);
        f.sheet.quad(k, s.screen.px, 0, y, -d + 0.42, sw, sw * 0.5);
      }
    });
    const who = (u: number, n: number, i: number, turn = 0): void => {
      const [px, pz] = at(u, n);
      ppl.standing.push({ x: px, y: DECK_Y, z: pz, rot: s.rot + turn, shirt: s.shirts[i % s.shirts.length] });
    };
    who(0, -1.2, 0);
    if (s.band) {
      who(-w * 0.26, -1.25, 1, 0.25);
      who(w * 0.26, -1.35, 2, -0.25);
      const [dx, dz] = at(0, -d + 0.62);
      ppl.seated.push({ x: dx, y: DECK_Y, z: dz, rot: s.rot, shirt: s.shirts[3 % s.shirts.length] });
    }
  });
}

// ---------------------------------------------------------------- light on the ceiling

/** A ribbon of light under a dark ceiling, round and round: `pts` its bends; it is a band with a lit underside and a gold side. */
export function ribbon(k: Kit, pts: readonly (readonly [number, number])[], y: number, side: number, glow: number, width = 0.14, closed = true): void {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'centripetal');
  const n = Math.max(12, Math.round(curve.getLength() / 0.55));
  const at = curve.getSpacedPoints(n);
  for (let i = 1; i <= n; i++) {
    const [a, c] = [at[i - 1], at[i]];
    const len = a.distanceTo(c);
    const ry = -Math.atan2(c.z - a.z, c.x - a.x);
    k.box(vcMat(0.4, 0.3), side, (a.x + c.x) / 2, y, (a.z + c.z) / 2, len + 0.03, 0.16, width, ry);
    k.box(glowMat(), glow, (a.x + c.x) / 2, y - 0.085, (a.z + c.z) / 2, len + 0.03, 0.02, width * 0.8, ry);
  }
}

/** A heater like a glass tower with a flame in it. */
export function heater(f: Fitout, x: number, z: number): void {
  f.solid(x - 0.28, x + 0.28, z - 0.28, z + 0.28, 2.1, (k) => {
    k.box(vcMat(0.5, 0.5), 0x24211e, x, 0.36, z, 0.56, 0.72, 0.56);
    k.cyl(glowMat(), 0xff9a40, x, 1.25, z, 0.03, 0.07, 1, 8);
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(vcMat(0.4, 0.7), 0x8a8680, x + dx * 0.17, 1.3, z + dz * 0.17, 0.03, 1.2, 0.03, 0, dz * 0.07, -dx * 0.07);
    k.cyl(vcMat(0.4, 0.7), 0x8a8680, x, 2, z, 0.3, 0.42, 0.1, 4, Math.PI / 4);
  });
}
/** Whoever only stands about: where, and the way he looks. */
export const idlers = (f: Fitout, list: readonly (readonly [number, number, number, number])[]): void => f.draw((_k, ppl: PeopleLists) => {
  for (const [x, z, rot, shirt] of list) ppl.standing.push({ x, z, rot, shirt });
});
