// The Downtown Las Vegas Events Center on a show night (`?district=heroEventsCenter`), after photographs of it: the stage under its grey arched roof with the
// screen behind the band, a block of artificial grass full of people, the two-storey VIP deck at the far end, white bar cubes down the side, food trucks, the
// sheds behind the stage and the fence with its two gates. Where it all stands: eventsCenterPlan.ts. What it sells: eventsCenterMenus.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ensureTerrain } from '../streaming/groundFlag.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import { Kit } from '../world/interiorKit.ts';
import { container, cut, rail, rect, solidLine, solidRing, type Looks } from './containerParkKit.ts';
import { LOW_NEAR } from './seenFrom.ts';
import { CROWD, DESK, FENCES, GATE_AT, GROUND, MASTS, ORIGIN, RAIL, SHEDS, STAGE, STAGE_STEPS, STANDS, TABLES, TOILETS, TURF, TURN, VIP, VIP_STAIRS, local, world, type Pt, type Stand } from './eventsCenterPlan.ts';
import './eventsCenterMenus.ts';
import { floodlit } from './heroCaesarsKit.ts';
import { canvasTexture, glowing, throughHaze } from './heroNynyKit.ts';
import { Glow } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import { show } from './ledArt.ts';
import { finishLeds, led } from './ledBoards.ts';
import { HEAVY, SLAB, type } from './placeKit.ts';
import { sitters } from './sitters.ts';
import { standers, type Stander } from './standers.ts';

const ID = 'hero-events-center';
const BOUNDS = { minX: 2446, maxX: 2600, minZ: -6054, maxZ: -5890 };
const PI = Math.PI;
const UP = new THREE.Vector3(0, 1, 0);
type V = readonly [number, number, number];

const painted = (b: DistrictBuilder, roughness: number, metalness = 0): THREE.MeshStandardMaterial => b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness }));
/** A (u, v) heading as the crowd and the seats count it: 0 looks along +v (to the stage), a quarter turn along +u. */
const facing = (a: number): number => a + TURN;
const spot = (b: DistrictBuilder, u: number, v: number, y = 0): THREE.Vector3 => b.toWorld(local(u, v)[0], y, local(u, v)[1], new THREE.Vector3());

/** A round bar from one (u, y, v) to another. */
function bar(k: Kit, m: THREE.Material, color: number, a: V, c: V, r: number, sides = 4): void {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...c)];
  const run = q.clone().sub(p);
  const g = new THREE.CylinderGeometry(r, r, run.length(), sides, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, run.normalize()));
  k.add(g, m, color, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2);
}

/** A square lattice truss: four chords and a zigzag on each side. */
function truss(k: Kit, m: THREE.Material, a: V, c: V, w: number, color = 0xb4b8bc): void {
  const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...c)];
  const dir = to.clone().sub(from);
  const len = dir.length();
  dir.divideScalar(len);
  const p = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP.clone();
  const q = dir.clone().cross(p).normalize();
  const at = (e: number, s: number): V => {
    const [i, j] = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const)[((e % 4) + 4) % 4];
    const o = from.clone().addScaledVector(dir, s).addScaledVector(p, (i * w) / 2).addScaledVector(q, (j * w) / 2);
    return [o.x, o.y, o.z];
  };
  for (let e = 0; e < 4; e++) bar(k, m, color, at(e, 0), at(e, len), 0.045);
  const n = Math.max(1, Math.round(len / (w * 1.5)));
  for (let i = 0; i < n; i++) for (let e = 0; e < 4; e++) bar(k, m, color, at(e + i, (i * len) / n), at(e + i + 1, ((i + 1) * len) / n), 0.022, 3);
}

// ---- the ground ---------------------------------------------------------------------------------------------------------------------

function lay(b: DistrictBuilder, ring: readonly Pt[], y: number, m: THREE.Material, metres: number): void {
  const g = b.res.geometry(new THREE.ShapeGeometry(new THREE.Shape(ring.map(([u, v]) => new THREE.Vector2(u, -v)))).rotateX(-PI / 2));
  const [at, uv] = [g.attributes.position, g.attributes.uv];
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / metres, at.getZ(i) / metres);
  const floor = new THREE.Mesh(g.rotateY(TURN), m);
  floor.position.y = y;
  floor.receiveShadow = true;
  b.root.add(floor);
}

function* ground(b: DistrictBuilder): Generator<string> {
  const roll = makeRng(hashString('events center ground'));
  const tile = (paint: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture => {
    const t = canvasTexture(b, 512, 512, paint);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  /** Specks that run on over the edges, so the tile has no seam. */
  const dot = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void => {
    for (const dx of [0, -512]) for (const dy of [0, -512]) if (x + w + dx > 0 && y + h + dy > 0) c.fillRect(x + dx, y + dy, w, h);
  };
  const asphalt = tile((c) => {
    c.fillStyle = '#77756f';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = ['rgba(52,52,54,0.22)', 'rgba(164,160,150,0.24)', 'rgba(120,112,100,0.24)'][i % 3];
      const s = 0.8 + roll() * 0.9;
      dot(c, roll() * 512, roll() * 512, s, s);
    }
    c.strokeStyle = 'rgba(48,48,50,0.34)';
    c.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      let [x, y] = [90 + roll() * 330, 90 + roll() * 330];
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 7; k++) c.lineTo((x += (roll() - 0.4) * 26), (y += (roll() - 0.5) * 30));
      c.stroke();
    }
  });
  lay(b, GROUND, -0.012, b.res.material(new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.96, polygonOffset: true, polygonOffsetFactor: 0.4, polygonOffsetUnits: 0.4 })), 8);
  yield 'asphalt';
  // artificial grass: short, very even, in rolls laid along the field, each with its nap the other way
  const turf = tile((c) => {
    for (const [i, color] of ['#3f7a38', '#47863d'].entries()) {
      c.fillStyle = color;
      c.fillRect(i * 256, 0, 256, 512);
    }
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = ['rgba(30,66,28,0.42)', 'rgba(110,164,84,0.36)', 'rgba(74,122,58,0.4)'][i % 3];
      dot(c, roll() * 512, roll() * 512, 1.1, 2 + roll() * 3.4);
    }
    c.fillStyle = 'rgba(28,58,26,0.35)';
    for (const x of [0, 256]) c.fillRect(x, 0, 2, 512);
  });
  const { u0, u1, v0, v1 } = TURF;
  lay(b, rect(u0, u1, v0, v1), 0.03, b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ map: turf, roughness: 0.97, emissive: 0x24401c, emissiveIntensity: 0 })), 0, 0.35), 7.3);
  yield 'grass';
}

