/**
 * The bowl: four stands of steps, their portals, fronts and ends, the event floor and the stage, 17,600 seats and the people in some of them. The seats and
 * the people are copies of one shape a wedge of a stand, so a wedge behind the camera costs nothing and only a near one is drawn in detail.
 */
import * as THREE from 'three';
import { Draft, K, polar } from './kit.ts';
import type { Gap, Rgb } from './kit.ts';
import {
  AISLES, FIXTURES, PORTALS, PORTAL_H, PORTAL_HALF, R, RING_HALF, SEAT_H, SEAT_HALF, STAGE, STANDS, STEP_SLAB, rowFloor, runsOf, seatR, standEnd, taken,
} from './plan.ts';
import type { Seat, Stand } from './plan.ts';

const CONCRETE: Rgb = [0.1, 0.105, 0.12];
const DARK: Rgb = [0.045, 0.048, 0.058];
const ICE: Rgb = [0.55, 0.85, 1];
const WARM: Rgb = [1, 0.6, 0.28];

/** The height of the back edge of the bowl, where the ceiling behind the screen meets the top stand's wall. */
export const RIM_Y = 53;

function stand(d: Draft, st: Stand, above: Stand | null): void {
  const S = SEAT_HALF;
  const low = st.tier === 100;
  const end = standEnd(st);
  const covered = (k: number): boolean => rowFloor(st, k) - STEP_SLAB >= st.floor + PORTAL_H;
  const cheek = PORTAL_HALF + 0.2;
  for (let k = 0; k < st.rows; k++) {
    const a = st.r0 + k * st.depth;
    const b = a + st.depth;
    const y = rowFloor(st, k);
    const mouth = k >= st.portal && !covered(k);
    const gaps: Gap[] = mouth ? PORTALS.map((phi) => ({ phi, half: cheek, y0: -99, y1: 99 })) : [];
    d.wall(a, -S, S, k ? y - st.rise : low ? 0 : y - 0.1, y, false, CONCRETE, K.step, { gaps });
    if (!mouth) d.sector(a, b, -S, S, y, true, CONCRETE, K.step);
    else {
      let from = -S;
      for (const phi of [...PORTALS, S + cheek / a]) {
        d.sector(a, b, from, phi - cheek / a, y, true, CONCRETE, K.step);
        from = phi + cheek / a;
      }
    }
    // the ends
    for (const s of [-1, 1]) {
      const e = s * S;
      const f = s * (S - 0.12 / a);
      d.plane(polar(a, e), polar(b, e), low ? 0 : y - STEP_SLAB, y + 0.95, polar(20, s * 1.6), DARK);
      d.plane(polar(a, f), polar(b, f), y, y + 0.95, polar(a, 0), DARK);
      d.sector(a, b, Math.min(e, f), Math.max(e, f), y + 0.95, true, DARK);
    }
    const mid = (a + b) / 2;
    for (const phi of PORTALS) {
      if (mouth) for (const s of [-1, 1]) d.boxAt(phi + (s * (PORTAL_HALF + 0.1)) / mid, mid, st.floor, 0.2, y + 0.85 - st.floor, st.depth + 0.004, DARK, K.paint, 0, 'b');
      if (k >= st.portal && covered(k)) {
        const over = y - STEP_SLAB;
        d.boxAt(phi, mid, over, PORTAL_HALF * 2, STEP_SLAB - 0.01, st.depth, DARK, K.paint, 0, 'tlr');
        for (const s of [-1, 1]) d.plane(polar(a, phi + (s * PORTAL_HALF) / a), polar(b, phi + (s * PORTAL_HALF) / b), st.floor, over, polar(mid, phi), DARK);
        if (!covered(k - 1)) d.boxAt(phi, a + 0.03, over - 0.06, PORTAL_HALF * 2, 0.06, 0.05, ICE, K.shine, 0.7);
      }
    }
    // the half steps of the aisles
    if (k < st.rows - 1)
      for (const phi of AISLES) {
        if (mouth && PORTALS.some((p) => p === phi)) continue;
        d.boxAt(phi, b - st.depth / 4, y, 1.2, st.rise / 2, st.depth / 2, CONCRETE, K.step, 0.25, 'bo');
      }
  }
  // the floors of the portals, out to the gallery
  const from = st.r0 + st.portal * st.depth;
  for (const phi of PORTALS) {
    const n: Array<[number, number, number]> = [];
    for (const [r, s] of [[from, -1], [from, 1], [st.back, 1], [st.back, -1]] as const) {
      const [t, u] = polar(r, phi + (s * PORTAL_HALF) / r);
      n.push([t, st.floor + 0.012, u]);
    }
    d.face(n, [0, 1, 0], DARK);
    for (const s of [-1, 1]) d.plane(polar(end, phi + (s * PORTAL_HALF) / end), polar(st.back, phi + (s * PORTAL_HALF) / st.back), st.floor, st.floor + PORTAL_H, polar(end, phi), DARK);
    d.sector(end, st.back, phi - PORTAL_HALF / end, phi + PORTAL_HALF / end, st.floor + PORTAL_H, false, DARK);
    d.boxAt(phi, st.back - 0.1, st.floor + PORTAL_H - 0.06, PORTAL_HALF * 1.6, 0.05, 0.1, ICE, K.shine, 1);
  }
  // the wall behind the last row, with the suites' windows in it, up to the stand above
  const last = rowFloor(st, st.rows - 1);
  const top = above ? above.y0 - 1.3 + ((standEnd(st) - above.r0) * (rowFloor(above, above.rows - 1) - STEP_SLAB - above.y0 + 1.3)) / (standEnd(above) - above.r0) : RIM_Y;
  d.wall(end, -S, S, last, top, false, DARK);
  if (above && top - last > 3.2)
    for (let i = 0; i < 26; i++) {
      const phi = -S + ((i + 0.5) / 26) * 2 * S;
      d.boxAt(phi, end - 0.05, last + 1.5, 3.4, Math.min(2.2, top - last - 1.9), 0.06, WARM, K.shine, 0.1 + 0.05 * (i % 3), 'otblr');
    }
  if (low) return;
  // the front of an upper stand: the parapet, a thin line of light, the slope under the steps
  const p = st.r0 - 0.25;
  d.wall(p, -S, S, st.y0 - 1.3, st.y0 + 0.95, false, DARK);
  d.wall(st.r0, -S, S, st.y0, st.y0 + 0.95, true, DARK);
  d.sector(p, st.r0, -S, S, st.y0 + 0.95, true, DARK);
  d.wall(p - 0.02, -S, S, st.y0 - 0.12, st.y0 - 0.04, false, ICE, K.shine, { u: 0.55 });
  d.cone(p, st.y0 - 1.3, end, last - STEP_SLAB, -S, S, false, DARK);
}

