// The city's lights as they are seen from high up at night (`?map=real`): lamps strung along every street the map draws, head and tail lights moving between
// them, lamps over the parking lots, porches and signs, and past the mapped ground the valley's own mile grid of roads and houses out to the mountains.
// One draw of points; the cars move in the shader. Under them lies one dark sheet, because the real ground is black at night and ours is lit enough to walk on.
// Both fade in with height and are off below LOW_M, so nobody on the street sees them or pays for them. Real photographs from the Strat's deck were the model.
import * as THREE from 'three';
import * as R from '../world/realScale.ts';
import { rng } from '../world/textures.ts';
import type { RealMapData } from './mapDrawing.ts';

/** No lights below this (250 feet), all of them from HIGH_M up. */
const LOW_M = 76;
const HIGH_M = 150;
/** The valley's section lines: a big road every mile, east and north of the south end of the Boulevard. */
const MILE = R.MILE_M;
/** How far out from the middle of the Strip the valley is lit (m). */
const VALLEY_M = 13500;
const MID = { x: 250, z: 900 };
/** The airport's dark ground east of the mapped box: [x0, x1, z0, z1]. */
const AIRPORT = [1900, 4300, 2000, 5300];

const WARM = [255, 176, 92];
const LED = [255, 236, 208];
const COOL = [214, 230, 255];
const SIGNS = [[255, 60, 70], [80, 130, 255], [90, 255, 170], [255, 90, 200], [255, 200, 60]];

/** The points, gathered: where each is, how it moves (dx, dz, where in its run it starts, runs a second), its colour and strength. */
class Lights {
  readonly at: number[] = [];
  readonly move: number[] = [];
  readonly tint: number[] = [];
  add(x: number, y: number, z: number, c: readonly number[], strength: number): void {
    this.at.push(x, R.y(x, z) + y, z);
    this.move.push(0, 0, 0, 0);
    this.tint.push(c[0], c[1], c[2], Math.min(255, strength * 128));
  }
  car(x: number, z: number, dx: number, dz: number, start: number, speed: number, strength: number): void {
    this.at.push(x, R.y(x, z) + 1.4, z);
    this.move.push(dx, dz, start, speed / Math.hypot(dx, dz));
    this.tint.push(255, 255, 255, Math.min(255, strength * 128));
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute('move', new THREE.Float32BufferAttribute(this.move, 4));
    g.setAttribute('tint', new THREE.BufferAttribute(new Uint8Array(this.tint), 4, true));
    return g;
  }
}

/** Lamps every `step` metres along a -> b, on the sides given (metres to the right of the way), and what they look like. */
function lamps(l: Lights, r: () => number, a: readonly [number, number], b: readonly [number, number], step: number, sides: readonly number[], c: readonly number[], strength: number): void {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const len = Math.hypot(dx, dz);
  if (len < 1) return;
  const [ux, uz] = [dx / len, dz / len];
  for (const [i, s] of sides.entries())
    for (let d = step * (0.25 + 0.5 * i + 0.2 * r()); d < len; d += step) l.add(a[0] + ux * d - uz * s, 8, a[1] + uz * d + ux * s, c, strength * (0.8 + 0.4 * r()));
}

/** Cars on a -> b, one for every `gap` metres, each on its own side of the middle. */
function cars(l: Lights, r: () => number, a: readonly [number, number], b: readonly [number, number], gap: number, wide: number, speed: number): void {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const len = Math.hypot(dx, dz);
  if (len < 40) return;
  for (let n = len / gap; n > r(); n--) {
    const s = (r() - 0.5) * wide;
    l.car(a[0] - (dz / len) * s, a[1] + (dx / len) * s, dx, dz, r(), speed * (0.75 + 0.5 * r()), 0.85);
  }
}

