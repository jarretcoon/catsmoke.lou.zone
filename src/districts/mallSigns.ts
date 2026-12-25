// The names over a mall's shops, all on one sheet: each in the letters and colours of its own house.
import * as THREE from 'three';
import { paintNow } from '../streaming/plainCanvas.ts';

export interface Plate {
  text: string;
  bg: string;
  fg: string;
  face?: 'serif' | 'sans' | 'script' | 'heavy';
  /** Extra room between the letters, a share of their height. */
  spaced?: number;
  sub?: string;
}

const FACES = {
  serif: '600 {h}px Georgia, "Times New Roman", serif',
  sans: '600 {h}px "Segoe UI", "Helvetica Neue", Arial, sans-serif',
  script: 'italic 700 {h}px "Segoe Script", "Brush Script MT", Georgia, cursive',
  heavy: '900 {h}px "Arial Black", Impact, "Segoe UI", sans-serif',
} as const;

const [W, H] = [512, 96];

export interface PlateSheet {
  map: THREE.CanvasTexture;
  /** A plane w by h with plate `i` on it. */
  face(i: number, w: number, h: number, seg?: number): THREE.PlaneGeometry;
}

/** Paints the plates two abreast. */
export function plateSheet(plates: readonly Plate[]): PlateSheet {
  const rows = Math.ceil(plates.length / 2);
  const c = document.createElement('canvas');
  c.width = W * 2;
  c.height = H * rows;
  const g = c.getContext('2d')!;
  plates.forEach((p, i) => {
    const [x, y] = [(i % 2) * W, Math.floor(i / 2) * H];
    g.save();
    g.beginPath();
    g.rect(x, y, W, H);
    g.clip();
    g.fillStyle = p.bg;
    g.fillRect(x, y, W, H);
    g.fillStyle = p.fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const at = p.sub ? 0.4 : 0.53;
    // as big as it fits: tall letters for a short name, small ones for a long
    let h = p.sub ? 48 : 58;
    const set = () => {
      g.font = FACES[p.face ?? 'serif'].replace('{h}', String(h));
      (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${Math.round((p.spaced ?? 0) * h)}px`;
    };
    set();
    const wide = g.measureText(p.text).width;
    if (wide > W - 44) {
      h = Math.max(22, Math.floor((h * (W - 44)) / wide));
      set();
    }
    g.fillText(p.text, x + W / 2 + ((p.spaced ?? 0) * h) / 2, y + H * at);
    if (p.sub) {
      g.font = FACES.sans.replace('{h}', '19');
      (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '3px';
      g.fillText(p.sub, x + W / 2, y + H * 0.8, W - 40);
    }
    g.restore();
  });
  paintNow(g);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return {
    map,
    face(i, w, h, seg = 1) {
      const q = new THREE.PlaneGeometry(w, h, seg, 1);
      const [u0, v1] = [(i % 2) / 2, 1 - Math.floor(i / 2) / rows];
      const uv = q.getAttribute('uv');
      // (half a pixel in from the edge, so that no neighbour shows)
      for (let n = 0; n < uv.count; n++) uv.setXY(n, u0 + 0.001 + uv.getX(n) * 0.498, v1 - (0.995 - uv.getY(n) * 0.99) / rows);
      return q;
    },
  };
}

/** How bright the names are lit, and a plate's own ground at that light: for the board it stands on. */
export const SIGN_LIGHT = 0xdadada;
export const boardColor = (p: Plate): number => new THREE.Color(p.bg).multiply(new THREE.Color(SIGN_LIGHT)).getHex();

/** A picture painted once and kept: `per` metres of it to a repeat are the caller's business. */
export function tiled(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, repeat = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  paint(g);
  paintNow(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** The same numbers every time for the same seed. */
export function dice(seed: number): () => number {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export const once = <T>(make: () => T): (() => T) => {
  let kept: T | undefined;
  return () => (kept ??= make());
};
