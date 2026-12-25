// The Forum Shops on the true-size map: the Roman street under its painted sky, with a lit window either side of every shop's door, the arched floor and its
// statues over them, the Fountain of the Gods (insideForumFountain.ts), the spiral escalator and the lobby from the Strip. In the old map's numbers, which
// insides.ts turns into the real place: street x -77..-61, hall z -180..-120, cross street to the lobby z -156..-144. The old map keeps its own street
// (src/world/grandCaesars.ts); the shops, their order, the rides, the solids and the packs here are the same ones.
import * as THREE from 'three';
import type { WorldBuilder } from '../world/builder';
import { FORUM_FRONTS } from '../world/forumShopsCatalogs';
import { gated } from '../world/grandInteriors';
import type { Person } from '../world/interiorKit';
import { additiveMat, glowMat, Kit, peopleInGroups, usableDoor, vcMat } from '../world/interiorKit';
import { marbleFigure } from '../world/marble.ts';
import type { Figure } from '../world/marble.ts';
import { mat } from '../world/props';
import { looksUsable } from '../world/usable';
import { vcDouble } from '../world/walkinKit';
import { fountain, fountainRecords, MARBLE, marble, poolLook } from './insideForumFountain.ts';
import type { Plate } from './mallSigns.ts';
import { boardColor, dice, once, plateSheet, SIGN_LIGHT, tiled } from './mallSigns.ts';
import { ARCH, archGlass, archShape, archStone, baluster, boulder, corinthian, fall, fallsLook, glowPatch, mallSky, ring, shine, skyPhase } from './mallStone.ts';
import type { Look } from './mallWindows.ts';
import { ShopWindows } from './mallWindows.ts';

const PI = Math.PI;
const [HX0, HX1, HZ0, HZ1] = [-90, -46, -180, -120];
const [SX0, SX1, CZ0, CZ1] = [-77, -61, -156, -144];
const MID = (SX0 + SX1) / 2;
/** One shop: how wide, the top of its window, and of the arched floor over it. */
const FW = 5.5;
const HALF = 2.26;
const WINDOW = 3.3;
const ROOF = 8.62;

interface Tenant extends Look, Plate {
  /** The metal of its doors and window frames. */
  metal: number;
}
const HOUSE = { spaced: 0.12 } as const;
/** The shops in the old street's order (it says which one stands where); the names are the keys of FORUM_FRONTS. */
const TENANTS: readonly Tenant[] = [
  { text: 'LOUIS VUITTON', bg: '#3a2415', fg: '#f3dfae', face: 'sans', ...HOUSE, show: 'bags', wall: 0xb08a5c, floor: 0x5a3c26, metal: 0xb08d4a, shelf: 0x4a2e1a, tints: [0x7a4a24, 0x5a3418, 0xa8763c, 0xc79a5e, 0x3a2416] },
  { text: 'GUCCI', bg: '#0f0f0f', fg: '#e8c872', spaced: 0.3, show: 'bags', wall: 0x8c7a5c, floor: 0x2c2a26, metal: 0xc49a45, shelf: 0x2a211a, tints: [0x1f5a3a, 0x8a1f24, 0xc9a566, 0x1c1c1c, 0xe6dcc6] },
  { text: 'FENDI', bg: '#17150f', fg: '#f7f3e6', face: 'heavy', spaced: 0.16, show: 'bags', wall: 0xc9b68c, floor: 0x6d5a40, metal: 0xc49a45, shelf: 0x5a4630, tints: [0xe8c23a, 0x7a4a24, 0x2a2622, 0xd8c8a8, 0xb03a3a] },
  { text: 'VERSACE', bg: '#0c0b0a', fg: '#e9c15a', spaced: 0.24, show: 'gowns', wall: 0x2a2624, floor: 0x3a322a, metal: 0xd0a040, shelf: 0xb08a34, tints: [0xc9992e, 0x16151a, 0xa61e2e, 0xe8dcc2, 0x2d2f6a] },
  { text: 'CHRISTIAN AUDIGIER', bg: '#1a0a10', fg: '#ff6a78', face: 'script', show: 'clothes', wall: 0x5a3038, floor: 0x33262a, metal: 0x8a8d92, tints: [0xd8324a, 0x22242c, 0x2f8fc0, 0xe8b830, 0xf0ece4] },
  { text: 'APPLE', bg: '#c9ced3', fg: '#1d1f22', face: 'sans', spaced: 0.1, show: 'phones', wall: 0xd9dcdf, floor: 0xa9a49a, metal: 0xc4c9ce, tints: [0xffffff] },
  { text: 'DONALD J PLINER', bg: '#2a1f1a', fg: '#f1e4cf', ...HOUSE, show: 'shoes', wall: 0xb79a78, floor: 0x6a4f3a, metal: 0x8f7a5a, shelf: 0x5a4030, tints: [0x5a3420, 0x1d1b1c, 0xc9a24a, 0x9a3a30, 0xd8c8b0] },
  { text: '7 FOR ALL MANKIND', bg: '#1f2a3a', fg: '#f4f1ea', face: 'sans', ...HOUSE, show: 'clothes', wall: 0x8a92a0, floor: 0x5a5148, metal: 0x4a4e55, tints: [0x2d4a78, 0x4a6a98, 0x1f2f4c, 0xe8e4da, 0x7a8fae] },
  { text: 'THE CHEESECAKE FACTORY', bg: '#4a1712', fg: '#f5d58c', show: 'dining', wall: 0xb8854c, floor: 0x6a3a24, metal: 0xb08a3a, shelf: 0x4a2414, tints: [0xf4e2b8, 0xc8433a, 0x7a3a1c] },
  { text: 'MEPHISTO', bg: '#0f2a4a', fg: '#ffffff', face: 'sans', ...HOUSE, show: 'shoes', wall: 0xc4bba8, floor: 0x7a6a56, metal: 0x9aa0a6, shelf: 0xe8e2d6, tints: [0x6a4a30, 0x2a2a2c, 0xb09068, 0x44546a, 0xd9d2c4] },
  { text: 'LA MARTINA', bg: '#12233c', fg: '#e9d9a8', ...HOUSE, show: 'clothes', wall: 0x9c8866, floor: 0x5c4230, metal: 0xa88a4a, tints: [0x1c2f5a, 0xb02a34, 0xf2efe6, 0x2f6a4a, 0xd8b04a] },
  { text: 'CASA FUENTE', bg: '#2a140c', fg: '#e8bd6a', show: 'dining', wall: 0x8a5a32, floor: 0x4a2c1c, metal: 0x9a7438, shelf: 0x3a1e10, tints: [0x8a5a2c, 0x6a3a1c] },
  { text: 'LONGCHAMP', bg: '#f0ece2', fg: '#7a1f2a', spaced: 0.14, show: 'bags', wall: 0xd8cdb8, floor: 0x9a866c, metal: 0xb0a48c, shelf: 0xf0eadc, tints: [0x7a1f2a, 0x1f3a5a, 0xc47a34, 0x2a2a2a, 0x4a6a4a] },
  { text: 'CUSTO BARCELONA', bg: '#e8542a', fg: '#fff6e6', face: 'heavy', show: 'clothes', wall: 0xd9b48a, floor: 0x7a5a44, metal: 0x5a5a5e, tints: [0xf0702a, 0x2aa0a8, 0xe03a78, 0xf0c030, 0x6a3a9a] },
  { text: 'CAROLINA HERRERA', bg: '#8a1420', fg: '#fbf1e2', spaced: 0.1, show: 'gowns', wall: 0xc9a98a, floor: 0x7a5844, metal: 0xb89048, shelf: 0x8a1420, tints: [0xb01c2c, 0xf1ebe0, 0x1c1b20, 0xe0a8a8, 0x2a3a5a] },
  { text: 'CHROME HEARTS', bg: '#0b0b0c', fg: '#d9dce0', show: 'jewels', wall: 0x4a4440, floor: 0x2c2826, metal: 0xb9bdc2, shelf: 0x1e1a18, tints: [0x1c1a1c, 0x2a2628] },
  { text: 'COACH', bg: '#3c2114', fg: '#f7ead0', spaced: 0.2, show: 'bags', wall: 0xc8a87c, floor: 0x6d4a32, metal: 0xa8803c, shelf: 0x5a3a26, tints: [0xa8602c, 0x6a3a1c, 0x1f1d1c, 0xe0c79a, 0x9a2f34] },
  { text: 'BROOKS BROTHERS', bg: '#14213a', fg: '#e8cf8e', ...HOUSE, show: 'clothes', wall: 0x8a6a48, floor: 0x4c3424, metal: 0xa88a4a, tints: [0x1f2a44, 0x8fa6c4, 0xf2f0ea, 0x5a2430, 0x6a6a6e] },
  { text: 'SUSHI ROKU', bg: '#1d1512', fg: '#f0e6d2', face: 'sans', spaced: 0.22, show: 'dining', wall: 0x8a6a4a, floor: 0x3a2a20, metal: 0x4a3a2e, shelf: 0x2a1c14, tints: [0xf08a5a, 0xf4f0e6, 0xb8304a] },
  { text: 'KATE SPADE', bg: '#101010', fg: '#ffffff', face: 'sans', spaced: 0.06, show: 'bags', wall: 0xf0c8cc, floor: 0xb0989a, metal: 0xd4a94a, shelf: 0xfaf4ee, tints: [0xe8447a, 0x2a9a6a, 0x1c1c1c, 0xf0c83a, 0x3a7ac8] },
  { text: 'TRUE FOOD KITCHEN', bg: '#3c5a2a', fg: '#f8f4e2', face: 'sans', ...HOUSE, show: 'dining', wall: 0xc4bb94, floor: 0x8a7656, metal: 0x6a7a4a, shelf: 0x9a7a4c, tints: [0x6aa23a, 0xe89a3a, 0xc8402a] },
  { text: 'BUCHERER', bg: '#0f3326', fg: '#ecd9a0', spaced: 0.16, show: 'jewels', wall: 0x9a7f58, floor: 0x4a3626, metal: 0xb8924a, shelf: 0x4a3020, tints: [0x12402f, 0x2a2420] },
  { text: 'SPAGO', bg: '#e9e3d4', fg: '#b0321e', face: 'script', show: 'dining', wall: 0xcaa67c, floor: 0x6d4c34, metal: 0x6a6460, shelf: 0x6a4a30, tints: [0xe8a03a, 0xc83c28, 0xf0dca8] },
  { text: 'DIOR', bg: '#eceae5', fg: '#17171a', spaced: 0.14, show: 'gowns', wall: 0xc4c2be, floor: 0x9a968e, metal: 0xb4b2ac, shelf: 0xe6e2da, tints: [0xe8e4de, 0x1c1b1f, 0x8a93a4, 0xd8b8b4, 0x34384a] },
  { text: 'ARMANI EXCHANGE', bg: '#0e0e10', fg: '#f4f4f4', face: 'sans', spaced: 0.1, show: 'clothes', wall: 0x7a7c80, floor: 0x3c3d40, metal: 0x3a3c40, shelf: 0xb8bcc0, tints: [0x1a1b1e, 0xe9e9e6, 0x5a5f68, 0x2c3a54, 0x9a9a94] },
  { text: 'BVLGARI', bg: '#20180f', fg: '#f0c96a', spaced: 0.26, show: 'jewels', wall: 0xc09a62, floor: 0x5c4028, metal: 0xc69c48, shelf: 0x5a3c1e, tints: [0x6a1420, 0x2c2018] },
  { text: 'SWAROVSKI', bg: '#0f1f3c', fg: '#e6f2ff', spaced: 0.16, show: 'jewels', wall: 0xa9bed4, floor: 0x5c6c80, metal: 0xbfc8d2, shelf: 0xdfe8f0, tints: [0x24406a, 0xd6e4f2] },
];
/** The names as FORUM_FRONTS has them, where the sign says it shorter. */
const FRONT_OF: Readonly<Record<string, string>> = { 'CAROLINA HERRERA': 'CH CAROLINA HERRERA' };
const [FOUNTAIN, MALL] = [TENANTS.length, TENANTS.length + 1];
const STONE_PLATE = { bg: '#eee5d2', fg: '#54422c', spaced: 0.1 };

