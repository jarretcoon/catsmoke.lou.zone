// The painted pictures of Grand Prix Plaza (heroGrandPrix.district.ts): its white panels, its glass by day and by night, the garages' shut doors, red paint and
// checkers for the roof, the track, and the wire of its fence. Each is painted by day and by night.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { once } from './hallKit.ts';
import { lit, picture } from './heroParisKit.ts';
import type { Ctx } from './heroParisKit.ts';
import { fill } from './placeKit.ts';

const pair = (b: DistrictBuilder, w: number, h: number, paint: (g: Ctx, dark: boolean) => void): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } => {
  const [map, emissiveMap] = [false, true].map((d) => picture(b, w, h, (g) => paint(g, d)));
  return { map, emissiveMap };
};

/** Specks that fall anywhere, the same ones every time: `n` of them, light and dark in turn. */
function specks(g: Ctx, n: number, colors: readonly string[], w: number, h: number, size = 256): void {
  let s = 9173;
  const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) fill(g, colors[i % colors.length], Math.floor(r() * size), Math.floor(r() * size), w * (0.5 + r()), h * (0.5 + r()));
}

/** White metal panels, six metres a picture; at night the light of the terraces lies on them. */
export const panels = (b: DistrictBuilder) => once(b, 'gp panels', () => lit(b, { ...pair(b, 256, 128, (g, dark) => {
  fill(g, dark ? '#86888e' : '#eceff0', 0, 0, 256, 128);
  for (const x of [0, 128]) fill(g, dark ? '#5c5e64' : '#c6ccd0', x, 0, 2, 128);
  fill(g, dark ? '#5c5e64' : '#ccd2d5', 0, 64, 256, 1.6);
}), roughness: 0.45, metalness: 0.1 }, 0, 0.42));

/** Four windows' width of glass by one storey: posts, a rail, blinds here and there; at night rooms with a lamp in them. */
export const GLASS_WIDE = 28;
export const glass = (b: DistrictBuilder) => once(b, 'gp glass', () => lit(b, { ...pair(b, 1024, 128, (g, dark) => {
  const rooms = dark ? ['#ffdca4', '#2a3038', '#ffd090', '#c8ddff', '#20262e', '#ffe2b4', '#ffc880', '#262c34'] : ['#4a6b7c', '#557888', '#406070', '#5f8494', '#4c7080', '#456678', '#587c8c', '#3f5d6c'];
  for (let i = 0; i < 16; i++) {
    const c = rooms[(i * 5 + (i >> 2)) % 8];
    fill(g, c, i * 64, 0, 64, 128);
    if (dark) {
      const s = g.createLinearGradient(0, 0, 0, 128);
      s.addColorStop(0, 'rgba(0,0,0,0)');
      s.addColorStop(1, 'rgba(0,0,0,0.55)');
      g.fillStyle = s;
      g.fillRect(i * 64, 0, 64, 128);
      if (i % 3 !== 1) fill(g, 'rgba(20,14,10,0.6)', i * 64 + 10 + ((i * 11) % 24), 84, 22, 44); // a chair, somebody's back
    } else {
      const s = g.createLinearGradient(0, 0, 0, 128);
      s.addColorStop(0, 'rgba(190,220,235,0.5)');
      s.addColorStop(0.55, 'rgba(190,220,235,0.05)');
      s.addColorStop(1, 'rgba(10,20,28,0.3)');
      g.fillStyle = s;
      g.fillRect(i * 64, 0, 64, 128);
    }
    if (i % 7 === 3) fill(g, dark ? 'rgba(150,140,120,0.5)' : 'rgba(225,230,230,0.75)', i * 64, 0, 64, 40); // a blind
  }
  for (let i = 0; i <= 16; i++) fill(g, dark ? '#08090b' : '#20272c', i * 64 - 2.5, 0, i % 4 ? 5 : 10, 128);
  fill(g, dark ? '#08090b' : '#20272c', 0, 96, 1024, 3);
}), roughness: 0.18, metalness: 0.35 }, 0, 0.95));

/** One garage: a white roll door that is down, a black post on either side, a lamp over it. */
export const garage = (b: DistrictBuilder) => once(b, 'gp garage', () => lit(b, { ...pair(b, 256, 160, (g, dark) => {
  fill(g, dark ? '#0a0b0d' : '#23282c', 0, 0, 256, 160);
  fill(g, dark ? '#5a5d64' : '#cdd3d6', 22, 30, 212, 130);
  for (let y = 30; y < 160; y += 9) fill(g, dark ? '#3c3f45' : '#aab2b6', 22, y, 212, 2);
  if (dark) {
    const s = g.createLinearGradient(0, 30, 0, 160);
    s.addColorStop(0, 'rgba(255,255,255,0.35)');
    s.addColorStop(1, 'rgba(0,0,0,0.45)');
    g.fillStyle = s;
    g.fillRect(22, 30, 212, 130);
  }
  fill(g, dark ? '#c03028' : '#d8362a', 22, 150, 212, 10);
  fill(g, dark ? '#0a0b0d' : '#23282c', 108, 142, 40, 5);
}), roughness: 0.7 }, 0, 0.55));

