// Topgolf (`?district=heroTopgolf`), on the corner of Koval Lane and Harmon Avenue behind the MGM Grand: four floors of open bays curling round a field
// of lit targets, tall nets on thin poles, and on the parking side the dark ribbed wall with the name on it, folded up in blue light over the doors.
// Lou walks in at the corner, past the desk and the bar, and hits balls from any bay on the ground floor ([F], golfRange.ts). Numbers: heroTopgolfPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { viewer } from '../world/builder.ts';
import { addStool } from '../world/seats';
import '../world/topgolfCatalogs';
import { CLUBS, FEE, hit } from '../golfTargets.ts';
import { lid, lit, mesh, picture, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { glowing, Pile } from './heroNynyKit.ts';
import { BACK, BAYS, DEEP, DISCS, DITCH, DOOR, DOOR_HALF, FIELD, FLOORS, FLOOR_M, FRONT, LOBBY_X, ORIGIN, OUTLINE, POLE_M, TOP, along, bays, beside, poles } from './heroTopgolfPlan.ts';
import type { P } from './heroTopgolfPlan.ts';
import { clearing } from './laneClear.ts';
import { HEAVY, SANS, Sheet, disc, fill, shop, type } from './placeKit.ts';
import { local, raiseDistrict } from './rowKit.ts';
import { sitters } from './sitters.ts';

const X = (x: number) => x - ORIGIN.x;
const Z = (z: number) => z - ORIGIN.z;
const BLUE = 0x2b3dff;

/** Four-cornered pieces of one material, gathered into one mesh; the picture's place on each is given in metres. */
class Quads {
  private readonly pos: number[] = [];
  private readonly uv: number[] = [];
  /** Corners in order round the piece, seen from the front: bottom left, bottom right, top right, top left; `u` and `v` along its bottom and its side. */
  add(p: readonly (readonly [number, number, number])[], u0: number, u1: number, v0: number, v1: number): void {
    const [bl, br, tr, tl] = p;
    this.pos.push(...bl, ...br, ...tr, ...bl, ...tr, ...tl);
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }
  /** An upright band along a line, seen from its right-hand side (the way beside() moves a line). */
  band(line: readonly P[], y0: number, y1: number, tile: number, flip = false): void {
    let s = 0;
    for (let i = 1; i < line.length; i++) {
      const [a, c] = [line[i - 1], line[i]];
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const [p, q] = flip ? [a, c] : [c, a];
      this.add([[X(p[0]), y0, Z(p[1])], [X(q[0]), y0, Z(q[1])], [X(q[0]), y1, Z(q[1])], [X(p[0]), y1, Z(p[1])]], flip ? s / tile : -(s + l) / tile, flip ? (s + l) / tile : -s / tile, y0 / tile, y1 / tile);
      s += l;
    }
  }
  /** The flat ground between two lines of as many points; `down` when it is seen from below. */
  deck(near: readonly P[], far: readonly P[], y: number, tile: number, down = false): void {
    for (let i = 1; i < near.length; i++) {
      const ring = [near[i - 1], near[i], far[i], far[i - 1]].map((q) => [X(q[0]), y, Z(q[1])] as const);
      const [a, b, c, d] = down ? ring : [ring[3], ring[2], ring[1], ring[0]];
      const uv = [a, b, c, a, c, d].flatMap((q) => [q[0] / tile, -q[2] / tile]);
      this.pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      this.uv.push(...uv);
    }
  }
  mesh(b: DistrictBuilder, m: THREE.Material, cast = true): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    const o = mesh(b, g, m);
    o.castShadow = cast;
    return o;
  }
}

/** Dark sheet metal with its ribs lying flat: four metres of it. */
function ribbed(b: DistrictBuilder): THREE.CanvasTexture {
  return picture(b, 256, 256, (g) => {
    fill(g, '#565b63', 0, 0, 256, 256);
    for (let j = 0; j < 12; j++) {
      fill(g, '#6d737c', 0, j * 21.33 + 2, 256, 7);
      fill(g, '#363a40', 0, j * 21.33 + 16, 256, 4);
    }
    fill(g, '#3f434a', 0, 0, 2, 256);
    fill(g, '#3f434a', 128, 0, 2, 256);
  });
}

function shield(g: Ctx, w: number, h: number, ink: string, back: string): void {
  const [cx, r] = [w / 2, Math.min(w, h * 0.86) / 2];
  const path = (k: number): void => {
    g.beginPath();
    g.moveTo(cx - r * k, h * 0.5 - r * 0.86 * k);
    g.quadraticCurveTo(cx, h * 0.5 - r * 1.16 * k, cx + r * k, h * 0.5 - r * 0.86 * k);
    g.quadraticCurveTo(cx + r * 1.02 * k, h * 0.5 + r * 0.5 * k, cx, h * 0.5 + r * 1.16 * k);
    g.quadraticCurveTo(cx - r * 1.02 * k, h * 0.5 + r * 0.5 * k, cx - r * k, h * 0.5 - r * 0.86 * k);
    g.fill();
  };
  g.fillStyle = ink;
  path(1);
  g.fillStyle = back;
  path(0.9);
  // a ball on its way over the field's rings
  g.strokeStyle = ink;
  g.lineWidth = r * 0.09;
  for (const k of [0.62, 0.38]) {
    g.beginPath();
    g.ellipse(cx, h * 0.5 + r * 0.34, r * k, r * k * 0.46, 0, 0, Math.PI * 2);
    g.stroke();
  }
  disc(g, ink, cx + r * 0.2, h * 0.5 - r * 0.38, r * 0.2);
}

