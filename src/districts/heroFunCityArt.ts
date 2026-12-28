// What is painted on the Chapel of the Bells, the old motel behind it and the gun club (heroFunCity.district.ts), after photographs.
import type * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { path } from './boneyardPens.ts';
import type { Ctx } from './heroParisKit.ts';
import { HEAVY, NARROW, SANS, SCRIPT, SERIF, disc, fill, type } from './placeKit.ts';
import { look, run } from './roadsideKit.ts';
import type { Paint } from './roadsideKit.ts';

/** Rough white plaster, eight metres of it, brushed in arcs. */
export const roughWhite = (b: DistrictBuilder): THREE.MeshStandardMaterial => look(b, 'bells plaster', 384, 384, (g, w, h, dark) => {
  fill(g, dark ? '#544b42' : '#ebe6dc', 0, 0, w, h);
  const r = run(51);
  g.lineWidth = 3;
  for (let i = 0; i < 520; i++) {
    g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(110,96,80,0.13)';
    g.beginPath();
    const [x, y, a] = [r() * w, r() * h, r() * 6];
    g.arc(x, y, 6 + r() * 9, a, a + 1.6);
    g.stroke();
  }
  const s = g.createLinearGradient(0, h, 0, 0);
  s.addColorStop(0, dark ? 'rgba(255,200,130,0.4)' : 'rgba(90,76,60,0.14)');
  s.addColorStop(0.5, 'rgba(0,0,0,0)');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
}, { night: 0.75 });

/** The rooms of the old motel, two bays: a red door, a window with its curtain and its cooler. */
export const roomWall = (b: DistrictBuilder, floors: readonly number[], eaves: number): THREE.MeshStandardMaterial => look(b, 'fun city rooms', 512, Math.round((512 / 8.4) * eaves), (g, w, h, dark) => {
  const m = w / 8.4;
  const r = run(401);
  fill(g, dark ? '#4a4139' : '#eee8dc', 0, 0, w, h);
  floors.forEach((y0) => {
    const foot = h - y0 * m;
    for (let i = 0; i < 2; i++) {
      const [x, on] = [i * (w / 2), r() < 0.5];
      fill(g, dark ? '#2a0e10' : '#b8242c', x + 0.4 * m, foot - 2.1 * m, 0.95 * m, 2.1 * m);
      fill(g, dark ? '#3c1416' : '#9c1c24', x + 0.52 * m, foot - 1.95 * m, 0.71 * m, 0.8 * m);
      disc(g, '#d8c070', x + 1.22 * m, foot - 1 * m, 4);
      fill(g, dark ? '#2a2622' : '#c8c2b4', x + 1.75 * m, foot - 2.05 * m, 1.9 * m, 1.35 * m);
      fill(g, dark ? (on ? '#ffcb80' : '#151a20') : '#5b6b70', x + 1.83 * m, foot - 1.97 * m, 1.74 * m, 1.19 * m);
      for (let q = 0; q < 8; q++) if (q < 3 || q > 4) fill(g, dark ? (on ? 'rgba(230,150,80,0.5)' : '#1f2328') : q % 2 ? '#d8cdb8' : '#c9bca2', x + (1.83 + q * 0.2175) * m, foot - 1.97 * m, 0.21 * m, 1.19 * m);
      fill(g, dark ? '#2e2b27' : '#b4aea0', x + 2.15 * m, foot - 0.66 * m, 1.05 * m, 0.48 * m);
      if (dark) {
        const [lx, ly] = [x + 1.52 * m, foot - 2.2 * m];
        const s = g.createRadialGradient(lx, ly, 2, lx, ly, 1.4 * m);
        s.addColorStop(0, 'rgba(255,214,140,0.85)');
        s.addColorStop(1, 'rgba(255,190,110,0)');
        g.fillStyle = s;
        g.fillRect(lx - 1.4 * m, ly - 0.6 * m, 2.8 * m, 2.6 * m);
        disc(g, '#fff0c4', lx, ly, 5);
      }
    }
  });
}, { night: 0.8 });