/** The floor in front of the first row, the stage with its towers of loudspeakers, and the sound desk. */
function floor(d: Draft): void {
  const S = SEAT_HALF;
  d.sector(0.01, STANDS[0].r0, -Math.PI, Math.PI, 0.03, true, [0.03, 0.032, 0.04], K.paint, { step: 5, rings: 3 });
  d.sector(STANDS[0].r0, R.screen + 0.9, S, 2 * Math.PI - S, 0.03, true, [0.03, 0.032, 0.04], K.paint, { step: 4, rings: 3 });
  d.wall(R.screen + 0.87, S, 2 * Math.PI - S, 0, 0.75, false, DARK); // (the foot under the screen's edge)
  const g = STAGE;
  const mid = (g.front + g.back) / 2;
  const deep = g.front - g.back;
  d.box(0, 0, mid, g.half * 2, g.h, deep, 0, [0.02, 0.021, 0.026], K.paint, 0, 'b');
  d.box(0, 0, g.front + 0.35, g.half * 2 + 1.4, g.step, 0.7, 0, DARK, K.paint, 0, 'b');
  for (const s of [-1, 1]) d.box(s * (g.half + 0.35), 0, mid, 0.7, g.step, deep, 0, DARK, K.paint, 0, 'b');
  d.box(0, g.h - 0.1, g.front + 0.02, g.half * 2, 0.06, 0.03, 0, ICE, K.shine, 1.4);
  // a round riser and the line-array towers behind it
  d.drum(0, mid - 2, g.h, g.h + 0.4, 5, 5, 40, [0.05, 0.052, 0.06], K.paint, { top: true });
  d.drum(0, mid - 2, g.h + 0.3, g.h + 0.36, 5.03, 5.03, 40, ICE, K.shine, { u: 1.2 });
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) d.box(s * (g.half - 1.4), g.h + 0.02 + i * 0.62, g.back + 2.4 + i * i * 0.012, 1.7, 0.56, 1, s * 0.25, [0.025, 0.026, 0.03], K.paint);
  const desk = FIXTURES.find((f) => f.id === 'desk')!;
  d.boxAt(desk.phi, desk.r, 0, desk.w, desk.h - 0.1, desk.d, DARK, K.paint, 0, 'b');
  d.boxAt(desk.phi, desk.r, desk.h - 0.1, desk.w + 0.1, 0.1, desk.d + 0.1, [0.08, 0.085, 0.1]);
  for (let i = 0; i < 5; i++) d.boxAt(desk.phi + ((i - 2) * 1.3) / desk.r, desk.r - 0.2, desk.h, 1.1, 0.04, 0.8, i % 2 ? [0.2, 0.8, 0.6] : [0.3, 0.5, 1], K.shine, 0.16);
}

