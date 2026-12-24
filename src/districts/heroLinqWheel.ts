// The High Roller: 550 ft (167.6 m) to the top of its highest cabin, 520 ft (158.5 m) across. The axle runs east to west, so the wheel is a full
// circle seen from the Strip: one tube rim on cable spokes, 28 ball cabins outside it, white below and dark glass above, four white legs and a boarding hall underneath.
//
// It turns. The real one takes half an hour for a loop; this one takes under four minutes. The cabins stay level while the rim carries them round, and
// after dark the light on the rim and in the cabins drifts slowly from one colour to the next.
import * as THREE from 'three';
import type { Rideable } from '../rides.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { Merger } from '../world/southKit.ts';
import { viewer } from '../world/builder.ts';
import { BRACE, CABINS, HUB_Y, LEG, RADIUS_M } from './heroLinqFacts.ts';
import { ORIGIN, paint, pic } from './heroLinqKit.ts';
import type { LinqKit } from './heroLinqKit.ts';
import { cabinRoom } from './heroLinqCabin.ts';

const CABIN_R = 3.35;
const RIM_R = 72.5;
const CABIN_AT = RADIUS_M - CABIN_R;
/** Seconds for one turn. */
export const LOOP = 220;
/** Where the lowest cabin's floor passes, and the platforms beside it. */
const DECK = HUB_Y - CABIN_AT - 1.7;

