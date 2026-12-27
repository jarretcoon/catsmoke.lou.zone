// New York-New York's corner at Tropicana Avenue, after photographs of it: the lawn round the statue inside its wall and iron fence (the harbour that
// was there went in 2013; the grass lies on its outline, way/115544403, © OpenStreetMap contributors, ODbL), the two flags, the statue's pedestal, the
// brick and stone immigration hall along the slanted wall, and the general's round white tomb on the terrace where the footbridge lands.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Kit } from '../world/interiorKit.ts';
import { bush, flat } from '../world/gardenKit.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { floodlit } from './heroCaesarsKit.ts';
import { board, canvasTexture, glowing, spans, throughHaze, words, type Pt } from './heroNynyKit.ts';
import { standers } from './standers.ts';
import { DECK_TOP, NYNY_TERRACE as TERRACE } from './stripBridges.ts';

const PI = Math.PI;
type Ctx = CanvasRenderingContext2D;

/** The middle of the statue. */
export const STATUE = { x: -78.5, z: 1509.5 } as const;
/** The lawn: the old harbour's shore, without the notch the pedestal filled. */
const LAWN: readonly Pt[] = [
  [-93.9, 1534.3], [-94, 1517.5], [-86.5, 1510], [-77.5, 1501], [-69.6, 1493], [-64.9, 1493], [-61.3, 1495], [-58.2, 1506.7], [-57.7, 1514.2], [-59.7, 1521.5], [-64.1, 1527.7], [-70.2, 1532.1], [-77.5, 1534.3],
];
/** The way in, one side of the lawn left open a yard and a half: the gardeners', and a cat's. */
const GATE = { side: 4, from: 1.1, to: 2.6 } as const;
const TOMB = { x: -116.9, z: 1513.6, r: 7.9 } as const;
/** The slanted wall the hall stands along: its middle, how long it is, which way it looks (south-east). */
const HALL = { x: -85.95, z: 1500.65, long: 36.6, yaw: Math.atan2(0.7125, 0.7017) } as const;

// ---- the pictures -------------------------------------------------------------------------------------------------------------------

