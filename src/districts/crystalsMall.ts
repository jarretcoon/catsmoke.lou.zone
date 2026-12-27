import * as THREE from 'three';
import {
  ESCALATOR,
  ESCALATORS,
  FRONTS,
  HALL,
  LEVEL_2,
  PLACE_DOOR,
  SLAB,
  STAIR,
  STRIP_DOOR,
  TREEHOUSE,
  TREE_BRIDGE,
  UPPER,
  VOID,
  placeFront,
  stripFront,
  within,
  type P,
} from '../realMap/crystalsHallFacts.ts';
import {
  ARBOURS,
  BEDS,
  BENCHES,
  CAFE,
  CENTRO,
  CONCIERGE,
  GLACIA,
  HALO,
  HOST,
  ICE,
  MASTROS,
  PIERS,
  PLACE_GLASS,
  POTS,
  ROCKS,
  STRIP_GLASS,
  TUBES,
  VINES,
  bowl,
  bridgeSides,
  crystalsBoxes,
  rails,
  type Block,
} from '../realMap/crystalsWalls.ts';
import { viewer, type WorldBuilder } from '../world/builder';
import { GUEST_SHIRTS, Kit, Walkers, gateOpen, glassMat, glowMat, peopleInGroups, usableDoor, vcMat, type GateBox, type PeopleLists } from '../world/interiorKit';
import { Fitout } from '../world/newFloorKit';
import { canvasTex, lazyInterior, mapLit, prng, type Px } from '../world/themedKit';
import { looksUsable } from '../world/usable';
import { clippedBall } from '../world/clippedGreen';
import { Stock } from '../world/stockKit';
import { glowDouble, lightPool, pottedPalm, vcDouble } from '../world/walkinKit';
import '../world/crystalsMallCatalogs';
import { drawShop, shopSign, shopSpot } from './crystalsShops';

/*
 * The Shops at Crystals from inside, made for the true-size map: Daniel Libeskind's building (2009) with David Rockwell's rooms in it. A bent hall runs from
 * the Boulevard doors to the west, white walls that lean and fold up into skylights 70 feet over the floor; the Treehouse stands in it, a mahogany bowl with a
 * long bent neck; flowers lie on the floor like a carpet; Halo is water whirling in glass tubes, Glacia is pillars of ice in a dark pool (both by WET); the grand
 * stair with its lit pink risers goes up between white rocks. One arm leads south to CityCenter Place. Its plan: realMap/crystalsHallFacts.ts, what is solid:
 * realMap/crystalsWalls.ts. Its own numbers are metres from the middle of the great hall: x east, z south.
 */
const UNDER = LEVEL_2 - SLAB;
/** Where the walls stop standing upright and begin to lean. */
const UPRIGHT = 11.9;
type V = readonly [x: number, y: number, z: number];

const WHITE = 0xf3f1ec;
const STEEL = 0xaab0b6;
const DARK = 0x17181b;
const WOOD = 0x5f3420;
const WOOD_2 = 0x4a2717;
const CREAM = 0xe9dfca;
const TAN = 0xc9a878;
const SANS = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

// ---------------------------------------------------------------- flat faces that fold
/** Three- and four-cornered faces, each lit by the way it looks: they go into the kit as one piece. */
class Facets {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];
  constructor(private readonly tile = 2, private readonly shade = 1) {}
  /** One face, turned to look at `to`. */
  tri(a: V, b: V, c: V, color: number, to: V): void {
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-6) return;
    const back = nx * (to[0] - a[0]) + ny * (to[1] - a[1]) + nz * (to[2] - a[2]) < 0;
    const s = (back ? -1 : 1) / l;
    [nx, ny, nz] = [nx * s, ny * s, nz * s];
    const _c = new THREE.Color(color).multiplyScalar(1 - this.shade * (ny < -0.2 ? 0.34 * (0.45 - 0.9 * nx + 1.1 * nz) : 0.3 * (0.5 - 0.5 * (nx * 0.55 + ny * 0.3 - nz * 0.78))));
    const level = Math.abs(ny) > 0.7;
    // a face that looks down is lit by the white all round it, not by the ground under the building: its light comes from the side
    const soft = ny < -0.2;
    const q = soft ? Math.hypot(nx, 0.5, nz) : 1;
    for (const p of back ? [a, c, b] : [a, b, c]) {
      this.pos.push(p[0], p[1], p[2]);
      this.nor.push(soft ? nx / q : nx, soft ? 0.5 / q : ny, soft ? nz / q : nz);
      this.uv.push((level ? p[0] : p[0] * Math.abs(nz) + p[2] * Math.abs(nx)) / this.tile, (level ? p[2] : p[1]) / this.tile);
      this.col.push(_c.r, _c.g, _c.b);
    }
  }
  quad(a: V, b: V, c: V, d: V, color: number, to: V): void {
    this.tri(a, b, c, color, to);
    this.tri(a, c, d, color, to);
  }
  /** A level floor or ceiling, once round, with a hole in it. */
  level(o: ReadonlyArray<readonly [number, number, ...unknown[]]>, y: number, color: number, up: boolean, hole?: readonly P[]): void {
    const pts = [...o, ...(hole ?? [])];
    const v2 = (l: ReadonlyArray<readonly [number, number, ...unknown[]]>): THREE.Vector2[] => l.map((p) => new THREE.Vector2(p[0], p[1]));
    for (const [i, j, m] of THREE.ShapeUtils.triangulateShape(v2(o), hole ? [v2(hole)] : [])) {
      const at = (q: number): V => [pts[q][0], y, pts[q][1]];
      this.tri(at(i), at(j), at(m), color, [pts[i][0], y + (up ? 9 : -9), pts[i][1]]);
    }
  }
  /** Between two lines of points, the shorter way across each time. */
  zip(a: readonly V[], b: readonly V[], color: number, to: (p: V) => V): void {
    const d = (p: V, q: V): number => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    let [i, j] = [0, 0];
    while (i < a.length - 1 || j < b.length - 1) {
      if (j === b.length - 1 || (i < a.length - 1 && d(a[i + 1], b[j]) <= d(a[i], b[j + 1]))) this.tri(a[i], a[i + 1], b[j], color, to(a[i])), i++;
      else this.tri(a[i], b[j], b[j + 1], color, to(b[j])), j++;
    }
  }
  into(k: Kit, m: THREE.Material): void {
    if (!this.pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    k.painted(g, m, 0, 0, 0);
  }
}

const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const _m = new THREE.Matrix4();
/** A square beam from `a` to `b`: `w` wide, `h` high (as near to upright as it can stand). */
function beam(k: Kit, m: THREE.Material, color: number, a: V, b: V, w: number, h: number): void {
  _z.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const long = _z.length();
  if (long < 0.01) return;
  _z.divideScalar(long);
  _x.set(0, 1, 0).cross(_z);
  if (_x.lengthSq() < 1e-4) _x.set(1, 0, 0);
  _x.normalize();
  _y.copy(_z).cross(_x);
  _m.makeBasis(_x, _y, _z).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  k.add(new THREE.BoxGeometry(w, h, long).applyMatrix4(_m), m, color);
}

// ---------------------------------------------------------------- materials of its own
let _terrazzo: THREE.MeshStandardMaterial | null = null;
/** Poured terrazzo, almost white: the colour of a field comes with it. */
function terrazzo(): THREE.MeshStandardMaterial {
  return (_terrazzo ??= mapLit(
    canvasTex(512, 512, (ctx) => {
      ctx.fillStyle = '#f1eee8';
      ctx.fillRect(0, 0, 512, 512);
      const rnd = prng(31);
      for (let i = 0; i < 5200; i++) {
        ctx.fillStyle = ['#cdbfa8', '#ffffff', '#a89a86', '#d8d2c6', '#8d8273', '#e6dccb'][Math.floor(rnd() * 6)];
        ctx.globalAlpha = 0.35 + rnd() * 0.5;
        const s = 1 + rnd() * 3.2;
        ctx.fillRect(rnd() * 512, rnd() * 512, s, s * (0.6 + rnd() * 0.7));
      }
      ctx.globalAlpha = 1;
    }, true),
    0.33,
  ));
}
let _pebbles: THREE.MeshStandardMaterial | null = null;
/** The edging: split pebbles set close in mortar. */
function pebbles(): THREE.MeshStandardMaterial {
  return (_pebbles ??= mapLit(
    canvasTex(256, 256, (ctx) => {
      ctx.fillStyle = '#6a5f50';
      ctx.fillRect(0, 0, 256, 256);
      const rnd = prng(12);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const [cx, cy] = [x * 16 + (y % 2) * 8 + rnd() * 4, y * 16 + 8 + rnd() * 3];
        ctx.fillStyle = ['#8d7f6c', '#d8cdb8', '#a08a70', '#b39d80', '#ece4d4', '#9a6a50', '#c8b8a0', '#7a6c5c'][Math.floor(rnd() * 8)];
        for (const o of [0, -256]) {
          ctx.beginPath();
          const n = 5 + Math.floor(rnd() * 3);
          for (let i = 0; i < n; i++) ctx.lineTo(cx + o + Math.cos((i / n) * 6.283) * 7.6, cy + Math.sin((i / n) * 6.283) * 6.8);
          ctx.fill();
        }
      }
    }, true),
    0.45,
  ));
}
/** What is behind the glass of the skylights: the sky, by the hour. */
const sky = new THREE.MeshBasicMaterial({ vertexColors: true });
/** Ice with a lamp under it. */
const ice = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, emissive: 0x9fb8e8, emissiveIntensity: 0.55 });
/** Where the sun comes through them on to the floor. */
const sun = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
/** The coloured light behind the windows at the west end (James Turrell made it: it changes so slowly that nobody sees it move). */
const shards = new THREE.MeshBasicMaterial({ vertexColors: true });

// ---------------------------------------------------------------- the roof
/** The tops of the walls, from the Boulevard doors round the north side to the west end: x, z, how high, how far in they lean. */
type Top = readonly [x: number, z: number, y: number, lean: number];
const NORTH: readonly Top[] = [
  [73.5, 1, 12.1, 0], [57, 0, 13, 0.7], [53, -2.75, 13.4, 0.6], [53, -11, 12.8, 1.2], [38.6, -14.2, 15, 1.9], [30.4, -8.8, 16.6, 1.2], [22.2, -3.4, 17.6, 0.7], [10.9, -9.82, 15.4, 2.3], [-0.5, -16.3, 13.8, 2.8],
  [-16, -17.5, 16, 1.6], [-34, -18.9, 14.4, 2.9], [-37, -27, 13, 1.5], [-54, -27, 14.6, 3], [-75, -29.2, 12.8, 1.4], [-86, -21, 14.2, 1.6], [-87, -12, 14.4, 1.2],
];
const SOUTH: readonly Top[] = [
  [-87, -12, 14.4, 1.2], [-88, -3, 13.4, 0.9], [-81, -1.5, 13.8, 1.3], [-74.5, 0.1, 14, 0.6], [-74.5, 5.2, 12.8, 1], [-65, 5.3, 14, 2.4], [-55.5, 5.4, 12.9, 1.2], [-39.3, 10.8, 12.8, 1.5], [-29.7, 8.7, 15, 2.6], [-20, 6.6, 15.6, 1.1],
  [-12.3, 9, 14.6, 1.8], [-3, 14.5, 13.8, 2.8], [6.2, 22.7, 15, 1.5], [12.8, 30.2, 13.4, 2.6], [16.6, 36, 12.9, 1.1], [15.6, 42.6, 12.5, 0], [42.3, 42.6, 12.5, 0], [44, 34, 13.4, 1.6], [43.1, 25, 15.2, 2], [42.2, 16.2, 16, 0.9],
  [53, 17.5, 13.2, 1.8], [53, 12.1, 13.4, 0.6], [57, 12.61, 13, 0.7], [73.5, 12.6, 12.1, 0],
];
/** The skylight over the whole length of it: its middle line and half its width. */
const RIDGE: ReadonlyArray<readonly [x: number, z: number, y: number, half: number]> = [
  [70.8, 6.8, 13.9, 1.2], [56, 6.2, 16, 2.3], [38, 4.4, 19, 3.4], [20, 5.4, 21.2, 4], [0, -1.6, 22.2, 4.4], [-20, -5, 20.8, 4], [-40, -9, 19.4, 3.8], [-62, -12, 17.6, 3.5], [-82, -12.6, 15.2, 1.6],
];
/** And over the arm to CityCenter Place. */
const ARM_W: readonly Top[] = [[19.26, 42.6, 12.5, 0], [15, 56, 11.2, 1.4], [16.6, 66, 10.4, 0.8], [17.5, 75.6, 9.4, 0]];
const ARM_E: readonly Top[] = [[36.07, 42.6, 12.5, 0], [31.8, 57.8, 11, 1.5], [27.5, 73, 10, 0.8], [23.4, 75.6, 9.4, 0]];
const ARM_RIDGE: ReadonlyArray<readonly [number, number, number, number]> = [[27.6, 42.6, 12.5, 1.5], [24, 56, 13.4, 1.8], [21.8, 68, 12.2, 1.4], [20.6, 74.4, 10.4, 0.7]];

/** Where a wall's top is, leaning toward the middle of its hall. */
function leaned(t: Top, ridge: ReadonlyArray<readonly [number, number, number, number]>): V {
  let best: P = [0, 0];
  let d = Infinity;
  for (let i = 0; i + 1 < ridge.length; i++) {
    const [a, b] = [ridge[i], ridge[i + 1]];
    const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
    const s = Math.max(0, Math.min(1, ((t[0] - a[0]) * (b[0] - a[0]) + (t[1] - a[1]) * (b[1] - a[1])) / l));
    const p: P = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
    const e = Math.hypot(p[0] - t[0], p[1] - t[1]);
    if (e < d) [d, best] = [e, p];
  }
  return [t[0] + ((best[0] - t[0]) / d) * t[3], t[2], t[1] + ((best[1] - t[1]) / d) * t[3]];
}
/** Seen from under it, on the side of the hall. (Over the bay by the concierge and where the entrance meets the great hall some faces stand almost upright: those are seen from the middle of the room.) */
const inside = (p: V): V => (p[0] > 8 && p[0] < 46 && p[2] > 14 && p[2] < 43 ? [28, 0, 28] : p[0] > 50 && p[0] < 56.5 ? [20, 14, 0] : [p[0], p[1] - 40, p[2]]);

