// The paints of ARIA's base, spa, convention center and garden, and the ribbed glass canopy over its drives (heroAriaBase.district.ts puts them up).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { lit, picture } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { fill } from './placeKit.ts';
import { curtain } from './towerGlass.ts';

/** Metres one picture covers, across and up. */
export const STONE_M = 6;
export const STONE_H = 3;
export const STRIPE_M = 12;
export const STRIPE_H = 5.5;
export const SEAM_M = 3;
export const ROOF_M = 110;

/** Long thin blocks of red sandstone, no two rows alike, a few of them pale or nearly purple. */
function ashlar(b: DistrictBuilder): (g: Ctx) => void {
  return (g) => {
    fill(g, '#7d5a4c', 0, 0, 512, 256);
    let y = 0;
    while (y < 256) {
      const h = Math.min(256 - y, [11, 17, 24][Math.floor(b.rand() * 3)]);
      const from = b.rand() * 120;
      for (let x = from; x < 512 + from;) {
        const w = 46 + b.rand() * 110;
        const [t, v] = [b.rand(), Math.floor(b.rand() * 22)];
        const c = t < 0.15 ? [212 + v, 184 + v, 156 + v] : t < 0.27 ? [146 + v, 98 + v, 88 + v] : t < 0.6 ? [194 + v, 136 + v, 112 + v] : [180 + v, 120 + v, 98 + v];
        for (const dx of [0, -512]) {
          fill(g, `rgb(${c.join()})`, x + dx + 1, y + 1, Math.min(w, 512 + from - x) - 2, h - 2);
          fill(g, 'rgba(255,226,196,0.16)', x + dx + 1, y + 1, Math.min(w, 512 + from - x) - 2, 1.5);
        }
        x += w;
      }
      y += h;
    }
  };
}

/** The west end's boards: every orange from marigold to rust, in lengths that never line up. */
function boards(b: DistrictBuilder): (g: Ctx) => void {
  return (g) => {
    const hues = ['#ee7a1c', '#f08a26', '#e4661a', '#f29a3c', '#d9551a', '#ec7420', '#f4a448'];
    for (let y = 0; y < 256; y += 8) {
      const from = b.rand() * 200;
      for (let x = from; x < 512 + from;) {
        const w = 60 + b.rand() * 190;
        const c = hues[Math.floor(b.rand() * hues.length)];
        for (const dx of [0, -512]) fill(g, c, x + dx, y, Math.min(w, 512 + from - x), 8);
        x += w;
      }
      fill(g, 'rgba(96,32,8,0.35)', 0, y + 7, 512, 1);
    }
  };
}

/** Grey standing seams, each sheet its own shade. */
function seams(b: DistrictBuilder): (g: Ctx) => void {
  return (g) => {
    for (let i = 0; i < 8; i++) {
      const v = 214 + Math.floor(b.rand() * 26);
      fill(g, `rgb(${v},${v},${v})`, i * 16, 0, 16, 128);
      fill(g, 'rgba(60,64,68,0.55)', i * 16, 0, 1.5, 128);
      fill(g, 'rgba(255,255,255,0.5)', i * 16 + 1.5, 0, 1.5, 128);
    }
    for (let i = 0; i < 5; i++) fill(g, 'rgba(90,94,98,0.22)', 0, i * 26, 128, 1);
  };
}

/** Tan gravel with the grey-blue rivers that run across every roof here: they are there for the rooms above. */
function rivers(b: DistrictBuilder): (g: Ctx) => void {
  return (g) => {
    fill(g, '#c9bba2', 0, 0, 1024, 1024);
    for (let i = 0; i < 2600; i++) fill(g, b.rand() < 0.5 ? 'rgba(255,250,236,0.12)' : 'rgba(96,84,64,0.1)', b.rand() * 1024, b.rand() * 1024, 3 + b.rand() * 9, 3 + b.rand() * 9);
    const wave = (x0: number, amp: number, turn: number, wide: number): void => {
      const at = (y: number): number => x0 + Math.sin((y / 1024) * Math.PI * 2 + turn) * amp + Math.sin((y / 1024) * Math.PI * 4 + turn * 2) * amp * 0.35;
      const half = (y: number): number => wide * (0.55 + 0.45 * Math.sin((y / 1024) * Math.PI * 2 + turn * 1.7));
      for (const dx of [-1024, 0, 1024]) {
        g.fillStyle = '#93a9b5';
        g.beginPath();
        for (let y = 0; y <= 1024; y += 16) g.lineTo(at(y) - half(y) + dx, y);
        for (let y = 1024; y >= 0; y -= 16) g.lineTo(at(y) + half(y) + dx, y);
        g.fill();
      }
    };
    wave(210, 90, 0.4, 44);
    wave(620, 130, 2.6, 58);
    wave(880, 60, 4.4, 24);
  };
}

