// Santa Fe Station by US-95 and Rancho Drive, after photographs: the stepped gable with the sun in feathers over a porch the colour of embers, the wing with its tiled roof, the square
// towers on the corners of the plaza, RACE & SPORTS under a bowed parapet, Stoney's patio under black steel; the hotel painted in steps like a pueblo; the pool under its palms, two
// garages, the cinema, the maroon sign on Rancho Drive. Numbers: santaFeStationPlan.ts; its rooms: realMap/santaFeStationFacts.ts.
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { DOOR } from '../../realMap/santaFeStationFacts.ts';
import '../../world/santaFeStationCatalogs';
import { HAND_FONT, ROMAN_FONT, SANS_FONT, drawn, words } from '../../districts/boneyardKit.ts';
import { pierced, raised, shade, slope, surround } from '../../districts/civicKit.ts';
import type { Hole } from '../../districts/civicKit.ts';
import { Frame, box, hangCell, plate, sheetOf, solid, wall } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { boulder, gravel } from '../../districts/heroNorthKit.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, type } from '../../districts/placeKit.ts';
import type { Ctx, Paint } from '../../districts/placeKit.ts';
import { DATE, FAN, HEDGE, LEAF, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { wordsPen } from '../../districts/signLetters.ts';
import { sitters } from '../../districts/sitters.ts';
import { standers } from '../../districts/standers.ts';
import { garage, poster, ramp, shaft } from './garageKit.ts';
import { bowed, edging } from './missionKit.ts';
import { SANTA as W } from './santaFeStationPlan.ts';
import { UNDER_WATER, Works, ashlar, deck, driveway, hip, inside, loungers, near, once, plantRoom, pool, sides, yawOf } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';

const O = W.origin;
const H = W.walls;
const [STUCCO, SAND, TRIM, BROWN, BLACK] = [0xcdbd9f, 0xbdab8b, 0xe4d9c2, 0x3b2d26, 0x221e1b];
const [TILE, EMBER, SHUTTER, MAROON, GOLD] = [0xb9644c, 0xcb6c38, 0x6d4134, 0x7c1f38, 0xe0b24a];
const [HOTEL, PALE, CONCRETE, ROOF, IRON] = [0xd2ac6c, 0xecdcb0, 0xc9bfac, 0xcac4b6, 0x241f1c];
const WARM = 0xffd690;
/** Ledgestone: every course a brown of its own. */
const LEDGE = [0x9a7a5c, 0x7c6350, 0xb19474, 0x8c705a, 0x6c5747, 0xa58566] as const;

const frame = (x: number, z: number, yaw = 0): Frame => new Frame(x - O.x, z - O.z, yaw);
const quad = (x0: number, x1: number, z0: number, z1: number): P2[] => near([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], O);

// ---- what is painted

/** Half a sun over two hills, its rays cut like feathers, a board with the name under it. In shares of its box. */
const sunOutline = (g: Ctx, w: number, h: number): void => {
  g.beginPath();
  g.ellipse(w / 2, h * 0.64, w * 0.41, h * 0.64, 0, Math.PI, 0);
  g.fill();
  g.beginPath(); g.roundRect(0, h * 0.55, w, h * 0.28, h * 0.03); g.fill();
  g.beginPath(); g.roundRect(w * 0.17, h * 0.8, w * 0.66, h * 0.2, h * 0.04); g.fill();
};
const sunSign: Paint = (g, w, h, dark) => {
  g.fillStyle = dark ? '#ff9a34' : '#b8872e';
  sunOutline(g as Ctx, w, h);
  const [cx, cy] = [w / 2, h * 0.62];
  const at = (a: number, r: number): [number, number] => [cx + Math.cos(a) * r * w * 0.38, cy + Math.sin(a) * r * h * 0.58];
  g.fillStyle = dark ? '#fff3cf' : '#f3e7c6';
  g.beginPath(); g.ellipse(cx, cy, w * 0.385, h * 0.595, 0, Math.PI, 0); g.fill();
  for (let i = 0; i < 13; i++) {
    const a = Math.PI * (1.03 + (i / 12) * 0.94);
    const d = 0.088;
    g.fillStyle = dark ? '#e0222c' : '#a01c26';
    g.beginPath(); g.moveTo(...at(a - d * 0.5, 0.5)); g.quadraticCurveTo(...at(a - d * 1.5, 0.82), ...at(a, 0.99)); g.quadraticCurveTo(...at(a + d * 1.5, 0.82), ...at(a + d * 0.5, 0.5)); g.closePath(); g.fill();
    g.fillStyle = dark ? '#ffcf5a' : '#e0b24a';
    g.beginPath(); g.moveTo(...at(a - d * 0.34, 0.5)); g.quadraticCurveTo(...at(a - d * 0.8, 0.72), ...at(a, 0.84)); g.quadraticCurveTo(...at(a + d * 0.8, 0.72), ...at(a + d * 0.34, 0.5)); g.closePath(); g.fill();
  }
  const s = g.createLinearGradient(0, h * 0.3, 0, cy); s.addColorStop(0, dark ? '#fff0a0' : '#f4d476'); s.addColorStop(1, dark ? '#ffb23a' : '#dd9f38');
  g.fillStyle = s; g.beginPath(); g.ellipse(cx, cy, w * 0.19, h * 0.3, 0, Math.PI, 0); g.fill();
  g.fillStyle = dark ? '#c23a1c' : '#8c3a22';
  g.beginPath(); g.moveTo(cx - w * 0.2, cy); g.lineTo(cx - w * 0.12, cy - h * 0.1); g.lineTo(cx - w * 0.05, cy - h * 0.1); g.lineTo(cx, cy - h * 0.03); g.lineTo(cx + w * 0.06, cy - h * 0.14); g.lineTo(cx + w * 0.13, cy - h * 0.14); g.lineTo(cx + w * 0.2, cy); g.closePath(); g.fill();
  const board = (x: number, y: number, bw: number, bh: number, t: string, c: string): void => {
    fill(g, dark ? '#ffcf5a' : '#e0b24a', x, y, bw, bh); fill(g, dark ? '#b3141f' : '#8c1620', x + h * 0.018, y + h * 0.018, bw - h * 0.036, bh - h * 0.036);
    g.save(); g.translate(x + bw * 0.04, y + bh * 0.17); g.fillStyle = c; wordsPen(t, ROMAN_FONT)(g as Ctx, bw * 0.92, bh * 0.66); g.restore();
  };
  board(w * 0.01, h * 0.565, w * 0.98, h * 0.25, 'SANTA FE STATION', dark ? '#fff6dc' : '#f7ecd2');
  board(w * 0.18, h * 0.82, w * 0.64, h * 0.165, 'HOTEL  •  CASINO', dark ? '#ffe2a0' : '#f0dcae');
};
/** A guest's window: dark glass in a thin frame; `i`: whether somebody is in. */
const pane = (k: Kit, i: number) => once(k, `pane${i % 5}`, 52, 48, (g, w, h, dark) => {
  fill(g, '#4a3f36', 0, 0, w, h);
  const on = dark && i % 5 < 2;
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? (on ? '#ffdf9a' : '#2c2a33') : '#5d6f8c'); s.addColorStop(1, dark ? (on ? '#d8913c' : '#17161c') : '#28324a');
  g.fillStyle = s; g.fillRect(3, 3, w - 6, h - 6);
  fill(g, on ? 'rgba(255,246,220,0.6)' : dark ? 'rgba(120,112,120,0.16)' : 'rgba(214,214,214,0.28)', i % 2 ? 3 : w - 17, 3, 14, h - 6);
  fill(g, '#4a3f36', w / 2 - 1.5, 0, 3, h);
});
/** The dark glass of the offices behind the square openings, blinds in the upper half. */
const office = (k: Kit, i: number) => once(k, `office${i % 3}`, 120, 76, (g, w, h, dark) => {
  fill(g, dark ? '#3a2c1e' : '#2b2724', 0, 0, w, h);
  const on = dark && i % 3 === 1;
  fill(g, on ? '#f2b860' : dark ? '#1c1a1c' : '#3c4854', 4, h * 0.34, w - 8, h * 0.6);
  for (let j = 0; j < 4; j++) fill(g, on ? '#b9813a' : dark ? '#121113' : '#2b3540', 4, h * (0.4 + j * 0.07), w - 8, 1.6);
  for (let j = 1; j < 4; j++) fill(g, '#211d1a', (j * w) / 4 - 1.5, h * 0.34, 3, h * 0.6);
});
/** An iron grille before amber glass, in the head of a small arch. */
const grille = (k: Kit) => once(k, 'grille', 96, 60, (g, w, h, dark) => {
  const r = w / 2;
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, dark ? '#ffcf7a' : '#8a6a46'); s.addColorStop(1, dark ? '#e0812c' : '#5c452f');
  g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.8); g.ellipse(r, h * 0.8, r, h * 0.8, 0, Math.PI, 0); g.lineTo(w, h); g.closePath(); g.save(); g.clip(); g.fillStyle = s; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#1c1613'; g.lineWidth = 3;
  for (const [x, y, q] of [[0.5, 0.5, 0.2], [0.27, 0.66, 0.15], [0.73, 0.66, 0.15], [0.5, 0.86, 0.16], [0.12, 0.9, 0.12], [0.88, 0.9, 0.12], [0.36, 0.28, 0.12], [0.64, 0.28, 0.12]] as const) { g.beginPath(); g.arc(x * w, y * h, q * w, 0, 5.2); g.stroke(); }
  g.restore();
  g.strokeStyle = '#1c1613'; g.lineWidth = 5; g.beginPath(); g.moveTo(2, h); g.lineTo(2, h * 0.8); g.ellipse(r, h * 0.8, r - 2, h * 0.8 - 2, 0, Math.PI, 0); g.lineTo(w - 2, h); g.stroke();
});
/** Four pink squares round a fifth: glazed tiles let into the stucco. */
const tiles = (k: Kit) => once(k, 'tiles', 40, 40, (g, w, h) => { fill(g, '#6e4a44', 0, 0, w, h); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) fill(g, (i + j) % 2 ? '#8f5f58' : '#a87a6c', 2 + i * 12.6, 2 + j * 12.6, 11, 11); });
const board = (k: Kit, F: Frame, text: string, u: number, y: number, v: number, w: number, h: number, ground = '#3b2d26', ink = '#f4e6c8', font = 'bold 100px Arial'): void => hangCell(k.art, once(k, `board${text}`, Math.min(460, Math.round(w * 52)), Math.max(24, Math.round(((h / w) * Math.min(460, Math.round(w * 52))))), (g, x, y2, dark) => {
  fill(g, '#c9a15a', 0, 0, x, y2); fill(g, ground, 2, 2, x - 4, y2 - 4); if (dark) fill(g, 'rgba(255,190,110,0.14)', 2, 2, x - 4, y2 - 4);
  text.split('\n').forEach((l, i, all) => type(g, l, x / 2, (y2 * (i + 0.5)) / all.length + 1, x * 0.92, ((y2 * 0.68) / all.length) * (i ? 0.8 : 1), { font, color: i ? '#e8c078' : ink }));
}), F, u, y, w, h, v);
/** Raised letters, lit at dusk. */
const letters = (k: Kit, F: Frame, text: string, u: number, y: number, v: number, w: number, h: number, face: number, edge: number, d = 0.22, font = ROMAN_FONT): void => raised(k, F, words(text, font, w, h), u, y, v, d, face, edge);

// ---- pieces of a front

