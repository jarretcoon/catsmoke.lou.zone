import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { clayTileMat, inNOutLogo, palmValance } from './food';
import type { RoomPlan } from './innoutRoom';
import { Kit, vcMat } from './interiorKit';
import { palmTree } from './props';
import { canvasTex } from './southKit';

/*
 * A freestanding In-N-Out of the real-size map, from outside, after free photos of the one at 4888 Dean Martin Drive: a long white box with a cornice and a
 * red band, the entry tower with a tile roof and the arrow on its short front, red awnings, picnic tables under red umbrellas along the sunny side, palms,
 * and the arrow sign on its pole. The room inside is innoutRoom.ts; it stands in the front part, and the front's door and windows open into it.
 *
 * Metres from the middle of the front, like the room: u along it, v into the building; the parking lot is on the -v side.
 */

export interface StorePlan {
  /** Half the front, and how deep the building is. */
  half: number;
  depth: number;
  /** The part of the building behind that: narrower, for deliveries (u from, u to, how far back). */
  back: readonly [u0: number, u1: number, v1: number];
  address: string;
  /** Which side the tables are on, and where each stands: u, v. */
  tables: ReadonlyArray<readonly [u: number, v: number]>;
  palms: ReadonlyArray<readonly [u: number, v: number, tall: number]>;
  /** The paving round the front and the tables: its corners. */
  paving: ReadonlyArray<readonly [u: number, v: number]>;
  /** The sign on the pole: where, and which way it looks. */
  sign: readonly [u: number, v: number, yaw: number];
  /** A tower with a stepped cornice, like the newer ones, instead of the tile roof. */
  cornice?: boolean;
  /** The drive-thru windows: v of each. */
  drive?: readonly number[];
  /** White posts with red bands between the tables and the cars. */
  posts?: ReadonlyArray<readonly [u: number, v: number]>;
}

const WALL = 5.8;
const TOWER = 7.7;
const STUCCO = 0xf3efe6;
const RED = 0xc4161c;
const DOOR = 3;
/** The front windows: from what u to what u, on both sides of the door. */
const PANE = [3.05, 6.25, 1.35, 3.05] as const;
/** The front wall is this thick; the room begins behind it (gameplay/insides.ts). */
const FRONT = 0.3;

const glassMat = (): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2 });

