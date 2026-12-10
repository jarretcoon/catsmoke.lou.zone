/**
 * Cutting a parked car out of the baked street (carPool.ts `carveBox`): every triangle of every baked static mesh whose centre lies inside the car's
 * box is collapsed. The first version looked at every triangle of every mesh the box touched, and a lot's mesh holds hundreds of thousands: 60 to 130 ms
 * on the press of [G]. A big static mesh now gets a coarse grid of its triangles (by the cell their centre is in), built once, a slice at a time while
 * the title screen is up (src/carEnterWarm.ts), and a carve reads only the cells under the car. Same triangles cut either way (checks/unit tests it).
 */
import * as THREE from 'three';

/** A mesh with fewer triangles than this is just scanned: a grid would cost more than it saves. */
export const GRID_MIN_TRIS = 3000;

export interface TriGrid {
  /** The index (or vertex) count the grid was built for: a geometry whose size changed gets no grid. */
  n: number;
  x0: number;
  z0: number;
  cell: number;
  cols: number;
  rows: number;
  /** `start[id]` .. `start[id + 1]`: where cell `id`'s triangles are in `tris`. */
  start: Int32Array;
  /** Triangle numbers (index offset / 3), grouped by cell. */
  tris: Uint32Array;
}

export interface CarveBox {
  /** Centre on the ground and the yaw of the nose (the car's own frame: along = z, across = x). */
  x: number;
  y: number;
  z: number;
  yaw: number;
  halfL: number;
  halfW: number;
  h: number;
}

const grids = new WeakMap<THREE.BufferGeometry, TriGrid>();
const tri = new THREE.Vector3();

export function hasGrid(geo: THREE.BufferGeometry): boolean {
  return grids.has(geo);
}

const triCount = (geo: THREE.BufferGeometry): number => {
  const pos = geo.attributes.position;
  return Math.floor((geo.index ? geo.index.count : pos ? pos.count : 0) / 3);
};

/** Is this mesh one a grid is for: a big static one (the baked street), never a moving or skinned one. */
export function wantsGrid(m: THREE.Mesh): boolean {
  if ((m as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || !m.geometry) return false;
  return triCount(m.geometry) >= GRID_MIN_TRIS && !grids.has(m.geometry);
}

/** Build the grid of a geometry, handing control back every `chunk` triangles (the caller decides whether that is a frame's end); returns it when done. */
export function* gridSteps(geo: THREE.BufferGeometry, chunk = 40000): Generator<void, TriGrid | null> {
  const pos = geo.attributes.position;
  const tcount = triCount(geo);
  if (!pos || tcount < GRID_MIN_TRIS) return null;
  const index = geo.index;
  const n = index ? index.count : pos.count;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const ex = bb.max.x - bb.min.x;
  const ez = bb.max.z - bb.min.z;
  const cell = Math.max(8, Math.max(ex, ez) / 64);
  const cols = Math.floor(ex / cell) + 1;
  const rows = Math.floor(ez / cell) + 1;
  const cellOf = new Int32Array(tcount);
  const start = new Int32Array(cols * rows + 1);
  for (let k = 0; k < tcount; k++) {
    const t = k * 3;
    const a = index ? index.getX(t) : t;
    const b = index ? index.getX(t + 1) : t + 1;
    const c = index ? index.getX(t + 2) : t + 2;
    const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3;
    const cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
    const ci = Math.min(cols - 1, Math.max(0, Math.floor((cx - bb.min.x) / cell)));
    const ri = Math.min(rows - 1, Math.max(0, Math.floor((cz - bb.min.z) / cell)));
    const id = ri * cols + ci;
    cellOf[k] = id;
    start[id + 1]++;
    if (k % chunk === chunk - 1) yield;
  }
  for (let i = 0; i < cols * rows; i++) start[i + 1] += start[i];
  const fill = start.slice(0, cols * rows);
  const tris = new Uint32Array(tcount);
  for (let k = 0; k < tcount; k++) {
    tris[fill[cellOf[k]]++] = k;
    if (k % (chunk * 4) === chunk * 4 - 1) yield;
  }
  const g: TriGrid = { n, x0: bb.min.x, z0: bb.min.z, cell, cols, rows, start, tris };
  grids.set(geo, g);
  return g;
}

/** Collapse the triangles of `geo` whose centre is inside `box` (`matrixWorld` is the mesh's); returns how many. `useGrid` false scans every triangle (what the tests compare against). */
export function carveGeometry(geo: THREE.BufferGeometry, matrixWorld: THREE.Matrix4, box: CarveBox, useGrid = true): number {
  const pos = geo.attributes.position;
  if (!pos) return 0;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const reach = Math.hypot(box.halfL, box.halfW) + 0.2;
  const y0 = box.y + 0.04;
  const y1 = box.y + box.h;
  const e = matrixWorld.elements;
  const identity = e[0] === 1 && e[5] === 1 && e[10] === 1 && e[12] === 0 && e[13] === 0 && e[14] === 0;
  if (identity) {
    if (box.x + reach < bb.min.x || box.x - reach > bb.max.x || box.z + reach < bb.min.z || box.z - reach > bb.max.z || y1 < bb.min.y || y0 > bb.max.y) return 0;
  }
  const sy = Math.sin(box.yaw);
  const cy = Math.cos(box.yaw);
  const index = geo.index;
  const n = index ? index.count : pos.count;
  let cut = 0;
  const visit = (t: number): void => {
    const a = index ? index.getX(t) : t;
    const b = index ? index.getX(t + 1) : t + 1;
    const c = index ? index.getX(t + 2) : t + 2;
    tri.set((pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3, (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3);
    if (!identity) tri.applyMatrix4(matrixWorld);
    if (tri.y < y0 || tri.y > y1) return;
    const dx = tri.x - box.x;
    const dz = tri.z - box.z;
    const along = dx * sy + dz * cy;
    const across = dx * cy - dz * sy;
    if (Math.abs(along) > box.halfL || Math.abs(across) > box.halfW) return;
    if (index) {
      index.setX(t + 1, a);
      index.setX(t + 2, a);
    } else {
      for (const v of [b, c]) pos.setXYZ(v, pos.getX(a), pos.getY(a), pos.getZ(a));
    }
    cut++;
  };
  const g = identity && useGrid ? grids.get(geo) : undefined;
  if (g && g.n === n) {
    const c0 = Math.min(g.cols - 1, Math.max(0, Math.floor((box.x - reach - g.x0) / g.cell)));
    const c1 = Math.min(g.cols - 1, Math.max(0, Math.floor((box.x + reach - g.x0) / g.cell)));
    const r0 = Math.min(g.rows - 1, Math.max(0, Math.floor((box.z - reach - g.z0) / g.cell)));
    const r1 = Math.min(g.rows - 1, Math.max(0, Math.floor((box.z + reach - g.z0) / g.cell)));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const id = r * g.cols + c;
        for (let q = g.start[id]; q < g.start[id + 1]; q++) visit(g.tris[q] * 3);
      }
    }
  } else {
    for (let t = 0; t + 2 < n; t += 3) visit(t);
  }
  if (cut) {
    if (index) index.needsUpdate = true;
    else pos.needsUpdate = true;
  }
  return cut;
}
