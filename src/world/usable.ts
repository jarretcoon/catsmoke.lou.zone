import type { PlatformBox, WorldBuilder } from './builder';
import { movedFrame } from './movedFrame.ts';

/*
 * "Nothing in the game is decoration that pretends to work." Whatever a kit draws that invites a verb (a slot
 * cabinet, a table, a cashier cage, an ATM, a sportsbook window, a bar, a desk, a box office, a valet stand, a kiosk,
 * a door, an escalator, a car, a stool or chair, an LED page that sells something) says so here with `looksUsable`, at the spot where
 * Lou would stand. Once the world is built, `usableReport` pairs each one with something real: an F spot in
 * `shopSpots` or `gamblingSpots`, a walk through the real colliders (a door, an escalator), a car he can steal,
 * a lift he can ride. Paired = it works, unpaired = it looks usable and is not. A thing that is meant to stay
 * scenery says so with `decor` and a reason, and is counted apart.
 *
 * The PR check (scripts/check.mjs) reads the report and holds every kind to checks/usable.json: the count of
 * things that look usable and are not may only go down. A new kit joins by calling `looksUsable` where it draws.
 *
 * How each kind pairs (`works`):
 *   slot, table             a gamblingSpot within the F reach (a private-poker `gaming` shop spot also counts for a table)
 *   cage atm sportsbook bar desk boxoffice valet kiosk
 *                           a shopSpot whose radius (or counter segment) reaches the candidate
 *   door                    a shopSpot reaches it (the F walk-up) or Lou can walk from (x, z) to opts.to on the real colliders
 *   escalator               a lift (rideable 'elevator') boards within 3 m of either end, or Lou walks from (x, z) at opts.y up to opts.toY at opts.to
 *   vehicle                 a traffic car, a far car or a rideshare pickup stands within 3 m (he can steal it with [G])
 *   stool                   a registered seat (seats.ts addStool) within 0.3 m: [G] sits on it. A stool a drawn guest sits on is `decor`
 *   led                     a page that names a venue (opts.names): a shopSpot label, hint or catalog name carries the name (whole words) within 300 m
 */

export type UsableKind = 'slot' | 'table' | 'cage' | 'atm' | 'sportsbook' | 'bar' | 'desk' | 'boxoffice' | 'valet' | 'kiosk' | 'door' | 'escalator' | 'vehicle' | 'stool' | 'led';

export interface UsableOpts {
  /** door, escalator: where Lou has to be able to walk to (world metres): through the door, up to the landing. */
  to?: [number, number];
  /** door, escalator: the floor he starts on (default 0). */
  y?: number;
  /** escalator: the floor he must reach at `to` (the top of the flight). */
  toY?: number;
  /** led: the names the page promises (a venue, a show); a shop spot's label or hint must carry one of them. */
  names?: string[];
}

interface Candidate {
  kind: UsableKind;
  x: number;
  z: number;
  opts?: UsableOpts;
  /** Set by `decor`: why this one is scenery on purpose. */
  why?: string;
  /** The streamed piece of the old map that said so (movedFrame.ts): it takes its entries along when it unloads. */
  owner?: object;
}

const list: Candidate[] = [];

/** The world is being built again from nothing (the WorldBuilder constructor calls this). */
export function resetUsable(): void {
  list.length = 0;
}

/** A thing was drawn that looks usable at (x, z) in world metres (where Lou would stand to use it). */
export function looksUsable(kind: UsableKind, x: number, z: number, opts?: UsableOpts): void {
  const f = movedFrame();
  if (!f) return void list.push({ kind, x, z, opts });
  const [wx, wz] = f.at(x, z);
  const to = opts?.to && f.at(opts.to[0], opts.to[1]);
  list.push({ kind, x: wx, z: wz, opts: opts && { ...opts, ...(to ? { to } : {}), y: (opts.y ?? 0) + f.y, ...(opts.toY === undefined ? {} : { toY: opts.toY + f.y }) }, owner: f.owner });
}

/** What `owner` said to look usable is gone from the world (its district unloaded). */
export function dropUsable(owner: object): void {
  let n = 0;
  for (const c of list) if (c.owner !== owner) list[n++] = c;
  list.length = n;
}

