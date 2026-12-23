// The waterfalls in front of the Wynn, on the map's own pond at the corner of the Boulevard and Sands Avenue: the round steps the water comes down with the
// hotel's name on the wet rock, the high fall behind them on the right, the green pool, and the stone bridge with white parasol lamps from which everybody
// looks at them. Built from photographs taken on that bridge. Behind it all stands the hill of heroWynn.district.ts. Loaded only near it.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { boulder, bush, edging, falls, flagMat, flat, ponds, ribbon, stoneMat, type Pt } from '../world/gardenKit';
import { glowMat, Kit, vcMat } from '../world/interiorKit';
import { rng } from '../world/textures';
import { written } from './heroWynnSign.ts';

const ID = 'wynn-falls';
/** The pond as the map draws it (way/111322084), as far as the hill leaves it open. */
const POND: readonly Pt[] = [
  [373.3, -1209], [368, -1205.6], [365.6, -1202.3], [365.6, -1198.4], [363.4, -1195], [359.8, -1194.3], [355.9, -1196.5], [354.2, -1200.6], [356.6, -1204.9], [360.7, -1208], [361.2, -1217.6],
  [365.3, -1225.8], [373.8, -1231.8], [375.7, -1233.3], [375.9, -1238.1], [378.1, -1243.1], [383.9, -1242.6], [390, -1239.3], [392, -1240], [400.1, -1242.6], [405.4, -1246], [410.7, -1241.7],
  [417, -1241.4], [430, -1242.6], [430, -1228.6], [426.7, -1229.4], [419.4, -1232.5], [410.2, -1232.1], [402.3, -1233], [394.8, -1231.8], [388.5, -1226.5], [386.1, -1222.2], [384.4, -1216.2],
  [384.2, -1212.6], [386.1, -1210.4], [384.2, -1207.3], [380.8, -1206.6], [378.1, -1204.2], [374.7, -1203.9],
];
const WATER_Y = 0.06;
const GREEN = 0x16703a;
const ROCKS = [0x8d6f5e, 0xa07f6b, 0x7a6257, 0xab8a72, 0x6f5a50] as const;
const WET = 0x6e5547;
/** The round steps: their middle, and each step's radius, foot and top. */
const STEPS_AT: Pt = [424, -1238.6];
const STEPS = [
  { r: 6, y0: 0, y1: 2.1 },
  { r: 4.3, y0: 2.1, y1: 5.2 },
] as const;
/** The bridge: its middle line and half its width. */
const BRIDGE = { x: 394.6, z0: -1242.6, z1: -1230.4, half: 1.6, y: 0.4 };

/** A round front of rock, half a drum looking west, roughened, `lip` metres of ledge at its head. */
function drum(k: Kit, r: number, y0: number, y1: number, seed: number, color: number): void {
  const [cx, cz] = STEPS_AT;
  const g = new THREE.CylinderGeometry(r, r * 1.05, y1 - y0 + 0.3, 22, 3, true, Math.PI, Math.PI);
  const p = g.getAttribute('position');
  const q = rng(seed);
  const at = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const key = `${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`;
    if (!at.has(key)) at.set(key, 0.97 + q() * 0.06);
    const s = at.get(key)!;
    p.setXYZ(i, x * s, y, z * s);
  }
  g.computeVertexNormals();
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * Math.PI * r) / 2.4, (uv.getY(i) * (y1 - y0)) / 2.4);
  k.add(g, stoneMat(), color, cx, (y0 + y1) / 2 - 0.15, cz);
  // the ledges the water runs over: two thin ones, the upper one a little wider
  for (const [out, y, h] of [[0.22, y1 - 0.12, 0.2], [0.34, y1 - 0.42, 0.16]] as const) k.add(new THREE.CylinderGeometry(r + out, r + out - 0.06, h, 22, 1, false, Math.PI, Math.PI), stoneMat(), 0xb08c74, cx, y, cz);
}

/** Water all round such a front, in flat sheets that follow it. */
function round(r: number, y0: number, y1: number, n: number, from = 0, to = n): { x: number; z: number; y0: number; y1: number; w: number; yaw: number; out: number }[] {
  const w = 2 * (r + 0.3) * Math.tan(Math.PI / n / 2);
  return Array.from({ length: to - from }, (_, i) => {
    const yaw = Math.PI + ((i + from + 0.5) / n) * Math.PI;
    return { x: STEPS_AT[0] + Math.sin(yaw) * (r + 0.3), z: STEPS_AT[1] + Math.cos(yaw) * (r + 0.3), y0, y1, w, yaw, out: 0.22 };
  });
}

