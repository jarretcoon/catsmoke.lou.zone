// An ABC Store as the ones on the Strip are now, from photographs: a ceiling of thin wooden slats in waves, long racks packed on both sides, an open cooler
// along the back, lit shelves of bottles, VIVA in gold on the slatted wall, a spinner of Nevada plates by the door. Hot spam musubi, because it is ABC.
// Everything is set out from the room's width and depth, so that each store can have its own.
import * as THREE from 'three';
import { buildHuman } from '../npcs';
import type { WorldBuilder } from '../world/builder';
import { usableDoor } from '../world/interiorKit';
import { basic, mat } from '../world/props';
import { sightWindow } from '../world/sightWindow';
import { Merger } from '../world/southKit';
import { dice, picture } from './peppermillKit';

type G = CanvasRenderingContext2D;
const SANS = 'system-ui, sans-serif';

const box = (g: G, x: number, y: number, w: number, h: number, r: number, fill: string) => {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
const word = (g: G, t: string, x: number, y: number, size: number, fill: string, wide: number, font = `900 ${size}px ${SANS}`) => {
  g.font = font;
  g.fillStyle = fill;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(t, x, y, wide);
};

// ---------------------------------------------------------------- the goods: rows of things standing side by side, cut out, one picture for all
const ROWS = 9;
const CAN = 0;
const LIQUOR = 1;
const WINE = 2;
const NUTS = 3;
const CHOC = 4;
const CARDS = 5;
const CHIPS = 6;
const GIFTS = 7;
const PACKS = 8;
const RH = 128;

function goodsPicture(): THREE.CanvasTexture {
  return picture(1024, ROWS * RH, (g) => {
    const R = dice(808);
    const pick = <T>(l: readonly T[]) => l[Math.floor(R() * l.length)];
    const shine = (x: number, y: number, w: number, h: number) => {
      const s = g.createLinearGradient(x, 0, x + w, 0);
      s.addColorStop(0, 'rgba(0,0,0,0.38)');
      s.addColorStop(0.28, 'rgba(255,255,255,0.3)');
      s.addColorStop(0.5, 'rgba(255,255,255,0)');
      s.addColorStop(1, 'rgba(0,0,0,0.42)');
      g.fillStyle = s;
      g.fillRect(x, y, w, h);
    };
    const top = (row: number) => row * RH + 4;
    const foot = (row: number) => (row + 1) * RH - 4;
    // tall cans, two or three of a kind
    const cans = [['#f4f4f0', '#1c4fa8'], ['#f0c02c', '#ffffff'], ['#f2f2ee', '#d03c6c'], ['#1d7fd0', '#ffe04a'], ['#2a2a2e', '#c8f03c'], ['#c8202c', '#ffffff'], ['#eceee8', '#3aa04c'], ['#d8dce4', '#14306c']];
    for (let i = 0; i < 20; i++) {
      const [c, l] = cans[Math.floor(i / 2.5) % cans.length];
      const [x, y, h] = [2 + i * 51, foot(CAN) - 108, 108];
      box(g, x + 4, y, 43, h, 8, c);
      g.fillStyle = l;
      g.fillRect(x + 4, y + 34, 43, 26);
      g.fillRect(x + 12, y + 70, 27, 7);
      shine(x + 4, y + 5, 43, h - 9);
      box(g, x + 7, y, 37, 7, 3, '#b8bcc4');
    }
    // bottles with a neck
    const spirit = [['#b8702a', '#f2e6cc'], ['#dce8ee', '#2a4a8c'], ['#7a3416', '#1c1c1c'], ['#cfe6da', '#1e7a4a'], ['#d89a3a', '#8c1c1c'], ['#3a1c10', '#e0c060'], ['#e8c8d8', '#a02c5c'], ['#1c1c20', '#d8d8d8']];
    for (let i = 0; i < 20; i++) {
      const [c, l] = spirit[Math.floor(i / 2.5) % spirit.length];
      const x = 2 + i * 51;
      const y = top(LIQUOR);
      const slim = i % 5 === 3 ? 5 : 0;
      box(g, x + 19, y + 10, 13, 40, 3, c);
      box(g, x + 5 + slim, y + 40, 41 - slim * 2, foot(LIQUOR) - y - 40, 9, c);
      box(g, x + 18, y, 15, 17, 3, i % 3 ? '#1a1a1a' : '#c8a040');
      g.fillStyle = l;
      g.fillRect(x + 8 + slim, y + 64, 35 - slim * 2, 34);
      g.fillStyle = 'rgba(120,90,50,0.9)';
      g.fillRect(x + 13 + slim, y + 72, 25 - slim * 2, 4);
      g.fillRect(x + 16 + slim, y + 84, 19 - slim * 2, 3);
      shine(x + 5 + slim, y + 46, 41 - slim * 2, foot(LIQUOR) - y - 50);
    }
    // wine, and the ones with gold foil
    for (let i = 0; i < 23; i++) {
      const x = 2 + i * 44.3;
      const y = top(WINE);
      const c = ['#1c2c1a', '#241014', '#2a3a1c', '#c8b078', '#2c1018'][Math.floor(i / 3) % 5];
      const foil = ['#c8a040', '#7c1420', '#1a1a1a', '#e8e0d0', '#b04c78'][Math.floor(i / 3) % 5];
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x + 17, y + 4);
      g.lineTo(x + 28, y + 4);
      g.lineTo(x + 28, y + 36);
      g.quadraticCurveTo(x + 41, y + 48, x + 41, y + 62);
      g.lineTo(x + 41, foot(WINE));
      g.lineTo(x + 4, foot(WINE));
      g.lineTo(x + 4, y + 62);
      g.quadraticCurveTo(x + 4, y + 48, x + 17, y + 36);
      g.fill();
      g.fillStyle = foil;
      g.fillRect(x + 16, y, 13, 28);
      box(g, x + 7, y + 70, 31, 36, 2, ['#f2ead8', '#ece4d0', '#1c1c1c'][i % 3]);
      g.fillStyle = foil;
      g.fillRect(x + 12, y + 78, 21, 5);
      shine(x + 4, y + 58, 37, foot(WINE) - y - 58);
    }
    // bags of nuts and jerky
    const bag = (row: number, n: number, list: readonly (readonly [string, string, string])[], crimp: number) => {
      const w = 1024 / n;
      for (let i = 0; i < n; i++) {
        const [c, l, t] = list[i % list.length];
        const [x, y, h] = [i * w + 3, top(row) + 4, foot(row) - top(row) - 4];
        box(g, x, y, w - 6, h, 7, c);
        const lit = g.createLinearGradient(x, y, x + w, y + h);
        lit.addColorStop(0, 'rgba(255,255,255,0.34)');
        lit.addColorStop(0.45, 'rgba(255,255,255,0)');
        lit.addColorStop(1, 'rgba(0,0,0,0.36)');
        g.fillStyle = lit;
        g.fillRect(x, y, w - 6, h);
        g.fillStyle = 'rgba(0,0,0,0.22)';
        for (let k = 0; k < crimp; k++) g.fillRect(x, y + 2 + k * 4, w - 6, 1.6), g.fillRect(x, y + h - 4 - k * 4, w - 6, 1.6);
        g.fillStyle = l;
        g.beginPath();
        g.ellipse(x + w / 2 - 3, y + h * 0.42, w * 0.4, h * 0.2, 0, 0, Math.PI * 2);
        g.fill();
        word(g, t, x + w / 2 - 3, y + h * 0.42, 19, c, w * 0.7);
        for (let k = 0; k < 7; k++) {
          g.fillStyle = row === NUTS ? pick(['#e8c890', '#c89858', '#f4dcae']) : pick(['#ffb03c', '#ff7a2c', '#ffd878']);
          g.beginPath();
          g.ellipse(x + w * 0.2 + R() * w * 0.52, y + h * 0.74 + R() * h * 0.13, 7, 5.5, R() * 3, 0, Math.PI * 2);
          g.fill();
        }
      }
    };
    bag(NUTS, 11, [['#c89a2c', '#fff4d8', 'HONEY'], ['#1f3f86', '#f4d878', 'SALTED'], ['#8c1f24', '#fff0dc', 'JERKY'], ['#2c6a3a', '#fff8e0', 'ONION'], ['#5a321c', '#f8e0b8', 'COCOA']], 3);
    bag(CHIPS, 9, [['#d8241c', '#ffe04a', 'HOT!'], ['#f0b41c', '#c01c1c', 'CHIPS'], ['#1c62b8', '#ffffff', 'RANCH'], ['#5c2c8c', '#ffd84a', 'TANGY'], ['#2c8c3c', '#fff8d0', 'LIME']], 4);
    // chocolate with the city on it
    for (let i = 0; i < 13; i++) {
      const [x, y, w, h] = [i * 78.7 + 3, top(CHOC) + 2, 72, foot(CHOC) - top(CHOC) - 2];
      const c = ['#e8601c', '#e8601c', '#4a2a8c', '#141418', '#c01c50'][Math.floor(i / 2.6) % 5];
      box(g, x, y, w, h, 4, c);
      box(g, x + 8, y + 8, w - 16, 28, 12, '#f8f4e8');
      word(g, 'LAS VEGAS', x + w / 2, y + 23, 15, '#c01c2c', w - 24);
      g.lineWidth = 9;
      g.strokeStyle = '#1c1c20';
      g.beginPath();
      g.arc(x + w / 2, y + 72, 23, 0, Math.PI * 2);
      g.stroke();
      g.lineWidth = 8;
      g.strokeStyle = '#d8342c';
      g.setLineDash([7, 7]);
      g.beginPath();
      g.arc(x + w / 2, y + 72, 23, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = '#f0c84a';
      g.beginPath();
      g.arc(x + w / 2, y + 72, 9, 0, Math.PI * 2);
      g.fill();
    }
    // magnets and key rings on their cards, two rows of them
    const tones = ['#e8408c', '#2ab8e8', '#f0c02c', '#3ac878', '#8c4ae0', '#e8501c', '#1c1c24'];
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 26; i++) {
        const [x, y] = [i * 39.38 + 2, top(CARDS) + j * 61];
        box(g, x, y, 35, 56, 3, i % 4 ? '#f6f2e6' : '#14306c');
        const c = tones[(i * 3 + j) % tones.length];
        const kind = (i + j) % 4;
        if (kind === 0) box(g, x + 7, y + 17, 21, 21, 4, c), [[12, 22], [22, 32], [22, 22], [12, 32]].forEach(([a, d]) => box(g, x + a - 1.5, y + d - 1.5, 4, 4, 2, '#ffffff'));
        else if (kind === 1) word(g, '♥', x + 17, y + 29, 28, c, 30);
        else if (kind === 2) word(g, 'LV', x + 17, y + 29, 20, c, 28);
        else {
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(x + 17, y + 12);
          g.lineTo(x + 30, y + 27);
          g.lineTo(x + 17, y + 44);
          g.lineTo(x + 4, y + 27);
          g.fill();
        }
        box(g, x + 15, y + 3, 5, 4, 2, '#8a8a90');
      }
    // mugs, little glasses, snow globes, dice
    for (let i = 0; i < 14; i++) {
      const x = i * 73.1 + 3;
      const y = foot(GIFTS);
      const c = tones[i % tones.length];
      if (i % 4 === 0) {
        g.lineWidth = 7;
        g.strokeStyle = c;
        g.beginPath();
        g.arc(x + 56, y - 38, 13, 0, Math.PI * 2);
        g.stroke();
        box(g, x + 4, y - 72, 52, 72, 6, c);
        word(g, 'VEGAS', x + 30, y - 38, 16, '#ffffff', 46);
      } else if (i % 4 === 1) {
        for (const dx of [2, 36]) box(g, x + dx, y - 50, 27, 50, 3, 'rgba(210,228,240,0.95)'), box(g, x + dx + 3, y - 34, 21, 18, 2, c), box(g, x + dx, y - 9, 27, 9, 2, '#e8f4fa');
      } else if (i % 4 === 2) {
        g.fillStyle = '#bfe2f4';
        g.beginPath();
        g.arc(x + 34, y - 52, 32, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(x + 34, y - 78);
        g.lineTo(x + 50, y - 30);
        g.lineTo(x + 18, y - 30);
        g.fill();
        box(g, x + 6, y - 24, 56, 24, 5, '#3a2a20');
        g.fillStyle = '#ffffff';
        for (let k = 0; k < 14; k++) g.fillRect(x + 14 + R() * 40, y - 76 + R() * 44, 3, 3);
      } else {
        for (const [dx, dy] of [[4, 40], [32, 32]]) {
          box(g, x + dx, y - dy, 32, 32, 6, c);
          for (const [a, d] of [[8, 8], [24, 24], [16, 16], [24, 8], [8, 24]]) box(g, x + dx + a - 2.5, y - dy + d - 2.5, 5, 5, 2.5, '#ffffff');
        }
      }
    }
    // cigarettes, in two rows of packs
    const packs = [['#c8202c', '#ffffff'], ['#f4f4f0', '#c8a040'], ['#1c6a48', '#ffffff'], ['#1c4fa8', '#f4f4f0'], ['#e8b41c', '#3a2a10'], ['#17171b', '#c8a040']];
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 24; i++) {
        const [c, l] = packs[(Math.floor(i / 2) + j * 2) % packs.length];
        const [x, y] = [i * 42.6 + 2, top(PACKS) + j * 61];
        box(g, x, y, 38, 57, 2, c);
        g.fillStyle = l;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 38, y);
        g.lineTo(x + 19, y + 22);
        g.fill();
        g.fillRect(x + 6, y + 34, 26, 5);
        g.fillStyle = 'rgba(0,0,0,0.3)';
        g.fillRect(x, y + 16, 38, 1.5);
      }
  });
}

