// The Rio's two towers: red and blue mirror glass cut along the curves of the photographs, the tubes of light up their faces that come on at dusk, their
// coloured caps, the white shaft of the Ipanema, and the name at the top. Where: heroRioPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Frame, Kit, box } from './heroChapelKit.ts';
import { Faces } from './heroFaces.ts';
import type { P2, P3 } from './heroFaces.ts';
import { footprintColliders, roof } from './heroNynyKit.ts';
import type { Glow } from './heroParisKit.ts';
import { std } from './heroParisKit.ts';
import { fill } from './placeKit.ts';
import * as R from './heroRioPlan.ts';
import { rioName } from './heroRioSign.ts';
import { clockwise, curtain, rooms, shine } from './towerGlass.ts';
import type { Panes } from './towerGlass.ts';

const O = R.RIO.origin;
const own = (p: P2): P2 => [p[0] - O.x, p[1] - O.z];
const SKY = 0x52a0d4;
const RED = 0xff6a46;
const DEEP = 0x434cc0;
const CAP_RED = 0xc4362c;
const CAP_BLUE = 0x2f55b8;
const PANE = 1.55;

/** Panes and floors in grey: the colour is the corners'. */
const day = (b: DistrictBuilder): Panes => ({
  cols: 8,
  rows: 4,
  w: 512,
  h: 256,
  paint(g, pw, ph) {
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 8; i++) {
        const v = 212 + Math.round(b.rand() * 24);
        fill(g, `rgb(${v},${v},${v})`, i * pw, j * ph, pw, ph);
        fill(g, 'rgba(0,0,0,0.2)', i * pw, (j + 0.68) * ph, pw, ph * 0.32);
        fill(g, i % 2 ? '#a8a8a8' : '#c4c4c4', i * pw, j * ph, i % 2 ? 1.6 : 2.6, ph);
      }
      fill(g, '#cccccc', 0, (j + 1) * ph - 4, 512, 4);
      fill(g, '#b0b0b0', 0, (j + 0.68) * ph, 512, 1.6);
    }
  },
});
const surface: Panes = {
  cols: 8,
  rows: 4,
  w: 256,
  h: 128,
  paint(g, pw, ph) {
    fill(g, shine(0.26, 1), 0, 0, 256, 128);
    for (let i = 0; i < 8; i += 2) fill(g, shine(1, 0.35), i * pw, 0, 1.4, 128);
    for (let j = 0; j < 4; j++) fill(g, shine(1, 0.35), 0, (j + 1) * ph - 2, 256, 2);
  },
};
const night = (b: DistrictBuilder): Panes => ({
  cols: 32,
  rows: 16,
  w: 512,
  h: 256,
  paint(g, pw, ph) {
    fill(g, '#000', 0, 0, 512, 256);
    rooms(b, this, 2, 0.055, (x, y, w, h, k) => {
      g.globalAlpha = 0.22 + k * 0.5;
      fill(g, k > 0.8 ? '#dfe8ff' : '#ffbf72', x + 1, y + 1.5, w * (k < 0.5 ? 0.5 : 1) - 2, h * 0.64);
      g.globalAlpha = 1;
    }, pw, ph);
    for (let i = 0; i < 32; i++) fill(g, '#000', i * pw, 0, 1.2, 256);
  },
});

/** A corner of a piece of wall: how far along its stretch (0 to 1) and how high. */
type C = readonly [t: number, y: number];
const keep = (poly: readonly C[], f: (c: C) => number): C[] => {
  const out: C[] = [];
  poly.forEach((a, i) => {
    const c = poly[(i + 1) % poly.length];
    const [fa, fc] = [f(a), f(c)];
    if (fa >= 0) out.push(a);
    if (fa >= 0 !== fc >= 0) {
      const t = fa / (fa - fc);
      out.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]);
    }
  });
  return out.length > 2 ? out : [];
};

interface Wall {
  y0: number;
  y1: number;
  /** Floors are counted from here. */
  base: number;
  floor: number;
  /** Which colour is where: the pieces left after each edge in turn are cut off (below 0 is the first colour, and so on). */
  edges: readonly ((x: number, z: number, y: number) => number)[];
  colours: readonly number[];
}

