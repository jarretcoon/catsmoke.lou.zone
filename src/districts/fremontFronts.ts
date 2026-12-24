// What stands along the mall at street level (fremont.district.ts): the casinos' fronts, painted by day and by night from photographs, with their
// marquees and bulbs, Binion's horseshoe, the Plaza's curved front at the west end, Vegas Vic and Vickie, Slotzilla's face, and the carts.
// Every door and cart opens a shop. Places are in the mall's own frame (s along, t across: fremontPlan.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import type { WorldBuilder } from '../world/builder.ts';
import '../world/fremontCatalogs.ts';
import { FRONTS, mallAt } from './fremontPlan.ts';
import type { MallFrame } from './fremontCanopy.ts';
import { HEAVY, NARROW, SCRIPT, SERIF, SLAB, Sheet, shop, type } from './placeKit.ts';
import type { Cell, Ctx, V3 } from './placeKit.ts';
import { adopt } from './s1Welcome.ts';

/** Texels per metre of wall, and how tall a front is painted. */
const PX = 12;
const TALL = 17;

/** A canvas in metres: x from the left end, y up from the sidewalk. */
function metres(g: Ctx, h: number): { box(x: number, y: number, w: number, t: number, color: string): void; word(text: string, x: number, y: number, w: number, t: number, font: string, color: string, edge?: string): void } {
  return {
    box(x, y, w, t, color) {
      g.fillStyle = color;
      g.fillRect(x * PX, h - (y + t) * PX, w * PX, t * PX);
    },
    word(text, x, y, w, t, font, color, edge) {
      type(g, text, x * PX, h - y * PX, w * PX, t * PX, { font, color, ...(edge ? { edge } : {}) });
    },
  };
}

type Paint = (m: ReturnType<typeof metres>, len: number, dark: boolean, g: Ctx) => void;

/** Glass doors with brass or steel frames, lit from inside at night. */
function doors(m: ReturnType<typeof metres>, x: number, w: number, dark: boolean, frame: string): void {
  m.box(x - 0.2, 0, w + 0.4, 4.1, frame);
  const leaves = Math.max(2, Math.round(w / 1.2));
  for (let i = 0; i < leaves; i++) {
    m.box(x + (i * w) / leaves + 0.08, 0.1, w / leaves - 0.16, 3.6, dark ? '#ffd890' : '#27303c');
    m.box(x + (i * w) / leaves + (w / leaves) * 0.72, 1.3, 0.07, 0.7, frame);
  }
}

/** Rows of hotel windows between two heights. */
function windows(m: ReturnType<typeof metres>, len: number, y0: number, y1: number, dark: boolean, glass: string, lit: string): void {
  let k = 0;
  for (let y = y0; y + 1.7 < y1; y += 2.6) {
    for (let x = 0.8; x + 1.4 < len; x += 2.4) m.box(x, y, 1.4, 1.7, dark && (k++ * 7) % 11 < 4 ? lit : glass);
  }
}

