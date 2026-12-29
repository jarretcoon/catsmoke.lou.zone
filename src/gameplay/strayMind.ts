// How the other cats move (strays.ts draws them). Plain numbers, so the checks can run a whole night of it: where one may stand is asked of `free`.

export interface Around {
  /** Lou, out on the street: where, how fast, and whether in a car. Null: he is not about (in a room, in a cell). */
  lou: { x: number; z: number; vx: number; vz: number; car: boolean } | null;
  /** Where the player looks from. */
  eye?: { x: number; z: number };
  free(x: number, z: number): boolean;
  rnd(): number;
}
export interface Mind { x: number; z: number; yaw: number; speed: number; mode: 'rest' | 'stroll' | 'come' | 'dart'; left: number; tx: number; tz: number; calm: number; shy: number }

const TAU = Math.PI * 2;
const turnTo = (yaw: number, to: number, by: number): number => {
  let d = (to - yaw) % TAU;
  if (d > Math.PI) d -= TAU;
  else if (d < -Math.PI) d += TAU;
  return yaw + Math.max(-by, Math.min(by, d));
};
/** Yaw 0 looks along +z, as Lou's. */
export const heading = (dx: number, dz: number): number => Math.atan2(dx, dz);

export const newMind = (x: number, z: number, yaw: number): Mind => ({ x, z, yaw, speed: 0, mode: 'rest', left: 4, tx: x, tz: z, calm: 0, shy: 0 });

/** Is the way there open (a step every foot and a half)? */
function open(a: Around, x: number, z: number, tx: number, tz: number): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(tx - x, tz - z) / 0.45));
  for (let i = 1; i <= n; i++) if (!a.free(x + ((tx - x) * i) / n, z + ((tz - z) * i) / n)) return false;
  return true;
}
/** How far round Lou it is from the spot straight behind him as the player sees it, where he hides it (0; to either side up to a half turn). */
function aside(m: Mind, a: Around): number {
  if (!a.lou || !a.eye) return Math.PI;
  const t = heading(m.x - a.lou.x, m.z - a.lou.z) - heading(a.lou.x - a.eye.x, a.lou.z - a.eye.z);
  return Math.atan2(Math.sin(t), Math.cos(t));
}
const HIDDEN = 0.42, SEEN = 0.75;
/** A place beside him where the player sees it: on the side it is on already, else on the other. Null: no room there. */
function seat(m: Mind, a: Around): [number, number] | null {
  const lou = a.lou!, eye = a.eye!, ahead = heading(lou.x - eye.x, lou.z - eye.z), side = aside(m, a) < 0 ? -1 : 1;
  for (const s of [side, -side]) {
    const x = lou.x + Math.sin(ahead + s * 0.95) * 1.2, z = lou.z + Math.cos(ahead + s * 0.95) * 1.2;
    if (open(a, m.x, m.z, x, z)) return [x, z];
  }
  return null;
}
/** Goes for (tx, tz); false when something is in the way or it is there. */
function go(m: Mind, a: Around, pace: number, quick: number, dt: number, stop = 0.15): boolean {
  const dx = m.tx - m.x, dz = m.tz - m.z, d = Math.hypot(dx, dz);
  if (d < stop) return false;
  m.yaw = turnTo(m.yaw, heading(dx, dz), quick * dt);
  m.speed += (pace - m.speed) * Math.min(1, dt * 6);
  // (on its own four feet, the way it looks: no sliding sideways)
  const s = Math.min(d, m.speed * dt), nx = m.x + Math.sin(m.yaw) * s, nz = m.z + Math.cos(m.yaw) * s;
  if (!a.free(nx, nz)) return false;
  m.x = nx;
  m.z = nz;
  return true;
}

