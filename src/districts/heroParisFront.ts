// What Paris shows the Strip, from photographs of 2010 to 2025: the City Hall's front with its slate pavilion and its chimneys (the resort calls it the Louvre
// side), the arcade under the tower, the Opera house on two sides with its columns, its dome and its stage, the Arc de Triomphe at two-thirds size with its
// vault and its side arches, the green iron canopy over the drive with the blue-roofed row behind it, and the Montgolfier balloon sign. The figures of stone and
// bronze stand in `statues`, which the terraces' district draws (heroParisTerrace.district.ts): they are only seen from near.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { Figure } from '../world/marble.ts';
import { solidRing } from './heroChapelKit.ts';
import type { P2, P3 } from './heroFaces.ts';
import { inset, lid, lit, local, mesh, slab, std, walls } from './heroParisKit.ts';
import type { Glow } from './heroParisKit.ts';
import { balloon } from './heroParisBalloon.ts';
import { stoneFacade } from './heroParisHotel.ts';
import type { Lanes } from './laneClear.ts';
import { led } from './ledBoards.ts';
import { SERIF, show } from './ledArt.ts';
import { ARC, BALLOON, CANOPY, DOME, HALL, ORIGIN, OPERA, PODIUM, PODIUM_HEIGHT, STAGE, WING } from './heroParisPlan.ts';
import {
  Frame, GOLD, IRON, PALE, SHADE, SLATE, STONE, Stone, VERDIGRIS, archivolt, balustrade, bow, box, brim, column, cornice, dim, dome, dormer, drum, hangCell, hoop, lettered, pierced, pilaster, plate,
  sheetOf, steep, through, wall, window,
} from './parisStone.ts';
import type { Opening } from './parisStone.ts';

/** Fronts by the way they look, from the corner at the viewer's left: u runs along the front, v out of it. */
const west = (x: number, z: number): Frame => new Frame(x - ORIGIN.x, z - ORIGIN.z, -Math.PI / 2);
const south = (x: number, z: number): Frame => new Frame(x - ORIGIN.x, z - ORIGIN.z, 0);
const north = (x: number, z: number): Frame => new Frame(x - ORIGIN.x, z - ORIGIN.z, Math.PI);

// ---- the City Hall front, north of the tower

const HALL_EAVES = 21.4;
/** One face of the pavilion: rusticated arches, a floor of tall windows between paired columns, a low floor under the cornice. */
function hallFace(s: Stone, F: Frame, w: number, bays: number): void {
  const [A, T] = [s.ashlar, s.trim];
  wall(A, F, 0, 0, w, 0, 0, HALL_EAVES, STONE);
  box(T, F, -0.1, w + 0.1, 0, 0.8, -0.2, 0.22, SHADE, false);
  const bay = w / bays;
  for (let i = 0; i < bays; i++) {
    const u = (i + 0.5) * bay;
    const o: Opening = { u, r: 1.5, spring: 5 };
    hangCell(s.art, i === (bays - 1) / 2 ? s.cells.door : s.cells.arch, F, u, 0.05, 3, 6.45, 0.04);
    archivolt(T, F, o, 0.5, 0.24);
    window(s, F, s.cells.tall, u, 10.6, 1.7, 4, 'bow');
    window(s, F, s.cells.small, u, 18, 1.05, 1.7, 'flat');
    for (const q of [-1, 1]) hangCell(s.art, s.cells.niche, F, u + q * bay * 0.33, 17.5, 0.86, 2.3, 0.05);
  }
  for (let i = 0; i <= bays; i++) {
    const at = i * bay;
    const pair = i === 0 ? [0.55, 1.35] : i === bays ? [w - 1.35, w - 0.55] : [at - 0.42, at + 0.42];
    box(T, F, pair[0] - 0.5, pair[1] + 0.5, 0.8, 8.7, -0.1, 0.3, dim(STONE, 0.96), false);
    box(T, F, pair[0] - 0.55, pair[1] + 0.55, 9.4, 10.3, -0.1, 1.15, PALE);
    for (const u of pair) column(T, F, u, 0.7, 10.3, 16.3, 0.3);
  }
  cornice(T, F, 0, w, 8.7, 0.7, 0.55);
  box(T, F, -0.05, w + 0.05, 16.3, 17, -0.1, 1.1, PALE);
  cornice(T, F.at(0, 1), 0, w, 16.9, 0.5, 0.4);
  box(T, F, 0, w, 16.9, 17.4, -0.1, 1, PALE);
  cornice(T, F, 0, w, 20.4, 1, 1, PALE, 0.8);
}

function hall(s: Stone): void {
  const { x, z0, z1, deep } = HALL;
  const w = z1 - z0;
  const F = west(x, z0);
  hallFace(s, F, w, 3);
  hallFace(s, north(x + deep, z0), deep, 3);
  // its south side shows over the wing's roof and where it steps forward
  wall(s.ashlar, F, w, 0, w, -deep, 0, HALL_EAVES, dim(STONE, 0.94));
  cornice(s.trim, F.turn(w, 0, 1), 0, deep, 20.4, 1, 1);
  wall(s.ashlar, F, w, -deep, 0, -deep, 12, HALL_EAVES, STONE);
  box(s.trim, F, -0.4, w + 0.4, HALL_EAVES - 0.2, HALL_EAVES, -deep - 0.4, 0.4, dim(PALE, 0.8));
  steep(s, F, -0.5, w + 0.5, -deep - 0.5, 0.5, HALL_EAVES, 32.5, 3.8);
  dormer(s, F, w / 2, HALL_EAVES, 4.2, 6, 0.55, 3.4);
  dormer(s, F.turn(w, 0, 1), deep / 2, HALL_EAVES, 3.6, 5.2, 0.55, 3.4);
  dormer(s, F.turn(0, -deep, 3), deep / 2, HALL_EAVES, 3.6, 5.2, 0.55, 3.4);
  // stone vases on the corners
  for (const [u, v] of [[0.3, 0.2], [w - 0.3, 0.2], [0.3, -deep], [w - 0.3, -deep]]) {
    const [gx, gz] = F.g(u, v);
    box(s.trim, F, u - 0.45, u + 0.45, HALL_EAVES, HALL_EAVES + 0.9, v - 0.45, v + 0.45, PALE);
    s.trim.post(gx, gz, 0.16, HALL_EAVES + 0.9, HALL_EAVES + 1.3, PALE, 8, 0.5);
    s.trim.post(gx, gz, 0.5, HALL_EAVES + 1.3, HALL_EAVES + 2, PALE, 8, 0.3);
  }
}

