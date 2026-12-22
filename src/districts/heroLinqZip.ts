// Fly LINQ: the landing by the High Roller, the riders on the wires, and the ride itself. The tower at the Strip end is in heroLinqFront.ts.
import * as THREE from 'three';
import type { Rideable } from '../rides.ts';
import { finish, X, Z } from './heroLinqKit.ts';
import type { LinqKit } from './heroLinqKit.ts';
import { FLY } from './heroLinqPlan.ts';

const zMid = (FLY.z0 + FLY.z1) / 2;
/** How far under its wire a rider hangs. */
const HANG = 1.15;

/** A point of wire `i`, t 0 at the tower and 1 at the landing; district-local. */
export function wireAt(i: number, t: number, out = new THREE.Vector3()): THREE.Vector3 {
  const off = (i - (FLY.lines - 1) / 2) * 1.05;
  const [y0, y1] = [FLY.deck + 3.2, FLY.land.y + 3.2];
  return out.set(X(FLY.x1 + (FLY.land.x - FLY.x1) * t), y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 3.4, Z(zMid + (FLY.land.z - zMid) * t + off));
}

export function buildZip(q: LinqKit): void {
  const { b, k, mat } = q;
  const steel = 0xe6e8ec;
  const { x, z, y } = FLY.land;
  // the landing: an open white tower with a deck, a net at the back of it, and a flat roof over the wires' ends
  const [x0, x1, z0, z1] = [X(x - 1.5), X(x + 6), Z(z - 6.6), Z(z + 6.6)];
  const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  for (const px of [x0, x1]) {
    for (const pz of [z0, mz, z1]) {
      k.box(mat.violet, steel, px, (y + 5) / 2, pz, 0.4, y + 5, 0.4);
      k.box(mat.stone, 0x9a9da2, px, 0.3, pz, 0.9, 0.6, 0.9);
      b.collider(px - 0.45, px + 0.45, pz - 0.45, pz + 0.45, 0, y, true);
    }
  }
  k.box(mat.plain, 0x8e949c, mx, y - 0.1, mz, x1 - x0 + 0.8, 0.2, z1 - z0 + 0.8);
  // (none across the front, where the High Roller's sign is to be read)
  for (const h of [4.2, 8.3, y - 0.3, y + 4.9]) {
    if (h > 9) for (const pz of [z0, z1]) k.box(mat.violet, steel, mx, h, pz, x1 - x0, 0.26, 0.26);
    // the lower ones stop at the High Roller's brick front, which the landing's south half stands over
    const south = h < 9 ? Z(-309.2) : z1;
    for (const px of [x0, x1]) k.box(mat.violet, steel, px, h, (z0 + south) / 2, 0.26, 0.26, south - z0);
  }
  k.box(mat.plain, 0xd8dce2, mx, y + 5.1, mz, x1 - x0 + 2, 0.2, z1 - z0 + 1.4);
  for (const h of [0.55, 1.1]) {
    k.box(mat.violet, steel, x1, y + h, mz, 0.07, 0.07, z1 - z0);
    for (const pz of [z0, z1]) k.box(mat.violet, steel, mx, y + h, pz, x1 - x0, 0.07, 0.07);
  }
  for (let i = 0; i < FLY.lines; i++) k.box(mat.metal, 0x2f7fd0, x1 - 0.5, y + 1.4, mz + (i - 4.5) * 1.05, 0.1, 2.4, 0.7); // the padded stops
  for (const pz of [z0, z1]) k.box(mat.glow, 0x9a5cff, mx, y - 0.35, pz + Math.sign(pz - mz) * 0.2, x1 - x0, 0.1, 0.06);
  finish(q);

  // other riders: some lying flat, all in their own shirt, on the wires Lou does not take
  const shirts = [0xff5a7a, 0x2ec4ff, 0xffc83d, 0x4de088, 0xb48cff];
  const wires = [0, 2, 3, 6, 8];
  const body = new THREE.CapsuleGeometry(0.22, 0.75, 3, 7);
  body.rotateZ(Math.PI / 2);
  const riders = new THREE.InstancedMesh(b.res.geometry(body), b.res.material(new THREE.MeshStandardMaterial({ roughness: 0.75 })), wires.length);
  riders.userData.dynamic = true;
  riders.frustumCulled = false;
  const color = new THREE.Color();
  wires.forEach((_w, n) => riders.setColorAt(n, color.setHex(shirts[n])));
  const m4 = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const place = (time: number) => {
    wires.forEach((w, n) => {
      const s = ((time / 21 + n * 0.37) % 2.6) + 0; // on the wire, then a wait at the top
      if (s < 1) m4.makeTranslation(...wireAt(w, s, p).toArray());
      else m4.makeScale(0, 0, 0);
      m4.elements[13] -= s < 1 ? HANG : 0;
      riders.setMatrixAt(n, m4);
    });
    riders.instanceMatrix.needsUpdate = true;
  };
  place(0);
  b.root.add(riders);
  b.every((_dt, t) => place(t));
  ride(q);
}