// ---- the stage ----------------------------------------------------------------------------------------------------------------------

const BEAMS = [0xff3a7a, 0x3ab4ff, 0xffc23a, 0x9a4aff].map((c) => new THREE.Color(c));

function stage(b: DistrictBuilder, k: Kit, m: Looks, glow: Glow): void {
  const { u, u0, u1, v0, v1, top, roof } = STAGE;
  const [wide, deep, mv] = [u1 - u0, v1 - v0, (v0 + v1) / 2];
  k.box(m.plain, 0x232327, u, top / 2, mv, wide, top, deep);
  k.box(m.planks, 0x77777c, u, top + 0.01, mv, wide - 0.1, 0.03, deep - 0.1);
  // the black skirt, pleated
  for (let i = 0; i < 60; i++) k.box(m.plain, i % 2 ? 0x15151a : 0x1e1e24, u0 + ((i + 0.5) * wide) / 60, top / 2, v0 - 0.03, wide / 60, top - 0.04, 0.05);
  solidRing(b, rect(u0, u1, v0, v1), 0, top, false);
  for (const s of STAGE_STEPS) {
    const mu = (s.u0 + s.u1) / 2;
    for (let i = 0; i < 5; i++) {
      const [a, y] = [v1 - 6.3 + i * 0.5, (top * (i + 1)) / 6];
      k.box(m.iron, 0x3a3d42, mu, y / 2, a + 0.25, s.u1 - s.u0, y, 0.5);
      solidRing(b, rect(s.u0, s.u1, a, a + 0.5), 0, y, false, 0.2);
    }
    k.box(m.iron, 0x3a3d42, mu, top / 2, v1 - 1.9, s.u1 - s.u0, top, 3.8);
    solidRing(b, rect(s.u0, s.u1, v1 - 3.8, v1), 0, top, false);
    const outer = s.u0 < u ? s.u0 : s.u1;
    rail(b, k, m, [outer, v1 - 3.8], [outer, v1], top);
  }

  // four lattice towers and the grid on them, the grey roof cloth over it in a shallow arch, black cloth behind and at the wings
  const [a0, a1] = [u0 - 3.4, u1 + 3.4];
  for (const uu of [a0, a1]) for (const v of [v0 + 0.4, v1 - 0.6]) {
    truss(k, m.iron, [uu, 0, v], [uu, roof + 0.5, v], 0.9);
    k.box(m.plain, 0x8f8a80, uu, 0.3, v, 1.8, 0.6, 1.8);
    const [x, z] = local(uu, v);
    b.collider(x - 0.95, x + 0.95, z - 0.95, z + 0.95, 0, 0.6);
    b.collider(x - 0.55, x + 0.55, z - 0.55, z + 0.55, 0.6, roof, true);
  }
  for (const v of [v0 - 1.6, v0 + 4, v1 - 0.6]) truss(k, m.iron, [a0 - 0.6, roof, v], [a1 + 0.6, roof, v], 0.7);
  for (const uu of [a0, a1]) truss(k, m.iron, [uu, roof, v0 - 2.2], [uu, roof, v1], 0.7);
  const half = (a1 - a0) / 2 + 1.4;
  const rise = 2.7;
  const r = (half * half + rise * rise) / (2 * rise);
  const span = Math.asin(half / r);
  const arch = (long: number, from: number): THREE.BufferGeometry => new THREE.CylinderGeometry(r, r, long, 22, 1, true, from - span, 2 * span).rotateX(-PI / 2); // (a cylinder on its side: what is left of it is its top)
  const cloth = arch(deep + 5, 0);
  k.add(cloth, m.plain, 0x9aa3a8, u, roof + 0.55 + rise - r, mv - 1, 0);
  const lining = arch(deep + 4.9, 0);
  lining.index!.array.reverse();
  lining.attributes.normal.array.forEach((n, i, all) => { all[i] = -n; });
  k.add(lining, m.plain, 0x4a4f54, u, roof + 0.5 + rise - r, mv - 1, 0);
  // the gable at the front carries the name
  const gable = new THREE.Shape();
  gable.moveTo(-half, 0);
  for (let i = 0; i <= 20; i++) {
    const t = -span + (2 * span * i) / 20;
    gable.lineTo(Math.sin(t) * r, Math.cos(t) * r - r + rise);
  }
  k.add(new THREE.ShapeGeometry(gable), m.plain, 0x3a4046, u, roof + 0.55, mv - 1 - (deep + 5) / 2 + 0.02, PI);
  k.box(m.plain, 0x101014, u, (roof + top) / 2, v1 - 0.12, wide + 6, roof - top, 0.1);
  solidLine(b, [u0 - 3, v1 - 0.12], [u1 + 3, v1 - 0.12], top, roof, 0.2);
  for (const s of [-1, 1]) {
    const mu = s < 0 ? u0 - 1.6 : u1 + 1.6;
    k.box(m.plain, 0x101014, mu, (roof - 0.6) / 2 + 0.3, v0 + 0.3, 3, roof - 0.6, 0.1);
    solidLine(b, [mu - 1.5, v0 + 0.3], [mu + 1.5, v0 + 0.3], 0, 4, 0.2);
    // the speakers: a hang of cabinets that bends down to the front rows, and the subs in a row before the stage
    for (let i = 0; i < 10; i++) k.box(m.plain, 0x0c0c0e, u + s * (wide / 2 - 0.4), roof - 1 - i * 0.42, v0 - 1.7 + i * i * 0.012, 1.35, 0.39, 0.7, 0, -i * 0.028);
    for (let i = 0; i < 4; i++) k.box(m.plain, i % 2 ? 0x141417 : 0x19191d, u + s * (4.6 + i * 1.7), 0.42, v0 - 1, 1.6, 0.84, 0.9);
  }
  solidRing(b, rect(u - 10.6, u + 10.6, v0 - 1.5, v0 - 0.5), 0, 0.84, false);

  // the band's gear: the riser with the drums, amplifiers, monitors, microphones, a keyboard
  k.box(m.plain, 0x1b1b20, u, top + 0.3, mv + 2, 5, 0.6, 3.4);
  solidRing(b, rect(u - 2.5, u + 2.5, mv + 0.3, mv + 3.7), top, top + 0.6, false);
  for (const du of [-7.4, -5.6, 5.6, 7.4]) {
    k.box(m.plain, 0x161618, u + du, top + 0.72, mv + 2.6, 1.4, 1.44, 0.6);
    k.box(m.plain, 0x3a3a40, u + du, top + 0.6, mv + 2.29, 1.2, 1, 0.03);
    solidRing(b, rect(u + du - 0.7, u + du + 0.7, mv + 2.3, mv + 2.9), top, top + 1.44, true, 0.4);
  }
  for (const du of [-6.6, -2.4, 2.4, 6.6]) k.box(m.plain, 0x17171a, u + du, top + 0.17, v0 + 1, 0.9, 0.3, 0.6, 0, -0.35);
  for (const du of [-4.2, 0, 4.2]) {
    k.cyl(m.iron, 0x9aa0a4, u + du, top + 0.78, v0 + 2, 0.014, 0.014, 1.5, 5);
    k.cyl(m.iron, 0x1a1a1a, u + du, top + 1.56, v0 + 1.96, 0.045, 0.03, 0.14, 7, 0, 0.6);
  }
  k.box(m.plain, 0x202024, u + 7.6, top + 0.95, mv - 1.2, 1.5, 0.12, 0.42, -0.5);
  for (const s of [-0.5, 0.5]) k.box(m.iron, 0x55595e, u + 7.6 + s, top + 0.46, mv - 1.2 + s * 0.5, 0.05, 0.9, 0.05);
  solidRing(b, rect(u + 6.9, u + 8.3, mv - 1.6, mv - 0.8), top, top + 1, true, 0.4);

  // the lamps under the trusses, and what they throw after dark
  for (const [row, v] of [v0 - 1.6, v0 + 4].entries()) for (let i = 0; i < 12; i++) {
    const uu = u0 + 1 + (i * (wide - 2)) / 11;
    const c = (i + row * 2) % 4;
    k.box(m.plain, 0x121214, uu, roof - 0.72, v, 0.36, 0.5, 0.36, 0, 0.4);
    k.box(m.bulb, BEAMS[c].getHex(), uu, roof - 0.99, v - 0.08, 0.26, 0.05, 0.26, 0, 0.4);
    const p = local(uu, v);
    glow.point(p[0], roof - 1, p[1], BEAMS[c]);
    const q = row ? local(u + (uu - u) * 0.5, v0 + 1 + ((i * 5) % 7)) : local(u + (uu - u) * 1.9, v0 - 9 - ((i * 7) % 11) * 2.2);
    glow.line(new THREE.Vector3(p[0], roof - 1, p[1]), new THREE.Vector3(q[0], row ? top + 0.05 : 0.6, q[1]), BEAMS[c].clone().multiplyScalar(row ? 0.34 : 0.16));
  }
}

