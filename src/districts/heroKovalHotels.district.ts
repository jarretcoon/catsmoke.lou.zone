// Two hotels a block behind the Strip, a district each, after photographs: the Platinum with its blue bays, its drum on the roof and its pool deck on the car
// park, and the Carriage House with the rose bay in its middle. Numbers: kovalHotelsPlan.ts; walls of rooms: flatsKit.ts.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { mallStore } from '../world/mallCatalogs.ts';
import { BLOCK_FONT, SANS_FONT, words } from './boneyardKit.ts';
import { raised } from './civicKit.ts';
import { flats, flatsPaint } from './flatsKit.ts';
import type { Flats } from './flatsKit.ts';
import { Frame, Kit, arc, box, hangCell, local, plate, solid } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2 } from './heroFaces.ts';
import { washed } from './heroLinqKit.ts';
import { belt } from './heroNorthKit.ts';
import { footprintColliders, roof } from './heroNynyKit.ts';
import { std } from './heroParisKit.ts';
import { CARRIAGE_HOUSE, PLATINUM } from './kovalHotelsPlan.ts';
import { clearing, lanes } from './laneClear.ts';
import { fill } from './placeKit.ts';
import type { Paint } from './placeKit.ts';
import { DATE, FAN, HEDGE, plant } from './plantingKit.ts';
import { raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { clockwise } from './towerGlass.ts';

type Blocked = (x: number, z: number, r: number) => boolean;
/** The wall between two corners of an outline: a frame at its middle that looks out of it, and its length. */
function side(ring: readonly P2[], i: number): [Frame, number] {
  const [p, q] = [ring[i], ring[(i + 1) % ring.length]];
  return [new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(q[1] - p[1], -(q[0] - p[0]))), Math.hypot(q[0] - p[0], q[1] - p[1])];
}
const moved = (walls: Flats['walls'], o: { x: number; z: number }): Flats['walls'] => walls.map(([p, s]) => [local([p], o)[0], s]);
/** A piece of wall over the roof whose top is an arch: `w` wide, `lo` high at its ends, `hi` in the middle. */
const archTop = (w: number, y: number, lo: number, hi: number): P2[] => [[w / 2, y], ...Array.from({ length: 13 }, (_, i): P2 => { const t = 1 - (2 * i) / 12; return [(t * w) / 2, y + lo + (hi - lo) * Math.sqrt(1 - t * t * 0.96)]; }), [-w / 2, y]];
function counter(b: DistrictBuilder, F: Frame, v: number, name: string, person: P2): void {
  const sells = mallStore('front', name);
  const [x, z] = F.g(0, v);
  if (sells) b.shopSpots.push({ ...sells, position: b.toWorld(x, 0, z), radius: 2.4, label: name });
  const [px, pz] = F.g(...person);
  standers(b, b.def.id, [{ x: px, y: 0, z: pz, yaw: F.yaw, pose: 'talk' }]);
}
const doors = (n: number, frame: string): Paint => (g, w, h, dark) => {
  fill(g, dark ? '#ecc790' : '#2f3e48', 0, 0, w, h);
  if (dark) for (let i = 0; i < 6; i++) fill(g, '#fff4d8', w * (0.07 + i * 0.16), h * 0.1, w * 0.05, h * 0.05);
  fill(g, dark ? '#8c6238' : '#1b242a', 0, h * 0.74, w, h * 0.26);
  for (let i = 0; i <= n; i++) fill(g, frame, (w * i) / n - 4, 0, 8, h);
  for (const y of [0.004, 0.28, 0.98]) fill(g, frame, 0, h * y - 2, w, 8);
};

// ---- the Platinum

