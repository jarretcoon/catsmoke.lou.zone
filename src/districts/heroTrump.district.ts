// The Trump International Hotel Las Vegas, after photographs: the tower of gold mirror glass with a pale line at every floor, its two steps on each long side,
// the white crown with the letters; the white base with its great dark windows, date palms on its roof; the canopy over the drive on Fashion Show Drive.
// There is nothing to walk into: the doors are shut and the doorman says so. Numbers: heroTrumpPlan.ts, paints: heroTrumpArt.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { palmPieces } from '../world/props.ts';
import { Merger } from '../world/southKit.ts';
import { FLOOR_Y, Frame, Kit, box, hangCell } from './heroChapelKit.ts';
import { front as facade } from './heroChapelsPlan.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { gravel } from './heroNorthKit.ts';
import { Skin, footprintColliders } from './heroNynyKit.ts';
import { lit, mesh, picture, std } from './heroParisKit.ts';
import * as A from './heroTrumpArt.ts';
import * as T from './heroTrumpPlan.ts';
import { clearing, lanes } from './laneClear.ts';
import { DATE, HEDGE, LEAF, SHRUB, plant } from './plantingKit.ts';
import { plazaFloor } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { adopt } from './s1Welcome.ts';
import { hang, letterFace, placed, solidWords } from './signLetters.ts';
import { standers } from './standers.ts';
import { clockwise, curtain, glazed } from './towerGlass.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const O = T.TRUMP.origin;
const WHITE = 0xf4f2ec;
const STONE = 0xe9e5dc;
const GOLD = 0xd6ab58;
const GILT = 0xe9bd62;
/** The whole hotel in its own numbers. */
const HERE = new Frame(0, 0, 0);
const own = (p: P2): P2 => [p[0] - O.x, p[1] - O.z];
const ring = (r: readonly P2[]): P2[] => r.map(own);

/** The white stone, its slabs 1.2 by 0.9 m. */
const stones = new WeakMap<DistrictBuilder, THREE.MeshStandardMaterial>();
function stone(b: DistrictBuilder): THREE.MeshStandardMaterial {
  let m = stones.get(b);
  if (!m) {
    const map = picture(b, 256, 256, A.slabs);
    map.repeat.set(1 / 2.4, 1 / 1.8);
    stones.set(b, (m = washed(b, { map, roughness: 0.55 }, 0.27)));
  }
  return m;
}

/** A square picture laid every `m` metres. */
function repeated(b: DistrictBuilder, px: number, m: number, paint: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const t = picture(b, px, px, paint);
  t.repeat.set(1 / m, 1 / m);
  return t;
}

