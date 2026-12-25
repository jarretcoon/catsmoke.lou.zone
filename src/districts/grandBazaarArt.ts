// The windows of the Grand Bazaar's small shops: twelve different ones, each 512 by 512 for a front 4 m high, with what is sold there behind the glass.
import type { Ctx } from './heroParisKit.ts';

/** How many there are: six in a row, two rows. */
export const KINDS = 12;

const SIGNS: readonly (readonly [text: string, back: string, ink: string])[] = [
  ['SOUVENIRS', '#c81e4e', '#ffffff'], ['SUNGLASSES', '#14161c', '#ffffff'], ['CRYSTALS', '#4a2f8f', '#f3e6ff'], ['HATS', '#e7b11f', '#2a1c05'], ['', '#17348f', '#ffffff'], ['HANDBAGS', '#efe6d8', '#5a2a3a'],
  ['JEWELRY', '#0f5a5c', '#ffe9b0'], ['', '#8e1f5c', '#ffffff'], ['SWEETS', '#ff5fa2', '#ffffff'], ['SHOES', '#1d5fc4', '#ffffff'], ['POSTERS', '#e2551f', '#ffffff'], ['GIFTS', '#1b7a4a', '#ffffff'],
];
const BRIGHT = ['#e8304f', '#1d6fd0', '#f7b62a', '#22a86a', '#8a3fb4', '#f4702a', '#f2f0ea', '#20242c', '#28b6c4', '#ff6fae'] as const;

const TOP = 118;
const FOOT = 452;

