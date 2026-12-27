// The Mardi Gras Hotel & Casino (`?district=heroMardiGras`), 3500 Paradise Road, since 1977: three floors of open galleries round a court, arches of plaster
// and black iron rails, a tall copper front with the name over the doors and a flat roof on thin posts before them; behind, the pool, the hot tub in its star
// of brick, olive trees, the lawn with the round terrace. The doors open on insideMardiGras.district.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { COURT_DOOR, DOOR } from '../realMap/mardiGrasFacts.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { gallery, indent, leanTo } from './galleryKit.ts';
import type { Gallery } from './galleryKit.ts';
import { Faces, forecourt, outward, tint, words } from './hallKit.ts';
import type { P } from './hallKit.ts';
import { local, solidRing } from './heroChapelKit.ts';
import { lawn, rail, rooms } from './heroMardiGrasArt.ts';
import { BAY, CANOPY, CANOPY_POSTS, CANOPY_Y, CLUB, CLUB_Y, DECK, DEEP, EAVES, FLOORS, FRONT, HOUSE, LAWNS, LOUNGERS, OLIVES, ORIGIN, POOL, SHRUBS, SIDES, SITE, TABLES, TERRACE, TUB, WAITING } from './heroMardiGrasPlan.ts';
import { Pile } from './heroNynyKit.ts';
import type { Glow } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import { NARROW, SANS, SERIF, SLAB, fill, type } from './placeKit.ts';
import { HEDGE, SHRUB, plant } from './plantingKit.ts';
import { boards, box, doorOf, gardenTable, hang, inset, keyhole, leaves, lounger, mansard, round, seam, stucco, wall } from './roadsideKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';

const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const BULB = new THREE.Color(0xffd08a);
const COOL = new THREE.Color(0xfff2dc);
const N = HOUSE.length;

const beige = (b: DistrictBuilder) => stucco(b, 'mg stucco', '#cdb392', 'rgba(120,96,66,0.28)', '#4a3d30', 'rgba(255,206,140,0.42)');
const copper = (b: DistrictBuilder) => seam(b, 'mg copper', '#b27b4d', 'rgba(70,38,18,0.5)', '#6a4426');
/** One side, walked with the outside on the right. */
const side = (i: number): [P, P] => [HOUSE[(i + 1) % N], HOUSE[i]];

// ---------------------------------------------------------------- the house