const WING_BAYS = 5;
function wing(s: Stone): void {
  const { x, z0, z1, deep } = WING;
  const w = z1 - z0;
  const F = west(x, z0);
  const [A, T] = [s.ashlar, s.trim];
  const [low, mid, top] = [8.7, 16.6, 21.2];
  wall(A, F, 0, 0, w, 0, 0, top, STONE);
  wall(A, F, w, 0, w, -deep, 0, top, dim(STONE, 0.97));
  wall(A, F, w, -deep, 0, -deep, 12, top, STONE);
  const bay = w / WING_BAYS;
  for (let i = 0; i < WING_BAYS; i++) {
    const u = (i + 0.5) * bay;
    hangCell(s.art, i % 2 ? s.cells.arch : s.cells.door, F, u, 0.05, 3.6, 7.4, 0.04);
    archivolt(T, F, { u, r: 1.8, spring: 5.65 }, 0.55, 0.26);
    window(s, F, s.cells.tall, u, 10.4, 1.8, 4.2, i % 2 ? 'point' : 'bow');
    window(s, F, s.cells.small, u, 17.9, 1.15, 1.8, 'flat');
    hangCell(s.art, s.cells.round, F, u - bay * 0.3, 18.2, 1, 1, 0.04);
    hangCell(s.art, s.cells.round, F, u + bay * 0.3, 18.2, 1, 1, 0.04);
  }
  for (let i = 0; i <= WING_BAYS; i++) {
    const u = Math.min(w - 0.6, Math.max(0.6, i * bay));
    box(T, F, u - 0.55, u + 0.55, 0, low, -0.1, 0.36, dim(STONE, 0.95), false);
    pilaster(T, F, u, low + 0.7, mid, 0.95, 0.3);
    // a bracket and a niche for a figure (`statues`)
    hangCell(s.art, s.cells.niche, F, u, 11.6, 0.95, 3.5, 0.36);
    box(T, F, u - 0.5, u + 0.5, 11.1, 11.6, 0.1, 0.95, PALE);
  }
  cornice(T, F, 0, w, low, 0.7, 0.6);
  cornice(T, F, 0, w, mid, 0.8, 0.7, PALE, 0.7);
  cornice(T, F, 0, w, 20.2, 1, 0.9, PALE, 0.8);
  // the south end, round the corner from the tower's leg
  const E = F.turn(w, 0, 1);
  for (const u of [3.4, 8.6, 13.8]) {
    window(s, E, s.cells.tall, u, 10.4, 1.7, 4, 'flat');
    window(s, E, s.cells.small, u, 17.9, 1.1, 1.7, 'flat');
  }
  for (const [y, h, out] of [[low, 0.7, 0.6], [mid, 0.8, 0.7], [20.2, 1, 0.9]]) cornice(T, E, 0, deep, y, h, out);
  box(T, F, 0, w, top - 0.1, top, -deep, 0, dim(PALE, 0.8), false);
  balustrade(s, F, 0.2, w - 0.2, top, 1.25, 0.2, bay);
  balustrade(s, E, 0.2, deep, top, 1.25, 0.2, bay);
  steep(s, F, 1.2, w - 1.2, -deep, -1.8, top, 25.6, 3.6);
  for (const u of [4.5, 14, 23.5]) dormer(s, F, u, top, 2.2, 3.4, -1.7, 2.4);
  for (const u of [1.6, 9.3, 18.7, 26.6]) {
    box(T, F, u - 0.75, u + 0.75, top, 27.6, -6.4, -3.4, SHADE);
    box(T, F, u - 0.95, u + 0.95, 27.1, 27.6, -6.6, -3.2, PALE);
    for (const v of [-5.8, -4.9, -4]) {
      const [gx, gz] = F.g(u, v);
      T.post(gx, gz, 0.22, 27.6, 28.5, 0xb0694a, 7, 0.17);
    }
  }
}

/** The arcade that lies back under the tower, with the casino's door in its last bay but one (the door itself is the inside's: insides.ts). */
function arcade(s: Stone): void {
  const F = west(29.9, 252);
  const [T, w] = [s.trim, 37];
  wall(s.ashlar, F, 0, 0, w, 0, 0, 13.2, STONE);
  const bay = 7.4;
  for (let i = 0; i < 5; i++) {
    const u = (i + 0.5) * bay;
    if (i < 4) {
      hangCell(s.art, i % 2 ? s.cells.arch : s.cells.door, F, u, 0.05, 3.4, 6, 0.04);
      archivolt(T, F, { u, r: 1.7, spring: 4.35 }, 0.5, 0.26);
    }
    for (const q of [-1.6, 1.6]) window(s, F, s.cells.small, u + q, 9.2, 1.3, 2.1, 'flat');
    hangCell(s.art, s.cells.frieze, F, u, 7.2, 4.4, 0.95, 0.05);
  }
  // over the door: its name on a green iron awning, its glass lit from below
  const u = 32;
  sheetOf(s.cloth, F, [u - 4.6, 4.9, 3.4], [u + 4.6, 4.9, 3.4], [u + 4.6, 6.2, 0.1], [u - 4.6, 6.2, 0.1], 0xa8c8ba);
  for (let i = 0; i <= 6; i++) s.metal.bar(F.p(u - 4.6 + i * 1.533, 4.88, 3.4), F.p(u - 4.6 + i * 1.533, 6.18, 0.1), 0.09, IRON);
  box(s.metal, F, u - 4.7, u + 4.7, 4.7, 5.35, 3.35, 3.5, IRON);
  hangCell(s.art, lettered(s, 'PARIS CASINO', 7, 0.6, '#ffe2a0', '900 100px Georgia, serif'), F, u, 4.73, 7, 0.6, 3.53);
  for (let i = 0; i <= 12; i++) box(s.lamp, F, u - 4.55 + i * 0.758 - 0.05, u - 4.55 + i * 0.758 + 0.05, 5.37, 5.47, 3.38, 3.48, 0xffe6b0, false);
  for (let i = 0; i <= 5; i++) if (i !== 4 && i !== 5) pilaster(T, F, Math.max(0.6, i * bay), 0, 8.2, 1, 0.3);
  cornice(T, F, 0, w, 8.2, 0.6, 0.5);
  cornice(T, F, 0, w, 12.4, 0.9, 0.8, PALE, 0.8);
  balustrade(s, F, 0.2, w - 0.2, 13.3, 1.2, 0.3);
}

