// The painted things of the four wedding chapels: boards, doors, windows, scrolls, clocks. Each is painted twice, as it is by day and as it glows after dark
// (`dark`), and has no ground where there is nothing: the sheet they lie on is cut out there. Names and lettering after photographs.
import { HEAVY, NARROW, SANS, SCRIPT, SERIF, SLAB, disc, fill, type } from './placeKit.ts';
import type { Ctx, Paint } from './placeKit.ts';

type XY = readonly [number, number];

/** Fades what is painted so far, and nothing else: how much of it still shows after dark. */
function dim(g: Ctx, w: number, h: number, left: number): void {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = `rgba(0,0,0,${1 - left})`;
  g.fillRect(0, 0, w, h);
  g.restore();
}

export function heart(g: Ctx, x: number, y: number, s: number): void {
  g.beginPath();
  g.moveTo(x, y + s * 0.5);
  g.bezierCurveTo(x - s * 0.28, y + s * 0.22, x - s * 0.62, y + s * 0.02, x - s * 0.5, y - s * 0.28);
  g.bezierCurveTo(x - s * 0.38, y - s * 0.54, x - s * 0.08, y - s * 0.46, x, y - s * 0.2);
  g.bezierCurveTo(x + s * 0.08, y - s * 0.46, x + s * 0.38, y - s * 0.54, x + s * 0.5, y - s * 0.28);
  g.bezierCurveTo(x + s * 0.62, y + s * 0.02, x + s * 0.28, y + s * 0.22, x, y + s * 0.5);
  g.closePath();
}

/** A pointed arch standing on the patch's foot, `m` pixels in from its edges. */
function pointed(g: Ctx, w: number, h: number, m: number, spring = 0.36): void {
  const y = h * spring;
  g.beginPath();
  g.moveTo(m, h - m);
  g.lineTo(m, y);
  g.quadraticCurveTo(m + (w - 2 * m) * 0.04, m + y * 0.3, w / 2, m);
  g.quadraticCurveTo(w - m - (w - 2 * m) * 0.04, m + y * 0.3, w - m, y);
  g.lineTo(w - m, h - m);
  g.closePath();
}
/** A round one. */
function rounded(g: Ctx, w: number, h: number, m: number): void {
  const r = w / 2 - m;
  g.beginPath();
  g.moveTo(m, h - m);
  g.lineTo(m, m + r);
  g.arc(w / 2, m + r, r, Math.PI, 0);
  g.lineTo(w - m, h - m);
  g.closePath();
}

const line = (g: Ctx, c: string, w: number, ...pts: readonly XY[]): void => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};

/** A curl of wrought iron. */
function curl(g: Ctx, x: number, y: number, r: number, from: number, way: 1 | -1, turns = 1.25): void {
  g.beginPath();
  for (let i = 0; i <= 26; i++) {
    const a = from + way * (i / 26) * Math.PI * 2 * turns;
    const q = r * (1 - (i / 26) * 0.82);
    const [px, py] = [x + Math.cos(a) * q, y + Math.sin(a) * q];
    if (i) g.lineTo(px, py);
    else g.moveTo(px, py);
  }
  g.stroke();
}

// ---- windows

/** A tall pointed window: white frame and bars, the tracery in its head, the room lit behind it at night. */
export const gothic = (bars: number): Paint => (g, w, h, dark) => {
  g.fillStyle = dark ? '#6b6250' : '#fbfaf6';
  pointed(g, w, h, 0);
  g.fill();
  const m = w * 0.075;
  g.save();
  pointed(g, w, h, m);
  g.clip();
  const pane = g.createLinearGradient(0, 0, w * 0.4, h);
  if (dark) [[0, '#ffdf9e'], [0.6, '#f0b765'], [1, '#c98a42']].forEach(([s, c]) => pane.addColorStop(s as number, c as string));
  else [[0, '#6f7f8c'], [0.35, '#2b343d'], [0.7, '#1a2026'], [1, '#39434c']].forEach(([s, c]) => pane.addColorStop(s as number, c as string));
  g.fillStyle = pane;
  g.fillRect(0, 0, w, h);
  const c = dark ? '#4d3a20' : '#f6f4ee';
  const t = Math.max(1.6, w * 0.022);
  const spring = h * 0.36;
  for (let i = 1; i < 3; i++) line(g, c, t, [w * (m / w + (i * (1 - (2 * m) / w)) / 3), spring * 0.62], [w * (m / w + (i * (1 - (2 * m) / w)) / 3), h]);
  for (let i = 0; i < bars; i++) line(g, c, t, [0, spring + ((h - spring) * i) / bars], [w, spring + ((h - spring) * i) / bars]);
  // two arcs cross in the head
  g.strokeStyle = c;
  g.lineWidth = t;
  for (const s of [-1, 1]) {
    for (const r of [0.62, 0.95]) {
      g.beginPath();
      g.arc(w / 2 + s * w * 0.46, spring * 1.02, w * r, s > 0 ? Math.PI : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : 0);
      g.stroke();
    }
  }
  g.restore();
};

/** Graceland's stained glass: a blue iris on pale green, or two small lights without it. */
export const stained = (iris: boolean): Paint => (g, w, h, dark) => {
  g.fillStyle = dark ? '#5d594f' : '#f8f7f2';
  pointed(g, w, h, 0);
  g.fill();
  g.save();
  pointed(g, w, h, w * 0.09);
  g.clip();
  fill(g, dark ? '#e9d9a4' : '#aebfa8', 0, 0, w, h);
  const tones = dark ? ['#f3e3b0', '#cfe0b4', '#e8c98c', '#bcd4d8'] : ['#b9c8ae', '#9fb6a6', '#c8c3a2', '#9ab0bb'];
  for (let i = 0; i < 26; i++) {
    g.fillStyle = tones[i % 4];
    g.beginPath();
    const [x, y] = [((i * 61) % 100) * 0.01 * w, ((i * 37) % 100) * 0.01 * h];
    g.moveTo(x, y);
    g.lineTo(x + w * 0.3, y + h * 0.05);
    g.lineTo(x + w * 0.2, y + h * 0.16);
    g.lineTo(x - w * 0.12, y + h * 0.12);
    g.closePath();
    g.fill();
  }
  const lead = '#23262b';
  if (iris) {
    g.strokeStyle = dark ? '#4f8a3c' : '#3f6a3a';
    for (const [x, b] of [[0.3, -0.12], [0.42, -0.04], [0.56, 0.05], [0.7, 0.13]]) {
      g.lineWidth = w * 0.05;
      g.beginPath();
      g.moveTo(w * 0.5, h);
      g.quadraticCurveTo(w * (x + b * 0.2), h * 0.7, w * (x + b), h * 0.46);
      g.stroke();
    }
    g.fillStyle = dark ? '#5b86ff' : '#2c4aa8';
    for (const [x, y, r, a] of [[0.5, 0.24, 0.17, 0], [0.32, 0.34, 0.16, -0.9], [0.68, 0.34, 0.16, 0.9], [0.42, 0.44, 0.13, -2.4], [0.6, 0.44, 0.13, 2.4]]) {
      g.beginPath();
      g.ellipse(x * w, y * h, r * w * 0.62, r * w * 1.15, a, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = lead;
      g.lineWidth = 1.6;
      g.stroke();
    }
    disc(g, dark ? '#ffd24a' : '#e0b030', w * 0.5, h * 0.38, w * 0.06);
  } else {
    for (let i = 1; i < 6; i++) line(g, lead, 1.6, [0, (h * i) / 6 - w * 0.3], [w, (h * i) / 6 + w * 0.3]), line(g, lead, 1.6, [w, (h * i) / 6 - w * 0.3], [0, (h * i) / 6 + w * 0.3]);
  }
  line(g, lead, 2, [w * 0.5, iris ? h * 0.6 : 0], [w * 0.5, h]);
  g.restore();
};

/** A round-headed window with white bars; `lit`: lamps behind it. */
export const arched = (c = '#fbf8f0'): Paint => (g, w, h, dark) => {
  g.fillStyle = dark ? '#5b5140' : c;
  rounded(g, w, h, 0);
  g.fill();
  const m = w * 0.09;
  g.save();
  rounded(g, w, h, m);
  g.clip();
  const pane = g.createLinearGradient(0, 0, w * 0.5, h);
  if (dark) [[0, '#ffe2a6'], [1, '#d9984e']].forEach(([s, q]) => pane.addColorStop(s as number, q as string));
  else [[0, '#8fa3b0'], [0.5, '#3a4650'], [1, '#55646e']].forEach(([s, q]) => pane.addColorStop(s as number, q as string));
  g.fillStyle = pane;
  g.fillRect(0, 0, w, h);
  // curtains drawn back
  g.fillStyle = dark ? 'rgba(255,240,205,0.75)' : 'rgba(235,232,224,0.6)';
  for (const s of [0, 1]) {
    g.beginPath();
    g.moveTo(s * w, 0);
    g.lineTo(s * w, h);
    g.lineTo(s ? w * 0.8 : w * 0.2, h);
    g.quadraticCurveTo(s ? w * 0.86 : w * 0.14, h * 0.62, w * 0.5, h * 0.1);
    g.closePath();
    g.fill();
  }
  const bar = dark ? '#6b5430' : c;
  const y = m + w / 2 - m;
  line(g, bar, w * 0.03, [w / 2, 0], [w / 2, h]);
  for (const q of [y, y + (h - y) * 0.36, y + (h - y) * 0.7]) line(g, bar, w * 0.03, [0, q], [w, q]);
  for (const a of [Math.PI * 1.25, Math.PI * 1.75]) line(g, bar, w * 0.025, [w / 2, y], [w / 2 + Math.cos(a) * w, y + Math.sin(a) * w]);
  g.restore();
};

/** Plain panes with a curtain, for the sides one hardly sees. */
export const sash: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4f4a40' : '#f7f6f1', 0, 0, w, h);
  fill(g, dark ? '#e8b46a' : '#3f7d92', w * 0.07, h * 0.06, w * 0.86, h * 0.88);
  fill(g, dark ? '#f7d596' : '#6fb0c4', w * 0.07, h * 0.06, w * 0.86, h * 0.3);
  for (const x of [0.33, 0.64]) fill(g, dark ? '#4f4a40' : '#24313a', w * x, h * 0.06, w * 0.03, h * 0.88);
  fill(g, dark ? '#4f4a40' : '#24313a', w * 0.07, h * 0.36, w * 0.86, h * 0.035);
};

