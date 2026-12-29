// Two things the renderer does over and over that a finished district can spare it (districtHost.ts, before its shaders are compiled). The picture is the same.
//
// - Something see-through that has two sides is drawn twice, its back and then its front, and each time three looks up its shader anew. That matters where a
//   back shows through a front. A flat thing has only one of them in view, and light that is only added comes to the same in any order: once will do.
// - A material worn by copies (an InstancedMesh) and by single things has two shaders, and three looks the other one up each time they follow each other. The
//   palms are both all over the map: their copies get a material of their own, made from the same pictures.

import * as THREE from 'three';

/** Farther (m) than this from one plane is not flat (at the end of the Strip two neighbouring numbers are half a millimetre apart). */
const FLAT_M = 2e-3;

const a = new THREE.Vector3();
const b = new THREE.Vector3();
const p = new THREE.Vector3();
const n = new THREE.Vector3();

/** Whether every corner of `g` is in one plane. */
export function isFlat(g: THREE.BufferGeometry): boolean {
  const { position } = g.attributes;
  if (!position || position.count < 3 || Object.keys(g.morphAttributes).length) return false;
  const first = new THREE.Vector3().fromBufferAttribute(position, 0);
  a.set(0, 0, 0);
  n.set(0, 0, 0);
  // the plane: through the first corner, one well away from it, and the one farthest from the line of those two
  for (let i = 1; i < position.count; i++) if (p.fromBufferAttribute(position, i).sub(first).lengthSq() > a.lengthSq()) a.copy(p);
  for (let i = 1; i < position.count; i++) if (b.crossVectors(a, p.fromBufferAttribute(position, i).sub(first)).lengthSq() > n.lengthSq()) n.copy(b);
  if (n.lengthSq() < 1e-12) return false;
  n.normalize();
  for (let i = 1; i < position.count; i++) if (Math.abs(p.fromBufferAttribute(position, i).sub(first).dot(n)) > FLAT_M) return false;
  return true;
}

/** Whether what wears it looks the same drawn once. */
function onceIsEnough(m: THREE.Mesh, material: THREE.Material): boolean {
  if (material.blending === THREE.AdditiveBlending && !material.depthWrite) return true;
  if ((m as unknown as THREE.InstancedMesh).isInstancedMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh) return false;
  return !m.userData.dynamic && isFlat(m.geometry);
}

/** The materials that are drawn once because of this file, and those somebody wears for whom that is not enough. */
const once = new WeakSet<THREE.Material>();
const twice = new WeakSet<THREE.Material>();
const copiesOwn = new WeakMap<THREE.Material, THREE.Material>();

/** The same material for copies of what wears `m`. Only for one that never changes (`userData.still`). */
export function forCopies(m: THREE.Material): THREE.Material {
  let own = copiesOwn.get(m);
  if (!own) {
    own = m.clone();
    if (Object.hasOwn(m, 'onBeforeCompile')) own.onBeforeCompile = m.onBeforeCompile;
    if (Object.hasOwn(m, 'customProgramCacheKey')) own.customProgramCacheKey = m.customProgramCacheKey;
    copiesOwn.set(m, own);
  }
  return own;
}

/** Everything under `root`, which nobody has seen yet. */
export function cheapDraws(root: THREE.Object3D, shared: (o: object) => void): void {
  const flat = new Set<THREE.Material>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    if ((o as THREE.InstancedMesh).isInstancedMesh && !Array.isArray(m.material) && m.material.userData.still) {
      m.material = forCopies(m.material);
      shared(m.material);
    }
    for (const material of [m.material].flat()) {
      if (!material.transparent || material.side !== THREE.DoubleSide || twice.has(material)) continue;
      if (material.forceSinglePass && !once.has(material)) continue; // its maker said so
      if (onceIsEnough(m, material)) {
        flat.add(material);
        continue;
      }
      twice.add(material);
      flat.delete(material);
      if (once.delete(material)) material.forceSinglePass = false;
    }
  });
  for (const material of flat) {
    material.forceSinglePass = true;
    once.add(material);
  }
}
