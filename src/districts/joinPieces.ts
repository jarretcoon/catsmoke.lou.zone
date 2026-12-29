// A landmark is built and baked piece by piece, so that no step is long, and each piece leaves a mesh of its own for the same material. This puts them
// together again: one draw instead of one for each piece, in the picture and in the shadows.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Meshes are joined while what they make is no longer than this (metres) on its longest side, so half a resort can still be left out of a picture. */
const REACH = 300;

const attributes = (g: THREE.BufferGeometry): string => `${g.index ? 'i' : ''}${Object.keys(g.attributes).sort().join()}`;

/** Joins the baked meshes under `root` (all at rest in root's own numbers), a step for each mesh made. */
export function* joinPieces(root: THREE.Object3D): Generator<string> {
  const groups = new Map<string, { box: THREE.Box3; meshes: THREE.Mesh[] }[]>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    // only what bakeStatic made: everything in it is baked in place. What is seen through keeps its own place in the drawing order.
    if (!m.isMesh || !m.userData.lod || Array.isArray(m.material) || m.material.transparent) return;
    const key = [m.material.uuid, m.castShadow, m.receiveShadow, m.renderOrder, attributes(m.geometry)].join('|');
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const box = m.geometry.boundingBox as THREE.Box3;
    let list = groups.get(key);
    if (!list) groups.set(key, (list = []));
    for (const g of list) {
      const all = g.box.clone().union(box);
      if (Math.max(all.max.x - all.min.x, all.max.z - all.min.z) > REACH) continue;
      g.box.copy(all);
      g.meshes.push(m);
      return;
    }
    list.push({ box: box.clone(), meshes: [m] });
  });
  for (const list of groups.values()) {
    for (const { meshes } of list) {
      if (meshes.length < 2) continue;
      const g = mergeGeometries(meshes.map((m) => m.geometry), false);
      if (!g) continue;
      g.computeBoundingSphere();
      const [first, ...rest] = meshes;
      for (const m of meshes) m.geometry.dispose();
      first.geometry = g;
      for (const m of rest) m.removeFromParent();
      yield 'pieces joined';
    }
  }
}
