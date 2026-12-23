// The Strip's trains on the true-size map: a line's route, and a train that runs it. Pure (no three.js, no page). What a line looks like and where its
// stations are is data (railLines.ts); src/districts/rail.district.ts draws it and lets Lou ride. A new line needs only its route and its stations.

export type XZ = readonly [number, number];

/** A place on a track: where it is, and the way it runs there (a unit vector, toward the track's end). */
export interface OnTrack {
  x: number;
  z: number;
  ux: number;
  uz: number;
}

const STEP = 2;
const CHUNK = 32;

/** One track: a mapped line with its corners rounded, measured along itself in metres. */
export class Track {
  readonly length: number;
  private readonly pts: XZ[] = [];
  /** The box round every `CHUNK` steps, so that looking for the nearest place on miles of track passes over most of it. */
  private readonly chunks: (readonly [x0: number, x1: number, z0: number, z1: number])[] = [];

  /**
   * `points` is the mapped line; `trim` metres are left off its start and its end (where the map runs it into a building). */
  constructor(points: readonly XZ[], trim: readonly [number, number] = [0, 0], smooth = 4) {
    const seg: number[] = [0];
    for (let i = 1; i < points.length; i++) seg.push(seg[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    const whole = seg[seg.length - 1];
    const n = Math.max(1, Math.round((whole - trim[0] - trim[1]) / STEP));
    this.length = whole - trim[0] - trim[1];
    const raw: XZ[] = [];
    for (let i = 0, k = 1; i <= n; i++) {
      const s = trim[0] + (this.length * i) / n;
      while (k < seg.length - 1 && seg[k] < s) k++;
      const f = (s - seg[k - 1]) / (seg[k] - seg[k - 1] || 1);
      raw.push([points[k - 1][0] + (points[k][0] - points[k - 1][0]) * f, points[k - 1][1] + (points[k][1] - points[k - 1][1]) * f]);
    }
    for (let i = 0; i <= n; i++) {
      const r = Math.min(smooth, i, n - i); // the ends stay where they are
      let x = 0;
      let z = 0;
      for (let j = i - r; j <= i + r; j++) {
        x += raw[j][0];
        z += raw[j][1];
      }
      this.pts.push([x / (2 * r + 1), z / (2 * r + 1)]);
    }
    for (let i = 0; i < n; i += CHUNK) {
      const of = this.pts.slice(i, i + CHUNK + 1);
      const [xs, zs] = [of.map((p) => p[0]), of.map((p) => p[1])];
      this.chunks.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]);
    }
  }

  at(s: number): OnTrack {
    const n = this.pts.length - 1;
    const k = Math.max(0, Math.min(n - 1e-6, (s / this.length) * n));
    const i = Math.floor(k);
    const [a, b] = [this.pts[i], this.pts[i + 1]];
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const len = Math.hypot(dx, dz) || 1;
    // the heading turns evenly from one step's to the next one's, so a train does not twitch at the joints
    const c = this.pts[Math.min(n, i + 2)];
    const p = this.pts[Math.max(0, i - 1)];
    const f = k - i;
    const hx = (f < 0.5 ? (b[0] - p[0]) * (0.5 - f) + 2 * dx * (0.5 + f) : (c[0] - a[0]) * (f - 0.5) + 2 * dx * (1.5 - f)) / len;
    const hz = (f < 0.5 ? (b[1] - p[1]) * (0.5 - f) + 2 * dz * (0.5 + f) : (c[1] - a[1]) * (f - 0.5) + 2 * dz * (1.5 - f)) / len;
    const h = Math.hypot(hx, hz) || 1;
    return { x: a[0] + dx * f, z: a[1] + dz * f, ux: hx / h, uz: hz / h };
  }

