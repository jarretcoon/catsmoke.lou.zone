// A district's finished geometry, with vertices that are the same in every attribute made one (merged boxes and ribbons repeat many). Lossless:
// every corner of every triangle still reads the same numbers, in the same order, so it draws the same picture from fewer vertices. The host
// does it between a district's build and its upload (districtHost.ts), so a district needs to do nothing for it.

import * as THREE from 'three';

/** Where the welding asks whether a geometry is somebody else's too. */
export interface WeldResources {
  isShared(g: THREE.BufferGeometry): boolean;
}

/** Which vertices a trim keeps: a triangle goes with its first one. */
export type Keep = (vertex: number) => boolean;

/** What to leave out of one geometry: the triangles `Keep` says no to, `false` for the whole of it, null for nothing. */
export type Trim = (geometry: THREE.BufferGeometry, meshes: THREE.Mesh[]) => Generator<void, Keep | null | false, void>;

/** Vertices looked at between two `yield`s: a few milliseconds. */
const SLICE = 32768;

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
 * `src` with its equal vertices made one and, given `keep`, without the triangles it says no to. `src` itself when that saves nothing (or it is not
 * a kind to touch); null when no triangle is left.
 */
export function* weld(src: THREE.BufferGeometry, keep: Keep | null = null): Generator<void, THREE.BufferGeometry | null, void> {
  if (!plain(src)) return src;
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
  const to = new Int32Array(n).fill(-1);
  const from = new Int32Array(n);
  const out = new Uint32Array(corners);
  let made = 0;
  let written = 0;
  let wanted = true;
  for (let c = 0; c < corners; c++) {
    if (c % SLICE === SLICE - 1) yield;
    const i = index ? index.getX(c) : c;
    if (keep && c % 3 === 0) wanted = keep(i);
    if (!wanted) continue;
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
    out[written++] = to[i];
  }
  if (!written) return null;
  if (made === n && written === corners) return src;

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
  const used = out.subarray(0, written);
  result.setIndex(new THREE.BufferAttribute(made > 65535 ? used.slice() : new Uint16Array(used), 1));
  // with every corner there and in order, ranges counted in them still mean the same triangles (a trim is only of single-material meshes)
  if (written === corners) {
    for (const g of src.groups) result.addGroup(g.start, g.count, g.materialIndex);
    result.setDrawRange(src.drawRange.start, src.drawRange.count);
  }
  result.name = src.name;
  result.userData = src.userData;
  result.computeBoundingBox();
  result.computeBoundingSphere();
  return result;
}

/**
 * Welds every geometry under `mount` that is the district's own, leaving out what `trim` says (`saved` counts the vertices that go). The old ones
 * are left to the collector: they were never sent to the GPU.
 */
export function* weldSteps(mount: THREE.Object3D, res: WeldResources, trim?: Trim, tally?: { saved: number }): Generator<void, void, void> {
  if (trim) mount.updateMatrixWorld(true);
  const users = new Map<THREE.BufferGeometry, THREE.Mesh[]>();
  mount.traverse((o) => {
    const mesh = o as THREE.Mesh & { isSkinnedMesh?: boolean };
    if (!mesh.isMesh || mesh.isSkinnedMesh) return;
    const list = users.get(mesh.geometry);
    if (list) list.push(mesh);
    else users.set(mesh.geometry, [mesh]);
  });
  // what a mesh with nothing left draws
  const nothing = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
  for (const [geometry, meshes] of users) {
    if (res.isShared(geometry)) continue;
    const keep = trim ? yield* trim(geometry, meshes) : null;
    if (keep === false) {
      for (const m of meshes) m.userData.small = true;
      continue;
    }
    if (keep) {
      // the parts it says no to are kept beside it, as a child of the same look, shown only near (streaming.ts)
      const rest = yield* weld(geometry, (v) => !keep(v));
      if (rest) {
        for (const m of meshes) {
          const child = new THREE.Mesh(rest, m.material);
          child.userData.small = true;
          child.matrixAutoUpdate = false;
          child.receiveShadow = m.receiveShadow;
          child.castShadow = m.castShadow;
          child.renderOrder = m.renderOrder;
          m.add(child);
        }
      }
    }
    const made = yield* weld(geometry, keep);
    if (made === geometry) continue;
    for (const m of meshes) m.geometry = made ?? nothing;
    if (tally) tally.saved += geometry.attributes.position.count - (made?.attributes.position.count ?? 0);
    yield;
  }
}
