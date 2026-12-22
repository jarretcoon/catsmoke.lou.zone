import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import type { RestaurantDef, RestaurantTable, StaffSpot } from './food';
import { comboBoard, floorTile, menuBoard, neonScript, palmTile, whiteTile } from './innoutBoard';
import { INNOUT_MENU } from './innoutMenu';
import { glowMat, Kit, usableDoor, vcMat } from './interiorKit';
import { canvasTex } from './southKit';

/*
 * Inside an In-N-Out of the real-size map, one plan a store (`RoomPlan`), from free photos of the kitchens and counters: white tile with the red palm band, a
 * grey check floor for the guests and red quarry tile behind the counter, a steel counter, the menu and the yellow neon script on the tiled hood over it, and
 * an open kitchen with people at work. The old map's stores (food.ts buildInNOut) share one room of their own and stay as they are.
 *
 * Metres from the middle of the front: u along it, v into the room; the street is on the -v side (world -z).
 */

export interface RoomPlan {
  name: string;
  /** The middle of the front, at the floor. */
  x: number;
  z: number;
  width: number;
  depth: number;
  /** How wide the open door is. */
  door: number;
  /** v of the front edge of the counter. */
  counter: number;
  /** The tables: where, and whether somebody can sit on the door's side of it too. */
  tables: ReadonlyArray<readonly [u: number, v: number, both: boolean]>;
  /** The rows of tables' walkways: v of each, and u of the aisle they open to. */
  aisle: number;
  lanes: readonly number[];
  /** Where the line stands: along a wall, away from the register Lou goes to. */
  lineU: number;
  registers: readonly number[];
  /** Lou's register and where the trays come out. */
  order: number;
  pickup: number;
}

const H = 4.2;
const RED = 0xc4161c;
const STEEL = 0xb9bdc4;
const TILE = 0xf1f0ec;
const SEAT = 0.72;

/** A surface that repeats its picture every (rw, rh) metres. */
function tiled(k: Kit, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, rw: number, rh: number, ry: number, rx = 0): void {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / rw, (uv.getY(i) * h) / rh);
  k.add(g, m, 0xffffff, x, y, z, ry, rx);
}

function surface(t: THREE.CanvasTexture, rough: number): THREE.MeshStandardMaterial {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: rough });
}

/** A lit picture: a sign with a light behind it, not so bright that it washes out. */
const lit = (t: THREE.Texture, bright: number): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ map: t, vertexColors: true, color: new THREE.Color(bright, bright, bright) });

