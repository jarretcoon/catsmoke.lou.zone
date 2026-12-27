// The painted pictures of the OYO Las Vegas (heroOyo.district.ts): the ten floors' rooms with their dark window columns, the nineteen floors', the palms on
// the blind walls, the board of Steak 'n Shake. Each is painted by day and by night.
import type * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { HEAVY, NARROW, SANS, disc, fill, type } from './placeKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { look, palmShape, run } from './roadsideKit.ts';

export const WHITE_NIGHT = '#4a4d52';

/** Tropicana's rooms, all of them in one picture: 38.4 metres by the floors over the casino's roof. Ten windows a floor in six dark columns. */
export const frontRooms = (b: DistrictBuilder): THREE.MeshStandardMaterial => look(b, 'oyo front', 1024, 720, (g, w, h, dark) => {
  const r = run(2311);
  const m = w / 38.4;
  const floors = 9;
  const f = h / floors;
  fill(g, dark ? '#33252a' : '#e4e6e6', 0, 0, w, h);
  const cols: [number, number][] = [];
  let x = 0;
  for (const n of [1, 2, 2, 2, 2, 1]) {
    cols.push([x, n]);
    x += n * 2.2 + 3.28;
  }
  // red light that climbs the white strips between the columns
  if (dark) for (let i = 0; i < 5; i++) {
    const [x0, x1] = [(cols[i][0] + cols[i][1] * 2.2) * m, cols[i + 1][0] * m];
    const up = g.createLinearGradient(0, h, 0, 0);
    up.addColorStop(0, '#ff3a30');
    up.addColorStop(0.45, '#d4231f');
    up.addColorStop(1, '#7a1a1c');
    g.fillStyle = up;
    g.fillRect(x0, 0, x1 - x0, h);
  }
  for (let j = 0; j < floors; j++) {
    const y = j * f;
    fill(g, dark ? 'rgba(0,0,0,0.22)' : 'rgba(120,128,132,0.35)', 0, y, w, 2);
    for (const [i, [cx, n]] of cols.entries()) {
      if (i < 5) for (const k of [0.32, 0.68]) for (const s of [-0.28, 0.28]) fill(g, dark ? 'rgba(20,0,0,0.55)' : '#7d868a', (cx + n * 2.2 + 3.28 * k + s - 0.17) * m, y + f * 0.42, 0.34 * m, 5);
      for (let q = 0; q < n; q++) {
        const px = (cx + q * 2.2) * m;
        fill(g, dark ? '#17191d' : '#555d62', px, y, 2.2 * m, f);
        const lamp = r();
        fill(g, dark ? (lamp < 0.3 ? '#ffd89a' : '#0e1218') : lamp < 0.5 ? '#2f3a42' : '#3b4a54', px + 7, y + 8, 2.2 * m - 14, f - 14);
        if (!dark && lamp > 0.55) fill(g, 'rgba(226,222,210,0.6)', px + 7, y + 8, 12 + lamp * 14, f - 14);
        fill(g, dark ? '#2c3036' : '#727b80', px + 1.1 * m - 2, y + 8, 4, f - 14);
        // the rail of its little balcony
        fill(g, dark ? '#3a3f46' : '#868f94', px + 3, y + f * 0.62, 2.2 * m - 6, 4);
        for (let v = 0; v < 9; v++) fill(g, dark ? '#30353b' : '#79828a', px + 6 + v * ((2.2 * m - 14) / 8), y + f * 0.62, 2, f * 0.38);
      }
    }
  }
}, { night: 0.95, repeat: false });

/** Four rooms by four floors of the taller tower's long sides: 16.4 metres by 11.6. */
export const sideRooms = (b: DistrictBuilder): THREE.MeshStandardMaterial => look(b, 'oyo side', 512, 384, (g, w, h, dark) => {
  const r = run(905);
  fill(g, dark ? '#403a40' : '#dfe2e3', 0, 0, w, h);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const [x, y] = [i * 128, j * 96];
    if (dark) fill(g, 'rgba(255,70,60,0.42)', x, y, 26, 96);
    fill(g, dark ? '#191b20' : '#596167', x + 30, y, 70, 96);
    const lamp = r();
    fill(g, dark ? (lamp < 0.28 ? '#ffd48e' : '#0f1319') : lamp < 0.5 ? '#313d45' : '#3f4e58', x + 36, y + 10, 58, 78);
    if (!dark && lamp > 0.6) fill(g, 'rgba(226,222,210,0.55)', x + 36, y + 10, 20 + lamp * 14, 78);
    fill(g, dark ? '#3a3f46' : '#8b9499', x + 30, y + 58, 70, 4);
    for (let v = 0; v < 8; v++) fill(g, dark ? '#2c3137' : '#7a838a', x + 34 + v * 8.6, y + 58, 2, 38);
    fill(g, dark ? 'rgba(0,0,0,0.3)' : 'rgba(120,128,132,0.4)', x, y, 128, 2);
  }
}, { night: 0.85 });

