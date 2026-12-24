// The Peppermill's rooms, built for the true-size building from photographs of the real ones. The dining room: a counter before the open kitchen on the left,
// round booths in royal blue, seafoam and violet under flamingo lamps, and blossom trees up to a ceiling of mirror strips. Behind the kitchen, through the way
// by the door: the Fireside Lounge, where the fire burns out of the water under a black hood. What it is all made of: peppermillKit.ts. Where it stands: gameplay/insides.ts.
import * as THREE from 'three';
import { PEPPERMILL } from '../gameplay/insides.ts';
import { insideDistrict } from '../gameplay/insideDistrict.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { WorldBuilder } from '../world/builder';
import { GUEST_SHIRTS, Kit, peopleInGroups, type Person } from '../world/interiorKit';
import { bottle } from '../world/barBottles';
import { basic, mat } from '../world/props';
import '../world/realShopCatalogs';
import { addStool, arcSlots } from '../world/seats';
import { Merger } from '../world/southKit';
import { BLACK, BLUE, BOOTH_R, BOOTH_SEATS, CHROME, PINK, RED, TUBE_BLUE, band, booth, channels, condiments, lamp, look, plants, tree, tubes, type Look } from './peppermillKit';

type P = readonly [number, number];
const { PI } = Math;
// Written as he walks in: +x is straight ahead, -z is on his left. On the map that is south and east (insides.ts turns it).
const [X0, X1, Z0, Z1] = [845.6, 868.6, -2092.2, -2069.2];
/** The lounge lies on the left behind the kitchen, as far as this. */
const BACK = -2105;
/** The ceiling along the walls, and the higher one in the middle of each room. */
const [LOW, HIGH] = [3.05, 4.1];
/** The wall between the kitchen and the lounge, and the way through it, by the door. */
const SPLIT = -2092.4;
const WAY: P = [846.2, 849.2];
const rect = (x0: number, x1: number, z0: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const DINING = rect(849.4, 866.6, -2086.3, -2073.4);
/** The fire: its middle, and the eight-sided ceiling over it. */
const [FX, FZ] = [854.3, -2098.7];
const LOUNGE: readonly P[] = Array.from({ length: 8 }, (_, i) => {
  const a = PI / 8 + (i * PI) / 4;
  return [FX + Math.cos(a) * 4, FZ + Math.sin(a) * 4] as const;
});

let art: Look | null = null;
/** The pictures are shared by the three parts of the room, and drawn anew when it is built again. */
const pictures = (fresh = false): Look => (art = fresh || !art ? look() : art);

const flat = (m: Merger, mt: THREE.Material, outline: readonly P[], y: number, hole?: readonly P[]) => {
  const s = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, z)));
  if (hole) s.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, z))));
  m.at(mt, new THREE.ShapeGeometry(s).rotateX(PI / 2), 0, y, 0);
};

const MIRROR = () => mat(0x6a5aa0, 0.45, 0.5, { emissive: 0x1a1040 });
/** A wall's dress, facing `turn`: mirror between two tubes over sewn velvet, and screens where `screens` says (shares of its length from the middle). */
function panel(m: Merger, k: Look, x: number, z: number, long: number, turn: number, screens: readonly number[] = []): void {
  const [nx, nz] = [Math.sin(turn), Math.cos(turn)];
  m.box(MIRROR(), x + nx * 0.02, 1.9, z + nz * 0.02, long, 1.5, 0.03, turn);
  channels(m, k.plush, x + nx * 0.03, 0.56, z + nz * 0.03, long, 1.12, turn);
  for (const [y, tube] of [[1.14, RED()], [2.68, PINK()]] as const) m.box(tube, x + nx * 0.06, y, z + nz * 0.06, long, 0.05, 0.05, turn);
  screens.forEach((s, i) => {
    const [sx, sz] = [x + Math.cos(turn) * s * long, z - Math.sin(turn) * s * long];
    m.box(BLACK(), sx + nx * 0.06, 2.0, sz + nz * 0.06, 1.7, 0.98, 0.07, turn);
    m.box(basic(i % 2 ? 0x2f7a4a : 0x2f5ac8), sx + nx * 0.1, 2.0, sz + nz * 0.1, 1.6, 0.88, 0.01, turn);
  });
}