/** Squared stone in courses, pale, to be tinted. */
function stones(c: Ctx, rand: () => number): void {
  c.fillStyle = '#b9b4ab';
  c.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    for (let x = row % 2 ? -64 : 0; x < 512; x += 128) {
      const g = 226 + rand() * 26;
      c.fillStyle = `rgb(${g},${g - 3},${g - 8})`;
      c.fillRect(x + 2, row * 64 + 2, 124, 60);
      c.fillStyle = 'rgba(255,255,255,0.35)';
      c.fillRect(x + 2, row * 64 + 2, 124, 3);
      c.fillStyle = 'rgba(60,50,40,0.16)';
      c.fillRect(x + 2, row * 64 + 57, 124, 5);
    }
  }
  for (let i = 0; i < 900; i++) {
    c.fillStyle = i % 2 ? 'rgba(80,70,60,0.09)' : 'rgba(255,255,255,0.13)';
    c.fillRect(rand() * 512, rand() * 512, 2 + rand() * 7, 1 + rand() * 3);
  }
}
function bricks(c: Ctx, rand: () => number): void {
  c.fillStyle = '#c9b39a';
  c.fillRect(0, 0, 512, 512);
  const tones = ['#b5653c', '#bd6f45', '#a85a34', '#c47a50', '#b06038'];
  for (let row = 0; row < 32; row++) for (let x = row % 2 ? -26 : 0; x < 512; x += 51.2) {
    c.fillStyle = tones[Math.floor(rand() * tones.length)];
    c.fillRect(x + 1.5, row * 16 + 1.5, 48.2, 13);
  }
}
/** The plaza's floor: small stones set in fans. */
function cobbles(c: Ctx, rand: () => number): void {
  c.fillStyle = '#7f766c';
  c.fillRect(0, 0, 512, 512);
  const tones = ['#b3a797', '#a69a8b', '#bfb3a2', '#998e80', '#aea08f', '#c4b6a4'];
  for (let row = 0; row < 24; row++) for (let i = 0; i < 24; i++) {
    const s = 21.33;
    c.fillStyle = tones[Math.floor(rand() * tones.length)];
    c.beginPath();
    c.roundRect((i + (row % 2) / 2) * s - s / 2 + 1.4, row * s + Math.sin((i / 24) * PI * 4) * 5 + 1.4, s - 2.6, s - 2.6, 5);
    c.fill();
  }
}
function turf(c: Ctx, rand: () => number): void {
  c.fillStyle = '#4d7f41';
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 11000; i++) {
    c.fillStyle = ['rgba(26,66,22,0.4)', 'rgba(104,166,76,0.36)', 'rgba(66,126,50,0.4)'][i % 3];
    c.fillRect(rand() * 512, rand() * 512, 1.4, 2 + rand() * 4);
  }
}
/** An arch of small panes in bronze bars; what it leaves open is cut away. */
function panes(c: Ctx, night: boolean): void {
  c.clearRect(0, 0, 256, 512);
  const g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, night ? '#ffcf86' : '#5a6068');
  g.addColorStop(1, night ? '#c98236' : '#2c3036');
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 512);
  c.strokeStyle = night ? '#2c1d0c' : '#a88f5e';
  c.lineWidth = 7;
  for (let x = 0; x <= 256; x += 42.6) line(c, x, 0, x, 512);
  for (let y = 0; y <= 512; y += 42.6) line(c, 0, y, 256, y);
  c.lineWidth = 15;
  for (const y of [170, 340]) line(c, 0, y, 256, y);
  line(c, 128, 0, 128, 512);
}
function line(c: Ctx, x0: number, y0: number, x1: number, y1: number): void {
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
}
/** Iron pickets under a rail. */
function pickets(c: Ctx): void {
  c.clearRect(0, 0, 256, 128);
  c.fillStyle = '#1b1c1f';
  for (const y of [14, 108]) c.fillRect(0, y, 256, 9);
  for (let x = 8; x < 256; x += 16) {
    c.fillRect(x - 2.5, 4, 5, 124);
    c.beginPath();
    c.arc(x, 6, 5, 0, 7);
    c.fill();
  }
}
function stars(c: Ctx): void {
  for (let i = 0; i < 13; i++) {
    c.fillStyle = i % 2 ? '#f4f1ea' : '#b22234';
    c.fillRect(0, (i * 270) / 13, 512, 270 / 13 + 1);
  }
  c.fillStyle = '#2b3a6e';
  c.fillRect(0, 0, 205, (270 * 7) / 13);
  c.fillStyle = '#ffffff';
  for (let row = 0; row < 9; row++) for (let i = 0; i < (row % 2 ? 5 : 6); i++) {
    const [x, y] = [17 + i * 34 + (row % 2 ? 17 : 0), 12 + row * 15.2];
    c.beginPath();
    for (let p = 0; p < 10; p++) {
      const [r, a] = [p % 2 ? 2.4 : 6, (p * PI) / 5 - PI / 2];
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.fill();
  }
}

// ---- shapes with their pictures in metres ----------------------------------------------------------------------------------------------

/** A box whose faces carry `tile` metres of picture each time round. */
function blockShape(w: number, h: number, d: number, tile: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const size: readonly Pt[] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * size[i >> 2][0]) / tile, (uv.getY(i) * size[i >> 2][1]) / tile);
  return g;
}
/** A round (or many-sided) drum, likewise. */
function drumShape(top: number, foot: number, h: number, sides: number, tile: number, faceted = false): THREE.BufferGeometry {
  let g: THREE.BufferGeometry = new THREE.CylinderGeometry(top, foot, h, sides, 1);
  const uv = g.attributes.uv;
  const round = Math.max(1, Math.round((foot * 2 * PI) / tile));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * round, (uv.getY(i) * h) / tile);
  if (faceted) {
    const f = g.toNonIndexed();
    g.dispose();
    f.computeVertexNormals();
    g = f;
  }
  return g;
}
/** A flat shape standing up, `deep` thick towards +z, its picture in metres. */
function plate(s: THREE.Shape, deep: number, tile: number): THREE.BufferGeometry {
  const g = deep ? new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 10 }) : new THREE.ShapeGeometry(s, 12);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  return g;
}
/** The outline of an arch `w` wide whose legs stand `leg` high, with its foot at y. */
function archPath<T extends THREE.Path>(p: T, x: number, y: number, w: number, leg: number): T {
  p.moveTo(x - w / 2, y);
  p.lineTo(x + w / 2, y);
  p.lineTo(x + w / 2, y + leg);
  p.absarc(x, y + leg, w / 2, 0, PI, false);
  p.lineTo(x - w / 2, y);
  return p;
}

interface Looks {
  stone: THREE.Material;
  brick: THREE.Material;
  glass: THREE.Material;
  plain: THREE.Material;
  iron: THREE.Material;
  pickets: THREE.Material;
  bulb: THREE.Material;
}

