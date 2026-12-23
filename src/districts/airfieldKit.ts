// The airfield's aircraft and fence art: one low-poly business jet and one helicopter (each a white-and-dark body and a trim part that
// takes the colour scheme), and the canvases for the chain link and its signs. No operator's name or mark on anything.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FENCE_H, FENCE_TOP } from './airfieldPlan.ts';

const WHITE = 0xf1f2f0;
const DARK = 0x1d232b;
const METAL = 0x8f969d;

export interface Craft {
  body: THREE.BufferGeometry;
  trim: THREE.BufferGeometry;
  /** Where its lights sit, local: [x, y, z, colour]. */
  lights: ReadonlyArray<readonly [number, number, number, number]>;
}

/** A part painted one colour, ready to merge (no index, position + normal + colour). */
function part(g: THREE.BufferGeometry, colour: number): THREE.BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g;
  if (flat !== g) g.dispose();
  flat.deleteAttribute('uv');
  const c = new THREE.Color(colour);
  const n = flat.getAttribute('position').count;
  const data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) data.set([c.r, c.g, c.b], i * 3);
  flat.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return flat;
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const out = mergeGeometries(parts, false)!;
  for (const p of parts) p.dispose();
  return out;
}

/** A round body along z, from z0 to z1, with radius r0 at z0 and r1 at z1. */
const tube = (r0: number, r1: number, z0: number, z1: number, x = 0, y = 0, seg = 10): THREE.BufferGeometry =>
  new THREE.CylinderGeometry(r1, r0, z1 - z0, seg, 1).rotateX(Math.PI / 2).translate(x, y, (z0 + z1) / 2);

const box = (w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** A flat wing from its root to its tip: chord runs along z, `back` is how far the tip's leading edge sits behind the root's. */
function wing(rootX: number, tipX: number, y: number, z: number, root: number, tip: number, back: number, rise = 0, t = 0.12): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const out = p.getX(i) > 0;
    const chord = out ? tip : root;
    const lead = out ? z - back : z;
    p.setXYZ(i, out ? tipX : rootX, y + (out ? rise : 0) + p.getY(i) * t, lead - (0.5 - p.getZ(i)) * chord);
  }
  // a mirrored wing would turn its faces inside out
  if (tipX < rootX) {
    const idx = g.index!;
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i);
      idx.setX(i, idx.getX(i + 1));
      idx.setX(i + 1, a);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** An upright fin in the z-y plane, swept back. */
function fin(y0: number, y1: number, z: number, root: number, tip: number, back: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const up = p.getY(i) > 0;
    const chord = up ? tip : root;
    const lead = up ? z - back : z;
    p.setXYZ(i, p.getX(i) * 0.14, up ? y1 : y0, lead - (0.5 - p.getZ(i)) * chord);
  }
  g.computeVertexNormals();
  return g;
}

