// Caesars Palace, built by hand at true size on the map's footprints (`?district=heroCaesars`): the white towers with their
// pediments and red roofs, the fountain court and porte-cochere, the Colosseum, the temple forecourt on the corner and the long
// outline of the Forum Shops. Its casino stands in insideCaesars.district.ts.
import * as THREE from 'three';
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { forumFront } from './heroCaesarsForum.ts';
import { CAESARS_OSM } from './heroCaesarsMap.ts';
import { ARCHES, BALCONY, Roman, WHITE_WALL, cypresses, lamps, palms, romanTower, type TowerSkins } from './heroCaesarsKit.ts';
import { Pile, Skin, board, box, footprintColliders, frame, merge, roof, solid, spans, throughHaze, words, type FacadeStyle, type Pt } from './heroNynyKit.ts';
import { people, porch, waters, type Fountain, type Stand } from './heroCaesarsPorch.ts';
import { caesarsMarquee } from './heroCaesarsSign.ts';
import { clearing } from './laneClear.ts';
import { SERIF, show } from './ledArt.ts';
import { finishLeds, led } from './ledBoards.ts';
import { hang, letterFace, placed, solidWords } from './signLetters.ts';

const ID = 'hero-caesars';
const BOUNDS = { minX: -648, maxX: 6, minZ: -552, maxZ: -8 };

const MALL: FacadeStyle = { wall: '#d6c3a0', glass: '#3a3f46', trim: '#eee2c6', pattern: 'arch', bayW: 6, floorH: 8, lit: 0.45, light: '#ffcf8a', fine: true };
const DRUM: FacadeStyle = { wall: '#d9c9a6', glass: '#6e5f49', trim: '#f0e4c8', pattern: 'arch', bayW: 6.2, floorH: 10, lit: 0.3, light: '#ffc374', fine: true };
const GARAGE: FacadeStyle = { wall: '#cfc6b2', glass: '#2b2d30', trim: '#c8bfaa', pattern: 'deck', bayW: 8, floorH: 3.2, lit: 0.5, light: '#ffe2ac' };
const BASE: FacadeStyle = { wall: '#d8d0bd', glass: '#444b52', trim: '#efe8d7', pattern: 'arch', bayW: 6.5, floorH: 6.5, lit: 0.42, light: '#ffcf8a', fine: true };

/** The oval basin before the door is on the map (the ground draws its water): its rim, and its middle. */
const OVAL: Pt[] = Array.from({ length: 44 }, (_, i) => [-134.3 + Math.cos((i / 44) * Math.PI * 2) * 6.5, -138.2 + Math.sin((i / 44) * Math.PI * 2) * 13.9]);
const EAST = Math.PI / 2;
const PEOPLE: readonly Stand[] = [
  { kind: 'victory', x: -43, z: -124, h: 5.2, yaw: EAST, on: 2.6 }, // at the Boulevard end of the fountains, as the real one
  { kind: 'augustus', x: -134.3, z: -138.2, h: 4.4, yaw: EAST, on: 2.8 },
  { kind: 'goddess', x: -134.5, z: -122.2, h: 3.1, yaw: EAST, on: 1.7 },
  { kind: 'senator', x: -135, z: -153.6, h: 3.1, yaw: EAST, on: 1.7 },
  { kind: 'senator', x: -136, z: -110, h: 3.1, yaw: EAST, on: 1.7 },
  { kind: 'goddess', x: -136, z: -168, h: 3.1, yaw: EAST, on: 1.7 },
  { kind: 'augustus', x: -122, z: -92, h: 3.1, yaw: EAST, on: 1.7 },
];
const FOUNTAINS: readonly Fountain[] = [
  { x: -92, z: -136, rx: 6.4, rz: 6.4, h: 8.5 },
  { x: -73, z: -137, rx: 6.4, rz: 6.4, h: 10.5 },
  { x: -56, z: -136, rx: 5.4, rz: 5.4, h: 8 },
  { x: -134.3, z: -138.2, rx: 4.6, rz: 10.6, h: 0, bare: true },
];

/** The Colosseum's round wall, measured off the bulge in the casino's outline. */
const DRUM_AT: Pt = [-200, -334];
const DRUM_R = 37.5;
const DRUM_H = 31;

const RED = '#a5201c';
const CREAM = '#e6dfce';

