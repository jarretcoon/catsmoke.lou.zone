// How a Metro cruiser drives after Lou on `?map=real` (pursuit.ts draws it and asks for it): over the traffic's own lanes by the shortest way to where he is now, out round the cars in
// its way, and off the lanes and straight at him once it sees him near. Numbers only: checks/unit/pursuit.test.mjs drives it over the real streets.
import { along, type LaneNet, type Seg, type Spot } from '../streaming/laneGraph.ts';
import { routeTo, toGo, type Curb, type Goal } from '../streaming/laneRoute.ts';

export interface Quarry {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  /** Half the length of what he drives. */
  hl: number;
  car: boolean;
}
export interface Other {
  x: number;
  y: number;
  z: number;
  yaw: number;
  v: number;
  hl: number;
  hw: number;
}
export interface Streets {
  net: LaneNet;
  /** The cars within `r` metres (not the cruisers themselves). */
  others(x: number, z: number, r: number): readonly Other[];
  wall(x: number, y: number, z: number): boolean;
  /** How high the road or the floor is there, for somebody who comes from height y. */
  ground(x: number, z: number, y: number): number;
}

/** How near he must be, with nothing between, for a cruiser to leave its lane for him; and for its officer to see him at all (m). */
export const FREE_M = 46;
export const SEE_M = 80;
/** 116 mph: a fast car gets away from them on an open road. */
const TOP = 52;
const HL = 2.45;
const HW = 0.95;
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const spot = (): Spot => ({ x: 0, z: 0, dx: 0, dz: 1, i: 0 });

/** The point of `g` nearest to (x, z): how far along it, how far off, and to which side (right is +). */
export function project(g: Seg, x: number, z: number): { s: number; d: number; lat: number } {
  let best = { s: 0, d: Infinity, lat: 0 };
  const p = g.pts;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const [ax, az, dx, dz] = [p[i], p[i + 1], p[i + 2] - p[i], p[i + 3] - p[i + 1]];
    const l2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const [ox, oz] = [x - ax - dx * t, z - az - dz * t];
    const d = Math.hypot(ox, oz);
    if (d < best.d) best = { s: g.cum[i >> 1] + t * (g.cum[(i >> 1) + 1] - g.cum[i >> 1]), d, lat: (ox * -dz + oz * dx) / Math.sqrt(l2) };
  }
  return best;
}
export function heightAt(g: Seg, s: number): number {
  const c = g.cum;
  let i = 0;
  while (i < c.length - 2 && c[i + 1] < s) i++;
  const t = clamp((s - c[i]) / (c[i + 1] - c[i] || 1), 0, 1);
  return g.ys[i] + (g.ys[i + 1] - g.ys[i]) * t;
}

/** The ways to where he is, from every lane within `most` metres of road; null when he is nowhere near one. */
export function hunt(net: LaneNet, q: Quarry, most = 1500): Goal | null {
  const near: Seg[] = [];
  const curbs: Curb[] = [];
  // (out in a lot or the desert: to the road nearest to him)
  for (const r of [45, 120, 260]) {
    const n = net.near(q.x, q.z, r, near);
    for (let i = 0; i < n; i++) {
      const g = near[i];
      if (!g.alive || g.closed || g.inner) continue;
      const p = project(g, q.x, q.z);
      if (p.d < r && Math.abs(heightAt(g, p.s) - q.y) < 4) curbs.push({ seg: g, s: p.s, d: p.d * 3 });
    }
    if (curbs.length) break;
  }
  if (!curbs.length) return null;
  curbs.sort((a, b) => a.d - b.d);
  return routeTo(net, q.x, q.z, curbs.slice(0, 6), most, false);
}

