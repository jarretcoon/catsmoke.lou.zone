// Three towers of flats downtown, a district each, after photographs: The Ogden with its lit garage and the letters down its front, Newport Lofts with the brown
// screens round its foot and the tilted roof, Soho Lofts with its curved gables. Residents only upstairs; each has a counter at its street door.
// Numbers: downtownTowersPlan.ts; the walls of flats: flatsKit.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mallStore } from '../world/mallCatalogs.ts';
import { NARROW_FONT, SANS_FONT, words } from './boneyardKit.ts';
import { clear, raised, shade } from './civicKit.ts';
import { DOORS, NEWPORT, OGDEN, SOHO, SOHO_TOP } from './downtownTowersPlan.ts';
import type { P2, Tower } from './downtownTowersPlan.ts';
import { flats, flatsPaint } from './flatsKit.ts';
import { Frame, Kit, box, hangCell, plate, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P3 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders, roof } from './heroNynyKit.ts';
import { std } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { FAN, LEAF, SHRUB, plant } from './plantingKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { clockwise } from './towerGlass.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const own = (t: Tower, r: readonly P2[]): P2[] => r.map(([x, z]) => [x - t.origin.x, z - t.origin.z] as const);
/** The wall between two corners of an outline: a frame at its middle that looks out of it, and its length. */
function side(ring: readonly P2[], i: number): [Frame, number] {
  const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return [new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0]))), l];
}
const WHITE = 0xf2efe8;
const DARK = 0x2a2624;

/** The flats of a tower, its roof with a rim, and what stops a cat up there. */
function* shaft(b: DistrictBuilder, t: Tower, high = t.flats.top): Generator<string> {
  const [glass, plain] = [new Faces(), new Faces()];
  const o = { ...t.flats, walls: t.flats.walls.map(([p, s]): readonly [P2, string] => [own(t, [p])[0], s]) };
  yield* flats(glass, plain, o);
  const ring = o.walls.map(([p]) => p);
  belt(plain, ring, high - 0.4, high + 0.5, 0.55, o.slab);
  belt(plain, ring, high + 0.5, high + 1.3, 0.3, o.pier);
  roof(b, clockwise(ring), high + 0.4, std(b, { color: 0xb5b0a6, roughness: 0.95 }));
  glass.mesh(b, flatsPaint(b, o));
  plain.mesh(b, washed(b, { roughness: 0.82, vertexColors: true }, 0.17));
  footprintColliders(b, ring, t.flats.foot, high, 6);
  yield 'flats shaft';
}

// ---- pictures

