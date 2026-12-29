// The two street fronts of the Planet Hollywood block that bend: the Miracle Mile Shops' and Harmon Corner's, as lines one can measure along.
// Pure numbers (checks/unit/heroPlanetFront.test.mjs reads them in Node).
import { CORNER, MALL } from './heroPlanetPlan.ts';
import type { Ring } from './rowGeo.ts';

/** A front that bends: metres along it from its north end, and points at any distance out from it. */
export class Path {
  readonly at: number[] = [0];
  readonly len: number;
  private readonly normals: [number, number][];

  readonly pts: Ring;

  constructor(pts: Ring) {
    this.pts = pts;
    const n = pts.length;
    const edge: [number, number][] = [];
    for (let i = 0; i + 1 < n; i++) {
      const [ax, az] = pts[i];
      const [cx, cz] = pts[i + 1];
      const l = Math.hypot(cx - ax, cz - az);
      this.at.push(this.at[i] + l);
      edge.push([-(cz - az) / l, (cx - ax) / l]); // going south, the street is on the right: west
    }
    this.len = this.at[n - 1];
    this.normals = pts.map((_, i) => {
      const a = edge[Math.max(0, i - 1)];
      const c = edge[Math.min(n - 2, i)];
      const [x, z] = [a[0] + c[0], a[1] + c[1]];
      const l = Math.hypot(x, z);
      const k = 1 / Math.max(0.6, (x * a[0] + z * a[1]) / l) / l; // a mitre, kept short at sharp corners
      return [x * k, z * k];
    });
  }

  private seg(s: number): [number, number] {
    let i = 0;
    while (i < this.pts.length - 2 && s > this.at[i + 1]) i++;
    return [i, Math.min(1, Math.max(0, (s - this.at[i]) / (this.at[i + 1] - this.at[i])))];
  }

  /** World x and z, `out` metres towards the street. */
  p(s: number, out = 0): [number, number] {
    const [i, t] = this.seg(s);
    const [ax, az] = this.pts[i];
    const [cx, cz] = this.pts[i + 1];
    const nx = this.normals[i][0] * (1 - t) + this.normals[i + 1][0] * t;
    const nz = this.normals[i][1] * (1 - t) + this.normals[i + 1][1] * t;
    return [ax + (cx - ax) * t + nx * out, az + (cz - az) * t + nz * out];
  }

  /** From s0 to s1, cut where the front bends. */
  cuts(s0: number, s1: number): number[] {
    return [s0, ...this.at.filter((a) => a > s0 + 0.02 && a < s1 - 0.02), s1];
  }
}

/** The Strip front from its north corner to Harmon Corner. */
export const FRONT: Ring = [...MALL.slice(0, 7).reverse(), ...[...MALL.slice(MALL.findIndex(([, z]) => z === 650.36))].reverse()];
/** Where the casino's and the mall's doors are (z of their middle): the insides open here. */
export const DOORS = { mall: 514, casino: 575 } as const;
/** Which stretches the old wall must leave to this file. */
export const isFront = (mx: number): boolean => mx < 28.3;

/** Its street side, from the mall round to Harmon Avenue. */
export const BEND: Ring = [...CORNER.slice(CORNER.findIndex(([, z]) => z === 722.08))].reverse();
/** Floors and the screen (metres up). */
export const HARMON = { terrace: 11, roof: 15.4, led0: 18.6, led1: 36.9, ledFrom: 661.63 } as const;
