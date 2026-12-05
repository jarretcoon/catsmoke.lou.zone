import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { WorldBuilder } from './builder';
import type { WeatherState } from './weather';
import { bus } from '../sound/bus';
import { eventBuffer } from '../sound/warm';

/**
 * The parking garages that flood when it rains, the way the LINQ's really does.
 *
 * What is real (Las Vegas Review-Journal 2022-08-26, Casino.org 2025-02-12, Las Vegas Then and Now 2018): the Flamingo Wash, the
 * flood channel that drains most of the valley to Lake Mead, was put underground beneath I-15, Caesars Palace and Las Vegas
 * Boulevard after the 1975 flood, and its tunnel ends where the Imperial Palace (now the LINQ) was built over it. So in a heavy
 * monsoon storm the water comes UP out of the tunnel into the ground level of the garage, crosses that level as a fast, muddy,
 * debris-littered stream (ankle-deep in a light flood, over the bumpers and part-way up the pillars in a bad one), runs out down
 * the driveway and drops into a duct behind the ramp that carries it back underground. Only the ground level floods: the decks
 * above stay dry and strand their cars for a few hours. It is "working as intended", the water is gone a short while after the
 * rain stops, and no other Strip garage does it.
 *
 * Here a garage is a record in FLOODS (where the water is, how deep, which way it runs, where it comes up and where it leaves,
 * the pillars that part the stream), so a garage that is re-laid or a second one that really floods is a new record, not code.
 * The water follows the weather system: it rises as the streets soak (WeatherState.wet and rain) and drains as they dry.
 *
 * It is not a picture: Lou wades (slower, with a splash and the sound of it) and the current leans on him, and the stream
 * carries a litter of cups and branches round the pillars. One mesh for the water, one for the litter, a few drops of spray
 * only while somebody wades; none of it is drawn (or updated) while the garage is dry.
 */

export interface FloodRect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  /** 0..1: how much of the peak depth reaches here (the driveway is shallower than the floor). */
  k: number;
}

export interface FloodSpec {
  name: string;
  /** The top of the floor the water lies on (y metres). */
  floorY: number;
  /** The depth over the floor at the worst of it (metres). */
  peak: number;
  rects: FloodRect[];
  /** Where the tunnel comes up (x, z) and where the water leaves (the grate behind the ramp). The stream runs from one to the other. */
  inlet: [number, number];
  outlet: [number, number];
  /** The pillars that split the stream (x, z). */
  columns: Array<[number, number]>;
  /** The stream's speed at the peak (m/s). */
  speed: number;
  /** Pieces of litter on the water. */
  litter: number;
}

/** The pillars of backOfHouse.parkingGarage (the same grid), so the stream parts round the real ones. */
function garageColumns(x0: number, x1: number, z0: number, z1: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let x = x0 + 0.4; x <= x1 - 0.3; x += (x1 - x0 - 0.8) / Math.max(1, Math.round((x1 - x0) / 9))) {
    for (let z = z0 + 0.4; z <= z1 - 0.3; z += (z1 - z0 - 0.8) / Math.max(1, Math.round((z1 - z0) / 8))) out.push([x, z]);
  }
  return out;
}

const LINQ = { x0: 96, x1: 146, z0: -160, z1: -130.5 };

export const FLOODS: FloodSpec[] = [
  {
    name: 'The LINQ Self Parking',
    floorY: 0.06,
    peak: 0.42,
    rects: [
      { ...LINQ, k: 1 },
      // the driveway down to Linq Ln, where the water leaves
      { x0: 96.4, x1: 104.6, z0: -167.4, z1: -160, k: 0.7 },
    ],
    inlet: [141, -134.5],
    outlet: [100.5, -164.5],
    columns: garageColumns(LINQ.x0, LINQ.x1, LINQ.z0, LINQ.z1),
    speed: 3,
    litter: 40,
  },
];

const MAX_COLUMNS = 40;

