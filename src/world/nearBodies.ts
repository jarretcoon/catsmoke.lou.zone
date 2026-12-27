// Close to the camera a far car model (farCars.ts) gives way to the close-up body (carShape.ts). The far meshes stay as they are
// and belong to their districts: their shader simply draws nothing for a car within reach, and the close bodies are drawn there instead,
// one instanced mesh a kind. No district has to know which of its cars is close.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { carPaintMaterial } from './carPaint.ts';
import { BODIES, carShape } from './carShape.ts';
import { ABOVE_POOLS } from './drawOrder.ts';
import type { FarCar } from './carPool';

/** How close a car is before it gets its close-up body, metres along the ground. */
export const BODY_M = 30;
/** The most close bodies of one kind at once. */
export const PER_BODY = 24;
/**
 * A car coming up out of the start of its lane is drawn shrunk, and its district calls it hidden below this size (districtLife.ts,
 * stripFarTraffic.ts): it has no close body until then, so its far model stays on screen until then too.
 */
export const SHOWN_FROM = 0.6;

const nearReach = { value: new THREE.Vector4(0, 0, 0, 0) };

/** How far from the camera cars of one kind are drawn with their close body this frame (0: never), for what rides on them. */
export const closeReach = (look: number): number => (look < 4 ? nearReach.value.getComponent(look) : 0);

/** Mark a far geometry with its kind (0 sedan, 1 SUV, 2 van, 3 pickup), for the shader of `givesWay`. */
export function tagFar(g: THREE.BufferGeometry, look: number): THREE.BufferGeometry {
  g.setAttribute('carLook', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(look + 1), 1));
  return g;
}

/** A far car material that draws nothing for an instance whose car has a close-up body just now. */
export function givesWay<M extends THREE.Material>(material: M): M {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.nearReach = nearReach;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float carLook;\nuniform vec4 nearReach;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
#ifdef USE_INSTANCING
  if (carLook > 0.5 && length(instanceMatrix[1].xyz) > ${SHOWN_FROM - 0.001}) {
    // the car's origin from the camera, in view space (exact miles from the origin), with the height taken off (worldFrame.ts)
    vec3 c = (modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float h = dot(c, viewMatrix[1].xyz);
    float reach = carLook < 1.5 ? nearReach.x : carLook < 2.5 ? nearReach.y : carLook < 3.5 ? nearReach.z : nearReach.w;
    if (dot(c, c) - h * h < reach * reach) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
#endif`,
      );
  };
  material.customProgramCacheKey = () => 'car-gives-way';
  return material;
}

type Car = Pick<FarCar, 'x' | 'y' | 'z' | 'yaw' | 'color' | 'look' | 'hidden' | 'taken' | 'src' | 'halfLen'>;

/** Whether a kind has a close body. The others (the box cars behind the resorts) keep their model and the detail laid over it (nearCarDetail.ts). */
export const hasBody = (look: number): boolean => look < BODIES.length;

/**
 * The nearest cars of each kind, held in arrays made once: this runs every frame, so it must not allocate (BUDGETS.md).
 * After `clear` and the `add`s, the first `n[kind]` of `lists[kind]` are the nearest first; one more than `cap` is kept so a
 * caller can see where the cap falls.
 */
export function nearestByKind<T>(kinds: number, cap: number) {
  const lists: T[][] = Array.from({ length: kinds }, () => new Array<T>(cap + 1));
  const dist = Array.from({ length: kinds }, () => new Float64Array(cap + 1));
  const n = new Int32Array(kinds);
  const reach = new Float64Array(kinds);
  return {
    lists,
    dist,
    n,
    reach,
    clear(): void {
      n.fill(0);
      for (const l of lists) l.fill(undefined as T); // a car past the count would keep its whole street in memory after it unloads
    },
    add(kind: number, d: number, car: T): void {
      const ds = dist[kind], l = lists[kind];
      let i = n[kind];
      if (i <= cap) n[kind] = i + 1;
      else if (d >= ds[cap]) return;
      else i = cap;
      for (; i > 0 && ds[i - 1] > d; i--) {
        ds[i] = ds[i - 1];
        l[i] = l[i - 1];
      }
      ds[i] = d;
      l[i] = car;
    },
  };
}

