// Solid letters for the big signs: the words are drawn once in the wanted type, traced (glyphTrace.ts) and given depth, so they read from the side
// and throw a shadow on what is behind them. The faces glow evenly or with rows of bulbs, never past what the bloom picks up: a name stays a name at night.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { trace } from './glyphTrace.ts';
import type { Outline } from './glyphTrace.ts';
import type { Ctx } from './ledBoards.ts';

export interface Letters {
  /** The front, uv in metres from the middle (for bulbs). */
  face: THREE.BufferGeometry;
  /** The edges, front to back. */
  side: THREE.BufferGeometry;
  /** As drawn, metres. */
  w: number;
  h: number;
}

const kept = new Map<string, Outline[]>();

/** Traces what `paint` draws (in any opaque colour) on a canvas of cw by ch. `key`: the same drawing is traced once. */
function outlines(key: string, cw: number, ch: number, paint: (g: Ctx) => void): Outline[] {
  const id = `${key}|${cw}x${ch}`;
  let o = kept.get(id);
  if (!o) {
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d', { willReadFrequently: true }) as Ctx;
    g.fillStyle = g.strokeStyle = '#000';
    paint(g);
    const px = g.getImageData(0, 0, cw, ch).data;
    const alpha = new Uint8Array(cw * ch);
    for (let i = 0; i < alpha.length; i++) alpha[i] = px[i * 4 + 3];
    kept.set(id, (o = trace(alpha, cw, ch)));
    c.width = c.height = 0;
  }
  return o;
}

/** A drawing made solid: `w` by `h` metres round the middle, its back at z = 0 and its face at z = `depth`, looking along +z. */
export function solidShape(key: string, w: number, h: number, depth: number, paint: (g: Ctx, cw: number, ch: number) => void, texels = 420): Letters {
  const k = texels / Math.max(w, h);
  const cw = Math.round(w * k);
  const ch = Math.round(h * k);
  const m = (p: readonly [number, number]): THREE.Vector2 => new THREE.Vector2(((p[0] + 0.5) / cw - 0.5) * w, (0.5 - (p[1] + 0.5) / ch) * h);
  const pos: number[] = [];
  const uv: number[] = [];
  const spos: number[] = [];
  for (const o of outlines(key, cw, ch, (g) => paint(g, cw, ch))) {
    let outer = o.outer.map(m);
    let holes = o.holes.map((l) => l.map(m));
    if (THREE.ShapeUtils.isClockWise(outer)) outer = outer.reverse();
    holes = holes.map((l) => (THREE.ShapeUtils.isClockWise(l) ? l : l.reverse()));
    const all = [outer, ...holes].flat();
    for (const t of THREE.ShapeUtils.triangulateShape(outer, holes)) {
      const [a, c, d] = t.map((i) => all[i]);
      const turn = (c.x - a.x) * (d.y - a.y) - (c.y - a.y) * (d.x - a.x) > 0 ? [a, c, d] : [a, d, c];
      for (const p of turn) {
        pos.push(p.x, p.y, depth);
        uv.push(p.x, p.y);
      }
    }
    for (const ring of [outer, ...holes])
      ring.forEach((a, i) => {
        const c = ring[(i + 1) % ring.length];
        spos.push(a.x, a.y, 0, c.x, c.y, 0, c.x, c.y, depth, a.x, a.y, 0, c.x, c.y, depth, a.x, a.y, depth);
      });
  }
  const make = (p: number[], u: number[] | null): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u ?? new Array<number>((p.length / 3) * 2).fill(0), 2));
    g.computeVertexNormals();
    return g;
  };
  return { face: make(pos, uv), side: make(spos, null), w, h };
}

