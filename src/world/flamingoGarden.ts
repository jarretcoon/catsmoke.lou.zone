import * as THREE from 'three';
import type { WorldBuilder } from './builder';
import { ducks, flock, koi, statue } from './flamingoBirds';
import { RED_ROCK, boulder, bush, edging, falls, flagMat, flat, inRing, lawnMat, palms, ponds, ribbon, seenFrom, stoneMat, toRing, type Pt } from './gardenKit';
import { GUEST_SHIRTS, Kit, buildPeople, glowMat, vcMat, type Person } from './interiorKit';
import { bench, planter } from './props';
import { canvasTex, fitText } from './themedKit';
import { rng } from './textures';
import { SignSheet } from './walkinKit';

/*
 * The Flamingo's wildlife habitat, behind the towers: the pond with its island of flamingos, the little falls on the island, the big falls with the hotel's
 * name on the rock, two wooden bridges, the round fountain of pink flamingos. World numbers (the true-size map); the ponds, the fountain and the round
 * restaurant are the map's own outlines (© OpenStreetMap contributors, ODbL; data/osm/NOTICE.md). Lou is kept out of the water by the map (realMap/water.ts);
 * the two bridges are in scripts/real-map-draw.mjs too, so they are dry.
 */

const POND: readonly Pt[] = [
  [116, -185.9], [117.3, -185.2], [118.4, -185.1], [120.2, -185.7], [122.1, -185], [123.5, -183.1], [126.8, -182.3], [129.9, -182.9], [133.2, -185.1], [134, -187.7],
  [132.6, -190.1], [130.2, -191.7], [128.8, -192.2], [125.7, -191.7], [123.7, -191.8], [122.9, -192.8], [120.8, -195.5], [118.1, -196], [115.2, -196.8], [114.6, -199.2],
  [113.7, -200.2], [113.5, -202], [112.1, -203.6], [110, -204.4], [107.3, -204.9], [106.1, -207], [106.1, -210.2], [107.2, -212.6], [111.2, -211.3], [116.8, -210.8],
  [122.6, -211.7], [126.1, -213], [127.8, -211.8], [129.3, -211.5], [131.4, -209.7], [134.3, -206.9], [138, -205], [138.9, -204.8], [138.6, -201.2], [137.2, -199.6],
  [137.8, -197.4], [139.1, -193.9], [138.4, -189.9], [137.4, -186.5], [135.9, -184.1], [132, -180.7], [130.3, -179.6], [126.5, -179], [123.6, -180], [122, -181.1],
  [119.6, -181.7], [117.8, -182.2], [117.1, -182.6], [115.1, -182.3], [113.1, -181], [111.8, -179], [111.8, -177.2], [111.9, -174.9], [110.8, -174.5], [110.1, -174.7],
  [108.4, -176.9], [107, -178.5], [106.4, -180.7], [106.3, -182.4], [107.5, -185], [108.9, -186.1], [114.2, -186.1],
];
const ISLAND: readonly Pt[] = [
  [118.8, -207.4], [117.1, -204.4], [117.3, -201.7], [118.2, -199.2], [121.7, -197.2], [129.2, -193.7], [132.1, -194.1], [133.6, -195.9], [133.9, -197.9], [133, -201.1],
  [131, -204.6], [127.1, -207.6], [123.8, -208.8], [120.9, -208.7],
];
const FALLS_POND: readonly Pt[] = [
  [142.5, -204.3], [146.3, -205.2], [150.2, -207.3], [153, -210.7], [154.6, -214.4], [157.2, -214.6], [158.6, -213.3], [161, -212.2], [163, -211.7], [160.5, -207.5],
  [155.2, -205.9], [151.3, -204.4], [146.7, -202.3], [142.7, -201.8],
];
const FOUNTAIN = { x: 150.65, z: -165.3, r: 3.4 };
/** The island's own shallow pool, under its falls. */
const POOL = { x: 126.6, z: -203.2, rx: 3, rz: 1.9 };
/** The round restaurant over the pond: three drums, centre and radius. */
const DRUMS = [[118.5, -223.4, 10.95], [142, -217.2, 12.55], [165.2, -223.9, 10.95]] as const;
/** The wooden bridges: from one bank to the other (north to south), and how high their middles are. */
export const BRIDGES = [
  { x: 108.2, z0: -213.7, z1: -203.3, half: 1.5, rise: 0.5 },
  { x: 120, z0: -187, z1: -180.3, half: 1.5, rise: 0.34 },
] as const;

