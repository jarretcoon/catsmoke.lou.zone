// Town Square Park (`?district=heroTownSquarePark`), after photographs: the lawn with painted garden chairs round it, the waterfall and its bronze child behind a white
// balustrade, the footbridge Lou can walk over, the pizza stand, the potato stand, the bandstand, tables under brick-red umbrellas, two rows of date palms, and the
// children's park with shade sails, a rope cube, green hills and the ring of mist. Where each thing stands: townSquareParkPlan.ts; the furniture: townSquareParkKit.ts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { boulder } from './mallStone.ts';
import { mallStore } from '../world/mallCatalogs.ts';
import { driftWater, waterMaterial } from '../world/poolWater.ts';
import { falls, fallTexture, flat, lawnMat, palms } from '../world/gardenKit.ts';
import { buildBeds } from './airportBeds.ts';
import type { Plant } from './airportPlan.ts';
import { HAND_FONT, SANS_FONT, words } from './boneyardKit.ts';
import { clear, raised, shade } from './civicKit.ts';
import { Frame, Kit, box, hangCell, solid, solidRing, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P3 } from './heroFaces.ts';
import { paint } from './heroLinqKit.ts';
import { std } from './heroParisKit.ts';
import { clearing, lanes } from './laneClear.ts';
import { fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { DATE, FAN, plant } from './plantingKit.ts';
import { plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { BLACK, WHITE, balustrade, bronze, bulbString, candelabra, fourInARow, gardenChair, hoop, mast, parkBench, parkTable, sail, slab, tossBoard, umbrella } from './townSquareParkKit.ts';
import * as T from './townSquareParkPlan.ts';

const O = T.PARK.origin;
type P2 = readonly [number, number];
const L = ([x, z]: T.Pt): [number, number] => [x - O.x, z - O.z];
const ring = (r: readonly T.Pt[]): [number, number][] => r.map(L);
const up = (p: T.Pt, y: number): P3 => [p[0] - O.x, y, p[1] - O.z];
const F = (s: T.Seat): Frame => new Frame(s.x - O.x, s.z - O.z, s.yaw);
const GREEN = 0x3e5a33;
const STONE = 0xb39a80;

/** A face that looks the way `n` points, whichever way round its corners were given. */
function face(f: Faces, a: P3, c: P3, d: P3, e: P3, n: P3, color: number): void {
  const [p, q] = [[c[0] - a[0], c[1] - a[1], c[2] - a[2]], [e[0] - a[0], e[1] - a[1], e[2] - a[2]]];
  const dot = (p[1] * q[2] - p[2] * q[1]) * n[0] + (p[2] * q[0] - p[0] * q[2]) * n[1] + (p[0] * q[1] - p[1] * q[0]) * n[2];
  if (dot >= 0) f.quad(a, c, d, e, color, 0, 0, 0, 0);
  else f.quad(e, d, c, a, color, 0, 0, 0, 0);
}
/** The four walls of a block as one stands before each: front, left, back, right; `w` wide, `d` deep behind its front. */
const round = (K: Frame, w: number, d: number): [Frame, Frame, Frame, Frame] => {
  const at = (u: number, v: number, turn: number): Frame => new Frame(...K.g(u, v), K.yaw + turn);
  return [K, at(0, -d, -Math.PI / 2), at(w, -d, Math.PI), at(w, 0, Math.PI / 2)];
};

// ---- the ground, the water

function* ground(b: DistrictBuilder): Generator<string> {
  const { x0, x1, z0, z1 } = T.PARK.site;
  plazaFloors(b, [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]]], { base: '#b3a794', joint: '#968a78', along: [1, 0], slabs: 14, metres: 6, pattern: 'running' }, 0.012);
  yield 'park pavers';
  // the red stamped floor along the road, and the pale round the lawn
  plazaFloors(b, [[[x0, 5181.6], [-405, 5181.6], [-394, 5190], [-390, 5203.6], [-397, 5210.6], [x0, 5210.6]]], { base: '#c08468', joint: '#a56c54', along: [0.9, 0.44], slabs: 4, metres: 5.2 }, 0.018);
  yield 'park red floor';
  const k = Kit.of(b, 'block');
  const turf = b.res.geometry(flat(ring(T.LAWN), 0.024, 2.6));
  turf.setAttribute('color', new THREE.BufferAttribute(new Float32Array(turf.getAttribute('position').count * 3).fill(1), 3));
  const lawn = new THREE.Mesh(turf, lawnMat());
  lawn.receiveShadow = true;
  b.add(lawn);
  const edge = [...T.LAWN, T.LAWN[0]];
  const out = T.beside(edge, 0.16);
  for (let i = 1; i < edge.length; i++) face(k.plain, up(edge[i - 1], 0.03), up(edge[i], 0.03), up(out[i], 0.03), up(out[i - 1], 0.03), [0, 1, 0], 0xcfc6b4);
  yield 'park lawn';
  // the ponds: a pale basin's rim, the water in it, dark under the bridge
  yield 'park lawn edge';
  const wet = new Faces();
  for (const r of [T.POND_A, T.POND_B, T.UNDER]) wet.flat(ring(r), 0.06, true, 0x9fc4bd, 0.6);
  const water = b.res.material(waterMaterial(b.res, true, { color: 0x7fb0a6 }));
  water.emissive.setHex(0x1f7f80);
  b.nightGlow(water, 0.02, 0.32);
  const sheet = wet.mesh(b, water, false);
  if (sheet) { sheet.userData.dynamic = true; sheet.onBeforeRender = driftWater; }
  yield 'park water';
  for (const r of [T.POND_A, T.POND_B]) {
    const [inner, outer] = [[...r, r[0]], T.beside([...r, r[0]], 0.34)];
    for (let i = 1; i < inner.length; i++) {
      if (r === T.POND_A ? i === 20 : i === 1) continue; // (the bridge's side)
      const [a, c, d, e] = [L(inner[i - 1]), L(inner[i]), L(outer[i]), L(outer[i - 1])];
      face(k.plain, [a[0], 0.2, a[1]], [c[0], 0.2, c[1]], [d[0], 0.2, d[1]], [e[0], 0.2, e[1]], [0, 1, 0], WHITE);
      face(k.plain, [e[0], 0, e[1]], [d[0], 0, d[1]], [d[0], 0.2, d[1]], [e[0], 0.2, e[1]], [e[0] - a[0], 0, e[1] - a[1]], WHITE);
    }
  }
  yield 'park ponds';
}

