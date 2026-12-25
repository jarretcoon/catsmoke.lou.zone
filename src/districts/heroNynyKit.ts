// Geometry and material helpers for the New York-New York district (heroNyny.district.ts). Everything is made through b.res so the
// district unloads cleanly, and every random number is b.rand.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { noteRoof } from './roofTops.ts';

export type Pt = readonly [number, number];
export type RGB = readonly [number, number, number];
export type Flood = (y: number, nx: number, nz: number) => RGB;

export const box = (p: ReadonlyArray<Pt>) => {
  const xs = p.map((q) => q[0]);
  const zs = p.map((q) => q[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const z0 = Math.min(...zs);
  const z1 = Math.max(...zs);
  return { x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
};

export const rect = (cx: number, cz: number, w: number, d: number): Pt[] => [
  [cx - w / 2, cz - d / 2],
  [cx + w / 2, cz - d / 2],
  [cx + w / 2, cz + d / 2],
  [cx - w / 2, cz + d / 2],
];

/** A footprint's own axes (along its longest wall), its middle and its size in them. Several towers stand at 45 degrees. */
export function frame(p: ReadonlyArray<Pt>) {
  let ux = 1;
  let uz = 0;
  let long = 0;
  for (let i = 0; i < p.length; i++) {
    const c = p[(i + 1) % p.length];
    const len = Math.hypot(c[0] - p[i][0], c[1] - p[i][1]);
    if (len > long) [long, ux, uz] = [len, (c[0] - p[i][0]) / len, (c[1] - p[i][1]) / len];
  }
  // of the four directions of that wall take the one nearest east
  for (let i = 0; i < 4 && !(ux > 0.70 && uz > -0.72); i++) [ux, uz] = [-uz, ux];
  const along = p.map(([x, z]) => x * ux + z * uz);
  const across = p.map(([x, z]) => z * ux - x * uz);
  const a = (Math.min(...along) + Math.max(...along)) / 2;
  const c = (Math.min(...across) + Math.max(...across)) / 2;
  const cx = a * ux - c * uz;
  const cz = a * uz + c * ux;
  /** World point for `u` metres along and `v` across from the middle (or from (ox, oz)). */
  const at = (u: number, v: number, ox = cx, oz = cz): Pt => [ox + u * ux - v * uz, oz + u * uz + v * ux];
  const ring = (w: number, d: number, ox = cx, oz = cz): Pt[] => [at(-w / 2, -d / 2, ox, oz), at(w / 2, -d / 2, ox, oz), at(w / 2, d / 2, ox, oz), at(-w / 2, d / 2, ox, oz)];
  return { cx, cz, w: Math.max(...along) - Math.min(...along), d: Math.max(...across) - Math.min(...across), yaw: Math.atan2(-uz, ux), at, ring };
}

export function inside(p: ReadonlyArray<Pt>, x: number, z: number): boolean {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i];
    const [bx, bz] = p[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
}

/** The x spans of a footprint along the line z (for colliders and for where its east face is). */
export function spans(p: ReadonlyArray<Pt>, z: number): Array<[number, number]> {
  const xs: number[] = [];
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i];
    const [bx, bz] = p[j];
    if (az > z !== bz > z) xs.push(((bx - ax) * (z - az)) / (bz - az) + ax);
  }
  xs.sort((a, b) => a - b);
  const out: Array<[number, number]> = [];
  for (let i = 0; i + 1 < xs.length; i += 2) out.push([xs[i], xs[i + 1]]);
  return out;
}

/** Solid walls for a footprint: scanline slices of `step` metres, neighbours with the same span merged. */
export function footprintColliders(b: DistrictBuilder, p: ReadonlyArray<Pt>, y0: number, y1: number, high = 3): void {
  // where Lou can stand beside it, in steps as fine as footprintBoxes' own; `high` is the step of what is up on a roof
  const [step, tol] = y0 < 4 ? [1, 0.35] : [high, 0.6];
  const bb = box(p);
  let open: Array<{ a: number; c: number; z0: number }> = [];
  const close = (o: { a: number; c: number; z0: number }, z1: number) => b.collider(o.a, o.c, o.z0, z1, y0, y1, true);
  for (let z = bb.z0; z < bb.z1; z += step) {
    const next: typeof open = [];
    for (const [a, c] of spans(p, Math.min(z + step / 2, bb.z1 - 0.05))) {
      const same = open.findIndex((o) => Math.abs(o.a - a) < tol && Math.abs(o.c - c) < tol);
      if (same >= 0) next.push(...open.splice(same, 1));
      else next.push({ a, c, z0: z });
    }
    for (const o of open) close(o, z);
    open = next;
  }
  for (const o of open) close(o, bb.z1);
}

// ---- facade tiles ---------------------------------------------------------------------------------------------------------------

export interface FacadeStyle {
  wall: string;
  glass: string;
  trim: string;
  pattern: 'punched' | 'piers' | 'ribbon' | 'curtain' | 'fins' | 'deco' | 'stone' | 'deck' | 'arch' | 'banded';
  bayW: number;
  floorH: number;
  lit: number;
  light?: string;
  rough?: number;
  metal?: number;
  /** 'arch' only, for walls one walks past: four bays painted sharp (stones, frames, a keystone) instead of eight small ones. */
  fine?: boolean;
}

const CELLS = 8;
const CELL = 32;

function paintTile(s: FacadeStyle, rand: () => number, c: CanvasRenderingContext2D, e: CanvasRenderingContext2D): void {
  const S = CELLS * CELL;
  c.fillStyle = s.pattern === 'curtain' || s.pattern === 'banded' ? s.glass : s.wall;
  c.fillRect(0, 0, S, S);
  e.fillStyle = '#000';
  e.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    c.fillRect(rand() * S, rand() * S, 3, 3);
  }
  const warm = s.light ?? '#ffd48a';
  const window = (x: number, y: number, w: number, h: number, lit: boolean, tint: number) => {
    c.fillStyle = s.glass;
    c.fillRect(x, y, w, h);
    c.fillStyle = `rgba(160,190,230,${0.08 + tint * 0.14})`; // sky in the glass
    c.fillRect(x, y, w, h * 0.45);
    if (lit) {
      e.globalAlpha = 0.45 + rand() * 0.55;
      e.fillStyle = warm;
      e.fillRect(x, y, w, h);
      e.globalAlpha = 1;
    }
  };
  for (let row = 0; row < CELLS; row++) {
    for (let col = 0; col < CELLS; col++) {
      const x = col * CELL;
      const y = row * CELL;
      const lit = rand() < s.lit;
      const t = rand();
      if (s.pattern === 'punched') {
        c.fillStyle = s.trim;
        c.fillRect(x + 7, y + 6, 18, 2);
        window(x + 8, y + 8, 16, 18, lit, t);
      } else if (s.pattern === 'piers') {
        c.fillStyle = 'rgba(0,0,0,0.18)';
        c.fillRect(x + 5, y, 9, CELL);
        c.fillRect(x + 18, y, 9, CELL);
        window(x + 5, y + 6, 9, 20, lit, t);
        window(x + 18, y + 6, 9, 20, rand() < s.lit, t);
        c.fillStyle = s.trim;
        c.fillRect(x + 15, y, 2, CELL);
      } else if (s.pattern === 'ribbon') {
        window(x, y + 13, CELL, 19, lit, t);
        c.fillStyle = s.trim;
        c.fillRect(x, y + 13, 2, 19);
        c.fillRect(x + 16, y + 13, 1, 19);
      } else if (s.pattern === 'curtain') {
        window(x + 1, y + 1, CELL - 2, CELL - 2, lit, t);
        c.fillStyle = s.trim;
        c.fillRect(x, y, CELL, 2);
        c.fillRect(x, y, 2, CELL);
      } else if (s.pattern === 'fins') {
        window(x + 11, y, 10, CELL, false, t);
        if (lit) {
          e.fillStyle = warm;
          e.fillRect(x + 11, y + 7, 10, 18);
        }
        c.fillStyle = s.trim;
        c.fillRect(x + 11, y + 29, 10, 3);
        c.fillStyle = 'rgba(0,0,0,0.16)';
        c.fillRect(x + 27, y, 2, CELL);
      } else if (s.pattern === 'deco') {
        c.fillStyle = s.trim;
        c.fillRect(x + 8, y + 2, 16, 5);
        c.fillRect(x + 12, y + 0, 8, 3);
        window(x + 9, y + 8, 14, 22, lit, t);
      } else if (s.pattern === 'arch') {
        // one round-headed window a bay
        const head = (g: CanvasRenderingContext2D) => {
          g.beginPath();
          g.arc(x + 16, y + 13, 8, Math.PI, 0);
          g.lineTo(x + 24, y + 30);
          g.lineTo(x + 8, y + 30);
          g.closePath();
          g.fill();
        };
        c.strokeStyle = s.trim;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(x + 16, y + 13, 10, Math.PI, 0);
        c.stroke();
        c.fillStyle = s.glass;
        head(c);
        if (lit) {
          e.fillStyle = warm;
          head(e);
        }
        c.fillStyle = s.trim;
        c.fillRect(x, y + 30, CELL, 2);
      } else if (s.pattern === 'banded') {
        // mirrored glass with one thin pale line a floor, the line lit after dark
        // no sky painted on: it is the copper that has to carry through the haze
        c.fillStyle = `rgba(0,0,0,${t * 0.16})`;
        c.fillRect(x, y, CELL, 27);
        c.fillRect(x, y, 1, CELL);
        if (lit) {
          e.globalAlpha = 0.45 + rand() * 0.55;
          e.fillStyle = warm;
          e.fillRect(x + 1, y + 4, CELL - 2, 20);
        }
        c.fillStyle = s.trim;
        c.fillRect(x, y + 28, CELL, 3);
        e.globalAlpha = 0.8;
        e.fillStyle = warm;
        e.fillRect(x, y + 28, CELL, 2);
        e.globalAlpha = 1;
      } else if (s.pattern === 'stone') {
        c.strokeStyle = 'rgba(0,0,0,0.18)';
        c.lineWidth = 1;
        c.strokeRect(x + 0.5, y + 0.5, CELL, 16);
        c.strokeRect(x - 15.5, y + 16.5, CELL, 16);
        if (col % 2 === 0 && row % 2 === 1) {
          c.fillStyle = s.trim;
          c.fillRect(x + 8, y + 4, 16, 24);
          window(x + 10, y + 7, 12, 20, lit, t);
        }
      } else {
        // an open parking deck: a dark gap under a slab
        c.fillStyle = s.glass;
        c.fillRect(x, y + 10, CELL, 17);
        if (lit) {
          e.fillStyle = warm;
          e.globalAlpha = 0.5;
          e.fillRect(x, y + 11, CELL, 5);
          e.globalAlpha = 1;
        }
        c.fillStyle = s.trim;
        c.fillRect(x + 2, y + 10, 3, 17);
      }
    }
  }
}

