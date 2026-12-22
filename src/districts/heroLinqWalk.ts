// The LINQ Promenade itself: pavers, the lamps with their three lanterns, palms and leafy trees, bulbs strung across, the fountain with its crossed palms,
// the round tower over the Icebar, the Flamingo's pink wall, and the zipline's ten wires overhead.
import * as THREE from 'three';
import { fillSolid } from './heroBlvdKit.ts';
import { at, block, finish, many, nearOnly, palms, pic, X, Z } from './heroLinqKit.ts';
import type { LinqKit } from './heroLinqKit.ts';
import { wireAt } from './heroLinqZip.ts';
import { FLY, FOUNTAIN, IN_N_OUT, SHOPS, WALK } from './heroLinqPlan.ts';
import { mesh, picture, std } from './heroParisKit.ts';
import { adopt } from './s1Welcome.ts';

const IRON = 0x1b1713;
const WARM = new THREE.Color(0xffdfa8);

/** The two edges of the walk at x (world metres): [north, south]. */
export function edgesAt(x: number): [number, number] | null {
  const r = WALK.find((w) => x >= w[0] && x < w[1]);
  return r ? [r[2], r[3]] : null;
}

/** Whether a door he can go in by is within `r` metres along that side: nothing is put in front of one. */
const doorAt = (side: 'N' | 'S', x: number, r: number) => SHOPS.some((t) => t.enter && t.side === side && Math.abs((t.x0 + t.x1) / 2 - x) < r);

function paving(q: LinqKit): void {
  const { b } = q;
  // long clay pavers in browns, laid in rows, with a lighter course now and then
  const map = picture(b, 512, 512, (g) => {
    g.fillStyle = '#4e453d';
    g.fillRect(0, 0, 512, 512);
    let seed = 5;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let row = 0; row < 16; row++) {
      for (let col = -1; col < 5; col++) {
        const v = 118 + r() * 44;
        const pale = row % 8 === 7 ? 34 : 0;
        g.fillStyle = `rgb(${Math.round(v + 14 + pale)},${Math.round(v + 2 + pale)},${Math.round(v - 12 + pale)})`;
        g.fillRect(col * 128 + (row % 2) * 64 + 1, row * 32 + 1, 126, 30);
      }
    }
  });
  const m = std(b, { map, roughness: 0.82, emissiveMap: map, emissive: 0xffc890, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  b.nightGlow(m, 0, 0.2);
  for (const [x0, x1, z0, z1] of WALK) {
    const floor = b.floor(X((x0 + x1) / 2), Z((z0 + z1) / 2), x1 - x0, z1 - z0, m, 0.01);
    const uv = floor.geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / 4, (z1 - uv.getY(i) * (z1 - z0)) / 4);
    adopt(b, [floor]);
  }
  for (const x of [40, 104, 160, 225, 290, 335]) b.light(0xffd2a0, 45, 40, X(x), 6, Z(-296), 0);
  // the square and the way in, in the colours of the wheel's own lamps
  b.light(0x9a5cff, 60, 36, X(236), 7, Z(-290), 0);
  b.light(0xc04cff, 45, 34, X(24), 9, Z(-284), 0);
}

function lantern(q: LinqKit, x: number, y: number, z: number, s: number): void {
  const { k, mat } = q;
  k.box(mat.metal, IRON, x, y, z, 0.3 * s, 0.05, 0.3 * s);
  k.cyl(mat.glow, 0xffe6b0, x, y + 0.26 * s, z, 0.2 * s, 0.14 * s, 0.46 * s, 4, Math.PI / 4);
  k.add(new THREE.ConeGeometry(0.28 * s, 0.24 * s, 4), mat.metal, IRON, x, y + 0.6 * s, z, Math.PI / 4);
}

function lamps(q: LinqKit): void {
  const { b, k, mat } = q;
  const places: THREE.Matrix4[] = [];
  let side = 0;
  for (let x = 18; x < 408; x += 16.5) {
    const e = edgesAt(x);
    if (!e || (x > 222 && x < 252)) continue;
    side ^= 1;
    // clear of the patios where the walk is wide, and out of the middle where it is not; never before a door he can go in by
    const d = e[1] - e[0] < 13 ? 2.6 : 5.2;
    if (doorAt(side ? 'N' : 'S', x, 3)) continue;
    const z = side ? e[0] + d : e[1] - d;
    places.push(at(X(x), 0, Z(z)));
    b.collider(X(x) - 0.3, X(x) + 0.3, Z(z) - 0.3, Z(z) + 0.3, 0, 5, true);
  }
  k.cyl(mat.metal, IRON, 0, 0.5, 0, 0.2, 0.36, 1, 10);
  k.cyl(mat.metal, IRON, 0, 1.06, 0, 0.28, 0.24, 0.14, 10);
  k.cyl(mat.metal, IRON, 0, 3, 0, 0.075, 0.13, 3.9, 8);
  k.cyl(mat.metal, IRON, 0, 5, 0, 0.15, 0.1, 0.24, 8);
  k.box(mat.metal, IRON, 0, 5.1, 0, 1.3, 0.07, 0.07);
  lantern(q, 0, 5.18, 0, 1.15);
  for (const s of [-0.62, 0.62]) lantern(q, s, 5.05, 0, 1);
  for (const s of [-1, 1]) k.box(mat.plain, 0x3a3c42, s * 0.26, 3.3, 0, 0.3, 0.4, 0.28, s * 0.5);
  many(q, places, 320);
}

