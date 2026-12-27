// What a car's lamps do to the night around them: a halo on each of the two head lamps and the two tail lamps, which never gets smaller than a few pixels, so
// that a full road reads as a river of white and red from far off; and the light the head lamps throw on the road ahead. One draw for all the cars of a
// street (an instance a car: its own pose, and in `aLamp` where its lamps are and how hard it brakes). Everything is additive: it only ever adds light.
import * as THREE from 'three';

/** Where a kind of car has its lamps, metres from its middle: how far to the side, how high, and how far to the front (the tail lamps are as far to the back). */
export interface CarLamps {
  half: number;
  y: number;
  front: number;
}

/** What each corner belongs to: a head lamp's halo, a tail lamp's, or the light on the road. */
const HEAD = 0;
const TAIL = 1;
const ROAD = 2;

function shape(cars: number): { geometry: THREE.BufferGeometry; lamp: THREE.InstancedBufferAttribute } {
  const g = new THREE.BufferGeometry();
  const at: number[] = [];
  const part: number[] = [];
  const index: number[] = [];
  const quad = (what: number, flank: number): void => {
    const n = at.length / 3;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      at.push(x, y, 0);
      part.push(what, flank);
    }
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  for (const flank of [-1, 1]) quad(HEAD, flank);
  for (const flank of [-1, 1]) quad(TAIL, flank);
  quad(ROAD, 0);
  g.setIndex(index);
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 2));
  const lamp = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, cars) * 4), 4);
  lamp.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aLamp', lamp);
  return { geometry: g, lamp };
}

const VERTEX = /* glsl */ `
attribute vec2 aPart;
attribute vec4 aLamp;
uniform float uNight;
uniform float uPixel;
varying vec2 vAt;
varying vec3 vGlow;
varying float vRoad;
#include <fog_pars_vertex>
void main() {
  vAt = position.xy;
  vRoad = step(1.5, aPart.x);
  mat4 toView = modelViewMatrix * instanceMatrix;
  vec4 mvPosition;
  if (vRoad < 0.5) {
    float rear = aPart.x;
    float way = 1.0 - 2.0 * rear;
    mvPosition = toView * vec4(aLamp.x * aPart.y, aLamp.y, (aLamp.z + 0.04) * way, 1.0);
    vec3 toEye = normalize(-mvPosition.xyz);
    float far = length(mvPosition.xyz);
    // a lamp is seen from in front of it, and full on when it points this way
    float seen = smoothstep(0.03, 0.5, dot(normalize((toView * vec4(0.0, 0.0, way, 0.0)).xyz), toEye));
    float real = mix(0.62, 0.4, rear);
    float size = max(real, far * uPixel * mix(4.4, 3.8, rear));
    vGlow = mix(vec3(1.0, 0.9, 0.72), vec3(1.0, 0.075, 0.045) * aLamp.w, rear) * seen * max(real / size, 0.62) * uNight;
    mvPosition.xyz += toEye * min(0.5, far * 0.2);
    mvPosition.xy += position.xy * size * step(0.001, seen);
  } else {
    float along = position.y * 0.5 + 0.5;
    mvPosition = toView * vec4(position.x * mix(1.0, 2.7, along), 0.07, aLamp.z + mix(0.3, 15.0, along), 1.0);
    float far = length(mvPosition.xyz);
    vGlow = vec3(1.0, 0.92, 0.76) * 0.2 * uNight * (1.0 - smoothstep(90.0, 150.0, far));
    mvPosition.xyz *= 1.0 - min(0.004, 0.06 / far); // just over the road's own paint
  }
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAGMENT = /* glsl */ `
varying vec2 vAt;
varying vec3 vGlow;
varying float vRoad;
#include <fog_pars_fragment>
void main() {
  float a;
  if (vRoad < 0.5) {
    float r = max(0.0, 1.0 - length(vAt));
    a = r * r * 0.75 + smoothstep(0.62, 0.95, r) * 0.9;
  } else {
    float along = vAt.y * 0.5 + 0.5;
    float side = 1.0 - vAt.x * vAt.x;
    a = side * side * smoothstep(0.0, 0.16, along) * (1.0 - along) * (1.0 - along * 0.4);
  }
  vec3 light = vGlow * a;
  #ifdef USE_FOG
    light *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
  #endif
  gl_FragColor = vec4(light, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface CarGlow {
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  /** An instance's lamps: `half`, `y` and `front` of its kind, and how bright its tail lamps are (0.5 at rest, 1.4 when it brakes). */
  lamp: THREE.InstancedBufferAttribute;
  /** Before each picture: how wide a pixel is a metre from this eye. */
  sized(renderer: THREE.WebGLRenderer, camera: THREE.Camera): void;
}

export function carGlow(cars: number): CarGlow {
  const { geometry, lamp } = shape(cars);
  const material = new THREE.ShaderMaterial({
    name: 'car-glow',
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uNight: { value: 0 }, uPixel: { value: 0.001 } }]),
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
  });
  const size = new THREE.Vector2();
  return {
    geometry,
    material,
    lamp,
    sized(renderer, camera) {
      renderer.getDrawingBufferSize(size);
      const u = material.uniforms.uPixel;
      const now = 2 / (camera.projectionMatrix.elements[5] * Math.max(1, size.y));
      if (u.value === now) return;
      u.value = now;
      material.uniformsNeedUpdate = true;
    },
  };
}