/** A ring in slices: solid for the feet to `y1`, or a wall. */
function solidRing(b: DistrictBuilder, ring: readonly Pt[], y0: number, y1: number, wall: boolean, step = 0.6): void {
  const [lo, hi] = [Math.min(...ring.map((q) => q[1])), Math.max(...ring.map((q) => q[1]))];
  const n = Math.max(1, Math.ceil((hi - lo) / step));
  const d = (hi - lo) / n;
  for (let i = 0; i < n; i++) for (const [x0, x1] of spans(ring, lo + (i + 0.5) * d)) if (x1 - x0 > 0.05) b.collider(x0, x1, lo + i * d, lo + (i + 1) * d, y0, y1, wall);
}
/** A rectangle turned to `yaw`, round (x, z): `u` along, `v` the way it looks. */
const turned = (x: number, z: number, yaw: number, u0: number, u1: number, v0: number, v1: number): Pt[] =>
  ([[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as const).map(([u, v]) => [x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw)]);

// ---- the pedestal ------------------------------------------------------------------------------------------------------------------------

/** What the statue stands on, `top` high: battered courses, a row of shields, a loggia of dark openings in each face, the cornice. It faces the crossing. */
function pedestal(b: DistrictBuilder, k: Kit, m: Looks, y0: number, top: number): void {
  const [granite, dark] = [0xb5afa3, 0x918b80];
  const tier = (color: number, foot: number, head: number, y: number, h: number): void => k.add(drumShape(head * Math.SQRT1_2, foot * Math.SQRT1_2, h, 4, 4, true).rotateY(PI / 4), m.stone, color, 0, y + h / 2, 0);
  k.at(STATUE.x, y0, STATUE.z, PI / 4, () => {
    tier(granite, 12, 11.3, 0, 2.9);
    tier(dark, 11.5, 11.5, 2.9, 0.35);
    tier(granite, 10.7, 9.8, 3.25, 2.9);
    tier(dark, 10.3, 10.3, 6.15, 0.45);
    // the shaft: four corner piers round a dark heart, two pillars in each opening
    k.box(m.plain, 0x3d3a35, 0, 9.9, 0, 6.9, 6.6, 6.9);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(blockShape(2.1, 6.6, 2.1, 4), m.stone, granite, sx * 3.1, 9.9, sz * 3.1);
    for (let f = 0; f < 4; f++) k.at(0, 0, 0, (f * PI) / 2, () => {
      for (let i = -4; i <= 4; i++) k.cyl(m.plain, 0xa39d91, i * 1.15, 5.75, 5.02, 0.36, 0.36, 0.14, 12, 0, PI / 2);
      for (const u of [-0.72, 0.72]) k.add(blockShape(0.62, 5.6, 0.5, 4), m.stone, granite, u, 9.4, 3.72);
      k.add(blockShape(4.2, 0.95, 0.9, 4), m.stone, granite, 0, 12.72, 3.62);
      k.add(blockShape(4.2, 0.6, 0.9, 4), m.stone, dark, 0, 6.9, 3.62);
    });
    tier(dark, 8.9, 8.9, 13.2, 0.5);
    tier(granite, 8.4, 8.4, 13.7, 1);
    tier(dark, 9.7, 9.9, 14.7, 0.6);
    tier(granite, 8.8, 8.5, 15.3, top - 15.3);
  });
  solidRing(b, turned(STATUE.x, STATUE.z, PI / 4, -6, 6, -6, 6), y0, y0 + top, true, 0.4);
}

// ---- the lawn ----------------------------------------------------------------------------------------------------------------------------

/** A picture laid flat on the corner's ground. */
function lay(b: DistrictBuilder, ring: readonly Pt[], y: number, m: THREE.Material, tile: number): void {
  const mesh = new THREE.Mesh(flat(ring, y, tile), m);
  mesh.receiveShadow = true;
  b.add(mesh);
}

function lawn(b: DistrictBuilder, k: Kit, m: Looks, y0: number): void {
  const grass = canvasTexture(b, 512, 512, (c) => turf(c, b.rand));
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
  lay(b, LAWN, y0 + 0.14, b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ map: grass, roughness: 0.98, emissive: 0x2a4a20, emissiveIntensity: 0 })), 0, 0.3), 5);
  const H = 0.55;
  const F = 1.02;
  LAWN.forEach((p, i) => {
    const q = LAWN[(i + 1) % LAWN.length];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const yaw = Math.atan2(-(q[1] - p[1]), q[0] - p[0]);
    const parts: Pt[] = i === GATE.side - 1 ? [[0, long - GATE.to], [long - GATE.from, long]] : [[0, long]];
    k.at(p[0], y0, p[1], yaw, () => {
      for (const [a, c] of parts) {
        const run = c - a;
        k.add(blockShape(run + 0.36, H, 0.36, 4), m.stone, 0xc9c6bf, (a + c) / 2, H / 2, 0);
        k.box(m.plain, 0xd6d3cb, (a + c) / 2, H + 0.04, 0, run + 0.46, 0.08, 0.46);
        const fence = new THREE.PlaneGeometry(run, F);
        const uv = fence.attributes.uv;
        for (let n = 0; n < uv.count; n++) uv.setX(n, (uv.getX(n) * run) / 2);
        k.add(fence, m.pickets, 0xffffff, (a + c) / 2, H + 0.08 + F / 2, 0);
        const posts = Math.max(1, Math.round(run / 2.6));
        for (let n = 0; n <= posts; n++) k.box(m.iron, 0x1b1c1f, a + (run * n) / posts, H + 0.62, 0, 0.09, 1.16, 0.09);
      }
    });
    for (const [a, c] of parts) {
      const n = Math.max(1, Math.ceil((c - a) / 0.55));
      for (let j = 0; j <= n; j++) {
        const t = (a + ((c - a) * j) / n) / long;
        const [x, z] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        b.collider(x - 0.25, x + 0.25, z - 0.25, z + 0.25, y0, y0 + H + F, true);
      }
    }
  });

  // the hedge in its own bed outside the wall, along the curve between the two flags
  const curve: readonly Pt[] = [[-78.5, 1534.3], [-70.2, 1532.1], [-64.1, 1527.7], [-59.7, 1521.5], [-57.9, 1515.6]];
  let seed = 5;
  for (let i = 0; i + 1 < curve.length; i++) {
    const [p, q] = [curve[i], curve[i + 1]];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ux, uz] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
    k.at(p[0] - uz * 0.95, y0, p[1] + ux * 0.95, Math.atan2(-uz, ux), () => {
      k.box(m.plain, 0x4a3a2a, long / 2, 0.16, 0, long + 0.4, 0.32, 1.1);
      k.add(blockShape(long + 0.7, 0.36, 0.16, 4), m.stone, 0xc9c6bf, long / 2, 0.18, 0.62);
    });
    const n = Math.round(long / 1.05);
    for (let j = 0; j < n; j++) {
      const s = ((j + 0.5) * long) / n;
      bush(k, p[0] + ux * s - uz * 0.95, p[1] + uz * s + ux * 0.95, 0.46, seed++, undefined, y0 + 0.28);
    }
    solidRing(b, [p, q, [q[0] - uz * 1.62, q[1] + ux * 1.62], [p[0] - uz * 1.62, p[1] + ux * 1.62]], y0, y0 + 0.8, true, 0.4);
  }

  // floodlights in the corners of the grass
  for (const [x, z] of [[-92.6, 1532.8], [-92.8, 1518.6], [-60.2, 1505.4], [-68.6, 1494.4], [-69.6, 1530.4]] as const) {
    k.box(m.iron, 0x2a2c30, x, y0 + 0.36, z, 0.8, 0.44, 0.8);
    k.box(m.bulb, 0xfff4dc, x, y0 + 0.6, z, 0.6, 0.04, 0.6);
  }
}

