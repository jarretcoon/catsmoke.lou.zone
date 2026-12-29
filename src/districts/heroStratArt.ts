// The pictures of the Strat's street front (heroStratStreet.ts): one sheet with every kind of wall in bands, by day and by night, the panels over the
// canopy, the iron fence, the posters, the pages of the two screens, and the name in its double lines. All drawn here; no photographs.
import type { Ctx } from './heroParisKit.ts';
import type { LedPage } from './ledBoards.ts';
import { HEAVY, SANS, disc, fill, type as line } from './placeKit.ts';
import type { Paint } from './placeKit.ts';

export const WALLS = 1024;
/** The sheet's width is this many metres of wall. */
export const WALLS_M = 48;
const PX = WALLS / WALLS_M;
/** Each kind of wall: where its band begins and how tall it is, texels from the top. */
const BANDS = { ground: [0, 160], trough: [160, 48], tier: [208, 128], truss: [336, 144], drum: [480, 288], cornice: [768, 64], panel: [832, 96], windows: [928, 96] } as const;
export type Band = keyof typeof BANDS;
export const band = (n: Band): { v0: number; v1: number; m: number } => ({ v0: 1 - (BANDS[n][0] + BANDS[n][1] - 1.5) / WALLS, v1: 1 - (BANDS[n][0] + 1.5) / WALLS, m: WALLS_M });

/** A box filled with a gradient. */
function pour(g: Ctx, how: CanvasGradient, x: number, y: number, w: number, h: number): void {
  g.fillStyle = how;
  g.fillRect(x, y, w, h);
}