/** The glass on an outline, its colours cut along the curves. */
function coloured(f: Faces, ring: readonly P2[], o: Wall): void {
  const loop = clockwise(ring);
  let run = 0;
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = Math.max(1, Math.ceil(len / (PANE * 3)));
    for (let k = 0; k < n; k++) {
      const at = (t: number): P2 => [p[0] + ((q[0] - p[0]) * (k + t)) / n, p[1] + ((q[1] - p[1]) * (k + t)) / n];
      const draw = (poly: readonly C[], c: number): void => {
        const pts = poly.map(([t, y]): P3 => [at(t)[0], y, at(t)[1]]);
        f.fan(pts, poly.map(([t, y]) => [-(run + ((k + t) * len) / n) / PANE, (y - o.base) / o.floor]), c);
      };
      /** The stretch of one colour that is still growing upward. */
      let open: { c: number; from: number } | null = null;
      const shut = (y: number): void => {
        if (open) draw([[1, open.from], [0, open.from], [0, y], [1, y]], open.c);
        open = null;
      };
      // (two floors at a time: the curves are wide)
      const rows = Math.max(1, Math.round((o.y1 - o.y0) / o.floor / 2));
      for (let j = 0; j < rows; j++) {
        const [ya, yb] = [o.y0 + ((o.y1 - o.y0) * j) / rows, o.y0 + ((o.y1 - o.y0) * (j + 1)) / rows];
        let rest: C[] = [[1, ya], [0, ya], [0, yb], [1, yb]];
        const parts: [C[], number][] = [];
        o.edges.forEach((e, m) => {
          const side = (c: C): number => e(...at(c[0]), c[1]);
          const cut = keep(rest, (c) => -side(c));
          if (cut.length) parts.push([cut, o.colours[m]]);
          rest = keep(rest, side);
        });
        if (rest.length) parts.push([rest, o.colours[o.edges.length]]);
        if (parts.length === 1) {
          const c = parts[0][1];
          if (!open || (open as { c: number }).c !== c) {
            shut(ya);
            open = { c, from: ya };
          }
        } else {
          shut(ya);
          for (const [poly, c] of parts) draw(poly, c);
        }
      }
      shut(o.y1);
    }
    run += len;
  });
}

/** Tubes of light up an outline's walls every `every` metres, wherever `lit` gives a colour; near by they are tubes, far off lines (Glow). */
function tubes(f: Faces, glow: Glow, ring: readonly P2[], y0: number, y1: number, every: number, lit: (x: number, z: number, y: number) => THREE.Color | null): void {
  const loop = clockwise(ring);
  const PIECE = 16;
  let left = every / 2;
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [ex, ez] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const [nx, nz] = [ez, -ex];
    for (; left < len; left += every) {
      const [x, z] = [p[0] + ex * left, p[1] + ez * left];
      for (let y = y0; y < y1 - 0.1; ) {
        const c = lit(x, z, y);
        let top = y;
        while (top < Math.min(y1, y + PIECE) && lit(x, z, top + 0.5)) top += 1;
        top = Math.min(top, y1);
        if (!c || top - y < 1) {
          y += 1;
          continue;
        }
        const h = c.getHex();
        const at = (s: number, o: number, up: number): P3 => [x + ex * s + nx * o, up, z + ez * s + nz * o];
        f.quad(at(0.11, 0.02, y), at(0, 0.2, y), at(0, 0.2, top), at(0.11, 0.02, top), h);
        f.quad(at(0, 0.2, y), at(-0.11, 0.02, y), at(-0.11, 0.02, top), at(0, 0.2, top), h);
        glow.line(new THREE.Vector3(...at(0, 0.3, y)), new THREE.Vector3(...at(0, 0.3, top)), c.clone().multiplyScalar(0.36));
        y = top;
      }
    }
    left -= len;
  });
}

/** The coloured metal cap along an outline's top. */
function cap(f: Faces, ring: readonly P2[], y: number, colour: (x: number, z: number) => number): void {
  const loop = clockwise(ring);
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 0.1) return;
    const n: P2 = [((q[1] - p[1]) / len) * 0.16, (-(q[0] - p[0]) / len) * 0.16];
    const m = Math.max(1, Math.round(len / 6));
    for (let k = 0; k < m; k++) {
      const [a, c] = [k / m, (k + 1) / m].map((t): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      f.prism([a, c, [c[0] + n[0], c[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], y - 0.9, y + 0.7, colour((a[0] + c[0]) / 2, (a[1] + c[1]) / 2), true);
    }
  });
}

const TOP_BLUE = new THREE.Color(0x3c4bff);
const LOW_PINK = new THREE.Color(0xe022e8);
const HOT_TOP = new THREE.Color(0xff2d78);
const HOT_LOW = new THREE.Color(0xff1fb0);

