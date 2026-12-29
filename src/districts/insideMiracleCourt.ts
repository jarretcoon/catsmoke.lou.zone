// The court of the Miracle Mile Shops: a Moorish street of plaster houses with iron balconies and blue shutters round a rock-edged lake, its posts and ropes,
// the painted sky, and the storm that comes over it every minute and a half. Four of its shops are open (Royal One, Fossil, Mimi Mango, Bikini Bay).
// The old map's numbers, like the rest of the mall (insideMiracleMile.district.ts).
import * as THREE from 'three';
import { MIRACLE_SHOPS } from '../gameplay/insides.ts';
import { CATALOGS } from '../shopCatalogs';
import type { WorldBuilder } from '../world/builder';
import type { Kit, Person } from '../world/interiorKit';
import { additiveMat, glowMat, Kit as Merge, usableDoor, vcMat } from '../world/interiorKit';
import { palmInto, Merger } from '../world/southKit';
import { vcDouble } from '../world/walkinKit';
import { addWater } from '../world/waterSurface.ts';
import { leafBlob, leafCoat } from './leafBlob.ts';
import type { Plate, PlateSheet } from './mallSigns.ts';
import { boardColor, dice, once, tiled } from './mallSigns.ts';
import { ARCH, archGlass, archShape, archStone, boulder, fall, fallsLook, glowPatch, mallSky, shine, skyPhase } from './mallStone.ts';
import type { Look, ShopWindows } from './mallWindows.ts';

const PI = Math.PI;
/** The court (its middle is the lake's), and how far the houses stand in from its walls. */
export const COURT = { x0: 66, x1: 87, z0: 504, z1: 524, h: 9.8 } as const;
const LAKE = { x: 77, z: 514, rx: 5, rz: 3.3 } as const;
const IN = 1.05;
const SURFACE = 0.3;

CATALOGS['royal-one'] ??= {
  title: 'Royal One',
  sub: 'Sneakers, caps and denim',
  greeting: 'We do not have it in cat. We have it in small.',
  bye: 'Keep them clean',
  items: [
    { id: 'ro-laces', cat: 'Shelf', name: 'Fat Laces', desc: 'Four colours. He will chase them home. Collectible.', price: 8, fx: { collect: true } },
    { id: 'ro-cap', cat: 'Shelf', name: 'Flat-brim Cap', desc: 'The sticker stays on. Tips ×1.2 for 3 min.', price: 34, fx: { tip: 1.2, speed: 1, secs: 180, icon: '🧢' }, tag: 'HOUSE' },
    { id: 'ro-insoles', cat: 'Shelf', name: 'Gel Insoles', desc: 'Four of them, he has four feet. Speed ×1.15 for 2 min.', price: 18, fx: { tip: 1, speed: 1.15, secs: 120, icon: '👟' } },
    { id: 'ro-box', cat: 'Shelf', name: 'Empty Shoebox', desc: 'The best thing in the shop. Collectible.', price: 2, fx: { collect: true } },
  ],
};
CATALOGS['fossil-mm'] ??= {
  title: 'Fossil',
  sub: 'Watches and leather',
  greeting: 'It is always nine at night in here. The watches disagree.',
  bye: 'Right on time',
  items: [
    { id: 'fo-tin', cat: 'Watches', name: 'Collector Tin', desc: 'The tin the watch comes in. Without the watch. Collectible.', price: 6, fx: { collect: true } },
    { id: 'fo-strap', cat: 'Watches', name: 'Brown Leather Strap', desc: 'Worn as a collar. Tips ×1.15 for 3 min.', price: 30, fx: { tip: 1.15, speed: 1, secs: 180, icon: '⌚' } },
    { id: 'fo-watch', cat: 'Watches', name: 'Chronograph', desc: 'Three small dials and none of them is for naps. Collectible.', price: 160, fx: { collect: true }, tag: 'CLASSIC' },
    { id: 'fo-wallet', cat: 'Leather', name: 'Bifold Wallet', desc: 'Room for a lot more than there is. Collectible.', price: 45, fx: { collect: true } },
  ],
};
CATALOGS['mimi-mango'] ??= {
  title: 'Mimi Mango',
  sub: 'Shoes, sandals and bright things',
  greeting: 'Everything is on sale. It always was.',
  bye: 'So cute on you',
  items: [
    { id: 'mm-flops', cat: 'Shoes', name: 'Jewelled Sandals', desc: 'Two pairs for one cat. Collectible.', price: 26, fx: { collect: true } },
    { id: 'mm-shades', cat: 'Extras', name: 'Heart Sunglasses', desc: 'Indoors, at night. Tips ×1.2 for 2 min.', price: 14, fx: { tip: 1.2, speed: 1, secs: 120, icon: '🕶️' }, tag: 'HOUSE' },
    { id: 'mm-scarf', cat: 'Extras', name: 'Mango Scarf', desc: 'Orange, long, and easy to trip over. Collectible.', price: 19, fx: { collect: true } },
  ],
};
CATALOGS['bikini-bay'] ??= {
  title: 'Bikini Bay',
  sub: 'Swimwear for the pool upstairs',
  greeting: 'The rain in here is free. The towel is not.',
  bye: 'See you at the pool',
  items: [
    { id: 'bb-shorts', cat: 'Swim', name: 'Palm Tree Shorts', desc: 'The tail goes where it can. Tips ×1.15 for 3 min.', price: 32, fx: { tip: 1.15, speed: 1, secs: 180, icon: '🩳' } },
    { id: 'bb-towel', cat: 'Swim', name: 'Big Striped Towel', desc: 'A bed that folds. Collectible.', price: 24, fx: { collect: true } },
    { id: 'bb-float', cat: 'Swim', name: 'Flamingo Ring', desc: 'He is in it, not on it. Collectible.', price: 29, fx: { collect: true }, tag: 'POOL' },
    { id: 'bb-lotion', cat: 'Swim', name: 'Coconut Lotion', desc: 'Smells like lunch. Tips ×1.1 for 2 min.', price: 11, fx: { tip: 1.1, speed: 1, secs: 120, icon: '🥥' } },
  ],
};

