// How Lou's helicopter, private jet and airliner fly (`?map=real`, flying.ts): arcade rules, in metres and seconds, forgiving on purpose. A helicopter goes where
// it is told and holds its height; a plane keeps its power where he left it, needs speed to lift off, levels out when he lets go and flares by itself near the
// ground. Walls are the game's solid boxes. Pure (no three.js, no DOM): checks/unit/flying.test.mjs flies all three.
export type AircraftKind = 'heli' | 'jet' | 'liner';
/** The Tesla Roadster off its wheels (driving.ts) flies by the helicopter's rules, quicker and smaller. */
export type CraftKind = AircraftKind | 'car';
/** -1 to 1 each: forward (W) and back (S), left (A, +1) and right (D), up (Space) and down (Shift). */
export interface FlyKeys {
  ahead: number;
  turn: number;
  lift: number;
}
export interface Solid {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  topY: number;
}
export type WayOut = 'W' | 'A' | 'D' | 'S';
export interface Craft<K extends CraftKind = CraftKind> {
  readonly kind: K;
  readonly scale: number;
  x: number;
  y: number;
  z: number;
  /** 0 looks towards +z; more is to the left. */
  yaw: number;
  /** As three.js turns it about x: more is nose DOWN. */
  pitch: number;
  /** About z: less is the left wing down. */
  roll: number;
  vx: number;
  vy: number;
  vz: number;
  /** Along the nose, m/s (a plane rolling back has less than 0). */
  speed: number;
  /** A plane's power, 0 to 1; a helicopter's rotor, 0 still to 1 full. */
  power: number;
  spin: number;
  /** Where the stick is: the keys are on or off, and it follows them (STICK). */
  readonly stick: FlyKeys;
  /** How a helicopter gathers way just now, m/s²: that builds up and dies away too. */
  ax: number;
  az: number;
  /** A plane's angle of climb. */
  climb: number;
  ground: boolean;
  /** 0 whole, 1 done for. */
  hurt: number;
  /** A plane on the ground that something held up: the key that gets it out, until its nose looks down an open way (null: nothing to say). */
  way: WayOut | null;
  /** Solids it stood in when he took it (the jet bridge at its door): they count once it is clear of them. */
  readonly pass: Set<Solid>;
}
export interface Took {
  /** The hardest knock of this step, m/s. */
  impact: number;
  crashed: boolean;
  /** How hard it came down on its wheels or skids just now, m/s; 0 when it did not. */
  landed: number;
  /** Turned back at the edge of the map. */
  edge: boolean;
}

