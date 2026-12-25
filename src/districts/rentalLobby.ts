import * as THREE from 'three';
import type { WorldBuilder } from '../world/builder';
import { GUEST_SHIRTS, Kit, buildPeople, glowMat, ropeLine, usableDoor, vcMat, type GateBox, type PeopleLists } from '../world/interiorKit';
import { Fitout } from '../world/newFloorKit';
import { canvasTex, fitText, lazyInterior, mapLit, type Px } from '../world/themedKit';
import { looksUsable } from '../world/usable';
import '../world/airportCatalogs';
import '../world/vacantLotCatalogs';
import { BAGS, flat, seatRow, suitcase, terrazzo } from './airportBaggage';

/*
 * The customer building of Harry Reid's Rent-A-Car Center (7135 Gilespie Street), where the shuttle from the terminals ends: a round lobby under one grey
 * ceiling, the rental companies in bays along its curved walls in their real order, and three ways through to the garage around it (rentalGarage.ts).
 * Outlines: OpenStreetMap way/38618751 and the roofs of its parts; the inside from photographs. Metres from (738, 6087): x east, z south; the front is east.
 */
type P = readonly [x: number, z: number];
/** The lobby under its high ceiling, from the north-east round by the south to the north. */
const CORE: readonly P[] = [
  [19, -40.3], [30.8, -18.7], [32.6, -12], [34, -6.9], [34.1, 5.4], [32.7, 11.3], [30.5, 18.9], [18.7, 39.7], [16.5, 34.5], [2.9, 34.7], [1.4, 37.9],
  [-7.7, 27.3], [-13, 16.5], [-14.7, 9.2], [-9.5, 6.9], [-9.5, -6.7], [-15, -8.9], [-13.2, -16.3], [-8.1, -27.1], [1.1, -38.2], [2.8, -34.6], [16.9, -34.7],
];
/** The rest of the building's outline: from the front's north corner round by the north, west and south to its south corner. */
const REST: readonly P[] = [
  [30.8, -18.7], [33.7, -19.6], [37.9, -42.9], [37.8, -53.5], [-15, -53.4], [-25, -41.5], [-33.1, -25.4], [-36.4, -11.6], [-36.3, 12.9], [-32.2, 27], [-24.8, 41.2],
  [-13.2, 53.9], [38.1, 53.8], [37.8, 41.7], [32.9, 19.7], [30.5, 18.9],
];
const MID: P = [9.5, 0];
/** The ceiling of the lobby, the foot and the head of the white wall over the bays, the roof round the lobby. */
const TOP = 8.6;
const FASCIA = [3.5, 6.6] as const;
const ROOF = 6.8;
const BAY = 3.35;
const SANS = '"Segoe UI", system-ui, Arial, sans-serif';
const PANEL = '#e6e7e9';

