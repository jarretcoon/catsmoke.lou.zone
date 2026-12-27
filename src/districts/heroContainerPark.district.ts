// Downtown Container Park, after photographs of it (`?district=heroContainerPark`): the mantis and the dome on Fremont Street, the blue container over the way
// in, shops in stacked containers on two levels round a courtyard, the playground with its slide tower and treehouse, and the stage on the lawn.
// Where it all stands: containerParkPlan.ts. What it sells: containerParkMenus.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import type { Rideable } from '../rides.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { Kit } from '../world/interiorKit.ts';
import { BOARD, SANS, WINDOW, paintBoards, paintHide, paintPaving, paintPlanks, paintRubber, paintWindows } from './containerParkArt.ts';
import { LOW_NEAR } from './seenFrom.ts';
import { container, deck, rail, rect, ribbed, shopFront, solidLine, solidRing, stairs, boardOf, cut, type Looks } from './containerParkKit.ts';
import { mantis } from './containerParkMantis.ts';
import './containerParkMenus.ts';
import { BEACON, COURT, DECKS, DECK_Y, DOME, GATE, MANTIS, ORIGIN, PLAIN, PLAY, SAILS, SHOPS, STAGE, STAIRS, TABLES, TOWER, TOYS, TREEHOUSE, TURN, UPPER, local, world, type Pt } from './containerParkPlan.ts';
import { gardenLooks } from './gardenKit.ts';
import { floodlit } from './heroCaesarsKit.ts';
import { canvasTexture, glowing, throughHaze } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';
import { solidWords } from './signLetters.ts';
import { sitters } from './sitters.ts';
import { standers, type Stander } from './standers.ts';

const ID = 'hero-container-park';
const BOUNDS = { minX: 3024, maxX: 3134, minZ: -5914, maxZ: -5768 };
const PI = Math.PI;
const H = 2.9; // a container
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const [LAWN_V0, LAWN_V1] = [70, 107] as const;

const painted = (b: DistrictBuilder, roughness: number, metalness = 0): THREE.MeshStandardMaterial => b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness }));

/** A repeating picture `metres` across. */
function tiled(b: DistrictBuilder, size: number, paint: (c: CanvasRenderingContext2D, size: number) => void): THREE.CanvasTexture {
  const t = canvasTexture(b, size, size, (c) => paint(c, size));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Flat ground over a (u, v) ring; the picture lies square to the park. */
function ground(b: DistrictBuilder, ring: readonly Pt[], y: number, m: THREE.Material, metres: number): void {
  const g = b.res.geometry(new THREE.ShapeGeometry(new THREE.Shape(ring.map(([u, v]) => new THREE.Vector2(u, -v)))).rotateX(-PI / 2));
  const [at, uv] = [g.attributes.position, g.attributes.uv];
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / metres, at.getZ(i) / metres);
  const floor = new THREE.Mesh(g.rotateY(TURN), m);
  floor.position.y = y;
  floor.receiveShadow = true;
  b.root.add(floor);
}

const spot = (b: DistrictBuilder, u: number, v: number, y = 0): THREE.Vector3 => b.toWorld(local(u, v)[0], y, local(u, v)[1], new THREE.Vector3());
/** A (u, v) heading as the crowd and the seats count it: 0 looks along +v, a quarter turn along +u. */
const facing = (a: number): number => a + TURN;
const askew = (turn: number, u: number, v: number, a: number, c: number): Pt => [u + a * Math.cos(turn) + c * Math.sin(turn), v - a * Math.sin(turn) + c * Math.cos(turn)];

// ---- the way in ---------------------------------------------------------------------------------------------------------------------

function gate(b: DistrictBuilder, k: Kit, m: Looks): void {
  const { u0, u1, v0, v1, y } = GATE;
  container(k, m, { u0, u1, v0, v1, color: 0x47789c }, y, H, false);
  const face = glowing(b, 0xf07a1c, 0xff7a18, 0.95, 0.1);
  const side = glowing(b, 0x9a3f12, 0xff5a10, 0.3, 0);
  // the letters stand half over its top edge, in front of the steel
  const l = solidWords('CONTAINER PARK', SANS, 12.6, 1.62, 0.22, 0.06);
  k.at((u0 + u1) / 2, y + H - 0.24, v0 - 0.3, PI, () => {
    for (const [g, mat] of [[l.face, face], [l.side, side]] as const) k.add(g, mat, 0xffffff, 0, 0, 0);
    for (let i = 0; i <= 6; i++) k.box(m.iron, 0x3a3c3e, -6 + i * 2, -0.36, -0.2, 0.05, 0.9, 0.05);
  });
  // its far end on two steel legs, its near end on the taco shop
  for (const v of [v0 + 0.3, v1 - 0.3]) {
    k.box(m.iron, 0x2c2f33, u1 - 0.4, y / 2, v, 0.24, y, 0.24);
    k.box(m.plain, 0x8f8a82, u1 - 0.4, 0.14, v, 0.6, 0.28, 0.6);
    const [x, z] = local(u1 - 0.4, v);
    b.collider(x - 0.24, x + 0.24, z - 0.24, z + 0.24, 0, y, true);
    k.box(m.iron, 0x2c2f33, u0 + 0.4, y / 2, v, 0.24, y, 0.24);
    const [xx, zz] = local(u0 + 0.4, v);
    b.collider(xx - 0.24, xx + 0.24, zz - 0.24, zz + 0.24, 0, y, true);
  }
  solidRing(b, rect(u0, u1, v0, v1), y, y + H, true);
  for (let i = 0; i < 5; i++) k.box(m.bulb, 0xffe2b0, u0 + 1.4 + i * 2.6, y - 0.04, (v0 + v1) / 2, 1.1, 0.05, 0.16);
}