const PAINT: Record<keyof typeof FRONTS, Paint> = {
  // the 1906 hotel: cream stucco and arched windows over a green canopy
  goldenGate: (m, len, dark) => {
    m.box(0, 0, len, TALL, dark ? '#4c3a28' : '#d9c7a2');
    windows(m, len, 8.6, 15.4, dark, '#33414c', '#ffd58a');
    m.box(0, 15.8, len, 1.2, dark ? '#6a4a20' : '#8d5b30');
    m.box(0, 4.4, len, 3.6, '#0f4632');
    m.word('GOLDEN GATE', len / 2, 6.6, len * 0.82, 2.2, SERIF, dark ? '#ffe08a' : '#e8c35a', '#3a2408');
    m.word('HOTEL & CASINO  •  SINCE 1906', len / 2, 4.95, len * 0.7, 0.8, NARROW, dark ? '#ffffff' : '#f2ead2');
    for (let x = 3; x + 5 < len; x += 9) doors(m, x, 4.6, dark, '#9a7a34');
  },
  // the corner that was the Pioneer Club: a western storefront selling souvenirs under Vic
  pioneer: (m, len, dark) => {
    m.box(0, 0, len, TALL, dark ? '#2e1c12' : '#8a5a34');
    for (let x = 0; x < len; x += 0.7) m.box(x, 0, 0.07, TALL, 'rgba(0,0,0,0.3)');
    windows(m, len, 9, 14.5, dark, '#2c3640', '#ffd58a');
    m.box(1, 4.9, len - 2, 3.8, '#8a1414');
    m.word('PIONEER CLUB', len / 2, 7.6, len * 0.7, 1.8, SLAB, dark ? '#ffe14a' : '#f8e8a0', '#2a0804');
    m.word('SOUVENIRS  •  GIFTS  •  T-SHIRTS', len / 2, 5.8, len * 0.84, 1.3, HEAVY, '#ffffff');
    for (let x = 1.5; x + 6 < len; x += 8.2) {
      m.box(x, 0.6, 6, 3.6, dark ? '#f8d890' : '#3c4a58');
      for (let i = 0; i < 14; i++) m.box(x + 0.3 + (i % 7) * 0.8, 1 + Math.floor(i / 7) * 1.5, 0.55, 0.8, ['#d8352b', '#2c6bd1', '#e8b020', '#2a9a6a'][i % 4]);
    }
    doors(m, len / 2 - 2, 4, dark, '#3a2410');
  },
  // white and gold: stone piers, gilded arches, gold letters
  goldenNugget: (m, len, dark, g) => {
    m.box(0, 0, len, TALL, dark ? '#8a785a' : '#f1ece0');
    for (let x = 0; x < len; x += 7.5) {
      m.box(x, 0, 1.1, 12, dark ? '#c7ad72' : '#fbf8ee');
      m.box(x, 11.4, 1.1, 0.6, '#c99a2e');
    }
    for (let x = 4.3; x + 3 < len; x += 7.5) {
      g.fillStyle = dark ? '#ffd27a' : '#3a3a40';
      g.beginPath();
      g.arc(x * PX, TALL * PX - 9 * PX, 2.3 * PX, Math.PI, 0);
      g.fill();
      m.box(x - 2.3, 6.6, 4.6, 2.4, dark ? '#ffd27a' : '#3a3a40');
      m.box(x - 0.08, 6.6, 0.16, 4.6, '#c99a2e');
    }
    m.box(0, 12, len, 3.8, dark ? '#2a0c10' : '#f7f2e4');
    m.box(0, 12, len, 0.35, '#d8a838');
    m.box(0, 15.5, len, 0.5, '#d8a838');
    m.word('GOLDEN NUGGET', len * 0.28, 13.8, len * 0.46, 2.7, SERIF, dark ? '#ffd860' : '#b8861e', '#4a2c06');
    m.word('GOLDEN NUGGET', len * 0.74, 13.8, len * 0.46, 2.7, SERIF, dark ? '#ffd860' : '#b8861e', '#4a2c06');
    for (let x = 6; x + 9 < len; x += 20) doors(m, x, 8, dark, '#c99a2e');
  },
  // upright fins of blue-green neon and white, the red oval with its script, and the gambling hall under it
  binions: (m, len, dark, g) => {
    m.box(0, 0, len, TALL, dark ? '#0c1418' : '#e8ece8');
    for (let x = 0.3; x + 1 < len; x += 2.4) {
      m.box(x, 5, 1.2, 11.4, dark ? '#14b8c8' : '#1f8a86');
      m.box(x + 0.5, 5.2, 0.2, 11, dark ? '#d8ffff' : '#d8e8e4');
    }
    for (const at of [0.2, 0.8]) {
      m.box(len * at - 6, 8, 12, 8, dark ? '#08282c' : '#146660');
      m.word('B', len * at, 13.6, 5, 4.4, SERIF, dark ? '#ffe9a0' : '#f0d080', '#3a2400');
      g.fillStyle = '#b01420';
      g.beginPath();
      g.ellipse(len * at * PX, (TALL - 9.6) * PX, 5.4 * PX, 1.5 * PX, 0, 0, Math.PI * 2);
      g.fill();
      m.word("Binion's", len * at, 9.6, 9, 2.2, SCRIPT, '#ffffff');
    }
    m.box(len * 0.34, 5.4, len * 0.32, 2.4, dark ? '#101828' : '#243048');
    m.word('GAMBLING  HALL', len * 0.5, 6.6, len * 0.3, 1.9, SERIF, dark ? '#ffffff' : '#f0f4f8');
    for (let x = 4; x + 7 < len; x += 17) doors(m, x, 6.5, dark, '#8a8f9a');
  },
  // gold lamps in ribs, the queens' crown colours
  fourQueens: (m, len, dark) => {
    m.box(0, 0, len, TALL, dark ? '#24102c' : '#5a3a62');
    windows(m, len, 11, TALL, dark, '#35404e', '#ffd58a');
    m.box(0, 4.6, len, 5.8, dark ? '#5a3404' : '#a8762a');
    for (let x = 0.2; x < len; x += 0.75) {
      m.box(x, 4.8, 0.28, 5.4, dark ? '#ffc93a' : '#e8bc4a');
      for (let y = 5; y < 10; y += 0.55) m.box(x + 0.05, y, 0.18, 0.18, dark ? '#fff4c0' : '#fff0b8');
    }
    m.box(0, 4.3, len, 0.45, '#e8c04a');
    m.box(0, 10.3, len, 0.45, '#e8c04a');
    for (let x = 5; x + 7 < len; x += 19) doors(m, x, 7, dark, '#c99a2e');
  },
  // red neon in upright stripes; its name stands on a flat board in front (below)
  fremont: (m, len, dark) => {
    m.box(0, 0, len, TALL, dark ? '#300608' : '#7a1c20');
    for (let x = 0.2; x < len; x += 0.9) m.box(x, 4.6, 0.3, 12, dark ? '#ff3a30' : '#c8403a');
    for (let x = 3; x + 6 < len; x += 14) doors(m, x, 5.5, dark, '#d8a838');
  },
  // black and red, the big D
  theD: (m, len, dark) => {
    m.box(0, 0, len, TALL, dark ? '#0e0a0c' : '#26202a');
    for (let x = 0; x < len; x += 3.2) m.box(x, 8, 0.22, 9, dark ? '#ff2a30' : '#8a1c22');
    m.box(0, 4.6, len, 3.2, '#b8121a');
    m.word('LAS VEGAS  •  CASINO HOTEL', len * 0.5, 6.2, len * 0.6, 1.6, NARROW, '#ffffff');
    for (const at of [0.2, 0.8]) {
      m.box(len * at - 6, 9, 12, 6.6, '#14080a');
      m.word('the D', len * at, 12.3, 10.5, 5.4, HEAVY, dark ? '#ff3038' : '#d81c24', '#ffffff');
    }
    for (let x = 5; x + 7 < len; x += 18) doors(m, x, 7, dark, '#9a9aa4');
  },
  // the new tower's base: bronze glass, warm bands, thin white letters
  circa: (m, len, dark) => {
    m.box(0, 0, len, TALL, dark ? '#1a1008' : '#4a3426');
    for (let y = 5.2; y < 16; y += 2.2) for (let x = 0.3; x + 2 < len; x += 2.4) m.box(x, y, 2.1, 1.9, dark && Math.floor(x + y) % 3 === 0 ? '#e88a40' : dark ? '#3a2410' : '#7a5a40');
    m.box(0, 4.4, len, 0.6, dark ? '#ff7a30' : '#b85a28');
    m.box(0, 16.2, len, 0.5, dark ? '#ff7a30' : '#b85a28');
    m.box(len * 0.5 - 13, 8.6, 26, 5.2, '#120a08');
    m.word('CIRCA', len * 0.5, 11.8, 22, 3.6, "300 100px 'Segoe UI Light', 'Segoe UI', sans-serif", '#ffffff');
    m.word('RESORT  &  CASINO  •  ADULTS ONLY', len * 0.5, 9.4, 22, 1, NARROW, dark ? '#ffb070' : '#e8c0a0');
    for (let x = 6; x + 10 < len; x += 22) doors(m, x, 10, dark, '#c08a50');
  },
  // the shop row facing The D
  eastShops: (m, len, dark) => {
    const shops = [
      { name: 'SOUVENIRS • T-SHIRTS', wall: '#d8b878', awning: '#1d5a8a' },
      { name: 'FROZEN DRINKS', wall: '#c8d8e0', awning: '#6a2a9a' },
      { name: 'FREMONT GRILL', wall: '#e0c8b0', awning: '#a81c1c' },
      { name: 'CANDY • GIFTS', wall: '#e8c8d8', awning: '#c02a72' },
    ];
    shops.forEach((s, i) => {
      const w = len / shops.length;
      const x = i * w;
      m.box(x, 0, w - 0.15, TALL, dark ? '#2a2630' : s.wall);
      windows(m, len, 0, 0, dark, '#000000', '#000000');
      for (let y = 9; y < 15; y += 3) for (let k = x + 1.4; k + 2 < x + w - 1; k += 3.6) m.box(k, y, 2, 1.9, dark && (k + y) % 3 < 1 ? '#ffd58a' : '#3a4652');
      m.box(x + 0.6, 0.5, w - 1.35, 3.6, dark ? '#ffe2a8' : '#44525e');
      for (let k = x + 1.4; k + 1 < x + w - 1; k += 1.7) m.box(k, 0.9, 0.9, 1.2 + (k % 1), ['#d8352b', '#2c6bd1', '#e8b020', '#2a9a6a'][Math.floor(k) % 4]);
      m.box(x + 0.3, 4.3, w - 0.75, 1, s.awning);
      m.word(s.name, x + w / 2, 6.7, w * 0.86, 1.7, HEAVY, dark ? '#ffffff' : '#2a1a20');
      doors(m, x + w / 2 - 1.3, 2.6, dark, '#5a5a64');
    });
  },
};

