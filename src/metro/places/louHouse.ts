// Lou's house in Paradise Palms, after photographs of the neighborhood and the drawing of one of its 1962 plans: a low roof with its beams showing, glass between the walls and the roof,
// grey block with every other one pushed out, orange brick, a teal door, a carport, gravel in three colours, a kidney pool. The doors are locked till the house is his (homes.ts doorKeys).
import * as THREE from 'three';
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { Frame, arc, box, hangCell } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { SANS, Sheet, fill, type } from '../../districts/placeKit.ts';
import type { Paint } from '../../districts/placeKit.ts';
import { FAN, LEAF, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { doorKeys } from '../../homes.ts';
import { viewer } from '../../world/builder.ts';
import { addGroundDetail } from '../../world/groundDetail.ts';
import { HOUSE as H, roofAt } from './louHousePlan.ts';
import { Works, pool } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';

export const HOME_ID = 'home-paradise-palms';
const O = H.origin;
const F = new Frame(0, 0, 0);
const T = H.thick;
const [MUSTARD, BLOCK, BRICK, WHITE, FASCIA, BEAM, TEAL, INNER] = [0xd9a441, 0x7f858b, 0xc47a48, 0xeeeae0, 0x4a4f55, 0xc98a3a, 0x19a39a, 0xf0ece2];
type Hole = readonly [a: number, b: number, y0: number, y1: number];

const glass: Paint = (g, w, h, dark) => {
  const sky = g.createLinearGradient(0, 0, w * 0.4, h);
  for (const [c, at] of dark ? ([['#f6d79a', 0], ['#d79a52', 1]] as const) : ([['#8fb2c6', 0], ['#4a6474', 0.5], ['#2f424e', 1]] as const)) sky.addColorStop(at, c);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
};

/** A wall along the front's direction (or, `side`, along its depth) with holes in it: `out` its outer face, `sgn` the way that looks. */
function wall(w: Works, panes: Sheet, side: boolean, out: number, sgn: 1 | -1, a: number, b: number, top: number, colour: number, holes: readonly Hole[]): void {
  const { plain } = w;
  const put = (p: number, q: number, y0: number, y1: number): void => {
    if (q - p < 0.01 || y1 - y0 < 0.01) return;
    for (const [d0, d1, c] of [[0, 0.1, colour], [0.1, T, INNER]] as const) {
      const [m, n] = [out - sgn * d0, out - sgn * d1].sort((x, y) => x - y);
      if (side) box(plain, F, m, n, y0, y1, p, q, c, y0 > 0.1);
      else box(plain, F, p, q, y0, y1, m, n, c, y0 > 0.1);
    }
  };
  let at = a;
  for (const [p, q, y0, y1] of holes) {
    put(at, p, 0, top);
    put(p, q, 0, y0);
    put(p, q, y1, top);
    at = q;
    const G = side ? F.at(out - sgn * 0.07, (p + q) / 2, (sgn * Math.PI) / 2) : F.at((p + q) / 2, out - sgn * 0.07, sgn > 0 ? 0 : Math.PI);
    hangCell(panes, panes.cell(Math.round((q - p) * 60), Math.round((y1 - y0) * 60), glass), G, 0, y0, q - p, y1 - y0, 0);
    for (const [u0, u1, v0, v1] of [[p - 0.05, p, y0, y1], [q, q + 0.05, y0, y1], [p, q, y0 - 0.05, y0], [p, q, y1, y1 + 0.05]] as const) {
      const [c, d] = [u0 - (p + q) / 2, u1 - (p + q) / 2];
      box(plain, G, c, d, v0, v1, -0.02, 0.09, FASCIA);
    }
  }
  put(at, b, 0, top);
  // solid between the doors: a window stops him like the wall round it
  const shut = holes.filter((h) => h[2] < 0.1);
  let from = a;
  for (const h of [...shut, [b, b, 0, 0] as const]) {
    const [m, n] = [out, out - sgn * T].sort((x, y) => x - y);
    if (h[0] > from) side ? w.b.collider(m, n, from, h[0], 0, top, true) : w.b.collider(from, h[0], m, n, 0, top, true);
    from = h[1];
  }
}

function* shell(w: Works): Generator<string> {
  const { b, plain } = w;
  // the panes show the sky and a lit room to the street, and nothing to the room: from inside he looks out through them
  const panes = new Sheet(b, 512, true);
  const [L, R, B] = [H.u0, H.u1, H.back];
  const D = H.door;
  wall(w, panes, false, 0, 1, L, H.rooms.left, H.wall, BLOCK, [[-9.4, -6.4, 1.5, 2.2]]);
  wall(w, panes, false, 0, 1, H.rooms.left, D.u - D.half, H.wall, MUSTARD, []);
  wall(w, panes, false, 0, 1, D.u + D.half, H.rooms.great, H.wall, MUSTARD, [[-3.62, -3.12, 0.15, 2.15]]);
  wall(w, panes, false, 0, 1, H.rooms.great, R, H.wall, BRICK, [[-1.7, 1.3, 1.05, 2.05]]);
  box(plain, F, D.u - D.half, D.u + D.half, D.h, H.wall, -T, 0, MUSTARD);
  wall(w, panes, true, L, -1, B, 0, 2.62, WHITE, [[-3.1, -1.7, 1, 2.1]]);
  wall(w, panes, true, R, 1, B, 0, 2.62, WHITE, [[-6.3, -4.4, 1, 2.1]]);
  wall(w, panes, false, B, -1, L, H.glass.u0, H.wall, WHITE, [[-9.6, -6.6, 0.8, 2.1], [-4.6, -3.8, 1.5, 2.1]]);
  wall(w, panes, false, B, -1, H.glass.u1, R, H.wall, WHITE, []);
  box(plain, F, H.glass.u0, H.glass.u1, H.glass.h, H.wall, B, B + T, WHITE);
  // an iron grille before the narrow one: squares, and squares in every other of them
  for (let i = 0; i <= 3; i++) box(plain, F, -3.62 + i * 0.1667 - 0.008, -3.62 + i * 0.1667 + 0.008, 0.15, 2.15, 0.01, 0.03, TEAL);
  for (let j = 0; j <= 12; j++) box(plain, F, -3.62, -3.12, 0.15 + j * 0.1667 - 0.008, 0.15 + j * 0.1667 + 0.008, 0.01, 0.03, TEAL);
  for (let i = 0; i < 3; i++) for (let j = (i + 1) % 2; j < 12; j += 2) {
    const [u, y] = [-3.62 + (i + 0.5) * 0.1667, 0.15 + (j + 0.5) * 0.1667];
    for (const s of [-1, 1]) {
      box(plain, F, u - 0.042, u + 0.042, y + s * 0.036 - 0.006, y + s * 0.036 + 0.006, 0.012, 0.026, TEAL);
      box(plain, F, u + s * 0.036 - 0.006, u + s * 0.036 + 0.006, y - 0.042, y + 0.042, 0.012, 0.026, TEAL);
    }
  }
  yield 'house walls';

  // every other block of the grey wall stands out
  for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) {
    const [u, y] = [L + 0.12 + i * 0.41, 0.06 + j * 0.2];
    box(plain, F, u, u + 0.38, y, y + 0.17, 0, (i + j) % 2 ? 0.11 : 0.02, (i + j) % 2 ? 0x8f959b : 0x74797f);
  }
  // brick courses on the front and the chimney
  const courses = (u0: number, u1: number, y0: number, y1: number, v: number): void => {
    for (let y = y0; y < y1; y += 0.16) box(plain, F, u0, u1, y, y + 0.012, v, v + 0.006, 0xd9b08c, false);
  };
  courses(H.rooms.great, -1.75, 0.08, 2.28, 0);
  courses(1.35, R, 0.08, 2.28, 0);
  courses(-1.7, 1.3, 0.08, 0.98, 0);
  box(plain, F, R, R + 0.75, 0, 4.35, -10.5, -8.7, BRICK, false);
  box(plain, F, R - 0.06, R + 0.81, 4.35, 4.45, -10.56, -8.64, 0xb9b2a6);
  b.collider(R, R + 0.75, -10.5, -8.7, 0, 4.4, true);
  for (let y = 0.1; y < 4.3; y += 0.16) box(plain, F, R + 0.75, R + 0.756, y, y + 0.012, -10.5, -8.7, 0xd9b08c, false);
  yield 'house brick';

  // glass from the walls to the roof, front and back, between the beams
  const pane = panes.cell(120, 60, glass);
  const under = (u: number): number => roofAt(u) - H.roof;
  for (const v of [-0.08, B + 0.08]) for (let i = 0; i < 10; i++) {
    const [p, q] = [L + 1.3 * i, L + 1.3 * (i + 1)];
    const [l, r] = v < -1 ? [q, p] : [p, q];
    panes.quad(pane, [l, under(l), v], [r, under(r), v], [r, H.wall + 0.1, v], [l, H.wall + 0.1, v]);
  }
  for (const [v0, v1] of [[-T, 0], [B, B + T]] as const) box(plain, F, L, R, H.wall, H.wall + 0.1, v0, v1, BEAM);
  const beams = Array.from({ length: 6 }, (_, i) => L + 2.6 * i);
  for (const u of beams) {
    const y = under(u);
    box(plain, F, u - 0.06, u + 0.06, y - 0.26, y, B - H.behind + 0.35, H.front - 0.25, BEAM);
    for (const v of [-0.08, B + 0.08]) box(plain, F, u - 0.05, u + 0.05, H.wall, y - 0.2, v - 0.07, v + 0.07, BEAM);
  }
  yield* panes.build(0, 0.64, { roughness: 0.2, side: THREE.FrontSide });
  yield 'house beams';

  // the roof: its two slopes, boards under them, a grey edge all round
  const [v0, v1] = [B - H.behind, H.front];
  for (const s of [-1, 1] as const) {
    const [e, r] = [H.ridge.u + s * H.reach, H.ridge.u];
    const at = (u: number, v: number, d: number): P3 => [u, roofAt(u) - d, v];
    const [p, q] = s < 0 ? [e, r] : [r, e];
    plain.quad(at(p, v1, 0), at(q, v1, 0), at(q, v0, 0), at(p, v0, 0), 0xd8d5cc);
    plain.quad(at(p, v0, H.roof), at(q, v0, H.roof), at(q, v1, H.roof), at(p, v1, H.roof), 0xf2eee4);
    plain.quad(at(p, v1, H.roof), at(q, v1, H.roof), at(q, v1, 0), at(p, v1, 0), FASCIA);
    plain.quad(at(q, v0, H.roof), at(p, v0, H.roof), at(p, v0, 0), at(q, v0, 0), FASCIA);
    box(plain, F, Math.min(e, e + s * 0.02), Math.max(e, e + s * 0.02), H.eave - H.roof, H.eave, v0, v1, FASCIA);
    for (let i = 0; i < 5; i++) {
      const [a, c] = [r + (s * H.reach * i) / 5, r + (s * H.reach * (i + 1)) / 5].sort((x, y) => x - y);
      const y = Math.min(roofAt(a), roofAt(c));
      b.collider(a, c, v0, v1, y - H.roof, y + 0.1, false);
    }
  }
  yield 'house roof';
}

