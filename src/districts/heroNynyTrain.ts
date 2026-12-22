// The Big Apple Coaster's two trains of yellow cabs, one lap about every minute, and the ride itself: [G] on the platform (insideNynyStation.ts) while a train
// stands there.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Rideable, RideView } from '../rides.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { NYNY_BOARD } from './heroNynyBoard.ts';
import type { RideLine } from './heroNynyRide.ts';

const CARS = 5;
const TRAINS = 3;
/** Metres from one car's middle to the next. */
const GAP = 2.75;
/** Seconds a train stands in the station. */
const DWELL = 9;

type Paint = readonly [geo: THREE.BufferGeometry, color: number];

const box = (w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

function painted(parts: readonly Paint[]): THREE.BufferGeometry {
  const c = new THREE.Color();
  const geos = parts.map(([g, color]) => {
    const flat = g.index ? g.toNonIndexed() : g;
    flat.deleteAttribute('uv');
    const n = flat.getAttribute('position').count;
    const colors = new Float32Array(n * 3);
    c.setHex(color);
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return flat;
  });
  return mergeGeometries(geos, false)!;
}

/** One cab, its front at +z, its wheels on the rails at y 0. */
function cab(): THREE.BufferGeometry {
  const [yellow, black, seat, chrome] = [0xf4c21b, 0x15161a, 0x6a1018, 0xd8dce4];
  const p: Paint[] = [
    [box(1.4, 0.22, 2.2, 0, 0.2, 0), black],
    [box(1.7, 0.55, 2.4, 0, 0.6, 0), yellow],
    [box(1.7, 0.3, 0.3, 0, 1.0, -1.05), yellow],
    [box(1.7, 0.35, 0.55, 0, 0.98, 1.0), yellow],
    [box(1.76, 0.16, 0.14, 0, 0.42, 1.22), chrome],
    [box(0.9, 0.22, 0.06, 0, 0.72, 1.2), black],
  ];
  // the checker band down both sides
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) p.push([box(0.03, 0.12, 0.2, s * 0.86, 0.76 + (i % 2) * 0.12, -1.1 + i * 0.2), black]);
  for (const x of [-0.62, 0.62]) for (const z of [-0.8, 0.8]) p.push([new THREE.CylinderGeometry(0.16, 0.16, 0.14, 8).rotateZ(Math.PI / 2).translate(x, 0.12, z), black]);
  for (const z of [-0.5, 0.4]) {
    p.push([box(1.4, 0.2, 0.5, 0, 0.93, z), seat], [box(1.4, 0.55, 0.12, 0, 1.2, z - 0.3), seat], [box(1.2, 0.06, 0.06, 0, 1.28, z + 0.27), chrome]);
  }
  return painted(p);
}

/** Two people in a cab's back seats: a shirt, a head, hair and two arms up. */
function riders(): THREE.BufferGeometry {
  const p: Paint[] = [];
  for (const [x, shirt, skin, hair] of [[-0.36, 0x2e8bd0, 0xd9a07a, 0x2a1a10], [0.36, 0xe0455a, 0x8a5a3c, 0x120c0a]] as const) {
    p.push([new THREE.CapsuleGeometry(0.17, 0.3, 3, 8).translate(x, 1.3, -0.5), shirt], [new THREE.SphereGeometry(0.13, 10, 8).translate(x, 1.72, -0.5), skin], [new THREE.SphereGeometry(0.138, 10, 6, 0, Math.PI * 2, 0, 1.5).translate(x, 1.74, -0.52), hair]);
    for (const s of [-1, 1]) p.push([new THREE.CylinderGeometry(0.045, 0.05, 0.55, 6).rotateZ(-s * 0.35).translate(x + s * 0.2, 1.72, -0.42), skin]);
  }
  return painted(p);
}

