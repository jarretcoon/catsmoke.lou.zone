import * as THREE from 'three';
import { HYDRANT_H, hydrantShape } from './districts/hydrantKit';
import type { Blaze } from './world/blaze';
import { jetColumns } from './world/fountains';
import { hydrants, type Hydrant } from './world/hydrants';

/**
 * A fire hydrant that a car takes with it: it tumbles down the street and the water main shoots up where it stood, thirty feet high, for a minute and a half, until somebody
 * finds the valve. Lou can ride it.
 */
export interface GushGame {
  scene: THREE.Scene;
  lou: THREE.Vector3;
  blaze: Blaze;
  shake: (n: number) => void;
  /** One is off: the sound and the points for it. */
  broke: () => void;
  /** The water has him: up at `vy` metres a second. False when he is in a car, on a ride or indoors. */
  lift: (vy: number) => boolean;
}
/** From this speed (m/s) a car takes one off; slower and it just stops against it. */
export const TAKES_IT = 4.5;
const LASTS = 90;
const HIGH = 9.5;
/** So many gush at a time: past that the oldest is shut off. */
const MOST = 3;

interface Gusher {
  h: Hydrant;
  t: number;
  /** What was knocked off: how it flies. */
  body: THREE.Mesh;
  v: THREE.Vector3;
  spin: THREE.Vector3;
  pool: THREE.Mesh;
}

/** Whether a car of this size at (x, z), nose along `yaw` and going `speed` m/s along it (backwards: less than 0), reaches a thing at (hx, hz) within `dt` seconds. */
export function runsOver(x: number, z: number, yaw: number, speed: number, halfLen: number, halfWidth: number, hx: number, hz: number, dt: number): boolean {
  const [sn, cs] = [Math.sin(yaw), Math.cos(yaw)];
  const [dx, dz] = [hx - x, hz - z];
  const along = dx * sn + dz * cs, side = dx * cs - dz * sn;
  const go = speed * dt * 1.5;
  return Math.abs(side) < halfWidth + 0.25 && along > -halfLen - 0.25 + Math.min(0, go) && along < halfLen + 0.25 + Math.max(0, go);
}

