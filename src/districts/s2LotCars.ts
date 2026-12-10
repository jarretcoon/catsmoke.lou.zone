// S2 parked cars, the building half (s2LotCarSelect.ts chooses the stalls): the game's own car kit (westKit.ts getCarGeos: the shaped sedan, SUV and cargo van of the Strip's traffic), a few
// hundred to a thousand of them, so they are three instanced bodies in two draws each (paint tinted per car, and the dark glass, tyres and bumpers), and only the cars within CAR_CULL_M of
// the camera are written into the buffers (the camera moved 12 m since the last time: a car park of a thousand cars costs a loop of a thousand distances, not a thousand drawn bodies).
// Each car is a solid box for Lou (a car he cannot walk through; he can jump on one). They are scenery cars like the district's lane cars (world/districtLife.ts): they cannot be driven
// away from a district yet (a stolen car is a full car in world coordinates, and a district is drawn in its own local ones).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { carPaintMaterial } from '../world/carPaint';
import { viewer } from '../world/builder';
import { yawMatrix } from '../world/lifeMath.ts';
import { getCarGeos } from '../world/westKit';
import { carCorners, KIND_LEN_M, KIND_WID_M } from './s2LotCarSelect.ts';
import type { LotCar } from './s2LotCarSelect.ts';

/** Cars farther than this from the camera are not drawn (a parked car is 14 pixels at 200 m), and the radius grows with the height of the camera over the ground (an aerial sees the whole lot), up to CAR_CULL_MAX_M. */
export const CAR_CULL_M = 200;
export const CAR_CULL_MAX_M = 560;
/** The camera has to move this far before the near cars are chosen again. */
export const CAR_STEP_M = 12;
export const CAR_H_M = 1.45;

export function plantLotCars(b: DistrictBuilder, cars: readonly LotCar[]): void {
  if (!cars.length) return;
  const geos = getCarGeos();
  const paintMat = b.res.material(carPaintMaterial({ color: 0xffffff, roughness: 0.36, metalness: 0.45 }));
  const trimMat = b.res.material(new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.72, metalness: 0.15 }));
  const col = new THREE.Color();
  const kinds = [0, 1, 2].map((k) => cars.filter((c) => c.kind === k));
  interface Batch {
    cars: readonly LotCar[];
    rgb: Float32Array;
    paint: THREE.InstancedMesh;
    trim: THREE.InstancedMesh;
  }
  const batches: Batch[] = [];
  kinds.forEach((list, k) => {
    if (!list.length) return;
    b.res.shared(geos.paint[k]);
    b.res.shared(geos.trim[k]);
    const paint = new THREE.InstancedMesh(geos.paint[k], paintMat, list.length);
    const trim = new THREE.InstancedMesh(geos.trim[k], trimMat, list.length);
    paint.setColorAt(0, col.setRGB(1, 1, 1)); // makes the colour attribute; the update writes the colours in place
    for (const m of [paint, trim]) {
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = 0;
      b.add(m);
    }
    (paint.instanceColor as THREE.InstancedBufferAttribute).setUsage(THREE.DynamicDrawUsage);
    const rgb = new Float32Array(list.length * 3);
    list.forEach((c, i) => {
      col.setHex(c.color);
      rgb.set([col.r, col.g, col.b], i * 3);
    });
    batches.push({ cars: list, rgb, paint, trim });
  });
  // a solid box for each: the corners of the car's own box, so a car parked square or slightly turned fills what it should
  for (const c of cars) {
    const q = carCorners(c.x, c.z, c.yaw, KIND_LEN_M[c.kind], KIND_WID_M[c.kind]);
    b.collider(Math.min(...q.map((p) => p[0])), Math.max(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[1])), 0, CAR_H_M, true);
  }
  const range = (a: THREE.BufferAttribute, n: number, stride: number): void => {
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * stride);
    a.needsUpdate = true;
  };
  let lastX = Infinity;
  let lastZ = Infinity;
  let lastY = Infinity;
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
      for (let i = 0; i < bt.cars.length; i++) {
        const c = bt.cars[i];
        const dx = c.x - cx;
        const dz = c.z - cz;
        if (dx * dx + dz * dz > r2) continue;
        yawMatrix(pm, n, c.x, 0, c.z, c.yaw, 1);
        tm.set(pm.subarray(n * 16, n * 16 + 16), n * 16);
        cl[n * 3] = bt.rgb[i * 3];
        cl[n * 3 + 1] = bt.rgb[i * 3 + 1];
        cl[n * 3 + 2] = bt.rgb[i * 3 + 2];
        n++;
      }
      bt.paint.count = bt.trim.count = n;
      range(bt.paint.instanceMatrix, n, 16);
      range(bt.trim.instanceMatrix, n, 16);
      range(bt.paint.instanceColor as THREE.InstancedBufferAttribute, n, 3);
    }
  });
}
