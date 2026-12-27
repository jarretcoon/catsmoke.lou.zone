// The Cabana Bar & Casino in the Wynn's pool garden (`?district=heroCabana`): the white tent of a pavilion with its red edges and scalloped valance between
// the two pools, round bushes in pale bowls before it, striped tents along the hotel's wall, white loungers, and the porch where the way from the casino comes
// out. The garden is a court: he comes through the Wynn (insideWynnPools). What the pavilion holds is insideCabana.district.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { ALONG, POOL_DOOR, at } from '../realMap/cabanaFacts.ts';
import { BEDS, BOWLS, CYPRESSES, GUESTS, HIGH, HOUSE, LONG, LOUNGERS, ORIGIN, PORCH, POSTS, SHADES, SITE, TENTS, VALANCE } from './heroCabanaPlan.ts';
import { Faces, dress, forecourt, outward, tint } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import { local, solidRing } from './heroChapelKit.ts';
import { Pile } from './heroNynyKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import { clearing } from './laneClear.ts';
import { SERIF, fill, type } from './placeKit.ts';
import { boards, box, doorOf, hang, inset, leaves, look, lounger, mansard, run, stucco, umbrella, wall } from './roadsideKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';

const O = ORIGIN;
const X = (x: number) => x - O.x;
const Z = (z: number) => z - O.z;
const V3 = ([x, z]: P, y: number) => new THREE.Vector3(X(x), y, Z(z));
const WARM = new THREE.Color(0xffd49a);
const [AX, AZ] = ALONG;
/** Reading directions round the pavilion: its north, south, east and west edges. */
const READ = { north: [-AX, -AZ], south: [AX, AZ], east: [AZ, -AX], west: [-AZ, AX] } as const;

/** The pavilion's own: plain white cloth that ends in points, a red zigzag along them, the name in red over the middle. */
const points = (n: number, word = '') => (g: Ctx, w: number, h: number, dark: boolean): void => {
  g.clearRect(0, 0, w, h);
  const s = w / n;
  const [top, tip] = [h * 0.6, h * 0.95];
  const zig = (y0: number, y1: number): void => {
    g.moveTo(0, y0);
    for (let i = 0; i < n; i++) {
      g.lineTo((i + 0.5) * s, y1);
      g.lineTo((i + 1) * s, y0);
    }
  };
  g.fillStyle = dark ? '#c8b8a0' : '#f6f0e2';
  g.beginPath();
  zig(top, tip);
  g.lineTo(w, 0);
  g.lineTo(0, 0);
  g.closePath();
  g.fill();
  g.strokeStyle = '#c03028';
  g.lineWidth = h * 0.045;
  g.lineJoin = 'round';
  g.beginPath();
  zig(top - h * 0.03, tip - h * 0.04);
  g.moveTo(0, tip - h * 0.2);
  for (let i = 0; i < n; i++) {
    g.lineTo((i + 0.5) * s, top - h * 0.14);
    g.lineTo((i + 1) * s, tip - h * 0.2);
  }
  g.stroke();
  fill(g, '#c03028', 0, 0, w, h * 0.05);
  [...word].forEach((c, i) => type(g, c, w / 2 + (i - (word.length - 1) / 2) * h * 0.52, h * 0.27, h, h * 0.4, { font: SERIF, color: '#c03028' }));
};

/** A length of valance: stripes, scallops with a coloured hem; clear between them. */
const valance = (stripes: readonly string[], hem: string) => (g: Ctx, w: number, h: number, dark: boolean): void => {
  g.clearRect(0, 0, w, h);
  const n = 10;
  const s = w / n;
  g.save();
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w, 0);
  for (let i = n; i > 0; i--) g.arc((i - 0.5) * s, h * 0.68, s / 2, 0, Math.PI);
  g.closePath();
  g.clip();
  for (let i = 0; i < n; i++) fill(g, stripes[i % stripes.length], i * s, 0, s + 1, h);
  if (dark) fill(g, 'rgba(60,34,20,0.35)', 0, 0, w, h);
  g.restore();
  g.strokeStyle = hem;
  g.lineWidth = h * 0.08;
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.arc((i + 0.5) * s, h * 0.66, s / 2 - h * 0.04, 0.08, Math.PI - 0.08);
    g.stroke();
  }
  fill(g, hem, 0, 0, w, h * 0.07);
};

