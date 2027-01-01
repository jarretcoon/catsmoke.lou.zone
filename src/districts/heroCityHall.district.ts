// Las Vegas City Hall (Elkus Manfredi, 2012): seven floors of dark glass in two blocks whose fronts lean out over the plaza, fins of glass on the west one
// that burn blue after dark, rays of frosted glass that fan out from the corner of the east one, the round council chamber behind, and before it all the
// 33 solar trees. Where everything stands: heroCityHallPlan.ts.
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { SITE_PAVING } from '../world/buildingKit.ts';
import '../world/downtownCatalogs.ts';
import { boards, gravel, hang, inside, scrub, tuft, way, wob } from './downtownKit.ts';
import { Foliage, foliageMaterial } from './foliage.ts';
import { bollards, Faces, outward, PAVED_Y, tint } from './hallKit.ts';
import type { P, V } from './hallKit.ts';
import { Pile } from './heroNynyKit.ts';
import { lit, picture, std } from './heroParisKit.ts';
import type { Ctx, Glow } from './heroParisKit.ts';
import * as G from './heroCityHallPlan.ts';
import { clearing } from './laneClear.ts';
import { fill, SANS, SERIF, shop, type } from './placeKit.ts';
import { clearSolid, raiseDistrict } from './rowKit.ts';
import { standers } from './standers.ts';
import { lampGround } from '../world/groundGlow.ts';

const O = { x: 2168, z: -5806 };
const [X, Z] = [(x: number): number => x - O.x, (z: number): number => z - O.z];
const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(X(x), y, Z(z));

/** A front as a sheet of its own measures: `s` along it from the left for who looks at it, `y` up, `out` from the glass. It leans out by `lean` at `top`. */
function sheetOf([p, q]: readonly [P, P], lean: number, top: number): { long: number; at: (s: number, y: number, out?: number) => V } {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const [ux, uz] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
  return { long, at: (s, y, out = 0) => { const d = out + (lean * y) / top; return [p[0] + ux * s - uz * d, y, p[1] + uz * s + ux * d]; } };
}

// ---------------------------------------------------------------- glass

/** Metres of front one picture covers: sixteen panes by seven floors. */
const [WIDE, HIGH] = [24, G.WEST_TOP];
/** Dark mirror glass, its uprights and the edges of its floors; at night a black wall with a few long rows of offices still lit. */
function curtainWall(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const [w, h, px, py] = [512, 448, 32, 64];
  const paint = (dark: boolean) => (g: Ctx): void => {
    fill(g, dark ? '#05070c' : '#3b5868', 0, 0, w, h);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 16; i++) {
      const [x, y, k] = [i * px, h - (j + 1) * py, wob(i, j * 3 + 1)];
      if (!dark) {
        const wash = g.createLinearGradient(x, y, x + px, y + py);
        const c = Math.round(k * 16);
        wash.addColorStop(0, `rgb(${122 + c},${156 + c},${160 + c})`);
        wash.addColorStop(1, `rgb(${74 + c},${104 + c},${110 + c})`);
        g.fillStyle = wash;
        g.fillRect(x, y, px, py);
        fill(g, 'rgba(22,38,44,0.42)', x, y + 44, px, 20); // the edge of the floor behind the glass
        if (j === 0) fill(g, 'rgba(170,200,205,0.32)', x, y + 4, px, 56);
      } else {
        // whole runs of windows are lit, not single ones
        const run = j === 0 || wob(Math.floor((i + j * 5) / 4), j + 11) > 0.63;
        if (run && !(j && k > 0.86)) {
          const wash = g.createLinearGradient(0, y, 0, y + 44);
          wash.addColorStop(0, j ? '#fff0a8' : '#ffe9c0');
          wash.addColorStop(1, j ? '#b89a4a' : '#a8814a');
          g.fillStyle = wash;
          g.fillRect(x, y + 3, px, j ? 38 : 58);
          fill(g, '#fffbe4', x + 5, y + 8, px - 10, 3);
          if (k > 0.4) fill(g, 'rgba(60,44,20,0.5)', x + 6 + k * 8, y + 24, 9, j ? 17 : 36);
        } else fill(g, '#0d1420', x, y + 3, px, 38);
      }
    }
    for (let i = 0; i < 16; i++) fill(g, dark ? '#020305' : '#1c2a32', i * px, 0, 1.6, h);
    for (let j = 0; j < 7; j++) for (const y of [0, 44]) fill(g, dark ? '#020305' : '#22323b', 0, j * py + y, w, y ? 1.4 : 2);
  };
  const [day, night] = [false, true].map((d) => picture(b, w, h, paint(d)));
  return lit(b, { map: day, emissiveMap: night, metalness: 0.42, roughness: 0.12 }, 0.02, 0.8);
}