const sheet = once(() => plateSheet([...TENANTS, { text: 'FOUNTAIN OF THE GODS', ...STONE_PLATE }, { text: 'THE FORUM SHOPS', ...STONE_PLATE }]));
const signLook = once(() => new THREE.MeshBasicMaterial({ map: sheet().map, color: SIGN_LIGHT }));
const carved = once(() => new THREE.MeshStandardMaterial({ map: sheet().map, roughness: 0.42, emissive: 0xfff0dc, emissiveIntensity: 0.2, emissiveMap: sheet().map }));

/** Blocks of tan stone, 3.2 m of wall to a repeat. */
const ashlar = once(() => {
  const map = tiled(512, 512, (g) => {
    const r = dice(41);
    g.fillStyle = '#8f7a5c';
    g.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 8; row++)
      for (let i = -1; i < 4; i++) {
        const x = i * 128 + (row % 2) * 64;
        const l = 68 + r() * 7;
        g.fillStyle = `hsl(${32 + r() * 6}, ${30 + r() * 9}%, ${l}%)`;
        for (const dx of [0, 512]) g.fillRect(x + dx + 2, row * 64 + 2, 124, 60);
        for (let n = 0; n < 26; n++) {
          g.fillStyle = r() < 0.5 ? 'rgba(255,246,226,0.10)' : 'rgba(92,70,44,0.09)';
          g.fillRect(x + 4 + r() * 112, row * 64 + 4 + r() * 50, 3 + r() * 22, 1 + r() * 5);
        }
        g.fillStyle = 'rgba(255,248,232,0.28)';
        g.fillRect(x + 2, row * 64 + 2, 124, 2.5);
      }
  });
  return new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.88, emissiveMap: map, emissive: 0x332a1f });
});
/** The street's paving: worn dark flagstones, polished by feet; 4.8 m to a repeat. */
const flags = once(() => {
  const map = tiled(768, 768, (g) => {
    const r = dice(97);
    g.scale(0.75, 0.75);
    g.fillStyle = '#2f2722';
    g.fillRect(0, 0, 1024, 1024);
    for (let row = 0; row < 16; row++) {
      const cuts = [0];
      while (cuts[cuts.length - 1] < 1024) cuts.push(cuts[cuts.length - 1] + 62 + r() * 70);
      cuts[cuts.length - 1] = 1024;
      const shift = (row % 2) * 40;
      for (let i = 0; i + 1 < cuts.length; i++) {
        const [x0, x1] = [cuts[i] + shift, cuts[i + 1] + shift];
        g.fillStyle = `hsl(${24 + r() * 14}, ${17 + r() * 10}%, ${34 + r() * 12}%)`;
        const [h, w] = [60, x1 - x0 - 4];
        for (const dx of [0, -1024]) {
          g.beginPath();
          g.roundRect(x0 + dx + 2, row * 64 + 2, w, h, 7);
          g.fill();
        }
        g.fillStyle = 'rgba(255,236,206,0.10)';
        for (const dx of [0, -1024]) g.fillRect(x0 + dx + 7, row * 64 + 4, w - 10, 2);
      }
    }
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.3, metalness: 0.02, emissiveMap: map, emissive: 0x3a3026 }); // (the shops' light on it)
});
/** Marble for the cross street and the lobby: pale tiles with a dark lozenge where four meet; 2.4 m to a repeat. */
const tiles = once(() => {
  const map = tiled(512, 512, (g) => {
    const r = dice(13);
    for (let i = 0; i < 4; i++) {
      const [x, y] = [(i % 2) * 256, Math.floor(i / 2) * 256];
      g.save();
      g.beginPath();
      g.rect(x, y, 256, 256);
      g.clip();
      g.fillStyle = ['#e2d6bf', '#ddd0b7', '#e0d3bb', '#e6dac4'][i];
      g.fillRect(x, y, 256, 256);
      for (let n = 0; n < 9; n++) {
        let [vx, vy] = [x + r() * 256, y + r() * 256];
        const a = r() * 6.3;
        g.strokeStyle = `rgba(${r() < 0.5 ? '168,140,104' : '250,244,232'},${(0.12 + r() * 0.2).toFixed(2)})`;
        g.lineWidth = 0.8 + r() * 2.4;
        g.beginPath();
        g.moveTo(vx, vy);
        for (let q = 0; q < 14; q++) g.lineTo((vx += Math.cos(a + (r() - 0.5) * 1.6) * 20), (vy += Math.sin(a + (r() - 0.5) * 1.6) * 20));
        g.stroke();
      }
      g.strokeStyle = 'rgba(120,98,70,0.45)';
      g.lineWidth = 3;
      g.strokeRect(x, y, 256, 256);
      g.restore();
    }
    for (const x of [0, 256, 512])
      for (const y of [0, 256, 512]) {
        g.fillStyle = '#5b3428';
        g.beginPath();
        g.moveTo(x, y - 40);
        g.lineTo(x + 40, y);
        g.lineTo(x, y + 40);
        g.lineTo(x - 40, y);
        g.fill();
      }
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.22, metalness: 0.02, emissiveMap: map, emissive: 0x2a241c });
});