/** A tent roof over a ring: three slopes, each steeper than the one below, a flat top, a red cord along every hip and edge. */
function tent(ring: readonly P[], y: number, tiers: readonly (readonly [number, number])[], cloth: Faces, under: Faces, cord: Pile, r = 0.07): void {
  let low = outward(ring);
  let h = y;
  const edge = (a: P, c: P, y0: number, y1: number): void => cord.bar(V3(a, y0), V3(c, y1), r, 5);
  low.forEach((q, i) => edge(q, low[(i + 1) % low.length], h, h));
  for (const [lean, rise] of tiers) {
    const top = mansard(cloth, low, h, h + rise, lean, 2);
    low.forEach((q, i) => edge(q, top[i], h, h + rise));
    low = top;
    h += rise;
  }
  low.forEach((q, i) => edge(q, low[(i + 1) % low.length], h, h));
  cloth.deck(low, h, 2);
  under.deck(outward(ring), y + 0.02, 4, true);
}

/** A curtain tied to a post: full at the top, narrow where it is tied, full again. */
const drape = (f: Pile, q: P, y: number, k = 1): void => {
  const [x, z] = [X(q[0]), Z(q[1])];
  f.add(new THREE.CylinderGeometry(0.34 * k, 0.13 * k, y - 1.35, 9), x, (y + 1.35) / 2, z);
  f.add(new THREE.CylinderGeometry(0.13 * k, 0.25 * k, 1.3, 9), x, 0.68, z);
};

