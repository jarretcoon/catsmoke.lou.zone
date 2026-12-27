// A mall's row of show windows, painted once for a whole wall: eight different displays, each behind its own glass. In metres, the ground at the foot of
// the picture; a wall repeats it every ROW_M.
type Ctx = CanvasRenderingContext2D;

/** How wide the row of eight is, and how high the picture reaches. */
export const ROW_M = 42;
export const ROW_H = 5.25;
const PITCH = ROW_M / 8;
/** One window: how wide, and from where to where above the pavement. */
const GLASS = { w: 4.3, y0: 0.34, y1: 4.1 } as const;

const Y = (h: number): number => ROW_H - h;
const box = (g: Ctx, c: string | CanvasGradient, x: number, y0: number, w: number, y1: number): void => {
  g.fillStyle = c;
  g.fillRect(x, Y(y1), w, y1 - y0);
};
const oval = (g: Ctx, c: string | CanvasGradient, x: number, y: number, rx: number, ry: number, turn = 0): void => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, Y(y), rx, ry, turn, 0, Math.PI * 2);
  g.fill();
};
/** A shape by its corners, metres from (x, floor), rounded through the middles of its sides. */
const shape = (g: Ctx, c: string | CanvasGradient, x: number, floor: number, pts: readonly (readonly [number, number])[]): void => {
  const at = (i: number): [number, number] => [x + pts[i % pts.length][0], Y(floor + pts[i % pts.length][1])];
  const mid = (i: number): [number, number] => [(at(i)[0] + at(i + 1)[0]) / 2, (at(i)[1] + at(i + 1)[1]) / 2];
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(...mid(0));
  for (let i = 1; i <= pts.length; i++) g.quadraticCurveTo(...at(i), ...mid(i));
  g.fill();
};
const limb = (g: Ctx, c: string, w: number, x: number, floor: number, pts: readonly (readonly [number, number])[]): void => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  pts.forEach(([u, v], i) => (i ? g.lineTo(x + u, Y(floor + v)) : g.moveTo(x + u, Y(floor + v))));
  g.stroke();
};
const mix = (hex: string, k: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number): number => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
/** Cloth over a body: light from the left, a shadow on the right. */
const cloth = (g: Ctx, hex: string, x: number, half: number): CanvasGradient => {
  const s = g.createLinearGradient(x - half, 0, x + half, 0);
  s.addColorStop(0, mix(hex, -0.12));
  s.addColorStop(0.32, mix(hex, 0.2));
  s.addColorStop(0.62, hex);
  s.addColorStop(1, mix(hex, -0.42));
  return s;
};

type Wear = 'gown' | 'dress' | 'suit' | 'coat' | 'casual';
interface Look {
  wear: Wear;
  a: string;
  b: string;
  skin?: string;
  /** Mirrored: the other hand on the hip. */
  flip?: boolean;
  bag?: string;
}

