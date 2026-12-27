// What is DRAWN up in the air, for what flies (flying.ts). The solid boxes of a district are made for somebody on the street: a hotel's tower is often solid
// up to its first floors only, and a helicopter went straight through the rest. So whatever is drawn near an aircraft is read here, a little every frame, into
// small boxes: one for each 5 m cube something reaches into, no larger than what is in it, so that a flat roof stays flat and can be landed on.
//
// Only read while Lou is in the air, from the districts that stand around him, and forgotten with them. Not solid: plants, light, glass that is hardly there,
// what moves (it has its own boxes), and copies by the hundred (window frames, lamps).
import * as THREE from 'three';
import type { Solid } from './flyModel.ts';

const CELL_M = 5;
/** Lower than this the game's own boxes do (m). */
const LOW_M = 6;
/** How far apart a face is felt (m), and what each box is given to its sides so that none is slipped between. */
const STEP_M = 2;
const SIDE_M = 0.5;
/** No more copies than this of one thing are read. */
const COPIES = 60;
/** How much of a frame reading may take (ms). */
const SLICE_MS = 1.4;

type Columns = Map<number, Solid[]>;
const keyOf = (x: number, z: number): number => Math.floor(x / CELL_M) * 65536 + Math.floor(z / CELL_M);

/** A district as it stands in the world. */
export interface Mount {
  readonly mount: THREE.Object3D;
  readonly box: THREE.Box3;
}

const solidOne = (m: THREE.Material | undefined): boolean =>
  !!m && !m.userData.soft && m.blending !== THREE.AdditiveBlending && (!m.transparent || (m.opacity >= 0.5 && m.depthWrite));

/** Reads what `root` draws over the street into columns of boxes. One yield every few hundred faces. */
export function* readMass(root: THREE.Object3D): Generator<void, Columns, void> {
  const columns: Columns = new Map();
  const cubes = new Map<number, { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; topY: number }>();
  const put = (x: number, y: number, z: number): void => {
    if (y < LOW_M) return;
    const key = keyOf(x, z);
    const level = Math.floor(y / CELL_M);
    const id = key * 256 + level;
    const c = cubes.get(id);
    if (!c) {
      const made = { minX: x - SIDE_M, maxX: x + SIDE_M, minZ: z - SIDE_M, maxZ: z + SIDE_M, minY: y - 0.1, topY: y };
      cubes.set(id, made);
      const column = columns.get(key);
      if (column) column.push(made);
      else columns.set(key, [made]);
      return;
    }
    if (x - SIDE_M < c.minX) c.minX = x - SIDE_M;
    if (x + SIDE_M > c.maxX) c.maxX = x + SIDE_M;
    if (z - SIDE_M < c.minZ) c.minZ = z - SIDE_M;
    if (z + SIDE_M > c.maxZ) c.maxZ = z + SIDE_M;
    if (y - 0.1 < c.minY) c.minY = y - 0.1;
    if (y > c.topY) c.topY = y;
  };
  const meshes: THREE.Mesh[] = [];
  const look = (o: THREE.Object3D): void => {
    if (o.userData.dynamic || o.userData.soft || o.userData.farBatch) return;
    const m = o as THREE.Mesh;
    if (m.isMesh && !(m as unknown as THREE.SkinnedMesh).isSkinnedMesh && m.geometry.attributes.position && solidOne(Array.isArray(m.material) ? m.material[0] : m.material)) meshes.push(m);
    for (const c of o.children) look(c);
  };
  look(root);
  yield;
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const box = new THREE.Box3();
  const world = new THREE.Matrix4();
  let read = 0;
  for (const m of meshes) {
    const g = m.geometry;
    const p = g.attributes.position;
    const ix = g.index;
    const n = ix ? ix.count : p.count;
    const copies = m as unknown as THREE.InstancedMesh;
    const many = copies.isInstancedMesh ? copies.count : 1;
    if (many > COPIES) continue;
    if (!g.boundingBox) g.computeBoundingBox();
    for (let k = 0; k < many; k++) {
      world.copy(m.matrixWorld);
      if (copies.isInstancedMesh) {
        copies.getMatrixAt(k, world);
        world.premultiply(m.matrixWorld);
      }
      box.copy(g.boundingBox!).applyMatrix4(world);
      if (!(box.max.y > LOW_M)) continue;
      const e = world.elements;
      const high = (i: number): number => e[1] * p.getX(i) + e[5] * p.getY(i) + e[9] * p.getZ(i) + e[13];
      for (let i = 0; i + 2 < n; i += 3) {
        if (++read % 400 === 0) yield;
        const [ia, ib, ic] = ix ? [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)] : [i, i + 1, i + 2];
        if (high(ia) < LOW_M && high(ib) < LOW_M && high(ic) < LOW_M) continue;
        a.fromBufferAttribute(p, ia).applyMatrix4(world);
        b.fromBufferAttribute(p, ib).applyMatrix4(world);
        c.fromBufferAttribute(p, ic).applyMatrix4(world);
        const parts = Math.min(400, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / STEP_M));
        if (parts <= 1) {
          put(a.x, a.y, a.z);
          put(b.x, b.y, b.z);
          put(c.x, c.y, c.z);
          continue;
        }
        for (let s = 0; s <= parts; s++) {
          for (let t = 0; t <= parts - s; t++) {
            const [u, v] = [s / parts, t / parts];
            const w = 1 - u - v;
            put(a.x * w + b.x * u + c.x * v, a.y * w + b.y * u + c.y * v, a.z * w + b.z * u + c.z * v);
          }
          if (parts > 20 && s % 8 === 7) yield;
        }
      }
    }
  }
  return columns;
}

