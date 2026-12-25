import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import type { RestaurantDef, RestaurantTable, StaffSpot } from './food';
import { INNOUT_MENU } from './innoutMenu';
import { picnicTable } from './innoutStore';
import { Kit, glowMat, vcMat } from './interiorKit';
import { palmTree } from './props';
import { canvasTex } from './southKit';

/*
 * The In-N-Out across Russell Road from Allegiant Stadium (3397 West Russell Road), built to look like the first one of 1948: a long white kitchen between two
 * drive-thru lanes, red and white striped awnings over both, no dining room. Whoever comes on foot orders at the three red-framed windows of its west end and
 * eats at concrete tables under the flat white roof along the south lane. Two palms cross over the walk to the windows, and the arrow stands on a tall pole.
 *
 * Metres: x east, z south, from the middle of the west end (the windows). The lanes run along z -6 and 6; the map's outline is way/1236770126.
 */

const LEN = 28.5;
const HALF = 3.4;
const WALL = 4.3;
const WHITE = 0xf6f4ee;
const RED = 0xb8161e;
const STONE = 0xa9a294;
/** The windows' middles: the line's, Lou's, and where the trays come out. */
const WINDOWS = [-2.25, 0, 2.25] as const;
const PATIO = { x0: -9.8, x1: 37.3, z0: 8.4, z1: 15.1, y: 3.05 } as const;
/** Where the low wall between the lane and the patio is open, from x to x. */
const GAP = [-8.6, -4.6] as const;
const TABLE_Z = 11.9;
/** The bays of its lot. */
const BAYS = { x0: -10.6, x1: 33.4, z0: 27.7, z1: 37.7, w: 2.75 } as const;
/** The first of these are for the people who order; at the others he can sit whenever he likes. */
const TABLES = [-1.6, 3.2, 8, 12.8, 17.6, 22.4, 27.2, 32] as const;
const FOR_GUESTS = 5;

let striped: THREE.MeshStandardMaterial | null = null;
/** The awnings' cloth: a red and a white stripe to every 0.62 m. */
function cloth(): THREE.MeshStandardMaterial {
  if (striped) return striped;
  const map = canvasTex(64, 16, (g) => {
    g.fillStyle = '#f7f3ea';
    g.fillRect(0, 0, 64, 16);
    g.fillStyle = '#b8161e';
    g.fillRect(0, 0, 32, 16);
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  striped = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.04 });
  return striped;
}

type P3 = readonly [x: number, y: number, z: number];

/** A slope of cloth from its high edge a-b to its low edge c-d (c under a), its scalloped drop along the low edge, and the tube it hangs from. */
function awning(k: Kit, a: P3, b: P3, c: P3, d: P3): void {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const u1 = len / 0.62;
  const quad = (p: readonly P3[], uv: readonly number[]): void => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => [...p[i]]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => [uv[2 * i], uv[2 * i + 1]]), 2));
    g.computeVertexNormals();
    if (g.getAttribute('normal').getY(0) < 0) for (let i = 0; i < 6; i++) g.getAttribute('normal').setXYZ(i, -g.getAttribute('normal').getX(i), -g.getAttribute('normal').getY(i), -g.getAttribute('normal').getZ(i));
    k.add(g, cloth(), 0xffffff, 0, 0, 0);
  };
  quad([c, d, b, a], [0, 0, u1, 0, u1, 1, 0, 1]);
  const n = Math.round(u1 * 2);
  for (let i = 0; i < n; i++) {
    const at = (t: number, y: number): P3 => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t + y, c[2] + (d[2] - c[2]) * t];
    const [t0, t1] = [i / n, (i + 1) / n];
    const [v0, v1] = [t0 * u1, t1 * u1];
    const cut = (t1 - t0) * 0.22;
    quad([at(t0, -0.2), at(t1, -0.2), at(t1, 0), at(t0, 0)], [v0, 0, v1, 0, v1, 1, v0, 1]);
    quad([at(t0 + cut, -0.29), at(t1 - cut, -0.29), at(t1, -0.2), at(t0, -0.2)], [v0 + 0.05, 0, v1 - 0.05, 0, v1, 1, v0, 1]);
  }
  k.box(vcMat(0.4, 0.3), WHITE, (c[0] + d[0]) / 2, c[1] - 0.02, (c[2] + d[2]) / 2, len, 0.06, 0.06, Math.atan2(-(d[2] - c[2]), d[0] - c[0]));
}

