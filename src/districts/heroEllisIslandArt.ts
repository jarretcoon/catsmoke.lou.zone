// What is painted for Ellis Island (heroEllisIsland.district.ts): the lit front's cards, dice and chips, the words that change over them, the badge, the doors'
// glass, and what is seen through the big windows from far off.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { once } from './hallKit.ts';
import { lit } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { HEAVY, SANS, SERIF, disc, fill, type } from './placeKit.ts';
import { pair, run } from './casinoKit.ts';

const [RED, BLACK, WHITE, GOLD] = ['#d8202c', '#121216', '#f6f2ea', '#e0a83c'];

/** One of the four suits, `r` from its middle to its tip. */
function suit(g: Ctx, kind: number, x: number, y: number, r: number, color: string): void {
  g.fillStyle = color;
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.beginPath();
  if (kind === 0) {
    g.moveTo(0, 0.95);
    g.bezierCurveTo(-1.3, 0, -0.85, -0.95, -0.32, -0.85);
    g.bezierCurveTo(-0.1, -0.8, 0, -0.6, 0, -0.45);
    g.bezierCurveTo(0, -0.6, 0.1, -0.8, 0.32, -0.85);
    g.bezierCurveTo(0.85, -0.95, 1.3, 0, 0, 0.95);
  } else if (kind === 1) {
    g.moveTo(0, -1);
    g.lineTo(0.74, 0);
    g.lineTo(0, 1);
    g.lineTo(-0.74, 0);
  } else if (kind === 2) {
    g.moveTo(0, -1);
    g.bezierCurveTo(1.25, 0, 0.95, 0.66, 0.42, 0.6);
    g.bezierCurveTo(0.2, 0.58, 0.08, 0.46, 0.06, 0.36);
    g.lineTo(0.28, 0.98);
    g.lineTo(-0.28, 0.98);
    g.lineTo(-0.06, 0.36);
    g.bezierCurveTo(-0.08, 0.46, -0.2, 0.58, -0.42, 0.6);
    g.bezierCurveTo(-0.95, 0.66, -1.25, 0, 0, -1);
  } else {
    for (const [cx, cy] of [[0, -0.45], [-0.45, 0.22], [0.45, 0.22]]) {
      g.moveTo(cx + 0.44, cy);
      g.arc(cx, cy, 0.44, 0, Math.PI * 2);
    }
    g.moveTo(0, 0.1);
    g.lineTo(0.28, 0.98);
    g.lineTo(-0.28, 0.98);
  }
  g.fill();
  g.restore();
}

function chip(g: Ctx, x: number, y: number, r: number, color: string): void {
  disc(g, WHITE, x, y, r);
  disc(g, color, x, y, r * 0.93);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = WHITE;
    g.beginPath();
    g.moveTo(x, y);
    g.arc(x, y, r * 0.93, i * 0.785, i * 0.785 + 0.34);
    g.fill();
  }
  disc(g, color, x, y, r * 0.68);
  g.strokeStyle = GOLD;
  g.lineWidth = r * 0.05;
  g.beginPath();
  g.arc(x, y, r * 0.6, 0, Math.PI * 2);
  g.stroke();
  type(g, 'ellis', x, y - r * 0.17, r * 0.8, r * 0.36, { font: SERIF });
  type(g, 'island', x, y + r * 0.17, r * 0.9, r * 0.36, { font: SERIF });
}

function die(g: Ctx, x: number, y: number, s: number, n: number, turn: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  fill(g, WHITE, -s / 2, -s / 2, s, s);
  fill(g, 'rgba(0,0,0,0.12)', s * 0.3, -s / 2, s * 0.2, s);
  const spots = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]][n];
  for (const [a, c] of spots) disc(g, BLACK, a * s * 0.27, c * s * 0.27, s * 0.09);
  g.restore();
}

