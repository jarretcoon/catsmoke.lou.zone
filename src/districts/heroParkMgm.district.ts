// Park MGM and T-Mobile Arena, built by hand at true size on the map's footprints (`?district=heroParkMgm`): the white
// 32-storey tower with its green crown and end pylons, the dark arched front on the Boulevard with the Eataly gable, The Park's
// steel flower canopies and the dancing figure, and the bronze arena with its curved screen facing the plaza.
// None of its doors open yet, so no door is painted as open.
import * as THREE from 'three';
import { ensureTerrain } from '../streaming/groundFlag';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import * as R from '../world/realScale.ts';
import { lamps } from './heroCaesarsKit.ts';
import { Pile, Skin, board, canvasTexture, footprintColliders, glowing, inside, merge, rect, roof, solid, throughHaze, words, type FacadeStyle, type Pt } from './heroNynyKit.ts';
import { PARKMGM_OSM } from './heroParkMgmMap.ts';
import { clearing } from './laneClear.ts';

const ID = 'hero-parkmgm';
const BOUNDS = { minX: -650, maxX: -50, minZ: 990, maxZ: 1475 };

const TOWER: FacadeStyle = { wall: '#efece2', glass: '#536170', trim: '#d3cec0', pattern: 'punched', bayW: 3.2, floorH: 3.1, lit: 0.2, light: '#ffd9a0', rough: 0.75 };
const FRONT: FacadeStyle = { wall: '#4a443c', glass: '#6d7f8e', trim: '#b4a793', pattern: 'arch', bayW: 6, floorH: 7, lit: 0.5, light: '#ffc271' };
const GARAGE: FacadeStyle = { wall: '#c3b9a6', glass: '#3a3631', trim: '#d8cfbd', pattern: 'deck', bayW: 8, floorH: 3, lit: 0.3, light: '#f2e2b8', rough: 0.85 };
const BRONZE: FacadeStyle = { wall: '#b07c58', glass: '#8a5a3e', trim: '#d6a87e', pattern: 'banded', bayW: 6, floorH: 5.2, lit: 0.02, light: '#ffb870', rough: 0.45, metal: 0.45 };
const LOBBY: FacadeStyle = { wall: '#5b626a', glass: '#35506a', trim: '#aeb6bd', pattern: 'curtain', bayW: 3, floorH: 4, lit: 0.75, light: '#ffe0b0', rough: 0.3 };

const GREEN = 0x768348;

/** The outward normal of the edge a→c of a footprint. */
function out(ring: ReadonlyArray<Pt>, a: Pt, c: Pt): [number, number, number] {
  const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
  let nx = (c[1] - a[1]) / len;
  let nz = -(c[0] - a[0]) / len;
  if (inside(ring, (a[0] + c[0]) / 2 + nx * 0.2, (a[1] + c[1]) / 2 + nz * 0.2)) {
    nx = -nx;
    nz = -nz;
  }
  return [nx, nz, len];
}

/** A raised band round a footprint: one box along each edge that `keep` allows. */
function band(pile: Pile, ring: ReadonlyArray<Pt>, y0: number, y1: number, deep: number, keep: (x: number, z: number) => boolean = () => true): void {
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % ring.length];
    const x = (a[0] + c[0]) / 2;
    const z = (a[1] + c[1]) / 2;
    if (Math.hypot(c[0] - a[0], c[1] - a[1]) < 0.3 || !keep(x, z)) continue;
    const [nx, nz, len] = out(ring, a, c);
    pile.add(new THREE.BoxGeometry(len + deep * 0.6, y1 - y0, deep), x + nx * deep * 0.3, (y0 + y1) / 2, z + nz * deep * 0.3, 0, Math.atan2(nx, nz));
  }
}

const parkName = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.clearRect(0, 0, w, h);
  words(c, 'PARK MGM', w / 2, h / 2, w * 0.96, h * 0.95, "500 #px 'Trebuchet MS', 'Segoe UI', sans-serif", '#f7f5ee');
};

