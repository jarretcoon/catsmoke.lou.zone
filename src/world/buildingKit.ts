// The paint of the rebuild's buildings and ground: facade pictures and the three.js materials and meshes for the Parts that buildingGen.ts makes.
//
// The facade pictures are the same for every district (a window grid does not depend on where it is), so they are made once, on first use, and shared:
// five facades plus a boarded-up one, 512 x 256 colour and 256 x 128 night-light pictures, 3.6 MB of canvas resident for the life of the page (counted by
// hand: they are not in any district's canvas budget because no district owns them). Every picture is painted from a hash of its own pixels, never from
// Math.random, so it is the same picture on every machine. Pictures are in metres (FACADE_TILE): u along the wall, v up, so a window is the same size on a
// 6 m shed and a 60 m wall. A wall's colour is its vertex colour times the picture, which is why the stucco is painted near white and the glass dark.
import * as THREE from 'three';
import { driftWater, waterMaterial } from './poolWater.ts';
import { addGroundDetail } from './groundDetail.ts';
import { lampLit } from './groundGlow.ts';
import type { ResourceScope } from '../streaming/resources.ts';
import { gravelTexture } from './stripGround.ts';
import { FACADE_TILE, PARKING_TILE } from './buildingGen.ts';
import type { FacadeKind, Parts } from './buildingGen.ts';
import type { Sign } from './namedPlaces.ts';

export type PictureKind = FacadeKind | 'boarded';
export const PICTURE_TILE: Record<PictureKind, [number, number]> = { ...FACADE_TILE, boarded: FACADE_TILE.stucco };

