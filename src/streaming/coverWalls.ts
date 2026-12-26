// The large solid walls of a district, for src/realMap/cover.ts: read once from what it draws, when its build is over and before anything is welded.
import * as THREE from 'three';
import { BLOCK, CORNERS, HEAD } from '../realMap/cover.ts';
import type { Walls } from '../realMap/cover.ts';
import { lods } from './weld.ts';

/** Smaller triangles than this (m2) hide next to nothing. */
const LEAST_M2 = 6;
/** The ground hides what reaches into it, the foot of nearly everything: but only the wide pieces of it, what is flat and lower than `GROUND_M` (m). */
const GROUND_M = 3;
const GROUND_M2 = 40;
/** Triangles read before the loader gets its turn back. */
const SLICE = 30000;

/** The walls of one mesh are kept in blocks this wide (m), so that those of a whole hotel are not all gone through. */
const BLOCK_M = 40;

/** The walls of one mesh. They count while it is drawn and stands where it stood (`stands`). */
export interface MeshWalls extends Walls {
  mesh: THREE.Mesh;
  /** What it hangs on, up to its district: the panels that close a doorway go away all at once. */
  above: THREE.Object3D[];
  /** Its shape, once the district is built (`shapeOf`): read before it was welded, it is this one's too. */
  shape: Shape | null;
  at: THREE.Matrix4;
  /** Around all of them. */
  box: THREE.Box3;
}

export function stands(w: MeshWalls): boolean {
  const { mesh, shape } = w;
  if (!mesh.visible || !shape || mesh.geometry !== shape.g || versionOf(shape.g) !== shape.version || !mesh.layers.isEnabled(0)) return false;
  for (const o of w.above) if (!o.visible) return false;
  return w.at.equals(mesh.matrixWorld);
}

/** What something was drawn as when it was measured. */
export interface Shape {
  g: THREE.BufferGeometry;
  version: number;
}
const versionOf = (g: THREE.BufferGeometry): number => {
  const p = g.attributes.position as THREE.BufferAttribute & { data?: { version: number } };
  return p.data ? p.data.version : p.version;
};
/** (Far away a mesh is drawn without its small parts, weld.ts: the whole one is its shape.) */
export function shapeOf(m: THREE.Mesh): Shape {
  const g = lods.get(m)?.full ?? m.geometry;
  return { g, version: versionOf(g) };
}
/** Whether `m` is still drawn as that, or as that without its small parts. */
export function isStill(m: THREE.Mesh, { g, version }: Shape): boolean {
  return (m.geometry === g || lods.get(m)?.far === m.geometry) && versionOf(m.geometry) === version;
}

/** Whether someone gave `m` more room by hand than its corners take: a shader throws the water of a fountain far out of them. */
export function hasOwnRoom(g: THREE.BufferGeometry): boolean {
  if (!g.boundingBox) g.computeBoundingBox();
  if (!g.boundingSphere) g.computeBoundingSphere();
  const { min, max } = g.boundingBox!;
  return g.boundingSphere!.radius > (Math.hypot(max.x - min.x, max.y - min.y, max.z - min.z) / 2) * 1.01 + 0.05;
}

/** Whether nothing can be seen through a material. One whose shader leaves out some of its pixels says so itself: `userData.holes` (checks/unit/cover.test.mjs). */
export function isSolid(m: THREE.Material): boolean {
  return !(m as THREE.ShaderMaterial).isShaderMaterial && !m.transparent && m.alphaTest === 0 && !m.alphaHash && m.depthWrite && m.depthTest && m.colorWrite && !m.userData.holes && (m as THREE.MeshBasicMaterial).wireframe !== true;
}

const readable = (o: THREE.Object3D): o is THREE.Mesh => {
  const m = o as THREE.Mesh;
  return m.isMesh && m.layers.isEnabled(0) && !(m as unknown as THREE.InstancedMesh).isInstancedMesh && !(m as unknown as THREE.SkinnedMesh).isSkinnedMesh && !m.userData.dynamic && !!m.geometry.attributes.position && !m.morphTargetInfluences?.length && [m.material].flat().every(isSolid);
};

const held = new WeakMap<THREE.Object3D, MeshWalls[]>();
/** The walls under `mount`, once they have been read. */
export const wallsOf = (mount: THREE.Object3D): readonly MeshWalls[] => held.get(mount) ?? [];

/** A thing longer than this (m) is asked about piece by piece: a road's kerbs are one mesh, and go on behind three hotels. */
const LONG_M = 24;
/** A piece is this long at least, and a thing has at most so many along its longest side. */
const PIECE_M = 8;
const PIECES = 12;

