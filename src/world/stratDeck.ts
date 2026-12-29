import * as THREE from 'three';
import { bottle } from './barBottles';
import type { RideView, Rideable } from '../rides';
import type { WorldBuilder } from './builder';
import { Kit, buildPeople, glowMat, vcMat, type Person } from './interiorKit';
import { Fitout, carpet, type BarLook } from './newFloorKit';
import { canvasTex, uvTo } from './themedKit';
import { SignSheet, gateOf, glowDouble, pottedPalm, vcDouble } from './walkinKit';

/*
 * Level 108 of the Strat's tower, 855 feet up in the pod: the lift that goes there, the deck behind its leaning windows with 108 Drinks, 108 Eats, the shop and
 * the lounge chairs, and the two rides that leave from it, the SkyJump down a wire to the landing pad and the Big Shot up the mast. From pictures of the present
 * deck: dark wood, blue panels under white tile round the middle, grey ribs, a warm band over the glass.
 *
 * The deck is open where the city is (WINDOWS): the shop's wall and the food counter's stand where it is shut.
 *
 * Numbers count from the tower's axis: x east, z south, heights from the deck's floor (HIGH over the ground). An angle `a` is in degrees from east by south, so
 * 90 looks south and 113 straight down the Boulevard.
 */

/** The deck's floor over the ground, metres. */
export const HIGH = 263;
/** The tower's axis in the numbers of the casino's inside (stratInterior.ts). */
export const AXIS = { x: -19.8, z: -11.4 } as const;
/** The part of the ring one can walk, in degrees: the side of the Boulevard. */
export const WINDOWS = [40, 180] as const;
const JUMP = 63.7;
const STAIRS = [50, 60] as const;
/** Where he can sit on the window ledge, in degrees: the first looks down the Boulevard. */
const LEDGE = [128, 91.5, 142] as const;
const CORE = 11;
/** The lift: its doors' plane and how far in it goes, counted from the axis. */
export const LIFT = { door: 7.9, back: 5.15, half: 1.6 } as const;
/** How wide the space before its doors is upstairs, from the middle. */
const LOBBY = 2.3;
const TOP = 4.35;
const D = Math.PI / 180;
/** The pod's glass by height (heroStratFacts.ts GLASS, counted from the floor). */
const glassR = (y: number): number => 20.5 + 0.44 * (y + 7.5);
const at = (a: number, r: number): [x: number, z: number] => [Math.cos(a * D) * r, Math.sin(a * D) * r];
/** The turn that makes +z look outward along `a`. */
const out = (a: number): number => Math.PI / 2 - a * D;
const ease = (v: number): number => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};

const NAVY = 0x3a4c66;
const RIB = 0x74787c;
const SKY = 0x55b4e4;
const LIME = 0xa8cf38;

/** A profile [radius, height] turned about the axis from angle a0 to a1. */
function lathe(k: Kit, m: THREE.Material, c: number, profile: ReadonlyArray<readonly [number, number]>, a0: number, a1: number, seg = Math.ceil((a1 - a0) / 5)): void {
  k.add(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg, Math.PI / 2 - a1 * D, (a1 - a0) * D), m, c);
}

/** A flat ring at height y, facing up or down; its picture repeats every `tile` metres. */
function flatRing(k: Kit, m: THREE.Material, c: number, r0: number, r1: number, a0: number, a1: number, y: number, up: boolean, tile = 1): void {
  const seg = Math.ceil((a1 - a0) / 5);
  const g = up ? new THREE.RingGeometry(r0, r1, seg, 1, -a1 * D, (a1 - a0) * D) : new THREE.RingGeometry(r0, r1, seg, 1, a0 * D, (a1 - a0) * D);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getY(i) / tile);
  g.rotateX(up ? -Math.PI / 2 : Math.PI / 2);
  k.add(g, m, c, 0, y, 0);
}

/** A beam in the plane of angle `a`, from [radius, height] to [radius, height]. */
function beam(k: Kit, m: THREE.Material, c: number, a: number, p: readonly [number, number], q: readonly [number, number], w: number, d: number): void {
  const [dr, dy] = [q[0] - p[0], q[1] - p[1]];
  k.at(0, 0, 0, out(a), () => k.box(m, c, 0, (p[1] + q[1]) / 2, (p[0] + q[0]) / 2, w, Math.hypot(dr, dy), d, 0, Math.atan2(dr, dy)));
}

/** Solids along a ring: boxes `size` wide with their middles at radius r. */
function ringSolid(b: WorldBuilder, r: number, a0: number, a1: number, size: number, h: number): void {
  const n = Math.ceil(((a1 - a0) * D * r) / (size * 0.8));
  for (let i = 0; i <= n; i++) {
    const [x, z] = at(a0 + ((a1 - a0) * i) / n, r);
    b.collider(x - size / 2, x + size / 2, z - size / 2, z + size / 2, 0, h, true);
  }
}

// ---------------------------------------------------------------- the lift

export interface Lift {
  /** Seconds since the button, or -1 while nobody rides. */
  t: number;
  up: boolean;
  /** 1 with the doors open. */
  open: number;
  level: number;
}
export const makeLift = (): Lift => ({ t: -1, up: true, open: 1, level: 1 });
const RIDE = 9;

let numbers: THREE.CanvasTexture | null = null;
/** 1 to 108 in lights, twelve in a row: the display shows one of them. */
const levelTex = (): THREE.CanvasTexture =>
  (numbers ??= canvasTex(768, 360, (ctx, w, h) => {
    ctx.fillStyle = '#0a0e16';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ff5a3a';
    ctx.font = 'bold 30px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 108; i++) ctx.fillText(String(i + 1), ((i % 12) + 0.5) * 64, (Math.floor(i / 12) + 0.5) * 40 + 2);
  }));
function showLevel(level: number): void {
  const t = levelTex();
  const i = Math.max(0, Math.min(107, Math.round(level) - 1));
  t.repeat.set(1 / 12, 1 / 9);
  t.offset.set((i % 12) / 12, 1 - (Math.floor(i / 12) + 1) / 9);
}