/** A half round moulding along a wall, `r` its radius. */
function roll(f: Faces, F: Frame, u0: number, u1: number, y: number, r: number, v: number, c: number): void {
  const at = (i: number): P2 => { const a = -Math.PI / 2 + (i / 5) * Math.PI; return [y + Math.sin(a) * r, v + Math.cos(a) * r * 1.1]; };
  for (let i = 1; i <= 5; i++) { const [[y0, v0], [y1, v1]] = [at(i - 1), at(i)]; sheetOf(f, F, [u0, y0, v0], [u1, y0, v0], [u1, y1, v1], [u0, y1, v1], c); }
  for (const s of [0, 1]) { const p = Array.from({ length: 6 }, (_, i) => at(i)); f.fan((s ? p : [...p].reverse()).map(([yy, vv]) => F.p(s ? u1 : u0, yy, vv)), p, c); }
}
/** A lamp on a curved iron arm, a dark hood over it. */
function gooseneck(k: Kit, F: Frame, u: number, y: number, v: number): void {
  const pts: P3[] = [[u, y, v], [u, y + 0.34, v + 0.14], [u, y + 0.44, v + 0.42], [u, y + 0.32, v + 0.62]];
  for (let i = 1; i < pts.length; i++) k.metal.bar(F.p(...pts[i - 1]), F.p(...pts[i]), 0.05, IRON);
  const [x, z] = F.g(u, v + 0.62);
  k.metal.post(x, z, 0.3, y - 0.02, y + 0.2, IRON, 10, 0.06); k.metal.post(x, z, 0.07, y + 0.2, y + 0.34, IRON, 6);
  k.lamp.post(x, z, 0.14, y - 0.1, y + 0.02, WARM, 8);
}
/** The usual wall of the house: brown foot, panels between flat piers, a belt, the roll under the parapet. */
function plain(w: Works, F: Frame, u0: number, u1: number, high: number, o: { bays?: number; belt?: boolean; c?: number; lamps?: boolean } = {}): void {
  const { lit, k } = w;
  const { belt = true, c = STUCCO } = o;
  const l = u1 - u0;
  wall(lit, F, u0, 0, u1, 0, 0, high, c);
  if (l < 0.5) return;
  box(lit, F, u0, u1, 0, 0.8, 0, 0.12, BROWN, false);
  roll(lit, F, u0, u1, high - 1.1, 0.26, 0, TRIM);
  box(lit, F, u0, u1, high - 0.28, high + 0.1, -0.3, 0.22, TRIM);
  if (l < 4) return;
  if (belt) box(lit, F, u0, u1, 4.5, 4.75, 0, 0.14, TRIM);
  const n = Math.max(1, Math.round(l / (o.bays ?? 7.2)));
  const s = l / n;
  for (let i = 0; i <= n; i++) { const u = u0 + i * s; box(lit, F, Math.max(u0, u - 0.45), Math.min(u1, u + 0.45), 0.8, high - 1.35, 0, 0.18, c, false); }
  for (let i = 0; i < n; i++) {
    const u = u0 + (i + 0.5) * s;
    box(lit, F, u - s / 2 + 1, u + s / 2 - 1, 5.3, high - 1.9, 0, 0.06, SAND, false);
    if (o.lamps && i % 2 === 0) gooseneck(k, F, u, 3.3, 0);
  }
}
/** A square tower over the roof: tall panels, a ledge, a smaller storey with small square panels, a hat of tiles. */
function tower(w: Works, B: { x0: number; x1: number; z0: number; z1: number; eave: number; rise: number }, from: number): void {
  const { b, lit, plain: flat } = w;
  const M = frame((B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2);
  const [a, c] = [(B.x1 - B.x0) / 2, (B.z1 - B.z0) / 2];
  const neck = B.eave - 2.7;
  for (let q = 0; q < 4; q++) {
    const [m, v] = q % 2 ? [c, a] : [a, c];
    const S = M.turn(0, 0, q);
    wall(lit, S, -m, v, m, v, from, neck, STUCCO);
    if (!from) box(lit, S, -m, m, 0, 0.8, v, v + 0.12, BROWN, false);
    const n = Math.round((m * 2) / 2.6);
    for (let i = 0; i < n; i++) { const u = -m + ((i + 0.5) * m * 2) / n; const p = (m * 2) / n / 2 - 0.42; for (const [y0, y1] of from ? [[from + 0.5, neck - 0.5]] : [[1.4, 4.4], [5.4, neck - 0.6]]) box(lit, S, u - p, u + p, y0, y1, v, v + 0.07, SAND, false); }
    box(lit, S, -m - 0.25, m + 0.25, neck, neck + 0.3, v - 0.2, v + 0.25, TRIM);
    wall(lit, S, -m + 0.3, v - 0.3, m - 0.3, v - 0.3, neck + 0.3, B.eave - 1, STUCCO);
    for (let i = 0; i < n; i++) { const u = -m + 0.3 + ((i + 0.5) * (m * 2 - 0.6)) / n; box(lit, S, u - 0.42, u + 0.42, neck + 0.5, B.eave - 1.15, v - 0.3, v - 0.22, TRIM, false); box(lit, S, u - 0.28, u + 0.28, neck + 0.64, B.eave - 1.3, v - 0.22, v - 0.2, SAND, false); }
    box(w.k.lamp, S, -m + 0.2, m - 0.2, neck + 0.3, neck + 0.36, v - 0.28, v - 0.2, 0xffb45a, false);
  }
  flat.flat([M.g(-a, -c), M.g(a, -c), M.g(a, c), M.g(-a, c)], neck + 0.31, true, TRIM);
  hip(w, M, -a + 0.3, a - 0.3, -c + 0.3, c - 0.3, B.eave, B.rise, { over: 0.6, tile: TILE, trim: TRIM });
  solid(b, M, -a, a, -c, c, from, B.eave + 1, true);
}

// ---- the porch under the sign

function* entrance(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const E = frame(DOOR.x, -15062.3, Math.PI);
  const back = -15062.3 - DOOR.z; // (the wall with the doors, behind the front)
  const a = 7.55;
  const way = { u: 0, w: 6.8, spring: 3.3, rise: 0.95 };
  const small = [-5.72, 5.72].map((u) => ({ u, w: 1.86, spring: 2.5, rise: 0.9 }));
  bowed(lit, E, -a, a, [way, ...small], 5, 0, 0.85, STUCCO, TRIM);
  edging(lit, E, -3.4, 3.4, (u) => 3.3 + 0.95 * Math.sqrt(Math.max(0, 1 - (u / 3.4) ** 2)) + 0.36, 0, 0.36, 0.14, TRIM, [-3.34, -3.1, -2.6, -1.8, -0.9, 0, 0.9, 1.8, 2.6, 3.1, 3.34]);
  box(lit, E, -a - 0.1, a + 0.1, 4.85, 5.2, -0.5, 0.26, TRIM);
  // piers of ledgestone on a dark foot, a cap of four steps
  for (const s of [-1, 1]) {
    for (const [p, q] of [[3.4, 4.79], [6.65, a]] as const) {
      const [u0, u1] = s > 0 ? [p, q] : [-q, -p];
      box(lit, E, u0 - 0.1, u1 + 0.1, 0, 0.9, -0.1, 0.5, BROWN, false);
      const m = (u0 + u1) / 2;
      const P = E.at(m, 0, 0);
      const h = (u1 - u0) / 2;
      ashlar(lit, P, -h - 0.04, h + 0.04, 0.9, 2.15, 0.36, LEDGE, { h: 0.14, w: 0.42, seed: p * 3 + s });
      for (const t of [-1, 1]) ashlar(lit, P.turn(0, 0, t > 0 ? 1 : 3), -0.36, 0.3, 0.9, 2.15, h + 0.04, LEDGE, { h: 0.14, w: 0.36, seed: p + t });
      for (const [y, t, o] of [[2.15, 0.16, 0.1], [2.31, 0.2, 0.02], [2.51, 0.18, 0.16], [2.69, 0.14, 0.24]] as const) box(lit, E, u0 - o, u1 + o, y, y + t, -0.3, 0.36 + o, TRIM);
      for (let i = 0; i < 4; i++) box(w.plain, P, -h + 0.08 + (i * (h * 2 - 0.3)) / 3, -h + 0.22 + (i * (h * 2 - 0.3)) / 3, 2.34, 2.47, 0.38, 0.44, SAND, false);
      solid(b, E, u0 - 0.1, u1 + 0.1, -0.85, 0.5, 0, 5, true);
    }
    // the small arch: a blind wall, an iron grille in its head, a lamp of stone before it
    const u = s * 5.72;
    wall(lit, E, u - 0.95, -0.84, u + 0.95, -0.84, 0, 5, SAND);
    hangCell(k.art, grille(k), E, u, 2.24, 1.8, 1.14, -0.8);
    solid(b, E, u - 1, u + 1, -0.9, -0.3, 0, 5, true);
    gooseneck(k, E, s * 4.1, 3.5, 0.02);
    // a lean-to of clay over it, teeth under the eave
    const [p, q] = s > 0 ? [4.3, a + 0.5] : [-a - 0.5, -4.3];
    box(lit, E, p, q - (s > 0 ? 0.35 : 0), 5.2, 5.75, -0.6, 0.3, STUCCO);
    for (let i = 0; i < 7; i++) { const t = p + 0.3 + (i * (q - p - 0.6)) / 6; box(lit, E, t - 0.09, t + 0.09, 5.36, 5.66, 0.3, 0.7, TRIM, false); }
    box(lit, E, p, q, 5.75, 5.95, -0.5, 0.95, TRIM);
    slope(w.roof, E, [[p - 0.1, 5.95, 1.05], [q + 0.1, 5.95, 1.05]], [[p - 0.1 + (s < 0 ? 0.9 : 0), 7.35, -0.5], [q + 0.1 - (s > 0 ? 0.9 : 0), 7.35, -0.5]], TILE);
    const X = s > 0 ? q + 0.1 : p - 0.1;
    w.roof.tri(...((s > 0 ? [E.p(X, 5.95, 1.05), E.p(X, 5.95, -0.7), E.p(X - 0.9, 7.35, -0.5)] : [E.p(X, 5.95, -0.7), E.p(X, 5.95, 1.05), E.p(X + 0.9, 7.35, -0.5)]) as [P3, P3, P3]), TILE);
    wall(lit, E, s > 0 ? 4.3 : -a, -0.8, s > 0 ? a : -4.3, -0.8, 5, H.main, STUCCO);
    roll(lit, E, s > 0 ? 4.3 : -a, s > 0 ? a : -4.3, H.main - 1.1, 0.26, -0.8, TRIM);
    box(lit, E, s > 0 ? 4.3 : -a, s > 0 ? a : -4.3, H.main - 0.28, H.main + 0.1, -1.1, -0.58, TRIM);
  }
  solid(b, E, -a, a, -0.85, 0.3, 4.4, H.main, true);
  // ---- the gable: a cornice, hollow shoulders, a step, the flat crown; the sun on it
  const half = 4.7;
  const top = (u: number): number => { const t = Math.abs(u) / half; return t > 0.95 ? 7.9 : t > 0.66 ? 7.9 + 1.75 * (1 - Math.sqrt(Math.max(0, 1 - ((0.95 - t) / 0.29) ** 2))) : 10.7; };
  const cuts = [0.95, 0.9, 0.85, 0.8, 0.75, 0.71, 0.68, 0.661, 0.659].flatMap((t) => [-t * half, t * half]);
  bowed(lit, E, -half, half, [], top, 0.34, 1.3, STUCCO, STUCCO, cuts, 5.2);
  edging(lit, E, -half, half, top, 0.34, 0.5, 0.26, TRIM, cuts);
  for (const [y, t, o] of [[5.5, 0.2, 0.5], [5.7, 0.26, 0.66], [5.96, 0.16, 0.8]] as const) box(lit, E, -half - o * 0.3, half + o * 0.3, y, y + t, -0.3, o, TRIM);
  raised(k, E, drawn('santa-fe-sun', 7, 3.5, sunOutline), 0, 8.02, 0.34, 0.34, 0xb8872e, 0x8c5a1c, k.plain);
  hangCell(k.art, once(k, 'sun', 430, 215, sunSign), E, 0, 6.27, 7, 3.5, 0.71);
  yield 'santa fe gable';
  // ---- the porch: walls like embers, a coffered ceiling of wood, two bowls of light, the doors
  const c = 3.5;
  wall(lit, E, -c, back, c, back, 0, 4.8, EMBER);
  wall(lit, E, -c, back, -c, -0.8, 0, 4.8, EMBER); wall(lit, E, c, -0.8, c, back, 0, 4.8, EMBER);
  for (const s of [-1, 1]) box(lit, E, s > 0 ? c - 0.1 : -c, s > 0 ? c : -c + 0.1, 0, 0.9, back, -0.85, BROWN, false);
  w.plain.flat([E.g(-c, back), E.g(c, back), E.g(c, -0.8), E.g(-c, -0.8)], 4.62, false, 0xb9773c);
  for (const u of [-3.2, -1.6, 0, 1.6, 3.2]) box(w.plain, E, u - 0.14, u + 0.14, 4.34, 4.62, back, -0.84, 0x5a3823);
  for (const v of [back + 0.2, back + 1.5, -1.05]) box(w.plain, E, -c, c, 4.38, 4.62, v - 0.13, v + 0.13, 0x4c2f1d);
  for (const u of [-1.6, 1.6]) {
    const [x, z] = E.g(u, back / 2 - 0.3);
    k.metal.post(x, z, 0.03, 3.95, 4.4, IRON, 5); k.metal.post(x, z, 0.62, 3.9, 3.96, IRON, 14); k.lamp.post(x, z, 0.3, 3.66, 3.9, 0xffc878, 14, 0.58);
    for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; k.lamp.post(x + Math.cos(t) * 0.6, z + Math.sin(t) * 0.6, 0.06, 3.96, 4.14, WARM, 6, 0.04); }
  }
  hangCell(k.art, once(k, 'doors', 300, 130, (g, x, y, dark) => {
    fill(g, '#1c1917', 0, 0, x, y);
    for (let i = 0; i < 8; i++) {
      const s = g.createLinearGradient(0, 0, 0, y); s.addColorStop(0, dark ? '#ffcf86' : '#4c5458'); s.addColorStop(1, dark ? '#b0602c' : '#23272a');
      g.fillStyle = s; g.fillRect((x * i) / 8 + 4, y * 0.17, x / 8 - 8, y * 0.79); g.fillRect((x * i) / 8 + 4, 3, x / 8 - 8, y * 0.11);
      if (dark) for (let j = 0; j < 3; j++) fill(g, ['#ff7a3a', '#fff0cc', '#59a8c8', '#e84a5a'][(i * 3 + j) % 4], (x * (i + 0.25 + ((j * 3) % 5) * 0.1)) / 8, y * (0.34 + j * 0.13), x * 0.014, y * 0.07);
      fill(g, '#1c1917', (x * i) / 8, y * 0.56, x / 8, 4);
      fill(g, '#d8d2c4', (x * (i + (i % 2 ? 0.13 : 0.82))) / 8, y * 0.42, 3, y * 0.24);
    }
  }), E, 0, 0.02, DOOR.half * 2 + 0.3, 2.86, back + 0.06);
  box(lit, E, -c, c, 2.9, 3.02, back, back + 0.16, BROWN);
  letters(k, E, 'CASINO', 0, 3.46, back + 0.04, 3.4, 0.6, 0xffe6c4, 0x6a1c14, 0.1);
  solid(b, E, -c, c, back, -0.8, 4.3, H.main, true);
  b.light(0xff9a50, 8, 15, ...E.p(0, 3.5, back / 2), 0);
  b.light(0xffc080, 7, 22, ...E.p(0, 4.6, 5), 0);
  // what stands about: two bins, planters of clipped green, people with a smoke
  for (const s of [-1, 1]) {
    const [x, z] = E.g(s * 3.9, 1.5);
    k.metal.post(x, z, 0.32, 0, 0.95, BROWN, 12); k.metal.post(x, z, 0.36, 0.95, 1.02, IRON, 12); b.collider(x - 0.32, x + 0.32, z - 0.32, z + 0.32, 0, 1, true);
  }
  const who = (u: number, v: number, yaw: number) => ({ x: E.g(u, v)[0], y: 0, z: E.g(u, v)[1], yaw: E.yaw + yaw, pose: 'talk' as const });
  standers(b, 'santa-fe-door', [who(4.9, 2.6, 0.5), who(5.9, 3.2, -2.4), who(-5.2, 2.4, 0.2)]);
  yield* w.lay({ up: { glow: 0xffa45a, night: 0.46, y: 0, reach: 11 }, night: 0.3 });
  yield 'santa fe porch';
}