/** A shop dummy 1.85 m high, one hand on its hip, dressed. */
function dummy(g: Ctx, x: number, floor: number, l: Look): void {
  const skin = l.skin ?? '#e9e2d8';
  const dark = mix(skin.startsWith('#') ? skin : '#e9e2d8', -0.25);
  g.save();
  if (l.flip) {
    g.translate(x * 2, 0);
    g.scale(-1, 1);
  }
  oval(g, 'rgba(0,0,0,0.28)', x + 0.05, floor + 0.01, 0.34, 0.045);
  oval(g, '#c9c6c0', x, floor + 0.02, 0.2, 0.03);
  const trousers = l.wear === 'suit' || l.wear === 'casual';
  // legs: the weight on one, the other a little out
  if (l.wear !== 'gown') {
    const c = trousers ? l.b : skin;
    const w = trousers ? 0.13 : 0.075;
    limb(g, mix(c.startsWith('#') ? c : '#e9e2d8', -0.22), w, x, floor, [[0.07, 0.9], [0.13, 0.48], [0.17, 0.1]]);
    limb(g, c, w, x, floor, [[-0.06, 0.9], [-0.07, 0.48], [-0.05, 0.1]]);
    for (const [u, v] of [[-0.03, 0.06], [0.21, 0.06]]) oval(g, trousers ? '#1c1814' : l.b, x + u, floor + v, 0.09, 0.04);
  }
  // the arm behind
  const sleeve = l.wear === 'gown' || l.wear === 'dress' ? skin : l.a;
  limb(g, mix(sleeve.startsWith('#') ? sleeve : '#e9e2d8', -0.3), 0.075, x, floor, [[0.17, 1.42], [0.24, 1.16], [0.22, 0.9]]);
  oval(g, dark, x + 0.22, floor + 0.86, 0.035, 0.05);
  const top = cloth(g, l.a, x, 0.26);
  if (l.wear === 'gown') {
    shape(g, top, x, floor, [[-0.16, 1.46], [0.16, 1.46], [0.13, 1.08], [0.2, 0.85], [0.42, 0.04], [0.1, 0], [-0.3, 0.02], [-0.38, 0.06], [-0.19, 0.86], [-0.12, 1.08]]);
    for (const u of [-0.12, 0.02, 0.15]) limb(g, mix(l.a, -0.3), 0.014, x, floor, [[u * 0.7, 0.86], [u * 1.7, 0.06]]);
    limb(g, l.b, 0.045, x, floor, [[-0.12, 1.07], [0.12, 1.07]]);
  } else if (l.wear === 'dress') {
    shape(g, top, x, floor, [[-0.16, 1.47], [0.16, 1.47], [0.13, 1.1], [0.2, 0.88], [0.29, 0.52], [0, 0.49], [-0.27, 0.52], [-0.19, 0.88], [-0.12, 1.1]]);
    limb(g, l.b, 0.04, x, floor, [[-0.12, 1.09], [0.12, 1.09]]);
  } else {
    const hem = l.wear === 'coat' ? 0.56 : 0.8;
    shape(g, top, x, floor, [[-0.2, 1.49], [0.2, 1.49], [0.22, 1.36], [0.17, 1.08], [l.wear === 'coat' ? 0.27 : 0.2, hem], [0, hem - 0.03], [l.wear === 'coat' ? -0.26 : -0.2, hem], [-0.16, 1.08], [-0.22, 1.36]]);
    if (l.wear === 'casual') shape(g, l.b, x, floor, [[-0.03, 1.5], [0.05, 1.5], [0.02, 1.4]]);
    else {
      // the shirt, the tie, the lapels
      shape(g, '#f4f1ea', x, floor, [[-0.07, 1.52], [0.07, 1.52], [0.01, 1.14]]);
      if (l.wear === 'suit') limb(g, l.b === l.a ? '#a01c28' : l.b, 0.03, x, floor, [[0, 1.46], [0.005, 1.2]]);
      limb(g, mix(l.a, -0.4), 0.02, x, floor, [[-0.08, 1.5], [0, 1.13], [0.01, hem + 0.04]]);
      limb(g, mix(l.a, 0.16), 0.02, x, floor, [[0.08, 1.5], [0.01, 1.13]]);
      if (l.wear === 'coat') limb(g, mix(l.a, -0.35), 0.05, x, floor, [[-0.17, 1.06], [0.17, 1.06]]);
    }
  }
  // the arm in front, its hand on the hip
  limb(g, sleeve, 0.078, x, floor, [[-0.18, 1.42], [-0.34, 1.16], [-0.17, 0.98]]);
  oval(g, skin, x - 0.16, floor + 0.97, 0.04, 0.035);
  // neck and head
  limb(g, dark, 0.075, x, floor, [[0, 1.48], [0.005, 1.6]]);
  const face = g.createLinearGradient(x - 0.09, 0, x + 0.1, 0);
  face.addColorStop(0, mix('#f3eee6', 0.2));
  face.addColorStop(0.55, skin);
  face.addColorStop(1, dark);
  oval(g, face, x + 0.01, floor + 1.72, 0.083, 0.118, 0.08);
  if (l.bag) bag(g, x + 0.25, floor + 0.62, 0.26, l.bag);
  g.restore();
}

function bag(g: Ctx, x: number, y: number, w: number, c: string): void {
  g.strokeStyle = mix(c, -0.3);
  g.lineWidth = w * 0.08;
  g.beginPath();
  g.arc(x, Y(y + w * 0.72), w * 0.26, Math.PI, 0);
  g.stroke();
  shape(g, cloth(g, c, x, w * 0.6), x, y, [[-w * 0.44, w * 0.74], [w * 0.44, w * 0.74], [w * 0.58, 0], [-w * 0.58, 0]]);
  box(g, '#e2bd62', x - w * 0.07, y + w * 0.4, w * 0.14, y + w * 0.5);
}