function* waterfall(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const rock = std(b, { vertexColors: true, roughness: 0.9 });
  for (const [i, [x, z, y, w, h, d]] of T.ROCKS.entries()) {
    const tone = [[0x9a7a66, 0xe0bfa4], [0xa38270, 0xe6c8ae], [0x8f7264, 0xd6b49b]][i % 3];
    const me = new THREE.Mesh(b.res.geometry(boulder(i * 1.7 + 2, w / 2, h * 0.78, d / 2, tone[0], tone[1], i < 6 ? 5 : 3).rotateY(i * 1.1).translate(x - O.x, y + h * 0.3, z - O.z)), rock);
    me.castShadow = me.receiveShadow = true;
    b.add(me);
    b.collider(x - O.x - w * 0.32, x - O.x + w * 0.32, z - O.z - d * 0.32, z - O.z + d * 0.32, 0, h, false);
    if (i % 4 === 3) yield 'park rocks';
  }
  const had = new Set(b.scene.children);
  falls(b, T.FALLS.map((f) => ({ ...f, x: f.x - O.x, z: f.z - O.z })));
  for (const c of b.scene.children) if (!had.has(c)) c.userData.dynamic = true;
  yield 'park falls';
  const S = new Frame(T.STATUE.x - O.x, T.STATUE.z - O.z, T.STATUE.yaw);
  const patina = std(b, { color: 0x4f7a6a, roughness: 0.55, metalness: 0.55 });
  for (const g of bronze(S, T.STATUE.y)) { const me = new THREE.Mesh(b.res.geometry(g), patina); me.castShadow = true; b.add(me); }
  yield 'park bronze';
  balustrade(b, k, ring(T.RAIL_A));
  yield 'park rail';
  balustrade(b, k, ring(T.RAIL_B));
  yield 'park rail 2';
  for (const line of T.IRON) {
    const pts = ring(line);
    for (let i = 1; i < pts.length; i++) {
      const [[ax, az], [cx, cz]] = [pts[i - 1], pts[i]];
      const l = Math.hypot(cx - ax, cz - az);
      const G = new Frame(ax, az, Math.atan2(-(cz - az), cx - ax));
      for (const y of [0.12, 0.84]) box(k.plain, G, 0, l, y, y + 0.035, -0.018, 0.018, BLACK);
      for (let j = 0, n = Math.max(1, Math.round(l / 0.14)); j <= n; j++) k.plain.bar(G.p((j * l) / n, 0, 0), G.p((j * l) / n, j % 6 ? 0.9 : 1, 0), j % 6 ? 0.018 : 0.045, BLACK);
      solid(b, G, 0, l, -0.06, 0.06, 0, 0.95, true);
    }
  }
  yield 'park iron';
  const mark = new Set(b.root.children);
  palms(b, T.SAGOS.map(([x, z, h]) => [x - O.x, z - O.z, h, 'sago'] as const), 11);
  for (const c of b.root.children) if (!mark.has(c)) c.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  yield 'park sagos';
}

function* bridge(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const B = T.BRIDGE;
  const P = (s: number, v: number, y: number): P3 => { const [x, z] = T.onBridge(s, v); return [x - O.x, y, z - O.z]; };
  const steps = [...[7, 6.2, 5.4, 4.6, 3.8, 2.9].map((s) => -s), ...Array.from({ length: 15 }, (_, i) => -B.arch + (i * 2 * B.arch) / 14), 2.9, 3.8, 4.6, 5.4, 6.2, 7];
  const under = (s: number): number => (Math.abs(s) >= B.arch - 1e-6 ? 0 : 0.04 + 0.8 * Math.sqrt(1 - (s / B.arch) ** 2));
  const out = B.half + 0.22;
  const side: P3 = [-B.dz, 0, B.dx];
  const floors: number[] = [];
  const walls: number[] = [];
  for (let i = 1; i < steps.length; i++) {
    const [s, t] = [steps[i - 1], steps[i]];
    const [ys, yt] = [T.deckY(s), T.deckY(t)];
    face(k.stone, P(s, -B.half, ys), P(s, B.half, ys), P(t, B.half, yt), P(t, -B.half, yt), [0, 1, 0], i % 2 ? 0xc4b7a2 : 0xbbae99);
    face(k.plain, P(s, -out, under(s)), P(s, out, under(s)), P(t, out, under(t)), P(t, -out, under(t)), [0, -1, 0], 0x6f685c);
    for (const q of [-1, 1]) {
      const n: P3 = [side[0] * q, 0, side[2] * q];
      const [v0, v1] = [q * B.half, q * out];
      face(k.plain, P(s, v1, under(s)), P(t, v1, under(t)), P(t, v1, yt + 0.17), P(s, v1, ys + 0.17), n, WHITE);
      face(k.plain, P(s, v0, ys), P(t, v0, yt), P(t, v0, yt + 0.17), P(s, v0, ys + 0.17), [-n[0], 0, -n[2]], WHITE);
      face(k.plain, P(s, v0, ys + 0.17), P(t, v0, yt + 0.17), P(t, v1, yt + 0.17), P(s, v1, ys + 0.17), [0, 1, 0], WHITE);
      // the iron on it: two rails, bars, a curl between every other pair
      const v = q * (B.half + 0.11);
      for (const h of [0.27, 1.12]) k.plain.bar(P(s, v, ys + h), P(t, v, yt + h), h > 1 ? 0.05 : 0.03, BLACK);
      const m = Math.max(1, Math.round((t - s) / 0.15));
      for (let j = 0; j < m; j++) {
        const at = s + ((t - s) * (j + 0.5)) / m;
        const y = T.deckY(at);
        k.plain.bar(P(at, v, y + 0.17), P(at, v, y + 1.12), 0.018, BLACK);
        if (j % 2) for (const [d, e] of [[-1, 0], [0, 1], [1, 0], [0, -1]].map((p, z, all) => [p, all[(z + 1) % 4]])) k.plain.bar(P(at + d[0] * 0.07, v, y + 0.72 + d[1] * 0.16), P(at + e[0] * 0.07, v, y + 0.72 + e[1] * 0.16), 0.016, BLACK);
      }
      const [a, c] = [T.onBridge(s, v), T.onBridge(t, v)];
      walls.push(a[0], a[1], c[0], c[1], 0.12, 0, ys + 1.15, 0, yt + 1.15);
    }
    const [a, c, d, e] = [T.onBridge(s, B.half), T.onBridge(s, -B.half), T.onBridge(t, -B.half), T.onBridge(t, B.half)];
    floors.push(a[0], a[1], ys, c[0], c[1], ys, d[0], d[1], yt, e[0], e[1], yt);
  }
  for (const s of [-7, 7]) for (const q of [-1, 1]) {
    const [x, z] = L(T.onBridge(s, q * (B.half + 0.11)));
    const yaw = Math.atan2(B.dx, B.dz);
    k.plain.box(x, 0.6, z, 0.46, 1.2, 0.46, yaw, WHITE, false);
    k.plain.box(x, 1.25, z, 0.58, 0.1, 0.58, yaw, WHITE);
    b.collider(x - 0.27, x + 0.27, z - 0.27, z + 0.27, 0, 1.3, true);
  }
  b.raised.push({ floors, walls });
  yield 'park bridge';
}

// ---- the stands