export const wheelTurn = (t: number): number => (t / LOOP) * Math.PI * 2;
/** Cabin `i` at wheel angle `turn`, as (up, along z) from the hub. Angle 0 is the lowest point. */
export const cabinAt = (i: number, turn: number): [number, number] => {
  const a = turn + (i / CABINS) * Math.PI * 2;
  return [-Math.cos(a) * CABIN_AT, Math.sin(a) * CABIN_AT];
};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** (cx, cz) is the wheel's centre, district-local. */
export function buildWheel(q: LinqKit, cx: number, cz: number): void {
  const { b } = q;
  const mat = {
    white: paint(b, { color: 0xeef0f4, emissive: 0x8a96c0, roughness: 0.5, metalness: 0.25 }, 0, 0.28),
    cable: paint(b, { color: 0xc6ced8, roughness: 0.5, metalness: 0.5 }),
    led: paint(b, { color: 0xdde4ff, roughness: 0.5 }, 0.05, 1.7),
    shell: paint(b, { color: 0xe9e8e4, emissive: 0x8a96c0, roughness: 0.35, metalness: 0.15 }, 0, 0.2),
    glass: paint(b, { color: 0x2c4350, roughness: 0.04, metalness: 0.7, transparent: true, opacity: 0.66, depthWrite: false }, 0, 0.1),
    pane: paint(b, { color: 0x2b2f35, roughness: 0.2, metalness: 0.4 }),
    inside: paint(b, { color: 0xd9dde4, emissive: 0xffe6c4, roughness: 0.8 }, 0.05, 0.75),
    wall: paint(b, { color: 0x5e646d, roughness: 0.6, metalness: 0.15 }),
    grey: paint(b, { color: 0x868c95, roughness: 0.7, metalness: 0.1 }),
    clear: paint(b, { color: 0xb9d6e4, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }),
    floor: paint(b, { color: 0x6c7078, roughness: 0.85 }),
  };

  // ---- what turns: rim, light ring, cables, cabin arms
  const turning = new THREE.Group();
  turning.position.set(cx, HUB_Y, cz);
  turning.userData.dynamic = true;
  const mg = new Merger();
  const ring = (r: number, t: number, radial: number, m: THREE.Material, x = 0) => {
    const g = new THREE.TorusGeometry(r, t, radial, 112);
    g.rotateY(Math.PI / 2);
    mg.at(m, g, x, 0, 0, 0, m === mat.white);
  };
  ring(RIM_R, 1.05, 8, mat.white);
  for (const x of [-0.95, 0.95]) ring(RIM_R + 0.55, 0.26, 4, mat.led, x);
  ring(RIM_R - 1.1, 0.2, 4, mat.led);
  const rim = (a: number, r: number, x = 0) => V(x, -Math.cos(a) * r, Math.sin(a) * r);
  // cables alternate between the two ends of the axle, which makes the crossing fan
  for (let i = 0; i < 56; i++) mg.beam(mat.cable, V(i % 2 ? 10 : -10, 0, 0), rim((i / 56) * Math.PI * 2, RIM_R - 1), 0.09, 3);
  for (let i = 0; i < CABINS; i++) {
    const a = (i / CABINS) * Math.PI * 2;
    for (const x of [-1.5, 1.5]) mg.beam(mat.white, rim(a, RIM_R, x * 0.4), rim(a, CABIN_AT - CABIN_R + 0.2, x), 0.32, 6, 0.32, true);
  }
  mg.at(mat.white, new THREE.CylinderGeometry(3.4, 3.4, 3, 20).rotateZ(Math.PI / 2), -9.6, 0, 0);
  mg.at(mat.white, new THREE.CylinderGeometry(3.4, 3.4, 3, 20).rotateZ(Math.PI / 2), 9.6, 0, 0);
  for (const m of mg.flush(b)) turning.add(m);
  b.root.add(turning);

  // ---- the cabins, kept level
  const cab = new Merger();
  // two rings side by side over the top and under the foot, and a thin one between the two rows of glass
  for (const x of [-0.42, 0.42]) cab.at(mat.white, new THREE.TorusGeometry(CABIN_R, 0.13, 4, 22).rotateY(Math.PI / 2), x, 0, 0, 0, true);
  const level = (y: number, t: number) => cab.at(mat.white, new THREE.TorusGeometry(Math.sqrt(CABIN_R * CABIN_R - y * y), t, 4, 22).rotateX(Math.PI / 2), 0, y, 0, 0, true);
  level(1.75, 0.06);
  // a white shell up to a little over the middle, dark wedges of glass low in it, a dark oval and the works of the door at either end
  const EDGE = 0.455 * Math.PI;
  level(CABIN_R * Math.cos(EDGE), 0.07);
  cab.at(mat.shell, new THREE.SphereGeometry(CABIN_R, 20, 8, 0, Math.PI * 2, EDGE, Math.PI - EDGE), 0, 0, 0, 0, true);
  for (const side of [0, Math.PI]) {
    for (const u of [-0.62, -0.3, 0.3, 0.62]) cab.add(new THREE.SphereGeometry(CABIN_R + 0.03, 2, 3, Math.PI / 2 + side + u - 0.12, 0.24, Math.PI * 0.64, Math.PI * 0.16), mat.pane);
    cab.add(new THREE.SphereGeometry(CABIN_R + 0.03, 5, 4, side - 0.4, 0.8, Math.PI * 0.5, Math.PI * 0.22), mat.pane);
  }
  for (const s of [-1, 1]) cab.box(mat.shell, s * (CABIN_R + 0.3), -0.75, 0, 0.9, 1.5, 1.7);
  cab.at(mat.inside, new THREE.CylinderGeometry(2.85, 2.5, 0.22, 16), 0, -1.75, 0);
  cab.at(mat.inside, new THREE.CylinderGeometry(1.5, 1.9, 0.14, 12), 0, 2.75, 0);
  const hoop = new THREE.TorusGeometry(2.1, 0.07, 4, 20);
  hoop.rotateX(Math.PI / 2);
  cab.at(mat.led, hoop, 0, 2.55, 0);
  cab.add(new THREE.SphereGeometry(CABIN_R - 0.02, 18, 6, 0, Math.PI * 2, 0, EDGE), mat.glass);
  const cabins = cab.flush(b).map((m) => {
    m.removeFromParent();
    const o = new THREE.InstancedMesh(b.res.geometry(m.geometry), m.material as THREE.Material, CABINS);
    o.userData.dynamic = true;
    o.castShadow = m.material === mat.white;
    o.boundingSphere = new THREE.Sphere(V(cx, HUB_Y, cz), RADIUS_M + 4);
    if (m.material === mat.glass) o.renderOrder = 2;
    b.root.add(o);
    return o;
  });
  // the cabin he rides in is clear all round while he is in it: he came for the view. The others show only a lit floor and ceiling through their glass
  const room = cabinRoom(q);
  const bubble = new THREE.Mesh(b.res.geometry(new THREE.SphereGeometry(CABIN_R, 18, 12)), mat.clear);
  bubble.userData.dynamic = true;
  bubble.visible = false;
  bubble.renderOrder = 2;
  b.root.add(bubble);
  const walls = new Set<THREE.Material>([mat.shell, mat.glass, mat.pane, mat.inside]);
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  let riding = (): number => -1;
  const m4 = new THREE.Matrix4();
  let turn = 0;
  const place = () => {
    turning.rotation.x = -turn;
    const his = riding();
    bubble.visible = room.visible = his >= 0;
    for (let i = 0; i < CABINS; i++) {
      const [y, z] = cabinAt(i, turn);
      m4.makeTranslation(cx, HUB_Y + y, cz + z);
      if (i === his) {
        bubble.position.set(cx, HUB_Y + y, cz + z);
        room.position.copy(bubble.position);
      }
      for (const o of cabins) o.setMatrixAt(i, i === his && walls.has(o.material as THREE.Material) ? none : m4);
    }
    for (const o of cabins) o.instanceMatrix.needsUpdate = true;
  };
  place();
  b.every((_dt, t) => {
    turn = wheelTurn(t);
    place();
    const hue = (0.6 + t / 95) % 1;
    // beside the rim (in a cabin) its light is turned down, or it would drown the city he came up to see
    const { x, y, z } = viewer.cam;
    const off = Math.hypot(Math.hypot(y - HUB_Y, z - ORIGIN.z - cz) - RIM_R, x - ORIGIN.x - cx);
    const near = Math.min(1, Math.max(0.12, (off - 6) / 90));
    mat.led.emissive.setHSL(hue, 0.95, 0.55).multiplyScalar(near);
    mat.glass.emissive.setHSL(hue, 0.8, 0.5).multiplyScalar(near);
    mat.white.emissive.setHSL(hue, 0.45, 0.6);
    mat.shell.emissive.copy(mat.white.emissive);
  });

  // ---- what stands still: the axle, the legs, the hall with its two platforms
  const c = new Merger();
  c.at(mat.white, new THREE.CylinderGeometry(2.3, 2.3, 26, 18).rotateZ(Math.PI / 2), cx, HUB_Y, cz, 0, true);
  for (const x of [-LEG.hub, LEG.hub]) c.at(mat.white, new THREE.CylinderGeometry(4.3, 4.3, 1.6, 22).rotateZ(Math.PI / 2), cx + x, HUB_Y, cz, 0, true);
  const foot = (x: number, z: number) => {
    c.at(mat.floor, new THREE.CylinderGeometry(3.1, 3.4, 1.1, 16), x, 0.55, z);
    b.collider(x - 2.6, x + 2.6, z - 2.6, z + 2.6, 0, 12, true);
  };
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      c.beam(mat.white, V(cx + sx * LEG.x, 0, cz + sz * LEG.z), V(cx + sx * LEG.hub, HUB_Y - 1, cz), 1.9, 12, 1.25, true);
      foot(cx + sx * LEG.x, cz + sz * LEG.z);
    }
  }
  // the brace, from the top of the east pair
  c.beam(mat.white, V(cx + BRACE.x, 0, cz), V(cx + LEG.hub, BRACE.y, cz), 1.6, 12, 1.2, true);
  foot(cx + BRACE.x, cz);
  const box = (m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, cast = false) => c.box(m, cx + (x0 + x1) / 2, (y0 + y1) / 2, cz + (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, 0, cast);
  // the hall, as the real one is: dark grey steel, storey over storey with a ledge between, its roof low enough for the cabins to pass
  box(mat.wall, -10, 10, 0, 7.6, -17, 17, true);
  box(mat.grey, -11, 11, 7.6, 8.3, -18, 18, true);
  for (const [y, out] of [[2.7, 0.9], [5.2, 0.6]]) box(mat.grey, -10 - out, 10 + out, y, y + 0.28, -17 - out, 17 + out, true);
  for (let z = -17; z <= 17.1; z += 4.25) for (const s of [-1, 1]) box(mat.grey, s * 10.08 - 0.14, s * 10.08 + 0.14, 0, 7.6, z - 0.14, z + 0.14);
  for (let x = -10; x <= 10.1; x += 5) for (const s of [-1, 1]) box(mat.grey, x - 0.14, x + 0.14, 0, 7.6, s * 17.08 - 0.14, s * 17.08 + 0.14);
  for (const y of [3.6, 4.1, 4.6, 6.1, 6.6, 7.1]) for (const s of [-1, 1]) box(mat.grey, s * 10.03 - 0.05, s * 10.03 + 0.05, y, y + 0.16, -17, 17);
  b.collider(cx - 10, cx + 10, cz - 17, cz + 17, 0, 8.3, true);
  // a platform on either side of the passing cabins, with a glass rail and a canopy, and tall walls at their ends that the wheel runs down between
  for (const s of [-1, 1]) {
    const [n, f] = [s * 3.9, s * 10];
    const [x0, x1] = [Math.min(n, f), Math.max(n, f)];
    box(mat.floor, x0, x1, 8.3, DECK, -12, 12, true);
    b.collider(cx + x0, cx + x1, cz - 12, cz + 12, 0, DECK, true);
    box(mat.led, n - 0.06, n + 0.06, DECK - 0.12, DECK, -12, 12);
    box(mat.clear, f - 0.04, f + 0.04, DECK, DECK + 1.15, -12, 12);
    for (const e of [-12, 12]) box(mat.clear, x0, x1, DECK, DECK + 1.15, e - 0.04, e + 0.04);
    for (const e of [-12.4, 12.4]) box(mat.wall, Math.min(s * 4.2, s * 10), Math.max(s * 4.2, s * 10), 8.3, DECK + 7.2, e - 0.4, e + 0.4, true);
    box(mat.grey, Math.min(s * 4.4, s * 10.6), Math.max(s * 4.4, s * 10.6), DECK + 4.6, DECK + 4.95, -12, 12, true);
    for (const e of [-11, 0, 11]) box(mat.grey, s * 9.6 - 0.16, s * 9.6 + 0.16, DECK, DECK + 4.6, e - 0.16, e + 0.16);
    box(mat.led, s * 10.6 - 0.05, s * 10.6 + 0.05, DECK + 4.55, DECK + 4.68, -12, 12);
  }
  // the glass lift from the door up to the platform, the porch over the door
  box(mat.clear, -13.4, -10, 0, DECK + 4.4, -1.9, 1.9);
  for (const z of [-1.9, 1.9]) box(mat.white, -13.5, -13.3, 0, DECK + 4.4, z - 0.1, z + 0.1, true);
  box(mat.grey, -13.6, -10, DECK + 4.3, DECK + 4.6, -2.1, 2.1, true);
  box(mat.grey, -16.6, -10, 4.2, 4.6, -7, 7, true);
  box(mat.led, -16.66, -16.56, 4.24, 4.36, -7, 7);
  for (const z of [-6.6, 6.6]) box(mat.white, -16.3, -16, 0, 4.2, z - 0.15, z + 0.15, true);
  b.collider(cx - 13.4, cx - 10, cz - 1.9, cz + 1.9, 0, DECK + 4.4, true);
  c.flush(b);
  pic(q, q.mat.signs, q.art.spot.highroller, cx - 16.64, 5.9, cz, 9.6, 2.1, -Math.PI / 2);
  q.k.box(q.mat.plain, 0x1a1030, cx - 16.5, 5.9, cz, 0.22, 2.3, 9.8);
  b.light(0xbfe0ff, 40, 34, cx - 15, 6, cz, 0);
  riding = board(b, cx, cz, () => turn);
}

