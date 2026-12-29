// The Thomas & Mack Center and the Cox Pavilion at UNLV, at true size on the map's footprints (`?district=heroArena`): a grey bowl with a red ring
// round it, the glass front with the arena's name under a white truss, and the two flights of stairs up to the doors. Heights are from photographs.
import * as THREE from 'three';
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import '../world/frontageCatalogs.ts';
import { Pile, board, footprintColliders, glowing, merge, roof, solid, words, type Pt } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { plazaFloor } from './plazaFloor.ts';

const ID = 'hero-arena';
const BOUNDS = { minX: 2470, maxX: 2700, minZ: 1030, maxZ: 1235 };

/** way/27146787 and way/27146829. */
const BOWL: Pt[] = [[2494.7, 1123.8], [2491.6, 1112.3], [2496.2, 1111], [2495.7, 1097.8], [2498.1, 1086.1], [2507.9, 1068.5], [2511.4, 1064.8], [2517.4, 1058.3], [2525.6, 1052.7], [2538.8, 1046.9], [2552.2, 1044.9], [2565.7, 1046.8], [2579.2, 1052.3], [2586.2, 1057.6], [2603.7, 1073.5], [2610.1, 1079.3], [2618.5, 1091.1], [2621.7, 1102.4], [2622.2, 1117.6], [2620.4, 1126.7], [2615, 1138.6], [2595.5, 1160.2], [2585.1, 1165.8], [2574.3, 1169.4], [2562.8, 1169.9], [2562.3, 1174.5], [2551.7, 1173.4], [2544.1, 1170.8], [2535.3, 1166.4], [2529.1, 1162.1], [2527.2, 1164], [2521, 1158.2], [2512.4, 1150.3], [2506.8, 1145.2], [2508.1, 1143.3], [2501.2, 1135.8]];
const COX: Pt[] = [[2602.3, 1184.8], [2607.8, 1178.4], [2602.2, 1173.7], [2594.9, 1167.4], [2596.2, 1164.7], [2596, 1163.3], [2595.5, 1160.2], [2615, 1138.6], [2629.2, 1150.3], [2633.8, 1154.2], [2642.7, 1143.6], [2681, 1177.9], [2642.8, 1220.8]];
const MID: Pt = [2556.5, 1108];

const CONCRETE = 0xa8a59e;
const PANEL = 0xb5b3ae;
const RED = '#c8102e';
const SERIF = "700 #px Georgia, 'Times New Roman', serif";

/** A front: `mid` is the middle of the wall on the ground, u runs along it to the right as Lou faces it, n points out at him. */
function front(mid: Pt, ux: number, uz: number, y0: number) {
  const yaw = Math.atan2(-uz, ux);
  const at = (u: number, y: number, n: number): THREE.Vector3 => new THREE.Vector3(mid[0] + ux * u - uz * n, y0 + y, mid[1] + uz * u + ux * n);
  const box = (p: Pile, u: number, y: number, n: number, w: number, h: number, d: number, rz = 0): void => {
    const c = at(u, y + h / 2, n);
    p.add(new THREE.BoxGeometry(w, h, d), c.x, c.y, c.z, 0, yaw, rz);
  };
  const art = (b: DistrictBuilder, u: number, y: number, n: number, w: number, h: number, px: number, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void, night: number, cut = false): void => {
    const c = at(u, y + h / 2, n);
    board(b, w, h, c.x, c.y, c.z, yaw, px, paint, night, cut);
  };
  /** Its corners on the ground, for a solid. */
  const ring = (u0: number, u1: number, n0: number, n1: number): Pt[] => ([[u0, n0], [u1, n0], [u1, n1], [u0, n1]] as const).map(([u, n]): Pt => [at(u, 0, n).x, at(u, 0, n).z]);
  return { yaw, at, box, art, ring };
}

/** A footprint standing up from y0 to y1, closed at both ends. */
function block(p: Pile, ring: ReadonlyArray<Pt>, y0: number, y1: number, grow = 0): void {
  const by = 1 + grow / 60;
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(MID[0] + (x - MID[0]) * by, -MID[1] - (z - MID[1]) * by))), { depth: y1 - y0, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  p.add(g, 0, y0, 0);
}