function screens(b: DistrictBuilder): void {
  const { u, u0, u1, v0, v1, top } = STAGE;
  const pages = [
    show({ bg: ['#2a0a4a', '#c01a6a'], art: 'guitar', ink: '#ffd23a', head: ['LIVE', 'DOWNTOWN'], sub: 'DOWNTOWN LAS VEGAS EVENTS CENTER', move: 'rays', change: 'wipe' }),
    show({ bg: ['#04122e', '#0a6aa8'], art: 'singer', ink: '#7ae0ff', head: ['MAKE', 'SOME NOISE'], sub: '3RD STREET, CAN YOU HEAR US', move: 'sparkle', change: 'blinds' }),
    show({ bg: ['#1a1204', '#b05a0a'], art: 'crown', ink: '#ffe08a', head: ['VIVA'], sub: 'TWO BLOCKS FROM FREMONT STREET', move: 'sparkle', change: 'fade' }),
  ];
  const turn = TURN + PI;
  const at = (uu: number, v: number): Pt => local(uu, v);
  const [x, z] = at(u, v1 - 0.24);
  led(b, { w: 14.6, h: 7.4, px: 34, pages, hold: 7, ahead: 0 }).face(x, top + 4.9, z, turn);
  const side = led(b, { w: 2.7, h: 5.4, px: 44, pages: [pages[1], pages[0]], hold: 7, ahead: 0 });
  for (const uu of [u0 - 1.6, u1 + 1.6]) {
    const [sx, sz] = at(uu, v0 + 0.22);
    side.face(sx, 6.4, sz, turn);
  }
}

// ---- the field ----------------------------------------------------------------------------------------------------------------------

function field(b: DistrictBuilder, k: Kit, m: Looks): void {
  // the rail the front row leans on, in steel panels with their feet on the crowd's side
  for (let u = RAIL.u0; u < RAIL.u1 - 0.1; u += 2.5) {
    k.box(m.iron, 0xa8adb2, u + 1.2, 1.1, RAIL.v, 2.4, 0.06, 0.06);
    k.box(m.iron, 0xa8adb2, u + 1.2, 0.14, RAIL.v, 2.4, 0.05, 0.05);
    for (let i = 0; i <= 10; i++) k.box(m.iron, 0xa8adb2, u + i * 0.24, 0.62, RAIL.v, 0.022, 0.94, 0.022);
    k.box(m.iron, 0x8c9196, u + 1.2, 0.05, RAIL.v - 0.45, 2.3, 0.05, 0.9);
  }
  solidLine(b, [RAIL.u0, RAIL.v], [RAIL.u1, RAIL.v], 0, 1.12, 0.16);

  // the sound desk: a low platform under a black tent, its back to the crowd's far half
  const { u, v, half } = DESK;
  k.box(m.plain, 0x1e1e22, u, 0.28, v, half * 2, 0.56, half * 2);
  solidRing(b, rect(u - half, u + half, v - half, v + half), 0, 0.56, false);
  for (const i of [-1, 1]) for (const j of [-1, 1]) k.cyl(m.iron, 0x9aa0a6, u + i * (half - 0.15), 1.9, v + j * (half - 0.15), 0.05, 0.05, 3.8, 6);
  k.add(new THREE.ConeGeometry(half * 1.5, 1.4, 4, 1, true).rotateY(PI / 4), m.plain, 0x1a1a1e, u, 4.45, v);
  k.box(m.iron, 0x3a3d42, u, 1.02, v + 1.7, 4.4, 0.92, 0.9);
  k.box(m.plain, 0x101113, u, 1.52, v + 1.7, 4.3, 0.08, 0.86, 0, 0.12);
  for (let i = 0; i < 14; i++) k.box(m.bulb, [0x5ad8ff, 0xffb040, 0x7aff8a][i % 3], u - 1.95 + i * 0.3, 1.6, v + 1.6 + (i % 2) * 0.24, 0.12, 0.03, 0.05);
  solidRing(b, rect(u - 2.2, u + 2.2, v + 1.25, v + 2.15), 0.56, 1.56, true, 0.4);

  // light masts at the corners of the grass
  for (const [mu, mv] of MASTS) {
    truss(k, m.iron, [mu, 0, mv], [mu, 9.4, mv], 0.5);
    k.box(m.plain, 0x8f8a80, mu, 0.3, mv, 1.3, 0.6, 1.3);
    const inward = mu < 50 ? 1 : -1;
    for (let i = 0; i < 4; i++) {
      k.box(m.iron, 0x2a2c30, mu + inward * 0.5, 8.3 + (i >> 1) * 0.8, mv - 0.6 + (i % 2) * 1.2, 0.3, 0.6, 0.95, 0, 0, inward * -0.35);
      k.box(m.bulb, 0xfff0d0, mu + inward * 0.67, 8.24 + (i >> 1) * 0.8, mv - 0.6 + (i % 2) * 1.2, 0.03, 0.5, 0.85, 0, 0, inward * -0.35);
    }
    const [x, z] = local(mu, mv);
    b.collider(x - 0.7, x + 0.7, z - 0.7, z + 0.7, 0, 0.6);
    b.collider(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0.6, 9, true);
  }

  // standing tables with white cloths by the bars
  for (const [tu, tv] of TABLES) {
    k.cyl(m.plain, 0xf2f1ec, tu, 0.54, tv, 0.3, 0.4, 1.08, 14);
    k.cyl(m.plain, 0xffffff, tu, 1.1, tv, 0.44, 0.44, 0.05, 16);
    k.cyl(m.plain, 0xd8262c, tu + 0.14, 1.2, tv + 0.08, 0.035, 0.03, 0.15, 8);
    const [x, z] = local(tu, tv);
    b.collider(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 0, 1.12);
  }
}

