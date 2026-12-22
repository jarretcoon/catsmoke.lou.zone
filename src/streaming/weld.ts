// A district's finished geometry, with vertices that are the same in every attribute made one (merged boxes and ribbons repeat many). Lossless:
// every corner of every triangle still reads the same numbers, in the same order, so it draws the same picture from fewer vertices. The host
// does it between a district's build and its upload (districtHost.ts), so a district needs to do nothing for it.

import * as THREE from 'three';

/** Where the welding asks whether a geometry is somebody else's too. */
export interface WeldResources {
  isShared(g: THREE.BufferGeometry): boolean;
}

/** Which vertices a trim keeps far away: a triangle goes with its first one. */
export type Keep = (vertex: number) => boolean;

/** What one geometry does without far away: the triangles `Keep` says no to, `false` for the whole of it, null for nothing. */
export type Trim = (geometry: THREE.BufferGeometry, meshes: THREE.Mesh[]) => Generator<void, Keep | null | false, void>;

/** A mesh with two sizes: `far` is `full` without its small parts, and reads the front of `full`'s own arrays. */
export const lods = new WeakMap<THREE.Object3D, { full: THREE.BufferGeometry; far: THREE.BufferGeometry }>();

export interface Welded {
  full: THREE.BufferGeometry;
  far: THREE.BufferGeometry | null;
}

/** Vertices looked at between two `yield`s: a few milliseconds. */
const SLICE = 8192;

/** Attributes this can copy: plain, one entry per vertex, never written again. */
function plain(src: THREE.BufferGeometry): boolean {
  const n = src.attributes.position?.count;
  if (!n || Object.keys(src.morphAttributes).length) return false;
  return Object.values(src.attributes).every((x) => {
    const a = x as THREE.BufferAttribute & { isInterleavedBufferAttribute?: boolean; isInstancedBufferAttribute?: boolean };
    return !a.isInterleavedBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage && a.count === n;
  });
}

/**
 * `full` is `src` with its equal vertices made one, or `src` itself when that changes nothing (or it is not a kind to touch). Given `keep`, the
 * triangles it says yes to come first, and `far` is just those; it is null when there is nothing to leave out.
 */