/** Slats, one over another. */
export const louvres: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#6d685c' : '#f5f4ef', 0, 0, w, h);
  const n = 9;
  for (let i = 0; i < n; i++) {
    fill(g, dark ? '#1c1a16' : '#7c8086', w * 0.08, (h * (i + 0.62)) / n, w * 0.84, (h * 0.3) / n);
    fill(g, dark ? '#8a8474' : '#ffffff', w * 0.08, (h * (i + 0.12)) / n, w * 0.84, (h * 0.42) / n);
  }
};

// ---- doors: each of them one that Lou can go up to

/** The word that tells it is open, on a card in the glass. */
function openCard(g: Ctx, x: number, y: number, s: number, dark: boolean, c = '#d81e5b'): void {
  heart(g, x, y, s);
  g.fillStyle = dark ? '#ff4f80' : c;
  g.fill();
  type(g, 'OPEN', x, y - s * 0.06, s * 0.62, s * 0.3, { font: SANS, color: '#ffffff' });
}

/** Graceland's: white, six panels, in a fluted frame with a fan over it. */
export const panelDoor: Paint = (g, w, h, dark) => {
  fill(g, '#e9e6dd', 0, 0, w, h);
  fill(g, '#cfcbc0', w * 0.05, 0, w * 0.02, h);
  fill(g, '#cfcbc0', w * 0.93, 0, w * 0.02, h);
  fill(g, '#fdfcf8', w * 0.14, h * 0.1, w * 0.72, h * 0.9);
  for (const [y, t] of [[0.15, 0.17], [0.38, 0.3], [0.74, 0.2]]) {
    for (const x of [0.21, 0.53]) {
      fill(g, '#c9c6bd', w * x, h * y, w * 0.26, h * t);
      fill(g, '#f4f2ec', w * (x + 0.02), h * (y + 0.012), w * 0.22, h * (t - 0.02));
    }
  }
  disc(g, '#c8a24a', w * 0.79, h * 0.7, w * 0.03);
  fill(g, '#1f5fae', w * 0.4, 0, w * 0.2, h * 0.075);
  if (dark) dim(g, w, h, 0.72);
  openCard(g, w * 0.5, h * 0.27, w * 0.38, dark, '#2b6fd0');
};

/** Little White's: two white leaves with black glass and white iron vines in it. */
export const scrollDoor: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#8d8878' : '#fbfaf6', 0, 0, w, h);
  for (const x0 of [0.05, 0.515]) {
    const [x, y, ww, hh] = [w * (x0 + 0.055), h * 0.09, w * 0.325, h * 0.58];
    fill(g, dark ? '#5d5848' : '#d8d5cb', w * x0, h * 0.02, w * 0.435, h * 0.98);
    fill(g, dark ? '#928c7a' : '#ffffff', w * (x0 + 0.012), h * 0.028, w * 0.411, h * 0.97);
    fill(g, dark ? '#ffcf7c' : '#1d2226', x, y, ww, hh);
    g.strokeStyle = dark ? '#6a5a3a' : '#f7f6f2';
    g.lineWidth = w * 0.011;
    g.beginPath();
    g.moveTo(x + ww * 0.5, y + hh);
    g.bezierCurveTo(x + ww * 0.1, y + hh * 0.7, x + ww * 0.95, y + hh * 0.4, x + ww * 0.45, y);
    g.stroke();
    for (const [cx, cy, r, a, s] of [[0.3, 0.8, 0.2, 0, 1], [0.72, 0.68, 0.2, 3.1, -1], [0.28, 0.5, 0.2, 0.3, 1], [0.74, 0.34, 0.2, 3, -1], [0.3, 0.18, 0.2, 0, 1]] as const) curl(g, x + cx * ww, y + cy * hh, r * ww, a, s);
    fill(g, dark ? '#5d5848' : '#d8d5cb', w * (x0 + 0.055), h * 0.74, w * 0.325, h * 0.19);
    fill(g, dark ? '#928c7a' : '#fbfaf6', w * (x0 + 0.066), h * 0.75, w * 0.303, h * 0.17);
  }
  for (const x of [0.468, 0.532]) disc(g, '#d8b45a', w * x, h * 0.55, w * 0.012);
  openCard(g, w * 0.27, h * 0.3, w * 0.17, dark);
};

/** Bliss's: glass doors with the flower wall lit behind them. */
export const glassDoor: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#a8956c' : '#fbfaf6', 0, 0, w, h);
  for (const x of [0.03, 0.27, 0.5, 0.735]) {
    const room = g.createLinearGradient(0, 0, 0, h);
    if (dark) [[0, '#fff0c8'], [0.7, '#ffd590'], [1, '#c8935a']].forEach(([s, c]) => room.addColorStop(s as number, c as string));
    else [[0, '#d8cbb0'], [0.6, '#b9a988'], [1, '#857861']].forEach(([s, c]) => room.addColorStop(s as number, c as string));
    g.fillStyle = room;
    g.fillRect(w * x, h * 0.03, w * 0.215, h * 0.93);
    for (let i = 0; i < 22; i++) {
      const [cx, cy, r] = [w * (x + 0.02 + ((i * 53) % 17) * 0.0105), h * (0.12 + ((i * 29) % 23) * 0.02), w * (0.014 + (i % 3) * 0.006)];
      disc(g, dark ? '#fffdf2' : '#f6f2e8', cx, cy, r);
      disc(g, dark ? '#ffe9bd' : '#ddd5c4', cx, cy, r * 0.45);
    }
    for (const y of [0.32, 0.62]) fill(g, dark ? '#a8956c' : '#fbfaf6', w * x, h * y, w * 0.215, h * 0.012);
  }
  fill(g, '#b8b9ba', w * 0.478, h * 0.42, w * 0.012, h * 0.2);
  fill(g, '#b8b9ba', w * 0.51, h * 0.42, w * 0.012, h * 0.2);
  openCard(g, w * 0.375, h * 0.24, w * 0.15, dark, '#2f6fc8');
};

