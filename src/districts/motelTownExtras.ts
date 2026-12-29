// What only one of the motels round Fremont Street has: the Alpine's tiled front, Fergusons' silver trailers, the Villa Inn's grey box over its door.
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { hashString, makeRng } from '../streaming/rng.ts';
import type { P2, P3 } from './heroFaces.ts';
import { Faces } from './hallKit.ts';
import { Frame, box, bulbs, hangCell, leaning, solid } from './heroChapelKit.ts';
import type { Kit } from './heroChapelKit.ts';
import { clay } from './motelRowArt.ts';
import type { Motel } from './motelRowPlan.ts';
import { AL, COURT, LL, OA, OT, STRINGS, TRAILERS, V } from './motelTownPlan.ts';
import type { Front } from './motelTownPlan.ts';
import { SCRIPT, SLAB, disc, fill, type } from './placeKit.ts';
import type { Paint } from './placeKit.ts';

export type Extra = (b: DistrictBuilder, k: Kit, m: Motel) => void;

/** A front of the plan in a district's own metres. */
const framed = (q: Front, m: Motel): Frame => {
  const [x, z] = q.at(0, 0);
  return new Frame(x - m.at.x, z - m.at.z, q.yaw);
};

/** A silver trailer, `l` long: a loaf on two wheels, its door and its windows on one side, a mat before it. */
function trailer(b: DistrictBuilder, k: Kit, m: Motel, x: number, z: number, l: number, w: number, yaw: number, door: 1 | -1, r: () => number): void {
  // (u along it, v out of its door)
  const F = new Frame(x - m.at.x, z - m.at.z, yaw - Math.PI / 2).turn(0, 0, door === 1 ? 0 : 2);
  const c = [0xc3c8cb, 0xb4babd, 0xcfd2d2, 0xd9d6cc][Math.floor(r() * 4)];
  const [y0, tall, half] = [0.55, 2.2, w / 2];
  const ribs: readonly P2[] = [[0, 0.56], [0.12, 0.8], [0.45, 0.95], [0.9, 1], [l - 0.9, 1], [l - 0.45, 0.95], [l - 0.12, 0.8], [l, 0.56]];
  const loaf: readonly P2[] = [[-0.86, 0], [-1, 0.16], [-1, 0.62], [-0.86, 0.86], [-0.5, 0.98], [0, 1], [0.5, 0.98], [0.86, 0.86], [1, 0.62], [1, 0.16], [0.86, 0]];
  const at = ([u, s]: P2, [v, y]: P2): P3 => F.p(u - l / 2, y0 + tall * (0.42 + (y - 0.42) * s), v * half * s);
  for (let i = 1; i < ribs.length; i++) for (let j = 1; j < loaf.length; j++) k.metal.quad(at(ribs[i], loaf[j - 1]), at(ribs[i - 1], loaf[j - 1]), at(ribs[i - 1], loaf[j]), at(ribs[i], loaf[j]), c, 0, 0, 0, 0);
  for (const e of [0, ribs.length - 1]) for (let j = 2; j < loaf.length; j++) {
    const t = [at(ribs[e], loaf[0]), at(ribs[e], loaf[j - 1]), at(ribs[e], loaf[j])];
    if (e) k.metal.tri(t[0], t[1], t[2], c);
    else k.metal.tri(t[0], t[2], t[1], c);
  }
  box(k.plain, F, -l / 2 + 0.6, l / 2 - 0.6, 0.38, y0 + 0.06, -half * 0.8, half * 0.8, 0x3a3c3e);
  for (const u of [-0.42, 0.42]) for (const s of [-1, 1]) box(k.plain, F, u - 0.32, u + 0.32, 0, 0.64, s > 0 ? half - 0.3 : -half + 0.06, s > 0 ? half - 0.06 : -half + 0.3, 0x1b1c1e);
  // door, a step, windows with a lamp behind some of them
  const du = l * 0.16;
  box(k.metal, F, du - 0.36, du + 0.36, y0 + 0.08, y0 + 1.92, half - 0.04, half + 0.03, 0x9aa1a5);
  box(k.lamp, F, du - 0.17, du + 0.17, y0 + 1.22, y0 + 1.68, half - 0.02, half + 0.045, 0xffdca0);
  box(k.plain, F, du - 0.42, du + 0.42, 0, 0.3, half + 0.06, half + 0.5, 0x7a5a3c);
  solid(b, F, du - 0.42, du + 0.42, half + 0.06, half + 0.5, 0, 0.3, false);
  for (const [u, s] of [[-l * 0.3, 1], [-l * 0.06, 1], [l * 0.36, 1], [-l * 0.28, -1], [l * 0.2, -1]] as const) {
    const lit = r() < 0.55;
    box(lit ? k.lamp : k.plain, F, u - 0.42, u + 0.42, y0 + 1.02, y0 + 1.52, s > 0 ? half - 0.02 : -half - 0.03, s > 0 ? half + 0.03 : -half + 0.02, lit ? 0xffcf8a : 0x2a3238);
  }
  box(k.plain, F, l / 2 - 0.1, l / 2 + 0.9, 0.42, 0.5, -0.05, 0.05, 0x3a3c3e);
  solid(b, F, -l / 2, l / 2, -half, half, 0, y0 + tall * 0.95);
}

