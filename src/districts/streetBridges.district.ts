// What moves on the footbridges (stripBridges.ts): the escalators' treads and the lifts' cabs, and riding both. A district for each corner, loaded only
// near it; the bridges themselves, with the steps Lou walks on, stand in the road tiles. Two draw calls a corner, and the treads only run close by.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Rideable } from '../rides.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import type { DistrictRegistry } from '../streaming/registry.ts';
import { viewer } from '../world/builder';
import { placedFrame, withMovedFrame } from '../world/movedFrame.ts';
import { dropUsable, looksUsable } from '../world/usable';
import { bridgeId, BRIDGE_SETS, DECK_TOP, escalatorWays, liftDoors, onDeck } from './stripBridges.ts';
import type { BridgeSet, Flight } from './stripBridges.ts';

const NEAR = { loadM: 60, keepM: 90 };
/** The treads run while the camera is this close to a flight. */
const RUNS_M = 40;
/** Metres a second, over the ground, and up the shaft. */
const STAIR_SPEED = 0.9;
const LIFT_SPEED = 2.2;
const TREAD = 0.4;
const CAB = 1.9;
const TALL = 2.3;
/** The cab's floor at the street. */
const STREET = 0.08;

const idOf = bridgeId;

function treads(b: DistrictBuilder, lines: { f: Flight; up: boolean }[]): void {
  if (!lines.length) return;
  const counts = lines.map(({ f }) => Math.round(Math.hypot(f.to[0] - f.from[0], f.to[1] - f.from[1]) / TREAD));
  const steel = b.res.material(new THREE.MeshStandardMaterial({ color: 0x6d7178, roughness: 0.5, metalness: 0.5 }));
  const m = new THREE.InstancedMesh(b.res.geometry(new THREE.BoxGeometry(1, 0.16, TREAD)), steel, counts.reduce((a, n) => a + n, 0));
  m.userData.dynamic = true;
  m.receiveShadow = true;
  m.frustumCulled = false;
  const at = new THREE.Matrix4();
  const spin = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const size = new THREE.Vector3(1, 1, 1);
  /** Puts the treads where they are at `t` seconds; true if any line was close enough to matter. */
  const place = (t: number, all: boolean): boolean => {
    let n = 0;
    let any = false;
    lines.forEach(({ f, up: rises }, i) => {
      const count = counts[i];
      const mx = (f.from[0] + f.to[0]) / 2 - viewer.cam.x;
      const mz = (f.from[1] + f.to[1]) / 2 - viewer.cam.z;
      if (!all && mx * mx + mz * mz > RUNS_M * RUNS_M) {
        n += count;
        return;
      }
      any = true;
      const [dx, dz] = [f.to[0] - f.from[0], f.to[1] - f.from[1]];
      spin.setFromAxisAngle(up, Math.atan2(dx, dz));
      size.x = f.width - 0.5;
      for (let k = 0; k < count; k++) {
        const go = ((k + (t * STAIR_SPEED) / TREAD) % count) / count;
        const s = rises ? go : 1 - go;
        // the first and the last steps lie flat, as on a real one
        const y = Math.max(0.03, Math.min(DECK_TOP - 0.02, s * DECK_TOP + 0.04)) - 0.07;
        m.setMatrixAt(n++, at.compose(pos.set(f.from[0] + dx * s - b.frame.x, y, f.from[1] + dz * s - b.frame.z), spin, size));
      }
    });
    return any;
  };
  place(0, true);
  b.root.add(m);
  b.every((_dt, t) => {
    if (place(t, false)) m.instanceMatrix.needsUpdate = true;
  });
}

/** [G] at the end a flight starts from: he stands still on a step and it takes him to the other end. Walking it works as well. */
function escalator(b: DistrictBuilder, set: BridgeSet, f: Flight, i: number, up: boolean): void {
  const run = Math.hypot(f.to[0] - f.from[0], f.to[1] - f.from[1]);
  const [ux, uz] = [(f.to[0] - f.from[0]) / run, (f.to[1] - f.from[1]) / run];
  let s = 0;
  let going = false;
  /** The point `m` metres past the foot (less than 0: in front of it) along the flight. */
  const at = (m: number, y: number, out: THREE.Vector3) => out.set(f.from[0] + ux * m, y, f.from[1] + uz * m);
  const [hx, hz] = onDeck(set, f.to[0] + ux * 1.4, f.to[1] + uz * 1.4).stand; // where he stands at the head
  const slope = (k: number, lift: number, out: THREE.Vector3) => at(run * k, DECK_TOP * k + lift, out);
  b.every((dt) => {
    if (going) s = Math.min(1, s + (dt * STAIR_SPEED) / run);
  });
  const r: Rideable = {
    id: `${idOf(set)}-escalator-${i}`,
    kind: 'elevator',
    label: `${set.name} Bridge Escalator`,
    boardRadius: 1.6,
    boardPoint: (out) => (up ? at(-0.8, 0, out) : out.set(hx, DECK_TOP, hz)),
    seat: (out) => slope(up ? s : 1 - s, 0.14, out),
    yaw: () => (up ? Math.atan2(ux, uz) : Math.atan2(-ux, -uz)),
    exitPoint: (out) => (s < 0.98 ? slope(up ? s : 1 - s, 0.4, out) : up ? out.set(hx, DECK_TOP + 0.05, hz) : at(-1.4, 0.1, out)),
    canBoard: () => ({ ok: true }),
    onBoard: () => {
      going = true;
      s = 0;
    },
    onExit: () => {
      going = false;
      s = 0;
    },
    wantsExit: () => going && s >= 1,
    boardPrompt: `Press [G] to ride the escalator ${up ? 'up to the bridge' : 'down to the street'}`,
    ridingPrompt: `Going ${up ? 'up to the bridge' : 'down to the street'}. [G] steps off.`,
    exitMessage: () => (s < 1 ? undefined : up ? 'Up on the bridge.' : 'Down on the street.'),
  };
  b.rideables.push(r);
  const [foot, head] = [at(-0.8, 0, new THREE.Vector3()), new THREE.Vector3(hx, 0, hz)];
  const [a, z] = up ? [foot, head] : [head, foot];
  looksUsable('escalator', a.x, a.z, { to: [z.x, z.z], y: up ? 0 : DECK_TOP, toY: up ? DECK_TOP : 0 });
}