export function innoutStore(b: WorldBuilder, p: StorePlan): void {
  const k = new Kit();
  const { half: U, depth: V } = p;
  const wall = vcMat(0.85);
  const satin = vcMat(0.45);
  const metal = vcMat(0.35, 0.6);
  const box = (m: THREE.Material, color: number, u0: number, u1: number, y0: number, y1: number, v0: number, v1: number): void => k.box(m, color, (u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2, u1 - u0, y1 - y0, v1 - v0);
  const solid = (u0: number, u1: number, v0: number, v1: number, top: number, from = 0): void => void b.collider(u0, u1, v0, v1, from, top, true);
  const night = new THREE.MeshStandardMaterial({ color: 0x27323c, vertexColors: true, emissive: 0xffe6bd, emissiveIntensity: 0, roughness: 0.12, metalness: 0.4 });
  b.nightGlow(night, 0, 0.85);

  // ---- the box: side and back walls, the narrow part behind, the roof
  for (const s of [-1, 1]) box(wall, STUCCO, s < 0 ? -U : U - 0.3, s < 0 ? -U + 0.3 : U, 0, WALL, 0, V);
  box(wall, STUCCO, -U + 0.3, U - 0.3, 0, WALL, V - 0.3, V);
  box(wall, 0xd9d5cc, -U + 0.3, U - 0.3, WALL - 0.75, WALL - 0.6, 0.3, V - 0.3);
  solid(-U, U, 0, V, WALL);
  const [b0, b1, bv] = p.back;
  box(wall, STUCCO, b0, b1, 0, WALL - 1.2, V, bv);
  box(wall, STUCCO, b0 - 0.12, b1 + 0.12, WALL - 1.4, WALL - 1.1, V, bv + 0.12);
  solid(b0, b1, V, bv, WALL - 1.2);

  // ---- the front wall, open at the door and the two windows
  box(wall, STUCCO, -U + 0.3, U - 0.3, DOOR + 0.3, WALL, 0, FRONT);
  for (const s of [-1, 1]) {
    const put = (u0: number, u1: number, y0: number, y1: number, v0 = 0, v1 = FRONT, m = wall, color = STUCCO): void => box(m, color, s < 0 ? -u1 : u0, s < 0 ? -u0 : u1, y0, y1, v0, v1);
    const [w0, w1, y0, y1] = PANE;
    put(DOOR / 2, w0, 0, DOOR + 0.3);
    put(w0, w1, 0, y0);
    put(w0, w1, y1, DOOR + 0.3);
    put(w1, U - 0.3, 0, DOOR + 0.3);
    for (const [a, c] of [[w0, w0 + 0.07], [(w0 + w1) / 2 - 0.035, (w0 + w1) / 2 + 0.035], [w1 - 0.07, w1]]) put(a, c, y0, y1, 0.08, 0.16, metal, 0xe8e8ea);
    for (const y of [y0, y1 - 0.07]) put(w0, w1, y, y + 0.07, 0.08, 0.16, metal, 0xe8e8ea);
    b.add(new THREE.Mesh(new THREE.BoxGeometry(w1 - w0, y1 - y0, 0.03), glassMat()), (s * (w0 + w1)) / 2, (y0 + y1) / 2, 0.12);
    // what one sees through it from far off, before the room is there: it stands in the room's own space and goes when the room comes
    put(w0 - 0.2, w1 + 0.2, y0 - 0.2, y1 + 0.2, FRONT + 0.1, FRONT + 0.14, night, 0xffffff);
  }

  // ---- the doors: two leaves in a steel frame with glass over them. In the doorway, so they stand open while the room is there
  box(metal, 0xdcdde0, -DOOR / 2, DOOR / 2, 2.35, 2.45, 0.05, 0.15);
  for (const u of [-DOOR / 2 + 0.04, -0.9, 0, 0.9, DOOR / 2 - 0.04]) box(metal, 0xdcdde0, u - 0.04, u + 0.04, 0.07, DOOR + 0.3, 0.05, 0.15);
  box(metal, 0xdcdde0, -DOOR / 2, DOOR / 2, 0.07, 0.3, 0.05, 0.15);
  box(night, 0xffffff, -DOOR / 2, DOOR / 2, 0.07, DOOR + 0.3, 0.16, 0.2);

  // ---- the red band low on the walls, the cornice, the red line under it
  const band = (y0: number, y1: number, out: number, m: THREE.Material, color: number, sides = true): void => {
    for (const s of [-1, 1]) {
      if (sides) box(m, color, s < 0 ? -U - out : U, s < 0 ? -U : U + out, y0, y1, -out, V + out);
      const [a, c] = y0 < DOOR ? [2.62, U] : [0, U];
      box(m, color, s < 0 ? -c : a, s < 0 ? -a : c, y0, y1, -out, 0);
    }
    box(m, color, -U, U, y0, y1, V, V + out);
  };
  band(0.92, 1.22, 0.03, satin, RED);
  band(WALL - 0.16, WALL, 0.26, wall, STUCCO);
  band(WALL - 0.36, WALL - 0.16, 0.14, wall, STUCCO);
  band(WALL - 0.95, WALL - 0.9, 0.025, satin, 0xcfc9bc);

  // ---- the entry tower round the door
  const T = 2.6;
  for (const s of [-1, 1]) {
    const [a, c] = s < 0 ? [-T, -DOOR / 2] : [DOOR / 2, T];
    box(wall, STUCCO, a, c, 0, TOWER, -0.55, 0);
    box(satin, RED, a, c, 0.92, 1.22, -0.58, -0.55);
    solid(a, c, -0.55, 0, TOWER);
  }
  box(wall, STUCCO, -DOOR / 2, DOOR / 2, DOOR + 0.3, TOWER, -0.55, 0);
  solid(-DOOR / 2, DOOR / 2, -0.55, 0, TOWER, DOOR + 0.3);
  box(wall, STUCCO, -T, T, WALL - 0.4, TOWER, 0, 4.6);
  box(wall, STUCCO, -T - 0.3, T + 0.3, TOWER, TOWER + 0.22, -0.85, 4.9);
  if (p.cornice) {
    // three steps out, a hair of red under them, and the flat roof inside
    [[0.22, 0.16, 0.42], [0.38, 0.2, 0.56], [0.58, 0.26, 0.72]].forEach(([y, h, out]) => box(wall, y > 0.5 ? 0xe9e2d2 : STUCCO, -T - out, T + out, TOWER + y, TOWER + y + h, -0.55 - out, 4.6 + out));
    box(satin, RED, -T - 0.02, T + 0.02, TOWER - 0.32, TOWER - 0.27, -0.57, 4.62);
    for (const s of [-1, 1]) for (const [y, h, out] of [[0, 0.14, 0.3], [0.14, 0.2, 0.44]]) box(wall, STUCCO, s < 0 ? -U - out : U, s < 0 ? -U : U + out, WALL + y, WALL + y + h, -out, V + out);
    for (const s of [-1, 1]) for (const [y, h, out] of [[0, 0.14, 0.3], [0.14, 0.2, 0.44]]) box(wall, STUCCO, s < 0 ? -U : T + 0.02, s < 0 ? -T - 0.02 : U, WALL + y, WALL + y + h, -out, 0.3);
  } else {
    const roof = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
    roof.rotateY(Math.PI / 4);
    roof.scale(2 * T + 0.9, 1.35, 6);
    const tiles = new THREE.Mesh(roof, clayTileMat());
    tiles.castShadow = true;
    b.add(tiles, 0, TOWER + 0.22 + 1.35 / 2, 2);
  }

  // ---- the arrow on the tower, and again at the back of both long sides, on a panel that stands a little proud
  const logo = new THREE.MeshStandardMaterial({ map: inNOutLogo(), transparent: true, roughness: 0.45, emissive: 0xffffff, emissiveMap: inNOutLogo(), emissiveIntensity: 0.05 });
  b.nightGlow(logo, 0.05, 1.1);
  const mark = (u: number, y: number, v: number, w: number, yaw: number): void => void b.add(new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.75), logo), u, y, v, yaw);
  mark(0, 5.6, -0.58, 3.1, Math.PI);
  for (const s of [-1, 1]) {
    box(wall, STUCCO, s < 0 ? -U - 0.3 : U, s < 0 ? -U : U + 0.3, 0, WALL + 0.35, V - 6, V - 1.2);
    box(wall, STUCCO, s < 0 ? -U - 0.6 : U, s < 0 ? -U : U + 0.6, WALL + 0.35, WALL + 0.55, V - 6.3, V - 0.9);
    box(satin, RED, s < 0 ? -U - 0.33 : U, s < 0 ? -U : U + 0.33, 0.92, 1.22, V - 6.03, V - 1.17);
    solid(s < 0 ? -U - 0.3 : U, s < 0 ? -U : U + 0.3, V - 6, V - 1.2, WALL);
    mark(s * (U + 0.33), 4.3, V - 3.6, 2.6, (s * Math.PI) / 2);
  }
  const plate = canvasTex(256, 96, (ctx) => {
    ctx.clearRect(0, 0, 256, 96);
    ctx.fillStyle = '#c4161c';
    ctx.font = 'bold 84px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.address, 128, 52);
  });
  b.add(new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.36), new THREE.MeshStandardMaterial({ map: plate, transparent: true, roughness: 0.6 })), -2.05, 3.55, -0.565, Math.PI);

  // ---- awnings: over the front windows, over the windows on the tables' side, over the two windows of the drive-thru lane
  const cloth = palmValance().clone();
  cloth.wrapS = THREE.RepeatWrapping;
  cloth.needsUpdate = true;
  const valance = new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.75, vertexColors: true });
  const awning = (u: number, v: number, w: number, y: number, yaw: number): void =>
    k.at(u, y, v, yaw, () => {
      k.box(satin, RED, 0, 0.55, 0.5, w, 0.05, 1.45, 0, 0.82);
      for (const s of [-1, 1]) k.box(satin, 0xa81218, s * (w / 2 - 0.02), 0.45, 0.35, 0.03, 0.75, 0.7);
      const g = new THREE.PlaneGeometry(w, 0.32);
      const uv = g.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * w) / 1.3);
      k.add(g, valance, 0xffffff, 0, -0.1, 1.0);
    });
  const mid = (PANE[0] + PANE[1]) / 2;
  for (const s of [-1, 1]) awning(s * mid, 0, PANE[1] - PANE[0] + 0.5, 3.2, Math.PI);
  const side = Math.sign(p.tables[0][0]);
  const pane = (s: number, v: number, w: number, y0: number, y1: number): void => {
    box(metal, 0xe8e8ea, s < 0 ? -U - 0.05 : U, s < 0 ? -U : U + 0.05, y0 - 0.07, y1 + 0.07, v - w / 2 - 0.07, v + w / 2 + 0.07);
    box(night, 0xffffff, s < 0 ? -U - 0.07 : U + 0.05, s < 0 ? -U - 0.05 : U + 0.07, y0, y1, v - w / 2, v + w / 2);
  };
  for (const v of [2.6, 6.4, 10.2]) {
    pane(side, v, 2.6, 1.35, 3.05);
    awning(side * U, v, 3.0, 3.2, (side * Math.PI) / 2);
  }
  for (const v of p.drive ?? [13.5, 17.5]) {
    pane(-side, v, 1.7, 1.3, 2.5);
    awning(-side * U, v, 2.2, 2.75, (-side * Math.PI) / 2);
  }

  // ---- the paving, the tables under their umbrellas, the palms
  const paving = new THREE.ShapeGeometry(new THREE.Shape(p.paving.map(([u, v]) => new THREE.Vector2(u, -v))));
  paving.rotateX(-Math.PI / 2);
  k.add(paving, vcMat(0.95), 0xb9b2a4, 0, 0.045, 0);
  box(vcMat(0.95), 0xb9b2a4, -DOOR / 2, DOOR / 2, 0, 0.045, 0, FRONT + 0.1);
  for (const [u, v] of p.tables) picnicTable(b, k, u, v);
  p.palms.forEach(([u, v, tall], i) => {
    b.add(palmTree(tall, false, i + 3), u, 0, v);
    solid(u - 0.22, u + 0.22, v - 0.22, v + 0.22, tall);
  });

  for (const [u, v] of p.posts ?? []) {
    k.cyl(satin, 0xf4f2ec, u, 0.52, v, 0.085, 0.085, 1.04, 12);
    for (const [y, h] of [[0.86, 0.12], [0.68, 0.05]]) k.cyl(satin, RED, u, y, v, 0.09, 0.09, h, 12);
    solid(u - 0.1, u + 0.1, v - 0.1, v + 0.1, 1.04);
  }

  pole(b, k, p.sign);
  k.flush(b.root);
}