const hashPx = (x: number, y: number, s: number): number => {
  let h = (Math.imul(x + 1, 0x9e3779b1) ^ Math.imul(y + 1, 0x85ebca6b) ^ Math.imul(s + 1, 0xc2b2ae35)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

type Ctx = CanvasRenderingContext2D;
interface Pen {
  /** a rectangle in metres, y up from the tile's bottom */
  rect(x: number, y: number, w: number, h: number, color: string): void;
}
function pen(g: Ctx, tile: [number, number], w: number, h: number): Pen {
  const sx = w / tile[0];
  const sy = h / tile[1];
  return {
    rect(x, y, rw, rh, color) {
      g.fillStyle = color;
      g.fillRect(Math.round(x * sx), Math.round((tile[1] - y - rh) * sy), Math.max(1, Math.round(rw * sx)), Math.max(1, Math.round(rh * sy)));
    },
  };
}

function grain(g: Ctx, w: number, h: number, base: [number, number, number], amp: number, seed: number): void {
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = (hashPx(x, y, seed) - 0.5) * amp;
      const i = (y * w + x) * 4;
      img.data[i] = base[0] + n;
      img.data[i + 1] = base[1] + n;
      img.data[i + 2] = base[2] + n;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}

const MAP_W = 512;
const MAP_H = 256;
const GLOW_W = 256;
const GLOW_H = 128;

/** Lit window colours: warm for rooms and shops, cooler for offices. */
const WARM = '#ffd9a0';
const COOL = '#dfeaff';

/**
 * The Town Square facade (S2): two floors of windows 4 m apart, each in a light surround with a sill and a shadow under it, a 2 x 2 mullion cross, a lighter pane at the top where the
 * sky shows, an arched head on every other upper window, and a string course between the floors. Near white like the stucco (the wall colour is the vertex colour), the surround
 * a hair lighter than the wall and the sill shadow darker, so the colour carries and the relief reads. Painted here, from nothing: no photograph.
 */
function paintMed(g: Ctx, m: Pen, l: Pen, tw: number, th: number, seed: number, lit: (i: number, density: number) => boolean): void {
  grain(g, MAP_W, MAP_H, [236, 232, 224], 16, seed);
  const sx = MAP_W / tw;
  const sy = MAP_H / th;
  const arch = (cx: number, y0: number, w: number, color: string): void => {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(cx * sx, (th - y0) * sy, (w / 2) * sx, (w / 2) * sy, 0, Math.PI, 0);
    g.fill();
  };
  for (let f = 0; f < 2; f++) {
    const y = f * 3.4;
    m.rect(0, y + 3.1, tw, 0.08, '#aaa293');
    m.rect(0, y + 3.18, tw, 0.22, '#fdfbf6');
    for (let i = 0; i < 3; i++) {
      const x = i * 4 + 1.2;
      const arched = f === 1 && i % 2 === 0;
      const gh = arched ? 1.15 : 1.7;
      m.rect(x - 0.2, y + 0.82, 2.1, gh + 0.38, '#ffffff');
      if (arched) arch(x + 0.85, y + 1.0 + gh, 2.1, '#ffffff');
      m.rect(x - 0.34, y + 0.86, 2.38, 0.14, '#ffffff');
      m.rect(x - 0.3, y + 0.62, 2.3, 0.24, '#a39b8c');
      m.rect(x, y + 1.0, 1.7, gh, '#36444f');
      if (arched) arch(x + 0.85, y + 1.0 + gh, 1.7, '#36444f');
      m.rect(x, y + 1.0 + gh * 0.55, 1.7, gh * 0.45, '#4c5f70');
      m.rect(x + 0.8, y + 1.0, 0.1, gh + (arched ? 0.85 : 0), '#e9e9e9');
      m.rect(x, y + 1.0 + gh * 0.5, 1.7, 0.07, '#e9e9e9');
      if (lit(i + f * 3, 0.3)) l.rect(x, y + 1.0, 1.7, gh, '#ffd9a0');
    }
  }
}

const mixHex = (a: string, b: string, f: number): string => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('')}`;
const GOODS = ['#a8452f', '#4d7f96', '#c08f3a', '#6b8a4a', '#8a5a86', '#c9b48a'];

/** What a window shows with the light on: brightest at the ceiling, darker to the floor, with shelves, a counter or somebody standing there. */
function litRoom(l: Pen, x: number, y: number, w: number, h: number, seed: number, look: 'shop' | 'office' | 'home'): void {
  const [top, foot] = look === 'office' ? ['#9fb0b8', '#39444c'] : look === 'home' ? ['#b98a4e', '#5e4021'] : ['#c39a5e', '#4f3a22'];
  for (let i = 0; i < 8; i++) l.rect(x, y + (h * i) / 8, w, h / 8 + 0.01, mixHex(foot, top, (i + 0.5) / 8));
  if (look === 'home') {
    // curtains to the sides, and a lamp
    for (const [u, v] of [[0, 0.24], [0.78, 0.22]]) l.rect(x + w * u, y, w * v, h, '#6b4a2a');
    if (hashPx(seed, 3, 11) < 0.6) l.rect(x + w * 0.4, y + h * 0.28, w * 0.16, h * 0.2, '#fff0c6');
    return;
  }
  l.rect(x, y + h * 0.95, w, h * 0.05, '#fff3d8');
  for (let i = 0; i < 3; i++) l.rect(x + w * (0.08 + i * 0.33), y + h * 0.88, w * 0.2, h * 0.035, '#fffbe8');
  if (look === 'office') {
    for (let i = 0; i < 3; i++) if (hashPx(seed, i, 5) < 0.7) l.rect(x + w * (0.08 + i * 0.32), y, w * 0.22, h * (0.3 + hashPx(seed, i, 6) * 0.15), '#2a3238');
    return;
  }
  // three shelves of goods against the back wall, a dark counter in front, sometimes a person behind it
  for (let row = 0; row < 3; row++) {
    const sy = y + h * (0.36 + row * 0.16);
    l.rect(x + w * 0.05, sy, w * 0.9, h * 0.02, '#3a2a19');
    for (let i = 0; i < 9; i++) if (hashPx(seed + i, row, 8) < 0.82) l.rect(x + w * (0.07 + i * 0.097), sy + h * 0.02, w * 0.07, h * (0.05 + hashPx(i, seed + row, 9) * 0.06), GOODS[Math.floor(hashPx(seed + i * 3, row, 10) * GOODS.length)]);
  }
  l.rect(x, y, w, h * 0.24, '#33251a');
  l.rect(x, y + h * 0.24, w, h * 0.025, '#8d6a42');
  if (hashPx(seed, 4, 12) < 0.55) {
    const px = x + w * (0.2 + hashPx(seed, 5, 13) * 0.5);
    l.rect(px, y + h * 0.1, w * 0.11, h * 0.42, '#1f1712');
    l.rect(px + w * 0.02, y + h * 0.53, w * 0.07, h * 0.1, '#1f1712');
  }
}

function paintFacade(kind: PictureKind): { map: HTMLCanvasElement; glow: HTMLCanvasElement } {
  const tile = PICTURE_TILE[kind];
  const map = document.createElement('canvas');
  map.width = MAP_W;
  map.height = MAP_H;
  const glow = document.createElement('canvas');
  glow.width = GLOW_W;
  glow.height = GLOW_H;
  const g = map.getContext('2d') as Ctx;
  const e = glow.getContext('2d') as Ctx;
  e.fillStyle = '#000';
  e.fillRect(0, 0, GLOW_W, GLOW_H);
  const m = pen(g, tile, MAP_W, MAP_H);
  const l = pen(e, tile, GLOW_W, GLOW_H);
  const seed = kind.length * 977 + kind.charCodeAt(0);
  const lit = (i: number, density: number): boolean => hashPx(i, 7, seed) < density;
  const [tw, th] = tile;
  if (kind === 'shop') {
    grain(g, MAP_W, MAP_H, [238, 236, 232], 14, seed);
    // storefront: dark glazing in 3.2 m bays between 0.8 m pilasters, a 0.35 m kick plate, a 1.4 m sign band, a cornice line
    for (let i = 0; i < 3; i++) {
      const x = i * 4 + 0.8;
      m.rect(x, 0.35, 3.2, 2.9, '#36434c');
      m.rect(x + 0.1, 0.45, 3.0, 2.7, '#44535d');
      m.rect(x + 1.55, 0.35, 0.1, 2.9, '#252c31');
      m.rect(x, 3.2, 3.2, 0.1, '#7e8184');
      m.rect(x - 0.1, 0.0, 3.4, 0.35, '#9a948a');
      // by day: the ceiling lights and the first shelves through the glass, and a poster
      m.rect(x + 0.1, 2.75, 3.0, 0.12, '#5f707b');
      for (let k = 0; k < 7; k++) m.rect(x + 0.2 + k * 0.42, 1.0, 0.3, 0.35 + hashPx(i, k, seed) * 0.4, mixHex(GOODS[(i * 3 + k) % GOODS.length], '#44535d', 0.62));
      m.rect(x + 0.1, 0.45, 3.0, 0.55, '#38454d');
      m.rect(x + 1.55, 0.35, 0.1, 2.9, '#252c31');
      if (hashPx(i, 3, seed) < 0.7) m.rect(x + 0.25, 1.7, 0.7, 0.95, ['#c8b89a', '#a84a3a', '#3f6d8a'][i]);
      if (lit(i, 0.8)) {
        litRoom(l, x + 0.1, 0.5, 3.0, 2.6, i + 3, 'shop');
        l.rect(x + 1.55, 0.35, 0.1, 2.9, '#000000');
      }
    }
    m.rect(0, 3.9, tw, 1.5, '#dcd8cf');
    m.rect(0, 3.9, tw, 0.08, '#8d8a83');
    m.rect(0, 5.4, tw, 0.08, '#8d8a83');
    m.rect(0, 5.6, tw, 0.18, '#cfcbc2');
  } else if (kind === 'glass') {
    grain(g, MAP_W, MAP_H, [232, 232, 230], 10, seed);
    for (let f = 0; f < 2; f++) {
      const y = f * 3.4;
      m.rect(0, y + 0.9, tw, 2.0, '#34444f');
      m.rect(0, y + 1.0, tw, 0.5, '#4d6270');
      m.rect(0, y + 0.85, tw, 0.08, '#7d8588');
      for (let i = 0; i < 4; i++) {
        m.rect(i * 3 - 0.05, y + 0.9, 0.12, 2.0, '#22292e');
        if (lit(i + f * 4, 0.45)) litRoom(l, i * 3 + 0.1, y + 1.0, 2.8, 1.8, i * 2 + f * 9 + 1, 'office');
      }
    }
  } else if (kind === 'stucco' || kind === 'boarded') {
    grain(g, MAP_W, MAP_H, [240, 238, 232], 16, seed);
    for (let f = 0; f < 2; f++) {
      const y = f * 3.4;
      for (let i = 0; i < 3; i++) {
        const x = i * 4 + 1.2;
        if (kind === 'boarded') {
          m.rect(x - 0.1, y + 0.9, 1.9, 1.9, '#f0f0f0');
          m.rect(x, y + 1.0, 1.7, 1.7, '#9c7d52');
          for (let p = 0; p < 4; p++) m.rect(x, y + 1.0 + p * 0.43, 1.7, 0.04, '#6e5636');
          m.rect(x + 0.8, y + 1.0, 0.04, 1.7, '#6e5636');
        } else {
          m.rect(x - 0.12, y + 0.88, 1.94, 1.94, '#f2f2f2');
          m.rect(x, y + 1.0, 1.7, 1.7, '#3b4650');
          m.rect(x, y + 1.0, 1.7, 0.18, '#27303a');
          m.rect(x + 0.82, y + 1.0, 0.06, 1.7, '#d9d9d9');
          if (lit(i + f * 3, 0.25)) {
            litRoom(l, x, y + 1.0, 1.7, 1.7, i + f * 3, 'home');
            l.rect(x + 0.82, y + 1.0, 0.06, 1.7, '#000000');
          }
        }
      }
      // the walkway edge and its rail between the floors (a motel's second storey is reached from outside)
      m.rect(0, 3.28, tw, 0.2, '#b9b3a8');
      m.rect(0, 3.48, tw, 0.04, '#5d5a55');
    }
  } else if (kind === 'med') {
    paintMed(g, m, l, tw, th, seed, lit);
  } else if (kind === 'board') {
    // vertical board and batten (the Little Church of the West): 30 cm boards, a narrow batten over every second joint, near white so the wall colour carries
    grain(g, MAP_W, MAP_H, [238, 232, 226], 14, seed);
    for (let x = 0; x < tw; x += 0.3) m.rect(x, 0, 0.012, th, '#8d8379');
    for (let x = 0; x < tw; x += 0.6) {
      m.rect(x - 0.035, 0, 0.07, th, '#f7f2ea');
      m.rect(x - 0.035, 0, 0.012, th, '#7c7268');
      m.rect(x + 0.023, 0, 0.012, th, '#9a9086');
    }
    m.rect(0, 0, tw, 0.3, '#d6cdc2');
  } else if (kind === 'panel') {
    grain(g, MAP_W, MAP_H, [236, 234, 228], 12, seed);
    for (let x = 0; x < tw; x += 6) m.rect(x, 0, 0.06, th, '#a9a69d');
    for (const y of [2.0, 4.2, 6.4]) m.rect(0, y, tw, 0.05, '#b4b1a7');
    m.rect(4.5, 0, 3.0, 3.6, '#7e8186'); // roll-up door
    for (let y = 0.3; y < 3.6; y += 0.3) m.rect(4.5, y, 3.0, 0.03, '#5f6166');
    m.rect(9.5, 0, 1.0, 2.1, '#5a4a3b'); // man door
    m.rect(0.8, 5.6, 2.4, 0.9, '#52606a'); // office clerestory strip
    m.rect(10.2, 3.7, 0.3, 0.2, '#e8e8e8'); // wall pack
    l.rect(10.2, 3.7, 0.3, 0.2, '#fff4d6');
    l.rect(5.7, 3.9, 0.3, 0.2, '#fff4d6');
  } else {
    grain(g, MAP_W, MAP_H, [214, 212, 205], 12, seed);
    for (let f = 0; f < 2; f++) {
      const y = f * 3.4;
      m.rect(0, y, tw, 1.1, '#c9c6bd');
      m.rect(0, y + 1.1, tw, 2.1, '#26262a');
      m.rect(0, y + 3.2, tw, 0.2, '#b4b1a7');
      for (let c = 0; c < 2; c++) m.rect(c * 6 - 0.3, y + 1.1, 0.6, 2.1, '#bcb8ae');
      for (let c = 0; c < 4; c++) if (lit(c + f * 4, 0.7)) l.rect(c * 3 + 0.2, y + 3.0, 2.6, 0.12, '#fff1cf');
    }
  }
  return { map, glow };
}

function paintAsphalt(): HTMLCanvasElement {
  const w = 128;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d') as Ctx;
  grain(g, w, h, [80, 77, 76], 18, 4242);
  const m = pen(g, PARKING_TILE, w, h);
  // two rows of 2.7 m stalls, 5.5 m deep, an aisle of 7 m between them: separators and the two row lines (a stall line is 4 inches wide)
  for (let i = 0; i < 2; i++) {
    m.rect(i * 2.7, 0, 0.1, 5.2, '#d8d6cf');
    m.rect(i * 2.7, 12.8, 0.1, 5.2, '#d8d6cf');
  }
  m.rect(0, 5.45, PARKING_TILE[0], 0.1, '#d8d6cf');
  m.rect(0, 12.45, PARKING_TILE[0], 0.1, '#d8d6cf');
  return c;
}

interface Shared {
  facade: Map<PictureKind, { map: THREE.CanvasTexture; glow: THREE.CanvasTexture }>;
  asphalt: THREE.CanvasTexture;
  /** A picture painted on first use (the Town Square `med` one): the Boulevard districts, which never ask for it, do not pay for it. */
  lazy(kind: PictureKind): { map: THREE.CanvasTexture; glow: THREE.CanvasTexture } | undefined;
}
let shared: Shared | null = null;

function sharedPictures(res: ResourceScope): Shared {
  if (shared) return shared;
  const tex = (c: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
    const t = res.shared(new THREE.CanvasTexture(c));
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  const facade = new Map<PictureKind, { map: THREE.CanvasTexture; glow: THREE.CanvasTexture }>();
  const add = (k: PictureKind): void => {
    const p = paintFacade(k);
    facade.set(k, { map: tex(p.map, true), glow: tex(p.glow, true) });
  };
  for (const k of ['shop', 'glass', 'stucco', 'panel', 'garage', 'board', 'boarded'] as PictureKind[]) add(k);
  const lazy = (k: PictureKind): { map: THREE.CanvasTexture; glow: THREE.CanvasTexture } | undefined => {
    if (k === 'med' && !facade.has(k)) add(k);
    return facade.get(k);
  };
  shared = { facade, asphalt: tex(paintAsphalt(), true), lazy };
  return shared;
}

export interface FrontageMaterials {
  /** Materials with a night-light picture: register them with `b.nightGlow(m, day, night)`. */
  glowing: THREE.MeshStandardMaterial[];
  /** The lots' asphalt, lit by lamps at night: register with `b.nightGlow(m, 0, GROUND_NIGHT)` (groundGlow.ts). */
  lamps: THREE.MeshStandardMaterial[];
  forKey(key: string): THREE.Material | null;
}

/** The materials of the part keys buildingGen makes. */
/** How the ceilings of the roofs on columns (drop-offs, `underside`) glow at night: the kit's only glowing material without a picture. Under one it fills the view, and at 1.5 the bloom whited out the doors. */
export const UNDERSIDE_GLOW = 0.5;

export function createFrontageMaterials(res: ResourceScope): FrontageMaterials {
  const pics = sharedPictures(res);
  const glowing: THREE.MeshStandardMaterial[] = [];
  const lamps: THREE.MeshStandardMaterial[] = [];
  const cache = new Map<string, THREE.Material>();
  const make = (key: string): THREE.Material | null => {
    if (key.startsWith('wall/')) {
      const kind = key.slice(5) as PictureKind;
      const p = pics.facade.get(kind) ?? pics.lazy(kind);
      if (!p) return null;
      const m = res.material(new THREE.MeshStandardMaterial({ map: p.map, emissiveMap: p.glow, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: 0.88, side: THREE.DoubleSide }));
      glowing.push(m);
      return m;
    }
    if (key === 'roof' || key === 'gear' || key === 'steel') return res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: key === 'steel' ? 0.5 : 0.92, metalness: key === 'steel' ? 0.4 : 0, side: THREE.DoubleSide }));
    if (key === 'paint') return res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
    if (key === 'underside') {
      const m = res.material(new THREE.MeshStandardMaterial({ color: 0x3a3a3a, emissive: 0xfff4dc, emissiveIntensity: 0, roughness: 0.6 }));
      glowing.push(m);
      return m;
    }
    // the stalls on the open deck of a car park (garageTops.ts)
    if (key === 'top/asphalt') {
      const m = res.material(new THREE.MeshStandardMaterial({ map: pics.asphalt, vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      lamps.push(lampLit(m));
      return m;
    }
    if (key.startsWith('ground/')) {
      const layer = Number(key.split('/')[1]);
      const pool = key.endsWith('/pool');
      if (pool || key.endsWith('/lake')) {
        const water = res.material(waterMaterial(res, pool, { vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
        if (pool) glowing.push(water);
        return water;
      }
      const asphalt = key.endsWith('/asphalt');
      const brick = key.endsWith('/brick');
      const stones = key.endsWith('/gravel');
      // Painter's order, not depth order: ground cover never writes depth, so polygons laid over one another (a bunker on a fairway on the rough) show
      // in the order they were emitted. Depth order only has to put the cover between the district's floor (y -0.04, pushed 3 units away: GROUND_FLOOR_OFFSET)
      // and the roads (y 0, no offset), so every layer is pushed one unit away.
      const m = res.material(
        new THREE.MeshStandardMaterial({ map: asphalt ? pics.asphalt : brick ? brickPicture(res) : stones ? gravelTexture(res) : null, vertexColors: true, roughness: layer === 3 ? 0.35 : 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
      );
      if (asphalt) lamps.push(lampLit(m));
      if (brick) lamps.push(lampLit(m, 0x7e4433));
      if (stones) return addGroundDetail(m, { kind: 'dirt' });
      return asphalt || brick ? addGroundDetail(m, { kind: asphalt ? 'asphalt' : 'paver', wear: asphalt ? 1 : 0.7 }) : m;
    }
    return null;
  };
  return {
    glowing,
    lamps,
    forKey(key) {
      if (!cache.has(key)) {
        const m = make(key);
        if (!m) return null;
        cache.set(key, m);
      }
      return cache.get(key) ?? null;
    },
  };
}

/** Meshes (one per material, in key order so draw order is stable) from the Parts. Ground meshes draw after the floor, in layer order. */
/** Bricks in herringbone, near white: the vertex colour makes them red. Its uv is metres; the picture is 1.6 m across. */
function brickPicture(res: ResourceScope): THREE.Texture {
  const N = 16; // half bricks along the picture, each 10 cm
  const px = 32;
  const c = document.createElement('canvas');
  c.width = c.height = N * px;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8f8781';
  g.fillRect(0, 0, c.width, c.height);
  let s = 77;
  const r = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
  const lay = (x: number, y: number, w: number, h: number): void => {
    const v = Math.floor(206 + r() * 49);
    g.fillStyle = `rgb(${v},${v - 5},${v - 9})`;
    for (const ox of [0, -N]) for (const oy of [0, -N]) g.fillRect((x + ox) * px + 2, (y + oy) * px + 2, w * px - 4, h * px - 4);
  };
  // each step of the stair lays one brick along and one across
  for (let y = 0; y < N; y++) for (let k = 0; k < N / 4; k++) {
    const x = (y + k * 4) % N;
    lay(x, y, 2, 1);
    lay((x + 3) % N, y, 1, 2);
  }
  const t = res.texture(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / (N * 0.1), 1 / (N * 0.1));
  t.anisotropy = 8;
  return t;
}

export function frontageMeshes(parts: Parts, mats: FrontageMaterials, res: ResourceScope): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  for (const key of [...parts.keys()].sort()) {
    const p = parts.get(key)!;
    const m = mats.forKey(key);
    if (!m || !p.idx.length) continue;
    const g = res.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.nrm), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.col), 3));
    g.setIndex(new THREE.BufferAttribute(p.pos.length / 3 > 65535 ? new Uint32Array(p.idx) : new Uint16Array(p.idx), 1));
    const mesh = new THREE.Mesh(g, m);
    mesh.name = key;
    if (key.startsWith('ground/')) mesh.renderOrder = 1 + Number(key.split('/')[1]);
    if (key.endsWith('/pool') || key.endsWith('/lake')) mesh.onBeforeRender = driftWater;
    out.push(mesh);
  }
  return out;
}

/** The district's floor is pushed this many depth units away so the ground cover (2 cm above it) wins at any distance. */
export const GROUND_FLOOR_OFFSET = 3;

/** A landmark's own sheet of paving, laid over the district's floor and under the map's lots, lawns and roads: by its height close to, and by its depth
 *  offset from afar. (Above road level it covered the Boulevard at the Fontainebleau.) */
export const SITE_PAVING_Y = -0.028;
export const SITE_PAVING = { polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 1.5 } as const;

// ---------------------------------------------------------------- signs of the named places (namedPlaces.ts)
//
// Painted per district through the district's own resource scope (a sign picture is not shared: only a district with a named place has any). Every picture is
// drawn from its `art` string alone, so the same sign is the same picture everywhere. Pictures are transparent where the sign has no board (letters, a
// diamond), so the material tests alpha instead of blending.

/** The pictures a sign can be: `text:<bg|none>:<fg>:<LINE/LINE>` for lettering, and the named ones below. */
export function paintSign(g: Ctx, art: string, w: number, h: number): void {
  g.clearRect(0, 0, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const fit = (text: string, font: (px: number) => string, maxW: number, maxH: number): number => {
    g.font = font(100);
    return Math.min(maxH, (100 * maxW) / (g.measureText(text).width || 1));
  };
  const line = (text: string, x: number, y: number, maxW: number, maxH: number, color: string, weight = 'bold', face = 'Arial, Helvetica, sans-serif', italic = false): void => {
    const font = (px: number) => `${italic ? 'italic ' : ''}${weight} ${px}px ${face}`;
    g.font = font(fit(text, font, maxW, maxH));
    g.fillStyle = color;
    g.fillText(text, x, y);
  };
  if (art.startsWith('text:')) {
    const [, bg, fg, ...rest] = art.split(':');
    const lines = rest.join(':').split('/');
    if (bg !== 'none') {
      g.fillStyle = `#${bg}`;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = `#${fg}`;
      g.lineWidth = Math.max(2, h * 0.04);
      g.strokeRect(g.lineWidth, g.lineWidth, w - 2 * g.lineWidth, h - 2 * g.lineWidth);
    }
    const lh = h / lines.length;
    lines.forEach((l, i) => line(l, w / 2, lh * (i + 0.5), w * 0.9, lh * 0.8, `#${fg}`));
    return;
  }
  if (art === 'diamond-pole') {
    // the Diamond Inn Motel's pole sign (look check 12-09): a blue-green cartouche with DIAMOND INN, a white panel with a red MOTEL under it
    g.fillStyle = '#1f7f86';
    g.beginPath();
    g.roundRect(w * 0.04, h * 0.03, w * 0.92, h * 0.46, w * 0.18);
    g.fill();
    g.strokeStyle = '#f1efe8';
    g.lineWidth = Math.max(2, w * 0.03);
    g.stroke();
    line('DIAMOND', w / 2, h * 0.19, w * 0.8, h * 0.12, '#f4f1e6');
    line('INN', w / 2, h * 0.36, w * 0.5, h * 0.1, '#f4f1e6');
    g.fillStyle = '#f4f1e6';
    g.fillRect(w * 0.1, h * 0.54, w * 0.8, h * 0.4);
    g.strokeStyle = '#8a8a86';
    g.lineWidth = Math.max(1, w * 0.012);
    g.strokeRect(w * 0.1, h * 0.54, w * 0.8, h * 0.4);
    line('MOTEL', w / 2, h * 0.74, w * 0.74, h * 0.2, '#c8202c');
    return;
  }
  if (art === 'diamond-board') {
    // the Diamond Inn's big roadside board (Review-Journal photo, 2023): a black frame, a dark MOTEL plate on the black top band, red ROOMS AVAILABLE on white
    g.fillStyle = '#141414';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a3c3f';
    g.fillRect(w * 0.3, h * 0.07, w * 0.4, h * 0.2);
    line('MOTEL', w / 2, h * 0.17, w * 0.36, h * 0.15, '#f2f2ee', '900');
    g.fillStyle = '#f3f1ea';
    g.fillRect(w * 0.025, h * 0.33, w * 0.95, h * 0.64);
    line('ROOMS', w / 2, h * 0.51, w * 0.84, h * 0.24, '#cf2630', '900');
    line('AVAILABLE', w / 2, h * 0.79, w * 0.9, h * 0.24, '#cf2630', '900');
    return;
  }
  if (art === 'pinball-wall') {
    // referencesS12pinball-hall-of-fame photo 02: heavy red letters nearly the slab's full height, squeezed to its width, the street number small at the top right
    const cap = h * 0.82;
    g.textBaseline = 'alphabetic';
    g.font = `900 ${cap / 0.716}px Arial, Helvetica, sans-serif`;
    const natural = g.measureText('PINBALL').width || 1;
    g.save();
    g.translate(w / 2, h * 0.93);
    g.scale((w * 0.97) / natural, 1);
    g.fillStyle = '#e8242d';
    g.fillText('PINBALL', 0, 0);
    g.restore();
    g.textBaseline = 'middle';
    line('4925', w * 0.9, h * 0.07, w * 0.11, h * 0.085, '#202020');
    return;
  }
  if (art === 'pinball-pole') {
    // references\S12\pinball-hall-of-fame photo 01: a red sign with a yellow chevron, HALL OF FAME in cream, a screen below, PINBALL down a navy column of coins
    g.fillStyle = '#a3112a';
    g.beginPath();
    g.roundRect(w * 0.02, h * 0.02, w * 0.96, h * 0.96, w * 0.1);
    g.fill();
    g.fillStyle = '#17274d';
    g.fillRect(w * 0.06, h * 0.06, w * 0.24, h * 0.88);
    const coin = h * 0.058; // seven coins down the column, the last one inside the board
    'PINBALL'.split('').forEach((c, i) => {
      const cy = h * 0.06 + coin * 0.92 + i * ((h * 0.88 - coin * 1.84) / 6);
      g.fillStyle = '#e8e2cf';
      g.beginPath();
      g.arc(w * 0.18, cy, coin * 0.92, 0, Math.PI * 2);
      g.fill();
      line(c, w * 0.18, cy + 2, coin * 1.4, coin * 1.3, '#17274d', '900');
    });
    line('HALL OF', w * 0.64, h * 0.12, w * 0.55, h * 0.09, '#f1e6c8');
    line('FAME', w * 0.64, h * 0.23, w * 0.55, h * 0.12, '#f1e6c8');
    g.fillStyle = '#f2c230';
    g.beginPath();
    g.moveTo(w * 0.34, h * 0.4);
    g.lineTo(w * 0.94, h * 0.32);
    g.lineTo(w * 0.94, h * 0.4);
    g.lineTo(w * 0.34, h * 0.48);
    g.closePath();
    g.fill();
    const grad = g.createLinearGradient(w * 0.34, h * 0.55, w * 0.94, h * 0.9);
    grad.addColorStop(0, '#4b1f6e');
    grad.addColorStop(0.6, '#d0572a');
    grad.addColorStop(1, '#f0b03c');
    g.fillStyle = grad;
    g.fillRect(w * 0.34, h * 0.55, w * 0.6, h * 0.36);
    line('PLAY!', w * 0.64, h * 0.62, w * 0.5, h * 0.07, '#ffe28a');
    return;
  }
  if (art === 'hd-welcome') {
    // references\S12\las-vegas-harley-davidson photo 02: the Welcome sign's shape with HARLEY-DAVIDSON under LAS VEGAS
    g.fillStyle = '#d6322e';
    g.fillRect(w * 0.46, 0, w * 0.08, h * 0.12);
    for (let i = 0; i < 7; i++) {
      const cx = w * (0.16 + i * 0.113);
      g.fillStyle = '#eceae4';
      g.beginPath();
      g.arc(cx, h * 0.2, w * 0.056, 0, Math.PI * 2);
      g.fill();
      line('WELCOME'[i], cx, h * 0.205, w * 0.07, w * 0.07, '#c2262a', '900');
    }
    g.beginPath();
    g.moveTo(w * 0.02, h * 0.56);
    g.lineTo(w * 0.17, h * 0.34);
    g.lineTo(w * 0.83, h * 0.34);
    g.lineTo(w * 0.98, h * 0.56);
    g.lineTo(w * 0.5, h * 0.97);
    g.closePath();
    g.fillStyle = '#f6f4ee';
    g.fill();
    g.lineWidth = w * 0.022;
    g.strokeStyle = '#f2c617';
    g.stroke();
    line('to Fabulous', w * 0.5, h * 0.44, w * 0.5, h * 0.09, '#2a4fa8', 'bold', 'Georgia, serif', true);
    line('LAS VEGAS', w * 0.5, h * 0.56, w * 0.62, h * 0.14, '#c2262a');
    line('HARLEY-DAVIDSON', w * 0.5, h * 0.7, w * 0.62, h * 0.09, '#1a1a1a');
    line('NEVADA', w * 0.5, h * 0.8, w * 0.3, h * 0.07, '#2a4fa8');
    return;
  }
  if (art === 'hd-shield') {
    g.fillStyle = '#e8561b';
    g.beginPath();
    g.moveTo(w * 0.04, h * 0.1);
    g.lineTo(w * 0.96, h * 0.1);
    g.lineTo(w * 0.92, h * 0.56);
    g.lineTo(w * 0.5, h * 0.98);
    g.lineTo(w * 0.08, h * 0.56);
    g.closePath();
    g.fill();
    g.fillStyle = '#121212';
    g.beginPath();
    g.moveTo(w * 0.1, h * 0.17);
    g.lineTo(w * 0.9, h * 0.17);
    g.lineTo(w * 0.86, h * 0.54);
    g.lineTo(w * 0.5, h * 0.9);
    g.lineTo(w * 0.14, h * 0.54);
    g.closePath();
    g.fill();
    g.fillStyle = '#e8561b';
    g.fillRect(w * 0.02, h * 0.38, w * 0.96, h * 0.24);
    g.fillStyle = '#121212';
    g.fillRect(w * 0.05, h * 0.42, w * 0.9, h * 0.16);
    line('HARLEY-DAVIDSON', w * 0.5, h * 0.5, w * 0.78, h * 0.1, '#f4efe2');
    line('MOTOR', w * 0.5, h * 0.27, w * 0.4, h * 0.1, '#e8561b');
    line('CYCLES', w * 0.5, h * 0.74, w * 0.4, h * 0.1, '#e8561b');
    return;
  }
  if (art === 'hd-letters') {
    // references\S12\las-vegas-harley-davidson photo 08: gold block letters in the yard, lit from below at night
    const font = (px: number) => `900 ${px}px Arial, Helvetica, sans-serif`;
    const px = fit('LAS VEGAS HARLEY-DAVIDSON', font, w * 0.98, h * 0.95);
    g.font = font(px);
    g.fillStyle = '#6e5420';
    g.fillText('LAS VEGAS HARLEY-DAVIDSON', w / 2 + px * 0.03, h / 2 + px * 0.04);
    g.fillStyle = '#d2ae52';
    g.fillText('LAS VEGAS HARLEY-DAVIDSON', w / 2, h / 2);
    return;
  }
  if (art === 'church-sign') {
    // references\S12\little-church-of-the-west-wedding-chapel photo 08: a cream board on a dark log post, brown lettering
    g.fillStyle = '#f1e8d2';
    g.beginPath();
    g.roundRect(w * 0.03, h * 0.03, w * 0.94, h * 0.94, w * 0.12);
    g.fill();
    g.lineWidth = w * 0.035;
    g.strokeStyle = '#6a4630';
    g.stroke();
    const face = 'Georgia, serif';
    line('LITTLE', w * 0.5, h * 0.17, w * 0.62, h * 0.1, '#4a2f1f', 'bold', face);
    line('CHURCH', w * 0.5, h * 0.29, w * 0.7, h * 0.11, '#4a2f1f', 'bold', face);
    line('OF THE', w * 0.5, h * 0.4, w * 0.4, h * 0.07, '#4a2f1f', 'bold', face);
    line('WEST', w * 0.5, h * 0.5, w * 0.5, h * 0.1, '#4a2f1f', 'bold', face);
    line('WEDDING', w * 0.5, h * 0.67, w * 0.78, h * 0.13, '#4a2f1f', 'bold', face);
    line('CHAPEL', w * 0.5, h * 0.82, w * 0.7, h * 0.12, '#4a2f1f', 'bold', face);
    return;
  }
  // an unknown picture is a visible magenta board, never a silent blank
  g.fillStyle = '#ff00ff';
  g.fillRect(0, 0, w, h);
}