// ---- the wing with the tiled roof, the front with the race book, the high wall by the garage

function* plaza(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const all = sides(near(W.house, O));
  // ---- the wing: a plain ground floor, square openings in the upper one, the roll, lamps on the eave
  const { F, l } = all[3];
  const [u0, u1] = [-l / 2 + 15, l / 2];
  const holes: Hole[] = Array.from({ length: 7 }, (_, i) => ({ u: u0 + 3.2 + i * 5, w: 3.4, y0: 5.5, y1: 7.7 }));
  pierced(lit, F, u0, u1, 0, 9, holes, 0, STUCCO, 1.15, SAND);
  box(lit, F, u0, u1, 0, 0.8, 0, 0.12, BROWN, false);
  box(lit, F, u0, u1, 4.6, 4.86, 0, 0.14, TRIM); box(lit, F, u0, u1, 5.16, 5.4, 0, 0.16, TRIM);
  for (const [i, h] of holes.entries()) {
    hangCell(k.art, office(k, i), F, h.u, h.y0, h.w, h.y1 - h.y0, -1.1);
    wall(lit, F, h.u - h.w / 2, -1.14, h.u + h.w / 2, -1.14, h.y0, h.y1, SAND);
    if (i % 2 === 1) hangCell(k.art, tiles(k), F, h.u, 2.4, 1, 1, 0.05);
    if (i % 2 === 0) { const p = F.at(h.u + 2.5, 0); box(k.metal, p, -0.16, 0.16, 8.86, 9.06, 0.3, 0.7, IRON); box(k.lamp, p, -0.13, 0.13, 8.8, 8.86, 0.34, 0.68, 0xfff2c8); }
  }
  roll(lit, F, u0, u1, 8.35, 0.34, 0, TRIM);
  const A = W.rings[0];
  const R = frame((A.x0 + A.x1) / 2, (A.z0 + A.z1) / 2);
  const [ra, rc] = [(A.x1 - A.x0) / 2, (A.z1 - A.z0) / 2];
  hip(w, R, -ra, ra, -rc, rc, A.eave, A.rise, { over: 0.85, tile: TILE, trim: TRIM, flat: A.flat });
  solid(b, R, -ra, ra, -rc, rc, H.main, A.eave + 2, true);
  tower(w, W.towers[0], H.main - 0.4);
  yield 'santa fe wing';
  // ---- the front with the name: glass below, four shuttered windows, the bowed parapet
  const S = all[2];
  const G = S.F;
  const [r0, r1] = [-S.l / 2, W.towers[1].z1 * -1 - 15074.31];
  const mid = (r0 + r1) / 2;
  const bow = (r1 - r0) / 2 - 1.6;
  const crest = (u: number): number => { const t = Math.abs(u - mid) / bow; return t > 1 ? 10.2 : 10.75 + 1.45 * Math.sqrt(Math.max(0, 1 - (t * 0.96) ** 2)); };
  const cuts = [1.0001, 0.9999, 0.97, 0.92, 0.85, 0.75, 0.6, 0.45, 0.3, 0.15, 0].flatMap((t) => (t ? [mid - t * bow, mid + t * bow] : [mid]));
  bowed(lit, G, r0, r1, [], crest, 0, 0.5, STUCCO, STUCCO, cuts);
  edging(lit, G, r0, r1, crest, 0, 0.42, 0.24, TRIM, cuts);
  roll(lit, G, r0, r1, 8.35, 0.34, 0, TRIM);
  box(lit, G, r0, r1, 4.9, 5.1, 0, 0.14, TRIM);
  for (let i = 0; i < 4; i++) {
    const h: Hole = { u: r0 + 3.2 + i * ((r1 - r0 - 6.4) / 3), w: 3.3, y0: 5.4, y1: 7.6 };
    box(w.plain, G, h.u - 1.65, h.u + 1.65, h.y0, h.y1, 0, 0.05, SHUTTER, false);
    for (let j = 1; j < 5; j++) box(w.plain, G, h.u - 1.65, h.u + 1.65, h.y0 + j * 0.44, h.y0 + j * 0.44 + 0.05, 0.05, 0.07, shade(SHUTTER, 0.75), false);
    surround(lit, G, h, 0.28, 0, 0.18, SAND, 0.26);
  }
  letters(k, G, 'SANTA FE STATION', mid, 9.95, 0.02, 14.6, 1.35, 0xf03026, 0x5a1812, 0.26);
  letters(k, G, 'RACE & SPORTS', mid, 4.3, 0.34, 9.6, 0.78, 0xf03026, 0x5a1812, 0.16);
  box(lit, G, r0, r1, 3.1, 3.74, 0, 0.9, STUCCO); box(lit, G, r0, r1, 3.74, 3.86, 0, 1, TRIM);
  solid(b, G, r0, r1, 0, 0.9, 3.1, 3.9, true);
  const dark = once(k, 'glass', 220, 90, (g, x, y, night) => {
    fill(g, '#1a1817', 0, 0, x, y);
    for (let i = 0; i < 6; i++) { const s = g.createLinearGradient(0, 0, 0, y); s.addColorStop(0, night ? '#2a4a78' : '#46525c'); s.addColorStop(1, night ? '#16243c' : '#1f2529'); g.fillStyle = s; g.fillRect((i * x) / 6 + 3, 3, x / 6 - 6, y - 6); }
    if (night) for (let i = 0; i < 12; i++) fill(g, ['#7ad0ff', '#ffb24a', '#fff2d0'][i % 3], ((i * 37) % 100) * 0.01 * x, y * (0.3 + ((i * 13) % 7) * 0.05), x * 0.03, y * 0.08);
  });
  for (const [p, q] of [[r0 + 0.5, mid - 3.4], [mid - 2.6, r1 - 0.6]] as const) hangCell(k.art, dark, G, (p + q) / 2, 0.05, q - p, 3.05, 0.06);
  box(lit, G, mid - 3.4, mid - 2.6, 0, 3.1, 0, 0.9, STUCCO, false); solid(b, G, mid - 3.4, mid - 2.6, 0, 0.9, 0, 3.1, true);
  board(k, G, 'THESE DOORS ARE FOR THE BOOKMAKERS\nYOURS ARE UNDER THE BIG SUN', mid + 2.6, 1.25, 0.09, 5.2, 0.9);
  // ---- the tower on its right and the high wall that runs on to the garage
  tower(w, W.towers[1], 0);
  const D = all[1].F;
  const da = all[1].l / 2;
  const [neck, eave] = [13.9, 16.6];
  box(lit, D, -da, da, 0, neck, -6, 0, STUCCO, false);
  box(lit, D, -da, da, 0, 0.8, 0, 0.12, BROWN, false);
  box(lit, D, -da - 0.2, da + 0.2, neck, neck + 0.3, -6.2, 0.25, TRIM);
  box(lit, D, -da + 0.3, da - 0.3, neck + 0.3, eave - 1, -5.7, -0.3, STUCCO, false);
  const n = 8;
  for (let i = 0; i < n; i++) {
    const u = -da + ((i + 0.5) * da * 2) / n;
    for (const [y0, y1] of [[1.4, 4.4], [5.4, neck - 0.6]] as const) box(lit, D, u - 1.1, u + 1.1, y0, y1, 0, 0.07, SAND, false);
    box(lit, D, u - 0.5, u + 0.5, neck + 0.5, eave - 1.15, -0.3, -0.22, TRIM, false); box(lit, D, u - 0.34, u + 0.34, neck + 0.66, eave - 1.3, -0.22, -0.2, SAND, false);
    if (i % 3 === 1) hangCell(k.art, tiles(k), D, u, 4.5, 0.8, 0.8, 0.09);
  }
  box(k.lamp, D, -da + 0.3, da - 0.3, neck + 0.3, neck + 0.36, -0.28, -0.2, 0xffb45a, false);
  hip(w, D, -da + 0.3, da - 0.3, -5.7, -0.3, eave, 2, { over: 0.6, tile: TILE, trim: TRIM });
  solid(b, D, -da, da, -6, 0, H.main, eave + 1, true);
  yield* w.lay({ up: { glow: 0xffc084, night: 0.38, y: 0, reach: 14 }, night: 0.28 });
  yield 'santa fe front';
}

