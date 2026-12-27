// The people who stand, sit or serve (hotel desks, dealers, guests at a bar, wedding parties) are drawn in batches with one plain body for all of them.
// Whoever is right beside the camera gets the full one instead, the walkers' own (districtLife.ts): faces in relief, fingers, real shoes and bags. One small
// pool for the whole game, not one per room: a batch only says that it is there, and the nearest few of all batches are taken out of theirs and drawn here.
// The true-size map only (main.ts starts it); on the old map nobody is taken.
import * as THREE from 'three';
import { CrowdBatch } from '../humanKit.ts';
import { CLOSE_M, CLOSE_MAX, LOD_CLOSE, NEAR_M, NEAR_ONLY_LAYER, personInView } from './lifeMath.ts';

/** At most so many get the near body (the closest CLOSE_MAX get the close one). */
const NEAR_CAP = 24;
/** Room round a batch's sphere for people who step aside (m). */
const STEP_M = 4;

interface Source {
  batch: CrowdBatch;
  /** The body it draws (humanKit.ts): one that is near already is only swapped for the close one. */
  lod: number;
  /** Its people, or what they stand on, go about: where they are is asked anew each frame. */
  moving: boolean;
  ball: THREE.Sphere | null;
  /** The places in the batch that are drawn here, with the matrix each had there. */
  taken: Map<number, Float32Array>;
}
interface Near {
  s: Source;
  i: number;
  d2: number;
}

const m4 = new THREE.Matrix4();
const own = new THREE.Matrix4();
const v = new THREE.Vector3();
const cam = new THREE.Vector3();
const proj = new THREE.Matrix4();
const frustum = new THREE.Frustum();

/** Not drawn in the batch: no size, but still at its place. */
function hide(a: Float32Array, o: number): void {
  a.fill(0, o, o + 12);
}
const hidden = (a: Float32Array, o: number): boolean => a[o + 5] === 0;

class ClosePeople {
  /** How many batches are known, and how many people were drawn here last. */
  readonly stats = { batches: 0, close: 0, near: 0 };
  private scene: THREE.Scene | null = null;
  private readonly sources = new Set<Source>();
  private readonly pools = new Map<string, { c: CrowdBatch; n: number }>();
  private found: Near[] = [];

  start(scene: THREE.Scene): void {
    this.scene = scene;
  }

  /** The batch's people are to be seen from up close. It is forgotten when its geometry is disposed of. */
  add(batch: CrowdBatch, lod: number, moving = false): void {
    if (!this.scene) return;
    const s: Source = { batch, lod, moving, ball: null, taken: new Map() };
    this.sources.add(s);
    batch.mesh.geometry.addEventListener('dispose', () => this.sources.delete(s));
  }

  private drawn(o: THREE.Object3D): boolean {
    for (let p: THREE.Object3D | null = o; p; p = p.parent) {
      if (!p.visible) return false;
      if (p === this.scene) return true;
    }
    return false;
  }

  /** Where a batch's people are, as one sphere of the world. */
  private ball(s: Source): THREE.Sphere {
    const { mesh } = s.batch;
    if (s.ball && !s.moving) return s.ball;
    mesh.updateWorldMatrix(true, false);
    const a = mesh.instanceMatrix.array as Float32Array;
    const ball = (s.ball ??= new THREE.Sphere()).makeEmpty();
    for (let i = 0; i < mesh.count; i++) ball.expandByPoint(v.fromArray(a, i * 16 + 12).applyMatrix4(mesh.matrixWorld));
    ball.radius += STEP_M;
    return ball;
  }

