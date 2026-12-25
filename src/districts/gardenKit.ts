// What the clipped gardens before the resorts are made of: an outline evened out into steps, a strip with the same section all along it (a curb, a hedge, a bed
// of flowers), and the pictures of mown grass, box leaves and red and white blooms.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { GROUND_NIGHT, lampLit } from '../world/groundGlow.ts';
import type { Pt } from './heroNynyKit.ts';

const TAU = Math.PI * 2;

export const areaOf = (r: readonly Pt[]): number => r.reduce((s, p, i) => s + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0) / 2;

/** The outline with its corners cut round, then a point every `step` metres. */
export function even(ring: readonly Pt[], step: number): Pt[] {
  let r: Pt[] = areaOf(ring) > 0 ? [...ring] : [...ring].reverse();
  for (let k = 0; k < 2; k++) {
    r = r.flatMap((p, i): Pt[] => {
      const q = r[(i + 1) % r.length];
      return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]];
    });
  }
  const len = r.reduce((s, p, i) => s + Math.hypot(r[(i + 1) % r.length][0] - p[0], r[(i + 1) % r.length][1] - p[1]), 0);
  const n = Math.max(8, Math.round(len / step));
  const out: Pt[] = [];
  let i = 0;
  let gone = 0;
  for (let k = 0; k < n; k++) {
    const want = (len * k) / n;
    for (;;) {
      const [p, q] = [r[i], r[(i + 1) % r.length]];
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (gone + d >= want || i === r.length - 1) {
        const t = d ? (want - gone) / d : 0;
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        break;
      }
      gone += d;
      i++;
    }
  }
  return out;
}

/** The way in from the edge at each point of an outline. */
export const inward = (r: readonly Pt[]): Pt[] =>
  r.map((_, i) => {
    const [a, c] = [r[(i + r.length - 1) % r.length], r[(i + 1) % r.length]];
    const d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    return [-(c[1] - a[1]) / d, (c[0] - a[0]) / d];
  });

/** The same ways in, shorter where an outline turns too sharply (or is too narrow) for a strip `deep` metres wide: there it draws in instead of folding over itself. */
export function eased(r: readonly Pt[], ways: readonly Pt[], deep: number): Pt[] {
  const near = ([x, z]: Pt): number => {
    let m = Infinity;
    for (let i = 0; i < r.length; i++) {
      const [a, c] = [r[i], r[(i + 1) % r.length]];
      const [dx, dz] = [c[0] - a[0], c[1] - a[1]];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t));
    }
    return m;
  };
  const room = r.map((p, i) => {
    let d = deep;
    while (d > 0.3 && near([p[0] + ways[i][0] * d, p[1] + ways[i][1] * d]) < d * 0.9) d -= 0.1;
    return d / deep;
  });
  return ways.map(([x, z], i) => {
    const k = Math.min(room[i], (room[(i + 1) % r.length] + room[(i + r.length - 1) % r.length]) / 2 + 0.1);
    return [x * k, z * k];
  });
}

/** A strip with the same cut all along: `cut` is its section, metres in from the line and up. Its picture runs in metres over `tile`. */
export function strip(line: readonly Pt[], ways: readonly Pt[], cut: readonly Pt[], y: number, tile: number, rough: () => number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let along = 0;
  line.forEach(([x, z], i) => {
    if (i) along += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]);
    let across = 0;
    cut.forEach(([o, up], k) => {
      if (k) across += Math.hypot(o - cut[k - 1][0], up - cut[k - 1][1]);
      const j = k && k < cut.length - 1 ? rough() : 0;
      pos.push(x + ways[i][0] * (o + j), y + up + j, z + ways[i][1] * (o + j));
      uv.push(along / tile, across / tile);
    });
  });
  const n = cut.length;
  for (let i = 0; i + 1 < line.length; i++) for (let k = 0; k + 1 < n; k++) idx.push(i * n + k, i * n + k + 1, (i + 1) * n + k, (i + 1) * n + k, i * n + k + 1, (i + 1) * n + k + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function picture(b: DistrictBuilder, base: string, draw: (dot: (x: number, y: number, rx: number, ry: number, turn: number, color: string) => void) => void): THREE.CanvasTexture {
  const S = 256;
  const c = b.res.canvas(S, S);
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);
  draw((x, y, rx, ry, turn, color) => {
    g.fillStyle = color;
    const r = Math.max(rx, ry);
    // (again over the edges it crosses, so that the picture repeats without a seam)
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      if (x + dx + r < 0 || x + dx - r > S || y + dy + r < 0 || y + dy - r > S) continue;
      g.beginPath();
      g.ellipse(x + dx, y + dy, rx, ry, turn, 0, TAU);
      g.fill();
    }
  });
  const t = b.res.texture(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const plants = (b: DistrictBuilder, map: THREE.Texture, both = false): THREE.MeshStandardMaterial =>
  b.nightGlow(b.res.material(lampLit(new THREE.MeshStandardMaterial({ map, roughness: 0.95, side: both ? THREE.DoubleSide : THREE.FrontSide }))), 0, GROUND_NIGHT);

export interface GardenLooks {
  readonly grass: THREE.MeshStandardMaterial;
  readonly box: THREE.MeshStandardMaterial;
  readonly bloom: THREE.MeshStandardMaterial;
}

export function* gardenLooks(b: DistrictBuilder): Generator<string, GardenLooks, void> {
  const R = b.rand;
  const S = 256;
  const grass = plants(b, picture(b, '#64843f', (dot) => {
    for (let i = 0; i < 36; i++) dot(R() * S, R() * S, 14 + R() * 34, 10 + R() * 22, R() * 3, R() < 0.5 ? 'rgba(58,96,38,0.2)' : 'rgba(136,172,84,0.16)');
    for (let i = 0; i < 2600; i++) dot(R() * S, R() * S, 0.7, 2 + R() * 2.4, (R() - 0.5) * 1.2, ['rgba(44,78,30,0.5)', 'rgba(128,168,78,0.42)', 'rgba(88,128,52,0.5)'][i % 3]);
  }));
  yield 'grass';
  const box = plants(b, picture(b, '#27431f', (dot) => {
    for (let i = 0; i < 1500; i++) dot(R() * S, R() * S, 2.2 + R() * 2.6, 1.6 + R() * 1.6, R() * 3, ['#35592a', '#42703a', '#5a8a41', '#2c4a24', '#6f9c4c'][Math.min(4, Math.floor((i / 1500) * 4 + R()))]);
  }), true);
  yield 'box leaves';
  const bloom = plants(b, picture(b, '#2f5226', (dot) => {
    for (let i = 0; i < 420; i++) dot(R() * S, R() * S, 4 + R() * 4, 2 + R() * 2, R() * 3, ['#3d6a30', '#558240', '#2a4a22'][i % 3]);
    for (let i = 0; i < 210; i++) {
      const [x, y] = [R() * S, R() * S];
      const c = ['#d8262c', '#f4f0ea', '#e8437a', '#f0b429'][Math.floor(R() * 4)];
      for (let k = 0; k < 5; k++) dot(x + Math.cos(k * 1.257) * 3.6, y + Math.sin(k * 1.257) * 3.6, 3.4, 3, k, c);
      dot(x, y, 1.7, 1.7, 0, '#f6d35a');
    }
  }), true);
  yield 'flowers';
  return { grass, box, bloom };
}
