// The Shops at Crystals from outside (`?district=heroCrystals`): Studio Daniel Libeskind's mall of 2009 on the corner of the Boulevard and CityCenter Place,
// a heap of folded volumes in brushed steel with glass set between them. From north to south along the sidewalk: Prada, the great canopy over the doors,
// Louis Vuitton, Tom Ford under Fendi, Tiffany's glass triangle, Gucci over Dolce & Gabbana; behind them the roofs, seen from the footbridges and the hotels.
//
// The mall itself is behind its doors (insideCrystals, crystalsMall.ts): the shops that sell do it there, and the fronts here are dressed windows. All that is
// drawn here stays clear of its rooms (heroCrystalsPlan.ts, `ceilingAt`), so nothing of it is taken away when they open but the glass that shuts the two doors
// from afar.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { Clad, Panes, frameOf, lamplit, middle } from './heroCrystalsKit.ts';
import type { Lamps, PanePaint, RGB } from './heroCrystalsKit.ts';
import {
  CANOPY, COURT, DECK, DOOR, FACES, GUCCI, G_E, G_S, HEAD, JAMB, LANTERN, LOBBY, LOW_ROOF, LV, LV_NE, ORIGIN, PLACE, PLACE_FRONT, PRADA, PRADA_E, PRADA_S, ROOFS, SHARDS, SLITS, SOLID, TIFFANY, TF_E, TOMFORD, WELL, WEST,
  atX, atZ, canopyReach, canopyTop, canopyUnder, ceilingAt, lobbyNorth, lobbyTop, placeAt, westTop,
} from './heroCrystalsPlan.ts';
import type { P, V } from './heroCrystalsPlan.ts';
import { picture, solid, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import { SANS, disc, fill, type } from './placeKit.ts';
import { local, raiseDistrict } from './rowKit.ts';
import { LOW_NEAR } from './seenFrom.ts';

const FUTURA = "bold 100px 'Century Gothic', Futura, 'Trebuchet MS', Arial, sans-serif";
const DIDONE = "bold 100px 'Bodoni MT', Didot, Georgia, 'Times New Roman', serif";

// ---------------------------------------------------------------- the lamps
interface Lamp {
  readonly p: V;
  readonly r: number;
  readonly c: RGB;
}
const WARM: RGB = [1, 0.86, 0.66];
const COOL: RGB = [0.92, 0.95, 1];
/** Floodlights on the roofs, and those under the canopy. */
const LAMPS: readonly Lamp[] = [
  { p: [-84, 27, 764], r: 9, c: [1.25, 1.12, 0.95] },
  { p: [-104, 27.4, 772], r: 7, c: [1.1, 1.1, 1.1] },
  { p: [-128, 29, 779], r: 7, c: COOL },
  { p: [-150, 30.5, 760], r: 8, c: WARM },
  { p: [-172, 29, 766], r: 8, c: COOL },
  { p: [-196, 26, 764], r: 9, c: COOL },
  { p: [-232, 21, 756], r: 9, c: COOL },
  { p: [-170, 23.6, 792], r: 8, c: [0.8, 0.8, 0.85] },
  { p: [-112, 21.5, 836], r: 9, c: COOL },
  { p: [-90, 27, 846], r: 8, c: [0.9, 0.9, 1] },
];
const UNDER: readonly Lamp[] = [
  { p: [-68, 3, 756], r: 14, c: [1.7, 1.05, 0.45] },
  { p: [-74, 3, 764], r: 12, c: [1.6, 0.95, 0.42] },
];
const shine = (list: readonly Lamp[], p: V, n: V, out: [number, number, number]): void => {
  for (const l of list) {
    const d: V = [l.p[0] - p[0], l.p[1] - p[1], l.p[2] - p[2]];
    const far = Math.hypot(...d);
    const face = Math.max(0.12, (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / Math.max(0.5, far));
    const k = face / (1 + (far / l.r) ** 2.4);
    for (let i = 0; i < 3; i++) out[i] += l.c[i] * k;
  }
};
/** A wall lit from its foot: `foot` there, `sky` all the way up, the one fading into the other over `h` metres. */
const wash = (foot: RGB, sky: RGB, h: number): Lamps => (p, n) => {
  const k = Math.exp(-Math.max(0, p[1]) / h);
  const o: [number, number, number] = [sky[0] + foot[0] * k, sky[1] + foot[1] * k, sky[2] + foot[2] * k];
  if (n[1] > 0.35) for (let i = 0; i < 3; i++) o[i] *= 0.45;
  shine(LAMPS, p, n, o);
  return o;
};
const VIOLET = wash([0.44, 0.43, 0.52], [0.11, 0.115, 0.18], 9);
const SILVERY = wash([0.46, 0.44, 0.42], [0.1, 0.105, 0.13], 8);
const BRONZY = wash([0.56, 0.43, 0.28], [0.13, 0.115, 0.1], 9);
const BLACK = wash([0.7, 0.6, 0.55], [0.3, 0.28, 0.32], 6);
const ROOFTOP: Lamps = (p, n) => {
  const o: [number, number, number] = [0.13, 0.13, 0.15];
  shine(LAMPS, p, n, o);
  return o;
};
const GOLD: Lamps = (p, n) => {
  const o: [number, number, number] = [0.12, 0.09, 0.1];
  shine(UNDER, p, n, o);
  return o;
};
const lampsOf = (id: string): Lamps => (/^prada studs/.test(id) ? BLACK : /^(prada east|lv.*north-east|lv pier)/.test(id) ? VIOLET : /^tom ford$/.test(id) ? BRONZY : /roof|slope/.test(id) ? ROOFTOP : SILVERY);

// ---------------------------------------------------------------- the metals
const SHINGLES = 9.6;
/** Shingles of brushed steel, 1.2 by 0.3 m, no two of one shade, each row half a shingle on from the last. */
function steelArt(b: DistrictBuilder): THREE.CanvasTexture {
  return picture(b, 1024, 1024, (g) => {
    fill(g, '#ebe9e6', 0, 0, 1024, 1024);
    for (let r = 0; r < 32; r++) for (let i = -1; i < 8; i++) {
      const x = i * 128 + (r % 2) * 64;
      const t = (((r * 7 + ((i + 8) % 8) * 13) * 37) % 23) / 23 - 0.5;
      fill(g, t > 0 ? `rgba(255,255,255,${(t * 0.6).toFixed(3)})` : `rgba(52,50,52,${(-t * 0.12).toFixed(3)})`, x, r * 32, 128, 32);
            fill(g, 'rgba(40,38,40,0.22)', x, r * 32, 1.4, 32);
      fill(g, 'rgba(40,38,40,0.3)', x, r * 32, 128, 1.4);
    }
    for (let i = 0; i < 900; i++) fill(g, i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(60,58,60,0.07)', b.rand() * 1024 - 60, b.rand() * 1024, 40 + b.rand() * 160, 1);
  });
}
/** And how each of them leans a little its own way, so that they do not all mirror the same piece of sky. */
function steelLean(b: DistrictBuilder): THREE.CanvasTexture {
  const t = picture(b, 512, 512, (g) => {
    for (let r = 0; r < 32; r++) for (let i = -1; i < 8; i++) {
      const k = r * 11 + ((i + 8) % 8) * 29;
      const [a, c] = [((k * 53) % 17) / 17 - 0.5, ((k * 31) % 19) / 19 - 0.5];
      const [x, y] = [i * 64 + (r % 2) * 32, r * 16];
      fill(g, `rgb(${Math.round(128 + a * 7)},${Math.round(128 + c * 9)},254)`, x, y, 64, 16);
      fill(g, 'rgb(128,104,250)', x, y, 64, 1);
      fill(g, 'rgb(110,128,250)', x, y, 1, 16);
    }
  });
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
/** Louis Vuitton's panels: bands of steel half a metre high, pressed all over with small slanting leaves. */
function quiltArt(b: DistrictBuilder): THREE.CanvasTexture {
  return picture(b, 512, 512, (g) => {
    for (let r = 0; r < 10; r++) {
      const [y, h] = [r * 51.2, 51.2];
      const lean = g.createLinearGradient(0, y, 0, y + h);
      lean.addColorStop(0, '#f1f0ee');
      lean.addColorStop(0.7, '#dedddb');
      lean.addColorStop(1, '#c2c1c0');
      g.fillStyle = lean;
      g.fillRect(0, y, 512, h + 1);
      for (let i = 0; i < 16; i++) {
        const x = i * 32 + (r % 2) * 16;
        for (const [c, o] of [['rgba(92,90,92,0.62)', 0], ['rgba(255,255,255,0.7)', 2.4]] as const) {
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(x + 5 + o, y + 39);
          g.lineTo(x + 17 + o, y + 12);
          g.lineTo(x + 20 + o, y + 15);
          g.lineTo(x + 12 + o, y + 39);
          g.fill();
        }
      }
      fill(g, 'rgba(66,64,66,0.55)', 0, y + h - 2.2, 512, 2);
      fill(g, 'rgba(66,64,66,0.3)', ((r * 5) % 8) * 64, y, 1.4, h);
    }
  });
}
/** Prada's: black, with rows of round silver studs. */
function studArt(b: DistrictBuilder): THREE.CanvasTexture {
  return picture(b, 512, 512, (g) => {
    fill(g, '#17171b', 0, 0, 512, 512);
    for (let k = 0; k < 4; k++) fill(g, '#0b0b0e', 0, k * 128, 512, 2), fill(g, '#0b0b0e', k * 128, 0, 2, 512);
    for (let r = 0; r < 12; r++) for (let i = 0; i <= 12; i++) {
      const [x, y] = [(i + (r % 2) / 2) * (512 / 12), (r + 0.5) * (512 / 12)];
      disc(g, '#040406', x + 1.5, y + 2.5, 10);
      disc(g, '#3f4149', x, y, 8.6);
      disc(g, '#74777f', x - 1, y - 1.4, 5.6);
      disc(g, '#c4c8d2', x - 2, y - 3, 2.6);
    }
  });
}

// ---------------------------------------------------------------- pictures behind the glass
const line = (g: Ctx, a: readonly [number, number], c: readonly [number, number], w: number, color: string): void => {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(a[0], a[1]);
  g.lineTo(c[0], c[1]);
  g.stroke();
};
const mix = (a: V, c: V, t: number): V => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];
/** Dark glass by day with the sky in it. */
const skyIn = (g: Ctx, w: number, h: number, top: string, low: string): void => {
  const s = g.createLinearGradient(0, 0, w * 0.25, h);
  s.addColorStop(0, top);
  s.addColorStop(1, low);
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
};
/** Panes in dark bars: level ones every `tall` metres from the ground, and as many upright ones between the two sides given. */
const bars = (g: Ctx, at: (p: V) => readonly [number, number], left: readonly [V, V], right: readonly [V, V], n: number, tall: number, top: number, w: number, color: string): void => {
  for (let i = 0; i <= n; i++) line(g, at(mix(left[0], right[0], i / n)), at(mix(left[1], right[1], i / n)), w, color);
  for (let y = tall; y < top; y += tall) {
    const t = y / top;
    line(g, at(mix(left[0], left[1], t)), at(mix(right[0], right[1], t)), w, color);
  }
};
/** Goods on lit shelves, for a window by the sidewalk: from pixel `x0` to `x1`, the floor at `y`. */
const shelves = (g: Ctx, x0: number, x1: number, y: number, m: number, high: number, dark: boolean, hues: readonly string[], seed: number): void => {
  for (let x = x0 + 0.3 * m, k = seed; x < x1 - 1.4 * m; x += 1.9 * m, k++) {
    fill(g, dark ? '#f0dcb4' : '#e9e2d2', x, y - high * m, 1.5 * m, high * m);
    for (let r = 0; r < Math.floor(high / 0.62); r++) {
      const f = y - (0.25 + r * 0.62) * m;
      fill(g, '#8a7a62', x, f, 1.5 * m, 0.05 * m);
      for (let i = 0; i < 3; i++) {
        const q = (k * 5 + r * 3 + i * 7) % hues.length;
        g.fillStyle = hues[q];
        g.fillRect(x + (0.14 + i * 0.46) * m, f - (0.24 + (q % 3) * 0.05) * m, 0.3 * m, (0.24 + (q % 3) * 0.05) * m);
        g.strokeStyle = hues[q];
        g.lineWidth = 0.03 * m;
        g.beginPath();
        g.arc(x + (0.29 + i * 0.46) * m, f - (0.24 + (q % 3) * 0.05) * m, 0.09 * m, Math.PI, 0);
        g.stroke();
      }
    }
  }
};
/** A figure in a window. */
const figure = (g: Ctx, x: number, y: number, m: number, coat: string, legs: string): void => {
  disc(g, '#cfc6ba', x, y - 1.7 * m, 0.11 * m);
  g.fillStyle = coat;
  g.beginPath();
  g.moveTo(x - 0.2 * m, y - 1.55 * m);
  g.lineTo(x + 0.2 * m, y - 1.55 * m);
  g.lineTo(x + 0.27 * m, y - 0.75 * m);
  g.lineTo(x - 0.27 * m, y - 0.75 * m);
  g.fill();
  fill(g, legs, x - 0.14 * m, y - 0.75 * m, 0.11 * m, 0.75 * m);
  fill(g, legs, x + 0.03 * m, y - 0.75 * m, 0.11 * m, 0.75 * m);
};
const LEATHER = ['#5a3420', '#8a5a30', '#201c1c', '#b48a50', '#7a2a24', '#d8cbb0'] as const;

/** A lit shop window: a pale room, shelves and figures, a dark frame. */
const vitrine = (ring: readonly V[], room: string, hues: readonly string[], figures: boolean): PanePaint => (g, at, m, dark, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#dcc7a0' : room);
  s.addColorStop(0.75, dark ? '#c09a62' : '#a99d88');
  s.addColorStop(1, dark ? '#7c5a32' : '#6d6354');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  const floor = h - 0.25 * m;
  shelves(g, 0, w, floor, m, 2.5, dark, hues, 1);
  if (figures) for (let x = 1.7 * m, k = 0; x < w - 0.6 * m; x += 2.6 * m, k++) figure(g, x, floor + 0.1 * m, m * 1.1, hues[k % hues.length], '#1c1a1c');
  for (let x = 0.6 * m; x < w; x += 1.5 * m) fill(g, dark ? '#ffffff' : '#f7f2e6', x, 0.12 * h, 0.5 * m, 0.07 * m);
  if (!dark) {
    g.fillStyle = 'rgba(150,176,196,0.22)';
    g.fillRect(0, 0, w, h);
  }
  const n = Math.max(1, Math.round(w / m / 2.4));
  for (let i = 1; i < n; i++) fill(g, 'rgba(24,24,26,0.8)', (i * w) / n, 0, 0.05 * m, h);
  for (let i = 0; i < ring.length; i++) line(g, at(ring[i]), at(ring[(i + 1) % ring.length]), 0.16 * m, '#1b1b1d');
};

// ---------------------------------------------------------------- the pieces
/** It is clear of the mall's rooms, so nothing of it is cut away for them (openings.ts). Said on the material: the meshes are joined to others when they are baked. */
const whole = (o: THREE.Mesh): void => {
  const m = o.material as THREE.Material;
  m.name = o.name;
  m.userData.over = true;
};

function* metal(b: DistrictBuilder): Generator<string> {
  const steel = lamplit(b, { map: steelArt(b), roughness: 0.4, metalness: 0.36 });
  yield 'steel';
  steel.normalMap = steelLean(b);
  yield 'steel leaning';
  const quilt = lamplit(b, { map: quiltArt(b), roughness: 0.42, metalness: 0.34 });
  yield 'quilt';
  const studs = lamplit(b, { map: studArt(b), roughness: 0.4, metalness: 0.4 });
  yield 'studs';

  const [s, q, d] = [new Clad(ORIGIN, SHINGLES), new Clad(ORIGIN, 4.8), new Clad(ORIGIN, 4.8)];
  for (const f of FACES) (f.skin === 'steel' ? s : f.skin === 'quilt' ? q : d).face(f.ring, f.back, f.seam, f.tint, lampsOf(f.id), f.skin === 'steel' ? 4 : 5);
  // the thin dark joints where one volume, or one metal, ends and the next begins
  const joint = (f: readonly V[], back: V, a: V, c: V): void => {
    const { n } = frameOf(f, back);
    const l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const along = [0, 1, 2].map((k) => (c[k] - a[k]) / l);
    const side: V = [n[1] * along[2] - n[2] * along[1], n[2] * along[0] - n[0] * along[2], n[0] * along[1] - n[1] * along[0]];
    const q = (p: V, w: number): V => [0, 1, 2].map((k) => p[k] + n[k] * 0.025 + side[k] * w) as unknown as V;
    s.face([q(a, -0.05), q(c, -0.05), q(c, 0.05), q(a, 0.05)], back, 0, 0x1a1b1d, () => [0.1, 0.1, 0.1], 40);
  };
  for (const f of FACES) if (f.skin !== 'steel') f.ring.forEach((a, i) => {
    const c = f.ring[(i + 1) % f.ring.length];
    if (Math.max(a[1], c[1]) > 9) joint(f.ring, f.back, a, c);
  });
  for (const id of SEAMS) {
    const f = FACES.find((q) => q.id === id[0])!;
    joint(f.ring, f.back, onEdge(f.ring, id[1]), onEdge(f.ring, id[2]));
  }
  yield 'volumes';

  // the canopy: its top, the fold along the street, the underside as far as the glass wall, its two long edges and the crest
  const N = (CANOPY.length - 1) * 3;
  const deep = (u: number): number => 3.5 + Math.max(0, u - 0.6) * 9;
  s.curve((i, j) => canopyTop(i / N, j / 6), N, 6, [0, 1, 0], 0x8f8983, ROOFTOP);
  yield 'canopy top';
  s.curve((i, j) => mix(canopyTop(0, j / 10), canopyUnder(0, j / 10), i / 2), 2, 10, [1, 0, 0.4], 0x8a8078, (p, n) => {
    const o: [number, number, number] = [0.2, 0.17, 0.15];
    shine(UNDER, p, n, o);
    return o;
  });
  s.curve((i, j) => canopyUnder((canopyReach(j / 12) + 0.004) * (i / 8), j / 12), 8, 12, [0, -1, 0], 0x6e6056, GOLD);
  yield 'canopy underside';
  for (const v of [0, 1]) s.curve((i, j) => {
    const u = (i / N) * (v ? 0.5 : 1);
    const [top, low] = [canopyTop(u, v), canopyUnder(u, v)];
    return mix(top, v && u > canopyReach(1) ? [top[0], top[1] - 0.9, top[2]] : v ? low : [low[0], Math.min(low[1], top[1] - deep(u)), low[2]], j);
  }, N, 1, [0, 0, v ? 1 : -1], 0x7c746d, SILVERY);
  s.curve((i, j) => {
    const p = canopyTop(1, j / 6);
    return [p[0] - (1 - i) * 0.2, i ? p[1] : 23.9, p[2]];
  }, 1, 6, [-1, 0, 0], 0x7c746d, ROOFTOP);
  yield 'canopy';

  // the roofs behind, their edges closed down to the next one but never into the mall
  for (const r of ROOFS) {
    if (!r.glass) s.face(r.ring, [r.ring[0][0], -100, r.ring[0][2]], r.seam, r.tint, ROOFTOP, 7);
    if (!r.skirt) continue;
    const c = middle(r.ring);
    for (let i = 0; i < r.ring.length; i++) {
      const [a, e] = [r.ring[i], r.ring[(i + 1) % r.ring.length]];
      const n = Math.max(1, Math.round(Math.hypot(e[0] - a[0], e[2] - a[2]) / 4));
      for (let k = 0; k < n; k++) {
        const [p, o] = [mix(a, e, k / n), mix(a, e, (k + 1) / n)];
        const low = Math.max(r.skirt, ...[p, o, mix(p, o, 0.5)].map((w) => ceilingAt(w[0], w[2]) + 0.3), Math.min(p[1], o[1]) - 9);
        if (low < Math.min(p[1], o[1]) - 0.1) s.face([p, o, [o[0], low, o[2]], [p[0], low, p[2]]], [c[0], p[1], c[2]], 0, r.tint || 0x83888d, ROOFTOP, 9);
      }
    }
  }
  for (const h of SHARDS) h.foot.forEach((p, i) => {
    if (h.steel[i]) s.face([p, h.foot[(i + 1) % h.foot.length], h.tip], middle(h.foot), 30, 0xc6cace, ROOFTOP, 6);
  });
  const lantern = LANTERN.foot.map((p): V => [p[0], p[1] + LANTERN.high, p[2]]);
  LANTERN.foot.forEach((p, i) => {
    const k = (i + 1) % LANTERN.foot.length;
    s.face([p, LANTERN.foot[k], lantern[k], lantern[i]], middle(LANTERN.foot), 0, 0xe4e2de, ROOFTOP, 6);
  });
  yield 'roofs';

  // the low roof, and the walls round the outline west of the Boulevard's volumes (not where the Veer Towers stand on it: they have their own)
  s.level(LOW_ROOF, DECK, 0, 0x767a7e, ROOFTOP);
  const nook: P[] = [[-109, 869.3], [-107.86, 866.06], [-109.76, 864.28]];
  const wall = (a: P, e: P, ya: number, ye: number, tint = 0xb0aeaa): void => {
    const [dx, dz] = [e[0] - a[0], e[1] - a[1]];
    if (Math.hypot(dx, dz) < 0.05) return;
    const mid: V = [(a[0] + e[0]) / 2, 5, (a[1] + e[1]) / 2];
    // the outline runs clockwise seen from above with east to the right, so the building is on this side
    s.face([[a[0], 0, a[1]], [e[0], 0, e[1]], [e[0], ye, e[1]], [a[0], ya, a[1]]], [mid[0] - dz, 5, mid[2] + dx], 128, tint, SILVERY, 6);
  };
  for (let i = 0; i + 1 < nook.length; i++) wall(nook[i], nook[i + 1], 14, 13);
  for (let i = 0; i + 1 < WEST.length; i++) if (i < 2 || i > 6) wall(WEST[i], WEST[i + 1], westTop(i), westTop(i + 1));
  // the block with the door on CityCenter Place leans out a little; the doorway is left open
  const [fe, fw] = PLACE_FRONT;
  const high = PLACE.h + 0.06;
  const [de, dw] = [PLACE.x1 + 0.05, PLACE.x0 - 0.05];
  s.face([fe, placeAt(de, 0), placeAt(de, high), placeAt(dw, high), placeAt(dw, 0), fw, placeAt(fw[0], 12.2), placeAt(fe[0], 13.6)], [-131, 5, 840], 52, 0xd9d6d1, SILVERY, 4);
  // its edges, back to the white room inside it
  const inward = (q: V): V => [q[0], q[1], q[2] - 1.2];
  const [e0, e1, w1, w0] = [placeAt(de, 0), placeAt(de, high), placeAt(dw, high), placeAt(dw, 0)];
  for (const [q, o, back] of [[e0, e1, [-120, 2, 858]], [w0, w1, [-140, 2, 855]], [w1, e1, [-129, 20, 857]]] as const) s.face([q, o, inward(o), inward(q)], back, 0, 0x3a3c40, SILVERY);
  yield 'low walls';

  // the steel round the deep windows
  const jamb = (ring: readonly V[], back: V, deep: number, tint: number, lamps: Lamps): void => {
    const { n } = frameOf(ring, back);
    const l = Math.hypot(n[0], n[2]);
    const mid = middle(ring);
    ring.forEach((p, i) => {
      const e = ring[(i + 1) % ring.length];
      const in_ = (w: V): V => [w[0] - (n[0] / l) * deep, w[1], w[2] - (n[2] / l) * deep];
      const m = mix(p, e, 0.5);
      s.face([p, e, in_(e), in_(p)], [2 * m[0] - mid[0], 2 * m[1] - mid[1], 2 * m[2] - mid[2]], 0, tint, lamps, 5);
    });
  };
  const LIT: Lamps = () => [0.95, 0.82, 0.6];
  for (const r of [LV.window, LV.side]) jamb(r, LV.back, DEEP, 0xd8d6d2, LIT);
  jamb(TOMFORD.window, TOMFORD.back, SHALLOW, 0x8a8078, SILVERY);
  for (const r of [PRADA.windowE, PRADA.windowS]) jamb(r, PRADA.back, SHALLOW, 0x2a2a2e, LIT);

  // the porch the doors stand in, dark steel over the white room inside it (crystalsMall.ts draws that)
  const lid: V[] = [[-76.4, DOOR.h + 0.02, 770.86], [-72.3, DOOR.h + 0.02, 770.86], [-75.5, DOOR.h + 0.02, 777.7], [-76.4, DOOR.h + 0.02, 777.7]];
  const lift = (r: readonly V[], y: number): V[] => r.map((p) => [p[0], y, p[2]]);
  s.face(lift(lid, 7.3), [-75, 0, 773], 0, 0x3a3c40, SILVERY);
  s.face(lift(lid, DOOR.h + 0.05), [-75, 99, 773], 0, 0x3a3c40, SILVERY);
  for (const [i, k] of [[0, 1], [1, 2]] as const) s.face([lid[i], lid[k], [lid[k][0], 7.3, lid[k][2]], [lid[i][0], 7.3, lid[i][2]]], [-76, 6.8, 774], 0, 0x3a3c40, SILVERY);
  s.face([[-76.4, 0, 770.86], [-72.3, 0, 770.86], lid[1], lid[0]], [-75, 3, 790], 0, 0x3a3c40, SILVERY);
  // and on under Louis Vuitton's corner: the lintel folds with his front, and the side by his wall is closed
  const under = DOOR.h + 0.06;
  const off = frameOf([atZ(LV_NE, 777.8, 0), atZ(LV_NE, JAMB, 0), atZ(LV_NE, JAMB, 7.3)], LV.back).n;
  const proud = (z: number, y: number): V => {
    const q = atZ(LV_NE, z, y);
    return [q[0] + off[0] * 0.05, q[1] + off[1] * 0.05, q[2] + off[2] * 0.05];
  };
  s.face([proud(777.75, under), proud(JAMB, under), proud(JAMB, 7.3), proud(777.75, 7.3)], LV.back, 0, 0x3a3c40, SILVERY);
  s.face([[-76.4, under, 777.7], proud(777.75, under), proud(JAMB, under), [-76.4, under, JAMB]], [-75, 99, 780], 0, 0x3a3c40, SILVERY);
  s.face([[-76.4, 0, JAMB], atZ(LV_NE, JAMB, 0), atZ(LV_NE, JAMB, HEAD), [-76.4, HEAD, JAMB]], [-75, 3, 790], 0, 0x3a3c40, SILVERY);

  for (const [c, m, name] of [[s, steel, 'crystals steel'], [q, quilt, 'crystals quilt'], [d, studs, 'crystals studs']] as const) {
    const o = c.mesh(b, m);
    o.name = name;
    whole(o);
    yield name;
  }
}
/** Folds that cross a face, by the places on its edge where they begin and end (1.5 is half way from its second corner to its third). */
const SEAMS: ReadonlyArray<readonly [face: string, from: number, to: number]> = [['prada east', 2.5, 4.25], ['lv north-east', 1.55, 5.45], ['tom ford', 1.35, 6], ['gucci east', 1.35, 4]];
const onEdge = (ring: readonly V[], at: number): V => mix(ring[Math.floor(at) % ring.length], ring[(Math.floor(at) + 1) % ring.length], at % 1);
/** How far the windows are set back. */
const DEEP = 1.7;
const SHALLOW = 0.45;
const set = (ring: readonly V[], back: V, deep: number): V[] => {
  const { n } = frameOf(ring, back);
  const l = Math.hypot(n[0], n[2]);
  return ring.map((p) => [p[0] - (n[0] / l) * deep, p[1], p[2] - (n[2] / l) * deep]);
};

function* north(b: DistrictBuilder): Generator<string> {
  const w = new Panes(ORIGIN);
  // the glass wall under the canopy
  const lattice: PanePaint = (g, _at, m, dark, pw, ph) => {
    skyIn(g, pw, ph, dark ? '#a8a6d2' : '#8fa9b8', dark ? '#d2ac78' : '#41525c');
    // the white folds of the hall behind it
    for (let i = 0; i < 9; i++) {
      g.fillStyle = dark ? ['#fff6e6', '#8f86c4', '#e8c890'][i % 3] : ['#c9d8df', '#7d97a5', '#a9c0cc'][i % 3];
      g.globalAlpha = dark ? 0.6 : 0.42;
      g.beginPath();
      const x = (i / 8) * pw;
      g.moveTo(x - 2.2 * m, ph);
      g.lineTo(x + (i % 2 ? 2.4 : -0.6) * m, ph * (0.1 + 0.09 * (i % 4)));
      g.lineTo(x + 2.4 * m, ph);
      g.fill();
    }
    g.globalAlpha = 1;
    // bars that lean, as the building does
    for (let x = -ph * 0.28; x < pw + ph * 0.28; x += 1.7 * m) line(g, [x, ph], [x + ph * 0.22, 0], 0.09 * m, '#1d2226');
    for (let y = 2.6; y * m < ph; y += 2.6) line(g, [0, ph - y * m], [pw, ph - y * m - pw * 0.03], 0.1 * m, '#1d2226');
    for (const [x, k] of [[0.18, -0.3], [0.62, 0.42]] as const) line(g, [pw * x, ph], [pw * x + ph * k, 0], 0.32 * m, dark ? '#fffaf0' : '#d5dadd');
  };
  for (let i = 0; i + 1 < LOBBY.length; i++) {
    const [a, c] = [LOBBY[i], LOBBY[i + 1]];
    const low = i === 2 ? DOOR.h : 0;
    const n = i === 0 ? 4 : i === 2 ? 3 : 1;
    const top: V[] = [];
    for (let k = n; k >= 0; k--) {
      const [x, z] = [a[0] + ((c[0] - a[0]) * k) / n, a[1] + ((c[1] - a[1]) * k) / n];
      top.push([x, Math.max(lobbyTop(z) + 0.1, z > 776 ? 15.4 : 0), z]);
    }
    if (i === 0) top.push(lobbyNorth(lobbyTop(a[1]) + 0.1));
    w.add([[a[0], low, a[1]], [c[0], low, c[1]], ...top], [-95, 6, 775], i === 0 ? 24 : 27, lattice);
  }
  for (const [r, back, fig] of [[PRADA.windowE, PRADA.back, true], [PRADA.windowS, PRADA.back, false]] as const) {
    const s = set(r, back, SHALLOW);
    w.add(s, back, 40, vitrine(s, '#dfe6d8', ['#1c1c1e', '#c8a24a', '#7f9a86', '#a3262e', '#e8e4da', '#3a4a6a'], fig));
  }
  for (const r of [LV.window, LV.side]) {
    const s = set(r, LV.back, DEEP);
    w.add(s, LV.back, 40, vitrine(s, '#efe3cb', LEATHER, r === LV.window));
  }
  w.add(LV.wedge, LV.back, 48, (g, at, m, dark, pw, ph) => {
    skyIn(g, pw, ph, '#1d1d20', '#0a0a0b');
    const [x, y] = at(mix(LV.wedge[0], LV.wedge[1], 0.45));
    type(g, 'LOUIS VUITTON', x, y - 1.7 * m, 2.7 * m, 0.4 * m, { font: FUTURA, color: dark ? '#fff6e4' : '#e4e0d8' });
  });
  w.add(set(TOMFORD.window, TOMFORD.back, SHALLOW), TOMFORD.back, 30, (g, at, m, dark, pw, ph) => {
    skyIn(g, pw, ph, dark ? '#ffbe3c' : '#e3a51e', dark ? '#e8901a' : '#b8800f');
    const y = (h: number): number => at(atZ(TF_E, 820, h))[1];
    // Fendi's yellow glass above
    for (let z = 812.6; z < 830; z += 2.05) line(g, at(atZ(TF_E, z, 0)), at(atZ(TF_E, z, 15)), 0.08 * m, '#2a1d08');
    for (const h of [8.7, 11]) line(g, at(atZ(TF_E, 810, h)), at(atZ(TF_E, 832, h)), 0.08 * m, '#2a1d08');
    const [fx, fy] = at(atZ(TF_E, 819.4, 8.75));
    type(g, 'FENDI', fx, fy, 8.6 * m, 2.5 * m, { font: FUTURA, color: '#1a1208' });
    // a black band with Tom Ford's name, and his windows under it
    fill(g, '#0c0c0e', 0, y(6.35), pw, ph);
    const [tx, ty] = at(atZ(TF_E, 817.6, 5.15));
    type(g, 'TOM FORD', tx, ty, 8.2 * m, 1.55 * m, { font: FUTURA, color: dark ? '#ffffff' : '#eceae6' });
    skyInBand(g, 0, y(3.9), pw, y(0.3) - y(3.9), dark ? '#d9a868' : '#4a4d52', dark ? '#6a4524' : '#1f2225');
    for (let z = 814, k = 0; z < 824; z += 1.55, k++) {
      const [x, f] = at(atZ(TF_E, z, 0.45));
      figure(g, x, f, m * 1.18, ['#101014', '#5a1420', '#e8e2d6', '#1c2440'][k % 4], '#101014');
    }
    for (let z = 812.6; z < 826; z += 2.05) line(g, at(atZ(TF_E, z, 0)), at(atZ(TF_E, z, 3.9)), 0.07 * m, '#0c0c0e');
  });
  const o = yield* w.build(b, 1024, 0.05, 0.95, { roughness: 0.2, metalness: 0.1 });
  o.name = 'crystals north windows';
  whole(o);
  yield 'north windows';
}
const skyInBand = (g: Ctx, x: number, y: number, w: number, h: number, top: string, low: string): void => {
  const s = g.createLinearGradient(0, y, 0, y + h);
  s.addColorStop(0, top);
  s.addColorStop(1, low);
  g.fillStyle = s;
  g.fillRect(x, y, w, h);
};

function* south(b: DistrictBuilder): Generator<string> {
  const w = new Panes(ORIGIN);
  // Tiffany: a sheet of glass from the ground to the peak, white floors and stairs behind it
  const tiffany = (ring: readonly V[], name: boolean): PanePaint => (g, at, m, dark, pw, ph) => {
    skyIn(g, pw, ph, dark ? '#e6d3a6' : '#3c5a68', dark ? '#c99a56' : '#16252c');
    const E = planeAt(ring);
    for (let y = 0, k = 0; y < 23; y += 3.9, k++) {
      const [a, c] = [at(E(0, y + 3.7)), at(E(1, y + 3.7))];
      line(g, a, c, 0.34 * m, dark ? '#ffffff' : '#5b6d75');
      line(g, at(E(k % 2 ? 0.1 : 0.9, y)), at(E(k % 2 ? 0.9 : 0.1, y + 3.7)), 0.24 * m, dark ? '#fffbea' : '#4a5a62');
    }
    for (let i = -4; i < 14; i++) line(g, at(E(i / 9, 0)), at(E(i / 9 + 0.34, 24)), 0.09 * m, '#0b0f11');
    for (let y = 1.95; y < 24; y += 1.95) line(g, at(E(-0.5, y)), at(E(1.5, y)), 0.08 * m, '#0b0f11');
    if (!name) return;
    const [, y0] = at(E(0, 8.3));
    fill(g, '#0a0c0e', 0, y0, pw, 2.2 * m);
    const [x, y] = at(E(0.5, 7.2));
    type(g, 'TIFFANY & CO.', x, y, 9.6 * m, 1.35 * m, { font: DIDONE, color: dark ? '#ffffff' : '#eef0f0' });
  };
  w.add(TIFFANY.east, TIFFANY.back, 26, tiffany(TIFFANY.east, true));
  for (const r of TIFFANY.south) w.add(r, TIFFANY.back, 17, tiffany(r, false));
  yield 'tiffany';

  // Gucci: gold bars over black glass on the Boulevard, a wall of golden slats on CityCenter Place
  w.add(GUCCI.east, GUCCI.back, 26, (g, at, m, dark, pw, ph) => {
    skyIn(g, pw, ph, dark ? '#3a2a18' : '#1c1a1a', dark ? '#6a4722' : '#0c0b0b');
    for (let z = 858.4, k = 0; z < 890; z += 0.92, k++) {
      const wide = [0.34, 0.16, 0.24][k % 3] * m;
      const [a, c] = [at(atZ(G_E, z, 5)), at(atZ(G_E, z + 0.5, 18.4))];
      line(g, a, c, wide, dark ? ['#e8b45c', '#a87430', '#d09a48'][k % 3] : ['#a9803f', '#6f5226', '#8f6a32'][k % 3]);
      line(g, [a[0] - wide / 2, a[1]], [c[0] - wide / 2, c[1]], 0.04 * m, dark ? '#fff0c0' : '#e2c284');
    }
    [...'GUCCI'].forEach((ch, i) => {
      const [x, y] = at(atZ(G_E, 883.4 - i * 4.5, 11.4 - i * 0.72));
      type(g, ch, x + 0.12 * m, y + 0.12 * m, 3.4 * m, 3.1 * m, { font: DIDONE, color: '#120c06', edge: '#120c06', edgeW: 0.1 });
      type(g, ch, x, y, 3.4 * m, 3.1 * m, { font: DIDONE, color: dark ? '#ffe6a4' : '#e6c06a', edge: dark ? '#ffd27a' : '#8d6a2c', edgeW: 0.05 });
    });
  });
  const o = yield* w.build(b, 1024, 0.05, 0.95, { roughness: 0.2, metalness: 0.1 });
  o.name = 'crystals south windows';
  whole(o);
  yield 'gucci';
}

function* low(b: DistrictBuilder): Generator<string> {
  const w = new Panes(ORIGIN);
  w.add(GUCCI.south, GUCCI.back, 20, (g, at, m, dark, pw, ph) => {
    skyIn(g, pw, ph, dark ? '#c98a3e' : '#a8794a', dark ? '#a8692a' : '#8a5f36');
    // boards that lean with the corner
    for (let x = -92, k = 0; x < -64; x += 0.3, k++) {
      const [a, c] = [at(atX(G_S, x, 5)), at(atX(G_S, x + 0.5, 18.5))];
      line(g, a, c, 0.14 * m, k % 2 ? 'rgba(255,214,150,0.2)' : 'rgba(40,20,6,0.24)');
      if (k % 8 === 0) line(g, a, c, 0.05 * m, 'rgba(30,14,4,0.7)');
    }
    const [ex, ey] = at(atX(G_S, -72.4, 13.4));
    disc(g, dark ? '#ffdf9a' : '#c79a5a', ex, ey, 1.35 * m);
    disc(g, dark ? '#9a642a' : '#7f552c', ex, ey, 1.18 * m);
    type(g, 'GG', ex, ey, 1.7 * m, 1.3 * m, { font: DIDONE, color: dark ? '#ffe9b4' : '#d8b070' });
    const [x, y] = at(atX(G_S, -80, 9.3));
    type(g, 'GUCCI', x, y, 12.4 * m, 2.6 * m, { font: DIDONE, color: dark ? '#ffe2a0' : '#dcb474', edge: '#54351a', edgeW: 0.05 });
  });

  // Dolce & Gabbana under it: black glass in facets, the name in white
  const dolce = (on: (s: number, y: number) => V, long: number, mid: number): PanePaint => (g, at, m, dark, pw, ph) => {
    skyIn(g, pw, ph, '#1b1c20', '#08080a');
    for (let i = 0; i < 16; i++) {
      g.fillStyle = ['rgba(140,150,170,0.16)', 'rgba(255,255,255,0.09)', 'rgba(0,0,0,0.35)', 'rgba(110,120,140,0.12)'][i % 4];
      const s = (i / 15) * long;
      g.beginPath();
      for (const q of [on(s - 1.6, 0), on(s + 1.8, 0), on(s + (i % 2 ? 2.6 : -1.4), 5.6)]) g.lineTo(...at(q));
      g.fill();
    }
    // the windows by the sidewalk
    for (let s = 2.2, k = 0; s < long - 3; s += 4.1, k++) {
      const [[x0, y0], [x1, y1]] = [at(on(s, 1.95)), at(on(s + 3, 0.2))];
      const [l, r] = [Math.min(x0, x1), Math.max(x0, x1)];
      skyInBand(g, l, y0, r - l, y1 - y0, dark ? '#fff0d2' : '#5b5c62', dark ? '#c8964e' : '#2c2d31');
      for (let i = 0; i < 3; i++) figure(g, l + (0.5 + i) * ((r - l) / 3), y1, m * 0.9, ['#141416', '#a01c28', '#e6cf8a', '#f0ece4', '#2a5a3c'][(k * 3 + i) % 5], '#141416');
    }
    for (let s = 0; s < long; s += 2.05) line(g, at(on(s, 0)), at(on(s + 0.35, 5.8)), 0.05 * m, '#000000');
    const [x, y] = at(on(mid, 3.65));
    type(g, 'DOLCE & GABBANA', x, y, Math.min(15.6, long * 0.72) * m, 1.45 * m, { font: FUTURA, color: dark ? '#ffffff' : '#e6e8ec' });
  };
  w.add(GUCCI.lowE, GUCCI.back, 31, dolce((s, y) => atZ(G_E, 888.4 - s, y), 31, 12.5));
  w.add(GUCCI.lowS, GUCCI.back, 29, dolce((s, y) => atX(G_S, -68 - s, y), 20, 9.4));
  yield 'dolce';

  // CityCenter Place: a long shop window beside the doors
  const [e0, e1]: P[] = [[-111.4, 862.8], [-124.4, 850.94]];
  const show: V[] = [[e0[0], 0.5, e0[1]], [e1[0], 0.5, e1[1]], [e1[0], 4.4, e1[1]], [e0[0], 5.6, e0[1]]];
  w.add(show, [-128, 3, 870 - 30], 26, vitrine(show, '#dfe3e4', LEATHER, true), 0.06);
  // the skylights
  const pane: PanePaint = (g, _at, m, dark, pw, ph) => {
    skyIn(g, pw, ph, dark ? '#d8dcff' : '#4f6a7c', dark ? '#8f86c8' : '#2c3d49');
    for (let x = 0; x < pw; x += 1.6 * m) fill(g, '#20272c', x, 0, Math.max(1.5, 0.14 * m), ph);
    for (let y = 0; y < ph; y += 1.6 * m) fill(g, '#20272c', 0, y, pw, Math.max(1.5, 0.14 * m));
  };
  for (const r of ROOFS) if (r.glass) w.add(r.ring, [r.ring[0][0], -100, r.ring[0][2]], 7, pane);
  for (const r of SLITS) w.add(r.map((p) => [p[0], p[1] + 0.3, p[2]]), [r[0][0], -100, r[0][2]], 8, pane);
  w.add(LANTERN.foot.map((p) => [p[0], p[1] + LANTERN.high, p[2]]), [-84, -100, 791], 9, pane);
  w.add(WELL.map((p) => [p[0], p[1] + 0.12, p[2]]), [WELL[0][0], -100, WELL[0][2]], 6, (g, _at, m, dark, pw, ph) => {
    fill(g, dark ? '#15151c' : '#3c4146', 0, 0, pw, ph);
    for (let x = 0; x < pw; x += 2.4 * m) fill(g, dark ? '#0b0b10' : '#2b3034', x, 0, 0.3 * m, ph);
  });
  for (const h of SHARDS) h.foot.forEach((p, i) => {
    if (!h.steel[i]) w.add([p, h.foot[(i + 1) % h.foot.length], h.tip], middle(h.foot), 9, pane);
  });
  const o = yield* w.build(b, 1024, 0.05, 0.95, { roughness: 0.2, metalness: 0.1 });
  o.name = 'crystals low windows';
  whole(o);
  yield 'low windows and skylights';
}
/** Places on a pane by how far along its foot (0 to 1, from its first corner to the one farthest from it at the foot) and how high. */
function planeAt(ring: readonly V[]): (s: number, y: number) => V {
  const low = [...ring].sort((p, q) => p[1] - q[1]);
  const tip = low[low.length - 1];
  const [a, c] = low[1][1] < 1 ? [low[0], low[1]] : [low[0], [low[0][0], 0, low[0][2] - 9] as V];
  return (s, y) => {
    const foot = mix(a, c, s);
    const mid = mix(a, c, 0.5);
    const t = y / (tip[1] || 1);
    return [foot[0] + (tip[0] - mid[0]) * t, y, foot[2] + (tip[2] - mid[2]) * t];
  };
}

/** The names on the steel. */
function* signs(b: DistrictBuilder): Generator<string> {
  const w = new Panes(ORIGIN);
  /** A board in the plane of `facet`, its middle at `at`. */
  const board = (at: V, facet: readonly V[], back: V, wide: number, tall: number, m: number, paint: (g: Ctx, w: number, h: number, dark: boolean) => void): void => {
    const f = frameOf(facet, back);
    const q = (x: number, y: number): V => [0, 1, 2].map((k) => at[k] + f.u[k] * x + f.v[k] * y) as unknown as V;
    w.add([q(-wide / 2, -tall / 2), q(wide / 2, -tall / 2), q(wide / 2, tall / 2), q(-wide / 2, tall / 2)], back, m, (g, _at, _m, dark, pw, ph) => {
      g.clearRect(0, 0, pw, ph);
      paint(g, pw, ph, dark);
    }, 0.16);
  };
  const white = (text: string, font: string) => (g: Ctx, pw: number, ph: number): void => type(g, text, pw / 2, ph / 2, pw * 0.96, ph * 0.86, { font, color: '#ffffff' });
  board(PRADA.sign, PRADA.windowE, PRADA.back, 6.4, 1.3, 40, white('PRADA', DIDONE));
  board(atZ(PRADA_E, 748, 5.1), PRADA.windowE, PRADA.back, 2.9, 0.62, 56, white('PRADA', DIDONE));
  board(atX(PRADA_S, -68, 5.1), PRADA.windowS, PRADA.back, 2.9, 0.62, 56, white('PRADA', DIDONE));
  // the monogram: black, with a thin gold edge that is light at night
  const monogram = (g: Ctx, pw: number, ph: number, dark: boolean): void => {
    for (const edge of [true, false]) {
      const s = { color: edge ? (dark ? '#ffe2a4' : '#b58f4e') : dark ? '#2a2420' : '#0d0c0c', ...(edge ? { edge: dark ? '#ffe2a4' : '#b58f4e', edgeW: 0.06 } : {}) };
      type(g, 'V', pw * 0.47, ph * 0.46, pw * 0.8, ph * 0.72, { ...s, font: DIDONE });
      type(g, 'L', pw * 0.54, ph * 0.58, pw * 0.66, ph * 0.72, { ...s, font: `italic ${DIDONE}` });
    }
  };
  board(LV.signNE, LV.window, LV.back, 2.7, 2.7, 40, monogram);
  board(LV.signSE, LV.side, LV.back, 2.5, 2.5, 40, monogram);
  board(LV.name, LV.window, LV.back, 9.6, 0.95, 44, (g, pw, ph, dark) => type(g, 'LOUIS VUITTON', pw / 2, ph / 2, pw * 0.97, ph * 0.86, { font: FUTURA, color: dark ? '#fff0cc' : '#171514' }));
  // the mall's own name, on the edge of the porch and over the doors on CityCenter Place
  const own: PanePaint = (g, _at, _m, _dark, pw, ph) => {
    fill(g, '#14161a', 0, 0, pw, ph);
    type(g, 'THE SHOPS AT', pw / 2, ph * 0.2, pw * 0.5, ph * 0.17, { font: FUTURA, color: '#f2f3f6' });
    type(g, 'CRYSTALS', pw / 2, ph * 0.62, pw * 0.9, ph * 0.56, { font: FUTURA, color: '#ffffff' });
  };
  w.add([[-75.36, 7.34, 777.4], [-72.4, 7.34, 771.06], [-72.4, 9.1, 771.06], [-75.36, 9.1, 777.4]], [-80, 8, 772], 40, own);
  const [pe, pw] = [PLACE_FRONT[0][0], PLACE_FRONT[1][0]];
  const [e, l] = [pe + (pw - pe) * 0.16, pe + (pw - pe) * 0.84];
  w.add([placeAt(l, 6.1), placeAt(e, 6.1), placeAt(e, 8), placeAt(l, 8)], [-131, 5, 840], 40, own, 0.12);
  yield 'signs';
  const o = yield* w.build(b, 512, 0.02, 1.15, { roughness: 0.4, metalness: 0.2, alphaTest: 0.5 });
  o.name = 'crystals signs';
  whole(o);
  yield 'signs hung';
}
function* ground(b: DistrictBuilder, glow: Glow): Generator<string> {
  // the paved court before the doors
  const stone = std(b, {
    map: picture(b, 256, 256, (g) => {
      for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) {
        fill(g, ['#8b867d', '#817d75', '#938e84', '#87827a'][(x * 3 + y * 5) % 4], ((x + (y % 2) * 0.5) * 32) % 256, y * 64, 32, 64);
        fill(g, '#67635c', ((x + (y % 2) * 0.5) * 32) % 256, y * 64, 1, 64);
      }
      for (const y of [1, 3]) fill(g, '#87827a', 0, y * 64, 16, 64);
      for (let y = 0; y < 4; y++) fill(g, '#67635c', 0, y * 64, 256, 1);
    }),
    roughness: 0.9,
  });
  const pts = local(COURT, ORIGIN);
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, -p.y)))).rotateX(-Math.PI / 2);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4.8, uv.getY(i) / 4.8);
  const court = new THREE.Mesh(b.res.geometry(g), stone);
  court.position.y = 0.014;
  court.receiveShadow = true;
  b.root.add(court);

  // the doors as they are seen from afar, shut: they go when the mall behind them is there
  const shut = new Panes(ORIGIN);
  const leaves: PanePaint = (c, _at, m, dark, pw, ph) => {
    skyIn(c, pw, ph, dark ? '#fff2d8' : '#66757e', dark ? '#e2b878' : '#39454c');
    fill(c, '#16181c', 0, 0, pw, ph - 3.2 * m);
    type(c, 'CRYSTALS', pw / 2, (ph - 3.2 * m) / 2, pw * 0.62, 1 * m, { font: SANS, color: '#f4f4f6' });
    for (let x = 0; x < pw; x += 1.3 * m) fill(c, '#23272c', x, ph - 3.2 * m, 0.09 * m, 3.2 * m);
    fill(c, '#23272c', 0, ph - 3.2 * m, pw, 0.12 * m);
  };
  shut.add([[DOOR.x + 0.02, 0.03, DOOR.z0], [DOOR.x + 0.02, 0.03, DOOR.z1], [DOOR.x + 0.02, DOOR.h - 0.05, DOOR.z1], [DOOR.x + 0.02, DOOR.h - 0.05, DOOR.z0]], [-90, 3, 776], 20, leaves);
  shut.add([[PLACE.x0, 0.03, PLACE.z + 0.02], [PLACE.x1, 0.03, PLACE.z + 0.02], [PLACE.x1, PLACE.h - 0.05, PLACE.z + 0.02], [PLACE.x0, PLACE.h - 0.05, PLACE.z + 0.02]], [-129, 3, 840], 20, leaves);
  (yield* shut.build(b, 256, 0.05, 0.9, { roughness: 0.25 })).name = 'crystals shut doors';

  solid(b, local(SOLID, ORIGIN), 0, 12, 3);
  yield 'solid';

  // the lamps themselves
  const [cool, warm] = [new THREE.Color(0xeef2ff), new THREE.Color(0xffd9a0)];
  for (const l of LAMPS) glow.point(l.p[0] - ORIGIN.x, l.p[1], l.p[2] - ORIGIN.z, l.c[2] > 0.8 ? cool : warm);
  yield 'court';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), { // nothing drawn or solid stays in a traffic lane (laneClear.ts)
    id: 'hero-crystals',
    zone: 'The Shops at Crystals',
    origin: ORIGIN,
    site: { x0: -266, x1: -56, z0: 698, z1: 889 },
    seenFrom: 420, near: LOW_NEAR,
    paving: null,
    estimate: { vertices: 33000, geometryMB: 2, canvasMB: 35 },
    pieces: [metal, north, south, low, signs, ground],
  });
}
