// Aliante by the 215, after photographs: two slabs of teal glass side by side with a pale line at every floor, a thin white roof over one of them and a broad brown one over the other, the wall
// of raised stones between; at its foot the long low casino in cream, terracotta and rusted steel, a steel canopy with CASINO on it over brick paving, the white roof over the hotel's
// drive; the pool under its date palms with orange chairs and cabanas; the garage, the cinema, the two road signs in green and blue. Numbers: aliantePlan.ts; its rooms:
// realMap/alianteFacts.ts. (No photograph shows the east side: it is the west side again, plainer.)
import type { DistrictBuilder } from '../../streaming/districtBuilder.ts';
import { DOOR } from '../../realMap/alianteFacts.ts';
import '../../world/alianteCatalogs';
import { NARROW_FONT, SANS_FONT, drawn, words } from '../../districts/boneyardKit.ts';
import { pierced, raised, shade } from '../../districts/civicKit.ts';
import { Frame, box, hangCell, sheetOf, solid, wall } from '../../districts/heroChapelKit.ts';
import type { Kit } from '../../districts/heroChapelKit.ts';
import { Faces } from '../../districts/heroFaces.ts';
import type { P2, P3 } from '../../districts/heroFaces.ts';
import { gravel, pathLight } from '../../districts/heroNorthKit.ts';
import { footprintColliders } from '../../districts/heroNynyKit.ts';
import type { Lanes } from '../../districts/laneClear.ts';
import { fill, type } from '../../districts/placeKit.ts';
import type { Ctx, Paint } from '../../districts/placeKit.ts';
import { DATE, HEDGE, LEAF, PINE, SHRUB, plant } from '../../districts/plantingKit.ts';
import type { Site } from '../../districts/rowKit.ts';
import { sitters } from '../../districts/sitters.ts';
import { standers } from '../../districts/standers.ts';
import { curtain, shine } from '../../districts/towerGlass.ts';
import type { Panes } from '../../districts/towerGlass.ts';
import { ALIANTE as W } from './aliantePlan.ts';
import { garage, poster, ramp, shaft } from './garageKit.ts';
import { UNDER_WATER, Works, ashlar, deck, driveway, inside, loungers, near, once, plantRoom, pool, sides, stoneBlock, yawOf } from './valleyKit.ts';
import type { Blocked } from './valleyKit.ts';

const O = W.origin;
const H = W.walls;
const T = W.tower;
const [CREAM, SAND, TAN, WHITE, STEEL] = [0xd8cbb0, 0xc9b995, 0xb08f66, 0xece7dc, 0x9aa3ab];
const [CLAY, RUST, BRONZE, DARK, WINE] = [0xb4693f, 0x74351f, 0x4a2f22, 0x1f1e20, 0x5a1f1e];
const [ORANGE, SALMON, ROOF, PAVE] = [0xe8792a, 0xc47e62, 0xcdc9be, 0xbdb3a2];
const WARM = 0xffdca0;
/** Split limestone: every block a little lighter or darker. */
const LIMESTONE = [0xe2d6bc, 0xd6c8ab, 0xeadfc8, 0xcfc0a2, 0xdccfb4] as const;

const frame = (x: number, z: number, yaw = 0): Frame => new Frame(x - O.x, z - O.z, yaw);
/** The hotel's own numbers: u along its slabs to the south by southeast, v out to the west by southwest. */
const LONG = yawOf(T.out);
const TOWER = frame(T.at.x, T.at.z, LONG);
/** The same round the middle of the pool. */
const POOL = frame(W.pool.at.x, W.pool.at.z, LONG);
/** The canopy before the doors, and everything that stands in line with it. */
const GATE = frame(W.canopy.x, W.canopy.z, W.canopy.yaw);

// ---- what is painted

/** The house's name, as it writes it: round letters, an arch for the A, a green dot. In shares of a box 4.12 to 1.12. */
const namePen = (dot: boolean) => (g: Ctx, w: number, _h: number): void => {
  const s = w / 4.12;
  g.save(); g.scale(s, s); g.lineWidth = 0.125; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = g.fillStyle;
  const line = (draw: () => void): void => { g.beginPath(); draw(); g.stroke(); };
  if (dot) { g.beginPath(); g.arc(1.16, 0.17, 0.085, 0, 7); g.fill(); g.restore(); return; }
  line(() => { g.moveTo(0.07, 1.02); g.lineTo(0.07, 0.38); g.arc(0.37, 0.38, 0.3, Math.PI, 0); g.lineTo(0.67, 1.02); }); line(() => { g.moveTo(0.07, 0.7); g.lineTo(0.67, 0.7); });
  line(() => { g.moveTo(0.91, 0.07); g.lineTo(0.91, 1.02); }); line(() => { g.moveTo(1.16, 0.44); g.lineTo(1.16, 1.02); });
  line(() => g.arc(1.67, 0.73, 0.29, 0, 7)); line(() => { g.moveTo(1.96, 0.44); g.lineTo(1.96, 1.02); });
  line(() => { g.moveTo(2.22, 1.02); g.lineTo(2.22, 0.44); }); line(() => { g.moveTo(2.22, 0.72); g.arc(2.5, 0.72, 0.28, Math.PI, 0); g.lineTo(2.78, 1.02); });
  line(() => { g.moveTo(3.06, 0.14); g.lineTo(3.06, 0.8); g.quadraticCurveTo(3.07, 1.02, 3.28, 1.02); }); line(() => { g.moveTo(2.94, 0.44); g.lineTo(3.28, 0.44); });
  line(() => g.arc(3.74, 0.73, 0.29, 0.8, Math.PI * 2)); line(() => { g.moveTo(3.45, 0.73); g.lineTo(4.03, 0.73); });
  g.restore();
};
/** The bird over it: a wing that goes up, a wing that goes out. */
const birdPen = (out: boolean) => (g: Ctx, w: number, h: number): void => {
  g.beginPath();
  if (out) { g.moveTo(w * 0.34, h * 0.7); g.quadraticCurveTo(w * 0.62, h * 0.94, w, h * 0.6); g.quadraticCurveTo(w * 0.72, h * 1.06, w * 0.44, h); } else { g.moveTo(w * 0.42, h); g.quadraticCurveTo(w * 0.12, h * 0.62, 0, 0); g.quadraticCurveTo(w * 0.24, h * 0.5, w * 0.5, h * 0.82); }
  g.closePath(); g.fill();
};
const bird = (k: Kit, F: Frame, u: number, y: number, v: number, w: number, d = 0.2): void => {
  for (const out of [false, true]) raised(k, F, drawn(`aliante-wing-${out}`, w, w * 0.56, birdPen(out), 180), u, y, v, d, out ? 0x5cb8ec : 0x8fa4b4, 0x2c3e4c);
};
const script = (k: Kit, F: Frame, u: number, y: number, v: number, w: number, face: number, edge: number): void => {
  raised(k, F, drawn('aliante-name', w, (w * 1.12) / 4.12, namePen(false), 300), u, y, v, 0.24, face, edge); raised(k, F, drawn('aliante-dot', w, (w * 1.12) / 4.12, namePen(true), 300), u, y, v, 0.24, 0xa8e03a, edge);
};
/** A room behind glass: warm lamps, dark posts, somebody at a table. */
const hall = (k: Kit, n: number) => once(k, `hall${n % 3}`, 150, 84, (g, w, h, dark) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, dark ? '#a8622c' : '#46545a'); s.addColorStop(0.55, dark ? '#e8a258' : '#323c42'); s.addColorStop(1, dark ? '#5e351c' : '#1d1d1e');
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5; i++) {
    const x = ((i + 0.5) * w) / 5 + ((i * 17 + n * 9) % 11) - 5;
    fill(g, dark ? '#ffe0a0' : '#8f7a58', x - 4, h * (0.12 + ((i + n) % 3) * 0.06), 8, h * 0.12);
    if ((i + n) % 3 === 1) continue;
    g.fillStyle = dark ? '#3c2214' : '#131313'; g.beginPath(); g.arc(x + 7, h * 0.58, 4.4, 0, 7); g.fill(); fill(g, dark ? '#3c2214' : '#131313', x + 1, h * 0.64, 12, h * 0.24);
  }
  fill(g, dark ? '#2e1b10' : '#121212', 0, h * 0.88, w, h * 0.12);
  for (let i = 0; i <= 4; i++) fill(g, '#1b1a1b', (i * w) / 4 - 1.6, 0, 3.2, h);
  fill(g, '#1b1a1b', 0, 0, w, 3); fill(g, '#1b1a1b', 0, h * 0.28, w, 2.4);
});
/** Dark glass doors in steel, one pair after the other. */
const doors: Paint = (g, w, h, dark) => {
  fill(g, '#26282b', 0, 0, w, h);
  for (let i = 0; i < 6; i++) {
    const [x, a] = [(i * w) / 6 + 2, w / 6 - 4];
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, dark ? '#ffc880' : '#4b565c'); s.addColorStop(1, dark ? '#a0602c' : '#15181a'); g.fillStyle = s; g.fillRect(x, 4, a, h - 6);
    fill(g, '#c9ced2', i % 2 ? x + 3 : x + a - 6, h * 0.46, 3, h * 0.24);
  }
  fill(g, '#26282b', 0, h * 0.24, w, 3);
};
const board = (k: Kit, F: Frame, text: string, u: number, y: number, v: number, w: number, h: number, ground = '#22262a', ink = '#f2eee4', edge = '#9aa3ab'): void => hangCell(k.art, once(k, `board${text}`, Math.min(440, Math.round(w * 56)), Math.max(24, Math.round((h / w) * Math.min(440, Math.round(w * 56)))), (g, x, z, dark) => {
  fill(g, edge, 0, 0, x, z); fill(g, ground, 2, 2, x - 4, z - 4); if (dark) fill(g, 'rgba(255,236,200,0.12)', 2, 2, x - 4, z - 4);
  text.split('\n').forEach((l, i, all) => type(g, l, x / 2, (z * (i + 0.5)) / all.length + 1, x * 0.9, ((z * 0.66) / all.length) * (i ? 0.84 : 1), { font: 'bold 100px Arial', color: i ? '#8fd0f4' : ink }));
}), F, u, y, w, h, v);

// ---- pieces of a front

