import * as THREE from 'three';
import { spawnBaggageTrain, spawnBeltLoader, spawnCateringTruck, spawnFuelTruck } from './apron';
import { viewer, type WorldBuilder } from './builder';
import { type ScriptOpts, scripts } from './rig';
import type { TrafficCar } from './strip';

/**
 * Gate turnovers at Terminal 1's first two gates. Between flights the ground crew works the parked jet: a baggage
 * train (tug and three loaded carts) stands at the rear hold, then drives off to the sort while a fuel truck
 * pulls in behind the wing tip, takes its fuel and leaves; suitcases ride up the forward belt loader into the hold
 * all the while, and the vehicles' amber beacons flash. Everything runs from the clock (no state) and is hidden when
 * the camera is far from the apron. Every vehicle is a real one (apron.ts): until Lou takes one, this script stands it
 * where the clock says and hides it when it is out of sight; once he has it the script lets go, and when he has left it far
 * away it goes back to its rounds. The suitcases are one instanced mesh and so are the beacons.
 */
export function buildGateTurnovers(b: WorldBuilder, gates: number[], noseZ: number, terminal: { x0: number; x1: number; z0: number }): void {
  const beacon = new THREE.MeshStandardMaterial({ color: 0xffa000, emissive: 0xffa000, emissiveIntensity: 0.2, roughness: 0.5 });
  const centre = new THREE.Vector3((gates[0] + gates[gates.length - 1]) / 2, 0, noseZ + 18);
  const script: ScriptOpts = { home: centre, far: 260 };

  interface Mover {
    car: TrafficCar;
    x: number;
    z: number;
    yaw: number;
    /** Metres it drives away down the apron (+z) before it is gone. */
    run: number;
    period: number;
    offset: number;
    dwell: number;
    out: number;
    gone: number;
    /** Where its beacon sits on the vehicle (from its origin, in its own frame, nose toward +z). */
    bx: number;
    by: number;
    bz: number;
  }
  const movers: Mover[] = [];
  /** Vehicles that stay put between visits: the belt loaders and the catering truck. */
  const statics: Array<{ car: TrafficCar; x: number; z: number; yaw: number }> = [];
  const belts: Array<{ x: number; phase: number; car: TrafficCar }> = [];

  for (const [i, gx] of gates.entries()) {
    // baggage train: carts nearest the plane's rear hold, the tug behind them (so it drives away forward); the hitch is 7 m ahead of the carts' end
    const hz = noseZ + 21.6 + 7.05;
    const train = spawnBaggageTrain(b, gx + 5.5, hz, 0, script);
    movers.push({ car: train, x: gx + 5.5, z: hz, yaw: 0, run: 28, period: 52, offset: i * 26, dwell: 24, out: 9, gone: 8, bx: 0, by: 2.4, bz: 0.68 });

    // fuel truck: nose south, backs in behind the wing tip line and drives off forward
    const fz = noseZ + 23;
    const truck = spawnFuelTruck(b, gx - 10.2, fz, 0, script);
    movers.push({ car: truck, x: gx - 10.2, z: fz, yaw: 0, run: 20, period: 64, offset: 20 + i * 27, dwell: 30, out: 8, gone: 10, bx: 0, by: 2.82, bz: 3.2 });

    // the belt loader at the forward hold (its conveyor climbs toward the aircraft, which is north of it)
    const loader = spawnBeltLoader(b, gx + 2.2, noseZ + 8.6, Math.PI, script);
    statics.push({ car: loader, x: gx + 2.2, z: noseZ + 8.6, yaw: Math.PI });
    belts.push({ x: gx + 2.2, phase: i * 0.17, car: loader });

    // the catering truck at gate 1, its box raised to the door
    if (i === 0) {
      const cater = spawnCateringTruck(b, gx + 3.7, noseZ + 2.9, Math.PI, script);
      statics.push({ car: cater, x: gx + 3.7, z: noseZ + 2.9, yaw: Math.PI });
    }
  }

  // suitcases up the forward belt loaders (three per gate): one instanced mesh
  const PER_BELT = 3;
  const bagMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.3, 0.7), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), belts.length * PER_BELT);
  const cols = [0xc8202e, 0x2d6fd8, 0x111216].map((c) => new THREE.Color(c));
  for (let k = 0; k < bagMesh.count; k++) bagMesh.setColorAt(k, cols[k % 3]);
  bagMesh.frustumCulled = false;
  bagMesh.castShadow = true;
  b.scene.add(bagMesh);

  // the vehicles' beacons: one instanced mesh, one instance per vehicle
  const beaconMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.2, 0.25), beacon, movers.length);
  beaconMesh.frustumCulled = false;
  b.scene.add(beaconMesh);

  const BELT_T = 7; // seconds for a suitcase to ride the belt
  const dummy = new THREE.Object3D();
  const hide = new THREE.Matrix4().makeScale(0, 0, 0);
  b.every((_dt, t) => {
    // out on the apron and not behind the terminal: from the curb and the doors the building hides all of it
    const near = viewer.cam.distanceToSquared(centre) < 230 * 230 && !onLandside(viewer.cam, terminal);
    beacon.emissiveIntensity = Math.sin(t * 8) > 0 ? 2.2 : 0.15;
    beaconMesh.visible = near;
    bagMesh.visible = near;
    if (!near) {
      for (const m of movers) scripts.get(m.car)!.place(m.x, m.z, m.yaw, true);
      for (const s of statics) scripts.get(s.car)!.place(s.x, s.z, s.yaw, true);
      return;
    }
    for (const [k, m] of movers.entries()) {
      const sc = scripts.get(m.car)!;
      const p = slide(t + m.offset, m);
      const away = p >= 0.995;
      sc.place(m.x, m.z + p * m.run, m.yaw, away);
      if (away || sc.taken) beaconMesh.setMatrixAt(k, hide);
      else {
        dummy.position.set(m.x + m.bx, m.by, m.z + p * m.run + m.bz);
        dummy.updateMatrix();
        beaconMesh.setMatrixAt(k, dummy.matrix);
      }
    }
    beaconMesh.instanceMatrix.needsUpdate = true;
    for (const s of statics) scripts.get(s.car)!.place(s.x, s.z, s.yaw, false);
    dummy.rotation.set(0.32, 0, 0);
    let n = 0;
    for (const bl of belts) {
      const gone = scripts.get(bl.car)!.taken; // somebody drove the loader off: no suitcases ride a belt that is not there
      for (let k = 0; k < PER_BELT; k++) {
        const u = (t / BELT_T + k / PER_BELT + bl.phase) % 1;
        // bottom end → top end along the belt (rise 2.3 m over 6.5 m), resting on its surface
        dummy.position.set(bl.x, 0.78 + u * 2.3, noseZ + 9.8 - u * 6.5);
        dummy.updateMatrix();
        bagMesh.setMatrixAt(n++, gone ? hide : dummy.matrix);
      }
    }
    bagMesh.instanceMatrix.needsUpdate = true;
    dummy.rotation.set(0, 0, 0);
  });
}

/** The camera is on the street side of the terminal (north of its front wall, near its width): the building stands between it and the apron. */
export function onLandside(cam: THREE.Vector3, t: { x0: number; x1: number; z0: number }): boolean {
  return cam.z < t.z0 - 4 && cam.x > t.x0 - 15 && cam.x < t.x1 + 15;
}

/** 0 = parked, 1 = gone: dwell, accelerate away, out of sight, then back in decelerating. */
function slide(t: number, m: { period: number; dwell: number; out: number; gone: number }): number {
  const u = t % m.period;
  if (u < m.dwell) return 0;
  const a = u - m.dwell;
  if (a < m.out) return (a / m.out) ** 2;
  if (a < m.out + m.gone) return 1;
  const r = (a - m.out - m.gone) / (m.period - m.dwell - m.out - m.gone);
  return (1 - r) ** 2;
}
