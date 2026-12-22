/**
 * The screen: a part of a sphere 380 ft across that starts at the floor behind the stage, climbs past the ends of the stands and comes down over the crowd's
 * heads behind them. About 160,000 square feet, the published figure. What is under and behind its edge is dark structure.
 */
import * as THREE from 'three';
import { Draft, K, polar } from './kit.ts';
import type { P3, Rgb } from './kit.ts';
import { RIM_Y } from './bowl.ts';
import { RING_HALF } from './plan.ts';
import { SCENES_GLSL, SCENE_FN } from './scenes.ts';

const D = Math.PI / 180;
/** Radius and height of the sphere's middle (m): 190 ft and 60 ft. */
export const SCREEN_R = 57.9;
export const SCREEN_Y = 18.3;
/** Where a guest looks from, for the pictures: over the middle of the stands. */
export const EYE = [0, 17, 17] as const;

/** The bearing where the edge leaves the floor, and how far over the crowd it comes: that far above level, seen from the sphere's middle. */
const LEAVES = 96 * D;
const BACK = 70 * D;
/** The height angle (from the sphere's middle) of the screen's lower edge at a bearing: one round line from the floor up past the stands and over them. */
export function edgeAt(phi: number): number {
  const floor = Math.asin(-SCREEN_Y / SCREEN_R) + 0.012;
  const a = Math.abs(phi) / LEAVES;
  return a >= 1 ? floor : floor + (BACK - floor) * Math.sqrt(1 - a ** 3);
}
export const onScreen = (phi: number, el: number): P3 => {
  const [t, s] = polar(SCREEN_R * Math.cos(el), phi);
  return [t, SCREEN_Y + SCREEN_R * Math.sin(el), s];
};
/** The screen's area in square feet. */
export function screenArea(): number {
  const n = 3600;
  let a = 0;
  for (let i = 0; i < n; i++) a += (1 - Math.sin(edgeAt(((i + 0.5) / n) * 2 * Math.PI - Math.PI))) * ((2 * Math.PI) / n);
  return (a * SCREEN_R ** 2) / 0.09290304;
}

