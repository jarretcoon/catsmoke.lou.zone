// The World Market Center (Jon Jerde, 2005 to 2008; the Expo 2020): ten storeys of tan concrete with small square windows and a curtain of steel hung on
// their front, its hem a great bow lined with light; the dark grey tower with pale slabs leaning on it; the deep red one with a wedge of glass; and the
// letters on the corner. Furniture for the trade, so its doors say so. Where everything stands: heroMarketPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { SITE_PAVING } from '../world/buildingKit.ts';
import '../world/downtownCatalogs.ts';
import { Clad, cladding } from './bentSkin.ts';
import type { RGB } from './bentSkin.ts';
import { boards, gravel, hang, inside, scrub, way, wob } from './downtownKit.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { Faces, outward, PAVED_Y, tint } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import { Pile } from './heroNynyKit.ts';
import { lit, picture, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import * as M from './heroMarketPlan.ts';
import { clearing } from './laneClear.ts';
import { fill, HEAVY, SANS, shop, type } from './placeKit.ts';
import { clearSolid, raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { lampGround } from '../world/groundGlow.ts';

const O = { x: 1470, z: -5880 };
const [X, Z] = [(x: number): number => x - O.x, (z: number): number => z - O.z];

type Line = readonly [P, P];
/** A wall's own measures: `s` along it from the left for who looks at it, `y` up, `out` toward them. */
function on([p, q]: Line): { long: number; at: (s: number, y: number, out?: number) => V } {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const [ux, uz] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
  return { long, at: (s, y, out = 0) => [p[0] + ux * s - uz * out, y, p[1] + uz * s + ux * out] };
}
const FRONT = on(M.FRONT);

/** What the lamps throw on each kind of wall after dark. */
const LIGHTS = {
  tan: (p: V): RGB => { const k = 0.1 + 0.42 * Math.exp(-p[1] / 13); return [k, k * 0.8, k * 0.46]; },
  // blue and violet pools on the steel, high up
  steel: (p: V): RGB => {
    const s = (p[0] - M.FRONT[0][0]) * 0.489 - (p[2] - M.FRONT[0][1]) * 0.8726;
    const pool = (at: number, y: number, r: number): number => Math.exp(-(((s - at) / r) ** 2) - ((p[1] - y) / (r * 1.5)) ** 2);
    const [v, w] = [pool(58, 27, 11) + pool(112, 27, 11), pool(87, 6, 26)];
    return [0.13 + v * 0.62 + w * 0.3, 0.12 + v * 0.38 + w * 0.26, 0.2 + v * 0.72 + w * 0.22];
  },
  grey: (p: V): RGB => { const k = 0.05 + 0.05 * Math.exp(-p[1] / 20); return [k, k, k * 1.3]; },
  slab: (p: V): RGB => { const k = 0.1 + 0.6 * Math.exp(-p[1] / 24); return [k * 0.98, k, k * 1.02]; },
  red: (p: V): RGB => { const k = 0.08 + 0.3 * Math.exp(-p[1] / 20); return [k, k * 0.72, k * 0.95]; },
  white: (p: V): RGB => { const k = 0.16 + 0.34 * Math.exp(-p[1] / 7); return [k, k * 0.94, k * 0.84]; },
} as const;
let kind: keyof typeof LIGHTS = 'tan';
const HUE: Record<keyof typeof LIGHTS, RGB> = { tan: [0.82, 0.62, 0.38], steel: [0.5, 0.53, 0.58], grey: [0.27, 0.3, 0.36], slab: [0.68, 0.7, 0.7], red: [0.42, 0.15, 0.1], white: [0.92, 0.91, 0.88] };

/** Panels with their joints, in light grey: every building's colour comes over it. Eight metres by eight, in half panels of four by two. */
function panels(b: DistrictBuilder): THREE.Texture {
  const t = picture(b, 256, 256, (g) => {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
      const k = Math.round(wob(i + 3, j) * 18);
      fill(g, `rgb(${236 - k},${236 - k},${236 - k})`, i * 128, j * 64, 128, 64);
    }
    for (let i = 0; i < 700; i++) fill(g, i % 2 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)', b.rand() * 256, b.rand() * 256, 3, 3);
    for (const y of [0, 64, 128, 192]) fill(g, 'rgba(0,0,0,0.34)', 0, y, 256, 1.5);
    for (const x of [0, 128]) fill(g, 'rgba(0,0,0,0.34)', x, 0, 1.5, 256);
  });
  t.repeat.set(1 / 8, 1 / 8);
  return t;
}

/** Glass: a small square window (dark, or lit), and a wall of glass in bars with its floors. */
const PANE = [0, 0.25] as const;
const PANE_LIT = [0.25, 0.5] as const;
const WALL = [0.5, 1] as const;
function glazing(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const paint = (dark: boolean) => (g: Ctx): void => {
    for (const x of [0, 32]) {
      fill(g, dark ? '#0b0a08' : '#4d3d28', x, 0, 32, 64);
      fill(g, dark ? (x ? '#e8b45a' : '#0c0f16') : '#26303c', x + 3, 7, 26, 57);
    }
    fill(g, dark ? '#0a0f1a' : '#33495c', 64, 0, 64, 64);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const k = wob(i, j + 4);
      fill(g, dark ? (k > 0.45 ? `rgba(255,214,130,${0.35 + k * 0.5})` : '#0d1422') : `rgba(150,190,215,${0.12 + k * 0.3})`, 64 + i * 16 + 1, j * 16 + 1, 14, 12);
    }
  };
  const [day, night] = [false, true].map((d) => picture(b, 128, 64, paint(d)));
  return lit(b, { map: day, emissiveMap: night, metalness: 0.4, roughness: 0.18 }, 0, 0.7);
}