function* house(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [court, lot, slab, post, under, plain, yellow, dark, shingle, ribs, trim, glassy] = Array.from({ length: 12 }, () => new Faces(O));
  const sheet = boards(b);
  const railing = sheet.cell(370, 95, rail);
  const kit = (w: Faces): Gallery => ({ wall: w, slab, post, under, sheet, rail: railing, o: O });
  const plan = { deep: DEEP, bay: BAY, floors: FLOORS, eaves: EAVES, rise: 0.95 };
  const posts: P[] = [];
  for (const [i, kind] of SIDES.entries()) {
    const [a, c] = side(i);
    if (kind === 'court') posts.push(...gallery(kit(court), a, c, { ...plan, arched: [2], ends: [0.3, 0.3] }));
    else if (kind === 'lot') posts.push(...gallery(kit(lot), a, c, { ...plan, arched: [2], ends: [0.3, 0.3] }));
    else if (kind === 'street') posts.push(...gallery(kit(lot), a, c, { ...plan, arched: [0, 1, 2], ends: [0.3, 0.3] }));
    if (kind !== 'plain' && kind !== 'front' && kind !== 'inner') {
      // the short walls at both ends of a gallery, flush with the front
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const on = (s: number): P => [a[0] + ((c[0] - a[0]) * s) / l, a[1] + ((c[1] - a[1]) * s) / l];
      plain.band([a, on(0.3)], 0, EAVES + 0.3, 8, 8);
      plain.band([on(l - 0.3), c], 0, EAVES + 0.3, 8, 8);
      yield `gallery ${i}`;
    }
    if (kind === 'plain') plain.band([a, c], 0, EAVES + 0.3, 8, 8);
    if (kind === 'inner') {
      wall(yellow, a, c, 0, 3.1, 4, 4, i === 5 ? [COURT_DOOR] : []);
      dark.band([a, c], 3.1, EAVES + 0.3, 4, 4);
    }
    if (kind === 'front') {
      wall(plain, a, c, 0, FRONT.y0 + 0.2, 8, 8, [DOOR]);
      // two dark arches either side of the doors, as on the drive
      for (const [s, w] of [[-5.7, 3.6], [5.7, 3.6]] as const) hang(sheet, O, sheet.cell(150, 125, (g, cw, ch, night) => {
        g.clearRect(0, 0, cw, ch);
        const path = (d: number): void => {
          g.beginPath();
          g.moveTo(d, ch);
          g.lineTo(d, ch * 0.45);
          g.quadraticCurveTo(d, d, cw / 2, d);
          g.quadraticCurveTo(cw - d, d, cw - d, ch * 0.45);
          g.lineTo(cw - d, ch);
          g.closePath();
        };
        path(1);
        g.fillStyle = '#e4d2b2';
        g.fill();
        path(8);
        const s2 = g.createLinearGradient(0, 0, 0, ch);
        s2.addColorStop(0, night ? '#ffcf86' : '#3a332c');
        s2.addColorStop(1, night ? '#a0602c' : '#1c1a18');
        g.fillStyle = s2;
        g.fill();
        for (let q = 1; q < 4; q++) fill(g, '#241c16', (cw * q) / 4 - 2, 8, 4, ch);
        fill(g, '#241c16', 8, ch * 0.5, cw - 16, 4);
      }), [c[0] * 0.5 + a[0] * 0.5 - 0.07, 1.72, DOOR.z + s], 0, 1, w, 3);
    }
  }
  yield 'sides';
  doorOf(DOOR, glassy, trim);
  doorOf(COURT_DOOR, glassy, trim);
  hang(sheet, O, sheet.cell(330, 80, (g, w, h, night) => {
    fill(g, night ? '#3a0f3a' : '#4a1650', 0, 0, w, h);
    type(g, 'CASINO', w * 0.28, h * 0.5, w * 0.42, h * 0.6, { font: SLAB, color: '#ffd84a' });
    type(g, 'HURRICANE ALLEY', w * 0.74, h * 0.34, w * 0.44, h * 0.3, { font: NARROW, color: '#8fe08a' });
    type(g, 'FRONT DESK  •  SLOTS  •  BAR', w * 0.74, h * 0.7, w * 0.44, h * 0.22, { font: SANS, color: '#ffffff' });
  }), [DOOR.x - 0.06, 3.55, DOOR.z], 0, 1, 5, 1.2);
  hang(sheet, O, sheet.cell(200, 60, (g, w, h) => {
    fill(g, '#4a1650', 0, 0, w, h);
    type(g, 'CASINO & BAR', w / 2, h / 2, w * 0.84, h * 0.5, { font: SLAB, color: '#ffd84a' });
  }), [COURT_DOOR.x + 0.06, 2.92, COURT_DOOR.z], 0, -1, 2.3, 0.62);
  // the roofs: brown shingle over both wings and the middle, low
  const [w0, e0] = [1634.4, 1772.6];
  for (const [ring, lean, rise] of [
    [[[w0, -1202.3], [e0 - 0.2, -1202], [e0, -1182.3], [w0, -1181.1]], 6.4, 2],
    [[[w0, -1164.9], [e0, -1166], [e0 + 0.5, -1145.4], [w0, -1144]], 6.6, 2],
    [[[w0, -1182.4], [1662.9, -1182.4], [1665.4, -1163.6], [w0, -1163.6]], 6.8, 2.2],
  ] as const) {
    const eaves = outward(ring as unknown as P[]);
    shingle.deck(mansard(shingle, eaves, EAVES + 0.3, EAVES + 0.3 + rise, lean, 4), EAVES + 0.3 + rise, 4);
    under.deck(eaves, EAVES + 0.29, 4, true);
  }
  yield 'roofs';
  // copper along Paradise Road: a low slope over the galleries, the tall front in the middle with the name on it
  for (const [a, c] of [side(13), side(17), side(11), side(0)].slice(0, 2)) leanTo(ribs, plain, a, c, { y0: EAVES + 0.25, y1: 11.5, out: 0.55, lean: 1.7, back: 2, tile: 4 });
  const [fa, fc] = side(15);
  leanTo(ribs, plain, [fa[0], fa[1] - 0.3], [fc[0], fc[1] + 0.3], { ...FRONT, tile: 4 });
  words(sheet, O, 'MARDI GRAS HOTEL', [FRONT.out * -1 + 1630.75, 8.1, (fa[1] + fc[1]) / 2], 0, 1, 1.75, { font: SLAB, color: '#ffffff', px: 60 });
  yield 'copper';
  court.mesh(b, rooms(b, 'mg court wall', ['#dcb75e', '#5c4722'], ['#4f1d1c', '#2a1011'], '#5a1a1c'));
  lot.mesh(b, rooms(b, 'mg street wall', ['#cdb392', '#4a3d30'], ['#8a5f4a', '#3a261e'], '#5a1a1c'));
  plain.mesh(b, beige(b));
  shingle.mesh(b, seam(b, 'mg shingle', '#8b6f54', 'rgba(60,42,28,0.35)', '#2c221a'));
  ribs.mesh(b, copper(b));
  tint(b, slab, 0xe2d0ae);
  tint(b, post, 0xcaa877);
  tint(b, under, 'soffit');
  tint(b, yellow, 0xd8b45c);
  tint(b, dark, 0x4f1d1c);
  tint(b, trim, 0x2a1d16);
  glassy.mesh(b, leaves(b, 'mg doors', '#2a1d16', '#ffd090'), false);
  yield 'colours';
  // solid: the rooms behind the galleries, and each post
  solidRing(b, local(indent(HOUSE, SIDES.map((k) => (k === 'court' || k === 'lot' || k === 'street' ? DEEP : 0))), O), 0, EAVES + 2);
  for (const [x, z] of posts) b.collider(X(x) - 0.15, X(x) + 0.15, Z(z) - 0.15, Z(z) + 0.15, 0, EAVES, true);
  solidRing(b, local(HOUSE, O), EAVES, EAVES + 1.8);
  for (const i of [13, 17, 8, 4]) {
    const [a, c] = side(i);
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    for (let s = BAY; s < l; s += BAY * 2) glow.point(X(a[0] + ((c[0] - a[0]) * s) / l), 2.7, Z(a[1] + ((c[1] - a[1]) * s) / l), BULB);
  }
  b.building(X(1646), Z(-1173), 30, 58, '#cdb392', 'Mardi Gras Hotel & Casino');
  yield 'solid house';
}

