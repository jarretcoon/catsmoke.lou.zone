import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { viewer, type WorldBuilder } from '../world/builder';
import { GUEST_SHIRTS, Kit, glassMat, glowMat, vcMat } from '../world/interiorKit';
import type { Fitout } from '../world/newFloorKit';
import { canvasTex, mapLit, type Px } from '../world/themedKit';
import { looksUsable } from '../world/usable';

/*
 * What the airport's halls have in common (Terminal 1's baggage claim, Terminal 3, the Rent-A-Car Center): the polished floor, the baggage carousels that
 * turn and carry him, the moving stairs, the rows of black seats, suitcases, and glass doors that stand open.
 */

export const STEEL = 0xb4b9be;
export const DARK = 0x1c1f25;

// ---------------------------------------------------------------- floors, cases
let _terrazzo: THREE.MeshStandardMaterial | null = null;
/** Polished chips in a pale ground; the colour comes from what is laid with it. */
export const terrazzo = (): THREE.MeshStandardMaterial =>
  (_terrazzo ??= mapLit(
    canvasTex(512, 512, (ctx, w, hh) => {
      ctx.fillStyle = '#cfcfcf';
      ctx.fillRect(0, 0, w, hh);
      let s = 7;
      const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 5200; i++) {
        ctx.fillStyle = ['#ececec', '#a6a8ac', '#bcbcba', '#8f9297', '#e8e0d2', '#b4aa9e'][i % 6];
        const q = 0.8 + r() * 2.2;
        ctx.beginPath();
        ctx.ellipse(r() * w, r() * hh, q, q * (0.5 + r() * 0.5), r() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }, true),
    0.42, // (as smooth as 0.2 a lamp in it was a white glare)
    0.05,
  ));

/** A flat shape on the floor (or the ceiling) with a picture every `tile` metres. */
export function flat(k: Kit, m: THREE.Material, pts: ReadonlyArray<readonly [number, number]>, y: number, tile: number, tint: number): void {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))));
  g.rotateX(-Math.PI / 2);
  const p = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
  k.add(g, m, tint, 0, y, 0);
}

/** The outline of a carousel `r` metres round its middle line. */
export const oval = (x: number, z: number, r: number, l: number = BELT.l): Array<[number, number]> =>
  Array.from({ length: 34 }, (_, i) => {
    const a = (i % 17) * (Math.PI / 16) + (i < 17 ? -Math.PI / 2 : Math.PI / 2);
    return [x + (i < 17 ? l : -l) + Math.cos(a) * r, z + Math.sin(a) * r];
  });

/** A suitcase standing on its wheels, its handle up. */
export function suitcase(k: Kit, x: number, z: number, ry: number, color: number, tall = 0.66, y = 0): void {
  k.at(x, y, z, ry, () => {
    k.box(vcMat(0.4, 0.1), color, 0, 0.08 + tall / 2, 0, 0.44, tall, 0.2);
    k.box(vcMat(0.4, 0.1), color, 0, 0.08 + tall / 2, 0, 0.38, tall - 0.08, 0.26);
    k.box(vcMat(0.6), DARK, 0, 0.08 + tall / 2, 0, 0.45, 0.03, 0.21);
    for (const s of [-1, 1]) {
      k.box(vcMat(0.6), DARK, s * 0.17, 0.04, 0, 0.05, 0.08, 0.18);
      k.box(vcMat(0.3, 0.8), STEEL, s * 0.12, 0.08 + tall + 0.17, -0.06, 0.02, 0.36, 0.02);
    }
    k.box(vcMat(0.6), DARK, 0, 0.08 + tall + 0.35, -0.06, 0.28, 0.035, 0.04);
  });
}
export const BAGS = [0x1d2533, 0xa8202c, 0x2d5fb8, 0x15161a, 0x6a2a8a, 0xd8902a, 0x3a3e46, 0x2a7a6a, 0xc8b8a0, 0xd86aa8];

