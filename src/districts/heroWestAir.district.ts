// The private terminals on the Boulevard south of the Pinball Hall of Fame (`?district=heroWestAir`), after photographs: Signature Aviation's low gray house with
// its dark metal porch, the tall EJM hangar behind the date palms, and NetJets: a terminal like a slice of a big bronze tube, glass at both ends, that Lou can walk
// through to the ramp, and a hangar that stands open with a jet in it. Where: westAirPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { SITE_PAVING, SITE_PAVING_Y } from '../world/buildingKit.ts';
import { addGroundDetail } from '../world/groundDetail.ts';
import { GROUND_NIGHT, lampLit } from '../world/groundGlow.ts';
import { YARD_TILE_M, paintGroundPictures, yardTexture } from '../world/stripGround.ts';
import './airportCatalog.ts';
import './heroWestAirMenu.ts';
import { buildBeds } from './airportBeds.ts';
import { chance } from './airportPlan.ts';
import type { Plant } from './airportPlan.ts';
import { parkJets } from './airportParked.ts';
import { SANS_FONT, words } from './boneyardKit.ts';
import { clear, flagpole, raised, shade } from './civicKit.ts';
import { boulder } from './heroNorthKit.ts';
import { FLOOR_Y, Frame, Kit, arc, box, fence, hangCell, sheetOf, solid, solidRing, wall } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { clearing, lanes } from './laneClear.ts';
import { collector, roof } from './mandalayHeroKit.ts';
import type { Pt } from './mandalayHeroKit.ts';
import { fill, type } from './placeKit.ts';
import type { Cell, Paint } from './placeKit.ts';
import { DATE, plant } from './plantingKit.ts';
import { plazaFloors } from './plazaFloor.ts';
import { raiseDistrict } from './rowKit.ts';
import { plantLotLamps } from './s1LotLights.ts';
import { plantLotCars } from './s2LotCars.ts';
import type { LotCar } from './s2LotCarSelect.ts';
import * as S from './westAirPlan.ts';
import type { Block } from './westAirPlan.ts';

const ME = S.WEST_AIR;
const O = ME.origin;
/** The district's own numbers written as world metres: u is x, v is z. */
const W = new Frame(-O.x, -O.z, 0);
/** Fronts by the way they look. West: u runs south from z 0. East: u runs north, so a place at z is u = -z. */
const west = (x: number): Frame => new Frame(x - O.x, -O.z, -Math.PI / 2);
const east = (x: number): Frame => new Frame(x - O.x, -O.z, Math.PI / 2);
const north = (z: number): Frame => new Frame(-O.x, z - O.z, Math.PI);

const BLOCK = 0xc6c8c8;
const PORCH = 0x34383e;
const PALE = 0xd6d7d6;
const BAND = 0x8b9097;
const BRONZE = 0x9c8b72;
const CREAM = 0xcdc8bb;
const SLATE = 0x3a465c;
const RIBBED = 0x4b5058;
const WHITE = 0xeeeeea;
const STEEL = 0x8f969c;
const FRAME = 0x23262a;

const panes = new WeakMap<DistrictBuilder, Faces>();
const glassOf = (b: DistrictBuilder): Faces => {
  let f = panes.get(b);
  if (!f) panes.set(b, (f = new Faces()));
  return f;
};
const block = (f: Faces, q: Block, y0: number, y1: number, c: number, under = false): void => box(f, W, q.x0, q.x1, y0, y1, q.z0, q.z1, c, under);
const shut = (b: DistrictBuilder, q: Block, y1 = q.h): void => solid(b, W, q.x0, q.x1, q.z0, q.z1, 0, y1);

/** A picture on a front, its middle at (u, y). */
const hang = (k: Kit, c: Cell, F: Frame, u: number, y: number, w: number, h: number, v: number): void => hangCell(k.art, c, F, u, y - h / 2, w, h, v);

/** A flat roof behind a parapet, `d` deep, with the machines that stand on it. */
function parapet(k: Kit, q: Block, c: number, machines: readonly (readonly [number, number])[], d = 0.7): void {
  for (const [x0, x1, z0, z1] of [[q.x0, q.x1, q.z0, q.z0 + 0.35], [q.x0, q.x1, q.z1 - 0.35, q.z1], [q.x0, q.x0 + 0.35, q.z0, q.z1], [q.x1 - 0.35, q.x1, q.z0, q.z1]]) box(k.plain, W, x0, x1, q.h, q.h + d, z0, z1, c, false);
  for (const [x, z] of machines) {
    box(k.plain, W, x - 1.1, x + 1.1, q.h, q.h + 1.15, z - 0.8, z + 0.8, 0xc9ccce, false);
    box(k.metal, W, x - 0.7, x + 0.7, q.h + 1.15, q.h + 1.25, z - 0.5, z + 0.5, 0x5c6166, false);
  }
}

// ---- pictures

/** Doors and glass of a lit front, seen through dark panes. */
const doors = (leaves: number): Paint => (g, w, h, dark) => {
  const deep = g.createLinearGradient(0, 0, w * 0.3, h);
  for (const [t, c] of (dark ? [[0, '#ffe7bd'], [0.55, '#e0b377'], [1, '#8f683c']] : [[0, '#64788a'], [0.4, '#2b343d'], [1, '#171b20']]) as [number, string][]) deep.addColorStop(t, c);
  g.fillStyle = deep;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#1b1d20';
  g.lineWidth = Math.max(3, w * 0.012);
  g.strokeRect(0, 0, w, h);
  g.beginPath();
  g.moveTo(0, h * 0.26);
  g.lineTo(w, h * 0.26);
  for (let i = 1; i < leaves; i++) {
    g.moveTo((w * i) / leaves, 0);
    g.lineTo((w * i) / leaves, h);
  }
  g.stroke();
  g.fillStyle = '#b9bec4';
  for (let i = 0; i < leaves; i++) g.fillRect(((i + (i % 2 ? 0.1 : 0.86)) * w) / leaves, h * 0.52, w * 0.01, h * 0.2);
};
const panesPaint = (cols: number, rows: number, lit: string): Paint => (g, w, h, dark) => {
  fill(g, dark ? lit : '#3a5a6c', 0, 0, w, h);
  if (!dark) {
    const sky = g.createLinearGradient(0, 0, w, h);
    sky.addColorStop(0, 'rgba(190,215,232,0.55)');
    sky.addColorStop(0.5, 'rgba(90,120,140,0.15)');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
  }
  g.fillStyle = '#1d2023';
  for (let i = 0; i <= cols; i++) g.fillRect((w * i) / cols - 2, 0, 4, h);
  for (let i = 0; i <= rows; i++) g.fillRect(0, (h * i) / rows - 2, w, 4);
};
/** The departures of a terminal without a gate. */
const board: Paint = (g, w, h) => {
  fill(g, '#10161f', 0, 0, w, h);
  type(g, 'TODAY AT LAS', w / 2, h * 0.13, w * 0.7, h * 0.12, { color: '#e8d9b8' });
  const rows = [['TETERBORO', 'READY'], ['ASPEN', 'READY'], ['VAN NUYS', 'READY'], ['LOU', 'WHENEVER']];
  for (const [i, [to, how]] of rows.entries()) {
    const y = h * (0.34 + i * 0.17);
    type(g, to, w * 0.3, y, w * 0.44, h * 0.1, { color: '#ffffff' });
    type(g, how, w * 0.76, y, w * 0.3, h * 0.09, { color: i === 3 ? '#ffcf5c' : '#7ee0a0' });
  }
};