/** The wall of raised stones: squares that lean one way or the other, no two neighbours alike. */
function weave(f: Faces, F: Frame, u0: number, u1: number, y0: number, y1: number, v: number, size: number, c: number, seed = 0, deep = 0.34): void {
  const [n, m] = [Math.max(1, Math.round((u1 - u0) / size)), Math.max(1, Math.round((y1 - y0) / size))];
  const [w, h] = [(u1 - u0) / n, (y1 - y0) / m];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const r = (i * 7 + j * 13 + ((i * j) % 5) * 3 + seed) % 8;
    const [a, b, p, q] = [u0 + i * w + 0.03, u0 + (i + 1) * w - 0.03, y0 + j * h + 0.03, y0 + (j + 1) * h - 0.03];
    const [lo, hi] = [0.06, deep * (0.6 + (r % 4) * 0.13)];
    const [bl, br, tr, tl] = (i + j) % 2 ? (r > 3 ? [lo, hi, hi, lo] : [hi, lo, lo, hi]) : r > 3 ? [lo, lo, hi, hi] : [hi, hi, lo, lo];
    const t = shade(c, 0.95 + (r % 3) * 0.04);
    const at: P3[] = [[a, p, v + bl], [b, p, v + br], [b, q, v + tr], [a, q, v + tl]];
    const back: P3[] = [[a, p, v], [b, p, v], [b, q, v], [a, q, v]];
    sheetOf(f, F, at[0], at[1], at[2], at[3], t);
    for (let e = 0; e < 4; e++) { const g = (e + 1) % 4; sheetOf(f, F, back[e], back[g], at[g], at[e], shade(t, 0.84)); }
  }
}
/** The house's usual wall: a foot of split stone, smooth cream with open joints, a thin cap. */
function plain(w: Works, F: Frame, u0: number, u1: number, y0: number, high: number, o: { c?: number; foot?: boolean; joint?: number; cap?: number } = {}): void {
  const { lit } = w;
  const { c = CREAM, foot = y0 < 0.1, joint = 7.4, cap = WHITE } = o;
  wall(lit, F, u0, 0, u1, 0, y0, high, c);
  const l = u1 - u0;
  if (l < 0.5) return;
  if (foot) { ashlar(lit, F, u0, u1, 0, 1.35, 0.14, LIMESTONE, { h: 0.45, w: 1.3 }); box(lit, F, u0, u1, 1.35, 1.47, 0, 0.18, SAND); }
  const n = Math.max(1, Math.round(l / joint));
  for (let i = 1; i < n; i++) box(w.plain, F, u0 + (i * l) / n - 0.035, u0 + (i * l) / n + 0.035, Math.max(y0, foot ? 1.47 : y0), high - 0.3, 0, 0.012, shade(c, 0.66), false);
  if (high - y0 > 5) box(w.plain, F, u0, u1, high - 2.7, high - 2.63, 0, 0.012, shade(c, 0.66), false);
  box(lit, F, u0 - 0.06, u1 + 0.06, high - 0.26, high + 0.14, -0.35, 0.16, cap);
}
/** Plates of rusted steel, each its own brown. */
function rusted(f: Faces, F: Frame, u0: number, u1: number, y0: number, y1: number, v: number, d = 0.16): void {
  box(f, F, u0, u1, y0, y1, v, v + d, shade(RUST, 0.6), false);
  const [n, m] = [Math.max(1, Math.round((u1 - u0) / 1.1)), Math.max(1, Math.round((y1 - y0) / 1.5))];
  const [w, h] = [(u1 - u0) / n, (y1 - y0) / m];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) sheetOf(f, F, [u0 + i * w + 0.03, y0 + j * h + 0.03, v + d + 0.02], [u0 + (i + 1) * w - 0.03, y0 + j * h + 0.03, v + d + 0.02], [u0 + (i + 1) * w - 0.03, y0 + (j + 1) * h - 0.03, v + d + 0.02], [u0 + i * w + 0.03, y0 + (j + 1) * h - 0.03, v + d + 0.02], [RUST, 0x84402a, 0x653022, 0x7c3a22][(i * 5 + j * 3) % 4]);
}
/** A flat roof of pale steel: a deep edge, lamps in its underside. */
function steelRoof(w: Works, ring: readonly P2[], under: number, top: number, c = STEEL, lamps = 5): void {
  const { k } = w;
  w.plain.flat(ring, top, true, 0xc6c8c8); w.plain.flat(ring, under, false, 0xd8d3c6);
  for (const { F, l } of sides(ring)) { box(w.plain, F, -l / 2, l / 2, under, top, -0.3, 0, c); box(k.metal, F, -l / 2, l / 2, under + 0.1, under + 0.16, 0, 0.02, 0xdfe4e6, false); box(k.metal, F, -l / 2, l / 2, top - 0.16, top - 0.1, 0, 0.02, 0xdfe4e6, false); }
  const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
  for (let x = Math.min(...xs) + lamps / 2; x < Math.max(...xs); x += lamps) for (let z = Math.min(...zs) + lamps / 2; z < Math.max(...zs); z += lamps) if ([[-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.6]].every(([a, c2]) => inside(x + a, z + c2, ring))) k.lamp.post(x, z, 0.2, under - 0.03, under + 0.01, WARM, 8);
  footprintColliders(w.b, ring, under, top);
}
const AGAVE = [0x7f9a88, 0x8ea894, 0x6f8c7c] as const;
const GRASS = [0x6f9a3c, 0x86b04a, 0x5c8632] as const;
/** An agave: a rosette of stiff grey-green blades; in grass colours, from `y` up, a tuft in a planter. */
function agave(f: Faces, x: number, z: number, r: number, seed = 0, y = 0.02, c3: readonly number[] = AGAVE, n = 9): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed;
    const up = 0.35 + (i % 3) * 0.32;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const tip: P3 = [x + c * r * (1.1 - up * 0.5), y + r * up * 1.25, z + s * r * (1.1 - up * 0.5)];
    const [p, q]: P3[] = [[x - s * r * 0.15, y, z + c * r * 0.15], [x + s * r * 0.15, y, z - c * r * 0.15]];
    f.tri(p, q, tip, c3[i % 3]); f.tri(q, p, tip, shade(c3[2], 0.94));
  }
}
/** A lamp on a dark post, a flat disc for its hood. */
function mast(w: Works, blocked: Blocked, x: number, z: number, high = 4.4): void {
  if (blocked(x, z, 0.4)) return;
  const { k } = w;
  const [u, v] = [x - O.x, z - O.z];
  k.metal.post(u, v, 0.17, 0, 0.5, DARK, 8); k.metal.post(u, v, 0.07, 0.5, high, DARK, 8); k.metal.post(u, v, 0.5, high, high + 0.07, DARK, 14, 0.42); k.lamp.post(u, v, 0.26, high - 0.05, high, WARM, 10);
  w.b.collider(u - 0.17, u + 0.17, v - 0.17, v + 0.17, 0, high, true);
}

// ---- the hotel

const glassDay: Panes = {
  cols: 8, rows: 8, w: 256, h: 256,
  paint(g, pw, ph) {
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const c = ((i * 7 + j * 5 + ((i * j) & 3)) % 5) * 5;
      fill(g, `rgb(${38 + c},${112 + c},${124 + c})`, i * pw, j * ph, pw, ph);
      if ((i * 3 + j * 5) % 7 === 0) fill(g, 'rgba(206,226,222,0.2)', i * pw, j * ph + ph * 0.1, pw, ph * 0.7);
      fill(g, '#1d5c66', i * pw, j * ph, 1.6, ph); fill(g, '#8fc2c6', i * pw, j * ph + ph * 0.3, pw, 1);
    }
  },
};
const glassFace: Panes = { cols: 8, rows: 8, w: 128, h: 128, paint(g, pw) { fill(g, shine(0.16, 1), 0, 0, 128, 128); for (let i = 0; i < 8; i++) fill(g, shine(0.7, 0.3), i * pw - 0.5, 0, 1, 128); } };
const glassNight = (b: DistrictBuilder): Panes => ({
  cols: 24, rows: 16, w: 512, h: 512,
  paint(g, pw, ph) {
    fill(g, '#06131a', 0, 0, 512, 512);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 24; i += 3) {
      const r = b.rand();
      if (r > 0.24) continue;
      g.globalAlpha = 0.35 + r * 2.2;
      fill(g, ['#ffb870', '#ffd8a4', '#ffaa5c', '#dfe6dc'][Math.floor(r * 397) % 4], i * pw + 1.5, j * ph + ph * 0.16, pw * (r < 0.1 ? 3 : 2) - 3, ph * 0.66);
      g.globalAlpha = 1;
    }
  },
});

