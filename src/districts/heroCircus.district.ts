// Circus Circus, built by hand at true size on the map's footprints (`?district=heroCircus`): the white towers with the red
// lettering, the pink-and-white striped big tops over the front of the casino, the maroon porte-cochere, the red dome of the
// Adventuredome behind, Slots-A-Fun, and a tall clown sign by the Boulevard (our own clown, not the casino's mascot).
// None of its doors open yet, so no door is painted as open.
import * as THREE from 'three';
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { lamps } from './heroCaesarsKit.ts';
import { CIRCUS_OSM } from './heroCircusMap.ts';
import { Pile, Skin, board, canvasTexture, footprintColliders, glowing, inside, merge, rect, roof, solid, throughHaze, words, type FacadeStyle, type Pt } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';

const ID = 'hero-circus';
const BOUNDS = { minX: 405, maxX: 945, minZ: -2710, maxZ: -2300 };

const TOWER: FacadeStyle = { wall: '#ece9e1', glass: '#47525e', trim: '#d6d2c8', pattern: 'punched', bayW: 2.7, floorH: 3.0, lit: 0.2, light: '#ffd9a0', rough: 0.75 };
const CASINO: FacadeStyle = { wall: '#e9e3d4', glass: '#3f3a40', trim: '#c7a356', pattern: 'arch', bayW: 5.5, floorH: 6, lit: 0.55, light: '#ffc46a' };
const PLAIN: FacadeStyle = { wall: '#d9d3c6', glass: '#4b5159', trim: '#c2bcae', pattern: 'ribbon', bayW: 5, floorH: 3.8, lit: 0.2, light: '#ffdca6' };
const DOME: FacadeStyle = { wall: '#9c2a45', glass: '#b8476a', trim: '#d5708c', pattern: 'curtain', bayW: 4, floorH: 4, lit: 0.55, light: '#ff5d93', rough: 0.3, metal: 0.35 };

const PINK = 0xc2326a;

/** Pink and white stripes running from the peak to the eaves. */
function bigTop(b: DistrictBuilder, ring: ReadonlyArray<Pt>, y0: number, eave: number, peak: number, stripes: number): void {
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const pos: number[] = [];
  const uv: number[] = [];
  const lengths = [0];
  for (let i = 0; i < ring.length; i++) {
    const c = ring[(i + 1) % ring.length];
    lengths.push(lengths[i] + Math.hypot(c[0] - ring[i][0], c[1] - ring[i][1]));
  }
  const total = lengths[ring.length];
  // a tent sags between its eaves and its peak: an inner ring lower than a straight cone would be
  const inner = (p: Pt): Pt => [cx + (p[0] - cx) * 0.45, cz + (p[1] - cz) * 0.45];
  const mid = y0 + eave + (peak - eave) * 0.42;
  const P = (p: Pt, y: number, u: number, v: number) => {
    pos.push(p[0], y, p[1]);
    uv.push(u, v);
  };
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % ring.length];
    const u0 = lengths[i] / total;
    const u1 = lengths[i + 1] / total;
    P(a, y0 + eave, u0, 0), P(c, y0 + eave, u1, 0), P(inner(c), mid, u1, 0.55);
    P(a, y0 + eave, u0, 0), P(inner(c), mid, u1, 0.55), P(inner(a), mid, u0, 0.55);
    P(inner(a), mid, u0, 0.55), P(inner(c), mid, u1, 0.55), P([cx, cz], y0 + peak, (u0 + u1) / 2, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const t = canvasTexture(b, 1024, 64, (c) => {
    const w = 1024 / stripes;
    for (let i = 0; i < stripes; i++) {
      c.fillStyle = i % 2 ? '#f2e9ec' : '#c2326a';
      c.fillRect(i * w, 0, w + 1, 64);
    }
    c.fillStyle = '#d9b25a';
    c.fillRect(0, 56, 1024, 8);
  });
  const m = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, roughness: 0.6, side: THREE.DoubleSide })));
  b.nightGlow(m, 0, 0.45);
  const mesh = new THREE.Mesh(g, m);
  mesh.castShadow = true;
  b.add(mesh);
  const spike = new Pile();
  spike.add(new THREE.CylinderGeometry(0.2, 0.35, 7, 6), cx, y0 + peak + 3.2, cz);
  spike.add(new THREE.SphereGeometry(0.8, 10, 8), cx, y0 + peak + 7, cz);
  spike.mesh(b, solid(b, 0xd9b25a, 0.35, 0.6), true);
}