// ---- the ground

function* ground(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  // (the ramp's concrete is the airfield's own: airportField.ts)
  const lay = collector();
  const flat = roof(S.ASPHALT.map(([x, z]): Pt => [x - O.x, z - O.z]), SITE_PAVING_Y + 0.014);
  const uv = flat.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 8) / YARD_TILE_M, (uv.getY(i) * 8) / YARD_TILE_M);
  yield* paintGroundPictures(); // (a band at a time, if nobody has yet)
  const asphalt = b.res.material(lampLit(addGroundDetail(new THREE.MeshStandardMaterial({ map: yardTexture(b.res), color: 0x9b9b9f, roughness: 1, ...SITE_PAVING }), { kind: 'asphalt', wear: 0.35 })));
  lay.put(flat, b.nightGlow(asphalt, 0, GROUND_NIGHT), false);
  lay.done(b);
  yield 'campus asphalt';
  plazaFloors(b, S.WALKS, { base: '#c9c5bb', joint: '#97938a', along: [0, 1], slabs: 4, metres: 6 }, 0.012);
  // the lines of the stalls
  const line = (x0: number, x1: number, z0: number, z1: number, c = 0xe9e9e4): void => sheetOf(k.plain, W, [x0, 0.004, z1], [x1, 0.004, z1], [x1, 0.004, z0], [x0, 0.004, z0], c);
  for (const [x0, x1, z, way] of S.ROWS) {
    const n = Math.floor((x1 - x0) / S.STALL.w);
    for (let i = 0; i <= n; i++) line(x0 + i * S.STALL.w - 0.05, x0 + i * S.STALL.w + 0.05, Math.min(z, z + way * S.STALL.d), Math.max(z, z + way * S.STALL.d));
  }
  // the hatched ground before the doors, in yellow
  for (let i = 0; i < 9; i++) sheetOf(k.plain, W, [149 + i * 1.4, 0.004, 3458.6], [149.14 + i * 1.4, 0.004, 3458.6], [150.34 + i * 1.4, 0.004, 3456.2], [150.2 + i * 1.4, 0.004, 3456.2], 0xe0a92e);
  line(149, 161.6, 3458.6, 3458.74, 0xe0a92e);
  line(150.2, 162.8, 3456.06, 3456.2, 0xe0a92e);
  // the yellow line the jets follow, out of the hangar
  line(200, 221, 3503.4, 3503.6, 0xe0b040);
  yield 'campus lines';
  // desert beds with their red curbs
  const plants: Plant[] = [];
  for (const [i, [x0, x1, z0, z1]] of S.BEDS.entries()) {
    box(k.plain, W, x0, x1, 0, 0.09, z0, z1, 0xc6a983, false);
    for (const [a, c, d, e] of [[x0 - 0.18, x1 + 0.18, z0 - 0.18, z0], [x0 - 0.18, x1 + 0.18, z1, z1 + 0.18], [x0 - 0.18, x0, z0, z1], [x1, x1 + 0.18, z0, z1]]) box(k.plain, W, a, c, 0, 0.15, d, e, i > 7 ? 0xb5402f : 0xc6c2b8, false);
    const area = (x1 - x0) * (z1 - z0);
    for (let n = 0, m = Math.min(46, Math.round(area * 0.2)); n < m; n++) {
      const [x, z, r] = [x0 + 0.5 + chance(x0 + n, z0, 1) * (x1 - x0 - 1), z0 + 0.5 + chance(x0, z0 + n, 2) * (z1 - z0 - 1), 0.28 + chance(x0 + n, z1, 3) * 0.32];
      const near = (list: readonly (readonly number[])[], d: number): boolean => list.some((p) => Math.hypot(p[0] - x, p[1] - z) < d + r);
      if (near(S.PALMS, 0.5) || near(S.FLAGS, 0.4) || near(S.LAMPS, 0.4) || S.SHADES.some((q) => x > q[0] - 1 && x < q[1] + 1 && z > q[2] - 1 && z < q[3] + 1)) continue;
      plants.push({ x, z, palm: false, r, seed: n * 7 + i });
    }
    // a few boulders
    for (let n = 0; n < Math.min(6, area / 30); n++) {
      const [x, z, s] = [x0 + 0.7 + chance(x0 + n, z0, 5) * (x1 - x0 - 1.4), z0 + 0.7 + chance(x0, z0 + n, 6) * (z1 - z0 - 1.4), 0.22 + chance(x1, z0 + n, 7) * 0.3];
      if ([...S.PALMS, ...S.FLAGS, ...S.LAMPS].some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.9)) continue;
      boulder(k.plain, x - O.x, z - O.z, s * 1.3, n * 5 + i, 0xb08e68);
    }
  }
  yield 'campus beds';
  yield* buildBeds(b, plants, [O.x, O.z]);
  yield* plant(b, S.PALMS.flatMap(([x, z, h]) => [DATE, x, z, h]), O);
  plantLotLamps(b, S.LAMPS.map(([x, z]) => ({ x: x - O.x, z: z - O.z, yaw: 0 })));
  yield 'campus lamps';
}