export function* weld(src: THREE.BufferGeometry, keep: Keep | null = null): Generator<void, Welded, void> {
  if (!plain(src)) return { full: src, far: null };
  const n = src.attributes.position.count;
  const index = src.index;
  const corners = index ? index.count : n;
  const names = Object.keys(src.attributes);
  const attrs = names.map((k) => src.attributes[k] as THREE.BufferAttribute);
  const data = attrs.map((a) => ({ array: a.array as unknown as ArrayLike<number>, size: a.itemSize }));

  const bits = new Float32Array(1);
  const word = new Int32Array(bits.buffer);
  const hash = (i: number): number => {
    let h = 2166136261;
    for (const { array, size } of data) {
      for (let c = 0; c < size; c++) {
        bits[0] = array[i * size + c];
        h = Math.imul(h ^ word[0], 16777619);
      }
    }
    return (h ^ (h >>> 15)) >>> 0;
  };
  const same = (a: number, b: number): boolean => {
    for (const { array, size } of data) for (let c = 0; c < size; c++) if (array[a * size + c] !== array[b * size + c]) return false;
    return true;
  };

  // `to[i]`: the new number of old vertex i (-1: not met yet); `from[v]`: the old vertex new vertex v is a copy of
  let slots = 16;
  while (slots < n * 2) slots *= 2;
  const table = new Int32Array(slots).fill(-1);
  // the order the corners are taken in: the triangles that stay far away, then the rest
  let order: Uint32Array | null = null;
  let stay = corners;
  if (keep && corners % 3 === 0) {
    const big = new Uint8Array(corners / 3);
    let count = 0;
    for (let t = 0; t < corners / 3; t++) count += big[t] = keep(index ? index.getX(t * 3) : t * 3) ? 1 : 0;
    if (count < corners / 3) {
      order = new Uint32Array(corners);
      stay = count * 3;
      let a = 0;
      let b = stay;
      for (let t = 0; t < corners / 3; t++) {
        let at = big[t] ? a : b;
        for (let k = 0; k < 3; k++) order[at++] = t * 3 + k;
        if (big[t]) a = at;
        else b = at;
      }
    }
  }
  let stayMade = 0;
  const to = new Int32Array(n).fill(-1);
  const from = new Int32Array(n);
  const out = new Uint32Array(corners);
  let made = 0;
  for (let c = 0; c < corners; c++) {
    if (c % SLICE === SLICE - 1) yield;
    if (c === stay) stayMade = made;
    const at0 = order ? order[c] : c;
    const i = index ? index.getX(at0) : at0;
    if (to[i] < 0) {
      let at = hash(i) & (slots - 1);
      for (;;) {
        const v = table[at];
        if (v < 0) {
          table[at] = made;
          from[made] = i;
          to[i] = made++;
          break;
        }
        if (same(i, from[v])) {
          to[i] = v;
          break;
        }
        at = (at + 1) & (slots - 1);
      }
    }
    out[c] = to[i];
  }
  if (made === n && !order) return { full: src, far: null };
  if (stay === corners) stayMade = made;

  const result = new THREE.BufferGeometry();
  for (let k = 0; k < names.length; k++) {
    const attr = attrs[k];
    const size = attr.itemSize;
    const source = attr.array;
    const array = new (source.constructor as new (length: number) => THREE.TypedArray)(made * size);
    for (let v = 0; v < made; v++) {
      for (let c = 0; c < size; c++) array[v * size + c] = source[from[v] * size + c];
      if (v % SLICE === SLICE - 1) yield;
    }
    const copy = new THREE.BufferAttribute(array, size, attr.normalized);
    copy.gpuType = attr.gpuType;
    result.setAttribute(names[k], copy);
  }
  result.setIndex(new THREE.BufferAttribute(made > 65535 ? out : new Uint16Array(out), 1));
  // with the corners in their old order, ranges counted in them still mean the same triangles (only a single-material mesh is ever reordered)
  if (!order) {
    for (const g of src.groups) result.addGroup(g.start, g.count, g.materialIndex);
    result.setDrawRange(src.drawRange.start, src.drawRange.count);
  }
  result.name = src.name;
  result.userData = src.userData;
  result.computeBoundingBox();
  result.computeBoundingSphere();
  if (!order) return { full: result, far: null };

  const far = new THREE.BufferGeometry();
  for (const name of names) {
    const a = result.attributes[name] as THREE.BufferAttribute;
    const front = new THREE.BufferAttribute((a.array as THREE.TypedArray).subarray(0, stayMade * a.itemSize), a.itemSize, a.normalized);
    front.gpuType = a.gpuType;
    far.setAttribute(name, front);
  }
  far.setIndex(new THREE.BufferAttribute((result.index!.array as Uint16Array | Uint32Array).subarray(0, stay), 1));
  far.name = src.name;
  far.userData = src.userData;
  far.computeBoundingBox();
  far.computeBoundingSphere();
  return { full: result, far };
}

/**
 * Welds every geometry under `mount` that is the district's own; `trim` says what each does without far away (`lods`, and `userData.small` for a
 * whole mesh). The old ones are left to the collector: they were never sent to the GPU.
 */
export function* weldSteps(mount: THREE.Object3D, res: WeldResources, trim?: Trim): Generator<void, void, void> {
  if (trim) mount.updateMatrixWorld(true);
  const users = new Map<THREE.BufferGeometry, THREE.Mesh[]>();
  mount.traverse((o) => {
    const mesh = o as THREE.Mesh & { isSkinnedMesh?: boolean };
    if (!mesh.isMesh || mesh.isSkinnedMesh) return;
    const list = users.get(mesh.geometry);
    if (list) list.push(mesh);
    else users.set(mesh.geometry, [mesh]);
  });
  for (const [geometry, meshes] of users) {
    if (res.isShared(geometry)) continue;
    const keep = trim ? yield* trim(geometry, meshes) : null;
    if (keep === false) {
      for (const m of meshes) m.userData.small = true;
      yield;
      continue;
    }
    const { full, far } = yield* weld(geometry, keep);
    if (full !== geometry) {
      for (const m of meshes) {
        m.geometry = full;
        if (far) lods.set(m, { full, far });
      }
    }
    yield; // looking at one that stays as it is takes time too
  }
}