/** The name stacked letter by letter, or in two lines, in red bulbs' colour. */
function letters(b: DistrictBuilder, x: number, y: number, z: number, nx: number, nz: number, w: number, h: number, stacked: boolean): void {
  board(
    b, w, h, x + nx * 1.1, y, z + nz * 1.1, Math.atan2(nx, nz), 10,
    (c, cw, ch) => {
      c.clearRect(0, 0, cw, ch);
      const red = '#c8101f';
      const font = "900 #px 'Arial Black', 'Segoe UI Black', Impact, sans-serif";
      if (!stacked) {
        words(c, 'CIRCUS', cw / 2, ch * 0.28, cw * 0.95, ch * 0.44, font, red);
        words(c, 'CIRCUS', cw / 2, ch * 0.74, cw * 0.95, ch * 0.44, font, red);
        return;
      }
      for (const [col, at] of [['CIRCUS', 0.27], ['CIRCUS', 0.73]] as const)
        for (let i = 0; i < col.length; i++) words(c, col[i], cw * at, (ch * (i + 0.5)) / col.length, cw * 0.44, ch / col.length, font, red);
    },
    1.8, true,
  );
}

function* towers(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  for (const [id, H] of [['way/135332955', 96], ['way/135332957', 93], ['way/135332956', 49], ['way/135332961', 46]] as const) {
    const ring = CIRCUS_OSM[id];
    const skin = new Skin(TOWER);
    skin.prism(ring, y0, y0 + H, lamps(y0, H * 1.5, 0.75), y0);
    skin.piers(ring, y0 + 12, y0 + H, 9, 0.4, 0.7, lamps(y0, H * 1.5, 0.75));
    skin.mesh(b);
    roof(b, ring, y0 + H + 0.05, solid(b, 0xa29d91, 0.9));
    footprintColliders(b, ring, y0, y0 + H, 3);
    // the little parapet that crowns each block
    const cap = new Pile();
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const c = ring[(i + 1) % ring.length];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      let nx = (c[1] - a[1]) / len;
      let nz = -(c[0] - a[0]) / len;
      if (inside(ring, (a[0] + c[0]) / 2 + nx * 0.2, (a[1] + c[1]) / 2 + nz * 0.2)) [nx, nz] = [-nx, -nz];
      cap.add(new THREE.BoxGeometry(len + 0.6, 3, 1), (a[0] + c[0]) / 2, y0 + H + 1.2, (a[1] + c[1]) / 2, 0, Math.atan2(nx, nz));
    }
    cap.mesh(b, solid(b, 0xf2efe8, 0.7), true);
    yield 'tower';
  }
  // the West Tower's long face looks east across the front: the name in two lines at the top
  letters(b, 666.6, y0 + 81, -2530.1, 0.888, 0.459, 46, 22, false);
  // and down its south end, letter by letter
  letters(b, 637.4, y0 + 62, -2495.8, -0.455, 0.89, 15, 62, true);
  // the Skyrise Tower's east end
  letters(b, 756.1, y0 + 60, -2589.7, 0.85, 0.527, 15, 60, true);
  const stripe = new Pile();
  stripe.add(new THREE.BoxGeometry(0.9, 90, 0.9), 637.4 - 0.455 * 0.6, y0 + 48, -2495.8 + 0.89 * 0.6, 0, Math.atan2(-0.455, 0.89));
  stripe.add(new THREE.BoxGeometry(0.9, 88, 0.9), 756.1 + 0.85 * 0.6, y0 + 47, -2589.7 + 0.527 * 0.6, 0, Math.atan2(0.85, 0.527));
  stripe.mesh(b, glowing(b, PINK, PINK, 0.8), true);
  yield 'names';
}