/** Where the paths go: the passage from the Promenade, over the bridges, round the pond, to the fountain, the casino and the pools. */
const PATHS: readonly { points: readonly Pt[]; w: number }[] = [
  { points: [[105.7, -228.1], [105.7, -219], [106.6, -215.6], [108.2, -213.2]], w: 3 },
  { points: [[108.2, -203.9], [109, -199.4], [112.6, -194.6], [117.4, -191], [120, -186.6]], w: 2.8 },
  { points: [[117.4, -191], [121.6, -189.2], [126.4, -187.4]], w: 2.8 },
  { points: [[120, -180.8], [120.4, -176.6], [122.6, -172.4]], w: 2.8 },
  { points: [[104.2, -169.9], [111, -170.6], [122.6, -172.4], [133, -170.4], [144, -166.6]], w: 3.6 },
  { points: [[150.6, -172], [148.4, -181], [143.4, -189], [142.4, -196.4], [146.2, -200], [152.6, -201.6], [159, -204.4], [163.6, -207.6]], w: 2.8 },
  { points: [[157, -165.4], [164, -166], [172, -167.4]], w: 3.2 },
];

const onBridge = (x: number, z: number): boolean => BRIDGES.some((g) => Math.abs(x - g.x) < g.half + 0.45 && z > g.z0 - 0.5 && z < g.z1 + 0.5);
const nearPath = (x: number, z: number, more: number): boolean =>
  PATHS.some((p) => p.points.some((a, i) => {
    if (!i) return false;
    const [bx, bz] = p.points[i - 1];
    const [dx, dz] = [a[0] - bx, a[1] - bz];
    const t = Math.max(0, Math.min(1, ((x - bx) * dx + (z - bz) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(bx + dx * t - x, bz + dz * t - z) < p.w / 2 + more;
  }));

/** Ponds, lawns, paths and the stones along the water. */
export function gardenGround(b: WorldBuilder): void {
  const k = new Kit();
  k.add(flat(ISLAND, 0.05, 2.4), lawnMat(), 0xc2cba6);
  // the neck of land in front of the island, and the banks
  k.add(flat([[106, -204.6], [113, -203.4], [115, -197.2], [122.6, -193.6], [130.2, -192], [133.8, -187.6], [130, -183.4], [122.4, -185.4], [114.2, -186.4], [104.4, -186.6], [104.4, -204.6]], 0.012, 2.4), lawnMat(), 0xc2cba6);
  k.add(flat([[104.4, -181], [111.6, -174], [118, -181.6], [131, -179.4], [139.6, -187], [140, -203.4], [147, -201.6], [161, -207], [165, -212.6], [172, -209], [172, -150.9], [120.7, -150.9], [104.4, -167]], 0.008, 2.4), lawnMat(), 0xc2cba6);
  PATHS.forEach((p, i) => k.add(ribbon(p.points, p.w, 0.02 + i * 0.002, 3.2), flagMat(), 0xffffff));
  const ring = Array.from({ length: 28 }, (_, i): Pt => [FOUNTAIN.x + Math.cos((i / 28) * Math.PI * 2) * 8.2, FOUNTAIN.z + Math.sin((i / 28) * Math.PI * 2) * 7.6]);
  k.add(flat(ring, 0.036, 3.2), flagMat(), 0xffffff);
  // where people stand to look at the birds
  const look = Array.from({ length: 20 }, (_, i): Pt => [127.6 + Math.cos((i / 20) * Math.PI * 2) * 3.7, -187.6 + Math.sin((i / 20) * Math.PI * 2) * 3]);
  k.add(flat(look, 0.038, 3.2), flagMat(), 0xffffff);
  const clear = (x: number, z: number): boolean => onBridge(x, z) || z < -212.4 && x > 111;
  edging(b, k, POND, RED_ROCK, 5, [0.8, 1.5], clear);
  edging(b, k, ISLAND, RED_ROCK, 9, [0.7, 1.4], (x, z) => z < -206.8 || Math.hypot(x - 126, z + 194.9) < 1);
  edging(b, k, FALLS_POND, RED_ROCK, 13, [0.8, 1.5], (x, z) => z < -209.6 && x > 152.6);
  k.flush(b.root);
  ponds(b, [{ ring: POND, holes: [ISLAND] }, { ring: FALLS_POND, y: 0.032 }, { ring: Array.from({ length: 20 }, (_, i): Pt => [POOL.x + Math.cos((i / 20) * Math.PI * 2) * POOL.rx, POOL.z + Math.sin((i / 20) * Math.PI * 2) * POOL.rz]), y: 0.07 }], 0x2d4a40, 0.35);
}

/** Two waterfalls: the steps on the island, and the high one with the hotel's name on its rock. */
export function gardenFalls(b: WorldBuilder): void {
  const k = new Kit();
  const rock = (seed: number, x: number, y: number, z: number, w: number, h: number, d: number, c = seed): void => k.add(boulder(seed, w, h, d, w > 1.8), stoneMat(), RED_ROCK[c % RED_ROCK.length], x, y, z);
  // the island's: three low steps between boulders, with the back of the round restaurant behind them
  for (const [i, [x, y, z, w, h, d]] of ([
    [123, 0, -205.8, 2.4, 1.3, 2], [130, 0, -205, 2.2, 1.2, 1.9], [126.6, 0, -207.2, 4.4, 1.05, 1.7], [124.4, 0.7, -207.4, 2.4, 1.1, 1.5], [128.8, 0.6, -206.8, 2.2, 1.05, 1.4], [126.5, 0, -205.7, 2.4, 0.62, 1.2],
    [123.4, 0, -203.6, 1.1, 0.6, 0.9], [130, 0, -203, 1.2, 0.55, 1], [129, 0, -201.6, 0.9, 0.42, 0.8], [124.4, 0, -201.6, 1, 0.45, 0.8], [121.4, 0, -204.4, 1.5, 0.8, 1.2],
  ] as const).entries()) rock(40 + i, x, y, z, w, h, d);
  // the high one: a cliff in two halves with the water in the cleft
  for (const [i, [x, y, z, w, h, d]] of ([
    [152.9, 0, -212.8, 3, 3.5, 2.6], [153.3, 2.3, -213.6, 2.8, 2.3, 2.2], [155.3, 0, -215, 3.4, 4.9, 1.7], [158.4, 0, -215, 3.4, 4.7, 1.8], [161.4, 0, -213.9, 3, 4, 2.6], [162, 2.6, -214, 2.7, 1.9, 2.1],
    [163.9, 0, -212.6, 2.4, 2.4, 2.2], [156.9, 3.7, -215.4, 3, 1.5, 1.6], [150.6, 0, -210.6, 1.9, 1.5, 1.7], [165.4, 0, -211, 1.8, 1.3, 1.6], [157, 0, -212.9, 1.3, 0.75, 1], [159.3, 0, -212.2, 1, 0.5, 0.9],
  ] as const).entries()) rock(60 + i, x, y, z, w, h, d, i);
  k.flush(b.root);
  for (const [x0, x1, z0, z1, h] of [[121.8, 131.2, -208.4, -204.4, 1.4], [151.4, 163, -216, -212.4, 4.8], [162.6, 165, -213.8, -211.4, 2.2], [149.8, 151.5, -211.4, -209.8, 1.3]]) b.collider(x0, x1, z0, z1, 0, h, true);
  falls(b, [
    { x: 156.2, z: -213.9, y0: 0.04, y1: 4.35, w: 1, yaw: 0, out: 0.55 },
    { x: 158.1, z: -213.9, y0: 0.04, y1: 4.2, w: 0.9, yaw: 0.1, out: 0.6 },
    { x: 126.6, z: -206.2, y0: 0.62, y1: 1.02, w: 1.7, yaw: 0, out: 0.2 },
    { x: 126.6, z: -205.05, y0: 0.08, y1: 0.6, w: 2, yaw: 0, out: 0.22 },
  ]);
  // the plaque: a pink bird over the name, set on the right-hand rock
  const name = new THREE.MeshStandardMaterial({ map: plaque(), transparent: true, roughness: 0.6, emissive: 0xffffff, emissiveMap: plaque(), emissiveIntensity: 0 });
  b.nightGlow(name, 0.12, 0.7);
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5), name);
  q.position.set(161.35, 2.35, -212.35);
  q.rotation.set(-0.05, 0.06, 0);
  b.scene.add(q);
  b.light(0x9fd8ff, 9, 13, 157.4, 1.6, -211, 0);
  b.light(0xffc9b0, 7, 13, 127, 1.7, -201.6, 0);
}

let plaqueMap: THREE.CanvasTexture | null = null;
const plaque = (): THREE.CanvasTexture =>
  (plaqueMap ??= canvasTex(256, 200, (c, w) => {
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = '#ff5fa2';
    c.fillStyle = '#ff5fa2';
    // the bird: body, a bent neck, one leg drawn up
    c.beginPath();
    c.ellipse(122, 62, 27, 17, -0.25, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(143, 56);
    c.bezierCurveTo(166, 48, 150, 30, 148, 20);
    c.bezierCurveTo(146, 8, 164, 6, 168, 17);
    c.stroke();
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(122, 76);
    c.lineTo(122, 112);
    c.moveTo(116, 76);
    c.lineTo(104, 92);
    c.lineTo(118, 96);
    c.stroke();
    c.fillStyle = '#fff6ee';
    c.shadowColor = 'rgba(40,10,10,0.8)';
    c.shadowBlur = 5;
    fitText(c, 'Flamingo', w / 2, 140, 62, w * 0.94, '"Brush Script MT", "Segoe Script", cursive', 'bold');
    fitText(c, 'LAS VEGAS', w / 2, 182, 25, w * 0.7, 'Arial, sans-serif', 'bold');
  }));

/** The two wooden bridges, a little humped, with a rail to look over. */
export function gardenBridges(b: WorldBuilder): void {
  const k = new Kit();
  const wood = [0x8a6040, 0x7c5436, 0x96694a];
  for (const g of BRIDGES) {
    const len = g.z1 - g.z0;
    const top = (z: number): number => 0.16 + g.rise * Math.sin((Math.PI * (z - g.z0)) / len);
    const n = Math.round(len / 0.24);
    for (let i = 0; i < n; i++) {
      const z = g.z0 + ((i + 0.5) * len) / n;
      k.box(vcMat(0.85), wood[(i * 7) % 3], g.x, top(z) - 0.03, z, g.half * 2, 0.06, len / n - 0.02);
    }
    const steps = Math.round(len / 0.7);
    for (let i = 0; i < steps; i++) {
      const [a, c] = [g.z0 + (i * len) / steps, g.z0 + ((i + 1) * len) / steps];
      b.collider(g.x - g.half, g.x + g.half, a, c, 0, top((a + c) / 2));
    }
    const posts = Math.round(len / 1.7);
    for (const s of [-1, 1]) {
      const x = g.x + s * (g.half - 0.06);
      for (let i = 0; i <= posts; i++) {
        const z = g.z0 + 0.08 + (i * (len - 0.16)) / posts;
        k.box(vcMat(0.8), 0x5e3f2a, x, top(z) + 0.47, z, 0.11, 1.0, 0.11);
        if (i === posts) break;
        const to = g.z0 + 0.08 + ((i + 1) * (len - 0.16)) / posts;
        const rise = Math.atan2(top(to) - top(z), to - z);
        for (const [y, h] of [[0.98, 0.07], [0.62, 0.045], [0.32, 0.045]]) k.box(vcMat(0.8), 0x6d4a31, x, (top(z) + top(to)) / 2 + y, (z + to) / 2, 0.08, h, (to - z) / Math.cos(rise), 0, -rise);
      }
      k.box(vcMat(0.85), 0x5e3f2a, x, 0.02 + g.rise * 0.3, (g.z0 + g.z1) / 2, 0.14, 0.22, len);
      b.collider(x - 0.07, x + 0.07, g.z0, g.z1, 0, 1.25 + g.rise, true);
      // a lamp on each end post
      for (const z of [g.z0 + 0.08, g.z1 - 0.08]) k.add(new THREE.SphereGeometry(0.085, 8, 6), glowMat(), 0xffe2b0, x, top(z) + 1.06, z);
    }
  }
  k.flush(b.root);
}

/** The round fountain: a pink rim, a stone bowl with its jet, and flamingos as tall as people standing in the water. */
export function gardenFountain(b: WorldBuilder): void {
  const { x, z, r } = FOUNTAIN;
  const k = new Kit();
  const rim = (a: number, c: number, y: number, h: number, color: number): void => {
    const s = new THREE.Shape().absarc(0, 0, c, 0, Math.PI * 2, false) as THREE.Shape;
    s.holes.push(new THREE.Path().absarc(0, 0, a, 0, Math.PI * 2, true) as THREE.Path);
    k.add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 32 }).rotateX(-Math.PI / 2), vcMat(0.5), color, x, y, z);
  };
  rim(r - 0.28, r + 0.1, 0, 0.46, 0xd88fa0);
  rim(r - 0.34, r + 0.2, 0.46, 0.09, 0xf0d9d2);
  k.cyl(vcMat(0.7), 0xb9a79a, x, 0.25, z, 0.75, 0.95, 0.5, 14);
  k.cyl(vcMat(0.55), 0x7a5a44, x, 0.8, z, 0.24, 0.42, 0.7, 12);
  k.cyl(vcMat(0.55), 0xa4a49c, x, 1.32, z, 1.3, 0.3, 0.42, 20);
  k.cyl(vcMat(0.55), 0xc2c2ba, x, 1.56, z, 1.36, 1.36, 0.07, 20);
  for (const [i, a] of [0.5, 1.9, 3.6, 5.1].entries()) statue(k, x + Math.cos(a) * 2.25, 0.3, z + Math.sin(a) * 2.25, -a + (i % 2 ? 2.4 : 0.6), 1.42, i === 2 ? 0.75 : 0);
  k.flush(b.root);
  const rings = 16;
  for (let i = 0; i < rings; i++) {
    const a = (i / rings) * Math.PI * 2;
    const [cx, cz] = [x + Math.cos(a) * (r - 0.05), z + Math.sin(a) * (r - 0.05)];
    b.collider(cx - 0.6, cx + 0.6, cz - 0.6, cz + 0.6, 0, 0.55);
  }
  b.collider(x - 0.95, x + 0.95, z - 0.95, z + 0.95, 0, 1.6, true);
  const round = (q: number): Pt[] => Array.from({ length: 28 }, (_, i): Pt => [x + Math.cos((i / 28) * Math.PI * 2) * q, z + Math.sin((i / 28) * Math.PI * 2) * q]);
  ponds(b, [{ ring: round(r - 0.26), y: 0.33 }, { ring: round(1.28), y: 1.58 }], 0x6f9c98, 0.5);
  // the jet, and what spills over the bowl's edge all round
  falls(b, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ x: x + Math.sin((i / 4) * Math.PI) * 1.34, z: z + Math.cos((i / 4) * Math.PI) * 1.34, y0: 0.35, y1: 1.6, w: 0.85, yaw: (i / 4) * Math.PI, out: 0.16 })));
  falls(b, [0, 1, 2].map((i) => ({ x, z, y0: 1.6, y1: 2.5, w: 0.2, yaw: (i / 3) * Math.PI * 2, out: 0.42 })));
  for (const a of [0.9, 2.4, 3.9, 5.5]) {
    const p = planter(1.3, 1.3, 0xff4f8e);
    p.position.set(x + Math.cos(a) * 6.3, 0, z + Math.sin(a) * 5.9);
    b.add(p);
    b.collider(p.position.x - 0.65, p.position.x + 0.65, p.position.z - 0.65, p.position.z + 0.65, 0, 0.9, true);
  }
  b.light(0xffb8d6, 9, 14, x, 2.6, z, 0);
}