const ROMAN = "700 #px 'Times New Roman', Georgia, serif";

/** The gold laurel by itself. */
const wreath = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = CREAM;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#c0902e';
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 2 + s * (0.3 + i * 0.32);
      c.beginPath();
      c.ellipse(w / 2 + Math.cos(a) * w * 0.33, h / 2 + Math.sin(a) * h * 0.33, w * 0.09, h * 0.04, a + s * 0.9, 0, Math.PI * 2);
      c.fill();
    }
  words(c, 'C', w / 2, h / 2, w * 0.4, h * 0.4, "700 #px 'Times New Roman', serif", RED);
};

/** The red letters on the towers: solid, and lit no further than they can be read. */
function names(b: DistrictBuilder): (text: string, x: number, y: number, z: number, nx: number, nz: number, w: number, h: number) => void {
  const face = letterFace(b, { color: 0xb8191c, glow: 0xff2a18, night: 0.92, day: 0.12 });
  const edge = solid(b, 0x7a0e12, 0.5);
  return (text, x, y, z, nx, nz, w, h) => hang(b, placed(solidWords(text, ROMAN, w, h, 0.5, 0.05), x + nx * 0.1, y, z + nz * 0.1, Math.atan2(nx, nz)), face, edge);
}

/** The wall of a footprint that looks most toward (dx, dz): its middle and outward normal. */
function face(ring: ReadonlyArray<Pt>, dx: number, dz: number): { x: number; z: number; nx: number; nz: number; len: number } {
  const f = frame(ring);
  const sides = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([u, v]) => {
    const [x, z] = f.at((u * f.w) / 2, (v * f.d) / 2);
    const len = Math.hypot(x - f.cx, z - f.cz);
    return { x, z, nx: (x - f.cx) / len, nz: (z - f.cz) / len, len: u ? f.d : f.w };
  });
  return sides.reduce((best, s) => (s.nx * dx + s.nz * dz > best.nx * dx + best.nz * dz ? s : best));
}

function* towers(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const t = new Roman(b);
  const s: TowerSkins = { wall: new Skin(WHITE_WALL), arches: new Skin(ARCHES) };
  const palace = CAESARS_OSM['way/134944648'];
  const augustus = CAESARS_OSM['way/1176928048'];
  const octavius = CAESARS_OSM['way/126267789'];
  romanTower(b, t, s, palace, y0, 133, 3);
  yield 'palace';
  romanTower(b, t, s, augustus, y0, 111, 3);
  yield 'augustus';
  romanTower(b, t, s, octavius, y0, 107, 3);
  yield 'octavius';

  // the lower wings: rows of balconies, a pediment on top
  const wing = new Skin(BALCONY);
  for (const [id, H] of [['way/134949098', 52], ['way/134949101', 45], ['way/134949102', 71], ['way/134949402', 40]] as const) {
    const ring = CAESARS_OSM[id];
    const f = frame(ring);
    wing.prism(ring, y0, y0 + H - 6, lamps(y0 + 13, 30, 0.45), y0);
    wing.piers(ring, y0 + 14, y0 + H - 6, 11, 0.9, 1.2, lamps(y0 + 14, 34, 0.7));
    t.cornice(ring, y0 + H - 6.4, 1.3, 1.4);
    roof(b, ring, y0 + H - 5.6, solid(b, 0xb9b09c, 0.85));
    if (H === 71) t.pediment(f.cx + 12, y0 + H - 4.8, f.cz, Math.PI / 2, f.d * 0.55, 5.4, 26);
    footprintColliders(b, ring, y0, y0 + H - 6, 3);
    yield 'wing';
  }
  wing.mesh(b);
  s.wall.mesh(b);
  yield 'white walls';
  s.arches.mesh(b);
  t.mesh();
  yield 'roofs';

  // the names, high on the towers as the Boulevard sees them
  const name = names(b);
  const p = face(palace, 1, 0);
  name('CAESARS\nPALACE', p.x + p.nx * 1.1, y0 + 133 - 17, p.z + p.nz * 1.1, p.nx, p.nz, 19, 9.5);
  const sa = face(augustus, 0, 1);
  name('CAESARS PALACE', sa.x + sa.nx * 1.6, y0 + 111 - 11.5, sa.z + sa.nz * 1.6, sa.nx, sa.nz, 38, 4.4);
  const so = face(octavius, 0, 1);
  name('CAESARS PALACE', so.x + so.nx * 1.6, y0 + 107 - 11.5, so.z + so.nz * 1.6, so.nx, so.nz, 38, 4.4);
  // the Julius Tower's gold-capped columns and name over the front door
  const julius = CAESARS_OSM['way/134949098'];
  const fz = -139;
  const fx = Math.max(...spans(julius, fz).map((v) => v[1])) + 1.6;
  const gilt = new Roman(b);
  for (let i = -2; i <= 2; i++) gilt.column(fx, y0 + 14, fz + i * 5.6, 30, 1, true, true);
  gilt.stone.add(new THREE.BoxGeometry(2.8, 6, 28), fx - 0.2, y0 + 47, fz);
  gilt.pediment(fx - 2, y0 + 50.6, fz, Math.PI / 2, 28, 8, 4);
  gilt.mesh();
  name('CAESARS PALACE', fx + 1.4, y0 + 47, fz, 1, 0, 25, 3.4);
  // and the wreath high on the Forum Tower
  const forum = CAESARS_OSM['way/134949102'];
  const east = box(forum);
  const gz = frame(forum).cz + 3;
  board(b, 7, 7, Math.max(...spans(forum, gz).map((v) => v[1]), east.x1 - 8) + 1.3, y0 + 57, gz, Math.PI / 2, 12, wreath, 0.8);
  yield 'signs';
}