/** The lift's cabin and doors at one end of its way: the doors' plane at z `door`, opening to +z; `wall` is the wall they are in (half its width, its height). */
export function liftCabin(b: WorldBuilder, lift: Lift, cx: number, door: number, wall: { half: number; h: number; color: number }, sign: { text: string; sub: string }): void {
  const k = new Kit();
  const steel = vcMat(0.45, 0.12);
  const back = door - (LIFT.door - LIFT.back);
  const mid = (door + back) / 2;
  const deep = door - back;
  const [H, W, DOOR_H, DOOR_W] = [2.75, LIFT.half * 2, 2.35, 2.4];
  // the cabin: steel, a dark mirror and a rail at the back, light from the ceiling
  k.box(vcMat(0.5), 0x2a2e34, cx, 0.03, mid, W, 0.04, deep);
  for (const s of [-1, 1]) {
    k.box(steel, 0xd6dade, cx + s * (W / 2 + 0.05), H / 2, mid, 0.1, H, deep);
    k.box(glowMat(), 0xfff2d8, cx + s * (W / 2 - 0.005), H - 0.12, mid, 0.02, 0.06, deep - 0.3);
    k.box(steel, 0x7c8288, cx + s * (W / 2 - 0.01), 1.25, mid, 0.04, 0.06, deep - 0.3);
  }
  k.box(steel, 0xd6dade, cx, H / 2, back - 0.05, W + 0.2, H, 0.1);
  k.box(vcMat(0.08, 0.9), 0x5c6c7c, cx, 1.6, back + 0.012, W - 0.5, 1.7, 0.02);
  k.box(steel, 0x7c8288, cx, 0.68, back + 0.08, W - 0.4, 0.06, 0.05);
  k.box(vcMat(0.6), 0xdfe4e8, cx, H + 0.04, mid, W + 0.2, 0.08, deep);
  k.box(glowMat(), 0xf4f8ff, cx, H - 0.01, mid, W - 0.7, 0.02, deep - 0.8);
  // the wall its doors are in, on both sides of them and over them
  const face = vcMat(0.7);
  const side = wall.half - DOOR_W / 2;
  for (const s of [-1, 1]) {
    const x = cx + s * (DOOR_W / 2 + side / 2);
    k.box(face, wall.color, x, wall.h / 2, door - 0.12, side, wall.h, 0.24);
    k.box(steel, 0xc4c9ce, cx + s * (DOOR_W / 2 + 0.05), DOOR_H / 2, door + 0.02, 0.12, DOOR_H + 0.1, 0.12);
    b.collider(x - side / 2, x + side / 2, door - 0.24, door, 0, wall.h, true);
    b.collider(cx + s * (W / 2 + 0.1) - 0.1, cx + s * (W / 2 + 0.1) + 0.1, back, door - 0.24, 0, H, true);
  }
  b.collider(cx - W / 2, cx + W / 2, back - 0.2, back, 0, H, true);
  k.box(face, wall.color, cx, (wall.h + DOOR_H) / 2, door - 0.12, DOOR_W, wall.h - DOOR_H, 0.24);
  k.box(steel, 0xc4c9ce, cx, DOOR_H + 0.06, door + 0.02, DOOR_W + 0.22, 0.12, 0.12);
  // (its own light: the doors shut the hall's out)
  b.light(0xfff0d8, 7, 6, cx, H - 0.35, mid, 0.6);
  // the button by the doors, and the name over them
  k.box(steel, 0xb8bec4, cx + DOOR_W / 2 + 0.42, 1.05, door + 0.01, 0.16, 0.3, 0.03);
  k.cyl(glowMat(), 0xffc850, cx + DOOR_W / 2 + 0.42, 1.05, door + 0.03, 0.035, 0.035, 0.02, 10, 0, Math.PI / 2);
  const sheet = new SignSheet([512, 128]);
  const px = sheet.text(512, 116, sign.text, '#ffffff', '#1a2c48', 'Arial, Helvetica, sans-serif', sign.sub);
  const sw = Math.min(3.4, wall.half * 2 - 0.3);
  k.box(steel, 0x8a9098, cx, DOOR_H + 0.95, door + 0.03, sw + 0.12, sw * 0.2266 + 0.12, 0.06);
  sheet.quad(k, px, cx, DOOR_H + 0.95, door + 0.07, sw, sw * 0.2266);
  k.box(vcMat(0.4), 0x10141a, cx, DOOR_H + 0.29, door + 0.03, 0.56, 0.32, 0.08);
  k.box(vcMat(0.4), 0x10141a, cx, H - 0.22, door - 0.27, 0.56, 0.32, 0.06);
  k.flush(b.root);
  const lit = new THREE.MeshBasicMaterial({ map: levelTex() });
  for (const [z, ry, y] of [[door + 0.075, 0, DOOR_H + 0.29], [door - 0.305, Math.PI, H - 0.22]]) {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.26), lit);
    q.position.set(cx, y, z);
    q.rotation.y = ry;
    q.userData.dynamic = true;
    b.scene.add(q);
  }
  // the two leaves
  const leaves = [-1, 1].map((s) => {
    const kk = new Kit();
    kk.box(steel, 0xb4bac0, 0, DOOR_H / 2, 0, DOOR_W / 2, DOOR_H, 0.05);
    kk.box(steel, 0x8a9098, -s * (DOOR_W / 4 - 0.02), DOOR_H / 2, 0, 0.03, DOOR_H, 0.06);
    const g = new THREE.Group();
    g.name = 'strat-lift-door';
    kk.flush(g);
    g.traverse((o) => (o.userData.dynamic = true));
    b.scene.add(g);
    return { g, s };
  });
  b.every(() => {
    for (const { g, s } of leaves) g.position.set(cx + s * (DOOR_W / 4 + (DOOR_W / 2 - 0.06) * lift.open), 0, door - 0.15);
  });
}

/** Runs the lift: once a frame, from one place only. */
export function runLift(b: WorldBuilder, lift: Lift): void {
  showLevel(1);
  b.every((dt) => {
    if (lift.t >= 0) lift.t = Math.min(RIDE, lift.t + dt);
    const t = lift.t;
    const near = t < 0 ? 1 : Math.max(1 - ease(t / 0.9), ease((t - RIDE + 0.9) / 0.9));
    lift.open = near;
    if (t < 0) return;
    const k = ease((t - 1) / (RIDE - 2));
    const level = Math.round(1 + 107 * (lift.up ? k : 1 - k));
    if (level !== lift.level) showLevel(level);
    lift.level = level;
  });
}