/** One moment of a cat who lives at `home` and strolls no farther than `roam` from it. */
export function live(m: Mind, home: readonly [number, number], roam: number, a: Around, dt: number): void {
  m.left -= dt;
  m.shy = Math.max(0, m.shy - dt);
  const lou = a.lou;
  let d = Infinity, pace = 0;
  if (lou) {
    const dx = m.x - lou.x, dz = m.z - lou.z;
    d = Math.hypot(dx, dz);
    pace = Math.hypot(lou.vx, lou.vz);
    // A car that comes its way, or a cat at a dead run: out of there, off to the side.
    const toward = pace > 0.1 && (lou.vx * dx + lou.vz * dz) / (pace * Math.max(d, 0.1)) > 0.55;
    const scare = lou.car ? pace > 3 && (d < 4 || (toward && d < 8 + pace * 0.9)) : pace > 7.5 && toward && d < 3.6;
    if (scare && m.mode !== 'dart') {
      const side = Math.sign(lou.vx * dz - lou.vz * dx) || 1;
      let best = -Infinity;
      for (let i = 0; i < 16; i++) {
        const t = (i / 16) * TAU, r = 3 + (i % 3) * 1.6, x = m.x + Math.sin(t) * r, z = m.z + Math.cos(t) * r;
        if (Math.hypot(x - home[0], z - home[1]) > roam + 1.5 || !open(a, m.x, m.z, x, z)) continue;
        const off = ((lou.vx * (z - lou.z) - lou.vz * (x - lou.x)) / Math.max(pace, 0.1)) * side; // how far off his line, on the side it is on already
        if (off > best) { best = off; m.tx = x; m.tz = z; }
      }
      if (best > -Infinity) { m.mode = 'dart'; m.left = 1.6; }
    }
  }
  m.calm = lou && !lou.car && d < 7.5 && pace < 0.9 ? m.calm + dt : 0;
  if (m.mode === 'dart') {
    if (m.left <= 0 || !go(m, a, 8.8, 14, dt)) { m.mode = 'rest'; m.left = 5; m.shy = 6; }
  } else if (m.mode === 'come') {
    const spot = lou && Math.abs(aside(m, a)) < SEEN ? seat(m, a) : null;
    const there = lou && (spot ? Math.hypot(spot[0] - m.x, spot[1] - m.z) < 0.2 : d < 1.15);
    if (!lou || lou.car || d > 11 || m.left <= 0) { m.mode = 'rest'; m.left = 3; }
    else if (there) { m.mode = 'rest'; m.left = 9; }
    else {
      m.tx = spot ? spot[0] : lou.x;
      m.tz = spot ? spot[1] : lou.z;
      if (Math.hypot(lou.x - home[0], lou.z - home[1]) > roam + 1.2 || !go(m, a, d > 3 ? 2.6 : 1.1, 7, dt)) { m.mode = 'rest'; m.left = 4; m.shy = 5; }
    }
  } else if (m.calm > 1.2 && m.shy <= 0 && (d > 1.6 || (Math.abs(aside(m, a)) < HIDDEN && seat(m, a)))) {
    m.mode = 'come';
    m.left = 9;
  } else if (m.mode === 'stroll') {
    if (m.left <= 0 || !go(m, a, 0.95, 4, dt)) { m.mode = 'rest'; m.left = 8 + a.rnd() * 26; }
  } else if (m.left <= 0 && d > 3) {
    const t = a.rnd() * TAU, r = Math.sqrt(a.rnd()) * roam, x = home[0] + Math.sin(t) * r, z = home[1] + Math.cos(t) * r;
    if (open(a, m.x, m.z, x, z)) { m.mode = 'stroll'; m.left = 20; m.tx = x; m.tz = z; }
    else m.left = 1;
  }
  if (m.mode === 'rest') {
    m.speed = Math.max(0, m.speed - dt * 14);
    // it sits and looks at him; and it does not let itself be walked through
    if (lou && !lou.car && d < 5) {
      if (d > 0.3) m.yaw = turnTo(m.yaw, heading(lou.x - m.x, lou.z - m.z), 3 * dt);
      if (d < 0.62) {
        const k = (0.62 - d) / Math.max(d, 0.05), x = m.x + (m.x - lou.x) * k, z = m.z + (m.z - lou.z) * k;
        if (a.free(x, z)) { m.x = x; m.z = z; }
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------- the rival
export interface Thief { x: number; z: number; yaw: number; speed: number; mode: 'stalk' | 'flee' | 'tease' | 'leave' | 'gone'; left: number; secs: number; run: number; way: number; think: number }
export type Turn = '' | 'grab' | 'caught' | 'away' | 'gone';
export interface Rules { secs: number; reach: number; speed: number }

export const newThief = (x: number, z: number, yaw: number): Thief => ({ x, z, yaw, speed: 0, mode: 'stalk', left: 26, secs: 0, run: 0, way: yaw, think: 0 });

/** The way out: away from him, the way it is going already if it can, and never into a wall. Null: cornered. */
function escape(t: Thief, a: Around, lou: { x: number; z: number }): number | null {
  const away = heading(t.x - lou.x, t.z - lou.z);
  let best = -Infinity, way: number | null = null;
  for (let i = 0; i < 20; i++) {
    const w = away + (i / 20) * TAU, sx = Math.sin(w), sz = Math.cos(w);
    let r = 0;
    while (r < 7 && a.free(t.x + sx * (r + 0.7), t.z + sz * (r + 0.7))) r += 0.7;
    if (r < 1.4) continue;
    const score = Math.cos(w - away) * 1.1 + Math.cos(w - t.way) * 0.7 + r * 0.22;
    if (score > best) { best = score; way = w; }
  }
  return way;
}

/** One moment of the thief: up to him from behind, one swipe, and off, with a look back now and then that costs him his lead. */
export function steal(t: Thief, a: Around, rule: Rules, dt: number): Turn {
  t.left -= dt;
  const lou = a.lou;
  if (t.mode === 'gone') return 'gone';
  if (!lou || lou.car) {
    if (t.mode === 'stalk') { t.mode = 'gone'; return 'gone'; }
    if (!lou) { const was = t.mode; t.mode = 'gone'; return was === 'leave' ? 'gone' : 'away'; }
  }
  const dx = lou.x - t.x, dz = lou.z - t.z, d = Math.hypot(dx, dz);
  const move = (pace: number, quick: number, way: number): boolean => {
    t.yaw = turnTo(t.yaw, way, quick * dt);
    t.speed += (pace - t.speed) * Math.min(1, dt * 7);
    const x = t.x + Math.sin(t.yaw) * t.speed * dt, z = t.z + Math.cos(t.yaw) * t.speed * dt;
    if (!a.free(x, z)) { t.speed *= 0.4; t.think = 0; return false; }
    t.x = x;
    t.z = z;
    return true;
  };
  if (t.mode === 'stalk') {
    if (t.left <= 0 || d > 40) { t.mode = 'gone'; return 'gone'; }
    if (d < 0.95) { t.mode = 'flee'; t.secs = rule.secs; t.run = 5.2; t.way = heading(-dx, -dz); t.think = 0; return 'grab'; }
    if (!move(Math.min(7.4, 3.4 + Math.hypot(lou.vx, lou.vz) * 0.9), 9, heading(dx, dz)) && t.left > 3) t.left = 3; // (a wall between them: it gives up soon)
    return '';
  }
  if (t.mode === 'leave') {
    t.think -= dt;
    if (t.think <= 0) { t.think = 0.35; t.way = escape(t, a, lou) ?? t.way; }
    move(rule.speed, 12, t.way);
    if (d > 38 || t.left <= 0) { t.mode = 'gone'; return 'gone'; }
    return '';
  }
  t.secs -= dt;
  // (he is right beside him when he takes it: a second's start)
  if (d < rule.reach && rule.secs - t.secs > 1.1) { t.mode = 'leave'; t.left = 9; t.think = 1.2; t.speed = 0; return 'caught'; }
  if (t.secs <= 0 || d > 60) { t.mode = 'leave'; t.left = 9; return 'away'; }
  if (t.mode === 'tease') {
    t.speed = Math.max(0, t.speed - dt * 22);
    t.yaw = turnTo(t.yaw, heading(dx, dz), 9 * dt);
    if (t.left <= 0 || d < 3.2) { t.mode = 'flee'; t.run = 4.5 + a.rnd() * 2; t.think = 0; }
    return '';
  }
  t.run -= dt;
  t.think -= dt;
  if (t.think <= 0) { t.think = 0.35; t.way = escape(t, a, lou) ?? t.way; }
  // (off like a shot: whoever sprints the moment it happens has to run for it too)
  move(rule.secs - t.secs < 1.8 ? rule.speed * 1.55 : rule.speed, 12, t.way);
  if (t.run <= 0 && d > 6) { t.mode = 'tease'; t.left = 1.3; }
  return '';
}
