// The Rio: two towers of red and blue glass with tubes of light up their sides (heroRioGlass.ts), its carnival signs (heroRioSign.ts), and here the low white
// casino with its red, neon-edged roof line, the roof over the drive with its rounded legs and the fan of gold and blue blades, the palms before it.
// The middle doors of the red portal open on the casino (insideRio.district.ts); the revolving ones beside them stand still behind ropes, and a plate on
// each says so. Numbers: heroRioPlan.ts, and for the doors realMap/rioFacts.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { FLOOR_Y, Frame, Kit, arc, box, hangCell, plate, solid } from './heroChapelKit.ts';
import { front as facade } from './heroChapelsPlan.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { gravel } from './heroNorthKit.ts';
import { footprintColliders, roof } from './heroNynyKit.ts';
import type { Glow } from './heroParisKit.ts';
import { lit, picture, std } from './heroParisKit.ts';
import * as A from './heroRioArt.ts';
import { rioTowers } from './heroRioGlass.ts';
import * as R from './heroRioPlan.ts';
import { blade, rioName, rioSigns, studs } from './heroRioSign.ts';
import type { Lots } from './heroRioSign.ts';
import { clearing, lanes } from './laneClear.ts';
import { BAY, DOOR, FRONT, PORTAL_AT } from '../realMap/rioFacts.ts';
import { DATE, FAN, LEAF, SHRUB, plant } from './plantingKit.ts';
import { plazaFloor } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { clockwise, neon } from './towerGlass.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
const O = R.RIO.origin;
const own = (p: P2): P2 => [p[0] - O.x, p[1] - O.z];
const HERE = new Frame(0, 0, 0);
const CREAM = 0xf1ebdf;
const RED = 0xb5262c;
const GOLD = 0xd8aa58;
const TUBE = 0xff4a1c;

/** The tubes of light of the whole house, one mesh at the end. */
const lots = new WeakMap<DistrictBuilder, Faces>();
const tubesOf = (b: DistrictBuilder): Faces => {
  let f = lots.get(b);
  if (!f) lots.set(b, (f = new Faces()));
  return f;
};

/** What stands on the ground before the house. */
function* yard(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  plazaFloor(b, [[-1452, -186], [-1326, -186], [-1326, -146], [-1412, -146], [-1412, -174], [-1452, -174]], { base: '#c9bda9', joint: '#a4967f', along: [1, 0], slabs: 6, metres: 7.2 }, FLOOR_Y);
  gravel(b, R.BEDS, O);
  yield 'rio ground';
  const green: number[] = [];
  R.FANS.forEach(([x, z], i) => green.push(FAN, x, z, 11 + ((i * 5) % 7) * 0.9));
  R.DATES.forEach(([x, z], i) => green.push(DATE, x, z, 7.4 + (i % 3) * 0.8));
  R.FANS.forEach(([x, z], i) => {
    if (i % 4 === 1) green.push(LEAF, x + 2.3, z + 1.1, 2.6 + (i % 3) * 0.5);
    green.push(SHRUB, x - 1.9, z + 1.4, 0.6);
    if (i % 2) green.push(SHRUB, x + 1.2, z - 1.9, 0.5);
  });
  yield* plant(b, green, O, blocked);
  yield 'rio green';
}