/** A lamp on a swan's neck over the edge of the roof. */
function gooseneck(k: Kit, x: number, y: number, z: number, yaw: number): void {
  k.at(x, y, z, yaw, () => {
    const black = vcMat(0.4, 0.3);
    let [py, pz] = [0, 0];
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      const [ny, nz] = [0.55 + Math.sin(a) * 0.5, 0.5 - Math.cos(a) * 0.5];
      const [dy, dz] = [ny - py, nz - pz];
      k.box(black, 0x15171a, 0, (py + ny) / 2, (pz + nz) / 2, 0.045, Math.hypot(dy, dz) + 0.02, 0.045, 0, Math.atan2(dz, dy));
      [py, pz] = [ny, nz];
    }
    k.cyl(black, 0x15171a, 0, 0.45, 1, 0.07, 0.24, 0.22, 14);
    k.cyl(glowMat(), 0xffe9b8, 0, 0.335, 1, 0.13, 0.13, 0.02, 12);
  });
}

/** The sign on its pole: a dark red box with the name in pale green tubes, and the yellow arrow with its bulbs that bends over it. */
function arrowSign(b: WorldBuilder, k: Kit, x: number, z: number, yaw: number): void {
  const name = canvasTex(1024, 512, (g) => {
    g.fillStyle = '#6d1219';
    g.fillRect(0, 0, 1024, 512);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 210px "Arial Narrow", Arial, sans-serif';
    for (const [line, y] of [['IN-N-OUT', 148], ['BURGER', 370]] as const) {
      g.lineJoin = 'round';
      g.lineWidth = 26;
      g.strokeStyle = '#f0ead8';
      g.strokeText(line, 512, y, 900);
      g.fillStyle = '#6d1219';
      g.fillText(line, 512, y, 900);
      g.lineWidth = 7;
      g.strokeStyle = '#a8f0b4';
      g.strokeText(line, 512, y, 900);
    }
  });
  const face = new THREE.MeshStandardMaterial({ map: name, emissiveMap: name, emissive: 0xffffff, emissiveIntensity: 0.06, roughness: 0.5 });
  const arrow = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffc72c, emissiveIntensity: 0.05, roughness: 0.5 });
  const bulbs = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xfff0c0, emissiveIntensity: 0.35, roughness: 0.3 });
  b.nightGlow(face, 0.06, 1);
  b.nightGlow(arrow, 0.05, 0.6);
  b.nightGlow(bulbs, 0.35, 1.6);
  const Y = 13.2;
  const YELLOW = 0xf2c12a;
  k.at(x, 0, z, yaw, () => {
    k.cyl(vcMat(0.45), 0xeeece6, 0, (Y - 1.2) / 2, 0, 0.24, 0.3, Y - 1.2, 16);
    k.box(vcMat(0.45), 0x6d1219, 0, Y, 0, 5.2, 2.6, 0.9);
    const run = (x0: number, y0: number, x1: number, y1: number): void => {
      const len = Math.hypot(x1 - x0, y1 - y0);
      const a = Math.atan2(y1 - y0, x1 - x0);
      k.box(arrow, YELLOW, (x0 + x1) / 2, Y + (y0 + y1) / 2, 0, len, 0.86, 0.7, 0, 0, a);
      const n = Math.round(len / 0.34);
      for (const s of [-1, 1]) for (const e of [-0.24, 0.24]) for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        k.add(new THREE.SphereGeometry(0.07, 6, 4), bulbs, 0xfff6dc, x0 + (x1 - x0) * t - Math.sin(a) * e, Y + y0 + (y1 - y0) * t + Math.cos(a) * e, s * 0.36);
      }
    };
    run(-0.7, -2.2, -2.7, 3.35);
    run(-2.75, 3.2, 2, 2.05);
    const head = new THREE.CylinderGeometry(1.1, 1.1, 0.7, 3, 1);
    head.rotateX(Math.PI / 2);
    head.rotateZ(-Math.PI / 2 + Math.atan2(-1.15, 4.75));
    k.add(head, arrow, YELLOW, 2.45, Y + 1.94, 0);
  });
  for (const s of [1, -1]) b.add(new THREE.Mesh(new THREE.PlaneGeometry(5, 2.44), face), x + Math.sin(yaw) * 0.46 * s, Y, z + Math.cos(yaw) * 0.46 * s, yaw + (s < 0 ? Math.PI : 0));
  b.collider(x - 0.32, x + 0.32, z - 0.32, z + 0.32, 0, Y - 1.3, true);
}