/** A flag that moves: a cloth of a few folds, hung from its pole at (x, z). */
function flags(b: DistrictBuilder, k: Kit, m: Looks, y0: number): void {
  const map = canvasTexture(b, 512, 270, stars);
  const cloth = b.res.material(new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.85, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.04 }));
  b.nightGlow(cloth, 0.04, 0.34);
  const time = { value: 0 };
  cloth.onBeforeCompile = (s) => {
    s.uniforms.uWind = time;
    s.vertexShader = `uniform float uWind;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      // (measured on the cloth: the loader bakes both flags into one mesh, in the world's numbers)
      transformed.z += uv.x * (sin(uv.x * 7.8 - uWind * 3.4) * 0.34 + sin(uv.x * 14.3 + uv.y * 2.4 - uWind * 5.2) * 0.12);
      transformed.y -= uv.x * uv.x * (0.7 + 0.16 * sin(uWind * 0.7));`,
    );
  };
  cloth.customProgramCacheKey = () => 'nyny-flag';
  b.every((_dt, t) => {
    time.value = t % 3600;
  });
  const HIGH = 17.5;
  for (const [i, [x, z]] of ([[-79.6, 1535.3], [-56.9, 1512.2]] as const).entries()) {
    k.add(blockShape(1.7, 1.05, 1.7, 4), m.stone, 0xb8b4ab, x, y0 + 0.52, z, i ? 0 : 0);
    k.box(m.plain, 0xd2cec5, x, y0 + 1.1, z, 1.9, 0.12, 1.9);
    k.cyl(m.iron, 0xc4c8cc, x, y0 + 1.16 + HIGH / 2, z, 0.055, 0.12, HIGH, 10);
    k.add(new THREE.SphereGeometry(0.2, 10, 8), m.bulb, 0xe8c050, x, y0 + 1.3 + HIGH, z);
    const g = new THREE.PlaneGeometry(4.6, 2.45, 14, 4).translate(2.3, 0, 0);
    const flag = new THREE.Mesh(g, cloth);
    flag.position.set(x + 0.08, y0 + HIGH - 0.5, z);
    flag.rotation.y = -0.35;
    flag.castShadow = true;
    b.add(flag);
    b.collider(x - 0.85, x + 0.85, z - 0.85, z + 0.85, y0, y0 + 1.16, false);
    b.collider(x - 0.1, x + 0.1, z - 0.1, z + 0.1, y0 + 1.16, y0 + HIGH, true);
  }
}

// ---- the hall ----------------------------------------------------------------------------------------------------------------------------

const CREAM = 0xf0e6d0;
const COPPER = 0x4f9c92;

