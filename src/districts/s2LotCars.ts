// S2 parked cars, the building half (s2LotCarSelect.ts chooses the stalls): the game's own car kit (westKit.ts getCarGeos: the shaped sedan, SUV and cargo van of the Strip's traffic), up to
// a couple of thousand of them, so they are three instanced bodies in two draws each (paint tinted per car, and the dark glass, tyres and bumpers), and only the cars within CAR_CULL_M of
// the camera are written into the buffers (the camera moved 12 m since the last time: a car park of a thousand cars costs a loop of a thousand distances, not a thousand drawn bodies).
//
// Every one of them is a REAL car, the way the Strip's parked cars are (carPool.ts noteParkedCar): each is a far car in the game's list (a district's cars are put there in WORLD metres by
// `registerDistrictFarCars` and leave it again when the district unloads), so Lou can walk up to it and press G: the instance goes, a full car of the same kind and colour stands where it
// stood (promoteFarCar), he drives it and the game's traffic, crash and steal rules treat it like any other car. Until then a car is a solid box for Lou on foot (he cannot walk through one,
// he can jump on one), and a driven car hits it (driving.ts reads the far-car list). A car that has been taken does not come back while the district stays loaded.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { carPaintMaterial } from '../world/carPaint';
import { viewer } from '../world/builder';
import { farKindShared, makeFarCar, registerDistrictFarCars } from '../world/carPool';
import type { FarCar, FarSource } from '../world/carPool';
import { yawMatrix } from '../world/lifeMath.ts';
import { getCarGeos } from '../world/westKit';
import { carCorners, KIND_LEN_M, KIND_WID_M } from './s2LotCarSelect.ts';
import type { LotCar } from './s2LotCarSelect.ts';
import { ABOVE_POOLS } from '../world/drawOrder.ts';
import { givesWay } from '../world/nearBodies';

/** Cars farther than this from the camera are not drawn (a parked car is 14 pixels at 200 m), and the radius grows with the height of the camera over the ground (an aerial sees the whole lot), up to CAR_CULL_MAX_M. */
export const CAR_CULL_M = 200;
export const CAR_CULL_MAX_M = 560;
/** The camera has to move this far before the near cars are chosen again. */
export const CAR_STEP_M = 12;
export const CAR_H_M = 1.45;