/** A concrete picnic table: the top, a bench on each long side (he can sit on either, unless the restaurant seats people there), a red umbrella. Its length
 *  runs along v. */
export function picnicTable(b: WorldBuilder, k: Kit, u: number, v: number, { shade = true, seats = true } = {}): void {
  const stone = vcMat(0.9);
  const satin = vcMat(0.5);
  k.box(stone, 0xcfc3ae, u, 0.73, v, 0.76, 0.08, 1.8);
  k.box(stone, 0xbfb29c, u, 0.35, v, 0.35, 0.7, 0.9);
  b.collider(u - 0.38, u + 0.38, v - 0.9, v + 0.9, 0, 0.77, true);
  for (const s of [-1, 1]) {
    k.box(stone, 0xcfc3ae, u + s * 0.72, 0.43, v, 0.3, 0.08, 1.8);
    for (const e of [-0.6, 0.6]) k.box(stone, 0xbfb29c, u + s * 0.72, 0.2, v + e, 0.22, 0.4, 0.16);
    if (seats) b.seat({ kind: 'bench', x: u + s * 0.72, y: 0, z: v, h: 0.47, yaw: (-s * Math.PI) / 2, exitBack: true });
  }
  if (!shade) return;
  k.cyl(satin, 0xf2f2f0, u, 1.35, v, 0.03, 0.03, 2.4, 8);
  // eight panels, red and white by turns, and the drop at the rim
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const panel = new THREE.ConeGeometry(1.35, 0.5, 1, 1, true, a, Math.PI / 4);
    k.add(panel, umbrella(), i % 2 ? RED : 0xd8222c, u, 2.55, v);
    k.add(new THREE.CylinderGeometry(1.35, 1.35, 0.14, 1, 1, true, a, Math.PI / 4), umbrella(), i % 2 ? RED : 0xf4f1ea, u, 2.23, v);
  }
}