function* platinum(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  const [O, P] = [PLATINUM.origin, PLATINUM];
  const o: Flats = { ...P.flats, walls: moved(P.flats.walls, O) };
  const ring = o.walls.map(([p]) => p);
  const [glass, plain] = [new Faces(), new Faces()];
  plain.prism(ring, 0, o.foot, 0x8d9caa);
  yield* flats(glass, plain, { ...o, top: P.mid }, undefined, (i) => P.below[i]);
  yield* flats(glass, plain, { ...o, foot: P.mid }, undefined, (i) => P.above[i]);
  for (let i = 0; i < ring.length; i++) { const [F, l] = side(ring, i); box(plain, F, -l / 2, l / 2, o.top - 0.1, o.top + 1.1, -0.3, 0.32, P.above[i]); }
  footprintColliders(b, ring, 0, o.top);
  roof(b, clockwise(ring), o.top + 0.2, std(b, { color: 0xc6c3ba, roughness: 0.95 }));
  yield 'platinum walls';
  // the blue bays end in arches, two of them with the name; between the balconies of the east one hangs a great grid of glass
  for (const i of P.arches) {
    const [F, l] = side(ring, i);
    plate(plain, F, archTop(l, o.top - 0.2, 1.6, i ? 5.2 : 3.4), 0.34, P.blue, 0.7, 0x46607a);
  }
  for (const i of P.named) {
    const [F] = side(ring, i);
    raised(k, F, words('PLATINUM', SANS_FONT, 17, 2.1), 0, o.top + 1.9, 0.36, 0.3, 0xffffff, 0x9fb0bf);
    k.lamp.bar(F.p(-0.5, o.top + 3.1, 0.6), F.p(0.15, o.top + 4.7, 0.6), 0.16, 0xffd9d0);
    k.lamp.bar(F.p(0.15, o.top + 4.7, 0.6), F.p(0.6, o.top + 4, 0.6), 0.16, 0xffd9d0);
    k.lamp.bar(F.p(0.6, o.top + 4, 0.6), F.p(-0.2, o.top + 3.7, 0.6), 0.16, 0xffd9d0);
  }
  const [G] = side(ring, 6);
  for (let u = -3.4; u <= 3.41; u += 0.97) box(k.metal, G, u - 0.05, u + 0.05, o.top - 22, o.top - 0.6, 0.06, 0.2, 0xe8ebee, false);
  for (let y = o.top - 22; y < o.top; y += 1.42) box(k.metal, G, -3.45, 3.45, y - 0.05, y + 0.05, 0.06, 0.2, 0xe8ebee, false);
  // the drum on the roof that says what it is
  const d = P.drum;
  const drum = arc(d.x - O.x, d.z - O.z, d.rx, d.rz, 0, Math.PI * 2, 32).slice(0, 32);
  plain.prism(drum, o.top, o.top + 2.6, 0x37424c);
  plain.prism(drum, o.top + 2.6, o.top + 9.4, P.blue, true, 0xbdb9b0);
  const W = new Frame(d.x - d.rx - O.x, d.z - O.z, -Math.PI / 2);
  raised(k, W, words('HOTEL · SPA', SANS_FONT, 10.4, 1.25), 0, o.top + 4.3, 0.02, 0.2, 0xffffff, 0x9fb0bf);
  for (const [x, z, w, dd, h] of [[886, 108, 9, 10, 4], [886, 152, 8, 9, 3.4], [880, 131, 6, 9, 3]]) plain.box(x - O.x, o.top + h / 2, z - O.z, w, h, dd, 0, 0xd9d8d2);
  yield 'platinum roof';
  // the car park on the other side, white, its bays open, the pool deck with its blue edge on top
  const low = local(P.garage, O);
  const open = P.decks * P.deck;
  plain.prism(low, 0, P.garageTop - 1.2, 0xe9e2da, false, 0xc9b79a);
  footprintColliders(b, low, 0, P.garageTop - 1.2);
  const bay = k.art.cell(300, 130, (g, w, h, dark) => {
    fill(g, dark ? '#a58a54' : '#17191b', 0, 0, w, h);
    fill(g, dark ? '#c9ab6c' : '#24272a', 0, 0, w, h * 0.2);
    for (const [x, c] of [[0.06, '#7d2322'], [0.38, '#c9ccd0'], [0.7, '#27405f']] as const) { fill(g, c, w * x, h * 0.56, w * 0.25, h * 0.3); fill(g, '#0c0e10', w * (x + 0.04), h * 0.45, w * 0.17, h * 0.13); }
    fill(g, '#e0b21c', w * 0.33, 0, w * 0.025, h); fill(g, '#e0b21c', w * 0.66, 0, w * 0.025, h);
  });
  for (const i of [0, 4, 5]) {
    const [F, l] = side(low, i);
    const n = Math.max(1, Math.round((l - 1.5) / 8.6));
    for (let j = 0; j < n; j++) for (let f = i === 5 && j === 1 ? 2 : 0; f < P.decks; f++) hangCell(k.art, bay, F, -l / 2 + (l * (j + 0.5)) / n, f * P.deck + 1.15, l / n - 1.3, 1.6, 0.03);
    for (let f = 0; f < P.decks; f++) box(plain, F, -l / 2, l / 2, f * P.deck + 0.1, f * P.deck + 1.05, 0.02, 0.2, 0xf1ece5, false);
    const m = Math.floor(l / 3.2);
    for (let j = 0; j < m; j++) { const u = -l / 2 + (l * (j + 0.5)) / m; box(plain, F, u - 0.75, u + 0.75, open + 1, open + 2.4, 0, 0.05, 0xffffff, false); glass.quad(F.p(u - 0.62, open + 1.1, 0.06), F.p(u + 0.62, open + 1.1, 0.06), F.p(u + 0.62, open + 2.3, 0.06), F.p(u - 0.62, open + 2.3, 0.06), 0xffffff, j * 8, j * 8 + 1, 0, 0.4); }
  }
  belt(plain, low, P.garageTop - 1.2, P.garageTop + 0.2, 0.12, P.blue);
  for (const x of [850, 857, 864]) for (const z of [128, 158]) { k.plain.post(x - O.x, z - O.z, 0.05, P.garageTop - 1.2, P.garageTop + 1.3, 0xe8e4da, 6); k.plain.post(x - O.x, z - O.z, 1.5, P.garageTop + 1.1, P.garageTop + 1.7, 0xe8e4da, 12, 0.1); }
  k.plain.box(858.6 - O.x, P.garageTop - 1.15, 143 - O.z, 9, 0.1, 16, 0, 0x4fb6c9);
  // the ramp's mouth
  { const [F, l] = side(low, 5); hangCell(k.art, k.art.cell(200, 150, (g, w, h, dark) => { fill(g, dark ? '#c9a45c' : '#141618', 0, 0, w, h); fill(g, '#dfb520', 0, 0, w, h * 0.1); for (let i = 0; i < 8; i++) fill(g, i % 2 ? '#dfb520' : '#141618', (w * i) / 8, 0, w / 8, h * 0.1); }), F, -l / 2 + (l * 1.5) / Math.max(1, Math.round((l - 1.5) / 8.6)), 0, 6, 4.2, 0.1); }
  yield 'platinum garage';
  // the low blue house toward Flamingo Road, with the doors
  const pr = local(P.porch, O);
  plain.prism(pr, 0, 6.2, P.blue, false, 0xbdb9b0);
  belt(plain, pr, 5.6, 6.6, 0.3, 0xf1f0ea);
  footprintColliders(b, pr, 0, 6.2);
  glass.mesh(b, flatsPaint(b, o));
  plain.mesh(b, washed(b, { roughness: 0.85, vertexColors: true }, 0.14));
  const D = new Frame(P.door.x - O.x, P.door.z - O.z, Math.PI);
  hangCell(k.art, k.art.cell(330, 170, doors(5, '#e8ebee')), D, 0, 0, 6.6, 3.6, 0.1);
  box(k.plain, D, -4.6, 4.6, 4, 4.7, 0, 3, 0xf1f0ea);
  raised(k, D, words('THE PLATINUM HOTEL', SANS_FONT, 7.4, 0.5), 0, 4.36, 3.02, 0.05, 0x9fc6ff, 0x46607a);
  box(k.lamp, D, -4, 4, 3.92, 4, 0.5, 2.6, 0xfff0d0, false);
  for (const u of [-4.3, 4.3]) { box(k.plain, D, u - 0.18, u + 0.18, 0, 4, 2.6, 2.96, 0xf1f0ea); solid(b, D, u - 0.22, u + 0.22, 2.55, 3, 0, 4); }
  counter(b, D, 1.5, 'The Platinum Front Desk', [2.5, 0.8]);
  b.light(0xffe8c4, 8, 14, ...D.p(0, 3.6, 2.6), 0);
  yield 'platinum door';
  yield* plant(b, [FAN, 852.6, 90, 8.6, FAN, 852.6, 97, 9.4, FAN, 852.6, 104, 8.8, FAN, 866, 75, 9, DATE, 883.6, 74, 6.6, FAN, 890, 83.6, 9.4, FAN, 901.4, 100, 10, FAN, 901.4, 112, 9, FAN, 901.6, 128, 10, FAN, 901.6, 146, 9, HEDGE, 870, 71.6, 0.9, HEDGE, 881, 71.6, 0.9], O, blocked);
  yield* k.finish();
}

