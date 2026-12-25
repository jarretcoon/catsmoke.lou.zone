// The woods on the Wynn's hill and along its sidewalk as they are seen from the Boulevard: pines with crowns in dark, ragged clouds of needles, lighter leaf trees between them, and
// here and there a weeping cedar that hangs like a grey curtain. A handful of shapes, drawn many times over, each turned and stretched its own way.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { rng } from '../world/buildingGen.ts';

/** One tree: its foot, and how high it stands. */
export interface HillTree {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly h: number;
  /** Where people see it from the street: its boughs and leaves are cut out one by one round a small dark heart. The rest is clumps with few faces. */
  readonly near: boolean;
  /** A leaf tree or a pine; left out, it is whichever comes. */
  readonly leafy?: boolean;
  /** How wide it stands for its height (1 is the hill's). */
  readonly wide?: number;
}

type Shape = { pos: number[]; nor: number[]; uv: number[]; col: number[] };

function put(s: Shape, g: THREE.BufferGeometry, shade: (y: number) => number): void {
  const f = g.index ? g.toNonIndexed() : g;
  const [p, n, u] = ['position', 'normal', 'uv'].map((k) => f.getAttribute(k));
  for (let i = 0; i < p.count; i++) {
    s.pos.push(p.getX(i), p.getY(i), p.getZ(i));
    s.nor.push(n.getX(i), n.getY(i), n.getZ(i));
    s.uv.push(u.getX(i), u.getY(i));
    const v = shade(p.getY(i));
    s.col.push(v, v, v);
  }
  g.dispose();
  if (f !== g) f.dispose();
}

/** A cloud of leaves of half-widths (rx, ry, rz) about (x, y, z): its corners pushed in and out, dark underneath, light on top. */
function cloud(s: Shape, r: () => number, fine: boolean, x: number, y: number, z: number, rx: number, ry: number, tone: number): void {
  const g = new THREE.IcosahedronGeometry(1, fine ? 1 : 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const n = g.getAttribute('normal') as THREE.BufferAttribute;
  const seed = r() * 40;
  const turn = r() * 6.28;
  for (let i = 0; i < p.count; i++) {
    const [a, b, c] = [p.getX(i), p.getY(i), p.getZ(i)];
    // the same push for every face that meets at a corner, so the clump stays closed
    const q = Math.sin(a * 12.99 + b * 78.23 + c * 37.72 + seed) * 43758.55;
    const k = 0.72 + (q - Math.floor(q)) * 0.52;
    p.setXYZ(i, a * k * rx, b * k * ry, c * k * rx);
    n.setXYZ(i, a, b * 1.2 + 0.15, c);
  }
  n.needsUpdate = true;
  g.normalizeNormals();
  g.rotateY(turn);
  g.translate(x, y, z);
  put(s, g, (h) => tone * (0.5 + 0.55 * THREE.MathUtils.clamp((h - y) / ry / 2 + 0.5, 0, 1)));
}

const done = (s: Shape): THREE.BufferGeometry => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(s.nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
  // a corner that faces share is worked out once, not once a face: these are drawn hundreds of times
  const m = mergeVertices(g, 1e-4);
  g.dispose();
  return m;
};

const trunk = (s: Shape, h: number, r: number, lean: number): void => {
  const g = new THREE.CylinderGeometry(r * 0.5, r, h, 5, 1, true);
  g.rotateZ(lean);
  g.translate(-Math.sin(lean) * h * 0.5, h / 2, 0);
  put(s, g, () => 0.3);
};

/** A pine one unit high: clouds of needles on the ends of its branches, wide below the middle and ending in a blunt, uneven top. */
export function pine(seed: number, fine: boolean): THREE.BufferGeometry {
  const r = rng(seed * 97 + 13);
  const s: Shape = { pos: [], nor: [], uv: [], col: [] };
  trunk(s, 0.7, 0.03, (r() - 0.5) * 0.12);
  const rows: [number, number, number][] = [[0.3, 0.2, 3], [0.5, 0.19, 3], [0.7, 0.12, 2]]; // height, how far out, how many
  for (const [y, out, n] of rows) {
    const a0 = r() * 6.28;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * 6.28 + (r() - 0.5) * 0.7;
      cloud(s, r, fine, Math.cos(a) * out, y + (r() - 0.5) * 0.1, Math.sin(a) * out, 0.17 + r() * 0.05, 0.115 + r() * 0.03, 0.8 + r() * 0.35);
    }
  }
  cloud(s, r, fine, (r() - 0.5) * 0.08, 0.88, (r() - 0.5) * 0.08, 0.13, 0.12, 1.05);
  return done(s);
}

/** A leaf tree one unit high: a round light crown in four heaps. */
export function leafTree(seed: number, fine: boolean): THREE.BufferGeometry {
  const r = rng(seed * 31 + 7);
  const s: Shape = { pos: [], nor: [], uv: [], col: [] };
  trunk(s, 0.55, 0.025, 0.05);
  const a0 = r() * 6.28;
  for (let i = 0; i < 3; i++) {
    const a = a0 + i * 2.09;
    cloud(s, r, fine, Math.cos(a) * 0.17, 0.46 + r() * 0.1, Math.sin(a) * 0.17, 0.24, 0.21, 0.85 + r() * 0.3);
  }
  cloud(s, r, fine, 0, 0.76, 0, 0.21, 0.21, 1.1);
  return done(s);
}

