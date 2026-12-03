import * as THREE from 'three';
import type { WeatherState } from './weather';

/**
 * The weather you can see up close: rain and blown dust, each ONE draw call that follows the camera and is animated
 * entirely on the GPU (a box of points or streaks that wraps around the camera as it moves, so there is no per-frame
 * CPU work and nothing to allocate). Both are invisible (not drawn at all) when there is no rain or dust, and they fade
 * out indoors.
 *
 *  - rain: 1,400 streaks, long and fast, leaning with the wind; thinner and fewer on the Low graphics tier;
 *  - dust: 1,500 small tan motes streaming on the wind (the haze itself is fog and sky tint; these are the grit in it).
 */

const BOX = 34; // metres across the box the particles live in
const HEIGHT = 20;

const RAIN_VS = /* glsl */ `
attribute float aEnd;
attribute float aSeed;
uniform float uTime, uSpeed, uBox, uHeight, uLen;
uniform vec3 uCam;
uniform vec2 uWind;
varying float vA;
void main() {
  // fall: each streak wraps in y; the box wraps in x and z around the camera so it always surrounds the viewer
  float fallSpeed = uSpeed * (0.85 + 0.3 * aSeed);
  vec3 p = position;
  p.y = mod(p.y - uTime * fallSpeed, uHeight);
  p.xz += uWind * uTime * 0.5;
  p.xz = mod(p.xz - uCam.xz + 0.5 * uBox, uBox) - 0.5 * uBox + uCam.xz;
  p.y += uCam.y - 4.0;
  // the streak leans against the wind: its tail trails upwind and up
  vec3 dir = normalize(vec3(uWind.x * 0.5, -fallSpeed, uWind.y * 0.5));
  p -= dir * aEnd * uLen * (0.7 + 0.6 * aSeed);
  vA = (1.0 - aEnd) * (0.25 + 0.75 * aSeed) * smoothstep(0.0, 3.0, p.y - (uCam.y - 4.0)) ;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const RAIN_FS = /* glsl */ `