function* pavilion(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [cloth, under, floor] = [new Faces(O), new Faces(O), new Faces(O)];
  const [cord, posts, curtains, ties] = [new Pile(), new Pile(), new Pile(), new Pile()];
  const sheet = boards(b);
  tent(LONG.ring, LONG.y, [[0.9, 0.4], [1.3, 0.85], [1.1, 1.15]], cloth, under, cord);
  tent(HIGH.ring, HIGH.y, [[0.9, 0.45], [1.4, 1.1], [1.2, 1.6]], cloth, under, cord);
  floor.deck(inset(outward(HOUSE), -0.5), 0.035, 3);
  yield 'tent';
  for (const [p, q, y] of POSTS) {
    const c = at(p, q);
    posts.bar(V3(c, 0), V3(c, y), 0.075, 8);
    drape(curtains, c, y);
    ties.add(new THREE.TorusGeometry(0.15, 0.035, 5, 12).rotateX(Math.PI / 2), X(c[0]), 1.36, Z(c[1]));
    b.collider(X(c[0]) - 0.2, X(c[0]) + 0.2, Z(c[1]) - 0.2, Z(c[1]) + 0.2, 0, y, true);
    glow.point(X(c[0]), y - 0.7, Z(c[1]), WARM);
  }
  for (const f of [LONG, HIGH]) b.collider(...(([a, c, d, e]: readonly number[]): [number, number, number, number] => [a, c, d, e])([Math.min(...f.ring.map((q) => X(q[0]))) + 1.5, Math.max(...f.ring.map((q) => X(q[0]))) - 1.5, Math.min(...f.ring.map((q) => Z(q[1]))) + 1.5, Math.max(...f.ring.map((q) => Z(q[1]))) - 1.5]), f.y + 0.1, f.y + 1.6);
  yield 'posts';
  // the valance, five metres at a time, the name over the middle of both fronts
  const plain = sheet.cell(300, 60, points(8));
  const named = sheet.cell(520, 100, points(8, 'CABANA'));
  const edge = (p0: number, p1: number, q: number, y: number, read: readonly number[], along: 'p' | 'q', word = false): void => {
    const n = Math.max(1, Math.round((p1 - p0) / 5));
    const w = (p1 - p0) / n;
    const down = y === HIGH.y ? VALANCE.high : VALANCE.long;
    for (let i = 0; i < n; i++) {
      const u = p0 + (i + 0.5) * w;
      const [x, z] = along === 'p' ? at(u, q) : at(q, u);
      for (const s of [1, -1]) hang(sheet, O, word && s > 0 ? named : plain, [x, y - down / 2 + 0.03, z], read[0] * s, read[1] * s, w, down);
    }
  };
  edge(-12.6, -5.2, -4.52, LONG.y, READ.north, 'p');
  edge(5.2, 12.5, -4.52, LONG.y, READ.north, 'p');
  edge(-12.6, -5.2, 4.62, LONG.y, READ.south, 'p');
  edge(5.2, 12.5, 4.62, LONG.y, READ.south, 'p');
  edge(-4.5, 4.6, -12.62, LONG.y, READ.west, 'q');
  edge(-4.5, 4.6, 12.52, LONG.y, READ.east, 'q');
  edge(-5.2, -2.6, -6.32, HIGH.y, READ.north, 'p');
  edge(-2.6, 2.6, -6.33, HIGH.y, READ.north, 'p', true);
  edge(2.6, 5.2, -6.32, HIGH.y, READ.north, 'p');
  edge(-5.2, -2.6, 6.42, HIGH.y, READ.south, 'p');
  edge(-2.6, 2.6, 6.43, HIGH.y, READ.south, 'p', true);
  edge(2.6, 5.2, 6.42, HIGH.y, READ.south, 'p');
  for (const [p, r] of [[-5.22, READ.west], [5.22, READ.east]] as const) for (const [q0, q1] of [[-6.3, -4.5], [4.6, 6.4]]) edge(q0, q1, p, HIGH.y, r, 'q');
  yield 'valance';
  cloth.mesh(b, look(b, 'cabana cloth', 256, 256, (g, w, h, dark) => {
    fill(g, dark ? '#6a5c4c' : '#f3ede0', 0, 0, w, h);
    for (let i = 0; i < 4; i++) fill(g, dark ? 'rgba(255,220,170,0.12)' : 'rgba(196,180,150,0.35)', (i * w) / 4, 0, 3, h);
  }, { rough: 0.9, night: 0.75 }));
  tint(b, under, 0xe6d6b8);
  tint(b, cord, 0xb8302a);
  tint(b, posts, 0xf4f0e6);
  tint(b, curtains, 0xefe4cc);
  tint(b, ties, 0xb8302a);
  floor.mesh(b, forecourt(b, '#e2d4bc', '#c0a888'));
  b.building(X(701.3), Z(-1133.9), 26, 15, '#f3ede0', 'Cabana Bar & Casino');
  b.zone('Wynn • The pool garden', X(676), X(764), Z(-1290), Z(-1072));
  yield 'cloth';
}

