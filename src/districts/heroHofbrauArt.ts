// The painted parts of the Hofbräuhaus (heroHofbrau.district.ts): its windows, the crown with the two letters, the blue lettering, the banners, the red tiles.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { look } from './roadsideKit.ts';
import type { Paint } from './roadsideKit.ts';

type Ctx = CanvasRenderingContext2D;
export const BLUE = '#23408e';
const rect = (g: Ctx, c: string, x: number, y: number, w: number, h: number): void => { g.fillStyle = c; g.fillRect(x, y, w, h); };

/** Glass with the sky in it by day and a lit room by night, in the shape on the path. */
function glass(g: Ctx, w: number, h: number, dark: boolean, room = '#ffc46a'): void {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? room : '#7d95a4');
  s.addColorStop(1, dark ? '#8a5a26' : '#33434e');
  g.fillStyle = s;
  g.fill();
}
/** An opening with a round head: `frame` the colour of its bars, `across` and `up` the panes; `half`: nothing below the round. */
const round = (frame: string, across: number, up: number, bar: number, half = false): Paint => (g, w, h, dark) => {
  const r = w / 2, foot = half ? r : h;
  const path = (d: number): void => {
    g.beginPath();
    g.moveTo(d, foot - d);
    g.lineTo(d, r);
    g.arc(r, r, r - d, Math.PI, 0);
    g.lineTo(w - d, foot - d);
    g.closePath();
  };
  path(0);
  g.fillStyle = dark ? '#5a5040' : '#f1ece2';
  g.fill();
  path(bar * 1.2);
  glass(g, w, h, dark);
  g.save();
  path(bar * 1.2);
  g.clip();
  const c = dark ? '#1a1208' : frame;
  for (let i = 1; i < across; i++) rect(g, c, (i * w) / across - bar / 2, half ? 0 : r * 0.9, bar, h);
  if (half) for (const a of [0.25, 0.5, 0.75]) { g.save(); g.translate(r, foot); g.rotate(-a * Math.PI); rect(g, c, 0, -bar / 2, r, bar); g.restore(); }
  else for (const a of [0.3, 0.5, 0.7]) { g.save(); g.translate(r, r); g.rotate(-a * Math.PI); rect(g, c, 0, -bar / 2, r, bar); g.restore(); }
  for (let j = 0; j < up; j++) rect(g, c, 0, (half ? foot : r) + ((j - (half ? 1 : 0)) * (h - r)) / up - bar / 2, w, bar);
  g.restore();
  path(bar * 0.8);
  g.lineWidth = bar * 1.5;
  g.strokeStyle = c;
  g.stroke();
};
export const narrow: Paint = round('#4c7a78', 2, 3, 4);
export const fan: Paint = round('#4c7a78', 3, 1, 5, true);
export const great: Paint = round('#6a1f1c', 4, 5, 6);
/** Panes in a straight frame. */
export const panes = (frame: string, across: number, up: number, bar = 4): Paint => (g, w, h, dark) => {
  rect(g, dark ? '#5a5040' : '#f1ece2', 0, 0, w, h);
  g.beginPath();
  g.rect(bar, bar, w - bar * 2, h - bar * 2);
  glass(g, w, h, dark);
  const c = dark ? '#1a1208' : frame;
  for (let i = 0; i <= across; i++) rect(g, c, bar + (i * (w - bar * 2)) / across - bar / 2, bar, bar, h - bar * 2);
  for (let j = 0; j <= up; j++) rect(g, c, bar, bar + (j * (h - bar * 2)) / up - bar / 2, w - bar * 2, bar);
};

/** The blue roundel: a gold ring, a crown and two white letters. */
export const roundel: Paint = (g, w, h, dark) => {
  const r = Math.min(w, h) / 2;
  const disc = (c: string, k: number): void => { g.fillStyle = c; g.beginPath(); g.arc(w / 2, h / 2, r * k, 0, Math.PI * 2); g.fill(); };
  disc(dark ? '#8a6a24' : '#d8b04a', 0.99);
  disc(dark ? '#16285e' : '#1d3780', 0.9);
  g.fillStyle = dark ? '#ffdf90' : '#e8c052';
  g.beginPath();
  const [cx, y, s] = [w / 2, h * 0.38, r * 0.36];
  g.moveTo(cx - s, y);
  for (const [u, v] of [[-1.15, -0.75], [-0.55, -0.4], [-0.35, -1.05], [0, -0.55], [0.35, -1.05], [0.55, -0.4], [1.15, -0.75], [1, 0]] as const) g.lineTo(cx + u * s, y + v * s);
  g.closePath();
  g.fill();
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `bold ${Math.round(r * 0.86)}px Georgia, "Times New Roman", serif`;
  g.fillText('HB', w / 2, h * 0.63, r * 1.3);
};

