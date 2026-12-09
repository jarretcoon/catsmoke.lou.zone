/**
 * What the road and the screen show while Lou drives hard: tyre smoke, skid marks that stay on the asphalt and fade,
 * and speed streaks at the screen's edge. Two draw calls (smoke, marks) while driving, none otherwise.
 */
import * as THREE from 'three';
import type { PlayerDriving } from './driving';
import { DriveWheels } from './driveWheels';

const SMOKE_N = 96;
const DEBRIS_N = 28; // bits of a crash: glass, chrome, plastic, paint
const MARK_N = 260; // quads in the ring
const MARK_LIFE = 40; // seconds a mark stays

const smokeVert = `
attribute float aSize;
attribute float aAlpha;
attribute float aTone;
varying float vAlpha;
varying float vTone;
uniform float uScale;
void main() {
  vAlpha = aAlpha;
  vTone = aTone;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = max(1.0, aSize * uScale / max(0.5, -mv.z));
  gl_Position = projectionMatrix * mv;
}`;
const smokeFrag = `
uniform vec3 uColor;
varying float vAlpha;
varying float vTone;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  float a = smoothstep(1.0, 0.15, d) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(uColor, vec3(0.09, 0.09, 0.1), vTone), a);
}`;

export class DriveFx {
  private readonly wheels = new DriveWheels();
  private readonly smoke: THREE.Points;
  private readonly smokeMat: THREE.ShaderMaterial;
  private readonly sPos = new Float32Array(SMOKE_N * 3);
  private readonly sSize = new Float32Array(SMOKE_N);
  private readonly sAlpha = new Float32Array(SMOKE_N);
  /** 0 = pale tyre smoke, 1 = dark engine smoke from a wrecked car. */
  private readonly sTone = new Float32Array(SMOKE_N);
  private readonly sA0 = new Float32Array(SMOKE_N);
  private readonly sVel = new Float32Array(SMOKE_N * 3);
  private readonly sAge = new Float32Array(SMOKE_N).fill(99);
  private readonly sLife = new Float32Array(SMOKE_N).fill(1);
  private sHead = 0;
  private sCarry = 0;
  private eCarry = 0;

  private readonly debris: THREE.Points;
  private readonly dPos = new Float32Array(DEBRIS_N * 3);
  private readonly dCol = new Float32Array(DEBRIS_N * 3);
  private readonly dVel = new Float32Array(DEBRIS_N * 3);
  private readonly dAge = new Float32Array(DEBRIS_N).fill(99);
  private dHead = 0;

  private readonly marks: THREE.Mesh;
  private readonly mPos = new Float32Array(MARK_N * 4 * 3);
  private readonly mCol = new Float32Array(MARK_N * 4 * 4);
  private readonly mBorn = new Float32Array(MARK_N).fill(-999);
  private mHead = 0;
  private readonly last: Array<{ x: number; z: number; on: boolean }> = [
    { x: 0, z: 0, on: false },
    { x: 0, z: 0, on: false },
  ];
  private clock = 0;
  private fadeT = 0;