/** A case lying on the belt: one shape, white where its colour goes. */
function lyingCase(): THREE.BufferGeometry {
  const part = (w: number, hh: number, d: number, y: number, x: number, z: number, c: number): THREE.BufferGeometry => {
    const g = new THREE.BoxGeometry(w, hh, d).translate(x, y, z);
    const col = new THREE.Color(c);
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.getAttribute('position').count }, () => [col.r, col.g, col.b]).flat(), 3));
    return g;
  };
  return mergeGeometries([
    part(0.64, 0.22, 0.42, 0.14, 0, 0, 0xffffff), part(0.58, 0.27, 0.37, 0.14, 0, 0, 0xf4f4f4), part(0.65, 0.03, 0.43, 0.14, 0, 0, 0x222428),
    part(0.03, 0.05, 0.2, 0.15, 0.335, 0, 0x222428), part(0.06, 0.1, 0.06, 0.08, -0.34, 0.15, 0x222428), part(0.06, 0.1, 0.06, 0.08, -0.34, -0.15, 0x222428),
    part(0.08, 0.005, 0.16, 0.279, 0.2, 0.02, 0xfffbe8),
  ])!;
}

// ---------------------------------------------------------------- the belt
/** Half the straight part of a belt, its inner and outer edge, how high they are, metres a second. */
export const BELT = { l: 5.6, r0: 1.05, r1: 2.4, y0: 0.62, y1: 0.42, speed: 0.55 } as const;
const MID = (BELT.r0 + BELT.r1) / 2;
const LOOP = 4 * BELT.l + 2 * Math.PI * MID;
/** Where the middle of a belt is `s` metres along its loop, and which way it runs there. */
function loopAt(s: number): { x: number; z: number; dx: number; dz: number } {
  const { l } = BELT;
  const arc = Math.PI * MID;
  let d = ((s % LOOP) + LOOP) % LOOP;
  if (d < 2 * l) return { x: l - d, z: MID, dx: -1, dz: 0 };
  d -= 2 * l;
  if (d < arc) {
    const a = Math.PI / 2 + d / MID;
    return { x: -l + Math.cos(a) * MID, z: Math.sin(a) * MID, dx: -Math.sin(a), dz: Math.cos(a) };
  }
  d -= arc;
  if (d < 2 * l) return { x: -l + d, z: -MID, dx: 1, dz: 0 };
  d -= 2 * l;
  const a = -Math.PI / 2 + d / MID;
  return { x: l + Math.cos(a) * MID, z: Math.sin(a) * MID, dx: -Math.sin(a), dz: Math.cos(a) };
}

/** A strip round the whole loop, from (r0, y0) out or down to (r1, y1); its picture runs with the belt, one length of it every `tile` metres. */
function ring(ra: number, ya: number, rb: number, yb: number, tile = 1.4): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const at: Array<[cx: number, a: number, s: number]> = [];
  const n = 14;
  // the same way round as loopAt: the south side to the west, round the west end, back along the north side
  for (let i = 0; i <= n; i++) at.push([-BELT.l, Math.PI / 2 + (Math.PI * i) / n, 2 * BELT.l + (Math.PI * MID * i) / n]);
  for (let i = 0; i <= n; i++) at.push([BELT.l, -Math.PI / 2 + (Math.PI * i) / n, 4 * BELT.l + Math.PI * MID + (Math.PI * MID * i) / n]);
  at.push([-BELT.l, Math.PI / 2 + Math.PI * 2, LOOP + 2 * BELT.l]);
  for (const [cx, a, s] of at) {
    pos.push(cx + Math.cos(a) * ra, ya, Math.sin(a) * ra, cx + Math.cos(a) * rb, yb, Math.sin(a) * rb);
    uv.push(s / tile, 1, s / tile, 0);
  }
  for (let i = 0; i + 1 < at.length; i++) idx.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 2, 2 * i + 3, 2 * i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