export function innoutRoom(b: WorldBuilder, p: RoomPlan): RestaurantDef {
  const k = new Kit();
  const { width: W, depth: D, counter: C } = p;
  const at = (u: number, v: number, y = 0): THREE.Vector3 => new THREE.Vector3(p.x + u, y, p.z + v);
  const matt = vcMat(0.75);
  const satin = vcMat(0.45);
  const metal = vcMat(0.28, 0.75);
  const glow = glowMat();
  const box = (m: THREE.Material, color: number, u: number, y: number, v: number, w: number, h: number, d: number, ry = 0, rx = 0, rz = 0): void => k.box(m, color, p.x + u, y, p.z + v, w, h, d, ry, rx, rz);
  const solid = (u: number, v: number, w: number, d: number, y0: number, y1: number, wall = true): void => void b.collider(p.x + u - w / 2, p.x + u + w / 2, p.z + v - d / 2, p.z + v + d / 2, y0, y1, wall);

  // ---- floor, walls, ceiling
  const tile = surface(whiteTile(), 0.3);
  const band = surface(palmTile(), 0.3);
  const guests = surface(floorTile('#8d8f92', '#5f6266', '#3a3c40'), 0.5);
  const quarry = surface(floorTile('#93432e', '#9d4a33', '#55281c'), 0.6);
  tiled(k, guests, p.x, 0.03, p.z + C / 2 + 0.2, W, C - 0.4, 1.2, 1.2, 0, -Math.PI / 2);
  tiled(k, quarry, p.x, 0.03, p.z + (C + D) / 2, W, D - C, 0.8, 0.8, 0, -Math.PI / 2);
  box(matt, 0xf5f3ee, 0, H + 0.1, D / 2, W, 0.2, D);
  for (const s of [-1, 1]) {
    box(matt, TILE, s * (W / 2 - 0.1), H / 2, D / 2 + 0.2, 0.2, H, D - 0.4);
    const x = p.x + s * (W / 2 - 0.205);
    const ry = (-s * Math.PI) / 2;
    tiled(k, tile, x, 0.5, p.z + D / 2, D - 0.4, 1, 1, 1, ry);
    tiled(k, band, x, 1.2, p.z + D / 2, D - 0.4, 0.4, 0.2, 0.4, ry);
    tiled(k, tile, x, 2, p.z + D / 2, D - 0.4, 1.2, 1, 1, ry);
    solid(s * (W / 2 - 0.1), D / 2, 0.2, D, 0, H);
  }
  box(matt, TILE, 0, H / 2, D - 0.1, W, H, 0.2);
  tiled(k, tile, p.x, H / 2, p.z + D - 0.205, W - 0.4, H, 1, 1, Math.PI);
  solid(0, D - 0.1, W, 0.2, 0, H);

  // the front: a low wall, glass, the open door in the middle
  const side = (W - p.door) / 2;
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2 });
  for (const s of [-1, 1]) {
    const u = s * (p.door / 2 + side / 2);
    box(matt, TILE, u, 0.4, 0.5, side, 0.8, 0.24);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(side, H - 0.8, 0.06), glass);
    b.add(pane, p.x + u, 0.8 + (H - 0.8) / 2, p.z + 0.5);
    solid(u, 0.5, side, 0.24, 0, H);
  }
  box(matt, TILE, 0, (3.2 + H) / 2, 0.5, p.door, H - 3.2, 0.24);
  solid(0, 0.5, p.door, 0.24, 3.2, H);
  usableDoor(p.x, p.z + 0.5, 0, -1, 0, 1.5, 1.5);

  // ---- the counter, tiled in front, steel on top; the registers face the staff
  box(matt, TILE, 0, 0.5, C + 0.35, W - 0.4, 1, 0.6);
  tiled(k, tile, p.x, 0.32, p.z + C + 0.045, W - 0.4, 0.44, 1, 1, Math.PI);
  tiled(k, band, p.x, 0.74, p.z + C + 0.045, W - 0.4, 0.4, 0.2, 0.4, Math.PI);
  box(satin, 0x33353a, 0, 0.05, C + 0.045, W - 0.4, 0.1, 0.03);
  box(metal, STEEL, 0, 1.03, C + 0.35, W - 0.4, 0.06, 0.8);
  solid(0, C + 0.35, W - 0.4, 0.7, 0, 1.06);
  for (const u of p.registers) {
    box(satin, 0x24262b, u, 1.16, C + 0.42, 0.34, 0.2, 0.3);
    box(satin, 0x24262b, u, 1.38, C + 0.4, 0.36, 0.26, 0.05, 0, 0.25);
    k.add(new THREE.PlaneGeometry(0.3, 0.2), glow, 0x9fb9c9, p.x + u, 1.385, p.z + C + 0.43, 0, 0.25);
    box(satin, 0x2c2e33, u - 0.32, 1.12, C + 0.2, 0.09, 0.14, 0.14, 0, 0.5); // the card reader, to the guest
  }
  box(satin, RED, p.pickup, 1.07, C + 0.35, 1.5, 0.02, 0.62); // where the trays are handed over
  sign(k, b, 'PICK UP', p.x + p.pickup, 2.38, p.z + C + 0.04, 1.2, 0.26);

  // ---- the hood over the counter: tile, the menu, the neon script
  const hood = C + 0.35;
  box(matt, TILE, 0, (2.55 + H) / 2, hood + 0.15, W - 0.4, H - 2.55, 0.5);
  tiled(k, tile, p.x, (2.55 + H) / 2, p.z + hood - 0.105, W - 0.4, H - 2.55, 1, 1, Math.PI);
  box(metal, 0x8f939a, 0, 2.53, hood + 0.15, W - 0.4, 0.05, 0.56);
  const show = (t: THREE.Texture, u: number, y: number, w: number, h: number, bright: number): void => {
    box(satin, 0x8e1016, u, y, hood - 0.14, w + 0.12, h + 0.12, 0.08);
    k.add(new THREE.PlaneGeometry(w, h), lit(t, bright), 0xffffff, p.x + u, y, p.z + hood - 0.185, Math.PI);
  };
  show(menuBoard(), p.order, 3.3, 2.4, 1.2, 0.62);
  show(comboBoard(), p.order - 2.25, 3.3, 1.8, 1.2, 0.62);
  k.add(new THREE.PlaneGeometry(2.7, 0.9), lit(neonScript(), 0.8), 0xffffff, p.x + p.pickup, 3.35, p.z + hood - 0.115, Math.PI);

  // ---- the kitchen: the grill and the fryers on the back wall under a steel hood, the dressing table in the middle
  const back = D - 0.65;
  const grillU = -W / 4;
  const fryU = W / 6;
  box(metal, STEEL, grillU, 0.45, back, 3.4, 0.9, 0.8);
  box(satin, 0x1d1c1b, grillU, 0.92, back, 3.2, 0.03, 0.7);
  for (let i = 0; i < 14; i++) k.cyl(matt, i % 3 ? 0x5a2f1a : 0xffc93a, p.x + grillU - 1.35 + (i % 7) * 0.45, 0.945, p.z + back - 0.15 + Math.floor(i / 7) * 0.28, 0.055, 0.055, 0.014, 12);
  for (let i = 0; i < 4; i++) {
    const u = fryU - 0.9 + i * 0.6;
    box(metal, STEEL, u, 0.45, back, 0.56, 0.9, 0.8);
    box(satin, 0x9a6a1c, u, 0.905, back, 0.46, 0.02, 0.6);
    if (i % 2 === 0) {
      box(metal, 0x8a8d93, u, 0.95, back, 0.36, 0.1, 0.42);
      box(matt, 0xeebb48, u, 1.01, back, 0.32, 0.03, 0.38);
    }
    box(satin, RED, u, 1.02, back - 0.42, 0.03, 0.03, 0.4);
  }
  box(metal, STEEL, (grillU + fryU) / 2, 2.35, back + 0.05, fryU - grillU + 3.6, 0.5, 1.0, 0, 0.0);
  solid((grillU + fryU) / 2, back, fryU - grillU + 3.4, 0.8, 0, 0.95);
  const table = (C + D) / 2 + 0.2;
  box(metal, STEEL, -0.6, 0.45, table, 5.2, 0.9, 0.8);
  solid(-0.6, table, 5.2, 0.8, 0, 0.95);
  for (const [i, color] of [0x6fae3c, 0xc23a28, 0xf0dfc0, 0xffc93a, 0xe79a5a, 0xd99f4a, 0xd99f4a].entries()) box(matt, color, -2.7 + i * 0.52, 0.94, table + 0.16, 0.4, 0.08, 0.3);
  for (let i = 0; i < 5; i++) box(matt, 0xf4f1e8, 1.2 + (i % 2) * 0.35, 0.93 + Math.floor(i / 2) * 0.05, table - 0.1, 0.28, 0.05, 0.2);
  box(metal, 0x9da1a8, -0.6, 1.75, table + 0.2, 5.2, 0.03, 0.4); // the shelf of cups and boxes
  for (const u of [-3.1, 1.9]) box(metal, 0x9da1a8, u, 1.33, table + 0.3, 0.04, 0.84, 0.04);
  for (let i = 0; i < 9; i++) k.cyl(matt, i % 2 ? 0xf8f6f0 : RED, p.x - 2.9 + i * 0.22, 1.9, p.z + table + 0.2, 0.045, 0.045, 0.26, 10);
  for (let i = 0; i < 5; i++) box(matt, 0xc89a62, 0 + i * 0.36, 1.86, table + 0.2, 0.3, 0.2, 0.26);
  // sacks of potatoes, whole ones, under the end wall
  for (let i = 0; i < 6; i++) box(matt, i % 2 ? 0xb58a57 : 0xa67c4b, W / 2 - 0.75, 0.15 + Math.floor(i / 2) * 0.26, D - 3.2 + (i % 2) * 0.75, 0.75, 0.25, 0.68, (i % 3) * 0.05);
  solid(W / 2 - 0.75, D - 2.8, 0.8, 1.5, 0, 0.85);

  // ---- light: flat panels in the ceiling
  for (const v of [2.2, 5.0, 7.6, C + 2, C + 4.6]) for (const u of [-W / 3.4, 0, W / 3.4]) box(glow, 0xe9e6dc, u, H - 0.01, v, 1.2, 0.02, 0.6);
  b.light(0xfff6e8, 12, 20, p.x, H - 0.6, p.z + C - 2.5, 0.9);

  // ---- tables
  const tables: RestaurantTable[] = [];
  for (const [u, v, both] of p.tables) {
    box(satin, 0xf4f2ec, u, 0.745, v, 0.9, 0.03, 0.74);
    box(satin, RED, u, 0.725, v, 0.92, 0.03, 0.76);
    k.cyl(metal, STEEL, p.x + u, 0.37, p.z + v, 0.04, 0.04, 0.7, 8);
    k.cyl(metal, STEEL, p.x + u, 0.03, p.z + v, 0.24, 0.26, 0.03, 14);
    solid(u, v, 0.86, 0.7, 0, 0.76);
    for (const s of both ? [1, -1] : [1]) {
      chair(k, p.x + u, p.z + v + s * SEAT, s === 1 ? Math.PI : 0);
      const lane = v + s * 1.2;
      tables.push({ pos: at(u, v + s * SEAT), yaw: s === 1 ? Math.PI : 0, taken: null, via: [at(p.aisle, lane), at(u, lane)] });
    }
  }
  k.flush(b.root);

  // ---- who stands where
  const front = C - 0.85;
  const line: THREE.Vector3[] = [];
  for (let i = 0; i < 8; i++) line.push(at(p.lineU, front - i * 0.85));
  const staff: StaffSpot[] = [
    { pos: at(p.registers[0], C + 1.05), yaw: Math.PI, job: 'till' },
    { pos: at(p.order, C + 1.05), yaw: Math.PI, job: 'till' },
    { pos: at(p.pickup, C + 1.05), yaw: Math.PI, job: 'call' },
    { pos: at(grillU, back - 0.8), yaw: 0, job: 'grill' },
    { pos: at(fryU - 0.3, back - 0.85), yaw: 0, job: 'fry' },
    { pos: at(-1.6, table + 0.75), yaw: Math.PI, job: 'wrap' },
    { pos: at(1.3, table - 0.8), yaw: 0, job: 'carry', to: at(p.pickup - 0.9, C + 1.15) },
  ];
  b.zone(p.name, p.x - W / 2, p.x + W / 2, p.z, p.z + D);
  b.building(p.x, p.z + D / 2, W, D, '#d81e2a', 'In-N-Out');
  b.staticMarkers.push({ x: p.x, z: p.z, color: '#ffc72c', glyph: '🍔', size: 3 });
  return {
    kind: 'innout',
    name: p.name,
    menu: INNOUT_MENU,
    counter: at(p.order, front),
    pickup: at(p.pickup, front),
    tables,
    queue: line,
    door: at(0, -0.8),
    // the way in from the door to the end of the line
    tail: [at(p.aisle, p.lanes[0]), at(p.lineU, p.lanes[0])],
    // whoever waits for a number stands against the side wall, clear of the counter
    waits: [at(W / 2 - 0.75, C - 0.7), at(W / 2 - 0.75, C - 1.5), at(W / 2 - 1.5, C - 1.2)],
    workers: staff.map((s) => s.pos),
    staff,
    bounds: { minX: p.x - W / 2, maxX: p.x + W / 2, minZ: p.z, maxZ: p.z + D },
    busy: 1,
    lineAtStart: 6,
  };
}