export interface MallShop extends Look, Plate {
  id: string;
  label: string;
  hint: string;
  metal: number;
}
/** The court's own shops, two to a side: their signs come after the walk's on the mall's sheet. */
export const COURT_SHOPS: readonly MallShop[] = [
  { id: 'royal-one', text: 'royal one', bg: '#17181b', fg: '#ffffff', face: 'sans', spaced: 0.06, label: 'Royal One', hint: 'sneakers and caps', show: 'shoes', wall: 0xc4ccd2, floor: 0x6d7074, metal: 0x3a3d42, shelf: 0xe6eaee, tints: [0xf2f2f0, 0xd8323a, 0x23262c, 0x2f6fc0, 0xe8b830] },
  { id: 'fossil-mm', text: 'FOSSIL', bg: '#1f1a16', fg: '#f6efe0', face: 'heavy', spaced: 0.1, label: 'Fossil', hint: 'watches in tins', show: 'jewels', wall: 0xc79a66, floor: 0x6a4a32, metal: 0x4a4038, shelf: 0x6a4428, tints: [0x5a3a24, 0xe2d2b4] },
  { id: 'mimi-mango', text: 'mimi mango', bg: '#4a1f5c', fg: '#ffb84a', face: 'script', label: 'Mimi Mango', hint: 'sandals and bright things', show: 'clothes', wall: 0xe6c8a8, floor: 0x8a6a54, metal: 0x5a3a68, tints: [0xf0803a, 0xe8447a, 0x3aa8a0, 0xf4ead8, 0x7a4ab0] },
  { id: 'bikini-bay', text: 'BIKINI BAY', bg: '#0f3f7a', fg: '#ffe25a', face: 'heavy', spaced: 0.04, label: 'Bikini Bay', hint: 'for the pool upstairs', show: 'clothes', wall: 0xaedce0, floor: 0xc0a884, metal: 0x2a5a8a, tints: [0xf04a6a, 0x2ab0c8, 0xf8d23a, 0xf48a3a, 0x3a5ac8] },
];

/** Large grey slates, 3.6 m to a repeat. */
const slate = once(() => {
  const map = tiled(512, 512, (g) => {
    const r = dice(29);
    g.fillStyle = '#5b5c5e';
    g.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 6; row++) {
      let x = -((row * 97) % 170);
      while (x < 512) {
        const w = 128 + ((row * 31 + x) % 3) * 21;
        g.fillStyle = `hsl(${205 + r() * 25}, ${3 + r() * 4}%, ${53 + r() * 11}%)`;
        g.fillRect(x + 1, row * 85.33 + 1, w - 2, 83.3);
        for (let i = 0; i < 16; i++) {
          g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(30,32,36,0.05)';
          g.fillRect(x + r() * w * 0.8, row * 85.33 + r() * 80, 10 + r() * 40, 1 + r() * 4);
        }
        x += w;
      }
    }
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.34, metalness: 0.02 });
});
/** Trowelled plaster in the colour of its house; 4 m to a repeat. */
const plaster = once(() => {
  const map = tiled(512, 512, (g) => {
    const r = dice(61);
    g.fillStyle = '#efebe2';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      const [x, y, w, h] = [r() * 512, r() * 512, 20 + r() * 90, 4 + r() * 16];
      g.fillStyle = r() < 0.5 ? 'rgba(255,253,246,0.12)' : 'rgba(120,100,78,0.05)';
      for (const dx of [0, -512]) for (const dy of [0, -512]) {
        g.beginPath();
        g.ellipse(x + dx, y + dy, w, h, (r() - 0.5) * 0.7, 0, PI * 2);
        g.fill();
      }
    }
  });
  return new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.92, emissive: 0x3a2a1c, emissiveMap: map });
});
const lakeLook = once(() => new THREE.MeshStandardMaterial({ color: 0x0c2f5e, roughness: 0.08, metalness: 0.1, emissive: 0x0a3a86, emissiveIntensity: 0.55 }));

/** A flat piece whose picture repeats every `metres`. */
export function sheetOf(w: number, h: number, metres: number, x = 0, y = 0): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, h);
  const [p, uv] = [g.getAttribute('position'), g.getAttribute('uv')];
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + x) / metres, (p.getY(i) + y) / metres);
  return g;
}

