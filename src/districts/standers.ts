// People standing where nobody walks (a roof terrace, a balcony): the crowd's own bodies in one instanced draw, gone when nobody is near enough to tell.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { viewer } from '../world/builder.ts';
import { CrowdBatch, crowdLook, crowdMaterial, POSE } from '../humanKit.ts';
import type { LookOverride } from '../humanKit.ts';
import { hashString, makeRng } from '../streaming/rng.ts';

/** In the district's own numbers: the feet, and the way they look (0 is south). */
export interface Stander {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pose: keyof typeof POSE;
  /** Clothes that are not left to chance. */
  look?: LookOverride;
}

/** How far off they are still drawn, metres from the middle of them. */
const SEEN = 150;

/** `name`: a word for the group, so that two groups of one district are different people. What is put under the mesh it returns is seen when they are. */
export function standers(b: DistrictBuilder, name: string, list: readonly Stander[]): THREE.Object3D | null {
  if (!list.length) return null;
  const crowd = new CrowdBatch(2, list.length);
  list.forEach((p, i) => {
    const R = makeRng(hashString(`${b.def.id}|${name}|${i}`));
    crowd.mesh.setMatrixAt(i, new THREE.Matrix4().makeRotationY(p.yaw).setPosition(p.x, p.y, p.z));
    crowd.setLook(i, crowdLook(R, p.look));
    crowd.setAnim(i, 0, 0, POSE[p.pose], R());
  });
  crowd.mesh.count = list.length;
  crowd.touch(list.length);
  b.res.shared(crowdMaterial().mat);
  b.res.geometry(crowd.mesh.geometry);
  crowd.mesh.name = `standers-${name}`;
  crowd.mesh.frustumCulled = false;
  crowd.mesh.castShadow = false;
  crowd.mesh.userData.dynamic = true;
  crowd.mesh.visible = false;
  b.root.add(crowd.mesh);
  const n = list.length;
  const mid = b.toWorld(list.reduce((a, p) => a + p.x / n, 0), 0, list.reduce((a, p) => a + p.z / n, 0));
  b.every(() => {
    crowd.mesh.visible = Math.hypot(viewer.cam.x - mid.x, viewer.cam.z - mid.z) < SEEN;
  });
  return crowd.mesh;
}
