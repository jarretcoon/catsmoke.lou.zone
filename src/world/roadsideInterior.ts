import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { glowMat, vcMat, type Kit } from './interiorKit';
import { carpet, type Fitout } from './newFloorKit';
import { mat } from './props';

/*
 * What the insides of the small casinos off the Strip share (the OYO, the Mardi Gras, the Stage Door, the Gold Spike, Dotty's, the Cabana Bar): the way
 * through a thick outer wall, boards and planks, screens on a wall, lamps on cords, booths, bottles.
 */

/** A door in a wall that runs along x or z: its middle on the outer face, the way out, half its width, its height. */
export interface StraightDoor {
  readonly x: number;
  readonly z: number;
  readonly out: readonly [number, number];
  readonly half: number;
  readonly h: number;
}

/**
 * The lining of a doorway from the outer face of a wall to `deep` metres behind it: floor, two jambs, a lit lintel. `over`: filled above the lintel up to that
 * height for the last 1.2 metres, where the casino floor's own wall has a taller opening.
 */
export function lining(b: WorldBuilder, d: StraightDoor, deep: number, wall: number, floor: number, over = 0): void {
  const [ox, oz] = d.out;
  const [cx, cz] = [d.x - (ox * deep) / 2, d.z - (oz * deep) / 2];
  const alongX = oz !== 0;
  const size = (across: number, thick: number): [number, number] => (alongX ? [across, thick] : [thick, across]);
  const [fw, fd] = size(d.half * 2, deep + 0.1);
  b.floor(cx, cz, fw, fd, mat(floor, 0.75), 0.026);
  const m = mat(wall, 0.7);
  for (const s of [-1, 1]) {
    const [w, t] = size(0.14, deep);
    b.box(cx + (alongX ? s * (d.half + 0.07) : 0), 0, cz + (alongX ? 0 : s * (d.half + 0.07)), w, d.h, t, m, true);
  }
  const [w, t] = size(d.half * 2, deep);
  b.box(cx, d.h, cz, w, 0.12, t, mat(0xfff0d8, 0.8, 0, { emissive: 0xffe4b8, emissiveIntensity: 0.5 }));
  if (over > d.h + 0.12) {
    const [ow, ot] = size(d.half * 2 + 0.02, 1.22);
    b.box(d.x - ox * (deep - 0.6), d.h + 0.12, d.z - oz * (deep - 0.6), ow, over - d.h - 0.12, ot, m, true);
  }
}

/** Wooden boards, four across a metre, in a run of near colours. */
export const planks = (id: string, gap: string, shades: readonly string[]): THREE.MeshStandardMaterial =>
  carpet(id, gap, (ctx, S) => {
    const n = shades.length;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 2; i++) {
      const [w, h] = [S / 2, S / 16];
      const x = i * w + ((j * 5) % 4) * (S / 8);
      ctx.fillStyle = shades[(i * 3 + j * 5) % n];
      for (const dx of [0, -S]) ctx.fillRect(x + dx + 1, j * h + 1, w - 2, h - 2);
      ctx.fillStyle = 'rgba(40,24,12,0.18)';
      for (const dx of [0, -S]) for (let q = 0; q < 3; q++) ctx.fillRect(x + dx + 6, j * h + 7 + q * 8, w - 12, 1.2);
    }
  });

/** A room's four walls dressed on their inner faces with wainscot, a rail and a colour over it; `skip`: lengths along a wall left bare [side, from, to]. */
export function wainscot(k: Kit, r: { x0: number; x1: number; z0: number; z1: number; h: number }, t: number, look: { low: number; rail: number; high: number; y: number }, skip: readonly (readonly ['north' | 'south' | 'east' | 'west', number, number])[] = []): void {
  for (const side of ['north', 'south', 'east', 'west'] as const) {
    const alongX = side === 'north' || side === 'south';
    const [a, c] = alongX ? [r.x0 + t, r.x1 - t] : [r.z0 + t, r.z1 - t];
    const cuts = skip.filter((s) => s[0] === side).map((s) => [s[1], s[2]]).sort((p, q) => p[0] - q[0]);
    let from = a;
    for (const [p, q] of [...cuts, [c, c]]) {
      if (p - from > 0.05) {
        const mid = (from + p) / 2;
        const n = { north: r.z0 + t + 0.03, south: r.z1 - t - 0.03, west: r.x0 + t + 0.03, east: r.x1 - t - 0.03 }[side];
        const put = (color: number, y: number, h: number, thick: number): void => {
          if (alongX) k.box(vcMat(0.7), color, mid, y, n, p - from, h, thick);
          else k.box(vcMat(0.7), color, n, y, mid, thick, h, p - from);
        };
        put(look.low, look.y / 2, look.y, 0.06);
        put(look.rail, look.y, 0.08, 0.1);
        put(look.high, (look.y + r.h) / 2, r.h - look.y, 0.04);
      }
      from = Math.max(from, q);
    }
  }
}