/** A pair of heels, or of trainers. */
function shoes(g: Ctx, x: number, y: number, c: string, flat: boolean): void {
  for (const u of [0.13, 0]) {
    const col = u ? mix(c, -0.3) : c;
    if (flat) {
      shape(g, '#f2f0ea', x + u, y, [[-0.13, 0.05], [0.15, 0.05], [0.16, 0], [-0.14, 0]]);
      shape(g, col, x + u, y, [[-0.13, 0.15], [-0.03, 0.14], [0.06, 0.08], [0.15, 0.07], [0.15, 0.03], [-0.13, 0.03]]);
    } else {
      shape(g, col, x + u, y, [[-0.12, 0.16], [-0.05, 0.12], [0.08, 0.04], [0.16, 0.03], [0.14, 0], [0.03, 0], [-0.09, 0.08], [-0.12, 0.09]]);
      limb(g, col, 0.014, x + u, y, [[-0.115, 0.1], [-0.12, 0]]);
    }
  }
}

const plinth = (g: Ctx, x: number, floor: number, w: number, h: number, c = '#f6f3ec'): void => {
  box(g, 'rgba(0,0,0,0.2)', x - w / 2 + 0.05, floor, w + 0.04, floor + h * 0.97);
  box(g, cloth(g, c, x, w * 0.6), x - w / 2, floor, w, floor + h);
  box(g, mix(c, 0.5), x - w / 2, floor + h - 0.03, w, floor + h);
};