export function screenGeometry(): THREE.BufferGeometry {
  const NA = 180;
  const NE = 36;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= NA; i++) {
    const phi = (i / NA) * 2 * Math.PI - Math.PI;
    const lo = edgeAt(phi);
    for (let j = 0; j <= NE; j++) {
      const [t, y, s] = onScreen(phi, lo + ((Math.PI / 2 - lo) * j) / NE);
      pos.push(-t, y, s);
    }
  }
  for (let i = 0; i < NA; i++)
    for (let j = 0; j < NE; j++) {
      const a = i * (NE + 1) + j;
      const b = a + NE + 1;
      idx.push(a, b, b + 1, a, b + 1, a + 1); // (seen from inside: the material is double-sided, the shell outside hides its back)
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/** The dark structure round the screen: under its edge at the sides, and the ceiling behind it over the top stand. */
export function screenFrame(d: Draft): void {
  const black: Rgb = [0.02, 0.022, 0.028];
  const n = 180; // (as the screen's own mesh: the two meet corner to corner)
  const at = (i: number): number => (i / n) * 2 * Math.PI - Math.PI;
  for (let i = 0; i < n; i++) {
    const p = at(i);
    const q = at(i + 1);
    const e0 = onScreen(p, edgeAt(p));
    const e1 = onScreen(q, edgeAt(q));
    const m = Math.abs((p + q) / 2);
    const inward: P3 = [-Math.sin((p + q) / 2), 0, -Math.cos((p + q) / 2)];
    // a thin lit line along the edge
    d.face([e0, e1, onScreen(q, edgeAt(q) - 0.004), onScreen(p, edgeAt(p) - 0.004)], inward, [0.4, 0.6, 1], K.shine, 0.35);
    if (m < RING_HALF + 0.01) {
      const b0 = polar(59.4, p);
      const b1 = polar(59.4, q);
      const nn: P3 = [inward[0] * 0.3, -0.95, inward[2] * 0.3];
      d.face([e0, e1, [b1[0], RIM_Y, b1[1]], [b0[0], RIM_Y, b0[1]]], nn, black);
    } else if (m < LEAVES) {
      const lo = Math.asin(-SCREEN_Y / SCREEN_R);
      const steps = 6;
      for (let k = 0; k < steps; k++) {
        const y = (phi: number, j: number): P3 => onScreen(phi, lo + ((edgeAt(phi) - lo) * j) / steps);
        d.face([y(p, k), y(q, k), y(q, k + 1), y(p, k + 1)], inward, black);
      }
    }
  }
  // the sides of the ceiling, over the ends of the galleries
  for (const s of [-1, 1]) {
    const f = s * RING_HALF;
    const pts: P3[] = [];
    for (let k = 0; k <= 8; k++) pts.push(onScreen(f, ((edgeAt(f) * k) / 8)));
    const [t, u] = polar(59.6, f);
    // (seen from the stage's side, and from the seats beside it)
    for (const k of [s, -s]) d.face([[t, 10, u], ...pts, [t, RIM_Y, u]], [Math.cos(f) * k, 0, -Math.sin(f) * k], black);
  }
}

export interface Screen {
  meshes: THREE.Mesh[];
  /** Shows scene `b` at its time `tb`; while `wipe` runs from 0 to 1, scene `a` is still there in front of it. */
  set(a: number, ta: number, b: number, tb: number, wipe: number): void;
  /** Lightning: how bright, where (radians right of the stage), which one. */
  bolt: THREE.Vector3;
  level: { value: number };
}

/**
 * A mesh and a small shader for every scene, all the same dome: only the one that runs is drawn, or two while one gives way to the next (each draws its own
 * side of the edge). One shader with all of them in it took the graphics driver a minute to build.
 */
export function createScreen(geometry: THREE.BufferGeometry, title: THREE.Texture): Screen {
  const bolt = new THREE.Vector3(0, 0, 1);
  const level = { value: 1 };
  const wipe = { value: 1 };
  const each = SCENE_FN.map((fn) => {
    const own = { uT: { value: 0 }, uSide: { value: 0 } };
    const material = new THREE.ShaderMaterial({
      uniforms: { ...own, uWipe: wipe, uLevel: level, uBolt: { value: bolt }, uTitle: { value: title } },
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
varying vec3 vD;
void main() {
  vD = position - vec3(${EYE.map((x) => x.toFixed(1)).join(', ')});
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`,
      fragmentShader: /* glsl */ `
varying vec3 vD;
uniform float uT;
uniform float uSide;
uniform float uWipe;
uniform float uLevel;
uniform vec3 uBolt;
uniform sampler2D uTitle;
${SCENES_GLSL}
void main() {
  vec3 d = normalize(vD);
  // the change runs from the stage up over the crowd, with a soft torn edge
  float way = acos(clamp(dot(d, normalize(vec3(0.0, 0.05, -1.0))), -1.0, 1.0)) / 2.6 + 0.1 * (vn(d.xy * 7.0 + d.z * 5.0) - 0.5) - uWipe * 1.25 + 0.1;
  if (way * uSide > 0.0) discard;
  vec3 c = ${fn}(d, uT);
  c += vec3(0.6, 0.8, 1.0) * line(way, 0.018) * abs(uSide) * 0.9;
  gl_FragColor = vec4(min(c, vec3(2.2)) * uLevel, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = `screen ${fn}`;
    mesh.visible = false;
    return { mesh, own };
  });
  return {
    meshes: each.map((e) => e.mesh),
    bolt,
    level,
    set(a, ta, b, tb, w) {
      wipe.value = w;
      each.forEach((e, i) => {
        e.mesh.visible = i === b || (w < 1 && i === a);
        if (i === a) e.own.uT.value = ta;
        if (i === b) e.own.uT.value = tb;
        e.own.uSide.value = w >= 1 ? 0 : i === b ? 1 : -1;
      });
    },
  };
}