/** Granite pavers a foot and a half long, laid in half bond, warm greys and a few rusty ones. */
export function pavers(b: DistrictBuilder): { walk: THREE.Material; drive: THREE.Material } {
  const map = picture(b, 256, 256, (g) => {
    fill(g, '#8d857a', 0, 0, 256, 256);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
      const [v, warm] = [Math.floor(b.rand() * 24), b.rand() < 0.16];
      const x = i * 64 + (j % 2) * 32;
      if (i < 0 && !(j % 2)) continue;
      const seed = warm ? [196 + v, 170 + v, 146 + v] : [186 + v, 178 + v, 166 + v];
      for (const dx of i < 0 ? [0, 256] : [0]) fill(g, `rgb(${seed.join()})`, x + dx + 1, j * 32 + 1, 62, 30);
    }
    for (let i = 0; i < 900; i++) fill(g, b.rand() < 0.5 ? 'rgba(255,250,240,0.16)' : 'rgba(70,60,50,0.13)', b.rand() * 256, b.rand() * 256, 1.6, 1.6);
  }, true);
  const laid = (over: THREE.MeshStandardMaterialParameters): THREE.Material => Object.assign(washed(b, { map, roughness: 0.9 }, 0.32), { polygonOffset: true, ...over });
  // under a road: laid as the map's own ground is (stripGround.ts), which writes no depth and goes by the order it is drawn in
  return { walk: laid({ polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), drive: laid({ polygonOffsetFactor: 1, polygonOffsetUnits: 1, depthWrite: false }) };
}
/** Metres one picture of them covers. */
export const PAVER_M = 2;

/** Low green cover, dark earth showing through it. */
function cover(b: DistrictBuilder): (g: Ctx) => void {
  return (g) => {
    fill(g, '#3c4a28', 0, 0, 256, 256);
    for (let i = 0; i < 3200; i++) {
      const [x, y, r] = [b.rand() * 256, b.rand() * 256, 1.6 + b.rand() * 2.8];
      g.fillStyle = ['#48642f', '#50703a', '#425c2c', '#587a3e', '#4c6a34', '#5e6a3c'][Math.floor(b.rand() * 6)];
      for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) if (x + dx > -10 && x + dx < 266 && y + dy > -10 && y + dy < 266) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 0.6, i, 0, Math.PI * 2); g.fill(); }
    }
  };
}

const tiled = (b: DistrictBuilder, w: number, h: number, paint: (g: Ctx) => void): THREE.CanvasTexture => picture(b, w, h, paint, true);

export interface AriaPaints { stone: THREE.Material; stripes: THREE.Material; metal: THREE.Material; plain: THREE.Material; roofs: THREE.Material; green: THREE.Material; lobby: THREE.Material; teal: THREE.Material; canopy: THREE.Material; falls: THREE.Material; pool: THREE.Material }

