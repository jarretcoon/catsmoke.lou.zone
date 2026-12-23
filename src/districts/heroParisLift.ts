// The lift of the half-size Eiffel Tower. Two glass cabs, one always up while the other is down: they stand side by side in the foot of the tower's Strip leg,
// climb inside the leg through the restaurant and the second platform, and then up the middle of the shaft to the viewing deck, 147 m above the Boulevard.
// There Lou walks about behind the wire, all round, and rides down again. World numbers in; the district is not turned, only moved (ORIGIN).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Rideable, RideView } from '../rides.ts';
import type { DistrictBuilder } from '../streaming/districtBuilder.ts';
import { neonSign } from '../world/props';
import { looksUsable } from '../world/usable';
import { Beams, lit, mesh, slab, std } from './heroParisKit.ts';
import { EIFFEL, ORIGIN, PROFILE } from './heroParisPlan.ts';

/** The viewing deck: its floor, and half the side of its square, which is turned 45 degrees like the tower. */
export const DECK_TOP = { y: 147, half: 5.2, roof: 151 } as const;
/** The cabs' lanes stand this far to either side of the tower's middle line. */
const LANE = 1.15;
const HALF = 0.9; // half a cab's width
const TALL = 2.5;
const FOOT_X = 21.3;
const SPEED = 7.5; // m/s at its fastest
/** The floors it goes through, each in a lit shaft of its own (from, to). */
const SHAFTS = [[30, 44], [61.5, 67.5]] as const;

const X = (wx: number) => wx - ORIGIN.x;
const Z = (wz: number) => wz - ORIGIN.z;

