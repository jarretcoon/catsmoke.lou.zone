// Hilton Grand Vacations Club on the Boulevard, after photographs: two peach towers of small dark windows between tall piers, their top floors dark strips
// over a row of floodlights, blank ends with lanterns and the red oval; in the corner between them the lobby under a round lit roof that covers the drive;
// in front of it gravel, red rocks and palms, a low hedge to the sidewalk and the sign by the drive. Numbers: heroNorthTowersPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { sideCatalog } from '../world/sideShopCatalogs.ts';
import { Garden } from './heroChapelGarden.ts';
import { Frame, Kit, arc, box, hangCell, local, plate, solid, solidRing, urn } from './heroChapelKit.ts';
import { on } from './heroChapelsPlan.ts';
import type { Front, P } from './heroChapelsPlan.ts';
import type { P2 } from './heroFaces.ts';
import * as A from './heroNorthArt.ts';
import { around, belt, boulder, gravel, pathLight, skinWall } from './heroNorthKit.ts';
import * as T from './heroNorthTowersPlan.ts';
import { Skin, roof } from './heroNynyKit.ts';
import type { Flood, RGB } from './heroNynyKit.ts';
import { std } from './heroParisKit.ts';
import { DATE, FAN, HEDGE, plant } from './plantingKit.ts';
import { bent, hang, letterFace, placed, solidShape, solidWords } from './signLetters.ts';
import { standers } from './standers.ts';

const ME = T.NORTH_TOWERS.hilton;
const PEACH = '#d9ab87';
const CREAM = 0xf0dcbc;
const STONE = 0xc9a283;
const BROWN = 0x9c745a;
const MINT = 0xc3d2c2;
/** A bay of three windows between two piers. */
const BAY = 3.15;
const PIER = BAY * 3;

/** Gold light thrown up a wall from `y0`, gone `tall` metres higher. */
const upward = (...feet: readonly (readonly [number, number, number])[]): Flood => (y): RGB => {
  let s = 0.05;
  for (const [y0, tall, k] of feet) if (y >= y0 - 0.1) s += k * Math.max(0, 1 - (y - y0) / tall) ** 1.6;
  return [s, s * 0.78, s * 0.42];
};

interface Wing {
  readonly ring: readonly P[];
  readonly u0: number;
  readonly u1: number;
  readonly back: number;
  readonly foot: number;
  readonly crown: number;
  readonly top: number;
  readonly ends: number;
}
interface End {
  readonly ring: readonly P[];
  readonly top: number;
}