// ---- the Opera house

type Part = { readonly k: 'end' | 'bay' | 'drum'; readonly u0: number; readonly u1: number };
const PIANO = 6.2; // the floor of the columns
const HEADS = 12.7; // their tops
const EAVES = 17.2;
const WESTWARD: readonly Part[] = [{ k: 'end', u0: 0, u1: 9 }, ...Array.from({ length: 7 }, (_, i): Part => ({ k: 'bay', u0: 9 + i * (36 / 7), u1: 9 + (i + 1) * (36 / 7) })), { k: 'end', u0: 45, u1: 54 }];
const SOUTHWARD: readonly Part[] = [{ k: 'end', u0: 0, u1: 8.6 }, { k: 'bay', u0: 8.6, u1: 14.2 }, { k: 'drum', u0: 14.2, u1: 22.6 }, { k: 'bay', u0: 22.6, u1: 27 }, { k: 'end', u0: 27, u1: 35 }];
const westward = (): Frame => west(OPERA.x, OPERA.z0);
const southward = (): Frame => south(OPERA.x, OPERA.z1);

function operaFront(s: Stone, F: Frame, parts: readonly Part[], w: number): void {
  const [A, T] = [s.ashlar, s.trim];
  wall(A, F, 0, 0, w, 0, 0, EAVES, STONE);
  /** Two columns on a pedestal before the wall, `v` metres out. */
  const pair = (u: number, v: number, apart = 0.5) => {
    box(T, F, u - apart - 0.55, u + apart + 0.55, PIANO, PIANO + 0.75, 0, v + 0.5, PALE);
    for (const q of [-apart, apart]) column(T, F, u + q, v, PIANO + 0.75, HEADS, 0.37);
  };
  for (const p of parts) {
    const [u, l] = [(p.u0 + p.u1) / 2, p.u1 - p.u0];
    if (p.k === 'end') {
      box(A, F, p.u0, p.u1, 0, EAVES - 1, -0.2, 0.7, STONE, false);
      const G = F.at(0, 0.7);
      hangCell(s.art, s.cells.door, G, u, 0.05, 2.8, 4.8, 0.04);
      archivolt(T, G, { u, r: 1.4, spring: 3.45 }, 0.45, 0.24);
      // the striped shell of an awning over the doors
      for (let i = 0; i < 8; i++) {
        const [a, b] = [(i / 8) * Math.PI, ((i + 1) / 8) * Math.PI];
        const at = (q: number, k: number, y: number): P3 => G.p(u - Math.cos(q) * 2.1 * k, y, 0.05 + Math.sin(q) * 1.9 * k);
        s.cloth.quad(at(a, 1, 3.5), at(b, 1, 3.5), at(b, 0.62, 4.85), at(a, 0.62, 4.85), i % 2 ? 0x5f7f4a : 0xd9cf9a);
        s.cloth.quad(at(a, 0.62, 4.85), at(b, 0.62, 4.85), at(b, 0, 5.3), at(a, 0, 5.3), i % 2 ? 0x5f7f4a : 0xd9cf9a);
      }
      window(s, G, s.cells.tall, u, 7.1, 1.9, 4.1, 'none');
      hangCell(s.art, s.cells.balusters, G, u, PIANO, 3, 0.95, 0.5);
      window(s, G, s.cells.round, u, 11.35, 1.15, 1.15, 'none');
      for (const q of [-1, 1]) pair(u + q * (l / 2 - 1.3), 1.35);
      box(T, F, p.u0 - 0.1, p.u1 + 0.1, HEADS, HEADS + 0.75, -0.1, 1.95, PALE);
      bow(s, F, u, HEADS + 0.75, l - 1.2, 2.1, 1.45);
      box(T, F, p.u0, p.u1, EAVES - 1.1, EAVES - 0.9, -0.1, 1.5, PALE);
    } else if (p.k === 'bay') {
      hangCell(s.art, s.cells.arch, F, u, 0.05, 2.4, 4.2, 0.04);
      archivolt(T, F, { u, r: 1.2, spring: 3.1 }, 0.42, 0.22);
      window(s, F, s.cells.tall, u, 7.1, 1.75, 4, 'none');
      hangCell(s.art, s.cells.balusters, F, u, PIANO, l - 2.1, 0.95, 0.75);
      box(T, F, p.u0 + 1, p.u1 - 1, PIANO + 0.75, PIANO + 0.95, 0.55, 0.95, PALE);
      window(s, F, s.cells.round, u, 11.35, 1.05, 1.05, 'none');
      hangCell(s.art, s.cells.frieze, F, u, HEADS + 1.15, l - 1.3, 1.75, 0.55);
      box(T, F, p.u0, p.u1, HEADS + 0.95, EAVES - 1, -0.1, 0.5, STONE);
      if (parts.some((q) => q.k === 'bay' && Math.abs(q.u1 - p.u0) < 0.01)) pair(p.u0, 0.95);
    }
  }
  // the band over the arcade and the long lintel the columns bear, broken where the round pavilion stands
  const round = parts.find((p) => p.k === 'drum');
  for (const [a, b] of round ? [[0, round.u0], [round.u1, w]] : [[0, w]]) {
    cornice(T, F, a, b, PIANO - 0.6, 0.6, 1.5, PALE);
    box(T, F, a, b, HEADS, HEADS + 0.95, -0.1, 1.35, PALE);
    cornice(T, F.at(0, 1.3), a, b, HEADS + 0.5, 0.45, 0.45);
  }
  cornice(T, F.at(0, 0.6), 0, w, EAVES - 0.9, 0.9, 1.15, PALE, 0.75);
  box(T, F, -0.2, w + 0.2, EAVES - 0.2, EAVES, -0.4, 0.8, PALE);
  // the row of gilt masks along the gutter
  for (let i = 0; i < Math.round(w / 0.9); i++) {
    const u = (i + 0.5) * 0.9;
    s.metal.tri(F.p(u - 0.3, EAVES, 1.55), F.p(u + 0.3, EAVES, 1.55), F.p(u, EAVES + 0.62, 1.5), i % 3 ? GOLD : VERDIGRIS);
    s.metal.tri(F.p(u + 0.3, EAVES, 1.5), F.p(u - 0.3, EAVES, 1.5), F.p(u, EAVES + 0.62, 1.5), GOLD);
  }
}

