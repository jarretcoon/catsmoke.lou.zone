// The walls of the old motels (motelRow.district.ts): rooms with their doors, windows with the cooler under them, arches, an office all of glass. Every picture
// shows two bays of a side from its ground to its eaves, by day and by night, in the motel's own paint (motelRowPlan.ts).
import type * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Ctx } from './heroParisKit.ts';
import { BAY } from './motelRowPlan.ts';
import type { Skin } from './motelRowPlan.ts';
import { HEAVY, SANS, disc, fill, type } from './placeKit.ts';
import { look, run } from './roadsideKit.ts';
import type { Paint } from './roadsideKit.ts';

/** What a picture shows on each floor. */
export type Face = 'rooms' | 'windows' | 'arches' | 'office' | 'glass' | 'shop' | 'screen' | 'lobby' | 'cafe' | 'hall';

const lampGlow = (g: Ctx, x: number, y: number, r: number): void => {
  const s = g.createRadialGradient(x, y, 1, x, y, r);
  s.addColorStop(0, 'rgba(255,214,140,0.85)');
  s.addColorStop(1, 'rgba(255,190,110,0)');
  g.fillStyle = s;
  g.fillRect(x - r, y - r * 0.6, r * 2, r * 1.9);
};
/** The wall itself: plaster, or painted blocks; `m` pixels to the metre. */
function ground(g: Ctx, w: number, h: number, dark: boolean, s: Skin, m: number): void {
  fill(g, s.wall[dark ? 1 : 0], 0, 0, w, h);
  const r = run(53);
  for (let i = 0; i < 160; i++) fill(g, r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)', r() * w, r() * h, 7, 4);
  if (s.base) {
    const [foot, bw, bh] = [h - s.base[0] * m, 0.24 * m, 0.085 * m];
    fill(g, s.base[dark ? 2 : 1], 0, foot, w, h - foot);
    for (let y = h, k = 0; y > foot; y -= bh, k++) {
      fill(g, 'rgba(0,0,0,0.16)', 0, y - 1, w, 1);
      for (let x = k % 2 ? 0 : bw / 2; x < w; x += bw) fill(g, r() < 0.3 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)', x, y - bh, bw - 1, bh - 1);
    }
  }
  if (!s.brick) return;
  const [bw, bh] = [0.4 * m, 0.2 * m];
  for (let y = 0, k = 0; y < h; y += bh, k++) {
    fill(g, 'rgba(0,0,0,0.10)', 0, h - y, w, 1);
    for (let x = k % 2 ? 0 : bw / 2; x < w; x += bw) fill(g, 'rgba(0,0,0,0.08)', x, h - y - bh, 1, bh);
  }
}
/** A window `ww` by `wh` metres with its curtains, its foot at `foot`; a cooler under it if there is room. */
function pane(g: Ctx, dark: boolean, s: Skin, m: number, x: number, foot: number, ww: number, wh: number, on: boolean, cooler: boolean): void {
  const y = foot - 0.82 * m - wh * m;
  fill(g, dark ? 'rgba(20,18,16,0.75)' : s.frame, x - 0.07 * m, y - 0.07 * m, (ww + 0.14) * m, (wh + 0.14) * m);
  fill(g, dark ? (on ? '#ffc878' : '#141a22') : '#566870', x, y, ww * m, wh * m);
  if (!dark) fill(g, 'rgba(190,214,226,0.35)', x, y, ww * m, wh * 0.35 * m);
  const n = Math.round(ww / 0.2);
  for (let q = 0; q < n; q++) if (dark ? on : q < n * 0.3 || q > n * 0.66) fill(g, dark ? (q % 2 ? 'rgba(255,226,170,0.4)' : 'rgba(150,90,40,0.35)') : q % 2 ? '#d5c8ae' : '#c3b493', x + (q * ww * m) / n, y, (ww * m) / n - 1, wh * m);
  fill(g, dark ? '#24221f' : s.frame, x + (ww / 2) * m - 1, y, 3, wh * m);
  if (!cooler) return;
  fill(g, dark ? '#2e2b27' : '#b8b3a6', x + (ww / 2 - 0.5) * m, foot - 0.68 * m, m, 0.46 * m);
  for (let q = 0; q < 6; q++) fill(g, 'rgba(0,0,0,0.28)', x + (ww / 2 - 0.45) * m, foot - (0.64 - q * 0.07) * m, 0.9 * m, 1.5);
}