/** How far the tower's corners stand from its axis at height y. */
function reach(y: number): number {
  for (let i = 1; i < PROFILE.length; i++) {
    const [y0, r0] = PROFILE[i - 1];
    const [y1, r1] = PROFILE[i];
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return PROFILE[PROFILE.length - 1][1];
}

/** Where along x the cabs run at height y: up the middle of the leg, then over to the tower's axis. */
export function liftX(y: number): number {
  const leg = (h: number) => reach(h) - (10.5 - (h / 64) * 6) / Math.SQRT2;
  if (y <= 64) return Math.max(FOOT_X, EIFFEL.x - leg(y));
  const s = Math.min(1, (y - 64) / 34);
  return EIFFEL.x - leg(64) * (1 - s * s * (3 - 2 * s));
}

/** A cab: an open frame with glass all round, standing on y 0, its middle at the origin. */
function cabFrame(): THREE.BufferGeometry {
  const p: THREE.BufferGeometry[] = [];
  const add = (w: number, h: number, d: number, x: number, y: number, z: number) => p.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  add(HALF * 2, 0.14, HALF * 2, 0, -0.07, 0);
  add(HALF * 2, 0.16, HALF * 2, 0, TALL, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) add(0.09, TALL, 0.09, x * (HALF - 0.045), TALL / 2, z * (HALF - 0.045));
  for (const s of [-1, 1]) add(0.05, 0.05, HALF * 2, s * (HALF - 0.03), 0.95, 0), add(HALF * 2, 0.05, 0.05, 0, 0.95, s * (HALF - 0.03));
  return mergeGeometries(p, false)!;
}

/** What stands still: the way in at the foot, the shafts through the floors, and the deck at the top. */
export function buildLiftHall(b: DistrictBuilder, iron: THREE.Material): void {
  const dark = std(b, { color: 0x3a2f26, roughness: 0.8 });
  const brass = std(b, { color: 0xc9a14a, roughness: 0.35, metalness: 0.7 });
  const lamp = lit(b, { color: 0xffe9bf, emissive: 0xffe0a0 }, 0.5, 1.5);
  const z0 = EIFFEL.z - LANE * 2;
  const z1 = EIFFEL.z + LANE * 2;

  // ---- the foot: a landing in front of two doors, a brass arch over them
  slab(b, X(22.25), X(25.6), 0, 0.03, Z(z0 - 0.4), Z(z1 + 0.4), std(b, { color: 0x7a2230, roughness: 0.95 })).castShadow = false;
  slab(b, X(22.2), X(22.42), TALL + 0.15, TALL + 1.25, Z(z0), Z(z1), dark);
  for (const z of [z0, EIFFEL.z, z1]) slab(b, X(22.2), X(22.42), 0, TALL + 0.15, Z(z) - 0.1, Z(z) + 0.1, brass);
  for (const s of [-1, 1]) slab(b, X(22.22), X(22.44), TALL + 0.02, TALL + 0.12, Z(EIFFEL.z + s * LANE) - 0.8, Z(EIFFEL.z + s * LANE) + 0.8, lamp);
  const sign = neonSign('EIFFEL TOWER', '#1c1510', '#ffd98a', 4.3, 0.95, 'LIFT TO THE VIEWING DECK', 0.08);
  sign.position.set(X(22.48), TALL + 0.7, Z(EIFFEL.z));
  sign.rotation.y = Math.PI / 2;
  b.root.add(sign);
  b.collider(X(FOOT_X - HALF), X(22.42), Z(z0), Z(z1), 0, TALL + 1.2, true);
  b.collider(X(EIFFEL.x - reach(0) + 21 / Math.SQRT2) - 0.5, X(EIFFEL.x - reach(0) + 21 / Math.SQRT2) + 0.5, Z(EIFFEL.z) - 0.5, Z(EIFFEL.z) + 0.5, 0, 6, true); // the leg's inner post

  // ---- a lit shaft through the restaurant and one through the second platform: seen from inside only
  const wall = b.res.material(new THREE.MeshBasicMaterial({ color: 0x2b211a, side: THREE.BackSide }));
  for (const [y0, y1] of SHAFTS) {
    const n = Math.round(y1 - y0);
    const g = new THREE.BoxGeometry(HALF * 2 + 0.7, y1 - y0, LANE * 2 + HALF * 2 + 0.7, 1, n, 1);
    const at = g.getAttribute('position');
    for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) + X(liftX(at.getY(i) + (y0 + y1) / 2)));
    // no lid and no bottom: the cabs come and go there
    const open = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv'] as const) open.setAttribute(k, g.getAttribute(k));
    const idx = [...g.index!.array];
    const keep: number[] = [];
    for (let i = 0; i < idx.length; i += 3) if (Math.abs(g.getAttribute('normal').getY(idx[i])) < 0.5) keep.push(idx[i], idx[i + 1], idx[i + 2]);
    open.setIndex(keep);
    const m = mesh(b, open, wall, 0, (y0 + y1) / 2, Z(EIFFEL.z));
    m.castShadow = m.receiveShadow = false;
    for (let y = y0 + 1; y < y1; y += 2) for (const s of [-1, 1]) {
      const l = slab(b, X(liftX(y)) - 0.7, X(liftX(y)) + 0.7, y, y + 0.09, Z(EIFFEL.z) + s * (LANE + HALF + 0.3) - 0.02, Z(EIFFEL.z) + s * (LANE + HALF + 0.3) + 0.02, lamp);
      l.castShadow = false;
    }
  }

  // ---- the viewing deck: posts and wire round a square turned 45 degrees
  const [ax, az] = [X(EIFFEL.x), Z(EIFFEL.z)];
  const { y, half, roof } = DECK_TOP;
  const tip = half * Math.SQRT2;
  const h = half - 0.12;
  const bars = new Beams();
  const spin = (u: number, v: number, yy: number) => new THREE.Vector3(ax + (u - v) * Math.SQRT1_2, yy, az + (u + v) * Math.SQRT1_2);
  for (let k = 0; k < 4; k++) {
    const side = (u: number, yy: number) => (k === 0 ? spin(u, -h, yy) : k === 1 ? spin(h, u, yy) : k === 2 ? spin(u, h, yy) : spin(-h, u, yy));
    for (const [yy, w] of [[y + 0.08, 0.12], [y + 1.1, 0.1], [roof, 0.2]] as const) bars.add(side(-h, yy), side(h, yy), w);
    for (let u = -h; u <= h + 0.01; u += (2 * h) / 32) bars.add(side(u, y), side(u, roof), Math.abs(u) > h - 0.05 ? 0.2 : 0.022);
    for (let yy = y + 1.5; yy < roof - 0.2; yy += 0.42) bars.add(side(-h, yy), side(h, yy), 0.018);
  }
  bars.build(b, iron);
  // planks, a lamp in each corner under the roof, brass round the well the cabs come up through
  const floor = mesh(b, new THREE.BoxGeometry(half * 2 - 0.1, 0.02, half * 2 - 0.1), std(b, { color: 0x6b5640, roughness: 0.9 }), ax, y + 0.01, az);
  floor.rotation.y = Math.PI / 4;
  for (let k = 0; k < 4; k++) {
    const p = spin(k % 2 ? 3 : -3, k > 1 ? 3 : -3, roof - 0.06);
    mesh(b, new THREE.BoxGeometry(0.5, 0.06, 0.5), lamp, p.x, p.y, p.z).castShadow = false;
  }
  for (const s of [-1, 1]) for (const u of [-1, 1]) slab(b, ax + u * (HALF + 0.12) - 0.05, ax + u * (HALF + 0.12) + 0.05, y, roof, az + s * (LANE * 2) - 0.05, az + s * (LANE * 2) + 0.05, brass);
  const top = neonSign('PARIS LAS VEGAS', '#1c1510', '#ffd98a', 2.6, 0.55, 'LIFT DOWN TO THE STRIP', 0.06);
  top.position.set(ax - HALF - 0.2, y + 2.85, az);
  top.rotation.y = -Math.PI / 2;
  b.root.add(top);
  // the floor and the wire as boxes along the world's axes: strips, narrower towards the corners
  const D = 0.5;
  for (let z = -tip; z < tip - 0.01; z += D) {
    const w = tip - Math.max(Math.abs(z), Math.abs(z + D));
    if (w > 0.2) b.collider(ax - w - 0.4, ax + w + 0.4, az + z, az + z + D, y - 2, y);
    const e = tip - 0.45 - Math.min(Math.abs(z), Math.abs(z + D)) ;
    for (const s of [-1, 1]) b.collider(ax + s * (e + 0.35) - 0.35, ax + s * (e + 0.35) + 0.35, az + z, az + z + D, y, roof, true);
  }
  for (const s of [-1, 1]) b.collider(ax - tip, ax + tip, az + s * (tip - 0.55) - 0.3, az + s * (tip - 0.55) + 0.3, y, roof, true);
  // the two cabs' well: nobody walks into it
  b.collider(ax - HALF - 0.1, ax + HALF + 0.1, az - LANE * 2, az + LANE * 2, y, roof, true);
  b.pickup(ax + 0.2, y + 0.6, az + 3.7, 6, 'Eiffel Top-Deck Tourist Pack!', false);
  const wx = EIFFEL.x;
  const wz = EIFFEL.z;
  b.crowd.tourists.push(
    { pts: [[wx + 2.4, wz - 2.2], [wx + 2.7, wz - 1.9]], prop: 'camera', y },
    { pts: [[wx + 2.2, wz + 2.4], [wx + 2.5, wz + 2.1]], prop: 'yard-drink', y },
  );
  looksUsable('escalator', EIFFEL.x - 23, EIFFEL.z, { to: [wx - 2.4, wz], y: 0, toY: y });
}

