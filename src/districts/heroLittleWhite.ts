// A Little White Wedding Chapel, 1301 S Las Vegas Boulevard, after photographs: the long white chapel under a white shingle roof, its gabled porch and thin
// steeple, the tall sign with the hearts, the iron fence with hearts on it, and the Tunnel of Love: the white vault over the drive-through, from its board on
// the side street round the bend to the gold arch at the Boulevard, with the painted night sky inside. One can drive through it; the window sells too.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { sideCatalog } from '../world/sideShopCatalogs.ts';
import { Garden, LANTANA, ROSES } from './heroChapelGarden.ts';
import { FLOOR_Y, Frame, Kit, arc, box, bulbs, fence, hangCell, house, local, paced, plate, solid, solidRing, spire, urn } from './heroChapelKit.ts';
import * as A from './heroChapelArt.ts';
import * as C from './heroChapelsPlan.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { lit, picture } from './heroParisKit.ts';
import { FAN, HEDGE, SHRUB, plant } from './plantingKit.ts';
import type { Paint } from './placeKit.ts';
import { plazaFloor } from './plazaFloor.ts';
import { standers } from './standers.ts';

const ME = C.CHAPELS.little;
const WHITE = 0xf6f5f1;
const PALE = 0xeeece6;
const GOLD = 0xcf9f3a;
const LAWN = 0x55a548;