export const G = 9.81;
/** The city that is there to fly over: the whole valley, from the foot of Red Rock to Lake Las Vegas and from the Speedway road down to Sloan (data/metro). */
export const SKY = { minX: -20500, maxX: 21000, minZ: -23500, maxZ: 18000, high: 760 } as const;
interface HoverFly {
  readonly top: number;
  readonly back: number;
  readonly up: number;
  readonly down: number;
  readonly spool: number;
  /** How far out it is solid, and how high. */
  readonly reach: number;
  readonly tall: number;
  /** How hard it goes for the speed it is told, 1/s; its hardest push with a key down and without one, m/s²; how fast that builds up, 1/s; how fast it turns. */
  readonly keen: number;
  readonly push: readonly [number, number];
  readonly build: number;
  readonly turn: number;
}
export const HELI_FLY: HoverFly = { top: 62, back: 16, up: 10, down: 9, spool: 2.4, reach: 3, tall: 3.7, keen: 1.2, push: [12, 9], build: 4.5, turn: 1.7 };
/** Its thrusters: 0 to 60 in under two seconds, 180 mph, 50 feet a second up. */
export const CAR_FLY: HoverFly = { top: 80, back: 18, up: 15, down: 13, spool: 0.05, reach: 1.25, tall: 1.4, keen: 1.5, push: [23, 14], build: 6, turn: 2 };
const hoverOf = (c: { kind: CraftKind }): HoverFly => (c.kind === 'car' ? CAR_FLY : HELI_FLY);
const hovers = (c: { kind: CraftKind }): boolean => c.kind === 'heli' || c.kind === 'car';
interface PlaneFly {
  readonly rotate: number;
  readonly stall: number;
  readonly top: number;
  readonly thrust: number;
  readonly brake: number;
  readonly bank: number;
  /** Balls that stand for it: x, y, z, r in its own metres, from where its main wheels stand (it turns and tips about them). */
  readonly body: ReadonlyArray<readonly [number, number, number, number]>;
}
export const PLANE_FLY: Readonly<Record<'jet' | 'liner', PlaneFly>> = {
  jet: { rotate: 44, stall: 37, top: 120, thrust: 7, brake: 10, bank: 0.95, body: [[0, 2.1, 9.1, 0.8], [0, 2.1, 6.1, 1], [0, 2.1, 3.1, 1], [0, 2.1, -0.4, 1], [0, 2.1, -3.9, 1], [0, 2.9, -7.5, 0.9], [0, 5.6, -8.5, 0.6], [4, 1.7, 0.5, 0.35], [-4, 1.7, 0.5, 0.35], [8.2, 1.95, -1.2, 0.35], [-8.2, 1.95, -1.2, 0.35]] },
  liner: { rotate: 58, stall: 49, top: 128, thrust: 5.5, brake: 8, bank: 0.76, body: [[0, 3.2, 17.8, 1.3], [0, 3.5, 13.6, 1.85], [0, 3.5, 8.6, 1.85], [0, 3.5, 3.6, 1.85], [0, 3.5, -1.4, 1.85], [0, 3.5, -6.4, 1.85], [0, 4, -12.4, 1.5], [0, 4.6, -17.4, 0.9], [0, 10.5, -19.4, 0.7], [7, 2.9, 1.1, 0.6], [-7, 2.9, 1.1, 0.6], [12, 3.3, -1.9, 0.5], [-12, 3.3, -1.9, 0.5], [17.4, 3.9, -4.4, 0.5], [-17.4, 3.9, -4.4, 0.5]] },
};
const TAXI_BACK = 4;
/** How fast the stick follows the keys, 1/s: a key is pressed in no time, and what obeyed it at once twitched. */
const STICK = 5;
/** On its wheels: below `hands` m/s a plane does not run into what stands before it (it brakes `stop` m/s² so that `gap` m are left) and swings round on the spot
 *  at `pivot` of its full turn. Faster than that it is his own doing. */
const ROLL = { hands: 22, stop: 6, gap: 3.5, pivot: 0.6, see: 70, out: 40, further: 7 } as const;
/** Harder than this and it is over at once, m/s. */
const WRECK = { heli: 34, car: 46, plane: 20, sink: 9.5 } as const;

export function newCraft<K extends CraftKind>(kind: K, x: number, y: number, z: number, yaw: number, scale = 1): Craft<K> {
  return { kind, scale, x, y, z, yaw, pitch: 0, roll: 0, vx: 0, vy: 0, vz: 0, speed: 0, power: 0, spin: 0, stick: { ahead: 0, turn: 0, lift: 0 }, ax: 0, az: 0, climb: 0, ground: true, hurt: 0, way: null, pass: new Set() };
}

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const ease = (rate: number, dt: number): number => 1 - Math.exp(-rate * dt);
/** 0 at `a`, 1 at `b`, in between in between: what used to switch at a line shook when it flew along that line. */
const part = (v: number, a: number, b: number): number => clamp((v - a) / (b - a), 0, 1);
const near = (c: Craft, s: Solid, r: number): boolean => s.minX < c.x + r && s.maxX > c.x - r && s.minZ < c.z + r && s.maxZ > c.z - r;