// ---------------------------------------------------------------- letters, shirts, plates and posters
const SHEET = 1024;
type Spot = readonly [number, number, number, number];
const S = {
  viva: [0, 0, 620, 196] as Spot,
  city: [0, 200, 900, 92] as Spot,
  shirts: [0, 296, 960, 200] as Spot,
  plates: [0, 500, 1024, 64] as Spot,
  cold: [0, 570, 640, 56] as Spot,
  more: [0, 630, 640, 48] as Spot,
  id: [650, 570, 240, 108] as Spot,
  posters: [0, 684, 540, 260] as Spot,
  abc: [560, 700, 460, 120] as Spot,
  aloha: [560, 830, 460, 110] as Spot,
};
const PLATES = ['LOU', 'SINCITY', 'VIVA 27', 'ELVIS', 'JACKPOT', 'ALOHA', 'MEOW', 'LUCKY 7'];

function lettersPicture(): THREE.CanvasTexture {
  return picture(SHEET, SHEET, (g) => {
    // VIVA, gold with a dark side to each letter
    g.save();
    g.font = 'italic 900 208px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    for (let k = 9; k >= 0; k--) {
      g.fillStyle = k ? '#4a3410' : '#f2d068';
      g.fillText('VIVA', 306 + k, 168 + k * 0.8, 580);
    }
    g.restore();
    // LAS VEGAS, a letter to a lamp
    [...'LAS VEGAS'].forEach((c, i) => {
      if (c === ' ') return;
      const x = 50 + i * 100;
      g.fillStyle = '#1c1a18';
      g.beginPath();
      g.arc(x, 246, 44, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fffaf0';
      g.beginPath();
      g.arc(x, 246, 38, 0, Math.PI * 2);
      g.fill();
      word(g, c, x, 249, 54, '#1c1a18', 60);
    });
    const shirts: [string, string, string][] = [['#14141a', 'LAS VEGAS', '#ff4aa8'], ['#f4f2ea', 'I ♥ LV', '#d8202c'], ['#5a2a9c', 'VEGAS BABY', '#ffe04a'], ['#1c8cc0', 'SIN CITY', '#ffffff'], ['#c0203c', 'LUCKY 7', '#ffffff'], ['#2a7a4c', 'ALOHA', '#ffe8a0']];
    shirts.forEach(([c, t, l], i) => {
      const [x, y] = [i * 160, 300];
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x + 56, y + 4);
      g.quadraticCurveTo(x + 80, y + 24, x + 104, y + 4);
      g.lineTo(x + 156, y + 40);
      g.lineTo(x + 136, y + 78);
      g.lineTo(x + 120, y + 68);
      g.lineTo(x + 122, y + 192);
      g.lineTo(x + 38, y + 192);
      g.lineTo(x + 40, y + 68);
      g.lineTo(x + 24, y + 78);
      g.lineTo(x + 4, y + 40);
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.25)';
      g.lineWidth = 2;
      g.stroke();
      word(g, t, x + 80, y + 88, 25, l, 72);
      g.strokeStyle = l;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x + 80, y + 104);
      g.lineTo(x + 104, y + 128);
      g.lineTo(x + 80, y + 154);
      g.lineTo(x + 56, y + 128);
      g.closePath();
      g.stroke();
    });
    PLATES.forEach((t, i) => {
      const x = i * 128;
      const sky = g.createLinearGradient(0, 500, 0, 564);
      sky.addColorStop(0, '#6ab0e0');
      sky.addColorStop(0.55, '#f0e2c0');
      sky.addColorStop(1, '#d8a868');
      box(g, x + 2, 502, 124, 60, 7, '#ffffff');
      g.fillStyle = sky;
      g.fillRect(x + 5, 505, 118, 54);
      g.fillStyle = '#7a6a9c';
      g.beginPath();
      g.moveTo(x + 5, 536);
      [[24, 522], [40, 532], [62, 518], [86, 533], [104, 523], [118, 534]].forEach(([a, d]) => g.lineTo(x + 5 + a, d));
      g.lineTo(x + 123, 544);
      g.lineTo(x + 5, 544);
      g.fill();
      word(g, 'NEVADA', x + 64, 512, 13, '#14306c', 70);
      word(g, t, x + 64, 540, 29, '#b01c2c', 108);
    });
    box(g, 0, 570, 640, 56, 0, '#101114');
    word(g, 'ICE COLD  •  BEER  •  WINE  •  WATER', 320, 599, 30, '#ffffff', 600);
    box(g, 0, 630, 640, 48, 0, '#1a2026');
    word(g, 'HOT & READY  •  MUSUBI', 320, 655, 28, '#ffd890', 600);
    box(g, 650, 570, 240, 108, 8, '#d8202c');
    word(g, 'WE ID', 770, 608, 46, '#ffffff', 210);
    word(g, 'UNDER 40  •  21+', 770, 650, 21, '#ffffff', 210);
    // three posters: the sun going down behind palms, the diamond sign, a cat of our acquaintance in shades
    for (let i = 0; i < 3; i++) {
      const x = i * 180;
      g.save();
      g.beginPath();
      g.rect(x + 2, 686, 172, 254);
      g.clip();
      const sky = g.createLinearGradient(0, 686, 0, 940);
      [['#2a1a5c', '#e0508c', '#ffb050'], ['#0c1440', '#1c3a8c', '#5a8ad8'], ['#f0c040', '#f08030', '#c03060']][i].forEach((c, k) => sky.addColorStop(k / 2, c));
      g.fillStyle = sky;
      g.fillRect(x, 684, 180, 260);
      if (i === 0) {
        g.fillStyle = '#ffe890';
        g.beginPath();
        g.arc(x + 88, 846, 40, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = g.fillStyle = '#1a0c24';
        for (const [px, tall] of [[44, 120], [130, 150]]) {
          g.lineWidth = 6;
          g.beginPath();
          g.moveTo(x + px, 940);
          g.lineTo(x + px + 6, 940 - tall);
          g.stroke();
          g.lineWidth = 5;
          for (let a = 0; a < 7; a++) {
            const t = Math.PI + (a / 6) * Math.PI;
            g.beginPath();
            g.moveTo(x + px + 6, 940 - tall);
            g.quadraticCurveTo(x + px + 6 + Math.cos(t) * 28, 940 - tall + Math.sin(t) * 26, x + px + 6 + Math.cos(t) * 40, 940 - tall + Math.sin(t) * 10 + 14);
            g.stroke();
          }
        }
      } else if (i === 1) {
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.moveTo(x + 88, 742);
        g.lineTo(x + 164, 800);
        g.lineTo(x + 88, 858);
        g.lineTo(x + 12, 800);
        g.fill();
        word(g, 'VEGAS', x + 88, 802, 34, '#d8202c', 112);
        word(g, '★', x + 88, 724, 44, '#ffd040', 60);
      } else {
        g.fillStyle = '#5a5046';
        g.beginPath();
        g.ellipse(x + 88, 846, 58, 50, 0, 0, Math.PI * 2);
        for (const s of [-1, 1]) g.moveTo(x + 88 + s * 52, 828), g.lineTo(x + 88 + s * 50, 768), g.lineTo(x + 88 + s * 14, 800);
        g.fill();
        box(g, x + 42, 826, 42, 24, 8, '#101014');
        box(g, x + 92, 826, 42, 24, 8, '#101014');
        g.fillStyle = '#101014';
        g.fillRect(x + 80, 832, 16, 5);
        word(g, 'STAY COOL', x + 88, 916, 24, '#ffffff', 150);
      }
      g.restore();
    }
    word(g, 'ABC STORES', 790, 760, 82, '#ffffff', 440);
    word(g, 'Aloha', 790, 885, 92, '#ffffff', 420, `italic 700 92px Georgia, serif`);
  });
}