function roof(k: Kit, stock: Stock): void {
  const f = new Facets();
  const white = vcMat(0.72);
  for (const [ridge, tops, along] of [[RIDGE, [NORTH, [...SOUTH].reverse()], 'z'], [ARM_RIDGE, [ARM_W, ARM_E], 'x']] as const) {
    tops.forEach((line, side) => {
      const s = side ? 1 : -1;
      const edge = ridge.map(([x, z, y, half]): V => (along === 'z' ? [x, y, z + s * half] : [x + s * half, y, z]));
      const top = line.map((t) => leaned(t, ridge));
      // the walls above where they stand upright: every stretch in two faces, so it folds
      line.forEach((a, i) => {
        const b = line[i + 1];
        if (!b || (a[1] === 42.6 && b[1] === 42.6)) return;
        const mid: P = [(top[i][0] + top[i + 1][0]) / 2, (top[i][2] + top[i + 1][2]) / 2];
        // (a wall looks into the hall: the foot of it is farther out than its top)
        const n = facing([a[0], a[1]], [b[0], b[1]]);
        // (from close by and below: over the passage some tops are lower than the walls, and the fold comes down toward the hall)
        const see: V = [mid[0] + n[0] * 2.5, along === 'x' ? 1 : (top[i][1] + top[i + 1][1]) / 2 - 4, mid[1] + n[1] * 2.5];
        f.tri([a[0], UPRIGHT, a[1]], [b[0], UPRIGHT, b[1]], top[i], WHITE, see);
        f.tri([b[0], UPRIGHT, b[1]], top[i + 1], top[i], WHITE, see);
      });
      f.zip(top, edge, WHITE, inside);
      // the shaft up to the glass
      for (let i = 0; i + 1 < edge.length; i++) {
        const up = (p: V): V => [p[0], p[1] + 0.5, p[2]];
        const c = ridge[i];
        f.quad(edge[i], edge[i + 1], up(edge[i + 1]), up(edge[i]), WHITE, [c[0], c[2], c[1]]);
      }
    });
    // the glass, in panes of a dark grid
    const pane = (i: number, u: number, v: number): V => {
      const [a, b] = [ridge[i], ridge[i + 1]];
      const m = (n: number): number => a[n] + (b[n] - a[n]) * u;
      const o = m(3) * v;
      return along === 'z' ? [m(0), m(2) + 0.5, m(1) + o] : [m(0) + o, m(2) + 0.5, m(1)];
    };
    const g = new Facets(2, 0);
    for (let i = 0; i + 1 < ridge.length; i++) {
      const [a, b] = [ridge[i], ridge[i + 1]];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      g.quad(pane(i, 0, -1), pane(i, 1, -1), pane(i, 1, 1), pane(i, 0, 1), 0xffffff, [a[0], 0, a[1]]);
      const n = Math.max(2, Math.round(long / 1.9));
      for (let q = 0; q <= n; q++) {
        // every fifth one is a white fin that hangs into the light
        const fin = q % 5 === 2;
        const [p0, p1] = [pane(i, q / n, -1), pane(i, q / n, 1)];
        const low = fin ? 0.45 : 0.08;
        stock.beam(fin ? vcMat(0.8) : vcMat(0.5, 0.4), fin ? WHITE : 0x2a2d33, [p0[0], p0[1] - low, p0[2]], [p1[0], p1[1] - low, p1[2]], fin ? 0.34 : 0.09, fin ? 0.9 : 0.16);
      }
      for (const v of [-0.5, 0, 0.5]) {
        const [p0, p1] = [pane(i, 0, v), pane(i, 1, v)];
        stock.beam(vcMat(0.5, 0.4), 0x2a2d33, [p0[0], p0[1] - 0.07, p0[2]], [p1[0], p1[1] - 0.07, p1[2]], 0.07, 0.14);
      }
    }
    g.into(k, sky);
  }
  // the two ends of the great hall
  const [n0, s0] = [leaned(NORTH[0], RIDGE), leaned(SOUTH[SOUTH.length - 1], RIDGE)];
  const r0 = RIDGE[0];
  f.quad(n0, s0, [r0[0], r0[2], r0[1] + r0[3]], [r0[0], r0[2], r0[1] - r0[3]], WHITE, [r0[0], 0, r0[1]]);
  f.quad([r0[0], r0[2], r0[1] + r0[3]], [r0[0], r0[2], r0[1] - r0[3]], [r0[0], r0[2] + 0.5, r0[1] - r0[3]], [r0[0], r0[2] + 0.5, r0[1] + r0[3]], WHITE, [r0[0] - 9, r0[2], r0[1]]);
  const w = RIDGE[RIDGE.length - 1];
  f.tri(leaned(NORTH[NORTH.length - 1], RIDGE), [w[0], w[2], w[1] - w[3]], [w[0], w[2], w[1] + w[3]], WHITE, [w[0], 0, w[1]]);
  f.quad([w[0], w[2], w[1] + w[3]], [w[0], w[2], w[1] - w[3]], [w[0], w[2] + 0.5, w[1] - w[3]], [w[0], w[2] + 0.5, w[1] + w[3]], WHITE, [w[0] + 9, w[2], w[1]]);
  // and of the arm's: over its doors, and the short ends of its skylight
  const e = ARM_RIDGE[ARM_RIDGE.length - 1];
  f.quad([17.5, 9.4, 75.6], [23.4, 9.4, 75.6], [e[0] + e[3], e[2], e[1]], [e[0] - e[3], e[2], e[1]], WHITE, [e[0], 0, 70]);
  for (const [q, s] of [[ARM_RIDGE[0], 1], [e, -1]] as const) f.quad([q[0] - q[3], q[2], q[1]], [q[0] + q[3], q[2], q[1]], [q[0] + q[3], q[2] + 0.5, q[1]], [q[0] - q[3], q[2] + 0.5, q[1]], WHITE, [q[0], q[2], q[1] + s * 9]);
  f.into(k, white);

  // slots with lamps in them, black, along the folds
  const slot = (a: V, b: V): void => {
    beam(k, vcMat(0.6), 0x0d0e10, a, b, 0.42, 0.05);
    const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 1.1));
    for (let i = 1; i < n; i++) if (i % 4) stock.add(k, 'lamp', () => new THREE.SphereGeometry(0.085, 7, 5), glowMat(), 0xfff4dc, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n - 0.05, a[2] + ((b[2] - a[2]) * i) / n);
  };
  // (each lies in the plane of the ceiling there: between a point on the wall's top and one on the skylight's edge)
  for (const [line, s, i, j, t0, t1] of [
    [NORTH, -1, 4, 2, 0.12, 0.85], [NORTH, -1, 8, 4, 0.1, 0.8], [NORTH, -1, 9, 5, 0.15, 0.85], [NORTH, -1, 12, 6, 0.1, 0.8], [NORTH, -1, 13, 7, 0.2, 0.85],
    [SOUTH, 1, 5, 7, 0.1, 0.8], [SOUTH, 1, 8, 6, 0.12, 0.85], [SOUTH, 1, 11, 4, 0.1, 0.82], [SOUTH, 1, 12, 4, 0.12, 0.8], [SOUTH, 1, 13, 3, 0.1, 0.8], [SOUTH, 1, 17, 2, 0.1, 0.82], [SOUTH, 1, 15, 3, 0.1, 0.72],
  ] as const) {
    const a = leaned(line[i], RIDGE);
    const r = RIDGE[j];
    const b: V = [r[0], r[2], r[1] + s * r[3]];
    const at = (t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.08, a[2] + (b[2] - a[2]) * t];
    slot(at(t0), at(t1));
  }
}

/** Which way an edge of a hall looks into it: the plan goes round with the hall on one side. */
function facing(a: P, b: P): P {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const n: P = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  const [mx, mz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const open = (x: number, z: number): boolean => within(HALL, x, z) || within(UPPER, x, z);
  return open(mx + n[0] * 0.3, mz + n[1] * 0.3) && !open(mx - n[0] * 0.3, mz - n[1] * 0.3) ? n : open(mx - n[0] * 0.3, mz - n[1] * 0.3) && !open(mx + n[0] * 0.3, mz + n[1] * 0.3) ? [-n[0], -n[1]] : n;
}

// ---------------------------------------------------------------- walls and floors
const same = (p: readonly unknown[], q: readonly unknown[]): boolean => p[0] === q[0] && p[1] === q[1];
/** `bare`: told of every stretch of Level 1 wall with no shop in it: its middle, the way it looks, how long. */
function shell(k: Kit, stock: Stock, bare: (at: P, n: P, long: number) => void): void {
  const f = new Facets();
  const edges = (level: 1 | 2): void => {
    const o: ReadonlyArray<readonly [number, number, 'rail'?]> = level === 1 ? HALL : UPPER;
    const [y0, y1] = level === 1 ? [0, UNDER] : [LEVEL_2, UPRIGHT];
    const tall = level === 1 ? 5.5 : 4.3;
    o.forEach((a, i) => {
      const b = o[(i + 1) % o.length];
      if (a[2]) return;
      if ((a[0] === STRIP_DOOR.glass && b[0] === STRIP_DOOR.glass) || (a[1] === PLACE_DOOR.glass && b[1] === PLACE_DOOR.glass)) return;
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const at = (s: number): P => [a[0] + ((b[0] - a[0]) * s) / long, a[1] + ((b[1] - a[1]) * s) / long];
      const u: P = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
      const n = level === 1 ? sideOf(HALL, a, b) : sideOf(UPPER, a, b);
      const see: V = [a[0] + n[0] * 50, 5, a[1] + n[1] * 50];
      const rect = (s0: number, s1: number, lo: number, hi: number, c = WHITE): void => {
        if (s1 - s0 < 0.02 || hi - lo < 0.02) return;
        const [p, q] = [at(s0), at(s1)];
        f.quad([p[0], lo, p[1]], [q[0], lo, q[1]], [q[0], hi, q[1]], [p[0], hi, p[1]], c, see);
      };
      let from = 0;
      const mine = FRONTS.filter((s) => s.level === level && same(s.a, a) && same(s.b, b)).sort((p, q) => p.at - q.at);
      const low = Math.min(y1, a[1] > 75 && b[1] > 75 ? PLACE_DOOR.h : 99);
      for (const s of mine) {
        rect(from, s.at - s.w / 2, y0, low);
        rect(s.at - s.w / 2, s.at + s.w / 2, y0 + tall - 0.02, low);
        from = s.at + s.w / 2;
      }
      rect(from, long, y0, low);
      // a dark foot along the bare wall, and lines where its panels meet
      from = 0;
      for (const [s0, s1] of [...mine.map((s) => [s.at - s.w / 2, s.at + s.w / 2] as const), [long, long] as const]) {
        if (s0 - from > 0.4) {
          const [p, q] = [at(from), at(s0)];
          beam(k, vcMat(0.5), 0x8f8b84, [p[0] + n[0] * 0.02, y0 + 0.08, p[1] + n[1] * 0.02], [q[0] + n[0] * 0.02, y0 + 0.08, q[1] + n[1] * 0.02], 0.05, 0.16);
          if (level === 1 && low > 5) bare(at((from + s0) / 2), n, s0 - from);
          const m = Math.floor((s0 - from) / 2.6);
          for (let c = 1; c <= m; c++) {
            const [px, pz] = at(from + ((s0 - from) * c) / (m + 1));
            const tilt = ((c * 7 + i * 3) % 5) - 2;
            stock.beam(vcMat(0.8), 0xc9c5bd, [px + n[0] * 0.012, y0 + 0.16, pz + n[1] * 0.012], [px + n[0] * 0.012 + u[0] * tilt * 0.16, Math.min(low, y0 + 4.4), pz + n[1] * 0.012 + u[1] * tilt * 0.16], 0.022, 0.022);
          }
        }
        from = s1;
      }
      // where Level 2 does not lie over it, the wall goes on up
      if (level === 1 && low > 5) {
        const past = (s: number): boolean => at(s)[0] > 53 - 1e-6 || at(s)[1] > 42.6 - 1e-6;
        const cut = past(0) === past(long) ? null : a[0] > 53 !== b[0] > 53 && (a[0] > 53 || b[0] > 53) ? ((53 - a[0]) / (b[0] - a[0])) * long : ((42.6 - a[1]) / (b[1] - a[1])) * long;
        if (cut === null) {
          if (past(long / 2)) rect(0, long, low, UPRIGHT);
        } else if (past(0)) rect(0, cut, low, UPRIGHT);
        else rect(cut, long, low, UPRIGHT);
      }
    });
  };
  edges(1);
  edges(2);
  // over the mouth of the passage to CityCenter Place, and over the arm on Level 2
  f.quad([17.5, PLACE_DOOR.h, 75.6], [23.4, PLACE_DOOR.h, 75.6], [23.4, 9.4, 75.6], [17.5, 9.4, 75.6], WHITE, [20, 6, 60]);
  for (const [a, b] of [[15.6, 19.26], [36.07, 42.3]]) f.quad([a, UPRIGHT, 42.6], [b, UPRIGHT, 42.6], [b, 12.5, 42.6], [a, 12.5, 42.6], WHITE, [30, 9, 30]);
  // the ceiling under Level 2
  const level2: P[] = UPPER.map((p) => [p[0], p[1]]);
  f.level(level2, UNDER, 0xf6f4ef, false, VOID);
  f.into(k, vcMat(0.75));
  // Level 2's edge: a white band round the great void, dark laths and thin lamps on it
  const band = new Facets();
  const edge = (a: P, b: P, n: P, i: number): void => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u: P = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    const at = (s: number, o: number, y: number): V => [a[0] + u[0] * s + n[0] * o, y, a[1] + u[1] * s + n[1] * o];
    const see: V = [a[0] + n[0] * 50, 4, a[1] + n[1] * 50];
    band.quad(at(0, 0, UNDER - 0.55), at(long, 0, UNDER - 0.55), at(long, 0.16, LEVEL_2 + 0.02), at(0, 0.16, LEVEL_2 + 0.02), WHITE, see);
    band.quad(at(0, 0, UNDER - 0.55), at(long, 0, UNDER - 0.55), at(long, -0.3, UNDER), at(0, -0.3, UNDER), WHITE, [a[0] - n[0] * 9, 0, a[1] - n[1] * 9]);
    const m = Math.floor(long / 2.3);
    for (let q = 0; q < m; q++) {
      const s = ((q + 0.5) * long) / m;
      const w = 0.55 + ((q * 7 + i) % 4) * 0.14;
      const [y, o] = [6.72 + ((q * 5 + i * 3) % 3) * 0.14, 0.17];
      stock.beam(vcMat(0.8), 0x2c1a12, at(s - w, o, y), at(s + w * 0.4, o, y), 0.05, 0.05);
      stock.beam(vcMat(0.8), 0x2c1a12, at(s - w * 0.2, o, y - 0.17), at(s + w, o, y - 0.17), 0.05, 0.05);
      if (q % 2 === 0) stock.beam(glowMat(), 0xfff8ea, at(s - 0.1, o + 0.02, y + 0.17), at(s + 1.05, o + 0.02, y + 0.17), 0.045, 0.045);
    }
  };
  VOID.forEach((a, i) => {
    const b = VOID[(i + 1) % VOID.length];
    const s = sideOf(VOID, a, b);
    edge(a, b, s, i);
  });
  edge([19.26, 42.6], [36.07, 42.6], [0, 1], 3);
  edge([53, -2.75], [53, 12.1], [1, 0], 5);
  band.into(k, vcMat(0.7));
  // its rail: glass between steel posts
  for (const [a, b] of [...rails(), ...bridgeSides()]) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const y = LEVEL_2;
    beam(k, glassMat(), 0xffffff, [a[0], y + 0.56, a[1]], [b[0], y + 0.56, b[1]], 0.02, 0.86);
    beam(k, vcMat(0.3, 0.8), STEEL, [a[0], y + 1.08, a[1]], [b[0], y + 1.08, b[1]], 0.06, 0.05);
    beam(k, vcMat(0.6), 0xe6e3dc, [a[0], y + 0.05, a[1]], [b[0], y + 0.05, b[1]], 0.14, 0.12);
    const n = Math.max(1, Math.round(long / 1.7));
    for (let q = 0; q <= n; q++) stock.box(k, vcMat(0.25, 0.8), STEEL, a[0] + ((b[0] - a[0]) * q) / n, y + 0.55, a[1] + ((b[1] - a[1]) * q) / n, 0.05, 1.1, 0.05);
  }
  // cans in the low ceilings
  for (let x = -84; x < 53; x += 3.1) for (let z = -27; z < 42; z += 3.1) {
    const px = x + ((Math.round(z * 7) % 3) - 1) * 0.3;
    const around = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]] as const;
    if (around.every(([dx, dz]) => within(HALL, px + dx, z + dz) && within(UPPER, px + dx, z + dz) && !within(VOID, px + dx, z + dz))) k.can(px, UNDER - 0.012, z, 0.13, 0xfff0d8);
  }
}
/** The side of the edge a-b that is inside the shape `o`, as a direction one metre long. */
function sideOf(o: ReadonlyArray<readonly [number, number, ...unknown[]]>, a: readonly unknown[], b: readonly unknown[]): P {
  const [ax, az, bx, bz] = [a[0], a[1], b[0], b[1]] as number[];
  const l = Math.hypot(bx - ax, bz - az);
  const n: P = [(bz - az) / l, -(bx - ax) / l];
  return within(o, (ax + bx) / 2 + n[0] * 0.05, (az + bz) / 2 + n[1] * 0.05) ? n : [-n[0], -n[1]];
}