/** The cabs, and the ride: [G] in front of the one that is there. */
export function runLift(b: DistrictBuilder): void {
  const glassMat = b.res.material(new THREE.MeshStandardMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide }));
  const frameMat = std(b, { color: 0xc9a14a, roughness: 0.35, metalness: 0.7 });
  const lampMat = lit(b, { color: 0xfff0cf, emissive: 0xffe6b0 }, 0.6, 1.6);
  const parts = [
    new THREE.InstancedMesh(b.res.geometry(cabFrame()), frameMat, 2),
    new THREE.InstancedMesh(b.res.geometry(new THREE.BoxGeometry(HALF * 1.2, 0.04, HALF * 1.2).translate(0, TALL - 0.1, 0)), lampMat, 2),
    new THREE.InstancedMesh(b.res.geometry(new THREE.BoxGeometry(HALF * 2 - 0.06, TALL - 0.1, HALF * 2 - 0.06).translate(0, TALL / 2, 0)), glassMat, 2),
  ];
  for (const m of parts) {
    m.userData.dynamic = true;
    m.frustumCulled = false; // (they are anywhere along 147 m)
    b.root.add(m);
  }
  const { y: TOP } = DECK_TOP;
  /** How high each cab stands, and which one is up when they rest. */
  let s = 0; // 0: the first cab is down; 1: it is up
  let to = 0;
  let speed = 0;
  const height = (cab: number) => (cab === 0 ? s : 1 - s) * TOP;
  const m4 = new THREE.Matrix4();
  const place = () => {
    for (let c = 0; c < 2; c++) {
      const h = height(c) + 0.06;
      m4.makeTranslation(X(liftX(h)), h, Z(EIFFEL.z + (c ? LANE : -LANE)));
      for (const p of parts) p.setMatrixAt(c, m4);
    }
    for (const p of parts) p.instanceMatrix.needsUpdate = true;
  };
  place();
  const moving = () => s !== to;
  b.every((dt) => {
    if (!moving()) return;
    // away gently, and to a stop gently: 2 m/s each second
    const left = Math.abs(to - s) * TOP;
    speed = Math.min(SPEED, speed + 2 * dt, Math.sqrt(2 * 2 * left) + 0.05);
    const d = (speed * dt) / TOP;
    s = Math.abs(to - s) <= d ? to : s + Math.sign(to - s) * d;
    if (s === to) speed = 0;
    place();
  });

  const view: RideView = { yaw: Math.PI / 2, pitch: 0.08, dist: 3.2, rigid: true, free: true };
  for (const up of [true, false]) {
    let mine = 0; // the cab he is in
    let went = false;
    const end = up ? 0 : TOP;
    /** The cab that stands at this end. */
    const here = () => (height(0) === end ? 0 : 1);
    const lane = (c: number) => EIFFEL.z + (c ? LANE : -LANE);
    // the doors look away from the Strip at the foot, and at it on the deck
    const door = (c: number, floor: number, out: THREE.Vector3) => out.set(floor ? EIFFEL.x - HALF - 1.1 : FOOT_X + HALF + 1.2, floor + 0.05, lane(c));
    const r: Rideable = {
      id: `eiffel-real-${up ? 'up' : 'down'}`,
      kind: 'elevator',
      label: 'Eiffel Tower Lift',
      boardRadius: 2.2,
      boardPoint: (out) => door(moving() ? 0 : here(), end, out),
      seat: (out) => out.set(liftX(height(mine) + 0.06), height(mine) + 0.1, lane(mine)),
      yaw: () => -Math.PI / 2,
      exitPoint: (out) => door(mine, height(mine) > TOP / 2 ? TOP : 0, out),
      canBoard: () => (moving() ? { ok: false, reason: 'The cabs are on their way. One is here in a moment.' } : { ok: true }),
      canExit: () => (moving() ? { ok: false, reason: 'Not between floors! The doors open at the end.' } : { ok: true }),
      onBoard: () => {
        mine = here();
        to = 1 - to;
        went = true;
      },
      onExit: () => {
        went = false;
      },
      wantsExit: () => went && !moving(),
      exitMessage: () => (up ? 'The viewing deck. The Bellagio fountains are straight ahead.' : 'Back at the foot of the tower.'),
      boardPrompt: up ? 'Press [G] to ride the lift to the Eiffel Tower viewing deck' : 'Press [G] to ride the lift down to the Strip',
      ridingPrompt: up ? 'Going up inside the tower leg' : 'Going down to the Strip',
      status: () => `${Math.round(height(mine) * 3.281)} ft up`,
      // through a floor the picture stays in the shaft with him; everywhere else he looks where he likes
      view: () => (SHAFTS.some(([a, c]) => height(mine) > a - 4 && height(mine) < c + 1) || height(mine) > TOP - 8 ? view : null),
    };
    b.rideables.push(r);
  }
}
