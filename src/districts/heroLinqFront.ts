// The LINQ as the Strip sees it: white metal walls with drifts of raised hexagons in blue, slate and sand; fins of light along the pavement; RE:MATCH under
// its sweeping grey bands; the open steel tower Fly LINQ leaves from; and the three-sided sign tower at the mouth of the walk.
import * as THREE from 'three';
import { hash32, rng } from '../world/buildingGen.ts';
import { block, finish, paint, pic, washed, X, Z } from './heroLinqKit.ts';
import type { LinqKit } from './heroLinqKit.ts';
import { shape } from './heroLinqArt.ts';
import { FLY, PYLON } from './heroLinqPlan.ts';
import { porte } from './heroLinqPorte.ts';

const WHITE = 0xe9ebee;
const FIN = 0xf2f3f5;
const NAVY = 0x2a3768;
const INK = 0x14161c;
const HEXES = [NAVY, NAVY, 0x586a7e, 0x8fbac4, 0x8fbac4, 0xc6b49c, 0x97a0a8, 0xb9c2ca];
const WEST = -Math.PI / 2;

/** Hexagon panels in drifts over a wall, local x 0..w (left to right) and y0..y1; `keep` leaves room for what hangs there. */
function hexes(q: LinqKit, w: number, y0: number, y1: number, seed: string, dense: number, keep: (x: number, y: number) => boolean): void {
  const R = 1.35;
  const r = rng(hash32(seed));
  const cols = Math.floor((w - 0.4) / (R * 1.5));
  const rows = Math.floor((y1 - y0 - 0.4) / (R * Math.sqrt(3)));
  // a slow wave through the wall says where they gather
  const [a, c] = [r() * 6, r() * 6];
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = 0.2 + R + i * R * 1.5;
      const y = y0 + 0.2 + R * 0.87 + j * R * Math.sqrt(3) + (i % 2 ? R * 0.87 : 0);
      if (x + R > w || y + R > y1 || keep(x, y)) continue;
      if (r() > dense + 0.34 * Math.sin(x * 0.42 + y * 0.3 + a) + 0.16 * Math.sin(y * 0.7 - x * 0.2 + c)) continue;
      const g = new THREE.CylinderGeometry(R * 0.93, R * 0.97, 0.2, 6, 1);
      g.rotateY(Math.PI / 6);
      g.rotateX(Math.PI / 2);
      q.k.add(g, q.mat.plain, HEXES[Math.floor(r() * HEXES.length)], x, y, 0.11);
    }
  }
}

/** THE LINQ in letters, `w` wide, its left top corner at (x, y). Navy by day, white after dark. */
function letters(q: LinqKit, x: number, y: number, w: number, z = 0.45): void {
  const s = q.art.spot.letters;
  const h = w / shape(s);
  pic(q, q.mat.letters, s, x + w / 2, y - h / 2, z, w, h, 0, 0, 0x33457e);
  pic(q, q.mat.letters, s, x + w / 2 + 0.05, y - h / 2 - 0.05, z - 0.14, w, h, 0, 0, 0xb8bec8);
}

/** The light strips stand here (m), clear of every wall behind them: the casino's comes out 0.12, the dark glass at RE:MATCH 0.06. */
const STRIP_M = 0.18;

/** Upright fins along the pavement; between them strips that glow in colours after dark. */
function fins(q: LinqKit, x0: number, x1: number, y1: number, seed: string): void {
  const r = rng(hash32(seed));
  const glow = [0xffb347, 0x4de8a0, 0x3fb8ff, 0xff5fa8, 0xb46cff];
  let i = 0;
  for (let x = x0; x < x1 - 0.9; i++) {
    const w = 0.9 + r() * 1.5;
    const top = y1 - r() * 1.4;
    q.k.box(q.mat.plain, FIN, x + w / 2, top / 2 + 0.15, 0.32, Math.min(w, x1 - x), top - 0.3, 0.64);
    const gap = 0.45 + r() * 0.5;
    if (x + w + gap < x1) q.k.add(new THREE.PlaneGeometry(gap - 0.14, top - 1.6), strips.get(q)!, glow[i % glow.length], x + w + gap / 2, top / 2 + 0.4, STRIP_M);
    x += w + gap;
  }
}
const strips = new WeakMap<LinqKit, THREE.Material>();