// ---- bars and food ------------------------------------------------------------------------------------------------------------------

const ROWS = STANDS.length + 1;
/** Each stand's name on its own strip of one picture; the last strip is the gates'. */
function names(c: CanvasRenderingContext2D, dark: boolean): void {
  const H = 1024 / ROWS;
  STANDS.forEach((s, i) => {
    c.fillStyle = s.band;
    c.fillRect(0, i * H, 1024, H);
    type(c, s.name.toUpperCase(), 512, (i + 0.53) * H, 940, H * 0.6, { font: s.truck ? SLAB : HEAVY, color: s.band === '#f2b52a' ? '#2a1a08' : '#ffffff' });
  });
  c.fillStyle = dark ? '#0a1430' : '#14265a';
  c.fillRect(0, (ROWS - 1) * H, 1024, H + 1);
  type(c, 'DOWNTOWN LAS VEGAS', 512, (ROWS - 0.68) * H, 900, H * 0.34, { font: HEAVY, color: '#ffd23a' });
  type(c, 'EVENTS CENTER', 512, (ROWS - 0.29) * H, 900, H * 0.36, { font: HEAVY, color: '#ffffff' });
}
const strip = (i: number): readonly [number, number, number, number] => [0, 1 - (i + 1) / ROWS, 1, 1 - i / ROWS];

function stands(b: DistrictBuilder, k: Kit, m: Looks, sign: THREE.Material): void {
  STANDS.forEach((s, i) => (s.truck === undefined ? cube(b, k, m, sign, s, i) : truck(b, k, m, sign, s, i)));
}

/** Where people stand to buy: along the open side. */
function counter(b: DistrictBuilder, s: Stand): void {
  const at = (s.face === 1 ? s.u1 : s.u0) + s.face * 1.5;
  b.shopSpots.push({ kind: 'store', position: spot(b, at, s.v0 + 1.4), end: spot(b, at, s.v1 - 1.4), radius: 1.8, label: s.name, catalog: s.menu, hint: s.hint });
  const [x, z] = world((s.u0 + s.u1) / 2 + s.face * 0.35, (s.v0 + s.v1) / 2);
  b.crowd.tourists.push({ pts: [[x, z], [x + 0.05, z]], prop: 'none', y: 0.2 });
}

/** A white container with its long side folded up over a counter, lit inside. */
function cube(b: DistrictBuilder, k: Kit, m: Looks, sign: THREE.Material, s: Stand, i: number): void {
  const H = 2.75;
  const [mv, long] = [(s.v0 + s.v1) / 2, s.v1 - s.v0];
  container(k, m, { u0: s.u0, u1: s.u1, v0: s.v0, v1: s.v1, color: 0xf1f1ee, face: s.face }, 0, H);
  const open = s.face === 1 ? s.u1 : s.u0;
  const back = s.face === 1 ? s.u0 : s.u1;
  k.at(open, 0, mv, s.face === 1 ? PI / 2 : -PI / 2, () => {
    // now +z looks out of the open side
    k.box(m.plain, 0x2b2b2f, 0, 0.55, -0.35, long - 0.3, 1.1, 0.5);
    k.box(m.plain, 0xe9e6de, 0, 1.13, -0.3, long - 0.2, 0.06, 0.74);
    k.box(m.plain, 0xd9d4c8, 0, H / 2, -2.72, long - 0.3, H - 0.3, 0.04);
    k.box(m.bulb, 0xffe6bc, 0, H - 0.2, -1.4, long - 0.8, 0.05, 0.12);
    for (const y of [1.35, 1.85]) k.box(m.plain, 0x6b5136, 0, y, -2.6, long - 0.9, 0.05, 0.26);
    for (let j = 0; j < 26; j++) {
      const y = j < 13 ? 1.35 : 1.85;
      k.cyl(m.paint, [0x2f7a3a, 0xc8862a, 0x8a1f2a, 0xd8d8d0, 0x2a4f9a][j % 5], -long / 2 + 0.7 + (j % 13) * ((long - 1.4) / 12), y + 0.15, -2.6, 0.035, 0.045, 0.27, 7);
    }
    for (const x of [-1.6, 0, 1.6]) k.box(m.iron, 0x22262b, x, 1.3, -0.42, 0.34, 0.26, 0.05, PI, -0.3);
    for (const x of [-0.8, 0.8]) for (let j = 0; j < 3; j++) k.cyl(m.iron, 0xc9ccd0, x + j * 0.12, 1.36, -0.15, 0.02, 0.026, 0.38, 7);
    // the lifted side as an awning on two struts, the name along its edge
    k.box(m.paint, 0xf1f1ee, 0, H + 0.1, 0.72, long - 0.1, 0.06, 1.5, 0, -0.06);
    for (const x of [-long / 2 + 0.2, long / 2 - 0.2]) bar(k, m.iron, 0x55595e, [x, 1.7, 0.05], [x, H + 0.1, 1.3], 0.025, 5);
    k.add(cut(long - 0.2, 0.74, strip(i)), sign, 0xffffff, 0, H + 0.42, 1.48);
    k.box(m.plain, 0x1c1c20, 0, H + 0.42, 1.44, long - 0.12, 0.8, 0.05);
  });
  solidRing(b, s.face === 1 ? rect(open - 0.72, open, s.v0, s.v1) : rect(open, open + 0.72, s.v0, s.v1), 0, 1.16, false, 0.4);
  solidLine(b, [back, s.v0], [back, s.v1], 0, H, 0.12);
  for (const v of [s.v0, s.v1]) solidLine(b, [s.u0, v], [s.u1, v], 0, H, 0.12);
  solidRing(b, rect(s.u0, s.u1, s.v0, s.v1), H, H + 0.1, false);
  counter(b, s);
}