/** The Chapel of the Flowers': two leaves of glass with gold scrolls, in a white arch. */
export const courtDoor: Paint = (g, w, h, dark) => {
  g.fillStyle = dark ? '#8d8474' : '#fbf8f0';
  rounded(g, w, h, 0);
  g.fill();
  g.save();
  rounded(g, w, h, w * 0.06);
  g.clip();
  fill(g, dark ? '#ffd795' : '#59524a', 0, 0, w, h);
  g.strokeStyle = dark ? '#8a6424' : '#c9a55a';
  g.lineWidth = w * 0.014;
  for (const [x, y, a, s] of [[0.27, 0.42, 0, 1], [0.73, 0.42, Math.PI, -1], [0.27, 0.66, 0, -1], [0.73, 0.66, Math.PI, 1], [0.36, 0.2, 0.4, 1], [0.64, 0.2, 2.7, -1]] as const) curl(g, x * w, y * h, w * 0.13, a, s);
  g.restore();
  const c = dark ? '#6f6858' : '#fbf8f0';
  fill(g, c, w * 0.475, h * 0.3, w * 0.05, h * 0.7);
  fill(g, c, 0, h * 0.29, w, h * 0.03);
  for (const x of [0.06, 0.525]) fill(g, c, w * x, h * 0.84, w * 0.42, h * 0.16);
  for (const x of [0.44, 0.545]) fill(g, '#d2ad55', w * x, h * 0.52, w * 0.018, h * 0.14);
  openCard(g, w * 0.27, h * 0.53, w * 0.2, dark, '#8a3a5a');
};

/** The drive-up window: a counter, two sliding panes, somebody's roses. */
export const driveWindow: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#8d8878' : '#fbfaf6', 0, 0, w, h);
  fill(g, dark ? '#ffdc98' : '#4b4238', w * 0.05, h * 0.05, w * 0.9, h * 0.8);
  fill(g, dark ? '#f2b968' : '#6d5f4c', w * 0.05, h * 0.52, w * 0.9, h * 0.33);
  for (let i = 0; i < 6; i++) {
    fill(g, ['#e8d9b8', '#c8a04a', '#f3efe6', '#d86a8a'][i % 4], w * (0.1 + i * 0.075), h * 0.16, w * 0.05, h * 0.09);
    fill(g, '#5a4a34', w * (0.09 + i * 0.075), h * 0.25, w * 0.07, h * 0.012);
  }
  // somebody in white behind the counter
  disc(g, '#c99a76', w * 0.7, h * 0.36, w * 0.05);
  g.fillStyle = '#2a2320';
  g.beginPath();
  g.arc(w * 0.7, h * 0.335, w * 0.055, Math.PI, 0);
  g.fill();
  g.fillStyle = '#fbfaf5';
  g.beginPath();
  g.moveTo(w * 0.58, h * 0.68);
  g.quadraticCurveTo(w * 0.7, h * 0.36, w * 0.82, h * 0.68);
  g.closePath();
  g.fill();
  fill(g, dark ? '#8d8878' : '#fbfaf6', w * 0.485, h * 0.05, w * 0.03, h * 0.8);
  fill(g, dark ? '#a49c88' : '#ffffff', 0, h * 0.85, w, h * 0.15);
  for (let i = 0; i < 40; i++) disc(g, ['#d8274a', '#f06a8a', '#3f7a3a', '#ffb0c4'][i % 4], w * (0.02 + (i / 40) * 0.96), h * (0.04 + ((i * 7) % 5) * 0.012), w * 0.018);
  openCard(g, w * 0.26, h * 0.4, w * 0.2, dark);
};

// ---- Graceland

/** The big board square to the street, but for its two rows of bulb letters, which are solid; its outline is `GRACE_BOARD`. */
export const graceBoard: Paint = (g, w, h, dark) => {
  g.beginPath();
  GRACE_BOARD.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)));
  g.closePath();
  g.fillStyle = dark ? '#5d7f9c' : '#dcebf5';
  g.fill();
  g.save();
  g.clip();
  g.strokeStyle = dark ? '#8fc4ff' : '#4d86bd';
  g.lineWidth = w * 0.007;
  g.beginPath();
  GRACE_BOARD.forEach(([x, y], i) => {
    const [px, py] = [w / 2 + (x - 0.5) * w * 0.94, h / 2 + (y - 0.5) * h * 0.9];
    if (i) g.lineTo(px, py);
    else g.moveTo(px, py);
  });
  g.closePath();
  g.stroke();
  for (const s of [-1, 1] as const) {
    for (const [x, y, r, a] of [[0.44, 0.2, 0.035, 0], [0.45, 0.8, 0.03, 0], [0.06, 0.09, 0.03, 1.5], [0.045, 0.91, 0.028, 4.6]] as const) curl(g, w / 2 + s * x * w, y * h, r * w, s > 0 ? a : Math.PI - a, s > 0 ? 1 : -1);
  }
  type(g, 'Graceland', w * 0.5, h * 0.185, w * 0.42, h * 0.19, { font: SCRIPT, color: dark ? '#bfe2ff' : '#7fa9cc', edge: dark ? '#2d5f96' : '#4d7fae', edgeW: 0.05 });
  type(g, 'Presents A Storybook Chapel', w * 0.5, h * 0.815, w * 0.7, h * 0.085, { font: SCRIPT, color: dark ? '#cfe8ff' : '#3f78b0' });
  heart(g, w * 0.5, h * 0.915, h * 0.075);
  g.fillStyle = dark ? '#6fb4ff' : '#2f6fb8';
  g.fill();
  g.restore();
};
/** From the top left corner round with the clock: the top and the foot swell to the middle. */
export const GRACE_BOARD: readonly XY[] = (() => {
  const top = Array.from({ length: 13 }, (_, i): XY => {
    const t = i / 12;
    return [0.012 + t * 0.976, 0.115 - 0.1 * Math.sin(t * Math.PI) ** 2 + 0.022 * Math.cos(t * Math.PI * 6)];
  });
  const side = Array.from({ length: 3 }, (_, i): XY => [0.988 - 0.012 * Math.sin(((i + 1) / 4) * Math.PI), 0.137 + 0.72 * ((i + 1) / 4)]);
  return [...top, ...side, ...top.map(([x, y]): XY => [1 - x, 1 - y]), ...side.map(([x, y]): XY => [1 - x, 1 - y])];
})();

export const plate619: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#7f98ad' : '#e6f0f7', w * 0.03, h * 0.08, w * 0.94, h * 0.84);
  fill(g, dark ? '#7f98ad' : '#e6f0f7', w * 0.2, 0, w * 0.6, h);
  type(g, '619', w * 0.5, h * 0.52, w * 0.8, h * 0.74, { font: HEAVY, color: dark ? '#12386e' : '#2467b0' });
};