export function* hiltonTowers(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const lit = '#ffcf8a';
  const foot = new Skin({ wall: '#a87f66', glass: '#2b2725', trim: '#c69b7c', pattern: 'piers', bayW: BAY, floorH: 3.05, lit: 0.36, light: lit });
  const rooms = new Skin({ wall: PEACH, glass: '#33383b', trim: '#c99c7b', pattern: 'punched', bayW: BAY, floorH: 3.05, lit: 0.24, light: lit });
  const strips = new Skin({ wall: '#7d6452', glass: '#17191d', trim: '#2b2c31', pattern: 'fins', bayW: BAY, floorH: 3.05, lit: 0.1, light: lit });
  const top = std(b, { color: 0xb9a48f, roughness: 0.95 });
  const slot = k.art.cell(28, 150, A.slot);

  const wing = (f: Front, w: Wing, ends: readonly End[]): void => {
    const F = Frame.of(f, ME.origin);
    const glow = upward([w.foot, 34, 0.85], [w.crown, 16, 1.5]);
    // ---- the rooms between the two end blocks, a hand's breadth behind them
    const [front, back] = [-0.6, w.back + 0.6];
    const faces = [[w.u0, front, w.u1, front], [w.u1, back, w.u0, back]] as const;
    for (const [a, v, c, q] of faces) {
      skinWall(foot, F, a, v, c, q, 0, w.foot, { flood: upward([0, 9, 0.35]) });
      skinWall(rooms, F, a, v, c, q, w.foot, w.crown, { flood: glow, base: w.foot });
      skinWall(strips, F, a, v, c, q, w.crown, w.top - 1.4, { flood: glow, base: w.crown });
      skinWall(rooms, F, a, v, c, q, w.top - 1.4, w.top, { flood: () => [0.9, 0.7, 0.38], plain: true });
      const out = v === front ? 0.55 : -0.55;
      const [m, n] = [Math.min(a, c), Math.max(a, c)];
      const count = Math.round((n - m) / PIER);
      for (let i = 0; i <= count; i++) {
        const u = m + 0.65 + ((n - m - 1.3) * i) / count;
        pier(rooms, F, u, v, out, w.foot, w.top + 0.9, glow);
        // the bracket under the lights, at the foot of the dark strips
        const B = v === front ? F.at(u, v) : F.at(u, v, Math.PI);
        for (const y of [w.foot, w.crown]) {
          box(k.plain, B, -0.75, 0.75, y - 0.9, y + 0.1, 0.5, 1.05, CREAM);
          box(k.lamp, B, -0.45, 0.45, y + 0.1, y + 0.2, 0.62, 0.95, 0xffd98e);
        }
      }
      // the line of light along the roof's edge
      const E = v === front ? F.at((a + c) / 2, v) : F.at((a + c) / 2, v, Math.PI);
      box(k.lamp, E, -(n - m) / 2, (n - m) / 2, w.top + 0.02, w.top + 0.3, 0.05, 0.3, 0xffd488);
    }
    const body = [[w.u0, front], [w.u1, front], [w.u1, back], [w.u0, back]].map(([u, v]) => F.g(u, v));
    roof(b, body, w.top - 0.4, top);
    // ---- the blank end blocks with their lanterns
    for (const e of ends) {
      const ring = e.ring.map(([u, v]) => F.g(u, v));
      const bright = upward([w.foot, 46, 1.15], [e.top - 6.5, 7, 0.9]);
      around(foot, F, e.ring, 0, w.foot, { flood: upward([0, 12, 0.9]) }, (len) => len > 5);
      around(foot, F, e.ring, 0, w.foot, { flood: upward([0, 12, 0.9]), plain: true }, (len) => len <= 5);
      around(rooms, F, e.ring, w.foot, e.top, { flood: bright, plain: true });
      roof(b, ring, e.top - 0.4, top);
      e.ring.forEach(([u, v], i) => {
        const [p, q] = e.ring[(i + 1) % e.ring.length];
        const len = Math.hypot(p - u, q - v);
        // (a side along the rooms shows only over their roof)
        if (len < 5 || (Math.abs(p - u) < 0.01 && (u === w.u0 || u === w.u1))) return;
        const S = Frame.of({ ...f, x: F.g((u + p) / 2, (v + q) / 2)[0], z: F.g((u + p) / 2, (v + q) / 2)[1], yaw: f.yaw + Math.atan2(v - q, p - u) }, { x: 0, z: 0 });
        const n = Math.floor((len - 1.2) / 1.7);
        for (let j = 0; j < n; j++) hangCell(k.art, slot, S, (j - (n - 1) / 2) * 1.7, e.top - 6, 0.75, 4.4, 0.06);
        // flat ribs up the blank wall
        const ribs = Math.max(2, Math.round(len / 3.4));
        for (let j = 0; j < ribs; j++) {
          const at = ((j + 0.5) / ribs - 0.5) * (len - 1);
          for (const [a, d, c, t] of [[-0.7, 0.24, 0.7, 0.24], [0.7, 0.24, 0.7, 0], [-0.7, 0, -0.7, 0.24]]) skinWall(rooms, S, at + a, d, at + c, t, w.foot, e.top - 7.5, { flood: bright, plain: true });
        }
      });
      belt(k.lamp, ring, e.top - 0.95, e.top - 0.7, 0.24, 0xffd488);
      belt(k.stone, ring, e.top - 0.7, e.top, 0.45, CREAM);
    }
    // ---- a ledge over the foot, all the way round
    belt(k.plain, w.ring.map(([u, v]) => F.g(u, v)), w.foot - 1.1, w.foot - 0.3, 0.7, CREAM);
    solidRing(b, w.ring.map(([u, v]) => F.g(u, v)), 0, w.top);
  };

  const TW = T.TALL_WING;
  wing(T.TALL, TW, [
    { ring: [[29, 0], [36.85, 0], [36.85, -6.37], [41.55, -6.37], [41.55, TW.back], [29, TW.back]], top: TW.ends },
    { ring: [[-36.85, 0], [-27.7, 0], [-27.7, -23.17], [-36.85, -23.17]], top: TW.ends - 1.5 },
  ]);
  yield 'hilton tall wing';
  const LW = T.LONG_WING;
  wing(T.LONG, LW, [
    { ring: [[35, 0], [43.9, 0], [43.9, LW.back], [35, LW.back]], top: LW.ends + 2 },
    { ring: [[-43.9, 0], [-34.6, 0], [-34.6, -15.9], [-42.5, -15.9], [-42.5, -6.75], [-43.9, -6.75]], top: LW.ends },
  ]);
  yield 'hilton long wing';

  // ---- the red ovals: on the tall wing's end over the Boulevard, and on the long wing's south end
  const red = letterFace(b, { color: 0xc2241c, glow: 0xff2412, day: 0.1, night: 1.5 });
  const rim = std(b, { color: 0x5a1410, roughness: 0.6 });
  for (const [S, y, w, h] of [[Frame.of(T.TALL, ME.origin).turn(41.55, -12.6, 1), 104, 7.6, 6.2], [Frame.of(T.LONG, ME.origin).turn(-42.5, -11.3, 3), 75.6, 6.4, 5.2]] as const) {
    const [x, z] = S.g(0, 0.3);
    hang(b, placed(solidShape('hilton-oval', w, h, 0.35, (g, cw, ch) => A.oval(g, cw / 2, ch / 2, cw * 0.49, ch * 0.48, '#ffffff')), x, y, z, S.yaw), red, rim);
  }
  for (const s of [foot, rooms, strips]) {
    s.mesh(b);
    yield 'hilton walls';
  }
  yield* k.finish();
}