/** Where the next one may drive in: on a lane whose way to him is 170 to 430 m, where nobody sees it appear. */
export function comeFrom(goal: Goal, q: Quarry, hidden: (x: number, z: number) => boolean, rand: () => number = Math.random): { seg: Seg; s: number } | null {
  let best: { seg: Seg; s: number } | null = null;
  let score = Infinity;
  const at = spot();
  for (const [g, d] of goal.from) {
    if (g.link || g.inner || !g.lane || g.closed || !g.alive || g.len < 24) continue;
    const s = g.len * 0.5;
    const way = d - s;
    if (way < 170 || way > 430) continue;
    at.i = 0;
    along(g.pts, g.cum, s, at);
    if (Math.hypot(at.x - q.x, at.z - q.z) < 125 || !hidden(at.x, at.z)) continue;
    // from behind him rather than head on: that is a chase
    const v = Math.hypot(q.vx, q.vz);
    const ahead = v > 6 ? ((at.x - q.x) * q.vx + (at.z - q.z) * q.vz) / (v * Math.hypot(at.x - q.x, at.z - q.z)) : 0;
    const w = Math.abs(way - 230) + ahead * 90 + rand() * 80;
    if (w < score) [score, best] = [w, { seg: g, s }];
  }
  return best;
}

/** Where they shut the road in front of him: so many metres on, the way he is going. `lanes` is how many go his way there, (x, z) the middle of them. */
export interface Block {
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  wide: number;
  lanes: number;
  /** The lane it was measured on, and how fast that road is (m/s). */
  seg: Seg;
  s: number;
  speed: number;
}
export function blockAhead(net: LaneNet, q: Quarry, from = 210, to = 380): Block | null {
  const near: Seg[] = [];
  const n = net.near(q.x, q.z, 9, near);
  const v = Math.hypot(q.vx, q.vz);
  if (v < 9) return null;
  const at = spot();
  let g: Seg | null = null;
  let s = 0;
  let cost = 7;
  for (let i = 0; i < n; i++) {
    const h = near[i];
    if (!h.alive || h.closed) continue;
    const p = project(h, q.x, q.z);
    at.i = 0;
    along(h.pts, h.cum, p.s, at);
    const c = p.d + (1 - (at.dx * q.vx + at.dz * q.vz) / v) * 20;
    if (c < cost) [cost, g, s] = [c, h, p.s];
  }
  let gone = g ? -s : 0;
  for (let k = 0; g && k < 40 && gone < to; k++) {
    // a plain stretch, clear of the crossings and the lights
    if (g.lane && !g.link && !g.inner && gone + g.len > from) {
      const lo = Math.max(14, from - gone);
      const hi = Math.min(g.len - 26, to - gone);
      if (lo <= hi && !g.lights.some((l) => l.s > lo - 10 && l.s < lo + 24)) {
        at.i = 0;
        along(g.pts, g.cum, lo, at);
        let [r, l] = [0, 0];
        for (let a = g.lane.right; a && r < 6; a = a.right) r++;
        for (let a = g.lane.left; a && l < 6; a = a.left) l++;
        const w = g.lane.width || 3.5;
        const side = ((r - l) / 2) * w;
        return { x: at.x - at.dz * side, y: heightAt(g, lo), z: at.z + at.dx * side, dx: at.dx, dz: at.dz, wide: (r + l + 1) * w, lanes: r + l + 1, seg: g, s: lo, speed: g.speed };
      }
    }
    gone += g.len;
    let best: Seg | null = null;
    for (const m of g.next) if (m.alive && !m.closed && (!best || Math.abs(m.turn) < Math.abs(best.turn))) best = m;
    g = best;
  }
  return null;
}

export class Cruiser {
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  v: number;
  mode: 'lane' | 'free' = 'lane';
  seg: Seg;
  s: number;
  /** How far right of its lane's middle it is, and where it wants to be. */
  off = 0;
  want = 0;
  /** Which place round him is its own: behind, one side, the other, further back. */
  readonly slot: number;
  /** Its officer has him in sight. */
  sees = false;
  /** Seconds it has not known where to go. */
  lost = 0;
  /** Seconds it has stood in a line of cars with no way round. */
  held = 0;
  /** They let go of him: it drives like anybody. */
  calm = false;
  private back = 0;
  private turn = 0;
  private look = 0;
  private think = 0;
  private blind = 0;
  private stuck = 0;
  private readonly at = spot();

