// The traffic of the true-size map: cars that drive on the lane graph (laneGraph.ts), look where they are going and mind each other.
//
//   - following: every car keeps its distance from what is ahead on its own route (the Intelligent Driver Model), and a hard stop behind it means two
//     cars in a lane can never run into each other, whatever happens;
//   - lights: a red or a yellow it can still stop for is a wall at the stop line (`signal` is the same function the drawn lights use);
//   - junctions: a car asks for its whole way through, up to the next stretch it can wait in. It gets it only when no car holds a way that crosses it and
//     there is room on the far side, so nobody meets in the middle and nobody blocks the box. Who has to give way asks late, who has priority asks early,
//     and who has waited long gets the next turn;
//   - lanes: it moves over when the lane beside it is better, or when its own is blocked; a lane change keeps its place in both lanes until it is done;
//   - Lou, his car and anything else that stands in the road are obstacles: it brakes, honks, then goes round;
//   - buses: they keep to the Boulevard and its right-hand lane, stop at their stops with the doors open, and drive on;
//   - only the stretch round the camera is driven. Cars come and go where nobody sees them, or far off.
//
// Rules of src/streaming/*: plain data, no three.js, no Math.random, no clock, sibling imports only, erasable TypeScript. Nothing is allocated in the loop.

import { abreast, curbsNear, goesOver, routeTo, timeTo, toGo } from './laneRoute.ts';
import type { Curb, Goal } from './laneRoute.ts';
import { along } from './laneGraph.ts';
import type { LaneNet, Light, Seg, Spot } from './laneGraph.ts';

export type Signal = (phase: 0 | 1, t: number, stage: 0 | 1 | 2 | 3 | 4) => 'g' | 'y' | 'r';

/** The simulation's step, seconds. */
export const STEP = 1 / 30;
const ACCEL = 1.9;
const BRAKE = 2.6;
const HEADWAY = 1.25;
const STAND = 1.9;
const HARD = 9;
const RING = 32;
const MASK = RING - 1;
const HELD = 1;
const INBOUND = 2;
const HALF_W = 0.98;
/** A bus: half its length, how far its front door is before its middle, how briskly it pulls away, and how long it stands with its doors open (seconds, plus up to DWELL_MORE). */
const BUS_HALF = 6.3;
/** How far from the place itself a car for hire may stop, metres. */
const CURB_R = 110;
const BUS_DOOR = 5;
const BUS_ACCEL = 1.15;
const DWELL = 9;
const DWELL_MORE = 5;
/** The soonest a car that is called is at the curb, seconds: long enough to see it come. */
const SOONEST = 12;
/** How much further than the nearest curb he may be sent, metres, and what each of them counts for, seconds. */
const CURB_MORE = 45;
const WALK_S = 0.4;
/** From how far off a car in his sight may turn into the one he called, metres: there it is a few pixels high. */
const SWAP_M = 90;
/** How far short of the curb it may let him in when the cars before it stand, metres. */
const NEAR_CURB = 13;
/** The road it needs to get over from the next lane, metres; and by how many seconds another car has to be there sooner to take its place. */
const CROSS_M = 45;
const SOONER = 12;
/** A stop is served from the two right-hand lanes a bus can go on in, if they pass it this close, metres (a lane that only turns off may lie between). */
const STOP_NEAR = 17;
/** A bus further out than those moves over for the stop from this far back. */
const STOP_ASK = 170;

/** Something in the road that is not a car of the simulation: Lou, his car, a car left standing. */
export interface Obstacle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  /** Half its length and half its width. */
  hl: number;
  hw: number;
  /** Someone on foot: cars do not squeeze past. */
  foot: boolean;
}

/** Where one car is drawn. */
export interface CarPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

export interface SimOptions {
  cap: number;
  /** How far from the camera cars drive, metres. */
  radius: number;
  seed: number;
  signal: Signal;
  /** Half the length of car `c` (it may differ each time the car comes back). */
  halfOf(c: number, roll: number): number;
  /** Can the camera see this spot? */
  seen(x: number, z: number): boolean;
  onHonk?(c: number, x: number, z: number): void;
  /** How many of the slots, the last ones, are buses, and where they stop (`side` -1: the stops of the southbound buses). */
  buses?: number;
  stops?: ReadonlyArray<{ x: number; z: number; side: 1 | -1 }>;
  /** How many of the slots, those before the buses, are cars for hire: they come when they are sent, drive where they are told and wait there. */
  hire?: number;
  /** Half the length of each of those, where it is not a car's (the airport shuttle's). */
  hireHalf?: readonly number[];
}

export interface TrafficSim {
  readonly cap: number;
  /** 0 not in the world, 1 driving, 2 taken out by somebody (its slot waits for `release`). */
  readonly state: Uint8Array;
  readonly v: Float64Array;
  readonly acc: Float64Array;
  readonly brake: Uint8Array;
  /** -1 left, 1 right: the turn signal. */
  readonly blink: Int8Array;
  /** Metres shoved to the right of its lane. */
  readonly shove: Float64Array;
  readonly half: Float64Array;
  /** When each car drove in. */
  readonly born: Float64Array;
  readonly obstacles: Obstacle[];
  obstacleCount: number;
  /** Those who come with a siren on: whoever has one behind him moves over and slows down. */
  sirens: ReadonlyArray<{ x: number; y: number; z: number; yaw: number; v: number }>;
  busy: number;
  now: number;
  count: number;
  target: number;
  /** One step of STEP seconds, the camera at (x, z). */
  step(x: number, z: number): void;
  /** Empties the roads and fills them again round (x, z), as at time `t`. */
  fill(x: number, z: number, t: number): void;
  /** Fills the roads of a tile that has just come, wherever they are (its road comes into sight at the same moment). */
  fillTile(id: string, x: number, z: number): void;
  pose(c: number, ahead: number, out: CarPose): void;
  segOf(c: number): Seg | null;
  sOf(c: number): number;
  /** Takes the car out of the traffic (Lou drives it now); `release` gives the slot back. */
  take(c: number): void;
  release(c: number): void;
  /** Hit: it drives at `v` (below 0 = backwards) for `secs`. */
  bump(c: number, v: number, secs: number): void;
  /** The first slot that is a bus. */
  readonly bus0: number;
  /** The first slot that is a car for hire. */
  readonly hire0: number;
  /** Puts car for hire `c` on the road, out of sight, on its way to the curb near (x, z). Null when no road leads there from where it could start. */
  send(c: number, x: number, z: number, hx?: number, hz?: number): { x: number; z: number } | null;
  /** Sends one that is on the road on to the curb near (x, z), which may be off the roads that are loaded. False when no way leads there. With
   * (hx, hz) only a curb passed in that direction will do (the airport shuttle's points along its way). */
  guide(c: number, x: number, z: number, hx?: number, hz?: number): boolean;
  /** Metres it has to go (0: it stands there). */
  toGo(c: number): number;
  /** Seconds until it is likely to be there: the road, the lights and the cars before it. */
  eta(c: number): number;
  /** It is nobody's any more: it drives off like any other car. */
  letGo(c: number): void;
  /** One that stands in a lane at (x, z), pointing (hx, hz), drives on from there like any other car; false when there is no such lane or somebody is in the way. */
  join(c: number, x: number, z: number, hx: number, hz: number): boolean;
  /** Its driver goes this many times the road's speed. */
  rush(c: number, times: number): void;
  /** Buses: the stop it stands at with its doors open (an index into `stops`), or -1. */
  readonly atStop: Int32Array;
  /** Buses: somebody rides it, so it never leaves the road; 2 when it has come to the end of the line. */
  readonly ridden: Uint8Array;
  /** Which way somebody at a stop wants to go (`side`), or 0: a bus that is past him and out of sight makes room for the next one. */
  wanted: -1 | 0 | 1;
  panic(x: number, z: number): void;
  honkNear(x: number, z: number, r: number): boolean;
  /** Call before a tile leaves the net and after it left or came. */
  dropTile(id: string): void;
  tilesChanged(fresh?: string): void;
  /** What every car is up to, for the tests and the lab. */
  blocker(c: number): string;
  peek(c: number): { off: number; t: number; dodge: number; ghost: string | null };
  debug(): Array<{ c: number; stuck: number; wait: number; x: number; z: number; rank: number; seg: string; s: number; len: number; why: string }>;
}

