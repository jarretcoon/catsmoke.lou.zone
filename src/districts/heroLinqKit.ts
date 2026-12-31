// What The LINQ's street is built with: one set of materials that takes its colours from the corners (so a whole row of shops is a handful of draws),
// pictures off the painted sheets, and things that stand about many times over, drawn as instances and only while somebody is near.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { viewer } from '../world/builder.ts';
import { Kit } from '../world/interiorKit.ts';
import { palmPieces } from '../world/props.ts';
import { knowWash } from '../world/washedPaint.ts';
import { paintLinq } from './heroLinqArt.ts';
import type { LinqArt } from './heroLinqArt.ts';
import { Glow, lit, picture, std } from './heroParisKit.ts';
import { adopt } from './s1Welcome.ts';
import type { Spot } from './signSheet.ts';
import { deepRooms } from './roomGlass.ts';

/** The middle of the district, world metres. */
export const ORIGIN = { x: 224, z: -332.5 } as const;
export const X = (wx: number) => wx - ORIGIN.x;
export const Z = (wz: number) => wz - ORIGIN.z;

export interface Mats {
  plain: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  /** Metal sheets, each its own grey. */
  panel: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  violet: THREE.MeshStandardMaterial;
  /** Always bright: bulbs, neon, lamp glass. */
  glow: THREE.MeshBasicMaterial;
  glass: THREE.MeshStandardMaterial;
  signs: THREE.MeshStandardMaterial;
  /** Signs with nothing behind the letters. */
  cut: THREE.MeshStandardMaterial;
  /** The hotel's name: its own colour by day, white light after dark. */
  letters: THREE.MeshStandardMaterial;
  rooms: THREE.MeshStandardMaterial;
}

export interface LinqKit {
  b: DistrictBuilder;
  art: LinqArt;
  mat: Mats;
  k: Kit;
  /** Strings of bulbs. */
  bulbs: Glow;
  /** What `finish` was given without a distance: one mesh a material for the whole place, made by `settle`. */
  held: THREE.Mesh[];
}

/** Courses of brick or of cut stone in greys; the corners' colour tints them. */
function courses(b: DistrictBuilder, w: number, h: number, joint: string, tone: readonly [number, number]): THREE.CanvasTexture {
  return picture(b, 256, 256, (g) => {
    g.fillStyle = joint;
    g.fillRect(0, 0, 256, 256);
    let seed = 11;
    for (let row = 0, y = 0; y < 256; row++, y += h) {
      for (let x = row % 2 ? -w / 2 : 0; x < 256; x += w) {
        seed = (seed * 16807) % 2147483647;
        const v = Math.round(tone[0] + (seed % 1000) * 0.001 * (tone[1] - tone[0]));
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(x + 1, y + 1, w - 2, h - 2);
      }
    }
  });
}

const dots = new WeakMap<DistrictBuilder, THREE.Texture>();
function whiteDot(b: DistrictBuilder): THREE.Texture {
  let t = dots.get(b);
  if (!t) dots.set(b, (t = picture(b, 4, 4, (g) => ((g.fillStyle = '#ffffff'), g.fillRect(0, 0, 4, 4)))));
  return t;
}

const PAINT = 'linq-paint';

/** Every opaque paint of the place, on one GPU program. A program takes the GPU about 0.2 s to build, and nearly all of them are in the first view: so there is
 *  always a picture (a white dot where there is none) and always a colour at the corners (`onePaint`), and what differs is a number.
 *  `wash` 1: the glow has the colour of the wall it falls on, or of the picture; 0: a colour of its own. */
export function paint(b: DistrictBuilder, p: THREE.MeshStandardMaterialParameters, day = 0, night = 0, wash = 0): THREE.MeshStandardMaterial {
  const m = std(b, { ...p, map: p.map ?? whiteDot(b), vertexColors: true, emissive: p.emissive ?? (day || night ? 0xffffff : 0), emissiveIntensity: day });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.wash = { value: wash };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float wash;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= mix(vec3(1.0), diffuseColor.rgb, wash);');
  };
  m.customProgramCacheKey = () => PAINT;
  if (wash === 0 || wash === 1) knowWash(m, wash);
  if (day || night) b.nightGlow(m, day, night);
  return m;
}