/** The casino underneath everything, the garages and the convention halls, and the Forum Shops to the north. */
function* grounds(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const t = new Roman(b);
  const low = (style: FacadeStyle, ids: string[], H: number, roofColor: number, trim: boolean, light: number) => {
    const skin = new Skin(style);
    for (const id of ids) {
      const ring = CAESARS_OSM[id];
      skin.prism(ring, y0, y0 + H, lamps(y0, H, light), y0);
      if (trim) t.cornice(ring, y0 + H, 0.8, 1.2);
      roof(b, ring, y0 + H + 0.05, solid(b, roofColor, 0.9));
      footprintColliders(b, ring, y0, y0 + H, 4);
    }
    skin.mesh(b);
  };
  low(BASE, ['way/115672893'], 13, 0xa9a091, true, 0.45);
  yield 'casino';
  low(MALL, ['way/34068416'], 17, 0xbcae94, true, 0.5);
  t.eaves(CAESARS_OSM['way/34068416'], y0 + 18);
  yield 'forum shops';
  low(GARAGE, ['way/134949710', 'way/134949713', 'way/135459231'], 22, 0x8f8a7e, false, 0);
  low({ ...BASE, lit: 0.04 }, ['way/134949715'], 18, 0x99937f, false, 0.2);
  low(BASE, ['way/699020612', 'way/34000287', 'way/115672897'], 9, 0xa13f30, true, 0.4);
  yield 'low';

  // the Colosseum: a drum of two arcades and an attic, lamps round its lip
  const ring: Pt[] = Array.from({ length: 40 }, (_, i) => [DRUM_AT[0] + Math.cos((i / 40) * Math.PI * 2) * DRUM_R, DRUM_AT[1] + Math.sin((i / 40) * Math.PI * 2) * DRUM_R]);
  const drum = new Skin(DRUM);
  drum.prism(ring, y0 + 1, y0 + 21, lamps(y0 + 1, 24, 0.95), y0 + 1);
  drum.prism(ring, y0 + 21, y0 + DRUM_H - 3, lamps(y0 + 21, 14, 0.7), y0 + 21);
  drum.piers(ring, y0 + 1, y0 + 21, 6, 0.6, 1, lamps(y0 + 1, 24, 1.05));
  drum.mesh(b);
  t.cornice(ring, y0 + 11, 0.7, 0.9);
  t.cornice(ring, y0 + 21, 1.1, 1.3);
  t.cornice(ring, y0 + DRUM_H - 3, 1.5, 1.6);
  roof(b, ring, y0 + DRUM_H - 2.2, solid(b, 0x8f8a80, 0.9));
  footprintColliders(b, ring, y0, y0 + DRUM_H - 3, 3);
  const lip = new Pile();
  for (const [x, z] of ring) lip.add(new THREE.SphereGeometry(0.45, 6, 4), x + (x - DRUM_AT[0]) * 0.045, y0 + DRUM_H - 1.8, z + (z - DRUM_AT[1]) * 0.045);
  const lamp = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffb54a, emissiveIntensity: 0.05 })));
  b.nightGlow(lamp, 0.05, 1.6);
  lip.mesh(b, lamp);
  yield 'colosseum';

  // the temple forecourt on the Flamingo corner, and the tent beside it
  t.temple(-72, y0, -96, 34, 17, 9);
  t.temple(-48, y0, -74, 13, 16, 8); // it ends short of the footbridge over Flamingo Road
  for (let i = 0; i <= 9; i++) t.column(-102 + i * 6, y0, -24, 8, 0.65);
  t.stone.add(new THREE.BoxGeometry(56, 1.3, 2.2), -75, y0 + 8.6, -24);
  t.mesh();
  const tent = box(CAESARS_OSM['way/364846541']);
  const canvas = new Pile();
  const r = tent.w / 2;
  canvas.add(new THREE.CylinderGeometry(r, r, 4.5, 24, 1, true), tent.cx, y0 + 2.25, tent.cz);
  canvas.add(new THREE.ConeGeometry(r + 0.8, 8, 24), tent.cx, y0 + 8.5, tent.cz);
  canvas.mesh(b, solid(b, 0xf1eee6, 0.9), true);
  b.collider(tent.cx - r * 0.8, tent.cx + r * 0.8, tent.cz - r * 0.8, tent.cz + r * 0.8, y0, y0 + 4.5, true);
  yield 'forecourt';

  // the curved porte-cochere before the front door, and the marble people about it
  const front = new Roman(b);
  yield* porch(b, front, y0);
  front.mesh();
  yield* people(b, y0, PEOPLE);
}

