import * as THREE from 'three';
import { T3_DOOR as DOOR, T3_DOORS, T3_HALL as HALL, T3_UP, t3Front } from '../realMap/terminal3Facts.ts';
import type { WorldBuilder } from '../world/builder';
import { GUEST_SHIRTS, Kit, Walkers, buildSlots, gateOpen, glassMat, glowMat, peopleInGroups, slotBankSpots, usableDoor, vcMat, type GateBox, type PeopleLists, type SlotPlacement } from '../world/interiorKit';
import { Fitout } from '../world/newFloorKit';
import { canvasTex, lazyInterior, mapGlow, mapLit, uvTo, type Px } from '../world/themedKit';
import { decor, looksUsable } from '../world/usable';
import { lightPool } from '../world/walkinKit';
import '../world/airportT3Catalogs';
import { BAGS, DARK, STEEL, beltUnder, beltsTurn, carousel, carry, flat, oval, scanLane, seatRow, slidDoors, stairUnder, stairs, stairsTurn, suitcase, terrazzo, type Stairs } from './airportPieces';
import { beam, blueArroyo, butterflies, cloudNine, desertSunrise, rays, sunsetMirage } from './airportT3Art';
import { AIRLINES, SANS, SHEET, pictures } from './airportT3Signs';

/*
 * Terminal 3 at Harry Reid International (2012), the west end of its long curb wing, from photographs. Behind the curb doors is Level Zero: the baggage
 * claim, the customs exit, the slot machines. Two pairs of escalators go up to Level 2, the ticketing hall: 25 m deep, a folded white ceiling as high as five
 * storeys, skylights that come to a point over white trusses, and at the west end a wall of glass from the ground to the roof with coloured rods before it.
 * On our map the road runs at street level, so the hall upstairs has windows to the curb where the real one has doors. The floor over the baggage claim stands
 * open at the west window and round the escalators. Metres from the middle of the hall: x east, z south; the curb is to the north.
 */
const { x0, x1, z0, z1, h } = HALL;
const U = T3_UP.y;
const LOW = U - T3_UP.t;
/** Where the upper floor stops short of the west window. */
const EDGE = -84.2;
const WEST: Stairs = { foot: -66, top: -55.6, h: U, up: 0.95, down: -0.95, half: 0.6, steps: 30 };
const EAST: Stairs = { foot: 64, top: 53.6, h: U, up: -0.95, down: 0.95, half: 0.6, steps: 30 };
/** The openings in the upper floor over the escalators. */
const WELLS = [[-69.5, WEST.top], [EAST.top, 67.5]] as const;
const WELL = 3.2;
/** The carousels, and the big columns on Level Zero. */
const BELTS: ReadonlyArray<readonly [number, number]> = [[-37, 5.4], [-16, 5.4], [17, 5.4], [38, 5.4]];
const COLUMNS = [-70, -52, -34, -17, 4, 22, 40, 58, 71, 87] as const;
const COLUMN_Z = -5.8;
/** The skylights: their middles. Each is this far to either side at the curb wall, and all but closed at the other. */
const SKY = [-44, 2, 48] as const;
const FAN = 5;

const TAN = 0xb09e88;
const PALE = 0xe6dfd2;
const BRONZE = 0x4a4038;
const WOOD = 0x6a5140;

// ---------------------------------------------------------------- surfaces
let _panels: THREE.MeshStandardMaterial | null = null;
/** Big wall panels, 7.6 m by 1.9 m, thin joints between them. The colour comes from the piece. */
const panels = (): THREE.MeshStandardMaterial =>
  (_panels ??= mapLit(
    canvasTex(256, 128, (ctx, w, hh) => {
      ctx.fillStyle = '#e8e8e8';
      ctx.fillRect(0, 0, w, hh);
      ctx.fillStyle = '#efefef';
      ctx.fillRect(0, 0, w, hh / 2);
      ctx.fillStyle = '#8c8c8c';
      for (const y of [0, hh / 2]) ctx.fillRect(0, y, w, 1.5);
      ctx.fillStyle = '#b0b0b0';
      ctx.fillRect(0, 0, 1.2, hh);
    }, true),
    0.82,
  ));
let _lid: THREE.MeshBasicMaterial | null = null;
/** The ceilings: white panels with their joints. They have their own light, as Terminal 1's do. */
const lidMat = (): THREE.MeshBasicMaterial =>
  (_lid ??= mapGlow(
    canvasTex(256, 256, (ctx, w, hh) => {
      ctx.fillStyle = '#f4f1ea';
      ctx.fillRect(0, 0, w, hh);
      ctx.fillStyle = '#cfcbc2';
      for (let i = 0; i < 2; i++) ctx.fillRect(0, (i * hh) / 2, w, 1.5);
      ctx.fillRect(0, 0, 1.5, hh);
      ctx.fillStyle = '#a9a59c';
      ctx.beginPath();
      ctx.arc(w * 0.5, hh * 0.25, 3, 0, Math.PI * 2);
      ctx.fill();
    }, true),
  ));
let _sky: THREE.MeshBasicMaterial | null = null;
/** Frosted glass with the sky behind it: bright by day, dark blue at night. */
const skyMat = (): THREE.MeshBasicMaterial => (_sky ??= new THREE.MeshBasicMaterial({ vertexColors: true }));

/** A block of wall whose picture runs on over all its neighbours. */
function block(k: Kit, m: THREE.Material, tint: number, ax: number, bx: number, ay: number, by: number, az: number, bz: number, tx = 7.6, ty = 3.8): void {
  if (bx - ax < 0.01 || by - ay < 0.01) return;
  const g = new THREE.BoxGeometry(bx - ax, by - ay, bz - az).translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  const [p, n, uv] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('uv')];
  for (let i = 0; i < p.count; i++) {
    const side = Math.abs(n.getX(i)) > 0.5;
    const top = Math.abs(n.getY(i)) > 0.5;
    uv.setXY(i, (side ? p.getZ(i) : p.getX(i)) / tx, (top ? p.getZ(i) : p.getY(i)) / ty);
  }
  k.add(g, m, tint);
}

interface Hole {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
}
/** A wall along x with openings in it. */
function pierced(k: Kit, m: THREE.Material, tint: number, ax: number, bx: number, ay: number, by: number, az: number, bz: number, holes: readonly Hole[]): void {
  const xs = [...new Set([ax, bx, ...holes.flatMap((q) => [q.x0, q.x1])])].filter((x) => x >= ax && x <= bx).sort((p, q) => p - q);
  for (let i = 0; i + 1 < xs.length; i++) {
    const mid = (xs[i] + xs[i + 1]) / 2;
    let y = ay;
    for (const q of holes.filter((o) => o.x0 < mid && o.x1 > mid).sort((p, o) => p.y0 - o.y0)) {
      block(k, m, tint, xs[i], xs[i + 1], y, q.y0, az, bz);
      y = q.y1;
    }
    block(k, m, tint, xs[i], xs[i + 1], y, by, az, bz);
  }
}

// ---------------------------------------------------------------- the folded ceiling
type Corner = readonly [x: number, z: number, y: number];
/** The ceiling's facets: at the curb it is highest where the skylights are, on the other side it is lowest there. */
const FACETS: ReadonlyArray<{ readonly at: readonly [Corner, Corner, Corner]; readonly tint: number }> = (() => {
  const out: Array<{ at: [Corner, Corner, Corner]; tint: number }> = [];
  const quad = (a: Corner, b: Corner, c: Corner, d: Corner, t1: number, t2: number): void => {
    out.push({ at: [a, b, c], tint: t1 }, { at: [a, c, d], tint: t2 });
  };
  const folds = [-67, -21, 25, 71];
  const north = (x: number): Corner => [x, z0, 15.7];
  const south = (x: number): Corner => [x, z1, 17];
  quad([x0, z0, 18.3], [x0, z1, 18.3], south(folds[0]), north(folds[0]), 0xd6d0c4, 0xcac4b8);
  SKY.forEach((s, i) => {
    quad([s - FAN, z0, 18.7], [s - 0.4, z1, 13.8], south(folds[i]), north(folds[i]), 0xbab4a9, 0xd2ccc1);
    quad([s + FAN, z0, 18.7], [s + 0.4, z1, 13.8], south(folds[i + 1]), north(folds[i + 1]), 0xe0dacf, 0xcdc7bb);
  });
  quad([x1, z0, 17.6], [x1, z1, 17.6], south(folds[3]), north(folds[3]), 0xbdb7ac, 0xc9c3b7);
  return out;
})();
/** How high the ceiling is over a spot. */
function under(x: number, z: number): number {
  for (const { at: [a, b, c] } of FACETS) {
    const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (z - c[1])) / d;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (z - c[1])) / d;
    if (u > -0.001 && v > -0.001 && u + v < 1.001) return a[2] * u + b[2] * v + c[2] * (1 - u - v);
  }
  return 18.7 + ((z - z0) / (z1 - z0)) * (13.8 - 18.7); // in a skylight
}