/** Long chairs in a row, their backs up. */
export function loungers(b: DistrictBuilder, k: Kit, F: Frame, at: readonly number[], c: readonly number[]): void {
  at.forEach((u, i) => {
    const w = c[i % c.length];
    box(k.plain, F, u - 0.3, u + 0.3, 0.28, 0.36, -0.5, 0.9, w);
    leaning(k.plain, F, u - 0.28, u + 0.28, [0.34, -0.5], [0.84, -0.95], w);
    for (const v of [-0.4, 0.8]) for (const s of [-0.26, 0.26]) box(k.plain, F, u + s - 0.025, u + s + 0.025, 0, 0.3, v - 0.025, v + 0.025, 0xd8d6ce, false);
    solid(b, F, u - 0.3, u + 0.3, -0.6, 0.9, 0, 0.38, false);
  });
}

/** Five yellow discs with the letters of the name, a small green star over them. */
const oasis: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#a89c80' : '#e2ddd1', 0, 0, w, h);
  const [y, r] = [h * 0.5, w * 0.082];
  [...'OASIS'].forEach((c, i) => {
    const x = w * (0.16 + i * 0.17);
    if (dark) disc(g, '#ffd86a', x, y, r * 1.12);
    disc(g, dark ? '#ffb52e' : '#f0ab2c', x, y, r);
    type(g, c, x, y + r * 0.06, r * 1.3, r * 1.3, { font: SLAB, color: dark ? '#fff6e0' : '#efe9dc' });
  });
  g.fillStyle = dark ? '#3ad0b8' : '#2a9484';
  g.beginPath();
  for (let i = 0; i < 8; i++) { const [a, s] = [(i * Math.PI) / 4, i % 2 ? 0.026 : i % 4 ? 0.06 : 0.09]; g.lineTo(w / 2 + Math.sin(a) * h * s * 2, h * 0.14 - Math.cos(a) * h * s * 1.4); }
  g.fill();
  type(g, 'AT GOLD SPIKE', w * 0.56, h * 0.88, w * 0.44, h * 0.15, { font: SCRIPT, color: dark ? '#4ae0c8' : '#2a9484' });
};
/** The stair's end wall: boards of teal, orange and grey, no two rows the same. */
const patches: Paint = (g, w, h, dark) => {
  fill(g, dark ? '#3a3b3e' : '#8d8f92', 0, 0, w, h);
  const r = makeRng(hashString('oasis-boards'));
  const hues = dark ? ['#1d6a6c', '#9a4a1c', '#4a4c50', '#2a2c30', '#247c7c', '#6a6c6e'] : ['#3fb4b2', '#d9743a', '#8d8f92', '#55585c', '#56c4c0', '#b9bab8'];
  const cols = 9;
  for (let i = 0; i < cols; i++) for (let y = -r() * h * 0.14; y < h;) { const l = h * (0.1 + r() * 0.14); fill(g, hues[Math.floor(r() * hues.length)], (i * w) / cols + 1.5, y + 1.5, w / cols - 3, l - 3); y += l; }
};
function goldSpikeOasis(b: DistrictBuilder, k: Kit, m: Motel): void {
  const [A, T] = [framed(OA, m), framed(OT, m)];
  // the front with the name stands higher than its roof, washed by lamps on the canopy
  box(k.plain, A, 0.1, 8.1, 3.1, 7.3, -0.2, 0.12, 0xe2ddd1);
  hangCell(k.art, k.art.cell(620, 320, oasis), A, 4.1, 3.15, 7.9, 4.05, 0.14);
  for (const u of [1.4, 3.2, 5, 6.8]) box(k.metal, A, u - 0.1, u + 0.1, 3.1, 3.24, 0.9, 1.2, 0x3a3c3e, false);
  b.light(0xffd890, 6, 11, ...A.p(4.1, 4.2, 2.6), 0);
  hangCell(k.art, k.art.cell(400, 380, patches), T, 4.36, 0.05, 8.6, 8.6, 0.06);
  // tall white fins between the boards and the galleries
  for (const u of [9.3, 10.3, 11.3, 12.3]) { box(k.plain, T, u - 0.16, u + 0.16, 0, 8.4, -1.5, -0.2, 0xf0efec); solid(b, T, u - 0.16, u + 0.16, -1.5, -0.2, 0, 8.4); }
  // long chairs on the deck, orange and white
  loungers(b, k, framed(OA, m).at(-6.4, -5.6).turn(0, 0, 3), [0, 1.25, 2.5, 3.75, 5], [0xf0efec, 0xd9743a]);
  b.light(0x6ae0e0, 5, 16, ...framed(OA, m).p(-12, 1.6, -7), 0);
}