/** Four by four round-headed windows, sharp enough to stand before: dressed stone, a moulded arch with its keystone, bronze frames, curtains and lamps behind. */
function paintArches(s: FacadeStyle, rand: () => number, c: CanvasRenderingContext2D, e: CanvasRenderingContext2D, cells: number, px: number): void {
  const S = cells * px;
  const k = px / 32;
  c.fillStyle = s.wall;
  c.fillRect(0, 0, S, S);
  e.fillStyle = '#000';
  e.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(70,50,20,0.05)';
    c.fillRect(rand() * S, rand() * S, 2 + rand() * 7, 1 + rand() * 3);
  }
  // the joints of the stones
  for (let y = 0; y < S; y += 4 * k) {
    c.fillStyle = 'rgba(60,45,25,0.16)';
    c.fillRect(0, y, S, 0.35 * k);
    c.fillStyle = 'rgba(255,255,255,0.14)';
    c.fillRect(0, y + 0.35 * k, S, 0.3 * k);
    c.fillStyle = 'rgba(60,45,25,0.13)';
    for (let x = ((y / (4 * k)) % 2) * 4 * k; x < S; x += 8 * k) c.fillRect(x, y, 0.3 * k, 4 * k);
  }
  const warm = s.light ?? '#ffd48a';
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const x = col * px;
      const y = row * px;
      const X = (u: number) => x + u * k;
      const Y = (v: number) => y + v * k;
      const opening = (g: CanvasRenderingContext2D, r: number, foot: number) => {
        g.beginPath();
        g.arc(X(16), Y(13), r * k, Math.PI, 0);
        g.lineTo(X(16 + r), Y(foot));
        g.lineTo(X(16 - r), Y(foot));
        g.closePath();
      };
      // the moulding round the opening, cut into its stones, and the keystone
      c.fillStyle = 'rgba(50,35,15,0.28)';
      opening(c, 11.4, 29.4);
      c.fill();
      c.fillStyle = s.trim;
      opening(c, 10.9, 29);
      c.fill();
      c.strokeStyle = 'rgba(90,70,40,0.4)';
      c.lineWidth = 0.3 * k;
      for (let i = 1; i < 12; i++) {
        const a = Math.PI + (i / 12) * Math.PI;
        c.beginPath();
        c.moveTo(X(16) + Math.cos(a) * 8 * k, Y(13) + Math.sin(a) * 8 * k);
        c.lineTo(X(16) + Math.cos(a) * 10.9 * k, Y(13) + Math.sin(a) * 10.9 * k);
        c.stroke();
      }
      c.fillStyle = 'rgba(255,255,255,0.45)';
      c.fillRect(X(4.4), Y(12.4), 3.8 * k, 1.5 * k);
      c.fillRect(X(23.8), Y(12.4), 3.8 * k, 1.5 * k);
      // the deep side of the opening, then the glass
      c.fillStyle = 'rgba(40,28,12,0.75)';
      opening(c, 8.2, 28.4);
      c.fill();
      const lit = rand() < s.lit;
      const sky = c.createLinearGradient(0, Y(5), 0, Y(28));
      sky.addColorStop(0, '#8fa9c4');
      sky.addColorStop(0.35, s.glass);
      sky.addColorStop(1, '#1d2126');
      c.fillStyle = sky;
      opening(c, 7.4, 28);
      c.fill();
      if (lit) {
        const room = e.createLinearGradient(0, Y(5), 0, Y(28));
        room.addColorStop(0, warm);
        room.addColorStop(1, '#6b4418');
        e.globalAlpha = 0.5 + rand() * 0.35;
        e.fillStyle = room;
        opening(e, 7.4, 28);
        e.fill();
        e.globalAlpha = 1;
      }
      // curtains drawn back at the sides, and the bronze frame
      for (const g of [c, e]) {
        g.save();
        opening(g, 7.4, 28);
        g.clip();
        g.fillStyle = g === c ? 'rgba(150,120,80,0.35)' : 'rgba(0,0,0,0.4)';
        for (const side of [-1, 1]) {
          g.beginPath();
          g.moveTo(X(16 + side * 7.6), Y(4));
          g.quadraticCurveTo(X(16 + side * 3), Y(14), X(16 + side * 6.4), Y(22));
          g.lineTo(X(16 + side * 7.6), Y(28));
          g.fill();
        }
        g.fillStyle = g === c ? '#2b2116' : '#000';
        for (const u of [12.1, 15.7, 19.3]) g.fillRect(X(u), Y(13), 0.6 * k, 15 * k);
        for (const v of [12.8, 20]) g.fillRect(X(8), Y(v), 16 * k, 0.7 * k);
        g.strokeStyle = g.fillStyle;
        g.lineWidth = 0.55 * k;
        for (const a of [-2.36, -1.57, -0.78]) {
          g.beginPath();
          g.moveTo(X(16), Y(13));
          g.lineTo(X(16) + Math.cos(a) * 8 * k, Y(13) + Math.sin(a) * 8 * k);
          g.stroke();
        }
        g.beginPath();
        g.arc(X(16), Y(13), 3 * k, Math.PI, 0);
        g.stroke();
        g.restore();
      }
      c.fillStyle = s.trim;
      c.beginPath();
      c.moveTo(X(14.6), Y(5.6));
      c.lineTo(X(14), Y(0.8));
      c.lineTo(X(18), Y(0.8));
      c.lineTo(X(17.4), Y(5.6));
      c.fill();
      c.strokeStyle = 'rgba(90,70,40,0.5)';
      c.lineWidth = 0.3 * k;
      c.stroke();
      // the sill, and the band between the floors
      c.fillRect(X(4), Y(28), 24 * k, 1.4 * k);
      c.fillStyle = 'rgba(60,40,15,0.3)';
      c.fillRect(X(4), Y(29.4), 24 * k, 0.5 * k);
      c.fillStyle = s.trim;
      c.fillRect(x, Y(30.3), px, 1.7 * k);
      c.fillStyle = 'rgba(60,40,15,0.22)';
      c.fillRect(x, Y(31.5), px, 0.5 * k);
    }
  }
}