/** The field: turf, the lit targets, the ditch, and the balls that lie about. */
function* field(b: DistrictBuilder): Generator<string> {
  const turf = picture(b, 512, 512, (g) => {
    fill(g, '#2f5a2b', 0, 0, 512, 512);
    let s = 7;
    const r = (): number => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 9000; i++) fill(g, ['#366632', '#284f25', '#3d6e37', '#2c5528'][i % 4], r() * 512, r() * 512, 2, 5);
  });
  turf.repeat.set(1 / 9, 1 / 9);
  const shape = new THREE.Shape([...FIELD, ...[...FRONT].reverse()].map(([x, z]) => new THREE.Vector2(X(x), -Z(z))));
  const grass = lit(b, { map: turf, emissiveMap: turf, roughness: 1 }, 0, 0.62); // (the lamps on the roof light the whole of it at night)
  const ground = mesh(b, new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), grass, 0, 0.03, 0);
  ground.castShadow = false;
  yield 'turf';

  // each target is a shallow bowl under a net, ringed with light: a picture on a disc, with a raised rim
  const sheet = new Sheet(b, 1024, false);
  const rims = new Pile();
  const looks = new Map<number, ReturnType<Sheet['cell']>>();
  for (const d of DISCS) {
    let c = looks.get(d.color);
    if (!c) looks.set(d.color, (c = sheet.cell(250, 250, (g, w, h) => {
      const ink = `#${d.color.toString(16).padStart(6, '0')}`;
      g.clearRect(0, 0, w, h);
      disc(g, ink, w / 2, h / 2, w * 0.495);
      disc(g, '#10140f', w / 2, h / 2, w * 0.455);
      g.globalAlpha = 0.62;
      disc(g, ink, w / 2, h / 2, w * 0.45);
      g.globalAlpha = 1;
      g.strokeStyle = '#10140f';
      g.lineWidth = w * 0.012;
      for (const k of [0.36, 0.27]) {
        g.beginPath();
        g.arc(w / 2, h / 2, w * k, 0, Math.PI * 2);
        g.stroke();
      }
      for (let i = 0; i < 12; i++) {
        g.beginPath();
        g.moveTo(w / 2 + Math.cos((i * Math.PI) / 6) * w * 0.17, h / 2 + Math.sin((i * Math.PI) / 6) * w * 0.17);
        g.lineTo(w / 2 + Math.cos((i * Math.PI) / 6) * w * 0.45, h / 2 + Math.sin((i * Math.PI) / 6) * w * 0.45);
        g.stroke();
      }
      disc(g, ink, w / 2, h / 2, w * 0.17);
      disc(g, '#ffffff', w / 2, h / 2, w * 0.05);
    })));
    const [x, z, r] = [X(d.at[0]), Z(d.at[1]), d.metres];
    sheet.quad(c, [x - r, 0.06, z - r], [x + r, 0.06, z - r], [x + r, 0.06, z + r], [x - r, 0.06, z + r]);
    rims.add(new THREE.TorusGeometry(r, 0.11, 5, 40).rotateX(Math.PI / 2), x, 0.08, z);
  }
  yield* sheet.build(0.22, 0.95, { alphaTest: 0.5, roughness: 0.8 });
  rims.mesh(b, std(b, { color: 0x15181a, roughness: 0.8 }));
  const ditch = mesh(b, new THREE.BoxGeometry(DITCH.x1 - DITCH.x0, 0.12, DITCH.z1 - DITCH.z0), glowing(b, 0x7b46d8, 0x8a4dff, 0.9, 0.12), X((DITCH.x0 + DITCH.x1) / 2), 0.05, Z((DITCH.z0 + DITCH.z1) / 2));
  ditch.castShadow = false;

  // the balls nobody has picked up yet, thicker near the bays
  const lying = new Pile();
  let s = 11;
  const r = (): number => ((s = (s * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const far = r() ** 1.7;
    const z = 958 - far * 160;
    const half = 42 - far * 18;
    lying.add(new THREE.OctahedronGeometry(0.045), X(716 + (r() * 2 - 1) * half), 0.07, Z(z));
  }
  lying.mesh(b, glowing(b, 0xffffff, 0xffffff, 0.35, 0.05));
  yield 'targets';
}

/** The nets on their poles, and the fence that goes round at the foot of them. */
function* nets(b: DistrictBuilder, glow: Glow): Generator<string> {
  const line = [...FIELD];
  const net = picture(b, 128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(20,24,28,0.5)';
    g.lineWidth = 1.2;
    for (let i = 0; i <= 8; i++) {
      g.beginPath();
      g.moveTo(i * 16, 0);
      g.lineTo(i * 16, 128);
      g.moveTo(0, i * 16);
      g.lineTo(128, i * 16);
      g.stroke();
    }
  });
  const mesh1 = new Quads();
  mesh1.band(line, 2.4, POLE_M - 1, 6, true);
  const m = b.res.material(new THREE.MeshStandardMaterial({ map: net, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1 }));
  mesh1.mesh(b, m, false);
  const cloth = new Quads();
  cloth.band(line, 0, 2.4, 3, true);
  cloth.mesh(b, std(b, { color: 0x1d2a22, roughness: 0.95, side: THREE.DoubleSide }));
  const steel = new Pile();
  for (const [x, z] of poles()) {
    steel.add(new THREE.CylinderGeometry(0.16, 0.38, POLE_M, 8, 1), X(x), POLE_M / 2, Z(z));
    glow.point(X(x), 2.7, Z(z), new THREE.Color(0x3c66ff));
  }
  // the cables the nets hang from
  for (const y of [POLE_M - 1, POLE_M / 2]) for (let i = 1; i < line.length; i++) steel.bar(new THREE.Vector3(X(line[i - 1][0]), y, Z(line[i - 1][1])), new THREE.Vector3(X(line[i][0]), y, Z(line[i][1])), 0.05, 3);
  steel.mesh(b, std(b, { color: 0xb9c0c8, roughness: 0.5, metalness: 0.5 }));
  yield 'nets';
}