/** A red chair on steel legs; whoever sits on it looks along `yaw`. The seat is 0.45 m up. */
function chair(k: Kit, x: number, z: number, yaw: number): void {
  k.at(x, 0, z, yaw, () => {
    const metal = vcMat(0.28, 0.75);
    const satin = vcMat(0.45);
    k.box(satin, RED, 0, 0.43, 0.02, 0.42, 0.04, 0.42);
    k.box(satin, RED, 0, 0.74, -0.2, 0.42, 0.3, 0.03, 0, -0.1);
    for (const [dx, dz] of [
      [-0.18, 0.2],
      [0.18, 0.2],
      [-0.18, -0.17],
      [0.18, -0.17],
    ])
      k.cyl(metal, STEEL, dx, dz < 0 ? 0.42 : 0.21, dz, 0.012, 0.012, dz < 0 ? 0.84 : 0.42, 6);
  });
}

function sign(k: Kit, b: WorldBuilder, text: string, x: number, y: number, z: number, w: number, h: number): void {
  const t = canvasTex(512, Math.round((512 * h) / w), (ctx, cw, ch) => {
    ctx.fillStyle = '#c4161c';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${ch * 0.72}px "Arial Narrow", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(text, cw / 2, ch * 0.76);
  });
  k.box(vcMat(0.45), 0x8e1016, x, y, z + 0.03, w + 0.04, h + 0.04, 0.04);
  b.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: 0xc8c8c8 })), x, y, z, Math.PI);
}

/** The LINQ Promenade's (Ste L24): 14 m of front, the line along the west wall, the pickup end to the east. */
export const LINQ_PLAN: RoomPlan = {
  name: 'In-N-Out (LINQ Promenade)',
  x: 100,
  z: -97,
  width: 14,
  depth: 16.5,
  door: 4,
  counter: 9.4,
  tables: [
    [3.2, 2.1, true],
    [5.6, 2.1, true],
    [-3.0, 2.1, false],
    [3.2, 4.5, true],
    [5.6, 4.5, false],
    [-3.0, 4.5, true],
    [3.2, 6.9, false],
    [5.6, 6.9, false],
    [-3.0, 6.9, false],
  ],
  aisle: 0.2,
  lanes: [0.95, 3.3, 5.7, 8.1],
  lineU: -5.5,
  registers: [-5.5, -2.6, 0.5],
  order: 0.5,
  pickup: 4.4,
};
