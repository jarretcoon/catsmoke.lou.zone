import * as THREE from 'three';

/** The bigger bits of a crash: a bumper, a mirror, panels, a hubcap. They tumble, lie on the road for a while and are gone when nobody has looked for some time. */
const N = 48;
const STAY_S = 100;
const SHAPES: ReadonlyArray<readonly [w: number, h: number, d: number, painted: boolean]> = [
  [1.55, 0.2, 0.13, true], [0.24, 0.16, 0.1, false], [0.7, 0.03, 0.5, true], [0.36, 0.05, 0.36, false], [0.5, 0.03, 0.28, true], [0.3, 0.14, 0.05, false], [0.16, 0.03, 0.5, false],
];

export class Litter {
  readonly mesh: THREE.InstancedMesh;
  private readonly pos = new Float32Array(N * 3);
  private readonly vel = new Float32Array(N * 3);
  private readonly rot = Array.from({ length: N }, () => new THREE.Euler());
  private readonly spin = new Float32Array(N * 3);
  private readonly age = new Float32Array(N).fill(STAY_S + 9);
  private readonly floor = new Float32Array(N);
  private readonly shape = new Uint8Array(N);
  private head = 0;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();

  constructor(scene: THREE.Object3D) {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.35 }), N);
    this.mesh.name = 'litter';
    this.mesh.setColorAt(0, new THREE.Color(0xffffff));
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.userData.dynamic = true;
    scene.add(this.mesh);
  }

  /** `n` pieces of something with this paint, thrown from (x, y, z) at (vx, vz); they come to rest at the height y. */
  drop(x: number, y: number, z: number, vx: number, vz: number, paint: number, n: number): void {
    const R = Math.random, c = new THREE.Color();
    for (let k = 0; k < n; k++) {
      const i = this.head;
      this.head = (this.head + 1) % N;
      this.shape[i] = k % SHAPES.length;
      this.floor[i] = y + 0.02;
      this.pos.set([x + (R() - 0.5) * 1.2, y + 0.5 + R() * 0.5, z + (R() - 0.5) * 1.2], i * 3);
      this.vel.set([vx + (R() - 0.5) * 6, 2 + R() * 4, vz + (R() - 0.5) * 6], i * 3);
      this.spin.set([(R() - 0.5) * 16, (R() - 0.5) * 12, (R() - 0.5) * 16], i * 3);
      this.rot[i].set(R() * 6, R() * 6, R() * 6);
      this.age[i] = 0;
      this.mesh.setColorAt(i, SHAPES[this.shape[i]][3] ? c.set(paint) : c.set(k % 2 ? 0x1b1c1f : 0xaab0b6));
    }
    this.mesh.instanceColor!.needsUpdate = true;
    this.mesh.count = N;
    this.mesh.visible = true;
  }

  update(dt: number): void {
    if (!this.mesh.visible) return;
    let live = 0, moved = false;
    for (let i = 0; i < N; i++) {
      const a = (this.age[i] += dt), j = i * 3;
      if (a > STAY_S + 1) {
        if (a < STAY_S + 2) moved = true;
        this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0));
        continue;
      }
      live++;
      const [w, h, d] = SHAPES[this.shape[i]], rest = this.floor[i] + h / 2;
      const still = a > 0.2 && this.vel[j] === 0 && this.vel[j + 2] === 0 && this.pos[j + 1] <= rest;
      if (still && a < STAY_S) continue;
      moved = true;
      if (!still) {
        this.vel[j + 1] -= 13 * dt;
        for (let k = 0; k < 3; k++) this.pos[j + k] += this.vel[j + k] * dt;
        const e = this.rot[i];
        e.x += this.spin[j] * dt;
        e.y += this.spin[j + 1] * dt;
        e.z += this.spin[j + 2] * dt;
        if (this.pos[j + 1] < rest) {
          this.pos[j + 1] = rest;
          this.vel[j + 1] = Math.abs(this.vel[j + 1]) * 0.28;
          for (const k of [0, 2]) this.vel[j + k] *= 0.62;
          for (let k = 0; k < 3; k++) this.spin[j + k] *= 0.5;
          if (Math.abs(this.vel[j + 1]) < 0.7) {
            // it lies down flat and stays
            this.vel.fill(0, j, j + 3);
            e.set(0, e.y, 0);
          }
        }
      }
      const shrink = Math.min(1, Math.max(0, STAY_S + 1 - a));
      this.m.compose(this.p.fromArray(this.pos, j), this.q.setFromEuler(this.rot[i]), this.s.set(w * shrink, h * shrink, d * shrink));
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.visible = live > 0;
    if (moved) this.mesh.instanceMatrix.needsUpdate = true;
  }
}
