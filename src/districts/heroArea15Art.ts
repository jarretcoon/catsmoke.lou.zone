// The painted pictures of AREA15 (heroArea15.district.ts): its dark panels with a small lamp over each, the plain white of the portal, a wall of stones in
// wire, the yard's paving, rust, and the coats of the things that stand there. Each is painted by day and by night.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { TALL } from './heroArea15Plan.ts';
import { once } from './hallKit.ts';
import { lit, picture } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { disc, fill } from './placeKit.ts';

const pair = (b: DistrictBuilder, w: number, h: number, paint: (g: Ctx, dark: boolean) => void): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } => {
  const [map, emissiveMap] = [false, true].map((d) => picture(b, w, h, (g) => paint(g, d)));
  return { map, emissiveMap };
};

/** One panel's width of wall, by its whole height: slate, joints, a lamp near the top that lights the wall below it at night. */
export const PANEL = 7.11;
export const slate = (b: DistrictBuilder) => once(b, 'area15 slate', () => lit(b, { ...pair(b, 256, 448, (g, dark) => {
  fill(g, dark ? '#0d1012' : '#41484e', 0, 0, 256, 448);
  if (!dark) for (let i = 0; i < 500; i++) fill(g, i % 2 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.03)', (i * 71) % 256, (i * 113) % 448, 9, 3);
  const px = 448 / TALL;
  if (dark) {
    const cone = g.createRadialGradient(128, 34, 2, 128, 90, 190);
    cone.addColorStop(0, 'rgba(255,214,140,1)');
    cone.addColorStop(0.16, 'rgba(255,190,110,0.62)');
    cone.addColorStop(0.55, 'rgba(210,140,80,0.16)');
    cone.addColorStop(1, 'rgba(180,120,70,0)');
    g.fillStyle = cone;
    g.beginPath();
    g.moveTo(120, 30);
    g.lineTo(8, 448);
    g.lineTo(248, 448);
    g.lineTo(136, 30);
    g.fill();
  }
  for (const y of [0, 4.1, 8.1]) fill(g, dark ? 'rgba(0,0,0,0.5)' : 'rgba(18,22,25,0.55)', 0, y * px, 256, 2.5);
  fill(g, dark ? 'rgba(0,0,0,0.5)' : 'rgba(18,22,25,0.55)', 0, 0, 2.5, 448);
  fill(g, dark ? '#fff0c8' : '#202427', 122, 24, 12, 14);
  fill(g, dark ? '#050607' : '#24292d', 0, 442, 256, 6);
}), roughness: 0.82, metalness: 0.1 }, 0, 1));

/** The portal's plaster, eight metres a picture: pale, big joints; lit from below at night. */
export const portal = (b: DistrictBuilder) => once(b, 'area15 portal', () => lit(b, { ...pair(b, 256, 256, (g, dark) => {
  fill(g, dark ? '#7c7a80' : '#dfe3e6', 0, 0, 256, 256);
  for (const y of [40, 168]) fill(g, dark ? '#4c4a50' : '#bcc3c8', 0, y, 256, 2);
  for (const x of [64, 192]) fill(g, dark ? '#4c4a50' : '#bcc3c8', x, 0, 2, 256);
}), roughness: 0.7 }, 0, 0.26));

/** Stones in wire, two metres a picture. */
export const gabion = (b: DistrictBuilder) => once(b, 'area15 stones', () => lit(b, { ...pair(b, 256, 256, (g, dark) => {
  fill(g, dark ? '#050404' : '#3b342d', 0, 0, 256, 256);
  const c = dark ? ['#1c1713', '#241d17', '#15110e'] : ['#a79a88', '#8d7f6d', '#bcb1a0', '#776a5b', '#c7bfb1', '#94826c'];
  for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) {
    const k = i * 7 + j * 13;
    g.fillStyle = c[(k * 5) % c.length];
    for (const dx of [0, -256]) {
      g.beginPath();
      g.ellipse(i * 21.33 + (j % 2) * 10 + dx + 11 + ((k * 3) % 5), j * 21.33 + 11 + (k % 5), 9 + (k % 4), 7.5 + ((k * 3) % 4), (k % 7) * 0.4, 0, 7);
      g.fill();
    }
  }
  for (let i = 0; i < 16; i++) {
    fill(g, dark ? 'rgba(0,0,0,0.5)' : 'rgba(40,40,42,0.7)', i * 16, 0, 1.4, 256);
    fill(g, dark ? 'rgba(0,0,0,0.5)' : 'rgba(40,40,42,0.7)', 0, i * 16, 256, 1.4);
  }
}), roughness: 0.95 }, 0, 0.6));

/** Small grey setts, four metres a picture. */
export const setts = (b: DistrictBuilder) => once(b, 'area15 setts', () => lit(b, { ...pair(b, 256, 256, (g, dark) => {
  fill(g, dark ? '#0c0b0e' : '#6f6c69', 0, 0, 256, 256);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) {
    const k = (i * 11 + j * 7) % 6;
    fill(g, dark ? ['#17131c', '#1c1722', '#15121a'][k % 3] : ['#98948f', '#8b8783', '#a5a19b', '#918c86', '#9d9892', '#858180'][k], i * 32 - (j % 2 ? 16 : 0) + 1, j * 16 + 1, 30, 14);
  }
}), roughness: 0.92 }, 0, 0.9));