/** The four floors of bays that look onto the field. */
function* floors(b: DistrictBuilder, glow: Glow): Generator<string> {
  const edge = [...FRONT];
  const inner = beside(FRONT, DEEP);
  const lip = beside(FRONT, -1.5);
  // (the lamps under each floor light what is on the one below it)
  const concrete = glowing(b, 0x8c8a86, 0x8a7a62, 0.42);
  const under = glowing(b, 0x6c6d70, 0x5a4a38, 0.5, 0.12);
  const [tops, bottoms, edges, net] = [new Quads(), new Quads(), new Quads(), new Quads()];
  for (let k = 0; k < FLOORS; k++) {
    const y = k * FLOOR_M + (k ? 0 : 0.05);
    tops.deck(edge, inner, y, 4);
    if (!k) continue;
    bottoms.deck(edge, inner, y - 0.35, 4, true);
    edges.band(edge, y - 0.35, y, 4, true);
    // the black net that catches whoever steps too far
    for (let i = 1; i < edge.length; i++) net.add([[X(lip[i - 1][0]), y - 0.75, Z(lip[i - 1][1])], [X(lip[i][0]), y - 0.75, Z(lip[i][1])], [X(edge[i][0]), y - 0.1, Z(edge[i][1])], [X(edge[i - 1][0]), y - 0.1, Z(edge[i - 1][1])]], 0, 1, 0, 1);
  }
  tops.mesh(b, concrete);
  bottoms.deck(lip, inner, TOP - 0.1, 4, true);
  bottoms.mesh(b, under);
  edges.mesh(b, std(b, { color: 0x3a3c40, roughness: 0.7 }));
  net.mesh(b, std(b, { color: 0x101214, roughness: 1, side: THREE.DoubleSide }), false);
  // the pale brow of the roof that curls along over all of it
  const brow = new Quads();
  brow.band(lip, TOP - 0.1, TOP + 1.5, 3, true);
  brow.band(beside(FRONT, 0.4), TOP - 0.1, TOP + 1.5, 3);
  brow.deck(lip, beside(FRONT, 0.4), TOP + 1.5, 3);
  brow.mesh(b, std(b, { color: 0xd7d9da, roughness: 0.6, metalness: 0.2 }));
  yield 'floors';

  // the wall behind the bays: a stretch of two bays, painted once
  const wall = (night: boolean) => (g: Ctx): void => {
    const [w, h] = [512, 288];
    fill(g, night ? '#4a3c30' : '#6a6460', 0, 0, w, h);
    fill(g, night ? '#2a221c' : '#4b4744', 0, h * 0.82, w, h * 0.18);
    for (const [x, field] of [[52, true], [360, false]] as const) {
      fill(g, '#0b0d10', x - 4, 66, 108, 66);
      fill(g, field ? '#2c6a34' : '#23364f', x, 70, 100, 58);
      if (field) for (let i = 1; i < 6; i++) fill(g, 'rgba(255,255,255,0.35)', x + i * 17, 74, 1.5, 44);
      else for (let i = 0; i < 4; i++) fill(g, 'rgba(255,255,255,0.5)', x + 8, 78 + i * 11, 40 + ((i * 17) % 38), 4);
      fill(g, '#10131a', x, 118, 100, 10);
      fill(g, 'rgba(255,255,255,0.7)', x + 6, 121, 38, 4);
    }
    // bags of clubs against the wall
    for (const x of [212, 240, 270]) {
      fill(g, '#1f2a44', x, 186, 17, 48);
      for (let i = 0; i < 4; i++) fill(g, '#aeb6bd', x + 2 + i * 4, 168 + (i % 2) * 5, 2, 20);
    }
    fill(g, night ? '#ffd9a0' : '#cfc7b8', 0, 20, w, 9);
    fill(g, '#26282c', 172, 150, 14, h - 150);
    fill(g, '#26282c', 322, 150, 14, h - 150);
    for (let i = 0; i < 7; i++) fill(g, ['#8a4b2a', '#2a5a7a', '#c8a24a'][i % 3], 24 + i * 19, 176, 12, 26); // bottles on the bar behind
    fill(g, night ? '#7a5230' : '#7d5a3c', 14, 204, 150, 10);
    fill(g, night ? '#7a5230' : '#7d5a3c', 346, 204, 140, 10);
  };
  const [day, dark] = [false, true].map((n) => picture(b, 512, 288, wall(n)));
  const back = new Quads();
  const lobby = inner.findIndex(([x]) => x > LOBBY_X);
  const cut: P = [LOBBY_X, inner[lobby - 1][1] + ((inner[lobby][1] - inner[lobby - 1][1]) * (LOBBY_X - inner[lobby - 1][0])) / (inner[lobby][0] - inner[lobby - 1][0])];
  const west = [...inner.slice(0, lobby), cut];
  for (let k = 0; k < FLOORS; k++) {
    const run = k ? inner : west;
    let s = 0;
    for (let i = 1; i < run.length; i++) {
      const [a, c] = [run[i - 1], run[i]];
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      back.add([[X(c[0]), k * FLOOR_M, Z(c[1])], [X(a[0]), k * FLOOR_M, Z(a[1])], [X(a[0]), (k + 1) * FLOOR_M - 0.35, Z(a[1])], [X(c[0]), (k + 1) * FLOOR_M - 0.35, Z(c[1])]], -(s + l) / 8, -s / 8, 0, 1);
      s += l;
    }
  }
  back.mesh(b, lit(b, { map: day, emissiveMap: dark, roughness: 0.8 }, 0.18, 0.95));
  yield 'back wall';

  // what stands in each bay: the mat, the box that serves the balls, its screen, and a sofa and a table behind
  const [mats, boxes, screens, cases, sofas, tables, posts, lamps] = Array.from({ length: 8 }, () => new Pile());
  for (const [i, bay] of bays().entries()) {
    const ry = Math.atan2(-bay.dz, bay.dx);
    const at = (across: number, deep: number): [number, number] => [X(bay.x + bay.dx * across - bay.dz * deep), Z(bay.z + bay.dz * across + bay.dx * deep)];
    for (let k = 0; k < FLOORS; k++) {
      const y = k * FLOOR_M + (k ? 0 : 0.05);
      const [mx, mz] = at(0.5, 1.5);
      mats.add(new THREE.BoxGeometry(1.7, 0.05, 1.6), mx, y + 0.03, mz, 0, ry);
      const [dx, dz] = at(-1.15, 1.5);
      boxes.add(new THREE.BoxGeometry(0.9, 0.95, 1.3), dx, y + 0.5, dz, 0, ry);
      // its lid, and the slot where the next ball rolls out onto the mat
      cases.add(new THREE.BoxGeometry(0.96, 0.08, 1.36), dx, y + 1, dz, 0, ry);
      const [ox, oz] = at(-0.62, 1.5);
      cases.add(new THREE.BoxGeometry(0.2, 0.3, 0.5), ox, y + 0.17, oz, 0, ry);
      const [px, pz] = at(-1.55, 2.6);
      posts.add(new THREE.BoxGeometry(0.1, 2.4, 0.1), px, y + 1.2, pz, 0, ry);
      cases.add(new THREE.BoxGeometry(1.06, 0.66, 0.07), px, y + 2.35, pz, 0.2, ry);
      const [fx, fz] = at(-1.55, 2.66);
      screens.add(new THREE.PlaneGeometry(0.98, 0.58), fx, y + 2.34, fz, 0.2, ry); // (it faces whoever stands on the mat, with the field behind it)
      const [lx, lz] = at(0, 2.8);
      lamps.add(new THREE.BoxGeometry(1.5, 0.07, 0.3), lx, y + FLOOR_M - 0.42, lz, 0, ry);
      if (i % 2 === 0) {
        const [cx, cz] = at(BAYS / 15, 0.5);
        posts.add(new THREE.BoxGeometry(0.42, FLOOR_M - 0.35, 0.42), cx, y + (FLOOR_M - 0.35) / 2, cz, 0, ry);
      }
      const [sx, sz] = at(0.35, 5.3);
      sofas.add(new THREE.BoxGeometry(2.3, 0.42, 0.85), sx, y + 0.21, sz, 0, ry);
      const [hx, hz] = at(0.35, 5.8);
      sofas.add(new THREE.BoxGeometry(2.3, 0.85, 0.22), hx, y + 0.42, hz, 0, ry);
      const [tx, tz] = at(0.35, 4.05);
      tables.add(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 12), tx, y + 0.5, tz);
      tables.add(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), tx, y + 0.25, tz);
      if (k) continue;
      // two places on every sofa of the ground floor, looking out at the field
      for (const s of [-0.25, 0.95]) {
        const [ux, uz] = at(s, 5.2);
        b.seat({ kind: 'bench', x: ux, y: 0.05, z: uz, h: 0.42, yaw: ry + Math.PI, furniture: true });
      }
      const spot = at(0.5, 1.7);
      if (i % 3 === 1) b.shopSpots.push({ kind: 'golf', position: b.toWorld(spot[0], 0.05, spot[1]), radius: 6.2, label: 'Topgolf', hint: `hit ten balls at the targets ($${FEE}, a good card pays)` });
      b.collider(dx - 0.6, dx + 0.6, dz - 0.6, dz + 0.6, 0, 1, true);
    }
    yield 'bays';
  }
  mats.mesh(b, glowing(b, 0x2f6a35, 0x2f6a35, 0.4));
  boxes.mesh(b, glowing(b, 0x2f5684, 0x2f5684, 0.35), true);
  const card = picture(b, 256, 152, (g) => {
    fill(g, '#16246e', 0, 0, 256, 152);
    fill(g, '#2b3dff', 0, 0, 256, 26);
    type(g, 'YOUR TURN', 128, 14, 150, 20, { font: HEAVY, color: '#ffffff' });
    for (const [i, [ink, n]] of ([['#ff3a2c', '4'], ['#ffd21f', '8'], ['#35d15a', '12'], ['#c98242', '16'], ['#2f7dff', '20'], ['#f4f6ff', '24']] as const).entries()) {
      const [x, y] = [48 + (i % 3) * 80, 62 + Math.floor(i / 3) * 52];
      disc(g, ink, x, y, 21);
      disc(g, '#16246e', x, y, 17);
      type(g, n, x, y + 1, 28, 20, { font: HEAVY, color: ink });
    }
  }, false);
  screens.mesh(b, lit(b, { map: card, emissiveMap: card, roughness: 0.4 }, 0.5, 0.85));
  cases.mesh(b, std(b, { color: 0x1b1d20, roughness: 0.6 }));
  sofas.mesh(b, glowing(b, 0x6a625a, 0x6a5a48, 0.4), true);
  tables.mesh(b, glowing(b, 0x7b5636, 0x7b5636, 0.35));
  posts.mesh(b, glowing(b, 0xc9c8c4, 0x9c8f7c, 0.4), true);
  lamps.mesh(b, glowing(b, 0xfff0d2, 0xffdf9f, 1.7, 0.3));
  sitters(b, (s) => s.kind === 'bench', (i) => i % 5 === 0 || i % 7 === 2);
  // the floodlights on the brow
  for (const [i, bay] of bays().entries()) if (i % 5 === 2) glow.point(X(bay.x), TOP + 3, Z(bay.z), new THREE.Color(0xeaf2ff));
  yield 'bay furniture';
}