function mapped(l: Lights, r: () => number, data: RealMapData): void {
  for (const [w, p] of data.roads) {
    const c = r() < 0.6 ? WARM : LED;
    for (let i = 2; i < p.length; i += 2) {
      const a = [p[i - 2], p[i - 1]] as const;
      const b = [p[i], p[i + 1]] as const;
      if (w >= 11) {
        // the wide ones are one-way halves of a divided road: they are driven as they are drawn
        lamps(l, r, a, b, 40, [w / 2 + 1, -w / 2 - 1], c, 1.1);
        cars(l, r, a, b, w >= 14 ? 11 : 26, w * 0.7, 15);
      } else {
        lamps(l, r, a, b, w >= 7 ? 50 : 90, [w / 2 + 1], c, w >= 7 ? 0.75 : 0.4);
        if (w >= 7) {
          cars(l, r, a, b, 170, 2, 10);
          cars(l, r, b, a, 170, 2, 10);
          // the porches and windows along it
          for (const s of [-17, 17]) lamps(l, r, a, b, 34, [s], WARM, 0.35);
        }
      }
    }
  }
  for (const ring of data.lots) {
    let [x0, x1, z0, z1] = [1e9, -1e9, 1e9, -1e9];
    for (let i = 0; i < ring.length; i += 2) [x0, x1, z0, z1] = [Math.min(x0, ring[i]), Math.max(x1, ring[i]), Math.min(z0, ring[i + 1]), Math.max(z1, ring[i + 1])];
    for (let x = x0 + 12; x < x1; x += 30)
      for (let z = z0 + 12; z < z1; z += 30) {
        let hit = false;
        for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2)
          if (ring[i + 1] > z !== ring[j + 1] > z && x < ((ring[j] - ring[i]) * (z - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) hit = !hit;
        if (hit) l.add(x, 9, z, COOL, 0.8);
      }
  }
  // round the feet of the bigger buildings: doors, wall lamps, and a sign in colour now and then
  for (const p of data.buildings)
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      const len = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]);
      for (let d = 10 * r() + 4; d < len; d += 18 + 16 * r()) {
        const f = d / len;
        const sign = r() < 0.14;
        l.add(p[i] + (p[j] - p[i]) * f, sign ? 7 : 4, p[i + 1] + (p[j + 1] - p[i + 1]) * f, sign ? SIGNS[Math.floor(r() * SIGNS.length)] : r() < 0.5 ? LED : WARM, sign ? 1.2 : 0.5);
      }
    }
}