/** Two bays of a white rail with crossed bars, clear between them. */
export const crossed = (g: Ctx, w: number, h: number): void => {
  g.clearRect(0, 0, w, h);
  const c = '#e9e4da';
  for (const y of [0, 0.88]) fill(g, c, 0, h * y, w, h * 0.09);
  for (let i = 0; i < 26; i++) fill(g, c, ((i + 0.5) * w) / 26 - 2.5, 0, 5, h * 0.95);
};

/** The office's windows under the skirt, four metres: painted panes, posters of brides in them. */
export const shopGlass = (b: DistrictBuilder): THREE.MeshStandardMaterial => look(b, 'bells windows', 512, 352, (g, w, h, dark) => {
  fill(g, dark ? '#4e453c' : '#e4dccd', 0, 0, w, h);
  for (let i = 0; i < 3; i++) {
    const [x, y, ww, hh] = [w * (0.03 + i * 0.327), h * 0.08, w * 0.287, h * 0.8];
    const s = g.createLinearGradient(0, y, 0, y + hh);
    s.addColorStop(0, dark ? '#deb67a' : '#33454c');
    s.addColorStop(1, dark ? '#84582e' : '#6f8286');
    g.fillStyle = s;
    g.fillRect(x, y, ww, hh);
    // a dress on a stand in every window
    const cx = x + ww * 0.5;
    g.fillStyle = dark ? '#dccba8' : '#f4f1ec';
    path(g, `M ${cx - ww * 0.07} ${y + hh * 0.26} L ${cx + ww * 0.07} ${y + hh * 0.26} L ${cx + ww * 0.05} ${y + hh * 0.46} L ${cx + ww * 0.24} ${y + hh * 0.94} L ${cx - ww * 0.24} ${y + hh * 0.94} L ${cx - ww * 0.05} ${y + hh * 0.46} Z`);
    g.fill();
    fill(g, '#8a6a4a', cx - 2, y + hh * 0.12, 4, hh * 0.14);
    fill(g, dark ? '#2a231c' : '#8a8274', x + ww * 0.49, y, 3, hh * 0.1);
  }
}, { night: 0.85 });

/** An upstairs window with a round head. */
export const archWindow: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const arch = (x: number, y: number, ww: number, hh: number): void => {
    g.beginPath();
    g.moveTo(x, y + hh);
    g.lineTo(x, y + ww / 2);
    g.arc(x + ww / 2, y + ww / 2, ww / 2, Math.PI, 0);
    g.lineTo(x + ww, y + hh);
    g.closePath();
    g.fill();
  };
  g.fillStyle = dark ? '#8a7c6c' : '#fbf9f4';
  arch(1, 1, w - 2, h - 2);
  g.fillStyle = dark ? '#e8b46a' : '#a8b4b8';
  arch(w * 0.13, w * 0.13, w * 0.74, h - w * 0.26);
  g.fillStyle = dark ? '#8a7c6c' : '#fbf9f4';
  for (const x of [0.36, 0.6]) g.fillRect(w * x, w * 0.13, w * 0.035, h - w * 0.26);
  for (let i = 0; i < 5; i++) g.fillRect(w * 0.13, h * (0.3 + i * 0.135), w * 0.74, 3);
};

/** Two bells and a bow, in a box of 200 by 120. */
const bells = (g: Ctx, x: number, y: number, w: number, dark: boolean, bow = '#f0a8c8'): void => {
  g.save();
  g.translate(x, y);
  g.scale(w / 200, w / 200);
  for (const s of [-1, 1]) {
    g.save();
    g.translate(100 + s * 34, 60);
    g.rotate(s * -0.32);
    const m = g.createLinearGradient(-34, 0, 34, 0);
    m.addColorStop(0, dark ? '#d89a20' : '#d89c1c');
    m.addColorStop(0.45, dark ? '#fff0a0' : '#ffe680');
    m.addColorStop(1, dark ? '#c07c10' : '#b87c10');
    g.fillStyle = m;
    path(g, 'M 0 -36 C 22 -34 20 0 30 22 Q 34 30 40 34 L -40 34 Q -34 30 -30 22 C -20 0 -22 -34 0 -36 Z');
    g.fill();
    disc(g, '#a06a10', 0, 39, 7);
    g.restore();
  }
  g.fillStyle = bow;
  path(g, 'M 100 22 C 70 -8 40 2 46 20 C 50 34 82 32 100 24 C 118 32 150 34 154 20 C 160 2 130 -8 100 22 Z');
  g.fill();
  disc(g, bow, 100, 22, 8);
  g.restore();
};