interface Brand {
  id: string;
  name: string;
  /** The letters of its name on the white wall. */
  ink: string;
  font: string;
  /** The wall behind its counter, the counter, and what the agents wear. */
  wall: number;
  desk: number;
  shirt: number;
  mark: (ctx: CanvasRenderingContext2D, x: number, y: number, s: number) => void;
}
const slash = (c: string) => (ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void => {
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.moveTo(x - s, y + s * 0.6);
  ctx.lineTo(x + s * 0.7, y - s * 0.6);
  ctx.lineTo(x + s, y + s * 0.6);
  ctx.fill();
};
const under = (c: string) => (ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void => {
  ctx.fillStyle = c;
  ctx.fillRect(x - s * 2.6, y + s * 0.72, s * 5.2, s * 0.22);
};
const none = (): void => undefined;
const BRANDS: Readonly<Record<string, Brand>> = {
  hertz: { id: 'rcc-hertz', name: 'Hertz', ink: '#17181a', font: `italic 900 1em ${SANS}`, wall: 0x2a2a2c, desk: 0xf2c300, shirt: 0x202226, mark: under('#f7c600') },
  avis: { id: 'rcc-avis', name: 'AVIS', ink: '#d6213a', font: `italic 900 1em ${SANS}`, wall: 0xb4122a, desk: 0xc61d34, shirt: 0xb4122a, mark: none },
  budget: { id: 'rcc-budget', name: 'Budget', ink: '#1744a8', font: `900 1em ${SANS}`, wall: 0xe9e7e2, desk: 0x1c3f94, shirt: 0x1c3f94, mark: slash('#f26a21') },
  payless: { id: 'rcc-payless', name: 'PAYLESS', ink: '#1d4fc0', font: `italic 900 1em ${SANS}`, wall: 0xd8e2f0, desk: 0x2a5ac0, shirt: 0x2a5ac0, mark: none },
  thrifty: { id: 'rcc-thrifty', name: 'Thrifty', ink: '#1f5fd0', font: 'italic 900 1em "Segoe Script", "Brush Script MT", cursive', wall: 0xe6ecf4, desk: 0x2468c8, shirt: 0x2468c8, mark: none },
  sixt: { id: 'rcc-sixt', name: 'SIXT', ink: '#16171a', font: `900 1em ${SANS}`, wall: 0xf05a1e, desk: 0x1b1c1f, shirt: 0xf05a1e, mark: slash('#ff5f00') },
  enterprise: { id: 'rcc-enterprise', name: 'enterprise', ink: '#3b4045', font: `800 1em ${SANS}`, wall: 0xd9d0bd, desk: 0x2c7a4c, shirt: 0x2c7a4c, mark: under('#169a5a') },
  dollar: { id: 'rcc-dollar', name: 'dollar.', ink: '#d01f34', font: `800 1em ${SANS}`, wall: 0xeae6e0, desk: 0xc82038, shirt: 0xc82038, mark: none },
  national: { id: 'rcc-national', name: 'National', ink: '#0d7a45', font: `italic 800 1em ${SANS}`, wall: 0xdfe8dd, desk: 0x0f7a46, shirt: 0x0f7a46, mark: none },
  alamo: { id: 'rcc-alamo', name: 'Alamo', ink: '#0b4aa0', font: `900 1em ${SANS}`, wall: 0xe2e6ee, desk: 0x0b4aa0, shirt: 0x0b4aa0, mark: under('#ffd23c') },
};

/** Which part of which side of the lobby each company has (side = corner it starts from), and how deep its room is. */
const BAYS: ReadonlyArray<readonly [brand: keyof typeof BRANDS & string, side: number, from: number, to: number, deep: number]> = [
  ['hertz', 0, 0.03, 0.6, 7.2],
  ['alamo', 6, 0.34, 0.64, 6.6],
  ['national', 6, 0.67, 0.97, 7.4],
  ['dollar', 10, 0.02, 0.48, 8.4],
  ['enterprise', 10, 0.52, 0.98, 8.4],
  ['sixt', 11, 0.02, 0.98, 8.4],
  ['thrifty', 12, 0.02, 0.98, 8.4],
  ['payless', 16, 0.02, 0.98, 8.4],
  ['budget', 17, 0.02, 0.98, 8.4],
  ['avis', 18, 0.02, 0.98, 8.4],
];
/** The ways to the garage: the side each opens in, its letter, and the box of its hall. */
const WAYS = [
  { side: 20, letter: 'C', who: 'Hertz   AVIS   Budget', x0: 3, x1: 16.7, z0: -64.4, z1: -34.65 },
  { side: 14, letter: 'B', who: 'Payless   Thrifty   SIXT', x0: -45.6, x1: -9.5, z0: -6.6, z1: 6.8 },
  { side: 8, letter: 'A', who: 'enterprise   dollar   National   Alamo', x0: 3.1, x1: 16.4, z0: 34.6, z1: 64.4 },
] as const;
/** Glass, from the floor to the ceiling, with doors in the middle three sides. */
const GLASS = [1, 2, 3, 4, 5] as const;
const DOORS = [2, 3, 4] as const;
const DOOR = { half: 1.7, h: 2.7 } as const;

interface Side {
  a: P;
  b: P;
  len: number;
  /** Along it, and into the lobby. */
  d: P;
  n: P;
  mid: P;
  yaw: number;
}
/** The stretch from `a` to `b` of a wall that has the room on its right hand. */
function side(a: P, b: P): Side {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const len = Math.hypot(dx, dz);
  const d: P = [dx / len, dz / len];
  const n: P = [-d[1], d[0]];
  return { a, b, len, d, n, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], yaw: Math.atan2(n[0], n[1]) };
}
const part = (s: Side, t0: number, t1: number): Side => {
  const at = (t: number): P => [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
  return side(at(t0), at(t1));
};
const on = (s: Side, u: number, n: number): P => [s.mid[0] + s.d[0] * u + s.n[0] * n, s.mid[1] + s.d[1] * u + s.n[1] * n];
const SIDES = CORE.map((p, i) => side(p, CORE[(i + 1) % CORE.length]));

/** A solid wall from one point to another, in short boxes along the compass, so he stops at a slanting one and not a yard short of it. */
function solid(b: WorldBuilder, [ax, az]: P, [bx, bz]: P, half: number, y0: number, y1: number): void {
  const n = Math.max(1, Math.ceil(Math.min(Math.abs(bx - ax), Math.abs(bz - az)) / 0.4));
  for (let i = 0; i < n; i++) {
    const [x0, x1, z0, z1] = [ax + ((bx - ax) * i) / n, ax + ((bx - ax) * (i + 1)) / n, az + ((bz - az) * i) / n, az + ((bz - az) * (i + 1)) / n];
    b.collider(Math.min(x0, x1) - half, Math.max(x0, x1) + half, Math.min(z0, z1) - half, Math.max(z0, z1) + half, y0, y1, true);
  }
}

let _planks: THREE.MeshStandardMaterial | null = null;
/** The ceiling: long grey metal planks. */
const planks = (): THREE.MeshStandardMaterial =>
  (_planks ??= mapLit(
    canvasTex(256, 256, (ctx, w, h) => {
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = ['#a9aaaa', '#a3a4a5', '#adaeae', '#a6a7a6'][i % 4];
        ctx.fillRect(0, (i * h) / 8, w, h / 8);
        ctx.fillStyle = '#7e8081';
        ctx.fillRect(0, (i * h) / 8, w, 2);
      }
    }, true),
    0.5,
    0.25,
  ));
let _carpet: THREE.MeshStandardMaterial | null = null;
const carpet = (): THREE.MeshStandardMaterial =>
  (_carpet ??= mapLit(
    canvasTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#8c8c8c';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1500; i++) {
        ctx.fillStyle = i % 2 ? '#7a7a7a' : '#a0a0a0';
        ctx.fillRect((i * 71) % w, (i * 37 + (i >> 3)) % h, 2, 1);
      }
    }, true),
    0.95,
  ));

/** A company's name on the white panels of the wall over its bay. */
function nameBoard(brand: Brand) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number): void => {
    ctx.fillStyle = PANEL;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(80,84,90,0.35)';
    for (let i = 1; i < 6; i++) ctx.fillRect((i * w) / 6, 0, 1.5, h);
    ctx.fillRect(0, h * 0.52, w, 1.5);
    ctx.fillRect(0, h - 5, w, 5);
    const size = h * 0.44;
    ctx.font = brand.font.replace('1em', `${size}px`);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const has = brand.mark !== none;
    brand.mark(ctx, brand.name === 'Budget' || brand.name === 'SIXT' ? w / 2 - ctx.measureText(brand.name).width / 2 - size * 0.5 : w / 2, h * 0.45, size * 0.55);
    ctx.fillStyle = 'rgba(40,42,48,0.35)';
    ctx.fillText(brand.name, w / 2 + (has ? 6 : 0) + 3, h * 0.45 + 4);
    ctx.fillStyle = brand.ink;
    ctx.fillText(brand.name, w / 2 + (has ? 6 : 0), h * 0.45);
  };
}