/** The cars that get a close body, per kind, and in `reach` how far that kind's far models stand aside. */
export function pickBodies<T extends Car>(cars: readonly T[], eye: { x: number; z: number }, into = nearestByKind<T>(BODIES.length, PER_BODY)) {
  into.clear();
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (c.look === undefined || !hasBody(c.look) || c.hidden || c.taken || !c.src.live) continue;
    const dx = c.x - eye.x, dz = c.z - eye.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d < BODY_M) into.add(c.look, d, c);
  }
  for (let k = 0; k < BODIES.length; k++) {
    const over = into.n[k] > PER_BODY;
    into.reach[k] = over ? (into.dist[k][PER_BODY - 1] + into.dist[k][PER_BODY]) / 2 : hasBody(k) ? BODY_M : 0; // no body: the far model stays
    if (over) into.n[k] = PER_BODY;
  }
  return into;
}

/** The close bodies' glass, at the waist and at the roof edge. */
export const GLASS_LOW = 0x16222e, GLASS_HIGH = 0x4d677f;

/**
 * A body's three geometries (carShape.ts) as one, so a whole kind is one draw: each vertex says which part it is (0 paint, 1 solid
 * trim, 2 glass), and the trim and glass carry their own colour. The glass is solid, with the sky in it: darker at the waist and
 * lighter towards the roof, so that by day a window is not a black block. (Lou's own car is another model; its glass is see-through.)
 */
export function oneBody(shape: ReturnType<typeof carShape>): THREE.BufferGeometry {
  const low = new THREE.Color(GLASS_LOW), high = new THREE.Color(GLASS_HIGH), tint = new THREE.Color();
  const parts = [shape.paint, shape.detail, shape.glass].map((g, part) => {
    const out = g.index ? g.toNonIndexed() : g;
    if (out !== g) g.dispose();
    const n = out.attributes.position.count;
    if (part !== 1) {
      const c = new Float32Array(n * 3);
      if (part === 0) c.fill(1);
      else {
        out.computeBoundingBox();
        const { min, max } = out.boundingBox!, y = out.attributes.position;
        for (let i = 0; i < n; i++) tint.lerpColors(low, high, (y.getY(i) - min.y) / (max.y - min.y)).toArray(c, i * 3);
      }
      out.setAttribute('color', new THREE.BufferAttribute(c, 3));
    }
    out.setAttribute('carPart', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1));
    return out;
  });
  const whole = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  return whole;
}

/** The one material of the close bodies: lacquered paint in the car's colour, and the trim and glass in their own, with their own shine. */
export function bodyMaterial(): THREE.MeshPhysicalMaterial {
  const m = carPaintMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.32, metalness: 0.5 });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float carPart;\nvarying float vCarPart;')
      .replace(
        '#include <color_vertex>',
        `#include <color_vertex>
  vCarPart = carPart;
#ifdef USE_INSTANCING_COLOR
  if (carPart > 0.5) vColor.rgb = color.rgb;
#endif`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vCarPart;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  if (vCarPart > 0.5) roughnessFactor = vCarPart > 1.5 ? 0.08 : 0.45;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  if (vCarPart > 0.5) metalnessFactor = 0.3;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n  if (vCarPart > 0.5) material.clearcoat = 0.0;\n#endif');
  };
  m.customProgramCacheKey = () => 'car-near-body';
  return m;
}

/** How far from the camera a car has the soft shade under it, metres, and the most cars that have it at once. */
export const SHADE_M = 120;
export const SHADES = 420;
/** The shade reaches this far past the car's sides and ends, metres. */
const SHADE_OVER = 0.42;

/**
 * The soft dark patch on the ground under every car: without it a car hangs over the road (a sun shadow is only cast on the higher settings, and never at
 * night). One mesh for every car there is, on the street or in a lot. Returns how many of them have one, with their places written to `m` (4 by 4 each).
 */