function* tower(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const ring = PARKMGM_OSM['way/27831695'];
  const skin = new Skin(TOWER);
  skin.prism(ring, y0, y0 + 104, lamps(y0, 60, 0.4), y0);
  skin.piers(ring, y0 + 14, y0 + 104, 16, 0.35, 0.8, lamps(y0, 60, 0.4));
  skin.mesh(b);
  roof(b, ring, y0 + 104.05, solid(b, 0x9d998c, 0.9));
  footprintColliders(b, ring, y0, y0 + 112, 3);
  yield 'slab';

  // the green crown, and the green pylons that close the three wing ends
  const green = new Pile();
  band(green, ring, y0 + 103, y0 + 112, 1.6);
  band(green, ring, y0 + 90.5, y0 + 92, 0.8);
  for (const [a, c] of [[[-260.5, 1046.3], [-248, 1053.4]], [[-248.7, 1208.1], [-259.1, 1213.8]], [[-402.5, 1134], [-402.4, 1121.2]]] as ReadonlyArray<[Pt, Pt]>) {
    const [nx, nz, len] = out(ring, a, c);
    const yaw = Math.atan2(nx, nz);
    const x = (a[0] + c[0]) / 2;
    const z = (a[1] + c[1]) / 2;
    green.add(new THREE.BoxGeometry(len * 0.3, 116, 3), x + nx * 0.6 + nz * len * 0.34, y0 + 58, z + nz * 0.6 - nx * len * 0.34, 0, yaw);
    green.add(new THREE.BoxGeometry(len * 0.3, 116, 3), x + nx * 0.6 - nz * len * 0.34, y0 + 58, z + nz * 0.6 + nx * len * 0.34, 0, yaw);
    green.add(new THREE.BoxGeometry(len + 1, 14, 3.4), x + nx * 0.6, y0 + 109, z + nz * 0.6, 0, yaw);
  }
  green.mesh(b, solid(b, GREEN, 0.8), true);
  yield 'crown';

  // the name on both faces that look at the Boulevard
  for (const [x, z, nx, nz] of [[-267.95, 1086.7, 0.858, 0.514], [-270.65, 1170.7, 0.862, -0.507]] as const)
    board(b, 48, 8, x + nx * 2, y0 + 107.4, z + nz * 2, Math.atan2(nx, nz), 9, parkName, 1.6, true);
  // NoMad, the hotel on the top floors, on the south pylon
  board(
    b, 9, 9, -253.9 + 0.48 * 2.9, y0 + 108, 1210.95 + 0.877 * 2.9, Math.atan2(0.48, 0.877), 20,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      words(c, 'NoMad', w / 2, h * 0.36, w * 0.92, h * 0.34, "600 #px Georgia, serif", '#f7f5ee');
      words(c, 'N', w / 2, h * 0.72, w * 0.5, h * 0.36, "400 #px Georgia, serif", '#f7f5ee');
    },
    1.4, true,
  );
  yield 'names';
}

