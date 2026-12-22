// Wynn and Encore, built by hand at true size on the map's footprints (`?district=heroWynn`): the two curved bronze mirror-glass
// towers with a pale line at every floor and their names in white script, the low cream casinos, the pine-covered mountain that
// hides the Lake of Dreams from the Boulevard, and the tall screen sign on the corner. None of its doors open yet, so no door is
// painted as open.
import * as THREE from 'three';
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { lamps } from './heroCaesarsKit.ts';
import { WYNN_OSM } from './heroWynnMap.ts';
import { Pile, Skin, board, footprintColliders, glowing, merge, roof, solid, spans, words, type FacadeStyle, type Pt } from './heroNynyKit.ts';
import { clearing } from './laneClear.ts';

const ID = 'hero-wynn';
const BOUNDS = { minX: 400, maxX: 940, minZ: -1700, maxZ: -1140 };

const TOWER: FacadeStyle = { wall: '#6c2600', glass: '#742a00', trim: '#e9bd74', pattern: 'banded', bayW: 2.6, floorH: 3.9, lit: 0.07, light: '#ffc36a', rough: 0.6, metal: 0 };
const CASINO: FacadeStyle = { wall: '#c9ab82', glass: '#4a352a', trim: '#e6d3ae', pattern: 'arch', bayW: 3.8, floorH: 5.4, lit: 0.45, light: '#d99a4c' };
const DECK: FacadeStyle = { wall: '#c9b79a', glass: '#2c2824', trim: '#ddcfb2', pattern: 'deck', bayW: 6, floorH: 3.4, lit: 0.6, light: '#ffe0b0' };

/** A handwritten name with the long tail and dot the signs finish with. */
const script = (name: string) => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.clearRect(0, 0, w, h);
  for (const [ox, oy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) words(c, name, w * 0.4 + ox * h * 0.012, h * 0.5 + oy * h * 0.012, w * 0.74, h * 0.92, "italic 700 #px 'Segoe Script', 'Brush Script MT', cursive", '#fdf6e8');
  c.strokeStyle = '#fdf6e8';
  c.fillStyle = '#fdf6e8';
  c.lineWidth = h * 0.06;
  c.beginPath();
  c.moveTo(w * 0.74, h * 0.66);
  c.lineTo(w * 0.91, h * 0.62);
  c.stroke();
  c.beginPath();
  c.arc(w * 0.95, h * 0.6, h * 0.045, 0, Math.PI * 2);
  c.fill();
};

/** Where the face of a footprint nearest (dx, dz) is along the line z, and which way it looks. */
function face(ring: ReadonlyArray<Pt>, z: number): { x: number; yaw: number; nx: number; nz: number } {
  const west = (at: number) => spans(ring, at)[0][0];
  const slope = (west(z + 10) - west(z - 10)) / 20; // metres of x for each metre of z
  const len = Math.hypot(1, slope);
  const nx = -1 / len;
  const nz = slope / len;
  return { x: west(z), yaw: Math.atan2(nx, nz), nx, nz };
}

function* towers(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const crown = solid(b, 0x5a2e16, 0.5, 0.1);
  const names = [
    ['way/205501268', 187, 'Wynn', -1352] as const,
    ['way/27910891', 192, 'Encore', -1640] as const,
  ];
  for (const [id, H, name, signZ] of names) {
    const ring = WYNN_OSM[id];
    const skin = new Skin(TOWER);
    skin.prism(ring, y0, y0 + H - 4, lamps(y0, 40, 0.3), y0);
    skin.mesh(b);
    // the plain band above the last floor, where the name hangs
    const top = new Skin(TOWER);
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const c = ring[(i + 1) % ring.length];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (len < 0.05) continue;
      // both sides of a thin wall: the parapet is seen from the air too
      top.wall(a, c, (c[1] - a[1]) / len, -(c[0] - a[0]) / len, y0 + H - 4, y0 + H, undefined, 0, true);
      top.wall(a, c, -(c[1] - a[1]) / len, (c[0] - a[0]) / len, y0 + H - 4, y0 + H, undefined, 0, true);
    }
    top.mesh(b);
    roof(b, ring, y0 + H - 3, crown);
    footprintColliders(b, ring, y0, y0 + H, 3);
    const f = face(ring, signZ);
    board(b, 58, 19, f.x + f.nx * 2.6, y0 + H - 16, signZ + f.nz * 2.6, f.yaw, 9, script(name), 2.6, true);
    yield 'tower';
  }
}

/** The low casinos, the convention wing and the garage. */
function* podiums(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const tile = solid(b, 0x9a7660, 0.85);
  for (const [id, H, style] of [
    ['way/111322055', 17, CASINO],
    ['way/135291730', 15, CASINO],
    ['way/111322083', 21, CASINO],
    ['way/156626862', 11, CASINO],
    ['way/128266659', 24, DECK],
  ] as const) {
    const ring = WYNN_OSM[id];
    const skin = new Skin(style);
    skin.prism(ring, y0, y0 + H, lamps(y0, H, 0.3), y0);
    skin.mesh(b);
    roof(b, ring, y0 + H + 0.05, tile);
    footprintColliders(b, ring, y0, y0 + H, 4);
    yield 'podium';
  }
  // the round hall that looks over the lake
  const drum = new Pile();
  const cap = new Pile();
  drum.add(new THREE.CylinderGeometry(17, 17, 26, 32, 1, true), 548, y0 + 13, -1278);
  cap.add(new THREE.CylinderGeometry(19, 19, 1.6, 32), 548, y0 + 26.8, -1278);
  cap.add(new THREE.CylinderGeometry(12, 17, 4, 32), 548, y0 + 29.6, -1278);
  drum.mesh(b, glowing(b, 0xb4663f, 0xd0703a, 0.45));
  cap.mesh(b, glowing(b, 0xe8d8b4, 0xffd590, 0.35));
  b.collider(531, 565, -1295, -1261, y0, y0 + 27, true);
}