/** A flat band whose lower edge is a curve: `low(u)` for u 0..1. */
function swoop(q: LinqKit, m: THREE.Material, c: number, w: number, top: number, low: (u: number) => number, z: number, d: number): void {
  const s = new THREE.Shape();
  s.moveTo(0, top);
  for (let i = 0; i <= 30; i++) s.lineTo((w * i) / 30, low(i / 30));
  s.lineTo(w, top);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 7, uv.getY(i) / 7);
  q.k.add(g, m, c, 0, 0, z);
}

function casinoFront(q: LinqKit): void {
  const { k, mat, art, b } = q;
  // the tall south block (its outline stands under the casino's own walls up to 24 m)
  block(q, mat.stone, WHITE, X(2.2), X(30), 24, 30.4, Z(-355.8), Z(-335.1), 8);
  k.at(X(1.95), 0, Z(-355.8), WEST, () => {
    const w = 20.7;
    block(q, mat.stone, WHITE, 0, w, 0, 30.4, 0, 0.12, 8);
    hexes(q, w, 9.4, 29.8, 'linq-hex-a', 0.52, (x, y) => x > w - 12.6 && y > 24.4);
    letters(q, w - 11.6, 29, 10.4);
    fins(q, 0.2, w - 0.2, 9, 'linq-fins-a');
  });
  k.at(X(16), 0, Z(-335.1), 0, () => hexes(q, 12, 26, 30.2, 'linq-hex-side', 0.5, () => false));
  // the recessed middle: Mat Franco's banner over a mural, small letters between them
  k.at(X(9.75), 0, Z(-382.7), WEST, () => {
    const w = 27;
    block(q, mat.stone, WHITE, 0, w, 0, 24, 0, 0.12, 8);
    hexes(q, w, 6, 23.6, 'linq-hex-b', 0.46, (x, y) => (x > 4.6 && y > 11.4) || y < 7.6);
    k.box(mat.metal, INK, 16.2, 18, 0.3, 21.2, 10.7, 0.5);
    pic(q, mat.signs, art.spot.franco, 16.2, 18, 0.57, 20.8, 10.4);
    for (let i = 0; i < 6; i++) {
      k.box(mat.metal, 0x5c6068, 7.6 + i * 3.4, 23.75, 0.9, 0.06, 0.06, 1.1);
      k.box(mat.glow, 0xfff0d0, 7.6 + i * 3.4, 23.6, 1.4, 0.5, 0.12, 0.24);
    }
    k.box(mat.metal, INK, 13.5, 3.9, 0.2, 26, 6.6, 0.3);
    pic(q, mat.signs, art.spot.rollermural, 13.5, 3.9, 0.37, 25.6, 6.4);
    letters(q, 1.4, 11.2, 7);
  });
  // the north block, with its face to the drive
  k.at(X(5.95), 0, Z(-394), WEST, () => {
    block(q, mat.stone, WHITE, 0, 11.2, 0, 24.5, 0, 0.12, 8);
    hexes(q, 11.2, 5.6, 24, 'linq-hex-c', 0.5, (x, y) => y > 18.6 && x > 1 && x < 10);
    letters(q, 1.6, 23.2, 7.6);
    fins(q, 0.2, 11, 5.2, 'linq-fins-c');
  });
  k.at(X(49), 0, Z(-393.9), Math.PI, () => {
    hexes(q, 36, 8.4, 23.6, 'linq-hex-d', 0.44, (x, y) => x > 23 && y > 18);
    letters(q, 24, 23, 10);
  });
  b.zone('The LINQ casino', X(2), X(180), Z(-385), Z(-335));
}