  constructor(from: { seg: Seg; s: number }, slot: number, v = 16) {
    this.seg = from.seg;
    this.s = from.s;
    this.slot = slot;
    this.v = v;
    this.place();
  }

  private place(): void {
    along(this.seg.pts, this.seg.cum, this.s, this.at);
    const { x, z, dx, dz } = this.at;
    this.x = x - dz * this.off;
    this.z = z + dx * this.off;
    this.y = heightAt(this.seg, this.s);
  }

  /** Something pushed it: (dx, dz) metres. */
  shoved(dx: number, dz: number): void {
    if (this.mode === 'lane') {
      this.off += dx * -this.at.dz + dz * this.at.dx;
      this.s = clamp(this.s + dx * this.at.dx + dz * this.at.dz, 0, this.seg.len);
    }
    this.x += dx;
    this.z += dz;
  }

  private nextOf(g: Seg, goal: Goal | null): Seg | null {
    let best: Seg | null = null;
    let d = Infinity;
    for (const n of g.next) {
      if (n.closed || !n.alive) continue;
      const k = goal?.from.get(n) ?? 1e6 + Math.abs(n.turn) * 1000;
      if (k < d) [best, d] = [n, k];
    }
    return best;
  }

  /** Is there nothing solid between it and him? */
  private clear(q: Quarry, w: Streets): boolean {
    const d = Math.hypot(q.x - this.x, q.z - this.z);
    const n = Math.ceil(d / 3.5);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (w.wall(this.x + (q.x - this.x) * t, this.y + (q.y - this.y) * t + 1.3, this.z + (q.z - this.z) * t)) return false;
    }
    return true;
  }

  step(dt: number, q: Quarry, goal: Goal | null, w: Streets): void {
    const d = Math.hypot(q.x - this.x, q.z - this.z);
    this.look -= dt;
    if (this.look <= 0) {
      this.look = 0.25;
      this.sees = Math.abs(q.y - this.y) < 14 && d < SEE_M && (d < 9 || this.clear(q, w));
    }
    if (this.mode === 'lane') this.lane(dt, q, d, goal, w);
    else this.free(dt, q, d, w);
  }

  // ---- on the lanes
  private lane(dt: number, q: Quarry, d: number, goal: Goal | null, w: Streets): void {
    if (!this.seg.alive) return void (this.lost += dt);
    const way = goal ? toGo(goal, this.seg, this.s) : Infinity;
    this.lost = Number.isFinite(way) ? 0 : this.lost + dt;
    if (!this.calm && this.sees && d < FREE_M && Math.abs(q.y - this.y) < 3.2 && (Math.abs(wrap(Math.atan2(q.x - this.x, q.z - this.z) - this.yaw)) < 1.1 || (this.v < 9 && d < 26))) {
      this.mode = 'free';
      this.blind = this.stuck = 0;
      return this.free(dt, q, d, w);
    }
    this.think -= dt;
    if (this.think <= 0) {
      this.think = 0.35;
      if (goal) this.overtake(goal);
    }
    const quick = Math.hypot(q.vx, q.vz);
    let go = this.calm ? this.seg.speed : Math.min(TOP, Math.max(this.seg.speed * 1.35, quick + clamp((Math.min(way, 600) - 40) * 0.16, 0, 25)));
    go = Math.min(go, this.bends(goal));
    go = Math.min(go, this.dodge(w));
    this.v += clamp(go - this.v, -9.5 * dt, 7 * dt);
    this.held = this.v < 1.2 ? this.held + dt : Math.max(0, this.held - dt * 2);
    const rate = clamp((this.want - this.off) * 2.2, -1, 1) * Math.min(4.6, Math.abs(this.v) * 0.32);
    this.off += rate * dt;
    this.s += this.v * dt;
    const was = this.seg;
    const [ex, ez] = [this.x + this.at.dx * this.v * dt - this.at.dz * rate * dt, this.z + this.at.dz * this.v * dt + this.at.dx * rate * dt];
    while (this.s > this.seg.len) {
      const next = this.nextOf(this.seg, goal);
      if (!next) {
        this.s = this.seg.len;
        this.v = 0;
        this.lost += dt;
        break;
      }
      this.s -= this.seg.len;
      this.seg = next;
      this.at.i = 0;
    }
    if (this.seg !== was) {
      // (two pieces of road do not always meet to the foot: it goes on from where it is)
      const p = project(this.seg, ex, ez);
      if (p.d < 7) [this.s, this.off] = [p.s, p.lat];
    }
    this.place();
    // a lane is made of straight pieces: out on the side of it a corner would be a hop, so it only drifts toward where the lane has it
    const [px, pz] = [this.x - ex, this.z - ez];
    const hop = Math.hypot(px, pz);
    const most = 6 * dt;
    if (hop > most) [this.x, this.z] = [ex + (px / hop) * most, ez + (pz / hop) * most];
    const { dx, dz } = this.at;
    const yaw = this.v > 1 ? Math.atan2(dx * this.v - dz * rate, dz * this.v + dx * rate) : Math.atan2(dx, dz);
    this.yaw += wrap(yaw - this.yaw) * Math.min(1, dt * 9);
  }

  /** Into the lane beside it, when the way from there is the shorter one. */
  private overtake(goal: Goal): void {
    const g = this.seg;
    if (g.link || g.inner || !g.lane) return;
    const mine = toGo(goal, g, this.s);
    let best = mine - 14;
    let to: { seg: Seg; s: number; lat: number } | null = null;
    for (const lane of [g.lane.left, g.lane.right]) {
      for (const h of lane?.segs ?? []) {
        if (h.link || h.inner || h.closed || !h.alive) continue;
        const p = project(h, this.x, this.z);
        if (p.d > 7 || p.s <= 0.5 || p.s >= h.len - 2) continue;
        const k = toGo(goal, h, p.s);
        if (k < best) [best, to] = [k, { seg: h, s: p.s, lat: p.lat }];
      }
    }
    if (!to) return;
    this.want += to.lat - this.off;
    this.seg = to.seg;
    this.s = to.s;
    this.off = to.lat;
    this.at.i = 0;
    this.want = 0;
  }

  /** The most it can do now for what the road does ahead. */
  private bends(goal: Goal | null): number {
    let g: Seg | null = this.seg;
    let base = -this.s;
    let max = TOP;
    let last = Math.atan2(this.at.dx, this.at.dz);
    const p = spot();
    const step = 7;
    const reach = 14 + this.v * 2.4;
    for (let l = step; l < reach; l += step) {
      while (g && l - base > g.len) {
        base += g.len;
        g = this.nextOf(g, goal);
        p.i = 0;
      }
      if (!g) return Math.min(max, Math.sqrt(2 * 7 * Math.max(0, l - step)) + 3);
      along(g.pts, g.cum, l - base, p);
      const a = Math.atan2(p.dx, p.dz);
      const bend = Math.abs(wrap(a - last)) / step;
      last = a;
      if (bend < 0.0015) continue;
      const there = Math.max(5.5, Math.sqrt(9.2 / bend));
      max = Math.min(max, Math.sqrt(there * there + 2 * 7 * Math.max(0, l - 6)));
    }
    return max;
  }

  /** Out round what is ahead of it: sets `want`; returns how fast it may go. */
  private dodge(w: Streets): number {
    const { dx, dz } = this.at;
    const reach = 11 + this.v * 1.5;
    const g = this.seg;
    // between the lanes, or into the next one; where there is none only as far as the shoulder
    const left = g.lane?.left ? 3.5 : 1.5;
    const right = g.lane?.right ? 3.5 : 1.7;
    const block: { lo: number; hi: number; gap: number; v: number }[] = [];
    for (const o of w.others(this.x, this.z, reach + 5)) {
      if (Math.abs(o.y - this.y) > 2.5) continue;
      const [ox, oz] = [o.x - this.x, o.z - this.z];
      const ahead = ox * dx + oz * dz;
      if (ahead < 1.5 || ahead > reach) continue;
      const c = Math.abs(Math.cos(o.yaw - this.yaw));
      const s = Math.sqrt(Math.max(0, 1 - c * c));
      const same = o.v * Math.cos(o.yaw - this.yaw);
      const gap = ahead - HL - o.hl * c - o.hw * s;
      if (this.v - same < 0.4 && gap > 5) continue;
      const lat = this.off + (ox * -dz + oz * dx);
      const half = HW + o.hw * c + o.hl * s + (this.held > 1.5 ? 0.06 : 0.3); // (tired of waiting, it squeezes by)
      block.push({ lo: lat - half, hi: lat + half, gap, v: same });
    }
    const hits = (at: number): (typeof block)[number][] => block.filter((b) => at > b.lo && at < b.hi);
    let best = this.want;
    let cost = Infinity;
    for (const at of [0, this.want, -1.75, 1.75, -3.5, 3.5]) {
      if (at < -left || at > right) continue;
      const near = hits(at).reduce((n, b) => Math.min(n, b.gap), 60);
      const c = Math.abs(at - this.off) * 0.5 + Math.abs(at) * 0.35 + (60 - near) * 0.9;
      if (c < cost) [cost, best] = [c, at];
    }
    this.want = best;
    let go = TOP;
    // what is still in front of it on the way there
    for (const b of block) {
      if (this.off <= b.lo || this.off >= b.hi) continue;
      const escaping = !hits(best).includes(b);
      const room = Math.max(0, b.gap - 1.5);
      go = Math.min(go, Math.max(0, b.v) + Math.sqrt(2 * 7 * room) * (escaping ? 1.35 : 1) + (escaping ? 3 : 0));
    }
    return go;
  }

  // ---- off them, at him
  private free(dt: number, q: Quarry, d: number, w: Streets): void {
    this.blind = this.sees ? 0 : this.blind + dt;
    if (this.calm || d > FREE_M + 26 || this.blind > 1.4 || this.stuck > 2.5 || Math.abs(q.y - this.y) > 5) {
      if (this.rejoin(w)) return;
      this.lost += dt;
      if (this.calm) return;
    } else this.lost = 0;
    const quick = Math.hypot(q.vx, q.vz);
    const [fx, fz] = [Math.sin(q.yaw), Math.cos(q.yaw)];
    let [tx, tz, go] = [q.x, q.z, 0];
    if (q.car) {
      // (the faster he goes the more room they leave: beside him only at the pace of a street)
      const gap = 4 + quick * 0.36;
      const [a, b] = quick > 6 ? ([[-(q.hl + gap), 0], [quick > 17 ? -(q.hl + gap * 0.8) : -0.5, -3.1], [quick > 17 ? -(q.hl + gap * 1.1) : -0.5, 3.1], [-(q.hl + 6 + gap * 1.5), 1.6]] as const)[this.slot % 4] : ([[-(q.hl + 3.6), 0.4], [q.hl + 3.6, -0.6], [0.4, -3.5], [-0.4, 3.5]] as const)[this.slot % 4];
      tx += fx * a - fz * b + q.vx * 0.25;
      tz += fz * a + fx * b + q.vz * 0.25;
      const [ex, ez] = [tx - this.x, tz - this.z];
      const e = Math.hypot(ex, ez);
      const ahead = ex * Math.sin(this.yaw) + ez * Math.cos(this.yaw);
      go = quick > 6 ? clamp(quick + ahead * 0.9, 3, TOP) : clamp(e * 1.1 - 0.7, 0, 15);
    } else {
      // on foot: up to him, and out of the car
      go = clamp((d - 7.5) * 1.1, 0, 15);
    }
    if (this.back > 0) {
      this.back -= dt;
      this.v += clamp(-4.5 - this.v, -9 * dt, 9 * dt);
      this.yaw += this.turn * dt * 0.9 * Math.min(1, Math.abs(this.v) / 2);
    } else {
      const err = wrap(Math.atan2(tx - this.x, tz - this.z) - this.yaw);
      const rate = Math.min(1.7, 8.5 / Math.max(3, this.v)) * Math.min(1, this.v / 2.5);
      go *= Math.max(0.3, Math.cos(err));
      // a car in between
      const [sn, cs] = [Math.sin(this.yaw), Math.cos(this.yaw)];
      let aside = 0;
      for (const o of w.others(this.x, this.z, 9 + this.v)) {
        if (Math.abs(o.y - this.y) > 2.5) continue;
        const [ox, oz] = [o.x - this.x, o.z - this.z];
        const ahead = ox * sn + oz * cs - HL - o.hl;
        const lat = ox * -cs + oz * sn;
        if (ahead < -2 || ahead > 5 + this.v * 0.8 || Math.abs(lat) > HW + o.hw + 0.5) continue;
        aside = lat > 0 ? 0.8 : -0.8; // (yaw grows to the left)
        go = Math.min(go, Math.max(1.5, o.v * Math.cos(o.yaw - this.yaw) + Math.max(0, ahead) * 1.6));
      }
      this.yaw += clamp(err * 2.8 + aside * 2, -rate, rate) * dt;
      this.v += clamp(go - this.v, -10 * dt, 7 * dt);
    }
    const [sn, cs] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const nx = this.x + sn * this.v * dt;
    const nz = this.z + cs * this.v * dt;
    const nose = this.v >= 0 ? HL + 0.35 : -(HL + 0.35);
    const hit = [-0.75, 0, 0.75].find((k) => w.wall(nx + sn * nose - cs * k, this.y + 0.75, nz + cs * nose + sn * k));
    if (hit !== undefined) {
      this.stuck += this.v > 2 ? 0.8 : 0.25;
      this.back = this.back > 0 ? 0 : 1;
      this.turn = hit > 0 ? 1 : hit < 0 ? -1 : this.slot % 2 ? 1 : -1;
      this.v = 0;
      return;
    }
    this.stuck = Math.max(0, this.stuck - dt * 0.12);
    this.x = nx;
    this.z = nz;
    const y = w.ground(nx, nz, this.y);
    this.y += clamp(y - this.y, -9 * dt, 9 * dt);
  }

  /** Back on a lane that goes roughly its way. */
  private rejoin(w: Streets): boolean {
    const near: Seg[] = [];
    const n = w.net.near(this.x, this.z, 16, near);
    let best: { seg: Seg; s: number; lat: number } | null = null;
    let cost = Infinity;
    for (let i = 0; i < n; i++) {
      const g = near[i];
      if (!g.alive || g.closed) continue;
      const p = project(g, this.x, this.z);
      if (p.d > 16 || Math.abs(heightAt(g, p.s) - this.y) > 2.5) continue;
      this.at.i = 0;
      along(g.pts, g.cum, p.s, this.at);
      const bend = Math.abs(wrap(Math.atan2(this.at.dx, this.at.dz) - this.yaw));
      const c = p.d + bend * 9 + (g.inner ? 6 : 0);
      if (c < cost) [cost, best] = [c, { seg: g, s: p.s, lat: p.lat }];
    }
    if (!best) return false;
    this.mode = 'lane';
    this.seg = best.seg;
    this.s = best.s;
    this.off = best.lat;
    this.want = 0;
    this.v = Math.max(0, this.v);
    this.stuck = this.blind = this.back = 0;
    this.at.i = 0;
    return true;
  }
}