/** How deep (0..1 of the peak) the flood is for this weather: the streets soaking and the rain falling, then the water draining as they dry. */
export function floodLevel(w: Pick<WeatherState, 'wet' | 'rain'>): number {
  return THREE.MathUtils.smoothstep(0.75 * w.wet + 0.25 * w.rain, 0.38, 0.95);
}

// ---------------------------------------------------------------- the water's shader
const shared = {
  uFlTime: { value: 0 },
};

const PARS = /* glsl */ `
varying vec3 vFlWorld;
uniform float uFlTime, uFlLvl, uFlSpeed, uFlColN;
uniform vec2 uFlDir, uFlInlet, uFlOutlet;
uniform vec2 uFlCol[${MAX_COLUMNS}];
float flHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float flNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(flHash(i), flHash(i + vec2(1.0, 0.0)), u.x), mix(flHash(i + vec2(0.0, 1.0)), flHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float flFoam = 0.0;
`;

// after #include <map_fragment>: mud, streaks racing along the stream, white water on the boil, round the pillars and at the grate
const COLOR = /* glsl */ `
{
  vec2 p = vFlWorld.xz;
  float T = uFlTime;
  vec2 f = uFlDir;
  vec2 q = vec2(-f.y, f.x);
  float al = dot(p, f);
  float ac = dot(p, q);
  float sp = uFlSpeed;
  float n1 = flNoise(vec2(al * 0.5 - T * sp * 0.9, ac * 1.6));
  float n2 = flNoise(vec2(al * 1.4 - T * sp * 2.1, ac * 4.2));
  float n3 = flNoise(vec2(al * 3.5 - T * sp * 3.3, ac * 9.0));
  diffuseColor.rgb *= 0.7 + 0.6 * (n1 * 0.5 + n2 * 0.3 + n3 * 0.2);
  float churn = smoothstep(0.62, 0.9, n2 * 0.55 + n3 * 0.45) * (0.2 + 0.8 * uFlLvl);
  // the tunnel coming up: a boil of lighter, churning water
  float ri = length(p - uFlInlet);
  float boil = smoothstep(6.5, 0.8, ri) * (0.45 + 0.55 * flNoise(p * 1.7 + vec2(T * 1.1, -T * 0.8)));
  // the stream parts round every pillar: foam on the upstream face, a wake behind
  float pill = 0.0;
  for (int i = 0; i < ${MAX_COLUMNS}; i++) {
    if (float(i) >= uFlColN) break;
    vec2 d = p - uFlCol[i];
    float dl = dot(d, f);
    float dc = dot(d, q);
    float ring = smoothstep(1.0, 0.45, length(d));
    float wake = step(0.0, dl) * exp(-dl * 0.5) * smoothstep(0.5 + dl * 0.15, 0.0, abs(dc));
    pill += ring * 0.9 + wake * 0.55;
  }
  pill = clamp(pill, 0.0, 1.0) * (0.4 + 0.6 * smoothstep(0.1, 0.5, flNoise(vec2(al * 2.2 - T * sp * 2.5, ac * 6.0))));
  // the grate: the water swirls and streaks into it
  float ro = length(p - uFlOutlet);
  float sa = atan(p.y - uFlOutlet.y, p.x - uFlOutlet.x) + ro * 0.9 - T * 1.6;   // a spiral phase; cos/sin keep it seamless across the atan wrap
  float swirl = smoothstep(3.2, 0.4, ro) * smoothstep(0.4, 0.85, flNoise(vec2(cos(sa), sin(sa)) * 2.4 + vec2(ro * 0.6, 3.0)));
  flFoam = clamp(churn * 0.24 + pill * 0.7 + boil * 0.6 + swirl * 0.55, 0.0, 0.85);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.55, 0.42), flFoam);
}
`;

// after #include <emissivemap_fragment>: the garage is dim under its decks; the water still reads
const GLOW = /* glsl */ `
totalEmissiveRadiance += diffuseColor.rgb * 0.07;
`;