/** A soft curve through `pts`. */
const curve = (pts: readonly P[], n: number): P[] => {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  return c.getPoints(n).map((p) => [p.x, p.z] as P);
};
/** A band on the floor along `line`, `w` wide; `paint` gives the colour of its n-th piece. */
function ribbon(f: Facets, line: readonly P[], w: number, y: number, paint: (n: number) => number): void {
  const side = line.map((p, i): P => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
  });
  for (let i = 0; i + 1 < line.length; i++) {
    const at = (j: number, s: number): V => [line[j][0] + side[j][0] * s, y, line[j][1] + side[j][1] * s];
    f.quad(at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1), paint(i), [line[i][0], y + 9, line[i][1]]);
  }
}
const PEBBLE = [0x8d7f6c, 0xd8cdb8, 0x6f6456, 0xb39d80, 0xece4d4, 0x9a6a50];
const pebble = (n: number): number => PEBBLE[(n * 5 + ((n * n) % 7)) % PEBBLE.length];

function floors(k: Kit): void {
  const f = new Facets(1.6, 0);
  const edging = new Facets(1.1, 0);
  f.level(HALL, 0.03, CREAM, true);
  // big round fields in a warmer stone, edged with pebbles
  const field = (line: readonly P[], w: number, c: number): void => {
    ribbon(f, line, w, 0.034, () => c);
    for (const s of [-1, 1]) {
      const off = line.map((p, i): P => {
        const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [p[0] - ((b[1] - a[1]) / l) * (w / 2) * s, p[1] + ((b[0] - a[0]) / l) * (w / 2) * s];
      });
      ribbon(edging, off, 0.26, 0.038, () => 0xffffff);
    }
  };
  field(curve([[71, 7], [58, 5.6], [46, 2], [36, -0.5], [27, 7]], 120), 4.6, TAN);
  field(curve([[33.5, 32], [28.5, 25], [17.5, 17.8], [7, 11.2], [-5, 3.6]], 120), 3.4, 0xd2b58a);
  field(curve([[7, -4.6], [-4, -8.6], [-16, -9.2], [-29, -10.2]], 100), 2, TAN);
  field(curve([[-24, -1.8], [-31, -1.4], [-36, 1.2], [-46, 0.6], [-56, -4]], 90), 2.6, 0xd2b58a);
  field(curve([[29.6, 40], [27.4, 47], [21.6, 54], [23.8, 63], [20.4, 74], [20.4, 85.5]], 130), 2.4, TAN);
  field(curve([[-58, -22], [-68, -23], [-78, -17], [-80, -8], [-70, -4.6]], 110), 3.2, 0xd2b58a);
  // dark boards at the foot of the grand stair and round the Treehouse
  const rnd = prng(5);
  const boards = (x0: number, x1: number, z0: number, z1: number): void => {
    for (let z = z0; z < z1 - 0.01; z += 0.2) {
      let x = x0;
      while (x < x1 - 0.01) {
        const e = Math.min(x1, x + 1.2 + rnd() * 1.8);
        f.quad([x, 0.042, z], [e, 0.042, z], [e, 0.042, z + 0.192], [x, 0.042, z + 0.192], [0x7a4426, 0x5f3420, 0x8a5230, 0x6a3a22][Math.floor(rnd() * 4)], [x, 9, z]);
        x = e;
      }
    }
  };
  f.quad([STAIR.x0 - 0.02, 0.038, -14.6], [-30.4, 0.038, -14.6], [-30.4, 0.038, -7.41], [STAIR.x0 - 0.02, 0.038, -7.41], 0x2a160e, [-32, 9, -11]);
  boards(STAIR.x0 - 0.02, -30.4, -14.6, -7.4);
  const T = TREEHOUSE;
  for (let i = 0; i < 40; i++) for (const [r0, r1] of [[2.2, 3.1], [3.1, 4]]) {
    const [a, b] = [(i / 40) * Math.PI * 2, ((i + 0.94) / 40) * Math.PI * 2];
    const at = (r: number, q: number): V => [T.x + Math.cos(q) * r, 0.044, T.z + Math.sin(q) * r];
    f.quad(at(r0, a), at(r1, a), at(r1, b), at(r0, b), [0x7a4426, 0x5f3420, 0x8a5230, 0x6a3a22][Math.floor(rnd() * 4)], [T.x, 9, T.z]);
  }
  // Level 2: the same stone, a band of the warmer one along the rail
  f.level(UPPER.map((p) => [p[0], p[1]] as P), LEVEL_2 + 0.012, 0xe4dbc8, true, VOID);
  for (const line of [curve([[49.4, 9.8], [49.4, -6.5], [38.4, -9.4], [22.2, 1.4], [-0.9, -11.4], [-33.5, -14.6], [-37.6, -25.4], [-54, -25.4]], 170), curve([[-55, 2], [-39, 7], [-20, 2.8], [-10.4, 5.6], [-0.4, 11.4], [9.6, 20.2], [16.4, 28], [20.8, 38.6], [35, 38.6]], 170)]) {
    ribbon(f, line, 1.1, LEVEL_2 + 0.016, () => TAN);
  }
  f.into(k, terrazzo());
  edging.into(k, pebbles());
}

// ---------------------------------------------------------------- the grand stair, the rocks, the escalators
function stair(k: Kit, agate: Px, f: Fitout): void {
  const { x0, x1, z0, z1, flights, steps, landing } = STAIR;
  const go = (x0 - x1 - landing * (flights - 1)) / (flights * steps);
  const rise = LEVEL_2 / (flights * steps);
  const [zm, wide] = [(z0 + z1) / 2, z1 - z0];
  let x = x0;
  let y = 0;
  const side = new Facets();
  const cheek: Array<[number, number]> = [[x0 + 0.35, 0.98]];
  for (let q = 0; q < flights; q++) {
    cheek.push([x, y + 1.02]);
    for (let i = 0; i < steps; i++) {
      // the riser glows, rose agate behind glass; the tread is wood
      f.sheet.quad(k, agate, x + 0.004, y + rise * 0.4, zm, wide - 0.3, rise * 0.62, Math.PI / 2, 0xffdcdc);
      y += rise;
      k.box(vcMat(0.45), i % 2 ? WOOD : 0x6a3c26, x - go / 2 + 0.005, y - 0.026, zm, go + 0.06, 0.052, wide);
      x -= go;
    }
    cheek.push([x, y + 1.02]);
    if (q < flights - 1) {
      k.box(vcMat(0.45), WOOD, x - landing / 2, y - 0.018, zm, landing + 0.04, 0.036, wide);
      for (let i = 1; i < 6; i++) k.box(vcMat(0.6), WOOD_2, x - (landing * i) / 6, y + 0.002, zm, 0.012, 0.004, wide);
      x -= landing;
    }
  }
  cheek.push([x1 - 0.02, LEVEL_2 + 1.02]);
  for (const [z, s] of [[z0, -1], [z1, 1]] as const) {
    for (let i = 0; i + 1 < cheek.length; i++) {
      const [[ax, ay], [bx, by]] = [cheek[i], cheek[i + 1]];
      const n = Math.max(1, Math.round((ax - bx) / 0.62));
      for (let q = 0; q < n; q++) {
        const [px, qx] = [ax + ((bx - ax) * q) / n, ax + ((bx - ax) * (q + 1)) / n];
        const [py, qy] = [ay + ((by - ay) * q) / n, ay + ((by - ay) * (q + 1)) / n];
        const c = (q + i) % 2 ? WOOD : 0x6e3f27;
        for (const d of [0, 0.22]) side.quad([px, 0, z + s * d], [qx, 0, z + s * d], [qx, qy, z + s * d], [px, py, z + s * d], c, [px, 4, z + (d ? s : -s) * 9]);
      }
      beam(k, vcMat(0.4), WOOD_2, [ax, ay + 0.02, z + s * 0.11], [bx, by + 0.02, z + s * 0.11], 0.3, 0.07);
      beam(k, vcMat(0.3, 0.8), 0xc8a878, [ax, ay + 0.14, z - s * 0.02], [bx, by + 0.14, z - s * 0.02], 0.05, 0.05);
    }
    k.box(vcMat(0.5), WOOD_2, x0 + 0.35, 0.49, z + s * 0.11, 0.05, 0.98, 0.24);
  }
  side.into(k, vcMat(0.5));

  // the rocks: white, folded, with flowers at their feet
  const rock = new Facets(2, 1.6);
  for (const [n, r] of ROCKS.entries()) {
    const mid = (i: number): number => r.z0 + (r.z1 - r.z0) * (i % 2 ? 0.72 : 0.3);
    const see: V = [r.line[2][0], 30, (r.z0 + r.z1) / 2];
    for (let i = 0; i + 1 < r.line.length; i++) {
      const [[ax, ay], [bx, by]] = [r.line[i], r.line[i + 1]];
      const [am, bm]: [V, V] = [[ax, ay, mid(i)], [bx, by, mid(i + 1)]];
      for (const z of [r.z0, r.z1]) {
        const k0 = (z === r.z0) === (i % 2 === 0) ? 0.62 : 0.86;
        const k1 = (z === r.z0) === (i % 2 === 1) ? 0.62 : 0.86;
        const [a, b]: [V, V] = [[ax, ay * k0, z], [bx, by * k1, z]];
        rock.tri(a, b, am, WHITE, see);
        rock.tri(b, bm, am, WHITE, see);
        const out: V = [ax, 2, z + (z === r.z0 ? -9 : 9)];
        rock.quad([ax, 0, z], [bx, 0, z], b, a, WHITE, out);
      }
    }
    const [tx, ty] = r.line[0];
    const [t0, t1] = n ? [0.62 * ty, 0.86 * ty] : [0.62 * ty, 0.86 * ty];
    rock.tri([tx, 0, r.z0], [tx, 0, r.z1], [tx, ty, mid(0)], WHITE, [0, 3, r.z0]);
    rock.tri([tx, 0, r.z0], [tx, t0, r.z0], [tx, ty, mid(0)], WHITE, [0, 3, r.z0]);
    rock.tri([tx, 0, r.z1], [tx, t1, r.z1], [tx, ty, mid(0)], WHITE, [0, 3, r.z0]);
  }
  // the wall behind all of it, seen from the room under Level 2
  rock.quad([x1 - 0.12, 0, -21.2], [x1 - 0.12, 0, -2.3], [x1 - 0.12, UNDER, -2.3], [x1 - 0.12, UNDER, -21.2], WHITE, [-90, 3, -10]);
  rock.into(k, vcMat(0.75));
}

function escalators(k: Kit): void {
  const { x0, x1 } = ESCALATOR;
  const y = LEVEL_2;
  const pts = [[x0 + 0.7, 0], [x1, 0], [x1, y - 0.42], [x0 - 0.7, 0.04], [x0 + 0.7, 0.05]].map(([u, v]) => new THREE.Vector2(u, v));
  for (const { z } of ESCALATORS) {
    k.add(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 1.5, bevelEnabled: false }), vcMat(0.6), 0xe9e6df, 0, 0, z - 0.75);
    for (const q of [-1, 1]) {
      const zz = z + q * 0.7;
      const line = (dy: number, w: number, h: number, m: THREE.Material, c: number, a = 0, b = 0): void => beam(k, m, c, [x0 + a, dy, zz], [x1 - b, y + dy, zz], w, h);
      line(0.02, 0.2, 0.22, vcMat(0.3, 0.75), STEEL);
      line(0.55, 0.03, 0.85, glassMat(), 0xffffff);
      line(0.98, 0.1, 0.07, vcMat(0.55), 0x15171b);
      line(0.16, 0.03, 0.03, glowMat(), 0xfff2d8);
      for (const [ex, ey, s] of [[x0 + 0.35, 0.95, 1], [x1 - 0.3, y + 0.95, -1]]) {
        k.box(vcMat(0.55), 0x15171b, ex, ey, zz, 0.9, 0.07, 0.1);
        k.box(glassMat(), 0xffffff, ex, ey - 0.45, zz, 0.8, 0.85, 0.03);
        k.cyl(vcMat(0.55), 0x15171b, ex + s * 0.45, ey - 0.2, zz, 0.23, 0.23, 0.1, 14, 0, Math.PI / 2);
      }
    }
    k.box(vcMat(0.4, 0.7), 0x6a6f76, x0 + 0.6, 0.05, z, 1.2, 0.03, 1.2);
    k.box(vcMat(0.4, 0.7), 0x6a6f76, x1 - 0.5, y + 0.03, z, 1, 0.03, 1.2);
  }
}