export const graceCard: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#a9a595' : '#fbfaf6', 0, h * 0.03, w, h * 0.97);
  g.strokeStyle = '#8a8f98';
  g.lineWidth = 2;
  g.strokeRect(6, h * 0.05, w - 12, h * 0.92);
  type(g, 'Graceland', w * 0.5, h * 0.12, w * 0.76, h * 0.1, { font: SCRIPT, color: '#6a6f86' });
  type(g, 'WEDDING', w * 0.5, h * 0.215, w * 0.82, h * 0.085, { font: SANS, color: '#5a3a92' });
  type(g, 'CHAPEL', w * 0.5, h * 0.295, w * 0.74, h * 0.085, { font: SANS, color: '#5a3a92' });
  rocker(g, w * 0.5, h * 0.52, h * 0.3, '#2b2d34', '#5a3a92');
  ['WALK-INS WELCOME', 'VOWS WITH THE KING', 'DAY AND NIGHT'].forEach((t, i) => type(g, t, w * 0.5, h * (0.745 + i * 0.065), w * 0.8, h * 0.05, { font: NARROW, color: '#3a3f4a' }));
  heart(g, w * 0.5, h * 0.935, w * 0.08);
  g.fillStyle = '#2f6fb8';
  g.fill();
};

/** A singer with a guitar, one leg out, seen as a cut-out `h` high about (x, y). */
function rocker(g: Ctx, x: number, y: number, h: number, c: string, guitar: string, outline = false): void {
  const s = h / 100;
  const at = (px: number, py: number): XY => [x + px * s, y + py * s];
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = c;
  g.fillStyle = c;
  const limb = (w: number, ...p: readonly XY[]): void => line(g, c, w * s, ...p.map(([a, b]) => at(a, b)));
  if (outline) {
    // bent rod: every line of him one bar
    limb(2.6, [-3, -26], [-9, -8], [-8, 8], [-20, 26], [-30, 47], [-36, 48]);
    limb(2.6, [8, -26], [10, -6], [8, 8], [22, 22], [20, 46], [28, 48]);
    limb(2.6, [-3, -26], [-16, -14], [-8, 0]);
    limb(2.6, [8, -26], [22, -22], [30, -14]);
    limb(2.6, [-6, 8], [1, 14], [6, 8]);
    g.lineWidth = 2.6 * s;
    g.beginPath();
    g.arc(...at(2, -37), 9 * s, 0, Math.PI * 2);
    g.stroke();
    limb(3.4, [-7, -42], [2, -49], [11, -42]);
  } else {
    limb(12, [-3, -20], [2, 4], [4, -20]);
    limb(8, [0, 6], [-14, 26], [-26, 46]);
    limb(5, [-26, 47], [-33, 47]);
    limb(8, [4, 6], [18, 24], [16, 46]);
    limb(5, [16, 47], [24, 47]);
    limb(5, [-6, -22], [-17, -12], [-6, -1]);
    limb(5, [8, -22], [20, -18], [30, -13]);
    g.fillStyle = '#d9a47e';
    g.beginPath();
    g.arc(...at(2, -36), 7.5 * s, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#17130f';
    g.beginPath();
    g.ellipse(...at(2, -41), 9 * s, 5.5 * s, -0.15, 0, Math.PI * 2);
    g.fill();
  }
  // the guitar across him
  g.fillStyle = guitar;
  g.strokeStyle = outline ? c : guitar;
  g.lineWidth = 2.6 * s;
  for (const [px, py, r] of [[-7, 1, 9], [3, -3, 6.5]]) {
    g.beginPath();
    g.arc(...at(px, py), r * s, 0, Math.PI * 2);
    if (outline) g.stroke();
    else g.fill();
  }
  line(g, outline ? c : '#5a3a1c', 3 * s, at(8, -5), at(36, -16));
  g.restore();
}

/** The iron yard gate: blue bars with the guitar player bent into them. */
export const guitarGate: Paint = (g, w, h, dark) => {
  const c = dark ? '#1b3550' : '#2f6da4';
  const [m, t] = [w * 0.02, w * 0.016];
  g.strokeStyle = c;
  g.lineWidth = t * 1.6;
  g.strokeRect(m, m, w - 2 * m, h - 2 * m);
  for (let i = 1; i < 14; i++) line(g, dark ? '#16293c' : '#6c9cc4', t * 0.75, [(w * i) / 14, m], [(w * i) / 14, h - m]);
  g.lineWidth = t;
  g.strokeStyle = c;
  for (const s of [-1, 1] as const) for (const y of [0.13, 0.88]) curl(g, w * 0.5 + s * w * 0.36, h * y, w * 0.07, s > 0 ? 0 : Math.PI, s);
  rocker(g, w * 0.5, h * 0.5, h * 0.86, c, c, true);
};

export const clock: Paint = (g, w, h, dark) => {
  const r = w / 2;
  disc(g, '#16181b', r, r, r);
  disc(g, dark ? '#fff0c4' : '#f4f1e6', r, r, r * 0.86);
  g.save();
  g.translate(r, r);
  for (let i = 0; i < 12; i++) {
    g.save();
    g.rotate((i / 12) * Math.PI * 2);
    fill(g, '#16181b', -r * 0.035, -r * 0.8, r * 0.07, r * (i % 3 ? 0.14 : 0.24));
    g.restore();
  }
  for (const [a, l, t] of [[-1.05, 0.44, 0.09], [0.86, 0.66, 0.06]]) {
    g.save();
    g.rotate(a);
    fill(g, '#16181b', -r * t * 0.5, -r * l, r * t, r * (l + 0.12));
    g.restore();
  }
  g.restore();
};

// ---- A Little White Wedding Chapel

/** Two ribbon ends. */
function ribbon(g: Ctx, x: number, y: number, s: number, way: 1 | -1, c: string, shade: string): void {
  g.lineCap = 'butt';
  for (const [o, col] of [[0, shade], [-s * 0.05, c]] as const) {
    g.strokeStyle = col;
    g.lineWidth = s * 0.26;
    g.beginPath();
    g.moveTo(x, y + o);
    g.bezierCurveTo(x + way * s * 0.5, y - s * 0.7 + o, x + way * s * 0.45, y + s * 0.65 + o, x + way * s, y + s * 0.05 + o);
    g.stroke();
  }
}
/** The upper box: its outline is `LITTLE_BOARD`, a house with a notch in each side of its gable. */
export const littleBoard: Paint = (g, w, h, dark) => {
  g.beginPath();
  LITTLE_BOARD.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)));
  g.closePath();
  g.fillStyle = dark ? '#6f6d68' : '#f6f5f1';
  g.fill();
  if (dark) {
    g.save();
    g.clip();
    g.strokeStyle = '#8fe8ff';
    g.lineWidth = w * 0.03;
    g.stroke();
    g.restore();
  } else {
    g.strokeStyle = '#b9b7b0';
    g.lineWidth = w * 0.014;
    g.stroke();
  }
  const word = (t: string, y: number, ww: number, hh: number): void => {
    type(g, t, w * 0.505 + w * 0.012, h * y + w * 0.014, w * ww, h * hh, { font: SLAB, color: dark ? '#6a3a10' : '#c98a1c' });
    type(g, t, w * 0.5, h * y, w * ww, h * hh, { font: SLAB, color: dark ? '#fff2df' : '#6b2430', edge: dark ? '#ff9a6a' : '#d9a02c', edgeW: 0.07 });
  };
  word('a', 0.2, 0.2, 0.1);
  word('Little', 0.31, 0.46, 0.135);
  word('White Chapel', 0.44, 0.86, 0.13);
  // the little arch with the two hearts in it, a ribbon to each side
  g.strokeStyle = dark ? '#ff5a4a' : '#a9a8a3';
  g.lineWidth = w * (dark ? 0.016 : 0.008);
  g.beginPath();
  g.moveTo(w * 0.32, h * 0.9);
  g.lineTo(w * 0.32, h * 0.68);
  g.arc(w * 0.5, h * 0.68, w * 0.18, Math.PI, 0);
  g.lineTo(w * 0.68, h * 0.9);
  g.closePath();
  g.stroke();
  if (dark) {
    g.fillStyle = 'rgba(255,60,40,0.4)';
    g.fill();
  }
  ribbon(g, w * 0.3, h * 0.77, w * 0.19, -1, dark ? '#a5641e' : '#f0bc3a', dark ? '#5a3208' : '#c4851c');
  ribbon(g, w * 0.7, h * 0.71, w * 0.19, 1, dark ? '#a5641e' : '#f0bc3a', dark ? '#5a3208' : '#c4851c');
  for (const [x, y] of [[0.45, 0.73], [0.55, 0.8]]) {
    heart(g, w * x, h * y, w * 0.21);
    g.fillStyle = dark ? '#ff3a30' : '#d8181c';
    g.fill();
    g.strokeStyle = dark ? '#ff8a78' : '#a80f14';
    g.lineWidth = w * 0.008;
    g.stroke();
  }
};
export const LITTLE_BOARD: readonly XY[] = [[0, 0.235], [0.2, 0.125], [0.2, 0.19], [0.31, 0.19], [0.31, 0.155], [0.5, 0.05], [0.69, 0.155], [0.69, 0.19], [0.8, 0.19], [0.8, 0.125], [1, 0.235], [1, 1], [0, 1]];