function* tan(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [skin, glass, gold, dark, hem] = [new Clad(O, (p) => LIGHTS[kind](p)), new Faces(O), new Faces(O), new Faces(O), new Faces(O)];
  const wear = (k: keyof typeof LIGHTS, by = 1): void => {
    kind = k;
    skin.hue = [HUE[k][0] * by, HUE[k][1] * by, HUE[k][2] * by];
  };
  wear('tan');
  skin.block(M.TAN, 0, M.TAN_TOP, { cell: 8 });
  /** Small square windows in rows; `free`: whether there is one at this place. */
  const grid = (line: Line, y0: number, y1: number, free: (s: number, y: number) => boolean, seed: number): void => {
    const w = on(line);
    const n = Math.floor((w.long - 5) / 5.3);
    for (let i = 0; i < n; i++) for (let y = y0, j = 0; y < y1; y += 5.1, j++) {
      const s = w.long / 2 + (i - (n - 1) / 2) * 5.3;
      if (!free(s, y)) continue;
      const [u0, u1] = wob(i + seed, j) > 0.72 ? PANE_LIT : PANE;
      glass.quad(w.at(s - 0.7, y, 0.06), w.at(s + 0.7, y, 0.06), w.at(s + 0.7, y + 1.4, 0.06), w.at(s - 0.7, y + 1.4, 0.06), u0 + 0.004, u1 - 0.004, 0, 1);
    }
  };
  const C = M.CURTAIN;
  grid(M.FRONT, 5, 44, (s, y) => (s < C.s0 - 1 || s > C.s1 + 1 || M.hem(s - 1.4) > y + 3 && M.hem(s + 1.4) > y + 3) && Math.abs(s - M.ARCH.s) > (y < 11 ? 25 : 0), 1);
  // a tall slot, wide at its foot, in the middle of each end, with a line of gold light on both its edges
  for (const [k, line] of [M.SOUTH, M.NORTH].entries()) {
    const w = on(line);
    const mid = w.long / 2;
    grid(line, 5, 44, (s, y) => Math.abs(s - mid) > 9.4 - y * 0.11, 5 + k * 9);
    dark.quad(w.at(mid - 7.4, 0, 0.05), w.at(mid + 7.4, 0, 0.05), w.at(mid + 1.8, M.TAN_TOP + 0.02, 0.05), w.at(mid - 1.8, M.TAN_TOP + 0.02, 0.05));
    for (const s of [-1, 1]) {
      const [a, c, d, e] = [w.at(mid + s * 7.4, 0, 0.1), w.at(mid + s * 7.8, 0, 0.1), w.at(mid + s * 2.2, M.TAN_TOP, 0.1), w.at(mid + s * 1.8, M.TAN_TOP, 0.1)];
      if (s > 0) gold.quad(a, c, d, e);
      else gold.quad(c, a, e, d);
    }
  }
  grid(M.BACK, 10, 44, () => true, 21);
  yield 'tan walls';

  // the curtain: steel plates that swell out a little, from the hem up over the roof's edge
  wear('steel');
  const [n, m] = [30, 7];
  const bulge = (s: number, y: number): number => 1.5 + 2.6 * Math.cos(((s - (C.s0 + C.s1) / 2) / (C.s1 - C.s0)) * Math.PI) * (0.6 + 0.4 * Math.sin((y / C.top) * Math.PI));
  const cut = (i: number): number => { const t = (i / n) * 2 - 1; return (C.s0 + C.s1) / 2 + ((C.s1 - C.s0) / 2) * Math.sin((t * Math.PI) / 2); }; // (closer together at both ends, where the hem climbs)
  for (let i = 0; i < n; i++) {
    const [s0, s1] = [cut(i), cut(i + 1)];
    const [h0, h1] = [M.hem(s0), M.hem(s1)];
    for (let j = 0; j < m; j++) {
      const e = (s: number, h: number, t: number): V => { const y = h + (C.top - h) * t; return FRONT.at(s, y, bulge(s, y)); };
      if (C.top - Math.min(h0, h1) < 0.05) continue;
      skin.flat(e(s0, h0, j / m), e(s1, h1, j / m), e(s1, h1, (j + 1) / m), e(s0, h0, (j + 1) / m));
    }
    // its hem: dark by day, a line of light behind it at night
    const [a, c] = [FRONT.at(s0, h0, bulge(s0, h0)), FRONT.at(s1, h1, bulge(s1, h1))];
    const [a0, c0] = [FRONT.at(s0, h0, 0.1), FRONT.at(s1, h1, 0.1)];
    hem.quad(a0, c0, c, a);
    hem.quad(c0, a0, a, c);
    // its top and back, seen from the high floors across the way
    const [t0, t1] = [FRONT.at(s0, C.top, bulge(s0, C.top)), FRONT.at(s1, C.top, bulge(s1, C.top))];
    const [r0, r1] = [FRONT.at(s0, C.top, 0.6), FRONT.at(s1, C.top, 0.6)];
    skin.flat(t0, t1, r1, r0, 0.9);
    skin.flat([r1[0], M.TAN_TOP, r1[2]], [r0[0], M.TAN_TOP, r0[2]], r0, r1, 0.7);
  }
  yield 'curtain';

  // the bow over the doors, a wall of glass under it
  const A = M.ARCH;
  const bow = new Faces(O);
  const h = (s: number): number => A.tall * Math.sqrt(Math.max(0, 1 - ((s - A.s) / A.half) ** 2));
  const parts = 20;
  for (let i = 0; i < parts; i++) {
    const [s0, s1] = [i, i + 1].map((k) => A.s - A.half * Math.cos((k / parts) * Math.PI));
    const [h0, h1] = [h(s0), h(s1)];
    const e = (s: number, y: number, d: number): V => FRONT.at(s, y, d);
    const lip = (y: number): number => y + 0.7 + 0.5 * (y / A.tall);
    bow.quad(e(s0, h0, A.out), e(s1, h1, A.out), e(s1, lip(h1), A.out), e(s0, lip(h0), A.out));
    bow.quad(e(s0, lip(h0), A.out), e(s1, lip(h1), A.out), e(s1, lip(h1), 1.2), e(s0, lip(h0), 1.2));
    bow.quad(e(s1, h1, A.out), e(s0, h0, A.out), e(s0, h0, A.out - 1.1), e(s1, h1, A.out - 1.1));
    if (i % 2) { const p = e(s0, Math.max(0.6, h0 - 0.3), A.out + 0.1); glow.point(X(p[0]), p[1], Z(p[2]), new THREE.Color(0xffe2a8)); }
  }
  // the glass in upright strips one pane wide, its bars level all the way; its top ends out of sight behind the bow
  const panes = 40;
  for (let i = 0; i < panes; i++) {
    const [s0, s1] = [i, i + 1].map((k) => A.s - A.half + (k / panes) * A.half * 2);
    const [y0, y1] = [h(s0) + 0.6, h(s1) + 0.6];
    const [u0, u1] = [i % 4, (i % 4) + 1].map((k) => WALL[0] + ((WALL[1] - WALL[0]) * k) / 4);
    const [bl, br, tr, tl] = [FRONT.at(s0, 0, A.out - 1), FRONT.at(s1, 0, A.out - 1), FRONT.at(s1, y1, A.out - 1), FRONT.at(s0, y0, A.out - 1)];
    glass.tri(bl, br, tr, [u0, 0], [u1, 0], [u1, y1 / A.tall]);
    glass.tri(bl, tr, tl, [u0, 0], [u1, y1 / A.tall], [u0, y0 / A.tall]);
  }
  tint(b, bow, 'white');
  tint(b, gold, 'gold');
  hem.mesh(b, lit(b, { color: 0x3d4148, emissive: 0xffc766, roughness: 0.6 }, 0, 1), false);
  tint(b, dark, 0x3a404a);
  skin.mesh(b, cladding(b, { map: panels(b), roughness: 0.7, metalness: 0.1 }, 0.9));
  glass.mesh(b, glazing(b), false);
  yield 'bow';
  clearSolid(b, M.TAN, O, 0, M.TAN_TOP, [], 6);
  const foot = (s: number, d: number): P => { const v = FRONT.at(s, 0, d); return [v[0], v[2]]; };
  clearSolid(b, [foot(A.s - 20, 0), foot(A.s + 20, 0), foot(A.s + 18, A.out), foot(A.s - 18, A.out)], O, 0, 7, [], 2.4);
  b.building(X(1482), Z(-5875), 76, 150, '#c69a5e', 'World Market Center');
  yield 'solid';
}