/** A thing that looks usable and is meant to stay scenery: say why, and it is counted apart, not as a fake. */
export function decor(kind: UsableKind, x: number, z: number, why: string): void {
  const f = movedFrame();
  if (!f) return void list.push({ kind, x, z, why });
  const [wx, wz] = f.at(x, z);
  list.push({ kind, x: wx, z: wz, why, owner: f.owner });
}

/** Something already said to look usable at (x, z) turns out to be scenery on purpose (a stool a drawn guest sits on): it is counted apart from now on. */
export function decorNear(kind: UsableKind, x: number, z: number, why: string, r = 0.05): number {
  let n = 0;
  const f = movedFrame();
  if (f) [x, z] = f.at(x, z);
  for (const c of list) {
    if (c.kind === kind && !c.why && Math.abs(c.x - x) <= r && Math.abs(c.z - z) <= r) {
      c.why = why;
      n++;
    }
  }
  return n;
}

export interface UsableKindReport {
  total: number;
  works: number;
  dead: number;
  decor: number;
  /** The first few dead ones, to go and look at: [x, z]. */
  examples: Array<[number, number]>;
}

export interface UsableReport {
  works: number;
  dead: number;
  decor: number;
  kinds: Partial<Record<UsableKind, UsableKindReport>>;
}

const REACH = 3.4; // the F reach for a gambling spot (main.ts nearestGame)
const CAR_REACH = 3; // a car this close to a drawn vehicle is that vehicle
const LIFT_REACH = 3; // a lift this close to an escalator end replaces it
const LED_REACH = 300; // an LED page and the venue it names

function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  return Math.hypot(ax + dx * t - px, az + dz * t - pz);
}

/** A scratch point with the bits of a THREE.Vector3 a rideable's `boardPoint` uses. */
interface ScratchPoint {
  x: number;
  y: number;
  z: number;
  set(x: number, y: number, z: number): unknown;
  copy(v: { x: number; y: number; z: number }): unknown;
}

/** What the report needs of the world (the VegasWorld has all of it). */
export interface UsableWorld extends Pick<WorldBuilder, 'gamblingSpots' | 'shopSpots'> {
  colliders: readonly PlatformBox[];
  rideables: ReadonlyArray<{ kind: string; boardPoint(out: ScratchPoint): unknown }>;
  /** Every car Lou can take with [G]: the traffic, the far (instanced or parked) cars, a rideshare pickup: world x, z. */
  vehicles: ReadonlyArray<{ x: number; z: number }>;
  /** Is a stool or chair Lou can sit on registered within `r` metres of (x, z)? (seats.ts stoolAt) */
  stoolAt?: (x: number, z: number, r: number) => boolean;
}

type MoveCat = (pos: { x: number; y: number; z: number }, vel: { x: number; y: number; z: number }, dt: number, cols: readonly PlatformBox[]) => number;

type Spot = UsableWorld['shopSpots'][number];

/** From a candidate to a shop spot: the point, or the whole counter when the spot is a segment (F works along it, as in main.ts). */
function shopDist(c: Candidate, s: Spot): number {
  return s.end ? segDist(c.x, c.z, s.position.x, s.position.z, s.end.x, s.end.z) : Math.hypot(c.x - s.position.x, c.z - s.position.z);
}