/** The casino podium: the arched dark front, the Eataly glass house at the corner, the white roof of Dolby Live. */
function* podium(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const ring = PARKMGM_OSM['way/115080290'];
  const skin = new Skin(FRONT);
  skin.prism(ring, y0, y0 + 14, lamps(y0, 14, 0.5), y0);
  skin.mesh(b);
  roof(b, ring, y0 + 14.05, solid(b, 0x8f897e, 0.9));
  footprintColliders(b, ring, y0, y0 + 14, 4);
  yield 'casino';

  const dark = new Pile();
  band(dark, ring, y0 + 14, y0 + 15.2, 1, (_, z) => z <= 1215);
  dark.mesh(b, solid(b, 0x26231f, 0.7), true);
  const white = new Pile();
  band(white, ring, y0 + 14, y0 + 18.5, 2.2, (_, z) => z > 1215);
  white.mesh(b, glowing(b, 0xe9e7e0, 0x6d86c8, 0.4), true);

  // Eataly: the tall gabled glass house that stands out of the front, facing the Boulevard
  const glass = new Skin(LOBBY);
  glass.prism(rect(-75, 1164, 23, 26), y0, y0 + 17, lamps(y0, 17, 0.5), y0);
  glass.mesh(b);
  const gable = new THREE.Shape([new THREE.Vector2(-14, 0), new THREE.Vector2(14, 0), new THREE.Vector2(0, 7.5)]);
  const house = new Pile();
  house.add(new THREE.ExtrudeGeometry(gable, { depth: 24, bevelEnabled: false }), -87.5, y0 + 17, 1164, 0, Math.PI / 2);
  house.mesh(b, solid(b, 0x2b2a28, 0.45, 0.3), true);
  const frame = new Pile();
  for (let z = 1151; z <= 1177; z += 6.5) frame.add(new THREE.BoxGeometry(0.5, 17, 0.5), -63.3, y0 + 8.5, z);
  frame.add(new THREE.BoxGeometry(0.6, 0.6, 26.5), -63.3, y0 + 17, 1164);
  frame.mesh(b, solid(b, 0x23211f, 0.5, 0.4), true);
  footprintColliders(b, rect(-75, 1164, 23, 26), y0, y0 + 17, 4);

  // Dolby Live: the white curved hall that rises out of the podium at the south-east corner
  const hall: Pt[] = [[-112, 1196], [-139.8, 1210.3], [-153.2, 1233], [-170.8, 1248.2], [-193.8, 1257.7], [-214.3, 1259], [-230, 1250], [-225, 1205], [-150, 1185]];
  const drum = new Pile();
  band(drum, hall, y0 + 14, y0 + 24, 1.6);
  drum.mesh(b, glowing(b, 0xebe9e3, 0x5a78c4, 0.35), true);
  roof(b, hall, y0 + 23.9, solid(b, 0xd9d6ce, 0.8));
  board(
    b, 22, 4.2, -146.5 + 0.86 * 1.9, y0 + 20.8, 1221.65 + 0.51 * 1.9, Math.atan2(0.86, 0.51), 18,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      words(c, 'DOLBY LIVE', w / 2, h / 2, w * 0.95, h * 0.85, "700 #px 'Segoe UI', sans-serif", '#17181c');
    },
    0.3, true,
  );
  const face = (z: number, y: number, w: number, h: number, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void) =>
    board(b, w, h, -62.6, y, z, Math.PI / 2, 22, paint, 1.3, true);
  face(1164, y0 + 13, 20, 3.4, parkName);
  face(1164, y0 + 7.6, 15, 2.6, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    words(c, 'EATALY', w / 2, h * 0.5, w * 0.96, h * 0.9, "600 #px 'Trebuchet MS', 'Segoe UI', sans-serif", '#f3efe4');
  });

  const east = Math.PI / 2;
  board(b, 24, 3.6, -59.2, y0 + 12, 1094, east, 16, parkName, 1.3, true);
  yield 'front';

  // the tall leaning sign at the corner of the Boulevard
  const slab = new Pile();
  slab.add(new THREE.BoxGeometry(2.2, 27, 7), -61, y0 + 13.4, 1204); // upright: a lean buried half of each face in it
  slab.mesh(b, solid(b, 0x3c4036, 0.6, 0.3), true);
  footprintColliders(b, rect(-61, 1204, 4.4, 7), y0, y0 + 4, 3);
  for (const s of [1, -1])
    board(
      b, 6.4, 20, -61 + s * 1.16, y0 + 16.4, 1204, s * east, 14,
      (c, w, h) => {
        c.fillStyle = '#2f342b';
        c.fillRect(0, 0, w, h);
        words(c, 'PARK', w / 2, h * 0.09, w * 0.86, w * 0.34, "600 #px 'Segoe UI', sans-serif", '#f2efe6');
        words(c, 'MGM', w / 2, h * 0.17, w * 0.86, w * 0.34, "600 #px 'Segoe UI', sans-serif", '#f2efe6');
        const grad = c.createLinearGradient(0, h * 0.25, 0, h * 0.78);
        grad.addColorStop(0, '#c9427a');
        grad.addColorStop(1, '#3b56b8');
        c.fillStyle = grad;
        c.fillRect(w * 0.08, h * 0.25, w * 0.84, h * 0.53);
        words(c, 'DOLBY LIVE', w / 2, h * 0.45, w * 0.76, w * 0.2, "700 #px 'Segoe UI', sans-serif", '#ffffff');
        words(c, 'EATALY', w / 2, h * 0.62, w * 0.76, w * 0.2, "700 #px 'Segoe UI', sans-serif", '#ffffff');
        words(c, 'NoMad', w / 2, h * 0.9, w * 0.7, w * 0.26, "600 #px Georgia, serif", '#f2efe6');
      },
      1.2,
    );
  yield 'corner sign';
}

function* garage(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const ring = PARKMGM_OSM['way/133879585'];
  const skin = new Skin(GARAGE);
  skin.prism(ring, y0, y0 + 30, undefined, y0);
  skin.mesh(b);
  roof(b, ring, y0 + 30.05, solid(b, 0x77736a, 0.95));
  footprintColliders(b, ring, y0, y0 + 30, 4);
  yield 'garage';
}