/** The pine mountain between the Boulevard and the lake, with its waterfall. */
function* mountain(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const rock = new Pile();
  const peaks: Array<[number, number, number, number]> = [
    [448, -1268, 30, 34],
    [446, -1232, 27, 27],
    [452, -1302, 26, 25],
    [442, -1204, 20, 17],
    [456, -1330, 18, 15],
  ];
  for (const [x, z, r, h] of peaks) {
    const g = new THREE.ConeGeometry(r, h, 13, 5);
    const p = g.getAttribute('position');
    // rough the slopes; the seam and the tip keep their places so no crack opens
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (Math.abs(y) > h / 2 - 0.1) continue;
      const a = Math.round((Math.atan2(p.getZ(i), p.getX(i)) / (Math.PI * 2)) * 13);
      const k = 1 + 0.2 * Math.sin(((a + 13) % 13) * 2.4 + y * 0.9 + x);
      p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    rock.add(g, x, y0 + h / 2, z);
    b.collider(x - r * 0.65, x + r * 0.65, z - r * 0.65, z + r * 0.65, y0, y0 + h * 0.5, true);
  }
  rock.mesh(b, solid(b, 0x8a7d68, 0.95), true);
  yield 'rock';

  const dark = new Pile();
  const light = new Pile();
  const tree = (x: number, y: number, z: number, i: number) => {
    const h = 6 + b.rand() * 5;
    const g = new THREE.ConeGeometry(h * 0.3, h, 7);
    (i % 3 ? dark : light).add(g, x, y + h * 0.4, z);
  };
  let i = 0;
  for (const [x, z, r, h] of peaks) {
    for (let n = 0; n < r * 2.4; n++, i++) {
      const a = b.rand() * Math.PI * 2;
      const d = Math.sqrt(b.rand()) * r * 0.95;
      tree(x + Math.cos(a) * d, y0 + h * (1 - d / r) - 0.5, z + Math.sin(a) * d, i);
    }
    yield 'trees';
  }
  // the thicket along the street
  for (let z = -1322; z <= -1190; z += 4.5, i++) tree(415 + b.rand() * 9, y0, z + b.rand() * 3, i);
  dark.mesh(b, solid(b, 0x2f4a2a, 0.95), true);
  light.mesh(b, solid(b, 0x49683a, 0.95), true);

  // water down the lake side of the two tall peaks
  const water = new Pile();
  for (const [x, z, h, w] of [
    [468, -1268, 22, 14],
    [464, -1235, 17, 8],
  ] as const) {
    water.add(new THREE.PlaneGeometry(w, h), x + 6, y0 + h / 2, z, -0.6, Math.PI / 2);
  }
  water.mesh(b, glowing(b, 0xcfe6ee, 0x9fd8ff, 0.9, 0.05));
}

function* grounds(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const lake = glowing(b, 0x2f6f80, 0x2a78c8, 0.55);
  lake.roughness = 0.15;
  for (const id of ['way/111322088', 'way/115879537', 'way/111413431']) roof(b, WYNN_OSM[id], y0 + 0.12, lake);
  yield 'water';

  // the tall screen sign on the corner
  const bronze = new Pile();
  bronze.add(new THREE.BoxGeometry(5, 38, 17), 445, y0 + 19, -1368);
  bronze.mesh(b, solid(b, 0x5a3520, 0.3, 0.5), true);
  b.collider(442.5, 447.5, -1376.5, -1359.5, y0, y0 + 38, true);
  board(b, 14, 22, 442.3, y0 + 24, -1368, -Math.PI / 2, 9, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#4a1250');
    g.addColorStop(0.55, '#b8324a');
    g.addColorStop(1, '#e89a3c');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    words(c, 'Awakening', w / 2, h * 0.45, w * 0.86, h * 0.14, 'italic 700 #px Georgia, serif', '#fff3d8');
    words(c, 'LAKE OF DREAMS', w / 2, h * 0.72, w * 0.86, h * 0.07, '700 #px Georgia, serif', '#fff3d8');
  }, 1.3);
  board(b, 15, 5, 442.3, y0 + 7, -1368, -Math.PI / 2, 12, script('Wynn'), 2.2, true);
  yield 'sign';
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(560, -1350); // the resort stands level
  b.zone('Wynn', 420, 720, -1440, -1180);
  b.zone('Encore', 520, 930, -1690, -1440);
  b.building(610, -1330, 200, 230, '#8a5a3c', 'Wynn');
  b.building(720, -1570, 230, 200, '#8a5a3c', 'Encore');
  yield* towers(b, y0);
  yield* podiums(b, y0);
  yield* mountain(b, y0);
  yield* grounds(b, y0);
  yield* merge(b);
}

export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  registry = await clearing(registry); // nothing drawn or solid stays in a traffic lane (laneClear.ts)
  if (registry.has(ID)) return [ID]; // already there: the true-size map registers every district file
  await ensureTerrain(BOUNDS); // `?terrain=` only: the ground under the resort, before it exists
  registry.add({
    id: ID,
    bounds: BOUNDS,
    origin: { x: 0, z: 0 },
    version: 1,
    estimate: { vertices: 31000, geometryMB: 1.4, canvasMB: 5.4 }, // measured: 30,331 vertices, 1.3 MB, 5.3 MB of facade and sign canvases
    build,
  });
  return [ID];
}
