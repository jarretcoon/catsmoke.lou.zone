// A district's floor on the real ground (terrain PR 11b): the flat quad of `WorldBuilder.floor`, but a grid whose heights are the ground function's, so
// a district on a slope or in a trench has a floor that follows it. Pure geometry from numbers (no scene, no clock, no random): the same ground and size give
// the same bytes, and a node test builds it.
//
// Two things keep it honest next to the roads, which follow the ground exactly (every vertex is ground + an authored offset, roadgen/mesh.ts):
//   - a coarse grid is a chord of the real surface, and where the ground is concave (the bottom of the Beltway's cut) a chord lies ABOVE it and would come up
//     through the road; each vertex is therefore pushed down by the largest sag any of its four edges shows against the ground at that edge's midpoint;
//   - the whole floor sits `y` below the ground (S1 and S2 use -0.04, as the flat quad does) and the material's polygon offset does the rest.
// UVs run 0..1 over the floor, like PlaneGeometry's, so a texture's `repeat` keeps its meaning. Triangles face up (+y).
import * as THREE from 'three';

/** The grid step in metres: 6 m is 150 by 144 cells over a 900 by 865 m district (the unit test measures how far it sits from the real ground on the Beltway's walls). */
export const DRAPE_STEP_M = 6;

export interface DrapedFloor {
  /** Vertex positions (x, y, z) in the floor's own frame: the centre of the floor is the origin, x east, z south. */
  positions: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
}

/**
 * `groundAt(lx, lz)` answers the ground height at a point of the floor's own frame (the caller adds its frame's offset). `w` by `d` metres, `y` below/above
 * the ground (a number added to every vertex). The grid has the fewest whole cells of at most `step` metres.
 */
export function drapedFloorData(w: number, d: number, groundAt: (lx: number, lz: number) => number, y = -0.04, step = DRAPE_STEP_M): DrapedFloor {
  if (!(w > 0 && d > 0 && step > 0)) throw new Error(`drapedFloor: a floor needs a positive size and step (${w}, ${d}, ${step})`);
  const nx = Math.max(1, Math.ceil(w / step - 1e-9));
  const nz = Math.max(1, Math.ceil(d / step - 1e-9));
  const sx = w / nx;
  const sz = d / nz;
  const X = (i: number): number => -w / 2 + i * sx;
  const Z = (j: number): number => -d / 2 + j * sz;
  const cols = nx + 1;
  const rows = nz + 1;
  const h = new Float64Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) h[j * cols + i] = groundAt(X(i), Z(j));
  // the sag of every edge: how far the chord between its two ends rises above the ground at its midpoint (0 where the chord is below it)
  const sag = new Float64Array(cols * rows);
  const bump = (a: number, b: number, mx: number, mz: number): void => {
    const s = Math.max(0, (h[a] + h[b]) / 2 - groundAt(mx, mz));
    if (s > sag[a]) sag[a] = s;
    if (s > sag[b]) sag[b] = s;
  };
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      if (i < nx) bump(k, k + 1, (X(i) + X(i + 1)) / 2, Z(j));
      if (j < nz) bump(k, k + cols, X(i), (Z(j) + Z(j + 1)) / 2);
    }
  }
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      positions[k * 3] = X(i);
      positions[k * 3 + 1] = h[k] - sag[k] + y;
      positions[k * 3 + 2] = Z(j);
      uvs[k * 2] = i / nx;
      uvs[k * 2 + 1] = 1 - j / nz;
    }
  }
  const indices = new Uint32Array(nx * nz * 6);
  let n = 0;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const e = c + 1;
      indices[n++] = a;
      indices[n++] = c;
      indices[n++] = b;
      indices[n++] = b;
      indices[n++] = c;
      indices[n++] = e;
    }
  }
  return { positions, uvs, indices };
}

/** The same as a three.js geometry with smooth normals. */
export function drapedFloorGeometry(w: number, d: number, groundAt: (lx: number, lz: number) => number, y = -0.04, step = DRAPE_STEP_M): THREE.BufferGeometry {
  const f = drapedFloorData(w, d, groundAt, y, step);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(f.positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(f.uvs, 2));
  g.setIndex(new THREE.BufferAttribute(f.indices, 1));
  g.computeVertexNormals();
  return g;
}