/** Frosted and coloured glass that is seen through: a strip of four looks. The fins (blue by night; a few feet of red and green low down), and the rays. */
const FIN = { blue: 0.125, red: 0.375, green: 0.625, ray: 0.875 } as const;
function frosted(b: DistrictBuilder): THREE.MeshStandardMaterial {
  const paint = (dark: boolean) => (g: Ctx): void => {
    for (const [i, [c, n]] of ([['#9fe0da', '#2f7dff'], ['#a6ddd6', '#ff2f45'], ['#a0dfc8', '#23e05a'], ['#a9c6c8', '#1d3140']] as const).entries()) {
      fill(g, dark ? n : c, i * 16, 0, 16, 64);
      for (let y = 0; y < 64; y += 16) fill(g, dark ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.5)', i * 16, y, i < 3 ? 16 : 0, 2);
    }
  };
  const [day, night] = [false, true].map((d) => picture(b, 64, 64, paint(d)));
  return lit(b, { map: day, emissiveMap: night, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, roughness: 0.16, metalness: 0.1 }, 0.05, 1.5);
}

function* blocks(b: DistrictBuilder, glow: Glow): Generator<string> {
  const [glass, frost, roof, edge] = [new Faces(O), new Faces(O), new Faces(O), new Faces(O)];
  /** A wall of glass from p to q, seen from the right of who walks it; the eighth floor of the east block shows the picture's top floor again. */
  const wall = (p: P, q: P, top: number, lean = 0): void => {
    const s = sheetOf([p, q], lean, top);
    const n = Math.max(1, Math.round(s.long / 6));
    for (let i = 0; i < n; i++) {
      const [a, c] = [(s.long * i) / n, (s.long * (i + 1)) / n];
      const [u0, u1] = [a / WIDE, c / WIDE];
      glass.quad(s.at(a, 0), s.at(c, 0), s.at(c, HIGH), s.at(a, HIGH), u0, u1, 0, 1);
      if (top > HIGH) glass.quad(s.at(a, HIGH), s.at(c, HIGH), s.at(c, top), s.at(a, top), u0, u1, 1 - G.FLOOR / HIGH, 1);
    }
  };
  for (const [ring, top, front] of [[G.WEST, G.WEST_TOP, G.FRONT], [G.EAST, G.EAST_TOP, G.RAYS_FRONT]] as const) {
    const r = outward(ring);
    const isFront = (p: P, q: P): boolean => p === front[0] && q === front[1];
    r.forEach((p, i) => {
      const q = r[(i + 1) % r.length];
      wall(p, q, top, isFront(p, q) ? G.LEAN : 0);
    });
    // the roof reaches out over the leaning front; a white rim round it
    const s = sheetOf(front, G.LEAN, top);
    const lid = r.map((p): P => (p === front[0] ? [s.at(0, top)[0], s.at(0, top)[2]] : p === front[1] ? [s.at(s.long, top)[0], s.at(s.long, top)[2]] : p));
    roof.deck(lid, top - 0.3, 6);
    edge.band(outward(lid), top - 0.12, top + 0.16, 4, 4, { closed: true });
    edge.band(outward(lid), top - 0.3, top + 0.16, 4, 4, { closed: true, flip: true });
    // the slivers of wall beside the leaning front
    const [a0, a1, c0, c1] = [s.at(0, 0), s.at(0, top), s.at(s.long, 0), s.at(s.long, top)];
    glass.tri([a0[0], top, a0[2]], a0, a1, [0, 1], [0, 0], [0.08, 1]);
    glass.tri(c0, [c0[0], top, c0[2]], c1, [0, 0], [0, 1], [0.08, 1]);
  }
  yield 'glass';

  // the fins on the west block: at no regular distance, from different floors, all of them over the roof's edge
  const west = sheetOf(G.FRONT, G.LEAN, G.WEST_TOP);
  let s = 0.5;
  for (let i = 0; s < west.long - 0.3; i++) {
    const k = wob(i, 7);
    const low = i % 5 === 2 ? 3.4 : [4.6, 8.8, 6.2, 11][Math.floor(k * 4)];
    const mid = 14 + wob(i, 3) * 9;
    for (const [y0, y1, d0, d1, at] of [[low, mid, 0.2, 0.62, 0], [mid, G.WEST_TOP + 1.5, 0.2, 1.02, 0.16]] as const) {
      const [u, tall] = [FIN.blue, (y1 - y0) / 4.2];
      frost.quad(west.at(s + at, y0, d0), west.at(s + at, y0, d1), west.at(s + at, y1, d1), west.at(s + at, y1, d0), u, u, 0, tall);
    }
    if (i % 3 !== 1) {
      const u = [FIN.red, FIN.green, FIN.blue][i % 3 === 0 ? (i / 3) % 2 : 2];
      frost.quad(west.at(s + 0.3, low - 0.4, 0.2), west.at(s + 0.3, low - 0.4, 0.5), west.at(s + 0.3, low + 3.8, 0.5), west.at(s + 0.3, low + 3.8, 0.2), u, u, 0, 1);
    }
    for (let y = low + 1; y < G.WEST_TOP + 1; y += 2.1) {
      const p = west.at(s + (y > mid ? 0.16 : 0), y, y > mid ? 1.04 : 0.64);
      glow.point(X(p[0]), p[1], Z(p[2]), new THREE.Color(0x9fc8ff));
    }
    s += 0.95 + wob(i, 5) * 1.5;
  }
  // the rays: from the top of the corner down over the front, and over the side on First Street
  const rays = sheetOf(G.RAYS_FRONT, G.LEAN, G.EAST_TOP);
  const beam = (f: typeof rays, s0: number, s1: number, y1: number, w1: number): void => {
    const l = Math.hypot(s1 - s0, y1 - G.EAST_TOP);
    const [dx, dy] = [(s1 - s0) / l, (y1 - G.EAST_TOP) / l];
    const [w0, a] = [0.16, 1.2];
    const e = (d: number, w: number): V => f.at(s0 + dx * d - dy * w, Math.max(0.1, G.EAST_TOP - 0.2 + dy * d + dx * w), 0.06);
    // (which way it winds does not matter: it is seen from both sides)
    frost.quad(e(l, -w1), e(l, w1), e(a, w0), e(a, -w0), FIN.ray, FIN.ray, 0, 1);
  };
  for (const [s1, y1, w] of [[1, 12, 1.2], [12, 4, 1.25], [21, 0.8, 1.2], [29, 0.6, 1.15], [36, 0.6, 1.1], [42, 0.6, 1], [47.2, 0.6, 0.9], [51.4, 0.6, 0.7]] as const) beam(rays, rays.long - 0.3, s1, y1, w);
  const [corner, north] = [G.EAST[4], G.EAST[3]];
  const side = sheetOf([corner, north], 0, G.EAST_TOP);
  for (const [s1, y1, w] of [[4.4, 0.6, 0.75], [9.6, 0.6, 0.95], [15.6, 0.6, 1.1], [21.4, 6, 1.15]] as const) beam(side, 0.3, s1, y1, w);
  glass.mesh(b, curtainWall(b), true);
  frost.mesh(b, frosted(b), false);
  yield 'fins and rays';

  // on the roofs: rows of cells, dishes, the open yard of machines at the south corner
  const [cells, gear] = [new Faces(O), new Pile()];
  for (const [ring, top, x0, z0, ux, uz, n, m] of [[G.WEST, G.WEST_TOP, 2126, -5802, 1, 0, 9, 5], [G.EAST, G.EAST_TOP, 2177, -5810, 0.84, 0.55, 8, 4]] as const) {
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const [x, z] = [x0 + ux * i * 3.4 + uz * j * 3.2, z0 + uz * i * 3.4 - ux * j * 3.2];
      if (wob(i, j) < 0.12 || ![[-1.6, -1], [1.6, -1], [1.6, 1], [-1.6, 1]].every(([a, c]) => inside(ring, x + a, z + c))) continue;
      const e = (a: number, c: number): V => [x + ux * a - uz * c, top + 0.5 - c * 0.18, z + uz * a + ux * c];
      cells.quad(e(-1.55, 1), e(1.55, 1), e(1.55, -1), e(-1.55, -1));
    }
  }
  for (const [x, z, r] of [[2186, -5820.6, 1.7], [2199.6, -5810.6, 1.6], [2146.4, -5813, 1.4]] as const) {
    gear.add(new THREE.SphereGeometry(r, 12, 5, 0, Math.PI * 2, 0, 0.9), X(x), (x < 2160 ? G.WEST_TOP : G.EAST_TOP) + 0.6 + r * 0.4, Z(z), 0.7, 0.4);
    gear.add(new THREE.CylinderGeometry(0.14, 0.2, 1.4, 6), X(x), (x < 2160 ? G.WEST_TOP : G.EAST_TOP) + 0.7, Z(z));
  }
  tint(b, cells, 0x1c2a44);
  tint(b, gear, 'white');
  tint(b, roof, 0xe6e5e0);
  tint(b, edge, 0xc9d2d4);
  clearSolid(b, G.WEST, O, 0, G.WEST_TOP, [], 3);
  clearSolid(b, G.EAST, O, 0, G.EAST_TOP, [], 3);
  b.building(X(2170), Z(-5810), 90, 46, '#5f7f8c', 'City Hall');
  yield 'roofs';
}