const box = (g: Ctx, fill: string, x: number, y: number, w: number, h: number): void => {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
};
const shape = (g: Ctx, fill: string, pts: readonly (readonly [number, number])[]): void => {
  g.fillStyle = fill;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
const round = (g: Ctx, fill: string, x: number, y: number, rx: number, ry = rx): void => {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
};
const shelf = (g: Ctx, y: number, tone = '#d9c39a'): void => {
  box(g, tone, 34, y, 444, 9);
  box(g, 'rgba(0,0,0,0.28)', 34, y + 9, 444, 8);
};

function shirt(g: Ctx, x: number, y: number, s: number, c: string, word: string): void {
  shape(g, c, [[x - 16 * s, y], [x - 34 * s, y + 10 * s], [x - 28 * s, y + 30 * s], [x - 20 * s, y + 26 * s], [x - 20 * s, y + 74 * s], [x + 20 * s, y + 74 * s], [x + 20 * s, y + 26 * s], [x + 28 * s, y + 30 * s], [x + 34 * s, y + 10 * s], [x + 16 * s, y], [x, y + 9 * s]]);
  g.fillStyle = c === '#f2f0ea' || c === '#f7b62a' ? '#c81e4e' : '#ffffff';
  g.font = `bold ${Math.round(13 * s)}px Arial, sans-serif`;
  g.textAlign = 'center';
  g.fillText(word, x, y + 42 * s, 36 * s);
}

/** What stands in window `k`. */
function goods(g: Ctx, k: number): void {
  const tone = (i: number): string => BRIGHT[(i * 7 + k) % BRIGHT.length];
  if (k === 0) {
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) shirt(g, 74 + i * 91, 132 + r * 84, 1, tone(r * 5 + i), ['VEGAS', 'LV', 'LUCKY 7'][(r + i) % 3]);
    shelf(g, 424);
    for (let i = 0; i < 12; i++) box(g, tone(i + 3), 50 + i * 36, 402, 20, 22);
  } else if (k === 1) {
    for (let r = 0; r < 5; r++) {
      shelf(g, 170 + r * 62, '#f0ede6');
      for (let i = 0; i < 6; i++) {
        const [x, y] = [72 + i * 74, 154 + r * 62];
        const c = ['#17181c', '#5a3820', '#1d3f7a', '#8a1f3a'][(i + r) % 4];
        for (const s of [-1, 1]) round(g, c, x + s * 14, y, 12, 9);
        box(g, c, x - 6, y - 4, 12, 3);
        for (const s of [-1, 1]) round(g, 'rgba(255,255,255,0.35)', x + s * 14 - 4, y - 3, 3, 2);
      }
    }
  } else if (k === 2) {
    for (let r = 0; r < 3; r++) {
      shelf(g, 214 + r * 96, '#cfd6ea');
      for (let i = 0; i < 6; i++) {
        const [x, y, h] = [72 + i * 74, 214 + r * 96, 34 + ((i * 5 + r * 3) % 4) * 9];
        const c = ['#b46fe0', '#f0c8ff', '#7fd6ee', '#ffb0c8', '#c8f0d0', '#ffffff'][(i + r * 2) % 6];
        shape(g, c, [[x - 16, y], [x - 13, y - h * 0.7], [x - 2, y - h], [x + 9, y - h * 0.72], [x + 17, y]]);
        shape(g, 'rgba(255,255,255,0.4)', [[x - 13, y - h * 0.7], [x - 2, y - h], [x - 3, y]]);
      }
    }
  } else if (k === 3) {
    for (let r = 0; r < 4; r++) {
      shelf(g, 196 + r * 74);
      for (let i = 0; i < 5; i++) {
        const [x, y, c] = [80 + i * 88, 196 + r * 74, tone(r * 5 + i)];
        if ((i + r) % 2) {
          round(g, c, x, y - 7, 34, 7);
          shape(g, c, [[x - 19, y - 8], [x - 15, y - 36], [x, y - 32], [x + 15, y - 36], [x + 19, y - 8]]);
          box(g, 'rgba(0,0,0,0.5)', x - 18, y - 16, 36, 5);
        } else {
          g.fillStyle = c;
          g.beginPath();
          g.arc(x, y - 6, 21, Math.PI, 0);
          g.fill();
          shape(g, c, [[x + 14, y - 10], [x + 38, y - 5], [x + 36, y - 1], [x + 12, y - 2]]);
        }
      }
    }
  } else if (k === 5) {
    for (let r = 0; r < 3; r++) {
      shelf(g, 222 + r * 92, '#ffffff');
      for (let i = 0; i < 4; i++) {
        const [x, y, c] = [92 + i * 110, 222 + r * 92, ['#7a2430', '#c9a27a', '#20242c', '#2f6f6a', '#e6d2b8', '#b03a5a'][(i + r * 4) % 6]];
        g.strokeStyle = c;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(x, y - 40, 16, Math.PI, 0);
        g.stroke();
        shape(g, c, [[x - 26, y - 42], [x + 26, y - 42], [x + 32, y], [x - 32, y]]);
        box(g, '#e9c86a', x - 5, y - 30, 10, 7);
      }
    }
  } else if (k === 6) {
    for (let i = 0; i < 4; i++) {
      const x = 92 + i * 110;
      shape(g, '#f1ece2', [[x - 12, 176], [x + 12, 176], [x + 15, 206], [x + 42, 232], [x + 38, 330], [x - 38, 330], [x - 42, 232], [x - 15, 206]]);
      g.strokeStyle = ['#e9c86a', '#dfe8f4', '#e9c86a', '#7fd6ee'][i];
      g.lineWidth = 6;
      g.beginPath();
      g.arc(x, 214, 30, 0.1, Math.PI - 0.1);
      g.stroke();
      round(g, ['#d81e3a', '#ffffff', '#1fa060', '#3a7fe0'][i], x, 250, 9, 11);
    }
    shelf(g, 336, '#1a4a4c');
    for (let i = 0; i < 22; i++) round(g, i % 2 ? '#e9c86a' : '#e4ecf6', 48 + i * 20, 390 + (i % 3) * 14, 6);
    box(g, '#143c3e', 34, 428, 444, 24);
  } else if (k === 8) {
    for (let r = 0; r < 3; r++) {
      shelf(g, 214 + r * 100, '#ffffff');
      for (let i = 0; i < 7; i++) {
        const [x, y] = [66 + i * 63, 214 + r * 100];
        box(g, 'rgba(255,255,255,0.55)', x - 22, y - 66, 44, 66);
        // heaped to a different height in each, two or three colours to a jar
        for (let q = 0; q < 58 + ((i * 11 + r * 5) % 4) * 14; q++) {
          const [dx, dy] = [((q * 29) % 37) - 18, ((q * 17) % 5) * 0.8];
          round(g, tone(i + r * 2 + ((q * q + i) % 3)), x + dx, y - 4 - q * 0.52 - dy, 3.6);
        }
        box(g, '#c9ccd4', x - 24, y - 74, 48, 9);
      }
    }
  } else if (k === 9) {
    for (let r = 0; r < 4; r++) {
      shelf(g, 194 + r * 78, '#eceff4');
      for (let i = 0; i < 5; i++) {
        const [x, y, c] = [78 + i * 88, 194 + r * 78, tone(r * 5 + i)];
        shape(g, c, [[x - 30, y - 6], [x - 30, y - 30], [x - 12, y - 34], [x - 4, y - 22], [x + 24, y - 15], [x + 32, y - 6]]);
        box(g, '#ffffff', x - 31, y - 7, 63, 7);
        for (let q = 0; q < 3; q++) box(g, 'rgba(255,255,255,0.8)', x - 8 + q * 7, y - 23 + q * 2, 5, 2);
      }
    }
  } else if (k === 10) {
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 4; i++) {
        const [x, y] = [44 + i * 109, 128 + r * 108];
        box(g, '#f6f2e8', x, y, 96, 98);
        box(g, tone(r * 4 + i), x + 5, y + 5, 86, 88);
        if ((i + r) % 3 === 0) {
          shape(g, '#f8f6ee', [[x + 48, y + 22], [x + 82, y + 48], [x + 48, y + 74], [x + 14, y + 48]]);
          g.fillStyle = '#c81e4e';
          g.font = 'bold 15px Arial, sans-serif';
          g.textAlign = 'center';
          g.fillText('VEGAS', x + 48, y + 53, 48);
        } else if ((i + r) % 3 === 1) {
          round(g, '#ffd84a', x + 62, y + 34, 13);
          for (let q = 0; q < 6; q++) box(g, 'rgba(12,14,30,0.85)', x + 8 + q * 14, y + 58 - ((q * 17) % 26), 12, 35 + ((q * 17) % 26));
        } else {
          for (const [dx, dy] of [[34, 40], [60, 58]]) {
            box(g, '#ffffff', x + dx - 14, y + dy - 14, 28, 28);
            for (const [px, py] of [[-7, -7], [7, 7], [0, 0]]) round(g, '#17181c', x + dx + px, y + dy + py, 3.4);
          }
        }
      }
    }
  } else if (k === 11) {
    for (let r = 0; r < 3; r++) {
      shelf(g, 218 + r * 98);
      for (let i = 0; i < 5; i++) {
        const [x, y, c] = [80 + i * 88, 218 + r * 98, tone(r * 5 + i)];
        if ((i + r) % 3 === 0) {
          // a snow globe
          box(g, '#3a2418', x - 20, y - 14, 40, 14);
          round(g, 'rgba(214,236,250,0.9)', x, y - 34, 22);
          shape(g, c, [[x - 9, y - 18], [x, y - 48], [x + 9, y - 18]]);
        } else if ((i + r) % 3 === 1) {
          // a plush bear
          round(g, c, x, y - 18, 19, 18);
          round(g, c, x, y - 46, 15);
          for (const s of [-1, 1]) round(g, c, x + s * 12, y - 58, 6);
          for (const s of [-1, 1]) round(g, '#17181c', x + s * 5, y - 48, 2.2);
        } else {
          for (let q = 0; q < 3; q++) box(g, BRIGHT[(i + q * 3) % BRIGHT.length], x - 24 + q * 17, y - 30, 14, 30);
        }
      }
    }
  }
}

