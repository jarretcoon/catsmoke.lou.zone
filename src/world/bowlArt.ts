// The pictures of Brooklyn Bowl's hall (brooklynBowlInterior.ts): old red brick, floor and wall boards, and one sheet with the painted sideshow posters, the
// neon badge, the picture over the pins, the score screen and the rest. Painted from photographs of the real room; the words on the posters are our own.
import * as THREE from 'three';
import { canvasTex, fitText, prng, uvTo, type Px } from './themedKit';

const SHEET = 1024;
/** Where each picture is on the sheet. */
export const ART = {
  pins: [0, 0, 1024, 252],
  posterReward: [0, 256, 126, 192],
  posterCat: [128, 256, 126, 192],
  posterCyclone: [256, 256, 254, 192],
  posterWeird: [512, 256, 126, 192],
  menu: [640, 256, 126, 192],
  one: [768, 256, 62, 62],
  two: [832, 256, 62, 62],
  three: [896, 256, 62, 62],
  exit: [768, 320, 126, 62],
  keys: [896, 320, 126, 94],
  badge: [0, 452, 254, 160],
  shows: [256, 452, 382, 160],
  drum: [640, 452, 158, 158],
  beer: [800, 452, 222, 94],
  backbar: [0, 616, 510, 96],
  boards: [512, 616, 510, 96],
  diamonds: [0, 716, 254, 254],
} as const satisfies Record<string, Px>;
export type ArtName = keyof typeof ART;

const SLAB = 'Rockwell, "Rockwell Extra Bold", "Roboto Slab", Georgia, serif';
const SANS = 'Arial, Helvetica, sans-serif';
const HEAVY = 'Impact, "Arial Black", sans-serif';

type G = CanvasRenderingContext2D;