// ---------------------------------------------------------------- the Treehouse
/** How far from its middle the ribs are, by height: a foot, a waist, the bowl round Level 2, and in again to the neck. */
const RIBS: ReadonlyArray<readonly [r: number, y: number]> = [[2.05, 0.05], [1.62, 0.9], [1.36, 2.1], [1.42, 3.3], [1.95, 4.6], [3.05, 5.8], [4.35, 6.7], [5.05, 7.7], [5.25, 8.9], [5, 10.2], [4.35, 11.4], [3.5, 12.3]];
function treehouse(k: Kit): void {
  const { x: tx, z: tz } = TREEHOUSE;
  const wood = vcMat(0.5);
  const both = vcDouble(0.5);
  const r = (y: number): number => {
    for (let i = 0; i + 1 < RIBS.length; i++) if (y <= RIBS[i + 1][1]) return RIBS[i][0] + ((RIBS[i + 1][0] - RIBS[i][0]) * (y - RIBS[i][1])) / (RIBS[i + 1][1] - RIBS[i][1]);
    return RIBS[RIBS.length - 1][0];
  };
  const swirl = (y: number): number => (y / 12.3) * 0.75;
  // the way in from the bridge stays open, as high as a door
  const door = Math.atan2(-TREE_BRIDGE.dir[1], -TREE_BRIDGE.dir[0]);
  const free = (a: number, y: number): boolean => {
    const d = Math.atan2(Math.sin(a - door), Math.cos(a - door));
    return y > 6.95 && y < 10.1 && Math.abs(d) < 0.36;
  };
  const at = (a: number, y: number, more = 0): V => [tx + Math.cos(a) * (r(y) + more), y, tz + Math.sin(a) * (r(y) + more)];
  const N = 26;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    for (let j = 0; j + 1 < RIBS.length; j++) for (const h of [0, 0.5]) {
      const y0 = RIBS[j][1] + (RIBS[j + 1][1] - RIBS[j][1]) * h;
      const y1 = RIBS[j][1] + (RIBS[j + 1][1] - RIBS[j][1]) * (h + 0.5);
      const [a0, a1] = [a + swirl(y0), a + swirl(y1)];
      if (free(a0, y0) || free(a1, y1)) continue;
      // a flat rib, deep to the middle and thin to the side
      const [p, q] = [at(a0, y0), at(a1, y1)];
      const [p2, q2] = [at(a0, y0, -0.3), at(a1, y1, -0.3)];
      const g = new Facets(2, 0.9);
      const t: P = [-Math.sin(a0) * 0.045, Math.cos(a0) * 0.045];
      const off = (v: V, s: number): V => [v[0] + t[0] * s, v[1], v[2] + t[1] * s];
      const c = i % 3 ? WOOD : 0x74422a;
      g.quad(off(p, 1), off(q, 1), off(q2, 1), off(p2, 1), c, [p[0] + t[0] * 99, p[1], p[2] + t[1] * 99]);
      g.quad(off(p, -1), off(q, -1), off(q2, -1), off(p2, -1), c, [p[0] - t[0] * 99, p[1], p[2] - t[1] * 99]);
      g.quad(off(p, 1), off(q, 1), off(q, -1), off(p, -1), 0x86502f, [tx + (p[0] - tx) * 9, p[1], tz + (p[2] - tz) * 9]);
      g.quad(off(p2, 1), off(q2, 1), off(q2, -1), off(p2, -1), WOOD_2, [tx, p[1], tz]);
      g.into(k, wood);
    }
  }
  // the laths round it, a gold light behind every second one
  const M = 30;
  for (let y = 0.45, n = 0; y < 12.2; y += y < 6 ? 0.52 : 0.44, n++) {
    const g = new Facets(2, 0.6);
    const lamp = new Facets(2, 0);
    for (let i = 0; i < M; i++) {
      const [a0, a1] = [(i / M) * Math.PI * 2, ((i + 1) / M) * Math.PI * 2];
      if (free(a0, y) || free(a1, y)) continue;
      const [p, q] = [at(a0, y, -0.1), at(a1, y, -0.1)];
      const up = (v: V, h: number): V => [v[0], v[1] + h, v[2]];
      g.quad(p, q, up(q, 0.13), up(p, 0.13), n % 2 ? WOOD : 0x6a3c26, [tx + (p[0] - tx) * 9, y, tz + (p[2] - tz) * 9]);
      if (n % 2) {
        const [pi, qi] = [at(a0, y, -0.2), at(a1, y, -0.2)];
        lamp.quad(up(pi, 0.03), up(qi, 0.03), up(qi, 0.11), up(pi, 0.11), 0xffc870, [tx, y, tz]);
      }
    }
    g.into(k, both);
    lamp.into(k, glowDouble());
  }
  // the foot, the floor of the bowl and what it stands on
  k.cyl(wood, WOOD_2, tx, 0.18, tz, 2.16, 2.26, 0.36, 36);
  k.cyl(glowMat(), 0xffc870, tx, 0.03, tz, 2.3, 2.3, 0.03, 36);
  k.cyl(wood, WOOD_2, tx, 3.6, tz, 1, 1, 7, 20);
  k.cyl(wood, 0x6e4028, tx, LEVEL_2 - 0.1, tz, 4.75, 4.4, 0.24, 36);
  k.cyl(wood, WOOD_2, tx, LEVEL_2 - 0.4, tz, 4.3, 2.4, 0.4, 30);
  // the rail inside the bowl, and the bridge to it
  for (const [a, b] of bowl()) {
    beam(k, vcMat(0.3, 0.8), 0xc8a878, [a[0], LEVEL_2 + 1.05, a[1]], [b[0], LEVEL_2 + 1.05, b[1]], 0.06, 0.05);
    beam(k, glassMat(), 0xffffff, [a[0], LEVEL_2 + 0.56, a[1]], [b[0], LEVEL_2 + 0.56, b[1]], 0.02, 0.9);
    beam(k, vcMat(0.6), WOOD_2, [a[0], LEVEL_2 + 0.08, a[1]], [b[0], LEVEL_2 + 0.08, b[1]], 0.1, 0.14);
  }
  const { from, dir, half, long } = TREE_BRIDGE;
  const deck = Math.atan2(dir[0], dir[1]);
  const mid = long / 2 - 0.4;
  k.box(wood, 0x6e4028, from[0] + dir[0] * mid, LEVEL_2 - 0.09, from[1] + dir[1] * mid, half * 2 + 0.2, 0.24, long + 0.3, deck);
  k.box(vcMat(0.6), WHITE, from[0] + dir[0] * mid, LEVEL_2 - 0.36, from[1] + dir[1] * mid, half * 2 + 0.1, 0.32, long, deck);

  // the neck: hoops and long laths, bent up to an open mouth under the skylight
  const path = new THREE.CatmullRomCurve3([[23.2, 11.2, 16.8], [20.6, 13.1, 14.6], [14.8, 14.9, 9.8], [8, 16.4, 5], [1.4, 17.3, 0.8]].map(([a, b, c]) => new THREE.Vector3(a, b, c)));
  const H = 20;
  const G = 22;
  const hoop: V[][] = [];
  for (let i = 0; i <= H * 2; i++) {
    const t = i / (H * 2);
    const p = path.getPointAt(t);
    const d = path.getTangentAt(t);
    const s = new THREE.Vector3(0, 1, 0).cross(d).normalize();
    const u = d.clone().cross(s);
    const rr = 3.75 - 1.35 * Math.min(1, t * 1.5) + 0.35 * Math.max(0, t - 0.66);
    hoop.push(Array.from({ length: G + 1 }, (_, g) => {
      const a = (g / G) * Math.PI * 2 + t * 0.7;
      const [c, e] = [Math.cos(a) * rr, Math.sin(a) * rr];
      return [p.x + s.x * c + u.x * e, p.y + s.y * c + u.y * e, p.z + s.z * c + u.z * e];
    }));
  }
  const mids = hoop.map((_, i): V => {
    const p = path.getPointAt(i / (H * 2));
    return [p.x, p.y, p.z];
  });
  const lath = new Facets(2, 0.9);
  const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  /** Inside the bowl, over the heads at the bar. */
  const inBowl = (v: V): boolean => v[1] < 11.6 && Math.hypot(v[0] - tx, v[2] - tz) < r(Math.max(LEVEL_2, v[1])) - 0.25;
  const away = (v: V, m: V): V => [v[0] + (v[0] - m[0]) * 9, v[1] + (v[1] - m[1]) * 9, v[2] + (v[2] - m[2]) * 9];
  for (let i = 0; i < H * 2; i++) for (let g = 0; g < G; g++) {
    // each lath runs over some of the hoops only: the laths end where they like
    const run = (i + g * 5) % 17;
    if (run > 13) continue;
    const [a, b] = [hoop[i][g], hoop[i + 1][g]];
    if (inBowl(a) || inBowl(b)) continue;
    const [a2, b2] = [mix(a, hoop[i][g + 1], 0.56), mix(b, hoop[i + 1][g + 1], 0.56)];
    lath.quad(a, b, b2, a2, g % 3 ? WOOD : 0x74422a, away(a, mids[i]));
  }
  lath.into(k, both);
  const gold = new Facets(2, 0);
  const ringed = new Facets(2, 0.9);
  for (let i = 0; i <= H * 2; i += 2) for (let g = 0; g < G; g++) {
    if (i % 8 !== 0 && (g + i) % 9 > 5) continue;
    const [a, b] = [hoop[i][g], hoop[i][g + 1]];
    if (inBowl(a) || inBowl(b)) continue;
    const j = Math.min(H * 2, i + 1);
    const [a2, b2] = [mix(hoop[i][g], hoop[j][g], 0.42), mix(hoop[i][g + 1], hoop[j][g + 1], 0.42)];
    const pull = (v: V, s: number): V => mix(mids[i], v, s);
    ringed.quad(pull(a, 0.96), pull(b, 0.96), pull(b2, 0.96), pull(a2, 0.96), 0x7c4a2e, away(a, mids[i]));
    if (i % 4 === 0) gold.quad(pull(a, 0.93), pull(b, 0.93), pull(mix(b, b2, 0.5), 0.93), pull(mix(a, a2, 0.5), 0.93), 0xffc060, mids[i]);
  }
  ringed.into(k, both);
  gold.into(k, glowDouble());
  // its mouth: a white rim
  const rim = new Facets(2, 0.8);
  const last = hoop[H * 2];
  const d = path.getTangentAt(1);
  for (let g = 0; g < G; g++) {
    const [a, b] = [last[g], last[g + 1]];
    const m = mids[H * 2];
    const out = (v: V, s: number, o: number): V => [m[0] + (v[0] - m[0]) * s + d.x * o, m[1] + (v[1] - m[1]) * s + d.y * o, m[2] + (v[2] - m[2]) * s + d.z * o];
    rim.quad(out(a, 0.93, 0.35), out(b, 0.93, 0.35), out(b, 1.1, 0.35), out(a, 1.1, 0.35), 0xf4f2ee, [m[0] + d.x * 90, m[1] + d.y * 90, m[2] + d.z * 90]);
    rim.quad(out(a, 1.1, 0.35), out(b, 1.1, 0.35), out(b, 1.1, -0.35), out(a, 1.1, -0.35), 0xf4f2ee, away(a, m));
    rim.quad(out(a, 0.93, 0.35), out(b, 0.93, 0.35), out(b, 0.93, -0.35), out(a, 0.93, -0.35), 0xe6e2da, m);
  }
  rim.into(k, both);
  // three thin cables hold it up
  for (const t of [0.55, 0.8, 1]) {
    const p = path.getPointAt(t);
    beam(k, vcMat(0.4, 0.8), 0x8a8f96, [p.x, p.y + 2.4, p.z], [p.x - 0.6, 21, p.z - 1], 0.025, 0.025);
  }
}

// ---------------------------------------------------------------- water, ice, flowers, vines
function water(k: Kit): void {
  const f = new Facets(2, 0);
  const leaf: P[] = [];
  const n = 40;
  for (let i = 0; i <= n; i++) leaf.push([-HALO.long + (2 * HALO.long * i) / n, -(Math.sin((Math.PI * i) / n) ** 0.8) * HALO.wide]);
  for (let i = n - 1; i > 0; i--) leaf.push([-HALO.long + (2 * HALO.long * i) / n, Math.sin((Math.PI * i) / n) ** 0.8 * HALO.wide]);
  const [c, s] = [Math.cos(HALO.turn), Math.sin(HALO.turn)];
  const world = leaf.map(([u, v]): P => [HALO.x + u * c - v * s, HALO.z + u * s + v * c]);
  f.level(world, 0.05, 0x1b2230, true);
  f.level(GLACIA, 0.05, 0x141b2c, true);
  f.into(k, vcMat(0.08, 0.35));
  const edge = new Facets(1.1, 0);
  for (const o of [world, GLACIA]) {
    const line: P[] = [];
    o.forEach((a, i) => {
      const b = o[(i + 1) % o.length];
      const m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.7));
      for (let q = 0; q < m; q++) line.push([a[0] + ((b[0] - a[0]) * q) / m, a[1] + ((b[1] - a[1]) * q) / m]);
    });
    ribbon(edge, [...line, line[0]], 0.34, 0.058, () => 0xffffff);
  }
  edge.into(k, pebbles());
  // lamps in the floor of both, like stars
  const rnd = prng(77);
  for (const [o, m, col] of [[world, 26, [0x4a7aff, 0xbfd6ff, 0x7a5aff]], [GLACIA, 26, [0xffffff, 0x9ab8ff, 0x5a6aff]]] as const) for (let i = 0, t = 0; i < m && t < 900; t++) {
    const [x, z] = [o[0][0] - 1 + rnd() * 17, o[0][1] - 5 + rnd() * 9];
    if (!within(o, x, z)) continue;
    const g = new THREE.CircleGeometry(0.05 + rnd() * 0.08, 8).rotateX(-Math.PI / 2);
    k.add(g, glowMat(), col[i % 3], x, 0.056, z);
    i++;
  }
  for (const [x, z, r, h] of TUBES) {
    const lean = ((Math.round(x * 13) % 5) - 2) * 0.02;
    k.cyl(glassMat(), 0xffffff, x, h / 2, z, r, r, h, 18, 0, 0, lean);
    k.cyl(vcMat(0.2, 0.7), 0x9ab0c8, x, 0.09, z, r + 0.05, r + 0.07, 0.1, 18);
    k.add(new THREE.TorusGeometry(r, 0.014, 4, 18).rotateX(Math.PI / 2), vcMat(0.1, 0.4), 0xdfeaf6, x, h, z);
    k.cyl(glowMat(), 0x5a8aff, x, 0.15, z, r * 0.86, r * 0.86, 0.03, 16);
    lightPool(k, x, z, r * 3.4, 0x14264a, 0.062);
  }
  for (const [x, z, r, h] of ICE) {
    const g = new THREE.CylinderGeometry(r * 0.86, r, h, 16, 7);
    const p = g.getAttribute('position');
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      // whiter where it is thin and wet, bluer in the heart and at the foot
      const u = p.getY(i) / h + 0.5;
      const s = 0.8 + 0.12 * Math.sin(u * 11 + x * 3) + 0.12 * u;
      const w = 1 + 0.035 * Math.sin(u * 8 + x * 5);
      p.setX(i, p.getX(i) * w);
      p.setZ(i, p.getZ(i) * w);
      col.set([0.74 * s, 0.86 * s, s], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    k.painted(g, ice, x, h / 2, z);
    lightPool(k, x, z, 1.1, 0x26344e, 0.062);
  }
}

/** A poinsettia: a wide star of leaves with a smaller one standing in it. */
function blossom(): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  for (const [n, r, y, up, turn] of [[6, 0.19, 0, 0.035, 0], [5, 0.12, 0.03, 0.055, 0.4]]) for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + turn;
    const p = (t: number, q: number, h: number): number[] => [Math.cos(t) * q, y + h, Math.sin(t) * q];
    const [o, l, t, s] = [p(a, 0.01, 0), p(a - 0.42, r * 0.58, up), p(a, r, up * 0.5), p(a + 0.42, r * 0.58, up)];
    for (const [k, v] of [[0, o], [1, t], [1, l], [0, o], [1, s], [1, t]] as Array<[number, number[]]>) {
      pos.push(...v);
      nor.push(Math.cos(a) * 0.35, 0.93, Math.sin(a) * 0.35);
      const c = (k ? (v === t ? 1.05 : 0.86) : 0.45) * (n === 6 ? 0.86 : 1.08);
      col.push(c, c, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
/** Flowers as one mesh each: a low head of petals, coloured one by one. */
function flowers(group: THREE.Group, k: Kit): void {
  const rnd = prng(404);
  const spots: Array<[number, number, number, number]> = [];
  const col = new THREE.Color();
  const soil = new Facets(2, 0);
  const edge = new Facets(1.1, 0);
  for (const [n, bed] of BEDS.entries()) {
    soil.level(bed, 0.2, n ? 0x5a2436 : 0x6a1420, true);
    bed.forEach((a, i) => {
      const b = bed[(i + 1) % bed.length];
      const s = sideOf(bed, a, b);
      soil.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 0.2, b[1]], [a[0], 0.2, a[1]], 0x3a2a20, [a[0] - s[0] * 9, 0.1, a[1] - s[1] * 9]);
    });
    const line: P[] = [];
    bed.forEach((a, i) => {
      const b = bed[(i + 1) % bed.length];
      const m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.7));
      for (let q = 0; q < m; q++) line.push([a[0] + ((b[0] - a[0]) * q) / m, a[1] + ((b[1] - a[1]) * q) / m]);
    });
    ribbon(edge, [...line, line[0]], 0.42, 0.06, () => 0xffffff);
    const [x0, x1, z0, z1] = [Math.min(...bed.map((p) => p[0])), Math.max(...bed.map((p) => p[0])), Math.min(...bed.map((p) => p[1])), Math.max(...bed.map((p) => p[1]))];
    // big blossoms laid out in small ones
    const suns: Array<[number, number, number]> = n ? [[3.4, 1.4, 1.25], [7.6, 5.6, 1]] : [[14.3, 8.2, 1.35], [17.2, 7.2, 0.7]];
    for (let x = x0; x < x1; x += 0.255) for (let z = z0; z < z1; z += 0.255) {
      const [px, pz] = [x + (rnd() - 0.5) * 0.12, z + (rnd() - 0.5) * 0.12];
      if (!within(bed, px, pz)) continue;
      const s = suns.find(([sx, sz, r]) => Math.hypot(px - sx, pz - sz) < r);
      let c: number;
      if (s) {
        const u = Math.hypot(px - s[0], pz - s[1]) / s[2];
        const a = Math.atan2(pz - s[1], px - s[0]);
        c = u < 0.3 ? 0x7a4a1a : u < 0.62 + 0.3 * Math.abs(Math.cos(a * 4)) ? 0xf6ecc4 : 0x3f6a2c;
      } else if (!n) c = [0xc21a2c, 0xa81222, 0xd62a38][Math.floor(rnd() * 3)];
      else {
        // patches: red, rose and green, with straight edges like the building's
        const q = Math.sin(px * 0.62 + pz * 0.3) + Math.sin(pz * 0.85 - px * 0.35);
        c = q > 0.75 ? [0xc21a2c, 0xb0162a][Math.floor(rnd() * 2)] : q > -0.35 ? [0xe28aa0, 0xd8748e, 0xf0b0bc][Math.floor(rnd() * 3)] : q > -0.75 ? 0x4a7a34 : [0xc21a2c, 0xd62a38][Math.floor(rnd() * 2)];
      }
      spots.push([px, pz, c, 0.85 + rnd() * 0.4]);
    }
  }
  soil.into(k, vcMat(0.9));
  edge.into(k, pebbles());
  const mesh = new THREE.InstancedMesh(blossom(), new THREE.MeshStandardMaterial({ roughness: 0.85, vertexColors: true, side: THREE.DoubleSide }), spots.length);
  mesh.name = 'crystals/flowers';
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  spots.forEach(([x, z, c, s], i) => {
    q.setFromEuler(e.set((rnd() - 0.5) * 0.5, rnd() * 6, (rnd() - 0.5) * 0.5));
    mesh.setMatrixAt(i, m.compose(_x.set(x, 0.21 + rnd() * 0.06, z), q, _y.set(s, 0.9 + rnd() * 0.6, s)));
    mesh.setColorAt(i, col.setHex(c));
  });
  mesh.computeBoundingSphere();
  group.add(mesh);
}

