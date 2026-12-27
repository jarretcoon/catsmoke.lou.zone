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
import { hillWoods, type HillTree } from './heroWynnTrees.ts';
import { scriptOf, written, wynnSigns, type Script } from './heroWynnSign.ts';
import { clearing } from './laneClear.ts';
import { wynnBed } from './wynnBed.ts';
import { finishLeds } from './ledBoards.ts';
import { hang, type Letters } from './signLetters.ts';

const ID = 'hero-wynn';
const BOUNDS = { minX: 400, maxX: 940, minZ: -1700, maxZ: -1140 };

const TOWER: FacadeStyle = { wall: '#6c2600', glass: '#742a00', trim: '#e9bd74', pattern: 'banded', bayW: 2.6, floorH: 3.9, lit: 0.07, light: '#ffc36a', rough: 0.6, metal: 0 };
const CASINO: FacadeStyle = { wall: '#c9ab82', glass: '#4a352a', trim: '#e6d3ae', pattern: 'arch', bayW: 3.8, floorH: 5.4, lit: 0.45, light: '#d99a4c' };
const DECK: FacadeStyle = { wall: '#c9b79a', glass: '#2c2824', trim: '#ddcfb2', pattern: 'deck', bayW: 6, floorH: 3.4, lit: 0.6, light: '#ffe0b0' };

/** Letters drawn flat, laid along the curve of a tower's west wall: their middle at `z`, `y`, their backs a hand's width off the glass. */
function along(l: Letters, ring: ReadonlyArray<Pt>, z: number, y: number): Letters {
  const west = (at: number) => spans(ring, at)[0][0];
  const lean = Math.hypot(1, (west(z + 30) - west(z - 30)) / 60);
  for (const g of [l.face, l.side]) {
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const wz = z + p.getX(i) / lean;
      p.setXYZ(i, west(wz) - 0.5 - p.getZ(i), y + p.getY(i), wz);
    }
    g.computeVertexNormals();
  }
  return l;
}

function* towers(b: DistrictBuilder, y0: number, pen: Script): Generator<string, void, void> {
  const crown = solid(b, 0x5a2e16, 0.5, 0.1);
  const names = [
    ['way/205501268', 187, 'Wynn', -1352] as const,
    ['way/27910891', 192, 'Encore', -1632] as const,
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
    hang(b, along(written(name, 74, 25, 0.9), ring, signZ, y0 + H - 17), pen.face, pen.edge);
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
    // its foot is as wide as it looks: a square two thirds of that let him walk far into the hollow hill
    for (const [low, high, wide] of [[0, 0.14, 0.95], [0.14, 0.3, 0.84], [0.3, 0.5, 0.65]]) {
      const foot = Array.from({ length: 26 }, (_, i): Pt => [x + Math.cos((i / 13) * Math.PI) * r * wide, z + Math.sin((i / 13) * Math.PI) * r * wide]);
      footprintColliders(b, foot, y0 + h * low, y0 + h * high);
    }
  }
  rock.mesh(b, solid(b, 0x4b4a30, 0.98), true); // needles, ivy and shade under the pines, not bare sand
  yield 'rock';

  const trees: HillTree[] = [];
  const tree = (x: number, y: number, z: number) => {
    const h = 6 + b.rand() * 5;
    if (x < 432 && z > -1249 && z < -1225) return; // where the waterfalls stand (wynnFalls.district.ts)
    trees.push({ x, y: y - h * 0.1, z, h, near: x < 460 });
  };
  for (const [x, z, r, h] of peaks) {
    for (let n = 0; n < r * 2.4; n++) {
      const a = b.rand() * Math.PI * 2;
      const d = Math.sqrt(b.rand()) * r * 0.95;
      tree(x + Math.cos(a) * d, y0 + h * (1 - d / r) - 0.5, z + Math.sin(a) * d);
    }
  }
  // the thicket along the street
  for (let z = -1322; z <= -1190; z += 4.5) tree(415 + b.rand() * 9, y0, z + b.rand() * 3);
  hillWoods(b, trees);
  yield 'trees';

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

function* grounds(b: DistrictBuilder, y0: number, pen: Script): Generator<string, void, void> {
  const lake = glowing(b, 0x2f6f80, 0x2a78c8, 0.55);
  lake.roughness = 0.15;
  for (const id of ['way/111322088', 'way/115879537', 'way/111413431']) roof(b, WYNN_OSM[id], y0 + 0.12, lake);
  yield 'water';

  wynnBed(b, y0);
  yield 'corner bed';

  wynnSigns(b, y0, pen);
  yield 'signs';
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(560, -1350); // the resort stands level
  b.zone('Wynn', 420, 720, -1440, -1180);
  b.zone('Encore', 520, 930, -1690, -1440);
  b.building(610, -1330, 200, 230, '#8a5a3c', 'Wynn');
  b.building(720, -1570, 230, 200, '#8a5a3c', 'Encore');
  const pen = scriptOf(b);
  yield* towers(b, y0, pen);
  yield* podiums(b, y0);
  yield* mountain(b, y0);
  yield* grounds(b, y0, pen);
  yield* merge(b);
  yield* finishLeds(b);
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
    estimate: { vertices: 31000, geometryMB: 1.4, canvasMB: 10.6 }, // measured: 25,945 vertices, 1.1 MB, 10.5 MB of facade and sign canvases
    build,
  });
  return [ID];
}