function* others(b: DistrictBuilder): Generator<string> {
  const [skin, glass, dark] = [new Clad(O, (p) => LIGHTS[kind](p)), new Faces(O), new Faces(O)];
  const wear = (k: keyof typeof LIGHTS, by = 1): void => {
    kind = k;
    skin.hue = [HUE[k][0] * by, HUE[k][1] * by, HUE[k][2] * by];
  };
  // the grey tower: a dark core and four pale slabs that narrow upward
  wear('grey');
  skin.block(M.GREY_CORE, 0, M.GREY_TOP, { cell: 14 });
  for (const [k, slab] of M.SLABS.entries()) {
    wear('slab');
    const [p, q, r] = slab;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ux, uz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const [p1, q1]: [P, P] = [[p[0] + ux * 3.4, p[1] + uz * 3.4], [q[0] - ux * 3.4, q[1] - uz * 3.4]];
    skin.block([p, q, r], 0, M.SLAB_TOP, { cell: 9, top: [p1, q1, r] });
    const w = on([p, q]);
    const count = Math.floor((w.long - 12) / 3.4);
    for (let i = 0; i < count; i++) {
      const s = w.long / 2 + (i - (count - 1) / 2) * 3.4;
      const [u0, u1] = (i + k) % 5 === 1 ? PANE_LIT : PANE;
      glass.quad(w.at(s - 0.75, 51.6, 0.1), w.at(s + 0.75, 51.6, 0.1), w.at(s + 0.75, 53.6, 0.1), w.at(s - 0.75, 53.6, 0.1), u0 + 0.004, u1 - 0.004, 0, 1);
    }
  }
  yield 'grey tower';

  // the red one: a wedge of glass cut in the side on the plaza, a grey blade beside it
  wear('red');
  skin.block(M.RED, 0, M.RED_TOP, { cell: 13 });
  const plaza = on([M.RED[4], M.RED[3]]);
  const wedge = (s0: number, s1: number, t0: number, t1: number, y1: number, out: number): V[] => [plaza.at(s0, 0, out), plaza.at(s1, 0, out), plaza.at(t1, y1, out), plaza.at(t0, y1, out)];
  const steps = 9;
  for (let i = 0; i < steps; i++) {
    const row = (t: number): [V, V] => [plaza.at(4 + 9 * t, 66 * t, 0.12), plaza.at(34 - 14 * t, 66 * t, 0.12)];
    const [[a, c], [d, e]] = [row(i / steps), row((i + 1) / steps)];
    glass.quad(a, c, e, d, WALL[0], WALL[1], 0, 1);
  }
  wear('slab', 0.7);
  const blade = wedge(34, 50, 20, 24, 66, 0.2);
  skin.flat(blade[0], blade[1], blade[2], blade[3]);
  wear('red', 0.86);
  // a brow of red over the way in between the buildings
  skin.block([[1405.7, -5935.1], [1389.8, -5906.3], [1395.4, -5903.4], [1412.4, -5930.6]], 38, M.RED_TOP - 6, { cell: 10, under: true });
  const slotOf = on([M.RED[5], M.RED[4]]);
  glass.quad(slotOf.at(3, 0, 0.12), slotOf.at(slotOf.long - 3, 0, 0.12), slotOf.at(slotOf.long - 3, 37, 0.12), slotOf.at(3, 37, 0.12), WALL[0], WALL[1], 0, 1);
  yield 'red tower';

  // the Expo: white, a band of glass on the side of the parkway
  wear('white');
  skin.block(M.EXPO, 0, M.EXPO_TOP, { cell: 9 });
  for (const [i, k] of [[1, 2], [3, 4], [5, 6], [4, 5]] as const) {
    const w = on([M.EXPO[k], M.EXPO[i]]);
    const n = Math.max(1, Math.round(w.long / 9));
    for (let j = 0; j < n; j++) {
      const [a, c] = [1 + ((w.long - 2) * j) / n, 1 + ((w.long - 2) * (j + 1)) / n];
      glass.quad(w.at(a, 0.3, 0.1), w.at(c, 0.3, 0.1), w.at(c, 5.4, 0.1), w.at(a, 5.4, 0.1), WALL[0], WALL[1], 0, 1);
    }
    dark.quad(w.at(0, 5.5, 0.12), w.at(w.long, 5.5, 0.12), w.at(w.long, 6, 0.12), w.at(0, 6, 0.12));
  }
  tint(b, dark, 0x555c62);
  skin.mesh(b, cladding(b, { map: panels(b), roughness: 0.75, metalness: 0.08 }, 0.9));
  glass.mesh(b, glazing(b), false);
  yield 'expo';
  for (const [ring, top] of [[M.GREY_CORE, M.GREY_TOP], [M.RED, M.RED_TOP], [M.EXPO, M.EXPO_TOP], ...M.SLABS.map((s) => [s, M.SLAB_TOP] as const)] as const) clearSolid(b, ring, O, 0, top, [], 7);
  b.building(X(1395), Z(-5975), 120, 110, '#8a3526', 'World Market Center C');
  b.building(X(1520), Z(-6085), 80, 150, '#dcd9d0', 'The Expo at World Market Center');
  yield 'solid';
}