/** Four containers on end under a white lantern, on the corner of the alley. */
function beacon(b: DistrictBuilder, k: Kit, m: Looks): void {
  const { u, v, half, high } = BEACON;
  const lantern = glowing(b, 0xf2f1ec, 0xeef2ff, 0.62, 0.05);
  for (let i = 0; i < 4; i++) container(k, m, { u0: u - half, u1: u + half, v0: v - half, v1: v + half, color: 0x30353b }, (i * high) / 4, high / 4, false);
  k.at(u, high, v, 0.12, () => {
    k.box(lantern, 0xffffff, 0, 1.9, 0, half * 2 + 0.3, 3.6, half * 2 + 0.3);
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.box(m.iron, 0x8a8e92, x * (half + 0.16), 1.9, z * (half + 0.16), 0.08, 3.7, 0.08);
    for (const y of [0.08, 1.9, 3.72]) k.box(m.iron, 0x8a8e92, 0, y, 0, half * 2 + 0.4, 0.07, half * 2 + 0.4);
  });
  solidRing(b, rect(u - half, u + half, v - half, v + half), 0, high + 3.7, true);
  // the park's name down the side that looks up Fremont Street
  const letters = glowing(b, 0xf07a1c, 0xff7a18, 0.8, 0.1);
  k.at(u, 0, v - half - 0.1, PI, () => [...'DOWNTOWN'].forEach((ch, i) => k.add(solidWords(ch, SANS, 1.2, 0.86, 0.06).face, letters, 0xffffff, 0, 10.9 - i * 1.12, 0.06)));
}