/** A step van that sells through a hatch in its side; it stands with its nose to the stage. */
function truck(b: DistrictBuilder, k: Kit, m: Looks, sign: THREE.Material, s: Stand, i: number): void {
  const [wu, long, mu, mv] = [s.u1 - s.u0, s.v1 - s.v0, (s.u0 + s.u1) / 2, (s.v0 + s.v1) / 2];
  const body = long - 1.5; // the rest is the cab
  const color = s.truck!;
  const dark = new THREE.Color(color).multiplyScalar(0.55).getHex();
  k.at(mu, 0, mv, s.face === 1 ? PI / 2 : -PI / 2, () => {
    // +z looks out of the hatch, x runs along the van; its nose is at `n`, toward the stage
    const n = -s.face;
    const cx = -n * (long - body) * 0.5;
    const [y0, H] = [0.55, 2.35];
    const side = (z: number): void => { k.box(m.paint, color, cx, y0 + H / 2, z, body, H, 0.06); };
    side(-wu / 2);
    // the hatch: the wall round it, the counter under it, the kitchen behind
    const hole = { w: 3.1, y0: 1.32, y1: 2.42 };
    k.box(m.paint, color, cx, (y0 + hole.y0) / 2, wu / 2, body, hole.y0 - y0, 0.06);
    k.box(m.paint, color, cx, (hole.y1 + y0 + H) / 2, wu / 2, body, y0 + H - hole.y1, 0.06);
    for (const d of [-1, 1]) k.box(m.paint, color, cx + d * (hole.w / 2 + (body - hole.w) / 4), (hole.y0 + hole.y1) / 2, wu / 2, (body - hole.w) / 2, hole.y1 - hole.y0, 0.06);
    k.box(m.plain, 0xcfd3d6, cx, hole.y0, wu / 2 + 0.2, hole.w + 0.2, 0.05, 0.5);
    k.box(m.plain, 0xbfc4c8, cx, 1.85, -wu / 2 + 0.1, body - 0.2, 2, 0.05);
    k.box(m.iron, 0x7d8388, cx, 1.62, -wu / 2 + 0.5, hole.w, 0.5, 0.7);
    k.box(m.bulb, 0xffe6bc, cx, 2.62, 0, hole.w, 0.05, 0.14);
    k.box(m.paint, dark, cx, 2.6, wu / 2 + 0.62, hole.w + 0.1, 0.05, 1.25, 0, 0.32);
    for (const d of [-1, 1]) k.box(m.paint, color, cx + (d * body) / 2, y0 + H / 2, 0, 0.06, H, wu);
    k.box(m.paint, 0xf2f0ea, cx, y0 + H, 0, body + 0.06, 0.1, wu + 0.06);
    k.box(m.plain, 0x2a2c30, 0, 0.5, 0, long - 0.2, 0.16, wu - 0.3);
    k.box(m.iron, 0x9aa0a6, cx - 1, y0 + H + 0.25, -0.4, 0.9, 0.42, 0.8);
    k.add(cut(body - 0.3, 0.46, strip(i)), sign, 0xffffff, cx, y0 + H - 0.21, wu / 2 + 0.04);
    k.add(cut(body - 0.3, 0.46, strip(i)), sign, 0xffffff, cx, 1.9, -wu / 2 - 0.04, PI);
    // the cab: a short hood, the windshield, lamps
    const nose = n * (long / 2);
    k.box(m.paint, color, nose - n * 0.72, 1.25, 0, 1.44, 1.35, wu - 0.1);
    k.box(m.paint, 0xf2f0ea, nose - n * 0.86, 2.5, 0, 1.1, 0.12, wu - 0.1);
    k.box(m.iron, 0x1c2830, nose - n * 0.42, 2.18, 0, 0.05, 0.72, wu - 0.34, 0, 0, n * 0.3);
    for (const d of [-1, 1]) {
      k.box(m.iron, 0x1c2830, nose - n * 1.0, 2.18, d * (wu / 2 - 0.06), 0.8, 0.6, 0.04);
      k.box(m.bulb, 0xfff4dc, nose + n * 0.01, 1.0, d * (wu / 2 - 0.34), 0.04, 0.2, 0.3);
      for (const x of [nose - n * 1.0, nose - n * (long - 1.5)]) {
        k.cyl(m.plain, 0x18181a, x, 0.42, d * (wu / 2 - 0.16), 0.42, 0.42, 0.26, 18, 0, PI / 2);
        k.cyl(m.iron, 0xb8bcc0, x, 0.42, d * (wu / 2 - 0.02), 0.2, 0.2, 0.03, 12, 0, PI / 2);
      }
    }
    k.box(m.iron, 0xb8bcc0, nose + n * 0.06, 0.62, 0, 0.12, 0.2, wu - 0.1);
  });
  solidRing(b, rect(s.u0, s.u1, s.v0, s.v1), 0, 2.95, true, 0.4);
  counter(b, s);
}

// ---- the VIP deck -------------------------------------------------------------------------------------------------------------------