let _slats: THREE.MeshStandardMaterial | null = null;
/** The belt: steel plates that slide over each other. */
const slats = (): THREE.MeshStandardMaterial =>
  (_slats ??= mapLit(
    canvasTex(256, 64, (ctx, w, hh) => {
      for (let i = 0; i < 4; i++) {
        const g = ctx.createLinearGradient(i * 64, 0, i * 64 + 64, 0);
        g.addColorStop(0, '#3c4046');
        g.addColorStop(0.1, '#9aa0a8');
        g.addColorStop(0.75, '#777d85');
        g.addColorStop(1, '#2a2d32');
        ctx.fillStyle = g;
        ctx.fillRect(i * 64, 0, 64, hh);
      }
    }, true),
    0.34,
    0.65,
  ));

// ---------------------------------------------------------------- the carousels
export interface CarouselLook {
  /** The pictures on the sign over its island, on the south and on the north side. */
  signs: readonly [south: Px, north: Px];
  /** Its number, on the pillar at its west end. */
  pylon: Px;
  /** The colour of the drum inside the belt. */
  drum: number;
  /** Which of the hall's it is: no two have the same people round them. */
  n: number;
}

/** A baggage carousel, long from west to east: he can step up on its belt and ride it. The belt itself and what lies on it: beltsTurn. */
export function carousel(b: WorldBuilder, f: Fitout, x: number, z: number, look: CarouselLook): void {
  const i = look.n;
  const slab = (r: number, y: number, isWall: boolean): void => {
    b.collider(x - BELT.l, x + BELT.l, z - r, z + r, 0, y, isWall);
    const n = 4;
    for (let j = 0; j < n; j++) {
      const [a, c] = [(r * j) / n, (r * (j + 1)) / n];
      const d = Math.sqrt(r * r - ((a + c) / 2) ** 2);
      b.collider(x + BELT.l + a, x + BELT.l + c, z - d, z + d, 0, y, isWall);
      b.collider(x - BELT.l - c, x - BELT.l - a, z - d, z + d, 0, y, isWall);
    }
  };
  slab(BELT.r1, 0.5, false);
  slab(BELT.r0, 1.15, true);
  b.collider(x - 2.9, x + 2.9, z - 0.2, z + 0.2, 1.1, 2.75, true);
  const px = x - BELT.l - BELT.r1 - 1.5;
  b.collider(px - 0.28, px + 0.28, z - 0.5, z + 0.5, 0, 2.5, true);
  f.draw((k, ppl, sheet) => {
    k.at(x, 0, z, 0, () => {
      k.add(ring(BELT.r1 + 0.02, BELT.y1, BELT.r1 + 0.02, 0), vcMat(0.3, 0.75), 0x9ba1a8);
      k.add(ring(BELT.r1 + 0.05, BELT.y1 + 0.03, BELT.r1 + 0.05, BELT.y1 - 0.09), vcMat(0.7), 0x16181c);
      k.add(ring(BELT.r1 - 0.03, BELT.y1 + 0.03, BELT.r1 + 0.05, BELT.y1 + 0.03), vcMat(0.7), 0x16181c);
      k.add(ring(BELT.r0, 1.15, BELT.r0, BELT.y0 - 0.04), vcMat(0.45, 0.2), look.drum);
      k.add(ring(0.01, 1.15, BELT.r0 + 0.03, 1.15), vcMat(0.4, 0.4), 0x8f949b);
      // the sign on the island, and the hatch the bags come out of
      k.box(vcMat(0.4, 0.5), DARK, 0, 1.98, 0, 5.7, 1.62, 0.32);
      for (const s of [-1, 1]) {
        sheet.quad(k, look.signs[s > 0 ? 0 : 1], 0, 1.98, s * 0.17, 5.5, 1.5, s > 0 ? 0 : Math.PI);
        k.box(vcMat(0.4, 0.5), 0x3a3e44, s * 4.6, 1.5, 0, 1.6, 0.72, 1.7);
        k.box(vcMat(0.9), 0x0c0d10, s * 4.6, 1.42, 0, 1.3, 0.5, 1.74);
        for (let j = 0; j < 6; j++) for (const q of [-1, 1]) k.box(vcMat(0.8), 0x2a2c30, s * 4.6 - 0.54 + j * 0.216, 1.42, q * 0.88, 0.19, 0.5, 0.015);
        k.cyl(glowMat(), 0xffa62a, s * 3.4, 1.27, 0.5, 0.07, 0.07, 0.2, 10);
      }
    });
    // its number, to the doors and to the hall
    k.box(vcMat(0.5, 0.2), 0x8f8a98, px, 1.25, z, 0.5, 2.5, 1);
    for (const s of [-1, 1]) sheet.quad(k, look.pylon, px + s * 0.256, 1.25, z, 0.98, 2.45, (s * Math.PI) / 2);
    // who waits for it
    for (let j = 0; j < 12; j++) {
      const side = j < 6 ? -1 : 1;
      if ((i * 5 + j * 7) % 11 > 6) continue;
      const u = x - 5.6 + (j % 6) * 2.2 + (((i * 3 + j * 5) % 7) - 3) * 0.14;
      const w = z + side * (3.15 + ((i + j * 3) % 4) * 0.22);
      ppl.standing.push({ x: u, z: w, rot: (side > 0 ? Math.PI : 0) + (((j * 5 + i) % 5) - 2) * 0.16, shirt: GUEST_SHIRTS[(i * 5 + j * 3) % GUEST_SHIRTS.length] });
      if (j % 3) suitcase(k, u + 0.62, w + side * 0.1, j * 0.7, BAGS[(i * 3 + j) % BAGS.length], j % 2 ? 0.66 : 0.5);
    }
  });
}