function* hotel(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const glass = new Faces();
  const field = (F: Frame, u0: number, u1: number, v: number, framed: readonly [boolean, boolean]): void => {
    const top = T.glass + T.rows * T.pitch;
    glass.quad(F.p(u0, T.glass, v), F.p(u1, T.glass, v), F.p(u1, top, v), F.p(u0, top, v), 0xffffff, u0 / 1.5 + 80, u1 / 1.5 + 80, 0, T.rows);
    for (let i = 1; i < T.rows; i++) box(lit, F, u0, u1, T.glass + i * T.pitch - 0.2, T.glass + i * T.pitch + 0.2, v - 0.05, v + 0.3, WHITE);
    const [a, c] = [u0 - (framed[0] ? 1.1 : 0), u1 + (framed[1] ? 1.1 : 0)];
    box(lit, F, a, c, top, top + 1.1, v - 0.1, v + 0.7, WHITE); box(lit, F, a, c, T.glass - 0.55, T.glass, v - 0.1, v + 0.5, WHITE);
    if (framed[0]) box(lit, F, a, u0, T.glass - 0.55, top, v - 0.1, v + 0.7, WHITE, false); if (framed[1]) box(lit, F, u1, c, T.glass - 0.55, top, v - 0.1, v + 0.7, WHITE, false);
  };
  const body = (s: { a0: number; a1: number; e0: number; e1: number }, high: number) => {
    const [ma, me, la, le] = [(s.a0 + s.a1) / 2, (s.e0 + s.e1) / 2, (s.a1 - s.a0) / 2, (s.e1 - s.e0) / 2];
    const ring = ([[s.a0, s.e0], [s.a1, s.e0], [s.a1, s.e1], [s.a0, s.e1]] as const).map(([a, e]) => TOWER.g(a, -e));
    footprintColliders(b, ring, 0, high);
    return { ring, la, le, west: TOWER.turn(ma, -s.e0, 0), south: TOWER.turn(s.a1, -me, 1), east: TOWER.turn(ma, -s.e1, 2), north: TOWER.turn(s.a0, -me, 3) };
  };
  const top = T.glass + T.rows * T.pitch + 1.1;
  // ---- the north slab: glass round its corner, a white end, a thin white roof far out, a stepped top with the bird on it
  {
    const s = T.north;
    const { ring, la, le, west, east, north } = body(s, T.crown);
    wall(lit, west, -la, 0, la, 0, H.podium - 0.2, T.edge, CREAM); wall(lit, east, -la, 0, la, 0, H.main - 0.2, T.edge, CREAM); wall(lit, north, -le, 0, le, 0, H.main - 0.2, T.edge, WHITE);
    field(west, -la, la - 1.9, 0.12, [false, true]); field(east, -la + 1.9, la, 0.12, [true, false]);
    // (the strip of glass at the far end of its white side; joints in the white)
    field(north, -le, -le + 3, 0.12, [false, false]);
    for (let i = 1; i < 4; i++) box(w.plain, north, -le + 3, le, T.glass + i * 5.9 - 0.04, T.glass + i * 5.9 + 0.04, 0, 0.014, 0xb9b3a6, false);
    for (let i = 1; i < 4; i++) { const u = -le + 3 + (i * (le * 2 - 3)) / 4; box(w.plain, north, u - 0.04, u + 0.04, H.main, T.edge, 0, 0.014, 0xb9b3a6, false); }
    box(lit, TOWER, s.a0 - 3.2, s.a1 + 0.4, T.edge, T.edge + 0.55, -s.e1 - 1.2, -s.e0 + 2.6, WHITE); box(w.plain, TOWER, s.a0 - 2.4, s.a1, T.edge - 0.5, T.edge, -s.e1 - 0.5, -s.e0 + 1.6, 0xd9d3c6);
    w.plain.flat(ring, T.edge + 0.6, true, ROOF);
    plantRoom(w.plain, ring, T.edge + 0.6, 6, 7, () => true, LONG);
  }
  yield 'aliante north slab';
  // ---- the south slab: a smooth strip, the raised stones beside and over the glass, the brown roof whose underside climbs outward
  {
    const s = T.south;
    const { ring, la, le, west, south, east, north } = body(s, T.top);
    for (const [F, half, c] of [[west, la, CREAM], [east, la, CREAM], [south, le, CREAM]] as const) wall(lit, F, -half, 0, half, 0, F === west ? 0 : F === south ? 0 : H.main - 0.2, T.eave, c);
    wall(lit, north, -le, 0, le, 0, T.edge - 1, T.eave, CREAM); wall(lit, north, le - 1.7, 0, le, 0, H.podium, T.edge, CREAM);
    field(west, -la + 19.6, la - 1.6, 0.16, [true, true]); field(east, -la + 1.6, la - 19.6, 0.16, [true, true]);
    weave(lit, west, -la + 8.2, -la + 18.2, H.podium + 4, T.eave, 0, 1.45, CREAM, 2); weave(lit, west, -la + 18.5, la, top + 0.1, T.eave, 0, 1.4, CREAM, 5);
    weave(lit, east, la - 18.2, la - 8.2, H.main + 0.3, T.eave, 0, 1.45, CREAM, 3); weave(lit, east, -la, la - 18.5, top + 0.1, T.eave, 0, 1.4, CREAM, 1);
    // its narrow end: one strip of glass from the foot to the roof
    field(south, -2.6, 2.6, 0.12, [true, true]);
    for (const u of [-le + 4, le - 4]) box(w.plain, south, u - 0.04, u + 0.04, 1.5, T.eave, 0, 0.014, shade(CREAM, 0.66), false);
    const soffit = once(k, 'soffit', 16, 64, (g, x, y, dark) => { const q = g.createLinearGradient(0, 0, 0, y); q.addColorStop(0, dark ? '#a85a20' : '#5c3a28'); q.addColorStop(0.5, dark ? '#e08a34' : '#69432e'); q.addColorStop(1, dark ? '#ffbe62' : '#7a5038'); g.fillStyle = q; g.fillRect(0, 0, x, y); for (let i = 1; i < 6; i++) fill(g, 'rgba(40,20,10,0.25)', 0, (i * y) / 6, x, 1); });
    for (const [F, half, over, side] of [[west, la, 3.6, [1.6, 3.6]], [south, le, 3.6, [3.6, 1.7]], [east, la, 1.7, [3.6, 1.6]], [north, le, 1.6, [1.7, 3.6]]] as const) {
      const [p, q, r, t]: P3[] = [F.p(-half - side[0], T.top - 0.55, over), F.p(half + side[1], T.top - 0.55, over), F.p(half, T.eave, 0), F.p(-half, T.eave, 0)];
      // (seen from below: the outer edge first)
      k.art.quad(soffit, t, r, q, p);
      box(w.plain, F, -half - side[0], half + side[1], T.top - 0.55, T.top, over - 0.3, over, BRONZE);
    }
    const lid = ([[s.a0 - 1.6, s.e0 - 3.6], [s.a1 + 3.6, s.e0 - 3.6], [s.a1 + 3.6, s.e1 + 1.7], [s.a0 - 1.6, s.e1 + 1.7]] as const).map(([a, e]) => TOWER.g(a, -e));
    w.plain.flat(lid, T.top, true, 0xb9a796); w.plain.flat(ring, T.top + 0.02, true, ROOF);
    plantRoom(w.plain, ring, T.top + 0.02, 9, 21, () => true, LONG);
  }
  // (between the two: a wall set back from both fronts)
  {
    const [a, c, e0, e1] = [T.north.a1 - 0.2, T.south.a0 + 0.2, T.south.e0 + 0.8, T.north.e1 - 0.8];
    box(lit, TOWER, a, c, 0, T.edge, -e1, -e0, CREAM);
    footprintColliders(b, ([[a - 1.4, e0], [c + 1.4, e0], [c + 1.4, e1], [a - 1.4, e1]] as const).map(([u, e]) => TOWER.g(u, -e)), 0, T.edge);
  }
  yield 'aliante south slab';
  glass.mesh(b, curtain(b, { day: glassDay, surface: glassFace, night: glassNight(b), rough: 0.9, metal: 0.82, lean: 0.014, sky: [1.1, 0.4], lamp: 0.85, foot: { color: 0x3a6a70, y: T.glass, reach: 20 } }));
  yield* w.lay({ up: { glow: 0xffe4bc, night: 0.5, y: H.podium, reach: 26 }, night: 0.3 });
  // ---- the north slab's top, lit from its own roof
  {
    const s = T.north;
    for (const [d, y0, y1] of [[1.2, T.edge + 0.55, T.crown - 0.9], [2.6, T.crown - 0.9, T.crown]] as const) box(lit, TOWER, s.a0 + d, s.a1 - 0.2, y0, y1, -s.e1 + d, -s.e0 - d * 0.5, y1 > T.crown - 0.1 ? shade(CREAM, 0.96) : CREAM);
    box(w.plain, TOWER, s.a0 + 2.4, s.a1 - 0.2, T.crown, T.crown + 0.14, -s.e1 + 2.4, -s.e0 - 1.1, BRONZE);
    const F = TOWER.turn(s.a0 + 8, -s.e0 - 0.5, 0);
    bird(k, F, -2.2, T.edge + 2.6, 0.06, 6.4, 0.3); bird(k, F.turn(0, 0, 2), 2.2, T.edge + 2.6, -0.34, 6.4, 0.06);
  }
  yield* w.lay({ up: { glow: 0xffb45c, night: 0.62, y: T.edge + 0.5, reach: 3.4 }, night: 0.3 });
}

// ---- the house

function* house(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const [main, low] = [near(W.main, O), near(W.low, O)];
  footprintColliders(b, main, 0, H.main); footprintColliders(b, low, 0, H.low);
  w.plain.flat(main, H.main - 0.02, true, ROOF); w.plain.flat(low, H.low - 0.02, true, ROOF);
  plantRoom(w.plain, main, H.main, 34, 5, (x, z) => { const [u, v] = [(x - GATE.x) * Math.cos(GATE.yaw) - (z - GATE.z) * Math.sin(GATE.yaw), (x - GATE.x) * Math.sin(GATE.yaw) + (z - GATE.z) * Math.cos(GATE.yaw)]; return !(v > -46 && u > -26 && u < 16); }, LONG);
  plantRoom(w.plain, low, H.low, 12, 9, () => true, LONG);
  const M = sides(main);
  for (const [i, { F, l }] of M.entries()) {
    const a = l / 2;
    // (7, 8 and 9 lean on the cinema, 19 and 20 on the hotel, 24 is the wall with the doors)
    if (i === 7 || i === 8 || i === 9 || i === 19 || i === 20 || i === 24) continue;
    if (i === 1 || i === 2) { plain(w, F, -a, a, H.low - 0.1, H.main, { joint: 12 }); continue; }
    plain(w, F, -a, a, 0, H.main, { c: i >= 10 && i <= 18 ? SAND : CREAM });
    // behind: broad blank fields, a band of rusted plates, doors for what is delivered
    if (i === 14 || i === 16 || i === 18) { for (let u = -a + 6; u < a - 5; u += 13) { box(lit, F, u - 3.4, u + 3.4, 1.9, 6.4, 0, 0.1, CREAM, false); box(w.plain, F, u + 4.4, u + 6.2, 0, 2.4, 0.02, 0.06, 0x7b7466, false); box(k.lamp, F, u + 5, u + 5.6, 2.7, 2.8, 0.05, 0.2, WARM, false); } }
  }
  yield 'aliante walls';
  // ---- the long wall by the small car park: four windows under red and white awnings between clipped hedges, rails of steel on its foot
  {
    const { F, l } = M[22];
    const a = l / 2;
    weave(lit, F, -a + 12.2, -a + 17.6, 1.5, H.main - 0.4, 0.02, 1.3, CREAM, 4);
    const cloth = once(k, 'awning', 120, 60, (g, x, y, dark) => { for (let i = 0; i < 7; i++) { const s = g.createLinearGradient(0, 0, 0, y); const red = i % 2 === 0; s.addColorStop(0, dark ? (red ? '#e0483a' : '#fff0d4') : red ? '#a8281f' : '#ece6da'); s.addColorStop(1, dark ? (red ? '#8c2018' : '#c8b08c') : red ? '#8c1f19' : '#d6cfc0'); g.fillStyle = s; g.fillRect((i * x) / 7, 0, x / 7 + 1, y); } });
    for (const u of [-a + 3.4, -a + 8.8, -a + 21, -a + 26.4]) {
      box(w.plain, F, u - 1.9, u + 1.9, 1.5, 4.5, 0.02, 0.06, 0x22282c, false); hangCell(k.art, hall(k, Math.round(u)), F, u, 1.6, 3.5, 2.2, 0.08);
      k.art.quad(cloth, F.p(u - 2, 2.9, 1.5), F.p(u + 2, 2.9, 1.5), F.p(u + 2, 4.7, 0.08), F.p(u - 2, 4.7, 0.08));
      for (const s of [-1, 1]) { const p: [P3, P3, P3] = [F.p(u + s * 2, 2.9, 1.5), F.p(u + s * 2, 4.7, 0.08), F.p(u + s * 2, 2.9, 0.08)]; w.plain.tri(...p, 0x8c241c); w.plain.tri(p[0], p[2], p[1], 0x8c241c); }
      sheetOf(w.plain, F, [u - 2, 4.69, 0.08], [u + 2, 4.69, 0.08], [u + 2, 2.89, 1.5], [u - 2, 2.89, 1.5], 0x9c8f80);
      box(k.lamp, F, u - 1.2, u + 1.2, 5, 5.07, 0.1, 0.24, WARM, false);
    }
    for (let u = -a + 0.5; u < a; u += 0.5) box(w.plain, F, u - 0.03, u + 0.03, 5.9, 7.7, 0.1, 0.16, BRONZE, false);
    box(w.plain, F, -a, a, 6.1, 6.2, 0.06, 0.2, BRONZE, false);
  }
  // ---- the corner north of the doors: a tall pier of limestone, a field of raised stones in a white frame, the round corner of the drive before it
  {
    const { F, l } = M[27];
    const a = l / 2;
    box(lit, F, -a + 1.4, a - 1.4, 2, 2.5, 0, 0.5, WHITE); box(lit, F, -a + 1.4, a - 1.4, 8.3, 8.8, 0, 0.5, WHITE); for (const s of [-1, 1]) box(lit, F, s > 0 ? a - 1.9 : -a + 1.4, s > 0 ? a - 1.4 : -a + 1.9, 2.5, 8.3, 0, 0.5, WHITE, false);
    weave(lit, F, -a + 1.9, a - 1.9, 2.5, 8.3, 0.02, 1.25, CREAM, 6);
    stoneBlock(lit, GATE, -11.4, -7.3, -9, -3.2, 0, 11.6, LIMESTONE, { h: 0.6, w: 1.5, lid: WHITE });
    solid(b, GATE, -11.4, -7.3, -9, -3.2, 0, 11.6, true);
  }
  yield 'aliante west wall';
  // ---- terracotta over the casino, rows of thin stones before it
  {
    const B = GATE.at(-7.4, -15.4);
    solid(b, B, -13, 12.6, -18, 0, H.main, H.block, true);
    for (const [q, m, v] of [[0, 12.8, 0], [1, 9, 12.6], [2, 12.8, 18], [3, 9, 13]] as const) {
      const S = q % 2 ? B.turn(q === 1 ? 12.6 : -13, -9, q) : B.turn(-0.2, q ? -18 : 0, q);
      wall(lit, S, -m, 0, m, 0, H.main - 0.2, H.block, CLAY); box(lit, S, -m - 0.1, m + 0.1, H.block - 0.2, H.block + 0.3, -0.4, 0.14, shade(CLAY, 0.86));
      for (const y of [11.7, 13.7]) box(w.plain, S, -m, m, y, y + 0.06, 0, 0.012, shade(CLAY, 0.7), false);
      if (v && q === 2) continue;
    }
    w.plain.flat([B.g(-13, 0), B.g(12.6, 0), B.g(12.6, -18), B.g(-13, -18)], H.block - 0.05, true, ROOF);
    plantRoom(w.plain, [B.g(-13, 0), B.g(12.6, 0), B.g(12.6, -18), B.g(-13, -18)], H.block - 0.05, 3, 3, () => true, GATE.yaw);
  }
  // ---- the strip along the northwest side: fields of cream, rusted plates, slits of glass
  for (const [i, { F, l }] of sides(low).entries()) {
    const a = l / 2;
    if (i === 9 || i === 11 || i === 12) continue; // (these lean on the garage and on the casino itself)
    plain(w, F, -a, a, 0, H.low, { c: i % 3 === 1 ? SAND : CREAM });
    if (l < 9) continue;
    const n = Math.max(1, Math.round(l / 11));
    for (let j = 0; j < n; j++) { const u = -a + ((j + 0.5) * l) / n; if (j % 2) rusted(w.plain, F, u - 2.2, u + 2.2, 0.2, 5.6, 0.14); else for (const s of [-1.6, 0, 1.6]) { box(w.plain, F, u + s - 0.42, u + s + 0.42, 1.9, 5.5, 0, 0.1, DARK, false); hangCell(k.art, hall(k, i + j), F, u + s, 2, 0.7, 3.4, 0.12); } }
  }
  yield* w.lay({ up: { glow: 0xffd6a0, night: 0.46, y: 0, reach: 8 }, night: 0.24 });
  yield 'aliante low strip';
}