// ---------------------------------------------------------------- signs, letters, the yard

/** Strokes of the letters in a square of one by one, from the foot up. */
const STROKES: Record<string, readonly (readonly (readonly [number, number])[])[]> = {
  W: [[[0, 1], [0.25, 0], [0.5, 0.75], [0.75, 0], [1, 1]]],
  O: [[[0.3, 0], [0.7, 0], [0.95, 0.3], [0.95, 0.7], [0.7, 1], [0.3, 1], [0.05, 0.7], [0.05, 0.3], [0.3, 0]]],
  R: [[[0.1, 0], [0.1, 1], [0.6, 1], [0.8, 0.76], [0.6, 0.5], [0.1, 0.5]], [[0.45, 0.5], [0.85, 0]]],
  L: [[[0.15, 1], [0.15, 0], [0.8, 0]]],
  D: [[[0.1, 0], [0.1, 1], [0.55, 1], [0.88, 0.7], [0.88, 0.3], [0.55, 0], [0.1, 0]]],
  M: [[[0.02, 0], [0.12, 1], [0.5, 0.25], [0.88, 1], [0.98, 0]]],
  A: [[[0, 0], [0.5, 1], [1, 0]], [[0.2, 0.32], [0.8, 0.32]]],
  K: [[[0.12, 0], [0.12, 1]], [[0.85, 1], [0.14, 0.45]], [[0.4, 0.62], [0.9, 0]]],
  E: [[[0.8, 1], [0.12, 1], [0.12, 0], [0.8, 0]], [[0.12, 0.5], [0.7, 0.5]]],
  T: [[[0.5, 0], [0.5, 1]], [[0.02, 1], [0.98, 1]]],
  C: [[[0.92, 0.78], [0.7, 1], [0.3, 1], [0.05, 0.7], [0.05, 0.3], [0.3, 0], [0.7, 0], [0.92, 0.22]]],
  N: [[[0.1, 0], [0.1, 1], [0.88, 0], [0.88, 1]]],
};