/** Rust, three metres a picture. */
export const rust = (b: DistrictBuilder) => once(b, 'area15 rust', () => lit(b, { ...pair(b, 256, 256, (g, dark) => {
  fill(g, dark ? '#3a1a0c' : '#8a4a26', 0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = dark ? 'rgba(20,8,4,0.2)' : ['rgba(176,98,48,0.3)', 'rgba(84,40,22,0.28)', 'rgba(204,128,66,0.2)'][i % 3];
    g.beginPath();
    g.ellipse((i * 97) % 256, (i * 53) % 256, 5 + ((i * 7) % 17), 3 + ((i * 5) % 9), i % 3, 0, 7);
    g.fill();
  }
}), roughness: 0.95, metalness: 0.15 }, 0, 0.5));

/** Mother-of-pearl for the ears of glass: soft bands of rose, aqua, lemon and violet. */
export const pearl = (b: DistrictBuilder) => once(b, 'area15 pearl', () => {
  const map = picture(b, 128, 128, (g) => {
    const c = ['#ff9ad8', '#8fe8ff', '#fff2a0', '#b49aff', '#9affd0', '#ff9ad8'];
    const s = g.createLinearGradient(0, 0, 128, 0);
    c.forEach((x, i) => s.addColorStop(i / 5, x));
    fill(g, '#ffffff', 0, 0, 128, 128);
    g.fillStyle = s;
    g.fillRect(0, 0, 128, 128);
    const w = g.createLinearGradient(0, 0, 0, 128);
    w.addColorStop(0, 'rgba(255,255,255,0.65)');
    w.addColorStop(0.5, 'rgba(255,255,255,0)');
    w.addColorStop(1, 'rgba(60,40,160,0.35)');
    g.fillStyle = w;
    g.fillRect(0, 0, 128, 128);
  });
  return lit(b, { map, emissive: 0xffffff, emissiveMap: map, roughness: 0.15, metalness: 0.35 }, 0.1, 0.42);
});

/** The tail's scales: rows of half-moons from blue through rose to orange, four rows a metre. */
export const scales = (b: DistrictBuilder) => once(b, 'area15 scales', () => {
  const map = picture(b, 256, 256, (g) => {
    const c = ['#1c5aa8', '#2a86c8', '#38b0c0', '#e0508c', '#f07a4a', '#f4b83c', '#c83a78', '#5a3aa8'];
    for (let j = 8; j >= -1; j--) for (let i = -1; i < 9; i++) {
      disc(g, '#10183a', i * 32 + (j % 2 ? 16 : 0) + 16, j * 32 + 14, 21);
      disc(g, c[(j + 8) % 8], i * 32 + (j % 2 ? 16 : 0) + 16, j * 32 + 12, 19);
    }
  });
  return lit(b, { map, emissive: 0xffffff, emissiveMap: map, roughness: 0.4 }, 0, 0.55);
});

/** The steel box's coat: bold waves with a fish asleep in each, nine metres by its height. */
export const boxCoat = (b: DistrictBuilder) => once(b, 'area15 box', () => lit(b, { ...pair(b, 512, 160, (g, dark) => {
  fill(g, dark ? '#2a1238' : '#f2b13c', 0, 0, 512, 160);
  const c = dark ? ['#8a1f6a', '#1f6a8a', '#b8541c', '#3a2a9a'] : ['#e2487a', '#2a9ab0', '#f4ece0', '#3c3a8a'];
  for (let j = 0; j < 4; j++) {
    g.fillStyle = c[j];
    g.beginPath();
    g.moveTo(0, 160);
    for (let x = 0; x <= 512; x += 16) g.lineTo(x, 34 + j * 32 + Math.sin((x / 512) * Math.PI * 4 + j * 1.3) * 15);
    g.lineTo(512, 160);
    g.fill();
  }
  for (const [x, y, k] of [[96, 60, 0], [300, 88, 1], [430, 46, 2], [200, 124, 3]] as const) {
    g.fillStyle = dark ? '#ffd070' : ['#3c3a8a', '#f4ece0', '#e2487a', '#f2b13c'][k];
    g.beginPath();
    g.ellipse(x, y, 26, 11, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(x + 22, y);
    g.lineTo(x + 42, y - 12);
    g.lineTo(x + 42, y + 12);
    g.fill();
    g.strokeStyle = dark ? '#2a1238' : '#1c1c22';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x - 13, y - 2, 4, 0.2, 2.9);
    g.stroke();
  }
  for (let x = 0; x < 512; x += 8) fill(g, 'rgba(0,0,0,0.09)', x, 0, 3, 160);
}), roughness: 0.6 }, 0, 0.75));