export function canvasTexture(b: DistrictBuilder, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const cv = b.res.canvas(w, h);
  paint(cv.getContext('2d')!);
  const t = b.res.texture(new THREE.CanvasTexture(cv));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function solid(b: DistrictBuilder, color: number, roughness = 0.75, metalness = 0): THREE.MeshStandardMaterial {
  return b.res.material(new THREE.MeshStandardMaterial({ color, roughness, metalness }));
}

/** A material that is `color` by day and glows `glow` after dark. */
export function glowing(b: DistrictBuilder, color: number, glow: number, night = 1, day = 0): THREE.MeshStandardMaterial {
  const m = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ color, roughness: 0.5, emissive: glow, emissiveIntensity: day })));
  return b.nightGlow(m, day, night);
}

// ---- walls --------------------------------------------------------------------------------------------------------------------------

const NO_FLOOD: Flood = () => [0, 0, 0];

/** Real lamps and windows stay visible through the haze long after walls have faded: give back part of what the fog took. */
export const carry = (fragment: string): string =>
  fragment.replace('#include <fog_fragment>', '#include <fog_fragment>\n#ifdef USE_FOG\ngl_FragColor.rgb += totalEmissiveRadiance * fogFactor * 0.7;\n#endif');

export function throughHaze<M extends THREE.Material>(m: M): M {
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = carry(sh.fragmentShader);
  };
  m.customProgramCacheKey = () => 'nyny-haze';
  return m;
}