/** White cloth over a ball of triangles, with films inside. */
function dome(b: DistrictBuilder, k: Kit, m: Looks): void {
  const { u, v, r } = DOME;
  const cloth = b.nightGlow(b.res.material(throughHaze(new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.6, emissive: 0x0050ff, emissiveIntensity: 0, flatShading: true }))), 0, 0.6);
  const ico = new THREE.IcosahedronGeometry(1, 3);
  const at = ico.attributes.position;
  const low = -0.06;
  const pos: number[] = [];
  const seams = new Map<string, [THREE.Vector3, THREE.Vector3]>();
  const key = (p: THREE.Vector3): string => `${Math.round(p.x * 500)},${Math.round(p.y * 500)},${Math.round(p.z * 500)}`;
  for (let i = 0; i < at.count; i += 3) {
    const t = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(at, i + j));
    if (Math.max(...t.map((p) => p.y)) < 0.02) continue;
    for (const p of t) p.y = Math.max(low, p.y);
    for (const p of t) pos.push(p.x * r, p.y * r, p.z * r);
    for (let j = 0; j < 3; j++) {
      const [p, q] = [t[j], t[(j + 1) % 3]];
      if (p.y > low || q.y > low) seams.set([key(p), key(q)].sort().join('|'), [p, q]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  k.at(u, 0.3, v, 0, () => {
    k.add(g, cloth, 0xffffff);
    for (const [p, q] of seams.values()) {
      const [a, c] = [p.clone().multiplyScalar(r + 0.03), q.clone().multiplyScalar(r + 0.03)];
      const d = c.clone().sub(a);
      const bar = new THREE.CylinderGeometry(0.035, 0.035, d.length(), 4, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
      const o = a.add(c).multiplyScalar(0.5);
      k.add(bar, m.iron, 0x9aa2aa, o.x, o.y, o.z);
    }
    k.cyl(m.plain, 0x9a948a, 0, -0.15, 0, r + 0.2, r + 0.25, 0.34, 40);
    // the way in: a short black tunnel with a curtain, on the courtyard's side
    k.at(0, 0, r - 0.6, 0, () => {
      k.box(m.plain, 0x1c1e22, 0, 1.2, 0.8, 2.3, 2.6, 2.4);
      k.box(m.plain, 0x5a1422, 0, 1.02, 2.02, 1.5, 2.06, 0.04);
      for (let i = 0; i < 9; i++) k.box(m.plain, i % 2 ? 0x7a1c2e : 0x4a101c, -0.68 + i * 0.17, 1.02, 2.05, 0.09, 2.04, 0.04);
      k.box(m.iron, 0xb8bcc0, 0, 2.12, 2.06, 1.9, 0.06, 0.06);
      k.add(cut(2, 0.375, boardOf(SHEET.dome)), m.boards, 0xffffff, 0, 2.32, 2.03);
    });
  });
  const ring: Pt[] = Array.from({ length: 20 }, (_, i) => [u + Math.cos((i * PI) / 10) * r, v + Math.sin((i * PI) / 10) * r]);
  solidRing(b, ring, 0, r * 0.7, true);
  solidRing(b, rect(u - 1.2, u + 1.2, v + r - 1, v + r + 1.4), 0, 2.9, true);
  b.shopSpots.push({ kind: 'store', position: spot(b, u, v + r + 2.3), radius: 2.1, label: 'The Dome', catalog: 'cp-dome', hint: 'films all the way round' });
}

// ---- the shops ----------------------------------------------------------------------------------------------------------------------

/** Each name's place on the sheet of boards. */
const NAMES: readonly (readonly [string, string, string])[] = [
  ...SHOPS.map((s) => [s.name, ...s.board] as const),
  ...UPPER.filter((s) => s.name).map((s) => [s.name, ...s.board] as const),
  [TOYS.name, '#ffffff', '#e2382e'],
  ['The Dome', '#101a3a', '#ffffff'],
];
const SHEET = { upper: SHOPS.length, toys: NAMES.length - 2, dome: NAMES.length - 1 } as const;

function shops(b: DistrictBuilder, k: Kit, m: Looks): void {
  SHOPS.forEach((s, i) => {
    container(k, m, s, 0, H);
    shopFront(k, m, s, i, 0, H);
    solidRing(b, rect(s.u0, s.u1, s.v0, s.v1), 0, H, true);
    const [u, v] = [(s.face === 1 ? s.u1 : s.u0) + s.face * 1.1, (s.v0 + s.v1) / 2];
    const reach = Math.max(0, (s.v1 - s.v0) / 2 - 1.2);
    b.shopSpots.push({ kind: 'store', position: spot(b, u, v - reach), end: spot(b, u, v + reach), radius: 1.7, label: s.name, catalog: s.menu, hint: s.hint });
  });
  for (const [u0, u1, v0, v1, color] of PLAIN) {
    container(k, m, { u0, u1, v0, v1, color }, 0, H, false);
    solidRing(b, rect(u0, u1, v0, v1), 0, H, true);
  }
  let sheet: number = SHEET.upper;
  for (const s of UPPER) {
    const front = s.face === 1 ? s.u1 : s.u0;
    if (s.window === null) {
      terrace(b, k, m, s);
      continue;
    }
    container(k, m, s, DECK_Y, H);
    shopFront(k, m, { ...s, window: s.window }, sheet++, DECK_Y, H);
    solidRing(b, rect(s.u0, s.u1, s.v0, s.v1), DECK_Y, DECK_Y + H, true);
    const position = spot(b, front + s.face * 1, (s.v0 + s.v1) / 2, DECK_Y);
    if (s.menu) b.shopSpots.push({ kind: 'store', position, radius: 2, label: s.name, catalog: s.menu, hint: s.hint });
    else b.shopSpots.push({ kind: 'talk', position, radius: 2, label: s.name, hint: s.hint, say: () => s.say ?? '' });
  }
  // the beauty shop stands on posts over the passage to the west
  for (const v of [26.9, 30]) for (const u of [-18.5, -14.6, -10.9]) {
    k.box(m.iron, 0x3b3f43, u, DECK_Y / 2, v, 0.18, DECK_Y, 0.18);
    const [x, z] = local(u, v);
    b.collider(x - 0.14, x + 0.14, z - 0.14, z + 0.14, 0, DECK_Y, true);
  }
  DECKS.forEach((d, i) => {
    deck(b, k, m, d, i ? -1 : 1, STAIRS[i]);
    stairs(b, k, m, STAIRS[i]);
  });
  toys(b, k, m);
}

/** An open white steel frame on a shop's roof, with a floor, a rail round its back and tables. */
function terrace(b: DistrictBuilder, k: Kit, m: Looks, s: { u0: number; u1: number; v0: number; v1: number; face: 1 | -1 }): void {
  const { u0, u1, v0, v1, face } = s;
  const white = 0xf0eee8;
  const [mu, mv] = [(u0 + u1) / 2, (v0 + v1) / 2];
  k.box(m.planks, 0xffffff, mu, DECK_Y - 0.02, mv, u1 - u0, 0.05, v1 - v0);
  solidRing(b, rect(u0, u1, v0, v1), DECK_Y - 0.1, DECK_Y, false);
  const n = Math.max(2, Math.round((v1 - v0) / 3.4));
  for (let i = 0; i <= n; i++) {
    const v = v0 + 0.1 + ((v1 - v0 - 0.2) * i) / n;
    for (const u of [u0 + 0.1, u1 - 0.1]) {
      k.box(m.paint, white, u, DECK_Y + H / 2, v, 0.15, H, 0.15);
      const [x, z] = local(u, v);
      b.collider(x - 0.1, x + 0.1, z - 0.1, z + 0.1, DECK_Y, DECK_Y + H, true);
    }
    k.box(m.paint, white, mu, DECK_Y + H - 0.08, v, u1 - u0, 0.15, 0.13);
  }
  for (const u of [u0 + 0.1, u1 - 0.1]) k.box(m.paint, white, u, DECK_Y + H - 0.08, mv, 0.13, 0.15, v1 - v0);
  // slats for a little shade
  const slats = Math.round((v1 - v0) / 0.42);
  for (let i = 1; i < slats; i++) k.box(m.paint, 0xe2e0d8, mu, DECK_Y + H + 0.03, v0 + ((v1 - v0) * i) / slats, u1 - u0, 0.05, 0.09);
  const back = face === 1 ? u0 + 0.12 : u1 - 0.12;
  rail(b, k, m, [back, v0], [back, v1], DECK_Y);
  for (const v of [v0 + 0.1, v1 - 0.1]) rail(b, k, m, [u0, v], [u1, v], DECK_Y);
  for (let i = 0; i < n; i++) table(b, k, m, mu + (i % 2 ? 1.1 : -1), v0 + ((v1 - v0) * (i + 0.5)) / n, null, DECK_Y);
  bulbs(k, m, [u0 + 0.2, v0 + 0.3, DECK_Y + H - 0.3], [u1 - 0.2, v1 - 0.3, DECK_Y + H - 0.3], 0.16);
}

/** The toy shop: two levels, red over white, a yellow slide-shaped arrow and its name. */
function toys(b: DistrictBuilder, k: Kit, m: Looks): void {
  const { u, v, wide, long, turn } = TOYS;
  k.at(u, 0, v, turn, () => {
    const c = { u0: -wide / 2, u1: wide / 2, v0: -long / 2, v1: long / 2 };
    container(k, m, { ...c, color: 0xe8402e, face: 1 }, 0, H);
    shopFront(k, m, { ...c, color: 0xe8402e, face: 1, window: 1 }, SHEET.toys, 0, H);
    container(k, m, { ...c, v0: -long / 2 + 2.6, color: 0xf2c22e }, H + 0.02, H, false);
    for (let i = 0; i < 4; i++) {
      // toy blocks piled on the roof
      const s = 0.9 - i * 0.12;
      k.box(m.paint, [0x2f8ad0, 0x4ab04a, 0xe8402e, 0xf2c22e][i], 1.6 - i * 0.5, H + 0.03 + s / 2, -long / 2 + 0.8 + (i % 2) * 0.9, s, s, s, i * 0.6);
    }
  });
  const ring = rect(-wide / 2, wide / 2, -long / 2, long / 2).map(([a, c]) => askew(turn, u, v, a, c));
  solidRing(b, ring, 0, H, true);
  const [p, q] = [askew(turn, u, v, wide / 2 + 1.1, -long / 2 + 1.4), askew(turn, u, v, wide / 2 + 1.1, long / 2 - 1.4)];
  b.shopSpots.push({ kind: 'store', position: spot(b, ...p), end: spot(b, ...q), radius: 1.7, label: TOYS.name, catalog: TOYS.menu, hint: TOYS.hint });
}

// ---- the courtyard ------------------------------------------------------------------------------------------------------------------

/** A round café table with two chairs Lou can sit on, under an umbrella if it has a colour. */
function table(b: DistrictBuilder, k: Kit, m: Looks, u: number, v: number, shade: number | null, y = 0): void {
  const turn = (u * 1.7 + v * 0.9) % PI;
  k.at(u, y, v, turn, () => {
    k.cyl(m.iron, 0xd8dadc, 0, 0.74, 0, 0.42, 0.42, 0.035, 18);
    k.cyl(m.iron, 0x3a3c3e, 0, 0.37, 0, 0.035, 0.035, 0.74, 8);
    k.cyl(m.iron, 0x3a3c3e, 0, 0.03, 0, 0.24, 0.28, 0.05, 14);
    k.cyl(m.plain, 0xd8482e, 0.14, 0.82, 0.08, 0.035, 0.03, 0.12, 8);
    for (const s of [-1, 1]) {
      k.box(m.iron, 0xc8cacc, 0, 0.45, s * 0.74, 0.42, 0.03, 0.4);
      k.box(m.iron, 0xc8cacc, 0, 0.72, s * 0.94, 0.42, 0.3, 0.025, 0, s * 0.16);
      for (const x of [-0.19, 0.19]) for (const z of [0.57, 0.92]) k.box(m.iron, 0x6a6e72, x, 0.22, s * z, 0.025, 0.45, 0.025);
    }
    if (shade !== null) {
      k.cyl(m.plain, 0xe8e2d2, 0, 1.6, 0, 0.028, 0.028, 1.9, 8);
      k.cyl(m.plain, shade, 0, 2.5, 0, 0.05, 1.45, 0.46, 8);
      k.cyl(m.plain, shade, 0, 2.2, 0, 1.45, 1.45, 0.14, 8);
      k.cyl(m.plain, 0xe8e2d2, 0, 2.78, 0, 0.03, 0.04, 0.12, 6);
    }
  });
  const [x, z] = local(u, v);
  b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, y, y + 0.76);
  for (const s of [-1, 1]) {
    const [cu, cv] = askew(turn, u, v, 0, s * 0.74);
    const [cx, cz] = local(cu, cv);
    b.seat({ kind: 'chair', x: cx, y, z: cz, h: 0.47, yaw: facing(turn + (s === 1 ? PI : 0)) });
  }
}

/** A string of small lamps that sags between two points [u, v, y]. */
function bulbs(k: Kit, m: Looks, [u0, v0, y0]: readonly [number, number, number], [u1, v1, y1]: readonly [number, number, number], sag = 0.9): void {
  const long = Math.hypot(u1 - u0, v1 - v0);
  const n = Math.max(4, Math.round(long / 0.85));
  const at = (t: number): THREE.Vector3 => V(u0 + (u1 - u0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), v0 + (v1 - v0) * t);
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => at(i / 8))), 12, 0.012, 3), m.iron, 0x1a1a1a);
  for (let i = 1; i < n; i++) {
    const p = at(i / n);
    k.add(new THREE.OctahedronGeometry(0.06), m.bulb, 0xffe2b0, p.x, p.y - 0.09, p.z);
  }
}