  /** How far along the track the point nearest to (x, z) is, and how far from it. */
  nearest(x: number, z: number): { s: number; d: number } {
    let best = Infinity; // squared
    let at = 0;
    const { pts } = this;
    const n = pts.length - 1;
    for (let c = 0; c < this.chunks.length; c++) {
      const [x0, x1, z0, z1] = this.chunks[c];
      const ox = x < x0 ? x0 - x : x > x1 ? x - x1 : 0;
      const oz = z < z0 ? z0 - z : z > z1 ? z - z1 : 0;
      if (ox * ox + oz * oz >= best) continue;
      for (let i = c * CHUNK, to = Math.min(n, i + CHUNK); i < to; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const f = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
        const px = x - a[0] - dx * f;
        const pz = z - a[1] - dz * f;
        const d = px * px + pz * pz;
        if (d < best) {
          best = d;
          at = ((i + f) / n) * this.length;
        }
      }
    }
    return { s: at, d: Math.sqrt(best) };
  }

  /** The point `side` metres to the right of the way the track runs (negative: to the left) at `s`. */
  beside(s: number, side: number): [number, number] {
    const p = this.at(s);
    return [p.x - p.uz * side, p.z + p.ux * side];
  }
}

/** Metres a second, and a second squared: a people mover, not an express. */
const CRUISE = 11;
const PULL = 0.9;
const DWELL = 10;
/** The same, empty and on its way to somebody who waits. */
const HURRY = 24;
const HURRY_PULL = 2.4;
/** With Lou at the controls. */
const VMAX = 13;

/** How a line's trains run where they are not a short people mover's. */
export interface Pace {
  /** Metres a second between stations, and at the most with Lou at the controls. */
  readonly cruise?: number;
  /** A long line's one train to a track may be miles off when he comes to a platform. It is then taken to this far off, metres, where he cannot see it. */
  readonly unseen?: number;
}

/** A train that calls at its stops in turn (`round`: indices into `stops`, over and over), or goes where Lou drives it. */
export class Train {
  /** Its middle, metres along the track, and its speed (signed: positive toward the track's end). */
  s: number;
  v = 0;
  /** Seconds the doors stay open; 0 while it moves. */
  dwell: number;
  driven = false;
  readonly stops: readonly number[];
  private readonly round: readonly number[];
  private readonly ends: readonly [number, number];
  private k: number;
  private readonly pace: Pace;

  constructor(stops: readonly number[], round: readonly number[], ends: readonly [number, number], start = 0, dwell = DWELL, pace: Pace = {}) {
    this.pace = pace;
    this.stops = stops;
    this.round = round;
    this.ends = ends;
    this.k = start % round.length;
    this.s = stops[round[this.k]];
    this.dwell = dwell;
  }

  /** The stop it stands at or is on its way to. */
  get next(): number {
    return this.round[this.k];
  }
  /** Which way it goes, or went last: 1 toward the track's end. */
  get way(): 1 | -1 {
    if (Math.abs(this.v) > 0.05) return this.v > 0 ? 1 : -1;
    const after = this.dwell > 0 ? this.stops[this.round[(this.k + 1) % this.round.length]] : this.stops[this.next];
    return after >= this.s ? 1 : -1;
  }
  /** The stop whose doors are open now, or -1. */
  get open(): number {
    if (this.driven) {
      const n = this.near();
      return Math.abs(this.stops[n] - this.s) < 3 && Math.abs(this.v) < 0.5 ? n : -1;
    }
    return this.dwell > 0.6 ? this.next : -1;
  }

  private near(): number {
    let n = this.round[0];
    for (const i of this.round) if (Math.abs(this.stops[i] - this.s) < Math.abs(this.stops[n] - this.s)) n = i;
    return n;
  }

  /**
   * Somebody waits at `stop` (-1: nobody): there is one train to a track, so it comes to him by the shortest way and faster than on its rounds. `hold`: he
   * stands on the platform, and it keeps its doors open for him.
   */
  come(stop: number, hold = false): void {
    if (this.driven) stop = -1;
    this.hold = hold && stop >= 0;
    if (stop === this.called) return;
    this.called = stop;
    if (stop < 0 || (this.dwell > 0 && this.next === stop)) return;
    const { unseen } = this.pace;
    const off = this.s - this.stops[stop];
    if (unseen && Math.abs(off) > unseen) {
      this.s = this.stops[stop] + Math.sign(off) * unseen;
      this.v = -Math.sign(off) * HURRY;
      this.dwell = 0;
      this.k = this.turnTo(stop);
      return;
    }
    if (this.dwell > 0) this.dwell = Math.min(this.dwell, 1.5); // the doors close
    else this.k = this.turnTo(stop);
  }
  private called = -1;
  private hold = false;

