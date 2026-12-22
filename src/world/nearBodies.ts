// Close to the camera a far car model (farCars.ts) gives way to the close-up body (carShape.ts). The far meshes stay as they are
// and belong to their districts: their shader simply draws nothing for a car within reach, and the close bodies are drawn there instead,
// three instanced meshes a kind. No district has to know which of its cars is close.
import * as THREE from 'three';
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

type Car = Pick<FarCar, 'x' | 'y' | 'z' | 'yaw' | 'color' | 'look' | 'hidden' | 'taken' | 'src'>;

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

/** The close bodies' meshes, added to `scene`; call `update` once a frame after the cars have moved. */
export function createNearBodies(scene: THREE.Scene): { update(eye: { x: number; z: number }, cars: readonly Car[]): void } {
  const paint = carPaintMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.5 });
  const detail = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a1218, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.93, depthWrite: false });
  const kinds = BODIES.map((_, look) => {
    if (!hasBody(look)) return [];
    const shape = carShape(look);
    const make = (g: THREE.BufferGeometry, m: THREE.Material, part: string): THREE.InstancedMesh => {
      const mesh = new THREE.InstancedMesh(g, m, PER_BODY);
      mesh.name = `near-car-${part}-${look}`;
      mesh.frustumCulled = false; // its instances are all around the camera
      mesh.count = 0; // nothing near: nothing drawn
      mesh.renderOrder = ABOVE_POOLS;
      scene.add(mesh);
      return mesh;
    };
    const body = make(shape.paint, paint, 'paint');
    body.setColorAt(0, new THREE.Color(1, 1, 1)); // the colour buffer exists from the start (a late one would change the shader)
    return [body, make(shape.detail, detail, 'body'), make(shape.glass, glass, 'glass')] as const;
  });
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
        const meshes = kinds[look], list = lists[look], count = n[look];
        for (let m = 0; m < meshes.length; m++) meshes[m].count = count;
        if (!count) continue;
        for (let i = 0; i < count; i++) {
          const c = list[i];
          m4.compose(at.set(c.x, c.y, c.z), turn.setFromAxisAngle(up, c.yaw), one);
          for (let m = 0; m < meshes.length; m++) meshes[m].setMatrixAt(i, m4);
          meshes[0].setColorAt(i, colour.setHex(c.color));
        }
        for (let m = 0; m < meshes.length; m++) meshes[m].instanceMatrix.needsUpdate = true;
        meshes[0].instanceColor!.needsUpdate = true;
      }
    },
  };
}
