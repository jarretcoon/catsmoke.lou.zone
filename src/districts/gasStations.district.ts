// The gas stations of the side streets: the map gives each one's roof and nothing under it. Here are the branded canopy with its lamps, the islands with their
// pumps, the price sign by the street, and people filling up (their cars are to be had). Where: data/street/gas-stations.json (scripts/gas-stations.mjs).
import * as THREE from 'three';
import STATIONS from '../../data/street/gas-stations.json';
import { hashString, makeRng } from '../streaming/rng.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { Kit, vcMat } from '../world/interiorKit';
import { PLANTING_NEAR } from './seenFrom.ts';
import { lit, picture } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import type { Lanes } from './laneClear.ts';
import { HEAVY, SANS, SERIF, disc, fill, type } from './placeKit.ts';
import { plantLotCars } from './s2LotCars.ts';
import type { LotCar } from './s2LotCarSelect.ts';
import { standers } from './standers.ts';
import type { Stander } from './standers.ts';

export interface Station {
  id: string;
  brand: string;
  /** The middle of the roof, the way it runs (`rotation.y`), its length and width. */
  x: number;
  z: number;
  yaw: number;
  l: number;
  w: number;
  /** The price sign: where, and the way its faces look. */
  sign: number[] | null;
}

interface Brand {
  /** The roof's edge and the letters on it. */
  bg: string;
  fg: string;
  band: string;
  text: string;
  font: string;
  pump: number;
}
const BRANDS: Readonly<Record<string, Brand>> = {
  Arco: { bg: '#1d4f9e', fg: '#ffffff', band: '#e8742a', text: 'ARCO', font: HEAVY, pump: 0x1d4f9e },
  Shell: { bg: '#fbce07', fg: '#dd1d21', band: '#dd1d21', text: 'Shell', font: HEAVY, pump: 0xfbce07 },
  Chevron: { bg: '#f4f5f6', fg: '#0b5aa5', band: '#0b5aa5', text: 'Chevron', font: SANS, pump: 0x0b5aa5 },
  Standard: { bg: '#f4f5f6', fg: '#c8202f', band: '#0b5aa5', text: 'STANDARD', font: SANS, pump: 0xc8202f },
  Texaco: { bg: '#16181b', fg: '#ffffff', band: '#e2231a', text: 'TEXACO', font: SANS, pump: 0xe2231a },
  '7-Eleven': { bg: '#f7f6f2', fg: '#00704a', band: '#ee7624', text: '7-ELEVEN', font: HEAVY, pump: 0x00704a },
  'Circle K': { bg: '#da291c', fg: '#ffffff', band: '#ff8a1f', text: 'CIRCLE K', font: HEAVY, pump: 0xda291c },
  Rebel: { bg: '#b8141c', fg: '#ffffff', band: '#17181b', text: 'Rebel', font: SERIF, pump: 0xb8141c },
};
const brandOf = (s: Station): Brand => BRANDS[s.brand] ?? BRANDS.Rebel;

const H = 5.7;
const EDGE = 0.95;
const under = H - EDGE;
const S = 512;
/** Where things are on the station's one sheet, pixels. */
const CELL = { edge: [0, 0, 512, 80], price: [0, 80, 256, 432], pump: [256, 80, 128, 256], rule: [384, 80, 128, 128], top: [384, 208, 128, 56], plain: [390, 280, 8, 8], pick: [256, 336, 256, 176] } as const;
type Cell = readonly [number, number, number, number];