/** The outside of a round basin's stone, which stands on its outline 0.6 m wide. */
function rimOf(ring: readonly Pt[]): Pt[] {
  const [mx, mz] = [0, 1].map((i) => ring.reduce((s, p) => s + p[i], 0) / ring.length);
  return ring.map(([x, z]) => {
    const far = Math.hypot(x - mx, z - mz) || 1;
    return [x + ((x - mx) / far) * 0.3, z + ((z - mz) / far) * 0.3];
  });
}

/** The fountain court between the Boulevard and the door, with its cypresses and palms. */
function* court(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const stone = new Pile();
  const water = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ color: 0x39b6c4, emissive: 0x1f8fa0, emissiveIntensity: 0.06, roughness: 0.12, metalness: 0.25 })));
  b.nightGlow(water, 0.06, 0.75);
  for (const id of ['way/111367850', 'way/111367860', 'way/116615399', 'way/116615400']) {
    const ring = CAESARS_OSM[id];
    roof(b, ring, y0 + 0.45, water);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const c = ring[(i + 1) % ring.length];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (len > 0.3) stone.add(new THREE.BoxGeometry(len + 0.3, 0.8, 0.6), (a[0] + c[0]) / 2, y0 + 0.4, (a[1] + c[1]) / 2, 0, Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
    }
    footprintColliders(b, rimOf(ring), y0, y0 + 0.8);
  }
  for (let i = 0; i < OVAL.length; i++) {
    const a = OVAL[i];
    const c = OVAL[(i + 1) % OVAL.length];
    stone.add(new THREE.BoxGeometry(Math.hypot(c[0] - a[0], c[1] - a[1]) + 0.12, 0.55, 0.6), (a[0] + c[0]) / 2, y0 + 0.27, (a[1] + c[1]) / 2, 0, Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
  }
  footprintColliders(b, rimOf(OVAL), y0, y0 + 0.55);
  stone.mesh(b, solid(b, 0xd6cfbd, 0.8));
  yield 'fountains';
  yield* forumFront(b, -29, y0, -470, water); // the mall's front, standing about proud of its outline
  yield 'forum front';
  const trees: Pt[] = [];
  for (let x = -106; x <= -40; x += 9) trees.push([x, -159], [x + 3, -115]);
  for (let z = -200; z <= -168; z += 9) trees.push([-122, z]);
  cypresses(b, trees, y0);
  const front: Pt[] = [];
  // (clear of the porte-cochere drive, the temple on the corner and the turn lane at z -255)
  for (let z = -440; z <= -30; z += 17) if ((z < -160 || z > -112) && (z < -85 || z > -35) && (z < -270 || z > -240)) front.push([westKerb(z) - 5.5 - b.rand() * 2, z + b.rand() * 4]);
  palms(b, front, y0);
  yield 'trees';
}