/** [G] at the door: up in the glass lift, into the next cabin that comes by, once round, and down to the door again. */
function board(b: DistrictBuilder, cx: number, cz: number, turn: () => number): () => number {
  const LIFT = 4;
  const STEP = 1.6;
  let on = false;
  let clock = 0;
  let cabin = -1;
  let from = 0;
  let done = -1;
  const inside = (out: THREE.Vector3) => {
    const [y, z] = cabinAt(cabin, turn());
    return out.set(cx - 1.4, HUB_Y + y - 1.62, cz + z);
  };
  const ease = (k: number) => k * k * (3 - 2 * k);
  const tmp = new THREE.Vector3();
  /** k 0 at the door, 1 on the platform. */
  const lift = (k: number, out: THREE.Vector3) => out.set(cx - 11.6 + 5.6 * ease(Math.max(0, k * 2 - 1)), 0.1 + (DECK - 0.1) * ease(Math.min(1, k * 1.6)), cz);
  const seat = (out: THREE.Vector3): THREE.Vector3 => {
    if (cabin < 0) lift(clock / LIFT, out);
    else if (done >= 0) {
      const k = (clock - done) / STEP;
      if (k < 1) out.lerpVectors(inside(tmp), lift(1, out).clone(), ease(k));
      else lift(Math.max(0, 1 - (clock - done - STEP) / LIFT), out);
    } else {
      inside(out);
      const k = (clock - LIFT) / STEP;
      if (k < 1) out.lerpVectors(lift(1, tmp).clone(), out.clone(), ease(k));
    }
    return b.toWorld(out.x, out.y, out.z, out);
  };
  const ride: Rideable = {
    id: 'high-roller-real',
    kind: 'highroller',
    label: 'High Roller',
    boardRadius: 3.4,
    boardPoint: (out) => b.toWorld(cx - 14.8, 0, cz, out),
    seat,
    yaw: () => -Math.PI / 2,
    exitPoint: (out) => b.toWorld(cx - 15, 0.05, cz, out),
    canBoard: () => ({ ok: true }),
    onBoard: () => {
      on = true;
      clock = 0;
      cabin = -1;
      done = -1;
    },
    onExit: () => {
      on = false;
    },
    wantsExit: () => done >= 0 && clock - done > STEP + LIFT,
    boardPrompt: 'Press [G] to ride the High Roller (one full loop)',
    ridingPrompt: 'High Roller: 550 ft over the Strip. [G] gets off at the station.',
  };
  b.rideables.push(ride);
  b.every((dt) => {
    if (!on) return;
    clock += dt;
    if (cabin < 0 && clock >= LIFT) {
      // the cabin that is just coming to the platform
      clock = LIFT;
      const step = (Math.PI * 2) / CABINS;
      cabin = ((Math.round(-(turn() + 0.02) / step) % CABINS) + CABINS) % CABINS;
      from = turn();
    }
    if (cabin >= 0 && done < 0 && turn() - from >= Math.PI * 2) done = clock;
  });
  return () => (on && done < 0 ? cabin : -1);
}