/** Many of one shape that move every frame. */
function moving(group: THREE.Group, g: THREE.BufferGeometry, m: THREE.Material, n: number, color: (i: number) => number): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(g, m, n);
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) mesh.setColorAt(i, col.setHex(color(i)));
  mesh.frustumCulled = false;
  mesh.userData.dynamic = true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (!g.getAttribute('color')) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 3).fill(1), 3));
  group.add(mesh);
  return mesh;
}

/** The belts of the carousels at those middles, and the bags on them. Call what it returns once a frame. */
export function beltsTurn(group: THREE.Group, belts: ReadonlyArray<readonly [number, number]>): (t: number) => void {
  group.add(new THREE.Mesh(mergeGeometries(belts.map(([x, z]) => {
    const g = ring(BELT.r0, BELT.y0, BELT.r1, BELT.y1).translate(x, 0, z);
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 3).fill(1), 3));
    return g;
  }))!, slats()));
  const EACH = 11;
  const bags = moving(group, lyingCase(), vcMat(0.45, 0.1), belts.length * EACH, (i) => BAGS[(i * 7 + (i >> 3)) % BAGS.length]);
  const M = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const lean = new THREE.Quaternion();
  const Y = new THREE.Vector3(0, 1, 0);
  const X = new THREE.Vector3(1, 0, 0);
  const one = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();
  const tilt = Math.atan2(BELT.y0 - BELT.y1, BELT.r1 - BELT.r0);
  return (t) => {
    const map = slats().map!;
    map.offset.x = -((t * BELT.speed) / 1.4) % 1;
    belts.forEach(([x, z], c) => {
      for (let i = 0; i < EACH; i++) {
        // (not evenly: some come in twos)
        const s = t * BELT.speed + ((i + ((i * 5 + c * 3) % 7) * 0.09) * LOOP) / EACH;
        const at = loopAt(s);
        q.setFromAxisAngle(Y, Math.atan2(-at.dz, at.dx) + (((i * 3 + c) % 5) - 2) * 0.12).multiply(lean.setFromAxisAngle(X, tilt));
        M.compose(p.set(x + at.x, (BELT.y0 + BELT.y1) / 2 + 0.01, z + at.z), q, one);
        bags.setMatrixAt(c * EACH + i, M);
      }
    });
    bags.instanceMatrix.needsUpdate = true;
  };
}

