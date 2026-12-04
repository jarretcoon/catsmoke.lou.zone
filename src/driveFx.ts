/**
 * What the road and the screen show while Lou drives hard: tyre smoke, skid marks that stay on the asphalt and fade,
 * and speed streaks at the screen's edge. Two draw calls (smoke, marks) while driving, none otherwise.
 */
import * as THREE from 'three';
import type { PlayerDriving } from './driving';

const SMOKE_N = 64;
const MARK_N = 260; // quads in the ring
const MARK_LIFE = 40; // seconds a mark stays

const smokeVert = `
attribute float aSize;
attribute float aAlpha;
varying float vAlpha;
uniform float uScale;
void main() {
  vAlpha = aAlpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = max(1.0, aSize * uScale / max(0.5, -mv.z));
  gl_Position = projectionMatrix * mv;
}`;
const smokeFrag = `
uniform vec3 uColor;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  float a = smoothstep(1.0, 0.15, d) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColor, a);
}`;

export class DriveFx {
  private readonly smoke: THREE.Points;
  private readonly smokeMat: THREE.ShaderMaterial;
  private readonly sPos = new Float32Array(SMOKE_N * 3);
  private readonly sSize = new Float32Array(SMOKE_N);
  private readonly sAlpha = new Float32Array(SMOKE_N);
  private readonly sA0 = new Float32Array(SMOKE_N);
  private readonly sVel = new Float32Array(SMOKE_N * 3);
  private readonly sAge = new Float32Array(SMOKE_N).fill(99);
  private readonly sLife = new Float32Array(SMOKE_N).fill(1);
  private sHead = 0;
  private sCarry = 0;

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

  /** A flash of the streaks for a close call (0..1). */
  pulse(v: number): void {
    this.pulseV = Math.max(this.pulseV, v);
  }

  update(dt: number, driving: PlayerDriving, camera: THREE.PerspectiveCamera, scene: THREE.Scene): void {
    this.clock += dt;
    const d = driving.d;
    const car = driving.car;
    // speed streaks: from about 55 % of the car's top speed, strongest flat out
    let want = 0;
    if (car) want = Math.max(0, Math.min(1, (Math.abs(d.forward) / driving.spec.vmax - 0.5) * 2.2)) * 0.8;
    want = Math.max(want, this.pulseV);
    this.pulseV = Math.max(0, this.pulseV - dt * 2.4);
    this.linesOn += (want - this.linesOn) * Math.min(1, dt * 6);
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