function hall(b: DistrictBuilder, k: Kit, m: Looks, y0: number): void {
  const half = HALL.long / 2;
  const T = 5.6; // a tower's side
  const inner = half - T;
  const bays = 4;
  const w = (inner * 2) / bays;
  k.at(HALL.x, y0, HALL.z, HALL.yaw, () => {
    // the stone storey: a wall with an arch cut in it for each bay, the panes set back in them
    const wall = new THREE.Shape([[-inner, 0], [inner, 0], [inner, 10.2], [-inner, 10.2]].map(([x, y]) => new THREE.Vector2(x, y)));
    for (let i = 0; i < bays; i++) wall.holes.push(archPath(new THREE.Path(), -inner + (i + 0.5) * w, 0.7, 3.9, 5.5));
    k.add(plate(wall, 0.9, 4), m.stone, CREAM, 0, 0, 0.3);
    for (let i = 0; i < bays; i++) {
      const u = -inner + (i + 0.5) * w;
      const g = new THREE.PlaneGeometry(4.1, 7.8);
      k.add(g, m.glass, 0xffffff, u, 4.4, 0.42);
      // the arch's own moulding and its keystone
      const ring = archPath(new THREE.Shape(), u, 0.7, 5, 5.5);
      ring.holes.push(archPath(new THREE.Path(), u, 0.7, 3.9, 5.5));
      k.add(plate(ring, 0.22, 4), m.stone, 0xe2d6bc, 0, 0, 1.2);
      k.add(blockShape(0.8, 1.5, 0.5, 4), m.stone, CREAM, u, 8.6, 1.4);
      k.box(m.plain, 0x8f8a80, u, 0.35, 1.2, 4.6, 0.7, 0.5);
      if (i) for (const [y, h] of [[0.6, 1.2], [4.6, 6.4], [8.3, 0.7]] as const) k.add(blockShape(h > 2 ? 1 : 1.35, h, 0.34, 4), m.stone, 0xe6dbc3, u - w / 2, y + (h > 2 ? 0 : 0), 1.34);
    }
    k.add(blockShape(inner * 2, 0.7, 1.7, 4), m.stone, CREAM, 0, 10.5, 0.75);
    k.add(blockShape(inner * 2, 0.3, 2, 4), m.stone, 0xe2d6bc, 0, 11, 0.8);

    // the brick gables over it, each with its own roof running back over the casino
    for (let i = 0; i < bays; i++) {
      const u = -inner + (i + 0.5) * w;
      const [eave, peak] = [14.4, 18.4];
      const face = new THREE.Shape([[-w / 2, 11.1], [w / 2, 11.1], [w / 2, eave], [0, peak], [-w / 2, eave]].map(([x, y]) => new THREE.Vector2(u + x, y)));
      face.holes.push(archPath(new THREE.Path(), u, 11.9, 3.5, 1.7));
      k.add(plate(face, 0.5, 2.6), m.brick, 0xffffff, 0, 0, 0.5);
      k.add(new THREE.PlaneGeometry(3.7, 3.8), m.glass, 0xffffff, u, 13.6, 0.6);
      const ring = archPath(new THREE.Shape(), u, 11.6, 4.5, 2);
      ring.holes.push(archPath(new THREE.Path(), u, 11.9, 3.5, 1.7));
      k.add(plate(ring, 0.18, 4), m.stone, CREAM, 0, 0, 1);
      const slope = Math.atan2(peak - eave, w / 2);
      const side = Math.hypot(peak - eave, w / 2) + 0.35;
      for (const s of [-1, 1]) {
        const [cu, cy] = [u + (s * w) / 4, (eave + peak) / 2];
        k.add(blockShape(side, 0.42, 0.9, 4), m.stone, CREAM, cu, cy + 0.16, 0.85, 0, 0, -s * slope);
        k.add(blockShape(side, 0.2, 12, 4), m.plain, 0x4b5057, cu, cy + 0.02, -5.5, 0, 0, -s * slope);
      }
      k.add(new THREE.SphereGeometry(0.34, 10, 8), m.stone, CREAM, u, peak + 0.7, 0.9);
      if (i) k.add(blockShape(0.9, 3.4, 0.7, 4), m.stone, CREAM, u - w / 2, 12.8, 0.95);
    }

    // a tower at each end: stone below, brick in bands above, a round window, the green dome with eight sides
    for (const s of [-1, 1]) k.at(s * (half - T / 2), 0, 0.6, 0, () => {
      k.add(blockShape(T, 11, T, 4), m.stone, CREAM, 0, 5.5, 0);
      const arch = archPath(new THREE.Shape(), 0, 0.5, 2.9, 4.6);
      arch.holes.push(archPath(new THREE.Path(), 0, 0.5, 2, 4.6));
      k.add(plate(arch, 0.3, 4), m.stone, 0xe2d6bc, 0, 0, T / 2);
      k.add(new THREE.PlaneGeometry(2.1, 5.6), m.glass, 0xffffff, 0, 3.3, T / 2 + 0.05);
      k.add(blockShape(T + 0.7, 0.7, T + 0.7, 4), m.stone, CREAM, 0, 11.2, 0);
      k.add(blockShape(T - 0.3, 7.4, T - 0.3, 2.6), m.brick, 0xffffff, 0, 15.2, 0);
      for (const y of [12.6, 14.1, 17.9]) k.add(blockShape(T - 0.16, 0.42, T - 0.16, 4), m.stone, CREAM, 0, y, 0);
      for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) k.add(blockShape(0.8, 7.4, 0.8, 4), m.stone, CREAM, cx * (T / 2 - 0.4), 15.2, cz * (T / 2 - 0.4));
      for (let f = 0; f < 4; f++) k.at(0, 16.1, 0, (f * PI) / 2, () => {
        k.add(new THREE.RingGeometry(0.75, 1.2, 20), m.stone, CREAM, 0, 0, T / 2 - 0.05);
        k.add(new THREE.CircleGeometry(0.76, 20), m.plain, 0x2c3036, 0, 0, T / 2 - 0.07);
      });
      k.add(blockShape(T + 0.5, 0.55, T + 0.5, 4), m.stone, CREAM, 0, 19.2, 0);
      k.add(blockShape(T + 1, 0.35, T + 1, 4), m.stone, 0xe2d6bc, 0, 19.65, 0);
      k.add(drumShape(2.75, 2.85, 1.5, 8, 4, true), m.stone, CREAM, 0, 20.55, 0, PI / 8);
      const steps = [[3.15, 0], [2.95, 0.9], [2.45, 2], [1.7, 2.9], [0.7, 3.5]] as const;
      for (let i = 0; i + 1 < steps.length; i++) {
        const [[r0, a], [r1, c]] = [steps[i], steps[i + 1]];
        k.add(drumShape(r1, r0, c - a, 8, 4, true), m.plain, COPPER, 0, 21.3 + (a + c) / 2, 0, PI / 8);
      }
      k.cyl(m.plain, COPPER, 0, 25.3, 0, 0.42, 0.6, 1, 8);
      k.add(new THREE.ConeGeometry(0.3, 1.5, 8), m.plain, 0xd8b044, 0, 26.5, 0);
    });
  });
  solidRing(b, turned(HALL.x, HALL.z, HALL.yaw, -inner, inner, -0.4, 1.3), y0, y0 + 11, true, 0.5);
  for (const s of [-1, 1]) solidRing(b, turned(HALL.x, HALL.z, HALL.yaw, s > 0 ? inner : -half, s > 0 ? half : -inner, -0.4, 0.6 + T / 2), y0, y0 + 19, true, 0.5);
  for (const u of [-9, 9]) {
    const [x, z] = [HALL.x + u * Math.cos(HALL.yaw) + 5 * Math.sin(HALL.yaw), HALL.z - u * Math.sin(HALL.yaw) + 5 * Math.cos(HALL.yaw)];
    b.light(0xffb868, 24, 22, x, y0 + 3.4, z, 0);
  }
}