/** Which way the belt he stands on takes him, metres a second (x, z). Null: he stands on none. */
export function beltUnder(belts: ReadonlyArray<readonly [number, number]>, x: number, y: number, z: number): [number, number] | null {
  if (y <= 0.4 || y >= 0.7) return null;
  for (const [cx, cz] of belts) {
    const dx = x - cx;
    const dz = z - cz;
    const over = Math.max(0, Math.abs(dx) - BELT.l);
    const r = Math.hypot(over, dz);
    if (r > BELT.r0 && r < BELT.r1) return over ? [(-dz / r) * BELT.speed, ((Math.sign(dx) * over) / r) * BELT.speed] : [-Math.sign(dz) * BELT.speed, 0];
  }
  return null;
}

// ---------------------------------------------------------------- the moving stairs
/** A pair of escalators along x, from the floor at `foot` to a floor `h` metres up at `top` (which may be the lower x): one goes up at z = `up`, one comes down at `down`. */
export interface Stairs {
  readonly foot: number;
  readonly top: number;
  readonly h: number;
  readonly up: number;
  readonly down: number;
  readonly half: number;
  readonly steps: number;
}

/** The solid of a pair and what is drawn of it (but the steps: stairsTurn). `skin`: the colour of its closed sides. */
export function stairs(b: WorldBuilder, f: Fitout, s: Stairs, skin: number, rough = 0.4, metal = 0.2): void {
  const rise = s.h / s.steps;
  const go = (s.top - s.foot) / s.steps;
  const d = Math.sign(go);
  const span = (a: number, c: number): [number, number] => [Math.min(a, c), Math.max(a, c)];
  for (const z of [s.up, s.down]) {
    looksUsable('escalator', s.foot - d * 0.8, z, { to: [s.top + d * 0.9, z], y: 0, toY: s.h });
    for (let i = 0; i < s.steps; i++) b.collider(...span(s.foot + go * i, s.foot + go * (i + 1)), z - s.half, z + s.half, 0, rise * (i + 1));
    for (let i = 0; i < s.steps; i += 3)
      for (const q of [-1, 1]) b.collider(...span(s.foot + go * i, s.foot + go * Math.min(s.steps, i + 3)), z + q * 0.72 - 0.1, z + q * 0.72 + 0.1, 0, Math.min(s.h, rise * (i + 3)) + 0.95, true);
  }
  f.draw((k) => {
    const [dx, dy] = [s.top - s.foot, s.h];
    const len = Math.hypot(dx, dy);
    const tilt = Math.atan2(dy, Math.abs(dx)) * d;
    const [cx, cy] = [(s.foot + s.top) / 2, s.h / 2];
    for (const z of [s.up, s.down]) {
      // the closed truss under it, down to the floor
      const side = new THREE.Shape([[s.foot - d * 0.7, 0], [s.top, 0], [s.top, dy - 0.42], [s.foot + d * 0.7, 0.04], [s.foot - d * 0.7, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)));
      k.add(new THREE.ExtrudeGeometry(side, { depth: 1.5, bevelEnabled: false }), vcMat(rough, metal), skin, 0, 0, z - 0.75);
      for (const q of [-1, 1]) {
        k.box(vcMat(0.3, 0.75), STEEL, cx, cy + 0.02, z + q * 0.7, len, 0.22, 0.2, 0, 0, tilt);
        k.box(glassMat(), 0xffffff, cx, cy + 0.55, z + q * 0.7, len, 0.85, 0.03, 0, 0, tilt);
        k.box(vcMat(0.55), 0x15171b, cx, cy + 0.98, z + q * 0.7, len + 0.1, 0.07, 0.1, 0, 0, tilt);
        for (const [ex, ey, e] of [[s.foot - d * 0.35, 0.95, -d], [s.top + d * 0.3, s.h + 0.95, d]]) {
          k.box(vcMat(0.55), 0x15171b, ex, ey, z + q * 0.7, 0.9, 0.07, 0.1);
          k.box(glassMat(), 0xffffff, ex, ey - 0.45, z + q * 0.7, 0.8, 0.85, 0.03);
          k.cyl(vcMat(0.55), 0x15171b, ex + e * 0.45, ey - 0.2, z + q * 0.7, 0.23, 0.23, 0.1, 14, 0, Math.PI / 2);
        }
      }
      k.box(vcMat(0.4, 0.7), 0x6a6f76, s.foot - d * 0.6, 0.05, z, 1.2, 0.03, 1.2);
      k.box(vcMat(0.4, 0.7), 0x6a6f76, s.top + d * 0.5, s.h + 0.03, z, 1, 0.03, 1.2);
    }
  });
}