/** One pier standing off a wall: its face and its two sides. */
function pier(s: Skin, F: Frame, u: number, v: number, out: number, y0: number, y1: number, flood: Flood): void {
  const X = out > 0 ? F.at(u, v) : F.at(u, v, Math.PI);
  const [d, h] = [Math.abs(out), 0.62];
  skinWall(s, X, -h, d, h, d, y0, y1, { flood, plain: true });
  skinWall(s, X, h, d, h, 0, y0, y1, { flood, plain: true });
  skinWall(s, X, -h, 0, -h, d, y0, y1, { flood, plain: true });
}

export function* hiltonLobby(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const o = ME.origin;
  const F = Frame.of(T.LOBBY, o);
  const half = T.LOBBY.w / 2;

  // ---- the round house behind, and the lobby's piece between the wings
  const round = local(T.ROTUNDA, o);
  const drum = new Skin({ wall: '#cfa081', glass: '#2b2725', trim: '#c69b7c', pattern: 'punched', bayW: 4, floorH: 4.4, lit: 0.6, light: '#ffcf8a' });
  drum.prism(round, 0, 13.2, upward([0, 10, 0.4]));
  drum.mesh(b);
  belt(k.plain, round, 12.4, 13.8, 0.5, CREAM);
  roof(b, round, 13.2, std(b, { color: 0xb9a48f, roughness: 0.95 }));
  solidRing(b, round, 0, 13.2);
  const mid = local(T.LOBBY_RING, o);
  k.plain.prism(mid, 0, 11.4, STONE, false, 0xb9a48f);
  belt(k.plain, mid, 10.6, 11.7, 0.35, CREAM);
  solidRing(b, mid, 0, 11.4);

  // ---- the lobby's glass with its doors, stone piers on either side
  hangCell(k.art, k.art.cell(560, 226, A.lobbyGlass), F, 0, 0.02, 10.4, 4.1, 0.06);
  for (const s of [-1, 1]) box(k.plain, F, s * (half - 0.28) - 0.28, s * (half - 0.28) + 0.28, 0, 5.6, 0, 0.35, CREAM);
  box(k.plain, F, -half, half, 4.12, 4.5, 0, 0.3, CREAM);
  hangCell(k.art, k.art.cell(300, 44, A.hiltonLine), F, 0, 4.62, 6.6, 0.92, 0.12);
  // the doors in a bronze frame, an urn with a palm on either side
  for (const s of [-1, 1]) {
    box(k.metal, F, s * 1.16 - 0.1, s * 1.16 + 0.1, 0, 2.7, 0.04, 0.42, 0x8a6a3c);
    const [x, z] = F.g(s * 2.5, 0.95);
    urn(k.plain, x, z, 0.95, 0xb99878);
    b.collider(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, 0.95, false);
  }
  box(k.metal, F, -1.26, 1.26, 2.5, 2.8, 0.04, 0.42, 0x8a6a3c);
  yield 'hilton lobby';

  // ---- the roof over the drive: cream bands with a line of light under each, a lit ring in its ceiling, the diamond on its nose
  const R = T.PORTE;
  const side: P[] = [[-7.4, R.v0], [-R.half, 8.6]];
  const nose = arc(0, R.turn, R.half, R.reach - R.turn, Math.PI, 0, 26);
  const plan = [...side, ...nose, [R.half, 6.4], [7.2, R.v0]] as P[];
  const ring = plan.map(([u, v]) => F.g(u, v));
  const y = R.soffit;
  k.plain.flat(ring, y, false, 0xf6e6c6);
  belt(k.plain, ring, y, y + 0.55, 0.25, CREAM);
  belt(k.lamp, ring, y + 0.55, y + 0.66, 0.12, 0xffdc98);
  belt(k.plain, ring, y + 0.66, y + 1.3, 0.02, MINT);
  belt(k.lamp, ring, y + 1.3, y + 1.41, 0.12, 0xffdc98);
  belt(k.plain, ring, y + 1.41, y + 1.75, 0.3, CREAM);
  belt(k.plain, ring, y + 1.75, y + 2.6, 0.18, CREAM);
  k.plain.flat(ring, y + 2.3, true, 0xc8b8a2);
  // upright fins on the fascia, and a taller pier at the nose for the diamond
  nose.forEach(([u, v], i) => {
    if (i % 3 !== 1) return;
    const X = F.at(u, v, Math.atan2(u / R.half, (v - R.turn) / (R.reach - R.turn)));
    box(k.plain, X, -0.2, 0.2, y + 1.5, y + 3.05, 0.1, 0.45, CREAM);
  });
  const N = F.at(0, R.reach);
  box(k.plain, N, -1.5, 1.5, y - 0.15, y + 3.3, -0.4, 0.42, CREAM);
  hangCell(k.art, k.art.cell(190, 150, A.diamond), N, 0, y + 0.35, 3.4, 2.7, 0.5);
  const ink = letterFace(b, { color: 0x4a3526, glow: 0xffe0a4, day: 0, night: 0.9 });
  const edge = std(b, { color: 0x3b2a1e, roughness: 0.6 });
  // the name on either side of it, bent round the nose
  const [cx, cz] = F.g(0, R.turn);
  for (const s of [-1, 1]) hang(b, placed(bent(solidWords('Hilton Grand Vacations Club', "bold #px Georgia, 'Times New Roman', serif", 7, 0.5, 0.08, 0.02), R.half + 0.03), cx, y + 0.98, cz, F.yaw + s * 0.5), ink, edge);
  // the ceiling: a ring of light round a shallow dome, small lamps
  const at = F.g(0, R.turn);
  const circle = (r: number): P2[] => arc(at[0], at[1], r, r, 0, Math.PI * 2, 36);
  k.lamp.shelf(circle(6.6), circle(7.1), y - 0.03, false, 0xffe7b8);
  k.plain.shelf(circle(4.4), circle(6.4), y - 0.05, false, 0xd9c19a);
  k.lamp.shelf(circle(0.4), circle(1.5), y - 0.12, false, 0xfff0cc);
  for (let i = 0; i < 12; i++) {
    const [u, v] = [Math.cos(i * 0.5236) * 9.6, R.turn + Math.sin(i * 0.5236) * 9.6];
    box(k.lamp, F, u - 0.16, u + 0.16, y - 0.05, y - 0.02, v - 0.16, v + 0.16, 0xffe7b8);
  }
  for (const [u, v] of T.PORTE_POSTS) {
    const X = F.at(u, v);
    box(k.plain, X, -0.6, 0.6, 0, 0.9, -0.6, 0.6, BROWN);
    box(k.plain, X, -0.45, 0.45, 0.9, y, -0.45, 0.45, STONE, false);
    box(k.plain, X, -0.58, 0.58, y - 0.7, y - 0.35, -0.58, 0.58, CREAM);
    for (let q = 0; q < 4; q++) box(k.lamp, F.at(u, v, (q * Math.PI) / 2), -0.12, 0.12, 2.5, 3.1, 0.45, 0.58, 0xffdc98);
    solid(b, X, -0.6, 0.6, -0.6, 0.6, 0, y);
  }
  yield 'hilton porte-cochere';

  // ---- the preview centre in the foot of the long wing, under its own small roof
  const L = Frame.of(T.LONG, o);
  const V = T.PREVIEW;
  const C = L.at(V.u, 0);
  const roofed = ([[-V.half, -0.6], [-V.half, V.out - 1.2], [-V.half + 1.2, V.out], [V.half - 1.2, V.out], [V.half, V.out - 1.2], [V.half, -0.6]] as const).map(([u, v]) => C.g(u, v));
  k.plain.flat(roofed, V.y0, false, 0xf6e6c6);
  k.plain.flat(roofed, V.y1 - 0.2, true, 0xc8b8a2);
  belt(k.plain, roofed, V.y0, V.y0 + 0.5, 0.15, CREAM);
  belt(k.lamp, roofed, V.y0 + 0.5, V.y0 + 0.6, 0.08, 0xffdc98);
  belt(k.plain, roofed, V.y0 + 0.6, V.y1 - 0.35, 0.02, MINT);
  belt(k.plain, roofed, V.y1 - 0.35, V.y1, 0.22, CREAM);
  const [px, pz] = C.g(0, V.out + 0.03);
  hang(b, placed(solidWords('PREVIEW CENTER', "900 #px 'Arial Narrow', Arial, sans-serif", 5.4, 0.42, 0.08), px, V.y0 + 1.1, pz, C.yaw), ink, edge);
  for (const s of [-1, 1]) {
    const u = s * (V.half - 0.4);
    box(k.plain, C, u - 0.32, u + 0.32, 0, V.y0, V.out - 0.72, V.out - 0.08, STONE, false);
    solid(b, C, u - 0.32, u + 0.32, V.out - 0.72, V.out - 0.08, 0, V.y0);
    box(k.lamp, C, s * 1.9 - 0.18, s * 1.9 + 0.18, V.y0 - 0.06, V.y0 - 0.02, 1.4, 1.76, 0xffe7b8);
  }
  box(k.plain, C, -2.9, 2.9, 0, 3.7, -0.6, 0.02, BROWN);
  hangCell(k.art, k.art.cell(320, 200, A.previewDoor), C, 0, 0.02, 4.9, 3.05, 0.05);
  // cast stone suns between the windows of both feet
  const sun = k.art.cell(120, 60, A.sunrise);
  for (const [X, w] of [[L, T.LONG_WING], [Frame.of(T.TALL, o), T.TALL_WING]] as const) {
    const n = Math.round((w.u1 - w.u0) / PIER);
    for (let i = 0; i < n; i++) {
      const u = w.u0 + ((i + 0.5) * (w.u1 - w.u0)) / n;
      for (const s of [-1, 0, 1]) hangCell(k.art, sun, X, u + s * BAY * 0.96, 6.35, 2.3, 0.95, -0.54);
    }
  }
  yield 'hilton preview centre';
}