export function buildTrains(b: DistrictBuilder, line: RideLine): void {
  const { n, ds, length, pos, fwd, up, left, stop, time, top, tunnel } = line;
  const lap = time[n];
  const cycle = lap + DWELL;
  const total = CARS * TRAINS;
  const paint = b.res.material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.15 }));
  const lamp = b.nightGlow(b.res.material(new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe9a8, emissiveIntensity: 0.3 })), 0.3, 1.6);
  const lampGeo = mergeGeometries([box(0.7, 0.22, 0.24, 0, 1.28, 0.95), box(0.2, 0.18, 0.05, -0.62, 0.72, 1.21), box(0.2, 0.18, 0.05, 0.62, 0.72, 1.21)], false)!;
  const parts = [
    new THREE.InstancedMesh(b.res.geometry(cab()), paint, total),
    new THREE.InstancedMesh(b.res.geometry(lampGeo), lamp, total),
    new THREE.InstancedMesh(b.res.geometry(riders()), paint, total),
  ];
  for (const m of parts) {
    m.userData.dynamic = true;
    m.frustumCulled = false; // (they run all round the block)
    m.castShadow = m === parts[0];
    b.root.add(m);
  }

  const [P, F, U, L] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  /** The line `s` metres past the stop, into P, F, U and L. */
  const frame = (s: number): void => {
    const f = ((((s % length) + length) % length) / length) * n;
    const i0 = (Math.floor(f) + stop) % n;
    const i1 = (i0 + 1) % n;
    const k = f - Math.floor(f);
    P.lerpVectors(pos[i0], pos[i1], k);
    F.lerpVectors(fwd[i0], fwd[i1], k).normalize();
    L.lerpVectors(left[i0], left[i1], k);
    U.lerpVectors(up[i0], up[i1], k);
    L.crossVectors(U, F).normalize();
    U.crossVectors(F, L).normalize();
  };
  /** How far a train is that left the station `t` seconds ago. */
  const gone = (t: number): number => {
    if (t <= 0) return 0;
    if (t >= lap) return length;
    let [lo, hi] = [0, n];
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (time[mid] <= t) lo = mid;
      else hi = mid;
    }
    return (lo + (t - time[lo]) / (time[hi] - time[lo])) * ds;
  };

  let clock = 0;
  /** Seconds into its round: standing in the station up to DWELL, then on the track. */
  const phase = (k: number): number => (clock + (k * cycle) / TRAINS) % cycle;
  const heads = Array.from({ length: TRAINS }, () => ({ p: new THREE.Vector3(), f: new THREE.Vector3(0, 0, -1), u: new THREE.Vector3(0, 1, 0), s: 0 }));
  const m4 = new THREE.Matrix4();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  let mine = -1; // the train Lou is on
  let left0 = false; // it has left the station with him
  const place = (): void => {
    for (let k = 0; k < TRAINS; k++) {
      const s = gone(phase(k) - DWELL);
      heads[k].s = s;
      for (let c = 0; c < CARS; c++) {
        frame(s - c * GAP);
        m4.makeBasis(L, U, F).setPosition(P.x + U.x * 0.12, P.y + U.y * 0.12, P.z + U.z * 0.12);
        parts[0].setMatrixAt(k * CARS + c, m4);
        parts[1].setMatrixAt(k * CARS + c, m4);
        parts[2].setMatrixAt(k * CARS + c, c === 0 || (c + k) % 3 === 2 ? hidden : m4); // the first cab is kept for him
        if (c === 0) {
          heads[k].p.copy(P);
          heads[k].f.copy(F);
          heads[k].u.copy(U);
        }
      }
    }
    for (const m of parts) m.instanceMatrix.needsUpdate = true;
  };
  place();
  b.every((dt) => {
    clock = (clock + dt) % cycle;
    if (mine >= 0 && phase(mine) > DWELL) left0 = true;
    place();
  });

  const waiting = (): number => heads.findIndex((_, k) => phase(k) < DWELL - 0.2);
  const next = (): number => Math.ceil(Math.min(...heads.map((_, k) => cycle - phase(k))));
  const me = (): (typeof heads)[number] => heads[Math.max(0, mine)];
  const aim = new THREE.Vector3();
  const view: RideView = { yaw: 0, pitch: 0.3, dist: 6, rigid: true, free: true };
  const r: Rideable = {
    id: 'big-apple-coaster-real',
    kind: 'coaster',
    label: 'The Big Apple Coaster',
    boardRadius: 4.5,
    boardPoint: (out) => out.set(...NYNY_BOARD.at),
    seat: (out) => out.copy(me().p).addScaledVector(me().u, 0.95).addScaledVector(me().f, 0.3),
    yaw: () => Math.atan2(me().f.x, me().f.z),
    exitPoint: (out) => out.set(...NYNY_BOARD.at),
    canBoard: () => (waiting() >= 0 ? { ok: true } : { ok: false, reason: `The cabs are out on the track. The next train is in the station in ${next()} seconds` }),
    canExit: () => (left0 ? { ok: false, reason: 'The lap bar is down. It opens again in the station.' } : { ok: true }),
    onBoard: () => {
      mine = Math.max(0, waiting());
      left0 = false;
    },
    onExit: () => {
      mine = -1;
      left0 = false;
    },
    wantsExit: () => left0 && phase(mine) < DWELL,
    exitMessage: () => 'Back in the station. He kept the cigarette.',
    boardPrompt: 'Press [G] to ride the Big Apple Coaster (one lap in a yellow cab)',
    ridingPrompt: 'BIG APPLE COASTER: hang on to that cigarette!',
    status: () => {
      const { s, u } = me();
      const k = s / ds;
      if (!left0) return 'Lap bars down, departing shortly';
      if (k < top) return `Clack-clack-clack, up the lift hill: ${Math.round((me().p.y - pos[stop].y + 10) * 3.281)} ft`;
      if (u.y < 0) return 'UPSIDE DOWN!';
      const i = Math.min(n - 1, Math.floor(k));
      return `${Math.round((ds / (time[i + 1] - time[i])) * 2.237)} mph past the Manhattan skyline`;
    },
    // behind him, along the way the track goes on the whole: in the loop the cab turns over, the picture does not
    view: () => {
      const i = (Math.round(me().s / ds) + stop) % n;
      aim.set(0, 0, 0);
      for (let k = -30; k <= 30; k += 3) aim.add(fwd[(i + k + n) % n]);
      aim.normalize();
      view.yaw = Math.atan2(-aim.x, -aim.z);
      view.pitch = Math.asin(THREE.MathUtils.clamp(-aim.y, -0.8, 0.9)) + 0.28;
      // in the tunnel the picture is taken from close behind, under its ceiling
      const in0 = THREE.MathUtils.clamp((me().s - (tunnel - 6) * ds) / 6, 0, 1);
      view.dist = 6 - 2.4 * in0;
      return view;
    },
  };
  b.rideables.push(r);
}