/** Draws words in a CSS font (`#px` stands for the size; a size already written there gives way too), as large as the canvas allows. `spread`: extra room between letters, in ems. */
export const wordsPen = (text: string, font: string, spread = 0) => (g: Ctx, cw: number, ch: number): void => {
  const lines = text.split('\n');
  const wide = g as Ctx & { letterSpacing?: string };
  const set = (px: number): void => {
    g.font = font.replace(/(#|[\d.]+)(?=px)/, String(px)); // (a size left in it was never changed: a word far too large, cut off all round)
    if (spread) wide.letterSpacing = `${(px * spread).toFixed(1)}px`;
  };
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  // what the letters really cover, not the type's line height, is fitted to the box
  set(200);
  const box = lines.map((t) => g.measureText(t));
  const tall = Math.max(...box.map((b) => b.actualBoundingBoxAscent + b.actualBoundingBoxDescent));
  // (these two have no italic of their own: the browser slants them, and its measure leaves the slant out)
  const slant = /italic[^'"]*['"]Segoe (Script|Print)/.test(font) ? 0.22 : 0;
  const across = Math.max(...box.map((b) => b.actualBoundingBoxLeft + b.actualBoundingBoxRight + slant * b.actualBoundingBoxAscent));
  const step = ch / lines.length;
  const px = Math.floor(200 * Math.min((cw - 4) / across, (step * (lines.length > 1 ? 0.86 : 1) - 4) / tall));
  set(px);
  lines.forEach((t, i) => {
    const b = g.measureText(t);
    const x = cw / 2 + (b.actualBoundingBoxLeft - b.actualBoundingBoxRight - slant * b.actualBoundingBoxAscent) / 2;
    const y = step * (i + 0.5) + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2;
    g.fillText(t, x, y);
  });
};

/** Words in a CSS font, solid, as large as `w` by `h` allows (wordsPen). */
export const solidWords = (text: string, font: string, w: number, h: number, depth: number, spread = 0): Letters => solidShape(`${text}|${font}|${spread}`, w, h, depth, wordsPen(text, font, spread));

/** The Flamingo's hand. */
export const FLAMINGO_HAND = 'italic bold #px "Brush Script MT", "Segoe Script", cursive';
/** Its name, solid, drawn heavy: on the plumes, over its doors. */
export const flamingoName = (w: number, h: number, depth: number, heavy: number): Letters =>
  solidShape(`flamingo-name|${heavy}`, w, h, depth, (g, cw, ch) => {
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.lineJoin = g.lineCap = 'round';
    g.font = FLAMINGO_HAND.replace('#', '200');
    const m = g.measureText('Flamingo');
    const wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const k = Math.min((cw - 6) / (wide + 200 * heavy), (ch - 6) / (tall + 200 * heavy));
    g.setTransform(k, 0, 0, k, cw / 2 + ((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2) * k, ch / 2 + ((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) * k);
    g.lineWidth = 200 * heavy;
    g.strokeText('Flamingo', 0, 0);
    g.fillText('Flamingo', 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
  });

/** Bends solid letters round an upright post `r` metres behind their backs, climbing `rise` metres to each metre along. The post ends up at the origin. */
export function bent(l: Letters, r: number, rise = 0): Letters {
  for (const g of [l.face, l.side]) {
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i) / r;
      const out = r + p.getZ(i);
      p.setXYZ(i, Math.sin(a) * out, p.getY(i) + p.getX(i) * rise, Math.cos(a) * out);
    }
    g.computeVertexNormals();
  }
  return l;
}

/** Turns and places solid letters: their back at (x, y, z), looking `turn` about the upright. */
export function placed(l: Letters, x: number, y: number, z: number, turn: number): Letters {
  for (const g of [l.face, l.side]) {
    g.rotateY(turn);
    g.translate(x, y, z);
  }
  return l;
}

const tiles = new WeakMap<DistrictBuilder, THREE.CanvasTexture>();

/** A repeating bulb, `BULB_M` metres to a tile. Small on screen it is an even glow. */
function bulbTile(b: DistrictBuilder): THREE.CanvasTexture {
  let t = tiles.get(b);
  if (t) return t;
  const c = b.res.canvas(32, 32);
  const g = c.getContext('2d') as Ctx;
  g.fillStyle = '#8c8c8c';
  g.fillRect(0, 0, 32, 32);
  const r = g.createRadialGradient(16, 16, 2, 16, 16, 12);
  r.addColorStop(0, '#ffffff');
  r.addColorStop(0.55, '#f2f2f2');
  r.addColorStop(1, '#8c8c8c');
  g.fillStyle = r;
  g.fillRect(0, 0, 32, 32);
  t = b.res.texture(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  tiles.set(b, t);
  return t;
}

export interface Glowing {
  /** By day. */
  color: number;
  /** After dark. */
  glow: number;
  /** How strongly it glows then; keep the brightest channel of glow x night under 0.95, or the bloom eats the letters. */
  night?: number;
  day?: number;
  /** Metres between bulbs; none: an even face. */
  bulbs?: number;
}

/** The lit front of solid letters. Gives back part of what haze takes, so a name is still there from a mile off. */
export function letterFace(b: DistrictBuilder, s: Glowing): THREE.MeshStandardMaterial {
  const m = b.res.material(new THREE.MeshStandardMaterial({ color: s.color, emissive: s.glow, roughness: 0.5, emissiveIntensity: s.day ?? 0.12 }));
  if (s.bulbs) {
    const t = b.res.texture(bulbTile(b).clone());
    t.repeat.set(1 / s.bulbs, 1 / s.bulbs);
    m.map = m.emissiveMap = t;
  }
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\n#ifdef USE_FOG\ngl_FragColor.rgb += totalEmissiveRadiance * fogFactor * 0.7;\n#endif');
  };
  m.customProgramCacheKey = () => 'nyny-haze';
  b.nightGlow(m, s.day ?? 0.12, s.night ?? 0.85);
  return m;
}

/** Hangs solid letters: the face in `front`, the edges in `edge`. */
export function hang(b: DistrictBuilder, l: Letters, front: THREE.Material, edge: THREE.Material): void {
  let list = hung.get(b);
  if (!list) hung.set(b, (list = []));
  list.push([l.face, front, false], [l.side, edge, true]);
}

const hung = new WeakMap<DistrictBuilder, [THREE.BufferGeometry, THREE.Material, boolean][]>();

/** Puts the hung words up, one mesh to a paint however many words there are (finishLeds calls it, the last step of a build). */
export function putUp(b: DistrictBuilder): void {
  const list = hung.get(b) ?? [];
  hung.delete(b);
  const lots = new Map<string, { m: THREE.Material; cast: boolean; geos: THREE.BufferGeometry[] }>();
  for (const [g, m, cast] of list) {
    const key = `${m.uuid}|${cast}`;
    let lot = lots.get(key);
    if (!lot) lots.set(key, (lot = { m, cast, geos: [] }));
    lot.geos.push(g);
  }
  for (const { m, cast, geos } of lots.values()) {
    const all = mergeGeometries(geos, false);
    if (!all) throw new Error('letters: words of one paint would not merge');
    for (const g of geos) g.dispose();
    const o = new THREE.Mesh(b.res.geometry(all), m);
    o.castShadow = cast;
    o.receiveShadow = true;
    b.root.add(o);
  }
}