// ---- the tomb ----------------------------------------------------------------------------------------------------------------------------

function tomb(b: DistrictBuilder, k: Kit, m: Looks, y0: number): void {
  const { x0, x1, z0, z1 } = TERRACE;
  const white = 0xf6f1e4;
  const shade = 0xe0d9c8;
  const top = y0 + DECK_TOP;
  const [cx, cz, wide, deep] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
  // the terrace, level with the footbridge
  k.add(blockShape(wide, DECK_TOP - 0.02, deep, 4), m.stone, white, cx, y0 + (DECK_TOP - 0.02) / 2, cz);
  for (const y of [0.4, DECK_TOP - 0.75]) k.add(blockShape(wide + 0.3, 0.34, deep + 0.3, 4), m.stone, shade, cx, y0 + y, cz);
  // Blind arches along the sides that are seen
  for (const [yaw, x, z, long] of [[PI / 2, x1, cz, deep], [-PI / 2, x0, cz, deep], [0, cx, z1, wide]] as const) k.at(x, y0, z, yaw, () => {
    const n = Math.round(long / 4.4);
    for (let i = 0; i < n; i++) {
      const u = -long / 2 + ((i + 0.5) * long) / n;
      const ring = archPath(new THREE.Shape(), u, 0.6, 2.7, 2.7);
      ring.holes.push(archPath(new THREE.Path(), u, 0.6, 2.1, 2.7));
      k.add(plate(ring, 0.16, 4), m.stone, shade, 0, 0, 0);
      k.add(plate(archPath(new THREE.Shape(), u, 0.6, 2.1, 2.7), 0, 4), m.stone, 0xcfc6b2, 0, 0, 0.03);
    }
  });
  solidRing(b, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, top, false, deep / 2);
  // blue rails, open where the deck comes in (x -121.2 to -115.4)
  const rail = (ax: number, az: number, qx: number, qz: number): void => {
    const long = Math.hypot(qx - ax, qz - az);
    k.at(ax, top, az, Math.atan2(-(qz - az), qx - ax), () => {
      for (const y of [0.18, 0.56, 1.02]) k.box(m.iron, 0x2f6f9a, long / 2, y, 0, long, 0.06, 0.06);
      const n = Math.max(1, Math.round(long / 1.5));
      for (let i = 0; i <= n; i++) k.box(m.iron, 0x2f6f9a, (i * long) / n, 0.53, 0, 0.07, 1.06, 0.07);
    });
    b.collider(Math.min(ax, qx) - 0.1, Math.max(ax, qx) + 0.1, Math.min(az, qz) - 0.1, Math.max(az, qz) + 0.1, top, top + 1.05, true);
  };
  rail(x0 + 0.15, z0 + 0.5, x0 + 0.15, z1 - 0.15);
  rail(x1 - 0.15, z0 + 0.5, x1 - 0.15, z1 - 0.15);
  rail(x0 + 0.15, z1 - 0.15, -121.6, z1 - 0.15);
  rail(-115.1, z1 - 0.15, x1 - 0.15, z1 - 0.15);

  k.at(TOMB.x, top, TOMB.z, 0, () => {
    const R = TOMB.r;
    const drum = (r0: number, r1: number, y: number, h: number, color = white, sides = 40): void => k.add(drumShape(r1, r0, h, sides, 4), m.stone, color, 0, y + h / 2, 0);
    drum(R, R, 0, 1.1, shade);
    drum(R - 0.25, R - 0.25, 1.1, 4.6);
    for (const y of [2.6, 4.1]) drum(R - 0.12, R - 0.12, y, 0.22, shade);
    drum(R + 0.15, R + 0.3, 5.7, 0.55, shade);
    drum(R - 0.6, R - 0.7, 6.25, 1.1);
    // the ring of columns round a smaller drum
    drum(4.7, 4.7, 7.35, 6.4, 0xd9d1be);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * PI * 2;
      k.at(Math.sin(a) * 6.1, 7.35, Math.cos(a) * 6.1, a, () => {
        k.box(m.plain, shade, 0, 0.16, 0, 1.1, 0.32, 1.1);
        k.add(drumShape(0.38, 0.46, 5.3, 12, 4), m.stone, white, 0, 2.95, 0);
        k.box(m.plain, shade, 0, 5.75, 0, 1.05, 0.3, 1.05);
      });
    }
    drum(6.9, 6.9, 13.25, 0.9);
    drum(7.15, 7.3, 14.15, 0.45, shade);
    drum(5.9, 5.9, 14.6, 1.1);
    // the stepped cone
    for (let i = 0; i < 7; i++) drum(5.5 - i * 0.62, 5.35 - i * 0.62, 15.7 + i * 0.72, 0.72, i % 2 ? white : shade, 32);
    drum(1.3, 1.1, 20.74, 0.5, shade, 20);
    k.add(new THREE.SphereGeometry(0.75, 14, 10), m.stone, white, 0, 21.8, 0);
    k.add(new THREE.ConeGeometry(0.22, 1.5, 8), m.plain, 0xd8b044, 0, 23.1, 0);
    // a pier each side of the sign
    for (const a of [0.4, -0.4]) k.at(Math.sin(a) * (R + 0.05), 0, Math.cos(a) * (R + 0.05), a, () => {
      k.add(blockShape(1.1, 5.5, 0.9, 4), m.stone, white, 0, 2.75, 0.1);
      k.add(blockShape(1.4, 0.5, 1.2, 4), m.stone, shade, 0, 5.98, 0.1);
    });
  });
  board(b, 5.4, 3.5, TOMB.x, top + 3, TOMB.z + TOMB.r + 0.16, 0, 90, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#1c1036');
    g.addColorStop(1, '#0a1a44');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,196,80,0.5)';
    for (let i = 0; i < 26; i++) c.fillRect((i * w) / 26, h - (0.1 + ((i * 37) % 23) / 60) * h, w / 26 - 2, h);
    c.strokeStyle = '#ffcf5a';
    c.lineWidth = 9;
    c.strokeRect(6, 6, w - 12, h - 12);
    words(c, 'NEW YORK', w / 2, h * 0.27, w * 0.88, h * 0.3, 'bold #px "Times New Roman", serif', '#ffe9b0');
    words(c, 'NEW YORK', w / 2, h * 0.55, w * 0.88, h * 0.3, 'bold #px "Times New Roman", serif', '#ffe9b0');
    words(c, 'LAS VEGAS HOTEL & CASINO', w / 2, h * 0.8, w * 0.84, h * 0.11, 'bold #px Arial, sans-serif', '#ffffff');
  }, 0.42);
  k.box(m.iron, 0x202226, TOMB.x, top + 3, TOMB.z + TOMB.r - 0.02, 5.7, 3.8, 0.3);
  const ring: Pt[] = Array.from({ length: 20 }, (_, i) => [TOMB.x + Math.sin((i / 20) * PI * 2) * (TOMB.r + 0.1), TOMB.z + Math.cos((i / 20) * PI * 2) * (TOMB.r + 0.1)]);
  solidRing(b, ring, top, top + 16, true, 0.5);
  b.light(0xfff0d0, 9, 24, TOMB.x, top + 4.6, z1 - 0.8, 0);
}

