import * as THREE from 'three';
import { DeuceState, STRIP, TrafficCar } from './strip';

/*
 * The Deuce is a bus on a script (strip.ts runs its route and its stops). Lou can also take the wheel: this wraps a Deuce in
 * a car-system entry (the same mesh, the 'bus' drive spec), the route code lets go of it while he drives or leaves it, and when
 * he has been gone a while it goes back onto its route at the start of its lane, out of sight, the way ditched cars rejoin traffic.
 */

const wrappers = new WeakMap<DeuceState, TrafficCar>();

export function deuceCar(bus: DeuceState): TrafficCar {
  let tc = wrappers.get(bus);
  if (tc) return tc;
  tc = {
    mesh: bus.mesh,
    laneX: bus.laneX,
    dir: bus.dir,
    speed: 0,
    cruise: 0,
    halfLen: bus.halfLen,
    axis: 'z',
    parked: true,
    spec: 'bus',
    halfWidth: 1.3,
    label: 'Deuce bus',
    empty: true,
    homeLane: bus.laneX,
    // the driver's seat: front left of the lower deck
    seatAt: new THREE.Vector3(0.75, 1.5, 5.0),
    restore: (traffic) => {
      if (bus.rejoin) bus.rejoin();
      else {
        bus.driven = false;
        bus.swing = 0;
        bus.stopTimer = 0;
        bus.lastStop = NaN;
        bus.mesh.position.set(bus.laneX, 0, bus.dir === 1 ? STRIP.north + 10 : STRIP.south - 10);
        bus.mesh.rotation.set(0, bus.dir === 1 ? 0 : Math.PI, 0);
      }
      const i = traffic.indexOf(tc!);
      if (i >= 0) traffic.splice(i, 1);
    },
  };
  wrappers.set(bus, tc);
  return tc;
}