const pizzeria: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#ffe2b4' : '#8a7a64', 0, 0, w, h);
  fill(g, dark ? '#c98a52' : '#5d4a39', 0, h * 0.62, w, h * 0.38);
  for (let i = 0; i < 4; i++) { fill(g, '#15181a', w * (0.03 + i * 0.245), h * 0.05, w * 0.21, h * 0.3); fill(g, ['#d8452f', '#e9b23c', '#3f8f4f', '#d8452f'][i], w * (0.045 + i * 0.245), h * 0.08, w * 0.07, h * 0.16); for (let j = 0; j < 4; j++) fill(g, '#e9e4d8', w * (0.13 + i * 0.245), h * (0.09 + j * 0.055), w * 0.09, h * 0.02); }
  for (let i = 0; i < 9; i++) fill(g, i % 3 ? '#6fb3a8' : '#f1efe6', w * (0.04 + i * 0.03), h * (0.5 - (i % 2) * 0.05), w * 0.024, h * 0.12);
  g.fillStyle = '#e4a63a';
  for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(w * (0.45 + i * 0.14), h * 0.66, w * 0.058, h * 0.05, 0, 0, Math.PI * 2); g.fill(); }
  fill(g, '#1b1d1f', 0, 0, w * 0.012, h); fill(g, '#1b1d1f', w * 0.988, 0, w * 0.012, h); fill(g, '#1b1d1f', w * 0.494, 0, w * 0.012, h);
};
const pane: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#f4d6a2' : '#4d5f66', 0, 0, w, h);
  g.fillStyle = dark ? 'rgba(255,245,220,0.35)' : 'rgba(200,220,228,0.28)';
  g.beginPath(); g.moveTo(w * 0.1, h); g.lineTo(w * 0.45, 0); g.lineTo(w * 0.65, 0); g.lineTo(w * 0.3, h); g.fill();
  g.strokeStyle = '#1b1d1f'; g.lineWidth = w * 0.06; g.strokeRect(0, 0, w, h);
};
const fries = (n: number): Paint => (g, w, h, dark) => {
  fill(g, ['#f3c338', '#f0ead8', '#3f9f8c'][n % 3], 0, 0, w, h);
  for (let i = 0; i < 26; i++) { g.save(); g.translate(w * (0.2 + ((i * 37) % 60) / 100), h * 0.62); g.rotate((((i * 53) % 70) - 35) / 70); fill(g, i % 3 ? '#e8a92c' : '#f8d873', -w * 0.018, -h * 0.42, w * 0.036, h * 0.42); g.restore(); }
  fill(g, '#c5362c', w * 0.24, h * 0.56, w * 0.5, h * 0.3);
  type(g, 'FRIES', w * 0.49, h * 0.71, w * 0.4, h * 0.14, { color: '#ffffff' });
  if (!dark) fill(g, 'rgba(20,20,20,0.12)', 0, 0, w, h);
  g.strokeStyle = '#a06a20'; g.lineWidth = w * 0.06; g.strokeRect(0, 0, w, h);
};
const stacked = (k: Kit, G: Frame, u0: number, u1: number, y0: number, y1: number, v: number): void => wall(k.stone, G, u0, v, u1, v, y0, y1, STONE);

function shop(b: DistrictBuilder, sort: string, label: string, at: P2, radius = 2.3): void {
  const sells = mallStore(sort, label);
  if (sells) b.shopSpots.push({ ...sells, position: b.toWorld(at[0], 0, at[1]), radius, label });
}