let sky: THREE.ShaderMaterial | null = null;

/** A flat piece of floor or wall whose picture repeats every `metres`, in step with the pieces beside it. */
function sheetOf(w: number, h: number, metres: number, x = 0, y = 0): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, h);
  const [p, uv] = [g.getAttribute('position'), g.getAttribute('uv')];
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + x) / metres, (p.getY(i) + y) / metres);
  return g;
}

const PALE = 0xe9dcc2;
const BROWN = 0x4b3529;

/** The arched floor over a shop, `w` wide: stone, `n` lit windows with their balustrades, the cornice and its parapet. */
function arches(k: Kit, w: number, n: number, at = 0): void {
  const stone = vcMat(0.8);
  const wall = ashlar();
  k.add(sheetOf(w, ROOF - 3.9, 3.2, at), wall, 0xffffff, 0, (ROOF + 3.9) / 2, 0);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w;
    k.at(x, 0, 0, 0, () => {
      k.painted(archGlass().clone(), glowMat(), 0, 0, 0.015);
      k.add(archStone().clone(), stone, PALE, 0, 0, 0);
      k.box(stone, PALE, 0, ARCH.spring + ARCH.half + 0.1, 0.12, 0.24, 0.36, 0.2);
      for (const u of [-ARCH.half / 3, ARCH.half / 3]) k.box(stone, 0xf1e8d6, u, 6.02, 0.05, 0.045, 2, 0.05);
      for (const y of [5.75, ARCH.spring]) k.box(stone, 0xf1e8d6, 0, y, 0.05, ARCH.half * 2, 0.05, 0.05);
      k.box(stone, PALE, 0, 4.92, 0.22, 1.9, 0.1, 0.42);
      for (let q = 0; q < 6; q++) k.add(baluster().clone(), stone, PALE, -0.7 + q * 0.28, 4.97, 0.32);
      k.box(stone, PALE, 0, 5.43, 0.32, 1.8, 0.08, 0.16);
    });
  }
  // the band under the windows, and the cornice: three steps and a row of teeth
  if (n) {
    k.box(stone, PALE, 0, 4.4, 0.14, w, 0.3, 0.34);
    k.box(stone, 0xf0e6d0, 0, 4.6, 0.22, w, 0.1, 0.5);
  }
  k.box(stone, PALE, 0, 7.72, 0.08, w, 0.26, 0.2);
  for (let i = 0, c = Math.round(w / 0.36); i < c; i++) k.box(stone, 0xf0e6d0, ((i + 0.5) / c - 0.5) * w, 7.94, 0.22, 0.17, 0.16, 0.2);
  k.box(stone, PALE, 0, 8.09, 0.24, w, 0.14, 0.5);
  k.box(stone, 0xf0e6d0, 0, 8.22, 0.32, w, 0.12, 0.66);
  k.box(stone, PALE, 0, 8.46, 0.14, w, 0.36, 0.3);
}

/** Half a pier on side `s` of a front `w` wide: dark marble below, a stone strip above, and a lamp on a bracket. */
function pier(k: Kit, x: number, wide: number, lamp: boolean): void {
  const dark = vcMat(0.26, 0.04);
  const stone = vcMat(0.8);
  k.box(stone, PALE, x, 0.16, 0.16, wide + 0.06, 0.32, 0.46);
  k.box(dark, BROWN, x, 2.1, 0.13, wide, 3.6, 0.36);
  k.box(dark, 0x6a4a38, x, 2.1, 0.315, wide * 0.5, 3.2, 0.02);
  k.box(stone, 0xf0e6d0, x, 3.98, 0.17, wide + 0.08, 0.2, 0.48);
  k.box(stone, PALE, x, 4.14, 0.15, wide + 0.02, 0.18, 0.42);
  k.box(dark, BROWN, x, 6.16, 0.06, wide * 0.72, 2.9, 0.2);
  k.box(stone, 0xf0e6d0, x, 7.66, 0.1, wide * 0.94, 0.2, 0.3);
  if (lamp) {
    const iron = vcMat(0.5, 0.5);
    k.box(iron, 0x1d1b19, x, 3.62, 0.5, 0.035, 0.035, 0.45);
    k.cyl(iron, 0x1d1b19, x, 3.56, 0.7, 0.02, 0.13, 0.12, 6);
    k.cyl(glowMat(), 0xe8a850, x, 3.36, 0.7, 0.115, 0.08, 0.27, 6);
    k.cyl(iron, 0x1d1b19, x, 3.21, 0.7, 0.085, 0.03, 0.05, 6);
  }
}

interface Figures {
  kind: Figure;
  at: THREE.Matrix4[];
}