/** Cars in the two car parks, the sun roofs over the owners', the fence and what stands along the drive. */
function* yard(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const cars: LotCar[] = [];
  const PAINT = [0x15171a, 0xe9eaec, 0x2c3138, 0x8b9096, 0x1d2a44, 0x5a1c20, 0xc9c4b8, 0x3a3f3a];
  for (const [r, [x0, x1, z, way]] of S.ROWS.entries()) {
    const n = Math.floor((x1 - x0) / S.STALL.w);
    for (let i = 0; i < n; i++) {
      if (chance(i * 13 + r, z, 11) > (r < 4 ? 0.42 : 0.6)) continue;
      const u = chance(i, z + r, 12);
      cars.push({ x: x0 + (i + 0.5) * S.STALL.w - O.x, z: z + way * 2.7 - O.z, yaw: way > 0 ? Math.PI : 0, kind: u < 0.45 ? 0 : u < 0.93 ? 1 : 2, color: PAINT[Math.floor(chance(i, z, 13) * PAINT.length)] });
    }
  }
  plantLotCars(b, cars);
  yield 'campus cars';
  for (const [x0, x1, z0, z1] of S.SHADES) {
    const [mid, y] = [(z0 + z1) / 2, 3.15];
    box(k.plain, W, x0, x1, y, y + 0.16, z0, z1, WHITE);
    for (let x = x0 + 1.04; x < x1 - 0.5; x += 1.04) box(k.plain, W, x - 0.03, x + 0.03, y + 0.16, y + 0.2, z0, z1, 0xc3c6c6, false);
    for (let x = x0 + 0.1; x < x1; x += 2.6) box(k.metal, W, x, x + 0.1, y - 0.14, y, z0 + 0.1, z1 - 0.1, 0xb9bdc0);
    for (let i = 0; i < 4; i++) {
      const x = x0 + 2.2 + ((x1 - x0 - 4.4) * i) / 3;
      box(k.plain, W, x - 0.14, x + 0.14, 0, y - 0.1, mid - 0.14, mid + 0.14, WHITE, false);
      solid(b, W, x - 0.14, x + 0.14, mid - 0.14, mid + 0.14, 0, y);
      box(k.lamp, W, x + 1.2, x + 2.4, y - 0.05, y - 0.01, mid - 0.07, mid + 0.07, 0xfff0cf);
    }
    b.collider(x0 - O.x, x1 - O.x, z0 - O.z, z1 - O.z, y, y + 0.16, false);
  }
  yield 'campus sun roofs';
  for (const run of S.IRON) fence(b, k.metal, run.map(([x, z]) => W.g(x, z)), { h: 1.9, gap: 0.16, c: 0x1b1c1e });
  yield 'campus fence';
  for (const [x, z] of S.BOLLARDS) {
    k.plain.post(...W.g(x, z), 0.11, 0, 1.02, 0x2b2e33, 10);
    k.lamp.post(...W.g(x, z), 0.112, 0.86, 0.94, 0xffe9bf, 10);
    solid(b, W, x - 0.11, x + 0.11, z - 0.11, z + 0.11, 0, 1.02);
  }
  for (const [i, [x, z]] of S.FLAGS.entries()) {
    flagpole(k, W, x, z, 0.09, i === 1 ? 10.4 : 9.4, 2.3);
    solid(b, W, x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, 9);
  }
  // the gate house, and the gate pushed back along the hangar's wall
  const G = S.GATEHOUSE;
  block(k.plain, G, 0, 1.05, WHITE);
  block(k.plain, G, 2.45, 2.65, WHITE);
  box(k.plain, W, G.x0 - 0.3, G.x1 + 0.3, 2.65, G.h, G.z0 - 0.3, G.z1 + 0.3, WHITE);
  for (const [x, z] of [[G.x0, G.z0], [G.x1 - 0.12, G.z0], [G.x0, G.z1 - 0.12], [G.x1 - 0.12, G.z1 - 0.12]]) box(k.plain, W, x, x + 0.12, 1.05, 2.45, z, z + 0.12, WHITE, false);
  box(glassOf(b), W, G.x0 + 0.05, G.x1 - 0.05, 1.05, 2.45, G.z0 + 0.05, G.z1 - 0.05, 0xffffff, false);
  shut(b, G);
  fence(b, k.metal, [W.g(191, 3443.35), W.g(199, 3443.35)], { h: 2.3, gap: 0.2, c: 0x9aa0a5 });
  yield 'campus gate';
}

// ---- Signature Aviation and the EJM hangar

function* signature(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const [A, H] = [S.SIGNATURE, S.SIGNATURE_HIGH];
  block(k.stone, A, 0, A.h, BLOCK);
  parapet(k, A, shade(BLOCK, 0.92), [[133, 3369], [138, 3371], [142.6, 3367.6], [143, 3390], [134, 3391]]);
  shut(b, A, A.h + 0.7);
  block(k.stone, H, 0, H.h - 1.5, shade(BLOCK, 0.9));
  block(k.metal, { ...H, x0: H.x0 - 0.5, z0: H.z0 - 0.3, z1: H.z1 + 0.3 }, H.h - 1.5, H.h, PORCH, true);
  shut(b, H);
  yield 'signature house';
  const F = west(H.x0);
  const mid = (H.z0 + H.z1) / 2;
  // the porch: a dark metal frame round the glass, its roof running on along the wall to the north
  box(k.metal, F, mid - 3.7, mid + 3.7, 3.2, 3.6, 0, 1.7, PORCH);
  for (const s of [-1, 1]) {
    box(k.metal, F, mid + s * 3.45 - 0.25, mid + s * 3.45 + 0.25, 0, 3.2, 0, 1.7, PORCH);
    solid(b, F, mid + s * 3.45 - 0.25, mid + s * 3.45 + 0.25, 0, 1.7, 0, 3.6);
  }
  hang(k, k.art.cell(300, 150, doors(6)), F, mid, 1.6, 6.3, 3.16, 0.03);
  box(k.lamp, F, mid - 2.6, mid + 2.6, 3.14, 3.19, 0.5, 0.8, 0xfff0cf);
  raised(k, F, words('SIGNATURE', SANS_FONT, 5.4, 0.72), mid, 5.1, 0.02, 0.1, 0xf4f4f0, 0xb9bcc0);
  raised(k, F, words('AVIATION', SANS_FONT, 4.5, 0.6), mid, 4.25, 0.02, 0.1, 0xf4f4f0, 0xb9bcc0);
  const L = west(A.x0);
  box(k.metal, L, 3365.4, 3374.6, 3.3, 3.62, 0, 1.3, PORCH);
  for (const [z, w] of [[3367.2, 2], [3370, 2], [3372.8, 2], [3390.8, 3.2]]) hang(k, k.art.cell(120, 110, panesPaint(2, 2, '#e8c890')), L, z, 1.9, w, 1.9, 0.02);
  const N = north(A.z0);
  for (const x of [132, 136.6, 141.2]) hang(k, k.art.cell(120, 110, panesPaint(2, 2, '#e8c890')), N, -x, 1.9, 2.4, 1.9, 0.02);
  // its ramp side: doors and a band of glass
  const R = east(A.x1);
  hang(k, k.art.cell(240, 120, doors(4)), R, -3379, 1.5, 5, 2.96, 0.02);
  hang(k, k.art.cell(300, 90, panesPaint(6, 1, '#f0d29c')), R, -3387.4, 1.8, 7, 2.1, 0.02);
  hang(k, k.art.cell(300, 90, panesPaint(6, 1, '#f0d29c')), R, -3370.4, 1.8, 7, 2.1, 0.02);
  box(k.metal, R, -3383, -3375, 3.2, 3.5, 0, 1.8, PORCH);
  yield 'signature front';
  const [dx, dz] = F.g(mid, 1.1);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(dx, 0, dz), radius: 2.2, label: 'Signature Aviation west terminal', hint: 'coffee and a cookie for the flying public', catalog: 'ap-signature-desk' });
  b.light(0xffdca8, 22, 16, ...F.p(mid, 3, 2.4), 0);
}