/** The round restaurant's face to the garden: dark glass between thin posts, and over it the pale band that flares out, as on every picture of the place. */
export function gardenRestaurant(b: WorldBuilder): void {
  const k = new Kit();
  for (const [cx, cz, r] of DRUMS) {
    const R = r + 0.3;
    const n = 40;
    k.add(new THREE.CylinderGeometry(R, R, 3.7, n, 1, true), vcMat(0.12, 0.45), 0x1a2024, cx, 1.85, cz);
    k.add(new THREE.CylinderGeometry(R + 1.05, R + 0.12, 3.5, n, 1, true), vcMat(0.8), 0xe9ddca, cx, 5.4, cz);
    k.add(new THREE.RingGeometry(R - 1.2, R + 0.14, n).rotateX(Math.PI / 2), vcMat(0.8), 0xd6c8b4, cx, 3.66, cz);
    k.add(new THREE.CylinderGeometry(R + 1.12, R + 1.12, 0.3, n, 1, true), vcMat(0.8), 0xf4ebdc, cx, 7.25, cz);
    k.add(new THREE.CircleGeometry(R + 1.12, n).rotateX(-Math.PI / 2), vcMat(0.95), 0xcfc4b2, cx, 7.4, cz);
    // warm light along the head of the glass
    k.add(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.07, n, 1, true), glowMat(), 0xe8a860, cx, 3.58, cz);
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      const [x, z] = [cx + Math.cos(a) * (R + 0.02), cz + Math.sin(a) * (R + 0.02)];
      if (z < -230 || DRUMS.some((d) => d[0] !== cx && Math.hypot(x - d[0], z - d[1]) < d[2])) continue;
      k.box(vcMat(0.4, 0.5), 0x0d0f11, x, 1.85, z, 0.07, 3.7, 0.12, -a);
    }
  }
  k.flush(b.root);
}