let cloth: THREE.MeshStandardMaterial | null = null;
const umbrella = (): THREE.MeshStandardMaterial => (cloth ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }));

/** The roadside sign: a dark red box with the name in white on both faces, and the yellow arrow that comes up from under it and bends over its top. */
function pole(b: WorldBuilder, k: Kit, [u, v, yaw]: StorePlan['sign']): void {
  const satin = vcMat(0.45);
  const name = canvasTex(1024, 512, (ctx) => {
    ctx.fillStyle = '#7e141b';
    ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 218px "Arial Narrow", Arial, sans-serif';
    ctx.fillText('IN-N-OUT', 512, 150, 930);
    ctx.fillText('BURGER', 512, 372, 930);
  });
  const face = new THREE.MeshStandardMaterial({ map: name, emissiveMap: name, emissive: 0xffffff, emissiveIntensity: 0.05, roughness: 0.5 });
  const arrow = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffc72c, emissiveIntensity: 0.05, roughness: 0.5 });
  b.nightGlow(face, 0.05, 0.9);
  b.nightGlow(arrow, 0.05, 0.75);
  const Y = 8.4;
  const YELLOW = 0xf2c61f;
  k.at(u, 0, v, yaw, () => {
    k.cyl(satin, 0xe9e7e2, 0, Y / 2, 0, 0.27, 0.27, Y, 14);
    k.box(satin, 0x7e141b, 0, Y, 0, 5.4, 2.7, 0.95);
    /** A length of the arrow from one point of the sign's face to another. */
    const run = (x0: number, y0: number, x1: number, y1: number, depth: number): void => k.box(arrow, YELLOW, (x0 + x1) / 2, Y + (y0 + y1) / 2, 0, Math.hypot(x1 - x0, y1 - y0), 0.8, depth, 0, 0, Math.atan2(y1 - y0, x1 - x0));
    run(-0.9, -2.35, -2.35, 2.95, 0.8);
    run(-2.5, 2.85, 2.2, 1.85, 0.8);
    const head = new THREE.CylinderGeometry(1.05, 1.05, 0.8, 3, 1);
    head.rotateX(Math.PI / 2); // a triangle in the sign's plane
    head.rotateZ(-Math.PI / 2 + Math.atan2(-1, 4.7));
    k.add(head, arrow, YELLOW, 2.55, Y + 1.78, 0);
  });
  for (const s of [1, -1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.5), face);
    b.add(m, u + Math.sin(yaw) * 0.485 * s, Y, v + Math.cos(yaw) * 0.485 * s, yaw + (s < 0 ? Math.PI : 0));
  }
  b.collider(u - 0.3, u + 0.3, v - 0.3, v + 0.3, 0, Y - 1.35, true);
}