/** The guitar player on the screens over the pins, white-hot in red light. */
function player(g: G, w: number, h: number, seed: number): void {
  const R = prng(seed);
  const back = g.createLinearGradient(0, 0, w, h);
  back.addColorStop(0, '#3a0410');
  back.addColorStop(0.5, '#8a0c1e');
  back.addColorStop(1, '#24030e');
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = ['rgba(214,28,46,.5)', 'rgba(20,2,14,.55)', 'rgba(255,96,84,.28)', 'rgba(70,8,60,.5)'][i % 4];
    g.fillRect(R() * w, R() * h, 6 + R() * 46, 5 + R() * 26);
  }
  // the player, nearly black, with a red edge of light: hair and head, shoulders, both arms
  const body = (color: string, grow: number): void => {
    g.fillStyle = color;
    g.strokeStyle = color;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(w * 0.33 - grow, h);
    g.quadraticCurveTo(w * 0.3 - grow, h * 0.42, w * 0.38, h * 0.36 - grow);
    g.lineTo(w * 0.58, h * 0.34 - grow);
    g.quadraticCurveTo(w * 0.64 + grow, h * 0.42, w * 0.62 + grow, h);
    g.fill();
    g.beginPath();
    g.ellipse(w * 0.47, h * 0.2, w * 0.062 + grow, h * 0.125 + grow, -0.15, 0, 7);
    g.ellipse(w * 0.44, h * 0.27, w * 0.062 + grow, h * 0.13 + grow, 0.3, 0, 7);
    g.fill();
    g.lineWidth = w * 0.075 + grow * 2;
    g.beginPath();
    g.moveTo(w * 0.36, h * 0.44);
    g.lineTo(w * 0.27, h * 0.68);
    g.lineTo(w * 0.38, h * 0.66);
    g.stroke();
    g.beginPath();
    g.moveTo(w * 0.6, h * 0.42);
    g.lineTo(w * 0.73, h * 0.58);
    g.lineTo(w * 0.69, h * 0.4);
    g.stroke();
  };
  body('#ff5468', 2.5);
  body('#1a0410', 0);
  g.save();
  g.translate(w * 0.42, h * 0.66);
  g.rotate(-0.42);
  g.shadowColor = '#ff8c96';
  g.shadowBlur = 14;
  g.fillStyle = '#f4f8ff';
  g.beginPath(); // the body: two horns and a waist
  g.moveTo(-w * 0.19, 0);
  g.bezierCurveTo(-w * 0.2, -h * 0.3, -w * 0.06, -h * 0.2, -w * 0.02, -h * 0.17);
  g.quadraticCurveTo(w * 0.05, -h * 0.26, w * 0.09, -h * 0.2);
  g.quadraticCurveTo(w * 0.07, -h * 0.08, w * 0.08, 0);
  g.quadraticCurveTo(w * 0.07, h * 0.1, w * 0.06, h * 0.17);
  g.quadraticCurveTo(w * 0.02, h * 0.22, -w * 0.02, h * 0.17);
  g.bezierCurveTo(-w * 0.07, h * 0.2, -w * 0.19, h * 0.3, -w * 0.19, 0);
  g.fill();
  g.fillRect(w * 0.06, -h * 0.032, w * 0.42, h * 0.062); // neck and head
  g.fillRect(w * 0.47, -h * 0.07, w * 0.08, h * 0.11);
  g.shadowBlur = 0;
  g.fillStyle = '#9ec4ea';
  g.beginPath();
  g.ellipse(-w * 0.03, h * 0.02, w * 0.075, h * 0.12, 0.2, 0, 7);
  g.fill();
  g.fillStyle = '#26303e';
  for (const x of [-0.09, -0.045, 0]) g.fillRect(w * x, -h * 0.07, w * 0.014, h * 0.14);
  g.strokeStyle = 'rgba(60,20,40,.75)';
  g.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.moveTo(w * (0.1 + i * 0.04), -h * 0.03);
    g.lineTo(w * (0.1 + i * 0.04), h * 0.03);
    g.stroke();
  }
  g.restore();
  g.fillStyle = '#ffd8cc'; // the two hands
  g.beginPath();
  g.ellipse(w * 0.4, h * 0.63, w * 0.035, h * 0.06, 0.5, 0, 7);
  g.ellipse(w * 0.68, h * 0.35, w * 0.03, h * 0.055, 0.5, 0, 7);
  g.fill();
}

/** The score table of a frame in play. */
function score(g: G, w: number, h: number): void {
  g.fillStyle = '#0a1636';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#f0c040';
  fitText(g, 'LANE 2  •  BROOKLYN BOWL', w / 2, h * 0.1, 22, w * 0.9, HEAVY, 'normal');
  const rows: readonly [string, readonly string[], number][] = [
    ['LOU', ['X', 'X', '9/', 'X', '8/', 'X', 'X', '7/', '', ''], 163],
    ['TINA', ['81', '9/', '72', 'X', '63', '9-', '8/', '71', '', ''], 112],
    ['DESMOND', ['X', '54', '-9', '8/', '7/', 'X', '62', '9/', '', ''], 128],
  ];
  rows.forEach(([name, balls, sum], r) => {
    const y = h * (0.21 + r * 0.255);
    const mid = y + h * 0.118;
    g.fillStyle = r === 0 ? '#1c62d8' : '#16305e';
    g.fillRect(8, y, w - 16, h * 0.23);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = '#ffffff';
    g.font = `bold 23px ${SANS}`;
    g.fillText(name, 15, mid, 78);
    const each = (w - 176) / 10;
    balls.forEach((s, i) => {
      const x = 98 + i * each;
      g.fillStyle = 'rgba(255,255,255,.16)';
      g.fillRect(x, y + 12, each - 2.5, h * 0.23 - 24);
      g.fillStyle = s === 'X' ? '#ffd24a' : '#ffffff';
      g.font = `bold 11px ${SANS}`;
      g.fillText(s, x + 1.5, mid, each - 4);
    });
    g.textAlign = 'right';
    g.fillStyle = '#7cf0a0';
    g.font = `bold 29px ${SANS}`;
    g.fillText(String(sum), w - 14, mid, 58);
  });
}