export function* rioTowers(b: DistrictBuilder, glow: Glow, led: Faces): Generator<string> {
  const k = Kit.of(b, 'block');
  const M = R.MASQUERADE;
  const I = R.IPANEMA;
  const glass = new Faces();
  const s = (x: number): number => Math.min(1, Math.abs(x + O.x - M.mid) / M.half);
  const H = M.steps[0].top;

  // ---- the Masquerade Tower: at its foot dark glass between white bands, over it the coloured walls
  const foot = M.steps[0].ring.map(own);
  coloured(glass, foot, { y0: 1, y1: 7.5, base: 1, floor: 3.25, colours: [0x35507e], edges: [] });
  const loop = clockwise(foot);
  k.plain.wall([...loop, loop[0]], 0, 1, { c: 0xe9e2d4 });
  k.plain.wall([...loop, loop[0]], 7.5, M.from, { c: 0xefe9dc });
  let from: number = M.from;
  for (const [i, step] of M.steps.entries()) {
    const ring = step.ring.map(own);
    coloured(glass, ring, {
      y0: from, y1: step.top, base: M.from, floor: M.floor, colours: [SKY, RED, DEEP],
      edges: [(x, _z, y) => R.endEdge(s(x), y / H), (x, _z, y) => R.midEdge(s(x), y / H)],
    });
    tubes(led, glow, ring, from, step.top - 1, 3.1, (x, _z, y) => {
      const h = y / H;
      if (R.endEdge(s(x), h) < 0.02) return null;
      return R.midEdge(s(x), h) > 0 ? LOW_PINK.clone().lerp(TOP_BLUE, Math.min(1, h * 1.05)) : HOT_LOW.clone().lerp(HOT_TOP, h);
    });
    cap(k.metal, ring, step.top, (x) => (i || R.midEdge(s(x), 1) > 0 ? CAP_BLUE : CAP_RED));
    k.plain.flat(ring, step.top - 0.1, true, 0x7a7d84);
    footprintColliders(b, ring, i ? from : 0, step.top, 4);
    from = step.top;
    yield `masquerade ${i}`;
  }
  // the mast and the lamps on the crown
  const mast = own([-1248.7, -144]);
  k.metal.post(mast[0], mast[1], 0.35, 140, 152, 0xc8ccd2, 8, 0.16);
  k.metal.post(mast[0], mast[1], 0.1, 152, 163, 0xc8ccd2, 6);
  for (const [dx, dz, h] of [[-7, 3, 5], [6, -4, 6], [4, 5, 4], [-5, -6, 4.5]] as const) k.metal.post(mast[0] + dx, mast[1] + dz, 0.08, 140, 140 + h, 0x9aa0a8, 5);
  k.glow.box(mast[0], 163.2, mast[1], 0.5, 0.5, 0.5, 0, 0xff3020);
  const N = M.steps[3].ring;
  const face = (z: number, turn: number): void => rioName(b, own([M.mid, z])[0], 135.4, own([M.mid, z])[1], turn, 15, 'tower');
  face(Math.max(...N.map((p) => p[1])) + 0.5, 0);
  face(Math.min(...N.map((p) => p[1])) - 0.4, Math.PI);
  for (const e of [1, -1]) rioName(b, own([M.mid + e * 12.4, 0])[0] + (e > 0 ? 0.3 : 0.4) * e, 135.4, own([0, -145.5])[1], e * 1.43, 12, 'tower');
  yield 'masquerade crown';

  // ---- the Ipanema Tower
  const ring = I.ring.map(own);
  const deep = (x: number, z: number, y: number): number => R.wingEdge(R.alongWing(x + O.x, z + O.z), y / I.top);
  coloured(glass, ring, { y0: I.from, y1: I.top, base: I.from, floor: I.floor, colours: [RED, SKY], edges: [deep] });
  tubes(led, glow, ring, I.from, I.top - 1, 3.1, (x, z, y) => (deep(x, z, y) < -0.01 ? LOW_PINK.clone().lerp(TOP_BLUE, Math.min(1, (y / I.top) ** 2)) : null));
  cap(k.metal, ring, I.top, (x, z) => (deep(x, z, I.top) < 0 ? CAP_RED : CAP_BLUE));
  roof(b, ring, I.top - 0.1, std(b, { color: 0xb8b2a6, roughness: 0.95 }));
  footprintColliders(b, ring, I.from, I.top, 4);
  yield 'ipanema glass';
  const [mx, mz] = own(I.mid);
  for (const q of I.shaft.faces) {
    const F = new Frame(mx, mz, q.yaw);
    box(k.plain, F, -q.w / 2, q.w / 2, I.from, I.shaft.top, 0, q.out, 0xf1eee8, false);
    box(k.plain, F, -q.w / 2 - 0.2, q.w / 2 + 0.2, I.shaft.top, I.shaft.top + 0.5, -0.2, q.out + 0.2, 0xdcd8d0);
    const [x, z] = F.g(0, q.out + 0.05);
    rioName(b, x, I.shaft.top - 5.2, z, q.yaw, q.w - 2.4, 'shaft');
    footprintColliders(b, [F.g(-q.w / 2, 0), F.g(q.w / 2, 0), F.g(q.w / 2, q.out), F.g(-q.w / 2, q.out)], I.from, I.shaft.top, 4);
  }
  for (const [dx, h] of [[-3, 9], [2, 12], [4, 6]] as const) k.metal.post(mx + dx, mz, 0.14, I.shaft.top, I.shaft.top + h, 0x9aa0a8, 5);
  glass.mesh(b, curtain(b, { day: day(b), surface, night: night(b), rough: 0.4, metal: 0.88, lean: 0.01, sky: [1.15, 0.5], foot: { color: 0x7a3a5c, y: 9, reach: 20 }, lamp: 1 }));
  yield 'ipanema shaft';
}