function rocks(b: DistrictBuilder, k: Kit): void {
  const [cx, cz] = STEPS_AT;
  drum(k, STEPS[0].r, STEPS[0].y0, STEPS[0].y1, 5, 0x9a7865);
  drum(k, STEPS[1].r, STEPS[1].y0, STEPS[1].y1, 9, WET);
  const stone = (i: number, x: number, y: number, z: number, w: number, h: number, d: number, fine = false): void => k.add(boulder(i * 13 + 7, w, h, d, fine), stoneMat(), ROCKS[i % ROCKS.length], x, y, z, (i % 4) * 0.4);
  // the round stone that stands in the middle of the lowest step, and the heap the water starts from
  stone(1, cx - 5.9, 0, cz + 1.3, 1.5, 2.9, 1.5, true);
  const heap: readonly (readonly [number, number, number, number, number, number])[] = [
    [cx - 1.2, 4.6, cz - 2.4, 3, 3.6, 2.8], [cx - 1, 4.8, cz + 0.7, 2.6, 2.4, 2.6], [cx - 0.6, 4.6, cz + 3.1, 2.4, 1.7, 2.4], [cx + 1.6, 5.2, cz - 2.6, 3.6, 6.4, 3.4], [cx + 1.8, 5, cz + 0.8, 3.4, 5, 3.2],
    [cx + 3.4, 6, cz - 1.4, 3.8, 7.4, 3.6], [cx - 1.4, 0, cz - 6.6, 3.8, 6.2, 2.8], [cx + 1.4, 0, cz - 7.2, 4.4, 8.4, 3.4], [cx - 3.8, 0, cz - 7.2, 2.6, 3.4, 2.2], [cx - 1.6, 0, cz + 6.1, 2.2, 3.7, 1.8],
    // the high fall's cliff, right and behind
    [430.6, 0, -1231.2, 4.4, 15.4, 3], [431, 0, -1227.4, 4.6, 17.4, 3.4], [432.6, 6, -1229.4, 4.4, 12.4, 4.6], [429.4, 0, -1226.2, 2.6, 8, 2],
  ];
  heap.forEach(([x, y, z, w, h, d], i) => stone(i + 2, x, y, z, w, h, d, true));
  // the high fall's own pool, on two low steps
  for (const [r, h] of [[3.5, 1], [2.9, 1.9]] as const) k.add(new THREE.CylinderGeometry(r, r + 0.1, h, 18, 1, false, Math.PI, Math.PI), stoneMat(), h > 1 ? WET : 0x9a7865, 428.8, h / 2, -1229.6);
  // small stones strewn at the foot of it
  const q = rng(77);
  for (let i = 0; i < 16; i++) {
    const a = Math.PI + ((i + q() * 0.6) / 16) * Math.PI;
    const r = 6.9 + q() * 0.9;
    const [x, z] = [cx + Math.sin(a) * r, cz + Math.cos(a) * r];
    if (z > -1232.6 || z < -1245) stone(i + 20, x, 0, z, 0.9 + q(), 0.5 + q() * 0.9, 0.9 + q() * 0.6);
  }
  // stones round the pond, but for the bridge and the hill
  edging(b, k, POND, ROCKS, 83, [0.9, 2], (x, z) => x > 416 || (Math.abs(x - BRIDGE.x) < BRIDGE.half + 0.7 && z < -1229));
  k.add(ribbon([...POND, POND[0]], 2.2, 0.018, 2.4), stoneMat(), 0x6b5d50); // earth and gravel under them
  b.collider(cx - 6, 436, cz - 9, -1226, 0, 14, true);
  // the name, dark on the wet rock of the second step
  const name = written('Wynn', 4.6, 2, 0.05);
  const ink = new THREE.MeshStandardMaterial({ color: 0x1c100c, roughness: 0.4 });
  const front = STEPS[1].r + 0.75;
  const p = name.face.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / front; // it bends with the step
    p.setXYZ(i, cx - Math.cos(a) * front, 3.55 + p.getY(i), cz + 0.4 + Math.sin(a) * front);
  }
  name.face.computeVertexNormals();
  name.side.dispose();
  b.add(new THREE.Mesh(name.face, ink)).renderOrder = 4;
}