/** Over the chapel's door: the bells, the blue ribbon with the name on it, `WEDDINGS`. Clear round them. */
export const ribbon: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  bells(g, w * 0.28, h * 0.02, w * 0.44, dark, '#fff4d0');
  const [cx, cy, r0, r1] = [w / 2, h * 1.18, h * 0.62, h * 0.86];
  g.fillStyle = dark ? '#4a9af0' : '#2f86d8';
  g.beginPath();
  g.arc(cx, cy, r1, Math.PI * 1.17, Math.PI * 1.83);
  g.arc(cx, cy, r0, Math.PI * 1.83, Math.PI * 1.17, true);
  g.closePath();
  g.fill();
  const round = (text: string, r: number, px: number, font: string, color: string, a0: number, a1: number): void => {
    const c = [...text];
    g.font = font.replace(/[\d.]+px/, `${px}px`);
    const ws = c.map((q) => g.measureText(q).width);
    const all = ws.reduce((s, q) => s + q, 0);
    let a = (a0 + a1) / 2 - all / r / 2;
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    c.forEach((q, i) => {
      a += ws[i] / r / 2;
      g.save();
      g.translate(cx + Math.sin(a) * r, cy - Math.cos(a) * r);
      g.rotate(a);
      g.fillText(q, 0, 0);
      g.restore();
      a += ws[i] / r / 2;
    });
  };
  round('WORLD FAMOUS', r1 + h * 0.055, h * 0.085, SANS, dark ? '#ffd860' : '#c8901c', 0, 0);
  round('Chapel of the Bells', (r0 + r1) / 2, h * 0.17, SCRIPT, '#ffffff', 0, 0);
  fill(g, dark ? '#4a9af0' : '#2f86d8', w * 0.3, h * 0.86, w * 0.4, h * 0.13);
  type(g, 'WEDDINGS', w / 2, h * 0.925, w * 0.36, h * 0.1, { font: SANS, color: '#ffffff' });
};

/** The chapel's doors: dark glass with white bars, a wreath on either leaf. */
export const chapelDoor: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#d8c8a8' : '#fbf8f0', 0, 0, w, h);
  for (const i of [0, 1]) {
    const x = w * (0.06 + i * 0.455);
    fill(g, dark ? '#ffcf8a' : '#3e4a4e', x, h * 0.05, w * 0.425, h * 0.93);
    for (const q of [0.33, 0.64]) fill(g, dark ? '#d8c8a8' : '#fbf8f0', x + w * 0.425 * q, h * 0.05, 4, h * 0.93);
    for (const q of [0.22, 0.42, 0.62, 0.8]) fill(g, dark ? '#d8c8a8' : '#fbf8f0', x, h * q, w * 0.425, 4);
    for (let k = 0; k < 14; k++) disc(g, k % 3 ? '#4a7a34' : '#e8a0b8', x + w * 0.2125 + Math.cos(k * 0.449) * w * 0.1, h * 0.34 + Math.sin(k * 0.449) * w * 0.1, w * 0.035);
  }
};

