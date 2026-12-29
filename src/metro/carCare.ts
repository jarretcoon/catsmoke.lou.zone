// The valley's car washes and repair shops, on their outlines (carCarePlan.ts). A wash is a tunnel to drive through: tall windows along it, a tower over the way in, foam, hanging
// cloths, brushes that turn when somebody is in it, water, and blowers at the end. A shop is a row of roll-up doors, one of them open: a bay with a lift, tools, tires, and a
// mechanic who takes the dents out and paints it another colour (carCareGame.ts has the rules).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Kit, Frame, box, hangCell as hangFoot, sheetOf, solid, wall } from '../districts/heroChapelKit.ts';
import { Faces } from '../districts/heroFaces.ts';
import { washed } from '../districts/heroLinqKit.ts';
import { HEAVY, SANS, fill, type } from '../districts/placeKit.ts';
import type { Paint } from '../districts/placeKit.ts';
import { standers } from '../districts/standers.ts';
import type { Stander } from '../districts/standers.ts';
import { fixers, washes, type FixSpot, type WashSpot } from '../world/carCareSpots.ts';
import { viewer } from '../world/builder.ts';
import { BAY, BUYS, LANE, TUNNEL, coatOf, doorsOf } from './carCarePlan.ts';
import type { CarePlace, Coat } from './carCarePlan.ts';

/** Heights: the wash's body and the way through it; a shop's walls and its doors. */
const [BODY, MOUTH, TOWER, WALLS, DOOR] = [5.4, 3.5, 7.6, 5.8, 3.7];
const SEEN_M = 170;
const TURNS_M = 80;
const [CONCRETE, WET, STEEL, DARK, YELLOW, WHITE] = [0xb9b4a8, 0x6f7678, 0xaab0b4, 0x24272a, 0xf2c21c, 0xf4f4f0];

/** Water and foam: streaks that run down. */
let _streaks: THREE.CanvasTexture | null = null;
function streaks(): THREE.CanvasTexture {
  if (_streaks) return _streaks;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 128, 128);
  let n = 5;
  const r = (): number => ((n = (n * 16807) % 2147483647) % 1000) / 1000;
  for (let i = 0; i < 120; i++) {
    const [x, y, l, a] = [r() * 128, r() * 128, 14 + r() * 34, 0.25 + r() * 0.6];
    g.fillStyle = `rgba(255,255,255,${a})`;
    for (const o of [0, -128]) g.fillRect(x, y + o, 1 + r() * 1.6, l);
  }
  _streaks = new THREE.CanvasTexture(c);
  _streaks.wrapS = _streaks.wrapT = THREE.RepeatWrapping;
  return _streaks;
}
/** A brush as shaggy as they are: two colours in a spiral, no strand as long as the next. */
function brush(r: number, h: number, a: number, c: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(r, r, h, 30, 11, false).toNonIndexed();
  const p = geo.getAttribute('position');
  const col = new Float32Array(p.count * 3);
  const [p1, p2] = [new THREE.Color(a), new THREE.Color(c)];
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const at = Math.atan2(z, x);
    const k = 0.86 + 0.16 * Math.sin(at * 15 + y * 7) * Math.sin(y * 23 + at * 3);
    p.setXYZ(i, x * k, y, z * k);
    const t = Math.sin(at * 3 + y * 3.2) > 0 ? p1 : p2;
    const lit = 0.72 + 0.4 * Math.abs(Math.sin(at * 15 + y * 7));
    col.set([t.r * lit, t.g * lit, t.b * lit], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}
/** Cloths side by side, hanging from the bar at y = 0. */
function cloths(wide: number, long: number, a: number, c: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const n = Math.floor(wide / 0.15);
  for (let i = 0; i < n; i++) {
    const g = new THREE.BoxGeometry(0.11, long * (0.9 + 0.1 * Math.sin(i * 2.7)), 0.025);
    g.translate(-wide / 2 + (i + 0.5) * (wide / n), -long / 2, [0.06, -0.05, 0.01][i % 3]);
    const col = new THREE.Color([a, c, 0xe8ecef, a, 0x4f8fe0, c][(i * 5) % 6]);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: g.getAttribute('position').count }, () => [col.r, col.g, col.b]).flat()), 3));
    parts.push(g);
  }
  return mergeGeometries(parts)!;
}