/** What stands on the ground: paving, the green by the street, palms, the sign, the lamps. */
function* yard(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  plazaFloor(b, [[-43, -1586], [49, -1586], [49, -1565.8], [T.WALK.x1, -1565.8], [T.WALK.x1, -1558.8], [T.WALK.x0, -1558.8], [T.WALK.x0, -1565.8], [-43, -1565.8]], { base: '#cbc3b4', joint: '#a89f8f', along: [1, 0], slabs: 6, metres: 7.2 }, FLOOR_Y);
  gravel(b, [...T.BEDS, [[-43.6, -1586], [-40.6, -1586], [-40.2, -1645], [-43.2, -1645]]], O);
  yield 'hotel ground';
  const green: number[] = [];
  const turned = Math.PI / 2;
  const beside = (x: number, r: number): boolean => x + r < T.WALK.x0 || x - r > T.WALK.x1;
  for (let x = -24; x <= 27.4; x += 2.05) if (beside(x, 1)) green.push(HEDGE, x, -1560.2, turned);
  for (const [x, z] of T.PALMS) green.push(DATE, x, z, 8.4 + ((x * 7 + z) % 3 + 3) % 3 * 0.8);
  for (const x of [-18, -9.6, -5.6, 4.4, 8.6, 16.6, 21.6]) green.push(LEAF, x, -1563.9, 4.2);
  for (let i = 0; i < 13; i++) if (beside(-22 + i * 3.9, 0.6)) green.push(SHRUB, -22 + i * 3.9, -1564.6 + (i % 3) * 0.9, 0.5 + (i % 2) * 0.16);
  for (const [x, z] of T.SHRUBS) green.push(SHRUB, x, z, 0.55);
  for (let i = 0; i < 9; i++) green.push(SHRUB, -42, -1594 - i * 6, 0.55);
  yield* plant(b, green, O, blocked);

  // ---- the globe lamps by the street: a white post, three globes
  for (const p of T.GLOBES) {
    const [x, z] = own(p);
    k.plain.post(x, z, 0.16, 0, 0.5, WHITE, 10, 0.1);
    k.plain.post(x, z, 0.07, 0.5, 3.9, WHITE, 8);
    for (const [u, y] of [[-0.42, 3.75], [0, 4.25], [0.42, 3.75]] as const) {
      if (u) k.plain.bar([x, 3.5, z], [x + u, 3.62, z], 0.05, WHITE);
      globe(k.lamp, x + u, y, z, 0.24);
    }
    b.collider(x - 0.16, x + 0.16, z - 0.16, z + 0.16, 0, 4, true);
  }
  b.light(0xfff0d2, 9, 13, own(T.GLOBES[1])[0] + 6.5, 4.2, own(T.GLOBES[1])[1], 0);

  // ---- the sign at the street, a white slab across the walk's line, the same on both sides
  const S = T.SIGN;
  const [sx, sz] = own([S.x, S.z]);
  box(k.plain, HERE, sx - 0.55, sx + 0.55, 0, 0.45, sz - S.w / 2 - 0.3, sz + S.w / 2 + 0.3, STONE, false);
  box(k.plain, HERE, sx - 0.35, sx + 0.35, 0.45, 0.45 + S.h, sz - S.w / 2, sz + S.w / 2, WHITE, false);
  box(k.metal, HERE, sx - 0.42, sx + 0.42, 0.45 + S.h, 0.6 + S.h, sz - S.w / 2 - 0.08, sz + S.w / 2 + 0.08, GOLD);
  const name = k.art.cell(500, 300, A.street);
  for (const s of [1, -1]) hangCell(k.art, name, new Frame(sx, sz, (s * Math.PI) / 2), 0, 0.6, S.w - 0.3, S.h - 0.3, 0.37);
  b.collider(sx - 0.55, sx + 0.55, sz - S.w / 2 - 0.3, sz + S.w / 2 + 0.3, 0, 0.6 + S.h, true);
  yield 'hotel street';
}

/** A round lamp of eight sides. */
function globe(f: Faces, x: number, y: number, z: number, r: number): void {
  const n = 8;
  const at = (i: number, h: number, w: number): readonly [number, number, number] => [x + Math.cos((i / n) * Math.PI * 2) * r * w, y + h * r, z + Math.sin((i / n) * Math.PI * 2) * r * w];
  const rows = [[-1, 0], [-0.7, 0.7], [0, 1], [0.7, 0.7], [1, 0]] as const;
  for (let j = 1; j < rows.length; j++) {
    const [[y0, w0], [y1, w1]] = [rows[j - 1], rows[j]];
    for (let i = 0; i < n; i++) {
      const [a, c, d, e] = [at(i + 1, y0, w0), at(i, y0, w0), at(i, y1, w1), at(i + 1, y1, w1)];
      if (!w0) f.tri(a, d, e, 0xfff4dc);
      else if (!w1) f.tri(a, c, d, 0xfff4dc);
      else f.quad(a, c, d, e, 0xfff4dc);
    }
  }
}