/** The lilac sign: the bells on its hat, the name, the way to a licence. Three pieces. */
export const hat: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#8a7ad0' : '#8f86cc', 0, 0, w, h);
  fill(g, dark ? '#a89ae8' : '#a89fe0', 0, 0, w, h * 0.07);
  bells(g, w * 0.3, h * 0.12, w * 0.4, dark);
  g.strokeStyle = '#f0b8cc';
  g.lineWidth = h * 0.09;
  path(g, `M ${w * 0.04} ${h * 0.34} C ${w * 0.14} ${h * 0.2} ${w * 0.2} ${h * 0.62} ${w * 0.4} ${h * 0.38} M ${w * 0.96} ${h * 0.34} C ${w * 0.86} ${h * 0.2} ${w * 0.8} ${h * 0.62} ${w * 0.6} ${h * 0.38}`);
  g.stroke();
};
export const name: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#9486dc' : '#8f86cc', 0, 0, w, h);
  fill(g, dark ? '#b4abc4' : '#f1eff6', w * 0.03, h * 0.05, w * 0.94, h * 0.89);
  type(g, 'World Famous', w * 0.5, h * 0.14, w * 0.44, h * 0.12, { font: SCRIPT, color: '#5a3a8a' });
  type(g, 'Chapel', w * 0.42, h * 0.36, w * 0.66, h * 0.32, { font: SCRIPT, color: '#1c2a7a' });
  type(g, 'of the', w * 0.24, h * 0.58, w * 0.24, h * 0.16, { font: SCRIPT, color: '#8a2a6a' });
  type(g, 'Bells', w * 0.62, h * 0.67, w * 0.56, h * 0.34, { font: SCRIPT, color: '#1c2a7a' });
  type(g, 'Since 1957', w * 0.5, h * 0.88, w * 0.3, h * 0.08, { font: SERIF, color: '#5a3a8a' });
};
export const foot: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#7a6ad0' : '#7f76c8', 0, 0, w, h);
  type(g, 'LICENSE SERVICES', w / 2, h * 0.3, w * 0.7, h * 0.26, { font: SANS, color: '#ffffff' });
  type(g, 'WALK-INS WELCOME', w / 2, h * 0.68, w * 0.86, h * 0.36, { font: SANS, color: '#ffffff' });
};
export const weddings: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#5a1c4a' : '#4a1a40', 0, 0, w, h);
  type(g, 'WEDDINGS', w / 2, h * 0.52, w * 0.8, h * 0.7, { font: SANS, color: '#f0c8dc' });
};

// ---------------------------------------------------------------- the gun club

const word = (g: Ctx, x: number, y: number, w: number, dark: boolean): void => {
  // Str(i)p, the i a red cat's claw mark, GUN over CLUB
  type(g, 'Str', x + w * 0.2, y, w * 0.38, w * 0.27, { font: HEAVY, color: dark ? '#ffffff' : '#f2f2f0' });
  for (const [dx, s] of [[0.415, 1], [0.445, 0.86], [0.475, 0.94]]) fill(g, '#e8262c', x + w * dx, y - w * 0.12 * s, w * 0.016, w * 0.25 * s);
  type(g, 'p', x + w * 0.575, y, w * 0.16, w * 0.27, { font: HEAVY, color: dark ? '#ffffff' : '#f2f2f0' });
  type(g, 'GUN', x + w * 0.83, y - w * 0.055, w * 0.3, w * 0.12, { font: HEAVY, color: '#e8262c' });
  type(g, 'CLUB', x + w * 0.83, y + w * 0.062, w * 0.3, w * 0.12, { font: HEAVY, color: '#e8262c' });
  for (let i = 0; i < 16; i++) {
    const q = x + w * (0.02 + i * 0.061);
    g.fillStyle = dark ? '#ffffff' : '#e4e4e2';
    g.beginPath();
    g.moveTo(q, y + w * 0.15);
    g.lineTo(q + w * 0.03, y + w * 0.15);
    g.lineTo(q + w * 0.045, y + w * 0.17);
    g.lineTo(q + w * 0.03, y + w * 0.19);
    g.lineTo(q, y + w * 0.19);
    g.lineTo(q + w * 0.015, y + w * 0.17);
    g.fill();
  }
};

/** The billboard: black, the club's name, what it promises. */
export const billboard: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#0c0c10' : '#15151a', 0, 0, w, h);
  const s = g.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.45, w * 0.4);
  s.addColorStop(0, 'rgba(120,120,136,0.35)');
  s.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  word(g, w * 0.06, h * 0.4, w * 0.27, dark);
  // a paper target with a very good group, and one paw print
  const [x, y] = [w * 0.485, h * 0.42];
  for (const [r, c] of [[0.3, '#f0ece0'], [0.24, '#1c1c20'], [0.18, '#f0ece0'], [0.12, '#1c1c20'], [0.055, '#e8262c']] as const) disc(g, c, x, y, h * r);
  for (const [a, d] of [[0.4, 0.05], [2.2, 0.07], [3.9, 0.06], [5.1, 0.08], [1.3, 0.1]]) disc(g, '#ffd860', x + Math.cos(a) * h * d, y + Math.sin(a) * h * d, 4);
  type(g, 'WHERE THRILL', w * 0.78, h * 0.32, w * 0.34, h * 0.17, { font: SANS, color: '#ffffff' });
  type(g, 'MEETS LUXURY.', w * 0.78, h * 0.52, w * 0.36, h * 0.17, { font: SANS, color: '#ffffff' });
  type(g, '2235 S. LAS VEGAS BLVD.   |   SHOOTING RANGE   |   CATS WATCH FOR FREE', w * 0.5, h * 0.87, w * 0.88, h * 0.09, { font: SANS, color: dark ? '#ff6a5a' : '#e8483c' });
};

