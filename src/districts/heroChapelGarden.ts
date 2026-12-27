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
  private readonly rounds: THREE.BufferGeometry[] = [];
  private readonly darks: THREE.BufferGeometry[] = [];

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

  /** What is behind the leaves of a climber: the same ball, dark. */
  private dark(kind: number): THREE.BufferGeometry {
    if (this.darks[kind]) return this.darks[kind];
    const g = this.mound(kind).clone();
    const c = g.getAttribute('color');
    for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 0.5, c.getY(i) * 0.5, c.getZ(i) * 0.5);
    return (this.darks[kind] = g);
  }

  /** The same rounder, for a heap that is looked at from beside it: flat underneath, so that nothing of it shows through the bowl or the bed it grows in. */
  private round(kind: number): THREE.BufferGeometry {
    if (this.rounds[kind]) return this.rounds[kind];
    const ball = new THREE.IcosahedronGeometry(1, 2);
    ball.deleteAttribute('uv');
    ball.deleteAttribute('normal');
    const g = mergeVertices(ball);
    const p = g.getAttribute('position');
    const [t, col] = [new THREE.Color(GREENS[kind % 3]), new Float32Array(p.count * 3)];
    for (let i = 0; i < p.count; i++) {
      const [px, py, pz] = [p.getX(i), p.getY(i), p.getZ(i)];
      const h = Math.sin(px * 12.9898 + py * 78.233 + pz * 37.719 + kind * 4.137) * 43758.5453;
      const k = 0.86 + (h - Math.floor(h)) * 0.16;
      p.setXYZ(i, px * k, Math.max(py * k, -0.06), pz * k);
      const s = 0.42 + 0.4 * Math.max(0, py);
      col.set([t.r * s, t.g * s, t.b * s], i * 3);
    }
    g.computeVertexNormals();
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return (this.rounds[kind] = g);
  }

  /** Single leaves standing out of a heap, so that its edge is leaves and not a line; out of the whole ball, not its upper half, when it hangs on a trellis. */
  private leaves(r: number, tall: number, seed: number, ball = false): THREE.BufferGeometry {
    const many = ball ? 22 : Math.round(34 + r * 90);
    const [pos, nor, col, index]: number[][] = [[], [], [], []];
    const [n, side, way, at, p, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Color()];
    for (let i = 0; i < many; i++) {
      const roll = (k: number): number => (((seed + 1) * 0.317 + (i + 1) * k) % 1 + 1) % 1;
      const up = 1 - ((ball ? 1.6 : 1) * (i + 0.5)) / many;
      const flat = Math.sqrt(1 - up * up);
      const a = i * 2.399963 + seed * 1.7;
      n.set(Math.cos(a) * flat, up / tall, Math.sin(a) * flat).normalize();
      way.set(roll(0.7548777) - 0.5, roll(0.5698403) - 0.2, roll(0.4142136) - 0.5).normalize();
      side.crossVectors(way, n).normalize();
      way.crossVectors(n, side).addScaledVector(n, 0.55).normalize();
      at.set(Math.cos(a) * flat * r, up * r * tall, Math.sin(a) * flat * r).multiplyScalar(0.9);
      const [long, wide] = [(ball ? 0.12 : 0.075) + roll(0.6180341) * 0.05, (ball ? 0.036 : 0.02) + roll(0.3247179) * 0.01];
      c.setHex(GREENS[(seed + i) % 3]).multiplyScalar(0.8 + roll(0.2360679) * 0.5);
      const first = pos.length / 3;
      for (const [along, across, shade] of [[0, 0, 0.55], [0.5, 1, 0.95], [1, 0, 1.1], [0.5, -1, 0.85]]) {
        p.copy(at).addScaledVector(way, along * long).addScaledVector(side, across * wide);
        pos.push(p.x, ball ? p.y : Math.max(p.y, 0), p.z);
        nor.push(n.x, n.y, n.z);
        col.push(c.r * shade, c.g * shade, c.b * shade);
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(index);
    return g;
  }

  /** A low heap `r` across, with `many` flowers (twice as many small ones) in one or two of the colours. */
  heap(x: number, z: number, r: number, seed: number, many: number, petals: readonly number[], y = 0, tall = 0.6, size = 0.85): void {
    this.geos.push(this.round(seed % 6).clone().scale(r, r * tall, r).translate(x, y, z), this.leaves(r, tall, seed).translate(x, y, z));
    if (many) this.geos.push(posies(r, many * 2, seed, petals, size, tall).translate(x, y, z));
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
        const [px, pz, s] = [x + nx * off, z + nz * off, seed + i * 3 + j * 7];
        // (leaves over a dark heart, the roses facing out from the wall)
        this.geos.push(this.dark(s % 6).clone().scale(r * 0.86, r * 0.86, r * 0.86).translate(px, y, pz), this.leaves(r, 1, s, true).translate(px, y, pz));
        for (const out of [-1, 1]) this.geos.push(posies(r, (i + j) % 2 ? 4 : 2, s + out, petals, 1.25, 1).applyMatrix4(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(nz, 0, -nx), 1.05 * out)).translate(px, y, pz));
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
    for (const g of [...this.geos, ...this.mounds, ...this.rounds, ...this.darks]) g?.dispose();
    mesh(b, all, leafPaint(b)).castShadow = false;
  }
}