// ---------------------------------------------------------------- the council chamber, the garden

function* chamber(b: DistrictBuilder): Generator<string> {
  // the body: bands of bronze louvres with glass between them, under roofs whose white edges rise and fall
  const [body, white, dark] = [new Faces(O), new Faces(O), new Faces(O)];
  const low = outward(G.CHAMBER);
  const high = outward(G.CHAMBER_UPPER);
  body.band(low, 0, G.CHAMBER_TOPS[0], 6, 4.2, { closed: true });
  body.band(high, G.CHAMBER_TOPS[0], G.CHAMBER_TOPS[1], 6, 4.2, { closed: true });
  body.band(outward(G.LINK), 0, 16.8, 6, 4.2, { closed: true });
  dark.deck(G.LINK, 16.8, 5);
  for (const [r, y, over] of [[low, G.CHAMBER_TOPS[0], 1.07], [high, G.CHAMBER_TOPS[1], 1.1]] as const) {
    const n = r.length;
    const [mx, mz] = r.reduce(([x, z], p) => [x + p[0] / n, z + p[1] / n], [0, 0]);
    const wide = r.map((p): P => [mx + (p[0] - mx) * over, mz + (p[1] - mz) * over]);
    const up = (i: number): number => y + 0.3 + Math.sin((i / n) * Math.PI * 4 + y) * 0.75;
    white.band(wide, up, (i) => up(i) + 0.75, 4, 4, { closed: true });
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      const [p, q]: [V, V] = [[wide[i][0], up(i) + 0.75, wide[i][1]], [wide[k][0], up(k) + 0.75, wide[k][1]]];
      const m: V = [mx, y + 1.3, mz];
      white.tri(p, q, m); // (the ring runs with its outside on the right, so seen from above it turns against the clock)
      const under = (v: V): V => [v[0], v[1] - 0.75, v[2]];
      white.tri(under(q), under(p), [mx, y, mz]);
    }
  }
  const look = (night: boolean) => (g: Ctx): void => {
    const wash = g.createLinearGradient(0, 0, 0, 128);
    wash.addColorStop(0, night ? '#ffd994' : '#54707a');
    wash.addColorStop(1, night ? '#9c6a30' : '#263840');
    g.fillStyle = wash;
    g.fillRect(0, 0, 192, 128);
    for (let y = 0; y < 58; y += 7) fill(g, night ? '#5c4020' : '#a88a5c', 0, y, 192, 4.4);
    for (let x = 0; x < 192; x += 32) fill(g, night ? '#24190c' : '#2b3338', x, 58, 2, 70);
    fill(g, night ? '#24190c' : '#8d7550', 0, 122, 192, 6);
  };
  const [day, night] = [false, true].map((d) => picture(b, 192, 128, look(d)));
  body.mesh(b, lit(b, { map: day, emissiveMap: night, roughness: 0.4, metalness: 0.25 }, 0.02, 0.5), true);
  tint(b, white, 'white');
  tint(b, dark, 0xd9d8d2);
  clearSolid(b, G.CHAMBER, O, 0, 15, [], 2.4);
  clearSolid(b, G.LINK, O, 0, 16, [], 3);
  yield 'chamber';

  // the garden behind its white wall
  const [ground, walls] = [new Faces(O), new Faces(O)];
  ground.deck(G.GARDEN, PAVED_Y + 0.002, 5);
  ground.mesh(b, lampGround(b, std(b, { map: gravel(b, '#b99b80', ['#a5866a', '#cdb196', '#94765c', '#d8c2aa']), roughness: 1, ...SITE_PAVING })), true);
  for (const line of G.WALL) for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    walls.bar((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (q[0] - p[0]) / l, (q[1] - p[1]) / l, l / 2 + 0.16, 0.16, 0, 3.4);
  }
  for (const [p, q] of [[G.OUTLINE[0], [2147.4, -5852.4]], [[2180.64, -5868.65], [2190.69, -5850.46]]] as const) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    walls.bar((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (q[0] - p[0]) / l, (q[1] - p[1]) / l, l / 2, 0.16, 0, 1.1);
  }
  tint(b, walls, 'white');
  yield 'garden';
}