/** 4888 Dean Martin Drive: 13.7 m of front to the west, 28 m deep; the tables along the south side, the drive-thru lane along the north. */
export const DEAN_MARTIN_STORE: StorePlan = {
  half: 6.85,
  depth: 28.1,
  back: [-3.75, 4.85, 31.4],
  address: '4888',
  tables: [
    [-8.75, 2],
    [-8.75, 6.2],
    [-8.75, 10.4],
    [-8.75, 14.6],
    [-8.75, 18.8],
    [-4.8, -3.2],
  ],
  palms: [
    [-7.9, -2.2, 9.5],
    [-9.4, 12.5, 11],
    [-9.4, 22.5, 9],
  ],
  paving: [
    [10.6, -1.5],
    [-10.2, -8.4],
    [-10.2, 28.1],
    [-6.85, 28.1],
    [-6.85, 0],
    [6.85, 0],
    [6.85, 3],
    [8.2, 3],
  ],
  sign: [-30, -28.2, 0],
};

/** 4705 University Road, on the corner of the university's campus: 13.4 m of front to the east, tables before it, the drive-thru lane round the back. */
export const UNLV_STORE: StorePlan = {
  half: 6.7,
  depth: 20,
  back: [-6.1, 6.1, 23],
  address: '4705',
  tables: [
    [-4.7, -2.9],
    [3.4, -2.9],
    [6.1, -2.9],
  ],
  palms: [],
  paving: [
    [8.3, -5.5],
    [-8.3, -5.5],
    [-8.3, 7],
    [-6.7, 7],
    [-6.7, 0],
    [6.7, 0],
    [6.7, 7],
    [8.3, 7],
  ],
  sign: [-2.4, -14.6, Math.PI / 2],
  cornice: true,
  drive: [7.6, 11.4],
  posts: [-7.7, -5.8, -3.9, -2, 0, 2, 3.9, 5.8, 7.7].map((u) => [u, -5] as const),
};