/** The parking side: the long ribbed wall, and the corner with the doors. */
function* shell(b: DistrictBuilder, glow: Glow): Generator<string> {
  const ribs = ribbed(b);
  const metal = std(b, { map: ribs, roughness: 0.7, metalness: 0.12, side: THREE.DoubleSide });
  const [sw, se] = [BACK[5], BACK[4]];
  const wall = new Quads();
  // round from the east front to the west end; the ground floor of the lobby is glass
  const south: P[] = [se, [LOBBY_X, 999.25], sw];
  wall.band(south.slice(1), 0, TOP + 0.6, 4, true);
  wall.band(south.slice(0, 2), FLOOR_M, TOP + 0.6, 4, true);
  wall.band([sw, FRONT[0]], 0, TOP + 0.6, 4, true);
  wall.mesh(b, metal);
  // a darker foot with a line of light over it, and piers that divide it
  const foot = new Pile();
  for (let x = sw[0]; x < LOBBY_X; x += 7.5) foot.add(new THREE.BoxGeometry(0.5, FLOOR_M, 0.35), X(x + 0.3), FLOOR_M / 2, Z(999.3));
  foot.add(new THREE.BoxGeometry(LOBBY_X - sw[0], 0.3, 0.5), X((LOBBY_X + sw[0]) / 2), FLOOR_M + 0.15, Z(999.35));
  foot.mesh(b, std(b, { color: 0x34373c, roughness: 0.7, metalness: 0.1 }));
  mesh(b, new THREE.BoxGeometry(LOBBY_X - sw[0] - 1, 0.08, 0.12), glowing(b, 0xfff2dc, 0xffe6bd, 1.8, 0.2), X((LOBBY_X + sw[0]) / 2), FLOOR_M - 0.05, Z(999.6)).castShadow = false;
  lid(b, local(OUTLINE, ORIGIN), TOP + 0.4, std(b, { color: 0x6f6f6c, roughness: 0.95 }));
  yield 'south wall';

  // the lamps along the top of the wall
  const arms = new Pile();
  for (let x = sw[0] + 6; x < 735; x += 9.4) {
    arms.add(new THREE.BoxGeometry(0.12, 0.12, 1.4), X(x), TOP + 0.9, Z(999.8));
    arms.add(new THREE.BoxGeometry(0.7, 0.3, 0.4), X(x), TOP + 0.85, Z(1000.5));
    glow.point(X(x), TOP + 0.7, Z(1000.6), new THREE.Color(0xfff0d8));
  }
  arms.mesh(b, std(b, { color: 0x2a2c30, roughness: 0.6 }));

  // the corner: upstairs a wall of glass, with the lounges behind it, downstairs the lobby's glass with the doors in it
  const corner: P[] = [se, BACK[3], BACK[2], BACK[1], BACK[0], FRONT[FRONT.length - 1]];
  const rooms = (night: boolean) => (g: Ctx): void => {
    const [w, h] = [512, 512];
    for (let j = 0; j < 3; j++) {
      const y = (j * h) / 3;
      const warm = g.createLinearGradient(0, y, 0, y + h / 3);
      warm.addColorStop(0, night ? '#a87840' : '#9fb2c2');
      warm.addColorStop(1, night ? '#4a3420' : '#5f7282');
      g.fillStyle = warm;
      g.fillRect(0, y, w, h / 3);
      for (let i = 0; i < 6; i++) disc(g, night ? '#ffe3a8' : '#dfe6ea', 44 + i * 86, y + 30 + (i % 2) * 8, 6);
      fill(g, night ? '#6b4a2a' : '#7d8c98', 0, y + 112, w, 8); // a counter along the glass, and stools at it
      for (let i = 0; i < 14; i++) fill(g, night ? '#2a1c10' : '#4c5a66', 14 + i * 37, y + 124, 9, 32);
      fill(g, '#22262a', 0, y + h / 3 - 12, w, 12);
    }
    for (let i = 0; i <= 4; i++) fill(g, '#15181b', i * 128 - 3, 0, 6, h);
  };
  const [day, dark] = [false, true].map((n) => picture(b, 512, 512, rooms(n)));
  const glassUp = new Quads();
  let s = 0;
  for (let i = 1; i < corner.length; i++) {
    const [a, c] = [corner[i - 1], corner[i]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    glassUp.add([[X(a[0]), FLOOR_M, Z(a[1])], [X(c[0]), FLOOR_M, Z(c[1])], [X(c[0]), TOP + 0.6, Z(c[1])], [X(a[0]), TOP + 0.6, Z(a[1])]], s / 13, (s + l) / 13, 0, 1);
    s += l;
  }
  glassUp.mesh(b, lit(b, { map: day, emissiveMap: dark, roughness: 0.15, metalness: 0.2 }, 0.06, 0.9));
  const pane = b.res.material(new THREE.MeshStandardMaterial({ color: 0x9fc0d8, transparent: true, opacity: 0.22, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false }));
  const low = new Quads();
  const frame = new Pile();
  const [a, c] = [corner[2], corner[3]];
  const [dl, ux, uz] = [Math.hypot(c[0] - a[0], c[1] - a[1]), 0, 0];
  const dir: P = [(c[0] - a[0]) / (dl + ux), (c[1] - a[1]) / (dl + uz)];
  const jamb = (k: number): P => [DOOR[0] + dir[0] * k * DOOR_HALF, DOOR[1] + dir[1] * k * DOOR_HALF];
  const runs: P[][] = [[[LOBBY_X, 999.25], corner[0], corner[1], corner[2], jamb(-1)], [jamb(1), corner[3], corner[4], corner[5]]];
  for (const run of runs) {
    low.band(run, 0.05, FLOOR_M - 0.35, 3, true);
    const line = along(run);
    for (let k = 0; k <= Math.round(line.length / 2.4); k++) {
      const p = line.at((k * line.length) / Math.round(line.length / 2.4));
      frame.add(new THREE.BoxGeometry(0.1, FLOOR_M - 0.3, 0.14), X(p.x), (FLOOR_M - 0.3) / 2, Z(p.z), 0, Math.atan2(-p.dz, p.dx));
    }
  }
  low.mesh(b, pane, false).renderOrder = 2;
  const turn = Math.atan2(-dir[1], dir[0]);
  frame.add(new THREE.BoxGeometry(DOOR_HALF * 2 + 0.3, FLOOR_M - 0.35 - 2.7, 0.2), X(DOOR[0]), 2.7 + (FLOOR_M - 0.35 - 2.7) / 2, Z(DOOR[1]), 0, turn);
  frame.mesh(b, std(b, { color: 0x15181b, roughness: 0.5, metalness: 0.5 }), true);
  yield 'corner glass';

  // the two folded sheets of dark metal over the corner, every edge of them a line of blue light
  const wrap: P[] = [[735, 999.24], ...corner];
  const outer = beside(wrap, 1.9);
  const run = along(outer);
  const plane = (at: (u: number) => [number, number] | null, out: number, from: number, to: number, breaks: readonly number[]): void => {
    const sheet = new Quads();
    const tube = new Pile();
    const corners = [0];
    for (let i = 1; i < outer.length; i++) corners.push(corners[i - 1] + Math.hypot(outer[i][0] - outer[i - 1][0], outer[i][1] - outer[i - 1][1]));
    const stops = [...new Set([from, to, ...breaks, ...corners.filter((u) => u > from && u < to)])].sort((p, q) => p - q);
    const v = (u: number, y: number): THREE.Vector3 => {
      const p = run.at(Math.min(u, run.length));
      return new THREE.Vector3(X(p.x - p.dz * out), y, Z(p.z + p.dx * out));
    };
    for (let i = 1; i < stops.length; i++) {
      const [u0, u1] = [stops[i - 1], stops[i]];
      const [p, q] = [at(u0 + 1e-6), at(u1 - 1e-6)];
      if (!p || !q) continue;
      const four = [v(u0, p[0]), v(u1, q[0]), v(u1, q[1]), v(u0, p[1])];
      sheet.add(four.map((w) => [w.x, w.y, w.z] as const), u0 / 4, u1 / 4, p[0] / 4, p[1] / 4);
      tube.bar(four[0], four[1], 0.11, 4);
      tube.bar(four[3], four[2], 0.11, 4);
      if (i === 1) tube.bar(four[0], four[3], 0.11, 4);
      if (i === stops.length - 1) tube.bar(four[1], four[2], 0.11, 4);
    }
    sheet.mesh(b, metal);
    tube.mesh(b, glowing(b, BLUE, 0x3a4cff, 2.6, 0.55));
  };
  const L = run.length;
  const between = (pts: readonly (readonly [number, number])[]) => (u: number): number => {
    for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) return pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * (u - pts[i - 1][0])) / (pts[i][0] - pts[i - 1][0]);
    return pts[pts.length - 1][1];
  };
  // the upper one comes down from the roof to a point, up to a peak, down again, and away to the field
  const lowEdge = [[0, TOP + 0.6], [17, 8.4], [24, 12.4], [31, 9.2], [43, 13.4], [L, 14.2]] as const;
  plane((u) => [between(lowEdge)(u), TOP + 0.9], 0.2, 0, L, lowEdge.map(([u]) => u));
  // the lower one is a long splinter that starts at the same point and sinks past the doors
  const [upper, lower] = [[[17, 8.3], [30, 8.8], [L, 5.6]], [[17, 8.2], [23, 6], [L, 4.7]]] as const;
  plane((u) => [between(lower)(u), between(upper)(u)], 0.9, 17, L, [23, 30]);
  yield 'folded front';

  // the names: on the long wall, and the badge on the corner's glass and on the west end's blade
  const signs = new Sheet(b, 1024, false);
  const name = signs.cell(900, 236, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    type(g, 'TOPGOLF', w / 2, h * 0.38, w * 0.98, h * 0.7, { font: HEAVY, color: '#ffffff' });
    type(g, 'LAS VEGAS', w / 2, h * 0.88, w * 0.4, h * 0.18, { font: SANS, color: '#ffffff' });
  });
  signs.quad(name, [X(690), 12.6, Z(999.62)], [X(710), 12.6, Z(999.62)], [X(710), 7.4, Z(999.62)], [X(690), 7.4, Z(999.62)]);
  const badge = signs.cell(300, 340, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    shield(g, w, h, '#ffffff', '#2434d8');
  });
  const mid: P = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
  const out: P = [-dir[1], dir[0]];
  const on = (k: number, y: number): [number, number, number] => [X(mid[0] + dir[0] * k + out[0] * 0.5), y, Z(mid[1] + dir[1] * k + out[1] * 0.5)];
  signs.quad(badge, on(0.5, 13), on(6.4, 13), on(6.4, 6.9), on(0.5, 6.9));
  // over the doors, under the splinter
  const door = signs.cell(420, 60, (g, w, h) => {
    fill(g, '#2434d8', 0, 0, w, h);
    type(g, 'PLAY • EAT • PARTY', w / 2, h * 0.54, w * 0.92, h * 0.66, { font: HEAVY, color: '#ffffff' });
  });
  const over = (k: number, y: number): [number, number, number] => [X(DOOR[0] + dir[0] * k + out[0] * 0.16), y, Z(DOOR[1] + dir[1] * k + out[1] * 0.16)];
  signs.quad(door, over(-2.2, 3.4), over(2.2, 3.4), over(2.2, 2.8), over(-2.2, 2.8));
  const blade = std(b, { color: 0x1a1d8c, roughness: 0.5, metalness: 0.2 });
  mesh(b, new THREE.BoxGeometry(2.6, 8, 0.4), blade, X(655.4), 7, Z(1000));
  mesh(b, new THREE.BoxGeometry(0.4, 3.2, 0.3), blade, X(655.4), 1.6, Z(1000));
  signs.quad(badge, [X(654.3), 10.2, Z(1000.22)], [X(656.5), 10.2, Z(1000.22)], [X(656.5), 7.6, Z(1000.22)], [X(654.3), 7.6, Z(1000.22)]);
  yield* signs.build(0.3, 1.05, { alphaTest: 0.5, roughness: 0.5 });
  b.building(X(708), Z(982), 100, 32, '#2f3339', 'Topgolf');
  yield 'names';
}

