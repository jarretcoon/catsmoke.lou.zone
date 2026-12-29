import * as THREE from 'three';
import { crumple, type Hit } from './carDent.ts';

/**
 * Dents on a car's body. The car's own meshes (the baked paint, chrome and trim, the glass, the lamps) get a private copy of their
 * geometry the first time the car is hit, so the hundred cars that share one body are untouched; `repairCar` swaps the originals back.
 * Wheels sit in their own groups and are left alone.
 */
const ORIG = 'dentOrig';

function ownGeometry(mesh: THREE.Mesh): THREE.BufferGeometry {
  if (!mesh.userData[ORIG]) {
    mesh.userData[ORIG] = mesh.geometry;
    let g = mesh.geometry.clone();
    if (g.index) g = g.toNonIndexed();
    mesh.geometry = g;
  }
  return mesh.geometry;
}

/** A hit on the car: its body crumples at the point of contact. Safe to call again and again: dents add up. */
export function dentCar(car: THREE.Object3D, hit: Hit): void {
  for (const ch of car.children) {
    const mesh = ch as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry?.attributes.position) continue;
    const geo = ownGeometry(mesh);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const col = geo.attributes.color as THREE.BufferAttribute | undefined;
    const nrm = geo.attributes.normal as THREE.BufferAttribute | undefined;
    const moved = new Uint8Array(pos.count);
    const lamp = (mesh.material as THREE.Material).type === 'MeshBasicMaterial'; // the lamps: held a hand out of the dent so they still show
    const n = crumple(pos.array as Float32Array, col && col.itemSize === 3 ? (col.array as Float32Array) : null, hit, moved, lamp ? 0.13 : 0);
    if (!n) continue;
    pos.needsUpdate = true;
    if (col) col.needsUpdate = true;
    if (nrm) {
      // the torn panels shade flat: one normal per triangle touched
      const p = pos.array as Float32Array;
      const nn = nrm.array as Float32Array;
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      const c = new THREE.Vector3();
      for (let t = 0; t + 2 < pos.count; t += 3) {
        if (!(moved[t] | moved[t + 1] | moved[t + 2])) continue;
        a.fromArray(p, t * 3);
        b.fromArray(p, t * 3 + 3).sub(a);
        c.fromArray(p, t * 3 + 6).sub(a);
        b.cross(c).normalize();
        for (let k = 0; k < 3; k++) b.toArray(nn, (t + k) * 3);
      }
      nrm.needsUpdate = true;
    }
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
  }
}

const PAINT = 'charOrig';
let char: THREE.MeshStandardMaterial | null = null;
/** What burnt paint looks like. */
export const charred = (): THREE.MeshStandardMaterial => (char ??= new THREE.MeshStandardMaterial({ color: 0x17140f, roughness: 0.97, metalness: 0.15 }));
/** Burnt out: everything on it black and dull, the glass gone. `repairCar` puts it back. */
export function charCar(car: THREE.Object3D): void {
  const black = charred();
  car.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || mesh.userData[PAINT]) return;
    const m = mesh.material as THREE.MeshStandardMaterial;
    mesh.userData[PAINT] = m;
    if (Array.isArray(m)) mesh.material = m.map(() => black) as unknown as THREE.Material;
    else if (m.transparent) mesh.visible = false;
    else mesh.material = black;
  });
}

/** Beat the dents out: the car's own geometry back on every mesh, and its paint and glass. */
export function repairCar(car: THREE.Object3D): void {
  car.traverse((o) => {
    const mesh = o as THREE.Mesh, m = mesh.userData[PAINT] as THREE.Material | undefined;
    if (!m) return;
    if (!Array.isArray(m) && m.transparent) mesh.visible = true;
    mesh.material = m;
    delete mesh.userData[PAINT];
  });
  for (const ch of car.children) {
    const mesh = ch as THREE.Mesh;
    const orig = mesh.userData?.[ORIG] as THREE.BufferGeometry | undefined;
    if (!orig) continue;
    mesh.geometry.dispose();
    mesh.geometry = orig;
    delete mesh.userData[ORIG];
  }
}