function trees(q: LinqKit): void {
  const { b, k, mat } = q;
  const date: THREE.Matrix4[] = [];
  const fan: THREE.Matrix4[] = [];
  const leafy: THREE.Matrix4[] = [];
  const pots: THREE.Matrix4[] = [];
  // a tree wherever two shops meet, past the ends of their patios: date palms, a leafy one between every two
  let n = 0;
  for (const t of SHOPS) {
    if (t.x0 < 33 || (t.x0 > 215 && t.x0 < 253)) continue;
    const e = edgesAt(t.x0 + 0.1);
    if (!e) continue;
    const z = t.side === 'N' ? Math.max(t.z, e[0]) + 2.7 : Math.min(t.z, e[1]) - 2.7;
    if (doorAt(t.side, t.x0, 3)) continue;
    const m = at(X(t.x0), 0, Z(z), n * 1.7);
    n++;
    (n % 3 === 0 ? leafy : n % 3 === 1 ? date : fan).push(m);
    pots.push(at(X(t.x0), 0, Z(z)));
    b.collider(X(t.x0) - 0.95, X(t.x0) + 0.95, Z(z) - 0.95, Z(z) + 0.95, 0, 0.5, false);
    b.collider(X(t.x0) - 0.3, X(t.x0) + 0.3, Z(z) - 0.3, Z(z) + 0.3, 0, 6, true);
  }
  palms(b, 'date', [7, 8.5], date);
  palms(b, 'fan', [11, 13], fan);
  // the planter: a stone kerb with low green in it
  k.box(mat.stone, 0xb8ab94, 0, 0.25, 0, 1.9, 0.5, 1.9);
  k.box(mat.plain, 0x4a3a28, 0, 0.5, 0, 1.6, 0.05, 1.6);
  for (const [x, z, c] of [[-0.55, -0.55, 0x3f6e34], [0.55, 0.5, 0x4f8040], [0.5, -0.55, 0x356030], [-0.55, 0.55, 0x4a7a3a]] as const) k.add(new THREE.IcosahedronGeometry(0.33, 0), mat.plain, c, x, 0.62, z);
  many(q, pots, 200, undefined, false);
  // the leafy ones, wound with small white lamps
  k.cyl(mat.plain, 0x5a4a3a, 0, 2, 0, 0.11, 0.17, 3.2, 6);
  for (const [dx, dy, dz, r, c] of [[0, 4.4, 0, 1.6, 0x3f6e34], [0.9, 4, 0.5, 1.15, 0x4a7a3c], [-0.9, 4.1, -0.4, 1.2, 0x386430], [0.2, 5.3, -0.3, 1.05, 0x4f8040]] as const) k.add(new THREE.IcosahedronGeometry(r, 1), mat.plain, c, dx, dy, dz);
  for (let i = 0; i < 40; i++) {
    const a = i * 2.399;
    const y = 3.2 + ((i * 0.37) % 1) * 2.5;
    const r = 1.6 * Math.sqrt(Math.max(0.15, 1 - ((y - 4.4) / 1.8) ** 2));
    k.add(new THREE.TetrahedronGeometry(0.07, 0), mat.glow, 0xfff2cc, Math.cos(a) * r, y, Math.sin(a) * r);
  }
  many(q, leafy, 260);
}

/** Bulbs strung from wall to wall where the walk is narrow. */
function strings(q: LinqKit): void {
  for (let x = 38; x < 350; x += 13) {
    const e = edgesAt(x);
    if (!e || (x > 92 && x < 113) || (x > 190 && x < 270)) continue;
    const y = (t: number) => 7.4 - Math.sin(t * Math.PI) * 1.2;
    const p = (t: number) => new THREE.Vector3(X(x + Math.sin(t * 9) * 0.4), y(t), Z(e[0] + (e[1] - e[0]) * t));
    for (let i = 0; i < 18; i++) {
      q.bulbs.line(p(i / 18), p((i + 1) / 18), new THREE.Color(0x2a2418));
      if (i) q.bulbs.point(p(i / 18).x, p(i / 18).y - 0.06, p(i / 18).z, WARM);
    }
  }
}