/** The Park: steel canopies shaped like flowers, and the tall dancing figure near the arena. */
function* thePark(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const stem = new Pile();
  const petal = new Pile();
  for (const [x, z, h] of [[-108, 1272, 9], [-136, 1278, 11], [-166, 1281, 8.5], [-228, 1283, 10], [-262, 1280, 9], [-292, 1274, 11]] as const) {
    stem.add(new THREE.CylinderGeometry(0.22, 0.45, h, 8), x, y0 + h / 2, z);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = new THREE.ConeGeometry(1.15, 4.6, 4);
      leaf.scale(1, 1, 0.1);
      leaf.rotateZ(-Math.PI / 2 + 0.3); // lie it out from the stem, the tip a little up
      petal.add(leaf, x + Math.cos(a) * 2.2, y0 + h + 0.55, z - Math.sin(a) * 2.2, 0, a);
    }
    footprintColliders(b, rect(x, z, 0.9, 0.9), y0, y0 + 3, 1);
  }
  stem.mesh(b, solid(b, 0x9aa1a6, 0.4, 0.6), true);
  petal.mesh(b, glowing(b, 0xd9dde2, 0x8a55d6, 0.55), true);

  // the dancer: one leg down, one drawn up, arms out (about 12 m)
  const x = -352;
  const z = 1236;
  const V = (dx: number, dy: number, dz = 0) => new THREE.Vector3(x + dx, y0 + 0.8 + dy, z + dz);
  const figure = new Pile();
  figure.add(new THREE.CylinderGeometry(2.4, 2.8, 0.8, 16), x, y0 + 0.4, z);
  figure.bar(V(0, 0), V(0.2, 3.1), 0.32, 7);
  figure.bar(V(0.2, 3.1), V(-0.1, 6), 0.5, 7);
  figure.bar(V(-0.1, 6), V(2.1, 5.2), 0.42, 7);
  figure.bar(V(2.1, 5.2), V(0.7, 2.9), 0.28, 7);
  figure.bar(V(-0.1, 6), V(0.1, 9.2), 0.7, 9);
  figure.bar(V(0.1, 8.8), V(-2.6, 9.9, 0.4), 0.24, 6);
  figure.bar(V(-2.6, 9.9, 0.4), V(-3.6, 11.6, 0.6), 0.18, 6);
  figure.bar(V(0.1, 8.8), V(2.5, 8.6, -0.3), 0.24, 6);
  figure.bar(V(2.5, 8.6, -0.3), V(3.9, 10.2, -0.5), 0.18, 6);
  figure.add(new THREE.SphereGeometry(0.75, 12, 10), x + 0.15, y0 + 10.9, z);
  figure.mesh(b, glowing(b, 0xaeb4ba, 0x7d4bc4, 0.7), true);
  footprintColliders(b, rect(x, z, 4, 4), y0, y0 + 0.8, 2);
  yield 'park';
}

/** The arena's screen: a curved ribbon standing off the north-east side of the drum, over the plaza. */
function ribbon(at: ReadonlyArray<Pt>, cx: number, cz: number, y0: number, top: (u: number) => number, proud: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const nor: number[] = [];
  const lengths = [0];
  for (let i = 1; i < at.length; i++) lengths.push(lengths[i - 1] + Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1]));
  const total = lengths[at.length - 1];
  const point = (i: number, high: boolean) => {
    const dx = at[i][0] - cx;
    const dz = at[i][1] - cz;
    const d = Math.hypot(dx, dz);
    pos.push(at[i][0] + (dx / d) * proud, high ? top(lengths[i] / total) : y0, at[i][1] + (dz / d) * proud);
    nor.push(dx / d, 0, dz / d);
    uv.push(lengths[i] / total, high ? 1 : 0);
  };
  for (let i = 0; i + 1 < at.length; i++) {
    point(i, false);
    point(i + 1, false);
    point(i + 1, true);
    point(i, false);
    point(i + 1, true);
    point(i, true);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** The arena's screen: a curved band of glass and light standing off the north-east side of the drum, over the plaza. */
function screen(b: DistrictBuilder, g: THREE.BufferGeometry): void {
  const t = canvasTexture(b, 1024, 192, (c) => {
    const grad = c.createLinearGradient(0, 0, 1024, 192);
    grad.addColorStop(0, '#102a78');
    grad.addColorStop(0.55, '#1f6fd0');
    grad.addColorStop(1, '#0d1e52');
    c.fillStyle = grad;
    c.fillRect(0, 0, 1024, 192);
    c.fillStyle = 'rgba(255,255,255,0.16)';
    for (let x = -100; x < 1100; x += 150) {
      c.beginPath();
      c.moveTo(x, 192);
      c.lineTo(x + 90, 0);
      c.lineTo(x + 130, 0);
      c.lineTo(x + 40, 192);
      c.fill();
    }
    c.fillStyle = 'rgba(8,16,40,0.55)';
    for (let x = 0; x < 1024; x += 32) c.fillRect(x, 0, 3, 192);
    for (let y = 0; y < 192; y += 38) c.fillRect(0, y, 1024, 3);
    words(c, 'VEGAS BORN', 512, 80, 700, 104, "800 #px 'Segoe UI', sans-serif", '#ffffff');
    words(c, 'HOCKEY  \u00b7  FIGHT NIGHT  \u00b7  CONCERTS', 512, 158, 760, 36, "600 #px 'Segoe UI', sans-serif", '#cfe0ff');
  });
  const m = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.45, roughness: 0.4 })));
  b.nightGlow(m, 0.45, 1.1);
  b.add(new THREE.Mesh(g, m));
}

