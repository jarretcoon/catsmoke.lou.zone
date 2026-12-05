import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { looksUsable } from './usable';

/*
 * A glass lift for one skybridge tower: a cab that runs between the pavement and the bridge landing, with a [G] board
 * at each end (two 'elevator' rideables, the same pattern as the Eiffel Tower and the BLVD rooftop lift).
 *
 * One call per tower. The caller draws the tower itself (the glass shell, the posts, the roof) and leaves its middle
 * empty of any cab of its own: this builds the cab that moves. It also registers the tower with the usable check
 * (`looksUsable('escalator', x, z)`), so a caller replaces its own `looksUsable` for that tower with this call and
 * keeps none. The check pairs the lift with that entry when the ground boarding point is within 3 m of (x, z).
 *
 *   skybridgeLift(b, {
 *     id: 'tropicana-skybridge-e-s',        // unique; the rideables are `${id}-up` and `${id}-down`
 *     name: 'Tropicana Skybridge Glass Lift',
 *     x: 18.9, z: 459.7,                    // the tower's centre: the cab runs up its middle
 *     deckY: 7.0,                           // the landing's walking surface (the top of its deck)
 *     groundAt: [17.0, 459.7],              // walkable pavement beside the tower: board here, step off here
 *     deckAt: [21.6, 459.7],                // on the landing, clear of the tower: board here, step off here
 *   });
 *
 * Both points are world metres. Lou rides up in about two seconds and cannot hop off between the floors.
 */
export interface SkybridgeLiftSpec {
  id: string;
  name: string;
  x: number;
  z: number;
  /** The pavement's height (default 0). */
  groundY?: number;
  deckY: number;
  groundAt: [number, number];
  deckAt: [number, number];
}

const CAB_W = 1.7;
const CAB_H = 2.3;
const SPEED = 3.5; // m/s

let cabGeo: THREE.BoxGeometry | null = null;
let cabMat: THREE.MeshStandardMaterial | null = null;

export function skybridgeLift(b: WorldBuilder, s: SkybridgeLiftSpec): void {
  const g0 = s.groundY ?? 0;
  const top = s.deckY;
  cabGeo ??= new THREE.BoxGeometry(CAB_W, CAB_H, CAB_W);
  cabMat ??= new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 0.35, roughness: 0.3, transparent: true, opacity: 0.5 });
  let cabY = g0; // the cab's floor
  let target = g0;
  const cab = new THREE.Mesh(cabGeo, cabMat);
  cab.position.set(s.x, cabY + CAB_H / 2, s.z);
  b.scene.add(cab);
  b.every((dt) => {
    if (cabY === target) return;
    cabY += Math.sign(target - cabY) * Math.min(Math.abs(target - cabY), dt * SPEED);
    cab.position.y = cabY + CAB_H / 2;
  });
  looksUsable('escalator', s.x, s.z);

  const facing = Math.atan2(s.groundAt[0] - s.x, s.groundAt[1] - s.z); // out toward the street, as he steps in
  const seat = (out: THREE.Vector3) => out.set(s.x, cabY + 0.05, s.z);
  const moving = () => cabY > g0 + 0.3 && cabY < top - 0.3;
  b.rideables.push(
    {
      id: `${s.id}-up`,
      kind: 'elevator',
      label: s.name,
      boardRadius: 2.6,
      boardPoint: (out) => out.set(s.groundAt[0], g0, s.groundAt[1]),
      seat,
      yaw: () => facing,
      exitPoint: (out) => (cabY > top - 1 ? out.set(s.deckAt[0], top + 0.1, s.deckAt[1]) : out.set(s.groundAt[0], g0 + 0.2, s.groundAt[1])),
      canBoard: () => ({ ok: true }),
      canExit: () => (moving() ? { ok: false, reason: 'Wait for the lift to stop.' } : { ok: true }),
      onBoard: () => {
        cabY = g0;
        target = top;
        cab.position.y = cabY + CAB_H / 2;
      },
      onExit: () => {
        target = g0; // the empty cab goes back down to the foot, so the next rider boards it there
      },
      wantsExit: () => Math.abs(cabY - top) < 0.05,
      boardPrompt: `Press [G] — ${s.name} up to the skybridge`,
      ridingPrompt: 'Going up to the skybridge…',
    },
    {
      id: `${s.id}-down`,
      kind: 'elevator',
      label: s.name,
      boardRadius: 2.4,
      boardPoint: (out) => out.set(s.deckAt[0], top, s.deckAt[1]),
      seat,
      yaw: () => facing,
      exitPoint: (out) => (cabY < g0 + 1 ? out.set(s.groundAt[0], g0 + 0.2, s.groundAt[1]) : out.set(s.deckAt[0], top + 0.1, s.deckAt[1])),
      canBoard: () => ({ ok: true }),
      canExit: () => (moving() ? { ok: false, reason: 'Wait for the lift to stop.' } : { ok: true }),
      onBoard: () => {
        cabY = top;
        target = g0;
        cab.position.y = cabY + CAB_H / 2;
      },
      onExit: () => {
        target = g0;
      },
      wantsExit: () => Math.abs(cabY - g0) < 0.05,
      boardPrompt: `Press [G] — ${s.name} down to the street`,
      ridingPrompt: 'Going down…',
    }
  );
}