/** One facade style's walls, gathered into one mesh: position, normal, uv and `flood` (the light thrown up the wall at night). */
export class Skin {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private flood: number[] = [];
  readonly style: FacadeStyle;
  /** Bays across the painted tile. */
  private readonly cells: number;
  constructor(style: FacadeStyle) {
    this.style = style;
    this.cells = style.fine ? 4 : CELLS;
  }

  private vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, f: RGB): void {
    this.pos.push(x, y, z);
    this.nor.push(nx, ny, nz);
    this.uv.push(u, v);
    this.flood.push(f[0], f[1], f[2]);
  }

  /** A wall from a to b (seen from the side the normal points to), y0..y1. `plain` paints it in the bare wall colour (piers, parapets). */
  wall(a: Pt, c: Pt, nx: number, nz: number, y0: number, y1: number, flood: Flood = NO_FLOOD, base = 0, plain = false): void {
    let p0 = a;
    let p1 = c;
    // triangles below wind for a normal of (dz, -dx)
    if ((p1[1] - p0[1]) * nx - (p1[0] - p0[0]) * nz < 0) [p0, p1] = [p1, p0];
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    if (len < 0.05 || y1 - y0 < 0.05) return;
    const bays = plain ? 0 : Math.max(len < this.style.bayW * 0.7 ? 0 : 1, Math.round(len / this.style.bayW));
    const u1 = bays / this.cells || 0.002;
    const vOf = (y: number) => (plain || !bays ? 0.001 : (y - base) / (this.style.floorH * this.cells));
    const rows = Math.max(1, Math.ceil((y1 - y0) / 12));
    for (let i = 0; i < rows; i++) {
      const lo = y0 + ((y1 - y0) * i) / rows;
      const hi = y0 + ((y1 - y0) * (i + 1)) / rows;
      const fl = flood(lo, nx, nz);
      const fh = flood(hi, nx, nz);
      this.vert(p0[0], lo, p0[1], nx, 0, nz, 0, vOf(lo), fl);
      this.vert(p1[0], hi, p1[1], nx, 0, nz, u1, vOf(hi), fh);
      this.vert(p1[0], lo, p1[1], nx, 0, nz, u1, vOf(lo), fl);
      this.vert(p0[0], lo, p0[1], nx, 0, nz, 0, vOf(lo), fl);
      this.vert(p0[0], hi, p0[1], nx, 0, nz, 0, vOf(hi), fh);
      this.vert(p1[0], hi, p1[1], nx, 0, nz, u1, vOf(hi), fh);
    }
  }

  /** All the walls of a footprint. `only` picks faces by their outward normal (for a building with two skins). */
  prism(ring: ReadonlyArray<Pt>, y0: number, y1: number, flood: Flood = NO_FLOOD, base = 0, only?: (nx: number, nz: number) => boolean): void {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const c = ring[(i + 1) % ring.length];
      const dx = c[0] - a[0];
      const dz = c[1] - a[1];
      const len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      let nx = dz / len;
      let nz = -dx / len;
      if (inside(ring, (a[0] + c[0]) / 2 + nx * 0.2, (a[1] + c[1]) / 2 + nz * 0.2)) {
        nx = -nx;
        nz = -nz;
      }
      if (!only || only(nx, nz)) this.wall(a, c, nx, nz, y0, y1, flood, base);
    }
  }

  /** Shallow vertical piers standing off each wall of a footprint, about every `every` metres. */
  piers(ring: ReadonlyArray<Pt>, y0: number, y1: number, every: number, out: number, wide: number, flood: Flood = NO_FLOOD): void {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const c = ring[(i + 1) % ring.length];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (len < wide * 2) continue;
      const tx = (c[0] - a[0]) / len;
      const tz = (c[1] - a[1]) / len;
      let nx = tz;
      let nz = -tx;
      if (inside(ring, (a[0] + c[0]) / 2 + nx * 0.2, (a[1] + c[1]) / 2 + nz * 0.2)) [nx, nz] = [-nx, -nz];
      const n = Math.max(1, Math.round(len / every));
      for (let k = 0; k <= n; k++) {
        const s = Math.min(len - wide / 2, Math.max(wide / 2, (len * k) / n));
        const l: Pt = [a[0] + tx * (s - wide / 2), a[1] + tz * (s - wide / 2)];
        const r: Pt = [a[0] + tx * (s + wide / 2), a[1] + tz * (s + wide / 2)];
        const lo: Pt = [l[0] + nx * out, l[1] + nz * out];
        const ro: Pt = [r[0] + nx * out, r[1] + nz * out];
        this.wall(lo, ro, nx, nz, y0, y1, flood, 0, true);
        this.wall(l, lo, -tx, -tz, y0, y1, flood, 0, true);
        this.wall(r, ro, tx, tz, y0, y1, flood, 0, true);
      }
    }
  }

  mesh(b: DistrictBuilder): void {
    if (!this.pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('flood', new THREE.Float32BufferAttribute(this.flood, 3));
    const s = this.style;
    const px = s.fine ? 128 : CELL;
    const cv = b.res.canvas(this.cells * px, this.cells * px);
    const ev = b.res.canvas(this.cells * px, this.cells * px);
    if (s.fine) paintArches(s, b.rand, cv.getContext('2d')!, ev.getContext('2d')!, this.cells, px);
    else paintTile(s, b.rand, cv.getContext('2d')!, ev.getContext('2d')!);
    const tex = [cv, ev].map((canvas) => {
      const t = b.res.texture(new THREE.CanvasTexture(canvas));
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      return t;
    });
    const m = b.res.material(
      new THREE.MeshStandardMaterial({ map: tex[0], emissiveMap: tex[1], emissive: 0xffffff, emissiveIntensity: 0, roughness: s.rough ?? 0.75, metalness: s.metal ?? 0 }),
    );
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = `attribute vec3 flood;\nvarying vec3 vFlood;\n${sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlood = flood;')}`;
      // `emissive` is white times the night factor, so it doubles as the switch for the floodlights
      sh.fragmentShader = `varying vec3 vFlood;\n${sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vFlood * diffuseColor.rgb * emissive.r;',
      )}`;
      sh.fragmentShader = carry(sh.fragmentShader);
    };
    m.customProgramCacheKey = () => 'nyny-flood';
    b.nightGlow(m, 0, 1);
    b.add(new THREE.Mesh(g, m));
  }
}