function* stands(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const glass = new Faces();
  {
    const Z = T.PIZZA;
    const K = new Frame(Z.x - O.x, Z.z - O.z, Z.yaw);
    const sides = round(K, Z.wide, Z.deep);
    box(k.plain, K, 0, Z.wide, 0, Z.h, -Z.deep, 0, WHITE, false);
    for (const [i, G] of sides.entries()) {
      const w = i % 2 ? Z.deep : Z.wide;
      stacked(k, G, 0, w, 0, i ? 0.9 : 0.95, 0.03);
      box(k.plain, G, -0.14, w + 0.14, 2.58, Z.h, 0, 0.14, 0xf6f4ee);
      box(k.plain, G, -0.3, w + 0.3, Z.h, Z.h + 0.09, -0.02, 0.32, 0xe8e6de);
      // the terrace on its roof, behind green glass
      glass.quad(G.p(0, Z.h + 0.12, 0.05), G.p(w, Z.h + 0.12, 0.05), G.p(w, Z.h + 1.1, 0.05), G.p(0, Z.h + 1.1, 0.05), 0x7fa07c, 0, 0, 0, 0);
      box(k.metal, G, 0, w, Z.h + 1.1, Z.h + 1.15, 0.02, 0.08, 0x5f6b5e);
      for (let u = 0; u <= w + 0.01; u += w / Math.round(w / 1.6)) box(k.metal, G, u - 0.025, u + 0.025, Z.h + 0.09, Z.h + 1.12, 0.02, 0.07, 0x5f6b5e, false);
    }
    // the counter: an opening the width of the front, a shelf, the lit kitchen behind
    hangCell(k.art, k.art.cell(300, 142, pizzeria), K, 2.42, 1, 3.1, 1.46, 0.05);
    box(k.plain, K, 0.82, 4.04, 0.93, 1, 0, 0.42, 0xdedad0);
    box(k.lamp, K, 0.9, 3.96, 2.5, 2.54, 0.02, 0.1, 0xfff0cf, false);
    box(k.stone, K, -0.12, 0.78, 0, Z.h + 1.2, -0.5, 0.2, STONE, false);
    raised(k, K, words("Nonna's", HAND_FONT, 1.18, 0.5), 1.62, 2.97, 0.15, 0.05, 0x1f7a3c, 0x14502a);
    raised(k, K, words('MY', SANS_FONT, 0.36, 0.2), 2.44, 2.92, 0.15, 0.05, 0x1d1e20, 0x1d1e20);
    raised(k, K, words('PIZZA', SANS_FONT, 1.12, 0.42), 3.3, 2.94, 0.15, 0.05, 0xc4262e, 0x7f171d);
    for (const [i, c] of [0x1f7a3c, 0xf4f3ee, 0xc4262e].entries()) box(k.lamp, K, 2.8 + i * 0.34, 3.14 + i * 0.34, 3.2, 3.27, 0.14, 0.18, c, false);
    for (const u of [2, 4.4, 6.8]) hangCell(k.art, k.art.cell(90, 100, pane), sides[1], u, 1.05, 1.5, 1.4, 0.05);
    hangCell(k.art, k.art.cell(90, 100, pane), sides[3], 6.5, 1.05, 1.5, 1.4, 0.05);
    box(k.plain, sides[3], 2.2, 3.2, 0, 2.15, 0, 0.05, 0x3a3f3c, false);
    solid(b, K, -0.12, Z.wide, -Z.deep, 0.05, 0, Z.h + 1.1);
    for (const u of [1.5, 3.2]) shop(b, 'restaurant', "Nonna's My Pizza", K.g(u, 1.25), 1.7);
    b.light(0xffe2b0, 16, 11, ...K.p(2.4, 2.3, 1.6), 0.05);
  }
  yield 'park pizza';
  {
    const { r } = T.POTATO;
    const [cx, cz] = L([T.POTATO.x, T.POTATO.z]);
    const [reach, half] = [r * Math.cos(Math.PI / 8), r * Math.sin(Math.PI / 8)];
    const [OCHRE, DEEP, COPPER] = [0xcf9440, 0xa9702a, 0xc9805a];
    const corner = (i: number, q: number, y: number): P3 => [cx + Math.cos((i + 0.5) * (Math.PI / 4)) * q, y, cz + Math.sin((i + 0.5) * (Math.PI / 4)) * q];
    for (let i = 0; i < 8; i++) {
      const [c, s] = [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)];
      const G = new Frame(cx + c * reach, cz + s * reach, Math.atan2(c, s));
      wall(k.plain, G, -half, 0, half, 0, 0, 2.75, OCHRE);
      box(k.plain, G, -half + 0.12, half - 0.12, 0.12, 0.88, 0, 0.03, DEEP, false);
      for (const u of [-0.42, 0, 0.42]) { box(k.plain, G, u - 0.15, u + 0.15, 0.24, 0.76, 0.03, 0.045, 0x4a3420, false); box(k.plain, G, u - 0.02, u + 0.02, 0.24, 0.76, 0.045, 0.06, OCHRE, false); }
      if (i === 2) hangCell(k.art, k.art.cell(90, 180, (g, w, h) => { fill(g, '#8a5a22', 0, 0, w, h); fill(g, '#1f8a72', w * 0.16, h * 0.08, w * 0.68, h * 0.7); type(g, 'STAFF', w / 2, h * 0.3, w * 0.5, h * 0.06, { color: '#ffffff' }); }), G, 0, 0.02, 1, 2.1, 0.05);
      else for (const [j, u] of [-0.58, 0, 0.58].entries()) hangCell(k.art, k.art.cell(72, 116, fries((i + j) % 3)), G, u, 0.98, 0.54, 1.2, 0.05);
      box(k.plain, G, -half, half, 0.88, 0.97, 0, i === 6 || i === 5 || i === 7 ? 0.36 : 0.08, 0xe9dfc8);
      box(k.plain, G, -half, half, 2.3, 2.75, 0, 0.05, 0xe9c98a, false);
      const [a, d] = [corner(i - 1, r + 0.55, 2.72), corner(i, r + 0.55, 2.72)];
      const [ta, td] = [corner(i - 1, 0.55, 3.72), corner(i, 0.55, 3.72)];
      face(k.metal, a, d, td, ta, [c, 1, s], shade(COPPER, i % 2 ? 0.95 : 1));
      face(k.plain, a, d, corner(i, r - 0.1, 2.75), corner(i - 1, r - 0.1, 2.75), [0, -1, 0], 0xf1ead8);
      for (let j = 0; j <= 4; j++) { const t = j / 4; const mix = (p: P3, q: P3): P3 => [p[0] + (q[0] - p[0]) * t, p[1] + 0.02, p[2] + (q[2] - p[2]) * t]; k.metal.bar(mix(a, d), mix(ta, td), 0.035, shade(COPPER, 0.86)); }
      face(k.plain, corner(i - 1, 0.5, 3.6), corner(i, 0.5, 3.6), corner(i, 0.5, 4), corner(i - 1, 0.5, 4), [c, 0, s], 0xf1ead8);
      const tip: P3 = [cx, 4.45, cz];
      k.metal.tri(corner(i, 0.68, 4), corner(i - 1, 0.68, 4), tip, COPPER);
      const [px, , pz] = corner(i, r + 0.02, 0);
      k.plain.post(px, pz, 0.1, 0, 2.75, WHITE, 8);
    }
    k.metal.post(cx, cz, 0.05, 4.4, 5.05, 0xb5714c, 6, 0.01);
    const N = new Frame(cx, cz - reach, Math.PI);
    box(k.plain, N, -0.98, 0.98, 2.3, 2.76, 0.05, 0.14, 0x1f8f86);
    raised(k, N, words('Potato Corner', SANS_FONT, 1.62, 0.3), 0, 2.53, 0.15, 0.03, 0xfff6e2, 0x0f5c55);
    solidRing(b, Array.from({ length: 8 }, (_, i) => { const p = corner(i, r + 0.05, 0); return [p[0], p[2]] as const; }), 0, 2.8);
    shop(b, 'fries', 'Potato Corner', [cx, cz - reach - 1.2]);
    b.light(0xffd9a0, 12, 9, cx, 2.4, cz - reach - 1, 0.05);
  }
  yield 'park potato';
  {
    const W = T.WASH;
    const K = new Frame(W.x1 - O.x, W.z1 - O.z, Math.PI / 2); // (as one stands before its east wall: from the south end)
    const [deep, wide] = [W.x1 - W.x0, W.z1 - W.z0];
    const sides = round(K, wide, deep);
    box(k.plain, K, 0, wide, 0, W.h, -deep, 0, 0xe7e2d6, false);
    for (const [i, G] of sides.entries()) {
      const w = i % 2 ? deep : wide;
      box(k.plain, G, -0.12, w + 0.12, W.h - 0.35, W.h, 0, 0.12, 0xf3f0e8);
      box(k.plain, G, 0, w, 0, 0.3, 0, 0.05, 0x9d968a, false);
      if (i === 2) continue; // (the garage's side)
      glass.quad(G.p(0, W.h, 0.02), G.p(w, W.h, 0.02), G.p(w, W.h + 1, 0.02), G.p(0, W.h + 1, 0.02), 0x86a78a, 0, 0, 0, 0);
      box(k.metal, G, 0, w, W.h + 1, W.h + 1.05, 0, 0.05, 0x5f6b5e);
    }
    // the way in: a deep opening in a wall of stacked stone, the word over it
    const at = 8.3;
    box(k.stone, K, at - 2.6, at + 2.6, 0, W.h - 0.36, 0, 0.42, STONE, false);
    for (const [u, mark] of [[-1.15, 'WOMEN'], [1.15, 'MEN']] as const) hangCell(k.art, k.art.cell(100, 200, (g, w, h, dark) => { fill(g, dark ? '#4b4338' : '#25221e', 0, 0, w, h); fill(g, dark ? '#e8d3a4' : '#5b5348', w * 0.1, h * 0.05, w * 0.8, h * 0.95); fill(g, '#6a4b31', w * 0.2, h * 0.12, w * 0.6, h * 0.88); type(g, mark, w / 2, h * 0.34, w * 0.42, h * 0.05, { color: '#ffffff' }); }), K, at + u, 0.02, 1.15, 2.3, 0.44);
    raised(k, K, words('RESTROOMS', SANS_FONT, 2.6, 0.32), at, 2.95, 0.42, 0.06, 0xffffff, 0xb8bcc0);
    for (const u of [2.4, 13.2]) hangCell(k.art, k.art.cell(90, 100, pane), K, u, 1.1, 1.5, 1.5, 0.05);
    for (const u of [3, 6.4, 9.8]) hangCell(k.art, k.art.cell(90, 100, pane), sides[3], u, 1.1, 1.6, 1.5, 0.05);
    solid(b, K, 0, wide, -deep, 0.05, 0, W.h + 1);
    solid(b, K, at - 2.6, at + 2.6, 0, 0.42, 0, W.h - 0.36);
    shop(b, 'toilets', 'Park Restrooms', K.g(at, 1.6), 2.2);
    b.light(0xfff0d8, 10, 9, ...K.p(at, 2.6, 1.6), 0.05);
  }
  const mesh = glass.mesh(b, clear(b, 0x8fae8c, 0.42), false);
  if (mesh) mesh.renderOrder = 2;
  yield 'park restrooms';
}

