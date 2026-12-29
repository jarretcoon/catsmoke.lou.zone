// The University of Nevada, Las Vegas, two districts after photographs: Lied Library, whose roof swings up from the low round house on one side to the tall one
// with the red banner on the other, and the plaza where a black steel flashlight 38 feet tall stands on its lens between the concert hall and the theatre.
import type * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mallStore } from '../world/mallCatalogs.ts';
import { BLOCK_FONT, ROMAN_FONT, SANS_FONT, words } from './boneyardKit.ts';
import { raised, shade } from './civicKit.ts';
import { Frame, Kit, arc, box, hangCell, local, lowWall, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { paint } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders, roof } from './heroNynyKit.ts';
import { std } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { DATE, LEAF, SHRUB, plant } from './plantingKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { clockwise, curtain, shine } from './towerGlass.ts';
import { ARTS, FIN, LIED, vaultAt } from './unlvPlan.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const [TAN, STEEL, PALE] = [0xb3a48f, 0x8b939a, 0xc9ccca];
/** The wall between two corners of an outline: a frame at its middle that looks out of it, and its length. */
function side(ring: readonly P2[], i: number): [Frame, number] {
  const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
  return [new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0]))), Math.hypot(q[0] - p[0], q[1] - p[1])];
}
/** A court of poured slabs: a warm grey ground with a joint every `step` metres both ways, cut to its outline. */
function slabs(f: Faces, ring: readonly P2[], step: number, color: number, joint: number): void {
  f.flat(ring, 0.05, true, color);
  for (const axis of [0, 1] as const) {
    const across = ring.map((p) => p[axis]);
    for (let s = Math.ceil(Math.min(...across) / step) * step; s < Math.max(...across); s += step) {
      const cuts: number[] = [];
      ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; if (p[axis] > s !== q[axis] > s) cuts.push(p[1 - axis] + ((q[1 - axis] - p[1 - axis]) * (s - p[axis])) / (q[axis] - p[axis])); });
      cuts.sort((a, c) => a - c);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const [a, c] = [cuts[i], cuts[i + 1]];
        const at = (t: number, w: number): P3 => (axis === 0 ? [s + w, 0.056, t] : [t, 0.056, s + w]);
        if (axis === 0) f.quad(at(c, -0.03), at(c, 0.03), at(a, 0.03), at(a, -0.03), joint);
        else f.quad(at(a, 0.03), at(c, 0.03), at(c, -0.03), at(a, -0.03), joint);
      }
    }
  }
}
/** Window glass in thin frames, and what it shows after dark: rooms with their lamps on. */
const windows = (b: DistrictBuilder, day: string, frame: string, lit: number, lamp: string): THREE.Material => curtain(b, {
  day: { cols: 8, rows: 4, w: 512, h: 512, paint(g, pw, ph) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { fill(g, day, i * pw, j * ph, pw, ph); g.globalAlpha = b.rand() * 0.22; fill(g, b.rand() < 0.5 ? '#ffffff' : '#000000', i * pw, j * ph, pw, ph); g.globalAlpha = 1; }
    for (let i = 0; i <= 8; i++) fill(g, frame, i * pw - 3, 0, 6, 512);
    for (let j = 0; j <= 4; j++) fill(g, frame, 0, j * ph - 3, 512, 6);
  } },
  surface: { cols: 8, rows: 4, w: 256, h: 256, paint(g, pw, ph) {
    fill(g, shine(0.12, 0.8), 0, 0, 256, 256);
    for (let i = 0; i <= 8; i++) fill(g, shine(0.6, 0.5), i * pw - 2, 0, 4, 256);
    for (let j = 0; j <= 4; j++) fill(g, shine(0.6, 0.5), 0, j * ph - 2, 256, 4);
  } },
  night: { cols: 16, rows: 8, w: 512, h: 512, paint(g, pw, ph) {
    fill(g, '#07080a', 0, 0, 512, 512);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) if (b.rand() < lit) { g.globalAlpha = 0.55 + b.rand() * 0.45; fill(g, lamp, i * pw + 3, j * ph + 3, pw - 6, ph - 6); g.globalAlpha = 0.6; fill(g, '#6b4a26', i * pw + 3, (j + 0.62) * ph, pw - 6, ph * 0.12); g.globalAlpha = 1; }
  } },
  rough: 0.5, metal: 0.7, lean: 0.006, sky: [0.9, 0.35], foot: { color: 0x6a645a, y: 0, reach: 9 }, lamp: 1,
});
const doors = (n: number, day: string): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#f0cf98' : day, 0, 0, w, h);
  if (dark) for (let i = 0; i < 7; i++) fill(g, '#fff6dc', w * (0.06 + i * 0.14), h * 0.1, w * 0.05, h * 0.05);
  fill(g, dark ? '#a57a4a' : '#20282c', 0, h * 0.72, w, h * 0.28);
  for (let i = 0; i <= n; i++) fill(g, '#b9bdbd', (w * i) / n - 3, 0, 6, h);
  for (const y of [0.004, 0.27, 0.985]) fill(g, '#b9bdbd', 0, h * y - 2, w, 7);
  for (let i = 0; i < n; i++) fill(g, '#dfe2e2', (w * (i + (i % 2 ? 0.14 : 0.8))) / n, h * 0.55, 5, h * 0.2);
};