/** What the people behind a lobby's glass wear, by day (behind a dark pane) and by night. */
const WORN = [['#46535a', '#6a3a3a'], ['#59605c', '#2f4a5c'], ['#3a4238', '#5a5c34'], ['#6b6660', '#8a6a4a'], ['#4d4450', '#54304a']] as const;
/** Bays of glass from the floor to the ceiling: tables, lamps, people behind it, sitting and standing. */
function parlour(g: Ctx, w: number, h: number, m: number, dark: boolean, s: Skin, y0: number, y1: number): void {
  fill(g, dark ? '#24221f' : s.frame, 0, h - y1 * m, w, (y1 - y0) * m);
  const r = run(677);
  const n = 6 * Math.round(w / (m * BAY * 2));
  for (let i = 0; i < n; i++) {
    const [x, pw] = [(i * w) / n + 0.05 * m, w / n - 0.1 * m];
    const [top, tall] = [h - (y1 - 0.08) * m, (y1 - y0 - 0.14) * m];
    const sky = g.createLinearGradient(0, top, 0, top + tall);
    sky.addColorStop(0, dark ? '#ffd9a0' : '#7d929c');
    sky.addColorStop(1, dark ? '#8a5a30' : '#2f3b41');
    g.fillStyle = sky;
    g.fillRect(x, top, pw, tall);
    fill(g, dark ? '#4a2f1a' : '#262f33', x + pw * 0.12, h - (y0 + 0.75) * m, pw * 0.76, 0.07 * m);
    fill(g, dark ? '#4a2f1a' : '#262f33', x + pw * 0.46, h - (y0 + 0.72) * m, pw * 0.08, 0.6 * m);
    if (r() < 0.45) {
      const [at, up, worn] = [x + pw * (0.24 + r() * 0.5), r() < 0.4 ? 0.42 : r() * 0.08, WORN[Math.floor(r() * WORN.length)][dark ? 1 : 0]];
      const foot = h - (y0 + (up > 0.3 ? 0.1 : 0.6)) * m, neck = h - (y0 + 1.08 + up) * m;
      disc(g, dark ? ['#5a3a24', '#8a5a3c', '#3c2618'][i % 3] : '#3a4549', at, neck - 0.13 * m, 0.105 * m);
      g.fillStyle = worn;
      g.beginPath();
      g.moveTo(at - 0.2 * m, foot);
      g.lineTo(at - 0.19 * m, neck + 0.09 * m);
      g.quadraticCurveTo(at - 0.17 * m, neck, at, neck);
      g.quadraticCurveTo(at + 0.17 * m, neck, at + 0.19 * m, neck + 0.09 * m);
      g.lineTo(at + 0.2 * m, foot);
      g.fill();
    }
    disc(g, dark ? '#fff4d4' : '#a9b8be', x + pw * 0.6, h - (y1 - 0.42) * m, 0.09 * m);
    if (!dark) fill(g, 'rgba(214,232,240,0.20)', x, top, pw * 0.4, tall);
  }
}
/** A wall of pierced blocks between white piers. */
const screen = (s: Skin): Paint => (g, w, h, dark) => {
  const m = w / (BAY * 2);
  ground(g, w, h, dark, s, m);
  const [y0, y1, q] = [0.3, Math.max(1.4, h / m - 0.4), 0.3];
  for (let i = 0; i < 2; i++) for (let x = i * BAY + 0.5; x < i * BAY + 3.5 - 0.01; x += q) for (let y = y0; y < y1 - q * 0.6; y += q) {
    const [px, py, d] = [(x + q / 2) * m, h - (y + q / 2) * m, q * 0.5 * m];
    fill(g, dark ? 'rgba(255,214,150,0.10)' : 'rgba(0,0,0,0.10)', px - d, py - d, d * 2, d * 2);
    g.fillStyle = dark ? '#1c1a17' : '#5b564e';
    g.beginPath();
    g.moveTo(px - d * 0.8, py);
    g.lineTo(px, py - d * 0.8);
    g.lineTo(px + d * 0.8, py);
    g.lineTo(px, py + d * 0.8);
    g.fill();
    fill(g, s.wall[dark ? 1 : 0], px - d * 0.14, py - d, d * 0.28, d * 2);
    fill(g, s.wall[dark ? 1 : 0], px - d, py - d * 0.14, d * 2, d * 0.28);
  }
  if (dark) for (const x of [0, BAY]) lampGlow(g, x * m, h - 1.9 * m, 1.6 * m);
};
/** A lobby all glass at the ground, windows on the floors over it. */
const lobby = (s: Skin, floors: readonly number[], long: number): Paint => (g, w, h, dark) => {
  const m = w / (BAY * 2 * long);
  ground(g, w, h, dark, s, m);
  parlour(g, w, h, m, dark, s, 0.45, 2.7);
  const r = run(419);
  for (const y0 of floors.slice(1)) for (let i = 0; i < 2 * long; i++) pane(g, dark, s, m, (i * BAY + 1.05) * m, h - y0 * m, 1.9, 1.3, r() < 0.4, false);
};
/** Tall glass from the floor nearly to the ceiling: the hall of a big hotel. */
const hall = (s: Skin, long: number): Paint => (g, w, h, dark) => {
  const m = w / (BAY * 2 * long);
  ground(g, w, h, dark, s, m);
  parlour(g, w, h, m, dark, s, 0.12, h / m - 0.7);
};
/** A cafe's glass under a gallery of rooms. */
const cafe = (s: Skin, floors: readonly number[], first: number): Paint => (g, w, h, dark) => {
  rooms(s, floors, first)(g, w, h, dark);
  parlour(g, w, h, w / (BAY * 2), dark, s, 0.05, 2.6);
};