/** [G] in the lift, at the end this inside is built for. Half way he goes over to the cabin at the other end, `rise` away: it looks the same from within. */
export function liftRide(b: WorldBuilder, lift: Lift, cx: number, door: number, up: boolean): void {
  const rise = up ? HIGH : -HIGH;
  const y = (): number => (lift.t > RIDE / 2 ? rise : 0);
  const r: Rideable = {
    id: `strat-lift-${up ? 'up' : 'down'}`,
    kind: 'elevator',
    label: up ? 'the lift to Level 108' : 'the lift to the casino',
    boardRadius: 2.7,
    boardPoint: (o) => o.set(cx, 0, door - 0.4),
    seat: (o) => o.set(cx + 0.35, y() + 0.05, door - 1),
    yaw: () => 0.15,
    exitPoint: (o) => o.set(cx, y() + 0.05, door + 1.1),
    canBoard: () => ({ ok: lift.t < 0 }),
    canExit: () => (lift.t > 0.7 ? { ok: false, reason: 'Not between floors. The doors open by themselves.' } : { ok: true }),
    onBoard: () => {
      lift.up = up;
      lift.t = 0;
    },
    onExit: () => {
      lift.t = -1;
    },
    wantsExit: () => lift.t >= RIDE,
    boardPrompt: up ? 'Press [G] to take the lift to the observation deck, Level 108' : 'Press [G] to take the lift down to the casino',
    ridingPrompt: up ? 'Going up. The deck is 855 feet over the Boulevard.' : 'Going down to the casino.',
    status: () => `Level ${lift.level}`,
    // from the back corner of the cabin, over his shoulder to the doors and the number over them
    view: (): RideView => ({ yaw: Math.PI - 0.42, pitch: 0.04, dist: 1.6, free: true, rigid: true, fov: 74 }),
  };
  b.rideables.push(r);
}

// ---------------------------------------------------------------- the rides' shared state

export interface Rides {
  /** The Big Shot's car over its rest. */
  car: number;
}
export const makeRides = (): Rides => ({ car: 0 });
/** The Big Shot's car at rest, over the deck's floor, and its ring. */
const CAR = { y: 22.6, r: 3.4 } as const;
/** What the car does: [seconds, metres over its rest]. Up at 45 miles an hour, then up and down on the air until it is still. */
const SHOT: ReadonlyArray<readonly [number, number]> = [[0, 0], [3, 0], [5.3, 43.9], [7.3, 11], [8.9, 30], [10.4, 7], [11.7, 20], [13, 4], [14.2, 11], [15.6, 0], [16.6, 0]];
const shotAt = (t: number): number => {
  for (let i = 1; i < SHOT.length; i++) {
    const [t0, h0] = SHOT[i - 1];
    const [t1, h1] = SHOT[i];
    if (t <= t1) {
      const v = (t - t0) / (t1 - t0);
      return h0 + (h1 - h0) * (i === 2 ? 1 - (1 - v) ** 2.1 : ease(v));
    }
  }
  return 0;
};
/** The jump: from the platform's end to the pad. */
const FLY = { r0: 30.4, r1: 33.4, wait: 3.4, fall: 16.5 } as const;
const fallAt = (u: number): number => {
  // speeds up over the first tenth, slows over the last twelfth: 39 miles an hour in between
  const [p, q] = [0.1, 0.08];
  const v = 1 / (1 - p / 2 - q / 2);
  if (u <= 0) return 0;
  if (u < p) return (v * u * u) / (2 * p);
  if (u < 1 - q) return v * (u - p / 2);
  if (u < 1) return 1 - (v * (1 - u) ** 2) / (2 * q);
  return 1;
};

// ---------------------------------------------------------------- what one sees of it from outside

/**
 * The pod's own glass at this height is taken out while the deck is there (insides.ts): this is the ring that takes its place, dark where the deck is shut and
 * clear where it is open, with the jump's platform, its wires and its pad, and the Big Shot's car, which moves.
 */