/** RE:MATCH and the sweeping bands over it, x 3 m, from z -335 to -303. */
function rematch(q: LinqKit): void {
  const { b, k, mat, art } = q;
  const w = 32;
  block(q, mat.stone, WHITE, X(4), X(30), 9, 17.4, Z(-335), Z(-303), 7);
  block(q, mat.plain, 0x24303c, X(5), X(30), 17.4, 21, Z(-335), Z(-303.4));
  block(q, mat.panel, 0xc9ced6, X(3), X(30.4), 25.6, 26.2, Z(-335.2), Z(-302.6), 7);
  k.at(X(3), 0, Z(-335.1), WEST, () => {
    // dark glass at the pavement, then the wide wavy window
    block(q, mat.plain, 0x10141c, 0, w, 0, 12.6, -0.2, 0.06);
    pic(q, mat.rooms, art.room.bar, 23.5, 2.1, 0.1, 15, 3.8);
    for (let i = 0; i <= 6; i++) k.box(mat.metal, 0x2a2e36, 16 + i * 2.5, 2.1, 0.12, 0.12, 4.1, 0.12);
    for (let i = 0; i < 9; i++) pic(q, mat.rooms, art.room.upper, 7 + i * 2.6, 10.1, 0.09, 2.5, 3.8, 0, 0, 0xffffff);
    fins(q, 0.2, 15.4, 8, 'linq-fins-r');
    k.box(mat.metal, INK, 23.6, 4.9, 0.5, 16, 1.5, 0.9);
    pic(q, mat.signs, art.spot.rematch, 23.6, 4.9, 0.97, 15.8, 1.4);
    block(q, mat.plain, FIN, 15.6, 31.8, 5.8, 8, 0, 0.5);
    k.box(mat.metal, INK, 30.4, 10.2, 0.3, 2.9, 4.8, 0.2);
    pic(q, mat.signs, art.spot['franco-poster'], 30.4, 10.2, 0.42, 2.7, 4.5);
    k.cyl(mat.metal, 0xb9bec6, 31.6, 6, 1, 0.55, 0.55, 12, 16);
    swoop(q, mat.panel, 0xc4cbd6, w + 0.4, 16, (u) => 12.7 - 1.5 * Math.sin(u * Math.PI * 1.15 + 0.1) * (u < 0.9 ? 1 : 0.8) + 1.2 * u, 0, 1.5);
    k.box(mat.metal, INK, w / 2, 16.7, 0.55, w, 1.4, 1.1);
    for (let i = 0; i < 12; i++) k.box(mat.metal, 0x2f5f92, (i + 0.5) * (w / 12), 19.2, -0.6, w / 12 - 0.16, 3.4, 0.12);
    swoop(q, mat.panel, 0xd4d9e0, w + 0.6, 26, (u) => 21.4 + 2.6 * Math.sin(Math.min(1, Math.max(0, (u - 0.15) / 0.8)) * Math.PI), 0.2, 2);
  });
  b.collider(X(2.4), X(4), Z(-335.1), Z(-303), 0, 12, true);
  b.zone('RE:MATCH', X(1), X(30), Z(-335), Z(-303));
}