/** The steps of those pairs. Call what it returns once a frame. */
export function stairsTurn(group: THREE.Group, list: readonly Stairs[]): (t: number) => void {
  const N = 24;
  const s0 = list[0];
  const steps = moving(group, new THREE.BoxGeometry(Math.abs(s0.top - s0.foot) / N, 0.24, 1.16).translate(0, -0.12, 0), vcMat(0.45, 0.5), N * 2 * list.length, (i) => (i % 2 ? 0x777c83 : 0x5f646b));
  const M = new THREE.Matrix4();
  return (t) => {
    list.forEach((s, c) => {
      for (let i = 0; i < N; i++) for (const [j, z] of [s.up, s.down].entries()) {
        const u = ((i + (j ? -1 : 1) * t * 1.3) % N + N) % N / N;
        M.makeTranslation(s.foot + u * (s.top - s.foot), Math.max(0.05, u * s.h + 0.02), z);
        steps.setMatrixAt((c * 2 + j) * N + i, M);
      }
    });
    steps.instanceMatrix.needsUpdate = true;
  };
}

/** Which way the stair he stands on takes him, metres a second (x, z). Null: he stands on none. */
export function stairUnder(list: readonly Stairs[], x: number, y: number, z: number): [number, number] | null {
  for (const s of list) {
    if (x <= Math.min(s.foot, s.top) || x >= Math.max(s.foot, s.top) || y <= 0.1 || y >= s.h) continue;
    const d = Math.sign(s.top - s.foot);
    if (Math.abs(z - s.up) < s.half) return [d * 0.7, 0];
    if (Math.abs(z - s.down) < s.half) return [-d * 0.7, 0];
  }
  return null;
}

/** What carries him in a hall: a belt he stands on, a moving stair. `under` says how fast it goes where he is. */
export function carry(b: WorldBuilder, under: (x: number, y: number, z: number) => readonly [number, number] | null): void {
  let carried = false;
  b.every(() => {
    const v = viewer.riding ? null : under(viewer.cat.x, viewer.cat.y, viewer.cat.z);
    if (v) viewer.belt.set(v[0], 0, v[1]);
    else if (carried) viewer.belt.set(0, 0, 0);
    carried = !!v;
  });
}