/** Sand-coloured cloth stretched between posts. */
function sails(b: DistrictBuilder, k: Kit, m: Looks): void {
  const cloth = b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ color: 0xe6d6b0, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffc890, emissiveIntensity: 0 })), 0, 0.16);
  const N = 8;
  for (const [A, B, C, D] of SAILS) {
    const pos: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        // the edges draw in between the corners
        const [s, t] = [i / N, j / N].map((q, n) => 0.5 + (q - 0.5) * (1 - 0.17 * Math.sin((n ? i : j) / N * PI)));
        const p = [0, 1, 2].map((q) => (A[q] * (1 - s) + B[q] * s) * (1 - t) + (D[q] * (1 - s) + C[q] * s) * t);
        pos.push(p[0], p[2], p[1]);
        if (i < N && j < N) {
          const a = j * (N + 1) + i;
          idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    k.add(g, cloth, 0xffffff);
    for (const [u, v, y] of [A, B, C, D]) {
      k.cyl(m.paint, 0xd8d2c2, u, (y + 0.2) / 2, v, 0.09, 0.12, y + 0.2, 10);
      k.cyl(m.plain, 0x8f8a82, u, 0.08, v, 0.26, 0.28, 0.16, 12);
      const [x, z] = local(u, v);
      b.collider(x - 0.13, x + 0.13, z - 0.13, z + 0.13, 0, y, true);
    }
  }
}

function courtyard(b: DistrictBuilder, k: Kit, m: Looks): void {
  for (const [u, v, shade] of TABLES) table(b, k, m, u, v, shade);
  // orange wooden cubes to sit on, out by the mantis
  for (const [i, [u, v]] of ([[-11.6, -11.4], [-10.9, -12.6], [-12.7, -12.5], [3.2, -22.8], [4.4, -22.2], [3.6, -1.4]] as const).entries()) {
    k.box(m.plain, i % 2 ? 0xb8682c : 0xc87a34, u, 0.24, v, 0.46, 0.46, 0.46, i * 0.7);
    const [x, z] = local(u, v);
    b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 0.47);
    b.seat({ kind: 'stool', x, y: 0, z, h: 0.47, yaw: facing(i * 1.1) });
  }
  // the lamps strung over it all, from the slide tower outward
  const top = TOWER.high - 0.6;
  for (const [u, v, y] of [[-10.6, 11.9, 5.9], [-10.6, 30.2, 5.9], [16.6, 22.6, 5.9], [16.6, 45, 5.9], [13.2, 59.4, 3], [-11.2, 64.2, 3], [-12.8, 46, 3], [2, 82, 5.2]] as const) bulbs(k, m, [TOWER.u, TOWER.v, top], [u, v, y], 2.4);
  bulbs(k, m, [GATE.u1, GATE.v1, 5.6], [-10.6, 11.9, 5.7], 0.7);
  bulbs(k, m, [-10.6, 20, 5.7], [16.6, 26, 5.7], 1.5);
}

// ---- the playground -----------------------------------------------------------------------------------------------------------------

const slideCurve = (turns: number, u: number, v: number, r: number, y0: number, start: Pt, end: number): THREE.CatmullRomCurve3 => {
  // out of the tower, round and round, and out flat along +v
  const pts = [V(start[0], y0, start[1])];
  const n = Math.round(turns * 10);
  const a0 = Math.atan2(start[1] - v, start[0] - u);
  for (let i = 1; i <= n; i++) {
    const a = a0 + (end * (i / n) * turns * PI * 2);
    pts.push(V(u + Math.cos(a) * r, y0 - 0.1 - (y0 - 0.8) * (i / n), v + Math.sin(a) * r));
  }
  const last = pts[pts.length - 1];
  pts.push(V(last.x + (u - last.x) * 0.1, 0.55, last.z + 1.3), V(last.x + (u - last.x) * 0.1, 0.46, last.z + 2.4));
  return new THREE.CatmullRomCurve3(pts);
};