/** The ends of the galleries behind the stands' sides, seen past the last seats. */
function ends(d: Draft): void {
  for (const s of [-1, 1]) {
    const e = s * RING_HALF;
    for (const k of [1.7, 0]) d.plane(polar(standEnd(STANDS[0]), e), polar(R.back7 + 0.4, e), 0, RIM_Y, polar(30, s * k), DARK);
  }
}

// ---------------------------------------------------------------- the seats and the people
/** A seat, its front toward +z, standing on its row's floor. */
function seatShape(fine: boolean): THREE.BufferGeometry {
  const d = new Draft();
  d.zone = 1;
  const c: Rgb = [0.05, 0.055, 0.075];
  const e: Rgb = [0.085, 0.09, 0.115];
  if (!fine) {
    // three faces: the cushion's top, the back's front and its rear
    d.face([[-0.22, SEAT_H, 0.2], [0.22, SEAT_H, 0.2], [0.22, SEAT_H, -0.16], [-0.22, SEAT_H, -0.16]], [0, 1, 0], e);
    d.face([[-0.22, SEAT_H, -0.15], [0.22, SEAT_H, -0.15], [0.22, 0.93, -0.25], [-0.22, 0.93, -0.25]], [0, 0.2, 0.98], e);
    d.face([[-0.22, 0.1, -0.2], [0.22, 0.1, -0.2], [0.22, 0.93, -0.27], [-0.22, 0.93, -0.27]], [0, 0, -1], c);
    return d.geometry();
  }
  d.box(0, SEAT_H - 0.1, 0.02, 0.43, 0.1, 0.4, 0, e);
  d.box(0, SEAT_H - 0.16, 0.02, 0.36, 0.06, 0.32, 0, c, K.paint, 0, 't');
  const back = new THREE.BoxGeometry(0.44, 0.54, 0.07).rotateX(-0.17);
  d.add(back, new THREE.Matrix4().makeTranslation(0, SEAT_H + 0.26, -0.2), e);
  d.add(new THREE.BoxGeometry(0.34, 0.2, 0.05).rotateX(-0.17), new THREE.Matrix4().makeTranslation(0, SEAT_H + 0.36, -0.155), c);
  for (const s of [-1, 1]) {
    d.box(s * 0.235, SEAT_H + 0.14, -0.01, 0.045, 0.045, 0.34, 0, c);
    d.box(s * 0.235, 0, -0.06, 0.035, SEAT_H + 0.14, 0.12, 0, c, K.paint, 0, 'b');
  }
  return d.geometry();
}