const music = (n: number): Paint => (g, w, h, dark) => {
  const c = g.createLinearGradient(0, 0, 0, h);
  c.addColorStop(0, dark ? '#2c4fb8' : '#24439c'); c.addColorStop(1, dark ? '#1c2f86' : '#182a70');
  g.fillStyle = c; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(235,240,255,0.75)'; g.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * (0.42 + i * 0.035) + Math.sin((x / w) * 3 + n * 2.1) * h * 0.09); g.stroke(); }
  for (let i = 0; i < 6; i++) {
    const [x, y] = [w * (0.12 + ((i * 29 + n * 17) % 76) / 100), h * (0.12 + ((i * 41 + n * 23) % 74) / 100)];
    g.fillStyle = i % 3 ? '#f4f6ff' : '#e25a9a';
    if (i % 2) { g.beginPath(); g.ellipse(x, y, w * 0.055, h * 0.022, -0.4, 0, Math.PI * 2); g.fill(); g.fillRect(x + w * 0.04, y - h * 0.13, w * 0.016, h * 0.13); }
    else for (let a = 0; a < 4; a++) { g.save(); g.translate(x, y); g.rotate((a * Math.PI) / 4); g.fillRect(-w * 0.055, -0.8, w * 0.11, 1.6); g.restore(); }
  }
};
function* bandstand(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const { r, floor, h } = T.BAND;
  const [cx, cz] = L([T.BAND.x, T.BAND.z]);
  const corner = (i: number, q: number, y: number): P3 => [cx + Math.cos((i + 0.5) * (Math.PI / 4)) * q, y, cz + Math.sin((i + 0.5) * (Math.PI / 4)) * q];
  const flatRing = (q: number): P2[] => Array.from({ length: 8 }, (_, i) => { const p = corner(i, q, 0); return [p[0], p[2]] as const; });
  k.plain.prism(flatRing(r + 0.75), 0, 0.15, 0xc9bfae);
  k.plain.prism(flatRing(r + 0.42), 0.15, floor, 0xa8553c);
  solidRing(b, flatRing(r + 0.75), 0, 0.15, false);
  solidRing(b, flatRing(r + 0.42), 0, floor, false);
  const [reach, half] = [r * Math.cos(Math.PI / 8), r * Math.sin(Math.PI / 8)];
  const top = floor + h;
  for (let i = 0; i < 8; i++) {
    const [c, s] = [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)];
    const G = new Frame(cx + c * reach, cz + s * reach, Math.atan2(c, s));
    const [px, , pz] = corner(i, r, 0);
    k.plain.post(px, pz, 0.17, floor, floor + 0.3, WHITE, 12, 0.15);
    k.plain.post(px, pz, 0.125, floor + 0.3, top - 0.14, WHITE, 12, 0.11);
    k.plain.box(px, top - 0.07, pz, 0.36, 0.14, 0.36, 0, WHITE);
    b.collider(px - 0.18, px + 0.18, pz - 0.18, pz + 0.18, 0, top, true);
    box(k.plain, G, -half - 0.08, half + 0.08, top, top + 0.42, -0.16, 0.16, WHITE);
    box(k.plain, G, -half - 0.3, half + 0.3, top + 0.42, top + 0.56, -0.2, 0.62, WHITE);
    // bulbs along the eave, inside and out
    for (let j = 0; j < 7; j++) { const [x, z] = G.g(-half - 0.1 + ((half + 0.1) * 2 * j) / 6, 0.6); k.lamp.post(x, z, 0.02, top + 0.31, top + 0.37, 0xfff3d8, 5, 0.05); k.lamp.post(x, z, 0.05, top + 0.37, top + 0.42, 0xfff3d8, 5, 0.02); }
    // the roof: a low slope, a drum with small windows, a second slope
    const [a, d] = [corner(i - 1, r + 1, top + 0.54), corner(i, r + 1, top + 0.54)];
    const [ta, td] = [corner(i - 1, 1.25, top + 1.5), corner(i, 1.25, top + 1.5)];
    face(k.plain, a, d, td, ta, [c, 1, s], shade(0x4d4a49, i % 2 ? 0.93 : 1));
    for (const t of [0.2, 0.4, 0.6, 0.8]) { const mix = (p: P3, q: P3): P3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + 0.012, p[2] + (q[2] - p[2]) * t]; k.plain.bar(mix(a, ta), mix(d, td), 0.03, 0x3b3939); }
    face(k.plain, corner(i - 1, 1.2, top + 1.4), corner(i, 1.2, top + 1.4), corner(i, 1.2, top + 2.05), corner(i - 1, 1.2, top + 2.05), [c, 0, s], WHITE);
    const Y = new Frame(cx + c * 1.12, cz + s * 1.12, Math.atan2(c, s));
    box(k.lamp, Y, -0.3, 0.3, top + 1.58, top + 1.92, 0, 0.03, 0xffe2ae, false);
    k.plain.tri(corner(i, 1.6, top + 2.05), corner(i - 1, 1.6, top + 2.05), [cx, top + 2.85, cz], shade(0x4d4a49, i % 2 ? 0.93 : 1));
    if (i % 2) { const [x, , z] = corner(i, r + 0.1, 0); k.plain.box(x, top + 0.98, z, 0.5, 0.5, 0.5, 0.4, WHITE, false); k.plain.post(x, z, 0.44, top + 1.23, top + 2.1, 0xd9946c, 8, 0.02); }
    // the wall behind the players: three sides of it, blue below, two posters over them
    if (i < 4 || i > 6) continue;
    box(k.plain, G, -half + 0.08, half - 0.08, floor, top, -0.1, 0.02, WHITE);
    const I = new Frame(cx + c * (reach - 0.1), cz + s * (reach - 0.1), Math.atan2(c, s) + Math.PI);
    for (let j = 0; j < 3; j++) hangCell(k.art, k.art.cell(92, 262, music(i * 3 + j)), I, (j - 1) * 0.76, floor + 0.1, 0.72, 2.05, 0.03);
    hangCell(k.art, k.art.cell(260, 84, (g, w, q) => { fill(g, '#8c2f34', 0, 0, w, q); fill(g, '#26356f', 0, 0, w * 0.32, q); for (let n = 0; n < 9; n++) fill(g, '#f3efe4', w * (0.04 + (n % 3) * 0.09), q * (0.18 + Math.floor(n / 3) * 0.26), 5, 5); type(g, ['MUSIC IN', 'TOWN SQUARE', 'EVERY'][i - 4], w * 0.66, q * 0.36, w * 0.56, q * 0.26, { color: '#ffffff' }); type(g, ['THE PARK', 'SESSIONS', 'WEEKEND'][i - 4], w * 0.66, q * 0.68, w * 0.56, q * 0.26, { color: '#f0cf7a' }); }), I, 0, floor + 2.28, 2.2, 0.7, 0.03);
    box(k.lamp, I, -0.9, 0.9, top - 0.16, top - 0.1, 0.03, 0.14, 0xfff2d8, false);
    solid(b, G, -half, half, -0.12, 0.05, 0, top);
  }
  k.plain.post(cx, cz, 0.03, top + 2.8, top + 3.5, BLACK, 6, 0.008);
  k.plain.flat(flatRing(r + 0.05).map(([x, z]) => [x, z] as const), top + 0.4, false, 0xf4eee0);
  // two microphones, two stands with notes, the boxes they play through
  const at = (dx: number, dz: number): [number, number] => [cx + dx, cz + dz];
  for (const [x, z] of [at(-0.2, -0.7), at(1.5, 0.75)]) {
    k.metal.post(x, z, 0.13, floor, floor + 0.03, BLACK, 10);
    k.metal.post(x, z, 0.012, floor, floor + 1.42, 0x9aa0a6, 6);
    k.metal.bar([x, floor + 1.42, z], [x - 0.24, floor + 1.5, z - 0.24], 0.02, 0x9aa0a6);
    k.plain.box(x - 0.27, floor + 1.51, z - 0.27, 0.06, 0.07, 0.06, 0.7, BLACK);
  }
  for (const [x, z] of [at(-1.7, 0.7), at(0.3, -2.1)]) { k.plain.box(x, floor + 0.36, z, 0.5, 0.72, 0.42, 0.78, BLACK, false); k.plain.box(x + 0.16, floor + 0.36, z + 0.16, 0.4, 0.6, 0.02, 0.78, 0x3a3c40, false); b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, floor + 0.72, true); }
  b.light(0xfff0d0, 26, 12, cx, top - 0.3, cz, 0.05);
  yield 'park bandstand';
}

// ---- what stands about