function shell(b: WorldBuilder): void {
  const k = pictures(true);
  const m = new Merger();
  const wall = mat(0x24123c, 0.75);
  const box = (mt: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, solid = true) => {
    m.box(mt, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
    if (solid) b.collider(x0, x1, z0, z1, y0, y1, true);
  };
  const [w, d] = [X1 - X0, Z1 - BACK];
  k.carpet.repeat.set(w / 3.4, d / 3.4);
  b.floor((X0 + X1) / 2, (BACK + Z1) / 2, w, d, new THREE.MeshStandardMaterial({ map: k.carpet, roughness: 0.95, emissive: 0x0a1020 }), 0.03);
  b.floor(X0 - 0.8, -2081.1, 2, 3.4, mat(0x4a4038, 0.8), 0.03); // the doorway
  // the windows, on the door's side and on his right: a low blue wall, and white slats before the glass
  const [d0, d1] = [-2082.7, -2079.5];
  const low = BLUE();
  box(low, X0, X0 + 0.2, 0, 0.85, SPLIT, d0);
  box(low, X0, X0 + 0.2, 0, 0.85, d1, Z1);
  box(low, X0, X1, 0, 0.85, Z1 - 0.2, Z1);
  const slats = (long: number, x: number, z: number, turn: number) => m.at(k.blinds, new THREE.PlaneGeometry(long, LOW - 0.85), x, (LOW + 0.85) / 2, z, turn);
  slats(X1 - X0 - 0.4, (X0 + X1) / 2, Z1 - 0.12, PI);
  slats(d0 - SPLIT - 0.4, X0 + 0.12, (SPLIT + d0) / 2, PI / 2);
  slats(Z1 - d1 - 0.3, X0 + 0.12, (d1 + Z1) / 2, PI / 2);
  for (let x = X0 + 3.6; x < X1; x += 3.6) m.box(low, x, LOW / 2, Z1 - 0.12, 0.14, LOW, 0.16);
  for (const z of [d0 - 0.12, d1 + 0.12]) box(low, X0 - 1.6, X0 + 0.2, 0, LOW, z - 0.1, z + 0.1);
  // full walls: straight ahead, the lounge's, and the one between
  box(wall, X1 - 0.2, X1, 0, LOW, BACK, Z1);
  box(wall, X0, X1, 0, LOW, BACK, BACK + 0.2);
  box(wall, X0, X0 + 0.2, 0, LOW, BACK, SPLIT);
  for (const [x0, x1] of [[X0, WAY[0]], [WAY[1], X1]]) box(wall, x0, x1, 0, LOW, SPLIT - 0.18, SPLIT + 0.18);
  m.box(wall, (WAY[0] + WAY[1]) / 2, LOW - 0.2, SPLIT, WAY[1] - WAY[0], 0.4, 0.36);
  for (const s of [-1, 1]) m.box(PINK(), (WAY[0] + WAY[1]) / 2, LOW - 0.42, SPLIT + s * 0.2, WAY[1] - WAY[0], 0.05, 0.05);
  panel(m, k, X1 - 0.22, -2078.4, 17.6, -PI / 2);
  panel(m, k, X1 - 0.22, (BACK + SPLIT) / 2, 11.6, -PI / 2, [-0.2, 0.25]);
  panel(m, k, X0 + 0.22, (BACK + SPLIT) / 2 - 0.6, 10.6, PI / 2, [0.1]);
  panel(m, k, 859, SPLIT - 0.2, 18.4, PI, [-0.36, 0.3]);
  panel(m, k, 852.1, BACK + 0.22, 12.4, 0, [0.15]);
  // the ceilings: mirror strips, low along the walls and high in the middle, tubes along the step
  flat(m, k.ceiling, rect(X0, X1, SPLIT, Z1), LOW, DINING);
  flat(m, k.ceiling, rect(X0, X1, BACK, SPLIT), LOW, LOUNGE);
  const step = mat(0x3a2470, 0.8, 0, { emissive: 0x180a3a });
  for (const [line, colors] of [[DINING, [TUBE_BLUE(), PINK()]], [LOUNGE, [RED(), PINK()]]] as const) {
    flat(m, k.ceiling, line, HIGH);
    line.forEach((a, i) => {
      const c = line[(i + 1) % line.length];
      const [dx, dz] = [c[0] - a[0], c[1] - a[1]];
      m.box(step, (a[0] + c[0]) / 2, (LOW + HIGH) / 2, (a[1] + c[1]) / 2, Math.hypot(dx, dz), HIGH - LOW, 0.05, Math.atan2(-dz, dx));
    });
    tubes(m, line, LOW, colors);
  }
  b.light(0xff9ae0, 10, 17, 850.6, 2.7, -2081.2, 0.95);
  b.light(0x9aa8ff, 11, 17, 858, 2.6, -2081.2, 0.95);
  b.light(0xc8a0ff, 9, 14, 865.4, 2.6, -2081, 0.95);
  b.light(0xffd8e8, 11, 14, 858, 2.7, -2072.8, 0.95);
  b.light(0xfff0dc, 2.6, 12, 857, 2.35, -2087.1, 0.95); // over the counter: soft, the cooks stand right under it
  b.light(0xff4a5a, 13, 14, FX, 2.9, FZ, 0.95);
  b.light(0xd070ff, 9, 15, 862.6, 2.7, -2098.6, 0.95);
  m.flush(b);
}

/** One round booth with all that stands on and over it. `who`: how many of its three seats are taken; the rest are his to sit in. */
function table(b: WorldBuilder, m: Merger, k: Look, people: Person[], x: number, z: number, open: number, ceiling: number, who: number, plush = false): void {
  booth(m, k, x, z, open, plush);
  const [tx, tz] = [x + Math.sin(open) * 0.18, z + Math.cos(open) * 0.18];
  const y = plush ? 0.565 : 0.785;
  if (!plush) {
    condiments(m, tx - Math.sin(open) * 0.42, y, tz - Math.cos(open) * 0.42);
    lamp(m, k, tx, 1.7, tz, ceiling, x);
  }
  BOOTH_SEATS.forEach((s, i) => {
    const a = open + s;
    const [px, pz] = [x + Math.sin(a) * BOOTH_R, z + Math.cos(a) * BOOTH_R];
    if (i < who) {
      people.push({ x: px, y: 0.02, z: pz, rot: a + PI, shirt: GUEST_SHIRTS[Math.abs(Math.round(x * 3 + i * 5)) % GUEST_SHIRTS.length] });
      const [cx, cz] = [tx + Math.sin(a) * 0.26, tz + Math.cos(a) * 0.3];
      if (plush) m.at(basic([0xff7a5a, 0xffc04a, 0x6ae0c0][i]), new THREE.CylinderGeometry(0.05, 0.03, 0.14, 8), cx, y + 0.07, cz);
      else {
        m.at(mat(0xf4f0e6, 0.4), new THREE.CylinderGeometry(0.14, 0.1, 0.02, 14), cx, y + 0.01, cz);
        m.at(mat([0xe8b04a, 0xc8783a, 0xe86a5a][i], 0.8), new THREE.CylinderGeometry(0.1, 0.11, 0.05, 10), cx, y + 0.045, cz);
      }
    } else b.seat({ kind: 'bench', x: px, y: 0, z: pz, h: plush ? 0.45 : 0.47, yaw: a + PI, furniture: true });
  });
  const back = plush ? 0.92 : 1.16;
  for (let i = -3; i <= 3; i++) {
    const a = open + PI + (i / 3) * PI * 0.68;
    const [cx, cz] = [x + Math.sin(a) * 1.2, z + Math.cos(a) * 1.2];
    b.collider(cx - 0.2, cx + 0.2, cz - 0.2, cz + 0.2, 0, back, true);
  }
  b.collider(tx - 0.36, tx + 0.36, tz - 0.36, tz + 0.36, 0, y, true);
}

/** A tall chair with a back, turned towards the north. */
function chair(m: Merger, cloth: THREE.Material, x: number, z: number, h: number): void {
  m.at(BLACK(), new THREE.CylinderGeometry(0.2, 0.22, 0.04, 14), x, 0.05, z);
  m.at(CHROME(), new THREE.CylinderGeometry(0.035, 0.035, h - 0.1, 8), x, h / 2, z);
  m.at(cloth, new THREE.CylinderGeometry(0.23, 0.21, 0.11, 14), x, h - 0.055, z);
  band(m, cloth, x, z, [[0.24, h - 0.08], [0.28, h + 0.34], [0.23, h + 0.36], [0.2, h]], 0, PI * 0.42, 8);
}

function dining(b: WorldBuilder): void {
  const k = pictures();
  const m = new Merger();
  const [seated, standing]: [Person[], Person[]] = [[], []];
  const steel = mat(0xb4b8c0, 0.25, 0.85);
  const white = mat(0xf4f0e6, 0.4);
  // the booths: along the windows, and two rows in the middle
  [848.7, 852.3, 855.9, 859.5, 863.1, 866.7].forEach((x, i) => table(b, m, k, seated, x, -2070.95, PI, LOW, [2, 0, 3, 1, 0, 2][i]));
  [852.4, 856.2, 860.0, 863.8].forEach((x, i) => table(b, m, k, seated, x, -2075.4, 0, HIGH, [0, 2, 1, 3][i]));
  [853.6, 858.0, 862.4, 866.6].forEach((x, i) => table(b, m, k, seated, x, -2084.0, 0, x > 865 ? LOW : HIGH, [1, 0, 2, 0][i]));
  // planters behind them, and the blossom trees
  const planter = (x0: number, x1: number, z0: number, z1: number) => {
    m.box(BLACK(), (x0 + x1) / 2, 0.42, (z0 + z1) / 2, x1 - x0 - 0.02, 0.84, z1 - z0 - 0.02);
    channels(m, k.violet, (x0 + x1) / 2, 0.42, z1, x1 - x0, 0.72);
    channels(m, k.violet, (x0 + x1) / 2, 0.42, z0, x1 - x0, 0.72, PI);
    for (const [z, s] of [[z0, -1], [z1, 1]]) {
      m.box(RED(), (x0 + x1) / 2, 0.08, z + s * 0.02, x1 - x0, 0.03, 0.03);
      m.box(BLUE(), (x0 + x1) / 2, 0.79, z + s * 0.01, x1 - x0, 0.09, 0.05);
    }
    for (const [x, s] of [[x0, -1], [x1, 1]]) {
      channels(m, k.violet, x, 0.42, (z0 + z1) / 2, z1 - z0, 0.72, (s * PI) / 2);
      m.box(RED(), x + s * 0.02, 0.08, (z0 + z1) / 2, 0.03, 0.03, z1 - z0);
      m.box(BLUE(), x + s * 0.01, 0.79, (z0 + z1) / 2, 0.05, 0.09, z1 - z0);
    }
    m.box(CHROME(), (x0 + x1) / 2, 0.85, (z0 + z1) / 2, x1 - x0 + 0.04, 0.03, z1 - z0 + 0.04);
    b.collider(x0, x1, z0, z1, 0, 0.86, true);
    if (x1 - x0 > 1.4) plants(m, k, x0 + 0.1, (z0 + z1) / 2, x1 - 0.1, (z0 + z1) / 2, 0.84);
  };
  planter(850.9, 865.2, -2077.35, -2076.78);
  for (const [x, z, seed] of [[854.3, -2077.06, 3], [861.9, -2077.06, 8]] as const) tree(m, k, x, z, 2.5, HIGH - 0.05, seed);
  for (const [x, seed] of [[855.8, 12], [860.2, 17], [864.5, 23]] as const) {
    planter(x - 0.42, x + 0.42, -2085.25, -2084.4);
    tree(m, k, x, -2084.8, 1.9, HIGH - 0.05, seed);
  }
  // columns of mirror with a red tube round the foot
  for (const [x, z] of [[850.6, -2076.9], [865.5, -2077.0]]) {
    m.box(mat(0x6a62a8, 0.4, 0.55, { emissive: 0x14103a }), x, HIGH / 2, z, 0.44, HIGH, 0.44);
    for (const y of [0.12, 0.2, LOW - 0.12]) m.box(y > 1 ? PINK() : RED(), x, y, z, 0.5, 0.05, 0.5);
    b.collider(x - 0.24, x + 0.24, z - 0.24, z + 0.24, 0, HIGH, true);
  }
  // the counter, and the kitchen open behind it
  const [c0, c1, cz] = [850.4, 866.4, -2088.15];
  m.box(BLACK(), (c0 + c1) / 2, 0.5, cz, c1 - c0, 1, 0.76);
  channels(m, k.violet, (c0 + c1) / 2, 0.52, cz + 0.4, c1 - c0, 0.86);
  m.box(TUBE_BLUE(), (c0 + c1) / 2, 0.98, cz + 0.4, c1 - c0, 0.05, 0.05);
  m.box(k.granite, (c0 + c1) / 2, 1.05, cz + 0.08, c1 - c0 + 0.2, 0.05, 0.96);
  m.box(BLACK(), (c0 + c1) / 2, 1.03, cz + 0.57, c1 - c0 + 0.24, 0.08, 0.04);
  b.collider(c0, c1, cz - 0.4, cz + 0.52, 0, 1.08, true);
  for (let i = 0; i < 14; i++) {
    const x = c0 + 0.75 + i * 1.06;
    chair(m, BLUE(), x, cz + 1.12, 0.76);
    if (i % 4 === 1 || i === 6) {
      seated.push({ x, y: 0.3, z: cz + 1.1, rot: PI, shirt: GUEST_SHIRTS[(i * 3 + 1) % GUEST_SHIRTS.length] });
      m.at(white, new THREE.CylinderGeometry(0.14, 0.1, 0.02, 14), x, 1.085, cz + 0.3);
      m.at(mat(0xe8b04a, 0.8), new THREE.CylinderGeometry(0.1, 0.11, 0.05, 10), x, 1.12, cz + 0.3);
    } else addStool({ x, y: 0, z: cz + 1.12, h: 0.76, yaw: PI });
    if (i % 3 === 0) condiments(m, x + 0.5, 1.075, cz + 0.1);
  }
  for (let i = 0; i < 6; i++) m.box(k.marble, 851.4 + i * 2.8, 1.55, Z0 + 0.23, 2.78, 3, 0.06);
  m.box(steel, 858.5, 0.46, Z0 + 0.75, 16.2, 0.92, 0.9);
  b.collider(850.4, 866.6, Z0, Z0 + 1.2, 0, 0.94, true);
  m.box(steel, 858.4, 2.55, Z0 + 0.85, 11.6, 0.75, 1.2);
  m.box(basic(0xfff2d8), 858.4, 2.16, Z0 + 0.95, 11, 0.03, 0.5);
  for (const y of [1.45, 1.8]) for (const x of [851.5, 865.4]) m.box(steel, x, y, Z0 + 0.5, 1.9, 0.04, 0.5);
  for (let i = 0; i < 16; i++) m.at(white, new THREE.CylinderGeometry(0.13, 0.13, 0.06 + (i % 4) * 0.04, 12), (i < 8 ? 850.8 : 864.7) + (i % 4) * 0.44, i % 8 < 4 ? 1.52 : 1.87, Z0 + 0.5);
  for (let i = 0; i < 6; i++) {
    m.box(BLACK(), 854 + i * 1.2, 0.95, Z0 + 0.75, 0.9, 0.05, 0.6);
    if (i % 2) m.at(BLACK(), new THREE.CylinderGeometry(0.17, 0.14, 0.05, 12), 854 + i * 1.2, 1.0, Z0 + 0.8);
  }
  for (const [x, rot] of [[854.6, PI], [859.4, PI], [857.2, 0]] as const) standing.push({ x, y: 0, z: rot ? -2090.6 : -2089.3, rot, shirt: 0xf6f6f2 });
  // the kitchen's ends: a wall towards the door, and a low gate at the far end, for it is not his
  m.box(mat(0x24123c, 0.75), c0 - 0.1, LOW / 2, -2090.4, 0.16, LOW, 3.7);
  m.box(BLACK(), c1 + 0.1, 0.5, -2090.3, 0.08, 1, 3.7);
  for (const [x, y] of [[c0 - 0.1, LOW], [c1 + 0.1, 1.05]]) b.collider(x - 0.1, x + 0.1, Z0, -2088.4, 0, y, true);
  // the desk by the door, its menus, and the case of cakes on the left
  const [hx, hz] = [849.3, -2078.3];
  m.box(k.violet, hx, 0.52, hz, 0.7, 1.04, 1.5);
  m.box(BLACK(), hx, 1.08, hz, 0.86, 0.07, 1.68);
  for (const s of [-1, 1]) m.box(PINK(), hx + s * 0.44, 1.02, hz, 0.04, 0.05, 1.7);
  m.box(mat(0x3a1a6a, 0.5), hx + 0.1, 1.17, hz + 0.4, 0.3, 0.1, 0.44);
  b.collider(hx - 0.42, hx + 0.42, hz - 0.82, hz + 0.82, 0, 1.12, true);
  standing.push({ x: hx + 0.95, y: 0, z: hz, rot: -PI / 2, shirt: 0xf6f6f2, vest: 0x2a5ac8 }, { x: 851.6, y: 0, z: -2073.3, rot: PI / 2, shirt: 0xf6f6f2, vest: 0x2a5ac8 }, { x: 860.9, y: 0, z: -2086.2, rot: -PI / 2, shirt: 0xf6f6f2, vest: 0x2a5ac8 });
  const [kx, kz] = [849.82, -2090.25];
  m.box(BLACK(), kx, 0.3, kz, 0.76, 0.6, 2);
  m.box(BLACK(), kx, 1.62, kz, 0.76, 0.08, 2);
  m.box(basic(0xfff0d0), kx, 1.55, kz, 0.1, 0.03, 1.8);
  for (const s of [-1, 1]) m.box(BLACK(), kx, 1.1, kz + s * 0.98, 0.76, 1, 0.05);
  m.box(mat(0x6a5a72, 0.4, 0.5), kx + 0.34, 1.1, kz, 0.03, 1, 1.9);
  for (let i = 0; i < 12; i++) {
    const [y, z] = [0.62 + Math.floor(i / 4) * 0.32, kz - 0.72 + (i % 4) * 0.48];
    if (i % 4 === 0) m.box(steel, kx, y, kz, 0.66, 0.02, 1.9);
    m.at(mat([0x4a2418, 0xf2e2c8, 0xd85a6a, 0xe8b04a, 0xf6f0ea][i % 5], 0.7), new THREE.CylinderGeometry(0.17, 0.17, 0.13, 14), kx - 0.05, y + 0.08, z);
    m.at(mat(0xc8182c, 0.4), new THREE.SphereGeometry(0.03, 6, 5), kx - 0.05, y + 0.16, z);
  }
  b.collider(kx - 0.38, kx + 0.38, kz - 1, kz + 1, 0, 1.66, true);
  b.shopSpots.push({ kind: 'store', position: new THREE.Vector3(848.4, 0, -2081), radius: 2, label: 'Peppermill', hint: 'pancakes the size of Lou, at any hour', catalog: 'street-peppermill' });
  m.flush(b);
  const g = new THREE.Group();
  const near = peopleInGroups(g, { seated, standing }, 12, 16);
  b.scene.add(g);
  b.every(() => near());
}

function fireside(b: WorldBuilder): void {
  const k = pictures();
  const m = new Merger();
  const [seated, standing]: [Person[], Person[]] = [[], []];
  // the fire: a round table of stone, blue water inside it, and the flame out of the water
  band(m, k.marble, FX, FZ, [[1.62, 0], [1.62, 0.44]], 0, PI, 40);
  band(m, k.granite, FX, FZ, [[1.72, 0.44], [1.74, 0.5], [1.06, 0.5], [1.04, 0.3]], 0, PI, 40);
  band(m, TUBE_BLUE(), FX, FZ, [[1.05, 0.36], [1.0, 0.36]], 0, PI, 40);
  m.at(BLACK(), new THREE.CylinderGeometry(0.32, 0.4, 0.5, 18), FX, 0.27, FZ);
  b.collider(FX - 1.3, FX + 1.3, FZ - 1.3, FZ + 1.3, 0, 0.5);
  const pool = new THREE.MeshBasicMaterial({ color: 0x1436c8 });
  b.add(new THREE.Mesh(new THREE.CircleGeometry(1.03, 32).rotateX(-PI / 2).translate(FX, 0.37, FZ), pool));
  const drop = new THREE.LatheGeometry([[0, 0], [0.13, 0.12], [0.16, 0.3], [0.1, 0.62], [0.03, 0.9], [0, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 8);
  const hot = [0xff5a10, 0xffa02a, 0x4a6aff].map((color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  const flames = Array.from({ length: 11 }, (_, i) => {
    const f = new THREE.Mesh(drop, hot[i % 5 === 4 ? 2 : i % 2]);
    f.position.set(FX + Math.cos(i * 2.4) * 0.2 * (i ? 1 : 0), 0.46, FZ + Math.sin(i * 2.4) * 0.2 * (i ? 1 : 0));
    b.scene.add(f);
    return f;
  });
  b.every((_dt, t) => {
    flames.forEach((f, i) => {
      const s = (i % 5 === 4 ? 0.4 : 0.75) + 0.35 * Math.abs(Math.sin(t * (5 + (i % 3)) + i * 1.7));
      f.scale.set(1, s, 1);
      f.rotation.y = t + i;
    });
    pool.color.setRGB(0.07 + 0.05 * Math.sin(t * 3), 0.2 + 0.05 * Math.sin(t * 2.3), 0.8);
  });
  // the hood over it, with its screens
  band(m, BLACK(), FX, FZ, [[1.0, 2.0], [1.02, 2.12], [0.6, 2.5], [0.6, HIGH]], 0, PI, 24);
  flat(m, mat(0x3a1a10, 0.8, 0, { emissive: 0x7a2a08 }), Array.from({ length: 16 }, (_, i) => [FX + Math.cos((i * PI) / 8) * 0.99, FZ + Math.sin((i * PI) / 8) * 0.99] as const), 2.02);
  band(m, RED(), FX, FZ, [[1.04, 2.03], [1.05, 2.07]], 0, PI, 24);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + PI / 4;
    const [x, z] = [FX + Math.sin(a) * 0.74, FZ + Math.cos(a) * 0.74];
    m.box(BLACK(), x, 3.0, z, 1.06, 0.64, 0.08, a);
    m.box(basic([0x2f7ad8, 0x3aa45a, 0xd8803a, 0x6a4ad8][i]), x + Math.sin(a) * 0.045, 3.0, z + Math.cos(a) * 0.045, 0.98, 0.56, 0.01, a);
  }
  // the couches round it in four sections, open to the west where he comes in, and chrome rails behind them
  const RAIL = 3.62;
  for (const mid of [-0.18, 0.28, 0.72, 1.18]) {
    band(m, BLACK(), FX, FZ, [[3.3, 0], [3.3, 0.12]], mid * PI, PI * 0.205, 12);
    band(m, k.plush, FX, FZ, [[3.32, 0.12], [3.38, 0.78], [3.3, 0.88], [3.16, 0.86], [3.05, 0.46]], mid * PI, PI * 0.205, 12, 0.3);
    band(m, k.plush, FX, FZ, [[3.08, 0.44], [2.42, 0.46], [2.36, 0.4], [2.36, 0.08]], mid * PI, PI * 0.205, 12, 0.7);
  }
  for (const y of [0.55, 1.02]) {
    const g = new THREE.TorusGeometry(RAIL, y > 1 ? 0.045 : 0.025, 8, 44, PI * 1.62).rotateX(PI / 2);
    m.at(CHROME(), g, FX, y, FZ, 0.81 * PI);
  }
  for (let i = 0; i <= 12; i++) {
    const a = -0.81 * PI + (i / 12) * 1.62 * PI;
    const [x, z] = [FX + Math.cos(a) * RAIL, FZ + Math.sin(a) * RAIL];
    m.at(CHROME(), new THREE.CylinderGeometry(0.03, 0.03, 1.02, 8), x, 0.51, z);
  }
  for (let i = 0; i <= 26; i++) {
    const a = -0.81 * PI + (i / 26) * 1.62 * PI;
    const [x, z] = [FX + Math.cos(a) * 3.5, FZ + Math.sin(a) * 3.5];
    b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 1.02, true);
  }
  arcSlots(FX, FZ, 2.72, -0.76 * PI, 0.76 * PI, 1.5).forEach((s, i) => {
    if (i % 3 === 1) seated.push({ x: s.x, y: 0.02, z: s.z, rot: s.yaw, shirt: GUEST_SHIRTS[(i * 5 + 2) % GUEST_SHIRTS.length] });
    else b.seat({ kind: 'bench', x: s.x, y: 0, z: s.z, h: 0.46, yaw: s.yaw, furniture: true });
  });
  // the bar along the back: screens set in its top, red chairs, and bottles on lit shelves before a mirror
  const [bx, bz] = [863.6, BACK + 1.7];
  m.box(k.plush, bx, 0.5, bz, 9, 1, 0.66);
  m.box(BLACK(), bx, 1.06, bz + 0.04, 9.2, 0.07, 0.96);
  m.box(PINK(), bx, 0.98, bz + 0.42, 9, 0.04, 0.05);
  m.at(CHROME(), new THREE.CylinderGeometry(0.03, 0.03, 9, 8).rotateZ(PI / 2), bx, 0.2, bz + 0.5);
  b.collider(bx - 4.6, bx + 4.6, bz - 0.45, bz + 0.5, 0, 1.12, true);
  for (let i = 0; i < 8; i++) {
    const x = bx - 3.9 + i * 1.1;
    chair(m, mat(0xa8121e, 0.45, 0, { emissive: 0x2a0206 }), x, bz + 0.85, 0.82);
    m.box(basic([0x2a5ae0, 0x1a8a6a][i % 2]), x, 1.1, bz + 0.12, 0.42, 0.02, 0.32);
    m.box(basic(0xffe07a), x, 1.112, bz + 0.12, 0.3, 0.005, 0.1);
    if (i === 1 || i === 6) seated.push({ x, y: 0.36, z: bz + 0.83, rot: PI, shirt: GUEST_SHIRTS[(i * 4) % GUEST_SHIRTS.length] });
    else addStool({ x, y: 0, z: bz + 0.85, h: 0.82, yaw: PI });
  }
  m.box(mat(0x4a3a88, 0.5, 0.4, { emissive: 0x1c0e48 }), bx, 1.95, BACK + 0.24, 9, 1.7, 0.04);
  const shelves = new Kit();
  for (const y of [1.2, 1.62, 2.04]) {
    m.box(basic(0x6a3aff), bx, y, BACK + 0.45, 9, 0.03, 0.34);
    for (let i = 0; i < 26; i++) bottle(shelves, [0x2f7a5a, 0xc8762a, 0xb8c8d8, 0x7a2430, 0x2a4a9a][(i * 3 + Math.round(y * 5)) % 5], bx - 4.3 + i * 0.344, y + 0.18, BACK + 0.46, 0.33);
  }
  shelves.flush(b.root);
  for (const x of [bx - 3, bx + 3]) {
    m.box(BLACK(), x, 2.66, BACK + 0.5, 1.5, 0.66, 0.08);
    m.box(basic(x < bx ? 0x3a8a4a : 0x3a6ad8), x, 2.66, BACK + 0.55, 1.4, 0.58, 0.01);
  }
  standing.push({ x: 862.2, y: 0, z: BACK + 0.95, rot: 0, shirt: 0x16161c }, { x: 848.6, y: 0, z: -2100.8, rot: PI / 2, shirt: 0x1a1a2a });
  // booths in the corners, and the tree that hangs its flowers over them
  table(b, m, k, seated, 861.5, -2094.2, PI, LOW, 2, true);
  table(b, m, k, seated, 866.6, -2094.2, PI, LOW, 0, true);
  table(b, m, k, seated, 847.7, -2103.1, PI / 4, LOW, 2, true);
  for (const [x, z] of [[864.05, -2093.3], [851.6, -2104.2]]) {
    m.box(BLACK(), x, 0.2, z, 0.7, 0.4, 0.7);
    b.collider(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, 0.42, true);
    tree(m, k, x, z, 1.3, LOW - 0.04, Math.round(x), true);
  }
  b.shopSpots.push({ kind: 'bar', position: new THREE.Vector3(bx, 0, bz + 1.7), radius: 2.6, label: 'Peppermill Fireside Lounge', hint: 'the Scorpion, six straws', catalog: 'street-peppermill' });
  m.flush(b);
  const g = new THREE.Group();
  const near = peopleInGroups(g, { seated, standing }, 12, 16);
  b.scene.add(g);
  b.every(() => near());
  b.pickup(847.4, 0.3, -2097, 4, 'Fireside Lounge Couch-Cushion Pack', true);
  b.zone('Peppermill Fireside Lounge', X0, X1, BACK, SPLIT);
  b.crowd.tourists.push({ pts: [[852.6, -2080.4], [866.4, -2080.7]], prop: 'yard-drink' });
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  return insideDistrict(registry, PEPPERMILL, [shell, dining, fireside], { vertices: 145000, geometryMB: 9, canvasMB: 8 });
}