/** Painted canvas, old and rubbed: a warm ground, a border, some wear over it at the end. */
function poster(g: G, w: number, h: number, ground: string, edge: string, lines: readonly (readonly [text: string, y: number, size: number, color: string])[], seed: number): void {
  g.fillStyle = edge;
  g.fillRect(0, 0, w, h);
  g.fillStyle = ground;
  g.fillRect(6, 6, w - 12, h - 12);
  g.strokeStyle = edge;
  g.lineWidth = 2;
  g.strokeRect(10, 10, w - 20, h - 20);
  for (const [t, y, size, color] of lines) {
    g.fillStyle = color;
    fitText(g, t, w / 2, h * y, size, w - 28, SLAB);
  }
  wear(g, w, h, seed);
}
function wear(g: G, w: number, h: number, seed: number): void {
  const R = prng(seed);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = i % 3 ? 'rgba(70,40,16,.13)' : 'rgba(255,240,205,.16)';
    g.fillRect(R() * w, R() * h, 1 + R() * 14, 1 + R() * 4);
  }
}

/** Neon: a wide soft line, then a narrow bright one. */
function neon(g: G, color: string, draw: () => void, wide = 9): void {
  g.save();
  g.strokeStyle = color;
  g.shadowColor = color;
  g.shadowBlur = wide * 1.6;
  g.lineWidth = wide * 0.55;
  g.lineJoin = 'round';
  draw();
  g.shadowBlur = 0;
  g.strokeStyle = '#ffffff';
  g.lineWidth = wide * 0.24;
  draw();
  g.restore();
}

/** The badge: the wavy frame of the sign with the two words in it. */
function badge(g: G, w: number, h: number): void {
  g.fillStyle = '#04070e';
  g.fillRect(0, 0, w, h);
  const frame = (k: number): void => {
    const X = (u: number): number => w * (0.5 + (u - 0.5) * k);
    const Y = (v: number): number => h * (0.5 + (v - 0.5) * k);
    g.beginPath();
    g.moveTo(X(0.06), Y(0.24));
    g.bezierCurveTo(X(0.14), Y(0.02), X(0.36), Y(0.14), X(0.5), Y(0.22));
    g.bezierCurveTo(X(0.64), Y(0.14), X(0.86), Y(0.02), X(0.94), Y(0.24));
    g.bezierCurveTo(X(0.88), Y(0.42), X(0.98), Y(0.5), X(0.93), Y(0.7));
    g.bezierCurveTo(X(0.86), Y(0.8), X(0.76), Y(0.72), X(0.7), Y(0.84));
    g.bezierCurveTo(X(0.62), Y(0.99), X(0.38), Y(0.99), X(0.3), Y(0.84));
    g.bezierCurveTo(X(0.24), Y(0.72), X(0.14), Y(0.8), X(0.07), Y(0.7));
    g.bezierCurveTo(X(0.02), Y(0.5), X(0.12), Y(0.42), X(0.06), Y(0.24));
    g.closePath();
    g.stroke();
  };
  neon(g, '#4ab4ff', () => frame(0.96), 12);
  g.shadowColor = '#bfe4ff';
  g.shadowBlur = 8;
  g.fillStyle = '#f4faff';
  fitText(g, 'BROOKLYN', w / 2, h * 0.44, 50, w * 0.74, SLAB);
  fitText(g, 'BOWL', w / 2, h * 0.7, 40, w * 0.4, SLAB);
  g.shadowBlur = 0;
}

/** Letters made of bulbs. */
function bulbs(g: G, text: string, x: number, y: number, size: number, maxW: number, color: string): void {
  g.shadowColor = color;
  g.shadowBlur = 9;
  g.fillStyle = color;
  fitText(g, text, x, y, size, maxW, '"Arial Black", Impact, sans-serif');
  g.shadowBlur = 0;
  g.save(); // the bulbs, a row of bright dots in every stroke
  g.globalCompositeOperation = 'source-atop';
  g.font = g.font;
  g.lineWidth = 1.6;
  g.setLineDash([1.6, 4.4]);
  g.lineCap = 'round';
  g.strokeStyle = '#a8651a';
  g.strokeText(text, x, y);
  g.restore();
}