function* furniture(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  for (const c of T.CHAIRS) gardenChair(b, k, F(c), c.color);
  yield 'park chairs';
  for (const s of T.BENCHES) { parkBench(b, k, F(s)); umbrella(k, F(s), 0, -0.62, 1.32, 2.72); }
  yield 'park benches';
  for (const [i, [x, z, yaw]] of T.TABLES.entries()) { parkTable(b, k, new Frame(x - O.x, z - O.z, yaw)); if (i % 4 === 3) yield 'park tables'; }
  for (const s of T.FOURS) fourInARow(b, k, F(s));
  for (const s of T.BOARDS) tossBoard(b, k, F(s), s.color);
  for (const [x, z, c] of T.HOOPS) hoop(k, x - O.x, z - O.z, c);
  shop(b, 'games', 'Lawn Games', L(T.GAMES), 2.2);
  yield 'park games';
  for (const p of T.CANDLES) candelabra(b, k, ...L(p));
  const [mx, mz] = [-393, 5188];
  for (const p of T.MASTS) mast(b, k, ...L(p), Math.atan2(mx - p[0], mz - p[1]));
  for (const [i, j] of T.STRINGS) {
    const [a, c] = [L(T.MASTS[i]), L(T.MASTS[j])];
    bulbString(k, [a[0], 5.2, a[1]], [c[0], 5.2, c[1]], 0.05 * Math.hypot(a[0] - c[0], a[1] - c[1]));
  }
  yield 'park lamps';
  for (const p of T.BOLLARDS) {
    const [x, z] = L(p);
    k.plain.post(x, z, 0.2, 0, 0.78, 0xa85a45, 14);
    k.plain.post(x, z, 0.175, 0.78, 0.82, 0x8d4938, 14);
    k.plain.post(x, z, 0.2, 0.82, 0.94, 0xa85a45, 14, 0.17);
    b.collider(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 0.94, true);
  }
  yield 'park bollards';
  yield* plant(b, [...T.PALMS.flatMap(([x, z, h]) => [DATE, x, z, h]), ...T.FAT.flatMap(([x, z, h]) => [DATE, x, z, h]), ...T.FANS.flatMap(([x, z, h]) => [FAN, x, z, h])], O);
  // the round bed each palm of the rows stands in
  for (const [x, z] of T.PALMS) k.plain.post(x - O.x, z - O.z, 0.95, 0, 0.035, 0xcdb48f, 16);
  const beds: Plant[] = [];
  for (const [i, [x, z, r]] of T.BEDS.entries()) {
    k.plain.post(x - O.x, z - O.z, r + 0.28, 0, 0.05, 0xb79a76, 14);
    for (let j = 0; j < 4; j++) beds.push({ x: x + Math.cos(j * 1.9 + i) * r * 0.55, z: z + Math.sin(j * 1.9 + i) * r * 0.55, palm: false, r: 0.3 + ((i + j) % 3) * 0.12, seed: i * 7 + j });
  }
  yield* buildBeds(b, beds, [O.x, O.z]);
}

// ---- the children's park