function playground(b: DistrictBuilder, k: Kit, m: Looks): void {
  const { u, v, half, high } = TOWER;
  // the tower: dark containers one on another, open windows, a mesh floor at each
  for (let i = 0; i < 4; i++) {
    const y = (i * high) / 4;
    container(k, m, { u0: u - half, u1: u + half, v0: v - half, v1: v + half, color: 0x34393f }, y, high / 4, false);
    for (const [a, ry] of [[0, 0], [PI / 2, 1], [PI, 2], [-PI / 2, 3]] as const) {
      if ((i + ry) % 2) continue;
      k.at(u + Math.sin(a) * (half + 0.01), y + 1.45, v + Math.cos(a) * (half + 0.01), a, () => {
        k.box(m.bulb, 0xffd8a0, 0, 0, 0, 1.2, 1.1, 0.04);
        for (let j = -3; j <= 3; j++) k.box(m.iron, 0x1c1e20, j * 0.18, 0, 0.04, 0.03, 1.14, 0.03);
        for (const yy of [-0.56, 0.56]) k.box(m.iron, 0x1c1e20, 0, yy, 0.03, 1.3, 0.06, 0.06);
      });
    }
  }
  rail(b, k, m, [u - half, v - half], [u + half, v - half], high, false);
  rail(b, k, m, [u - half, v + half], [u + half, v + half], high, false);
  rail(b, k, m, [u - half, v - half], [u - half, v + half], high, false);
  rail(b, k, m, [u + half, v - half], [u + half, v + half], high, false);
  solidRing(b, rect(u - half, u + half, v - half, v + half), 0, high, true);
  k.box(m.iron, 0x14161a, u, 1.05, v - half - 0.02, 1, 1.9, 0.06); // the way up
  k.add(solidWords('UP', SANS, 0.7, 0.34, 0.03).face, m.bulb, 0xffd8a0, u, 2.24, v - half - 0.06, PI);
  // two tubes: the long orange one Lou rides, a grey one on the other side
  const orange = slideCurve(1.75, u + 3.5, v, 1.75, 8.6, [u + half, v], 1);
  const grey = slideCurve(1.25, u - 3.1, v - 0.4, 1.6, 6, [u - half, v - 0.4], -1);
  for (const [c, color] of [[orange, 0xe07a22], [grey, 0x8d9499]] as const) {
    k.add(new THREE.TubeGeometry(c, 110, 0.5, 12), m.paint, color);
    const n = 15;
    for (let i = 1; i < n; i++) {
      // the flanges where one length is bolted to the next
      const [p, d] = [c.getPointAt(i / n), c.getTangentAt(i / n)];
      k.add(new THREE.TorusGeometry(0.52, 0.045, 5, 14).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d)), m.paint, new THREE.Color(color).multiplyScalar(0.8).getHex(), p.x, p.y, p.z);
    }
    const end = c.getPointAt(1);
    const [x, z] = local(end.x, end.z - 0.8);
    b.collider(x - 0.6, x + 0.6, z - 0.9, z + 0.9, 0, 0.95, true);
    // the post inside the coil
    const [pu, pv] = c === orange ? [u + 3.5, v] : [u - 3.1, v - 0.4];
    k.cyl(m.iron, 0x3b3f43, pu, c === orange ? 4.2 : 2.9, pv, 0.1, 0.12, c === orange ? 8.4 : 5.8, 10);
    const [px, pz] = local(pu, pv);
    b.collider(px - 0.14, px + 0.14, pz - 0.14, pz + 0.14, 0, 5, true);
  }
  slide(b, orange);
  treehouse(b, k, m);
  // sea creatures to climb on, in blue rubber
  for (const [cu, cv, s] of [[3.4, 41.6, 1], [-0.6, 45.8, 0.8], [3.2, 60, 0.9]] as const) {
    for (let i = 0; i < 5; i++) k.add(new THREE.SphereGeometry(0.42 * s, 14, 8, 0, PI * 2, 0, PI / 2), m.plain, [0x2fa0c8, 0x37b0a8, 0x2878a8][i % 3], cu + Math.sin(i * 0.9) * 0.5, 0.02, cv + i * 0.62 * s);
    const [x, z] = local(cu, cv + 1.2 * s);
    b.collider(x - 0.5, x + 0.5, z - 1.1 * s, z + 1.1 * s, 0, 0.4 * s);
  }
  // the fence, with a gate on each side
  PLAY.forEach((p, i) => {
    if (i === 8 || i === 18) return;
    rail(b, k, m, p, PLAY[(i + 1) % PLAY.length], 0.02);
  });
  k.box(m.plain, 0xe07a22, -2.1, 1.3, 39.2, 0.12, 2.6, 0.12);
  k.box(m.plain, 0xe07a22, 5.8, 1.3, 38.6, 0.12, 2.6, 0.12);
}

/** Up the tower's stairs and down the orange tube. */
function slide(b: DistrictBuilder, curve: THREE.CatmullRomCurve3): void {
  const [UP, RUN] = [3.6, 4.6];
  const foot: Pt = [TOWER.u, TOWER.v - TOWER.half - 1];
  const end = curve.getPointAt(1);
  let clock = 0;
  let on = false;
  const p = new THREE.Vector3();
  const t = (): number => {
    const s = Math.min(1, Math.max(0, (clock - UP) / RUN));
    return s * s * (1.6 - 0.6 * s);
  };
  const r: Rideable = {
    id: 'container-park-slide',
    kind: 'coaster',
    label: 'the big slide',
    boardRadius: 2.2,
    boardPoint: (out) => out.copy(spot(b, foot[0], foot[1])),
    seat: (out) => {
      if (clock < UP) {
        const s = clock / UP;
        const e = Math.min(1, s * 4);
        return out.copy(spot(b, foot[0], foot[1] + (TOWER.v - foot[1]) * e, 0.1 + 8.4 * Math.max(0, (s - 0.12) / 0.88)));
      }
      curve.getPointAt(t(), p);
      return out.copy(spot(b, p.x, p.z, p.y - 0.38));
    },
    yaw: () => {
      if (clock < UP) return facing(clock < UP * 0.25 ? 0 : clock * 1.6);
      curve.getTangentAt(Math.min(0.999, t()), p);
      return facing(Math.atan2(p.x, p.z));
    },
    exitPoint: (out) => out.copy(clock >= UP + RUN * 0.9 ? spot(b, end.x, end.z + 0.9, 0.05) : spot(b, foot[0], foot[1], 0.05)),
    canBoard: () => ({ ok: true }),
    canExit: () => (clock > UP && clock < UP + RUN ? { ok: false, reason: 'There is no stopping in a slide.' } : { ok: true }),
    onBoard: () => {
      clock = 0;
      on = true;
    },
    onExit: () => {
      on = false;
    },
    wantsExit: () => clock >= UP + RUN + 0.25,
    exitMessage: () => (clock >= UP + RUN ? 'Whee. Static in every single hair.' : undefined),
    boardPrompt: 'Press [G] to climb the tower and take the big slide',
    ridingPrompt: 'Down he goes.',
  };
  b.rideables.push(r);
  b.every((dt) => {
    if (on) clock += dt;
  });
}

