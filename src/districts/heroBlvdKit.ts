// What BLVD is put together from: a street front with its own left-to-right measure, flat pictures gathered into one mesh a sheet, solids that follow an
// outline to the metre, and flights of stairs and escalators.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Merger } from '../world/southKit.ts';
import { mesh } from './heroParisKit.ts';
import type { Spot } from './signSheet.ts';

/** Flat pictures off one sheet, gathered into one mesh. */
export class Quads {
  private readonly pos: number[] = [];
  private readonly uv: number[] = [];

  /** From (x0, z0) to (x1, z1), left to right as its reader sees it. */
  up(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, [a, c, d, e]: Spot): void {
    this.pos.push(x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z0);
    this.uv.push(a, c, d, c, d, e, a, c, d, e, a, e);
  }

  /** The same, with a foot that is lower or higher at its right end; the picture is cut by it, not squeezed. */
  cut(x0: number, z0: number, x1: number, z1: number, left: number, right: number, y0: number, y1: number, [a, c, d, e]: Spot): void {
    const v = (y: number) => c + ((e - c) * (y - y0)) / (y1 - y0);
    this.pos.push(x0, left, z0, x1, right, z1, x1, y1, z1, x0, left, z0, x1, y1, z1, x0, y1, z0);
    this.uv.push(a, v(left), d, v(right), d, e, a, v(left), d, e, a, e);
  }

  build(b: DistrictBuilder, m: THREE.Material): THREE.Mesh | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    const o = mesh(b, g, m);
    o.castShadow = false;
    return o;
  }
}

/** A stretch of wall: `u` runs left to right for somebody standing in front of it, `d` comes out of it toward them. */
export class Front {
  readonly len: number;
  private readonly ux: number;
  private readonly uz: number;
  constructor(private readonly mg: Merger, private readonly ax: number, private readonly az: number, bx: number, bz: number) {
    this.len = Math.hypot(bx - ax, bz - az);
    this.ux = (bx - ax) / this.len;
    this.uz = (bz - az) / this.len;
  }
  /** Turned by this about the vertical, a thing that faces +z faces the street. */
  get yaw(): number {
    return Math.atan2(-this.uz, this.ux);
  }
  at(u: number, d: number): [number, number] {
    return [this.ax + this.ux * u - this.uz * d, this.az + this.uz * u + this.ux * d];
  }
  box(m: THREE.Material, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, cast = false): void {
    const [x, z] = this.at((u0 + u1) / 2, (d0 + d1) / 2);
    this.mg.box(m, x, (y0 + y1) / 2, z, Math.abs(u1 - u0), y1 - y0, Math.abs(d1 - d0), Math.atan2(-this.uz, this.ux), cast);
  }
  picture(q: Quads, u0: number, u1: number, y0: number, y1: number, d: number, s: Spot): void {
    const [x0, z0] = this.at(u0, d);
    const [x1, z1] = this.at(u1, d);
    q.up(x0, z0, x1, z1, y0, y1, s);
  }
  /** Four bars round an opening. */
  frame(m: THREE.Material, u0: number, u1: number, y0: number, y1: number, t: number, d0: number, d1: number): void {
    this.box(m, u0, u0 + t, y0, y1, d0, d1, true);
    this.box(m, u1 - t, u1, y0, y1, d0, d1, true);
    this.box(m, u0 + t, u1 - t, y1 - t, y1, d0, d1, true);
  }
  /** A sign standing out from the wall like a flag, read from both sides. */
  blade(m: THREE.Material, q: Quads, u: number, y0: number, y1: number, d0: number, d1: number, s: Spot): void {
    this.box(m, u - 0.14, u + 0.14, y0 - 0.06, y1 + 0.06, d0 - 0.3, d1 + 0.04, true);
    for (const [k, p, r] of [[-0.16, d0, d1], [0.16, d1, d0]]) {
      const [x0, z0] = this.at(u + k, p);
      const [x1, z1] = this.at(u + k, r);
      q.up(x0, z0, x1, z1, y0, y1, s);
    }
  }
}