function opera(s: Stone): void {
  const [A, T] = [s.ashlar, s.trim];
  const [W, S] = [westward(), southward()];
  operaFront(s, W, WESTWARD, 54);
  operaFront(s, S, SOUTHWARD, 35);
  // the north end: plain ashlar over the terraces, a carved bow and a small dome with round windows on it
  const N = north(30, OPERA.z0);
  wall(A, N, 0, 0, 7, 0, 0, EAVES, STONE);
  for (const [y, h, out] of [[PIANO - 0.6, 0.6, 0.5], [HEADS, 0.8, 0.8], [EAVES - 0.9, 0.9, 1.2]]) cornice(T, N, 0, 7, y, h, out);
  bow(s, N, 3.5, HEADS + 0.8, 5.4, 1.9, 0.3);
  hangCell(s.art, lettered(s, 'BEER PARK', 6, 1.5, '#e01f2d', '900 100px Arial, sans-serif'), N, 3.4, 9.2, 6, 1.5, 0.12);
  const [nx, nz] = [27.6 - ORIGIN.x, OPERA.z0 + 4.4 - ORIGIN.z];
  drum(A, nx, nz, 3.3, EAVES - 0.2, 20.2, STONE, 16);
  hoop(T, nx, nz, 3.3, 20.2, 0.5, 0.45, PALE, 16);
  dome(T, nx, nz, 20.7, 3.2, 2.7, 0xcfd6c8, 0xa9b8ac, 16);
  for (const q of [-0.6, 0.6]) {
    const R = N.at(2.4, -4.4, q);
    hangCell(s.art, s.cells.round, R, 0, 18, 1.5, 1.5, 3.36);
  }
  T.post(nx, nz, 0.35, 23.2, 24.1, GOLD, 8, 0.1);

  // the flat roofs behind the gutters, and the wall towards the casino
  const [x0, x1, z0, z1] = [OPERA.x, 58, OPERA.z0, OPERA.z1].map((v, i) => v - (i < 2 ? ORIGIN.x : ORIGIN.z));
  T.flat([[x0 - 0.5, z0], [x1, z0], [x1, z1 + 0.5], [x0 - 0.5, z1 + 0.5]], EAVES - 0.1, true, 0x9b8b72);
  wall(A, north(58, OPERA.z0), 0, 0, 28, 0, PODIUM_HEIGHT, EAVES, STONE);
  A.quad([x1, 0, z1], [x1, 0, z0], [x1, EAVES, z0], [x1, EAVES, z1], STONE, 0, 53, 0, EAVES);

  // the round pavilion in the south front: windows between half columns, a clock, a white dome
  const at = S.g(18.4, 0);
  const R = 4.2;
  const half: readonly [number, number, number] = [18, 0, Math.PI];
  drum(A, ...at, R, 0, PIANO - 0.6, STONE, ...half);
  drum(A, ...at, R, PIANO, HEADS, STONE, ...half);
  drum(A, ...at, R, HEADS + 0.9, EAVES, STONE, ...half);
  hoop(T, ...at, R, PIANO - 0.6, 0.65, 0.8, PALE, ...half);
  hoop(T, ...at, R, HEADS, 0.95, 0.9, PALE, ...half);
  hoop(T, ...at, R, EAVES - 0.2, 0.8, 0.7, PALE, 24);
  drum(A, ...at, R, EAVES - 0.2, EAVES + 0.8, STONE, 24);
  for (const q of [-0.95, 0, 0.95]) {
    const G = S.at(18.4, 0, q);
    hangCell(s.art, q ? s.cells.arch : s.cells.door, G, 0, 0.05, 2, 4.1, R - 0.02);
    hangCell(s.art, s.cells.arch, G, 0, 6.5, 2.1, 5.4, R - 0.02);
    archivolt(T, G.at(0, R - 0.1), { u: 0, r: 1.05, spring: 10.85 }, 0.3, 0.22, PALE, 8);
  }
  for (const q of [-1.42, -0.48, 0.48, 1.42]) column(T, S.at(18.4, 0, q), 0, R + 0.12, PIANO, HEADS, 0.34);
  const C = S.at(18.4, 0);
  bow(s, C, 0, HEADS + 0.95, 3.6, 1.5, R + 0.1);
  const clock = s.art.cell(96, 96, (g, w, _h, dark) => {
    g.clearRect(0, 0, w, w);
    const ring = (c: string, r: number) => { g.fillStyle = c; g.beginPath(); g.arc(w / 2, w / 2, r * w, 0, Math.PI * 2); g.fill(); };
    ring('#c9a24a', 0.49);
    ring(dark ? '#fff2cc' : '#f6f0e0', 0.42);
    g.strokeStyle = '#2a241a';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      g.lineWidth = i % 3 ? 2 : 4;
      g.beginPath();
      g.moveTo(w / 2 + Math.cos(a) * w * 0.33, w / 2 + Math.sin(a) * w * 0.33);
      g.lineTo(w / 2 + Math.cos(a) * w * 0.39, w / 2 + Math.sin(a) * w * 0.39);
      g.stroke();
    }
    g.lineWidth = 5;
    for (const [a, l] of [[-2.2, 0.2], [-0.9, 0.31]]) {
      g.beginPath();
      g.moveTo(w / 2, w / 2);
      g.lineTo(w / 2 + Math.cos(a) * w * l, w / 2 + Math.sin(a) * w * l);
      g.stroke();
    }
  });
  hangCell(s.art, clock, C, 0, HEADS + 1.1, 1.45, 1.45, R + 0.62);
  dome(T, ...at, EAVES + 0.6, 3.9, 3.7, 0xe4e8e4, 0xb9c8c0, 24);
  const [cx, cz] = at;
  T.post(cx, cz, 0.7, EAVES + 4.1, EAVES + 4.7, PALE, 10, 0.55);
  s.metal.post(cx, cz, 0.22, EAVES + 4.7, EAVES + 6.1, GOLD, 8, 0.02);

  // the great dome over the front: a wide drum with its cornices, thirty-two ribs, a lantern
  const [dx, dz] = [DOME.x - ORIGIN.x, DOME.z - ORIGIN.z];
  drum(A, dx, dz, DOME.r + 0.6, EAVES - 0.2, 19.2, STONE, 40);
  hoop(T, dx, dz, DOME.r + 0.6, 19, 0.6, 0.6, PALE, 40);
  drum(T, dx, dz, DOME.r + 0.2, 19.6, 20.7, dim(PALE, 0.92), 40);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    T.post(dx + Math.cos(a) * (DOME.r + 0.24), dz + Math.sin(a) * (DOME.r + 0.24), 0.34, 19.7, 20.5, i % 2 ? GOLD : VERDIGRIS, 6, 0.3);
  }
  hoop(T, dx, dz, DOME.r + 0.1, 20.7, 0.5, 0.45, PALE, 40);
  dome(T, dx, dz, 21.1, DOME.r, 4.4, 0xc9b28c, 0xe2cfa6, 40);
  drum(T, dx, dz, 1.5, 25.1, 26.4, PALE, 12);
  hoop(T, dx, dz, 1.5, 26.4, 0.4, 0.5, GOLD, 12);
  dome(T, dx, dz, 26.8, 1.4, 1, 0xc9b28c, 0xe2cfa6, 12);

  // the stage house: a gable to the Strip and one behind, a carved band under its gutter
  const { x0: a0, x1: a1, z0: b0, z1: b1 } = STAGE;
  const w = b1 - b0;
  const long = a1 - a0;
  const G = west(a0, b0);
  const sides: [Frame, number][] = [[G, w], [G.turn(w, 0, 1), long], [G.turn(w, -long, 2), w], [G.turn(0, -long, 3), long]];
  for (const [Q, l] of sides) {
    wall(A, Q, 0, 0, l, 0, EAVES - 0.2, 24, STONE);
    for (let i = 0; i < Math.round(l / 4.4); i++) {
      const u = ((i + 0.5) * l) / Math.round(l / 4.4);
      hangCell(s.art, s.cells.frieze, Q, u, 21.9, 3.9, 1.5, 0.05);
      hangCell(s.art, s.cells.small, Q, u, 18.6, 1.5, 2.3, 0.05);
      pilaster(T, Q, (i * l) / Math.round(l / 4.4) + 0.4, EAVES - 0.2, 21.6, 0.7, 0.2);
    }
    cornice(T, Q, 0, l, 21.4, 0.5, 0.35);
    cornice(T, Q, 0, l, 23.6, 0.9, 0.9, PALE, 0.8);
  }
  const roof: P2[] = [[-0.9, 24.4], [w + 0.9, 24.4], [w + 0.9, 24.9], [w / 2, 28.9], [-0.9, 24.9]];
  plate(T, G, roof, 0.9, dim(STONE, 0.98), long + 1.8, 0xa9917a);
  hangCell(s.art, s.cells.tympan, G, w / 2, 24.75, 12, 2.9, 0.97);
  for (const [u, v] of [[0.6, 0], [w - 0.6, 0], [0.6, -long], [w - 0.6, -long]]) {
    box(T, G, u - 1.2, u + 1.2, 22, 27.4, v - 1.2, v + 1.2, PALE);
    box(T, G, u - 1.45, u + 1.45, 27, 27.5, v - 1.45, v + 1.45, dim(PALE, 1.04));
  }
}