/** Cards, dice, chips, a seven, a dollar: big shapes on blocks of red, black, white and gold. `scale`: how many pixels a block is wide. */
export const cards = (seed: number, block: number) => (g: Ctx, w: number, h: number): void => {
  fill(g, BLACK, 0, 0, w, h);
  const r = run(seed);
  const rows = Math.max(1, Math.round(h / block));
  const bh = h / rows;
  for (let j = 0; j < rows; j++) for (let x = -block * r(); x < w; ) {
    const bw = block * (0.7 + r() * 0.8);
    const k = Math.floor(r() * 9);
    const back = [RED, BLACK, WHITE, RED, GOLD, BLACK, WHITE, RED, BLACK][k];
    const [cx, cy, s] = [x + bw / 2, (j + 0.5) * bh, Math.min(bw, bh)];
    fill(g, back, x, j * bh, bw + 1, bh + 1);
    if (r() < 0.45) {
      g.fillStyle = back === WHITE ? RED : 'rgba(255,255,255,0.92)';
      g.beginPath();
      g.moveTo(x + bw * 0.6, j * bh);
      g.lineTo(x + bw, j * bh);
      g.lineTo(x + bw * 0.4, (j + 1) * bh);
      g.lineTo(x, (j + 1) * bh);
      g.fill();
    }
    const ink = back === RED || back === BLACK ? WHITE : k % 2 ? RED : BLACK;
    if (k < 4) suit(g, k, cx, cy, s * 0.42, k === 3 && back === RED ? BLACK : ink);
    else if (k === 4) type(g, '7', cx, cy, s * 0.9, s * 0.95, { font: SERIF, color: RED, edge: WHITE, edgeW: 0.12 });
    else if (k === 5) chip(g, cx, cy, s * 0.44, r() < 0.5 ? RED : '#1c2c6a');
    else if (k === 6) die(g, cx, cy, s * 0.6, 1 + Math.floor(r() * 6), r() * 1.2 - 0.6);
    else if (k === 7) type(g, '$', cx, cy, s * 0.8, s * 0.98, { font: SERIF, color: GOLD, edge: BLACK, edgeW: 0.1 });
    else {
      suit(g, 1, cx, cy, s * 0.44, GOLD);
      suit(g, 1, cx, cy, s * 0.3, WHITE);
    }
    x += bw;
  }
};

/** The name over and over, up and across, on orange, red and purple. */
export const names = (seed: number, block: number) => (g: Ctx, w: number, h: number): void => {
  const wash = g.createLinearGradient(0, 0, w, h);
  for (const [i, c] of ['#e8402a', '#ff7a2c', '#d8203c', '#8a22b8', '#e0302c', '#ff8a34'].entries()) wash.addColorStop(i / 5, c);
  g.fillStyle = wash;
  g.fillRect(0, 0, w, h);
  const r = run(seed);
  for (let j = 0; j * block * 0.62 < h + block; j++) for (let x = -r() * block; x < w; x += block * (1.05 + r() * 0.5)) {
    const s = block * (0.4 + r() * 0.6);
    const turn = r() < 0.28 ? -Math.PI / 2 : 0;
    const y = j * block * 0.62 + r() * block * 0.2;
    const color = ['#fff0d8', '#ffd9b8', '#ffffff', '#ffb27a'][Math.floor(r() * 4)];
    g.save();
    g.translate(x + s / 2, y);
    g.rotate(turn);
    type(g, 'ellis', 0, -s * 0.15, s * 0.8, s * 0.32, { font: SERIF, color });
    type(g, 'island', 0, s * 0.13, s, s * 0.32, { font: SERIF, color });
    g.restore();
  }
};

/** What is on tonight, `lines` of it, on a dark field with gold rays. */
export const bill = (title: string, sub: string, back: string) => (g: Ctx, w: number, h: number): void => {
  fill(g, back, 0, 0, w, h);
  for (let i = 0; i < 18; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,190,90,0.16)' : 'rgba(255,120,60,0.14)';
    g.beginPath();
    g.moveTo(w / 2, h * 0.5);
    g.arc(w / 2, h * 0.5, w, i * 0.349, i * 0.349 + 0.17);
    g.fill();
  }
  type(g, title, w / 2, h * 0.42, w * 0.94, h * 0.5, { font: HEAVY, color: '#ffe9c0', edge: '#3a0a0c', edgeW: 0.1 });
  type(g, sub, w / 2, h * 0.8, w * 0.9, h * 0.2, { font: SANS, color: '#ffc05a' });
};