/** The way round the other sides: dark panels, a slit of window. */
export const plinth = (b: DistrictBuilder) => once(b, 'gp plinth', () => lit(b, { ...pair(b, 256, 128, (g, dark) => {
  fill(g, dark ? '#101216' : '#565d62', 0, 0, 256, 128);
  for (const x of [0, 85, 170]) fill(g, dark ? '#08090b' : '#3e4448', x, 0, 2.5, 128);
  fill(g, dark ? '#ffd8a0' : '#33474f', 18, 22, 134, 18);
  for (const x of [51, 101]) fill(g, dark ? '#08090b' : '#3e4448', x, 22, 2.5, 18);
}), roughness: 0.7 }, 0, 0.6));

/** The red roof, as it runs from end to end: red with three white stripes that run its whole length. */
export const speed = (b: DistrictBuilder) => once(b, 'gp speed', () => {
  const map = picture(b, 32, 256, (g) => {
    fill(g, '#e02418', 0, 0, 32, 256);
    for (const [y, h] of [[40, 34], [88, 18], [118, 9]]) fill(g, '#f4f4f0', 0, y, 32, h);
  });
  return lit(b, { map, emissive: 0xffffff, emissiveMap: map, roughness: 0.5 }, 0, 0.42);
});
/** Black and white squares, two a picture each way. */
export const checkers = (b: DistrictBuilder) => once(b, 'gp checkers', () => {
  const map = picture(b, 64, 64, (g) => {
    fill(g, '#f2f2ee', 0, 0, 64, 64);
    fill(g, '#141416', 0, 0, 32, 32);
    fill(g, '#141416', 32, 32, 32, 32);
  });
  map.magFilter = THREE.NearestFilter;
  return lit(b, { map, emissive: 0xffffff, emissiveMap: map, roughness: 0.6, side: THREE.DoubleSide }, 0, 0.3);
});

/** The straight, eight metres a picture: fine dark asphalt with the rubber laid down in two lines. At night the floodlights lie on it. */
export const track = (b: DistrictBuilder) => once(b, 'gp track', () => lit(b, { ...pair(b, 256, 256, (g, dark) => {
  fill(g, dark ? '#30343c' : '#4c4d51', 0, 0, 256, 256);
  specks(g, 2600, ['rgba(255,255,255,0.04)', 'rgba(0,0,0,0.07)'], 3, 2);
}), roughness: 0.92 }, 0, 0.85));
export const concrete = (b: DistrictBuilder) => once(b, 'gp concrete', () => lit(b, { ...pair(b, 256, 256, (g, dark) => {
  fill(g, dark ? '#50535a' : '#b3b4b1', 0, 0, 256, 256);
  specks(g, 1400, ['rgba(255,255,255,0.06)', 'rgba(40,40,40,0.05)'], 4, 2.5);
  fill(g, dark ? '#3a3c42' : '#92938f', 0, 0, 2.5, 256);
  fill(g, dark ? '#3a3c42' : '#92938f', 0, 0, 256, 2.5);
}), roughness: 0.9 }, 0, 0.7));

/** Barrier blocks, four metres each: pale concrete, a dark foot, a hook at either end. */
export const blocks = (b: DistrictBuilder) => once(b, 'gp blocks', () => lit(b, { ...pair(b, 256, 64, (g, dark) => {
  fill(g, dark ? '#4a4d54' : '#c4c5c1', 0, 0, 256, 64);
  specks(g, 420, ['rgba(60,60,58,0.07)'], 8, 3);
  fill(g, dark ? '#24262a' : '#7e7f7c', 0, 0, 4, 64);
  fill(g, dark ? '#24262a' : '#8c8d89', 0, 58, 256, 6);
  for (const x of [22, 226]) fill(g, dark ? '#24262a' : '#6e6f6c', x, 12, 9, 5);
}), roughness: 0.9 }, 0, 0.36));

/** The wire of the fence, one metre a picture. */
export const wire = (b: DistrictBuilder) => once(b, 'gp wire', () => {
  const map = picture(b, 64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    for (let i = 0; i < 4; i++) {
      fill(g, 'rgba(120,128,134,0.62)', i * 16, 0, 1.6, 64);
      fill(g, 'rgba(120,128,134,0.62)', 0, i * 16, 64, 1.6);
    }
  });
  return b.res.material(new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.6 }));
});
