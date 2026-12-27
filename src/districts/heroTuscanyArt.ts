// What is painted for the Tuscany (heroTuscany.district.ts): its doors of wood and glass, the wood of the canopies' ceilings, the round-headed little windows,
// the window over the lobby in its stone arch, and the pages of the sign on Flamingo Road.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { pair, run } from './casinoKit.ts';
import { once } from './hallKit.ts';
import { lit } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { SANS, SCRIPT, SERIF, fill, type } from './placeKit.ts';

/** Four leaves of dark wood and glass, the hall of stone behind them. */
export const doorLeaves = (b: DistrictBuilder) => once(b, 'tuscany doors', () => lit(b, { ...pair(b, 512, 320, (g, dark) => {
  const wash = g.createLinearGradient(0, 0, 0, 320);
  wash.addColorStop(0, dark ? '#e8b874' : '#6a5238');
  wash.addColorStop(1, dark ? '#8a5230' : '#33241a');
  g.fillStyle = wash;
  g.fillRect(0, 0, 512, 320);
  for (const x of [60, 200, 330, 450]) {
    fill(g, dark ? '#ffe6b4' : '#c8b088', x, 70, 16, 22);
    fill(g, dark ? '#7a1c1c' : '#4a1818', x - 24, 200, 60, 48);
  }
  for (let i = 0; i <= 4; i++) fill(g, '#3a2415', i * 128 - 11, 0, 22, 320);
  for (const y of [0, 78, 290]) fill(g, '#3a2415', 0, y, 512, y === 290 ? 30 : 13);
  for (let i = 0; i < 4; i++) {
    fill(g, 'rgba(255,240,210,0.12)', i * 128 + 11, 91, 4, 199);
    fill(g, '#c9a45c', i * 128 + (i % 2 ? 16 : 106), 176, 7, 52);
    if (!dark) {
      g.fillStyle = 'rgba(200,220,232,0.2)';
      g.beginPath();
      g.moveTo(i * 128 + 12, 270);
      g.lineTo(i * 128 + 116, 130);
      g.lineTo(i * 128 + 116, 92);
      g.lineTo(i * 128 + 12, 210);
      g.fill();
    }
  }
}, false), roughness: 0.3 }, 0.1, 0.85));

/** Boards of honey-coloured wood with a lamp in every second one: overhead, four metres a picture. */
export const woodCeiling = (b: DistrictBuilder) => once(b, 'tuscany ceiling', () => lit(b, { ...pair(b, 256, 256, (g, dark) => {
  const r = run(23);
  for (let i = 0; i < 16; i++) {
    const c = [[168, 104, 52], [152, 92, 44], [180, 114, 60], [142, 84, 40]][Math.floor(r() * 4)];
    fill(g, `rgb(${c.map((v) => Math.round(v * (dark ? 0.72 : 1))).join(',')})`, i * 16, 0, 15, 256);
    fill(g, 'rgba(40,18,6,0.7)', i * 16 + 15, 0, 1, 256);
  }
  for (const [x, y] of [[64, 64], [192, 192]]) {
    const pool = g.createRadialGradient(x, y, 4, x, y, 100);
    pool.addColorStop(0, dark ? 'rgba(255,214,140,0.95)' : 'rgba(255,230,180,0.35)');
    pool.addColorStop(1, 'rgba(255,180,90,0)');
    g.fillStyle = pool;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#fff6e0';
    g.beginPath();
    g.arc(x, y, 7, 0, Math.PI * 2);
    g.fill();
  }
}), roughness: 0.7 }, 0.85, 1.1));

/** A round-headed window with its stone surround; the wall about it is left out. */
export const archWindow = (g: Ctx, w: number, h: number, night: boolean): void => {
  g.clearRect(0, 0, w, h);
  const shape = (inset: number, color: string): void => {
    const r = w / 2 - inset;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(inset, h - inset * 0.6);
    g.lineTo(inset, w / 2);
    g.arc(w / 2, w / 2, r, Math.PI, 0);
    g.lineTo(w - inset, h - inset * 0.6);
    g.fill();
  };
  shape(0, night ? '#6a5a40' : '#cdb68e');
  shape(w * 0.12, night ? '#ffcf86' : '#2c3136');
  fill(g, '#3a2818', w / 2 - 2, w * 0.12, 4, h);
  fill(g, '#3a2818', w * 0.12, h * 0.56, w * 0.76, 4);
};

/** Doors that are shut for good: planks, iron, and where to go instead. */
export const shutDoor = (line: string, sub: string) => (g: Ctx, w: number, h: number, night: boolean): void => {
  fill(g, night ? '#2c1c12' : '#5a3a24', 0, 0, w, h);
  for (let x = 0; x < w; x += w / 10) fill(g, 'rgba(0,0,0,0.4)', x, 0, 2, h);
  for (const y of [h * 0.14, h * 0.8]) fill(g, '#1a1410', 0, y, w, h * 0.04);
  fill(g, '#1a1410', w / 2 - 2, 0, 4, h);
  fill(g, night ? '#cdb98e' : '#efe5d0', w * 0.2, h * 0.32, w * 0.6, h * 0.3);
  type(g, line, w / 2, h * 0.42, w * 0.52, h * 0.1, { font: SERIF, color: '#7a1c1a' });
  type(g, sub, w / 2, h * 0.54, w * 0.54, h * 0.07, { font: SANS, color: '#3a2a1c' });
};

/** A page of the screen on Flamingo Road. */
export const page = (title: string, sub: string, back: string, ink: string, script = false) => (g: Ctx, w: number, h: number): void => {
  const wash = g.createLinearGradient(0, 0, w, h);
  wash.addColorStop(0, back);
  wash.addColorStop(1, '#140c0a');
  g.fillStyle = wash;
  g.fillRect(0, 0, w, h);
  const r = run(title.length * 131);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(255,220,160,${(0.05 + r() * 0.12).toFixed(3)})`;
    g.beginPath();
    g.arc(r() * w, r() * h, 2 + r() * h * 0.05, 0, Math.PI * 2);
    g.fill();
  }
  type(g, title, w / 2, h * 0.4, w * 0.9, h * 0.36, { font: script ? SCRIPT : SERIF, color: ink });
  type(g, sub, w / 2, h * 0.76, w * 0.88, h * 0.15, { font: SANS, color: '#ffffff' });
};