// ---- the plaza round it all ---------------------------------------------------------------------------------------------------------------

function plaza(b: DistrictBuilder, k: Kit, m: Looks, y0: number): void {
  const map = canvasTexture(b, 512, 512, (c) => cobbles(c, b.rand));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const floor = b.res.material(new THREE.MeshStandardMaterial({ map, roughness: 0.9 }));
  // to the sidewalk along Tropicana and the turn lane at the corner, no further: cars drove over it
  lay(b, [[-78, 1331], [-58, 1331], [-58, 1503], [-60, 1503], [-60, 1536.2], [-64, 1538.4], [-130, 1539], [-130, 1503], [-78, 1503]], y0 + 0.035, floor, 2.6);

  const trees = new Foliage();
  // olives: at the curb, in the walk before the hall, and by the terrace
  const olives = [[-87.6, 1537.2, 5.6], [-67.6, 1535.4, 5.2], [-55.2, 1522.6, 5.4], [-54.6, 1503.4, 5], [-99.4, 1519.6, 5.8], [-103.6, 1524.6, 5.2], [-90.2, 1509.2, 4.4], [-76.6, 1495.2, 4.4], [-69.4, 1489.8, 4.2]] as const;
  olives.forEach(([x, z, h], i) => {
    trees.broadleaf(x, y0 + 0.1, z, h, i + 3);
    k.box(m.iron, 0x2a2c2f, x, y0 + 0.055, z, 1.5, 0.03, 1.5);
    b.collider(x - 0.16, x + 0.16, z - 0.16, z + 0.16, y0, y0 + 2.4, true);
  });
  const leaves = trees.mesh(foliageMaterial(b));
  if (leaves) {
    leaves.castShadow = true;
    b.add(leaves);
  }
  // black posts with two globes and a pair of banners
  for (const [i, [x, z]] of ([[-97.4, 1527.4], [-97.2, 1536.2], [-73.4, 1537.4], [-55.4, 1528.6], [-53.4, 1512.6], [-64.6, 1488.4]] as const).entries()) {
    k.cyl(m.iron, 0x17181b, x, y0 + 0.35, z, 0.16, 0.24, 0.7, 10);
    k.cyl(m.iron, 0x17181b, x, y0 + 2.5, z, 0.06, 0.09, 4.4, 8);
    k.box(m.iron, 0x17181b, x, y0 + 4.5, z, 1.1, 0.06, 0.06);
    for (const s of [-1, 1]) {
      k.add(new THREE.SphereGeometry(0.2, 12, 9), m.bulb, 0xfff0d0, x + s * 0.55, y0 + 4.76, z);
      k.box(m.plain, i % 2 ? 0x1d3f7a : 0xa3262c, x + s * 0.42, y0 + 3.5, z, 0.62, 1.5, 0.03);
      k.box(m.plain, 0xf4efe2, x + s * 0.42, y0 + 3.86, z, 0.5, 0.1, 0.04);
      k.box(m.plain, 0xf4efe2, x + s * 0.42, y0 + 3.2, z, 0.5, 0.06, 0.04);
    }
    b.collider(x - 0.12, x + 0.12, z - 0.12, z + 0.12, y0, y0 + 4.6, true);
  }
  // long low benches of tinted concrete, as along the bridge walk
  for (const [x, z, yaw] of [[-101.6, 1514.4, HALL.yaw], [-82.2, 1537.9, PI], [-55.6, 1518.4, -PI / 2 - 0.2]] as const) {
    k.at(x, y0, z, yaw, () => {
      k.add(blockShape(3.4, 0.46, 0.72, 4), m.stone, 0xc99468, 0, 0.23, 0);
      k.box(m.plain, 0xd29f74, 0, 0.47, 0, 3.5, 0.05, 0.8);
    });
    solidRing(b, turned(x, z, yaw, -1.7, 1.7, -0.36, 0.36), y0, y0 + 0.49, false, 0.3);
    for (const u of [-1, 1]) b.seat({ kind: 'bench', x: x + Math.cos(yaw) * u, y: y0, z: z - Math.sin(yaw) * u, h: 0.49, yaw });
  }
  // people who came for the picture
  const look = (x: number, z: number): number => Math.atan2(STATUE.x - x, STATUE.z - z);
  standers(b, 'liberty', ([[-56.2, 1525.4], [-62.8, 1532.6], [-96.2, 1522.4], [-54.8, 1508.4]] as const).map(([x, z], i) => ({ x, y: y0 + 0.05, z, yaw: look(x, z), pose: i % 2 ? 'phone' : 'photo' }) as const));
  const round: [number, number][] = [[-96.4, 1531], [-95.8, 1537.6], [-78, 1537.9], [-62.6, 1534.2], [-55.8, 1526.6], [-52.6, 1515], [-53.8, 1505]];
  b.crowd.tourists.push({ pts: round, prop: 'camera', y: y0 + 0.05 }, { pts: [...round].reverse(), prop: 'bag', y: y0 + 0.05 });
  b.pickup(-63.4, y0 + 0.5, 1498.6, 4, 'Kept off the grass by everyone else', true);
  b.pickup(TERRACE.x0 + 1.1, y0 + DECK_TOP + 0.4, TERRACE.z1 - 1.2, 3, 'Left on the general’s terrace', true);
}

