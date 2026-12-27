// The painted things of Hilton Grand Vacations Club and Sky Las Vegas: the red oval on the towers' ends, the board by the drive, the lobby's glass, the white
// fin on Sky Plaza's corner, the drug store's windows. Painted twice, by day and after dark; no ground where nothing is painted. After photographs.
import { HEAVY, SANS, SCRIPT, SERIF, disc, fill, glass, type } from './placeKit.ts';
import type { Ctx, Paint } from './placeKit.ts';

/** The ring with the slanted H in it, in one colour. */
export function oval(g: Ctx, x: number, y: number, rx: number, ry: number, c: string): void {
  g.save();
  g.strokeStyle = c;
  g.lineWidth = ry * 0.17;
  g.beginPath();
  g.ellipse(x, y, rx - ry * 0.09, ry * 0.91, 0, 0, Math.PI * 2);
  g.stroke();
  // two uprights that swell and thin like a pen's, the bar a wave between them
  g.fillStyle = c;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(x + s * rx * 0.17 - rx * 0.09, y + ry * 0.56);
    g.quadraticCurveTo(x + s * rx * 0.17 - rx * 0.04, y, x + s * rx * 0.17 - rx * 0.05, y - ry * 0.56);
    g.lineTo(x + s * rx * 0.17 + rx * 0.1, y - ry * 0.56);
    g.quadraticCurveTo(x + s * rx * 0.17 + rx * 0.05, y, x + s * rx * 0.17 + rx * 0.06, y + ry * 0.56);
    g.closePath();
    g.fill();
  }
  g.lineWidth = ry * 0.13;
  g.beginPath();
  g.moveTo(x - rx * 0.56, y + ry * 0.3);
  g.bezierCurveTo(x - rx * 0.44, y - ry * 0.34, x - rx * 0.1, y + ry * 0.24, x + rx * 0.1, y - ry * 0.02);
  g.bezierCurveTo(x + rx * 0.3, y - ry * 0.26, x + rx * 0.48, y + ry * 0.2, x + rx * 0.56, y - ry * 0.3);
  g.stroke();
  g.restore();
}

/** The blue panel on the tan sign by the drive. */
export const hiltonBoard: Paint = (g, w, h, dark) => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, dark ? '#5f8fd6' : '#4c72ae');
  sky.addColorStop(1, dark ? '#2c57a6' : '#2f4f86');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = dark ? '#dfe9ff' : '#c9d4e6';
  g.lineWidth = h * 0.014;
  g.strokeRect(h * 0.03, h * 0.03, w - h * 0.06, h * 0.94);
  oval(g, w / 2, h * 0.22, h * 0.21, h * 0.15, '#ffffff');
  type(g, 'Hilton', w / 2, h * 0.52, w * 0.7, h * 0.27, { font: SERIF });
  type(g, 'Grand Vacations Club', w / 2, h * 0.73, w * 0.84, h * 0.15, { font: SERIF });
  type(g, 'ON THE BOULEVARD', w / 2, h * 0.88, w * 0.6, h * 0.075, { font: SANS });
};