// ---- Stoney's patio

function* patio(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const P = W.patio;
  const C = frame((P.x0 + P.x1) / 2, (P.z0 + P.z1) / 2, Math.PI);
  const [a, c] = [(P.x1 - P.x0) / 2, (P.z1 - P.z0) / 2];
  deck(b, quad(P.x0, P.x1, P.z0, P.z1), 0.028, '#8c7f74', '#6f645b', 2);
  // black steel: posts, girders, laths across, strings of small lamps
  for (const u of [-a + 0.3, -a / 3, a / 3, a - 0.3]) for (const v of [-c + 0.4, 0, c - 0.4]) { const [x, z] = C.g(u, v); box(k.plain, C.at(u, v), -0.13, 0.13, 0, 3.7, -0.13, 0.13, BLACK, false); b.collider(x - 0.13, x + 0.13, z - 0.13, z + 0.13, 0, 3.7, true); }
  for (const v of [-c + 0.4, 0, c - 0.4]) box(k.plain, C, -a - 0.2, a + 0.2, 3.7, 4.05, v - 0.1, v + 0.1, BLACK);
  for (const u of [-a + 0.3, a - 0.3]) box(k.plain, C, u - 0.1, u + 0.1, 3.68, 4.02, -c, c, BLACK);
  for (let i = 0; i < 26; i++) { const u = -a + 0.5 + (i * (a * 2 - 1)) / 25; box(k.plain, C, u - 0.03, u + 0.03, 4.05, 4.2, -c - 0.2, c + 0.2, 0x332d29); }
  for (let s = 0; s < 4; s++) { const v = -c + 1.6 + s * ((c * 2 - 3.2) / 3); for (let i = 0; i < 15; i++) { const t = i / 14; k.lamp.box(...C.p(-a + 0.6 + t * (a * 2 - 1.2), 3.55 - Math.sin(((t * 3) % 1) * Math.PI) * 0.34, v), 0.09, 0.12, 0.09, 0, 0xffe2a0, false); } }
  solid(b, C, -a, a, -c, c, 3.7, 4.2, true);
  // a low kerb with a fence of upright bars; a way in at each end by the house
  const rail = (p: P2, q: P2): void => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const R = frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0]));
    box(lit, R, -len / 2, len / 2, 0, 0.42, -0.14, 0.14, CONCRETE);
    const n = Math.round(len / 0.3);
    for (let i = 0; i <= n; i++) { const u = -len / 2 + (i * len) / n; box(k.plain, R, u - 0.035, u + 0.035, 0.42, 1.95, -0.05, 0.05, BLACK, false); }
    solid(b, R, -len / 2, len / 2, -0.15, 0.15, 0, 1.95, true);
  };
  rail([P.x0, P.z0], [P.x1 - 7, P.z0]); rail([P.x0, P.z1 - 3.4], [P.x0, P.z0]); rail([P.x1, P.z0 + 2], [P.x1, P.z1 - 3.4]);
  // the gable of pale stone with the name, a slot with a fire in it
  const S = frame(P.x1 - 3.5, P.z0 - 0.2, Math.PI);
  const shape: P2[] = [[-3.5, 0], [3.5, 0], [3.5, 2.9], [0.7, 5.1], [-0.7, 5.1], [-3.5, 2.9]];
  plate(w.plain, S, shape, -0.5, 0x2a2522, 0.7);
  for (let i = 0; i < 30; i++) {
    const [y0, y1] = [i * 0.17, (i + 1) * 0.17];
    const m = y0 < 2.9 ? 3.5 : 3.5 - ((y0 - 2.9) / 2.2) * 2.8;
    const parts: P2[] = y0 > 1.19 && y0 < 2 ? [[-m, -1.9], [1.9, m]] : [[-m, m]];
    for (const [p, q] of parts) if (q - p > 0.3) ashlar(lit, S, p, q, y0, y1, 0, [0xcfc4b2, 0xb8ab98, 0xddd3c2, 0xa89a87, 0xc4b7a3], { h: 0.17, w: 0.5, seed: i * 3 });
  }
  box(k.plain, S, -1.9, 1.9, 1.19, 2.04, -0.5, -0.3, 0x1a1513, false);
  for (let i = 0; i < 9; i++) { const u = -1.5 + i * 0.37; k.lamp.tri(S.p(u - 0.13, 1.25, -0.2), S.p(u + 0.13, 1.25, -0.2), S.p(u + 0.03, 1.6 + (i % 3) * 0.12, -0.2), i % 2 ? 0xff8a2a : 0xffc04a); }
  for (const s of [-1, 1]) sheetOf(w.plain, S, s > 0 ? [0.7, 5.12, 0.1] : [-3.6, 2.85, 0.1], s > 0 ? [3.6, 2.85, 0.1] : [-0.7, 5.12, 0.1], s > 0 ? [3.6, 2.85, -1.3] : [-0.7, 5.12, -1.3], s > 0 ? [0.7, 5.12, -1.3] : [-3.6, 2.85, -1.3], 0x2a2522);
  w.plain.box(...S.p(0, 5.13, -0.6), 1.5, 0.06, 1.4, S.yaw, 0x2a2522);
  raised(k, S, words('Stoney’s', HAND_FONT, 3.9, 1.35), 0, 3.42, 0.02, 0.12, 0x37e0e6, 0x0f5a60);
  raised(k, S, words('NORTH FORTY', SANS_FONT, 3.2, 0.34), 0.1, 2.5, 0.02, 0.09, 0xff5a3c, 0x6a1c14);
  solid(b, S, -3.5, 3.5, -1.2, 0.05, 0, 5, true);
  // ---- the bar along the house wall: a counter of planks under a tin roof, tubs of ice, a barrel at each end
  const B = frame(-6457.4, P.z1 - 2.5, Math.PI);
  const long = 5.2;
  box(w.plain, B, -long, long, 0, 1.02, -0.25, 0.25, 0x6a4a30, false); for (let i = 0; i < 20; i++) box(w.plain, B, -long + 0.06 + i * 0.52, -long + 0.5 + i * 0.52, 0.08, 0.98, 0.25, 0.28, i % 3 ? 0x7a5636 : 0x8a6644, false);
  box(k.plain, B, -long - 0.15, long + 0.15, 1.02, 1.12, -0.4, 0.5, 0x4a3222); solid(b, B, -long - 0.15, long + 0.15, -0.4, 0.5, 0, 1.12, true);
  hangCell(k.art, once(k, 'backbar', 300, 74, (g, x, y, night) => { fill(g, night ? '#d88a3c' : '#6a4c30', 0, 0, x, y); for (let i = 0; i < 54; i++) fill(g, ['#8a3a1c', '#c8862e', '#3f6a4a', '#e8dcc0', '#a8502a'][(i * 7) % 5], 5 + (i % 27) * 10.9, 8 + Math.floor(i / 27) * 27, 5, 18); for (const s of [26, 53]) fill(g, '#3a2616', 0, s, x, 4); fill(g, '#2c1c12', 0, y * 0.8, x, y * 0.2); }), B, 0, 1, long * 2 - 0.6, 1.9, -2.02);
  box(w.plain, B, -long - 0.3, long + 0.3, 3, 3.1, -2.2, 0.9, 0x8a8f90); for (let i = 0; i < 22; i++) box(w.plain, B, -long - 0.3 + i * 0.5, -long - 0.16 + i * 0.5, 3.1, 3.14, -2.2, 0.9, 0x74797a, false);
  for (const s of [-1, 1]) { const [x, z] = B.g(s * (long + 1), 0.1); w.plain.post(x, z, 0.3, 0, 0.5, 0x6a4a30, 12, 0.36); w.plain.post(x, z, 0.36, 0.5, 1, 0x6a4a30, 12, 0.3); for (const y of [0.16, 0.5, 0.8]) k.metal.post(x, z, 0.37, y, y + 0.05, IRON, 12); b.collider(x - 0.34, x + 0.34, z - 0.34, z + 0.34, 0, 1, true); }
  for (const u of [-3.4, 0, 3.4]) { const [x, z] = B.g(u, 0.1); k.metal.post(x, z, 0.2, 2.5, 2.7, IRON, 10, 0.05); k.lamp.post(x, z, 0.1, 2.42, 2.5, WARM, 8); k.metal.post(x, z, 0.015, 2.7, 3, IRON, 4); }
  for (let i = 0; i < 7; i++) { const [x, z] = B.g(-4.5 + i * 1.5, 1.15); k.metal.post(x, z, 0.05, 0, 0.72, IRON, 6); k.plain.post(x, z, 0.21, 0.72, 0.8, 0x7a3a24, 12); b.seat({ kind: 'stool', x, y: 0, z, h: 0.8, yaw: B.yaw + Math.PI, furniture: true, reach: 1.4 }); }
  const [t0, t1] = [B.g(-long + 0.8, 1.9), B.g(long - 0.8, 1.9)];
  b.shopSpots.push({ kind: 'bar', catalog: 'santafe-stoneys', position: b.toWorld(t0[0], 0, t0[1]), end: b.toWorld(t1[0], 0, t1[1]), radius: 1.8, label: 'Stoney’s North Forty patio (Santa Fe Station)', hint: 'a cold one, a brisket bun, a hat for a head with ears' });
  // picnic tables, a wagon wheel on the wall
  for (const [x, z] of [[-6463.4, -15073.6], [-6458, -15073.6], [-6452.2, -15072.4], [-6463.4, -15069.6], [-6451.4, -15068.4]] as const) {
    const T = frame(x, z, 0);
    box(w.plain, T, -1.1, 1.1, 0.7, 0.77, -0.4, 0.4, 0x8a6644); for (const s of [-1, 1]) { box(w.plain, T, s * 0.8 - 0.05, s * 0.8 + 0.05, 0, 0.7, -0.5, 0.5, 0x5a4028, false); box(w.plain, T, -1.1, 1.1, 0.42, 0.48, s * 0.72 - 0.15, s * 0.72 + 0.15, 0x8a6644); }
    solid(b, T, -1.1, 1.1, -0.4, 0.4, 0, 0.77, false);
    for (const s of [-1, 1]) b.seat({ kind: 'bench', x: T.x, y: 0, z: T.z + s * 0.72, h: 0.48, yaw: s > 0 ? Math.PI : 0, furniture: true, reach: 1.5 });
  }
  standers(b, 'santa-fe-stoneys', [{ x: B.g(-1.4, -0.9)[0], y: 0, z: B.g(-1.4, -0.9)[1], yaw: B.yaw, pose: 'talk' }, { x: C.g(-3.2, 2.4)[0], y: 0, z: C.g(-3.2, 2.4)[1], yaw: 1, pose: 'talk' }, { x: C.g(-4, 1.7)[0], y: 0, z: C.g(-4, 1.7)[1], yaw: -2, pose: 'talk' }]);
  b.light(0xffc888, 8, 17, ...C.p(0, 3.2, 1), 0);
  yield* w.lay({ up: { glow: 0xffc488, night: 0.44, y: 0, reach: 6 }, night: 0.34 });
  yield 'santa fe patio';
}

// ---- the rest of the house

