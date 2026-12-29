// What hangs on the walls of the Metro station: the names over the windows and the cells, the notices, the height chart, and the board with the most wanted.
import { fitText } from '../world/themedKit';
import type { Fitout } from '../world/newFloorKit';
import type { Px } from '../world/themedKit';

const SANS = '"Helvetica Neue", Arial, sans-serif';
const NAVY = '#16264a';
type G = CanvasRenderingContext2D;

const star = (g: G, x: number, y: number, r: number, fillStyle: string): void => {
  g.fillStyle = fillStyle;
  g.beginPath();
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 - Math.PI / 2;
    const q = i % 2 ? r * 0.56 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  g.fill();
};
/** A plain seven-pointed star in a ring: nobody's real badge. */
const badge = (g: G, w: number, h: number): void => {
  const r = Math.min(w, h) / 2;
  g.translate(w / 2, h / 2);
  for (const [q, c] of [[1, '#c9a24a'], [0.94, NAVY], [0.7, '#c9a24a'], [0.67, '#e9e4d6']] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(0, 0, r * q, 0, Math.PI * 2);
    g.fill();
  }
  star(g, 0, 0, r * 0.6, '#c9a24a');
  star(g, 0, 0, r * 0.5, '#e3c270');
  g.fillStyle = NAVY;
  g.beginPath();
  g.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  g.fill();
  fitText(g, 'METRO', 0, 0, r * 0.15, r * 0.4, SANS);
  g.fillStyle = '#f4efe2';
  for (const [text, up] of [['LAS VEGAS METROPOLITAN', 1], ['POLICE', -1]] as const) {
    const step = up > 0 ? 0.115 : 0.17;
    [...text].forEach((c, i) => {
      const a = (i - (text.length - 1) / 2) * step * up;
      g.save();
      g.rotate(up > 0 ? a : Math.PI + a);
      g.translate(0, -r * 0.81);
      if (up < 0) g.rotate(Math.PI);
      g.fillStyle = '#f4efe2';
      g.font = `bold ${r * 0.14}px ${SANS}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(c, 0, 0);
      g.restore();
    });
  }
};

/** Lou from the front, before the height chart: a grey-brown tabby with a white chin, green eyes and his red collar. `s`: how wide his head is. */
function lou(g: G, x: number, y: number, s: number): void {
  const dot = (dx: number, dy: number, rx: number, ry: number, c: string): void => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
    g.fill();
  };
  const shape = (pts: ReadonlyArray<readonly [number, number]>, c: string): void => {
    g.fillStyle = c;
    g.beginPath();
    for (const [dx, dy] of pts) g.lineTo(x + dx * s, y + dy * s);
    g.closePath();
    g.fill();
  };
  dot(0, 1.02, 0.5, 0.62, '#8d7a5f');
  dot(0, 1.1, 0.24, 0.5, '#cbbda2');
  for (const e of [-1, 1]) {
    shape([[e * 0.14, -0.36], [e * 0.44, -0.72], [e * 0.5, -0.12]], '#7d6b52');
    shape([[e * 0.24, -0.36], [e * 0.41, -0.58], [e * 0.43, -0.2]], '#c89a8a');
    for (const q of [0.75, 0.95, 1.15]) shape([[e * 0.28, q], [e * 0.5, q - 0.05], [e * 0.5, q + 0.04]], '#3a2f24');
  }
  dot(0, 0, 0.5, 0.44, '#93805f');
  for (const u of [-0.16, 0, 0.16]) shape([[u - 0.03, -0.42], [u + 0.03, -0.42], [u * 0.7, -0.16]], '#33291f');
  for (const e of [-1, 1]) for (const q of [-0.02, 0.1]) shape([[e * 0.5, q - 0.03], [e * 0.5, q + 0.04], [e * 0.3, q + 0.02]], '#33291f');
  dot(0, 0.2, 0.2, 0.15, '#e6dcc8');
  for (const e of [-1, 1]) {
    dot(e * 0.2, -0.03, 0.105, 0.09, '#1d1812');
    dot(e * 0.2, -0.03, 0.088, 0.073, '#a9c04a');
    dot(e * 0.2, -0.03, 0.026, 0.07, '#0d0d0c');
  }
  shape([[-0.05, 0.1], [0.05, 0.1], [0, 0.16]], '#b9675e');
  g.strokeStyle = '#4a3d30';
  g.lineWidth = Math.max(1, s * 0.014);
  g.beginPath();
  for (const e of [-1, 1]) {
    g.moveTo(x, y + 0.16 * s);
    g.quadraticCurveTo(x + e * 0.04 * s, y + 0.25 * s, x + e * 0.12 * s, y + 0.23 * s);
    for (const q of [0.12, 0.2, 0.27]) {
      g.moveTo(x + e * 0.16 * s, y + q * s);
      g.lineTo(x + e * 0.62 * s, y + (q * 1.5 - 0.12) * s);
    }
  }
  g.stroke();
  shape([[-0.32, 0.4], [0.32, 0.4], [0.35, 0.5], [-0.35, 0.5]], '#b3202a');
  dot(0, 0.52, 0.06, 0.06, '#d9ab3c');
}

const chart = (g: G, w: number, h: number, feet: number, from = 0): void => {
  g.fillStyle = '#e9e7df';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i <= feet * 4; i++) {
    const y = h - ((i / 4 - from) / feet) * h;
    const whole = i % 4 === 0;
    g.fillStyle = whole ? '#20242c' : '#a3a7ab';
    g.fillRect(0, y - (whole ? 2 : 1), w, whole ? 4 : 1.5);
    if (whole && i) for (const u of [0.1, 0.9]) fitText(g, `${i / 4}'`, w * u, y - h / feet / 7, h / feet / 5, w * 0.16, SANS);
  }
};

const LOOKS: ReadonlyArray<{ name: string; line: string; paint: (g: G, x: number, y: number, s: number) => void }> = [
  {
    name: 'BANDIT', line: 'Raccoon. Buffets, after hours.',
    paint: (g, x, y, s) => {
      for (const [dx, dy, r, c] of [[-0.34, -0.36, 0.17, '#55585c'], [0.34, -0.36, 0.17, '#55585c'], [0, 0, 0.48, '#8b8f94'], [0, 0.18, 0.24, '#dfe1e2'], [-0.21, -0.03, 0.17, '#22252a'], [0.21, -0.03, 0.17, '#22252a'], [-0.2, -0.03, 0.05, '#e8e4d0'], [0.2, -0.03, 0.05, '#e8e4d0'], [0, 0.12, 0.07, '#17181b']] as const) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
        g.fill();
      }
    },
  },
  {
    name: 'NO. 7', line: 'Pigeon. One french fry too many.',
    paint: (g, x, y, s) => {
      for (const [dx, dy, rx, ry, c] of [[0, 0.62, 0.46, 0.5, '#7d8894'], [0, 0.26, 0.24, 0.26, '#4f7a6e'], [0, -0.1, 0.26, 0.28, '#6a7480'], [-0.12, -0.16, 0.07, 0.07, '#e0762a'], [0.12, -0.16, 0.07, 0.07, '#e0762a'], [-0.12, -0.16, 0.03, 0.03, '#111'], [0.12, -0.16, 0.03, 0.03, '#111'], [0, 0.02, 0.06, 0.12, '#33383f']] as const) {
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
        g.fill();
      }
    },
  },
];

export interface StationArt {
  badge: Px;
  records: Px;
  payments: Px;
  wanted: Px;
  notices: Px;
  chart: Px;
  booking: Px;
  holding: Px;
  evidence: Px;
  exit: Px;
  numbers: readonly Px[];
  vending: Px;
  rules: Px;
  coffee: Px;
}

export function stationArt(f: Fitout): StationArt {
  const { sheet } = f;
  const plain = (w: number, h: number, s: string, sub?: string): Px => sheet.text(w, h, s, '#f4efe2', NAVY, SANS, sub);
  return {
    wanted: sheet.add(620, 340, (g, w, h) => {
      g.fillStyle = '#b8895a';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = i % 2 ? '#a97b4d' : '#c79a69';
        g.fillRect((i * 97.3) % w, (i * 53.9) % h, 3, 2);
      }
      g.fillStyle = '#a11f26';
      g.fillRect(0, 0, w, 50);
      g.fillStyle = '#fff6e4';
      fitText(g, 'MOST WANTED', w / 2, 26, 38, w - 40, '"Arial Black", Impact, sans-serif');
      const card = (x: number, y: number, cw: number, ch: number, tilt: number, inside: () => void): void => {
        g.save();
        g.translate(x, y);
        g.rotate(tilt);
        g.fillStyle = '#00000040';
        g.fillRect(-cw / 2 + 4, -ch / 2 + 5, cw, ch);
        g.fillStyle = '#f7f3e6';
        g.fillRect(-cw / 2, -ch / 2, cw, ch);
        inside();
        g.fillStyle = '#c4262e';
        g.beginPath();
        g.arc(0, -ch / 2 + 7, 5, 0, Math.PI * 2);
        g.fill();
        g.restore();
      };
      card(w / 2, 196, 230, 278, 0.012, () => {
        g.save();
        g.translate(-104, -126);
        g.beginPath();
        g.rect(0, 0, 208, 160);
        g.clip();
        chart(g, 208, 160, 2);
        lou(g, 104, 92, 92);
        g.restore();
        g.fillStyle = '#1b1b1d';
        fitText(g, 'LOU', 0, 58, 40, 190, '"Arial Black", Impact, sans-serif');
        g.fillStyle = '#3a3a3e';
        fitText(g, 'Cat. One foot tall. Smokes.', 0, 88, 16, 210, SANS);
        fitText(g, 'Takes cars. Do not pet.', 0, 108, 16, 210, SANS);
        g.fillStyle = '#a11f26';
        fitText(g, 'REWARD: ONE CAN OF TUNA', 0, 127, 15, 210, SANS);
      });
      LOOKS.forEach((q, i) => card(i ? 526 : 96, 186, 150, 190, i ? -0.035 : 0.04, () => {
        g.fillStyle = '#cfd4d8';
        g.fillRect(-64, -80, 128, 104);
        g.save();
        g.beginPath();
        g.rect(-64, -80, 128, 104);
        g.clip();
        q.paint(g, 0, -28, 74);
        g.restore();
        g.fillStyle = '#1b1b1d';
        fitText(g, q.name, 0, 46, 24, 126, '"Arial Black", Impact, sans-serif');
        g.fillStyle = '#3a3a3e';
        fitText(g, q.line, 0, 72, 13, 136, SANS);
      }));
    }),
    chart: sheet.add(230, 340, (g, w, h) => chart(g, w, h, 7)),
    badge: sheet.add(170, 170, badge),
    notices: sheet.add(300, 170, (g, w, h) => {
      g.fillStyle = '#5b6b7c';
      g.fillRect(0, 0, w, h);
      const notes: ReadonlyArray<readonly [number, number, number, number, string, string, readonly string[]]> = [
        [8, 8, 88, 74, '#fffdf4', '#a11f26', ['LOST DOG', 'Not our fault,', 'says the cat.']],
        [104, 6, 90, 82, '#fff3b8', '#1b2f5c', ['NEIGHBORHOOD', 'WATCH', 'Tuesdays, 6 PM']],
        [204, 10, 88, 70, '#e6f1ff', '#1b2f5c', ['BIKE NIGHT', 'Get yours', 'registered free']],
        [10, 92, 96, 70, '#e9f6e2', '#24552f', ['QUIET HOURS', 'There are none.']],
        [116, 96, 80, 66, '#fffdf4', '#17181b', ['WE ARE HIRING', 'Humans only.']],
        [206, 90, 86, 72, '#ffe4dc', '#a11f26', ['NO SMOKING', 'This means', 'you, Lou.']],
      ];
      for (const [x, y, nw, nh, paper, ink, lines] of notes) {
        g.fillStyle = paper;
        g.fillRect(x, y, nw, nh);
        lines.forEach((s, i) => {
          g.fillStyle = i ? '#3a3a3e' : ink;
          fitText(g, s, x + nw / 2, y + 16 + i * 20, i ? 12 : 14, nw - 8, SANS);
        });
      }
    }),
    records: plain(200, 48, 'RECORDS'),
    payments: plain(200, 48, 'PAYMENTS'),
    booking: plain(200, 48, 'BOOKING'),
    holding: plain(260, 48, 'HOLDING CELLS'),
    evidence: plain(200, 48, 'EVIDENCE'),
    exit: sheet.text(120, 48, 'EXIT', '#ff4a3a', '#1a1414', SANS),
    numbers: ['1', '2', '3'].map((s) => plain(48, 48, s)),
    vending: sheet.add(160, 130, (g, w, h) => {
      g.fillStyle = '#e8f2ff';
      g.fillRect(0, 0, w, h);
      const packs = ['#d8322a', '#f0b429', '#2a7de0', '#2f9a4c', '#f26a1f', '#8a3ad8', '#e9e4d6'];
      for (let r = 0; r < 4; r++) {
        for (let i = 0; i < 6; i++) {
          g.fillStyle = packs[(i * 3 + r * 2) % packs.length];
          g.fillRect(8 + i * 25, 6 + r * 31, 18, 22);
          g.fillStyle = '#ffffffb0';
          g.fillRect(11 + i * 25, 13 + r * 31, 12, 6);
        }
        g.fillStyle = '#5a6470';
        g.fillRect(4, 28 + r * 31, w - 8, 3);
      }
    }),
    rules: sheet.add(150, 110, (g, w, h) => {
      g.fillStyle = '#f7f3e6';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#a11f26';
      fitText(g, 'CELL RULES', w / 2, 16, 18, w - 12, SANS);
      ['No smoking.', 'No scratching.', 'No spraying.', 'Bars are not a door.'].forEach((s, i) => {
        g.fillStyle = '#2a2a2e';
        fitText(g, `${i + 1}. ${s}`, w / 2, 38 + i * 19, 14, w - 14, SANS);
      });
    }),
    coffee: sheet.text(120, 48, 'COFFEE $1', '#3a2415', '#f1e3c4', SANS, 'Honor box'),
  };
}