/** The low house: white fields between ribs, the red band at its roof with two rows of light. */
function* casino(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const tube = tubesOf(b);
  const L = R.LOW;
  const white = new Faces();
  const ring = clockwise(R.CASINO.map(own));
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 0.1) return;
    const [ex, ez] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const at = (d: number, out: number): P2 => [p[0] + ex * d + ez * out, p[1] + ez * d - ex * out];
    white.wall([p, q], 0, L.band, { c: 0xffffff, m: 4.5, v0: 0, v1: L.band / 3.7 });
    k.plain.prism([at(-0.05, 0), at(len + 0.05, 0), at(len + 0.05, 0.12), at(-0.05, 0.12)], 0, 0.7, 0x9c8f7c);
    // the band, a lip under it, the tubes on it
    k.metal.prism([at(-0.3, -0.3), at(len + 0.3, -0.3), at(len + 0.3, 0.34), at(-0.3, 0.34)], L.band, L.top, RED, true);
    k.plain.prism([at(-0.2, 0), at(len + 0.2, 0), at(len + 0.2, 0.22), at(-0.2, 0.22)], L.band - 0.35, L.band, CREAM, true);
    for (const y of [L.band + 0.35, L.band + 1.2, L.top - 0.35]) {
      const [a, c] = [at(-0.3, 0.38), at(len + 0.3, 0.38)];
      tube.quad([c[0], y - 0.05, c[1]], [a[0], y - 0.05, a[1]], [a[0], y + 0.05, a[1]], [c[0], y + 0.05, c[1]], TUBE);
    }
    // ribs, and a plain field a shade darker between every other two
    const n = Math.floor(len / 6.5);
    for (let j = 0; j < n; j++) {
      const [d0, d1] = [(len * j) / n, (len * (j + 1)) / n];
      if (j) k.plain.prism([at(d0 - 0.3, 0), at(d0 + 0.3, 0), at(d0 + 0.3, 0.26), at(d0 - 0.3, 0.26)], 0.7, L.band - 0.35, CREAM);
      if (j % 2) k.plain.prism([at(d0 + 1, 0), at(d1 - 1, 0), at(d1 - 1, 0.07), at(d0 + 1, 0.07)], 1.6, L.band - 1.4, 0xdccfb8);
    }
  });
  yield 'rio walls';
  const deck = std(b, { color: 0xb8b2a6, roughness: 0.95 });
  roof(b, ring, L.roof, deck);
  footprintColliders(b, ring, 0, L.roof);
  yield 'rio roof';
  // the showroom and the ballroom stand higher
  for (const [x0, x1, z0, z1, top] of [[-1327, -1282, -449, -402, 18.5], [-1296, -1204, -222, -186, 15.4], [-1398, -1345, -262, -204, 14.6]] as const) {
    const r: P2[] = [own([x0, z0]), own([x1, z0]), own([x1, z1]), own([x0, z1])];
    const loop = clockwise(r);
    white.wall([...loop, loop[0]], L.roof - 0.2, top, { c: 0xf2ece0, m: 4.5, v0: 0, v1: (top - L.roof) / 3.7 });
    k.metal.prism([own([x0 - 0.3, z0 - 0.3]), own([x1 + 0.3, z0 - 0.3]), own([x1 + 0.3, z1 + 0.3]), own([x0 - 0.3, z1 + 0.3])], top - 0.9, top + 0.3, RED, true);
    roof(b, r, top + 0.32, deck);
    footprintColliders(b, r, L.roof, top, 4);
  }
  // by the west corner three arches ribbed with light: the drive goes in under the first (laneOpenings.ts cuts its mouth and hangs its doors), bills in the others
  const W = Frame.of(facade([-1450.3, -177.3], [-1416.1, -177.9]), O);
  for (const [i, u] of [-8.5, 1.4, 11.3].entries()) {
    const at = (r: number): P2[] => [[u + r, 0.7], ...arc(u, 3.6, r, r, 0, Math.PI, 16), [u - r, 0.7]];
    plate(k.plain, W, at(4.75), 0.34, GOLD, 0.34);
    plate(k.plain, W, at(4.5), 0.4, i ? 0x8f1d28 : 0x7a1a26, 0.05);
    for (const [r, c] of [[4.62, 0xffb060], [4.2, TUBE], [3.8, TUBE], [3.4, 0xff2f78]] as const) {
      const line = at(r);
      for (let n = 1; n < line.length; n++) {
        const [p, q] = [line[n - 1], line[n]];
        const [nu, ny] = [((q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1])) * 0.055, (-(q[0] - p[0]) / Math.hypot(q[0] - p[0], q[1] - p[1])) * 0.055];
        tube.quad(W.p(p[0] - nu, p[1] - ny, 0.46), W.p(p[0] + nu, p[1] + ny, 0.46), W.p(q[0] + nu, q[1] + ny, 0.46), W.p(q[0] - nu, q[1] - ny, 0.46), c);
      }
    }
    if (i) hangCell(k.art, k.art.cell(256, 384, A.bills[i]), W, u, 1.1, 3.4, 5.1, 0.44);
    else hangCell(k.art, k.art.cell(340, 60, A.freight), W, u, 5.4, 4, 0.72, 0.44);
  }
  const map = picture(b, 256, 256, A.stucco);
  white.mesh(b, washed(b, { map, roughness: 0.85, vertexColors: true }, 0.3));
  yield 'rio house';
}