function* house(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const P = W.porch;
  // (the outline with the porch cut out of it)
  const ring = near([...W.house.slice(0, 4), [P.x0, -15061.4], [P.x0, P.back], [P.x1, P.back], [P.x1, -15061.6], ...W.house.slice(4)], O);
  footprintColliders(b, ring, 0, H.main);
  w.plain.flat(near(W.house, O), H.main - 0.02, true, ROOF);
  const all = sides(near(W.house, O));
  const hotelSide = (i: number): boolean => i >= 13 && i <= 15;
  for (const [i, { F, l }] of all.entries()) {
    const a = l / 2;
    if ((i >= 1 && i <= 3) || hotelSide(i)) continue;
    if (i === 0) { plain(w, F, a - 7.4, a, H.main); wall(lit, F, -a, 0, a - 7.4, 0, H.main - 1, H.main, STUCCO); continue; }
    if (i === 4) continue;
    plain(w, F, -a, a, H.main, { lamps: i === 5 || i === 25, belt: i < 17 || i > 23 });
  }
  yield 'santa fe walls';
  // ---- the restaurants' side: windows under awnings of blue-green canvas, their names
  {
    const { F, l } = all[4];
    const a = l / 2;
    plain(w, F, -a, a, H.main, { bays: 8.4, belt: false });
    for (let i = 0; i < 6; i++) {
      const u = -a + (i + 0.5) * (l / 6);
      const h: Hole = { u, w: 3.4, y0: 1.1, y1: 3.4 };
      hangCell(k.art, once(k, `table${i % 2}`, 130, 88, (g, x, y, dark) => {
        const s = g.createLinearGradient(0, 0, 0, y); s.addColorStop(0, dark ? '#ffb75e' : '#58646a'); s.addColorStop(1, dark ? '#7a3420' : '#2a2d2f'); g.fillStyle = s; g.fillRect(0, 0, x, y);
        for (let j = 0; j < 3; j++) { const c = x * (0.2 + j * 0.3); fill(g, dark ? '#fff2d4' : '#8f8a80', c - 12, y * 0.72, 24, 5); fill(g, dark ? '#4a2018' : '#1c1c1c', c - 2, y * 0.77, 4, y * 0.2); fill(g, dark ? '#ffe9b0' : '#98938a', c - 2, y * 0.6, 4, y * 0.12); if ((i + j) % 2) { g.fillStyle = dark ? '#3a1a14' : '#202020'; g.beginPath(); g.arc(c + 17, y * 0.55, 6, 0, 7); g.fill(); g.fillRect(c + 10, y * 0.6, 14, y * 0.3); } }
        for (let j = 1; j < 3; j++) fill(g, '#2c211b', (x * j) / 3 - 2, 0, 4, y); g.strokeStyle = '#2c211b'; g.lineWidth = 6; g.strokeRect(3, 3, x - 6, y - 6);
      }), F, u, h.y0, h.w, h.y1 - h.y0, 0.05);
      surround(lit, F, h, 0.22, 0, 0.16, TRIM, 0.3);
      for (const [c, d] of [[0x1f8f92, 0], [0x17686c, 0.03]] as const) { const [p, q]: [P3, P3] = [[u - 2.05, 3.5 - d, 1.25], [u + 2.05, 3.5 - d, 1.25]]; if (d) sheetOf(w.plain, F, q, p, [u - 2.05, 4.5 - d, 0.08], [u + 2.05, 4.5 - d, 0.08], c); else sheetOf(w.plain, F, p, q, [u + 2.05, 4.5, 0.08], [u - 2.05, 4.5, 0.08], c); }
      box(w.plain, F, u - 2.05, u + 2.05, 3.24, 3.5, 1.21, 1.25, 0x1f8f92);
      gooseneck(k, F, u, 4.9, 0.18);
    }
    letters(k, F, 'THE CHARCOAL ROOM', 12.6, 6.6, 0.08, 10.4, 0.86, 0xffe2b0, 0x5a1c14, 0.16);
    letters(k, F, 'LETICIA’S', -11, 6.6, 0.08, 6.6, 1, 0xffb24a, 0x7a2c14, 0.16);
    board(k, F, 'BOTH KITCHENS: IN UNDER THE BIG SUN, THEN FOLLOW YOUR NOSE', 2, 5.4, 0.1, 6, 0.34);
  }
  // ---- clay hats: the little ones along the freeway side, the two by the west door, the ring round the block behind it
  for (const [x0, x1, z0, z1, e] of [[-6600.6, -6593.4, -15114.6, -15107.2, 13.6], [-6600.4, -6594, -15075, -15067, 11.4], [-6600.4, -6594, -15059, -15043, 11.4], [-6571, -6559.6, -15005, -14994.6, 12.4], [-6546.4, -6535, -14992.6, -14983.6, 12.6]] as const) {
    const M = frame((x0 + x1) / 2, (z0 + z1) / 2);
    const [a, c] = [(x1 - x0) / 2, (z1 - z0) / 2];
    for (let q = 0; q < 4; q++) { const [m, v] = q % 2 ? [c, a] : [a, c]; const S = M.turn(0, 0, q); wall(lit, S, -m, v, m, v, 0, e - 0.9, STUCCO); box(lit, S, -m, m, 0, 0.8, v, v + 0.1, BROWN, false); for (const u of m > 5 ? [-m / 2, m / 2] : [0]) box(lit, S, u - m * (m > 5 ? 0.3 : 0.6), u + m * (m > 5 ? 0.3 : 0.6), 5.4, e - 2, v, v + 0.07, SAND, false); }
    hip(w, M, -a, a, -c, c, e, 1.9, { over: 0.7, tile: TILE, trim: TRIM, lamp: WARM });
    solid(b, M, -a, a, -c, c, 0, e + 1, true);
  }
  {
    const A = W.rings[1];
    const M = frame((A.x0 + A.x1) / 2, (A.z0 + A.z1) / 2);
    const [a, c] = [(A.x1 - A.x0) / 2, (A.z1 - A.z0) / 2];
    for (let q = 0; q < 4; q++) { const [m, v] = q % 2 ? [c, a] : [a, c]; wall(lit, M.turn(0, 0, q), -m, v, m, v, H.main - 0.1, A.eave - 0.9, STUCCO); }
    hip(w, M, -a, a, -c, c, A.eave, A.rise, { over: 0.8, tile: TILE, trim: TRIM, flat: A.flat });
    solid(b, M, -a, a, -c, c, H.main, A.eave + 1, true);
  }
  // ---- the west door: a court under the small tower, the lanes' name over it
  {
    const F = all[27].F;
    hangCell(k.art, once(k, 'westdoor', 150, 84, (g, x, y, dark) => { fill(g, '#1c1917', 0, 0, x, y); for (let i = 0; i < 4; i++) { const s = g.createLinearGradient(0, 0, 0, y); s.addColorStop(0, dark ? '#c86ae0' : '#454d54'); s.addColorStop(1, dark ? '#4a2470' : '#202428'); g.fillStyle = s; g.fillRect((i * x) / 4 + 3, 3, x / 4 - 6, y - 6); } type(g, 'ROUND THE FRONT. THE PINS WILL WAIT.', x / 2, y * 0.46, x * 0.9, y * 0.12, { color: '#ffe6b0' }); }), F, 0, 0.03, 5.4, 3, 0.07);
    letters(k, all[26].F, 'SANTA FE LANES', 0, 6.9, 0.1, 13, 1.3, 0xe65ad8, 0x4a1a5a, 0.18);
    const [x, z] = F.g(0, 3);
    b.light(0xffb060, 5, 12, x, 3.4, z, 0);
  }
  // machines on the roof
  const T = W.hotel.tower;
  plantRoom(w.plain, near(W.house, O), H.main, 46, 11, (x, z) => { const [p, q] = [x + O.x, z + O.z]; return !(p > -6440 && q > T.z0 - 6) && W.rings.every((r) => p < r.x0 - 2 || p > r.x1 + 2 || q < r.z0 - 2 || q > r.z1 + 2) && !(p > -6484 && p < -6470 && q < -15048) && q > -15078; });
  yield* w.lay({ up: { glow: 0xffc084, night: 0.34, y: 0, reach: 9 }, night: 0.26 });
  yield 'santa fe house';
}

// ---- the hotel