/** The round badge of the sign by the road: white over green, the name across it, bulbs round its foot. */
export function badge(g: Ctx, w: number, h: number): void {
  g.clearRect(0, 0, w, h);
  const [x, y, r] = [w / 2, h / 2, Math.min(w, h) / 2 - 2];
  disc(g, '#1b1410', x, y, r);
  disc(g, '#fbf9f2', x, y, r * 0.9);
  g.save();
  g.beginPath();
  g.arc(x, y, r * 0.9, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = '#157a4a';
  g.beginPath();
  g.moveTo(x - r, y + r * 0.42);
  g.bezierCurveTo(x - r * 0.4, y + r * 0.18, x - r * 0.3, y + r * 0.5, x, y + r * 0.3);
  g.bezierCurveTo(x + r * 0.3, y + r * 0.5, x + r * 0.4, y + r * 0.18, x + r, y + r * 0.42);
  g.lineTo(x + r, y + r);
  g.lineTo(x - r, y + r);
  g.fill();
  g.restore();
  type(g, 'ellis', x, y - r * 0.4, r * 1.1, r * 0.52, { font: SERIF, color: '#17181c' });
  type(g, 'island', x, y + r * 0.02, r * 1.4, r * 0.52, { font: SERIF, color: '#17181c' });
  for (let i = 0; i < 17; i++) disc(g, '#ffd98a', x + Math.cos(0.15 + (i * 2.84) / 16) * r * 0.955, y + Math.sin(0.15 + (i * 2.84) / 16) * r * 0.955, r * 0.035);
}

/** Glass doors in dark bronze, two leaves, the warm hall behind them. A pair a picture. */
export const leaves = (b: DistrictBuilder) => once(b, 'ellis doors', () => lit(b, { ...pair(b, 256, 256, (g, dark) => {
  const wash = g.createLinearGradient(0, 0, 0, 256);
  wash.addColorStop(0, dark ? '#ffdca4' : '#8a7458');
  wash.addColorStop(1, dark ? '#a3602c' : '#3a2c20');
  g.fillStyle = wash;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6; i++) fill(g, dark ? '#fff4d8' : '#c8b48c', 14 + i * 42, 22 + (i % 2) * 9, 24, 6);
  fill(g, dark ? '#8a1c22' : '#5a1a1c', 26, 118, 84, 60);
  for (const x of [148, 172, 200, 222]) {
    fill(g, dark ? '#ffb23a' : '#7a5a2a', x, 120, 18, 34);
    fill(g, dark ? '#4a2a4a' : '#2a2026', x, 154, 18, 44);
  }
  for (const x of [0, 122, 128, 250]) fill(g, '#1c1916', x, 0, 6, 256);
  for (const y of [0, 236]) fill(g, '#1c1916', 0, y, 256, y ? 20 : 8);
  for (const x of [106, 140]) fill(g, '#c9a45c', x, 110, 8, 66);
  if (!dark) for (const x of [6, 134]) {
    g.fillStyle = 'rgba(190,215,230,0.22)';
    g.beginPath();
    g.moveTo(x, 180);
    g.lineTo(x + 116, 60);
    g.lineTo(x + 116, 10);
    g.lineTo(x, 110);
    g.fill();
  }
}), roughness: 0.25 }, 0.12, 0.85));

/** The hall behind the big window as it is seen from the street: ribbons of light, machines in rows. Twelve metres by 5.4. */
export const windowRoom = (b: DistrictBuilder) => once(b, 'ellis window', () => lit(b, { ...pair(b, 768, 346, (g, dark) => {
  const wash = g.createLinearGradient(0, 0, 0, 346);
  wash.addColorStop(0, dark ? '#10182c' : '#1a2430');
  wash.addColorStop(0.45, dark ? '#4a2a1c' : '#2e2a28');
  wash.addColorStop(1, dark ? '#7a3018' : '#3a2620');
  g.fillStyle = wash;
  g.fillRect(0, 0, 768, 346);
  g.strokeStyle = dark ? '#ffeac4' : '#c8b48c';
  for (const [a, w2] of [[0, 5], [1.7, 4], [3.4, 4]]) {
    g.lineWidth = w2;
    g.beginPath();
    for (let x = 0; x <= 768; x += 12) g[x ? 'lineTo' : 'moveTo'](x, 54 + Math.sin((x / 768) * Math.PI * 4 + a) * 32);
    g.stroke();
  }
  const r = run(60);
  for (let i = 0; i < 24; i++) {
    const x = i * 32 + (i % 4) * 2;
    fill(g, dark ? '#0c0a10' : '#14141a', x, 190, 27, 118);
    fill(g, ['#ff5a3c', '#3ab8ff', '#ffd23a', '#c84aff', '#5af08a'][Math.floor(r() * 5)], x + 3, 196, 21, 24);
    fill(g, ['#ffb23a', '#e83a5a', '#3a7cff'][Math.floor(r() * 3)], x + 3, 224, 21, 26);
    if (i % 3 === 1) {
      fill(g, dark ? '#5a1418' : '#4a1a1c', x + 2, 254, 22, 40);
      disc(g, dark ? '#a87a5c' : '#5c4a3e', x + 13, 236, 9);
    }
  }
  if (!dark) fill(g, 'rgba(150,180,200,0.16)', 0, 0, 768, 346);
}), roughness: 0.35 }, 0.1, 0.72));

