/**
 * The wheels of the car Lou drives: the front ones steer by the angle the driving model is steering with, all four roll with the
 * ground, and the rears stop dead while the handbrake is on (a locked wheel does not turn). The wheels are parts the car was
 * rebuilt with when he took it (carPool.ts openUpCar, vehicles.ts fitWheels); traffic keeps its baked, still ones.
 */
import * as THREE from 'three';
import type { PlayerDriving } from './driving';
import type { WheelRig } from './world/vehicles';

const TAU = Math.PI * 2;

export class DriveWheels {
  private cur: WheelRig | null = null;
  private frontRoll = 0;
  private rearRoll = 0;

  update(dt: number, driving: PlayerDriving): void {
    const rig = driving.active && driving.car ? ((driving.car.mesh.userData.wheelRig as WheelRig | undefined) ?? null) : null;
    if (rig !== this.cur) {
      if (this.cur) this.settle(this.cur);
      this.cur = rig;
      this.frontRoll = this.rearRoll = 0;
    }
    if (!rig) return;
    const d = driving.d;
    const dRoll = (d.forward / rig.radius) * dt;
    this.frontRoll = (this.frontRoll + dRoll) % TAU;
    // the handbrake locks the rears: they stop turning (and the car slides on them)
    if (!(d.handOn && Math.abs(d.forward) > 0.3)) this.rearRoll = (this.rearRoll + dRoll) % TAU;
    for (const w of rig.front) {
      w.rotation.y = d.wheelAngle;
      (w.children[0] as THREE.Object3D).rotation.x = this.frontRoll;
    }
    for (const w of rig.rear) (w.children[0] as THREE.Object3D).rotation.x = this.rearRoll;
  }

  /** He got out: the car stands with its wheels straight. */
  private settle(rig: WheelRig): void {
    for (const w of rig.front) w.rotation.y = 0;
  }
}
