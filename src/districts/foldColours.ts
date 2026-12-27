// The one-coloured things of a road tile past the border (lamp posts, parapets, piers, barriers, shrubs, trunks) as two or three meshes in place of a dozen and
// more: what tells them apart, their colour, goes onto their corners. The ring round the city is drawn on top of everything else the map draws, so its calls count.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';

const own = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);

/** What it can be folded with; null for what has a picture, glows, moves, is see-through or is the ground itself, which all stay as they are. */
function folds(o: THREE.Object3D, glowing: ReadonlySet<THREE.Material>): string | null {
  const mesh = o as THREE.Mesh & { isInstancedMesh?: boolean };
  if (!mesh.isMesh || mesh.isInstancedMesh || mesh.children.length || !mesh.visible || mesh.userData.dynamic || mesh.userData.ground) return null;
  const m = mesh.material as THREE.MeshStandardMaterial;
  if (Array.isArray(m) || m.type !== 'MeshStandardMaterial' || m.map || m.transparent || m.vertexColors || m.wireframe || m.polygonOffset || glowing.has(m)) return null;
  if (own(m, 'onBeforeCompile') || m.alphaTest || m.normalMap || m.roughnessMap || m.bumpMap || m.emissiveMap || m.emissive.getHex() * m.emissiveIntensity || Object.keys(m.userData).some((k) => k !== 'still')) return null;
  const { position, normal } = mesh.geometry.attributes;
  if (!position || !normal || Object.keys(mesh.geometry.morphAttributes).length || mesh.geometry.groups.length) return null;
  return [m.metalness < 0.4 ? 'stone' : 'metal', mesh.castShadow, mesh.receiveShadow, mesh.renderOrder, m.side, m.flatShading].join('|');
}

/** Folds what is under `b.root` now. Nothing may keep hold of one of those meshes to move or colour it later. */
export function foldColours(b: DistrictBuilder): void {
  const glowing = new Set<THREE.Material>(b.nightMaterials.map((n) => n.mat as THREE.Material));
  const sets = new Map<string, THREE.Mesh[]>();
  for (const o of b.root.children) {
    const key = folds(o, glowing);
    if (key) (sets.get(key) ?? sets.set(key, []).get(key)!).push(o as THREE.Mesh);
  }
  for (const [key, meshes] of sets) {
    if (meshes.length < 2) continue;
    const corners = meshes.reduce((n, m) => n + m.geometry.attributes.position.count, 0);
    const [position, normal, color] = [new Float32Array(corners * 3), new Float32Array(corners * 3), new Float32Array(corners * 3)];
    const index: number[] = [];
    const p = new THREE.Vector3();
    const turn = new THREE.Matrix3();
    let at = 0;
    for (const mesh of meshes) {
      mesh.updateMatrix();
      turn.getNormalMatrix(mesh.matrix);
      const g = mesh.geometry;
      const c = (mesh.material as THREE.MeshStandardMaterial).color;
      const n = g.attributes.position.count;
      for (let i = 0; i < n; i++) {
        p.fromBufferAttribute(g.attributes.position, i).applyMatrix4(mesh.matrix).toArray(position, (at + i) * 3);
        p.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(turn).normalize().toArray(normal, (at + i) * 3);
        c.toArray(color, (at + i) * 3);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) index.push(at + g.index.getX(i));
      else for (let i = 0; i < n; i++) index.push(at + i);
      at += n;
    }
    const metal = key.startsWith('metal');
    const { side, flatShading } = meshes[0].material as THREE.MeshStandardMaterial;
    const g = b.res.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    g.setIndex(index);
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, side, flatShading, roughness: metal ? 0.5 : 0.9, metalness: metal ? 0.6 : 0 })));
    mesh.name = `fold:${metal ? 'metal' : 'stone'}`;
    mesh.castShadow = meshes[0].castShadow;
    mesh.receiveShadow = meshes[0].receiveShadow;
    mesh.renderOrder = meshes[0].renderOrder;
    for (const m of meshes) b.root.remove(m);
    b.root.add(mesh);
  }
}