function water(b: DistrictBuilder, k: Kit): void {
  const [cx, cz] = STEPS_AT;
  const west = -Math.PI / 2;
  const list = [
    ...round(STEPS[0].r, WATER_Y, STEPS[0].y1, 9),
    ...round(STEPS[1].r, STEPS[0].y1, STEPS[1].y1, 7),
    // out of the heap: three narrow ones, and the highest behind them
    { x: cx - 2.7, z: cz - 0.9, y0: 5.2, y1: 7.5, w: 1.1, yaw: west, out: 0.3 },
    { x: cx - 2.3, z: cz + 2, y0: 5.2, y1: 6.6, w: 1, yaw: west, out: 0.3 },
    { x: cx - 0.2, z: cz - 1, y0: 5.4, y1: 10, w: 1.5, yaw: west, out: 0.5 },
    { x: 428.2, z: -1229.5, y0: 2, y1: 15.2, w: 2.3, yaw: west, out: 0.5 },
    // over the two low steps of its pool
    { x: 425.8, z: -1229.8, y0: 1, y1: 2, w: 2.6, yaw: west, out: 0.2 },
    { x: 425.2, z: -1229.8, y0: WATER_Y, y1: 1.1, w: 3.2, yaw: west, out: 0.2 },
  ];
  falls(b, list);
  const pool = ponds(b, [{ ring: POND, y: WATER_Y }], GREEN, 0.35);
  // the shelves of the steps hold water too
  const shelf = (r: number, x: number, z: number, y: number): THREE.BufferGeometry => new THREE.CircleGeometry(r, 20, Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(x, y, z);
  for (const [r, x, z, y] of [[6.1, cx, cz, STEPS[0].y1 + 0.02], [4.4, cx, cz, STEPS[1].y1 + 0.02], [2.8, 428.8, -1229.6, 1.95]] as const) k.add(shelf(r, x, z, y), vcMat(0.5), 0x4f9468);
  // lamps under the water at night
  const glow = new THREE.Color(0x0c5a44);
  b.every((_dt, _t, night) => {
    pool.emissive.copy(glow);
    pool.emissiveIntensity = night * 0.55;
  });
  b.light(0xffd9a8, 26, 24, 415.5, 2.4, -1238.4, 0);
  b.light(0xffe2bc, 16, 20, 423, 5, -1230.2, 0);
}

/** The path from the Boulevard, the bridge, and the terrace along the house. */
function walk(b: DistrictBuilder, k: Kit): void {
  const { x, z0, z1, half, y } = BRIDGE;
  k.add(ribbon([[366.4, -1247.6], [371.3, -1249], [376.8, -1249.3], [381, -1248.2], [384, -1246.8], [387.6, -1245.8], [391.2, -1245.6], [x, z0 - 0.4]], 1.7, 0.03, 2.4), flagMat(), 0xd8cbb8);
  const terrace: Pt[] = [[x - half, z1 - 0.4], [x + half, z1 - 0.4], [401.6, -1230.4], [403.2, -1227.4], [398.4, -1224.2], [395.4, -1219], [393.8, -1217], [395.6, -1213], [395, -1206.4], [390.6, -1206], [388.4, -1208.6], [387.2, -1211], [386.4, -1214], [387, -1219], [388.6, -1223.6], [391.8, -1227.4]];
  k.add(flat(terrace, 0.03, 2.4), flagMat(), 0xe2d6c4);
  const len = z1 - z0;
  const mid = (z0 + z1) / 2;
  // the deck, one low step up at each end, and its sides of sandstone
  k.box(flagMat(), 0xe8dcc8, x, y - 0.1, mid, half * 2, 0.2, len);
  for (const z of [z0 - 0.3, z1 + 0.3]) k.box(flagMat(), 0xd8cbb8, x, 0.1, z, half * 2, 0.2, 0.6);
  for (const s of [-1, 1]) {
    k.box(stoneMat(), 0xd9b48c, x + s * (half + 0.16), y - 0.16, mid, 0.34, 0.52, len);
    k.box(stoneMat(), 0xf0e2c8, x + s * (half + 0.16), y + 0.13, mid, 0.44, 0.1, len);
    // iron rails between pillars
    for (const [h, t] of [[1.12, 0.06], [0.3, 0.04]] as const) k.box(vcMat(0.5), 0x3a2e26, x + s * (half + 0.16), y + h, mid, t, t, len);
    const bars = Math.round(len / 0.16);
    for (let i = 1; i < bars; i++) k.box(vcMat(0.5), 0x3a2e26, x + s * (half + 0.16), y + 0.7, z0 + (i / bars) * len, 0.022, 0.8, 0.022);
    for (const z of [z0 + 0.3, mid, z1 - 0.3]) {
      const px = x + s * (half + 0.2);
      k.box(stoneMat(), 0xeadbc0, px, y + 0.62, z, 0.62, 1.3, 0.62);
      k.box(stoneMat(), 0xf6ead4, px, y + 1.32, z, 0.78, 0.14, 0.78);
      if (z === mid) continue;
      lamp(k, px, y + 1.38, z);
      b.light(0xffe6c0, 5, 11, px, y + 3, z, 0);
    }
    b.collider(x + s * (half + 0.16) - 0.2, x + s * (half + 0.16) + 0.2, z0, z1, 0, y + 1.2, true);
  }
  b.collider(x - half, x + half, z0, z1, 0, y);
  for (const z of [z0 - 0.3, z1 + 0.3]) b.collider(x - half, x + half, z - 0.3, z + 0.3, 0, 0.2);
  // green round the foot of the hill and along the house
  const shrubs: readonly (readonly [number, number, number, number?])[] = [
    [411, -1245.6, 1.7], [414.6, -1246.8, 2], [408.4, -1249, 1.6], [404, -1229.6, 0.9, 0xf0f0ea], [406.6, -1230.6, 1], [409.6, -1230.2, 1.2, 0xf2a7c0], [413.4, -1230.4, 1.1], [416.4, -1231, 1.3], [418.4, -1247.6, 2.1], [399, -1244.8, 1.1, 0xf0f0ea],
    [396.6, -1209.4, 0.8, 0xf2a7c0], [394.6, -1206.9, 0.8],
  ];
  shrubs.forEach(([sx, sz, r, bloom], i) => bush(k, sx, sz, r, 140 + i, bloom));
  for (const [bx, bz, yaw] of [[400.6, -1228.4, -Math.PI * 0.86], [396.2, -1222.6, -Math.PI * 0.62], [393.9, -1213.6, -Math.PI / 2]] as const) {
    k.at(bx, 0.03, bz, yaw, () => {
      const m = vcMat(0.5);
      for (let i = 0; i < 4; i++) k.box(m, 0x6a4a30, 0, 0.46, -0.18 + i * 0.12, 1.8, 0.05, 0.1);
      for (let i = 0; i < 3; i++) k.box(m, 0x6a4a30, 0, 0.58 + i * 0.14, -0.23, 1.8, 0.1, 0.04);
      for (const s of [-0.8, 0.8]) {
        k.box(m, 0x23262c, s, 0.22, 0, 0.06, 0.45, 0.5);
        k.box(m, 0x23262c, s * 1.07, 0.66, 0, 0.06, 0.06, 0.45);
        k.box(m, 0x23262c, s, 0.7, -0.24, 0.05, 0.5, 0.05);
      }
    });
    const seat = new THREE.Object3D(); // where Lou sits: the bench itself is part of the merge (seats.ts looks for the tag)
    seat.userData.seat = { kind: 'bench', h: 0.49 };
    seat.position.set(bx, 0.03, bz);
    seat.rotation.y = yaw;
    b.root.add(seat);
  }
}

/** The bridge's lamps: a white post with four arms, a white parasol on each and a bigger one on top. */
function lamp(k: Kit, x: number, y: number, z: number): void {
  const white = vcMat(0.5);
  const cap = (px: number, py: number, pz: number, r: number): void => {
    k.add(new THREE.ConeGeometry(r, r * 0.52, 8, 1, true), white, 0xfbfaf6, px, py, pz);
    k.cyl(glowMat(), 0xffe9c4, px, py - r * 0.3, pz, r * 0.34, r * 0.2, r * 0.3, 8);
  };
  k.cyl(white, 0xf6f4ee, x, y + 0.95, z, 0.05, 0.09, 1.9, 8);
  k.add(new THREE.SphereGeometry(0.14, 8, 6), white, 0xf6f4ee, x, y + 0.14, z);
  cap(x, y + 2.06, z, 0.5);
  for (let i = 0; i < 4; i++) {
    const [s, c] = [Math.sin((i * Math.PI) / 2), Math.cos((i * Math.PI) / 2)];
    k.box(white, 0xf6f4ee, x + s * 0.27, y + 1.12, z + c * 0.27, s ? 0.54 : 0.035, 0.035, s ? 0.035 : 0.54);
    cap(x + s * 0.54, y + 1.42, z + c * 0.54, 0.36);
  }
}

function* build(b: DistrictBuilder): Generator<string, void, void> {
  const k = new Kit(); // everything that stands still, one mesh for each material
  rocks(b, k);
  yield 'rocks';
  water(b, k);
  yield 'water';
  walk(b, k);
  k.flush(b.root);
  b.zone('Wynn Waterfalls', 384, 424, -1250, -1206);
  yield 'bridge';
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  if (registry.has(ID)) return [ID];
  const bounds = { minX: 352, maxX: 436, minZ: -1252, maxZ: -1192 };
  registry.add({ id: ID, bounds, origin: { x: 0, z: 0 }, near: { loadM: 170, keepM: 210 }, estimate: { vertices: 70000, geometryMB: 4, canvasMB: 4 }, build });
  return [ID];
}