/** The boxes round the pieces of a long thing: six numbers each, in the world. They count while it stands where it stood, with the same copies. */
export interface Pieces {
  boxes: Float32Array;
  at: THREE.Matrix4;
  copies: number;
  /** The piece that was seen last: it is asked about first. */
  seen: number;
}
const cut = new WeakMap<THREE.Object3D, Pieces>();
/** The pieces of `m`, if it is long and they still are where they were. */
export function piecesOf(m: THREE.Mesh): Pieces | null {
  const p = cut.get(m);
  if (!p || !p.at.equals(m.matrixWorld)) return null;
  return p.copies === copiesOf(m) ? p : null;
}
const copiesOf = (m: THREE.Mesh): number => {
  const i = m as unknown as THREE.InstancedMesh;
  return i.isInstancedMesh ? i.instanceMatrix.version * 100000 + i.count : -1;
};

/** Sorts boxes into the pieces of the box round all of them. */
class Cutter {
  private readonly of = new Map<number, number[]>();
  private readonly whole: THREE.Box3;
  private readonly size: number;
  constructor(whole: THREE.Box3) {
    this.whole = whole;
    const { min, max } = whole;
    this.size = Math.max(PIECE_M, Math.max(max.x - min.x, max.y - min.y, max.z - min.z) / PIECES);
  }

  add(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    const { min } = this.whole;
    const at = (a: number, b: number, from: number): number => Math.floor(((a + b) / 2 - from) / this.size);
    const key = (at(x0, x1, min.x) * 64 + at(y0, y1, min.y)) * 64 + at(z0, z1, min.z);
    const b = this.of.get(key);
    if (!b) this.of.set(key, [x0, y0, z0, x1, y1, z1]);
    else {
      if (x0 < b[0]) b[0] = x0;
      if (y0 < b[1]) b[1] = y0;
      if (z0 < b[2]) b[2] = z0;
      if (x1 > b[3]) b[3] = x1;
      if (y1 > b[4]) b[4] = y1;
      if (z1 > b[5]) b[5] = z1;
    }
  }

  boxes(): Float32Array {
    return new Float32Array([...this.of.values()].flat());
  }
}

function* cutUp(m: THREE.Mesh): Generator<void, void, void> {
  const i = m as unknown as THREE.InstancedMesh;
  const g = m.geometry;
  if (hasOwnRoom(g)) return;
  const whole = new THREE.Box3();
  const one = new THREE.Box3();
  const place = new THREE.Matrix4();
  if (i.isInstancedMesh) {
    for (let k = 0; k < i.count; k++) {
      i.getMatrixAt(k, place);
      whole.union(one.copy(g.boundingBox!).applyMatrix4(place.premultiply(m.matrixWorld)));
    }
  } else whole.copy(g.boundingBox!).applyMatrix4(m.matrixWorld);
  if (whole.isEmpty() || Math.max(whole.max.x - whole.min.x, whole.max.y - whole.min.y, whole.max.z - whole.min.z) < LONG_M) return;
  const cutter = new Cutter(whole);
  if (i.isInstancedMesh) {
    for (let k = 0; k < i.count; k++) {
      i.getMatrixAt(k, place);
      const { min, max } = one.copy(g.boundingBox!).applyMatrix4(place.premultiply(m.matrixWorld));
      cutter.add(min.x, min.y, min.z, max.x, max.y, max.z);
    }
  } else {
    const p = g.attributes.position;
    const ix = g.index;
    const n = ix ? ix.count : p.count;
    const v = new THREE.Vector3();
    const stays = place.identity().equals(m.matrixWorld);
    for (let t = 0; t + 2 < n; t += 3) {
      if (t % (3 * SLICE) === 0 && t) yield;
      let [x0, y0, z0, x1, y1, z1] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (let k = t; k < t + 3; k++) {
        v.fromBufferAttribute(p, ix ? ix.getX(k) : k);
        if (!stays) v.applyMatrix4(m.matrixWorld);
        if (v.x < x0) x0 = v.x;
        if (v.x > x1) x1 = v.x;
        if (v.y < y0) y0 = v.y;
        if (v.y > y1) y1 = v.y;
        if (v.z < z0) z0 = v.z;
        if (v.z > z1) z1 = v.z;
      }
      cutter.add(x0, y0, z0, x1, y1, z1);
    }
  }
  const boxes = cutter.boxes();
  if (boxes.length > 6) cut.set(m, { boxes, at: m.matrixWorld.clone(), copies: copiesOf(m), seen: 0 });
}