/** A small steady chance, the same on every visit. */
function dice(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** A cone of light on a wall: from (x, y), `wide` across at its far end, `long` texels up (or down when negative). */
function cone(g: Ctx, x: number, y: number, wide: number, long: number, color: string, strong: number): void {
  const fall = g.createLinearGradient(0, y, 0, y - long);
  fall.addColorStop(0, `rgba(${color},${strong})`);
  fall.addColorStop(0.45, `rgba(${color},${strong * 0.42})`);
  fall.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = fall;
  for (const k of [1, 0.66, 0.36]) {
    g.beginPath();
    g.moveTo(x - 3 * k, y);
    g.quadraticCurveTo(x - (wide / 2) * k, y - long * 0.4, x - (wide / 2) * k, y - long);
    g.lineTo(x + (wide / 2) * k, y - long);
    g.quadraticCurveTo(x + (wide / 2) * k, y - long * 0.4, x + 3 * k, y);
    g.fill();
  }
}

function joints(g: Ctx, y: number, h: number, metres: number, color: string, rows = 0): void {
  for (let x = 0; x < WALLS; x += metres * PX) fill(g, color, x, y, 1.4, h);
  for (let i = 1; i <= rows; i++) fill(g, color, 0, y + (h * i) / (rows + 1), WALLS, 1.4);
}

/** The whole sheet; `dark`: what of it gives light. */
export function walls(g: Ctx, dark: boolean): void {
  const each = (n: Band, day: string, night: string, more: (y: number, h: number) => void): void => {
    const [y, h] = BANDS[n];
    g.save();
    g.beginPath();
    g.rect(0, y, WALLS, h);
    g.clip();
    fill(g, dark ? night : day, 0, y, WALLS, h);
    more(y, h);
    g.restore();
  };
  // the cream wall under the canopy: a lamp in the canopy over every other panel, and one in the planting under it
  each('ground', '#e2dbc9', '#2b2619', (y, h) => {
    if (!dark) {
      joints(g, y, h, 3, '#c6bda8', 1);
      fill(g, '#a79c86', 0, y + h - 9, WALLS, 9);
      return;
    }
    for (let x = PX * 1.5; x < WALLS; x += PX * 3) {
      cone(g, x, y, PX * 2.9, -h * 0.95, '255,232,184', 0.62);
      cone(g, x + PX * 1.5, y + h, PX * 2.4, h * 0.6, '255,222,160', 0.3);
    }
  });
  each('trough', '#efe8d6', '#fff0c0', (y, h) => {
    if (!dark) return joints(g, y, h, 6, '#d3cab4');
    const f = g.createLinearGradient(0, y, 0, y + h);
    f.addColorStop(0, '#8d7a4c');
    f.addColorStop(0.5, '#f0dda0');
    f.addColorStop(1, '#fff6d6');
    pour(g, f, 0, y, WALLS, h);
  });
  // a tier of the piers: light lies along the ledge at its foot
  each('tier', '#dcd3bd', '#17140c', (y, h) => {
    if (!dark) return joints(g, y, h, 5.3, '#c9bfa8');
    const f = g.createLinearGradient(0, y + h, 0, y);
    f.addColorStop(0, '#f2f6d2');
    f.addColorStop(0.16, '#b9b88a');
    f.addColorStop(0.6, '#575238');
    f.addColorStop(1, '#2d291b');
    pour(g, f, 0, y, WALLS, h);
  });
  each('truss', '#ddd3ba', '#241c0c', (y, h) => {
    if (!dark) return joints(g, y, h, 4.5, '#c4b99f', 2);
    const f = g.createLinearGradient(0, y + h, 0, y);
    f.addColorStop(0, '#ffe39a');
    f.addColorStop(0.5, '#b8975a');
    f.addColorStop(1, '#5a4826');
    pour(g, f, 0, y, WALLS, h);
  });
  // the glass drum: greenish panes by day; by night short blue lines of light, row over row, none as long as the next
  each('drum', '#86a99d', '#04101e', (y, h) => {
    const r = dice(dark ? 77 : 41);
    if (!dark) {
      const [w, t] = [PX * 1.5, h / 10];
      for (let x = 0; x < WALLS; x += w) for (let j = 0; j < 10; j++) fill(g, ['#a9c4b8', '#b2cabf', '#a0bcb0', '#bbd1c6', '#96b3a8'][Math.floor(r() * 5)], x, y + j * t, w - 1.5, t - 1.5);
      const sky = g.createLinearGradient(0, y, 0, y + h);
      sky.addColorStop(0, 'rgba(225,240,240,0.42)');
      sky.addColorStop(0.5, 'rgba(200,225,225,0)');
      sky.addColorStop(1, 'rgba(30,50,52,0.34)');
      pour(g, sky, 0, y, WALLS, h);
      for (let x = 0; x < WALLS; x += w) fill(g, '#dfe6e0', x - 1, y, 1.8, h);
      for (let j = 0; j <= 10; j++) fill(g, '#dfe6e0', 0, y + j * t - 1, WALLS, 1.6);
      return;
    }
    for (let j = 1; j < 27; j++) {
      const at = y + (j * h) / 27;
      for (let x = r() * 40; x < WALLS; ) {
        const long = PX * (0.7 + r() * r() * 5.6);
        if (r() < 0.72) {
          fill(g, 'rgba(40,120,220,0.34)', x - 2, at - 3, long + 4, 7);
          fill(g, r() < 0.5 ? '#63d4ff' : '#4aa8ff', x, at - 1.4, long, 3);
        }
        x += long + PX * (0.4 + r() * 1.7);
      }
    }
  });
  each('cornice', '#c2aa84', '#120f0a', (y, h) => {
    if (!dark) return joints(g, y, h, 4, '#ab946f');
    const f = g.createLinearGradient(0, y + h, 0, y);
    f.addColorStop(0, '#4a5d86');
    f.addColorStop(0.5, '#1f2434');
    f.addColorStop(1, '#120f0a');
    pour(g, f, 0, y, WALLS, h);
  });
  each('panel', '#e0d8c5', '#2c2618', (y, h) => {
    if (!dark) return joints(g, y, h, 4, '#cbc1ab', 1);
    const f = g.createLinearGradient(0, y + h, 0, y);
    f.addColorStop(0, '#8c7647');
    f.addColorStop(1, '#2c2618');
    pour(g, f, 0, y, WALLS, h);
  });
  // the street windows of the north wing: dark glass, a room behind it, and the drum's blue lines again
  each('windows', '#33454f', '#0a121b', (y, h) => {
    const r = dice(dark ? 23 : 11);
    const w = PX * 2;
    for (let x = 0; x < WALLS; x += w) {
      if (!dark) {
        fill(g, ['#3c505b', '#2c3d47', '#46606c'][Math.floor(r() * 3)], x, y, w, h);
        fill(g, 'rgba(205,226,235,0.32)', x, y, w, h * 0.3);
      } else fill(g, r() < 0.3 ? '#2a2216' : '#0c1520', x, y, w, h);
    }
    if (dark) {
      for (let j = 1; j < 9; j++) {
        for (let x = r() * 60; x < WALLS; ) {
          const long = PX * (0.4 + r() * 1.7);
          if (r() < 0.5) fill(g, '#58c2ff', x, y + (j * h) / 9 - 1.5, long, 3);
          x += long + PX * (0.5 + r() * 2);
        }
      }
    }
    for (let x = 0; x < WALLS; x += w) fill(g, dark ? '#05080c' : '#cfd3d2', x - 1.4, y, 2.8, h);
    for (const v of [0, h - 4]) fill(g, dark ? '#05080c' : '#cfd3d2', 0, y + v, WALLS, 4);
  });
}

/** The perforated panels over the canopy, 6 m by two rows. */
export function panels(g: Ctx, dark: boolean): void {
  fill(g, dark ? '#565656' : '#d5cebf', 0, 0, 256, 256);
  for (let row = 0; row < 2; row++) {
    if (dark) {
      const f = g.createLinearGradient(0, row * 128 + 128, 0, row * 128);
      f.addColorStop(0, '#ffffff');
      f.addColorStop(0.14, '#c4c4c4');
      f.addColorStop(0.7, '#6e6e6e');
      f.addColorStop(1, '#9a9a9a');
      pour(g, f, 0, row * 128, 256, 128);
    }
    g.fillStyle = dark ? 'rgba(20,20,20,0.42)' : 'rgba(96,88,74,0.55)';
    for (let y = 5; y < 126; y += 6) for (let x = 3 + (y % 12 ? 3 : 0); x < 256; x += 6) g.fillRect(x, row * 128 + y, 2.6, 2.6);
  }
  for (const x of [0, 128]) fill(g, dark ? '#2a2a2a' : '#9c9381', x, 0, 2.5, 256);
  for (const y of [0, 128]) fill(g, dark ? '#303030' : '#a89f8c', 0, y, 256, 4);
}

/** The low iron fence round the beds, 2.4 m of it: bent bars between straight ones. */
export function fence(g: Ctx, w: number, h: number): void {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = '#15171a';
  g.lineCap = 'round';
  for (const y of [h * 0.12, h * 0.9]) {
    g.lineWidth = h * 0.05;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const x = ((i + 0.5) * w) / 16;
    g.lineWidth = i % 8 === 0 ? w * 0.022 : w * 0.011;
    const k = i % 8 === 0 ? 0 : (i % 2 ? 1 : -1) * w * 0.024;
    g.beginPath();
    g.moveTo(x, h * 0.03);
    g.bezierCurveTo(x + k, h * 0.35, x - k, h * 0.62, x, h);
    g.stroke();
  }
}

/** The casino behind the glass at the drive: rows of machines under a low lit ceiling. */
export const floorView = (seed: number): Paint => (g, w, h, dark) => {
  const r = dice(seed);
  const back = g.createLinearGradient(0, 0, 0, h);
  back.addColorStop(0, dark ? '#ffe6b8' : '#6f7a80');
  back.addColorStop(0.3, dark ? '#b98d52' : '#4d565c');
  back.addColorStop(1, dark ? '#3a2130' : '#22272c');
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  for (let x = 6; x < w; x += w / 9) fill(g, dark ? '#fffbe6' : '#c4ccd0', x, h * 0.05, w * 0.06, h * 0.025);
  for (const [k, y] of [[0.5, 0.6], [0.8, 0.86]] as const) {
    for (let x = r() * 12; x < w; x += w * 0.052 * k * 1.5) {
      if (r() < 0.16) continue;
      const [ww, hh] = [w * 0.045 * k * 1.4, h * 0.34 * k];
      fill(g, dark ? '#17131f' : '#1c2126', x, h * y - hh, ww, hh);
      fill(g, ['#ff5a7a', '#4ac8ff', '#ffd24a', '#7dff9a', '#c98aff', '#ff9a3a'][Math.floor(r() * 6)], x + ww * 0.14, h * y - hh * 0.88, ww * 0.72, hh * 0.4);
      fill(g, dark ? '#ffe9b0' : '#8d979c', x + ww * 0.14, h * y - hh * 0.42, ww * 0.72, hh * 0.08);
    }
  }
  const sheen = g.createLinearGradient(0, 0, w * 0.4, h);
  sheen.addColorStop(0, dark ? 'rgba(160,200,255,0.10)' : 'rgba(200,222,236,0.38)');
  sheen.addColorStop(1, 'rgba(120,150,170,0.06)');
  g.fillStyle = sheen;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i <= 5; i++) fill(g, dark ? '#101216' : '#c9cdd0', (i * w) / 5 - 2, 0, 4, h);
  fill(g, dark ? '#101216' : '#c9cdd0', 0, h * 0.3, w, 3);
  fill(g, dark ? '#0b0c10' : '#8b8f94', 0, h - 7, w, 7);
};