/** The lower box: a red banner in two folds. */
export const littleBanner: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#fff8ea' : '#f8f7f3', 0, 0, w, h);
  type(g, 'Married', w * 0.23, h * 0.24, w * 0.36, h * 0.25, { font: SCRIPT, color: '#1f2230', turn: -0.12 });
  type(g, 'Tonight', w * 0.78, h * 0.24, w * 0.36, h * 0.25, { font: SCRIPT, color: '#1f2230', turn: -0.12 });
  heart(g, w * 0.5, h * 0.27, h * 0.36);
  g.strokeStyle = '#d8181c';
  g.lineWidth = h * 0.02;
  g.stroke();
  type(g, 'day and', w * 0.5, h * 0.2, w * 0.13, h * 0.08, { font: SERIF, color: '#d8181c' });
  type(g, 'night', w * 0.5, h * 0.29, w * 0.11, h * 0.08, { font: SERIF, color: '#d8181c' });
  const fold = (x0: number, x1: number, y0: number, y1: number, d: number, c: string): void => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x0 * w, y0 * h);
    g.quadraticCurveTo(((x0 + x1) / 2) * w, (y0 - 0.05) * h, x1 * w, y1 * h);
    g.lineTo(x1 * w, (y1 + d) * h);
    g.quadraticCurveTo(((x0 + x1) / 2) * w, (y0 - 0.05 + d) * h, x0 * w, (y0 + d) * h);
    g.closePath();
    g.fill();
  };
  fold(0.04, 0.16, 0.62, 0.55, 0.2, '#9c0f14');
  fold(0.8, 0.97, 0.72, 0.86, 0.1, '#9c0f14');
  fold(0.12, 0.88, 0.55, 0.49, 0.17, '#d8181c');
  fold(0.05, 0.94, 0.77, 0.71, 0.18, '#d8181c');
  type(g, '24 HR DRIVE UP', w * 0.5, h * 0.59, w * 0.62, h * 0.12, { font: SERIF, color: '#ffffff', turn: -0.035 });
  type(g, 'WEDDING WINDOW', w * 0.5, h * 0.81, w * 0.76, h * 0.125, { font: SERIF, color: '#ffffff', turn: -0.035 });
};

/** Words on a bow: `up` is how far the middle rises over the ends, all in pixels. */
function bow(g: Ctx, text: string, cx: number, cy: number, r: number, spread: number, px: number, color: string, font = SERIF): void {
  g.save();
  g.font = font.replace('100px', `${px}px`);
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const wide = [...text].map((c) => g.measureText(c).width + px * 0.12);
  const all = wide.reduce((s, v) => s + v, 0);
  let run = 0;
  [...text].forEach((c, i) => {
    const a = ((run + wide[i] / 2) / all - 0.5) * spread;
    run += wide[i];
    g.save();
    g.translate(cx + Math.sin(a) * r, cy - Math.cos(a) * r);
    g.rotate(a);
    g.fillText(c, 0, 0);
    g.restore();
  });
  g.restore();
}

/** The white bow over the porch with the name on it. Its foot is the patch's; the way in under it is open. */
export const nameBow = (text: string, ink: string): Paint => (g, w, h, dark) => {
  const [r1, r0, cy] = [w * 0.5, w * 0.405, w * 0.5];
  const flat = (h - w * 0.02) / (w * 0.5);
  g.save();
  g.scale(1, flat);
  g.beginPath();
  g.arc(w / 2, cy, r1, Math.PI, 0);
  g.arc(w / 2, cy, r0, 0, Math.PI, true);
  g.closePath();
  g.fillStyle = dark ? '#c9c2ad' : '#fbfaf7';
  g.fill();
  g.strokeStyle = dark ? '#6a6350' : '#b0a68e';
  g.lineWidth = w * 0.006;
  g.stroke();
  bow(g, text, w / 2, cy, w * 0.452, 2.35, w * 0.062, ink);
  g.restore();
};

export const plaque = (one: string, two: string, ink = '#1d2740'): Paint => (g, w, h, dark) => {
  g.fillStyle = dark ? '#b08a3a' : '#8a8f98';
  g.beginPath();
  g.roundRect(0, 0, w, h, h * 0.42);
  g.fill();
  g.fillStyle = dark ? '#fff4dc' : '#f7f6f2';
  g.beginPath();
  g.roundRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88, h * 0.38);
  g.fill();
  type(g, one, w * 0.5, h * 0.33, w * 0.84, h * 0.34, { font: SCRIPT, color: ink });
  type(g, two, w * 0.5, h * 0.68, w * 0.62, h * 0.34, { font: SCRIPT, color: ink });
};

/** The half-round board over the tunnel's mouth, gold rim, bulbs. */
export const welcome: Paint = (g, w, h, dark) => {
  const half = (m: number): void => {
    g.beginPath();
    g.ellipse(w / 2, h, w / 2 - m, h - m, 0, Math.PI, 0);
    g.closePath();
    g.fill();
  };
  g.fillStyle = dark ? '#c08a28' : '#c9a24a';
  half(0);
  g.fillStyle = dark ? '#fff6e2' : '#f8f7f3';
  half(h * 0.12);
  for (let i = 0; i <= 34; i++) {
    const a = Math.PI + (Math.PI * i) / 34;
    disc(g, dark ? '#fff2bd' : '#f3e8c4', w / 2 + Math.cos(a) * (w / 2 - h * 0.06), h + Math.sin(a) * (h - h * 0.06), h * 0.03);
  }
  type(g, 'Welcome to the', w * 0.5, h * 0.46, w * 0.36, h * 0.3, { font: SCRIPT, color: '#2a2330' });
  type(g, 'Little White Chapel Tunnel of Love', w * 0.5, h * 0.78, w * 0.8, h * 0.3, { font: SCRIPT, color: '#2a2330' });
  for (const x of [0.255, 0.745]) {
    heart(g, w * x, h * 0.44, h * 0.2);
    g.fillStyle = dark ? '#ff5f8a' : '#d8406a';
    g.fill();
  }
};

/** The gold scrolls beside the heart on the exit arch. */
export const goldScroll: Paint = (g, w, h, dark) => {
  g.lineCap = 'round';
  for (const [c, t] of [[dark ? '#5a2f7a' : '#8a6420', 0.1], [dark ? '#e6b8ff' : '#e8bc4a', 0.055]] as const) {
    g.strokeStyle = c;
    g.lineWidth = h * t;
    curl(g, w * 0.3, h * 0.55, h * 0.34, 2.4, 1, 1.5);
    curl(g, w * 0.72, h * 0.6, h * 0.28, 0.6, -1, 1.5);
    line(g, c, h * t, [w * 0.12, h * 0.8], [w * 0.5, h * 0.93], [w * 0.92, h * 0.86]);
  }
};