function* play(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  k.plain.flat(ring(T.PLAY), 0.032, true, 0x35594c);
  // rounds of other greens in it
  for (const [x, z, r, c] of [[-376.6, 5212.4, 3.2, 0x3f6b59], [-369.9, 5208.6, 1.7, 0x4b7a4c], [-378.4, 5219.4, 1.9, 0x4b7a4c], [-370.6, 5220, 1.6, 0x2c4d45]] as const) k.plain.flat(Array.from({ length: 22 }, (_, i): P2 => [x - O.x + Math.cos((i * Math.PI) / 11) * r, z - O.z + Math.sin((i * Math.PI) / 11) * r]), 0.036, true, c);
  // the hills, with orange balls half sunk in them
  for (const [n, [x, z, r, h]] of T.HILLS.entries()) {
    const [cx, cz] = L([x, z]);
    const at = (i: number, j: number): P3 => { const q = j / 6; const a = (i * Math.PI) / 11; const w = r * q * (1 + 0.1 * Math.sin(a * 3 + n)); return [cx + Math.cos(a) * w, 0.03 + h * Math.cos((q * Math.PI) / 2) ** 1.4, cz + Math.sin(a) * w]; };
    for (let i = 0; i < 22; i++) for (let j = 0; j < 6; j++) {
      const mid = [Math.cos(((i + 0.5) * Math.PI) / 11), 1.2, Math.sin(((i + 0.5) * Math.PI) / 11)] as const;
      if (j) face(k.plain, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), [mid[0], mid[1], mid[2]], shade(0x4a7a45, 0.92 + ((i + j) % 2) * 0.08));
      else k.plain.tri(at(i + 1, 1), at(i, 1), at(0, 0), 0x4a7a45);
    }
    for (const [q, top] of [[0.82, 0.3], [0.62, 0.62], [0.36, 0.92]]) solidRing(b, Array.from({ length: 10 }, (_, i): P2 => [cx + Math.cos(i * 0.6283) * r * q, cz + Math.sin(i * 0.6283) * r * q]), 0, h * top, false);
    for (let i = 0; i < 4 + n; i++) { const a = i * 1.7 + n; const p = [cx + Math.cos(a) * r * 0.62, cz + Math.sin(a) * r * 0.62] as const; for (const [y0, y1, q0, q1] of [[0.5, 0.7, 0.23, 0.17], [0.7, 0.8, 0.17, 0.05]]) k.plain.post(p[0], p[1], q0, h * y0, h * y0 + (y1 - y0) * 0.9 + 0.02, 0xe0662a, 12, q1); }
  }
  yield 'park hills';
  // two slides down the big one, toward the middle
  {
    const [x, z, r, h] = T.HILLS[0];
    for (const [turn, w] of [[Math.PI + 0.32, 0.5], [Math.PI - 0.3, 0.42]] as const) {
      const G = new Frame(...L([x, z]), turn);
      const line = [[0.5, h + 0.02], [1.1, h - 0.12], [1.8, h * 0.62], [2.5, h * 0.3], [3.1, 0.2], [3.7, 0.14]] as const;
      for (let i = 1; i < line.length; i++) {
        slab(k.plain, G, -w, w, line[i], line[i - 1], 0.05, i % 2 ? 0xb87a68 : 0xb27462);
        for (const s of [-1, 1]) slab(k.plain, G, s * w - 0.05, s * w + 0.05, [line[i][0], line[i][1] + 0.16], [line[i - 1][0], line[i - 1][1] + 0.16], 0.16, 0xa56a59);
      }
      solid(b, G, -w - 0.05, w + 0.05, r * 0.8, 3.7, 0, 0.3, false);
      const [sx, sz] = G.g(0, 3.45);
      b.seat({ kind: 'bench', x: sx, y: 0, z: sz, h: 0.2, yaw: turn, furniture: true });
    }
  }
  yield 'park slides';
  // the cube of beams on its corner, strung with rope
  {
    const [cx, cz] = L([T.CLIMBER.x, T.CLIMBER.z]);
    const a = T.CLIMBER.half * 0.52;
    const spin = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 1, 1).normalize(), new THREE.Vector3(0, 1, 0));
    const at = (x: number, y: number, z: number): P3 => { const v = new THREE.Vector3(x * a, y * a, z * a).applyQuaternion(spin); return [cx + v.x, 0.2 + a * Math.sqrt(3) + v.y, cz + v.z]; };
    const [WOOD, ROPE] = [0xb47a3c, 0x8c3b34];
    const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z] as const)));
    for (const p of corners) for (let q = 0; q < 3; q++) {
      if (p[q] > 0) continue;
      const e = p.map((v, i) => (i === q ? 1 : v)) as [number, number, number];
      k.plain.bar(at(...p), at(...e), 0.17, WOOD);
      const mid = p.map((v, i) => (i === q ? 0 : v)) as [number, number, number];
      k.plain.bar(at(...(mid.map((v, i) => (i === q ? -0.09 : v)) as [number, number, number])), at(...(mid.map((v, i) => (i === q ? 0.09 : v)) as [number, number, number])), 0.2, 0x6d4a86);
      // from thirds of each beam to the knot in the middle, and across to the next
      for (const t of [-0.5, 0, 0.5]) { const o = p.map((v, i) => (i === q ? t : v)) as [number, number, number]; k.plain.bar(at(...o), at(...(o.map((v) => v * 0.34) as [number, number, number])), 0.026, ROPE); }
    }
    for (const s of [-1, 1]) for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) for (const t of [-1, 1]) {
      const p = [0, 0, 0], q = [0, 0, 0];
      p[i] = s * 0.34; p[j] = t * 0.34; q[i] = s * 0.34; q[j] = -t * 0.34;
      const third = 3 - i - j;
      for (const u of [-0.34, 0.34]) { p[third] = u; q[third] = u; k.plain.bar(at(p[0], p[1], p[2]), at(q[0], q[1], q[2]), 0.026, ROPE); }
    }
    for (const p of corners.filter((v) => v[0] + v[1] + v[2] === -1)) {
      const [x, y, z] = at(...p);
      k.plain.box(x, y - 0.1, z, 0.42, 0.5, 0.42, 0.6, 0x1f6b66);
      k.plain.post(x, z, 0.09, 0, y - 0.3, 0x1f6b66, 8);
      b.collider(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, y + 0.2, true);
    }
    b.collider(cx - 0.7, cx + 0.7, cz - 0.7, cz + 0.7, 0, 1.2, false);
    b.collider(cx - 0.35, cx + 0.35, cz - 0.35, cz + 0.35, 0, 2.2, false);
  }
  yield 'park rope cube';
  yield* ringOfMist(b, k);
  // the posts, cut at a slant, and the sails between them
  for (const [i, [x, z, h]] of T.POSTS.entries()) {
    const [px, pz] = L([x, z]);
    const r = 0.2;
    k.plain.post(px, pz, r, 0, h, 0xe9e6dd, 14);
    const n = 14;
    const lip = (j: number): P3 => { const a = (j * 2 * Math.PI) / n; return [px + Math.cos(a) * r, h + 0.16 + Math.cos(a) * 0.16, pz + Math.sin(a) * r]; };
    const foot = (j: number): P3 => { const a = (j * 2 * Math.PI) / n; return [px + Math.cos(a) * r, h, pz + Math.sin(a) * r]; };
    for (let j = 0; j < n; j++) { face(k.plain, foot(j), foot(j + 1), lip(j + 1), lip(j), [Math.cos(((j + 0.5) * 2 * Math.PI) / n), 0, Math.sin(((j + 0.5) * 2 * Math.PI) / n)], 0xe9e6dd); k.plain.tri(lip(j + 1), lip(j), [px, h + 0.16, pz], 0xd6d2c6); }
    if ((T.MOSAIC as readonly number[]).includes(i)) for (let y = 0, j = 0; y < 3.1; y += 0.155, j++) k.plain.post(px, pz, 0.4, y, y + 0.15, [0x1f8f8c, 0x2aa39a, 0x187a80, 0x35b3a4][(j * 7) % 4], 16);
    else k.plain.post(px, pz, 0.42, 0, 0.3, 0x8d6d58, 12);
    const q = (T.MOSAIC as readonly number[]).includes(i) ? 0.4 : 0.24;
    b.collider(px - q, px + q, pz - q, pz + q, 0, h, true);
  }
  const cloth = new Faces();
  for (const s of T.SAILS) {
    const pts = s.at.map(([p, y]): P3 => { const [x, z] = L([T.POSTS[p][0], T.POSTS[p][1]]); return [x, y, z]; });
    const mid = [0, 1, 2].map((i) => pts.reduce((t, p) => t + p[i], 0) / pts.length);
    // it stops short of each post, and a chain holds it
    const near = pts.map((p) => { const d = Math.hypot(p[0] - mid[0], p[2] - mid[2]); const t = 0.95 / d; return [p[0] + (mid[0] - p[0]) * t, p[1] + (mid[1] - p[1]) * t, p[2] + (mid[2] - p[2]) * t] as P3; });
    sail(cloth, near, s.color);
    near.forEach((p, i) => k.metal.bar(p, pts[i], 0.035, 0x8f9498));
  }
  const canvas = paint(b, { roughness: 0.9, side: THREE.DoubleSide }, 0.34, 0.03, 1);
  cloth.mesh(b, canvas, true);
  yield 'park sails';
  // the stone one sits on along the walk, the green slats round the south, the gates with holes in them
  const low = (line: readonly T.Pt[], h: number): void => {
    const pts = ring(line);
    for (let i = 1; i < pts.length; i++) {
      const [[ax, az], [cx, cz]] = [pts[i - 1], pts[i]];
      const l = Math.hypot(cx - ax, cz - az);
      const G = new Frame(ax, az, Math.atan2(-(cz - az), cx - ax));
      box(k.stone, G, -0.02, l + 0.02, 0, h, -0.2, 0.2, STONE, false);
      box(k.plain, G, -0.05, l + 0.05, h, h + 0.07, -0.25, 0.25, 0xcdbfa6);
      solid(b, G, 0, l, -0.22, 0.22, 0, h + 0.07, false);
    }
  };
  low(T.SITTING, 0.5);
  low(T.SLATS, 0.42);
  for (const p of T.along(T.SLATS, 0.13)) { const [x, z] = L([p.x, p.z]); const h = 1.15 + 0.22 * Math.sin((p.x + p.z) * 0.7); k.plain.box(x, 0.48 + h / 2, z, 0.05, h, 0.05, Math.atan2(-p.tz, p.tx), GREEN, false); }
  for (const [p, q] of ring(T.SLATS).slice(1).map((c, i) => [ring(T.SLATS)[i], c])) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); solid(b, new Frame(p[0], p[1], Math.atan2(-(q[1] - p[1]), q[0] - p[0])), 0, l, -0.06, 0.06, 0, 1.55, true); }
  const holes: Paint = (g, w, h) => { fill(g, '#3e5a33', 0, 0, w, h); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 46; i++) { g.beginPath(); g.arc(w * (0.06 + ((i * 37) % 88) / 100), h * (0.08 + ((i * 53) % 84) / 100), 3 + ((i * 7) % 4) * 2.4, 0, Math.PI * 2); g.fill(); } g.globalCompositeOperation = 'source-over'; };
  for (const [p, q] of T.GATES) {
    const [a, c] = [L(p), L(q)];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const G = new Frame(a[0], a[1], Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
    hangCell(k.art, k.art.cell(170, 116, holes), G, l / 2, 0.08, l, 1.05, 0);
    for (const u of [0, l]) box(k.plain, G, u - 0.04, u + 0.04, 0, 1.2, -0.04, 0.04, GREEN, false);
    box(k.plain, G, 0, l, 1.13, 1.18, -0.03, 0.03, GREEN);
    solid(b, G, 0, l, -0.05, 0.05, 0, 1.15, true);
  }
  // the board with the rules
  const R = new Frame(...L([-383.4, 5210.2]), -2.3);
  hangCell(k.art, k.art.cell(120, 170, (g, w, h) => { fill(g, '#24324a', 0, 0, w, h); fill(g, '#3f8f6a', 0, h * 0.12, w, h * 0.32); type(g, 'CHILDREN’S PARK', w / 2, h * 0.07, w * 0.86, h * 0.07, { color: '#f0c65a' }); type(g, 'DAWN TO DUSK', w / 2, h * 0.28, w * 0.7, h * 0.08, { color: '#ffffff' }); for (let i = 0; i < 7; i++) fill(g, '#dfe6ee', w * 0.12, h * (0.52 + i * 0.06), w * (0.5 + ((i * 3) % 4) * 0.08), 3); }), R, 0, 0.75, 0.72, 1.02, 0.03);
  for (const u of [-0.39, 0.39]) box(k.plain, R, u - 0.025, u + 0.025, 0, 1.82, -0.03, 0.025, BLACK, false);
  box(k.plain, R, -0.4, 0.4, 0.72, 1.8, -0.02, 0.02, BLACK, false);
  box(k.plain, R, -0.46, 0.46, 0, 0.04, -0.3, 0.3, BLACK, false);
  solid(b, R, -0.42, 0.42, -0.1, 0.1, 0, 1.8, true);
  yield 'park fences';
}