function pin(g: G, x: number, y: number, h: number, tilt = 0): void {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  g.fillStyle = '#f6ecd6';
  g.beginPath();
  g.moveTo(-h * 0.09, 0);
  g.bezierCurveTo(-h * 0.24, -h * 0.4, -h * 0.05, -h * 0.55, -h * 0.07, -h * 0.76);
  g.bezierCurveTo(-h * 0.14, -h * 1.02, h * 0.14, -h * 1.02, h * 0.07, -h * 0.76);
  g.bezierCurveTo(h * 0.05, -h * 0.55, h * 0.24, -h * 0.4, h * 0.09, 0);
  g.fill();
  g.fillStyle = '#b81e24';
  g.fillRect(-h * 0.065, -h * 0.7, h * 0.13, h * 0.045);
  g.fillRect(-h * 0.065, -h * 0.62, h * 0.13, h * 0.035);
  g.restore();
}

const painters: Record<ArtName, (g: G, w: number, h: number) => void> = {
  pins(g, w, h) {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    const each = w / 3;
    for (let i = 0; i < 3; i++) {
      g.save();
      g.beginPath();
      g.rect(i * each + 3, 3, each - 6, h - 6);
      g.clip();
      g.translate(i * each, 0);
      if (i === 1) score(g, each, h);
      else player(g, each, h, 41 + i);
      g.restore();
    }
  },
  posterReward: (g, w, h) =>
    poster(g, w, h, '#e0a848', '#8a2418', [['$1000', 0.17, 38, '#1c4a5e'], ['REWARD', 0.34, 26, '#8a2418'], ['IF THIS CAT', 0.49, 18, '#1c4a5e'], ['IS NOT', 0.61, 18, '#1c4a5e'], ['REAL', 0.75, 32, '#8a2418'], ['AND ALIVE', 0.89, 18, '#1c4a5e']], 7),
  posterCat: (g, w, h) =>
    poster(g, w, h, '#d88a34', '#5a2410', [['THE ONLY', 0.13, 18, '#40180c'], ['SMOKING', 0.28, 30, '#f6e2a8'], ['TABBY', 0.45, 36, '#40180c'], ['WALKS', 0.62, 24, '#f6e2a8'], ['TALKS A LOT', 0.75, 18, '#40180c'], ['5 CENTS', 0.89, 24, '#8a1c14']], 11),
  posterCyclone(g, w, h) {
    poster(g, w, h, '#e4b058', '#a83a20', [], 13);
    g.strokeStyle = '#8a4a22'; // a wooden coaster over the boardwalk
    g.lineWidth = 2;
    const top = (u: number): number => h * (0.62 - 0.2 * Math.sin(u * 9) * (1 - u * 0.4));
    for (let i = 0; i <= 22; i++) {
      const u = i / 22;
      const x = 18 + u * (w - 36);
      g.beginPath();
      g.moveTo(x, top(u));
      g.lineTo(x, h * 0.86);
      g.stroke();
    }
    g.strokeStyle = '#2a5a6a';
    g.lineWidth = 5;
    g.beginPath();
    for (let i = 0; i <= 60; i++) g.lineTo(18 + (i / 60) * (w - 36), top(i / 60));
    g.stroke();
    g.fillStyle = '#b0241c';
    for (let i = 0; i < 3; i++) g.fillRect(w * 0.2 + i * 17, top(0.16 + i * 0.07) - 11, 14, 9);
    g.fillStyle = '#7a1c14';
    fitText(g, 'RIDE THE BOARDWALK', w / 2, h * 0.17, 24, w * 0.84, SLAB);
    g.fillStyle = '#2a5a6a';
    fitText(g, 'FASTEST BOARDS IN THE WEST', w / 2, h * 0.91, 14, w * 0.84, SLAB);
    wear(g, w, h, 14);
  },
  posterWeird(g, w, h) {
    g.fillStyle = '#7c2016';
    g.fillRect(0, 0, w, h);
    ['NATURE IN THE RAW', 'WEIRD', 'SHE IS REAL', 'AGILE', 'ODDITIES HERE', 'ALIVE', 'BEYOND BELIEF'].forEach((t, i) => {
      g.fillStyle = i % 2 ? '#e8c050' : '#d06028';
      g.fillRect(6, 6 + i * 26, w - 12, 23);
      g.fillStyle = i % 2 ? '#7c2016' : '#f8e8b0';
      fitText(g, t, w / 2, 18 + i * 26, i % 2 ? 20 : 13, w - 22, SLAB);
    });
    wear(g, w, h, 17);
  },
  menu(g, w, h) {
    g.fillStyle = '#5a3a20';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#16201c';
    g.fillRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#f2d67a';
    fitText(g, 'KITCHEN', w / 2, 24, 22, w - 24, SLAB);
    g.fillStyle = '#e8ece4';
    [['Fried chicken', '29'], ['Mac & cheese', '15'], ['Fries, gravy', '14'], ['Bourbon shake', '18'], ['Lager', '11']].forEach(([a, p], i) => {
      g.font = '13px Georgia, serif';
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      g.fillText(a, 13, 54 + i * 27, w - 46);
      g.textAlign = 'right';
      g.fillText(p, w - 12, 54 + i * 27);
    });
  },
  one: (g, w, h) => stencil(g, w, h, '1'),
  two: (g, w, h) => stencil(g, w, h, '2'),
  three: (g, w, h) => stencil(g, w, h, '3'),
  exit(g, w, h) {
    g.fillStyle = '#0c0c0e';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ff3a2a';
    fitText(g, 'EXIT', w / 2, h / 2 + 2, 44, w * 0.86, HEAVY, 'normal');
  },
  keys(g, w, h) {
    g.fillStyle = '#c8ccd0'; // the key pad on a ball return: the pins that stand, and the buttons
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#10141a';
    g.fillRect(6, 6, w - 12, h * 0.62);
    g.fillStyle = '#e8f0ff';
    for (let r = 0; r < 4; r++) for (let j = 0; j <= r; j++) {
      g.beginPath();
      g.arc(w / 2 + (j - r / 2) * 18, 50 - r * 12, 4, 0, 7);
      g.fill();
    }
    g.fillStyle = '#5a6068';
    for (let i = 0; i < 10; i++) g.fillRect(9 + i * 11, h * 0.76, 8, 9);
  },
  badge,
  shows(g, w, h) {
    g.fillStyle = '#1e130c';
    g.fillRect(0, 0, w, h);
    bulbs(g, 'BOWLING', w / 2, h * 0.2, 50, 270, '#ffe6a0');
    bulbs(g, 'SHOWS &', w / 2, h * 0.51, 50, 270, '#ffe6a0');
    bulbs(g, 'SIDE-SHOWS', w / 2, h * 0.82, 50, 356, '#ffe6a0');
  },
  drum(g, w, h) {
    g.fillStyle = '#f0e6d0';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#a41c20';
    g.lineWidth = 8;
    g.beginPath();
    g.arc(w / 2, h / 2, w * 0.42, 0, 7);
    g.stroke();
    g.fillStyle = '#a41c20';
    fitText(g, 'THE', w / 2, h * 0.3, 16, w * 0.4, SLAB);
    fitText(g, 'GUTTER', w / 2, h * 0.46, 34, w * 0.66, SLAB);
    fitText(g, 'CATS', w / 2, h * 0.66, 34, w * 0.5, SLAB);
  },
  beer(g, w, h) {
    g.fillStyle = '#0a0606';
    g.fillRect(0, 0, w, h);
    neon(g, '#ff5a1e', () => {
      g.beginPath();
      g.moveTo(8, h * 0.2);
      g.lineTo(w * 0.72, h * 0.2);
      g.lineTo(w * 0.72, h * 0.06);
      g.lineTo(w - 8, h / 2);
      g.lineTo(w * 0.72, h * 0.94);
      g.lineTo(w * 0.72, h * 0.8);
      g.lineTo(8, h * 0.8);
      g.closePath();
      g.stroke();
    }, 10);
    g.shadowColor = '#ff4a1a';
    g.shadowBlur = 10;
    g.fillStyle = '#ffd23a';
    fitText(g, 'BEER', w * 0.38, h * 0.53, 50, w * 0.56, HEAVY, 'normal');
    g.shadowBlur = 0;
  },
  backbar(g, w, h) {
    g.fillStyle = '#7a1414'; // the painted panel over the bottles: flying pins and a ball
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d8a84a';
    g.lineWidth = 3;
    g.strokeRect(5, 5, w - 10, h - 10);
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.5) / 9;
      if (i !== 4) pin(g, 20 + u * (w - 40), h * 0.86, h * 0.68, (u - 0.5) * 1.1);
    }
    g.fillStyle = '#16161c';
    g.beginPath();
    g.arc(w / 2, h / 2, h * 0.32, 0, 7);
    g.fill();
    g.fillStyle = '#e8e8f0';
    for (const [a, c] of [[-6, -8], [6, -8], [0, 2]]) {
      g.beginPath();
      g.arc(w / 2 + a, h / 2 + c, 2.6, 0, 7);
      g.fill();
    }
  },
  boards(g, w, h) {
    g.fillStyle = '#3a2416';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,.35)';
    for (let i = 1; i < 4; i++) g.fillRect(0, (i * h) / 4, w, 2);
    g.fillStyle = '#ecdcb4';
    fitText(g, 'ROCK & ROLL  •  BOWLING  •  FRIED CHICKEN', w / 2, h * 0.52, 34, w * 0.92, SLAB);
    wear(g, w, h, 23);
  },
  diamonds(g, w, h) {
    const tones = ['#7a1c18', '#26231f', '#c8b48c', '#7a1c18', '#3a3630', '#a8461e'];
    const n = 5;
    const [dw, dh] = [w / n, h / n];
    g.fillStyle = '#26231f';
    g.fillRect(0, 0, w, h);
    for (let r = -1; r <= n * 2; r++) for (let c = -1; c <= n; c++) {
      const x = c * dw + (r % 2 ? dw / 2 : 0);
      const y = (r * dh) / 2;
      g.fillStyle = tones[(((c * 2 + r * 3) % 6) + 6) % 6];
      g.beginPath();
      g.moveTo(x + dw / 2, y);
      g.lineTo(x + dw, y + dh / 2);
      g.lineTo(x + dw / 2, y + dh);
      g.lineTo(x, y + dh / 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,.4)';
    g.lineWidth = 1;
    for (let i = -n; i < n * 2; i++) {
      g.beginPath();
      g.moveTo(i * dw + dw / 2, 0);
      g.lineTo(i * dw + dw / 2 + w, h);
      g.moveTo(i * dw + dw / 2, 0);
      g.lineTo(i * dw + dw / 2 - w, h);
      g.stroke();
    }
    wear(g, w, h, 29);
  },
};