export interface SignMeshes {
  meshes: THREE.Mesh[];
  /** Register each with `b.nightGlow(material, 0, glow)`. */
  glowing: { material: THREE.MeshStandardMaterial; glow: number }[];
}

/** One mesh per picture: the quads of every sign that shares the picture, front faces and (for a pole sign) mirrored backs. */
export function signMeshes(signs: readonly Sign[], res: ResourceScope): SignMeshes {
  const groups = new Map<string, Sign[]>();
  for (const s of signs) {
    const key = `${s.art}|${Math.round((s.w / s.h) * 20)}|${s.glow}`;
    const list = groups.get(key);
    if (list) list.push(s);
    else groups.set(key, [s]);
  }
  const out: SignMeshes = { meshes: [], glowing: [] };
  for (const key of [...groups.keys()].sort()) {
    const list = groups.get(key)!;
    const first = list[0];
    const aspect = first.w / first.h;
    const W = aspect > 6 ? 1024 : 512;
    const H = Math.min(1024, Math.max(64, Math.round(W / aspect)));
    const canvas = res.canvas(W, H);
    paintSign(canvas.getContext('2d') as Ctx, first.art, W, H);
    const map = res.texture(new THREE.CanvasTexture(canvas));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const material = res.material(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0, alphaTest: 0.5, roughness: 0.6 }));
    const pos: number[] = [];
    const nrm: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const quad = (s: Sign, sign: 1 | -1, off: number): void => {
      // right = (nz, 0, -nx) as the viewer sees the face from outside; the back face is the mirror image
      const rx = s.nz * sign;
      const rz = -s.nx * sign;
      const cx = s.x - s.nx * off * (sign === 1 ? 0 : 1);
      const cz = s.z - s.nz * off * (sign === 1 ? 0 : 1);
      const base = pos.length / 3;
      for (const [u, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]] as const) {
        pos.push(cx + rx * u * s.w, s.y + v * s.h, cz + rz * u * s.w);
        nrm.push(s.nx * sign, 0, s.nz * sign);
        uv.push(u + 0.5, v);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    for (const s of list) {
      quad(s, 1, 0);
      if (s.sides === 2) quad(s, -1, 0.04);
    }
    const g = res.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nrm), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    const mesh = new THREE.Mesh(g, material);
    mesh.name = `sign/${first.art}`;
    out.meshes.push(mesh);
    if (first.glow > 0) out.glowing.push({ material, glow: first.glow });
  }
  return out;
}