/** The beer hall behind its glass: a gallery, bulbs on strings, tables. Ten metres by five. */
export const yardRoom = (b: DistrictBuilder) => once(b, 'ellis yard room', () => lit(b, { ...pair(b, 768, 384, (g, dark) => {
  const wash = g.createLinearGradient(0, 0, 0, 384);
  wash.addColorStop(0, dark ? '#c88a4c' : '#aab2b0');
  wash.addColorStop(1, dark ? '#6a3a1c' : '#4c4a44');
  g.fillStyle = wash;
  g.fillRect(0, 0, 768, 384);
  fill(g, dark ? '#4a3a2c' : '#5a5f60', 0, 150, 768, 16);
  for (let i = 0; i < 40; i++) fill(g, dark ? '#e8d8b8' : '#dfe2de', i * 20 + 2, 112, 13, 34);
  for (const x of [90, 350, 610]) {
    fill(g, '#101216', x, 182, 104, 58);
    fill(g, ['#2a7a3a', '#c8843c', '#dfe8f0'][Math.floor(x / 260)], x + 4, 186, 96, 50);
  }
  for (let j = 0; j < 3; j++) for (let i = 0; i <= 32; i++) disc(g, dark ? '#fff0c8' : '#efe6cc', i * 24, 26 + j * 24 + Math.sin((i / 32) * Math.PI) * 16, 3);
  const r = run(818);
  for (let i = 0; i < 15; i++) {
    const x = 16 + i * 51 + r() * 14;
    disc(g, dark ? '#b88a68' : '#6e5a4c', x, 292, 10);
    fill(g, ['#7a2a2a', '#2a4a7a', '#3a5a3a', '#7a5a2a'][Math.floor(r() * 4)], x - 12, 302, 24, 34);
  }
  for (let i = 0; i < 6; i++) fill(g, dark ? '#6a3418' : '#5a4434', i * 130 + 10, 330, 108, 10);
  if (!dark) fill(g, 'rgba(170,200,214,0.22)', 0, 0, 768, 384);
}), roughness: 0.4 }, 0.1, 0.7));

/** The garage behind its rails: lamps under each deck, columns, the tops of cars. Twelve metres by one deck. */
export const parked = (b: DistrictBuilder) => once(b, 'ellis parked', () => lit(b, { ...pair(b, 768, 192, (g, dark) => {
  fill(g, dark ? '#4a4538' : '#3a3a3a', 0, 0, 768, 192);
  fill(g, dark ? '#7a705a' : '#55534e', 0, 0, 768, 26);
  for (let i = 0; i < 4; i++) fill(g, dark ? '#fff6dc' : '#8a877c', i * 192 + 70, 18, 52, 7);
  const r = run(1290);
  for (let i = 0; i < 9; i++) {
    if (r() < 0.2) continue;
    const x = i * 85 + 6;
    const c = [['#c8c8cc', '#8a8a8c'], ['#1c1c20', '#3a3a3e'], ['#a82a2a', '#6a2020'], ['#2a4a7a', '#24385a'], ['#e8e6e0', '#8c8a80']][Math.floor(r() * 5)][dark ? 1 : 0];
    fill(g, c, x, 104, 72, 40);
    fill(g, c, x + 12, 82, 48, 24);
    fill(g, dark ? '#16181c' : '#22282e', x + 16, 86, 40, 17);
  }
  for (let i = 0; i < 4; i++) fill(g, dark ? '#8a806a' : '#b8b4aa', i * 192, 0, 20, 192);
}), roughness: 0.9 }, 0, 0.6));

/** The slats of the roof over the beer hall: light comes through them, whichever side they are seen from. */
export const slats = (b: DistrictBuilder) => once(b, 'ellis slats', () => lit(b, { ...pair(b, 128, 256, (g, dark) => {
  for (let j = 0; j < 8; j++) {
    fill(g, dark ? '#b8784a' : '#d8d6cc', 0, j * 32, 128, 32);
    fill(g, dark ? '#6a3a24' : '#8f8f88', 0, j * 32 + 22, 128, 10);
    fill(g, 'rgba(255,255,255,0.3)', 0, j * 32 + 2, 128, 3);
  }
  fill(g, dark ? '#4a2a1c' : '#7c7d78', 0, 0, 5, 256);
}), roughness: 0.7, side: THREE.DoubleSide }, 0.16, 0.6));