export function* littleWhite(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const F = Frame.of(C.LITTLE, ME.origin);
  const scallop = k.art.cell(512, 72, A.scallops(16, '#fbfaf6', '#a29b86'));
  /** Scallops along the foot of an eave or a canopy, in a frame. */
  const trim = (X: Frame, u0: number, u1: number, y: number, v: number, h = 0.26): void => {
    const n = Math.max(1, Math.round((u1 - u0) / 2.4));
    for (let i = 0; i < n; i++) hangCell(k.art, scallop, X, u0 + ((i + 0.5) * (u1 - u0)) / n, y - h, (u1 - u0) / n, h, v);
  };

  // ---- the chapel: eaves to the street, gables north and south
  const [w, deep, eaves, rise] = [C.LITTLE.w, 9, 2.9, 2.4];
  house(k, F.turn(w / 2, -deep / 2, 1), { w: deep, d: w, eaves, rise, over: 0.4, overFront: 0.4, overBack: 0.4, wall: k.boards, c: WHITE, roof: 0xf4f2ec, trim: WHITE });
  solid(b, F, -w / 2, w / 2, -deep, 0, 0, eaves + 1);
  trim(F, -w / 2 - 0.4, w / 2 + 0.4, 2.74, 0.42);
  for (const u of [-4.4, -2.3, -0.2]) {
    hangCell(k.art, k.art.cell(150, 180, A.sash), F, u, 1, 1.25, 1.35, 0.025);
    box(k.plain, F, u - 0.72, u + 0.72, 0.9, 1, 0, 0.1, WHITE);
  }
  // the porch: gable, bow with the name, two white leaves behind it
  const P = C.LITTLE_PORCH;
  const G = F.at(P.u, P.v);
  house(k, G, { w: P.w, d: P.v, eaves: P.eaves, rise: P.rise, over: 0.42, overFront: 0.35, overBack: 1.6, wall: k.boards, c: WHITE, roof: 0xf4f2ec, trim: WHITE, sides: false, back: false, gableOnly: true });
  for (const s of [-1, 1]) {
    // scallops up the gable, the frame of the way in, a lattice to each side
    for (let i = 0; i < 9; i++) {
      const [u, y] = [s * (0.12 + i * 0.225), P.eaves + P.rise + 0.02 - (0.12 + i * 0.225) * (P.rise / (P.w / 2))];
      k.plain.fan([G.p(u - 0.115, y + 0.06, 0.37), G.p(u - 0.07, y - 0.1, 0.37), G.p(u + 0.07, y - 0.1, 0.37), G.p(u + 0.115, y + 0.06, 0.37)], [[0, 0], [0, 0], [0, 0], [0, 0]], 0xffffff);
    }
    box(k.plain, G, s * 1.55 - 0.08, s * 1.55 + 0.08, 0, P.eaves, -0.16, 0, 0xffffff);
    box(k.plain, G, s * 1.55 - 0.06, s * 1.55 + 0.06, P.eaves - 0.14, P.eaves, -P.v, 0, 0xffffff);
    box(k.plain, G, s * 1.55 - 0.05, s * 1.55 + 0.05, 0, 0.55, -P.v, -0.16, 0xffffff);
    solid(b, G, s * 1.55 - 0.08, s * 1.55 + 0.08, -P.v, 0, 0, P.eaves);
    const L = G.turn(s * 1.55, -P.v / 2, s > 0 ? 1 : 3);
    const vine = k.art.cell(70, 280, A.vine);
    for (let i = 0; i < 5; i++) hangCell(k.art, vine, L, -1.2 + i * 0.6, 0.55, 0.42, P.eaves - 0.7, 0);
  }
  hangCell(k.art, k.art.cell(560, 210, A.nameBow('LITTLE WHITE CHAPEL', '#4a4648')), G, 0, 1.98, 3.36, 1.26, 0.04);
  hangCell(k.art, k.art.cell(110, 60, A.number('1301', '#f3f1ea', '#3a3b40')), G, 0, P.eaves + 0.86, 0.5, 0.27, 0.03);
  hangCell(k.art, k.art.cell(330, 390, A.scrollDoor), F, P.u, 0.02, 2.1, 2.46, 0.03);
  for (const s of [-1, 1]) lantern(k, G.at(s * 1.18, -P.v + 0.16), 1.95);
  // the steeple on the ridge behind the porch
  box(k.boards, F, P.u - 0.95, P.u + 0.55, 4.4, 6, -deep / 2 - 0.75, -deep / 2 + 0.75, WHITE);
  box(k.plain, F, P.u - 1.05, P.u + 0.65, 6, 6.14, -deep / 2 - 0.85, -deep / 2 + 0.85, WHITE);
  spire(k.plain, F, P.u - 0.2, -deep / 2, 0.52, 6.14, 11.6, 0xffffff, 0.03);
  yield 'little white chapel';

  // ---- the wing of rooms behind it, the block beside the drive, the big white building over the side street
  const flat = (ring: readonly C.P[], h: number, c = PALE): void => {
    const r = local(ring, ME.origin);
    k.plain.prism(r, 0, h, c, false, 0xdad8d2);
    k.plain.prism(grown(r, 0.09), h - 0.35, h - 0.1, WHITE, true);
    solidRing(b, r, 0, h);
  };
  flat([[2085.4, -4473.6], [2118.2, -4473.6], [2118.2, -4476.3], [2144.2, -4476.3], [2144.2, -4467.3], [2119.8, -4467.3], [2119.8, -4464.6], [2085.4, -4464.5]], 3.7);
  flat([[2101.5, -4489.8], [2112.2, -4489.9], [2112.3, -4474.8], [2101.7, -4474.6]], 4.6);
  const round = k.art.cell(150, 250, A.arched());
  const chapelTwo = Frame.of(C.front([2112.2, -4489.9], [2101.5, -4489.8]), ME.origin);
  const byDrive = Frame.of(C.front([2101.5, -4489.8], [2101.7, -4474.6]), ME.origin);
  for (const u of [-3.6, 3.6]) hangCell(k.art, round, chapelTwo, u, 0.9, 1.2, 2.1, 0.03);
  hangCell(k.art, round, chapelTwo, 0, 0.9, 1.5, 2.6, 0.03);
  for (const u of [-6, -3, 0, 3, 6]) hangCell(k.art, round, byDrive, u, 0.9, 1.1, 1.95, 0.03);
  const south = Frame.of(C.front([2085.4, -4464.5], [2119.8, -4464.6]), ME.origin);
  const sash = k.art.cell(150, 110, A.sash);
  for (let u = -14; u <= 15; u += 4.1) hangCell(k.art, sash, south, u, 1.1, 1.7, 1.25, 0.03);
  yield* over(b, k, sash);
  yield 'little white wings';

  // ---- the tall sign: a pole with two boxes on it, square to the street
  const post = local([C.LITTLE_POLE], ME.origin)[0];
  const street = Math.atan2(-0.478, 0.879); // (its face looks down the street)
  const S = new Frame(post[0], post[1], street);
  k.plain.post(...post, 0.27, 0, 3.3, PALE, 14);
  for (const y of [0, 2.5, 2.8, 3.05]) k.plain.post(...post, 0.35, y, y + 0.14, PALE, 14);
  k.plain.post(...post, 0.24, 5.6, 6.3, PALE, 12);
  b.collider(post[0] - 0.33, post[0] + 0.33, post[1] - 0.33, post[1] + 0.33, 0, 10, true);
  const [upper, banner, digits] = [k.art.cell(470, 570, A.littleBoard), k.art.cell(470, 350, A.littleBanner), k.art.cell(60, 240, pole1301)];
  box(k.plain, S, -1.3, 1.3, 3.2, 3.42, -0.36, 0.36, PALE);
  box(k.plain, S, -1.55, 1.55, 3.42, 5.72, -0.5, 0.5, WHITE);
  box(k.plain, S, -1.25, 1.25, 6.02, 6.2, -0.34, 0.34, PALE);
  const ring = A.LITTLE_BOARD.map(([x, y]) => [(x - 0.5) * 3.1, 6.2 + (1 - y) * 3.75] as const).reverse();
  plate(k.plain, S, ring, 0.5, WHITE, 1, 0xf1efe9);
  for (const X of [S, S.turn(0, 0, 2)]) {
    hangCell(k.art, upper, X, 0, 6.2, 3.1, 3.75, 0.515);
    hangCell(k.art, banner, X, 0, 3.42, 3.1, 2.3, 0.515);
    hangCell(k.art, digits, X, 0, 1.0, 0.34, 1.4, 0.29);
    // the bent rod over the gable, a red tube after dark
    for (const [p, q] of [[[-0.93, 9.42], [0, 9.98]], [[0, 9.98], [0.93, 9.42]]]) {
      k.plain.bar(X.p(p[0], p[1], 0.46), X.p(q[0], q[1], 0.46), 0.07, WHITE);
      k.lamp.bar(X.p(p[0], p[1] + 0.05, 0.5), X.p(q[0], q[1] + 0.05, 0.5), 0.045, 0xff3a28);
    }
    tube(k, X, ring.map(([u, y]) => [u * 0.975, 6.25 + (y - 6.2) * 0.977] as const), 0.53, 0x9ff0ff);
  }
  yield 'little white sign';

  yield* tunnel(b, k, trim);

  // ---- the fence along the walk: vines and hearts at its posts
  const vine = k.art.cell(70, 280, A.vine);
  const wire = k.art.cell(80, 100, A.wireHeart);
  for (const l of C.LITTLE_FENCES) {
    const line = local(l, ME.origin);
    const posts = fence(b, k.plain, line, { h: 1.75, gap: 0.13, bar: 0.03, c: 0xffffff, wave: 0.2, span: 1.25 });
    posts.forEach(([x, z], i) => {
      const [px, pz] = posts[Math.min(posts.length - 1, i + 1)];
      const [qx, qz] = posts[Math.max(0, i - 1)];
      const X = new Frame(x, z, Math.atan2(-(pz - qz), px - qx));
      hangCell(k.art, wire, X, 0, 1.74, 0.24, 0.3, 0);
      if (i % 2) hangCell(k.art, vine, X, 0, 0.1, 0.27, 1.52, 0.045);
    });
    for (const i of [0, posts.length - 1]) k.plain.box(posts[i][0], 0.92, posts[i][1], 0.12, 1.84, 0.12, F.yaw, 0xffffff);
  }
  yield 'little white fence';
  yield* k.finish();
}