/** The porch before the hotel's slanting wall, with the door to the casino. */
function* porch(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [plaster, trim, glass, one, two, paved] = Array.from({ length: 6 }, () => new Faces(O));
  const sheet = boards(b);
  const d = POOL_DOOR;
  const ring: P[] = [[PORCH.x0, PORCH.z0], [d.x, PORCH.z0], [d.x, PORCH.z1], [PORCH.x0, PORCH.z1]];
  dress(ring, 0, PORCH.top, 4, (_x, _z, nx) => (nx > 0.9 ? null : plaster), 4);
  wall(plaster, [d.x, PORCH.z1], [d.x, PORCH.z0], 0, PORCH.top, 4, 4, [{ ...d, out: [1, 0] }]);
  trim.band(inset(outward(ring), -0.14), PORCH.top - 0.3, PORCH.top + 0.12, 4, 4, { closed: true });
  trim.deck(inset(outward(ring), -0.14), PORCH.top + 0.12, 4);
  trim.deck(inset(outward(ring), -0.14), PORCH.top - 0.3, 4, true);
  doorOf({ ...d, out: [1, 0] }, glass, trim);
  // an awning of orange and white over the door
  const n = 9;
  for (let i = 0; i < n; i++) {
    const [z0, z1] = [d.z + 2.5 - (i * 5) / n, d.z + 2.5 - ((i + 1) * 5) / n];
    const f = i % 2 ? one : two;
    const [a, c, e, g]: V[] = [[d.x + 1.5, 3.1, z0], [d.x + 1.5, 3.1, z1], [d.x + 0.02, 3.75, z1], [d.x + 0.02, 3.75, z0]];
    f.quad(a, c, e, g);
    f.quad(c, a, g, e);
  }
  hang(sheet, O, sheet.cell(300, 44, (g, w, h, dark) => {
    fill(g, dark ? '#6a3a1c' : '#8a5230', 0, 0, w, h);
    type(g, 'WYNN CASINO', w / 2, h / 2, w * 0.84, h * 0.6, { font: SERIF, color: dark ? '#ffe2a8' : '#f6e4bc' });
  }), [d.x + 0.06, 4.02, d.z], 0, -1, 3.6, 0.5);
  paved.deck([[d.x - 0.05, d.z - 3.4], [d.x + 6.6, d.z - 3.4], [d.x + 6.6, d.z + 3.4], [d.x - 0.05, d.z + 3.4]], 0.03, 3);
  plaster.mesh(b, stucco(b, 'cabana porch', '#dcc49a', 'rgba(140,110,70,0.25)', '#4a3a28', 'rgba(255,214,150,0.35)'));
  tint(b, trim, 0xf0e4c8);
  tint(b, one, 0xf6f0e2);
  tint(b, two, 0xd8803a);
  glass.mesh(b, leaves(b, 'cabana doors', '#8a6a3a', '#ffe0a8'), false);
  paved.mesh(b, forecourt(b, '#c8b79a', '#a89474'));
  solidRing(b, local(ring, O), 0, PORCH.top);
  for (const s of [-1, 1]) glow.point(X(d.x + 0.3), 2.5, Z(d.z + s * 2.4), WARM);
  yield 'porch';
}