/** Letters standing on the wall, nothing behind them. */
export const words = (text: string, color: string, font = 'Georgia, "Times New Roman", serif', lit = '#6f94ff'): Paint => (g, w, h, dark) => {
  g.fillStyle = dark ? lit : color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `bold ${Math.round(h * 0.86)}px ${font}`;
  g.fillText(text, w / 2, h * 0.54, w * 0.98);
};
export const FRAKTUR = '"Old English Text MT", "Lucida Blackletter", "UnifrakturCook", Georgia, serif';
/** One letter under the other. */
export const down = (text: string, color: string): Paint => (g, w, h, dark) => {
  g.fillStyle = dark ? '#ff6a58' : color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const step = h / text.length;
  g.font = `bold ${Math.round(step * 0.92)}px Georgia, serif`;
  [...text].forEach((c, i) => g.fillText(c, w / 2, (i + 0.54) * step));
};
/** The lozenges of Bavaria. */
export function lozenges(g: Ctx, x: number, y: number, w: number, h: number, step: number, dark = false): void {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  rect(g, dark ? '#8a90a4' : '#f4f6fa', x, y, w, h);
  g.fillStyle = dark ? '#1c3a80' : '#3c7ed0';
  for (let j = -1; j * step < h + step; j++) for (let i = -1; i * step * 0.6 < w + step; i++) {
    const [cx, cy] = [x + (i + (j % 2 ? 0.5 : 0)) * step * 0.6, y + j * step * 0.5];
    g.beginPath();
    g.moveTo(cx, cy - step * 0.5);
    g.lineTo(cx + step * 0.3, cy);
    g.lineTo(cx, cy + step * 0.5);
    g.lineTo(cx - step * 0.3, cy);
    g.fill();
  }
  g.restore();
}
export const banner: Paint = (g, w, h, dark) => {
  lozenges(g, 0, 0, w, h, w * 0.6, dark);
  rect(g, dark ? '#16285e' : '#1d3780', 0, h * 0.36, w, h * 0.24);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `bold ${Math.round(w * 0.6)}px Georgia, serif`;
  g.fillText('HB', w / 2, h * 0.485, w * 0.86);
};
/** The changing board on Paradise Road. */
export const board: Paint = (g, w, h, dark) => {
  rect(g, '#14100c', 0, 0, w, h);
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#ffb040' : '#e8a030');
  s.addColorStop(1, dark ? '#c05a18' : '#a84c18');
  g.fillStyle = s;
  g.fillRect(6, 6, w - 12, h - 12);
  g.fillStyle = '#fff6dc';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 26px Georgia, serif';
  g.fillText('LIVE BAND', w / 2, h * 0.3, w * 0.8);
  g.font = 'bold 19px Georgia, serif';
  g.fillText('EVERY NIGHT', w / 2, h * 0.52, w * 0.8);
  g.fillText('PROST, LOU', w / 2, h * 0.74, w * 0.8);
};

/** Red clay tiles, two metres of them. */
export const tiles = (b: DistrictBuilder) => look(b, 'hofbrau tiles', 256, 256, (g, w, h, dark) => {
  rect(g, dark ? '#2a0f0a' : '#a8432c', 0, 0, w, h);
  const [across, up] = [10, 8];
  for (let j = 0; j < up; j++) for (let i = -1; i <= across; i++) {
    const [tw, th] = [w / across, h / up];
    const [x, y] = [(i + (j % 2) / 2) * tw, j * th];
    const k = ((i + across) % across) * 7 + j * 13;
    rect(g, dark ? ['#34130c', '#2c100a', '#3a160e'][k % 3] : ['#b04a30', '#a4402a', '#b85438', '#9c3c28'][k % 4], x + 1, y, tw - 2, th - 3);
    rect(g, dark ? 'rgba(0,0,0,0.4)' : 'rgba(50,12,6,0.45)', x, y + th - 4, tw, 4);
    rect(g, dark ? 'rgba(255,190,140,0.05)' : 'rgba(255,214,180,0.16)', x + 2, y, tw - 4, 3);
  }
}, { rough: 0.85, night: 0.5 });
/** Dressed stone, two metres by two. */
export const stone = (b: DistrictBuilder) => look(b, 'hofbrau stone', 128, 128, (g, w, h, dark) => {
  rect(g, dark ? '#3a342a' : '#bdb6a6', 0, 0, w, h);
  let q = 11; // (a real shuffle: two plain steps put the specks in a slanting row)
  const r = (n: number): number => { q = (q * 16807) % 2147483647; return Math.floor((q / 2147483647) * n); };
  for (let i = 0; i < 260; i++) rect(g, i % 2 ? 'rgba(60,52,40,0.12)' : 'rgba(255,255,255,0.12)', r(w), r(h), 4, 3);
  for (let j = 0; j < 4; j++) { rect(g, 'rgba(50,44,34,0.5)', 0, j * 32, w, 2); for (let i = 0; i < 2; i++) rect(g, 'rgba(50,44,34,0.5)', i * 64 + (j % 2) * 32, j * 32, 2, 32); }
}, { rough: 0.95, night: 0.5 });