/** Colours, all white, for what is painted without any: the one program reads them. */
export function onePaint(root: THREE.Object3D): void {
  root.traverse((o) => {
    const mesh = o as THREE.InstancedMesh;
    if (!mesh.isMesh || (mesh.material as THREE.Material).customProgramCacheKey?.() !== PAINT) return;
    const g = mesh.geometry;
    if (!g.getAttribute('color')) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 3).fill(1), 3));
    if (mesh.isInstancedMesh && !mesh.instanceColor) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(mesh.count * 3).fill(1), 3);
  });
}

/** Paint that takes its colour from the corners and, after dark, some of the walk's own light. */
export const washed = (b: DistrictBuilder, p: THREE.MeshStandardMaterialParameters, night: number): THREE.MeshStandardMaterial => paint(b, { emissive: 0xffe2bd, ...p }, 0, night, 1);

export function linqKit(b: DistrictBuilder): LinqKit {
  const art = paintLinq(b);
  return {
    b,
    art,
    k: new Kit(),
    bulbs: new Glow(),
    held: [],
    mat: {
      plain: washed(b, { roughness: 0.85 }, 0.2),
      brick: washed(b, { map: courses(b, 32, 10.667, '#b8b0a6', [190, 255]), roughness: 0.92 }, 0.26),
      stone: washed(b, { map: courses(b, 64, 32, '#b4b0a8', [225, 255]), roughness: 0.88 }, 0.22),
      panel: washed(b, { map: courses(b, 64, 32, '#9a9ca0', [150, 255]), roughness: 0.6, metalness: 0.15 }, 0.24),
      metal: washed(b, { roughness: 0.45, metalness: 0.5 }, 0.1),
      // Fly LINQ's steel, washed in violet after dark
      violet: paint(b, { emissive: 0x8436ff, roughness: 0.5, metalness: 0.4 }, 0, 0.42),
      glow: b.res.material(new THREE.MeshBasicMaterial({ vertexColors: true })),
      glass: paint(b, { color: 0xbcd4de, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }),
      signs: paint(b, { map: art.signs, roughness: 0.5 }, 0.25, 0.68, 1),
      cut: lit(b, { map: art.signs, emissiveMap: art.signs, vertexColors: true, roughness: 0.5, alphaTest: 0.4, side: THREE.DoubleSide }, 0.35, 1.15),
      letters: lit(b, { map: art.signs, emissiveMap: art.signs, vertexColors: true, roughness: 0.5, alphaTest: 0.4, side: THREE.DoubleSide }, 0, 1.15),
      rooms: deepRooms(lit(b, { map: art.rooms, emissiveMap: art.rooms, roughness: 0.14, metalness: 0.2 }, 0.32, 0.8), { across: 2048 / 384, down: 4, deep: 2.6, people: 0.9, folk: art.folk }),
    },
  };
}

/** A picture off a sheet, facing local +z. */
export function pic(q: LinqKit, m: THREE.Material, s: Spot, x: number, y: number, z: number, w: number, h: number, ry = 0, rx = 0, tint = 0xffffff): void {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, s[0] + (s[2] - s[0]) * uv.getX(i), s[1] + (s[3] - s[1]) * uv.getY(i));
  q.k.add(g, m, tint, x, y, z, ry, rx);
}

