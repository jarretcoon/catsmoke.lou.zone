// The fire hydrants of a street block, all in one mesh, with the blue reflector on the road beside each. Only those near the viewer are drawn: a block
// has some sixty of them, 65,000 triangles, and from half a mile away they were drawn all the same.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { HYDRANT_H, hydrantShape, hydrants } from '../world/hydrants.ts';
import { viewer } from '../world/builder.ts';
import type { Hydrant, HydrantSpot } from '../world/hydrants.ts';

/** How near (m) one has to be to be drawn: at this it is seven pixels high. And how far the viewer goes before that is asked again. */
const DRAWN_M = 130;
const STEP_M = 8;

export function plantHydrants(b: DistrictBuilder, spots: readonly HydrantSpot[], ox: number, oz: number): void {
  if (!spots.length) return;
  const { geo: shape, mat: paint } = hydrantShape();
  const mesh = new THREE.InstancedMesh(shape, paint, spots.length);
  mesh.name = 'hydrants';
  mesh.receiveShadow = true;
  mesh.userData.soft = true; // (each brings its own solid, which goes when it is knocked off)
  const m = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), q = new THREE.Quaternion(), p = new THREE.Vector3();
  const gone = new Set<HydrantSpot>();
  const eye = new THREE.Vector3(Infinity, 0, 0);
  const list: Hydrant[] = spots.map((s, i) => {
    const show = (on: boolean): void => {
      if (on) gone.delete(s);
      else gone.add(s);
      eye.x = Infinity; // asked again in the next frame
    };
    mesh.setMatrixAt(i, m.compose(p.set(s.x, s.y, s.z), q.setFromAxisAngle(up, s.yaw), one));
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
  const fill = (of: THREE.InstancedMesh, n: number): void => {
    of.count = n;
    of.visible = n > 0;
    of.instanceMatrix.needsUpdate = true;
    if (n) of.computeBoundingSphere();
  };
  b.every(() => {
    if (Math.hypot(viewer.cam.x - eye.x, viewer.cam.z - eye.z) < STEP_M) return;
    eye.copy(viewer.cam);
    let drawn = 0, lit = 0;
    for (const s of spots) {
      if (Math.hypot(s.x + ox - eye.x, s.z + oz - eye.z) > DRAWN_M) continue;
      q.setFromAxisAngle(up, s.yaw);
      dots.setMatrixAt(lit++, m.compose(p.set(s.dot[0], s.dot[1] + 0.012, s.dot[2]), q, one));
      if (!gone.has(s)) mesh.setMatrixAt(drawn++, m.compose(p.set(s.x, s.y, s.z), q, one));
    }
    fill(mesh, drawn);
    fill(dots, lit);
  });
  b.nightGlow(blue, 0, 0.9);
}
