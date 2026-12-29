import * as THREE from 'three';

/**
 * Fire, its smoke, the water that puts it out and the steam that comes off it, in one draw of points. The shader gives each its shape: a flame is a tongue that licks up and
 * goes from yellow to red at its edges, smoke is a ragged puff. A flame covers part of what is behind it as well as shining, so a hundred of them are orange and not white.
 * Nothing is drawn while nothing burns.
 */
const N = 620;
const VERT = `
attribute float aSize;
attribute vec4 aColor;
attribute float aKind;
varying vec4 vColor;
varying float vKind;
varying float vSeed;
uniform float uScale;
void main() {
  vColor = aColor;
  vKind = floor(aKind);
  vSeed = fract(aKind) * 40.0;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize <= 0.0 ? 0.0 : clamp(aSize * uScale / max(0.6, -mv.z), 1.0, 900.0);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
varying vec4 vColor;
varying float vKind;
varying float vSeed;
uniform float uTime;
float blHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float blNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(blHash(i), blHash(i + vec2(1.0, 0.0)), f.x), mix(blHash(i + vec2(0.0, 1.0)), blHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float a, glow = 0.0;
  vec3 c = vColor.rgb;
  if (vKind > 2.5) {
    // a tongue of flame: wide below, drawn out above, its edge eaten away by what rises through it
    float up = 0.5 - p.y * 0.5;
    float lick = blNoise(vec2(p.x * 2.2 + vSeed, p.y * 1.7 + uTime * 3.4 + vSeed)) - 0.5;
    p.x += lick * 0.9 * up;
    float w = mix(0.78, 0.16, smoothstep(0.12, 1.0, up));
    float body = 1.0 - length(vec2(p.x / w, (up - 0.34) / (up > 0.34 ? 0.66 : 0.34)));
    a = smoothstep(0.0, 0.42, body + lick * 0.35) * vColor.a;
    c = mix(c * vec3(0.95, 0.42, 0.22), c * vec3(1.05, 1.1, 1.5), smoothstep(0.12, 0.7, body));
    glow = 0.42;
  } else {
    float d = length(p);
    a = smoothstep(1.0, 0.1, d);
    if (vKind < 0.5) a *= smoothstep(0.12, 0.62, blNoise(p * 2.1 + vSeed) * 0.62 + blNoise(p * 4.6 - vSeed) * 0.38 + (1.0 - d) * 0.32);
    a *= vColor.a;
    glow = vKind < 0.5 ? 0.0 : vKind < 1.5 ? 0.25 : 1.0;
  }
  gl_FragColor = vec4(c * a, a * (1.0 - glow));
}`;

/** Something that burns. */
export interface Fire {
  x: number;
  y: number;
  z: number;
  /** How wide the burning thing is, metres. */
  r: number;
  /** 0 to 1: how high it burns now, and what it is growing to. */
  level: number;
  to: number;
  /** How much of the water it needed it has had, 0 to 1. */
  wet: number;
  /** Seconds of fuel left. */
  fuel: number;
  /** What it burns on: the fire goes where that goes, at this point of it. */
  on?: THREE.Object3D;
  at?: THREE.Vector3;
  out: boolean;
}

type Kind = 'flame' | 'smoke' | 'steam' | 'water' | 'spark' | 'light';

export class Blaze {
  readonly fires: Fire[] = [];
  readonly mesh: THREE.Points;
  private readonly mat: THREE.ShaderMaterial;
  private readonly pos = new Float32Array(N * 3);
  private readonly size = new Float32Array(N);
  private readonly col = new Float32Array(N * 4);
  /** What each is (0 smoke, 1 water, 2 a spark or a glow, 3 a flame) and, after the point, which one of them. */
  private readonly what = new Float32Array(N);
  private clock = 0;
  private readonly vel = new Float32Array(N * 3);
  private readonly age = new Float32Array(N).fill(1);
  private readonly life = new Float32Array(N).fill(1);
  private readonly s0 = new Float32Array(N);
  private readonly s1 = new Float32Array(N);
  private readonly kind: Kind[] = new Array(N).fill('smoke');
  private head = 0;
  private carry = 0;
  private readonly tmp = new THREE.Vector3();