/** The front on the drive: the canopy with its name, the shut doors, the doorman; the base over it. */
function* front(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const white = new Faces();
  const B = T.BASE;
  const C = T.CANOPY;
  const X = (x: number): number => x - O.x;

  // ---- the base: white walls below, great windows between piers above, the high plain band and the roof behind it
  const base = clockwise(ring(T.PODIUM));
  const south = (p: P2, q: P2): boolean => Math.abs(p[1] - q[1]) < 1 && p[1] > 20;
  const west = (p: P2, q: P2): boolean => Math.abs(p[0] - q[0]) < 1 && p[0] < -42;
  const glass = curtain(b, {
    day: A.baseDay(b), surface: A.baseSurface, night: A.baseNight(b), rough: 0.42, metal: 0.92, lean: 0.012, lamp: 1, sky: [0.9, 0.5],
  });
  const panes = new Faces();
  const decks = new Skin({ wall: '#efede7', glass: '#33343a', trim: '#e2dfd7', pattern: 'deck', bayW: 8, floorH: 3.7, lit: 0.5, light: '#ffdf9e' });
  base.forEach((p, i) => {
    const q = base[(i + 1) % base.length];
    const [s, w] = [south(p, q), west(p, q)];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const out = [-(q[1] - p[1]) / len, (q[0] - p[0]) / len].map((v) => -v); // (away from the house)
    white.wall([p, q], s || w ? 0 : B.head, s || w ? B.sill : B.top, { c: WHITE });
    if (!s && !w) {
      decks.wall(p, q, out[0], out[1], 0, B.head, undefined, 1);
      return;
    }
    white.wall([p, q], B.head, B.top, { c: WHITE });
    panes.wall([p, q], B.sill, B.head, { c: 0xffffff, m: len / Math.round(len / 1.55), v0: 0, v1: 6 });
    // the piers and the two ledges stand 0.35 m out from the glass
    const at = (d: number, off: number): P2 => [p[0] + ((q[0] - p[0]) * d) / len + out[0] * off, p[1] + ((q[1] - p[1]) * d) / len + out[1] * off];
    const cut = s ? [0.45, 4.6, 14.1, 23.6, 33.1, 42.6, 47.8, 57.3, 66.8, 76.3, len - 0.45] : [0.45, len / 3, (len * 2) / 3, len - 0.45];
    for (const d of cut) white.prism([at(d - 0.45, 0), at(d + 0.45, 0), at(d + 0.45, 0.35), at(d - 0.45, 0.35)], B.sill - 0.4, B.head + 0.05, WHITE);
    white.prism([at(0, -0.1), at(len, -0.1), at(len, 0.35), at(0, 0.35)], B.head, B.top, WHITE, true);
    white.prism([at(0, -0.1), at(len, -0.1), at(len, 0.35), at(0, 0.35)], B.ledge - 0.4, B.sill, WHITE, true);
    k.metal.prism([at(0, 0.2), at(len, 0.2), at(len, 0.4), at(0, 0.4)], B.top, B.top + 0.1, GOLD);
  });
  panes.mesh(b, glass);
  decks.mesh(b);
  yield 'hotel base';
  // the inner side of the parapet, and the terrace behind it
  const inner = base.map(([x, z]): P2 => [x + (x > 0 ? -0.4 : 0.4), z + (z > 0 ? -0.4 : 0.4)]);
  white.wall([...inner, inner[0]].reverse(), B.deck, B.top, { c: STONE });
  white.shelf([...inner, inner[0]], [...base, base[0]], B.top, true, WHITE);
  const terrace = new Faces();
  terrace.flat(base, B.deck, true, 0xffffff, 1);
  terrace.mesh(b, std(b, { map: repeated(b, 256, 1.8, A.tiles), roughness: 0.95, vertexColors: true }), false);
  footprintColliders(b, base, 0, B.deck);

  // ---- the wall behind the canopy: the lobby's bays, the residents' doors, the shutters
  const lobby = k.art.cell(640, 432, A.lobby);
  const lift = k.art.cell(256, 384, A.lifts);
  const gate = k.art.cell(340, 68, A.garage);
  // (the wall runs a little askew of the map's lines)
  const F = Frame.of(facade([-40.32, -1585.48], [45.95, -1584.84]), O);
  const mid = 2.8;
  for (const d of T.DOORS) {
    const u = d.x - mid;
    hangCell(k.art, d.lobby ? lobby : lift, F, u, 0.02, d.w, 5.4, 0.12);
    for (const s of [-1, 1]) box(k.metal, F, u + (s * d.w) / 2 - 0.1, u + (s * d.w) / 2 + 0.1, 0, 5.5, 0, 0.24, GOLD, false);
    box(k.metal, F, u - d.w / 2, u + d.w / 2, 5.4, 5.6, 0, 0.24, GOLD);
    if (d.lobby) for (const s of [-1, 1]) k.metal.bar(F.p(u + s * 0.16, 0.9, 0.24), F.p(u + s * 0.16, 2.1, 0.24), 0.05, GILT);
  }
  for (const g of T.GATES) {
    // (the drive goes in here: laneOpenings.ts cuts the mouth and hangs its doors)
    const u = g.x - mid;
    box(k.plain, F, u - g.w / 2 - 0.5, u + g.w / 2 + 0.5, g.h, g.h + 1.1, 0, 0.4, STONE);
    for (const s of [-1, 1]) box(k.plain, F, u + s * (g.w / 2 + 0.25) - 0.25, u + s * (g.w / 2 + 0.25) + 0.25, 0, g.h, 0, 0.4, STONE, false);
    hangCell(k.art, gate, F, u, g.h + 0.2, 3.4, 0.68, 0.42);
  }
  yield 'hotel doors';

  // ---- the canopy: a wide strip along the front, the deep part over the drive, one white fascia round both
  const [S, D] = [C.strip, C.deep];
  const plan = ring([[S.x0, S.z0], [S.x0, S.z1], [D.x0, S.z1], [D.x0, D.z1], [D.x1, D.z1], [D.x1, S.z1], [S.x1, S.z1], [S.x1, S.z0]]);
  const edge = clockwise(plan);
  white.wall([...edge, edge[0]], C.under, C.top, { c: WHITE });
  white.flat(plan, C.top, true, STONE);
  const rim = (y: number, h: number, out: number, c: number): void => {
    for (let i = 0; i < edge.length; i++) {
      const [p, q] = [edge[i], edge[(i + 1) % edge.length]];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const n: P2 = [-(q[1] - p[1]) / len, (q[0] - p[0]) / len].map((v) => -v) as [number, number];
      const e = [(q[0] - p[0]) / len, (q[1] - p[1]) / len].map((v) => v * out);
      k.metal.prism([[p[0] - e[0], p[1] - e[1]], [q[0] + e[0], q[1] + e[1]], [q[0] + e[0] + n[0] * out, q[1] + e[1] + n[1] * out], [p[0] - e[0] + n[0] * out, p[1] - e[1] + n[1] * out]], y, y + h, c, true);
    }
  };
  rim(C.top - 0.02, 0.16, 0.1, 0x6b5a3c);
  rim(C.under - 0.04, 0.12, 0.08, GOLD);
  const day = picture(b, 256, 256, (g) => A.coffers(g, false));
  const night = picture(b, 256, 256, (g) => A.coffers(g, true));
  const ceiling = new Faces();
  ceiling.flat(plan, C.under + 0.02, false, 0xffffff, 4.8);
  ceiling.mesh(b, lit(b, { map: day, emissiveMap: night, vertexColors: true, roughness: 0.8 }, 0.04, 0.8), false);
  for (const x of C.posts) {
    for (const z of [C.south, C.north]) {
      const [px, pz] = own([x, z]);
      box(white, HERE, px - 0.5, px + 0.5, 0, C.under, pz - 0.5, pz + 0.5, WHITE, false);
      for (const [su, sv] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(k.metal, HERE, px + su * 0.5 - 0.05, px + su * 0.5 + 0.05, 0, C.under, pz + sv * 0.5 - 0.05, pz + sv * 0.5 + 0.05, GOLD, false);
      b.collider(px - 0.52, px + 0.52, pz - 0.52, pz + 0.52, 0, C.under, true);
    }
  }
  for (const r of [S, D]) b.collider(X(r.x0), X(r.x1), r.z0 - O.z, r.z1 - O.z, C.under, C.top, true);
  white.mesh(b, stone(b));
  yield 'hotel canopy';

  const bronze = letterFace(b, { color: 0xb8924a, glow: 0xffd08a, night: 0.5, day: 0.05 });
  const side = std(b, { color: 0x4d3b20, roughness: 0.45, metalness: 0.5 });
  const serif = "bold #px Georgia, 'Times New Roman', serif";
  hang(b, placed(solidWords('TRUMP INTERNATIONAL', serif, 36.4, 2.2, 0.28, 0.03), X((D.x0 + D.x1) / 2), 7.7, D.z1 - O.z + 0.06, 0), bronze, side);
  for (const s of [-1, 1]) hang(b, placed(solidWords('T', serif, 2.2, 2.3, 0.28), X(s < 0 ? D.x0 : D.x1) + s * 0.06, 7.7, -1573.4 - O.z, (s * Math.PI) / 2), bronze, side);
  for (const x of [-9.5, 10]) b.light(0xffd49a, 20, 15, X(x), 5.5, -1573 - O.z, 0);

  // ---- the doorman, his stand and a cart for the luggage
  const [mx, mz] = own(T.DOORMAN);
  standers(b, 'trump', [{ x: mx, y: 0, z: mz, yaw: 0, pose: 'talk' }, { x: X(9), y: 0, z: mz + 0.3, yaw: 0.5, pose: 'phone' }]);
  const V = new Frame(X(3.4), mz, 0);
  box(k.plain, V, -0.5, 0.5, 0, 1.12, -0.28, 0.28, 0x3a2a18, false);
  box(k.metal, V, -0.56, 0.56, 1.12, 1.17, -0.34, 0.34, GOLD, false);
  hangCell(k.art, k.art.cell(200, 220, A.valet), V, 0, 0.06, 0.92, 1, 0.29);
  b.collider(X(3.4) - 0.5, X(3.4) + 0.5, mz - 0.3, mz + 0.3, 0, 1.17, false);
  const K = new Frame(X(-14.4), mz, 0.2);
  box(k.metal, K, -0.6, 0.6, 0.16, 0.24, -0.34, 0.34, GILT);
  for (const u of [-0.55, 0.55]) for (const v of [-0.3, 0.3]) k.metal.bar(K.p(u, 0.24, v), K.p(u, 1.75, v), 0.045, GILT);
  for (const v of [-0.3, 0.3]) k.metal.bar(K.p(-0.57, 1.76, v), K.p(0.57, 1.76, v), 0.045, GILT);
  box(k.plain, K, -0.42, 0.1, 0.24, 0.7, -0.24, 0.24, 0x7a1f2a);
  box(k.plain, K, 0.12, 0.5, 0.24, 0.56, -0.2, 0.2, 0x2b3a4a);
  b.collider(X(-14.4) - 0.62, X(-14.4) + 0.62, mz - 0.4, mz + 0.4, 0, 1.75, true);
  let said = 0;
  b.shopSpots.push({
    kind: 'talk', position: b.toWorld(mx, 0, mz + 0.6), radius: 1.7, label: 'Doorman', hint: 'the lobby is for hotel guests',
    say: () => LINES[said++ % LINES.length],
  });
  yield 'hotel doorman';
}
const LINES = [
  'Lobby is for hotel guests, sir. Very handsome coat, though.',
  'No casino in here. Folks walk in, look for the slots and walk right back out.',
  'They say there is real gold in that glass. Please do not scratch it.',
  'The Fashion Show mall is just across the street. They love cats there. I think.',
];

/** The tower, its crown and what stands on the base's roof. */
function* tower(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const G = T.GLASS;
  const plan = ring(T.TOWER);
  const floor = (G.top - G.from) / G.floors;
  const gold = curtain(b, {
    day: A.towerDay(b), surface: A.towerSurface, night: A.towerNight(b), rough: 0.42, metal: 0.95, lean: 0.009, lamp: 1, sky: [1.15, 0.42],
    foot: { color: 0x6e5634, y: T.BASE.deck, reach: 22 },
  });
  const f = new Faces();
  // the short sides at the steps have gold glass before them as well as behind: twice gold is red
  glazed(f, plan, T.BASE.deck, G.top, { pane: 1.5, floor, base: G.from }, (len) => (len < 3 ? 0xffab70 : 0xffffff));
  f.mesh(b, gold);
  footprintColliders(b, plan, T.BASE.deck, G.top);
  yield 'hotel glass';

  const white = new Faces();
  for (const c of T.CROWN) {
    const r = clockwise(ring(c.ring));
    white.wall([...r, r[0]], G.top, c.top, { c: WHITE });
    white.flat(r, c.top, true, 0xb9b3a6);
    k.metal.prism(r, c.top, c.top + 0.12, 0xd8d2c4);
  }
  white.mesh(b, stone(b));
  footprintColliders(b, clockwise(ring(T.CROWN[0].ring)), G.top, T.CROWN[0].top, 6);
  footprintColliders(b, clockwise(ring(T.CROWN[3].ring)), G.top, T.CROWN[3].top, 6);
  yield 'hotel crown';
  const serif = "bold #px Georgia, 'Times New Roman', serif";
  const face = letterFace(b, { color: 0xe3ae45, glow: 0xffb640, night: 0.92, day: 0.22 });
  const side = std(b, { color: 0x9a7228, roughness: 0.4, metalness: 0.6 });
  const mid = own([2.9, 0])[0];
  for (const s of [1, -1]) {
    hang(b, placed(solidWords('TRUMP', serif, 34.5, 8, 0.6, 0.05), mid, 188, (s > 0 ? -1611.8 : -1647.25) - O.z + s * 0.12, s > 0 ? 0 : Math.PI), face, side);
    hang(b, placed(solidWords('T', serif, 8, 7.8, 0.6), (s > 0 ? 45.25 : -38.85) - O.x + s * 0.12, 187, -1629.5 - O.z, (s * Math.PI) / 2), face, side);
  }
  yield 'hotel name';

  // ---- the terrace: date palms along its two edges, the pool with its beds
  const mg = new Merger();
  /** The palms up here are lit from their feet: leaves of their own that glow after dark. */
  const glows = new Map<THREE.Material, THREE.Material>();
  const lightened = (m: THREE.MeshStandardMaterial): THREE.Material => {
    let g = glows.get(m);
    if (!g) {
      const own = b.res.material(m.clone());
      own.emissive.setHex(0xfff0a0);
      own.emissiveMap = own.map;
      glows.set(m, (g = b.nightGlow(own, 0, 1)));
    }
    return g;
  };
  T.ROOF_PALMS.forEach((p, i) => {
    const [x, z] = own(p);
    for (const q of palmPieces(6.4 + (i % 3) * 0.5, false, i + 3, 'date')) mg.add(q.geo.clone().applyMatrix4(q.matrix).translate(x, T.BASE.deck, z), lightened(q.mat as THREE.MeshStandardMaterial), false);
    box(k.plain, HERE, x - 0.9, x + 0.9, T.BASE.deck, T.BASE.deck + 0.6, z - 0.9, z + 0.9, STONE, false);
  });
  adopt(b, mg.flush(b));
  const P = T.POOL;
  const [px0, pz0] = own([P.x0, P.z0]);
  const [px1, pz1] = own([P.x1, P.z1]);
  const deck = T.BASE.deck;
  box(k.plain, HERE, px0 - 0.5, px1 + 0.5, deck, deck + 0.25, pz0 - 0.5, pz1 + 0.5, WHITE, false);
  const water = lit(b, { color: 0x2fa6bf, roughness: 0.12, metalness: 0.1, emissive: 0x1f8fb0 }, 0, 0.55);
  mesh(b, new THREE.PlaneGeometry(px1 - px0, pz1 - pz0).rotateX(-Math.PI / 2), water, (px0 + px1) / 2, deck + 0.27, (pz0 + pz1) / 2).castShadow = false;
  for (let i = 0; i < 12; i++) for (const z of [pz0 - 2, pz1 + 1.2]) box(k.plain, HERE, px0 + 0.6 + i * 2.1, px0 + 1.4 + i * 2.1, deck + 0.2, deck + 0.42, z - 0.95, z + 0.95, i % 4 ? WHITE : 0xc9a86a, false);
  yield 'hotel terrace';
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => clear.blocks(x, z, r);
  return raiseDistrict(tidy, {
    id: T.TRUMP.id,
    zone: T.TRUMP.zone,
    origin: O,
    site: T.TRUMP.site,
    seenFrom: 1100,
    paving: null,
    estimate: { vertices: 56000, geometryMB: 2.2, canvasMB: 18.5 },
    pieces: [(b) => yard(b, blocked), front, tower],
  });
}