/** A ball of leaves in one green, with its small leaves standing out; `flower`: the colour of the blossoms among them. */
export function leaves(k: Kit, x: number, y: number, z: number, r: number, seed: number, c: number, count = 150, flower?: number): void {
  const m = vcDouble(0.85);
  const green = new THREE.Color(c);
  const bright = new THREE.Color(flower ?? c);
  for (const [g, shade] of [[leafBlob(seed).scale(0.92, 0.92, 0.92), 0.55], [leafCoat(seed, count, 1.5), 1]] as const) {
    const n = g.getAttribute('position').count;
    const had = g.getAttribute('color') as THREE.BufferAttribute | undefined;
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      const col = had && flower !== undefined && Math.floor(i / 12) % 5 < 2 ? bright : green; // (twelve corners to a leaf)
      const lit = shade * (0.8 + 0.25 * g.getAttribute('normal').getY(i)) * (had ? 0.55 + 0.45 * had.getY(i) : 1);
      out.push(col.r * lit, col.g * lit, col.b * lit);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(out, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
    k.painted(g.scale(r, r, r), m, x, y, z);
  }
}

/** A square stone box with earth in it; his height to jump on. */
export function planter(b: WorldBuilder, k: Kit, x: number, z: number, side: number, c: number): void {
  const m = vcMat(0.75);
  k.box(m, c, x, 0.3, z, side, 0.6, side);
  k.box(m, new THREE.Color(c).multiplyScalar(1.12).getHex(), x, 0.62, z, side + 0.12, 0.1, side + 0.12);
  k.box(m, 0x3a2c20, x, 0.665, z, side - 0.14, 0.02, side - 0.14);
  b.collider(x - side / 2 - 0.05, x + side / 2 + 0.05, z - side / 2 - 0.05, z + side / 2 + 0.05, 0, 0.67, true);
}

/** A bench of wooden slats on iron feet that he can sit on. */
export function slatBench(b: WorldBuilder, k: Kit, x: number, z: number, yaw: number): void {
  const along = Math.abs(Math.sin(yaw)) > 0.5;
  k.at(x, 0, z, yaw, () => {
    for (let i = 0; i < 5; i++) k.box(vcMat(0.6), i % 2 ? 0x8a5c36 : 0x7d5230, 0, 0.435, -0.24 + i * 0.12, 1.9, 0.045, 0.1);
    for (const s of [-1, 1]) {
      k.box(vcMat(0.45, 0.6), 0x2a2b2e, s * 0.75, 0.385, 0, 0.06, 0.05, 0.54);
      for (const u of [-0.2, 0.2]) k.box(vcMat(0.45, 0.6), 0x2a2b2e, s * 0.75, 0.19, u, 0.05, 0.38, 0.05);
    }
  });
  const [w, d] = along ? [0.3, 0.95] : [0.95, 0.3];
  b.collider(x - w, x + w, z - d, z + d, 0, 0.46);
  b.seat({ kind: 'bench', x, y: 0, z, h: 0.46, yaw });
}

/** An open shop in the kit's frame (its middle at the wall, +z out), w wide: the lit room, the door or counter, the name over it. The caller has the wall above. */
export function openShop(b: WorldBuilder, win: ShopWindows, sheet: PlateSheet, plate: number, s: MallShop, w: number, deep: number, signLit: THREE.Material): void {
  const { k } = win;
  const frame = vcMat(0.4, 0.45);
  const [half, top] = [w / 2 - 0.05, 3.3];
  const counter = s.show === 'counter' || s.show === 'tickets';
  win.room(-half, half, 0.04, top, deep, s);
  win.dress(s, -half, half, counter ? 0.04 : 0.18, top, deep, counter ? 0 : 0.9);
  for (const e of [-1, 1]) k.box(frame, s.metal, e * half, top / 2, 0.02, 0.1, top, 0.14);
  if (!counter) {
    for (const e of [-1, 1]) {
      k.box(frame, s.metal, (e * (half + 0.9)) / 2, 0.09, 0, half - 0.9, 0.18, 0.12);
      win.pane(e < 0 ? -half : 0.94, e < 0 ? -0.94 : half, 0.18, top);
      for (let x = 0.94 + (half - 0.94) / 2; x < half - 0.3; x += 2.2) k.box(frame, s.metal, e * x, top / 2, 0, 0.05, top, 0.08);
    }
    win.doors(0, 0.9, 2.45, s.metal, -0.05);
    win.pane(-0.9, 0.9, 2.5, top);
  }
  // the name on its board
  k.box(vcMat(0.45), new THREE.Color(s.bg).getHex(), 0, 3.78, 0.06, w + 0.1, 0.92, 0.22);
  k.quad(glowMat(), boardColor(s), 0, 3.78, 0.172, w + 0.1, 0.92);
  k.box(frame, s.metal, 0, 3.31, 0.1, w + 0.12, 0.05, 0.22);
  k.box(frame, s.metal, 0, 4.25, 0.1, w + 0.12, 0.05, 0.22);
  const wide = Math.min(4.3, w - 0.7);
  k.add(sheet.face(plate, wide, (wide * 96) / 512), signLit, 0xffffff, 0, 3.78, 0.178);
  k.painted(shine(w * 0.86, 2.7, 0x40342a), additiveMat(), 0, 0.045, 0.05);

  const at = k.world(0, 0, 0);
  const out = k.world(0, 0, 1).sub(at);
  usableDoor(at.x, at.z, out.x, out.z, 0, 1.5, 2); // served from the walk with [F]
  b.shopSpots.push({ kind: 'store', position: k.world(0, 0, 1.3), radius: 2.6, label: s.label, catalog: s.id, hint: s.hint });
}

interface House {
  x0: number;
  x1: number;
  h: number;
  tone: number;
  /** Upstairs windows, and whether they have blue shutters or an iron balcony. */
  n: number;
  dress: 'shutters' | 'balcony' | 'plain';
  crown: 'merlons' | 'tiles' | 'steps';
}

/** A house's front above its shop (or down to the floor), in the kit's frame. */
function house(k: Kit, t: House, foot: number, seed: number): void {
  const wall = plaster();
  const stone = vcMat(0.85);
  const iron = vcMat(0.45, 0.6);
  const [w, x] = [t.x1 - t.x0, (t.x0 + t.x1) / 2];
  const pale = new THREE.Color(t.tone).lerp(new THREE.Color(0xffffff), 0.35).getHex();
  k.add(sheetOf(w, t.h - foot, 4, seed * 3.7), wall, t.tone, x, (t.h + foot) / 2, 0);
  for (const s of [0, 1]) k.box(stone, t.tone, s ? t.x1 : t.x0, (t.h + foot) / 2, -0.28, 0.02, t.h - foot, 0.56); // where a neighbour is lower
  for (let i = 0; i < t.n; i++) {
    const u = t.x0 + (w * (i + 0.5)) / t.n;
    k.painted(archGlass().clone(), glowMat(), u, 0, 0.015);
    k.add(archStone().clone(), stone, pale, u, 0, 0);
    for (const y of [5.6, ARCH.spring]) k.box(stone, 0x4a3524, u, y, 0.04, ARCH.half * 2, 0.05, 0.05);
    k.box(stone, 0x4a3524, u, 5.95, 0.04, 0.05, 1.9, 0.05);
    k.box(stone, pale, u, 4.93, 0.16, 1.9, 0.1, 0.3);
    if (t.dress === 'shutters')
      for (const s of [-1, 1]) {
        const at = u + s * (ARCH.half + 0.36);
        k.box(vcMat(0.7), 0x27506e, at, 5.78, 0.08, 0.46, 1.62, 0.06);
        for (let q = 0; q < 9; q++) k.box(vcMat(0.7), 0x3a6c8e, at, 5.1 + q * 0.17, 0.12, 0.36, 0.1, 0.03, 0, 0.5);
      }
    if (t.dress === 'balcony') {
      const [bw, out] = [2.3, 0.62];
      k.box(stone, pale, u, 4.82, out / 2, bw, 0.14, out);
      for (const s of [-1, 1]) k.box(stone, pale, u + s * 0.85, 4.62, 0.18, 0.16, 0.3, 0.36);
      for (let q = 0; q <= 14; q++) k.cyl(iron, 0x17181a, u - bw / 2 + 0.05 + (q * (bw - 0.1)) / 14, 5.32, out - 0.05, 0.011, 0.011, 0.86, 5);
      for (const y of [4.95, 5.55, 5.75]) k.box(iron, 0x17181a, u, y, out - 0.05, bw - 0.06, 0.028, 0.028);
      for (const s of [-1, 1]) for (const y of [4.95, 5.55, 5.75]) k.box(iron, 0x17181a, u + s * (bw / 2 - 0.05), y, out / 2, 0.028, 0.028, out - 0.08);
      k.box(vcMat(0.8), 0x9a5232, u + 0.5, 5.02, out - 0.22, 0.8, 0.2, 0.22);
      for (let q = 0; q < 3; q++) leaves(k, u + 0.24 + q * 0.26, 5.22, out - 0.2, 0.2, seed + q + i, 0x4a7a38, 40, 0xd0486a);
    } else if (t.dress === 'plain') {
      k.box(vcMat(0.8), 0x9a5232, u, 5.06, 0.2, 1.1, 0.18, 0.2);
      for (let q = 0; q < 4; q++) leaves(k, u - 0.42 + q * 0.28, 5.24, 0.22, 0.18, seed + q + i * 5, 0x4a7a38, 36, 0xe89a40);
    }
  }
  // the top: a moulding, and what the house has for a crown
  k.box(stone, pale, x, t.h - 0.5, 0.07, w, 0.16, 0.16);
  if (t.crown === 'merlons') {
    const n = Math.round(w / 0.86);
    for (let i = 0; i < n; i++) {
      const u = t.x0 + (w * (i + 0.5)) / n;
      for (const [q, ww] of [[0, 0.56], [1, 0.36], [2, 0.16]]) k.box(stone, t.tone, u, t.h + 0.12 + q * 0.2, -0.14, ww, 0.24, 0.28);
    }
  } else if (t.crown === 'tiles') {
    const n = Math.round(w / 0.24);
    k.box(stone, 0x7a3f26, x, t.h + 0.02, 0.1, w + 0.1, 0.05, 0.7, 0, 0.35);
    for (let i = 0; i < n; i++) k.add(new THREE.CylinderGeometry(0.085, 0.085, 0.76, 6, 1, true, 0, PI).rotateZ(PI / 2).rotateY(PI / 2), stone, i % 3 ? 0xa85a36 : 0x96492c, t.x0 + (w * (i + 0.5)) / n, t.h + 0.05, 0.1, 0, 0.35);
  } else {
    k.box(stone, t.tone, x, t.h + 0.2, -0.14, w * 0.62, 0.4, 0.28);
    k.box(stone, t.tone, x, t.h + 0.55, -0.14, w * 0.34, 0.3, 0.28);
    for (const s of [-1, 1]) k.add(new THREE.SphereGeometry(0.17, 10, 8), stone, pale, x + s * (w / 2 - 0.2), t.h + 0.16, -0.14);
  }
}

/** An iron lantern on a bracket. */
function lantern(k: Kit, x: number, y: number): void {
  const iron = vcMat(0.45, 0.6);
  k.box(iron, 0x17181a, x, y + 0.36, 0.22, 0.03, 0.03, 0.44);
  k.cyl(iron, 0x17181a, x, y + 0.26, 0.4, 0.02, 0.14, 0.14, 6);
  k.cyl(glowMat(), 0xf0a648, x, y, 0.4, 0.12, 0.09, 0.36, 6);
  k.cyl(iron, 0x17181a, x, y - 0.2, 0.4, 0.1, 0.04, 0.05, 6);
}

/** Three blind arches with a carved screen in each and a tiled bench before them, under the mall's name: the court's far end. */
function farEnd(k: Kit, sheet: PlateSheet, name: number, signLit: THREE.Material): void {
  const wall = plaster();
  const stone = vcMat(0.85);
  const tone = 0xb0664a; // a red tower between two pale walls
  k.add(sheetOf(20, 7.4, 4), wall, 0xe6d3b4, 0, 3.7, 0);
  k.add(sheetOf(7.4, 9.2, 4), wall, tone, 0, 4.6, 0.3);
  for (const s of [-1, 1]) k.box(stone, tone, s * 3.7, 4.6, 0.15, 0.02, 9.2, 0.3);
  for (let i = 0; i < 9; i++) for (const [q, ww] of [[0, 0.56], [1, 0.36]]) k.box(stone, tone, -3.44 + i * 0.86, 9.3 + q * 0.2, 0.16, ww, 0.24, 0.28);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) for (const [q, ww] of [[0, 0.56], [1, 0.36], [2, 0.16]]) k.box(stone, 0xe6d3b4, s * (4.2 + i * 0.86), 7.5 + q * 0.2, -0.14, ww, 0.24, 0.28);
  // the screens: stars of wood before a warm light
  const screen = (x: number, z: number, half: number, foot: number, spring: number) => {
    const g = new THREE.ShapeGeometry(archShape(half, foot, spring), 12);
    k.add(g, glowMat(), 0x8a5a26, x, 0, z + 0.015);
    const m = vcMat(0.7);
    const [n, up] = [Math.round((half * 2) / 0.34), Math.round((spring + half - foot) / 0.34)];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < up; j++) {
        const [u, y] = [((i + 0.5) / n - 0.5) * half * 2, foot + ((j + 0.5) * (spring + half - foot)) / up];
        if (y > spring && Math.hypot(u, y - spring) > half - 0.1) continue;
        for (const a of [PI / 4, -PI / 4]) k.add(new THREE.BoxGeometry(0.46, 0.05, 0.04).rotateZ(a), m, 0x5a3820, x + u, y, z + 0.05);
      }
    const rim = archShape(half + 0.22, foot, spring);
    rim.holes.push(new THREE.Path().moveTo(-half, foot).lineTo(-half, spring).absarc(0, spring, half, PI, 0, true).lineTo(half, foot).lineTo(-half, foot));
    k.add(new THREE.ExtrudeGeometry(rim, { depth: 0.16, bevelEnabled: false, curveSegments: 10 }), stone, 0xf0e2c8, x, 0, z);
    k.box(stone, 0xf0e2c8, x, foot - 0.08, z + 0.16, half * 2 + 0.7, 0.16, 0.36);
  };
  screen(0, 0.3, 1.5, 0.8, 3.1);
  for (const s of [-1, 1]) screen(s * 6.4, 0, 1.25, 0.8, 2.9);
  for (const s of [-1.7, 0, 1.7]) {
    k.painted(archGlass().clone().translate(0, 1.55, 0), glowMat(), s, 0, 0.315);
    k.add(archStone().clone().translate(0, 1.55, 0), stone, 0xd08a68, s, 0, 0.3);
  }
  for (const s of [-1, 1]) lantern(k, s * 4.4, 3.2);
  k.box(vcMat(0.45), 0xb9b4a8, 0, 5.62, 0.36, 5.9, 1.24, 0.14);
  k.add(sheet.face(name, 5.6, 1.05), signLit, 0xffffff, 0, 5.62, 0.436);
}