const words = (text: string, color: string, bg?: string): Paint => (g, w, h) => {
  if (bg) fill(g, bg, 0, 0, w, h);
  type(g, text, w / 2, h / 2, w * 0.94, h * 0.8, { color, font: HEAVY });
};
const menu: Paint = (g, w, h) => {
  fill(g, '#14233c', 0, 0, w, h);
  type(g, 'PICK YOUR WASH', w / 2, h * 0.1, w * 0.86, h * 0.1, { color: '#ffffff', font: HEAVY });
  for (const [i, [name, price, c]] of ([['THE WORKS', '$14', '#f2c21c'], ['SHINE', '$11', '#e8508c'], ['BASIC', '$8', '#3aa8e0'], ['CATS', 'NO', '#8a96a6']] as const).entries()) {
    const y = h * (0.21 + i * 0.195);
    fill(g, c, w * 0.07, y, w * 0.86, h * 0.165);
    type(g, name, w * 0.38, y + h * 0.083, w * 0.52, h * 0.1, { color: '#101418', font: HEAVY });
    type(g, price, w * 0.8, y + h * 0.083, w * 0.2, h * 0.11, { color: '#101418', font: HEAVY });
  }
};
/** A roll-up door: steel panels with a row of panes. */
const rollUp: Paint = (g, w, h, dark) => {
  fill(g, '#e4e2dc', 0, 0, w, h);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const y = (i * h) / n;
    const sun = g.createLinearGradient(0, y, 0, y + h / n);
    sun.addColorStop(0, '#f6f5f1');
    sun.addColorStop(0.85, '#d8d5cd');
    sun.addColorStop(1, '#8f8c84');
    g.fillStyle = sun;
    g.fillRect(0, y, w, h / n);
  }
  for (const row of [2, 3]) for (let i = 0; i < 4; i++) fill(g, dark ? '#f2d8a0' : row === 2 ? '#5d6d78' : '#46545e', w * (0.05 + i * 0.235), (row * h) / n + 5, w * 0.195, h / n - 11);
  fill(g, '#5a5852', 0, h - 4, w, 4);
};
/** The office: glass in dark bars with posters in it. */
const office: Paint = (g, w, h, dark) => {
  fill(g, '#26282b', 0, 0, w, h);
  for (let i = 0; i < 3; i++) {
    const x = (i * w) / 3 + 4;
    const lit = g.createLinearGradient(0, 0, 0, h);
    (dark ? [['#ffeccb', 0], ['#d9b27c', 1]] : [['#6e828e', 0], ['#38464f', 1]]).forEach(([c, at]) => lit.addColorStop(at as number, c as string));
    g.fillStyle = lit;
    g.fillRect(x, 5, w / 3 - 8, h - 10);
  }
  fill(g, '#c4202c', w * 0.05, h * 0.36, w * 0.21, h * 0.26);
  type(g, 'TIRES', w * 0.155, h * 0.44, w * 0.19, h * 0.09, { color: '#ffffff', font: HEAVY });
  type(g, '4 for 3', w * 0.155, h * 0.55, w * 0.19, h * 0.08, { color: '#ffe27a', font: HEAVY });
  fill(g, '#f4f1e6', w * 0.73, h * 0.34, w * 0.21, h * 0.26);
  type(g, 'SMOG', w * 0.835, h * 0.42, w * 0.19, h * 0.09, { color: '#1c3f94', font: HEAVY });
  type(g, 'CHECK', w * 0.835, h * 0.53, w * 0.19, h * 0.08, { color: '#1c3f94', font: HEAVY });
};

interface Moving { spot: WashSpot; upright: THREE.Mesh[]; over: THREE.Mesh; hung: THREE.Group[]; wet: THREE.Group; speed: number }

/** `ox`, `oz`: the middle of the block. */
export function* carCare(b: DistrictBuilder, places: readonly CarePlace[], ox: number, oz: number): Generator<string, void, void> {
  if (!places.length) return;
  const k = Kit.of(b, 'block');
  const glass = new Faces();
  const ground = new Faces();
  const moving: Moving[] = [];
  const bays: FixSpot[] = [];
  const people: Stander[] = [];
  const board = k.art.cell(300, 330, menu), door = k.art.cell(256, 236, rollUp), room = k.art.cell(360, 250, office), open = k.art.cell(200, 70, words('OPEN', '#ffffff', '#c4202c')), into = k.art.cell(300, 54, words('ENTER', '#ffffff', '#2f8f4a')), outOf = k.art.cell(300, 54, words('EXIT', '#ffffff', '#b8242e')), rules = k.art.cell(300, 54, words('NEUTRAL · HANDS OFF THE WHEEL', '#1c1c20', '#f2c21c'));

  for (const p of places) {
    const F = new Frame(p.x - ox, p.z - oz, p.yaw);
    const coat = coatOf(p.name, p.id);
    if (p.kind === 'wash') {
      moving.push(wash(b, k, glass, ground, F, p, coat, { board, into, outOf, rules }, ox, oz));
    } else {
      const u = shop(b, k, ground, F, p, coat, { door, room, open }, people);
      const [x, z] = F.g(u, -BAY.deep / 2 + 0.6);
      bays.push({ id: p.id, name: p.name, x: x + ox, z: z + oz, yaw: p.yaw, r: 2.6, buys: BUYS(p) });
    }
    yield 'car care';
  }
  yield* k.finish();
  if (ground.corners) ground.mesh(b, washed(b, { roughness: 0.96 }, 0.05), false);
  if (glass.corners) {
    const panes = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide }));
    glass.mesh(b, panes, false);
  }
  standers(b, 'mechanics', people);
  yield 'car care people';

  if (moving.length) {
    const list = moving.map((m) => m.spot);
    washes.add(list);
    b.res.onDispose(() => void washes.delete(list));
    b.every((t, dt) => {
      for (const m of moving) {
        const far = Math.hypot(m.spot.x - viewer.cat.x, m.spot.z - viewer.cat.z) - m.spot.half;
        for (const o of [...m.upright, m.over, ...m.hung]) o.visible = far < SEEN_M;
        m.wet.visible = m.spot.on;
        if (far > TURNS_M) continue;
        m.speed += ((m.spot.on ? 1 : 0) - m.speed) * Math.min(1, dt * 1.6);
        if (m.speed < 0.01) continue;
        m.upright.forEach((o, i) => (o.rotation.y += (i % 2 ? -1 : 1) * dt * 7.5 * m.speed));
        m.over.rotation.x += dt * 7.5 * m.speed;
        m.hung.forEach((o, i) => (o.rotation.x = Math.sin(t * 2.6 + i * Math.PI) * 0.42 * m.speed));
      }
      if (moving.some((m) => m.spot.on)) streaks().offset.y = (streaks().offset.y + dt * 1.7) % 1;
    });
  }
  if (bays.length) {
    fixers.add(bays);
    b.res.onDispose(() => void fixers.delete(bays));
  }
}