/** The bazaar's own patchwork, for a shutter that is down. */
function shutter(g: Ctx, word: boolean): void {
  const tones = word ? ['#8e1f5c', '#a82a70', '#7a184e'] : ['#17348f', '#2f92dc', '#22b3bd', '#c42a86', '#ee3f8e', '#f4702a', '#fbb325'];
  g.save();
  g.beginPath();
  g.rect(14, 20, 484, 432);
  g.clip();
  for (let j = 0; j < 9; j++) {
    for (let i = 0; i < 8; i++) {
      const [cx, cy] = [i * 74 + (j % 2) * 37, 20 + j * 56];
      const v = 0.5 + 0.5 * Math.sin(i * 0.9 + j * 0.7 + Math.sin(j * 1.7));
      shape(g, tones[Math.min(tones.length - 1, Math.floor(v * tones.length))], [0, 1, 2, 3, 4, 5].map((q) => [cx + Math.cos((q * Math.PI) / 3 + Math.PI / 6) * 42, cy + Math.sin((q * Math.PI) / 3 + Math.PI / 6) * 38] as const));
    }
  }
  if (!word) for (let y = 20; y < 452; y += 12) box(g, 'rgba(0,0,0,0.13)', 14, y, 484, 3); // the slats
  g.restore();
  if (!word) return;
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 84px Arial, sans-serif';
  g.fillText('GRAND', 256, 150, 420);
  g.fillText('BAZAAR', 256, 236, 420);
  g.font = 'bold 58px Arial, sans-serif';
  g.fillText('SHOPS', 256, 312, 420);
  g.font = 'bold 26px Arial, sans-serif';
  g.fillText('SHOP  •  EAT  •  WANDER', 256, 392, 440);
}