function vines(k: Kit, stock: Stock): void {
  const green = vcMat(0.8);
  for (const [n, [x, z]] of VINES.entries()) {
    const rnd = prng(90 + n);
    k.cyl(vcMat(0.9), 0x8d7f6c, x, 0.2, z, 0.95, 1.02, 0.4, 20);
    for (let i = 0; i < 26; i++) stock.add(k, 'stone', () => new THREE.SphereGeometry(0.09, 5, 4), vcMat(0.8), pebble(i), x + Math.cos(i * 0.242) * 0.92, 0.36, z + Math.sin(i * 0.242) * 0.92);
    const top = [7.4, 8.4, 6.8][n];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + n;
      const [cx, cz] = [Math.cos(a), Math.sin(a)];
      // a plank of dark steel with slots of light in it, bent outward at the top
      beam(k, vcMat(0.5, 0.4), 0x33291f, [x + cx * 0.42, 0.3, z + cz * 0.42], [x + cx * 0.3, top * 0.7, z + cz * 0.3], 0.36, 0.1);
      beam(k, vcMat(0.5, 0.4), 0x33291f, [x + cx * 0.3, top * 0.7, z + cz * 0.3], [x + cx * 1.7, top + 0.3, z + cz * 1.7], 0.26, 0.1);
      for (let q = 0; q < 5; q++) stock.box(k, glowMat(), 0xffcf80, x + cx * 0.4, 0.8 + q * 0.62, z + cz * 0.4, 0.05, 0.26, 0.05, -a);
    }
    for (const [h, r, o] of [[top - 1.7, 1.75, 0.6], [top, 2.3, -0.5], [top + 0.7, 1.4, 0.9]]) {
      const [ox, oz] = [x + Math.cos(o + n) * 0.7, z + Math.sin(o + n) * 0.7];
      k.add(new THREE.TorusGeometry(r, 0.05, 4, 26).rotateX(Math.PI / 2), vcMat(0.5, 0.4), 0x33291f, ox, h, oz);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        stock.beam(vcMat(0.25, 0.8), 0x3a3026, [ox, h, oz], [ox + Math.cos(a) * r, h, oz + Math.sin(a) * r], 0.05, 0.04);
        const at = r * (0.72 + rnd() * 0.3);
        const wide = 1 + rnd() * 0.55;
        stock.add(k, 'leaves', () => clippedBall(0.34, 46, 0.24, 1, 0x3a6a2e, 0), green, i % 2 ? 0xffffff : 0xb8d0b0, ox + Math.cos(a) * at, h + 0.12, oz + Math.sin(a) * at, [wide * 1.25, wide * 0.62, wide * 1.25], rnd() * 6);
        if (i % 2) stock.add(k, 'leaves', () => clippedBall(0.34, 46, 0.24, 1, 0x3a6a2e, 0), green, 0xd8e8c8, ox + Math.cos(a) * r, h - 0.42, oz + Math.sin(a) * r, [0.5, 1.2 + rnd() * 0.8, 0.5], rnd() * 6);
        // the leaf of the canopy itself: dark boards between two spokes
        const b = a + (Math.PI * 2) / 9;
        const board = new Facets(2, 0.6);
        for (const [q0, q1] of [[0.28, 0.5], [0.54, 0.74], [0.78, 0.97]]) {
          const pt = (t: number, q: number): V => [ox + Math.cos(t) * r * q, h + 0.03, oz + Math.sin(t) * r * q];
          board.quad(pt(a + 0.04, q0), pt(b - 0.04, q0), pt(b - 0.04, q1), pt(a + 0.04, q1), 0x5a4634, [ox, h - 9, oz]);
        }
        if (i % 4 !== 3) board.into(k, vcDouble(0.6));
      }
    }
  }
}