/** The front: the roof over the drive, the doors behind it, the playbills, the valet. */
function* front(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const tube = tubesOf(b);
  const P = R.PORTE;
  const [x0, z0] = own([P.x0, P.z0]);
  const [x1, z1] = own([P.x1, P.z1]);
  const stucco = new Faces();

  // ---- the roof: three slabs, each a step in from the one over it
  for (const [d, y0, y1] of [[0, 8.5, P.top], [0.6, 7.7, 8.5], [1.2, P.under + 0.06, 7.7]] as const) stucco.prism([[x0 + d, z0], [x1 - d, z0], [x1 - d, z1 - d], [x0 + d, z1 - d]], y0, y1, d ? 0xe4dccc : CREAM, true);
  k.metal.prism([[x0 - 0.08, z0], [x1 + 0.08, z0], [x1 + 0.08, z1 + 0.08], [x0 - 0.08, z1 + 0.08]], P.top - 0.02, P.top + 0.14, RED);
  for (const [a, c] of [[[x0 - 0.1, z0], [x0 - 0.1, z1 + 0.1]], [[x1 + 0.1, z1 + 0.1], [x1 + 0.1, z0]]] as const) tube.quad([a[0], P.top - 0.32, a[1]], [c[0], P.top - 0.32, c[1]], [c[0], P.top - 0.22, c[1]], [a[0], P.top - 0.22, a[1]], TUBE);
  const under = new Faces();
  under.flat([[x0 + 1.2, z0], [x1 - 1.2, z0], [x1 - 1.2, z1 - 1.2], [x0 + 1.2, z1 - 1.2]], P.under + 0.05, false, 0xffffff, 9);
  under.mesh(b, lit(b, { map: picture(b, 512, 512, (g) => A.ceiling(g, false)), emissiveMap: picture(b, 512, 512, (g) => A.ceiling(g, true)), roughness: 0.85, vertexColors: true }, 0.03, 0.62), false);
  b.collider(x0, x1, z0, z1, P.under, P.top, true);
  yield 'rio porte roof';

  // ---- its south side: two legs that curve up into the roof, each in three steps, and the gold post between them
  const S = new Frame((x0 + x1) / 2, z1, 0);
  const W = (x1 - x0) / 2;
  for (const s of [-1, 1]) {
    const at = (r: readonly P2[]): P2[] => r.map(([u, y]) => [u * s, y] as const);
    for (const [d, v] of [[0, 0.06], [0.75, -0.55], [1.5, -1.15]] as const) {
      // the outside corner rounds off over the post, the inside one over the opening
      const line = [[1.5, 0], ...arc(3.1, P.top - 1.6, 1.6, 1.6, Math.PI, Math.PI / 2, 6), [W, P.top], [W, 8.5 - d], ...arc(5.6 + d, 6.1 - d * 0.6, 1.7, 2.4 - d * 0.4, Math.PI / 2, Math.PI, 6), [3.9 + d, 0]] as P2[];
      plate(stucco, S, at(d ? [[1.5, 0], [1.5, 8], [W, 8], [W, 8.5 - d], ...line.slice(10)] : line), v, d ? 0xe4dccc : CREAM, d === 1.5 ? 1.2 : 0.6);
    }
    solid(b, S, Math.min(1.5 * s, 5.4 * s), Math.max(1.5 * s, 5.4 * s), -2.3, 0.1, 0, P.under);
  }
  // the post: flutes of gold, bulbs up every one, a corrugated foot
  box(k.metal, S, -1.35, 1.35, 0, P.top + 1.6, -1.2, 0.2, 0xb98a3c, false);
  for (let i = 0; i < 7; i++) {
    const u = -1.17 + i * 0.39;
    box(k.metal, S, u - 0.12, u + 0.12, 0, P.top + 1.6, 0.2, 0.34, i % 2 ? 0xe2b968 : 0xf0dcae, false);
    for (let y = 3.7; y < P.top + 1.2; y += 0.55) k.glow.quad(S.p(u - 0.045, y, 0.36), S.p(u + 0.045, y, 0.36), S.p(u + 0.045, y + 0.09, 0.36), S.p(u - 0.045, y + 0.09, 0.36), 0xffd78c);
  }
  for (const y of [1.1, 1.9, 2.7]) for (let i = 0; i < 6; i++) k.lamp.box(...S.p(-0.97 + i * 0.39, y, 0.24), 0.16, 0.07, 0.06, 0, 0xffc060);
  box(k.metal, S, -1.5, 1.5, 3.05, 3.25, -1.2, 0.42, 0xe8cf96);
  solid(b, S, -1.4, 1.4, -1.2, 0.35, 0, P.top + 1.6);
  yield 'rio porte legs';

  // ---- over it the fan, and the name with its red edge
  const lot: Lots = { body: k.plain, bulb: k.glow, tube };
  const F = S.at(0, -0.4);
  const root = P.top - 0.4;
  const CREAMY = 0xd9bd84;
  for (const d of [
    [-66, 9.6, 3.2, 0.5, CREAMY], [-45, 10, 3.2, 0.72, 0xe2c88e], [-25, 9.6, 2.8, 0.56, CREAMY], [-7, 10.2, 2, 0.42, 0x3b3f9c], [7, 10.6, 1.4, 0.7, 0xe6d3a2], [17, 9.2, 1.9, 0.5, 0x3553b4],
    [48, 6.8, 2, 0.6, CREAMY], [70, 6.6, 1.6, 0.42, 0x3b3f9c], [84, 7, 0.9, 0.62, 0xe2c88e],
  ] as const) {
    blade(lot, F, root, 1, d);
    if (d[4] === 0x3b3f9c || d[4] === 0x3553b4) continue;
    for (const s of [-1, 1]) {
      const a = (d[0] * Math.PI) / 180;
      const pt = (t: number, u: number): P2 => [Math.sin(a) * t + Math.cos(a) * u, root + Math.cos(a) * t - Math.sin(a) * u];
      studs(k.glow, F, pt(2.4, s * d[2] * 0.09), pt(d[1] * 0.965, s * d[2] * 0.47), d[3] + 0.07, 0.5, 0.055, 0xffd890);
    }
  }
  plate(k.plain, F, [...arc(0, root, 4.4, 4.2, 0, Math.PI, 14)], 0.2, 0x9c1f28, 0.4);
  const [nx, ny, nz] = S.p(0.3, P.top + 0.9, 0.75);
  rioName(b, nx, ny, nz, 0, 8.4, 'porte');
  const [bx, by, bz] = F.p(-0.3, P.top + 2.2, -0.95);
  rioName(b, bx, by, bz, Math.PI, 7.4, 'porte');
  yield 'rio porte fan';

  // ---- the round columns at the corners
  const tiles = new Faces();
  for (const p of R.COLUMNS) {
    const [x, z] = own(p);
    for (const [r, y0, y1] of [[1.05, 0, 0.8], [0.9, 0.8, 1.4]] as const) stucco.prism([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], y0, y1, 0xd6cbb8);
    const n = 14;
    const line = Array.from({ length: n + 1 }, (_, i): P2 => [x + Math.cos((i / n) * Math.PI * 2) * 0.68, z + Math.sin((i / n) * Math.PI * 2) * 0.68]);
    tiles.wall(line, 1.4, P.under, { m: 2.14, v0: 0, v1: 2.6 });
    k.metal.post(x, z, 0.8, P.under - 0.45, P.under + 0.02, 0x7d2a2c, 14, 0.95);
    b.collider(x - 1.05, x + 1.05, z - 1.05, z + 1.05, 0, P.under, true);
  }
  tiles.mesh(b, washed(b, { map: picture(b, 256, 256, A.mosaic), roughness: 0.35, vertexColors: true }, 0.2));
  stucco.mesh(b, washed(b, { color: 0xffffff, roughness: 0.8, vertexColors: true }, 0.3));
  for (const [x, z] of [[-1395, -170], [-1380, -170], [-1395, -150], [-1380, -150]] as const) b.light(0xffd6a0, 12, 15, x - O.x, 4, z - O.z, 0);
  yield 'rio porte columns';

  // ---- the doors in their red portal: the revolving ones stand still, the middle ones are Lou's (the room behind takes their leaves away)
  const G = Frame.of(facade(FRONT[0], FRONT[1]), O);
  const mid = PORTAL_AT;
  box(k.plain, G, mid - 11.4, mid + 11.4, 5, 6.7, 0, 0.7, RED);
  for (const u of [-11, -3.75, 3.75, 11]) box(k.plain, G, mid + u - 0.4, mid + u + 0.4, 0, 5, 0, 0.6, CREAM, false);
  const drum = k.art.cell(500, 360, A.doors);
  for (const u of [-7.4, 7.4]) hangCell(k.art, drum, G, mid + u, 0.02, 6.6, 4.95, 0.14);
  const { half, h: tall } = DOOR;
  hangCell(k.art, k.art.cell(400, 330, A.leaves), G, mid, 0.02, half * 2, tall - 0.02, 0.14);
  const side = k.art.cell(70, 330, A.pane);
  for (const s of [-1, 1]) {
    hangCell(k.art, side, G, mid + (s * (half + BAY)) / 2, 0.02, BAY - half, tall - 0.02, 0.14);
    box(k.metal, G, mid + (s > 0 ? half : -half - 0.12), mid + (s > 0 ? half + 0.12 : -half), 0, tall + 0.14, 0, 0.26, GOLD, false);
  }
  hangCell(k.art, k.art.cell(420, 60, A.pane), G, mid, tall + 0.1, BAY * 2, 4.96 - tall - 0.1, 0.14);
  box(k.metal, G, mid - half, mid + half, tall, tall + 0.14, 0, 0.26, GOLD, false);
  hangCell(k.art, k.art.cell(700, 60, A.over), G, mid, 5.2, 15, 1.28, 0.72);
  for (const y of [5.06, 6.64]) studs(k.glow, G, [mid - 11.2, y], [mid + 11.2, y], 0.73, 0.45, 0.05, 0xffd08a);
  // playbills on the wall beside the drive
  A.bills.forEach((paint, i) => hangCell(k.art, k.art.cell(256, 384, paint), G, -1 + i * 9.6, 1.7, 3.6, 5.4, 0.2));
  A.bills.forEach((_, i) => box(k.metal, G, -3 + i * 9.6, 1 + i * 9.6, 1.5, 7.3, 0, 0.16, GOLD, false));
  yield 'rio doors';

  // ---- the notice, the ropes before the doors, the valet
  const [sx, sz] = own(R.STAND);
  const N = new Frame(sx, sz, 0.08);
  box(k.metal, N, -0.42, 0.42, 0, 0.06, -0.28, 0.28, 0x55585f);
  box(k.metal, N, -0.03, 0.03, 0.06, 0.7, -0.05, 0.01, 0x55585f, false);
  box(k.metal, N, -0.5, 0.5, 0.62, 1.94, -0.05, 0.03, GOLD);
  hangCell(k.art, k.art.cell(230, 310, A.notice), N, 0, 0.66, 0.92, 1.24, 0.045);
  b.collider(sx - 0.5, sx + 0.5, sz - 0.2, sz + 0.2, 0, 1.94, false);
  const rope = [-1397.4, -1393.6, -1381.4, -1377.9].map((x) => own([x, -182.4]));
  for (const [x, z] of rope) {
    k.metal.post(x, z, 0.17, 0, 0.05, GOLD, 10);
    k.metal.post(x, z, 0.035, 0.05, 1, GOLD, 8);
    k.metal.box(x, 1.03, z, 0.1, 0.09, 0.1, 0, GOLD);
    b.collider(x - 0.12, x + 0.12, z - 0.12, z + 0.12, 0, 1.05, false);
  }
  for (const [i, j] of [[0, 1], [2, 3]]) {
    const [p, q] = [rope[i], rope[j]];
    for (let n = 0; n < 6; n++) {
      const y = (t: number): number => 0.92 - Math.sin(t * Math.PI) * 0.26;
      k.plain.bar([p[0] + ((q[0] - p[0]) * n) / 6, y(n / 6), p[1]], [p[0] + ((q[0] - p[0]) * (n + 1)) / 6, y((n + 1) / 6), q[1]], 0.05, 0x8c1822);
    }
  }
  const [vx, vz] = own(R.VALET);
  standers(b, 'rio', [{ x: vx, y: 0, z: vz, yaw: 0, pose: 'talk' }]);
  const V = new Frame(vx + 1.5, vz, 0);
  box(k.plain, V, -0.45, 0.45, 0, 1.1, -0.26, 0.26, RED, false);
  box(k.metal, V, -0.52, 0.52, 1.1, 1.16, -0.32, 0.32, GOLD, false);
  b.collider(vx + 1.05, vx + 1.95, vz - 0.27, vz + 0.27, 0, 1.16, false);
  let said = 0;
  b.shopSpots.push({
    kind: 'talk', position: b.toWorld(vx, 0, vz + 0.6), radius: 1.8, label: 'Valet', hint: 'the casino is through the middle doors',
    say: () => LINES[said++ % LINES.length],
  });
  yield 'rio valet';
}
const LINES = [
  'Middle doors, sir, straight in. The carpet is new. Please do not knead it.',
  'Both towers got new glass in the rooms. Yours truly still has the old shoes.',
  'You can park it here if you have a car. If not, that is a very nice walk back to the Strip.',
  'See the two maracas on the big sign? Nobody has ever shaken them. I asked.',
];

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => clear.blocks(x, z, r);
  return raiseDistrict(tidy, {
    id: R.RIO.id,
    zone: R.RIO.zone,
    origin: O,
    site: R.RIO.site,
    seenFrom: 1300,
    paving: null,
    estimate: { vertices: 114000, geometryMB: 4.7, canvasMB: 22 },
    pieces: [
      (b) => yard(b, blocked),
      casino,
      front,
      (b, glow: Glow) => rioTowers(b, glow, tubesOf(b)),
      function* (b) {
        yield* rioSigns(b, tubesOf(b));
        tubesOf(b).mesh(b, neon(b), false);
        lots.delete(b);
        yield* Kit.of(b, 'block').finish();
      },
    ],
  });
}