// ---------------------------------------------------------------- the plaza

/** One solar tree: a white post, four arms, and an open grid of blue panels tipped to the south. */
function solarTree(post: Pile, frame: Faces, blue: Faces, back: Faces, { at: [x, z], tall }: { at: P; tall: number }): void {
  const { wide, deep, tilt } = G.PANEL;
  const e = (a: number, c: number, up = 0): V => [x + a, tall + up - c * tilt, z + c]; // `a` east, `c` south: the south edge is the low one
  post.add(new THREE.CylinderGeometry(0.2, 0.27, tall - 1.5, 8), X(x), (tall - 1.5) / 2, Z(z));
  post.add(new THREE.CylinderGeometry(0.29, 0.29, 0.16, 8), X(x), tall - 1.62, Z(z));
  for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const t = e(a * wide * 0.3, c * deep * 0.3, -0.1);
    post.bar(v3(x, tall - 1.7, z), v3(...t), 0.075, 5);
  }
  // beams both ways under the panels
  for (const c of [-0.42, 0, 0.42]) {
    const [p, q] = [e(-wide / 2, c * deep, -0.07), e(wide / 2, c * deep, -0.07)];
    frame.quad([p[0], p[1] - 0.13, p[2] + 0.05], [q[0], q[1] - 0.13, q[2] + 0.05], [q[0], q[1], q[2] + 0.05], [p[0], p[1], p[2] + 0.05]);
    frame.quad([q[0], q[1] - 0.13, q[2] - 0.05], [p[0], p[1] - 0.13, p[2] - 0.05], [p[0], p[1], p[2] - 0.05], [q[0], q[1], q[2] - 0.05]);
  }
  for (const a of [-0.3, 0.3]) {
    const [p, q] = [e(a * wide, -deep / 2, -0.1), e(a * wide, deep / 2, -0.1)];
    for (const s of [-1, 1]) {
      const f = ([px, py, pz]: V, d: number): V => [px + s * 0.05, py + d, pz];
      if (s < 0) frame.quad(f(p, -0.16), f(q, -0.16), f(q, 0), f(p, 0));
      else frame.quad(f(q, -0.16), f(p, -0.16), f(p, 0), f(q, 0));
    }
  }
  const [n, m] = [4, 3];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const [a0, a1, c0, c1] = [(i / n - 0.5) * wide + 0.09, ((i + 1) / n - 0.5) * wide - 0.09, (j / m - 0.5) * deep + 0.09, ((j + 1) / m - 0.5) * deep - 0.09];
    blue.quad(e(a0, c1), e(a1, c1), e(a1, c0), e(a0, c0));
    back.quad(e(a0, c0, -0.03), e(a1, c0, -0.03), e(a1, c1, -0.03), e(a0, c1, -0.03));
  }
}