function* carport(w: Works): Generator<string> {
  const { b, plain, k } = w;
  const C = H.carport;
  box(plain, F, C.u0 + 0.9, C.u1, C.h, C.h + 0.18, C.v1 - 1.7, C.v0 + 0.5, FASCIA);
  box(plain, F, C.u0, C.u0 + 0.9, C.h - 0.04, C.h + 0.06, C.v1 - 1.7, C.v0 + 0.3, FASCIA);
  b.collider(C.u0, C.u1, C.v1 - 1.7, C.v0 + 0.5, C.h, C.h + 0.18, false);
  for (const v of [C.v0, C.v1 / 2 - 0.4, C.v1]) {
    plain.post(C.u1 - 0.25, v, 0.055, 0, C.h, BEAM, 8);
    b.collider(C.u1 - 0.33, C.u1 - 0.17, v - 0.08, v + 0.08, 0, C.h, true);
  }
  for (const u of [4.6, 7, 9.4]) box(plain, F, u - 0.05, u + 0.05, C.h - 0.16, C.h, C.v1 - 1.6, C.v0 + 0.3, BEAM);
  // the shed at its back end, slatted doors
  box(plain, F, 4.2, 9.8, 0, C.h, C.v1 - 1.6, C.v1, MUSTARD, false);
  b.collider(4.2, 9.8, C.v1 - 1.6, C.v1, 0, C.h, true);
  for (let i = 0; i < 22; i++) box(plain, F, 5.4, 8.6, 0.15 + i * 0.09, 0.19 + i * 0.09, C.v1, C.v1 + 0.03, TEAL, false);
  box(plain, F, 6.98, 7.02, 0.1, 2.12, C.v1, C.v1 + 0.05, FASCIA, false);
  box(k.lamp, F, 6.7, 7.3, C.h - 0.05, C.h - 0.01, -4, -3.9, 0xffe6bb);
  // a bicycle nobody rides, two bins
  for (const [u, c] of [[9.35, 0x2f6b44], [8.72, 0x2b4c86]] as const) {
    box(plain, F, u - 0.27, u + 0.27, 0.06, 0.98, C.v1 + 0.12, C.v1 + 0.7, c);
    box(plain, F, u - 0.29, u + 0.29, 0.98, 1.05, C.v1 + 0.1, C.v1 + 0.76, c);
    b.collider(u - 0.29, u + 0.29, C.v1 + 0.1, C.v1 + 0.74, 0, 1.05, true);
  }
  yield 'house carport';
}