const circle = (r: number, n = 56): Pt[] => Array.from({ length: n }, (_, i): Pt => [MID[0] + Math.cos((i / n) * Math.PI * 2) * r, MID[1] + Math.sin((i / n) * Math.PI * 2) * r]);

/** Glass doors with the lights on behind them. */
const doors = (count: number) => (c: CanvasRenderingContext2D, w: number, h: number): void => {
  c.fillStyle = '#d9d6cc';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < count; i++) {
    const [x, dw] = [(w * (i + 0.06)) / count, (w * 0.88) / count];
    const lit = c.createLinearGradient(0, 0, 0, h);
    lit.addColorStop(0, '#ffe3ac');
    lit.addColorStop(0.45, '#8f7448');
    lit.addColorStop(1, '#2c2a2c');
    c.fillStyle = lit;
    c.fillRect(x, h * 0.05, dw, h * 0.93);
    c.fillStyle = '#d9d6cc';
    c.fillRect(x, h * 0.36, dw, h * 0.03);
    c.fillRect(x + dw * 0.48, h * 0.36, dw * 0.04, h * 0.64);
    c.fillStyle = '#4a4c50';
    for (const s of [0.4, 0.56]) c.fillRect(x + dw * s, h * 0.62, dw * 0.035, h * 0.14);
  }
};

/** The big glass wall: pale panels in a white grid, a dark window up the middle. */
function glassWall(c: CanvasRenderingContext2D, w: number, h: number): void {
  c.fillStyle = '#eef1f2';
  c.fillRect(0, 0, w, h);
  for (let r = 0; r < 10; r++) for (let i = 0; i < 12; i++) {
    const mid = i >= 4 && i < 8 && r > 4;
    c.fillStyle = mid ? ['#31454f', '#3b525c', '#2a3b45'][(i + r * 2) % 3] : ['#c3ced3', '#b9c6cc', '#cbd5d9'][(i * 5 + r * 3) % 3];
    c.fillRect((w * (i + 0.06)) / 12, (h * (r + 0.05)) / 10, (w * 0.88) / 12, (h * 0.9) / 10);
  }
}

function name(c: CanvasRenderingContext2D, w: number, h: number): void {
  c.clearRect(0, 0, w, h);
  words(c, 'Thomas', w * 0.17, h * 0.55, w * 0.33, h * 0.86, SERIF, RED);
  words(c, '&', w * 0.395, h * 0.52, w * 0.12, h, SERIF, '#17181b');
  words(c, 'Mack Center', w * 0.725, h * 0.55, w * 0.54, h * 0.86, SERIF, RED);
}

function screen(c: CanvasRenderingContext2D, w: number, h: number): void {
  c.fillStyle = '#0c0e14';
  c.fillRect(0, 0, w, h);
  words(c, 'TONIGHT', w / 2, h * 0.26, w * 0.8, h * 0.2, '700 #px Arial, sans-serif', '#ffffff');
  words(c, 'RODEO', w / 2, h * 0.62, w * 0.86, h * 0.44, '900 #px Arial, sans-serif', '#ffb52e');
}

/** The top of the stairs, and how far they run out. */
const LANDING = 6;
const STEPS = 14;
const DEEP = 1.25;
const OUT = 4.5;
const stepTop = (n: number): number => (n < OUT ? LANDING : LANDING * (1 - (Math.floor((n - OUT) / DEEP) + 1) / STEPS));