// ---------------------------------------------------------------- what stands about
/** A folded white bench with a wooden seat. */
function bench(k: Kit, b: Block): void {
  k.at(b.x, b.level === 1 ? 0 : LEVEL_2, b.z, b.ry, () => {
    const f = new Facets(2, 1.4);
    const [h, d] = [b.w / 2, b.d / 2];
    for (const s of [-1, 1]) f.quad([-h * 0.94, 0, s * d * 0.7], [h * 0.9, 0, s * d * 0.6], [h, 0.4, s * d], [-h, 0.4, s * d], WHITE, [0, 0.2, s * 9]);
    for (const s of [-1, 1]) f.quad([s * h * 0.92, 0, -d * 0.65], [s * h * 0.92, 0, d * 0.65], [s * h, 0.4, d], [s * h, 0.4, -d], WHITE, [s * 9, 0.2, 0]);
    f.into(k, vcMat(0.6));
    for (let i = 0; i < 5; i++) k.box(vcMat(0.5), i % 2 ? WOOD : 0x74422a, 0, 0.42, -d + (b.d * (i + 0.5)) / 5, b.w, 0.05, b.d / 5 - 0.015);
    k.box(glowMat(), 0xffe6c0, 0, 0.03, 0, b.w - 0.5, 0.03, b.d - 0.4);
  });
}
/** A bent wood arbour over a round sofa: open to the south-east. */
function arbour(k: Kit, stock: Stock, x: number, z: number, r: number): void {
  const y = LEVEL_2;
  const wood = vcMat(0.8);
  const [from, span] = [0.35 + Math.PI / 4, Math.PI * 2 - 1.5];
  const at = (a: number, t: number): V => {
    // up from its foot and over to a crown that is not in the middle
    const q = t * Math.PI * 0.56;
    const rr = r * Math.cos(q) + 0.5 * t;
    return [x + Math.cos(a) * rr + t * t * 0.5, y + 2.9 * Math.sin(q) ** 0.85 + 0.04, z + Math.sin(a) * rr + t * t * 0.3];
  };
  const n = 15;
  for (let i = 0; i <= n; i++) {
    const a = from + (span * i) / n;
    for (let q = 0; q < 7; q++) {
      stock.beam(wood, i % 2 ? 0x7a5540 : 0x6a4634, at(a, q / 7), at(a, (q + 1) / 7), 0.06, 0.05);
      if (i < n && q > 0) stock.beam(wood, 0x7a5540, at(a, q / 7), at(a + span / n, (q + (i % 2 ? 1 : -1) * 0.5) / 7), 0.045, 0.04);
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = from + (span * (i + 0.5)) / 9;
    const [cx, cz] = [x + Math.cos(a) * (r - 0.45), z + Math.sin(a) * (r - 0.45)];
    const w = ((r - 0.1) * span) / 9;
    k.box(vcMat(0.85), 0xb8b0a6, cx, y + 0.24, cz, w, 0.44, 0.74, Math.PI / 2 - a);
    k.box(vcMat(0.85), 0xa89f94, x + Math.cos(a) * (r - 0.16), y + 0.66, z + Math.sin(a) * (r - 0.16), w, 0.5, 0.16, Math.PI / 2 - a);
    if (i % 3 === 1) k.box(vcMat(0.9), 0xc85a6a, cx + Math.cos(a) * 0.12, y + 0.6, cz + Math.sin(a) * 0.12, 0.4, 0.34, 0.14, Math.PI / 2 - a, -0.25);
  }
  k.cyl(vcMat(0.3, 0.2), 0x2a2420, x, y + 0.42, z, 0.42, 0.42, 0.05, 18);
  k.cyl(vcMat(0.3, 0.7), 0x8a7a60, x, y + 0.2, z, 0.05, 0.24, 0.4, 10);
  k.cyl(glowMat(), 0xffd49a, x + 0.1, y + 0.52, z, 0.05, 0.05, 0.12, 8);
}

/** Shapes cut in a wall: `at` metres along a-b, corners in the wall's own metres; what shines in them, and a dark bar here and there. */
function cut(k: Kit, a: P, b: P, corners: ReadonlyArray<readonly [number, number]>, m: THREE.Material, color: number, bars: number): void {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = sideOf(UPPER, a, b);
  const at = ([s, y]: readonly [number, number], o: number): V => [a[0] + ((b[0] - a[0]) * s) / long + n[0] * o, y, a[1] + ((b[1] - a[1]) * s) / long + n[1] * o];
  const f = new Facets(2, 0);
  const see: V = [a[0] + n[0] * 60, 9, a[1] + n[1] * 60];
  for (let i = 1; i + 1 < corners.length; i++) f.tri(at(corners[0], 0.03), at(corners[i], 0.03), at(corners[i + 1], 0.03), color, see);
  f.into(k, m);
  corners.forEach((c, i) => beam(k, vcMat(0.6), 0xdad6ce, at(c, 0.05), at(corners[(i + 1) % corners.length], 0.05), 0.1, 0.1));
  const [s0, s1] = [Math.min(...corners.map((c) => c[0])), Math.max(...corners.map((c) => c[0]))];
  for (let i = 1; i <= bars; i++) {
    const s = s0 + ((s1 - s0) * i) / (bars + 1);
    const ys: number[] = [];
    corners.forEach((c, q) => {
      const d = corners[(q + 1) % corners.length];
      if (c[0] > s !== d[0] > s) ys.push(c[1] + ((d[1] - c[1]) * (s - c[0])) / (d[0] - c[0]));
    });
    if (ys.length === 2) beam(k, vcMat(0.5, 0.4), 0x2a2d33, at([s, ys[0]], 0.05), at([s, ys[1]], 0.05), 0.06, 0.06);
  }
}

/** The photographs: black and white, a hat against the light, silk, a coat with a bag, a shoe; shapes and shadows, nobody in particular. */
function photo(ctx: CanvasRenderingContext2D, w: number, h: number, n: number): void {
  const shade = (y0: number, y1: number, a: string, c: string): CanvasGradient => {
    const g = ctx.createLinearGradient(0, y0, w * 0.35, y1);
    g.addColorStop(0, a);
    g.addColorStop(1, c);
    return g;
  };
  const blob = (fill: string | CanvasGradient, pts: ReadonlyArray<readonly [number, number]>): void => {
    // a closed soft shape through the points
    ctx.fillStyle = fill;
    ctx.beginPath();
    const at = (i: number): readonly [number, number] => pts[(i + pts.length) % pts.length];
    ctx.moveTo(((at(0)[0] + at(1)[0]) / 2) * w, ((at(0)[1] + at(1)[1]) / 2) * h);
    for (let i = 1; i <= pts.length; i++) ctx.quadraticCurveTo(at(i)[0] * w, at(i)[1] * h, ((at(i)[0] + at(i + 1)[0]) / 2) * w, ((at(i)[1] + at(i + 1)[1]) / 2) * h);
    ctx.fill();
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  ctx.fillStyle = shade(0, h, ['#f1f0ee', '#b9b9b8', '#e4e3e0', '#6d6d70'][n], ['#a4a4a4', '#565658', '#a9a8a6', '#1d1d20'][n]);
  ctx.fillRect(0, 0, w, h);
  if (n === 0) {
    // from the side, against the light: a wide hat, a long neck, a high collar
    blob('#0f0f11', [[0.06, 1.1], [0.12, 0.86], [0.34, 0.72], [0.42, 0.6], [0.42, 0.46], [0.6, 0.46], [0.6, 0.6], [0.74, 0.72], [0.94, 0.84], [1, 1.1]]);
    blob('#0f0f11', [[0.36, 0.28], [0.6, 0.26], [0.66, 0.36], [0.72, 0.415], [0.665, 0.435], [0.675, 0.47], [0.65, 0.5], [0.6, 0.535], [0.46, 0.53], [0.34, 0.44]]);
    blob('#0a0a0c', [[-0.04, 0.36], [0.24, 0.27], [0.5, 0.24], [0.8, 0.2], [1.02, 0.15], [0.86, 0.27], [0.56, 0.33], [0.22, 0.37]]);
    blob('#0a0a0c', [[0.26, 0.3], [0.28, 0.12], [0.46, 0.07], [0.64, 0.09], [0.7, 0.24], [0.48, 0.3]]);
    blob('rgba(255,255,255,0.5)', [[0.27, 0.262], [0.48, 0.232], [0.71, 0.2], [0.71, 0.215], [0.48, 0.25], [0.275, 0.28]]);
  } else if (n === 1) {
    // silk, in folds
    for (let i = 0; i < 11; i++) {
      const [x, y] = [-0.35 + i * 0.13, 0.04 * Math.sin(i * 2.1)];
      const g = ctx.createLinearGradient(x * w, 0, (x + 0.24) * w, h * 0.12);
      g.addColorStop(0, '#1c1c1f');
      g.addColorStop(0.45, i % 3 ? '#a9a8a6' : '#efeeea');
      g.addColorStop(1, '#3a3a3d');
      blob(g, [[x, -0.1], [x + 0.2, -0.1], [x + 0.3, 0.3 + y], [x + 0.18, 0.62], [x + 0.42, 1.1], [x + 0.16, 1.1], [x - 0.02, 0.66], [x + 0.12, 0.3 + y]]);
    }
  } else if (n === 2) {
    blob('rgba(0,0,0,0.25)', [[0.2, 0.97], [0.6, 0.94], [0.98, 0.98], [0.6, 1.01]]);
    for (const x of [0.4, 0.56]) blob('#1a1a1c', [[x - 0.05, 0.7], [x + 0.06, 0.7], [x + 0.04, 0.97], [x - 0.04, 0.97]]);
    blob(shade(h * 0.2, h * 0.8, '#54545a', '#111113'), [[0.36, 0.2], [0.62, 0.2], [0.74, 0.32], [0.74, 0.6], [0.84, 0.86], [0.5, 0.9], [0.18, 0.86], [0.28, 0.6], [0.24, 0.32]]);
    blob('#f2f1ee', [[0.44, 0.19], [0.55, 0.19], [0.54, 0.3], [0.5, 0.36], [0.45, 0.3]]);
    blob(shade(h * 0.04, h * 0.2, '#f6f5f2', '#a5a3a1'), [[0.42, 0.06], [0.56, 0.06], [0.58, 0.15], [0.5, 0.21], [0.41, 0.15]]);
    blob('#17171a', [[0.38, 0.15], [0.4, 0.03], [0.52, 0.01], [0.61, 0.05], [0.61, 0.13], [0.55, 0.07], [0.44, 0.08]]);
    blob('#0c0c0e', [[0.74, 0.56], [0.95, 0.56], [0.98, 0.72], [0.72, 0.72]]);
    ctx.strokeStyle = '#0c0c0e';
    ctx.lineWidth = w * 0.016;
    ctx.beginPath();
    ctx.arc(w * 0.85, h * 0.57, w * 0.07, Math.PI, 0);
    ctx.stroke();
  } else {
    // one shoe, very high
    blob('rgba(0,0,0,0.4)', [[0.02, 0.79], [0.5, 0.765], [1, 0.79], [0.5, 0.82]]);
    blob(shade(h * 0.3, h * 0.8, '#fafaf8', '#a3a2a0'), [[0.1, 0.3], [0.24, 0.36], [0.4, 0.55], [0.62, 0.69], [0.86, 0.72], [0.99, 0.775], [0.7, 0.785], [0.5, 0.75], [0.3, 0.58], [0.16, 0.49], [0.08, 0.42]]);
    blob('#f1f0ed', [[0.07, 0.38], [0.18, 0.44], [0.14, 0.58], [0.13, 0.785], [0.095, 0.785], [0.09, 0.56]]);
    blob('#1a1a1d', [[0.16, 0.38], [0.24, 0.4], [0.42, 0.59], [0.6, 0.695], [0.56, 0.71], [0.36, 0.6], [0.22, 0.47]]);
  }
  ctx.restore();
}

export function buildCrystals(b: WorldBuilder): void {
  const f = new Fitout(b, 'Crystals', [2048, 1024]);
  // It is drawn in four turns, so the game never waits long for one: the hall, what stands in it (`f`), the shops, and the people.
  type Turn = Array<(k: Kit, stock: Stock) => void>;
  const [hall, shops]: [Turn, Turn] = [[], []];
  /** Everybody who does not walk: told by the three, made in the last. */
  const ppl: PeopleLists = { seated: [], standing: [] };
  /** The small things among `f`. */
  let stock = new Stock();
  const { sheet } = f;
  const signs = new Map(FRONTS.map((s) => [s.id, shopSign(sheet, s)] as const));
  const agate = sheet.add(420, 22, (ctx, w, h) => {
    const rnd = prng(8);
    ctx.fillStyle = '#e88a94';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      ctx.fillStyle = ['#fbd6d4', '#f6b8bc', '#d8586a', '#e8828e', '#f3a4aa', '#c8485e'][Math.floor(rnd() * 6)];
      ctx.beginPath();
      ctx.ellipse(rnd() * w, rnd() * h, 0.9 + rnd() * 1.9, 2 + rnd() * 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const photos = [0, 1, 2, 3].map((i) => sheet.add(280, 402, (ctx, w, h) => photo(ctx, w, h, i)));
  const plain = (w: number, h: number, s: string, fg: string, bg: string, font = SANS, weight = '600', space = 3): Px =>
    sheet.add(w, h, (ctx, pw, ph) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, pw, ph);
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const c = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
      c.letterSpacing = `${space}px`;
      let size = ph * 0.66;
      do ctx.font = `${weight} ${size}px ${font}`;
      while (ctx.measureText(s).width > pw - 16 && (size -= 1) > 8);
      ctx.fillText(s, pw / 2 + space / 2, ph / 2 + 1);
      c.letterSpacing = '0px';
    });
  const pic = {
    name: plain(620, 72, 'CRYSTALS', '#ffffff', '#1a1d22', SANS, '300', 18),
    shops: plain(420, 40, 'THE SHOPS AT CRYSTALS', '#4a4d52', '#f3f1ec', SANS, '400', 5),
    aria: plain(560, 48, 'THE GATEWAY TO ARIA', '#4a4d52', '#f3f1ec', SANS, '400', 6),
    concierge: plain(300, 40, 'CONCIERGE', '#ffffff', '#3a3e45', SANS, '400', 6),
    centro: plain(360, 52, 'BAR CENTRO', '#ffd9a0', '#2a1c14', SANS, '700', 5),
    mastros: plain(420, 52, "MASTRO'S OCEAN CLUB", '#ffe2ae', '#3a1f12', 'Georgia, serif', '400', 2),
    place: plain(420, 40, 'CITYCENTER PLACE', '#ffffff', '#1a1d22', SANS, '400', 5),
    strip: plain(420, 40, 'LAS VEGAS BOULEVARD', '#ffffff', '#1a1d22', SANS, '400', 5),
    // what is to be seen through the doors from across the street, where the hall itself is not drawn
    far: sheet.add(440, 122, (ctx, w, h) => farView(ctx, w, h, 0)),
    farPlace: sheet.add(240, 122, (ctx, w, h) => farView(ctx, w, h, 1)),
    hours: sheet.add(150, 60, (ctx, w, h) => {
      ctx.fillStyle = '#1a1d22';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.font = `400 13px ${SANS}`;
      ctx.fillText('SUN to THU 11 to 9', w / 2, 24);
      ctx.fillText('FRI & SAT 10 to 10', w / 2, 44);
    }),
  };

  // ---- what is solid: the boxes that hold the camera and carry Level 2 (the walls themselves come with the district: crystalsWalls.ts)
  for (const [x0, x1, z0, z1, y0, y1, wall] of crystalsBoxes()) b.collider(x0, x1, z0, z1, y0, y1, wall);

  // ---- the building
  hall.push((k, stock) => {
    let n = 0;
    shell(k, stock, (at, way, long) => {
      // the great photographs on the walls between the shops
      if (long < 5.4) return;
      for (const u of long > 13 ? [-long / 4, long / 4] : [0]) {
        const [x, z] = [at[0] + way[1] * u, at[1] - way[0] * u];
        const ry = Math.atan2(way[0], way[1]);
        k.at(x, 0, z, ry, () => {
          k.box(vcMat(0.5), 0x1a1b1e, 0, 2.75, 0.03, 2.54, 3.6, 0.05);
          sheet.quad(k, photos[n++ % photos.length], 0, 2.75, 0.062, 2.44, 3.5);
        });
      }
    });
    floors(k);
    roof(k, stock);
  });
  f.draw((k) => {
    stair(k, agate, f);
    escalators(k);
    treehouse(k);
    water(k);
    vines(k, stock);
  });
  hall.push((k) => {
    // the great white piers
    const g = new Facets(2, 1.5);
    for (const p of PIERS) {
      const [tx, ty, tz] = p.to;
      const h = p.w / 2;
      const foot: V[] = [[p.x - h, p.y0, p.z - h * 0.7], [p.x + h, p.y0, p.z - h * 0.7], [p.x + h, p.y0, p.z + h * 0.7], [p.x - h, p.y0, p.z + h * 0.7]];
      const head: V[] = [[tx - h * 1.7, ty, tz - h], [tx + h * 1.7, ty, tz - h], [tx + h * 1.7, ty, tz + h], [tx - h * 1.7, ty, tz + h]];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        const m: V = [(foot[i][0] + foot[j][0]) / 2, p.y0, (foot[i][2] + foot[j][2]) / 2];
        g.quad(foot[i], foot[j], head[j], head[i], WHITE, [p.x + (m[0] - p.x) * 90, p.y0, p.z + (m[2] - p.z) * 90]);
      }
    }
    g.into(k, vcMat(0.72));
    // windows cut into the white above Level 2: the sky in some, Turrell's light in the ones at the west end
    const N1: P = [53, -11], N2: P = [38.6, -14.2];
    cut(k, N1, N2, [[2, 8.6], [6.4, 8.9], [7.6, 11.4], [3.4, 11.2]], sky, 0xffffff, 4);
    cut(k, [-0.5, -16.3], [-34, -18.9], [[4, 8.7], [9, 8.4], [10.4, 11.3], [6.8, 11.5]], sky, 0xffffff, 5);
    cut(k, [-0.5, -16.3], [-34, -18.9], [[14, 9], [16.4, 8.8], [15.7, 11.2]], sky, 0xffffff, 0);
    cut(k, [-0.5, -16.3], [-34, -18.9], [[20.5, 8.6], [27.5, 9], [26, 11.4], [19.4, 11.1]], sky, 0xffffff, 6);
    cut(k, [-3, 14.5], [6.2, 22.7], [[1.6, 8.7], [5.4, 8.5], [6.6, 11.2], [3.2, 11.4]], sky, 0xffffff, 3);
    cut(k, [6.2, 22.7], [12.8, 30.2], [[2, 9], [7, 8.7], [6, 11.2]], sky, 0xffffff, 2);
    cut(k, [-54, -27], [-75, -29.2], [[3, 8.4], [9.4, 8.8], [8, 11.4], [4.6, 11.1]], sky, 0xffffff, 5);
    const W1: P = [-75, -29.2], W2: P = [-86, -21];
    cut(k, W1, W2, [[1.2, 9.4], [4.6, 9], [4.9, 11.3], [1.7, 11.5]], shards, 0xffffff, 0);
    cut(k, W1, W2, [[6, 9.9], [7.6, 9.7], [7.8, 10.9], [6.4, 11.1]], shards, 0xe8d0ff, 0);
    cut(k, W1, W2, [[8.8, 9.2], [12.2, 9.6], [11.6, 11.5], [9.3, 11.2]], shards, 0xffffff, 0);
    cut(k, [-88, -3], [-81, -1.5], [[1, 8.9], [4.2, 9.3], [3.8, 11.5], [1.5, 11]], shards, 0xe8d0ff, 0);
    cut(k, [-74.5, 0.1], [-81, -1.5], [[1, 9.2], [2.4, 9], [2.6, 10.6]], shards, 0xffffff, 0);
    // names on the walls
    const [n1, n2] = [sideOf(UPPER, W1, W2), sideOf(HALL, [-54, -27], [-75, -29.2])];
    sheet.quad(k, pic.aria, (W1[0] + W2[0]) / 2 + n1[0] * 0.05, 8.72, (W1[1] + W2[1]) / 2 + n1[1] * 0.05, 5.2, 0.45, Math.atan2(n1[0], n1[1]), 0xffffff, true);
    sheet.quad(k, pic.shops, -65 + n2[0] * 0.05, 4.6, -28.15 + n2[1] * 0.05, 6.6, 0.63, Math.atan2(n2[0], n2[1]), 0xffffff, true);
    sheet.quad(k, pic.shops, STAIR.x1 - 0.14, 4.4, -11, 6.6, 0.63, -Math.PI / 2, 0xffffff, true);
    // the glass wall over the Boulevard doors: it leans, and no two panes are the same
    const gx = STRIP_DOOR.glass;
    const { z0, z1 } = STRIP_DOOR;
    const g2 = new Facets(2, 0);
    g2.quad([gx, 3.3, z0], [gx, 3.3, z1], [gx, 12.1, z1], [gx, 12.1, z0], 0xf2f8ff, [0, 6, 6]);
    g2.into(k, sky);
    for (const [ax, ay, bx, by] of [[0, 3.3, 0.8, 12.1], [1.7, 3.3, 1.7, 12.1], [3.4, 3.3, 4.4, 12.1], [5.1, 3.3, 5, 12.1], [6.8, 3.3, 7.9, 12.1], [8.6, 3.3, 8.4, 12.1], [10.2, 3.3, 11.3, 12.1], [0, 5.4, 11.6, 5.9], [0, 7.8, 11.6, 7.2], [0, 9.6, 11.6, 10.3]]) beam(k, vcMat(0.4, 0.5), 0x2a2d33, [gx - 0.06, ay, z0 + ax], [gx - 0.06, by, z0 + bx], 0.12, 0.12);
    // where the sun lies on the floor
    const s = new Facets(2, 0);
    for (const [x, z, w, d] of [[44, 1.2, 5, 2.4], [30, 8, 6, 3], [22, 28.5, 4, 3], [2, 11.6, 5, 1.8], [-5, -4, 3, 3.4], [-24, -6.4, 6, 2.4], [26, 52, 1.8, 6]]) s.quad([x - w, 0.07, z - d], [x + w, 0.07, z - d * 0.6], [x + w * 0.8, 0.07, z + d], [x - w * 1.1, 0.07, z + d * 0.7], 0x5a5344, [x, 9, z]);
    s.into(k, sun);
  });

  /** The chairs of the café: where, and the way whoever sits there looks. */
  const cafeChairs = CAFE.flatMap(([x, z, a]) => [0, Math.PI].map((q): [number, number, number] => [x + Math.sin(a + q) * 0.7, z + Math.cos(a + q) * 0.7, a + q + Math.PI]));

  // ---- the shops
  for (const s of FRONTS) {
    shopSpot(b, s);
    shops.push((k, stock) => drawShop(k, stock, s, sheet, signs.get(s.id)!, ppl));
  }

  // ---- the concierge, the desk of the Treehouse, the two bars
  const facingOf = (q: Block, out: number): [number, number] => [q.x + Math.sin(q.ry) * out, q.z + Math.cos(q.ry) * out];
  {
    const [cx, cz] = facingOf(CONCIERGE, 1.3);
    b.shopSpots.push({ kind: 'store', catalog: 'cr-concierge', position: new THREE.Vector3(cx, 0, cz), radius: 2.1, label: 'Crystals Concierge', hint: 'a map, a ribbon, a very stiff bag' });
    looksUsable('desk', cx, cz);
    const [hx, hz] = facingOf(HOST, 1.1);
    b.shopSpots.push({ kind: 'talk', position: new THREE.Vector3(hx, LEVEL_2, hz), radius: 1.3, label: "Mastro's host", hint: 'a table in a tree', say: () => 'A table for one cat? The bar is just over the bridge. Please do not sharpen anything on the Treehouse.' });
  }
  f.draw((k, ppl) => {
    k.at(CONCIERGE.x, 0, CONCIERGE.z, CONCIERGE.ry, () => {
      const g = new Facets(2, 1.4);
      const h = CONCIERGE.w / 2;
      g.quad([-h, 0, 0.28], [h, 0, 0.28], [h + 0.1, 1.04, 0.44], [-h - 0.1, 1.04, 0.44], WHITE, [0, 0.5, 9]);
      for (const q of [-1, 1]) g.quad([q * h, 0, 0.28], [q * h, 0, -0.4], [q * (h + 0.1), 1.04, -0.4], [q * (h + 0.1), 1.04, 0.44], WHITE, [q * 9, 0.5, 0]);
      g.quad([-h, 0, -0.4], [h, 0, -0.4], [h, 1.04, -0.4], [-h, 1.04, -0.4], 0xd8d4cc, [0, 0.5, -9]);
      g.into(k, vcMat(0.55));
      k.box(vcMat(0.4), WOOD, 0, 1.07, 0.02, CONCIERGE.w + 0.3, 0.06, 0.94);
      k.box(vcMat(0.4), 0x3a3e45, 0, 0.62, 0.385, 1.94, 0.3, 0.02, 0, -0.15);
      sheet.quad(k, pic.concierge, 0, 0.64, 0.412, 1.8, 0.24);
      for (const q of [-1, 1]) k.box(glowMat(), 0xbcd6f0, q * 0.8, 1.28, -0.16, 0.46, 0.3, 0.03, Math.PI, 0.1);
      k.cyl(vcMat(0.4), 0xffffff, 1.35, 1.24, 0.1, 0.07, 0.1, 0.28, 10);
      for (let i = 0; i < 9; i++) k.add(new THREE.SphereGeometry(0.07, 6, 5), vcMat(0.85), i % 3 ? 0xc21a2c : 0xf0b0bc, 1.35 + Math.cos(i * 2.4) * 0.1, 1.45 + (i % 3) * 0.05, 0.1 + Math.sin(i * 2.4) * 0.1);
    });
    for (const u of [-0.8, 0.8]) ppl.standing.push({ x: CONCIERGE.x + Math.cos(CONCIERGE.ry) * u - Math.sin(CONCIERGE.ry) * 0.75, z: CONCIERGE.z - Math.sin(CONCIERGE.ry) * u - Math.cos(CONCIERGE.ry) * 0.75, rot: CONCIERGE.ry, shirt: 0xf2f0ea, vest: 0x2a2d33 });
    k.at(HOST.x, LEVEL_2, HOST.z, HOST.ry, () => {
      k.box(vcMat(0.45), WOOD, 0, 0.54, 0, HOST.w, 1.08, 0.5);
      k.box(vcMat(0.4), WOOD_2, 0, 1.12, 0.02, HOST.w + 0.12, 0.05, 0.62, 0, 0.12);
      k.box(glowMat(), 0xffc870, 0, 0.06, 0.262, HOST.w - 0.1, 0.03, 0.02);
      sheet.quad(k, pic.mastros, 0, 0.78, 0.262, 1, 0.124);
    });
    ppl.standing.push({ x: HOST.x - Math.sin(HOST.ry) * 0.7, y: LEVEL_2, z: HOST.z - Math.cos(HOST.ry) * 0.7, rot: HOST.ry, shirt: 0xf2f0ea, vest: 0x141416 });
    // over the way in, in lit letters
    const { from, dir } = TREE_BRIDGE;
    const face = Math.atan2(-dir[0], -dir[1]);
    k.at(from[0] + dir[0] * 1.7, LEVEL_2 + 3.1, from[1] + dir[1] * 1.7, face, () => {
      k.box(vcMat(0.5), 0x3a1f12, 0, 0, 0, 3.3, 0.52, 0.1);
      for (const q of [0, Math.PI]) k.at(0, 0, 0, q, () => sheet.quad(k, pic.mastros, 0, 0, 0.056, 3.1, 0.384));
      for (const q of [-1, 1]) k.box(vcMat(0.5), 0x3a1f12, q * 1.36, -1.55, 0, 0.1, 3.1, 0.1);
    });
    for (const q of BENCHES) bench(k, q);
    for (const level of [1, 2] as const) stock.copies(`palm-${level}`, POTS.filter((p) => p[2] === level).map(([x, z], i) => [x, level === 1 ? 0 : LEVEL_2, z, i * 1.9, 0.94 + (i % 3) * 0.06]), (q) => {
      q.cyl(vcMat(0.35, 0.2), level === 1 ? 0x3d3a38 : 0x4a4642, 0, 0.5, 0, 0.4, 0.26, 1, 16);
      pottedPalm(q, 0, 0, level === 1 ? 2.2 : 1.7, 0x3d3a38);
    });
    for (const [x, z, r] of ARBOURS) arbour(k, stock, x, z, r);
    // the café by Bar Centro: a stone table and two chairs, eight times
    stock.copies('cafe-table', CAFE.map(([x, z, a]) => [x, LEVEL_2, z, a]), (q) => {
      q.cyl(vcMat(0.25), 0xf2efe8, 0, 0.74, 0, 0.36, 0.36, 0.035, 20);
      q.cyl(vcMat(0.35, 0.6), 0x3a3632, 0, 0.37, 0, 0.03, 0.03, 0.72, 8);
      q.cyl(vcMat(0.35, 0.6), 0x3a3632, 0, 0.015, 0, 0.2, 0.22, 0.03, 16);
      q.cyl(vcMat(0.25), 0xffffff, 0.12, 0.785, 0.06, 0.035, 0.025, 0.055, 10);
      q.cyl(vcMat(0.25), 0xffffff, 0.12, 0.76, 0.06, 0.06, 0.06, 0.008, 12);
    });
    stock.copies('cafe-chair', cafeChairs.map(([x, z, yaw]) => [x, LEVEL_2, z, yaw]), (q) => {
      q.box(vcMat(0.8), 0xa8503c, 0, 0.46, 0, 0.44, 0.07, 0.44);
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) q.cyl(vcMat(0.45), 0x5a3a28, x * 0.18, 0.21, z * 0.18, 0.016, 0.012, 0.43, 6, 0, z * 0.06, -x * 0.06);
      for (let i = 0; i < 7; i++) {
        const t = -1.15 + (i * 2.3) / 6;
        q.box(vcMat(0.45), 0x5a3a28, Math.sin(t) * 0.22, 0.66, -Math.cos(t) * 0.2 - 0.02, 0.035, 0.36, 0.014, -t);
      }
      q.add(new THREE.TorusGeometry(0.22, 0.016, 5, 14, 2.4).rotateZ(Math.PI / 2 - 1.2 + Math.PI / 2 - Math.PI / 2).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), vcMat(0.45), 0x5a3a28, 0, 0.84, -0.02);
    });
    // Bar Centro's name over its bottles
    k.at(CENTRO.x, LEVEL_2, CENTRO.z, 0, () => {
      for (const q of [-1, 1]) k.cyl(vcMat(0.4, 0.6), 0x8a6a4a, q * 3.1, 1.85, 0, 0.045, 0.045, 3.7, 8);
      k.box(vcMat(0.5), 0x2a1c14, 0, 3.4, 0, 6.6, 0.74, 0.16);
      for (const q of [0, Math.PI]) k.at(0, 0, 0, q, () => sheet.quad(k, pic.centro, 0, 3.4, 0.086, 4.2, 0.607));
      for (let i = 0; i < 9; i++) k.cyl(glowMat(), 0xffd49a, -2.9 + i * 0.725, 2.72, 0, 0.055, 0.09, 0.2, 9);
      for (let i = 0; i < 9; i++) k.cyl(vcMat(0.4, 0.6), 0x8a6a4a, -2.9 + i * 0.725, 2.92, 0, 0.012, 0.012, 0.22, 4);
    });
  });
  f.bar(CENTRO.x, CENTRO.z, CENTRO.w, CENTRO.d, { top: 0xe8e2d6, front: 0x7a5540, trim: 0xc8a878, stool: 0x5a3a28, glow: 0xffb870, bartender: [0xf2f0ea, 0x7a2a1c] }, 'cr-centro', 'Bar Centro', 'coffee, anchovies, a very big gin and tonic', 616, LEVEL_2);
  f.bar(MASTROS.x, MASTROS.z, MASTROS.w, 0, { top: 0x2a1a12, front: WOOD, trim: 0xc8a050, stool: 0x3a2418, glow: 0xffc870, bartender: [0xf2f0ea, 0x141416] }, 'cr-mastros', "Mastro's Ocean Club", 'a martini and a seafood tower, in a tree', 911, LEVEL_2);

  // ---- where he can sit: every bench holds two, and the round sofas under the arbours
  // (where a guest sits there is no room for him)
  const CHAIRS_TAKEN = [0, 1, 5, 9, 10, 11, 14];
  const BENCHES_TAKEN = [0, 3, 5, 7, 10, 12]; // (at one end)
  for (const [i, q] of BENCHES.entries()) for (const u of BENCHES_TAKEN.includes(i) ? [0.7] : [-0.7, 0.7]) b.seat({ kind: 'chair', x: q.x + Math.cos(q.ry) * u, y: q.level === 1 ? 0 : LEVEL_2, z: q.z - Math.sin(q.ry) * u, h: 0.45, yaw: q.ry, furniture: true, reach: 1.5 });
  for (const [i, [x, z, yaw]] of cafeChairs.entries()) if (!CHAIRS_TAKEN.includes(i)) b.seat({ kind: 'chair', x, y: LEVEL_2, z, h: 0.48, yaw, furniture: true, reach: 1.4 });
  for (const [x, z, r] of ARBOURS) for (const i of [2, 4, 6]) {
    const a = 0.35 + Math.PI / 4 + ((Math.PI * 2 - 1.5) * (i + 0.5)) / 9;
    b.seat({ kind: 'chair', x: x + Math.cos(a) * (r - 0.5), y: LEVEL_2, z: z + Math.sin(a) * (r - 0.5), h: 0.46, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), furniture: true, reach: 1.5 });
  }

  // ---- the escalators, for whoever asks where one leads
  for (const e of ESCALATORS) {
    const [low, high]: [P, P] = [[ESCALATOR.x0 + 1, e.z], [ESCALATOR.x1 - 1, e.z]];
    if (e.up) looksUsable('escalator', low[0], low[1], { to: [high[0], high[1]], y: 0, toY: LEVEL_2 });
    else looksUsable('escalator', high[0], high[1], { to: [low[0], low[1]], y: LEVEL_2, toY: 0 });
  }

  // ---- people: strollers with their bags, some who stand and look, two guards
  b.crowd.tourists.push(
    { pts: [[72, 5], [58, 4.2], [47, 6], [34, 2.8], [22, 6.6], [9.5, -2.2], [-2, -8.2], [-20, -9.4], [-31, -8.6]], prop: 'bag' },
    { pts: [[70, 8], [56, 8.4], [38, 5.4], [30, 12], [30.5, 22], [26.5, 38], [24.4, 53], [19.4, 70], [20.4, 83]], prop: 'bag' },
    { pts: [[18.4, 24.2], [8.6, 14.6], [-3.4, 5.2], [-20, 0], [-34, 0.2], [-47, 0.2], [-58, -4]], prop: 'none' },
    { pts: [[-58, -12], [-70, -14], [-78, -10], [-70, -4]], prop: 'none' },
    { pts: [[-31, -11.8], [-35, -16.4], [-37.8, -23.6], [-46, -24.4], [-56, -22]], prop: 'bag' },
    { pts: [[33.4, 14], [34.4, 24], [34.8, 33], [31, 45], [25.4, 63]], prop: 'camera' },
    { pts: [[19.6, 2.8], [8.8, 0.4], [-1, -5.6]], prop: 'camera' },
    { pts: [[88, 6.8], [66, 6.4], [50, 4]], prop: 'bag' },
  );
  b.crowd.guards.push({ name: 'The Shops at Crystals', pts: [[48, 6.4], [32.8, 3], [21.6, 6.6], [8.8, -2.6], [-3.4, -7.8], [-22, -8.4], [-3.4, -7.8], [8.8, -2.6], [21.6, 6.6], [32.8, 3]], kick: [84, 7], zone: { minX: -55, maxX: 73, minZ: -28, maxZ: 40 } });
  f.draw((_k, ppl) => {
    const shirts = GUEST_SHIRTS;
    const stand: ReadonlyArray<readonly [number, number, number, 1 | 2]> = [
      // before the windows, round the water, under the Treehouse
      [29.4, -0.6, 2.6, 1], [28.6, -0.2, 2.5, 1], [12.6, -0.2, 2.6, 1], [-11.4, -9.4, 3, 1], [-12.3, -9.6, 3.2, 1], [-25, -10.3, 3.3, 1], [-15.8, -1.1, 3, 1], [-13.6, -1, 3.3, 1], [-10.4, -7.1, 0.2, 1],
      [47, 8.8, 0.2, 1], [48.1, 9, 0, 1], [34.4, 27.2, 1.6, 1], [27.6, 13, -2.4, 1], [28.2, 13.9, -2.2, 1], [19.4, 20.4, 2.4, 1], [6.6, 12.2, -0.8, 1], [64.4, 7.2, 0.2, 1], [65.6, 7.1, -0.1, 1], [30.2, 24.8, 0.4, 1],
      [-29.2, -12, -1.6, 1], [-29.4, -9.4, -1.5, 1], [-29.5, 0.6, 0.2, 1], [-45, -24.2, 3.1, 1], [-70.5, -9.2, 1, 1], [-69.6, -8.4, -2.2, 1], [22.6, 63, 1.8, 1], [26.4, 55, -1.4, 1], [31.2, 46.4, 1.4, 1],
      // Level 2, most of them at the rail
      [46.6, -4.9, -1.6, 2], [46.7, 7.9, -1.5, 2], [30, -5.6, 2.6, 2], [29, -5, 2.4, 2], [10.4, -3.2, -0.5, 2], [9.4, -3.7, -0.5, 2], [-10, -10.4, 0, 2], [-22, -11.4, 0.1, 2], [-23, -11.5, -0.2, 2], [-9.8, 4.2, 2.9, 2], [-0.6, 9.4, 2.6, 2],
      [-31, 4.6, 0.1, 2], [-53.6, -6, 1.6, 2], [-53.8, -16.4, 1.5, 2], [-64, 1.4, 0.2, 2], [-65, 1.6, 0, 2], [-78, -10.6, -1.5, 2], [-79, -14, -1.3, 2], [21.4, 28.6, 1.9, 2], [39.8, 26.8, 1.6, 2], [38.6, 14, -1.6, 2], [47.8, 13.2, 0.1, 2], [26, 37.4, 3.1, 2],
    ];
    stand.forEach(([x, z, rot, level], i) => ppl.standing.push({ x, y: level === 1 ? 0.03 : LEVEL_2 + 0.01, z, rot, shirt: shirts[(i * 5 + 2) % shirts.length] }));
    for (const i of CHAIRS_TAKEN) {
      const [x, z, yaw] = cafeChairs[i];
      ppl.seated.push({ x, y: LEVEL_2, z, rot: yaw, shirt: shirts[(i * 5 + 3) % shirts.length] });
    }
    // some of the benches are taken, at one end
    for (const i of BENCHES_TAKEN) {
      const q = BENCHES[i];
      ppl.seated.push({ x: q.x + Math.cos(q.ry) * -0.7, y: q.level === 1 ? 0 : LEVEL_2, z: q.z + Math.sin(q.ry) * 0.7, rot: q.ry, shirt: shirts[(i * 3 + 1) % shirts.length] });
    }
  });

  b.pickup(-83, 0.2, -14, 3, 'Under the stairs at Crystals', true);
  b.pickup(20.2, 0.2, 66.8, 2, 'Behind a steel tree at Crystals', true);
  b.pickup(-72.6, LEVEL_2 + 0.2, 1.6, 5, 'A quiet corner over the grand stair', true);
  for (const [x, y, z, i, d] of [[62, 9, 6.6, 34, 34], [32, 13, 8, 52, 46], [2, 14, 0, 52, 46], [-28, 13, -4, 46, 44], [25, 8, 57, 34, 36], [-68, 5.4, -12, 28, 32], [-70, 13.2, -8, 16, 38]]) b.light(0xfff3e2, i, d, x, y, z, 0.9);
  b.zone('The Shops at Crystals • Atrium', -94.5, 73.5, -33, 13);
  b.zone('The Shops at Crystals • Atrium', -14, 54, 13, 44);
  b.zone('The Shops at Crystals • Gallery', 14, 40, 44, 86);

  // ---- the two ways in, seen from the street too (last of all: the first picture taken from the sheet paints it, with what has been added by then)
  const gate: GateBox = {
    minX: -89, maxX: STRIP_DOOR.glass, minZ: -33, maxZ: PLACE_DOOR.glass, height: 25,
    doors: [
      { x: STRIP_DOOR.glass, z: (STRIP_DOOR.z0 + STRIP_DOOR.z1) / 2, nx: 1, nz: 0, half: 5.8 },
      { x: (PLACE_DOOR.x0 + PLACE_DOOR.x1) / 2, z: PLACE_DOOR.glass, nx: 0, nz: 1, half: 3 },
    ],
  };
  porch(b, sheet.quad.bind(sheet), pic, gate);

  // ---- drawn when he is near, seen from inside or through the doors
  const turn = (name: string, draw: (group: THREE.Group, k: Kit, small: Stock) => void): void =>
    lazyInterior(b, `interior:crystals ${name}`, gate, (group) => {
      const [k, small] = [new Kit(), new Stock()];
      draw(group, k, small);
      k.flush(group);
      small.flush(group);
      return [];
    });
  turn('hall', (group, k, small) => {
    hall.forEach((d) => d(k, small));
    flowers(group, k);
  });
  turn('middle', (group, k) => {
    f.each(k, ppl);
    stock.flush(group);
    stock = new Stock();
  });
  for (const level of [1, 2]) turn(`shops ${level}`, (_g, k, small) => shops.forEach((d, i) => FRONTS[i].level === level && d(k, small)));
  lazyInterior(b, 'interior:crystals people', gate, (group) => {
    // (few, large groups: every group of people is a body of its own in memory)
    const crowd = peopleInGroups(group, ppl, 60, 8);

    // two rounds of Level 2, for those who only look
    const above = new THREE.Group();
    above.position.y = LEVEL_2 + 0.01;
    group.add(above);
    const back = (pts: P[]): Array<[number, number]> => [...pts, ...pts.slice(1, -1).reverse()].map(([x, z]) => [x, z]);
    const stroll = (seed: number, n: number): ConstructorParameters<typeof Walkers>[2] =>
      Array.from({ length: n }, (_, i) => ({ x: seed + i, z: seed, rot: 0, shirt: GUEST_SHIRTS[(seed + i * 4) % GUEST_SHIRTS.length], speed: (i % 2 ? -1 : 1) * (0.7 + ((i * 3) % 4) * 0.09), phase: (i + 0.3) / n }));
    const walkers = [
      new Walkers(above, 'stand', stroll(3, 6), back([[50.4, 8], [50.2, -7], [38.4, -10], [22.2, 0.8], [-0.8, -12.4], [-33.4, -15.4], [-37.2, -25.4], [-56, -24.6]])),
      new Walkers(above, 'stand', stroll(8, 6), back([[-57, -1.4], [-39.2, 7.4], [-20, 3.4], [-10.8, 6.2], [-1.2, 12.2], [7.6, 20], [15.4, 29.4], [20, 39], [38, 39], [39.6, 30], [38.4, 14]])),
    ];

    // the whirl in every tube, the steps of the escalators
    const whirl = new THREE.InstancedMesh(whirlGeo(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), TUBES.length);
    const N = 26;
    const { x0, x1 } = ESCALATOR;
    const steps = new THREE.InstancedMesh(new THREE.BoxGeometry((x0 - x1) / N, 0.24, 1.16).translate(0, -0.12, 0), vcMat(0.45, 0.5), N * 2);
    const col = new THREE.Color();
    for (let i = 0; i < steps.count; i++) steps.setColorAt(i, col.setHex(i % 2 ? 0x777c83 : 0x5f646b));
    for (const m of [whirl, steps]) {
      m.frustumCulled = false;
      m.userData.dynamic = true;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const n = m.geometry.getAttribute('position').count;
      if (!m.geometry.getAttribute('color')) m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      group.add(m);
    }
    const M = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const UP = new THREE.Vector3(0, 1, 0);
    return [crowd, (t) => {
      for (const w of walkers) w.update(t);
      TUBES.forEach(([x, z, r, h], i) => {
        // each fills and empties in its own time
        const full = 0.62 + 0.3 * Math.sin(t * 0.35 + i * 1.7);
        q.setFromAxisAngle(UP, -t * (2.6 + (i % 3) * 0.5));
        whirl.setMatrixAt(i, M.compose(p.set(x, 0.17, z), q, s.set(r * 0.9, h * full, r * 0.9)));
      });
      whirl.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < N; i++) for (const [j, e] of ESCALATORS.entries()) {
        const u = (((i + (e.up ? 1 : -1) * t * 1.15) % N) + N) % N / N;
        M.makeTranslation(x0 + u * (x1 - x0), Math.max(0.05, u * LEVEL_2 + 0.02), e.z);
        steps.setMatrixAt(j * N + i, M);
      }
      steps.instanceMatrix.needsUpdate = true;
    }];
  });

  // ---- the hour outside, in the skylights and on the floor; Turrell's light goes round its colours once in four minutes
  const day = new THREE.Color(0xe4eefb);
  const dark = new THREE.Color(0x0d1626);
  let carried = false;
  b.every((_dt, t, night) => {
    sky.color.copy(day).lerp(dark, night);
    sun.color.setScalar(Math.max(0, 1 - night * 1.4));
    shards.color.setHSL(0.74 + 0.07 * Math.sin((t * Math.PI) / 120), 0.85, 0.6);
    // he stands on a moving stair: it takes him along
    const { x, y, z } = viewer.cat;
    let v = 0;
    if (!viewer.riding && x < ESCALATOR.x0 && x > ESCALATOR.x1 && y > 0.1 && y < LEVEL_2) for (const e of ESCALATORS) if (Math.abs(z - e.z) < ESCALATOR.half) v = e.up ? -0.7 : 0.7;
    if (v) viewer.belt.set(v, 0, 0);
    else if (carried) viewer.belt.set(0, 0, 0);
    carried = v !== 0;
  });
}