// ---------------------------------------------------------------- the ceiling

/** Slats a hand high, front to back, rising and falling in one long wave. */
function slats(w: number, d: number, top: number): THREE.BufferGeometry {
  const n = Math.floor((w - 0.8) / 0.33);
  const seg = 14;
  const [pos, nor, uv, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  const y = (x: number, z: number) => top - 0.52 + 0.3 * Math.sin(z * 0.62 + x * 0.3) + 0.09 * Math.sin(x * 0.8 - z * 0.24);
  const quad = (a: number[], b: number[], c: number[], e: number[], no: number[]) => {
    const k = pos.length / 3;
    pos.push(...a, ...b, ...c, ...e);
    for (let i = 0; i < 4; i++) nor.push(...no);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  const [t, h] = [0.028, 0.2];
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + 0.4 + (i * (w - 0.8)) / n;
    for (let s = 0; s < seg; s++) {
      const [z0, z1] = [-d / 2 + 0.3 + (s * (d - 0.6)) / seg, -d / 2 + 0.3 + ((s + 1) * (d - 0.6)) / seg];
      const [y0, y1] = [y(x, z0), y(x, z1)];
      quad([x - t, y0, z0], [x + t, y0, z0], [x + t, y1, z1], [x - t, y1, z1], [0, -1, 0]);
      quad([x + t, y0, z0], [x + t, y0 + h, z0], [x + t, y1 + h, z1], [x + t, y1, z1], [1, 0, 0]);
      quad([x - t, y1, z1], [x - t, y1 + h, z1], [x - t, y0 + h, z0], [x - t, y0, z0], [-1, 0, 0]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------- the store

export interface AbcStoreOptions {
  label: string;
  w: number;
  d: number;
  /** Its own shop windows towards the street, where no real front stands before it. */
  windows?: boolean;
  /** Black cabinets under a shining red ceiling, as at the Fashion Show. */
  red?: boolean;
}

/** The middle of the room at (x, z), the door in its front at local +z; `rotY` a quarter turn. */
export function abcStoreReal(b: WorldBuilder, x: number, z: number, rotY: number, o: AbcStoreOptions): void {
  const { w: W, d: D } = o;
  const H = 5.2;
  const [c, s] = [Math.round(Math.cos(rotY)), Math.round(Math.sin(rotY))];
  const P = (lx: number, lz: number): [number, number] => [x + lx * c + lz * s, z - lx * s + lz * c];
  const solid = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) => {
    const [a, e] = [P(x0, z0), P(x1, z1)];
    return b.collider(Math.min(a[0], e[0]), Math.max(a[0], e[0]), Math.min(a[1], e[1]), Math.max(a[1], e[1]), y0, y1, true);
  };
  const [L, R, B, F] = [-W / 2, W / 2, -D / 2, D / 2];
  const m = new Merger();

  const goodsPlain = new THREE.MeshStandardMaterial({ map: goodsPicture(), alphaTest: 0.5, roughness: 0.45, side: THREE.DoubleSide });
  goodsPlain.emissive.set(0x565656);
  goodsPlain.emissiveMap = goodsPlain.map;
  const goods = sightWindow(goodsPlain);
  const sheet = lettersPicture();
  const letters = new THREE.MeshStandardMaterial({ map: sheet, alphaTest: 0.4, roughness: 0.6, side: THREE.DoubleSide, emissive: 0x9a9a9a, emissiveMap: sheet });
  const dark = sightWindow(o.red ? mat(0x17161a, 0.35, 0.2) : mat(0x3c342d, 0.7));
  const board = sightWindow(o.red ? mat(0x232126, 0.4, 0.2) : mat(0x54483c, 0.65));
  const black = mat(0x131417, 0.5, 0.2);
  const steel = mat(0xa8acb4, 0.3, 0.8);
  const pale = mat(0xf0ebe0, 0.85);
  const rail = sightWindow(mat(0xf4f4f0, 0.5, 0, { emissive: 0x2a2a28 }));
  const lamp = basic(0xf6f4ec);
  const litBack = mat(0xf2f4f6, 0.6, 0, { emissive: 0x8c9096 });

  /** A row of goods `len` long and `h` high, standing on y, its face turned by `turn`. */
  const stock = (row: number, len: number, h: number, px: number, y: number, pz: number, turn: number, u0 = 0) => {
    const g = new THREE.PlaneGeometry(len, h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const [v0, v1] = [1 - (row + 1) / ROWS + 0.002, 1 - row / ROWS - 0.002];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (uv.getX(i) * len) / (8 * h), uv.getY(i) ? v1 : v0);
    m.at(goods, g, px, y + h / 2, pz, turn);
  };
  const spot = (r: Spot, w: number, h: number, px: number, y: number, pz: number, turn: number, part?: [number, number]) => {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const [i, n] = part ?? [0, 1];
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (r[0] + ((i + uv.getX(k)) * r[2]) / n) / SHEET, 1 - (r[1] + (1 - uv.getY(k)) * r[3]) / SHEET);
    m.at(letters, g, px, y, pz, turn);
  };

  // ---- the room
  const speckle = picture(256, 256, (g, w, h) => {
    const N = dice(5);
    g.fillStyle = o.red ? '#c4c0b8' : '#a9a49a';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = ['rgba(255,255,255,0.4)', 'rgba(60,56,50,0.35)', 'rgba(140,120,96,0.4)'][i % 3];
      g.fillRect(N() * w, N() * h, 1 + N() * 2.4, 1 + N() * 2);
    }
  });
  const ground = new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2);
  const gu = ground.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < gu.count; i++) gu.setXY(i, (gu.getX(i) * W) / 1.6, (gu.getY(i) * D) / 1.6);
  m.at(new THREE.MeshStandardMaterial({ map: speckle, roughness: 0.28, metalness: 0.05 }), ground, 0, 0.04, 0);
  const fluted = picture(256, 64, (g, w, h) => {
    for (let i = 0; i < 16; i++) {
      const q = g.createLinearGradient((i * w) / 16, 0, ((i + 1) * w) / 16, 0);
      q.addColorStop(0, '#3a2a1c');
      q.addColorStop(0.24, '#b08a62');
      q.addColorStop(0.7, '#9a7650');
      q.addColorStop(0.86, '#3a2a1c');
      g.fillStyle = q;
      g.fillRect((i * w) / 16, 0, w / 16 + 1, h);
    }
  });
  const flute = new THREE.MeshStandardMaterial({ map: fluted, roughness: 0.7, emissive: 0x2c241c, emissiveMap: fluted });
  const band = (len: number, y: number, h: number, px: number, pz: number, turn: number) => {
    const g = new THREE.PlaneGeometry(len, h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * len) / 1.5);
    m.at(flute, g, px, y + h / 2, pz, turn);
  };
  const wallMat = o.red ? mat(0x7c1018, 0.35, 0.1) : pale;
  for (const [px, pz, w, d] of [[0, B, W, 0.4], [L, 0, 0.4, D], [R, 0, 0.4, D]] as const) {
    m.box(wallMat, px, H / 2, pz, w, H, d);
    solid(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, 0, H);
  }
  if (!o.red) {
    band(W - 0.4, 2.72, 1.35, 0, B + 0.21, 0);
    band(D - 0.4, 2.72, 1.35, L + 0.21, 0, Math.PI / 2);
    band(D - 0.4, 2.72, 1.35, R - 0.21, 0, -Math.PI / 2);
  }
  m.box(black, 0, H + 0.15, 0, W + 0.4, 0.3, D + 0.4);
  solid(L, R, B, F, H, H + 0.3);
  if (o.red) {
    m.box(mat(0x8c0c18, 0.08, 0.35, { emissive: 0x2a0206 }), 0, H - 1.1, 0, W - 0.4, 0.05, D - 0.4);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) m.at(lamp, new THREE.CircleGeometry(0.13, 14).rotateX(Math.PI / 2), L + ((i + 0.5) * W) / 4, H - 1.135, B + ((j + 0.5) * D) / 4);
  } else {
    m.add(slats(W, D, H), mat(0xb08c62, 0.7, 0, { emissive: 0x2a2016 }));
    // rails of spotlights under the wave
    for (const t of [-0.24, 0.24]) {
      m.box(black, W * t, H - 1.12, 0, 0.05, 0.05, D - 2.4);
      for (let k = 0; k < 7; k++) {
        const pz = B + 1.8 + (k * (D - 3.6)) / 6;
        m.at(black, new THREE.CylinderGeometry(0.05, 0.065, 0.17, 10), W * t, H - 1.26, pz);
        m.at(lamp, new THREE.CircleGeometry(0.052, 10).rotateX(Math.PI / 2), W * t, H - 1.35, pz);
      }
    }
  }

  // ---- the front: a door four and a half yards wide between shop windows or shelved walls
  const side = W / 2 - 2;
  for (const q of [-1, 1]) {
    const mid = q * (2 + side / 2);
    if (o.windows) {
      m.box(black, mid, 0.22, F, side, 0.44, 0.24);
      const n = Math.round(side / 1.8);
      for (let i = 0; i <= n; i++) m.box(black, q * (2 + (i * side) / n), 1.9, F, 0.07, 3.4, 0.12);
      const glass = new THREE.MeshStandardMaterial({ color: 0xcfe4ee, transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false });
      m.at(glass, new THREE.PlaneGeometry(side, 3.1), mid, 2, F);
    } else m.box(pale, mid, H / 2, F, side, H, 0.24);
    solid(mid - side / 2, mid + side / 2, F - 0.12, F + 0.12, 0, H);
  }
  m.box(o.windows ? mat(0x2b2d33, 0.5, 0.3) : pale, 0, o.windows ? 4.4 : 4.15, F, o.windows ? W + 0.3 : 4, o.windows ? 1.6 : 2.1, 0.3);
  solid(-2, 2, F - 0.15, F + 0.15, 3.6, H);
  if (o.windows) {
    m.box(mat(0xd8a828, 0.35, 0.6), 0, 3.58, F + 0.1, W + 0.3, 0.09, 0.34);
    spot(S.abc, 5.4, 1.41, 0, 4.42, F + 0.17, 0);
    m.box(black, 0, 3.32, F, 4, 0.48, 0.12);
  }
  band(4, 3.35, 1.5, 0, F - 0.16, Math.PI);
  spot(S.aloha, 2.5, 0.6, 0, 4.1, F - 0.2, Math.PI);

  // ---- racks down the middle, both sides full
  const counterX = R - 3.2;
  const [z0, z1] = [B + 3.1, F - 5.5];
  const long = z1 - z0;
  const midZ = (z0 + z1) / 2;
  const kinds = [[NUTS, CHOC], [CHOC, CARDS], [CHIPS, NUTS], [GIFTS, CARDS], [CHOC, CHIPS], [CARDS, GIFTS], [NUTS, CHIPS]];
  const xs: number[] = [];
  for (let gx = L + 2.95; gx <= counterX - 4.4; gx += 2.7) xs.push(gx);
  xs.forEach((gx, i) => {
    m.box(dark, gx, 0.09, midZ, 0.92, 0.14, long + 0.6);
    m.box(dark, gx, 0.8, midZ, 0.05, 1.5, long);
    m.box(board, gx, 1.6, midZ, 0.92, 0.04, long + 0.06);
    for (const q of [-1, 1]) {
      const row = kinds[(i * 2 + (q > 0 ? 1 : 0)) % kinds.length];
      for (let k = 0; k < 5; k++) {
        const y = 0.18 + k * 0.285;
        m.box(board, gx + q * 0.24, y, midZ, 0.42, 0.02, long);
        m.box(rail, gx + q * 0.452, y + 0.005, midZ, 0.008, 0.035, long);
        const r = row[k % 2];
        stock(r, long, 0.245, gx + q * 0.41, y + 0.012, midZ, (q * Math.PI) / 2, k * 0.31 + i * 0.17);
        stock(r, long, 0.245, gx + q * 0.28, y + 0.012, midZ, (q * Math.PI) / 2, k * 0.31 + i * 0.17 + 0.03);
      }
      // the ends: chocolate towards the door, chips towards the back
      const ez = q > 0 ? z1 : z0;
      m.box(dark, gx, 0.8, ez + q * 0.02, 0.92, 1.56, 0.04);
      for (let k = 0; k < 5; k++) {
        const y = 0.18 + k * 0.285;
        m.box(board, gx, y, ez + q * 0.18, 0.88, 0.02, 0.3);
        m.box(rail, gx, y + 0.005, ez + q * 0.332, 0.88, 0.035, 0.008);
        stock(q > 0 ? (i % 2 ? GIFTS : CHOC) : CHIPS, 0.84, 0.245, gx, y + 0.012, ez + q * 0.29, q > 0 ? 0 : Math.PI, k * 0.2 + i * 0.4);
        stock(q > 0 ? (i % 2 ? GIFTS : CHOC) : CHIPS, 0.84, 0.245, gx, y + 0.012, ez + q * 0.17, q > 0 ? 0 : Math.PI, k * 0.2 + i * 0.4 + 0.05);
      }
    }
    solid(gx - 0.46, gx + 0.46, z0 - 0.34, z1 + 0.34, 0, 1.62).seeOver = 0.5;
  });

  // ---- the open cooler, the whole of the back
  const [cw, cz] = [W - 1, B + 0.75];
  m.box(black, 0, 0.17, cz, cw, 0.3, 1.1);
  m.box(litBack, 0, 1.3, B + 0.26, cw, 2, 0.06);
  m.box(black, 0, 2.45, cz - 0.1, cw, 0.36, 0.9);
  spot(S.cold, Math.min(7.4, cw - 1), 0.34, 0, 2.45, cz + 0.36, 0);
  for (let k = 0; k < 5; k++) {
    const y = 0.33 + k * 0.385;
    const deep = k ? 0.62 - k * 0.04 : 1.02;
    const front = B + 0.3 + deep;
    m.box(black, 0, y, B + 0.3 + deep / 2, cw - 0.1, 0.025, deep);
    m.box(rail, 0, y + 0.008, front, cw - 0.1, 0.045, 0.01);
    if (k) m.box(lamp, 0, y - 0.025, front - 0.05, cw - 0.16, 0.014, 0.03);
    const r = [CHIPS, CAN, CAN, LIQUOR, WINE][k];
    for (const back of [0, 0.15, 0.3]) stock(r, cw - 0.12, 0.31, 0, y + 0.014, front - 0.05 - back, 0, k * 0.23 + back * 0.4);
  }
  const bays = Math.round(cw / 2.6);
  for (let i = 0; i <= bays; i++) m.box(black, -cw / 2 + (i * cw) / bays, 1.3, cz - 0.08, 0.05, 2.1, 0.94);
  solid(-cw / 2, cw / 2, B, B + 1.32, 0, 2.7);
  // VIVA over it, and the city's name in lamps
  const vivaW = Math.min(4.6, W * 0.3);
  spot(S.viva, vivaW, vivaW * 0.316, L + 0.9 + vivaW / 2, 3.42, B + 0.3, 0);
  spot(S.city, W * 0.36, W * 0.0368, L + 1.7 + vivaW + W * 0.18, 3.36, B + 0.3, 0);

  // ---- shelves up the side walls
  const shelves = (q: 1 | -1, a: number, e: number, rows: number[], lit: boolean) => {
    const [wx, len, mz] = [q * (W / 2 - 0.22), e - a, (a + e) / 2];
    m.box(lit ? litBack : dark, wx - q * 0.02, 1.36, mz, 0.05, 2.6, len);
    m.box(dark, wx - q * 0.2, 2.68, mz, 0.46, 0.1, len + 0.08);
    m.box(dark, wx - q * 0.2, 0.09, mz, 0.46, 0.16, len);
    if (lit) m.box(lamp, wx - q * 0.38, 2.62, mz, 0.04, 0.02, len - 0.1);
    const n = Math.max(1, Math.round(len / 1.25));
    for (let i = 0; i <= n; i++) m.box(dark, wx - q * 0.2, 1.36, a + (i * len) / n, 0.44, 2.6, 0.045);
    rows.forEach((r, k) => {
      const y = 0.18 + k * 0.35;
      m.box(board, wx - q * 0.21, y, mz, 0.38, 0.022, len);
      m.box(rail, wx - q * 0.402, y + 0.006, mz, 0.008, 0.035, len);
      for (const back of [0, 0.14]) stock(r, len - 0.04, 0.29, wx - q * (0.36 - back), y + 0.013, mz, (-q * Math.PI) / 2, k * 0.27 + back * 0.3);
    });
    solid(Math.min(wx, wx - q * 0.46), Math.max(wx, wx - q * 0.46), a, e, 0, 2.75);
  };
  shelves(-1, B + 1.6, 0.4, [CHIPS, NUTS, NUTS, CHOC, NUTS, CHOC, GIFTS], false);
  shelves(1, B + 1.6, -4.1, [WINE, LIQUOR, LIQUOR, WINE, LIQUOR, LIQUOR, WINE], true);
  shelves(1, 4.9, F - 0.5, [WINE, WINE, WINE, LIQUOR, WINE, LIQUOR, LIQUOR], !o.red);
  shelves(-1, 0.6, F - 0.5, [GIFTS, GIFTS, GIFTS], false);
  // shirts over the gifts, hung a hand out from the wall, and caps on the shelf's top
  const hang = F - 1.1;
  for (let i = 0; 1.2 + i * 0.86 < hang; i++) spot(S.shirts, 0.76, 0.95, L + 0.46, 1.98, 1.2 + i * 0.86, Math.PI / 2, [i % 6, 6]);
  const caps = [0xe8408c, 0x17171b, 0xf2f0e8, 0x1c4fa8, 0xc8202c, 0x3ac878].map((k) => mat(k, 0.8));
  for (let i = 0; 1 + i * 0.44 < hang; i++) {
    const cz2 = 1 + i * 0.44;
    m.at(caps[i % 6], new THREE.SphereGeometry(0.115, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.95, 1), L + 0.5, 2.74, cz2);
    m.at(caps[(i * 5 + 2) % 6], new THREE.CylinderGeometry(0.1, 0.1, 0.012, 12).scale(1, 1, 0.9), L + 0.6, 2.745, cz2);
  }

  // ---- the checkout: two tills on a long grey counter, chocolate along its foot, cigarettes behind glass
  const [kz, kl] = [1.2, 5.5];
  m.box(mat(0x6c6a68, 0.7), counterX, 0.5, kz, 0.9, 0.96, kl);
  m.box(mat(0xf0eeea, 0.25), counterX, 1.02, kz, 1.04, 0.06, kl + 0.1);
  for (let k = 0; k < 3; k++) {
    m.box(board, counterX - 0.6, 0.16 + k * 0.27, kz, 0.28, 0.02, kl - 0.7);
    stock([CHIPS, CHOC, CARDS][k], kl - 0.74, 0.225, counterX - 0.68, 0.172 + k * 0.27, kz, -Math.PI / 2, k * 0.3);
  }
  for (const tz of [kz - 1.3, kz + 1.3]) {
    m.box(black, counterX + 0.1, 1.22, tz, 0.05, 0.3, 0.42);
    m.box(black, counterX + 0.1, 1.07, tz, 0.2, 0.03, 0.2);
    m.at(basic(0x7ab8e8), new THREE.PlaneGeometry(0.37, 0.25), counterX + 0.128, 1.23, tz, Math.PI / 2);
    m.box(black, counterX - 0.32, 1.12, tz + 0.35, 0.09, 0.14, 0.08);
    m.box(steel, counterX + 0.1, 1.08, tz - 0.5, 0.34, 0.06, 0.4);
  }
  stock(CARDS, 0.9, 0.22, counterX - 0.38, 1.05, kz, -Math.PI / 2, 0.5);
  solid(counterX - 0.74, counterX + 0.5, kz - kl / 2, kz + kl / 2, 0, 1.1);
  const wx = R - 0.22;
  m.box(black, wx - 0.12, 1.5, kz, 0.3, 2.3, kl + 0.4);
  for (let k = 0; k < 6; k++) {
    m.box(steel, wx - 0.3, 0.9 + k * 0.29, kz, 0.06, 0.012, kl);
    stock(PACKS, kl, 0.265, wx - 0.31, 0.91 + k * 0.29, kz, -Math.PI / 2, k * 0.21);
  }
  spot(S.id, 1.1, 0.5, wx - 0.3, 2.95, kz - 1.6, -Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const pz = 5.5 + i * 1.0;
    if (pz < F - 0.7) spot(S.posters, 0.78, 1.12, R - 0.24, 3.4, pz, -Math.PI / 2, [i, 3]);
  }
  solid(wx - 0.34, wx, kz - kl / 2 - 0.2, kz + kl / 2 + 0.2, 0, 2.7);

  // ---- hot musubi in its glass case, at the counter's far end
  const hz = kz - kl / 2 - 0.72;
  m.box(black, counterX, 0.5, hz, 0.94, 0.96, 1.1);
  m.box(black, counterX, 1.78, hz, 0.94, 0.12, 1.1);
  m.box(basic(0xffc070), counterX, 1.71, hz, 0.7, 0.02, 0.9);
  for (const q of [-1, 1]) for (const t of [-1, 1]) m.box(steel, counterX + q * 0.44, 1.35, hz + t * 0.52, 0.03, 0.75, 0.03);
  spot(S.more, 0.96, 0.1, counterX - 0.48, 1.78, hz, -Math.PI / 2);
  const [rice, spam, nori] = [mat(0xf6f2e6, 0.8), mat(0xc86a5c, 0.5), mat(0x18241c, 0.6)];
  for (let j = 0; j < 2; j++) {
    m.box(steel, counterX, 1.0 + j * 0.34, hz, 0.8, 0.02, 1);
    for (let i = 0; i < 5; i++)
      for (const q of [-0.2, 0.12]) {
        const [mx, my, mz] = [counterX + q, 1.01 + j * 0.34, hz - 0.4 + i * 0.2];
        m.box(rice, mx, my + 0.035, mz, 0.22, 0.06, 0.1);
        m.box(spam, mx, my + 0.08, mz, 0.21, 0.03, 0.095);
        m.box(nori, mx, my + 0.05, mz, 0.06, 0.1, 0.104);
      }
  }
  solid(counterX - 0.5, counterX + 0.5, hz - 0.56, hz + 0.56, 0, 1.85);

  // ---- by the door: the plates, the magnets, a stack of baskets
  const spin = (px: number, pz: number, draw: (a: number, px: number, pz: number, k: number) => void) => {
    m.at(black, new THREE.CylinderGeometry(0.3, 0.34, 0.06, 20), px, 0.07, pz);
    m.at(steel, new THREE.CylinderGeometry(0.03, 0.03, 1.95, 8), px, 1, pz);
    for (let a = 0; a < 4; a++) {
      const t = (a * Math.PI) / 2 + 0.4;
      draw(t, px + Math.sin(t) * 0.18, pz + Math.cos(t) * 0.18, a);
    }
    solid(px - 0.3, px + 0.3, pz - 0.3, pz + 0.3, 0, 1.9);
  };
  spin(-2.9, F - 1.7, (t, px, pz, a) => {
    m.box(black, px, 1.08, pz, 0.38, 1.72, 0.02, t);
    for (let k = 0; k < 8; k++) spot(S.plates, 0.36, 0.18, px + Math.sin(t) * 0.02, 0.33 + k * 0.21, pz + Math.cos(t) * 0.02, t, [(k + a * 3) % 8, 8]);
  });
  spin(-3.9, F - 2.5, (t, px, pz, a) => {
    m.box(board, px, 1.08, pz, 0.38, 1.72, 0.02, t);
    for (let k = 0; k < 7; k++) stock(CARDS, 0.36, 0.235, px + Math.sin(t) * 0.02, 0.24 + k * 0.24, pz + Math.cos(t) * 0.02, t, k * 0.13 + a * 0.2);
  });
  for (let k = 0; k < 7; k++) m.at(black, new THREE.CylinderGeometry(0.29, 0.23, 0.09, 4, 1, true).rotateY(Math.PI / 4).scale(1.25, 1, 0.85), 2.75, 0.12 + k * 0.095, F - 0.9);
  m.box(black, 2.75, 0.78, F - 0.9, 0.5, 0.02, 0.33);
  solid(2.45, 3.05, F - 1.15, F - 0.65, 0, 0.85);

  const root = new THREE.Group();
  root.name = 'interior:abc-real';
  root.position.set(x, 0, z);
  root.rotation.y = rotY;
  m.flush({ add: (mesh: THREE.Object3D) => root.add(mesh) } as unknown as WorldBuilder);
  b.add(root);

  // ---- light, the two at the tills, shoppers, and what can be done here
  for (const [lx, lz] of [[-W * 0.24, -D * 0.2], [W * 0.2, D * 0.08], [-W * 0.1, D * 0.33]]) b.light(0xfff0da, 9, 15, P(lx, lz)[0], 3.7, P(lx, lz)[1], 0.95);
  for (const [i, tz] of [kz - 1.3, kz + 1.3].entries()) {
    const clerk = buildHuman(i ? 11 : 3, 'tourist', 'none');
    const at = P(counterX + 1.0, tz);
    clerk.group.position.set(at[0], 0, at[1]);
    clerk.group.rotation.y = rotY - Math.PI / 2;
    b.scene.add(clerk.group);
  }
  const [doorX, doorZ] = P(0, F);
  const [outX, outZ] = P(0, F + 1);
  usableDoor(doorX, doorZ, outX - doorX, outZ - doorZ, 0, 1.5, 2.5);
  const shop = P(counterX - 1.5, kz);
  b.shopSpots.push({ kind: 'abc', position: new THREE.Vector3(shop[0], 0, shop[1]), radius: 2.8, label: o.label });
  const loose = P(counterX - 0.2, kz);
  b.pickup(loose[0], 1.3, loose[1], 4, `${o.label} Counter Loose Pack!`, false);
  const [a, e] = [P(L, B), P(R, F)];
  b.zone(o.label, Math.min(a[0], e[0]), Math.max(a[0], e[0]), Math.min(a[1], e[1]), Math.max(a[1], e[1]));
  b.staticMarkers.push({ x, z, color: '#5ab4ff', glyph: 'ABC', size: 2 });
  const aisle = (i: number): [number, number][] => [P(xs[i] + 1.35, z1 + 1.1), P(xs[i] + 1.35, z0 - 0.9)];
  b.crowd.tourists.push({ pts: aisle(0), prop: 'bag' }, { pts: [...aisle(xs.length - 1), P(counterX - 1.8, z0 - 0.9), P(counterX - 1.8, z1 + 1.1)], prop: 'none' });
  if (xs.length > 3) b.crowd.tourists.push({ pts: aisle(2), prop: 'yard-drink' });
}