function sheet(b: DistrictBuilder, s: Station, prices: readonly number[]): THREE.CanvasTexture {
  const c = brandOf(s);
  return picture(b, S, S, (g: Ctx) => {
    fill(g, '#eceded', 0, 0, S, S);
    // the edge of the roof, one name to every length of it
    {
      const [x, y, w, h] = CELL.edge;
      fill(g, c.bg, x, y, w, h);
      if (s.brand === '7-Eleven') ['#ee7624', '#d62031', '#00704a'].forEach((q, i) => fill(g, q, x, y + h * (0.16 + i * 0.25), w, h * 0.17));
      else fill(g, c.band, x, y + h * 0.8, w, h * 0.2);
      if (s.brand === '7-Eleven') fill(g, c.bg, 156, y, 200, h);
      type(g, c.text, 256, y + h * (s.brand === '7-Eleven' ? 0.5 : 0.42), 190, h * 0.56, { font: c.font, color: c.fg });
    }
    // the price sign
    {
      const [x, y, w, h] = CELL.price;
      fill(g, '#1b1d20', x, y, w, h);
      fill(g, c.bg, x + 6, y + 6, w - 12, h * 0.3);
      fill(g, c.band, x + 6, y + 6 + h * 0.27, w - 12, h * 0.03);
      type(g, c.text, x + w / 2, y + h * 0.15, w * 0.84, h * 0.17, { font: c.font, color: c.fg });
      ['REGULAR', 'PLUS', 'DIESEL'].forEach((name, i) => {
        const top = y + h * (0.34 + i * 0.2);
        fill(g, '#f3f3ef', x + 6, top, w * 0.4, h * 0.18);
        type(g, name, x + 6 + w * 0.2, top + h * 0.09, w * 0.36, h * 0.07, { font: SANS, color: i === 2 ? '#0c6b34' : '#22262c' });
        fill(g, '#050506', x + w * 0.44, top, w * 0.53, h * 0.18);
        type(g, prices[i].toFixed(2), x + w * 0.66, top + h * 0.09, w * 0.4, h * 0.15, { font: SANS, color: i === 2 ? '#3df07a' : '#ff4a2c' });
        type(g, '9', x + w * 0.92, top + h * 0.055, w * 0.08, h * 0.07, { font: SANS, color: i === 2 ? '#3df07a' : '#ff4a2c' });
      });
      fill(g, c.band, x + 6, y + h * 0.945, w - 12, h * 0.04);
    }
    // the face of a pump: the screen, the grades' buttons, the card slot and the holsters
    {
      const [x, y, w, h] = CELL.pump;
      fill(g, '#dfe1e2', x, y, w, h);
      fill(g, c.bg, x, y, w, h * 0.13);
      type(g, c.text, x + w / 2, y + h * 0.065, w * 0.8, h * 0.08, { font: c.font, color: c.fg });
      fill(g, '#14181c', x + 10, y + h * 0.17, w - 20, h * 0.2);
      type(g, '$  0.00', x + w / 2, y + h * 0.22, w * 0.6, h * 0.07, { font: SANS, color: '#c9f4d2' });
      type(g, '0.000 GAL', x + w / 2, y + h * 0.31, w * 0.6, h * 0.05, { font: SANS, color: '#c9f4d2' });
      ['87', '89', '91'].forEach((t, i) => {
        fill(g, ['#f0f0ec', '#2a62b8', '#c22026'][i], x + 10 + i * 37, y + h * 0.41, 33, h * 0.12);
        type(g, t, x + 26 + i * 37, y + h * 0.47, 26, h * 0.075, { font: HEAVY, color: i ? '#ffffff' : '#1c2024' });
      });
      fill(g, '#3a3f45', x + 10, y + h * 0.57, 40, h * 0.12);
      fill(g, '#0c0d0f', x + 15, y + h * 0.625, 30, 4);
      for (let i = 0; i < 12; i++) fill(g, '#8d949a', x + 62 + (i % 3) * 17, y + h * 0.57 + Math.floor(i / 3) * 10, 12, 7);
      fill(g, '#c9cccd', x + 8, y + h * 0.75, w - 16, h * 0.2);
      type(g, 'PREPAY CASH INSIDE', x + w / 2, y + h * 0.8, w * 0.78, h * 0.04, { font: SANS, color: '#2b2f34' });
      type(g, 'CARD HERE', x + w / 2, y + h * 0.88, w * 0.5, h * 0.05, { font: SANS, color: '#b3261e' });
    }
    {
      const [x, y, w, h] = CELL.rule;
      fill(g, '#ffffff', x, y, w, h);
      fill(g, '#c81e1e', x, y, w, h * 0.24);
      type(g, 'NO SMOKING', x + w / 2, y + h * 0.12, w * 0.9, h * 0.15, { font: HEAVY, color: '#ffffff' });
      disc(g, '#c81e1e', x + w / 2, y + h * 0.56, h * 0.25);
      disc(g, '#ffffff', x + w / 2, y + h * 0.56, h * 0.19);
      fill(g, '#22262c', x + w * 0.33, y + h * 0.54, w * 0.27, h * 0.05);
      fill(g, '#e2731e', x + w * 0.6, y + h * 0.54, w * 0.05, h * 0.05);
      g.save();
      g.translate(x + w / 2, y + h * 0.56);
      g.rotate(0.78);
      fill(g, '#c81e1e', -h * 0.21, -h * 0.026, h * 0.42, h * 0.052);
      g.restore();
      type(g, 'THIS MEANS YOU', x + w / 2, y + h * 0.91, w * 0.86, h * 0.1, { font: SANS, color: '#22262c' });
    }
    {
      const [x, y, w, h] = CELL.top;
      fill(g, c.bg, x, y, w, h);
      type(g, c.text, x + w / 2, y + h / 2, w * 0.84, h * 0.6, { font: c.font, color: c.fg });
    }
    // what hangs between the pumps: a picture of what the shop has
    {
      const [x, y, w, h] = CELL.pick;
      fill(g, c.band, x, y, w, h);
      disc(g, 'rgba(255,255,255,0.22)', x + w * 0.27, y + h * 0.56, h * 0.42);
      fill(g, '#ffffff', x + w * 0.17, y + h * 0.26, w * 0.2, h * 0.6);
      fill(g, '#c8202f', x + w * 0.17, y + h * 0.42, w * 0.2, h * 0.26);
      fill(g, '#22262c', x + w * 0.15, y + h * 0.2, w * 0.24, h * 0.08);
      type(g, '99¢', x + w * 0.7, y + h * 0.36, w * 0.5, h * 0.46, { font: HEAVY, color: '#ffffff' });
      type(g, 'ANY SIZE COFFEE', x + w * 0.7, y + h * 0.72, w * 0.52, h * 0.16, { font: SANS, color: '#ffffff' });
    }
  }, false);
}