/** The company's name with its globe, on nothing: it is hung on two of the buildings. */
function nameSign(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const paint = (dark: boolean) => (g: Ctx): void => {
    g.clearRect(0, 0, 768, 128);
    const ball = g.createLinearGradient(0, 8, 0, 120);
    ball.addColorStop(0, dark ? '#d3ecf8' : '#e8f3f8');
    ball.addColorStop(0.55, dark ? '#7ccaff' : '#4f9cc4');
    ball.addColorStop(0.62, dark ? '#dfe6ea' : '#ffffff');
    ball.addColorStop(1, dark ? '#ff6a2a' : '#c64a26');
    g.fillStyle = ball;
    g.beginPath();
    g.arc(62, 64, 54, 0, Math.PI * 2);
    g.fill();
    type(g, 'WORLD', 222, 66, 200, 56, { font: SANS, color: dark ? '#8fd2ff' : '#e6edf0' });
    type(g, 'MARKET', 428, 66, 206, 56, { font: SANS, color: dark ? '#ff7a4a' : '#e0592f' });
    type(g, 'CENTER', 640, 66, 206, 56, { font: SANS, color: dark ? '#8fd2ff' : '#e6edf0' });
    fill(g, dark ? '#4aa8ff' : '#c64a26', 118, 104, 630, 6);
  };
  const [day, night] = [false, true].map((d) => picture(b, 768, 128, paint(d), false));
  return lit(b, { map: day, emissiveMap: night, transparent: true, alphaTest: 0.35, roughness: 0.4 }, 0.12, 0.85);
}