/** A blind wall with the grey shapes of palms on it: `palms` in metres from its left foot: where, how tall, how far it leans. */
export const palmWall = (metres: number, tall: number, palms: readonly (readonly [number, number, number])[]) => (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, dark ? WHITE_NIGHT : '#e8eaea', 0, 0, w, h);
  const m = w / metres;
  if (dark) {
    const up = g.createLinearGradient(0, h, 0, 0);
    up.addColorStop(0, 'rgba(230,226,220,0.45)');
    up.addColorStop(1, 'rgba(230,226,220,0)');
    g.fillStyle = up;
    g.fillRect(0, 0, w, h);
  }
  for (let y = 0; y < tall; y += 2.9) fill(g, dark ? 'rgba(0,0,0,0.18)' : 'rgba(120,128,132,0.28)', 0, h - y * m, w, 1.5);
  for (const [x, t, lean] of palms) palmShape(g, x * m, h, t * m, lean * m, dark ? '#1d2024' : '#7c868c');
};

/** The arched red sign between the floors and the sky: gold rim, bulbs, the name. */
export const archSign = (g: Ctx, w: number, h: number, dark: boolean): void => {
  g.clearRect(0, 0, w, h);
  const arch = (d: number): void => {
    g.beginPath();
    g.moveTo(d, h);
    g.lineTo(d, h * 0.42);
    g.bezierCurveTo(d, -h * 0.08 + d, w - d, -h * 0.08 + d, w - d, h * 0.42);
    g.lineTo(w - d, h);
    g.closePath();
  };
  arch(2);
  g.fillStyle = dark ? '#ffcf6a' : '#c9a045';
  g.fill();
  arch(16);
  g.fillStyle = '#f7f2e6';
  g.fill();
  arch(22);
  g.fillStyle = dark ? '#e3231c' : '#c81f1b';
  g.fill();
  type(g, 'OYO', w / 2, h * 0.5, w * 0.7, h * 0.4, { font: HEAVY });
  fill(g, '#ffffff', w * 0.12, h * 0.74, w * 0.76, 3);
  type(g, 'HOTEL & CASINO', w / 2, h * 0.86, w * 0.76, h * 0.13, { font: SANS });
  g.fillStyle = dark ? '#fff6d8' : '#fff3cf';
  for (let i = 0; i <= 26; i++) {
    const t = (i / 26) * Math.PI;
    const [x, y] = [w / 2 - Math.cos(t) * (w / 2 - 9), h * 0.44 - Math.sin(t) * (h * 0.385)];
    g.beginPath();
    g.arc(x, y, 3.4, 0, Math.PI * 2);
    g.fill();
  }
};