function* ejm(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const [A, L] = [S.EJM, S.EJM_LOW];
  block(k.plain, A, 0, A.h - 1.5, PALE);
  box(k.plain, W, A.x0 - 0.06, A.x1 + 0.06, A.h - 1.5, A.h, A.z0 - 0.06, A.z1 + 0.06, BAND, false);
  parapet(k, A, BAND, [[166, 3412], [176, 3411], [186, 3413], [166, 3433], [177, 3434], [186, 3432]], 0.4);
  // the seams of the concrete
  const F = west(A.x0);
  for (let z = A.z0 + 6.6; z < A.z1 - 1; z += 6.6) box(k.plain, F, z - 0.03, z + 0.03, L.h, A.h - 1.5, 0, 0.012, shade(PALE, 0.8), false);
  for (const N of [north(A.z0), new Frame(-O.x, A.z1 - O.z, 0)]) for (let x = A.x0 + 7; x < A.x1 - 1; x += 7) box(k.plain, N, (N.yaw ? -x : x) - 0.03, (N.yaw ? -x : x) + 0.03, 0, A.h - 1.5, 0, 0.012, shade(PALE, 0.8), false);
  shut(b, A, A.h + 0.4);
  raised(k, F, words('EJM', SANS_FONT, 7.4, 2.5), 3423, 9.1, 0.02, 0.14, 0x596069, 0x3f454c, k.plain);
  raised(k, F, words('A NETJETS COMPANY', SANS_FONT, 9.6, 0.62), 3423, 7, 0.02, 0.1, 0x596069, 0x3f454c, k.plain);
  yield 'ejm hangar';
  block(k.plain, L, 0, L.h, shade(PALE, 1.02));
  parapet(k, L, shade(PALE, 0.94), [[148, 3409], [148, 3438]], 0.35);
  shut(b, L, L.h + 0.35);
  const P = west(L.x0);
  hang(k, k.art.cell(220, 120, panesPaint(4, 2, '#e8c890')), P, 3411, 2, 5, 2.4, 0.02);
  hang(k, k.art.cell(90, 150, doors(1)), P, 3441, 1.2, 1.2, 2.36, 0.02);
  for (const z of [3416, 3423, 3430, 3437]) {
    box(k.metal, P, z - 0.09, z + 0.09, 3.4, 3.7, 0, 0.16, 0x4a4e54);
    box(k.lamp, P, z - 0.07, z + 0.07, 3.34, 3.4, 0.02, 0.14, 0xffe2ad);
  }
  // the big doors to the ramp, shut
  hangarDoors(k, A, 34, 9.6, 0, 6);
  hang(k, k.art.cell(90, 150, doors(1)), new Frame(-O.x, A.z1 - O.z, 0), 157, 1.2, 1.2, 2.36, 0.02);
  yield 'ejm low house';
}

/** The leaves of a hangar's door toward the ramp, `wide` in all and `high`: shut but for `open` metres in the middle, where the leaves stand stacked at the sides. */
function hangarDoors(k: Kit, q: Block, wide: number, high: number, open: number, leaves: number): void {
  const [F, mid] = [east(q.x1), -(q.z0 + q.z1) / 2];
  const w = open ? (wide - open) / 2 : wide / leaves;
  const at = open ? [mid - wide / 2, mid + wide / 2 - w] : Array.from({ length: leaves }, (_, i) => mid - wide / 2 + i * w);
  for (const [i, u] of at.entries()) for (let j = 0; j < (open ? 3 : 1); j++) {
    const v = 0.06 + (open ? j * 0.34 : (i % 2) * 0.2);
    box(k.plain, F, u + 0.04, u + w - 0.04, 0.06, high, v, v + 0.16, WHITE);
    box(k.plain, F, u + w / 2 - 0.03, u + w / 2 + 0.03, 0.06, high, v + 0.16, v + 0.2, shade(WHITE, 0.82), false);
    if (j < (open ? 2 : 0)) continue;
    for (const s of w > 3.4 ? [-0.27, 0.27] : [0]) {
      box(k.metal, F, u + w * (0.5 + s) - 0.42, u + w * (0.5 + s) + 0.42, 3.9, 4.9, v + 0.16, v + 0.19, FRAME, false);
      box(k.lamp, F, u + w * (0.5 + s) - 0.36, u + w * (0.5 + s) + 0.36, 3.96, 4.84, v + 0.19, v + 0.2, 0xb9cfd8, false);
    }
  }
  box(k.metal, F, mid - wide / 2 - 0.5, mid + wide / 2 + 0.5, high, high + 0.4, 0, 1.15, STEEL);
}

// ---- NetJets