/** Two bays of rooms: a door, its number, a lamp, a window with a cooler. */
const rooms = (s: Skin, floors: readonly number[], first: number): Paint => (g, w, h, dark) => {
  const m = w / (BAY * 2);
  ground(g, w, h, dark, s, m);
  const r = run(311 + first);
  floors.forEach((y0, f) => {
    const foot = h - y0 * m;
    for (let i = 0; i < 2; i++) {
      const x = i * BAY * m;
      fill(g, dark ? 'rgba(20,18,16,0.6)' : s.frame, x + 0.34 * m, foot - 2.16 * m, 1.02 * m, 2.16 * m);
      fill(g, s.door[dark ? 1 : 0], x + 0.41 * m, foot - 2.09 * m, 0.88 * m, 2.09 * m);
      for (const y of [1.9, 0.95]) fill(g, 'rgba(0,0,0,0.10)', x + 0.52 * m, foot - y * m, 0.66 * m, 0.72 * m);
      disc(g, '#cdb26a', x + 1.2 * m, foot - 1.0 * m, 3.5);
      fill(g, dark ? '#b8a67c' : '#f6f0dc', x + 0.68 * m, foot - 1.78 * m, 0.34 * m, 0.17 * m);
      type(g, String((f + 1) * 100 + first + i + f * 2), x + 0.85 * m, foot - 1.69 * m, 0.3 * m, 0.13 * m, { font: SANS, color: '#2a2622' });
      pane(g, dark, s, m, x + 1.95 * m, foot, 1.6, 1.24, r() < 0.45, true);
      const [lx, ly] = [x + 1.62 * m, foot - 1.98 * m];
      if (dark) lampGlow(g, lx, ly, 1.3 * m);
      disc(g, dark ? '#fff2cc' : '#f4ecd0', lx, ly, 4.5);
    }
  });
};
const windows = (s: Skin, floors: readonly number[]): Paint => (g, w, h, dark) => {
  const m = w / (BAY * 2);
  ground(g, w, h, dark, s, m);
  const r = run(907);
  floors.forEach((y0) => {
    for (let i = 0; i < 2; i++) pane(g, dark, s, m, (i * BAY + 1.15) * m, h - y0 * m, 1.7, 1.26, r() < 0.4, true);
  });
};
/** Wide windows under round arches, a base of grey stone. */
const arches = (s: Skin, floors: readonly number[]): Paint => (g, w, h, dark) => {
  const m = w / (BAY * 2);
  ground(g, w, h, dark, s, m);
  for (let i = 0; i < 2; i++) {
    const [cx, half, spring] = [(i + 0.5) * BAY * m, 1.62 * m, h - 1.95 * m];
    const shape = (grow: number): void => {
      g.beginPath();
      g.moveTo(cx - half - grow, h - 0.8 * m);
      g.lineTo(cx - half - grow, spring);
      g.ellipse(cx, spring, half + grow, 1.02 * m + grow, 0, Math.PI, 0);
      g.lineTo(cx + half + grow, h - 0.8 * m);
      g.closePath();
      g.fill();
    };
    g.fillStyle = dark ? '#26231f' : '#9a968e';
    shape(0.1 * m);
    g.fillStyle = dark ? '#ffcf8a' : '#4c5a62';
    shape(0);
    g.save();
    g.beginPath();
    g.rect(cx - half, h - 3.1 * m, half * 2, 2.3 * m);
    g.clip();
    // what is behind it: a lobby, a lamp, people's heads
    fill(g, dark ? 'rgba(120,66,26,0.55)' : 'rgba(30,38,42,0.5)', cx - half, h - 1.5 * m, half * 2, 0.7 * m);
    for (const q of [-0.5, 0.5]) disc(g, dark ? '#fff2cc' : '#6f7d84', cx + q * half, h - 2.35 * m, 0.11 * m);
    for (const q of [-1, 0, 1]) fill(g, dark ? '#26231f' : '#b8b4ac', cx + q * half * 0.36 - 2, h - 3.1 * m, 4, 2.3 * m);
    g.restore();
    if (dark) lampGlow(g, i * BAY * m, h - 2.4 * m, 1.4 * m);
  }
  // the base
  const top = 0.8;
  fill(g, dark ? '#24231f' : '#77756f', 0, h - top * m, w, top * m);
  for (let k = 0; k < 6; k++) for (let x = (k % 2) * 0.16 * m; x < w; x += 0.32 * m) fill(g, dark ? '#2f2d29' : k % 3 ? '#8d8b84' : '#a19e96', x + 1, h - (k + 1) * (top / 6) * m + 1, 0.32 * m - 2, (top / 6) * m - 2);
  if (floors.length > 1) fill(g, 'rgba(0,0,0,0.1)', 0, 0, w, 2);
};
/** An office: a low wall, glass to the ceiling, coloured panels in every other pane. */
const office = (s: Skin): Paint => (g, w, h, dark) => {
  const m = w / (BAY * 2);
  ground(g, w, h, dark, s, m);
  const [y0, y1] = [0.75, Math.min(2.65, h / m - 0.28)];
  for (let i = 0; i < 6; i++) {
    const [x, pw] = [(i * w) / 6 + 0.06 * m, w / 6 - 0.12 * m];
    const panel = i % 3 === 0;
    fill(g, panel ? s.door[dark ? 1 : 0] : dark ? '#ffd596' : '#5d7078', x, h - y1 * m, pw, (y1 - y0) * m);
    if (panel) continue;
    if (!dark) fill(g, 'rgba(200,222,230,0.4)', x, h - y1 * m, pw, (y1 - y0) * 0.4 * m);
    fill(g, dark ? '#8a5a30' : '#3f4a4e', x, h - 1.25 * m, pw, 0.5 * m);
    disc(g, dark ? '#fff4d4' : '#8b999c', x + pw * 0.5, h - 2.3 * m, 0.09 * m);
    if (i % 2) fill(g, dark ? '#4a3524' : '#333d40', x + pw * 0.3, h - 1.75 * m, 0.34 * m, 0.55 * m);
  }
  if (dark) return;
  fill(g, 'rgba(0,0,0,0.12)', 0, h - y0 * m, w, 2);
};
/** Sheets of black glass in thin frames, over a base of stone. */
const black = (s: Skin, floors: readonly number[]): Paint => (g, w, h, dark) => {
  const m = w / (BAY * 2);
  ground(g, w, h, dark, s, m);
  fill(g, dark ? '#15161a' : '#2c3136', 0, 0, w, h - 0.7 * m);
  const sky = g.createLinearGradient(0, 0, w, h);
  sky.addColorStop(0, dark ? 'rgba(255,190,110,0.10)' : 'rgba(150,176,196,0.42)');
  sky.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h - 0.7 * m);
  if (dark) for (let i = 0; i < 4; i += 3) fill(g, 'rgba(255,196,120,0.55)', (i * w) / 4 + 3, h - 2.6 * m, w / 4 - 6, 1.8 * m);
  for (let i = 0; i <= 4; i++) fill(g, dark ? '#0b0b0d' : '#15171a', (i * w) / 4 - 2, 0, 4, h - 0.7 * m);
  for (const y of [...floors.slice(1), 1.4]) fill(g, dark ? '#0b0b0d' : '#15171a', 0, h - y * m, w, 4);
};

