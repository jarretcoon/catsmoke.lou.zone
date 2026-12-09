/**
 * Brake lights on the traffic around Lou: a car that is slowing, or standing at a red light or in a queue, lights up its tail lamps,
 * so the street reads at night and the car ahead tells him when to brake. Only the cars near the camera are lit, and all of them are
 * one additive mesh (one draw call, none when nothing near is braking). The lamps are found in each body's baked lamp quads
 * (src/world/vehicles.ts lampSpots), the glow is a soft sprite turned to the camera, and the depth test hides it behind the body.
 */
import * as THREE from 'three';
import type { TrafficCar } from './world/strip';
import { glowTexture } from './driveLights';
import { lampMeshOf, lampSpots, type LampSpot } from './world/vehicles';

const MAX_CARS = 16;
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
}

export class TrafficBrakeLights {
  /** Dev-only: false puts the street back as it was, for before and after. */
  enabled = true;
  private readonly mesh: THREE.Mesh;
  private readonly pos = new Float32Array(MAX_CARS * 2 * 6 * 3);
  private readonly col = new Float32Array(MAX_CARS * 2 * 6 * 3);
  private readonly states = new WeakMap<TrafficCar, State>();
  private readonly tails = new WeakMap<THREE.BufferGeometry, LampSpot[]>();
  private readonly lit: Array<{ car: TrafficCar; d2: number; tails: LampSpot[] }> = [];
  private readonly right = new THREE.Vector3();
  private readonly up = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    const uv: number[] = [];
    for (let i = 0; i < MAX_CARS * 2; i++) uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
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

  /** The tail lamps of a body, in its own space (read once per body shape). */
  private tailsOf(car: TrafficCar): LampSpot[] | null {
    const lamp = lampMeshOf(car.mesh);
    if (!lamp) return null;
    let t = this.tails.get(lamp.geometry);
    if (!t) {
      t = lampSpots(lamp).tail;
      this.tails.set(lamp.geometry, t);
    }
    return t.length ? t : null;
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
      if (!s) this.states.set(c, (s = { prev: c.speed, hold: 0, level: 0 }));
      const braking = (s.prev - c.speed) / dt > DECEL || (c.speed < 0.5 && c.cruise > 1);
      s.prev = c.speed;
      s.hold = braking ? 0.3 : Math.max(0, s.hold - dt);
      s.level += ((s.hold > 0 ? 1 : 0) - s.level) * Math.min(1, dt * (s.hold > 0 ? 30 : 10));
      if (s.level < 0.03) continue;
      const tails = this.tailsOf(c);
      if (tails) this.lit.push({ car: c, d2, tails });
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
    let v = 0;
    for (const { car, tails } of this.lit) {
      const level = this.states.get(car)!.level * k;
      const yaw = car.mesh.rotation.y;
      const sn = Math.sin(yaw);
      const cs = Math.cos(yaw);
      const base = car.mesh.position;
      for (const t of tails) {
        // a little behind the lamp, so the body hides it from the front
        const lz = t.z - 0.06;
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
          const o = v * 3;
          this.pos[o] = x + (this.right.x * qx + this.up.x * qy) * HALF;
          this.pos[o + 1] = y + (this.right.y * qx + this.up.y * qy) * HALF;
          this.pos[o + 2] = z + (this.right.z * qx + this.up.z * qy) * HALF;
          this.col[o] = 2.6 * level;
          this.col[o + 1] = 0.2 * level;
          this.col[o + 2] = 0.12 * level;
          v++;
        }
      }
    }
    const g = this.mesh.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
    g.setDrawRange(0, v);
    this.mesh.visible = v > 0;
  }
}