// ---- odds and ends -------------------------------------------------------------------------------------------------------------------

/** A flat roof over a footprint. */
export function roof(b: DistrictBuilder, ring: ReadonlyArray<Pt>, y: number, m: THREE.Material, hole?: ReadonlyArray<Pt>): void {
  const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
  if (hole) shape.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z))));
  const g = new THREE.ShapeGeometry(shape);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  const top = new THREE.Mesh(g, m);
  b.add(top);
  noteRoof(b, ring, y, top, hole);
}

/** Many copies of simple shapes merged into one mesh (bulbs, ties, crown windows). */
export class Pile {
  private geos: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): void {
    const flat = g.index ? g.toNonIndexed() : g;
    if (flat !== g) g.dispose();
    flat.clearGroups();
    flat.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    this.geos.push(flat);
  }
  /** A straight round bar from a to c. */
  bar(a: THREE.Vector3, c: THREE.Vector3, r: number, sides = 5): void {
    const d = c.clone().sub(a);
    const len = d.length();
    if (len < 0.05) return;
    const g = new THREE.CylinderGeometry(r, r, len, sides, 1, true);
    const flat = g.toNonIndexed();
    g.dispose();
    flat.clearGroups();
    flat.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    flat.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
    this.geos.push(flat);
  }
  mesh(b: DistrictBuilder, m: THREE.Material, cast = false): void {
    if (!this.geos.length) return;
    const g = mergeGeometries(this.geos, false)!;
    for (const x of this.geos) x.dispose();
    this.geos = [];
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    b.add(mesh);
  }
}