/** An opening in a garage: a beam, a column, the lamps on its ceiling. */
const gap = (n: number): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#c9972f' : '#4b463a', 0, 0, w, h);
  fill(g, dark ? '#f1c95a' : '#6b6450', 0, 0, w, h * 0.3);
  for (let i = 0; i < 3; i++) fill(g, dark ? '#8f6a20' : '#37342c', w * (0.1 + ((i * 37 + n * 23) % 80) / 100), 0, w * 0.05, h);
  fill(g, dark ? '#fff6cf' : '#a79c78', w * (0.2 + (n % 3) * 0.2), h * 0.1, w * 0.26, h * 0.07);
  fill(g, dark ? '#5d4a22' : '#2b2925', 0, h * 0.7, w, h * 0.3);
  for (let i = 0; i < 2; i++) fill(g, ['#7d8a96', '#8c3b34', '#c8c8c4', '#2f4a6a'][(n + i) % 4], w * (0.16 + i * 0.44), h * 0.58, w * 0.3, h * 0.22);
  g.strokeStyle = dark ? '#a99f8a' : '#d9d3c5'; g.lineWidth = 5; g.strokeRect(0, 0, w, h);
};
const diamond: Paint = (g, w, h) => {
  fill(g, '#ece6da', 0, 0, w, h);
  g.strokeStyle = '#4a423b'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10);
  g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, h * 0.24); g.lineTo(w * 0.62, h / 2); g.lineTo(w / 2, h * 0.76); g.lineTo(w * 0.38, h / 2); g.closePath(); g.stroke();
};
/** A shop's window on the street: a dark frame, a lattice over it, a room behind. */
const front = (n: number, frame: string): Paint => (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#ffe2b0' : '#6c7a82'); s.addColorStop(1, dark ? '#a8743e' : '#37424a');
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) fill(g, dark ? ['#7a4a2c', '#5a6a72', '#94603a'][(i + n) % 3] : '#2c3439', w * (0.06 + i * 0.19), h * (0.5 + ((i * 7 + n) % 4) * 0.05), w * 0.13, h * 0.5);
  if (!dark) { g.fillStyle = 'rgba(205,225,235,0.22)'; g.beginPath(); g.moveTo(w * 0.1, h); g.lineTo(w * 0.4, 0); g.lineTo(w * 0.56, 0); g.lineTo(w * 0.26, h); g.fill(); }
  for (let i = 0; i <= 4; i++) fill(g, frame, (w * i) / 4 - 3, 0, 6, h);
  for (const y of [0.02, 0.26, 0.98]) fill(g, frame, 0, h * y - 3, w, 6);
  g.strokeStyle = frame; g.lineWidth = 2.5;
  for (let i = 0; i < 10; i++) { const x = (w * (i + 0.5)) / 10; g.beginPath(); g.moveTo(x, h * 0.05); g.lineTo(x + w * 0.035, h * 0.14); g.lineTo(x, h * 0.23); g.lineTo(x - w * 0.035, h * 0.14); g.closePath(); g.stroke(); }
};
/** The Ogden's doors: two arches with a lattice, and the frame of pink light round the glass. */
const arches: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#e6cfa8' : '#e4ddcf', 0, 0, w, h);
  for (const x of [0.03, 0.52]) {
    const [l, r, top] = [w * x, w * (x + 0.45), h * 0.2];
    g.fillStyle = dark ? '#4a2f3c' : '#37323a';
    g.beginPath(); g.moveTo(l, h); g.lineTo(l, top + h * 0.12); g.quadraticCurveTo((l + r) / 2, top - h * 0.16, r, top + h * 0.12); g.lineTo(r, h); g.fill();
    g.strokeStyle = dark ? '#a18a70' : '#7d7466'; g.lineWidth = 1.6;
    for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo(l + ((r - l) * i) / 26, h * 0.36); g.lineTo(l + ((r - l) * (i + 2)) / 26, h * 0.2); g.stroke(); }
    fill(g, '#24211f', l, h * 0.35, r - l, 6);
    // the glow, and the doors in it
    fill(g, dark ? '#ff3fd4' : '#d05ab8', l + w * 0.035, h * 0.4, r - l - w * 0.07, h * 0.6);
    fill(g, dark ? '#ffd9a0' : '#59646a', l + w * 0.065, h * 0.47, r - l - w * 0.13, h * 0.53);
    fill(g, dark ? '#b98850' : '#3c464c', l + w * 0.065, h * 0.74, r - l - w * 0.13, h * 0.26);
    for (let i = 0; i <= 4; i++) fill(g, '#2a2624', l + w * 0.065 + ((r - l - w * 0.13) * i) / 4 - 3, h * 0.47, 6, h * 0.53);
    for (const k of [0.46, 0.54]) fill(g, '#e8e6e0', l + (r - l) * k - 2, h * 0.66, 4, h * 0.16);
  }
};
const letter = (s: string): Paint => (g, w, h, dark) => {
  fill(g, '#1d1b1b', 0, 0, w, h);
  type(g, s, w / 2, h / 2, w * 0.66, h * 0.86, { font: "bold 100px 'Arial Narrow', Arial, sans-serif", color: dark ? '#fffdf2' : '#f3f0e6' });
};
/** The screen round Newport's garage: brown metal with rows of holes, in panels. */
const screen: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#3a302c' : '#6a5b54', 0, 0, w, h);
  g.fillStyle = dark ? '#8a6a44' : '#3f3632';
  for (let y = 4; y < h; y += 6) for (let x = 3; x < w; x += 5) g.fillRect(x, y, 3, 3);
  g.fillStyle = '#4c413c';
  for (let i = 0; i <= 5; i++) g.fillRect((w * i) / 5 - 1, 0, 3, h);
  for (let i = 0; i <= 7; i++) g.fillRect(0, (h * i) / 7 - 1, w, 3);
};
const glassDoor: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#f2d6a4' : '#4a565e', 0, 0, w, h);
  fill(g, dark ? '#b88a54' : '#333c42', 0, h * 0.6, w, h * 0.4);
  if (!dark) { g.fillStyle = 'rgba(200,220,232,0.25)'; g.beginPath(); g.moveTo(w * 0.05, h); g.lineTo(w * 0.35, 0); g.lineTo(w * 0.55, 0); g.lineTo(w * 0.25, h); g.fill(); }
  for (let i = 0; i <= 4; i++) fill(g, '#dcdedf', (w * i) / 4 - 3, 0, 6, h);
  for (const y of [0.02, 0.3, 0.98]) fill(g, '#dcdedf', 0, h * y - 3, w, 6);
  for (const x of [0.47, 0.53]) fill(g, '#ffffff', w * x - 2, h * 0.55, 4, h * 0.18);
};