/** Shop glass in a white front, dark open arches in the floor over it. */
const shop = (s: Skin, floors: readonly number[]): Paint => (g, w, h, dark) => {
  const m = w / (BAY * 2);
  ground(g, w, h, dark, s, m);
  const up = floors[1] ?? 3.4;
  fill(g, dark ? '#4a4640' : '#f0ede4', 0, h - up * m, w, up * m);
  for (let i = 0; i < 2; i++) {
    const x = i * BAY * m;
    fill(g, dark ? '#26231f' : '#8a8780', x + 0.35 * m, h - 2.55 * m, 3.3 * m, 2.15 * m);
    fill(g, dark ? '#ffd08a' : '#55666e', x + 0.42 * m, h - 2.48 * m, 3.16 * m, 2.01 * m);
    if (!dark) fill(g, 'rgba(200,222,230,0.35)', x + 0.42 * m, h - 2.48 * m, 3.16 * m, 0.8 * m);
    // a gown and a dark suit in the window
    for (const [q, c] of i ? [[1.1, '#f8f4ec'], [2.5, '#24262c']] as const : [[1.3, '#24262c'], [2.7, '#f4dfe4']] as const) {
      fill(g, dark ? c : '#8f9a9c', x + q * m, h - 1.75 * m, 0.34 * m, 0.5 * m);
      g.beginPath();
      g.moveTo(x + (q + 0.17) * m, h - 1.5 * m);
      g.lineTo(x + (q - 0.12) * m, h - 0.52 * m);
      g.lineTo(x + (q + 0.46) * m, h - 0.52 * m);
      g.fill();
    }
    if (dark) lampGlow(g, x + 2 * m, h - 2.75 * m, 1.6 * m);
    if (!floors[1]) continue;
    g.fillStyle = dark ? '#1a1206' : '#5a3a10';
    g.beginPath();
    g.moveTo(x + 0.6 * m, h - (up + 0.95) * m);
    g.lineTo(x + 0.6 * m, h - (up + 1.9) * m);
    g.quadraticCurveTo(x + 2 * m, h - (up + 2.55) * m, x + 3.4 * m, h - (up + 1.9) * m);
    g.lineTo(x + 3.4 * m, h - (up + 0.95) * m);
    g.fill();
    fill(g, dark ? '#3a2408' : '#8a5a18', x + 1.5 * m, h - (up + 0.75) * m, m, 0.42 * m);
  }
};