// ---- the Carriage House

function* carriage(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const k = Kit.of(b, 'block');
  const [O, C] = [CARRIAGE_HOUSE.origin, CARRIAGE_HOUSE];
  const o: Flats = { ...C.flats, walls: moved(C.flats.walls, O) };
  const ring = o.walls.map(([p]) => p);
  const [glass, plain] = [new Faces(), new Faces()];
  plain.prism(ring, 0, o.foot, 0xd9c6b6);
  belt(plain, ring, 0, 1, 0.08, 0xa88874);
  yield* flats(glass, plain, o, undefined, (i) => C.hues[i]);
  footprintColliders(b, ring, 0, o.top);
  // the last floor: a strip of dark glass right round under three steps of cornice, but for the rose bays, which go on up into an arch
  for (let i = 0; i < ring.length; i++) {
    const [F, l] = side(ring, i);
    const rose = (C.arches as readonly number[]).includes(i);
    const n = Math.max(1, Math.round(l / 1.6));
    box(plain, F, -l / 2, l / 2, o.top, o.top + 3, -0.6, rose ? 0.5 : 0, C.hues[i]);
    if (l > 2 && !rose) for (let j = 0; j < n; j++) glass.quad(F.p(-l / 2 + (l * j) / n, o.top + 0.9, 0.05), F.p(-l / 2 + (l * (j + 1)) / n, o.top + 0.9, 0.05), F.p(-l / 2 + (l * (j + 1)) / n, o.top + 2.5, 0.05), F.p(-l / 2 + (l * j) / n, o.top + 2.5, 0.05), 0xffffff, j, j + 1, 0.4, 0.95);
    if (!rose) for (const [y, v] of [[2.9, 0.3], [3.25, 0.5], [3.6, 0.7]]) box(plain, F, -l / 2 - 0.1, l / 2 + 0.1, o.top + y, o.top + y + 0.35, -0.4, v, 0xf6efe6);
    else {
      plate(plain, F, archTop(l, o.top + 2.9, 1.4, 4.6), 0.52, C.pink, 1.1, 0xc48f77);
      raised(k, F, words('CARRIAGE', BLOCK_FONT, 9, 1.3), 0, o.top + 5, 0.54, 0.14, 0x5a3a30, 0x3a241e, k.plain);
      raised(k, F, words('HOUSE', BLOCK_FONT, 6, 1.3), 0, o.top + 3.3, 0.54, 0.14, 0x5a3a30, 0x3a241e, k.plain);
      for (const u of [-4.2, 4.2]) k.plain.box(...F.p(u, o.top + 3.3, 0.6), 0.36, 0.36, 0.36, F.yaw, 0x5a3a30);
      box(k.lamp, F, -5, 5, o.top + 2.3, o.top + 2.42, 0.6, 0.8, 0xffe2b8, false);
    }
    // tall panes at the foot
    if (l > 8) for (let u = -l / 2 + 2.4; u < l / 2 - 1.6; u += 4.3) { if (i === 12 && Math.abs(u) < 5) continue; box(plain, F, u - 1.3, u + 1.3, 0.8, 3.4, 0, 0.08, 0xf6efe6, false); glass.quad(F.p(u - 1.15, 0.95, 0.09), F.p(u + 1.15, 0.95, 0.09), F.p(u + 1.15, 3.25, 0.09), F.p(u - 1.15, 3.25, 0.09), 0xffffff, Math.round(u) * 8, Math.round(u) * 8 + 2, 0, 0.8); }
  }
  roof(b, clockwise(ring), o.top + 3, std(b, { color: 0xc9c2b4, roughness: 0.95 }));
  for (const z of [812, 860]) plain.box(0, o.top + 4.4, z - O.z, 8, 2.8, 7, 0, 0xe4d9cd);
  glass.mesh(b, flatsPaint(b, o));
  plain.mesh(b, washed(b, { roughness: 0.9, vertexColors: true }, 0.14));
  yield 'carriage walls';
  // the door on the court side under a flat arch
  const D = new Frame(C.door.x - O.x, C.door.z - O.z, -Math.PI / 2);
  hangCell(k.art, k.art.cell(330, 160, doors(5, '#d8c4b2')), D, 0, 0, 6.8, 3.2, 0.32);
  plate(k.plain, D, [[4.6, 3.5], ...Array.from({ length: 9 }, (_, i): P2 => { const t = 1 - i / 4; return [t * 4.6, 4.1 + 0.8 * Math.sqrt(1 - t * t * 0.96)]; }), [-4.6, 3.5]], 3.2, 0xf6efe6, 3, 0xdba78e);
  for (const u of [-4.2, 4.2]) { box(k.plain, D, u - 0.35, u + 0.35, 0, 3.5, 2.4, 3.1, C.pink); solid(b, D, u - 0.4, u + 0.4, 2.35, 3.15, 0, 3.5); }
  box(k.lamp, D, -3.4, 3.4, 3.4, 3.48, 0.8, 2.4, 0xffecc8, false);
  counter(b, D, 1.6, 'Carriage House Front Desk', [2.6, 0.9]);
  b.light(0xffe0b4, 7, 13, ...D.p(0, 3, 2.4), 0);
  yield 'carriage door';
  yield* plant(b, [FAN, 404.4, 821, 9, FAN, 404, 826.4, 8.4, FAN, 404.4, 847, 9, FAN, 404, 852, 8.6, DATE, 404.4, 812, 6.4, DATE, 404.6, 861, 6.2, HEDGE, 405, 817, 0.9, HEDGE, 405, 856.6, 0.9], O, blocked);
  yield* k.finish();
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  const [clear, tidy] = await Promise.all([lanes(), clearing(registry)]);
  const blocked: Blocked = (x, z, r) => clear.blocks(x, z, r) || clear.paved(x, z, 0.9);
  const ids: string[] = [];
  for (const [t, vertices, piece] of [[PLATINUM, 60000, platinum], [CARRIAGE_HOUSE, 25000, carriage]] as const) ids.push(...await raiseDistrict(tidy, { id: t.id, zone: t.zone, origin: t.origin, site: t.site, seenFrom: 800, paving: null, estimate: { vertices, geometryMB: vertices / 18000, canvasMB: 16 }, pieces: [(b: DistrictBuilder) => piece(b, blocked)] }));
  return ids;
}