// ---- the way in

function* entrance(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const C = W.canopy;
  const F = GATE;
  const D = frame(DOOR.x, DOOR.z, C.yaw);
  const r = C.half;
  // ---- the wall of dark glass with the doors in it
  const wide = 7.05;
  pierced(w.plain, D, -wide, wide, 0, H.main, [{ u: 0, w: DOOR.half * 2, y0: 0, y1: DOOR.h + 0.02 }], 0, 0x3a3532, 0.35, 0x24211f);
  hangCell(k.art, k.art.cell(300, 150, doors), D, 0, 0.02, DOOR.half * 2 + 0.3, DOOR.h + 0.06, 0.08);
  for (const s of [-1, 1]) { hangCell(k.art, hall(k, s + 1), D, s * 5.1, 0.34, 3.5, 3.2, 0.06); box(w.plain, D, s * 5.1 - 1.8, s * 5.1 + 1.8, 0, 0.34, 0, 0.2, DARK); solid(b, D, s > 0 ? DOOR.half : -wide, s > 0 ? wide : -DOOR.half, -0.4, 0.2, 0, C.under, true); }
  solid(b, D, -wide, wide, -0.4, 0.2, DOOR.h, H.main);
  box(k.metal, D, -DOOR.half - 0.2, DOOR.half + 0.2, DOOR.h + 0.08, DOOR.h + 0.3, 0, 0.4, STEEL);
  board(k, D, 'WIPE ALL FOUR', 0, DOOR.h + 0.36, 0.1, 3, 0.46);
  // ---- the canopy: steel with two fine lines, its name in white
  const roof = [F.g(-r, 0), F.g(r, 0), F.g(r, -C.deep + 0.1), F.g(-r, -C.deep + 0.1)];
  steelRoof(w, roof, C.under, C.top, 0x8f9aa6, 2.6);
  box(k.lamp, F, -r + 0.3, r - 0.3, C.under - 0.05, C.under - 0.01, -0.5, -0.3, 0xfff0d0, false);
  raised(k, F, words('CASINO', SANS_FONT, 7.4, 0.98), 0, 4.84, 0.04, 0.24, 0xffffff, 0x4b5560);
  // ---- over it the raised stones in a white frame, the house's stone behind
  const [v0, v1] = [-15.4, -0.7];
  box(lit, F, -r, r, C.top, H.panel, v0, v1 - 0.3, CREAM, false); w.plain.flat([F.g(-r, v1), F.g(r, v1), F.g(r, v0), F.g(-r, v0)], H.panel + 0.3, true, ROOF);
  solid(b, F, -r, r, v0, v1, C.top, H.panel + 0.3, true);
  weave(lit, F, -r + 0.7, r - 0.7, C.top + 0.5, H.panel - 0.4, v1 - 0.3, 1.16, CREAM, 1, 0.42);
  for (const [y, h] of [[C.top, 0.5], [H.panel - 0.4, 0.7]] as const) box(lit, F, -r - 0.1, r + 0.1, y, y + h, v1 - 0.3, v1 + 0.3, WHITE); for (const s of [-1, 1]) box(lit, F, s > 0 ? r - 0.7 : -r - 0.1, s > 0 ? r + 0.1 : -r + 0.7, C.top, H.panel, v1 - 0.3, v1 + 0.3, WHITE, false);
  for (const s of [1, 3]) weave(lit, F.turn(s === 1 ? r : -r, (v0 + v1) / 2, s), -6.6, 6.6, H.main + 0.2, H.panel - 0.2, 0, 1.2, CREAM, s);
  // ---- what it stands on: four posts of steel; rusted plates at its right
  for (const s of [-1, 1]) for (const v of [-0.9]) { const [x, z] = F.g(s * (r - 0.5), v); k.metal.post(x, z, 0.17, 0, C.under, 0x59616a, 10); b.collider(x - 0.17, x + 0.17, z - 0.17, z + 0.17, 0, C.under, true); }
  rusted(w.plain, F.at(0, -1.4), r + 0.1, r + 3, 0, C.top, -0.2, 0.3); rusted(w.plain, F.turn(0, -1.6, 2), -r - 3, -r - 0.1, 0, C.top, -0.2, 0.3); solid(b, F, r + 0.1, r + 3, -1.8, -1.2, 0, C.top, true);
  solid(b, F, r - 0.06, r + 0.1, -8, -1.6, 0, C.under, true); box(w.plain, F, r - 0.06, r + 0.1, 0, C.under, -8, -1.6, RUST, false);
  b.light(0xffe0b0, 9, 22, ...F.p(0, 3.9, -3.6), 0); b.light(0xffe0b0, 6, 18, ...F.p(0, 3.6, 6.4), 0);
  yield* w.lay({ up: { glow: 0xffe0b0, night: 0.56, y: C.top, reach: 7 }, night: 0.3 });
  // ---- brick to the kerb, the kerb red: nobody stops here
  const court = near(W.court, O);
  deck(b, court, 0.02, '#9c5f4a', '#7e4938', 0.8);
  deck(b, [F.g(-r, 0.3), F.g(r, 0.3), F.g(r, -C.deep), F.g(-r, -C.deep)], 0.024, '#a89c8c', '#8c8172', 1.2);
  for (let i = 3; i < court.length - 1; i++) { const [p, q] = [court[i], court[i + 1]]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); box(w.plain, new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0])), -l / 2, l / 2, 0, 0.1, -0.13, 0.13, 0xb02a24, false); }
  for (const [u, v] of [[-5, 4.4], [5, 4.4], [-5.6, 9.6], [6.6, 8.6]] as const) { const [x, z] = F.g(u, v); k.metal.post(x, z, 0.44, 0, 0.56, 0x2c2a2a, 14, 0.56); agave(w.plain, x, z, 0.7, u, 0.5); b.collider(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 0, 0.7, true); }
  for (const [u, v] of [[-6.4, 6.6], [6.6, 6], [-2.4, 12.6]] as const) { const [x, z] = F.g(u, v); k.metal.post(x, z, 0.06, 0, 3.5, DARK, 8); k.metal.post(x, z, 0.34, 3.5, 3.56, DARK, 12); k.lamp.post(x, z, 0.16, 3.44, 3.5, WARM, 8); b.collider(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, 3.5, true); }
  for (const u of [-5.2, 4.8]) { const S = F.at(u, 1.5); box(k.plain, S, -1, 1, 0.38, 0.47, -0.28, 0.28, 0x7c5a3c); for (const q of [-0.75, 0.75]) box(k.plain, S, q - 0.1, q + 0.1, 0, 0.38, -0.24, 0.24, DARK, false); solid(b, S, -1, 1, -0.28, 0.28, 0, 0.47); b.seat({ kind: 'bench', x: S.x, y: 0, z: S.z, h: 0.47, yaw: S.yaw, furniture: true, reach: 1.5 }); }
  { const S = F.at(5.6, -6.2, -Math.PI / 2); box(k.plain, S, -0.7, 0.7, 0, 1.08, -0.3, 0.3, RUST); box(k.plain, S, -0.8, 0.8, 1.08, 1.15, -0.38, 0.38, WHITE); solid(b, S, -0.8, 0.8, -0.38, 0.38, 0, 1.15, true); board(k, S, 'VALET\nHE TAKES TIPS, NOT BOATS', 0, 0.3, 0.32, 1.3, 0.6); }
  const who = (u: number, v: number, yaw: number, pose: 'talk' | 'pockets' = 'talk') => ({ x: F.g(u, v)[0], y: 0, z: F.g(u, v)[1], yaw: F.yaw + yaw, pose });
  standers(b, 'aliante-door', [who(6.5, -6.2, -Math.PI / 2, 'pockets'), who(-2.8, 3.2, 1.2), who(-1.7, 3.6, -1.7)]);
  yield* w.lay({ night: 0.3 });
  yield 'aliante entrance';
}