/** The name's five letters as centre lines, each in a box one unit wide and high. */
function strokes(g: Ctx, letter: string): void {
  const h = Math.PI / 2;
  g.beginPath();
  if (letter === 'S') {
    g.moveTo(0.92, 0.1);
    g.lineTo(0.34, 0.1);
    g.arc(0.34, 0.3, 0.2, -h, h, true);
    g.lineTo(0.66, 0.5);
    g.arc(0.66, 0.7, 0.2, -h, h);
    g.lineTo(0.06, 0.9);
  } else if (letter === 'T') {
    g.moveTo(0.02, 0.1);
    g.lineTo(0.98, 0.1);
    g.moveTo(0.5, 0.1);
    g.lineTo(0.5, 0.96);
  } else if (letter === 'R') {
    g.moveTo(0.14, 0.96);
    g.lineTo(0.14, 0.1);
    g.lineTo(0.62, 0.1);
    g.arc(0.62, 0.32, 0.22, -h, h);
    g.lineTo(0.14, 0.54);
    g.moveTo(0.52, 0.54);
    g.lineTo(0.9, 0.96);
  } else {
    g.moveTo(0.02, 0.96);
    g.lineTo(0.5, 0.08);
    g.lineTo(0.98, 0.96);
    g.moveTo(0.24, 0.66);
    g.lineTo(0.76, 0.66);
  }
  g.stroke();
}
/** STRAT in double lines: a broad stroke with a slot down its middle. `w` to `h` about 3.1 to 1. */
export function name(g: Ctx, w: number, h: number): void {
  const s = Math.min(h * 0.94, w / 5.75);
  const step = (w - s * 1.12) / 4;
  g.lineJoin = 'miter';
  for (const slot of [false, true]) {
    g.globalCompositeOperation = slot ? 'destination-out' : 'source-over';
    [...'STRAT'].forEach((c, i) => {
      g.save();
      g.translate(s * 0.06 + i * step, (h - s) / 2);
      g.scale(s, s);
      g.lineWidth = slot ? 0.035 : 0.2;
      strokes(g, c);
      g.restore();
    });
  }
  g.globalCompositeOperation = 'source-over';
}