/** The line of the tube in z and y, from the ground on the north side over the top to the ground on the south, `d` metres inside its skin. */
function tube(z0: number, z1: number, h: number, r: number, d: number): P2[] {
  const q = Math.max(0.2, r - d);
  return [[z0 + d, 0], ...arc(z0 + r, h - r, q, q, Math.PI, Math.PI / 2, 9), ...arc(z1 - r, h - r, q, q, Math.PI / 2, 0, 9), [z1 - d, 0]];
}
/** The tube itself between two x: skin, lining and the two rims. */
function sleeve(f: Faces, z0: number, z1: number, h: number, r: number, thick: number, x0: number, x1: number, c: number, lining: number): void {
  const [out, inn] = [tube(z0, z1, h, r, 0), tube(z0, z1, h, r, thick)];
  const at = (x: number, [z, y]: P2): P3 => W.p(x, y, z);
  for (let i = 1; i < out.length; i++) {
    const [a, e, p, q] = [out[i - 1], out[i], inn[i - 1], inn[i]];
    f.quad(at(x1, a), at(x0, a), at(x0, e), at(x1, e), c, 0, 0, 0, 0);
    f.quad(at(x0, p), at(x1, p), at(x1, q), at(x0, q), lining, 0, 0, 0, 0);
    f.quad(at(x0, p), at(x0, q), at(x0, e), at(x0, a), shade(c, 1.08), 0, 0, 0, 0);
    f.quad(at(x1, a), at(x1, e), at(x1, q), at(x1, p), shade(c, 1.08), 0, 0, 0, 0);
  }
}
/** How high the lining is over z. */
function under(line: readonly P2[], z: number): number {
  for (let i = 1; i < line.length; i++) {
    const [[a, ya], [e, ye]] = [line[i - 1], line[i]];
    if (z >= a && z <= e && e > a) return ya + ((ye - ya) * (z - a)) / (e - a);
  }
  return 0;
}
/** A wall of glass across the tube at x, its bars, and the way through it. */
function curtain(b: DistrictBuilder, k: Kit, line: readonly P2[], x: number, door: number): void {
  const pane = glassOf(b);
  const [z0, z1] = [line[0][0], line[line.length - 1][0]];
  const half = S.DOOR.wide / 2;
  const bars = [z0 + 0.03, ...Array.from({ length: 30 }, (_, i) => door - half - 2.05 * i).filter((z) => z > z0 + 0.6).reverse(), ...Array.from({ length: 30 }, (_, i) => door + half + 2.05 * i).filter((z) => z < z1 - 0.6), z1 - 0.03];
  for (const [i, z] of bars.entries()) {
    box(k.metal, W, x - 0.07, x + 0.07, 0, under(line, z), z - 0.05, z + 0.05, FRAME, false);
    if (!i) continue;
    const a = bars[i - 1];
    const way = Math.abs((a + z) / 2 - door) < 0.2;
    const low = way ? S.DOOR.high : 0.02;
    // (in steps, for the glass follows the round shoulder)
    for (let j = 0; j < 4; j++) {
      const [p, q] = [a + ((z - a) * j) / 4, a + ((z - a) * (j + 1)) / 4];
      pane.quad(W.p(x, low, p), W.p(x, low, q), W.p(x, Math.max(low, under(line, q)), q), W.p(x, Math.max(low, under(line, p)), p), 0xffffff);
    }
    for (const y of [2.9, 5.5, 8.1]) if (y < Math.min(under(line, a), under(line, z))) box(k.metal, W, x - 0.06, x + 0.06, y - 0.045, y + 0.045, a, z, FRAME);
  }
  solid(b, W, x - 0.1, x + 0.1, z0, door - half, 0, 9);
  solid(b, W, x - 0.1, x + 0.1, door + half, z1, 0, 9);
  solid(b, W, x - 0.1, x + 0.1, door - half, door + half, S.DOOR.high, 9);
}
/** The small tube over a door, standing out from the glass to x1, and the two leaves folded back in it. */
function porch(b: DistrictBuilder, k: Kit, z: number, x: number, x1: number): void {
  const half = S.DOOR.wide / 2 + 0.75;
  sleeve(k.metal, z - half - 0.35, z + half + 0.35, 4.1, 1.15, 0.35, Math.min(x, x1), Math.max(x, x1), BRONZE, shade(BRONZE, 0.7));
  const s = Math.sign(x1 - x);
  for (const w of [-1, 1]) {
    solid(b, W, Math.min(x, x1), Math.max(x, x1), z + w * (half + 0.175) - 0.175, z + w * (half + 0.175) + 0.175, 0, 4);
    const leaf = z + w * (S.DOOR.wide / 2 + 0.1);
    box(glassOf(b), W, Math.min(x + s * 0.15, x + s * 1.6), Math.max(x + s * 0.15, x + s * 1.6), 0.08, 2.75, leaf - 0.02, leaf + 0.02, 0xffffff, false);
    for (const u of [0.15, 1.55]) box(k.metal, W, Math.min(x + s * u, x + s * (u + 0.07)), Math.max(x + s * u, x + s * (u + 0.07)), 0.05, 2.8, leaf - 0.04, leaf + 0.04, FRAME, false);
    box(k.metal, W, Math.min(x + s * 0.15, x + s * 1.6), Math.max(x + s * 0.15, x + s * 1.6), 2.75, 2.84, leaf - 0.04, leaf + 0.04, FRAME);
  }
  b.collider(Math.min(x, x1) - O.x, Math.max(x, x1) - O.x, z - half - O.z, z + half - O.z, 3.75, 4.1, false);
  box(k.lamp, W, (x + x1) / 2 - 0.5, (x + x1) / 2 + 0.5, 3.68, 3.73, z - 0.12, z + 0.12, 0xfff0cf);
}