/** The picture of two bays of a side. `first`: the number on its first door. `long`: so many times two bays of a lobby or a hall, that a big hotel's front does not show the same guest in every one. */
export function wallOf(b: DistrictBuilder, key: string, s: Skin, face: Face, floors: readonly number[], eaves: number, first = 1, long = 1): THREE.MeshStandardMaterial {
  const paint: Record<Face, () => Paint> = {
    rooms: () => rooms(s, floors, first), windows: () => windows(s, floors), arches: () => arches(s, floors), office: () => office(s), glass: () => black(s, floors), shop: () => shop(s, floors),
    screen: () => screen(s), hall: () => hall(s, long), lobby: () => lobby(s, floors, long), cafe: () => cafe(s, floors, first),
  };
  return look(b, `motel ${key} ${face} ${floors.length} ${eaves} ${first} ${long}`, 512 * long, Math.round((512 / (BAY * 2)) * eaves), paint[face](), { night: 0.8, rough: face === 'glass' ? 0.25 : 0.85 });
}

/** A bare wall, 8 metres by 8. */
export const bare = (b: DistrictBuilder, key: string, s: Skin): THREE.MeshStandardMaterial => look(b, `motel ${key} bare`, 256, 256, (g, w, h, dark) => {
  ground(g, w, h, dark, s, w / 8);
  if (!dark) return;
  const up = g.createLinearGradient(0, h, 0, h * 0.4);
  up.addColorStop(0, s.wash);
  up.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = up;
  g.fillRect(0, 0, w, h);
}, { night: 0.7 });

