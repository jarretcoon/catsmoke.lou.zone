// The covered footbridge from the Venetian's convention halls to the Sphere (heroSphere.district.ts): grey metal, blue mirror glass, a line of light down
// the ceiling, and a stair to the street at each side of Koval Lane. Lou walks it from the pavement to the atrium (src/world/sphere/bridgePlan.ts).
import * as THREE from 'three';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { viewer } from '../world/builder';
import { DECK, GATE, HALF, HIGH, LENGTHS, PATH, RAIL, RISE, STAIRS, STEPS, STEP_IN, STEP_OUT, THICK, TREAD, WALL, bridgeSpans, deckY, point } from '../world/sphere/bridgePlan.ts';
import { footing } from '../world/sphere/inside/field.ts';
import { sphereInside } from '../world/sphere/inside/state.ts';
import { Pile, board, glowing, solid } from './heroNynyKit.ts';

/** Stands for the bridge, [x, z]: clear of Koval Lane and of the garage. */
const COLUMNS: ReadonlyArray<readonly [number, number]> = [[785, -807], [822, -811], [846.5, -797.5], [868, -769]];

type V3 = [number, number, number];

/** Quads collected into one mesh, each turned to face `out`. */
class Faces {
  private pos: number[] = [];
  quad(a: V3, b: V3, c: V3, d: V3, out: V3): void {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const q = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
    for (const p of q) this.pos.push(...p);
  }
  mesh(b: DistrictBuilder, m: THREE.Material, own = false): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((this.pos.length / 3) * 2).fill(0), 2));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, m);
    if (own) b.scene.add(mesh);
    else {
      mesh.castShadow = mesh.receiveShadow = true;
      b.add(mesh);
    }
    return mesh;
  }
}

