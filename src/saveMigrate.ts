/**
 * Moving a save from the compressed Strip to the real one (Phase 6b, ruling 4c; the design is gameplay-12-04/PHASE-6B-PLAN.md section 9).
 *
 * Cash, progress and everything that is not a place carry over untouched. Where Lou stands is mapped by place, never by metres:
 *   1. inside a walk-in's volume -> the same walk-in's real outside-the-door point;
 *   2. inside a named outdoor zone -> the same relative spot in the same-named real zone (smallest zone wins);
 *   3. on the Strip's corridor -> along the 14 cross-street anchors, and across the Boulevard by the inverse of the old squeeze;
 *   4. anywhere else, or nonsense -> the Welcome sign.
 *
 * This file is the pure part (no three.js, no DOM, plain syntax Node can run, so scripts/unit.mjs pins it) and nothing calls
 * migrateToReal yet: the table it reads is baked data (src/saveAnchors.json, made once at the flip, when both maps exist) and the wiring
 * (localSaveBackend.load, the snap to walkable ground, the toast) is part of the flip PR. state.ts already uses the small readers below,
 * so a save that says `world: 2` is read back whole.
 */

/** The old (compressed) save, kept untouched the first time a migrated save is written. */
export const SAVE_KEY_BACKUP = 'smoking-cat-sim.save.v1.compressed';
/** Until the flip, `?map=real` keeps its own save here so a tester can never overwrite a real player's. */
export const SAVE_KEY_PREVIEW = 'smoking-cat-sim.save.real-preview';

/** What state.ts accepts as a position (m, either axis): the compressed map's bound and the real map's. */
export const LEGACY_POSITION_LIMIT = 1500;
export const REAL_POSITION_LIMIT = 120000;
/** The seat list holds at most 400 ids (state.ts), so at most this many carry-over seats. */
export const MAX_LEGACY_SEATS = 399;
/** A compressed position higher than this above the ground (m, about 5 ft) is a roof or a skybridge: those are re-laid, so not trusted. */
export const GROUND_REACH = 1.6;

/** 1 = the compressed map (the field is absent), 2 = the real map. Anything above 2 reads as 2. */
export function readWorld(v: unknown): 1 | 2 {
  return typeof v === 'number' && v >= 2 ? 2 : 1;
}

export function positionLimit(world: 1 | 2): number {
  return world === 2 ? REAL_POSITION_LIMIT : LEGACY_POSITION_LIMIT;
}

/** Where the save stood before it moved, kept for ten sessions of the real map in case of a rollback. */
export interface MigratedFrom {
  position: [number, number, number];
  yaw: number;
  at: number;
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function readMigratedFrom(v: unknown): MigratedFrom | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const m = v as Record<string, unknown>;
  const p = Array.isArray(m.position) ? m.position : [];
  const ok = finite(p[0]) && finite(p[1]) && finite(p[2]) && Math.abs(p[0]) < LEGACY_POSITION_LIMIT && Math.abs(p[2]) < LEGACY_POSITION_LIMIT && finite(m.yaw) && finite(m.at) && m.at >= 0;
  return ok ? { position: [p[0] as number, p[1] as number, p[2] as number], yaw: m.yaw as number, at: m.at as number } : undefined;
}

// ------------------------------------------------------------------------------------------------ the table

/** A rectangle on the ground: [x0, z0, x1, z1], x0 < x1 and z0 < z1. */
export type Box4 = readonly [number, number, number, number];

/** A named outdoor zone: the same place on both maps. `dyaw` turns a heading from the compressed frame to the real one (radians, added). */
export interface AnchorZone {
  name: string;
  from: Box4;
  to: Box4;
  dyaw: number;
}

/** A walk-in: its compressed volume and the real point outside its door (x, y, z) and the heading that faces the door. */
export interface AnchorDoor {
  name: string;
  from: Box4;
  /** Lowest and highest compressed height the volume covers (m). */
  y: readonly [number, number];
  out: readonly [number, number, number];
  yaw: number;
}

/** One cross-street anchor on the Boulevard: the compressed z, the real centre-line point, and the unit tangent going north (the way z falls). */
export interface SpineRow {
  name: string;
  cz: number;
  x: number;
  z: number;
  tx: number;
  tz: number;
}

export interface AnchorTable {
  /** The fallback: the Welcome sign, real. `y` is the ground default too. */
  welcome: { x: number; y: number; z: number; yaw: number };
  /** The old squeeze across the Boulevard (realScale.ts xFromO): the first `keep` m are kept, the rest divided by `factor`. */
  across: { keep: number; factor: number };
  /** How far from the compressed centre line (halfWidth) and beyond the first and last anchor (pad) still counts as on the Strip (m). */
  corridor: { halfWidth: number; pad: number };
  doors: AnchorDoor[];
  zones: AnchorZone[];
  /** Strictly falling `cz`: Welcome sign first, the Sahara end last. */
  spine: SpineRow[];
}