/** One leaf of the drive's gate: white bars, gold staves with notes on them. */
export const musicGate: Paint = (g, w, h, dark) => {
  const white = dark ? '#7f7a6a' : '#f4f3ee';
  const gold = dark ? '#a5741e' : '#cf9a2c';
  g.strokeStyle = white;
  g.lineWidth = w * 0.03;
  g.strokeRect(w * 0.015, h * 0.015, w * 0.97, h * 0.97);
  for (let i = 1; i < 13; i++) line(g, white, w * 0.011, [(w * i) / 13, 0], [(w * i) / 13, h]);
  g.strokeStyle = gold;
  for (let i = 0; i < 5; i++) {
    g.lineWidth = w * 0.012;
    g.beginPath();
    g.moveTo(0, h * (0.62 + i * 0.045));
    g.bezierCurveTo(w * 0.35, h * (0.36 + i * 0.045), w * 0.6, h * (0.72 + i * 0.045), w, h * (0.4 + i * 0.045));
    g.stroke();
  }
  g.fillStyle = gold;
  for (const [x, y] of [[0.2, 0.52], [0.42, 0.6], [0.63, 0.56], [0.84, 0.46], [0.3, 0.86], [0.7, 0.88]]) {
    g.beginPath();
    g.ellipse(w * x, h * y, w * 0.045, w * 0.032, -0.4, 0, Math.PI * 2);
    g.fill();
    line(g, gold, w * 0.018, [w * (x + 0.036), h * y], [w * (x + 0.036), h * (y - 0.12)], [w * (x + 0.09), h * (y - 0.1)]);
  }
  heart(g, w * 0.5, h * 0.2, w * 0.42);
  g.lineWidth = w * 0.03;
  g.stroke();
};

/** White iron vines between two bars. */
export const vine: Paint = (g, w, h, dark) => {
  g.strokeStyle = dark ? '#7f7a6a' : '#fbfaf7';
  g.lineWidth = w * 0.09;
  for (const x of [0.05, 0.95]) line(g, g.strokeStyle as string, w * 0.1, [w * x, 0], [w * x, h]);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const y = (h * (i + 0.5)) / n;
    curl(g, w * 0.33, y - h * 0.03, w * 0.24, 0, 1);
    curl(g, w * 0.67, y + h * 0.05, w * 0.24, Math.PI, 1);
  }
};

/** A row of scallops hanging from the patch's top. */
export const scallops = (n: number, c: string, night: string): Paint => (g, w, h, dark) => {
  g.fillStyle = dark ? night : c;
  g.fillRect(0, 0, w, h * 0.42);
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.ellipse((w * (i + 0.5)) / n, h * 0.4, w / n / 2, h * 0.56, 0, 0, Math.PI);
    g.fill();
  }
  fill(g, dark ? 'rgba(0,0,0,0.3)' : 'rgba(120,118,110,0.35)', 0, h * 0.36, w, h * 0.05);
};

/** The heart of white rod on a fence post. */
export const wireHeart: Paint = (g, w, h, dark) => {
  g.strokeStyle = dark ? '#8d8878' : '#fdfcfa';
  g.lineWidth = w * 0.13;
  heart(g, w * 0.5, h * 0.42, w * 0.74);
  g.stroke();
  line(g, g.strokeStyle as string, w * 0.13, [w * 0.5, h * 0.78], [w * 0.5, h]);
};

/** The garden painted on the wall along the tunnel: lawn, hills, trees, a white trellis with roses. */
export const mural: Paint = (g, w, h, dark) => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  [[0, '#a9cfc8'], [0.45, '#cfe3cc'], [0.5, '#6f9e62'], [1, '#3d7440']].forEach(([s, c]) => sky.addColorStop(s as number, c as string));
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) disc(g, ['rgba(70,120,72,0.55)', 'rgba(110,158,96,0.5)', 'rgba(50,96,60,0.5)'][i % 3], ((i * 89) % 100) * 0.01 * w, h * (0.34 + ((i * 31) % 10) * 0.018), h * (0.05 + (i % 4) * 0.018));
  g.strokeStyle = '#f6f5ef';
  for (const cx of [0.17, 0.5, 0.83]) {
    g.lineWidth = h * 0.03;
    g.beginPath();
    g.moveTo(w * (cx - 0.09), h);
    g.lineTo(w * (cx - 0.09), h * 0.42);
    g.arc(w * cx, h * 0.42, w * 0.09, Math.PI, 0);
    g.lineTo(w * (cx + 0.09), h);
    g.stroke();
    g.lineWidth = h * 0.008;
    for (let i = 1; i < 9; i++) {
      line(g, '#f6f5ef', h * 0.008, [w * (cx - 0.09), h * (0.42 + i * 0.065)], [w * (cx - 0.05), h * (0.36 + i * 0.065)]);
      line(g, '#f6f5ef', h * 0.008, [w * (cx + 0.09), h * (0.42 + i * 0.065)], [w * (cx + 0.05), h * (0.36 + i * 0.065)]);
    }
    for (let i = 0; i < 34; i++) {
      const a = Math.PI * (i / 33);
      disc(g, ['#e98aa4', '#f6c3d0', '#4a7c48', '#d85a7c'][i % 4], w * cx - Math.cos(a) * w * (0.09 + ((i * 7) % 5) * 0.003), h * 0.42 - Math.sin(a) * w * 0.09, h * 0.022);
    }
  }
  if (dark) dim(g, w, h, 0.55);
};

export const loveSign: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#a5741e' : '#c9a24a', 0, 0, w, h);
  fill(g, dark ? '#2d1450' : '#3f2170', w * 0.04, h * 0.055, w * 0.92, h * 0.89);
  heart(g, w * 0.5, h * 0.48, h * 0.86);
  g.fillStyle = dark ? '#ffe9b8' : '#f0e4c0';
  g.fill();
  ["World's First", 'Drive Thru', 'Tunnel', 'of Love'].forEach((t, i) => type(g, t, w * 0.5, h * (0.26 + i * 0.13), w * [0.42, 0.36, 0.26, 0.2][i], h * 0.12, { font: SERIF, color: '#3f2170' }));
};

/** The pylon by the side drive: the singer on pink. */
export const kingPanel: Paint = (g, w, h, dark) => {
  const pink = g.createLinearGradient(0, 0, 0, h);
  [[0, dark ? '#ff8ab8' : '#f0a8c4'], [0.5, dark ? '#ffd2e4' : '#fbe0ea'], [1, dark ? '#ff7aa8' : '#e88fb0']].forEach(([s, c]) => pink.addColorStop(s as number, c as string));
  g.fillStyle = pink;
  g.fillRect(0, 0, w, h);
  rocker(g, w * 0.46, h * 0.52, h * 0.86, '#fbf7ec', '#c8281e');
};
export const withLove: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#e8e0cc' : '#fbfaf6', 0, 0, w, h);
  type(g, 'With', w * 0.5, h * 0.28, w * 0.4, h * 0.4, { font: SCRIPT, color: '#c42a62' });
  type(g, 'Love', w * 0.5, h * 0.7, w * 0.66, h * 0.52, { font: SCRIPT, color: '#c42a62' });
};
export const weddingOval: Paint = (g, w, h, dark) => {
  g.fillStyle = dark ? '#ff6a9a' : '#d83a6e';
  g.beginPath();
  g.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 28; i++) disc(g, '#ffe3ec', w / 2 + Math.cos((i / 28) * Math.PI * 2) * w * 0.455, h / 2 + Math.sin((i / 28) * Math.PI * 2) * h * 0.42, h * 0.03);
  g.fillStyle = dark ? '#fff4f0' : '#fdf6f6';
  g.beginPath();
  g.ellipse(w / 2, h / 2, w * 0.41, h * 0.35, 0, 0, Math.PI * 2);
  g.fill();
  type(g, 'A Little White', w * 0.5, h * 0.36, w * 0.4, h * 0.18, { font: SCRIPT, color: '#c42a62' });
  type(g, 'Wedding Chapel', w * 0.5, h * 0.58, w * 0.7, h * 0.3, { font: SCRIPT, color: '#c42a62' });
};