function* yard(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [red, walk] = [new Faces(O), new Faces(O)];
  red.deck(M.YARD, PAVED_Y, 4);
  red.mesh(b, lampGround(b, std(b, { map: gravel(b, '#b98f74', ['#a5785c', '#cda68a', '#93674d', '#dcbca4', '#8d6f5c']), roughness: 1, ...SITE_PAVING })), true);
  walk.deck(M.WALK, PAVED_Y + 0.004, 4);
  walk.mesh(b, lampGround(b, std(b, { map: picture(b, 128, 128, (g) => {
    fill(g, '#c9bfb0', 0, 0, 128, 128);
    for (let i = 0; i < 300; i++) fill(g, i % 2 ? 'rgba(255,250,240,0.14)' : 'rgba(80,66,52,0.1)', b.rand() * 128, b.rand() * 128, 2, 2);
    for (const k of [0, 64]) {
      fill(g, '#a2968a', k, 0, 1.2, 128);
      fill(g, '#a2968a', 0, k, 128, 1.2);
    }
  }), roughness: 0.95, ...SITE_PAVING })), true);

  // the names on the walls
  const names = new Faces(O);
  {
    const s0 = 33;
    const e = (s: number, y: number): V => FRONT.at(s, y, 3.4 + (s - s0) * 0.035);
    names.quad(e(s0, 37.6), e(s0 + 45, 37.6), e(s0 + 45, 45.1), e(s0, 45.1));
    const east = on([M.GREY_CORE[3], M.GREY_CORE[2]]);
    names.quad(east.at(12, 61.4, 0.15), east.at(66, 61.4, 0.15), east.at(66, 70.4, 0.15), east.at(12, 70.4, 0.15));
    const south = on([M.GREY_CORE[0], M.GREY_CORE[3]]);
    names.quad(south.at(18, 61.4, 0.15), south.at(72, 61.4, 0.15), south.at(72, 70.4, 0.15), south.at(18, 70.4, 0.15));
  }
  names.mesh(b, nameSign(b), false);

  // the letters on the corner, taller than a bus at the W, each on two posts
  const row = on(M.LETTERS);
  const face = new Pile();
  const turn = Math.atan2(-(M.LETTERS[1][1] - M.LETTERS[0][1]), M.LETTERS[1][0] - M.LETTERS[0][0]);
  let s = 0;
  for (const [w, word] of ['WORLD', 'MARKET', 'CENTER'].entries()) {
    for (const [i, c] of [...word].entries()) {
      const tall = w === 0 && i === 0 ? 4.6 : 3;
      const wide = (c === 'W' || c === 'M' ? 1.12 : 0.8) * tall * 0.86;
      for (const line of STROKES[c]) for (let k = 1; k < line.length; k++) {
        const [p, q] = [line[k - 1], line[k]].map(([x, y]) => [x * wide, 0.7 + y * tall]);
        const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const thick = tall * 0.17;
        const at = row.at(s + (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
        const box = new THREE.BoxGeometry(long + thick * 0.72, thick, 0.42);
        box.rotateZ(Math.atan2(q[1] - p[1], q[0] - p[0]));
        face.add(box, X(at[0]), at[1], Z(at[2]), 0, turn, 0);
      }
      for (const k of [0.25, 0.75]) {
        const at = row.at(s + wide * k, 0);
        face.add(new THREE.BoxGeometry(0.12, 0.9, 0.12), X(at[0]), 0.45, Z(at[2]), 0, turn, 0);
      }
      const [a, d] = [row.at(s, 0, -0.3), row.at(s + wide, 0, 0.3)];
      const [a2, d2] = [row.at(s, 0, 0.3), row.at(s + wide, 0, -0.3)];
      clearSolid(b, [[a[0], a[2]], [d2[0], d2[2]], [d[0], d[2]], [a2[0], a2[2]]], O, 0, 0.7 + tall, [], 0.9);
      const lamp = row.at(s + wide / 2, 0.2, 1.1);
      glow.point(X(lamp[0]), 0.25, Z(lamp[2]), new THREE.Color(0xfff0cc));
      s += wide + 0.42;
    }
    s += 1.5;
  }
  const steel = lit(b, { color: 0xb9bcbc, emissive: 0xffe9c4, metalness: 0.5, roughness: 0.35 }, 0, 0.5);
  face.mesh(b, steel, true);
  yield 'letters';

  // palms in rows, lamps along the walk, desert plants
  const leaves = new Foliage();
  for (const [i, [x, z]] of M.PALMS.entries()) {
    leaves.palm(X(x), 0, Z(z), 6.6 + wob(i, 4) * 2.4, i * 13 + 1);
    b.collider(X(x) - 0.3, X(x) + 0.3, Z(z) - 0.3, Z(z) + 0.3, 0, 6, true);
  }
  const green = leaves.mesh(foliageMaterial(b));
  if (green) b.root.add(green);
  yield 'palms';
  const [post, lamp, seats] = [new Pile(), new Pile(), new Faces(O)];
  for (const [x, z] of M.LAMPS) {
    post.add(new THREE.BoxGeometry(0.6, 0.7, 0.6), X(x), 0.35, Z(z));
    post.add(new THREE.CylinderGeometry(0.09, 0.11, 4.2, 8), X(x), 2.6, Z(z));
    lamp.add(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 10), X(x), 5.1, Z(z));
    glow.point(X(x), 5.1, Z(z), new THREE.Color(0xffffff));
    b.collider(X(x) - 0.3, X(x) + 0.3, Z(z) - 0.3, Z(z) + 0.3, 0, 4, true);
  }
  for (const [x, z] of M.BENCHES) {
    seats.bar(x, z, 0.489, -0.8726, 1.2, 0.3, 0.32, 0.46);
    seats.bar(x + 0.35, z - 0.62, 0.489, -0.8726, 0.1, 0.22, 0, 0.32);
    seats.bar(x - 0.35, z + 0.62, 0.489, -0.8726, 0.1, 0.22, 0, 0.32);
    b.collider(X(x) - 0.7, X(x) + 0.7, Z(z) - 1.1, Z(z) + 1.1, 0, 0.46, true);
    for (const k of [-0.6, 0.6]) b.seat({ kind: 'bench', x: X(x + 0.489 * k), y: 0, z: Z(z - 0.8726 * k), h: 0.46, yaw: Math.atan2(-0.8726, -0.489), furniture: true });
  }
  tint(b, post, 0x3b4046);
  tint(b, lamp, 'lamp');
  tint(b, seats, 0xd6d8d8);
  const plants: [number, number, number][] = [];
  for (let k = 0; k < 130; k++) {
    const [x, z] = [1472 + b.rand() * 110, -5944 + b.rand() * 194];
    if (!inside(M.YARD, x, z) || inside(M.TAN, x, z) || inside(M.WALK, x, z)) continue;
    if ([...M.PALMS, ...M.BENCHES, ...M.LAMPS, M.TABLE].some(([p, q]) => Math.hypot(p - x, q - z) < 2)) continue;
    const f = (x - M.FRONT[0][0]) * 0.8726 + (z - M.FRONT[0][1]) * 0.489;
    if (f < 7) continue;
    plants.push([x, z, 0.4 + b.rand() * 0.5]);
  }
  scrub(b, O, plants);
  yield 'plants';

  // the doors, and the table where the last showroom sells its samples
  const sheet = boards(b);
  const door = way(sheet, 'WORLD MARKET CENTER', 'TRADE BADGES ONLY', { room: '#ffe2a6', bar: '#4a5058' });
  for (const k of [-4, 0, 4]) hang(sheet, O, door, M.FRONT[0], M.FRONT[1], M.ARCH.s + k, 3.4, 0, 3.6, M.ARCH.out - 0.9);
  const expo = sheet.cell(300, 60, (g, w, h2, dark) => {
    fill(g, dark ? '#26303a' : '#3a4650', 0, 0, w, h2);
    type(g, 'THE EXPO', w / 2, h2 * 0.4, w * 0.7, h2 * 0.5, { font: HEAVY, color: '#ffffff' });
    type(g, 'AT WORLD MARKET CENTER', w / 2, h2 * 0.8, w * 0.7, h2 * 0.16, { font: SANS, color: '#dfe7ec' });
  });
  const ex = on([M.EXPO[4], M.EXPO[3]]);
  hang(sheet, O, expo, M.EXPO[4], M.EXPO[3], ex.long / 2, 24, 7.4, 12.2, 0.15);
  const show = way(sheet, 'THE EXPO', 'SHOW DAYS ONLY', { room: '#ffe2a6', bar: '#4a5058' });
  for (const k of [-4, 0, 4]) hang(sheet, O, show, M.EXPO[4], M.EXPO[3], ex.long / 2 + k, 3.4, 0, 3.6, 0.16);
  const [tx, tz] = M.TABLE;
  const [table, goods, cloth] = [new Pile(), new Pile(), new Faces(O)];
  cloth.bar(tx, tz, 0.489, -0.8726, 1.5, 0.5, 0, 0.8);
  // a sofa for a doll, a lamp, two chairs
  goods.add(new THREE.BoxGeometry(0.3, 0.12, 0.66), X(tx + 0.25), 0.9, Z(tz - 0.55), 0, 0.51);
  goods.add(new THREE.BoxGeometry(0.1, 0.3, 0.66), X(tx + 0.13), 0.99, Z(tz - 0.62), 0, 0.51);
  for (const k of [0.1, 0.55]) {
    goods.add(new THREE.BoxGeometry(0.2, 0.18, 0.2), X(tx - k * 0.5), 0.89, Z(tz + k * 0.9), 0, 0.51);
    goods.add(new THREE.BoxGeometry(0.06, 0.34, 0.2), X(tx - k * 0.5 - 0.09), 0.97, Z(tz + k * 0.9 - 0.05), 0, 0.51);
  }
  table.add(new THREE.CylinderGeometry(0.03, 0.06, 0.4, 8), X(tx - 0.5), 1, Z(tz + 1));
  table.add(new THREE.ConeGeometry(0.16, 0.2, 10, 1, true), X(tx - 0.5), 1.26, Z(tz + 1));
  tint(b, cloth, 0xa8362a);
  tint(b, goods, 0x3f6f78);
  tint(b, table, 0xe9d9b4);
  const says = sheet.cell(150, 40, (g, w, h2) => {
    fill(g, '#f4ecdc', 0, 0, w, h2);
    type(g, 'SHOWROOM SAMPLES', w / 2, h2 * 0.36, w * 0.88, h2 * 0.34, { font: HEAVY, color: '#a8362a' });
    type(g, 'NO BADGE NEEDED', w / 2, h2 * 0.74, w * 0.7, h2 * 0.22, { font: SANS, color: '#3a3430' });
  });
  const side = on([[tx - 0.489 * 1.5, tz + 0.8726 * 1.5], [tx + 0.489 * 1.5, tz - 0.8726 * 1.5]]);
  const [lp, rp] = [side.at(0, 0, 0.5), side.at(3, 0, 0.5)];
  hang(sheet, O, says, [lp[0], lp[2]], [rp[0], rp[2]], 1.5, 2.2, 0.12, 0.7, 0.02);
  clearSolid(b, [[tx - 1.1, tz + 1.1], [tx + 0.4, tz - 1.5], [tx + 1.2, tz - 1.1], [tx - 0.3, tz + 1.5]], O, 0, 0.8, [], 0.7);
  const front = side.at(1.5, 0, 2);
  shop(b, O, front[0], front[2], 'Showroom Samples', 'the last day of the market', 'market-samples');
  yield 'table';

  const behind = side.at(1.7, 0, -1.1);
  const who: P = [1530.6, -5868];
  standers(b, 'market', [
    { x: X(behind[0]), y: 0, z: Z(behind[2]), yaw: Math.atan2(0.8726, 0.489), pose: 'hold' },
    { x: X(who[0]), y: 0, z: Z(who[1]), yaw: 1.2, pose: 'phone' },
    { x: X(1523.6), y: 0, z: Z(-5776.6), yaw: Math.atan2(-0.6, -0.8), pose: 'photo' },
  ]);
  const say = [
    'I buy for forty stores. I have sat on three hundred couches since Sunday. That is not a complaint.',
    'Five million square feet of furniture and nobody will let you nap on any of it. You look like you would get away with it.',
    'The steel on the front is just hanging there. A curtain, for a building. Somebody in there sells curtains, too.',
  ];
  let said = 0;
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(X(who[0]), 0, Z(who[1])), radius: 1.6, label: 'Furniture buyer', hint: 'about the market', say: () => say[said++ % say.length] });
  yield 'people';
  yield* sheet.build(0.04, 0.8, { roughness: 0.5 });
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), { // nothing drawn or solid stays in a traffic lane (laneClear.ts)
    id: 'hero-market',
    zone: 'World Market Center',
    origin: O,
    site: { x0: 1274, x1: 1604, z0: -6190, z1: -5746 },
    seenFrom: 1000,
    paving: null,
    estimate: { vertices: 40000, geometryMB: 2.5, canvasMB: 6 },
    pieces: [tan, others, yard],
  });
}