// ---- the Arc de Triomphe

const MAIN: Opening = { u: 15, r: 4.9, spring: 14 };
const PASS: Opening = { u: 7.5, r: 2.35, spring: 6.6 };
const arcFront = (): Frame => west(ARC.x0, ARC.z0);

function arc(s: Stone): void {
  const F = arcFront();
  const [A, T, c] = [s.ashlar, s.trim, 0xecd6ae];
  const [w, d] = [ARC.z1 - ARC.z0, ARC.x1 - ARC.x0];
  const faces: [Frame, number][] = [[F, w], [F.turn(w, 0, 1), d], [F.turn(w, -d, 2), w], [F.turn(0, -d, 3), d]];
  const TOP = 22;
  for (const [Q, l] of faces) {
    const main = l === w;
    const o = main ? MAIN : PASS;
    pierced(A, Q, 0, l, TOP, o, c);
    archivolt(T, Q, o, main ? 1 : 0.6, 0.35, PALE, main ? 14 : 10);
    if (main) for (const q of [0, 1]) {
      const u = q ? w - 5.05 : 5.05;
      // Victories in the corners of the arch, a battle in a frame, the bracket the great groups stand on
      hangCell(s.art, q ? { ...s.cells.spandrel, u0: 1, u1: 0 } : s.cells.spandrel, Q, q ? 18.6 : 11.4, 17.2, 4.6, 4.2, 0.08);
      box(T, Q, u - 3.1, u + 3.1, 16.1, 19.2, -0.1, 0.2, PALE);
      hangCell(s.art, s.cells.battle, Q, u, 16.3, 5.8, 2.7, 0.24);
      box(T, Q, u - 2.6, u + 2.6, 2.4, 3.1, -0.1, 1.3, PALE);
      box(T, Q, u - 2.3, u + 2.3, 3.1, 3.5, -0.1, 1.1, dim(PALE, 0.94));
      plate(T, Q, [[-2, 3.5], [2, 3.5], [2.15, 5.4], [1.75, 7.2], [1.95, 8.6], [1.2, 10], [0.7, 11.2], [-0.3, 11.5], [-1.1, 10.4], [-1.6, 9.2], [-1.5, 7.6], [-2.1, 6]].map(([a, y]) => [u + a, y] as const), 0.3, dim(c, 0.93), 0.4);
    } else {
      box(T, Q, 4.4, 10.6, 16.1, 19.2, -0.1, 0.2, PALE);
      hangCell(s.art, s.cells.battle, Q, 7.5, 16.3, 5.8, 2.7, 0.24);
      hangCell(s.art, s.cells.battle, Q, 7.5, 10.9, 4.4, 1.9, 0.05);
    }
  }
  // the great vault, and the narrow one through each pier
  through(s, F, MAIN, d, c, false, s.cells.coffer);
  for (const Q of [F.turn(MAIN.u - MAIN.r, 0, 1), F.turn(MAIN.u + MAIN.r, -d, 3)]) {
    pierced(A, Q, 0, d, MAIN.spring, PASS, c);
    archivolt(T, Q, PASS, 0.6, 0.3);
    hangCell(s.art, s.cells.battle, Q, 7.5, 10.6, 5, 2.1, 0.05);
  }
  through(s, F.turn(w, 0, 1), PASS, w / 2 - MAIN.r, c, true);
  through(s, F.turn(0, -d, 3), PASS, w / 2 - MAIN.r, c, true);
  // foot and impost round each pier, in pieces between the openings
  for (const [u0, u1] of [[0, w / 2 - MAIN.r], [w / 2 + MAIN.r, w]]) {
    for (const [v0, v1] of [[-d, -(PASS.u + PASS.r)], [-(PASS.u - PASS.r), 0]]) {
      box(T, F, u0 - 0.35, u1 + 0.35, 0, 1.5, v0 - (v0 === -d ? 0.35 : 0), v1 + (v1 === 0 ? 0.35 : 0), dim(PALE, 0.96));
      box(T, F, u0 - 0.2, u1 + 0.2, 1.5, 1.9, v0 - (v0 === -d ? 0.2 : 0), v1 + (v1 === 0 ? 0.2 : 0), PALE);
    }
    box(T, F, u0 - 0.35, u1 + 0.35, 13, 13.45, -d - 0.35, 0.35, dim(PALE, 0.94));
    box(T, F, u0 - 0.6, u1 + 0.6, 13.45, 13.95, -d - 0.6, 0.6, PALE);
  }
  // the frieze of marching men, the great cornice, the attic with its medallions, the crest
  for (const [Q, l] of faces) {
    const n = Math.round(l / 5);
    for (let i = 0; i < n; i++) {
      const cell = { ...s.cells.battle, u0: 0.05, u1: 0.95, v0: 0.1, v1: 0.9 };
      hangCell(s.art, cell, Q, ((i + 0.5) * l) / n, 22.55, l / n, 1.75, 0.18);
    }
    cornice(T, Q, 0, l, 22, 0.5, 0.4, PALE);
    box(T, Q, 0, l, 22.4, 24.5, -0.3, 0.12, dim(c, 0.95));
    cornice(T, Q, 0, l, 24.4, 1.5, 1.5, PALE, 0.85);
    box(A, Q, 0, l, 25.9, 30.4, -0.6, 0, c, false);
    const m = Math.round(l / 2.5);
    for (let i = 0; i < m; i++) {
      const u = ((i + 0.5) * l) / m;
      box(T, Q, u - l / m / 2 + 0.06, u - l / m / 2 + 0.44, 26.4, 29.9, -0.1, 0.24, PALE, false);
      hangCell(s.art, s.cells.coffer, Q, u + 0.12, 27.3, 1.55, 1.55, 0.06);
    }
    cornice(T, Q, 0, l, 30, 1.3, 0.95, PALE, 0.8);
    box(T, Q, 0, l, 31.3, 32.3, -0.7, 0.1, c);
    for (let i = 0; i < Math.round(l / 1.1); i++) {
      const u = (i + 0.5) * 1.1;
      if (u < l) box(T, Q, u - 0.32, u + 0.32, 32.3, 33, -0.3, 0.05, PALE, false);
    }
  }
  const [x0, x1, z0, z1] = [ARC.x0 - ORIGIN.x, ARC.x1 - ORIGIN.x, ARC.z0 - ORIGIN.z, ARC.z1 - ORIGIN.z];
  T.flat([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 31.4, true, 0xa58f70);
}

// ---- the row with the blue roof behind the drive, and the green canopy over it

const BLUE = 0x4d83ad;
function row(s: Stone): void {
  const A = s.ashlar;
  const T = s.trim;
  const from = PODIUM.findIndex(([x, z]) => x === 142 && z === 357);
  const line = [...PODIUM.slice(from).reverse(), PODIUM[0]].sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const F = new Frame(a[0] - ORIGIN.x, a[1] - ORIGIN.z, Math.atan2(-(b[1] - a[1]), b[0] - a[0])).at(0, 0.66);
    wall(A, F, 0, 0, l, 0, 0, 14, STONE);
    const n = Math.max(1, Math.round(l / 3.9));
    for (let j = 0; j < n; j++) {
      const u = ((j + 0.5) * l) / n;
      hangCell(s.art, (i + j) % 2 ? s.cells.door : s.cells.arch, F, u, 0.05, 2.3, 4.2, 0.04);
      archivolt(T, F, { u, r: 1.15, spring: 3.1 }, 0.34, 0.18, PALE, 8);
      window(s, F, s.cells.tall, u, 6.1, 1.35, 2.6, 'flat');
      window(s, F, s.cells.small, u, 10.5, 1.2, 1.9, 'flat');
      // a red awning over each window of the first floor
      sheetOf(s.cloth, F, [u - 0.95, 7.95, 0.95], [u + 0.95, 7.95, 0.95], [u + 0.95, 8.8, 0.12], [u - 0.95, 8.8, 0.12], 0xb8232c);
      sheetOf(s.cloth, F, [u - 0.95, 7.65, 0.95], [u + 0.95, 7.65, 0.95], [u + 0.95, 7.95, 0.95], [u - 0.95, 7.95, 0.95], 0x9c1b24);
      dormer(s, F, u, 14.6, 1.7, 2.5, 0.35, 2);
      pilaster(T, F, (j * l) / n, 0, 13.2, 0.6, 0.18);
    }
    cornice(T, F, 0, l, 4.9, 0.5, 0.4);
    cornice(T, F, 0, l, 13.3, 0.9, 0.75, PALE, 0.8);
    // the mansard: a steep blue slope, a lead along its top
    const up = 3.9;
    s.slate.quad(F.p(0, 14.1, 0.5), F.p(l, 14.1, 0.5), F.p(l, 17.6, -1.2), F.p(0, 17.6, -1.2), BLUE, 0, l, 0, up);
    box(T, F, 0, l, 17.5, 17.8, -1.9, -1, dim(BLUE, 0.8));
    s.slate.quad(F.p(l, 14, -4.2), F.p(0, 14, -4.2), F.p(0, 17.7, -1.9), F.p(l, 17.7, -1.9), BLUE, 0, l, 0, up);
    if (i % 3 === 1) box(T, F, l / 2 - 0.6, l / 2 + 0.6, 14, 20.4, -2.6, -1.2, SHADE);
  }
}

