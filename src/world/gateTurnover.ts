import * as THREE from 'three';
import { bakeGroup } from '../meshBake';
import { viewer, type WorldBuilder } from './builder';
import { mat } from './props';
import { looksUsable } from './usable';

/**
 * Gate turnovers at Terminal 1's first two gates. Between flights the ground crew works the parked jet: a baggage
 * train (tractor and three loaded carts) stands at the rear hold, then drives off to the sort while a fuel truck
 * pulls in behind the wing tip, takes its fuel and leaves; suitcases ride up the forward belt loader into the hold
 * all the while, and the vehicles' amber beacons flash. Everything runs from the clock (no state) and is hidden when
 * the camera is far from the apron. Every vehicle is one baked mesh (all parts share one roughness bucket), the
 * suitcases are one instanced mesh and so are the beacons: seven draw calls for both gates.
 */
export function buildGateTurnovers(b: WorldBuilder, gates: number[], noseZ: number): void {
  const beacon = new THREE.MeshStandardMaterial({ color: 0xffa000, emissive: 0xffa000, emissiveIntensity: 0.2, roughness: 0.5 });

  interface Mover {
    g: THREE.Group;
    x: number;
    z: number;
    /** Metres it drives away down the apron (+z) before it is gone. */
    run: number;
    period: number;
    offset: number;
    dwell: number;
    out: number;
    gone: number;
    /** Where its beacon sits on the vehicle. */
    bx: number;
    by: number;
    bz: number;
  }
  const movers: Mover[] = [];
  const belts: Array<{ x: number; phase: number }> = [];

  for (const [i, gx] of gates.entries()) {
    // baggage train: carts nearest the plane's rear hold, the tractor behind them (so it drives away forward)
    const train = baggageTrain();
    b.scene.add(train);
    movers.push({ g: train, x: gx + 5.5, z: noseZ + 21.6, run: 28, period: 52, offset: i * 26, dwell: 24, out: 9, gone: 8, bx: 0, by: 1.8, bz: 8.2 });

    // fuel truck: nose south, backs in behind the wing tip line and drives off forward
    const truck = fuelTruck();
    b.scene.add(truck);
    movers.push({ g: truck, x: gx - 10.2, z: noseZ + 23, run: 20, period: 64, offset: 20 + i * 27, dwell: 30, out: 8, gone: 10, bx: 0, by: 2.7, bz: 2.6 });

    // the usable check: the two vehicles at the spots they stand in (they drive off on the clock)
    looksUsable('vehicle', gx + 5.5, noseZ + 21.6);
    looksUsable('vehicle', gx - 10.2, noseZ + 23);

    belts.push({ x: gx + 2.2, phase: i * 0.17 });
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

  const centre = new THREE.Vector3((gates[0] + gates[gates.length - 1]) / 2, 0, noseZ + 18);
  const BELT_T = 7; // seconds for a suitcase to ride the belt
  const dummy = new THREE.Object3D();
  const hide = new THREE.Matrix4().makeScale(0, 0, 0);
  b.every((_dt, t) => {
    const near = viewer.cam.distanceToSquared(centre) < 230 * 230;
    beacon.emissiveIntensity = Math.sin(t * 8) > 0 ? 2.2 : 0.15;
    beaconMesh.visible = near;
    bagMesh.visible = near;
    if (!near) {
      for (const m of movers) m.g.visible = false;
      return;
    }
    for (const [k, m] of movers.entries()) {
      const p = slide(t + m.offset, m);
      m.g.visible = p < 0.995;
      if (m.g.visible) {
        m.g.position.set(m.x, 0, m.z + p * m.run);
        dummy.position.set(m.x + m.bx, m.by, m.z + p * m.run + m.bz);
        dummy.updateMatrix();
        beaconMesh.setMatrixAt(k, dummy.matrix);
      } else beaconMesh.setMatrixAt(k, hide);
    }
    beaconMesh.instanceMatrix.needsUpdate = true;
    dummy.rotation.set(0.32, 0, 0);
    let n = 0;
    for (const bl of belts) {
      for (let k = 0; k < PER_BELT; k++) {
        const u = (t / BELT_T + k / PER_BELT + bl.phase) % 1;
        // bottom end → top end along the belt (rise 2.3 m over 6.5 m), resting on its surface
        dummy.position.set(bl.x, 0.78 + u * 2.3, noseZ + 9.8 - u * 6.5);
        dummy.updateMatrix();
        bagMesh.setMatrixAt(n++, dummy.matrix);
      }
    }
    bagMesh.instanceMatrix.needsUpdate = true;
    dummy.rotation.set(0, 0, 0);
  });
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

/** Every vehicle part uses this roughness, so bakeGroup folds the whole vehicle into one mesh (colours go to vertices). */
const flat = (color: number): THREE.MeshStandardMaterial => mat(color, 0.6);

function part(g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number): void {
  const me = new THREE.Mesh(geo, m);
  me.position.set(x, y, z);
  g.add(me);
}

/** Three loaded carts (local z 0, 2.6, 5.2) and the tractor at z 7.9 pulling them south. */
function baggageTrain(): THREE.Group {
  const g = new THREE.Group();
  const deck = flat(0x5a6068);
  const cover = flat(0x2c6e46);
  const bagCol = [0xc8202e, 0x2d6fd8, 0x111216].map(flat);
  const tyre = flat(0x16171a);
  for (let c = 0; c < 3; c++) {
    const z = c * 2.6;
    part(g, new THREE.BoxGeometry(1.4, 0.3, 2.2), deck, 0, 0.55, z);
    part(g, new THREE.BoxGeometry(1.42, 0.08, 2.24), cover, 0, 1.25, z);
    for (const sd of [-1, 1]) part(g, new THREE.BoxGeometry(0.45, 0.4, 1.6), bagCol[(c + (sd > 0 ? 1 : 0)) % 3], sd * 0.35, 0.9, z);
    for (const wz of [-0.7, 0.7]) for (const sd of [-1, 1]) part(g, new THREE.CylinderGeometry(0.22, 0.22, 0.14, 8).rotateZ(Math.PI / 2), tyre, sd * 0.68, 0.22, z + wz);
    part(g, new THREE.BoxGeometry(0.08, 0.08, 0.5), tyre, 0, 0.45, z + 1.3);
  }
  part(g, new THREE.BoxGeometry(1.4, 1.0, 2.2), flat(0x2a6ad8), 0, 0.6, 7.9);
  part(g, new THREE.BoxGeometry(1.2, 0.6, 1.0), flat(0x2a2d33), 0, 1.35, 8.3);
  for (const sd of [-1, 1]) part(g, new THREE.CylinderGeometry(0.3, 0.3, 0.2, 8).rotateZ(Math.PI / 2), tyre, sd * 0.72, 0.3, 8.4);
  bakeGroup(g);
  g.visible = false;
  return g;
}

/** A refuelling truck centred on its group origin, cab at +z (it drives south). */
function fuelTruck(): THREE.Group {
  const g = new THREE.Group();
  const white = flat(0xf4f4f2);
  const red = flat(0xc8202e);
  const dark = flat(0x2a2d33);
  const tyre = flat(0x16171a);
  part(g, new THREE.BoxGeometry(2.3, 0.45, 7.2), dark, 0, 0.75, 0);
  part(g, new THREE.CylinderGeometry(1.0, 1.0, 4.8, 16).rotateX(Math.PI / 2), white, 0, 1.85, -0.8);
  part(g, new THREE.CylinderGeometry(1.03, 1.03, 0.7, 16).rotateX(Math.PI / 2), red, 0, 1.85, -2.2);
  part(g, new THREE.CylinderGeometry(1.03, 1.03, 0.7, 16).rotateX(Math.PI / 2), red, 0, 1.85, 0.6);
  part(g, new THREE.BoxGeometry(2.3, 1.55, 1.9), white, 0, 1.75, 2.85);
  part(g, new THREE.BoxGeometry(2.0, 0.7, 0.08), flat(0x1d2630), 0, 2.1, 3.83);
  for (const z of [-2.6, -0.4, 2.8]) for (const sd of [-1, 1]) part(g, new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12).rotateZ(Math.PI / 2), tyre, sd * 1.12, 0.5, z);
  bakeGroup(g);
  g.visible = false;
  return g;
}