/** The lobby: the desk, the bar with its bottles, clubs on the wall, and the way through to the bays. */
function* lobby(b: DistrictBuilder): Generator<string> {
  const floor: P[] = [[LOBBY_X, 980.4], [759, 977], [773, 972.7], [774.9, 971.9], BACK[0], BACK[1], BACK[2], BACK[3], BACK[4], [LOBBY_X, 999.25]];
  const boards = picture(b, 256, 256, (g) => {
    fill(g, '#8a7b68', 0, 0, 256, 256);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 3; i++) fill(g, ['#94846f', '#827360', '#8d7e6a'][(i + j * 2) % 3], i * 128 - (j % 2) * 64 + 1, j * 32 + 1, 126, 30);
  });
  boards.repeat.set(1 / 4, 1 / 4);
  const shape = (y: number, m: THREE.Material, down: boolean): void => {
    const o = mesh(b, new THREE.ShapeGeometry(new THREE.Shape(floor.map(([x, z]) => new THREE.Vector2(X(x), down ? Z(z) : -Z(z))))).rotateX(down ? Math.PI / 2 : -Math.PI / 2), m, 0, y, 0);
    o.castShadow = false;
  };
  shape(0.05, lit(b, { map: boards, emissiveMap: boards, roughness: 0.6 }, 0.04, 0.34), false);
  shape(FLOOR_M - 0.36, glowing(b, 0x6a6157, 0x6a5138, 0.4, 0.12), true);
  // the inner wall: the bar's shelves and a big screen, painted, with a bar in front of it
  const sheet = new Sheet(b, 1024, true);
  const wall = sheet.cell(18.6 * 46, 4 * 46, (g, w, h, dark) => {
    fill(g, dark ? '#6a4a30' : '#7a6654', 0, 0, w, h);
    for (let i = 0; i < 40; i++) fill(g, dark ? '#5d402a' : '#6d5a49', (i * w) / 40, 0, 2, h); // upright boards
    fill(g, dark ? '#ffd08a' : '#d8c8a8', w * 0.03, h * 0.16, w * 0.44, 5);
    for (let j = 0; j < 2; j++) {
      fill(g, '#1c1712', w * 0.03, h * (0.42 + j * 0.2), w * 0.44, 5);
      for (let i = 0; i < 26; i++) fill(g, ['#b5552a', '#2f6d4c', '#d3b45a', '#6a86a0', '#8a2f3a'][(i * 3 + j) % 5], w * 0.04 + i * w * 0.0165, h * (0.27 + j * 0.2), 8, h * 0.15);
    }
    fill(g, '#0a0c10', w * 0.52, h * 0.14, w * 0.44, h * 0.5);
    fill(g, '#1e4fd0', w * 0.53, h * 0.17, w * 0.42, h * 0.44);
    type(g, 'TONIGHT’S HIGH SCORES', w * 0.74, h * 0.25, w * 0.36, h * 0.1, { font: HEAVY, color: '#ffffff' });
    for (const [i, line] of ['LOU  THE CAT   148', 'BIRDIE   131', 'SANDY T   117'].entries()) type(g, line, w * 0.74, h * (0.37 + i * 0.085), w * 0.3, h * 0.07, { font: SANS, color: i ? '#cfe0ff' : '#ffe27a' });
  });
  const wx = X(LOBBY_X + 0.06);
  sheet.quad(wall, [wx, 4, Z(999.2)], [wx, 4, Z(980.6)], [wx, 0.05, Z(980.6)], [wx, 0.05, Z(999.2)]);
  // behind the desk: the wall of clubs for hire
  const racks = sheet.cell(5.6 * 46, 2.6 * 46, (g, w, h, dark) => {
    fill(g, dark ? '#2434a8' : '#2434d8', 0, 0, w, h);
    type(g, 'TOPGOLF', w / 2, h * 0.17, w * 0.6, h * 0.2, { font: HEAVY, color: '#ffffff' });
    for (let i = 0; i < 22; i++) {
      const x = w * 0.05 + (i * w * 0.9) / 21;
      fill(g, '#cfd6dc', x, h * 0.36, 2, h * 0.5);
      fill(g, i % 3 ? '#8f989f' : '#22262c', x - 4, h * 0.84, 9, 7);
      fill(g, '#15181b', x - 1, h * 0.34, 4, h * 0.14);
    }
  });
  const [ca, sa] = [Math.cos(0.28), Math.sin(0.28)];
  const rack = (k: number, y: number): [number, number, number] => [X(765.55 + ca * k - sa * 1.55), y, Z(975.4 - sa * k - ca * 1.55)];
  sheet.quad(racks, rack(-2.8, 3.1), rack(2.8, 3.1), rack(2.8, 0.5), rack(-2.8, 0.5));
  yield* sheet.build(0.12, 0.8, { roughness: 0.7 });
  const wood = glowing(b, 0x7d5338, 0x7d5338, 0.35);
  const holder = mesh(b, new THREE.BoxGeometry(5.8, 3.1, 0.14), wood, X(765.55 - sa * 1.64), 1.6, Z(975.4 - ca * 1.64));
  holder.rotation.y = 0.28;
  const top = std(b, { color: 0x24262a, roughness: 0.25, metalness: 0.2 });
  const [bz0, bz1] = [990.6, 998.4];
  mesh(b, new THREE.BoxGeometry(0.7, 1.05, bz1 - bz0), wood, X(LOBBY_X + 2.2), 0.575, Z((bz0 + bz1) / 2));
  mesh(b, new THREE.BoxGeometry(0.95, 0.06, bz1 - bz0 + 0.2), top, X(LOBBY_X + 2.2), 1.13, Z((bz0 + bz1) / 2));
  b.collider(X(LOBBY_X + 1.8), X(LOBBY_X + 2.65), Z(bz0), Z(bz1), 0, 1.15, true);
  shop(b, ORIGIN, LOBBY_X + 3.4, (bz0 + bz1) / 2, 'Topgolf Bar', 'injectable donut holes, nachos and something cold', 'topgolf-bar', 'bar');
  // the desk where everybody checks in, with the clubs to hire behind it
  mesh(b, new THREE.BoxGeometry(5, 1.1, 0.8), wood, X(766), 0.6, Z(975.4)).rotation.y = 0.28;
  mesh(b, new THREE.BoxGeometry(5.2, 0.06, 1), top, X(766), 1.18, Z(975.4)).rotation.y = 0.28;
  b.collider(X(763.6), X(768.4), Z(974.4), Z(976.6), 0, 1.2, true);
  shop(b, ORIGIN, 766.6, 977.6, 'Topgolf Pro Shop', 'caps, gloves and one very small club', 'topgolf-shop');
  // tall tables to wait at, with stools round them, and two sofas under the glass
  const [stems, seats] = [new Pile(), new Pile()];
  for (const [x, z] of [[755.5, 984.5], [757.4, 990.6], [762, 981.6]] as const) {
    stems.add(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 16), X(x), 1.1, Z(z));
    stems.add(new THREE.CylinderGeometry(0.05, 0.22, 1.08, 8), X(x), 0.56, Z(z));
    b.collider(X(x - 0.4), X(x + 0.4), Z(z - 0.4), Z(z + 0.4), 0, 1.13, true);
    for (let i = 0; i < 3; i++) {
      const [dx, dz] = [Math.cos(i * 2.1 + x) * 0.95, Math.sin(i * 2.1 + x) * 0.95];
      seats.add(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12), X(x + dx), 0.76, Z(z + dz));
      seats.add(new THREE.CylinderGeometry(0.03, 0.18, 0.74, 6), X(x + dx), 0.38, Z(z + dz));
      addStool({ x: X(x + dx), y: 0.05, z: Z(z + dz), h: 0.75, yaw: Math.atan2(-dx, -dz) });
    }
  }
  stems.mesh(b, wood, true);
  seats.mesh(b, glowing(b, 0x2f3a8c, 0x2f3a8c, 0.35), true);
  const lamps = new Pile();
  for (const [x, z] of [[752, 985], [752, 992], [758, 982], [758, 989], [764, 979], [764, 986], [770, 976]] as const) lamps.add(new THREE.CylinderGeometry(0.28, 0.36, 0.22, 12), X(x), FLOOR_M - 0.75, Z(z));
  lamps.mesh(b, glowing(b, 0xfff0d2, 0xffdca0, 1.8, 0.6));
  yield 'lobby';
}