/** The door and the sliding pane: shut till the house is his, open when somebody comes. */
function doors(w: Works): void {
  const { b } = w;
  const D = H.door;
  const paint = b.res.material(new THREE.MeshStandardMaterial({ color: TEAL, roughness: 0.45 }));
  const metal = b.res.material(new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.3, metalness: 0.8 }));
  const clear = b.res.material(new THREE.MeshStandardMaterial({ color: 0x9fc2d2, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.28, side: THREE.DoubleSide }));
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, into: THREE.Object3D): THREE.Mesh => {
    const o = new THREE.Mesh(b.res.geometry(g), m);
    o.position.set(x, y, z);
    o.userData.dynamic = true;
    into.add(o);
    return o;
  };
  const leaf = new THREE.Group();
  leaf.position.set(D.u - D.half, 0, -0.08);
  leaf.userData.dynamic = true;
  mesh(new THREE.BoxGeometry(D.half * 2, D.h, 0.05), paint, D.half, D.h / 2, 0, leaf);
  mesh(new THREE.SphereGeometry(0.035, 12, 8), metal, D.half * 2 - 0.1, 1, 0.05, leaf);
  mesh(new THREE.BoxGeometry(0.34, 0.34, 0.06), metal, D.half, 0.24, 0, leaf); // (his own door in the door)
  b.mount.add(leaf);
  const g = H.glass, wide = (g.u1 - g.u0) / 3;
  const panes = [0, 1, 2].map((i) => mesh(new THREE.BoxGeometry(wide, g.h, 0.03), clear, g.u0 + wide * (i + 0.5), g.h / 2, H.back + (i ? 0.05 : 0.11), b.mount));
  for (let i = 0; i <= 3; i++) box(w.plain, F, g.u0 + wide * i - 0.03, g.u0 + wide * i + 0.03, 0, g.h, H.back + 0.02, H.back + 0.08, FASCIA);
  b.collider(g.u0 + wide, g.u1, H.back, H.back + T, 0, H.wall, true);
  const bars = [
    { stop: b.collider(D.u - D.half, D.u + D.half, -T, 0, 0, D.h, true), h: D.h },
    { stop: b.collider(g.u0, g.u0 + wide, H.back, H.back + T, 0, g.h, true), h: g.h },
  ];
  const knob = new THREE.Vector3(D.u + O.x, 0, 0.9 + O.z);
  const spot = { kind: 'talk' as const, position: knob.clone(), radius: 1.1, label: 'Front door', hint: 'locked', say: () => 'Locked. The sign in the yard says what the key costs.' };
  b.shopSpots.push(spot);
  let swing = 0;
  b.every((dt: number) => {
    const { x, z } = viewer.cam;
    // (locks that are changed while he is in there let him out first)
    const his = doorKeys.has(HOME_ID) || (x > O.x + H.u0 && x < O.x + H.u1 && z > O.z + H.back && z < O.z);
    for (const { stop, h } of bars) {
      stop.minY = his ? -10000 : 0;
      stop.topY = his ? -10000 : h;
    }
    spot.position.y = his ? -1000 : 0;
    const want = his && Math.hypot(x - O.x - D.u, z - O.z + 5) < 16 ? 1 : 0;
    swing += Math.sign(want - swing) * Math.min(Math.abs(want - swing), (Number.isFinite(dt) ? dt : 0.016) * 2.2);
    leaf.rotation.y = swing * 1.7; // (inward, to the wall beside it)
    panes[0].position.x = g.u0 + wide * (0.5 + swing * 0.94);
  });
}