const ROUGH = /* glsl */ `
roughnessFactor = mix(0.3, 0.9, flFoam);
`;

// after #include <normal_fragment_maps>: rolling waves along the stream, a cross chop
const NORMAL = /* glsl */ `
{
  vec2 p = vFlWorld.xz;
  float T = uFlTime;
  vec2 f = uFlDir;
  vec2 q = vec2(-f.y, f.x);
  vec2 g = vec2(0.0);
  g += f * 0.07 * cos(dot(f, p) * 1.8 - T * uFlSpeed * 1.8);
  g += f * 0.06 * cos(dot(f, p) * 3.7 - T * uFlSpeed * 3.1 + 1.3);
  g += q * 0.06 * cos(dot(q, p) * 5.2 + T * 1.7);
  g += (flNoise(p * 3.0 - f * T * uFlSpeed * 2.0) - 0.5) * 0.3 * q;
  g *= (0.4 + 0.6 * uFlLvl) * (1.0 - flFoam * 0.6);
  vec3 wn = mat3(viewMatrix) * vec3(-g.x, 0.0, -g.y);
  normal = normalize(normal + wn);
}
`;

// ---------------------------------------------------------------- a garage's flood
interface Flood {
  spec: FloodSpec;
  dir: THREE.Vector2;
  len: number;
  water: THREE.Mesh;
  depth: { value: number };
  u: { uFlLvl: { value: number }; uFlSpeed: { value: number } };
  litter: THREE.InstancedMesh;
  /** per piece: progress along the stream 0..1, its lane (m off the line), its spin, its rate */
  state: Float32Array;
  centre: THREE.Vector3;
  radius: number;
  level: number;
  rush: { loop: ReturnType<typeof bus.loop> | null; idle: number };
}

const floods: Flood[] = [];
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3(1, 1, 1);
const UP = new THREE.Vector3(0, 1, 0);
const LITTER_COLOURS = [0xf2f2ee, 0xc8282c, 0x7a5a38, 0x5e4528, 0xe9d9a8, 0x3b6fb8, 0xb9b09a];

function waterGeometry(spec: FloodSpec): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const r of spec.rects) {
    const w = r.x1 - r.x0;
    const d = r.z1 - r.z0;
    const g = new THREE.PlaneGeometry(w, d, Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(d / 4)));
    g.rotateX(-Math.PI / 2);
    g.translate((r.x0 + r.x1) / 2, spec.floorY, (r.z0 + r.z1) / 2);
    const n = g.attributes.position.count;
    g.setAttribute('aDepthK', new THREE.BufferAttribute(new Float32Array(n).fill(r.k), 1));
    g.deleteAttribute('uv');
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  merged.computeBoundingSphere();
  return merged;
}