function ceiling(k: Kit): void {
  const steel = vcMat(0.5, 0.2);
  const WHITE = 0xf2f0ea;
  for (const { at, tint } of FACETS) {
    // (seen from below, whichever way round its corners go)
    const [a, b, c] = at;
    const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? [a, b, c] : [a, c, b];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(turn.flatMap(([x, z, y]) => [x, y, z]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(turn.flatMap(([x, z]) => [x / 5.2, z / 5.2]), 2));
    g.computeVertexNormals();
    k.add(g, lidMat(), tint);
  }
  // the black slots and the sunk troughs of lamps, across the hall
  const across = (x: number, lean: number, za: number, zb: number, w: number, color: number, m: THREE.Material, off: number): void => {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const at = (t: number): [number, number, number] => {
        const z = za + (zb - za) * t;
        const u = x + lean * t;
        return [u, under(u, z) - off, z];
      };
      const [p, q] = [at(i / n), at((i + 1) / n)];
      if (Math.abs(p[1] - q[1]) < 1.6) beam(k, m, color, p, q, w, 0.03);
    }
  };
  for (let x = -86, i = 0; x < 88; x += 5.75, i++) {
    if (SKY.some((s) => Math.abs(x - s) < FAN + 1.4)) continue;
    const lean = i % 4 < 2 ? 1.6 : -1.6;
    if (i % 2) {
      across(x, lean, z0 + 0.4, z1 - 0.4, 0.1, 0x1a1a1a, glowMat(), 0.02);
      continue;
    }
    across(x, lean, z0 + 2, z1 - 2, 0.95, 0xa8a195, glowMat(), 0.02);
    across(x + 0.38, lean, z0 + 2, z1 - 2, 0.12, 0xfff3d8, glowMat(), 0.045);
    for (const t of [0.12, 0.37, 0.63, 0.88]) {
      const [u, z] = [x + lean * t, z0 + 2 + (z1 - z0 - 4) * t];
      k.add(new THREE.CircleGeometry(0.17, 12).rotateX(Math.PI / 2), glowMat(), 0xfffaf0, u - 0.1, under(u, z) - 0.1, z);
    }
  }
  // the skylights: frosted glass in its frames, the white trusses that come to a point
  for (const s of SKY) {
    const at = (t: number, e: number, y = 0): [number, number, number] => [s + e * (FAN + (0.4 - FAN) * t), 18.7 + (13.8 - 18.7) * t + y, z0 + (z1 - z0) * t];
    const pane = new THREE.BufferGeometry();
    pane.setAttribute('position', new THREE.Float32BufferAttribute([...at(0, -1, 0.6), ...at(0, 1, 0.6), ...at(1, 1, 0.6), ...at(1, -1, 0.6)], 3));
    pane.setIndex([0, 1, 2, 0, 2, 3]);
    pane.computeVertexNormals();
    k.add(pane, skyMat(), 0xffffff);
    for (const e of [-1, 1]) {
      beam(k, vcMat(0.6), WHITE, at(0, e, 0.3), at(1, e, 0.3), 0.14, 0.75);
      beam(k, steel, WHITE, at(0, e * 0.93, -0.35), at(0.98, e * 0.5, -0.05), 0.24, 0.42);
      // the lower chords, and what holds them up
      beam(k, steel, WHITE, [s + e * 4.5, 17, z0 + 0.4], [s + e * 0.25, 15.2, z0 + 13], 0.26, 0.4);
      beam(k, steel, WHITE, [s + e * 0.25, 15.2, z0 + 13], at(0.97, e * 0.4, -0.1), 0.24, 0.36);
      for (const t of [0.14, 0.3, 0.45]) beam(k, steel, WHITE, at(t, e * 0.85, -0.3), [s + e * (4.5 - 4.25 * t * 2), 17 - 1.8 * t * 2 + 0.1, z0 + 0.4 + 12.6 * t * 2], 0.1);
    }
    for (let t = 0; t < 0.93; t += 0.083) beam(k, steel, WHITE, at(t, -1, 0.42), at(t, 1, 0.42), 0.1, 0.16);
    for (const e of [-0.34, 0.34]) beam(k, steel, WHITE, at(0, e, 0.44), at(1, e, 0.44), 0.08, 0.12);
    beam(k, steel, WHITE, [s - FAN, 18.75, z0 + 0.15], [s + FAN, 18.75, z0 + 0.15], 0.3, 0.6);
  }
}

// ---------------------------------------------------------------- small things
/** Posts with a black strap between them. */
function strap(k: Kit, ax: number, az: number, cx: number, cz: number, y: number): void {
  const len = Math.hypot(cx - ax, cz - az);
  const n = Math.max(1, Math.round(len / 1.9));
  for (let i = 0; i <= n; i++) {
    const [x, z] = [ax + ((cx - ax) * i) / n, az + ((cz - az) * i) / n];
    k.add(new THREE.CylinderGeometry(0.035, 0.035, 0.96, 6, 1, true), vcMat(0.25, 0.9), 0xb8bcc0, x, y + 0.5, z);
    k.add(new THREE.ConeGeometry(0.18, 0.07, 9, 1, true), vcMat(0.4, 0.6), 0x3a3c40, x, y + 0.036, z);
    k.box(vcMat(0.8), 0x15161a, x, y + 0.94, z, 0.085, 0.1, 0.085);
  }
  k.box(vcMat(0.8), 0x17181b, (ax + cx) / 2, y + 0.92, (az + cz) / 2, 0.012, 0.055, len, Math.atan2(cx - ax, cz - az));
}

/** A glass railing with steel posts, along x or along z. */
function railing(b: WorldBuilder, f: Fitout, ax: number, az: number, cx: number, cz: number, y: number): void {
  b.collider(Math.min(ax, cx) - 0.05, Math.max(ax, cx) + 0.05, Math.min(az, cz) - 0.05, Math.max(az, cz) + 0.05, y, y + 1.1, true);
  f.draw((k) => {
    const len = Math.hypot(cx - ax, cz - az);
    const ry = Math.atan2(cx - ax, cz - az);
    const [mx, mz] = [(ax + cx) / 2, (az + cz) / 2];
    k.box(glassMat(), 0xffffff, mx, y + 0.56, mz, 0.025, 0.88, len, ry);
    k.box(vcMat(0.25, 0.85), 0xc4c8cc, mx, y + 1.09, mz, 0.09, 0.05, len + 0.05, ry);
    k.box(vcMat(0.3, 0.7), 0xb8b4aa, mx, y + 0.06, mz, 0.1, 0.14, len, ry);
    const n = Math.max(1, Math.round(len / 1.7));
    for (let i = 0; i <= n; i++) k.box(vcMat(0.3, 0.8), 0xa8acb0, ax + ((cx - ax) * i) / n, y + 0.55, az + ((cz - az) * i) / n, 0.05, 1.08, 0.05);
  });
}

/** What stands in the gift shops' windows, one stand of `i`: dice, little airliners, snow globes with the Strip in them, stacks of papers. */
function shelf(k: Kit, x: number, z: number, i: number): void {
  const white = vcMat(0.5);
  for (const y of [0.62, 1.22, 1.82]) k.box(white, 0xd8d2c6, x, y, z, 1.05, 0.05, 0.4);
  for (const s of [-1, 1]) k.box(vcMat(0.4, 0.6), 0x8a8478, x + s * 0.52, 1.05, z, 0.04, 1.7, 0.4);
  const row = (n: number, put: (u: number, j: number) => void): void => {
    for (let j = 0; j < n; j++) put(x + ((j + 0.5) / n - 0.5) * 0.96, j + i);
  };
  const rows: Array<(y: number) => void> = [
    (y) => row(5, (u, j) => {
      k.box(vcMat(0.35), [0xd8202a, 0xf4f2ec, 0x1f6fd0, 0x17181b][j % 4], u, y + 0.09, z + 0.04, 0.13, 0.13, 0.13, j * 0.5);
      k.box(glowMat(), j % 4 === 1 ? 0x17181b : 0xffffff, u, y + 0.158, z + 0.04, 0.035, 0.006, 0.035);
    }),
    (y) => row(2, (u, j) => {
      k.box(white, 0xf4f4f6, u, y + 0.16, z, 0.34, 0.06, 0.06);
      k.box(white, [0xd8202a, 0x1f4fb0, 0x46217a, 0x0b6236][j % 4], u - 0.14, y + 0.22, z, 0.07, 0.11, 0.015);
      k.box(white, 0xd4d6da, u + 0.02, y + 0.155, z, 0.08, 0.012, 0.34);
      k.box(vcMat(0.4, 0.7), 0x8a8c90, u, y + 0.07, z, 0.03, 0.13, 0.03);
    }),
    (y) => row(4, (u, j) => {
      k.box(vcMat(0.4), 0x3a2418, u, y + 0.045, z + 0.03, 0.15, 0.06, 0.15);
      k.add(new THREE.SphereGeometry(0.085, 8, 5), vcMat(0.12), [0x9ad4f0, 0xf0b4d4, 0xbce0a8, 0xf0d890][j % 4], u, y + 0.155, z + 0.03);
    }),
    (y) => row(3, (u, j) => {
      for (let q = 0; q < 4 + (j % 3); q++) k.box(vcMat(0.8), q % 2 ? 0xe6e2d8 : 0xf4f1e8, u, y + 0.045 + q * 0.03, z, 0.25, 0.026, 0.3, q * 0.06);
    }),
  ];
  [0.62, 1.22, 1.82].forEach((y, r) => rows[(i + r) % 4](y + 0.02));
}