/** Asphalt of a motel's yard, 4 metres of it. */
export const asphalt = (b: DistrictBuilder): THREE.MeshStandardMaterial => look(b, 'motel yard', 256, 256, (g, w, h, dark) => {
  fill(g, dark ? '#17181a' : '#66645f', 0, 0, w, h);
  const r = run(29);
  for (let i = 0; i < 900; i++) fill(g, r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)', r() * w, r() * h, 2, 2);
}, { night: 0.35, rough: 0.95 });

// ---------------------------------------------------------------- rails

/** Clay tiles in rows, four metres of them. */
export const clay = (b: DistrictBuilder, c: number): THREE.MeshStandardMaterial => look(b, `motel clay ${c}`, 512, 512, (g, w, h, dark) => {
  const of = (k: number): string => `rgb(${[c >> 16, (c >> 8) & 255, c & 255].map((v) => Math.min(255, Math.round(v * k * (dark ? 0.3 : 1)))).join(',')})`;
  const r = run(61);
  const [cw, rh] = [w / 18, h / 11];
  for (let j = 0; j < 11; j++) for (let i = 0; i < 18; i++) {
    const k = 0.9 + r() * 0.26;
    fill(g, of(k * 0.6), i * cw, j * rh, cw, rh);
    fill(g, of(k), i * cw + cw * 0.18, j * rh, cw * 0.64, rh - 3);
    fill(g, of(k * 1.16), i * cw + cw * 0.34, j * rh, cw * 0.2, rh - 4);
    fill(g, of(0.42), i * cw, (j + 1) * rh - 3, cw, 3);
  }
}, { night: 0.5, rough: 0.9 });

