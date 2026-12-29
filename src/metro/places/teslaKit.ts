// What the two Tesla stores share: the name in letters that stand off the wall, showroom glass with cars behind it, the solid shell, and the cars put out before the door.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { Frame, box } from '../../districts/heroChapelKit.ts';
import { showCars } from '../../districts/exhibitCars.ts';
import type { ShownCar } from '../../districts/exhibitCars.ts';
import type { Vend } from '../../garage.ts';
import type { Faces } from '../../districts/heroFaces.ts';
import { fill } from '../../districts/placeKit.ts';
import type { Paint } from '../../districts/placeKit.ts';
import type { Blocked, Spot } from './valleyKit.ts';

export const RED = 0xc4161f;
/** How high the walk before a store lies: a curb over the car park. */
export const CURB = 0.11;
type Stroke = readonly [x0: number, x1: number, y0: number, y1: number];
/** Its letters, each one wide and 0.78 high, in strokes. */
const T = 0.17;
const LETTERS: readonly (readonly Stroke[])[] = [
  [[0, 1, 0.61, 0.78], [0.4, 0.6, 0, 0.55]],
  [[0, 1, 0.61, 0.78], [0, 1, 0.305, 0.475], [0, 1, 0, T]],
  [[0, 1, 0.61, 0.78], [0, T, 0.305, 0.61], [0, 1, 0.305, 0.475], [1 - T, 1, 0, 0.305], [0, 1, 0, T]],
  [[0, T, 0, 0.78], [T, 1, 0, T]],
  [[0, 1, 0.61, 0.78], [0, 1, 0.305, 0.475], [0, T, 0, 0.305], [1 - T, 1, 0, 0.305]],
];
const STEP = 1.72;
/** How wide the name is for a height. */
export const nameWide = (h: number): number => ((LETTERS.length - 1) * STEP + 1) * (h / 0.78);

/** The name, its middle at u, its foot at y, `h` high, `d` thick, standing out from depth v. */
export function nameOn(f: Faces, F: Frame, u: number, y: number, h: number, v: number, d: number, c: number): void {
  const k = h / 0.78;
  const left = u - nameWide(h) / 2;
  for (const [i, letter] of LETTERS.entries()) for (const [x0, x1, y0, y1] of letter) box(f, F, left + (i * STEP + x0) * k, left + (i * STEP + x1) * k, y + y0 * k, y + y1 * k, v, v + d, c, false);
}
/** The same, painted on a board. */
export const namePaint = (g: Parameters<Paint>[0], cx: number, cy: number, h: number, color: string): void => {
  const k = h / 0.78;
  const left = cx - nameWide(h) / 2;
  for (const [i, letter] of LETTERS.entries()) for (const [x0, x1, y0, y1] of letter) fill(g, color, left + (i * STEP + x0) * k, cy + h / 2 - y1 * k, (x1 - x0) * k, (y1 - y0) * k);
};

