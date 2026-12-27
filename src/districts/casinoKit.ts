// What the casinos off the Strip share outside (Ellis Island, the Tuscany, Silver Sevens): stucco, clay tiles, hipped and gabled roofs, the window walls of a
// three-storey motel with its air conditioners, flat roofs with their machines, and light strips along an edge. World metres; pictures by day and by night.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Faces, once, tint } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import { lit, picture, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { Sheet, fill } from './placeKit.ts';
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

/** Planted ground: bark or gravel, dry to the light, with low green and a few flowers scattered on it. `beds`: the middle and half the width and depth of each. */
export function beds(b: DistrictBuilder, o: Place, list: readonly (readonly [number, number, number, number])[], ground: string, flowers: readonly number[] = [0xb8323a, 0xf0ece0]): void {
  const soil = new Faces(o);
  const plants = [new Pile(), new Pile(), ...flowers.map(() => new Pile())];
  for (const [x, z, hx, hz] of list) {
    soil.deck([[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]], 0.05, 3);
    const n = Math.max(3, Math.round(hx * hz * 1.7));
    for (let i = 0; i < n; i++) {
      const small = i % 5 >= 3;
      const r = small ? 0.09 + b.rand() * 0.07 : 0.17 + b.rand() * 0.2;
      const g = new THREE.IcosahedronGeometry(r, small ? 0 : 1);
      if (!small) g.scale(1, 0.72, 1);
      plants[small ? 2 + (i % flowers.length) : i % 2].add(g, x + (b.rand() * 2 - 1) * (hx - r) - o.x, r * 0.5 + 0.04, z + (b.rand() * 2 - 1) * (hz - r) - o.z, 0, b.rand() * 6);
    }
  }
  soil.mesh(b, once(b, `soil ${ground}`, () => std(b, { map: picture(b, 256, 256, (g) => {
    fill(g, ground, 0, 0, 256, 256);
    const r = run(613);
    for (let i = 0; i < 1500; i++) fill(g, i % 3 ? 'rgba(20,10,4,0.2)' : 'rgba(255,230,200,0.14)', r() * 256, r() * 256, 3 + r() * 6, 2 + r() * 2);
  }), roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), false);
  for (const [i, c] of [0x4c6a34, 0x6d8048, ...flowers].entries()) tint(b, plants[i], c);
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

/** A flat upright picture on part of a big LED sign: `uv` its place on the sign, the corners in world metres, bottom left first and on round. */
export function ledPart(o: Place, bl: V, br: V, tr: V, tl: V, u0: number, u1: number, v0: number, v1: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const at = (p: V): number[] => [p[0] - o.x, p[1], p[2] - o.z];
  g.setAttribute('position', new THREE.Float32BufferAttribute([bl, br, tr, bl, tr, tl].flatMap(at), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  g.computeVertexNormals();
  return g;
}
