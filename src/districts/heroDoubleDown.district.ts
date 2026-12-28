// The Double Down Saloon (`?district=heroDoubleDown`), Paradise Road at Naples Drive, open day and night since 1992: a grey block box by the university with
// a black shingle roof over its door, "The happiest place on earth" along the edge of it, the name in a frame of bulbs, tonight's bands in another, a
// skeleton with two aces on the door. The door opens on insideDoubleDown.district.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { DOOR } from '../realMap/doubleDownFacts.ts';
import { Faces, dress, forecourt, outward, tint } from './hallKit.ts';
import { BARREL, HOUSE, LEAF, LOADING, NAME, ORIGIN, PALMS, PORCH, POSTS, SITE, TONIGHT, TOP, WAITING } from './heroDoubleDownPlan.ts';
import { blocks, door, happiest, jester, loading, name, shakes, tonight } from './heroDoubleDownArt.ts';
import { local, solidRing } from './heroChapelKit.ts';
import type { Glow } from './heroParisKit.ts';
import { Pile } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { FAN, plant } from './plantingKit.ts';
import { boards, box, doorOf, hang, inset, look, wall } from './roadsideKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';

const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const BULB = new THREE.Color(0xffc070);
const [, NE, SE] = HOUSE;
/** The front's face at `z`, `out` metres before it. */
const front = (z: number, out = 0): number => SE[0] + ((NE[0] - SE[0]) * (z - SE[1])) / (NE[1] - SE[1]) + out;

function* house(b: DistrictBuilder): Generator<string> {
  const [plain, cap, gear, panes, trim] = Array.from({ length: 5 }, () => new Faces(O));
  dress(HOUSE, 0, TOP, 6.4, (_x, _z, nx) => (nx > 0.9 ? null : plain), 6.4);
  wall(plain, SE, NE, 0, TOP, 6.4, 6.4, [DOOR]);
  const rim = inset(outward(HOUSE), -0.05);
  cap.band(rim, TOP - 0.08, TOP + 0.1, 4, 4, { closed: true });
  cap.deck(rim, TOP + 0.1, 4);
  // what keeps the place cool, or tries to
  for (const [x, z, w, h] of [[2011.4, 1036.4, 1.1, 1.1], [2014.6, 1036.4, 1.1, 1.1], [2012.6, 1044.6, 0.8, 0.8], [2017.6, 1040.4, 0.45, 0.7]] as const) box(gear, x - w, x + w, z - w * 0.7, z + w * 0.7, TOP + 0.1, TOP + 0.1 + h);
  doorOf(DOOR, panes, trim);
  plain.mesh(b, look(b, 'dd blocks', 512, 512, blocks, { rough: 0.9, night: 0.5 }));
  panes.mesh(b, look(b, 'dd door', 256, 268, door, { rough: 0.6 }), false);
  tint(b, cap, 0x5a5d61);
  tint(b, gear, 0xa9adb0);
  tint(b, trim, 0x121214);
  yield 'house';
  solidRing(b, local(HOUSE, O), 0, TOP);
  b.building(X(2014.8), Z(1040.5), 13, 16.7, '#6d7074', 'Double Down Saloon');
  yield 'solid house';
}

