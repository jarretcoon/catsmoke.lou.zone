// Where the walls that are DRAWN stand, at the height of Lou's head. The solid ones are plain boxes: a pilaster, a plinth or a kerb reaches up to a metre
// further out than the box behind it, and a wall at a slant is solid in steps. Lou stopped at the box and had his head in the stone. catPhysics.ts asks here
// how far his head may go. It is only for how he is drawn: nothing here stops him, and a wall with nothing solid behind it is left alone.
//
// Read once from a district's meshes when its build is over: every upright triangle that goes from below his chin to above his ears, as a line on the ground.
import * as THREE from 'three';

/** A face counts when it covers this span (m over the street), so a stair's risers and a kerb do not. */
const LOW_M = 0.42;
const HIGH_M = 0.85;
const AT_M = 0.62;
/** Shorter pieces than this are trim. */
const SHORT_M = 0.2;
const CELL_M = 4;
/** How far from a line somebody can ask for it. */
export const WALL_REACH_M = 1.5;
/** Triangles read before the loader gets its turn back. */
const SLICE = 30000;
/** Or so many lines: one that is kept costs far more than a triangle that is passed over. */
const KEPT = 1500;

/** ax, az, bx, bz, and the way the face looks (nx, nz); then 1 when it is seen from both sides. */
export const STRIDE = 7;
/** Told of every line that is read: the mesh it is of, its numbers, and how high the face goes (m). */
export type Took = (mesh: THREE.Mesh, line: readonly number[], top: number) => void;
type Cells = Map<number, number[]>;
const keyOf = (i: number, j: number): number => i * 65536 + j;

const readable = (o: THREE.Object3D): o is THREE.Mesh => {
  const m = o as THREE.Mesh;
  if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh || !m.visible || m.userData.dynamic) return false;
  const one = Array.isArray(m.material) ? m.material[0] : m.material;
  return !!one && !one.transparent && !!m.geometry.attributes.position;
};

export class DrawnWalls {
  private readonly held = new Map<object, Cells>();