export function shadesUnder(cars: readonly Car[], eye: { x: number; z: number }, m: Float32Array): number {
  let n = 0;
  for (let i = 0; i < cars.length && n < SHADES; i++) {
    const c = cars[i];
    if (c.hidden || c.taken || !c.src.live) continue;
    const dx = c.x - eye.x, dz = c.z - eye.z;
    if (dx * dx + dz * dz > SHADE_M * SHADE_M) continue;
    const w = 1.94 + 2 * SHADE_OVER, l = 2 * (c.halfLen - 0.3) + 2 * SHADE_OVER; // (halfLen is 0.3 m more than the body's)
    const sin = Math.sin(c.yaw), cos = Math.cos(c.yaw), o = n++ * 16;
    m[o] = cos * w; m[o + 1] = 0; m[o + 2] = -sin * w; m[o + 3] = 0;
    m[o + 4] = 0; m[o + 5] = 1; m[o + 6] = 0; m[o + 7] = 0;
    m[o + 8] = sin * l; m[o + 9] = 0; m[o + 10] = cos * l; m[o + 11] = 0;
    m[o + 12] = c.x; m[o + 13] = c.y + 0.03; m[o + 14] = c.z; m[o + 15] = 1;
  }
  return n;
}

/** Its picture: full under the floor, gone at the edge. */
function shadePicture(): THREE.DataTexture {
  const [W, H] = [64, 128];
  const px = new Uint8Array(W * H * 4);
  // (the picture is stretched over some 2.8 by 5.4 metres: the edge is as wide on all four sides)
  const soft = (d: number): number => { const t = Math.max(0, Math.min(1, d / 0.62)); return t * t * (3 - 2 * t); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const side = Math.min(x + 0.5, W - x - 0.5) / W * 2.8, end = Math.min(y + 0.5, H - y - 0.5) / H * 5.4;
    px[(y * W + x) * 4 + 3] = Math.round(178 * soft(side) * soft(end));
  }
  const t = new THREE.DataTexture(px, W, H);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** The close bodies' meshes, added to `scene`; call `update` once a frame after the cars have moved. */
export function createNearBodies(scene: THREE.Scene): { update(eye: { x: number; z: number }, cars: readonly Car[]): void } {
  const material = bodyMaterial();
  const kinds = BODIES.map((_, look) => {
    if (!hasBody(look)) return null;
    const mesh = new THREE.InstancedMesh(oneBody(carShape(look)), material, PER_BODY);
    mesh.name = `near-car-body-${look}`;
    mesh.frustumCulled = false; // its instances are all around the camera
    mesh.count = 0; // nothing near: nothing drawn
    mesh.renderOrder = ABOVE_POOLS;
    mesh.castShadow = true;
    mesh.setColorAt(0, new THREE.Color(1, 1, 1)); // the colour buffer exists from the start (a late one would change the shader)
    scene.add(mesh);
    return mesh;
  });
  const shade = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: shadePicture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    SHADES,
  );
  shade.name = 'car-shade';
  shade.renderOrder = -1; // see-through, so after everything solid (the lamps' glow too): the first of those, under any glass
  shade.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shade.frustumCulled = false; // its instances are all around the camera
  shade.count = 0;
  scene.add(shade);
  const at = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);
  const m4 = new THREE.Matrix4();
  const colour = new THREE.Color();
  const picked = nearestByKind<Car>(BODIES.length, PER_BODY);
  return {
    update(eye, cars) {
      const { lists, n, reach } = pickBodies(cars, eye, picked);
      nearReach.value.set(reach[0], reach[1], reach[2], reach[3]);
      for (let look = 0; look < kinds.length; look++) {
        const mesh = kinds[look], list = lists[look], count = n[look];
        if (!mesh) continue;
        mesh.count = count;
        if (!count) continue;
        for (let i = 0; i < count; i++) {
          const c = list[i];
          m4.compose(at.set(c.x, c.y, c.z), turn.setFromAxisAngle(up, c.yaw), one);
          mesh.setMatrixAt(i, m4);
          mesh.setColorAt(i, colour.setHex(c.color));
        }
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }
      shade.count = shadesUnder(cars, eye, shade.instanceMatrix.array as Float32Array);
      if (!shade.count) return;
      shade.instanceMatrix.clearUpdateRanges();
      shade.instanceMatrix.addUpdateRange(0, shade.count * 16);
      shade.instanceMatrix.needsUpdate = true;
    },
  };
}