/** How far out from the mall's middle each front is painted: just clear of the mapped wall behind it. */
const FACE: Record<keyof typeof FRONTS, number> = { goldenGate: 12.4, pioneer: 10.2, goldenNugget: 10.5, fourQueens: 11, theD: 11, circa: -12, binions: -12.4, fremont: -12, eastShops: -11.6 };
/** The colour of each front's marquee. */
const TRIM: Record<keyof typeof FRONTS, number> = { goldenGate: 0x0f4632, pioneer: 0x6a3a18, goldenNugget: 0xc89a34, fourQueens: 0x7a4a9a, theD: 0xa8141c, circa: 0x5a3018, binions: 0x1a2a5a, fremont: 0x9a1a1c, eastShops: 0x3a3440 };
/** The doors' shops: [front, along it (share), label, hint, catalog]. */
const DOORS: readonly (readonly [keyof typeof FRONTS, number, string, string, string])[] = [
  ['goldenGate', 0.3, 'Golden Gate gift counter', 'chips, decks and a shrimp cocktail', 'fse-gift'],
  ['pioneer', 0.5, 'Pioneer Souvenirs', 'tiny hats and snow globes', 'fse-souvenirs'],
  ['goldenNugget', 0.5, 'Golden Nugget gift counter', 'something gold to bat around', 'fse-gift'],
  ['fourQueens', 0.5, 'Four Queens gift counter', 'chips, decks and cold mugs', 'fse-gift'],
  ['theD', 0.5, 'The D gift counter', 'chips, decks and cold mugs', 'fse-gift'],
  ['circa', 0.5, 'Circa gift counter', 'just inside the doors', 'fse-gift'],
  ['binions', 0.5, "Binion's gift counter", 'old Vegas, small and boxed', 'fse-gift'],
  ['fremont', 0.5, 'Fremont gift counter', 'chips, decks and a shrimp cocktail', 'fse-gift'],
  ['eastShops', 0.125, 'Fremont souvenirs', 'tiny hats and snow globes', 'fse-souvenirs'],
  ['eastShops', 0.375, 'Frozen drinks', 'by the yard', 'fse-frozen'],
  ['eastShops', 0.625, 'Fremont Grill', 'hot dogs at any hour', 'fse-grill'],
  ['eastShops', 0.875, 'Candy and gifts', 'small shiny things', 'fse-souvenirs'],
];
/** The carts between the columns: [s, side, sign, awning colour, catalog, hint]. */
export const CARTS: readonly (readonly [number, 1 | -1, string, number, string, string])[] = [
  [28, 1, 'FROZEN DRINKS', 0x7a2aa8, 'fse-frozen', 'walk with it'],
  [56, -1, 'SOUVENIRS', 0x1d6a9a, 'fse-souvenirs', 'tiny hats and dice'],
  [140, 1, 'HOT DOGS', 0xb82a1a, 'fse-grill', 'the footlong'],
  [168, -1, 'SUNGLASSES • HATS', 0x1a1a22, 'fse-souvenirs', 'look the part'],
  [252, 1, 'YARD DRINKS', 0x0f8a6a, 'fse-frozen', 'taller than him'],
  [308, -1, 'GIFTS', 0xc02a72, 'fse-souvenirs', 'something small'],
  [364, 1, 'LATE BITES', 0xd87a10, 'fse-grill', 'correct at any hour'],
  [392, -1, 'ICE COLD', 0x2a5ac8, 'fse-frozen', 'slush and footballs'],
];
export const CART_T = 8.6;