/** The casino that everything stands on, the big top at its front and the porte-cochere. */
function* front(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const base = CIRCUS_OSM['way/135332959'];
  const skin = new Skin(CASINO);
  skin.prism(base, y0, y0 + 11, lamps(y0, 11, 0.6), y0);
  skin.mesh(b);
  roof(b, base, y0 + 11.05, solid(b, 0xbdb6a8, 0.9));
  footprintColliders(b, base, y0, y0 + 11, 5);
  yield 'casino';
  for (const id of ['way/135332960', 'way/135332958'] as const) {
    const ring = CIRCUS_OSM[id];
    const low = new Skin(PLAIN);
    const H = id === 'way/135332960' ? 15 : 19;
    low.prism(ring, y0, y0 + H, lamps(y0, H, 0.35), y0);
    low.mesh(b);
    roof(b, ring, y0 + H + 0.05, solid(b, 0x99948a, 0.95));
    footprintColliders(b, ring, y0, y0 + H, 5);
    yield 'annex';
  }

  // the big top: a round tent on white and gold arched walls
  const round = CIRCUS_OSM['way/135448025'];
  const wall = new Skin(CASINO);
  wall.prism(round, y0, y0 + 15, lamps(y0, 15, 0.7), y0);
  wall.mesh(b);
  footprintColliders(b, round, y0, y0 + 15, 3);
  bigTop(b, round, y0, 15, 34, 32);
  // and a second, smaller tent behind it over the casino floor
  const back: Pt[] = Array.from({ length: 24 }, (_, i) => [778 + Math.cos((i / 24) * Math.PI * 2) * 22, -2452 + Math.sin((i / 24) * Math.PI * 2) * 22] as Pt);
  bigTop(b, back, y0, 11.2, 24, 24);
  yield 'big top';

  // the porte-cochere: a maroon scalloped canopy toward the Boulevard, on gold posts
  const maroon = new Pile();
  const gold = new Pile();
  // 44 m wide, 22 m out from the casino's east wall
  const yaw = Math.atan2(0.88, 0.48);
  maroon.add(new THREE.BoxGeometry(44, 1.8, 22), 891.7, y0 + 7.8, -2440.7, 0, yaw);
  maroon.add(new THREE.BoxGeometry(44, 0.9, 1.2), 901.6, y0 + 6.8, -2435.3, 0, yaw);
  maroon.mesh(b, glowing(b, 0x8c1f45, 0xff4f86, 0.35), true);
  for (let i = -5; i <= 5; i++) gold.add(new THREE.SphereGeometry(0.45, 8, 6), 902.3 - 0.48 * i * 4.1, y0 + 6.2, -2435 + 0.88 * i * 4.1);
  for (const [x, z] of [[890.5, -2420.5], [908, -2452.5]] as const) {
    gold.add(new THREE.CylinderGeometry(0.5, 0.5, 7, 10), x, y0 + 3.5, z);
    footprintColliders(b, rect(x, z, 1, 1), y0, y0 + 7, 1);
  }
  gold.mesh(b, glowing(b, 0xd9b25a, 0xffcf6a, 0.6), true);
  board(
    b, 32, 5.8, 902.6, y0 + 11.4, -2434.7, Math.atan2(0.88, 0.48), 20,
    (c, w, h) => {
      c.fillStyle = '#7d1738';
      c.beginPath();
      c.roundRect(0, 0, w, h, h * 0.45);
      c.fill();
      c.strokeStyle = '#e6c268';
      c.lineWidth = h * 0.07;
      c.stroke();
      words(c, 'CIRCUS CIRCUS', w / 2, h * 0.52, w * 0.9, h * 0.62, "900 #px Georgia, serif", '#f9e6ae');
    },
    1.4, true,
  );
  yield 'canopy';

  const slots = CIRCUS_OSM['way/180250495'];
  const low = new Skin(PLAIN);
  low.prism(slots, y0, y0 + 8, lamps(y0, 8, 0.8), y0);
  low.mesh(b);
  roof(b, slots, y0 + 8.05, solid(b, 0x8d877c, 0.95));
  footprintColliders(b, slots, y0, y0 + 8, 4);
  // on the east end, facing the Boulevard
  board(
    b, 26, 3.4, 896 + 0.886 * 0.8, y0 + 6, -2322.7 + 0.462 * 0.8, Math.atan2(0.886, 0.462), 18,
    (c, w, h) => {
      c.fillStyle = '#5a1236';
      c.fillRect(0, 0, w, h);
      words(c, 'SLOTS-A-FUN', w / 2, h / 2, w * 0.92, h * 0.8, "800 #px 'Segoe UI', sans-serif", '#ffd34d');
    },
    1.6,
  );
  yield 'slots';
}