/** The tower as a drawing, its foot at (x, y), `s` high. */
export function tower(g: Ctx, x: number, y: number, s: number, color: string): void {
  g.strokeStyle = g.fillStyle = color;
  g.lineWidth = s * 0.022;
  for (const k of [-1, 0, 1]) {
    g.beginPath();
    g.moveTo(x + k * s * 0.1, y);
    g.quadraticCurveTo(x + k * s * 0.03, y - s * 0.34, x + k * s * 0.018, y - s * 0.64);
    g.stroke();
  }
  const ring = (at: number, r0: number, r1: number, t: number): void => {
    g.beginPath();
    g.moveTo(x - s * r0, y - s * at);
    g.lineTo(x + s * r0, y - s * at);
    g.lineTo(x + s * r1, y - s * (at + t));
    g.lineTo(x - s * r1, y - s * (at + t));
    g.fill();
  };
  ring(0.64, 0.03, 0.07, 0.05);
  ring(0.705, 0.075, 0.1, 0.05);
  ring(0.765, 0.09, 0.05, 0.02);
  ring(0.79, 0.045, 0.01, 0.03);
  ring(0.82, 0.009, 0.002, 0.18);
}

const sky = (g: Ctx, w: number, h: number, colors: readonly string[]): void => {
  const f = g.createLinearGradient(0, 0, 0, h);
  colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
};
/** The town at night from above: a field of lit windows and streets. */
function town(g: Ctx, w: number, h: number, from: number): void {
  const r = dice(9);
  for (let i = 0; i < 26; i++) {
    const [x, ww, hh] = [r() * w, w * (0.02 + r() * 0.04), h * (0.06 + r() * 0.26)];
    fill(g, '#0a1640', x, from + h * 0.1 - hh, ww, hh + h);
  }
  for (let i = 0; i < 420; i++) fill(g, ['#5ad1ff', '#7a7bff', '#ffd88a', '#c06bff', '#ffffff'][i % 5], r() * w, from + (r() - 0.12) * (h - from), 1.4, 1.2);
}
/** The pages of both screens. What they name is up the tower or inside. */
export const PAGES: readonly LedPage[] = [
  { move: 'drift', change: 'wipe', paint: (g, w, h) => {
    sky(g, w, h, ['#3a1c8c', '#142a86', '#050d2c']);
    town(g, w, h, h * 0.36);
    tower(g, w * 0.5, h * 0.97, h * 0.92, '#f0a57c');
    line(g, 'CHAPEL IN THE CLOUDS', w / 2, h * 0.52, w * 0.62, h * 0.15, { font: SANS });
    line(g, 'AT THE STRAT', w / 2, h * 0.69, w * 0.4, h * 0.1, { font: SANS });
  } },
  { move: 'bars', change: 'push', paint: (g, w, h) => {
    sky(g, w, h, ['#101a26', '#0a1018']);
    line(g, 'BETS. BEERS. BITES.', w / 2, h * 0.4, w * 0.84, h * 0.24, { font: HEAVY });
    fill(g, '#b3262c', w * 0.36, h * 0.6, w * 0.28, h * 0.2);
    line(g, "PT'S WINGS & SPORTS", w / 2, h * 0.7, w * 0.26, h * 0.12, { font: SANS });
  } },
  { move: 'rays', change: 'blinds', paint: (g, w, h) => {
    sky(g, w, h, ['#0b63c8', '#1ba2e0', '#f29a4a']);
    tower(g, w * 0.17, h * 0.99, h * 0.96, '#06264a');
    line(g, 'SKYJUMP', w * 0.62, h * 0.38, w * 0.62, h * 0.34, { font: HEAVY });
    line(g, '829 FEET. ONE STEP.', w * 0.62, h * 0.7, w * 0.6, h * 0.15, { font: SANS, color: '#fff2c8' });
  } },
  { move: 'sparkle', change: 'fade', paint: (g, w, h) => {
    sky(g, w, h, ['#0b1022', '#241248', '#5a1f5e']);
    town(g, w, h, h * 0.62);
    line(g, 'LEVEL 108', w / 2, h * 0.36, w * 0.74, h * 0.34, { font: HEAVY, color: '#ffdc8c' });
    line(g, 'OBSERVATION DECK  •  DRINKS WITH A VIEW', w / 2, h * 0.66, w * 0.86, h * 0.13, { font: SANS });
  } },
];