/** Builds the court: `g` is the mall's gated group, `win` its shop windows, `signs` where the court's plates begin, `name` the mall's own plate. */
export function court(b: WorldBuilder, g: THREE.Object3D, win: ShopWindows, sheet: PlateSheet, signs: number, name: number, signLit: THREE.Material, standing: Person[]): (dt: number, t: number) => void {
  const { k } = win;
  const { x0, x1, z0, z1, h } = COURT;
  const cx = (x0 + x1) / 2;
  // solids: the four walls, and the houses' fronts a step in from them
  const solid = (a0: number, a1: number, c0: number, c1: number, y0 = 0) => b.collider(a0, a1, c0, c1, y0, h, true);
  solid(x0, x1, z0 - 0.35, z0 + IN);
  solid(x0, x1, z1 - IN, z1 + 0.35);
  solid(x1 - 0.35, x1 + 0.35, z0 - 0.35, z1 + 0.35);
  solid(x0, x0 + 0.35, z0, 509);
  solid(x0, x0 + 0.35, 519, z1);
  solid(x0, x0 + 0.35, 509, 519, 6.6);
  b.collider(x0 - 0.2, x1 + 0.35, z0 - 0.35, z1 + 0.35, h, h + 0.3, true);

  // the sky: a flat ceiling with its edges brought down behind the houses
  const sky = (skyLook ??= mallSky(0.33));
  k.add(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(PI / 2), sky, 0xffffff, cx, h - 0.02, 514);
  for (const [x, z, w, ry] of [[cx, z0 + 0.03, x1 - x0, 0], [cx, z1 - 0.03, x1 - x0, PI], [x1 - 0.03, 514, z1 - z0, -PI / 2], [x0 + 0.03, 514, z1 - z0, PI / 2]] as const) {
    const low = x < x0 + 1 ? 7.4 : 5.4; // (the walk opens under the west one)
    k.add(new THREE.PlaneGeometry(w, h - low), sky, 0xffffff, x, (h + low) / 2, z, ry);
  }
  k.add(sheetOf(x1 - x0, z1 - z0, 3.6), slate(), 0xffffff, cx, 0.03, 514, 0, -PI / 2);

  // the houses: a narrow one and two over shops to a side
  const north: House[] = [
    { x0: -10.5, x1: -7, h: 8.5, tone: 0xd9bd94, n: 1, dress: 'shutters', crown: 'steps' },
    { x0: -7, x1: 1.4, h: 7.7, tone: 0xeadcc4, n: 3, dress: 'balcony', crown: 'merlons' },
    { x0: 1.4, x1: 9.8, h: 8.15, tone: 0xddc3a0, n: 3, dress: 'plain', crown: 'tiles' },
    { x0: 9.8, x1: 10.5, h: 7.4, tone: 0xe6d3b4, n: 0, dress: 'plain', crown: 'merlons' },
  ];
  const south: House[] = [
    { x0: -10.5, x1: -9.8, h: 7.4, tone: 0xe6d3b4, n: 0, dress: 'plain', crown: 'merlons' },
    { x0: -9.8, x1: -1.4, h: 8.4, tone: 0xd8d3c8, n: 3, dress: 'shutters', crown: 'merlons' },
    { x0: -1.4, x1: 7, h: 7.7, tone: 0xd98e66, n: 3, dress: 'balcony', crown: 'tiles' },
    { x0: 7, x1: 10.5, h: 8.7, tone: 0xeadcc4, n: 1, dress: 'plain', crown: 'steps' },
  ];
  let shop = 0;
  for (const [row, z, ry] of [[north, z0 + IN, 0], [south, z1 - IN, PI]] as const)
    k.at(cx, 0, z, ry, () => {
      for (const [i, t] of row.entries()) {
        const open = t.x1 - t.x0 > 5;
        house(k, t, open ? 4.2 : 0, i + (ry ? 9 : 2));
        const mid = (t.x0 + t.x1) / 2;
        if (open) {
          const n = shop++;
          for (const e of [t.x0 + 0.06, t.x1 - 0.06]) k.box(vcMat(0.85), t.tone, e, 2.15, 0.02, 0.34, 4.3, 0.24);
          k.at(mid, 0, 0, 0, () => openShop(b, win, sheet, signs + n, COURT_SHOPS[n], t.x1 - t.x0 - 0.3, IN - 0.06, signLit));
          lantern(k, t.x0 + 0.06, 3.0);
        } else if (t.n) {
          // no door here: a tiled niche with a vase
          k.add(new THREE.ShapeGeometry(archShape(0.8, 0.9, 2.3), 10), vcMat(0.35), 0x2a6f86, mid, 0, 0.012);
          for (let q = 0; q < 6; q++) for (let r = 0; r < 4; r++) if ((q + r) % 2) k.add(new THREE.CircleGeometry(0.13, 4), vcMat(0.35), r % 2 ? 0xe2b04a : 0xf0e6d0, mid - 0.5 + r * 0.33, 1.15 + q * 0.27, 0.02);
          k.box(vcMat(0.85), 0xf0e2c8, mid, 0.84, 0.18, 2, 0.12, 0.42);
          k.add(new THREE.LatheGeometry([[0.1, 0], [0.12, 0.03], [0.2, 0.22], [0.17, 0.42], [0.08, 0.52], [0.12, 0.6]].map(([r, y]) => new THREE.Vector2(r, y)), 14), vcMat(0.4), 0xa8502e, mid, 0.9, 0.2);
          leaves(k, mid, 1.7, 0.2, 0.3, i + 40, 0x4a7a38, 90);
          lantern(k, t.x0 + 0.6, 3.4);
        }
      }
    });
  k.at(x1 - 0.42, 0, 514, -PI / 2, () => farEnd(k, sheet, name, signLit));
  // the wall over the way back into the walk, and either side of it
  k.at(x0 + 0.36, 0, 514, PI / 2, () => {
    k.add(sheetOf(10, 1.2, 4), plaster(), 0xe6d3b4, 0, 7.1, 0);
    for (const s of [-1, 1]) k.add(sheetOf(5, 7.7, 4), plaster(), 0xd9bd94, s * 7.5, 3.85, 0);
    for (let i = 0; i < 23; i++) for (const [q, ww] of [[0, 0.56], [1, 0.36], [2, 0.16]]) k.box(vcMat(0.85), 0xe6d3b4, -9.5 + i * 0.86, 7.75 + q * 0.2, -0.16, ww, 0.24, 0.28);
    k.box(vcMat(0.85), 0x5b4630, 0, 6.42, 0.1, 10.4, 0.3, 0.3);
    for (const s of [-1, 1]) {
      k.painted(archGlass().clone(), glowMat(), s * 7.5, 0, 0.015);
      k.add(archStone().clone(), vcMat(0.85), 0xf0e2c8, s * 7.5, 0, 0);
      for (const y of [5.6, ARCH.spring]) k.box(vcMat(0.85), 0x4a3524, s * 7.5, y, 0.04, ARCH.half * 2, 0.05, 0.05);
      k.box(vcMat(0.85), 0x4a3524, s * 7.5, 5.95, 0.04, 0.05, 1.9, 0.05);
      for (const e of [-1, 1]) k.box(vcMat(0.7), 0x27506e, s * 7.5 + e * (ARCH.half + 0.36), 5.78, 0.08, 0.46, 1.62, 0.06);
      k.box(vcMat(0.85), 0xb0664a, s * 7.5, 0.5, 0.03, 5, 1, 0.06);
      k.box(vcMat(0.85), 0xf0e2c8, s * 7.5, 1.03, 0.05, 5, 0.08, 0.1);
    }
    for (const s of [-1, 1]) lantern(k, s * 5.6, 3.6);
  });

  lake(b, g, k);

  // strings of lamps from house to house
  const bulb = new THREE.OctahedronGeometry(0.055, 0);
  for (const [ax, bx, y] of [[70.5, 73.5, 7.1], [77.5, 76, 7.3], [83.5, 80.5, 7]] as const) {
    const at = (u: number) => new THREE.Vector3(ax + (bx - ax) * u, y - Math.sin(PI * u) * 1.15, z0 + IN + (z1 - z0 - 2 * IN) * u);
    k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => at(i / 8))), 24, 0.012, 4), vcMat(0.8), 0x1a1a1c);
    for (let i = 1; i < 26; i++) {
      const p = at(i / 26);
      const g2 = bulb.clone();
      if (!g2.index) g2.setIndex(Array.from({ length: g2.getAttribute('position').count }, (_, n) => n));
      k.add(g2, glowMat(), 0xffd896, p.x, p.y - 0.09, p.z);
    }
  }

  // four palms with flowers at their feet, and the benches
  const trees = new Merger();
  for (const [i, [x, z]] of ([[69, 507.9], [69, 520.1], [84.6, 508.2], [84.6, 519.8]] as const).entries()) {
    planter(b, k, x, z, 1.3, 0xb99a72);
    palmInto(trees, x, z, 5 + (i % 2) * 0.5, i * 5 + 3, 0.62);
    for (let q = 0; q < 5; q++) leaves(k, x + Math.cos(q * 1.257 + i) * 0.4, 0.8, z + Math.sin(q * 1.257 + i) * 0.4, 0.27, q + i * 7, [0x4a7a38, 0x3f6d34, 0x557f3a][q % 3], 60, [0xd8486e, 0xf0b040, 0xf2ece0][(q + i) % 3]);
  }
  trees.flush(b);
  slatBench(b, k, 77, 507.4, 0);
  slatBench(b, k, 77, 520.6, PI);
  slatBench(b, k, 85.3, 514, -PI / 2);

  const at = (x: number, z: number, tx: number, tz: number, shirt: number): void => void standing.push({ x, z, rot: Math.atan2(tx - x, tz - z), shirt });
  at(73.2, 509.4, 77, 514, 0xf2f2f2);
  at(74.1, 509.1, 77, 514, 0xd83a3a);
  at(80.9, 509.5, 77, 514, 0x2a5ad8);
  at(79.6, 518.9, 77, 514, 0x3ab8c8);
  at(78.7, 519.1, 77, 514, 0xe8a02a);
  at(74.4, 518.8, 77, 514, 0x8a3ad8);
  at(75.3, 506.5, 74.8, 505, 0x2a9a5a);
  at(70.8, 521.3, 71.4, 523, 0x1a1a1a);
  at(81.5, 521.4, 81, 523, 0xd86aa8);
  at(82.2, 506.7, 81.8, 505, 0x5a6a3a);

  return storm(b, g, sky);
}
let skyLook: THREE.ShaderMaterial | null = null;

