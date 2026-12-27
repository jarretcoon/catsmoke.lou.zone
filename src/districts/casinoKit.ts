// What the casinos off the Strip share outside (Ellis Island, the Tuscany, Silver Sevens): stucco, clay tiles, hipped and gabled roofs, the window walls of a
// three-storey motel with its air conditioners, flat roofs with their machines, and light strips along an edge. World metres; pictures by day and by night.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Faces, once, tint } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import { lit, picture, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { Sheet, fill } from './placeKit.ts';
import type { Cell } from './placeKit.ts';
import { slantSolid } from './slantSolid.ts';
import type { Place } from './rowGeo.ts';

/** Two pictures of the same thing, by day and by night. */
export function pair(b: DistrictBuilder, w: number, h: number, paint: (g: Ctx, dark: boolean) => void, repeat = true): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const [map, emissiveMap] = [false, true].map((d) => picture(b, w, h, (g) => paint(g, d), repeat));
  return { map, emissiveMap };
}

/** A picture's own run of numbers, the same on every visit. */
export function run(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const sheets = new WeakMap<DistrictBuilder, Sheet>();
/** One sheet for every painted board of a place; its last piece paints it. */
export function boards(b: DistrictBuilder): Sheet {
  let s = sheets.get(b);
  if (!s) sheets.set(b, (s = new Sheet(b, 1024, true)));
  return s;
}
export const finishBoards = (b: DistrictBuilder) => boards(b).build(0.12, 0.95, { roughness: 0.5, alphaTest: 0.4 });

/** Stucco with a coping, a darker foot and lamps that wash it from the ground at night. Twelve metres by the wall's height. */
export const stucco = (b: DistrictBuilder, name: string, o: { day: string; night: string; cap: string; foot: string; wash?: string; power?: number }) => once(b, `stucco ${name}`, () => lit(b, { ...pair(b, 512, 256, (g, dark) => {
  fill(g, dark ? o.night : o.day, 0, 0, 512, 256);
  const r = run(311);
  for (let i = 0; i < 900; i++) fill(g, i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(40,30,20,0.05)', r() * 512, r() * 256, 5, 3);
  if (dark && o.wash) for (const x of [64, 192, 320, 448]) {
    const pool = g.createRadialGradient(x, 262, 6, x, 256, 190);
    pool.addColorStop(0, `rgba(${o.wash},0.95)`);
    pool.addColorStop(0.5, `rgba(${o.wash},0.34)`);
    pool.addColorStop(1, `rgba(${o.wash},0)`);
    g.fillStyle = pool;
    g.fillRect(0, 0, 512, 256);
  }
  fill(g, dark ? 'rgba(20,16,12,0.45)' : o.cap, 0, 0, 512, 8);
  fill(g, 'rgba(0,0,0,0.28)', 0, 8, 512, 2);
  fill(g, dark ? 'rgba(24,18,12,0.5)' : o.foot, 0, 240, 512, 16);
}), roughness: 0.93 }, 0, o.power ?? 0.75));

/** Barrel tiles in rows, three metres of them a picture: `tones` the clay's colours. */
export const clay = (b: DistrictBuilder, name: string, tones: readonly string[]) => once(b, `clay ${name}`, () => std(b, { map: picture(b, 256, 256, (g) => {
  const r = run(9029);
  const [cw, ch] = [16, 32];
  for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) {
    const c = tones[Math.floor(r() * tones.length)];
    fill(g, c, i * cw, j * ch, cw, ch);
    fill(g, 'rgba(255,240,220,0.2)', i * cw + 4, j * ch, 4, ch);
    fill(g, 'rgba(30,8,0,0.42)', i * cw + 13, j * ch, 3, ch);
    fill(g, 'rgba(30,8,0,0.34)', i * cw, j * ch + ch - 5, cw, 5);
  }
}), roughness: 0.9 }));

/** A tuft of six blades that lean out of one root, and the three flowers at their tips; `h` metres high. */
function tuft(h: number): { blades: THREE.BufferGeometry; flowers: THREE.BufferGeometry } {
  const [blades, flowers]: THREE.BufferGeometry[][] = [[], []];
  for (let k = 0; k < 6; k++) {
    const a = k * 1.047;
    const g = new THREE.ConeGeometry(0.045 + h * 0.07, h * 1.25, 3, 1, true);
    g.translate(0, h * 0.6, 0);
    g.rotateX(0.62);
    g.rotateY(a);
    blades.push(g.toNonIndexed());
    g.dispose();
    if (k % 2) flowers.push(new THREE.OctahedronGeometry(0.085, 0).translate(Math.sin(a) * h * 0.62, h * 0.98, Math.cos(a) * h * 0.62));
  }
  const out = { blades: mergeGeometries(blades, false)!, flowers: mergeGeometries(flowers, false)! };
  for (const g of [...blades, ...flowers]) g.dispose();
  return out;
}

/**
 * Planted ground: bark or gravel, dry to the light, with low green and a few flowers scattered on it. `beds`: the middle and half the width and depth of each.
 * A step of the build for every bed.
 */
export function* beds(b: DistrictBuilder, o: Place, list: readonly (readonly [number, number, number, number])[], ground: string, flowers: readonly number[] = [0xb8323a, 0xf0ece0]): Generator<string> {
  const soil = new Faces(o);
  for (const [x, z, hx, hz] of list) soil.deck([[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]], 0.05, 3);
  soil.mesh(b, once(b, `soil ${ground}`, () => std(b, { map: picture(b, 256, 256, (g) => {
    fill(g, ground, 0, 0, 256, 256);
    const r = run(613);
    for (let i = 0; i < 1500; i++) fill(g, i % 3 ? 'rgba(20,10,4,0.2)' : 'rgba(255,230,200,0.14)', r() * 256, r() * 256, 3 + r() * 6, 2 + r() * 2);
  }), roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), false);
  yield 'soil';
  const kinds = [0.24, 0.3, 0.37, 0.45].map(tuft);
  const greens = [0x4c6a34, 0x6d8048];
  for (const [x, z, hx, hz] of list) {
    const plants = [new Pile(), new Pile(), ...flowers.map(() => new Pile())];
    const n = Math.max(3, Math.round(hx * hz * 1.7));
    for (let i = 0; i < n; i++) {
      const kind = kinds[Math.floor(b.rand() * kinds.length)];
      const [px, pz, turn] = [x + (b.rand() * 2 - 1) * (hx - 0.3) - o.x, z + (b.rand() * 2 - 1) * (hz - 0.3) - o.z, b.rand() * 6];
      plants[i % 2].add(kind.blades.clone(), px, 0.03, pz, 0, turn);
      if (i % 3 === 0) plants[2 + (i % flowers.length)].add(kind.flowers.clone(), px, 0.03, pz, 0, turn);
    }
    for (const [i, c] of [...greens, ...flowers].entries()) tint(b, plants[i], c);
    yield 'planting';
  }
  for (const k of kinds) for (const g of [k.blades, k.flowers]) g.dispose();
}

/** Brown shingles, or any small flat ones. */
export const shingle = (b: DistrictBuilder, name: string, tones: readonly string[]) => once(b, `shingle ${name}`, () => std(b, { map: picture(b, 256, 256, (g) => {
  const r = run(4177);
  for (let j = 0; j < 16; j++) for (let i = -1; i < 12; i++) {
    fill(g, tones[Math.floor(r() * tones.length)], i * 22 + (j % 2) * 11, j * 16, 22, 16);
    fill(g, 'rgba(0,0,0,0.25)', i * 22 + (j % 2) * 11, j * 16, 1.5, 16);
    fill(g, 'rgba(0,0,0,0.3)', i * 22 + (j % 2) * 11, j * 16 + 13, 22, 3);
  }
}), roughness: 0.95 }));

/** Roofing on a flat roof, its seams and stains. */
export const flatRoof = (b: DistrictBuilder, name: string, color = '#cfcac0') => once(b, `roof ${name}`, () => std(b, { map: picture(b, 256, 256, (g) => {
  fill(g, color, 0, 0, 256, 256);
  const r = run(77);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(90,80,66,${(0.03 + r() * 0.07).toFixed(3)})`;
    g.beginPath();
    g.ellipse(r() * 256, r() * 256, 10 + r() * 40, 6 + r() * 22, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 4; i++) fill(g, 'rgba(70,62,52,0.25)', i * 64, 0, 2, 256);
}), roughness: 0.96 }));

/** One flat face of a roof, its corners against the clock as it is seen; `u` runs along (ux, uz), `v` up the slope. */
function facet(f: Faces, pts: readonly V[], ux: number, uz: number, tile: number, slope: number): void {
  const low = Math.min(...pts.map((p) => p[1]));
  const uv = (p: V): P => [(p[0] * ux + p[2] * uz) / tile, ((p[1] - low) * slope) / tile];
  for (let i = 2; i < pts.length; i++) f.tri(pts[0], pts[i - 1], pts[i], uv(pts[0]), uv(pts[i - 1]), uv(pts[i]));
}

export interface Roof {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  /** The eaves, and how far the ridge stands over them. */
  y: number;
  rise: number;
  /** How far it hangs over the walls. */
  over?: number;
}

/** The hang of a roof: its edge board and the underside. */
function eaves(trim: Faces, x0: number, x1: number, z0: number, z1: number, y: number): void {
  trim.band([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], y - 0.28, y + 0.02, 4, 4, { closed: true });
  trim.deck([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y - 0.28, 4, true);
}

/** A hipped roof over a rectangle, the ridge along its longer side. */
export function hip(roof: Faces, trim: Faces | null, r: Roof, tile = 3): void {
  const o = r.over ?? 0.7;
  const [x0, x1, z0, z1, y] = [r.x0 - o, r.x1 + o, r.z0 - o, r.z1 + o, r.y];
  const [w, d, top] = [x1 - x0, z1 - z0, y + r.rise];
  const half = Math.min(w, d) / 2;
  const slope = Math.hypot(half, r.rise) / r.rise;
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const [a, c]: V[] = w >= d ? [[x0 + half, top, cz], [x1 - half, top, cz]] : [[cx, top, z0 + half], [cx, top, z1 - half]];
  const [sw, se, ne, nw]: V[] = [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]];
  if (w >= d) {
    facet(roof, [sw, se, c, a], 1, 0, tile, slope);
    facet(roof, [ne, nw, a, c], -1, 0, tile, slope);
    facet(roof, [se, ne, c], 0, -1, tile, slope);
    facet(roof, [nw, sw, a], 0, 1, tile, slope);
  } else {
    facet(roof, [sw, se, c], 1, 0, tile, slope);
    facet(roof, [ne, nw, a], -1, 0, tile, slope);
    facet(roof, [se, ne, a, c], 0, -1, tile, slope);
    facet(roof, [nw, sw, c, a], 0, 1, tile, slope);
  }
  if (trim) eaves(trim, x0, x1, z0, z1, y);
}

/** A gabled roof, its ridge along x (`along` 'x') or z; the triangles at its ends go to `wall`. */
export function gable(roof: Faces, wall: Faces | null, trim: Faces | null, r: Roof, along: 'x' | 'z', tile = 3): void {
  const o = r.over ?? 0.7;
  const [x0, x1, z0, z1, y] = [r.x0 - o, r.x1 + o, r.z0 - o, r.z1 + o, r.y];
  const top = y + r.rise;
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const half = (along === 'x' ? z1 - z0 : x1 - x0) / 2;
  const slope = Math.hypot(half, r.rise) / r.rise;
  if (along === 'x') {
    facet(roof, [[x0, y, z1], [x1, y, z1], [x1, top, cz], [x0, top, cz]], 1, 0, tile, slope);
    facet(roof, [[x1, y, z0], [x0, y, z0], [x0, top, cz], [x1, top, cz]], -1, 0, tile, slope);
    if (wall) {
      const lift = r.rise * (1 - o / half);
      wall.tri([r.x1, y, r.z1], [r.x1, y, r.z0], [r.x1, y + lift, cz], [0, 0], [1, 0], [0.5, 0.3]);
      wall.tri([r.x0, y, r.z0], [r.x0, y, r.z1], [r.x0, y + lift, cz], [0, 0], [1, 0], [0.5, 0.3]);
    }
  } else {
    facet(roof, [[x1, y, z1], [x1, y, z0], [cx, top, z0], [cx, top, z1]], 0, -1, tile, slope);
    facet(roof, [[x0, y, z0], [x0, y, z1], [cx, top, z1], [cx, top, z0]], 0, 1, tile, slope);
    if (wall) {
      const lift = r.rise * (1 - o / half);
      wall.tri([r.x0, y, r.z1], [r.x1, y, r.z1], [cx, y + lift, r.z1], [0, 0], [1, 0], [0.5, 0.3]);
      wall.tri([r.x1, y, r.z0], [r.x0, y, r.z0], [cx, y + lift, r.z0], [0, 0], [1, 0], [0.5, 0.3]);
    }
  }
  if (trim) eaves(trim, x0, x1, z0, z1, y);
}

export interface Rooms {
  wall: string;
  night: string;
  /** The boards beside the windows, and the line under each floor. */
  trim: string;
  band: string;
  glass: string;
  /** The foot of the ground floor, in stone; left out, there is none. */
  stone?: readonly string[];
  /** Air conditioners under the windows. */
  ac?: string;
  /** Floors in the picture (their share of its height is the same), and rooms across it. */
  floors: number;
  cols: number;
  /** The window's share of a room's width and of a floor's height. */
  w?: number;
  h?: number;
  seed?: number;
  power?: number;
}
/** The window wall of a motel, floor by floor: use it with a tile of its rooms by its floors. */
export function roomWall(b: DistrictBuilder, name: string, o: Rooms): THREE.MeshStandardMaterial {
  return once(b, `rooms ${name}`, () => {
    const [W, H] = [Math.min(1024, 128 * o.cols), Math.min(768, 128 * o.floors)];
    const r = run(o.seed ?? 5151);
    const lamp = Array.from({ length: o.floors * o.cols }, () => r());
    const [cw, ch] = [W / o.cols, H / o.floors];
    return lit(b, { ...pair(b, W, H, (g, dark) => {
      fill(g, dark ? o.night : o.wall, 0, 0, W, H);
      const q = run(17);
      for (let j = 0; j < o.floors; j++) {
        const y = j * ch;
        if (dark) {
          const wash = g.createLinearGradient(0, y, 0, y + ch);
          wash.addColorStop(0, 'rgba(0,0,0,0.3)');
          wash.addColorStop(1, 'rgba(255,214,150,0.12)');
          g.fillStyle = wash;
          g.fillRect(0, y, W, ch);
        }
        if (j < o.floors - 1) fill(g, dark ? 'rgba(0,0,0,0.35)' : o.band, 0, y + ch - 5, W, 5);
        if (o.stone && j === o.floors - 1) {
          fill(g, dark ? '#2e1712' : o.stone[0], 0, y + ch * 0.5, W, ch * 0.5);
          for (let i = 0; i < W / 3; i++) {
            const [sw, sh] = [7 + q() * 10, 5 + q() * 6];
            fill(g, dark ? `rgba(${60 + Math.floor(q() * 30)},34,26,0.8)` : o.stone[i % o.stone.length], q() * W, y + ch * 0.5 + q() * (ch * 0.5 - sh), sw, sh);
          }
          fill(g, 'rgba(0,0,0,0.3)', 0, y + ch * 0.5, W, 2);
        }
        for (let i = 0; i < o.cols; i++) {
          const [w, h] = [cw * (o.w ?? 0.42), ch * (o.h ?? 0.42)];
          const [x, top] = [i * cw + (cw - w) / 2, y + ch * 0.16];
          fill(g, dark ? 'rgba(18,12,8,0.85)' : o.trim, x - cw * 0.055, y + 2, cw * 0.05, ch - 8);
          fill(g, dark ? 'rgba(18,12,8,0.85)' : o.trim, x + w + cw * 0.005, y + 2, cw * 0.05, ch - 8);
          const l = lamp[j * o.cols + i];
          fill(g, dark ? (l < 0.26 ? '#ffd89a' : l < 0.36 ? '#a8b8e0' : '#15161c') : o.glass, x, top, w, h);
          if (!dark) {
            fill(g, 'rgba(230,222,204,0.75)', x, top, w * (0.12 + l * 0.3), h);
            fill(g, 'rgba(230,222,204,0.75)', x + w * (0.8 - l * 0.12), top, w * (0.2 + l * 0.12), h);
            fill(g, 'rgba(180,205,220,0.25)', x, top, w, h * 0.3);
          } else if (l < 0.26) fill(g, 'rgba(120,70,20,0.45)', x, top, w * 0.24, h);
          fill(g, dark ? '#0d0b0a' : o.trim, x + w * 0.49, top, 2.5, h);
          fill(g, dark ? '#0d0b0a' : o.trim, x, top + h, w, 3);
          fill(g, dark ? '#0d0b0a' : o.trim, x, top - 3, w, 3);
          if (o.ac) {
            fill(g, dark ? '#26221e' : o.ac, x + w * 0.1, top + h + ch * 0.07, w * 0.8, ch * 0.15);
            for (let k = 0; k < 5; k++) fill(g, 'rgba(0,0,0,0.4)', x + w * 0.14, top + h + ch * 0.085 + k * ch * 0.026, w * 0.72, 1.4);
          }
        }
      }
    }), roughness: 0.85 }, 0, o.power ?? 0.72);
  });
}

/** Boxes, fans and pipes on a flat roof: rectangles [x0, x1, z0, z1] at the height `y`. */
export function machines(b: DistrictBuilder, o: Place, list: readonly (readonly [number, number, number, number, number])[], color = 0xb8b6b0): void {
  const [boxes, fans] = [new Pile(), new Pile()];
  let k = 3;
  const r = (): number => ((++k * 7919) % 97) / 97;
  for (const [x0, x1, z0, z1, y] of list) for (let x = x0 + 2; x < x1 - 1.5; x += 6.5) for (let z = z0 + 2; z < z1 - 1.5; z += 7) {
    if (r() < 0.3) continue;
    const [w, d, h] = [1.6 + r() * 1.8, 1.5 + r() * 1.6, 0.9 + r() * 0.8];
    const [px, pz] = [Math.min(x1 - w / 2, x + r() * 2.4) - o.x, Math.min(z1 - d / 2, z + r() * 2.4) - o.z];
    boxes.add(new THREE.BoxGeometry(w, h, d), px, y + h / 2, pz);
    fans.add(new THREE.CylinderGeometry(Math.min(w, d) * 0.32, Math.min(w, d) * 0.32, 0.12, 12), px, y + h + 0.05, pz);
    b.collider(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, y, y + h, true);
  }
  tint(b, boxes, color);
  tint(b, fans, 0x4a4c4e);
}

/** A strip of light along a line of corners in space, as wide as `w`, and its glow through the haze at night. */
export function strip(pile: Pile, glow: Glow | null, o: Place, pts: readonly V[], w = 0.09, color = 0xffd9a0): void {
  for (let i = 1; i < pts.length; i++) {
    const [a, c] = [pts[i - 1], pts[i]].map((p) => new THREE.Vector3(p[0] - o.x, p[1], p[2] - o.z));
    const len = a.distanceTo(c);
    const g = new THREE.BoxGeometry(w, w, len + w);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), c.clone().sub(a).normalize()));
    g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
    pile.add(g, 0, 0, 0);
    glow?.line(a, c, new THREE.Color(color));
  }
}

/** A box between two corners, world metres. */
export function block(pile: Pile, o: Place, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
  pile.add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), (x0 + x1) / 2 - o.x, (y0 + y1) / 2, (z0 + z1) / 2 - o.z);
}
/** The same, solid too. */
export function wall(b: DistrictBuilder, pile: Pile, o: Place, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
  block(pile, o, x0, x1, y0, y1, z0, z1);
  b.collider(x0 - o.x, x1 - o.x, z0 - o.z, z1 - o.z, y0, y1, true);
}

/** A quad that looks along `want`, whichever way round its corners come. */
export function facing(f: Faces, a: V, c: V, d: V, e: V, want: V, u0 = 0, u1 = 1, v0 = 0, v1 = 1): void {
  const [p, q] = [[c[0] - a[0], c[1] - a[1], c[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]];
  const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] > 0) f.quad(a, c, d, e, u0, u1, v0, v1);
  else f.quad(c, a, e, d, u1, u0, v0, v1);
}

// ---------------------------------------------------------------- fronts that stand askew to the map

/** A front seen square on: `a` its corner on the ground, `u` the way it runs, `n` the way it looks. (s, t): metres along it, and out of it. */
export interface Front {
  readonly a: P;
  readonly u: P;
  readonly n: P;
}
export const on = (f: Front, s: number, t: number): P => [f.a[0] + f.u[0] * s + f.n[0] * t, f.a[1] + f.u[1] * s + f.n[1] * t];
/** 1 where the reader's right is the way the front runs, -1 where it is the other. */
export const right = (f: Front): number => Math.sign(f.u[0] * f.n[1] - f.u[1] * f.n[0]);

/** An upright piece of a front: from s0 to s1 at `t`, y0 to y1; `tall`: the height the wall's picture covers. */
export function upright(skin: Faces, f: Front, s0: number, s1: number, t: number, y0: number, y1: number, tall: number, back = false): void {
  const [a, c] = [on(f, s0, t), on(f, s1, t)];
  const k = back ? -1 : 1;
  facing(skin, [a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], [f.n[0] * k, 0, f.n[1] * k], s0 / 12, s1 / 12, y0 / tall, y1 / tall);
}
/** The return of a front at `s`, from t0 to t1; `way`: 1 looks the way the front runs. */
export function returns(skin: Faces, f: Front, s: number, t0: number, t1: number, y0: number, y1: number, tall: number, way: number): void {
  const [a, c] = [on(f, s, t0), on(f, s, t1)];
  facing(skin, [a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], [f.u[0] * way, 0, f.u[1] * way], t0 / 12, t1 / 12, y0 / tall, y1 / tall);
}
/** A flat piece, seen from above or from below. */
export function flat(skin: Faces, f: Front, s0: number, s1: number, t0: number, t1: number, y: number, tile: number, down = false): void {
  skin.deck([on(f, s0, t0), on(f, s1, t0), on(f, s1, t1), on(f, s0, t1)], y, tile, down);
}
/** A whole block: four sides and its top. */
export function mass(skin: Faces, top: Faces | null, f: Front, s0: number, s1: number, t0: number, t1: number, y0: number, y1: number, tall: number): void {
  upright(skin, f, s0, s1, t1, y0, y1, tall);
  upright(skin, f, s0, s1, t0, y0, y1, tall, true);
  returns(skin, f, s0, t0, t1, y0, y1, tall, -1);
  returns(skin, f, s1, t0, t1, y0, y1, tall, 1);
  if (top) flat(top, f, s0, s1, t0, t1, y1, 8);
}
/** A plain box that stands along a front, in one colour. */
export function beam(pile: Pile, o: Place, f: Front, s0: number, s1: number, y0: number, y1: number, t0: number, t1: number): void {
  const [x, z] = on(f, (s0 + s1) / 2, (t0 + t1) / 2);
  pile.add(new THREE.BoxGeometry(Math.abs(s1 - s0), y1 - y0, Math.abs(t1 - t0)), x - o.x, (y0 + y1) / 2, z - o.z, 0, -Math.atan2(f.u[1], f.u[0]));
}
/** What is solid along a front. */
export function stand(b: DistrictBuilder, o: Place, f: Front, s0: number, s1: number, t0: number, t1: number, y0: number, y1: number): void {
  const [x, z] = on(f, (s0 + s1) / 2, (t0 + t1) / 2);
  if (s1 - s0 >= t1 - t0) slantSolid(b, x - o.x, z - o.z, f.u[0], f.u[1], (s1 - s0) / 2, (t1 - t0) / 2, y1, y0);
  else slantSolid(b, x - o.x, z - o.z, f.n[0], f.n[1], (t1 - t0) / 2, (s1 - s0) / 2, y1, y0);
}
/** A picture on a front, its middle at `s`, its foot at `y`, `w` by `h`; `t` its distance out. */
export function plate(sheet: Sheet, o: Place, c: Cell, f: Front, s: number, t: number, y: number, w: number, h: number): void {
  const k = (right(f) * w) / 2;
  const at = (d: number, q: number): [number, number, number] => { const [x, z] = on(f, s + d, t); return [x - o.x, q, z - o.z]; };
  sheet.quad(c, at(-k, y + h), at(k, y + h), at(k, y), at(-k, y));
}

/** Round-headed openings through a wall that stands from t0 to t1 and s0 to s1 up to `top`: [middle, half the width, where the arch springs]. */
export function arcade(skin: Faces, f: Front, s0: number, s1: number, t0: number, t1: number, top: number, tall: number, arches: readonly (readonly [number, number, number])[]): void {
  let from = s0;
  const face = (a: number, c: number, y0: number, y1: number): void => { upright(skin, f, a, c, t1, y0, y1, tall); upright(skin, f, a, c, t0, y0, y1, tall, true); };
  for (const [c, r, spring] of [...arches, [s1, 0, 0] as const]) {
    face(from, c - r, 0, top);
    from = c + r;
    if (!r) break;
    for (const k of [-1, 1]) returns(skin, f, c + k * r, t0, t1, 0, spring, tall, -k);
    const n = 14;
    const y = (i: number): number => spring + r * Math.sin((i / n) * Math.PI);
    const s = (i: number): number => c - r * Math.cos((i / n) * Math.PI);
    for (let i = 0; i < n; i++) for (const [t, k] of [[t1, 1], [t0, -1]] as const) {
      const [p, q] = [on(f, s(i), t), on(f, s(i + 1), t)];
      facing(skin, [p[0], y(i), p[1]], [q[0], y(i + 1), q[1]], [q[0], top, q[1]], [p[0], top, p[1]], [f.n[0] * k, 0, f.n[1] * k], s(i) / 12, s(i + 1) / 12, y(i) / tall, top / tall);
      if (k < 0) continue;
      const [p2, q2] = [on(f, s(i), t0), on(f, s(i + 1), t0)];
      facing(skin, [p[0], y(i), p[1]], [q[0], y(i + 1), q[1]], [q2[0], y(i + 1), q2[1]], [p2[0], y(i), p2[1]], [f.u[0] * (c - s(i + 0.5)), -1, f.u[1] * (c - s(i + 0.5))], s(i) / 12, s(i + 1) / 12, 0.4, 0.45);
    }
  }
}

/** A low gable on a front, tiled, with its raking cornice: the wall under it, from s0 to s1, ends at `y`; it goes back to t0. */
export function pediment(skin: Faces, roof: Faces, trim: Faces, f: Front, s0: number, s1: number, t0: number, t1: number, y: number, rise: number, tall: number, over = 0.7): void {
  const mid = (s0 + s1) / 2;
  const V3 = (s: number, h: number, t: number): V => { const [x, z] = on(f, s, t); return [x, h, z]; };
  for (const k of [1, -1]) {
    const t = k > 0 ? t1 : t0;
    const [a, c, d] = [V3(s0, y, t), V3(s1, y, t), V3(mid, y + rise, t)];
    if (right(f) * k > 0) skin.tri(a, c, d, [s0 / 12, y / tall], [s1 / 12, y / tall], [mid / 12, (y + rise) / tall]);
    else skin.tri(c, a, d, [s1 / 12, y / tall], [s0 / 12, y / tall], [mid / 12, (y + rise) / tall]);
  }
  const half = mid - s0;
  const drop = (rise * over) / half;
  const l = Math.hypot(half + over, rise + drop) / 3;
  for (const k of [-1, 1]) {
    const [e, q] = [mid + k * (half + over), y - drop];
    facing(roof, V3(e, q + 0.18, t0 - 0.2), V3(e, q + 0.18, t1 + over), V3(mid, y + rise + 0.18, t1 + over), V3(mid, y + rise + 0.18, t0 - 0.2), [f.u[0] * k * rise, half, f.u[1] * k * rise], t0 / 3, (t1 + over) / 3, 0, l);
    // the cornice under the tiles: its face, its underside, its end
    for (const [out, low] of [[over, 0.42], [over * 0.45, 0.8]] as const) {
      facing(trim, V3(e, q + 0.18 - low, t1 + out), V3(mid, y + rise + 0.18 - low, t1 + out), V3(mid, y + rise + 0.18, t1 + out), V3(e, q + 0.18, t1 + out), [f.n[0], 0, f.n[1]]);
      facing(trim, V3(e, q + 0.18 - low, t1 + out), V3(mid, y + rise + 0.18 - low, t1 + out), V3(mid, y + rise + 0.18 - low, t1 - 0.05), V3(e, q + 0.18 - low, t1 - 0.05), [0, -1, 0]);
    }
    facing(trim, V3(e, q - 0.24, t0), V3(e, q - 0.24, t1 + over), V3(e, q + 0.18, t1 + over), V3(e, q + 0.18, t0), [f.u[0] * k, 0, f.u[1] * k]);
    facing(trim, V3(e, q - 0.24, t0), V3(e, q - 0.24, t1 + over), V3(mid + k * (half - 0.05), q - 0.24, t1 + over), V3(mid + k * (half - 0.05), q - 0.24, t0), [0, -1, 0]);
  }
}
/** A low hipped roof over a block of a front, with its dark edge. */
export function hipOn(roof: Faces, trim: Faces, f: Front, s0: number, s1: number, t0: number, t1: number, y: number, rise: number, over = 0.7): void {
  const V3 = (s: number, h: number, t: number): V => { const [x, z] = on(f, s, t); return [x, h, z]; };
  const [a0, a1, c0, c1] = [s0 - over, s1 + over, t0 - over, t1 + over];
  const half = Math.min(a1 - a0, c1 - c0) / 2;
  const long = a1 - a0 >= c1 - c0;
  const [p, q]: P[] = long ? [[a0 + half, (c0 + c1) / 2], [a1 - half, (c0 + c1) / 2]] : [[(a0 + a1) / 2, c0 + half], [(a0 + a1) / 2, c1 - half]];
  const top = y + rise;
  const l = Math.hypot(half, rise) / 3;
  const side = (s2: P, s3: P, r2: P, r3: P, want: P): void => facing(roof, V3(s2[0], y, s2[1]), V3(s3[0], y, s3[1]), V3(r3[0], top, r3[1]), V3(r2[0], top, r2[1]), [f.u[0] * want[0] + f.n[0] * want[1], 1, f.u[1] * want[0] + f.n[1] * want[1]], 0, Math.hypot(s3[0] - s2[0], s3[1] - s2[1]) / 3, 0, l);
  side([a0, c1], [a1, c1], long ? p : q, q, [0, 1]);
  side([a0, c0], [a1, c0], p, long ? q : p, [0, -1]);
  side([a0, c0], [a0, c1], p, long ? p : q, [-1, 0]);
  side([a1, c0], [a1, c1], long ? q : p, q, [1, 0]);
  for (const [d, h0, h1] of [[0, -0.42, 0.02], [0.32, -0.8, -0.42]] as const) {
    upright(trim, f, a0 + d, a1 - d, c1 - d, y + h0, y + h1, 4);
    upright(trim, f, a0 + d, a1 - d, c0 + d, y + h0, y + h1, 4, true);
    returns(trim, f, a0 + d, c0 + d, c1 - d, y + h0, y + h1, 4, -1);
    returns(trim, f, a1 - d, c0 + d, c1 - d, y + h0, y + h1, 4, 1);
    flat(trim, f, a0 + d, a1 - d, c0 + d, c1 - d, y + h0, 4, true);
  }
}
/** A flat-topped cornice round a block: two steps of dark moulding. */
export function cornice(pile: Pile, o: Place, f: Front, s0: number, s1: number, t0: number, t1: number, y: number, out = 0.5): void {
  for (const [d, y0, y1] of [[out, y - 0.42, y + 0.04], [out * 0.5, y - 0.78, y - 0.42]] as const) {
    beam(pile, o, f, s0 - d, s1 + d, y0, y1, t1 - 0.1, t1 + d);
    beam(pile, o, f, s0 - d, s1 + d, y0, y1, t0 - d, t0 + 0.1);
    beam(pile, o, f, s0 - d, s0 + 0.1, y0, y1, t0, t1);
    beam(pile, o, f, s1 - 0.1, s1 + d, y0, y1, t0, t1);
  }
}
/** An iron rail: posts, two lines, and bars that belly out a little. */
export function rail(pile: Pile, o: Place, f: Front, s0: number, s1: number, t: number, y: number, h = 0.95, gap = 0.34): void {
  for (const q of [y + 0.1, y + h]) beam(pile, o, f, s0, s1, q - 0.025, q + 0.025, t - 0.025, t + 0.025);
  const n = Math.max(1, Math.round((s1 - s0) / gap));
  for (let i = 0; i <= n; i++) beam(pile, o, f, s0 + ((s1 - s0) * i) / n - 0.012, s0 + ((s1 - s0) * i) / n + 0.012, y, y + h, t - 0.012, t + 0.012);
}

/** A flat upright picture on part of a big LED sign: `uv` its place on the sign, the corners in world metres, bottom left first and on round. */
export function ledPart(o: Place, bl: V, br: V, tr: V, tl: V, u0: number, u1: number, v0: number, v1: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const at = (p: V): number[] => [p[0] - o.x, p[1], p[2] - o.z];
  g.setAttribute('position', new THREE.Float32BufferAttribute([bl, br, tr, bl, tr, tl].flatMap(at), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  g.computeVertexNormals();
  return g;
}