const okBox = (b: Box4): boolean => b.length === 4 && b.every(finite) && b[0] < b[2] && b[1] < b[3];

/** Everything wrong with a table, in words ([] when it is sound). The flip's generator and the unit tests both run it. */
export function checkAnchors(t: AnchorTable): string[] {
  const bad: string[] = [];
  const w = t.welcome;
  if (![w?.x, w?.y, w?.z, w?.yaw].every(finite)) bad.push('welcome needs x, y, z and yaw');
  if (!(finite(t.across?.keep) && t.across.keep >= 0 && finite(t.across.factor) && t.across.factor > 0)) bad.push('across needs keep >= 0 and factor > 0');
  if (!(finite(t.corridor?.halfWidth) && t.corridor.halfWidth > 0 && finite(t.corridor.pad) && t.corridor.pad >= 0)) bad.push('corridor needs halfWidth > 0 and pad >= 0');
  const rows = t.spine ?? [];
  if (rows.length < 2) bad.push('the spine needs at least two anchors');
  rows.forEach((r, i) => {
    if (![r.cz, r.x, r.z, r.tx, r.tz].every(finite)) bad.push(`spine ${r.name ?? i} has a number that is not finite`);
    else if (Math.abs(Math.hypot(r.tx, r.tz) - 1) > 1e-3) bad.push(`spine ${r.name} tangent is not a unit vector`);
    if (i > 0 && !(r.cz < rows[i - 1].cz)) bad.push(`spine ${r.name} does not fall from ${rows[i - 1].name} (z must fall going north)`);
  });
  for (const z of t.zones ?? []) {
    if (!okBox(z.from) || !okBox(z.to) || !finite(z.dyaw)) bad.push(`zone ${z.name} has a bad rectangle or heading`);
  }
  for (const d of t.doors ?? []) {
    if (!okBox(d.from) || !(finite(d.y?.[0]) && finite(d.y[1]) && d.y[0] <= d.y[1]) || ![...(d.out ?? []), d.yaw].every(finite) || d.out.length !== 3) bad.push(`door ${d.name} has a bad volume, point or heading`);
  }
  return bad;
}

// ------------------------------------------------------------------------------------------------ the map

export type HowPlaced = 'door' | 'zone' | 'spine' | 'welcome';

export interface Placed {
  x: number;
  y: number;
  z: number;
  /** Heading in the game's own sense (forward = sin, cos), in (-pi, pi]. */
  yaw: number;
  how: HowPlaced;
  /** The place, for "Lou is at the nearest spot to where you left: ___". */
  name: string;
}

const wrapPi = (a: number): number => {
  const t = (a + Math.PI) % (2 * Math.PI);
  return (t <= 0 ? t + 2 * Math.PI : t) - Math.PI;
};
const inBox = (b: Box4, x: number, z: number): boolean => x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3];
const areaOf = (b: Box4): number => (b[2] - b[0]) * (b[3] - b[1]);
const lerp = (a: number, b: number, f: number): number => a + (b - a) * f;
const clamp01 = (f: number): number => Math.min(1, Math.max(0, f));

/** The real distance from the Boulevard's centre line for a compressed one: the inverse of the old squeeze. */
export function acrossToReal(x: number, a: { keep: number; factor: number }): number {
  const m = Math.abs(x);
  return m <= a.keep ? x : Math.sign(x) * (a.keep + (m - a.keep) * a.factor);
}