const inRing = (x: number, z: number, grow = 0): boolean => {
  const [cx, cz] = [236, -294.2];
  let on = false;
  const ring = FOUNTAIN.map(([a, c]) => [cx + (a - cx) * (1 + grow), cz + (c - cz) * (1 + grow)]);
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) on = !on;
  }
  return on;
};

function fountain(q: LinqKit): void {
  const { b, k, mat } = q;
  const at0 = { x: X(236), z: Z(-294.2) };
  const n = FOUNTAIN.length;
  for (let i = 0; i < n; i++) {
    const [p, c] = [FOUNTAIN[i], FOUNTAIN[(i + 1) % n]];
    const len = Math.hypot(c[0] - p[0], c[1] - p[1]);
    const ry = -Math.atan2(c[1] - p[1], c[0] - p[0]);
    k.box(mat.stone, 0x6d625c, X((p[0] + c[0]) / 2), 0.22, Z((p[1] + c[1]) / 2), len + 0.4, 0.44, 0.7, ry);
    k.box(mat.plain, 0x8d8078, X((p[0] + c[0]) / 2), 0.47, Z((p[1] + c[1]) / 2), len + 0.5, 0.08, 0.86, ry);
  }
  const shape = new THREE.Shape(FOUNTAIN.map(([x, z]) => new THREE.Vector2(X(x), -Z(z))));
  const g = new THREE.ShapeGeometry(shape);
  g.rotateX(-Math.PI / 2);
  const water = std(b, { color: 0x0c3a5a, emissive: 0x3a4cff, roughness: 0.08, metalness: 0.45 });
  b.nightGlow(water, 0.02, 0.55);
  mesh(b, g, water, 0, 0.34, 0).castShadow = false;
  // he can hop on the rim; inside it is water
  fillSolid(b, X(226), X(246), Z(-301), Z(-287), 0.5, 0, 0.5, false, (x, z) => inRing(x + 224, z - 332.5, 0.05) && !inRing(x + 224, z - 332.5, -0.05));
  for (let z = -299.5; z < -289; z += 1) {
    let [a, c] = [Infinity, -Infinity];
    for (let x = 226; x < 246; x += 0.5) if (inRing(x, z + 0.5, -0.06)) [a, c] = [Math.min(a, x), Math.max(c, x)];
    if (c > a) b.waterZones.push({ name: 'LINQ Promenade fountain', minX: a, maxX: c, minZ: z, maxZ: z + 1, y: 0.34 });
  }
  // the jets: short columns of broken water, each over a lamp of its own
  const streak = picture(b, 32, 128, (g2) => {
    let seed = 77;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let x = 0; x < 32; x++) {
      const col = 0.75 + r() * 0.25;
      for (let y = 0; y < 128; ) {
        const len = 5 + Math.floor(r() * 16);
        const t = y / 127;
        const v = Math.min(255, Math.round(255 * (0.55 + 0.45 * t * t + 0.35 * Math.exp(-(((y - 7) / 8) ** 2))) * col * (0.7 + r() * 0.3)));
        g2.fillStyle = `rgb(${v},${v},${v})`;
        g2.fillRect(x, y, 1, len);
        y += len;
      }
    }
  });
  const spots: [number, number, number][] = [];
  for (let i = 0; i < 44; i++) {
    const a = i * 2.39996;
    const r = 0.92 * Math.sqrt((i + 0.6) / 44);
    const [x, z] = [236 + Math.cos(a) * r * 8, -294.2 + Math.sin(a) * r * 5];
    if (inRing(x, z, -0.12)) spots.push([X(x), Z(z), i]);
  }
  const jm = b.res.material(new THREE.MeshBasicMaterial({ map: streak, transparent: true, opacity: 0.7, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  const jg = b.res.geometry(new THREE.LatheGeometry([[0.09, 0], [0.14, 0.1], [0.12, 0.4], [0.1, 0.75], [0.12, 0.92], [0.06, 1], [0, 1.03]].map(([r, y]) => new THREE.Vector2(r, y)), 8));
  const jets = new THREE.InstancedMesh(jg, jm, spots.length);
  const lamps = [0x7a5cff, 0x3f7dff, 0xb45cff, 0x4fd0ff, 0xff6ad0, 0xffffff];
  const c = new THREE.Color();
  spots.forEach((s, i) => jets.setColorAt(i, c.setHex(lamps[s[2] % 6])));
  jets.frustumCulled = false;
  b.root.add(jets);
  nearOnly(b, jets, at0.x, at0.z, 230);
  const m4 = new THREE.Matrix4();
  const place = (t: number) => {
    spots.forEach(([x, z, i], n2) => jets.setMatrixAt(n2, m4.makeScale(1, 0.7 + 1.15 * Math.max(0, Math.sin(t * 0.9 + i * 0.35)) ** 2, 1).setPosition(x, 0.32, z)));
    jets.instanceMatrix.needsUpdate = true;
  };
  place(0);
  b.every((_dt, t, night) => {
    if (!jets.visible) return;
    jm.opacity = 0.45 + 0.4 * night;
    place(t);
  });
  // the two palms that cross in front of the round tower
  palms(b, 'fan', [11], [at(X(249.6), 0, Z(-291.6)).multiply(new THREE.Matrix4().makeRotationX(0.3)), at(X(249.4), 0, Z(-296.4)).multiply(new THREE.Matrix4().makeRotationX(-0.3))]);
  for (const z of [-291.6, -296.4]) b.collider(X(249.5) - 0.35, X(249.5) + 0.35, Z(z) - 0.35, Z(z) + 0.35, 0, 6, true);
}

/** The round corner: dark glass and screens below, a band of glass with coloured lamps in it, ribbed bands, and three steps of lit glass on top. */
function drum(q: LinqKit): void {
  const { b, k, mat, art } = q;
  const [cx, cz, R] = [X(264.4), Z(-284.2), 11.1];
  const N = 40;
  const arc = (y0: number, y1: number, r: number, m: THREE.Material, c: number, r1 = r) => k.cyl(m, c, cx, (y0 + y1) / 2, cz, r1, r, y1 - y0, N);
  arc(5.2, 5.9, R + 0.5, mat.panel, 0xa9c6d8);
  arc(5.9, 9.4, R - 0.35, mat.plain, 0x14161e);
  arc(9.4, 9.8, R + 0.1, mat.plain, 0xd8d4cc);
  for (let i = 0; i < 7; i++) {
    arc(9.8 + i * 0.8, 10.2 + i * 0.8, R, mat.plain, 0xe2ddd4);
    arc(10.2 + i * 0.8, 10.6 + i * 0.8, R - 0.1, mat.plain, 0x5c5660);
  }
  arc(15.4, 16.1, R + 0.4, mat.plain, 0xe2ddd4);
  const crown = b.res.material(new THREE.MeshStandardMaterial({ color: 0xbfd2de, emissive: 0x4a7dff, roughness: 0.25, metalness: 0.3 }));
  b.nightGlow(crown, 0.04, 1.1);
  arc(16.1, 17.6, R - 0.1, crown, 0xffffff);
  arc(17.6, 17.9, R + 0.2, mat.plain, 0xe2ddd4);
  for (let i = 0; i < 3; i++) {
    const r = 7 - i * 1.5;
    k.cyl(crown, 0xffffff, cx, 18.8 + i * 1.75, cz, r, r, 1.5, 8, 0.39);
    k.cyl(mat.plain, 0xe2ddd4, cx, 19.65 + i * 1.75, cz, r + 0.35, r + 0.35, 0.25, 8, 0.39);
  }
  // mullions and dancing lamps in the glass band
  const dots = [0xff3a3a, 0xffd24d, 0x4dff7a, 0x35e0ff, 0xff7ad8, 0xff8a1a];
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * (0.9 + (i / 25) * 0.95);
    k.box(mat.metal, 0x2a2c34, cx + Math.cos(a) * R, 7.65, cz + Math.sin(a) * R, 0.12, 3.5, 0.12, -a);
    for (let j = 0; j < 2; j++) {
      const e = a + 0.03 + j * 0.045;
      k.add(new THREE.CircleGeometry(0.14 + ((i * 7 + j) % 3) * 0.05, 8), mat.glow, dots[(i * 5 + j * 2) % 6], cx + Math.cos(e) * (R - 0.3), 6.6 + ((i * 1.7 + j * 1.3) % 2.4), cz + Math.sin(e) * (R - 0.3), Math.atan2(Math.cos(e), Math.sin(e)));
    }
  }
  // the ground floor follows the map's corner: dark fronts under a blue canopy
  const x0 = X(252.8);
  const zn = Z(-295.4);
  block(q, mat.plain, 0x1a1e2a, x0, X(277.2), 0, 5.2, zn, Z(-281.8));
  k.box(mat.panel, 0x8fb4cc, X(265), 5.05, Z(-288.4), 25.6, 0.35, 15.2);
  k.box(mat.glow, 0x5a8cff, X(265), 4.84, zn - 0.55, 24, 0.06, 0.08);
  k.box(mat.glow, 0x5a8cff, x0 - 0.55, 4.84, Z(-288.4), 0.08, 0.06, 13);
  k.at(X(258.4), 0, zn, Math.PI, () => {
    pic(q, mat.rooms, art.room.ice, 0, 2.2, 0.05, 8, 3.7);
    for (let i = -2; i <= 2; i++) k.box(mat.metal, 0x101218, i * 2, 2.2, 0.08, 0.1, 3.7, 0.12);
  });
  k.at(X(270.5), 0, zn, Math.PI, () => {
    pic(q, mat.rooms, art.room.bar, 0, 2.2, 0.05, 11, 3.7);
    for (let i = -2; i <= 2; i++) k.box(mat.metal, 0x101218, i * 2.75, 2.2, 0.08, 0.1, 3.7, 0.12);
  });
  k.at(x0, 0, Z(-288), -Math.PI / 2, () => {
    pic(q, mat.rooms, art.room.ice, 0, 2.2, 0.05, 9, 3.7);
    for (let i = -2; i <= 2; i++) k.box(mat.metal, 0x101218, i * 2.25, 2.2, 0.08, 0.1, 3.7, 0.12);
    for (const s of [-1, 1]) k.box(mat.metal, 0x0c0e14, s * 0.55, 1.35, 0.1, 1, 2.7, 0.12);
    // its name stands on the canopy
    k.box(mat.metal, 0x16161a, 0, 6.35, 0.5, 6.2, 1.5, 0.2);
    pic(q, mat.signs, art.spot.icebar, 0, 6.35, 0.62, 6, 1.4);
  });
  b.shopSpots.push({ kind: 'store', position: b.toWorld(x0 - 1.4, 0, Z(-288)), radius: 2.6, label: 'Icebar', catalog: 'icebar', hint: 'cool off: lose 2 wanted stars' });
  b.zone('Icebar', x0 - 2, X(277), zn - 2, Z(-281.8));
}

export function* buildWalk(q: LinqKit): Generator<string, void, void> {
  const { b, k, mat, art } = q;
  paving(q);
  lamps(q);
  trees(q);
  strings(q);
  yield 'linq walk';
  fountain(q);
  drum(q);
  // the In-N-Out's bay (built with its restaurant): what closes the row behind it until then
  block(q, mat.stone, 0xcfc0a2, X(IN_N_OUT.x0), X(IN_N_OUT.x1), 0, 9, Z(IN_N_OUT.z), Z(IN_N_OUT.z) + 0.3, 2.4);
  // its name, for whoever is too far away for the restaurant itself to be there (that takes the wall's place, sign and all)
  pic(q, mat.signs, q.art.spot.innout, X(243.7), 6.9, Z(IN_N_OUT.z) - 0.04, 11.4, 1.9, Math.PI);
  // the Flamingo's side of the square: pink, with its name
  block(q, mat.plain, 0xe88aa8, X(91.3), X(112.7), 0, 8.5, Z(-274), Z(-273.4));
  for (let i = 0; i < 9; i++) k.box(mat.plain, i % 2 ? 0xf6b8c8 : 0xd86a92, X(93 + i * 2.25), 4.2, Z(-274.1), 0.7, 8.4, 0.3);
  k.at(X(102), 0, Z(-274.3), Math.PI, () => {
    k.box(mat.metal, 0x16161a, 0, 6, 0.1, 10.2, 2.75, 0.2);
    pic(q, mat.signs, art.spot.flamingo, 0, 6, 0.22, 10, 2.5);
  });
  b.collider(X(91.3), X(112.7), Z(-274.4), Z(-273.4), 0, 8.5, true);
  finish(q);
  // the zipline's wires, from the tower at the Strip to the landing by the wheel
  const wires: number[] = [];
  const at = new THREE.Vector3();
  for (let i = 0; i < FLY.lines; i++) {
    for (let j = 0; j < 24; j++) for (const t of [j / 24, (j + 1) / 24]) wires.push(...wireAt(i, t, at).toArray());
  }
  const wg = b.res.geometry(new THREE.BufferGeometry());
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  b.root.add(new THREE.LineSegments(wg, b.res.material(new THREE.LineBasicMaterial({ color: 0x7d838c, transparent: true, opacity: 0.75 }))));
  for (const o of q.bulbs.build(b)) b.root.add(o);
  b.zone('The LINQ Promenade', X(30), X(352), Z(-315), Z(-275));
  yield 'linq square';
}