function* bowl(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const f = front([2517, 1154.6], 0.7353, 0.6777, y0);
  const concrete = new Pile();
  const panel = new Pile();
  const red = new Pile();
  const white = new Pile();
  // the outer ring, and the drum over it on its columns
  block(concrete, BOWL, y0, y0 + 11);
  block(red, BOWL, y0 + 2.7, y0 + 3.5, 0.2);
  block(red, circle(52), y0 + 11, y0 + 16);
  block(panel, circle(57), y0 + 16, y0 + 24);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    white.add(new THREE.CylinderGeometry(0.65, 0.65, 5, 10), MID[0] + Math.cos(a) * 55.2, y0 + 13.5, MID[1] + Math.sin(a) * 55.2);
  }
  for (let i = 0; i < 56; i++) {
    const a = ((i + 0.5) / 56) * Math.PI * 2; // the ribs of its metal wall
    panel.add(new THREE.BoxGeometry(0.22, 8.2, 0.5), MID[0] + Math.cos(a) * 57, y0 + 20.1, MID[1] + Math.sin(a) * 57, 0, -a);
  }
  roof(b, BOWL, y0 + 11.04, solid(b, 0x9d9a93, 0.95));
  const dome = new Pile();
  dome.add(new THREE.LatheGeometry(([[0, 29], [20, 28.5], [40, 26.8], [57.5, 24.6], [57.5, 24]] as const).map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 56), MID[0], y0, MID[1]);
  dome.mesh(b, solid(b, 0xd9d7d0, 0.8), true);
  footprintColliders(b, BOWL, y0, y0 + 11, 3);
  footprintColliders(b, circle(57, 24), y0 + 11, y0 + 26, 8);
  yield 'bowl';

  // the front: grey wings, the glass between them, the band the name stands on
  f.box(panel, 0, 11, -7.5, 57, 12, 11);
  f.box(panel, 0, 6, -4, 28, 24, 8.6);
  f.box(concrete, 0, 17.3, -1.2, 44, 6, 3.6);
  f.art(b, 0, 11, 0.36, 28, 19, 9, glassWall, 0.3);
  f.art(b, 0, 17.7, 0.68, 42.5, 5.2, 12, name, 1.2, true);
  f.art(b, 0, 24.2, 0.44, 14.5, 5, 12, (c, w, h) => (c.clearRect(0, 0, w, h), words(c, 'UNLV', w / 2, h * 0.54, w * 0.98, h * 1.05, SERIF, RED)), 1.2, true);
  for (const s of [-1, 1]) f.art(b, s * 21.4, 11.9, -1.9, 9, 5, 16, screen, 1.1);
  footprintColliders(b, f.ring(-28.5, 28.5, -13, -2), y0 + 11, y0 + 23, 3);
  footprintColliders(b, f.ring(-14, 14, -8.3, 0.3), y0, y0 + 30, 2);
  yield 'front';

  // the white truss: three chords bent over the front, and the webs between them
  const arc = (u: number, up: number, n: number): THREE.Vector3 => f.at(u, 23.4 + 7.4 * (1 - (u / 30) ** 2) + up, n);
  const N = 18;
  for (let i = 0; i < N; i++) {
    const [u, v] = [-30 + (60 * i) / N, -30 + (60 * (i + 1)) / N];
    const m = (u + v) / 2;
    for (const [up, n] of [[0, 1.4], [0, 4.4], [2.7, 2.9]]) white.bar(arc(u, up, n), arc(v, up, n), 0.24, 6);
    for (const n of [1.4, 4.4]) {
      white.bar(arc(u, 0, n), arc(m, 2.7, 2.9), 0.11);
      white.bar(arc(m, 2.7, 2.9), arc(v, 0, n), 0.11);
    }
    white.bar(arc(u, 0, 1.4), arc(u, 0, 4.4), 0.11);
  }
  for (const s of [-1, 1]) {
    for (const n of [1.4, 4.4]) white.bar(f.at(s * 28.3, 11, -0.6), arc(s * 30, 0, n), 0.34, 8);
    white.bar(f.at(s * 28.3, 11, -0.6), arc(s * 24, 0, 1.4), 0.24, 6);
  }
  // the thin curved roof over the doors, lit from below
  const under = new Pile();
  for (let i = 0; i < 12; i++) {
    const y = (u: number): number => 11.6 + 2.2 * (1 - (u / 19) ** 2);
    const [u, v] = [-19 + (38 * i) / 12, -19 + (38 * (i + 1)) / 12];
    const [len, tilt] = [Math.hypot(v - u, y(v) - y(u)) + 0.05, Math.atan2(y(v) - y(u), v - u)];
    f.box(white, (u + v) / 2, (y(u) + y(v)) / 2, 4.4, len, 0.3, 8, tilt);
    f.box(under, (u + v) / 2, (y(u) + y(v)) / 2 - 0.08, 4.4, len, 0.06, 7.6, tilt);
  }
  for (const s of [-1, 1]) for (const u of [8, 17]) white.bar(f.at(s * u, LANDING, 4), f.at(s * u, 13.5 - (u > 10 ? 1.7 : 0.3), 6.5), 0.16, 6);
  under.mesh(b, glowing(b, 0xcfc4ad, 0xffcf87, 0.3, 0.05));
  yield 'truss';

  // the landing, two flights of stairs, and the box office on the ground between them
  const stairs = new Pile();
  f.box(stairs, 0, 0, OUT / 2, 38, LANDING, OUT);
  f.art(b, 0, LANDING, 0.34, 26, 5, 18, doors(9), 0.45);
  for (const s of [-1, 1]) {
    for (let i = 0; i < STEPS - 1; i++) f.box(stairs, s * 11.9, 0, OUT + DEEP * (i + 0.5), 14.2, stepTop(OUT + DEEP * i), DEEP);
    for (const u of [4.8, 9.5, 14.2, 19]) {
      const [top, end] = [f.at(s * u, LANDING + 1, OUT), f.at(s * u, 1, OUT + DEEP * STEPS)];
      white.bar(top, end, 0.05, 5);
      for (let k = 0; k <= 6; k++) {
        const p = top.clone().lerp(end, k / 6);
        white.bar(p, p.clone().setY(p.y - 1.1), 0.04, 4);
      }
    }
  }
  f.art(b, 0, 0.05, OUT + 0.03, 8.4, 3.9, 22, doors(4), 0.45);
  f.art(b, 0, 4.2, OUT + 0.06, 8.4, 1.3, 26, (c, w, h) => {
    c.fillStyle = RED;
    c.fillRect(0, 0, w, h);
    words(c, 'BOX OFFICE', w / 2, h * 0.54, w * 0.9, h * 0.72, '900 #px Arial, sans-serif', '#ffffff');
  }, 1.2);
  stairs.mesh(b, solid(b, 0xbdb9af, 0.9));
  // the stairs are at 43 degrees: solid in squares a stride wide, each as high as the step in its middle
  const S = 1.4;
  const ring = f.ring(-19, 19, 0, OUT + DEEP * STEPS);
  const [x0, x1, z0, z1] = [Math.min(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[0])), Math.min(...ring.map((p) => p[1])), Math.max(...ring.map((p) => p[1]))];
  const o = f.at(0, 0, 0);
  for (let z = z0; z < z1; z += S) for (let x = x0; x < x1; x += S) {
    const [dx, dz] = [x + S / 2 - o.x, z + S / 2 - o.z];
    const [u, n] = [dx * 0.7353 + dz * 0.6777, -dx * 0.6777 + dz * 0.7353];
    if (n < 0 || Math.abs(u) > 19 || (n > OUT && Math.abs(u) < 4.8)) continue;
    const top = stepTop(n);
    if (top > 0.1) b.collider(x, x + S, z, z + S, y0, y0 + top);
  }
  // the walk from the roundabout's curb to the doors, as wide as the stairs and a little more
  plazaFloor(b, f.ring(-23, 23, 0, OUT + 27), { base: '#b3ada1', joint: '#837d72', along: [0.7353, 0.6777], pattern: 'band' }, y0);
  const till = f.at(0, 0, OUT + 1.6);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(till.x, y0, till.z), radius: 2.8, label: 'Thomas & Mack Center', hint: 'the box office', catalog: 'thomas-mack' });
  // the tickets banner on the ring to the right of the stairs
  board(b, 9.4, 5.4, 2539.55, y0 + 6.6, 1168.95, -0.46, 14, (c, w, h) => {
    c.fillStyle = '#17181b';
    c.fillRect(0, 0, w, h);
    words(c, 'TICKETS', w / 2, h * 0.34, w * 0.9, h * 0.5, '900 #px Arial, sans-serif', '#ffffff');
    words(c, '▼ BOX OFFICE ▼', w / 2, h * 0.74, w * 0.9, h * 0.24, '700 #px Arial, sans-serif', '#ff4a5c');
  }, 0.8);
  concrete.mesh(b, solid(b, CONCRETE, 0.9), true);
  panel.mesh(b, solid(b, PANEL, 0.6, 0.15), true);
  white.mesh(b, solid(b, 0xf0f0ec, 0.5));
  red.mesh(b, glowing(b, 0xb5172f, 0xb5172f, 0.45, 0.05));
  const lamp = f.at(0, 9, 22);
  b.light(0xffe6c2, 60, 70, lamp.x, lamp.y, lamp.z, 0);
  yield 'stairs';
}