/** Somebody sitting: the parts are numbered for light.ts (1 and 2 the arms, 3 the shirt, 4 skin, 5 hair, 6 trousers). */
function personShape(fine: boolean): THREE.BufferGeometry {
  const d = new Draft();
  d.zone = 1;
  const w: Rgb = [1, 1, 1];
  const seg = fine ? 12 : 6;
  const at = (x: number, y: number, z: number, sx = 1, sy = 1, sz = 1): THREE.Matrix4 => new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z);
  const limb = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, part: number): void => {
    const l = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r1, r0, l, fine ? 8 : 4, 1, !fine);
    d.add(g, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).divideScalar(l)), new THREE.Vector3(1, 1, 1)), w, K.paint, part);
  };
  const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
  // the trunk, a little wider at the shoulders
  const trunk = new THREE.LatheGeometry([[0.13, 0], [0.155, 0.12], [0.165, 0.3], [0.185, 0.44], [0.13, 0.53], [0.055, 0.56]].map(([x, y]) => new THREE.Vector2(x, y)), seg);
  d.add(trunk, at(0, SEAT_H + 0.02, -0.05, 1.12, 1, 0.68), w, K.paint, 3);
  d.add(new THREE.CylinderGeometry(0.048, 0.055, 0.1, seg, 1, true), at(0, SEAT_H + 0.6, -0.045), w, K.paint, 4);
  d.add(new THREE.SphereGeometry(0.098, seg, fine ? 9 : 5), at(0, SEAT_H + 0.735, -0.03, 0.9, 1.2, 1.02), w, K.paint, 4);
  d.add(new THREE.SphereGeometry(0.108, seg, fine ? 7 : 4, 0, Math.PI * 2, 0, 1.75), new THREE.Matrix4().makeRotationX(-0.5).setPosition(0, SEAT_H + 0.752, -0.045), w, K.paint, 5);
  for (const s of [-1, 1]) {
    limb(V(s * 0.09, SEAT_H + 0.09, -0.02), V(s * 0.115, SEAT_H + 0.09, 0.36), 0.085, 0.062, 6);
    limb(V(s * 0.115, SEAT_H + 0.09, 0.36), V(s * 0.11, 0.06, 0.32), 0.06, 0.045, 6);
    if (fine) d.box(s * 0.11, 0, 0.37, 0.09, 0.075, 0.24, 0, [0.03, 0.03, 0.03], K.paint, 7, 'b');
    // the arm hangs from the shoulder to a hand on the knee (light.ts lifts it)
    const arm = s < 0 ? 1 : 2;
    limb(V(-s * -0.2, 0.96, -0.04), V(s * 0.225, 0.72, 0.02), 0.047, 0.04, arm);
    limb(V(s * 0.225, 0.72, 0.02), V(s * 0.15, 0.6, 0.24), 0.04, 0.03, arm);
    d.add(new THREE.SphereGeometry(0.043, fine ? 8 : 4, fine ? 6 : 3), at(s * 0.145, 0.59, 0.27), w, K.paint, arm + 0.25);
  }
  if (fine) {
    d.add(new THREE.SphereGeometry(0.02, 6, 5), at(0, SEAT_H + 0.725, 0.072), w, K.paint, 4); // a nose
    for (const s of [-1, 1]) d.add(new THREE.SphereGeometry(0.0125, 6, 5), at(s * 0.034, SEAT_H + 0.75, 0.062), [0.01, 0.01, 0.01], K.paint, 7);
  }
  return d.geometry();
}

interface Wedge {
  mesh: THREE.InstancedMesh;
  fine: THREE.BufferGeometry;
  plain: THREE.BufferGeometry;
  middle: THREE.Vector3;
  reach: number;
}
const WEDGES = 8;

export interface Bowl {
  /** Draws the wedges near the camera (mesh frame) in detail. */
  nearest(cam: THREE.Vector3): void;
  /** Nobody in the seats right behind and beside this one (the camera looks over his shoulder); null puts them back. */
  clear(seat: Seat | null): void;
  seats: number;
  people: number;
}