/** One shop front in the kit's frame (its middle at the wall, +z to the street). */
function front(b: WorldBuilder, w: ShopWindows, i: number, deep: number, stand: (x: number, y: number, z: number) => void): void {
  const { k } = w;
  const t = TENANTS[i];
  const frame = vcMat(0.4, 0.45);
  w.room(-HALF, HALF, 0.05, WINDOW, deep, t);
  w.dress(t, -HALF, HALF, 0.2, WINDOW, deep, 0.9);
  for (const s of [-1, 1]) {
    k.box(frame, t.metal, (s * (HALF + 0.9)) / 2, 0.1, 0, HALF - 0.9, 0.2, 0.12);
    k.box(frame, t.metal, s * HALF, WINDOW / 2, 0.02, 0.09, WINDOW, 0.12);
    w.pane(s < 0 ? -HALF : 0.94, s < 0 ? -0.94 : HALF, 0.2, WINDOW);
    pier(k, s * (FW / 2 - 0.24), 0.48, s < 0);
  }
  w.doors(0, 0.9, 2.45, t.metal, -0.06);
  w.pane(-0.9, 0.9, 2.5, WINDOW);
  // the name
  k.box(vcMat(0.5), new THREE.Color(t.bg).getHex(), 0, 3.7, 0.05, HALF * 2 + 0.1, 0.8, 0.18);
  k.quad(glowMat(), boardColor(t), 0, 3.7, 0.143, HALF * 2 + 0.1, 0.8);
  k.box(frame, t.metal, 0, 3.31, 0.09, HALF * 2 + 0.1, 0.05, 0.18);
  k.add(sheet().face(i, 3.9, 0.731), signLook(), 0xffffff, 0, 3.7, 0.148);
  arches(k, FW, 2, i * FW);
  k.box(vcMat(0.8), PALE, -FW / 2, 8.62, 0.18, 0.86, 0.72, 0.52);
  stand(-FW / 2, 8.98, 0.2);
  k.painted(shine(4.6, 3, 0x4a3820), additiveMat(), 0, 0.05, 0.04);

  const at = k.world(0, 0, 0);
  const out = k.world(0, 0, 1).sub(at);
  usableDoor(at.x, at.z, out.x, out.z, 0, 1.5, 2); // the door in a front with a solid wall behind it: used from the walk with [F]
  const shop = FORUM_FRONTS[FRONT_OF[t.text] ?? t.text];
  b.shopSpots.push({ kind: 'store', position: k.world(0, 0, 1.5), radius: 2.6, label: shop.label, catalog: shop.catalog, hint: shop.hint });
}

/** A lamp of the piazza: green bronze rods in a sheaf, spreading to a wide bowl of light, on a stone block. */
function torch(b: WorldBuilder, k: Kit, x: number, z: number): void {
  const stone = vcMat(0.8);
  const bronze = vcMat(0.45, 0.55);
  k.at(x, 0, z, 0, () => {
    k.box(stone, PALE, 0, 0.08, 0, 0.78, 0.16, 0.78);
    k.box(stone, 0xdccdb0, 0, 0.5, 0, 0.6, 0.7, 0.6);
    k.box(stone, PALE, 0, 0.9, 0, 0.74, 0.1, 0.74);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI;
      const rod = new THREE.CylinderGeometry(0.018, 0.022, 2.5, 5).translate(0, 1.25, 0);
      rod.rotateX(0.11);
      k.add(rod, bronze, 0x3f6a50, Math.sin(a) * 0.1, 0.95, Math.cos(a) * 0.1, a);
    }
    for (const [y, r] of [[1.0, 0.13], [1.9, 0.2], [3.42, 0.385]] as const) k.add(new THREE.TorusGeometry(r, 0.026, 5, 18).rotateX(PI / 2), bronze, 0x3f6a50, 0, y, 0);
    k.cyl(glowMat(), 0xf0b45e, 0, 3.36, 0, 0.36, 0.16, 0.2, 16);
    k.cyl(glowMat(), 0xffd690, 0, 3.47, 0, 0.33, 0.36, 0.03, 16);
  });
  b.collider(x - 0.38, x + 0.38, z - 0.38, z + 0.38, 0, 3.6, true);
}

/** A marble bench he can sit on. */
function bench(b: WorldBuilder, k: Kit, x: number, z: number, yaw: number): void {
  const stone = marble();
  const along = Math.abs(Math.sin(yaw)) > 0.5;
  k.at(x, 0, z, yaw, () => {
    k.box(stone, MARBLE, 0, 0.42, 0, 1.9, 0.09, 0.56);
    k.box(stone, 0xd9ccb2, 0, 0.35, 0, 1.76, 0.06, 0.44);
    for (const s of [-1, 1]) k.add(ring([[0.2, 0], [0.2, 0.05], [0.13, 0.12], [0.13, 0.24], [0.2, 0.32]], 0, 2 * PI, 10).scale(0.8, 1, 1.1), stone, 0xd9ccb2, s * 0.66, 0, 0);
  });
  const [w, d] = along ? [0.28, 0.95] : [0.95, 0.28];
  b.collider(x - w, x + w, z - d, z + d, 0, 0.46);
  b.seat({ kind: 'bench', x, y: 0, z, h: 0.46, yaw });
}