function* terminal(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const T = S.TERMINAL;
  const [r, thick] = [3.1, 0.7];
  sleeve(k.metal, T.z0, T.z1, T.h, r, thick, T.x0, T.x1, BRONZE, 0xd9d5cb);
  // the joints of the metal
  const skin = tube(T.z0, T.z1, T.h, r, -0.012);
  for (let x = T.x0 + 2.6; x < T.x1 - 1; x += 2.6) for (let i = 1; i < skin.length; i++) k.metal.quad(W.p(x + 0.03, skin[i - 1][1], skin[i - 1][0]), W.p(x - 0.03, skin[i - 1][1], skin[i - 1][0]), W.p(x - 0.03, skin[i][1], skin[i][0]), W.p(x + 0.03, skin[i][1], skin[i][0]), shade(BRONZE, 0.66));
  const line = tube(T.z0, T.z1, T.h, r, thick);
  curtain(b, k, line, T.x0 + 1.5, S.DOOR.west);
  curtain(b, k, line, T.x1 - 1.5, S.DOOR.east);
  porch(b, k, S.DOOR.west, T.x0 + 1.5, T.x0 - 1.6);
  porch(b, k, S.DOOR.east, T.x1 - 1.5, T.x1 + 1.6);
  for (const z of [T.z0, T.z1 - thick]) solid(b, W, T.x0, T.x1, z, z + thick, 0, T.h);
  b.collider(T.x0 - O.x, T.x1 - O.x, T.z0 - O.z, T.z1 - O.z, T.h - thick, T.h, false);
  // his own name by the door, and the lights in the tube's lip
  raised(k, west(T.x0 + 1.4), words('NETJETS', SANS_FONT, 2.4, 0.5), 3459.6, 1.6, 0.02, 0.06, 0xf2f2ee, 0xb9bcc0);
  for (const x of [T.x0 + 0.7, T.x1 - 0.7]) for (let z = T.z0 + 4; z < T.z1 - 3; z += 3.5) box(k.lamp, W, x - 0.12, x + 0.12, T.h - thick - 0.05, T.h - thick, z - 0.12, z + 0.12, 0xffe6b8);
  yield 'terminal tube';
  // the house between the terminal and the hangar, with its own low roof on the ramp
  const A = S.ANNEX;
  block(k.plain, A, 0, A.h, CREAM);
  parapet(k, A, shade(CREAM, 0.94), [[187, 3477.6], [193, 3477.6], [198, 3478]], 0.5);
  shut(b, A, A.h + 0.5);
  const E = east(A.x1);
  hang(k, k.art.cell(360, 130, panesPaint(6, 2, '#ffdf9f')), E, -3477, 1.75, 7, 2.9, 0.02);
  hang(k, k.art.cell(240, 90, panesPaint(4, 1, '#ffdf9f')), E, -3477.4, 6.1, 5, 1.6, 0.02);
  box(k.metal, E, -3481.9, -3473.1, 3.5, 4.1, 0, 2.2, BRONZE);
  box(k.metal, E, -3481.9, -3481.5, 0, 3.5, 0, 2.2, BRONZE);
  solid(b, E, -3481.9, -3481.5, 0, 2.2, 0, 4.1);
  const P = west(A.x0);
  // cedar boards round the service yard, land side
  for (let y = 0.1; y < 2.5; y += 0.27) box(k.plain, P, 3473.4, 3481.7, y, y + 0.23, 0, 0.06, y % 0.54 < 0.27 ? 0xa56a3c : 0x945c33, false);
  yield 'terminal annex';
}

function* lobby(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const T = S.TERMINAL;
  const [x0, x1, z0, z1] = [T.x0 + 1.5, T.x1 - 1.5, T.z0 + 0.7, T.z1 - 0.7];
  // big tiles of brown-gray stone, no two alike, and the same out to both doors' mats
  const TILE = [0x6e655d, 0x766c63, 0x675f58, 0x7a7067, 0x6b625b];
  const lay = (a0: number, a1: number, c0: number, c1: number): void => {
    sheetOf(k.plain, W, [a0, FLOOR_Y - 0.004, c1], [a1, FLOOR_Y - 0.004, c1], [a1, FLOOR_Y - 0.004, c0], [a0, FLOOR_Y - 0.004, c0], 0x4c4640);
    const [n, m] = [Math.max(1, Math.round((a1 - a0) / 1.5)), Math.max(1, Math.round((c1 - c0) / 1.5))];
    const [dx, dz] = [(a1 - a0) / n, (c1 - c0) / m];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const [p, q] = [a0 + i * dx, c0 + j * dz];
      sheetOf(k.metal, W, [p + 0.012, FLOOR_Y, q + dz - 0.012], [p + dx - 0.012, FLOOR_Y, q + dz - 0.012], [p + dx - 0.012, FLOOR_Y, q + 0.012], [p + 0.012, FLOOR_Y, q + 0.012], TILE[Math.floor(chance(p, q, 21) * TILE.length)]);
    }
  };
  lay(x0, x1, z0, z1);
  lay(x0 - 3, x0, S.DOOR.west - 2.2, S.DOOR.west + 2.2);
  lay(x1, x1 + 3, S.DOOR.east - 2.2, S.DOOR.east + 2.2);
  yield 'lobby floor';
  // the long wall behind the desk: fins of oak and cream
  const S1 = north(z1);
  for (let x = x0 + 0.2, i = 0; x < x1 - 0.6; x += 0.62, i++) box(k.plain, S1, -x - 0.5, -x, 0, i % 3 === 1 ? 7.3 : 7.05, 0, i % 3 === 1 ? 0.26 : 0.1, i % 3 === 1 ? 0xc08c56 : 0xe7e1d4, false);
  const N = new Frame(-O.x, z0 - O.z, 0);
  for (let x = x0 + 0.1, i = 0; x < x1 - 2; x += 2.86, i++) box(k.plain, N, x, x + 2.8, 0, 7.05, 0, 0.05, i % 2 ? 0xd9d3c6 : 0xcfc8ba, false);
  for (const x of [181, 193]) hang(k, k.art.cell(300, 170, board), N, x, 2.7, 3.2, 1.8, 0.09);
  yield 'lobby walls';
  // the curved desk: white marble with an oak top
  const D = S.DESK;
  const ring = (rr: number): P2[] => Array.from({ length: 15 }, (_, i) => {
    const a = D.from + ((D.to - D.from) * i) / 14;
    return [D.x + Math.cos(a) * rr - O.x, D.z - Math.sin(a) * rr - O.z] as const;
  });
  const [front, back, lip] = [ring(D.r), ring(D.r - D.deep), ring(D.r + 0.12)];
  const up = (p: P2, y: number): P3 => [p[0], y, p[1]];
  for (let i = 1; i < front.length; i++) {
    const [a, c, p, q, m, n] = [front[i - 1], front[i], back[i - 1], back[i], lip[i - 1], lip[i]];
    k.plain.quad(up(a, 0), up(c, 0), up(c, 0.78), up(a, 0.78), i % 3 ? 0xf1efeb : 0xe2dfda);
    k.plain.quad(up(m, 0.78), up(n, 0.78), up(n, 1.08), up(m, 1.08), 0x8a5a34);
    k.plain.quad(up(m, 1.08), up(n, 1.08), up(q, 1.08), up(p, 1.08), 0x9b6a40);
    k.plain.quad(up(q, 0), up(p, 0), up(p, 1.08), up(q, 1.08), 0x7a5030);
    solidRing(b, [a, c, q, p], 0, 1.08);
  }
  for (const [e, w] of [[0, 1], [14, -1]] as const) {
    const [p, q] = w > 0 ? [back[e], front[e]] : [front[e], back[e]];
    k.plain.quad(up(p, 0), up(q, 0), up(q, 1.08), up(p, 1.08), 0x7a5030);
  }
  box(k.metal, W, 185.6, 186.1, 1.08, 1.42, 3470.42, 3470.46, 0x15171a);
  box(k.lamp, W, 185.63, 186.07, 1.1, 1.4, 3470.46, 3470.47, 0xa9c8dc);
  yield 'lobby desk';
  // globes on their wires, a cloud of them over the way in
  for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) {
    const [x, z] = [179 + i * 1.6 + (j % 2) * 0.8, 3461.4 + j * 1.35];
    const y = 6.1 + Math.sin(i * 0.7 + j * 0.5) * 0.45;
    k.metal.bar(W.p(x, y + 0.14, z), W.p(x, under(tube(T.z0, T.z1, T.h, 3.1, 0.7), z), z), 0.012, 0x2a2a2a);
    k.lamp.post(...W.g(x, z), 0.09, y - 0.07, y + 0.0, 0xfff1d6, 8, 0.15);
    k.lamp.post(...W.g(x, z), 0.15, y, y + 0.14, 0xfff1d6, 8, 0.05);
  }
  yield 'lobby globes';
  for (const [x, z, yaw] of S.CHAIRS) {
    const C = new Frame(x - O.x, z - O.z, yaw);
    box(k.plain, C, -0.42, 0.42, 0.12, 0.44, -0.4, 0.42, 0xd2c3aa);
    box(k.plain, C, -0.42, 0.42, 0.44, 0.88, -0.46, -0.26, 0xc7b79c);
    for (const s of [-1, 1]) {
      box(k.plain, C, s * 0.47 - 0.07, s * 0.47 + 0.07, 0.12, 0.64, -0.46, 0.4, 0xc7b79c);
      box(k.plain, C, s * 0.47 - 0.075, s * 0.47 + 0.075, 0, 0.5, 0.1, 0.36, 0xa7773f, false);
    }
    solid(b, C, -0.52, 0.52, -0.46, 0.42, 0, 0.46, false);
    b.seat({ kind: 'chair', x: x - O.x, y: FLOOR_Y, z: z - O.z, h: 0.45, yaw, furniture: true, reach: 1.5 });
  }
  for (const [x, z] of S.TABLES) {
    k.plain.post(...W.g(x, z), 0.2, 0, 0.4, 0xa7773f, 12, 0.14);
    k.plain.post(...W.g(x, z), 0.52, 0.4, 0.45, 0xf0ede6, 18);
    k.plain.flat(arc(x - O.x, z - O.z, 0.52, 0.52, 0, Math.PI * 2, 18).slice(0, 18).reverse(), 0.45, true, 0xf4f1ea);
    k.plain.post(...W.g(x, z), 0.07, 0.45, 0.58, 0xd8d3c6, 8);
    k.plain.post(...W.g(x, z), 0.05, 0.58, 0.8, 0x4d7a3c, 6, 0.17);
    solid(b, W, x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, 0.45, false);
  }
  b.light(0xffe2b8, 22, 24, ...W.p(182, 6, 3462), 0.35);
  b.light(0xffe2b8, 22, 24, ...W.p(192, 6, 3462), 0.35);
  b.shopSpots.push({ kind: 'store', position: b.toWorld(D.x - O.x, 0, D.z - D.r - 0.9 - O.z), radius: 2.2, label: 'NetJets front desk', hint: 'an owner? he owns a hat', catalog: 'west-netjets-desk' });
  const who = S.KEEPER;
  b.crowd.tourists.push({ pts: [[who[0], who[1]], [who[0] - 0.05, who[1]]], prop: 'none', y: FLOOR_Y });
  for (const p of S.PEOPLE) b.crowd.tourists.push({ pts: p.pts.map(([x, z]): [number, number] => [x, z]), prop: p.prop, y: 0 });
  yield 'lobby seats';
}

