// The Roadster off the ground: cold gas out of its thrusters (white, and gone in half a second), the hiss of it, and the wing that comes up with the speed.
import * as THREE from 'three';
import type { PlayerDriving } from '../driving';
import { bus, type Loop } from '../sound/bus';
import { THRUSTERS, WING_AT } from './roadster.ts';

const PUFFS = 72;
interface Puff {
  s: THREE.Sprite;
  age: number;
  life: number;
  size: number;
  v: THREE.Vector3;
}

export class RoadsterFx {
  private readonly puffs: Puff[] = [];
  private next = 0;
  private readonly owed = THRUSTERS.map(() => 0);
  private readonly at = new THREE.Vector3();
  private readonly way = new THREE.Vector3();
  private hiss: Loop | null = null;
  private wing: THREE.Object3D | null = null;
  private up = 0;

  /** How hard each kind of thruster works, 0 to 1: the tests read it. */
  static work(d: { throttle: number; steer: number; lift: number }): { push: number; lift: number; yaw: number } {
    return { push: Math.max(0, d.throttle), lift: Math.min(1, 0.38 + Math.max(0, d.lift) * 0.62 - Math.max(0, -d.lift) * 0.25), yaw: d.steer };
  }

  private make(scene: THREE.Object3D): void {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [at, a] of [[0, 0.9], [0.4, 0.5], [0.75, 0.14], [1, 0]] as const) r.addColorStop(at, `rgba(255,255,255,${a})`);
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c);
    for (let i = 0; i < PUFFS; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, color: 0xe9eef4, opacity: 0 }));
      s.visible = false;
      s.renderOrder = 6;
      s.userData.dynamic = true;
      scene.add(s);
      this.puffs.push({ s, age: 1, life: 1, size: 1, v: new THREE.Vector3() });
    }
  }

  update(dt: number, driving: PlayerDriving, k: { throttle: number; steer: number; lift: number }, scene: THREE.Object3D, night: number): void {
    const car = driving.active && driving.spec.hover ? driving.car! : null;
    const craft = car ? driving.craft : null;
    // the wing: up from 55 mph and whenever it flies
    const wing = (car?.mesh.userData.wing as THREE.Object3D | undefined) ?? null;
    if (wing !== this.wing) {
      if (this.wing) this.set(this.wing, 0);
      this.wing = wing;
      this.up = 0;
    }
    if (wing) {
      const want = craft || Math.abs(driving.speed) > 24 ? 1 : 0;
      this.up += THREE.MathUtils.clamp(want - this.up, -dt * 1.4, dt * 1.8);
      this.set(wing, this.up, driving.d.brakeAmt > 0.4 && Math.abs(driving.speed) > 8);
    }
    if (craft && !this.puffs.length) this.make(scene);
    const w = RoadsterFx.work(k);
    if (craft && car) {
      car.mesh.updateMatrixWorld();
      THRUSTERS.forEach((t, i) => {
        const hard = t.kind === 'push' ? w.push : t.kind === 'lift' ? w.lift : Math.max(0, -Math.sign(t.at[0]) * w.yaw); // (to turn left the nose is blown over from its right)
        if (hard < 0.03) return void (this.owed[i] = 0);
        this.owed[i] += dt * (t.kind === 'push' ? 22 : t.kind === 'lift' ? 13 : 16) * (0.35 + 0.65 * hard);
        while (this.owed[i] >= 1) {
          this.owed[i]--;
          const p = this.puffs[this.next++ % PUFFS];
          this.at.set(...t.at).applyMatrix4(car.mesh.matrixWorld);
          this.way.set(...t.way).transformDirection(car.mesh.matrixWorld);
          p.s.position.copy(this.at);
          p.v.copy(this.way).multiplyScalar((t.kind === 'push' ? 15 : 9) * (0.5 + 0.5 * hard)).add(this.way.set(craft.vx, craft.vy, craft.vz).multiplyScalar(0.8));
          p.v.x += (Math.random() - 0.5) * 1.6;
          p.v.y += (Math.random() - 0.5) * 1.2;
          p.v.z += (Math.random() - 0.5) * 1.6;
          p.age = 0;
          p.life = 0.32 + Math.random() * 0.3;
          p.size = (t.kind === 'push' ? 0.55 : 0.75) * (0.7 + 0.6 * hard);
        }
      });
    }
    for (const p of this.puffs) {
      if (p.age >= p.life) continue;
      p.age += dt;
      const u = Math.min(1, p.age / p.life), m = p.s.material;
      p.s.position.addScaledVector(p.v, dt);
      p.v.multiplyScalar(Math.max(0, 1 - 4 * dt));
      p.s.scale.setScalar(p.size * (0.25 + 1.3 * Math.sqrt(u)));
      m.opacity = 0.5 * (1 - u) * (1 - u) + 0.0;
      m.color.setScalar(0.92 - 0.55 * night); // (nothing lights it at night but the street)
      p.s.visible = p.age < p.life;
    }
    this.sound(craft ? 0.16 + 0.3 * Math.max(w.push, w.lift - 0.38) + 0.12 * Math.abs(w.yaw) : 0);
  }

  private set(wing: THREE.Object3D, up: number, brake = false): void {
    const k = up * up * (3 - 2 * up);
    wing.position.set(WING_AT[0], WING_AT[1] + 0.17 * k, WING_AT[2] - 0.05 * k);
    wing.rotation.x += ((brake ? 0.62 : 0.16 * k) - wing.rotation.x) * 0.2;
  }

  private sound(level: number): void {
    if (level && !this.hiss && bus.audible) this.hiss = bus.loop(bus.loopBuffer('fall'), { channel: 'sfx' });
    if (!this.hiss) return;
    this.hiss.set(level * 0.5, 0.08);
    this.hiss.rate(1.9, 0.2);
    if (level) return;
    this.hiss.stop(0.3);
    this.hiss = null;
  }
}
