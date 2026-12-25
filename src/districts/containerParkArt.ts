// The painted sheets of Downtown Container Park (heroContainerPark.district.ts): the shops' windows, their name boards, the paving and the mantis' fire.
import { words } from './heroNynyKit.ts';

type C = CanvasRenderingContext2D;
const fill = (c: C, color: string, x: number, y: number, w: number, h: number): void => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
const dice = (seed: number) => (): number => (seed = (seed * 9301 + 49297) % 233280) / 233280;
export const SANS = "800 #px 'Arial Narrow', Arial, sans-serif";
const SLAB = "700 #px Rockwell, 'Roboto Slab', Georgia, serif";

export const WINDOW = { w: 1024, h: 304, rows: 4 } as const;
export const BOARD = { w: 512, h: 96, columns: 2, rows: 10 } as const;

/** Somebody behind the counter: apron, shoulders, face, hair. */
function clerk(c: C, x: number, y: number, s: number, shirt: string, skin: string, hair: string): void {
  c.fillStyle = shirt;
  c.beginPath();
  c.ellipse(x, y, 34 * s, 74 * s, 0, Math.PI, 0);
  c.fill();
  fill(c, '#1c1a1a', x - 17 * s, y - 40 * s, 34 * s, 40 * s);
  fill(c, skin, x - 7 * s, y - 84 * s, 14 * s, 16 * s);
  c.beginPath();
  c.ellipse(x, y - 98 * s, 15 * s, 20 * s, 0, 0, 7);
  c.fill();
  c.fillStyle = hair;
  c.beginPath();
  c.ellipse(x, y - 106 * s, 17 * s, 16 * s, 0, Math.PI, 0);
  c.fill();
}

const lamps = (c: C, w: number, n: number, y: number): void => {
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    fill(c, '#17150f', x - 1.5, 0, 3, y);
    const g = c.createRadialGradient(x, y + 10, 2, x, y + 10, 78);
    g.addColorStop(0, 'rgba(255,236,190,0.95)');
    g.addColorStop(0.18, 'rgba(255,214,140,0.5)');
    g.addColorStop(1, 'rgba(255,200,120,0)');
    fill(c, g as unknown as string, x - 80, y - 70, 160, 160);
    fill(c, '#2a2620', x - 14, y - 4, 28, 10);
  }
};

/** A kitchen and its counter. */
function kitchen(c: C, w: number, h: number): void {
  const r = dice(11);
  fill(c, '#cbb78e', 0, 0, w, h);
  for (let y = 0; y < h; y += 15) for (let x = (y / 15) % 2 ? -16 : 0; x < w; x += 32) fill(c, ['#e9e2cf', '#dfd6be', '#f2ecdc'][Math.floor(r() * 3)], x + 1, y + 1, 30, 13);
  fill(c, '#5a4c38', 0, h * 0.6, w, h * 0.4);
  for (let i = 0; i < 4; i++) {
    const x = 60 + i * 246;
    fill(c, '#14161a', x, 34, 176, 96);
    fill(c, '#f2c84a', x + 12, 44, 90, 11);
    for (let k = 0; k < 5; k++) {
      fill(c, '#d8d4c8', x + 12, 64 + k * 12, 60 + r() * 46, 4);
      fill(c, '#ff8f4a', x + 142, 64 + k * 12, 20, 4);
    }
  }
  for (let i = 0; i < 26; i++) fill(c, ['#9aa2a8', '#c8482e', '#e0b23a', '#4a7a52', '#f0eadc'][Math.floor(r() * 5)], 20 + i * 39, 146 + r() * 8, 22, 30);
  fill(c, '#7a6a50', 0, 180, w, 5);
  clerk(c, 300, h - 52, 1.05, '#c23a2a', '#b98662', '#241812');
  clerk(c, 640, h - 52, 1, '#2f5fae', '#7a5136', '#120d0a');
  clerk(c, 860, h - 52, 1.04, '#e8e4d8', '#e0b18c', '#5a3416');
  fill(c, '#8b5e34', 0, h - 60, w, 60);
  for (let x = 0; x < w; x += 46) fill(c, 'rgba(40,20,8,0.35)', x, h - 60, 2, 60);
  fill(c, '#e8dcc2', 0, h - 66, w, 8);
  for (let i = 0; i < 18; i++) {
    c.fillStyle = ['#e9c26a', '#c8623a', '#f4ead0', '#7aa04a'][i % 4];
    c.beginPath();
    c.ellipse(40 + i * 56, h - 70, 17, 8, 0, 0, 7);
    c.fill();
  }
  lamps(c, w, 6, 26);
}