/** Palms, sagos and bushes, thick along the walls and thin where people look out over the water. */
export function gardenGreen(b: WorldBuilder): void {
  palms(b, [
    [121, -201.6, 8.5, 'date'], [131.4, -200.6, 9.5, 'date'], [119.6, -206.6, 14, 'fan'], [132.2, -203, 13, 'fan'],
    [106, -199.6, 15, 'fan'], [106.4, -192.6, 12.5, 'fan'], [113.4, -189, 9, 'date'], [134.6, -178, 14.5, 'fan'], [139.8, -181.6, 8.5, 'date'], [114, -178.4, 12, 'fan'], [127.4, -176, 15.5, 'fan'],
    [148.4, -196, 10, 'date'], [156, -198.6, 14, 'fan'], [164.6, -203.8, 15, 'fan'], [167.6, -209.4, 12, 'fan'], [145.4, -207.6, 13, 'fan'],
    [110.4, -163.2, 13.5, 'fan'], [118.6, -157.2, 15, 'fan'], [128.6, -155.2, 9, 'date'], [140, -155.4, 14, 'fan'], [161, -154.6, 13, 'fan'], [160.6, -176.8, 9.5, 'date'], [167.6, -186, 14.5, 'fan'], [168, -158, 15.5, 'fan'],
    [118.4, -203, 1, 'sago'], [132.6, -197.2, 1.1, 'sago'], [131.4, -206.2, 1.2, 'sago'], [121, -208, 1.1, 'sago'], [110.8, -201, 1.1, 'sago'], [136.6, -181.4, 1.2, 'sago'], [142, -207, 1.2, 'sago'], [166, -213.6, 1.2, 'sago'],
    [124.6, -168.4, 1.1, 'sago'], [140.8, -160.6, 1.1, 'sago'], [107.4, -173.6, 1, 'sago'],
  ], 211);
  const k = new Kit();
  const r = rng(77);
  let n = 0;
  const put = (x: number, z: number, s: number, bloom?: number): void => {
    if (nearPath(x, z, s * 0.75 + 0.25) || onBridge(x, z) || Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) < 8.6 || Math.hypot(x - 127.6, z + 187.6) < 4 + s * 0.6) return;
    if (inRing(x, z, POND) || inRing(x, z, FALLS_POND) || toRing(x, z, POND) < s * 0.6 || toRing(x, z, FALLS_POND) < s * 0.6 || DRUMS.some((d) => Math.hypot(x - d[0], z - d[1]) < d[2] + 0.9 + s * 0.5)) return;
    bush(k, x, z, s, n++, bloom);
    b.collider(x - s * 0.7, x + s * 0.7, z - s * 0.7, z + s * 0.7, 0, s * 1.3, true);
  };
  const flower = (): number | undefined => (r() < 0.36 ? [0xff5a94, 0xffffff, 0xf4a63a][Math.floor(r() * 3)] : undefined);
  // along the walls: west, south-west, south; and the belt that closes the garden to the east, but for the way to the pools
  for (let z = -204; z < -176; z += 2) put(104.9 + r() * 0.6, z, 0.9 + r() * 0.5, flower());
  for (let i = 0; i < 9; i++) put(107 + i * 1.75, -165.6 + i * 1.7, 1 + r() * 0.5, flower());
  for (let x = 123; x < 170; x += 2.1) put(x, -152 - r() * 0.8, 1.1 + r() * 0.6, flower());
  for (let z = -208; z < -153; z += 2.1) for (const x of [168.6, 170.8]) put(x + r(), z + r(), 1.2 + r() * 0.7, x > 170 ? undefined : flower());
  // and in the beds
  for (const [x, z, s] of [[110.4, -196, 1], [107.6, -188.4, 1.2], [116.4, -187.8, 0.9], [123.8, -186.6, 0.7], [115.4, -175.8, 1.1], [124.6, -177, 1.2], [131, -176.8, 1], [137.6, -178.6, 1.2], [142, -184, 1.1], [146, -192, 1.2], [152, -190, 1.4], [158, -186, 1.5], [153, -181, 1.2], [162, -194, 1.6], [158.4, -200.6, 1], [141.6, -176, 1.2], [136.4, -164.4, 1.1], [128.8, -164, 1.3], [119.4, -165.6, 1.2], [122.6, -160, 1.4], [133, -159, 1.2], [146.6, -156.4, 1], [156.4, -156.6, 1.1], [162.6, -171, 1.2], [164.6, -178.6, 1.3], [161.6, -161, 1]] as const) put(x, z, s, flower());
  // low ones on the island, behind the birds
  for (const [x, z, s] of [[122.4, -207.6, 0.6], [130.6, -203.6, 0.55], [119.2, -204.4, 0.5]] as const) bush(k, x, z, s, n++, undefined, 0.03);
  k.flush(b.root);
}