/** Build the water, the litter and the spray for every garage that floods (call once with the world builder). */
export function buildGarageFloods(b: WorldBuilder): void {
  floods.length = 0;
  for (const spec of FLOODS) {
    const dir = new THREE.Vector2(spec.outlet[0] - spec.inlet[0], spec.outlet[1] - spec.inlet[1]);
    const len = dir.length();
    dir.divideScalar(len);
    const depth = { value: 0 };
    const u = { uFlLvl: { value: 0 }, uFlSpeed: { value: 0.5 } };
    const cols = spec.columns.slice(0, MAX_COLUMNS);
    const own = {
      uFlDir: { value: dir.clone() },
      uFlInlet: { value: new THREE.Vector2(...spec.inlet) },
      uFlOutlet: { value: new THREE.Vector2(...spec.outlet) },
      uFlCol: { value: Array.from({ length: MAX_COLUMNS }, (_, i) => new THREE.Vector2(...(cols[i] ?? [0, 0]))) },
      uFlColN: { value: cols.length },
      uFlDepth: depth,
      ...u,
    };
    const mat = new THREE.MeshStandardMaterial({ color: 0x5d4128, roughness: 0.3, metalness: 0 });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, shared, own);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aDepthK;\nuniform float uFlDepth;\nvarying vec3 vFlWorld;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n\ttransformed.y += uFlDepth * aDepthK;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n\tvFlWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${PARS}`)
        .replace('#include <map_fragment>', `#include <map_fragment>\n${COLOR}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${GLOW}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${ROUGH}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${NORMAL}`);
    };
    mat.customProgramCacheKey = () => 'garage-flood-1';
    const water = new THREE.Mesh(waterGeometry(spec), mat);
    water.receiveShadow = true;
    water.visible = false;
    b.scene.add(water);

    // litter on the water: cups, bottles and bits of branch
    const litterMat = new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0 });
    const litter = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.07, 0.11), litterMat, spec.litter);
    const state = new Float32Array(spec.litter * 4);
    let seed = 91;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const col = new THREE.Color();
    for (let i = 0; i < spec.litter; i++) {
      state[i * 4] = rnd();
      state[i * 4 + 1] = (rnd() - 0.5) * 2;
      state[i * 4 + 2] = rnd() * 6.28;
      state[i * 4 + 3] = 0.55 + rnd() * 0.6;
      litter.setColorAt(i, col.setHex(LITTER_COLOURS[i % LITTER_COLOURS.length]));
    }
    litter.instanceColor!.needsUpdate = true;
    litter.visible = false;
    // the instances move every frame, so the cull sphere is fixed: the garage and its driveway
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const r of spec.rects) {
      minX = Math.min(minX, r.x0);
      maxX = Math.max(maxX, r.x1);
      minZ = Math.min(minZ, r.z0);
      maxZ = Math.max(maxZ, r.z1);
    }
    const centre = new THREE.Vector3((minX + maxX) / 2, spec.floorY, (minZ + maxZ) / 2);
    const radius = Math.hypot(maxX - minX, maxZ - minZ) / 2 + 2;
    litter.boundingSphere = new THREE.Sphere(centre.clone(), radius);
    b.scene.add(litter);
    floods.push({ spec, dir, len, water, depth, u, litter, state, centre, radius, level: 0, rush: { loop: null, idle: 0 } });
  }
  spray.points.visible = false;
  b.scene.add(spray.points);
}

// ---------------------------------------------------------------- the water as Lou meets it
/** How deep the flood is where `p` stands (metres over the floor; 0 when dry, off the floor, or up on a deck or the ramp). */
export function floodDepthAt(p: { x: number; y: number; z: number }): number {
  let best = 0;
  for (const f of floods) {
    if (f.level < 0.02) continue;
    for (const r of f.spec.rects) {
      if (p.x < r.x0 || p.x > r.x1 || p.z < r.z0 || p.z > r.z1) continue;
      const surface = f.spec.floorY + f.spec.peak * f.level * r.k;
      best = Math.max(best, surface - p.y);
    }
  }
  return Math.max(0, best);
}

function floodAt(p: { x: number; y: number; z: number }): Flood | null {
  for (const f of floods) {
    if (f.level < 0.02) continue;
    for (const r of f.spec.rects) if (p.x >= r.x0 && p.x <= r.x1 && p.z >= r.z0 && p.z <= r.z1) return f;
  }
  return null;
}

/** 0.45..1: how much wading slows Lou (1 on dry ground). */
export function wadeFactor(p: { x: number; y: number; z: number }): number {
  const d = floodDepthAt(p);
  if (d <= 0.01) return 1;
  return 1 - 0.45 * THREE.MathUtils.smoothstep(d, 0.03, 0.3);
}

/**
 * A car driven through the water: the speed it keeps after `dt` (the water drags on it, more the deeper it is; at the worst of the
 * LINQ flood a car cruises through at a wade, not at speed). Dry ground returns the speed as it was.
 */
export function wadeCar(p: { x: number; y: number; z: number }, speed: number, dt: number): number {
  const d = floodDepthAt(p);
  if (d <= 0.03) return speed;
  return speed * Math.max(0, 1 - dt * (0.6 + 3 * Math.min(d, 0.5)));
}