/** A poster on the back wall: sun and dunes in the season's colours, and a line of type. */
function poster(g: Ctx, x: number, y0: number, w: number, y1: number, [sky, sun, far, near]: readonly [string, string, string, string], words: string): void {
  g.save();
  g.beginPath();
  g.rect(x, Y(y1), w, y1 - y0);
  g.clip();
  const s = g.createLinearGradient(0, Y(y1), 0, Y(y0));
  s.addColorStop(0, sky);
  s.addColorStop(1, mix(sun, 0.35));
  box(g, s, x, y0, w, y1);
  oval(g, sun, x + w * 0.66, y0 + (y1 - y0) * 0.6, w * 0.17, w * 0.17);
  shape(g, far, x, y0, [[-w * 0.2, 0], [-w * 0.1, (y1 - y0) * 0.5], [w * 0.4, (y1 - y0) * 0.3], [w * 0.8, (y1 - y0) * 0.52], [w * 1.3, (y1 - y0) * 0.3], [w * 1.3, -1]]);
  shape(g, near, x, y0, [[-w * 0.2, -0.5], [-w * 0.1, (y1 - y0) * 0.24], [w * 0.3, (y1 - y0) * 0.34], [w * 0.75, (y1 - y0) * 0.12], [w * 1.3, (y1 - y0) * 0.26], [w * 1.3, -1]]);
  g.fillStyle = '#fffaf0';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${w * 0.13}px Georgia, "Times New Roman", serif`;
  g.fillText(words, x + w / 2, Y(y0 + (y1 - y0) * 0.86), w * 0.9);
  g.restore();
}

/** What is behind each of the eight windows. `x` is the glass's left edge, `f` the display's floor. */
const SHOWS: readonly { wall: string; floor: string; paint: (g: Ctx, x: number, f: number) => void }[] = [
  { wall: '#e8d9c4', floor: '#cdb996', paint: (g, x, f) => {
    poster(g, x + 1.35, f + 0.9, 1.7, 3.6, ['#e88a5a', '#ffe0a0', '#b8504a', '#6a2a3c'], 'desert gold');
    dummy(g, x + 0.75, f, { wear: 'gown', a: '#c8963c', b: '#7a4a1c' });
    dummy(g, x + 3.5, f, { wear: 'dress', a: '#8a2634', b: '#2a1418', flip: true, bag: '#d8b070' });
  } },
  { wall: '#2b3140', floor: '#4a5162', paint: (g, x, f) => {
    for (let i = 0; i < 5; i++) box(g, 'rgba(255,214,140,0.9)', x + 0.35 + i * 0.86, f + 0.4, 0.04, 3.7);
    dummy(g, x + 0.95, f, { wear: 'suit', a: '#27416e', b: '#1d2f52', skin: '#d8d2c8' });
    dummy(g, x + 2.15, f + 0.18, { wear: 'coat', a: '#b08a5c', b: '#2a2622', skin: '#d8d2c8' });
    dummy(g, x + 3.35, f, { wear: 'suit', a: '#4a4d54', b: '#a01c28', skin: '#d8d2c8', flip: true });
  } },
  { wall: '#f0e4e2', floor: '#d9c3c0', paint: (g, x, f) => {
    for (const [i, h] of [[0, 0.7], [1, 1.15], [2, 0.9], [3, 1.4]] as const) {
      plinth(g, x + 0.62 + i * 1.02, f, 0.7, h, '#fbf2ee');
      bag(g, x + 0.62 + i * 1.02, f + h, 0.46, ['#b8344a', '#1c1c20', '#d9a441', '#3d6b5a'][i]);
      shoes(g, x + 0.55 + i * 1.02, f + 0.02, ['#1c1c20', '#b8344a', '#3d6b5a', '#d9a441'][i], false);
    }
    for (let i = 0; i < 4; i++) oval(g, ['#e8a8a0', '#f6cfae', '#d98a90', '#f2b8b0'][i], x + 0.6 + i * 1.05, f + 2.9 + (i % 2) * 0.35, 0.36, 0.36);
  } },
  { wall: '#3c6a72', floor: '#6f9298', paint: (g, x, f) => {
    poster(g, x + 0.35, f + 0.7, 1.9, 3.7, ['#2f7f9a', '#fff0b8', '#2a5a6a', '#e0b070'], 'pool season');
    dummy(g, x + 2.75, f, { wear: 'casual', a: '#f0efe8', b: '#c9a06a' });
    dummy(g, x + 3.65, f, { wear: 'dress', a: '#f2c230', b: '#ffffff', flip: true });
  } },
  { wall: '#1d1a1e', floor: '#37322e', paint: (g, x, f) => {
    // watches and jewels, each in its own lit box
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
      const [cx, cy] = [x + 0.32 + i * 0.97, f + 0.75 + r * 1.25];
      const lit = g.createRadialGradient(cx + 0.38, Y(cy + 0.75), 0.05, cx + 0.38, Y(cy + 0.45), 0.7);
      lit.addColorStop(0, '#fff4d8');
      lit.addColorStop(1, '#a88450');
      box(g, lit, cx, cy, 0.76, cy + 0.92);
      if ((i + r) % 2) {
        oval(g, '#2a2420', cx + 0.38, cy + 0.36, 0.17, 0.3);
        g.strokeStyle = '#ffe9a0';
        g.lineWidth = 0.035;
        g.beginPath();
        g.arc(cx + 0.38, Y(cy + 0.52), 0.13, 0.15, Math.PI - 0.15);
        g.stroke();
      } else {
        limb(g, '#5a3420', 0.09, cx + 0.38, cy, [[0, 0.1], [0, 0.78]]);
        oval(g, '#e8c46a', cx + 0.38, cy + 0.44, 0.15, 0.15);
        oval(g, '#f8f6f0', cx + 0.38, cy + 0.44, 0.11, 0.11);
      }
    }
  } },
  { wall: '#d8dfd2', floor: '#b9c0ac', paint: (g, x, f) => {
    for (let i = 0; i < 9; i++) limb(g, '#7f9a72', 0.03, x + 0.2 + i * 0.48, 0, [[0, 4], [0.05 * (i % 3), 3.4 - (i % 4) * 0.22]]);
    for (let i = 0; i < 9; i++) oval(g, ['#5f7f56', '#87a878', '#e8b0a0'][i % 3], x + 0.24 + i * 0.48, 3.36 - (i % 4) * 0.22, 0.17, 0.13);
    dummy(g, x + 0.9, f, { wear: 'dress', a: '#5a8f7a', b: '#e8e2d6' });
    dummy(g, x + 2.15, f, { wear: 'gown', a: '#d98a90', b: '#f6e2c8', flip: true });
    dummy(g, x + 3.4, f, { wear: 'casual', a: '#e0d3ba', b: '#6a7a52', flip: true, bag: '#8a5a30' });
  } },
  { wall: '#f4f4f2', floor: '#c8cacc', paint: (g, x, f) => {
    // a wall of trainers
    for (let r = 0; r < 4; r++) {
      box(g, 'rgba(0,0,0,0.18)', x + 0.3, f + 0.52 + r * 0.72, 3.7, f + 0.56 + r * 0.72);
      box(g, '#ffffff', x + 0.3, f + 0.56 + r * 0.72, 3.7, f + 0.6 + r * 0.72);
      for (let i = 0; i < 7; i++) shoes(g, x + 0.52 + i * 0.52, f + 0.6 + r * 0.72, ['#e23b2e', '#1c1c20', '#2f6fd0', '#f2a01c', '#37a06a', '#d8d4cc', '#7a3fb0'][(i * 3 + r * 2) % 7], true);
    }
  } },
  { wall: '#7a2f52', floor: '#a85a78', paint: (g, x, f) => {
    g.save();
    g.beginPath();
    g.rect(x, Y(GLASS.y1), GLASS.w, GLASS.y1 - GLASS.y0);
    g.clip();
    for (let i = 0; i < 12; i++) limb(g, i % 2 ? '#94446a' : '#6a2546', 0.2, x + 2.15, f, [[0, 1.4], [Math.cos((i / 12) * Math.PI * 2) * 4, 1.4 + Math.sin((i / 12) * Math.PI * 2) * 4]]);
    g.restore();
    g.fillStyle = '#ffe9d0';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'italic 0.62px Georgia, "Times New Roman", serif';
    g.fillText('new season', x + 2.15, Y(3.3), 3.6);
    dummy(g, x + 1.35, f, { wear: 'coat', a: '#f0ece4', b: '#1c1a1c', bag: '#1c1c20' });
    dummy(g, x + 2.85, f, { wear: 'gown', a: '#1c1a24', b: '#e2bd62', flip: true });
  } },
];

/**
 * The whole row. `night`: only what shines after closing time (for an emissive map); the stone, the frames and the street are black in it.
 * `stone` is the wall between the windows.
 */
export function paintDisplays(g: Ctx, width: number, height: number, night: boolean, stone: string, awning: string): void {
  g.save();
  g.scale(width / ROW_M, height / ROW_H);
  box(g, night ? '#000000' : stone, 0, 0, ROW_M, ROW_H);
  if (!night) {
    // the stone's joints, and a darker plinth along the pavement
    for (let i = 0; i < 8; i++) box(g, 'rgba(0,0,0,0.13)', i * PITCH - 0.012, 0, 0.024, ROW_H);
    box(g, 'rgba(0,0,0,0.13)', 0, 4.72, ROW_M, 4.745);
    box(g, 'rgba(60,52,44,0.55)', 0, 0, ROW_M, GLASS.y0 - 0.08);
  }
  SHOWS.forEach((s, i) => {
    const x = i * PITCH + (PITCH - GLASS.w) / 2;
    const { w, y0, y1 } = GLASS;
    const f = y0 + 0.16;
    g.save();
    g.beginPath();
    g.rect(x, Y(y1), w, y1 - y0);
    g.clip();
    const back = g.createLinearGradient(0, Y(y1), 0, Y(y0));
    back.addColorStop(0, mix(s.wall, 0.12));
    back.addColorStop(1, mix(s.wall, -0.22));
    box(g, back, x, y0, w, y1);
    // the spots in the ceiling throw a light on the back wall
    for (let k = 0; k < 4; k++) {
      const cx = x + w * (0.125 + k * 0.25);
      const pool = g.createRadialGradient(cx, Y(y1 - 0.2), 0.05, cx, Y(y1 - 0.9), 1.5);
      pool.addColorStop(0, 'rgba(255,244,214,0.75)');
      pool.addColorStop(1, 'rgba(255,244,214,0)');
      box(g, pool, x, y0, w, y1);
    }
    box(g, s.floor, x, y0, w, f + 0.1);
    s.paint(g, x, f);
    if (!night) {
      // the street in the glass: the sky at the top, one slanting gleam
      const sky = g.createLinearGradient(0, Y(y1), 0, Y(y0));
      sky.addColorStop(0, 'rgba(176,204,238,0.36)');
      sky.addColorStop(0.45, 'rgba(150,178,214,0.1)');
      sky.addColorStop(1, 'rgba(10,14,22,0.2)');
      box(g, sky, x, y0, w, y1);
      g.fillStyle = 'rgba(255,255,255,0.09)';
      g.beginPath();
      g.moveTo(x + w * 0.1, Y(y0));
      g.lineTo(x + w * 0.42, Y(y1));
      g.lineTo(x + w * 0.62, Y(y1));
      g.lineTo(x + w * 0.3, Y(y0));
      g.fill();
    }
    g.restore();
    // the frame, one bar up the middle, the band over it and its shadow
    const frame = night ? '#000000' : '#2e3134';
    for (const [u, t] of [[-0.05, 0.1], [w - 0.05, 0.1], [w / 2 - 0.03, 0.06]]) box(g, frame, x + u, y0, t, y1);
    box(g, frame, x - 0.05, y0 - 0.08, w + 0.1, y0 + 0.02);
    box(g, frame, x - 0.05, y1 - 0.06, w + 0.1, y1 + 0.06);
    box(g, night ? mix(awning, -0.6) : awning, x - 0.05, y1 + 0.06, w + 0.1, y1 + 0.5);
    if (!night) {
      box(g, 'rgba(255,255,255,0.22)', x - 0.05, y1 + 0.46, w + 0.1, y1 + 0.5);
      box(g, 'rgba(0,0,0,0.35)', x - 0.05, y1 - 0.12, w + 0.1, y1 - 0.02);
    }
  });
  g.restore();
}