/** The painted boards of 1948, with what a burger cost then. */
function oldBoards(b: WorldBuilder, k: Kit): void {
  const paint = (w: number, h: number, lines: ReadonlyArray<readonly [text: string, y: number, size: number, align: CanvasTextAlign, x: number]>): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({
      roughness: 0.7,
      map: canvasTex(w, h, (g) => {
        g.fillStyle = '#f8f5ec';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#b8161e';
        g.textBaseline = 'middle';
        for (const [text, y, size, align, x] of lines) {
          g.font = `800 ${size}px Arial, sans-serif`;
          g.textAlign = align;
          g.fillText(text, x, y);
        }
      }),
    });
  const prices = paint(384, 300, [['BURGERS', 45, 40, 'left', 20], ['.25', 45, 40, 'right', 364], ['CHEESEBURGERS', 115, 40, 'left', 20], ['.30', 115, 40, 'right', 364], ['FRENCH FRIES', 185, 40, 'left', 20], ['.15', 185, 40, 'right', 364], ['COLD DRINKS', 255, 40, 'left', 20], ['.10', 255, 40, 'right', 364]]);
  const speaker = paint(256, 192, [['TWO-WAY', 62, 46, 'center', 128], ['SPEAKER', 128, 50, 'center', 128]]);
  for (const [m, x, z, w, h, y] of [[prices, -3.4, -8.9, 1.5, 1.17, 1.15], [speaker, 1.8, -9, 0.95, 0.71, 1.25]] as const) {
    for (const s of [-1, 1]) k.cyl(vcMat(0.6), WHITE, x + s * (w / 2 - 0.06), y / 2 + 0.1, z, 0.04, 0.04, y + 0.2 + h / 2, 8);
    k.box(vcMat(0.7), WHITE, x, y, z, w + 0.06, h + 0.06, 0.06);
    b.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z + 0.035);
    b.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z - 0.035, Math.PI);
    b.collider(x - w / 2, x + w / 2, z - 0.08, z + 0.08, 0, y + h / 2, true);
  }
}

/** The cars in its bays, in its own metres; a few bays stay free. Real ones, for the taking (districts/s2LotCars.ts). */
export function innoutRetroCars(): { x: number; z: number; yaw: number; kind: number; color: number }[] {
  const paint = [0xd9dadc, 0x1d1f23, 0x8f949a, 0x7a1b1f, 0x24406b, 0xf1f1ee, 0x4c5157, 0x2f4a3a, 0xb7a98c];
  const out = [];
  for (let i = 0; i < 32; i++) {
    if ([3, 9, 14, 20, 27].includes(i)) continue;
    const south = i >= 16;
    const kind = i % 11 === 4 ? 2 : i % 3 === 1 ? 1 : 0;
    out.push({ x: BAYS.x0 + ((i % 16) + 0.5) * BAYS.w, z: south ? BAYS.z1 - 2.55 : BAYS.z0 + 2.55, yaw: (south ? Math.PI : 0) + Math.sin(i * 7) * 0.025, kind, color: paint[(i * 5) % paint.length] });
  }
  return out;
}

