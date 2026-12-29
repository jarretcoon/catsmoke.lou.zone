/**
 * How a car moves when Lou drives it: one velocity vector in the world, a body that points somewhere else when the
 * tyres let go, and a soft body (roll, pitch) hung on springs. Arcade, but tight: the car launches from a power curve,
 * brakes hard with a clear stop and engine-brakes the moment he lifts, and steers by a wheel angle that shrinks with speed.
 * The tyres hold: the nose is never allowed to turn faster than the tyres can follow, so a corner is a clean arc with no
 * float, however long the key is held. The rear lets go only with the handbrake (or a crash): then the tail comes round to
 * a slip angle, the car slides, and the moment the handbrake is let go the tyres bite and straighten it.
 * driving.ts keeps the collisions, enter/exit and the abandoned cars; this file is only the physics.
 *
 * Every number that sets the feel is in SPEC (per class) and FEEL (all classes), nowhere else. Distances in the notes
 * are miles, mph and feet; the numbers are m and m/s as everything else in the game. scripts/unit.mjs runs each class
 * through a stop and a full-lock circle and fails if the 60 to 0 distance or the turn radius leaves its window.
 */
import type { CarKind } from './world/props';

export interface VehicleSpec {
  name: string;
  /** Top speed, m/s. */
  vmax: number;
  /** Acceleration from a standstill, m/s^2; it falls away toward `vmax`. */
  acc: number;
  /** Full-brake deceleration, m/s^2 (1 g = 9.8). */
  brake: number;
  /** Cornering force the tyres give before they let go, m/s^2 (1 g = 9.8). */
  grip: number;
  /** Front wheel lock at a standstill, radians: the tightest circle is wheelbase / tan(steer). */
  steer: number;
  wheelbase: number;
  /** Mass in kg: who wins a crash. */
  mass: number;
  /** How far the body leans and dives (1 = a sedan); negative leans into a turn instead of out of it (a motorcycle). */
  lean: number;
  /** The most the body may roll, radians (0.09 unless it says otherwise: a motorcycle leans much further). */
  rollMax?: number;
  /** Reverse speed limit, m/s. */
  reverse: number;
  /** How the engine sounds, and the horn (audio.ts). */
  engine: EngineVoice;
  horn: HornVoice;
  /** A backup alarm beeps while it reverses. */
  backup?: boolean;
  /** It has thrusters: Space takes it off the ground where there is air to fly in (realMap/airSpace.ts). */
  hover?: boolean;
  /** A siren wails while Lou drives it. */
  siren?: boolean;
  /** It has a water cannon (crashes.ts). */
  water?: boolean;
  /** How the push falls away toward `vmax`: acc * (1 - (v / vmax) ^ accPow). 2 for a car; 3 for the heavy ones, which keep pulling longer. */
  accPow: number;
  /** The speed at which the wheel lock has halved, m/s: steering fades with speed. */
  fadeV: number;
  /** How fast the wheel winds on at a standstill, and how fast it comes back or crosses over (full lock per second). */
  steerOn: number;
  steerOff: number;
  /** Handbrake: the tail swings round at up to this rate (rad/s) until the car is this far sideways (rad), the rear keeps this share of its grip, and the brake drags this hard (m/s^2). */
  hbYaw: number;
  hbSlip: number;
  hbGrip: number;
  hbBrake: number;
}

export type EngineVoice = 'car' | 'sport' | 'diesel' | 'electric' | 'tracked';
export type HornVoice = 'car' | 'sport' | 'air' | 'bus' | 'beep' | 'police' | 'deep';

/** What every class shares unless it says otherwise (SPEC below spreads one of these in and overrides). */
export const FEEL = {
  /** The wheel winds on slower as speed grows: this is the speed (m/s) at which that rate has halved twice over (1 / (1 + (v / x)^2)). */
  windFade: 28,
  /** How fast the nose follows the wheel, 1/s (a time constant of 1/16 s: about four frames). */
  yawGain: 16,
  /** The tyres swing the nose back toward the way the car is going, 1/s per radian of slip (only when the handbrake is off). */
  align: 6,
  /** How long a sideways speed lasts while the tyres hold, s (small: a corner is an arc, not a skate). */
  slipTau: 0.03,
  /** The brake pedal: 0 to full in about five frames, off a little quicker (1/s). */
  brakeOn: 14,
  brakeOff: 22,
  /** Engine braking when he lifts off the gas, m/s^2 (before air and rolling drag): lifting off slows the car at once. */
  coast: 2.8,
  /** The nose may turn at most this share of what the tyres can follow, so a held key never builds a slide. */
  capShare: 0.97,
};