/** Rails of clothes, shelves of hats, a dressed dummy or two. */
function rails(c: C, w: number, h: number): void {
  const r = dice(23);
  fill(c, '#e6dccb', 0, 0, w, h);
  fill(c, '#b79a72', 0, h * 0.86, w, h * 0.14);
  const tones = ['#b8372c', '#2f6fae', '#e8b23a', '#1f2430', '#f4efe4', '#3f7a5a', '#c86a9a', '#6a4a86', '#d8763a'];
  for (const [y, n] of [[40, 15], [84, 15]] as const) {
    fill(c, '#7a5c3a', 0, y + 22, w, 6);
    for (let i = 0; i < n; i++) {
      const x = 18 + i * 68 + r() * 10;
      c.fillStyle = tones[Math.floor(r() * tones.length)];
      c.beginPath();
      c.ellipse(x + 20, y + 21, 25, 6, 0, 0, 7);
      c.fill();
      fill(c, c.fillStyle as string, x + 7, y + 2, 26, 18);
    }
  }
  for (let b = 0; b < 3; b++) {
    const x0 = 40 + b * 340;
    fill(c, '#1b1b1d', x0, 138, 230, 5);
    for (const x of [x0, x0 + 226]) fill(c, '#1b1b1d', x, 138, 5, 130);
    for (let i = 0; i < 24; i++) {
      const long = 62 + r() * 34;
      fill(c, tones[Math.floor(r() * tones.length)], x0 + 10 + i * 9, 146, 8, long);
      fill(c, 'rgba(0,0,0,0.25)', x0 + 17 + i * 9, 146, 1.5, long);
    }
  }
  for (const [x, dress] of [[318, '#c8402e'], [656, '#234a7a'], [990, '#e2b84a']] as const) {
    c.fillStyle = dress;
    c.beginPath();
    c.moveTo(x - 20, 112);
    c.lineTo(x + 20, 112);
    c.lineTo(x + 12, 160);
    c.lineTo(x + 32, 250);
    c.lineTo(x - 32, 250);
    c.lineTo(x - 12, 160);
    c.fill();
    fill(c, '#d9c3a6', x - 5, 92, 10, 22);
    c.beginPath();
    c.ellipse(x, 82, 11, 15, 0, 0, 7);
    c.fill();
    fill(c, '#3a2c1e', x - 2, 250, 4, 34);
  }
  lamps(c, w, 7, 14);
}

/** Shelves of little things: candles, jars, bundles, stones, plants. */
function shelves(c: C, w: number, h: number): void {
  const r = dice(37);
  fill(c, '#8a6f52', 0, 0, w, h);
  for (let y = 26; y < h - 40; y += 58) {
    fill(c, '#5f4630', 0, y + 44, w, 7);
    for (let x = 12; x < w - 20; ) {
      const k = r();
      const wide = 14 + r() * 26;
      const tall = 14 + r() * 26;
      if (k < 0.3) {
        fill(c, ['#f4ead2', '#d9b3c4', '#b8cfae', '#e6c98a'][Math.floor(r() * 4)], x, y + 44 - tall, wide * 0.7, tall);
        fill(c, '#ffd77a', x + wide * 0.32, y + 36 - tall, 4, 8);
      } else if (k < 0.55) {
        c.fillStyle = ['#8a5ac0', '#e8a2c0', '#9ad0d8', '#f0ece4'][Math.floor(r() * 4)];
        c.beginPath();
        c.moveTo(x, y + 44);
        c.lineTo(x + wide * 0.4, y + 44 - tall);
        c.lineTo(x + wide * 0.8, y + 44);
        c.fill();
      } else if (k < 0.8) {
        fill(c, '#b85a34', x, y + 32, wide * 0.8, 12);
        c.fillStyle = '#4f7a3e';
        c.beginPath();
        c.ellipse(x + wide * 0.4, y + 24, wide * 0.55, 13, 0, 0, 7);
        c.fill();
      } else fill(c, '#a8b48c', x, y + 30, wide, 14);
      x += wide + 8;
    }
  }
  fill(c, '#3f2e20', 0, h - 44, w, 44);
  clerk(c, 520, h - 30, 1.05, '#7a4a8a', '#d6a27c', '#8a8a8a');
  lamps(c, w, 5, 16);
}