/** A red number, stencilled on a chest. */
function stencil(g: G, w: number, h: number, n: string): void {
  g.fillStyle = '#16302a';
  g.fillRect(0, 0, w, h);
  wear(g, w, h, 31 + Number(n));
  g.fillStyle = '#ff3420';
  fitText(g, n, w / 2, h * 0.54, 52, w * 0.8, SLAB);
}

function paintSheet(g: G): void {
  g.fillStyle = '#000';
  g.fillRect(0, 0, SHEET, SHEET);
  for (const name of Object.keys(ART) as ArtName[]) {
    const [x, y, w, h] = ART[name];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    painters[name](g, w, h);
    g.restore();
  }
}

/** Running bond, 16 courses to the tile: old brick, no two alike. */
function paintBrick(g: G, w: number, h: number): void {
  const R = prng(91);
  g.fillStyle = '#a89c8c';
  g.fillRect(0, 0, w, h);
  const [rows, cols] = [16, 6];
  const [bh, bw] = [h / rows, w / cols];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = c * bw + (r % 2 ? bw / 2 : 0);
    const k = 0.72 + R() * 0.45;
    const dark = R() < 0.12;
    const [cr, cg, cb] = dark ? [104, 74, 66] : [172 + R() * 24, 112 + R() * 22, 90 + R() * 18];
    g.fillStyle = `rgb(${(cr * k) | 0},${(cg * k) | 0},${(cb * k) | 0})`;
    const speck = (at: number): void => {
      g.fillRect(at + 1.5, r * bh + 1.5, bw - 3, bh - 3);
    };
    speck(x);
    if (x + bw > w) speck(x - w);
    g.fillStyle = 'rgba(255,225,190,.1)';
    g.fillRect(x + 3, r * bh + 2, bw - 8, 2);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? 'rgba(20,8,4,.25)' : 'rgba(235,205,175,.16)';
      g.fillRect((x + R() * bw) % w, r * bh + 3 + R() * (bh - 8), 2 + R() * 7, 1 + R() * 3);
    }
  }
}