// ---- the roof over the hotel's drive, the rooms behind it, the two side entrances

function* porches(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const P = W.porch;
  const L = TOWER;
  const ring = P.ring.map(([u, v]) => L.g(u, v));
  steelRoof(w, ring, P.under, P.top, 0xe2e4e4, 4);
  // ---- the rooms at the hotel's foot: glass between cream piers, a broad wall of tan stone over them
  const rooms: P2[] = [L.g(-38.65, 0), L.g(-64.4, 0), L.g(-73.5, 0), L.g(-73.5, -T.north.e0), L.g(-40.3, -T.north.e0), L.g(-38.65, -T.south.e0)];
  footprintColliders(b, rooms, 0, H.lobby); w.plain.flat(rooms, H.lobby, true, ROOF);
  const R = L.at(-51.5, 0);
  plain(w, R, -12.9, 12.9, 0, H.lobby, { joint: 8.6 });
  for (const [i, u] of [-9.4, -3.1, 3.1, 9.4].entries()) { hangCell(k.art, hall(k, i), R, u, 0.5, 5.4, 3.7, 0.2); box(w.plain, R, u - 2.8, u + 2.8, 4.2, 4.36, 0, 0.34, BRONZE, false); }
  stoneBlock(lit, R, -1.2, 1.2, 0, 1, 0, 8.6, LIMESTONE, { h: 0.6, w: 1.2, lid: WHITE }); solid(b, R, -1.2, 1.2, 0, 1, 0, 8.6, true);
  board(k, R, 'HOTEL GUESTS: THE FRONT DESK\nIS BEHIND THE CASINO DOORS', 0, 1.5, 1.04, 2.1, 0.8);
  wall(lit, L.turn(-38.65, -3.1, 1), -3.1, 0, 3.1, 0, 0, H.lobby, CREAM); wall(lit, L.at(-68.9, 0), -4.6, 0, 4.6, 0, H.main - 0.2, H.main, CREAM);
  // ---- its west edge with the name on it; a pylon of split stone at one end, dark red piers with lamps on them
  const [c0, c1] = [L.g(-46.8, 27.7), L.g(-64.9, 16.3)];
  const E = new Frame((c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2, yawOf([-(c0[1] - c1[1]) / Math.hypot(c0[0] - c1[0], c0[1] - c1[1]), (c0[0] - c1[0]) / Math.hypot(c0[0] - c1[0], c0[1] - c1[1])]));
  raised(k, E, words('HOTEL', SANS_FONT, 5, 0.86), 0, 5.3, 0.04, 0.24, 0xffffff, 0x5a6470);
  stoneBlock(lit, E, -12.2, -9.8, -3.6, 0.5, 0, 8.4, LIMESTONE, { h: 0.6, w: 1.3, lid: WHITE }); solid(b, E, -12.2, -9.8, -3.6, 0.5, 0, 8.4, true);
  for (const [u, v, a, c] of [[7.8, -2.1, 1.7, 0.4], [-2.4, -1.7, 1.2, 0.35]] as const) { box(w.plain, E, u - a, u + a, 0, P.under, v - c, v + c, WINE, false); solid(b, E, u - a, u + a, v - c, v + c, 0, P.under, true); for (const s of [0, 2]) { const S = E.turn(u, v, s); box(k.lamp, S, -0.5, 0.5, 2.1, 2.9, c, c + 0.05, 0xffc070, false); } }
  for (const u of [-60.6, -44.4]) { const [x, z] = L.g(u, 9.6); w.plain.post(x, z, 0.3, 0, P.under, WINE, 12); b.collider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, P.under, true); }
  deck(b, [L.g(-64.6, 0.2), L.g(-64.6, 9.6), L.g(-58, 11.2), L.g(-46, 11.2), L.g(-39.4, 11.4), L.g(-39.4, 0.2)], 0.02, '#a0705a', '#84543f', 0.9);
  for (const [u, v] of [[-57, 8.6], [-49, 8.6]] as const) { const S = L.at(u, v); box(k.metal, S, -0.55, 0.55, 0.16, 0.24, -0.32, 0.32, 0xc9a45c, false); for (const s of [-0.5, 0.5]) { k.metal.bar(S.p(s, 0.24, 0), S.p(s, 1.5, 0), 0.05, 0xd8b46a); } k.metal.bar(S.p(-0.5, 1.5, 0), S.p(0.5, 1.5, 0), 0.05, 0xd8b46a); box(k.plain, S, -0.38, 0.14, 0.24, 0.66, -0.22, 0.22, u < -50 ? 0x2c4a5a : 0x7a2c28); solid(b, S, -0.56, 0.56, -0.33, 0.33, 0, 1.5, true); }
  b.light(0xffd8a0, 9, 26, ...L.p(-54, 4.3, 12), 0);
  yield* w.lay({ up: { glow: 0xffd6a0, night: 0.5, y: 0, reach: 7 }, night: 0.3 });
  yield 'aliante hotel drive';
  // ---- the two sheds: steel roofs on dark posts; a board says which door to take
  for (const [i, shed] of W.sheds.entries()) {
    const g = near(shed, O);
    steelRoof(w, g, 4.6, 5.5, 0x8f9aa6, 4.2);
    const [cx, cz] = [g.reduce((s, p) => s + p[0], 0) / 4, g.reduce((s, p) => s + p[1], 0) / 4];
    for (const [x, z] of g) { const [px, pz] = [x + (cx - x) * 0.09, z + (cz - z) * 0.09]; box(w.plain, new Frame(px, pz, 0), -0.3, 0.3, 0, 4.6, -0.3, 0.3, RUST, false); b.collider(px - 0.3, px + 0.3, pz - 0.3, pz + 0.3, 0, 4.6, true); }
    const all = sides(i ? near(W.main, O) : near(W.low, O));
    const { F } = i ? all[4] : all[2];
    for (const s of [-1, 0, 1]) hangCell(k.art, hall(k, s + 1), F, s * 4.3, 0.3, 4, 3.4, 0.2);
    for (const u of [-6.5, -2.15, 2.15, 6.5]) box(w.plain, F, u - 0.16, u + 0.16, 0, 4.4, 0.02, 0.4, DARK, false); box(w.plain, F, -6.6, 6.6, 3.8, 4.1, 0.02, 0.44, STEEL, false); box(w.plain, F, -6.6, 6.6, 0, 0.3, 0.02, 0.34, DARK, false);
    board(k, F, i ? 'EXIT ONLY. ENTER BY THE WEST DOOR.\nIT IS A NICE WALK. IT IS ALSO A LONG ONE.' : 'NO DOOR ON THIS SIDE\nTHE BIG SIGN THAT SAYS CASINO KNOWS WHERE', 0, 4.14, 0.5, 6.4, 0.42);
    deck(b, [0, 1, 2, 3].map((n): P2 => [g[n][0] + (g[n][0] - cx) * 0.04, g[n][1] + (g[n][1] - cz) * 0.04]), 0.02, '#a89c8c', '#8c8172', 1.2);
  }
  yield* w.lay({ night: 0.3 });
  yield 'aliante sheds';
}

// ---- the garage and the cinema

function* east(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const ring = near(W.garage, O);
  const masts = [0.18, 0.5, 0.82].flatMap((s) => [0.1, 0.3, 0.5, 0.7, 0.9].map((t): P2 => [-672 + 184 * t - O.x, -19900 + 72 * s - O.z]));
  garage(w, { ring, decks: H.decks, pitch: H.pitch, wall: 0xc9c1b0, edge: WHITE, step: 9.2, shut: (x, z) => z + O.z > -19824.4 && x + O.x < -528, masts });
  shaft(w, frame(-668, -19829, 0), 3, 3.6, 16.4, CREAM, WHITE); shaft(w, frame(-470, -19830, 0), 3, 3.6, 16.4, CREAM, WHITE); shaft(w, frame(-670, -19893, 0), 2.8, 3, 16, CREAM, WHITE);
  ramp(w, near(W.ramp, O), 6.2, H.pitch, 0xc9c1b0, WHITE);
  {
    const [p, q] = [W.ramp[0], W.ramp[1]];
    const G = frame(p[0] - (q[0] - p[0]) * 0.06, p[1] - (q[1] - p[1]) * 0.06, yawOf([-(q[0] - p[0]) / 12.3, -(q[1] - p[1]) / 12.3]));
    for (const s of [-1, 1]) box(k.plain, G, s * 3.3 - 0.2, s * 3.3 + 0.2, 0, 1.1, -0.2, 0.2, 0xe0b040, false);
    box(k.plain, G, -3.2, 3.2, 0.92, 1.04, -0.05, 0.05, 0xf0ece0); for (let i = 0; i < 6; i++) box(k.plain, G, -2.9 + i * 1.1, -2.4 + i * 1.1, 0.915, 1.045, -0.056, 0.056, 0xc8322c, false);
    board(k, G, 'UPPER DECKS FULL\nALL 3,300. NICE TRY.', 0, 1.14, 0.06, 2.8, 0.8); solid(b, G, -3.5, 3.5, -0.3, 0.3, 0, 2.4, true);
  }
  for (const [F, u] of [[frame(-459, -19852, Math.PI / 2), 0], [frame(-600, -19910.2, Math.PI), 0]] as const) { box(lit, F, u - 6, u + 6, 9.4, 11.5, 0.3, 0.52, 0x2c7a4a); raised(k, F, words('PARKING', SANS_FONT, 9, 1.2), u, 10.45, 0.52, 0.14, 0xffffff, 0x1f4a30); }
  yield* w.lay({ up: { glow: 0xffd2a0, night: 0.3, y: 0, reach: 12 }, night: 0.24 });
  yield 'aliante garage';
  // ---- the cinema: three steps of cream and sand, a band of blue, posters by the walk along the south side
  const hall2 = near(W.cinema, O);
  footprintColliders(b, hall2, 0, H.cinema); w.plain.flat(hall2, H.cinema - 0.4, true, ROOF); plantRoom(w.plain, hall2, H.cinema - 0.4, 14, 8);
  for (const [i, { F, l }] of sides(hall2).entries()) {
    const a = l / 2;
    if (i === 12) continue; // (the casino's wall)
    plain(w, F, -a, a, i === 10 || i === 11 ? H.main - 0.3 : 0, H.cinema, { c: i % 2 ? SAND : CREAM });
    if (l < 6 || i === 10 || i === 11) continue;
    box(lit, F, -a, a, 6.6, 7.5, 0, 0.1, 0x2c5a7c, false); box(k.lamp, F, -a, a, 6.5, 6.57, 0.1, 0.16, 0x7ad0ff, false);
    const south = F.z + O.z > -19736;
    const n = Math.max(1, Math.round(l / 8));
    for (let j = 0; j < n; j++) { const u = -a + ((j + 0.5) * l) / n; if (south) { hangCell(k.art, poster(k, i + j), F, u, 1.9, 1.95, 2.9, 0.22); box(k.lamp, F, u - 0.8, u + 0.8, 4.92, 5, 0.2, 0.34, WARM, false); } else if (j % 2) rusted(w.plain, F, u - 2, u + 2, 0.2, 5.8, 0.14); }
  }
  {
    const F = sides(hall2)[8].F.at(0, 0); // (the long front to the freeway has the sign on its east corner)
    const S = frame(-437, -19709, 0);
    box(lit, S, -6.4, 6.4, 7.6, 12.6, -0.4, 0.9, CLAY); raised(k, S, words('REGAL 16', SANS_FONT, 10.4, 1.9), 0, 10.1, 0.9, 0.24, 0xfff2d8, 0x5a2c1a); solid(b, S, -6.4, 6.4, -0.4, 0.9, 7.6, 12.6, true);
    board(k, F, 'PREVIEWS STILL RUNNING. DOORS OPEN WHEN THEY END.', 0, 5.3, 0.24, 6.6, 0.44);
  }
  yield* w.lay({ up: { glow: 0xffd2a0, night: 0.38, y: 0, reach: 9 }, night: 0.26 });
  yield 'aliante cinema';
}