/** The open steel tower: posts, floors and braces, the two pictures, the deck the riders leave from. */
function flyTower(q: LinqKit): void {
  const { k, mat, art, b } = q;
  const [x0, x1, z0, z1] = [X(FLY.x0), X(FLY.x1), Z(FLY.z0), Z(FLY.z1)];
  const steel = 0xe6e8ec;
  const xs = [0, 1, 2, 3].map((i) => x0 + ((x1 - x0) * i) / 3);
  // what it stands on, with shut glass fronts to the walk
  block(q, mat.stone, WHITE, x0 - 1.6, x1, 0, 9, z0, z1 + 0.7, 7);
  k.at((x0 + x1) / 2, 0, z1 + 0.72, 0, () => {
    for (let i = -3; i <= 3; i++) {
      pic(q, mat.rooms, art.room.casino, i * 3.8, 2.3, 0.04, 3.6, 4);
      k.box(mat.metal, INK, i * 3.8 + 1.9, 2.3, 0.08, 0.12, 4.2, 0.14);
    }
    k.box(mat.metal, INK, 0, 6.6, 0.12, 13.4, 3, 0.22);
    pic(q, mat.signs, art.spot['fly-wide'], 0, 6.6, 0.25, 13, 2.8);
  });
  for (const x of xs) for (const z of [z0, z1]) k.box(mat.violet, steel, x, (9 + FLY.roof) / 2 - 1, z, 0.42, FLY.roof - 11, 0.42);
  const strut = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, t: number) => {
    const [p, c] = [new THREE.Vector3(ax, ay, az), new THREE.Vector3(bx, by, bz)];
    const g = new THREE.BoxGeometry(t, p.distanceTo(c), t);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(p).normalize()));
    k.add(g, mat.violet, steel, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  };
  const floors = [9, 14, 19, 24, 29.5, FLY.deck];
  for (const [i, y] of floors.entries()) {
    k.box(mat.violet, steel, (x0 + x1) / 2, y, z0, x1 - x0, 0.36, 0.36);
    k.box(mat.violet, steel, (x0 + x1) / 2, y, z1, x1 - x0, 0.36, 0.36);
    for (const x of xs) k.box(mat.violet, steel, x, y, (z0 + z1) / 2, 0.3, 0.3, z1 - z0);
    if (i === 3 || i === 5) k.box(mat.plain, 0x8e949c, (x0 + x1) / 2, y + 0.2, (z0 + z1) / 2, x1 - x0 + 1, 0.14, z1 - z0 + 1);
    if (i >= 3) continue;
    for (const z of [z0, z1]) for (const j of [0, 2]) strut(xs[j], y, z, xs[j + 1], floors[i + 1], z, 0.2);
    strut(xs[3], y, z0, xs[3], floors[i + 1], z1, 0.2);
    // the stairs, back and forth at the east end
    const [a, c] = i % 2 ? [x1 - 7, x1 - 1.4] : [x1 - 1.4, x1 - 7];
    for (const s of [-0.6, 0.6]) strut(a, y, (z0 + z1) / 2 + s * 2 + i, c, floors[i + 1], (z0 + z1) / 2 + s * 2 + i, 0.16);
  }
  // the pictures round the floor under the deck
  block(q, mat.plain, 0x14202a, x0 - 0.3, x1 + 0.3, 24.2, 29.4, z0 - 0.3, z1 + 0.3);
  k.at(x0 - 0.34, 0, (z0 + z1) / 2, WEST, () => pic(q, mat.signs, art.spot.fly, 0, 26.8, 0, 12.2, 4.9));
  k.at((x0 + x1) / 2, 0, z1 + 0.34, 0, () => pic(q, mat.signs, art.spot['fly-wide'], 0, 26.8, 0, 22.6, 4.9));
  k.at((x0 + x1) / 2, 0, z0 - 0.34, Math.PI, () => pic(q, mat.signs, art.spot['fly-wide'], 0, 26.8, 0, 22.6, 4.9));
  // the rail, the start gates, the roof on its trusses
  for (const z of [z0, z1]) for (const y of [0.55, 1.1]) k.box(mat.violet, steel, (x0 + x1) / 2, FLY.deck + 0.25 + y, z, x1 - x0, 0.07, 0.07);
  for (const y of [0.55, 1.1]) k.box(mat.violet, steel, x0, FLY.deck + 0.25 + y, (z0 + z1) / 2, 0.07, 0.07, z1 - z0);
  for (let i = 0; i < FLY.lines; i++) k.box(mat.metal, 0x2f7fd0, x1 - 0.6, FLY.deck + 1.7, (z0 + z1) / 2 + (i - 4.5) * 1.05, 1.6, 2.8, 0.08);
  for (const [z, s] of [[z0, 1], [z1, -1]] as const) {
    const g = new THREE.BoxGeometry(x1 - x0 + 2.4, 0.18, 7);
    g.rotateX(s * -0.3);
    k.add(g, mat.plain, 0xd8dce2, (x0 + x1) / 2, FLY.roof - 1.2, z + s * 3);
  }
  for (const x of xs) {
    strut(x, FLY.roof - 2.2, z0, x, FLY.roof - 0.3, (z0 + z1) / 2, 0.16);
    strut(x, FLY.roof - 2.2, z1, x, FLY.roof - 0.3, (z0 + z1) / 2, 0.16);
    k.box(mat.violet, steel, x, FLY.roof - 2.2, (z0 + z1) / 2, 0.14, 0.14, z1 - z0);
  }
  const wash = strips.get(q)!;
  for (const x of xs) for (const z of [z0 - 0.24, z1 + 0.24]) k.add(new THREE.PlaneGeometry(0.2, 13), wash, 0x9a5cff, x, 16.6, z, z < z0 ? Math.PI : 0);
  b.collider(x0 - 1.6, x1, z0, z1 + 0.72, 0, 9, true);
}