/** A lit poster in its frame: a colour field, a drawing, the words. */
export const poster = (bg: readonly string[], art: 'tower' | 'wing' | 'cup' | 'cards' | 'none', head: readonly string[], sub: string): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#0c0e12' : '#b9bdc0', 0, 0, w, h);
  const [x, y, ww, hh] = [w * 0.045, h * 0.03, w * 0.91, h * 0.94];
  g.save();
  g.translate(x, y);
  g.beginPath();
  g.rect(0, 0, ww, hh);
  g.clip();
  sky(g, ww, hh, bg);
  if (art === 'tower') tower(g, ww * 0.5, hh * 0.66, hh * 0.62, '#ffffff');
  if (art === 'wing') {
    for (const [a, b, r] of [[0.36, 0.36, 0.13], [0.58, 0.3, 0.12], [0.5, 0.46, 0.15], [0.7, 0.44, 0.1]]) {
      disc(g, '#c4601c', ww * a, hh * b, ww * r);
      disc(g, '#ee9440', ww * (a - 0.03), hh * (b - 0.015), ww * r * 0.6);
      fill(g, '#f6ead2', ww * (a + r * 0.7), hh * b, ww * 0.09, hh * 0.018);
    }
  }
  if (art === 'cup') {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(ww * 0.32, hh * 0.18);
    g.lineTo(ww * 0.68, hh * 0.18);
    g.lineTo(ww * 0.61, hh * 0.56);
    g.lineTo(ww * 0.39, hh * 0.56);
    g.fill();
    fill(g, '#d8dcd8', ww * 0.3, hh * 0.15, ww * 0.4, hh * 0.04);
    disc(g, '#0b6b45', ww * 0.5, hh * 0.37, ww * 0.095);
  }
  if (art === 'cards') {
    for (const [k, s, c] of [[-0.28, 'A', '#c1202c'], [0.12, 'K', '#15181c']] as const) {
      g.save();
      g.translate(ww * (0.5 + k * 0.5), hh * 0.34);
      g.rotate(k);
      fill(g, '#ffffff', -ww * 0.17, -hh * 0.16, ww * 0.34, hh * 0.32);
      line(g, s, 0, 0, ww * 0.26, hh * 0.22, { font: SANS, color: c });
      g.restore();
    }
  }
  const step = Math.min(hh * 0.13, (hh * 0.27) / head.length);
  head.forEach((t, i) => line(g, t, ww / 2, hh * 0.7 + step * i, ww * 0.88, step * 0.86, { font: HEAVY }));
  line(g, sub, ww / 2, hh * 0.94, ww * 0.84, hh * 0.05, { font: SANS, color: '#ffe7ae' });
  g.restore();
};
