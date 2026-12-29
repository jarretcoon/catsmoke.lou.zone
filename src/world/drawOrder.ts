import * as THREE from 'three';

// Draw order around the street lamps' glow discs (s1Pools.ts). three draws opaque meshes by renderOrder, then everything transparent.
// The ground's layers keep their own numbers (up to 4: buildingKit's ground/3), the glow is added onto them all, and what stands on
// the ground is drawn after and covers it: a disc lies 0.22 m up, and drawn last it washed out everything below that, Lou's paws first.
export const POOL_ORDER = 8;
export const ABOVE_POOLS = 9;

/** A car that is a body of its own: it stands over the glow, so that its sills and wheels are not washed out by it. */
export function overPools(car: THREE.Object3D): void {
  car.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.renderOrder === 0 && !(Array.isArray(m.material) ? m.material[0] : m.material).transparent) m.renderOrder = ABOVE_POOLS;
  });
}

/** Flatter than this lies on the ground: paving, paint, ground cover. Metres. */
const FLAT_M = 0.2;
const box = new THREE.Box3();

/**
 * Put what stands on the ground among `root`'s meshes after the glow, so that bollards, poles, hedges and walls cover it. The ground stays
 * where it is: it says so itself (`userData.ground`, set by the road kit), is a district's floor (pushed back in depth) or lies flat.
 * A mesh that already has a draw order, and anything transparent, is left alone. Once, when a district has been built.
 */
export function coverGlow(root: THREE.Object3D): void {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || mesh.renderOrder !== 0 || mesh.userData.ground === true) return;
    const m = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    if (m.transparent) return;
    if (mesh.userData.ground !== false) {
      if (m.polygonOffset && m.polygonOffsetFactor > 0) return;
      const inst = mesh as THREE.InstancedMesh;
      if (inst.isInstancedMesh) {
        if (!inst.boundingBox) inst.computeBoundingBox();
        box.copy(inst.boundingBox!);
      } else {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        box.copy(mesh.geometry.boundingBox!);
      }
      box.applyMatrix4(mesh.matrixWorld);
      if (box.max.y - box.min.y <= FLAT_M) return;
    }
    mesh.renderOrder = ABOVE_POOLS;
  });
}