/** The spiral escalator at the north end: real steps going round and up, a clad belly, glass and a black handrail, up to a landing. */
function spiral(b: WorldBuilder, g: THREE.Object3D, k: Kit): void {
  const [ex, ez, rIn, rOut, turns, a0, topY] = [MID, -170.5, 1.9, 3.7, 1.5, PI / 2, 7];
  const helix = (s: number, r: number, dy = 0): THREE.Vector3 => {
    const a = a0 + s * turns * PI * 2;
    return new THREE.Vector3(ex + Math.cos(a) * r, 0.15 + s * topY + dy, ez + Math.sin(a) * r);
  };
  const N = 84;
  const ribbon = (rA: number, rB: number, dyA: number, dyB: number): THREE.BufferGeometry => {
    const [pos, idx]: [number[], number[]] = [[], []];
    for (let i = 0; i <= N; i++) {
      for (const v of [helix(i / N, rA, dyA), helix(i / N, rB, dyB)]) pos.push(v.x, Math.max(0.02, v.y), v.z);
      if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    q.setIndex(idx);
    q.computeVertexNormals();
    return q;
  };
  const skin = vcDouble(0.35, 0.05);
  const trim = vcDouble(0.3, 0.8);
  const belly = -0.62;
  k.add(ribbon(rOut + 0.12, rOut + 0.12, 0.12, belly), skin, 0xe8dcc4);
  k.add(ribbon(rIn - 0.12, rIn - 0.12, 0.12, belly), skin, 0xe8dcc4);
  k.add(ribbon(rIn - 0.12, rOut + 0.12, belly, belly), skin, 0xd6c8ac);
  for (const r of [rOut + 0.125, rIn - 0.125]) {
    k.add(ribbon(r, r, 0.16, 0.06), trim, 0xc9a24a);
    k.add(ribbon(r, r, belly + 0.16, belly + 0.08), trim, 0xc9a24a);
  }
  for (const [a, c] of [[rOut - 0.02, rOut + 0.12], [rIn - 0.12, rIn + 0.02]]) k.add(ribbon(a, c, 0.13, 0.13), vcDouble(0.35, 0.6), 0xb4b8bd);
  const glass = new THREE.MeshStandardMaterial({ color: 0xc6e2ea, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false });
  for (const r of [rOut + 0.05, rIn - 0.05]) {
    k.add(ribbon(r, r, 0.13, 0.92), glass);
    const rail = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 43 }, (_, i) => helix(i / 42, r, 0.95))), 110, 0.045, 6);
    k.add(rail, vcMat(0.5), 0x1a1a1c);
  }
  // the steps go round by one and start over: nobody sees the join
  const COUNT = 36;
  const turn = (turns * PI * 2) / COUNT;
  const rise = topY / COUNT;
  const steps = new Kit();
  const metal = vcMat(0.45, 0.35);
  for (let i = 0; i < COUNT; i++) {
    const [a, y] = [a0 + i * turn, 0.15 + (i + 1) * rise];
    steps.add(ring([[rOut - 0.03, y - rise - 0.03], [rOut - 0.03, y], [rIn + 0.03, y], [rIn + 0.03, y - rise - 0.03]], a, a + turn, 3, undefined, true), metal, i % 2 ? 0x5a5d63 : 0x54575c);
    for (const [r0, r1] of [[rOut - 0.1, rOut - 0.04], [rIn + 0.04, rIn + 0.1]]) steps.add(ring([[r1, y + 0.002], [r0, y + 0.002]], a, a + turn, 3), metal, 0xd8b23a);
    steps.add(ring([[rOut - 0.03, y + 0.003], [rIn + 0.03, y + 0.003]], a, a + 0.018, 1), metal, 0xd8b23a);
  }
  const moving = new THREE.Group();
  moving.position.set(ex, 0, ez);
  for (const m of steps.flush(moving)) m.matrixAutoUpdate = false;
  g.add(moving);
  k.cyl(vcMat(0.4, 0.5), 0x8d9196, helix(0, 2.8).x - 0.5, 0.09, helix(0, 2.8).z, 1.05, 1.1, 0.16, 20);

  // Victory on her column in the middle
  corinthian(k, marble(), ex, 0, ez, 7.9, 0.52, 0xf3ecdc, 0xe2c88a);
  k.add(marbleFigure('victory', 2.7), marble(), 0xf4eee0, ex, 7.9, ez);
  b.collider(ex - rOut, ex + rOut, ez - rOut, ez + rOut, 0, topY, true);

  // the landing on the north wall, with its balustrade
  const stone = vcMat(0.8);
  const [landZ0, landZ1] = [HZ0 + 1.2, ez - rOut + 0.1];
  b.box(ex, topY - 0.4, (landZ0 + landZ1) / 2, 7, 0.4, landZ1 - landZ0, mat(0xe9dcc2, 0.6));
  const rail = (x0: number, x1: number, z0: number, z1: number) => {
    const [x, z, lx, lz] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
    k.box(stone, PALE, x, topY + 0.1, z, Math.max(lx, 0.2), 0.2, Math.max(lz, 0.2));
    k.box(stone, PALE, x, topY + 0.98, z, Math.max(lx, 0.24), 0.12, Math.max(lz, 0.24));
    const n = Math.round(Math.max(lx, lz) / 0.24);
    for (let i = 0; i < n; i++) k.add(baluster().clone().scale(1.25, 1.75, 1.25), stone, 0xf0e6d0, x0 + (lx * (i + 0.5)) / n, topY + 0.18, z0 + (lz * (i + 0.5)) / n);
    b.collider(x0 - 0.1, x1 + 0.1, z0 - 0.1, z1 + 0.1, topY, topY + 1.1, true);
  };
  for (const s of [-1, 1]) {
    rail(ex + s * 3.45, ex + s * 3.45, landZ0, landZ1);
    rail(ex + s * 2.4 - 1.05, ex + s * 2.4 + 1.05, landZ1 - 0.05, landZ1 - 0.05);
  }

  let [s, target, dir] = [0, 0, 0];
  b.every((dt, t) => {
    if (g.visible) {
      const q = ((t * 0.32) % 1) * turn;
      moving.rotation.y = -q;
      moving.position.y = (q / turn) * rise;
    }
    if (!dir) return;
    s = Math.max(0, Math.min(1, s + dir * dt * 0.09));
    if ((dir > 0 && s >= target) || (dir < 0 && s <= target)) dir = 0;
  });
  const seat = (out: THREE.Vector3): THREE.Vector3 => out.copy(helix(s, (rIn + rOut) / 2, 0.2));
  const yaw = (): number => {
    const a = a0 + s * turns * PI * 2;
    return Math.atan2(-Math.sin(a), Math.cos(a));
  };
  const foot = helix(0, (rIn + rOut) / 2);
  const land = (landZ0 + landZ1) / 2;
  looksUsable('escalator', foot.x, foot.z + 1, { to: [ex, land], y: 0, toY: topY });
  const ride = (from: number, to: number): void => void ([s, target, dir] = [from, to, Math.sign(to - from)]);
  b.rideables.push({
    id: 'forum-spiral-up',
    kind: 'elevator',
    label: 'Forum Shops Spiral Escalator',
    boardRadius: 2.6,
    boardPoint: (out) => out.set(foot.x, 0, foot.z + 1),
    seat,
    yaw,
    exitPoint: (out) => (s > 0.95 ? out.set(ex, topY + 0.1, land) : out.set(foot.x, 0.2, foot.z + 1.5)),
    canBoard: () => ({ ok: true }),
    onBoard: () => ride(0, 1),
    wantsExit: () => s >= 1,
    boardPrompt: 'Press [G] to ride the famous spiral escalator',
    ridingPrompt: 'Round and round and up… the Forum Shops spiral escalator',
  });
  b.rideables.push({
    id: 'forum-spiral-down',
    kind: 'elevator',
    label: 'Forum Shops Spiral Escalator',
    boardRadius: 2.4,
    boardPoint: (out) => out.set(ex, topY, landZ1 - 0.8),
    seat,
    yaw: () => yaw() + PI,
    exitPoint: (out) => (s < 0.05 ? out.set(foot.x, 0.2, foot.z + 1.5) : out.set(ex, topY + 0.1, land)),
    canBoard: () => ({ ok: true }),
    onBoard: () => ride(1, 0),
    wantsExit: () => s <= 0,
    boardPrompt: 'Press [G] to ride the spiral escalator back down',
    ridingPrompt: 'Spiralling down into the Forum Shops…',
  });
  b.pickup(ex, topY + 0.6, landZ0 + 1.2, 5, 'Spiral Escalator Landing Pack!', true);
}

/** The south end: a wall fountain between two fronts, Oceanus in his shell with the water running from under his feet. */
function wallFountain(b: WorldBuilder, g: THREE.Object3D, k: Kit): void {
  const m = marble();
  const [x, z] = [MID, HZ1 - 1.2];
  k.at(x, 0, z, PI, () => {
    // (its wall is half a metre off the middle: from one shop to the other)
    k.at(-0.5, 0, 0, 0, () => arches(k, FW, 0));
    k.add(sheetOf(FW, 4.4, 3.2), ashlar(), 0xffffff, -0.5, 2.2, 0);
    for (const s of [-1, 1]) corinthian(k, m, s * 2.05, 0.6, 0.62, 6.5, 0.3, 0xf3ecdc, 0xe2c88a);
    // the niche: a dark hollow under a shell
    k.add(new THREE.ShapeGeometry(archShape(1.15, 1.8, 4.9), 12), vcMat(0.8), 0x8a7354, 0, 0, 0.03);
    for (let i = 0; i < 9; i++) {
      const a = (PI * (i + 0.5)) / 9;
      k.add(new THREE.SphereGeometry(0.5, 7, 6).scale(0.24, 1.1, 0.16).translate(0, 0.55, 0).rotateZ(a - PI / 2), m, 0xf0e6d0, 0, 4.92, 0.1);
    }
    k.add(ring([[1.15, 0], [1.15, 0.2], [1.4, 0.2], [1.4, 0]], 0, PI, 18, undefined, true).rotateX(-PI / 2), m, MARBLE, 0, 4.9, 0.22);
    for (const s of [-1, 1]) k.box(m, MARBLE, s * 1.275, 3.35, 0.12, 0.25, 3.1, 0.2);
    k.box(m, MARBLE, 0, 7.25, 0.5, 5.2, 0.3, 1.1);
    k.box(m, 0xf0e6d0, 0, 7.48, 0.55, 5.5, 0.16, 1.3);
    // rocks and Oceanus on them
    for (const [rx, ry, rz, sx, sy, sz, seed] of [[0, 1.05, 0.5, 1.1, 0.95, 0.6, 3], [-0.95, 0.75, 0.75, 0.7, 0.6, 0.5, 9], [0.95, 0.8, 0.7, 0.7, 0.65, 0.5, 15]]) k.painted(boulder(seed, sx, sy, sz, 0x4a3a2c, 0xb79c78), vcMat(0.9), rx, ry, rz);
    k.add(marbleFigure('oceanus', 2.5), m, 0xf4eee0, 0, 1.85, 0.5);
    for (const s of [-1, 1]) k.add(marbleFigure('seahorse', 1.2), m, 0xf4eee0, s * 1.5, 0.55, 1.5, s * 0.5);
  });
  // the basin: half a ring out from the wall
  k.at(x, 0, z, 0, () => {
    k.add(ring([[3.2, 0], [3.2, 0.1], [3.08, 0.16], [3.05, 0.45], [3.14, 0.52], [3.14, 0.6], [2.78, 0.62], [2.76, 0.3]], PI, 2 * PI, 40), m, MARBLE);
  });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(2.8, 40, 0, PI).rotateX(-PI / 2), poolLook());
  pool.position.set(x, 0.5, z);
  g.add(pool);
  const wet = new Kit();
  const across = new THREE.Vector3(1, 0, 0);
  for (const [u, w] of [[-0.55, 0.5], [0.1, 0.65], [0.72, 0.45]]) {
    const at = (out: number, y: number) => new THREE.Vector3(x + u, y, z - out);
    wet.painted(fall([at(0.75, 1.95), at(1.05, 1.8), at(1.25, 1.2), at(1.42, 0.52)], w, w * 1.25, across), fallsLook(), 0, 0, 0);
    wet.painted(glowPatch(0.55, 0.4, 0x4a5a5c), additiveMat(), x + u, 0.52, z - 1.5);
  }
  for (const s of [-1, 1]) wet.painted(glowPatch(0.9, 0.7, 0x3a2c14), additiveMat(), x + s * 1.4, 0.515, z - 1.5);
  wet.flush(g);
  b.collider(x - 3.2, x + 3.2, z - 3.2, z - 0.3, 0, 0.6);
  b.waterZones.push({ name: 'Forum Wall Fountain', minX: x - 2.6, maxX: x + 2.6, minZ: z - 3.2, maxZ: z - 1.4, y: 0.6 });
}