/** The Cox Pavilion: tan walls under one long curved roof. */
function* pavilion(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const f = front([2622.55, 1202.8], 0.7474, 0.6643, y0);
  const tan = new Pile();
  const lid = new Pile();
  block(tan, COX, y0, y0 + 9);
  roof(b, COX, y0 + 9.04, solid(b, 0xa89a84, 0.95));
  const bow = (w: number, y: number, rise: number): THREE.Vector2[] => Array.from({ length: 17 }, (_, i) => new THREE.Vector2(-w + (w * i) / 8, y + rise * (1 - (i / 8 - 1) ** 2)));
  const o = f.at(0, 0, 0);
  const hall = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-27, 0), ...bow(27, 12, 5), new THREE.Vector2(27, 0)]), { depth: 56, bevelEnabled: false });
  hall.translate(0, 0, -56);
  tan.add(hall, o.x, o.y, o.z, 0, f.yaw);
  const top = new THREE.ExtrudeGeometry(new THREE.Shape([...bow(27.8, 12.1, 5), ...bow(27.8, 12.9, 5).reverse()]), { depth: 58.6, bevelEnabled: false });
  top.translate(0, 0, -57);
  lid.add(top, o.x, o.y, o.z, 0, f.yaw);
  for (let i = 0; i < 9; i++) {
    const u = -24 + i * 6; // the pale windows under the roof, and the joints of the wall
    f.art(b, u, 10.6, 0.05, 5.2, 1.5, 6, (c, w, h) => {
      c.fillStyle = '#efe6cf';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#b9ab8c';
      for (let k = 1; k < 5; k++) c.fillRect((w * k) / 5, 0, 1, h);
    }, 0.6);
    f.box(tan, u + 3, 0, 0.06, 0.25, 10.4, 0.24);
  }
  f.art(b, 6, 4.4, 0.24, 30, 4, 12, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    [...'UNLV'].forEach((l, i) => words(c, l, w * (0.1 + i * 0.27), h * 0.54, w * 0.2, h * 1.05, SERIF, RED));
  }, 1.1, true);
  f.art(b, 0, 13, 0.16, 15, 2.4, 20, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    words(c, 'COX', w * 0.2, h * 0.54, w * 0.38, h * 0.95, '900 #px "Arial Black", Arial, sans-serif', '#1a6fb5');
    words(c, 'Pavilion', w * 0.7, h * 0.54, w * 0.56, h * 0.9, '700 #px "Trebuchet MS", Arial, sans-serif', '#ffffff');
  }, 1.2, true);
  tan.mesh(b, solid(b, 0xb79f7d, 0.9), true);
  lid.mesh(b, solid(b, 0x8d7a61, 0.7), true);
  footprintColliders(b, COX, y0, y0 + 12, 3);
  const lamp = f.at(0, 7, 16);
  b.light(0xffd9a0, 80, 50, lamp.x, lamp.y, lamp.z, 0);
  yield 'pavilion';
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(2517, 1154);
  b.zone('Thomas & Mack Center', 2485, 2600, 1040, 1185);
  b.zone('Cox Pavilion', 2600, 2690, 1138, 1228);
  b.building(MID[0], MID[1], 122, 122, '#d9d7d0', 'Thomas & Mack Center');
  yield* bowl(b, y0);
  yield* pavilion(b, y0);
  yield* merge(b);
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID];
  await ensureTerrain(BOUNDS);
  registry.add({ id: ID, bounds: BOUNDS, origin: { x: 0, z: 0 }, version: 1, estimate: { vertices: 24000, geometryMB: 2, canvasMB: 6 }, build });
  return [ID];
}