const pole1301: Paint = (g, w, h, dark) => {
  g.fillStyle = dark ? '#ff3a2c' : '#c81418';
  g.font = `bold ${Math.round(w * 1.15)}px Georgia, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  [...'1301'].forEach((c, i) => g.fillText(c, w / 2, h * (0.13 + i * 0.25)));
};

/** A tube of light round an outline, on after dark. */
function tube(k: Kit, X: Frame, ring: readonly P2[], v: number, c: number): void {
  ring.forEach(([u, y], i) => {
    const [p, q] = ring[(i + 1) % ring.length];
    k.lamp.bar(X.p(u, y, v), X.p(p, q, v), 0.04, c);
  });
}

function lantern(k: Kit, X: Frame, y: number): void {
  box(k.plain, X, -0.02, 0.02, y + 0.3, y + 0.34, -0.16, 0, 0xffffff);
  box(k.lamp, X, -0.07, 0.07, y, y + 0.24, -0.07, 0.07, 0xffe6b0);
  spire(k.plain, X, 0, 0, 0.11, y + 0.24, y + 0.38, 0xffffff);
}

/** An outline a little wider all round (its corners pushed out). */
function grown(r: readonly P2[], d: number): P2[] {
  let area = 0;
  r.forEach((p, i) => (area += p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1]));
  const s = area > 0 ? 1 : -1;
  return r.map((p, i) => {
    const [a, c] = [r[(i + r.length - 1) % r.length], r[(i + 1) % r.length]];
    const n = (u: P2, v: P2): P2 => {
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
      return [((v[1] - u[1]) / l) * s, (-(v[0] - u[0]) / l) * s];
    };
    const [m, q] = [n(a, p), n(p, c)];
    const t = d / (1 + m[0] * q[0] + m[1] * q[1]);
    return [p[0] + (m[0] + q[0]) * t, p[1] + (m[1] + q[1]) * t] as const;
  });
}

/** Over the side street: two white floors with blue glass, the corner tower with its tiled cap, and the pylon with the singer. */
function* over(b: DistrictBuilder, k: Kit, sash: ReturnType<Kit['art']['cell']>): Generator<string> {
  const ring: readonly C.P[] = [[2137.3, -4515.4], [2137.3, -4506], [2133.1, -4503.5], [2092.9, -4503.5], [2090.7, -4506.8], [2096, -4515.6]];
  const r = local(ring, ME.origin);
  k.plain.prism(r, 0, 7.4, PALE, false, 0xdad8d2);
  k.plain.prism(grown(r, 0.12), 7, 7.3, WHITE, true);
  k.plain.prism(grown(r, 0.08), 3.6, 3.85, WHITE, true);
  solidRing(b, r, 0, 7.4);
  const south = Frame.of(C.front(ring[3], ring[2]), ME.origin);
  for (let u = -16.5; u <= 18; u += 3.45) {
    hangCell(k.art, sash, south, u, 4.6, 1.9, 1.35, 0.03);
    hangCell(k.art, sash, south, u, 1.2, 1.9, 1.35, 0.03);
  }
  const west = Frame.of(C.front(ring[5], ring[4]), ME.origin);
  for (const [u, y] of [[-2.8, 4.5], [0.4, 4.5], [-2.8, 1.1], [0.4, 1.1]]) hangCell(k.art, sash, west, u, y, 2.3, 1.8, 0.03);
  // the tower at the corner
  const T = Frame.of(C.front([2091.9, -4508.6], [2094.5, -4504.2]), ME.origin);
  box(k.plain, T, -1.6, 1.6, 7.3, 9.2, -3.6, -0.4, WHITE);
  box(k.plain, T, -1.95, 1.95, 9.2, 9.45, -3.95, -0.05, WHITE);
  const tip = T.p(0, 11.2, -2);
  const base = [T.p(-2.05, 9.45, 0.05), T.p(2.05, 9.45, 0.05), T.p(2.05, 9.45, -4.05), T.p(-2.05, 9.45, -4.05)];
  base.forEach((p, i) => k.roof.fan([p, base[(i + 1) % 4], tip], [[0, 0], [4.1, 0], [2.05, 2.8]], 0xf2f0ea));
  yield 'little white annex';

  // the pylon: a little temple with the singer in it, the pink oval under him
  const [px, pz] = local([C.WITH_LOVE], ME.origin)[0];
  const S = new Frame(px, pz, Math.atan2(-0.478, 0.879));
  box(k.plain, S, -0.22, 0.22, 0, 2, -0.22, 0.22, WHITE, false);
  solid(b, S, -0.4, 0.4, -0.3, 0.3, 0, 6.2);
  box(k.plain, S, -0.75, 0.75, 2.7, 6.1, -0.28, 0.28, WHITE);
  box(k.plain, S, -0.95, 0.95, 6.1, 6.7, -0.46, 0.46, WHITE);
  plate(k.plain, S, [[-1.08, 6.7], [1.08, 6.7], [0, 7.3]], 0.52, WHITE, 1.04, 0xf4f2ec);
  const [king, words, oval] = [k.art.cell(190, 430, A.kingPanel), k.art.cell(230, 90, A.withLove), k.art.cell(300, 130, A.weddingOval)];
  for (const X of [S, S.turn(0, 0, 2)]) {
    hangCell(k.art, king, X, 0, 2.85, 1.36, 3.1, 0.3);
    hangCell(k.art, words, X, 0, 6.14, 1.5, 0.52, 0.475);
    hangCell(k.art, oval, X, 0, 1.75, 2.1, 0.92, 0.34);
  }
  plate(k.plain, S, arc(0, 2.21, 1.12, 0.52, 0, Math.PI * 1.94, 22), 0.3, 0xf3dfe6, 0.6, 0xf6f2f0);
}

/** The way across the vault, from its street side (-1) to the other (1): how high it is there. */
const vault = (s: number): number => C.TUNNEL.eaves + C.TUNNEL.rise * Math.sqrt(Math.max(0, 1 - s * s));
const STEPS = 14;
const share = (i: number): number => -Math.cos((i / STEPS) * Math.PI);

function* tunnel(b: DistrictBuilder, k: Kit, trim: (X: Frame, u0: number, u1: number, y: number, v: number, h?: number) => void): Generator<string> {
  const { north: N, west: W, eaves } = C.TUNNEL;
  const [ox, oz] = [ME.origin.x, ME.origin.z];
  const E = Frame.of(C.EXIT, ME.origin);
  const exitX = (s: number): number => { // where the west end is cut along the street
    const t = (s + 1) / 2;
    const [p, q] = [C.on(C.EXIT, -C.EXIT.w / 2, 0), C.on(C.EXIT, C.EXIT.w / 2, 0)];
    return p[0] + (q[0] - p[0]) * t - ox;
  };
  // across the vault of each arm at share s; the arms meet on the bend's diagonal
  const at = (s: number): { x: number; z: number; w: number } => ({ x: N.x + s * N.half - ox, z: W.z + s * W.half - oz, w: exitX(s) });
  const sky = new Faces();
  let run = 0;
  const north = N.z - oz;
  const [long, tall] = [23.6, 13.9]; // the two arms' lengths on the painted sky
  for (let i = 0; i < STEPS; i++) {
    const [s, t] = [share(i), share(i + 1)];
    const [p, q] = [at(s), at(t)];
    const [y, h] = [vault(s), vault(t)];
    const out = 0.1;
    // the white skin over the west arm, seen from above, and its painted inside; then the same for the north arm
    k.plain.quad([p.x, y + out, p.z], [p.w, y + out, p.z], [q.w, h + out, q.z], [q.x, h + out, q.z], WHITE, 0, 0, 0, 0);
    k.plain.quad([q.x, h + out, q.z], [q.x, h + out, north], [p.x, y + out, north], [p.x, y + out, p.z], WHITE, 0, 0, 0, 0);
    const [v0, v1] = [run / STEPS, (run + 1) / STEPS];
    const wu = (x: number): number => 1 - (x - exitX(1)) / long;
    const nu = (z: number): number => ((z - north) / tall) * 0.6;
    sky.quad([p.w, y, p.z], [p.x, y, p.z], [q.x, h, q.z], [q.w, h, q.z], 0xffffff, 0, 0, 0, 0);
    sky.place([[wu(p.w), 0.42 + 0.58 * v0], [wu(p.x), 0.42 + 0.58 * v0], [wu(q.x), 0.42 + 0.58 * v1], [wu(q.w), 0.42 + 0.58 * v1]]);
    sky.quad([p.x, y, p.z], [p.x, y, north], [q.x, h, north], [q.x, h, q.z], 0xffffff, 0, 0, 0, 0);
    sky.place([[nu(p.z), 0.4 * v0], [nu(north), 0.4 * v0], [nu(north), 0.4 * v1], [nu(q.z), 0.4 * v1]]);
    run++;
  }
  const painted = picture(b, 1024, 800, (g) => {
    g.save();
    A.vows(['I Love You...', 'I Need You...', 'I Want You...', "I Can't Live Without You"], 0.3, 3)(g, 1024, 464);
    g.restore();
    g.save();
    g.translate(0, 480);
    g.beginPath();
    g.rect(0, 0, 1024, 320);
    g.clip();
    A.vows(['Welcome', 'I Love You...'], 0.2, 8)(g, 614, 320);
    g.restore();
  }, false);
  const under = lit(b, { map: painted, emissiveMap: painted, roughness: 0.9, side: THREE.DoubleSide }, 0.42, 0.85);
  sky.mesh(b, under, false);
  yield 'tunnel sky';

  // the beams the vault stands on, scallops hanging from them, columns with gold rings
  const zs = [W.z - W.half - oz, W.z + W.half - oz];
  const xs = [N.x - N.half - ox, N.x + N.half - ox];
  const legs: { a: P2; b: P2; yaw: number }[] = [
    { a: [exitX(-1), zs[0]], b: [xs[0], zs[0]], yaw: Math.PI }, // the garden side
    { a: [exitX(1), zs[1]], b: [xs[1], zs[1]], yaw: 0 }, // the chapel side
    { a: [xs[0], north], b: [xs[0], zs[0]], yaw: -Math.PI / 2 },
    { a: [xs[1], north], b: [xs[1], zs[1]], yaw: Math.PI / 2 },
  ];
  for (const { a, b: e, yaw } of legs) {
    const [mx, mz, l] = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2, Math.hypot(e[0] - a[0], e[1] - a[1])];
    const X = new Frame(mx, mz, yaw);
    box(k.plain, X, -l / 2, l / 2, eaves - 0.2, eaves + 0.12, -0.1, 0.1, WHITE);
    trim(X, -l / 2, l / 2, eaves - 0.16, 0.12, 0.3);
    bulbs(k.glow, X, [[-l / 2, eaves + 0.02], [l / 2, eaves + 0.02]], 0.13, 0.42, 0.035);
  }
  // gold ribs with bulbs over the vault
  const rib = (pts: readonly (readonly [number, number, number])[], c: number): void => {
    for (let i = 1; i < pts.length; i++) k.plain.bar(pts[i - 1], pts[i], 0.07, c);
  };
  for (let x = exitX(1) + 3.4; x < xs[0] - 0.5; x += 3.4) rib(Array.from({ length: STEPS + 1 }, (_, i) => [x, vault(share(i)) + 0.12, at(share(i)).z] as const), GOLD);
  for (let z = north + 2.7; z < zs[0] - 0.4; z += 2.7) rib(Array.from({ length: STEPS + 1 }, (_, i) => [at(share(i)).x, vault(share(i)) + 0.12, z] as const), GOLD);
  rib(Array.from({ length: STEPS + 1 }, (_, i) => [at(share(i)).x, vault(share(i)) + 0.12, at(share(i)).z] as const), GOLD);
  const column = (x: number, z: number): void => {
    k.plain.post(x, z, 0.13, 0, eaves - 0.2, WHITE, 12);
    for (const [y, h, r, c] of [[0, 0.22, 0.24, WHITE], [0.22, 0.1, 0.18, GOLD], [2.0, 0.14, 0.16, GOLD], [eaves - 0.42, 0.22, 0.2, GOLD]] as const) k.plain.post(x, z, r, y, y + h, c, 12);
    b.collider(x - 0.17, x + 0.17, z - 0.17, z + 0.17, 0, eaves, true);
  };
  for (const [x, z] of paced([[exitX(-1) + 0.3, zs[0]], [xs[0], zs[0]]], 3.7)) column(x, z);
  for (const [x, z] of paced([[xs[0], north + 0.2], [xs[0], zs[0]]], 4.2).slice(0, -1)) column(x, z);
  for (const [x, z] of paced([[xs[1], north + 0.2], [xs[1], zs[1]]], 3.6)) column(x, z);
  for (const [x, z] of paced([[exitX(1) + 0.3, zs[1]], [xs[1], zs[1]]], 4.3).slice(0, -1)) column(x, z);
  yield 'tunnel columns';

  // ---- the gold arch at the Boulevard: a half-round front, the white shell with gold ribs, the heart and its scrolls
  const half = C.EXIT.w / 2 + 0.18;
  const rim = arc(0, eaves - 0.05, half, C.TUNNEL.rise + 0.35, 0, Math.PI, 22);
  plate(k.plain, E, rim, 0.2, GOLD, 0.24, GOLD);
  bulbs(k.glow, E, rim, 0.26, 0.21, 0.04);
  bulbs(k.glow, E, [[-half, eaves + 0.02], [half, eaves + 0.02]], 0.26, 0.21, 0.04);
  k.plain.bar(E.p(-half, eaves - 0.08, 0.16), E.p(half, eaves - 0.08, 0.16), 0.2, 0xb88a2a);
  trim(E, -half, half, eaves - 0.1, 0.24, 0.3);
  shell(k, E.at(0, 0.2), 1.35, eaves + 0.28, 1.15);
  const top = eaves + C.TUNNEL.rise + 0.28;
  plate(k.plain, E, [[-0.75, top - 0.1], [0.75, top - 0.1], [0.24, top + 0.4], [0.12, top + 0.75], [-0.12, top + 0.75], [-0.24, top + 0.4]], 0.24, GOLD, 0.26, 0xb88a2a);
  const heart = heartRing(0, top + 1.1, 0.8);
  plate(k.plain, E, heart, 0.28, GOLD, 0.3, 0xb88a2a);
  tube(k, E, heartRing(0, top + 1.1, 0.62), 0.31, 0xff4a3c);
  const scroll = k.art.cell(220, 110, A.goldScroll);
  for (const X of [E, E.turn(0, 0.1, 2)]) for (const s of [-1, 1]) hangCell(k.art, scroll, X, s * 1.02, top - 0.16, 1.3, 0.66, 0.27);
  hangCell(k.art, k.art.cell(430, 128, A.plaque('The Little White Wedding Chapel', 'Drive Thru Exit')), E, 0, eaves - 0.12, 2.3, 0.62, 0.42);
  for (const s of [-1, 1]) {
    const [x, z] = E.g(s * (half - 0.08), 0.05);
    k.plain.post(x, z, 0.17, 0, eaves, 0xf4f2ec, 12);
    k.plain.box(x, 0.2, z, 0.5, 0.4, 0.5, E.yaw, GOLD, false);
    for (const y of [1.55, eaves - 0.4]) k.plain.post(x, z, 0.21, y, y + 0.2, GOLD, 12);
    b.collider(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 0, eaves, true);
  }
  // the gate's two leaves stand open along the sides of the drive
  const leaf = k.art.cell(300, 250, A.musicGate);
  for (const [z, s] of [[zs[0] + 0.32, -1], [zs[1] - 0.32, 1]] as const) {
    const X = new Frame(exitX(s) + 1.75, z, s < 0 ? 0 : Math.PI);
    hangCell(k.art, leaf, X, 0, 0.06, 2.6, 2.2, 0);
    solid(b, X, -1.3, 1.3, -0.05, 0.05, 0, 2.2);
  }
  yield 'tunnel exit';

  // ---- the mouth on the side street: the half-round board that says welcome
  const M = new Frame(N.x - ox, north, Math.PI);
  const big = arc(0, eaves - 0.05, N.half + 0.25, C.TUNNEL.rise + 0.35, 0, Math.PI, 22);
  plate(k.plain, M, big, 0.12, WHITE, 0.16, GOLD);
  hangCell(k.art, k.art.cell(760, 200, A.welcome), M, 0, eaves - 0.05, N.half * 2 + 0.5, C.TUNNEL.rise + 0.35, 0.14);
  bulbs(k.glow, M, big, 0.17, 0.26, 0.04);
  k.plain.bar(M.p(-N.half - 0.2, eaves - 0.1, 0.1), M.p(N.half + 0.2, eaves - 0.1, 0.1), 0.2, GOLD);
  bulbs(k.glow, M, [[-N.half, eaves - 0.1], [N.half, eaves - 0.1]], 0.22, 0.3, 0.035);
  trim(M, -N.half - 0.2, N.half + 0.2, eaves - 0.2, 0.18, 0.3);

  // ---- the garden wall along the drive, and the window one drives up to
  const side = Frame.of(C.front([2087.2, -4474.6], [2076.4, -4474.6]), ME.origin); // (the chapel's north wall)
  const garden = k.art.cell(700, 260, A.mural);
  hangCell(k.art, garden, side, 2.45, 0.02, 5.6, 2.6, 0.03);
  const rooms = Frame.of(C.front([2101, -4473.6], [2087.4, -4473.6]), ME.origin);
  for (const u of [-3.5, 3.5]) hangCell(k.art, garden, rooms, u, 0.02, 6.2, 2.7, 0.03);
  const DW = side.at(C.LITTLE.x + 5.4 - C.LITTLE_WINDOW[0], 0);
  hangCell(k.art, k.art.cell(300, 250, A.driveWindow), DW, 0, 0.75, 2.3, 1.9, 0.05);
  box(k.plain, DW, -1.25, 1.25, 0.66, 0.78, 0, 0.36, 0xffffff);
  shell(k, DW, 1.35, 2.62, 0.72);
  hangCell(k.art, k.art.cell(430, 110, A.plaque('The Little White Wedding Chapel', 'Drive Thru Window')), DW, 0, 2.86, 2.4, 0.6, 0.78);
  yield 'tunnel window';
}

function heartRing(x: number, y: number, s: number): P2[] {
  return Array.from({ length: 24 }, (_, i) => {
    const t = (i / 24) * Math.PI * 2;
    return [x - (16 * Math.sin(t) ** 3 * s) / 32, y + ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s) / 32] as const;
  });
}

/** The awning like half a shell: cream gores with gold ribs, scalloped at the foot, lit through after dark. */
function shell(k: Kit, X: Frame, r: number, y: number, h: number): void {
  const n = 8;
  const at = (i: number, t: number): readonly [number, number, number] => {
    const a = Math.PI * (i / n);
    const q = Math.sin((t * Math.PI) / 2);
    return X.p(-Math.cos(a) * r * q, y + h * Math.cos((t * Math.PI) / 2), Math.sin(a) * r * 0.75 * q);
  };
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 4; j++) {
      const [t0, t1] = [j / 4, (j + 1) / 4];
      k.lamp.quad(at(i, t1), at(i + 1, t1), at(i + 1, t0), at(i, t0), i % 2 ? 0xffe6a6 : 0xfff0c4, 0, 0, 0, 0);
      k.plain.quad(at(i + 1, t1), at(i, t1), at(i, t0), at(i + 1, t0), 0xd9d2c0, 0, 0, 0, 0);
    }
    const [p, q] = [at(i, 1), at(i + 1, 1)];
    const low: P2[] = [[0, 0], [0.18, -0.13], [0.5, -0.2], [0.82, -0.13], [1, 0]];
    k.plain.fan(low.map(([t, d]) => [p[0] + (q[0] - p[0]) * t, p[1] + d, p[2] + (q[2] - p[2]) * t] as const), low.map(() => [0, 0] as const), 0xfcfaf4);
  }
  for (let i = 0; i <= n; i++) for (let j = 0; j < 4; j++) k.plain.bar(at(i, j / 4), at(i, (j + 1) / 4), 0.045, GOLD);
}

export function* littleWhiteGarden(b: DistrictBuilder, blocked: (x: number, z: number, r: number) => boolean): Generator<string> {
  const F = Frame.of(C.LITTLE, ME.origin);
  const [ox, oz] = [ME.origin.x, ME.origin.z];
  // concrete from the curb to the walls, green carpet inside the fence and under the porch
  plazaFloor(b, [[2061.2, -4460.3], [2068.8, -4475.2], [2071.8, -4481.2], [2079.6, -4500.2], [2083, -4500.9], [2095, -4495.6], [2101.3, -4495.4], [2101.3, -4474], [2077, -4474], [2077, -4460.3]], { base: '#c6c1b6', joint: '#a29c90', along: [0.478, -0.879], slabs: 8, metres: 12.8 }, FLOOR_Y);
  yield 'little white concrete';
  const lawn = new Faces();
  const carpet = (ring: readonly C.P[], y: number): void => lawn.flat(local(ring, ME.origin), y, true, LAWN, 1);
  carpet([...C.LITTLE_FENCES[0], [2066.6, -4466.6], [2076.4, -4466.6], [2076.4, -4474.5], [2073.6, -4474.9]], 0.03);
  carpet([[2065.4, -4464.2], C.LITTLE_FENCES[1][1], C.LITTLE_FENCES[1][2], [2076.4, -4462.8], [2076.4, -4464.2]], 0.03);
  carpet([[2065.4, -4464.2], [2076.4, -4464.2], [2076.4, -4466.6], [2066.6, -4466.6]], 0.034);
  carpet([[2076.2, -4482], [2075.8, -4484.6], [2078.5, -4491.2], [2089.9, -4491], [2090.4, -4482]], 0.03);
  const grass = lit(b, { map: picture(b, 128, 128, (g) => {
    g.fillStyle = '#d0d0d0';
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = ['#ffffff', '#d4d4d4', '#e6e6e6', '#bdbdbd'][i % 4];
      g.fillRect(b.rand() * 128, b.rand() * 128, 1.4, 2.6);
    }
  }), vertexColors: true, roughness: 1, emissive: 0x2f6a28 }, 0, 0.1);
  lawn.mesh(b, grass, false);

  const k = Kit.of(b, 'block');
  const g = new Garden();
  // lantana and roses under the windows, urns along the way in
  for (let i = 0; i < 7; i++) g.heap(...F.g(-5.2 + i * 1.05, 0.75 + (i % 2) * 0.25), 0.55, 21 + i, 18, LANTANA, 0, 0.9);
  g.climber(...F.g(-1.2, 0.5), ...F.g(1.1, 0.7), 2.1, 7, [0xd8274a, 0xe8486a, 0xf6a01e]);
  g.climber(...F.g(-5.6, 0.45), ...F.g(-3.6, 0.45), 1.7, 12, ROSES);
  const tub = (x: number, z: number, h: number, seed: number, petals: readonly number[]): void => {
    urn(k.plain, x, z, h, 0xfaf9f5);
    g.heap(x, z, h * 0.35, seed, 14, petals, h * 0.93, 1, 0.7);
    b.collider(x - h * 0.4, x + h * 0.4, z - h * 0.4, z + h * 0.4, 0, h, false);
  };
  for (const [u, v, s] of [[1.25, 5.2, 3], [5.35, 5.2, 8], [1.35, 8.1, 14], [5.25, 8.1, 5], [0.9, 3.4, 9], [5.7, 3.4, 11]]) tub(...F.g(u, v), 0.84, s, s % 2 ? ROSES : LANTANA);
  // the rose garden between the drive's two arms: a tiered fountain (dry), benches of roses
  const [fx, fz] = [2083.4 - ox, -4486.6 - oz];
  for (const [r, y, h, t] of [[1.25, 0, 0.42, 1.25], [0.2, 0.42, 0.7, 0.16], [0.2, 1.1, 0.16, 0.78], [0.78, 1.26, 0.08, 0.78], [0.13, 1.34, 0.5, 0.1], [0.12, 1.82, 0.13, 0.46], [0.46, 1.95, 0.06, 0.46], [0.08, 2.0, 0.3, 0.02]]) k.plain.post(fx, fz, r, y, y + h, 0xf4f2ec, 16, t);
  b.collider(fx - 0.9, fx + 0.9, fz - 0.9, fz + 0.9, 0, 0.42, true);
  for (let i = 0; i < 9; i++) g.heap(2077.6 + i * 1.45 - ox, -4483.1 - oz + (i % 2) * 0.2, 0.5, 40 + i, 16, ROSES, 0, 0.9);
  for (let i = 0; i < 6; i++) g.heap(2080 + i * 1.6 - ox, -4490 - oz, 0.55, 60 + i, 16, i % 2 ? ROSES : LANTANA, 0, 0.9);
  // along the drive's far side: a trellis, urns, clipped balls
  for (const z of [-4488.6, -4485.4, -4482.2, -4479]) {
    const x = 2099.4 - ox;
    for (let i = 0; i < 5; i++) {
      k.plain.bar([x + 0.35, 0.1, z - oz - 1 + i * 0.5], [x + 0.35, 2.2, z - oz - 1 + i * 0.5], 0.035, 0xffffff);
      k.plain.bar([x + 0.35, 0.3 + i * 0.45, z - oz - 1], [x + 0.35, 0.3 + i * 0.45, z - oz + 1], 0.035, 0xffffff);
    }
    tub(x - 0.35, z - oz, 0.8, Math.round(-z), ROSES);
  }
  g.climber(2099.7 - ox, -4489.4 - oz, 2099.7 - ox, -4487.6 - oz, 2.1, 5, ROSES);
  g.climber(2099.7 - ox, -4483 - oz, 2099.7 - ox, -4481.4 - oz, 2.1, 9, ROSES);
  // the little purple sign north of the exit
  const L = new Frame(2074.2 - ox, -4483.6 - oz, C.EXIT.yaw + 0.5);
  k.plain.post(L.x, L.z, 0.05, 0, 1.0, GOLD, 8);
  box(k.plain, L, -0.55, 0.55, 0.98, 1.84, -0.04, 0, GOLD);
  hangCell(k.art, k.art.cell(230, 180, A.loveSign), L, 0, 0.98, 1.1, 0.86, 0.012);
  b.collider(L.x - 0.12, L.x + 0.12, L.z - 0.12, L.z + 0.12, 0, 1.8, true);
  g.plant(b);
  yield* plant(b, [HEDGE, 2077.3, -4470.6, 0, HEDGE, 2077.3, -4472.7, 0, SHRUB, 2087.6, -4484.2, 0.7, SHRUB, 2088.2, -4487.4, 0.6, SHRUB, 2079.3, -4487.2, 0.6, FAN, 2081.4, -4497, 11, FAN, 2100.2, -4493.4, 9, SHRUB, 2071.4, -4462.2, 0.55, SHRUB, 2068.6, -4462, 0.5], ME.origin, blocked);

  const { id, hint } = sideCatalog('chapel', ME.name);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(ME.door[0] - ox, 0, ME.door[1] - oz), radius: 2.4, label: ME.name, hint, catalog: id });
  b.shopSpots.push({ kind: 'store', position: b.toWorld(C.LITTLE_WINDOW[0] - ox, 0, C.LITTLE_WINDOW[1] - 1.6 - oz), radius: 2.2, label: 'Drive-Up Wedding Window', hint, catalog: id });
  const [lx, lz] = F.g(C.LITTLE_PORCH.u, 6.5);
  b.light(0xffe2b4, 4, 16, lx, 3.6, lz, 0);
  b.light(0xffd9a0, 5, 18, 2088 - ox, 2.6, -4478.8 - oz, 0.4);
  const by = (x: number, z: number, yaw: number, pose: 'photo' | 'talk' | 'phone' | 'gawk') => ({ x: x - ox, y: 0, z: z - oz, yaw, pose });
  standers(b, 'wedding', [by(2070.2, -4465.2, 1.5, 'photo'), by(2073.6, -4466, -1.4, 'talk'), by(2073.9, -4464.9, -1.8, 'talk'), by(2079.6, -4485.6, 1.3, 'gawk')]);
}