/** Corrugated steel, four metres: a rib every foot. */
export const ribs = (b: DistrictBuilder, name2: string, day: readonly [string, string, string], night: readonly [string, string, string], wash: string): THREE.MeshStandardMaterial => look(b, name2, 256, 256, (g, w, h, dark) => {
  const c = dark ? night : day;
  const n = 14;
  for (let i = 0; i < n; i++) {
    const x = (i * w) / n;
    fill(g, c[0], x, 0, w / n + 1, h);
    fill(g, c[1], x + (w / n) * 0.55, 0, (w / n) * 0.3, h);
    fill(g, c[2], x + (w / n) * 0.85, 0, (w / n) * 0.15 + 1, h);
  }
  if (dark) {
    const s = g.createRadialGradient(w / 2, h * 0.1, 4, w / 2, h * 0.1, h * 0.8);
    s.addColorStop(0, wash);
    s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
  }
}, { rough: 0.55, night: 0.7, metal: 0.15 });

/** The tower's logo, its tall words, the target under them. */
export const logo: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#0c0c10' : '#17171c', 0, 0, w, h);
  word(g, w * 0.06, h * 0.46, w * 0.88, dark);
};
export const tall: Paint = (g, w, h, dark) => {
  g.clearRect(0, 0, w, h);
  const ink = dark ? '#ffffff' : '#e8ecee';
  type(g, 'SHOOTING', w * 0.28, h * 0.38, h * 0.74, w * 0.48, { font: HEAVY, color: ink, turn: -Math.PI / 2 });
  type(g, 'RANGE', w * 0.74, h * 0.5, h * 0.5, w * 0.48, { font: HEAVY, color: ink, turn: -Math.PI / 2 });
  const [x, y, r] = [w * 0.5, h * 0.89, h * 0.085];
  g.strokeStyle = ink;
  g.lineWidth = 6;
  for (const q of [1, 0.62]) {
    g.beginPath();
    g.arc(x, y, r * q, 0, Math.PI * 2);
    g.stroke();
  }
  fill(g, ink, x - r * 1.15, y - 2, r * 2.3, 4);
  fill(g, ink, x - 2, y - r * 1.15, 4, r * 2.3);
};
export const clubDoor: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#5a1014' : '#a81c22', 0, 0, w, h);
  for (const i of [0, 1]) {
    fill(g, dark ? '#ffd8a0' : '#2c3236', w * (0.09 + i * 0.44), h * 0.12, w * 0.38, h * 0.76);
    fill(g, '#d8d8d4', w * (i ? 0.55 : 0.42), h * 0.4, w * 0.03, h * 0.26);
  }
  fill(g, dark ? '#2a0a0c' : '#7a1418', w * 0.49, 0, w * 0.02, h);
};
export const roller: Paint = (g, w, h, dark) => {
  for (let i = 0; i < 22; i++) {
    fill(g, dark ? '#4a0f12' : '#c0242a', 0, (i * h) / 22, w, h / 22);
    fill(g, dark ? '#300a0c' : '#961a20', 0, ((i + 0.78) * h) / 22, w, h / 80);
  }
};
export const openSign: Paint = (g, w, h, dark) => {
  fill(g, '#1a1a1e', 0, 0, w, h);
  g.strokeStyle = dark ? '#ff5040' : '#d83028';
  g.lineWidth = h * 0.06;
  g.strokeRect(h * 0.1, h * 0.1, w - h * 0.2, h * 0.8);
  type(g, 'OPEN', w / 2, h * 0.52, w * 0.74, h * 0.56, { font: NARROW, color: dark ? '#ff6a54' : '#e84034' });
};