export function createTrafficSim(net: LaneNet, opt: SimOptions): TrafficSim {
  const CAP = opt.cap;
  const state = new Uint8Array(CAP);
  const S = new Float64Array(CAP * 2); // where on its segment; the second half are the places still kept in the lane a car is leaving
  const on: (Seg | null)[] = new Array(CAP * 2).fill(null);
  const ahead = new Int32Array(CAP * 2).fill(-1);
  const behind = new Int32Array(CAP * 2).fill(-1);
  const v = new Float64Array(CAP);
  const acc = new Float64Array(CAP);
  const brake = new Uint8Array(CAP);
  const blink = new Int8Array(CAP);
  const half = new Float64Array(CAP).fill(2.4);
  const born = new Float64Array(CAP).fill(-1);
  const eager = new Float64Array(CAP); // times the road's speed
  const rng = new Uint32Array(CAP);
  const route: (Seg | null)[] = new Array(CAP * RING).fill(null);
  const flags = new Uint8Array(CAP * RING);
  const head = new Int32Array(CAP); // ring positions: tail <= head < end
  const tail = new Int32Array(CAP);
  const end = new Int32Array(CAP);
  const off = new Float64Array(CAP); // metres right of its lane while it moves over
  const offFrom = new Float64Array(CAP);
  const offT = new Float64Array(CAP).fill(1); // how far through the move, 0 to 1
  const dodge = new Float64Array(CAP);
  const shove = new Float64Array(CAP);
  const lean = new Float64Array(CAP); // metres to the side for a siren behind it: now, and where it wants to be
  const leanTo = new Float64Array(CAP);
  const wait = new Float64Array(CAP);
  const stuck = new Float64Array(CAP);
  const laneT = new Float64Array(CAP);
  const honkT = new Float64Array(CAP);
  const panicT = new Float64Array(CAP);
  const tootT = new Float64Array(CAP);
  // a bus or a called car that has to change lanes and finds no gap: it waits at the end of its lane, and the one beside it lets it in
  const hangT = new Float64Array(CAP);
  const hung = new Float64Array(CAP);
  const letT = new Float64Array(CAP);
  const bumpT = new Float64Array(CAP);
  const bumpV = new Float64Array(CAP);
  const startT = new Float64Array(CAP); // standing: when its driver has seen that it can go
  const swing = new Float64Array(CAP).fill(9); // going round something: the metres it takes to swing out
  const brakeT = new Float64Array(CAP); // braking: how long the lights stay on at least
  const claimT = new Float64Array(CAP); // when it took the next turn, or when it may again
  const lamp: (Light | null)[] = new Array(CAP).fill(null); // the last light it came to
  const wants: (Seg | null)[] = new Array(CAP).fill(null); // where it would go if there were room
  const greenT = new Float64Array(CAP); // since when its light lets it go
  const claims = new Uint8Array(CAP); // it has the next turn: the ways it needs are marked with its number
  const BUS0 = CAP - (opt.buses ?? 0);
  const HIRE0 = BUS0 - (opt.hire ?? 0);
  const goals: (Goal | null)[] = new Array(CAP).fill(null); // where a car for hire is going
  const called = new Uint8Array(CAP); // it is on its way to him
  const STOPS = opt.stops ?? [];
  const served = new Int32Array(CAP).fill(-1); // the stop a bus was at last
  const atStop = new Int32Array(CAP).fill(-1);
  const doorsT = new Float64Array(CAP); // until when its doors are open
  const ridden = new Uint8Array(CAP);
  const goes = new Uint8Array(CAP); // goes on through a yellow it cannot stop for

  const rnd = (c: number): number => {
    let x = rng[c];
    x = (x + 0x6d2b79f5) >>> 0;
    rng[c] = x;
    let t = Math.imul(x ^ (x >>> 15), 1 | x);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let world = (opt.seed * 2654435761) >>> 0;
  const roll = (): number => {
    world = (world + 0x6d2b79f5) >>> 0;
    let t = Math.imul(world ^ (world >>> 15), 1 | world);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // ------------------------------------------------------------ who is where
  const halfOf = (i: number): number => half[i < CAP ? i : i - CAP];
  const insert = (i: number, seg: Seg, s: number): void => {
    S[i] = s;
    on[i] = seg;
    let a = seg.rear;
    let b = -1;
    while (a >= 0 && S[a] < s) {
      b = a;
      a = ahead[a];
    }
    ahead[i] = a;
    behind[i] = b;
    if (a >= 0) behind[a] = i;
    else seg.front = i;
    if (b >= 0) ahead[b] = i;
    else seg.rear = i;
  };
  const take1 = (i: number): void => {
    const seg = on[i];
    if (!seg) return;
    const a = ahead[i];
    const b = behind[i];
    if (a >= 0) behind[a] = b;
    else seg.front = b;
    if (b >= 0) ahead[b] = a;
    else seg.rear = a;
    on[i] = null;
    ahead[i] = behind[i] = -1;
  };
  const seg0 = (c: number): Seg => route[c * RING + (head[c] & MASK)]!;
  const at = (c: number, i: number): Seg => route[c * RING + (i & MASK)]!;
  const unflag = (c: number, i: number, which: number): void => {
    const k = c * RING + (i & MASK);
    const f = flags[k] & which;
    if (!f) return;
    if (f & HELD) {
      route[k]!.held--;
      if (i < head[c]) route[k]!.over--;
    }
    if (f & INBOUND) route[k]!.inbound -= c >= BUS0 ? 2 : 1;
    flags[k] &= ~which;
  };
  const unclaim = (c: number): void => {
    if (!claims[c]) return;
    for (let i = tail[c]; i < end[c]; i++) {
      const g = route[c * RING + (i & MASK)]!;
      if (g.claim === c) g.claim = -1;
    }
    claims[c] = 0;
  };
  /** Forgets the route from ring position `i` on. */
  const cutRoute = (c: number, i: number): void => {
    unclaim(c);
    for (let j = i; j < end[c]; j++) unflag(c, j, HELD | INBOUND);
    if (i < end[c]) end[c] = i;
  };
  const leave = (c: number, to: 0 | 2): void => {
    if (!state[c]) return;
    if (state[c] === 1) {
      take1(c);
      take1(c + CAP);
      unclaim(c);
      for (let j = tail[c]; j < end[c]; j++) unflag(c, j, HELD | INBOUND);
      sim.count--;
    }
    head[c] = tail[c] = end[c] = 0;
    state[c] = to;
    atStop[c] = served[c] = -1;
    ridden[c] = called[c] = 0;
    goals[c] = null;
  };

  /** Is it the Boulevard, or a way through a junction that stays on it? */
  const onMain = (g: Seg): boolean => {
    for (let i = 0; g.link && i < 4; i++) {
      if (!g.next.length) return false;
      g = g.next[0];
    }
    return !g.link && g.lane !== null && g.lane.main;
  };
  /** Which of these ways a bus takes: straight on along the Boulevard. Null when none of them is that. */
  const busWay = (n: readonly Seg[]): Seg | null => {
    for (let i = 0; i < n.length; i++) if (n[i].alive && n[i].turn === 0 && onMain(n[i])) return n[i];
    return null;
  };
  /** How far a bus gets along the Boulevard from `s` metres into this lane without changing lanes (400 is as far as it looks). */
  const mainRun = (g: Seg, s: number): number => {
    let m = g.len - s;
    for (let i = 0; i < 40 && m < 400; i++) {
      if (!g.next.length) return g.alive ? 400 : m;
      const o = busWay(g.next);
      if (!o) return m;
      m += o.len;
      g = o;
    }
    return Math.min(400, m);
  };

  const extend = (c: number): void => {
    while (end[c] - tail[c] < RING - 2 && end[c] - head[c] < 22) {
      const last = at(c, end[c] - 1);
      const n = last.next;
      if (!n.length) return;
      let pick: Seg | null = null;
      if (n.length === 1) pick = n[0];
      else if (c >= BUS0 && (pick = busPick(n))) {
        // straight on
      } else if (goals[c]) {
        let least = Infinity;
        for (let i = 0; i < n.length; i++) {
          const d = toGo(goals[c]!, n[i], 0);
          if (d < least) {
            least = d;
            pick = n[i];
          }
        }
      }
      if (!pick) {
        let sum = 0;
        for (let pass = 0; pass < 2; pass++) {
          let r = pass ? rnd(c) * sum : 0;
          for (let i = 0; i < n.length; i++) {
            const o = n[i];
            if (!o.alive) continue;
            const to = o.link && o.next.length ? o.next[0].rank : o.rank;
            const w = o.turn === 0 ? (o.turns && !last.turns ? 0.12 : 1) : 0.01 + (o.turn < 0 ? 0.08 : 0.2) * Math.min(1, to / (last.rank || 1));
            if (!pass) sum += w;
            else if (!pick || r > 0) {
              pick = o;
              r -= w;
            }
          }
          if (!sum) break;
        }
        pick ??= n[0];
      }
      const k = c * RING + (end[c] & MASK);
      route[k] = pick;
      flags[k] = 0;
      end[c]++;
    }
  };

  // ------------------------------------------------------------ what stands in the road
  const OBS = 96;
  const obSeg: (Seg | null)[] = new Array(OBS).fill(null);
  const obS = new Float64Array(OBS);
  const obLat = new Float64Array(OBS);
  const obLong = new Float64Array(OBS);
  const obWide = new Float64Array(OBS);
  const obV = new Float64Array(OBS);
  const obFoot = new Uint8Array(OBS);
  const obNext = new Int32Array(OBS);
  const obOwner = new Int32Array(OBS);
  let obN = 0;
  const nearSegs: Seg[] = [];
  const spot: Spot = { x: 0, z: 0, dx: 1, dz: 0, i: 0 };
  /** The place on a polyline nearest a point: metres along it, and how far to its right the point is. */
  const hit = { s: 0.5, lat: 0.5, d: 0.5 };
  const nearest = (seg: Seg, x: number, z: number): void => {
    let best = Infinity;
    const p = seg.pts;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i];
      const az = p[i + 1];
      const bx = p[i + 2] - ax;
      const bz = p[i + 3] - az;
      const l2 = bx * bx + bz * bz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / l2));
      const gx = x - ax - bx * t;
      const gz = z - az - bz * t;
      const d2 = gx * gx + gz * gz;
      if (d2 >= best) continue;
      best = d2;
      const l = Math.sqrt(l2);
      hit.s = seg.cum[i / 2] + l * t;
      hit.lat = (-gx * bz + gz * bx) / l;
      spot.dx = bx / l;
      spot.dz = bz / l;
    }
    hit.d = Math.sqrt(best);
  };
  const place = (x: number, y: number, z: number, vx: number, vz: number, yaw: number, hl: number, hw: number, foot: boolean, owner: number): void => {
    const n = net.near(x, z, hl + 2, nearSegs);
    for (let i = 0; i < n && obN < OBS; i++) {
      const g = nearSegs[i];
      nearest(g, x, z);
      if (Math.abs(g.ys[0] - y) > 2.6 && Math.abs(g.ys[g.ys.length - 1] - y) > 2.6) continue;
      const cs = Math.abs(Math.sin(yaw) * spot.dx + Math.cos(yaw) * spot.dz);
      const sn = Math.sqrt(Math.max(0, 1 - cs * cs));
      const long = cs * hl + sn * hw;
      const wide = sn * hl + cs * hw;
      if (hit.d > wide + HALF_W + 1.4 + long * (hit.s <= 0 || hit.s >= g.len ? 1 : 0)) continue;
      if (Math.abs(hit.lat) > wide + HALF_W + 1.4) continue;
      const k = obN++;
      obSeg[k] = g;
      obS[k] = hit.s;
      obLat[k] = hit.lat;
      obLong[k] = long;
      obWide[k] = wide;
      obV[k] = Math.max(0, vx * spot.dx + vz * spot.dz);
      obFoot[k] = foot ? 1 : 0;
      obOwner[k] = owner;
      obNext[k] = g.ob;
      g.ob = k;
    }
  };
  const readObstacles = (): void => {
    for (let k = 0; k < obN; k++) {
      obSeg[k]!.ob = -1;
      obSeg[k] = null;
    }
    obN = 0;
    for (let i = 0; i < sim.obstacleCount; i++) {
      const o = sim.obstacles[i];
      place(o.x, o.y, o.z, o.vx, o.vz, o.yaw, o.hl, o.hw, o.foot, -1);
    }
    for (let c = 0; c < CAP; c++) {
      if (state[c] !== 1 || Math.abs(shove[c]) + Math.abs(dodge[c] ? off[c] : 0) < 1.1) continue;
      sim.pose(c, 0, tmp);
      place(tmp.x, tmp.y, tmp.z, Math.sin(tmp.yaw) * v[c], Math.cos(tmp.yaw) * v[c], tmp.yaw, half[c], HALF_W, false, c);
    }
  };

  // ------------------------------------------------------------ looking ahead
  // (objects here and below, not variables: a number a closure writes would be a new object on the heap every time)
  const gap = {
    to: Infinity, // bumper to bumper to what is ahead
    v: 0.5, // its speed
    who: -1, // a car, or -2 for an obstacle, -1 nothing
    ob: -1,
    far: 0.5, // how far the car looks
  };
  const consider = (to: number, speed: number, who: number, ob: number): void => {
    if (to >= gap.to) return;
    gap.to = to;
    gap.v = speed;
    gap.who = who;
    gap.ob = ob;
  };
  /** Is this obstacle in the way of car `c`? `margin` widens it. */
  const inWay = (c: number, k: number, lat: number): boolean => obOwner[k] !== c && Math.abs(obLat[k] - lat) < obWide[k] + HALF_W + (obFoot[k] ? 0.7 : 0.25);
  const seeObstacles = (c: number, g: Seg, d: number, from: number): void => {
    for (let k = g.ob; k >= 0; k = obNext[k]) {
      if (!inWay(c, k, off[c] + shove[c])) continue;
      if (d + obS[k] < from) continue; // it is behind us
      consider(d + obS[k] - obLong[k] - half[c], obV[k], -2, k);
    }
  };
  /** Two lanes that become one, `d` metres ahead: whoever is nearer to the end goes first, and the other falls in behind him before the lanes meet. */
  const merge = (c: number, g: Seg, d: number): void => {
    const left = d + g.len;
    for (let f = 0; f < g.joins.length; f++) {
      const o = g.joins[f];
      for (let q = o.rear; q >= 0; q = ahead[q]) {
        const his = o.len - S[q];
        if (q % CAP === c || his > left || (his === left && q > c)) continue;
        consider(Math.max(left - his - halfOf(q) - half[c], left - g.joinAt[f] - half[c] - 1), v[q % CAP], q % CAP, -1);
        break;
      }
    }
  };
  const look = (c: number): void => {
    const far = gap.far;
    gap.to = Infinity;
    gap.who = -1;
    gap.ob = -1;
    const s = S[c];
    const hl = half[c];
    const cur = seg0(c);
    let a = ahead[c];
    if (a >= 0 && a % CAP === c) a = ahead[a];
    if (a >= 0) consider(S[a] - s - halfOf(a) - hl, v[a % CAP], a % CAP, -1);
    for (let f = 0; f < cur.forks.length; f++) {
      const g = cur.forks[f];
      for (let o = g.rear; o >= 0 && S[o] - halfOf(o) < cur.forkTo[f]; o = ahead[o])
        if (S[o] > s || (S[o] === s && o < c)) {
          consider(S[o] - s - halfOf(o) - hl, v[o % CAP], o % CAP, -1);
          break;
        }
    }
    if (on[c + CAP] && Math.abs(off[c] - offFrom[c]) < 2.3) {
      // still half in the lane it leaves: what is ahead there counts
      const b = ahead[c + CAP];
      if (b >= 0 && b % CAP !== c) consider(S[b] - S[c + CAP] - halfOf(b) - hl, v[b % CAP], b % CAP, -1);
    }
    if (cur.joins.length) merge(c, cur, -s);
    if (cur.ob >= 0) seeObstacles(c, cur, -s, 0.5);
    let d = cur.len - s;
    for (let i = head[c] + 1; i < end[c] && d < far && gap.to > d - hl; i++) {
      const g = at(c, i);
      const o = g.rear;
      if (o >= 0 && o % CAP !== c) consider(d + S[o] - halfOf(o) - hl, v[o % CAP], o % CAP, -1);
      for (let f = 0; f < g.forks.length; f++) {
        const r = g.forks[f].rear;
        if (r >= 0 && r % CAP !== c && S[r] - halfOf(r) < g.forkTo[f]) consider(d + S[r] - halfOf(r) - hl, v[r % CAP], r % CAP, -1);
      }
      if (g.joins.length) merge(c, g, d);
      if (g.ob >= 0) seeObstacles(c, g, d, 0.5);
      d += g.len;
    }
  };

  /** Has this car leave to cross the next junction on its way? */
  const cleared = (c: number): boolean => {
    for (let i = head[c] + 1; i < end[c]; i++) if (at(c, i).conflicts.length) return (flags[c * RING + (i & MASK)] & HELD) > 0;
    return true;
  };

  /** Does somebody who has stood far longer wait at the same green to drive way `o`? He sets off first: one slow turner could take his whole green. */
  const older = (c: number, o: Seg, deep: number): boolean => {
    for (let n = 0; n < o.prev.length; n++) {
      const p = o.prev[n];
      const q = p.front;
      if (q >= 0) {
        if (q >= CAP || q === c || v[q] > 1 || stuck[q] < 50 || stuck[q] < stuck[c] + 8 || p.len - S[q] - half[q] > 4 || sim.now - greenT[q] > 30) continue;
        for (let i = head[q] + 1; i < end[q] && i <= head[q] + 4; i++) if (at(q, i) === o) return true;
      } else if (deep > 0 && older(c, p, deep - 1)) return true;
    }
    return false;
  };
  /** Is somebody who goes first about to drive way `o`? He is near it, free to go, and it lies on his route. */
  const coming = (c: number, o: Seg, d: number, deep: number): boolean => {
    for (let n = 0; n < o.prev.length; n++) {
      const p = o.prev[n];
      const f = p.front;
      if (f >= 0) {
        const q = f % CAP;
        const left = d + p.len - S[f] - half[q];
        if (f < CAP && q !== c && (v[q] > 1.5 ? left < 5 + v[q] * 3.5 : left < 3 && sim.now - greenT[q] < 3)) {
          for (let i = head[q] + 1; i < end[q] && i <= head[q] + 4; i++) if (at(q, i) === o) return !lightStops(q, o);
        }
      } else if (deep > 0 && p.len < 25 && coming(c, o === p ? o : p, d + p.len, deep - 1)) return true;
    }
    return false;
  };
  /** Does a light hold car `q` before way `o`? */
  const lightStops = (q: number, o: Seg): boolean => {
    for (let i = head[q]; i < end[q]; i++) {
      const g = at(q, i);
      if (g === o) return false;
      for (let n = 0; n < g.lights.length; n++)
        if ((i > head[q] || g.lights[n].s > S[q] + half[q] - 0.35) && lampNow[g.lights[n].phase * 5 + g.lights[n].stage] !== 'g' && !goes[q]) return true;
    }
    return false;
  };

  /** Is somebody on way `o`, or about to be, who has not yet left the part of it that lies across ours (`past`: laneGraph.ts)? */
  const inTheWay = (o: Seg, past: number): boolean => {
    let n = o.held;
    if (n > 0 && past < o.len) {
      if (o.len - BUS_HALF - 0.5 > past) n -= o.over;
      for (let q = o.front; q >= 0 && S[q] - halfOf(q) - 0.5 > past; q = behind[q]) n--;
    }
    return n > 0;
  };
  /**
   * Does way `o` leave the lane this car has just left? Whoever has leave to drive it and is not on it yet stands behind this car and can do nothing before
   * it is gone: waiting for him was for ever (an airport shuttle behind a car on Tropicana, 12-27).
   */
  const sameStart = (c: number, o: Seg): boolean => {
    const cur = seg0(c);
    return cur.link && o.link && cur !== o && cur.prev[0] === o.prev[0];
  };
  /** Has somebody on way `o` itself still to leave the part of it that lies across ours? */
  const onIt = (o: Seg, past: number): boolean => {
    for (let q = o.rear; q >= 0; q = ahead[q]) if (S[q] - halfOf(q) - 0.5 <= past) return true;
    return false;
  };

  /**
   * Has somebody asked for way `o` whom this car has to let go? One with no room behind the junction holds his place there against those who want it as well;
   * whoever only crosses goes on (one car for the full Sands Avenue kept the Boulevard standing at its green).
   */
  const asked = (c: number, o: Seg): boolean => {
    const q = o.claim;
    if (q < 0 || q === c) return false;
    const w = wants[q];
    if (!w) return true;
    for (let i = head[c]; i < end[c] && i <= head[c] + 6; i++) if (at(c, i) === w) return true;
    return false;
  };

  /** The way through a junction that starts at ring position `i`: is it free, and is there room behind it? 0 yes, 1 a car is in the way, 2 no room. */
  /** Will the light let a car go `after` seconds from now? */
  const greenAt = (l: Light, after: number): boolean => opt.signal(l.phase, sim.now + after, l.stage) === 'g';
  /** How many cars are on that stretch, or stand and crawl there. */
  const carsOn = (g: Seg, from: number, to: number, still: boolean): number => {
    let n = 0;
    for (let o = g.rear; o >= 0; o = ahead[o]) if (S[o] > from && S[o] < to && (!still || v[o % CAP] < 3)) n++;
    return n;
  };

  /** What every light shows in this step: by phase and stage. */
  const lampNow: ('g' | 'y' | 'r')[] = new Array(10).fill('r');
  const readLamps = (): void => {
    for (let i = 0; i < 10; i++) lampNow[i] = opt.signal(i < 5 ? 0 : 1, sim.now, (i % 5) as 0 | 1 | 2 | 3 | 4);
  };
  let chainEnd = 0;
  let chainLit = false;
  let chainRoom = false;
  let chainGives = false; // part of it gives way to others
  const free = (c: number, i: number): 0 | 1 | 2 => {
    let j = i;
    // its light has changed since it drove past: nobody comes any more
    const l = lamp[c];
    const last = l !== null && at(c, i).phase === l.phase && lampNow[l.phase * 5 + l.stage] !== 'g';
    let clash = false;
    const fresh = l !== null && stuck[c] < 80;
    chainLit = chainGives = false;
    let room = Infinity;
    let past = 0;
    let need = half[c] * 2 + 1.6;
    for (; j < end[c]; j++) {
      const g = at(c, j);
      const k = c * RING + (j & MASK);
      if (g.phase >= 0) chainLit = true;
      if (g.yields) chainGives = true;
      if (!(flags[k] & HELD))
        for (let n = 0; n < g.conflicts.length; n++) {
          const o = g.conflicts[n];
          if (sameStart(c, o)) {
            if (onIt(o, g.past[n])) {
              clash = true;
              break;
            }
            continue;
          }
          if (inTheWay(o, g.past[n]) || asked(c, o)) {
            clash = true;
            break;
          }
          if (!last && !claims[c] && ((g.yields && !o.yields && coming(c, o, 0, 2)) || (fresh && older(c, o, 1)))) {
            clash = true;
            break;
          }
        }
      const r = g.rear;
      if (r >= 0 && r % CAP !== c && room === Infinity) room = past + S[r] - halfOf(r) + (v[r % CAP] * v[r % CAP]) / 7;
      // a queue on the way that parts from this one: its last car still stands across both
      for (let n = 0; n < g.forks.length; n++) {
        const q = g.forks[n].rear;
        if (q >= 0 && q % CAP !== c && S[q] - halfOf(q) < g.forkTo[n]) room = Math.min(room, past + S[q] - halfOf(q) + (v[q % CAP] * v[q % CAP]) / 7);
      }
      if (rests(c, j, at(c, i))) {
        // it can wait here: is there room for it and for those already on their way?
        const r1 = g.rear;
        const l = g.lights.length ? g.lights[g.lights.length - 1] : null;
        const flows = !l || ((r1 < 0 || v[r1 % CAP] > 4) && lampNow[l.phase * 5 + l.stage] === 'g' && opt.signal(l.phase, sim.now + 3 + (past + g.len) / Math.max(5, v[c]), l.stage) === 'g');
        if (room === Infinity) room = past + g.len + 1e3;
        if (!flows) {
          // whoever is on it may have to stop at its end: then they stand nose to tail from there
          let stood = past + g.len - g.hold;
          for (let o = r1; o >= 0; o = ahead[o]) stood -= halfOf(o) * 2 + 2;
          if (stood < room) room = stood;
        }
        room -= past + g.clear;
        const others = flags[k] & INBOUND ? g.inbound - (c >= BUS0 ? 2 : 1) : g.inbound;
        room -= others * 7.2;
        // a short piece before the next light, and nobody on it: it fits if it is no longer than the piece
        if (r1 < 0 && others <= 0 && !chainLit) need -= 1.6;
        break;
      }
      // a light of the same green on the way through: it has to make that one too
      if (!g.link && g.lights.length) {
        const m = g.lights[g.lights.length - 1];
        if (opt.signal(m.phase, sim.now + 1 + (past + g.len) / Math.max(8, v[c]), m.stage) !== 'g') clash = true;
      }
      past += g.len;
    }
    chainEnd = Math.min(j, end[c] - 1);
    chainRoom = room >= need;
    if (clash) return 1;
    return chainRoom ? 0 : 2;
  };
  /** Can it stand on the piece at ring position `j`, out of everybody's way, after the junction that starts with `from`? */
  const rests = (c: number, j: number, from: Seg): boolean => {
    const g = at(c, j);
    // between the two lines of one junction only once it has waited long: then half the way on this green beats none
    return !g.link && !g.inner && g.len - g.hold >= half[c] * 2 + 0.2 + g.clear && !(stuck[c] < 30 && j < end[c] - 2 && through(g, from));
  };
  /** A stretch of a car or two between two lines of one junction, on the same green: nobody plans to stop on it. */
  const through = (g: Seg, from: Seg): boolean => g.len < 20 && g.lights.length > 0 && from.phase >= 0 && g.lights[g.lights.length - 1].phase === from.phase;
  const ahd = { d: 0.5, w: 0.5 }; // numbers handed over here are not wrapped up for the garbage collector
  /** Would a car whose nose is `ahd.d` metres before the end of its stretch `i`, at `ahd.w`, find the next line of the same junction red? */
  const late = (c: number, i: number, phase: number): boolean => {
    let d = ahd.d;
    const w = ahd.w;
    for (let j = i + 1; j < end[c] && d < 75; j++) {
      const g = at(c, j);
      if (!g.link && (g.len >= 20 || (stuck[c] >= 30 && g.rear < 0 && rests(c, j, g)))) return false;
      if (g.lights.length) {
        const m = g.lights[g.lights.length - 1];
        return m.phase === phase && opt.signal(phase, sim.now + (w < 4 ? 2 : 0) + (d + m.s) / Math.max(7, w), m.stage) !== 'g';
      }
      d += g.len;
    }
    return false;
  };
  const grant = (c: number, i: number): void => {
    for (let j = i; j <= chainEnd; j++) {
      const k = c * RING + (j & MASK);
      const g = route[k]!;
      if (j === chainEnd && !g.link && !g.inner) {
        if (!(flags[k] & INBOUND)) {
          flags[k] |= INBOUND;
          g.inbound += c >= BUS0 ? 2 : 1;
        }
      } else if (!(flags[k] & HELD)) {
        flags[k] |= HELD;
        g.held++;
      }
    }
  };

  const honk = (c: number): void => {
    if (sim.now < honkT[c]) return;
    honkT[c] = sim.now + 5;
    sim.pose(c, 0, tmp);
    opt.onHonk?.(c, tmp.x, tmp.z);
  };

  // ------------------------------------------------------------ moving over
  let sideSeg: Seg | null = null;
  const side = { s: 0.5, lat: 0.5 };
  const beside = (c: number, dir: -1 | 1): boolean => {
    const cur = seg0(c);
    const lane = cur.lane;
    const to = lane ? (dir > 0 ? lane.right : lane.left) : null;
    sideSeg = null;
    if (!to || cur.link || cur.inner) return false;
    along(cur.pts, cur.cum, S[c], spot);
    const x = spot.x;
    const z = spot.z;
    let best = 6;
    for (let i = 0; i < to.segs.length; i++) {
      const g = to.segs[i];
      if (g.link || g.inner || g.len < 20 || x < g.minX - 6 || x > g.maxX + 6 || z < g.minZ - 6 || z > g.maxZ + 6) continue;
      nearest(g, x, z);
      if (hit.d < best && hit.s > half[c] + 4 && hit.s < g.len - half[c] - 2) {
        best = hit.d;
        sideSeg = g;
        side.s = hit.s;
        side.lat = hit.lat;
      }
    }
    return sideSeg !== null && Math.abs(side.lat) > 2;
  };
  /** Is there a place for car `c` beside it? Returns the room ahead there, or -1. */
  const roomBeside = (c: number, tight: boolean): number => {
    const g = sideSeg!;
    if (g.inbound > 0 && side.s < 26) return -1;
    let a = g.rear;
    let b = -1;
    while (a >= 0 && S[a] < side.s) {
      b = a;
      a = ahead[a];
    }
    const hl = half[c];
    if (b >= 0) {
      const w = v[b % CAP];
      const gap = side.s - S[b] - hl - halfOf(b);
      if (gap < 1.6 + (tight ? 0.5 : 0.9) * w + Math.max(0, w * w - v[c] * v[c]) / 5) return -1;
    } else if (side.s < 40) {
      // somebody may be about to drive in behind
      for (let i = 0; i < g.prev.length; i++) {
        const o = g.prev[i].front;
        if (o >= 0 && g.prev[i].len - S[o] + side.s - hl - halfOf(o) < 3 + v[o % CAP] * 1.6) return -1;
      }
    }
    for (let k = g.ob; k >= 0; k = obNext[k]) if (obOwner[k] !== c && Math.abs(obLat[k]) < obWide[k] + HALF_W + 0.4 && obS[k] > side.s - 8 && obS[k] < side.s + 22) return -1;
    const room = a >= 0 ? S[a] - side.s - hl - halfOf(a) : g.len - side.s + 40;
    return room > 1.8 + v[c] * 0.5 ? room : -1;
  };
  const moveOver = (c: number, dir: -1 | 1): void => {
    const old = seg0(c);
    const s = S[c];
    cutRoute(c, head[c] + 1);
    unclaim(c);
    take1(c + CAP);
    // what it still holds behind it is let go: a car that moves over is well clear of the junction
    while (tail[c] < head[c]) unflag(c, tail[c]++, HELD | INBOUND);
    unflag(c, head[c], HELD | INBOUND);
    take1(c);
    insert(c + CAP, old, s);
    insert(c, sideSeg!, side.s);
    const k = c * RING + (head[c] & MASK);
    route[k] = sideSeg;
    flags[k] = 0;
    off[c] = offFrom[c] = off[c] + side.lat;
    offT[c] = 0;
    dodge[c] = 0;
    blink[c] = dir;
    laneT[c] = sim.now + 7 + rnd(c) * 6;
    goes[c] = 0;
    extend(c);
  };

  // ------------------------------------------------------------ one car, one step
  const pull = { a: 0.5, w: 0.5, top: 0.5, to: 0.5, lead: 0.5, k: ACCEL, stand: STAND };
  /** The intelligent driver model: how hard a car at `w` that wants `top` pulls or brakes (`a`, if that is less) `to` metres behind something that goes at `lead`. */
  const idm = (): void => {
    const w = pull.w;
    const want = pull.stand + Math.max(0, w * HEADWAY + (w * (w - pull.lead)) / (2 * Math.sqrt(ACCEL * BRAKE)));
    const r = want / Math.max(0.2, pull.to);
    const f = w / Math.max(1, pull.top);
    pull.a = Math.min(pull.a, pull.k * (1 - f * f * f * f - r * r));
  };
  /** Is somebody coming up behind with a siren on? To the side then, out of his way. */
  const hearSiren = (c: number): void => {
    const was = leanTo[c];
    leanTo[c] = 0;
    if (!sim.sirens.length || c >= BUS0) return;
    const g = seg0(c);
    if (g.inner) return;
    along(g.pts, g.cum, S[c], spot);
    for (const s of sim.sirens) {
      const sn = Math.sin(s.yaw);
      const cs = Math.cos(s.yaw);
      const dx = spot.x - s.x;
      const dz = spot.z - s.z;
      const to = dx * sn + dz * cs;
      const lat = dz * sn - dx * cs; // how far to the right of him it is
      if (to < -3 || to > 55 || Math.abs(lat) > 4.5 || spot.dx * sn + spot.dz * cs < 0.75 || s.v < 5) continue;
      leanTo[c] = was || (lat > -0.6 ? 1 : -1); // (and stays on the side it chose)
      return;
    }
  };
  const drive = (c: number): void => {
    const dt = STEP;
    let cur = seg0(c);
    if ((tick + c) % 8 === 0) hearSiren(c);
    if (lean[c] !== leanTo[c]) {
      const most = Math.min(1.5, v[c] * 0.3) * dt; // (nobody slides sideways where he stands)
      lean[c] += Math.max(-most, Math.min(most, leanTo[c] - lean[c]));
    }
    const hl = half[c];
    const w = v[c];
    const far = 14 + w * 1.6 + (w * w) / 3.6;
    extend(c);
    gap.far = far;
    look(c);
    const push = sim.now < bumpT[c];
    const k0 = eager[c];
    const top = (S[c] - hl > cur.eased ? cur.ease : cur.speed) * k0 * (leanTo[c] ? 0.55 : 1);
    // IDM: free road and what is ahead
    pull.w = w;
    pull.top = top;
    pull.lead = gap.v;
    pull.to = gap.who === -2 && gap.v < 1 && !dodge[c] && offT[c] >= 1 ? gap.to - 3.2 : gap.to;
    // every driver has a way of his own: how close he stops, how briskly he pulls away
    const own = (k0 * 997) % 1;
    const own2 = (k0 * 7919) % 1;
    const roomy = cur.len > 30 && S[c] > hl + 9; // (its tail keeps clear of the junction behind it)
    pull.k = c >= BUS0 ? BUS_ACCEL : ACCEL * (0.82 + own2 * 0.42);
    pull.stand = STAND + (roomy && gap.who >= 0 ? own * 1.9 - 0.6 : gap.who === -2 && dodge[c] ? -1.4 : 0);
    pull.a = pull.k * (1 - (w / Math.max(1, top)) ** 4);
    // room to swing out is kept behind something that just stands there
    if (gap.who !== -1) idm();
    // no harder than it takes: somebody who comes in close ahead at the same speed is let go, not braked for with all four wheels
    if (gap.who >= 0 && pull.a < -3.5) {
      const over = Math.max(0, w - gap.v);
      pull.a = Math.max(pull.a, -Math.max(3.5, (over * over) / (1.4 * Math.max(0.3, gap.to - 0.8))));
    }
    pull.stand = STAND;
    pull.lead = 0;
    let a = pull.a;
    // slower stretches ahead
    let d = cur.len - S[c];
    for (let i = head[c] + 1; i < end[c] && d < far; i++) {
      const g = at(c, i);
      const lim = g.speed * k0;
      if (lim < w) a = Math.min(a, (lim * lim - w * w) / (2 * Math.max(0.6, d)));
      d += g.len;
    }
    // the light
    let wall = Infinity; // how far its nose may go
    let red = false;
    let lit = Infinity;
    let litAt = 0;
    d = -S[c] - hl;
    for (let i = head[c]; i < end[c] && d < far + 30 && lit === Infinity; i++) {
      const g = at(c, i);
      for (let n = 0; n < g.lights.length; n++) {
        const to = d + g.lights[n].s;
        if (to < -0.35) continue;
        let now = lampNow[g.lights[n].phase * 5 + g.lights[n].stage];
        lamp[c] = g.lights[n];
        // too late for the second line of the same junction: it stops at the first one, not between the two in everybody's way
        if (now === 'g' && !goes[c] && !(to < 3.5 && w < 3 && cleared(c))) {
          ahd.d = to + g.len - g.lights[n].s;
          ahd.w = w;
          if (late(c, i, g.lights[n].phase)) now = 'y';
        }
        lit = to;
        litAt = i;
        if (now === 'g') goes[c] = 0;
        else if (now === 'y' && wait[c] > 2 && to < 2) goes[c] = 1; // it has waited in front all through the green: it turns now
        else {
          const need = (w * w) / (2 * Math.max(0.1, to));
          if (now === 'y' && (goes[c] || need > 3.4)) goes[c] = 1;
          else {
            goes[c] = 0;
            red = true;
            wall = to;
          }
        }
        break;
      }
      d += g.len;
    }
    const halt = c >= BUS0 ? busHalt(c) : goals[c] ? goalHalt(c) : Infinity; // its next stop, metres its nose may still go
    // the next junction it has no leave to cross
    d = cur.len - S[c] - hl;
    let turn = 0;
    let first: Seg | null = null; // the first way after the light
    let rest = -1; // the end of the last place between the light and here where it can stand
    let blocked: 0 | 1 | 2 | 3 = 0;
    for (let i = head[c] + 1; i < end[c] && d < 70 + far; i++) {
      const g = at(c, i);
      if (!turn && g.turn !== 0 && d < 38) turn = g.turn;
      if (!first && i > litAt && lit < Infinity && (g.link || g.conflicts.length)) first = g;
      if (g.conflicts.length && !(flags[c * RING + (i & MASK)] & HELD)) {
        const stop = lit < d && d - lit < 50 ? (rest >= 0 ? rest : lit) : d - at(c, i - 1).hold;
        const ask = g.yields ? 7 + w * 0.9 : 9 + w * 5;
        if (stop < ask && !(red && litAt < i) && halt > stop) {
          blocked = free(c, i);
          wants[c] = chainRoom ? null : at(c, chainEnd);
          // nobody asks past a car that still has to ask itself: he would sit on the way through without using it
          if (blocked === 0 && gap.who >= 0 && gap.to < stop && !cleared(gap.who)) blocked = 3;
          if (blocked === 0 && chainEnd >= end[c] - 1 && end[c] - tail[c] >= RING - 2 && at(c, chainEnd).link) blocked = 2;
          if (blocked === 0) {
            grant(c, i);
            // (a piece it only comes to stand on is asked for again every step: that is no reason to lose its turn at what comes after it)
            if (i !== chainEnd || g.link) {
              unclaim(c);
              wait[c] = 0;
            }
            if (first && rests(c, i, first)) rest = d + g.len - g.hold;
            d += g.len;
            continue;
          }
          if (w < 1 && stop < 4) {
            wait[c] += dt;
            // (those already on their way when it asked still drive over the place it wants: that is no reason to give up its turn)
            if (claims[c] && ((!chainRoom && stuck[c] < 40 && sim.now > claimT[c] + 4) || sim.now > claimT[c] + (stuck[c] > 60 ? 17 : 8))) {
              unclaim(c);
              claimT[c] = sim.now + 5;
            }
            // (a bus needs a gap twice as long as the cars that keep filling it: after a while it asks for the way before there is room)
            if ((blocked === 1 && chainRoom || stuck[c] >= 40 && !chainLit) && !claims[c] && sim.now > claimT[c] && (chainLit ? (chainGives ? sim.now - greenT[c] > (stuck[c] >= 60 ? 1 : (lamp[c]?.stage ?? 0) % 2 ? 5 : stuck[c] < 45 ? 16 : 11) : wait[c] > 4) : wait[c] > 9)) {
              let other = false;
              for (let j = i; j <= chainEnd && !other; j++) {
                const q = at(c, j);
                // who has stood longest goes first
                if (q.claim >= 0 && stuck[q.claim] >= stuck[c]) other = true;
                for (let n = 0; n < q.conflicts.length; n++) if (q.conflicts[n].claim >= 0 && stuck[q.conflicts[n].claim] >= stuck[c]) other = true;
              }
              if (!other) {
                for (let j = i; j <= chainEnd; j++) {
                  const q = at(c, j);
                  if (q.claim >= 0) unclaim(q.claim);
                  for (let n = 0; n < q.conflicts.length; n++) if (q.conflicts[n].claim >= 0) unclaim(q.conflicts[n].claim);
                }
                claims[c] = 1;
                claimT[c] = sim.now;
                for (let j = i; j <= chainEnd; j++) if (at(c, j).conflicts.length) at(c, j).claim = c;
              }
            }
            if (wait[c] > 24) {
              // nothing moves here: another way, if there is one
              wait[c] = claims[c] ? 20 : 6;
              if (!claims[c]) {
                cutRoute(c, head[c] + 1);
                extend(c);
              }
            }
          }
        }
        wall = Math.min(wall, Math.max(stop, stop > -0.6 ? 0 : stop));
        break;
      }
      if (first && rests(c, i, first)) rest = d + g.len - g.hold;
      d += g.len;
    }
    if (sim.now < hangT[c]) {
      hung[c] += dt;
      wall = Math.min(wall, Math.max(0, cur.len - S[c] - hl - 4));
    } else if (hung[c] > 0 && (cur.len - S[c] > 130 || w > 6)) hung[c] = 0;
    if (sim.now < letT[c]) a = Math.min(a, w > 1 ? -1.4 : 0);
    if (red) {
      unclaim(c);
      greenT[c] = sim.now;
    }
    // it gives back a way it was given when the light stops it first
    if (red && w < 14) for (let i = litAt + 1; i < end[c]; i++) unflag(c, i, HELD | INBOUND);
    // and one it cannot use
    else if (stuck[c] > 2 && !cur.link && !cur.inner && tail[c] === head[c] && gap.who >= 0 && gap.to < cur.len - S[c] - hl)
      for (let i = head[c] + 1; i < end[c]; i++) unflag(c, i, HELD | INBOUND);
    pull.a = a;
    if (halt < far) {
      pull.to = Math.max(0.05, halt + STAND - 0.5);
      idm();
    }
    if (wall < far + 30) {
      pull.to = Math.max(0.05, wall + STAND - 0.5 - (red && roomy ? own * 1.1 : 0));
      idm();
    }
    // somebody on foot
    let feet = Infinity;
    for (let i = head[c], e = -S[c] - hl; i < end[c] && e < far; i++) {
      const g = at(c, i);
      for (let n = 0; n < g.feet.length; n++) {
        const f = g.feet[n];
        const to = e + f.s - f.half - 1;
        if (f.until <= sim.now || to < -0.9 || (w * w) / (2 * Math.max(0.1, to)) > 4.5) continue;
        pull.to = Math.max(0.05, to + STAND - 0.4);
        idm();
        feet = Math.min(feet, Math.max(0, to));
      }
      e += g.len;
    }
    a = pull.a;
    if (sim.now < panicT[c]) a = Math.min(a, -7.5);
    a = Math.max(-HARD, a);
    // a moment before the foot is off the brake
    if (w > 0.05 || a < 0.15) startT[c] = sim.now + 0.1 + own2 * 0.7;
    else if (sim.now < startT[c] && !push) a = 0;

    // ---- moving over
    const change = offT[c] < 1;
    const lead = gap.who;
    const stopped = lead === -2 && gap.to < 14 && gap.v < 1.2 && w < 2;
    if (c >= BUS0 && atStop[c] < 0 && !change && !dodge[c] && !stopped && sim.now > laneT[c] && !push && !cur.link && !cur.inner && cur.len - S[c] > hl + 3 && S[c] > hl + 2) {
      const late = stopRight(c);
      const must = late > 0 || mainRun(cur, S[c]) < 130; // its lane is about to leave the Boulevard, or its stop is lanes away: any gap will do
      const dir = must || cur.len - S[c] > hl + 12 ? busSide(c, late) : 0;
      laneT[c] = sim.now + (must ? 0.1 : 0.5 + rnd(c) * 0.3);
      if (dir && halt > 24 && beside(c, dir)) {
        if (roomBeside(c, true) > (must ? 1 : 8)) {
          moveOver(c, dir);
          laneT[c] = sim.now + 2;
          cur = seg0(c);
        } else if (must) askIn(c);
      }
    } else if (goals[c] && !change && !dodge[c] && !stopped && sim.now > laneT[c] && !push && !cur.link && !cur.inner && cur.len - S[c] > hl + 3 && S[c] > hl + 2) {
      const must = cur.len - S[c] < 130;
      const dir = goalSide(c);
      laneT[c] = sim.now + (must ? 0.1 : 0.4);
      if (dir && beside(c, dir) && sideSeg!.alive) {
        if (roomBeside(c, true) > (must ? 1 : 6)) {
          moveOver(c, dir);
          laneT[c] = sim.now + 1.5;
          cur = seg0(c);
        } else if (must) askIn(c);
      }
    } else if (((c < BUS0 && !goals[c]) || stopped) && !change && !dodge[c] && sim.now > laneT[c] && !push && !cur.link && !cur.inner && cur.len - S[c] > 12 + w * 2.6 && S[c] > hl + 2 && w > 0.01 - (stopped ? 1 : 0)) {
      const slow = lead >= 0 && gap.v < top - 3 && gap.to < 12 + w * 2.2;
      const onYellow = wall < 30 || red;
      if (stopped && tootT[c] > 2.4 && gap.to > 3.6) {
        for (const dir of [-1, 1] as const)
          if (beside(c, dir) && roomBeside(c, true) > 6) {
            moveOver(c, dir);
            cur = seg0(c);
            break;
          } else if (sideSeg && tootT[c] > 4) letIn(); // somebody there lets him in
      } else if ((slow || (onYellow && lead >= 0)) && w > 1.5 && gap.to > 8 + Math.max(0, w - gap.v) * 1.6) {
        let bestRoom = Math.min(gap.to, 90) + 12;
        let bestDir: -1 | 1 | 0 = 0;
        for (const dir of [-1, 1] as const) {
          if (!beside(c, dir) || !sideSeg!.alive || cur.alive !== sideSeg!.alive) continue;
          const room = roomBeside(c, false);
          if (room > bestRoom) {
            bestRoom = room;
            bestDir = dir;
          }
        }
        laneT[c] = sim.now + 1.2 + rnd(c);
        if (bestDir && beside(c, bestDir)) {
          moveOver(c, bestDir);
          cur = seg0(c);
        }
      } else laneT[c] = sim.now + 0.4 + rnd(c) * 0.5;
    }
    if (stopped) {
      tootT[c] += dt;
      if (tootT[c] > 1.2) honk(c);
      // the one who sent for it stands in its way: here will do
      if (tootT[c] > 2 && goals[c] && atStop[c] < 0 && obFoot[gap.ob]) atStop[c] = 0;
      // no lane to move to: round it, when nobody comes
      if (tootT[c] > 4.5 && !dodge[c] && !obFoot[gap.ob] && !change) {
        const lat = obLat[gap.ob];
        const need = obWide[gap.ob] + HALF_W + 0.5;
        const left = lat - need;
        const right = lat + need;
        const to = Math.abs(left) <= Math.abs(right) ? left : right;
        if (Math.abs(to) < 4.6 && clearAt(c, gap.to + hl + 4, to)) {
          dodge[c] = to || 0.01;
          // from right behind it he turns the wheel all the way
          swing[c] = Math.max(4, Math.min(9, gap.to - 0.9));
          offFrom[c] = off[c];
          offT[c] = 0;
        }
      }
    } else tootT[c] = Math.max(0, tootT[c] - dt * 0.5);
    if (dodge[c] && offT[c] >= 1 && lead !== -2) {
      // back into the lane once it is past
      let still = false;
      for (let i = Math.max(tail[c], head[c] - 1); i <= head[c] + 1 && i < end[c]; i++)
        for (let k = at(c, i).ob; k >= 0; k = obNext[k]) if (inWay(c, k, 0) && obOwner[k] < 0) still = true;
      if (!still) {
        dodge[c] = 0;
        offFrom[c] = off[c];
        offT[c] = 0;
      }
    }

    // ---- the step itself
    let nv: number;
    if (push) {
      nv = bumpV[c];
      a = 0;
    } else {
      nv = Math.max(0, w + a * dt);
      if (dodge[c]) nv = Math.min(nv, 4);
    }
    let go = nv * dt;
    // never into what is ahead, never over the line
    if (gap.who >= 0) go = Math.min(go, Math.max(0, gap.to - 0.35));
    else if (gap.who === -2 && !push) go = Math.min(go, Math.max(0, gap.to - 0.1));
    if (!push && wall < Infinity) go = Math.min(go, Math.max(0, wall));
    if (!push) go = Math.min(go, feet, Math.max(0, halt));
    if (push && wall < Infinity) go = Math.min(go, Math.max(0, d));
    if (go < 0) {
      // shoved back: as far as the car behind lets it
      const b = behind[c];
      const room = b >= 0 ? S[c] - S[b] - hl - halfOf(b) - 0.35 : S[c] - 0.05;
      go = -Math.min(-go, Math.max(0, room));
      S[c] += go;
      if (on[c + CAP]) S[c + CAP] = Math.max(0, S[c + CAP] + go);
      v[c] = 0;
      acc[c] = 0;
      return;
    }
    if (go < nv * dt - 1e-9) nv = go / dt;
    acc[c] = (nv - w) / dt;
    v[c] = nv;
    // the foot stays on the brake as it rolls to a stop, and does not flutter on and off
    if (nv < 0.25 || a < -0.9) {
      brake[c] = 1;
      brakeT[c] = sim.now + 0.5;
    } else if (nv < 2.5 ? a > 0.15 : a > -0.35 && sim.now > brakeT[c]) brake[c] = 0;
    S[c] += go;
    stuck[c] = nv < 0.2 ? stuck[c] + dt : 0;
    if (offT[c] < 1) {
      // sideways only as it rolls
      const run = dodge[c] ? swing[c] : Math.max(9, nv * 2.4); // (the same to the very end, or it snaps straight at the last foot)
      offT[c] = Math.min(1, offT[c] + go / run);
      const f = offT[c] * offT[c] * (3 - 2 * offT[c]);
      off[c] = offFrom[c] + (dodge[c] - offFrom[c]) * f;
      if (on[c + CAP]) {
        S[c + CAP] += go;
        if (Math.abs(off[c] - dodge[c]) < 0.35 || offT[c] >= 1 || S[c + CAP] > on[c + CAP]!.len) take1(c + CAP);
      }
      if (offT[c] >= 1 && !turn) blink[c] = 0;
    } else blink[c] = turn;
    if (Math.abs(shove[c]) > 0.001 && !push) shove[c] -= shove[c] * Math.min(1, dt * 1.2);
    // ---- on to the next stretch
    while (S[c] > cur.len) {
      if (head[c] + 1 >= end[c]) {
        leave(c, 0); // out over the edge of what is loaded
        return;
      }
      const s = S[c] - cur.len;
      take1(c);
      if (flags[c * RING + (head[c] & MASK)] & HELD) cur.over++;
      head[c]++;
      cur = seg0(c);
      insert(c, cur, s);
      unflag(c, head[c], INBOUND);
    }
    while (tail[c] < head[c]) {
      let gone = S[c];
      for (let i = tail[c] + 1; i < head[c]; i++) gone += at(c, i).len;
      if (gone < hl + 0.4 + at(c, tail[c] + 1).clear) break;
      unflag(c, tail[c]++, HELD | INBOUND);
    }
  };

  // ------------------------------------------------------------ the cars for hire
  /** How far a car for hire may go before it stands where it was sent; `atStop` is 0 while it does. */
  const goalHalt = (c: number): number => {
    const goal = goals[c]!;
    if (atStop[c] >= 0) return 0;
    let e = -S[c];
    for (let i = head[c]; i < end[c] && e < 120; i++) {
      const g = at(c, i);
      for (let k = 0; k < goal.curbs.length; k++) {
        const to = e + goal.curbs[k].s;
        if (goal.curbs[k].seg !== g || to < -1.5) continue;
        // there; or held a few steps short of it by a line of cars, which is as good
        if (v[c] < 0.2 && (to < 0.7 || (to < NEAR_CURB && i === head[c] && stuck[c] > 4))) atStop[c] = 0;
        return to;
      }
      e += g.len;
    }
    return Infinity;
  };
  /** The route from here on is worked out again, but for the junction it is driving through or has the way into. */
  const reroute = (c: number): void => {
    let i = head[c] + 1;
    while (i < end[c] && (at(c, i - 1).link || at(c, i - 1).inner || flags[c * RING + (i & MASK)] & HELD)) i++;
    cutRoute(c, i);
    extend(c);
  };
  /** The best of the places at the curb near (x, z) for a car that is `s` metres into `g`. */
  /** Of these curbs the ones that are passed in the direction (hx, hz), if one is given. */
  const thatWay = (curbs: Curb[], hx = 0, hz = 0): Curb[] =>
    !hx && !hz
      ? curbs
      : curbs.filter((p) => {
          along(p.seg.pts, p.seg.cum, p.s, spot);
          return spot.dx * hx + spot.dz * hz > 0.5;
        });
  const goalFor = (x: number, z: number, g: Seg, s: number, hx = 0, hz = 0): Goal | null => {
    const curbs = thatWay(curbsNear(net, x, z, CURB_R), hx, hz);
    if (curbs.length) {
      // the shuttle's next point is a few hundred metres up the road: the way there on the loaded roads is the way, never a road's end that looks nearer
      if (hx || hz) {
        const sure = routeTo(net, x, z, curbs, Infinity, false);
        sure.hx = hx;
        sure.hz = hz;
        if (toGo(sure, g, s) < Infinity) return sure;
      }
      const goal = routeTo(net, x, z, curbs);
      if (toGo(goal, g, s) < Infinity) return goal;
    }
    const goal = routeTo(net, x, z, []);
    return toGo(goal, g, s) < Infinity ? goal : null;
  };
  let goalsV = -1;
  /** More of the map, or less: the way there may be another one now. */
  const freshGoals = (): void => {
    goalsV = net.version;
    for (let c = HIRE0; c < BUS0; c++) {
      if (state[c] !== 1 || !goals[c] || atStop[c] >= 0) continue;
      goals[c] = goalFor(goals[c]!.x, goals[c]!.z, seg0(c), S[c], goals[c]!.hx, goals[c]!.hz) ?? goals[c];
      reroute(c);
    }
  };

  // ------------------------------------------------------------ the buses' stops
  /** For each lane that passes a stop: which one, and how far along a bus's middle is when its front door is there. */
  const stopsOn = new Map<Seg, number[]>();
  let stopsV = -1;
  /** The lanes further out that pass a stop: a bus there has to move over in time. */
  const passOn = new Map<Seg, number[]>();
  const listStop = (m: Map<Seg, number[]>, g: Seg, i: number, at: number): void => {
    const list = m.get(g);
    if (!list) m.set(g, [i, at]);
    else if (!list.includes(i)) list.push(i, at);
  };
  const holdsBus = (g: Seg): boolean => !g.link && !g.inner && g.len >= BUS_HALF * 2 + 1.5;
  const placeStops = (): void => {
    stopsOn.clear();
    passOn.clear();
    stopsV = net.version;
    for (let i = 0; i < STOPS.length; i++) {
      const p = STOPS[i];
      const n = net.near(p.x, p.z, STOP_NEAR + 9, nearSegs);
      // which of these pass it: `lat` is how far the stop lies to the lane's right
      let curb = Infinity;
      for (let pass = 0; pass < 2; pass++)
        for (let k = 0; k < n; k++) {
          const g = nearSegs[k];
          if (g.link || !g.lane?.main || !g.alive || g.turns) continue;
          nearest(g, p.x, p.z);
          if (hit.lat < -1.5 || hit.d > hit.lat + 3 || spot.dz * p.side > 0) continue;
          if (!pass) {
            curb = Math.min(curb, hit.lat);
            continue;
          }
          if (curb > STOP_NEAR || hit.lat > curb + 20) continue;
          const on = hit.lat < curb + 5.2 ? stopsOn : passOn;
          let at = hit.s - BUS_DOOR;
          let to: Seg | null = g;
          // no room for a bus there, between two lines of a junction: past it
          for (let h = 0, d = 0; to && !holdsBus(to); h++) {
            d += to.len;
            at = 0;
            to = h < 6 && d < 60 ? busWay(to.next) : null;
          }
          if (to) listStop(on, to, i, Math.max(BUS_HALF + 0.6 + to.clear, Math.min(to.len - to.hold - BUS_HALF - 0.4, at)));
        }
    }
  };
  /** Metres to bus `c`'s next stop when it is in a lane too far out for it, or 0. */
  const stopRight = (c: number): number => {
    let e = -S[c];
    for (let i = head[c]; i < end[c] && e < STOP_ASK; i++) {
      const g = at(c, i);
      const near = stopsOn.get(g);
      if (near) for (let n = 0; n < near.length; n += 2) if (near[n] !== served[c] && e + near[n + 1] > 0) return 0;
      const list = passOn.get(g);
      if (list) for (let n = 0; n < list.length; n += 2) if (list[n] !== served[c] && e + list[n + 1] > 0) return e + list[n + 1];
      e += g.len;
    }
    return 0;
  };
  /** How far a bus may go before it has to stand at its next stop (or at the end of the line, with somebody on board). It opens its doors there and shuts them again. */
  const busHalt = (c: number): number => {
    if (atStop[c] >= 0) {
      if (sim.now < doorsT[c]) return 0;
      served[c] = atStop[c];
      atStop[c] = -1;
      stuck[c] = 0;
    }
    let e = -S[c];
    for (let i = head[c]; i < end[c] && e < 120; i++) {
      const g = at(c, i);
      const list = stopsOn.get(g);
      if (list)
        for (let n = 0; n < list.length; n += 2) {
          const to = e + list[n + 1];
          if (list[n] === served[c] || to < -1.5) continue;
          if (to < 0.6 && v[c] < 0.2) {
            atStop[c] = list[n];
            doorsT[c] = sim.now + DWELL + rnd(c) * DWELL_MORE;
            return 0;
          }
          return to;
        }
      e += g.len;
      if (ridden[c] && i === end[c] - 1 && !g.next.length) {
        const to = e - half[c] - 0.5;
        if (to < 0.6 && v[c] < 0.2) ridden[c] = 2;
        return to;
      }
    }
    return Infinity;
  };
  /** Of the lanes a bus may go on in: the one that stays on the Boulevard longest, the right one of two that both do. */
  const busPick = (n: readonly Seg[]): Seg | null => {
    let best: Seg | null = null;
    let bm = -1;
    let bk = 0;
    for (let i = 0; i < n.length; i++) {
      if (!n[i].alive || n[i].turn !== 0 || !onMain(n[i])) continue;
      const m = Math.min(330, mainRun(n[i], 0));
      const k = (n[i].link ? n[i].next[0]?.lane?.k : n[i].lane?.k) ?? 0;
      if (m > bm + 1 || (m > bm - 1 && k < bk)) {
        best = n[i];
        bm = m;
        bk = k;
      }
    }
    return best;
  };
  /** Whoever comes up behind the place beside car `c` slows down for it; and `c` does not drive past its last chance, for 20 seconds. */
  /** The first car behind the place in the lane beside (`sideSeg`, `side.s`) holds back. */
  const letIn = (): void => {
    let b = -1;
    for (let o = sideSeg!.rear; o >= 0 && S[o] + halfOf(o) * 0.3 < side.s; o = ahead[o]) b = o;
    if (b >= 0 && b < CAP && side.s - S[b] < 22) letT[b] = sim.now + 0.3;
  };
  const askIn = (c: number): void => {
    letIn();
    if (hung[c] < 20) hangT[c] = sim.now + 0.3;
  };
  const over = { s: 0.5 };
  /** The lane `n` over from car `c`, to the right or left, where it is level with the car (`over.s` metres along it). */
  const laneOver = (c: number, dir: -1 | 1, n: number): Seg | null => {
    let lane = seg0(c).lane;
    for (let i = 0; i < n && lane; i++) lane = dir > 0 ? lane.right : lane.left;
    if (!lane) return null;
    along(seg0(c).pts, seg0(c).cum, S[c], spot);
    const x = spot.x;
    const z = spot.z;
    let found: Seg | null = null;
    let best = 4 * n + 2;
    for (let i = 0; i < lane.segs.length; i++) {
      const g = lane.segs[i];
      if (g.link || x < g.minX - best || x > g.maxX + best || z < g.minZ - best || z > g.maxZ + best) continue;
      nearest(g, x, z);
      if (hit.d < best) {
        best = hit.d;
        found = g;
        over.s = hit.s;
      }
    }
    return found;
  };
  /** How many lanes over, to the right or left, the nearest one is that goes on along the Boulevard. 9: none. */
  const lanesTo = (c: number, dir: -1 | 1): number => {
    for (let n = 1; n < 7; n++) {
      const g = laneOver(c, dir, n);
      if (!g) break;
      if (mainRun(g, over.s) >= 330) return n;
    }
    return 9;
  };
  /** Which way a car with a goal wants to move over: to the lane from which it is nearest, however many lanes away that is. */
  const goalSide = (c: number): -1 | 0 | 1 => {
    let best = toGo(goals[c]!, seg0(c), S[c]) - 1;
    let to: -1 | 0 | 1 = 0;
    for (const dir of [1, -1] as const)
      for (let n = 1; n < 7; n++) {
        const g = laneOver(c, dir, n);
        if (!g) break;
        const d = g.alive ? toGo(goals[c]!, g, over.s) + (n - 1) * 5 : Infinity;
        if (d < best) {
          best = d;
          to = dir;
        }
      }
    return to;
  };
  /** Which way a bus wants to move over: to the lane that goes on along the Boulevard, however many lanes away that is, and among those to the right-hand one.
   *  `stop`: metres to a stop it is too far out for; then any lane to the right that gets there will do. */
  const busSide = (c: number, stop: number): -1 | 0 | 1 => {
    const mine = mainRun(seg0(c), S[c]);
    const right = beside(c, 1) ? mainRun(sideSeg!, side.s) : -1;
    if (right >= Math.max(mine - 1, 330) || (stop > 0 && right > stop + BUS_HALF * 2)) return 1;
    if (mine >= 330) return 0;
    const r = lanesTo(c, 1);
    const l = lanesTo(c, -1);
    if (r < 9 || l < 9) return r <= l ? 1 : -1;
    const left = beside(c, -1) ? mainRun(sideSeg!, side.s) : -1;
    return left > mine + 1 ? -1 : right > mine + 1 ? 1 : 0;
  };
  /** Puts a bus on the road: out of sight and on its way here, unless `anywhere`. The direction with fewer of them (or with somebody waiting) goes first. */
  const enterBus = (x: number, z: number, anywhere: boolean): boolean => {
    let c = -1;
    let south = 0;
    for (let i = CAP - 1; i >= BUS0; i--)
      if (state[i] === 0) c = i;
      else if (state[i] === 1) south += heading(i) > 0 ? 1 : -1;
    if (c < 0 || !roadN) return false;
    const want = sim.wanted ? -sim.wanted : south > 0 ? -1 : south < 0 ? 1 : roll() < 0.5 ? 1 : -1;
    for (let t = 0; t < 40; t++) {
      const g = roads[Math.floor(roll() * roadN)];
      const s = BUS_HALF + 1 + roll() * (g.len - BUS_HALF * 2 - 2);
      if (!g.lane!.main || g.len < 30 || g.inbound > 0 || mainRun(g, s) < 300) continue;
      if (t < 30 && g.lane!.right?.main) continue; // its stops are along the right-hand lane
      along(g.pts, g.cum, s, spot);
      if (spot.dz * want <= 0) continue;
      const dx = x - spot.x;
      const dz = z - spot.z;
      const d = Math.hypot(dx, dz);
      if (d > opt.radius || (!anywhere && (d < 70 || dx * spot.dx + dz * spot.dz < 0 || (d < opt.radius - 60 && opt.seen(spot.x, spot.z))))) continue;
      let clear = true;
      for (let o = g.rear; o >= 0 && clear; o = ahead[o]) if (Math.abs(S[o] - s) < 17 + (S[o] < s ? v[o % CAP] * 1.4 : 0)) clear = false;
      for (let k = g.ob; k >= 0 && clear; k = obNext[k]) if (Math.abs(obS[k] - s) < 20) clear = false;
      for (let i = BUS0; i < CAP && clear; i++)
        if (state[i] === 1 && heading(i) * want > 0) {
          const o = seg0(i);
          along(o.pts, o.cum, S[i], P);
          if ((P.x - spot.x) ** 2 + (P.z - spot.z) ** 2 < 180 * 180) clear = false;
        }
      if (!clear) continue;
      enter(c, g, s);
      return true;
    }
    return false;
  };
  /** Which way a bus drives: above 0 is south. */
  const heading = (c: number): number => {
    const g = seg0(c);
    return along(g.pts, g.cum, S[c], P).dz;
  };

  /** Nobody else about where car `c` wants to swing out to, `d` metres on and `lat` to the side? */
  const clearAt = (c: number, d: number, lat: number): boolean => {
    for (let t = 0; t <= d + 10; t += 5) {
      sim.pose(c, t, tmp);
      const x = tmp.x - Math.cos(tmp.yaw) * lat;
      const z = tmp.z + Math.sin(tmp.yaw) * lat;
      const n = net.near(x, z, 9, nearSegs);
      for (let i = 0; i < n; i++)
        for (let o = nearSegs[i].rear; o >= 0; o = ahead[o]) {
          const q = o % CAP;
          if (q === c || S[o] > nearSegs[i].len) continue;
          along(nearSegs[i].pts, nearSegs[i].cum, S[o], spot);
          const gx = spot.x - x;
          const gz = spot.z - z;
          const s = Math.abs(gx * Math.cos(tmp.yaw) - gz * Math.sin(tmp.yaw));
          if (s < 2.3 && gx * gx + gz * gz < (half[q] + 5 + v[q] * 3) ** 2) return false;
        }
    }
    return true;
  };

  // ------------------------------------------------------------ coming and going
  const roads: Seg[] = [];
  let sums = new Float64Array(256);
  let roadN = 0;
  let sumAll = 0;
  let listX = NaN;
  let listZ = NaN;
  let listV = -1;
  const fresh = new Map<string, number>();
  const all: Seg[] = [];
  const listRoads = (x: number, z: number): void => {
    listX = x;
    listZ = z;
    listV = net.version;
    if (STOPS.length && stopsV !== listV) placeStops();
    if (goalsV !== listV) freshGoals();
    let n: number;
    if (opt.radius === Infinity) {
      n = 0;
      for (const t of net.tiles.values()) for (let i = 0; i < t.segs.length; i++) all[n++] = t.segs[i];
    } else n = net.near(x, z, opt.radius, all);
    roadN = 0;
    sumAll = 0;
    if (sums.length < n) sums = new Float64Array(n * 2);
    for (let i = 0; i < n; i++) {
      const g = all[i];
      if (!g.alive || g.link || g.inner || g.density <= 0) continue;
      let part = 1;
      if (opt.radius !== Infinity) {
        part = 0;
        for (let q = 0; q < 5; q++) {
          along(g.pts, g.cum, (g.len * (q + 0.5)) / 5, spot);
          if ((spot.x - x) ** 2 + (spot.z - z) ** 2 < opt.radius * opt.radius) part += 0.2;
        }
      }
      if (part <= 0) continue;
      sumAll += (g.density * g.len * part * (g.turns ? 0.15 : 1)) / 100;
      roads[roadN] = g;
      sums[roadN++] = sumAll;
    }
  };
  const enter = (c: number, g: Seg, s: number): void => {
    state[c] = 1;
    born[c] = sim.now;
    sim.count++;
    rng[c] = Math.floor(roll() * 4294967296);
    half[c] = c >= BUS0 ? BUS_HALF : c >= HIRE0 ? (opt.hireHalf?.[c - HIRE0] ?? 2.5) : opt.halfOf(c, roll());
    eager[c] = 0.84 + rnd(c) * 0.32;
    head[c] = tail[c] = 0;
    end[c] = 1;
    route[c * RING] = g;
    flags[c * RING] = 0;
    off[c] = offFrom[c] = dodge[c] = shove[c] = lean[c] = leanTo[c] = wait[c] = stuck[c] = tootT[c] = acc[c] = 0;
    offT[c] = 1;
    brake[c] = goes[c] = 0;
    blink[c] = 0;
    honkT[c] = panicT[c] = bumpT[c] = greenT[c] = claimT[c] = startT[c] = brakeT[c] = -1;
    laneT[c] = sim.now + 1 + rnd(c) * 6;
    claims[c] = 0;
    insert(c, g, s);
    let room = g.len - s - half[c] - 1;
    for (let i = 0; i < g.lights.length; i++) if (g.lights[i].s > s + half[c]) room = Math.min(room, g.lights[i].s - s - half[c] - 1);
    const a = ahead[c];
    if (a >= 0) room = Math.min(room, S[a] - s - half[c] - halfOf(a) - 2);
    v[c] = Math.min(g.speed * eager[c] * 0.95, Math.sqrt(2 * 1.9 * Math.max(0, room)));
    extend(c);
  };
  let slot = 0;
  const tryEnter = (x: number, z: number, anywhere: boolean): boolean => {
    if (!roadN) return false;
    const r = roll() * sumAll;
    let lo = 0;
    let hi = roadN - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (sums[m] < r) lo = m + 1;
      else hi = m;
    }
    return enterOn(roads[lo], x, z, anywhere);
  };
  const enterOn = (g: Seg, x: number, z: number, anywhere: boolean): boolean => {
    const s = 7 + roll() * (g.len - 13);
    if (g.len < 14 || (g.inbound > 0 && s < 25)) return false;
    along(g.pts, g.cum, s, spot);
    const d2 = (spot.x - x) ** 2 + (spot.z - z) ** 2;
    if (d2 > opt.radius * opt.radius) return false;
    if (!anywhere) {
      const d = Math.sqrt(d2);
      const isNew = (fresh.get(g.tile) ?? -1) > sim.now;
      if (d < 45 || (d < (isNew ? 160 : Math.min(opt.radius - 70, 330)) && opt.seen(spot.x, spot.z))) return false;
    }
    for (let o = g.rear; o >= 0; o = ahead[o]) if (Math.abs(S[o] - s) < 11 + (S[o] < s ? v[o % CAP] * 1.4 : 0)) return false;
    if (g.ob >= 0) for (let k = g.ob; k >= 0; k = obNext[k]) if (Math.abs(obS[k] - s) < 14) return false;
    for (let n = 0; n < HIRE0; n++) {
      slot = (slot + 1) % HIRE0;
      if (state[slot] === 0) {
        enter(slot, g, s);
        return true;
      }
    }
    return false;
  };

  // ---- cars for hire
  interface Pick {
    goal: Goal;
    seg: Seg;
    s: number;
    /** The car on the road that becomes his, or -1: an empty place out of his sight. */
    car: number;
    /** Seconds until it is at the curb, and what a longer walk counts for. */
    secs: number;
  }
  /** Is that place far enough off, or behind him, that he does not see one car turn into another? */
  const hidden = (g: Seg, s: number, m: number): boolean => {
    along(g.pts, g.cum, s, spot);
    const far = Math.hypot(spot.x - camX, spot.z - camZ);
    return far >= 45 && (far >= m || !opt.seen(spot.x, spot.z));
  };
  /** How long the first car at the end of that stretch has stood there. */
  const waitsAt = (g: Seg): number => {
    const q = g.front;
    return q >= 0 && q < CAP && g.len - S[q] - half[q] < 8 && stuck[q] > 6 ? stuck[q] : 0;
  };
  /** The same from the lane beside the one the curb is on, when there is road enough left to get across. */
  const timeOver = (way: Goal, g: Seg, s: number): number => {
    const secs = timeTo(way, g, s, greenAt, carsOn, waitsAt);
    if (secs < Infinity || g.link || !g.lane) return secs;
    const { seg, s: stand } = way.curbs[0];
    if (g.lane.right !== seg.lane && g.lane.left !== seg.lane) return secs;
    along(g.pts, g.cum, s, spot);
    const at0 = abreast(seg, spot.x, spot.z);
    return at0 < 0 || stand - at0 < CROSS_M ? secs : timeTo(way, seg, at0, greenAt, carsOn, waitsAt) + 3;
  };
  /** Which car can be at one of these curbs first. */
  const soonest = (x: number, z: number, curbs: readonly Curb[]): Pick | null => {
    let best: Pick | null = null;
    let least = Infinity;
    for (const p of curbs) {
      // a curb a few steps further is as good when the car is there sooner
      const walk = (p.d - curbs[0].d) * WALK_S;
      if (p.d > curbs[0].d + CURB_MORE || walk >= least) break;
      const goal = routeTo(net, x, z, [{ seg: p.seg, s: p.s, d: 0 }], 900);
      const offer = (g: Seg, s: number, car: number): void => {
        const secs = timeOver(goal, g, s);
        const off = walk + (secs < SOONEST ? 10 * (SOONEST - secs) : secs - SOONEST);
        if (!(off < least) || !hidden(g, s, car < 0 ? 250 : SWAP_M)) return;
        if (car < 0) {
          for (let o = g.rear; o >= 0; o = ahead[o]) if (Math.abs(S[o] - s) < 11 + (S[o] < s ? v[o % CAP] * 1.4 : 0)) return;
          for (let k = g.ob; k >= 0; k = obNext[k]) if (Math.abs(obS[k] - s) < 12) return;
        }
        least = off;
        best = { goal, seg: g, s, car, secs: secs + walk };
      };
      for (let i = 0; i < roadN; i++) {
        const g = roads[i];
        if (g.len < 24 || g.inbound > 0 || !goal.from.has(g)) continue;
        for (let s = 7 + roll() * 6; s < g.len - 6; s += 11) offer(g, s, -1);
        for (let o = g.rear; o >= 0; o = ahead[o]) if (o < HIRE0 && state[o] === 1 && !ridden[o] && S[o] > 4 && S[o] < g.len - 4) offer(g, S[o], o);
      }
    }
    return best;
  };
  const putOn = (c: number, p: Pick): void => {
    const pace = p.car < 0 ? -1 : v[p.car];
    if (p.car >= 0) leave(p.car, 0);
    goals[c] = p.goal;
    enter(c, p.seg, p.s);
    if (pace >= 0) v[c] = pace;
    ridden[c] = 1; // it does not go away on its own
  };
  /** The car he called is held up: when another gets to the same curb a good deal sooner, that one is his, and an ordinary car goes on in its place. */
  const hurry = (c: number): void => {
    const g = seg0(c);
    const s = S[c];
    const { x, z, curbs } = goals[c]!;
    if (g.link || !curbs.length || !hidden(g, s, SWAP_M)) return;
    const mine = timeOver(goals[c]!, g, s);
    if (mine < SOONEST + SOONER) return;
    const p = soonest(x, z, curbs);
    if (!p || p.secs > (mine < Infinity ? mine : toGo(goals[c]!, g, s) / 3) - SOONER) return;
    // one that comes along behind it in the same line is not there sooner, whatever the lights promise: his car went back up the road, over and over
    if (goesOver(p.goal, p.seg, g) && !(p.seg === g && p.s > s)) return;
    const pace = v[c];
    const stood = stuck[c];
    leave(c, 0);
    for (let n = 0; n < HIRE0; n++)
      if (state[n] === 0 && s > 4 && s < g.len - 4) {
        enter(n, g, s);
        v[n] = pace;
        stuck[n] = stood; // it was there all along
        born[n] = sim.now - 10;
        break;
      }
    putOn(c, p);
    called[c] = 1;
  };

  const tmp: CarPose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  const P: Spot = { x: 0, z: 0, dx: 1, dz: 0, i: 0 };
  let py = 0;
  /** The point `d` metres on (or back) from a car's middle, along its own route. */
  const point = (c: number, d: number): void => {
    let i = head[c];
    let g = at(c, i);
    let s = S[c] + d;
    while (s > g.len && i + 1 < end[c]) {
      s -= g.len;
      g = at(c, ++i);
    }
    while (s < 0 && i > tail[c]) {
      g = at(c, --i);
      s += g.len;
    }
    along(g.pts, g.cum, s, P);
    const q = P.i;
    const l = g.cum[q + 1] - g.cum[q] || 1;
    py = g.ys[q] + (g.ys[q + 1] - g.ys[q]) * Math.max(0, Math.min(1, (s - g.cum[q]) / l));
    const over = s < 0 ? s : s > g.len ? s - g.len : 0;
    P.x += P.dx * over;
    P.z += P.dz * over;
  };

  let camX = NaN;
  let camZ = NaN;
  let tick = 0;
  const sim: TrafficSim = {
    cap: CAP, bus0: BUS0, hire0: HIRE0, atStop, ridden, wanted: 0, state, v, acc, brake, blink, shove, half, born,
    obstacles: Array.from({ length: 24 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, hl: 0, hw: 0, foot: false })),
    obstacleCount: 0,
    sirens: [],
    busy: 1,
    now: 0,
    count: 0,
    target: 0,
    step(x, z) {
      sim.now += STEP;
      tick++;
      camX = x;
      camZ = z;
      if (listV !== net.version || !((x - listX) ** 2 + (z - listZ) ** 2 < 900)) listRoads(x, z);
      readObstacles();
      readLamps();
      for (let c = 0; c < CAP; c++) if (state[c] === 1) drive(c);
      if (tick % 120 === 0) for (let c = HIRE0; c < BUS0; c++) if (called[c] && state[c] === 1 && goals[c] && atStop[c] < 0) hurry(c);
      // who is far off, or has been stuck out of sight for a minute, goes
      const out = (opt.radius + 40) ** 2;
      for (let c = tick % 10; c < CAP; c += 10) {
        if (state[c] !== 1) continue;
        const g = seg0(c);
        along(g.pts, g.cum, S[c], spot);
        const d2 = (spot.x - x) ** 2 + (spot.z - z) ** 2;
        if (ridden[c]) continue;
        if (d2 > out || (stuck[c] > 75 && d2 > 3600 && !opt.seen(spot.x, spot.z))) leave(c, 0);
        // a bus that is past whoever waits for one, or that has lost the Boulevard, makes room for the next
        else if (c >= BUS0 && d2 > 22500 && (!g.link && !g.lane?.main || (sim.wanted * spot.dz < 0 && (spot.x - x) * spot.dx + (spot.z - z) * spot.dz > 0)) && !opt.seen(spot.x, spot.z)) leave(c, 0);
      }
      if (BUS0 < CAP && tick % 15 === 0) enterBus(x, z, false);
      sim.target = Math.min(HIRE0 - 8, Math.round(sumAll * sim.busy));
      // when much of it stands, fewer drive in until it flows again
      let still = 0;
      for (let c = 0; c < CAP; c++) if (state[c] === 1 && stuck[c] > 20) still++;
      const jam = sim.count > 20 ? still / sim.count : 0;
      if (sim.count < sim.target * (jam < 0.25 ? 1 : Math.max(0.6, 1.5 - jam * 2))) for (let i = 0; i < 6; i++) tryEnter(x, z, false);
      else if (sim.count > sim.target * 1.12 + 4) {
        const c = Math.floor(roll() * HIRE0);
        if (state[c] === 1) {
          const g = seg0(c);
          along(g.pts, g.cum, S[c], spot);
          if (!opt.seen(spot.x, spot.z) && (spot.x - x) ** 2 + (spot.z - z) ** 2 > 3600) leave(c, 0);
        }
      }
    },
    fillTile(id, x, z) {
      listRoads(x, z);
      let mine = 0;
      for (let i = 0; i < roadN; i++) if (roads[i].tile === id) mine += sums[i] - (i ? sums[i - 1] : 0);
      const want = Math.min(HIRE0 - 8, sim.count + Math.round(mine * sim.busy));
      for (let i = 0; i < want * 10 && sim.count < want; i++) {
        const r = roll() * sumAll;
        let k = 0;
        while (k < roadN - 1 && sums[k] < r) k++;
        if (roads[k].tile === id) enterOn(roads[k], x, z, true);
      }
      for (let c = 0; c < CAP; c++) if (state[c] === 1 && born[c] === sim.now) born[c] = sim.now - 10;
    },
    fill(x, z, t) {
      for (let c = 0; c < CAP; c++) if (state[c] === 1) leave(c, 0);
      sim.now = t;
      camX = x;
      camZ = z;
      world = (opt.seed * 2654435761) >>> 0;
      slot = 0;
      readObstacles();
      listRoads(x, z);
      sim.target = Math.min(HIRE0 - 8, Math.round(sumAll * sim.busy));
      for (let i = 0; i < (CAP - BUS0) * 3; i++) enterBus(x, z, true);
      for (let i = 0; i < sim.target * 8 && sim.count < sim.target; i++) tryEnter(x, z, true);
      born.fill(t - 10);
    },
    pose(c, on1, out) {
      const axle = c >= BUS0 ? 3.6 : 1.4;
      point(c, on1 + axle);
      const fx = P.x;
      const fz = P.z;
      const fy = py;
      point(c, on1 - axle);
      const dx = fx - P.x;
      const dz = fz - P.z;
      const l = Math.hypot(dx, dz) || 1;
      let yaw = Math.atan2(dx, dz);
      const side = off[c] + shove[c] + lean[c];
      out.x = (fx + P.x) / 2 + (-dz / l) * side;
      out.z = (fz + P.z) / 2 + (dx / l) * side;
      out.y = (fy + py) / 2;
      out.pitch = Math.atan2(fy - py, l);
      if (offT[c] < 1) {
        const run = dodge[c] ? swing[c] : Math.max(9, v[c] * 2.4);
        yaw -= Math.atan(((dodge[c] - offFrom[c]) * 6 * offT[c] * (1 - offT[c])) / run);
      }
      out.yaw = yaw;
    },
    segOf: (c) => (state[c] === 1 ? seg0(c) : null),
    sOf: (c) => S[c],
    send(c, x, z, hx, hz) {
      if (state[c] !== 0 || !roadN) return null;
      const p = soonest(x, z, thatWay(curbsNear(net, x, z, CURB_R), hx, hz));
      if (!p) return null;
      if (hx || hz) Object.assign(p.goal, { hx, hz }); // (kept when more of the map comes and it looks for its way again)
      putOn(c, p);
      called[c] = 1;
      const at0 = p.goal.curbs[0];
      along(at0.seg.pts, at0.seg.cum, at0.s, spot);
      return { x: spot.x, z: spot.z };
    },
    guide(c, x, z, hx, hz) {
      if (state[c] !== 1) return false;
      const goal = goalFor(x, z, seg0(c), S[c], hx, hz);
      if (!goal) return false;
      goals[c] = goal;
      atStop[c] = -1;
      stuck[c] = 0;
      ridden[c] = 1;
      called[c] = 0;
      reroute(c);
      return true;
    },
    toGo: (c) => (state[c] !== 1 || !goals[c] || atStop[c] >= 0 ? 0 : toGo(goals[c]!, seg0(c), S[c])),
    eta(c) {
      if (state[c] !== 1 || !goals[c] || atStop[c] >= 0) return 0;
      const secs = goals[c]!.curbs.length ? timeOver(goals[c]!, seg0(c), S[c]) : Infinity;
      return secs < Infinity ? secs : sim.toGo(c) / 4.2 + 3;
    },
    rush(c, times) {
      eager[c] = times;
    },
    letGo(c) {
      goals[c] = null;
      called[c] = 0;
      atStop[c] = -1;
      ridden[c] = 0;
      stuck[c] = 0;
    },
    join(c, x, z, hx, hz) {
      if (state[c] !== 0) return false;
      const n = net.near(x, z, 6, nearSegs), long = opt.hireHalf?.[c - HIRE0] ?? 2.5;
      let best: Seg | null = null, s = 0, d = 4.5;
      for (let i = 0; i < n; i++) {
        const g = nearSegs[i];
        if (g.link || g.closed || !g.alive || g.len < 12) continue;
        nearest(g, x, z);
        if (hit.d >= d || hit.s < 1 || hit.s > g.len - 2 || spot.dx * hx + spot.dz * hz < 0.85) continue;
        best = g;
        s = hit.s;
        d = hit.d;
      }
      if (!best) return false;
      for (let o = best.rear; o >= 0; o = ahead[o]) if (Math.abs(S[o] - s) < halfOf(o) + long + (S[o] < s ? 2 + v[o % CAP] : 1.5)) return false;
      goals[c] = null;
      enter(c, best, s);
      v[c] = 0;
      called[c] = ridden[c] = 0;
      return true;
    },
    take(c) {
      leave(c, 2);
    },
    release(c) {
      if (state[c] === 2) state[c] = 0;
    },
    bump(c, speed, secs) {
      if (state[c] !== 1) return;
      bumpV[c] = speed;
      bumpT[c] = sim.now + secs;
      v[c] = Math.max(0, speed);
    },
    panic(x, z) {
      for (let c = 0; c < CAP; c++) {
        if (state[c] !== 1) continue;
        sim.pose(c, 0, tmp);
        const d = Math.hypot(tmp.x - x, tmp.z - z);
        if (d > 40) continue;
        panicT[c] = sim.now + 1.2 + (1 - d / 40) * 1.8;
        if (d < 26 && rnd(c) < 0.55) honk(c);
      }
    },
    honkNear(x, z, r) {
      let best = -1;
      let bd = r;
      for (let c = 0; c < CAP; c++) {
        if (state[c] !== 1 || sim.now < honkT[c]) continue;
        sim.pose(c, 0, tmp);
        const d = Math.hypot(tmp.x - x, tmp.z - z);
        if (d < bd) {
          bd = d;
          best = c;
        }
      }
      if (best < 0) return false;
      honk(best);
      return true;
    },
    dropTile(id) {
      const t = net.tiles.get(id);
      if (!t) return;
      for (let c = 0; c < CAP; c++) {
        if (state[c] !== 1) continue;
        if (seg0(c).tile === id || on[c + CAP]?.tile === id) {
          leave(c, 0);
          continue;
        }
        unclaim(c);
        for (let i = tail[c]; i < head[c]; i++)
          if (at(c, i).tile === id) {
            while (tail[c] <= i) unflag(c, tail[c]++, HELD | INBOUND);
          }
        for (let i = head[c] + 1; i < end[c]; i++)
          if (at(c, i).tile === id) {
            cutRoute(c, i);
            break;
          }
      }
      for (let k = 0; k < obN; k++) obSeg[k]!.ob = -1;
      obN = 0;
      stopsOn.clear();
      passOn.clear();
      nearSegs.length = roads.length = all.length = 0;
      roadN = 0;
      sumAll = 0;
      listV = -1;
      fresh.delete(id);
    },
    tilesChanged(id) {
      if (id) fresh.set(id, sim.now + 4);
      if (camX === camX) listRoads(camX, camZ);
    },
    blocker(c) {
      for (let i = head[c] + 1; i < end[c]; i++) {
        if (!at(c, i).conflicts.length) continue;
        free(c, i);
        const top = chainEnd;
        for (let j = i; j <= top; j++)
          for (const o of at(c, j).conflicts) {
            if (o.claim >= 0 && o.claim !== c) return `CLAIM ${at(c, j).id} x ${o.id} by ${o.claim} v${v[o.claim].toFixed(0)}`;
            if (o.held > 0)
              for (let q = 0; q < CAP; q++) {
                if (state[q] !== 1) continue;
                for (let m = tail[q]; m < end[q]; m++)
                  if (at(q, m) === o && flags[q * RING + (m & MASK)] & HELD) return `HELD ${j - i} ${at(c, j).id}(${at(c, j).turn}) x ${o.id}(${o.turn}) by ${m < head[q] ? 'tail' : m === head[q] ? 'on it' : 'coming'} v${v[q].toFixed(0)}`;
              }
          }
        return 'none';
      }
      return 'nothing';
    },
    peek: (c) => ({ off: +off[c].toFixed(2), t: +offT[c].toFixed(2), dodge: dodge[c], ghost: on[c + CAP]?.id ?? null }),
    debug() {
      const list: ReturnType<TrafficSim['debug']> = [];
      for (let c = 0; c < CAP; c++) {
        if (state[c] !== 1) continue;
        const g = seg0(c);
        gap.far = 30;
        look(c);
        let why = gap.who >= 0 ? `behind ${gap.who} at ${gap.to.toFixed(1)}` : gap.who === -2 ? 'an obstacle' : 'free';
        for (let i = head[c] + 1; i < end[c]; i++) {
          const o = at(c, i);
          if (!o.conflicts.length || flags[c * RING + (i & MASK)] & HELD) continue;
          const f = free(c, i);
          why += ` | next ${o.id} turn ${o.turn} ${f === 0 ? 'free' : f === 2 ? 'no room' : `clash ${o.conflicts.filter((k) => k.held > 0 || k.claim >= 0).map((k) => `${k.id} held ${k.held} claim ${k.claim}`).join('; ')}`} to ${at(c, chainEnd).id}`;
          break;
        }
        sim.pose(c, 0, tmp);
        list.push({ c, stuck: stuck[c], wait: wait[c], x: tmp.x, z: tmp.z, rank: g.rank, seg: g.id, s: S[c], len: g.len, why });
      }
      return list;
    },
  };
  return sim;
}
