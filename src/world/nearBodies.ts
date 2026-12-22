// Close to the camera a far car model (farCars.ts) gives way to the close-up body (carShape.ts). The far meshes stay as they are
// and belong to their districts: their shader simply draws nothing for a car within reach, and the close bodies are drawn there instead,
// three instanced meshes a kind. No district has to know which of its cars is close.
import * as THREE from 'three';
import { carPaintMaterial } from './carPaint.ts';
import { BODIES, carShape } from './carShape.ts';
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

const nearReach = { value: new THREE.Vector3(0, 0, 0) };

/** Mark a far geometry with its kind (0 sedan, 1 SUV, 2 van), for the shader of `givesWay`. */
export function tagFar(g: THREE.BufferGeometry, look: number): THREE.BufferGeometry {
  g.setAttribute('carLook', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(look + 1), 1));
  return g;
}

/** A far car material that draws nothing for an instance whose car has a close-up body just now. */
export function givesWay<M extends THREE.Material>(material: M): M {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.nearReach = nearReach;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float carLook;\nuniform vec3 nearReach;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
#ifdef USE_INSTANCING
  if (carLook > 0.5 && length(instanceMatrix[1].xyz) > ${SHOWN_FROM - 0.001}) {
    // the car's origin from the camera, in view space (exact miles from the origin), with the height taken off (worldFrame.ts)
    vec3 c = (modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float h = dot(c, viewMatrix[1].xyz);
    float reach = carLook < 1.5 ? nearReach.x : carLook < 2.5 ? nearReach.y : nearReach.z;
    if (dot(c, c) - h * h < reach * reach) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
#endif`,
      );
  };
  material.customProgramCacheKey = () => 'car-gives-way';
  return material;
}

type Car = Pick<FarCar, 'x' | 'y' | 'z' | 'yaw' | 'color' | 'look' | 'hidden' | 'taken' | 'src'>;

/** The cars that get a close body, a list per kind, and how far that kind's far models stand aside. */
export function pickBodies<T extends Car>(cars: readonly T[], eye: { x: number; z: number }): { lists: T[][]; reach: number[] } {
  const found: Array<Array<[number, T]>> = BODIES.map(() => []);
  for (const c of cars) {
    if (c.look === undefined || c.look >= BODIES.length || c.hidden || c.taken || !c.src.live) continue;
    const d = Math.hypot(c.x - eye.x, c.z - eye.z);
    if (d < BODY_M) found[c.look].push([d, c]);
  }
  const reach = found.map((l) => {
    if (l.length <= PER_BODY) return BODY_M;
    l.sort((a, b) => a[0] - b[0]);
    const edge = (l[PER_BODY - 1][0] + l[PER_BODY][0]) / 2;
    l.length = PER_BODY;
    return edge;
  });
  return { lists: found.map((l) => l.map((e) => e[1])), reach };
}

/** The close bodies' meshes, added to `scene`; call `update` once a frame after the cars have moved. */
export function createNearBodies(scene: THREE.Scene): { update(eye: { x: number; z: number }, cars: readonly Car[]): void } {
  const paint = carPaintMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.5 });
  const detail = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a1218, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.84, depthWrite: false });
  const kinds = BODIES.map((_, look) => {
    const shape = carShape(look);
    const make = (g: THREE.BufferGeometry, m: THREE.Material, part: string): THREE.InstancedMesh => {
      const mesh = new THREE.InstancedMesh(g, m, PER_BODY);
      mesh.name = `near-car-${part}-${look}`;
      mesh.frustumCulled = false; // its instances are all around the camera
      mesh.count = 0; // nothing near: nothing drawn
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
  return {
    update(eye, cars) {
      const { lists, reach } = pickBodies(cars, eye);
      nearReach.value.set(reach[0], reach[1], reach[2]);
      kinds.forEach((meshes, look) => {
        const list = lists[look];
        for (const mesh of meshes) mesh.count = list.length;
        if (!list.length) return;
        list.forEach((c, i) => {
          m4.compose(at.set(c.x, c.y, c.z), turn.setFromAxisAngle(up, c.yaw), one);
          for (const mesh of meshes) mesh.setMatrixAt(i, m4);
          meshes[0].setColorAt(i, colour.setHex(c.color));
        });
        for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
        meshes[0].instanceColor!.needsUpdate = true;
      });
    },
  };
}