/** The tunnel's ceiling, painted on the vault: night blue, stars, a moon, clouds, cherubs, and the vows running down the middle. */
export const vows = (words: readonly string[], moonAt: number, seed: number) => (g: Ctx, w: number, h: number): void => {
  const deep = g.createLinearGradient(0, 0, 0, h);
  [[0, '#3a3a9c'], [0.12, '#1c2a66'], [0.5, '#0f1f4a'], [0.88, '#1c2a66'], [1, '#3a3a9c']].forEach(([s, c]) => deep.addColorStop(s as number, c as string));
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  let s = seed * 7919 + 11;
  const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < w / 14; i++) {
    const [x, y, l] = [r() * w, h * (r() < 0.5 ? 0.12 + r() * 0.16 : 0.72 + r() * 0.16), h * (0.1 + r() * 0.16)];
    const cloud = g.createRadialGradient(x, y, 0, x, y, l);
    cloud.addColorStop(0, 'rgba(176,194,255,0.13)');
    cloud.addColorStop(1, 'rgba(190,206,255,0)');
    g.save();
    g.translate(x, y);
    g.scale(2.6, 0.7);
    g.translate(-x, -y);
    g.fillStyle = cloud;
    g.fillRect(x - l, y - l, l * 2, l * 2);
    g.restore();
  }
  for (let i = 0; i < w / 5; i++) disc(g, `rgba(255,255,255,${0.45 + r() * 0.5})`, r() * w, r() * h, 0.6 + r() * 1.3);
  for (let i = 0; i < w / 70; i++) {
    const [x, y, l] = [r() * w, h * (0.12 + r() * 0.76), 5 + r() * 5];
    line(g, 'rgba(255,255,255,0.85)', 1.1, [x - l, y], [x + l, y]);
    line(g, 'rgba(255,255,255,0.85)', 1.1, [x, y - l], [x, y + l]);
  }
  // the crescent
  const [mx, my, mr] = [w * moonAt, h * 0.36, h * 0.15];
  g.fillStyle = '#ffe07a';
  g.beginPath();
  g.arc(mx, my, mr, 0.6, Math.PI * 2 - 1.6);
  g.arc(mx + mr * 0.42, my - mr * 0.22, mr * 0.82, Math.PI * 2 - 1.95, 0.95, true);
  g.closePath();
  g.fill();
  for (let i = 0; i < w / 62; i++) cherub(g, (i + 0.3 + r() * 0.5) * 62, h * (i % 2 ? 0.2 + r() * 0.08 : 0.76 + r() * 0.08), h * (0.062 + r() * 0.02), r() * 1.2 - 0.6, i % 4 < 2);
  const room = w / words.length;
  words.forEach((t, i) => type(g, t, room * (i + 0.5), h * 0.52, room * 0.86, h * 0.14, { font: SERIF, color: '#f3efe2' }));
};
/** A plump child on small gold wings, flying to the right; `s` is about half its length. */
function cherub(g: Ctx, x: number, y: number, s: number, a: number, left: boolean): void {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(left ? -s : s, s);
  const blob = (c: string, cx: number, cy: number, rx: number, ry: number, t: number): void => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, t, 0, Math.PI * 2);
    g.fill();
  };
  for (let i = 0; i < 5; i++) blob(i % 2 ? '#d8973a' : '#f0bf62', -0.34 - i * 0.13, -0.5 - i * 0.03, 0.46 - i * 0.04, 0.08, 0.95 - i * 0.16);
  const [skin, shade] = ['#dca47e', '#b87a56'];
  blob(shade, -0.74, 0.3, 0.3, 0.13, 0.15);
  blob(skin, -0.98, 0.18, 0.25, 0.085, -0.9);
  blob(skin, -0.5, 0.2, 0.32, 0.17, 0.35);
  blob(shade, -0.92, 0.46, 0.27, 0.085, 0.5);
  blob(shade, 0.02, 0.06, 0.45, 0.27, 0.12);
  blob(skin, 0.02, 0.02, 0.44, 0.25, 0.12);
  blob(skin, 0.5, 0.16, 0.3, 0.085, 0.5);
  blob(skin, 0.6, -0.1, 0.34, 0.08, -0.35);
  blob(skin, 0.4, -0.34, 0.21, 0.23, 0.1);
  for (const [cx, cy, r] of [[0.22, -0.42, 0.11], [0.3, -0.54, 0.12], [0.43, -0.58, 0.11], [0.54, -0.53, 0.08], [0.2, -0.29, 0.09]]) blob('#8a4e22', cx, cy, r, r, 0);
  blob('#c98f6a', 0.52, -0.3, 0.05, 0.03, 0);
  g.restore();
}

// ---- Bliss

