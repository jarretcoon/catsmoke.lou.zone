// The fire hydrants of a street block, all in one mesh, with the blue reflector on the road beside each.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { HYDRANT_H, hydrantShape, hydrants } from '../world/hydrants.ts';
import type { Hydrant, HydrantSpot } from '../world/hydrants.ts';

export function plantHydrants(b: DistrictBuilder, spots: readonly HydrantSpot[], ox: number, oz: number): void {
  if (!spots.length) return;
  const { geo: shape, mat: paint } = hydrantShape();
  const mesh = new THREE.InstancedMesh(shape, paint, spots.length);
  mesh.name = 'hydrants';
  mesh.receiveShadow = true;
  mesh.userData.soft = true; // (each brings its own solid, which goes when it is knocked off)
  const m = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), none = new THREE.Vector3(0, 0, 0), q = new THREE.Quaternion(), p = new THREE.Vector3();
  const list: Hydrant[] = spots.map((s, i) => {
    const show = (on: boolean): void => {
      mesh.setMatrixAt(i, m.compose(p.set(s.x, s.y, s.z), q.setFromAxisAngle(up, s.yaw), on ? one : none));
      mesh.instanceMatrix.needsUpdate = true;
    };
    show(true);
    return { x: s.x + ox, y: s.y, z: s.z + oz, yaw: s.yaw, off: false, show, box: b.collider(s.x - 0.17, s.x + 0.17, s.z - 0.17, s.z + 0.17, s.y, s.y + HYDRANT_H) };
  });
  mesh.computeBoundingSphere();
  b.add(mesh);
  hydrants.add(list);
  b.res.onDispose(() => void hydrants.delete(list));

  const blue = b.res.material(new THREE.MeshStandardMaterial({ color: 0x1f5fe0, roughness: 0.25, emissive: 0x2f7bff, emissiveIntensity: 0 }));
  const dots = new THREE.InstancedMesh(b.res.geometry(new THREE.CylinderGeometry(0.035, 0.055, 0.018, 4, 1).rotateY(Math.PI / 4)), blue, spots.length);
  dots.name = 'hydrant reflectors';
  dots.userData.soft = true;
  dots.userData.road = true;
  spots.forEach((s, i) => dots.setMatrixAt(i, m.compose(p.set(s.dot[0], s.dot[1] + 0.012, s.dot[2]), q.setFromAxisAngle(up, s.yaw), one)));
  dots.computeBoundingSphere();
  b.add(dots);
  b.nightGlow(blue, 0, 0.9);
}