function vip(b: DistrictBuilder, k: Kit, m: Looks): void {
  const { u0, u1, v0, v1, floor, roof } = VIP;
  const [mu, mv, wide, deep] = [(u0 + u1) / 2, (v0 + v1) / 2, u1 - u0, v1 - v0];
  const plank = new THREE.PlaneGeometry(wide, deep).rotateX(-PI / 2);
  const uv = plank.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * wide) / 1.2, (uv.getY(i) * deep) / 1.2);
  k.add(plank, m.planks, 0xffffff, mu, floor + 0.004, mv);
  k.box(m.plain, 0xf1f0ec, mu, floor - 0.17, mv, wide, 0.32, deep);
  solidRing(b, rect(u0, u1, v0, v1), floor - 0.33, floor, false);
  // the white roof in seven bays, each a low hip of cloth on its posts
  const bays = 7;
  for (let i = 0; i < bays; i++) {
    const c = u0 + ((i + 0.5) * wide) / bays;
    k.add(new THREE.ConeGeometry(Math.SQRT1_2, 1.15, 4, 1, true).rotateY(PI / 4).scale(wide / bays, 1, deep + 0.6), m.plain, 0xfafaf6, c, roof + 0.57, mv);
    k.box(m.plain, 0xf4f4ee, c, roof - 0.12, v1 + 0.28, wide / bays - 0.05, 0.3, 0.03);
    k.box(m.plain, 0xf4f4ee, c, roof - 0.12, v0 - 0.28, wide / bays - 0.05, 0.3, 0.03);
  }
  for (let i = 0; i <= bays; i++) for (const v of [v0 + 0.12, v1 - 0.12]) {
    const u = Math.min(u1 - 0.12, Math.max(u0 + 0.12, u0 + (i * wide) / bays));
    k.box(m.iron, 0xd6d8da, u, roof / 2, v, 0.12, roof, 0.12);
    const [x, z] = local(u, v);
    b.collider(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, floor - 0.35, true);
    b.collider(x - 0.1, x + 0.1, z - 0.1, z + 0.1, floor, roof, true);
  }
  rail(b, k, m, [u0, v1 - 0.06], [u1, v1 - 0.06], floor);
  rail(b, k, m, [u0, v0 + 0.06], [u1, v0 + 0.06], floor);
  // up at both ends: along the back half of the deck, the front half of each end railed
  const gate = [v0 + 0.5, v0 + 2.9] as const;
  for (const s of VIP_STAIRS) {
    const [foot, head] = s.up === 1 ? [s.u0, s.u1] : [s.u1, s.u0];
    const n = 16;
    for (let i = 0; i < n; i++) {
      const y = ((i + 1) * floor) / n;
      const [a, c] = [foot + ((head - foot) * i) / n, foot + ((head - foot) * (i + 1)) / n];
      k.box(m.planks, 0xffffff, (a + c) / 2, y - 0.03, (gate[0] + gate[1]) / 2, Math.abs(c - a) + 0.03, 0.05, gate[1] - gate[0]);
      solidRing(b, rect(Math.min(a, c), Math.max(a, c), gate[0], gate[1]), i < 6 ? 0 : y - 0.35, y, false, 0.18);
    }
    const long = Math.hypot(head - foot, floor);
    const slope = Math.atan2(floor, head - foot);
    for (const v of gate) {
      k.box(m.iron, 0x3b3f43, (foot + head) / 2, floor / 2 - 0.1, v, long, 0.24, 0.05, 0, 0, slope);
      k.box(m.iron, 0x26282b, (foot + head) / 2, floor / 2 + 0.95, v, long, 0.05, 0.05, 0, 0, slope);
      for (let i = 0; i <= 8; i++) k.box(m.iron, 0x26282b, foot + ((head - foot) * i) / 8, (i * floor) / 8 + 0.46, v, 0.025, 0.98, 0.025);
    }
    rail(b, k, m, [head, gate[1]], [head, v1], floor);
  }
  // sofas and low tables on both levels, all looking at the stage; the bars at the back
  for (const y of [0, floor]) {
    for (let i = 0; i < 6; i++) {
      const u = u0 + 5 + i * 7.45;
      k.box(m.plain, 0xf3f1ea, u, y + 0.24, v1 - 3.1, 2.3, 0.42, 0.9);
      k.box(m.plain, 0xf3f1ea, u, y + 0.62, v1 - 3.48, 2.3, 0.6, 0.18);
      for (const d of [-1.1, 1.1]) k.box(m.plain, 0xe9e6dc, u + d, y + 0.42, v1 - 3.1, 0.16, 0.5, 0.9);
      k.box(m.plain, i % 2 ? 0xd8262c : 0x1d57a8, u - 0.6, y + 0.6, v1 - 3.32, 0.42, 0.36, 0.14, 0.2, -0.25);
      k.cyl(m.iron, 0x3a3d42, u, y + 0.2, v1 - 1.9, 0.05, 0.26, 0.4, 10);
      k.cyl(m.plain, 0x2a2c30, u, y + 0.42, v1 - 1.9, 0.42, 0.42, 0.04, 16);
      k.cyl(m.bulb, 0xffcf8a, u, y + 0.5, v1 - 1.9, 0.05, 0.05, 0.1, 8);
      solidRing(b, rect(u - 1.15, u + 1.15, v1 - 3.55, v1 - 2.65), y, y + 0.45, false, 0.4);
      solidRing(b, rect(u - 0.35, u + 0.35, v1 - 2.2, v1 - 1.6), y, y + 0.44, false, 0.35);
      for (const d of [-0.55, 0.55]) {
        const [x, z] = local(u + d, v1 - 3.05);
        b.seat({ kind: 'lounger', furniture: true, x, y, z, h: 0.45, yaw: facing(0) });
      }
    }
    const long = 9;
    k.box(m.plain, 0xffffff, mu, y + 0.54, v0 + 2, long, 1.08, 0.6);
    k.box(m.plain, 0x2a2c30, mu, y + 1.1, v0 + 2, long + 0.2, 0.06, 0.8);
    k.box(m.bulb, y ? 0x7ac8ff : 0xffb0d0, mu, y + 0.96, v0 + 2.32, long - 0.2, 0.05, 0.03);
    k.box(m.plain, 0x3a2d22, mu, y + 1, v0 + 0.5, long, 2, 0.34);
    for (let i = 0; i < 24; i++) k.cyl(m.paint, [0x2f7a3a, 0xc8862a, 0xd8d8d0, 0x8a1f2a][i % 4], mu - long / 2 + 0.4 + (i % 12) * 0.74, y + (i < 12 ? 1.4 : 2.14), v0 + 0.72 - (i < 12 ? 0 : 0.2), 0.035, 0.045, 0.27, 7);
    solidRing(b, rect(mu - long / 2, mu + long / 2, v0 + 1.7, v0 + 2.35), y, y + 1.12, false, 0.35);
    solidRing(b, rect(mu - long / 2, mu + long / 2, v0 + 0.3, v0 + 0.7), y, y + 2, true, 0.4);
    b.shopSpots.push({ kind: 'store', position: spot(b, mu - 3, v0 + 3.4, y), end: spot(b, mu + 3, v0 + 3.4, y), radius: 1.8, label: y ? 'VIP Terrace Bar' : 'VIP Lounge Bar', catalog: 'dlvec-vip', hint: 'bottle service, by the glass' });
  }
}

// ---- the edges ----------------------------------------------------------------------------------------------------------------------