function* plaza(b: DistrictBuilder, glow: Glow): Generator<string> {
  const paved = new Faces(O);
  paved.deck(G.PLAZA, PAVED_Y + 0.002, 4.8);
  const slabs = picture(b, 256, 256, (g) => {
    fill(g, '#bdb6aa', 0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) fill(g, i % 2 ? 'rgba(255,250,240,0.12)' : 'rgba(70,62,52,0.1)', b.rand() * 256, b.rand() * 256, 2, 2);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (wob(i, j) > 0.6) fill(g, 'rgba(110,100,88,0.14)', i * 64, j * 64, 64, 64);
    for (let k = 0; k < 256; k += 64) {
      fill(g, '#948c7f', k, 0, 1.4, 256);
      fill(g, '#948c7f', 0, k, 256, 1.4);
    }
  });
  paved.mesh(b, lampGround(b, std(b, { map: slabs, roughness: 0.92, ...SITE_PAVING })), true);

  const [post, frame, blue, back] = [new Pile(), new Faces(O), new Faces(O), new Faces(O)];
  for (const [i, t] of G.SOLAR.entries()) {
    solarTree(post, frame, blue, back, t);
    const [x, z] = t.at;
    b.collider(X(x) - 0.27, X(x) + 0.27, Z(z) - 0.27, Z(z) + 0.27, 0, 5, true);
    glow.point(X(x), t.tall - 1.9, Z(z) + 0.3, new THREE.Color(0xfff2d0));
    if (i % 2) glow.point(X(x) + 0.3, 0.15, Z(z), new THREE.Color(0xffe0a8));
  }
  const cell = (g: Ctx): void => {
    fill(g, '#dfe4e8', 0, 0, 64, 64);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) fill(g, (i + j) % 2 ? '#23406e' : '#2a4a7c', 2 + i * 10.2, 2 + j * 10.2, 9.2, 9.2);
  };
  blue.mesh(b, std(b, { map: picture(b, 64, 64, cell), roughness: 0.2, metalness: 0.3 }), true);
  tint(b, post, 'white');
  tint(b, frame, 'white');
  tint(b, back, 0x5a646e);
  yield 'solar trees';

  // the way in: a white frame where the two fronts meet, glass and doors in it, all lit
  const sheet = boards(b);
  const D = G.DOORS;
  const zf = -5798.55 + D.out;
  const white = new Faces(O);
  for (const x of [D.x0, D.x1]) white.bar(x, zf - 1.5, 0, 1, 1.5, 0.3, 0, D.tall);
  white.bar((D.x0 + D.x1) / 2, zf - 1.5, 1, 0, (D.x1 - D.x0) / 2 + 0.3, 1.5, D.tall - 0.9, D.tall);
  tint(b, white, 'under');
  const [p, q]: [P, P] = [[D.x0 + 0.3, zf - 1], [D.x1 - 0.3, zf - 1]];
  const lobby = sheet.cell(330, 138, (g, w, h, dark) => {
    const wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, dark ? '#ffffff' : '#7fa0a8');
    wash.addColorStop(1, dark ? '#e2c79a' : '#33484f');
    g.fillStyle = wash;
    g.fillRect(0, 0, w, h);
    if (dark) for (const x of [0.1, 0.24, 0.68, 0.84]) fill(g, 'rgba(120,96,70,0.4)', w * x, h * 0.4, w * 0.07, h * 0.6);
    for (let i = 0; i <= 8; i++) fill(g, dark ? '#8d8f90' : '#e4e9ea', (w * i) / 8 - 1.5, 0, 3, h);
    for (const y of [0, 0.36, 0.97]) fill(g, dark ? '#8d8f90' : '#e4e9ea', 0, h * y, w, 3);
  });
  hang(sheet, O, lobby, p, q, (D.x1 - D.x0) / 2 - 0.3, D.x1 - D.x0 - 0.6, 0, D.tall - 0.9, 0);
  const doors = way(sheet, 'CITY HALL', 'APPOINTMENTS ONLY', { room: '#fff4dc', bar: '#5a6468' });
  for (const s of [3.6, 6.6, 9.6]) hang(sheet, O, doors, p, q, s, 2.8, 0, 3.1, 0.05);
  const name = sheet.cell(330, 22, (g, w, h) => {
    fill(g, '#eef0ee', 0, 0, w, h);
    type(g, 'LAS VEGAS CITY HALL', w / 2, h * 0.54, w * 0.62, h * 0.74, { font: SANS, color: '#23343c' });
  });
  hang(sheet, O, name, [D.x0, zf], [D.x1, zf], (D.x1 - D.x0) / 2, 12.8, D.tall - 0.88, D.tall - 0.02, 0.03);
  clearSolid(b, [[D.x0, zf - 2.4], [D.x1, zf - 2.4], [D.x1, zf - 0.8], [D.x0, zf - 0.8]], O, 0, 5, [], 1);
  for (const x of [2166, 2169.5, 2173]) glow.point(X(x), D.tall - 1.1, Z(zf - 0.3), new THREE.Color(0xffffff));
  yield 'doors';

  // beds of gravel with cactus, agaves and grass, low trees, palms along First Street
  const [bed, stem, ribs, grass] = [new Faces(O), new Pile(), new Pile(), new Faces(O)];
  const plants: [number, number, number][] = [];
  for (const [i, [x, z, hx, hz]] of G.BEDS.entries()) {
    bed.deck([[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]], 0.03, 1);
    const n = Math.round(hx * hz * 0.9);
    for (let k = 0; k < n; k++) {
      const [px, pz] = [x + (wob(i, k) * 2 - 1) * (hx - 0.4), z + (wob(k, i + 9) * 2 - 1) * (hz - 0.3)];
      if (k % 2) plants.push([px, pz, 0.34 + wob(k, 3) * 0.24]);
      else tuft(grass, px, pz, k + i * 40, 0.55);
    }
  }
  for (const [i, [x, z]] of G.CACTUS.entries()) for (let k = 0; k < 7; k++) {
    const [a, r, tall] = [k * 0.9 + i, k ? 0.32 + wob(k, i) * 0.26 : 0, 1.7 + wob(i, k + 2) * 2.4];
    const [px, pz] = [X(x) + Math.cos(a) * r, Z(z) + Math.sin(a) * r];
    stem.add(new THREE.CylinderGeometry(0.115, 0.13, tall, 7), px, tall / 2, pz, Math.sin(a) * r * 0.06, 0, -Math.cos(a) * r * 0.06);
    stem.add(new THREE.SphereGeometry(0.116, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), px, tall, pz);
    for (let q2 = 0; q2 < 5; q2++) ribs.add(new THREE.BoxGeometry(0.014, tall, 0.014), px + Math.cos(q2 * 1.257) * 0.126, tall / 2, pz + Math.sin(q2 * 1.257) * 0.126);
    if (!k) b.collider(px - 0.4, px + 0.4, pz - 0.4, pz + 0.4, 0, 2.4, true);
  }
  scrub(b, O, plants);
  tint(b, bed, 0xa9835f);
  tint(b, grass, 0x9a9a58);
  tint(b, stem, 0x4d6b3a);
  tint(b, ribs, 0xb9a878);
  yield 'beds';
  const leaves = new Foliage();
  for (const [i, [x, z]] of G.TREES.entries()) {
    leaves.broadleaf(X(x), 0, Z(z), 3.6 + wob(i, 1) * 1.4, i * 7 + 5);
    b.collider(X(x) - 0.16, X(x) + 0.16, Z(z) - 0.16, Z(z) + 0.16, 0, 3, true);
  }
  for (const [i, [x, z]] of G.PALMS.entries()) {
    leaves.palm(X(x), 0, Z(z), 7 + wob(i, 2) * 1.6, i * 11 + 3);
    b.collider(X(x) - 0.3, X(x) + 0.3, Z(z) - 0.3, Z(z) + 0.3, 0, 6, true);
  }
  const green = leaves.mesh(foliageMaterial(b));
  if (green) b.root.add(green);
  yield 'trees';

  // blocks of concrete to sit on, bollards, three flags at the corner
  const [stone, steel] = [new Faces(O), new Pile()];
  for (const [x, z, half, yaw] of G.BENCHES) {
    stone.bar(x, z, 1, 0, half, 0.32, 0, 0.46);
    b.collider(X(x) - half, X(x) + half, Z(z) - 0.32, Z(z) + 0.32, 0, 0.46, true);
    for (const k of [-0.7, 0.7]) b.seat({ kind: 'bench', x: X(x + k), y: 0, z: Z(z), h: 0.46, yaw, furniture: true });
  }
  tint(b, stone, 0xc4beb2);
  bollards(b, O, G.BOLLARDS);
  const flag = (paint: (g: Ctx, w: number, h: number) => void) => sheet.cell(78, 48, (g, w, h) => paint(g, w, h));
  const flags = [
    flag((g, w, h) => { // the city's: grey with a band of blue that climbs, and the skyline
      fill(g, '#c9ccd0', 0, 0, w, h);
      g.fillStyle = '#1f3f86';
      g.beginPath();
      g.moveTo(0, h);
      g.lineTo(0, h * 0.62);
      g.lineTo(w, 0);
      g.lineTo(w, h * 0.36);
      g.lineTo(w * 0.44, h);
      g.fill();
      type(g, 'LAS VEGAS', w * 0.3, h * 0.2, w * 0.5, h * 0.17, { font: SANS, color: '#8f2f3a' });
    }),
    flag((g, w, h) => {
      for (let i = 0; i < 13; i++) fill(g, i % 2 ? '#f2f0ea' : '#b22234', 0, (h * i) / 13, w, h / 13 + 0.5);
      fill(g, '#3c3b6e', 0, 0, w * 0.4, (h * 7) / 13);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) fill(g, '#ffffff', 3 + i * 4.9, 3 + j * 4.9, 1.7, 1.7);
    }),
    flag((g, w, h) => {
      fill(g, '#1f4fa8', 0, 0, w, h);
      fill(g, '#e8c33a', w * 0.05, h * 0.08, w * 0.26, h * 0.09);
      type(g, 'NEVADA', w * 0.17, h * 0.4, w * 0.24, h * 0.13, { font: SERIF, color: '#e8c33a' });
      fill(g, '#dfe6ea', w * 0.15, h * 0.2, w * 0.05, h * 0.1);
    }),
  ];
  for (const [i, [x, z]] of G.FLAGS.entries()) {
    const tall = i === 1 ? 11.4 : 10.2;
    steel.add(new THREE.CylinderGeometry(0.05, 0.09, tall, 8), X(x), tall / 2, Z(z));
    steel.add(new THREE.SphereGeometry(0.1, 8, 6), X(x), tall + 0.05, Z(z));
    b.collider(X(x) - 0.1, X(x) + 0.1, Z(z) - 0.1, Z(z) + 0.1, 0, 8, true);
    // hanging out to the east in three folds, seen from both sides
    for (let k = 0; k < 3; k++) {
      const at = (t: number, y: number): [number, number, number] => [X(x) + 0.06 + t * 0.62, y - t * 0.06, Z(z) + Math.sin(t * 1.9 + i) * 0.16 * Math.min(1, t)];
      const c = { ...flags[i], u0: k / 3, u1: (k + 1) / 3 };
      sheet.quad(c, at(k, tall - 0.2), at(k + 1, tall - 0.2), at(k + 1, tall - 1.4), at(k, tall - 1.4));
      sheet.quad({ ...c, u0: (k + 1) / 3, u1: k / 3 }, at(k + 1, tall - 0.2), at(k, tall - 0.2), at(k, tall - 1.4), at(k + 1, tall - 1.4));
    }
  }
  tint(b, steel, 0xd3d8da);
  yield 'flags';

  // the coffee cart in the shade of the trees
  const [cx, cz] = G.CART;
  const [box, wheel, top] = [new Pile(), new Pile(), new Pile()];
  box.add(new THREE.BoxGeometry(2, 0.75, 0.9), X(cx), 0.72, Z(cz));
  for (const s of [-0.7, 0.7]) wheel.add(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 14), X(cx + s), 0.3, Z(cz) + 0.42, Math.PI / 2);
  for (const s of [-0.92, 0.92]) for (const d of [-0.4, 0.4]) wheel.add(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 5), X(cx + s), 1.7, Z(cz) + d);
  wheel.add(new THREE.BoxGeometry(0.5, 0.42, 0.4), X(cx) - 0.55, 1.31, Z(cz) - 0.14);
  for (let i = 0; i < 6; i++) top.add(new THREE.CylinderGeometry(0.045, 0.035, 0.12, 8), X(cx) + 0.1 + i * 0.13, 1.16, Z(cz) + 0.2);
  box.add(new THREE.ConeGeometry(1.6, 0.5, 4, 1, false, Math.PI / 4), X(cx), 2.55, Z(cz));
  tint(b, box, 0x9c3b2e);
  tint(b, wheel, 0x2b3034);
  tint(b, top, 0xf0ede4);
  const face = sheet.cell(100, 36, (g, w, h) => {
    fill(g, '#f3ead6', 0, 0, w, h);
    type(g, 'COUNCIL COFFEE', w / 2, h * 0.36, w * 0.9, h * 0.34, { font: SERIF, color: '#7a2a20' });
    type(g, 'COLD BREW  •  BAGELS  •  CREAM', w / 2, h * 0.74, w * 0.86, h * 0.18, { font: SANS, color: '#4a3a30' });
  });
  hang(sheet, O, face, [cx - 1, cz + 0.45], [cx + 1, cz + 0.45], 1, 1.9, 0.38, 1.06, 0.02);
  b.collider(X(cx) - 1, X(cx) + 1, Z(cz) - 0.45, Z(cz) + 0.45, 0, 1.3, true);
  shop(b, O, cx, cz + 1.5, 'Council Coffee', 'coffee before the meeting, more after it', 'cityhall-coffee');
  const say = [
    'Thirty-three of them. They follow nothing, they just stand there and make electricity. We have people like that upstairs, minus the electricity.',
    'At night the fins go blue. Every permit in this town was signed behind that glass.',
    'If you are here about the chickens, that is window four. If you are the chickens, also window four.',
    'The trees run about a third of the building’s lights. The other two thirds is the council talking.',
  ];
  let said = 0;
  const who: P = [2157.6, -5781.6];
  standers(b, 'city-hall', [
    { x: X(who[0]), y: 0, z: Z(who[1]), yaw: 0.3, pose: 'phone' },
    { x: X(cx - 0.3), y: 0, z: Z(cz - 0.9), yaw: 0, pose: 'hold' },
    { x: X(2168.4), y: 0, z: Z(-5794), yaw: 2.6, pose: 'talk' },
    { x: X(2169.4), y: 0, z: Z(-5794.6), yaw: -0.9, pose: 'free' },
    { x: X(2150), y: 0, z: Z(-5764.4), yaw: Math.PI, pose: 'photo' },
  ]);
  b.shopSpots.push({ kind: 'talk', position: b.toWorld(X(who[0]), 0, Z(who[1])), radius: 1.6, label: 'City clerk on a break', hint: 'about the solar trees', say: () => say[said++ % say.length] });
  yield 'people';
  yield* sheet.build(0.04, 0.8, { roughness: 0.5 });
}

/** The hero loader's entry (src/streaming/heroLoader.ts). */
export async function register(registry: DistrictRegistry<DistrictBuilder>): Promise<string[]> {
  return raiseDistrict(await clearing(registry), { // nothing drawn or solid stays in a traffic lane (laneClear.ts)
    id: 'hero-city-hall',
    zone: 'City Hall',
    origin: O,
    site: { x0: 2108, x1: 2236, z0: -5870, z1: -5756 },
    seenFrom: 480,
    paving: null,
    estimate: { vertices: 60000, geometryMB: 3, canvasMB: 8 },
    pieces: [blocks, chamber, plaza],
  });
}