// ---- Lied Library

const banner: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#8c0202' : '#c00a10', 0, 0, w, h);
  g.globalAlpha = 0.13; g.strokeStyle = '#2a0000'; g.lineWidth = w * 0.03; g.beginPath(); g.arc(w * 0.28, h * 0.72, w * 0.34, 0, 7); g.stroke(); g.beginPath(); g.arc(w * 0.28, h * 0.72, w * 0.24, 0, 7); g.stroke(); g.globalAlpha = 1;
  g.save(); g.translate(w * 0.64, h * 0.5); g.rotate(-Math.PI / 2);
  type(g, 'UNLV', 0, 0, h * 0.8, w * 0.62, { font: '400 100px Georgia, "Times New Roman", serif', color: '#ffffff' });
  g.restore();
};
function* library(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  const [O, L] = [LIED.origin, LIED];
  const [N, S, B] = [L.north, L.south, L.back].map((r) => local(r, O));
  slabs(k.plain, local(L.court, O), 3, 0x9b9182, 0x6f675b);
  // the tall house: tan blocks with thin beds, grey metal at its street end
  k.plain.prism(N, 0, L.northTop, TAN);
  roof(b, clockwise(N), L.northTop - 0.5, std(b, { color: 0xcfcabf, roughness: 0.95 }));
  belt(k.plain, N, L.northTop - 0.35, L.northTop, 0.08, 0xd6cdbd);
  footprintColliders(b, N, 0, L.northTop);
  const glass = new Faces();
  const pane = { pane: 1.5, floor: 3.6, base: 0 };
  yield 'library walls';
  for (let i = 0; i < N.length; i++) {
    const [F, l] = side(N, i);
    if (l < 3 || i === 18 || i === 19 || i === 20) continue; // (the hall stands against those)
    for (let y = 0.7; y < L.northTop - 0.4; y += 1.55) box(k.plain, F, -l / 2, l / 2, y, y + 0.05, 0, 0.015, 0x9c8e7a, false);
    if (i <= 12 || i > 20) for (const y of [5.4, 9.9, 14.4, 18.9]) for (let u = -l / 2 + 1.6; u < l / 2 - 1; u += 3.4) { box(k.metal, F, u - 0.85, u + 0.85, y - 0.08, y + 1.55, 0, 0.05, PALE, false); glass.quad(F.p(u - 0.78, y, 0.06), F.p(u + 0.78, y, 0.06), F.p(u + 0.78, y + 1.45, 0.06), F.p(u - 0.78, y + 1.45, 0.06), 0xffffff, 0, 1, 0, 1); }
    if (i % 6 === 5) yield 'library windows';
  }
  // its street end: ribbed metal, a bay of thin perforated plates that stand off the wall floor by floor
  const [E, el] = side(N, 14);
  const [E2, e2] = side(N, 13);
  for (const [F, l] of [[E, el], [E2, e2]] as const) {
    box(k.metal, F, -l / 2, l / 2, 0.4, L.northTop + 0.3, 0, 0.3, STEEL);
    for (let u = -l / 2 + 0.6; u < l / 2; u += 0.9) box(k.metal, F, u, u + 0.08, 0.4, L.northTop, 0.3, 0.36, shade(STEEL, 0.8), false);
  }
  for (let f = 0; f < 4; f++) for (let i = 0; i < 9; i++) { const u = -7.6 + i * 1.9; box(k.metal, E2, u, u + 1.75, 5 + f * 4.5, 9.1 + f * 4.5, 0.9 + (i % 2) * 0.12, 0.98 + (i % 2) * 0.12, PALE); }
  for (let f = 0; f <= 4; f++) box(k.metal, E2, -7.8, 9.6, 4.75 + f * 4.5, 4.9 + f * 4.5, 0.3, 1.2, 0x767d83);
  yield 'library metal';

  // the wall with the banner, seen by somebody who comes up the court
  const W = side([local([L.banner[0]], O)[0], local([L.banner[1]], O)[0]], 0)[0]; // u to the right is the street
  const [H, wide] = [W, 35.1];
  box(k.metal, H, 13, wide / 2 + 0.05, 0.4, L.northTop + 0.3, 0, 0.5, STEEL);
  for (let u = 13.3; u < wide / 2; u += 0.9) box(k.metal, H, u, u + 0.08, 5.8, L.northTop, 0.5, 0.56, shade(STEEL, 0.8), false);
  hangCell(k.art, k.art.cell(300, 640, banner), H, 9.2, 6.6, 6.1, 13.4, 0.14);
  raised(k, H, words('LIED LIBRARY', SANS_FONT, 5.8, 0.85), 8.9, 21.4, 0.05, 0.12, 0x6f7479, 0x565b60, k.metal);
  for (const [u, y] of [[1.4, 16.6], [3.4, 16.6], [5.3, 16.6], [-1.6, 16.6], [5.3, 13], [2.6, 13], [5.3, 9.6]]) { box(k.metal, H, u - 0.52, u + 0.52, y - 0.52, y + 0.52, 0, 0.05, PALE, false); glass.quad(H.p(u - 0.42, y - 0.42, 0.06), H.p(u + 0.42, y - 0.42, 0.06), H.p(u + 0.42, y + 0.42, 0.06), H.p(u - 0.42, y + 0.42, 0.06), 0xffffff, 0, 1, 0, 1); }
  // the low block along its foot, with rows of small square panes
  const base: P2[] = [[-5.5, 0], [19.6, 0], [19.6, 7.2], [2, 7.2], [-5.5, 4]].map(([u, v]) => H.g(u, v));
  k.plain.prism(clockwise(base), 0, 5.6, TAN, false, 0xd9d2c4);
  footprintColliders(b, clockwise(base), 0, 5.6);
  for (const u of [8, 9.1, 10.2, 11.3, 12.4, 13.5]) for (const y of [1.4, 2.3]) { box(k.metal, H, u - 0.24, u + 0.24, y - 0.24, y + 0.24, 7.2, 7.24, 0x4a5257, false); box(k.lamp, H, u - 0.18, u + 0.18, y - 0.18, y + 0.18, 7.22, 7.26, 0xffe0a0, false); }
  // the canopy: a sheet of ribbed metal that bends down toward the street, on two pale ribs, held by rods from the wall
  const bend = (t: number): P2 => [-17 + 22.4 * Math.sin(t * 1.42), 7.6 + 8.2 * Math.cos(t * 1.42)];
  const STEPS = 14;
  for (let i = 0; i < STEPS; i++) {
    const [[ua, ya], [uc, yc]] = [bend(i / STEPS), bend((i + 1) / STEPS)];
    for (let j = 0; j < 9; j++) {
      const c = j % 2 ? 0x9aa1a4 : 0x8d9497;
      k.metal.quad(H.p(ua, ya, j + 1), H.p(uc, yc, j + 1), H.p(uc, yc, j), H.p(ua, ya, j), c);
      k.metal.quad(H.p(uc, yc - 0.12, j + 1), H.p(ua, ya - 0.12, j + 1), H.p(ua, ya - 0.12, j), H.p(uc, yc - 0.12, j), shade(0xb4b7b0, j % 2 ? 0.94 : 1));
    }
    for (const v of [0.2, 4.5, 8.8]) k.plain.bar(H.p(ua, ya - 0.3, v), H.p(uc, yc - 0.3, v), 0.34, 0xd3d3ca);
    if (i % 2 === 0) k.plain.bar(H.p(ua, ya - 0.22, 0), H.p(ua, ya - 0.22, 9), 0.16, 0xd3d3ca);
  }
  for (const [u, t] of [[-12.6, 0.12], [-5.4, 0.4], [2, 0.72]]) { const [eu, ey] = bend(t); k.plain.bar(H.p(u, 20.6, 0.1), H.p(eu, ey, 6.4), 0.2, 0xdcdcd4); }
  for (const u of [-9, -1.5]) { box(k.lamp, H, u - 1.2, u + 1.2, 7.4, 7.6, 0.1, 0.5, 0xfff0cc, false); }
  b.light(0xfff0d0, 14, 24, ...H.p(-6, 9, 5), 0);
  yield 'library canopy';

  // the lower house: grey metal in courses, square panes, a strip of glass along its foot, a glass corner by the doors
  k.metal.prism(S, 0, L.southTop, STEEL);
  roof(b, clockwise(S), L.southTop - 0.4, std(b, { color: 0xd4d0c6, roughness: 0.95 }));
  belt(k.metal, S, L.southTop - 0.25, L.southTop + 0.05, 0.1, PALE);
  footprintColliders(b, S, 0, L.southTop);
  for (let i = 4; i < S.length; i++) {
    const [F, l] = side(S, i);
    if (i === 4 || i === 5) { for (let j = 0, n = Math.round(l / 1.5); j < n; j++) glass.quad(F.p(-l / 2 + (l * j) / n, 0.3, 0.1), F.p(-l / 2 + (l * (j + 1)) / n, 0.3, 0.1), F.p(-l / 2 + (l * (j + 1)) / n, L.southTop - 0.4, 0.1), F.p(-l / 2 + (l * j) / n, L.southTop - 0.4, 0.1), 0xdff0ee, j, j + 1, 0, 7); continue; }
    if (l < 3.5) continue;
    for (let y = 3.6; y < L.southTop - 0.4; y += 0.92) box(k.metal, F, -l / 2, l / 2, y, y + 0.04, 0, 0.02, 0x737a81, false);
    const n = Math.max(1, Math.round(l / 1.5));
    if (i < 11) for (let j = 0; j < n; j++) glass.quad(F.p(-l / 2 + (l * j) / n, 0.4, 0.06), F.p(-l / 2 + (l * (j + 1)) / n, 0.4, 0.06), F.p(-l / 2 + (l * (j + 1)) / n, 3.1, 0.06), F.p(-l / 2 + (l * j) / n, 3.1, 0.06), 0xdff0ee, j, j + 1, 0, 2);
    for (const [y, w, h, step] of [[5.2, 1.7, 0.85, 3.9], [9.8, 0.55, 0.95, 3]]) for (let u = -l / 2 + step / 2; u < l / 2; u += step) { box(k.metal, F, u - w / 2 - 0.08, u + w / 2 + 0.08, y - 0.08, y + h + 0.08, 0, 0.05, PALE, false); glass.quad(F.p(u - w / 2, y, 0.06), F.p(u + w / 2, y, 0.06), F.p(u + w / 2, y + h, 0.06), F.p(u - w / 2, y + h, 0.06), 0xffffff, 0, 1, 0, 1); }
  }
  k.plain.prism(B, 0, L.backTop, 0x7d6a58, false, 0xcdc7bb);
  footprintColliders(b, B, 0, L.backTop);
  const [BF, bl] = side(B, 1);
  for (let j = 0; j < 5; j++) glass.quad(BF.p(bl / 2 - 7.5 + j * 1.5, 7, 0.06), BF.p(bl / 2 - 6 + j * 1.5, 7, 0.06), BF.p(bl / 2 - 6 + j * 1.5, 10.4, 0.06), BF.p(bl / 2 - 7.5 + j * 1.5, 10.4, 0.06), 0xffffff, j, j + 1, 0, 2);
  yield 'library low house';

  // the hall: a wall of glass under the arch, plates that climb with it, the roof itself with its seams
  const { hall: h, vault: v } = L;
  const [X, X0] = [h.x1 - O.x, h.x0 - O.x];
  const D = new Frame(X, L.door.z - O.z, Math.PI / 2); // u to the right is north
  const zs = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => h.z0 + ((h.z1 - h.z0) * i) / n);
  const cut = zs(22);
  for (let i = 0; i < 22; i++) {
    const [za, zc] = [cut[i], cut[i + 1]];
    const [ya, yc] = [vaultAt(za) - 0.6, vaultAt(zc) - 0.6];
    glass.quad([X, 0, zc - O.z], [X, 0, za - O.z], [X, ya, za - O.z], [X, yc, zc - O.z], 0xe6f2f0, 22 - i - 1, 22 - i, 0, (ya + yc) / 7.2);
    // the plates: each column begins a step lower than the one before it toward the south
    const top = Math.min(vaultAt((za + zc) / 2) - 3.4, 25 - Math.floor(i / 2) * 1.5);
    if (i > 1 && i < 18) for (let y = 7.4; y < top - 1; y += 2.05) k.metal.box(X + 0.75, y + 0.95, (za + zc) / 2 - O.z, 0.07, 1.9, 1.05, 0.5, i % 2 ? PALE : 0xb9bdbb);
  }
  for (let y = 7; y < 26; y += 3.6) { const far = [...cut].reverse().find((z) => vaultAt(z) - 1 > y) ?? h.z0; k.metal.bar([X + 0.12, y, h.z0 - O.z], [X + 0.12, y, far - O.z], 0.14, PALE); }
  const at = (t: number, out = 0): P2 => [v.z - O.z + Math.cos(t) * (v.rz + out), v.y + Math.sin(t) * (v.ry + out)];
  const M = 18;
  for (let i = 0; i < M; i++) {
    const [ta, tc] = [v.from + ((v.to - v.from) * i) / M, v.from + ((v.to - v.from) * (i + 1)) / M];
    const [[za, ya], [zc, yc], [ia, ja], [ic, jc]] = [at(ta), at(tc), at(ta, -0.8), at(tc, -0.8)];
    const [w, e] = [X0, X + h.over];
    const n = 20;
    for (let j = 0; j < n; j++) { const [xa, xc] = [w + ((e - w) * j) / n, w + ((e - w) * (j + 1)) / n]; k.metal.quad([xa, ya, za], [xc, ya, za], [xc, yc, zc], [xa, yc, zc], j % 2 ? 0x59626a : 0x505960); }
    k.metal.quad([e, ja, ia], [w, ja, ia], [w, jc, ic], [e, jc, ic], 0x9aa09f);
    k.plain.quad([e, ja, ia], [e, jc, ic], [e, yc, zc], [e, ya, za], PALE);
    k.plain.quad([w, jc, ic], [w, ja, ia], [w, ya, za], [w, yc, zc], 0xa9aeae);
    if (i % 6 === 5) yield 'library roof';
  }
  // its foot: slanted posts with panes between them, over the low house's roof; its back and its north side shut
  const [fz, fy] = at(v.from);
  for (let i = 0; i < 9; i++) {
    const x = X0 + 1.2 + i * 5.6;
    k.metal.bar([x, L.southTop, fz + 2.6], [x, fy, fz], 0.7, 0x59626a);
    if (i < 8) { box(k.metal, new Frame(x + 2.8, fz - 0.2, 0), -2.5, 2.5, L.southTop + 0.1, L.southTop + 0.6, 0, 0.1, PALE, false); for (let j = 0; j < 3; j++) glass.quad([x + 0.3 + j * 1.67, L.southTop + 0.6, fz - 0.1], [x + 1.97 + j * 1.67, L.southTop + 0.6, fz - 0.1], [x + 1.97 + j * 1.67, fy - 0.3, fz - 0.1], [x + 0.3 + j * 1.67, fy - 0.3, fz - 0.1], 0xffffff, j, j + 1, 0, 2); }
  }
  const [tz, ty] = at(v.to);
  k.metal.quad([X + 0.2, L.northTop - 0.6, tz + 0.4], [X0, L.northTop - 0.6, tz + 0.4], [X0, ty, tz + 0.4], [X + 0.2, ty, tz + 0.4], STEEL);
  const shut: P2[] = [];
  for (let i = 0; i <= M; i++) shut.push(at(v.from + ((v.to - v.from) * i) / M, -0.4));
  for (let i = 0; i < M; i++) k.metal.quad([X0 + 0.4, L.southTop - 1, shut[i + 1][0]], [X0 + 0.4, L.southTop - 1, shut[i][0]], [X0 + 0.4, shut[i][1], shut[i][0]], [X0 + 0.4, shut[i + 1][1], shut[i + 1][0]], STEEL);
  // the engine house on the tall one's roof, with a bent roof of its own
  k.metal.box(2738 - O.x, L.northTop + 1.7, 826 - O.z, 26, 3.4, 16, 0, 0x6c747b);
  for (let i = 0; i < 8; i++) { const [za, zc] = [818 + i * 2, 820 + i * 2]; const y = (z: number): number => L.northTop + 3.4 + 2.2 * Math.sin((Math.PI * (z - 817)) / 18); k.metal.quad([2724.4 - O.x, y(zc), zc - O.z], [2751.6 - O.x, y(zc), zc - O.z], [2751.6 - O.x, y(za), za - O.z], [2724.4 - O.x, y(za), za - O.z], i % 2 ? 0x59626a : 0x505960); }
  // the way in
  box(k.metal, D, -8.6, 9.4, 4, 6.6, 0, 0.6, 0x7b8288);
  raised(k, D, words('LIED LIBRARY', BLOCK_FONT, 7, 0.72), 0.6, 5.3, 0.62, 0.1, 0xe8eaea, 0x9da2a4);
  hangCell(k.art, k.art.cell(640, 190, doors(8, '#33454a')), D, 0.4, 0, 14.6, 4, 0.1);
  box(k.plain, D, -10.4, -9.2, 0, 10.6, 0, 5.4, TAN);
  solid(b, D, -10.4, -9.2, 0, 5.4, 0, 10.6);
  const cafe = mallStore('coffee', "Book 'n Bean at Lied Library");
  { const [x, z] = D.g(-3, 2.2); if (cafe) b.shopSpots.push({ ...cafe, position: b.toWorld(x, 0, z), radius: 2.4, label: "Book 'n Bean at Lied Library" }); const [px, pz] = D.g(-5.6, 1.5); standers(b, `${b.def.id}-cafe`, [{ x: px, y: 0, z: pz, yaw: D.yaw, pose: 'talk' }]); }
  { const [x, z] = D.g(5, 2.2); let said = 0; const LINES = ['Five floors, a robot that fetches the books, and one rule: no smoking.', 'Your card has expired. It says here you are a cat.', 'Quiet study is upstairs. Purring counts as talking.', 'The archives have a whole room about casinos. Paper only, no slots.'];
    b.shopSpots.push({ kind: 'talk', position: b.toWorld(x, 0, z), radius: 1.9, label: 'Librarian', hint: 'the quiet desk', say: () => LINES[said++ % LINES.length] }); const [px, pz] = D.g(6.8, 1.4); standers(b, `${b.def.id}-desk`, [{ x: px, y: 0, z: pz, yaw: D.yaw, pose: 'talk' }]); }
  b.light(0xffdca8, 12, 20, ...D.p(0, 5, 7), 0);
  glass.mesh(b, windows(b, '#48686f', '#a9b1b2', 0.62, '#ffd890'));
  // before it: a low wall of concrete plates, seats, palms in stone beds
  lowWall(b, k.plain, arc(2757 - O.x, 879 - O.z, 19.5, 17, -1.35, -0.35, 9), 0.4, () => 1.05, 0xb7b2a7);
  for (const [x, z] of [[2764, 868], [2767.4, 874], [2768, 880.4]]) { k.plain.box(x - O.x, 0.42, z - O.z, 2.2, 0.12, 0.55, 0.9, 0x8d8a83); k.plain.box(x - O.x, 0.2, z - O.z, 1.6, 0.36, 0.4, 0.9, 0xa7a39a); solid(b, new Frame(x - O.x, z - O.z, 0.9), -1.1, 1.1, -0.3, 0.3, 0, 0.48); }
  yield 'library court';
  const green: number[] = [];
  for (const [i, [x, z]] of L.palms.entries()) green.push(DATE, x, z, 7.4 + (i % 3) * 0.6);
  for (const [x, z, s] of [[2763, 859.6, 3.6], [2768.4, 859.8, 3.9], [2774, 859.8, 3.5], [2781, 884, 4.8]]) green.push(LEAF, x, z, s);
  for (const [x, z] of [[2771.8, 880], [2767.6, 888], [2757.4, 901]]) green.push(SHRUB, x, z, 0.8);
  yield* plant(b, green, O, blocked);
  yield* k.finish();
}