export class Gushers {
  readonly going: Gusher[] = [];
  private readonly col = jetColumns(MOST);
  private clock = 0;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly s = new THREE.Vector3();
  private readonly at = new THREE.Vector3();
  private readonly e = new THREE.Euler();
  private readonly wet: THREE.MeshStandardMaterial;
  private readonly puddle = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);

  constructor(private readonly g: GushGame) {
    this.col.mesh.name = 'gushers';
    this.col.mesh.visible = false;
    this.col.mesh.userData.dynamic = true;
    // wet asphalt: dark and shining, with a ragged edge
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!;
    for (let i = 0; i < 46; i++) {
      const u = i * 2.4, r = Math.sqrt(i / 46) * 44;
      const [px, py, big] = [64 + Math.cos(u) * r, 64 + Math.sin(u) * r, 20 - (r / 44) * 6];
      const soft = x.createRadialGradient(px, py, 0, px, py, big);
      soft.addColorStop(0, 'rgba(255,255,255,0.55)');
      soft.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = soft;
      x.fillRect(px - big, py - big, big * 2, big * 2);
    }
    const map = new THREE.CanvasTexture(c);
    this.wet = new THREE.MeshStandardMaterial({ color: 0x10151a, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.62, alphaMap: map, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    g.scene.add(this.col.mesh);
  }
  /** All that stand on the streets that are loaded. */
  readonly standing = hydrants;
  /** What has to be built before the first one breaks. */
  get things(): THREE.Object3D[] {
    const { geo, mat } = hydrantShape();
    return [this.col.mesh, new THREE.Mesh(this.puddle, this.wet), new THREE.Mesh(geo, mat)];
  }

  /** The car he drives, before it moves: true when it takes one with it. */
  plough(x: number, y: number, z: number, yaw: number, speed: number, halfLen: number, halfWidth: number, dt: number): boolean {
    if (Math.abs(speed) < TAKES_IT) return false;
    let hit = false;
    for (const list of hydrants) {
      if (Math.abs(list[0].x - x) > 1600 || Math.abs(list[0].z - z) > 1600) continue;
      for (const h of list) {
        if (h.off || Math.abs(h.x - x) > 12 || Math.abs(h.z - z) > 12 || Math.abs(h.y - y) > 1.1) continue;
        if (!runsOver(x, z, yaw, speed, halfLen, halfWidth, h.x, h.z, dt)) continue;
        this.off(h, Math.sin(yaw) * speed, Math.cos(yaw) * speed);
        hit = true;
      }
    }
    return hit;
  }

  /** Knocks one off, thrown at (vx, vz) metres a second. */
  off(h: Hydrant, vx: number, vz: number): void {
    h.off = true;
    h.show(false);
    h.box.topY = h.box.minY = h.y - 0.02; // nothing left to bump into
    while (this.going.length >= MOST) this.shut(0);
    const { geo, mat } = hydrantShape();
    const body = new THREE.Mesh(geo, mat);
    body.position.set(h.x, h.y + 0.2, h.z);
    body.rotation.y = h.yaw;
    body.userData.dynamic = true;
    const pool = new THREE.Mesh(this.puddle, this.wet);
    pool.position.set(h.x, h.y + 0.02, h.z);
    pool.scale.setScalar(0.3);
    pool.renderOrder = 2;
    pool.userData.dynamic = true;
    this.g.scene.add(body, pool);
    const R = Math.random;
    this.going.push({ h, t: 0, body, pool, v: new THREE.Vector3(vx * 0.75 + R() - 0.5, 5.5 + Math.hypot(vx, vz) * 0.18, vz * 0.75 + R() - 0.5), spin: new THREE.Vector3(vz, (R() - 0.5) * 6, -vx).multiplyScalar(0.6) });
    this.g.shake(0.3);
    this.g.broke();
  }

  private shut(i: number): void {
    const [o] = this.going.splice(i, 1);
    this.g.scene.remove(o.body, o.pool);
  }

  /** `tone`: how light it is outside, 0 to 1. */
  update(dt: number, tone: number): void {
    if (!this.going.length) return;
    this.clock += dt;
    const { lou, blaze } = this.g;
    for (let i = this.going.length - 1; i >= 0; i--) {
      const o = this.going[i], { h } = o;
      o.t += dt;
      const from = Math.hypot(lou.x - h.x, lou.z - h.z);
      // it is mended when nobody looks
      if ((o.t > LASTS && from > 170) || from > 700) {
        this.shut(i);
        h.off = false;
        h.show(true);
        h.box.minY = h.y;
        h.box.topY = h.y + HYDRANT_H;
        continue;
      }
      // the main loses its pressure at the end
      const p = Math.min(1, o.t * 3) * THREE.MathUtils.clamp((LASTS - o.t) / 12, 0, 1);
      const high = HIGH * p * (0.94 + 0.06 * Math.sin(this.clock * 5.1 + i)) + 0.01;
      this.q.setFromEuler(this.e.set(Math.sin(this.clock * 1.3 + i) * 0.03, 0, Math.cos(this.clock * 1.7 + i) * 0.03));
      this.col.mesh.setMatrixAt(i, this.m.compose(this.at.set(h.x, h.y + 0.05, h.z), this.q, this.s.set(0.9 + p * 0.5, high, 0.9 + p * 0.5)));
      if (p > 0.05 && from < 260) blaze.gush(h.x, h.y + 0.3, h.z, high, dt);
      o.pool.scale.setScalar(0.3 + 5.4 * (1 - Math.exp(-o.t / 9)));
      // what is left of the hydrant
      const b = o.body.position;
      if (o.v.lengthSq() > 0.02) {
        o.v.y -= 14 * dt;
        b.addScaledVector(o.v, dt);
        o.body.rotation.x += o.spin.x * dt;
        o.body.rotation.y += o.spin.y * dt;
        o.body.rotation.z += o.spin.z * dt;
        if (b.y < h.y + 0.16) {
          b.y = h.y + 0.16;
          o.v.y = Math.abs(o.v.y) > 1.6 ? -o.v.y * 0.32 : 0;
          o.v.x *= 0.62;
          o.v.z *= 0.62;
          o.spin.multiplyScalar(0.55);
          if (o.v.y === 0) o.body.rotation.x += (Math.PI / 2 - o.body.rotation.x) * Math.min(1, dt * 8);
        }
      }
      // on his feet in it: up he goes
      if (p > 0.5 && from < 0.85 && lou.y < h.y + high * 0.75) this.g.lift(Math.sqrt(2 * 18.5 * Math.max(0.5, high - (lou.y - h.y))));
    }
    const { mesh, uniforms } = this.col;
    mesh.count = this.going.length;
    mesh.visible = mesh.count > 0;
    mesh.instanceMatrix.needsUpdate = true;
    uniforms.time.value = this.clock;
    uniforms.night.value = 1 - tone;
    uniforms.show.value = 1;
  }
}