/**
 * The west front of the one on BLVD's roof, for as long as its room is there: the wall behind the painted windows is open under the awning (insides.ts), and
 * these are its frames, the doors' posts, and the board over them on the inside. v is where the old wall stood.
 */
export function blvdFront(b: WorldBuilder): void {
  const k = new Kit();
  const metal = vcMat(0.35, 0.6);
  const wall = vcMat(0.85);
  const HALF = 6.5;
  const TOP = 2.72;
  const bar = (u0: number, u1: number, y0: number, y1: number, m = metal, color = 0x3a3d42, v0 = 0.02, v1 = 0.12): void => k.box(m, color, (u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2, u1 - u0, y1 - y0, v1 - v0);
  for (const s of [-1, 1]) {
    const from = DOOR / 2;
    const step = (HALF - from) / 3;
    for (let i = 0; i <= 3; i++) bar(s * (from + i * step) - 0.05, s * (from + i * step) + 0.05, 0.02, TOP);
    const [a, c] = s < 0 ? [-HALF, -from] : [from, HALF];
    bar(a, c, 0.02, 0.5, wall, STUCCO, 0.02, 0.3);
    bar(a, c, 0.5, 0.56);
    b.collider(a, c, 0, 0.3, 0, WALL, true);
  }
  bar(-HALF, HALF, TOP - 0.07, TOP);
  bar(-HALF, HALF, TOP, 4.3, wall, STUCCO, 0.31, 0.36);
  k.flush(b.root);
}

/** BLVD, 3747 Las Vegas Boulevard South, Suite 3-150: the west arm of the third floor, its doors on the roof deck over the Strip. */
export const BLVD_PLAN: RoomPlan = {
  name: 'In-N-Out (BLVD)',
  x: 0,
  z: 0.35,
  width: 13,
  depth: 18.7,
  door: DOOR,
  counter: 10.8,
  tables: [
    [3.2, 2.1, true],
    [5.4, 2.1, true],
    [-3.0, 2.1, false],
    [3.2, 4.5, true],
    [5.4, 4.5, true],
    [-3.0, 4.5, true],
    [3.2, 6.9, true],
    [5.4, 6.9, true],
    [-3.0, 6.9, true],
  ],
  aisle: 0.2,
  lanes: [0.95, 3.3, 5.7, 8.1],
  lineU: -5.4,
  registers: [-5.4, -2.6, 0.5],
  order: 0.5,
  pickup: 4.2,
};

export const UNLV_PLAN: RoomPlan = { ...BLVD_PLAN, name: 'In-N-Out (UNLV)', width: 12.8, depth: 19.25 };

export const DEAN_MARTIN_PLAN: RoomPlan = {
  name: 'In-N-Out (Dean Martin Drive)',
  x: 0,
  z: 0.35,
  width: 13.1,
  depth: 21.6,
  door: DOOR,
  counter: 12.4,
  tables: [
    [3.2, 2.1, true],
    [5.4, 2.1, true],
    [-3.0, 2.1, false],
    [3.2, 4.5, true],
    [5.4, 4.5, true],
    [-3.0, 4.5, true],
    [3.2, 6.9, true],
    [5.4, 6.9, true],
    [-3.0, 6.9, true],
    [3.2, 9.3, false],
    [5.4, 9.3, false],
    [-3.0, 9.3, false],
  ],
  aisle: 0.2,
  lanes: [0.95, 3.3, 5.7, 8.1, 10.5],
  lineU: -5.4,
  registers: [-5.4, -2.6, 0.5],
  order: 0.5,
  pickup: 4.2,
};