/** A weeping cedar one unit high: long grey-green curtains that hang from crooked arms. */
function weeping(seed: number): THREE.BufferGeometry {
  const r = rng(seed * 19 + 3);
  const s: Shape = { pos: [], nor: [], uv: [], col: [] };
  trunk(s, 0.8, 0.03, 0.1);
  for (let i = 0; i < 34; i++) {
    const a = r() * 6.28;
    const out = 0.05 + Math.sqrt(r()) * 0.3;
    const top = 0.98 - out * 0.75 - r() * 0.12;
    const long = 0.22 + r() * 0.32;
    const g = new THREE.PlaneGeometry(0.075, long, 1, 1);
    const p = g.getAttribute('position');
    for (let k = 2; k < 4; k++) p.setX(k, p.getX(k) * 0.25); // to a point below
    g.rotateY(a + Math.PI / 2 + (r() - 0.5));
    g.translate(Math.cos(a) * out, top - long / 2, Math.sin(a) * out);
    const n = g.getAttribute('normal');
    for (let k = 0; k < n.count; k++) n.setXYZ(k, Math.cos(a) * 0.8, 0.6, Math.sin(a) * 0.8);
    const tone = 0.75 + r() * 0.4;
    put(s, g, (y) => tone * (0.6 + 0.4 * THREE.MathUtils.clamp((y - top + long) / long, 0, 1)));
  }
  return done(s);
}

/** Needles and small leaves, light on dark, over every clump: 128 pixels square. */
export function paintLeafage(g: CanvasRenderingContext2D): void {
  const r = rng(4711);
  g.fillStyle = '#9aa28c';
  g.fillRect(0, 0, 128, 128);
  g.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    g.strokeStyle = ['#ffffff', '#dfe6cc', '#7e886c', '#4f5a42'][i % 4];
    g.lineWidth = 1.2 + r() * 1.4;
    const [x, y, a] = [r() * 128, r() * 128, r() * 6.28];
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7);
    g.stroke();
  }
}

export function leafage(b: DistrictBuilder): THREE.Texture {
  const c = b.res.canvas(128, 128);
  paintLeafage(c.getContext('2d') as CanvasRenderingContext2D);
  const t = b.res.texture(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 3);
  return t;
}

export const PINES = [0x5f8347, 0x507440, 0x6b8c50, 0x587c4f];
export const LEAVES = [0x8fae48, 0x7f9f42, 0xa0b858];

/** Plants them all. Two of three are pines, the rest leaf trees, with a few weeping cedars where the walk sees them. */
export function hillWoods(b: DistrictBuilder, trees: readonly HillTree[]): void {
  const r = rng(2005);
  const m = b.res.material(new THREE.MeshStandardMaterial({ map: leafage(b), vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
  const shapes = [pine(1, true), leafTree(1, true), weeping(1), pine(3, false), leafTree(2, false)];
  const at: HillTree[][] = shapes.map(() => []);
  const leaves = new Foliage();
  trees.forEach((t, i) => {
    const leafy = t.leafy ?? i % 3 === 1;
    const weeps = t.near && t.leafy === undefined && i % 23 === 7;
    if (!t.near || weeps) return void at[weeps ? 2 : 3 + (leafy ? 1 : 0)].push(t);
    // the clumps are what is dark behind the leaves
    at[leafy ? 4 : 3].push({ ...t, h: t.h * 0.84, wide: (leafy ? 0.5 : 0.3) * (t.wide ?? 1) });
    if (leafy) {
      leaves.broadleaf(t.x, t.y, t.z, t.h * 1.02, i);
      leaves.broadleaf(t.x, t.y, t.z, t.h * 0.94, i + 0.31);
    } else {
      leaves.pine(t.x, t.y, t.z, t.h * 1.12, i);
      leaves.pine(t.x, t.y, t.z, t.h * 1.02, i + 0.31);
    }
  });
  const place = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const color = new THREE.Color();
  shapes.forEach((g, k) => {
    const mine = at[k];
    if (!mine.length) return g.dispose();
    const me = new THREE.InstancedMesh(b.res.geometry(g), m, mine.length);
    mine.forEach((t, i) => {
      const wide = t.h * (0.95 + r() * 0.4) * (t.wide ?? 1);
      turn.setFromEuler(new THREE.Euler((r() - 0.5) * 0.14, r() * 6.28, (r() - 0.5) * 0.14));
      me.setMatrixAt(i, place.compose(new THREE.Vector3(t.x, t.y, t.z), turn, new THREE.Vector3(wide, t.h, wide)));
      const list = k === 2 ? [0xa8b8a4] : k === 1 || k === 4 ? LEAVES : PINES;
      me.setColorAt(i, color.setHex(list[Math.floor(r() * list.length)]).multiplyScalar(0.85 + r() * 0.35));
    });
    me.name = 'wynn-trees';
    me.castShadow = k === 2;
    me.receiveShadow = true;
    me.computeBoundingSphere();
    b.root.add(me);
  });
  const boughs = leaves.mesh(foliageMaterial(b));
  if (!boughs) return;
  b.res.geometry(boughs.geometry);
  boughs.name = 'wynn-boughs';
  b.root.add(boughs);
}
