// The curved strips of artificial turf in the crushed rock down the middle of Las Vegas Boulevard (sat photos and street photographs: a green ribbon that
// swings from palm to palm, its edges cut clean, hardly higher than the stones). It used to be half a ball pressed flat: from Lou's height a green lozenge.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Merger } from '../world/southKit.ts';
import type { Lawn } from './s1Median.ts';

/** How high it lies over the stones at its edge and along its middle, metres. */
const EDGE_M = 0.05;
const CROWN_M = 0.11;
/** One repeat of the painted blades, metres. */
const BLADES_M = 1.6;
const SECTIONS = 14;
/** Across the strip: where, as a share of its half width, and how high, as a share of the crown (null: down at the stones). */
const ACROSS: ReadonlyArray<readonly [number, number | null]> = [[-1, null], [-0.985, 0], [-0.5, 0.75], [0, 1], [0.5, 0.75], [0.985, 0], [1, null]];

/** One strip, standing on `y`: rounded ends, and an S from side to side of `swing` metres. */
export function turfStrip(l: Lawn, half: number, swing: number, y: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const side = l.seed % 2 ? 1 : -1;
  const row = ACROSS.length;
  for (let i = 0; i <= SECTIONS; i++) {
    const t = Math.cos(Math.PI * (1 - i / SECTIONS)); // -1 to 1, closer together at the round ends
    const wide = Math.max(0.02, half * Math.sqrt(Math.max(0, 1 - t ** 6)));
    const middle = side * swing * Math.sin(t * Math.PI);
    const along = (t * l.len) / 2;
    for (const [a, up] of ACROSS) {
      const off = middle + a * wide;
      const x = l.x + l.tx * along - l.tz * off;
      const z = l.z + l.tz * along + l.tx * off;
      pos.push(x, y + (up === null ? -0.02 : EDGE_M + (CROWN_M - EDGE_M) * up * Math.min(1, wide / half)), z);
      uv.push(x / BLADES_M, z / BLADES_M);
    }
    if (i) for (let k = 0; k + 1 < row; k++) {
      const [p, q] = [(i - 1) * row + k, i * row + k];
      idx.push(p, p + 1, q, p + 1, q + 1, q);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function turfMaterial(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const S = 128;
  const c = b.res.canvas(S, S);
  const g = c.getContext('2d')!;
  g.fillStyle = '#4f6b33';
  g.fillRect(0, 0, S, S);
  // short blades lying every way: light, dark and a few straw-colored ones; one that runs over an edge comes in on the other side
  for (let i = 0; i < 2600; i++) {
    const [x, y] = [(i * 47.3) % S, (i * 83.9 + ((i * i) % 57)) % S];
    const turn = (i * 2.399) % 6.283;
    g.strokeStyle = i % 9 === 0 ? 'rgba(176,164,104,0.5)' : i % 2 ? 'rgba(122,152,74,0.55)' : 'rgba(38,58,26,0.5)';
    g.lineWidth = 1;
    for (const [dx, dy] of [[0, 0], [x < 5 ? S : x > S - 5 ? -S : 0, y < 5 ? S : y > S - 5 ? -S : 0]]) {
      g.beginPath();
      g.moveTo(x + dx, y + dy);
      g.lineTo(x + dx + Math.cos(turn) * 4, y + dy + Math.sin(turn) * 4);
      g.stroke();
    }
  }
  const map = b.res.texture(new THREE.CanvasTexture(c));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return b.res.material(new THREE.MeshStandardMaterial({ map, roughness: 1 }));
}

/** Lays the strips on the median's stones at height `y`. `free` (x, z, reach) says whether nothing paved lies there. */
export function layTurf(b: DistrictBuilder, mg: Merger, lawns: readonly Lawn[], y: number, free: (x: number, z: number, reach: number) => boolean): void {
  let mat: THREE.Material | null = null;
  for (const l of lawns) {
    const half = 0.8 + (l.seed % 5) * 0.09;
    // as wide a swing as the median has room for, and no wedge of turf out over the asphalt
    const swing = [0.55, 0.3, 0].find((s) => [-0.5, -0.25, 0, 0.25, 0.5].every((f) => free(l.x + l.tx * l.len * f, l.z + l.tz * l.len * f, half + s + 0.15)));
    if (swing === undefined) continue;
    mg.add(turfStrip(l, half, swing, y), (mat ??= turfMaterial(b)), false);
  }
}