/** Planks round a fat old trunk, steps winding up to them, a tin roof. The leaves are a real tree of the plan's. */
function treehouse(b: DistrictBuilder, k: Kit, m: Looks): void {
  const { u, v } = TREEHOUSE;
  const wood = [0x8a5f3c, 0x9a4a3a, 0xa87a4a, 0x74452c, 0xb8683a];
  const FLOOR = 2.45;
  k.at(u, 0, v, 0, () => {
    k.cyl(m.plain, 0x5f5a50, 0, 1.6, 0, 0.55, 0.95, 3.2, 11);
    for (let i = 0; i < 6; i++) k.cyl(m.plain, 0x57524a, Math.cos(i * 1.05) * 0.85, 0.28, Math.sin(i * 1.05) * 0.85, 0.1, 0.34, 0.7, 7, 0, 0, 0.3 * Math.sign(Math.cos(i * 1.05)));
    k.cyl(m.plain, 0x5f5a50, 0.2, 4.3, 0.1, 0.24, 0.55, 2.4, 9, 0, 0.08, -0.1);
    k.box(m.planks, 0xffffff, 0, FLOOR - 0.06, 0, 3.6, 0.12, 3.2);
    // walls of odd boards, a gap for the steps and a window each side
    for (let i = 0; i < 17; i++) {
      const x = -1.76 + i * 0.22;
      k.box(m.plain, wood[(i * 3) % 5], x, FLOOR + 0.55 + (i % 3) * 0.05, -1.58, 0.2, 1.1 + (i % 3) * 0.1, 0.05);
      if (i < 11) k.box(m.plain, wood[(i * 2) % 5], x, FLOOR + 0.55, 1.58, 0.2, 1.1 + (i % 4) * 0.08, 0.05);
      if (i < 14) for (const s of [-1, 1]) k.box(m.plain, wood[(i + (s > 0 ? 2 : 0)) % 5], s * 1.78, FLOOR + 0.55, -1.44 + i * 0.22, 0.05, 1.1 + (i % 2) * 0.12, 0.2);
    }
    for (const [x, z] of [[-1.7, -1.5], [1.7, -1.5], [-1.7, 1.5], [1.7, 1.5]]) {
      k.box(m.plain, 0x6a4a30, x, FLOOR + 1.2, z, 0.12, 2.4, 0.12);
      k.box(m.plain, 0x6a4a30, x * 0.9, FLOOR / 2, z * 0.9, 0.14, FLOOR, 0.14);
    }
    for (const s of [-1, 1]) k.add(ribbed(4.4, 2.2), m.paint, 0x8a6a52, 0, FLOOR + 2.62, s * 0.9, s > 0 ? 0 : PI, -PI / 2 + 0.42);
    // the steps, round the trunk from the south side
    for (let i = 0; i < 8; i++) {
      const a = 0.1 + i * 0.2;
      k.box(m.plain, wood[i % 5], 3.7 - i * 0.36, 0.28 + i * 0.29, 2.1 - a * 0.1, 0.4, 0.07, 0.9);
      k.box(m.plain, 0x6a4a30, 3.7 - i * 0.36, (0.28 + i * 0.29) / 2, 2.1 - a * 0.1, 0.07, 0.28 + i * 0.29, 0.07);
    }
    k.box(m.planks, 0xffffff, 1.05, FLOOR - 0.06, 2.05, 0.9, 0.1, 0.95);
    k.cyl(m.bulb, 0xffd8a0, 1.2, FLOOR + 1.9, 1.7, 0.09, 0.07, 0.24, 8);
    k.cyl(m.bulb, 0xffd8a0, -1.2, FLOOR + 1.9, -1.7, 0.09, 0.07, 0.24, 8);
  });
  solidRing(b, rect(u - 0.7, u + 0.7, v - 0.7, v + 0.7), 0, 5, true);
  solidRing(b, rect(u - 1.8, u + 1.8, v - 1.6, v + 1.6), FLOOR - 0.15, FLOOR, false);
  for (let i = 0; i < 8; i++) solidRing(b, rect(u + 3.5 - i * 0.36, u + 3.9 - i * 0.36, v + 1.6, v + 2.55), i < 3 ? 0 : 0.1 + i * 0.29, 0.31 + i * 0.29, false, 0.4);
  solidRing(b, rect(u + 0.6, u + 1.5, v + 1.55, v + 2.55), FLOOR - 0.15, FLOOR, false);
  solidLine(b, [u - 1.8, v - 1.6], [u + 1.8, v - 1.6], FLOOR, FLOOR + 1.1);
  solidLine(b, [u + 1.8, v - 1.6], [u + 1.8, v + 1.6], FLOOR, FLOOR + 1.1);
  solidLine(b, [u - 1.8, v - 1.6], [u - 1.8, v + 1.6], FLOOR, FLOOR + 1.1);
  solidLine(b, [u - 1.8, v + 1.6], [u + 0.4, v + 1.6], FLOOR, FLOOR + 1.1);
  const [x, z] = local(u - 1.2, v + 0.9);
  b.pickup(x, FLOOR + 0.4, z, 5, 'Treehouse Stash', false);
}

// ---- the lawn and the stage ---------------------------------------------------------------------------------------------------------