/** Water drawn into a whirl: a wide mouth, a thin foot, a white line winding down it. One metre high and wide. */
function whirlGeo(): THREE.BufferGeometry {
  const [n, h] = [14, 12];
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= h; j++) for (let i = 0; i <= n; i++) {
    const y = j / h;
    const a = (i / n) * Math.PI * 2;
    const r = 0.12 + 0.8 * y ** 2.6 + 0.07 * Math.sin(a * 2 - y * 11);
    pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
    const w = 0.5 + 0.5 * Math.sin(a - y * 13);
    col.push(0.28 + 0.66 * w ** 3, 0.5 + 0.46 * w ** 3, 1);
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < n; i++) {
    const a = j * (n + 1) + i;
    idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The hall as it looks through its doors from far away: white walls that fold, a pale floor, dark fronts with lit windows, a red bed of flowers. */
function farView(ctx: CanvasRenderingContext2D, w: number, h: number, n: number): void {
  const face = (c: string, ...pts: Array<[number, number]>): void => {
    ctx.fillStyle = c;
    ctx.beginPath();
    for (const [x, y] of pts) ctx.lineTo(x * w, y * h);
    ctx.fill();
  };
  face('#d9d5cd', [0, 0], [1, 0], [1, 1], [0, 1]);
  face('#cfc9be', [0, 0], [0.34, 0.2], [0.34, 0.62], [0, 0.9]);
  face('#e6e3dc', [1, 0], [0.7, 0.22], [0.7, 0.62], [1, 0.86]);
  face('#f2efe9', [0.34, 0.2], [0.7, 0.22], [0.7, 0.6], [0.34, 0.62]);
  face('#e0d5c0', [0, 0.9], [0.34, 0.61], [0.7, 0.6], [1, 0.86], [1, 1], [0, 1]);
  face('#c9a878', [0.3, 1], [0.44, 0.62], [0.54, 0.62], [0.62, 1]);
  const shop = (x0: number, x1: number, y0: number, y1: number, c: string, lit: string): void => {
    face(c, [x0, y0], [x1, y0 + 0.03], [x1, y1 - 0.04], [x0, y1]);
    face(lit, [x0 + (x1 - x0) * 0.12, y0 + (y1 - y0) * 0.42], [x1 - (x1 - x0) * 0.1, y0 + (y1 - y0) * 0.42], [x1 - (x1 - x0) * 0.1, y1 - 0.09], [x0 + (x1 - x0) * 0.12, y1 - 0.07]);
  };
  shop(0.1, 0.28, 0.3, 0.78, '#17181b', '#ffe9c0');
  shop(0.74, 0.9, 0.3, 0.76, n ? '#4a3a2c' : '#101114', '#fff2d8');
  shop(0.38, 0.47, 0.36, 0.61, n ? '#17181b' : '#c8431a', '#ffe2b0');
  shop(0.58, 0.67, 0.36, 0.61, '#1a1a1c', '#fff0d0');
  face('#a81626', [0.46, 0.68], [0.56, 0.67], [0.58, 0.72], [0.44, 0.73]);
  ctx.fillStyle = '#5a3420';
  ctx.fillRect(w * 0.5, h * 0.2, w * 0.045, h * 0.43);
  for (const [x, y, c] of [[0.24, 0.8, '#2a4a8a'], [0.33, 0.7, '#8a2a3a'], [0.64, 0.68, '#2a2a2e'], [0.71, 0.74, '#d8c8a0'], [0.83, 0.84, '#3a5a4a']] as Array<[number, number, string]>) {
    ctx.fillStyle = c;
    ctx.fillRect(x * w - h * 0.022, (y - 0.17) * h, h * 0.045, h * 0.17);
    ctx.beginPath();
    ctx.arc(x * w, (y - 0.19) * h, h * 0.022, 0, Math.PI * 2);
    ctx.fill();
  }
}

type Quad = (k: Kit, r: Px, x: number, y: number, z: number, w: number, h: number, ry?: number, tint?: number, lit?: boolean) => void;
type PorchPics = Record<'name' | 'hours' | 'place' | 'strip' | 'far' | 'farPlace', Px>;
/** Both doorways: the glass, the doors that stand open, the porch before them, their names. They stand there whether he is near or not. */
function porch(b: WorldBuilder, quad: Quad, pic: PorchPics, gate: GateBox): void {
  const [g, seen] = [new THREE.Group(), new THREE.Group()];
  g.name = 'crystals/porches';
  seen.name = 'crystals/from-afar';
  b.add(g);
  b.scene.add(seen); // (not with what is baked into one: it comes and goes)
  b.every(() => {
    seen.visible = !gateOpen(gate);
  });
  for (let i = 0; i + 1 < STRIP_GLASS.length; i++) usableDoor(STRIP_DOOR.glass, (STRIP_GLASS[i][1] + STRIP_GLASS[i + 1][0]) / 2, 1, 0, 0, 2.2, 2.4);
  usableDoor((PLACE_GLASS[0][1] + PLACE_GLASS[1][0]) / 2, PLACE_DOOR.glass, 0, 1, 0, 1.6, 2.4);
  b.prebuild.push(() => {
    const [k, afar] = [new Kit(), new Kit()];
    drawPorch(k, afar, quad, pic);
    k.flush(g);
    // (a picture, not a wall: he walks through the place where it hangs)
    for (const m of afar.flush(seen)) m.userData.soft = true;
  });
}
function drawPorch(k: Kit, afar: Kit, quad: Quad, pic: PorchPics): void {
  const white = vcMat(0.7);
  const frameM = vcMat(0.35, 0.6);
  // ---- the Boulevard
  {
    const { z0, z1, h, glass: gx } = STRIP_DOOR;
    const f = new Facets(1.6, 0);
    const n = 14;
    for (let i = 0; i < n; i++) {
      const [a, c] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n];
      f.quad([gx - 0.05, 0.032, a], [gx - 0.05, 0.032, c], [stripFront(c) + 0.35, 0.032, c], [stripFront(a) + 0.35, 0.032, a], 0xb9b2a6, [gx, 9, a]);
    }
    f.into(k, terrazzo());
    const g = new Facets(2, 0.8);
    for (let i = 0; i < n; i++) {
      const [a, c] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n];
      g.quad([gx - 0.05, h, a], [gx - 0.05, h, c], [stripFront(c) + 0.1, h, c], [stripFront(a) + 0.1, h, a], WHITE, [gx, 0, a]);
    }
    for (const [z, s] of [[z0, 1], [z1, -1]] as const) g.quad([gx, 0, z], [stripFront(z) + 0.1, 0, z], [stripFront(z) + 0.1, h, z], [gx, h, z], WHITE, [gx, 2, z + s * 9]);
    g.into(k, white);
    for (let i = 0; i < 5; i++) k.box(glowMat(), 0xfff4e0, (gx + stripFront(z0 + 1.6 + i * 2.1)) / 2 + 0.2, h - 0.012, z0 + 1.6 + i * 2.1, 0.7, 0.02, 0.3);
    quad(afar, pic.far, gx - 0.5, 1.64, (z0 + z1) / 2, z1 - z0, 3.2, Math.PI / 2, 0xffffff, true);
    // the paved way over the lawn, from the sidewalk to the porch
    const way = new Facets(1.6, 0);
    const rnd = prng(61);
    const y = 0.034;
    for (let x = 77.2, i = 0; x < 96.2; x += 1.3, i++) for (let q = 0; q < 6; q++) {
      const [a, c] = [2.6 + q * 1.35, 2.6 + (q + 1) * 1.35 - 0.03];
      way.quad([x, y, a], [x + 1.27, y, a], [x + 1.27, y, c], [x, y, c], [0xc9c2b4, 0xbdb5a6, 0xd2ccc0][Math.floor(rnd() * 3)], [x, 9, a]);
    }
    way.quad([77.2, 0.026, 2.57], [96.3, 0.026, 2.57], [96.3, 0.026, 10.7], [77.2, 0.026, 10.7], 0x9a9488, [80, 9, 5]);
    way.into(k, terrazzo());
    // the wall over the doors
    for (const s of [-1, 1]) k.quad(vcMat(0.4), 0x1a1d22, gx + s * 0.09, (3.3 + h) / 2, (z0 + z1) / 2, z1 - z0, h - 3.3, (s * Math.PI) / 2);
    quad(k, pic.name, gx + 0.1, 4.85, (z0 + z1) / 2, 7.4, 0.86, Math.PI / 2);
    quad(k, pic.strip, gx - 0.1, 3.72, (z0 + z1) / 2, 4.4, 0.42, -Math.PI / 2);
    k.box(frameM, 0x8a9098, gx, 3.24, (z0 + z1) / 2, 0.26, 0.14, z1 - z0);
    for (const [a, c] of STRIP_GLASS) {
      k.box(glassMat(), 0xffffff, gx, 1.62, (a + c) / 2, 0.03, 3.1, c - a);
      for (const z of [a, c]) k.box(frameM, 0x5a6068, gx, 1.6, z, 0.14, 3.2, 0.09);
      k.box(frameM, 0x5a6068, gx, 0.12, (a + c) / 2, 0.1, 0.2, c - a);
    }
    quad(k, pic.hours, gx + 0.03, 1.5, (STRIP_GLASS[1][0] + STRIP_GLASS[1][1]) / 2, 0.9, 0.36, Math.PI / 2);
    // the leaves, slid aside
    for (const [z, s] of [[STRIP_GLASS[0][1], -1], [STRIP_GLASS[1][0], 1], [STRIP_GLASS[1][1], -1], [STRIP_GLASS[2][0], 1]] as const) {
      k.box(glassMat(), 0xffffff, gx + 0.1, 1.56, z + s * 0.62, 0.03, 2.95, 1.2);
      k.box(frameM, 0x3a3e44, gx + 0.1, 1.56, z + s * 0.03, 0.05, 3, 0.07);
    }
  }
  // ---- CityCenter Place
  {
    const { x0, x1, h, glass: gz } = PLACE_DOOR;
    const mid = (x0 + x1) / 2;
    const f = new Facets(1.6, 0);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const [a, c] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n];
      f.quad([a, 0.032, gz - 0.05], [c, 0.032, gz - 0.05], [c, 0.032, placeFront(c) + 0.35], [a, 0.032, placeFront(a) + 0.35], 0xb9b2a6, [a, 9, gz]);
    }
    f.into(k, terrazzo());
    const g = new Facets(2, 0.8);
    for (let i = 0; i < n; i++) {
      const [a, c] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n];
      g.quad([a, h, 75.6], [c, h, 75.6], [c, h, placeFront(c) + 0.1], [a, h, placeFront(a) + 0.1], WHITE, [a, 0, gz]);
    }
    for (const [x, s] of [[x0, 1], [x1, -1]] as const) g.quad([x, 0, gz], [x, 0, placeFront(x) + 0.1], [x, h, placeFront(x) + 0.1], [x, h, gz], WHITE, [x + s * 9, 2, gz]);
    g.into(k, white);
    quad(afar, pic.farPlace, mid, 1.55, gz - 0.5, x1 - x0, 3.02, 0, 0xffffff, true);
    for (const z of [78, 80.6, 83.2, gz + 1.2]) k.box(glowMat(), 0xfff4e0, mid, h - 0.012, z, 1.6, 0.02, 0.26);
    for (const s of [-1, 1]) k.quad(vcMat(0.4), 0x1a1d22, mid, (3.1 + h) / 2, gz + s * 0.09, x1 - x0, h - 3.1, s > 0 ? 0 : Math.PI);
    quad(k, pic.name, mid, 3.66, gz + 0.1, 4.6, 0.534, 0);
    quad(k, pic.place, mid, 3.66, gz - 0.1, 4, 0.38, Math.PI);
    k.box(frameM, 0x8a9098, mid, 3.06, gz, x1 - x0, 0.12, 0.26);
    for (const [a, c] of PLACE_GLASS) {
      k.box(glassMat(), 0xffffff, (a + c) / 2, 1.52, gz, c - a, 2.95, 0.03);
      for (const x of [a, c]) k.box(frameM, 0x5a6068, x, 1.52, gz, 0.09, 3.04, 0.14);
      k.box(frameM, 0x5a6068, (a + c) / 2, 0.12, gz, c - a, 0.2, 0.1);
    }
    for (const [x, s] of [[PLACE_GLASS[0][1], -1], [PLACE_GLASS[1][0], 1]] as const) {
      k.box(glassMat(), 0xffffff, x + s * 0.6, 1.5, gz + 0.1, 1.16, 2.85, 0.03);
      k.box(frameM, 0x3a3e44, x + s * 0.03, 1.5, gz + 0.1, 0.07, 2.9, 0.05);
    }
  }
}