  /** Once a frame, when everybody has moved and the camera stands. */
  update(camera: THREE.PerspectiveCamera): void {
    if (!this.scene) return;
    camera.updateMatrixWorld();
    cam.setFromMatrixPosition(camera.matrixWorld);
    frustum.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const found: Near[] = [];
    for (const s of this.sources) {
      const { mesh } = s.batch;
      if (!mesh.count || !this.drawn(mesh)) continue;
      const ball = this.ball(s);
      if (ball.isEmpty() || ball.distanceToPoint(cam) > (s.lod ? NEAR_M : CLOSE_M)) continue;
      if (!s.moving) mesh.updateWorldMatrix(true, false);
      const a = mesh.instanceMatrix.array as Float32Array;
      const reach = s.lod ? NEAR_M : CLOSE_M;
      for (let i = 0; i < mesh.count; i++) {
        v.fromArray(a, i * 16 + 12).applyMatrix4(mesh.matrixWorld);
        const d2 = v.distanceToSquared(cam);
        if (d2 < reach * reach && personInView(frustum, v.x, v.y, v.z, Math.sqrt(d2))) found.push({ s, i, d2 });
      }
    }
    found.sort((p, q) => p.d2 - q.d2);
    const wanted = new Map<Source, Map<number, number>>();
    let close = 0;
    let near = 0;
    for (const { s, i, d2 } of found) {
      const lod = d2 < CLOSE_M * CLOSE_M && close < CLOSE_MAX ? LOD_CLOSE : s.lod && near < NEAR_CAP ? 0 : -1;
      if (lod < 0) continue;
      if (lod) close++;
      else near++;
      let w = wanted.get(s);
      if (!w) wanted.set(s, (w = new Map()));
      w.set(i, lod);
    }
    for (const p of this.pools.values()) p.n = 0;
    // back to their batches: whoever is not among them any more
    for (const { s } of this.found) this.giveBack(s, wanted.get(s));
    this.found = found.filter(({ s, i }) => wanted.get(s)?.has(i));
    for (const [s, w] of wanted) this.draw(s, w);
    for (const { c, n } of this.pools.values()) {
      c.mesh.count = n;
      c.mesh.visible = n > 0;
      if (n) c.touch(n);
    }
    this.stats.batches = this.sources.size;
    this.stats.close = close;
    this.stats.near = near;
  }

  private giveBack(s: Source, wanted: Map<number, number> | undefined): void {
    if (!s.taken.size) return;
    const at = s.batch.mesh.instanceMatrix;
    const a = at.array as Float32Array;
    for (const [i, was] of s.taken) {
      if (wanted?.has(i)) continue;
      if (hidden(a, i * 16)) a.set(was, i * 16); // (else its owner has put somebody there since)
      s.taken.delete(i);
      at.needsUpdate = true;
    }
  }

  private draw(s: Source, wanted: Map<number, number>): void {
    const { mesh } = s.batch;
    const at = mesh.instanceMatrix;
    const a = at.array as Float32Array;
    for (const [i, lod] of wanted) {
      const o = i * 16;
      let was = s.taken.get(i);
      if (!was) s.taken.set(i, (was = new Float32Array(16)));
      if (!hidden(a, o)) {
        was.set(a.subarray(o, o + 16)); // new here, or its owner has moved them
        hide(a, o);
        at.needsUpdate = true;
      }
      const key = `${lod}${mesh.receiveShadow ? ' shaded' : ''}`;
      let p = this.pools.get(key);
      if (!p) this.pools.set(key, (p = { c: this.pool(lod, mesh.receiveShadow, key), n: 0 }));
      p.c.mesh.setMatrixAt(p.n, own.multiplyMatrices(mesh.matrixWorld, m4.fromArray(was)));
      p.c.setFrom(p.n, s.batch, i);
      p.n++;
    }
  }

  private pool(lod: number, shaded: boolean, key: string): CrowdBatch {
    const c = new CrowdBatch(lod, lod === LOD_CLOSE ? CLOSE_MAX : NEAR_CAP);
    c.mesh.name = `close people ${key}`;
    c.mesh.frustumCulled = false; // (only people in view are in it)
    c.mesh.castShadow = false;
    c.mesh.receiveShadow = shaded;
    c.mesh.layers.set(NEAR_ONLY_LAYER);
    c.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    c.mesh.userData.dynamic = true;
    this.scene!.add(c.mesh);
    return c;
  }
}

export const closePeople = new ClosePeople();