/** The canopy: iron ribs that spring from post to post across the drive, glass between them, white lamps along each. */
function canopy(b: DistrictBuilder, s: Stone, road: Lanes, glow: Glow): void {
  const M = s.metal;
  const { x: cx, z: cz, r0, r1, a0, a1, step } = CANOPY;
  const at = (a: number, r: number): P2 => [cx + Math.cos(a) * r - ORIGIN.x, cz + Math.sin(a) * r - ORIGIN.z];
  const n = Math.round((a1 - a0) / step);
  const seg = 6;
  /** The rib's height at a share of the way across. */
  const high = (t: number): number => 5 + Math.sin(t * Math.PI) * 1.9;
  const p = (a: number, t: number, dy = 0): P3 => {
    const [x, z] = at(a, r0 + (r1 - r0) * t);
    return [x, high(t) + dy, z];
  };
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + (i * (a1 - a0)) / n) * Math.PI) / 180;
    for (let j = 0; j < seg; j++) {
      const [t, q] = [j / seg, (j + 1) / seg];
      M.bar(p(a, t), p(a, q), 0.2, IRON);
      M.bar(p(a, t, -0.5), p(a, q, -0.5), 0.14, IRON);
      M.bar(p(a, t, j % 2 ? 0 : -0.5), p(a, q, j % 2 ? -0.5 : 0), 0.09, dim(IRON, 1.15));
      if (i < n) {
        const e = ((a0 + ((i + 1) * (a1 - a0)) / n) * Math.PI) / 180;
        // each bay is a shallow vault of its own: its middle a little higher
        const mid = (a + e) / 2;
        s.cloth.quad(p(a, t, 0.08), p(mid, t, 0.5), p(mid, q, 0.5), p(a, q, 0.08), 0xc4d6cb);
        s.cloth.quad(p(mid, t, 0.5), p(e, t, 0.08), p(e, q, 0.08), p(mid, q, 0.5), 0xb6cabf);
      }
      s.lamp.bar(p(a, t, -0.6), p(a, q, -0.6), 0.055, 0xfff2d6);
    }
    for (const [r, t] of [[r0, 0], [r1, 1]] as const) {
      const [x, z] = at(a, r);
      if (road.blocks(x + ORIGIN.x, z + ORIGIN.z, 0.7)) continue;
      M.post(x, z, 0.5, 0, 0.9, IRON, 10, 0.42);
      M.post(x, z, 0.24, 0.9, 4.1, IRON, 10, 0.2);
      M.post(x, z, 0.26, 4.1, high(t), dim(IRON, 1.1), 10, 0.5);
      b.collider(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, 5, true);
      for (let k = 0; k < 3; k++) {
        const [gx, gz] = [x + Math.cos(k * 2.09) * 0.5, z + Math.sin(k * 2.09) * 0.5];
        s.lamp.post(gx, gz, 0.1, 3.95, 4.13, 0xffffff, 7, 0.17);
        s.lamp.post(gx, gz, 0.17, 4.13, 4.3, 0xffffff, 7, 0.08);
      }
      if (i % 2 === 0) glow.point(x, 4.15, z, new THREE.Color(0xfff0d0));
    }
  }
  // the gutters that tie the ribs together
  for (const t of [0, 1]) for (let i = 0; i < n; i++) {
    const [a, e] = [i, i + 1].map((k) => ((a0 + (k * (a1 - a0)) / n) * Math.PI) / 180);
    M.bar(p(a, t, 0.12), p(e, t, 0.12), 0.26, IRON);
    M.bar(p(a, t, -0.55), p(e, t, -0.55), 0.12, IRON);
  }
}