/** Who lives here, who looks at them, and what tells them what they see. */
export function gardenLife(b: WorldBuilder): void {
  const free = (x: number, z: number): boolean => inRing(x, z, ISLAND) && toRing(x, z, ISLAND) > 0.75 && z > -204.3 && Math.hypot(x - 121, z + 201.6) > 0.6 && Math.hypot(x - 131.4, z + 200.6) > 0.6;
  flock(b, {
    count: 14,
    y: 0.05,
    seed: 41,
    free,
    spots: [[120.6, -199.2], [122.4, -198.4], [124, -199.6], [125.2, -197.2], [127, -198.2], [128.4, -196], [129.8, -197.4], [131.4, -196], [132, -198.2], [126.4, -201.6], [127.8, -202.4], [124.2, -202.6], [129.6, -200.4], [120.2, -202.4]],
  });
  const way: Pt[] = [[115.6, -207.6], [119, -210.2], [123.6, -210.4], [128.2, -209.6], [132.4, -206.6], [135.9, -202.4], [136, -197], [135.4, -193], [131, -192.9], [127, -193.3], [123.8, -194.4], [120.6, -196.7], [117, -198], [115.6, -201], [114.8, -204.4]];
  ducks(b, { way, y: 0.03, seed: 3, count: 4 });
  koi(b, { way, y: 0.045, seed: 8, count: 16 });
  koi(b, { way: [[144, -203.2], [148, -204.6], [152, -206.4], [156, -208], [159.4, -209.6], [156.8, -211.4], [153.6, -208.8], [149.4, -206]], y: 0.047, seed: 21, count: 12 });

  const k = new Kit();
  const sheet = new SignSheet([1024, 256]);
  /** A sign on a low stand, read from its front. */
  const stands: (() => void)[] = []; // (every text is on the sheet before the first one is put up: the sheet is painted then)
  const board = (x: number, z: number, yaw: number, title: string, lines: string[]): void => {
    const px = sheet.add(250, 170, (c, w, h) => {
      c.fillStyle = '#fbeef0';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#d8417e';
      c.fillRect(0, 0, w, 44);
      c.fillStyle = '#ffffff';
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      fitText(c, title, w / 2, 23, 25, w * 0.9, 'Georgia, serif', 'bold');
      c.fillStyle = '#3a2430';
      lines.forEach((s, i) => fitText(c, s, w / 2, 66 + i * 24, 18, w * 0.92, 'Arial, sans-serif', 'normal'));
    });
    stands.push(() => k.at(x, 0, z, yaw, () => {
      for (const s of [-1, 1]) k.box(vcMat(0.6), 0x5e3f2a, s * 0.4, 0.66, -0.05, 0.07, 1.32, 0.07);
      k.box(vcMat(0.6), 0x5e3f2a, 0, 1.02, -0.03, 0.96, 0.68, 0.04);
      sheet.quad(k, px, 0, 1.02, -0.005, 0.9, 0.61, 0, 0xffffff, true);
    }));
    b.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0, 1, true);
  };
  board(124.6, -190.2, 0, 'CHILEAN FLAMINGO', ['Grey legs, pink knees: that is how', 'you tell it. The pink is from what', 'it eats. It feeds with its bill', 'upside down.']);
  board(130.4, -189.6, 0.4, 'ON ONE LEG', ['Asleep, a flamingo stands on one', 'leg and does not fall over.', 'Nobody is quite sure why.']);
  board(145, -200.2, 0.2, 'KOI', ['They know the sound of feet', 'on the path. Please do not', 'feed them. This means cats.']);
  board(110.8, -173.6, 0.5, 'WILDLIFE HABITAT', ['Open every day, free.', 'Flamingos, ducks, koi, turtles.', 'Please keep to the paths.']);
  for (const put of stands) put();
  k.flush(b.root);

  for (const [x, z, yaw] of [[125.6, -184.9, Math.PI], [129.6, -184.7, Math.PI], [111, -199.4, 1.9], [144.6, -160.2, 0.9], [156.8, -160.4, -0.9], [144.8, -170.6, 2.2], [156.4, -170.4, -2.2], [150.6, -198.4, Math.PI], [156.6, -200.2, Math.PI]] as const) {
    const s = bench();
    s.position.set(x, 0, z);
    s.rotation.y = yaw;
    b.add(s);
  }
  // people at the rail and round the fountain, turned to what they came for
  const at = (x: number, z: number, tx: number, tz: number, i: number): Person => ({ x, y: 0.04, z, rot: Math.atan2(tx - x, tz - z), shirt: GUEST_SHIRTS[(i * 5 + 2) % GUEST_SHIRTS.length] });
  const people = [
    at(122.4, -189.4, 125, -199, 0), at(131.5, -188.2, 128, -198, 2), at(123.2, -190.3, 124, -199, 3), at(109.3, -207.6, 118, -204, 4), at(121.1, -183.6, 128, -184, 5),
    at(148.6, -199.8, 152, -206, 6), at(154.2, -201.4, 157, -212, 7), at(155.1, -201.7, 157, -212, 8), at(145.6, -164, 150, -165, 9), at(152, -159.6, 151, -165, 10), at(156.2, -167.6, 151, -165, 11),
  ];
  const group = new THREE.Group();
  buildPeople(group, 'stand', people);
  b.scene.add(group);
  for (const p of people) b.collider(p.x - 0.25, p.x + 0.25, p.z - 0.25, p.z + 0.25, 0, 1.7, true);
  b.crowd.tourists.push(
    { pts: [[106, -169.9], [122.4, -172.3], [120, -177.6], [120, -188.6], [112.6, -194.6], [108.4, -200.6], [108.2, -216], [105.8, -222], [108.2, -216], [108.4, -200.6], [112.6, -194.6], [120, -188.6], [120, -177.6], [122.4, -172.3]], prop: 'bag' },
    { pts: [[143.6, -166.8], [150.6, -173], [148.2, -181.4], [142.6, -190], [143, -197.6], [148, -200.8], [143, -197.6], [142.6, -190], [148.2, -181.4], [150.6, -173]], prop: 'none' },
  );
  b.light(0xffd9a8, 8, 13, 121, 3.2, -190, 0);
  b.zone('Flamingo Wildlife Habitat', 103.6, 172, -229, -150.9);
  // seen from in here, from the end of the casino's hall, and its gate from the Promenade; from nowhere else
  seenFrom(b, 40, 240, -330, -105, 70);
}