/** The lobby behind its glass: the long desk under lamps, the doors in the middle. */
export const lobbyGlass = glass({ goods: 'counter', metres: 10.4, tall: 4.1, door: 0.5, room: '#ffd592', tint: '#6a5a48', frame: '#4b382c', panes: 6, paint: ['#6b4630', '#e8cfa0', '#9a7a52', '#d8b27a'] });
/** The name over the doors. */
export const hiltonLine: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#f3dcae' : '#f0dcbc', 0, 0, w, h);
  type(g, 'Hilton Grand Vacations Club', w / 2, h / 2, w * 0.94, h * 0.74, { font: SERIF, color: '#4a3526' });
};
/** The preview centre's: a frosted double door with a card on it, nobody's to push. */
export const previewDoor: Paint = (g, w, h, dark) => {
  fill(g, '#3b2c23', 0, 0, w, h);
  for (const [x, l] of [[0.03, 0.2], [0.26, 0.23], [0.51, 0.23], [0.77, 0.2]] as const) {
    const t = g.createLinearGradient(0, 0, 0, h);
    t.addColorStop(0, dark ? '#e8b877' : '#a59a8c');
    t.addColorStop(1, dark ? '#8f6a3e' : '#7f7468');
    g.fillStyle = t;
    g.fillRect(w * x, h * 0.05, w * l, h * 0.92);
  }
  for (const x of [0.46, 0.525]) fill(g, dark ? '#d8c090' : '#d8cdb8', w * x, h * 0.42, w * 0.014, h * 0.26);
  fill(g, '#f4efe4', w * 0.8, h * 0.36, w * 0.14, h * 0.2);
  type(g, 'BY', w * 0.87, h * 0.42, w * 0.11, h * 0.06, { color: '#3b2c23' });
  type(g, 'APPOINTMENT', w * 0.87, h * 0.49, w * 0.125, h * 0.05, { color: '#3b2c23' });
};
/** The stepped fan of cast stone between the windows of the foot, a deco sunrise. */
export const sunrise: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4a3527' : '#b98c6c', 0, 0, w, h);
  g.strokeStyle = dark ? '#7d5a3c' : '#8a6147';
  g.lineWidth = w * 0.022;
  for (let i = 1; i <= 5; i++) {
    g.beginPath();
    g.moveTo(w * 0.04, h * (0.16 * i));
    g.lineTo(w * 0.5, h * (0.16 * i + 0.16));
    g.lineTo(w * 0.96, h * (0.16 * i));
    g.stroke();
  }
  g.strokeRect(w * 0.03, h * 0.04, w * 0.94, h * 0.92);
};
/** One tall slot of the towers' lanterns: dark by day, gold after dark, brightest at its foot. */
export const slot: Paint = (g, w, h, dark) => {
  const t = g.createLinearGradient(0, 0, 0, h);
  t.addColorStop(0, dark ? '#a86a24' : '#4a4038');
  t.addColorStop(1, dark ? '#ffe0a0' : '#5a4c40');
  g.fillStyle = t;
  g.fillRect(0, 0, w, h);
};
/** The bronze diamond over the drive. */
export const diamond: Paint = (g, w, h, dark) => {
  for (const [r, c] of [[0.5, '#7a5a34'], [0.42, dark ? '#fff4d8' : '#e9dfc8'], [0.32, dark ? '#4d86d8' : '#3f69a6']] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(w * 0.5, h * (0.5 - r));
    g.lineTo(w * (0.5 + r), h * 0.5);
    g.lineTo(w * 0.5, h * (0.5 + r));
    g.lineTo(w * (0.5 - r), h * 0.5);
    g.closePath();
    g.fill();
  }
  oval(g, w * 0.5, h * 0.5, w * 0.17, h * 0.13, '#ffffff');
};

// ---- Sky Plaza