function stage(b: DistrictBuilder, k: Kit, m: Looks): void {
  const { u, v, wide, deep, turn } = STAGE;
  const screen = canvasTexture(b, 512, 192, (c) => {
    const g = c.createLinearGradient(0, 0, 512, 192);
    for (const [t, color] of [[0, '#1b1040'], [0.4, '#7a1a6a'], [0.7, '#e85a2a'], [1, '#ffc23a']] as const) g.addColorStop(t, color);
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 192);
    c.strokeStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 11; i++) {
      c.beginPath();
      c.arc(256, 230, 40 + i * 26, PI, 0);
      c.stroke();
    }
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.font = SANS.replace('#', '46');
    c.fillText('LIVE AT THE PARK', 256, 84);
    c.font = SANS.replace('#', '24');
    c.fillText('FREE SHOWS • EVERY WEEKEND', 256, 124);
  });
  const lit = b.nightGlow(b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: screen, emissiveMap: screen, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.7 }))), 0.25, 0.8);
  const on = (a: number, c: number): Pt => askew(turn, u, v, a, c);
  k.at(u, 0, v, turn, () => {
    // -v is the front, where the lawn is
    k.box(m.plain, 0x24262a, 0, 0.42, 0, wide, 0.84, deep);
    k.box(m.planks, 0xffffff, 0, 0.87, 0, wide, 0.06, deep);
    for (let i = 0; i < 3; i++) k.box(m.plain, 0x3a3d42, -wide / 2 + 1.2, 0.14 + i * 0.27, -deep / 2 - 0.9 + i * 0.3, 1.6, 0.27, 0.3);
    for (const x of [-wide / 2 + 0.3, wide / 2 - 0.3]) {
      for (const z of [-deep / 2 + 0.3, deep / 2 - 0.3]) {
        for (const [dx, dz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) k.box(m.iron, 0xb8bcc0, x + dx, 3.3, z + dz, 0.04, 4.9, 0.04);
        for (let i = 0; i < 9; i++) k.box(m.iron, 0xb8bcc0, x, 1.15 + i * 0.54, z, 0.32, 0.03, 0.32);
      }
    }
    k.box(m.plain, 0x2b2e33, 0, 5.86, 0, wide + 1, 0.18, deep + 1, 0, 0.05);
    k.box(m.iron, 0xb8bcc0, 0, 5.5, -deep / 2 + 0.3, wide, 0.28, 0.28);
    for (let i = 0; i < 7; i++) {
      k.cyl(m.iron, 0x16181b, -4.8 + i * 1.6, 5.2, -deep / 2 + 0.36, 0.13, 0.17, 0.34, 10, 0, 0.5);
      k.cyl(m.bulb, [0xff5a7a, 0xffd8a0, 0x5aa8ff][i % 3], -4.8 + i * 1.6, 5.06, -deep / 2 + 0.44, 0.13, 0.13, 0.03, 10, 0, 0.5);
    }
    k.box(m.plain, 0x16181b, 0, 3.1, deep / 2 - 0.36, wide - 1.6, 4.3, 0.16);
    k.add(cut(10, 3.75, [0, 0, 1, 1]), lit, 0xffffff, 0, 3.1, deep / 2 - 0.46, PI);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        k.box(m.plain, 0x131416, s * (wide / 2 - 1.1), 1.32 + i * 0.86, -deep / 2 + 0.9, 0.9, 0.84, 0.74);
        k.cyl(m.plain, 0x2c2f33, s * (wide / 2 - 1.1), 1.32 + i * 0.86, -deep / 2 + 0.52, 0.32, 0.32, 0.03, 16, 0, PI / 2);
      }
    }
    // the drums, two amps, a microphone
    k.cyl(m.paint, 0xb8372c, 0.2, 1.3, 1.9, 0.38, 0.38, 0.5, 18, 0, PI / 2);
    for (const [x, y, z, r, h] of [[-0.45, 1.5, 1.7, 0.2, 0.2], [0.75, 1.45, 1.6, 0.24, 0.3], [0.1, 1.75, 1.75, 0.17, 0.18], [0.45, 1.75, 1.8, 0.17, 0.18]] as const) k.cyl(m.paint, 0xb8372c, x, y, z, r, r, h, 14);
    for (const x of [-0.8, 1.15]) {
      k.cyl(m.iron, 0xd8b45a, x, 2.05, 1.9, 0.28, 0.28, 0.015, 18, 0, 0.16);
      k.cyl(m.iron, 0x9aa0a4, x, 1.45, 1.95, 0.015, 0.015, 1.15, 6);
    }
    for (const x of [-3, 3.4]) k.box(m.plain, 0x1c1a18, x, 1.3, 2.1, 0.8, 0.8, 0.44);
    k.cyl(m.iron, 0x9aa0a4, 0, 1.66, -2.4, 0.014, 0.014, 1.5, 6);
    k.cyl(m.iron, 0x1a1a1a, 0, 2.44, -2.44, 0.045, 0.03, 0.14, 8, 0, 0.6);
  });
  solidRing(b, rect(-wide / 2, wide / 2, -deep / 2, deep / 2).map(([a, c]) => on(a, c)), 0, 0.9, false);
  for (let i = 0; i < 3; i++) solidRing(b, rect(-wide / 2 + 0.4, -wide / 2 + 2, -deep / 2 - 1.05 + i * 0.3, -deep / 2 + 0.05).map(([a, c]) => on(a, c)), 0, 0.27 + i * 0.27, false, 0.4);
  for (const [a, c, w, h] of [[-wide / 2 + 0.3, -deep / 2 + 0.3, 0.3, 5.7], [wide / 2 - 0.3, -deep / 2 + 0.3, 0.3, 5.7], [-wide / 2 + 0.3, deep / 2 - 0.3, 0.3, 5.7], [wide / 2 - 0.3, deep / 2 - 0.3, 0.3, 5.7], [-wide / 2 + 1.1, -deep / 2 + 0.9, 0.45, 3.5], [wide / 2 - 1.1, -deep / 2 + 0.9, 0.45, 3.5], [0.2, 1.8, 0.6, 1.9]]) {
    const [x, z] = local(...on(a, c));
    b.collider(x - w, x + w, z - w, z + w, 0.9, h, true);
  }
  solidLine(b, on(-wide / 2 + 0.8, deep / 2 - 0.36), on(wide / 2 - 0.8, deep / 2 - 0.36), 0.9, 5.2, 0.2);
  // the band, and who came to hear it
  const band: Stander[] = ([[0, -2.1, 'call'], [-2.4, -0.6, 'hold'], [2.6, -0.8, 'hold'], [0.2, 2.7, 'cheer']] as const).map(([a, c, pose]) => {
    const [x, z] = local(...on(a, c));
    return { x, y: 0.9, z, yaw: facing(turn + PI), pose };
  });
  standers(b, 'band', band);
  const poses = ['cheer', 'film', 'gawk', 'sip', 'cheer', 'free', 'photo', 'pockets'] as const;
  const crowd: Stander[] = Array.from({ length: 16 }, (_, i) => {
    const [cu, cv] = on(-5 + (i % 6) * 1.9 + Math.sin(i * 7) * 0.5, -8.2 - Math.floor(i / 6) * 1.9 - Math.sin(i * 3) * 0.5);
    const [x, z] = local(cu, cv);
    return { x, y: 0.03, z, yaw: facing(turn + Math.sin(i * 5) * 0.3), pose: poses[i % poses.length] };
  });
  standers(b, 'lawn', crowd);
}