/** A screen on a wall, its face toward `ry`: a game on it in three or four plain colours. */
export function screen(k: Kit, x: number, y: number, z: number, w: number, ry: number, seed: number): void {
  k.at(x, y, z, ry, () => {
    k.box(vcMat(0.4), 0x101014, 0, 0, 0, w, w * 0.58, 0.07);
    const g = glowMat();
    const field = [0x2f7a3a, 0x2a5a9a, 0x8a5a2a, 0xe8eef2, 0x7a1c24][seed % 5];
    k.box(g, field, 0, 0, 0.04, w * 0.94, w * 0.51, 0.01);
    k.box(g, 0xf4f0e0, 0, -w * 0.2, 0.047, w * 0.94, w * 0.05, 0.01);
    for (let i = 0; i < 5; i++) k.box(g, [0xf4f0e0, 0x101014, 0xd83a2a][(i + seed) % 3], (((i * 37 + seed * 13) % 17) / 17 - 0.5) * w * 0.8, (((i * 23 + seed * 7) % 11) / 11 - 0.35) * w * 0.3, 0.047, w * 0.035, w * 0.07, 0.01);
  });
}

/** Rows of bottles on lit shelves against a wall, `w` wide, looking along `ry`. */
export function bottles(k: Kit, x: number, y: number, z: number, w: number, rows: number, ry: number, glow: number, seed = 1): void {
  k.at(x, y, z, ry, () => {
    k.box(vcMat(0.7), 0x1c1512, 0, (rows * 0.42) / 2, -0.02, w, rows * 0.42 + 0.1, 0.05);
    for (let j = 0; j < rows; j++) {
      k.box(glowMat(), glow, 0, j * 0.42 + 0.01, 0.12, w, 0.025, 0.2);
      for (let q = 0; q * 0.12 < w - 0.16; q++) {
        const c = [0x2f5a2e, 0x8a4a1c, 0xd8a03a, 0xc8d8e0, 0x7a1518, 0x1c1c22, 0x3a78a8][(q * 5 + j * 3 + seed) % 7];
        const t = 0.2 + ((q * 7 + j + seed) % 4) * 0.02;
        k.cyl(vcMat(0.2, 0.1), c, -w / 2 + 0.1 + q * 0.12, j * 0.42 + 0.02 + t / 2, 0.12, 0.032, 0.036, t, 6);
        k.cyl(vcMat(0.3), c, -w / 2 + 0.1 + q * 0.12, j * 0.42 + 0.05 + t, 0.12, 0.012, 0.014, 0.08, 5);
      }
    }
  });
}

/** A lamp on a cord. */
export function pendant(k: Kit, x: number, y: number, z: number, top: number, r: number, glow: number, shade: number): void {
  k.cyl(vcMat(0.6), 0x2a2620, x, (y + top) / 2, z, 0.012, 0.012, top - y, 4);
  k.cyl(vcMat(0.5, 0.3), shade, x, y + r * 0.5, z, r * 0.35, r, r, 14);
  k.cyl(glowMat(), glow, x, y + 0.01, z, r * 0.9, r * 0.9, 0.02, 14);
}

/** Plain light panels in a low ceiling. */
export function troffers(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, step: number, color: number, w = 1.1, d = 0.5): void {
  const [nx, nz] = [Math.max(1, Math.round((x1 - x0) / step)), Math.max(1, Math.round((z1 - z0) / step))];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) k.box(glowMat(), color, x0 + ((i + 0.5) * (x1 - x0)) / nx, y, z0 + ((j + 0.5) * (z1 - z0)) / nz, w, 0.03, d);
}

/** A booth: two padded benches either side of a table, open to `ry`'s left and right. Anybody can sit in it. */
export function booth(f: Fitout, x: number, z: number, alongX: boolean, cloth: number, top: number, taken: readonly number[] = []): void {
  // (the benches face each other across the table, along x or along z)
  for (const s of [-1, 1]) {
    const [bx, bz] = alongX ? [x + s * 0.95, z] : [x, z + s * 0.95];
    const rot = alongX ? (-s * Math.PI) / 2 : s > 0 ? Math.PI : 0;
    f.sofa(bx, bz, rot, 1.3, cloth, 0x2a2620, taken.includes(s) ? [0] : []);
  }
  const [w, d] = alongX ? [0.7, 1.2] : [1.2, 0.7];
  f.solid(x - w / 2 + 0.05, x + w / 2 - 0.05, z - d / 2 + 0.05, z + d / 2 - 0.05, 0.75, (k) => {
    k.box(vcMat(0.35), top, x, 0.74, z, w, 0.05, d);
    k.cyl(vcMat(0.35, 0.7), 0x9a9a9a, x, 0.37, z, 0.05, 0.05, 0.72, 8);
    k.cyl(vcMat(0.35, 0.7), 0x9a9a9a, x, 0.03, z, 0.24, 0.26, 0.04, 12);
    k.cyl(vcMat(0.4), 0xc4201b, x + 0.12, 0.85, z + 0.1, 0.03, 0.035, 0.17, 7);
    k.cyl(vcMat(0.4), 0xe8b02a, x + 0.12, 0.85, z - 0.02, 0.03, 0.035, 0.17, 7);
  });
}