/** The stacked sign on the pole, 2 by 5: hearts of tube light to the street, WEDDING down the side of the building. */
export const blissBoard = (flip: boolean): Paint => (g, w, h, dark) => {
  g.save();
  if (flip) {
    g.translate(w, 0);
    g.scale(-1, 1);
  }
  const back = dark ? '#3a2a22' : '#55565c';
  const tube = (c: string, day: string): string => (dark ? c : day);
  // the post of the word, at the building's side
  fill(g, dark ? '#e08a2a' : '#b56a2c', w * 0.5, h * 0.2, w * 0.38, h * 0.6);
  const hearts: readonly (readonly [number, number, number, boolean])[] = [[0.62, 0.075, 0.42, true], [0.27, 0.31, 0.5, false], [0.27, 0.5, 0.47, true], [0.27, 0.68, 0.36, false]];
  for (const [x, y, s, pink] of hearts) {
    heart(g, x * w, y * h, s * w * 1.14);
    g.fillStyle = back;
    g.fill();
    heart(g, x * w, y * h, s * w);
    g.fillStyle = pink ? tube('#ffc9bd', '#e8b8b4') : tube('#2a5f96', '#6a9ac4');
    g.fill();
    g.save();
    g.clip();
    for (let i = -9; i < 10; i++) line(g, pink ? tube('#fff1ea', '#f6dcd8') : tube('#8fe2ff', '#a9cfe8'), w * 0.012, [x * w - w, y * h + i * w * 0.045 + 4], [x * w + w, y * h + i * w * 0.045]);
    g.restore();
    heart(g, x * w, y * h, s * w);
    g.strokeStyle = tube('#ff5fa8', '#d85a90');
    g.lineWidth = w * 0.028;
    g.stroke();
  }
  for (const y of [0.165, 0.86]) {
    g.fillStyle = back;
    g.beginPath();
    g.ellipse(w * 0.5, h * y, w * 0.46, h * 0.058, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  const word = (t: string, x: number, y: number, ww: number, hh: number, font: string): void => type(g, t, (flip ? 1 - x : x) * w, y * h, ww * w, hh * h, { font, color: '#ffffff', edge: dark ? '#ff9a4a' : '#7a3a14', edgeW: 0.06 });
  word('Bliss', 0.5, 0.163, 0.74, 0.115, SCRIPT);
  word('Chapel', 0.5, 0.858, 0.7, 0.085, SCRIPT);
  [...'WEDDING'].forEach((c, i) => word(c, 0.69, 0.265 + i * 0.079, 0.26, 0.075, HEAVY));
};

export const blissName: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#c9ad7c' : '#fbfaf6', 0, 0, w, h);
  fill(g, dark ? '#8a744c' : '#d9d5ca', 0, h * 0.94, w, h * 0.06);
  type(g, 'Bliss', w * 0.51, h * 0.43, w * 0.66, h * 0.74, { font: SCRIPT, color: dark ? '#cfe6ff' : '#d8e4f0' });
  type(g, 'Bliss', w * 0.5, h * 0.41, w * 0.66, h * 0.74, { font: SCRIPT, color: dark ? '#2f8cff' : '#2f6fc0' });
  type(g, 'WEDDING CHAPEL', w * 0.5, h * 0.83, w * 0.66, h * 0.15, { font: HEAVY, color: dark ? '#7a3fd0' : '#4a3a78' });
};
export const number = (t: string, ground: string, ink: string): Paint => (g, w, h, dark) => {
  fill(g, ground, 0, 0, w, h);
  if (dark) dim(g, w, h, 0.5);
  type(g, t, w * 0.5, h * 0.52, w * 0.86, h * 0.8, { font: SERIF, color: ink });
};

// ---- the Chapel of the Flowers

/** The cream house on the post: the name, the three words, the number. */
export const flowersBoard: Paint = (g, w, h, dark) => {
  const cream = dark ? '#ffe9bd' : '#efe4c8';
  const gold = dark ? '#a5823a' : '#b89a5a';
  g.fillStyle = gold;
  g.beginPath();
  g.moveTo(w * 0.06, h);
  g.lineTo(w * 0.06, h * 0.32);
  g.lineTo(0, h * 0.32);
  g.lineTo(w * 0.5, 0);
  g.lineTo(w, h * 0.32);
  g.lineTo(w * 0.94, h * 0.32);
  g.lineTo(w * 0.94, h);
  g.closePath();
  g.fill();
  g.fillStyle = cream;
  g.beginPath();
  g.moveTo(w * 0.1, h * 0.97);
  g.lineTo(w * 0.1, h * 0.31);
  g.lineTo(w * 0.5, h * 0.055);
  g.lineTo(w * 0.9, h * 0.31);
  g.lineTo(w * 0.9, h * 0.97);
  g.closePath();
  g.fill();
  g.strokeStyle = gold;
  g.lineWidth = w * 0.01;
  curl(g, w * 0.4, h * 0.26, w * 0.06, 0, -1);
  curl(g, w * 0.6, h * 0.26, w * 0.06, Math.PI, 1);
  const ink = '#4a3f2c';
  type(g, 'CHAPEL', w * 0.5, h * 0.45, w * 0.64, h * 0.19, { font: SERIF, color: ink });
  type(g, 'OF THE', w * 0.5, h * 0.62, w * 0.3, h * 0.11, { font: SERIF, color: ink });
  type(g, 'FLOWERS', w * 0.5, h * 0.8, w * 0.7, h * 0.19, { font: SERIF, color: ink });
};
export const threeWords: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#a5823a' : '#b89a5a', 0, 0, w, h);
  fill(g, dark ? '#ffe9bd' : '#efe4c8', w * 0.012, h * 0.06, w * 0.976, h * 0.88);
  type(g, 'Intimate  Elegant  Legendary', w * 0.5, h * 0.5, w * 0.86, h * 0.66, { font: SCRIPT, color: '#5a4a30' });
};

/** The black scrolled shield on the gables, gold letters; or white with dark ones, on its little post. */
export const shield = (white: boolean): Paint => (g, w, h, dark) => {
  const body = (m: number): void => {
    g.beginPath();
    const p = (x: number, y: number): XY => [w / 2 + (x - 0.5) * (w - m), h / 2 + (y - 0.5) * (h - m)];
    g.moveTo(...p(0, 0.5));
    g.bezierCurveTo(...p(0.1, 0.44), ...p(0.02, 0.24), ...p(0.16, 0.2));
    g.bezierCurveTo(...p(0.26, 0.2), ...p(0.3, 0.06), ...p(0.5, 0));
    g.bezierCurveTo(...p(0.7, 0.06), ...p(0.74, 0.2), ...p(0.84, 0.2));
    g.bezierCurveTo(...p(0.98, 0.24), ...p(0.9, 0.44), ...p(1, 0.5));
    g.bezierCurveTo(...p(0.9, 0.56), ...p(0.98, 0.76), ...p(0.84, 0.8));
    g.bezierCurveTo(...p(0.74, 0.8), ...p(0.7, 0.94), ...p(0.5, 1));
    g.bezierCurveTo(...p(0.3, 0.94), ...p(0.26, 0.8), ...p(0.16, 0.8));
    g.bezierCurveTo(...p(0.02, 0.76), ...p(0.1, 0.56), ...p(0, 0.5));
    g.closePath();
    g.fill();
  };
  g.fillStyle = white ? (dark ? '#6a6350' : '#5a5a44') : dark ? '#7a5a20' : '#a5843e';
  body(0);
  g.fillStyle = white ? (dark ? '#e6dcc4' : '#fbfaf6') : dark ? '#120e08' : '#2a231a';
  body(w * 0.03);
  const ink = white ? '#5a5030' : dark ? '#ffcf72' : '#d9b461';
  type(g, 'CHAPEL', w * 0.5, h * 0.34, w * 0.52, h * 0.2, { font: SERIF, color: ink });
  type(g, 'OF THE', w * 0.5, h * 0.51, w * 0.26, h * 0.11, { font: SERIF, color: ink });
  type(g, 'FLOWERS', w * 0.5, h * 0.67, w * 0.56, h * 0.2, { font: SERIF, color: ink });
};

/** A wedding photograph in a black frame. */
export const wedding = (n: number): Paint => (g, w, h, dark) => {
  fill(g, '#1a1714', 0, 0, w, h);
  const back = g.createLinearGradient(0, 0, w, h);
  back.addColorStop(0, ['#cdb79a', '#a9b7a0', '#b9a5ae'][n % 3]);
  back.addColorStop(1, ['#8a7358', '#66785e', '#77616c'][n % 3]);
  g.fillStyle = back;
  g.fillRect(w * 0.06, h * 0.04, w * 0.88, h * 0.92);
  const [cx, s] = [w * 0.5, w * 0.01];
  g.fillStyle = '#25232a';
  g.beginPath();
  g.moveTo(cx + 2 * s, h * 0.96);
  g.lineTo(cx + 5 * s, h * 0.42);
  g.quadraticCurveTo(cx + 22 * s, h * 0.34, cx + 34 * s, h * 0.46);
  g.lineTo(cx + 34 * s, h * 0.96);
  g.fill();
  g.fillStyle = '#fbf6ec';
  g.beginPath();
  g.moveTo(cx - 40 * s, h * 0.96);
  g.quadraticCurveTo(cx - 24 * s, h * 0.66, cx - 22 * s, h * 0.42);
  g.lineTo(cx - 2 * s, h * 0.42);
  g.quadraticCurveTo(cx + 2 * s, h * 0.66, cx + 8 * s, h * 0.96);
  g.fill();
  disc(g, '#d8a684', cx - 9 * s, h * 0.32, 10 * s);
  disc(g, '#c8946e', cx + 13 * s, h * 0.28, 10.5 * s);
  g.fillStyle = ['#3a2416', '#8a5a2a', '#1c1510'][n % 3];
  g.beginPath();
  g.arc(cx - 11 * s, h * 0.31, 12 * s, Math.PI * 0.75, Math.PI * 1.9);
  g.fill();
  g.fillStyle = ['#1c1510', '#2a1c12', '#6a4a2a'][n % 3];
  g.beginPath();
  g.arc(cx + 14 * s, h * 0.265, 11.5 * s, Math.PI * 1.05, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 6; i++) disc(g, ['#d8274a', '#f2a0b4', '#fff'][i % 3], cx + (i % 3) * 5 * s - 5 * s, h * (0.6 + Math.floor(i / 3) * 0.04), 4 * s);
  if (dark) dim(g, w, h, 0.6);
};