/** The person at a street door, and what is sold there. */
function desk(b: DistrictBuilder, t: Tower, ring: readonly P2[]): Frame {
  const d = DOORS.find((q) => q.tower === t)!;
  const [F] = side(ring, d.wall);
  const D = F.at(d.u, 0);
  const sells = mallStore(d.sort, d.name);
  if (sells) b.shopSpots.push({ ...sells, position: b.toWorld(...([D.g(0, 2.1)[0], 0, D.g(0, 2.1)[1]] as [number, number, number])), radius: 2.4, label: d.name });
  const [x, z] = D.g(2.7, 1.3);
  standers(b, t.id, [{ x, y: 0, z, yaw: D.yaw, pose: 'talk' }]);
  b.light(0xffe2b4, 6, 12, ...D.p(0, 3.6, 3), 0);
  return D;
}

// ---- The Ogden

function* ogden(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  const [t, foot] = [OGDEN, OGDEN.flats.foot];
  const ring = own(t, t.ring);
  const [gaps, small] = [[0, 1, 2, 3].map((n) => k.art.cell(190, 60, gap(n))), [4, 5].map((n) => k.art.cell(60, 76, gap(n)))];
  const [panel, shops] = [k.art.cell(150, 74, diamond), [0, 1, 2].map((n) => k.art.cell(300, 240, front(n, '#2b2725')))];
  k.plain.prism(ring, 0, foot + 0.9, WHITE);
  roof(b, clockwise(ring), foot, std(b, { color: 0xc9c2b4, roughness: 0.95 }));
  footprintColliders(b, ring, 0, foot + 0.9);
  yield 'ogden block';
  for (let i = 0; i < ring.length; i++) {
    const [F, l] = side(ring, i);
    const n = Math.max(1, Math.round(l / 7.4));
    const mid = i === 0 ? DOORS[0].u : 1e9;
    for (let j = 0; j < n; j++) {
      const u = (l * (j + 0.5)) / n - l / 2;
      const w = l / n;
      const door = Math.abs(u - mid) < 6.4;
      for (let r = 0; r < 5; r++) {
        const y = 7.7 + r * 3.05;
        if (door && r < 5 && Math.abs(u - mid) < 3) continue;
        if ((j + (i === 1 ? 1 : 0)) % 3 === 1 && i !== 4) for (const s of [-1.9, -0.65, 0.65, 1.9]) hangCell(k.art, small[(j + r) % 2], F, u + s * (w / 7.4), y, 0.95, 1.6, 0.03);
        else hangCell(k.art, gaps[(j * 3 + r) % 4], F, u, y, w * 0.78, 1.6, 0.03);
      }
      hangCell(k.art, panel, F, u, foot - 1.75, 2.5, 1.3, 0.04);
      if (door) continue;
      if (i !== 2) hangCell(k.art, shops[j % 3], F, u, 0.55, w * 0.76, 4.4, 0.04);
      // the pier between two windows: a dark blade on it, a lamp that lights the wall
      const p = u - w / 2;
      if (Math.abs(p - mid) < 7) continue; // (the doors' own pillars stand there)
      box(k.plain, F, p - 0.55, p + 0.55, 0, 6.1, 0, 0.34, 0xe3dccd, false);
      box(k.plain, F, p - 0.16, p + 0.16, 3.6, 6.4, 0.34, 0.62, DARK);
      box(k.lamp, F, p - 0.12, p + 0.12, 6.7, 6.95, 0, 0.3, 0xffd48a, false);
      box(k.plain, F, p - 0.1, p + 0.1, foot - 2.4, foot - 0.4, 0, 0.45, 0x6b4a35);
    }
    if (i % 2) yield 'ogden garage';
  }
  belt(k.plain, ring, 6.2, 6.6, 0.32, 0xe0d8c8);
  belt(k.plain, ring, foot + 0.4, foot + 1, 0.4, 0xf6f3ec);
  belt(k.plain, ring, 0, 0.5, 0.12, 0x9b9284);
  // the doors under their roof, and the five letters, each on two faces of a wedge, a black board beside each
  const D = desk(b, t, ring);
  hangCell(k.art, k.art.cell(640, 330, arches), D, 0, 0, 11.6, 6, 0.05);
  box(k.plain, D, -7.4, 7.4, 6.75, 7.2, 0, 2.7, 0x3a2c26);
  for (let u = -7; u <= 7; u += 0.9) box(k.plain, D, u - 0.07, u + 0.07, 6.5, 6.75, 0.1, 2.6, 0x5a4338);
  for (const u of [-6.3, 6.3]) { box(k.plain, D, u - 0.5, u + 0.5, 0, 6.5, 0, 0.5, 0xe3dccd, false); box(k.lamp, D, u - 0.15, u + 0.15, 4.9, 5.2, 0.5, 0.7, 0xffd48a, false); raised(k, D, words('150', NARROW_FONT, 0.85, 0.5), u, 3.7, 0.52, 0.05, 0x4a423b, 0x4a423b); }
  for (const [r, s] of ['O', 'G', 'D', 'E', 'N'].entries()) {
    const [y0, h] = [20.6 - r * 3.15, 2.75];
    const cell = k.art.cell(120, 236, letter(s));
    const at = (u: number, y: number, v: number): P3 => D.p(u, y, v);
    k.art.quad(cell, at(-1.35, y0 + h, 0.8), at(0, y0 + h, 2.15), at(0, y0, 2.15), at(-1.35, y0, 0.8));
    k.art.quad(cell, at(0, y0 + h, 2.15), at(1.35, y0 + h, 0.8), at(1.35, y0, 0.8), at(0, y0, 2.15));
    k.plain.prism([D.g(-1.34, 0), D.g(1.34, 0), D.g(1.34, 0.77), D.g(0, 2.11), D.g(-1.34, 0.77)], y0 + 0.01, y0 + h - 0.01, 0x1d1b1b, true);
    const q = r % 2 ? -1 : 1;
    box(k.plain, D, Math.min(q * 1.35, q * 4.7), Math.max(q * 1.35, q * 4.7), y0 + 0.35, y0 + h - 0.35, 0.05, 0.6, 0x2b2829);
  }
  b.light(0xfff4e0, 14, 18, ...D.p(0, 13, 5), 0);
  yield 'ogden letters';
  const green: number[] = [];
  const [F, l] = side(ring, 0);
  for (let u = -l / 2 + 5; u < l / 2 - 3; u += 11) { if (Math.abs(u - DOORS[0].u) < 6) continue; const [x, z] = F.g(u, 4.6); green.push(LEAF, x + t.origin.x, z + t.origin.z, 4.4); }
  yield* plant(b, green, t.origin, blocked);
}
/** The lights on the Ogden's roof line. */
function* ogdenTop(b: DistrictBuilder): Generator<string> {
  yield* shaft(b, OGDEN);
  const k = Kit.of(b, 'block');
  const ring = own(OGDEN, OGDEN.flats.walls.map(([p]) => p));
  const y = OGDEN.flats.top + 1.35;
  for (let i = 0; i < ring.length; i++) {
    const [F, l] = side(ring, i);
    for (let u = -l / 2 + 0.8; u < l / 2; u += 2.6) box(k.glow, F, u - 0.12, u + 0.12, y, y + 0.22, 0, 0.24, 0xffe9b8, false);
  }
  for (const [s0, w, d, h] of [[-26, 14, 11, 5.2], [0, 20, 12, 6.4], [27, 12, 10, 4.6]]) { const [F] = side(own(OGDEN, OGDEN.ring), 0); box(k.plain, F, s0 - w / 2, s0 + w / 2, OGDEN.flats.top + 0.4, OGDEN.flats.top + h, -21 - d / 2, -21 + d / 2, 0xe4ddcf); }
  yield* k.finish();
}