export function sphereBridge(b: DistrictBuilder, cx: number, cz: number, y0: number): void {
  const metal = new Faces();
  const floor = new Faces();
  const glass = new Faces();
  const lamp = new Faces();
  const post = new Pile();
  const total = LENGTHS[LENGTHS.length - 1];
  // stations along the line: its corners (with the mitre there), the ends of the slope and the gates
  const cuts = [...LENGTHS, LENGTHS[6] - 6, ...STAIRS.flatMap((s) => [s.u - GATE, s.u + GATE])].sort((p, q) => p - q);
  const right = (i: number): [number, number] => {
    const l = LENGTHS[i] - LENGTHS[i - 1];
    return [-(PATH[i][1] - PATH[i - 1][1]) / l, (PATH[i][0] - PATH[i - 1][0]) / l];
  };
  const P = (u: number, v: number, y: number): V3 => {
    const k = LENGTHS.findIndex((l) => Math.abs(l - u) < 1e-6);
    if (k > 0 && k < LENGTHS.length - 1) {
      const p = right(k);
      const q = right(k + 1);
      const s = v / (1 + p[0] * q[0] + p[1] * q[1]);
      return [cx + PATH[k][0] + (p[0] + q[0]) * s, y0 + y, cz + PATH[k][1] + (p[1] + q[1]) * s];
    }
    const [x, z] = point(u, v);
    return [cx + x, y0 + y, cz + z];
  };
  const o = HALF + WALL;
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1];
    const c = cuts[i];
    if (c - a < 0.01) continue;
    const mid = (a + c) / 2;
    const [m0, m1] = [point(mid, 0), point(mid, 1)];
    const r: V3 = [m1[0] - m0[0], 0, m1[1] - m0[1]];
    const l: V3 = [-r[0], 0, -r[2]];
    const ya = deckY(a);
    const yc = deckY(c);
    const strip = (f: Faces, v0: number, h0: number, v1: number, h1: number, out: V3): void => f.quad(P(a, v0, ya + h0), P(c, v0, yc + h0), P(c, v1, yc + h1), P(a, v1, ya + h1), out);
    // the deck and the roof
    strip(floor, -HALF, 0, HALF, 0, [0, 1, 0]);
    strip(metal, -o, -THICK, o, -THICK, [0, -1, 0]);
    strip(metal, -o - 0.2, HIGH + 0.6, o + 0.2, HIGH + 0.6, [0, 1, 0]);
    strip(metal, -HALF, HIGH, HALF, HIGH, [0, -1, 0]);
    strip(lamp, -0.16, HIGH - 0.02, 0.16, HIGH - 0.02, [0, -1, 0]);
    for (const s of [-1, 1] as const) {
      const [out, back] = s > 0 ? [r, l] : [l, r];
      strip(metal, s * o, -THICK, s * o, 0.12, out);
      strip(metal, s * (o + 0.2), HIGH - 0.1, s * (o + 0.2), HIGH + 0.6, out);
      strip(metal, s * o, HIGH - 0.1, s * (o + 0.2), HIGH - 0.1, [0, -1, 0]);
      const gate = STAIRS.some((q) => q.side === s && Math.abs(mid - q.u) < GATE);
      if (gate) {
        // over the way out
        strip(metal, s * o, 2.7, s * o, HIGH, out);
        strip(metal, s * HALF, 2.7, s * HALF, HIGH, back);
        strip(metal, s * HALF, 2.7, s * o, 2.7, [0, -1, 0]);
        strip(floor, s * HALF, 0, s * o, 0, [0, 1, 0]);
        continue;
      }
      strip(metal, s * HALF, 0, s * HALF, 0.12, back);
      strip(metal, s * HALF, 0.12, s * o, 0.12, [0, 1, 0]);
      strip(glass, s * (HALF + 0.15), 0.12, s * (HALF + 0.15), HIGH, out);
      strip(lamp, s * (HALF - 0.01), 0.02, s * (HALF - 0.01), 0.07, back);
      const n = Math.max(1, Math.round((c - a) / 2.2));
      for (let k = 0; k <= n; k++) {
        const u = a + ((c - a) * k) / n;
        const p = P(u, s * (HALF + 0.15), deckY(u) + HIGH / 2);
        post.add(new THREE.BoxGeometry(0.34, HIGH, 0.12), p[0], p[1], p[2], 0, Math.atan2(-r[2], r[0]));
      }
      for (const h of [1.1]) strip(metal, s * (HALF + 0.05), h, s * (HALF + 0.05), h + 0.07, back);
    }
  }
  // the jambs of the two gates, and the shut end at the halls' wall
  for (const s of STAIRS)
    for (const k of [-1, 1]) {
      const u = s.u + k * GATE;
      const y = deckY(u);
      metal.quad(P(u, s.side * HALF, y), P(u, s.side * o, y), P(u, s.side * o, y + 2.7), P(u, s.side * HALF, y + 2.7), [(-k * (PATH[1][0] - PATH[0][0])) / 10, 0, 0]);
    }
  metal.quad(P(0.35, -HALF, DECK), P(0.35, HALF, DECK), P(0.35, HALF, DECK + HIGH), P(0.35, -HALF, DECK + HIGH), [1, 0, 0]);
  metal.quad(P(0, -o, DECK - THICK), P(0, o, DECK - THICK), P(0, o, DECK + HIGH + 0.6), P(0, -o, DECK + HIGH + 0.6), [-1, 0, 0]);
  const sign = (u: number, v: number, y: number, yaw: number, w: number, text: string): void => {
    const p = P(u, v, y);
    board(b, w, 0.5, p[0], p[1], p[2], yaw, 80, (c, W, H) => {
      c.fillStyle = '#0a0b0e';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${H * 0.62}px Arial, sans-serif`;
      c.fillText(text, W / 2, H * 0.54, W * 0.94);
    }, 1);
  };
  const facing = (u: number, back = false): number => {
    const [p, q] = [point(u - 0.2, 0), point(u + 0.2, 0)];
    return Math.atan2(q[0] - p[0], q[1] - p[1]) + (back ? Math.PI : 0);
  };
  sign(0.42, 0, DECK + 2.3, facing(1), 4.4, 'VENETIAN EXPO: DOORS CLOSED TONIGHT');

  // ---- the two stairs, solid sided, with a lit nosing on every fourth step
  for (const s of STAIRS) {
    const v0 = s.side * STEP_IN;
    const v1 = s.side * STEP_OUT;
    const top = DECK;
    const u0 = s.u - s.dir * GATE;
    const u1 = s.u + s.dir * GATE;
    const [m0, m1] = [point(s.u, 0), point(s.u, s.side)];
    const out: V3 = [m1[0] - m0[0], 0, m1[1] - m0[1]];
    const inn: V3 = [-out[0], 0, -out[2]];
    const [d0, d1] = [point(s.u, 0), point(s.u + s.dir, 0)];
    const down: V3 = [d1[0] - d0[0], 0, d1[1] - d0[1]];
    const up: V3 = [-down[0], 0, -down[2]];
    const near = s.side * o;
    floor.quad(P(u0, near, top), P(u1, near, top), P(u1, v1, top), P(u0, v1, top), [0, 1, 0]);
    metal.quad(P(u0, near, top - 0.5), P(u1, near, top - 0.5), P(u1, v1, top - 0.5), P(u0, v1, top - 0.5), [0, -1, 0]);
    const wall = (a: V3, c: V3, a1: V3, c1: V3, n: V3): void => {
      metal.quad(a, c, c1, a1, n);
      metal.quad(a, c, c1, a1, [-n[0], 0, -n[2]]);
    };
    wall(P(u0, v1, top - 0.5), P(u1, v1, top - 0.5), P(u0, v1, top + RAIL), P(u1, v1, top + RAIL), out);
    wall(P(u0, near, top - 0.5), P(u0, v1, top - 0.5), P(u0, near, top + RAIL), P(u0, v1, top + RAIL), up);
    for (let k = 0; k < STEPS; k++) {
      const a = u1 + s.dir * k * TREAD;
      const c = a + s.dir * TREAD;
      const h = top - (k + 1) * RISE;
      floor.quad(P(a, v0, h + RISE), P(a, v1, h + RISE), P(a, v1, h), P(a, v0, h), down);
      if (k === STEPS - 1) break;
      floor.quad(P(a, v0, h), P(c, v0, h), P(c, v1, h), P(a, v1, h), [0, 1, 0]);
      if (k % 4 === 0) lamp.quad(P(a, v0, h + RISE), P(a, v1, h + RISE), P(a, v1, h + RISE - 0.05), P(a, v0, h + RISE - 0.05), down);
    }
    const end = u1 + s.dir * STEPS * TREAD;
    for (const [v, n] of [[v0, inn], [v1, out]] as const) {
      wall(P(u1, v, top - 0.9), P(end, v, -0.9 + 0.5), P(u1, v, top + RAIL), P(end, v, RAIL), n);
      const p = P(u1, v, top + RAIL);
      const q = P(end, v, RAIL);
      post.bar(new THREE.Vector3(...p), new THREE.Vector3(...q), 0.05, 6);
    }
    metal.quad(P(u1, v0, top - 1), P(end, v0, -0.3), P(end, v1, -0.3), P(u1, v1, top - 1), [0, -1, 0]);
    // two stands under it, and the sign at its foot
    for (const k of [0.02, 0.45]) {
      const u = u1 + s.dir * STEPS * TREAD * k;
      const h = top * (1 - k) - 0.9;
      const p = P(u, s.side * (STEP_OUT - 0.5), h / 2);
      post.add(new THREE.CylinderGeometry(0.16, 0.16, h, 10), p[0], p[1], p[2]);
      b.collider(p[0] - 0.16, p[0] + 0.16, p[2] - 0.16, p[2] + 0.16, y0, y0 + h, true);
    }
    const f = P(end + s.dir * 0.3, s.side * (STEP_OUT + 0.6), 0);
    post.add(new THREE.CylinderGeometry(0.06, 0.06, 3, 8), f[0], y0 + 1.5, f[2]);
    b.collider(f[0] - 0.1, f[0] + 0.1, f[2] - 0.1, f[2] + 0.1, y0, y0 + 3, true);
    for (const back of [0, 1]) {
      const yaw = Math.atan2(down[0], down[2]) + back * Math.PI;
      board(b, 1.9, 0.72, f[0] + Math.sin(yaw) * 0.075, y0 + 2.75, f[2] + Math.cos(yaw) * 0.075, yaw, 120, (c, W, H) => {
        c.fillStyle = '#0a0b0e';
        c.fillRect(0, 0, W, H);
        c.fillStyle = '#ffffff';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = `700 ${H * 0.36}px Arial, sans-serif`;
        c.fillText('SPHERE', W / 2, H * 0.32, W * 0.9);
        c.fillStyle = '#5cc4ff';
        c.font = `600 ${H * 0.22}px Arial, sans-serif`;
        c.fillText('FOOTBRIDGE ↑', W / 2, H * 0.7, W * 0.9);
      }, 1);
    }
  }

  for (const [x, z] of COLUMNS) {
    const h = DECK - THICK;
    post.add(new THREE.BoxGeometry(1.3, h, 1.3), x, y0 + h / 2, z);
    b.collider(x - 0.65, x + 0.65, z - 0.65, z + 0.65, y0, y0 + h, true);
  }
  const grey = solid(b, 0x8d9197, 0.55, 0.35);
  grey.side = THREE.DoubleSide;
  metal.mesh(b, grey);
  post.mesh(b, solid(b, 0xb4b7bb, 0.5, 0.35), true);
  floor.mesh(b, glowing(b, 0x5d6066, 0x5a6a80, 0.5, 0.06));
  lamp.mesh(b, glowing(b, 0xf4f8ff, 0xd6eaff, 0.75, 0.6));
  const pane = b.res.material(new THREE.MeshStandardMaterial({ color: 0x2f5f86, roughness: 0.06, metalness: 0.75, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
  const panes = glass.mesh(b, pane, true);
  panes.name = 'sphere-bridge-glass';

  // the doors at the Sphere's end stay shut until its inside is there
  const shut = new Faces();
  const e = total - 0.25;
  const y = deckY(e);
  shut.quad(P(e, -HALF, y), P(e, HALF, y), P(e, HALF, y + HIGH), P(e, -HALF, y + HIGH), [-1, 0, 0]);
  const door = b.res.material(new THREE.MeshStandardMaterial({ color: 0x0b141f, roughness: 0.08, metalness: 0.4, emissive: 0x17406a, emissiveIntensity: 0.5, side: THREE.DoubleSide }));
  const plug = shut.mesh(b, door, true);
  plug.name = 'sphere-bridge-door';
  const stop = b.collider(cx + PATH[PATH.length - 1][0] - 3, cx + PATH[PATH.length - 1][0] + 3, cz + PATH[PATH.length - 1][1] - 3, cz + PATH[PATH.length - 1][1] + 3, y0 + 5.4, y0 + 10, true);

  // the ground on it is worked out round Lou, like the inside's (field.ts)
  const box = PATH.reduce((q, [x, z]) => ({ x0: Math.min(q.x0, x), x1: Math.max(q.x1, x), z0: Math.min(q.z0, z), z1: Math.max(q.z1, z) }), { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 });
  const ground = footing(cx, cz, y0, () => b.collider(0, 0, 0, 0, -10000, -10000, true), (x, z, out) => bridgeSpans(x, z, out), 760);
  const [lo, hi] = [stop.minY, stop.topY];
  b.every(() => {
    const open = sphereInside.open;
    plug.visible = !open;
    stop.minY = open ? -10000 : lo;
    stop.topY = open ? -10000 : hi;
    const x = viewer.cat.x - cx;
    const z = viewer.cat.z - cz;
    if (x > box.x0 - 9 && x < box.x1 + 9 && z > box.z0 - 9 && z < box.z1 + 9) ground.follow(viewer.cat.x, viewer.cat.y, viewer.cat.z);
    else ground.rest();
  });
}