/** The Adventuredome: red glass walls and a low dome in steps, with pink ribs. */
function* dome(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const ring = CIRCUS_OSM['way/135448016'];
  const cx = 567;
  const cz = -2565;
  const scaled = (k: number): Pt[] => ring.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
  const skin = new Skin(DOME);
  skin.prism(ring, y0, y0 + 16, lamps(y0, 16, 0.5), y0);
  skin.mesh(b);
  footprintColliders(b, ring, y0, y0 + 16, 5);
  yield 'dome walls';
  const steps: ReadonlyArray<[number, number]> = [[1, 16], [0.82, 26], [0.58, 33], [0.3, 37], [0, 39]];
  const pos: number[] = [];
  const ribs = new Pile();
  for (let s = 0; s + 1 < steps.length; s++) {
    const [k0, h0] = steps[s];
    const [k1, h1] = steps[s + 1];
    const out = scaled(k0);
    const inn = scaled(k1);
    for (let i = 0; i < out.length; i++) {
      const j = (i + 1) % out.length;
      const P = (p: Pt, y: number) => pos.push(p[0], y0 + y, p[1]);
      P(out[i], h0), P(out[j], h0), P(inn[j], h1);
      P(out[i], h0), P(inn[j], h1), P(inn[i], h1);
      if (i % 5 === 0) ribs.bar(new THREE.Vector3(out[i][0], y0 + h0 + 0.4, out[i][1]), new THREE.Vector3(inn[i][0], y0 + h1 + 0.4, inn[i][1]), 0.8, 5);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const glass = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ color: 0xa93252, roughness: 0.25, metalness: 0.45, emissive: 0xff2f78, emissiveIntensity: 0, side: THREE.DoubleSide })));
  b.nightGlow(glass, 0, 0.35);
  const mesh = new THREE.Mesh(g, glass);
  mesh.castShadow = true;
  b.add(mesh);
  ribs.mesh(b, glowing(b, 0xe08aa6, 0xff4f92, 0.6), true);
  yield 'dome';
}