/** A bar: bottles on lit shelves, somebody shaking a drink, stools. */
function bar(c: C, w: number, h: number): void {
  const r = dice(53);
  fill(c, '#2a1a10', 0, 0, w, h);
  for (let y = 0; y < h; y += 19) fill(c, ['#4a2e1a', '#573820', '#412816'][Math.floor(r() * 3)], 0, y, w, 17);
  for (const y of [70, 128, 186]) {
    const g = c.createLinearGradient(0, y - 54, 0, y);
    g.addColorStop(0, 'rgba(255,176,80,0)');
    g.addColorStop(1, 'rgba(255,190,96,0.85)');
    fill(c, g as unknown as string, 60, y - 54, w - 120, 54);
    fill(c, '#1a0f08', 60, y, w - 120, 6);
    for (let x = 70; x < w - 78; x += 15 + r() * 7) {
      const tall = 30 + r() * 15;
      c.fillStyle = ['#7a3a12', '#c87a2a', '#3f5a2a', '#e8d8b0', '#8a1c22', '#1c2a3a'][Math.floor(r() * 6)];
      c.fillRect(x, y - tall * 0.66, 10, tall * 0.66);
      c.fillRect(x + 3, y - tall, 4, tall * 0.4);
      fill(c, 'rgba(255,255,255,0.55)', x + 1, y - tall * 0.42, 8, 7);
    }
  }
  clerk(c, 360, h - 44, 1.12, '#e9e2d4', '#a97a56', '#1c120c');
  clerk(c, 700, h - 44, 1.08, '#24262c', '#e2b48e', '#7a4a1e');
  fill(c, '#6a4022', 0, h - 56, w, 56);
  fill(c, '#a86c3a', 0, h - 62, w, 9);
  for (let x = 40; x < w; x += 118) {
    fill(c, '#14100c', x, h - 40, 34, 8);
    fill(c, '#14100c', x + 14, h - 34, 5, 34);
  }
  lamps(c, w, 8, 20);
}

export function paintWindows(c: C): void {
  [kitchen, rails, shelves, bar].forEach((paint, i) => {
    c.save();
    c.translate(0, i * WINDOW.h);
    c.beginPath();
    c.rect(0, 0, WINDOW.w, WINDOW.h);
    c.clip();
    paint(c, WINDOW.w, WINDOW.h);
    // the frames between the panes
    for (let x = 0; x <= WINDOW.w; x += WINDOW.w / 4) fill(c, '#16181b', x - 5, 0, 10, WINDOW.h);
    fill(c, '#16181b', 0, 0, WINDOW.w, 6);
    c.restore();
  });
}

export function paintBoards(c: C, list: readonly (readonly [name: string, ground: string, letters: string])[]): void {
  list.forEach(([name, ground, letters], i) => {
    const x = (i % BOARD.columns) * BOARD.w;
    const y = Math.floor(i / BOARD.columns) * BOARD.h;
    fill(c, ground, x, y, BOARD.w, BOARD.h);
    c.strokeStyle = letters;
    c.lineWidth = 3;
    c.strokeRect(x + 7, y + 7, BOARD.w - 14, BOARD.h - 14);
    words(c, i % 3 === 1 ? name.toUpperCase() : name, x + BOARD.w / 2, y + BOARD.h / 2 + 3, BOARD.w * 0.86, BOARD.h * 0.62, i % 2 ? SANS : SLAB, letters);
  });
}

/** The courtyard's stone: sand, white and grey slabs of three sizes, no two rows alike. */
export function paintPaving(c: C, size: number): void {
  const r = dice(71);
  const n = 12;
  const s = size / n;
  fill(c, '#8f887c', 0, 0, size, size);
  const taken = new Set<number>();
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      if (taken.has(j * n + i)) continue;
      const wide = r() < 0.36 && i + 1 < n && !taken.has(j * n + i + 1) ? 2 : 1;
      const deep = wide === 2 && r() < 0.5 && j + 1 < n ? 2 : 1;
      for (let b = 0; b < deep; b++) for (let a = 0; a < wide; a++) taken.add((j + b) * n + i + a);
      fill(c, ['#c9bfae', '#d8d2c6', '#aaa59b', '#bfb09a', '#e2ddd2', '#b7b2a8'][Math.floor(r() * 6)], i * s + 1.2, j * s + 1.2, wide * s - 2.4, deep * s - 2.4);
    }
  }
  for (let i = 0; i < 2600; i++) fill(c, r() < 0.5 ? 'rgba(60,52,40,0.10)' : 'rgba(255,255,255,0.12)', r() * size, r() * size, 1.6, 1.6);
}