/** Where the lake's shore is at angle a. */
const shore = (a: number, more = 0): [number, number] => {
  const r = 1 + 0.05 * Math.cos(3 * a + 0.6) + 0.035 * Math.sin(5 * a);
  return [LAKE.x + Math.cos(a) * (LAKE.rx * r + more), LAKE.z + Math.sin(a) * (LAKE.rz * r + more)];
};

/** The lake: dark blue water with lamps under it, boulders on its north and west, a wooden edge with posts and rope on its south and east. */
function lake(b: WorldBuilder, g: THREE.Object3D, k: Kit): void {
  const N = 56;
  const disc = new THREE.CircleGeometry(1, N);
  const p = disc.getAttribute('position');
  for (let i = 1; i < p.count; i++) {
    const [x, z] = shore(-((i - 1) / N) * 2 * PI);
    p.setXYZ(i, x - LAKE.x, -(z - LAKE.z), 0);
  }
  const water = lakeLook();
  const pool = new THREE.Mesh(disc.rotateX(-PI / 2), water);
  pool.position.set(LAKE.x, SURFACE, LAKE.z);
  g.add(pool);
  if (!water.userData.waves) {
    water.userData.waves = true;
    const r = MIRACLE_SHOPS.turn.rect({ minX: LAKE.x - LAKE.rx, maxX: LAKE.x + LAKE.rx, minZ: LAKE.z - LAKE.rz, maxZ: LAKE.z + LAKE.rz });
    addWater(b, water, { rect: [r.minX, r.maxX, r.minZ, r.maxZ], calm: 0.55 });
  }
  // solid in strips across, the rim with it
  for (let i = -4; i <= 4; i++) {
    const w = (LAKE.rx + 0.55) * Math.sqrt(Math.max(0, 1 - (Math.max(0, Math.abs(i) - 0.5) * 0.86 / (LAKE.rz + 0.55)) ** 2));
    b.collider(LAKE.x - w, LAKE.x + w, LAKE.z + i * 0.86 - 0.43, LAKE.z + i * 0.86 + 0.43, 0, 0.7, true);
  }

  // the edge: a kerb of stone all round, boards along the south and east
  const kerb = (a0: number, a1: number, seg: number, r0: number, r1: number, y: number, c: (i: number) => number, m: THREE.Material) => {
    for (let i = 0; i < seg; i++) {
      const [a, e] = [a0 + ((a1 - a0) * i) / seg, a0 + ((a1 - a0) * (i + 0.94)) / seg];
      const at = [shore(a, r0), shore(a, r1), shore(e, r1), shore(e, r0)];
      const s = new THREE.BufferGeometry();
      const v: number[] = [];
      const face = (q: [number, number, number][]) => { for (const n of [0, 1, 2, 0, 2, 3]) v.push(...q[n]); };
      const T = at.map(([x, z]) => [x, y, z] as [number, number, number]);
      const B = at.map(([x, z]) => [x, 0, z] as [number, number, number]);
      face([T[0], T[3], T[2], T[1]]);
      for (let n = 0; n < 4; n++) face([T[n], T[(n + 1) % 4], B[(n + 1) % 4], B[n]]);
      s.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      s.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2));
      s.setIndex(Array.from({ length: v.length / 3 }, (_, n) => n));
      s.computeVertexNormals();
      k.add(s, m, c(i));
    }
  };
  const grain = dice(15);
  kerb(PI * 0.97, PI * 1.98, 26, -0.12, 0.5, 0.36, () => [0x8a8078, 0x7a716a, 0x968b80][Math.floor(grain() * 3)], vcMat(0.9));
  kerb(-0.06, PI * 0.97, 46, -0.18, 0.62, 0.4, () => [0x8a5a36, 0x7a4d2c, 0x95643e][Math.floor(grain() * 3)], vcMat(0.65));

  const rock = vcMat(0.92);
  const pile: [number, number, number, number, number][] = [];
  for (let i = 0; i < 15; i++) {
    const a = PI * (1.0 + (i / 14) * 0.96);
    const big = 0.42 + grain() * 0.42 + (i < 5 ? 0.22 : 0);
    pile.push([a, 0.28 + grain() * 0.1, big, big * (0.55 + grain() * 0.3), big * (0.65 + grain() * 0.25)]);
  }
  pile.push([PI * 1.06, 0.55, 0.95, 0.62, 0.8], [PI * 1.2, 0.5, 1.0, 0.72, 0.62]);
  for (const [i, [a, more, sx, sy, sz]] of pile.entries()) {
    const [x, z] = shore(a, more);
    k.painted(boulder(i * 3.1 + 2, sx, sy, sz, 0x4c3a2c, 0xc4ab8e, sx > 0.6 ? 9 : 6), rock, x, sy * 0.52, z, grain() * 6);
  }
  // two stones out in the water
  for (const [x, z, r] of [[75.2, 512.9, 0.4], [79.6, 513.2, 0.32]]) k.painted(boulder(r * 50, r * 1.3, r * 0.7, r, 0x3e3026, 0x9a8468), rock, x, SURFACE, z);

  // posts of old piling with a rope slung from one to the next
  const wood = vcMat(0.85);
  const posts: THREE.Vector3[] = [];
  for (let i = 0; i <= 9; i++) {
    const a = -0.02 + (PI * 0.96 * i) / 9;
    const [x, z] = shore(a, 0.4);
    const tall = 0.98 + (i % 3) * 0.09;
    k.cyl(wood, 0x6f5238, x, tall / 2, z, 0.135, 0.15, tall, 10);
    k.cyl(wood, 0xa88a62, x, tall + 0.005, z, 0.125, 0.135, 0.015, 10);
    for (const y of [0.7, 0.75]) k.add(new THREE.TorusGeometry(0.155, 0.026, 5, 12).rotateX(PI / 2), wood, 0xc9a468, x, y, z);
    posts.push(new THREE.Vector3(x, 0.73, z));
  }
  for (let i = 0; i + 1 < posts.length; i++) {
    const [a, e] = [posts[i], posts[i + 1]];
    const mid = a.clone().lerp(e, 0.5).setY(0.52);
    k.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, e), 10, 0.024, 5), wood, 0xc9a468);
  }

  // lamps under the water, and a small spring over the stones
  const wet = new Merge();
  for (const [x, z, r] of [[73.6, 513.4, 1.2], [76.4, 515.6, 1.4], [79.4, 514.6, 1.3], [80.6, 512.6, 0.9], [77.2, 512.3, 1.1]]) {
    wet.painted(glowPatch(r, r * 0.8, 0x0c4a9c), additiveMat(), x, SURFACE + 0.012, z);
    wet.painted(glowPatch(r * 0.22, r * 0.18, 0x78b8f0), additiveMat(), x, SURFACE + 0.016, z);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * PI;
    const at = (d: number, y: number) => new THREE.Vector3(77.2 + Math.cos(a) * d, y, 514.2 + Math.sin(a) * d * 0.8);
    const path = [at(1.3, SURFACE), at(1.05, 0.95), at(0.78, 1.16), at(0.46, 0.92), at(0.2, SURFACE)];
    wet.painted(fall(path, 0.04, 0.12, new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), 0.9), fallsLook(), 0, 0, 0);
    wet.painted(fall(path, 0.04, 0.12, new THREE.Vector3(0, 1, 0), 0.9), fallsLook(), 0, 0, 0);
  }
  wet.painted(glowPatch(0.6, 0.5, 0x4a6a80), additiveMat(), 77.2, SURFACE + 0.018, 514.2);
  wet.flush(g);
}