/** A painted board standing upright, facing `ry` (0 = facing south, +z). It glows after dark. */
export function board(
  b: DistrictBuilder,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  ry: number,
  px: number,
  paint: (c: CanvasRenderingContext2D, w: number, h: number) => void,
  night = 1,
  cut = false,
): THREE.Mesh {
  const cw = Math.round(w * px);
  const ch = Math.round(h * px);
  const t = canvasTexture(b, cw, ch, (c) => paint(c, cw, ch));
  const m = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12, roughness: 0.55 })));
  if (cut) m.alphaTest = 0.5;
  b.nightGlow(m, 0.12, night);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  b.add(mesh);
  return mesh;
}

/** Lettering that fits a box: shrinks the type until it does. */
export function words(c: CanvasRenderingContext2D, text: string, cx: number, cy: number, maxW: number, px: number, font: string, color: string): void {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = font.replace('#', String(Math.round(px)));
  const wide = c.measureText(text).width;
  // measured once and scaled: trying size after size makes the browser build a font for each one
  if (wide > maxW) c.font = font.replace('#', String(Math.max(6, Math.floor((px * maxW) / wide))));
  c.fillStyle = color;
  c.fillText(text, cx, cy);
}

/**
 * The host does not batch a district's meshes, so the district does it as its last step: one mesh for each material, and every plain colour folded
 * into one vertex-coloured material for each surface finish. The landmark is compact, so merging across all of it costs no useful culling.
 */
