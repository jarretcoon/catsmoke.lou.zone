/**
 * How a car moves when Lou drives it: one velocity vector in the world, a body that points somewhere else when the
 * tyres let go, and a soft body (roll, pitch) hung on springs. Arcade, but with weight: the car launches from a power
 * curve (hard off the line, easing toward its top speed), brakes and coasts like a car, steers by a wheel angle that
 * shrinks with speed, and keeps its grip until the cornering force passes what the tyres give. Past that, or with the
 * handbrake up, the rear lets go and the car slides: the velocity lags the nose, which is what shows as a drift.
 * driving.ts keeps the collisions, enter/exit and the abandoned cars; this file is only the physics.
 */
import type { CarKind } from './world/props';

export interface VehicleSpec {
  name: string;
  /** Top speed, m/s. */
  vmax: number;
  /** Acceleration from a standstill, m/s^2; it falls away toward `vmax`. */
  acc: number;
  /** Full-brake deceleration, m/s^2. */
  brake: number;
  /** Cornering force the tyres give before they slide, m/s^2 (1 g = 9.8). */
  grip: number;
  /** Front wheel lock at a standstill, radians. */
  steer: number;
  wheelbase: number;
  /** Mass in kg: who wins a crash. */
  mass: number;
  /** How far the body leans and dives (1 = a sedan). */
  lean: number;
  /** Reverse speed limit, m/s. */
  reverse: number;
  /** How the engine sounds, and the horn (audio.ts). */
  engine: EngineVoice;
  horn: HornVoice;
  /** A backup alarm beeps while it reverses. */
  backup?: boolean;
  /** A siren wails while Lou drives it. */
  siren?: boolean;
}

export type EngineVoice = 'car' | 'sport' | 'diesel' | 'electric' | 'tracked';
export type HornVoice = 'car' | 'sport' | 'air' | 'bus' | 'beep' | 'police' | 'deep';

const SPEC: Record<string, VehicleSpec> = {
  sedan: { name: 'sedan', vmax: 49, acc: 8.8, brake: 15, grip: 9.2, steer: 0.52, wheelbase: 2.8, mass: 1500, lean: 1, reverse: 9, engine: 'car', horn: 'car' },
  taxi: { name: 'taxi', vmax: 47, acc: 8, brake: 14.5, grip: 8.8, steer: 0.52, wheelbase: 2.8, mass: 1650, lean: 1.1, reverse: 9, engine: 'car', horn: 'car' },
  suv: { name: 'SUV', vmax: 46, acc: 7.4, brake: 14, grip: 8.3, steer: 0.5, wheelbase: 2.95, mass: 2100, lean: 1.35, reverse: 9, engine: 'car', horn: 'car' },
  sport: { name: 'sports car', vmax: 62, acc: 13, brake: 17, grip: 11.5, steer: 0.55, wheelbase: 2.6, mass: 1400, lean: 0.8, reverse: 9, engine: 'sport', horn: 'sport' },
  limo: { name: 'limo', vmax: 38, acc: 5, brake: 11, grip: 7.2, steer: 0.42, wheelbase: 4.4, mass: 2800, lean: 1.4, reverse: 8, engine: 'car', horn: 'car' },
  truck: { name: 'truck', vmax: 31, acc: 3.4, brake: 9.5, grip: 6.5, steer: 0.42, wheelbase: 5, mass: 6500, lean: 2, reverse: 7, engine: 'diesel', horn: 'air', backup: true },
  semi: { name: 'semi', vmax: 29, acc: 2.4, brake: 8.5, grip: 5.5, steer: 0.5, wheelbase: 6.6, mass: 22000, lean: 2.4, reverse: 5, engine: 'diesel', horn: 'air', backup: true },
  bus: { name: 'bus', vmax: 25, acc: 2.6, brake: 8, grip: 5, steer: 0.4, wheelbase: 6.2, mass: 14000, lean: 2.2, reverse: 5, engine: 'diesel', horn: 'bus', backup: true },
  cart: { name: 'cart', vmax: 7, acc: 2.2, brake: 6, grip: 4.5, steer: 0.6, wheelbase: 1.7, mass: 450, lean: 1.2, reverse: 3, engine: 'electric', horn: 'beep' },
  // the chase vehicles: the Metro cruiser is quicker than a sedan, the Animal Control van is an SUV; both wail a siren while Lou drives them
  cruiser: { name: 'Metro cruiser', vmax: 55, acc: 10.5, brake: 15.5, grip: 9.8, steer: 0.52, wheelbase: 2.9, mass: 1900, lean: 1.1, reverse: 9, engine: 'sport', horn: 'police', siren: true },
  animal: { name: 'Animal Control van', vmax: 46, acc: 7.4, brake: 14, grip: 8.3, steer: 0.5, wheelbase: 2.95, mass: 2400, lean: 1.35, reverse: 9, engine: 'car', horn: 'police', siren: true },
  // airport ground crew: baggage tug, belt loader (top 20 mph, tight turns)
  tug: { name: 'tug', vmax: 9, acc: 2.6, brake: 7, grip: 5.5, steer: 0.62, wheelbase: 1.9, mass: 2200, lean: 1.1, reverse: 4, engine: 'electric', horn: 'beep', backup: true },
  // excavators and crawler cranes: 8 mph on tracks, they turn on the spot more than a wheeled thing does
  tracked: { name: 'tracked machine', vmax: 3.8, acc: 1.5, brake: 5, grip: 7, steer: 0.95, wheelbase: 2.6, mass: 24000, lean: 0.4, reverse: 3, engine: 'tracked', horn: 'deep', backup: true },
};