/** Window `k` with its sign over it. `dark`: what of it shines after dark. */
export function drawBay(g: Ctx, k: number, dark: boolean): void {
  g.beginPath();
  g.rect(0, 0, 512, 512);
  g.clip();
  box(g, dark ? '#4a4238' : '#ebe6dc', 0, 0, 512, 512);
  if (k === 4 || k === 7) {
    shutter(g, k === 7);
    box(g, dark ? '#2a2520' : '#a9a294', 0, 452, 512, 60);
    if (dark) box(g, 'rgba(0,0,0,0.45)', 0, 0, 512, 512); // lit only by the lamps under the eave
    return;
  }
  const [text, back, ink] = SIGNS[k];
  box(g, back, 14, 22, 484, 82);
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 58px Arial, sans-serif';
  g.fillText(text, 256, 65, 440);
  // the frame, then the room behind the glass
  box(g, '#23252b', 14, TOP - 8, 484, FOOT - TOP + 16);
  const room = g.createLinearGradient(0, TOP, 0, FOOT);
  room.addColorStop(0, dark ? '#ffe6b8' : '#b9b3a4');
  room.addColorStop(1, dark ? '#a8743e' : '#6d675c');
  g.fillStyle = room;
  g.fillRect(22, TOP, 468, FOOT - TOP);
  goods(g, k);
  if (!dark) {
    // the sky in the glass
    g.save();
    g.beginPath();
    g.rect(22, TOP, 468, FOOT - TOP);
    g.clip();
    shape(g, 'rgba(226,238,250,0.16)', [[40, FOOT], [190, TOP], [270, TOP], [120, FOOT]]);
    shape(g, 'rgba(226,238,250,0.1)', [[330, FOOT], [480, TOP], [506, TOP], [356, FOOT]]);
    g.restore();
  }
  for (const mx of [176, 330]) box(g, '#23252b', mx, TOP, 6, FOOT - TOP);
  box(g, dark ? '#2a2520' : '#8f8778', 0, 460, 512, 52);
}