// ---------------------------------------------------------------- the way in
/** Two pairs of glass doors that stand open in a front `run` metres wide, in the kit's current frame: x along the front, both sides alike. What is over them is `h` high. */
export function openDoors(k: Kit, run: number, h: number, frame = 0x5a5f66, leaf = 0x3a3e44): void {
  const half = run / 2;
  const post = (u: number, w: number): void => k.box(vcMat(0.35, 0.6), frame, u, h / 2, 0, w, h, 0.5);
  for (const s of [-1, 1]) {
    post(s * (half - 0.12), 0.3);
    post(s * 1.0, 0.16);
    k.box(glassMat(), 0xffffff, s * 0.52, 1.55, 0.12 * s, 0.9, 2.9, 0.04);
    k.box(glassMat(), 0xffffff, s * (half - 0.75), 1.55, 0.12 * s, 0.95, 2.9, 0.04);
    for (const u of [s * 0.1, s * 0.96, s * (half - 0.3), s * (half - 1.2)]) k.box(vcMat(0.35, 0.6), leaf, u, 1.55, 0.12 * s, 0.06, 2.9, 0.07);
  }
  k.box(vcMat(0.35, 0.6), frame, 0, 3.12, 0, run, 0.18, 0.5);
  k.box(vcMat(0.5), DARK, 0, (3.2 + h) / 2, 0, run, h - 3.2, 0.46);
  k.box(vcMat(0.3, 0.6), 0x9a9fa6, 0, 0.025, 0, run, 0.03, 1.5);
}
/** Where the posts of those doors stand, along the front from its middle. */
export const doorPosts = (run: number): number[] => [-0.8, -0.4, 0, 0.4, 0.8, -(run / 2 - 0.15), run / 2 - 0.15];

/** A narrower one, open in the middle: the two leaves have slid aside, over the fixed panes. `gap`: half of what is open. */
export function slidDoors(k: Kit, run: number, h: number, gap: number, frame: number, leaf: number): void {
  const half = run / 2;
  const w = half - gap;
  for (const s of [-1, 1]) {
    for (const u of [half - 0.08, gap + 0.06]) k.box(vcMat(0.35, 0.6), frame, s * u, h / 2, 0, u > gap + 0.1 ? 0.16 : 0.12, h, 0.4);
    k.box(glassMat(), 0xffffff, s * (gap + w / 2), 1.55, -0.06, w - 0.2, 2.9, 0.03);
    k.box(glassMat(), 0xffffff, s * (gap + w / 2 - 0.05), 1.52, 0.1, w - 0.14, 2.8, 0.03);
    for (const u of [gap + 0.02, half - 0.2]) k.box(vcMat(0.35, 0.6), leaf, s * u, 1.55, 0.1, 0.06, 2.9, 0.06);
    for (const y of [0.13, 1.1]) k.box(vcMat(0.35, 0.6), leaf, s * (gap + w / 2 - 0.05), y, 0.1, w - 0.14, y < 1 ? 0.2 : 0.05, 0.05);
  }
  k.box(vcMat(0.35, 0.6), frame, 0, 3.12, 0, run, 0.18, 0.5);
  k.box(vcMat(0.5), DARK, 0, (3.2 + h) / 2, 0, run, h - 3.2, 0.46);
  k.box(vcMat(0.3, 0.6), 0x9a9fa6, 0, 0.025, 0, run, 0.03, 1.5);
}

