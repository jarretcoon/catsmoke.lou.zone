/**
 * Brake lights and turn signals on the traffic around Lou: a car that is slowing, or standing at a red light or in a queue, lights up its
 * tail lamps, so the street reads at night and the car ahead tells him when to brake; a car changing lanes flashes an amber signal on the
 * side it is moving to, at its headlamp and tail lamp on that side (src/turnSignal.ts decides when). Only the cars near the camera are lit,
 * and all of them are one additive mesh (one draw call, none when nothing near is braking or signalling). The lamps are found in each
 * body's baked lamp quads (src/world/vehicles.ts lampSpots), the glow is a soft sprite turned to the camera, and the depth test hides it
 * behind the body.
 */
import * as THREE from 'three';
import type { TrafficCar } from './world/strip';
import { glowTexture } from './driveLights';
import { lampMeshOf, lampSpots, type LampSpot } from './world/vehicles';
import { newSignal, signalLit, stepSignal, type SignalState } from './turnSignal';

const MAX_CARS = 16;
/** A car draws up to 6 glows: 2 brake tails, plus a signal's headlamp and tail lamp (and a body with 2 lamps a side). */
const MAX_GLOWS = MAX_CARS * 6;
const RANGE = 48; // metres from the camera
const HALF = 0.27; // half a glow, metres
/** Slowing faster than this (m/s squared), or standing, is braking. */
const DECEL = 1.2;

interface State {
  prev: number;
  /** Seconds the lamps stay lit after the last braking frame (the speed eases into its target, so the decel flickers near the end). */
  hold: number;
  /** 0..1, the lamps' brightness: on at once, off over a moment. */
  level: number;
  /** Its turn signal (src/turnSignal.ts). */
  sig: SignalState;
}

interface Lamps {
  head: LampSpot[];
  tail: LampSpot[];
}

export class TrafficBrakeLights {
  /** Dev-only: false puts the street back as it was, for before and after. */
  enabled = true;
  private readonly mesh: THREE.Mesh;
  private readonly pos = new Float32Array(MAX_GLOWS * 6 * 3);
  private readonly col = new Float32Array(MAX_GLOWS * 6 * 3);
  private readonly states = new WeakMap<TrafficCar, State>();
  private readonly lamps = new WeakMap<THREE.BufferGeometry, Lamps>();
  private readonly lit: Array<{ car: TrafficCar; d2: number; lamps: Lamps; braking: boolean; flash: number }> = [];
  private readonly right = new THREE.Vector3();
  private readonly up = new THREE.Vector3();
  private v = 0;