export class DrawnMass {
  private readonly held = new Map<THREE.Object3D, Columns>();
  private reading: { mount: THREE.Object3D; run: Generator<void, Columns, void> } | null = null;

  /** Reads on for a moment: the district nearest to (x, z) first. `mounts`: those that stand around it now. True when one more is known. */
  step(mounts: readonly Mount[], x: number, z: number, ms = SLICE_MS): boolean {
    const until = performance.now() + ms;
    if (this.reading && !mounts.some((m) => m.mount === this.reading!.mount)) this.reading = null; // it was put away meanwhile
    if (!this.reading) {
      let best = Infinity;
      let next: THREE.Object3D | null = null;
      for (const m of mounts) {
        if (this.held.has(m.mount) || m.box.max.y < LOW_M) continue;
        const d = Math.hypot(Math.max(m.box.min.x - x, 0, x - m.box.max.x), Math.max(m.box.min.z - z, 0, z - m.box.max.z));
        if (d < best) [best, next] = [d, m.mount];
      }
      if (!next) return false;
      for (const k of this.held.keys()) if (!mounts.some((m) => m.mount === k)) this.held.delete(k);
      this.reading = { mount: next, run: readMass(next) };
    }
    for (;;) {
      const r = this.reading.run.next();
      if (r.done) {
        this.held.set(this.reading.mount, r.value);
        this.reading = null;
        return true;
      }
      if (performance.now() > until) return false;
    }
  }

  /** The boxes within `r` of (x, z), from `below` to `above`, added to `out`. */
  near(x: number, z: number, r: number, below: number, above: number, out: Solid[]): Solid[] {
    for (const columns of this.held.values()) {
      for (let i = Math.floor((x - r) / CELL_M); i <= Math.floor((x + r) / CELL_M); i++) {
        for (let j = Math.floor((z - r) / CELL_M); j <= Math.floor((z + r) / CELL_M); j++) {
          const column = columns.get(i * 65536 + j);
          if (column) for (const s of column) if (s.topY > below && s.minY < above) out.push(s);
        }
      }
    }
    return out;
  }

  clear(): void {
    this.held.clear();
    this.reading = null;
  }
}