export function buildRentalLobby(b: WorldBuilder): void {
  const f = new Fitout(b, 'Rent-A-Car Center', [1024, 2048]);
  const { sheet } = f;
  const steel = vcMat(0.35, 0.6);
  const satin = vcMat(0.45);
  const matt = vcMat(0.85);

  // ---------------------------------------------------------------- the pictures
  const boards = new Map(Object.values(BRANDS).map((q) => [q.id, sheet.add(500, 116, nameBoard(q))]));
  const plain = sheet.add(500, 60, (ctx, w, h) => {
    ctx.fillStyle = PANEL;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(80,84,90,0.35)';
    for (let i = 1; i < 6; i++) ctx.fillRect((i * w) / 6, 0, 1.5, h);
    ctx.fillRect(0, h * 0.52, w, 1.5);
  });
  const film = (top: string, foot: string, big: string, small: string): Px =>
    sheet.add(500, 270, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, top);
      g.addColorStop(1, foot);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // hills, a road to them, a car on it
      ctx.fillStyle = 'rgba(30,18,40,0.55)';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.62);
      for (let i = 0; i <= 10; i++) ctx.lineTo((i * w) / 10, h * (0.5 + 0.09 * Math.sin(i * 2.1 + big.length)));
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();
      ctx.fillStyle = '#2b2b30';
      ctx.beginPath();
      ctx.moveTo(w * 0.47, h * 0.6);
      ctx.lineTo(w * 0.53, h * 0.6);
      ctx.lineTo(w * 0.86, h);
      ctx.lineTo(w * 0.14, h);
      ctx.fill();
      ctx.fillStyle = '#ffd23c';
      for (const [y, s] of [[0.68, 2], [0.78, 4], [0.92, 7]]) ctx.fillRect(w / 2 - s / 2, h * y, s, s * 3);
      ctx.fillStyle = '#ffffff';
      fitText(ctx, big, w / 2, h * 0.2, 44, w - 40, SANS, '900');
      fitText(ctx, small, w / 2, h * 0.36, 23, w - 40, SANS, '600');
    });
  const films = [
    film('#f08a3c', '#7a2a5c', 'WELCOME TO LAS VEGAS', 'Your car is this way'),
    film('#3c8ad8', '#e8c088', 'RED ROCK IS 20 MILES AWAY', 'The slots are closer'),
    film('#5a3ca8', '#e8508a', 'BRING IT BACK FULL', 'So says the paper Lou did not read'),
  ];
  const way = (w: number, h: number, big: string, small?: string): Px =>
    sheet.add(w, h, (ctx) => {
      ctx.fillStyle = '#23262b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      fitText(ctx, big, w / 2, small ? h * 0.36 : h / 2, small ? h * 0.44 : h * 0.6, w - 20, SANS, '600');
      if (small) {
        ctx.fillStyle = '#ffd23c';
        fitText(ctx, small, w / 2, h * 0.76, h * 0.28, w - 20, SANS, '600');
      }
    });
  const letters = WAYS.map((w) => sheet.text(100, 100, w.letter, '#ffffff', '#23262b', SANS));
  const garages = WAYS.map((w) => way(500, 60, '↑  Garage', w.who));
  const buses = way(500, 76, 'Shuttle to Harry Reid International Airport  →', 'Terminal 1   •   Terminal 3   •   the Strip');
  const front = sheet.add(1000, 100, (ctx, w, h) => {
    ctx.fillStyle = '#2c4f86';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    fitText(ctx, 'RENT-A-CAR CENTER', w / 2, h * 0.42, 62, w - 40, SANS, '800');
    fitText(ctx, 'Harry Reid International Airport', w / 2, h * 0.84, 22, w - 40, SANS, '600');
  });
  const checked = sheet.add(120, 190, (ctx, w, h) => {
    ctx.fillStyle = '#f6f5f1';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f6a44';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#26292e';
    for (const [i, t] of ['Checked in', 'online?', 'Go straight to', 'the garage']) fitText(ctx, t as string, w / 2, 62 + Number(i) * 26, 18, w - 12, SANS, '700');
  });

  // ---------------------------------------------------------------- the shell: seen from the street, always there
  const shell = new Kit();
  const ring: P[] = [...REST, ...CORE.slice(7), CORE[0]];
  // the roofs: a flat one round the lobby, the lobby's own over it with its broad eaves
  flat(shell, matt, ring, ROOF, 1, 0xb9b3a8);
  const drum = CORE.map(([x, z]): P => [MID[0] + (x - MID[0]) * 1.05, MID[1] + (z - MID[1]) * 1.05]);
  const slab = (pts: readonly P[], y: number, h: number, color: number): void => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    shell.add(g, matt, color, 0, y, 0);
  };
  slab(drum, TOP + 0.35, 0.5, 0xd9d2c4);
  b.collider(-9, 30, -30, 30, TOP, TOP + 0.85, false);
  /** A stretch of an outer wall from (u0, y0) to (u1, y1), a hand thick, outside of the line. */
  const REST_SIDES = REST.slice(1).map((p, i) => side(REST[i], p));
  for (const s of REST_SIDES) {
    // (walked the other way round than the lobby: its own right hand is outside)
    const way1 = WAYS.find((w) => s.mid[0] > w.x0 - 25 && s.mid[0] < w.x1 + 25 && ((w.letter === 'B' && Math.abs(s.d[0]) < 0.05 && s.mid[0] < -30) || (w.letter === 'C' && s.mid[1] < -53 && Math.abs(s.d[1]) < 0.05) || (w.letter === 'A' && s.mid[1] > 53 && Math.abs(s.d[1]) < 0.05)));
    const gap = way1 ? (way1.letter === 'B' ? [way1.z0, way1.z1] : [way1.x0, way1.x1]) : null;
    const along = (u: number): number => (way1?.letter === 'B' ? s.mid[1] + s.d[1] * u : s.mid[0] + s.d[0] * u);
    const cuts = gap ? [-s.len / 2, ...gap.map((v) => (v - along(0)) / (along(1) - along(0))).sort((p, q) => p - q), s.len / 2] : [-s.len / 2, s.len / 2];
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [u0, u1] = [cuts[i], cuts[i + 1]];
      const open = i === 1;
      const y0 = open ? BAY + 0.15 : 0;
      solid(b, on(s, u0, 0), on(s, u1, 0), 0.18, y0, ROOF + 0.7);
      shell.at(s.mid[0], 0, s.mid[1], s.yaw, () => {
        const [m, w] = [(u0 + u1) / 2, u1 - u0];
        shell.box(matt, 0xc6b49c, m, (y0 + ROOF + 0.7) / 2, 0, w, ROOF + 0.7 - y0, 0.34);
        shell.box(matt, 0x9b8772, m, ROOF + 0.62, 0.03, w + 0.1, 0.2, 0.46);
        if (open) return;
        shell.box(matt, 0x8a7663, m, 0.45, 0.03, w, 0.9, 0.36);
        for (const y of [2.5, 4.2]) shell.box(matt, 0xaa977f, m, y, 0.02, w, 0.06, 0.34);
        const n = Math.max(1, Math.round(w / 4));
        for (let j = 0; j < n; j++) {
          const u = u0 + ((j + 0.5) * w) / n;
          shell.box(satin, 0x31465c, u, 5.25, 0.06, w / n - 0.9, 1.1, 0.26);
          shell.box(matt, 0x9b8772, u - w / n / 2, 3.6, 0.04, 0.3, 7, 0.36);
        }
      });
    }
  }
  // ---- the lobby's own wall above that roof: glass all round under the eaves
  const pane = new THREE.MeshStandardMaterial({ color: 0xbfd8ea, transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.2, depthWrite: false });
  SIDES.forEach((s, i) => {
    const glazed = (GLASS as readonly number[]).includes(i);
    const y0 = glazed ? 0 : FASCIA[1];
    const doors = (DOORS as readonly number[]).includes(i);
    shell.at(s.mid[0], 0, s.mid[1], s.yaw, () => {
      const n = Math.max(1, Math.round(s.len / 1.7));
      for (let j = 0; j <= n; j++) {
        const u = -s.len / 2 + (j * s.len) / n;
        if (doors && Math.abs(u) < DOOR.half - 0.1) shell.box(steel, 0x5b6067, u, (DOOR.h + TOP + 0.35) / 2, 0, 0.09, TOP + 0.35 - DOOR.h, 0.16);
        else shell.box(steel, 0x5b6067, u, (y0 + TOP + 0.35) / 2, 0, j % n ? 0.09 : 0.22, TOP + 0.35 - y0, j % n ? 0.16 : 0.3);
      }
      for (const y of glazed ? [0.08, DOOR.h, 5, 6.7, TOP + 0.3] : [y0 + 0.05, TOP + 0.3]) {
        if (doors && y < 1) for (const q of [-1, 1]) shell.box(steel, 0x5b6067, (q * (s.len / 2 + DOOR.half)) / 2, y, 0, s.len / 2 - DOOR.half, 0.16, 0.14);
        else shell.box(steel, 0x5b6067, 0, y, 0, s.len, 0.1, 0.14);
      }
      if (doors) {
        for (const q of [-1, 1]) {
          shell.box(steel, 0x3a3e44, q * DOOR.half, DOOR.h / 2, 0, 0.14, DOOR.h, 0.24);
          // the leaves stand open against the glass
          shell.box(steel, 0x3a3e44, q * (DOOR.half + 0.85), 1.3, 0.12, 1.5, 0.08, 0.05);
        }
        shell.box(steel, 0x3a3e44, 0, 0.03, 0, DOOR.half * 2, 0.03, 1.2);
      }
    });
    const clear = (u0: number, u1: number, lo: number, hi: number): void => {
      const [x, z] = on(s, (u0 + u1) / 2, 0);
      b.add(new THREE.Mesh(new THREE.PlaneGeometry(u1 - u0, hi - lo), pane), x, (lo + hi) / 2, z, s.yaw);
    };
    const h = s.len / 2;
    if (doors) {
      clear(-h, -DOOR.half, 0.1, DOOR.h);
      clear(DOOR.half, h, 0.1, DOOR.h);
      clear(-h, h, DOOR.h, TOP);
      solid(b, on(s, -h, 0), on(s, -DOOR.half, 0), 0.12, 0, TOP);
      solid(b, on(s, DOOR.half, 0), on(s, h, 0), 0.12, 0, TOP);
      solid(b, on(s, -DOOR.half, 0), on(s, DOOR.half, 0), 0.12, DOOR.h, TOP);
      usableDoor(...on(s, 0, 0), -s.n[0], -s.n[1], 0, 1.5, 2);
    } else {
      clear(-h, h, y0, TOP);
      if (glazed) solid(b, s.a, s.b, 0.12, 0, TOP);
      else solid(b, s.a, s.b, 0.12, FASCIA[0], TOP);
    }
  });
  // ---- the roof over the way from the doors to the buses: beige, with lit panels in its underside, on leaning legs
  const canopy: readonly P[] = [[32.7, 11.3], [52.8, 13.3], [50, 0], [52.7, -13.8], [32.6, -12], [34, -6.9], [34.1, 5.4]];
  slab(canopy, 5, 0.75, 0xd6cbb8);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) {
    const [x, z] = [36.6 + i * 3.1, -9.6 + j * 3.2];
    if (x > 50 - Math.abs(z) * 0.02) continue;
    shell.box(glowMat(), 0xfff4da, x, 4.98, z, 1.9, 0.03, 1.5);
  }
  for (const [x, z] of [[49.6, 11.4], [48, 1.4], [48, -1.6], [49.6, -11.8], [40.5, 11], [40.5, -11.4]]) {
    shell.box(matt, 0xc9bda8, x, 2.5, z, 0.75, 5.1, 0.75, 0, 0, x > 45 ? -0.1 : 0);
    b.collider(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, 5, true);
  }
  flat(shell, vcMat(0.92), [[32.4, 11.2], [54, 14.5], [54, -15], [32.4, -12]], 0.045, 1, 0xb4aea2);
  shell.box(satin, 0x2c4f86, 51, 6.75, 0, 0.3, 1.9, 15.6);
  for (const z of [-6, 0, 6]) shell.box(steel, 0x5b6067, 50.8, 5.9, z, 0.14, 0.6, 0.14);
  // the rails that keep the line for the bus
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const z = s * (3.5 + i * 2.2);
    shell.cyl(steel, 0xc4c8cc, 53.2, 0.5, z, 0.05, 0.05, 1, 8);
    if (i) shell.box(steel, 0xc4c8cc, 53.2, 0.9, z - s * 1.1, 0.05, 0.05, 2.2);
  }
  for (const s of [-1, 1]) b.collider(53.1, 53.3, s > 0 ? 3.5 : -12.3, s > 0 ? 12.3 : -3.5, 0, 1, true);
  shell.flush(b.root);

  // ---------------------------------------------------------------- the floor and the ceiling of the lobby
  f.draw((k) => {
    flat(k, terrazzo(), CORE, 0.05, 3.2, 0xe4d9c2);
    const band = (r0: number, r1: number, tint: number): void => {
      const n = 48;
      for (let i = 0; i < n; i++) {
        const at = (a: number, r: number): P => [MID[0] + 2 + Math.cos(a) * r * 0.62, Math.sin(a) * r];
        const [p, q] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
        flat(k, terrazzo(), [at(p, r0), at(p, r1), at(q, r1), at(q, r0)], 0.056, 3.2, tint);
      }
    };
    band(25.5, 28.5, 0x8493a8);
    band(12, 13.2, 0x8493a8);
    // grey metal overhead, cut by dark slots with small lamps in them that run out from the middle
    const g = new THREE.ShapeGeometry(new THREE.Shape(CORE.map(([x, z]) => new THREE.Vector2(x, z))));
    g.rotateX(Math.PI / 2);
    const [p, uv] = [g.getAttribute('position'), g.getAttribute('uv')];
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.4, p.getZ(i) / 2.4);
    k.add(g, planks(), 0xffffff, 0, TOP, 0);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.31;
      const reach = 1 / Math.hypot(Math.cos(a) / 21, Math.sin(a) / 32);
      const [cx, cz] = [Math.cos(a), Math.sin(a)];
      k.box(matt, 0x141518, MID[0] + (cx * (reach + 5)) / 2, TOP - 0.02, MID[1] + (cz * (reach + 5)) / 2, reach - 5, 0.04, 0.3, -a);
      for (let r = 7; r < reach; r += 5) k.cyl(glowMat(), 0xfff3d8, MID[0] + cx * r, TOP - 0.05, MID[1] + cz * r, 0.1, 0.1, 0.04, 10);
    }
  });

  // ---------------------------------------------------------------- the walls round it
  /** The dark pier at a corner of the lobby, with its lamp: a flared glass torch. */
  const torch = (k: Kit, x: number, z: number, y: number, r: number): void => {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      k.box(glowMat(), 0xfff0d2, x + Math.cos(a) * (r + 0.1), y, z + Math.sin(a) * (r + 0.1), 0.05, 0.95, 0.34, -a, 0, -0.2);
      k.box(steel, 0x4a4e55, x + Math.cos(a) * (r + 0.03), y - 0.5, z + Math.sin(a) * (r + 0.03), 0.08, 0.14, 0.4, -a);
    }
  };
  CORE.forEach(([x, z], i) => {
    if (i >= 2 && i <= 5) return;
    b.collider(x - 0.42, x + 0.42, z - 0.42, z + 0.42, 0, TOP, true);
    f.draw((k) => {
      k.cyl(satin, 0x666b72, x, TOP / 2, z, 0.42, 0.42, TOP, 14);
      torch(k, x, z, 2.75, 0.42);
    });
  });
  /** The white wall over a stretch of the lobby's side, with a name or a film on it. */
  const over = (s: Side, px: Px, screen?: Px): void =>
    f.draw((k, _p, sh) => k.at(s.mid[0], 0, s.mid[1], s.yaw, () => {
      const [y0, y1] = FASCIA;
      k.box(matt, 0xdcdde0, 0, (y0 + y1) / 2, -0.1, s.len, y1 - y0, 0.2);
      sh.quad(k, px, 0, (y0 + y1) / 2, 0.01, s.len, y1 - y0, 0, 0xffffff, true);
      k.box(satin, 0x53575e, 0, y0 - 0.06, 0.03, s.len, 0.14, 0.3);
      k.box(satin, 0x3a3d43, 0, y1 - 0.22, 0.03, Math.min(2, s.len * 0.3), 0.16, 0.02);
      if (!screen) return;
      const w = Math.min(s.len - 0.8, 6.4);
      k.box(satin, 0x15171b, 0, 5.55, 0.12, w + 0.24, w * 0.52 + 0.24, 0.24);
      sh.quad(k, screen, 0, 5.55, 0.25, w, w * 0.52);
    }));
  /** A closed stretch: a wall to the floor. */
  const shut = (s: Side, film?: Px): void => {
    solid(b, s.a, s.b, 0.15, 0, FASCIA[0]);
    over(s, plain);
    f.draw((k, _p, sh) => k.at(s.mid[0], 0, s.mid[1], s.yaw, () => {
      k.box(matt, 0xcfc9bd, 0, FASCIA[0] / 2, -0.1, s.len, FASCIA[0], 0.24);
      k.box(satin, 0x5d6168, 0, 0.12, 0.03, s.len, 0.22, 0.04);
      if (!film) return;
      const w = Math.min(s.len - 1.2, 4.4);
      k.box(satin, 0x1c1f24, 0, 1.75, 0.05, w + 0.16, w * 0.54 + 0.16, 0.08);
      sh.quad(k, film, 0, 1.75, 0.1, w, w * 0.54);
    }));
  };

  for (const [name, at, t0, t1, deep] of BAYS) {
    const q = BRANDS[name];
    const s = part(SIDES[at], t0, t1);
    const w = s.len;
    const n = BAYS.findIndex((r) => r[0] === name);
    over(s, boards.get(q.id)!);
    // its room: the back wall and the two sides
    for (const [p, r] of [[on(s, -w / 2, 0), on(s, -w / 2, -deep)], [on(s, -w / 2, -deep), on(s, w / 2, -deep)], [on(s, w / 2, -deep), on(s, w / 2, 0)]]) solid(b, p, r, 0.12, 0, BAY);
    const desk = w - 2.6;
    solid(b, on(s, -desk / 2, -deep + 2.5), on(s, desk / 2, -deep + 2.5), 0.34, 0, 1.12);
    const [sx, sz] = on(s, 0, -deep + 3.7);
    const [e0, e1] = [on(s, -desk / 2 + 0.8, -deep + 3.7), on(s, desk / 2 - 0.8, -deep + 3.7)];
    b.shopSpots.push({ kind: 'store', catalog: q.id, position: new THREE.Vector3(e0[0], 0, e0[1]), end: new THREE.Vector3(e1[0], 0, e1[1]), radius: 1.7, label: `${q.name.replace('.', '')} counter`, hint: 'damage waivers, road snacks, a keepsake' });
    looksUsable('desk', sx, sz);
    b.zone(`${q.name.replace('.', '')}, Rent-A-Car Center`, sx - 3, sx + 3, sz - 3, sz + 3);
    f.draw((k, ppl, sh) => {
      k.at(s.mid[0], 0, s.mid[1], s.yaw, () => {
        k.box(carpet(), [0x5d5a5c, 0x54585e, 0x625c56][n % 3], 0, 0.035, -deep / 2, w, 0.05, deep);
        k.box(matt, 0xe7e4dc, 0, BAY + 0.05, -deep / 2, w, 0.1, deep);
        k.box(matt, q.wall, 0, BAY / 2, -deep + 0.06, w, BAY, 0.12);
        for (const u of [-1, 1]) k.box(matt, 0xe2ddd2, u * (w / 2 - 0.06), BAY / 2, -deep / 2, 0.12, BAY, deep);
        // a band of its colour under the ceiling over the counter, flat lamps
        k.box(satin, q.desk, 0, BAY - 0.22, -deep + 2.6, w - 0.3, 0.44, 0.16);
        for (let i = 0; i < Math.round(w / 2.6); i++) for (const z of [-1.6, -deep + 4.2, -deep + 1.2]) k.box(glowMat(), 0xfff8ea, -w / 2 + ((i + 0.5) * w) / Math.round(w / 2.6), BAY - 0.012, z, 1.15, 0.02, 0.55);
        // its name on the back wall between two screens
        const sign = Math.min(3.6, w * 0.42);
        k.box(satin, 0xd4d6d9, 0, 2.2, -deep + 0.16, sign + 0.1, sign * 0.232 + 0.1, 0.08);
        sh.quad(k, boards.get(q.id)!, 0, 2.2, -deep + 0.21, sign, sign * 0.232);
        for (const u of [-1, 1]) {
          const at1 = u * (sign / 2 + (w / 2 - sign / 2) / 2);
          const sw = Math.min(1.5, w / 2 - sign / 2 - 0.4);
          k.box(satin, 0x17191d, at1, 2.15, -deep + 0.16, sw + 0.08, sw * 0.56 + 0.08, 0.08);
          sh.quad(k, films[(n + (u > 0 ? 1 : 0)) % 3], at1, 2.15, -deep + 0.21, sw, sw * 0.56);
        }
        // the counter, its tills
        k.box(satin, q.desk, 0, 0.54, -deep + 2.5, desk, 1.08, 0.6);
        k.box(vcMat(0.25, 0.2), 0x2d3138, 0, 1.1, -deep + 2.5, desk + 0.12, 0.06, 0.74);
        k.box(satin, 0xe9e7e2, 0, 0.12, -deep + 2.82, desk, 0.2, 0.03);
        const tills = Math.max(2, Math.round(desk / 2.1));
        for (let i = 0; i < tills; i++) {
          const u = -desk / 2 + ((i + 0.5) * desk) / tills;
          k.box(satin, 0x17191d, u - 0.42, 1.34, -deep + 2.4, 0.42, 0.28, 0.04, 0.35);
          k.box(satin, 0x17191d, u - 0.42, 1.17, -deep + 2.4, 0.12, 0.1, 0.1);
          k.box(satin, 0x2a2d33, u + 0.35, 1.16, -deep + 2.66, 0.12, 0.05, 0.2);
          k.box(vcMat(0.7), 0xf4f2ea, u + 0.05, 1.135, -deep + 2.62, 0.22, 0.012, 0.3, 0.2);
        }
        for (const z of [-deep + 4.6, -deep + 5.8]) if (z < -1) ropeLine(k, -w / 2 + 1.6, z, w / 2 - 1.6, z, 0x2b2e34, 0x22252a);
        k.box(satin, 0x24272c, w / 2 - 0.9, 0.6, -0.7, 0.72, 1.2, 0.05, -0.3);
        sh.quad(k, checked, w / 2 - 0.91, 0.72, -0.67, 0.6, 0.95, -0.3, 0xffffff, true);
      });
      const tills = Math.max(2, Math.round(desk / 2.1));
      for (let i = 0; i < tills; i++) {
        const u = -desk / 2 + ((i + 0.5) * desk) / tills;
        const [ax, az] = on(s, u, -deep + 1.75);
        if ((i + n) % 4 !== 3) ppl.standing.push({ x: ax, z: az, rot: s.yaw, shirt: 0xf2f2f0, vest: q.shirt });
        if ((i + n) % 3 !== 1) {
          const [gx, gz] = on(s, u, -deep + 3.35);
          ppl.standing.push({ x: gx, z: gz, rot: s.yaw + Math.PI, shirt: GUEST_SHIRTS[(i * 5 + n * 3) % GUEST_SHIRTS.length] });
          const [bx, bz] = on(s, u + 0.6, -deep + 3.5);
          suitcase(k, bx, bz, s.yaw + 0.3, BAGS[(i * 3 + n) % BAGS.length]);
        }
      }
    });
  }
  // the stretches of those walls that no company has
  shut(part(SIDES[0], 0.6, 1), films[1]);
  shut(part(SIDES[6], 0, 0.34), films[2]);
  for (const [i, t0, t1] of [[0, 0, 0.03], [6, 0.64, 0.67], [6, 0.97, 1], [10, 0, 0.02], [10, 0.48, 0.52], [10, 0.98, 1], [11, 0, 0.02], [11, 0.98, 1], [12, 0, 0.02], [12, 0.98, 1], [16, 0, 0.02], [16, 0.98, 1], [17, 0, 0.02], [17, 0.98, 1], [18, 0, 0.02], [18, 0.98, 1]] as const)
    shut(part(SIDES[i], t0, t1));
  for (const i of [7, 9, 13, 15, 19, 21]) shut(SIDES[i], i % 2 && SIDES[i].len > 5 ? films[i % 3] : undefined);

  // ---------------------------------------------------------------- the ways to the garage
  WAYS.forEach((w, i) => {
    const s = SIDES[w.side];
    over(s, plain, films[i]);
    const alongX = w.letter === 'B';
    const walls: ReadonlyArray<readonly [P, P]> = alongX ? [[[w.x0, w.z0], [w.x1, w.z0]], [[w.x0, w.z1], [w.x1, w.z1]]] : [[[w.x0, w.z0], [w.x0, w.z1]], [[w.x1, w.z0], [w.x1, w.z1]]];
    for (const [p, q] of walls) solid(b, p, q, 0.12, 0, BAY);
    b.collider(w.x0, w.x1, w.z0, w.z1, BAY, BAY + 0.4, false);
    const [cx, cz, lx, lz] = [(w.x0 + w.x1) / 2, (w.z0 + w.z1) / 2, w.x1 - w.x0, w.z1 - w.z0];
    b.zone(`Way ${w.letter} to the garage, Rent-A-Car Center`, w.x0, w.x1, w.z0, w.z1);
    f.draw((k, ppl, sh) => {
      flat(k, terrazzo(), [[w.x0, w.z0], [w.x1, w.z0], [w.x1, w.z1], [w.x0, w.z1]], 0.05, 3.2, 0xd6cdbb);
      k.box(matt, 0xdedbd3, cx, BAY + 0.05, cz, lx, 0.1, lz);
      for (const [p, q] of walls) {
        const t = side(p, q);
        k.box(matt, 0xd8d2c6, t.mid[0], BAY / 2, t.mid[1], alongX ? t.len : 0.2, BAY, alongX ? 0.2 : t.len);
        k.box(satin, 0x5d6168, t.mid[0], 0.12, t.mid[1], alongX ? t.len : 0.26, 0.22, alongX ? 0.26 : t.len);
      }
      const long = alongX ? lx : lz;
      for (let d = 2; d < long - 1; d += 3.4) for (const o of [-3, 3]) k.box(glowMat(), 0xfff8ea, alongX ? w.x0 + d : cx + o, BAY - 0.012, alongX ? cz + o : w.z0 + d, alongX ? 1.8 : 0.4, 0.02, alongX ? 0.4 : 1.8);
      k.at(s.mid[0], 0, s.mid[1], s.yaw, () => {
        k.box(satin, 0x23262b, 0, 3.12, 0.1, 5.6, 0.62, 0.12);
        sh.quad(k, garages[i], 0.45, 3.12, 0.17, 4.4, 0.53);
        k.box(satin, 0x23262b, 0, 3.86, 0.3, 0.86, 0.86, 0.14);
        sh.quad(k, letters[i], 0, 3.86, 0.38, 0.78, 0.78);
      });
      // somebody on his way with his bag
      const [gx, gz] = on(s, i - 1.2, -9);
      ppl.standing.push({ x: gx, z: gz, rot: s.yaw + Math.PI, shirt: GUEST_SHIRTS[i * 4 + 1] });
      suitcase(k, ...(on(s, i - 0.6, -8.6) as [number, number]), s.yaw, BAGS[i + 2]);
    });
  });

  // ---------------------------------------------------------------- in the middle: seats on blue carpet, coffee, round columns with their lamps
  f.draw((k) => k.box(carpet(), 0x46566e, 15.6, 0.045, 0, 10.4, 0.04, 22));
  for (const [i, z] of [-7.6, -2.6, 2.6, 7.6].entries()) {
    seatRow(b, f, 13.2, z, 6, -Math.PI / 2, 0, i % 2 ? [0, 3] : [4]);
    seatRow(b, f, 14, z, 6, Math.PI / 2, 0, i % 2 ? [2] : [1, 5]);
    seatRow(b, f, 18, z, 6, -Math.PI / 2, 0, i === 1 ? [2, 3] : []);
    seatRow(b, f, 18.8, z, 6, Math.PI / 2, 0, i === 2 ? [0, 4] : [3]);
  }
  for (const [x, z] of [[24.5, -13.5], [24.5, 13.5], [-1.5, -19], [-1.5, 19], [11, -25], [11, 25]]) {
    b.collider(x - 0.6, x + 0.6, z - 0.6, z + 0.6, 0, TOP, true);
    f.draw((k) => {
      k.cyl(satin, 0x8d9197, x, TOP / 2, z, 0.58, 0.58, TOP, 20);
      k.cyl(steel, 0xb9bdc2, x, 0.3, z, 0.63, 0.63, 0.6, 20);
      torch(k, x, z, 3.7, 0.58);
      k.cyl(steel, 0xb2b6bb, x + 1.05, 0.45, z, 0.24, 0.22, 0.9, 14);
      k.cyl(satin, 0x1c1e22, x + 1.05, 0.91, z, 0.2, 0.2, 0.03, 14);
    });
    b.collider(x + 0.8, x + 1.3, z - 0.25, z + 0.25, 0, 0.92, true);
  }
  f.food(-3.2, 0, Math.PI / 2, 10, 3.3, 0x2c2622, { text: 'STARBUCKS', fg: '#ffffff', bg: '#1d3b30', family: SANS }, 'rcc-starbucks', 'Starbucks, Rent-A-Car Center', 'a cold brew, a wrap, a puppuccino', 0xffe8c0, [0x8a5a30, 0xe8a0b0], { shirt: 0x1b1d22, vest: 0x0f5a3e });
  b.collider(-3.4, -3.05, -5, 5, 0, 3.3, true);
  f.draw((k) => k.box(matt, 0x3a322c, -3.28, 1.65, 0, 0.14, 3.3, 10));
  for (const [x, z, taken] of [[2.6, -4.6, true], [3.4, -1.5, false], [2.6, 4.6, false], [3.6, 2, true]] as const) {
    f.lowTable(x, z, 0x4a3524, 0x2b2b2e);
    f.chair(x + 0.95, z, -Math.PI / 2, 0x3a3f45, 0x2b2b2e, taken);
    f.chair(x - 0.95, z, Math.PI / 2, 0x3a3f45, 0x2b2b2e);
  }
  // the way back to the airport, over the doors
  const doors = SIDES[3];
  f.draw((k, ppl, sh) => {
    k.at(doors.mid[0], 0, doors.mid[1], doors.yaw, () => {
      k.box(satin, 0x23262b, 0, 3.35, 0.3, 7.2, 1.14, 0.14);
      sh.quad(k, buses, 0, 3.35, 0.38, 7, 1.06);
      for (const u of [-2.6, 2.6]) k.box(steel, 0x5b6067, u, 4.5, 0.3, 0.06, 1.2, 0.06);
    });
    for (const [i, [x, z]] of ([[27, -4], [26, 7], [21, -24], [4, -29], [20, 24], [6, 27], [-9, 12.5], [-10, -14], [28.5, 2.5], [8, 14], [9, -15]] as const).entries()) {
      ppl.standing.push({ x, z, rot: i * 2.3, shirt: GUEST_SHIRTS[(i * 7 + 2) % GUEST_SHIRTS.length] });
      if (i % 3) suitcase(k, x + 0.45, z + 0.3, i, BAGS[i % BAGS.length]);
    }
  });

  // ---------------------------------------------------------------- the name over the front (the sheet is painted here: every sign is on it by now)
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(15.4, 1.66), sheet.lit(0.6).clone());
  const signMat = sign.material as THREE.MeshStandardMaterial;
  {
    const uv = sign.geometry.getAttribute('uv');
    const [px, py, pw, ph] = front;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (px + uv.getX(i) * pw) / sheet.size[0], 1 - (py + (1 - uv.getY(i)) * ph) / sheet.size[1]);
    const n = uv.count;
    sign.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    signMat.emissive = new THREE.Color(0xffffff);
    signMat.emissiveMap = signMat.map;
    signMat.emissiveIntensity = 0.1;
  }
  b.nightGlow(signMat, 0.1, 0.95);
  b.add(sign, 51.17, 6.75, 0, Math.PI / 2);

  // ---------------------------------------------------------------- light, names, and when it is drawn
  for (const [x, z] of [[22, 0], [-2, 0], [10, -24], [10, 24]]) b.light(0xf6f4ee, 22, 34, x, 6.6, z, 0.7);
  b.light(0xffeccc, 20, 24, 43, 4.4, 0, 0);
  b.zone('Rent-A-Car Center', -36, 38, -53, 53);
  b.building(1, 0, 74, 107, '#2c4f86', 'Rent-A-Car Center');
  b.staticMarkers.push({ x: 34, z: 0, color: '#8ab4f8', glyph: '🚗', size: 3 });
  const gate: GateBox = {
    minX: -45.6,
    maxX: 38,
    minZ: -64.4,
    maxZ: 64.4,
    height: TOP + 0.4,
    doors: [
      { x: 34, z: 0, nx: 1, nz: 0, half: 19 },
      { x: -45.6, z: 0, nx: -1, nz: 0, half: 6.7 },
      { x: 9.8, z: -64.4, nx: 0, nz: -1, half: 6.8 },
      { x: 9.8, z: 64.4, nx: 0, nz: 1, half: 6.8 },
    ],
  };
  lazyInterior(b, 'interior:rental-lobby', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    f.each(k, ppl);
    k.flush(group);
    buildPeople(group, 'sit', ppl.seated);
    buildPeople(group, 'stand', ppl.standing);
    return [];
  });
}