function edges(b: DistrictBuilder, k: Kit, m: Looks, sign: THREE.Material): void {
  for (const [p, q] of FENCES) {
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    k.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0]), () => {
      const n = Math.max(1, Math.round(long / 3));
      const w = long / n;
      for (let i = 0; i < n; i++) k.box(m.plain, 0x1d2024, -long / 2 + (i + 0.5) * w, 1.18, 0, w - 0.1, 2.05, 0.03);
      for (let i = 0; i <= n; i++) k.box(m.iron, 0x9aa0a4, -long / 2 + i * w, 1.15, 0, 0.07, 2.3, 0.07);
      for (const y of [0.14, 2.24]) k.box(m.iron, 0x9aa0a4, 0, y, 0, long, 0.05, 0.05);
    });
    b.raised.push({ floors: [], walls: [...world(...p), ...world(...q), 0.14, 0, 2.3, 0, 2.3] });
  }
  // each gate: two lattice posts, the name between them
  for (const side of ['east', 'west'] as const) {
    const [p, q] = GATE_AT[side];
    for (const [u, v] of [p, q]) {
      truss(k, m.iron, [u, 0, v], [u, 4.9, v], 0.42, 0xcfd2d4);
      const [x, z] = local(u, v);
      b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 4.9, true);
    }
    const [mu, mv, w] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.7];
    k.at(mu, 4.1, mv, Math.atan2(p[0] - q[0], p[1] - q[1]) + PI / 2, () => {
      k.box(m.plain, 0x14265a, 0, 0, 0, w, w * 0.17 + 0.12, 0.3);
      for (const t of [0, PI]) k.at(0, 0, 0, t, () => k.add(cut(w - 0.14, w * 0.17, strip(ROWS - 1)), sign, 0xffffff, 0, 0, 0.17));
    });
  }

  // behind the stage: long grey sheds with a low ridge, a door and a window or two
  for (const [i, [u0, u1, v0, v1]] of SHEDS.entries()) {
    const [w, d, H] = [u1 - u0, v1 - v0, 3.1];
    k.box(m.paint, 0xb9bcbb, (u0 + u1) / 2, H / 2, (v0 + v1) / 2, w, H, d);
    const gable = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.25, 0), new THREE.Vector2(d / 2 + 0.25, 0), new THREE.Vector2(0, 1.05)]);
    k.add(new THREE.ExtrudeGeometry(gable, { depth: w + 0.5, bevelEnabled: false }).translate(0, 0, -(w + 0.5) / 2).rotateY(PI / 2), m.paint, 0x7f8d96, (u0 + u1) / 2, H, (v0 + v1) / 2);
    const n = Math.max(1, Math.floor(w / 4.4));
    for (let j = 0; j < n; j++) {
      const u = u0 + ((j + 0.5) * w) / n;
      k.box(m.plain, j % 2 ? 0x4a4e52 : 0x24303a, u, j % 2 ? 1.05 : 1.7, v0 - 0.02, j % 2 ? 0.95 : 1.3, j % 2 ? 2.1 : 0.9, 0.06);
    }
    solidRing(b, rect(u0, u1, v0, v1), 0, H, true);
    solidRing(b, rect(u0 + 0.4, u1 - 0.4, v0 + d * 0.25, v1 - d * 0.25), H, H + 0.55, false);
    const [x, z] = local((u0 + u1) / 2, (v0 + v1) / 2);
    b.building(x, z, w, d, '#8c959a', i === 0 ? 'Backstage' : 'Events Center office');
  }

  // a row of portable toilets by the fence, doors to the field
  for (let i = 0; i < TOILETS.n; i++) {
    const v = TOILETS.v0 + i * TOILETS.step;
    k.box(m.paint, 0x2a6fb0, TOILETS.u, 1.12, v, 1.16, 2.16, 1.14);
    k.box(m.plain, 0xf0f2f4, TOILETS.u, 2.3, v, 1.24, 0.2, 1.2);
    k.box(m.plain, 0x1f568c, TOILETS.u - 0.59, 1.08, v, 0.03, 1.92, 0.8);
    k.box(m.bulb, i % 4 === 1 ? 0xff4a3a : 0x4aff7a, TOILETS.u - 0.61, 1.16, v + 0.28, 0.02, 0.06, 0.1);
  }
  const last = TOILETS.v0 + (TOILETS.n - 1) * TOILETS.step;
  solidRing(b, rect(TOILETS.u - 0.6, TOILETS.u + 0.6, TOILETS.v0 - 0.6, last + 0.6), 0, 2.4, true, 0.4);
}

// ---- people -------------------------------------------------------------------------------------------------------------------------

/** The audience in (u, v): thickest at the rail, none on the sound desk, nobody inside anybody. */
export function audience(): { u: number; v: number; yaw: number; pose: Stander['pose'] }[] {
  const roll = makeRng(hashString('events center audience'));
  const poses: Stander['pose'][] = ['cheer', 'cheer', 'cheer', 'film', 'photo', 'gawk', 'sip', 'free', 'phone'];
  const out: ReturnType<typeof audience> = [];
  for (let i = 0; i < 2600 && out.length < 190; i++) {
    const v = CROWD.v1 - roll() ** 1.7 * (CROWD.v1 - CROWD.v0);
    const u = CROWD.u0 + roll() * (CROWD.u1 - CROWD.u0);
    if (Math.abs(u - DESK.u) < DESK.half + 1.4 && Math.abs(v - DESK.v) < DESK.half + 1.4) continue;
    if (out.some((o) => Math.hypot(o.u - u, o.v - v) < 0.85)) continue;
    out.push({ u, v, yaw: Math.atan2(STAGE.u - u, STAGE.v0 + 4 - v) + (roll() - 0.5) * 0.4, pose: poses[Math.floor(roll() * poses.length) % poses.length] });
  }
  // and in twos and threes on the open grass behind them
  for (let i = 0; i < 16; i++) {
    const [u, v] = [20 + ((i * 37) % 53) + roll() * 4, 22 + ((i * 17) % 30) + roll() * 3];
    const n = 2 + (i % 2);
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * PI) / n + i;
      out.push({ u: u + Math.sin(a) * 0.62, v: v + Math.cos(a) * 0.62, yaw: a + PI + (roll() - 0.5) * 0.5, pose: (['talk', 'sip', 'free', 'pockets', 'phone'] as const)[(i + j * 2) % 5] });
    }
  }
  return out;
}

