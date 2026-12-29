import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { GUEST_SHIRTS, glassMat, glowMat, vcMat } from './interiorKit';
import type { Kit } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { lining } from './roadsideInterior';
import { sofaSeats } from './seats.ts';
import { ceilRect, floorRect, gateOf, vcDouble } from './walkinKit';
import { BETWEEN, DOOR, GARDEN, HALL } from '../realMap/hofbrauFacts.ts';
import './hofbrauCatalogs';

/*
 * The Hofbräuhaus inside, from photographs of 2022 to 2024: the beer hall with its yellow painted vaults on white piers, long tables and benches, the band on
 * its stage, the bar and the kitchen; and behind it the beer garden that is indoors too, with trees, strings of lamps and a fountain under a painted sky.
 * World metres (realMap/hofbrauFacts.ts).
 */
const OAK = 0xb07a3c;
const DARK_OAK = 0x5a3820;
const IRON = 0x1c1a18;
const CREAM = 0xfaf5ea;
const BLUE = 0x1d3780;
const GOLD = 0xd8a83c;
const BAR: BarLook = { top: 0x7a4a22, front: 0x5a3820, trim: 0xd8a83c, stool: 0x5a3820, glow: 0xffc060, bartender: [0xf4f0e6, 0x2f6a3a] };
const T = 0.42;