/** Past the mapped ground: the big roads on the section lines, the smaller ones half way, houses between. */
function valley(l: Lights, r: () => number, box: readonly number[]): void {
  const dark = (x: number, z: number): boolean => (x > box[0] && x < box[2] - 200 && z > box[1] && z < box[3]) || (x > AIRPORT[0] && x < AIRPORT[1] && z > AIRPORT[2] && z < AIRPORT[3]) || Math.hypot(x - MID.x, z - MID.z) > VALLEY_M;
  const n = Math.ceil(VALLEY_M / MILE) + 1;
  const run = (ax: number, az: number, bx: number, bz: number, big: boolean): void => {
    const parts = 8;
    for (let i = 0; i < parts; i++) {
      const a = [ax + ((bx - ax) * i) / parts, az + ((bz - az) * i) / parts] as const;
      const b = [ax + ((bx - ax) * (i + 1)) / parts, az + ((bz - az) * (i + 1)) / parts] as const;
      if (dark((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;
      lamps(l, r, a, b, big ? 58 : 80, big ? [14, -14] : [8], r() < 0.7 ? WARM : LED, big ? 1 : 0.7);
      if (big) for (const [p, q] of [[a, b], [b, a]] as const) cars(l, r, p, q, 95, 10, 17);
    }
  };
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++)
      for (const half of [0, 0.5]) {
        const [x, z] = [R.WELCOME_X + (i + half) * MILE, (j + half) * MILE];
        run(x, j * MILE, x, (j + 1) * MILE, !half);
        run(R.WELCOME_X + i * MILE, z, R.WELCOME_X + (i + 1) * MILE, z, !half);
      }
  // a quarter of a mile at a time: some of it built full, some of it half, some still desert or a park
  const q = MILE / 4;
  for (let x = MID.x - VALLEY_M; x < MID.x + VALLEY_M; x += q)
    for (let z = MID.z - VALLEY_M; z < MID.z + VALLEY_M; z += q) {
      const out = Math.hypot(x - MID.x, z - MID.z) / VALLEY_M;
      const full = r() < 0.12 + 0.3 * out ** 3 ? 0 : 0.45 + 0.55 * r();
      for (let k = 0; k < (out < 0.4 ? 46 : 20) * full; k++) {
        const [px, pz] = [x + r() * q, z + r() * q];
        if (!dark(px, pz)) l.add(px, 4, pz, r() < 0.68 ? WARM : r() < 0.7 ? LED : COOL, 0.35 + 0.5 * r());
      }
    }
}

export class CityLights {
  private readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly sheet: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

  constructor(scene: THREE.Scene) {
    // both are made now, empty, so that their shaders are compiled with all the others before the game starts
    const empty = new Lights();
    empty.add(0, 0, 0, LED, 0);
    this.points = new THREE.Points(
      empty.geometry(),
      new THREE.ShaderMaterial({
        uniforms: { uUp: { value: 0 }, uTime: { value: 0 }, uPx: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute vec4 move;
          attribute vec4 tint;
          uniform float uUp; uniform float uTime; uniform float uPx;
          varying vec3 vCol;
          void main() {
            vec3 p = position;
            vec3 c = tint.rgb * tint.rgb;
            float k = tint.a * 2.0 * uUp;
            if (move.w > 0.0) {
              float f = fract(move.z + uTime * move.w);
              p.xz += move.xy * f;
              // coming: white; going: red
              c = dot(move.xy, cameraPosition.xz - p.xz) > 0.0 ? vec3(1.0, 0.93, 0.8) : vec3(0.95, 0.05, 0.03);
              k *= smoothstep(0.0, 0.03, f) * smoothstep(1.0, 0.97, f);
            }
            vec4 v = viewMatrix * vec4(p, 1.0);
            float d = length(v.xyz);
            // what is near has its own lamps; far off the air takes some
            k *= smoothstep(140.0, 300.0, d) * exp(-d * 0.00015);
            float size = 2600.0 / d;
            gl_PointSize = clamp(size, 1.7, 5.0) * uPx;
            // a point cannot be drawn smaller than it is: it goes dimmer instead
            vCol = c * k * clamp(0.45 + size * 0.45, 0.45, 1.5);
            gl_Position = k > 0.002 ? projectionMatrix * v : vec4(0.0, 0.0, 2.0, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          varying vec3 vCol;
          void main() {
            float r = length(gl_PointCoord - 0.5) * 2.0;
            gl_FragColor = vec4(vCol * (1.0 - smoothstep(0.35, 1.0, r)), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x04050a, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    this.sheet.position.set(MID.x, 1.3, MID.z);
    this.points.name = 'city-lights';
    this.sheet.name = 'city-dark';
    this.sheet.renderOrder = 1;
    this.points.renderOrder = 2;
    for (const o of [this.sheet, this.points]) {
      o.frustumCulled = false;
      o.visible = false;
      scene.add(o);
    }
  }

  /** Strings the lights along the map's own streets (public/realmap.json). */
  fill(data: RealMapData): void {
    const l = new Lights();
    const r = rng(1905);
    mapped(l, r, data);
    valley(l, r, data.box);
    this.points.geometry.dispose();
    this.points.geometry = l.geometry();
  }

  /** Once a frame: how high the camera is and how dark the night. */
  update(camera: THREE.Vector3, night: number, seconds: number, pixels: number): void {
    const up = THREE.MathUtils.smoothstep(camera.y - R.y(camera.x, camera.z), LOW_M, HIGH_M) * THREE.MathUtils.smoothstep(night, 0.25, 0.9);
    this.points.visible = this.sheet.visible = up > 0.004;
    if (!this.points.visible) return;
    const u = this.points.material.uniforms;
    u.uUp.value = up;
    u.uTime.value = seconds;
    u.uPx.value = pixels;
    this.sheet.material.opacity = 0.62 * up;
  }
}
