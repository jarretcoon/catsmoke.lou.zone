import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { burgerGeometry } from './burgerShape';
import type { Meal } from './innoutMenu';

/*
 * What an order looks like, at its real size (innoutMenu.ts says what is in it): a burger about 11 cm across in its paper, a paper boat of fries, a cup with
 * a lid and a straw, and the red tray under them. One geometry with vertex colours for each kind of order, on one shared material: a tray that moves with
 * its owner is one draw call. The base is at y = 0.
 */

let material: THREE.MeshStandardMaterial | null = null;
const cache = new Map<string, THREE.BufferGeometry>();

/** `g` in one colour, without what a merge would trip over. */
function tinted(g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  const c = new THREE.Color(hex);
  const n = out.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  out.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return out;
}

const SIZE = 0.52;

function burger(patties: number): THREE.BufferGeometry[] {
  const g = burgerGeometry();
  g.scale(SIZE, SIZE, SIZE);
  if (patties <= 2) return [g];
  // a 3x3 or a 4x4: the same burger with more layers, so everything over the patties moves up
  const more = patties - 2;
  const step = 0.026 * SIZE;
  const y0 = 0.098 * SIZE;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) >= y0) p.setY(i, p.getY(i) + more * step);
  const parts = [g];
  for (let i = 0; i < more; i++) {
    parts.push(tinted(new THREE.CylinderGeometry(0.105 * SIZE, 0.105 * SIZE, step * 0.75, 14).translate(0, y0 + step * (i + 0.4), 0), 0x4b2713));
    parts.push(tinted(new THREE.BoxGeometry(0.155 * SIZE, step * 0.25, 0.155 * SIZE).rotateY(0.4 + i).translate(0, y0 + step * (i + 0.9), 0), 0xffc72e));
  }
  return parts;
}

function fries(): THREE.BufferGeometry[] {
  const PAPER = 0xf4efe4;
  const parts = [tinted(new THREE.BoxGeometry(0.15, 0.005, 0.085).translate(0, 0.003, 0), PAPER)];
  for (const s of [-1, 1]) {
    parts.push(tinted(new THREE.BoxGeometry(0.15, 0.035, 0.004).rotateX(s * 0.3).translate(0, 0.019, s * 0.047), PAPER));
    parts.push(tinted(new THREE.BoxGeometry(0.004, 0.035, 0.085).rotateZ(-s * 0.3).translate(s * 0.08, 0.019, 0), PAPER));
    parts.push(tinted(new THREE.BoxGeometry(0.13, 0.007, 0.0046).rotateX(s * 0.3).translate(0, 0.02, s * 0.0478), 0xc8141f)); // the red band on the paper
  }
  for (let i = 0; i < 26; i++) {
    const r = (k: number): number => ((((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1) + 1) % 1);
    const g = new THREE.BoxGeometry(0.007, 0.007, 0.05 + r(1) * 0.035);
    g.rotateX((r(2) - 0.5) * 0.7).rotateY(r(3) * Math.PI);
    parts.push(tinted(g.translate((r(4) - 0.5) * 0.105, 0.02 + r(5) * 0.032, (r(6) - 0.5) * 0.045), [0xf0c04c, 0xe8b23c, 0xf6cf66][i % 3]));
  }
  return parts;
}

function cup(kind: 'soda' | 'shake' | 'water'): THREE.BufferGeometry[] {
  const h = kind === 'water' ? 0.095 : 0.15;
  const at = (y: number): number => 0.031 + 0.08 * y;
  const parts = [tinted(new THREE.CylinderGeometry(at(h), at(0), h, 16).translate(0, h / 2, 0), 0xf8f6f0)];
  if (kind === 'water') return [...parts, tinted(new THREE.CylinderGeometry(at(h) - 0.003, at(h) - 0.003, 0.002, 16).translate(0, h, 0), 0x9fc6d8)];
  for (const y of [0.028, 0.1]) parts.push(tinted(new THREE.CylinderGeometry(at(y + 0.004) + 0.0006, at(y) + 0.0006, 0.004, 16, 1, true).translate(0, y + 0.002, 0), 0xc8141f));
  for (let i = 0; i < 6; i++) {
    // a palm: a trunk and a crown, round the cup
    const a = (i / 6) * Math.PI * 2;
    parts.push(tinted(new THREE.BoxGeometry(0.003, 0.036, 0.002).translate(0, 0.056, at(0.056)).rotateY(a), 0xc8141f));
    parts.push(tinted(new THREE.BoxGeometry(0.018, 0.012, 0.002).translate(0, 0.08, at(0.08)).rotateY(a), 0xc8141f));
  }
  parts.push(tinted(new THREE.CylinderGeometry(0.044, 0.045, 0.008, 16).translate(0, h + 0.003, 0), 0xf2f2f2));
  parts.push(tinted(new THREE.CylinderGeometry(0.0035, 0.0035, 0.1, 6).rotateZ(0.12).translate(0.004, h + 0.045, 0), kind === 'shake' ? 0xf8f8f8 : 0xd81e2a));
  return parts;
}

/** An order as one mesh. `tray`: on its red tray (the burger to one side, the fries in front, the cup behind). */
export function mealMesh(meal: Meal, tray: boolean): THREE.Mesh {
  const key = `${meal.burger ?? 0}|${meal.fries ?? ''}|${meal.cup ?? ''}|${tray}`;
  let g = cache.get(key);
  if (!g) {
    const parts: THREE.BufferGeometry[] = [];
    const one = [meal.burger, meal.fries, meal.cup].filter(Boolean).length === 1;
    const put = (some: THREE.BufferGeometry[], x: number, z: number): void => {
      for (const p of some) parts.push(tray ? p.translate(one ? 0 : x, 0.008, one ? 0 : z) : p);
    };
    if (tray) {
      parts.push(tinted(new THREE.BoxGeometry(0.38, 0.008, 0.27).translate(0, 0.004, 0), 0xb5121b));
      for (const s of [-1, 1]) {
        parts.push(tinted(new THREE.BoxGeometry(0.38, 0.016, 0.008).translate(0, 0.012, s * 0.135), 0xc8141f));
        parts.push(tinted(new THREE.BoxGeometry(0.008, 0.016, 0.27).translate(s * 0.19, 0.012, 0), 0xc8141f));
      }
    }
    if (meal.burger) put(burger(meal.burger), -0.1, 0.01);
    if (meal.fries) put(fries(), 0.075, 0.055);
    if (meal.cup) put(cup(meal.cup), 0.11, -0.065);
    const flat = parts.map((p) => {
      const q = p.index ? p.toNonIndexed() : p;
      for (const name of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(name)) q.deleteAttribute(name);
      return q;
    });
    g = mergeGeometries(flat, false)!;
    cache.set(key, g);
  }
  material ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  return new THREE.Mesh(g, material);
}

/** The part of the order that is eaten first: in the paw, while the rest stays on the tray. */
export const inHand = (m: Meal): Meal => (m.burger ? { burger: m.burger } : m.fries ? { fries: true } : { cup: m.cup });