  constructor(scene: THREE.Object3D) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 4));
    g.setAttribute('aKind', new THREE.BufferAttribute(this.what, 1));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, uniforms: { uScale: { value: 700 }, uTime: { value: 0 } },
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    });
    this.mesh = new THREE.Points(g, this.mat);
    this.mesh.name = 'blaze';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
    this.mesh.visible = false;
    this.mesh.userData.dynamic = true;
    scene.add(this.mesh);
  }

  /** Something catches fire. */
  light(x: number, y: number, z: number, r: number, fuel: number, on?: THREE.Object3D, at?: THREE.Vector3): Fire {
    const f: Fire = { x, y, z, r, level: 0.08, to: 1, wet: 0, fuel, on, at, out: false };
    this.fires.push(f);
    return f;
  }

  private puff(kind: Kind, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, s0: number, s1: number): void {
    const i = this.head;
    this.head = (this.head + 1) % N;
    this.kind[i] = kind;
    this.pos.set([x, y, z], i * 3);
    this.vel.set([vx, vy, vz], i * 3);
    this.age[i] = 0;
    this.life[i] = life;
    this.s0[i] = s0;
    this.s1[i] = s1;
    this.what[i] = (kind === 'flame' ? 3 : kind === 'spark' || kind === 'light' ? 2 : kind === 'water' ? 1 : 0) + 0.02 + Math.random() * 0.95;
  }

  /** Smoke from under a wreck's hood, thicker and darker the worse it is (`bad` 0 to 1). */
  wisp(x: number, y: number, z: number, bad: number): void {
    const R = Math.random;
    this.puff(bad > 0.55 ? 'smoke' : 'steam', x + (R() - 0.5) * 0.7, y, z + (R() - 0.5) * 0.7, 0.4 + R() * 0.3, 1 + R() * 0.8, 0.15, 1.8 + R() * 1.2, 0.35, 1.1 + bad * 1.6);
  }

  /** It blows up: a ball of fire `big` metres wide, burning bits and a black cloud. */
  boom(x: number, y: number, z: number, big: number, vx = 0, vz = 0): void {
    const R = Math.random;
    for (let i = 0; i < 46; i++) {
      const u = R() * Math.PI * 2, w = Math.sqrt(R()), q = big * 0.42;
      this.puff('flame', x + Math.cos(u) * w * q, y + 0.4 + R() * q * 0.7, z + Math.sin(u) * w * q, Math.cos(u) * w * big * 0.9 + vx * 0.12, 1.5 + R() * big * 0.8, Math.sin(u) * w * big * 0.9 + vz * 0.12, 0.45 + R() * 0.6, big * 0.3, big * (0.4 + R() * 0.25));
    }
    for (let i = 0; i < 34; i++) {
      const u = R() * Math.PI * 2, w = Math.sqrt(R());
      this.puff('smoke', x + Math.cos(u) * w * big * 0.3, y + 0.6 + R() * big * 0.4, z + Math.sin(u) * w * big * 0.3, Math.cos(u) * w * big * 0.35, 1.4 + R() * big * 0.45, Math.sin(u) * w * big * 0.35, 2.6 + R() * 2.4, big * 0.25, big * (0.7 + R() * 0.4));
    }
    for (let i = 0; i < 44; i++) {
      const u = R() * Math.PI * 2, w = 0.4 + R();
      this.puff('spark', x, y + 0.6, z, Math.cos(u) * w * big * 1.3, 3 + R() * big * 1.5, Math.sin(u) * w * big * 1.3, 0.8 + R() * 1.3, 0.16, 0.05);
    }
    for (let i = 0; i < 3; i++) this.puff('light', x, y + 1, z, 0, 0, 0, 0.35 + i * 0.12, big * 2.6, big * 3.4);
  }

  /** Water from a nozzle at `from` onto `to` for `dt` seconds. */
  spray(from: THREE.Vector3, to: THREE.Vector3, dt: number, thick = 1): void {
    const dx = to.x - from.x, dz = to.z - from.z, d = Math.max(1, Math.hypot(dx, dz)), t = 0.35 + d * 0.045, g = 9.8;
    const vy = (to.y - from.y + 0.5 * g * t * t) / t;
    const n = Math.min(6, Math.floor(dt * 130 + Math.random()));
    for (let i = 0; i < n; i++) {
      const u = Math.random() * dt, j = (): number => (Math.random() - 0.5) * 0.7;
      const vx = dx / t + j(), vz = dz / t + j(), w = vy + j();
      this.puff('water', from.x + vx * u, from.y + w * u, from.z + vz * u, vx, w, vz, t * (0.96 + Math.random() * 0.08), 0.13 * thick, 0.42 * thick);
    }
    if (Math.random() < dt * 9) this.puff('steam', to.x + (Math.random() - 0.5) * 2, to.y + 0.3, to.z + (Math.random() - 0.5) * 2, 0, 1.6, 0, 2.2, 0.7, 2.6);
  }

  /** A broken main at (x, y, z) that throws its water `high` metres up, and what comes down again. */
  gush(x: number, y: number, z: number, high: number, dt: number): void {
    const R = Math.random, up = Math.sqrt(2 * 9.8 * Math.max(0.2, high));
    for (let i = Math.min(8, Math.floor(dt * 110 + R())); i > 0; i--) {
      const u = R() * Math.PI * 2, out = 0.25 + R() * 1.5, v = up * (0.72 + R() * 0.3);
      this.puff('water', x, y, z, Math.cos(u) * out, v, Math.sin(u) * out, (v / 9.8) * 2, 0.2, 0.62);
    }
    if (R() < dt * 14) this.puff('steam', x + (R() - 0.5) * 2, y + high * (0.7 + R() * 0.3), z + (R() - 0.5) * 2, 0.6, 0.2, 0.2, 2.4, 0.9, 3.4);
    if (R() < dt * 10) this.puff('steam', x + (R() - 0.5) * 3, y, z + (R() - 0.5) * 3, 0.3, 0.8, 0.1, 1.6, 0.6, 2.2);
  }

  /** `tone`: how light it is outside, 0 to 1 (smoke is as light as the day is). */
  update(dt: number, camera: THREE.PerspectiveCamera, tone: number): void {
    const R = Math.random;
    this.carry += dt;
    this.clock = (this.clock + dt) % 120;
    const beat = this.carry > 0.033;
    for (let k = this.fires.length - 1; k >= 0; k--) {
      const f = this.fires[k];
      if (f.on) {
        this.tmp.copy(f.at ?? this.tmp.set(0, 0.8, 0)).applyQuaternion(f.on.quaternion).add(f.on.position);
        f.x = this.tmp.x;
        f.y = this.tmp.y;
        f.z = this.tmp.z;
      }
      f.fuel -= dt;
      const want = f.wet >= 1 || f.fuel <= 0 ? 0 : f.to * (1 - f.wet * 0.75);
      f.level += (want - f.level) * Math.min(1, dt * (want > f.level ? 0.5 : 1.1));
      if (want === 0 && f.level < 0.03) {
        f.out = true;
        this.fires.splice(k, 1);
        continue;
      }
      // far from the eye it needs fewer puffs, and past half a mile none
      const far = Math.hypot(f.x - camera.position.x, f.z - camera.position.z);
      if (!beat || far > 900) continue;
      const n = f.level * (far > 250 ? 0.45 : 1) * Math.min(2.2, 0.7 + f.r * 0.35), q = f.r * 0.5;
      for (let i = n * 2.6; i > R(); i--) {
        const u = R() * Math.PI * 2, w = Math.sqrt(R()) * q;
        this.puff('flame', f.x + Math.cos(u) * w, f.y + R() * 0.25, f.z + Math.sin(u) * w, (R() - 0.5) * 0.6, 1.5 + R() * 2.2 * (0.5 + f.level), (R() - 0.5) * 0.6, 0.5 + R() * 0.5, 0.85 + f.r * 0.42, 0.5 + f.r * 0.2);
      }
      if (R() < n * 0.62) this.puff('smoke', f.x + (R() - 0.5) * q, f.y + 1 + f.level, f.z + (R() - 0.5) * q, 0.7 + R() * 0.5, 2.2 + R() * 1.4, 0.3 + R() * 0.4, 3.6 + R() * 2.4, 0.7 + f.r * 0.2, 3 + f.r * 1.1);
      if (R() < n * 0.3) this.puff('spark', f.x, f.y + 0.5, f.z, (R() - 0.5) * 2.4, 2.6 + R() * 3, (R() - 0.5) * 2.4, 0.7 + R(), 0.09, 0.03);
      if (R() < 0.5) this.puff('light', f.x, f.y + 0.4, f.z, 0, 0, 0, 0.16, f.r * 3.4 * (0.6 + f.level * 0.5), f.r * 3.4);
      if (f.wet > 0.25 && R() < 0.5) this.puff('steam', f.x + (R() - 0.5) * q * 2, f.y + 0.4, f.z + (R() - 0.5) * q * 2, 0.4, 1.9 + R(), 0.2, 2.6, 0.8, 3.2);
    }
    if (beat) this.carry = 0;
    let live = 0;
    const lit = 0.72 + 0.4 * tone; // (by night the same flame is bright enough)
    for (let i = 0; i < N; i++) {
      if (this.age[i] >= this.life[i]) {
        this.size[i] = 0;
        continue;
      }
      live++;
      this.age[i] += dt;
      const t = Math.min(1, this.age[i] / this.life[i]), k = this.kind[i], p = i * 3, c = i * 4;
      this.pos[p] += this.vel[p] * dt;
      this.pos[p + 1] += this.vel[p + 1] * dt;
      this.pos[p + 2] += this.vel[p + 2] * dt;
      this.size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * (k === 'smoke' || k === 'steam' ? Math.sqrt(t) : t);
      if (k === 'water') this.vel[p + 1] -= 9.8 * dt;
      else if (k === 'spark') {
        this.vel[p + 1] -= 6 * dt;
        if (this.pos[p + 1] < 0.05) this.vel[p + 1] = Math.abs(this.vel[p + 1]) * 0.3;
      } else if (k !== 'light') {
        this.vel[p] *= 1 - 0.7 * dt;
        this.vel[p + 2] *= 1 - 0.7 * dt;
      }
      if (k === 'flame') this.col.set([1.12 * lit, (0.72 - t * 0.34) * lit, (0.24 - t * 0.16) * lit, Math.min(1, t * 9) * Math.min(1, (1 - t) * 2.2) * 0.86], c);
      else if (k === 'light') this.col.set([1, 0.42, 0.1, (0.05 + 0.03 * tone) * (1 - t)], c);
      else if (k === 'spark') this.col.set([1.6, 0.8, 0.25, 1 - t], c);
      else if (k === 'water') this.col.set([0.62 * (0.4 + tone * 0.6), 0.74 * (0.4 + tone * 0.6), 0.86 * (0.4 + tone * 0.6), 0.5 * (1 - t * 0.6)], c);
      else {
        const v = k === 'steam' ? 0.72 * (0.25 + tone * 0.75) : 0.035 + 0.055 * tone + 0.05 * t;
        this.col.set([v, v, v * 1.02, (k === 'steam' ? 0.3 : 0.58) * Math.min(1, t * 6) * (1 - t)], c);
      }
    }
    this.mesh.visible = live > 0;
    if (!live) return;
    this.mat.uniforms.uTime.value = this.clock;
    this.mat.uniforms.uScale.value = (innerHeight * (devicePixelRatio || 1) * 0.5) / Math.tan((camera.fov * Math.PI) / 360);
    for (const n of ['position', 'aSize', 'aColor', 'aKind']) (this.mesh.geometry.getAttribute(n) as THREE.BufferAttribute).needsUpdate = true;
  }
}
