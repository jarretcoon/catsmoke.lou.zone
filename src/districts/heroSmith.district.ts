// The Smith Center for the Performing Arts (David M. Schwarz, 2012): cream limestone in the manner of Hoover Dam's years, the bell tower of 170 feet with
// its 47 bells, Reynolds Hall behind the bow at its west end; the Boman Pavilion and the Discovery Children's Museum round the courtyard behind it; and
// Symphony Park across the avenue with its lawns, the compass in its paving and the coloured pipes. Where everything stands: heroSmithPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { SITE_PAVING } from '../world/buildingKit.ts';
import '../world/downtownCatalogs.ts';
import { Clad, cladding } from './bentSkin.ts';
import type { RGB } from './bentSkin.ts';
import { boards, hang, patch, wob } from './downtownKit.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { Faces, PAVED_Y, tint } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import { Pile } from './heroNynyKit.ts';
import { lit, picture, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { at, BAR, BENCHES, block, BOW, bow, BOX_OFFICE, DISCOVERY, east, LANTERNS, LAWNS, MANSARD, MASSES, north, PALMS, PARK_Y, parkRing, PAVILION, pipe, PLAZA, PORCH, south, STATUE, STRINGS, TOWER, TREES, west } from './heroSmithPlan.ts';
import type { Mass } from './heroSmithPlan.ts';
import { clearing } from './laneClear.ts';
import { fill, SANS, SERIF, shop, type } from './placeKit.ts';
import type { Cell, Paint } from './placeKit.ts';
import { clearSolid, raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { lampGround } from '../world/groundGlow.ts';

const O = { x: 1866, z: -6010 };
const [X, Z] = [(x: number): number => x - O.x, (z: number): number => z - O.z];
const lp = (p: P, y: number): THREE.Vector3 => new THREE.Vector3(X(p[0]), y, Z(p[1]));
/** How the frame is turned: a thing that looks to the avenue has this yaw (0 looks south). */
const FACE_AVENUE = Math.PI - Math.atan2(0.4671, 0.8842);

type Wall = readonly [P, P];
const lengthOf = ([p, q]: Wall): number => Math.hypot(q[0] - p[0], q[1] - p[1]);
const outOf = ([p, q]: Wall, d: number): [P, P] => {
  const l = lengthOf([p, q]);
  const [ux, uz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  return [[p[0] - uz * d, p[1] + ux * d], [q[0] - uz * d, q[1] + ux * d]];
};

// ---------------------------------------------------------------- windows

/** A metal window: where its uprights and rails are (shares of its size), its glass and the room behind it at night. */
function frame(cols: readonly number[], rows: readonly number[], o: { metal?: string; glass?: readonly [string, string]; room?: readonly [string, string]; bar?: number; lamp?: boolean; panel?: readonly [number, number] } = {}): Paint {
  return (g, w, h, dark) => {
    const wash = g.createLinearGradient(0, 0, 0, h);
    const [a, c] = dark ? (o.room ?? ['#ffe2a6', '#c98d45']) : (o.glass ?? ['#7fa9ad', '#2c4a52']);
    wash.addColorStop(0, a);
    wash.addColorStop(1, c);
    g.fillStyle = wash;
    g.fillRect(0, 0, w, h);
    if (!dark) {
      g.fillStyle = 'rgba(230,244,248,0.22)';
      g.beginPath();
      g.moveTo(w * 0.05, h * 0.9);
      g.lineTo(w * 0.62, h * 0.1);
      g.lineTo(w * 0.86, h * 0.1);
      g.lineTo(w * 0.3, h * 0.9);
      g.fill();
    } else if (o.lamp) for (const k of [0.34, 0.68]) {
      fill(g, 'rgba(255,255,240,0.9)', w * k - 3, h * 0.22, 6, 12);
      fill(g, 'rgba(120,70,30,0.35)', w * k - w * 0.12, h * 0.62, w * 0.2, h * 0.38);
    }
    const t = o.bar ?? 3;
    const metal = dark ? '#6d6250' : (o.metal ?? '#c3cacd');
    if (o.panel) {
      // a panel of cast metal between two storeys
      const [p0, p1] = [h * o.panel[0], h * o.panel[1]];
      fill(g, dark ? '#8a6c44' : '#aeb7ba', 0, p0, w, p1 - p0);
      for (let i = 0; i < 9; i++) fill(g, dark ? '#5f482c' : '#7f8a8e', (w * (i + 0.5)) / 9 - 1, p0 + 3, 2.4, p1 - p0 - 6);
    }
    for (const k of cols) fill(g, metal, k * (w - t), 0, t, h);
    for (const k of rows) fill(g, metal, 0, k * (h - t), w, t);
  };
}

/** A pair of doors in silver frames under a lit transom that says where they lead. */
function doors(says: string, small: string, metal = '#c3cacd'): Paint {
  return (g, w, h, dark) => {
    frame([0, 0.26, 0.5, 0.74, 1], [0, 0.1, 0.27, 1], { metal, room: ['#ffeabd', '#b87a3a'] })(g, w, h, dark);
    fill(g, dark ? '#3a2a1a' : '#4a555a', 0, h * 0.105, w, h * 0.165);
    type(g, says, w / 2, h * 0.165, w * 0.92, h * 0.075, { font: SANS, color: dark ? '#fff3d0' : '#ffffff' });
    type(g, small, w / 2, h * 0.232, w * 0.8, h * 0.05, { font: SANS, color: dark ? '#e8cf9a' : '#d5dde0' });
    fill(g, dark ? '#6d6250' : metal, 0, h * 0.93, w, h * 0.07);
    for (const x of [w * 0.46, w * 0.52]) fill(g, '#f4f6f6', x, h * 0.55, 3, h * 0.2);
  };
}

/** The silver rail of a balcony: a fan of rays in every third field. */
const rail: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#4a3a28' : '#5f6a6e', 0, 0, w, h);
  const metal = dark ? '#d9b780' : '#d3dadd';
  for (let i = 0; i <= 18; i++) fill(g, metal, (w * i) / 18 - 0.8, 3, 1.8, h - 6);
  for (const k of [1 / 6, 0.5, 5 / 6]) {
    fill(g, dark ? '#4a3a28' : '#5f6a6e', w * k - w / 14, 4, w / 7, h - 8);
    g.strokeStyle = metal;
    g.lineWidth = 1.6;
    for (let r = -3; r <= 3; r++) {
      g.beginPath();
      g.moveTo(w * k, h - 4);
      g.lineTo(w * k + r * w * 0.022, 5 + Math.abs(r) * 2);
      g.stroke();
    }
  }
  fill(g, metal, 0, 0, w, 4);
  fill(g, metal, 0, h - 4, w, 4);
};

function cells(b: DistrictBuilder) {
  const s = boards(b);
  return {
    lobby: s.cell(78, 200, frame([0, 0.24, 0.76, 1], [0, 0.13, 0.42, 0.7, 1], { lamp: true })),
    upper: s.cell(86, 92, frame([0, 0.24, 0.5, 0.76, 1], [0, 0.26, 1], { lamp: true })),
    flank: s.cell(70, 216, frame([0, 0.3, 0.7, 1], [0, 0.09, 0.4, 0.53, 0.64, 1], { panel: [0.41, 0.53] })),
    square: s.cell(46, 52, frame([0, 0.5, 1], [0, 0.45, 1], { metal: '#6f8286', room: ['#f4d9a0', '#a87c48'] })),
    pair: s.cell(60, 40, frame([0, 0.47, 0.53, 1], [0, 1], { metal: '#6f8286', room: ['#58503e', '#3a3226'] })),
    slot: s.cell(40, 176, frame([0, 0.5, 1], [0, 0.2, 0.4, 0.6, 0.8, 1], { lamp: false })),
    teal: s.cell(92, 190, frame([0, 0.2, 0.5, 0.8, 1], [0, 0.18, 0.46, 0.74, 1], { metal: '#d9e2e0', glass: ['#8fd0c8', '#2f7f80'], room: ['#ffe7b4', '#c08a4a'] })),
    store: s.cell(92, 68, frame([0, 0.33, 0.67, 1], [0, 0.25, 1], { metal: '#2f3a3c', glass: ['#7ab4b0', '#24464a'], room: ['#ffe4ae', '#a8723a'] })),
    louvre: s.cell(26, 190, (g, w, h, dark) => {
      fill(g, dark ? '#4d4a5e' : '#2b3034', 0, 0, w, h);
      for (let y = 3; y < h; y += 5) fill(g, dark ? '#8a86a8' : '#59636a', 3, y, w - 6, 1.8);
      for (const x of [0, w - 3]) fill(g, dark ? '#a9a4c4' : '#aab4ba', x, 0, 3, h);
    }),
    slit: s.cell(22, 60, frame([0, 1], [0, 1], { glass: ['#3f5a74', '#1d2c3c'], room: ['#4a4a5c', '#2c2c38'] })),
    crown: s.cell(140, 170, (g, w, h, dark) => {
      // ribs of silver with glass between, their tops in steps up to the middle
      fill(g, dark ? '#cfc6ff' : '#8fa1b0', 0, 0, w, h);
      for (let i = 0; i < 9; i++) {
        const x = (w * i) / 9;
        const top = Math.abs(i - 4) * 9;
        const wash = g.createLinearGradient(0, 0, 0, h);
        wash.addColorStop(0, dark ? '#f6f0ff' : '#8aa0b4');
        wash.addColorStop(0.5, dark ? '#b9b6ea' : '#5d7083');
        wash.addColorStop(1, dark ? '#fff0d0' : '#41505e');
        g.fillStyle = wash;
        g.fillRect(x + 4, top, w / 9 - 6, h - top);
        fill(g, dark ? '#8f8ab4' : '#b9c4cc', x, 0, 4, h);
        fill(g, dark ? '#7a759c' : '#a3b0ba', x, top, w / 9, 3);
      }
    }),
    rail: s.cell(150, 44, rail),
    hall: s.cell(100, 150, doors('REYNOLDS HALL', 'TICKET HOLDERS ONLY')),
    side: s.cell(100, 150, doors('GRAND LOBBY', 'OPENS ONE HOUR BEFORE THE SHOW')),
    jazz: s.cell(100, 150, doors('BOMAN PAVILION', 'MYRON’S: TICKET HOLDERS ONLY')),
    stage: s.cell(90, 100, doors('STAGE DOOR', 'ARTISTS AND CREW ONLY', '#59646a')),
    boxOffice: s.cell(120, 128, (g, w, h, dark) => {
      fill(g, dark ? '#ffedc4' : '#8ba4a2', 0, 0, w, h);
      fill(g, dark ? '#4a3420' : '#3e4a4e', 0, 0, w, h * 0.2);
      type(g, 'BOX OFFICE', w / 2, h * 0.1, w * 0.86, h * 0.12, { font: SERIF, color: '#ffe7b0' });
      for (const [i, c] of ['#7a2f3a', '#2f4f7a', '#a87a2f'].entries()) {
        fill(g, c, w * (0.09 + i * 0.3), h * 0.27, w * 0.22, h * 0.26);
        type(g, ['JAZZ', 'BALLET', 'BROADWAY'][i], w * (0.2 + i * 0.3), h * 0.4, w * 0.18, h * 0.06, { font: SANS, color: '#ffffff' });
      }
      fill(g, dark ? '#6a4a2a' : '#59666a', w * 0.3, h * 0.6, w * 0.4, h * 0.13);
      fill(g, '#e9ecec', 0, h * 0.74, w, h * 0.05);
      fill(g, dark ? '#7d6b52' : '#cdbfa6', 0, h * 0.79, w, h * 0.21);
      for (const k of [0, 0.985]) fill(g, dark ? '#6d6250' : '#c3cacd', w * k - (k ? 2 : 0), 0, 4, h);
    }),
    bar: s.cell(136, 112, (g, w, h, dark) => {
      fill(g, dark ? '#ffe3ac' : '#7d9a9a', 0, 0, w, h);
      fill(g, '#4a1f2a', 0, 0, w, h * 0.22);
      type(g, 'INTERMISSION BAR', w / 2, h * 0.11, w * 0.9, h * 0.12, { font: SERIF, color: '#ffdf9c' });
      for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) fill(g, ['#7a2f1f', '#2f5a3a', '#caa24a', '#d9d2c0', '#5a2a4a'][(i * 3 + r) % 5], w * (0.06 + i * 0.076), h * (0.3 + r * 0.19), w * 0.036, h * 0.14);
      for (const y of [0.445, 0.635]) fill(g, dark ? '#a8763a' : '#4f5a5a', w * 0.04, h * y, w * 0.92, 2);
      fill(g, '#e2d8c4', 0, h * 0.72, w, h * 0.05);
      fill(g, dark ? '#6a4326' : '#6e4a32', 0, h * 0.77, w, h * 0.23);
    }),
    smith: s.cell(100, 60, (g, w, h, dark) => {
      fill(g, dark ? '#8a6a5a' : '#8f6f66', 0, 0, w, h);
      for (let i = 0; i < 260; i++) fill(g, i % 2 ? 'rgba(40,24,22,0.25)' : 'rgba(255,230,220,0.18)', (i * 37) % w, (i * 53) % h, 1.6, 1.6);
      type(g, 'FRED W. SMITH', w / 2, h * 0.36, w * 0.8, h * 0.17, { font: SERIF, color: dark ? '#2a1a16' : '#3a2622' });
      type(g, 'MARY B. SMITH', w / 2, h * 0.64, w * 0.8, h * 0.17, { font: SERIF, color: dark ? '#2a1a16' : '#3a2622' });
    }),
    // the museum's front: brick in a frame of stone, the round window with its name along it
    discovery: s.cell(330, 300, (g, w, h, dark) => {
      const m = w / 15; // a metre
      const [brick, stone] = dark ? ['#7a3a26', '#c79a68'] : ['#a4553c', '#d9ccb4'];
      fill(g, brick, 0, 0, w, h);
      for (let y = 0; y < h; y += 3) fill(g, dark ? 'rgba(40,10,0,0.18)' : 'rgba(90,30,16,0.16)', 0, y, w, 1);
      const [cx, cy, r] = [w / 2, h - 4.4 * m, 5.6 * m];
      const arch = (k: number): void => {
        g.beginPath();
        g.moveTo(cx - k, h);
        g.lineTo(cx - k, cy);
        g.arc(cx, cy, k, Math.PI, 0);
        g.lineTo(cx + k, h);
        g.fill();
      };
      g.fillStyle = stone;
      arch(r + 0.55 * m);
      const wash = g.createLinearGradient(0, cy - r, 0, h);
      wash.addColorStop(0, dark ? '#ffe9b8' : '#86a7ab');
      wash.addColorStop(1, dark ? '#d39a4a' : '#2b4348');
      g.fillStyle = wash;
      arch(r);
      const bar = dark ? '#6a4a2a' : '#dfe6e6';
      for (let i = -3; i <= 3; i++) fill(g, bar, cx + i * 1.55 * m - 1.5, cy - Math.sqrt(Math.max(0, r * r - (i * 1.55 * m) ** 2)), 3, h);
      for (const y of [cy - 3.2 * m, cy - 1.4 * m, cy + 0.2 * m]) {
        const half = y < cy ? Math.sqrt(r * r - (cy - y) ** 2) : r;
        fill(g, bar, cx - half, y, half * 2, 3);
      }
      // over the doors a bar with what it is, the doors below it
      fill(g, '#c22a34', cx - r, h - 3.9 * m, r * 2, 0.95 * m);
      type(g, 'CHILDREN’S MUSEUM', cx, h - 3.42 * m, r * 1.7, 0.62 * m, { font: SANS, color: '#ffffff' });
      fill(g, dark ? '#4a3018' : '#3b464a', cx - 2.6 * m, h - 2.9 * m, 5.2 * m, 0.5 * m);
      type(g, 'MUSEUM VISITORS  •  ASK AT THE DESK', cx, h - 2.64 * m, 4.9 * m, 0.3 * m, { font: SANS, color: '#ffffff' });
      for (let i = -2; i <= 2; i++) fill(g, bar, cx + i * 1.3 * m - 2, h - 2.4 * m, 4, 2.4 * m);
      // its name on the arch, purple
      const name = 'DISCOVERY';
      for (let i = 0; i < name.length; i++) {
        const a = Math.PI * (1.02 - (i + 0.5) / 15.4) + 0.02;
        g.save();
        g.translate(cx + Math.cos(a) * (r + 1.15 * m), cy - Math.sin(a) * (r + 1.15 * m));
        g.rotate(Math.PI / 2 - a);
        g.fillStyle = dark ? '#c8a0ff' : '#4b2f8c';
        g.font = `900 ${1.55 * m}px 'Arial Black', Arial, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(name[i], 0, 0);
        g.restore();
      }
      fill(g, stone, 0, 0, w, 0.9 * m);
      type(g, 'DISCOVERY CENTER', cx, 0.48 * m, w * 0.6, 0.5 * m, { font: SERIF, color: dark ? '#5a3418' : '#7a6a52' });
    }),
  };
}
const looks = new WeakMap<DistrictBuilder, ReturnType<typeof cells>>();
const look = (b: DistrictBuilder): ReturnType<typeof cells> => {
  let l = looks.get(b);
  if (!l) looks.set(b, (l = cells(b)));
  return l;
};

// ---------------------------------------------------------------- stone

const WARM: RGB = [1, 0.7, 0.38];
/** What the lamps at the foot, on the terrace and under the tower's shoulders throw on the stone. */
const wash = (p: V, n: V): RGB => {
  if (n[1] > 0.5) return [0.03, 0.03, 0.045];
  const y = p[1];
  let k = 0.07 + 0.66 * Math.exp(-Math.max(0, y) / 4);
  if (y > 11.3 && y < 22) k += 0.36 * Math.exp(-(y - 11.3) / 2.6);
  if (y > 28) k += 0.62 * Math.exp(-(((y - 41) / 6.5) ** 2));
  if (n[2] > 0.5) k *= 0.45; // (the back)
  if (p[0] < 1852) k *= 0.7; // (the pavilion is the quieter of the two)
  return [WARM[0] * k, WARM[1] * k, WARM[2] * k];
};
const stones = new WeakMap<DistrictBuilder, THREE.MeshStandardMaterial>();
/** Cream limestone from Indiana in courses of two and a half feet; six metres of it. */
function limestone(b: DistrictBuilder): THREE.MeshStandardMaterial {
  let m = stones.get(b);
  if (m) return m;
  const map = picture(b, 256, 256, (g) => {
    fill(g, '#eadbc0', 0, 0, 256, 256);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
      const k = Math.round(wob(i + 9 + (i < 0 ? 4 : 0), j + 3) * 12);
      fill(g, `rgb(${229 + k},${211 + k},${181 + k})`, i * 64 + (j % 2) * 32, j * 32, 64, 32);
      fill(g, 'rgba(120,96,66,0.34)', i * 64 + (j % 2) * 32, j * 32, 1.2, 32);
    }
    for (let j = 0; j < 8; j++) fill(g, 'rgba(120,96,66,0.36)', 0, j * 32, 256, 1.2);
    for (let i = 0; i < 700; i++) fill(g, i % 2 ? 'rgba(255,248,232,0.12)' : 'rgba(120,92,60,0.07)', b.rand() * 256, b.rand() * 256, 3, 2);
  });
  map.repeat.set(1 / 6, 1 / 6);
  stones.set(b, (m = cladding(b, { map, roughness: 0.86 }, 0.6)));
  return m;
}

const mass = (c: Clad, m: Mass, o: { cell?: number; lid?: number } = {}): void => c.block(block(m[0], m[1], m[2], m[3]), m[4], m[5], { cell: 3.4, lid: 0.86, ...o });
const PLINTH: RGB = [0.4, 0.33, 0.33];

/**
 * A wall in bays: a window in each, a pilaster at every border, the plinth of dark granite under it and a cornice over it. `cell` for each bay from the
 * left (null: blank stone).
 */
function bays(b: DistrictBuilder, c: Clad, w: Wall, n: number, cell: (i: number) => Cell | null, o: { wide: number; y0: number; y1: number; pier?: number; out?: number; top: number; cornice?: number; plinth?: boolean }): void {
  const sheet = boards(b);
  const l = lengthOf(w);
  const [gap, out] = [l / n, o.out ?? 0.45];
  for (let i = 0; i < n; i++) {
    const k = cell(i);
    if (k) hang(sheet, O, k, ...w, gap * (i + 0.5), Math.min(o.wide, gap - 0.5), o.y0, o.y1, 0.05);
    if (k && o.y0 > 0.4) c.pier(...w, gap * (i + 0.5), Math.min(o.wide, gap - 0.5) + 0.3, o.y0 - 0.28, o.y0, 0.24, { under: true });
  }
  if (o.pier) for (let i = 0; i <= n; i++) {
    const s = Math.min(l - o.pier / 2, Math.max(o.pier / 2, gap * i));
    c.pier(...w, s, o.pier, 0, o.top - (o.cornice ?? 0), out);
    if (o.plinth !== false) {
      c.hue = PLINTH;
      c.pier(...w, s, o.pier + 0.12, 0, 1.05, out + 0.06);
      c.hue = [1, 1, 1];
    }
  }
  if (o.plinth !== false) {
    c.hue = PLINTH;
    c.pier(...w, l / 2, l, 0, Math.min(1.05, Math.max(0.3, o.y0 - 0.3)), 0.07);
    c.hue = [1, 1, 1];
  }
  if (o.cornice) {
    c.pier(...w, l / 2, l, o.top - o.cornice, o.top, out + 0.16, { under: true });
    c.pier(...w, l / 2, l, o.top - 0.3, o.top + 0.12, out + 0.34, { under: true });
  }
}

/** A slab with its silver rail before a wall: the balcony over a door. */
function balcony(b: DistrictBuilder, c: Clad, w: Wall, s: number, wide: number, y: number, deep: number): void {
  const sheet = boards(b);
  c.hue = [0.8, 0.84, 0.88];
  c.pier(...w, s, wide, y - 0.42, y, deep, { under: true });
  c.hue = [1, 1, 1];
  const l = lengthOf(w);
  const [ux, uz] = [(w[1][0] - w[0][0]) / l, (w[1][1] - w[0][1]) / l];
  const e = (k: number, d: number): P => [w[0][0] + ux * (s + k) - uz * d, w[0][1] + uz * (s + k) + ux * d];
  const [r, h, d] = [look(b).rail, wide / 2 - 0.05, deep - 0.05];
  for (const [p, q] of [[e(-h, 0), e(-h, d)], [e(-h, d), e(h, d)], [e(h, d), e(h, 0)]] as const) {
    const part = { ...r, u1: Math.min(1, Math.hypot(q[0] - p[0], q[1] - p[1]) / wide) };
    const m = Math.hypot(q[0] - p[0], q[1] - p[1]);
    hang(sheet, O, part, p, q, m / 2, m, y, y + 1.05, 0.02);
    hang(sheet, O, part, q, p, m / 2, m, y, y + 1.05, 0.02);
  }
}

function* smith(b: DistrictBuilder): Generator<string> {
  const c = new Clad(O, wash);
  const cell = look(b);
  const sheet = boards(b);
  for (const m of Object.values(MASSES)) mass(c, m);
  yield 'blocks';

  // the corner: doors under a balcony, and tall windows down City Parkway
  const front = north(MASSES.corner[0], MASSES.corner[1], 0);
  hang(sheet, O, cell.side, ...front, 7.6, 3.4, 0, 4.4, 0.06);
  hang(sheet, O, cell.upper, ...front, 7.6, 3.6, 5.4, 9.8, 0.06);
  for (const s of [4.4, 10.8]) c.pier(...front, s, 2, 0, 11.4, 0.5);
  balcony(b, c, front, 7.6, 4.5, 5.2, 1.7);
  const flank = east(0, 31, MASSES.corner[1]);
  bays(b, c, flank, 6, () => cell.flank, { wide: 2.9, y0: 1.2, y1: 10.4, pier: 1.5, top: 13.6, cornice: 1.9 });
  c.pier(...front, lengthOf(front) / 2, lengthOf(front), 11.7, 13.6, 0.6, { under: true });
  // the frieze of upright flutes under both parapets
  for (const w of [front, flank]) for (let s = 0.5; s < lengthOf(w); s += 0.8) c.pier(...outOf(w, 0.6), s, 0.38, 12.1, 13.1, 0.16, { lid: false });
  c.hue = PLINTH;
  for (const [s, wide] of [[2.7, 5.4], [11.5, 4.2]] as const) c.pier(...front, s, wide, 0, 1.05, 0.56);
  c.hue = [1, 1, 1];
  yield 'corner';

  // the lobby at the street and the floor over it, set back behind a terrace, a lamp on every pier
  const low = north(MASSES.lobby[0], MASSES.lobby[1], 0);
  bays(b, c, low, 5, (i) => (i < 4 ? cell.lobby : null), { wide: 3, y0: 1.2, y1: 8.8, pier: 1.7, top: 11.4, cornice: 1.3 });
  c.pier(...low, lengthOf(low) / 2, lengthOf(low), 11.4, 12.1, 0.3);
  const high = north(MASSES.upper[0], MASSES.upper[1], MASSES.upper[2]);
  bays(b, c, high, 5, () => cell.upper, { wide: 3.5, y0: 12.5, y1: 16, pier: 1.3, top: 17.8, cornice: 0.7, plinth: false });
  const [urns, posts] = [new Pile(), new Pile()];
  for (let i = 0; i <= 5; i++) {
    const s = Math.min(26.75, Math.max(0.65, (27.4 / 5) * i));
    c.pier(...high, s, 0.9, 17.8, 19.1, 0.5);
    const [p, q] = outOf(high, 0.2);
    const [x, z] = [p[0] + ((q[0] - p[0]) * s) / 27.4, p[1] + ((q[1] - p[1]) * s) / 27.4];
    urns.add(new THREE.CylinderGeometry(0.2, 0.28, 0.7, 8), X(x), 19.45, Z(z));
    posts.add(new THREE.ConeGeometry(0.3, 0.3, 8), X(x), 19.95, Z(z));
  }
  yield 'lobby';

  // the high block at the west end and the bow before it: three pairs of doors, a balcony over each, lanterns between them
  const line = [0, 1 / 3, 2 / 3, 1].map(bow);
  c.block([...line, at(BOW.s0, 0.4), at(BOW.s1, 0.4)], 0, BOW.top, { cell: 3, lid: 0.86 });
  for (let i = 0; i < 3; i++) {
    const w: Wall = [line[i], line[i + 1]];
    const l = lengthOf(w);
    hang(sheet, O, cell.hall, ...w, l / 2, 2.5, 0, 4.3, 0.06);
    hang(sheet, O, cell.upper, ...w, l / 2, 2.6, 5.5, 9.4, 0.06);
    balcony(b, c, w, l / 2, 3, 5.2, 0.95);
    c.pier(...w, l / 2, l + 0.2, 10.1, 11.4, 0.3, { under: true });
    for (const s of [0.24, l - 0.24]) {
      c.pier(...w, s, 0.62, 0, 10.1, 0.24);
      c.hue = PLINTH;
      c.pier(...w, s, 0.7, 0, 0.9, 0.3);
      c.hue = [1, 1, 1];
    }
  }
  for (const [x, z] of [...line, at(41.6, -0.75), at(46.8, -0.75), at(51.4, -0.75), at(59.6, -0.75)]) {
    const [s, d] = [(x - at(5.8, 4)[0]) * 0.02, (z - at(5.8, 4)[1]) * 0.02];
    urns.add(new THREE.CylinderGeometry(0.17, 0.13, 0.95, 8), X(x + s * 1.6), 3, Z(z + d * 1.6 - 0.24));
  }
  const crest = north(0, 11.6, 0);
  c.pier(...crest, 5.8, 11.6, 17.7, 19.6, 0.3, { under: true });
  c.pier(...crest, 5.8, 7, 12.4, 16.8, 0.18);
  for (let s = 3.2; s < 9; s += 1.04) c.pier(...outOf(crest, 0.18), s, 0.5, 12.8, 16.4, 0.16);
  yield 'bow';

  // the box office takes the fifth bay, the bar has a window on the passage
  hang(sheet, O, cell.boxOffice, ...low, 39 - BOX_OFFICE.s - 0.1, BOX_OFFICE.half * 2, 0.4, 3.6, 0.08);
  hang(sheet, O, cell.lobby, ...low, 39 - BOX_OFFICE.s - 0.1, 3, 4.4, 8.8, 0.06);
  const passage = west(15, 39.9, 0);
  hang(sheet, O, cell.bar, ...passage, BAR.d - 15, BAR.half * 2, 0.1, 2.9, 0.08);
  for (const s of [12, 17, 22]) hang(sheet, O, cell.flank, ...passage, s, 2.4, 1.2, 8.8);
  hang(sheet, O, cell.upper, ...passage, BAR.d - 15, 3, 5.2, 8.6);
  c.pier(...passage, 12.4, 24.8, 13.2, 14.4, 0.3, { under: true });
  // the side to the courtyard
  const court = west(39.9, 68.9, 11.4);
  bays(b, c, court, 6, (i) => (i % 2 ? cell.flank : cell.upper), { wide: 2.8, y0: 5.4, y1: 11.6, pier: 1, top: 19.4, cornice: 1.3 });
  // the offices: four rows of small windows under a cornice, and the tail behind them
  const office = east(31, 92, MASSES.offices[1]);
  for (const [y, k] of [[1.6, 0], [5.6, 1], [9.4, 2], [13, 3]]) for (let i = 0; i < 13; i++) if (k || i % 4 !== 3) hang(sheet, O, k === 3 ? cell.pair : cell.square, ...office, 2.4 + i * 4.68, k === 3 ? 2.4 : 1.8, y, y + (k === 3 ? 1.6 : 2.3));
  for (const [y0, y1, out] of [[0, 1.05, 0.08], [4.7, 5, 0.16], [16.2, 17.6, 0.36]] as const) {
    if (y0 === 0) c.hue = PLINTH;
    c.pier(...office, 30.5, 61, y0, y1, out, { under: true });
    c.hue = [1, 1, 1];
  }
  const tail = east(92, 114.5, MASSES.tail[1]);
  bays(b, c, tail, 5, () => cell.square, { wide: 1.8, y0: 5.6, y1: 7.9, pier: 0.8, out: 0.2, top: 13.6, cornice: 1 });
  for (let i = 0; i < 5; i++) hang(sheet, O, cell.square, ...tail, 2.25 + i * 4.5, 1.8, 9.4, 11.7);
  const rear = south(51, 62.7, 114.5);
  hang(sheet, O, cell.stage, ...rear, 5.8, 2.8, 0, 3.1);
  for (const s of [2, 9.6]) for (const y of [5.6, 9.4]) hang(sheet, O, cell.square, ...rear, s, 1.8, y, y + 2.3);
  const yard = south(11.4, 50, 92);
  for (let i = 0; i < 6; i++) for (const y of [6.4, 11]) hang(sheet, O, cell.square, ...yard, 4 + i * 6.2, 1.8, y, y + 2.3);
  for (const [w, y] of [[east(16, 31, 50), 19.4], [west(14, 39, 11.6), 19.4]] as const) c.pier(...w, lengthOf(w) / 2, lengthOf(w), y - 1.3, y, 0.25, { under: true });
  c.pier(...yard, 19.3, 38.6, 18.1, 19.4, 0.25, { under: true });
  yield 'sides';

  tint(b, posts, 0xb9c1c5);
  tint(b, urns, 'urn');
  c.mesh(b, limestone(b));
  yield 'stone';
  for (const m of Object.values(MASSES)) if (m[4] < 5) clearSolid(b, block(m[0], m[1], m[2], m[3]), O, m[4], m[5], [], 4);
  clearSolid(b, [...line, at(BOW.s0, 0.4), at(BOW.s1, 0.4)], O, 0, BOW.top, [], 1.2);
  const [cx, cz] = at(31, 50);
  b.building(X(cx), Z(cz), 62, 96, '#ded0b6', 'The Smith Center');
  const [ox, oz] = at(BOX_OFFICE.s, -1.7);
  shop(b, O, ox, oz, 'Smith Center box office', 'programs, a poster, a cushion for the balcony', 'smith-box');
  const [bx, bz] = at(-1.5, BAR.d);
  shop(b, O, bx, bz, 'Intermission bar', 'a glass and a cookie between two acts', 'smith-bar');
  yield 'solid';
}

// ---------------------------------------------------------------- the tower and the hall's roof

function* tower(b: DistrictBuilder, glow: Glow): Generator<string> {
  const c = new Clad(O, wash);
  const cell = look(b);
  const sheet = boards(b);
  const T = TOWER;
  const tp = (a: number, d: number): P => at(T.s + a, T.d + d);
  const eight = (h: number, k: number): P[] => [tp(h - k, -h), tp(h, -h + k), tp(h, h - k), tp(h - k, h), tp(-h + k, h), tp(-h, h - k), tp(-h, -h + k), tp(-h + k, -h)];
  const four = (h: number): P[] => [tp(h, -h), tp(h, h), tp(-h, h), tp(-h, -h)];
  c.block(four(5), 0, 44, { top: four(4.5), cell: 4, lid: 0.7 });
  // four corner piers that step in as they rise, a small round turret on each
  const corner = (sx: number, sz: number, h: number, w: number): P[] => {
    const r = ([[h - w, h - w], [h, h - w], [h, h - 0.95], [h - 0.95, h], [h - w, h]] as const).map(([a, d]) => tp(a * sx, d * sz));
    return r;
  };
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    for (const [y0, y1, h0, h1, w] of [[0, 33, T.half, 5.42, 3.05], [33, 39.6, 5.2, 5.12, 2.9], [39.6, 43, 4.98, 4.95, 2.6], [43, 45, 4.8, 4.78, 2.2]] as const) c.block(corner(sx, sz, h0, w), y0, y1, { top: corner(sx, sz, h1, w), cell: 3.6, lid: 0.95 });
    const [x, z] = tp(sx * 3.75, sz * 3.75);
    c.block(Array.from({ length: 8 }, (_, i): P => [x + Math.cos((i + 0.5) * 0.7854) * 0.98, z + Math.sin((i + 0.5) * 0.7854) * 0.98]), 45, 47.2, { cell: 3 });
    // the plinth
    c.hue = PLINTH;
    c.block(corner(sx, sz, T.half + 0.07, 3.15), 0, 1.05, { cell: 4 });
    c.hue = [1, 1, 1];
  }
  yield 'shaft';

  const metal = new Clad(O, (p, n) => {
    if (p[1] < 40 || n[1] > 0.5 && p[1] < 43) return [0.05, 0.05, 0.08];
    const k = 0.35 + 0.5 * Math.max(0, (p[1] - 46) / 6);
    return [0.95 * k, 0.82 * k, 1.1 * k];
  });
  const faces: Wall[] = [[tp(4.68, -4.68), tp(-4.68, -4.68)], [tp(4.68, 4.68), tp(4.68, -4.68)], [tp(-4.68, 4.68), tp(4.68, 4.68)], [tp(-4.68, -4.68), tp(-4.68, 4.68)]];
  for (const [k, w] of faces.entries()) {
    for (const a of [-1.35, 0, 1.35]) {
      hang(sheet, O, cell.louvre, ...w, 4.68 + a, 0.98, 32, 42.2, 0.06);
      hang(sheet, O, cell.slit, ...w, 4.68 + a, 0.8, 28.2, 30.6, 0.12);
      if (k !== 2 || a) c.pier(...outOf(w, -0.12), 4.68 + a, 0.62, 16.4, 26.6, 0.42);
    }
    c.pier(...outOf(w, -0.1), 4.68, 5.2, 27, 27.6, 0.4, { under: true });
    c.pier(...outOf(w, -0.1), 4.68, 5.2, 31, 31.5, 0.4, { under: true });
    metal.hue = [0.82, 0.88, 0.95];
    for (const a of [-2.05, -0.68, 0.68, 2.05]) metal.pier(...w, 4.68 + a, 0.34, 31.6, 43.2 + (2.1 - Math.abs(a)) * 0.6, 0.34, { cell: 6 });
    for (const [a, y] of [[-1.35, 43.4], [0, 44.4], [1.35, 43.4]]) metal.pier(...w, 4.68 + a, 1.3, 42.2, y, 0.2, { cell: 6 });
  }
  // at its foot: a tall narrow window to the avenue, a small balcony over it
  hang(sheet, O, cell.slot, ...faces[0], 4.68, 1.9, 1.3, 9.6, 0.4);
  hang(sheet, O, cell.upper, ...faces[0], 4.68, 2.6, 12.2, 15, 0.36);
  balcony(b, c, outOf(faces[0], 0.2), 4.68, 3.6, 12.1, 1);
  hang(sheet, O, cell.upper, ...faces[1], 4.68, 2.4, 14.6, 17.4, 0.36);
  // silver fins in the cut corners
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
    const [x, z] = tp(sx * 4.86, sz * 4.86);
    metal.block(Array.from({ length: 4 }, (_, i): P => [x + Math.cos(0.4866 + i * 1.5708 + 0.7854) * 0.42, z + Math.sin(0.4866 + i * 1.5708 + 0.7854) * 0.42]), 34.4, 45.8, { cell: 6 });
  }
  // the crown: eight sides of silver ribs and glass, two steps and a finial
  const ring = eight(3.95, 1.45);
  metal.hue = [0.66, 0.74, 0.84];
  metal.block(ring, 43.6, 49.9, { cell: 5 });
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % 8];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    // (the ring runs with its outside on the left: hang from the far end)
    hang(sheet, O, l > 3 ? cell.crown : { ...cell.crown, u0: 0.34, u1: 0.67 }, p, q, l / 2, l - 0.06, 43.8, 49.8, 0.05);
  });
  metal.hue = [0.8, 0.86, 0.95];
  for (const [h, k, y0, y1] of [[4.1, 1.5, 49.8, 50.2], [3.2, 1.2, 50.2, 51], [2.3, 0.85, 51, 51.5], [1.4, 0.5, 51.5, T.top]] as const) metal.block(eight(h, k), y0, y1, { cell: 5 });
  for (const h of [4.1, 3.2]) {
    const r = eight(h, h * 0.36);
    r.forEach((p, i) => glow.line(lp(p, h > 4 ? 50.24 : 51.04), lp(r[(i + 1) % 8], h > 4 ? 50.24 : 51.04), new THREE.Color(0xe6d4ff)));
  }
  yield 'crown';

  // the hall's roof: seams of blue-grey metal up to a flat white top
  const M = MANSARD;
  metal.hue = [0.36, 0.46, 0.58];
  metal.block(block(M.foot[0], M.foot[1], M.foot[2], M.foot[3]), M.y0, M.y1, { top: block(M.top[0], M.top[1], M.top[2], M.top[3]), cell: 7, lid: false });
  metal.hue = [1.15, 1.15, 1.15];
  metal.level(block(M.top[0], M.top[1], M.top[2], M.top[3]), M.y1);
  const seams = picture(b, 64, 64, (g) => {
    fill(g, '#c6cbd0', 0, 0, 64, 64);
    fill(g, '#8d949b', 0, 0, 4, 64);
    fill(g, '#eef1f4', 4, 0, 3, 64);
  });
  seams.repeat.set(1 / 0.7, 1 / 3);
  metal.mesh(b, cladding(b, { map: seams, metalness: 0.45, roughness: 0.45 }, 0.8));
  // machines on the flat roofs
  const gear = new Pile();
  for (let i = 0; i < 16; i++) {
    const [x, z] = i < 7 ? at(16 + i * 5, 77 + (i % 3) * 4) : i < 13 ? at(55.6 + (i % 2) * 2.4, 36 + (i - 7) * 9) : at(56, 98 + (i - 13) * 5);
    const y = i < 7 ? 19.4 : i < 13 ? 17.6 : 13.6;
    gear.add(new THREE.BoxGeometry(3 + (i % 3), 1.3 + (i % 2) * 0.7, 2.2), X(x), y + 0.8, Z(z), 0, FACE_AVENUE);
  }
  tint(b, gear, 0xc9c8c2);
  c.mesh(b, limestone(b));
  clearSolid(b, four(T.half), O, 0, 47, [], 2);
  yield 'roof';
}

// ---------------------------------------------------------------- the pavilion, the museum and the courtyard

function* neighbours(b: DistrictBuilder): Generator<string> {
  const c = new Clad(O, wash);
  const cell = look(b);
  const sheet = boards(b);
  for (const m of PAVILION) mass(c, m);
  const [A, B, C, D, E] = PAVILION;
  // west, on Promenade Place: three high windows, then shops with four floors of small windows over them
  const one = west(A[2], A[3], A[0]);
  bays(b, c, one, 3, () => cell.teal, { wide: 3.8, y0: 4.2, y1: 11.6, pier: 1.6, out: 0.3, top: 16.4, cornice: 1 });
  for (let i = 0; i < 3; i++) {
    hang(sheet, O, cell.store, ...one, (22.4 / 3) * (i + 0.5), 3.8, 0.5, 3.2);
    for (const k of [-1.6, 1.6]) hang(sheet, O, cell.pair, ...one, (22.4 / 3) * (i + 0.5) + k, 2.2, 12.9, 14.4);
  }
  const two = west(B[2], B[3], B[0]);
  const awning = new Faces(O);
  for (let i = 0; i < 6; i++) {
    const s = 2.3 + i * 4.3;
    hang(sheet, O, cell.store, ...two, s, 3.2, 0.4, 3.1);
    const [a, e] = [outOf(two, 0.06), outOf(two, 1.15)];
    const on = (w: Wall, k: number, y: number): V => [w[0][0] + ((w[1][0] - w[0][0]) * k) / 26.1, y, w[0][1] + ((w[1][1] - w[0][1]) * k) / 26.1];
    awning.quad(on(e, s - 1.7, 2.75), on(e, s + 1.7, 2.75), on(a, s + 1.7, 3.6), on(a, s - 1.7, 3.6));
    awning.quad(on(e, s + 1.7, 2.75), on(e, s - 1.7, 2.75), on(a, s - 1.7, 3.6), on(a, s + 1.7, 3.6));
    for (const y of [4.7, 8.2, 11.7]) for (const k of [-0.95, 0.95]) hang(sheet, O, cell.square, ...two, s + k, 1.25, y, y + 2);
  }
  for (const [y0, y1, out] of [[3.9, 4.2, 0.18], [15.3, 16.4, 0.34], [0, 0.4, 0.08]] as const) {
    if (y0 === 0) c.hue = PLINTH;
    c.pier(...two, 13.05, 26.1, y0, y1, out, { under: true });
    c.hue = [1, 1, 1];
  }
  const attic = west(C[2], C[3], C[0]);
  for (let i = 0; i < 9; i++) hang(sheet, O, cell.square, ...attic, 1.6 + i * 2.2, 1.2, 17.2, 19);
  c.pier(...attic, 10.5, 21, 19.7, 20.4, 0.25, { under: true });
  // north, on the avenue: the pavilion's doors between two high windows; the round corner
  const face = north(A[0], A[1], 0);
  bays(b, c, face, 3, (i) => (i === 1 ? null : cell.teal), { wide: 3.4, y0: 1.2, y1: 9.6, pier: 1.3, top: 16.4, cornice: 1 });
  hang(sheet, O, cell.jazz, ...face, 7.55, 3.1, 0, 4.4);
  hang(sheet, O, cell.upper, ...face, 7.55, 3.2, 5.6, 9.4);
  balcony(b, c, face, 7.55, 4, 5.3, 1.1);
  for (let i = 0; i < 3; i++) hang(sheet, O, cell.pair, ...face, 2.52 + i * 5.03, 2.4, 11.8, 13.4);
  for (const w of [north(E[0], E[1], E[2]), east(E[2], E[3], E[1])]) bays(b, c, w, 2, () => cell.teal, { wide: 3, y0: 1.2, y1: 8.8, pier: 1, out: 0.3, top: 12.2, cornice: 1 });
  // the sides to the passage and the courtyard
  for (const w of [east(D[2], D[3], D[1]), south(-26.6, -14.4, D[3]), east(35.5, 48.5, B[1]), south(B[0], B[1], B[3])]) {
    const l = lengthOf(w);
    const n = Math.floor(l / 3.6);
    for (const [k, y] of [[0, 0.7], [1, 4.7], [2, 8.2], [3, 11.6]]) for (let i = 0; i < n; i++) hang(sheet, O, k ? cell.square : cell.slit, ...w, (l / n) * (i + 0.5), 1.4, y, y + (k ? 2.1 : 3));
    c.pier(...w, l / 2, l, 13.8, 14.6, 0.24, { under: true });
  }
  yield 'pavilion';

  // white beams on square posts: over the way between the two houses, and the porch on the passage
  const posts: P[] = [];
  const pergola = (s0: number, s1: number, d0: number, d1: number, y: number): void => {
    const n = Math.max(1, Math.round((s1 - s0) / 5));
    for (let i = 0; i <= n; i++) for (const d of [d0, d1]) {
      const s = s0 + ((s1 - s0) * i) / n;
      c.block(block(s - 0.32, s + 0.32, d - 0.32, d + 0.32), 0, y, { cell: 5, lid: false });
      posts.push(at(s, d));
    }
    for (const d of [d0, d1]) c.block(block(s0 - 0.8, s1 + 0.8, d - 0.18, d + 0.18), y, y + 0.42, { cell: 8, under: true });
    for (let s = s0 - 0.4; s <= s1 + 0.4; s += 1.25) c.block(block(s - 0.09, s + 0.09, d0 - 0.8, d1 + 0.8), y + 0.42, y + 0.68, { cell: 8, under: true });
  };
  pergola(-44, -25, 50, 56, 3.9);
  pergola(PORCH[0] + 0.6, PORCH[1], PORCH[2] + 0.6, PORCH[3] - 0.4, 3.8);
  for (const [x, z] of posts) b.collider(X(x) - 0.34, X(x) + 0.34, Z(z) - 0.34, Z(z) + 0.34, 0, 4, true);
  yield 'pergola';

  // the museum: brick with stone at its foot, its edges and its top; the great round window; a red ribbon that flies round it
  const brick = new Clad(O, (p, n) => (n[1] > 0.5 ? [0.03, 0.03, 0.04] : [0.44 * Math.exp(-p[1] / 5) + 0.05, 0.34 * Math.exp(-p[1] / 5) + 0.05, 0.24 * Math.exp(-p[1] / 5) + 0.05]));
  for (const m of DISCOVERY) mass(brick, m);
  const [M1, M2] = DISCOVERY;
  const main = west(M1[2], M1[3], M1[0]);
  const mid = lengthOf(main) / 2;
  hang(sheet, O, cell.discovery, ...main, mid, 15, 0, 13.5, 0.3);
  brick.pier(...main, mid, 15.4, 0, 13.6, 0.26);
  for (const s of [mid - 8.5, mid + 8.5]) c.pier(...main, s, 1.7, 0, 15.6, 0.6);
  for (const s of [mid - 14, mid + 14]) {
    for (const k of [-3.4, 0, 3.4]) {
      hang(sheet, O, cell.store, ...main, s + k, 2.7, 0.5, 3.2, 0.06);
      hang(sheet, O, cell.square, ...main, s + k, 1.7, 5.4, 7.8, 0.06);
      hang(sheet, O, cell.square, ...main, s + k, 1.7, 9.4, 11.6, 0.06);
      c.pier(...main, s + k, 2, 7.9, 8.2, 0.16, { under: true });
    }
    c.pier(...main, s, 11, 3.6, 4.1, 0.2, { under: true });
    c.pier(...main, s, 11, 13.2, 14.4, 0.34, { under: true });
  }
  const yard = north(M2[0], M2[1], M2[2]);
  for (let i = 0; i < 8; i++) for (const y of [1.2, 5.2, 9]) hang(sheet, O, cell.square, ...yard, 2.4 + i * 4.3, 1.7, y, y + 2.2, 0.06);
  c.pier(...yard, 17.5, 35, 12.2, 13.2, 0.3, { under: true });
  const end = north(M1[0], M1[1], M1[2]);
  for (let i = 0; i < 5; i++) for (const y of [1.2, 5.2, 9]) hang(sheet, O, cell.square, ...end, 2.4 + i * 4.3, 1.7, y, y + 2.2, 0.06);
  c.pier(...end, 10.9, 21.8, 13.2, 14.4, 0.3, { under: true });
  const clay = picture(b, 256, 256, (g) => {
    fill(g, '#b9a08c', 0, 0, 256, 256);
    for (let j = 0; j < 40; j++) for (let i = -1; i < 15; i++) {
      const k = Math.round(wob(i + 5, j + 2) * 34);
      fill(g, `rgb(${160 + k},${94 + k * 0.7},${70 + k * 0.6})`, i * 17.07 + (j % 2) * 8.5, j * 6.4, 16, 5.6);
    }
  });
  clay.repeat.set(1 / 3, 1 / 3);
  brick.mesh(b, cladding(b, { map: clay, roughness: 0.9 }, 0.55));
  tint(b, awning, 0x3d3a74);
  const flight = (out: number, s: number, y: number): THREE.Vector3 => {
    const [p, q] = outOf(main, out);
    const t = (mid + s) / (mid * 2);
    return lp([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], y);
  };
  const ribbon = new Pile();
  ribbon.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([flight(-0.4, -5.2, 5.4), flight(1.3, -1.6, 4.9), flight(2.2, 4.4, 5.9), flight(1.9, 7.6, 9.2), flight(1.3, 6.2, 13), flight(0.9, 1.6, 15.2), flight(0.8, -2.6, 15)]), 34, 0.3, 5));
  const [star, q] = [new Pile(), flight(0.8, -3.4, 14.9)];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const [p, r] = [flight(0.8, -3.4 + Math.cos(a) * 1.5, 14.9 + Math.sin(a) * 1.5), 0.22];
    star.bar(q, p, r, 4);
  }
  tint(b, ribbon, 'ribbon');
  tint(b, star, 'ribbon');
  c.mesh(b, limestone(b));
  yield 'museum';
  for (const m of [A, B, D, E, M1, M2]) clearSolid(b, block(m[0], m[1], m[2], m[3]), O, 0, m[5], [], 4);
  const [mx, mz] = at(-20, 80);
  b.building(X(mx), Z(mz), 46, 42, '#a4553c', 'Discovery Children’s Museum');
  const [px, pz] = at(-28, 22);
  b.building(X(px), Z(pz), 24, 46, '#ded0b6', 'Boman Pavilion');
  yield 'neighbours solid';
}

// ---------------------------------------------------------------- the ground before and between them

/** A bench of dark slats on two iron feet, world metres; whoever sits on it looks the way of `yaw`. */
function bench(b: DistrictBuilder, wood: Pile, iron: Pile, [x, z]: P, y: number, yaw: number): void {
  const [cx, cz, sx, sz] = [Math.cos(yaw), -Math.sin(yaw), Math.sin(yaw), Math.cos(yaw)];
  for (const [d, h] of [[-0.2, 0.44], [0, 0.45], [0.2, 0.44]]) wood.add(new THREE.BoxGeometry(1.8, 0.05, 0.16), X(x) + sx * d, y + h, Z(z) + sz * d, 0, yaw);
  for (const h of [0.62, 0.8]) wood.add(new THREE.BoxGeometry(1.8, 0.13, 0.04), X(x) - sx * 0.3, y + h, Z(z) - sz * 0.3, 0, yaw);
  for (const k of [-0.74, 0.74]) {
    iron.add(new THREE.BoxGeometry(0.06, 0.44, 0.5), X(x) + cx * k, y + 0.22, Z(z) + cz * k, 0, yaw);
    iron.add(new THREE.BoxGeometry(0.06, 0.5, 0.05), X(x) + cx * k - sx * 0.26, y + 0.64, Z(z) + cz * k - sz * 0.26, 0, yaw);
  }
  b.seat({ kind: 'bench', x: X(x), y, z: Z(z), h: 0.47, yaw, furniture: true });
}

function* forecourt(b: DistrictBuilder, glow: Glow): Generator<string> {
  const ground = new Faces(O);
  ground.deck(block(-48, 71, -7.6, 60), PAVED_Y, 3);
  ground.deck(block(-50, -44, 56, 99), PAVED_Y, 3);
  ground.deck(block(62, 71, 60, 114), PAVED_Y, 3);
  ground.deck(block(-24, 12, 60, 70), PAVED_Y, 3);
  const slabs = picture(b, 128, 128, (g) => {
    fill(g, '#cfc0ab', 0, 0, 128, 128);
    for (let i = 0; i < 500; i++) fill(g, i % 2 ? 'rgba(255,246,230,0.16)' : 'rgba(110,84,60,0.09)', b.rand() * 128, b.rand() * 128, 2, 2);
    for (const k of [0, 64]) {
      fill(g, '#a5967f', k, 0, 1.2, 128);
      fill(g, '#a5967f', 0, k, 128, 1.2);
    }
  });
  ground.mesh(b, lampGround(b, std(b, { map: slabs, roughness: 0.93, ...SITE_PAVING })), true);
  const cell = look(b);

  // the bronze couple on their block of granite
  const [sx, sz] = STATUE;
  const c = new Clad(O, wash);
  const [bronze, granite] = [new Pile(), block(2.5, 4.3, -5.8, -4.3)];
  c.hue = [0.62, 0.48, 0.45];
  c.block(granite, 0, 1.35, { cell: 3 });
  hang(boards(b), O, cell.smith, granite[1], granite[0], 0.9, 1.6, 0.25, 1.2, 0.03);
  c.hue = [1, 1, 1];
  c.mesh(b, limestone(b));
  clearSolid(b, granite, O, 0, 3.4, [], 0.8);
  const body = (k: number, tall: number, skirt: boolean): void => {
    const p = at(3.4 + k, -5);
    const put = (g: THREE.BufferGeometry, y: number, a = 0, d = 0, rz = 0): void => {
      const [x, z] = at(3.4 + k + a, -5 + d);
      bronze.add(g, X(x), 1.35 + y, Z(z), 0, FACE_AVENUE, rz);
    };
    void p;
    if (skirt) put(new THREE.CylinderGeometry(0.2, 0.3, 0.72 * tall, 9), 0.62 * tall);
    for (const s of [-0.1, 0.1]) put(new THREE.CylinderGeometry(skirt ? 0.06 : 0.12, skirt ? 0.06 : 0.1, 0.86 * tall, 7), 0.43 * tall, s);
    put(new THREE.CylinderGeometry(skirt ? 0.23 : 0.29, skirt ? 0.21 : 0.25, 0.62 * tall, 9), 1.15 * tall);
    put(new THREE.SphereGeometry(0.27, 9, 6), 1.44 * tall);
    put(new THREE.SphereGeometry(0.16, 10, 8), 1.74 * tall, 0, -0.02);
    for (const s of [-1, 1]) put(new THREE.CylinderGeometry(0.075, 0.065, 0.66 * tall, 6), 1.13 * tall, s * 0.29, -0.06, s * 0.16);
    put(new THREE.SphereGeometry(0.1, 7, 5), 0.88 * tall, 0, -0.26);
  };
  body(0.27, 1.12, false);
  body(-0.27, 1.0, true);
  tint(b, bronze, 0x7a5432);
  yield 'statue';

  // round pots and box hedges, benches along the lobby
  const [pots, wood, iron] = [new Pile(), new Pile(), new Pile()];
  const hedge = new Faces(O);
  for (const [s, d] of [[12.4, -2.4], [38.2, -2.4], [50.6, -2.2], [60.4, -2.2], [-40, -2.4], [-28.4, -2.4], [-7.4, 6], [-1.6, 6]] as const) {
    const [x, z] = at(s, d);
    pots.add(new THREE.CylinderGeometry(0.62, 0.42, 0.8, 12), X(x), 0.4, Z(z));
    b.collider(X(x) - 0.5, X(x) + 0.5, Z(z) - 0.5, Z(z) + 0.5, 0, 0.9, true);
    for (let k = 0; k < 5; k++) {
      const [w0, h0] = [0.34 - Math.abs(k - 2) * 0.1, 0.7 + k * 0.16];
      hedge.deck(patch(x, z, w0 + 0.24, w0 + 0.24, 0, 9), h0 + 0.3, 1);
      hedge.band([...patch(x, z, w0 + 0.24, w0 + 0.24, 0, 9)].reverse(), h0 + 0.1, h0 + 0.3, 1, 1, { closed: true, flip: true });
    }
  }
  const bed = (s0: number, s1: number, d0: number, d1: number, y: number, foot = 0): void => {
    const [x, z] = at((s0 + s1) / 2, (d0 + d1) / 2);
    hedge.bar(x, z, 0.8842, 0.4671, (s1 - s0) / 2, (d1 - d0) / 2, foot, y, 1);
    clearSolid(b, block(s0, s1, d0, d1), O, foot, y, [], 1.2);
  };
  for (const [s0, s1, d0, d1] of [[-20, -16, 38.4, 40], [-9, -4, 34, 35.2], [-12, -6, 52, 53.2], [2, 8, 50, 51.2], [0, 9, 64, 65.2]] as const) bed(s0, s1, d0, d1, 0.75);
  for (const [s, d, yaw] of [[17.6, -1.5, FACE_AVENUE], [28.6, -1.5, FACE_AVENUE], [-9, 48.6, FACE_AVENUE], [-3, 57, FACE_AVENUE + Math.PI]] as const) bench(b, wood, iron, at(s, d), 0, yaw);
  // desert planting between the walk and the side of the building
  for (const [d0, d1] of [[4, 28], [33, 60], [64, 90]] as const) bed(64.6, 65.8, d0, d1, 0.6);
  hedge.mesh(b, hedgeLook(b));
  tint(b, pots, 0xcbb898);
  tint(b, wood, 0x6b4a30);
  tint(b, iron, 0x23292c);
  yield 'forecourt';

  const leaves = new Foliage();
  for (const [i, p] of PALMS.entries()) {
    const inPark = i < 19;
    leaves.palm(X(p[0]), inPark ? PARK_Y : 0, Z(p[1]), 7.4 + wob(i, 4) * 2.4, i * 5 + 3);
    b.collider(X(p[0]) - 0.3, X(p[0]) + 0.3, Z(p[1]) - 0.3, Z(p[1]) + 0.3, 0, 6, true);
    if (i === 20) yield 'palms';
    if (i % 2) glow.point(X(p[0]) + 0.5, (inPark ? PARK_Y : 0) + 0.2, Z(p[1]) - 0.5, new THREE.Color(0xffd9a0));
  }
  for (const [i, p] of TREES.entries()) {
    leaves.broadleaf(X(p[0]), i < 11 ? PARK_Y : 0, Z(p[1]), i < 11 ? 5.4 + wob(i, 2) * 2 : 4.6, i * 9 + 4);
    b.collider(X(p[0]) - 0.2, X(p[0]) + 0.2, Z(p[1]) - 0.2, Z(p[1]) + 0.2, 0, 3, true);
  }
  const green = leaves.mesh(foliageMaterial(b));
  if (green) b.root.add(green);
  yield 'trees';

  const say = [
    'Forty-seven bells up there, all cast in the Netherlands. The big one weighs more than the bus you came on.',
    'The stone is from the same quarries as the Empire State Building. The shape is Hoover Dam in a dinner jacket.',
    'Reynolds Hall seats two thousand and fifty. No flash, no phones, no cigarettes. I am looking at you.',
    'They built this before there was a single other house on the block. Trains stood here for a hundred years.',
  ];
  let said = 0;
  const [ux, uz] = at(9.4, -4);
  standers(b, 'smith-front', [
    { x: X(ux), y: 0, z: Z(uz), yaw: FACE_AVENUE, pose: 'hold' },
    { x: X(at(20, -4.6)[0]), y: 0, z: Z(at(20, -4.6)[1]), yaw: 1, pose: 'talk' },
    { x: X(at(21, -4.4)[0]), y: 0, z: Z(at(21, -4.4)[1]), yaw: -1.6, pose: 'free' },
    { x: X(at(5.6, -7)[0]), y: 0, z: Z(at(5.6, -7)[1]), yaw: 0.2, pose: 'photo' },
  ]);
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(X(ux), 0, Z(uz)), radius: 1.6, label: 'Usher at Reynolds Hall', hint: 'ask about the bells', say: () => say[said++ % say.length] });
  yield 'usher';
}

const hedges = new WeakMap<DistrictBuilder, THREE.MeshStandardMaterial>();
/** Clipped box, a metre of it. */
function hedgeLook(b: DistrictBuilder): THREE.MeshStandardMaterial {
  let m = hedges.get(b);
  if (!m) hedges.set(b, (m = std(b, { roughness: 0.95, map: picture(b, 64, 64, (g) => {
    fill(g, '#2f4422', 0, 0, 64, 64);
    for (let i = 0; i < 520; i++) fill(g, ['#46632f', '#5a7a3a', '#26381b', '#3b5429'][i % 4], b.rand() * 64, b.rand() * 64, 2.4, 2);
  }) })));
  return m;
}

// ---------------------------------------------------------------- Symphony Park

function* park(b: DistrictBuilder, glow: Glow): Generator<string> {
  const Y = PARK_Y;
  const concrete = new Faces(O);
  concrete.deck(parkRing, Y + 0.012, 4);
  const plain = picture(b, 128, 128, (g) => {
    fill(g, '#c2b39d', 0, 0, 128, 128);
    for (let i = 0; i < 700; i++) fill(g, i % 2 ? 'rgba(255,246,230,0.14)' : 'rgba(96,74,54,0.12)', b.rand() * 128, b.rand() * 128, 2, 2);
    fill(g, '#a3937c', 0, 0, 1.2, 128);
    fill(g, '#a3937c', 0, 0, 128, 1.2);
  });
  concrete.mesh(b, std(b, { map: plain, roughness: 0.95 }), true);

  // the lawns; the big one is cut round by the plaza
  const [px, pz] = at(PLAZA.s, PLAZA.d);
  const grass = new Faces(O);
  for (const [i, [s0, s1, d0, d1]] of LAWNS.entries()) {
    if (i) grass.deck(block(s0, s1, d0, d1), Y + 0.03, 3);
    else {
      const cut = Array.from({ length: 9 }, (_, k): P => {
        const a = -0.95 + (k / 8) * 1.9;
        return at(PLAZA.s - Math.cos(a) * (PLAZA.r + 1.7), PLAZA.d + Math.sin(a) * (PLAZA.r + 1.7));
      });
      grass.deck([at(s0, d0), at(s1, d0), ...cut, at(s1, d1), at(s0, d1)], Y + 0.03, 3);
    }
  }
  const turf = picture(b, 128, 128, (g) => {
    fill(g, '#587a34', 0, 0, 128, 128);
    for (let i = 0; i < 2400; i++) fill(g, ['#66893c', '#4a6b2b', '#73964a', '#55752f'][i % 4], b.rand() * 128, b.rand() * 128, 1.2, 3);
  });
  grass.mesh(b, std(b, { map: turf, roughness: 1 }), true);
  yield 'lawns';

  // the compass in the round of the plaza
  const rose = picture(b, 512, 512, (g) => {
    fill(g, '#c2b39d', 0, 0, 512, 512);
    g.translate(256, 256);
    const ring = (r: number, c: string): void => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.fill();
    };
    ring(256, '#8f7a66');
    ring(232, '#c9bba4');
    ring(196, '#84725f');
    ring(182, '#b9a78e');
    for (let k = 0; k < 16; k++) {
      const [a, long] = [(k / 16) * Math.PI * 2 - 0.4866, k % 2 ? 96 : k % 4 ? 140 : 186];
      for (const s of [-1, 1]) {
        g.fillStyle = s < 0 ? '#5d4d42' : '#d9cdb8';
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(a) * long, Math.sin(a) * long);
        g.lineTo(Math.cos(a + s * 0.2) * long * 0.36, Math.sin(a + s * 0.2) * long * 0.36);
        g.fill();
      }
    }
    ring(16, '#c9bba4');
  }, false);
  const disc = new Faces(O);
  for (let k = 0; k < 36; k++) {
    const e = (i: number): [V, P] => {
      const a = (i / 36) * Math.PI * 2;
      return [[px + Math.cos(a) * PLAZA.r, Y + 0.034, pz + Math.sin(a) * PLAZA.r], [0.5 + Math.cos(a) / 2, 0.5 - Math.sin(a) / 2]];
    };
    const [[p, u], [q, w]] = [e(k), e(k + 1)];
    disc.tri([px, Y + 0.034, pz], q, p, [0.5, 0.5], w, u);
  }
  disc.mesh(b, std(b, { map: rose, roughness: 0.85 }), true);

  // hedges round it and along the walks, a dish of polished steel at its edge, benches that look at the bell tower
  const hedge = new Faces(O);
  const [wood, iron, steel] = [new Pile(), new Pile(), new Pile()];
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2;
    if (Math.abs(Math.sin(a * 2)) < 0.42) continue;
    const [x, z] = [px + Math.cos(a) * (PLAZA.r + 1.1), pz + Math.sin(a) * (PLAZA.r + 1.1)];
    hedge.bar(x, z, -Math.sin(a), Math.cos(a), 1.42, 0.42, Y, Y + 0.66, 1);
    b.collider(X(x) - 0.7, X(x) + 0.7, Z(z) - 0.7, Z(z) + 0.7, Y, Y + 0.66, true);
  }
  for (const [s0, s1, d] of [[0, 38, -22.2], [0, 38, -57.8], [-30, -9, -22.2], [-30, -9, -57.8]] as const) for (let s = s0; s < s1 - 3; s += 6) {
    const [x, z] = at(s + 2, d);
    hedge.bar(x, z, 0.8842, 0.4671, 1.9, 0.36, Y, Y + 0.5, 1);
    clearSolid(b, block(s + 0.1, s + 3.9, d - 0.36, d + 0.36), O, Y, Y + 0.5, [], 1);
  }
  hedge.mesh(b, hedgeLook(b));
  for (const [a] of BENCHES) {
    const p: P = [px + Math.cos(a) * (PLAZA.r - 0.9), pz + Math.sin(a) * (PLAZA.r - 0.9)];
    bench(b, wood, iron, p, Y + 0.03, Math.atan2(px - p[0], pz - p[1]));
  }
  for (const [s, d, yaw] of [[8, -20.6, FACE_AVENUE], [26, -20.6, FACE_AVENUE], [-20, -20.6, FACE_AVENUE]] as const) bench(b, wood, iron, at(s, d), Y, yaw);
  tint(b, wood, 0x6b4a30);
  const [dx, dz] = at(PLAZA.s - 7.4, PLAZA.d + 5.6);
  steel.add(new THREE.CylinderGeometry(0.1, 0.42, 0.7, 10), X(dx), Y + 0.35, Z(dz));
  steel.add(new THREE.TorusGeometry(0.62, 0.3, 10, 20), X(dx), Y + 1.44, Z(dz), 0, 0.9);
  steel.add(new THREE.SphereGeometry(0.34, 12, 9), X(dx) + 0.3, Y + 2.16, Z(dz) - 0.2);
  steel.mesh(b, std(b, { color: 0xdfe4e8, metalness: 0.92, roughness: 0.16 }), true);
  b.collider(X(dx) - 0.5, X(dx) + 0.5, Z(dz) - 0.5, Z(dz) + 0.5, Y, 2.2, true);
  yield 'plaza';

  // the pipes: seventy of them, each in one colour, lit from their foot
  const COLORS = ['#e0453a', '#f0813a', '#f5b53d', '#e8d84a', '#a8c83e', '#3fa66a', '#2fb0a8', '#3b8fd0', '#4f64c0', '#8a4fa8', '#d04f96', '#e87f9f', '#f2f0ea', '#c23a4a', '#f29a5a', '#6ac0d8'];
  const [day, night] = [false, true].map((dark) => picture(b, 64, 32, (g: Ctx) => COLORS.forEach((c, i) => {
    const w = g.createLinearGradient(0, 32, 0, 0);
    w.addColorStop(0, c);
    w.addColorStop(1, dark ? `${c}40` : c);
    fill(g, '#000000', i * 4, 0, 4, 32);
    g.fillStyle = w;
    g.fillRect(i * 4, 0, 4, 32);
  }), false));
  const pipes = new Faces(O);
  for (let i = 0; i < 72; i++) {
    const { at: [x, z], tall } = pipe(i / 71);
    const u = (((i * 7 + Math.floor(i / 5) * 3) % 16) + 0.5) / 16;
    for (let k = 0; k < 7; k++) {
      const e = (j: number, y: number): V => [x + Math.cos((j / 7) * Math.PI * 2) * 0.15, y, z + Math.sin((j / 7) * Math.PI * 2) * 0.15];
      pipes.quad(e(k + 1, Y), e(k, Y), e(k, Y + tall), e(k + 1, Y + tall), u, u, 0.02, 0.98);
      pipes.tri([x, Y + tall, z], e(k + 1, Y + tall), e(k, Y + tall), [u, 0.9], [u, 0.9], [u, 0.9]);
    }
    if (i % 3 === 0) b.collider(X(x) - 0.3, X(x) + 0.3, Z(z) - 0.3, Z(z) + 0.3, Y, 4, true);
  }
  pipes.mesh(b, lit(b, { map: day, emissiveMap: night, roughness: 0.35, metalness: 0.15 }, 0.05, 0.85), true);
  yield 'pipes';

  // lamp posts, and strings of small bulbs between them
  const heads = new Pile();
  const wires = new Pile();
  for (const p of LANTERNS) {
    const v = lp(p, Y);
    iron.add(new THREE.CylinderGeometry(0.07, 0.1, 5.4, 8), v.x, Y + 2.7, v.z);
    iron.add(new THREE.CylinderGeometry(0.2, 0.24, 0.5, 10), v.x, Y + 0.25, v.z);
    heads.add(new THREE.CylinderGeometry(0.26, 0.16, 0.5, 8), v.x, Y + 5.6, v.z);
    iron.add(new THREE.ConeGeometry(0.34, 0.2, 8), v.x, Y + 5.95, v.z);
    b.collider(v.x - 0.2, v.x + 0.2, v.z - 0.2, v.z + 0.2, Y, 5, true);
    glow.point(v.x, Y + 5.6, v.z, new THREE.Color(0xfff0cc));
  }
  for (const [i, k] of STRINGS) {
    const [p, q] = [lp(LANTERNS[i], Y + 5.3), lp(LANTERNS[k], Y + 5.3)];
    const n = Math.round(p.distanceTo(q) / 1.1);
    const on = (t: number): THREE.Vector3 => p.clone().lerp(q, t).setY(Y + 5.3 - Math.sin(t * Math.PI) * 1.1);
    for (let j = 0; j < 8; j++) wires.bar(on(j / 8), on((j + 1) / 8), 0.012, 3);
    for (let j = 1; j < n; j++) {
      const v = on(j / n);
      glow.point(v.x, v.y - 0.06, v.z, new THREE.Color(0xffe2a0));
    }
  }
  tint(b, iron, 0x23292c);
  tint(b, wires, 0x2a2a2a);
  tint(b, heads, 'lamp');
  const [gx, gz] = at(44.5, -33);
  const say = [
    'I come for the bells. At noon you can hear them over the freeway, if the freeway is polite.',
    'The pipes were a prize. Somebody painted every one of them a different color by hand. I counted. Twice.',
    'Summer nights they show films on the lawn. Bring a blanket. Bring two, you look like a blanket thief.',
  ];
  let said = 0;
  standers(b, 'symphony-park', [
    { x: X(gx), y: Y, z: Z(gz), yaw: 2.2, pose: 'phone' },
    { x: X(at(16, -36)[0]), y: Y, z: Z(at(16, -36)[1]), yaw: 0.4, pose: 'photo' },
    { x: X(at(18, -48)[0]), y: Y, z: Z(at(18, -48)[1]), yaw: 1.2, pose: 'talk' },
    { x: X(at(19, -47.6)[0]), y: Y, z: Z(at(19, -47.6)[1]), yaw: -1.9, pose: 'free' },
  ]);
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(X(gx), 0, Z(gz)), radius: 1.6, label: 'Regular in Symphony Park', hint: 'he counts the pipes', say: () => say[said++ % say.length] });
  yield 'park';
  yield* boards(b).build(0.03, 0.7, { roughness: 0.4 });
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), { // nothing drawn or solid stays in a traffic lane (laneClear.ts)
    id: 'hero-smith',
    zone: 'Symphony Park',
    origin: O,
    site: { x0: 1777, x1: 1962, z0: -6115, z1: -5900 },
    seenFrom: 620,
    paving: null,
    estimate: { vertices: 75000, geometryMB: 3.5, canvasMB: 9 },
    pieces: [smith, tower, neighbours, forecourt, park],
  });
}