/** Where the gravel lies: from the wings' walls to the Boulevard's sidewalk, under the drive. */
const LAND: readonly P[] = [
  on(T.LONG, -43.9, -2), on(T.LONG, 43.9, -2), on(T.LOBBY, -3, -1), on(T.LOBBY, 3, -1), on(T.TALL, -36.8, -2), on(T.TALL, 30, -2), on(T.TALL, 36, 0.5), [1116, -2792],
  [1121.5, -2772], [1119.6, -2757.4], [1093.2, -2706.4], [1081.6, -2688.6], [1075.4, -2690],
];
/** The curb of the drive, inside and outside, a step off its asphalt. */
const INNER: readonly P[] = [[1103.6, -2784], [1078.4, -2776.6], [1072.4, -2773.6], [1070.1, -2770.6], [1070, -2766], [1070.4, -2761.4], [1074.9, -2748.6], [1081.2, -2739.8], [1084.6, -2738.6], [1092.4, -2739.4]];
const OUTER: readonly P[] = [[1102, -2791.6], [1076, -2784], [1067.6, -2781.4], [1062.8, -2778.2], [1061.6, -2773.8], [1061.3, -2769], [1062.2, -2760.4], [1067.4, -2744.8], [1075, -2733.4], [1082.8, -2730.6], [1092.6, -2731.6]];

