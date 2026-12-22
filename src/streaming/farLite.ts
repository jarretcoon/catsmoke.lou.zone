// `?map=real`: a district that is built far from everybody is made lighter before it is shown. Parts too small to see from there (dashes, posts,
// trim, leaves) are left out of the welding (weld.ts). A district that comes near is built again in full (detail.ts).

import * as THREE from 'three';
import type { Keep, Trim } from './weld.ts';

/** A district nearer than this (m) to somebody is built in full. */
export const FULL_DETAIL_M = 700;
/** A lighter district goes without the parts whose two largest sides make less than this (m2): under 2 by 2 pixels on a 1080p screen at FULL_DETAIL_M. */
export const MIN_PART_M2 = 1.5;

/** What a lighter district left out. */
export interface Tally {
  /** Vertices it has fewer, duplicates and small parts together. */
  saved: number;
  /** Vertices of the small parts alone: with none, it looks the same as the full one. */
  dropped: number;
}

/** Vertices looked at between two `yield`s: a few milliseconds. */
const SLICE = 32768;

/**
 * Which vertices of `src`, drawn at `scale`, belong to a part worth keeping: parts are triangles that share a place, and one is measured by the
 * two largest sides of its box. null when every part is.
 */
export function* bigParts(src: THREE.BufferGeometry, scale: number, minArea: number, tally?: Tally): Generator<void, Keep | null, void> {
  const position = src.attributes.position;
  const index = src.index;
  const n = position?.count ?? 0;
  const corners = index ? index.count : n;
  if (!n || corners % 3 || src.drawRange.start !== 0 || src.drawRange.count !== Infinity) return null;
  const corner = (c: number): number => (index ? index.getX(c) : c);

  const px = new Int32Array(n);
  const py = new Int32Array(n);
  const pz = new Int32Array(n);
  let slots = 16;
  while (slots < n * 2) slots *= 2;
  const table = new Int32Array(slots).fill(-1);
  const where = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    px[i] = Math.round(position.getX(i) * 100);
    py[i] = Math.round(position.getY(i) * 100);
    pz[i] = Math.round(position.getZ(i) * 100);
    let at = ((Math.imul(px[i], 73856093) ^ Math.imul(py[i], 19349663) ^ Math.imul(pz[i], 83492791)) >>> 0) & (slots - 1);
    for (;;) {
      const j = table[at];
      if (j < 0) {
        table[at] = i;
        where[i] = i;
        break;
      }
      if (px[i] === px[j] && py[i] === py[j] && pz[i] === pz[j]) {
        where[i] = j;
        break;
      }
      at = (at + 1) & (slots - 1);
    }
    if (i % SLICE === SLICE - 1) yield;
  }
  const up = new Int32Array(n);
  for (let i = 0; i < n; i++) up[i] = i;
  const find = (i: number): number => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  for (let c = 0; c < corners; c += 3) {
    const a = find(where[corner(c)]);
    up[find(where[corner(c + 1)])] = a;
    up[find(where[corner(c + 2)])] = a;
    if (c % SLICE === 0 && c) yield;
  }
  const min = new Float64Array(n * 3).fill(Infinity);
  const max = new Float64Array(n * 3).fill(-Infinity);
  for (let i = 0; i < n; i++) {
    const r = find(where[i]) * 3;
    const x = px[i];
    const y = py[i];
    const z = pz[i];
    if (x < min[r]) min[r] = x;
    if (y < min[r + 1]) min[r + 1] = y;
    if (z < min[r + 2]) min[r + 2] = z;
    if (x > max[r]) max[r] = x;
    if (y > max[r + 1]) max[r + 1] = y;
    if (z > max[r + 2]) max[r + 2] = z;
    if (i % SLICE === SLICE - 1) yield;
  }
  const unit = (scale / 100) * (scale / 100);
  const big = new Uint8Array(n);
  let small = 0;
  for (let i = 0; i < n; i++) {
    const r = find(where[i]) * 3;
    const dx = max[r] - min[r];
    const dy = max[r + 1] - min[r + 1];
    const dz = max[r + 2] - min[r + 2];
    if (Math.max(dx * dy, dx * dz, dy * dz) * unit >= minArea) big[i] = 1;
    else small++;
  }
  if (!small) return null;
  if (tally) tally.dropped += small;
  return (i) => big[i] === 1;
}

/** A lamp, a sign, a lit strip: seen from far off at night however small, so it keeps every part. */
function glows(m: THREE.Material): boolean {
  const s = m as THREE.MeshStandardMaterial;
  return (m as THREE.MeshBasicMaterial).isMeshBasicMaterial === true || !!s.emissiveMap || (!!s.emissive && s.emissive.getHex() !== 0);
}

/** What the welding leaves out of a lighter district: the parts under `minArea` m2. */
export function trimSmall(minArea: number, tally: Tally): Trim {
  return function* (geometry, meshes) {
    if (meshes.some((m) => Array.isArray(m.material) || glows(m.material))) return null;
    // the largest scale any user gives it: a part is left out only if it is small for all of them
    let scale = 0;
    let instanced = false;
    for (const m of meshes) {
      scale = Math.max(scale, m.matrixWorld.getMaxScaleOnAxis());
      if ((m as THREE.InstancedMesh).isInstancedMesh) instanced = true;
    }
    if (instanced) {
      // many copies of one small thing (a bush, a chair): out of sight altogether
      geometry.computeBoundingBox();
      const s = geometry.boundingBox!.getSize(new THREE.Vector3()).multiplyScalar(scale);
      if (Math.max(s.x * s.y, s.x * s.z, s.y * s.z) >= minArea) return null;
      tally.dropped += geometry.attributes.position.count;
      return false;
    }
    return yield* bigParts(geometry, scale, minArea, tally);
  };
}