/** People on their feet, by what there is to look at; and a few who walk through. */
function people(b: DistrictBuilder): void {
  const list: Stander[] = ([[-8.8, -23.4, 0.9, 'photo'], [-9.7, -8.8, 1.5, 'gawk'], [1.4, -23.6, -0.6, 'film'], [2.9, -8.2, -1.9, 'gawk'], [-9.6, 15.2, -1.4, 'gawk'], [-9.5, 9, -1.6, 'talk'], [-8.9, 9.8, 2.6, 'talk'], [15.2, 33, 1.5, 'gawk'], [14.6, 20.6, 1.7, 'phone'], [-11.6, 40.4, -1.5, 'sip'], [11.9, 51.8, 1.4, 'talk'], [11.4, 52.9, 2, 'sip'], [-8, 81, -1.3, 'gawk'], [4.6, 27.2, -1.6, 'photo'], [3.8, 48.6, 0.2, 'gawk']] as const).map(([u, v, yaw, pose]) => {
    const [x, z] = local(u, v);
    return { x, y: 0.02, z, yaw: facing(yaw), pose };
  });
  standers(b, 'court', list);
  const up: Stander[] = ([[-8.2, 13.4, 1.6, 'lean'], [-8.3, 24, 1.5, 'phone'], [14.7, 27, -1.6, 'lean'], [14.8, 36, -1.5, 'photo']] as const).map(([u, v, yaw, pose]) => {
    const [x, z] = local(u, v);
    return { x, y: DECK_Y, z, yaw: facing(yaw), pose };
  });
  standers(b, 'deck', up);
  for (const [p, q] of [[[-9.9, -24], [-9.9, 2.4]], [[-5.8, 3.6], [-5.8, 43]], [[12.2, 14], [12.2, 22]], [[-5.6, 66], [-1.6, 78]], [[7.4, -23.4], [16.4, -23.4]]] as const) {
    const pts = [world(p[0], p[1]), world(q[0], q[1])] as [number, number][];
    for (let i = 0; i < 2; i++) b.crowd.tourists.push({ pts: i ? [pts[1], pts[0]] : pts, prop: 'none', y: 0 });
  }
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID];
  await ensureTerrain(BOUNDS);
  registry.add({
    id: ID,
    bounds: BOUNDS,
    origin: ORIGIN,
    version: 1,
    near: LOW_NEAR,
    estimate: { vertices: 200000, geometryMB: 10, canvasMB: 14 },
    build: function* (b: DistrictBuilder): Generator<string, void, void> {
      const windows = canvasTexture(b, WINDOW.w, WINDOW.h * WINDOW.rows, paintWindows);
      yield 'windows';
      const boards = canvasTexture(b, BOARD.w * BOARD.columns, BOARD.h * BOARD.rows, (c) => paintBoards(c, NAMES));
      yield 'boards';
      const glow = (map: THREE.Texture, day: number, night: number): THREE.MeshStandardMaterial =>
        b.nightGlow(b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: day, roughness: 0.5 }))), day, night);
      const m: Looks = {
        paint: floodlit(b, painted(b, 0.56, 0.22), 0.26),
        plain: floodlit(b, painted(b, 0.86), 0.2),
        iron: painted(b, 0.5, 0.5),
        windows: glow(windows, 0.12, 0.44),
        boards: glow(boards, 0.1, 0.5),
        bulb: glowing(b, 0xfff0d4, 0xffcf8a, 0.95, 0.08),
        planks: b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ map: tiled(b, 256, paintPlanks), roughness: 0.84, emissive: 0x3a2412, emissiveIntensity: 0 })), 0, 0.4),
      };
      yield 'looks';
      const paving = b.res.material(new THREE.MeshStandardMaterial({ map: tiled(b, 512, paintPaving), roughness: 0.88, polygonOffset: true, polygonOffsetFactor: 0.4, polygonOffsetUnits: 0.4 })); // (under the walks round it; with SITE_PAVING's the desert floor showed through from a low angle)
      ground(b, COURT, -0.012, paving, 7.2);
      ground(b, PLAY, 0.03, b.res.material(new THREE.MeshStandardMaterial({ map: tiled(b, 256, paintRubber), roughness: 0.95 })), 9);
      yield 'paving';
      const looks = yield* gardenLooks(b);
      ground(b, [[-6, LAWN_V0], [15.4, LAWN_V0], [22.6, LAWN_V0 + 3], [22.6, LAWN_V1], [-10, LAWN_V1], [-10, 95], [-5.6, 88]], 0.03, looks.grass, 5);
      const k = new Kit();
      const run = (fn: () => void): void => {
        k.at(0, 0, 0, TURN, fn);
        k.flush(b.root);
      };
      run(() => gate(b, k, m));
      yield 'gate';
      run(() => beacon(b, k, m));
      run(() => dome(b, k, m));
      yield 'dome';
      const hide = painted(b, 0.5, 0.35);
      hide.map = tiled(b, 256, paintHide);
      run(() => mantis(b, k, m, floodlit(b, hide, 0.5)));
      yield 'mantis';
      run(() => shops(b, k, m));
      yield 'shops';
      run(() => playground(b, k, m));
      yield 'playground';
      run(() => {
        // the wooden terrace in front of the smoker and the wine bar
        k.box(m.planks, 0xffffff, -9.6, 0.05, 49, 3.2, 0.1, 31);
        courtyard(b, k, m);
        sails(b, k, m);
      });
      yield 'courtyard';
      run(() => stage(b, k, m));
      sitters(b, () => true, (i) => i % 3 !== 1);
      people(b);
      yield 'people';
      for (const [color, power, reach, u, v, y] of [[0xffb070, 16, 18, -10.4, 1, 4.6], [0x7a98ff, 9, 16, 1.4, -2.6, 4.2], [0xffc890, 16, 22, -6.6, 22, 4.6], [0xffc890, 16, 22, 11.8, 34, 4.6], [0xffb070, 14, 18, -8, 56, 4.4], [0xff7ab0, 18, 20, 5, 80, 4.6]] as const) {
        const [x, z] = local(u, v);
        b.light(color, power, reach, x, y, z, 0);
      }
      for (let i = 0; i < 4; i++) {
        const c = rect(COURT[0][0], COURT[1][0], -25.9 + i * 33.4, -25.9 + (i + 1) * 33.4).map(([u, v]) => local(u, v));
        const [xs, zs] = [c.map((p) => p[0]), c.map((p) => p[1])];
        b.zone('Downtown Container Park', Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs));
      }
    },
  });
  return [ID];
}