uniform float uOpacity;
uniform vec3 uColor;
varying float vA;
void main() { gl_FragColor = vec4(uColor, vA * uOpacity); }`;

const DUST_VS = /* glsl */ `
attribute float aSeed;
uniform float uTime, uBox, uSize, uPx;
uniform vec3 uCam;
uniform vec2 uWind;
varying float vA;
void main() {
  vec3 p = position;
  // streaming on the wind with a slow swirl; the box wraps around the camera
  p.xz += uWind * uTime * 0.6;
  p.x += sin(uTime * 0.4 + aSeed * 40.0) * 1.2;
  p.y += sin(uTime * 0.3 + aSeed * 17.0) * 0.8;
  p.xz = mod(p.xz - uCam.xz + 0.5 * uBox, uBox) - 0.5 * uBox + uCam.xz;
  p.y = uCam.y - 1.5 + mod(p.y + uTime * 0.05 * aSeed, 9.0);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float d = -mv.z;
  vA = (0.25 + 0.55 * aSeed) * smoothstep(0.8, 4.0, d) * (1.0 - smoothstep(18.0, 32.0, d));
  gl_PointSize = clamp(uSize * (0.4 + aSeed) * uPx / max(d, 0.5), 1.5, 36.0);
  gl_Position = projectionMatrix * mv;
}`;
const DUST_FS = /* glsl */ `
uniform float uOpacity;
uniform vec3 uColor;
varying float vA;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = (1.0 - smoothstep(0.0, 1.0, r)) * vA * uOpacity;
  gl_FragColor = vec4(uColor, a);
}`;

export class WeatherFx {
  readonly rain: THREE.LineSegments;
  readonly dust: THREE.Points;
  private readonly rainU = {
    uTime: { value: 0 },
    uSpeed: { value: 24 },
    uBox: { value: BOX },
    uHeight: { value: HEIGHT },
    uLen: { value: 1.2 },
    uCam: { value: new THREE.Vector3() },
    uWind: { value: new THREE.Vector2() },
    uOpacity: { value: 0 },
    uColor: { value: new THREE.Color(0xbfd0e4) },
  };
  private readonly dustU = {
    uTime: { value: 0 },
    uBox: { value: BOX },
    uSize: { value: 0.08 },
    uPx: { value: 700 },
    uCam: { value: new THREE.Vector3() },
    uWind: { value: new THREE.Vector2() },
    uOpacity: { value: 0 },
    uColor: { value: new THREE.Color(0xd9b98a) },
  };
  private density = 1;

  constructor(scene: THREE.Scene) {
    // rain
    const nR = 1400;
    const rp = new Float32Array(nR * 2 * 3);
    const re = new Float32Array(nR * 2);
    const rs = new Float32Array(nR * 2);
    let s = 7;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (let i = 0; i < nR; i++) {
      const x = (rnd() - 0.5) * BOX;
      const y = rnd() * HEIGHT;
      const z = (rnd() - 0.5) * BOX;
      const seed = rnd();
      for (let k = 0; k < 2; k++) {
        const o = i * 2 + k;
        rp.set([x, y, z], o * 3);
        re[o] = k;
        rs[o] = seed;
      }
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    rg.setAttribute('aEnd', new THREE.BufferAttribute(re, 1));
    rg.setAttribute('aSeed', new THREE.BufferAttribute(rs, 1));
    this.rain = new THREE.LineSegments(
      rg,
      new THREE.ShaderMaterial({ uniforms: this.rainU, vertexShader: RAIN_VS, fragmentShader: RAIN_FS, transparent: true, depthWrite: false, fog: false })
    );
    this.rain.frustumCulled = false;
    this.rain.renderOrder = 5;
    this.rain.visible = false;
    scene.add(this.rain);
    // dust
    const nD = 1500;
    const dp = new Float32Array(nD * 3);
    const ds = new Float32Array(nD);
    for (let i = 0; i < nD; i++) {
      dp.set([(rnd() - 0.5) * BOX, rnd() * 9, (rnd() - 0.5) * BOX], i * 3);
      ds[i] = rnd();
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    dg.setAttribute('aSeed', new THREE.BufferAttribute(ds, 1));
    this.dust = new THREE.Points(
      dg,
      new THREE.ShaderMaterial({ uniforms: this.dustU, vertexShader: DUST_VS, fragmentShader: DUST_FS, transparent: true, depthWrite: false, fog: false })
    );
    this.dust.frustumCulled = false;
    this.dust.renderOrder = 5;
    this.dust.visible = false;
    scene.add(this.dust);
  }

  /** Low graphics: fewer streaks and motes (the geometry draws a prefix of its vertices). */
  setDensity(d: number): void {
    this.density = d;
    this.rain.geometry.setDrawRange(0, Math.floor(1400 * d) * 2);
    this.dust.geometry.setDrawRange(0, Math.floor(1500 * d));
  }

  /** `outdoor` 0..1 (0 inside a building); `day` 0..1 tints the rain and dust by the light. */
  update(t: number, camera: THREE.Camera, w: WeatherState, outdoor: number, day: number): void {
    const rain = w.rain * outdoor;
    const dust = Math.max(0, w.dust - 0.12) * outdoor;
    const rv = rain > 0.01;
    const dv = dust > 0.02;
    this.rain.visible = rv;
    this.dust.visible = dv;
    const cam = camera.position;
    if (rv) {
      const u = this.rainU;
      u.uTime.value = t;
      u.uCam.value.copy(cam);
      u.uWind.value.copy(w.wind);
      u.uOpacity.value = 0.5 * rain * (0.6 + 0.4 * day);
      u.uColor.value.setRGB(0.55 + 0.35 * day, 0.62 + 0.3 * day, 0.72 + 0.2 * day);
    }
    if (dv) {
      const u = this.dustU;
      u.uTime.value = t;
      u.uCam.value.copy(cam);
      u.uWind.value.copy(w.wind);
      u.uOpacity.value = Math.min(1, dust * 1.2) * (0.3 + 0.7 * day);
      u.uSize.value = 0.05 + dust * 0.07;
      u.uColor.value.setRGB(0.62 + 0.28 * day, 0.5 + 0.28 * day, 0.35 + 0.25 * day);
      // gl_PointSize is in pixels: world size * (pixels per radian of the lens)
      const cam3 = camera as THREE.PerspectiveCamera;
      const fov = cam3.isPerspectiveCamera ? (cam3.fov * Math.PI) / 180 : 1;
      u.uPx.value = (window.innerHeight * Math.min(window.devicePixelRatio || 1, 2)) / (2 * Math.tan(fov / 2));
    }
  }
}