export function innoutRetro(b: WorldBuilder): void {
  const k = new Kit();
  const stucco = vcMat(0.85);
  const satin = vcMat(0.45);
  const steel = vcMat(0.28, 0.75);
  const stone = vcMat(0.92);
  const box = (m: THREE.Material, color: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => k.box(m, color, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);

  // ---- the kitchen: a white box, its middle a step higher, a thin red line under the roof's edge
  const FRONT = 5.2; // (its first metres are the room seen through the windows)
  box(stucco, WHITE, FRONT, LEN, 0, WALL, -HALF, HALF);
  for (const s of [-1, 1]) box(stucco, WHITE, 0.25, FRONT, 0, WALL, s < 0 ? -HALF : HALF - 0.2, s < 0 ? -HALF + 0.2 : HALF);
  box(stucco, WHITE, 0.25, FRONT, 3.25, WALL, -HALF, HALF);
  box(stucco, WHITE, 9, 21, WALL, WALL + 0.95, -HALF + 0.4, HALF - 0.4);
  box(stucco, WHITE, -0.12, LEN + 0.12, WALL - 0.14, WALL + 0.1, -HALF - 0.12, HALF + 0.12);
  box(satin, RED, -0.02, LEN + 0.02, WALL - 0.24, WALL - 0.17, -HALF - 0.02, HALF + 0.02);
  box(satin, 0xcfccc4, 0.4, LEN - 0.4, WALL + 0.1, WALL + 0.13, -HALF + 0.3, HALF - 0.3);
  for (const [x, z, w] of [[3, 0.6, 1.6], [24.5, -0.7, 2.2], [15, 0, 2.4]] as const) box(steel, 0xb4b8bc, x - w / 2, x + w / 2, x === 15 ? WALL + 0.95 : WALL + 0.1, x === 15 ? WALL + 1.7 : WALL + 0.95, z - 0.7, z + 0.7);
  b.collider(0, LEN, -HALF, HALF, 0, WALL, true);
  for (const x of [2.5, 7, 11.5, 16, 20.5, 25]) for (const s of [-1, 1]) gooseneck(k, x, WALL + 0.1, s * (HALF - 0.15), s < 0 ? Math.PI : 0);
  // the back door and the two hatches of the lanes
  box(satin, RED, LEN, LEN + 0.04, 0.05, 2.2, -0.55, 0.55);
  for (const s of [-1, 1]) {
    for (const x of [8.5, 13]) {
      const [z0, z1] = s < 0 ? [-HALF - 0.05, -HALF] : [HALF, HALF + 0.05];
      box(satin, RED, x - 1.05, x + 1.05, 1.02, 2.45, z0, z1);
      box(glowMat(), 0xd8ccae, x - 0.96, x - 0.04, 1.12, 2.36, s < 0 ? z0 - 0.01 : z0, s < 0 ? z1 : z1 + 0.01);
      box(glowMat(), 0xcfc3a4, x + 0.04, x + 0.96, 1.12, 2.36, s < 0 ? z0 - 0.01 : z0, s < 0 ? z1 : z1 + 0.01);
      box(steel, 0xbfc3c8, x - 1, x + 1, 0.96, 1.02, s < 0 ? z0 - 0.28 : z1, s < 0 ? z0 : z1 + 0.28);
    }
  }

  // ---- the room behind the windows: tiled, a steel table, the grill at the back
  box(vcMat(0.5), 0xe9e6dd, 0.3, FRONT, 0, 0.12, -HALF + 0.2, HALF - 0.2);
  box(vcMat(0.4), 0xf3f1ea, FRONT - 0.06, FRONT, 0.12, 3.25, -HALF + 0.2, HALF - 0.2);
  box(satin, RED, FRONT - 0.09, FRONT - 0.05, 1.35, 1.6, -HALF + 0.2, HALF - 0.2);
  for (const z of [-1.7, 0, 1.7]) box(glowMat(), 0xf2ecdc, 1, 4.4, 3.22, 3.25, z - 0.14, z + 0.14);
  box(steel, 0xc2c6ca, FRONT - 0.85, FRONT - 0.09, 0.12, 0.98, -2.9, 0.4);
  box(satin, 0x1c1b1a, FRONT - 0.8, FRONT - 0.14, 0.98, 1.01, -2.7, 0.2);
  for (let i = 0; i < 12; i++) k.cyl(stucco, i % 3 ? 0x5a2f1a : 0xffc93a, FRONT - 0.65 + (i % 2) * 0.3, 1.02, -2.5 + Math.floor(i / 2) * 0.46, 0.055, 0.055, 0.02, 10);
  box(steel, 0xc2c6ca, FRONT - 0.85, FRONT - 0.09, 0.12, 0.98, 0.9, 2.9);
  for (const z of [1.3, 1.9, 2.5]) box(satin, 0xe7b445, FRONT - 0.7, FRONT - 0.25, 0.98, 1.05, z - 0.2, z + 0.2);
  box(steel, 0xb0b4b9, FRONT - 1.05, FRONT - 0.09, 2.35, 2.85, -3, 3);
  box(steel, 0xc2c6ca, 2.35, 3.05, 0.86, 0.92, -1.5, 1.5);
  for (const z of [-1.4, 1.4]) box(steel, 0x9a9ea4, 2.65, 2.75, 0.12, 0.86, z - 0.05, z + 0.05);
  for (const [i, c] of [0x6fae3c, 0xc23a28, 0xf0dfc0, 0xffc93a, 0xd99f4a].entries()) box(stucco, c, 2.5, 2.9, 0.92, 1, -1.35 + i * 0.52, -1 + i * 0.52);

  // ---- the west end: white piers, a sill of steel, three windows in red frames that lean out at the top
  box(stucco, WHITE, 0, 0.25, 0, 1.02, -HALF, HALF);
  box(satin, RED, -0.03, 0, 0.12, 0.22, -HALF, HALF);
  box(stucco, WHITE, 0, 0.25, 3.05, WALL, -HALF, HALF);
  box(steel, 0xc9cdd1, -0.42, 0.3, 1.02, 1.08, -HALF + 0.1, HALF - 0.1);
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.2, depthWrite: false });
  const lean = Math.atan2(0.32, 1.97);
  const bar = (z: number, w: number): void => k.box(satin, RED, -0.02, 2.065, z, 0.1, 2, w, 0, 0, lean);
  for (const z of WINDOWS) {
    for (const s of [-1, 1]) bar(z + s * 1.02, 0.09);
    bar(z + 0.18, 0.05);
    box(satin, RED, 0.08, 0.2, 1.08, 1.16, z - 1.06, z + 1.06);
    box(satin, RED, -0.24, -0.12, 2.98, 3.07, z - 1.06, z + 1.06);
    // the glass stops short of the sill on one side: that is where the tray comes through
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 1.35), glass);
    pane.rotation.order = 'YXZ';
    pane.rotation.x = -lean;
    b.add(pane, -0.075, 2.36, z, -Math.PI / 2);
  }
  for (const s of [-1, 1]) box(stucco, WHITE, 0, 0.25, 1.02, 3.05, s < 0 ? -HALF : 3.3, s < 0 ? -3.3 : HALF);
  // what each window is for, on white boards behind the glass, under the eave where the awning does not hide them
  const board = canvasTex(1024, 96, (g) => {
    g.fillStyle = '#f8f5ec';
    g.fillRect(0, 0, 1024, 96);
    g.fillStyle = '#b8161e';
    g.font = '800 44px Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const [text, x] of [['ORDER HERE', 170], ['ORDER HERE', 512], ['PICK UP', 854]] as const) g.fillText(text, x, 50);
  });
  b.add(new THREE.Mesh(new THREE.PlaneGeometry(6.6, 0.42), new THREE.MeshStandardMaterial({ map: board, roughness: 0.6, emissive: 0xffffff, emissiveMap: board, emissiveIntensity: 0.25 })), 0.12, 2.78, 0, -Math.PI / 2);

  // ---- the awnings: over the windows, over the north lane, and over the south lane to the patio's roof
  awning(k, [0, 3.95, -HALF - 0.5], [0, 3.95, HALF + 0.5], [-4.6, 2.9, -HALF - 0.5], [-4.6, 2.9, HALF + 0.5]);
  for (const z of [-HALF - 0.3, 0, HALF + 0.3]) post(-4.5, z, 2.9);
  awning(k, [0.3, 4, -HALF], [LEN, 4, -HALF], [0.3, 3.12, -8.3], [LEN, 3.12, -8.3]);
  awning(k, [LEN, 4, HALF], [0.3, 4, HALF], [LEN, 3.5, 8.2], [0.3, 3.5, 8.2]);
  for (let x = 0.6; x < LEN; x += 4.65) post(x, -8.2, 3.12);
  function post(x: number, z: number, top: number): void {
    k.cyl(satin, WHITE, x, top / 2, z, 0.05, 0.05, top, 8);
    b.collider(x - 0.07, x + 0.07, z - 0.07, z + 0.07, 0, top, true);
  }

  // ---- the patio: its flat white roof on round posts, lights under it, the low wall along the lane
  const { x0, x1, z0, z1, y } = PATIO;
  box(stucco, WHITE, x0, x1, y, y + 0.5, z0, z1);
  box(satin, RED, x0 - 0.02, x1 + 0.02, y + 0.36, y + 0.42, z0 - 0.02, z1 + 0.02);
  b.collider(x0, x1, z0, z1, y, y + 0.5, false);
  for (let x = x0 + 2.4; x < x1 - 1; x += 4.8) for (const z of [z0 + 0.35, z1 - 0.35]) if (z > z0 + 1 || x > GAP[1] || x < GAP[0]) post(x, z, y);
  for (let x = x0 + 2.4; x < x1; x += 4.8) for (const z of [z0 + 1.7, z1 - 1.7]) box(glowMat(), 0xffefcf, x + 1.9, x + 2.9, y - 0.03, y, z - 0.09, z + 0.09);
  box(stone, STONE, x0, x1, 0.02, 0.06, z0, z1);
  for (const [a, c] of [[x0, GAP[0]], [GAP[1], x1]] as const) {
    box(stucco, WHITE, a, c, 0, 0.85, z0 - 0.1, z0 + 0.12);
    b.collider(a, c, z0 - 0.1, z0 + 0.12, 0, 0.85, true);
  }
  TABLES.forEach((x, i) => picnicTable(b, k, x, TABLE_Z, { shade: false, seats: i >= FOR_GUESTS }));

  // ---- the walk to the windows between the lanes, its planters, the two palms that cross over it
  box(stone, STONE, -17.6, 0, 0.02, 0.06, -3.9, 3.9);
  const leaves = vcMat(0.9);
  for (const s of [-1, 1]) {
    const [a, c] = s < 0 ? [-3.9, -2.3] : [2.3, 3.9];
    box(stucco, WHITE, -17.4, -10.4, 0, 0.62, a, c);
    box(stone, 0x6a4a34, -17.2, -10.6, 0.62, 0.66, a + 0.2, c - 0.2);
    b.collider(-17.4, -10.4, a, c, 0, 0.62, true);
    for (let i = 0; i < 17; i++) k.add(new THREE.IcosahedronGeometry(0.2 + (i % 3) * 0.06, 0), leaves, [0x8a2f3c, 0x5f7a3a, 0xb0553a, 0x6f8a4a][i % 4], -17 + i * 0.39, 0.78, (a + c) / 2 + Math.sin(i * 2.3) * 0.42, i);
    const palm = new THREE.Group();
    palm.add(palmTree(9.6, false, s < 0 ? 4 : 7));
    palm.rotation.x = -s * 0.36;
    b.add(palm, -13.6 + s * 0.35, 0.4, s * 3.1);
  }
  for (const [px, pz, tall, n] of [[-6.5, -11.5, 7.5, 2], [6, -15.5, 8.5, 5], [17, -12, 7.8, 8], [28, -14, 8.2, 11], [38.6, 3.2, 7.4, 6]] as const) {
    b.add(palmTree(tall, false, n), px, 0, pz);
    b.collider(px - 0.2, px + 0.2, pz - 0.2, pz + 0.2, 0, tall, true);
  }
  // flowers and brush in beds between the lane and Russell Road
  for (let i = 0; i < 96; i++) {
    const [x, z] = [-20 + ((i * 37) % 96) * 0.62 + Math.sin(i * 5.1) * 0.5, -17.6 + ((i * 13) % 7) * 1.05 + Math.sin(i * 3.3) * 0.3];
    if (Math.abs(x + 10) < 3 && z > -14.5) continue;
    if (Math.abs(x - 13) < 3 && z > -14.5) continue;
    const r = 0.26 + ((i * 7) % 5) * 0.09;
    const plant = new THREE.IcosahedronGeometry(r, 1);
    plant.scale(1.15, 0.85, 1.15);
    k.add(plant, leaves, [0x6b7f3f, 0x9a3b34, 0x7f8d4c, 0xb8642f, 0x566f3a, 0x8d4a6a][i % 6], x, r * 0.6, z, i);
  }
  // the lot south of it: two rows of bays, nose to nose, between the arms of its aisle
  box(vcMat(0.95), 0x3b3c3f, BAYS.x0 - 0.6, BAYS.x1 + 0.6, 0.01, 0.03, BAYS.z0, BAYS.z1);
  const mid = (BAYS.z0 + BAYS.z1) / 2;
  box(vcMat(0.8), 0xd9d9d4, BAYS.x0, BAYS.x1, 0.03, 0.036, mid - 0.06, mid + 0.06);
  for (let x = BAYS.x0; x <= BAYS.x1 + 0.01; x += BAYS.w) box(vcMat(0.8), 0xd9d9d4, x - 0.05, x + 0.05, 0.03, 0.036, BAYS.z0 + 0.2, BAYS.z1 - 0.2);

  // red umbrellas on the street side of the north lane, as the photographs have them
  for (const x of [-10, 13]) picnicTable(b, k, x, -12, { shade: true, seats: true });

  // light at night: warm under the awning and the patio's roof
  b.light(0xffe6b8, 6, 16, -3.4, 2.5, 0, 0);
  for (const x of [-3, 10, 23, 33]) b.light(0xffe8c2, 12, 17, x, 2.6, TABLE_Z, 0);
  b.light(0xffe6b8, 16, 18, 10, 2.9, -5.8, 0);

  oldBoards(b, k);
  arrowSign(b, k, 21, -13.5, 0);
  k.flush(b.root);

  // ---- who orders where, who works inside
  const at = (x: number, z: number, h = 0): THREE.Vector3 => new THREE.Vector3(x, h, z);
  const tables: RestaurantTable[] = [];
  const walk = (GAP[0] + GAP[1]) / 2;
  for (const x of TABLES.slice(0, FOR_GUESTS)) for (const s of [-1, 1]) {
    tables.push({ pos: at(x + s * 0.72, TABLE_Z), yaw: (-s * Math.PI) / 2, taken: null, via: [at(walk, 2.6), at(walk, z0 + 1.3), at(x + s * 1.35, z0 + 1.3), at(x + s * 1.35, TABLE_Z)] });
  }
  const WEST = -Math.PI / 2;
  const staff: StaffSpot[] = [
    { pos: at(0.95, WINDOWS[0], 0.12), yaw: WEST, job: 'till' },
    { pos: at(0.95, WINDOWS[1], 0.12), yaw: WEST, job: 'till' },
    { pos: at(0.95, WINDOWS[2], 0.12), yaw: WEST, job: 'call' },
    { pos: at(FRONT - 1.35, -1.2, 0.12), yaw: Math.PI / 2, job: 'grill' },
    { pos: at(FRONT - 1.35, 1.9, 0.12), yaw: Math.PI / 2, job: 'fry' },
    { pos: at(1.95, 0.7, 0.12), yaw: Math.PI / 2, job: 'wrap' },
  ];
  b.zone('In-N-Out Burger', -17.6, x1, -HALF, z1);
  b.building(LEN / 2, 0, LEN, 2 * HALF, '#d81e2a', 'In-N-Out');
  b.staticMarkers.push({ x: -1, z: 0, color: '#ffc72c', glyph: '🍔', size: 3 });
  const def: RestaurantDef = {
    kind: 'innout',
    name: 'In-N-Out (Russell Road)',
    menu: INNOUT_MENU,
    counter: at(-0.85, WINDOWS[1]),
    pickup: at(-0.85, WINDOWS[2]),
    tables,
    queue: Array.from({ length: 8 }, (_, i) => at(-0.85 - i * 0.85, WINDOWS[0])),
    door: at(-18.4, 0),
    tail: [at(-9.4, 0), at(-8.2, WINDOWS[0])],
    waits: [at(-2.2, 3), at(-3.1, 3.1), at(-3.7, 2.2)],
    workers: staff.map((s) => s.pos),
    staff,
    bounds: { minX: -17.6, maxX: x1, minZ: -HALF - 0.6, maxZ: z1 },
    busy: 1,
    lineAtStart: 5,
  };
  b.restaurants.push(def);
}