export function* hiltonYard(b: DistrictBuilder, blocked: (x: number, z: number, r: number) => boolean): Generator<string> {
  const k = Kit.of(b, 'block');
  const o = ME.origin;
  gravel(b, LAND, o);
  // dark stamped paving from the drive to the doors, and before the preview centre
  const at = (p: P): P2 => [p[0] - o.x, p[1] - o.z];
  const walk = (ring: readonly P[], c: number): void => k.plain.flat(ring.map(at), 0.03, true, c);
  walk([on(T.LOBBY, -5.8, 0), on(T.LOBBY, 5.8, 0), on(T.LOBBY, 15.2, 7), on(T.LOBBY, 13.6, 12), on(T.LOBBY, 5, 14.6), on(T.LOBBY, -3, 14), on(T.LOBBY, -11, 16), on(T.LOBBY, -15, 11.4)], 0x8b7a6d);
  walk([on(T.LONG, 11.6, 0), on(T.LONG, 22.4, 0), on(T.LONG, 22.4, 10.4), on(T.LONG, 11.6, 8.6)], 0x8b7a6d);
  // the curbs: pale round the island, red along the doors' side
  const curb = (line: readonly P[], c: number): void => {
    const [near, far] = [line.map(at), line.map((p, i) => {
      const [q, r] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
      const l = Math.hypot(r[0] - q[0], r[1] - q[1]);
      return at([p[0] + ((q[1] - r[1]) / l) * 0.22, p[1] + ((r[0] - q[0]) / l) * 0.22]);
    })];
    const loop = [...near, ...far.reverse()];
    k.plain.prism(loop, 0, 0.13, c);
  };
  curb(INNER, 0xcfc4b4);
  curb(OUTER, 0xa8352a);
  yield 'hilton gravel';

  // ---- the sign by the drive: a tan board with a round head on a stone foot, the blue panel on both its faces
  const S = Frame.of({ ...T.HILTON_SIGN }, o);
  const w = T.HILTON_SIGN.w;
  box(k.stone, S, -w / 2 - 0.35, w / 2 + 0.35, 0, 0.95, -0.55, 0.55, 0xb08a70);
  box(k.plain, S, -w / 2 - 0.42, w / 2 + 0.42, 0.95, 1.08, -0.62, 0.62, CREAM);
  const head: P2[] = [[-w / 2, 1.08], [w / 2, 1.08], [w / 2, 3.9], ...arc(0, 3.9, w / 2, 0.85, 0, Math.PI, 18).slice(1, -1), [-w / 2, 3.9]];
  plate(k.plain, S, head, 0.36, 0xd3a988, 0.72);
  const board = k.art.cell(420, 250, A.hiltonBoard);
  for (const B of [S, S.at(0, 0, Math.PI)]) {
    hangCell(k.art, board, B, 0, 1.4, w - 0.7, 2.55, 0.38);
    box(k.lamp, B, -1.9, 1.9, 1.1, 1.17, 0.5, 0.6, 0xfff0cc);
  }
  solid(b, S, -w / 2 - 0.35, w / 2 + 0.35, -0.55, 0.55, 0, 4.6);

  // ---- rocks, sagos, blue agaves and mounds of flowers round the palms
  const g = new Garden();
  const isle: readonly P[] = [[1075.6, -2770.4], [1079.4, -2768.6], [1084.8, -2770.6], [1090.6, -2773.6], [1097.6, -2775.4], [1078.2, -2759.6], [1084.2, -2750.6], [1092.6, -2752.4], [1101.4, -2757.6], [1099.8, -2744.4]];
  isle.forEach(([x, z], i) => {
    const [px, pz] = at([x, z]);
    for (let j = 0; j < 3; j++) {
      const a = i * 1.9 + j * 2.1;
      const r = 0.42 + ((i * 7 + j * 3) % 5) * 0.11;
      const [rx, rz] = [px + Math.cos(a) * 1.7, pz + Math.sin(a) * 1.7];
      boulder(k.plain, rx, rz, r, i * 3 + j, [0x86503f, 0x94604c, 0x764535][j]);
      b.collider(rx - r * 0.7, rx + r * 0.7, rz - r * 0.7, rz + r * 0.7, 0, r * 0.8, false);
      if (j < 1 + (i % 2)) g.heap(px + Math.cos(a + 1) * 2.5, pz + Math.sin(a + 1) * 2.5, 0.42 + (j % 2) * 0.12, i * 5 + j, 7, j ? [0xf6c21e, 0xffd84a] : [0xe8481c, 0xf6a01e]);
    }
    if (i % 2 === 0) g.sago(px + Math.cos(i * 1.9 + 4) * 2.2, pz + Math.sin(i * 1.9 + 4) * 2.2, 1.15, i * 11 + 3, 0.3);
  });
  // flowers along both curbs
  const along = (line: readonly P[], step: number, off: number, seed: number): void => {
    let left = step / 2;
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (; left < l; left += step) {
        const t = left / l;
        const [x, z] = at([p[0] + (q[0] - p[0]) * t + ((p[1] - q[1]) / l) * off, p[1] + (q[1] - p[1]) * t + ((q[0] - p[0]) / l) * off]);
        g.heap(x, z, 0.36 + ((i + seed) % 3) * 0.06, Math.round(left * 3) + i * 7 + seed, 6, seed ? [0xf6c21e, 0xffe27a] : [0xf6a01e, 0xe8481c]);
      }
      left -= l;
    }
  };
  along(INNER, 3.4, 1.1, 0);
  along(OUTER.slice(0, 3), 3.2, -1.1, 4);
  along(OUTER.slice(6, 9), 3.2, -1.1, 4);
  const door = Frame.of(T.LOBBY, o);
  for (const s of [-1, 1]) g.sago(...door.g(s * 2.5, 0.95), 0.8, 90 + s, 1.05);
  g.plant(b);
  yield 'hilton rocks';

  // ---- low lamps along the drive and the walk
  for (const p of [[1083, -2773.4], [1093, -2776.6], [1073.4, -2756.6], [1078.6, -2746.6], [1112.6, -2755.6], [1105, -2741], [1097.4, -2726.4], [1090, -2711.8]] as readonly P[]) pathLight(b, k, ...at(p), 0.95, 0x3a3029);

  const f = (kind: number, x: number, z: number, s: number): number[] => [kind, x, z, s];
  const row = (kind: number, F: Front, v: number, s: number, ...us: number[]): number[] => us.flatMap((u) => [kind, ...on(F, u, v), s]);
  const way = Math.atan2(26.4, 51);
  const hedge = Array.from({ length: 25 }, (_, i) => 1.5 + i * 1.98).filter((d) => Math.abs(d - 44.6) > 1.4).flatMap((d) => f(HEDGE, 1118.6 - (d * 26.4) / 57.4, -2755.2 + (d * 51) / 57.4, way + Math.PI));
  yield* plant(b, [
    ...row(DATE, T.LONG, 5, 8.4, -35, -24, -13, -2), ...row(DATE, T.LONG, 5.6, 8.8, 27), ...row(DATE, T.TALL, 4.6, 8.6, -14, -2, 10), ...row(FAN, T.TALL, 2.6, 13, 24),
    ...f(DATE, 1077.6, -2771, 9.4), ...f(DATE, 1086.6, -2772.6, 10), ...f(FAN, 1082, -2769.2, 14.2), 
    ...f(FAN, 1076.6, -2762, 14.6), ...f(DATE, 1080.8, -2754.6, 9.8), ...f(FAN, 1086, -2749, 13.6), ...f(DATE, 1094, -2750.4, 10.2), ...f(FAN, 1096.2, -2755, 15.4),
    ...f(DATE, 1103, -2759.8, 9.6), ...f(FAN, 1098.4, -2742.6, 14.4), ...f(FAN, 1106.6, -2751.6, 13.4),
    ...f(FAN, 1084.6, -2703.6, 14), ...f(DATE, 1090.2, -2717, 9.2), ...f(FAN, 1094.6, -2724.4, 14.8), ...hedge,
  ], o, blocked);

  const { id, hint } = sideCatalog('motel', ME.zone);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(ME.door[0] - o.x, 0, ME.door[1] - o.z), radius: 2.8, label: ME.zone, hint, catalog: id });
  const D = Frame.of(T.LOBBY, o);
  for (const [u, v, y, much] of [[0, 14, 5, 5], [0, 3, 3.6, 3.5]] as const) {
    const [x, z] = D.g(u, v);
    b.light(0xffe0b4, much, 20, x, y, z, 0.1);
  }
  const [lx, lz] = at([1088, -2766]);
  b.light(0xffc67a, 5, 24, lx, 2.4, lz, 0);
  const stand = (u: number, v: number, yaw: number, pose: 'photo' | 'talk' | 'phone' | 'gawk') => ({ x: D.g(u, v)[0], y: 0, z: D.g(u, v)[1], yaw: D.yaw + yaw, pose });
  standers(b, 'lobby', [stand(-3.8, 7, 0.4, 'phone'), stand(3.3, 6.6, 1.5, 'talk'), stand(4.4, 6.8, -1.6, 'talk')]);
}