/** Boards side by side, along the picture's y. */
export function paintPlanks(c: C, size: number): void {
  const r = dice(83);
  for (let i = 0; i < 8; i++) {
    const w = size / 8;
    fill(c, ['#8a5f3c', '#7c5333', '#956a45', '#83593a'][Math.floor(r() * 4)], i * w, 0, w, size);
    for (let k = 0; k < 26; k++) fill(c, 'rgba(48,26,10,0.16)', i * w + r() * w, r() * size, 1.4, 20 + r() * 70);
    fill(c, '#2c1a0e', i * w, 0, 2, size);
  }
}

/** The playground's poured rubber: a blue sea with sand and green islands. */
export function paintRubber(c: C, size: number): void {
  const r = dice(97);
  fill(c, '#2f86a8', 0, 0, size, size);
  for (let i = 0; i < 9; i++) {
    c.fillStyle = ['#d8b878', '#3aa0b8', '#5f9a5a', '#256f94'][i % 4];
    c.beginPath();
    c.ellipse(r() * size, r() * size, 26 + r() * 44, 20 + r() * 30, r() * 3, 0, 7);
    c.fill();
  }
  for (let i = 0; i < 5200; i++) fill(c, ['rgba(255,255,255,0.13)', 'rgba(0,20,40,0.15)', 'rgba(240,200,120,0.13)'][i % 3], r() * size, r() * size, 1.5, 1.5);
}

/** Old steel sheet: patches bolted on, verdigris, rust where the rain runs. Pale, for the colour under it does the rest. */
export function paintHide(c: C, size: number): void {
  const r = dice(29);
  fill(c, '#d8d2bc', 0, 0, size, size);
  for (let i = 0; i < 26; i++) {
    const [x, y, w, h] = [r() * size, r() * size, 30 + r() * 70, 24 + r() * 60];
    fill(c, ['#c2b98e', '#a9c0a4', '#e6d8b0', '#c89a68', '#9ab4a0', '#d6c48c'][i % 6], x, y, w, h);
    c.strokeStyle = 'rgba(40,30,18,0.65)';
    c.lineWidth = 1.4;
    c.strokeRect(x, y, w, h);
    for (let k = 0; k < 6; k++) fill(c, 'rgba(30,24,16,0.8)', x + 4 + (k * (w - 10)) / 5, y + 3, 2.4, 2.4);
  }
  for (let i = 0; i < 260; i++) {
    const [x, y, s] = [r() * size, r() * size, 2 + r() * 11];
    c.fillStyle = ['rgba(146,72,28,0.34)', 'rgba(92,136,112,0.34)', 'rgba(70,46,26,0.32)', 'rgba(250,240,206,0.3)'][i % 4];
    c.beginPath();
    c.ellipse(x, y, s, s * (0.4 + r() * 0.6), r() * 3, 0, 7);
    c.fill();
  }
  for (let i = 0; i < 70; i++) fill(c, 'rgba(120,56,22,0.28)', r() * size, r() * size, 1.6, 12 + r() * 46);
}

/** One tongue of fire, its foot at the bottom. */
export function paintFlame(c: C, w: number, h: number): void {
  const r = dice(5);
  c.clearRect(0, 0, w, h);
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 90; i++) {
    const t = r();
    const wide = w * 0.34 * Math.sin(Math.min(1, t * 1.25 + 0.08) * Math.PI) + 2;
    const x = w / 2 + (r() - 0.5) * wide * 1.5;
    const y = h * (0.97 - t * 0.86);
    const R = wide * (0.35 + r() * 0.5) + 3;
    const g = c.createRadialGradient(x, y, 0, x, y, R);
    const heat = 1 - t;
    g.addColorStop(0, `rgba(255,${Math.round(110 + heat * 130)},${Math.round(20 + heat * 130)},0.34)`);
    g.addColorStop(1, 'rgba(255,60,0,0)');
    c.fillStyle = g;
    c.fillRect(x - R, y - R, R * 2, R * 2);
  }
  c.globalCompositeOperation = 'source-over';
}