/** Somebody is always playing: balls that leave the bays, fly and drop, all of them one draw. */
function* balls(b: DistrictBuilder): Generator<string> {
  const N = 14;
  const g = b.res.geometry(new THREE.BufferGeometry());
  const pos = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
  pos.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', pos);
  const dots = new THREE.Points(g, b.res.material(new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, sizeAttenuation: true })));
  dots.frustumCulled = false;
  dots.userData.dynamic = true;
  const from = bays();
  // each ball's own flight: a bay, a floor, a club and a swing, all from its number and the turn it is on
  const mix = (n: number): number => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const flight = Array.from({ length: N }, () => ({ turn: -1, x: 0, y: 0, z: 0, tx: 0, tz: 0, top: 0, time: 1 }));
  const [cx, cz] = [ORIGIN.x, 880];
  b.every((_dt, t) => {
    dots.visible = Math.hypot(viewer.cam.x - cx, viewer.cam.z - cz) < 260;
    if (!dots.visible) return;
    for (let i = 0; i < N; i++) {
      const [f, every] = [flight[i], 5.5 + mix(i) * 5];
      const clock = t / every + mix(i + 40);
      const turn = Math.floor(clock);
      if (turn !== f.turn) {
        const r = (k: number): number => mix(turn * 31 + i * 7 + k * 101);
        const bay = from[Math.floor(r(1) * from.length)];
        const club = CLUBS[Math.floor(r(2) * 3)];
        const shot = hit(club, (r(3) - 0.5) * 0.9, 0.35 + r(4) * 0.6);
        Object.assign(f, { turn, x: X(bay.x), z: Z(bay.z), y: Math.floor(r(5) * FLOORS) * FLOOR_M + 0.1, tx: X(716 + (bay.x - 716) * 0.35 + shot.across * 0.9144), tz: Z(973 - shot.out * 0.9144), top: shot.top * 0.9144, time: shot.time });
      }
      const k = ((clock - turn) * every) / f.time;
      if (k > 1) pos.setXYZ(i, f.tx, 0.09, f.tz);
      else pos.setXYZ(i, f.x + (f.tx - f.x) * k, f.y * (1 - k) + 4 * f.top * k * (1 - k) + 0.09, f.z + (f.tz - f.z) * k);
    }
    pos.needsUpdate = true;
  });
  b.root.add(dots);
  yield 'balls in the air';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), { // nothing drawn or solid stays in a traffic lane (laneClear.ts)
    id: 'hero-topgolf',
    zone: 'Topgolf Las Vegas',
    origin: ORIGIN,
    site: { x0: 653, x1: 778, z0: 784, z1: 1002 },
    seenFrom: 420,
    paving: null,
    estimate: { vertices: 60000, geometryMB: 3, canvasMB: 14 },
    pieces: [field, floors, shell, lobby, nets, balls],
  });
}