/** The tall sign by the Boulevard: a clown of our own with a lollipop, the name under it, and the boards. Faces both ways. */
function* sign(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const x = 945;
  const z = -2486;
  const post = new Pile();
  for (const dx of [-3.4, 3.4]) post.add(new THREE.BoxGeometry(1.2, 30, 1.2), x + dx, y0 + 15, z);
  post.mesh(b, solid(b, 0x8c1f45, 0.6, 0.2), true);
  footprintColliders(b, rect(x, z, 8, 1.4), y0, y0 + 4, 2);
  const clown = (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.clearRect(0, 0, w, h);
    const disc = (px: number, py: number, r: number, color: string) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(w * px, h * py, w * r, 0, Math.PI * 2);
      c.fill();
    };
    // the lollipop
    c.fillStyle = '#e8e4da';
    c.fillRect(w * 0.79, h * 0.18, w * 0.025, h * 0.6);
    for (let i = 4; i > 0; i--) disc(0.8, 0.18, 0.035 * i, i % 2 ? '#f4f1ea' : '#d62232');
    for (const [px, py] of [[0.17, 0.42], [0.15, 0.55], [0.22, 0.34], [0.63, 0.42], [0.65, 0.55], [0.58, 0.34]] as const) disc(px, py, 0.1, '#2f9d6a');
    disc(0.4, 0.54, 0.25, '#f6e2d2'); // face
    disc(0.31, 0.49, 0.05, '#ffffff');
    disc(0.49, 0.49, 0.05, '#ffffff');
    disc(0.32, 0.5, 0.022, '#1c2440');
    disc(0.48, 0.5, 0.022, '#1c2440');
    disc(0.4, 0.58, 0.055, '#d62232'); // nose
    c.strokeStyle = '#c0182a';
    c.lineWidth = w * 0.045;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(w * 0.4, h * 0.54, w * 0.15, Math.PI * 0.22, Math.PI * 0.78);
    c.stroke();
    c.fillStyle = '#2b63c9'; // the hat
    c.beginPath();
    c.moveTo(w * 0.22, h * 0.34);
    c.lineTo(w * 0.4, h * 0.04);
    c.lineTo(w * 0.58, h * 0.34);
    c.fill();
    disc(0.4, 0.06, 0.045, '#f6d477');
    for (let i = 0; i < 7; i++) disc(0.16 + i * 0.08, 0.83 + (i % 2) * 0.04, 0.065, i % 2 ? '#f6d477' : '#d62232'); // ruff
  };
  const boards = (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#10162e';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#f6d477';
    c.lineWidth = w * 0.03;
    c.strokeRect(w * 0.02, h * 0.01, w * 0.96, h * 0.98);
    words(c, 'CIRCUS CIRCUS', w / 2, h * 0.1, w * 0.9, w * 0.14, "800 #px Georgia, serif", '#6fc3ff');
    words(c, 'HOTEL \u00b7 CASINO', w / 2, h * 0.21, w * 0.9, w * 0.12, "800 #px Georgia, serif", '#6fc3ff');
    for (const [i, [text, color]] of ([['ADVENTUREDOME', '#ffd34d'], ['FREE CIRCUS ACTS', '#ff7fb0'], ['THE MIDWAY', '#7ee08a'], ['STEAK HOUSE', '#ffffff']] as const).entries()) {
      c.fillStyle = '#1d2447';
      c.fillRect(w * 0.08, h * (0.31 + i * 0.165), w * 0.84, h * 0.13);
      words(c, text, w / 2, h * (0.375 + i * 0.165), w * 0.76, w * 0.11, "700 #px 'Segoe UI', sans-serif", color);
    }
  };
  for (const s of [1, -1]) {
    const ry = s > 0 ? 0 : Math.PI;
    board(b, 13, 14, x, y0 + 36, z + s * 0.7, ry, 18, clown, 1.2, true);
    board(b, 11, 20, x, y0 + 19, z + s * 0.7, ry, 16, boards, 1.3);
  }
  yield 'sign';
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(750, -2500); // the block stands level
  b.zone('Circus Circus', 475, 945, -2710, -2300);
  b.building(686, -2528, 422, 276, '#e9e3d4', 'Circus Circus');
  yield* towers(b, y0);
  yield* front(b, y0);
  yield* dome(b, y0);
  yield* sign(b, y0);
  yield* merge(b);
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
    estimate: { vertices: 40000, geometryMB: 2, canvasMB: 3 },
    build,
  });
  return [ID];
}