/** The nearest point of a box's side to (x, z): how far it reaches in past `r`, and the way out. */
function sideOut(s: Solid, x: number, z: number, r: number): { deep: number; nx: number; nz: number } | null {
  const [px, pz] = [clamp(x, s.minX, s.maxX), clamp(z, s.minZ, s.maxZ)];
  const [dx, dz] = [x - px, z - pz];
  const d = Math.hypot(dx, dz);
  if (d >= r) return null;
  if (d > 1e-6) return { deep: r - d, nx: dx / d, nz: dz / d };
  // inside it: out by the nearest side
  const ways: Array<[number, number, number]> = [[x - s.minX, -1, 0], [s.maxX - x, 1, 0], [z - s.minZ, 0, -1], [s.maxZ - z, 0, 1]];
  const [far, nx, nz] = ways.sort((a, b) => a[0] - b[0])[0];
  return { deep: far + r, nx, nz };
}

/** What it can stand on here: the street, a deck, or the top of something. */
function standOn(c: Craft, solids: readonly Solid[], floor: (x: number, z: number, top: number) => number, up: number): number {
  let g = floor(c.x, c.z, c.y + up);
  for (const s of solids) {
    if (s.topY <= g || s.topY > c.y + up || c.pass.has(s)) continue;
    if (c.x > s.minX - 0.8 && c.x < s.maxX + 0.8 && c.z > s.minZ - 0.8 && c.z < s.maxZ + 0.8) g = s.topY;
  }
  return g;
}

function ballsOf(c: Craft): Array<[number, number, number, number]> {
  const [cy, sy, cr, sr, cp, sp] = [Math.cos(c.yaw), Math.sin(c.yaw), Math.cos(c.roll), Math.sin(c.roll), Math.cos(c.pitch), Math.sin(c.pitch)];
  return PLANE_FLY[c.kind as 'jet' | 'liner'].body.map(([x0, y0, z0, r]) => {
    const [x1, y1] = [x0 * cr - y0 * sr, x0 * sr + y0 * cr];
    const [y2, z2] = [y1 * cp - z0 * sp, y1 * sp + z0 * cp];
    const k = c.scale;
    return [c.x + (x1 * cy + z2 * sy) * k, c.y + y2 * k, c.z + (z2 * cy - x1 * sy) * k, r * k];
  });
}
function ballIn(s: Solid, [x, y, z, r]: readonly [number, number, number, number]): boolean {
  const [dx, dy, dz] = [x - clamp(x, s.minX, s.maxX), y - clamp(y, s.minY, s.topY), z - clamp(z, s.minZ, s.maxZ)];
  return dx * dx + dy * dy + dz * dz < r * r;
}
/** How far a plane on the ground can roll before it touches something, `way` 1 ahead and -1 back, up to ROLL.see. */
function room(c: Craft, solids: readonly Solid[], way: 1 | -1): number {
  const [dx, dz] = [Math.sin(c.yaw) * way, Math.cos(c.yaw) * way];
  const balls = ballsOf(c);
  let free: number = ROLL.see;
  for (const s of solids) {
    if (c.pass.has(s) || s.topY <= c.y + 0.7 || !near(c, s, ROLL.see)) continue;
    for (const [x, y, z, r] of balls) {
      if (s.minY > y + r || s.topY < y - r) continue;
      // where the ball's way enters and leaves the box grown by its radius
      let [from, to] = [0, free];
      for (const [p, d, lo, hi] of [[x, dx, s.minX - r, s.maxX + r], [z, dz, s.minZ - r, s.maxZ + r]]) {
        if (Math.abs(d) < 1e-6) {
          if (p <= lo || p >= hi) to = -1;
          continue;
        }
        const [a, b] = [(lo - p) / d, (hi - p) / d];
        from = Math.max(from, Math.min(a, b));
        to = Math.min(to, Math.max(a, b));
      }
      if (from < to) free = from;
    }
  }
  return free;
}
/** Which key gets a plane out of there: on, if `out` m are free ahead; the shorter turn on the spot that ends so and swings through nothing (the one it is told
 *  already, if that still does); or else back. Judged from `further` m ahead of where it stands. */