function* garden(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [bowls, green, dark, red, white, pole] = Array.from({ length: 6 }, () => new Pile());
  const [linen, one, two, soil, hedge] = Array.from({ length: 5 }, () => new Faces(O));
  // round bushes in bowls
  const bowl = [[0.42, 0], [0.46, 0.05], [0.7, 0.35], [0.82, 0.68], [0.86, 0.76], [0.78, 0.76], [0.7, 0.62]].map(([r, y]) => new THREE.Vector2(r, y));
  for (const [p, q, r] of BOWLS) {
    const [x, z] = at(p, q);
    const g = new THREE.LatheGeometry(bowl, 18);
    g.scale(r / 0.85, 1, r / 0.85);
    bowls.add(g, X(x), 0, Z(z));
    const ball = new THREE.SphereGeometry(r, 26, 18);
    const at3 = ball.getAttribute('position');
    for (let i = 0; i < at3.count; i++) {
      const k = 1 + 0.03 * Math.sin((at3.getX(i) * 11 + at3.getY(i) * 13 + at3.getZ(i) * 9) / r);
      at3.setXYZ(i, at3.getX(i) * k, at3.getY(i) * k, at3.getZ(i) * k);
    }
    ball.computeVertexNormals();
    const uv = ball.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 3);
    green.add(ball, X(x), 0.7 + r * 0.8, Z(z));
    b.collider(X(x) - r, X(x) + r, Z(z) - r, Z(z) + r, 0, 0.7 + r * 1.6, true);
  }
  yield 'bowls';
  for (const [x, z, h] of CYPRESSES) {
    for (const [r, y, k] of [[0.62, 0.3, 0.62], [0.5, 0.42, 0.58]]) dark.add(new THREE.ConeGeometry(r, h * k, 9), X(x), h * (y + 0.06), Z(z), 0, y * 9);
    pole.add(new THREE.CylinderGeometry(0.09, 0.12, 0.8, 6), X(x), 0.4, Z(z));
    b.collider(X(x) - 0.35, X(x) + 0.35, Z(z) - 0.35, Z(z) + 0.35, 0, h * 0.8, true);
  }
  for (const [x0, x1, z0, z1] of BEDS) {
    soil.deck([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0.06, 4);
    for (const [a, c, e, g] of [[x0, x1, z0, z0 + 0.35], [x0, x1, z1 - 0.35, z1], [x0, x0 + 0.35, z0, z1], [x1 - 0.35, x1, z0, z1]]) box(hedge, a, c, e, g, 0, 0.5, 2);
    let i = 0;
    for (let z = z0 + 0.6; z < z1 - 0.5; z += 0.42) for (let x = x0 + 0.6; x < x1 - 0.45; x += 0.42) (Math.floor(i++ / 3) % 2 ? red : white).add(new THREE.IcosahedronGeometry(0.2 + (i % 4) * 0.025, 0), X(x), 0.3, Z(z), 0, i);
    b.collider(X(x0), X(x1), Z(z0), Z(z1), 0, 0.5);
  }
  yield 'beds';
  for (const [x, z, hx] of LOUNGERS) lounger(b, O, x, z, hx, 0, linen);
  for (const [x, z] of SHADES) {
    umbrella(O, x, z, 0, 1.45, one, two, pole);
    b.collider(X(x) - 0.08, X(x) + 0.08, Z(z) - 0.08, Z(z) + 0.08, 0, 2.6, true);
  }
  tint(b, bowls, 0xe0d2ba);
  green.mesh(b, look(b, 'cabana leaves', 256, 256, (g, w, h, night) => {
    fill(g, night ? '#0f1c10' : '#234a24', 0, 0, w, h);
    const next = run(77);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = (night ? ['#16301a', '#1d3a1e', '#0a140a'] : ['#2f6230', '#417a3a', '#173518'])[i % 3];
      g.fillRect(next() * w, next() * h, 5, 4);
    }
  }, { rough: 0.95, night: 0.35 }), true);
  tint(b, dark, 0x234a2a);
  tint(b, red, 0xc8283a);
  tint(b, white, 0xf4f0e8);
  tint(b, pole, 0xe8e0d0);
  tint(b, linen, 0xf6f4ee);
  tint(b, one, 0xf6f0e2);
  tint(b, two, 0xd8803a);
  tint(b, soil, 0x3a2a1c);
  tint(b, hedge, 0x35602f);
  yield 'loungers';
  yield* tents(b, glow);
  const poses = ['free', 'talk', 'phone'] as const;
  standers(b, 'cabana-guests', GUESTS.map(([p, q, yaw], i) => ({ x: X(at(p, q)[0]), y: 0, z: Z(at(p, q)[1]), yaw, pose: poses[i] })));
  yield 'guests';
  yield* boards(b).build(0.1, 0.9, { roughness: 0.6, alphaTest: 0.4 });
}