export type Rail = 'bars' | 'crossed' | 'boards' | 'lattice' | 'lines';
/** Two bays of a rail, clear between its bars. */
export const railOf = (kind: Rail, iron: string): Paint => (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const c = iron;
  const shut = (x: number, y: number, ww: number, hh: number): void => {
    fill(g, c, x, y, ww, hh);
    if (dark) fill(g, 'rgba(0,0,0,0.62)', x, y, ww, hh);
  };
  shut(0, 0, w, h * 0.09);
  shut(0, h * 0.88, w, h * 0.09);
  if (kind === 'lines') {
    // rods along it, a dark disc in the middle of each bay
    for (const y of [0.26, 0.42, 0.58, 0.74]) shut(0, h * y, w, h * 0.045);
    for (let i = 0; i <= 4; i++) shut((i * w) / 4 - 3, 0, 6, h * 0.95);
    for (const x of [0.25, 0.75]) disc(g, dark ? '#0c1c22' : '#24424e', w * x, h * 0.5, h * 0.27);
  } else if (kind === 'bars') for (let i = 0; i < 26; i++) shut(((i + 0.5) * w) / 26 - 2, 0, 4, h * 0.95);
  else if (kind === 'boards') for (let i = 0; i < 18; i++) shut((i * w) / 18 + 2, h * 0.05, w / 18 - 5, h * 0.88);
  else {
    const n = kind === 'crossed' ? 6 : 22;
    const drop = kind === 'crossed' ? 1 : 3;
    g.strokeStyle = c;
    g.lineWidth = kind === 'crossed' ? 5 : 2.6;
    const lines = (): void => {
      g.beginPath();
      for (let i = -drop; i < n + drop; i++) {
        g.moveTo((i * w) / n, h * 0.06);
        g.lineTo(((i + drop) * w) / n, h * 0.92);
        g.moveTo(((i + drop) * w) / n, h * 0.06);
        g.lineTo((i * w) / n, h * 0.92);
      }
      g.stroke();
    };
    lines();
    if (dark) {
      g.strokeStyle = 'rgba(0,0,0,0.62)';
      lines();
    }
    if (kind === 'crossed') for (let i = 0; i <= n; i++) shut((i * w) / n - 3, 0, 6, h * 0.95);
  }
};

// ---------------------------------------------------------------- the office door, boards on the wall