function wayOut(c: Craft, solids: readonly Solid[], further = 0): WayOut {
  const { yaw, x, z } = c;
  c.x += Math.sin(yaw) * further;
  c.z += Math.cos(yaw) * further;
  const at = { A: true, D: true };
  let key: WayOut = room(c, solids, 1) > ROLL.out ? 'W' : 'S';
  const sides = c.way === 'A' || c.way === 'D' ? [[c.way], ['A', 'D']] as const : [['A', 'D']] as const;
  for (const some of sides) for (let a = 0.2; a < 2.6 && key === 'S'; a += 0.2) for (const side of some) {
    if (!at[side] || key !== 'S') continue;
    c.yaw = yaw + (side === 'A' ? a : -a);
    const balls = ballsOf(c);
    if (solids.some((s) => !c.pass.has(s) && s.topY > c.y + 0.7 && near(c, s, 45) && balls.some((b) => ballIn(s, b)))) at[side] = false;
    else if (room(c, solids, 1) > ROLL.out) key = side;
  }
  [c.x, c.z, c.yaw] = [x, z, yaw];
  return key;
}
const heliIn = (c: Craft, s: Solid): boolean => s.topY > c.y + 0.7 && s.minY < c.y + hoverOf(c).tall && sideOut(s, c.x, c.z, hoverOf(c).reach) !== null;

/** Call it when he takes it: what it touches now it may pass until it is clear. */
export function clearOf(c: Craft, solids: readonly Solid[]): void {
  c.pass.clear();
  passBy(c, solids);
}
/** What it is in the middle of now (a building that has only just been read) it may pass as well. */
export function passBy(c: Craft, solids: readonly Solid[]): void {
  const balls = hovers(c) ? [] : ballsOf(c);
  for (const s of solids) if (near(c, s, 45) && (hovers(c) ? heliIn(c, s) : balls.some((b) => ballIn(s, b)))) c.pass.add(s);
}
function forget(c: Craft): void {
  if (!c.pass.size) return;
  const balls = hovers(c) ? [] : ballsOf(c);
  for (const s of c.pass) if (hovers(c) ? !heliIn(c, s) : !balls.some((b) => ballIn(s, b))) c.pass.delete(s);
}