/** A light business jet, about 17 m long and across, nose along +z, standing on its wheels. */
export function jet(): Craft {
  const y = 1.9;
  const body: THREE.BufferGeometry[] = [
    part(tube(0.95, 0.95, -4.5, 4.6, 0, y), WHITE),
    part(tube(0.95, 0.12, 4.6, 8.4, 0, y - 0.0), WHITE),
    part(tube(0.25, 0.95, -8.2, -4.5, 0, y + 0.15), WHITE),
    part(wing(0.6, 8.4, y - 0.55, 1.4, 3, 1.1, 2.4, 0.45), WHITE),
    part(wing(-0.6, -8.4, y - 0.55, 1.4, 3, 1.1, 2.4, 0.45), WHITE),
    part(wing(0.1, 3.4, y + 3.15, -6.6, 1.7, 0.8, 1.1), WHITE),
    part(wing(-0.1, -3.4, y + 3.15, -6.6, 1.7, 0.8, 1.1), WHITE),
    part(box(0.1, 0.5, 0.95, 0.9, y + 0.3, 5.2), DARK), // the cockpit's windows
    part(box(0.1, 0.5, 0.95, -0.9, y + 0.3, 5.2), DARK),
    part(box(1.5, 0.42, 0.1, 0, y + 0.55, 6.05), DARK),
  ];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) body.push(part(box(0.06, 0.3, 0.3, s * 0.945, y + 0.2, 3.2 - i * 0.8), DARK));
  for (const s of [-1, 1]) {
    body.push(part(tube(0.52, 0.58, -5.4, -2.6, s * 1.55, y + 0.35), METAL));
    body.push(part(tube(0.4, 0.4, -2.62, -2.55, s * 1.55, y + 0.35), DARK));
    body.push(part(box(0.7, 0.12, 0.9, s * 1.0, y + 0.3, -4), METAL));
    body.push(part(box(0.12, 1.0, 0.12, s * 1.7, 0.75, 0), METAL));
    body.push(part(tube(0.34, 0.34, -0.14, 0.14, 0, 0, 10).rotateY(Math.PI / 2).translate(s * 1.7, 0.34, 0), DARK));
  }
  body.push(part(box(0.12, 0.75, 0.12, 0, 0.75, 5.3), METAL));
  body.push(part(tube(0.28, 0.28, -0.1, 0.1, 0, 0, 10).rotateY(Math.PI / 2).translate(0, 0.28, 5.3), DARK));
  const trim = merge([
    part(fin(y + 0.6, y + 3.2, -5.2, 2.8, 1.5, 1.6), WHITE),
    part(box(0.04, 0.16, 9, 0.955, y - 0.15, 0.1), WHITE),
    part(box(0.04, 0.16, 9, -0.955, y - 0.15, 0.1), WHITE),
    part(box(0.2, 0.3, 0.9, 8.4, y + 0.05, -1.4), WHITE),
    part(box(0.2, 0.3, 0.9, -8.4, y + 0.05, -1.4), WHITE),
  ]);
  return {
    body: merge(body),
    trim,
    lights: [[8.55, y + 0.1, -1.2, 0x22ff55], [-8.55, y + 0.1, -1.2, 0xff2a22], [0, y + 3.35, -8.2, 0xffffff]],
  };
}

/** A sightseeing helicopter, about 12 m from nose to tail, on skids, rotor at rest. */
export function helicopter(): Craft {
  const body: THREE.BufferGeometry[] = [
    part(new THREE.SphereGeometry(1, 10, 7).scale(1.05, 1.05, 1.9).translate(0, 1.65, 1.0), WHITE),
    part(new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(0.86, 0.72, 1.0).translate(0, 1.85, 2.02), DARK),
    part(tube(0.14, 0.34, -5.8, -0.6, 0, 2.0, 8), WHITE),
    part(box(1.1, 0.5, 1.6, 0, 2.75, 0.3), WHITE),
    part(box(0.16, 0.5, 0.16, 0, 3.15, 0.5), METAL),
    part(box(0.26, 0.06, 11.4, 0, 3.42, 0.5).translate(0, 0, -0.5).rotateY(0.55).translate(0, 0, 0.5), DARK),
    part(box(11.4, 0.06, 0.26, 0, 3.42, 0.5), DARK),
    part(box(0.06, 1.7, 0.16, 0.2, 2.15, -5.85), DARK),
    part(box(1.9, 0.08, 0.55, 0, 2.0, -4.3), WHITE),
  ];
  for (const s of [-1, 1]) {
    body.push(part(box(0.1, 0.1, 3.4, s * 1.05, 0.08, 0.9), METAL));
    for (const z of [0.1, 1.7]) body.push(part(box(0.09, 0.85, 0.09, s * 0.95, 0.5, z), METAL));
    body.push(part(box(0.05, 0.55, 0.9, s * 1.035, 1.95, 1.0), DARK));
  }
  const trim = merge([
    part(fin(1.7, 3.3, -5.2, 1.0, 0.6, 0.55), WHITE),
    part(box(0.06, 0.28, 2.8, 1.05, 1.35, 0.9), WHITE),
    part(box(0.06, 0.28, 2.8, -1.05, 1.35, 0.9), WHITE),
  ]);
  return { body: merge(body), trim, lights: [[1.1, 1.0, 1.0, 0x22ff55], [-1.1, 1.0, 1.0, 0xff2a22]] };
}

