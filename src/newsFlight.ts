// How the news helicopter flies (newsHeli.ts): round Lou in a wide circle, over the roofs, and away when there is nothing more to see. Numbers only, so a node test can fly it.

export interface Spot {
  x: number;
  y: number;
  z: number;
}
/** How far round him it stays, and how high over the street and over him (m). */
export const ROUND = 46;
export const OVER_STREET = 48;
export const OVER_HIM = 26;
/** Where it comes from and goes to, metres from him. */
export const FROM = 420;
const FAST = 44;
const CLIMB = 13;

export class NewsFlight {
  x = 0;
  y = 0;
  z = 0;
  vx = 0;
  vy = 0;
  vz = 0;
  /** What it climbs over just now, on top of its own height. */
  private extra = 0;
  /** Seconds since there was something in its way. */
  private clear = 9;
  private a: number;
  leaving = false;
  private readonly solid: (x: number, y: number, z: number) => boolean;

  constructor(lou: Spot, from: number, solid: (x: number, y: number, z: number) => boolean) {
    this.solid = solid;
    this.a = from;
    this.x = lou.x + Math.sin(from) * FROM;
    this.z = lou.z + Math.cos(from) * FROM;
    this.y = Math.max(OVER_STREET, lou.y + OVER_HIM) + 110;
    for (this.extra = 0; this.extra < 320 && this.wall(this.x, this.y - 12, this.z); this.extra += 20) this.y += 20;
  }

  step(dt: number, lou: Spot): void {
    this.a += dt * 0.13;
    const r = this.leaving ? FROM * 1.4 : ROUND;
    const tx = lou.x + Math.sin(this.a) * r;
    const tz = lou.z + Math.cos(this.a) * r;
    // a tower in its way, or where it wants to be: over it, not through it
    let blocked = false;
    for (const s of [0, 0.5, 1.2, 2.2]) blocked ||= this.wall(this.x + this.vx * s, this.y - 7, this.z + this.vz * s);
    this.clear = blocked ? 0 : this.clear + dt;
    const roof = this.wall(tx, this.y - 18, tz) || this.wall(this.x, this.y - 18, this.z);
    const low = Math.max(OVER_STREET, lou.y + OVER_HIM);
    if (blocked || roof) this.extra = Math.max(this.extra, this.y - low); // (not a metre down while there is a roof under it)
    this.extra = Math.max(0, Math.min(330, this.extra + (blocked ? 26 : roof || this.clear < 3 ? 0 : -6) * dt));
    // (on its way it flies high, and comes down when it is there)
    const high = Math.min(110, Math.max(0, (this.away(lou) - 90) * 0.5));
    const ty = low + Math.max(this.extra, high);
    const dx = tx - this.x;
    const dz = tz - this.z;
    const d = Math.hypot(dx, dz) || 1;
    const go = Math.min(FAST, d * 0.7) * (blocked ? 0.12 : 1);
    const k = Math.min(1, dt * (blocked ? 2.6 : 0.9));
    this.vx += ((dx / d) * go - this.vx) * k;
    this.vz += ((dz / d) * go - this.vz) * k;
    this.vy += (Math.max(-CLIMB, Math.min(CLIMB, (ty - this.y) * 0.9)) - this.vy) * Math.min(1, dt * (blocked ? 6 : 1.6));
    const nx = this.x + this.vx * dt;
    const nz = this.z + this.vz * dt;
    if (this.wall(nx, this.y - 3, nz)) this.vx = this.vz = 0; // (it goes straight up until it is clear)
    else {
      this.x = nx;
      this.z = nz;
    }
    this.y += this.vy * dt;
  }

  private wall(x: number, y: number, z: number): boolean {
    return this.solid(x, y, z) || this.solid(x + 5, y, z) || this.solid(x - 5, y, z) || this.solid(x, y, z + 5) || this.solid(x, y, z - 5);
  }

  /** Metres from him over the ground. */
  away(lou: Spot): number {
    return Math.hypot(this.x - lou.x, this.z - lou.z);
  }
}

export interface Scene {
  kind: 'chase' | 'air' | 'fire';
  place: string;
  driving: boolean;
}
/** What runs along the bottom of the picture while it is over him. */
export const STRAPS: Record<Scene['kind'], readonly ((s: Scene) => string)[]> = {
  chase: [
    (s) => `Cat leads police through ${s.place}`,
    (s) => (s.driving ? 'Driver cannot see over the wheel, experts say' : 'Suspect is on foot. On all four of them'),
    () => 'Suspect: brown, striped, sixteen pounds',
    () => 'Animal Control: "We are doing our best"',
    () => 'Viewers are asked not to root for the cat',
    () => 'Owner, reached by phone: "He is a good boy"',
  ],
  air: [
    (s) => `Something is flying over ${s.place}, and it is a cat`,
    () => 'Pilot has no license, no radio and no shoes',
    () => 'Tower asks him to land. He has not replied',
    () => 'Our own pilot would like to go home now',
  ],
  fire: [
    (s) => `Fire at ${s.place}`,
    () => 'A small brown figure was seen walking away',
    () => 'Fire crews ask everybody to stop filming. Us too',
    () => 'Witness: "He did not look back"',
  ],
};