  /** The next turn of its round that calls at `stop`. */
  private turnTo(stop: number): number {
    const n = this.round.length;
    for (let i = 0; i < n; i++) if (this.round[(this.k + i) % n] === stop) return (this.k + i) % n;
    return this.k;
  }

  step(dt: number): void {
    if (this.driven || dt <= 0) return;
    if (this.dwell > 0) {
      if (this.hold && this.next === this.called) {
        this.dwell = DWELL;
        return;
      }
      this.dwell -= dt;
      if (this.dwell > 0) return;
      this.dwell = 0;
      this.k = this.called >= 0 && this.called !== this.next ? this.turnTo(this.called) : (this.k + 1) % this.round.length;
    }
    const to = this.stops[this.next];
    const left = to - this.s;
    const [cruise, pull] = this.called === this.next ? [HURRY, HURRY_PULL] : [this.pace.cruise ?? CRUISE, PULL];
    // as fast as it may go and still stand at the stop, and never from one speed to another at once
    const want = Math.sign(left) * Math.min(cruise, Math.sqrt(2 * pull * Math.abs(left)) + 0.05);
    const by = (Math.abs(want) < Math.abs(this.v) || want * this.v < 0 ? HURRY_PULL * 1.3 : pull) * dt;
    this.v += Math.max(-by, Math.min(by, want - this.v));
    if (Math.abs(left) <= Math.abs(this.v) * dt + 0.02 && Math.abs(this.v) < 1) {
      this.s = to;
      this.v = 0;
      this.dwell = DWELL;
    } else this.s += this.v * dt;
  }

  /** How many seconds until its doors open at `stop` (0 when they are): it runs on ahead in thought. */
  eta(stop: number): number {
    if (this.open === stop || this.driven) return 0;
    const ghost: Train = Object.assign(Object.create(Train.prototype) as Train, this);
    let t = 0;
    while (ghost.open !== stop && t < 900) {
      ghost.step(0.2);
      t += 0.2;
    }
    return Math.round(t);
  }

  // ---- Lou at the controls (rides.ts `controls`)

  take(): void {
    this.driven = true;
    this.dwell = 0;
  }

  /** W and S: it picks up speed gently, brakes harder, and rolls to a stop when nobody holds the throttle. */
  drive(throttle: number, dt: number): void {
    const want = throttle * (this.pace.cruise ?? VMAX);
    const braking = Math.abs(want) < Math.abs(this.v) || Math.sign(want) !== Math.sign(this.v);
    const by = (throttle === 0 ? 1.4 : braking ? 4.5 : 2.4) * dt;
    this.v += Math.max(-by, Math.min(by, want - this.v));
    this.s += this.v * dt;
    if (this.s < this.ends[0] || this.s > this.ends[1]) {
      this.s = Math.max(this.ends[0], Math.min(this.ends[1], this.s));
      this.v = 0; // against the buffers
    }
  }

  /** He lets go: it opens its doors if it stands at a stop, else it goes on to the next one in the way it was going. Says which stop, and whether it stands there. */
  release(): { stop: number; there: boolean } {
    const open = this.open;
    this.driven = false;
    if (open >= 0) {
      this.k = this.round.indexOf(open);
      this.s = this.stops[open];
      this.v = 0;
      this.dwell = DWELL;
      return { stop: open, there: true };
    }
    const way = Math.abs(this.v) > 0.3 ? Math.sign(this.v) : 0;
    let best = Infinity;
    this.round.forEach((stop, i) => {
      const d = this.stops[stop] - this.s;
      // a stop too close to brake for is behind it already
      const score = Math.abs(d) + (way && (d * way < 0 || Math.abs(d) < (this.v * this.v) / (2 * PULL)) ? 1e4 : 0);
      if (score < best) {
        best = score;
        this.k = i;
      }
    });
    if (best >= 1e4) this.v = 0;
    return { stop: this.next, there: false };
  }
}
