// How the sidewalk walkers of the true-size map take what happens to them: a car coming at them, a cat jumping on them, a crash or a horn close by. They look,
// flinch, get out of the way, or are knocked down, lie a moment, get up and go back to where they were walking (the falls and flinches are the crowd shader's,
// as in streetCrowd.ts of the old map). Where a walker WALKS is a function of the clock (streaming/agents.ts) and stays one: this only adds how far from that
// place they are right now, for the few it is happening to. No three.js and no DOM, so a node test can run it. Erasable TypeScript only.

/** From the hit until they are back on their feet (s): the crowd shader's fall (humanKit.ts). */
export const DOWN_S = 3.9;
/** A car slower than this pushes nobody over (m/s): the old map's. */
export const HIT_SPEED = 4;
/** How fast somebody walks back to their way after it (m/s). */
const HOME_SPEED = 0.9;
const WALK = 1.3;

export interface Around {
  cat: { x: number; y: number; z: number };
  catVel: { x: number; z: number };
  /** Lou is bowling people over this frame. */
  pounce: boolean;
  /** The car Lou drives. */
  car: { on: boolean; x: number; y: number; z: number; yaw: number; speed: number; hl: number; hw: number };
  noises: ReadonlyArray<{ x: number; z: number; kind: 'crash' | 'horn' | 'thump' | 'blast'; r?: number }>;
  /** Is there a wall, a post or a parked car at this spot? */
  solid(x: number, y: number, z: number): boolean;
}

/** What to draw of somebody something is happening to. One object, filled anew at each `step`. */
export interface Reaction {
  x: number;
  z: number;
  yaw: number;
  /** Seconds since they were knocked down; -1 on their feet. */
  down: number;
  /** They fell on their hands and knees, not on their back. */
  forward: boolean;
  /** How much they flinch (0 to 1). */
  startle: number;
  /** How far the head is turned (radians). */
  look: number;
  /** Running out of the way. */
  run: boolean;
  /** Knocked down in this very step, by whom. */
  hit: 'cat' | 'car' | null;
}

interface State {
  ox: number;
  oz: number;
  vx: number;
  vz: number;
  moveT: number;
  run: boolean;
  down: number;
  forward: boolean;
  yaw0: number;
  fallYaw: number;
  startle: number;
  look: number;
  lookT: number;
  lookX: number;
  lookZ: number;
  knocks: number;
}