export function* buildBowl(o: {
  put: (name: string, d: Draft) => void;
  geometry: (g: THREE.BufferGeometry) => THREE.BufferGeometry;
  seatMat: THREE.Material;
  peopleMat: THREE.Material;
  group: THREE.Object3D;
}): Generator<string, Bowl> {
  for (const [i, st] of STANDS.entries()) {
    const d = new Draft();
    d.zone = 1;
    stand(d, st, STANDS[i + 1] ?? null);
    if (!i) {
      floor(d);
      ends(d);
    }
    o.put(`stand ${st.tier}`, d);
    yield `stand ${st.tier}`;
  }
  const shapes = { seat: [seatShape(true), seatShape(false)].map(o.geometry), person: [personShape(true), personShape(false)].map(o.geometry) };
  yield 'shapes';
  const wedges: Wedge[] = [];
  let seats = 0;
  let people = 0;
  const m = new THREE.Matrix4();
  for (const st of STANDS) {
    const at: { seat: THREE.Matrix4[][]; person: THREE.Matrix4[][] } = { seat: Array.from({ length: WEDGES }, () => []), person: Array.from({ length: WEDGES }, () => []) };
    for (let k = 0; k < st.rows; k++) {
      const r = seatR(st, k);
      const y = rowFloor(st, k);
      runsOf(st)[k].forEach(([from, step, n], run) => {
        for (let i = 0; i < n; i++) {
          const phi = from + i * step;
          const w = Math.min(WEDGES - 1, Math.max(0, Math.floor(((phi + SEAT_HALF) / (2 * SEAT_HALF)) * WEDGES)));
          const [t, s] = polar(r, phi);
          m.makeRotationY(Math.PI - phi).setPosition(-t, y, s);
          at.seat[w].push(m.clone());
          if (taken(st.tier, k, run, i)) at.person[w].push(m.clone());
        }
      });
    }
    for (const kind of ['seat', 'person'] as const)
      for (const list of at[kind]) {
        const mesh = new THREE.InstancedMesh(shapes[kind][1], kind === 'seat' ? o.seatMat : o.peopleMat, list.length);
        list.forEach((x, i) => mesh.setMatrixAt(i, x));
        mesh.name = `${kind}s ${st.tier}`;
        mesh.matrixAutoUpdate = false;
        mesh.computeBoundingSphere();
        const ball = mesh.boundingSphere!;
        wedges.push({ mesh, fine: shapes[kind][0], plain: shapes[kind][1], middle: ball.center.clone(), reach: ball.radius });
        o.group.add(mesh);
        if (kind === 'seat') seats += list.length;
        else people += list.length;
      }
    yield `seats ${st.tier}`;
  }
  const p = new THREE.Vector3();
  let gone: Array<{ mesh: THREE.InstancedMesh; i: number; m: THREE.Matrix4 }> = [];
  return {
    seats,
    people,
    clear(seat) {
      for (const g of gone) {
        g.mesh.setMatrixAt(g.i, g.m);
        g.mesh.instanceMatrix.needsUpdate = true;
      }
      gone = [];
      if (!seat) return;
      const [t, s] = polar(seat.r + 1.1, seat.phi);
      for (const w of wedges) {
        if (!w.mesh.name.startsWith('persons') || w.middle.distanceTo(p.set(-t, seat.y, s)) > w.reach + 3) continue;
        for (let i = 0; i < w.mesh.count; i++) {
          w.mesh.getMatrixAt(i, m);
          p.setFromMatrixPosition(m);
          if (Math.hypot(p.x + t, p.z - s) > 1.75 || Math.abs(p.y - seat.y) > 2) continue;
          gone.push({ mesh: w.mesh, i, m: m.clone() });
          w.mesh.setMatrixAt(i, m.makeScale(0, 0, 0));
          w.mesh.instanceMatrix.needsUpdate = true;
        }
      }
    },
    nearest(cam) {
      for (const w of wedges) {
        const g = cam.distanceTo(w.middle) < w.reach * 0.75 + 5 ? w.fine : w.plain;
        if (w.mesh.geometry !== g) w.mesh.geometry = g;
      }
    },
  };
}