export function* nynyCorner(b: DistrictBuilder, y0: number, plinth: number): Generator<string, void, void> {
  const tile = (paint: (c: Ctx, r: () => number) => void): THREE.CanvasTexture => {
    const t = canvasTexture(b, 512, 512, (c) => paint(c, b.rand));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const std = (p: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, ...p }));
  const [day, night] = [false, true].map((n) => canvasTexture(b, 256, 512, (c) => panes(c, n)));
  const m: Looks = {
    stone: floodlit(b, std({ map: tile(stones), roughness: 0.86 }), 0.34),
    brick: floodlit(b, std({ map: tile(bricks), roughness: 0.9 }), 0.36),
    plain: floodlit(b, std({ roughness: 0.8 }), 0.26),
    iron: std({ roughness: 0.45, metalness: 0.5 }),
    glass: b.nightGlow(std({ map: day, emissiveMap: night, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.35 }), 0, 0.5),
    pickets: std({ map: canvasTexture(b, 256, 128, pickets), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 }),
    bulb: glowing(b, 0xffffff, 0xffffff, 0.55, 0.1),
  };
  (m.pickets as THREE.MeshStandardMaterial).map!.wrapS = THREE.RepeatWrapping;
  throughHaze(m.bulb);
  yield 'corner looks';
  const k = new Kit();
  pedestal(b, k, m, y0, plinth);
  lawn(b, k, m, y0);
  flags(b, k, m, y0);
  yield 'lawn';
  hall(b, k, m, y0);
  yield 'hall';
  tomb(b, k, m, y0);
  yield 'tomb';
  plaza(b, k, m, y0);
  yield 'plaza';
  for (const mesh of k.flush(b.root)) {
    mesh.castShadow = mesh.material !== m.glass && mesh.material !== m.bulb;
    mesh.receiveShadow = true;
  }
  yield 'corner';
}
