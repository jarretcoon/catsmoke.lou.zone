// Cars that are looked at from an arm's length (a museum's floor, a court before it): the very bodies Lou drives, one instanced draw per part of each kind, each of them there
// to take. When he takes one its instance, its box and the ropes round it go, and the full car stands where it stood (carPool.ts promoteFarCar).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { makeFarCar, registerDistrictFarCars } from '../world/carPool.ts';
import type { FarCar, FarSource } from '../world/carPool.ts';
import { viewer } from '../world/builder.ts';
import { car } from '../world/props.ts';
import type { CarKind } from '../world/props.ts';
import { Faces } from './heroFaces.ts';

export interface ShownCar { readonly kind: CarKind; readonly color: number; readonly x: number; readonly z: number; readonly yaw: number; readonly rope?: readonly [number, number]; /** What it stands on, over the street. */ readonly y?: number }

const POST = 0x17181b;

/** The posts and belts round a car, `long` by `wide`, in the district's own numbers. */
function ropes(f: Faces, x: number, z: number, yaw: number, long: number, wide: number): [number, number][] {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const at = (along: number, side: number): [number, number] => [x + s * along + c * side, z + c * along - s * side];
  const posts = [[1, 1], [0, 1], [-1, 1], [-1, -1], [0, -1], [1, -1]].map(([a, q]) => at((a * long) / 2, (q * wide) / 2));
  for (const [i, p] of posts.entries()) {
    f.post(p[0], p[1], 0.17, 0, 0.035, POST, 14);
    f.post(p[0], p[1], 0.032, 0.035, 0.98, POST, 8);
    f.post(p[0], p[1], 0.045, 0.98, 1.03, POST, 8);
    const q = posts[(i + 1) % posts.length];
    f.bar([p[0], 0.93, p[1]], [q[0], 0.93, q[1]], 0.05, 0x101113);
  }
  return posts;
}

/** Put them out; x and z are world metres, `origin` the district's. They are drawn while the camera is within `near` metres of one of them. */
export function* showCars(b: DistrictBuilder, origin: { readonly x: number; readonly z: number }, cars: readonly ShownCar[], near: number): Generator<string> {
  const all: THREE.Object3D[] = [];
  const src: FarSource = {
    get live(): boolean {
      return b.mount.parent !== null;
    },
  };
  const belt = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2 }));
  const [m, q, one, up, col, none] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1), new THREE.Vector3(0, 1, 0), new THREE.Color(), new THREE.Matrix4().makeScale(0, 0, 0)];
  const far: FarCar[] = [];
  for (const kind of new Set(cars.map((c) => c.kind))) {
    const list = cars.filter((c) => c.kind === kind);
    const model = car(kind, 0xffffff, kind === 'moto'); // (the bikes of the street have somebody on them)
    yield `the ${kind}'s body`;
    const drawn: THREE.InstancedMesh[] = [];
    for (const [i, part] of (model.group.children as THREE.Mesh[]).entries()) {
      // (the car's own geometry and paints: every such car on the street uses them too)
      b.res.shared(part.geometry);
      b.res.shared(part.material as THREE.Material);
      const o = new THREE.InstancedMesh(part.geometry, part.material as THREE.Material, list.length);
      for (const [n, c] of list.entries()) {
        o.setMatrixAt(n, m.compose(new THREE.Vector3(c.x - origin.x, c.y ?? 0, c.z - origin.z), q.setFromAxisAngle(up, c.yaw), one));
        if (!i) o.setColorAt(n, col.setHex(c.color));
      }
      o.castShadow = part.castShadow;
      o.receiveShadow = true;
      o.computeBoundingSphere();
      b.res.onDispose(() => o.dispose());
      b.mount.add(o);
      drawn.push(o);
      all.push(o);
    }
    for (const [n, c] of list.entries()) {
      const f = makeFarCar(kind, c.color, src, true);
      const [x, z] = [c.x - origin.x, c.z - origin.z];
      const at = b.toWorld(x, c.y ?? 0, z);
      [f.x, f.y, f.z, f.yaw] = [at.x, at.y, at.z, c.yaw];
      const [s, k] = [Math.abs(Math.sin(c.yaw)), Math.abs(Math.cos(c.yaw))];
      const [hl, hw] = [model.length / 2, 0.92];
      const boxes = [b.collider(x - s * hl - k * hw, x + s * hl + k * hw, z - k * hl - s * hw, z + k * hl + s * hw, 0, 1.1 + (c.y ?? 0), true)];
      let line: THREE.Mesh | null = null;
      if (c.rope) {
        const faces = new Faces();
        for (const [px, pz] of ropes(faces, x, z, c.yaw, ...c.rope)) boxes.push(b.collider(px - 0.06, px + 0.06, pz - 0.06, pz + 0.06, 0, 1.03, true));
        line = faces.mesh(b, belt, false);
        if (line) all.push(line);
      }
      f.hide = () => {
        for (const o of drawn) {
          o.setMatrixAt(n, none);
          o.instanceMatrix.needsUpdate = true;
        }
        line?.removeFromParent();
        for (const box of boxes) {
          box.minX = box.maxX = box.minZ = box.maxZ = 1e6;
          box.minY = -2000;
          box.topY = -1000;
        }
      };
      far.push(f);
    }
    yield `cars on show: ${kind}`;
  }
  registerDistrictFarCars(b, far);
  b.every(() => {
    const { x, y, z } = viewer.cam;
    const seen = cars.some((c) => Math.hypot(c.x - x, y, c.z - z) < near);
    for (const o of all) o.visible = seen;
  });
}