export function forumHall(b: WorldBuilder): void {
  // the hall's solids are the old street's: the blocks behind the fronts, the ends, and the roofs that keep the camera in
  const solid = (x0: number, x1: number, z0: number, z1: number) => b.collider(x0, x1, z0, z1, 0, 15, true);
  solid(HX0, SX0, HZ0, HZ1);
  solid(SX1, HX1, HZ0, CZ0);
  solid(SX1, HX1, CZ1, HZ1);
  solid(SX0, SX1, HZ0, HZ0 + 1.2);
  solid(SX0, SX1, HZ1 - 1.2, HZ1);
  const plain = mat(0xe2d8c4, 0.7);
  b.box(HX1, 10, (CZ0 + CZ1) / 2, 1, 5, CZ1 - CZ0, plain, true); // over the way to the lobby
  usableDoor(HX1, (CZ0 + CZ1) / 2, 1, 0, 0, 2, 2.5);
  b.box(MID, 13.8, (HZ0 + HZ1) / 2, SX1 - SX0, 1.2, HZ1 - HZ0, plain);
  b.box((SX1 + HX1) / 2, 11.4, (CZ0 + CZ1) / 2, HX1 - SX1, 3.6, CZ1 - CZ0, plain);

  const g = new THREE.Group();
  const k = new Kit();
  const w = new ShopWindows(k);
  const look = (sky ??= mallSky(0.33));

  // the floor: flagstones in the street, marble across to the lobby, a ring of marble round the fountain
  k.add(sheetOf(SX1 - SX0, HZ1 - HZ0 - 2, 4.8), flags(), 0xffffff, MID, 0.03, (HZ0 + HZ1) / 2, 0, -PI / 2);
  k.add(sheetOf(HX1 - SX1 + 0.5, CZ1 - CZ0, 2.4), tiles(), 0xffffff, (SX1 + HX1) / 2 + 0.25, 0.03, (CZ0 + CZ1) / 2, 0, -PI / 2);
  const inlay = vcMat(0.24, 0.02);
  for (const [r0, r1, c, y] of [[4.02, 5.5, MARBLE, 0.036], [5.5, 5.62, 0x9a5c48, 0.037], [5.62, 6.15, 0xdccaa8, 0.036], [6.15, 6.24, 0x9a5c48, 0.037]] as const) k.add(new THREE.RingGeometry(r0, r1, 56).rotateX(-PI / 2), inlay, c, MID, y, (CZ0 + CZ1) / 2);
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * 2 * PI;
    k.add(new THREE.CircleGeometry(0.42, 4).scale(0.62, 1, 1).rotateX(-PI / 2), inlay, i % 2 ? 0xa86a54 : 0x8d9a8c, MID + Math.cos(a) * 4.8, 0.039, (CZ0 + CZ1) / 2 + Math.sin(a) * 4.8, PI / 2 - a);
  }
  k.box(inlay, 0x6a2f24, SX1 + 0.12, 0.03, (CZ0 + CZ1) / 2, 0.24, 0.02, CZ1 - CZ0);

  // the painted sky: a vault over the street that comes down behind the parapets, and a flat one over the cross street
  const R = 14.05;
  const dome = (dx: number): number => 11.2 + Math.sqrt(R * R - dx * dx) - Math.sqrt(R * R - 64);
  const BACK = 1.5;
  const wide = SX1 - SX0 + BACK * 2;
  const vault = new THREE.PlaneGeometry(wide, HZ1 - HZ0, 20, 1).rotateX(PI / 2);
  const vp = vault.getAttribute('position');
  for (let i = 0; i < vp.count; i++) vp.setY(i, dome(vp.getX(i)));
  k.add(vault, look, 0xffffff, MID, 0, (HZ0 + HZ1) / 2);
  const low = 8;
  const edgeY = dome(wide / 2);
  const back = (x: number, z: number, l: number, ry: number, top: number) => k.add(new THREE.PlaneGeometry(l, top - low), look, 0xffffff, x, (top + low) / 2, z, ry);
  back(SX0 - BACK, (HZ0 + HZ1) / 2, HZ1 - HZ0, PI / 2, edgeY);
  for (const [z0, z1] of [[HZ0, CZ0 - BACK], [CZ1 + BACK, HZ1]]) back(SX1 + BACK, (z0 + z1) / 2, z1 - z0, -PI / 2, edgeY);
  const flat = 11.25;
  k.add(new THREE.PlaneGeometry(HX1 - SX1, CZ1 - CZ0 + BACK * 2).rotateX(PI / 2), look, 0xffffff, (SX1 + HX1) / 2, flat, (CZ0 + CZ1) / 2);
  back((SX1 + HX1) / 2 + BACK / 2, CZ0 - BACK, HX1 - SX1 - BACK, 0, flat);
  back((SX1 + HX1) / 2 + BACK / 2, CZ1 + BACK, HX1 - SX1 - BACK, PI, flat);
  for (const [z, ry] of [[HZ0 + 0.2, 0], [HZ1 - 0.2, PI]] as const) back(MID, z, wide, ry, 14);

  // ---- the fronts, in the old street's order
  const statues: Figures[] = (['goddess', 'senator', 'augustus', 'victory'] as const).map((kind) => ({ kind, at: [] }));
  let count = 0;
  const stand = (x: number, y: number, z: number): void => {
    const p = k.world(x, y, z);
    statues[(count++ * 3 + (count >> 2)) % 3].at.push(new THREE.Matrix4().makeRotationY(k.worldRot(0)).setPosition(p));
  };
  let shop = 0;
  const unit = (x: number, z: number, ry: number, deep = 1.3) => k.at(x, 0, z, ry, () => front(b, w, shop++ % TENANTS.length, deep, stand));
  for (let i = 0; i < 10; i++) unit(SX0, -177.5 + FW * (i + 0.5), PI / 2);
  for (let i = 0; i < 4; i++) unit(SX1, -178 + FW * (i + 0.5), -PI / 2, 0.96);
  for (let i = 0; i < 4; i++) unit(SX1, CZ1 + FW * (i + 0.5), -PI / 2, 0.96);
  for (let i = 0; i < 2; i++) {
    unit(SX1 + 0.5 + FW * (i + 0.5), CZ0, 0);
    unit(SX1 + 0.5 + FW * (i + 0.5), CZ1, PI);
  }
  for (let i = 0; i < 3; i++) unit(SX0 + 0.25 + FW * (i + 0.5), HZ0 + 1.2, 0, 1.1);
  for (const i of [0, 2]) unit(SX0 + 0.25 + FW * (i + 0.5), HZ1 - 1.2, PI, 1.1);

  // the street's four corners, between the last shop of a side and the end's first
  for (const [x, z0, z1, ry] of [[SX0, HZ0 + 1.2, -177.5, PI / 2], [SX0, -122.5, HZ1 - 1.2, PI / 2], [SX1, HZ0 + 1.2, -178, -PI / 2], [SX1, -122, HZ1 - 1.2, -PI / 2]] as const)
    k.at(x, 0, (z0 + z1) / 2, ry, () => {
      arches(k, z1 - z0, 0);
      k.add(sheetOf(z1 - z0, 4.2, 3.2), ashlar(), 0xffffff, 0, 2.1, 0);
      k.box(vcMat(0.8), PALE, 0, 0.16, 0.08, z1 - z0, 0.32, 0.2);
    });
  for (const [z, ry] of [[HZ0 + 1.2, 0], [HZ1 - 1.2, PI]] as const) k.at(SX0 + 0.13, 0, z, ry, () => k.add(sheetOf(0.3, ROOF, 3.2), ashlar(), 0xffffff, 0, ROOF / 2, 0));

  // what is left of the cross street towards the lobby: stone, an arch and a god in it; the corners where the streets meet
  for (const [z, ry, kind] of [[CZ0, 0, 1], [CZ1, PI, 0]] as const) {
    k.at(-47.9, 0, z, ry, () => {
      arches(k, 3.8, 1);
      k.add(sheetOf(3.8, 4.4, 3.2), ashlar(), 0xffffff, 0, 2.2, 0);
      k.add(new THREE.ShapeGeometry(archShape(ARCH.half, ARCH.foot, ARCH.spring), 10).scale(1.25, 1, 1).translate(0, -4.3, 0), vcMat(0.8), 0x8a7354, 0, 0, 0.02);
      k.add(archStone().clone().scale(1.25, 1, 1.3).translate(0, -4.3, 0), marble(), MARBLE, 0, 0, 0);
      k.box(marble(), MARBLE, 0, 0.36, 0.42, 1, 0.72, 0.84);
      k.box(marble(), 0xd9ccb2, 0, 0.75, 0.42, 1.12, 0.1, 0.94);
      statues[kind].at.push(new THREE.Matrix4().makeRotationY(ry).setPosition(k.world(0, 0.8, 0.42)));
    });
    const s = ry ? -1 : 1;
    b.collider(-48.5, -47.3, Math.min(z, z + s * 0.9), Math.max(z, z + s * 0.9), 0, 2.6, true);
    k.at(SX1, 0, z, 0, () => {
      k.box(vcMat(0.8), PALE, 0.2, 4.35, 0, 0.66, 8.7, 0.66);
      k.box(vcMat(0.26, 0.04), BROWN, 0.2, 2.1, 0, 0.74, 3.6, 0.74);
      k.box(vcMat(0.8), 0xf0e6d0, 0.2, 4.1, 0, 0.95, 0.36, 0.95);
      k.box(vcMat(0.8), 0xf0e6d0, 0.2, 8.62, 0, 1.05, 0.72, 1.05);
    });
  }

  wallFountain(b, g, k);
  fountain(b, g, k, sheet(), FOUNTAIN, carved(), MID, (CZ0 + CZ1) / 2);
  fountainRecords(b, MID, (CZ0 + CZ1) / 2);
  for (const [x, z] of [[SX0 + 2.2, -128], [SX0 + 2.2, -139], [SX0 + 2.2, -161], [SX1 - 2.2, -127.5], [SX1 - 2.2, -138.5], [SX1 - 2.2, -161.5]]) torch(b, k, x, z);
  for (const [x, z, yaw] of [[SX0 + 1.9, -133.5, PI / 2], [SX0 + 1.9, -166.5, PI / 2], [SX1 - 1.9, -133, -PI / 2], [SX1 - 1.9, -167, -PI / 2]]) bench(b, k, x, z, yaw);
  spiral(b, g, k);

  // the lobby's ceiling is the same sky; its name over the way in from there
  k.add(new THREE.PlaneGeometry(20, 24).rotateX(PI / 2), look, 0xffffff, -36, 9.98, -150);
  k.box(marble(), MARBLE, -46.62, 9.2, -150, 0.3, 1.5, 12);
  k.add(sheet().face(MALL, 6.6, 1.24), carved(), 0xffffff, -46.78, 9.2, -150, -PI / 2);
  k.box(marble(), MARBLE, -45.38, 8.8, -150, 0.3, 1.5, 12);
  k.add(sheet().face(MALL, 6.6, 1.24), carved(), 0xffffff, -45.22, 8.8, -150, PI / 2);

  w.flush(g);
  k.flush(g);
  const stone = mat(0xf1ebde, 0.42, 0.02, { emissive: 0xf1ebde, emissiveIntensity: 0.14 });
  for (const { kind, at } of statues) {
    if (!at.length) continue;
    const o = new THREE.InstancedMesh(marbleFigure(kind, 1.95, false), stone, at.length);
    at.forEach((m, i) => o.setMatrixAt(i, m));
    o.computeBoundingSphere();
    g.add(o);
  }

  // ---- people: they stand at the windows, by the fountain, and behind a few counters
  const standing: Person[] = [];
  const at = (x: number, z: number, tx: number, tz: number, shirt: number): void => void standing.push({ x, z, rot: Math.atan2(tx - x, tz - z), shirt });
  at(-73.6, -147.2, MID, -150, 0x2a5ad8);
  at(-73.9, -148.1, MID, -150, 0xd86aa8);
  at(-64.2, -152.9, MID, -150, 0xf2f2f2);
  at(-65.1, -154.1, MID, -150, 0x2a9a5a);
  at(-68.2, -144.9, MID, -150, 0xe8a02a);
  at(-75.4, -156, -77, -155.8, 0x8a3ad8);
  at(-75.2, -154.9, -77, -155.4, 0x1a1a1a);
  at(-62.6, -139.9, -61, -140, 0x3ab8c8);
  at(-75.5, -143.4, -77, -143, 0xc8c0a8);
  at(-62.7, -129, -61, -129.2, 0xd83a3a);
  at(-62.9, -127.9, -61, -128.6, 0xf2f2f2);
  at(-55, -154.6, -55, -156, 0x5a6a3a);
  at(-54, -145.4, -54.3, -144, 0x2a5ad8);
  at(-71.5, -141.6, -69, -137, 0x3ab8c8);
  const near = peopleInGroups(g, { seated: [], standing }, 14, 18);

  gated(b, g, HX0, -24, HZ0, HZ1, 4);
  const wall = ashlar();
  const water = fallsLook();
  b.every((dt, t) => {
    if (!g.visible) return;
    near();
    const phase = skyPhase(t);
    look.uniforms.uPhase.value = phase;
    look.uniforms.uTime.value = t;
    // the stone takes a little of the sky's colour: blue by its day, rose at its dusk
    const dusk = Math.max(0, 1 - Math.abs(phase - 0.66) * 4.5) + Math.max(0, 1 - Math.min(phase, 1 - phase) * 5) * 0.7;
    wall.emissive.setRGB(0.2 + 0.14 * dusk, 0.165 - 0.03 * dusk, 0.12 + 0.03 * dusk);
    if (water.map) water.map.offset.y = (water.map.offset.y + dt * 0.95) % 1;
  });

  // ---- zones, life, the pack in the Cheesecake Factory's doorway
  b.zone('The Forum Shops at Caesars', HX0, HX1, HZ0, HZ1);
  const [gx, gz] = [MID, (CZ0 + CZ1) / 2];
  b.zone('Fountain of the Gods • Forum Shops', gx - 6, gx + 6, gz - 6, gz + 6);
  b.zone('Spiral Escalator • Forum Shops', SX0, SX1, HZ0, -164);
  b.crowd.tourists.push(
    { pts: [[-73.4, -125], [-73.4, -160], [-73.4, -164]], prop: 'bag' },
    { pts: [[-64.6, -164], [-64.6, -125]], prop: 'bag' },
    { pts: [[-30, -150], [-50, -150], [-62, -153], [-75, -147], [-62, -146], [-50, -147]], prop: 'camera' },
    { pts: [[-72, -126], [-66, -126], [-66, -131], [-72, -131]], prop: 'yard-drink' },
    { pts: [[-52, -152.4], [-60, -155], [-66, -157.5], [-73, -157.5], [-66, -159], [-60, -156]], prop: 'bag' },
    { pts: [[-34, -147.5], [-52, -147.5], [-59, -146.5], [-52, -148.6], [-34, -148.6]], prop: 'camera' }
  );
  b.pickup(SX0 + 1.4, 0.45, -131, 2, 'Cheesecake Factory Doorway Pack', true);
  b.building((HX0 + HX1) / 2, (HZ0 + HZ1) / 2, HX1 - HX0, HZ1 - HZ0, '#e2d8c4', 'Forum Shops');
}