type Cell = ReturnType<Kit['art']['cell']>;
/** A picture with its middle at (u, y). */
const hangCell = (s: Kit['art'], c: Cell, F: Frame, u: number, y: number, w: number, h: number, v: number): void => hangFoot(s, c, F, u, y - h / 2, w, h, v);
const [ASPHALT, LINE] = [0x515356, 0xe9e6dc];
const PAD_Y = 0.045;
/** Asphalt from a front out, with lines along both sides of it and arrows the way cars go (1 in, -1 out). */
function pad(f: Faces, F: Frame, u0: number, u1: number, long: number, arrow: { at: number; way: 1 | -1 } | null, lines: readonly number[]): void {
  if (long < 2) return;
  sheetOf(f, F, [u0, PAD_Y, long], [u1, PAD_Y, long], [u1, PAD_Y, -0.05], [u0, PAD_Y, -0.05], ASPHALT);
  for (const u of lines) sheetOf(f, F, [u - 0.06, PAD_Y + 0.012, long - 0.3], [u + 0.06, PAD_Y + 0.012, long - 0.3], [u + 0.06, PAD_Y + 0.012, 0.6], [u - 0.06, PAD_Y + 0.012, 0.6], LINE);
  if (!arrow || long < 5) return;
  for (let v = 3.6; v < long - 1; v += 5) {
    const { at, way } = arrow;
    const p = (u: number, d: number): [number, number, number] => [at + u, PAD_Y + 0.014, v - way * d];
    const flat = (a: [number, number, number], b: [number, number, number], c: [number, number, number], d: [number, number, number]): void => (way > 0 ? sheetOf(f, F, a, b, c, d, LINE) : sheetOf(f, F, b, a, d, c, LINE));
    flat(p(-0.11, -1), p(0.11, -1), p(0.11, 0.2), p(-0.11, 0.2));
    flat(p(-0.42, 0.2), p(0.42, 0.2), p(0.01, 1.1), p(-0.01, 1.1));
  }
}