function* ringOfMist(b: DistrictBuilder, k: Kit): Generator<string> {
  const { r, from, to } = T.MIST;
  const [cx, cz] = L([T.MIST.x, T.MIST.z]);
  const at = (a: number, q: number, y: number): P3 => [cx + Math.cos(a) * q, y, cz + Math.sin(a) * q];
  const N = 20;
  k.plain.flat(Array.from({ length: 30 }, (_, i): P2 => [cx + Math.cos((i * Math.PI) / 15) * (r - 0.2), cz + Math.sin((i * Math.PI) / 15) * (r - 0.2)]), 0.042, true, 0x6d8f96);
  for (let i = 0; i < N; i++) {
    const [a, c] = [from + ((to - from) * i) / N, from + ((to - from) * (i + 1)) / N];
    const m = (a + c) / 2;
    const G = new Frame(cx + Math.cos(m) * r, cz + Math.sin(m) * r, Math.atan2(Math.cos(m), Math.sin(m)));
    const half = r * Math.tan((c - a) / 2) + 0.02;
    box(k.stone, G, -half, half, 0, 0.92, -0.2, 0.2, STONE, false);
    box(k.plain, G, -half - 0.03, half + 0.03, 0.92, 1, -0.26, 0.26, 0xcdbfa6);
    box(k.plain, G, -half * 0.92, half * 0.92, 0.36, 0.45, -0.68, -0.2, 0xd7ccb6);
    box(k.stone, G, -half * 0.92, half * 0.92, 0, 0.36, -0.6, -0.2, STONE, false);
    solid(b, G, -half, half, -0.2, 0.2, 0, 1, true);
    solid(b, G, -half * 0.92, half * 0.92, -0.68, -0.2, 0, 0.45, false);
    if (i % 3 === 1) { const [x, z] = G.g(0, -0.44); b.seat({ kind: 'bench', x, y: 0, z, h: 0.45, yaw: G.yaw + Math.PI }); }
    // the pergola: a round beam on posts, a board on edge over each
    for (const [q, y, w] of [[r + 0.55, 2.86, 0.14], [r - 0.35, 2.9, 0.1]]) k.plain.bar(at(a, q, y), at(c, q, y), w, GREEN);
    k.plain.bar(at(m, r - 1.05, 3.04), at(m, r + 1.15, 3.04), 0.09, 0x4d6b3f);
    if (i % 2 === 0) { const [x, , z] = at(m, r + 0.55, 0); k.plain.box(x, 1.45, z, 0.11, 2.9, 0.11, G.yaw, GREEN, false); b.collider(x - 0.08, x + 0.08, z - 0.08, z + 0.08, 0, 2.9, true); }
  }
  yield 'park ring';
  // jets out of the floor, and the mist round them
  const spray: THREE.BufferGeometry[] = [];
  const JETS = [[0, 0, 1.7], [1.7, 0.6, 1.3], [-1.5, 1.2, 1.4], [0.5, -1.9, 1.2], [-0.9, -1.4, 1.5], [1.2, 2.1, 1.1], [2.6, -1.2, 1]] as const;
  for (const [x, z, h] of JETS) {
    k.metal.post(cx + x, cz + z, 0.13, 0.04, 0.06, 0x8c9096, 10);
    spray.push(new THREE.CylinderGeometry(0.13, 0.035, h, 9, 1, true).translate(cx + x, 0.05 + h / 2, cz + z), new THREE.ConeGeometry(0.22, 0.32, 9, 1, true).translate(cx + x, h - 0.04, cz + z));
  }
  const map = fallTexture().clone();
  map.repeat.set(1, 0.5);
  b.res.texture(map);
  const jets = b.res.material(new THREE.MeshBasicMaterial({ map, color: 0xf2f8fb, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  const me = new THREE.Mesh(b.res.geometry(mergeGeometries(spray)), jets);
  me.userData.dynamic = true;
  me.renderOrder = 3;
  b.add(me);
  const puff = b.res.texture(haze(b));
  const fog = b.res.material(new THREE.SpriteMaterial({ map: puff, color: 0xf3f7f9, transparent: true, opacity: 0.3, depthWrite: false }));
  const clouds = Array.from({ length: 9 }, (_, i) => { const s = new THREE.Sprite(fog); s.userData.dynamic = true; s.position.set(cx + Math.cos(i * 2.4) * (1.2 + (i % 3)), 0.7, cz + Math.sin(i * 2.4) * (1.2 + (i % 3))); s.renderOrder = 4; b.add(s); return s; });
  b.every((_dt, t, night) => {
    map.offset.y = -(t * 0.9) % 1;
    jets.opacity = 0.62 + 0.18 * Math.sin(t * 2.3);
    jets.color.setScalar(1 - night * 0.42);
    fog.color.setScalar(1 - night * 0.5);
    clouds.forEach((s, i) => { const q = (t * 0.16 + i / clouds.length) % 1; const w = 1.6 + q * 2.4; s.scale.set(w, w * 0.7, 1); s.position.y = 0.45 + q * 1.1; });
  });
  yield 'park mist';
}

/** A soft white puff that ends in nothing at its edge. */
function haze(b: DistrictBuilder): THREE.CanvasTexture {
  const canvas = b.res.canvas(64, 64);
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const c = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  c.addColorStop(0, 'rgba(255,255,255,0.75)');
  c.addColorStop(0.5, 'rgba(255,255,255,0.3)');
  c.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = c;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function* finish(b: DistrictBuilder): Generator<string> {
  for (const p of T.PEOPLE) b.crowd.tourists.push({ pts: p.pts.map(([x, z]): [number, number] => [x, z]), prop: p.prop, y: Math.hypot(p.pts[0][0] - T.BAND.x, p.pts[0][1] - T.BAND.z) < T.BAND.r ? T.BAND.floor : 0 });
  for (const [x, z, y, power, reach] of [[-377.6, 5177, 2.6, 16, 14], [-369.4, 5181.2, 3.6, 14, 12], [-393.4, 5187.4, 4.6, 24, 20], [-374, 5211.4, 5, 30, 20], [-366.3, 5213.6, 2.6, 14, 11], [-382, 5200, 3.6, 16, 14]]) b.light(0xffe0b0, power, reach, x - O.x, y, z - O.z, 0);
  yield 'park people';
  yield* Kit.of(b, 'block').finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, { id: T.PARK.id, zone: T.PARK.zone, origin: O, site: T.PARK.site, seenFrom: 60, near: { loadM: 420, keepM: 480 }, paving: null, estimate: { vertices: 230000, geometryMB: 14, canvasMB: 16 }, pieces: [ground, waterfall, bridge, stands, bandstand, furniture, play, finish] });
}