/** A box by its edges in the current frame; `tile` metres of picture repeat over it. */
export function block(q: LinqKit, m: THREE.Material, c: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tile = 2): void {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  if ((m as THREE.MeshStandardMaterial).map) {
    const uv = g.getAttribute('uv');
    const n = g.getAttribute('normal');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (Math.abs(n.getX(i)) > 0.5 ? z1 - z0 : x1 - x0)) / tile, (uv.getY(i) * (y1 - y0)) / tile);
  }
  q.k.add(g, m, c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

/** Adds what the kit has gathered as one mesh a material. `near` metres: drawn only while somebody is that close to (x, z), local numbers. */
export function finish(q: LinqKit, near?: { x: number; z: number; r: number }, cast = true): void {
  const parent = new THREE.Group();
  const out = q.k.flush(parent);
  if (!near) return void q.held.push(...out);
  plant(q, parent, out, cast);
  nearOnly(q.b, parent, near.x, near.z, near.r);
}

/** Everything held back, as one mesh a material. */
export function settle(q: LinqKit): void {
  const parent = new THREE.Group();
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>();
  for (const m of q.held.splice(0)) by.set(m.material as THREE.Material, [...(by.get(m.material as THREE.Material) ?? []), m.geometry]);
  const out = [...by].map(([m, list]) => {
    const g = list.length > 1 ? mergeGeometries(list) : list[0];
    if (list.length > 1) for (const p of list) p.dispose();
    return new THREE.Mesh(g, m);
  });
  parent.add(...out);
  plant(q, parent, out, true);
}

function plant(q: LinqKit, parent: THREE.Group, out: THREE.Mesh[], cast: boolean): void {
  for (const m of out) {
    const solid = [q.mat.plain, q.mat.brick, q.mat.stone, q.mat.panel, q.mat.metal, q.mat.violet].includes(m.material as THREE.MeshStandardMaterial);
    m.castShadow = solid && cast;
    m.receiveShadow = solid;
  }
  adopt(q.b, out);
  q.b.root.add(parent);
}

export function nearOnly(b: DistrictBuilder, o: THREE.Object3D, x: number, z: number, r: number): void {
  const at = b.toWorld(x, 0, z);
  b.every(() => {
    o.visible = Math.hypot(viewer.cam.x - at.x, viewer.cam.z - at.z) < r;
  });
}

/** One thing many times over: what the kit has gathered, drawn at every one of `places`; small things (`cast` false) throw no shadow. */
export function many(q: LinqKit, places: readonly THREE.Matrix4[], r = 260, tint?: readonly number[], cast = true): void {
  const parts = q.k.flush(new THREE.Group()).map((m) => ({ g: m.geometry, m: m.material as THREE.Material, cast: cast && m.material !== q.mat.glow }));
  spread(q.b, parts, places, r, tint);
}

export function spread(b: DistrictBuilder, parts: readonly { g: THREE.BufferGeometry; m: THREE.Material; cast: boolean }[], places: readonly THREE.Matrix4[], r: number, tint?: readonly number[]): void {
  const groups = new Map<number, number[]>();
  // light enough to be drawn whole: one group. Otherwise by the hundred metres, so that far ones drop out
  const whole = parts.reduce((n, p) => n + (p.g.index?.count ?? p.g.getAttribute('position').count) / 3, 0) * places.length < 30000;
  places.forEach((p, i) => {
    const key = whole ? 0 : Math.floor((p.elements[12] + 1000) / 120);
    const list = groups.get(key);
    if (list) list.push(i);
    else groups.set(key, [i]);
  });
  const color = new THREE.Color();
  for (const list of groups.values()) {
    const parent = new THREE.Group();
    for (const { g, m, cast } of parts) {
      b.res.geometry(g);
      if (!b.res.owns(m)) b.res.shared(m);
      const mesh = new THREE.InstancedMesh(g, m, list.length);
      list.forEach((i, n) => {
        mesh.setMatrixAt(n, places[i]);
        if (tint) mesh.setColorAt(n, color.setHex(tint[i]));
      });
      mesh.castShadow = cast;
      mesh.receiveShadow = cast;
      mesh.computeBoundingSphere();
      parent.add(mesh);
    }
    b.root.add(parent);
    const mid = list.reduce((s, i) => [s[0] + places[i].elements[12] / list.length, s[1] + places[i].elements[14] / list.length], [0, 0]);
    nearOnly(b, parent, mid[0], mid[1], r + Math.max(...list.map((i) => Math.hypot(places[i].elements[12] - mid[0], places[i].elements[14] - mid[1]))) - 40);
  }
}

export const at = (x: number, y: number, z: number, ry = 0, s = 1): THREE.Matrix4 => new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z);

/** Palms, a few shapes shared by all of them. */
export function palms(b: DistrictBuilder, kind: 'fan' | 'date', heights: readonly number[], places: readonly THREE.Matrix4[], r = 420): void {
  heights.forEach((h, v) => {
    const mine = places.filter((_p, i) => i % heights.length === v);
    if (!mine.length) return;
    const parts = palmPieces(h, false, 3 + v * 7, kind).map((p) => ({ g: p.geo.clone().applyMatrix4(p.matrix), m: p.mat, cast: p.cast }));
    spread(b, parts, mine, r);
  });
}