export function* buildFronts(b: DistrictBuilder, f: MallFrame, origin: { x: number; z: number }): Generator<string, void, void> {
  const sheet = new Sheet(b, 2048, true);
  const P = (s: number, t: number, y: number): V3 => f.local(s, t, y);
  const flat: Merger = new Merger();
  const mat = (color: number, more: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial => b.res.material(new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...more }));
  const gold = mat(0xd4a838, { metalness: 0.75, roughness: 0.32, emissive: 0x8a6210, emissiveIntensity: 0 });
  b.nightGlow(gold, 0, 0.55);
  const white = mat(0xf4f0e6);
  const bulb = mat(0xfff2c8, { emissive: 0xffdf90, emissiveIntensity: 0.2 });
  b.nightGlow(bulb, 0.2, 1.5);
  const blue = mat(0x2a8ab8, { emissive: 0x18c8e8, emissiveIntensity: 0.15 });
  b.nightGlow(blue, 0.15, 1.6);
  const trims = new Map<number, THREE.MeshStandardMaterial>();
  const trim = (color: number): THREE.MeshStandardMaterial => trims.get(color) ?? (trims.set(color, mat(color, { metalness: 0.3 })), trims.get(color)!);
  /** A box in the mall's frame. */
  const box = (m: THREE.Material, s: number, y: number, t: number, ds: number, h: number, dt: number): void => {
    const g = new THREE.BoxGeometry(ds, h, dt).translate(s, y, t);
    g.applyMatrix4(f.matrix);
    flat.add(g, m);
  };
  /** A piece of the sheet on a wall seen from the mall: the south wall's left is its east end, the north wall's its west. */
  const wall = (c: Cell, s0: number, s1: number, t: number, y0: number, y1: number): void => {
    const [l, r] = t > 0 ? [s1, s0] : [s0, s1];
    sheet.quad(c, P(l, t, y1), P(r, t, y1), P(r, t, y0), P(l, t, y0));
  };
  const part = (c: Cell, a: number, z: number): Cell => ({ ...c, u0: c.u0 + (c.u1 - c.u0) * a, u1: c.u0 + (c.u1 - c.u0) * z });
  const cell = (len: number, high: number, paint: (m: ReturnType<typeof metres>, g: Ctx, dark: boolean, w: number, h: number) => void): Cell =>
    sheet.cell(len * PX, high * PX, (g, w, h, dark) => paint(metres(g, h), g, dark, w, h));

  // --- the walls
  for (const key of Object.keys(FRONTS) as (keyof typeof FRONTS)[]) {
    const { s0, s1, side } = FRONTS[key];
    const len = s1 - s0;
    const t = FACE[key];
    const c = cell(len, TALL, (m, g, dark) => PAINT[key](m, len, dark, g));
    const bays = Math.max(1, Math.round(len / 6));
    if (key === 'fourQueens' || key === 'fremont') {
      // the fronts whose lamps bulge: each bay is a shallow curve standing out from the wall
      for (let i = 0; i < bays; i++) {
        for (let k = 0; k < 5; k++) {
          const [u0, u1] = [(i + k / 5) / bays, (i + (k + 1) / 5) / bays];
          const out = (k5: number): number => t - side * 0.9 * Math.sin((Math.PI * k5) / 5);
          const [a, z] = [s0 + len * u0, s0 + len * u1];
          const [ta, tz] = [out(k), out(k + 1)];
          // left and right as seen from the mall
          if (side > 0) sheet.quad(part(c, 1 - u1, 1 - u0), P(z, tz, TALL), P(a, ta, TALL), P(a, ta, 0), P(z, tz, 0));
          else sheet.quad(part(c, u0, u1), P(a, ta, TALL), P(z, tz, TALL), P(z, tz, 0), P(a, ta, 0));
        }
      }
    } else wall(c, s0, s1, t, 0, TALL);
    // the parapet, and the marquee with its lamps over the doors
    box(trim(TRIM[key]), (s0 + s1) / 2, TALL + 0.3, t, len, 0.7, 0.5);
    const lip = t - side * 1.7;
    box(trim(TRIM[key]), (s0 + s1) / 2, 4.6, t - side * 0.85, len, 0.35, 1.7);
    for (let s = s0 + 0.3; s < s1; s += 0.75) {
      box(key === 'binions' ? blue : bulb, s, 4.38, lip, 0.16, 0.16, 0.16);
      box(bulb, s, TALL + 0.75, t - side * 0.2, 0.14, 0.14, 0.14);
    }
    if (key === 'goldenNugget') {
      for (let s = s0 + 4; s < s1; s += 7.5) {
        const column = new THREE.CylinderGeometry(0.28, 0.32, 4.45, 10).translate(s, 2.22, lip);
        column.applyMatrix4(f.matrix);
        flat.add(column, white);
        box(gold, s, 4.3, lip, 0.8, 0.25, 0.8);
        box(gold, s, 0.2, lip, 0.8, 0.4, 0.8);
        const [x, , z] = f.local(s, lip);
        b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 4.4, true);
      }
    }
    if (key === 'binions') for (let s = s0; s <= s1; s += 12) box(blue, s, 10.8, t - side * 0.3, 0.16, 12, 0.16);
    yield 'fronts';
  }

  // --- the letters and boards that stand out over the walls
  const queens = cell(22, 5, (m, _g, dark) => {
    m.box(0, 0, 22, 5, '#2a1238');
    m.box(0.2, 0.2, 21.6, 4.6, dark ? '#3a1a4a' : '#4a2a5a');
    m.word('4 QUEENS', 11, 2.5, 20, 4, SERIF, '#ffffff', '#c89a34');
    for (let x = 0.5; x < 22; x += 0.8) for (const y of [0.25, 4.55]) m.box(x, y, 0.25, 0.25, '#ffe890');
  });
  wall(queens, FRONTS.fourQueens.s0 + 20, FRONTS.fourQueens.s0 + 42, FACE.fourQueens - 1.3, 10.6, 15.6);

  const name = cell(40, 6, (m, _g, dark) => {
    m.box(0, 0, 40, 6, dark ? '#6a0a10' : '#8c1c22');
    m.word("Sam Boyd's", 9, 5.2, 12, 1.3, SCRIPT, '#fff0d0');
    m.word('FREMONT', 20, 3.6, 30, 3, SLAB, dark ? '#fff6b0' : '#ffe68a', '#4a0408');
    m.box(11, 0.2, 18, 1.8, dark ? '#ffd020' : '#e8b820');
    m.word('CASINO', 20, 1.1, 15, 1.6, HEAVY, '#7a0c10');
    for (let x = 0.3; x < 40; x += 0.8) for (const y of [0.15, 5.6]) m.box(x, y, 0.25, 0.25, '#ffe890');
  });
  wall(name, FRONTS.fremont.s0 + 25, FRONTS.fremont.s0 + 65, FACE.fremont + 1.3, 8, 14);

  // --- Binion's horseshoe at the Casino Center corner: open downward, turned to face up the mall
  {
    const s = FRONTS.binions.s1 - 3;
    const t = FACE.binions + 2.4;
    const shoe = new THREE.TorusGeometry(3.3, 0.75, 10, 36, Math.PI * 1.45).rotateZ(-Math.PI * 0.225).rotateY(Math.PI * 0.25).translate(s, 10.4, t);
    shoe.applyMatrix4(f.matrix);
    flat.add(shoe, gold);
    const turn = new THREE.Matrix4().makeTranslation(s, 10.4, t).multiply(new THREE.Matrix4().makeRotationY(Math.PI * 0.25));
    for (let i = 0; i <= 26; i++) {
      const a = -Math.PI * 0.225 + (Math.PI * 1.45 * i) / 26;
      const g = new THREE.BoxGeometry(0.3, 0.3, 0.3).translate(3.3 * Math.cos(a), 3.3 * Math.sin(a), 0.82);
      g.applyMatrix4(turn).applyMatrix4(f.matrix);
      flat.add(g, bulb);
    }
    box(trim(0x1a2a5a), s - 1.6, 8, t - 1.6, 0.4, 7, 0.4);
  }

  // --- the Plaza's curved front, looking down the mall from across Main St
  {
    const high = 8;
    const front = cell(40, high, (m, _g, dark) => {
      m.box(0, 0, 40, high, dark ? '#6a4a14' : '#b89038');
      for (const y of [0.3, 1.1, 6.6, 7.4]) for (let x = 0.3; x < 40; x += 0.7) m.box(x, y, 0.3, 0.3, dark ? '#fff0b0' : '#fff4d0');
      for (let x = 0.5; x < 40; x += 1.6) m.box(x, 1.8, 0.35, 4.4, dark ? '#ffd870' : '#e8c874');
      m.box(11, 1.9, 18, 4.3, '#24103a');
      m.word('Plaza', 20, 4.4, 16, 3.6, SCRIPT, '#ff2a30', '#fff0d0');
      m.word('HOTEL  &  CASINO', 20, 2.4, 14, 0.9, NARROW, '#ffe8b0');
    });
    const n = 14;
    const bow = (i: number, y: number, out = 0): V3 => {
      const a = Math.PI / 2 - (Math.PI * i) / n;
      return P(-36 + (7 + out) * Math.cos(a), (17 + out) * Math.sin(a), y);
    };
    for (let i = 0; i < n; i++) sheet.quad(part(front, i / n, (i + 1) / n), bow(i, 14), bow(i + 1, 14), bow(i + 1, 6), bow(i, 6));
    for (let i = 0; i <= n * 3; i++) {
      for (const [y, out] of [[5.85, 0.15], [14.2, 0.15], [15.2, -1.2], [16, -2.8]]) {
        const [x, py, z] = bow(i / 3, y, out);
        flat.add(new THREE.BoxGeometry(0.28, 0.28, 0.28).translate(x, py, z), bulb);
      }
    }
    for (const [y, out] of [[15.2, -1.2], [16, -2.8], [16.6, -4.6]]) {
      for (let i = 0; i < n; i++) {
        const [a, z] = [bow(i, y, out), bow(i + 1, y, out)].map((p) => new THREE.Vector3(...p));
        const g = new THREE.CylinderGeometry(0.16, 0.16, a.distanceTo(z), 5);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), z.clone().sub(a).normalize()));
        flat.add(g.translate((a.x + z.x) / 2, (a.y + z.y) / 2, (a.z + z.z) / 2), gold);
      }
    }
    for (const i of [1, 4, 10, 13]) {
      const [x, , z] = bow(i, 0, -0.6);
      flat.add(new THREE.CylinderGeometry(0.35, 0.4, 6, 10).translate(x, 3, z), white);
      b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 6, true);
    }
    yield 'Plaza';
  }

  // --- Slotzilla's face: a slot machine eleven floors tall
  {
    const face = cell(11, 34, (m, g, dark) => {
      m.box(0, 0, 11, 34, dark ? '#2a0e0a' : '#5a2a1c');
      for (let y = 26; y < 33; y += 3) for (let x = 0.8; x < 10; x += 2.3) m.box(x, y, 1.6, 2, dark ? '#ffd890' : '#2c3640');
      m.box(0.6, 20.6, 9.8, 4, '#140806');
      m.word('SLOTZILLA', 5.5, 22.6, 9.2, 3, SLAB, dark ? '#ffe14a' : '#f0c840', '#8a1408');
      m.box(0.8, 12, 9.4, 7, '#c89a34');
      for (let i = 0; i < 3; i++) {
        m.box(1.3 + i * 2.9, 12.6, 2.6, 5.8, '#f8f4ea');
        m.word('7', 2.6 + i * 2.9, 15.5, 2, 4, SERIF, '#d81820', '#4a0408');
      }
      for (let i = 0; i < 24; i++) {
        g.fillStyle = dark ? '#ffd23a' : '#d8a828';
        g.beginPath();
        g.arc((1 + ((i * 4.3) % 9)) * PX, 34 * PX - (6 + Math.floor(i / 8) * 1.4 + (i % 3) * 0.3) * PX, 0.55 * PX, 0, Math.PI * 2);
        g.fill();
      }
      for (const x of [1.2, 9.8]) {
        m.box(x - 0.5, 9.5, 1, 1.3, '#ff3aa0');
        m.box(x - 0.35, 7.4, 0.7, 2.1, '#3ad8ff');
        m.box(x - 0.25, 10.8, 0.5, 0.6, '#ffc8a0');
      }
      m.box(2.6, 0, 5.8, 4.4, '#140806');
      m.word('ZIP LINE TICKETS', 5.5, 5.1, 7, 1, NARROW, '#ffffff');
      m.box(3.1, 0.2, 4.8, 3.4, dark ? '#ffd890' : '#3a4656');
    });
    sheet.quad(face, P(486.85, -5.5, 34), P(486.85, 5.5, 34), P(486.85, 5.5, 0), P(486.85, -5.5, 0));
    const [wx, wz] = mallAt(484, 0);
    shop(b, origin, wx, wz, 'Slotzilla ticket window', 'the gift shelf under the zip line', 'fse-souvenirs');
  }

  // --- Vegas Vic across from Circa, and Vickie kicking at Circa's door: cut-out neon figures seen from both ways along the mall
  const figure = (paint: (g: Ctx, w: number, h: number, dark: boolean) => void, s: number, t: number, wide: number, y0: number, high: number): void => {
    const c = sheet.cell(wide * 30, high * 30, paint);
    const [t0, t1] = [t - wide / 2, t + wide / 2];
    sheet.quad(c, P(s, t0, y0 + high), P(s, t1, y0 + high), P(s, t1, y0), P(s, t0, y0));
    sheet.quad(c, P(s + 0.12, t1, y0 + high), P(s + 0.12, t0, y0 + high), P(s + 0.12, t0, y0), P(s + 0.12, t1, y0));
    box(trim(0x22242a), s + 0.06, y0 / 2, t, 0.1, y0 + 1, 0.4);
    const [px, , pz] = f.local(s + 0.06, t);
    b.collider(px - 0.2, px + 0.2, pz - 0.2, pz + 0.2, 0, y0, true);
  };
  const shapes = (g: Ctx, w: number, h: number) => ({
    poly(color: string, ...p: number[]): void {
      g.fillStyle = color;
      g.strokeStyle = '#fff6c8';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(p[0] * w, p[1] * h);
      for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] * w, p[i + 1] * h);
      g.closePath();
      g.fill();
      g.stroke();
    },
    dot(color: string, x: number, y: number, r: number): void {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x * w, y * h, r * w, 0, Math.PI * 2);
      g.fill();
    },
  });
  figure((g, w, h) => {
    const s = shapes(g, w, h);
    s.poly('#2a5acc', 0.3, 0.58, 0.7, 0.58, 0.72, 0.9, 0.55, 0.9, 0.5, 0.68, 0.45, 0.9, 0.28, 0.9); // jeans
    s.poly('#6a3414', 0.24, 0.9, 0.45, 0.9, 0.45, 0.97, 0.18, 0.97); // boots
    s.poly('#6a3414', 0.55, 0.9, 0.73, 0.9, 0.8, 0.97, 0.55, 0.97);
    s.poly('#e87820', 0.28, 0.3, 0.72, 0.3, 0.7, 0.58, 0.3, 0.58); // the orange checked shirt
    for (let y = 0.33; y < 0.57; y += 0.045) s.poly('#ffd040', 0.3, y, 0.7, y, 0.7, y + 0.01, 0.3, y + 0.01);
    s.poly('#e87820', 0.72, 0.31, 0.95, 0.2, 0.92, 0.13, 0.66, 0.34); // the waving arm
    s.dot('#f0b890', 0.93, 0.125, 0.07);
    s.poly('#e87820', 0.28, 0.31, 0.12, 0.5, 0.2, 0.56, 0.34, 0.38);
    s.poly('#d81e1e', 0.4, 0.29, 0.6, 0.29, 0.5, 0.36); // neckerchief
    s.dot('#f0b890', 0.5, 0.22, 0.15);
    s.dot('#1a1a1a', 0.45, 0.205, 0.018);
    s.dot('#1a1a1a', 0.56, 0.205, 0.018);
    s.poly('#f4f0e8', 0.56, 0.255, 0.86, 0.275, 0.86, 0.29, 0.56, 0.27); // his cigarette
    s.poly('#e8e0c0', 0.12, 0.16, 0.3, 0.13, 0.33, 0.03, 0.67, 0.03, 0.7, 0.13, 0.88, 0.16, 0.5, 0.19); // the hat
    type(g, 'HOWDY PARDNER', w * 0.5, h * 0.99, w * 0.9, h * 0.035, { font: HEAVY, color: '#ff3a30' });
  }, 66, FACE.pioneer - 3.2, 6, 5.2, 12);
  figure((g, w, h) => {
    const s = shapes(g, w, h);
    s.poly('#f0b890', 0.44, 0.55, 0.58, 0.58, 0.4, 0.93, 0.3, 0.9); // the standing leg
    s.poly('#f0b890', 0.52, 0.52, 0.62, 0.6, 0.95, 0.42, 0.9, 0.35); // the kicking one
    s.poly('#ffffff', 0.86, 0.33, 0.98, 0.42, 0.99, 0.3, 0.9, 0.27);
    s.poly('#ffffff', 0.28, 0.87, 0.42, 0.91, 0.36, 0.98, 0.18, 0.96);
    s.poly('#e8243a', 0.34, 0.34, 0.6, 0.34, 0.66, 0.58, 0.4, 0.6);
    s.poly('#f0b890', 0.36, 0.36, 0.12, 0.24, 0.1, 0.29, 0.34, 0.43);
    s.poly('#f0b890', 0.58, 0.36, 0.78, 0.2, 0.83, 0.23, 0.62, 0.44);
    s.dot('#f0b890', 0.47, 0.25, 0.13);
    s.poly('#e8c040', 0.34, 0.22, 0.3, 0.36, 0.4, 0.33, 0.4, 0.22);
    s.poly('#ffffff', 0.2, 0.19, 0.36, 0.17, 0.4, 0.08, 0.58, 0.08, 0.62, 0.17, 0.78, 0.19, 0.49, 0.22);
    type(g, 'Vickie', w * 0.68, h * 0.8, w * 0.55, h * 0.09, { font: SCRIPT, color: '#ff4fa0' });
  }, 58, FACE.circa + 2.9, 5, 5.2, 8);

  // --- the carts between the columns
  for (const [s, side, name, color, catalog, hint] of CARTS) {
    const t = side * CART_T;
    const front = t - side * 1;
    const cart = trim(color);
    box(white, s, 0.55, t, 3, 1.1, 1.5);
    box(cart, s, 0.55, front + side * 0.2, 3.08, 0.8, 0.1);
    box(cart, s, 2.75, t, 3.5, 0.18, 2.3);
    for (const ds of [-1.45, 1.45]) for (const dt of [-0.65, 0.65]) box(white, s + ds, 1.9, t + dt, 0.08, 1.6, 0.08);
    for (let k = -1.1; k <= 1.1; k += 0.55) {
      box(trim([0xd8352b, 0x2c6bd1, 0xe8b020, 0x2a9a6a][Math.round((k + 1.1) / 0.55) % 4]), s + k, 1.35, t, 0.28, 0.5, 0.28);
    }
    for (let k = -1.7; k <= 1.7; k += 0.42) box(bulb, s + k, 2.64, t - side * 1.12, 0.1, 0.1, 0.1);
    const sign = cell(3.4, 0.8, (m) => {
      m.box(0, 0, 3.4, 0.8, `#${color.toString(16).padStart(6, '0')}`);
      m.word(name, 1.7, 0.4, 3.2, 0.62, HEAVY, '#ffffff');
    });
    wall(sign, s - 1.7, s + 1.7, t - side * 1.17, 2.85, 3.65);
    const [x, , z] = f.local(s, t);
    b.collider(x - 1.3, x + 1.3, z - 1.3, z + 1.3, 0, 1.2, true);
    const [wx, wz] = mallAt(s, t - side * 2.3);
    shop(b, origin, wx, wz, name.split(' •')[0].toLowerCase().replace(/^./, (c) => c.toUpperCase()) + ' cart', hint, catalog);
  }

  // --- the doors
  for (const [key, along, label, hint, catalog] of DOORS) {
    const { s0, s1, side } = FRONTS[key];
    const [wx, wz] = mallAt(s0 + (s1 - s0) * along, FACE[key] - side * 1.6);
    shop(b, origin, wx, wz, label, hint, catalog);
  }
  yield 'shops';

  adopt(b, flat.flush(b as WorldBuilder));
  yield* sheet.build(0, 0.8, { alphaTest: 0.5 });
}