// ---- the Flashlight and its two halls

function* arts(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  const [O, A] = [ARTS.origin, ARTS];
  const CREAM = 0xd9cfba;
  slabs(k.plain, local(A.plaza, O), 3.1, 0x969084, 0x6b665c);
  // Artemus Ham Hall: a low house of pale ribs, its whole plaza side bronze glass under a thin gold edge, the stage's box behind
  const ham = local(A.ham.ring, O);
  k.plain.prism(ham, 0, A.ham.top, CREAM, false, 0xc9c2b4);
  footprintColliders(b, ham, 0, A.ham.top);
  const ribs = (F: Frame, l: number, top: number): void => { for (let u = -l / 2 + 0.25; u < l / 2; u += 0.6) box(k.plain, F, u, u + 0.22, 0.3, top, 0, 0.1, 0xe2d9c6, false); };
  for (let i = 0; i < ham.length; i++) { const [F, l] = side(ham, i); if (i && l > 4) ribs(F, l, A.ham.top - 0.8); }
  const g0 = A.ham.stage;
  k.plain.box((g0.x0 + g0.x1) / 2 - O.x, (A.ham.top + g0.top) / 2, (g0.z0 + g0.z1) / 2 - O.z, g0.x1 - g0.x0, g0.top - A.ham.top, g0.z1 - g0.z0, 0, 0xe4dbc9);
  const glass = new Faces();
  const [F, l] = side(ham, 0);
  const n = Math.round(l / 1.45);
  for (let i = 0; i < n; i++) {
    const [ua, uc] = [-l / 2 + (l * i) / n, -l / 2 + (l * (i + 1)) / n];
    glass.quad(F.p(ua, 0.1, 0.12), F.p(uc, 0.1, 0.12), F.p(uc, 8.5, 0.12), F.p(ua, 8.5, 0.12), 0xffffff, i, i + 1, 0, 3);
    box(k.metal, F, ua - 0.05, ua + 0.05, 0, 8.5, 0.1, 0.42, 0x8a6a32);
  }
  for (const y of [2.75, 5.6]) box(k.metal, F, -l / 2, l / 2, y, y + 0.12, 0.12, 0.3, 0x8a6a32);
  box(k.metal, F, -l / 2 - 0.4, l / 2 + 0.4, 8.5, 9.1, -0.2, 1, 0xa9803a);
  box(k.plain, F, -l / 2 - 0.6, l / 2 + 0.6, 9.1, 9.7, -1, 1.5, 0xe6dfcf);
  const pair = k.art.cell(220, 240, doors(2, '#3a2c1c'));
  for (const u of [-9.6, 0.4, 10.2]) hangCell(k.art, pair, F, u, 0, 2.7, 2.75, 0.44);
  glass.mesh(b, windows(b, '#4a3a26', '#7a5d2c', 0.55, '#ffc470'));
  // (its name is on a low wall of red stone at the south end)
  const N1 = new Frame(3000.6 - O.x, 545.4 - O.z, Math.PI / 2);
  box(k.plain, N1, -3.6, 3.6, 0, 1.35, -0.25, 0.25, 0x7f4a3e);
  raised(k, N1, words('ARTEMUS W. HAM CONCERT HALL', ROMAN_FONT, 6.2, 0.36), 0, 0.72, 0.26, 0.03, 0xe9d9c0, 0xb99a78);
  solid(b, N1, -3.6, 3.6, -0.25, 0.25, 0, 1.35);
  yield 'ham hall';
  // the Judy Bayley Theatre: ribbed walls, a deep porch, the tower over its stage
  const bay = local(A.bayley.ring, O);
  k.plain.prism(bay, 0, A.bayley.top, CREAM, false, 0xc9c2b4);
  footprintColliders(b, bay, 0, A.bayley.top);
  for (let i = 0; i < bay.length; i++) { const [G, w] = side(bay, i); if (w > 4) ribs(G, w, A.bayley.top - 0.5); }
  belt(k.plain, bay, A.bayley.top - 0.5, A.bayley.top + 0.1, 0.25, 0xe9e1d0);
  const g1 = A.bayley.stage;
  k.plain.box((g1.x0 + g1.x1) / 2 - O.x, (A.bayley.top + g1.top) / 2, (g1.z0 + g1.z1) / 2 - O.z, g1.x1 - g1.x0, g1.top - A.bayley.top, g1.z1 - g1.z0, 0, 0xd3c8b2);
  const T = side(bay, bay.length - 1)[0]; // it looks west over the plaza
  box(k.plain, T, -8, 8, 0, 4.4, 0.1, 0.3, 0x3a2f28);
  const red = k.art.cell(200, 230, (g, w, h, dark) => { fill(g, dark ? '#a82018' : '#8e1c16', 0, 0, w, h); fill(g, '#2a1612', w * 0.49, 0, w * 0.02, h); for (const x of [0.12, 0.62]) fill(g, dark ? '#ffd898' : '#3a4a50', w * x, h * 0.12, w * 0.26, h * 0.34); fill(g, '#d8c8a0', w * 0.42, h * 0.52, w * 0.03, h * 0.2); fill(g, '#d8c8a0', w * 0.55, h * 0.52, w * 0.03, h * 0.2); });
  for (const u of [-5, 0, 5]) hangCell(k.art, red, T, u, 0, 2.4, 2.9, 0.34);
  box(k.plain, T, -9, 9, 4.4, 5, 0, 2.6, 0xe9e1d0);
  raised(k, T, words('JUDY BAYLEY THEATRE', ROMAN_FONT, 11, 0.8), 0, 6.2, 0.12, 0.12, 0x5a4638, 0x3a2c22, k.plain);
  for (const u of [-6, 0, 6]) box(k.lamp, T, u - 0.5, u + 0.5, 4.32, 4.4, 1.2, 1.7, 0xfff0cc, false);
  yield 'bayley theatre';

  // the Flashlight: two dozen black plates round a middle, dim gray toward the foot so its lamps have something to light
  const steel = new Faces();
  const { x, z, fins } = A.light;
  const [cx, cz] = [x - O.x, z - O.z];
  for (let i = 0; i < fins; i++) {
    const a = (i / fins) * Math.PI * 2;
    const [sx, sz] = [Math.cos(a), Math.sin(a)];
    const swell = i === 0 ? 1 : i === 1 || i === fins - 1 ? 0.55 : 0; // the switch looks east
    const p = (r: number, y: number, t: number): P3 => [cx + sx * r - sz * t, y, cz + sz * r + sx * t];
    for (let j = 1; j < FIN.length; j++) {
      const [[y0, r0, s0], [y1, r1, s1]] = [FIN[j - 1], FIN[j]];
      const [a0, a1] = [r0 + s0 * swell, r1 + s1 * swell];
      const tone = (y: number): number => shade(0x36373a, 1 - 0.55 * Math.min(1, y / 9));
      const c = tone((y0 + y1) / 2);
      steel.quad(p(0.3, y0, -0.03), p(a0, y0, -0.03), p(a1, y1, -0.03), p(0.3, y1, -0.03), c);
      steel.quad(p(a0, y0, 0.03), p(0.3, y0, 0.03), p(0.3, y1, 0.03), p(a1, y1, 0.03), c);
      steel.quad(p(a0, y0, -0.03), p(a0, y0, 0.03), p(a1, y1, 0.03), p(a1, y1, -0.03), shade(c, 1.35));
    }
  }
  steel.post(cx, cz, 0.62, 0.1, 11.3, 0x141517, 14);
  steel.post(cx, cz, 1.2, 11, 11.25, 0x1d1e20, 24);
  steel.mesh(b, paint(b, { roughness: 0.62, metalness: 0.35 }, 0, 9, 1));
  k.plain.post(cx, cz, 2.05, 0.05, 0.14, 0x6d6a64, 28);
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * Math.PI * 2; k.lamp.box(cx + Math.cos(a) * 1.95, 0.2, cz + Math.sin(a) * 1.95, 0.22, 0.1, 0.22, -a, 0xfff4dc); }
  b.collider(cx - 1.25, cx + 1.25, cz - 1.25, cz + 1.25, 0, A.light.high, true);
  b.light(0xfff0d8, 10, 14, cx + 3, 2.4, cz + 2, 0);
  let said = 0;
  const LINES = ['A flashlight 38 feet tall, standing on its lens. Lou checks for a string to chase.', 'Claes Oldenburg and Coosje van Bruggen, 1981. In a town of lights, it points at the ground.', 'Seventy-four thousand pounds of black steel. The switch is on the east side, and stuck.'];
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(cx + 0.4, 0, cz + 3), radius: 2, label: 'The Flashlight', hint: 'read the plaque', say: () => LINES[said++ % LINES.length] });
  k.plain.box(cx + 1.4, 0.5, cz + 2.5, 0.7, 0.06, 0.5, 0.3, 0x9a8a5a); k.plain.box(cx + 1.4, 0.26, cz + 2.5, 0.1, 0.5, 0.1, 0, 0x4a4a4a);
  yield 'the flashlight';
  // pebbled tubs, benches, olives
  for (const [tx, tz, r] of [[3001.4, 512, 0.75], [3001.4, 519.8, 0.6], [3001.6, 537.6, 0.75], [3014, 514.6, 0.9], [3014.4, 541, 0.9], [3014, 533.4, 0.6]]) { k.plain.post(tx - O.x, tz - O.z, r, 0, 0.75, 0x9d9484, 14, r * 1.12); k.plain.post(tx - O.x, tz - O.z, r * 0.95, 0.7, 0.77, 0x5b4632, 14); b.collider(tx - O.x - r, tx - O.x + r, tz - O.z - r, tz - O.z + r, 0, 0.78); }
  for (const [tx, tz, a] of [[3003, 524, Math.PI / 2], [3015, 526.5, Math.PI / 2], [3008, 510, 0], [3008.6, 547, 0]]) { const S = new Frame(tx - O.x, tz - O.z, a); box(k.plain, S, -1.1, 1.1, 0.38, 0.5, -0.26, 0.26, 0xa79f90); for (const s of [-0.75, 0.75]) box(k.plain, S, s - 0.12, s + 0.12, 0, 0.38, -0.2, 0.2, 0x8c8578); solid(b, S, -1.1, 1.1, -0.26, 0.26, 0, 0.5); }
  const green: number[] = [];
  for (const [tx, tz, s] of [[2999.4, 515.4, 4.6], [2999.8, 541.6, 4.8], [3016, 519, 5.2], [3016.2, 537.4, 5], [3004, 508.6, 4.4], [3013, 550, 5]]) green.push(LEAF, tx, tz, s);
  for (const [tx, tz] of [[3014, 514.6], [3014.4, 541], [3001.4, 512]]) green.push(SHRUB, tx, tz, 0.6);
  yield* plant(b, green, O, blocked);
  yield* k.finish();
}


/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => clear.blocks(x, z, r) || clear.paved(x, z, 0.9);
  const ids: string[] = [];
  for (const [t, vertices, piece] of [[LIED, 60000, library], [ARTS, 30000, arts]] as const) ids.push(...await raiseDistrict(tidy, { id: t.id, zone: t.zone, origin: t.origin, site: t.site, seenFrom: 700, near: { loadM: 700, keepM: 900 }, paving: null, estimate: { vertices, geometryMB: vertices / 18000, canvasMB: 14 }, pieces: [(b: DistrictBuilder) => piece(b, blocked)] }));
  return ids;
}