/** The lobby between the Strip's doors and the street: marble, piers and lamps, and a rose of coloured stone in the floor. */
export function forumLobby(b: WorldBuilder): void {
  const [fx0, fx1, fz0, fz1] = [-46, -26, -162, -138];
  const wall = mat(0xe3d8c2, 0.7);
  const cx = (fx0 + fx1) / 2;
  const cz = (fz0 + fz1) / 2;
  b.box(fx0, 0, (fz0 + CZ0) / 2, 1, 10, CZ0 - fz0, wall, true);
  b.box(fx0, 0, (CZ1 + fz1) / 2, 1, 10, fz1 - CZ1, wall, true);
  for (const z of [fz0, fz1]) b.box(cx, 0, z, fx1 - fx0, 10, 1, wall, true);
  for (const z of [fz0 + 4.5, fz1 - 4.5]) b.box(fx1, 0, z, 1, 10, 9, wall, true);
  b.box(fx1, 5, cz, 1, 5, 6, wall, true);
  b.box(cx, 10, cz, fx1 - fx0, 0.5, fz1 - fz0, wall); // the painted sky hangs under it (forumHall)

  const k = new Kit();
  const m = marble();
  const inlay = vcMat(0.24, 0.02);
  k.add(sheetOf(fx1 - fx0, fz1 - fz0, 2.4), tiles(), 0xffffff, cx, 0.03, cz, 0, -PI / 2);
  for (const [r0, r1, c, y] of [[0, 1.1, 0x9a5c48, 0.036], [1.1, 1.25, 0xc9a24a, 0.037], [1.25, 3.4, MARBLE, 0.036], [3.4, 3.55, 0xc9a24a, 0.037], [3.55, 4.1, 0x9a5c48, 0.036]] as const)
    k.add(r0 ? new THREE.RingGeometry(r0, r1, 48).rotateX(-PI / 2) : new THREE.CircleGeometry(r1, 40).rotateX(-PI / 2), inlay, c, cx, y, cz);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * PI;
    const petal = new THREE.CircleGeometry(1, 4).scale(0.4, 1, 1).rotateX(-PI / 2);
    k.add(petal, inlay, i % 2 ? 0x8d9a8c : 0xb87a50, cx + Math.cos(a) * 2.32, 0.039, cz + Math.sin(a) * 2.32, PI / 2 - a);
  }
  // the same tan stone on every wall as in the street
  const face = (w: number, h: number, x: number, y: number, z: number, ry: number) => k.add(sheetOf(w, h, 3.2, x + z), ashlar(), 0xffffff, x, y, z, ry);
  for (const [z0, z1] of [[fz0 + 0.5, CZ0], [CZ1, fz1 - 0.5]]) {
    face(z1 - z0, 10, fx0 + 0.51, 5, (z0 + z1) / 2, PI / 2);
    const way = z0 > cz ? z0 + 0.06 : z1 - 0.06; // the jamb of the way into the street
    k.box(vcMat(0.8), PALE, fx0, 4.6, way, 1.12, 9.2, 0.14);
  }
  for (const [z, ry] of [[fz0 + 0.51, 0], [fz1 - 0.51, PI]] as const) face(fx1 - fx0 - 1, 10, cx, 5, z, ry);
  for (const [z0, z1, y0] of [[fz0 + 0.5, cz - 3, 0], [cz + 3, fz1 - 0.5, 0], [cz - 3, cz + 3, 5]]) face(z1 - z0, 10 - y0, fx1 - 0.51, (10 + y0) / 2, (z0 + z1) / 2, -PI / 2);
  // piers round the walls with a lamp on each, and the beam they carry
  const post = (x: number, z: number, ry: number) =>
    k.at(x, 0, z, ry, () => {
      pier(k, 0, 0.7, true);
      k.box(vcMat(0.8), PALE, 0, 8.2, 0.12, 0.9, 1, 0.36);
    });
  for (let x = fx0 + 2.6; x < fx1 - 1; x += 3.7) {
    if (Math.abs(x - cx) > 3.4) post(x, fz0 + 0.5, 0); // (the boutique has the middle of this wall)
    post(x, fz1 - 0.5, PI);
  }
  for (const z of [-160.6, -157.2, -142.8, -139.4]) post(fx1 - 0.5, z, -PI / 2);
  for (const [x, z, w, ry] of [[cx, fz0 + 0.5, fx1 - fx0 - 1, 0], [cx, fz1 - 0.5, fx1 - fx0 - 1, PI], [fx1 - 0.5, cz, fz1 - fz0 - 1, -PI / 2]] as const)
    k.at(x, 0, z, ry, () => {
      k.box(vcMat(0.8), PALE, 0, 8.86, 0.2, w, 0.36, 0.5);
      k.box(vcMat(0.8), 0xf0e6d0, 0, 9.12, 0.32, w, 0.16, 0.74);
      k.box(vcMat(0.8), PALE, 0, 0.2, 0.05, w, 0.4, 0.12);
    });
  // two of the gods by the way into the street
  for (const [z, kind] of [[-160, 'goddess'], [-140, 'senator']] as const) {
    k.box(m, 0xd9ccb2, -44.5, 0.1, z, 1.35, 0.2, 1.35);
    k.box(m, MARBLE, -44.5, 0.8, z, 1.05, 1.2, 1.05);
    k.box(m, 0xd9ccb2, -44.5, 1.48, z, 1.3, 0.16, 1.3);
    k.add(marbleFigure(kind, 2.4), m, 0xf4eee0, -44.5, 1.56, z, PI / 2);
    b.collider(-45.2, -43.8, z - 0.7, z + 0.7, 0, 1.6, true);
  }
  // the boutique's wall behind its counter: hats, bags and scarves on lit shelves
  const w = new ShopWindows(k);
  k.at(cx, 0, fz0 + 1.05, 0, () => {
    w.shelves(-3.1, 3.1, 0.1, 3.3, 0.5, { show: 'bags', wall: 0xb89868, floor: 0x5a4030, tints: [0x7a4a24, 0xb01c2c, 0xe8dcc2, 0x1f3a5a, 0xc9a24a], shelf: 0x4a3222 });
  });
  w.flush(b.scene);
  k.flush(b.root);
}