export function* buildFront(b: DistrictBuilder, glow: Glow, road: Lanes): Generator<string> {
  const street = stoneFacade(b, '#ddc79c', '#b08a50', 0.7, true);
  const stone = lit(b, { color: 0xe4d2ab, emissive: 0xb8894a, roughness: 0.85 }, 0, 0.55);
  const flat = std(b, { color: 0x8a8274, roughness: 0.95 });
  const gilt = std(b, { color: 0xd8a63a, roughness: 0.35, metalness: 0.8 });

  // ---- the casino's base, plain where nobody looks: arches, a cornice, a flat roof
  const base = local(PODIUM);
  walls(b, base, 0, PODIUM_HEIGHT, street, 4.2, 4.3);
  const rim = inset(base, -0.6);
  walls(b, rim, PODIUM_HEIGHT, PODIUM_HEIGHT + 1, stone, 4, 1);
  lid(b, rim, PODIUM_HEIGHT + 1, flat);
  solidRing(b, base.map((p): P2 => [p.x, p.y]), 0, PODIUM_HEIGHT);
  yield 'paris base';

  const s = new Stone(b);
  hall(s);
  yield 'paris city hall';
  wing(s);
  arcade(s);
  yield 'paris wing';
  opera(s);
  yield 'paris opera';
  arc(s);
  yield 'paris arc';
  row(s);
  canopy(b, s, road, glow);
  yield 'paris canopy';
  yield* s.finish(0.42);

  // ---- what stops Lou, where the fronts stand out from the base
  const box2 = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) => b.collider(x0 - ORIGIN.x, x1 - ORIGIN.x, z0 - ORIGIN.z, z1 - ORIGIN.z, y0, y1, true);
  box2(HALL.x - 0.3, HALL.x + HALL.deep, HALL.z0 - 0.3, HALL.z1, 0, HALL_EAVES);
  box2(WING.x - 0.35, WING.x + WING.deep, WING.z0, WING.z1, 0, 21);
  box2(OPERA.x - 0.7, 58, OPERA.z0, OPERA.z1 + 0.7, 0, EAVES);
  const [px, pz] = [OPERA.x + 18.4, OPERA.z1];
  for (const [r, d] of [[4.2, 1.4], [3.6, 2.5], [2.4, 3.6], [1.2, 4.1]]) box2(px - r, px + r, pz, pz + d, 0, EAVES);
  // the Arc's four feet, and the stone over its openings
  const pier = ARC.z0 + MAIN.u - MAIN.r - ARC.z0;
  for (const [z0, z1] of [[ARC.z0 - 0.35, ARC.z0 + pier + 0.35], [ARC.z1 - pier - 0.35, ARC.z1 + 0.35]]) {
    box2(ARC.x0 - 0.35, ARC.x0 + PASS.u - PASS.r, z0, z1, 0, 22);
    box2(ARC.x0 + PASS.u + PASS.r, ARC.x1 + 0.35, z0, z1, 0, 22);
    box2(ARC.x0, ARC.x1, z0, z1, PASS.spring + 0.6, 22);
  }

  yield* buildBalloon(b, stone, gilt, glow);
}