/** The current leans on Lou while he stands in the stream: call after the steering has set his velocity. */
export function wadeCurrent(p: { x: number; y: number; z: number }, v: { x: number; z: number }, dt: number, grounded: boolean): void {
  if (!grounded) return;
  const d = floodDepthAt(p);
  if (d < 0.08) return;
  const f = floodAt(p);
  if (!f) return;
  // his steering pulls his speed back to what he asks for about 24 times a second, so a push of 24 x s holds him s m/s off it
  const drift = f.spec.speed * f.level * 0.4 * THREE.MathUtils.smoothstep(d, 0.08, 0.35);
  v.x += f.dir.x * drift * 24 * dt;
  v.z += f.dir.y * drift * 24 * dt;
}

// ---------------------------------------------------------------- spray (one Points draw, only while somebody wades)
const SPRAY_N = 64;
const spray = (() => {
  const pos = new Float32Array(SPRAY_N * 3);
  const vel = new Float32Array(SPRAY_N * 3);
  const life = new Float32Array(SPRAY_N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xcdb48c, size: 0.075, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false }));
  points.frustumCulled = false;
  return { points, pos, vel, life, next: 0, live: 0 };
})();

function spawnSpray(x: number, y: number, z: number, vx: number, vz: number): void {
  const i = spray.next;
  spray.next = (spray.next + 1) % SPRAY_N;
  const o = i * 3;
  spray.pos[o] = x + (Math.random() - 0.5) * 0.3;
  spray.pos[o + 1] = y;
  spray.pos[o + 2] = z + (Math.random() - 0.5) * 0.3;
  spray.vel[o] = vx * 0.35 + (Math.random() - 0.5) * 1.6;
  spray.vel[o + 1] = 1.4 + Math.random() * 1.8;
  spray.vel[o + 2] = vz * 0.35 + (Math.random() - 0.5) * 1.6;
  spray.life[i] = 0.5 + Math.random() * 0.35;
}