/** Eight boards to the tile, pale, so that a tint makes them maple, oak or old barn wood. */
function paintBoards(g: G, w: number, h: number): void {
  const R = prng(57);
  const n = 8;
  const bh = h / n;
  for (let i = 0; i < n; i++) {
    const cut = R() * w;
    for (const [x0, x1] of [[0, cut], [cut, w]]) {
      const k = 176 + R() * 58;
      g.fillStyle = `rgb(${k | 0},${(k * 0.94) | 0},${(k * 0.86) | 0})`;
      g.fillRect(x0, i * bh, x1 - x0, bh);
    }
    for (let j = 0; j < 26; j++) {
      g.fillStyle = `rgba(${R() < 0.6 ? '60,34,16' : '255,240,215'},${0.05 + R() * 0.13})`;
      g.fillRect(R() * w, i * bh + R() * bh, 40 + R() * 240, 1 + R() * 1.4);
    }
    if (R() < 0.5) {
      g.fillStyle = 'rgba(50,26,12,.4)';
      g.beginPath();
      g.ellipse(R() * w, (i + 0.5) * bh, 7, 4, 0, 0, 7);
      g.fill();
    }
    g.fillStyle = 'rgba(24,12,6,.75)';
    g.fillRect(0, i * bh, w, 1.6);
    g.fillRect(cut, i * bh, 1.8, bh);
  }
}

export interface BowlArt {
  sheet: THREE.Texture;
  brick: THREE.Texture;
  boards: THREE.Texture;
}
let art: BowlArt | null = null;
/** The three pictures, painted once (and again by themselves when the hall is loaded again: textureKeep.ts). */
export function bowlArt(): BowlArt {
  return (art ??= {
    sheet: canvasTex(SHEET, SHEET, paintSheet),
    brick: canvasTex(512, 512, paintBrick, true),
    boards: canvasTex(512, 512, paintBoards, true),
  });
}

/** Lays a geometry's 0..1 uv over one picture of the sheet, a hair inside its edge. `part`: the piece of it, 0 to 1 across. */
export function onArt<T extends THREE.BufferGeometry>(g: T, name: ArtName, part: readonly [number, number] = [0, 1]): T {
  const [x, y, w, h] = ART[name];
  return uvTo(g, [x + 1 + part[0] * (w - 2), y + 1, (part[1] - part[0]) * (w - 2), h - 2], [SHEET, SHEET]);
}