/** The Boulevard's west kerb along this block, from the map's lanes (world x by z, straight lines between). */
const KERB: readonly (readonly [number, number])[] = [[-480, -15], [-440, -21], [-320, -32], [-200, -35], [-80, -38]];
function westKerb(z: number): number {
  if (z <= KERB[0][0]) return KERB[0][1];
  for (let i = 1; i < KERB.length; i++) {
    const [z0, x0] = KERB[i - 1];
    const [z1, x1] = KERB[i];
    if (z <= z1) return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0);
  }
  return KERB[KERB.length - 1][1];
}

/** The tall sign by the Boulevard. */
function marquee(b: DistrictBuilder, y0: number): void {
  const z = -296;
  const x = westKerb(z) - 13; // half the sign and a walk's width off the road
  const posts = new Pile();
  for (const s of [-1, 1]) {
    posts.add(new THREE.BoxGeometry(2.4, 36, 3), x + s * 8, y0 + 18, z);
    b.collider(x + s * 8 - 1.2, x + s * 8 + 1.2, z - 1.5, z + 1.5, y0, y0 + 36, true);
  }
  posts.add(new THREE.BoxGeometry(19, 27, 1.6), x, y0 + 20.5, z);
  posts.mesh(b, solid(b, 0xd9d2c1, 0.75), true);
  const t = new Roman(b);
  t.pediment(x, y0 + 36.5, z, 0, 20, 4.5, 2.4);
  t.mesh();
  const bills = led(b, {
    w: 13.4, h: 20, px: 20, hold: 6,
    pages: [
      show({ bg: ['#4b0f5e', '#0b0620'], art: 'singer', ink: '#f6d98a', head: ['THE', 'COLOSSEUM'], font: SERIF, sub: 'LIVE ON STAGE', move: 'rays', change: 'rise' }),
      show({ bg: ['#8a1a1a', '#2a0508'], art: 'plate', ink: '#ffe0b0', head: ["HELL'S", 'KITCHEN'], sub: 'GORDON RAMSAY', move: 'flow', change: 'wipe' }),
      show({ bg: ['#0f6a7a', '#04222e'], art: 'fashion', ink: '#ffe2b0', head: ['THE FORUM', 'SHOPS'], font: SERIF, sub: 'OPEN DAILY', move: 'water', change: 'blinds' }),
    ],
  });
  const face = letterFace(b, { color: 0xb8191c, glow: 0xff2a18, night: 0.92, day: 0.15 });
  const edge = solid(b, 0x7a0e12, 0.5);
  for (const [off, ry] of [[0.8, 0], [-0.8, Math.PI]] as const) {
    // between the two posts, which stand out in front of anything wider
    hang(b, placed(solidWords('CAESARS\nPALACE', ROMAN, 12.6, 4.6, 0.3, 0.05), x, y0 + 31.2, z + off, ry), face, edge);
    bills.face(x, y0 + 18, z + off * 1.1, ry);
  }
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(-170, -180); // the block stands level
  b.zone('Caesars Palace', -648, 0, -350, -10);
  b.zone('The Forum Shops', -550, 0, -550, -350);
  b.building(-330, -180, 420, 260, '#d9d2c1', 'Caesars Palace');
  b.building(DRUM_AT[0], DRUM_AT[1], 75, 75, '#d9c9a6', 'The Colosseum');
  b.building(-285, -450, 520, 180, '#d6c3a0', 'The Forum Shops');
  yield* towers(b, y0);
  yield* grounds(b, y0);
  yield* court(b, y0);
  marquee(b, y0);
  yield* caesarsMarquee(b, y0);
  yield 'marquee';
  yield* merge(b);
  b.add(waters(b, y0 + 0.45, FOUNTAINS));
  yield* finishLeds(b);
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID]; // already there: the true-size map registers every district file
  await ensureTerrain(BOUNDS); // `?terrain=` only: the ground under the block, before it exists
  registry.add({
    id: ID,
    bounds: BOUNDS,
    origin: { x: 0, z: 0 },
    version: 1,
    estimate: { vertices: 258000, geometryMB: 9.8, canvasMB: 28 }, // measured: 247,381 vertices, 9.33 MB, 27.8 MB of painted canvas
    build,
  });
  return [ID];
}