export function stratShell(b: WorldBuilder, rides: Rides): void {
  const k = new Kit();
  const [Y0, Y1] = [-0.2, 5.1];
  const dark = vcDouble(0.18, 0.6);
  const frame = vcMat(0.45, 0.5);
  lathe(k, dark, 0x1a222c, [[glassR(Y0), Y0], [glassR(Y1), Y1]], WINDOWS[1], WINDOWS[0] + 360, 44);
  lathe(k, dark, 0x1a222c, [[glassR(3.2), 3.2], [glassR(Y1), Y1]], WINDOWS[0], WINDOWS[1]);
  lathe(k, dark, 0x1a222c, [[glassR(Y0), Y0], [glassR(0.3), 0.3]], WINDOWS[0], WINDOWS[1]);
  for (let a = WINDOWS[1] + 5; a < WINDOWS[0] + 360; a += 5) beam(k, frame, 0x4a525c, a, [glassR(Y0) + 0.04, Y0], [glassR(Y1) + 0.04, Y1], 0.1, 0.1);
  flatRing(k, vcDouble(0.9), 0x20242a, 0.1, glassR(-0.15), 0, 360, -0.15, true);
  // the clear glass, but for the way out to the jump
  const glass = new THREE.MeshBasicMaterial({ color: 0xa8c8dc, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide });
  for (const [a0, a1] of [[WINDOWS[0], JUMP - 2.9], [JUMP + 2.9, WINDOWS[1]]]) lathe(k, glass, 0xffffff, [[glassR(0.3), 0.3], [glassR(3.2), 3.2]], a0, a1);

  // the platform of the jump: a gangway on trusses, open at its end, with the arm that carries the wires
  const steel = vcMat(0.4, 0.6);
  k.at(0, 0, 0, out(JUMP), () => {
    k.box(steel, 0x5c646c, 0, -0.08, 27.3, 2.5, 0.12, 7.4);
    for (const s of [-1, 1]) {
      const x = s * 1.25;
      k.box(steel, 0x9aa2a8, x, -0.5, 27.3, 0.14, 0.14, 7.4);
      k.box(steel, 0x9aa2a8, x, 3.35, 28, 0.16, 0.16, 8.6);
      for (const z of [25.4, 27.6, 29.8]) k.box(steel, 0x9aa2a8, x, 1.4, z, 0.12, 3.9, 0.12);
      for (const z of [26.5, 28.7]) for (const t of [-1, 1]) k.box(steel, 0xb4bac0, x, 1.42, z, 0.07, 4.42, 0.07, 0, t * 0.52);
      k.box(steel, s < 0 ? SKY : LIME, x, 1.05, 27.3, 0.07, 0.07, 7);
      k.box(steel, 0xb4bac0, x, 0.55, 27.3, 0.05, 0.05, 7);
      // the wires he goes down between
      const [z0, z1, y1] = [FLY.r0 + 0.7, FLY.r1, -HIGH + 0.2];
      const len = Math.hypot(z1 - z0, 3.3 - y1);
      k.box(steel, 0x3a4048, s * 0.8, (3.3 + y1) / 2, (z0 + z1) / 2, 0.035, len, 0.035, 0, Math.atan2(z1 - z0, y1 - 3.3));
    }
    for (const z of [24, 28, 32.2]) k.box(steel, 0x9aa2a8, 0, 3.35, z, 2.6, 0.14, 0.14);
    k.box(glowMat(), LIME, 0, 3.24, 30.6, 2.3, 0.05, 0.1);
    // the pad at the foot of the tower
    const g = -HIGH;
    k.cyl(vcMat(0.8), 0x3a4048, 0, g + 0.09, FLY.r1, 2.9, 3, 0.18, 32);
    for (const [r, c, y] of [[2.7, 0x55b4e4, 0.19], [1.9, 0xf2f4f6, 0.2], [1.2, 0xa8cf38, 0.21], [0.45, 0xf2f4f6, 0.22]] as const) k.cyl(vcMat(0.8), c, 0, g + y - 0.01, FLY.r1, r, r, 0.02, 32);
  });
  const [px, pz] = at(JUMP, FLY.r1);
  b.collider(px - 2.3, px + 2.3, pz - 2.3, pz + 2.3, -HIGH - 0.3, -HIGH + 0.2);
  const sheet = new SignSheet([512, 128]);
  const name = sheet.text(512, 116, 'SKYJUMP', '#ffffff', '#1c3a58', 'Impact, "Arial Black", sans-serif', 'LANDING PAD  •  829 FEET');
  const [sx, sz] = [px + 3.4, pz + 1.2];
  k.at(sx, -HIGH, sz, out(20), () => {
    for (const s of [-1, 1]) k.cyl(steel, 0x9aa2a8, s * 1.1, 1.2, 0, 0.05, 0.05, 2.4, 8);
    k.box(steel, 0x24384c, 0, 2.1, 0, 2.5, 0.66, 0.08);
    sheet.quad(k, name, 0, 2.1, 0.05, 2.4, 0.544);
    sheet.quad(k, name, 0, 2.1, -0.05, 2.4, 0.544, Math.PI);
  });
  b.collider(sx - 0.5, sx + 0.5, sz - 1.1, sz + 1.1, -HIGH, -HIGH + 2.4, true);

  // the piece of the mast that went out with the car (heroStrat.district.ts draws the rest)
  const red = vcMat(0.5, 0.3);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    k.box(red, 0xc81e28, Math.cos(a) * 2.06, 302 - HIGH, Math.sin(a) * 2.06, 0.5, 2, 0.5, a);
  }
  k.flush(b.root);

  // the Big Shot: sixteen seats round the mast, four to a side, facing out
  const c = new Kit();
  const yellow = vcMat(0.45, 0.4);
  for (let i = 0; i < 4; i++) c.at(0, 0, 0, (i * Math.PI) / 2 + out(113), () => {
    c.box(yellow, 0xe8b830, 0, 0.1, CAR.r - 0.5, 4.6, 0.5, 0.5);
    c.box(yellow, 0xe8b830, 0, 1.5, CAR.r - 0.5, 4.6, 0.18, 0.35);
    for (let n = 0; n < 4; n++) {
      const x = (n - 1.5) * 1.05;
      c.box(vcMat(0.6), 0xb81c24, x, 0.45, CAR.r + 0.1, 0.8, 0.14, 0.7);
      c.box(vcMat(0.6), 0xb81c24, x, 1.05, CAR.r - 0.2, 0.8, 1.2, 0.16);
      c.box(vcMat(0.4, 0.6), 0x2a2e34, x, 1.2, CAR.r + 0.28, 0.6, 0.1, 0.1);
    }
    c.box(glowMat(), 0xffd060, 0, 0.1, CAR.r - 0.24, 4.4, 0.06, 0.02);
  });
  const car = new THREE.Group();
  car.name = 'strat-big-shot';
  c.flush(car);
  car.traverse((o) => (o.userData.dynamic = true));
  b.scene.add(car);
  b.every(() => car.position.set(0, CAR.y + rides.car, 0));
}

// ---------------------------------------------------------------- the deck

const wood = () =>
  carpet('strat-108', '#4a3626', (ctx, S) => {
    // herringbone, seamless: planks of an eighth by a half
    const p = S / 8;
    const tones = ['#5a4230', '#46321f', '#523b2a', '#3e2c1e', '#61483a'];
    for (let j = -4; j < 12; j++) for (let i = -4; i < 12; i++) {
      if ((((i + j) % 4) + 4) % 4 === 0) {
        ctx.fillStyle = tones[Math.abs(i * 7 + j * 3) % 5];
        ctx.fillRect(i * p + 1, j * p + 1, p * 2 - 2, p - 2);
      }
      if ((((i + j) % 4) + 4) % 4 === 2) {
        ctx.fillStyle = tones[Math.abs(i * 5 + j * 11) % 5];
        ctx.fillRect(i * p + 1, j * p + 1, p - 2, p * 2 - 2);
      }
    }
  });
const hexes = () =>
  carpet('strat-108-hex', '#8f9296', (ctx, S) => {
    // little white hexagons, a dark one here and there
    const n = 8;
    const w = S / n;
    for (let j = 0; j <= n; j++) for (let i = -1; i <= n; i++) {
      const [x, y] = [(i + (j % 2 ? 0.5 : 0) + 0.5) * w, (j * S) / n];
      ctx.fillStyle = j % 4 === 2 && ((i % 4) + 4) % 4 === 1 ? '#20242a' : '#eef0f0';
      ctx.beginPath();
      for (let q = 0; q < 6; q++) ctx.lineTo(x + Math.sin((q * Math.PI) / 3) * w * 0.52, y + Math.cos((q * Math.PI) / 3) * w * 0.56);
      ctx.fill();
    }
  });
const tiles = () =>
  carpet('strat-108-ceiling', '#e8e8e6', (ctx, S) => {
    ctx.strokeStyle = '#c2c4c6';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, S, S);
    ctx.lineWidth = 4;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const [x, y, s] = [(i * S) / 8, (j * S) / 8, S / 8];
      ctx.beginPath();
      if ((i >> 1) + (j >> 1) & 1) ctx.moveTo(x + 6, y + s / 2), ctx.lineTo(x + s - 6, y + s / 2);
      else ctx.moveTo(x + s / 2, y + 6), ctx.lineTo(x + s / 2, y + s - 6);
      ctx.stroke();
    }
  });