const CVS = '#cc0a1e';
/** The white fin on the glass corner: the house's name, the drug store's, and the way to the parking. */
export const plazaFin: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#e6eaee' : '#f3f3f1', 0, 0, w, h);
  g.fillStyle = dark ? 'rgba(90,100,112,0.35)' : 'rgba(120,124,130,0.35)';
  for (let i = 1; i < 14; i++) g.fillRect(0, (h * i) / 14, w, 1.5);
  type(g, 'Sky Plaza', w * 0.5, h * 0.09, w * 0.88, h * 0.1, { font: SCRIPT, color: dark ? '#1f66c8' : '#25589c' });
  type(g, 'CVS', w * 0.5, h * 0.235, w * 0.84, h * 0.13, { font: HEAVY, color: CVS });
  fill(g, CVS, w * 0.07, h * 0.31, w * 0.86, h * 0.04);
  type(g, 'pharmacy', w * 0.5, h * 0.33, w * 0.7, h * 0.036, { font: SANS });
  const y = h * 0.74;
  fill(g, dark ? '#1c3570' : '#1f2f5e', w * 0.05, y, w * 0.9, h * 0.23);
  type(g, 'Retail Plaza', w * 0.5, y + h * 0.05, w * 0.78, h * 0.045);
  type(g, 'Parking', w * 0.38, y + h * 0.1, w * 0.5, h * 0.045);
  type(g, 'Residents', w * 0.5, y + h * 0.155, w * 0.62, h * 0.04);
  type(g, 'Only', w * 0.38, y + h * 0.2, w * 0.3, h * 0.04);
  for (const [v, s] of [[0.1, -1], [0.2, 1]] as const) {
    const [ax, ay] = [w * 0.8, y + h * v];
    fill(g, '#ffffff', ax - w * 0.1, ay - h * 0.004, w * 0.2, h * 0.008);
    g.beginPath();
    g.moveTo(ax + s * w * 0.13, ay);
    g.lineTo(ax + s * w * 0.05, ay - h * 0.014);
    g.lineTo(ax + s * w * 0.05, ay + h * 0.014);
    g.closePath();
    g.fillStyle = '#ffffff';
    g.fill();
  }
};
export const cvsName: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#f4f4f2' : '#f7f6f3', 0, 0, w, h);
  type(g, 'CVS', w * 0.25, h * 0.52, w * 0.36, h * 0.72, { font: HEAVY, color: CVS });
  type(g, 'pharmacy', w * 0.7, h * 0.54, w * 0.48, h * 0.56, { font: SANS, color: CVS });
};
/** Over the door. */
export const cvsOpen: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#e01224' : CVS, 0, 0, w, h);
  type(g, 'OPEN  \u2022  COME ON IN', w * 0.5, h * 0.54, w * 0.9, h * 0.62, { font: HEAVY });
};
export const cvsGlass = (door?: number, metres = 11): Paint => glass({ goods: 'shelves', metres, tall: 4.2, door, room: '#f4f8ff', tint: '#7f8d96', frame: '#c9ccce', paint: ['#cc0a1e', '#ffffff', '#2f6ab8', '#e8c23a', '#3a9a5a', '#8a4ab0'] });
/** The big posters behind the corner's glass: a red heart, a sun, a bottle. Pictures, and none of them a door. */
export const poster = (n: number): Paint => (g, w, h, dark) => {
  const [a, c, t] = ([['#cc0a1e', '#8f0815', 'SNACKS'], ['#1f7fb8', '#0f4c7c', 'WATER'], ['#f0a51e', '#d0541a', 'SUNSCREEN'], ['#2f9a6a', '#17603f', 'SOUVENIRS']] as const)[n % 4];
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, a);
  s.addColorStop(1, c);
  g.fillStyle = s;
  g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.9;
  if (n % 4 === 2) {
    disc(g, '#fff2b0', w * 0.5, h * 0.36, w * 0.2);
    for (let i = 0; i < 12; i++) {
      const q = (i / 12) * Math.PI * 2;
      disc(g, '#fff2b0', w * 0.5 + Math.cos(q) * w * 0.29, h * 0.36 + Math.sin(q) * w * 0.29, w * 0.025);
    }
  } else if (n % 4 === 1) {
    fill(g, '#d8f0ff', w * 0.4, h * 0.22, w * 0.2, h * 0.4);
    fill(g, '#d8f0ff', w * 0.455, h * 0.15, w * 0.09, h * 0.08);
    fill(g, '#ffffff', w * 0.4, h * 0.36, w * 0.2, h * 0.12);
  } else {
    for (const [x, y, k] of [[0.34, 0.42, 0.2], [0.56, 0.34, 0.26], [0.72, 0.46, 0.16]] as const) fill(g, k > 0.2 ? '#fff4d6' : '#ffd24a', w * (x - k / 2), h * (y - k / 2), w * k, h * k * 0.8);
  }
  g.globalAlpha = 1;
  type(g, t, w * 0.5, h * 0.78, w * 0.8, h * 0.12, { font: HEAVY });
  if (dark) {
    g.save();
    g.globalCompositeOperation = 'source-atop';
    fill(g, 'rgba(0,0,0,0.3)', 0, 0, w, h);
    g.restore();
  }
};
/** The tower's own door: frosted, a key pad beside it, and what it says on the glass. */
export const residentsDoor: Paint = (g, w, h, dark) => {
  fill(g, '#b9bec2', 0, 0, w, h);
  for (const x of [0.05, 0.515]) {
    fill(g, dark ? '#c9d8de' : '#8ea6ae', w * x, h * 0.04, w * 0.435, h * 0.9);
    fill(g, dark ? '#e6eff2' : '#a9bcc2', w * x, h * 0.04, w * 0.435, h * 0.3);
  }
  for (const x of [0.455, 0.53]) fill(g, '#eef0f1', w * x, h * 0.46, w * 0.018, h * 0.22);
  type(g, 'SKY', w * 0.5, h * 0.19, w * 0.5, h * 0.11, { font: SANS, color: '#1f5a86' });
  type(g, 'RESIDENTS ONLY', w * 0.5, h * 0.33, w * 0.8, h * 0.055, { font: SANS, color: '#1f3a4c' });
};