// ---------------------------------------------------------------- security
/** One lane of a security checkpoint, 6 m long along x, in the kit's current frame: he comes from -x. `i`: which of them. */
export function scanLane(k: Kit, i: number): void {
  // rollers, the tunnel, the grey bins; the ring he walks through beside it
  const q = 1.65;
  k.box(vcMat(0.35, 0.7), 0x8b9096, 0, 0.72, q, 6, 0.08, 0.8);
  for (let x = -2.8; x < 3; x += 0.3) k.cyl(vcMat(0.3, 0.8), 0xd0d4d8, x, 0.78, q, 0.05, 0.05, 0.7, 6, 0, Math.PI / 2);
  for (const x of [-2.7, 2.7]) for (const s of [-1, 1]) k.box(vcMat(0.4, 0.6), 0x5a5f66, x, 0.36, q + s * 0.34, 0.08, 0.72, 0.08);
  k.box(vcMat(0.45, 0.2), 0xe2e5e8, -0.1, 1.02, q, 2.2, 0.9, 1);
  k.box(vcMat(0.5), 0x23417a, -0.1, 1.3, q, 2.22, 0.12, 1.02);
  for (const x of [-1.21, 1.01]) k.box(vcMat(0.9), 0x101216, x, 0.98, q, 0.02, 0.44, 0.66);
  for (const [j, x] of [-2.3, -1.7, 1.7, 2.3].entries()) {
    if ((i + j) % 4 === 3) continue;
    k.box(vcMat(0.7), 0x9a9ea4, x, 0.88, q, 0.52, 0.1, 0.38);
    k.box(vcMat(0.7), BAGS[(i * 4 + j) % BAGS.length], x, 0.95, q, 0.32, 0.12, 0.26);
  }
  const g = -0.1;
  for (const s of [-1, 1]) {
    k.box(vcMat(0.35, 0.4), 0xdfe3e7, 0, 1.15, g + s * 0.72, 0.9, 2.3, 0.1);
    k.box(vcMat(0.35, 0.4), 0x9aa6b4, 0, 0.03, g, 1.2, 0.04, 1.4);
  }
  k.box(vcMat(0.35, 0.4), 0xdfe3e7, 0, 2.36, g, 0.9, 0.14, 1.54);
  k.box(glowMat(), i % 2 ? 0x58f088 : 0x58c8f0, -0.46, 2.36, g, 0.02, 0.06, 1.2);
}

// ---------------------------------------------------------------- seats
/** `n` seats on a steel beam, all looking along `yaw` (a quarter turn or none): along z when they look to +x or -x, along x otherwise. Somebody sits on those in `taken`. */
export function seatRow(b: WorldBuilder, f: Fitout, x: number, z: number, n: number, yaw: number, y = 0, taken: readonly number[] = [], cloth = 0x17181c): void {
  const s = Math.sign(Math.sin(yaw));
  const across = Math.abs(Math.cos(yaw)) > 0.5;
  const at = (i: number): [number, number] => {
    const u = (i - (n - 1) / 2) * 0.62;
    return across ? [x + u, z] : [x, z + u];
  };
  const [hx, hz] = across ? [(n * 0.62) / 2, 0.32] : [0.32, (n * 0.62) / 2];
  b.collider(x - hx, x + hx, z - hz, z + hz, y, y + 0.45, true);
  for (let i = 0; i < n; i++) if (!taken.includes(i)) b.seat({ kind: 'chair', x: at(i)[0], y, z: at(i)[1], h: 0.47, yaw, furniture: true, reach: 1.5 });
  f.draw((k, ppl) => {
    k.at(x, y, z, yaw, () => {
      k.box(vcMat(0.3, 0.8), 0x7c8188, 0, 0.3, -0.02, n * 0.62, 0.07, 0.09);
      for (const u of [-1, 1]) k.box(vcMat(0.3, 0.8), 0x7c8188, u * (n * 0.31 - 0.45), 0.15, -0.02, 0.08, 0.3, 0.55);
      for (let i = 0; i <= n; i++) {
        const u = (i - n / 2) * 0.62;
        k.box(vcMat(0.3, 0.8), STEEL, u, 0.62, 0.05, 0.035, 0.04, 0.42);
        k.box(vcMat(0.3, 0.8), STEEL, u, 0.47, -0.12, 0.035, 0.3, 0.035);
        if (i === n) break;
        k.box(vcMat(0.55), cloth, u + 0.31, 0.42, 0.04, 0.54, 0.09, 0.5);
        k.box(vcMat(0.55), cloth, u + 0.31, 0.74, -0.24, 0.54, 0.6, 0.08, 0, -0.16);
      }
    });
    for (const i of taken) {
      const [px, pz] = at(i);
      ppl.seated.push({ x: across ? px : px + s * 0.05, y: y + 0.02, z: across ? pz + Math.sign(Math.cos(yaw)) * 0.05 : pz, rot: yaw, shirt: GUEST_SHIRTS[(i * 3 + Math.abs(Math.round(across ? x : z))) % GUEST_SHIRTS.length] });
    }
  });
}
