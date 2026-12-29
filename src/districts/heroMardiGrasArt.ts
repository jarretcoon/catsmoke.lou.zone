// The painted pictures of the Mardi Gras Hotel & Casino (heroMardiGras.district.ts): a bay of three floors with its doors and curtained windows, the iron
// rail, the lawn. By day and by night.
import type * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { disc, fill, type, SANS } from './placeKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { look, run } from './roadsideKit.ts';

/** Two bays, 8.2 metres by 9.1, three floors: a window with its curtain and a door each. `low`: the ground floor's colour, `high`: the boards above. */
export const rooms = (b: DistrictBuilder, name: string, low: [string, string], high: [string, string], door: string): THREE.MeshStandardMaterial => look(b, name, 512, 568, (g, w, h, dark) => {
  const r = run(name.length * 97 + 5);
  const m = w / 8.2;
  const floor = [h - 3.1 * m, h - 6.1 * m, 0];
  const tall = [3.1 * m, 3 * m, h - 6.1 * m];
  for (let f = 0; f < 3; f++) {
    const [y0, t] = [floor[f], tall[f]];
    const [day, night] = f ? high : low;
    fill(g, dark ? night : day, 0, y0, w, t);
    if (f) for (let x = 0; x < w; x += 9) fill(g, 'rgba(0,0,0,0.16)', x, y0, 2, t);
    for (let i = 0; i < 2; i++) {
      const x = i * (w / 2);
      const foot = y0 + t;
      const on = r() < 0.36;
      // the window: a white frame, cream curtains, the cooler under it
      fill(g, dark ? '#6a665c' : '#ece7d8', x + 0.5 * m, foot - 2.15 * m, 1.9 * m, 1.35 * m);
      fill(g, dark ? (on ? '#ffcf86' : '#151a22') : '#5e7079', x + 0.57 * m, foot - 2.08 * m, 1.76 * m, 1.21 * m);
      for (let q = 0; q < 9; q++) if (dark ? on : q < 4 || q > 5 - Math.round(r())) fill(g, dark ? (q % 2 ? 'rgba(255,226,170,0.5)' : 'rgba(150,90,40,0.35)') : q % 2 ? '#e6dcc0' : '#d3c7a6', x + (0.57 + q * 0.195) * m, foot - 2.08 * m, 0.18 * m, 1.21 * m);
      fill(g, dark ? '#6a665c' : '#ece7d8', x + 1.42 * m, foot - 2.15 * m, 0.06 * m, 1.35 * m);
      fill(g, dark ? '#3b3831' : '#c9c2ae', x + 0.95 * m, foot - 0.72 * m, 1 * m, 0.5 * m);
      for (let q = 0; q < 6; q++) fill(g, 'rgba(0,0,0,0.25)', x + 1 * m, foot - (0.68 - q * 0.075) * m, 0.9 * m, 1.5);
      // the door, its number, the lamp beside it
      fill(g, dark ? '#54503f' : '#e6dcc0', x + 2.72 * m, foot - 2.2 * m, 1.02 * m, 2.2 * m);
      fill(g, dark ? '#2a0f12' : door, x + 2.79 * m, foot - 2.13 * m, 0.88 * m, 2.13 * m);
      fill(g, '#caa64a', x + 3.55 * m, foot - 1.02 * m, 4, 8);
      type(g, `${f + 1}${String(10 + i * 2 + f * 3)}`, x + 3.23 * m, foot - 1.72 * m, 0.4 * m, 0.16 * m, { font: SANS, color: '#e9d9a8' });
      if (dark) {
        const halo = g.createRadialGradient(x + 3.9 * m, foot - 1.95 * m, 2, x + 3.9 * m, foot - 1.95 * m, 1.3 * m);
        halo.addColorStop(0, 'rgba(255,214,140,0.85)');
        halo.addColorStop(1, 'rgba(255,190,110,0)');
        g.fillStyle = halo;
        g.fillRect(x + 2.6 * m, foot - 3 * m, 2.6 * m, 2.6 * m);
      }
      disc(g, dark ? '#fff2cc' : '#f4ecd0', x + 3.9 * m, foot - 1.95 * m, 5);
    }
    fill(g, 'rgba(0,0,0,0.3)', 0, y0, w, 0.3 * m);
  }
}, { night: 0.8 });

/** Two bays of the galleries' iron rail: thin bars with a knot in every sixth. Clear between them. */
export const rail = (g: Ctx, w: number, h: number): void => {
  g.clearRect(0, 0, w, h);
  const iron = '#17181a';
  fill(g, iron, 0, 0, w, h * 0.09);
  fill(g, iron, 0, h * 0.86, w, h * 0.07);
  const n = 26;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    fill(g, iron, x - w / n / 5, 0, (w / n) * 0.42, h * 0.93);
    if (i % 6 === 3) for (const y of [0.3, 0.46, 0.62]) disc(g, iron, x, h * y, h * 0.085);
  }
};

/** Mown grass, four metres of it. */
export const lawn = (b: DistrictBuilder): THREE.MeshStandardMaterial => look(b, 'mg lawn', 256, 256, (g, w, h, dark) => {
  fill(g, dark ? '#0c140a' : '#5f8a3e', 0, 0, w, h);
  const r = run(41);
  for (let i = 0; i < 900; i++) fill(g, dark ? 'rgba(30,48,22,0.6)' : ['rgba(120,164,74,0.5)', 'rgba(62,98,40,0.5)', 'rgba(150,170,90,0.35)'][i % 3], r() * w, r() * h, 2, 5);
}, { night: 0.3 });