export function* ariaPaints(b: DistrictBuilder): Generator<string, AriaPaints> {
  const stone = washed(b, { map: tiled(b, 512, 256, ashlar(b)), roughness: 0.9 }, 0.3);
  const stripes = washed(b, { map: tiled(b, 512, 256, boards(b)), roughness: 0.62 }, 0.2);
  yield 'aria stone';
  const metal = washed(b, { map: tiled(b, 128, 128, seams(b)), roughness: 0.5, metalness: 0.35 }, 0.16);
  const plain = washed(b, { roughness: 0.62 }, 0.24);
  const roofs = washed(b, { map: tiled(b, 1024, 1024, rivers(b)), roughness: 0.95 }, 0.05);
  yield 'aria roofs';
  const green = washed(b, { map: tiled(b, 256, 256, cover(b)), roughness: 1 }, 0.42);
  // the lobby's glass: bronze posts, by day the drive in it, after dark the hall behind
  const lobby = curtain(b, {
    day: { cols: 8, rows: 3, w: 512, h: 384, paint(g, pw, ph) {
      for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) {
        const v = Math.floor(b.rand() * 12);
        fill(g, `rgb(${62 + v},${74 + v},${74 + v})`, i * pw, j * ph, pw, ph);
        fill(g, 'rgba(180,200,200,0.13)', i * pw + pw * 0.2 * b.rand(), j * ph, pw * 0.3, ph);
        fill(g, '#8a6c4a', i * pw, j * ph, 5, ph);
        fill(g, '#745a3e', i * pw, j * ph, pw, 4);
      }
    } },
    night: { cols: 8, rows: 3, w: 512, h: 384, paint(g, pw, ph) {
      for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) {
        const s = g.createLinearGradient(0, j * ph, 0, (j + 1) * ph);
        for (const [q, c] of j === 0 ? [[0, '#6a4420'], [1, '#b87c3e']] as const : [[0, '#c98c48'], [1, '#e2ac64']] as const) s.addColorStop(q, c);
        g.fillStyle = s;
        g.fillRect(i * pw, j * ph, pw, ph);
        if (b.rand() < 0.4) fill(g, 'rgba(255,238,200,0.8)', i * pw + pw * (0.2 + b.rand() * 0.5), j * ph + ph * 0.1, 7, ph * 0.22);
        if (j === 2 && b.rand() < 0.45) fill(g, 'rgba(52,28,14,0.75)', i * pw + pw * (0.2 + b.rand() * 0.5), j * ph + ph * 0.46, 13, ph * 0.54);
        fill(g, '#2c1c10', i * pw, j * ph, 5, ph);
        fill(g, '#2c1c10', i * pw, j * ph, pw, 4);
      }
    } },
    rough: 0.16, metal: 0.3, lean: 0.014, sky: [0.9, 0.5], lamp: 0.52,
  });
  yield 'aria glass';
  // the pleats of the convention center: sea green, thin joints
  const teal = curtain(b, {
    day: { cols: 6, rows: 4, w: 384, h: 256, paint(g, pw, ph) {
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
        const v = Math.floor(b.rand() * 18);
        fill(g, `rgb(${112 + v},${156 + v},${146 + v})`, i * pw, j * ph, pw, ph);
        if (b.rand() < 0.35) fill(g, 'rgba(206,232,226,0.2)', i * pw, j * ph + ph * 0.4, pw, ph * 0.2);
        fill(g, '#a9bab6', i * pw, j * ph, 3, ph);
        fill(g, '#93a6a2', i * pw, j * ph, pw, 3);
      }
    } },
    night: { cols: 12, rows: 8, w: 768, h: 512, paint(g, pw, ph) {
      for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) {
        const on = b.rand();
        fill(g, on < 0.2 ? '#b9b488' : on < 0.5 ? '#4f6a60' : '#2c403c', i * pw, j * ph, pw, ph);
        if (on < 0.2) fill(g, 'rgba(255,240,200,0.7)', i * pw + pw * 0.3, j * ph + ph * 0.12, pw * 0.4, 4);
        fill(g, '#22302c', i * pw, j * ph, 3, ph);
        fill(g, '#22302c', i * pw, j * ph, pw, 3);
      }
    } },
    rough: 0.2, metal: 0.16, lean: 0.016, sky: [0.95, 0.5], lamp: 0.4,
  });
  // the canopy's glass: white slats printed on it, clear between
  const slats = picture(b, 256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    fill(g, 'rgba(214,232,228,0.34)', 0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) fill(g, 'rgba(250,253,252,0.86)', 0, y, 256, 8);
    for (let x = 0; x < 256; x += 64) fill(g, 'rgba(236,242,240,0.95)', x, 0, 4, 256);
  }, true);
  const canopy = lit(b, { map: slats, emissive: 0xffe9c8, emissiveMap: slats, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.3 }, 0.05, 0.3);
  yield 'aria canopy glass';
  const sheet = picture(b, 256, 256, (g) => {
    fill(g, '#7d8b8c', 0, 0, 256, 256);
    for (let i = 0; i < 460; i++) {
      g.globalAlpha = 0.14 + b.rand() * 0.4;
      const [x, y, h] = [b.rand() * 256, b.rand() * 256, 14 + b.rand() * 70];
      for (const dy of [0, -256]) fill(g, b.rand() < 0.6 ? '#eef7f7' : '#4a5a5e', x, y + dy, 1 + b.rand() * 2.6, h);
    }
    g.globalAlpha = 1;
  }, true);
  const falls = lit(b, { map: sheet, emissive: 0xffffff, emissiveMap: sheet, roughness: 0.3 }, 0.02, 0.5);
  b.every((_dt, t) => { sheet.offset.y = (t * 0.55) % 1; });
  const pool = lit(b, { color: 0x5f97a0, emissive: 0x9fd8e8, roughness: 0.08, metalness: 0.25 }, 0.02, 0.45);
  yield 'aria water';
  return { stone, stripes, metal, plain, roofs, green, lobby, teal, canopy, falls, pool };
}