const wrapPi = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
/** A fixed number 0 to 1 for person `i` and question `k`. */
const hash = (i: number, k: number): number => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export class WalkerReact {
  private readonly all = new Map<number, State>();
  private readonly out: Reaction = { x: 0, z: 0, yaw: 0, down: -1, forward: false, startle: 0, look: 0, run: false, hit: null };

  isDown(i: number): boolean {
    return (this.all.get(i)?.down ?? -1) >= 0;
  }

  clear(): void {
    this.all.clear();
  }

  /** Walker `i`, whose own walk has them at (x, y, z) facing `yaw`: null while nothing is the matter (almost always). */
  step(i: number, x: number, y: number, z: number, yaw: number, dt: number, a: Around): Reaction | null {
    let s = this.all.get(i);
    const px = x + (s?.ox ?? 0);
    const pz = z + (s?.oz ?? 0);
    const { cat, car } = a;
    const carNear = car.on && Math.abs(car.speed) > 1.2 && Math.abs(y - car.y) < 1.6 && (px - car.x) ** 2 + (pz - car.z) ** 2 < 144;
    const catNear = !car.on && (px - cat.x) ** 2 + (pz - cat.z) ** 2 < 4 && Math.abs(cat.y - y) < 1.6;
    if (!s) {
      if (!carNear && !catNear && !a.noises.some((n) => (px - n.x) ** 2 + (pz - n.z) ** 2 < reach(n.kind) ** 2)) return null;
      s = { ox: 0, oz: 0, vx: 0, vz: 0, moveT: 0, run: false, down: -1, forward: false, yaw0: 0, fallYaw: 0, startle: 0, look: 0, lookT: 0, lookX: 0, lookZ: 0, knocks: 0 };
      this.all.set(i, s);
    }
    let hit: Reaction['hit'] = null;
    if (s.down < 0) {
      s.startle = Math.max(0, s.startle - dt * 0.8);
      s.lookT -= dt;
      for (const n of a.noises) this.hear(i, s, px, pz, yaw, n);
      if (s.down >= 0) hit = null; // a blast took them off their feet
      else if (carNear) hit = this.car(i, s, px, pz, yaw, car);
      else if (catNear) hit = this.cat(i, s, px, pz, yaw, a);
    } else {
      s.down += dt;
      if (s.down > DOWN_S) {
        s.down = -1;
        s.vx = s.vz = 0;
        s.startle = 0.3;
      }
    }
    const own = this.move(s, x, y, z, yaw, dt, a);
    const o = this.out;
    o.x = x + s.ox;
    o.z = z + s.oz;
    const want = s.lookT > 0 && s.down < 0 ? Math.max(-1.25, Math.min(1.25, wrapPi(Math.atan2(s.lookX - o.x, s.lookZ - o.z) - own))) : 0;
    s.look += (want - s.look) * Math.min(1, dt * 7);
    const t = Math.min(1, Math.max(0, s.down / 0.3));
    o.yaw = s.down >= 0 ? s.yaw0 + wrapPi(s.fallYaw - s.yaw0) * t * t * (3 - 2 * t) : own;
    o.down = s.down;
    o.forward = s.forward;
    o.startle = s.startle;
    o.look = s.down >= 0 ? 0 : s.look;
    o.run = s.run && s.moveT > 0 && s.down < 0;
    o.hit = hit;
    if (s.down < 0 && s.moveT <= 0 && s.startle <= 0 && s.lookT <= 0 && s.ox === 0 && s.oz === 0 && Math.abs(s.look) < 0.02) this.all.delete(i);
    return o;
  }

  private knock(i: number, s: State, dirX: number, dirZ: number, power: number, yaw: number): void {
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    s.knocks++;
    s.down = 0;
    s.yaw0 = yaw;
    s.forward = hash(i, s.knocks + 11) < 0.4;
    s.fallYaw = s.forward ? Math.atan2(nx, nz) : Math.atan2(-nx, -nz);
    s.vx = nx * power;
    s.vz = nz * power;
    s.moveT = 0;
    s.run = false;
    s.startle = 0;
    s.look = 0;
    s.lookT = 0;
  }

  private watch(s: State, x: number, z: number, secs: number): void {
    s.lookX = x;
    s.lookZ = z;
    s.lookT = Math.max(s.lookT, secs);
  }

  private hear(i: number, s: State, px: number, pz: number, yaw: number, n: Around['noises'][number]): void {
    const r = reach(n.kind);
    const d = Math.hypot(px - n.x, pz - n.z);
    if (d > r || s.down >= 0) return;
    if (n.kind === 'blast') {
      if (d < (n.r ?? 8)) return this.knock(i, s, px - n.x, pz - n.z, 3 + 6 * (1 - d / (n.r ?? 8)), yaw);
      // everybody else runs, away from it
      s.vx = ((px - n.x) / d) * 3.6;
      s.vz = ((pz - n.z) / d) * 3.6;
      s.moveT = 1.6 + hash(i, 12) * 1.6;
      s.run = true;
    }
    const near = 1 - d / r;
    s.startle = Math.max(s.startle, (n.kind === 'thump' ? 0.3 : 0.45) + 0.55 * near);
    this.watch(s, n.x, n.z, 2.2 + hash(i, 7) * 1.6);
  }

  private cat(i: number, s: State, px: number, pz: number, yaw: number, a: Around): 'cat' | null {
    const dx = px - a.cat.x;
    const dz = pz - a.cat.z;
    if (a.pounce && dx * dx + dz * dz < 1.5) {
      this.knock(i, s, dx, dz, 5.5, yaw);
      return 'cat';
    }
    const sp = Math.hypot(a.catVel.x, a.catVel.z);
    if (sp <= 3 || s.moveT > 0 || a.catVel.x * dx + a.catVel.z * dz <= 0) return null;
    // a running cat coming straight at them: a hop out of his line
    const sx = -a.catVel.z / sp;
    const sz = a.catVel.x / sp;
    const side = sx * dx + sz * dz >= 0 ? 2.6 : -2.6;
    s.vx = sx * side;
    s.vz = sz * side;
    s.moveT = 0.4;
    s.startle = Math.max(s.startle, 0.4);
    this.watch(s, a.cat.x, a.cat.z, 1.5);
    return null;
  }

  private car(i: number, s: State, px: number, pz: number, yaw: number, car: Around['car']): 'car' | null {
    const sn = Math.sin(car.yaw);
    const cs = Math.cos(car.yaw);
    const dx = px - car.x;
    const dz = pz - car.z;
    const along = dx * sn + dz * cs;
    const lat = dx * cs - dz * sn;
    const sp = Math.abs(car.speed);
    if (sp > HIT_SPEED && Math.abs(along) < car.hl + 0.45 && Math.abs(lat) < car.hw + 0.35) {
      // run down: thrown forward and a little to the side they were on
      this.knock(i, s, sn * car.speed + cs * lat * 1.6, cs * car.speed - sn * lat * 1.6, Math.min(9, sp * 0.5), yaw);
      return 'car';
    }
    const ahead = along * Math.sign(car.speed) - car.hl;
    if (ahead < -1.5 || Math.abs(lat) > 2.6) return null;
    const close = ahead < 1 + sp * 0.32;
    s.startle = Math.max(s.startle, close ? 0.85 : 0.4);
    this.watch(s, car.x, car.z, 1.5);
    // most get out of the way of a slow car; the faster it comes, the more of them freeze
    if (!close || s.moveT > 0 || hash(i, 8) > (sp < 4.5 ? 1 : Math.max(0.35, 0.95 - sp * 0.035))) return null;
    const side = Math.abs(lat) < 0.15 ? (hash(i, 9) < 0.5 ? 1 : -1) : Math.sign(lat);
    const v = (2.8 + sp * 0.12) * side;
    s.vx = cs * v;
    s.vz = -sn * v;
    s.moveT = 0.5;
    s.run = sp > 6;
    return null;
  }

  /** Carries out the slide, the step aside or the way back; returns which way they face on their feet. */
  private move(s: State, x: number, y: number, z: number, yaw: number, dt: number, a: Around): number {
    const moving = s.moveT > 0 || s.down >= 0;
    if (moving && (s.vx !== 0 || s.vz !== 0)) {
      const nx = s.ox + s.vx * dt;
      const nz = s.oz + s.vz * dt;
      if (a.solid(x + nx, y, z + nz)) s.vx = s.vz = 0;
      else {
        s.ox = nx;
        s.oz = nz;
      }
      const face = s.run ? Math.atan2(s.vx, s.vz) : yaw;
      if (s.down >= 0) {
        const damp = Math.max(0, 1 - dt * 3.5);
        s.vx *= damp;
        s.vz *= damp;
        if (Math.abs(s.vx) + Math.abs(s.vz) < 0.05) s.vx = s.vz = 0;
      } else if ((s.moveT -= dt) <= 0) s.vx = s.vz = 0;
      return s.vx === 0 && s.vz === 0 ? yaw : face;
    }
    if (s.moveT > 0) s.moveT -= dt;
    if (s.down >= 0) return yaw;
    // back to their own way, bit by bit, facing where that takes them
    const off = Math.hypot(s.ox, s.oz);
    if (off === 0) return yaw;
    const k = Math.min(1, (HOME_SPEED * dt) / off);
    const bx = (-s.ox / off) * HOME_SPEED;
    const bz = (-s.oz / off) * HOME_SPEED;
    s.ox = k >= 1 ? 0 : s.ox * (1 - k);
    s.oz = k >= 1 ? 0 : s.oz * (1 - k);
    const ease = Math.min(1, off / 0.4);
    return Math.atan2(Math.sin(yaw) * WALK + bx * ease, Math.cos(yaw) * WALK + bz * ease);
  }
}

function reach(kind: 'crash' | 'horn' | 'thump' | 'blast'): number {
  if (kind === 'blast') return 55;
  return kind === 'crash' ? 24 : kind === 'horn' ? 15 : 7;
}