function* arena(b: DistrictBuilder, y0: number): Generator<string, void, void> {
  const ring = PARKMGM_OSM['way/364489406'];
  const cx = -495;
  const cz = 1345;
  const scaled = (k: number): Pt[] => ring.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);

  const glass = new Skin(LOBBY);
  glass.prism(scaled(0.975), y0, y0 + 9, lamps(y0, 9, 0.6), y0);
  glass.mesh(b);
  const drum = new Skin(BRONZE);
  drum.prism(ring, y0 + 9, y0 + 32, lamps(y0 + 9, 22, 0.45), y0 + 9);
  drum.mesh(b);
  footprintColliders(b, ring, y0, y0 + 32, 5);
  const lip = new Pile();
  band(lip, ring, y0 + 8.4, y0 + 9.6, 1.4);
  band(lip, ring, y0 + 31.6, y0 + 33.4, 1.2);
  lip.mesh(b, solid(b, 0xc9cdd1, 0.35, 0.5), true);
  yield 'drum';

  // a low dome: the rim, a ring two thirds in, the crown
  const rim = scaled(1);
  const mid = scaled(0.62);
  const pos: number[] = [];
  const P = (p: Pt, y: number) => pos.push(p[0], y, p[1]);
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length;
    P(rim[i], y0 + 32.5), P(rim[j], y0 + 32.5), P(mid[j], y0 + 39);
    P(rim[i], y0 + 32.5), P(mid[j], y0 + 39), P(mid[i], y0 + 39);
    P(mid[i], y0 + 39), P(mid[j], y0 + 39), P([cx, cz], y0 + 42);
  }
  const dome = new THREE.BufferGeometry();
  dome.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  dome.computeVertexNormals();
  const skin = solid(b, 0xa9adb0, 0.55, 0.35);
  skin.side = THREE.DoubleSide;
  b.add(new THREE.Mesh(dome, skin));
  yield 'dome';

  // silver blades leaning across the north-west side
  const blades = new Pile();
  const north: Pt[] = [[-589.3, 1291.9], [-576.5, 1280], [-559.5, 1276.8], [-545, 1276.1], [-536.3, 1268.3], [-521, 1259.6], [-501.8, 1250.6], [-476.9, 1246.5]];
  const off = (p: Pt, y: number): THREE.Vector3 => {
    const d = Math.hypot(p[0] - cx, p[1] - cz);
    return new THREE.Vector3(p[0] + ((p[0] - cx) / d) * 1.6, y, p[1] + ((p[1] - cz) / d) * 1.6);
  };
  for (let i = 0; i + 1 < north.length; i++)
    for (let k = 0; k < 3; k++) {
      const at = (u: number): Pt => [north[i][0] + (north[i + 1][0] - north[i][0]) * u, north[i][1] + (north[i + 1][1] - north[i][1]) * u];
      blades.bar(off(at(k / 3), y0 + 11), off(at((k + 1) / 3), y0 + 23 + ((i + k) % 3) * 4), 0.55, 4);
    }
  blades.mesh(b, solid(b, 0xcfd4d8, 0.3, 0.6), true);

  screen(b, ribbon([[-402.7, 1304.1], [-406.8, 1292.2], [-412.8, 1281.1], [-420.6, 1271.2], [-429.9, 1262.6], [-440.5, 1255.7], [-452.1, 1250.6], [-464.3, 1247.5]], cx, cz, y0 + 10, () => y0 + 29, 1.3));
  // the bronze sweep that climbs from the south side up to the screen
  const bronze = solid(b, 0xb5784e, 0.4, 0.45);
  bronze.side = THREE.DoubleSide;
  b.add(new THREE.Mesh(ribbon([[-423, 1395.3], [-423.2, 1384.4], [-423.3, 1379.1], [-420.1, 1375.6], [-416.2, 1370.2], [-412.9, 1364.6], [-406.9, 1353.5], [-402.8, 1341.6], [-400.8, 1330.1], [-400.7, 1316.6], [-402.7, 1304.1]], cx, cz, y0 + 10, (u) => y0 + 14 + 25 * u * u, 2.4), bronze));
  yield 'screen';

  // the name over the screen: magenta by day, white after dark
  const name = (color: string) => (c: CanvasRenderingContext2D) => {
    c.clearRect(0, 0, 640, 100);
    words(c, 'T \u00b7\u00b7Mobile\u00b7 ARENA', 320, 52, 620, 84, "700 #px Georgia, serif", color);
  };
  const day = canvasTexture(b, 640, 100, name('#d8107a'));
  const night = canvasTexture(b, 640, 100, name('#fff4fb'));
  const m = b.res.material(throughHaze(new THREE.MeshStandardMaterial({ map: day, emissive: 0xffffff, emissiveMap: night, emissiveIntensity: 0, alphaTest: 0.5, roughness: 0.6, side: THREE.DoubleSide })));
  b.nightGlow(m, 0, 1.5);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(46, 7.2), m);
  sign.position.set(-421.5, y0 + 37.5, 1271.5);
  sign.rotation.y = Math.PI * 0.75;
  b.add(sign);

  // the plaza: red letters and a row of bollards
  board(
    b, 17, 2.8, -384, y0 + 1.5, 1290, Math.PI / 2, 24,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      words(c, 'T O S H I B A', w / 2, h * 0.52, w * 0.98, h * 0.98, "800 #px 'Segoe UI', sans-serif", '#cf1f24');
    },
    0.5, true,
  );
  footprintColliders(b, rect(-384, 1290, 0.6, 17), y0, y0 + 2.8, 3);
  const posts = new Pile();
  for (let z = 1253; z <= 1321; z += 3.4) {
    posts.add(new THREE.CylinderGeometry(0.17, 0.17, 1, 8), -374, y0 + 0.5, z);
    footprintColliders(b, rect(-374, z, 0.34, 0.34), y0, y0 + 1, 1);
  }
  posts.mesh(b, solid(b, 0x23262a, 0.4, 0.6), true);
  const trunks = new Pile();
  const leaves = new Pile();
  for (const [x, z] of [[-379, 1258], [-381, 1270], [-380, 1304], [-378, 1317], [-397, 1262], [-396, 1247]] as const) {
    trunks.add(new THREE.CylinderGeometry(0.18, 0.28, 3.2, 6), x, y0 + 1.6, z);
    for (let i = 0; i < 4; i++) leaves.add(new THREE.IcosahedronGeometry(1.5 + b.rand() * 0.7, 1), x + (b.rand() - 0.5) * 1.8, y0 + 3.8 + b.rand() * 1.6, z + (b.rand() - 0.5) * 1.8);
    footprintColliders(b, rect(x, z, 0.6, 0.6), y0, y0 + 3, 1);
  }
  trunks.mesh(b, solid(b, 0x7a6248, 0.95), true);
  leaves.mesh(b, solid(b, 0x55763a, 0.9), true);
  yield 'plaza';
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const y0 = R.y(-250, 1150); // the block stands level
  b.zone('Park MGM', -650, -55, 995, 1240);
  b.zone('T-Mobile Arena', -600, -370, 1240, 1470);
  b.building(-325, 1130, 154, 168, '#efece2', 'Park MGM');
  b.building(-496, 1358, 190, 223, '#8d6145', 'T-Mobile Arena');
  yield* tower(b, y0);
  yield* podium(b, y0);
  yield* garage(b, y0);
  yield* thePark(b, y0);
  yield* arena(b, y0);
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
    estimate: { vertices: 30000, geometryMB: 1, canvasMB: 3 },
    build,
  });
  return [ID];
}