function wash(b: DistrictBuilder, k: Kit, glass: Faces, ground: Faces, F: Frame, p: CarePlace, coat: Coat, art: { board: Cell; into: Cell; outOf: Cell; rules: Cell }, ox: number, oz: number): Moving {
  const [U, L] = [p.wide / 2, p.deep];
  /** The tunnel's middle and half of what is open in it; its inner wall. */
  const [c, half] = [-U + TUNNEL / 2, TUNNEL / 2 - 0.35];
  const inner = c + TUNNEL / 2;
  const roomy = U - inner > 1.6;
  const { plain, metal, glow, lamp } = k;
  const [WALL, BAND, TRIM] = [coat.wall, coat.band, coat.trim];
  const floor = 0.05;
  pad(ground, F, c - LANE, c + LANE, p.before, { at: c, way: 1 }, [c - LANE + 0.25, c + LANE - 0.25]);
  const out = F.turn(0, -L, 2);
  pad(ground, out, -c - LANE, -c + LANE, p.behind, { at: -c, way: -1 }, [-c - LANE + 0.25, -c + LANE - 0.25]);

  // ---- the long side with its windows, and the other one
  const bays = Math.max(2, Math.round(L / 4.4));
  const step = L / bays;
  for (let i = 0; i < bays; i++) {
    const [v1, v0] = [-i * step, -(i + 1) * step];
    // piers between panes, sill and lintel: outside and inside
    if (!p.open) {
      box(plain, F, -U, -U + 0.35, 0, BODY, v0, v1, WALL, false);
      continue;
    }
    box(plain, F, -U, -U + 0.35, 0, 0.8, v0, v1, WALL, false);
    box(plain, F, -U, -U + 0.35, 3.5, BODY, v0, v1, WALL);
    box(plain, F, -U - 0.06, -U + 0.38, 0, BODY - 0.5, v1 - 0.32, v1 + (i ? 0.32 : 0), TRIM === 0xf4f4f0 ? BAND : WALL, false);
    wall(glass, F, -U + 0.17, v0, -U + 0.17, v1, 0.8, 3.5, 0xbfe0ee);
    for (const y of [0.8, 2.15, 3.46]) box(metal, F, -U + 0.13, -U + 0.21, y, y + 0.05, v0, v1, 0x30363a, false);
  }
  box(plain, F, -U - 0.06, -U + 0.38, 0, BODY - 0.5, -L, -L + 0.32, WALL, false);
  wall(plain, F, U, 0, U, -L, 0, BODY, WALL);
  box(plain, F, U - 0.02, U + 0.05, 0, 0.9, -L, 0, 0x8d8880, false);
  // the bands round the top
  for (const [y0, y1, col, out] of [[BODY - 0.95, BODY - 0.35, BAND, 0.09], [BODY - 0.35, BODY + 0.25, WALL, 0.05], [BODY - 1.08, BODY - 0.95, TRIM, 0.12]] as const) {
    box(plain, F, -U - out, -U, y0, y1, -L - out, out, col);
    box(plain, F, U, U + out, y0, y1, -L - out, out, col);
    box(plain, F, -U, U, y0, y1, 0, out, col);
    box(plain, F, -U, U, y0, y1, -L - out, -L, col);
  }
  sheetOf(plain, F, [-U, BODY, 0], [U, BODY, 0], [U, BODY, -L], [-U, BODY, -L], 0xcfcabd);
  for (let i = 0; i < Math.max(1, Math.floor(L / 14)); i++) box(metal, F, inner - 1.3, inner + 0.3, BODY, BODY + 1.0, -4 - i * 12 - 1.8, -4 - i * 12, 0xb8bcbc);

  // ---- both ends: a wall with the way through
  for (const [v, s] of [[0, 1], [-L, -1]] as const) {
    const G = s > 0 ? F : F.turn(0, -L, 2);
    const m = s > 0 ? c : -c;
    const V = 0.02;
    wall(plain, G, -U, V, m - half, V, 0, BODY, WALL);
    wall(plain, G, m + half, V, U, V, 0, BODY, WALL);
    wall(plain, G, m - half, V, m + half, V, MOUTH, BODY, WALL);
    // the frame of the way through in the house's colour, a line of light in it
    for (const q of [-1, 1]) {
      box(plain, G, m + q * (half + 0.2) - 0.22, m + q * (half + 0.2) + 0.22, 0, MOUTH + 0.42, -0.5, 0.34, BAND, false);
      box(s > 0 ? glow : lamp, G, m + q * (half + 0.2) - 0.04, m + q * (half + 0.2) + 0.04, 0.2, MOUTH + 0.2, 0.34, 0.37, s > 0 ? 0x7fd8ff : 0xffd98a, false);
      // a post that a bumper meets before the wall does
      box(metal, G, m + q * (half + 0.62) - 0.09, m + q * (half + 0.62) + 0.09, 0, 1.05, 0.55, 0.73, YELLOW, false);
    }
    box(plain, G, m - half - 0.42, m + half + 0.42, MOUTH, MOUTH + 0.42, -0.5, 0.34, BAND);
    hangCell(k.art, s > 0 ? art.into : art.outOf, G, m, MOUTH + 0.21, 1.9, 0.34, 0.36);
    // the other half: a window of the room with the pumps, or a door
    if (roomy) {
      const mid = s > 0 ? (inner + U) / 2 : -(inner + U) / 2;
      const w = Math.min(2.4, U - inner - 0.7);
      box(metal, G, mid - w / 2 - 0.06, mid + w / 2 + 0.06, 0.02, 2.5, 0.02, 0.07, 0x2c3034, false);
      box(plain, G, mid - w / 2, mid + w / 2, 0.06, 2.42, 0.07, 0.09, s > 0 ? 0x50626e : 0xc8c4ba, false);
      box(lamp, G, mid - 0.16, mid + 0.16, 2.75, 2.85, 0.03, 0.2, 0xffe2b0);
    }
    void v;
  }
  // ---- the tower over the way in, with the name on three sides
  const [t0, t1, tv] = [Math.max(-U - 0.12, c - half - 0.55), c + half + 0.55, 0.42];
  box(plain, F, t0, t1, MOUTH + 0.42, TOWER, -3.2, tv, BAND);
  box(plain, F, t0 - 0.14, t1 + 0.14, TOWER, TOWER + 0.24, -3.34, tv + 0.14, TRIM);
  box(glow, F, t0 - 0.02, t1 + 0.02, TOWER - 0.14, TOWER - 0.06, tv - 0.02, tv + 0.02, TRIM, false);
  const [one, two] = [p.name === 'Car Wash' ? 'CAR WASH' : p.name.replace(/\s*(express )?car ?wash$/i, '').trim() || p.name, 'CAR WASH'];
  const big = k.art.cell(400, 110, words(one.toUpperCase(), coat.ink)), low = k.art.cell(400, 70, words(two, coat.ink));
  const tw = t1 - t0 - 0.5;
  hangCell(k.art, big, F, (t0 + t1) / 2, one === 'CAR WASH' ? 5.95 : 6.45, tw, tw * 0.275, tv + 0.03);
  if (one !== 'CAR WASH') hangCell(k.art, low, F, (t0 + t1) / 2, 5.4, tw * 0.8, tw * 0.14, tv + 0.03);
  const G = F.turn(0, -L, 2);
  const [g0, g1] = [-t1, -t0];
  box(plain, G, g0, g1, MOUTH + 0.42, TOWER - 0.7, -1.6, tv, BAND);
  box(plain, G, g0 - 0.14, g1 + 0.14, TOWER - 0.7, TOWER - 0.46, -1.74, tv + 0.14, TRIM);
  hangCell(k.art, big, G, (g0 + g1) / 2, one === 'CAR WASH' ? 5.35 : 5.6, tw * 0.9, tw * 0.2475, tv + 0.03);
  if (one !== 'CAR WASH') hangCell(k.art, low, G, (g0 + g1) / 2, 4.65, tw * 0.66, tw * 0.1155, tv + 0.03);
  const side = F.turn(t0, 0, 3);
  hangCell(k.art, big, side, -1.45, 6.5, 3.1, 0.85, 0.03);
  const along = k.art.cell(420, 72, words('CAR WASH', coat.ink));
  if (L > 24) hangCell(k.art, along, F.turn(-U, 0, 3), -L * 0.6, BODY - 0.65, 3.3, 0.56, 0.11);

  // ---- in the tunnel: the wet floor with its track, the inner wall, the ceiling with its lamps
  sheetOf(metal, F, [c - half, floor, 0.4], [c + half, floor, 0.4], [c + half, floor, -L - 0.4], [c - half, floor, -L - 0.4], WET);
  for (const [u, w, col] of [[c - 0.98, 0.09, YELLOW], [c - 0.62, 0.09, YELLOW]] as const) box(metal, F, u - w / 2, u + w / 2, floor, floor + 0.07, -L + 0.6, -0.4, col, false);
  sheetOf(plain, F, [c - 0.92, floor + 0.012, -0.4], [c - 0.68, floor + 0.012, -0.4], [c - 0.68, floor + 0.012, -L + 0.6], [c - 0.92, floor + 0.012, -L + 0.6], DARK);
  sheetOf(plain, F, [c - 0.1, floor + 0.01, 0.3], [c + 0.1, floor + 0.01, 0.3], [c + 0.1, floor + 0.01, -L], [c - 0.1, floor + 0.01, -L], 0x4a5052);
  wall(plain, F, c + half, -L, c + half, 0, 0, MOUTH + 0.7, 0xe8eef0);
  box(plain, F, c + half - 0.03, c + half + 0.01, 0.9, 1.25, -L, 0, BAND, false);
  wall(plain, F, c - half + 0.0, 0, c - half + 0.0, -0.34, 0, MOUTH, WALL);
  sheetOf(plain, F, [c - half, MOUTH + 0.7, -L], [c + half, MOUTH + 0.7, -L], [c + half, MOUTH + 0.7, 0], [c - half, MOUTH + 0.7, 0], 0xb9c4c8);
  for (let v = -2.4; v > -L + 1.6; v -= 3.4) box(glow, F, c - 0.1, c + 0.1, MOUTH + 0.62, MOUTH + 0.68, v - 0.7, v + 0.7, 0xeaf6ff);
  // an arch of pipes, its light
  const arch = (v: number, col: number, light?: number): void => {
    for (const q of [-1, 1]) box(metal, F, c + q * (half - 0.16) - 0.07, c + q * (half - 0.16) + 0.07, floor, MOUTH - 0.05, v - 0.09, v + 0.09, col, false);
    box(metal, F, c - half + 0.09, c + half - 0.09, MOUTH - 0.2, MOUTH - 0.02, v - 0.09, v + 0.09, col);
    if (light !== undefined) {
      for (const q of [-1, 1]) box(glow, F, c + q * (half - 0.25) - 0.02, c + q * (half - 0.25) + 0.02, 0.5, MOUTH - 0.25, v + 0.05, v + 0.08, light, false);
      box(glow, F, c - half + 0.25, c + half - 0.25, MOUTH - 0.25, MOUTH - 0.21, v + 0.05, v + 0.08, light);
    }
  };
  const at = (f: number): number => -1.6 - f * (L - 3.6);
  arch(at(0.02), STEEL, 0x4fb8ff);
  arch(at(0.16), BAND, 0xff5ac8);
  arch(at(0.24), BAND, 0xffd23a);
  arch(at(0.76), STEEL, 0x5affc8);
  arch(at(0.98), STEEL);
  // the blowers: three black mouths on a yellow bar
  for (const [u, y, d] of [[c, MOUTH - 0.55, 0], [c - half + 0.45, 1.5, 1], [c + half - 0.45, 1.5, -1]] as const) {
    box(metal, F, u - (d ? 0.22 : 0.5), u + (d ? 0.22 : 0.5), y - (d ? 0.5 : 0.24), y + (d ? 0.5 : 0.24), at(0.92) - 0.35, at(0.92) + 0.35, YELLOW);
    if (d) box(plain, F, u + d * 0.22 - 0.02, u + d * 0.22 + 0.02, y - 0.4, y + 0.4, at(0.92) - 0.12, at(0.92) + 0.12, DARK, false);
    else box(plain, F, u - 0.42, u + 0.42, y - 0.27, y - 0.23, at(0.92) - 0.12, at(0.92) + 0.12, DARK);
  }
  // the board to choose from, and the light: green
  const bu = c + half + 1.5 < U + 2 ? c - half - 1.15 : c + half + 1.3;
  box(metal, F, bu - 0.05, bu + 0.05, 0, 1.0, 5.2, 5.3, DARK, false);
  box(plain, F, bu - 0.72, bu + 0.72, 0.95, 2.6, 5.16, 5.3, DARK);
  hangCell(k.art, art.board, F, bu, 1.78, 1.34, 1.52, 5.31);
  hangCell(k.art, art.rules, F, c, MOUTH + 0.74, 3.2, 0.36, tv + 0.035);
  box(metal, F, c + half - 0.42, c + half - 0.14, 2.5, 3.2, 0.35, 0.55, DARK);
  box(plain, F, c + half - 0.36, c + half - 0.2, 2.94, 3.1, 0.55, 0.57, 0x5a1414, false);
  box(glow, F, c + half - 0.36, c + half - 0.2, 2.6, 2.76, 0.55, 0.57, 0x3cff7a, false);

  // ---- what moves
  const paint = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  const set = (o: THREE.Object3D, u: number, y: number, v: number): void => {
    const [x, z] = F.g(u, v);
    o.position.set(x, y, z);
    o.rotation.order = 'YXZ';
    o.rotation.y = F.yaw;
    o.userData.dynamic = o.userData.soft = true;
    b.add(o);
  };
  const r = 0.62;
  const tall = b.res.geometry(brush(r, 2.35, coat.band, 0x2f6fd0));
  const spots: [number, number, number][] = [];
  const upright = ([[0.5, -1], [0.5, 1], [0.62, -1], [0.62, 1]] as const).map(([f, q]) => {
    const m = new THREE.Mesh(tall, paint);
    set(m, c + q * (half - 0.28), 1.3, at(f));
    spots.push([L / 2 + at(f), q * (half - 0.28), r]);
    return m;
  });
  const across = b.res.geometry(brush(0.5, TUNNEL - 1.1, coat.band, 0xe23a4a).rotateZ(Math.PI / 2));
  const over = new THREE.Mesh(across, paint);
  set(over, c, 2.72, at(0.69));
  box(metal, F, c - half + 0.02, c + half - 0.02, 2.69, 2.75, at(0.69) - 0.03, at(0.69) + 0.03, STEEL);
  const rag = b.res.geometry(cloths(TUNNEL - 1.2, 2.15, coat.band, 0x2f6fd0));
  const hung = [0.33, 0.39].map((f) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(rag, paint));
    set(g, c, MOUTH - 0.12, at(f));
    box(metal, F, c - half, c + half, MOUTH - 0.14, MOUTH - 0.06, at(f) - 0.04, at(f) + 0.04, STEEL);
    return g;
  });
  const wet = new THREE.Group();
  for (const [f, col, o] of [[0.02, 0xd8efff, 0.5], [0.16, 0xff9ae0, 0.7], [0.24, 0xffe27a, 0.7], [0.76, 0xe6f6ff, 0.6], [0.8, 0xe6f6ff, 0.5]] as const) {
    const m = new THREE.Mesh(b.res.geometry(new THREE.PlaneGeometry(TUNNEL - 1, MOUTH - 0.3)), b.res.material(new THREE.MeshBasicMaterial({ map: streaks(), color: col, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide })));
    m.position.set(0, (MOUTH - 0.3) / 2, at(f));
    wet.add(m);
  }
  set(wet, c, 0.05, 0);
  // what lies before the frame's own zero is at the front: the group stands on the front's line
  wet.visible = false;

  // ---- solid: the walls beside the tunnel and what is over it. The way through is open.
  const thin = Math.abs(Math.sin(2 * F.yaw)) < 0.12;
  if (thin) for (let i = 0; i < Math.ceil(L / 3); i++) {
    const [v0, v1] = [-Math.min(L, (i + 1) * 3), -i * 3];
    solid(b, F, -U, -U + 0.35, v0, v1, 0, BODY);
    solid(b, F, c + half, roomy ? U : Math.max(U, c + half + 0.3), v0, v1, 0, BODY);
  }
  solid(b, F, -U, U, -L, 0, MOUTH + 0.7, BODY + 0.25);
  const [mx, mz] = F.g(c, -L / 2);
  return { spot: { id: p.id, name: p.name, x: mx + ox, z: mz + oz, yaw: F.yaw, half: L / 2, wide: half, brushes: spots, on: false }, upright, over, hung, wet, speed: 0 };
}

