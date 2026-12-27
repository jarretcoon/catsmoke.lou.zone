// The small gardens in front of the wedding chapels: mounds of leaves with flowers on them, sago palms, clipped balls and spirals, bushes on a trellis.
// Everything goes into one mesh with a colour at every corner.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { palmCrown } from '../world/clippedGreen.ts';
import { leafPaint } from './heroChapelKit.ts';
import { mesh } from './heroParisKit.ts';
import { leafBlob } from './leafBlob.ts';
import { posies } from './posies.ts';

export const LANTANA = [0xe8481c, 0xf6a01e, 0xe02f22, 0xffc23a, 0xd8341a];
export const ROSES = [0xd81e3c, 0xf0567a, 0xffffff, 0xb81230, 0xffa9bd];
const GREENS = [0x4d7a3a, 0x5f8f45, 0x3f6a34];

export class Garden {
  private readonly geos: THREE.BufferGeometry[] = [];
  private readonly mounds: THREE.BufferGeometry[] = [];

  /** A ball of leaves in one of three greens, a corner shared wherever sides meet. */
  private mound(kind: number): THREE.BufferGeometry {
    if (this.mounds[kind]) return this.mounds[kind];
    const g = leafBlob(kind + 1);
    g.deleteAttribute('uv');
    const flat = mergeVertices(g);
    const n = flat.getAttribute('position').count;
    const nor = flat.getAttribute('normal');
    const [t, col] = [new THREE.Color(GREENS[kind % 3]), new Float32Array(n * 3)];
    for (let i = 0; i < n; i++) {
      const s = 0.62 + 0.38 * Math.max(0, nor.getY(i));
      col.set([t.r * s, t.g * s, t.b * s], i * 3);
    }
    flat.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return (this.mounds[kind] = flat);
  }

  /** A low heap `r` across, with `many` flowers in one or two of the colours. */
  heap(x: number, z: number, r: number, seed: number, many: number, petals: readonly number[], y = 0, tall = 0.6, size = 0.85): void {
    this.geos.push(this.mound(seed % 6).clone().scale(r, r * tall, r).translate(x, y, z));
    if (many) this.geos.push(posies(r, many, seed, petals, size).scale(1, tall / 0.5, 1).translate(x, y, z));
  }

  /** Clipped balls on a stem, one over another, or a cone: `parts` are heights and half widths. */
  clipped(x: number, z: number, parts: readonly (readonly [number, number])[], seed: number): void {
    for (const [y, r] of parts) this.geos.push(this.mound(seed % 6).clone().scale(r, r, r).rotateY(y).translate(x, y, z));
  }

  /** A sago palm: a crown of stiff fronds just off the ground. */
  sago(x: number, z: number, long: number, seed: number, y = 0.35): void {
    this.geos.push(palmCrown(long, 9, seed).translate(x, y, z));
  }

  /** A bush up a wall or a trellis from (x0, z0) to (x1, z1), `h` high, thick with flowers. */
  climber(x0: number, z0: number, x1: number, z1: number, h: number, seed: number, petals: readonly number[]): void {
    const long = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(2, Math.round(long / 0.3));
    const [nx, nz] = [(z1 - z0) / long, (x0 - x1) / long];
    for (let i = 0; i <= n; i++) {
      const [x, z] = [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n];
      const tall = h * (0.66 + 0.34 * Math.sin(i * 1.3 + seed) ** 2);
      for (let y = 0.12, j = 0; y < tall; y += 0.27, j++) {
        const [off, r] = [Math.sin(j * 5.1 + i * 2.3) * 0.09, 0.19 + ((i * 3 + j * 5) % 4) * 0.025];
        this.heap(x + nx * off, z + nz * off, r, seed + i * 3 + j * 7, (i + j) % 2 ? 4 : 2, petals, y, 1, 0.75);
      }
    }
  }

  plant(b: DistrictBuilder): void {
    if (!this.geos.length) return;
    for (const g of this.geos) {
      const n = g.getAttribute('position').count;
      if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
    }
    const all = mergeGeometries(this.geos);
    if (!all) throw new Error('chapel garden: leaves would not merge');
    for (const g of [...this.geos, ...this.mounds]) g?.dispose();
    mesh(b, all, leafPaint(b)).castShadow = false;
  }
}