/** One metre of fence, its whole height: chain link to FENCE_H, a rail, and coils of barbed wire above. */
export function fencePaint(c: HTMLCanvasElement): void {
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const perM = c.width;
  const yAt = (h: number) => c.height * (1 - h / FENCE_TOP);
  g.clearRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(190,198,204,0.95)';
  g.lineWidth = 1.4;
  g.beginPath();
  // diamonds 1/8 m across; the lines run past the edges so neighbouring metres join
  const step = perM / 8;
  for (let k = -c.height; k < c.width + c.height; k += step) {
    g.moveTo(k, yAt(0));
    g.lineTo(k + (yAt(0) - yAt(FENCE_H)), yAt(FENCE_H));
    g.moveTo(k, yAt(0));
    g.lineTo(k - (yAt(0) - yAt(FENCE_H)), yAt(FENCE_H));
  }
  g.stroke();
  g.clearRect(0, 0, c.width, yAt(FENCE_H));
  g.lineWidth = 3;
  for (const h of [0.06, FENCE_H]) {
    g.beginPath();
    g.moveTo(0, yAt(h));
    g.lineTo(c.width, yAt(h));
    g.stroke();
  }
  g.lineWidth = 2;
  const r = (yAt(FENCE_H) - yAt(FENCE_TOP)) * 0.42;
  const mid = (yAt(FENCE_H) + yAt(FENCE_TOP)) / 2;
  for (let x = 0; x <= c.width; x += perM / 4) {
    g.beginPath();
    g.arc(x, mid, r, 0, Math.PI * 2);
    g.stroke();
    for (const a of [0.6, 2.2, 3.8, 5.4]) {
      const bx = x + Math.cos(a) * r;
      const by = mid + Math.sin(a) * r;
      g.beginPath();
      g.moveTo(bx - 3, by - 3);
      g.lineTo(bx + 3, by + 3);
      g.moveTo(bx - 3, by + 3);
      g.lineTo(bx + 3, by - 3);
      g.stroke();
    }
  }
}

export function signPaint(c: HTMLCanvasElement): void {
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const w = c.width;
  const h = c.height;
  g.fillStyle = '#f4f4f2';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#b3141b';
  g.fillRect(6, 6, w - 12, h * 0.45);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `bold ${Math.round(h * 0.17)}px Arial, sans-serif`;
  g.fillStyle = '#ffffff';
  g.fillText('RESTRICTED AREA', w / 2, h * 0.27, w - 24);
  g.fillStyle = '#141414';
  g.font = `bold ${Math.round(h * 0.13)}px Arial, sans-serif`;
  g.fillText('NO TRESPASSING', w / 2, h * 0.64, w - 24);
  g.font = `${Math.round(h * 0.1)}px Arial, sans-serif`;
  g.fillText('AIRPORT OPERATIONS AREA', w / 2, h * 0.83, w - 24);
}

/** A tile of loose stones or weathered paving: `colours[0]` under specks of the others. Tiles both ways. */
export function speckle(c: HTMLCanvasElement, colours: readonly string[], size: number, seed: number): void {
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = colours[0];
  g.fillRect(0, 0, c.width, c.height);
  let s = seed;
  const next = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const n = Math.round((c.width * c.height) / (size * size));
  for (let i = 0; i < n; i++) {
    g.fillStyle = colours[1 + Math.floor(next() * (colours.length - 1))];
    g.fillRect(Math.floor(next() * c.width), Math.floor(next() * c.height), size, size);
  }
}