// ---------------------------------------------------------------- the roof over the drive

function* canopy(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [fascia, under, top] = [new Faces(O), new Faces(O), new Faces(O)];
  const iron = new Pile();
  const lamps = new Pile();
  const sheet = boards(b);
  const { under: y0, top: y1 } = CANOPY_Y;
  const ring = outward(CANOPY);
  fascia.band(ring, y0, y1, 8, 8, { closed: true });
  under.deck(CANOPY, y0, 4, true);
  top.deck(CANOPY, y1, 4);
  // thin iron posts, a lantern on each, the rail round the top
  const v = (x: number, y: number, z: number) => new THREE.Vector3(X(x), y, Z(z));
  for (const [x, z] of CANOPY_POSTS) {
    iron.bar(v(x, 0, z), v(x, y0, z), 0.07, 8);
    for (const s of [-1, 1]) iron.bar(v(x, y0 - 0.9, z), v(x, y0 - 0.1, z + s * 0.7), 0.03, 5);
    iron.bar(v(x, 3, z), v(x - 0.4, 3, z), 0.025, 5);
    lamps.add(new THREE.CylinderGeometry(0.13, 0.09, 0.32, 6), X(x - 0.4), 2.78, Z(z));
    iron.add(new THREE.ConeGeometry(0.17, 0.14, 6), X(x - 0.4), 3, Z(z));
    b.collider(X(x) - 0.12, X(x) + 0.12, Z(z) - 0.12, Z(z) + 0.12, 0, y0, true);
    glow.point(X(x - 0.4), 2.78, Z(z), BULB);
  }
  const c = CANOPY;
  const railing = sheet.cell(370, 95, rail);
  const rails: [number, number, number, number, number, number][] = [[1626.4, -1176.2, 0, 1, 7.6, 0], [1626.45, -1168.4, 0, 1, 7.6, 0], [1628.6, -1180, -1, 0, 4.6, 0], [1628.6, -1164.6, 1, 0, 4.6, 0]];
  for (const [x, z, ux, uz, w] of rails) for (const s of [1, -1]) hang(sheet, O, railing, [x, y1 + 0.5, z], ux * s, uz * s, w, 1);
  yield 'canopy';
  // the banner and the number on its edge
  const west = c[3][0] - 0.05;
  hang(sheet, O, sheet.cell(420, 90, (g, w, h) => {
    fill(g, '#efe9dc', 0, 0, w, h);
    fill(g, '#5a1a6a', 0, 0, w * 0.03, h);
    fill(g, '#2f8a3a', w * 0.97, 0, w * 0.03, h);
    type(g, 'HURRICANE ALLEY', w * 0.36, h * 0.34, w * 0.56, h * 0.44, { font: SLAB, color: '#5a1a6a' });
    type(g, 'BAR & GRILL  •  SLOTS  •  OPEN 24 HOURS', w * 0.4, h * 0.74, w * 0.7, h * 0.22, { font: SANS, color: '#3a3a3a' });
    type(g, 'WELCOME', w * 0.85, h * 0.5, w * 0.2, h * 0.3, { font: SERIF, color: '#c8901c' });
  }), [west, 4.98, -1173.4], 0, 1, 5, 1.05);
  hang(sheet, O, sheet.cell(170, 80, (g, w, h) => {
    fill(g, '#4c4a48', 0, 0, w, h);
    type(g, '3500', w / 2, h / 2, w * 0.8, h * 0.7, { font: SANS });
  }), [west, 4.98, -1166.4], 0, 1, 2.2, 1.04);
  fascia.mesh(b, beige(b));
  tint(b, under, 'soffit');
  tint(b, top, 0xb39a78);
  tint(b, iron, 0x17181a);
  tint(b, lamps, 'lamp');
  for (const z of [-1177.6, -1172.3, -1167]) glow.point(X(1628.7), y0 - 0.3, Z(z), COOL);
  solidRing(b, local(CANOPY, O), y0, y1);
  yield 'posts';
}

