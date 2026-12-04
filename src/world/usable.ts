import type { WorldBuilder } from './builder';

/*
 * "Nothing in the game is decoration that pretends to work." Whatever a kit draws that invites a verb (a slot
 * cabinet, a table, a cashier cage, an ATM, a sportsbook window, a bar) says so here with `looksUsable`, at the
 * spot where Lou would stand. Once the world is built, `usableReport` pairs each one with a real spot (an F spot
 * in `shopSpots` or `gamblingSpots`): paired = it works, unpaired = it looks usable and is not. A thing that is
 * meant to stay scenery says so with `decor` and a reason, and is counted apart.
 *
 * The PR check (scripts/check.mjs) reads the report and holds every kind to checks/usable.json: the count of
 * things that look usable and are not may only go down. Kits outside interiorKit.ts join by calling `looksUsable`
 * where they draw (a desk, a kiosk, a box office, a door cut, an LED page).
 */

export type UsableKind = 'slot' | 'table' | 'cage' | 'atm' | 'sportsbook' | 'bar';

interface Candidate {
  kind: UsableKind;
  x: number;
  z: number;
  /** Set by `decor`: why this one is scenery on purpose. */
  why?: string;
}

const list: Candidate[] = [];

/** The world is being built again from nothing (the WorldBuilder constructor calls this). */
export function resetUsable(): void {
  list.length = 0;
}

/** A thing was drawn that looks usable at (x, z) in world metres. */
export function looksUsable(kind: UsableKind, x: number, z: number): void {
  list.push({ kind, x, z });
}

/** A thing that looks usable and is meant to stay scenery: say why, and it is counted apart, not as a fake. */
export function decor(kind: UsableKind, x: number, z: number, why: string): void {
  list.push({ kind, x, z, why });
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
const SHOP_EXTRA = 2; // a counter or cage is wider than a point: its spot reaches this much further than its radius

function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  return Math.hypot(ax + dx * t - px, az + dz * t - pz);
}

type Spots = Pick<WorldBuilder, 'gamblingSpots' | 'shopSpots'>;

/** From a candidate to a shop spot: the point, or the whole counter when the spot is a segment (F works along it, as in main.ts). */
function shopDist(c: Candidate, s: Spots['shopSpots'][number]): number {
  return s.end ? segDist(c.x, c.z, s.position.x, s.position.z, s.end.x, s.end.z) : Math.hypot(c.x - s.position.x, c.z - s.position.z);
}

function works(c: Candidate, b: Spots): boolean {
  if (c.kind === 'slot' || c.kind === 'table') {
    for (const g of b.gamblingSpots) {
      if ((g.gameType === 'slots') !== (c.kind === 'slot')) continue;
      const d = g.end ? segDist(c.x, c.z, g.position.x, g.position.z, g.end.x, g.end.z) : Math.hypot(c.x - g.position.x, c.z - g.position.z);
      if (d <= REACH) return true;
    }
    // a private poker game answers F with a buy-in menu: a shop spot flagged `gaming` counts for a table, within the reach the game gives it
    if (c.kind === 'table') for (const s of b.shopSpots) if (s.gaming && shopDist(c, s) <= s.radius) return true;
    return false;
  }
  for (const s of b.shopSpots) if (shopDist(c, s) <= s.radius + SHOP_EXTRA) return true;
  return false;
}

/** Pair everything that looks usable with a real spot (run it once the world is built). */
export function usableReport(b: Spots): UsableReport {
  const out: UsableReport = { works: 0, dead: 0, decor: 0, kinds: {} };
  for (const c of list) {
    const k = (out.kinds[c.kind] ??= { total: 0, works: 0, dead: 0, decor: 0, examples: [] });
    k.total++;
    if (c.why) {
      k.decor++;
      out.decor++;
    } else if (works(c, b)) {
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