export function* readWalls(mount: THREE.Object3D): Generator<void, void, void> {
  mount.updateMatrixWorld(true);
  const drawn: THREE.Mesh[] = [];
  mount.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !(m as unknown as THREE.SkinnedMesh).isSkinnedMesh && !m.userData.dynamic && m.geometry.attributes.position && !m.morphTargetInfluences?.length) drawn.push(m);
  });
  for (const m of drawn) {
    yield* cutUp(m);
    yield;
  }
  const meshes: THREE.Mesh[] = [];
  mount.traverse((o) => {
    if (readable(o)) meshes.push(o);
  });
  const all: MeshWalls[] = [];
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const size = new THREE.Vector3();
  let read = 0;
  for (const mesh of meshes) {
    const g = mesh.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    g.boundingBox!.getSize(size);
    const scale = mesh.matrixWorld.getMaxScaleOnAxis();
    // (the most a triangle in that box can measure)
    if (size.lengthSq() * scale * scale < 4 * LEAST_M2) continue;
    const p = g.attributes.position;
    const ix = g.index;
    const n = ix ? ix.count : p.count;
    const { side } = [mesh.material].flat()[0];
    const flip = (side === THREE.BackSide ? -1 : 1) * (mesh.matrixWorld.determinant() < 0 ? -1 : 1);
    const least = (2 * LEAST_M2) / (scale * scale);
    const blocks = new Map<number, { heads: number[]; corners: number[]; box: THREE.Box3 }>();
    const at = mesh.matrixWorld.clone();
    for (let i = 0; i + 2 < n; i += 3) {
      if (++read % SLICE === 0) yield;
      const [a, b, c] = ix ? [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)] : [i, i + 1, i + 2];
      const ax = p.getX(a);
      const ay = p.getY(a);
      const az = p.getZ(a);
      const ux = p.getX(b) - ax;
      const uy = p.getY(b) - ay;
      const uz = p.getZ(b) - az;
      const wx = p.getX(c) - ax;
      const wy = p.getY(c) - ay;
      const wz = p.getZ(c) - az;
      if (Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) < least) continue;
      v[0].fromBufferAttribute(p, a).applyMatrix4(mesh.matrixWorld);
      v[1].fromBufferAttribute(p, b).applyMatrix4(mesh.matrixWorld);
      v[2].fromBufferAttribute(p, c).applyMatrix4(mesh.matrixWorld);
      const [q, r, s] = v;
      const nx = (r.y - q.y) * (s.z - q.z) - (r.z - q.z) * (s.y - q.y);
      const ny = (r.z - q.z) * (s.x - q.x) - (r.x - q.x) * (s.z - q.z);
      const nz = (r.x - q.x) * (s.y - q.y) - (r.y - q.y) * (s.x - q.x);
      const len = Math.hypot(nx, ny, nz);
      if (len < 2 * LEAST_M2) continue;
      if (Math.abs(ny) > 0.9 * len && Math.max(q.y, r.y, s.y) < GROUND_M && len < 2 * GROUND_M2) continue;
      const key = Math.floor((q.x + r.x + s.x) / 3 / BLOCK_M) * 4096 + Math.floor((q.z + r.z + s.z) / 3 / BLOCK_M);
      let block = blocks.get(key);
      if (!block) blocks.set(key, (block = { heads: [], corners: [], box: new THREE.Box3() }));
      const { heads, corners, box } = block;
      heads.push((q.x + r.x + s.x) / 3, (q.y + r.y + s.y) / 3, (q.z + r.z + s.z) / 3, (nx / len) * flip, (ny / len) * flip, (nz / len) * flip, len / 2, side === THREE.DoubleSide ? 1 : 0);
      corners.push(q.x, q.y, q.z, r.x, r.y, r.z, s.x, s.y, s.z);
      box.expandByPoint(q).expandByPoint(r).expandByPoint(s);
    }
    if (!blocks.size) continue;
    let count = 0;
    for (const b of blocks.values()) count += b.heads.length / HEAD;
    const above: THREE.Object3D[] = [];
    for (let o = mesh.parent; o && o !== mount; o = o.parent) above.push(o);
    const w: MeshWalls = { mesh, above, at, shape: null, box: new THREE.Box3(), blocks: new Float32Array(blocks.size * BLOCK), heads: new Float32Array(count * HEAD), corners: new Float32Array(count * CORNERS) };
    let to = 0;
    let block = 0;
    for (const { heads, corners, box } of blocks.values()) {
      const order = Array.from({ length: heads.length / HEAD }, (_, k) => k).sort((k, l) => heads[l * HEAD + 6] - heads[k * HEAD + 6]);
      w.blocks.set([box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z, to, to + order.length], BLOCK * block++);
      w.box.union(box);
      for (const from of order) {
        for (let k = 0; k < HEAD; k++) w.heads[to * HEAD + k] = heads[from * HEAD + k];
        for (let k = 0; k < CORNERS; k++) w.corners[to * CORNERS + k] = corners[from * CORNERS + k];
        to++;
      }
    }
    all.push(w);
  }
  if (all.length) held.set(mount, all);
}
