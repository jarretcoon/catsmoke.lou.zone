// The pictures of every kind of road, one layer each of one stacked texture. A road tile has ten or more kinds (three lanes one way, five with a turn lane, ...);
// with a picture and a material to each, its asphalt took as many draws. With the layer written on the corners (`roadLook`), it takes one.
//
// Each layer is drawn at the scale the single pictures were (roadKit.ts), its road down the middle and plain asphalt to both sides. There are 44 that look
// different in all of the city's data (roadstack.test.mjs counts them); a layer is painted when the first road that needs it is built.

import * as THREE from 'three';
import { C } from './roadGen.ts';

/** One dash cycle along the road: 10 ft of paint, 30 ft of gap (MUTCD), in metres. */
export const CYCLE_M = 12.192;
export const DASH_M = 3.048;
export const LINE_W = 0.125; // a 5 in line
export const PX_M = 20; // texture pixels per metre
export const CYCLE_PX = Math.round(CYCLE_M * PX_M);
/** Kinds of road it has room for: more than there are. */
export const MOST_LOOKS = 48;

/** Half the width the paint covers, metres: past it the road is plain asphalt. */
export const halfCover = (lanes: number): number => Math.max(5.5, (lanes * C.LANE_M) / 2 + 0.8);

/** The lanes a layer has rows for; the few wider roads are drawn a little smaller to fit. */
const FULL_LANES = 7;
export const LAYER_PX = Math.round(2 * halfCover(FULL_LANES) * PX_M);
/** Metres across one layer. */
export const LAYER_M = LAYER_PX / PX_M;

export interface Line {
  /** Centre of the line, metres from the way's centreline (left positive). */
  o: number;
  colour: string;
  dashed: boolean;
}

/** FNV-style hash of a seed and two integers to [0, 1): the asphalt grain. */
export function grain(seed: number, x: number, y: number): number {
  let h = (seed ^ Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** One road's picture into `out` (RGBA, CYCLE_PX wide and LAYER_PX high, row 0 at the right-hand edge of the road). */
export function paintLook(out: Uint8Array, seed: number, lanes: number, lines: readonly Line[]): void {
  const half = halfCover(lanes);
  const scale = Math.min(1, LAYER_M / (2 * half));
  const px = PX_M * scale;
  for (let y = 0; y < LAYER_PX; y++) {
    // asphalt: dark grey with a fine grain and a faint wheel-path polish in the lanes; stones, cracks, patches and oil are the shader's (groundDetail.ts)
    const at = (y + 0.5 - LAYER_PX / 2) / px;
    const o = Math.max(-half, Math.min(half, at));
    const lane = Math.abs((((o % C.LANE_M) + C.LANE_M) % C.LANE_M) - C.LANE_M / 2);
    const polish = lane < 0.9 ? 6 : 0;
    const plain = Math.abs(at) > half - 3 / px;
    for (let x = 0; x < CYCLE_PX; x++) {
      const v = 80 + polish + (plain ? 0 : grain(seed, x, y) - 0.5) * 10;
      const i = (y * CYCLE_PX + x) * 4;
      out[i] = v + 1;
      out[i + 1] = v - 1;
      out[i + 2] = v - 6; // (a clear sky lights it blue)
      out[i + 3] = 255;
    }
  }
  for (const l of lines) {
    const n = parseInt(l.colour.slice(1), 16);
    const y0 = Math.round((l.o - LINE_W / 2) * px + LAYER_PX / 2);
    const y1 = y0 + Math.max(1, Math.round(LINE_W * px));
    const long = l.dashed ? Math.round(DASH_M * PX_M) : CYCLE_PX;
    for (let y = Math.max(0, y0); y < Math.min(LAYER_PX, y1); y++) {
      for (let x = 0; x < long; x++) {
        const i = (y * CYCLE_PX + x) * 4;
        out[i] = n >> 16;
        out[i + 1] = (n >> 8) & 255;
        out[i + 2] = n & 255;
      }
    }
  }
}

const layers = new Map<string, number>();
let stack: THREE.DataArrayTexture | null = null;

/** The stacked texture. One for the whole game: every road tile draws with it, so no district may free it. */
export function roadStack(): THREE.DataArrayTexture {
  if (stack) return stack;
  stack = new THREE.DataArrayTexture(new Uint8Array(CYCLE_PX * LAYER_PX * 4 * MOST_LOOKS), CYCLE_PX, LAYER_PX, MOST_LOOKS);
  stack.name = 'road pictures';
  stack.colorSpace = THREE.SRGBColorSpace;
  stack.wrapS = THREE.RepeatWrapping;
  stack.wrapT = THREE.ClampToEdgeWrapping;
  stack.magFilter = THREE.LinearFilter;
  stack.minFilter = THREE.LinearMipmapLinearFilter;
  stack.generateMipmaps = true;
  stack.anisotropy = 8;
  return stack;
}

/** The layer with this many lanes and these lines, painted now if it is the first of its kind. */
export function layerFor(lanes: number, lines: readonly Line[]): number {
  const key = `${lanes}|${JSON.stringify(lines)}`;
  const hit = layers.get(key);
  if (hit !== undefined) return hit;
  if (layers.size >= MOST_LOOKS) {
    console.warn(`roadStack: no layer left for ${key}`); // (new map data with new kinds of road: raise MOST_LOOKS)
    return 0;
  }
  let seed = 2166136261;
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619) >>> 0;
  const layer = layers.size;
  const t = roadStack();
  const size = CYCLE_PX * LAYER_PX * 4;
  paintLook((t.image.data as Uint8Array).subarray(layer * size, (layer + 1) * size), seed, lanes, lines);
  t.addLayerUpdate(layer);
  t.needsUpdate = true;
  layers.set(key, layer);
  return layer;
}