function cabFrame(): THREE.BufferGeometry {
  const p: THREE.BufferGeometry[] = [];
  const add = (w: number, h: number, d: number, x: number, y: number, z: number) => p.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  add(CAB, 0.12, CAB, 0, -0.06, 0);
  add(CAB, 0.12, CAB, 0, TALL, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) add(0.07, TALL, 0.07, x * (CAB / 2 - 0.04), TALL / 2, z * (CAB / 2 - 0.04));
  return mergeGeometries(p, false)!;
}

function lifts(b: DistrictBuilder, set: BridgeSet): void {
  if (!set.lifts.length) return;
  const frame = b.res.material(new THREE.MeshStandardMaterial({ color: 0xc4c9ce, roughness: 0.35, metalness: 0.7, emissive: 0xfff0d2, emissiveIntensity: 0.12 }));
  const cabs = new THREE.InstancedMesh(b.res.geometry(cabFrame()), frame, set.lifts.length);
  cabs.userData.dynamic = true;
  cabs.frustumCulled = false;
  b.root.add(cabs);
  const m4 = new THREE.Matrix4();
  set.lifts.forEach((l, i) => {
    const [x, z] = l;
    const { street, deck } = liftDoors(set, l);
    let y = STREET; // the cab's floor
    let to = STREET;
    let mine = false;
    const place = () => {
      cabs.setMatrixAt(i, m4.makeTranslation(x - b.frame.x, y, z - b.frame.z));
      cabs.instanceMatrix.needsUpdate = true;
    };
    place();
    b.every((dt) => {
      if (y === to) return;
      const d = dt * LIFT_SPEED;
      y = Math.abs(to - y) <= d ? to : y + Math.sign(to - y) * d;
      place();
    });
    const outAt = (top: boolean, out: THREE.Vector3) => (top ? out.set(deck[0], DECK_TOP + 0.05, deck[1]) : out.set(street[0], 0.1, street[1]));
    for (const up of [true, false]) {
      const [here, there] = up ? [STREET, DECK_TOP] : [DECK_TOP, STREET];
      b.rideables.push({
        id: `${idOf(set)}-lift-${i}-${up ? 'up' : 'down'}`,
        kind: 'elevator',
        label: `${set.name} Bridge Lift`,
        boardRadius: 1.9,
        boardPoint: (out) => (up ? out.set(street[0], 0, street[1]) : out.set(deck[0], DECK_TOP, deck[1])),
        seat: (out) => out.set(x, y + 0.03, z),
        yaw: () => (up ? Math.atan2(deck[0] - x, deck[1] - z) : Math.atan2(street[0] - x, street[1] - z)),
        exitPoint: (out) => outAt(y > DECK_TOP / 2, out),
        canBoard: () => {
          if (y === here) return { ok: true };
          to = here; // he called it
          return { ok: false, reason: `The lift is on its way ${up ? 'down' : 'up'} to you.` };
        },
        canExit: () => (y === to ? { ok: true } : { ok: false, reason: 'Wait for the lift to stop.' }),
        onBoard: () => {
          mine = true;
          to = there;
        },
        onExit: () => {
          mine = false;
        },
        wantsExit: () => mine && y === there,
        boardPrompt: `Press [G] to take the lift ${up ? 'up to the bridge' : 'down to the street'}`,
        ridingPrompt: `Going ${up ? 'up to the bridge' : 'down to the street'}`,
      });
    }
    looksUsable('escalator', street[0], street[1], { to: [deck[0], deck[1]], y: 0, toY: DECK_TOP });
  });
}

function* build(b: DistrictBuilder, set: BridgeSet): Generator<string, void, void> {
  const ways = escalatorWays(set);
  const lines = set.flights.flatMap((f, i) => (ways[i] ? [{ f, up: ways[i] === 'up', i }] : []));
  const owner = {};
  b.res.onDispose(() => dropUsable(owner));
  withMovedFrame(placedFrame(owner), () => {
    for (const { f, up, i } of lines) escalator(b, set, f, i, up);
    lifts(b, set);
  });
  treads(b, lines);
  yield 'bridge lifts and escalators';
}

export function register(registry: DistrictRegistry<DistrictBuilder>): string[] {
  const ids: string[] = [];
  for (const set of BRIDGE_SETS) {
    if (!set.lifts.length && !set.flights.some((f) => f.kind === 'escalator')) continue;
    const id = idOf(set);
    ids.push(id);
    if (registry.has(id)) continue;
    const [minX, maxX, minZ, maxZ] = set.zone;
    const origin = { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 };
    registry.add({ id, bounds: { minX, maxX, minZ, maxZ }, origin, near: NEAR, estimate: { vertices: 1500, geometryMB: 0.1, canvasMB: 0 }, build: (b) => build(b, set) });
  }
  return ids;
}