// ---- Newport Lofts

function* newport(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const [t, foot] = [NEWPORT, NEWPORT.flats.foot];
  const ring = own(t, t.ring);
  const CONCRETE = 0xa9a5a0;
  k.plain.prism(ring, 0, foot, CONCRETE);
  roof(b, clockwise(ring), foot + 0.02, std(b, { color: 0xb8b4ac, roughness: 0.95 }));
  footprintColliders(b, ring, 0, foot);
  const [mesh, shops] = [k.art.cell(250, 420, screen), [3, 4].map((n) => k.art.cell(300, 220, front(n, '#e2e3e4')))];
  yield 'newport foot';
  for (let i = 0; i < 4; i++) {
    const [F, l] = side(ring, i);
    const e = l / 2;
    for (const s of [-1, 1]) {
      const u = s * (e - 6);
      box(k.plain, F, u - 5.8, u + 5.8, 7.2, foot - 0.6, 0, 0.3, 0x5b4e48);
      hangCell(k.art, mesh, F, u, 7.3, 11.4, foot - 8, 0.34);
      // the white louvers beside the screen, the pier beside them
      const v = s * (e - 12.8);
      for (let y = 7.6; y < foot - 1; y += 0.55) box(k.plain, F, v - 0.55, v + 0.55, y, y + 0.16, 0, 0.5, 0xe6e6e6);
      for (const [q, c] of [[-e + 5.5, 0], [e - 5.5, 1]] as const) if ((s > 0) === (c === 1)) hangCell(k.art, shops[c], F, q, 0.4, 8.4, 4.6, 0.05);
      const q = s * (e - 5.6);
      box(k.plain, F, q - 5.2, q + 5.2, 5.35, 5.6, 0, 1.7, 0xf0f0f0);
      for (const d of [-4.6, 4.6]) k.metal.bar(F.p(q + d, 5.6, 1.6), F.p(q + d, 7, 0.1), 0.06, 0xd0d3d6);
    }
    // the cast walls in the middle: joints, and a rail of five bars near the ground
    for (const y of [6.6, 11.4, 16.2, 21]) box(k.plain, F, -10.6, 10.6, y, y + 0.06, 0, 0.02, 0x7d7975, false);
    for (const u of [-10.4, -3.6, 3.6, 10.4]) box(k.plain, F, u - 0.03, u + 0.03, 0, foot, 0, 0.02, 0x7d7975, false);
    for (const s of [-1, 1]) for (let j = 0; j < 5; j++) box(k.metal, F, Math.min(s * 4, s * 9.6), Math.max(s * 4, s * 9.6), 1.6 + j * 0.2, 1.65 + j * 0.2, 0, 0.06, 0xb7babd, false);
    if (i % 2) yield 'newport walls';
  }
  belt(k.plain, ring, foot - 0.6, foot, 0.4, 0xdcdadb);
  const D = desk(b, t, ring);
  // the door: a frame of dark concrete, the name over it, glass below
  box(k.plain, D, -3.6, 3.6, 4.7, 11.2, 0, 1.1, 0xc9ccd4);
  for (const s of [-1, 1]) box(k.plain, D, s * 2.35 - 0.35, s * 2.35 + 0.35, 0, 9.4, 0, 1.6, 0x77766d, false);
  box(k.plain, D, -2.7, 2.7, 8.6, 9.4, 0, 1.6, 0x77766d);
  hangCell(k.art, k.art.cell(320, 330, glassDoor), D, 0, 0, 4, 4.6, 0.12);
  raised(k, D, words('NEWPORT', SANS_FONT, 3.3, 0.42), 0, 6.5, 1.12, 0.09, 0xe8eaec, 0x9a9da0);
  box(k.lamp, D, -1.8, 1.8, 8.4, 8.5, 1.15, 1.35, 0xfff0d0, false);
  solid(b, D, -2.75, -1.95, 0, 1.6, 0, 9.4);
  solid(b, D, 1.95, 2.75, 0, 1.6, 0, 9.4);
  yield 'newport door';
}
function* newportTop(b: DistrictBuilder): Generator<string> {
  yield* shaft(b, NEWPORT);
  const k = Kit.of(b, 'block');
  const top = NEWPORT.flats.top;
  const ring = own(NEWPORT, NEWPORT.flats.walls.map(([p]) => p));
  // the comb along the rim
  for (let i = 0; i < 4; i++) {
    const [F, l] = side(ring, i);
    for (let u = -l / 2 + 0.6; u < l / 2; u += 1.9) box(k.plain, F, u - 0.12, u + 0.12, top + 1.2, top + 2.5, -0.3, 0.9, 0xf2f2f2, false);
    box(k.plain, F, -l / 2, l / 2, top + 2.5, top + 2.7, 0.3, 0.9, 0xf2f2f2);
  }
  // the house on the roof, and over it the lattice that leans toward Hoover Avenue
  const [F] = side(ring, 2);
  box(k.plain, F, -11, 11, top + 0.4, top + 5.6, -32, -12, 0xd8d4d8);
  const at = (u: number, s: number): P3 => F.p(u, top + 6.4 + s * 4.6, -34 + s * 26);
  for (let u = -17; u <= 17.01; u += 34 / 14) k.plain.bar(at(u, 0), at(u, 1), 0.22, 0xf6f6f6);
  for (let s = 0; s <= 1.001; s += 1 / 10) k.plain.bar(at(-17, s), at(17, s), s < 0.01 || s > 0.99 ? 0.4 : 0.2, 0xf6f6f6);
  for (const [u, s] of [[-11, 0.25], [11, 0.25], [-11, 0.85], [11, 0.85]]) k.plain.bar(F.p(u, top + 0.4, -34 + s * 26), at(u, s), 0.4, 0xe4e4e6);
  yield 'newport roof';
  yield* k.finish();
}