export function* merge(b: DistrictBuilder): Generator<string, void, void> {
  b.root.updateMatrixWorld(true);
  const night = new Set<THREE.Material>(b.nightMaterials.map((n) => n.mat));
  const finishes = new Map<string, THREE.Material>();
  const buckets = new Map<string, { material: THREE.Material; receive: boolean; cast: boolean; geos: THREE.BufferGeometry[] }>();
  const old: THREE.Mesh[] = [];
  b.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.dynamic || (m as unknown as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material)) return; // what moves stays its own
    const src = m.geometry;
    const geo = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(src.attributes)) geo.setAttribute(name, a.clone());
    geo.setIndex(src.index ? src.index.clone() : Array.from({ length: src.getAttribute('position').count }, (_, i) => i));
    geo.applyMatrix4(m.matrixWorld);
    let material: THREE.Material = m.material;
    const s = material as THREE.MeshStandardMaterial;
    if (s.type === 'MeshStandardMaterial' && !s.map && !s.transparent && !s.vertexColors && s.side === THREE.FrontSide && !night.has(s) && s.emissive.getHex() === 0) {
      const key = `${s.roughness}|${s.metalness}`;
      let shared = finishes.get(key);
      if (!shared) finishes.set(key, (shared = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: s.roughness, metalness: s.metalness }))));
      const n = geo.getAttribute('position').count;
      const colors = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) s.color.toArray(colors, i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      material = shared;
    }
    const key = `${material.uuid}|${m.castShadow}|${m.receiveShadow}|${Object.keys(geo.attributes).sort().join()}`;
    let bucket = buckets.get(key);
    if (!bucket) buckets.set(key, (bucket = { material, receive: m.receiveShadow, cast: m.castShadow, geos: [] }));
    bucket.geos.push(geo);
    old.push(m);
  });
  for (const m of old) {
    m.removeFromParent();
    m.geometry.dispose();
  }
  for (const bucket of buckets.values()) {
    yield 'merge';
    const merged = mergeGeometries(bucket.geos, false);
    if (!merged) throw new Error('nyny: two meshes of one material would not merge');
    for (const g of bucket.geos) g.dispose();
    const mesh = new THREE.Mesh(merged, bucket.material);
    mesh.castShadow = bucket.cast;
    mesh.receiveShadow = bucket.receive;
    b.root.add(mesh);
  }
}