/** Steak 'n Shake's front to the car park, 30.6 metres by 5: dark glass, white panels with the burger, the shake and the bottle, a pier of stone. */
export const steakFront = (g: Ctx, w: number, h: number, dark: boolean): void => {
  const m = w / 30.6;
  fill(g, dark ? '#c9c4ba' : '#eceae4', 0, 0, w, h);
  const glassy = (x: number, wide: number, top: number): void => {
    const s = g.createLinearGradient(0, h - top * m, 0, h);
    s.addColorStop(0, dark ? '#ffd9a0' : '#34434a');
    s.addColorStop(1, dark ? '#a5552e' : '#1f282d');
    g.fillStyle = s;
    g.fillRect(x * m, h - top * m, wide * m, top * m);
    // red chairs and a counter behind it
    for (let k = 0.5; k < wide - 0.3; k += 1.1) fill(g, dark ? '#d3231c' : '#7a2420', (x + k) * m, h - 1.05 * m, 0.42 * m, 0.7 * m);
    for (let k = 0; k <= wide + 0.01; k += 1.6) fill(g, '#1b1d1f', (x + k) * m - 2, h - top * m, 4, top * m);
    fill(g, '#1b1d1f', x * m, h - 0.24 * m, wide * m, 0.24 * m);
  };
  glassy(1, 8, 3.6);
  glassy(21.6, 8, 3.6);
  // the stone pier with its shake
  const r = run(31);
  for (let y = 0; y < 11; y++) for (let x = -1; x < 6; x++) fill(g, dark ? ['#6e5c48', '#5b4b3a', '#7d6a53'][Math.floor(r() * 3)] : ['#a08a6e', '#8c775d', '#b39c7f'][Math.floor(r() * 3)], (9.6 + x * 0.6 + (y % 2) * 0.3) * m + 1, h - (y + 1) * 0.46 * m + 1, 0.6 * m - 2, 0.46 * m - 2);
  fill(g, dark ? '#c9c4ba' : '#eceae4', 0, 0, 9.4 * m, h - 3.6 * m);
  fill(g, dark ? '#c9c4ba' : '#eceae4', 8.9 * m, 0, 0.7 * m, h);
  fill(g, dark ? '#c9c4ba' : '#eceae4', 12.6 * m, 0, 3 * m, h);
  // three plain pictures: a burger, a shake, a bottle
  const ink = dark ? '#fff6e0' : '#ffffff';
  const red = '#c4201b';
  for (const [i, x] of [11, 13.9, 17].entries()) {
    const [cx, cy] = [x * m, h - 3.1 * m];
    if (i !== 0) disc(g, red, cx, cy, 0.95 * m);
    g.fillStyle = ink;
    if (i === 1) {
      g.beginPath();
      g.arc(cx, cy - 0.05 * m, 0.52 * m, Math.PI, 0);
      g.fill();
      for (const y of [0.05, 0.25]) g.fillRect(cx - 0.52 * m, cy + y * m, 1.04 * m, 0.12 * m);
    } else {
      g.beginPath();
      g.moveTo(cx - 0.32 * m, cy - 0.5 * m);
      g.lineTo(cx + 0.32 * m, cy - 0.5 * m);
      g.lineTo(cx + 0.2 * m, cy + 0.62 * m);
      g.lineTo(cx - 0.2 * m, cy + 0.62 * m);
      g.fill();
      g.beginPath();
      g.arc(cx, cy - 0.55 * m, 0.34 * m, Math.PI, 0);
      g.fill();
    }
  }
  fill(g, '#1b1c1e', 0, 0, w, 0.7 * m);
  type(g, 'STEAKBURGERS  •  FRIES  •  MILKSHAKES', w / 2, 0.36 * m, w * 0.5, 0.42 * m, { font: SANS, color: '#f4efe6' });
};

/** The round red badge on Steak 'n Shake's posts. */
export const badge = (g: Ctx, w: number, h: number): void => {
  fill(g, '#c4201b', 0, 0, w, h);
  disc(g, '#15161a', w / 2, h / 2, w * 0.42);
  disc(g, '#f4efe6', w / 2, h / 2, w * 0.37);
  disc(g, '#15161a', w / 2, h / 2, w * 0.34);
  type(g, 'STEAK', w / 2, h * 0.36, w * 0.44, h * 0.14, { font: HEAVY });
  fill(g, '#c4201b', w * 0.1, h * 0.43, w * 0.8, h * 0.16);
  type(g, 'STEAK N SHAKE', w / 2, h * 0.51, w * 0.7, h * 0.12, { font: SANS });
  type(g, 'SHAKE', w / 2, h * 0.68, w * 0.44, h * 0.14, { font: HEAVY });
};

/** The black mast's boards, 4 metres by 12. */
export const mastBoards = (g: Ctx, w: number, h: number, dark: boolean): void => {
  fill(g, '#121316', 0, 0, w, h);
  for (let i = 0; i < 3; i++) {
    fill(g, dark ? '#e8261f' : '#cc211c', w * (0.06 + i * 0.3), h * 0.02, w * 0.28, h * 0.12);
    type(g, 'OYO'[i], w * (0.2 + i * 0.3), h * 0.08, w * 0.24, h * 0.11, { font: HEAVY });
  }
  type(g, 'HOTEL & CASINO', w / 2, h * 0.18, w * 0.86, h * 0.045, { font: SANS });
  const board = (y: number, t: number, bg: string, lines: [string, string, number][]): void => {
    fill(g, bg, w * 0.07, h * y, w * 0.86, h * t);
    lines.forEach(([s, c, size], i) => type(g, s, w / 2, h * (y + (t * (i + 0.5)) / lines.length), w * 0.78, h * size, { font: i ? SANS : NARROW, color: c }));
  };
  board(0.24, 0.15, dark ? '#1c3a8a' : '#20479c', [['$5 BLACKJACK', '#ffd84a', 0.06], ['ALL DAY  •  ALL NIGHT', '#ffffff', 0.03]]);
  board(0.41, 0.15, '#c4201b', [['STEAK N SHAKE', '#ffffff', 0.055], ['STEAKBURGERS & SHAKES', '#ffe9b4', 0.03]]);
  board(0.58, 0.17, '#1a1410', [['taj palace', '#ffffff', 0.075], ['INDIAN KITCHEN & BAR', '#ff8a4a', 0.03]]);
  board(0.77, 0.13, dark ? '#f4f0e4' : '#e9e6da', [['FREE PARKING', '#16181c', 0.05], ['GOOD CATS WELCOME', '#c4201b', 0.03]]);
};