  constructor(scene: THREE.Scene) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    const uv: number[] = [];
    for (let i = 0; i < MAX_GLOWS; i++) uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setDrawRange(0, 0);
    const mat = new THREE.MeshBasicMaterial({
      map: glowTexture(),
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.name = 'trafficBrakeLights';
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 2;
    scene.add(this.mesh);
  }

  /** The head and tail lamps of a body, in its own space (read once per body shape). */
  private lampsOf(car: TrafficCar): Lamps | null {
    const lamp = lampMeshOf(car.mesh);
    if (!lamp) return null;
    let t = this.lamps.get(lamp.geometry);
    if (!t) {
      const s = lampSpots(lamp);
      t = { head: s.head, tail: s.tail };
      this.lamps.set(lamp.geometry, t);
    }
    return t.tail.length || t.head.length ? t : null;
  }

  /** One glow at a lamp (in the car's space), turned to the camera. */
  private glow(base: THREE.Vector3, sn: number, cs: number, t: LampSpot, back: number, r: number, g: number, b: number): void {
    if (this.v >= MAX_GLOWS * 6) return;
    // `back` puts it a little outside the lamp (behind a tail lamp, ahead of a headlamp), so the body hides it from the other side
    const lz = t.z + back;
    const x = base.x + t.x * cs + lz * sn;
    const y = base.y + t.y;
    const z = base.z - t.x * sn + lz * cs;
    const quad = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (const [qx, qy] of quad) {
      const o = this.v * 3;
      this.pos[o] = x + (this.right.x * qx + this.up.x * qy) * HALF;
      this.pos[o + 1] = y + (this.right.y * qx + this.up.y * qy) * HALF;
      this.pos[o + 2] = z + (this.right.z * qx + this.up.z * qy) * HALF;
      this.col[o] = r;
      this.col[o + 1] = g;
      this.col[o + 2] = b;
      this.v++;
    }
  }

  update(dt: number, cars: readonly TrafficCar[], camera: THREE.Camera, dark: number): void {
    if (dt <= 0) return;
    if (!this.enabled) {
      this.mesh.visible = false;
      return;
    }
    this.lit.length = 0;
    const cp = camera.position;
    for (const c of cars) {
      if (!c.kind || c.parked || c.hijacked || c.away || c.baked || c.scripted) continue;
      const p = c.mesh.position;
      if (p.y < -10 || !c.mesh.visible) continue;
      const dx = p.x - cp.x;
      const dz = p.z - cp.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > RANGE * RANGE) continue;
      let s = this.states.get(c);
      if (!s) this.states.set(c, (s = { prev: c.speed, hold: 0, level: 0, sig: newSignal(c.laneX, p.x, p.z) }));
      const braking = (s.prev - c.speed) / dt > DECEL || (c.speed < 0.5 && c.cruise > 1);
      s.prev = c.speed;
      s.hold = braking ? 0.3 : Math.max(0, s.hold - dt);
      s.level += ((s.hold > 0 ? 1 : 0) - s.level) * Math.min(1, dt * (s.hold > 0 ? 30 : 10));
      stepSignal(s.sig, dt, c.laneX, c.axis === 'z' ? p.x : p.z, p.x, p.z, c.mesh.rotation.y, c.axis === 'z');
      const flash = signalLit(s.sig) ? s.sig.side : 0;
      const on = s.level >= 0.03;
      if (!on && !flash) continue;
      const lamps = this.lampsOf(c);
      if (lamps) this.lit.push({ car: c, d2, lamps, braking: on, flash });
    }
    if (this.lit.length === 0) {
      this.mesh.visible = false;
      return;
    }
    if (this.lit.length > MAX_CARS) {
      this.lit.sort((a, b) => a.d2 - b.d2);
      this.lit.length = MAX_CARS;
    }
    camera.updateMatrixWorld();
    const m = camera.matrixWorld.elements;
    this.right.set(m[0], m[1], m[2]);
    this.up.set(m[4], m[5], m[6]);
    const k = 0.7 + 0.3 * dark;
    this.v = 0;
    for (const { car, lamps, braking, flash } of this.lit) {
      const level = this.states.get(car)!.level * k;
      const yaw = car.mesh.rotation.y;
      const sn = Math.sin(yaw);
      const cs = Math.cos(yaw);
      const base = car.mesh.position;
      // the tail lamp on the signalling side shows amber while the signal is lit (as on a car whose brake and turn lamp are one), red again in the dark half
      if (braking) for (const t of lamps.tail) if (!(flash && t.x * flash > 0)) this.glow(base, sn, cs, t, -0.06, 2.6 * level, 0.2 * level, 0.12 * level);
      if (flash) {
        // amber at the headlamp and the tail lamp on the side it is moving to (car space: +x is its left)
        for (const t of lamps.head) if (t.x * flash > 0) this.glow(base, sn, cs, t, 0.06, 1.7 * k, 0.62 * k, 0 * k);
        for (const t of lamps.tail) if (t.x * flash > 0) this.glow(base, sn, cs, t, -0.06, 1.7 * k, 0.62 * k, 0 * k);
      }
    }
    const g = this.mesh.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
    g.setDrawRange(0, this.v);
    this.mesh.visible = this.v > 0;
  }
}
