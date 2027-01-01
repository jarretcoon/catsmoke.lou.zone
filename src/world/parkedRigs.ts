// Vehicles that are no cars, parked in a streamed district: golf carts, box trucks, tractor-trailers. Each is a far car (carPool.ts), so Lou can press G by it and drive off in it.
// Until then they are one instanced body, near the camera only. (What rig.ts spawns joins the traffic only while the world is first built, so in a district nobody could take it.)
import * as THREE from 'three';
import { bakeGroup } from '../meshBake';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { viewer } from './builder';
import { makeFarCar, registerDistrictFarCars } from './carPool';
import type { FarCar } from './carPool';
import { hitchedCar, semiSpec } from './rig';
import type { CarKind } from './props';
import { buildBoxTruck } from './trucks';
import type { SemiOpts } from './trucks';
import { buildGolfCart } from './trucks2';
import type { GolfCartOpts } from './trucks2';

/** Where a vehicle's origin stands, in the district's own metres; `yaw` as rotation.y (0 looks to +z). */
export interface RigSpot { x: number; z: number; yaw: number }
interface Model {
  /** The whole of it as it stands, looking to +z. */
  still: () => THREE.Group;
  /** The part that is driven: its middle ahead of the origin, half its length and its width. */
  cz: number;
  halfLen: number;
  halfWidth: number;
  /** What is solid: the middle along z, half the length, half the width and the height. */
  solid: readonly (readonly [number, number, number, number])[];
  /** Lou can jump onto it (a cart), or it is a wall. */
  low?: boolean;
  kind: CarKind;
  label: string;
  take: (f: FarCar, scene: THREE.Object3D) => ReturnType<NonNullable<FarCar['special']>>;
}

const swap = (group: THREE.Group, next: THREE.Group): void => {
  while (group.children.length) group.remove(group.children[0]);
  while (next.children.length) group.add(next.children[0]);
};

export const cartModel = (o: GolfCartOpts): Model => ({
  still: () => buildGolfCart(o), cz: 0, halfLen: 1.3, halfWidth: 0.7, solid: [[0, 1.3, 0.7, 1.95]], low: true, kind: 'sedan', label: 'golf cart',
  take: () => {
    const group = buildGolfCart(o);
    bakeGroup(group);
    return { group, car: { kind: undefined, color: undefined, spec: 'cart', halfWidth: 0.7, label: 'golf cart', seatAt: new THREE.Vector3(0.28, 0.77, -0.3), empty: true, parked: true } };
  },
});

const TRUCK_CZ = 0.4;
export const boxTruckModel = (livery: number): Model => ({
  still: () => buildBoxTruck({ livery }), cz: TRUCK_CZ, halfLen: 4.6, halfWidth: 1.3, solid: [[TRUCK_CZ, 4.6, 1.3, 3.95]], kind: 'truck', label: 'box truck',
  take: () => {
    const body = (open: boolean): THREE.Group => {
      const g = new THREE.Group();
      const t = buildBoxTruck({ livery, open });
      bakeGroup(t);
      t.position.z = -TRUCK_CZ;
      g.add(t);
      return g;
    };
    const group = body(false);
    return { group, car: { kind: undefined, color: undefined, spec: 'truck', halfWidth: 1.3, label: 'box truck', seatAt: new THREE.Vector3(0.5, 1.3, 3.5 - TRUCK_CZ), empty: true, parked: true, openUp: () => swap(group, body(true)) } };
  },
});

/** A tractor with its trailer; the origin is the fifth wheel. */
export function semiModel(o: SemiOpts): Model {
  const h = semiSpec(o);
  return { still: h.whole, cz: h.kp, halfLen: h.hl, halfWidth: h.hw, solid: [[h.kp, h.hl, h.hw, h.height], [h.mid, h.tl, h.thw, h.theight]], kind: 'bus', label: h.label, take: (f, scene) => hitchedCar(scene, h, f) };
}

const GONE = { minX: 1e6, maxX: 1e6, minZ: 1e6, maxZ: 1e6, minY: -2000, topY: -1000 } as const;

export function parkVehicles(b: DistrictBuilder, model: Model, spots: readonly RigSpot[], seen = 260): void {
  if (!spots.length) return;
  const src = {
    get live(): boolean {
      return b.mount.parent !== null;
    },
  };
  const one = model.still();
  bakeGroup(one);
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
  const p = new THREE.Vector3();
  const boxes = spots.map((s) => {
    const [sn, cs] = [Math.sin(s.yaw), Math.cos(s.yaw)];
    return model.solid.map(([cz, l, w, high]) => {
      const [hx, hz] = [l * Math.abs(sn) + w * Math.abs(cs), l * Math.abs(cs) + w * Math.abs(sn)];
      const [x, z] = [s.x + sn * cz, s.z + cs * cz];
      const box = b.collider(x - hx, x + hx, z - hz, z + hz, 0, high, !model.low);
      return { box, was: { ...box } };
    });
  });
  const cars = spots.map((s, i): FarCar => {
    const f = makeFarCar(model.kind, 0xffffff, src, true);
    b.toWorld(s.x + Math.sin(s.yaw) * model.cz, 0, s.z + Math.cos(s.yaw) * model.cz, p);
    Object.assign(f, { x: p.x, y: p.y, z: p.z, yaw: s.yaw, halfLen: model.halfLen + 0.3, label: model.label });
    f.special = () => model.take(f, b.hostScene);
    f.hide = () => {
      put(i, false);
      for (const { box } of boxes[i]) Object.assign(box, GONE);
    };
    put(i, true);
    return f;
  });
  registerDistrictFarCars(b, cars);
  b.every(() => {
    let near = false;
    for (const [i, f] of cars.entries()) {
      const m = Math.hypot(viewer.cam.x - f.x, viewer.cam.z - f.z);
      if (m < seen) near = true;
      // ditched and gone: another one stands in its place, once he is not there to see it come
      if (!f.freed || !f.taken || m < 60) continue;
      f.taken = f.freed = false;
      for (const { box, was } of boxes[i]) Object.assign(box, was);
      put(i, true);
    }
    for (const q of parts) q.visible = near;
  });
}