/** A glass door with a lit room behind it. */
export const officeDoor = (c: string): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#ffd596' : '#5c6d74', 0, 0, w, h);
  if (!dark) fill(g, 'rgba(200,222,230,0.35)', 0, 0, w, h * 0.4);
  fill(g, dark ? '#9a6a3a' : '#40494c', 0, h * 0.62, w, h * 0.38);
  for (const x of [0, 0.485, 0.955]) fill(g, '#d2d4d2', w * x, 0, w * 0.045, h);
  for (const y of [0, 0.95]) fill(g, '#d2d4d2', 0, h * y, w, h * 0.05);
  for (const x of [0.4, 0.55]) fill(g, '#8a8c8a', w * x, h * 0.48, w * 0.03, h * 0.2);
  fill(g, c, w * 0.1, h * 0.2, w * 0.33, h * 0.1);
  type(g, 'OPEN', w * 0.265, h * 0.252, w * 0.28, h * 0.075, { font: HEAVY, color: '#ffffff' });
  type(g, '24 HRS', w * 0.73, h * 0.3, w * 0.28, h * 0.06, { font: SANS, color: dark ? '#7a2018' : '#e8ecec' });
};
/** One word, or two lines, on a board of its own colour. */
export const plaque = (lines: readonly string[], back: string, ink: string, font: string = HEAVY): Paint => (g, w, h, dark) => {
  fill(g, back, 0, 0, w, h);
  if (dark && back !== '#ffffff') fill(g, 'rgba(0,0,0,0.25)', 0, 0, w, h);
  lines.forEach((l, i) => type(g, l, w / 2, (h * (i + 0.5)) / lines.length, w * 0.9, (h / lines.length) * 0.72, { font, color: ink }));
};
/** The big flowers on the Tod's wall. */
export const hibiscus: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4c4633' : '#f4ecd0', 0, 0, w, h);
  g.strokeStyle = dark ? '#1d4a2a' : '#3f9a4c';
  g.lineWidth = w * 0.022;
  g.beginPath();
  g.moveTo(w * 0.62, h);
  g.quadraticCurveTo(w * 0.3, h * 0.62, w * 0.62, h * 0.3);
  g.stroke();
  for (const [x, y, a, s] of [[0.42, 0.7, -0.6, 1], [0.6, 0.62, 0.7, 0.8], [0.36, 0.86, -0.9, 0.9], [0.72, 0.84, 0.5, 1]] as const) {
    g.fillStyle = dark ? '#2a6a38' : '#58b050';
    g.beginPath();
    g.ellipse(w * x, h * y, w * 0.15 * s, w * 0.055 * s, a, 0, Math.PI * 2);
    g.fill();
  }
  const [cx, cy, r] = [w * 0.62, h * 0.27, w * 0.2];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    g.fillStyle = dark ? '#a02a22' : i % 2 ? '#e8463a' : '#f05a48';
    g.beginPath();
    g.ellipse(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.66, r * 0.44, a, 0, Math.PI * 2);
    g.fill();
  }
  disc(g, dark ? '#c89a30' : '#ffd84a', cx, cy, r * 0.16);
};
/** Doodles in neon paint on the Super 8's tower. */
export const doodles: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#24282b' : '#b4c0c4', 0, 0, w, h);
  g.strokeStyle = dark ? 'rgba(150,170,178,0.4)' : 'rgba(40,56,62,0.35)';
  g.lineWidth = 2;
  const r = run(83);
  for (let i = 0; i < 70; i++) {
    const [x, y] = [r() * w, r() * h];
    g.beginPath();
    g.arc(x, y, 5 + r() * 12, r() * 6, r() * 6 + 3);
    g.stroke();
  }
  const ink = ['#f04a8a', '#f7b52c', '#3fc0d8', '#6ad05a', '#ff6a3a', '#a46af0'];
  g.lineWidth = w * 0.014;
  const at = (i: number): [number, number, number] => [w * (0.14 + (i % 4) * 0.24), h * (0.13 + Math.floor(i / 4) * 0.25), w * 0.085];
  for (let i = 0; i < 16; i++) {
    const [x, y, s] = at(i);
    g.strokeStyle = ink[i % 6];
    g.beginPath();
    if (i % 5 === 0) { // a sun
      g.arc(x, y, s * 0.5, 0, Math.PI * 2);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.moveTo(x + Math.cos(a) * s * 0.65, y + Math.sin(a) * s * 0.65); g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); }
    } else if (i % 5 === 1) { // a heart
      g.moveTo(x, y + s * 0.8); g.bezierCurveTo(x - s * 1.4, y - s * 0.2, x - s * 0.5, y - s, x, y - s * 0.3); g.bezierCurveTo(x + s * 0.5, y - s, x + s * 1.4, y - s * 0.2, x, y + s * 0.8);
    } else if (i % 5 === 2) { // a star
      for (let k = 0; k <= 5; k++) { const a = (k * 4 * Math.PI) / 5 - Math.PI / 2; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * s, y + Math.sin(a) * s); }
    } else if (i % 5 === 3) { // a card with a diamond
      g.rect(x - s * 0.6, y - s * 0.85, s * 1.2, s * 1.7); g.moveTo(x, y - s * 0.4); g.lineTo(x + s * 0.3, y); g.lineTo(x, y + s * 0.4); g.lineTo(x - s * 0.3, y); g.closePath();
    } else { // a glass with a straw
      g.moveTo(x - s * 0.7, y - s * 0.6); g.lineTo(x + s * 0.7, y - s * 0.6); g.lineTo(x, y + s * 0.2); g.closePath(); g.moveTo(x, y + s * 0.2); g.lineTo(x, y + s * 0.8); g.moveTo(x - s * 0.4, y + s * 0.8); g.lineTo(x + s * 0.4, y + s * 0.8);
    }
    g.stroke();
  }
};
/** Prickly pears under the Bungalows' windows. */
export const cactus: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const r = run(131);
  for (let i = 0; i < 46; i++) {
    const [x, y, s] = [r() * w, h * (0.34 + r() * 0.62), h * (0.12 + r() * 0.1)];
    g.fillStyle = (dark ? ['#1c4a3a', '#245a44', '#17402f'] : ['#3f9a78', '#58b088', '#2f8264'])[i % 3];
    g.beginPath();
    g.ellipse(x, y, s * 0.8, s, (r() - 0.5) * 0.9, 0, Math.PI * 2);
    g.fill();
    if (i % 4 === 0) disc(g, dark ? '#8a3a5a' : '#e85a8a', x + s * 0.3, y - s * 0.9, s * 0.18);
  }
};