/** The cabanas along the hotel's wall: four posts, a striped peak, curtains at the front, a bed anybody may lie on. */
function* tents(b: DistrictBuilder, glow: Glow): Generator<string> {
  const sheet = boards(b);
  const t = TENTS;
  const [frame, gold, sheets, floor] = [new Pile(), new Pile(), new Faces(O), new Faces(O)];
  const kinds = [{ a: '#d8803a', cloth: new Faces(O), curtain: new Pile(), color: 0xd8803a }, { a: '#4a9ac8', cloth: new Faces(O), curtain: new Pile(), color: 0x4a9ac8 }];
  const edge = kinds.map((k) => sheet.cell(240, 34, valance([k.a, '#f6f0e2'], k.a)));
  const pc = (t.p0 + t.p1) / 2;
  for (const [i, q] of t.qs.entries()) {
    const k = kinds[i % 2];
    const [q0, q1] = [q - t.half, q + t.half];
    const ring = [at(t.p0, q0), at(t.p1, q0), at(t.p1, q1), at(t.p0, q1)];
    const peak = outward(ring);
    const top = at(pc, q);
    // a peak that hangs in: two slopes, in stripes
    const tips = mansard(k.cloth, peak, t.y, t.y + 0.5, 0.85, 1.2);
    tips.forEach((a, j) => {
      const c = tips[(j + 1) % 4];
      k.cloth.tri([a[0], t.y + 0.5, a[1]], [c[0], t.y + 0.5, c[1]], [top[0], t.top, top[1]], [0, 0], [1, 0], [0.5, 1]);
    });
    k.cloth.quad([ring[3][0], 0.05, ring[3][1]], [ring[0][0], 0.05, ring[0][1]], [ring[0][0], t.y, ring[0][1]], [ring[3][0], t.y, ring[3][1]], 0, 3, 0, 2);
    k.cloth.quad([ring[0][0], 0.05, ring[0][1]], [ring[3][0], 0.05, ring[3][1]], [ring[3][0], t.y, ring[3][1]], [ring[0][0], t.y, ring[0][1]], 0, 3, 0, 2);
    gold.add(new THREE.SphereGeometry(0.11, 8, 6), X(top[0]), t.top + 0.08, Z(top[1]));
    for (const [j, c] of ring.entries()) {
      frame.bar(V3(c, 0), V3(c, t.y), 0.05, 6);
      if (j === 1 || j === 2) drape(k.curtain, c, t.y, 0.8);
      b.collider(X(c[0]) - 0.16, X(c[0]) + 0.16, Z(c[1]) - 0.16, Z(c[1]) + 0.16, 0, t.y, true);
    }
    for (const [u, w, read] of [[at(t.p1 + 0.02, q), t.half * 2, READ.east], [at(pc, q0 - 0.02), t.p1 - t.p0, READ.north], [at(pc, q1 + 0.02), t.p1 - t.p0, READ.south]] as const) for (const s of [1, -1]) hang(sheet, O, edge[i % 2], [u[0], t.y - 0.18, u[1]], read[0] * s, read[1] * s, w, 0.42);
    // the bed: white, its head to the wall
    const bed = at(pc - 0.3, q);
    sheets.bar(bed[0], bed[1], AX, AZ, 0.98, 0.72, 0.1, 0.42, 4);
    const head = at(t.p0 + 0.45, q);
    sheets.bar(head[0], head[1], AX, AZ, 0.16, 0.72, 0.42, 0.78, 4);
    b.collider(X(bed[0]) - 0.85, X(bed[0]) + 0.85, Z(bed[1]) - 0.65, Z(bed[1]) + 0.65, 0, 0.42, true);
    b.seat({ kind: 'lounger', x: X(bed[0]), y: 0, z: Z(bed[1]), h: 0.44, yaw: Math.atan2(AX, AZ), furniture: true, reach: 1.6 });
    floor.deck([at(t.p0 - 0.1, q0 - 0.3), at(t.p1 + 0.4, q0 - 0.3), at(t.p1 + 0.4, q1 + 0.3), at(t.p0 - 0.1, q1 + 0.3)], 0.03, 3);
    glow.point(X(top[0]), t.y - 0.4, Z(top[1]), WARM);
    if (i % 2) yield 'tents';
  }
  for (const k of kinds) {
    k.cloth.mesh(b, look(b, `cabana stripes ${k.a}`, 128, 64, (g, w, h, dark) => {
      for (let i = 0; i < 4; i++) fill(g, i % 2 ? '#f6f0e2' : k.a, (i * w) / 4, 0, w / 4, h);
      if (dark) fill(g, 'rgba(30,18,12,0.55)', 0, 0, w, h);
    }, { rough: 0.9, night: 0.6 }));
    tint(b, k.curtain, k.color);
  }
  tint(b, frame, 0xf0ebe0);
  tint(b, gold, 0xc8a24a);
  tint(b, sheets, 0xf4f1ea);
  floor.mesh(b, forecourt(b, '#e2d4bc', '#c0a888'));
  yield 'cabanas';
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), {
    id: 'hero-cabana',
    zone: 'Wynn • The pool garden',
    origin: O,
    site: SITE,
    seenFrom: 260,
    paving: null,
    estimate: { vertices: 26000, geometryMB: 1.6, canvasMB: 14 },
    pieces: [pavilion, porch, garden],
  });
}