function* hotel(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const T = W.hotel;
  const ring = near(T.ring, O);
  footprintColliders(b, ring, 0, T.eave);
  const all = sides(ring);
  // the two long sides are 1 (the south end is between them) and the one that looks at the pool
  for (const { F, l } of all) {
    const a = l / 2;
    wall(lit, F, -a, 0, a, 0, 0, T.eave, PALE);
    const long = l > 40;
    const n = long ? T.bays : 5;
    const s = l / n;
    const roofed = (u: number): boolean => { const [x, z] = F.g(u, 2); const [p, q] = [x + O.x, z + O.z]; return inside(p, q, W.house); };
    for (let i = 0; i < n; i++) {
      const u = -a + (i + 0.5) * s;
      // the darker coat runs up the wall in steps, like the houses of a pueblo: highest at the ends
      const steps = long ? Math.max(0, Math.min(T.floors, Math.floor((Math.abs(i - (n - 1) / 2) - 2) / 2.6))) : 1 + Math.abs(i - 2);
      const over = roofed(u);
      const foot = over ? H.main - 0.2 : 0;
      const y = T.foot + steps * T.pitch;
      if (y > foot) box(lit, F, u - s / 2, u + s / 2, foot, steps === T.floors ? T.eave - 0.8 : y, 0, 0.14, HOTEL, false);
      for (let r = 0; r < T.floors; r++) {
        const at = T.foot + 0.75 + r * T.pitch;
        if (over && at < H.main + 0.3) continue;
        const v = r < steps ? 0.14 : 0;
        if (long || i === 2) { hangCell(k.art, pane(k, i * 3 + r * 7), F, u + 0.25, at, 1.5, 1.38, v + 0.03); box(w.plain, F, u - 0.56, u - 0.5, at - 1, at + 1.5, v, v + 0.03, shade(HOTEL, 0.6), false); box(lit, F, u - 0.56, u + 1.1, at - 0.1, at, v, v + 0.1, HOTEL, false); }
      }
      if (over) continue;
      // the tall ground floor: brown panels between piers, a square of glazed tiles over each
      box(w.plain, F, u - s * 0.33, u + s * 0.33, 0.1, 3.1, 0.14, 0.17, 0x8a6344, false);
      box(lit, F, u - s / 2, u - s * 0.33, 0, 3.3, 0.14, 0.32, HOTEL, false); box(lit, F, u + s * 0.33, u + s / 2, 0, 3.3, 0.14, 0.32, HOTEL, false); box(lit, F, u - s / 2, u + s / 2, 3.1, 3.42, 0.14, 0.34, HOTEL);
      hangCell(k.art, tiles(k), F, u, 3.9, 0.72, 0.72, 0.18);
    }
    box(lit, F, -a, a, T.foot - 0.12, T.foot + 0.06, 0, 0.26, HOTEL);
  }
  yield 'santa fe rooms';
  // the roof: a slope of tiles on all four sides round a white well
  const M = frame(-6422.9, (T.ring[0][1] + T.ring[1][1]) / 2);
  const half = (T.ring[1][1] - T.ring[0][1]) / 2;
  hip(w, M, -10.3, 10.5, -half, half, T.eave, T.rise, { over: 0.9, tile: TILE, trim: TRIM, flat: 0.42 });
  // the small gabled tower at its north end, over the casino
  const B = T.tower;
  const N = frame((B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2);
  const [a, c] = [(B.x1 - B.x0) / 2, (B.z1 - B.z0) / 2];
  for (let q = 0; q < 4; q++) { const [m, v] = q % 2 ? [c, a] : [a, c]; const S = N.turn(0, 0, q); wall(lit, S, -m, v, m, v, H.main - 0.2, B.top - 0.8, HOTEL); for (const u of [-m / 2, m / 2]) box(lit, S, u - m * 0.36, u + m * 0.36, 11.2, B.top - 2.6, v, v + 0.08, PALE, false); }
  hip(w, N, -a, a, -c, c, B.top, 2.2, { over: 0.7, tile: TILE, trim: TRIM, lamp: WARM });
  solid(b, N, -a, a, -c, c, H.main, B.top + 1.4, true);
  yield* w.lay({ up: { glow: 0xffc070, night: 0.42, y: 0, reach: 13 }, night: 0.28 });
  yield 'santa fe hotel';
}

// ---- the garages and the cinema

function* west(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const north = near(W.north, O);
  const pillars = (x0: number, x1: number, z0: number, z1: number): P2[] => [0.2, 0.5, 0.8].flatMap((s) => [0.14, 0.38, 0.62, 0.86].map((t): P2 => [x0 + (x1 - x0) * s - O.x, z0 + (z1 - z0) * t - O.z]));
  garage(w, { ring: north, decks: H.northDecks, pitch: H.pitch, wall: CONCRETE, edge: TRIM, shut: (x, z) => z + O.z > -15109 && x + O.x < -6500, masts: pillars(-6592, -6497, -15286, -15108) });
  shaft(w, frame(-6499, -15113, 0), 2.6, 3.4, 17, CONCRETE, TRIM);
  shaft(w, frame(-6586, -15262, 0), 3.4, 2.8, 16.4, CONCRETE, TRIM);
  const up = near([[-6471, -15134], [-6475, -15141], [-6479.4, -15149.6], [-6483.2, -15159], [-6486.4, -15169], [-6488.6, -15179], [-6489.8, -15189], [-6490.4, -15199], [-6490.6, -15209], [-6490.6, -15215]], O);
  ramp(w, up, 6.2, H.pitch * 2, CONCRETE, TRIM);
  {
    // where it meets the second deck, and the arm across its foot
    const Q = frame(-6493.4, -15213.6, 0);
    box(lit, Q, -3.6, 3, H.pitch * 2 - 0.5, H.pitch * 2, -3.2, 1.6, CONCRETE); box(lit, Q, -3.6, 6, H.pitch * 2, H.pitch * 2 + 1, -3.5, -3.2, CONCRETE); box(lit, Q, 5.7, 6, 0, H.pitch * 2 + 1, -3.5, 0, CONCRETE);
    const G = frame(-6470.3, -15132.7, Math.atan2(0.5, 0.87));
    for (const s of [-1, 1]) { box(k.plain, G, s * 3.3 - 0.2, s * 3.3 + 0.2, 0, 1.1, -0.2, 0.2, 0xe0b040, false); }
    box(k.plain, G, -3.2, 3.2, 0.92, 1.04, -0.05, 0.05, 0xf0ece0); for (let i = 0; i < 6; i++) box(k.plain, G, -2.9 + i * 1.1, -2.4 + i * 1.1, 0.915, 1.045, -0.056, 0.056, 0xc8322c, false);
    board(k, G, 'RAMP FULL\nSTEEP, TOO', 0, 1.14, 0.06, 2.4, 0.8, '#f4f0e4', '#8c1620');
    solid(b, G, -3.5, 3.5, -0.3, 0.3, 0, 2.4, true);
  }
  for (const F of [frame(-6496.2, -15140, Math.PI / 2)]) { box(lit, F, -6, 6, 9.6, 11.6, 0.3, 0.5, TRIM); letters(k, F, 'PARKING', 0, 10.6, 0.5, 9, 1.3, 0xffe2b0, MAROON, 0.14); }
  yield* w.lay({ up: { glow: 0xffc27a, night: 0.3, y: 0, reach: 12 }, night: 0.22 });
  yield 'santa fe north garage';
  const east = near(W.east, O);
  garage(w, { ring: east, decks: H.eastDecks, pitch: H.pitch, wall: CONCRETE, edge: TRIM, masts: pillars(-6390, -6266, -14972, -14860), out: (x, z) => { const [p, q] = [x + O.x, z + O.z]; return p > -6383 && p < -6348 && q > -14900 && q < -14882; } });
  {
    // the well of its ramp, the lift by the hotel, the covered way from it to the casino's side
    const Q = frame(-6365.4, -14891, 0);
    const y = H.eastDecks * H.pitch;
    for (const [p, q, r, s] of [[-14.6, 14.6, -5.6, -5.3], [-14.6, 14.6, 5.3, 5.6], [14.3, 14.6, -5.6, 5.6]] as const) box(lit, Q, p, q, y, y + 1.05, r, s, CONCRETE, false);
    sheetOf(w.plain, Q, [-14.3, y + 0.03, 5.3], [14.3, y + 0.03, 5.3], [14.3, y + 0.03, -5.3], [-14.3, y + 0.03, -5.3], 0x35322f);
    shaft(w, frame(-6387.4, -14940.6, 0), 3, 4.4, 14, CONCRETE, TRIM);
    const E = frame(-6274, -14915, Math.PI / 2);
    box(lit, E.at(0, 8.45), -6, 6, 6.8, 8.6, 0, 0.3, TRIM); letters(k, E.at(0, 8.45), 'PARKING', 0, 7.7, 0.3, 8, 1.2, 0xffe2b0, MAROON, 0.14);
  }
  yield* w.lay({ up: { glow: 0xffc27a, night: 0.3, y: 0, reach: 12 }, night: 0.22 });
  yield 'santa fe east garage';
  // ---- the cinema: stucco with a band of maroon, posters, its name on the corner to the freeway
  const hall = near(W.cinema, O);
  footprintColliders(b, hall, 0, H.cinema);
  w.plain.flat(hall, H.cinema - 0.4, true, ROOF);
  for (const [i, { F, l }] of sides(hall).entries()) {
    const a = l / 2;
    wall(lit, F, -a, 0, a, 0, 0, H.cinema, i % 2 ? SAND : STUCCO);
    if (l < 1) continue;
    box(lit, F, -a, a, 0, 0.9, 0, 0.12, BROWN, false); box(lit, F, -a, a, 5.6, 6.5, 0, 0.06, MAROON, false); box(lit, F, -a, a, 5.3, 5.6, 0, 0.16, TRIM);
    roll(lit, F, -a, a, H.cinema - 1, 0.24, 0, TRIM); box(lit, F, -a, a, H.cinema - 0.3, H.cinema + 0.1, -0.3, 0.2, TRIM);
    if (l < 9) continue;
    const south = F.z + O.z > -14822 || F.x + O.x < -6579;
    const n = Math.max(1, Math.round(l / 7));
    for (let j = 0; j <= n; j++) { const u = -a + (j * l) / n; box(lit, F, Math.max(-a, u - 0.4), Math.min(a, u + 0.4), 0.9, H.cinema - 1.3, 0, 0.18, STUCCO, false); }
    if (south) for (let j = 0; j < n; j++) { const u = -a + ((j + 0.5) * l) / n; hangCell(k.art, poster(k, i + j), F, u, 1.5, 1.95, 2.9, 0.08); box(k.lamp, F, u - 0.8, u + 0.8, 4.52, 4.6, 0.16, 0.26, WARM, false); }
  }
  {
    const F = sides(hall)[30].F; // (the short side by the freeway)
    bowed(lit, F, -8.6, 8.6, [], (u) => H.cinema + 2.4 - (u / 8.6) ** 2 * 1.6, 0.5, 0.9, STUCCO, STUCCO, [-7, -5, -3, -1, 1, 3, 5, 7], 7);
    letters(k, F, 'CENTURY 16', 0, 10.2, 0.52, 11.4, 1.7, 0xff5a3c, MAROON, 0.24, SANS_FONT);
    board(k, F, 'ALL SIXTEEN DOORS SHUT TILL THE POPCORN IS DONE', 0, 4.66, 0.2, 7, 0.44);
  }
  plantRoom(w.plain, hall, H.cinema - 0.4, 16, 5);
  yield* w.lay({ up: { glow: 0xffc27e, night: 0.36, y: 0, reach: 10 }, night: 0.26 });
  yield 'santa fe cinema';
}

// ---- the signs

function* signs(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const S = W.sign;
  const a = S.half;
  const d = S.deep;
  const white = (rows: readonly (readonly [string, number, string])[]): Paint => (g, x, y, dark) => {
    fill(g, '#2c1016', 0, 0, x, y); fill(g, dark ? '#fff8ea' : '#e9e6de', 5, 5, x - 10, y - 10);
    for (let i = 1; i < 14; i++) fill(g, 'rgba(90,84,76,0.35)', 5, (i * y) / 14, x - 10, 1);
    const sum = rows.reduce((s, r) => s + r[1], 0);
    let at = 0;
    for (const [t, h, c] of rows) { type(g, t, x / 2, y * 0.03 + (y * 0.94 * (at + h / 2)) / sum, x * 0.88, ((y * 0.94 * h) / sum) * 0.78, { font: NARROW, color: c }); at += h; }
  };
  const NARROW = "bold 100px 'Arial Narrow', Arial, sans-serif";
  const [RED, INK] = ['#b3141f', '#23201f'];
  const big = k.art.cell(300, 250, white([['NEW MEMBERS', 2, RED], ['RECEIVE UP TO', 1.5, INK], ['9 LIVES', 2.6, RED], ['IN FREE PLAY', 1.6, INK], ['NO REFILLS', 1.1, INK]]));
  const low = k.art.cell(300, 104, white([['4949 LOUNGE', 1.4, RED], ['ROUND BAR, NO CORNERS', 1, INK], ['ALL NIGHT  |  NO COVER', 1, INK]]));
  const name = k.art.cell(460, 84, (g, x, y, dark) => {
    for (const [m, c] of [[0, dark ? '#ffb84a' : '#c8953a'], [3, dark ? '#8c1430' : '#6e1830']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(m * 1.4, y * 0.12 + m); g.lineTo(y * 0.14, m); g.lineTo(x - y * 0.14, m); g.lineTo(x - m * 1.4, y * 0.12 + m); g.lineTo(x - m * 1.4, y * 0.88 - m); g.lineTo(x - y * 0.14, y - m); g.lineTo(y * 0.14, y - m); g.lineTo(m * 1.4, y * 0.88 - m); g.closePath(); g.fill(); }
    g.save(); g.translate(x * 0.035, y * 0.18); g.fillStyle = dark ? '#ffe49a' : '#ecd69a'; wordsPen('SANTA FE STATION', ROMAN_FONT)(g as Ctx, x * 0.93, y * 0.64); g.restore();
  });
  const under = k.art.cell(300, 44, (g, x, y, dark) => { fill(g, dark ? '#ffb84a' : '#c8953a', 0, 0, x, y); fill(g, dark ? '#8c1430' : '#6e1830', 3, 0, x - 6, y - 3); g.save(); g.translate(x * 0.1, y * 0.2); g.fillStyle = dark ? '#ffe49a' : '#ecd69a'; wordsPen('HOTEL  •  CASINO', ROMAN_FONT)(g as Ctx, x * 0.8, y * 0.58); g.restore(); });
  const feather = k.art.cell(60, 150, (g, x, y, dark) => {
    const shape = (m: number): void => { g.beginPath(); g.moveTo(x * 0.34 + m * 0.4, y); g.quadraticCurveTo(m * 0.6, y * 0.42, x / 2, m * 1.6); g.quadraticCurveTo(x - m * 0.6, y * 0.42, x * 0.66 - m * 0.4, y); g.closePath(); g.fill(); };
    for (const [m, c] of [[0, dark ? '#ffcf6a' : '#d9b25a'], [4, dark ? '#c4203c' : '#8a2038'], [13, dark ? '#ffdf9a' : '#e6cf9a'], [20, dark ? '#a31830' : '#74182c']] as const) { g.fillStyle = c; shape(m); }
    fill(g, dark ? '#ffcf6a' : '#d9b25a', x / 2 - 1, y * 0.14, 2, y * 0.86);
  });
  for (const P of W.signs) {
    const F = frame(P.x, P.z, yawOf(P.out));
    for (const s of [-1, 1]) {
      const X = F.at(s * (a - 1.1), 0);
      box(lit, X, -0.95, 0.95, 0, 3.4, -0.95, 0.95, MAROON, false); for (const [y, o] of [[0, 1.1], [2.5, 1.02], [3.1, 1.12]] as const) box(lit, X, -o, o, y, y + 0.3, -o, o, MAROON);
      lit.post(X.x, X.z, 0.55, 3.4, S.legs, MAROON, 14);
      solid(b, X, -1.05, 1.05, -1.05, 1.05, 0, S.legs, true);
    }
    box(lit, F, -a - 0.25, a + 0.25, S.legs - 0.3, S.board + 0.2, -d, d, MAROON);
    box(lit, F, -a + 0.3, a - 0.3, S.board + 0.2, S.board + 1.2, -d - 0.1, d + 0.1, MAROON); box(lit, F, -5.9, 5.9, S.board + 1.2, S.name, -d - 0.35, d + 0.35, MAROON);
    solid(b, F, -5.9, 5.9, -d - 0.3, d + 0.3, S.legs - 0.3, S.top, true);
    for (const q of [0, 2]) {
      const X = F.turn(0, 0, q);
      hangCell(k.art, low, X, 0, S.legs + 0.1, a * 2 - 0.1, 2.7, d + 0.04);
      hangCell(k.art, big, X, 0, S.legs + 3.1, a * 2 - 0.1, S.board - S.legs - 3.1, d + 0.04);
      hangCell(k.art, under, X, 0, S.board + 0.15, 7.6, 1.05, d + 0.14);
      hangCell(k.art, name, X, 0, S.board + 1.15, 11.9, S.name - S.board - 1.1, d + 0.39);
      // the fan of feathers
      for (let i = 0; i < 13; i++) {
        const t = ((i - 6) / 6) * 1.4;
        const at = (r: number, e: number): P3 => X.p(Math.sin(t) * r * 1.36 + Math.cos(t) * e, S.name - 0.6 + Math.cos(t) * r * 0.98 - Math.sin(t) * e, 0.12 + (i % 2) * 0.05);
        k.art.quad(feather, at(3.5, -0.62), at(3.5, 0.62), at(0.9, 0.42), at(0.9, -0.42));
      }
      k.lamp.fan([X.p(0, S.name, 0.24), ...Array.from({ length: 11 }, (_, i): P3 => { const t = Math.PI * (1 - i / 10); return X.p(-Math.cos(t) * -1.9, S.name - 0.05 + Math.sin(t) * 1.25, 0.24); }).reverse()], Array.from({ length: 12 }, (): P2 => [0, 0]), 0xffb23a);
    }
  }
  yield* w.lay({ up: { glow: 0xff8a6a, night: 0.34, y: 0, reach: 30 }, night: 0.3 });
  yield 'santa fe signs';
}

// ---- the pool, the canopy in the garden

function* yard(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const Y = W.yard;
  const fence = (p: P2, q: P2): void => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const F = frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0]));
    box(lit, F, -l / 2, l / 2, 0, 1.9, -0.14, 0.14, HOTEL); box(lit, F, -l / 2, l / 2, 1.9, 2.04, -0.22, 0.22, TRIM);
    const n = Math.max(1, Math.round(l / 6));
    for (let j = 0; j <= n; j++) box(lit, F, -l / 2 + (j * l) / n - 0.25, -l / 2 + (j * l) / n + 0.25, 0, 2.3, -0.25, 0.25, PALE, false);
    solid(b, F, -l / 2, l / 2, -0.2, 0.2, 0, 2.1, true);
  };
  // open on the south side, by the hotel's corner
  fence([Y.x0, Y.z0], [Y.x0, Y.z1 - 5]); fence([Y.x0, Y.z1 - 5], [Y.x0 + 5, Y.z1]); fence([Y.x0 + 5, Y.z1], [Y.x1 - 5.4, Y.z1]);
  fence([Y.x0, Y.z0], [Y.x1 - 0.2, Y.z0]);
  {
    const G = frame(Y.x1 - 3, Y.z1, 0);
    box(lit, G, -2.6, -2.2, 0, 3.1, -0.25, 0.25, PALE, false); box(lit, G, 2.2, 2.6, 0, 3.1, -0.25, 0.25, PALE, false); box(lit, G, -2.7, 2.7, 2.9, 3.3, -0.3, 0.3, TRIM);
    board(k, G, 'POOL\nNO RUNNING. STALKING IS FINE.', 0, 2.94, 0.32, 3, 0.66);
    for (const s of [-1, 1]) solid(b, G, s * 2.4 - 0.2, s * 2.4 + 0.2, -0.25, 0.25, 0, 3.1, true);
  }
  deck(b, near(Y.deck, O), 0.03, '#d6c3a0', '#bda67f', 1.6, UNDER_WATER);
  deck(b, quad(Y.x1 - 5.2, Y.x1 - 0.6, Y.z1 - 5.6, Y.z1 + 1.4), 0.022, '#d6c3a0', '#bda67f', 1.6);
  pool(b, 'Santa Fe Station pool', [near(Y.pool, O)], { rim: 0xa88a66 });
  const stones: readonly (readonly [number, number, number])[] = [[-6455.2, -14849.4, 1.1], [-6455.6, -14851.8, 1.4], [-6455, -14855, 1.2], [-6453.4, -14858, 1], [-6452.2, -14861, 0.9], [-6441.6, -14849.6, 0.8]];
  for (const [i, [x, z, r]] of stones.entries()) { boulder(w.plain, x - O.x, z - O.z, r, i * 1.3, [0xb08a62, 0xa57f58, 0xbd9870][i % 3]); b.collider(x - O.x - r * 0.7, x - O.x + r * 0.7, z - O.z - r * 0.62, z - O.z + r * 0.62, 0, r * 0.74, true); }
  // ---- the low house with the brown roof, a counter on the side to the water
  const B = frame(Y.bar.x, Y.bar.z, 0);
  const [a, c] = [Y.bar.w / 2, Y.bar.d / 2];
  box(lit, B, -a, a, 0, 2.9, -c, -c + 0.3, HOTEL, false); for (const s of [-1, 1]) { box(lit, B, s > 0 ? a - 0.3 : -a, s > 0 ? a : -a + 0.3, 0, 2.9, -c, c - 2.4, HOTEL, false); solid(b, B, s > 0 ? a - 0.3 : -a, s > 0 ? a : -a + 0.3, -c, c - 2.4, 0, 2.9, true); }
  solid(b, B, -a, a, -c, -c + 0.3, 0, 2.9, true);
  for (const u of [-a + 0.3, -2.4, 2.4, a - 0.3]) { const [x, z] = B.g(u, c - 0.3); box(w.plain, B.at(u, c - 0.3), -0.14, 0.14, 0, 2.9, -0.14, 0.14, 0x5a4030, false); b.collider(x - 0.14, x + 0.14, z - 0.14, z + 0.14, 0, 2.9, true); }
  { const e = 0.7; sheetOf(w.roof, B, [-a - e, 2.9, c + e], [a + e, 2.9, c + e], [a + e, 4.1, 0], [-a - e, 4.1, 0], 0x7a5a48); sheetOf(w.roof, B, [a + e, 2.9, -c - e], [-a - e, 2.9, -c - e], [-a - e, 4.1, 0], [a + e, 4.1, 0], 0x7a5a48); w.plain.flat([B.g(-a - e, -c - e), B.g(a + e, -c - e), B.g(a + e, c + e), B.g(-a - e, c + e)], 2.88, false, 0x6a4c38); box(w.plain, B, -a - e, a + e, 2.78, 2.95, c + e - 0.1, c + e, BROWN); for (const s of [-1, 1]) plate(lit, B.at(s * (a + 0.2), 0, (s * Math.PI) / 2), [[-c - 0.4, 2.9], [c + 0.4, 2.9], [0, 4.02]], 0, HOTEL); }
  solid(b, B, -a, a, -c, c, 2.9, 4, true);
  hangCell(k.art, once(k, 'poolbar', 280, 74, (g, x, y, dark) => { fill(g, dark ? '#f0b45c' : '#a88058', 0, 0, x, y); for (let i = 0; i < 48; i++) fill(g, ['#1f8f92', '#c8502a', '#f0e4c8', '#e2a03a', '#5a8a4a'][(i * 7) % 5], 6 + (i % 24) * 11.2, 9 + Math.floor(i / 24) * 25, 5, 16); for (const s of [25, 50]) fill(g, '#5a3c20', 0, s, x, 4); fill(g, '#3a2818', 0, y * 0.82, x, y * 0.18); }), B, 0, 1, 9, 1.6, -c + 0.34);
  box(w.plain, B, -4.6, 4.6, 0, 1.05, 0.2, 0.7, EMBER, false); box(k.plain, B, -4.8, 4.8, 1.05, 1.13, 0.1, 1.1, TRIM); solid(b, B, -4.8, 4.8, 0.1, 1.1, 0, 1.13, true);
  for (let i = 0; i < 6; i++) { const [x, z] = B.g(-3.8 + i * 1.52, 1.7); k.metal.post(x, z, 0.05, 0, 0.72, IRON, 6); k.plain.post(x, z, 0.21, 0.72, 0.8, 0x1f8f92, 10); b.seat({ kind: 'stool', x, y: 0, z, h: 0.8, yaw: B.yaw + Math.PI, furniture: true, reach: 1.4 }); }
  for (const u of [-3, 0, 3]) { const [x, z] = B.g(u, 0.5); k.metal.post(x, z, 0.02, 2.5, 2.9, IRON, 4); k.lamp.post(x, z, 0.16, 2.26, 2.5, WARM, 10, 0.08); }
  standers(b, 'santa-fe-pool-bar', [{ x: B.g(-1.4, -1)[0], y: 0, z: B.g(-1.4, -1)[1], yaw: B.yaw, pose: 'talk' }]);
  const [t0, t1] = [B.g(-4, 2.4), B.g(4, 2.4)];
  b.shopSpots.push({ kind: 'bar', catalog: 'santafe-pool', position: b.toWorld(t0[0], 0, t0[1]), end: b.toWorld(t1[0], 0, t1[1]), radius: 1.8, label: 'Pool Bar (Santa Fe Station)', hint: 'a lemonade, a fish taco, a dry towel' });
  loungers(w, ([[-6441.2, -14866.8, Math.PI / 2 + Math.PI, true], [-6440.8, -14861.8, -Math.PI / 2], [-6440.8, -14857.4, -Math.PI / 2, true], [-6440.8, -14853, -Math.PI / 2], [-6447.6, -14867.4, 0, true], [-6452.4, -14867, 0]] as const).map(([x, z, yaw, s]) => [x - O.x, z - O.z, yaw, s] as const), 0x1f9fa6, 0x2b4f9a);
  sitters(b, (s) => s.kind === 'lounger' || s.kind === 'stool' || s.kind === 'bench', (i) => i % 5 === 1);
  // ---- the garden between the hotel and the garage: two sheets of tan canvas on masts, benches under them
  const C = frame(-6400.5, -14895, 0);
  for (const [i, u] of [-2.8, 2.8].entries()) {
    const [p, q, r, s]: P3[] = [[u - 2.7, 3.3 + i * 0.5, 6.8], [u + 2.7, 3.8 - i * 0.5, 6.8], [u + 2.7, 3.3 + i * 0.5, -6.8], [u - 2.7, 3.8 - i * 0.5, -6.8]];
    sheetOf(w.plain, C, p, q, r, s, 0xd9c08c); sheetOf(w.plain, C, q, p, s, r, 0xc4a974);
    for (const [pu, h, pv] of [p, q, r, s]) { const [x, z] = C.g(pu, pv); k.metal.post(x, z, 0.08, 0, h + 0.05, 0x8a7d6c, 8); b.collider(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, h, true); }
  }
  for (const [u, v, t] of [[-3, -3, Math.PI / 2], [3, 0, -Math.PI / 2], [-3, 3.4, Math.PI / 2]] as const) {
    const S = C.at(u, v, t);
    box(k.plain, S, -0.95, 0.95, 0.4, 0.48, -0.26, 0.26, 0x7a5636); for (const q of [-0.75, 0.75]) box(k.plain, S, q - 0.07, q + 0.07, 0, 0.4, -0.22, 0.22, IRON, false);
    solid(b, S, -0.95, 0.95, -0.26, 0.26, 0, 0.48); b.seat({ kind: 'bench', x: S.x, y: 0, z: S.z, h: 0.48, yaw: S.yaw, furniture: true, reach: 1.5 });
  }
  deck(b, quad(-6406.6, -6394.4, -14902.6, -14887.4), 0.024, '#c99a7a', '#b0825f', 1.2);
  yield* w.lay({ up: { glow: 0xffb44c, night: 0.42, y: 0, reach: 7 }, night: 0.28 });
  yield 'santa fe yard';
}