function updateSpray(dt: number): void {
  let live = 0;
  for (let i = 0; i < SPRAY_N; i++) {
    if (spray.life[i] <= 0) continue;
    spray.life[i] -= dt;
    const o = i * 3;
    spray.vel[o + 1] -= 9 * dt;
    spray.pos[o] += spray.vel[o] * dt;
    spray.pos[o + 1] += spray.vel[o + 1] * dt;
    spray.pos[o + 2] += spray.vel[o + 2] * dt;
    if (spray.life[i] > 0) live++;
    else spray.pos[o + 1] = -100;
  }
  spray.live = live;
  spray.points.visible = live > 0;
  if (live > 0) (spray.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
}

// ---------------------------------------------------------------- the rush of the water, and wading
const prevFocus = new THREE.Vector3();
let havePrev = false;
let stepTimer = 0;
let stepVariant = 0;

function driveRush(f: Flood, gain: number, dt: number): void {
  const r = f.rush;
  if (gain < 0.006 || !bus.ctx || !bus.background) {
    if (r.loop && (r.idle += dt) > 2.5) {
      r.loop.stop(0.6);
      r.loop = null;
    } else r.loop?.set(0, 0.5);
    return;
  }
  r.idle = 0;
  // the waterfall bed is the nearest thing the game draws to a flood's roar (the buffer is drawn the first time it is wanted)
  if (!r.loop) r.loop = bus.loop(bus.loopBuffer('fall'), { channel: 'amb' });
  r.loop?.set(gain, 0.6);
}

/**
 * Once a frame: set the water for this weather, carry the litter, and let Lou splash. `focus` is Lou (or the car he drives):
 * its pace through the water is worked out from where it was a frame ago.
 */
export function updateGarageFloods(dt: number, t: number, w: WeatherState, focus: THREE.Vector3): void {
  shared.uFlTime.value = t;
  const level = floodLevel(w);
  const speed = dt > 0 ? prevFocus.distanceTo(focus) / dt : 0;
  const moved = havePrev && dt > 0 && speed < 30;
  const fx = (focus.x - prevFocus.x) / (dt || 1);
  const fz = (focus.z - prevFocus.z) / (dt || 1);
  prevFocus.copy(focus);
  havePrev = true;
  for (const f of floods) {
    f.level = level;
    const on = level > 0.02;
    f.water.visible = on;
    f.litter.visible = on;
    // the stream: a trickle at first, a torrent at the peak
    f.depth.value = f.spec.peak * level;
    f.u.uFlLvl.value = level;
    f.u.uFlSpeed.value = 0.25 + 0.75 * level;
    if (on) {
      const v = f.spec.speed * (0.25 + 0.75 * level);
      carryLitter(f, dt, v, t);
    }
    // the roar, louder the nearer you are (and in it)
    const dist = Math.hypot(focus.x - f.centre.x, focus.z - f.centre.z) - f.radius * 0.5;
    driveRush(f, on ? Math.pow(level, 1.3) * 0.85 * (1 - THREE.MathUtils.smoothstep(dist, 4, 70)) : 0, dt);
  }
  // wading: spray and a splash of sound at his pace
  const d = floodDepthAt(focus);
  if (moved && d > 0.03) {
    const pace = Math.min(1, speed / 5);
    if (pace > 0.15) {
      const n = Math.round(pace * 120 * dt + Math.random());
      for (let i = 0; i < n; i++) spawnSpray(focus.x, focus.y + d, focus.z, fx, fz);
      stepTimer -= dt * (0.6 + pace);
      if (stepTimer <= 0) {
        stepTimer = 0.3;
        bus.play(eventBuffer('splash', stepVariant++ % 4), { channel: 'sfx', gain: 0.16 + 0.12 * pace, rate: 0.9 + Math.random() * 0.25 });
      }
    }
  }
  updateSpray(dt);
}

function carryLitter(f: Flood, dt: number, v: number, t: number): void {
  const { spec, dir, len, state, litter } = f;
  const perpX = -dir.y;
  const perpZ = dir.x;
  const surface = spec.floorY + spec.peak * f.level;
  for (let i = 0; i < spec.litter; i++) {
    const o = i * 4;
    let p = state[o] + (v * state[o + 3] * dt) / len;
    if (p >= 1) p -= 1;
    state[o] = p;
    // wide at the tunnel mouth, one narrow stream at the grate
    const lane = state[o + 1] * 9 * (1 - 0.85 * p);
    let x = spec.inlet[0] + dir.x * len * p + perpX * lane;
    let z = spec.inlet[1] + dir.y * len * p + perpZ * lane;
    // round the pillars, not through them
    for (const [cx, cz] of spec.columns) {
      const dx = x - cx;
      const dz = z - cz;
      const dd = Math.hypot(dx, dz);
      if (dd < 0.85) {
        x = cx + (dx / (dd || 1)) * 0.85;
        z = cz + (dz / (dd || 1)) * 0.85;
      }
    }
    // and never off the water
    let bx = x;
    let bz = z;
    let bd = Infinity;
    for (const r of spec.rects) {
      const cx = Math.min(r.x1 - 0.5, Math.max(r.x0 + 0.5, x));
      const cz = Math.min(r.z1 - 0.5, Math.max(r.z0 + 0.5, z));
      const dd = Math.hypot(cx - x, cz - z);
      if (dd < bd) {
        bd = dd;
        bx = cx;
        bz = cz;
      }
    }
    x = bx;
    z = bz;
    const bob = 0.025 * Math.sin(t * 3 + state[o + 2] * 5);
    tmpP.set(x, surface + 0.03 + bob, z);
    tmpQ.setFromAxisAngle(UP, state[o + 2] + t * 0.5 * (state[o + 3] - 0.8));
    tmpM.compose(tmpP, tmpQ, tmpS);
    litter.setMatrixAt(i, tmpM);
  }
  litter.instanceMatrix.needsUpdate = true;
}