/** [G] at the foot of the tower: up to the deck, down the wire, and out at the foot of the landing. */
function ride(q: LinqKit): void {
  const { b } = q;
  const [UP, RUN, DOWN, WIRE] = [5, 20, 3, 4];
  const foot = { x: X((FLY.x0 + FLY.x1) / 2 + 7), z: Z(FLY.z1) + 2.6 };
  const out0 = { x: X(FLY.land.x + 6), z: Z(FLY.land.z - 8.4) }; // (the row of shops reaches under the landing's south half)
  let on = false;
  let clock = 0;
  const ease = (k: number) => k * k * (3 - 2 * k);
  const a = new THREE.Vector3();
  const seat = (out: THREE.Vector3): THREE.Vector3 => {
    if (clock < UP) {
      // up inside the tower, then across the deck to the wire
      const s = clock / UP;
      wireAt(WIRE, 0, a);
      const inX = X(FLY.x1) - 3;
      const lift = ease(Math.min(1, s * 1.35));
      out.set(foot.x + (inX - foot.x) * lift, 0.2 + (FLY.deck + 0.4) * lift, foot.z + (a.z - foot.z) * ease(Math.min(1, s * 3)));
      const last = ease(Math.max(0, (s - 0.78) / 0.22));
      out.x += (a.x - inX) * last;
      out.y += (a.y - HANG - out.y) * last;
    } else if (clock < UP + RUN) {
      const s = (clock - UP) / RUN;
      wireAt(WIRE, s * (1.08 - 0.08 * s), out);
      out.y -= HANG;
    } else {
      wireAt(WIRE, 1, a);
      const s = Math.min(1, (clock - UP - RUN) / DOWN);
      out.set(a.x + (out0.x - a.x) * ease(Math.min(1, s * 1.7)), 0.1 + (a.y - HANG - 0.1) * (1 - ease(s)), a.z + (out0.z - a.z) * ease(s));
    }
    return b.toWorld(out.x, out.y, out.z, out);
  };
  const r: Rideable = {
    id: 'fly-linq-real',
    kind: 'coaster',
    label: 'Fly LINQ zipline',
    boardRadius: 2.8,
    boardPoint: (out) => b.toWorld(foot.x, 0, foot.z, out),
    seat,
    yaw: () => Math.PI / 2,
    exitPoint: (out) => (clock >= UP + RUN ? b.toWorld(out0.x, 0.05, out0.z, out) : b.toWorld(foot.x, 0.05, foot.z, out)),
    canBoard: () => ({ ok: true }),
    canExit: () => (clock > 1.5 ? { ok: false, reason: 'He is clipped to the wire. It lets go at the landing.' } : { ok: true }),
    onBoard: () => {
      on = true;
      clock = 0;
    },
    onExit: () => {
      on = false;
    },
    wantsExit: () => clock >= UP + RUN + DOWN,
    exitMessage: () => (clock >= UP + RUN ? 'Smooth landing, right by the High Roller.' : undefined),
    boardPrompt: 'Press [G] to ride Fly LINQ (up the tower, then 1,121 ft down the wire)',
    ridingPrompt: 'Flying over the Promenade. He steps off by the High Roller.',
  };
  b.rideables.push(r);
  b.every((dt) => {
    if (on) clock += dt;
  });
}