const BAR: BarLook = { top: 0xf2f2f0, front: 0x1e3454, trim: 0x8a6a4a, stool: 0x1f8a94, glow: 0xffe2b0, bartender: [0x22262c, 0x1e3454] };

export function stratDeck(b: WorldBuilder, lift: Lift, rides: Rides): void {
  const [A0, A1] = WINDOWS;
  const f = new Fitout(b, 'The Strat Level 108', [1024, 640]);
  const ARIAL = 'Arial, Helvetica, sans-serif';
  // ---- the solids: the floor, the glass, the middle, the two ends
  b.collider(-24.4, 24.4, -24.4, 24.4, -0.5, 0);
  ringSolid(b, 24, A0 - 2, A1 + 2, 1.1, TOP);
  const lobbyAt = (Math.asin(LOBBY / CORE) * 180) / Math.PI;
  for (const [a0, a1] of [[A0, 90 - lobbyAt - 1.6], [90 + lobbyAt + 1.6, A1]]) ringSolid(b, CORE - 0.45, a0, a1, 0.9, TOP);
  for (const s of [-1, 1]) b.collider(s * (LOBBY + 0.15) - 0.15, s * (LOBBY + 0.15) + 0.15, LIFT.door - 0.2, 10.8, 0, TOP, true);
  b.collider(-24, -CORE + 0.3, -0.5, 0, 0, TOP, true);
  for (let r = CORE - 0.4; r < 24.4; r += 0.7) {
    const [x, z] = at(A0 - 1.2, r);
    b.collider(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, TOP, true);
  }

  // ---- 108 Drinks, with its name over it and a shelf of bottles
  const [bx, bz] = [-11.6, 11.4];
  f.bar(bx, bz, 6, 3, BAR, 'st-108-drinks', '108 Drinks (Level 108)', 'a teal stool, the Boulevard under it', 41);
  const drinks = f.sheet.text(384, 120, '108', '#1e3c78', '#f4f1ea', ARIAL, 'DRINKS');
  f.draw((k, _p, sheet) => {
    const iron = vcMat(0.5, 0.6);
    k.add(flat(7.6, 6), hexes(), 0xffffff, bx, 0.034, bz);
    for (const y of [2.75, 3.5]) for (const s of [-1, 1]) {
      k.box(iron, 0x20242a, bx, y, bz + s * 0.62, 5.4, 0.06, 0.06);
      k.box(iron, 0x20242a, bx + s * 2.7, y, bz, 0.06, 0.06, 1.24);
    }
    for (const x of [-2.7, -1.07, 1.07, 2.7]) for (const s of [-1, 1]) k.box(iron, 0x20242a, bx + x, (2.75 + TOP) / 2, bz + s * 0.62, 0.06, TOP - 2.75, 0.06);
    k.box(vcMat(0.6), 0x6a5038, bx, 2.76, bz, 5.3, 0.03, 1.2);
    for (let i = 0; i < 40; i++) {
      const c = [0x3f8f5a, 0xb87a3a, 0xe4dcc4, 0x7ab4d8, 0x8a2c30, 0x2c4a86][(i * 5) % 6];
      const x = bx - 2.55 + (i % 20) * 0.268;
      if (Math.abs(x - bx) > 1.0) bottle(k, c, x, 2.94, bz + (i < 20 ? -0.42 : 0.42), 0.34);
    }
    for (const s of [-1, 1]) {
      k.box(vcMat(0.6), 0xb08a5c, bx, 3.13, bz + s * 0.66, 2, 0.68, 0.04);
      sheet.quad(k, drinks, bx, 3.13, bz + s * 0.69, 1.9, 0.594, s > 0 ? 0 : Math.PI);
    }
  });

  // ---- 108 Eats in the wall at the west end, the shop in the other
  f.food(-17.4, 0.02, 0, 7, 3.7, 0x2c3f5c, { text: '108 EATS', fg: '#ffffff', bg: '#1e3c78', family: ARIAL }, 'st-108-eats', '108 Eats (Level 108)', 'a pretzel, a pizza slice', 0xffe2b0, [0xc88a4a, 0xe8c070], { shirt: 0xf2f4f6, vest: 0x1e3454 });
  const inward = (n: number, r: number): [number, number] => {
    const [x, z] = at(A0, r);
    return [x - Math.sin(A0 * D) * n, z + Math.cos(A0 * D) * n];
  };
  const [gx, gz] = inward(0.62, 17.6);
  f.shop(gx, gz, -A0 * D, 7, 4.3, 0x2c3f5c, { text: 'TOWER GIFTS', fg: '#ffffff', bg: '#b0202c' }, 'st-gifts', 'The Tower Gift Shop (Level 108)', 'little towers, a mug, a postcard', 0xe8f2ff, 0xb0202c);

  // ---- chairs that look out, two and two with a table between them
  for (const [i, a] of [84, 99, 122, 157, 170].entries()) {
    const [tx, tz] = at(a, 21.5);
    f.lowTable(tx, tz, 0x8a6a4a, 0x24282e);
    for (const s of [-1, 1]) {
      const [x, z] = at(a + s * 3.6, 21.3);
      f.chair(x, z, out(a + s * 1.2), i % 2 ? 0x9a9c9c : 0x4c5458, 0x20242a, i % 3 === 1 && s > 0);
    }
  }

  // ---- places on the ledge itself: he sits against the glass and looks straight down
  for (const a of LEDGE) {
    const seat = at(a, 23.45);
    b.rideables.push({
      id: `strat-ledge-${a}`,
      kind: 'seat',
      casual: true,
      pose: 'sit',
      getUpOnMove: true,
      label: 'the window ledge',
      boardRadius: 1.5,
      boardPoint: (o) => o.set(at(a, 22.5)[0], 0, at(a, 22.5)[1]),
      seat: (o) => o.set(seat[0], 0.4, seat[1]),
      yaw: () => out(a),
      exitPoint: (o) => o.set(at(a, 22.3)[0], 0.05, at(a, 22.3)[1]),
      canBoard: () => ({ ok: true }),
      boardPrompt: 'Press [G] to sit on the window ledge and look down',
      ridingPrompt: 'The Boulevard, 855 feet under his paws.',
      boardMessage: 'Do not look down. He looks down.',
      stateText: 'Looking Down',
      view: (): RideView => ({ yaw: out(a) + Math.PI, pitch: 0.52, dist: 2.3, free: true, fov: 70 }),
    });
  }

  // ---- signs
  const jumpSign = f.sheet.add(384, 96, (ctx, w, h) => {
    ctx.fillStyle = '#12263c';
    ctx.fillRect(0, 0, w, h);
    ctx.font = 'italic bold 66px Impact, "Arial Black", sans-serif';
    ctx.textBaseline = 'middle';
    const whole = ctx.measureText('SKYJUMP').width;
    ctx.fillStyle = '#55b4e4';
    ctx.fillText('SKY', (w - whole) / 2, h / 2 + 3);
    ctx.fillStyle = '#a8cf38';
    ctx.fillText('JUMP', (w - whole) / 2 + ctx.measureText('SKY').width, h / 2 + 3);
  });
  const shotSign = f.sheet.text(384, 96, 'BIG SHOT', '#ffd860', '#a01820', 'Impact, "Arial Black", sans-serif', 'UP THE STAIRS TO LEVEL 109');
  const scream = f.sheet.text(384, 96, 'X-SCREAM', '#d8dce0', '#3a4048', ARIAL, 'CLOSED FOR NOW. THE BIG SHOT IS RUNNING.');
  const guide = f.sheet.add(512, 170, (ctx, w, h) => {
    ctx.fillStyle = '#10243c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f4f1ea';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px Arial, Helvetica, sans-serif';
    ctx.fillText('LAS VEGAS BOULEVARD', w / 2, 34, w - 30);
    ctx.font = '22px Arial, Helvetica, sans-serif';
    for (const [i, s] of ['Sahara and Fontainebleau, right below', 'Resorts World, Wynn, The Venetian', 'Caesars Palace and Bellagio on the right', 'Mandalay Bay, almost 4 miles away'].entries()) ctx.fillText(s, w / 2, 72 + i * 26, w - 30);
  });

  f.draw((k, ppl, sheet) => {
    const rib = vcMat(0.6, 0.2);
    // ---- floor and ceiling
    flatRing(k, wood(), 0xffffff, CORE - 0.2, glassR(0) - 0.3, A0 - 1, A1 + 1, 0.026, true, 2.2);
    k.add(flat(LOBBY * 2, 3.2), wood(), 0xffffff, 0, 0.024, LIFT.door + 1.5);
    flatRing(k, tiles(), 0xffffff, CORE - 0.2, 22.7, A0 - 1, A1 + 1, TOP, false, 1.8);
    k.box(vcMat(0.8), 0xe4e4e2, 0, TOP + 0.05, LIFT.door + 1.5, LOBBY * 2, 0.08, 3.2);
    // ---- the windows: a dark sill, leaning bars, a rail at a cat's eye height and a half, the warm band over them
    const sill = vcDouble(0.6, 0.1);
    lathe(k, sill, 0x24282e, [[glassR(0) - 0.62, 0], [glassR(0) - 0.62, 0.32], [glassR(0.32) - 0.02, 0.34]], A0, A1);
    lathe(k, glowDouble(), 0xd9c9a0, [[glassR(3.25) - 0.1, 3.27], [22.7, TOP]], A0, A1);
    for (const a of LEDGE) k.at(...three(a, 23.5), out(a), () => k.box(vcMat(0.75), 0x1f8a94, 0, 0.37, 0, 1.5, 0.06, 0.56));
    for (const y of [1.3, 3.2]) lathe(k, vcDouble(0.5, 0.4), 0x5c6064, [[glassR(y) - 0.16, y], [glassR(y) - 0.02, y], [glassR(y + 0.1) - 0.02, y + 0.1], [glassR(y + 0.1) - 0.16, y + 0.1], [glassR(y) - 0.16, y]], A0, A1);
    for (let a = A0; a <= A1 + 0.1; a += 3.5) {
      if (Math.abs(a - JUMP) < 2.4) continue;
      beam(k, rib, 0x6a6e72, a, [glassR(0.3) - 0.08, 0.3], [glassR(3.2) - 0.08, 3.2], 0.09, 0.16);
      beam(k, rib, 0x8a8e90, a, [glassR(3.25) - 0.14, 3.27], [22.7, TOP], 0.08, 0.08);
    }
    for (const a of [46, 77, 105.5, 134, 149.5, 163.5]) {
      beam(k, rib, RIB, a, [glassR(0) - 0.95, 0], [glassR(3.2) - 0.6, 3.25], 0.62, 0.7);
      beam(k, rib, RIB, a, [glassR(3.2) - 0.5, 3.1], [21.4, TOP + 0.05], 0.62, 0.62);
      k.at(...three(a, glassR(0) - 0.95), out(a), () => k.box(vcMat(0.6), 0x24282e, 0, 0.2, 0, 0.72, 0.4, 0.86));
    }
    // ---- the middle: blue panels with their frames, white tile over them, round lamps
    const parts: ReadonlyArray<readonly [number, number]> = [[A0, STAIRS[0]], [STAIRS[1], 90 - lobbyAt], [90 + lobbyAt, A1]];
    for (const [a0, a1] of parts) {
      lathe(k, vcDouble(0.65), NAVY, [[CORE, 0], [CORE, 2.4]], a0, a1);
      lathe(k, vcDouble(0.25), 0xf0efea, [[CORE, 2.4], [CORE, TOP]], a0, a1);
      for (const [y, h, t] of [[0.12, 0.24, 0.05], [1.2, 0.09, 0.03], [2.36, 0.12, 0.07]]) lathe(k, vcDouble(0.6), 0x455a78, [[CORE + t, y - h / 2], [CORE + t, y + h / 2], [CORE, y + h / 2]], a0, a1);
      const n = Math.round((a1 - a0) / 3.6);
      for (let i = 0; i <= n; i++) k.at(...three(a0 + ((a1 - a0) * i) / n, CORE), out(a0 + ((a1 - a0) * i) / n), () => k.box(vcMat(0.6), 0x455a78, 0, 1.2, 0.01, 0.1, 2.3, 0.04));
      for (let y = 2.6; y < TOP; y += 0.2) lathe(k, vcDouble(0.6), 0xd2d2ce, [[CORE + 0.006, y], [CORE + 0.006, y + 0.012]], a0, a1);
      for (let a = a0 + 3; a < a1 - 2; a += 11) k.at(...three(a, CORE), out(a), () => {
        k.box(vcMat(0.5, 0.5), 0x1c2026, 0, 3.02, 0.14, 0.05, 0.05, 0.3);
        k.add(new THREE.SphereGeometry(0.15, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), vcMat(0.5, 0.5), 0x1c2026, 0, 2.86, 0.3);
        k.add(new THREE.SphereGeometry(0.14, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glowMat(), 0xffdca0, 0, 2.86, 0.3);
      });
    }
    for (const s of [-1, 1]) k.box(vcMat(0.65), NAVY, s * (LOBBY + 0.06), TOP / 2, (LIFT.door + 10.8) / 2, 0.12, TOP, 10.8 - LIFT.door);
    // ---- the ends
    k.box(vcMat(0.7), 0x33445c, -17.5, TOP / 2, -0.12, 13.4, TOP, 0.24);
    k.at(...three(A0, 17.4), out(A0), () => k.box(vcMat(0.7), 0x33445c, 0.12, TOP / 2, 0, 0.24, TOP, 13.4));
    // ---- hanging lamps: flat black hoops with small lights, over the walk
    for (const a of [82, 101, 120, 150, 172]) {
      const [x, z] = at(a, 18.6);
      const hoop = new THREE.CylinderGeometry(0.95, 0.95, 0.14, 28, 1, true);
      k.add(hoop, vcDouble(0.5, 0.4), 0x1a1c20, x, TOP - 0.3, z);
      k.add(new THREE.CylinderGeometry(0.78, 0.78, 0.14, 28, 1, true), vcDouble(0.5, 0.4), 0x1a1c20, x, TOP - 0.3, z);
      const lit = new THREE.RingGeometry(0.8, 0.93, 28);
      lit.rotateX(Math.PI / 2);
      k.add(lit, glowMat(), 0xffe6b8, x, TOP - 0.36, z);
      for (let i = 0; i < 3; i++) k.cyl(vcMat(0.5), 0x1a1c20, x + Math.cos(i * 2.1) * 0.86, TOP - 0.12, z + Math.sin(i * 2.1) * 0.86, 0.012, 0.012, 0.24, 4);
    }
    // ---- the stairs to the Big Shot, going up into the middle behind a gate
    k.at(0, 0, 0, out((STAIRS[0] + STAIRS[1]) / 2), () => {
      const w = 1.9;
      for (let i = 0; i < 9; i++) {
        k.box(vcMat(0.7), 0x3a4048, 0, (i + 1) * 0.21, CORE - 0.5 - i * 0.29, w, 0.42 * (i ? 1 : 0.5) + 0.02, 0.29);
        k.box(glowMat(), 0xffc850, 0, (i + 1) * 0.21 + 0.19 * (i ? 1 : 0) - 0.02, CORE - 0.36 - i * 0.29, w - 0.1, 0.025, 0.02);
      }
      for (const s of [-1, 1]) {
        k.box(vcMat(0.7), 0x8a1a22, s * (w / 2 + 0.05), TOP / 2, CORE - 1.5, 0.1, TOP, 3.2);
        k.box(vcMat(0.4, 0.6), 0xe0b040, s * (w / 2 - 0.02), 1.4, CORE - 1.4, 0.05, 0.05, 2.9, 0, 0.62);
        k.box(vcMat(0.4, 0.5), 0xc4c9ce, s * (w / 2 - 0.05), 0.55, CORE + 0.12, 0.12, 1.1, 0.2);
      }
      k.box(vcMat(0.7), 0x5a1018, 0, TOP / 2, CORE - 3.1, w, TOP, 0.1);
      k.box(vcMat(0.7), 0x8a1a22, 0, (TOP + 2.75) / 2, CORE - 0.05, w + 0.3, TOP - 2.75, 0.14);
      k.box(vcMat(0.4, 0.5), 0xc4c9ce, 0, 0.92, CORE + 0.12, w - 0.2, 0.06, 0.06);
      sheet.quad(k, shotSign, 0, 3.3, CORE + 0.04, 2, 0.5);
    });
    const [qx, qz] = at(47.2, CORE + 0.09);
    sheet.quad(k, scream, qx, 1.75, qz, 1.24, 0.31, out(47.2));
    // ---- the way out to the jump
    k.at(0, 0, 0, out(JUMP), () => {
      const r = glassR(1.5);
      for (const s of [-1, 1]) {
        k.box(vcMat(0.45, 0.4), s < 0 ? SKY : LIME, s * 1.12, 1.62, r - 0.3, 0.2, 3.24, 0.9);
        k.box(vcMat(0.4, 0.5), 0xc4c9ce, s * 0.86, 0.52, r - 1.15, 0.1, 1.04, 0.1);
      }
      k.box(vcMat(0.45, 0.4), 0x12263c, 0, 3.12, r - 0.3, 2.44, 0.6, 0.9);
      sheet.quad(k, jumpSign, 0, 3.12, r - 0.77, 2.3, 0.575, Math.PI);
      k.box(vcMat(0.4, 0.5), 0xe8c040, 0, 0.92, r - 1.15, 1.7, 0.07, 0.07);
      // the yellow line one stands behind
      k.box(vcMat(0.8), 0xe8c040, 0, 0.034, r - 1.9, 2.2, 0.01, 0.12);
    });
    // ---- the board that says what lies below
    const [hx, hz] = at(113, 22.5);
    k.at(hx, 0, hz, out(113) + Math.PI, () => {
      k.box(vcMat(0.35, 0.7), 0xb8a878, 0, 0.4, 0, 0.14, 0.8, 0.14);
      k.box(vcMat(0.35, 0.7), 0xb8a878, 0, 0.98, 0, 1.76, 0.64, 0.07, 0, -0.5);
      k.add(uvTo(new THREE.PlaneGeometry(1.64, 0.545), guide, sheet.size), sheet.glow(), 0xffffff, 0, 0.98 + 0.04 * Math.sin(0.5), 0.04 * Math.cos(0.5), 0, -0.5);
    });
    ppl.standing.push({ x: at(JUMP + 5.2, 21.6)[0], z: at(JUMP + 5.2, 21.6)[1], rot: out(JUMP + 5.2) + Math.PI, shirt: 0x24384c, vest: LIME });
    ppl.standing.push({ x: at(STAIRS[1] + 3.4, 12)[0], z: at(STAIRS[1] + 3.4, 12)[1], rot: out(STAIRS[1] + 3.4), shirt: 0xf2f4f6, vest: 0xa01820 });
    for (const [a, r, shirt] of [[107.6, 21.9, 0x2a5ad8], [92, 21.7, 0xe8a02a], [134, 20.6, 0xf2f2f2]]) {
      const [x, z] = at(a, r);
      ppl.standing.push({ x, z, rot: out(a) + 0.2, shirt } as Person);
    }
    for (const a of [73.5, 175.5]) pottedPalm(k, ...at(a, 12.4), 2.2, 0x9aa0a6);
  });
  for (const a of [73.5, 175.5]) {
    const [x, z] = at(a, 12.4);
    b.collider(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 0, 0.7, true);
  }
  {
    const [x, z] = at(113, 22.5);
    b.collider(x - 0.6, x + 0.6, z - 0.35, z + 0.35, 0, 1.2, true);
    // (the ribs stand proud of the windows)
    for (const a of [46, 77, 105.5, 134, 149.5, 163.5]) {
      const [rx, rz] = at(a, glassR(0) - 0.95);
      b.collider(rx - 0.42, rx + 0.42, rz - 0.42, rz + 0.42, 0, TOP, true);
    }
  }
  f.finish('strat-108', gateOf(-26, 26, -26, 26, 6, []));
  for (const a of [55, 100, 145]) {
    const [x, z] = at(a, 17.5);
    b.light(0xffe6c4, 13, 17, x, TOP - 0.7, z, 0.5);
  }
  b.zone('The Strat • Level 108 Lobby', -25, 25, -2, 25);

  // ---------------------------------------------------------------- the jump
  let j = -1;
  const T = FLY.wait + FLY.fall;
  const seatJump = (o: THREE.Vector3): THREE.Vector3 => {
    // out along the gangway, a breath at the end of it, and off
    const t = Math.max(0, j);
    const walk = ease(t / 1.9);
    const u = Math.max(0, (t - FLY.wait) / FLY.fall);
    const r = 23 + (FLY.r0 - 23) * walk + (FLY.r1 - FLY.r0) * u;
    const y = -(HIGH - 0.25) * fallAt(u);
    const [x, z] = at(JUMP, r);
    return o.set(x, y, z);
  };
  const jump: Rideable = {
    id: 'strat-skyjump',
    kind: 'coaster',
    label: 'the SkyJump',
    boardRadius: 2,
    boardPoint: (o) => o.set(at(JUMP, 21.8)[0], 0, at(JUMP, 21.8)[1]),
    seat: seatJump,
    yaw: () => out(JUMP),
    exitPoint: (o) => (j >= T ? o.set(at(JUMP, FLY.r1)[0], -HIGH + 0.25, at(JUMP, FLY.r1)[1]) : o.set(at(JUMP, 21.4)[0], 0.05, at(JUMP, 21.4)[1])),
    canBoard: () => ({ ok: true }),
    canExit: () => (j > 1.2 ? { ok: false, reason: 'He is on the wire. It lets go on the pad.' } : { ok: true }),
    onBoard: () => {
      j = 0;
    },
    onExit: () => {
      j = -1;
    },
    wantsExit: () => j >= T + 0.4,
    exitMessage: () => (j >= T ? 'On his feet, of course. 829 feet in 17 seconds.' : undefined),
    boardPrompt: 'Press [G] to jump off the Strat (SkyJump, 829 feet down a wire)',
    ridingPrompt: 'Down the wire at 39 miles an hour.',
    status: () => (j < FLY.wait ? `Jumping in ${Math.max(1, Math.ceil(FLY.wait - j))}` : `${Math.max(0, Math.round((HIGH - 0.25) * (1 - fallAt((j - FLY.wait) / FLY.fall)) * 3.2808))} feet to go`),
    view: () => (j < FLY.wait ? { yaw: out(JUMP) + Math.PI, pitch: 0.42, dist: 3.4, free: true, rigid: true } : { yaw: out(JUMP) + Math.PI, pitch: 0.95, dist: 3.6, free: true, rigid: true, fov: 72 }),
  };
  b.rideables.push(jump);

  // ---------------------------------------------------------------- the Big Shot
  let s = -1;
  const END = SHOT.at(-1)![0];
  const gate = (STAIRS[0] + STAIRS[1]) / 2;
  const shot: Rideable = {
    id: 'strat-big-shot',
    kind: 'coaster',
    label: 'the Big Shot',
    boardRadius: 2,
    boardPoint: (o) => o.set(at(gate, 12.4)[0], 0, at(gate, 12.4)[1]),
    // the end seat of the side that looks east, so that nothing stands between him, the camera and the whole of the Strip behind him
    seat: (o) => o.set(at(23, CAR.r + 0.12)[0] + Math.cos(out(23)) * 1.575, CAR.y + rides.car + 0.55, at(23, CAR.r + 0.12)[1] - Math.sin(out(23)) * 1.575),
    yaw: () => out(23),
    exitPoint: (o) => o.set(at(gate, 12.9)[0], 0.05, at(gate, 12.9)[1]),
    canBoard: () => ({ ok: true }),
    canExit: () => (s > 2.6 ? { ok: false, reason: 'The bar stays down until it stops.' } : { ok: true }),
    onBoard: () => {
      s = 0;
    },
    onExit: () => {
      s = -1;
      rides.car = 0;
    },
    wantsExit: () => s >= END,
    exitMessage: () => (s >= END ? 'Down the stairs again to Level 108. His fur stands up.' : undefined),
    boardPrompt: 'Press [G] to ride the Big Shot (up the mast at 45 miles an hour)',
    ridingPrompt: 'The Big Shot: the highest seat in Las Vegas.',
    status: () => (s < 3 ? `Going up in ${Math.max(1, Math.ceil(3 - s))}` : `${Math.round((HIGH + CAR.y + rides.car) * 3.2808)} feet up`),
    view: () => ({ yaw: out(23) + Math.PI - 1.4, pitch: 0.16, dist: 3.4, free: true, rigid: true, fov: 70 }),
  };
  b.rideables.push(shot);
  b.every((dt) => {
    if (j >= 0) j += dt;
    if (s >= 0) {
      s = Math.min(END, s + dt);
      rides.car = shotAt(s);
    }
  });
}

const three = (a: number, r: number): [number, number, number] => {
  const [x, z] = at(a, r);
  return [x, 0, z];
};
/** A level rectangle, w along x and d along z, with the floor pictures' scale. */
function flat(w: number, d: number): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 1.1, (uv.getY(i) * d) / 1.1);
  return g;
}