function* porch(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [roof, board, under, posts, frame, bulbs] = [new Faces(O), new Faces(O), new Faces(O), new Faces(O), new Faces(O), new Pile()];
  const sheet = boards(b);
  const { z0, z1, x1, under: y0, eaves: y1, top: y2, lean: k } = PORCH;
  const x0 = front((z0 + z1) / 2);
  // the shingles: up from the eaves on three sides, a flat lid behind them
  const up = Math.hypot(k, y2 - y1) / 3;
  const [sw, se, ne, nw] = [[x0, y1, z1], [x1 + 0.12, y1, z1 + 0.12], [x1 + 0.12, y1, z0 - 0.12], [x0, y1, z0]] as const;
  const [tsw, tse, tne, tnw] = [[x0, y2, z1 - k], [x1 - k, y2, z1 - k], [x1 - k, y2, z0 + k], [x0, y2, z0 + k]] as const;
  roof.quad(se, ne, tne, tse, 0, (z1 - z0) / 3, 0, up);
  roof.quad(sw, se, tse, tsw, 0, (x1 - x0) / 3, 0, up);
  roof.quad(ne, nw, tnw, tne, 0, (x1 - x0) / 3, 0, up);
  board.deck([[x0, z0 + k], [x1 - k, z0 + k], [x1 - k, z1 - k], [x0, z1 - k]], y2, 4);
  under.deck([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, 4, true);
  box(board, x1 - 0.12, x1, z0, z1, y0, y1);
  for (const z of [z0 + 0.06, z1 - 0.06]) box(board, x0, x1 - 0.12, z - 0.06, z + 0.06, y0, y1);
  hang(sheet, O, sheet.cell(720, 42, happiest), [x1 + 0.02, (y0 + y1) / 2, (z0 + z1) / 2], 0, -1, z1 - z0 - 0.3, y1 - y0 - 0.02);
  for (const [x, z] of POSTS) {
    box(posts, x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, y0);
    b.collider(X(x) - 0.2, X(x) + 0.2, Z(z) - 0.2, Z(z) + 0.2, 0, y0, true);
  }
  b.collider(X(x0), X(x1), Z(z0), Z(z1), y0, y2);
  yield 'porch';
  // the two boards and the bulbs round them
  for (const [s, paint, px] of [[NAME, name, 520], [TONIGHT, tonight, 420]] as const) {
    const x = front(s.z);
    const [y, tall] = [(s.y0 + s.y1) / 2, s.y1 - s.y0];
    box(frame, x - 0.02, x + 0.24, s.z - s.half, s.z + s.half, s.y0, s.y1);
    hang(sheet, O, sheet.cell(px, Math.round((px * tall) / (s.half * 2)), paint), [x + 0.25, y, s.z], 0, -1, s.half * 2, tall);
    const n = Math.round((s.half * 2) / 0.26);
    const put = (py: number, z: number): void => {
      bulbs.add(new THREE.SphereGeometry(0.04, 6, 4), X(x + 0.27), py, Z(z));
      glow.point(X(x + 0.31), py, Z(z), BULB);
    };
    for (let i = 0; i <= n; i++) for (const py of [s.y0 + 0.06, s.y1 - 0.06]) put(py, s.z - s.half + 0.07 + ((s.half * 2 - 0.14) * i) / n);
    for (const z of [s.z - s.half + 0.07, s.z + s.half - 0.07]) for (const q of [0.33, 0.67]) put(s.y0 + tall * q, z);
  }
  // the bands' door, the leaf with the skeleton
  hang(sheet, O, sheet.cell(100, 204, loading), [front(LOADING.z, 0.03), LOADING.h / 2, LOADING.z], 0, -1, LOADING.w, LOADING.h);
  box(frame, front(LEAF.z) - 0.02, front(LEAF.z) + 0.07, LEAF.z - LEAF.w / 2, LEAF.z + LEAF.w / 2, 0.04, LEAF.h + 0.04);
  hang(sheet, O, sheet.cell(180, 360, jester), [front(LEAF.z, 0.08), LEAF.h / 2 + 0.04, LEAF.z], 0, -1, LEAF.w, LEAF.h);
  yield 'boards';
  // lamps: two under the roof, one over the wall by the name
  for (const [x, y, z] of [[2022.6, y0 - 0.04, 1040], [2022.6, y0 - 0.04, 1035.8], [front(1047.6, 0.2), 3.5, 1047.6]] as const) {
    bulbs.add(new THREE.SphereGeometry(0.09, 8, 6), X(x), y, Z(z));
    glow.point(X(x), y - 0.05, Z(z), BULB);
  }
  const barrel = new Pile();
  barrel.add(new THREE.CylinderGeometry(BARREL.r, BARREL.r * 0.86, 0.95, 14), X(BARREL.x), 0.48, Z(BARREL.z));
  b.collider(X(BARREL.x) - 0.32, X(BARREL.x) + 0.32, Z(BARREL.z) - 0.32, Z(BARREL.z) + 0.32, 0, 0.95, true);
  roof.mesh(b, look(b, 'dd shakes', 256, 256, shakes, { rough: 0.95, night: 0.5 }));
  tint(b, board, 0x2a2b2e);
  tint(b, under, 'soffit');
  tint(b, posts, 0x1c1a1a);
  tint(b, frame, 0x8a3a12);
  tint(b, bulbs, 'lamp');
  tint(b, barrel, 0x16171a);
  yield 'lamps';
}

function* ground(b: DistrictBuilder): Generator<string> {
  const paved = new Faces(O);
  paved.deck([[2021.1, 1032.2], [2025.4, 1032.2], [2025.4, 1048.95], [2021.1, 1048.95]], 0.02, 4);
  paved.mesh(b, forecourt(b, '#857d74', '#56504a'));
  yield* plant(b, PALMS.flatMap(([x, z, h]) => [FAN, x, z, h]), O);
  const poses = ['free', 'phone', 'pockets', 'talk'] as const;
  standers(b, 'double-down', WAITING.map(([x, z, yaw], i) => ({ x: X(x), y: 0, z: Z(z), yaw, pose: poses[i % poses.length] })));
  yield 'people';
  yield* boards(b).build(0.1, 0.95, { roughness: 0.6, alphaTest: 0.4 });
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-double-down',
    zone: 'Double Down Saloon',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 240,
    paving: null,
    estimate: { vertices: 14000, geometryMB: 1, canvasMB: 14 },
    pieces: [house, porch, ground],
  });
}