/** Where a compressed position (and heading) lands on the real map. Never throws, never returns nothing. */
export function mapPosition(t: AnchorTable, pos: readonly number[], yaw: number): Placed {
  const welcome = (): Placed => ({ x: t.welcome.x, y: t.welcome.y, z: t.welcome.z, yaw: wrapPi(t.welcome.yaw), how: 'welcome', name: 'the Welcome sign' });
  const [x, y, z] = pos;
  if (!finite(x) || !finite(y) || !finite(z) || Math.abs(x) >= LEGACY_POSITION_LIMIT || Math.abs(z) >= LEGACY_POSITION_LIMIT) return welcome();
  const h = finite(yaw) ? yaw : t.welcome.yaw;
  // 1. a walk-in: stand outside its door (the interior stage is not loaded at Ready, and the room may have been re-fit much larger)
  let door: AnchorDoor | null = null;
  for (const d of t.doors) if (inBox(d.from, x, z) && y >= d.y[0] && y <= d.y[1] && (!door || areaOf(d.from) < areaOf(door.from))) door = d;
  if (door) return { x: door.out[0], y: door.out[1], z: door.out[2], yaw: wrapPi(door.yaw), how: 'door', name: door.name };
  // 2. a named outdoor zone: the same relative spot
  const ground = y >= -3 && y <= GROUND_REACH ? y : t.welcome.y;
  let zone: AnchorZone | null = null;
  for (const q of t.zones) if (inBox(q.from, x, z) && (!zone || areaOf(q.from) < areaOf(zone.from))) zone = q;
  if (zone) {
    const u = clamp01((x - zone.from[0]) / (zone.from[2] - zone.from[0]));
    const v = clamp01((z - zone.from[1]) / (zone.from[3] - zone.from[1]));
    return { x: lerp(zone.to[0], zone.to[2], u), y: ground, z: lerp(zone.to[1], zone.to[3], v), yaw: wrapPi(h + zone.dyaw), how: 'zone', name: zone.name };
  }
  // 3. the Strip: between the two anchors that hold this z, across by the inverse squeeze
  const rows = t.spine;
  const first = rows[0];
  const last = rows[rows.length - 1];
  if (rows.length >= 2 && Math.abs(x) <= t.corridor.halfWidth && z <= first.cz + t.corridor.pad && z >= last.cz - t.corridor.pad) {
    let i = 0;
    while (i < rows.length - 2 && z < rows[i + 1].cz) i++;
    const a = rows[i];
    const b = rows[i + 1];
    const f = clamp01((a.cz - z) / (a.cz - b.cz));
    let tx = lerp(a.tx, b.tx, f);
    let tz = lerp(a.tz, b.tz, f);
    const len = Math.hypot(tx, tz);
    if (len > 1e-9) {
      tx /= len;
      tz /= len;
    } else {
      tx = a.tx;
      tz = a.tz;
    }
    // east of the centre line is (-tz, tx): north (0, -1) gives (1, 0), as on the compressed map
    const o = acrossToReal(x, t.across);
    return { x: lerp(a.x, b.x, f) - tz * o, y: ground, z: lerp(a.z, b.z, f) + tx * o, yaw: wrapPi(h + Math.atan2(tx, tz) - Math.PI), how: 'spine', name: f < 0.5 ? a.name : b.name };
  }
  // 4. nowhere we know
  return welcome();
}

// ------------------------------------------------------------------------------------------------ the save

/** The few fields the move touches; the rest of the save passes through as it is. */
export interface Migratable {
  world?: number;
  position: [number, number, number];
  yaw: number;
  stats: { seatsVisited: string[] };
  mission: { id: string; step: number; progress: number } | null;
  migratedFrom?: MigratedFrom;
}

export interface MigrateOptions {
  /** The time to record in `migratedFrom.at` (the caller's clock, so the move stays a pure function). */
  now?: number;
  /** Step count of every mission that exists now. When given, a mission in progress that is not there, or whose step is past its end, is dropped. */
  missionSteps?: Readonly<Record<string, number>>;
}

export interface Migration<T> {
  save: T;
  /** Where Lou was put, or null when nothing moved (the save was already on the real map). */
  placed: Placed | null;
}

/** `legacy:1 ... legacy:n`: seats counted on the old map still count ("Take a Load Off" counts the list's length) without naming a place that is gone. */
export function legacySeatTokens(oldCount: number): string[] {
  const n = Math.min(MAX_LEGACY_SEATS, Math.max(0, Math.floor(finite(oldCount) ? oldCount : 0)));
  return Array.from({ length: n }, (_, i) => `legacy:${i + 1}`);
}

/**
 * A save on the compressed map, moved to the real one. Returns a new object (the input is not changed) with `world: 2`, the mapped
 * position and heading, the old ones in `migratedFrom`, the seat list as tokens, and the mission kept or dropped; every other field is the
 * same value. A save already on the real map comes back as it is (running it twice changes nothing).
 */
export function migrateToReal<T extends Migratable>(save: T, table: AnchorTable, opts: MigrateOptions = {}): Migration<T> {
  if (readWorld(save.world) >= 2) return { save, placed: null };
  // state.ts has checked every field by now, but this never throws on a save that is not whole: it just puts Lou at the Welcome sign
  const pos: readonly number[] = Array.isArray(save.position) ? save.position : [];
  const placed = mapPosition(table, pos, save.yaw);
  let mission = save.mission;
  if (mission && opts.missionSteps) {
    const steps = Object.prototype.hasOwnProperty.call(opts.missionSteps, mission.id) ? opts.missionSteps[mission.id] : -1;
    if (!(mission.step < steps)) mission = null;
  }
  const seats = Array.isArray(save.stats?.seatsVisited) ? save.stats.seatsVisited.length : 0;
  const from = readMigratedFrom({ position: pos, yaw: save.yaw, at: opts.now ?? 0 });
  const next: T = {
    ...save,
    world: 2,
    position: [placed.x, placed.y, placed.z],
    yaw: placed.yaw,
    ...(from ? { migratedFrom: from } : {}),
    stats: { ...save.stats, seatsVisited: legacySeatTokens(seats) },
    mission,
  };
  return { save: next, placed };
}