  /** Reads what stands under `root` (in the world's metres once its matrices are). One yield a slice. */
  *read(owner: object, root: THREE.Object3D, took?: Took): Generator<void, void, void> {
    root.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    const look = (o: THREE.Object3D): void => {
      if (!o.visible || o.userData.dynamic) return; // what moves takes along whatever hangs on it
      if (readable(o)) meshes.push(o);
      for (const c of o.children) look(c);
    };
    look(root);
    const cells: Cells = new Map();
    const box = new THREE.Box3();
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    let read = 0;
    let kept = 0;
    for (const m of meshes) {
      const g = m.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      box.copy(g.boundingBox!).applyMatrix4(m.matrixWorld);
      if (!(box.min.y < LOW_M && box.max.y > HIGH_M)) continue;
      const p = g.attributes.position;
      const ix = g.index;
      const n = ix ? ix.count : p.count;
      const material = Array.isArray(m.material) ? m.material[0] : m.material;
      const both = material.side === THREE.DoubleSide ? 1 : 0;
      const flip = (material.side === THREE.BackSide ? -1 : 1) * (m.matrixWorld.determinant() < 0 ? -1 : 1);
      // most of a merged mesh is over his head: heights first, from the one row of the matrix that makes them
      const e = m.matrixWorld.elements;
      const high = (i: number): number => e[1] * p.getX(i) + e[5] * p.getY(i) + e[9] * p.getZ(i) + e[13];
      for (let i = 0; i + 2 < n; i += 3) {
        if (++read % SLICE === 0) yield;
        const [a, b, c] = ix ? [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)] : [i, i + 1, i + 2];
        const [ya, yb, yc] = [high(a), high(b), high(c)];
        if (Math.min(ya, yb, yc) > LOW_M || Math.max(ya, yb, yc) < HIGH_M) continue;
        v[0].fromBufferAttribute(p, a).applyMatrix4(m.matrixWorld);
        v[1].fromBufferAttribute(p, b).applyMatrix4(m.matrixWorld);
        v[2].fromBufferAttribute(p, c).applyMatrix4(m.matrixWorld);
        const [ux, uy, uz] = [v[1].x - v[0].x, v[1].y - v[0].y, v[1].z - v[0].z];
        const [wx, wy, wz] = [v[2].x - v[0].x, v[2].y - v[0].y, v[2].z - v[0].z];
        const nx = (uy * wz - uz * wy) * flip;
        const ny = uz * wx - ux * wz;
        const nz = (ux * wy - uy * wx) * flip;
        const flat = Math.hypot(nx, nz);
        if (flat < Math.abs(ny) * 2 || flat === 0) continue; // a ramp, a hood, a floor
        let [x0, z0, x1, z1] = [0, 0, 0, 0];
        let got = 0;
        for (let k = 0; k < 3; k++) {
          const [s, t] = [v[k], v[(k + 1) % 3]];
          if (s.y > AT_M === t.y > AT_M) continue;
          const f = (AT_M - s.y) / (t.y - s.y);
          if (got++ === 0) [x0, z0] = [s.x + (t.x - s.x) * f, s.z + (t.z - s.z) * f];
          else [x1, z1] = [s.x + (t.x - s.x) * f, s.z + (t.z - s.z) * f];
        }
        if (got < 2 || Math.hypot(x1 - x0, z1 - z0) < SHORT_M) continue;
        const line = [x0, z0, x1, z1, nx / flat, nz / flat, both];
        put(cells, line);
        took?.(m, line, Math.max(ya, yb, yc));
        if (++kept % KEPT === 0) yield;
      }
    }
    this.held.set(owner, cells);
  }

  drop(owner: object): void {
    this.held.delete(owner);
  }

  /** How many lines are held (each once for every square it is filed under). */
  get size(): number {
    let n = 0;
    for (const cells of this.held.values()) for (const l of cells.values()) n += l.length / STRIDE;
    return n;
  }

  /**
   * The face somebody at (x, z) looking along (dx, dz) has his head in, or stands in himself: into `out`, its line and its way out. False with none.
   * Seen along his line of sight from WALL_REACH_M / 1.6 behind him to `ahead`; what he has come out of again on the way is not it.
   */
  facing(x: number, z: number, dx: number, dz: number, ahead: number, out: Face): boolean {
    const key = keyOf(Math.floor(x / CELL_M), Math.floor(z / CELL_M));
    let best = Infinity;
    let shell = Infinity;
    crossings.length = 0;
    for (const cells of this.held.values()) {
      const l = cells.get(key);
      if (!l) continue;
      for (let i = 0; i < l.length; i += STRIDE) {
        const [ax, az, bx, bz] = [l[i], l[i + 1], l[i + 2], l[i + 3]];
        const [sx, sz] = [bx - ax, bz - az];
        const across = dx * sz - dz * sx;
        if (Math.abs(across) < 1e-6) continue;
        const t = ((ax - x) * sz - (az - z) * sx) / across;
        if (t < -BEHIND_M || t > ahead) continue;
        const u = ((ax - x) * dz - (az - z) * dx) / across;
        if (u < -0.02 || u > 1.02) continue;
        const both = l[i + 6] === 1;
        const into = l[i + 4] * dx + l[i + 5] * dz;
        if (both) {
          // a sheet: in his way when it is in front of him, and never something to be inside of
          if (t > 0 && t < best) {
            best = t;
            set(out, ax, az, into > 0 ? -l[i + 4] : l[i + 4], into > 0 ? -l[i + 5] : l[i + 5]);
          }
          continue;
        }
        crossings.push({ t, into: into < 0, ax, az, nx: l[i + 4], nz: l[i + 5] });
      }
    }
    crossings.sort((p, q) => p.t - q.t);
    let inside: Crossing | null = null;
    for (const c of crossings) {
      if (c.into) inside ??= c;
      else if (c.t <= 0) inside = null; // out of it again, behind him
      if (c.t > 0 && inside) break;
    }
    if (inside) shell = inside.t;
    if (inside && shell < best) {
      set(out, inside.ax, inside.az, inside.nx, inside.nz);
      best = shell;
    }
    return best < Infinity;
  }
}

/** How far behind himself he may already be in a wall. */
const BEHIND_M = 0.95;

interface Crossing {
  t: number;
  into: boolean;
  ax: number;
  az: number;
  nx: number;
  nz: number;
}
const crossings: Crossing[] = [];

/** A point of a wall's face and the way out of it. */
export interface Face {
  x: number;
  z: number;
  nx: number;
  nz: number;
}
function set(out: Face, x: number, z: number, nx: number, nz: number): void {
  out.x = x;
  out.z = z;
  out.nx = nx;
  out.nz = nz;
}

function put(cells: Cells, line: number[]): void {
  const [ax, az, bx, bz] = line;
  const r = WALL_REACH_M;
  // (a long wall at a slant would fill the whole square it is the diagonal of: only the squares along it)
  const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / CELL_M));
  const done = new Set<number>();
  for (let s = 0; s < steps; s++) {
    const [px, pz] = [ax + ((bx - ax) * s) / steps, az + ((bz - az) * s) / steps];
    const [qx, qz] = [ax + ((bx - ax) * (s + 1)) / steps, az + ((bz - az) * (s + 1)) / steps];
    for (let i = Math.floor((Math.min(px, qx) - r) / CELL_M); i <= Math.floor((Math.max(px, qx) + r) / CELL_M); i++) {
      for (let j = Math.floor((Math.min(pz, qz) - r) / CELL_M); j <= Math.floor((Math.max(pz, qz) + r) / CELL_M); j++) {
        const k = keyOf(i, j);
        if (done.has(k)) continue;
        done.add(k);
        const l = cells.get(k);
        if (l) l.push(...line);
        else cells.set(k, [...line]);
      }
    }
  }
}

/** The game's own: filled by the district host, asked by Lou. */
export const drawnWalls = new DrawnWalls();