/** A figure of the fronts: what it is, where it stands (world metres), how tall, which way it looks, its colour. */
export interface Statue { readonly kind: Figure; readonly at: P3; readonly h: number; readonly yaw: number; readonly c: number }

/** Every figure on Paris' fronts. */
export function statues(): Statue[] {
  const list: Statue[] = [];
  const put = (F: Frame, kind: Figure, u: number, y: number, v: number, h: number, c: number, turn = 0) => {
    const [x, , z] = F.p(u, y, v);
    list.push({ kind, at: [x + ORIGIN.x, y, z + ORIGIN.z], h, yaw: F.yaw + turn, c });
  };
  const KINDS: readonly Figure[] = ['senator', 'goddess', 'augustus'];
  // the wing's worthies between its windows
  const G = west(WING.x, WING.z0);
  const bay = (WING.z1 - WING.z0) / WING_BAYS;
  for (let i = 0; i <= WING_BAYS; i++) put(G, KINDS[i % 3], Math.min(27.4, Math.max(0.6, i * bay)), 11.6, 0.62, 2.7, PALE);
  // on the Opera: groups in green bronze over its corners and its domes
  const [W, S] = [westward(), southward()];
  const group = (F: Frame, u: number, y: number, v: number, h: number) => {
    put(F, 'victory', u, y, v, h, VERDIGRIS);
    for (const q of [-1, 1]) put(F, 'goddess', u + q * h * 0.36, y, v + 0.25, h * 0.62, VERDIGRIS, q * 0.5);
  };
  group(W, 4.5, EAVES + 0.2, -0.2, 3.6);
  group(W, 49.5, EAVES + 0.2, -0.2, 3.6);
  group(S, 31, EAVES + 0.2, -0.2, 3.4);
  const D = west(DOME.x, DOME.z);
  put(D, 'victory', 0, 27.6, 0, 2.6, VERDIGRIS);
  const T = west(STAGE.x0, STAGE.z0);
  const [w, long] = [STAGE.z1 - STAGE.z0, STAGE.x1 - STAGE.x0];
  for (const [u, v, turn] of [[0.6, 0, 0], [w - 0.6, 0, 0], [0.6, -long, Math.PI], [w - 0.6, -long, Math.PI]]) put(T, 'victory', u, 27.5, v, 3.6, VERDIGRIS, turn);
  // either side of the Opera's doors
  for (const [F, us] of [[W, [2.2, 6.8, 47.2, 51.8]], [S, [2, 6.6, 28.8, 33.2]]] as const) for (const [i, u] of us.entries()) put(F, KINDS[i % 2], u, 1.1, 1.25, 2.5, PALE);
  // the Arc's four great groups
  const A = arcFront();
  const [aw, ad] = [ARC.z1 - ARC.z0, ARC.x1 - ARC.x0];
  for (const Q of [A, A.turn(aw, -ad, 2)]) for (const u of [5.05, aw - 5.05]) {
    put(Q, 'victory', u, 7.1, 0.75, 4.1, 0xe2c79c);
    for (const [i, du] of [-1.35, 0, 1.35].entries()) put(Q, KINDS[(i + (u > 10 ? 1 : 0)) % 3], u + du, 3.5, 1.0 - Math.abs(du) * 0.12, 4 - Math.abs(du) * 0.4, 0xe2c79c, -du * 0.35);
  }
  return list;
}

function* buildBalloon(b: DistrictBuilder, stone: THREE.Material, gilt: THREE.Material, glow: Glow): Generator<string> {
  const x = BALLOON.x - ORIGIN.x;
  const z = BALLOON.z - ORIGIN.z;
  const r = BALLOON.radius;
  const centre = BALLOON.height - r - 1;
  balloon(b, x, centre, z, r, gilt);
  const foot = centre - r * 1.45;
  // the light blue neck it stands on
  mesh(b, new THREE.CylinderGeometry(r * 0.23, r * 0.2, 2.4, 20), std(b, { color: 0x6fb2e0, roughness: 0.55 }), x, foot - 0.8, z);
  yield 'balloon';

  const frame = std(b, { color: 0x6a2b2c, roughness: 0.6 });
  const low = 11;
  const high = foot - 2;
  slab(b, x - 1.3, x + 1.3, low, high, z - 7.4, z + 7.4, frame);
  const screen = led(b, {
    w: 14, h: high - low - 0.8, px: 24, hold: 7,
    pages: [
      show({ bg: ['#131c4a', '#070a1e'], art: 'eiffel', ink: '#ffc24a', head: ['PARIS'], sub: 'LAS VEGAS', color: '#ffd98a', font: SERIF, move: 'sparkle', change: 'iris' }),
      show({ bg: ['#8c1626', '#2a060c'], art: 'eiffel', ink: '#ffe0b0', head: ['EIFFEL TOWER', 'VIEWING DECK'], move: 'rays', change: 'wipe' }),
      show({ bg: ['#123c6a', '#081426'], art: 'plate', head: ['DINE BY', 'THE WINDOW'], sub: 'EIFFEL TOWER RESTAURANT', font: SERIF, move: 'drift', change: 'push' }),
    ],
  });
  for (const s of [-1, 1]) screen.face(x + s * 1.38, (low + high) / 2, z, (s * Math.PI) / 2);
  mesh(b, new THREE.CylinderGeometry(2, 2.7, low, 16), stone, x, low / 2, z);
  b.collider(x - 2.6, x + 2.6, z - 2.6, z + 2.6, 0, low, true);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    glow.point(x + Math.cos(a) * r * 1.02, centre - 1, z + Math.sin(a) * r * 1.02, new THREE.Color(0xffc24a));
  }
}