/** Showroom glass: bars, a white room with rows of lamps, and a car standing in it, seen from the side. */
export const showroom = (cols: number, car: string | null, rail = 0): Paint => (g, w, h, dark) => {
  const room = g.createLinearGradient(0, 0, 0, h);
  for (const [c, at] of dark ? ([['#f4f1ea', 0], ['#d9d6d0', 0.6], ['#a9a7a3', 1]] as const) : ([['#6d7a84', 0], ['#3a444c', 0.5], ['#262c31', 1]] as const)) room.addColorStop(at, c);
  g.fillStyle = room;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3; i++) for (let x = (i % 2) * 24; x < w; x += 48) fill(g, dark ? '#ffffff' : 'rgba(255,255,255,0.5)', x, h * (0.07 + i * 0.055), 30, 3);
  fill(g, dark ? '#8d8a86' : '#1c2125', 0, h * 0.86, w, h * 0.14);
  if (car) {
    const [x, y, s] = [w * 0.5, h * 0.88, Math.min(w * 0.42, h * 0.62)];
    g.fillStyle = car;
    g.beginPath();
    for (const [px, py] of [[-1, -0.1], [-0.98, -0.26], [-0.72, -0.34], [-0.42, -0.36], [-0.12, -0.6], [0.3, -0.62], [0.66, -0.42], [0.94, -0.36], [1, -0.12], [0.98, -0.06], [-0.98, -0.06]] as const) g.lineTo(x + px * s, y + py * s);
    g.fill();
    g.fillStyle = dark ? '#2b2f33' : '#10151a';
    g.beginPath();
    for (const [px, py] of [[-0.34, -0.36], [-0.1, -0.55], [0.27, -0.57], [0.54, -0.4]] as const) g.lineTo(x + px * s, y + py * s);
    g.fill();
    for (const px of [-0.62, 0.62]) {
      g.beginPath();
      g.arc(x + px * s, y - 0.08 * s, 0.15 * s, 0, Math.PI * 2);
      g.fill();
    }
  }
  if (!dark) {
    g.fillStyle = 'rgba(214,230,242,0.13)';
    g.beginPath();
    for (const [a, c] of [[0.12, 0], [0.4, 0], [0.18, 1], [-0.1, 1]] as const) g.lineTo(a * w, c * h);
    g.fill();
  }
  for (let i = 0; i <= cols; i++) fill(g, '#555b61', (i * (w - 6)) / cols, 0, 6, h);
  for (const y of [0, h - 6, ...(rail ? [h * rail] : [])]) fill(g, '#555b61', 0, y, w, 6);
};

/** Glass doors in grey frames under a light, and the panes beside and over them; `at` is where the pair is, 0 to 1 across. */
export const doorway = (cols: number, at: number): Paint => (g, w, h, dark) => {
  showroom(cols, null, 0.3)(g, w, h, dark);
  const [x, half, top] = [at * w, h * 0.27, h * 0.3];
  fill(g, '#4a5056', x - half - 7, top, half * 2 + 14, h - top);
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? x - half : x + 2;
    fill(g, dark ? '#e6e2da' : '#39434a', x0 + 5, top + 8, half - 12, h - top - 22);
    fill(g, dark ? '#8d9195' : '#c3c8cc', s < 0 ? x - 13 : x + 8, top + (h - top) * 0.35, 4, (h - top) * 0.34);
  }
};

/** A car he buys at this store stands ready at (u, v), nose to the avenue. */
export function handOver(b: DistrictBuilder, F: Frame, O: Spot, u: number, v: number): void {
  const [x, z] = F.g(u, v);
  const vend = (e: Event): void => {
    const d = (e as CustomEvent<Vend>).detail;
    if (Math.hypot(d.x - x - O.x, d.z - z - O.z) < 30) d.spot = { x: x + O.x, z: z + O.z, yaw: F.yaw };
  };
  if (typeof window === 'undefined') return;
  window.addEventListener('catsmoke:vend', vend);
  b.res.onDispose(() => window.removeEventListener('catsmoke:vend', vend));
}

const PAINTS = [0xe9ebee, 0x15161a, 0xa3131c, 0x1f3f7a, 0x6f757d] as const;
/** The cars put out along the front, noses to the avenue, where no aisle runs; and the Roadster by the door on its low white stage. */
export function* onShow(b: DistrictBuilder, f: Faces, F: Frame, O: Spot, row: readonly (readonly [u: number, v: number])[], star: readonly [u: number, v: number, turn: number], blocked: Blocked): Generator<string> {
  const cars: ShownCar[] = [];
  for (const [i, [u, v]] of row.entries()) {
    const [x, z] = F.g(u, v);
    if (blocked(x + O.x, z + O.z, 2.2)) continue;
    cars.push({ kind: i % 3 === 1 ? 'suv' : 'sedan', color: PAINTS[(i * 2) % PAINTS.length], x: x + O.x, z: z + O.z, yaw: F.yaw });
  }
  const S = F.at(star[0], star[1], star[2]);
  box(f, S, -1.55, 1.55, 0, 0.14, -2.75, 2.75, 0xeceeef, false);
  cars.push({ kind: 'roadster', color: 0xa3131c, x: S.x + O.x, z: S.z + O.z, yaw: S.yaw, y: 0.14 });
  yield* showCars(b, O, cars, 150);
}