function* people(b: DistrictBuilder): Generator<string> {
  const place = (u: number, v: number, y: number, yaw: number, pose: Stander['pose']): Stander => {
    const [x, z] = local(u, v);
    return { x, y, z, yaw: facing(yaw), pose };
  };
  const all = audience();
  // in three bands from the rail back, so that a band nobody is near is not drawn
  for (let i = 0; i < 3; i++) {
    standers(b, `crowd${i}`, all.filter((_, j) => j % 3 === i).map((p) => place(p.u, p.v, 0.03, p.yaw, p.pose)));
    yield 'crowd';
  }
  const { u, v0, top } = STAGE;
  const mv = (STAGE.v0 + STAGE.v1) / 2;
  standers(b, 'band', [place(u - 4.2, v0 + 2.6, top, PI, 'call'), place(u + 4.2, v0 + 2.6, top, PI, 'hold'), place(u + 7.7, mv - 0.6, top, PI - 0.5, 'hold')]);
  standers(b, 'desk', [place(DESK.u - 1, DESK.v + 0.7, 0.56, 0, 'hold'), place(DESK.u + 1.1, DESK.v + 0.6, 0.56, 0.2, 'phone')]);
  const deck: [number, number, Stander['pose']][] = [[26, 12.9, 'lean'], [31.8, 12.9, 'film'], [39.6, 12.9, 'cheer'], [40.8, 12.7, 'sip'], [54.2, 12.9, 'photo'], [61.6, 12.9, 'cheer'], [66.8, 12.8, 'lean']];
  standers(b, 'terrace', deck.map(([uu, v, pose], i) => place(uu, v, VIP.floor, (i % 3) * 0.12 - 0.1, pose)));
  standers(b, 'tables', TABLES.flatMap(([tu, tv], i) => [0, 1].filter((j) => (i + j) % 4).map((j) => {
    const a = i * 1.7 + j * 2.6;
    return place(tu + Math.sin(a) * 0.95, tv + Math.cos(a) * 0.95, 0.03, a + PI, (['sip', 'free', 'phone', 'gawk'] as const)[(i + j) % 4]);
  })));
  sitters(b, () => true, (i) => i % 3 !== 1);
  yield 'people';
  const stageYaw = facing(PI);
  const [ex, ez] = world(u, v0 + 2.7);
  const [dx, dz] = world(u, mv + 2);
  b.crowd.performers.push({ kind: 'elvis', x: ex, z: ez, y: top, facing: stageYaw }, { kind: 'drummer', x: dx, z: dz, y: top + 0.6, facing: stageYaw });
  // those who come and go, whom Lou can stop: from the gates to the bars and the crowd
  const walks: Pt[][] = [
    [[97, 25.2], [86, 27], [78, 48], [70, 60]],
    [[97, 26.6], [88, 36], [89, 58], [88.4, 72]],
    [[4, 16.4], [12, 20], [11, 38], [12, 57]],
    [[4, 15.2], [14, 23], [22, 40], [26, 54]],
    [[20, 24], [44, 21], [70, 23]],
    [[70, 26], [46, 30], [24, 27]],
  ];
  const carry = ['yard-drink', 'camera', 'bag', 'none', 'cig', 'yard-drink'] as const;
  walks.forEach((pts, i) => {
    b.crowd.tourists.push({ pts: pts.map(([a, c]) => world(a, c)), prop: carry[i], y: 0.03 }, { pts: [...pts].reverse().map(([a, c]) => world(a + 1, c + 0.8)), prop: carry[(i + 3) % 6], y: 0.03 });
  });
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const planks = canvasTexture(b, 256, 256, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = ['#8d8b86', '#99968f', '#85837d', '#a09d95'][(i * 3) % 4];
      c.fillRect(0, i * 32, 256, 32);
      c.fillStyle = 'rgba(30,28,26,0.6)';
      c.fillRect(0, i * 32, 256, 1.6);
      c.fillRect((i * 93) % 256, i * 32, 1.6, 32);
    }
  });
  planks.wrapS = planks.wrapT = THREE.RepeatWrapping;
  const m: Looks = {
    paint: floodlit(b, painted(b, 0.6, 0.15), 0.3),
    plain: floodlit(b, painted(b, 0.88), 0.24),
    iron: painted(b, 0.45, 0.5),
    windows: painted(b, 0.4),
    boards: painted(b, 0.6),
    bulb: glowing(b, 0xffffff, 0xffffff, 0.5, 0.1),
    planks: b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ map: planks, vertexColors: true, roughness: 0.86, emissive: 0x2e2a26, emissiveIntensity: 0 })), 0, 0.4),
  };
  const [day, night] = [false, true].map((dark) => canvasTexture(b, 1024, 1024, (c) => names(c, dark)));
  const sign = b.nightGlow(b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: day, emissiveMap: night, emissive: 0xffffff, emissiveIntensity: 0.06, roughness: 0.6 }))), 0.06, 0.5);
  yield 'looks';
  yield* ground(b);
  const k = new Kit();
  const glow = new Glow();
  const run = (fn: () => void): void => {
    k.at(0, 0, 0, TURN, fn);
    k.flush(b.root);
  };
  run(() => stage(b, k, m, glow));
  yield 'stage';
  screens(b);
  run(() => field(b, k, m));
  yield 'field';
  run(() => stands(b, k, m, sign));
  yield 'stands';
  run(() => vip(b, k, m));
  yield 'deck';
  run(() => edges(b, k, m, sign));
  yield 'edges';
  yield* people(b);
  for (const [color, power, reach, u, v, y] of [[0xff4a8a, 90, 34, 39, 101, 9], [0x4ab0ff, 90, 34, 53, 101, 9], [0xfff0d0, 40, 34, 86, 48, 8], [0xfff0d0, 40, 34, 14, 40, 8], [0xffe0c0, 7, 26, 46, 11, 6.1]] as const) {
    const [x, z] = local(u, v);
    b.light(color, power, reach, x, y, z, 0);
  }
  b.root.add(...glow.build(b));
  yield* finishLeds(b);
  for (let i = 0; i < 4; i++) {
    const c = rect(1, 99.5, i * 31, (i + 1) * 31).map(([u, v]) => local(u, v));
    const [xs, zs] = [c.map((p) => p[0]), c.map((p) => p[1])];
    b.zone('Downtown Las Vegas Events Center', Math.min(...xs) + 6, Math.max(...xs) - 6, Math.min(...zs) + 6, Math.max(...zs) - 6);
  }
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID];
  await ensureTerrain(BOUNDS);
  registry.add({ id: ID, bounds: { minX: BOUNDS.minX - 120, maxX: BOUNDS.maxX + 120, minZ: BOUNDS.minZ - 120, maxZ: BOUNDS.maxZ + 120 }, origin: ORIGIN, version: 1, near: LOW_NEAR, estimate: { vertices: 90000, geometryMB: 6, canvasMB: 16 }, build });
  return [ID];
}