/** Lower case, accents off, every run of other characters one space, a space at each end: a name matches only as whole words ("jewel" is not "jewellery"). */
const words = (s: string): string => ` ${s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;

/**
 * Can Lou walk from (x, y, z) to (tx, tz) on the real colliders, with the game's own movement function (no jump)?
 * `ty`: the floor he must stand on when he gets there (a flight of stairs), within 0.7 m.
 */
export function walks(cols: readonly PlatformBox[], moveCat: MoveCat, x: number, y: number, z: number, tx: number, tz: number, ty?: number): boolean {
  const pad = 2;
  const x0 = Math.min(x, tx) - pad;
  const x1 = Math.max(x, tx) + pad;
  const z0 = Math.min(z, tz) - pad;
  const z1 = Math.max(z, tz) + pad;
  const near = cols.filter((b) => b.maxX >= x0 && b.minX <= x1 && b.maxZ >= z0 && b.minZ <= z1);
  const pos = { x, y, z };
  const vel = { x: 0, y: 0, z: 0 };
  const dist0 = Math.hypot(tx - x, tz - z);
  const SPEED = 4;
  const DT = 1 / 60;
  const steps = Math.ceil((dist0 / (SPEED * 0.5) + 2) / DT);
  for (let i = 0; i < steps; i++) {
    const dx = tx - pos.x;
    const dz = tz - pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.35) return ty === undefined || Math.abs(pos.y - ty) <= 0.7;
    vel.x = (dx / d) * SPEED;
    vel.z = (dz / d) * SPEED;
    vel.y -= 18.5 * DT;
    const floor = moveCat(pos, vel, DT, near);
    if (pos.y <= floor) {
      pos.y = floor;
      vel.y = 0;
    }
  }
  return false;
}

function works(c: Candidate, b: UsableWorld, moveCat: MoveCat): boolean {
  const k = c.kind;
  if (k === 'slot' || k === 'table') {
    for (const g of b.gamblingSpots) {
      if ((g.gameType === 'slots') !== (k === 'slot')) continue;
      const d = g.end ? segDist(c.x, c.z, g.position.x, g.position.z, g.end.x, g.end.z) : Math.hypot(c.x - g.position.x, c.z - g.position.z);
      if (d <= REACH) return true;
    }
    // a private poker game answers F with a buy-in menu: a shop spot flagged `gaming` counts for a table, within the reach the game gives it
    if (k === 'table') for (const s of b.shopSpots) if (s.gaming && shopDist(c, s) <= s.radius) return true;
    return false;
  }
  if (k === 'stool') return !!b.stoolAt?.(c.x, c.z, 0.3);
  if (k === 'vehicle') return b.vehicles.some((v) => Math.hypot(v.x - c.x, v.z - c.z) <= CAR_REACH);
  if (k === 'led') {
    const names = (c.opts?.names ?? []).map(words).filter((n) => n.trim().length >= 3);
    if (!names.length) return false;
    for (const s of b.shopSpots) {
      if (Math.hypot(s.position.x - c.x, s.position.z - c.z) > LED_REACH) continue;
      const text = words(`${s.label} ${s.hint ?? ''} ${s.catalog ?? ''}`);
      if (names.some((n) => text.includes(n))) return true;
    }
    return false;
  }
  if (k === 'escalator') {
    const to = c.opts?.to;
    const tmp: ScratchPoint = {
      x: 0,
      y: 0,
      z: 0,
      set(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
        return this;
      },
      copy(v) {
        return this.set(v.x, v.y, v.z);
      },
    };
    for (const r of b.rideables) {
      if (r.kind !== 'elevator') continue;
      r.boardPoint(tmp);
      if (Math.hypot(tmp.x - c.x, tmp.z - c.z) <= LIFT_REACH || (to && Math.hypot(tmp.x - to[0], tmp.z - to[1]) <= LIFT_REACH)) return true;
    }
    return !!to && walks(b.colliders, moveCat, c.x, c.opts?.y ?? 0, c.z, to[0], to[1], c.opts?.toY);
  }
  // cage, atm, sportsbook, bar, desk, boxoffice, valet, kiosk, door: a shop spot that reaches it
  for (const s of b.shopSpots) if (shopDist(c, s) <= s.radius) return true;
  if (k === 'door' && c.opts?.to) return walks(b.colliders, moveCat, c.x, c.opts.y ?? 0, c.z, c.opts.to[0], c.opts.to[1]);
  return false;
}

/**
 * Pair everything that looks usable with something real (run it once the world is built; `moveCat` is the game's own, src/catPhysics.ts).
 * `moved`: only what streamed pieces of the old map brought (movedFrame.ts), for the count of the true-size map.
 */
export function usableReport(b: UsableWorld, moveCat: MoveCat, moved = false): UsableReport {
  const out: UsableReport = { works: 0, dead: 0, decor: 0, kinds: {} };
  for (const c of list) {
    if (moved && !c.owner) continue;
    const k = (out.kinds[c.kind] ??= { total: 0, works: 0, dead: 0, decor: 0, examples: [] });
    k.total++;
    if (c.why) {
      k.decor++;
      out.decor++;
    } else if (works(c, b, moveCat)) {
      k.works++;
      out.works++;
    } else {
      k.dead++;
      out.dead++;
      if (k.examples.length < 5) k.examples.push([+c.x.toFixed(1), +c.z.toFixed(1)]);
    }
  }
  return out;
}