/** A bar whose thickness changes on the way, `[across, up]` at either end. */
export function taper(f: Faces, a: P3, b: P3, wa: P2, wb: P2, c: number): void {
  const along = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  const side = new THREE.Vector3(0, 1, 0).cross(along);
  if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
  side.normalize();
  const up = along.clone().cross(side).normalize();
  const at = (p: P3, w: P2, s: number, u: number): P3 => [p[0] + (side.x * s * w[0] + up.x * u * w[1]) / 2, p[1] + (side.y * s * w[0] + up.y * u * w[1]) / 2, p[2] + (side.z * s * w[0] + up.z * u * w[1]) / 2];
  const turn = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < 4; i++) {
    const [[s0, u0], [s1, u1]] = [turn[i], turn[(i + 1) % 4]];
    f.quad(at(a, wa, s0, u0), at(a, wa, s1, u1), at(b, wb, s1, u1), at(b, wb, s0, u0), c, 0, 0, 0, 0);
  }
}

const STEEL = 0xe9edec;
export interface Canopy {
  /** Pairs: where a rib leaves the wall, and its free end. */
  ribs: readonly (readonly [P2, P2])[];
  /** Heights at the wall and at the free edge. */
  low: number;
  high: number;
  /** Rows of glass on the way out. */
  rows: number;
  /** How far the blades stand out over the free edge, and how high. */
  blade: P2;
}

/** How high a canopy hangs `t` of the way from its wall: nearly level first, then it lifts. */
export const lift = (c: Pick<Canopy, 'low' | 'high'>, t: number): number => c.low + (c.high - c.low) * t ** 1.5;

/** The canopy: ribs that rise towards the free edge, rails across them, glass over both, and a white blade through the roof at every rib. */
export function canopy(steel: Faces, glass: Faces, c: Canopy): void {
  const at = (i: number, t: number, up = 0): P3 => {
    const [[x0, z0], [x1, z1]] = c.ribs[i];
    return [x0 + (x1 - x0) * t, lift(c, t) + up, z0 + (z1 - z0) * t];
  };
  const long = c.ribs.map(([[x0, z0], [x1, z1]]) => Math.hypot(x1 - x0, z1 - z0));
  for (let i = 0; i < c.ribs.length; i++) {
    for (let j = 0; j < c.rows; j++) {
      const [t, q] = [j / c.rows, (j + 1) / c.rows];
      taper(steel, at(i, t, -0.36), at(i, q, -0.3), [0.2, 0.62 - 0.36 * t], [0.2, 0.62 - 0.36 * q], STEEL);
    }
    // the blade: out of the roof before the edge, to a point beyond it
    const [root, tip] = [at(i, 1 - 4.2 / long[i], -0.1), at(i, 1 + c.blade[0] / long[i])];
    taper(steel, root, [tip[0], lift(c, 1) + c.blade[1], tip[2]], [0.12, 1.25], [0.05, 0.1], 0xf6f8f7);
    if (!i) continue;
    for (let j = 0; j <= c.rows; j++) {
      const t = j / c.rows;
      steel.bar(at(i - 1, t, -0.07), at(i, t, -0.07), j === c.rows ? 0.2 : 0.1, STEEL);
      if (!j) continue;
      const q = (j - 1) / c.rows;
      const v = long[i] / 4;
      glass.quad(at(i - 1, q), at(i, q), at(i, t), at(i - 1, t), 0xffffff, i - 1, i, q * v, t * v);
    }
  }
}