/** Solid boxes for every cell of `size` metres whose middle passes `test`, neighbouring cells merged. `isWall` false makes a floor he can stand on. */
export function fillSolid(b: DistrictBuilder, x0: number, x1: number, z0: number, z1: number, size: number, y0: number, y1: number, isWall: boolean, test: (x: number, z: number) => boolean): void {
  const nx = Math.ceil((x1 - x0) / size);
  const nz = Math.ceil((z1 - z0) / size);
  let open = new Map<string, number>();
  for (let k = 0; k <= nz; k++) {
    const runs = new Set<string>();
    for (let i = 0, from = -1; i <= nx; i++) {
      const on = k < nz && i < nx && test(x0 + (i + 0.5) * size, z0 + (k + 0.5) * size);
      if (on && from < 0) from = i;
      if (!on && from >= 0) {
        runs.add(`${from}:${i}`);
        from = -1;
      }
    }
    const next = new Map<string, number>();
    for (const r of runs) next.set(r, open.get(r) ?? k);
    for (const [r, row] of open) {
      if (runs.has(r)) continue;
      const [i0, i1] = r.split(':').map(Number);
      b.collider(x0 + i0 * size, x0 + i1 * size, z0 + row * size, z0 + k * size, y0, y1, isWall);
    }
    open = next;
  }
}

/** A thin wall along a line, solid from y0 to y1. */
export function rail(b: DistrictBuilder, ax: number, az: number, bx: number, bz: number, y0: number, y1: number): void {
  // one box for a line that is nearly straight: along a row of staggered ones Lou slid out at the corner over the drive
  const straight = Math.abs(bx - ax) < 0.35 || Math.abs(bz - az) < 0.35;
  const n = straight ? 1 : Math.ceil(Math.hypot(bx - ax, bz - az) / 0.6);
  for (let i = 0; i < n; i++) {
    const [x0, z0, x1, z1] = [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, ax + ((bx - ax) * (i + 1)) / n, az + ((bz - az) * (i + 1)) / n];
    b.collider(Math.min(x0, x1) - 0.08, Math.max(x0, x1) + 0.08, Math.min(z0, z1) - 0.08, Math.max(z0, z1) + 0.08, y0, y1, true);
  }
}

export interface Climb {
  /** The foot and the head of the flight; it rises toward +x. */
  x0: number;
  x1: number;
  top: number;
}

/** A sloping bar over a climb: from `lift` above the slope's line, `h` tall, between z0 and z1. */
export function slope(mg: Merger, m: THREE.Material, c: Climb, z0: number, z1: number, lift: number, h: number): void {
  const run = c.x1 - c.x0;
  const len = Math.hypot(run, c.top);
  const g = new THREE.BoxGeometry(len, h, z1 - z0);
  g.rotateZ(Math.atan2(c.top, run));
  g.translate((c.x0 + c.x1) / 2, c.top / 2 + lift + h / 2, (z0 + z1) / 2);
  mg.add(g, m, true);
}

/** What he climbs: a step every 0.21 m, and a low wall down each side. */
export function climbSolid(b: DistrictBuilder, c: Climb, z0: number, z1: number): void {
  const n = Math.round(c.top / 0.212);
  const run = (c.x1 - c.x0) / n;
  for (let i = 0; i < n; i++) {
    const y = ((i + 1) * c.top) / n;
    b.collider(c.x0 + i * run, c.x0 + (i + 1) * run + 0.02, z0, z1, Math.max(0, y - 0.7), y, false);
  }
  for (let i = 0; i < n; i += 3) {
    const y = (i * c.top) / n;
    for (const z of [z0, z1]) b.collider(c.x0 + i * run, c.x0 + Math.min(n, i + 3) * run, z - 0.07, z + 0.07, Math.max(0, y - 0.5), y + 1.5, true);
  }
}