const CAR_FEEL = { accPow: 2, fadeV: 16, steerOn: 12, steerOff: 17, hbYaw: 3, hbSlip: 0.9, hbGrip: 0.3, hbBrake: 2.5 };
const BIG_FEEL = { accPow: 3, fadeV: 14, steerOn: 8, steerOff: 12, hbYaw: 1.5, hbSlip: 0.6, hbGrip: 0.35, hbBrake: 2.5 };
const SLOW_FEEL = { accPow: 2, fadeV: 8, steerOn: 10, steerOff: 14, hbYaw: 2, hbSlip: 0.7, hbGrip: 0.4, hbBrake: 3.5 };

// Brake and grip are in m/s^2 (the g in the note); the 60 to 0 stops and circles in the notes come out of scripts/unit.mjs.
const SPEC: Record<string, VehicleSpec> = {
  // 110 mph, 1.5 g tyres, 1.4 g brakes: a 60 to 0 stop in about 90 feet, 19 feet round at walking pace
  sedan: { ...CAR_FEEL, name: 'sedan', vmax: 49, acc: 8.8, brake: 13.5, grip: 15, steer: 0.47, wheelbase: 2.8, mass: 1500, lean: 1, reverse: 9, engine: 'car', horn: 'car' },
  taxi: { ...CAR_FEEL, name: 'taxi', vmax: 47, acc: 8, brake: 13, grip: 14.5, steer: 0.47, wheelbase: 2.8, mass: 1650, lean: 1.1, reverse: 9, engine: 'car', horn: 'car' },
  suv: { ...CAR_FEEL, name: 'SUV', vmax: 46, acc: 7.4, brake: 12.5, grip: 13.5, steer: 0.46, wheelbase: 2.95, mass: 2100, lean: 1.35, reverse: 9, hbSlip: 0.75, engine: 'car', horn: 'car' },
  sport: { ...CAR_FEEL, name: 'sports car', vmax: 62, acc: 13, brake: 16, grip: 17.5, steer: 0.45, wheelbase: 2.6, mass: 1400, lean: 0.8, reverse: 9, fadeV: 18, hbYaw: 2.8, engine: 'sport', horn: 'sport' },
  // the Shelby museum's: a roadster with far too much engine that steps out on the handbrake, a racer that sticks, a fastback with a heavy nose
  cobra: { ...CAR_FEEL, name: 'Cobra', vmax: 66, acc: 15, brake: 14, grip: 16, steer: 0.46, wheelbase: 2.29, mass: 1150, lean: 1, reverse: 9, fadeV: 18, hbYaw: 3.3, hbSlip: 1, engine: 'sport', horn: 'sport' },
  gt40: { ...CAR_FEEL, name: 'GT40', vmax: 74, acc: 14.5, brake: 17, grip: 19, steer: 0.44, wheelbase: 2.41, mass: 1050, lean: 0.5, reverse: 8, fadeV: 22, hbYaw: 2.5, engine: 'sport', horn: 'sport' },
  gt500: { ...CAR_FEEL, name: 'GT500', vmax: 58, acc: 11.5, brake: 12.5, grip: 14.5, steer: 0.45, wheelbase: 2.74, mass: 1550, lean: 1.3, reverse: 9, fadeV: 17, hbYaw: 3, engine: 'sport', horn: 'sport' },
  // the new Tesla Roadster: 0 to 60 in a second and 230 mph on paper; here as much of that as the streets can take. It flies (Space)
  roadster: { ...CAR_FEEL, name: 'Roadster', vmax: 84, acc: 24, brake: 19, grip: 21, steer: 0.45, wheelbase: 2.83, mass: 1450, lean: 0.4, reverse: 10, fadeV: 21, hbYaw: 2.8, hover: true, engine: 'electric', horn: 'sport' },
  // a cargo van: an SUV's brakes and grip, a longer wheelbase and a heavier, taller body
  van: { ...CAR_FEEL, name: 'van', vmax: 44, acc: 6.4, brake: 11.5, grip: 12.5, steer: 0.46, wheelbase: 3.4, mass: 2900, lean: 1.7, reverse: 8, hbSlip: 0.7, engine: 'car', horn: 'car' },
  // a full-size crew-cab pickup: an SUV's grip, more weight, a longer wheelbase
  pickup: { ...CAR_FEEL, name: 'pickup', vmax: 45, acc: 7, brake: 12.5, grip: 13.5, steer: 0.46, wheelbase: 3.7, mass: 2600, lean: 1.5, reverse: 9, hbSlip: 0.75, engine: 'car', horn: 'car' },
  // a cruiser motorcycle: light, quick, brakes at 1.1 g, steers tightly and leans into the turn (about 14 degrees at the most)
  moto: { ...CAR_FEEL, name: 'motorcycle', vmax: 50, acc: 10, brake: 11, grip: 13, steer: 0.45, wheelbase: 1.6, mass: 330, lean: -3.2, rollMax: 0.25, reverse: 3, hbSlip: 0.8, engine: 'sport', horn: 'beep' },
  limo: { ...CAR_FEEL, name: 'limo', vmax: 38, acc: 5, brake: 11, grip: 11.5, steer: 0.5, wheelbase: 4.4, mass: 2800, lean: 1.4, reverse: 8, steerOn: 10, hbYaw: 2, hbSlip: 0.65, engine: 'car', horn: 'car' },
  // the chase vehicles: the Metro cruiser is quicker than a sedan, the Animal Control van is an SUV; both wail a siren while Lou drives them
  cruiser: { ...CAR_FEEL, name: 'Metro cruiser', vmax: 55, acc: 10.5, brake: 15, grip: 16, steer: 0.46, wheelbase: 2.9, mass: 1900, lean: 1.1, reverse: 9, engine: 'sport', horn: 'police', siren: true },
  animal: { ...CAR_FEEL, name: 'Animal Control van', vmax: 46, acc: 7.4, brake: 12.5, grip: 13.5, steer: 0.46, wheelbase: 2.95, mass: 2400, lean: 1.35, reverse: 9, hbSlip: 0.75, engine: 'car', horn: 'police', siren: true },
  // the fire engine: 20 tons with 500 horses, quicker than it looks; the ambulance: a van with a tall box behind it. Both wail while Lou drives them
  engine: { ...BIG_FEEL, name: 'fire engine', vmax: 33, acc: 4.4, brake: 8.5, grip: 9, steer: 0.52, wheelbase: 4.4, mass: 19000, lean: 1.8, reverse: 6, engine: 'diesel', horn: 'air', backup: true, siren: true, water: true },
  ambulance: { ...CAR_FEEL, name: 'ambulance', vmax: 42, acc: 6.6, brake: 11, grip: 11.5, steer: 0.47, wheelbase: 4.1, mass: 4900, lean: 2, reverse: 8, hbSlip: 0.65, engine: 'diesel', horn: 'police', siren: true },
  // a box truck: 31 m/s is 69 mph; it brakes at 0.8 g and turns on a 30 foot radius
  truck: { ...BIG_FEEL, name: 'truck', vmax: 31, acc: 4, brake: 8.5, grip: 9.5, steer: 0.5, wheelbase: 5, mass: 6500, lean: 2, reverse: 7, engine: 'diesel', horn: 'air', backup: true },
  // a tractor with a trailer: the longest stop and the widest circle (40 feet)
  semi: { ...BIG_FEEL, name: 'semi', vmax: 29, acc: 2.8, brake: 7, grip: 8, steer: 0.5, wheelbase: 6.6, mass: 22000, lean: 2.4, reverse: 5, steerOn: 7, steerOff: 11, engine: 'diesel', horn: 'air', backup: true },
  bus: { ...BIG_FEEL, name: 'bus', vmax: 25, acc: 3, brake: 7.5, grip: 8, steer: 0.46, wheelbase: 6.2, mass: 14000, lean: 2.2, reverse: 5, steerOn: 7, steerOff: 11, engine: 'diesel', horn: 'bus', backup: true },
  cart: { ...SLOW_FEEL, name: 'cart', vmax: 7, acc: 2.2, brake: 6, grip: 6, steer: 0.6, wheelbase: 1.7, mass: 450, lean: 1.2, reverse: 3, engine: 'electric', horn: 'beep' },
  // airport ground crew: baggage tug, belt loader (top 20 mph, tight turns)
  tug: { ...SLOW_FEEL, name: 'tug', vmax: 9, acc: 2.6, brake: 7, grip: 6.5, steer: 0.62, wheelbase: 1.9, mass: 2200, lean: 1.1, reverse: 4, engine: 'electric', horn: 'beep', backup: true },
  // excavators and crawler cranes: 8 mph on tracks, they turn on the spot more than a wheeled thing does
  tracked: { ...SLOW_FEEL, name: 'tracked machine', vmax: 3.8, acc: 1.5, brake: 5, grip: 7, steer: 0.95, wheelbase: 2.6, mass: 24000, lean: 0.4, reverse: 3, fadeV: 6, hbYaw: 1, hbSlip: 0.3, engine: 'tracked', horn: 'deep', backup: true },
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

/** The horn of a car in the traffic: its own, or a bus's or a cab's where the slot has no car behind it (the Deuce, a cab that was sent for). */
export function hornOf(car: Parameters<typeof specOf>[0] | undefined, bus: boolean): VehicleSpec['horn'] {
  return (car ? specOf(car) : bus ? SPEC.bus : SPEC.sedan).horn;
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

/**
 * Keys to pedals: W and S (or the pad's triggers, which arrive as the same two keys) can be down together, and then
 * the one that works against the car's motion wins: rolling forward, S is the brake whatever W says; rolling backward, W is.
 * (A plain "W minus S" gave zero throttle for the two together, so a brake tap with the gas still held did almost nothing.)
 */
export function pedals(gas: boolean, brake: boolean, forward: number): number {
  if (gas && brake) return forward > 0.5 ? -1 : forward < -0.5 ? 1 : 0;
  return (gas ? 1 : 0) - (brake ? 1 : 0);
}

/**
 * A and D (or the two arrows) down together: the one pressed last steers, so a quick change of direction never has a dead moment.
 * `held` is the set of keys that are down, in the order they went down (a Set keeps that); +1 is left, -1 is right, 0 is neither.
 */
export function steerKeys(held: Iterable<string>, left: readonly string[], right: readonly string[]): number {
  let out = 0;
  for (const k of held) {
    if (left.includes(k)) out = 1;
    else if (right.includes(k)) out = -1;
  }
  return out;
}

/** The class names, for the unit test and the measuring tools. */
export const CLASSES: readonly string[] = Object.keys(SPEC);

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
  /** The angle of the front wheels, radians (+ = left): the steering wheel's position, shrunk at speed. */
  wheelAngle = 0;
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
  /** How hard the brake pedal is down, 0..1 (it takes a few frames to bite). */
  brakeAmt = 0;
  /** The handbrake is on (the brake lamps light with the pedal and with this). */
  handOn = false;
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
    this.wheelAngle = 0;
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
    this.brakeAmt = 0;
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
    this.handOn = hand;
    const th = input.throttle;
    const vF0 = this.vx * Math.sin(this.heading) + this.vz * Math.cos(this.heading);
    const av = Math.abs(vF0);

    // steering wheel: winds on quickly (a little slower at speed), comes back and crosses over quicker still
    const want = clamp(input.steer, -1, 1);
    const windsOn = Math.abs(want) > Math.abs(this.steerPos) && want * this.steerPos >= 0;
    const rate = windsOn ? spec.steerOn / (1 + (av / FEEL.windFade) ** 2) : spec.steerOff;
    this.steerPos += clamp(want - this.steerPos, -rate * dt, rate * dt);

    // the nose turns: the wheel angle shrinks with speed, then the tyres cap it, so a held key makes a clean arc, never a slide
    const delta = (this.steerPos * spec.steer) / (1 + (av / spec.fadeV) ** 2);
    this.wheelAngle = delta;
    let wTarget = (vF0 / spec.wheelbase) * Math.tan(delta);
    const brakeLoad = Math.min(1, Math.abs(this.aLong) / spec.brake);
    const gripNow = spec.grip * (1 - 0.2 * brakeLoad);
    let gripTyre = gripNow;
    const wCap = (FEEL.capShare * gripNow) / Math.max(av, 2.5);
    if (hand && av > 3) {
      // the locked rears let go: the tail swings round toward the steered side until the car is hbSlip sideways, and stays there
      gripTyre = gripNow * spec.hbGrip;
      const sgn = Math.sign(this.steerPos);
      const into = -this.slip * sgn * (vF0 < 0 ? -1 : 1);
      const room = clamp(1 - into / spec.hbSlip, 0, 1);
      wTarget = this.steerPos * spec.hbYaw * Math.min(1, av / 6) * room;
    } else {
      wTarget = clamp(wTarget, -wCap, wCap);
      // the tyres swing the nose back toward where the car is going: a slide straightens itself once they bite again
      if (vF0 > 2) wTarget += clamp(this.slip * FEEL.align, -2.2, 2.2);
    }
    this.yawRate += (wTarget - this.yawRate) * Math.min(1, dt * FEEL.yawGain);
    this.spin *= Math.exp(-2.4 * dt);
    this.heading += (this.yawRate + this.spin) * dt;

    // velocity in the body frame after the turn: forward and left of the nose
    const sn = Math.sin(this.heading);
    const cs = Math.cos(this.heading);
    let vF = this.vx * sn + this.vz * cs;
    let vL = this.vx * cs - this.vz * sn;

    // the brake pedal bites over a few frames; with the car rolling the other way, the gas is the brake
    const pedalWant = th < 0 && vF > 0.5 ? -th : th > 0 && vF < -0.5 ? th : 0;
    this.brakeAmt += clamp(pedalWant - this.brakeAmt, -FEEL.brakeOff * dt, FEEL.brakeOn * dt);
    // engine and brakes along the nose
    let aL = 0;
    if (th > 0 && vF > -0.5) {
      aL = spec.acc * th * Math.max(0, 1 - Math.pow(Math.max(0, vF) / spec.vmax, spec.accPow));
    } else if (th > 0) {
      aL = spec.brake * this.brakeAmt; // gas while rolling backward: the brakes stop it first
    } else if (th < 0 && vF > 0.5) {
      aL = -spec.brake * this.brakeAmt;
    } else if (th < 0) {
      aL = vF > -spec.reverse ? 4.2 * th : 0;
    }
    const resist = 0.4 + 0.0006 * vF * vF + (th === 0 ? FEEL.coast : 0);
    if (vF > 0) aL -= resist;
    else if (vF < 0) aL += resist * 0.6;
    if (vF > spec.vmax) aL -= (vF - spec.vmax) * 2;
    if (hand && Math.abs(vF) > 0.5) aL -= Math.sign(vF) * spec.hbBrake;
    const nvF = vF + aL * dt;
    if (th === 0 && vF * nvF < 0) vF = 0;
    else if (th < 0 && vF > 0.5 && nvF < 0) vF = 0; // brakes stop at zero; reverse takes over next step
    else vF = nvF;

    // tyres: pull the sideways speed back to zero, as hard as they can (stiffly: a held corner leaves a degree or two of slip, no more)
    const fr = gripTyre * dt;
    const dv = clamp(vL * Math.min(1, dt / FEEL.slipTau), -fr, fr);
    vL -= dv;
    // a slide scrubs speed
    vF *= 1 - Math.min(0.5, Math.abs(vL) * 0.005) * dt * 4;

    this.vx = sn * vF + cs * vL;
    this.vz = cs * vF - sn * vL;
    this.slip = Math.abs(vF) + Math.abs(vL) > 2 ? Math.atan2(vL, Math.abs(vF) + 0.001) * Math.sign(vF || 1) : 0;
    const accLong = (vF - this.forward) / Math.max(dt, 1e-4);
    this.forward = vF;
    this.lateral = vL;
    this.aLong += (accLong - this.aLong) * Math.min(1, dt * 9);
    this.aLat += ((this.yawRate + this.spin) * vF - this.aLat) * Math.min(1, dt * 9);

    // smoke and marks: sliding sideways, the handbrake, a launch that spins the wheels; a squeal (no smoke) when the tyres are pushed to their limit
    let skid = clamp((Math.abs(vL) - 1.4) / 5, 0, 1);
    if (hand && Math.abs(vF) > 5) skid = Math.max(skid, 0.75);
    if (spec.name === 'sports car' && th > 0.9 && vF > 0 && vF < 6) skid = Math.max(skid, 0.45);
    if (th < 0 && vF > 12 && this.aLong < -spec.brake * 0.92) skid = Math.max(skid, 0.3);
    if (av > 10) skid = Math.max(skid, clamp((Math.abs(this.aLat) / gripNow - 0.88) * 1.8, 0, 0.22));
    this.skid += (skid - this.skid) * Math.min(1, dt * 14);

    // body on its springs: leans out of a turn, dives under the brakes, squats on the throttle
    const rollLim = spec.rollMax ?? 0.09;
    const rollT = clamp(this.aLat * 0.0075 * spec.lean, -rollLim, rollLim);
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