/** The sign tower: moving pictures up all three sides, the walk's name and two small screens at the foot. */
function pylon(q: LinqKit): void {
  const { b, k, mat, art } = q;
  const [cx, cz] = [X(PYLON.x), Z(PYLON.z)];
  const side = PYLON.r * Math.sqrt(3);
  const inner = PYLON.r / 2;
  const map = b.res.texture(art.shows.clone());
  const screen = paint(b, { map, roughness: 0.4 }, 0.55, 1.15, 1);
  const [u0, v0, u1, v1] = art.show[0];
  for (const a of [0, 1, 2]) {
    // the outward normals: north-west, south-west, east
    const ang = [(Math.PI * 7) / 6 + 0, (-Math.PI * 1) / 6, Math.PI / 2][a];
    k.at(cx, 0, cz, ang, () => {
      block(q, mat.plain, INK, -side / 2, side / 2, 0, PYLON.top, inner - 0.35, inner);
      const g = new THREE.PlaneGeometry(side - 0.5, PYLON.top - PYLON.screens - 0.5);
      const uv = g.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i));
      k.add(g, screen, 0xffffff, 0, (PYLON.top + PYLON.screens) / 2, inner + 0.06);
      pic(q, mat.signs, art.spot.gate, 0, 7.7, inner + 0.05, side - 0.5, 1.6);
      pic(q, mat.signs, art.spot.squeeze, 0, 5.7, inner + 0.05, side - 0.6, 1.2);
      pic(q, mat.signs, art.spot.yardhouse, 0, 4.2, inner + 0.05, side - 0.6, 1.2);
      for (const s of [-1, 1]) k.box(mat.glow, 0x7a5cff, s * (side / 2 - 0.12), (PYLON.top + PYLON.screens) / 2, inner + 0.05, 0.08, PYLON.top - PYLON.screens, 0.06);
    });
  }
  // round corners, as it has them
  for (const a of [0, 1, 2]) {
    const t = Math.PI + (a * Math.PI * 2) / 3;
    k.cyl(mat.plain, INK, cx + Math.cos(t) * (PYLON.r - 0.3), PYLON.top / 2, cz + Math.sin(t) * (PYLON.r - 0.3), 0.32, 0.32, PYLON.top + 0.2, 10);
  }
  b.collider(cx - 2.6, cx + 1.4, cz - 2.4, cz + 2.4, 0, PYLON.top, true);
  // one picture after another, all sides together
  let now = 0;
  b.every((_dt, t) => {
    const i = Math.floor(t / 5) % art.show.length;
    if (i === now) return;
    now = i;
    map.offset.set(art.show[i][0] - u0, art.show[i][1] - v0);
  });
}

export function* buildFront(q: LinqKit): Generator<string, void, void> {
  const { b } = q;
  // the same paint as the walls (one GPU program); its glow is the corners' colour alone, so the grey of the paint is taken out of it again
  const strip = washed(b, { color: 0x9aa0aa, roughness: 0.6 }, 1.3);
  strip.emissive.setRGB(1 / strip.color.r, 1 / strip.color.g, 1 / strip.color.b, THREE.LinearSRGBColorSpace);
  strips.set(q, strip);
  casinoFront(q);
  porte(q);
  rematch(q);
  yield 'linq front';
  flyTower(q);
  pylon(q);
  finish(q);
  yield 'linq towers';
}