export function plantLotCars(b: DistrictBuilder, cars: readonly LotCar[]): void {
  if (!cars.length) return;
  const geos = getCarGeos();
  const paintMat = b.res.material(givesWay(carPaintMaterial({ color: 0xffffff, roughness: 0.36, metalness: 0.45 })));
  const trimMat = b.res.material(givesWay(new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.72, metalness: 0.15 })));
  const col = new THREE.Color();
  // a far car is in reach of Lou only while its district is in the world (its mount is in the scene)
  const src: FarSource = {
    get live(): boolean {
      return b.mount.parent !== null;
    },
  };
  const far: (FarCar | null)[] = [];
  const gone: boolean[] = [];
  let lastX = Infinity;
  let lastZ = Infinity;
  let lastY = Infinity;
  const at = new THREE.Vector3();
  cars.forEach((c, i) => {
    if (c.y !== undefined) {
      far.push(null);
      return;
    }
    const f = makeFarCar(farKindShared(c.kind, c.color), c.color, src, true);
    f.look = c.kind;
    b.toWorld(c.x, 0, c.z, at);
    f.x = at.x;
    f.y = at.y;
    f.z = at.z;
    f.yaw = c.yaw;
    f.hidden = true; // until the first update draws it: a car that is not drawn is not there to take
    // a solid box for Lou: the corners of the car's own box, so a car parked square or slightly turned fills what it should
    const q = carCorners(c.x, c.z, c.yaw, KIND_LEN_M[c.kind], KIND_WID_M[c.kind]);
    const box = b.collider(Math.min(...q.map((p) => p[0])), Math.max(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[1])), 0, CAR_H_M, true);
    // taken: the instance goes at the next update and the box leaves the world (what carPool.noteParkedCar does for a car baked into the street)
    f.hide = () => {
      gone[i] = true;
      lastX = lastZ = lastY = Infinity;
      box.minX = box.maxX = box.minZ = box.maxZ = 1e6;
      box.minY = -2000;
      box.topY = -1000;
    };
    far.push(f);
  });
  const real = far.filter((f) => f !== null);
  if (real.length) registerDistrictFarCars(b, real);

  interface Batch {
    ids: number[];
    rgb: Float32Array;
    paint: THREE.InstancedMesh;
    trim: THREE.InstancedMesh;
  }
  const batches: Batch[] = [];
  for (let k = 0; k < geos.paint.length; k++) {
    const ids: number[] = [];
    cars.forEach((c, i) => {
      if (c.kind === k) ids.push(i);
    });
    if (!ids.length) continue;
    b.res.shared(geos.paint[k]);
    b.res.shared(geos.trim[k]);
    const paint = new THREE.InstancedMesh(geos.paint[k], paintMat, ids.length);
    const trim = new THREE.InstancedMesh(geos.trim[k], trimMat, ids.length);
    paint.setColorAt(0, col.setRGB(1, 1, 1)); // makes the colour attribute; the update writes the colours in place
    for (const m of [paint, trim]) {
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = 0;
      m.renderOrder = ABOVE_POOLS;
      b.add(m);
    }
    (paint.instanceColor as THREE.InstancedBufferAttribute).setUsage(THREE.DynamicDrawUsage);
    const rgb = new Float32Array(ids.length * 3);
    ids.forEach((id, j) => {
      col.setHex(cars[id].color);
      rgb.set([col.r, col.g, col.b], j * 3);
    });
    batches.push({ ids, rgb, paint, trim });
  }
  const range = (a: THREE.BufferAttribute, n: number, stride: number): void => {
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * stride);
    a.needsUpdate = true;
  };
  b.every(() => {
    const cx = viewer.cam.x - b.frame.x;
    const cz = viewer.cam.z - b.frame.z;
    const cy = Math.max(0, viewer.cam.y - b.frame.y);
    if (Math.hypot(cx - lastX, cz - lastZ) < CAR_STEP_M && Math.abs(cy - lastY) < CAR_STEP_M) return;
    lastX = cx;
    lastZ = cz;
    lastY = cy;
    const reach = Math.min(CAR_CULL_MAX_M, CAR_CULL_M + cy);
    const r2 = reach * reach;
    for (const bt of batches) {
      const pm = bt.paint.instanceMatrix.array as Float32Array;
      const cl = (bt.paint.instanceColor as THREE.InstancedBufferAttribute).array as Float32Array;
      const tm = bt.trim.instanceMatrix.array as Float32Array;
      let n = 0;
      for (let j = 0; j < bt.ids.length; j++) {
        const i = bt.ids[j];
        const c = cars[i];
        const dx = c.x - cx;
        const dz = c.z - cz;
        const drawn = !gone[i] && dx * dx + dz * dz <= r2 && (c.y === undefined || cy > c.y + 0.5);
        const f = far[i];
        if (f) f.hidden = !drawn;
        if (!drawn) continue;
        yawMatrix(pm, n, c.x, c.y ?? 0, c.z, c.yaw, 1);
        tm.set(pm.subarray(n * 16, n * 16 + 16), n * 16);
        cl[n * 3] = bt.rgb[j * 3];
        cl[n * 3 + 1] = bt.rgb[j * 3 + 1];
        cl[n * 3 + 2] = bt.rgb[j * 3 + 2];
        n++;
      }
      bt.paint.count = bt.trim.count = n;
      bt.paint.visible = bt.trim.visible = n > 0; // (a lot out of reach costs no draw)
      if (!n) continue;
      range(bt.paint.instanceMatrix, n, 16);
      range(bt.trim.instanceMatrix, n, 16);
      range(bt.paint.instanceColor as THREE.InstancedBufferAttribute, n, 3);
    }
  });
}
