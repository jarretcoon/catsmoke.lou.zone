// Another cat's coat, painted over Lou's own fur picture: his stripes, ticking and pale belly stay where they are and take other colours. One table of 256
// brightnesses, so a coat costs a few milliseconds and no shader of its own.
import * as THREE from 'three';
import type { Coat } from './straysPlan.ts';

const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const mix = (a: readonly number[], b: readonly number[], t: number): [number, number, number] => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as [number, number, number];
const ease = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const WHITE = [240, 236, 226] as const;

/**
 * What each brightness of Lou's fur becomes: his stripes (about 55) the dark, his fur (about 120) the light, his belly and the rims of his eyes (about 175) a little
 * paler, and his bib and muzzle (over 215) white on those who have that. On a black cat paler means hardly at all: grey rings round the eyes look like a mask.
 */
export function coatTable(dark: string, light: string, white: boolean): Uint8Array {
  const d = rgb(dark), l = rgb(light), black = Math.max(...l) < 80, belly = mix(l, WHITE, black ? 0.03 : 0.22), bib = white ? mix(l, WHITE, 0.97) : belly, out = new Uint8Array(768);
  for (let v = 0; v < 256; v++) {
    const c = mix(mix(mix(d, l, ease(38, 138, v)), belly, ease(150, 195, v)), bib, ease(black ? 200 : 178, black ? 224 : 212, v)), grain = v < 38 ? 0.55 + (v / 38) * 0.45 : 1;
    for (let k = 0; k < 3; k++) out[v * 3 + k] = Math.max(0, Math.min(255, Math.round(c[k] * grain)));
  }
  return out;
}

/** Where the patches of a calico lie: a few round ones about the body, by place and not by picture, so they run on over the seams. */
export function patched(x: number, y: number, z: number): boolean {
  const s = Math.sin(x * 21 + z * 9 + 1.3) + Math.sin(z * 17 - y * 11 + 0.4) + Math.sin(y * 19 + x * 13 - z * 5 + 2.1);
  return s > 0.55;
}

export async function paintCoat(base: THREE.Texture, body: THREE.SkinnedMesh, coat: Coat, size: number, pause: () => Promise<void>): Promise<THREE.CanvasTexture> {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(base.image as CanvasImageSource, 0, 0, size, size);
  let spots: Uint8ClampedArray | null = null;
  if (coat.patch) {
    const mc = document.createElement('canvas'), geo = body.geometry, pos = geo.getAttribute('position'), uv = geo.getAttribute('uv'), idx = geo.getIndex()!;
    mc.width = mc.height = size / 2;
    const m = mc.getContext('2d', { willReadFrequently: true })!, k = size / 2;
    m.beginPath();
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
      if (!patched((pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3, (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3)) continue;
      m.moveTo(uv.getX(a) * k, uv.getY(a) * k);
      m.lineTo(uv.getX(b) * k, uv.getY(b) * k);
      m.lineTo(uv.getX(c) * k, uv.getY(c) * k);
      m.closePath();
    }
    m.fillStyle = m.strokeStyle = '#fff';
    m.lineWidth = 2;
    m.fill();
    m.stroke();
    await pause();
    // (a soft edge: fur of two colours grows into each other)
    const soft = document.createElement('canvas');
    soft.width = soft.height = size;
    const s = soft.getContext('2d', { willReadFrequently: true })!;
    s.filter = `blur(${size / 340}px)`;
    s.drawImage(mc, 0, 0, size, size);
    spots = s.getImageData(0, 0, size, size).data;
    await pause();
  }
  const plain = coatTable(coat.dark, coat.light, !!coat.white), other = coat.patch ? coatTable(coat.patch, coat.patch, false) : null, rows = size / 4;
  for (let part = 0; part < 4; part++) {
    const im = g.getImageData(0, part * rows, size, rows), px = im.data, off = part * rows * size * 4;
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i], gr = px[i + 1], v = (r * 77 + gr * 150 + px[i + 2] * 29) >> 8;
      if (r - gr > 26 && v > 110) continue; // the pink of the ears
      const t = v * 3;
      let a = plain[t], b = plain[t + 1], c = plain[t + 2];
      if (spots && other && spots[off + i + 3] && !(coat.white && v > 190)) {
        const w = spots[off + i + 3] / 255;
        a += (other[t] - a) * w;
        b += (other[t + 1] - b) * w;
        c += (other[t + 2] - c) * w;
      }
      px[i] = a;
      px[i + 1] = b;
      px[i + 2] = c;
    }
    g.putImageData(im, 0, part * rows);
    await pause();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.flipY = base.flipY;
  tex.colorSpace = base.colorSpace;
  tex.wrapS = base.wrapS;
  tex.wrapT = base.wrapT;
  tex.anisotropy = base.anisotropy;
  tex.channel = base.channel;
  return tex;
}