// ---- the drives, the plaza, what grows

function* grounds(w: Works, blocked: Blocked): Generator<string> {
  const { b, k, lit } = w;
  for (const d of W.drives) driveway(b, near(d.line, O), d.wide);
  // dark stone with lines in it, and the walks from it
  deck(b, near(W.plaza, O), 0.02, '#77655e', '#4f433e', 2.6);
  deck(b, near([[-6495, -15107.6], [-6493, -15109.8], [-6477, -15104.6], [-6462, -15095.6], [-6469.4, -15092], [-6476, -15096.6], [-6484, -15101.6]], O), 0.018, '#c2b8a8', '#a89d8b', 1.6);
  const median: P2[] = [[-6431, -15078.8], [-6427.4, -15080.6], [-6413, -15073.6], [-6399, -15068.2], [-6392.6, -15066.2], [-6393.4, -15062.6], [-6399, -15062.8], [-6412, -15068.4], [-6424, -15074.6]];
  const median2: P2[] = [[-6378, -15066.6], [-6360, -15071.4], [-6344, -15076.4], [-6334, -15079.6], [-6337, -15077.6], [-6352, -15070.6], [-6366, -15065.4], [-6376, -15062.8]];
  const nook: P2[] = [[-6493, -15108.4], [-6476.4, -15090.2], [-6470.6, -15092.2], [-6476, -15096.4], [-6484, -15101.6]];
  const bed: P2[] = [[-6420.6, -15061.6], [-6416.6, -15061.2], [-6402, -15054.4], [-6390, -15053], [-6387.6, -15048], [-6388.6, -15023], [-6391, -15021.6]];
  gravel(b, [median, median2, nook, bed,
    [[-6391.4, -15021.4], [-6391.9, -14977], [-6387.6, -14977], [-6386.6, -15000], [-6388.4, -15022]],
    [[-6387, -14976.6], [-6290, -14976.6], [-6287, -14981], [-6320, -14986.2], [-6354, -14988.4], [-6370, -14994], [-6376.6, -15003], [-6384, -15003]],
    [[-6411, -14914], [-6391.4, -14914], [-6391.4, -14846], [-6396, -14844], [-6411, -14843.6]],
    [[-6461.6, -14888.4], [-6433.2, -14888.4], [-6432.4, -14849.4], [-6437.6, -14849], [-6438.6, -14870], [-6456.4, -14870], [-6456.4, -14853], [-6454.4, -14848.2], [-6438.4, -14848.2], [-6438.4, -14844], [-6456.8, -14844], [-6461.6, -14849]],
    [[-6406, -15165], [-6398, -15165.6], [-6392.6, -15152], [-6398, -15150], [-6406, -15158]], [[-6622, -14936.4], [-6607, -14936.4], [-6607, -14927.6], [-6622, -14927.6]],
    [[-6591, -14985], [-6576.2, -14984.4], [-6575.4, -14878], [-6579.6, -14878], [-6580, -14974]],
  ], O);
  // kerbs round the long beds
  for (const r of [median, median2]) for (const { F, l } of sides(near(r, O))) box(w.plain, F, -l / 2, l / 2, 0, 0.16, -0.14, 0.14, 0xb9b2a6, false);
  // red kerb before the plaza, where nobody may stop
  const P = near([[-6458.6, -15097.2], [-6446, -15085.4], [-6434, -15074.4], [-6422.6, -15067.2]], O);
  for (let i = 1; i < P.length; i++) { const [p, q] = [P[i - 1], P[i]]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); box(w.plain, new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0])), -l / 2, l / 2, 0, 0.1, -0.12, 0.12, 0xa8322a, false); }
  // ---- lamps with two hoods on brown masts
  const mast = (x: number, z: number, yaw: number): void => {
    if (blocked(x, z, 0.4)) return;
    const M = frame(x, z, yaw);
    k.metal.post(M.x, M.z, 0.24, 0, 0.7, 0x4a3328, 10, 0.16); k.metal.post(M.x, M.z, 0.08, 0.7, 5, 0x4a3328, 8);
    for (const s of [-1, 1]) { k.metal.bar(M.p(0, 4.9, 0), M.p(s * 0.5, 5.2, 0), 0.05, 0x4a3328); k.metal.bar(M.p(s * 0.5, 5.2, 0), M.p(s * 0.75, 4.95, 0), 0.05, 0x4a3328); const [u, v] = M.g(s * 0.75, 0); k.metal.post(u, v, 0.34, 4.62, 4.84, 0x4a3328, 10, 0.08); k.lamp.post(u, v, 0.16, 4.54, 4.64, WARM, 8); }
    b.collider(M.x - 0.24, M.x + 0.24, M.z - 0.24, M.z + 0.24, 0, 5, true);
  };
  for (const [x, z, t] of [[-6470.4, -15083.4, 0.4], [-6456.6, -15084.6, 0.5], [-6438.4, -15070.6, 0.6], [-6471.6, -15076, 0], [-6413, -15071.2, 0.4], [-6398, -15065.4, 0.3], [-6354, -15072.4, 0.3], [-6389.4, -15036, 1.5], [-6388.8, -14996, 1.5], [-6340, -14983.4, 0]] as const) mast(x, z, t);
  // a clipped mound of green with lamps in it, by the race book's corner
  for (const [x, z] of [[-6477.6, -15094.4]] as const) { const R = near([[x - 2.4, z - 1.2], [x, z - 2.2], [x + 2.6, z - 0.4], [x + 1.8, z + 1.6], [x - 1, z + 1.4]], O); for (const { F, l } of sides(R)) box(lit, F, -l / 2, l / 2, 0, 0.5, -0.24, 0, BROWN); w.plain.flat(R, 0.42, true, 0x4a3a2c); }
  for (const [x, z] of [[-6424.6, -15065.4], [-6432.8, -15072], [-6444, -15082], [-6453, -15090.4], [-6462, -15092.6]] as const) { const [u, v] = [x - O.x, z - O.z]; k.metal.post(u, v, 0.11, 0, 1, BLACK, 10); k.metal.post(u, v, 0.13, 0.86, 0.94, 0xb9a26a, 10); b.collider(u - 0.12, u + 0.12, v - 0.12, v + 0.12, 0, 1, true); }
  yield* w.lay({ night: 0.26 });
  // ---- what is planted
  const rows: number[] = [];
  const add = (kind: number, x: number, z: number, h: number): void => { rows.push(kind, x, z, h); };
  const along = (kind: number, p: P2, q: P2, n: number, h: number, wild = 0): void => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5; add(kind, p[0] + (q[0] - p[0]) * t + Math.sin(i * 2.4) * wild, p[1] + (q[1] - p[1]) * t + Math.cos(i * 1.7) * wild, h * (0.88 + ((i * 7) % 5) * 0.06)); } };
  along(DATE, [-6424, -15076.6], [-6398, -15065.4], 5, 7.6); along(DATE, [-6372, -15067.4], [-6344, -15075.6], 4, 7.4);
  along(SHRUB, [-6427, -15077.6], [-6396, -15064.6], 12, 0.7, 0.9); along(SHRUB, [-6374, -15066], [-6340, -15077.4], 11, 0.7, 0.6);
  along(LEAF, [-6489, -15105.6], [-6474.6, -15093.2], 4, 4.4); along(HEDGE, [-6486.6, -15104.4], [-6478.6, -15098.2], 4, 0.64); along(SHRUB, [-6491, -15107.6], [-6473, -15093], 9, 0.6, 0.5);
  along(DATE, [-6413.4, -15057.4], [-6392.6, -15031.6], 4, 7.2); along(SHRUB, [-6415, -15058.8], [-6390.6, -15027], 11, 0.64, 0.7); along(HEDGE, [-6410, -15057.4], [-6398, -15050.6], 5, 0.42); along(LEAF, [-6396, -15049.4], [-6389, -15042], 3, 4);
  along(LEAF, [-6389.6, -15016], [-6389.6, -14980], 5, 4); along(SHRUB, [-6389.4, -15019], [-6389.4, -14979], 9, 0.6, 0.3);
  // palms before the east garage, as one sees them from the north garage's roof
  along(DATE, [-6376, -14979.4], [-6296, -14979.2], 9, 8.2); along(FAN, [-6371, -14981.6], [-6301, -14981.4], 6, 9.4); along(LEAF, [-6379, -14996], [-6360, -14991.4], 3, 4.2); along(SHRUB, [-6380, -14982], [-6294, -14979], 20, 0.66, 0.9);
  // the pool: fan palms in a row along the hotel, trees along the wall
  along(FAN, [-6434.9, -14884], [-6434.4, -14853.4], 8, 9.6); along(SHRUB, [-6436.6, -14875], [-6436.2, -14851], 9, 0.8, 0.3);
  along(LEAF, [-6460, -14872], [-6459.6, -14851], 5, 4); along(FAN, [-6458, -14869], [-6457.6, -14852.6], 3, 8.4); along(LEAF, [-6455, -14845.8], [-6441, -14845.8], 4, 3.8); along(SHRUB, [-6458.2, -14866], [-6457.8, -14850], 7, 0.7, 0.5); along(HEDGE, [-6454, -14846.4], [-6440, -14846.4], 6, 0);
  // the garden on the hotel's other side
  for (const [x, z, h] of [[-6408, -14911, 5], [-6399, -14909.6, 5.4], [-6394.4, -14906, 4.6], [-6408.6, -14880, 5], [-6406, -14871, 5.4], [-6408, -14862, 5], [-6399, -14863, 5.2], [-6396.4, -14854, 4.6], [-6407, -14852, 5], [-6394.6, -14880, 4.2]] as const) add(LEAF, x, z, h);
  along(SHRUB, [-6409.6, -14884], [-6409, -14848], 10, 0.7, 0.4); along(SHRUB, [-6394, -14884], [-6394, -14849], 9, 0.64, 0.4); add(FAN, -6402, -14847.4, 7);
  // along the freeway side, round the signs
  along(LEAF, [-6577.8, -14976], [-6577.6, -14884], 9, 4.4); along(SHRUB, [-6578.4, -14980], [-6578, -14880], 15, 0.64, 0.5);
  along(SHRUB, [-6404, -15163.6], [-6395, -15153], 7, 0.6, 1.3); along(SHRUB, [-6620.6, -14929], [-6608.4, -14935], 7, 0.6, 0.8);
  const Y = W.yard;
  yield* plant(b, rows.flatMap((_, i) => {
    if (i % 4) return [];
    const [x, z] = [rows[i + 1], rows[i + 2]];
    const wet = inside(x, z, Y.pool) || Y.pool.some(([p, q]) => Math.hypot(p - x, q - z) < 1.1);
    const bar = Math.abs(x - Y.bar.x) < 8.6 && Math.abs(z - Y.bar.z) < 5.6;
    const foot = W.signs.some((s) => Math.hypot(x - s.x, z - s.z) < (rows[i] === SHRUB ? 2.2 : 7)) && W.signs.some((s) => Math.hypot(x - s.x, z - s.z) < 5);
    const shade = x > -6407.4 && x < -6393.6 && z > -14903.4 && z < -14886.6;
    return wet || bar || foot || shade ? [] : rows.slice(i, i + 4);
  }), O, blocked);
  yield 'santa fe grounds';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  yield* entrance(w);
  yield* plaza(w);
  yield* patio(w);
  yield* house(w);
  yield* hotel(w);
  yield* west(w);
  yield* signs(w);
  yield* yard(w);
  yield* grounds(w, blocked);
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 1500, paving: null, estimate: { vertices: 240000, geometryMB: 11, canvasMB: 22 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