/** Gives where along the front the open bay is. */
function shop(b: DistrictBuilder, k: Kit, ground: Faces, F: Frame, p: CarePlace, coat: Coat, art: { door: Cell; room: Cell; open: Cell }, people: Stander[]): number {
  const [U, D] = [p.wide / 2, p.deep];
  const { plain, metal, glow, lamp } = k;
  const { wall: WALL, band: BAND, trim: TRIM } = coat;
  const { desk, at: doors, open: u, half: dw } = doorsOf(p);
  const [bw, bd] = [BAY.half, Math.min(BAY.deep, D - 0.7)];

  // ---- walls, a band round the top, the roof
  wall(plain, F, U, 0, U, -D, 0, WALLS, WALL);
  wall(plain, F, U, -D, -U, -D, 0, WALLS, WALL);
  wall(plain, F, -U, -D, -U, 0, 0, WALLS, WALL);
  wall(plain, F, -U, 0, u - dw, 0, 0, WALLS, WALL);
  wall(plain, F, u + dw, 0, U, 0, 0, WALLS, WALL);
  wall(plain, F, u - dw, 0, u + dw, 0, DOOR, WALLS, WALL);
  for (const [y0, y1, col, out] of [[WALLS - 1.35, WALLS - 0.25, BAND, 0.1], [WALLS - 0.25, WALLS + 0.2, TRIM, 0.16], [0, 0.85, 0x9a9488, 0.05]] as const) {
    box(plain, F, U, U + out, y0, y1, -D - out, out, col);
    box(plain, F, -U - out, -U, y0, y1, -D - out, out, col);
    box(plain, F, -U, U, y0, y1, -D - out, -D, col);
    if (y0 > 1) box(plain, F, -U, U, y0, y1, 0, out, col);
    else {
      box(plain, F, -U, u - dw - 0.2, y0, y1, 0, out, col, false);
      box(plain, F, u + dw + 0.2, U, y0, y1, 0, out, col, false);
    }
  }
  sheetOf(plain, F, [-U, WALLS, 0], [U, WALLS, 0], [U, WALLS, -D], [-U, WALLS, -D], 0xc6c0b2);
  for (let i = 0; i < Math.max(1, Math.round(p.wide / 16)); i++) box(metal, F, -U + 5 + i * 13, -U + 7.2 + i * 13, WALLS, WALLS + 1.15, -D * 0.55 - 1.7, -D * 0.55, 0xb4b8b8);
  // ---- doors; each with a lamp over it
  for (const d of doors) {
    for (const s of [-1, 1]) box(plain, F, d + s * (dw + 0.12) - 0.12, d + s * (dw + 0.12) + 0.12, 0, DOOR + 0.24, 0, 0.12, BAND, false);
    box(plain, F, d - dw - 0.24, d + dw + 0.24, DOOR, DOOR + 0.24, 0, 0.12, BAND);
    if (d !== u) hangCell(k.art, art.door, F, d, DOOR / 2, dw * 2, DOOR, 0.085);
    box(lamp, F, d - 0.3, d + 0.3, DOOR + 0.42, DOOR + 0.52, 0.02, 0.34, 0xffe8c4);
  }
  if (desk) {
    hangCell(k.art, art.room, F, -U + desk / 2 + 0.15, 1.62, 5.2, 2.9, 0.085);
    box(plain, F, -U + 0.3, -U + desk + 0.1, 3.2, 3.4, 0, 1.3, BAND);
  }
  const long = Math.min(p.wide * 0.5, 11);
  pad(ground, F, -U, U, p.before, null, []);
  box(plain, F, -long / 2 - 0.6, long / 2 + 0.6, WALLS - 1.35, WALLS + 0.95, -0.3, 0.22, BAND);
  box(plain, F, -long / 2 - 0.72, long / 2 + 0.72, WALLS + 0.95, WALLS + 1.12, -0.42, 0.34, TRIM);
  const sign = k.art.cell(700, 84, words(p.name.toUpperCase(), coat.ink));
  hangCell(k.art, sign, F, 0, WALLS - 0.2, long, (long * 84) / 700, 0.24);

  // ---- the open bay: its door rolled up under the ceiling, walls, lamps
  const [IN, TOP] = [0xe2ddd0, 4.35];
  sheetOf(plain, F, [u - bw, 0.03, 0.05], [u + bw, 0.03, 0.05], [u + bw, 0.03, -bd], [u - bw, 0.03, -bd], CONCRETE);
  sheetOf(plain, F, [u - 0.35, 0.036, -0.6], [u + 0.35, 0.036, -0.6], [u + 0.35, 0.036, -bd + 1.4], [u - 0.35, 0.036, -bd + 1.4], 0x8a867c);
  wall(plain, F, u - bw, 0, u - bw, -bd, 0, TOP, IN);
  wall(plain, F, u + bw, -bd, u + bw, 0, 0, TOP, IN);
  wall(plain, F, u - bw, -bd, u + bw, -bd, 0, TOP, IN);
  wall(plain, F, u + bw, -0.02, u + dw, -0.02, 0, TOP, IN);
  wall(plain, F, u - dw, -0.02, u - bw, -0.02, 0, TOP, IN);
  wall(plain, F, u + dw, -0.02, u - dw, -0.02, DOOR, TOP, IN);
  sheetOf(plain, F, [u - bw, TOP, -bd], [u + bw, TOP, -bd], [u + bw, TOP, 0], [u - bw, TOP, 0], 0xc9c5ba);
  for (const s of [-1, 1]) box(plain, F, s > 0 ? u + bw - 0.02 : u - bw, s > 0 ? u + bw : u - bw + 0.02, 0, 1.1, -bd, -0.1, BAND, false);
  box(plain, F, u - bw, u + bw, 0, 1.1, -bd, -bd + 0.02, BAND, false);
  box(metal, F, u - dw, u + dw, TOP - 0.42, TOP - 0.3, -3.4, -0.2, 0xd8d5cd);
  for (const v of [-4.6, -7.2]) if (v > -bd + 0.6) for (const q of [-1, 1]) box(glow, F, u + q * 1.2 - 0.09, u + q * 1.2 + 0.09, TOP - 0.1, TOP - 0.04, v - 0.75, v + 0.75, 0xf6faff);
  // the lift: two posts, their arms on the floor
  for (const q of [-1, 1]) {
    box(metal, F, u + q * (bw - 0.2) - 0.13, u + q * (bw - 0.2) + 0.13, 0, 3.5, -5.2, -4.9, 0x2a5ab0, false);
    box(metal, F, u + q * (bw - 0.2) - 0.24, u + q * (bw - 0.2) + 0.24, 0, 0.06, -5.4, -4.7, 0x20468a);
    for (const v of [-4.1, -6]) box(metal, F, Math.min(u + q * (bw - 0.32), u + q * 1.25), Math.max(u + q * (bw - 0.32), u + q * 1.25), 0.05, 0.11, v - 0.05, v + 0.05, YELLOW);
  }
  // at the back: a bench, a red chest, shelves with cans, tires, a calendar
  const back = -bd;
  box(plain, F, u - bw + 0.1, u - 0.35, 0.86, 0.94, back + 0.02, back + 0.62, 0x9a6f42);
  for (const x of [u - bw + 0.16, u - 0.45]) box(metal, F, x - 0.04, x + 0.04, 0, 0.86, back + 0.08, back + 0.56, 0x55595c, false);
  box(metal, F, u - bw + 0.3, u - bw + 0.62, 0.94, 1.18, back + 0.2, back + 0.42, 0x3a6a9a);
  box(metal, F, u + 0.05, u + 0.95, 0.12, 1.18, back + 0.03, back + 0.55, 0xc4202c, false);
  for (let i = 0; i < 5; i++) box(metal, F, u + 0.12, u + 0.88, 0.3 + i * 0.18, 0.32 + i * 0.18, back + 0.55, back + 0.57, 0xe8e8e4, false);
  for (const y of [1.7, 2.15, 2.6]) {
    box(metal, F, u - bw + 0.1, u + 0.95, y, y + 0.03, back + 0.02, back + 0.34, 0x70767a);
    for (let i = 0; i < 9; i++) box(plain, F, u - bw + 0.2 + i * 0.32, u - bw + 0.38 + i * 0.32, y + 0.03, y + 0.2 + ((i * 7) % 3) * 0.05, back + 0.08, back + 0.24, [0xf2c21c, 0x2a62c8, 0xc4202c, 0x2f8f4a, 0xe8e2d0][(i * 3 + Math.round(y * 4)) % 5], false);
  }
  for (let i = 0; i < 4; i++) for (const [s, r] of [[0, 0.33], [1, 0.33]] as const) {
    const ring = 10;
    const [cu, cv, y] = [u + bw - 0.42, back + 0.5 + s * 0.72, i * 0.23];
    for (let q = 0; q < ring; q++) {
      const [a0, a1] = [(q / ring) * Math.PI * 2, ((q + 1) / ring) * Math.PI * 2];
      wall(plain, F, cu + Math.cos(a1) * r, cv + Math.sin(a1) * r, cu + Math.cos(a0) * r, cv + Math.sin(a0) * r, y + 0.03, y + 0.22, 0x1c1d1f);
      sheetOf(plain, F, [cu + Math.cos(a1) * r, y + 0.22, cv + Math.sin(a1) * r], [cu + Math.cos(a0) * r, y + 0.22, cv + Math.sin(a0) * r], [cu + Math.cos(a0) * r * 0.55, y + 0.22, cv + Math.sin(a0) * r * 0.55], [cu + Math.cos(a1) * r * 0.55, y + 0.22, cv + Math.sin(a1) * r * 0.55], i === 3 ? 0x2c2d30 : 0x1c1d1f);
    }
  }
  hangCell(k.art, art.open, F, u - dw - 0.02 + 0.8, DOOR - 0.34, 1.0, 0.35, -0.6);

  // ---- solid: the house in pieces round the bay
  solid(b, F, -U, u - bw, -D, 0, 0, WALLS);
  solid(b, F, u + bw, U, -D, 0, 0, WALLS);
  solid(b, F, u - bw, u + bw, -D, -bd, 0, WALLS);
  solid(b, F, u - bw, u + bw, -bd, 0, TOP, WALLS);
  solid(b, F, u - bw, u + bw, -0.3, 0, DOOR, TOP);
  for (const q of [-1, 1]) solid(b, F, Math.min(u + q * dw, u + q * bw), Math.max(u + q * dw, u + q * bw), -0.3, 0, 0, DOOR);
  solid(b, F, u - bw, u + 1, back, back + 0.62, 0, 1.2);
  // the mechanic leans beside his door
  const [mx, mz] = F.g(u + dw + 0.95, 0.75);
  people.push({ x: mx, y: 0.02, z: mz, yaw: F.yaw - 0.5, pose: 'pockets', look: { top: 0x2f4560, vest: 0x24364c } });
  return u;
}