// ---- Soho Lofts

function* soho(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  const [t, foot] = [SOHO, SOHO.flats.foot];
  const ring = own(t, t.ring);
  k.plain.prism(ring, 0, foot, 0xf1ede4);
  footprintColliders(b, ring, 0, foot);
  const shops = [0, 1, 2].map((n) => k.art.cell(300, 210, front(n, '#3a3f3d')));
  yield 'soho foot';
  for (const i of [0, 2, 4, 6]) {
    const [F, l] = side(ring, i);
    const n = l > 40 ? 8 : 2;
    const w = l / n;
    for (let j = 0; j <= n; j++) box(k.plain, F, j * w - l / 2 - 0.45, j * w - l / 2 + 0.45, 0, SOHO_TOP.rail + (j === 0 || j === n ? 1 : 0.5), 0, 0.42, 0xf7f4ec, false);
    for (let j = 0; j < n; j++) {
      const u = w * (j + 0.5) - l / 2;
      hangCell(k.art, shops[j % 3], F, u, 0.4, w * 0.66, 4, 0.05);
      box(k.plain, F, u - w * 0.36, u + w * 0.36, 4.5, 4.72, 0, 0.7, 0xdedace);
      // the blank wall over the shops: a frame in each bay, and a louvered shaft in two
      for (const y of [6.4, 15.2]) for (const [u0, u1, y0, y1] of [[-0.4, 0.4, y, y + 0.08], [-0.4, 0.4, y + 7.6, y + 7.68], [-0.4, -0.392, y, y + 7.6], [0.392, 0.4, y, y + 7.6]]) box(k.plain, F, u + u0 * w, u + u1 * w, y0, y1, 0, 0.05, 0xd0cabd, false);
      if (n > 4 && (j === 1 || j === 6)) for (let y = 7; y < 22; y += 0.5) box(k.plain, F, u - 1, u + 1, y, y + 0.14, 0, 0.12, 0x9aa09f, false);
    }
    // the middle of a long side rises in a curve
    if (n === 8) {
      const arc = Array.from({ length: 17 }, (_, q): P2 => { const a = (q / 16) * Math.PI; return [Math.cos(a) * -w * 0.94, SOHO_TOP.rail + Math.sin(a) * (SOHO_TOP.gable - SOHO_TOP.rail)]; });
      plate(k.plain, F, [[-w, SOHO_TOP.to], [w, SOHO_TOP.to], [w, SOHO_TOP.rail], ...[...arc].reverse(), [-w, SOHO_TOP.rail]], 0.44, 0xf7f4ec, 0.9);
    }
    yield 'soho walls';
  }
  belt(k.plain, ring, 5.5, 5.9, 0.25, 0xe2ddd0);
  belt(k.plain, ring, foot - 0.4, foot, 0.2, 0xe2ddd0);
  const D = desk(b, t, ring);
  hangCell(k.art, k.art.cell(320, 210, glassDoor), D, 0, 0, 5.4, 3.6, 0.09);
  box(k.plain, D, -3, 3, 3.75, 4.6, 0, 0.5, 0x2f5f3a);
  raised(k, D, words('SOHO CORNER GROCERY', NARROW_FONT, 5.2, 0.4), 0, 4.17, 0.5, 0.05, 0xfff4d6, 0xd9c48a);
  yield 'soho door';
  const green: number[] = [];
  const [F, l] = side(ring, 0);
  for (const u of [-34, -30.6, -12, -9, -6, 9, 12, 15, 33]) { if (Math.abs(u) > l / 2 - 2 || Math.abs(u - DOORS[2].u) < 4) continue; const [x, z] = F.g(u, 2.6); green.push(FAN, x + t.origin.x, z + t.origin.z, 11 + (Math.abs(u) % 3), SHRUB, x + t.origin.x + 1, z + t.origin.z + 0.5, 0.45); }
  yield* plant(b, green, t.origin, blocked);
}
function* sohoTop(b: DistrictBuilder): Generator<string> {
  const [t, S] = [SOHO, SOHO_TOP];
  yield* shaft(b, t, S.to);
  const k = Kit.of(b, 'block');
  const ring = own(t, t.ring);
  // the two topmost floors: tall windows in the middle bays, two decks of balconies in the others
  const glass = new Faces();
  k.plain.prism(ring, S.from, S.to, 0xf1ede4);
  for (const i of [0, 2, 4, 6]) {
    const [F, l] = side(ring, i);
    const n = l > 40 ? 8 : 2;
    const w = l / n;
    for (let j = 0; j < n; j++) {
      const u = w * (j + 0.5) - l / 2;
      const tall = n === 8 && (j === 3 || j === 4);
      const half = w * (tall ? 0.36 : 0.32);
      glass.quad(F.p(u - half, S.from + 0.5, 0.06), F.p(u + half, S.from + 0.5, 0.06), F.p(u + half, S.to - 0.7, 0.06), F.p(u - half, S.to - 0.7, 0.06), 0xffffff, (i * 9 + j) * 8, (i * 9 + j) * 8 + 2, 0, 1.6);
      if (tall) continue;
      for (const y of [S.from + 0.2, S.from + 3.4]) { box(k.plain, F, u - half - 0.3, u + half + 0.3, y - 0.2, y + 0.06, 0, 1.5, 0xe9e6de); for (const [a, c] of [[y + 0.2, y + 0.9], [y + 0.98, y + 1.04]]) box(k.metal, F, u - half - 0.3, u + half + 0.3, a, c, 1.42, 1.47, 0x7f8d8c, false); }
    }
  }
  glass.mesh(b, flatsPaint(b, t.flats));
  yield 'soho crown';
  // on the roof: the lift houses, and the green glass round the terrace
  const [F] = side(ring, 0);
  for (const [u0, u1, v0, v1, h] of [[-36, -27, -20, -10, 5], [-9, 9, -20, -8, 6.4], [24, 33, -19, -9, 4.4]]) box(k.plain, F, u0, u1, S.to + 0.4, S.to + h, v0, v1, 0xf1ede4);
  const wind = new Faces();
  for (const v of [-5, -23]) wind.quad(F.p(10, S.to + 0.4, v), F.p(23, S.to + 0.4, v), F.p(23, S.to + 2.6, v), F.p(10, S.to + 2.6, v), 0x4f8f78);
  wind.mesh(b, clear(b, 0x5a9a82, 0.5), false);
  for (const u of [-20, 20]) k.plain.post(...F.g(u, -14), 0.05, S.to, S.to + 7, shade(0x9a9a9a, 1), 6);
  yield 'soho roof';
  yield* k.finish();
}

const BUILT: readonly (readonly [Tower, number, readonly ((b: DistrictBuilder, blocked: Blocked) => Generator<string>)[]])[] = [
  [OGDEN, 90000, [ogden, ogdenTop]], [NEWPORT, 70000, [newport, newportTop]], [SOHO, 70000, [soho, sohoTop]],
];
/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear2, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const ids: string[] = [];
  for (const [t, vertices, pieces] of BUILT) {
    ids.push(...await raiseDistrict(tidy, {
      id: t.id, zone: t.zone, origin: t.origin, site: t.site, seenFrom: 900, paving: null, estimate: { vertices, geometryMB: vertices / 18000, canvasMB: 18 },
      pieces: pieces.map((p) => (b: DistrictBuilder) => p(b, (x, z, r) => clear2.blocks(x, z, r))),
    }));
  }
  return ids;
}