/** The spec for a car in the traffic list: by its kind, or by its size for the ones that have none (the LED trucks). */
export function specOf(car: { kind?: CarKind | string; halfLen: number; spec?: string }): VehicleSpec {
  if (car.spec && SPEC[car.spec]) return SPEC[car.spec];
  if (car.kind && SPEC[car.kind]) return SPEC[car.kind];
  if (car.halfLen > 7) return SPEC.bus;
  if (car.halfLen > 4) return SPEC.truck;
  if (car.halfLen > 3.6) return SPEC.limo;
  if (car.halfLen < 2.5) return SPEC.sport;
  return SPEC.sedan;
}

/** Mass in kg of anything with a half length (for the other cars in a crash). */
export function massOf(car: { kind?: CarKind | string; halfLen: number; spec?: string }): number {
  return specOf(car).mass;
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export interface DriveControls {
  throttle: number; // -1..1
  steer: number; // -1..1, positive = left
  handbrake: boolean;
}

export class Drivetrain {
  /** World velocity, m/s. */
  vx = 0;
  vz = 0;
  /** Where the nose points (0 = +z, growing toward +x = turning left). */
  heading = 0;
  /** Steering-driven yaw rate and the extra spin a crash leaves, rad/s. */
  yawRate = 0;
  spin = 0;
  steerPos = 0;
  /** Speed along the nose (negative in reverse): the number on the dash. */
  forward = 0;
  /** Sideways speed relative to the nose: what a drift is. */
  lateral = 0;
  /** Slip angle between where the car points and where it goes, radians (+ = going toward the left of the nose). */
  slip = 0;
  /** 0..1 how hard the tyres are scrubbing the road (smoke and marks), and which way the rear swings. */
  skid = 0;
  /** Engine: 0..1 revs inside the current gear, the gear, and the load (0 coasting .. 1 flat out). */
  rpm = 0;
  gear = 1;
  load = 0;
  /** Smoothed longitudinal and lateral acceleration, m/s^2 (lateral + = toward the left). */
  aLong = 0;
  aLat = 0;
  /** The body on its springs: pitch (+ = nose down) and roll (+ = leaning right), radians. */
  pitch = 0;
  roll = 0;
  private pitchV = 0;
  private rollV = 0;
  private gearTarget = 0;

  reset(heading: number, speed: number): void {
    this.heading = heading;
    this.vx = Math.sin(heading) * speed;
    this.vz = Math.cos(heading) * speed;
    this.yawRate = 0;
    this.spin = 0;
    this.steerPos = 0;
    this.forward = speed;
    this.lateral = 0;
    this.slip = 0;
    this.skid = 0;
    this.aLong = 0;
    this.aLat = 0;
    this.pitch = 0;
    this.roll = 0;
    this.pitchV = 0;
    this.rollV = 0;
    this.rpm = 0.2;
    this.gear = 1;
    this.load = 0;
  }

  /** A shove from a crash: speed change and spin, plus a jolt through the springs. */
  jolt(dvx: number, dvz: number, dspin: number, hard = 0): void {
    this.vx += dvx;
    this.vz += dvz;
    this.spin = clamp(this.spin + dspin, -3.2, 3.2);
    this.pitchV += hard * 0.5;
    this.rollV += (Math.random() - 0.5) * hard * 0.6;
  }

  step(spec: VehicleSpec, input: DriveControls, dt: number): void {
    const hand = input.handbrake;
    const th = input.throttle;
    // steering wheel: winds on quickly, comes back quicker
    const want = clamp(input.steer, -1, 1);
    const rate = Math.abs(want) > Math.abs(this.steerPos) ? 6.5 : 10;
    this.steerPos += clamp(want - this.steerPos, -rate * dt, rate * dt);

    // the nose turns: wheel angle shrinks with speed, then the tyres cap it
    const vF0 = this.vx * Math.sin(this.heading) + this.vz * Math.cos(this.heading);
    const delta = (this.steerPos * spec.steer) / (1 + (vF0 / 22) ** 2);
    let wTarget = (vF0 / spec.wheelbase) * Math.tan(delta);
    const brakeLoad = Math.min(1, Math.abs(this.aLong) / spec.brake);
    const gripNow = spec.grip * (hand && Math.abs(vF0) > 3 ? 0.35 : 1) * (1 - 0.3 * brakeLoad);
    if (hand && Math.abs(vF0) > 3) {
      wTarget = clamp(wTarget * 1.4, -1.9, 1.9); // the locked rears let the tail come round
    } else {
      const wMax = (1.25 * gripNow) / Math.max(Math.abs(vF0), 2.5);
      wTarget = clamp(wTarget, -wMax, wMax);
    }
    this.yawRate += (wTarget - this.yawRate) * Math.min(1, dt * 9);
    this.spin *= Math.exp(-2.4 * dt);
    this.heading += (this.yawRate + this.spin) * dt;

    // velocity in the body frame after the turn: forward and left of the nose
    const sn = Math.sin(this.heading);
    const cs = Math.cos(this.heading);
    let vF = this.vx * sn + this.vz * cs;
    let vL = this.vx * cs - this.vz * sn;

    // engine and brakes along the nose
    let aL = 0;
    if (th > 0 && vF > -0.5) {
      aL = spec.acc * th * Math.max(0, 1 - Math.pow(Math.max(0, vF) / spec.vmax, 2));
    } else if (th > 0) {
      aL = spec.brake * 0.9; // gas while rolling backward: the brakes stop it first
    } else if (th < 0 && vF > 0.5) {
      aL = -spec.brake * -th;
    } else if (th < 0) {
      aL = vF > -spec.reverse ? 4.2 * th : 0;
    }
    const resist = 0.4 + 0.0006 * vF * vF + (th === 0 ? 1 : 0);
    if (vF > 0) aL -= resist;
    else if (vF < 0) aL += resist * 0.6;
    if (vF > spec.vmax) aL -= (vF - spec.vmax) * 2;
    if (hand && Math.abs(vF) > 0.5) aL -= Math.sign(vF) * 7;
    const nvF = vF + aL * dt;
    if (th === 0 && vF * nvF < 0) vF = 0;
    else if (th < 0 && vF > 0.5 && nvF < 0) vF = 0; // brakes stop at zero; reverse takes over next step
    else vF = nvF;

    // tyres: pull the sideways speed back to zero, as hard as they can
    const fr = gripNow * dt;
    const dv = clamp(vL, -fr, fr);
    vL -= dv;
    // a slide scrubs speed
    vF *= 1 - Math.min(0.5, Math.abs(vL) * 0.012) * dt * 4;

    this.vx = sn * vF + cs * vL;
    this.vz = cs * vF - sn * vL;
    this.slip = Math.abs(vF) + Math.abs(vL) > 2 ? Math.atan2(vL, Math.abs(vF) + 0.001) * Math.sign(vF || 1) : 0;
    const accLong = (vF - this.forward) / Math.max(dt, 1e-4);
    this.forward = vF;
    this.lateral = vL;
    this.aLong += (accLong - this.aLong) * Math.min(1, dt * 9);
    this.aLat += ((this.yawRate + this.spin) * vF - this.aLat) * Math.min(1, dt * 9);

    // smoke and marks: sliding sideways, the handbrake, a launch that spins the wheels
    let skid = clamp((Math.abs(vL) - 1.4) / 5, 0, 1);
    if (hand && Math.abs(vF) > 5) skid = Math.max(skid, 0.75);
    if (spec.name === 'sports car' && th > 0.9 && vF > 0 && vF < 6) skid = Math.max(skid, 0.45);
    if (th < 0 && vF > 12 && this.aLong < -spec.brake * 0.92) skid = Math.max(skid, 0.3);
    this.skid += (skid - this.skid) * Math.min(1, dt * 14);

    // body on its springs: leans out of a turn, dives under the brakes, squats on the throttle
    const rollT = clamp(this.aLat * 0.0075 * spec.lean, -0.09, 0.09);
    const pitchT = clamp(-this.aLong * 0.0034 * spec.lean, -0.07, 0.07);
    this.rollV += (80 * (rollT - this.roll) - 9 * this.rollV) * dt;
    this.roll += this.rollV * dt;
    this.pitchV += (80 * (pitchT - this.pitch) - 9 * this.pitchV) * dt;
    this.pitch += this.pitchV * dt;

    // engine note: gears by speed, revs inside the gear
    const cuts = [0.16, 0.32, 0.52, 0.74, 1.01];
    const f = Math.max(0, vF) / spec.vmax;
    let g = 0;
    while (g < cuts.length - 1 && f > cuts[g]) g++;
    const low = g === 0 ? 0 : cuts[g - 1] * 0.62;
    const target = clamp((f - low) / (cuts[g] - low), 0, 1);
    this.gear = g + 1;
    this.gearTarget = target;
    this.rpm += (target - this.rpm) * Math.min(1, dt * (target < this.rpm ? 16 : 9));
    this.load += ((th > 0 ? 0.35 + 0.65 * th : th < 0 ? 0 : 0.1) - this.load) * Math.min(1, dt * 6);
  }
}