// ---- the road signs

function* signs(w: Works): Generator<string> {
  const { b, k, lit } = w;
  for (const [n, S] of W.signs.entries()) {
    const F = frame(S.x, S.z, yawOf(S.out));
    const [a, t] = [S.half, S.top];
    const d = 0.85;
    const g = (a * 2) / 11.6; // (how much larger than the one by the light)
    // a slab of cream in three steps, a foot of stone
    box(lit, F, -a, a, 0, t - 1.4 * g, -d, d, CREAM); box(lit, F, -a + 2 * g, a, t - 1.4 * g, t, -d, d, SAND); box(lit, F, -a + 0.1, a - 0.1, t - 1.4 * g, t - 0.5 * g, -d + 0.1, d - 0.1, CREAM);
    stoneBlock(lit, F, -a - 0.3, a + 0.3, -d - 0.3, d + 0.3, 0, 2.2, LIMESTONE, { h: 0.55, w: 1.4, lid: WHITE });
    solid(b, F, -a - 0.3, a + 0.3, -d - 0.3, d + 0.3, 0, t, true);
    const screen = once(k, 'screen', 320, 172, (c, x, y, dark) => {
      const s = c.createLinearGradient(0, 0, x, y); s.addColorStop(0, dark ? '#0f6fa8' : '#2a6484'); s.addColorStop(1, dark ? '#1aa0a8' : '#3a7c84'); c.fillStyle = s; c.fillRect(0, 0, x, y);
      for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(190,240,250,${0.1 + i * 0.03})`; c.beginPath(); c.ellipse(x * (0.3 + i * 0.13), y * (0.74 + (i % 2) * 0.09), x * 0.2, y * 0.07, -0.1, 0, 7); c.fill(); }
      c.fillStyle = dark ? '#ffb45a' : '#d8924a'; c.beginPath(); c.ellipse(x * 0.79, y * 0.52, x * 0.1, y * 0.14, 0, 0, 7); c.fill(); for (const q of [-1, 1]) { c.beginPath(); c.moveTo(x * (0.79 + q * 0.085), y * 0.46); c.lineTo(x * (0.79 + q * 0.07), y * 0.3); c.lineTo(x * (0.79 + q * 0.02), y * 0.39); c.fill(); }
      c.fillStyle = '#15202a'; for (const q of [-1, 1]) { c.beginPath(); c.ellipse(x * (0.79 + q * 0.036), y * 0.5, x * 0.026, y * 0.03, 0, 0, 7); c.fill(); } c.fillRect(x * 0.75, y * 0.485, x * 0.08, 2);
      type(c, 'POOL WEATHER', x * 0.34, y * 0.24, x * 0.56, y * 0.17, { color: '#ffffff' }); type(c, 'SAYS THE CAT', x * 0.34, y * 0.46, x * 0.52, y * 0.11, { color: '#c8f0ff' });
      for (let i = 0; i < y; i += 4) fill(c, 'rgba(0,10,20,0.13)', 0, i, x, 1);
    });
    const rows: readonly (readonly [string, number, string])[] = n ? [['THE SALTED LIME', 1.5, '#a3141f'], ['2,700 EMPTY BOTTLES', 1, '#20242a'], ['WE DID NOT DO IT ALONE', 1, '#20242a']] : [['MRKT IS OPEN', 1.5, '#a3141f'], ['FISH OF THE DAY: FISH', 1, '#20242a'], ['FOOD COURT OPEN LATE', 1, '#20242a']];
    const low = once(k, `rows${n}`, 320, 150, (c, x, y, dark) => {
      fill(c, '#3a4048', 0, 0, x, y); fill(c, dark ? '#fff8ea' : '#e8e5dd', 4, 4, x - 8, y - 8); for (let i = 1; i < 9; i++) fill(c, 'rgba(90,90,84,0.3)', 4, (i * y) / 9, x - 8, 1);
      const sum = rows.reduce((s, r) => s + r[1], 0); let at = 0;
      for (const [q, h, col] of rows) { type(c, q, x / 2, y * 0.05 + (y * 0.9 * (at + h / 2)) / sum, x * 0.88, ((y * 0.9 * h) / sum) * 0.74, { font: "bold 100px 'Arial Narrow', Arial, sans-serif", color: col }); at += h; }
    });
    for (const q of [0, 2]) {
      const X = F.turn(0, 0, q);
      // the green field with the name stands out to the left, the blue tab below it further still
      const y = t - 5.1 * g;
      box(w.plain, X, -a - 0.7, a - 1.2 * g, y, t - 0.9 * g, d, d + 0.3, 0x2f9a4e); box(k.lamp, X, -a - 0.6, a - 1.3 * g, y - 0.06, y, d + 0.05, d + 0.25, 0xbaffb0, false);
      script(k, X, -0.95 * g, y + 1.75 * g, d + 0.3, 8.6 * g, 0xffffff, 0x1c5a30);
      bird(k, X, 1.6 * g, t - 0.35 * g, d + 0.34, 5 * g, 0.16);
      box(w.plain, X, -a - 1, -a + 7.2 * g, y - 1.55 * g, y - 0.1 * g, d, d + 0.42, 0x2a78b8); raised(k, X, words('CASINO + HOTEL', SANS_FONT, 6.9 * g, 0.72 * g), -a - 0.4 + 3.55 * g, y - 0.83 * g, d + 0.42, 0.1, 0xffffff, 0x174a78);
      const s1 = y - 1.9 * g;
      const s0 = s1 - 5.2 * g;
      box(w.plain, X, -a + 0.3, a - 0.3, s0 - 0.15, s1 + 0.15, d, d + 0.12, DARK, false); hangCell(k.art, screen, X, 0, s0, a * 2 - 0.9, s1 - s0, d + 0.15);
      hangCell(k.art, low, X, 0, s0 - 4.6 * g, a * 2 - 0.9, 4.1 * g, d + 0.06);
    }
  }
  yield* w.lay({ up: { glow: 0xffe0b8, night: 0.42, y: 0, reach: 22 }, night: 0.4 });
  yield 'aliante signs';
}

// ---- the pool

function* yard(w: Works): Generator<string> {
  const { b, k, lit } = w;
  const Y = W.pool;
  const P = POOL;
  deck(b, Y.deck.map(([u, v]) => P.g(u, v)), 0.03, '#cfc6b6', '#b4a998', 2.2, UNDER_WATER);
  pool(b, 'Aliante pool', [near(Y.water, O)], { rim: SALMON });
  { const s = Y.spa; pool(b, 'Aliante spa', [[P.g(s.u - s.half, s.v + s.half), P.g(s.u + s.half, s.v + s.half), P.g(s.u + s.half, s.v - s.half), P.g(s.u - s.half, s.v - s.half)]], { rim: SALMON, water: 0x6fd4e4 }); }
  // ---- the wall round it, open by the hotel
  const fence = Y.fence.map(([u, v]) => P.g(u, v));
  for (let i = 1; i < fence.length; i++) {
    const [p, q] = [fence[i - 1], fence[i]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const F = new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0]));
    box(lit, F, -l / 2, l / 2, 0, 2, -0.14, 0.14, CREAM); box(lit, F, -l / 2, l / 2, 2, 2.14, -0.22, 0.22, WHITE); solid(b, F, -l / 2, l / 2, -0.2, 0.2, 0, 2.14, true);
    const n = Math.max(1, Math.round(l / 5)); for (let j = 0; j <= n; j++) box(lit, F, -l / 2 + (j * l) / n - 0.28, -l / 2 + (j * l) / n + 0.28, 0, 2.3, -0.28, 0.28, SAND, false);
  }
  {
    const [p, q] = [fence[0], P.g(-37.6, -43)];
    const G = new Frame((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(-(q[1] - p[1]), q[0] - p[0]) + Math.PI);
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
    for (const s of [-1, 1]) { box(lit, G, s * (l - 0.3) - 0.3, s * (l - 0.3) + 0.3, 0, 3, -0.3, 0.3, RUST, false); solid(b, G, s * (l - 0.3) - 0.3, s * (l - 0.3) + 0.3, -0.3, 0.3, 0, 3, true); }
    box(lit, G, -l, l, 3, 3.5, -0.34, 0.34, STEEL); for (const X of [G, G.turn(0, 0, 2)]) board(k, X, 'POOL\nNO DIVING, NO SHEDDING', 0, 3.04, 0.36, 3, 0.44);
  }
  // ---- planters of cream with a salmon rim, a date palm in each
  const tubs: P2[] = [[-6.1, -12.6], [6.1, -12.6], [-6.1, 12.6], [6.1, 12.6], [-12.4, -14], [-12.4, -3], [-12.4, 7.4], [11.6, -12.4], [11.6, 0], [11.6, 11.4], [-2.4, -26], [5.4, -27]];
  for (const [u, v] of tubs) {
    const S = P.at(u, v);
    const m = Math.abs(u) < 7 && v > -20 ? 1.4 : 1.6;
    for (let q = 0; q < 4; q++) { const X = S.turn(0, 0, q); box(lit, X, -m, m, 0, 0.66, m - 0.28, m, CREAM, false); box(w.plain, X, -m - 0.06, m + 0.06, 0.66, 0.76, m - 0.36, m + 0.06, SALMON, false); }
    w.plain.flat([S.g(-m, -m), S.g(-m, m), S.g(m, m), S.g(m, -m)], 0.56, true, 0x4a3828); solid(b, S, -m, m, -m, m, 0, 0.76, true);
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + u; const [x, z] = S.g(Math.cos(a) * 0.86, Math.sin(a) * 0.86); agave(w.plain, x, z, 0.62 + (i % 3) * 0.08, i * 1.3, 0.56, GRASS, 13); }
  }
  yield 'aliante pool';
  // ---- cabanas along the south side: cream houses with orange curtains, a number over each
  const numbers = (n: number) => once(k, `number${n}`, 34, 34, (g, x, y) => { fill(g, '#f4f2ec', 0, 0, x, y); fill(g, '#2a4a9c', 2, y * 0.78, x - 4, y * 0.16); type(g, String(n), x / 2, y * 0.42, x * 0.8, y * 0.66, { color: '#2a4a9c' }); });
  const curtainCell = once(k, 'curtain', 40, 90, (g, x, y, dark) => { for (let i = 0; i < 8; i++) fill(g, i % 2 ? (dark ? '#c8641c' : '#d0702c') : dark ? '#f09040' : '#ea8a40', (i * x) / 8, 0, x / 8 + 1, y); });
  for (const [i, [u, v, q]] of ([[14.2, -21.6, 3], [14.2, -14.6, 3], [14.2, -7.4, 3], [14.2, -0.4, 3], [14.2, 6.8, 3], [14.2, 13.8, 3], [-17.6, -12, 1], [-15.4, 0.4, 1]] as const).entries()) {
    const S = P.turn(u, v, q);
    const [a, c] = [2.1, 1.5];
    box(lit, S, -a, a, 0, 2.5, -c, -c + 0.14, CREAM, false); for (const s of [-1, 1]) { box(lit, S, s > 0 ? a - 0.4 : -a, s > 0 ? a : -a + 0.4, 0, 2.5, c - 0.4, c, CREAM, false); box(lit, S, s > 0 ? a - 0.12 : -a, s > 0 ? a : -a + 0.12, 0, 2.5, -c, c - 0.4, SAND, false); hangCell(k.art, curtainCell, S, s * (a - 0.66), 0.04, 0.5, 2.44, c - 0.1); hangCell(k.art, curtainCell, S.turn(0, 0, 2), s * (a - 0.66), 0.04, 0.5, 2.44, -c + 0.12); }
    box(lit, S, -a - 0.12, a + 0.12, 2.5, 3.2, -c - 0.12, c + 0.12, TAN); hangCell(k.art, numbers(i + 1), S, 0, 2.62, 0.46, 0.46, c + 0.14);
    box(k.plain, S, -a + 0.3, a - 0.3, 0.1, 0.42, -c + 0.2, -c + 1, 0x35302c); box(k.plain, S, -a + 0.34, a - 0.34, 0.42, 0.56, -c + 0.24, -c + 1, ORANGE); box(k.plain, S, -a + 0.3, a - 0.3, 0.42, 0.95, -c + 0.14, -c + 0.3, 0x9c3c1c);
    box(k.lamp, S, -0.3, 0.3, 2.4, 2.46, -0.3, 0.3, WARM);
    solid(b, S, -a, a, -c, -c + 1, 0, 0.56); solid(b, S, -a, a, -c, -c + 0.14, 0, 3.2, true); for (const s of [-1, 1]) solid(b, S, s > 0 ? a - 0.14 : -a, s > 0 ? a : -a + 0.14, -c, c, 0, 3.2, true); solid(b, S, -a, a, -c, c, 2.5, 3.2);
    const [x, z] = S.g(0, -c + 0.7); b.seat({ kind: 'cabana', x, y: 0, z, h: 0.56, yaw: S.yaw, furniture: true, reach: 1.7 });
  }
  // ---- daybeds under canvas on dark posts
  for (const [u, v] of [[-12.6, -8.6], [-12.4, 2.2], [3, -21.4], [-5.4, -21]] as const) {
    const S = P.at(u, v);
    for (const [p, q] of [[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]] as const) { box(k.plain, S, p - 0.06, p + 0.06, 0, 2.5, q - 0.06, q + 0.06, DARK, false); for (const [o, d] of [[-Math.sign(p), 0], [0, -Math.sign(q)]] as const) box(k.plain, S, Math.min(p, p + o * 0.34), Math.max(p, p + o * 0.34) + 0.02, 0.5, 2.44, Math.min(q, q + d * 0.34), Math.max(q, q + d * 0.34) + 0.02, 0xc9b08c, false); }
    box(k.plain, S, -1.2, 1.2, 2.5, 2.6, -1.2, 1.2, DARK); box(k.plain, S, -1.05, 1.05, 0.06, 0.36, -1.05, 1.05, DARK); box(k.plain, S, -1, 1, 0.36, 0.52, -1, 1, ORANGE); k.plain.bar(S.p(-0.9, 0.62, -0.8), S.p(0.9, 0.62, -0.8), 0.24, 0x3a2620);
    solid(b, S, -1.1, 1.1, -1.1, 1.1, 0, 0.52); solid(b, S, -1.2, 1.2, -1.2, 1.2, 2.5, 2.6); const [x, z] = S.g(0, 0); b.seat({ kind: 'lounger', x, y: 0, z, h: 0.52, yaw: S.yaw, furniture: true, reach: 1.8 });
  }
  // ---- orange loungers in rows, their feet to the water
  const rows: (readonly [number, number, number, boolean])[] = [];
  const put = (u: number, v: number, turn: number, over: boolean): void => { const [x, z] = P.g(u, v); rows.push([x, z, P.yaw + turn, over]); };
  for (let i = 0; i < 5; i++) { put(9, -6.2 + i * 3.1, -Math.PI / 2, i % 2 === 0); put(-9.3, -6.2 + i * 3.1, Math.PI / 2, i % 2 === 1); }
  for (const v of [-17.4, 17.4]) { put(8.8, v * 0.94, -Math.PI / 2, v > 0); put(-8.8, v * 0.94, Math.PI / 2, v < 0); }
  for (const u of [-1.9, 1.5]) { put(u, -20.2 + (u > 0 ? 0 : 0), 0, u > 0); }
  put(7.6, -32, Math.PI, true); put(3.4, -33, Math.PI, false);
  loungers(w, rows, ORANGE, ORANGE);
  // ---- the bar on the hotel's foot: a tan block over an open counter, blades of steel, rusted plates beside it
  const B = P.at(Y.bar.u, -43.3 + Y.bar.deep);
  const [a, c, h] = [Y.bar.half, Y.bar.deep, Y.bar.high];
  for (const s of [-1, 1]) { box(lit, B, s > 0 ? a - 0.5 : -a, s > 0 ? a : -a + 0.5, 0, 3.1, -c, 0, TAN, false); solid(b, B, s > 0 ? a - 0.5 : -a, s > 0 ? a : -a + 0.5, -c, 0, 0, 3.1, true); }
  box(lit, B, -a, a, 3.1, h, -c, 0.3, TAN); solid(b, B, -a, a, -c, 0.3, 3.1, h, true); rusted(w.plain, B, a, a + 2.2, 0, h - 0.6, -0.3, 0.3); solid(b, B, a, a + 2.2, -0.4, 0, 0, h - 0.6, true);
  for (const y of [2.6, 2.86]) box(k.metal, B, -a - 0.5, a + 0.5, y, y + 0.1, 0.5, 1.4, 0xc4c9cc); for (const u of [-3.4, 0, 3.4]) box(k.metal, B, u - 0.05, u + 0.05, 2.6, 3.3, 0.3, 1.3, 0xc4c9cc, false);
  raised(k, B, words('POOL BAR', NARROW_FONT, 3.4, 0.62), 0, 4.25, 0.3, 0.16, 0xff7a3a, 0x6a2c14);
  hangCell(k.art, once(k, 'shelves', 260, 74, (g, x, y, dark) => { fill(g, dark ? '#e8b06a' : '#8f7656', 0, 0, x, y); for (let i = 0; i < 44; i++) fill(g, ['#2a8fa0', '#c8502a', '#f0e8d0', '#e2a03a', '#4a8a5a'][(i * 7) % 5], 6 + (i % 22) * 11.4, 8 + Math.floor(i / 22) * 25, 5, 16); for (const s of [24, 49]) fill(g, '#4a3420', 0, s, x, 3); fill(g, '#2c2018', 0, y * 0.8, x, y * 0.2); }), B, 0, 1, a * 2 - 1.2, 1.9, -c + 0.1);
  box(w.plain, B, -a + 0.5, a - 0.5, 0, 1.04, -0.6, -0.1, 0x8a4a30, false); box(k.plain, B, -a + 0.5, a - 0.5, 1.04, 1.12, -0.7, 0.3, WHITE); solid(b, B, -a + 0.5, a - 0.5, -0.7, 0.3, 0, 1.12, true); box(k.lamp, B, -a + 0.7, a - 0.7, 3.02, 3.08, -1.6, -1.4, WARM);
  for (let i = 0; i < 6; i++) { const [x, z] = B.g(-3.6 + i * 1.44, 0.9); k.metal.post(x, z, 0.05, 0, 0.72, DARK, 6); k.plain.post(x, z, 0.21, 0.72, 0.8, ORANGE, 10); b.seat({ kind: 'stool', x, y: 0, z, h: 0.8, yaw: B.yaw + Math.PI, furniture: true, reach: 1.4 }); }
  standers(b, 'aliante-pool-bar', [{ x: B.g(-1.2, -1.5)[0], y: 0, z: B.g(-1.2, -1.5)[1], yaw: B.yaw, pose: 'talk' }]);
  const [t0, t1] = [B.g(-3.8, 1.5), B.g(3.8, 1.5)];
  b.shopSpots.push({ kind: 'bar', catalog: 'aliante-pool', position: b.toWorld(t0[0], 0, t0[1]), end: b.toWorld(t1[0], 0, t1[1]), radius: 1.8, label: 'Resort Pool Bar (Aliante)', hint: 'something frozen, a lemonade, a towel with a past' });
  sitters(b, (s) => s.kind === 'lounger' || s.kind === 'stool' || s.kind === 'bench', (i) => i % 5 === 1);
  // ---- the hotel's foot behind it: a terrace's wall, the band of blue glass over its roof
  {
    const F = TOWER.at(-19.3, 0);
    const ring: P2[] = [TOWER.g(-38.65, 0), TOWER.g(0, 0), TOWER.g(0, -T.south.e0), TOWER.g(-38.65, -T.south.e0)];
    footprintColliders(b, ring, 0, H.podium); w.plain.flat(ring, H.podium, true, PAVE);
    plain(w, F, -19.35, 19.35, 0, H.podium, { c: CREAM }); wall(lit, TOWER.turn(0, -T.south.e0 / 2, 1), -T.south.e0 / 2, 0, T.south.e0 / 2, 0, 0, H.podium, CREAM);
    const Q = TOWER.at(-15, -T.south.e0);
    box(w.plain, Q, -17, 17, 5.3, 8, 0.02, 0.1, 0x1b5a66, false); for (let i = 0; i < 17; i++) hangCell(k.art, once(k, 'band', 40, 52, (g, x, y, dark) => { const s = g.createLinearGradient(0, 0, x * 0.5, y); s.addColorStop(0, dark ? '#2c6a74' : '#9ad4d8'); s.addColorStop(1, dark ? '#183c44' : '#3c939c'); g.fillStyle = s; g.fillRect(0, 0, x, y); }), Q, -16 + i * 2, 5.4, 1.9, 2.5, 0.12);
    for (const u of [-16, -10, 6, 14]) { hangCell(k.art, hall(k, u + 20), F, u, 0.3, 4.4, 2.8, 0.2); box(w.plain, F, u - 2.4, u + 2.4, 3.1, 3.3, 0, 0.5, BRONZE); }
  }
  yield* w.lay({ up: { glow: 0xffc680, night: 0.5, y: 0, reach: 6 }, night: 0.3 });
  yield 'aliante yard';
}

// ---- the drives, what grows

function* grounds(w: Works, blocked: Blocked): Generator<string> {
  const { b, k } = w;
  for (const d of W.drives) driveway(b, near(d.line, O), d.wide);
  const P = (u: number, v: number): P2 => { const [x, z] = POOL.g(u, v); return [x + O.x, z + O.z]; };
  const median: P2[] = [[-793.4, -19873], [-791.6, -19874], [-778.2, -19850.8], [-759.6, -19819], [-760.9, -19818.2], [-779.8, -19849.8]];
  const bank: P2[] = [[-776.65, -19703.95], [-787.32, -19723.42], [-791.4, -19722], [-790, -19710], [-786.4, -19697.6], [-779, -19700.8], [-771, -19698.6]];
  const strip: P2[] = [[-757.2, -19681], [-764, -19674.4], [-753, -19660.6], [-744.6, -19651.6], [-740.4, -19651.2], [-741.6, -19656]];
  const north: P2[] = [[-722.6, -19794.88], [-676.36, -19820], [-678.06, -19824.12], [-680, -19824.6], [-700, -19822.6], [-712, -19818], [-728, -19808], [-737, -19802]];
  const wedge: P2[] = [[-678.2, -19826], [-699.6, -19834], [-695.6, -19855], [-691, -19873], [-684.6, -19886], [-678.2, -19890.6]];
  const east: P2[] = [[-528.3, -19804], [-528.3, -19823.4], [-506, -19823.4], [-504, -19812], [-500, -19796], [-509.6, -19793.4], [-528.3, -19793.2]];
  const east2: P2[] = [[-527.5, -19777], [-510, -19777], [-498, -19772], [-494, -19761], [-527.4, -19761]];
  const south: P2[] = [[-556.9, -19700.6], [-474, -19700.4], [-474, -19707], [-444, -19707.6], [-432, -19712.6], [-414, -19721.4], [-414, -19715], [-440, -19703], [-480, -19696.6], [-540, -19696.4]];
  gravel(b, [median, bank, strip, north, wedge, east, east2, south, [...W.pool.fence.map(([u, v]) => P(u, v)), P(6, -42.9), P(-35, -42.9)],
    [[-683, -19607], [-664, -19577], [-640, -19590], [-668, -19614]], [[-884, -19657], [-874, -19667], [-862, -19655], [-870, -19647]], [[-779, -19748.4], [-788, -19750], [-791, -19738], [-787.6, -19725], [-774.6, -19732], [-778.4, -19739.4], [-777, -19744.6]]], O);
  for (const r of [median, bank]) for (const { F, l } of sides(near(r, O))) box(w.plain, F, -l / 2, l / 2, 0, 0.16, -0.14, 0.14, 0xb9b2a6, false);
  // the walk from the brick court to the hotel
  deck(b, near([[-757.8, -19681.6], [-764.6, -19675], [-763, -19673.4], [-752.4, -19659.8], [-743.6, -19650.6], [-741.4, -19652.4], [-750.4, -19661.6]], O), 0.022, '#c6bdac', '#a99f8e', 1.6);
  for (const [x, z] of [[-783.6, -19712], [-771.6, -19671], [-756, -19665.4], [-746, -19654], [-760.4, -19680.4], [-786.4, -19738.6], [-747, -19793], [-721, -19806], [-500.6, -19790], [-500.6, -19780], [-868, -19660.6], [-781, -19851], [-769, -19830]] as const) mast(w, blocked, x, z);
  for (const [u, v] of [[-22.6, -20], [-20, -4], [-16.6, 10], [13, -28], [8, -38], [-9, 20.6], [9, 22.6]] as const) pathLight(b, k, ...POOL.g(u, v), 0.8, DARK);
  const spiky: P2[] = [[-781, -19708], [-783.4, -19713], [-785.6, -19718], [-780, -19703.4], [-775.6, -19701.4], [-788.6, -19718.4], [-760.6, -19676.4], [-755.6, -19668.4], [-750.4, -19659], [-744.4, -19653.4], [-742.4, -19652.2], [-870.6, -19650.6], [-878, -19659.6], [-867.4, -19656], [-873.4, -19664], [-716, -19802], [-702, -19812], [-690, -19818], [-504.4, -19800], [-505, -19772]];
  for (const [i, [x, z]] of spiky.entries()) if (!blocked(x, z, 0.5)) agave(w.plain, x - O.x, z - O.z, 0.8 + (i % 3) * 0.2, i);
  yield* w.lay({ night: 0.28 });
  // ---- what is planted
  const rows: number[] = [];
  const add = (kind: number, x: number, z: number, h: number): void => { rows.push(kind, x, z, h); };
  const along = (kind: number, p: P2, q: P2, n: number, h: number, wild = 0): void => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5; add(kind, p[0] + (q[0] - p[0]) * t + Math.sin(i * 2.4) * wild, p[1] + (q[1] - p[1]) * t + Math.cos(i * 1.7) * wild, h * (0.88 + ((i * 7) % 5) * 0.06)); } };
  // the palms one sees before the glass: by the brick court, along the walk to the hotel, in the avenue
  for (const [x, z, h] of [[-783, -19706, 9], [-788, -19716, 8.4], [-759, -19677.6, 9.4], [-753.6, -19668, 8.4], [-747.6, -19657, 9], [-742.6, -19654.6, 7.8], [-734.6, -19616.6, 8.6], [-728, -19619, 9]] as const) add(DATE, x, z, h);
  along(LEAF, [-789, -19868.6], [-763, -19824], 7, 5); along(SHRUB, [-791, -19872], [-761, -19820.6], 16, 0.6, 0.3);
  along(HEDGE, [-777.8, -19701.6], [-788.6, -19712.4], 8, 0); along(SHRUB, [-779, -19706], [-789, -19721], 9, 0.6, 0.8); along(HEDGE, [-762.6, -19673.8], [-742.6, -19650.9], 14, 0);
  along(LEAF, [-728, -19803.6], [-688, -19821.4], 6, 4.6); along(SHRUB, [-733, -19802], [-684, -19822.6], 14, 0.64, 0.8);
  along(LEAF, [-694, -19838], [-682.4, -19880], 6, 5); along(SHRUB, [-696, -19836], [-681, -19886], 13, 0.7, 1.6);
  along(LEAF, [-522, -19818], [-508, -19798], 4, 5); along(SHRUB, [-525, -19820], [-507, -19797], 9, 0.7, 1.4); along(LEAF, [-520, -19772], [-500, -19765.6], 4, 4.8); along(SHRUB, [-524, -19774], [-498, -19764], 9, 0.7, 1);
  along(SHRUB, [-548, -19698.4], [-482, -19698.4], 15, 0.7, 0.5); along(LEAF, [-538, -19698.6], [-478, -19698.4], 5, 4.4); along(LEAF, [-468, -19705], [-420, -19718], 5, 4.4);
  along(SHRUB, [-782, -19746], [-786, -19729], 7, 0.66, 0.8); along(SHRUB, [-879, -19657], [-866, -19652], 8, 0.56, 1.6); along(SHRUB, [-674, -19590], [-652, -19590], 10, 0.7, 2.4);
  const tubs: P2[] = [[-6.1, -12.6], [6.1, -12.6], [-6.1, 12.6], [6.1, 12.6], [-12.4, -14], [-12.4, -3], [-12.4, 7.4], [11.6, -12.4], [11.6, 0], [11.6, 11.4], [-2.4, -26], [5.4, -27]];
  for (const [i, [u, v]] of tubs.entries()) { add(DATE, ...P(u, v), 9.6 + (i % 3) * 0.9); }
  // pines and shrubs between the deck and the wall
  for (const [u, v] of [[16.9, -24], [17, -18], [16.9, -11], [17, -4], [16.9, 3], [17, 10], [16.2, 16.4], [9.4, 24], [2, 26.6], [-3.4, 25.6], [-10.6, 20], [-15.8, 13], [-20.2, 4.4], [-21.4, -4], [-24.2, -18]] as const) add(PINE, ...P(u, v), 4.6 + (Math.abs(u * v) % 3) * 0.4);
  for (let i = 0; i < 11; i++) add(SHRUB, ...P(16.9, -27 + i * 4.4), 1.1); for (const [u, v] of [[12, 23], [7, 26.4], [-6, 25.2], [-13, 17.6], [-18.6, 8.6], [-21.4, 0], [-22.6, -10], [-25.8, -22]] as const) add(SHRUB, ...P(u, v), 1);
  yield* plant(b, rows.flatMap((_, i) => {
    if (i % 4) return [];
    const [kind, x, z] = [rows[i], rows[i + 1], rows[i + 2]];
    const near2 = W.signs.some((s) => Math.hypot(x - s.x, z - s.z) < (kind === SHRUB ? 1.4 : 8));
    return near2 ? [] : rows.slice(i, i + 4);
  }), O, blocked);
  yield 'aliante grounds';
}

function* all(b: DistrictBuilder, blocked: Blocked): Generator<string> {
  const w = new Works(b);
  yield* hotel(w);
  yield* house(w);
  yield* entrance(w);
  yield* porches(w);
  yield* east(w);
  yield* signs(w);
  yield* yard(w);
  yield* grounds(w, blocked);
  yield* w.k.finish();
}

export function site(road: Lanes): Site {
  const blocked: Blocked = (x, z, r) => road.blocks(x, z, r) || road.paved(x, z, 0.6);
  return { id: W.id, zone: W.zone, origin: O, site: W.site, seenFrom: 1500, paving: null, estimate: { vertices: 240000, geometryMB: 11, canvasMB: 22 }, pieces: [(b: DistrictBuilder) => all(b, blocked)] };
}