/** Every minute and a half: the sky darkens, mist rolls off the water, and it rains into the lake for twenty seconds, with lightning. */
function storm(b: WorldBuilder, g: THREE.Object3D, sky: THREE.ShaderMaterial): (dt: number, t: number) => void {
  const drops: number[] = [];
  for (let i = 0; i < 420; i++) {
    const a = i * 2.39996;
    const r = Math.sqrt((i + 0.5) / 420) * 0.88;
    const y = (i * 0.618034) % 1;
    drops.push(Math.cos(a) * r * LAKE.rx, y, Math.sin(a) * r * LAKE.rz, Math.cos(a) * r * LAKE.rx, y + 0.05, Math.sin(a) * r * LAKE.rz);
  }
  const streaks = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(drops, 3));
  const wet = (rainLook ??= new THREE.LineBasicMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.55, depthWrite: false }));
  // two copies one above the other slide down and start over: rain without a seam
  const rain = [0, 1].map(() => {
    const l = new THREE.LineSegments(streaks, wet);
    l.scale.y = 9;
    l.position.set(LAKE.x, 0, LAKE.z);
    l.userData.dynamic = true;
    l.visible = false;
    g.add(l);
    return l;
  });
  const haze = (mistLook ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  const mist = [0, 1, 2, 3, 4, 5].map((i) => {
    const m = new THREE.Mesh(glowPatch(2.6, 1.9, i % 2 ? 0x30507a : 0x46546a), haze);
    m.position.set(LAKE.x + Math.cos(i * 2.1) * 2.4, 0.5 + i * 0.13, LAKE.z + Math.sin(i * 2.1) * 1.2);
    m.userData.dynamic = true;
    g.add(m);
    return m;
  });
  let dark = 0;
  return (dt, t) => {
    const at = t % 90;
    const on = at < 20;
    for (const [i, l] of rain.entries()) {
      l.visible = on;
      // over the lake only: what is above the ceiling or under the water is hidden by them
      l.position.y = SURFACE + (((i * 9 - t * 9) % 18) + 18) % 18 - 9;
    }
    dark += ((on || at > 87 ? 1 : 0) - dark) * Math.min(1, dt * 1.2);
    haze.opacity = 0.14 + dark * 0.8;
    for (const [i, m] of mist.entries()) m.position.x = LAKE.x + Math.cos(i * 2.1 + t * 0.12) * 2.4;
    const flash = on && at % 5 < 0.12 ? 2.2 : 1;
    sky.uniforms.uPhase.value = skyPhase(t + 90);
    sky.uniforms.uTime.value = t;
    sky.uniforms.uLight.value = (1 - 0.62 * dark) * flash;
  };
}
let rainLook: THREE.LineBasicMaterial | null = null;
let mistLook: THREE.MeshBasicMaterial | null = null;