export const TOWN_EXTRA: Readonly<Record<string, Extra>> = {
  'gold-spike-oasis': goldSpikeOasis,
  /** Two storeys of orange tiles that lean back over a brown foot, three windows let into them. */
  alpine: (b, k, m) => {
    const F = framed(AL, m);
    const W = new Frame(AL.at(0, 0)[0], AL.at(0, 0)[1], AL.yaw);
    const tiles = new Faces(m.at);
    const [y0, y1, back] = [2.86, 8.95, -1.5];
    const up = Math.hypot(back, y1 - y0) / 4;
    tiles.quad(W.p(-0.1, y0, 0.18), W.p(AL.l + 0.1, y0, 0.18), W.p(AL.l + 0.1, y1, back), W.p(-0.1, y1, back), 0, AL.l / 4, 0, up);
    tiles.mesh(b, clay(b, 0xd2562c), true);
    // its cheeks, its lip
    for (const u of [-0.1, AL.l + 0.1]) {
      const [p, q, s] = [F.p(u, y0, 0.18), F.p(u, y0, -1.7), F.p(u, y1, back - 0.1)];
      if (u < 0) k.plain.tri(p, s, q, 0xe2ddd0);
      else k.plain.tri(p, q, s, 0xe2ddd0);
    }
    box(k.plain, F, -0.18, AL.l + 0.18, y0 - 0.14, y0 + 0.04, -1.6, 0.26, 0x5a4334);
    solid(b, F, -0.1, AL.l + 0.1, -1.6, 0.2, y0 - 0.1, 5.6);
    for (const u of [2.1, 5.9, 9.7]) {
      box(k.plain, F, u - 0.62, u + 0.62, 3.9, 7.9, -1.6, -0.02, 0x4a3a2e);
      for (const y of [4.1, 6.2]) {
        box(k.lamp, F, u - 0.48, u + 0.48, y, y + 1.45, -0.1, 0.01, y > 5 === u > 5 ? 0xffd9a0 : 0x2c3942);
        box(k.plain, F, u - 0.03, u + 0.03, y, y + 1.45, 0, 0.03, 0x2a2a2c);
      }
    }
    // piers of brown brick, one up past the tiles
    for (const [u, t] of [[0.3, y1 + 0.3], [AL.l - 0.3, 2.9]] as const) box(k.plain, F, u - 0.32, u + 0.32, 0, t, -1.6, 0.32, 0x7a5a42);
  },
  /** White at the corner between two red stripes. */
  'lucky-lady': (_b, k, m) => {
    const F = framed(LL, m);
    for (const u of [0.55, 8.05]) for (const du of [-0.18, 0.18]) box(k.plain, F, u + du - 0.08, u + du + 0.08, 0, 5.8, 0, 0.09, 0xf0ece2);
  },
  /** The grey box over the pavement, and the white blocks beside the door. */
  'villa-inn': (b, k, m) => {
    const F = framed(V, m);
    box(k.plain, F, 0.8, 15.5, 2.72, 6.3, -9, 0.1, 0x7e8691);
    box(k.plain, F, 0.7, 15.6, 6.3, 6.5, -9.1, 0.2, 0xd8dade);
    solid(b, F, 0.8, 15.5, -9, 0.1, 2.72, 6.5);
    for (const u of [12.4, 14]) {
      box(k.plain, F, u - 0.62, u + 0.62, 4, 5.4, 0, 0.18, 0xf2f1ec);
      box(k.lamp, F, u - 0.48, u + 0.48, 4.14, 5.26, 0.1, 0.2, u < 13 ? 0xffd9a0 : 0x33404a);
    }
    // pierced blocks before the brick
    for (const [u0, u1] of [[1.2, 4.4], [11.6, 15]]) {
      for (let u = u0; u < u1 - 0.1; u += 0.4) for (let y = 0.2; y < 2.4; y += 0.4) {
        box(k.plain, F, u, u + 0.4, y, y + 0.05, -0.5, -0.38, 0xf0ede4, false);
        box(k.plain, F, u, u + 0.05, y, y + 0.4, -0.5, -0.38, 0xf0ede4, false);
      }
      solid(b, F, u0, u1, -0.52, -0.36, 0, 2.5);
    }
    for (const u of [1, 4.6, 11.4, 15.3]) box(k.plain, F, u - 0.12, u + 0.12, 0, 2.72, -0.56, -0.32, 0x2f8a55);
  },
  /** The green in the court, umbrellas, a bar on wheels. */
  downtowner: (b, k, m) => {
    for (const [x, z] of COURT) {
      const [u, v] = [x - m.at.x, z - m.at.z];
      k.metal.post(u, v, 0.03, 0, 2.5, 0xd8d8d4, 6);
      k.plain.post(u, v, 1.4, 2.05, 2.55, 0xb7cf2c, 8, 0.05);
      k.plain.post(u, v, 0.5, 0.7, 0.75, 0xe8e6e0, 10);
      b.collider(u - 0.42, u + 0.42, v - 0.42, v + 0.42, 0, 0.75, true);
    }
  },
  /** Trailers round a second court, lines of bulbs over the first, pots along the white wall. */
  fergusons: (b, k, m) => {
    const r = makeRng(hashString('fergusons'));
    for (const [x, z, l, w, yaw, door] of TRAILERS) trailer(b, k, m, x, z, l, w, yaw, door, r);
    for (const [[x0, z0, y0], [x1, z1, y1]] of STRINGS) {
      const l = Math.hypot(x1 - x0, z1 - z0);
      const F = new Frame(x0 - m.at.x, z0 - m.at.z, Math.atan2(-(z1 - z0) / l, (x1 - x0) / l));
      const line = Array.from({ length: 13 }, (_, i): P2 => [(i / 12) * l, y0 + ((y1 - y0) * i) / 12 - Math.sin((i / 12) * Math.PI) * 0.7]);
      for (let i = 1; i < line.length; i++) k.metal.bar(F.p(...line[i - 1], 0), F.p(...line[i], 0), 0.015, 0x1c1c1e);
      bulbs(k.lamp, F, line, 0, 0.85, 0.055);
    }
    const [a, c]: [P2, P2] = [[3466, -5736.9], [3482, -5728.7]];
    for (let i = 0; i <= 10; i++) {
      const [x, z] = [a[0] + ((c[0] - a[0]) * i) / 10 - m.at.x, a[1] + ((c[1] - a[1]) * i) / 10 - m.at.z];
      const s = 0.24 + r() * 0.1;
      k.plain.post(x, z, s * 0.62, 0, s * 1.7, [0xb4623c, 0xc27a4e, 0x9a4e30][i % 3], 9, s);
      k.plain.post(x, z, 0.07, s * 1.7, s * 1.7 + 0.4 + r() * 0.6, 0x4f7a4c, 6, 0.05);
      b.collider(x - s, x + s, z - s, z + s, 0, s * 1.7, true);
    }
  },
};
