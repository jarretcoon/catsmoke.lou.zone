// Metro's own cruisers, parked at the station: the body the wanted level drives, dark light bar, nobody in them. Each is a far car (carPool.ts), so Lou can
// press G by it and drive off in it, with the star that any stolen police car costs. Until then they are one instanced body, near the camera only.
import * as THREE from 'three';
import { bakeGroup } from '../meshBake';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { viewer } from './builder';
import { makeFarCar, registerDistrictFarCars } from './carPool';
import type { FarCar } from './carPool';
import { buildChaseVehicle, chaseSeat } from './vehicles';

const HALF = { len: 2.45, wide: 0.95 } as const;
/** The light bar when nobody has it on. */
const OFF = [0x330505, 0x0a1233] as const;
const SEEN_M = 230;

export interface CruiserSpot {
  /** The district's own metres, on the ground; `yaw` as rotation.y (0 looks to +z). */
  x: number;
  z: number;
  yaw: number;
}

function body(open: boolean): THREE.Group {
  const { group, lights } = buildChaseVehicle('cop', open);
  lights.forEach((l, i) => l.color.setHex(OFF[i]));
  bakeGroup(group);
  return group;
}

export function parkCruisers(b: DistrictBuilder, spots: readonly CruiserSpot[]): void {
  const src = {
    get live(): boolean {
      return b.mount.parent !== null;
    },
  };
  const one = body(false);
  one.updateMatrixWorld(true);
  const parts: THREE.InstancedMesh[] = [];
  one.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const many = new THREE.InstancedMesh(b.res.geometry(m.geometry.clone().applyMatrix4(m.matrixWorld)), m.material, spots.length);
    many.userData.dynamic = true; // (they drive away)
    many.castShadow = m.castShadow;
    many.receiveShadow = m.receiveShadow;
    many.frustumCulled = false;
    b.add(many);
    parts.push(many);
  });
  const at = new THREE.Matrix4();
  const NONE = new THREE.Matrix4().makeScale(0, 0, 0);
  const put = (i: number, there: boolean): void => {
    const s = spots[i];
    at.makeRotationY(s.yaw).setPosition(s.x, 0, s.z);
    for (const p of parts) {
      p.setMatrixAt(i, there ? at : NONE);
      p.instanceMatrix.needsUpdate = true;
    }
  };
  const boxes = spots.map((s) => {
    const [sn, cs] = [Math.abs(Math.sin(s.yaw)), Math.abs(Math.cos(s.yaw))];
    const [hx, hz] = [HALF.len * sn + HALF.wide * cs, HALF.len * cs + HALF.wide * sn];
    const box = b.collider(s.x - hx, s.x + hx, s.z - hz, s.z + hz, 0, 1.45, true);
    return { box, was: { ...box } };
  });
  const p = new THREE.Vector3();
  const cars = spots.map((s, i): FarCar => {
    const f = makeFarCar('sedan', 0x111318, src, true);
    b.toWorld(s.x, 0, s.z, p);
    Object.assign(f, { x: p.x, y: p.y, z: p.z, yaw: s.yaw, halfLen: 2.75, label: 'Metro cruiser' });
    f.special = () => {
      const group = body(false);
      return {
        group,
        car: {
          kind: undefined, color: undefined, spec: 'cruiser', halfWidth: HALF.wide, label: f.label, seatAt: chaseSeat('cop'), empty: true, parked: true,
          openUp: () => {
            // Lou takes it: the see-through cabin goes in, so he shows at the wheel
            const o = body(true);
            while (group.children.length) group.remove(group.children[0]);
            while (o.children.length) group.add(o.children[0]);
          },
        },
      };
    };
    f.hide = () => {
      put(i, false);
      Object.assign(boxes[i].box, { minX: 1e6, maxX: 1e6, minZ: 1e6, maxZ: 1e6, minY: -2000, topY: -1000 });
    };
    put(i, true);
    return f;
  });
  registerDistrictFarCars(b, cars);
  const [mx, mz] = [cars.reduce((n, c) => n + c.x, 0) / cars.length, cars.reduce((n, c) => n + c.z, 0) / cars.length];
  b.every(() => {
    const near = Math.hypot(viewer.cam.x - mx, viewer.cam.z - mz) < SEEN_M;
    for (const q of parts) q.visible = near;
    for (const [i, f] of cars.entries()) {
      // ditched and gone: another one is parked in its bay, once he is not there to see it come
      if (!f.freed || !f.taken || Math.hypot(viewer.cam.x - f.x, viewer.cam.z - f.z) < 60) continue;
      f.taken = f.freed = false;
      Object.assign(boxes[i].box, boxes[i].was);
      put(i, true);
    }
  });
}