  private readonly lines: HTMLDivElement | null;
  private linesOn = 0;
  private pulseV = 0;
  private readonly reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(scene: THREE.Scene) {
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(this.sPos, 3));
    sg.setAttribute('aSize', new THREE.BufferAttribute(this.sSize, 1));
    sg.setAttribute('aAlpha', new THREE.BufferAttribute(this.sAlpha, 1));
    sg.setAttribute('aTone', new THREE.BufferAttribute(this.sTone, 1));
    this.smokeMat = new THREE.ShaderMaterial({
      vertexShader: smokeVert,
      fragmentShader: smokeFrag,
      transparent: true,
      depthWrite: false,
      uniforms: { uScale: { value: 400 }, uColor: { value: new THREE.Color(0xc9c7c2) } },
    });
    this.smoke = new THREE.Points(sg, this.smokeMat);
    this.smoke.frustumCulled = false;
    this.smoke.visible = false;
    this.smoke.renderOrder = 6;
    scene.add(this.smoke);

    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(this.dPos, 3));
    dg.setAttribute('color', new THREE.BufferAttribute(this.dCol, 3));
    this.debris = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.26, sizeAttenuation: true, vertexColors: true }));
    this.debris.frustumCulled = false;
    this.debris.visible = false;
    scene.add(this.debris);

    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(this.mPos, 3));
    mg.setAttribute('color', new THREE.BufferAttribute(this.mCol, 4));
    const idx = new Uint16Array(MARK_N * 6);
    for (let i = 0; i < MARK_N; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    mg.setIndex(new THREE.BufferAttribute(idx, 1));
    const mm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
    this.marks = new THREE.Mesh(mg, mm);
    this.marks.frustumCulled = false;
    this.marks.visible = false;
    this.marks.renderOrder = 2;
    scene.add(this.marks);

    if (typeof document !== 'undefined' && !this.reduced) {
      const el = document.createElement('div');
      el.setAttribute('aria-hidden', 'true');
      el.style.cssText =
        'position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;transition:none;' +
        'background:repeating-conic-gradient(from 0deg at 50% 52%,rgba(255,255,255,0) 0deg 5.4deg,rgba(255,255,255,.34) 5.7deg 6.1deg,rgba(255,255,255,0) 6.4deg 11deg);' +
        '-webkit-mask-image:radial-gradient(ellipse at 50% 52%,transparent 34%,#000 82%);mask-image:radial-gradient(ellipse at 50% 52%,transparent 34%,#000 82%);';
      document.body.appendChild(el);
      this.lines = el;
    } else this.lines = null;
  }

  /** A crash at (x, y, z): a burst of glass, chrome, plastic and bits of the car's paint thrown the way it was going (vx, vz m/s). */
  crash(x: number, y: number, z: number, vx: number, vz: number, paint: number): void {
    const c = new THREE.Color(paint);
    const bits: Array<[number, number, number]> = [[c.r, c.g, c.b], [0.82, 0.9, 0.95], [0.62, 0.64, 0.66], [0.1, 0.1, 0.11]];
    const n = 16;
    for (let k = 0; k < n; k++) {
      const i = this.dHead;
      this.dHead = (this.dHead + 1) % DEBRIS_N;
      this.dPos[i * 3] = x + (Math.random() - 0.5) * 0.9;
      this.dPos[i * 3 + 1] = y + 0.4 + Math.random() * 0.5;
      this.dPos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.9;
      this.dVel[i * 3] = vx * 0.6 + (Math.random() - 0.5) * 7;
      this.dVel[i * 3 + 1] = 2 + Math.random() * 4.5;
      this.dVel[i * 3 + 2] = vz * 0.6 + (Math.random() - 0.5) * 7;
      this.dAge[i] = 0;
      this.dCol.set(bits[k % 4], i * 3);
    }
    this.debris.visible = true;
    (this.debris.geometry.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
  }

  private stepDebris(dt: number): void {
    if (!this.debris.visible) return;
    let live = 0;
    for (let i = 0; i < DEBRIS_N; i++) {
      if (this.dAge[i] >= 3.2) {
        this.dPos[i * 3 + 1] = -50;
        continue;
      }
      live++;
      this.dAge[i] += dt;
      this.dVel[i * 3 + 1] -= 14 * dt;
      this.dPos[i * 3] += this.dVel[i * 3] * dt;
      this.dPos[i * 3 + 1] += this.dVel[i * 3 + 1] * dt;
      this.dPos[i * 3 + 2] += this.dVel[i * 3 + 2] * dt;
      if (this.dPos[i * 3 + 1] < 0.06) {
        this.dPos[i * 3 + 1] = 0.06;
        this.dVel[i * 3 + 1] = Math.abs(this.dVel[i * 3 + 1]) * 0.25; // a small bounce, then it skids to a stop
        this.dVel[i * 3] *= 0.7;
        this.dVel[i * 3 + 2] *= 0.7;
      }
    }
    this.debris.visible = live > 0;
    (this.debris.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
  }

  /** A flash of the streaks for a close call (0..1). */
  pulse(v: number): void {
    this.pulseV = Math.max(this.pulseV, v);
  }

  update(dt: number, driving: PlayerDriving, camera: THREE.PerspectiveCamera, scene: THREE.Scene): void {
    this.clock += dt;
    this.wheels.update(dt, driving);
    const d = driving.d;
    const car = driving.car;
    // speed streaks: from about 55 % of the car's top speed, strongest flat out
    let want = 0;
    if (car) want = Math.max(0, Math.min(1, (Math.abs(d.forward) / driving.spec.vmax - 0.5) * 2.2)) * 0.8;
    want = Math.max(want, this.pulseV);
    this.pulseV = Math.max(0, this.pulseV - dt * 2.4);
    this.linesOn += (want - this.linesOn) * Math.min(1, dt * 6);
    this.stepDebris(dt);
    if (this.lines) {
      const o = this.linesOn < 0.02 ? 0 : this.linesOn;
      this.lines.style.opacity = o.toFixed(2);
      if (o > 0) this.lines.style.transform = `rotate(${((this.clock * 37) % 11).toFixed(1)}deg) scale(1.25)`;
    }

    if (!car) {
      this.smoke.visible = false;
      this.last[0].on = this.last[1].on = false;
      // marks stay and fade; the ring keeps fading while nobody drives
      this.fadeMarks(dt);
      return;
    }

    // rear wheels
    const sn = Math.sin(d.heading);
    const cs = Math.cos(d.heading);
    const back = car.halfLen * 0.6;
    const p = car.mesh.position;
    const tone = scene.fog instanceof THREE.Fog || scene.fog instanceof THREE.FogExp2 ? THREE.MathUtils.clamp(((scene.fog.color.r + scene.fog.color.g + scene.fog.color.b) / 3) * 1.5, 0.28, 1) : 1;
    (this.smokeMat.uniforms.uColor.value as THREE.Color).setRGB(0.8 * tone, 0.79 * tone, 0.77 * tone);
    this.smokeMat.uniforms.uScale.value = (window.innerHeight * (window.devicePixelRatio || 1) * 0.5) / Math.tan((camera.fov * Math.PI) / 360);
    for (let w = 0; w < 2; w++) {
      const side = w === 0 ? 1 : -1;
      const wx = p.x - sn * back + cs * 0.82 * side;
      const wz = p.z - cs * back - sn * 0.82 * side;
      const wy = p.y + 0.04;
      const L = this.last[w];
      if (d.skid > 0.3 && Math.abs(d.forward) > 2.5) {
        if (L.on) {
          const dx = wx - L.x;
          const dz = wz - L.z;
          const len = Math.hypot(dx, dz);
          if (len > 0.3) {
            this.addMark(L.x, L.z, wx, wz, wy, Math.min(1, d.skid * 1.2));
            L.x = wx;
            L.z = wz;
          } else if (len > 4) L.on = false;
        } else {
          L.x = wx;
          L.z = wz;
          L.on = true;
        }
      } else L.on = false;
    }
    // smoke
    if (d.skid > 0.25 && Math.abs(d.forward) > 2) {
      this.sCarry += dt * (14 + d.skid * 46);
      while (this.sCarry >= 1) {
        this.sCarry -= 1;
        const w = Math.random() < 0.5 ? 1 : -1;
        const i = this.sHead;
        this.sHead = (this.sHead + 1) % SMOKE_N;
        this.sPos[i * 3] = p.x - sn * back + cs * 0.82 * w + (Math.random() - 0.5) * 0.3;
        this.sPos[i * 3 + 1] = p.y + 0.25;
        this.sPos[i * 3 + 2] = p.z - cs * back - sn * 0.82 * w + (Math.random() - 0.5) * 0.3;
        this.sVel[i * 3] = d.vx * 0.12 + (Math.random() - 0.5) * 0.9;
        this.sVel[i * 3 + 1] = 0.5 + Math.random() * 0.7;
        this.sVel[i * 3 + 2] = d.vz * 0.12 + (Math.random() - 0.5) * 0.9;
        this.sAge[i] = 0;
        this.sLife[i] = 0.8 + Math.random() * 0.9;
        this.sSize[i] = 0.7;
        this.sA0[i] = 0.5 * Math.min(1, d.skid * 1.4);
        this.sAlpha[i] = this.sA0[i];
        this.sTone[i] = 0;
      }
    }
    // a wrecked car (hit hard a few times) smokes from under the hood, darker the worse it is
    const dmg = car.dmg ?? 0;
    if (dmg > 0.3) {
      this.eCarry += dt * (5 + dmg * 16);
      while (this.eCarry >= 1) {
        this.eCarry -= 1;
        const i = this.sHead;
        this.sHead = (this.sHead + 1) % SMOKE_N;
        const nose = car.halfLen * 0.55 * (d.forward < -1 ? -1 : 1);
        this.sPos[i * 3] = p.x + sn * nose + (Math.random() - 0.5) * 0.5;
        this.sPos[i * 3 + 1] = p.y + 0.95;
        this.sPos[i * 3 + 2] = p.z + cs * nose + (Math.random() - 0.5) * 0.5;
        this.sVel[i * 3] = d.vx * 0.15 + (Math.random() - 0.5) * 0.5;
        this.sVel[i * 3 + 1] = 1.1 + Math.random() * 0.9;
        this.sVel[i * 3 + 2] = d.vz * 0.15 + (Math.random() - 0.5) * 0.5;
        this.sAge[i] = 0;
        this.sLife[i] = 1.1 + Math.random() * 0.9;
        this.sSize[i] = 0.5;
        this.sA0[i] = 0.25 + dmg * 0.4;
        this.sAlpha[i] = this.sA0[i];
        this.sTone[i] = 0.55 + dmg * 0.45;
      }
    }
    let live = 0;
    for (let i = 0; i < SMOKE_N; i++) {
      if (this.sAge[i] >= this.sLife[i]) {
        this.sAlpha[i] = 0;
        continue;
      }
      live++;
      this.sAge[i] += dt;
      const t = this.sAge[i] / this.sLife[i];
      this.sPos[i * 3] += this.sVel[i * 3] * dt;
      this.sPos[i * 3 + 1] += this.sVel[i * 3 + 1] * dt;
      this.sPos[i * 3 + 2] += this.sVel[i * 3 + 2] * dt;
      this.sVel[i * 3] *= 1 - dt * 0.9;
      this.sVel[i * 3 + 2] *= 1 - dt * 0.9;
      this.sSize[i] = 0.7 + t * 2.6;
      this.sAlpha[i] = this.sA0[i] * (1 - t) * (1 - t);
    }
    this.smoke.visible = live > 0;
    const g = this.smoke.geometry;
    (g.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    (g.getAttribute('aSize') as THREE.BufferAttribute).needsUpdate = true;
    (g.getAttribute('aAlpha') as THREE.BufferAttribute).needsUpdate = true;
    (g.getAttribute('aTone') as THREE.BufferAttribute).needsUpdate = true;
    this.fadeMarks(dt);
  }

  private addMark(x0: number, z0: number, x1: number, z1: number, y: number, a: number): void {
    const i = this.mHead;
    this.mHead = (this.mHead + 1) % MARK_N;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz) || 1;
    const nx = (-dz / len) * 0.13;
    const nz = (dx / len) * 0.13;
    const v = [x0 + nx, y, z0 + nz, x0 - nx, y, z0 - nz, x1 + nx, y, z1 + nz, x1 - nx, y, z1 - nz];
    this.mPos.set(v, i * 12);
    for (let k = 0; k < 4; k++) this.mCol.set([0.04, 0.04, 0.045, 0.55 * a], i * 16 + k * 4);
    this.mBorn[i] = this.clock;
    this.marks.visible = true;
    (this.marks.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    (this.marks.geometry.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
  }

  private fadeMarks(dt: number): void {
    this.fadeT += dt;
    if (this.fadeT < 0.6 || !this.marks.visible) return;
    this.fadeT = 0;
    let any = false;
    for (let i = 0; i < MARK_N; i++) {
      const age = this.clock - this.mBorn[i];
      if (age < 0 || age > MARK_LIFE) {
        if (this.mCol[i * 16 + 3] > 0) for (let k = 0; k < 4; k++) this.mCol[i * 16 + k * 4 + 3] = 0;
        continue;
      }
      any = true;
      const a = this.mCol[i * 16 + 3];
      const target = (1 - age / MARK_LIFE) * 0.55;
      if (a > target) for (let k = 0; k < 4; k++) this.mCol[i * 16 + k * 4 + 3] = target;
    }
    (this.marks.geometry.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
    if (!any) this.marks.visible = false;
  }
}