// ---- pictures
type Ctx = CanvasRenderingContext2D;
function lozenge(g: Ctx, x: number, y: number, w: number, h: number, step: number): void {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = '#f4f6fa';
  g.fillRect(x, y, w, h);
  g.fillStyle = '#3c7ed0';
  for (let j = -1; j * step * 0.5 < h + step; j++) for (let i = -1; i * step * 0.6 < w + step; i++) {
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
const cached = new Map<string, THREE.Material>();
function painted(id: string, size: number, glow: number, paint: (g: Ctx, S: number) => void): THREE.Material {
  let m = cached.get(id);
  if (m) return m;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  paint(c.getContext('2d')!, size);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  m = glow >= 1 ? new THREE.MeshBasicMaterial({ map, vertexColors: true }) : new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.95, vertexColors: true, side: THREE.DoubleSide });
  cached.set(id, m);
  return m;
}
/** One bay of the vaults: ochre, darker along the groins, a rosette of lozenges in the middle, flowers and fruit up from the piers. */
const fresco = (): THREE.Material => painted('hofbrau-fresco', 1024, 0.3, (g, S) => {
  const m = S / 2;
  const base = g.createRadialGradient(m, m, S * 0.05, m, m, S * 0.72);
  base.addColorStop(0, '#e4c260');
  base.addColorStop(0.6, '#dab04a');
  base.addColorStop(1, '#c4942f');
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);
  let q = 7;
  const r = (): number => ((q = (q * 16807) % 2147483647) / 2147483647);
  // plaster that was wiped with a cloth
  for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,240,190,0.07)' : 'rgba(120,76,12,0.06)'; g.beginPath(); g.ellipse(r() * S, r() * S, 20 + r() * 50, 8 + r() * 18, r() * 3, 0, 7); g.fill(); }
  // facets of olive and gold, as if the vault were cut from paper
  for (let k = 0; k < 8; k++) for (const [r0, r1, d] of [[150, 330, 0], [330, 520, 0.39]] as const) {
    const a = (k * Math.PI) / 4 + d;
    g.fillStyle = (k + (d ? 1 : 0)) % 2 ? 'rgba(126,122,40,0.26)' : 'rgba(255,226,140,0.2)';
    g.beginPath();
    g.moveTo(m + Math.cos(a) * r0, m + Math.sin(a) * r0);
    g.lineTo(m + Math.cos(a + 0.4) * r1, m + Math.sin(a + 0.4) * r1);
    g.lineTo(m + Math.cos(a + 0.785) * r0, m + Math.sin(a + 0.785) * r0);
    g.fill();
  }
  // the groins and the arches at the edges
  g.strokeStyle = 'rgba(130,82,18,0.55)';
  g.lineWidth = 9;
  for (const [a, c] of [[0, S], [S, 0]]) { g.beginPath(); g.moveTo(a, 0); g.lineTo(c, S); g.stroke(); }
  g.strokeStyle = 'rgba(168,108,40,0.7)';
  g.lineWidth = 10;
  g.strokeRect(6, 6, S - 12, S - 12);
  // tendrils along the groins
  for (let k = 0; k < 4; k++) {
    g.save();
    g.translate(m, m);
    g.rotate(Math.PI / 4 + (k * Math.PI) / 2);
    g.strokeStyle = '#7f8436';
    g.lineWidth = 4;
    g.beginPath();
    for (let u = 330; u < 600; u += 8) g.lineTo(u, Math.sin(u / 34) * 26);
    g.stroke();
    for (let u = 340; u < 600; u += 32) { g.fillStyle = ['#7f8436', '#94944a'][Math.round(u / 32) % 2]; g.beginPath(); g.ellipse(u, Math.sin(u / 34) * 26 + (Math.round(u / 32) % 2 ? 18 : -18), 15, 6, u, 0, 7); g.fill(); }
    // a sheaf of flowers and fruit at the foot, over the pier
    const ground = g.createRadialGradient(660, 0, 10, 660, 0, 120);
    ground.addColorStop(0, 'rgba(206,92,44,0.85)');
    ground.addColorStop(1, 'rgba(206,120,50,0)');
    g.fillStyle = ground;
    g.fillRect(530, -130, 250, 260);
    for (let i = 0; i < 26; i++) { const [u, v] = [592 + r() * 96, (r() - 0.5) * 92]; const s = 5 + r() * 7; g.fillStyle = ['#f0e2b4', '#d8674a', '#ecc862', '#b8687a', '#84904a', '#e8a070'][i % 6]; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(u + Math.cos(p * 1.257) * s * 0.7, v + Math.sin(p * 1.257) * s * 0.7, s * 0.6, 0, 7); g.fill(); } g.fillStyle = 'rgba(110,60,20,0.5)'; g.beginPath(); g.arc(u, v, s * 0.35, 0, 7); g.fill(); }
    g.restore();
  }
  // what is good: mugs, pretzels, radishes, a horn, in the four caps
  const things: ((g2: Ctx) => void)[] = [
    (c) => { c.fillStyle = '#9aa0a8'; c.fillRect(-26, -34, 52, 70); c.fillStyle = '#fff8e8'; c.beginPath(); c.arc(0, -36, 30, Math.PI, 0); c.fill(); c.lineWidth = 9; c.strokeStyle = '#9aa0a8'; c.beginPath(); c.arc(32, 0, 18, -1.4, 1.4); c.stroke(); },
    (c) => { c.lineWidth = 13; c.strokeStyle = '#8a4a1c'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 20, 0, 24, 0, 7); c.stroke(); } c.beginPath(); c.arc(0, 14, 40, 0.2, 2.94); c.stroke(); },
    (c) => { c.fillStyle = '#c03a4a'; c.beginPath(); c.ellipse(0, 8, 24, 32, 0, 0, 7); c.fill(); c.fillStyle = '#4f7a34'; for (const s of [-0.5, 0, 0.5]) { c.save(); c.rotate(s); c.fillRect(-5, -66, 10, 42); c.restore(); } },
    (c) => { c.lineWidth = 11; c.strokeStyle = '#b8862a'; c.beginPath(); c.arc(0, 0, 30, 0, 7); c.stroke(); c.fillStyle = '#b8862a'; c.beginPath(); c.moveTo(24, 16); c.lineTo(70, -10); c.lineTo(70, 52); c.fill(); },
  ];
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { g.save(); g.translate(m, m); g.rotate((k * Math.PI) / 2); g.translate(s * 96, -S * 0.34); g.rotate(s * 0.15); things[(k + (s > 0 ? 1 : 0)) % 4](g); g.restore(); }
  // the rosette
  for (let k = 0; k < 8; k++) { g.save(); g.translate(m, m); g.rotate((k * Math.PI) / 4); g.beginPath(); g.moveTo(0, 0); g.lineTo(44, 120); g.lineTo(0, 158); g.lineTo(-44, 120); g.clip(); lozenge(g, -50, 0, 100, 160, 44); g.restore(); }
  g.fillStyle = '#c8982c';
  g.beginPath();
  g.arc(m, m, 30, 0, 7);
  g.fill();
});
const cloth = (): THREE.Material => painted('hofbrau-lozenge', 256, 0.12, (g, S) => lozenge(g, 0, 0, S, S, S / 2.4));
/** The sky over the garden, half an hour after the sun has gone. */
const dusk = (): THREE.Material => painted('hofbrau-dusk', 1024, 1, (g, S) => {
  g.fillStyle = '#2c4470';
  g.fillRect(0, 0, S, S);
  let q = 31;
  const r = (): number => ((q = (q * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const [x, y, w] = [r() * S, r() * S, 60 + r() * 130];
    for (const [dx, dy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
      const c = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, w);
      const tone = i % 3 ? '88,112,158' : '186,150,150';
      c.addColorStop(0, `rgba(${tone},0.16)`);
      c.addColorStop(1, `rgba(${tone},0)`);
      g.fillStyle = c;
      g.fillRect(x + dx - w, y + dy - w * 0.5, w * 2, w);
    }
  }
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,250,230,${0.3 + r() * 0.5})`; g.fillRect(r() * S, r() * S, 2, 2); }
});
const tiled = (): THREE.MeshStandardMaterial => carpet('hofbrau-tile', '#3e342c', (g, S, wrap) => {
  const n = 6, s = S / n;
  let q = 19;
  const r = (): number => ((q = (q * 16807) % 2147483647) / 2147483647);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = Math.floor(r() * 6);
    wrap((i + 0.5) * s, (j + 0.5) * s, s, (x, y) => { g.fillStyle = ['#8a6a50', '#7a5c46', '#96745a', '#6c5a4c', '#85705c', '#785040'][k]; g.fillRect(x - s / 2 + 2, y - s / 2 + 2, s - 4, s - 4); });
    for (let c = 0; c < 5; c++) { const [u, v] = [(i + 0.15 + r() * 0.7) * s, (j + 0.15 + r() * 0.7) * s]; g.fillStyle = c % 2 ? 'rgba(255,226,190,0.09)' : 'rgba(30,18,8,0.1)'; g.beginPath(); g.ellipse(u, v, s * 0.13, s * 0.08, c, 0, 7); g.fill(); }
  }
}, 0.25);
const cobbles = (): THREE.MeshStandardMaterial => carpet('hofbrau-cobbles', '#5a5046', (g, S, wrap) => {
  const n = 12, s = S / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) wrap((i + (j % 2) * 0.5) * s + s / 2, j * s + s / 2, s, (x, y) => {
    const k = (i * 7 + j * 13) % 5;
    g.fillStyle = ['#8a7c6c', '#7c7062', '#978876', '#857664', '#73685c'][k];
    g.beginPath();
    g.ellipse(x, y, s * 0.45, s * 0.42, k, 0, 7);
    g.fill();
  });
}, 0.1);
export const HOFBRAU_LOOK = { floor: tiled, garden: cobbles, wall: CREAM, ceiling: 0xd8b04a, sky: 0x2c4470, lamp: 0xffe6b8 };

// ---- pieces both rooms use
/** A window with a round head in a wall, lit from behind: `ry` turns its face (0 looks to +z), y its sill. */
function archWindow(k: Kit, x: number, y: number, z: number, ry: number, w: number, h: number, frame: number, light: number): void {
  k.at(x, 0, z, ry, () => {
    const r = w / 2, top = y + h - r;
    const s = new THREE.Shape();
    s.moveTo(-r, y);
    s.lineTo(r, y);
    s.lineTo(r, top);
    s.absarc(0, top, r, 0, Math.PI, false);
    s.closePath();
    k.add(new THREE.ShapeGeometry(s, 12), glowMat(), light, 0, 0, 0.02);
    for (let i = 0; i <= 4; i++) { const u = -r + (i * w) / 4; const high = top + Math.sqrt(Math.max(0, r * r - u * u)); k.box(vcMat(0.6), frame, u, (y + high) / 2, 0.05, i % 4 ? 0.05 : 0.1, high - y, 0.06); }
    for (let v = y; v < top + 0.01; v += (top - y) / 3) k.box(vcMat(0.6), frame, 0, v, 0.05, w, 0.06, 0.06);
    k.add(new THREE.TorusGeometry(r, 0.07, 5, 20, Math.PI), vcMat(0.6), frame, 0, top, 0.05);
    k.box(vcMat(0.7), 0xe4dac4, 0, y - 0.08, 0.12, w + 0.4, 0.12, 0.24);
  });
}
function mug(k: Kit, x: number, y: number, z: number, i: number): void {
  k.cyl(vcMat(0.12, 0.1), i % 4 ? 0xe8a226 : 0x6a3414, x, y + 0.075, z, 0.05, 0.045, 0.15, 10);
  k.cyl(vcMat(0.9), 0xfff8ea, x, y + 0.165, z, 0.053, 0.05, 0.035, 10);
  k.add(new THREE.TorusGeometry(0.042, 0.009, 5, 10), vcMat(0.15, 0.1), 0xf0e0b8, x + 0.066, y + 0.08, z);
}
function pretzel(k: Kit, x: number, y: number, z: number, s: number): void {
  for (const d of [-1, 1]) { const g = new THREE.TorusGeometry(0.055 * s, 0.015 * s, 5, 12); g.rotateX(-Math.PI / 2); k.add(g, vcMat(0.45), 0x9a5420, x + d * 0.045 * s, y + 0.015 * s, z); }
}
/** A long table along x with a bench on either side; `north` and `south`: who sits there already, metres from its middle. */
function longTable(f: Fitout, x: number, z: number, len: number, wood: number, legs: number, north: readonly number[], south: readonly number[], seed: number, backs = false): void {
  f.solid(x - len / 2, x + len / 2, z - 0.38, z + 0.38, 0.76, (k) => {
    k.box(vcMat(0.45), wood, x, 0.735, z, len, 0.055, 0.78);
    for (const s of [-1, 1]) { k.box(vcMat(0.6), legs, x + s * (len / 2 - 0.35), 0.36, z, 0.09, 0.7, 0.56); k.box(vcMat(0.6), legs, x + s * (len / 2 - 0.35), 0.04, z, 0.12, 0.08, 0.7); }
    k.box(vcMat(0.6), legs, x, 0.24, z, len - 0.8, 0.09, 0.05);
    floorRect(k, cloth() as THREE.MeshStandardMaterial, x - len / 2 + 0.05, x + len / 2 - 0.05, z - 0.13, z + 0.13, 0.767, 0.5);
    // cards in a stand, a pretzel or two, a mug for each and some to spare
    k.box(vcMat(0.8), 0xf4f0e4, x + 0.12, 0.88, z, 0.16, 0.22, 0.03);
    k.box(vcMat(0.8), BLUE, x + 0.12, 0.93, z + 0.017, 0.15, 0.08, 0.002);
    pretzel(k, x - 0.5, 0.775, z + 0.02, 1.5);
    north.forEach((u, i) => mug(k, x - u + 0.16, 0.765, z - 0.24, seed + i));
    south.forEach((u, i) => mug(k, x + u + 0.16, 0.765, z + 0.24, seed + i + 2));
    if (seed % 2) mug(k, x + len / 2 - 0.3, 0.765, z, seed);
  });
  for (const [side, taken] of [[-1, north], [1, south]] as const) {
    const [bz, rot] = [z + side * 0.72, side < 0 ? 0 : Math.PI];
    f.b.collider(x - len / 2, x + len / 2, bz - 0.17, bz + 0.17, 0, 0.45, true);
    const back = bz + side * 0.2;
    if (backs) f.b.collider(x - len / 2, x + len / 2, back - 0.03, back + 0.03, 0, 0.94, true);
    sofaSeats(f.b, x, bz, rot, len, 0.47, taken);
    f.draw((k, ppl) => {
      k.box(vcMat(0.45), wood, x, 0.44, bz, len, 0.05, 0.34);
      for (const s of [-1, 1]) k.box(vcMat(0.6), legs, x + s * (len / 2 - 0.3), 0.21, bz, 0.07, 0.42, 0.28);
      if (backs) {
        for (const y of [0.56, 0.9]) k.box(vcMat(0.45), wood, x, y, back, len, 0.07, 0.035);
        const n = Math.round(len / 0.15);
        for (let i = 0; i <= n; i++) k.box(vcMat(0.45), wood, x - len / 2 + 0.025 + (i * (len - 0.05)) / n, i % n ? 0.73 : 0.48, back, i % n ? 0.03 : 0.05, i % n ? 0.3 : 0.96, 0.028);
      }
      for (const [i, u] of taken.entries()) ppl.seated.push({ x: x + Math.cos(rot) * u, y: 0.02, z: bz, rot, shirt: (seed + i) % 5 === 0 ? 0xf4f0e6 : GUEST_SHIRTS[(seed * 5 + i * 3) % GUEST_SHIRTS.length], vest: (seed + i) % 5 === 0 ? 0x2f6a3a : undefined });
    });
  }
}
/** A lantern of iron and glass on a chain. */
function lantern(k: Kit, x: number, y: number, z: number, top: number): void {
  k.cyl(vcMat(0.6), IRON, x, (y + 0.4 + top) / 2, z, 0.015, 0.015, top - y - 0.4, 4);
  k.cyl(glowMat(), 0xffd080, x, y, z, 0.15, 0.1, 0.42, 6);
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; k.box(vcMat(0.5, 0.4), IRON, x + Math.sin(a) * 0.14, y, z + Math.cos(a) * 0.14, 0.02, 0.46, 0.02, a); }
  k.add(new THREE.ConeGeometry(0.2, 0.2, 6), vcMat(0.5, 0.4), IRON, x, y + 0.32, z);
  k.cyl(vcMat(0.5, 0.4), IRON, x, y - 0.24, z, 0.12, 0.05, 0.06, 6);
}
const crown = (g: Ctx, w: number, h: number): void => {
  const r = w / 2;
  lozenge(g, 0, 0, w, h, w / 5);
  g.lineWidth = w * 0.05;
  g.strokeStyle = '#8a6424';
  g.strokeRect(0, 0, w, h);
  for (const [c, s] of [['#d8b04a', 0.92], ['#1d3780', 0.84]] as const) { g.fillStyle = c; g.beginPath(); g.arc(r, h / 2, r * s, 0, 7); g.fill(); }
  g.fillStyle = '#e8c052';
  g.beginPath();
  g.moveTo(r - 0.36 * r, h * 0.38);
  for (const [u, v] of [[-1.15, -0.75], [-0.55, -0.4], [-0.35, -1.05], [0, -0.55], [0.35, -1.05], [0.55, -0.4], [1.15, -0.75], [1, 0]] as const) g.lineTo(r + u * 0.36 * r, h * 0.38 + v * 0.36 * r);
  g.fill();
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `bold ${Math.round(r * 0.86)}px Georgia, serif`;
  g.fillText('HB', r, h * 0.63, r * 1.3);
};

export function buildHofbrauDoor(b: WorldBuilder): void {
  lining(b, DOOR, HALL.z0 - DOOR.z + 0.05, CREAM, 0x8a5c40);
}

export function buildBeerHall(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = HALL;
  const f = new Fitout(b, 'Hofbräuhaus Beer Hall', [1024, 512]);
  const [NX, NZ] = [3, 3];
  const [bw, bd] = [(x1 - x0) / NX, (z1 - z0) / NZ];
  const [SPRING, RISE] = [4.7, 3.3];
  const disc = f.sheet.add(150, 150, crown);
  const wide = f.sheet.add(620, 60, (g, w, h) => {
    lozenge(g, 0, 0, w, h, 40);
    g.fillStyle = '#1d3780';
    g.fillRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#f4e6c0';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 31px Georgia, serif';
    g.fillText('In München steht ein Hofbräuhaus', w / 2, h * 0.53, w - 40);
  });
  // the vaults, spanning from pier to pier and from the piers to the walls
  f.draw((k) => {
    const n = 14;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const g = new THREE.PlaneGeometry(bw, bd, n, n);
      g.rotateX(Math.PI / 2);
      const p = g.attributes.position;
      for (let q = 0; q < p.count; q++) {
        const [u, v] = [p.getX(q) / (bw / 2), p.getZ(q) / (bd / 2)];
        p.setY(q, SPRING + RISE * Math.max(Math.sqrt(Math.max(0, 1 - u * u)), Math.sqrt(Math.max(0, 1 - v * v))));
      }
      g.computeVertexNormals();
      k.add(g, fresco(), 0xffffff, x0 + (i + 0.5) * bw, 0, z0 + (j + 0.5) * bd);
      lantern(k, x0 + (i + 0.5) * bw, 3.7, z0 + (j + 0.5) * bd, SPRING + RISE);
    }
  });
  const pier = (x: number, z: number, wx: number, wz: number, free: boolean): void => {
    f.solid(x - wx / 2, x + wx / 2, z - wz / 2, z + wz / 2, SPRING, (k) => {
      k.box(vcMat(0.9), CREAM, x, SPRING / 2 + 0.05, z, wx - 0.06, SPRING + 0.1, wz - 0.06);
      k.box(vcMat(0.5), DARK_OAK, x, 0.95, z, wx, 1.9, wz);
      k.box(vcMat(0.5), DARK_OAK, x, 1.93, z, wx + 0.12, 0.07, wz + 0.12);
      k.box(vcMat(0.8), 0xd8ccb0, x, SPRING - 0.06, z, wx + 0.14, 0.14, wz + 0.14);
      if (!free) return;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        k.box(vcMat(0.5, 0.4), IRON, x + dx * (wx / 2 + 0.05), 2.42, z + dz * (wz / 2 + 0.05), 0.1, 0.05, 0.1);
        k.cyl(glowMat(), 0xffd890, x + dx * (wx / 2 + 0.09), 2.6, z + dz * (wz / 2 + 0.09), 0.06, 0.045, 0.24, 6);
      }
    });
  };
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) {
    const [ex, ez] = [i === 0 || i === NX, j === 0 || j === NZ];
    if (ex && ez) continue;
    const [x, z] = [x0 + i * bw + (i === 0 ? T + 0.14 : i === NX ? -T - 0.14 : 0), z0 + j * bd + (j === 0 ? T + 0.14 : j === NZ ? -T - 0.14 : 0)];
    pier(x, z, ex ? 0.3 : 0.9, ez ? 0.3 : 0.9, !ex && !ez);
  }
  // the great windows on Paradise Road, the roundel, the motto
  f.draw((k, _p, sheet) => {
    for (let j = 0; j < NZ; j++) archWindow(k, x0 + T, 1.15, z0 + (j + 0.5) * bd, Math.PI / 2, 4.1, 5.2, 0x5a2018, 0xf4e6c4);
    for (let j = 0; j < NZ; j++) sheet.quad(k, disc, x0 + T + 0.1, 3.2, z0 + (j + 0.5) * bd, 1.15, 1.15, Math.PI / 2);
    sheet.quad(k, disc, x0 + bw / 2, 4.6, z0 + T + 0.03, 1.9, 1.9, 0);
    sheet.quad(k, wide, BETWEEN.x, BETWEEN.h + 0.66, z1 - T - 0.04, 6.4, 0.62, Math.PI);
    // photographs, all over the wall beside the door
    for (let i = 0; i < 26; i++) {
      const [px, py, pw, ph] = [1893.6 + (i % 9) * 0.78 + (Math.floor(i / 9) % 2) * 0.2, 1.75 + Math.floor(i / 9) * 0.55, 0.44 + (i % 3) * 0.07, 0.36 + (i % 2) * 0.06];
      if (px > 1901) continue;
      k.box(vcMat(0.5), IRON, px, py, z0 + T + 0.02, pw, ph, 0.03);
      k.box(vcMat(0.7), 0xf0ece0, px, py, z0 + T + 0.04, pw - 0.06, ph - 0.06, 0.01);
      k.box(vcMat(0.6), [0x6a7a8a, 0x8a6a4a, 0x4a5a3a, 0x9a8a6a][i % 4], px, py, z0 + T + 0.047, pw - 0.16, ph - 0.15, 0.01);
    }
    // the oak round the doorways
    for (const [dx, dz, half, high] of [[DOOR.x, z0 + T + 0.03, DOOR.half, DOOR.h], [BETWEEN.x, z1 - T - 0.03, BETWEEN.width / 2, BETWEEN.h]] as const) {
      for (const s of [-1, 1]) k.box(vcMat(0.5), DARK_OAK, dx + s * (half + 0.1), high / 2, dz, 0.2, high, 0.12);
      k.box(vcMat(0.5), DARK_OAK, dx, high + 0.1, dz, half * 2 + 0.4, 0.2, 0.12);
    }
    // blue and white flags from pier to pier
    const line = (ax: number, az: number, cx: number, cz: number): void => {
      const m = 14;
      for (let i = 1; i < m; i++) {
        const s = i / m, y = SPRING - 0.25 - Math.sin(s * Math.PI) * 0.55;
        const g = new THREE.ConeGeometry(0.15, 0.3, 3);
        g.rotateX(Math.PI);
        g.scale(1, 1, 0.08);
        k.add(g, vcMat(0.9), i % 2 ? 0x3c7ed0 : 0xf4f6fa, ax + (cx - ax) * s, y, az + (cz - az) * s, Math.atan2(-(cz - az), cx - ax));
      }
    };
    const [px, pz] = [[1, 2].map((i) => x0 + i * bw), [1, 2].map((j) => z0 + j * bd)];
    for (const z of pz) { line(x0 + T, z, px[0], z); line(px[0], z, px[1], z); line(px[1], z, x1 - T, z); }
    for (const x of px) { line(x, z0 + T, x, pz[0]); line(x, pz[0], x, pz[1]); line(x, pz[1], x, z1 - T); }
  });
  // long tables on both sides of the way through
  const full: readonly (readonly [readonly number[], readonly number[]])[] = [[[-0.9, 0.3], [-0.3, 0.9]], [[], [0.3]], [[-0.3, 0.3, 0.9], [-0.9, -0.3]], [[0.9], []], [[-0.9, -0.3], [-0.9, 0.3, 0.9]]];
  [790.6, 793.4, 796.2, 799, 801.8].forEach((z, r) => {
    for (const [c, x] of [1894.75, 1898.25].entries()) { const [n, s] = full[(r * 2 + c) % full.length]; longTable(f, x, z, 2.7, OAK, OAK, n, s, r * 3 + c, true); }
  });
  [791.8, 794.6, 797.4, 800.2].forEach((z, r) => { const [n, s] = full[(r + 2) % full.length]; longTable(f, 1907.9, z, 2.6, OAK, OAK, n, s, r * 5 + 11, true); });
  // the stage and the band
  const [sx0, sx1, sz0, sz1] = [1913.8, x1 - T, 792.4, 799.6];
  f.solid(sx0, sx1, sz0, sz1, 0.5, (k, ppl, sheet) => {
    const cz = (sz0 + sz1) / 2;
    k.box(vcMat(0.5), DARK_OAK, (sx0 + sx1) / 2, 0.24, cz, sx1 - sx0, 0.48, sz1 - sz0);
    k.box(vcMat(0.5), OAK, (sx0 + sx1) / 2, 0.49, cz, sx1 - sx0, 0.03, sz1 - sz0);
    for (let i = 0; i < 18; i++) k.box(vcMat(0.8), i % 2 ? 0x3c7ed0 : 0xf4f6fa, sx0 - 0.01, 0.24, sz0 + ((i + 0.5) * (sz1 - sz0)) / 18, 0.02, 0.4, (sz1 - sz0) / 18);
    sheet.quad(k, disc, x1 - T - 0.04, 2.9, cz, 2, 2, -Math.PI / 2);
    const W = -Math.PI / 2;
    const at = [[1915.2, 793.6], [1915, 795.1], [1915, 796.9], [1917, 798.3]] as const;
    for (const [x, z] of at) ppl.standing.push({ x, y: 0.5, z, rot: W, shirt: 0xf4f0e6, vest: 0xa8242c });
    // a tuba, an accordion, a trumpet, a drum kit
    const brass = vcMat(0.2, 0.85);
    const [tx, tz] = [at[0][0] - 0.34, at[0][1]];
    k.add(new THREE.TorusGeometry(0.2, 0.05, 7, 16), brass, GOLD, tx, 1.5, tz, Math.PI / 2);
    k.add(new THREE.TorusGeometry(0.13, 0.035, 6, 14), brass, GOLD, tx - 0.02, 1.46, tz, Math.PI / 2);
    k.add(new THREE.LatheGeometry([[0.05, 0], [0.06, 0.25], [0.085, 0.42], [0.14, 0.55], [0.23, 0.64], [0.31, 0.68]].map(([x, y]) => new THREE.Vector2(x, y)), 18), vcDouble(0.2, 0.85), GOLD, tx, 1.55, tz + 0.2);
    k.cyl(brass, GOLD, tx + 0.08, 1.78, tz - 0.08, 0.018, 0.018, 0.36, 6);
    k.box(vcMat(0.35), 0xa01c28, at[1][0] - 0.33, 1.62, at[1][1], 0.2, 0.42, 0.14);
    for (let i = 0; i < 7; i++) k.box(vcMat(0.7), i % 2 ? 0x1c1c1e : 0xa01c28, at[1][0] - 0.33, 1.62, at[1][1] + 0.1 + i * 0.035, 0.18, 0.38 - (i % 2) * 0.04, 0.03);
    k.box(vcMat(0.35), 0xa01c28, at[1][0] - 0.33, 1.62, at[1][1] + 0.38, 0.2, 0.42, 0.12);
    const horn = new THREE.CylinderGeometry(0.09, 0.015, 0.34, 12, 1, true);
    horn.rotateZ(Math.PI / 2);
    k.add(horn, vcDouble(0.2, 0.85), GOLD, at[2][0] - 0.62, 1.98, at[2][1]);
    k.box(brass, GOLD, at[2][0] - 0.36, 1.98, at[2][1], 0.3, 0.03, 0.03);
    const [dx, dz] = [at[3][0] - 0.75, at[3][1]];
    const bass = new THREE.CylinderGeometry(0.4, 0.4, 0.42, 20);
    bass.rotateZ(Math.PI / 2);
    k.add(bass, vcMat(0.4), 0x1d3780, dx, 0.92, dz);
    sheet.quad(k, disc, dx - 0.22, 0.92, dz, 0.7, 0.7, W);
    for (const s of [-0.5, 0.5]) { k.cyl(vcMat(0.4), 0xf0ece0, dx + 0.1, 1.24, dz + s, 0.19, 0.19, 0.2, 14); k.cyl(vcMat(0.4, 0.8), 0xb8b8bc, dx + 0.1, 0.86, dz + s, 0.02, 0.02, 0.6, 5); k.cyl(brass, GOLD, dx + 0.2, 1.72, dz + s * 1.4, 0.24, 0.24, 0.015, 18); k.cyl(vcMat(0.4, 0.8), 0xb8b8bc, dx + 0.2, 1.1, dz + s * 1.4, 0.015, 0.015, 1.2, 5); }
  });
  let song = 0;
  const SONGS = ['Oans, zwoa, drei, gsuffa. Everybody drinks. Lou has nothing in his paw and drinks anyway.', 'The tuba player has played the same three notes since 2004. They are good notes.', 'They play a waltz for the cat. Nobody has done that before.', 'Lou is asked to clap. Lou does not clap.'];
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(sx0 - 0.9, 0, 796), radius: 1.6, label: 'The Oompah Band', hint: 'ask for a song', say: () => SONGS[song++ % SONGS.length] });
  f.bar(1913.4, 803.4, 6.4, 2, BAR, 'hb-bar', 'The Hofbräuhaus Bar', 'a litre of Original, a Dunkel, a Radler', 83);
  f.food(1896.8, z1 - T, Math.PI, 5.4, 3.3, DARK_OAK, { text: 'KÜCHE', fg: '#f4e6c0', bg: '#23408e', sub: 'PRETZELS  •  SCHNITZEL  •  STRUDEL' }, 'hb-kitchen', 'The Hofbräuhaus Kitchen', 'a giant pretzel, a schnitzel, apple strudel', 0xffd090, [0x9a5420, 0xe8c890], { shirt: 0xf4f0e6, vest: 0x2f6a3a });
  f.shop(1913.4, z0 + T, 0, 6.6, 4.1, 0x4a2a16, { text: 'HOFBRÄUHAUS SHOP', fg: '#f4e6c0', bg: '#23408e', family: 'Georgia, serif' }, 'hb-shop', 'Hofbräuhaus Shop', 'a stein, a hat with a feather, a gingerbread heart');
  f.finish('hofbrau-hall', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: DOOR.x, width: DOOR.half * 2 }, { side: 'south', at: BETWEEN.x, width: BETWEEN.width }]));
}

/** Leaves on a tree's crown: small squares every which way over a lump, darker underneath. */
function leaves(seed: number, n: number, r: number, tall: number): THREE.BufferGeometry {
  let q = seed * 7919 + 13;
  const rnd = (): number => ((q = (q * 16807) % 2147483647) / 2147483647);
  const [pos, nor, uv, idx]: number[][] = [[], [], [], []];
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, t = Math.acos(1 - 2 * rnd()), k = 0.66 + 0.4 * rnd() * (0.7 + 0.3 * Math.sin(a * 3 + seed));
    const c = new THREE.Vector3(Math.sin(t) * Math.cos(a) * r * k, Math.cos(t) * tall * k, Math.sin(t) * Math.sin(a) * r * k);
    const e = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(0.13 + rnd() * 0.1);
    const f = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(e).normalize().multiplyScalar(0.1 + rnd() * 0.06);
    const m = c.clone().normalize();
    const o = pos.length / 3;
    for (const [s, u] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) { pos.push(c.x + e.x * s + f.x * u, c.y + e.y * s + f.y * u, c.z + e.z * s + f.z * u); nor.push(m.x, m.y, m.z); uv.push(0, 0); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const FOUNTAIN = { x: 1906.4, z: 820.4, r: 1.7 };
const TREES = [[1902.7, 816.8], [1910.1, 816.8], [1902.7, 824.2], [1910.1, 824.2], [1898.1, 833], [1914.7, 833], [1914.6, 809]] as const;

export function buildBeerGarden(b: WorldBuilder): void {
  const { x0, x1, z0, z1, h } = GARDEN;
  const f = new Fitout(b, 'Hofbräuhaus Beer Garden', [1024, 512]);
  const cx = (x0 + x1) / 2;
  f.draw((k) => {
    ceilRect(k, dusk() as THREE.MeshStandardMaterial, x0 + 0.1, x1 - 0.1, z0 + 0.1, z1 - 0.1, h - 0.06, 14);
    // the walls are house fronts: arched windows below, narrow ones above, a belt between
    const wall = (s0: number, s1: number, at: number, ry: number, along: 'x' | 'z', gapAt?: number): void => {
      const n = Math.round((s1 - s0) / 4.2);
      for (let i = 0; i < n; i++) {
        const s = s0 + ((i + 0.5) * (s1 - s0)) / n;
        const p = (y: number, w: number, hh: number, c: number): void => archWindow(k, along === 'x' ? s : at, y, along === 'x' ? at : s, ry, w, hh, 0x5a2018, c);
        if (gapAt === undefined || Math.abs(s - gapAt) > 3.2) p(0.9, 2.5, 3.1, 0xe0b878);
        for (const d of [-0.62, 0.62]) archWindow(k, along === 'x' ? s + d : at, 5.5, along === 'x' ? at : s + d, ry, 0.95, 2, 0x3a5a56, (i + (d > 0 ? 1 : 0)) % 3 ? 0x34424e : 0xf0c070);
      }
      const [mx, mz] = along === 'x' ? [(s0 + s1) / 2, at] : [at, (s0 + s1) / 2];
      for (const [y, t] of [[4.7, 0.16], [8.1, 0.24]]) k.box(vcMat(0.8), 0xfaf4e4, mx, y, mz, along === 'x' ? s1 - s0 : 0.24, t, along === 'x' ? 0.24 : s1 - s0);
    };
    wall(z0 + 0.8, z1 - 0.8, x0 + T, Math.PI / 2, 'z');
    wall(z0 + 0.8, z1 - 0.8, x1 - T, -Math.PI / 2, 'z');
    wall(x0 + 0.8, x1 - 0.8, z0 + T, 0, 'x', BETWEEN.x);
    wall(x0 + 0.8, x1 - 0.8, z1 - T, Math.PI, 'x', cx);
  });
  TREES.forEach(([x, z], i) => {
    f.solid(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0.5, (k) => {
      k.cyl(vcMat(0.8), 0x6a5a48, x, 0.24, z, 0.62, 0.58, 0.48, 12);
      k.cyl(vcMat(0.95), 0x3a2c1e, x, 0.49, z, 0.55, 0.55, 0.02, 12);
      const lean = (i % 2 ? 1 : -1) * 0.12;
      k.cyl(vcMat(0.95), 0x5a4430, x, 1.9, z, 0.13, 0.19, 2.9, 8);
      for (const [dx, dz, y] of [[0.7, 0.2, 3.9], [-0.6, 0.4, 4.1], [0.1, -0.75, 3.8], [-0.2, 0.1, 4.5]]) {
        const g = new THREE.CylinderGeometry(0.05, 0.1, 1.6, 6);
        g.rotateZ(-dx * 0.6);
        g.rotateX(dz * 0.6);
        k.add(g, vcMat(0.95), 0x5a4430, x + dx * 0.5 + lean, y, z + dz * 0.5);
      }
      const m = vcDouble(0.9);
      k.add(leaves(i + 1, 420, 2, 1.35), m, 0x3f6e2e, x + lean, 5.2, z);
      k.add(leaves(i + 21, 260, 1.55, 1.1), m, 0x5d8c3a, x + lean, 5.4, z);
      k.add(leaves(i + 41, 200, 1.7, 0.8), m, 0x2c5224, x + lean, 4.7, z);
    });
  });
  // strings of lamps from tree to tree and to the walls
  f.draw((k) => {
    const string = (ax: number, az: number, ex: number, ez: number): void => {
      const n = Math.round(Math.hypot(ex - ax, ez - az) / 0.55);
      let last: [number, number, number] | null = null;
      for (let i = 0; i <= n; i++) {
        const s = i / n, y = 4.35 - Math.sin(s * Math.PI) * 0.75, [x, z] = [ax + (ex - ax) * s, az + (ez - az) * s];
        k.add(new THREE.OctahedronGeometry(0.055, 1), glowMat(), 0xffdc96, x, y - 0.07, z);
        if (last) k.box(vcMat(0.8), IRON, (x + last[0]) / 2, (y + last[1]) / 2, (z + last[2]) / 2, 0.012, 0.012, Math.hypot(x - last[0], z - last[2]) + 0.02, Math.atan2(x - last[0], z - last[2]));
        last = [x, y, z];
      }
    };
    const w: readonly (readonly [number, number])[] = [[x0 + T, 812], [x1 - T, 812.6], [x0 + T, 820.6], [x1 - T, 820.6], [x0 + T, 828.6], [x1 - T, 828.6]];
    const [a, c, d, e, g, i] = TREES;
    for (const [p, q] of [[w[0], a], [a, c], [c, w[1]], [w[2], a], [c, w[3]], [w[2], d], [d, e], [e, w[3]], [w[4], d], [e, w[5]], [d, g], [e, i], [a, d], [c, e]] as const) string(p[0], p[1], q[0], q[1]);
  });
  // the fountain with the child of Munich on it, a mug held up
  const { x: fx, z: fz, r: fr } = FOUNTAIN;
  f.solid(fx - fr * 0.86, fx + fr * 0.86, fz - fr * 0.86, fz + fr * 0.86, 0.75, (k) => {
    const s = vcMat(0.85), c = 0xc8bfae;
    const rim = new THREE.TorusGeometry(fr, 0.13, 6, 8);
    rim.rotateX(Math.PI / 2);
    rim.rotateY(Math.PI / 8);
    k.add(rim, s, c, fx, 0.7, fz);
    k.add(new THREE.CylinderGeometry(fr + 0.05, fr + 0.16, 0.7, 8, 1, true), s, c, fx, 0.35, fz, Math.PI / 8);
    k.cyl(vcMat(0.08, 0.2), 0x4a7a8a, fx, 0.6, fz, fr - 0.06, fr - 0.06, 0.02, 16);
    k.cyl(s, c, fx, 1.1, fz, 0.34, 0.46, 1.1, 8);
    k.cyl(s, c, fx, 1.72, fz, 0.56, 0.4, 0.16, 8);
    k.cyl(s, c, fx, 2.3, fz, 0.2, 0.34, 1.02, 12);
    k.cyl(s, c, fx, 2.86, fz, 0.17, 0.21, 0.2, 10);
    k.add(new THREE.SphereGeometry(0.16, 12, 10), s, c, fx, 3.1, fz);
    k.add(new THREE.ConeGeometry(0.2, 0.34, 10), s, c, fx, 3.22, fz + 0.05);
    for (const d of [-1, 1]) { const g = new THREE.CylinderGeometry(0.05, 0.06, 0.5, 7); g.rotateZ(d * (d > 0 ? 2.5 : 0.7)); k.add(g, s, c, fx + d * 0.27, d > 0 ? 2.98 : 2.62, fz - 0.03); }
    k.cyl(s, c, fx + 0.42, 3.24, fz - 0.03, 0.08, 0.07, 0.2, 10);
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.4; for (let j = 0; j < 7; j++) { const t = j / 6; k.add(new THREE.SphereGeometry(0.028, 6, 4), glassMat(), 0xd8f0fa, fx + Math.cos(a) * (0.5 + t * 0.7), 1.64 + t * 0.35 - t * t * 1.38, fz + Math.sin(a) * (0.5 + t * 0.7)); } }
  });
  let wish = 0;
  const WISHES = ['Lou drops in a bottle cap and wishes. The child of Munich lifts her mug. She was already doing that.', 'The water is warm and tastes of pennies.', 'Munich, it says, 1589. Paradise Road, 2004. Both are true of the building.'];
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(fx, 0, fz - fr - 0.7), radius: 1.4, label: 'The Fountain', hint: 'make a wish', say: () => WISHES[wish++ % WISHES.length] });
  // tables under the trees, lamps on posts between them
  const seat: readonly (readonly [readonly number[], readonly number[]])[] = [[[-0.5, 0.4], [0.2]], [[], []], [[0.5], [-0.4, 0.4]], [[-0.4], []]];
  const WOOD = 0x7a4c28;
  [[1899.2, 811.2], [1906.6, 811.4], [1911.2, 812.8], [1899.2, 814.6], [1913.4, 817], [1899.2, 819], [1913.4, 821], [1899.2, 822.8], [1913.4, 825], [1899.2, 827], [1906.4, 826.6], [1906.4, 830], [1912.6, 829.2]].forEach(([x, z], i) => {
    const [n, s] = seat[i % seat.length];
    longTable(f, x, z, 1.9, WOOD, IRON, n, s, i * 3 + 2);
  });
  for (const [x, z] of [[1902.4, 812.6], [1902.2, 828.8], [1909.8, 828.4]]) f.solid(x - 0.14, x + 0.14, z - 0.14, z + 0.14, 3.2, (k) => {
    k.cyl(vcMat(0.5, 0.4), 0x1f3a2c, x, 0.2, z, 0.12, 0.19, 0.4, 8);
    k.cyl(vcMat(0.5, 0.4), 0x1f3a2c, x, 1.7, z, 0.05, 0.08, 2.8, 8);
    k.cyl(vcMat(0.5, 0.4), 0x1f3a2c, x, 3.08, z, 0.17, 0.08, 0.08, 6);
    k.cyl(glowMat(), 0xffe2a8, x, 3.32, z, 0.2, 0.13, 0.42, 6);
    k.add(new THREE.ConeGeometry(0.26, 0.24, 6), vcMat(0.5, 0.4), 0x1f3a2c, x, 3.64, z);
  });
  f.food(cx, z1 - T, Math.PI, 6, 3.4, DARK_OAK, { text: 'BIERGARTEN', fg: '#f4e6c0', bg: '#2f5a34', sub: 'BEER  •  PRETZELS  •  CHEESE' }, 'hb-garden', 'The Garden Hut', 'a litre under the trees, a small pretzel', 0xffd090, [0x9a5420, 0xe8d8a0], { shirt: 0xf4f0e6, vest: 0x2f6a3a });
  f.finish('hofbrau-garden', gateOf(x0, x1, z0, z1, h, [{ side: 'north', at: BETWEEN.x, width: BETWEEN.width }]));
}