function* hangar(b: DistrictBuilder): Generator<string> {
  const k = Kit.of(b, 'block');
  const [H, t, high] = [S.HANGAR, 0.45, 8.9];
  const mid = (H.z0 + H.z1) / 2;
  const half = S.HANGAR_OPEN / 2;
  // walls, painted white within
  for (const [x0, x1, z0, z1] of [[H.x0, H.x0 + t, H.z0, H.z1], [H.x0, H.x1, H.z0, H.z0 + t], [H.x0, H.x1, H.z1 - t, H.z1]]) {
    box(k.plain, W, x0, x1, 0, H.h, z0, z1, CREAM, false);
    solid(b, W, x0, x1, z0, z1, 0, H.h);
  }
  const lining: readonly [Frame, number, number][] = [[east(H.x0 + t + 0.01), -(H.z1 - t), -(H.z0 + t)], [new Frame(-O.x, H.z0 + t + 0.01 - O.z, 0), H.x0 + t, H.x1], [north(H.z1 - t - 0.01), -H.x1, -(H.x0 + t)]];
  for (const [F, u0, u1] of lining) {
    wall(k.plain, F, u0, 0, u1, 0, 0, 2.6, 0xb9bcbd);
    wall(k.plain, F, u0, 0, u1, 0, 2.6, H.h - 0.4, 0xe9e8e3);
    for (let u = u0 + 3; u < u1 - 1; u += 6.1) box(k.metal, F, u - 0.15, u + 0.15, 0, H.h - 1.2, 0, 0.3, 0xc7cacb, false);
  }
  box(k.plain, W, H.x0, H.x1, H.h - 0.4, H.h, H.z0, H.z1, 0xd3d2cd);
  b.collider(H.x0 - O.x, H.x1 - O.x, H.z0 - O.z, H.z1 - O.z, H.h - 0.4, H.h, false);
  parapet(k, H, shade(CREAM, 0.95), [[186, 3490], [186, 3515], [205, 3490], [205, 3515]], 0.55);
  // the ramp side: a post at each end, the ribbed dark front over the door with the lit name, the floods
  const F = east(H.x1);
  const u = -mid;
  for (const s of [-1, 1]) {
    const [a, c] = s < 0 ? [-H.z1, u - half - 3.6] : [u + half + 3.6, -H.z0];
    box(k.plain, F, a, c, 0, H.h, -t, 0, CREAM, false);
    solid(b, F, a, c, -t, 0, 0, H.h);
    const [d, e] = s < 0 ? [u - half - 3.6, u - half] : [u + half, u + half + 3.6];
    solid(b, F, d, e, -0.1, 1, 0, high);
  }
  box(k.metal, F, -H.z1, -H.z0, high + 0.4, H.h + 0.55, -t, 0.12, RIBBED);
  for (let y = high + 0.6; y < H.h + 0.4; y += 0.3) box(k.metal, F, -H.z1, -H.z0, y, y + 0.1, 0.12, 0.17, shade(RIBBED, 1.22), false);
  solid(b, F, -H.z1, -H.z0, -t, 0.15, high, H.h + 0.55);
  hangarDoors(k, H, S.HANGAR_OPEN + 7.2, high, S.HANGAR_OPEN, 2);
  raised(k, F, words('NETJETS', SANS_FONT, 13, 2), u, 11.2, 0.18, 0.16, 0xffffff, 0x9fa6ae);
  for (let i = 0; i < 5; i++) {
    const at = -H.z1 + 4 + (i * (H.z1 - H.z0 - 8)) / 4;
    k.metal.bar(F.p(at, H.h + 0.4, 0.1), F.p(at, H.h + 0.7, 1.3), 0.08, 0x5c6166);
    box(k.lamp, F, at - 0.4, at + 0.4, H.h + 0.5, H.h + 0.72, 1.2, 1.5, 0xfff3d8);
  }
  yield 'hangar shell';
  // the land side: slate letters, a darker foot, three wide windows
  const L = west(H.x0);
  box(k.plain, L, H.z0, H.z1, 0, 3.4, 0, 0.05, shade(CREAM, 0.86), false);
  for (let z = H.z0 + 7.1; z < H.z1 - 1; z += 7.1) box(k.plain, L, z - 0.03, z + 0.03, 0, H.h - 0.6, 0.05, 0.062, shade(CREAM, 0.76), false);
  for (const z of [3489, 3500, 3511]) hang(k, k.art.cell(260, 60, panesPaint(4, 1, '#d9c28d')), L, z, 4.3, 6.4, 1.25, 0.07);
  raised(k, L, words('NETJETS', SANS_FONT, 17, 2.7), mid, 9.6, 0.02, 0.2, SLATE, shade(SLATE, 0.7), k.plain);
  hang(k, k.art.cell(90, 150, doors(1)), L, 3521, 1.2, 1.2, 2.36, 0.07);
  yield 'hangar land side';
  // within: a pale floor, steel under the roof, lamps, tool chests, a tug and steps
  sheetOf(k.plain, W, [H.x0 + t, 0.012, H.z1 - t], [H.x1 + 0.1, 0.012, H.z1 - t], [H.x1 + 0.1, 0.012, H.z0 + t], [H.x0 + t, 0.012, H.z0 + t], 0xc3c6c7);
  sheetOf(k.plain, W, [H.x0 + 4, 0.016, S.JET.z + 0.1], [H.x1, 0.016, S.JET.z + 0.1], [H.x1, 0.016, S.JET.z - 0.1], [H.x0 + 4, 0.016, S.JET.z - 0.1], 0xe0b040);
  for (let x = H.x0 + 5; x < H.x1 - 2; x += 6.2) {
    for (const y of [H.h - 0.55, H.h - 1.7]) k.metal.bar(W.p(x, y, H.z0 + t), W.p(x, y, H.z1 - t), 0.14, 0xb4b9bc);
    for (let z = H.z0 + t, i = 0; z < H.z1 - t - 2; z += 2.8, i++) k.metal.bar(W.p(x, i % 2 ? H.h - 0.55 : H.h - 1.7, z), W.p(x, i % 2 ? H.h - 1.7 : H.h - 0.55, Math.min(z + 2.8, H.z1 - t)), 0.07, 0xb4b9bc);
    for (const z of [3490, 3503.5, 3517]) box(k.lamp, W, x + 1.4, x + 3.8, H.h - 1.95, H.h - 1.85, z - 0.25, z + 0.25, 0xfbfcff);
  }
  yield 'hangar steel';
  const chest = (x: number, z: number, w: number, c: number): void => {
    box(k.plain, W, x - 0.35, x + 0.35, 0.12, 1.15, z - w / 2, z + w / 2, c);
    for (let i = 1; i < 5; i++) box(k.metal, W, x + 0.35, x + 0.365, 0.12 + i * 0.21, 0.14 + i * 0.21, z - w / 2 + 0.05, z + w / 2 - 0.05, 0xd9dcde, false);
    solid(b, W, x - 0.35, x + 0.35, z - w / 2, z + w / 2, 0, 1.15);
  };
  chest(178.1, 3488, 1.9, 0xa8252b);
  chest(178.1, 3490.6, 1.9, 0xa8252b);
  chest(178.1, 3516, 2.4, 0x2a4f8a);
  // the tug
  const T = new Frame(183 - O.x, 3520.4 - O.z, 0.2);
  box(k.plain, T, -1.5, 1.5, 0.35, 0.95, -0.8, 0.8, 0xf0efe9);
  box(k.plain, T, -0.2, 0.5, 0.95, 1.4, -0.6, 0.6, 0x2b2e33);
  for (const [a, c] of [[-1, -0.8], [1, -0.8], [-1, 0.8], [1, 0.8]]) box(k.plain, T, a - 0.32, a + 0.32, 0, 0.62, c - 0.12, c + 0.12, 0x17181a);
  solid(b, T, -1.5, 1.5, -0.92, 0.92, 0, 1);
  yield 'hangar tools';
  parkJets(b, [O.x, O.z], [{ ...S.JET }]);
  b.light(0xf4f6ff, 90, 46, ...W.p(200, 9, 3503.5), 0.25);
  b.light(0xffe2b0, 40, 30, ...F.p(u, 8, 6), 0);
  yield 'hangar jet';
}

function* finish(b: DistrictBuilder): Generator<string> {
  const mesh = glassOf(b).mesh(b, clear(b, 0x86a0ad, 0.3), false);
  if (mesh) mesh.renderOrder = 2;
  yield 'campus glass';
  yield* Kit.of(b, 'block').finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [, tidy] = await Promise.all([lanes(), clearing(registry)]);
  return raiseDistrict(tidy, {
    id: ME.id,
    zone: ME.zone,
    origin: ME.origin,
    site: ME.site,
    seenFrom: 500,
    paving: null,
    estimate: { vertices: 70000, geometryMB: 5, canvasMB: 16 },
    pieces: [ground, yard, signature, ejm, terminal, lobby, hangar, finish],
  });
}