export function buildTerminal3(b: WorldBuilder): void {
  const f = new Fitout(b, 'Terminal 3', SHEET);
  const pic = pictures(f);

  // ================================================================ the shell
  const T = 0.45;
  // the solid of the walls: whole, but for the doors
  const solidNorth = [x0 - T, ...T3_DOORS.flatMap((x) => [x - DOOR.half, x + DOOR.half]), x1 + T];
  for (let i = 0; i < solidNorth.length; i += 2) b.collider(solidNorth[i], solidNorth[i + 1], z0 - T, z0, 0, h, true);
  for (const x of T3_DOORS) b.collider(x - DOOR.half, x + DOOR.half, z0 - T, z0, DOOR.h, h, true);
  b.collider(x0 - T, x0, z0, z1, 0, h, true);
  b.collider(x1, x1 + T, z0, z1, 0, h, true);
  b.collider(x0 - T, x1 + T, z1, z1 + T, 0, h, true);
  b.collider(x0 - T, x1 + T, z0 - T, z1 + T, h, h + 0.4);
  // the upper floor
  const slabs: ReadonlyArray<readonly [number, number, number, number]> = [
    [EDGE, WELLS[0][0], z0, z1], [WELLS[0][1], WELLS[1][0], z0, z1], [WELLS[1][1], x1, z0, z1],
    ...WELLS.flatMap(([a, c]) => [[a, c, z0, -WELL], [a, c, WELL, z1]] as const),
  ];
  for (const [ax, bx, az, bz] of slabs) b.collider(ax, bx, az, bz, LOW, U);

  // ---- the curb wall: windows below, upstairs a low row and a high row, and under each skylight one tall window
  const lowRow: ReadonlyArray<readonly [number, number]> = [[-82, -73], [-71, -62], [-60, -51], [-37.5, -29], [-13, -4.5], [9.5, 24], [26, 40.5], [55, 64], [66, 75], [77, 86]];
  const highRow: ReadonlyArray<readonly [number, number]> = [[-80, -73.5], [-71.5, -62.5], [-60.5, -52.5], [-36.5, -29.5], [-12.5, -6], [11.5, 24], [26, 38.5], [56, 64.5], [66.5, 75.5], [77.5, 86]];
  const zeroRow: ReadonlyArray<readonly [number, number]> = [[-88.6, -81.6], [-74.4, -66], [-64, -55.5], [-53.5, -45], [-43, -34.5], [-32.5, -24], [-22, -10.6], [-3.4, 5], [7, 15.5], [17.5, 26], [28, 36.5], [38.5, 47], [49, 57.5], [59.5, 75.4], [82.6, 89]];
  const tall = SKY.map((s) => [s - FAN + 0.15, s + FAN - 0.15] as const);
  f.draw((k) => {
    const face = z0 - T;
    pierced(k, panels(), PALE, x0 - T, x1 + T, 0, LOW + 0.1, face, z0, [
      ...zeroRow.map(([a, c]) => ({ x0: a, x1: c, y0: 0.45, y1: 3.55 })),
      ...T3_DOORS.map((x) => ({ x0: x - DOOR.half, x1: x + DOOR.half, y0: 0, y1: DOOR.h })),
    ]);
    pierced(k, panels(), TAN, x0 - T, x1 + T, LOW + 0.1, 19.2, face, z0, [
      ...lowRow.map(([a, c]) => ({ x0: a, x1: c, y0: U + 0.35, y1: U + 2.75 })),
      ...highRow.map(([a, c]) => ({ x0: a, x1: c, y0: 13.7, y1: 15.3 })),
      ...tall.map(([a, c]) => ({ x0: a, x1: c, y0: U + 1.1, y1: 18.45 })),
    ]);
    const WHITE = 0xece8e0;
    /** Glass with white fins that stand deep in the wall. */
    const glazed = (a: number, c: number, ya: number, yb: number, step: number, fin = 0.11): void => {
      const [mx, my] = [(a + c) / 2, (ya + yb) / 2];
      k.quad(glassMat(), 0xffffff, mx, my, face + 0.06, c - a, yb - ya);
      const n = Math.max(1, Math.round((c - a) / step));
      for (let i = 0; i <= n; i++) k.box(vcMat(0.6), WHITE, a + ((c - a) * i) / n, my, face + 0.27, fin, yb - ya, 0.42);
      for (const y of [ya, yb]) k.box(vcMat(0.5, 0.2), WHITE, mx, y, face + 0.24, c - a, 0.07, 0.44);
    };
    for (const [a, c] of zeroRow) glazed(a, c, 0.45, 3.55, 1.7, 0.09);
    for (const [a, c] of lowRow) glazed(a, c, U + 0.35, U + 2.75, 1.1);
    for (const [a, c] of highRow) glazed(a, c, 13.7, 15.3, 1.1);
    for (const [a, c] of tall) {
      glazed(a, c, U + 1.1, 18.45, 3.25, 0.34);
      for (let y = U + 2.5; y < 18; y += 1.45) k.box(vcMat(0.4, 0.3), WHITE, (a + c) / 2, y, face + 0.16, c - a, 0.09, 0.2);
      k.box(vcMat(0.35, 0.5), BRONZE, (a + c) / 2, U + 0.55, z0 + 0.04, c - a + 0.4, 1.1, 0.12);
    }
  });

  // ---- the west wall: glass from the ground to the roof, white columns with cut tops, thin shelves of glass between them
  f.draw((k) => {
    const WHITE = 0xe6decf;
    k.quad(glassMat(), 0xffffff, x0 - 0.3, 9.2, 0, z1 - z0, 18.4, Math.PI / 2);
    k.box(vcMat(0.6), WHITE, x0 - 0.2, 0.15, 0, 0.4, 0.3, z1 - z0);
    k.box(vcMat(0.6), WHITE, x0 - 0.1, 18.7, 0, 0.7, 0.9, z1 - z0);
    for (let y = 1.75; y < 18.2; y += 1.5) {
      k.box(vcMat(0.4, 0.3), WHITE, x0 - 0.1, y, 0, 0.16, 0.12, z1 - z0);
      k.box(glassMat(), 0xffffff, x0 + 0.2, y + 0.1, 0, 0.5, 0.02, z1 - z0);
    }
    for (const z of [-8.7, -4.35, 0, 4.35, 8.7]) {
      const side = new THREE.Shape([[0, 0], [1.15, 0], [0.8, 16.4], [0.16, 18.3], [0, 18.3]].map(([x, y]) => new THREE.Vector2(x, y)));
      k.add(new THREE.ExtrudeGeometry(side, { depth: 0.46, bevelEnabled: false }), vcMat(0.7), WHITE, x0, 0, z - 0.23);
    }
    for (let i = 0; i < 18; i++) k.box(vcMat(0.4, 0.3), 0xcfc8ba, x0 - 0.22, 9.2, z0 + (i + 0.5) * 1.45, 0.05, 18, 0.04);
    // (behind its south end the terminal goes on: a piece of wall there)
    block(k, panels(), PALE, x0 - T, x0, 0, 19.2, 11.6, z1);
    rays(k, x0 + 1.5);
  });
  for (const z of [-8.7, -4.35, 0, 4.35, 8.7]) b.collider(x0, x0 + 1.15, z - 0.25, z + 0.25, 0, h, true);

  // ---- the wall at the back, and the one the hall ends at in the east
  f.draw((k, _p, sheet) => {
    block(k, panels(), PALE, x0 - T, x1 + T, 0, LOW + 0.1, z1, z1 + T);
    block(k, panels(), 0xd9d3c8, x0 - T, x1 + T, LOW + 0.1, 19.2, z1, z1 + T);
    block(k, panels(), PALE, x1, x1 + T, 0, LOW + 0.1, z0, z1);
    block(k, panels(), 0x8fa6bd, x1, x1 + T, LOW + 0.1, 19.2, z0, z1);
    k.box(vcMat(0.5), DARK, x1 - 0.06, U + 5.2, 0, 0.12, 7.4, 12.2);
    sheet.quad(k, pic.mural, x1 - 0.13, U + 5.2, 0, 11.9, 7, -Math.PI / 2);
    // a skirting of stone round both floors
    for (const [y, c] of [[0, 0x8a8378], [U, 0x8a8378]] as const) {
      k.box(vcMat(0.4), c, (x0 + x1) / 2, y + 0.12, z1 - 0.02, x1 - x0, 0.24, 0.05);
      k.box(vcMat(0.4), c, x1 - 0.02, y + 0.12, 0, 0.05, 0.24, z1 - z0);
    }
    k.box(vcMat(0.4), 0x8a8378, (EDGE + x1) / 2, U + 0.12, z0 + 0.02, x1 - EDGE, 0.24, 0.05);
  });

  // ================================================================ the floors and the ceilings
  const rect = (ax: number, bx: number, az: number, bz: number): Array<[number, number]> => [[ax, bz], [bx, bz], [bx, az], [ax, az]];
  f.draw((k) => {
    const cream = 0xf6ead4;
    const lay = (y: number, ax: number, bx: number, az: number, bz: number, tint: number, up = 0.004): void => flat(k, terrazzo(), rect(ax, bx, az, bz), y + up, 1.8, tint);
    // downstairs: cream, a grey walk along the doors, a steel line between them
    lay(0, x0, x1, z0, z1, cream, 0.034);
    lay(0, x0, x1, z0, COLUMN_Z - 0.18, 0xa3a29e, 0.039);
    k.box(vcMat(0.35, 0.7), 0x55524e, (x0 + x1) / 2, 0.038, COLUMN_Z, x1 - x0, 0.012, 0.34);
    for (const x of T3_DOORS) lay(0, x - DOOR.half, x + DOOR.half, z0, COLUMN_Z - 0.18, 0xd8cdb8, 0.043);
    for (const [x, z] of BELTS) {
      flat(k, terrazzo(), oval(x, z, 4.1).reverse(), 0.039, 1.8, 0x6f8296);
      flat(k, terrazzo(), oval(x, z, 3.5).reverse(), 0.043, 1.8, 0xb2b0ac);
    }
    // upstairs: cream, with bands of grey, brick red and blue across it
    for (const [ax, bx, az, bz] of slabs) lay(U, ax, bx, az, bz, cream, 0.012);
    for (const x of [...SKY, -78, 77]) {
      lay(U, x - 1.7, x + 1.7, z0, z1, 0x6c6d6f, 0.017);
      lay(U, x + 1.7, x + 2.25, z0, z1, 0xa8482f, 0.017);
      lay(U, x - 2.25, x - 1.7, z0, z1, 0x3a5c94, 0.017);
    }
    for (const x of [-21, 25]) for (const [d, c] of [[-0.9, 0xa8482f], [0, 0x6c6d6f], [0.9, 0x3a5c94]] as const) lay(U, x + d - 0.3, x + d + 0.3, z0, z1, c, 0.017);
    lay(U, WELLS[0][1] + 0.6, WELLS[1][0] - 0.6, 3.1, 3.6, 0x6c6d6f, 0.022);

    // the low ceiling, its square lamps, the dropped band over the columns with a violet light along it
    for (const [ax, bx, az, bz] of slabs) {
      const g = new THREE.PlaneGeometry(bx - ax, bz - az).rotateX(Math.PI / 2).translate((ax + bx) / 2, LOW, (az + bz) / 2);
      const [p, uv] = [g.getAttribute('position'), g.getAttribute('uv')];
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 4.8, p.getZ(i) / 4.8);
      k.add(g, lidMat(), 0xc4beb3);
    }
    const inWell = (x: number, z: number): boolean => Math.abs(z) < WELL + 0.4 && WELLS.some(([a, c]) => x > a - 0.4 && x < c + 0.4);
    for (let x = EDGE + 2.4; x < x1; x += 4.8) for (const z of [-10.6, -1.6, 3.6, 10.4]) {
      if (inWell(x, z)) continue;
      k.box(glowMat(), 0xfffaf0, x, LOW - 0.012, z, 0.62, 0.02, 0.62);
    }
    block(k, lidMat(), 0xaaa499, EDGE, x1, LOW - 0.34, LOW, COLUMN_Z - 1.6, COLUMN_Z + 1.6, 4.8, 4.8);
    for (const s of [-1, 1]) k.box(glowMat(), 0x7a6cd8, (EDGE + x1) / 2, LOW - 0.03, COLUMN_Z + s * 1.64, x1 - EDGE, 0.05, 0.05);
    // the edges of the floor above, round the escalators and before the window
    const edge = (ax: number, bx: number, az: number, bz: number): void => k.box(vcMat(0.6), 0xd8d1c4, (ax + bx) / 2, (LOW + U) / 2 - 0.02, (az + bz) / 2, bx - ax, U - LOW + 0.05, bz - az);
    edge(EDGE - 0.06, EDGE + 0.02, z0, z1);
    for (const [a, c] of WELLS) {
      edge(a - 0.02, a + 0.06, -WELL, WELL);
      edge(c - 0.06, c + 0.02, -WELL, WELL);
      for (const s of [-1, 1]) edge(a, c, s * WELL - 0.04, s * WELL + 0.04);
    }
    ceiling(k);
  });
  railing(b, f, EDGE + 0.1, z0, EDGE + 0.1, z1, U);
  for (const [a, c] of WELLS) {
    const [open, shut] = a === WELLS[0][0] ? [c, a] : [a, c];
    railing(b, f, shut, -WELL, shut, WELL, U);
    for (const s of [-1, 1]) {
      railing(b, f, a, s * WELL, c, s * WELL, U);
      railing(b, f, open, Math.min(s * WELL, s * 1.8), open, Math.max(s * WELL, s * 1.8), U);
    }
  }

  // ---- the escalators, their sides of brushed metal
  for (const s of [WEST, EAST]) stairs(b, f, s, 0x9d9caa, 0.45, 0.45);

  // ---- the big oval columns downstairs
  for (const x of COLUMNS) {
    b.collider(x - 1.4, x + 1.4, COLUMN_Z - 0.72, COLUMN_Z + 0.72, 0, LOW, true);
    f.draw((k) => {
      const post = (r: number, ya: number, yb: number, m: THREE.Material, c: number): void => {
        const g = new THREE.ExtrudeGeometry(new THREE.Shape(oval(0, 0, r, 0.68).map(([u, v]) => new THREE.Vector2(u, v))), { depth: yb - ya, bevelEnabled: false });
        k.add(g.rotateX(-Math.PI / 2), m, c, x, ya, COLUMN_Z);
      };
      post(0.68, 0, LOW - 0.3, vcMat(0.5, 0.35), 0x99999b);
      post(0.7, 0, 1.0, vcMat(0.28, 0.8), 0xc2bfba);
      post(0.72, LOW - 0.95, LOW - 0.34, vcMat(0.5, 0.35), 0x85858a);
      for (const y of [0.4, 0.46]) post(0.8, y, y + 0.03, vcMat(0.25, 0.9), 0xc8c8ca);
      for (const s of [-1, 1]) {
        k.box(vcMat(0.6), 0xded9ce, x, (LOW - 0.3) / 2, COLUMN_Z + s * 0.7, 0.42, LOW - 0.3, 0.06);
        for (const u of [-0.42, 0.42]) k.box(vcMat(0.5, 0.4), 0x6f6f74, x + u, (LOW + 0.1) / 2, COLUMN_Z + s * 0.685, 0.2, LOW - 1.3, 0.04);
      }
    });
  }

  // ================================================================ Level Zero
  BELTS.forEach(([x, z], i) => carousel(b, f, x, z, { signs: i % 2 ? [pic.strip, pic.welcome] : [pic.welcome, pic.strip], pylon: pic.pylons[i], drum: 0x33404e, n: i }));
  f.draw((k) => blueArroyo(k, -50, -6, 5, LOW));

  // ---- the slot machines: two banks by Door 55, one by the east escalators
  const slots: SlotPlacement[] = [];
  const accents = [0xd81e6a, 0x2d6fe2, 0xf3b812, 0x35d0c8, 0x9a3ad8];
  for (const [n, [cx, cz]] of ([[-77, 4.6], [-77, 9.4], [51.6, 6.6]] as const).entries()) {
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) slots.push({ x: cx + (i - 2.5) * 1.1, z: cz + s * 0.75, rot: s > 0 ? 0 : Math.PI, theme: 7 + n * 12 + i * 2 + (s > 0 ? 1 : 0), style: (i === 1 || i === 4) && n !== 1 ? 'wheel' : 'video', accent: accents[(n + i) % 5], played: (n * 5 + i * 3 + (s > 0 ? 1 : 0)) % 4 === 0 });
    b.collider(cx - 3.3, cx + 3.3, cz - 1.05, cz + 1.05, 0, 1.75, true);
    f.draw((k, ppl, sheet) => {
      for (const s of [-1, 1]) k.box(vcMat(0.4, 0.6), DARK, cx + s * 2.6, 1.9, cz, 0.12, 3.8, 0.12);
      k.box(vcMat(0.4, 0.5), DARK, cx, 3.4, cz, 5.4, 0.95, 0.3);
      for (const s of [-1, 1]) {
        sheet.quad(k, pic.jackpot, cx, 3.4, cz + s * 0.16, 5.2, 0.86, s > 0 ? 0 : Math.PI);
        for (const u of [-1.7, 0, 1.7]) lightPool(k, cx + u, cz + s * 1.7, 1.5, [0x3a123a, 0x12304a, 0x3a2410][n], 0.05);
      }
      for (const m of slots.slice(n * 12, n * 12 + 12)) if (m.played) ppl.seated.push({ x: m.x + Math.sin(m.rot) * 0.86, y: 0.15, z: m.z + Math.cos(m.rot) * 0.86, rot: m.rot + Math.PI, shirt: GUEST_SHIRTS[(m.theme * 3) % GUEST_SHIRTS.length] });
    });
  }
  slotBankSpots(b.gamblingSpots, 'Harry Reid Airport', 'Terminal 3 slots', 'las-t3-slots', slots);

  // ---- ask here: a desk in the round, open to both sides
  b.collider(-2.4, 2.4, 3.2, 5.4, 0, 1.15, true);
  for (const s of [-1, 1]) {
    b.shopSpots.push({ kind: 'store', catalog: 't3-info', position: new THREE.Vector3(-1.6, 0, 4.3 + s * 2), end: new THREE.Vector3(1.6, 0, 4.3 + s * 2), radius: 1.6, label: 'Airport information', hint: 'a map, a tip, ear plugs' });
    looksUsable('desk', 0, 4.3 + s * 2);
  }
  f.draw((k, ppl, sheet) => {
    const ringAt = (r: number, ya: number, yb: number, m: THREE.Material, c: number): void => {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(oval(0, 0, r, 1.3).map(([u, v]) => new THREE.Vector2(u, v))), { depth: yb - ya, bevelEnabled: false });
      k.add(g.rotateX(-Math.PI / 2), m, c, 0, ya, 4.3);
    };
    ringAt(1.02, 0, 1.06, vcMat(0.5), 0xc8501e);
    ringAt(1.04, 0, 0.14, vcMat(0.3, 0.8), STEEL);
    ringAt(1.12, 1.06, 1.12, vcMat(0.2, 0.2), 0x2a2622);
    for (const s of [-1, 1]) {
      sheet.quad(k, pic.info, 0, 0.62, 4.3 + s * 1.03, 0.7, 0.7, s > 0 ? 0 : Math.PI);
      for (const u of [-1.2, 1.2]) k.box(vcMat(0.4), DARK, u, 1.32, 4.3 + s * 0.5, 0.5, 0.34, 0.05);
    }
    // the sign on its mast, seen from all over the hall
    k.cyl(vcMat(0.3, 0.8), STEEL, 0, 2.3, 4.3, 0.05, 0.05, 2.4, 10);
    k.box(vcMat(0.5), DARK, 0, 3.55, 4.3, 1.04, 1.04, 0.16);
    for (const s of [-1, 1]) sheet.quad(k, pic.info, 0, 3.55, 4.3 + s * 0.09, 0.96, 0.96, s > 0 ? 0 : Math.PI);
    for (const [u, w, r] of [[-1.0, 4.05, Math.PI], [0.9, 4.55, 0]] as const) ppl.standing.push({ x: u, z: w, rot: r, shirt: 0xe0561e, vest: 0x23262b });
    ppl.standing.push({ x: -0.6, z: 2.2, rot: 0.15, shirt: GUEST_SHIRTS[4] });
    suitcase(k, 0.1, 2.1, 0.4, BAGS[2]);
    // big lit pictures on the wall behind the belts
    for (const [q, x] of [[pic.mural, -45.6], [pic.strip, -26.5], [pic.mural, 27.4], [pic.welcome, 46.4]] as const) {
      const [w, h2] = [q[2] > q[3] * 3 ? 7.4 : 4.6, q[2] > q[3] * 3 ? 2.03 : 2.7];
      k.box(vcMat(0.35, 0.6), STEEL, x, 2.45, z1 - 0.05, w + 0.24, h2 + 0.24, 0.12);
      sheet.quad(k, q, x, 2.45, z1 - 0.12, w, h2, Math.PI);
    }
    k.box(vcMat(0.35, 0.6), STEEL, x1 - 0.05, 2.45, 5.4, 0.12, 2.94, 4.84);
    sheet.quad(k, pic.mural, x1 - 0.12, 2.45, 5.4, 4.6, 2.7, -Math.PI / 2);
    // the flights, on the wall behind it
    for (const [q, x] of [[pic.arrivals, -2.9], [pic.departures, 2.9]] as const) {
      k.box(vcMat(0.4, 0.5), DARK, x, 2.55, z1 - 0.1, 5.3, 3.2, 0.2);
      sheet.quad(k, q, x, 2.55, z1 - 0.21, 5.1, 3, Math.PI);
    }
  });

  // ---- in the back wall: coffee behind the west escalators, gifts by the east ones, the exchange next to the customs exit
  f.food(-59, z1 - 0.1, Math.PI, 8.4, 3.6, 0x3a3f47, { text: 'LEVEL ZERO COFFEE', fg: '#ffffff', bg: '#23303a', family: SANS }, 't3-coffee', 'Level Zero Coffee', 'flat white, iced latte, a bagel with lox', 0xffe0a8, [0x8a5a30, 0x3a4a5a], { shirt: 0x23303a, vest: 0x17120e });
  f.shop(60, z1 - 0.1, Math.PI, 11, 3.6, 0x2a3a6a, { text: 'VEGAS GIFTS & NEWS', fg: '#ffffff', bg: '#23306a', family: SANS }, 't3-gifts', 'Vegas Gifts & News', 'magnets, a little airliner, the paper', undefined, undefined, shelf);
  // (the shop windows stand out from the wall)
  for (const [x, y] of [[60, 0], [-2, U]] as const) for (const s of [-1, 1]) b.collider(x + (s > 0 ? 1.15 : -5.5), x + (s > 0 ? 5.5 : -1.15), z1 - 0.92, z1, y, y + 3, true);
  /** A money changer's counter in the back wall at `x`, the rates over it. */
  const exchange = (x: number, y: number): void => {
    b.collider(x - 2.8, x + 2.8, z1 - 1.5, z1, y, y + 1.2, true);
    b.shopSpots.push({ kind: 'store', catalog: 't3-exchange', position: new THREE.Vector3(x - 1.6, y, z1 - 2.5), end: new THREE.Vector3(x + 1.6, y, z1 - 2.5), radius: 1.7, label: 'Currency Exchange', hint: 'pounds, euros, a lucky five yen' });
    looksUsable('desk', x, z1 - 2.5);
    f.draw((k, ppl, sheet) => k.at(x, y, z1, Math.PI, () => {
      k.box(vcMat(0.6), 0x1f4a3a, 0, 1.75, 0.1, 5.8, 3.5, 0.2);
      for (const s of [-1, 1]) k.box(vcMat(0.4, 0.4), 0x2a6a50, s * 2.8, 1.75, 0.8, 0.2, 3.5, 1.4);
      k.box(vcMat(0.4, 0.4), 0x2a6a50, 0, 3.3, 0.8, 5.8, 0.5, 1.5);
      sheet.quad(k, pic.money, 0, 3.3, 1.56, 4.1, 0.5);
      k.box(vcMat(0.5), 0xe4e0d6, 0, 0.55, 1.2, 5.4, 1.1, 0.5);
      k.box(vcMat(0.2, 0.3), 0x2a2c30, 0, 1.12, 1.2, 5.5, 0.05, 0.62);
      k.box(glassMat(), 0xffffff, 0, 1.85, 1.2, 5.4, 1.36, 0.02);
      k.box(vcMat(0.4), DARK, 0, 2.35, 0.24, 2.6, 0.9, 0.08);
      for (let i = 0; i < 5; i++) {
        k.box(glowMat(), [0xf05a4a, 0x5a9af0, 0xf0d24a, 0x6ad07a, 0xf0f0f0][i], -1.05, 2.66 - i * 0.155, 0.29, 0.2, 0.09, 0.01);
        for (const u of [-0.35, 0.65]) k.box(glowMat(), 0xffb84a, u, 2.66 - i * 0.155, 0.29, 0.42, 0.06, 0.01);
      }
      const p = k.world(0.6, 0, 0.7);
      ppl.standing.push({ x: p.x, y, z: p.z, rot: Math.PI, shirt: 0x1f4a3a, vest: 0x17181b });
    }));
  };
  exchange(84.6, 0);

  // ---- where those come out who land from abroad: one way only
  const EXIT = 73.6;
  decor('door', EXIT, z1 - 1, 'the customs exit: it opens from the other side, for those who arrive');
  b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(EXIT - 3.6, 0, z1 - 2.4), radius: 1.5, label: 'Officer at the customs exit', hint: 'who comes out here', say: () => 'International arrivals come out here. Nobody goes in, not even a cat with an honest face. London is on belt eleven.' });
  for (const s of [-1, 1]) b.collider(EXIT + s * 2.7 - 0.06, EXIT + s * 2.7 + 0.06, z1 - 4.6, z1, 0, 1.05, true);
  f.draw((k, ppl, sheet) => {
    k.at(EXIT, 0, z1, Math.PI, () => {
      k.box(vcMat(0.35, 0.5), BRONZE, 0, 3.15, 0.2, 5.6, 0.9, 0.4);
      sheet.quad(k, pic.customs, 0, 3.15, 0.41, 2.7, 0.76);
      for (const s of [-1, 1]) {
        k.box(vcMat(0.35, 0.5), BRONZE, s * 2.7, 1.35, 0.2, 0.2, 2.7, 0.4);
        k.box(vcMat(0.35, 0.5), 0x7c8086, s * 1.24, 1.32, 0.12, 2.42, 2.64, 0.06);
        k.box(glowMat(), 0xb8cdd4, s * 1.24, 1.36, 0.16, 2.2, 2.3, 0.02); // frosted: only light comes through
        k.box(glowMat(), 0x8fa8b2, s * 1.24, 1.2, 0.175, 2.2, 0.16, 0.01);
        k.box(vcMat(0.3, 0.7), STEEL, s * 0.1, 1.2, 0.2, 0.04, 1.2, 0.05);
      }
    });
    for (const s of [-1, 1]) {
      const x = EXIT + s * 2.7;
      k.box(vcMat(0.25, 0.85), 0xc4c8cc, x, 1.04, z1 - 2.5, 0.07, 0.05, 4.2);
      k.box(glassMat(), 0xffffff, x, 0.55, z1 - 2.5, 0.025, 0.86, 4.2);
      for (let i = 0; i < 4; i++) k.box(vcMat(0.3, 0.8), 0xa8acb0, x, 0.52, z1 - 0.5 - i * 1.36, 0.05, 1.04, 0.05);
    }
    ppl.standing.push({ x: EXIT - 3.6, z: z1 - 1.2, rot: Math.PI, shirt: 0x1f2a3e, vest: 0x141a28 });
    // who came to fetch somebody, who just came out
    for (const [i, [dx, dz, r]] of ([[-1.8, -6, 0.2], [0.6, -6.3, -0.1], [1.9, -5.8, -0.3], [3.5, -4, -1.2], [-0.5, -2.6, Math.PI], [0.7, -3.2, Math.PI + 0.3]] as const).entries()) {
      ppl.standing.push({ x: EXIT + dx, z: z1 + dz, rot: r, shirt: GUEST_SHIRTS[(i * 3 + 1) % GUEST_SHIRTS.length] });
      if (i > 3) suitcase(k, EXIT + dx + 0.55, z1 + dz + 0.1, 0.3, BAGS[i], 0.66);
    }
  });

  // ---- downstairs: seats along the windows, signs over the walk
  for (const [i, x] of [-60, -48, -39, -29, 11, 32, 43, 66].entries()) seatRow(b, f, x, z0 + 1, 6, 0, 0, i % 3 === 0 ? [1, 4] : i % 3 === 1 ? [2] : [], i % 4 === 2 ? 0x24439a : 0x17181c);
  for (const [x, z] of [[74, 1.2], [86, 1.2], [86, 3.4]] as const) seatRow(b, f, x, z, 6, 0, 0, x < 80 ? [1, 2] : z < 2 ? [4] : [0], x < 80 ? 0x24439a : 0x17181c);
  const hang = (x: number, z: number, y: number, toWest: Px, toEast: Px, w: number, top: number): void => {
    // (one side is read by who walks east, the other by who walks west)
    f.draw((k, _p, sheet) => {
      const tall2 = (w * 90) / 700;
      k.box(vcMat(0.5), 0x15161a, x, y, z, 0.2, tall2 + 0.08, w + 0.1);
      sheet.quad(k, toWest, x - 0.11, y, z, w, tall2, -Math.PI / 2);
      sheet.quad(k, toEast, x + 0.11, y, z, w, tall2, Math.PI / 2);
      for (const s of [-1, 1]) k.cyl(vcMat(0.4, 0.7), STEEL, x, (y + tall2 / 2 + top) / 2, z + s * w * 0.4, 0.02, 0.02, Math.max(0.02, top - y - tall2 / 2), 5);
    });
  };
  for (const x of [-46, -20, 28, 47]) hang(x, -9.6, 3.75, pic.east, pic.west, 5, LOW);

  // ================================================================ Level 2: check-in
  AIRLINES.forEach((a, n) => {
    const x = [-47, -37, -27, -17, 13, 23, 33, 43][n];
    // four desks in a row before a wall in the airline's colour
    b.collider(x - 4.5, x + 4.5, z1 - 3.1, z1 - 2.2, U, U + 1.15, true);
    b.shopSpots.push({ kind: 'store', catalog: a.id, position: new THREE.Vector3(x - 3.6, U, z1 - 4.2), end: new THREE.Vector3(x + 3.6, U, z1 - 4.2), radius: 1.6, label: `${a.name} check-in`, hint: 'boarding pass, bags, something for the trip' });
    looksUsable('desk', x, z1 - 4.2);
    // two kiosks out in front, back to back
    for (const u of [-1.6, 1.6]) b.collider(x + u - 0.35, x + u + 0.35, 1.55, 2.25, U, U + 1.5, true);
    b.shopSpots.push({ kind: 'store', catalog: a.id, position: new THREE.Vector3(x - 1.6, U, 1.1), end: new THREE.Vector3(x + 1.6, U, 1.1), radius: 1.3, label: `${a.name} kiosk`, hint: 'print it yourself' });
    looksUsable('kiosk', x - 1.6, 1.1);
    looksUsable('kiosk', x + 1.6, 1.1);
    f.draw((k, ppl, sheet) => {
      k.at(x, U, z1, Math.PI, () => {
        k.box(vcMat(0.55), a.body, 0, 2.3, 0.1, 9.7, 4.6, 0.2);
        k.box(glowMat(), a.line, 0, 4.64, 0.14, 9.7, 0.08, 0.2);
        k.box(vcMat(0.5), DARK, 0, 3.72, 0.26, 6.4, 1.42, 0.14);
        sheet.quad(k, pic.names[n], 0, 3.72, 0.34, 6.1, 1.29);
        for (const s of [-1, 1]) k.box(vcMat(0.5), 0xd8d2c6, s * 4.95, 2.45, 0.35, 0.2, 4.9, 0.7);
        // the belt that takes the cases away
        k.box(vcMat(0.8), 0x23262b, 0, 0.25, 0.95, 9.4, 0.5, 0.9);
        for (const [i, u] of [-3.4, -0.4, 2.6].entries()) {
          k.box(vcMat(0.4, 0.1), BAGS[(n * 3 + i) % BAGS.length], u, 0.72, 0.95, 0.62, 0.44, 0.3);
          k.box(vcMat(0.6), DARK, u, 0.96, 0.95, 0.24, 0.05, 0.05);
        }
        for (let i = 0; i < 4; i++) {
          const u = (i - 1.5) * 2.3;
          k.box(vcMat(0.4), 0xe9e5dc, u, 0.54, 2.65, 1.5, 1.08, 0.72);
          k.box(vcMat(0.25, 0.3), 0x3a3e44, u, 1.11, 2.65, 1.62, 0.06, 0.88);
          k.box(vcMat(0.4), a.body, u, 0.62, 3.02, 1.5, 0.42, 0.03);
          k.box(vcMat(0.35, 0.7), STEEL, u + 1.15, 0.12, 2.65, 0.72, 0.24, 0.9);
          k.box(vcMat(0.4), DARK, u - 0.3, 1.36, 2.5, 0.5, 0.34, 0.05);
          // a screen over every desk
          k.box(vcMat(0.4), DARK, u, 2.45, 0.24, 1.24, 0.76, 0.08);
          sheet.quad(k, pic.screen, u, 2.45, 0.29, 1.16, 0.68);
        }
      });
      for (const [i, u] of [-1.6, 1.6].entries()) {
        k.at(x + u, U, 1.9, Math.PI, () => {
          k.box(vcMat(0.4, 0.2), 0xe4e0d6, 0, 0.55, 0, 0.56, 1.1, 0.42);
          k.box(vcMat(0.4), a.body, 0, 1.42, 0.02, 0.6, 0.66, 0.14, 0, -0.28);
          k.add(uvTo(new THREE.PlaneGeometry(0.5, 0.52), pic.kiosk, sheet.size), sheet.glow(), 0xc8ccd0, 0, 1.44, 0.105, 0, -0.28);
          k.box(vcMat(0.4, 0.5), DARK, 0, 1.55, -0.1, 0.1, 0.95, 0.06);
          k.box(vcMat(0.4), a.body, 0, 2.02, -0.08, 0.6, 0.2, 0.1);
          k.box(vcMat(0.6), 0x17181b, 0, 0.98, 0.23, 0.34, 0.03, 0.06);
        });
        if ((n + i) % 3 === 0) {
          ppl.standing.push({ x: x + u, y: U, z: 1.05, rot: 0, shirt: GUEST_SHIRTS[(n * 2 + i) % GUEST_SHIRTS.length] });
          suitcase(k, x + u + 0.6, 0.95, 0.2, BAGS[(n + 3) % BAGS.length], 0.66, U);
        }
      }
      for (const [i, u] of [-3.45, -1.15, 1.15, 3.45].entries()) if ((n + i) % 4 !== 3) ppl.standing.push({ x: x + u, y: U, z: z1 - 1.75, rot: Math.PI, shirt: a.shirt, vest: 0x1b1d22 });
      // the line before the desks
      for (const [z, s] of [[7.3, 0.5], [5.9, -0.5], [4.5, 0.5]] as const) strap(k, x - 3.6 + s, z, x + 3.6 + s, z, U);
      for (let i = 0; i < 5; i++) {
        if ((n * 3 + i * 2) % 7 > 4) continue;
        const [u, z] = [x - 2.8 + i * 1.4, i % 2 ? 5.2 : 6.6];
        ppl.standing.push({ x: u, y: U, z, rot: (i % 2 ? Math.PI / 2 : -Math.PI / 2) + ((i * 7 + n) % 5) * 0.12 - 0.24, shirt: GUEST_SHIRTS[(n * 4 + i * 3) % GUEST_SHIRTS.length] });
        suitcase(k, u + 0.1, z + 0.45, i * 0.8, BAGS[(n * 2 + i) % BAGS.length], i % 2 ? 0.66 : 0.52, U);
      }
      if (n % 2 === 0) {
        ppl.standing.push({ x: x + 1.2, y: U, z: z1 - 3.75, rot: 0, shirt: GUEST_SHIRTS[(n * 5 + 2) % GUEST_SHIRTS.length] });
        suitcase(k, x + 0.4, z1 - 3.7, 0.2, BAGS[(n + 6) % BAGS.length], 0.66, U);
      }
    });
  });

  // ---- between them: news, a bite, the second exchange, lost things
  f.shop(-2, z1 - 0.1, Math.PI, 11, 3.8, 0x5a3a2a, { text: 'LAST CALL NEWS & GIFTS', fg: '#ffffff', bg: '#7a2a1e', family: SANS }, 't3-news', 'Last Call News & Gifts', 'a shot glass, cards, gum for the ears', undefined, undefined, shelf, U);
  f.food(60, z1 - 0.1, Math.PI, 9.6, 3.8, 0x2f4a3e, { text: 'RUNWAY BITES', fg: '#ffffff', bg: '#1f4a3a', family: SANS }, 't3-bites', 'Runway Bites', 'tuna melt, pretzels, lemonade', 0xffe0a8, [0xb07a3a, 0x5a8a4a], { shirt: 0x1f4a3a, vest: 0x17120e }, U);
  exchange(-60.4, U);
  b.collider(74.6, 79.4, z1 - 1.8, z1 - 1, U, U + 1.15, true);
  b.shopSpots.push({ kind: 'store', catalog: 't3-lost', position: new THREE.Vector3(75.4, U, z1 - 2.9), end: new THREE.Vector3(78.6, U, z1 - 2.9), radius: 1.6, label: 'Lost & Found', hint: 'one boot, forty umbrellas' });
  looksUsable('desk', 77, z1 - 2.9);
  f.draw((k, ppl, sheet) => {
    k.at(77, U, z1, Math.PI, () => {
      k.box(vcMat(0.6), 0x4a3f6a, 0, 1.9, 0.08, 5.6, 3.8, 0.16);
      sheet.quad(k, pic.lost, 0, 3.25, 0.17, 3.8, 0.71);
      // shelves of what people leave behind
      for (let i = 0; i < 3; i++) {
        k.box(vcMat(0.6), 0x8a7c66, 0, 1.0 + i * 0.6, 0.34, 5.2, 0.05, 0.42);
        for (let j = 0; j < 9; j++) k.box(vcMat(0.7), BAGS[(i * 4 + j) % BAGS.length], -2.3 + j * 0.56 + (i % 2) * 0.1, 1.16 + i * 0.6 + (j % 3) * 0.02, 0.34, 0.2 + (j % 3) * 0.1, 0.27, 0.24, j * 0.4);
      }
      k.box(vcMat(0.45), 0xe4e0d6, 0, 0.55, 1.4, 4.7, 1.1, 0.7);
      k.box(vcMat(0.25, 0.2), 0x3a3454, 0, 1.12, 1.4, 4.85, 0.06, 0.82);
      k.box(vcMat(0.8), 0x4a2c1a, 1.4, 1.3, 1.4, 0.13, 0.3, 0.14); // the boot
      k.box(vcMat(0.8), 0x4a2c1a, 1.4, 1.19, 1.5, 0.13, 0.09, 0.32);
    });
    ppl.standing.push({ x: 76.4, y: U, z: z1 - 0.75, rot: Math.PI, shirt: 0x4a3f6a, vest: 0x1b1d22 }, { x: 78.2, y: U, z: z1 - 2.6, rot: 0.1, shirt: GUEST_SHIRTS[7] });
  });

  // ---- the bar across from the long flights, under the first skylight
  f.bar(-44, -8, 8.4, 3.8, { top: 0x2c2520, front: WOOD, trim: 0xb88a4a, stool: 0x2a2420, glow: 0xffb35a, bartender: [0x17130f, 0x6a5140] }, 't3-bar', 'Crafted Bar', 'local beer, prickly pear, a turkey sandwich', 313, U);
  f.draw((k, _p, sheet) => k.at(-44, U, -8, 0, () => {
    for (const s of [-1, 1]) k.box(vcMat(0.4, 0.6), 0x2a2420, s * 3.2, 1.9, 0, 0.12, 3.8, 0.12);
    k.box(vcMat(0.5), 0x17130f, 0, 3.55, 0, 6.6, 1.1, 0.4);
    for (const s of [-1, 1]) sheet.quad(k, pic.bar, 0, 3.55, s * 0.21, 4.7, 1, s > 0 ? 0 : Math.PI);
    k.box(glowMat(), 0xffb35a, 0, 2.98, 0, 6.4, 0.04, 0.3);
  }));

  // ---- the checkpoint: two officers, gates of glass, and the lanes behind them
  const CHECK = 5.6;
  const [ca, cb] = [EDGE + 0.2, -69.8];
  b.shopSpots.push({ kind: 'store', catalog: 't3-tsa', position: new THREE.Vector3(-79.4, U, 2.9), end: new THREE.Vector3(-74.4, U, 2.9), radius: 1.8, label: 'Security checkpoint', hint: 'E Gates, D Gates, a ride in a grey tray' });
  looksUsable('desk', -76.9, 2.9);
  for (const x of [-79.4, -74.4]) b.collider(x - 0.7, x + 0.7, 3.8, 4.6, U, U + 1.15, true);
  b.collider(ca, cb, CHECK - 0.08, CHECK + 0.08, U, U + 1.6, true);
  b.collider(cb - 0.08, cb + 0.08, CHECK, z1, U, U + 1.9, true);
  f.draw((k, ppl, sheet) => {
    k.at(0, U, 0, 0, () => {
      const cx = (ca + cb) / 2;
      for (const s of [-1, 1]) k.box(vcMat(0.4, 0.5), BRONZE, cx + s * 6.6, 1.95, CHECK, 0.4, 3.9, 0.5);
      k.box(vcMat(0.4, 0.5), BRONZE, cx, 3.75, CHECK, 13.6, 1.2, 0.5);
      sheet.quad(k, pic.check, cx, 3.75, CHECK - 0.26, 7.4, 0.95, Math.PI);
      for (const x of [-79.4, -74.4]) {
        k.box(vcMat(0.5), 0x23417a, x, 0.55, 4.2, 1.4, 1.1, 0.8);
        k.box(vcMat(0.3, 0.4), 0xd4d7db, x, 1.12, 4.2, 1.5, 0.05, 0.9);
        k.box(vcMat(0.4), DARK, x + 0.4, 1.36, 4.3, 0.44, 0.36, 0.05);
      }
      // the gates: pillars of steel, two short leaves of glass between each pair, shut
      for (let i = 0; i <= 8; i++) {
        const x = ca + 0.3 + ((cb - ca - 0.6) * i) / 8;
        k.box(vcMat(0.3, 0.7), 0xc4c8cc, x, 0.52, CHECK, 0.2, 1.04, 1.1);
        k.box(glowMat(), i % 3 ? 0x58f088 : 0xff5a4a, x, 1.05, CHECK - 0.3, 0.12, 0.02, 0.3);
        if (i < 8) for (const s of [-1, 1]) k.box(glassMat(), 0xffffff, x + (cb - ca) / 16 + s * 0.36, 0.95, CHECK, 0.68, 1.1, 0.03);
      }
      k.box(glassMat(), 0xffffff, cb, 0.95, (CHECK + z1) / 2, 0.04, 1.8, z1 - CHECK);
      k.box(vcMat(0.25, 0.8), 0xc4c8cc, cb, 1.86, (CHECK + z1) / 2, 0.06, 0.05, z1 - CHECK);
      for (const [i, x] of [-80.6, -76, -71.6].entries()) k.at(x, 0, 9.7, -Math.PI / 2, () => scanLane(k, i));
      k.box(vcMat(0.5), 0x1b2f5c, (ca + cb) / 2, 2.2, z1 - 0.06, cb - ca, 4.4, 0.1);
      k.box(vcMat(0.4), DARK, (ca + cb) / 2, 2.75, z1 - 0.14, 4.7, 2.84, 0.08);
      sheet.quad(k, pic.departures, (ca + cb) / 2, 2.75, z1 - 0.19, 4.5, 2.65, Math.PI);
    });
    for (const z of [-7.6, -5.4, -3.2, -1]) strap(k, -81.6, z, -72, z, U);
    for (const [x, z, r] of [[-79, 5.05, Math.PI], [-74, 5.05, Math.PI], [-78.2, 9.4, -1.2], [-73.6, 11, 2.9]] as const) ppl.standing.push({ x, y: U, z, rot: r, shirt: 0x2b4a8c, vest: 0x1b2f5c });
    for (const [i, [x, z, r]] of ([[-79.5, 2.5, 0], [-74.2, 2.4, 0.1], [-76.6, 0.8, -1.4], [-78.6, -2.1, 1.5], [-75.4, -2.2, 1.7], [-73, -4.3, -1.5], [-76.4, -4.4, -1.7], [-79.8, -6.5, 1.4], [-80.7, 8.2, 0], [-76.1, 10.6, 0.1]] as const).entries()) {
      ppl.standing.push({ x, y: U, z, rot: r, shirt: GUEST_SHIRTS[(i * 4 + 1) % GUEST_SHIRTS.length] });
      if (i % 2 === 0 && i < 8) suitcase(k, x + 0.55, z - 0.1, 0.3, BAGS[(i + 2) % BAGS.length], 0.5, U);
    }
  });

  // ---- the art, and what it is called
  f.draw((k, _p, sheet) => {
    sunsetMirage(k, sheet, pic, -21, 11.2, z0);
    cloudNine(k, 25, 11.4, z0);
    desertSunrise(k, 69, 88, -9, 9, under);
    const plate = (i: number, x: number, y: number, z: number, ry: number): void => k.at(x, y, z, ry, () => {
      k.box(vcMat(0.5), 0x8a8478, 0, 0, 0.012, 0.86, 0.26, 0.02);
      sheet.quad(k, pic.plates[i], 0, 0, 0.025, 0.8, 0.2);
    });
    plate(0, -26, U + 1.5, z0, 0);
    plate(1, 25, U + 1.5, z0, 0);
    plate(2, EDGE + 0.17, U + 0.7, 2.6, Math.PI / 2);
    plate(3, 67.55, U + 0.7, 1.4, Math.PI / 2);
    plate(4, -34, 1.6, COLUMN_Z + 0.73, 0);
    plate(5, x1 - 0.01, U + 1.2, 7.4, -Math.PI / 2);
  });

  // ---- seats, signs and screens upstairs
  for (const [i, x] of [-33.6, -27.4, -15.2, -8.6, 13.6, 19.8, 30, 36.2, 70.4, 76.4, 82.4].entries()) {
    const blue = i % 4 === 1 ? 0x24439a : 0x17181c;
    seatRow(b, f, x, z0 + 3.1, 6, -Math.PI / 2, U, i % 3 === 0 ? [2] : i % 3 === 1 ? [0, 4] : [], blue);
    seatRow(b, f, x + 0.8, z0 + 3.1, 6, Math.PI / 2, U, i % 3 === 2 ? [3] : [], blue);
  }
  for (const x of [-51.5, 7, 49.4]) hang(x, -2.6, U + 5, pic.upEast, pic.upWest, 6.6, under(x, -2.6));
  const boards = [[-53.4, 7.4], [6.8, 0.6], [51.4, 7.4]] as const;
  for (const [x, z] of boards) b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, U, U + 3.8, true);
  f.draw((k, _p, sheet) => {
    // a white mast with the flights on two sides
    for (const [x, z] of boards) k.at(x, U, z, 0, () => {
      k.cyl(vcMat(0.4, 0.3), 0xe8e6e0, 0, 2.1, 0, 0.16, 0.2, 4.2, 14);
      k.cyl(glowMat(), 0xfff6e0, 0, 4.4, 0, 0.2, 0.2, 0.42, 14);
      for (const s of [-1, 1]) {
        k.box(vcMat(0.4), DARK, s * 0.3, 2.35, 0, 0.12, 1.72, 2.78);
        sheet.quad(k, s > 0 ? pic.departures : pic.arrivals, s * 0.366, 2.35, 0, 2.66, 1.565, (s * Math.PI) / 2);
      }
    });
  });

  // ================================================================ people on the move, light, packs
  b.crowd.tourists.push(
    { pts: [[-78, -17], [-78, -9.4], [-66, -8.6], [-50, -9.2], [-46, -1.4]], prop: 'bag' },
    { pts: [[-76.8, -9.8], [-71, -1], [-71, 7], [-60, 9.4], [-50, 9.8]], prop: 'none' },
    { pts: [[-7, -17], [-7, -9], [-8.5, -1.5], [-26, -1.6]], prop: 'bag' },
    { pts: [[-6.2, -9], [5.4, -1.2], [6.6, 0.4], [27, -0.6]], prop: 'bag' },
    { pts: [[-7.6, -9.6], [-24, -9.4], [-44, -9]], prop: 'none' },
    { pts: [[79, -17], [79, -9], [70, -8.8], [47, -8.6], [30, -9]], prop: 'bag' },
    { pts: [[78, -9.5], [79.4, 2], [78.2, 5.5], [68.8, 5]], prop: 'none' },
    { pts: [[80.4, -9], [81, 4], [82, 9]], prop: 'bag' },
    { pts: [[47, -1.2], [47.4, 3], [47.4, 9.6], [66, 9.4]], prop: 'none' },
    { pts: [[-86.4, -10], [-86.4, 9.6], [-84.6, 0]], prop: 'none' },
  );
  b.pickup(-86.2, 0.2, -7, 3, 'In the light of the big window', true);
  b.pickup(8.6, 0.2, 11.6, 2, 'Behind the carousels at Terminal 3', true);
  b.pickup(-20, U + 0.2, z0 + 0.7, 3, 'Under the glass sun', true);
  b.pickup(86, U + 0.2, 4, 5, 'The quiet end of the ticketing hall', true);
  for (const x of [-76, -37, 0, 38, 76]) b.light(0xfff6ea, 8, 26, x, LOW - 0.9, 0, 0.95); // (a low ceiling: a stronger one burned the floor under it white)
  for (const [x, z] of [[-76, 2], [-44, 2], [-10, 0], [24, 2], [52, 0], [78, 0]]) b.light(0xfff4e6, 30, 34, x, U + 6.6, z, 1);
  b.zone('Harry Reid • Terminal 3', x0, x1, z0, z1);

  // ================================================================ the way in: at each door two leaves of glass that have slid aside in a bronze frame, the wall's depth behind them
  // (last of all: the first picture taken from the sheet paints it, with what has been added by then)
  const porch = new Kit();
  const GAP = 1.4;
  for (const [i, x] of T3_DOORS.entries()) {
    const front = t3Front(x);
    const [a, c] = [x - DOOR.half, x + DOOR.half];
    flat(porch, terrazzo(), rect(a, c, front - 0.12, z0 + 0.05), 0.032, 1.8, 0xd8cdb8);
    for (const s of [-1, 1]) {
      const at = x + s * (DOOR.half + 0.11);
      b.collider(at - 0.2, at + 0.2, front - 0.7, z0 - 0.3, 0, DOOR.h, true);
      porch.box(vcMat(0.35, 0.5), BRONZE, at, DOOR.h / 2, (front - 0.7 + z0) / 2, 0.24, DOOR.h, z0 - front + 0.7);
    }
    b.collider(a, c, front - 0.7, z0, DOOR.h, DOOR.h + 1.1);
    porch.box(vcMat(0.35, 0.5), BRONZE, x, DOOR.h + 0.5, (front - 0.7 + z0 - T) / 2, c - a + 0.46, 1, z0 - T - front + 0.7);
    porch.box(glowMat(), 0xfff2d8, x, DOOR.h - 0.01, (front + z0) / 2 - 0.2, 3.6, 0.03, 0.24);
    f.sheet.quad(porch, i ? pic.door : pic.d55, x, DOOR.h + 0.5, front - 0.72, 2.9, 0.81, Math.PI);
    porch.box(vcMat(0.5), 0x15161a, x, DOOR.h + 0.42, z0 + 0.05, 3.1, 0.92, 0.1);
    f.sheet.quad(porch, pic.out, x, DOOR.h + 0.42, z0 + 0.11, 2.9, 0.81);
    porch.at(x, 0, front, 0, () => slidDoors(porch, c - a, DOOR.h, GAP, BRONZE, 0x2c2622));
    for (const s of [-1, 1]) b.collider(x + (s > 0 ? GAP : -DOOR.half), x + (s > 0 ? DOOR.half : -GAP), front - 0.2, front + 0.2, 0, DOOR.h, true);
    usableDoor(x, front, 0, -1, 0, 1.4, 2.4);
  }
  const gate: GateBox = { minX: x0, maxX: x1, minZ: z0, maxZ: z1, height: h, doors: T3_DOORS.map((x) => ({ x, z: t3Front(x), nx: 0, nz: -1, half: DOOR.half })) };
  // from too far away to have the hall drawn, one looks at a lit wall behind the doors and not through the building
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xb8a888 }));
  const shades = T3_DOORS.map((x) => {
    const m = shade.clone();
    m.scale.set(DOOR.half * 2, DOOR.h, 1);
    m.rotation.y = Math.PI;
    m.position.set(x, DOOR.h / 2, z0 - 0.06);
    m.userData.dynamic = true; // (it comes and goes: no wall to be stopped at)
    m.visible = false;
    return m;
  });
  b.every(() => {
    const far = !gateOpen(gate);
    for (const m of shades) m.visible = far;
  });
  const lobby = new THREE.Group();
  lobby.name = 'airport/t3-doors';
  porch.flush(lobby);
  lobby.add(...shades);
  b.add(lobby);

  // ---- the frosted glass over the hall follows the sky
  const [noon, night] = [new THREE.Color(0xf2f8fb), new THREE.Color(0x141c30)];
  b.every((_dt, _t, dark) => void skyMat().color.copy(noon).lerp(night, Math.min(1, Math.max(0, dark))));

  // ---- drawn when he is near, seen from inside or through the doors
  lazyInterior(b, 'interior:t3-look', gate, (group) => {
    const k = new Kit();
    const ppl: PeopleLists = { seated: [], standing: [] };
    f.each(k, ppl);
    k.flush(group);
    buildSlots(group, slots, 0x1b1d22);
    butterflies(group, 60, U + 6.4, 0, under);
    const crowd = peopleInGroups(group, ppl, 46, 15);
    // who strolls about upstairs
    const up = new THREE.Group();
    up.position.y = U;
    group.add(up);
    const strollers = new Walkers(up, 'stand', Array.from({ length: 11 }, (_, i) => ({ x: 0, z: 0, rot: 0, shirt: GUEST_SHIRTS[(i * 4 + 3) % GUEST_SHIRTS.length], speed: (i % 3 ? 1 : -1) * (0.9 + (i % 4) * 0.12), phase: i / 11 })), [[-50, -4.4], [48, -4.4], [48.4, -1.2], [-50, -1.2]]);
    return [crowd, (t) => strollers.update(t), beltsTurn(group, BELTS), stairsTurn(group, [WEST, EAST])];
  });

  carry(b, (x, y, z) => beltUnder(BELTS, x, y, z) ?? stairUnder([WEST, EAST], x, y, z));
}