function on(g: THREE.BufferGeometry, [x, y, w, h]: Cell): THREE.BufferGeometry {
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 0.5 + uv.getX(i) * (w - 1)) / S, 1 - (y + 0.5 + (1 - uv.getY(i)) * (h - 1)) / S);
  return g;
}

/** What a pump says to a cat with a lit cigarette. */
const LINES = [
  'NO SMOKING, says the pump. It is looking right at you, Lou.',
  'Please extinguish all cigarettes, says the pump. Lou pretends he cannot read.',
  'Would you like a car wash today? the pump asks. Lou washes himself.',
  'Your card could not be read. It is a paw.',
  'See cashier, says the pump. The cashier has seen enough of you.',
];

function* build(b: DistrictBuilder, s: Station, road: Lanes): Generator<string, void, void> {
  const R = makeRng(hashString(s.id));
  const regular = 3.89 + Math.floor(R() * 60) / 100;
  const prices = [regular, regular + 0.3, regular + 0.2 + Math.floor(R() * 30) / 100];
  const art = sheet(b, s, prices);
  yield 'gas station signs';
  const signs = lit(b, { map: art, emissiveMap: art, vertexColors: true, roughness: 0.5 }, 0.06, 0.85);
  const paint = vcMat(0.6);
  const metal = vcMat(0.4, 0.5);
  // (the deck overhead is lit from the concrete below, which the sun's one bounce does not do here)
  const ceiling = lit(b, { color: 0xf2f4f5, emissive: 0xf2f4f5, vertexColors: true, roughness: 0.7 }, 0.22, 0.42);
  const lamp = lit(b, { color: 0xffffff, emissive: 0xf4f8ff, vertexColors: true, roughness: 0.4 }, 0.25, 2.2);
  const c = brandOf(s);
  const k = new Kit();
  const [cos, sin] = [Math.cos(s.yaw), Math.sin(s.yaw)];
  /** From the station's own numbers (x along the roof) to the district's: the same for both, since the district stands on its middle. */
  const at = (x: number, z: number): [number, number] => [x * cos + z * sin, -x * sin + z * cos];
  const free = (x: number, z: number, r: number): boolean => { const [dx, dz] = at(x, z); return !road.blocks(s.x + dx, s.z + dz, r); };
  const block = (x: number, z: number, w: number, d: number, h: number, wall = true): void => {
    // (turned boxes are solid as small squares, so that he is stopped where the thing is)
    const n = Math.max(1, Math.round(Math.max(w, d) / 0.7));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5;
      const [px, pz] = at(x + (w > d ? t * w : 0), z + (w > d ? 0 : t * d));
      const r = w > d ? Math.max(w / n, d) / 2 : Math.max(d / n, w) / 2;
      b.collider(px - r, px + r, pz - r, pz + r, 0, h, wall);
    }
  };
  const [L, W] = [s.l, s.w];
  const islands = Math.max(1, Math.round(L / 8.4));
  const crew: Stander[] = [];
  const cars: LotCar[] = [];
  const pumps: [number, number][] = [];

  k.at(0, 0, 0, s.yaw, () => {
    // the roof: a flat white deck in a lit band of the brand's colours
    k.box(paint, 0xe9ebec, 0, H - 0.12, 0, L - 0.2, 0.1, W - 0.2);
    k.box(ceiling, 0xffffff, 0, under + 0.06, 0, L - 0.1, 0.12, W - 0.1);
    for (const [run, off, ry] of [[L, W / 2, 0], [L, W / 2, Math.PI], [W, L / 2, Math.PI / 2], [W, L / 2, -Math.PI / 2]] as const) {
      const n = Math.max(1, Math.round(run / 9));
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) / n - 0.5) * run;
        const g = on(new THREE.PlaneGeometry(run / n, EDGE), CELL.edge);
        k.add(g, signs, 0xffffff, t * Math.cos(ry) + off * Math.sin(ry), H - EDGE / 2, -t * Math.sin(ry) + off * Math.cos(ry), ry);
      }
      k.box(metal, 0xc9cdd0, off * Math.sin(ry), H + 0.02, off * Math.cos(ry), run + 0.08, 0.05, 0.12, ry);
    }
    // lamps let into its underside
    const [nx, nz] = [Math.max(2, Math.round(L / 4.4)), W > 8 ? 3 : 2];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const [x, z] = [((i + 0.5) / nx - 0.5) * L, ((j + 0.5) / nz - 0.5) * W];
      k.box(metal, 0xb9bec2, x, under - 0.02, z, 0.74, 0.05, 0.74);
      k.box(lamp, 0xffffff, x, under - 0.04, z, 0.6, 0.04, 0.6);
    }
    // the concrete the cars stand on
    k.box(vcMat(0.92), 0xb7b3a9, 0, -0.06, 0, L - 0.6, 0.1, W - 0.6);

    for (let i = 0; i < islands; i++) {
      const long = Math.min(W - 2.4, W > 9 ? 5.4 : 3.6);
      const fits = (q: number): boolean => Math.abs(q) < L / 2 - 0.5 && [-long / 2, 0, long / 2].every((z) => free(q, z, 0.7));
      // evenly along the roof, moved over where a drive runs through
      const even = ((i + 0.5) / islands - 0.5) * L;
      const x = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.5, -2.5, 3, -3].map((d) => even + d).find(fits) ?? even;
      // a post at the middle of each island, or where the drive leaves room for one
      const post = [0, long * 0.3, -long * 0.3, W / 2 - 0.5, 0.5 - W / 2].find((z) => free(x, z, 0.5));
      if (post !== undefined) {
        k.box(paint, 0xf1f2f2, x, under / 2, post, 0.36, under, 0.36);
        k.box(paint, c.pump, x, 1.05, post, 0.4, 1.7, 0.4);
        block(x, post, 0.4, 0.4, under);
      }
      if (!fits(x)) continue;
      k.box(paint, 0xcfccc3, x, 0.08, 0, 1.15, 0.16, long);
      for (const e of [-1, 1]) {
        k.cyl(paint, 0xe8b923, x, 0.08, (e * long) / 2, 0.575, 0.575, 0.16, 16);
        for (const q of [-0.32, 0.32]) k.cyl(metal, 0xe8b923, x + q, 0.62, (e * (long + 0.3)) / 2, 0.075, 0.075, 1.05, 10);
      }
      const spots = long > 4.4 ? [-1.55, 1.55] : [-1.05, 1.05];
      for (const z of spots) {
        k.box(paint, 0xd9dbdc, x, 1.02, z, 0.5, 1.74, 0.94);
        k.box(paint, c.pump, x, 2.02, z, 0.56, 0.3, 1);
        k.box(metal, 0x8b9096, x, 0.2, z, 0.56, 0.12, 1);
        for (const side of [-1, 1]) {
          k.add(on(new THREE.PlaneGeometry(0.86, 1.66), CELL.pump), signs, 0xffffff, x + side * 0.256, 1.02, z, (side * Math.PI) / 2);
          k.add(on(new THREE.PlaneGeometry(0.96, 0.28), CELL.top), signs, 0xffffff, x + side * 0.286, 2.02, z, (side * Math.PI) / 2);
          // a nozzle in its holster at the pump's end, and its hose
          const e = side * 0.54;
          k.box(metal, 0x17191c, x + side * 0.1, 1.24, z + e, 0.1, 0.34, 0.12);
          k.box(paint, [0x1a7a3c, 0x20242a][side > 0 ? 1 : 0], x + side * 0.1, 1.36, z + e + side * 0.03, 0.09, 0.14, 0.17);
          const hose = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.1, 1.12, 0.56], [0.26, 0.62, 0.66], [0.3, 0.44, 0.52], [0.24, 0.9, 0.5], [0.12, 1.86, 0.5]].map(([hx, hy, hz]) => new THREE.Vector3(side * hx, hy, side * hz))), 14, 0.022, 5);
          k.add(hose, metal, 0x141518, x, 0, z);
        }
        block(x, z, 0.6, 1, 2.17);
        pumps.push([x, z]);
      }
      // between them: the bin, the bucket for the windscreen, and the sign everybody but one reads
      const mid = post === 0 ? 0.62 : 0;
      if (long > 4.4) {
        k.cyl(paint, 0x2d3136, x, 0.62, mid === 0 ? 0.1 : -mid, 0.22, 0.2, 0.9, 12);
        k.box(paint, 0x1f5fa0, x, 0.34, mid === 0 ? -0.5 : mid, 0.3, 0.34, 0.24);
        k.cyl(metal, 0xc9cdd0, x + 0.08, 0.72, mid === 0 ? -0.5 : mid, 0.012, 0.012, 0.6, 6, 0, 0, 0.2);
      }
      if (post !== undefined) for (const side of [-1, 1]) {
        k.add(on(new THREE.PlaneGeometry(0.62, 0.62), CELL.rule), signs, 0xffffff, x, 2.6, post + side * 0.19, side > 0 ? 0 : Math.PI);
        if (long > 4.4) k.add(on(new THREE.PlaneGeometry(1.25, 0.86), CELL.pick), signs, 0xffffff, x + side * 0.2, 3.5, post, (side * Math.PI) / 2);
      }
      // cars at about half the pumps, their people beside them
      for (const side of [-1, 1]) {
        if (R() > 0.56) continue;
        const kind = R() < 0.4 ? 0 : R() < 0.55 ? 1 : R() < 0.75 ? 3 : 2;
        const cz = (R() - 0.5) * 0.8;
        if (Math.abs(x + side * 2.05) > L / 2 + 2 || ![-2, 0, 2].every((d) => free(x + side * 2.05, cz + d, 1.2))) continue;
        const [px, pz] = at(x + side * 2.05, cz);
        cars.push({ x: px, z: pz, yaw: s.yaw + (R() < 0.5 ? 0 : Math.PI), kind, color: [0xe8eaed, 0x48505c, 0xa8242c, 0x244e86, 0x7b828c, 0x16181b][Math.floor(R() * 6)] });
        if (R() < 0.65) {
          const [wx, wz] = at(x + side * 0.86, spots[0] + 0.2);
          crew.push({ x: wx, y: 0, z: wz, yaw: s.yaw + (side * Math.PI) / 2, pose: (['hold', 'phone', 'pockets'] as const)[Math.floor(R() * 3)] });
        }
      }
    }
  });
  yield 'gas station pumps';

  // the price sign, its two faces looking up and down the street
  if (s.sign) {
    const [sx, sz, turn] = [s.sign[0] - s.x, s.sign[1] - s.z, s.sign[2]];
    k.at(sx, 0, sz, turn, () => {
      for (const e of [-0.86, 0.86]) k.box(metal, 0xd5d8da, e, 1.7, 0, 0.2, 3.4, 0.2);
      k.box(paint, 0x8f8a80, 0, 0.22, 0, 2.7, 0.44, 0.8);
      k.box(paint, 0x23262a, 0, 5.0, 0, 2.5, 4.1, 0.42);
      for (const ry of [0, Math.PI]) k.add(on(new THREE.PlaneGeometry(2.4, 4), CELL.price), signs, 0xffffff, 0, 5.0, ry ? -0.216 : 0.216, ry);
    });
    b.collider(sx - 1.1, sx + 1.1, sz - 1.1, sz + 1.1, 0, 0.44, false);
    for (const e of [-0.86, 0.86]) b.collider(sx + Math.cos(turn) * e - 0.16, sx + Math.cos(turn) * e + 0.16, sz - Math.sin(turn) * e - 0.16, sz - Math.sin(turn) * e + 0.16, 0, 7, true);
  }
  const group = new THREE.Group();
  k.flush(group);
  group.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  b.add(group);
  yield 'gas station roof';

  // the lamps' light on the ground, after dark
  const soft = picture(b, 64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 6, 32, 32, 32);
    for (const [t, v] of [[0, 190], [0.55, 120], [1, 0]] as const) r.addColorStop(t, `rgb(${v},${v},${Math.round(v * 0.96)})`);
    fill(g, '#000000', 0, 0, 64, 64);
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  }, false);
  const thrown = b.res.material(new THREE.MeshBasicMaterial({ map: soft, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const pool = new THREE.Mesh(b.res.geometry(new THREE.PlaneGeometry(L + 9, W + 9).rotateX(-Math.PI / 2)), thrown);
  pool.rotation.y = s.yaw;
  pool.position.y = 0.03;
  pool.renderOrder = 3;
  pool.name = 'gas/lamplight';
  b.add(pool);
  b.every((_dt, _t, night) => {
    thrown.opacity = night * 0.42;
    pool.visible = night > 0.02;
  });

  plantLotCars(b, cars);
  standers(b, 'pumps', crew);
  let said = Math.floor(R() * LINES.length);
  pumps.slice(0, 6).forEach(([x, z], i) => {
    const [px, pz] = at(x, z);
    b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(px, 0, pz), radius: 1.5, label: `Pump ${i + 1}`, hint: 'gas, no smoking', say: () => LINES[said++ % LINES.length] });
  });
  yield 'gas station people';
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const list = STATIONS as unknown as Station[];
  const ids = list.map((s) => `gas-${s.id.replace('/', '-')}`);
  if (registry.has(ids[0])) return ids;
  const road = await lanes();
  const open = await clearing(registry); // nothing of theirs stands in a traffic lane
  list.forEach((s, i) => {
    const reach = Math.max(s.l, s.w) / 2 + 4;
    const [sx, sz] = s.sign ?? [s.x, s.z];
    open.add({
      id: ids[i],
      bounds: { minX: Math.min(s.x - reach, sx - 2), maxX: Math.max(s.x + reach, sx + 2), minZ: Math.min(s.z - reach, sz - 2), maxZ: Math.max(s.z + reach, sz + 2) },
      origin: { x: s.x, z: s.z },
      version: 1,
      near: PLANTING_NEAR,
      estimate: { vertices: 26000, geometryMB: 2, canvasMB: 2 },
      build: (b) => build(b, s, road),
    });
  });
  return ids;
}
