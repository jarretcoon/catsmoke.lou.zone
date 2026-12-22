// Close to the camera a far car model (farCars.ts) gives way to the close-up body (carShape.ts). The far meshes stay as they are
// and belong to their districts: their shader simply draws nothing for a car within reach, and the close bodies are drawn there instead,
// all of them in one batched draw: each car there picks its body's shape. No district has to know which of its cars is close.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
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

/** What a vertex of a close body is. Only the paint takes the colour of the car; the glass is see-through where the screen is multisampled. */
export const PART = { paint: 0, trim: 1, glass: 2, bright: 3, driver: 4, lit: 5 } as const;

/** Bodies made from the cars Lou drives (nearModels.ts), handed in by the game; without them a kind keeps its simple body. */
export interface ShapedBodies {
  cab?: () => THREE.BufferGeometry;
}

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

type Car = Pick<FarCar, 'x' | 'y' | 'z' | 'yaw' | 'color' | 'look' | 'kind' | 'manned' | 'hidden' | 'taken' | 'src'>;

/** The yellow of a cab's paint, as the drivable cab has it (vehicles.ts). */
const CAB_PAINT = 0xeb9a1c;

/**
 * Whether a kind has a close body fit to show. The others keep their far model and the detail laid over it (nearCarDetail.ts): the
 * van's is held back, it reads as a small car with a box on top.
 */
export const hasBody = (look: number): boolean => look < BODIES.length && BODIES[look].name !== 'van';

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
#ifdef USE_BATCHING_COLOR
  if (carPart > 0.5) vColor.rgb = color.rgb;
#endif`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vCarPart;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  if (vCarPart > 0.5) roughnessFactor = vCarPart > 1.5 && vCarPart < 2.5 ? 0.08 : vCarPart > 2.5 && vCarPart < 3.5 ? 0.22 : 0.55;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  if (vCarPart > 0.5) metalnessFactor = vCarPart > 1.5 && vCarPart < 3.5 ? (vCarPart > 2.5 ? 0.35 : 0.3) : 0.0;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  if (vCarPart > 4.5) totalEmissiveRadiance += diffuseColor.rgb * 0.55;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  if (vCarPart > 1.5 && vCarPart < 2.5) gl_FragColor.a = 0.6;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n  if (vCarPart > 0.5) material.clearcoat = 0.0;\n#endif');
  };
  m.alphaToCoverage = true; // the glass lets the cabin through, in the same draw: no sorting, and solid where nothing is multisampled
  m.customProgramCacheKey = () => 'car-near-body';
  return m;
}

/** The shape without the driver's triangles: the car parked. */
function driverless(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const part = g.attributes.carPart, keep: number[] = [];
  for (let i = 0; i < part.count; i += 3) if (part.getX(i) !== PART.driver) keep.push(i, i + 1, i + 2);
  const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes) as Array<[string, THREE.BufferAttribute]>) {
    const size = a.itemSize, data = new Float32Array(keep.length * size);
    keep.forEach((v, i) => {
      for (let c = 0; c < size; c++) data[i * size + c] = a.array[v * size + c];
    });
    out.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  return out;
}

/** The close bodies, one batched mesh added to `scene`; call `update` once a frame after the cars have moved. */
export function createNearBodies(scene: THREE.Scene, shaped: ShapedBodies = {}): { update(eye: { x: number; z: number }, cars: readonly Car[]): void } {
  // every shape a car can show: each kind's simple body, then the cab driven and the cab parked. Indexed, so a shared corner is shaded once
  const shapes: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry): number => {
    shapes.push(mergeVertices(g));
    g.dispose();
    return shapes.length - 1;
  };
  const simple = BODIES.map((_, look) => (hasBody(look) ? add(oneBody(carShape(look))) : -1));
  let cabDriven = -1, cabParked = -1;
  if (shaped.cab) {
    const cab = shaped.cab();
    cabParked = add(driverless(cab));
    cabDriven = add(cab);
  }
  const most = PER_BODY * simple.filter((id) => id >= 0).length;
  const count = (f: (g: THREE.BufferGeometry) => number): number => shapes.reduce((n, g) => n + f(g), 0);
  const mesh = new THREE.BatchedMesh(most, count((g) => g.attributes.position.count), count((g) => g.index!.count), bodyMaterial());
  const ids = shapes.map((g) => mesh.addGeometry(g));
  for (const g of shapes) g.dispose(); // the batch holds its own copy
  const colour = new THREE.Color(1, 1, 1);
  for (let i = 0; i < most; i++) {
    mesh.setVisibleAt(mesh.addInstance(ids[0]), false);
    mesh.setColorAt(i, colour); // the colour buffer exists from the start (a late one would change the shader)
  }
  mesh.name = 'near-car-bodies';
  mesh.frustumCulled = false; // its instances are all around the camera (each is culled on its own)
  mesh.visible = false; // nothing near: nothing drawn
  mesh.renderOrder = ABOVE_POOLS;
  scene.add(mesh);
  const at = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);
  const m4 = new THREE.Matrix4();
  const picked = nearestByKind<Car>(BODIES.length, PER_BODY);
  let shown = 0;
  return {
    update(eye, cars) {
      const { lists, n, reach } = pickBodies(cars, eye, picked);
      nearReach.value.set(reach[0], reach[1], reach[2], reach[3]);
      let used = 0;
      for (let look = 0; look < simple.length; look++) {
        if (simple[look] < 0) continue;
        for (let i = 0; i < n[look]; i++, used++) {
          const c = lists[look][i];
          const cab = c.kind === 'taxi' && look === 0 && cabDriven >= 0;
          mesh.setGeometryIdAt(used, ids[cab ? (c.manned ? cabDriven : cabParked) : simple[look]]);
          m4.compose(at.set(c.x, c.y, c.z), turn.setFromAxisAngle(up, c.yaw), one);
          mesh.setMatrixAt(used, m4);
          mesh.setColorAt(used, colour.setHex(cab ? CAB_PAINT : c.color));
          mesh.setVisibleAt(used, true);
        }
      }
      for (let i = used; i < shown; i++) mesh.setVisibleAt(i, false);
      shown = used;
      mesh.visible = used > 0;
      mesh.userData.shown = used; // the slots in use, the nearest of each kind first (tests and probes)
    },
  };
}