// ---------------------------------------------------------------- the court

function* court(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [paved, brick, water, tub, red, cap, green] = Array.from({ length: 7 }, () => new Faces(O));
  const d = DECK;
  const pool = outward(POOL);
  const rim = inset(pool, -0.42);
  const rect = (x0: number, x1: number, z0: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const star = round(TUB.x, TUB.z, TUB.r + 0.75, 16, TUB.r + 0.3);
  paved.deck(keyhole(rect(d.x0, 1724.6, d.z0, d.z1), rim), 0.02, 4);
  paved.deck(rect(1724.6, d.x1, d.z0, d.z1), 0.02, 4);
  brick.deck(keyhole(rim, pool), 0.05, 1);
  // the hot tub: a star of brick a step high, warm water a hand below its edge
  tub.band(outward(star), 0, 0.42, 1, 1, { closed: true });
  tub.deck(keyhole(star, round(TUB.x, TUB.z, TUB.r - 0.1, 16, TUB.r - 0.35)), 0.42, 1);
  water.deck(round(TUB.x, TUB.z, TUB.r, 16), 0.3, 1);
  b.collider(X(TUB.x - TUB.r - 0.35), X(TUB.x + TUB.r + 0.35), Z(TUB.z - TUB.r - 0.35), Z(TUB.z + TUB.r + 0.35), 0, 0.32, false);
  for (const [x, z, yaw] of [[TUB.x - TUB.r + 0.2, TUB.z, Math.PI / 2], [TUB.x + TUB.r - 0.2, TUB.z, -Math.PI / 2]] as const) b.seat({ kind: 'edge', x: X(x), y: 0.3, z: Z(z), h: 0.05, yaw, furniture: true, reach: 1.7 });
  yield 'pool deck';
  // paths along both wings and round the low house, the lawn, the round terrace in its hedge
  for (const r of [rect(1662.6, d.x0, -1181.8, -1178.6), rect(1665.2, d.x0, -1166.9, -1164.9), rect(1662.5, 1667.3, -1178.6, -1169.4), rect(1665.1, 1667.4, -1169.4, -1166.9), rect(1699.1, d.x0, -1178.6, -1166.9)]) paved.deck(r, 0.02, 4);
  for (const [x0, x1, z0, z1] of LAWNS) {
    const o = rect(x0, x1, z0, z1);
    paved.deck(keyhole(rect(d.x1, x1 + 1.6, d.z0, d.z1), o), 0.02, 4);
    green.deck(keyhole(o, round(TERRACE.x, TERRACE.z, TERRACE.r, 22)), 0.05, 4);
    paved.deck(round(TERRACE.x, TERRACE.z, TERRACE.r, 22), 0.05, 4);
    // the way across the grass to it
    paved.deck(rect(TERRACE.x - 0.9, TERRACE.x + 0.9, TERRACE.z + TERRACE.r - 0.3, z1), 0.06, 4);
  }
  paved.mesh(b, forecourt(b, '#dcd8ce', '#b9b4a8'));
  green.mesh(b, lawn(b));
  tint(b, brick, 0x9a4634);
  tint(b, tub, 0x9a4634);
  tint(b, water, 'water');
  yield 'ground';
  // the low dark-red house
  const club = outward(CLUB);
  red.band(club, 0, CLUB_Y, 4, 4, { closed: true });
  const eaves = inset(club, -0.5);
  cap.band(eaves, CLUB_Y - 0.1, CLUB_Y + 0.2, 4, 4, { closed: true });
  cap.deck(mansard(cap, eaves, CLUB_Y + 0.2, CLUB_Y + 1.6, 4.2, 4), CLUB_Y + 1.6, 4);
  cap.deck(eaves, CLUB_Y - 0.1, 4, true);
  solidRing(b, local(CLUB, O), 0, CLUB_Y + 0.4);
  const sheet = boards(b);
  const shut = sheet.cell(150, 110, (g, w, h, night) => {
    fill(g, '#e2d0ae', 0, 0, w, h);
    fill(g, night ? '#2a1011' : '#3a1516', w * 0.04, h * 0.05, w * 0.92, h * 0.95);
    for (let i = 0; i < 9; i++) fill(g, 'rgba(255,255,255,0.07)', w * 0.04, h * (0.1 + i * 0.1), w * 0.92, 2);
    fill(g, '#efe9dc', w * 0.3, h * 0.36, w * 0.4, h * 0.2);
    type(g, 'STAFF ONLY', w / 2, h * 0.46, w * 0.34, h * 0.11, { font: SANS, color: '#8a1a1c' });
  });
  for (const x of [1674, 1690]) for (const s of [-1, 1]) hang(sheet, O, shut, [x, 1.24, s < 0 ? -1178.6 : -1166.93], s, 0, 3.2, 2.45);
  tint(b, red, 0x5a201f);
  tint(b, cap, 0x7a5f48);
  yield 'low house';
  // umbrellas in teal, red and orange, white chairs, loungers
  const cloth = [new Faces(O), new Faces(O), new Faces(O)];
  const [pale, plastic, canvas] = [new Faces(O), new Faces(O), new Faces(O)];
  const poles = new Pile();
  for (const [i, [x, z, c]] of TABLES.entries()) gardenTable(b, O, x, z, cloth[c], c ? cloth[c] : pale, plastic, poles, 0.3 + i * 0.5);
  for (const [x, z, hx, hz] of LOUNGERS) lounger(b, O, x, z, hx, hz, canvas);
  for (const [i, c] of [0x35b0b4, 0xc4242a, 0xe0641c].entries()) tint(b, cloth[i], c);
  tint(b, pale, 0xd6eeee);
  tint(b, plastic, 0xf2efe6);
  tint(b, canvas, 0xf4f1ea);
  tint(b, poles, 0xc9ccce);
  yield 'tables';
  const trees = new Foliage();
  for (const [i, [x, z, h]] of OLIVES.entries()) {
    trees.broadleaf(X(x), 0, Z(z), h, i * 13 + 4);
    b.collider(X(x) - 0.22, X(x) + 0.22, Z(z) - 0.22, Z(z) + 0.22, 0, h * 0.6, true);
  }
  const wood = trees.mesh(foliageMaterial(b));
  if (wood) b.root.add(wood);
  yield 'olives';
  // the hedge round the terrace, open to the south, and the shrubs along the road
  const t = TERRACE;
  const ring = Array.from({ length: 13 }, (_, i) => i).filter((i) => i < 2 || i > 4 || false).map((i) => (i / 13) * Math.PI * 2);
  yield* plant(b, [...ring.flatMap((a) => [HEDGE, t.x + Math.cos(a) * (t.r + 0.4), t.z + Math.sin(a) * (t.r + 0.4), -a]), ...SHRUBS.flatMap(([x, z, r]) => [SHRUB, x, z, r])], O);
  for (const [x, z] of [[1712, -1173], [1718, -1173], [TUB.x, TUB.z]] as const) glow.point(X(x), 0.6, Z(z), new THREE.Color(0x5fe0ea));
  const poses = ['tow', 'talk', 'phone', 'pockets'] as const;
  standers(b, 'mardi-gras', WAITING.map(([x, z, yaw], i) => ({ x: X(x), y: 0, z: Z(z), yaw, pose: poses[i % poses.length] })));
  yield 'people';
  yield* boards(b).build(0.1, 0.95, { roughness: 0.5, alphaTest: 0.4 });
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-mardi-gras',
    zone: 'Mardi Gras Hotel & Casino',
    origin: ORIGIN,
    site: SITE,
    seenFrom: 420,
    paving: null,
    estimate: { vertices: 60000, geometryMB: 4, canvasMB: 22 },
    pieces: [house, canopy, court],
  });
}