function* yard(w: Works, blocked: Blocked): Generator<string> {
  const { b, plain, k } = w;
  const flat = new Faces();
  const [l, r, back, street] = [H.lot[0] - O.x, H.lot[1] - O.x, H.lot[2] - O.z, H.lot[3] - O.z];
  const bed = (ring: readonly P2[], y: number, c: number): void => flat.flat(ring, y, true, c);
  // gravel in three colours, a line of brick between them; the drive, the walk to the door, the patio
  bed([[l, 0], [l, street], [r, street], [r, back], [l, back]], 0.03, 0x9f978a);
  bed([[l, 1.3], [l, street], [-5.2, street], [-5.2, 1.3]], 0.04, 0xa9a69c);
  bed([[-3.4, 1.3], [-3.4, 5.4], [0.6, street], [3, street], [3, 1.3]], 0.04, 0x63656a);
  bed([[-3.4, 5.4], [-3.4, street], [0.6, street]], 0.045, 0xa4604c);
  bed([[-11.6, 3], [-11.6, 6.4], [-8.4, 6.4], [-9.4, 3]], 0.05, 0x9d5a47);
  for (const ring of [[[-3.4, 5.4], [0.6, street]], [[-11.6, 3], [-11.6, 6.4], [-8.4, 6.4], [-9.4, 3], [-11.6, 3]]] as const) for (let i = 0; i + 1 < ring.length; i++) plain.bar([ring[i][0], 0.06, ring[i][1]], [ring[i + 1][0], 0.06, ring[i + 1][1]], 0.09, 0xc9b9a4);
  for (const [u0, u1, v0, v1] of [[3.1, 9.9, H.carport.v1, street], [-5.1, -3.5, 0, street], [-6.2, 3, -15.2, H.back]] as const) box(plain, F, u0, u1, 0, 0.07, v0, v1, 0xc4c1b9, false);
  for (let v = 2; v < street; v += 1.7) box(plain, F, -5.1, -3.5, 0.07, 0.074, v, v + 0.03, 0x99968e, false);
  // a lawn behind the house, and the pool in it
  bed([[l + 0.4, -15.2], [r - 0.4, -15.2], [r - 0.4, back + 0.4], [l + 0.4, back + 0.4]], 0.045, 0x6d8f45);
  const kidney: P2[] = [...arc(-4.6, -20.6, 2.5, 2.7, Math.PI * 0.55, Math.PI * 1.5, 12), ...arc(1.4, -21.2, 3, 2.9, -Math.PI / 2, Math.PI * 0.48, 14), [-0.9, -19.3], [-2.4, -18.9]];
  pool(b, 'pool behind the house', [kidney], { rim: 0xd8d2c4 });
  const gravel = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  addGroundDetail(gravel, { kind: 'dirt', wear: 0.4 });
  flat.mesh(b, gravel, false);
  yield 'house ground';

  // block walls round the back
  for (const [u0, u1, v0, v1] of [[l, l + 0.15, back, -2], [r - 0.15, r, back, -2], [l, r, back, back + 0.15], [l, H.u0, -2.15, -2]] as const) {
    box(plain, F, u0, u1, 0, 1.75, v0, v1, 0xc9b49a, false);
    box(plain, F, u0 - 0.02, u1 + 0.02, 1.75, 1.81, v0 - 0.02, v1 + 0.02, 0xb7a187);
    b.collider(u0, u1, v0, v1, 0, 1.8, true);
  }
  // two loungers by the water, a table with a parasol, the grill
  for (const u of [5.6, 7.6]) {
    box(plain, F, u - 0.34, u + 0.34, 0.26, 0.36, -21.8, -19.9, 0xf3efe6);
    plain.quad([u - 0.34, 0.36, -21.8], [u + 0.34, 0.36, -21.8], [u + 0.34, 0.86, -22.4], [u - 0.34, 0.86, -22.4], TEAL);
    plain.quad([u + 0.34, 0.36, -21.8], [u - 0.34, 0.36, -21.8], [u - 0.34, 0.86, -22.4], [u + 0.34, 0.86, -22.4], 0xf3efe6);
    for (const [a, c] of [[-0.28, -20], [0.28, -20], [-0.28, -21.7], [0.28, -21.7]]) box(plain, F, u + a - 0.02, u + a + 0.02, 0, 0.26, c - 0.02, c + 0.02, BEAM);
    b.seat({ kind: 'lounger', x: u, y: 0, z: -20.8, h: 0.38, yaw: 0, furniture: true, reach: 1.6 });
  }
  plain.post(1.2, -13.6, 0.5, 0.7, 0.74, 0xf6f4ee, 20);
  plain.post(1.2, -13.6, 0.03, 0, 2.4, 0xb8bcc0, 8);
  for (let i = 0; i < 8; i++) {
    const [p, q] = [arcAt(i), arcAt(i + 1)];
    plain.tri([1.2 + p[0], 2.15, -13.6 + p[1]], [1.2 + q[0], 2.15, -13.6 + q[1]], [1.2, 2.55, -13.6], i % 2 ? 0xf3efe6 : 0xe07b39);
    plain.tri([1.2 + q[0], 2.15, -13.6 + q[1]], [1.2 + p[0], 2.15, -13.6 + p[1]], [1.2, 2.55, -13.6], 0xe8dcc8);
  }
  b.collider(0.75, 1.65, -14.05, -13.15, 0, 0.74, true);
  for (const s of [-1, 1]) {
    box(plain, F, 1.2 + s * 0.95 - 0.2, 1.2 + s * 0.95 + 0.2, 0.42, 0.47, -13.8, -13.4, 0xe07b39);
    plain.post(1.2 + s * 0.95, -13.6, 0.03, 0.07, 0.42, 0x2a2c30, 8);
    b.seat({ kind: 'chair', x: 1.2 + s * 0.95, y: 0, z: -13.6, h: 0.47, yaw: s > 0 ? -Math.PI / 2 : Math.PI / 2, furniture: true, reach: 1.3 });
  }
  plain.post(-5.4, -13.2, 0.3, 0.72, 0.95, 0x22252a, 16, 0.24);
  plain.post(-5.4, -13.2, 0.24, 0.95, 1.12, 0xa3131c, 16, 0.05);
  for (let i = 0; i < 3; i++) plain.bar([-5.4 + Math.cos(i * 2.1) * 0.12, 0.74, -13.2 + Math.sin(i * 2.1) * 0.12], [-5.4 + Math.cos(i * 2.1) * 0.32, 0.07, -13.2 + Math.sin(i * 2.1) * 0.32], 0.03, 0x22252a);
  b.collider(-5.7, -5.1, -13.5, -12.9, 0, 1.1, true);
  yield 'house garden';

  // the post beside the door with his name down it, a letter box, two lamps like hourglasses
  box(plain, F, -5.62, -5.22, 0, 2.75, 0.55, 0.95, BLOCK);
  b.collider(-5.62, -5.22, 0.55, 0.95, 0, 2.7, true);
  hangCell(k.art, k.art.cell(60, 200, (g, cw, ch) => ['L', 'O', 'U'].forEach((c, i) => type(g, c, cw / 2, ch * (0.18 + i * 0.32), cw * 0.8, ch * 0.24, { color: '#eef0f2', font: SANS }))), F, -5.42, 1.05, 0.36, 1.2, 0.96);
  for (const u of [-2.4, 1.95]) for (const [y0, y1, a, c] of [[1.62, 1.8, 0.09, 0.03], [1.8, 1.98, 0.03, 0.09]]) k.lamp.post(u, 0.12, a, y0, y1, 0xffe9c4, 10, c);
  box(plain, F, -3.36, -3.3, 0, 1.05, street - 0.9, street - 0.84, 0x2a2c30);
  box(plain, F, -3.45, -3.21, 1.05, 1.28, street - 1.1, street - 0.64, TEAL);
  // the sign in the yard
  const S = H.sign;
  for (const u of [S.u - 0.72, S.u + 0.72]) box(plain, F, u - 0.05, u + 0.05, 0, 1.72, S.v - 0.05, S.v + 0.05, 0xf4f2ec);
  b.collider(S.u - 0.77, S.u + 0.77, S.v - 0.06, S.v + 0.06, 0, 1.7, true);
  const boards = ([['OPEN HOUSE', '#c8371f'], ['SOLD', '#1b7f52']] as const).map(([big, red]) => {
    const canvas = b.res.canvas(384, 256), g = canvas.getContext('2d') as CanvasRenderingContext2D;
    fill(g, '#fbf8ef', 0, 0, 384, 256);
    fill(g, red, 0, 0, 384, 96);
    type(g, big, 192, 50, 350, 62, { color: '#ffffff', font: SANS });
    type(g, 'PARADISE PALMS', 192, 134, 350, 36, { color: '#23343c', font: SANS });
    type(g, big === 'SOLD' ? 'to a cat, for cash' : '3 BR • CARPORT • POOL', 192, 180, 350, 27, { color: '#19837c', font: SANS });
    type(g, big === 'SOLD' ? 'mind the flap' : 'ask at the sign', 192, 222, 350, 24, { color: '#6b6f72', font: SANS });
    const map = b.res.texture(new THREE.CanvasTexture(canvas));
    map.colorSpace = THREE.SRGBColorSpace;
    const o = new THREE.Mesh(b.res.geometry(new THREE.BoxGeometry(1.34, 0.9, 0.04)), b.res.material(new THREE.MeshStandardMaterial({ map, roughness: 0.7, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12 })));
    o.position.set(S.u, 1.2, S.v);
    o.userData.dynamic = true;
    b.mount.add(o);
    return o;
  });
  b.every(() => {
    const his = doorKeys.has(HOME_ID);
    [boards[0].visible, boards[1].visible] = [!his, his];
  });
  b.shopSpots.push({ kind: 'store', position: new THREE.Vector3(S.u + O.x, 0, S.v + 1 + O.z), radius: 1.5, label: 'Paradise Palms Open House', hint: 'the house behind the sign: a pool, a carport and no stairs' });
  yield* plant(b, [[FAN, -10.6, 6.9, 9], [FAN, -8.9, 1.9, 7.4], [FAN, 9.2, -24.6, 10.5], [FAN, -10.2, -25.6, 9.4], [LEAF, 8.6, -14.6, 5.2], [SHRUB, -1.4, 0.85, 0.5], [SHRUB, 0.8, 0.85, 0.5], [SHRUB, 1.6, 6.6, 0.6], [SHRUB, -10.9, 0.9, 0.5], [SHRUB, -10.9, -16.6, 0.55], [SHRUB, 10.2, -18.2, 0.55]].flatMap(([kind, u, v, size]) => [kind, u + O.x, v + O.z, size]), O, blocked);
}
const arcAt = (i: number): P2 => [Math.cos((i * Math.PI) / 4) * 1.25, Math.sin((i * Math.PI) / 4) * 1.25];

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  yield* shell(w);
  yield* carport(w);
  doors(w);
  yield* yard(w, blocked);
  yield* w.lay({ night: 0.2 });
  b.building((H.u0 + H.u1) / 2, H.back / 2, H.u1 - H.u0, -H.back, '#d9a441', 'Paradise Palms');
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.2);
  const [x0, x1, z0, z1] = H.lot;
  return { id: 'valley-lou-house', zone: 'Paradise Palms', origin: O, site: { x0: x0 - 1, x1: x1 + 1, z0: z0 - 1, z1: z1 + 1 }, seenFrom: 420, paving: null, estimate: { vertices: 40000, geometryMB: 3, canvasMB: 6 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