function heli(c: Craft, k: FlyKeys, dt: number, solids: readonly Solid[], floor: (x: number, z: number, top: number) => number, flown: boolean, out: Took): void {
  const F = hoverOf(c);
  c.power = flown ? Math.min(1, c.power + dt / F.spool) : Math.max(c.ground ? 0 : 0.8, c.power - dt / 6);
  const lift = !flown ? -0.75 : c.power < 0.86 ? 0 : k.lift;
  const ahead = c.ground && lift <= 0 ? 0 : k.ahead;
  const [fx, fz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  const want = ahead * (ahead > 0 ? F.top : F.back);
  // it gathers way and loses it as something heavy does: the push builds up, and dies away as the speed is reached. What slides sideways is held by a push of its own.
  const most = c.ground ? 20 : F.push[ahead ? 0 : 1];
  const on = clamp((want - (c.vx * fx + c.vz * fz)) * F.keen, -most, most);
  const side = clamp((c.vx * fz - c.vz * fx) * -2.4, -14, 14);
  const [dx, dz] = [fx * on + fz * side, fz * on - fx * side];
  c.ax += (dx - c.ax) * ease(F.build, dt);
  c.az += (dz - c.az) * ease(F.build, dt);
  c.vx += c.ax * dt;
  c.vz += c.az * dt;
  const fast = Math.min(1, Math.hypot(c.vx, c.vz) / F.top);
  c.spin += ((c.ground ? 0 : k.turn * (F.turn - 0.9 * fast)) - c.spin) * ease(5, dt);
  c.yaw += c.spin * dt;
  // most of its way comes round with the nose, so a turn at speed is a turn and not a slide
  const [cy, sy] = [Math.cos(c.spin * dt * 0.8), Math.sin(c.spin * dt * 0.8)];
  [c.vx, c.vz] = [c.vx * cy + c.vz * sy, c.vz * cy - c.vx * sy];
  const high = c.y - standOn(c, solids, floor, 0.7);
  let climb = lift > 0 ? lift * F.up : lift * F.down;
  if (climb < 0) climb = Math.max(climb, -(1.3 + Math.max(0, high) * 0.8));
  if (c.y > SKY.high) climb = Math.min(climb, 0);
  c.vy += (climb - c.vy) * ease(3.5, dt);
  if (c.ground && lift > 0) c.ground = false;
  // it leans into what it is doing
  const along = c.vx * fx + c.vz * fz;
  c.pitch += ((c.ground ? 0 : (along / F.top) * (c.kind === 'car' ? 0.05 : 0.2) - (c.kind === 'car' ? clamp(c.vy / 60, -0.2, 0.2) : 0) + (c.ax * fx + c.az * fz) * 0.013) - c.pitch) * ease(3, dt);
  c.roll += ((c.ground ? 0 : -c.spin * (0.08 + 0.32 * fast)) - c.roll) * ease(4, dt);
  c.speed = along;

  const steps = Math.max(1, Math.ceil((Math.hypot(c.vx, c.vy, c.vz) * dt) / 1.5));
  for (let i = 0; i < steps; i++) {
    c.x += (c.vx * dt) / steps;
    c.y += (c.vy * dt) / steps;
    c.z += (c.vz * dt) / steps;
    for (const s of solids) {
      if (c.pass.has(s) || s.topY <= c.y + 0.7 || s.minY >= c.y + F.tall) continue;
      const hit = sideOut(s, c.x, c.z, F.reach);
      if (!hit) continue;
      if (s.minY > c.y + F.tall * 0.54 && c.x > s.minX && c.x < s.maxX && c.z > s.minZ && c.z < s.maxZ) {
        // up against something overhead
        out.impact = Math.max(out.impact, c.vy);
        c.y = s.minY - F.tall;
        c.vy = Math.min(c.vy, 0);
        continue;
      }
      c.x += hit.nx * hit.deep;
      c.z += hit.nz * hit.deep;
      const into = -(c.vx * hit.nx + c.vz * hit.nz);
      if (into > 0) {
        out.impact = Math.max(out.impact, into);
        c.vx += hit.nx * into * 1.3;
        c.vz += hit.nz * into * 1.3;
        c.ax = c.az = 0;
      }
    }
    const g = standOn(c, solids, floor, 0.7);
    if (c.y <= g + 0.01 && c.vy <= 0) {
      if (!c.ground) out.landed = Math.max(0.1, -c.vy);
      c.ground = true;
      c.y = g;
      c.vy = 0;
    } else if (c.ground && c.y > g + 0.4) c.ground = false;
  }
  if (out.impact > 5) c.hurt += (out.impact - 5) / 32;
  if (out.landed > 7) c.hurt += (out.landed - 7) / 10;
  if (out.impact > (c.kind === 'car' ? WRECK.car : WRECK.heli)) c.hurt = 1;
}

function plane(c: Craft, k: FlyKeys, dt: number, solids: readonly Solid[], floor: (x: number, z: number, top: number) => number, flown: boolean, out: Took): void {
  const P = PLANE_FLY[c.kind as 'jet' | 'liner'];
  c.power = flown ? clamp(c.power + (k.ahead > 0 ? k.ahead / 1.8 : k.ahead / 1.1) * dt, 0, 1) : Math.max(0, c.power - dt);
  let acc = c.power * P.thrust - Math.sign(c.speed) * P.thrust * (c.speed / P.top) ** 2;
  if (c.ground) {
    acc -= Math.sign(c.speed) * Math.min(Math.abs(c.speed) / Math.max(dt, 1e-3), c.power < 0.05 ? 1.2 : 0.15);
    if (k.ahead < 0 && c.power <= 0.01) {
      // brakes, and then the pushback
      if (c.speed > 0.4) acc -= P.brake;
      else acc = c.speed > -TAXI_BACK ? -2.2 : 0;
    }
    if (c.speed < 0 && k.ahead > 0) acc += 4;
    c.speed += acc * dt;
    if (flown && Math.abs(c.speed) < ROLL.hands && (k.ahead || Math.abs(c.speed) > 0.1)) {
      const way = c.speed < 0 ? -1 : 1;
      const free = room(c, solids, way) - (way > 0 ? ROLL.gap : 1);
      // (told to turn, and turning, it comes round where it is)
      const most = Math.min(Math.sqrt(2 * ROLL.stop * Math.max(0, free)), way > 0 && k.turn && (c.way === 'A' || c.way === 'D') ? 2 : Infinity);
      if (Math.abs(c.speed) > most) c.speed = way * Math.max(most, Math.abs(c.speed) - P.thrust * 2.5 * dt);
      if (k.ahead < 0) {
        // back until it can turn here and would still have the room for it a little further on
        if (c.speed < 0.4) c.way = wayOut(c, solids, ROLL.further) === 'S' ? 'S' : wayOut(c, solids);
      } else if (c.way || (way > 0 && free < 1.5 && c.speed < 3)) {
        const key = wayOut(c, solids);
        c.way = key === 'W' ? null : key;
      }
    } else if (Math.abs(c.speed) >= ROLL.hands) c.way = null;
    const v = c.speed;
    // (its engines and brakes turn it on the spot, but not while it is pushed back)
    const bite = v < -0.2 ? Math.max(v / 9, -0.5) : Math.max(ROLL.pivot, Math.min(1, v / 9));
    c.spin += (k.turn * bite * 0.6 * (1 - 0.72 * clamp((v - 14) / 40, 0, 1)) - c.spin) * ease(5, dt);
    c.climb = 0;
    c.roll += (0 - c.roll) * ease(5, dt);
    c.pitch += ((k.lift > 0 && v > P.rotate * 0.85 ? -0.17 : 0) - c.pitch) * ease(2.5, dt);
    if (k.lift > 0 && v > P.rotate) {
      c.ground = false;
      c.climb = 0.05;
    }
  } else {
    acc -= G * Math.sin(c.climb) * (c.climb > 0 ? 0.55 : 0.55 * c.power); // (with the power off its flaps hold it: coming down does not make it too fast to land)
    if (k.ahead < 0 && c.power <= 0.01) acc -= 3.5;
    c.speed = Math.max(P.stall * 0.6, c.speed + acc * dt);
    const sinks = 1 - part(c.speed, P.stall * 0.97, P.stall * 1.03);
    const bank = flown ? k.turn * P.bank * (1 - 0.6 * sinks) : 0;
    c.roll += (-bank - c.roll) * ease(3, dt);
    c.spin = (G * Math.tan(-c.roll) * 1.8) / Math.max(c.speed, 40);
    const high = c.y - floor(c.x, c.z, c.y + 0.7); // (over the street: the roofs it passes over are nothing to land on, and it bucked at every one)
    let to = k.lift > 0 ? 0.34 * k.lift : k.lift < 0 ? 0.36 * k.lift : 0;
    if (!flown) to = -0.22;
    if (c.y > SKY.high) to = Math.min(to, -0.02);
    to += (Math.min(to, -0.12 - Math.max(0, P.stall - c.speed) * 0.02) - to) * sinks;
    // near the ground it flares by itself at a landing's speed; much faster than that it cannot any more
    const flat = -(0.034 + Math.max(0, high) * 0.011);
    const flares = flown && to < flat ? (1 - part(high, 20, 30)) * (1 - part(c.speed, P.stall * 1.85, P.stall * 1.95)) * (1 - sinks) : 0;
    c.climb += (to + (flat - to) * flares - c.climb) * ease(1.9 + 3.1 * flares, dt);
    c.pitch += (-(c.climb + 0.02 + 0.07 * (1 - part(high, 8, 16)) * part(-c.climb, 0, 0.03)) - c.pitch) * ease(4, dt);
  }
  c.yaw += c.spin * dt;
  const [cc, sc] = [Math.cos(c.climb), Math.sin(c.climb)];
  c.vx = Math.sin(c.yaw) * c.speed * cc;
  c.vz = Math.cos(c.yaw) * c.speed * cc;
  c.vy = c.ground ? 0 : c.speed * sc;

  const steps = Math.max(1, Math.ceil((Math.abs(c.speed) * dt) / 1.5));
  for (let i = 0; i < steps; i++) {
    c.x += (c.vx * dt) / steps;
    c.y += (c.vy * dt) / steps;
    c.z += (c.vz * dt) / steps;
    const g = standOn(c, solids, floor, 0.7);
    if (!c.ground && c.y <= g) {
      out.landed = Math.max(0.1, -c.vy);
      if (out.landed > WRECK.sink || Math.abs(c.roll) > 0.55) c.hurt = 1;
      c.ground = true;
      c.y = g;
      c.vy = 0;
      c.climb = 0;
    } else if (c.ground) {
      if (c.y > g + 0.5) {
        // off the edge of something
        c.ground = false;
        c.climb = -0.05;
      } else c.y = g;
    }
    const balls = ballsOf(c);
    for (const s of solids) {
      if (c.pass.has(s) || !near(c, s, 45) || s.topY <= c.y + 0.7) continue;
      const b = balls.find((q) => ballIn(s, q));
      if (!b) continue;
      const v = Math.abs(c.speed);
      out.impact = Math.max(out.impact, v);
      const hit = sideOut(s, b[0], b[2], b[3]);
      if (hit) {
        c.x += hit.nx * Math.min(hit.deep, 2);
        c.z += hit.nz * Math.min(hit.deep, 2);
      }
      // (a wing that scrapes along at walking pace costs nothing)
      c.hurt = v > WRECK.plane ? 1 : c.hurt + Math.max(0, v - 2) / 45;
      c.speed *= -0.15;
      c.vx = c.vz = 0;
      break;
    }
    if (c.hurt >= 1) break;
  }
}

/** One frame of it. `flown` is false once he has left it: a helicopter comes down by itself and a plane does not last. */
export function stepCraft(c: Craft, k: FlyKeys, dt: number, solids: readonly Solid[], floor: (x: number, z: number, top: number) => number, flown = true): Took {
  const out: Took = { impact: 0, crashed: false, landed: 0, edge: false };
  const [ox, oz] = [clamp(c.x, SKY.minX, SKY.maxX) - c.x, clamp(c.z, SKY.minZ, SKY.maxZ) - c.z];
  let keys = k;
  if (ox || oz) {
    // out of town: it is turned round
    out.edge = true;
    const off = Math.atan2(Math.sin(Math.atan2(ox, oz) - c.yaw), Math.cos(Math.atan2(ox, oz) - c.yaw));
    keys = { ...k, turn: clamp(off * 2, -1, 1), ahead: hovers(c) ? (Math.abs(off) < 1 ? 1 : 0) : k.ahead };
  }
  const s = c.stick;
  for (const q of ['ahead', 'turn', 'lift'] as const) {
    s[q] += (keys[q] - s[q]) * ease(STICK, dt);
    if (Math.abs(keys[q] - s[q]) < 0.02) s[q] = keys[q];
  }
  // (a plane's power has a rate of its own, and on its wheels it is steered by the keys themselves)
  if (hovers(c)) heli(c, s, dt, solids, floor, flown, out);
  else plane(c, c.ground ? keys : { ahead: keys.ahead, turn: s.turn, lift: s.lift }, dt, solids, floor, flown, out);
  forget(c);
  if (c.hurt >= 1) {
    c.hurt = 1;
    out.crashed = true;
  }
  return out;
}
